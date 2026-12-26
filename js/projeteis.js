// Projéteis do mar (versão 1.0.36, pedido do dono: "introduza elementos de bullet hell no jogo que
// combinem com a temática"). Um sistema só, usado pelos chefes e por alguns bichos: muitos tiros
// bem visíveis, em leques, rodas e espirais, com vãos por onde o macaquinho passa.
// Regras (ROGUELITE.md, 4.0):
// - cada tipo tem forma e cor próprias, contorno preto e uma mancha no chão embaixo dele;
// - os dos bichos e do mar tiram 1 da barra, e os dos chefes, 2 (o golpe do chefe tira 4);
// - pedras, coqueiros seguram os tiros;
// - o tiro só pega na altura em que ele está: o baixo se pula, e o alto passa sobre a cabeça (versão 1.1.16);
// - acertar um bicho no chefe ESTOURA todos os tiros da tela (é a "bomba" do jogo; estouroDosTiros.js).
// Desempenho: cada tipo é uma InstancedMesh (a placa desenha todos de uma vez), criada uma vez só;
// nada é criado durante o jogo.
import * as THREE from 'three';
import { obterMaterial, obterMaterialDoContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarGeometriaDoContorno, juntarGeometrias } from './geometriaFacetada.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { criarMaterialDeBolha } from './bolha.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { obterSolidos } from './terreno.js';

// ===== Valores para ajustar testando =====
const MAXIMO_POR_TIPO = 96;
const ALTURA_DO_VOO = 0.62; // metros do chão até o meio do tiro
const RAIO_DO_ACERTO = 0.4; // metros, do meio do tiro ao meio do jogador (menor que o desenho: perdoa)
// Alturas (versão 1.1.16, pedido do dono): conta a distância dos pés do macaquinho até o meio do tiro, em metros
const PASSA_POR_CIMA_DO_TIRO = 0.13; // os pés, a mais que o tiro (o de sempre, a 0,62, se pula com os pés a 0,75)
const PASSA_POR_BAIXO_DO_TIRO = 1.15; // o tiro, a mais que os pés: menos que a cabeça, para perdoar
const ALTURA_QUE_SOME = 5.5; // o que só sobe
const ALTURA_DE_CAIR_NO_CHAO = 0.2;
const MANCHA_ENCOLHE = 0.24; // por metro de altura
const MENOR_MANCHA = 0.35;
const ALTURA_QUE_PASSA_DO_RASTEIRO = 0.4; // o mesmo, para as ondas de areia
const TEMPO_MAXIMO_PARADO = 3; // segundos: um tiro parado (o muro da Tamarutaca) anda sozinho se ninguém o empurrar
const TEMPO_CRESCENDO = 0.18; // segundos nascendo (ainda não machuca)
const TEMPO_SUMINDO = 0.2;
// Versão 1.1.0 (pedido do dono: tiros mais rápidos)
const RITMO_DOS_TIROS_DOS_CHEFES = 1.05; // (0,75 desde a 1.0.64)
const RITMO_DOS_TIROS_DOS_BICHOS = 1.2; // e os do mar (0,85 desde a 1.0.64)
const VIDA_MAXIMA = 9; // segundos (7 até a 1.0.63: mais lentos, precisam de mais tempo para cruzar a ilha)
const PASSA_DA_PRAIA = 1.2; // metros além da ilha: cai no mar
const RAIO_DO_TIRO_NO_SOLIDO = 0.12;
// ========================================

// Peça deitada: os anéis andam para +z (a frente do tiro)
const criarDeitada = (aneis) => criarPecaPorAneis(aneis).rotateX(Math.PI / 2);

// Bolota: uma bola baixa, mais clara em cima
const criarBolota = (raio) => criarPecaPorAneis([
  { y: -raio * 0.8, pontos: anelRedondo(6, raio * 0.55, raio * 0.55), luz: 0.8 },
  { y: 0, pontos: anelRedondo(6, raio, raio), luz: 0.95 },
  { y: raio * 0.8, pontos: anelRedondo(6, raio * 0.55, raio * 0.55), luz: 1.2 },
]);

