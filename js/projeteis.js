// Projéteis do mar (versão 1.0.36, pedido do dono: "introduza elementos de bullet hell no jogo que
// combinem com a temática"). Um sistema só, usado pelos chefes e por alguns bichos: muitos tiros
// bem visíveis, em leques, rodas e espirais, com vãos por onde o macaquinho passa.
// Regras (ROGUELITE.md, 4.0):
// - cada tipo tem forma e cor próprias, um desenho no meio-termo entre o realista e o do jogo (pinturaDosTiros.js) e uma mancha no chão embaixo dele;
// - os dos bichos e do mar tiram 1 da barra, e os dos chefes, 2 (o golpe do chefe tira 4);
// - pedras, coqueiros seguram os tiros;
// - quem está bem no alto (pulando, em cima de uma pedra) passa por cima;
// - acertar um bicho no chefe ESTOURA todos os tiros da tela (é a "bomba" do jogo; estouroDosTiros.js).
// Desempenho: cada tipo é uma InstancedMesh (a placa desenha todos de uma vez), criada uma vez só;
// nada é criado durante o jogo.
import * as THREE from 'three';
import { criarMaterialDeMancha } from './curvatura.js';
import { criarMaterialDeBolha } from './bolha.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { criarGeometriaDaOndaDeChoque, obterMaterialDaOndaDeChoque, passarTempoDaOndaDeChoque } from './ondaDeChoque.js';
import { CORES_DA_LAMA, criarBolasJuntas, criarBolaTorta, criarGota, criarMaterialDoTiro, passarTempoDosTiros } from './pinturaDosTiros.js';
import { obterSolidos, obterAlturaDoChao, obterIlhaDeBlocosEm } from './terreno.js';

// ===== Valores para ajustar testando =====
const MAXIMO_POR_TIPO = 72; // ou o "maximo" do tipo
export const ALTURA_DO_VOO = 0.62; // metros do chão até o meio do tiro
const RAIO_DO_ACERTO = 0.4; // metros, do meio do tiro ao meio do jogador (menor que o desenho: perdoa)
const ALTURA_QUE_PASSA_POR_CIMA = 0.75; // metros: com os pés acima disto, o tiro passa embaixo
const TEMPO_CRESCENDO = 0.18; // segundos nascendo (ainda não machuca)
const TEMPO_SUMINDO = 0.2;
// Versão 1.1.0 (pedido do dono: tiros mais rápidos)
const RITMO_DOS_TIROS_DOS_CHEFES = 1.05; // (0,75 desde a 1.0.64)
export const RITMO_DOS_TIROS_DOS_BICHOS = 1.2; // e os do mar (0,85 desde a 1.0.64)
const VIDA_MAXIMA = 9; // segundos (7 até a 1.0.63: mais lentos, precisam de mais tempo para cruzar a ilha)
const DESCIDA_DOS_DO_JOGADOR = 6; // m/s: soltos no ar, descem até a altura de sempre
const GRAVIDADE_DOS_QUE_SALTAM = 17; // m/s²: os do mergulho saltam do chão
const PASSA_DA_PRAIA = 1.2; // metros além da ilha: cai no mar
const RAIO_DO_TIRO_NO_SOLIDO = 0.12;
// ========================================

