// Projéteis do mar (versão 1.0.36, pedido do dono: "introduza elementos de bullet hell no jogo que
// combinem com a temática"). Um sistema só, usado pelos chefes e por alguns bichos: muitos tiros
// LENTOS e bem visíveis, em leques, rodas e espirais, com vãos por onde o macaquinho passa.
// Regras (ROGUELITE.md, 4.0):
// - cada tipo tem forma e cor próprias, contorno preto e uma mancha no chão embaixo dele;
// - tiram pouco (1 da barra; o golpe do chefe tira 2), porque são muitos;
// - pedras, coqueiros e corais seguram os tiros (cada coral aguenta 3 espinhos do Peixe-leão);
// - quem está bem no alto (pulando, em cima de uma pedra) passa por cima;
// - acertar um bicho no chefe ESTOURA todos os tiros da tela (é a "bomba" do jogo; estouroDosTiros.js).
// Desempenho: cada tipo é uma InstancedMesh (a placa desenha todos de uma vez), criada uma vez só;
// nada é criado durante o jogo.
import * as THREE from 'three';
import { obterMaterial, obterMaterialDoContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarGeometriaDoContorno, juntarGeometrias } from './geometriaFacetada.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { obterSolidos } from './terreno.js';

// ===== Valores para ajustar testando =====
const MAXIMO_POR_TIPO = 72;
const ALTURA_DO_VOO = 0.62; // metros do chão até o meio do tiro
const RAIO_DO_ACERTO = 0.4; // metros, do meio do tiro ao meio do jogador (menor que o desenho: perdoa)
const ALTURA_QUE_PASSA_POR_CIMA = 0.75; // metros: com os pés acima disto, o tiro passa embaixo
const ALTURA_QUE_PASSA_DO_RASTEIRO = 0.4; // o mesmo, para as ondas de areia
const TEMPO_MAXIMO_PARADO = 3; // segundos: um tiro parado (o muro da Tamarutaca) anda sozinho se ninguém o empurrar
const TEMPO_CRESCENDO = 0.18; // segundos nascendo (ainda não machuca)
const TEMPO_SUMINDO = 0.2;
// Versão 1.0.64 (pedido do dono: tiros um pouco mais devagar)
const RITMO_DOS_TIROS_DOS_CHEFES = 0.75; // (0,9 desde a 1.0.37)
const RITMO_DOS_TIROS_DOS_BICHOS = 0.85; // e os do mar (era 1)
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
// gira: roda em pé em volta de si; rola: gira em volta da direção (como parafuso)
const TIPOS = {
  // Peixe-leão: espinho com veneno, fino, de ponta clara
  espinho: {
    cor: 0xb04cff, brilho: 0x5a1a96, corDaMancha: 0x5a1a8a, rola: 5, quebraCoral: true,
    criar: () => criarDeitada([
      { y: -0.34, pontos: anelRedondo(5, 0.05, 0.05), luz: 0.7 },
      { y: -0.16, pontos: anelRedondo(5, 0.17, 0.17), luz: 0.9 },
      { y: 0.08, pontos: anelRedondo(5, 0.12, 0.12), luz: 1.15 },
      { y: 0.46, pontos: [[0, 0]], luz: 1.5 },
    ]),
  },
  // Tamarutaca (versão 1.0.66, pedido do dono): a onda de areia do soco-canhão, menor. O monte corre
  // rente ao chão com um rastro de montinhos atrás; dá para pular por cima
  ondaDeAreia: {
    cor: 0xe8d39a, brilho: 0x1c1408, corDaMancha: 0x5a4018, altura: 0.06, ehRasteiro: true,
    criar: () => juntarGeometrias([[0, 1], [-0.62, 0.58], [-0.98, 0.34]].map(([atras, tamanho]) => ({
      geometria: criarPecaPorAneis([
        { y: 0, pontos: anelRedondo(7, 0.44 * tamanho, 0.54 * tamanho), luz: 0.85 },
        { y: 0.3 * tamanho, pontos: anelRedondo(7, 0.31 * tamanho, 0.38 * tamanho), luz: 1.0 },
        { y: 0.5 * tamanho, pontos: anelRedondo(7, 0.1 * tamanho, 0.14 * tamanho), luz: 1.15 },
      ]),
      matriz: new THREE.Matrix4().makeTranslation(0, 0, atras),
    }))),
  },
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
  // Polvo: gota de tinta
  tinta: {
    ehDeMob: true, cor: 0x4a4cc8, brilho: 0x16185a, corDaMancha: 0x1c1c50, rola: 0,
    criar: () => criarDeitada([
      { y: -0.32, pontos: [[0, 0]], luz: 1.3 },
      { y: 0.0, pontos: anelRedondo(6, 0.15, 0.15), luz: 1.1 },
      { y: 0.13, pontos: anelRedondo(6, 0.18, 0.18), luz: 1.0 },
      { y: 0.27, pontos: anelRedondo(6, 0.07, 0.07), luz: 1.2 },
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

// Água-viva: faísca do choque
TIPOS.faisca = {
  ehDeMob: true, cor: 0xfff04a, brilho: 0x8a7a00, corDaMancha: 0x2a8ac8, gira: 9,
  criar: () => criarPecaPorAneis([
    { y: -0.3, pontos: [[0, 0]], luz: 1.3 },
    { y: -0.05, pontos: anelRedondo(8, 0.24, 0.24).map(([x, z], i) => (i % 2 ? [x * 0.45, z * 0.45] : [x, z])), luz: 1 },
    { y: 0.05, pontos: anelRedondo(8, 0.24, 0.24).map(([x, z], i) => (i % 2 ? [x * 0.45, z * 0.45] : [x, z])), luz: 1.1 },
    { y: 0.3, pontos: [[0, 0]], luz: 1.3 },
  ]),
};

// ---------- Tiros dos bichos (versão 1.0.42, tirosDosMobs.js) ----------
const estrelaDeCincoPontas = (raio) => Array.from({ length: 10 }, (_, i) => {
  const tamanho = i % 2 ? raio * 0.5 : raio;
  return [Math.sin((i / 10) * Math.PI * 2) * tamanho, Math.cos((i / 10) * Math.PI * 2) * tamanho];
});
// Peixe (versão 1.0.61): escama, larga e chata, que voa girando
TIPOS.escama = {
  ehDeMob: true, cor: 0x1a5cff, brilho: 0x06207a, corDaMancha: 0x0a2a80, rola: 4,
  criar: () => criarDeitada([
    { y: -0.24, pontos: anelRedondo(6, 0.13, 0.05), luz: 0.7 },
    { y: -0.08, pontos: anelRedondo(6, 0.27, 0.09), luz: 0.9 },
    { y: 0.1, pontos: anelRedondo(6, 0.26, 0.09), luz: 1.15 },
    { y: 0.28, pontos: anelRedondo(6, 0.06, 0.04), luz: 1.6 },
  ]),
};
// Sapo: bolota de lodo
TIPOS.lodo = {
  ehDeMob: true, cor: 0x0d8a6a, brilho: 0x04382c, corDaMancha: 0x083a2e, pulsa: true, altura: 0.45,
  criar: () => criarBolota(0.27),
};
// Caranguejo: conchinha de duas metades
TIPOS.concha = {
  ehDeMob: true, cor: 0xff4632, brilho: 0x6a1208, corDaMancha: 0x7a1c10, gira: 6,
  criar: () => criarPecaPorAneis([
    { y: -0.18, pontos: anelRedondo(7, 0.07, 0.07), luz: 0.8 },
    { y: -0.02, pontos: anelRedondo(7, 0.29, 0.21), luz: 0.95 },
    { y: 0.05, pontos: anelRedondo(7, 0.29, 0.21), luz: 1.25 },
    { y: 0.2, pontos: anelRedondo(7, 0.08, 0.08), luz: 1.4 },
  ]),
};
// Estrela-do-mar: estrelinha
TIPOS.estrela = {
  ehDeMob: true, cor: 0xff5fb0, brilho: 0x7a1048, corDaMancha: 0x7a1c50, gira: 5,
  criar: () => criarPecaPorAneis([
    { y: -0.09, pontos: estrelaDeCincoPontas(0.3), luz: 0.85 },
    { y: 0.05, pontos: estrelaDeCincoPontas(0.32), luz: 1.05 },
    { y: 0.17, pontos: estrelaDeCincoPontas(0.12), luz: 1.35 },
  ]),
};
// Arraia: ferrão comprido
TIPOS.ferrao = {
  ehDeMob: true, cor: 0xc8184e, brilho: 0x5a0420, corDaMancha: 0x5a0a28,
  criar: () => criarDeitada([
    { y: -0.36, pontos: anelRedondo(4, 0.05, 0.05), luz: 0.75 },
    { y: -0.2, pontos: anelRedondo(4, 0.17, 0.08), luz: 0.95 },
    { y: 0, pontos: anelRedondo(4, 0.09, 0.08), luz: 1.1 },
    { y: 0.5, pontos: [[0, 0]], luz: 1.6 },
  ]),
};
// Cavalo-marinho: gota laranja
TIPOS.gota = {
  ehDeMob: true, cor: 0xff9420, brilho: 0x803400, corDaMancha: 0x8a4408,
  criar: () => criarDeitada([
    { y: -0.34, pontos: [[0, 0]], luz: 0.8 },
    { y: -0.04, pontos: anelRedondo(6, 0.17, 0.17), luz: 1 },
    { y: 0.12, pontos: anelRedondo(6, 0.19, 0.19), luz: 1.2 },
    { y: 0.26, pontos: anelRedondo(6, 0.07, 0.07), luz: 1.4 },
  ]),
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

// eventos: { ferir(x, z), aoBaterNoSolido(solido, dirX, dirZ), aoEstourar(x, y, z), aoEstourarComBicho(x, y, z, cor) }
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
      lista.push({ x: 0, z: 0, angulo: 0, curva: 0, velocidade: 0, tempo: 0, sumindo: -1, esperaDoEstouro: -1, estaParado: false });
    }
    grupos[nome] = {
      tipo,
      lista, // os vivos ficam sempre no começo da lista
      vivos: 0,
      malhas: [
        criarMalha(geometria, obterMaterial(tipo.cor, opcoes, { brilho: tipo.brilho })),
        criarMalha(criarGeometriaDoContorno(geometria, CONTORNO_DO_CORPO * 1.6), obterMaterialDoContorno(opcoes)),
      ],
      mancha: criarMalha(geometriaDaMancha, criarMaterialDeMancha(tipo.corDaMancha), 1),
    };
  }

  // Um tiro. curva: radianos por segundo que a direção gira (espirais tortas)
  function soltar(nomeDoTipo, x, z, angulo, velocidade, curva = 0) {
    const grupo = grupos[nomeDoTipo];
    if (grupo.vivos >= MAXIMO_POR_TIPO) return null; // cheio: este não sai
    const tiro = grupo.lista[grupo.vivos++];
    tiro.x = x;
    tiro.z = z;
    tiro.angulo = angulo;
    const ritmo = grupo.tipo.ehDeMob ? RITMO_DOS_TIROS_DOS_BICHOS : RITMO_DOS_TIROS_DOS_CHEFES;
    tiro.velocidade = velocidade * ritmo;
    tiro.curva = curva * ritmo; // o mesmo desenho, mais devagar
    tiro.tempo = 0;
    tiro.sumindo = -1;
    tiro.esperaDoEstouro = -1;
    tiro.estaParado = false;
    return tiro;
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
        eventos.aoEstourarComBicho(tiro.x, grupo.tipo.altura ?? ALTURA_DO_VOO, tiro.z, grupo.tipo.cor);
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
    if (tiro.tempo >= VIDA_MAXIMA || Math.hypot(tiro.x - centro.x, tiro.z - centro.z) > RAIO_DA_ILHA + PASSA_DA_PRAIA) {
      tiro.sumindo = 0;
      return true;
    }
    if (tiro.tempo < TEMPO_CRESCENDO) return true;
    for (const solido of obterSolidos()) {
      if (Math.hypot(tiro.x - solido.x, tiro.z - solido.z) > (solido.raio || 0) + RAIO_DO_TIRO_NO_SOLIDO) continue;
      tiro.sumindo = 0;
      if (grupo.tipo.quebraCoral && solido.ehCoral) eventos.aoBaterNoSolido(solido, direcaoX, direcaoZ);
      return true;
    }
    if (podeFerir && jogador.y < (grupo.tipo.ehRasteiro ? ALTURA_QUE_PASSA_DO_RASTEIRO : ALTURA_QUE_PASSA_POR_CIMA) && Math.hypot(tiro.x - jogador.x, tiro.z - jogador.z) < RAIO_DO_ACERTO) {
      // Só some se machucou (quem acabou de apanhar está protegido: o tiro atravessa)
      if (eventos.ferir(tiro.x - direcaoX, tiro.z - direcaoZ)) tiro.sumindo = 0;
    }
    return true;
  }

  function desenharTiro(grupo, tiro, indice) {
    const { tipo, malhas, mancha } = grupo;
    let tamanho = Math.min(1, tiro.tempo / TEMPO_CRESCENDO);
    if (tiro.sumindo >= 0) tamanho *= Math.max(0, 1 - tiro.sumindo / TEMPO_SUMINDO);
    if (tipo.pulsa) tamanho *= 1 + Math.sin(tiro.tempo * 11 + indice) * 0.12;
    tamanho = Math.max(0.001, tamanho);
    angulos.set(0, tipo.gira ? tiro.tempo * tipo.gira : tiro.angulo, tipo.rola ? tiro.tempo * tipo.rola : 0);
    giroDoTiro.setFromEuler(angulos);
    posicaoDoTiro.set(tiro.x, tipo.altura ?? ALTURA_DO_VOO, tiro.z);
    tamanhoDoTiro.setScalar(tamanho);
    if (tipo.ehRasteiro) tamanhoDoTiro.y *= tiro.estaParado ? 0.6 : 0.85 + Math.sin(tiro.tempo * 9 + indice) * 0.25; // sobe e desce, como a onda grande
    matriz.compose(posicaoDoTiro, giroDoTiro, tamanhoDoTiro);
    malhas[0].setMatrixAt(indice, matriz);
    malhas[1].setMatrixAt(indice, matriz);
    posicaoDoTiro.y = 0.07;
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
          if (comEstouro && i % 4 === 0) eventos.aoEstourar(tiro.x, ALTURA_DO_VOO, tiro.z);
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
        const [corpo, contorno] = grupo.malhas;
        if (grupo.vivos === 0) {
          if (corpo.visible) corpo.visible = contorno.visible = grupo.mancha.visible = false;
          continue;
        }
        for (let i = grupo.vivos - 1; i >= 0; i--) {
          if (!moverTiro(grupo, grupo.lista[i], segundos, jogador, podeFerir, centro)) retirar(grupo, i);
        }
        for (let i = 0; i < grupo.vivos; i++) desenharTiro(grupo, grupo.lista[i], i);
        corpo.count = contorno.count = grupo.mancha.count = grupo.vivos;
        corpo.visible = contorno.visible = grupo.mancha.visible = grupo.vivos > 0;
        corpo.instanceMatrix.needsUpdate = true;
        contorno.instanceMatrix.needsUpdate = true;
        grupo.mancha.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