// altura: metros do chão, no lugar de ALTURA_DO_VOO; pulsa: incha e murcha, como fumaça
// ehRasteiro: corre no chão, ondulando, e um pulo baixo já passa por cima
// ehBolha: transparente, sem o contorno de sempre (o material faz o dele); flutua, treme e estoura crescendo
// gira: roda em pé em volta de si; rola: gira em volta da direção (como parafuso)
const TIPOS = {
  // Tamarutaca (versão 1.0.66, pedido do dono): a onda de areia do soco-canhão, menor. O monte corre
  // rente ao chão; dá para pular por cima (o rastro de montinhos saiu na versão 1.1.0, pedido do dono)
  ondaDeAreia: {
    cor: 0xe8d39a, brilho: 0x1c1408, corDaMancha: 0x5a4018, altura: 0.06, ehRasteiro: true,
    criar: () => criarPecaPorAneis([
      { y: 0, pontos: anelRedondo(7, 0.44, 0.54), luz: 0.85 },
      { y: 0.3, pontos: anelRedondo(7, 0.31, 0.38), luz: 1.0 },
      { y: 0.5, pontos: anelRedondo(7, 0.1, 0.14), luz: 1.15 },
    ]),
  },
  // Tamarutaca no ar (versão 1.1.16, golpesNoAr.js): uma pelota da mesma areia
  areia: { cor: 0xe8d39a, brilho: 0x1c1408, corDaMancha: 0x5a4018, gira: 4, criar: () => criarBolota(0.26) },
  // Kraken: bola de nanquim, com um rabinho atrás
  nanquim: {
    cor: 0xd83a9a, brilho: 0x5a0838, corDaMancha: 0x4a1040, rola: 4,
    criar: () => criarDeitada([
      { y: -0.44, pontos: [[0, 0]], luz: 0.7 },
      { y: -0.2, pontos: anelRedondo(6, 0.13, 0.13), luz: 0.85 },
      { y: 0.04, pontos: anelRedondo(6, 0.25, 0.23), luz: 1 },
      { y: 0.2, pontos: anelRedondo(6, 0.17, 0.16), luz: 1.25 },
      { y: 0.27, pontos: anelRedondo(6, 0.06, 0.06), luz: 1.5 },
    ]),
  },
  // Moreia: brasa cuspida do fundo do buraco
  brasa: {
    cor: 0xff6a1e, brilho: 0xc02c00, corDaMancha: 0xff9a30, rola: 6,
    criar: () => criarDeitada([
      { y: -0.36, pontos: [[0, 0]], luz: 1.5 },
      { y: -0.08, pontos: anelRedondo(6, 0.18, 0.18), luz: 1.2 },
      { y: 0.1, pontos: anelRedondo(6, 0.23, 0.22), luz: 0.9 },
      { y: 0.25, pontos: anelRedondo(6, 0.1, 0.1), luz: 0.7 },
    ]),
  },
};

// Foca-leopardo (versão 1.0.37): caco de gelo, um cristal azul de duas pontas...
TIPOS.caco = {
  cor: 0x2c9cf0, brilho: 0x0a3c80, corDaMancha: 0x1a4a86, rola: 5,
  criar: () => criarDeitada([
    { y: -0.26, pontos: [[0, 0]], luz: 0.8 },
    { y: -0.06, pontos: anelRedondo(4, 0.17, 0.17), luz: 1 },
    { y: 0.1, pontos: anelRedondo(4, 0.14, 0.14), luz: 1.3 },
    { y: 0.46, pontos: [[0, 0]], luz: 1.7 },
  ]),
};
// ...e bola de neve (azulada: a neve do chão é branca)
TIPOS.neve = {
  cor: 0xc4dcff, brilho: 0x30486e, corDaMancha: 0x3a5a90, gira: 5,
  criar: () => criarPecaPorAneis([
    { y: -0.24, pontos: anelRedondo(6, 0.08, 0.08), luz: 0.8 },
    { y: -0.1, pontos: anelRedondo(6, 0.22, 0.24), luz: 0.95 },
    { y: 0.1, pontos: anelRedondo(6, 0.24, 0.21), luz: 1.1 },
    { y: 0.24, pontos: anelRedondo(6, 0.09, 0.09), luz: 1.2 },
  ]),
};