// altura: metros do chão, no lugar de ALTURA_DO_VOO; pulsa: incha e murcha, como fumaça
// cega: quem leva fica no escuro (cegueira.js)
// duracao: segundos até estourar, no lugar de VIDA_MAXIMA; ehDoJogador: não machuca o jogador, machuca os inimigos
// partes: as peças do tiro, [forma, jeito, cores] (pinturaDosTiros.js); criar e obterMaterial: as dos que têm arquivo próprio
// ehBolha (meio: quanto o meio dela tampa): flutua, treme e estoura crescendo
// lascas: { tipo, quantas, velocidade }: quando a duração acaba, estoura nestes tiros, em roda (deFrente: a primeira vai para onde ele ia)
// persegue: radianos por segundo que ele vira para o jogador; raioDoAcerto: no lugar de RAIO_DO_ACERTO
// quica: volta nas bordas do chão e nas pedras; rolaParaAFrente: o raio da bola que rola no chão
// tomba: balança para os lados, como uma folha
// gira: roda em pé em volta de si; rola: gira em volta da direção (como parafuso)
const TIPOS = {
  // Tamarutaca (versão 1.1.21, pedido do dono): o cone de vapor de cada soco (ondaDeChoque.js)
  ondaDeChoque: {
    cor: 0xd6e8f4, corDaMancha: 0x24465e, criar: criarGeometriaDaOndaDeChoque, obterMaterial: obterMaterialDaOndaDeChoque,
  },
  // Kraken (versão 1.2.8): bola d'água, da roda que o tentáculo levanta quando quebra o navio
  aguaDoKraken: {
    cor: 0x7adfe8, corDaMancha: 0x0a4a5e,
    partes: () => [[new THREE.SphereGeometry(0.33, 12, 9), 'agua', { funda: 0x1f7f92, clara: 0xb8f4f0, contorno: 0x0a3a4a }]],
  },
  // Moreia: uma pedra em brasa, cuspida do fundo do buraco, com as chamas lambendo para trás
  brasa: {
    maximo: 112, cor: 0xff6a1e, corDaMancha: 0xff9a30, rola: 3, // a Flor (golpesDaMoreia.js) enche a tela
    partes: () => [[criarBolaTorta(0.2, 0.05), 'brasa'], [criarGota(0.34, 0.68, 0.32), 'chama']],
  },
  // Foca-leopardo: bola de neve (versão 1.0.37; com sombra azul: a neve do chão é branca)
  neve: { maximo: 96, cor: 0xc4dcff, corDaMancha: 0x3a5a90, gira: 5, partes: () => [[criarBolaTorta(0.27, 0.035), 'neve']] },
  // Uma bola de neve com o olho vermelho dela (a nevasca, golpesDaFoca.js)
  olhoDeNeve: {
    cor: 0xf0503c, corDaMancha: 0x5a2430, gira: 3,
    partes: () => [[criarBolaTorta(0.29, 0.035), 'neve'], [new THREE.SphereGeometry(0.17, 12, 9).translate(0, 0.12, 0.17), 'luz', { funda: 0xa01c14, clara: 0xff9a50 }]],
  },
  // Crocodilo-marinho (versão 1.0.48): bola de lama torta e molhada, com pingos em volta
  lama: {
    cor: 0xa85f28, corDaMancha: 0x3a2412, rola: 4,
    partes: () => [[
      criarBolasJuntas([[0, 0, 0, 0.27, 0.05], [0.19, 0.12, -0.2, 0.1, 0.01], [-0.2, -0.07, -0.18, 0.12, 0.015], [0.03, 0.06, -0.38, 0.08, 0.01]]),
      'lama', CORES_DA_LAMA,
    ]],
  },
};

// Baiacu-ancião (minichefe, versão 1.2.10): os espinhos dele, soltos em anel...
TIPOS.espinho = {
  cor: 0xfff2c0, corDaMancha: 0x1f5a4c,
  partes: () => [[new THREE.ConeGeometry(0.15, 0.72, 7).rotateX(Math.PI / 2), 'osso', { funda: 0xb8863c, clara: 0xfff4cc, contorno: 0x2a1a10 }]],
};
// ...e os tiros em que as bolhas dele estouram
TIPOS.bolhaDoBaiacu = {
  ehBolha: true, cor: 0x8ff0c8, corDaMancha: 0x0f5a48, contorno: 0x0f5a48,
  criar: () => new THREE.SphereGeometry(0.27, 14, 10),
};

// ---------- Tiros dos bichos (versão 1.0.42, tirosDosMobs.js) ----------
// Cavalo-marinho (era do peixe, versão 1.1.1, pedido do dono: "mais parecidas com bolhas"): bola de sabão transparente,
// furta-cor, que balança no ar e estoura crescendo
TIPOS.bolhaDoMob = {
  ehDeMob: true, ehBolha: true, cor: 0xa8ecff, corDaMancha: 0x0a5a86,
  criar: () => new THREE.SphereGeometry(0.31, 14, 10),
};
// Polvo (versão 1.1.36, pedido do dono): gota de tinta, de rabinho para trás. Quem leva fica cego (cegueira.js). O brilho é
// para ela aparecer no escuro que ela mesma faz
TIPOS.gotaDeTinta = {
  ehDeMob: true, cega: true, cor: 0x4a2a9e, corDaMancha: 0x1c0c3a, rola: 3,
  partes: () => [[criarGota(0.26, 0.52, 0.28), 'tinta', { funda: 0x1a0a5c, clara: 0x8a5cff, contorno: 0x0c0430 }]],
};
// Sem-cara (versão 1.2.15): uma lâmina de vento, em meia-lua, de pontas para trás
const criarMeiaLua = () => {
  const forma = new THREE.Shape();
  forma.absarc(0, 0, 0.46, Math.PI * 0.04, Math.PI * 0.96, false);
  forma.absarc(0, -0.2, 0.47, Math.PI * 0.86, Math.PI * 0.14, true);
  return new THREE.ExtrudeGeometry(forma, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1, curveSegments: 10 })
    .translate(0, -0.14, -0.035).rotateX(Math.PI / 2).scale(1.3, 1.3, 1.3);
};
TIPOS.lamina = {
  ehDeMob: true, cor: 0xbff4e6, corDaMancha: 0x14463c, tomba: true,
  partes: () => [[criarMeiaLua(), 'osso', { funda: 0x3f9c8c, clara: 0xc8fff0, contorno: 0x0e2c34 }]],
};
// Três-pontas e Pelicano (versão 1.2.16): lasca de gelo
const criarLasca = (cores) => [[new THREE.ConeGeometry(0.17, 0.66, 5).rotateX(Math.PI / 2), 'osso', cores]];
TIPOS.lascaDeGelo = {
  ehDeMob: true, cor: 0xbfe6ff, corDaMancha: 0x2a4a80, rola: 5,
  partes: () => criarLasca({ funda: 0x4a8ad8, clara: 0xe8f8ff, contorno: 0x142a5c }),
};
// Pelicano: uma bola de neve grande, que incha e estoura em lascas
const criarBolaDeGelo = () => [[criarBolaTorta(0.4, 0.05), 'neve']];
TIPOS.bolaDeGelo = {
  ehDeMob: true, cor: 0xc4dcff, corDaMancha: 0x2a4a80, gira: 6, pulsa: true, maximo: 24,
  lascas: { tipo: 'lascaDeGelo', quantas: 6, velocidade: 3.6 },
  partes: criarBolaDeGelo,
};
// Sete-olhos: um olho vermelho, que espera parado e parte para cima do jogador
const criarOlho = (cores) => [
  [new THREE.SphereGeometry(0.26, 14, 10), 'osso', cores],
  [new THREE.SphereGeometry(0.15, 12, 9).translate(0, 0.03, 0.15), 'osso', { funda: 0xc02010, clara: 0xff7a3c, contorno: 0x1a0c20 }],
];
TIPOS.olhoDoMob = {
  ehDeMob: true, cor: 0xf0503c, corDaMancha: 0x2a1a40,
  partes: () => criarOlho({ funda: 0x9a8cc0, clara: 0xfff6ec, contorno: 0x241a48 }),
};
// Escafandro vazio (versão 1.2.17): uma bolha enorme e lenta, que segue o jogador e estoura em cruz
TIPOS.bolhaGrande = {
  ehDeMob: true, ehBolha: true, cor: 0x9affd8, meio: 0.45, contorno: 0x0c5a50, corDaMancha: 0x0a4a48, maximo: 16,
  raioDoAcerto: 0.62, persegue: 1.5, duracao: 3.4, lascas: { tipo: 'bolhaDoMob', quantas: 4, velocidade: 3.4, deFrente: true },
  criar: () => new THREE.SphereGeometry(0.62, 18, 14),
};
// Barril trancado (versão 1.2.17): uma bala de canhão, de cinta clara para se ver que rola
const criarBalaDeCanhao = (cores) => [
  [new THREE.SphereGeometry(0.34, 14, 10), 'osso', cores],
  [new THREE.TorusGeometry(0.33, 0.045, 6, 20).rotateY(Math.PI / 2), 'osso', { funda: 0xb06a1c, clara: 0xffd27a, contorno: 0x2a1408 }],
];
TIPOS.balaDeCanhao = {
  ehDeMob: true, cor: 0x8a94a8, corDaMancha: 0x0c0a14, altura: 0.36, rolaParaAFrente: 0.34, quica: true, duracao: 4.2, maximo: 24,
  partes: () => criarBalaDeCanhao({ funda: 0x1a1c28, clara: 0x7c88a0, contorno: 0x08080e }),
};
// O mar (versão 1.0.50, ataqueDoMar.js): bola d'água, a maior de todas
TIPOS.bolhaDoMar = {
  ehDeMob: true, cor: 0x7deeff, corDaMancha: 0x0a5a86, pulsa: true,
  partes: () => [[new THREE.SphereGeometry(0.36, 14, 10), 'agua', { funda: 0x0a86b8, clara: 0x7af0ff, contorno: 0x06426e }]],
};