// Tamboril (versão 1.0.47): bolinha de luz com um anel, da cor da luz da testa dele
TIPOS.luzinha = {
  cor: 0xc8ff7a, brilho: 0x5a9a2a, corDaMancha: 0x9cff5a, gira: 3, pulsa: true,
  criar: () => criarPecaPorAneis([
    { y: -0.22, pontos: anelRedondo(6, 0.07, 0.07), luz: 0.9 }, { y: -0.1, pontos: anelRedondo(6, 0.19, 0.19), luz: 1 },
    { y: -0.035, pontos: anelRedondo(6, 0.29, 0.29), luz: 1.1 }, { y: 0.035, pontos: anelRedondo(6, 0.29, 0.29), luz: 1.2 },
    { y: 0.1, pontos: anelRedondo(6, 0.19, 0.19), luz: 1.3 }, { y: 0.22, pontos: anelRedondo(6, 0.07, 0.07), luz: 1.4 },
  ]),
};

// Crocodilo-marinho (versão 1.0.48): bola de lama torta, com pingos em volta
TIPOS.lama = {
  cor: 0xa85f28, brilho: 0x3c1a04, corDaMancha: 0x3a2412, rola: 4,
  criar: () => juntarGeometrias([
    [0, 0, 0, 0.27], [0.17, 0.1, -0.14, 0.15], [-0.18, -0.06, -0.12, 0.16], [0.02, 0.05, -0.34, 0.11],
  ].map(([x, y, z, raio]) => ({ geometria: criarBolota(raio), matriz: new THREE.Matrix4().makeTranslation(x, y, z) }))),
};

// ---------- Tiros dos bichos (versão 1.0.42, tirosDosMobs.js) ----------
// Peixe (versão 1.1.1, pedido do dono: "mais parecidas com bolhas"; eram escamas azuis): bola de sabão transparente,
// furta-cor, que balança no ar e estoura crescendo
TIPOS.bolhaDoPeixe = {
  ehDeMob: true, ehBolha: true, cor: 0xa8ecff, corDaMancha: 0x0a5a86,
  criar: () => new THREE.SphereGeometry(0.31, 14, 10),
};
// O mar (versão 1.0.50, ataqueDoMar.js): bolha clara e redonda, a maior de todas
TIPOS.bolhaDoMar = {
  ehDeMob: true, cor: 0x7deeff, brilho: 0x1a7ca0, corDaMancha: 0x0a5a86, pulsa: true,
  criar: () => criarBolota(0.36),
};

// Reaproveitados a cada quadro
const matriz = new THREE.Matrix4();
const posicaoDoTiro = new THREE.Vector3();
const tamanhoDoTiro = new THREE.Vector3();
const giroDoTiro = new THREE.Quaternion();
const angulos = new THREE.Euler(0, 0, 0, 'YXZ');
const SEM_GIRO = new THREE.Quaternion();