// Os do jogador (golpeEspalhado.js): só acertam inimigos. Azul e roxo mais fortes que os dos bichos, que machucam
TIPOS.bolhaDoJogador = {
  ehDoJogador: true, ehBolha: true, cor: 0x2f86ff, meio: 0.72, contorno: 0x0a2a78, corDaMancha: 0x0a2a78, duracao: 0.8,
  criar: () => new THREE.SphereGeometry(0.31, 14, 10),
};
TIPOS.laminaDoJogador = {
  ...TIPOS.lamina, ehDeMob: false, ehDoJogador: true, cor: 0x5aa8ff, duracao: 0.8,
  partes: () => [[criarMeiaLua(), 'osso', { funda: 0x1f6fe0, clara: 0xd4ecff, contorno: 0x0a2a78 }]],
};
TIPOS.lascaDoJogador = {
  ...TIPOS.lascaDeGelo, ehDeMob: false, ehDoJogador: true, duracao: 0.7,
  partes: () => criarLasca({ funda: 0x1f5fe0, clara: 0xb8e0ff, contorno: 0x0a2a78 }),
};
TIPOS.bolaDeGeloDoJogador = {
  ...TIPOS.bolaDeGelo, ehDeMob: false, ehDoJogador: true, duracao: 0.34, lascas: { tipo: 'lascaDoJogador', quantas: 5, velocidade: 5 },
};
TIPOS.olhoDoJogador = {
  ...TIPOS.olhoDoMob, ehDeMob: false, ehDoJogador: true, duracao: 0.8,
  partes: () => criarOlho({ funda: 0x2f6fe0, clara: 0xe4f0ff, contorno: 0x0a2a78 }),
};
TIPOS.bolhaGrandeDoJogador = {
  ...TIPOS.bolhaGrande, ehDeMob: false, ehDoJogador: true, cor: 0x2f86ff, meio: 0.6, contorno: 0x0a2a78, duracao: 0.42, persegue: 0,
  lascas: { tipo: 'bolhaDoJogador', quantas: 4, velocidade: 5 },
};
TIPOS.balaDoJogador = {
  ...TIPOS.balaDeCanhao, ehDeMob: false, ehDoJogador: true, duracao: 1.1,
  partes: () => criarBalaDeCanhao({ funda: 0x163a9c, clara: 0x7ab4ff, contorno: 0x0a1a50 }),
};
TIPOS.tintaDoJogador = {
  ...TIPOS.gotaDeTinta, ehDeMob: false, cega: false, ehDoJogador: true, cor: 0x8a4cff, duracao: 0.8,
  partes: () => [[criarGota(0.26, 0.52, 0.28), 'tinta', { funda: 0x4a14c8, clara: 0xc49aff, contorno: 0x1c0660 }]],
};

// Reaproveitados a cada quadro
const matriz = new THREE.Matrix4();
const posicaoDoTiro = new THREE.Vector3();
const tamanhoDoTiro = new THREE.Vector3();
const giroDoTiro = new THREE.Quaternion();
const angulos = new THREE.Euler(0, 0, 0, 'YXZ');
const SEM_GIRO = new THREE.Quaternion();

// eventos: { ferir(x, z, ehDeMob), cegar() (a tinta do polvo acertou), aoChefeAtirar(angulo), aoEstourar(x, y, z), aoEstourarComBicho(x, y, z, cor),
//   acertarComTiro(tiro) (os do jogador, golpeEspalhado.js), aoLimpar(soDosBichos) (os golpes que não são tiros, golpesDosMobs.js) }
export function criarProjeteis(cena, eventos) {
  const geometriaDaMancha = new THREE.CircleGeometry(0.3, 10).rotateX(-Math.PI / 2);
  const grupos = {};
  const criarMalha = (geometria, material, quantos, ordem = 0) => {
    const malha = new THREE.InstancedMesh(geometria, material, quantos);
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
    const maximo = tipo.maximo ?? MAXIMO_POR_TIPO;
    // Um número por tiro, igual em todas as peças do tipo (pinturaDosTiros.js)
    const sorte = new THREE.InstancedBufferAttribute(new Float32Array(maximo), 1).setUsage(THREE.DynamicDrawUsage);
    const criarParte = ([geometria, jeito, cores]) => {
      geometria.setAttribute('sorteDoTiro', sorte);
      return criarMalha(geometria, criarMaterialDoTiro(jeito, cores), maximo, 2);
    };
    const lista = [];
    for (let i = 0; i < maximo; i++) {
      lista.push({ x: 0, z: 0, altura: 0, angulo: 0, curva: 0, velocidade: 0, subida: 0, golpe: null, tempo: 0, sumindo: -1, esperaDoEstouro: -1, tamanho: 1, sorte: Math.random() });
    }
    grupos[nome] = {
      tipo,
      lista, // os vivos ficam sempre no começo da lista
      vivos: 0,
      sorte,
      malhas: tipo.partes ? tipo.partes().map(criarParte)
        : [criarMalha(tipo.criar(), tipo.obterMaterial?.() ?? criarMaterialDeBolha({ cor: tipo.cor, meio: tipo.meio ?? 0.36, beira: 0.95, contorno: tipo.contorno ?? 0x0b3f78 }), maximo, 2)],
      mancha: criarMalha(geometriaDaMancha, criarMaterialDeMancha(tipo.corDaMancha), maximo, 1),
    };
  }

  // Um tiro. curva: radianos por segundo que a direção gira (espirais tortas)
  function soltar(nomeDoTipo, x, z, angulo, velocidade, curva = 0) {
    const grupo = grupos[nomeDoTipo];
    if (grupo.vivos >= grupo.lista.length) return null; // cheio: este não sai
    const tiro = grupo.lista[grupo.vivos++];
    tiro.x = x;
    tiro.z = z;
    tiro.altura = grupo.tipo.altura ?? ALTURA_DO_VOO;
    tiro.angulo = angulo;
    const ritmo = grupo.tipo.ehDeMob ? RITMO_DOS_TIROS_DOS_BICHOS : RITMO_DOS_TIROS_DOS_CHEFES;
    tiro.velocidade = velocidade * ritmo;
    tiro.curva = curva * ritmo; // o mesmo desenho, em outro ritmo
    tiro.tempo = 0;
    tiro.sumindo = -1;
    tiro.esperaDoEstouro = -1;
    tiro.tamanho = 1;
    tiro.golpe = null; // os do jogador (golpeEspalhado.js)
    tiro.subida = 0;
    tiro.lote = null; // { jaAcertou }: os tiros de um ataque só; quando um acerta, os outros estouram
    tiro.parado = 0; // segundos esperando no lugar, sem machucar; depois mira no jogador (Sete-olhos)
    tiro.duracao = 0; // só deste tiro, no lugar da do tipo
    tiro.desce = false; // de um bicho que voa: desce até a altura de sempre
    if (!grupo.tipo.ehDeMob && !grupo.tipo.ehDoJogador) eventos.aoChefeAtirar(angulo);
    return tiro;
  }
  // Tira o tiro "indice": o último vivo vem para o lugar dele
  function retirar(grupo, indice) {
    grupo.vivos -= 1;
    const tiro = grupo.lista[indice];
    grupo.lista[indice] = grupo.lista[grupo.vivos];
    grupo.lista[grupo.vivos] = tiro;
  }

  // O salto do mergulho, ou a descida até a altura do voo de sempre
  function mudarAltura(tiro, segundos, alturaDoVoo = ALTURA_DO_VOO) {
    const pedida = obterAlturaDoChao(tiro.x, tiro.z, tiro.altura) + alturaDoVoo;
    if (tiro.subida === 0) {
      const maximo = DESCIDA_DOS_DO_JOGADOR * segundos;
      tiro.altura += Math.max(-maximo, Math.min(maximo, pedida - tiro.altura));
      return;
    }
    tiro.altura += tiro.subida * segundos;
    tiro.subida -= GRAVIDADE_DOS_QUE_SALTAM * segundos;
    if (tiro.subida < 0 && tiro.altura <= pedida) tiro.subida = 0;
  }

  function estourarEmLascas({ x, z, altura, angulo, golpe }, { tipo, quantas, velocidade, deFrente }) {
    for (let i = 0; i < quantas; i++) {
      const lasca = soltar(tipo, x, z, angulo + ((i + (deFrente ? 0 : 0.5)) / quantas) * Math.PI * 2, velocidade);
      if (lasca) Object.assign(lasca, { altura, golpe });
    }
    eventos.aoEstourar(x, altura, z);
  }

  // Vai bater? Troca o rumo antes. Na borda do chão, vira só o lado (x ou z) que sairia; na pedra, volta pelo lado dela
  function quicar(tiro, segundos) {
    let [paraX, paraZ] = [Math.sin(tiro.angulo), Math.cos(tiro.angulo)];
    const passo = tiro.velocidade * segundos + 0.3;
    const temChao = (x, z) => Boolean(obterIlhaDeBlocosEm(x, z));
    let bateu = false;
    if (temChao(tiro.x, tiro.z)) { // já fora (o convés caiu): segue reto
      const saiEmX = !temChao(tiro.x + Math.sign(paraX) * passo, tiro.z);
      const saiEmZ = !temChao(tiro.x, tiro.z + Math.sign(paraZ) * passo);
      const saiNaQuina = !saiEmX && !saiEmZ && !temChao(tiro.x + paraX * passo, tiro.z + paraZ * passo);
      if (saiEmX || saiNaQuina) paraX = -paraX;
      if (saiEmZ || saiNaQuina) paraZ = -paraZ;
      bateu = saiEmX || saiEmZ || saiNaQuina;
    }
    for (const solido of obterSolidos()) {
      const [doMeioX, doMeioZ] = [tiro.x - solido.x, tiro.z - solido.z];
      const longe = Math.hypot(doMeioX, doMeioZ) || 1;
      if (longe > (solido.raio || 0) + 0.3) continue;
      const chegando = (paraX * doMeioX + paraZ * doMeioZ) / longe;
      if (chegando >= 0) continue; // já está saindo
      paraX -= (2 * chegando * doMeioX) / longe;
      paraZ -= (2 * chegando * doMeioZ) / longe;
      bateu = true;
    }
    if (bateu) tiro.angulo = Math.atan2(paraX, paraZ);
  }

  function moverTiro(grupo, tiro, segundos, jogador, podeFerir, centro, alturaDoJogador) {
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
        eventos.aoEstourarComBicho(tiro.x, tiro.altura, tiro.z, grupo.tipo.cor);
      }
      return true;
    }
    if (tiro.lote?.jaAcertou) {
      tiro.sumindo = 0;
      return true;
    }
    if (grupo.tipo.ehDoJogador || tiro.desce) mudarAltura(tiro, segundos, grupo.tipo.altura);
    if (tiro.parado > 0) {
      tiro.parado -= segundos;
      tiro.angulo = Math.atan2(jogador.x - tiro.x, jogador.z - tiro.z); // olha para ele
      return true;
    }
    tiro.angulo += tiro.curva * segundos;
    if (grupo.tipo.persegue) {
      const falta = Math.atan2(jogador.x - tiro.x, jogador.z - tiro.z) - tiro.angulo;
      const maximo = grupo.tipo.persegue * segundos;
      tiro.angulo += Math.max(-maximo, Math.min(maximo, Math.atan2(Math.sin(falta), Math.cos(falta))));
    }
    if (grupo.tipo.quica) quicar(tiro, segundos);
    const direcaoX = Math.sin(tiro.angulo);
    const direcaoZ = Math.cos(tiro.angulo);
    tiro.x += direcaoX * tiro.velocidade * segundos;
    tiro.z += direcaoZ * tiro.velocidade * segundos;
    const acabou = tiro.tempo >= (tiro.duracao || (grupo.tipo.duracao ?? VIDA_MAXIMA));
    if (acabou && grupo.tipo.lascas) estourarEmLascas(tiro, grupo.tipo.lascas);
    const passouDaIlha = Math.hypot(tiro.x - centro.x, tiro.z - centro.z) > RAIO_DA_ILHA + PASSA_DA_PRAIA;
    if (acabou || (passouDaIlha && !(grupo.tipo.quica && obterIlhaDeBlocosEm(tiro.x, tiro.z)))) {
      tiro.sumindo = 0;
      return true;
    }
    if (grupo.tipo.ehDoJogador && eventos.acertarComTiro(tiro)) tiro.sumindo = 0; // também nascendo: o inimigo pode estar colado
    if (tiro.tempo < TEMPO_CRESCENDO || tiro.sumindo >= 0) return true;
    if (!grupo.tipo.quica) for (const solido of obterSolidos()) {
      if (Math.hypot(tiro.x - solido.x, tiro.z - solido.z) > (solido.raio || 0) + RAIO_DO_TIRO_NO_SOLIDO) continue;
      tiro.sumindo = 0;
      return true;
    }
    if (podeFerir && !grupo.tipo.ehDoJogador && alturaDoJogador < ALTURA_QUE_PASSA_POR_CIMA && Math.hypot(tiro.x - jogador.x, tiro.z - jogador.z) < (grupo.tipo.raioDoAcerto ?? RAIO_DO_ACERTO)) {
      // Só some se machucou (quem acabou de apanhar está protegido: o tiro atravessa)
      if (eventos.ferir(tiro.x - direcaoX, tiro.z - direcaoZ, grupo.tipo.ehDeMob)) {
        tiro.sumindo = 0;
        if (grupo.tipo.cega) eventos.cegar();
        if (tiro.lote) tiro.lote.jaAcertou = true;
      }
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
    angulos.set(tipo.rolaParaAFrente ? (tiro.tempo * tiro.velocidade) / tipo.rolaParaAFrente : 0, tipo.gira ? tiro.tempo * tipo.gira : tiro.angulo, tipo.rola ? tiro.tempo * tipo.rola : tipo.tomba ? Math.sin(tiro.tempo * 9) * 0.5 : 0);
    giroDoTiro.setFromEuler(angulos);
    posicaoDoTiro.set(tiro.x, tiro.altura, tiro.z);
    tamanhoDoTiro.setScalar(tamanho);
    if (tipo.ehBolha) {
      giroDoTiro.identity();
      const balanco = Math.sin(tiro.tempo * 7 + tiro.tamanho * 40) * 0.07; // mole
      tamanhoDoTiro.set(tamanho * (1 + balanco), tamanho * (1 - balanco), tamanho * (1 + balanco));
      posicaoDoTiro.y += Math.sin(tiro.tempo * 3 + tiro.tamanho * 40) * 0.08;
    }
    matriz.compose(posicaoDoTiro, giroDoTiro, tamanhoDoTiro);
    for (const malha of malhas) malha.setMatrixAt(indice, matriz);
    grupo.sorte.array[indice] = tiro.sorte;
    posicaoDoTiro.y = 0.07;
    matriz.compose(posicaoDoTiro, SEM_GIRO, tamanhoDoTiro);
    mancha.setMatrixAt(indice, matriz);
  }

  return {
    soltar,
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
      eventos.aoLimpar(true);
      for (const nome in grupos) {
        const { lista, vivos, tipo } = grupos[nome];
        if (tipo.ehDoJogador) continue;
        for (let i = 0; i < vivos; i++) if (lista[i].sumindo < 0) lista[i].esperaDoEstouro = estouro.medirEspera(lista[i].x, lista[i].z);
      }
    },
    // Todos somem. comEstouro: com uma fumacinha em alguns (acabou uma fase)
    limpar(comEstouro = false) {
      eventos.aoLimpar(comEstouro);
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
    // Os que machucam o jogador
    contar() {
      let total = 0;
      for (const nome in grupos) if (!grupos[nome].tipo.ehDoJogador) total += grupos[nome].vivos;
      return total;
    },
    // Só para testes: a lista de um tipo
    lerTiros: (nomeDoTipo) => grupos[nomeDoTipo].lista.slice(0, grupos[nomeDoTipo].vivos),
    // jogador: a posição dele; centro: o meio da ilha onde se luta; alturaDoJogador: a que conta para apanhar (no combo no ar, a do chão)
    atualizar(segundos, jogador, podeFerir, centro, alturaDoJogador) {
      passarTempoDaOndaDeChoque(segundos);
      passarTempoDosTiros(segundos);
      for (const nome in grupos) {
        const grupo = grupos[nome];
        if (grupo.vivos === 0 && !grupo.mancha.visible) continue;
        for (let i = grupo.vivos - 1; i >= 0; i--) {
          if (!moverTiro(grupo, grupo.lista[i], segundos, jogador, podeFerir, centro, alturaDoJogador)) retirar(grupo, i);
        }
        for (let i = 0; i < grupo.vivos; i++) desenharTiro(grupo, grupo.lista[i], i);
        for (const malha of grupo.malhas) mostrarVivos(malha, grupo.vivos);
        mostrarVivos(grupo.mancha, grupo.vivos);
        grupo.sorte.needsUpdate = true;
      }
    },
  };
}