// eventos: { ferir(x, z, ehDeMob), aoChefeAtirar(angulo), aoEstourar(x, y, z), aoEstourarComBicho(x, y, z, cor) }
export function criarProjeteis(cena, opcoes, eventos) {
  const geometriaDaMancha = new THREE.CircleGeometry(0.3, 10).rotateX(-Math.PI / 2);
  const grupos = {};
  const criarMalha = (geometria, material, ordem = 0) => {
    const malha = new THREE.InstancedMesh(geometria, material, MAXIMO_POR_TIPO);
    malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malha.frustumCulled = false; // os tiros se espalham pela ilha toda
    malha.renderOrder = ordem;
    malha.count = 0;
    malha.visible = false;
    cena.add(malha);
    return malha;
  };
  for (const nome in TIPOS) {
    const tipo = TIPOS[nome];
    const geometria = tipo.criar();
    const lista = [];
    for (let i = 0; i < MAXIMO_POR_TIPO; i++) {
      lista.push({ x: 0, z: 0, angulo: 0, curva: 0, velocidade: 0, tempo: 0, sumindo: -1, esperaDoEstouro: -1, estaParado: false, tamanho: 1, y: 0, base: 0, velocidadeY: 0, gravidade: 0, sobe: 0, ritmoDaSubida: 0, comecoDaSubida: 0, temVoo: false });
    }
    grupos[nome] = {
      tipo,
      lista, // os vivos ficam sempre no começo da lista
      vivos: 0,
      // Todo tipo tem o corpo e o contorno, menos a bolha
      malhas: tipo.ehBolha ? [criarMalha(geometria, criarMaterialDeBolha({ cor: tipo.cor, meio: 0.36, beira: 0.95, contorno: 0x0b3f78 }), 2)] : [
        criarMalha(geometria, obterMaterial(tipo.cor, opcoes, { brilho: tipo.brilho })),
        criarMalha(criarGeometriaDoContorno(geometria, CONTORNO_DO_CORPO * 1.6), obterMaterialDoContorno(opcoes)),
      ],
      mancha: criarMalha(geometriaDaMancha, criarMaterialDeMancha(tipo.corDaMancha), 1),
    };
  }

  // Um tiro. curva: radianos por segundo que a direção gira (espirais tortas). voo (versão 1.1.16): fora da altura de
  // sempre: { y (0: a de sempre), velocidadeY, gravidade (cai e estoura no chão), sobe (metros, sobe e desce sem
  // parar), ritmo (radianos por segundo), comeco (radianos) }
  function soltar(nomeDoTipo, x, z, angulo, velocidade, curva = 0, voo = null) {
    const grupo = grupos[nomeDoTipo];
    if (grupo.vivos >= MAXIMO_POR_TIPO) return null; // cheio: este não sai
    const tiro = grupo.lista[grupo.vivos++];
    tiro.x = x;
    tiro.z = z;
    tiro.angulo = angulo;
    const ritmo = grupo.tipo.ehDeMob ? RITMO_DOS_TIROS_DOS_BICHOS : RITMO_DOS_TIROS_DOS_CHEFES;
    tiro.velocidade = velocidade * ritmo;
    tiro.curva = curva * ritmo; // o mesmo desenho, em outro ritmo
    tiro.tempo = 0;
    tiro.sumindo = -1;
    tiro.esperaDoEstouro = -1;
    tiro.estaParado = false;
    tiro.tamanho = 1;
    tiro.temVoo = Boolean(voo && (voo.y || voo.velocidadeY || voo.sobe));
    tiro.base = voo?.y || (grupo.tipo.altura ?? ALTURA_DO_VOO);
    tiro.velocidadeY = (voo?.velocidadeY ?? 0) * ritmo;
    tiro.gravidade = (voo?.gravidade ?? 0) * ritmo * ritmo; // ao quadrado: o arco fica do mesmo tamanho
    tiro.sobe = voo?.sobe ?? 0;
    tiro.ritmoDaSubida = (voo?.ritmo ?? 0) * ritmo;
    tiro.comecoDaSubida = voo?.comeco ?? 0;
    tiro.y = medirAltura(tiro);
    if (!grupo.tipo.ehDeMob) eventos.aoChefeAtirar(angulo);
    return tiro;
  }
  const medirAltura = (tiro) => tiro.base + (tiro.sobe * (1 - Math.cos(tiro.comecoDaSubida + tiro.tempo * tiro.ritmoDaSubida))) / 2;
  function acertaNaAltura(tipo, tiro, alturaDosPes) {
    if (tipo.ehRasteiro) return alturaDosPes < ALTURA_QUE_PASSA_DO_RASTEIRO;
    return alturaDosPes < tiro.y + PASSA_POR_CIMA_DO_TIRO && tiro.y < alturaDosPes + PASSA_POR_BAIXO_DO_TIRO;
  }
  // Tira o tiro "indice": o último vivo vem para o lugar dele
  function retirar(grupo, indice) {
    grupo.vivos -= 1;
    const tiro = grupo.lista[indice];
    grupo.lista[indice] = grupo.lista[grupo.vivos];
    grupo.lista[grupo.vivos] = tiro;
  }

  function moverTiro(grupo, tiro, segundos, jogador, podeFerir, centro) {
    tiro.tempo += segundos;
    if (tiro.sumindo >= 0) {
      tiro.sumindo += segundos;
      return tiro.sumindo < TEMPO_SUMINDO;
    }
    // Um bicho acertou o chefe: já não anda nem machuca, e estoura quando o anel chega
    if (tiro.esperaDoEstouro >= 0) {
      tiro.esperaDoEstouro -= segundos;
      if (tiro.esperaDoEstouro <= 0) {
        tiro.esperaDoEstouro = -1;
        tiro.sumindo = 0;
        eventos.aoEstourarComBicho(tiro.x, tiro.y, tiro.z, grupo.tipo.cor);
      }
      return true;
    }
    if (tiro.estaParado) { // ainda não anda nem machuca
      if (tiro.tempo > TEMPO_MAXIMO_PARADO) tiro.estaParado = false;
      return true;
    }
    tiro.angulo += tiro.curva * segundos;
    const direcaoX = Math.sin(tiro.angulo);
    const direcaoZ = Math.cos(tiro.angulo);
    tiro.x += direcaoX * tiro.velocidade * segundos;
    tiro.z += direcaoZ * tiro.velocidade * segundos;
    tiro.velocidadeY -= tiro.gravidade * segundos;
    tiro.base += tiro.velocidadeY * segundos;
    tiro.y = medirAltura(tiro);
    const vaiCair = tiro.gravidade > 0; // sobre o mar também: só some quando chega embaixo
    const saiu = vaiCair ? tiro.y < ALTURA_DE_CAIR_NO_CHAO : tiro.y > ALTURA_QUE_SOME || Math.hypot(tiro.x - centro.x, tiro.z - centro.z) > RAIO_DA_ILHA + PASSA_DA_PRAIA;
    if (tiro.tempo >= VIDA_MAXIMA || saiu) {
      tiro.sumindo = 0;
      return true;
    }
    if (tiro.tempo < TEMPO_CRESCENDO) return true;
    for (const solido of obterSolidos()) {
      if (tiro.temVoo && tiro.y > ALTURA_DO_VOO && tiro.y > solido.altura) continue; // passa por cima
      if (Math.hypot(tiro.x - solido.x, tiro.z - solido.z) > (solido.raio || 0) + RAIO_DO_TIRO_NO_SOLIDO) continue;
      tiro.sumindo = 0;
      return true;
    }
    if (podeFerir && acertaNaAltura(grupo.tipo, tiro, jogador.y) && Math.hypot(tiro.x - jogador.x, tiro.z - jogador.z) < RAIO_DO_ACERTO) {
      // Só some se machucou (quem acabou de apanhar está protegido: o tiro atravessa)
      if (eventos.ferir(tiro.x - direcaoX, tiro.z - direcaoZ, grupo.tipo.ehDeMob)) tiro.sumindo = 0;
    }
    return true;
  }

  function mostrarVivos(malha, vivos) {
    malha.count = vivos;
    malha.visible = vivos > 0;
    malha.instanceMatrix.needsUpdate = true;
  }

  // Estoura: incha num instante e some
  const medirEstouroDaBolha = (sumindo) => (sumindo < TEMPO_SUMINDO * 0.5 ? 1 + (sumindo / TEMPO_SUMINDO) * 0.9 : 0);

  function desenharTiro(grupo, tiro, indice) {
    const { tipo, malhas, mancha } = grupo;
    let tamanho = tiro.tamanho * Math.min(1, tiro.tempo / TEMPO_CRESCENDO);
    if (tiro.sumindo >= 0) tamanho *= tipo.ehBolha ? medirEstouroDaBolha(tiro.sumindo) : Math.max(0, 1 - tiro.sumindo / TEMPO_SUMINDO);
    if (tipo.pulsa) tamanho *= 1 + Math.sin(tiro.tempo * 11 + indice) * 0.12;
    tamanho = Math.max(0.001, tamanho);
    angulos.set(tipo.gira ? 0 : -Math.atan2(tiro.velocidadeY, tiro.velocidade), // aponta para onde vai, também para cima
      tipo.gira ? tiro.tempo * tipo.gira : tiro.angulo, tipo.rola ? tiro.tempo * tipo.rola : 0);
    giroDoTiro.setFromEuler(angulos);
    posicaoDoTiro.set(tiro.x, tiro.y, tiro.z);
    tamanhoDoTiro.setScalar(tamanho);
    if (tipo.ehRasteiro) tamanhoDoTiro.y *= tiro.estaParado ? 0.6 : 0.85 + Math.sin(tiro.tempo * 9 + indice) * 0.25; // sobe e desce, como a onda grande
    if (tipo.ehBolha) {
      giroDoTiro.identity();
      const balanco = Math.sin(tiro.tempo * 7 + tiro.tamanho * 40) * 0.07; // mole
      tamanhoDoTiro.set(tamanho * (1 + balanco), tamanho * (1 - balanco), tamanho * (1 + balanco));
      posicaoDoTiro.y += Math.sin(tiro.tempo * 3 + tiro.tamanho * 40) * 0.08;
    }
    matriz.compose(posicaoDoTiro, giroDoTiro, tamanhoDoTiro);
    for (const malha of malhas) malha.setMatrixAt(indice, matriz);
    posicaoDoTiro.y = 0.07;
    if (tiro.temVoo) tamanhoDoTiro.multiplyScalar(Math.max(MENOR_MANCHA, 1 - Math.max(0, tiro.y - ALTURA_DO_VOO) * MANCHA_ENCOLHE)); // alto: mancha pequena
    matriz.compose(posicaoDoTiro, SEM_GIRO, tamanhoDoTiro);
    mancha.setMatrixAt(indice, matriz);
  }

  return {
    soltar,
    // Nasce parado e só anda com empurrarParados (o muro da Tamarutaca, montado soco por soco)
    soltarParado(nomeDoTipo, x, z, angulo, velocidade) {
      const tiro = soltar(nomeDoTipo, x, z, angulo, velocidade);
      if (tiro) tiro.estaParado = true;
    },
    empurrarParados(nomeDoTipo) {
      const { lista, vivos } = grupos[nomeDoTipo];
      for (let i = 0; i < vivos; i++) lista[i].estaParado = false;
    },
    // Leque: "quantidade" tiros espalhados em "abertura" radianos, com o meio em "angulo"
    soltarLeque(nomeDoTipo, x, z, angulo, quantidade, abertura, velocidade) {
      for (let i = 0; i < quantidade; i++) {
        const lugar = quantidade > 1 ? i / (quantidade - 1) - 0.5 : 0;
        soltar(nomeDoTipo, x, z, angulo + lugar * abertura, velocidade);
      }
    },
    // Roda: tiros para todos os lados, por igual, saindo a "raio" metros do meio
    soltarRoda(nomeDoTipo, x, z, quantidade, velocidade, primeiroAngulo = 0, raio = 0, curva = 0) {
      for (let i = 0; i < quantidade; i++) {
        const angulo = primeiroAngulo + (i / quantidade) * Math.PI * 2;
        soltar(nomeDoTipo, x + Math.sin(angulo) * raio, z + Math.cos(angulo) * raio, angulo, velocidade, curva);
      }
    },
    // O chefe levou um bicho: cada tiro estoura quando o anel passa por ele (estouroDosTiros.js)
    estourarComBicho(estouro) {
      for (const nome in grupos) {
        const { lista, vivos } = grupos[nome];
        for (let i = 0; i < vivos; i++) if (lista[i].sumindo < 0) lista[i].esperaDoEstouro = estouro.medirEspera(lista[i].x, lista[i].z);
      }
    },
    // Todos somem. comEstouro: com uma fumacinha em alguns (acabou uma fase)
    limpar(comEstouro = false) {
      for (const nome in grupos) {
        const grupo = grupos[nome];
        for (let i = 0; i < grupo.vivos; i++) {
          const tiro = grupo.lista[i];
          if (comEstouro && tiro.esperaDoEstouro >= 0) continue; // o anel já está chegando nele
          if (tiro.sumindo < 0) tiro.sumindo = 0;
          if (comEstouro && i % 4 === 0) eventos.aoEstourar(tiro.x, tiro.y, tiro.z);
        }
        if (comEstouro) continue; // encolhem sozinhos nos próximos quadros
        grupo.vivos = 0;
        for (const malha of [...grupo.malhas, grupo.mancha]) malha.visible = false;
      }
    },
    contar() {
      let total = 0;
      for (const nome in grupos) total += grupos[nome].vivos;
      return total;
    },
    // Só para testes: a lista de um tipo
    lerTiros: (nomeDoTipo) => grupos[nomeDoTipo].lista.slice(0, grupos[nomeDoTipo].vivos),
    // jogador: a posição dele; centro: o meio da ilha onde se luta
    atualizar(segundos, jogador, podeFerir, centro) {
      for (const nome in grupos) {
        const grupo = grupos[nome];
        if (grupo.vivos === 0 && !grupo.mancha.visible) continue;
        for (let i = grupo.vivos - 1; i >= 0; i--) {
          if (!moverTiro(grupo, grupo.lista[i], segundos, jogador, podeFerir, centro)) retirar(grupo, i);
        }
        for (let i = 0; i < grupo.vivos; i++) desenharTiro(grupo, grupo.lista[i], i);
        for (const malha of grupo.malhas) mostrarVivos(malha, grupo.vivos);
        mostrarVivos(grupo.mancha, grupo.vivos);
      }
    },
  };
}
