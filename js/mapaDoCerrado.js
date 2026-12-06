// Mapa do Cerrado (etapa 18, GDD 13.1.1 "Chapada das Caldeiras"): uma ilha de 64 x 64 m
// dividida em 16 áreas de 16 x 16 m (grade 4 x 4), separadas por paredes retas e finas com
// portas. Plataformas são caixas quadradas com rampas retas; duas cavernas (caminho e arena
// debaixo da terra) têm um teto que some quando o jogador entra. Em volta, água escura.
// Colunas (x): A = -24, B = -8, C = 8, D = 24 (centro de cada área).
// Linhas  (z): 1 = -24 (norte, longe da câmera), 2 = -8, 3 = 8, 4 = 24 (sul, onde o jogador chega).
//   Ferrovia (sudoeste):  A4 chegada e trilhos, A3 vagões tombados, B4 e B3 morros.
//   Chaminés (sudeste):   C4 e C3 cupinzeiros-chaminés, D4 campo, D3 plataforma com rampa
//                         (a rampa sobe do lado da entrada da caverna de D2).
//   Veredas (noroeste):   A2 poça e buritis, A1 plataforma de 2 andares, B1 poça (sem saída),
//                         B2 arena debaixo da terra (caverna).
//   Capelobo (nordeste):  C2 mato, D2 caminho debaixo da terra, C1 + D1 arena do Capelobo.
// O chão com altura fica em terreno.js. Desempenho: as peças repetidas são juntadas numa malha
// só por cor, e a neblina esconde o que está longe.
// Modelos segundo o MODELAGEM.md: vértices à mão, contorno grosso e toon de 2 tons.
import * as THREE from 'three';
import { anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D, juntarGeometrias, criarGeometriaDoContorno } from './geometriaFacetada.js';
import { OPCOES_DOS_MAPAS, criarCenaDoMapa, criarChao, criarPedra, adicionarAguaEmVolta } from './cenario.js';
import {
  obterMaterial, obterMaterialDoContorno, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { criarMobsDoMapa } from './mobs.js';
import { criarCapelobo } from './chefes.js';
import { criarPontosDeColeta } from './materiais.js';
import { definirTerreno, obterAlturaDoChao, acharTunel } from './terreno.js';

// ===== Medidas e cores =====
const TAMANHO_DO_MAPA = 64;
const LIMITE_DO_MAPA = TAMANHO_DO_MAPA / 2 - 0.5; // a beira da ilha
const COR_DO_CEU = 0x4a2416; // fuligem alaranjada
const INICIO_DA_NEBLINA = 16;
const FIM_DA_NEBLINA = 40;
const ALTURA_DAS_PAREDES = 2.4; // baixas o bastante para a câmera (atrás e acima) ver o jogador
const ESPESSURA_DAS_PAREDES = 0.5;
const LARGURA_DAS_PORTAS = 4;
const ALTURA_DAS_CAVERNAS = 2.8; // topo do teto
const ESPESSURA_DO_TETO = 0.5;
const LARGURA_DAS_RAMPAS = 3;
const LARGURA_DOS_CAMINHOS = 2.4;
const ESPESSURA_DO_CONTORNO_DO_CENARIO = 0.05;
const POSICAO_INICIAL = { x: -24, z: 27 };
const POSICAO_DO_CAPELOBO = { x: 14, z: -25 };
const QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR = 2;
// Dentro da caverna: o teto fica quase invisível e a luz diminui
const OPACIDADE_DO_TETO_POR_DENTRO = 0.12;
const LUZ_DENTRO_DA_CAVERNA = 0.55;
const RAPIDEZ_DO_TETO = 6;

const CORES = {
  chaoClaro: 0x8a5a34, chaoEscuro: 0x7e5230,
  parede: 0x6e5a52, // pedra de ferro oxidado
  topoDaParede: 0xa08e7e, // mais clara: de cima, a parede se destaca do chão
  topoDaPlataforma: 0x8a7a3a, // capim seco
  rampa: 0x9a6e46,
  morro: 0x86603a,
  caminho: 0xd2a874, // terra batida, mais clara que o chão
  troncoRetorcido: 0x6a3a26, copaSeca: 0x5e6a2a,
  troncoDoBuriti: 0x6a5032, folhasDoBuriti: 0x4a8a3a,
  agua: 0x2a6a66,
  trilho: 0x4a3a34, dormente: 0x5a3a22,
  vagao: 0x8a3a22, tetoDoVagao: 0x5a2a1a,
  latao: 0xb8863a, cupinzeiro: 0x9a5a3a,
  pedra: 0x7a6a5e,
};

// ===== Desenho do mapa (coordenadas do mundo, em metros) =====

// Paredes finas: [x, z de, z até] (verticais, ao longo de z) ou [z, x de, x até] (horizontais).
// porta: onde fica o meio da porta (null = parede inteira). Onde não há parede, as áreas são
// abertas entre si ou o limite é a própria caverna.
const PAREDES_AO_LONGO_DE_Z = [
  { x: -16, de: -32, ate: -16, porta: -24 }, // A1 | B1
  { x: -16, de: 0, ate: 16, porta: 8 }, // A3 | B3
  { x: -16, de: 16, ate: 32, porta: 24 }, // A4 | B4
  { x: 0, de: -32, ate: -16, porta: null }, // B1 | C1 (fechada: B1 não tem saída)
  { x: 0, de: 16, ate: 32, porta: 24 }, // B4 | C4
  { x: 16, de: 0, ate: 16, porta: 8 }, // C3 | D3
  { x: 16, de: 16, ate: 32, porta: 24 }, // C4 | D4
];
const PAREDES_AO_LONGO_DE_X = [
  { z: -16, de: -32, ate: -16, porta: -24 }, // A1 | A2
  { z: -16, de: 0, ate: 16, porta: 8 }, // C1 | C2 (entrada da arena)
  { z: 0, de: -32, ate: -16, porta: -24 }, // A2 | A3
  { z: 0, de: 0, ate: 16, porta: 8 }, // C2 | C3
  { z: 16, de: -32, ate: -16, porta: -24 }, // A3 | A4
  { z: 16, de: -16, ate: 0, porta: -8 }, // B3 | B4
  { z: 16, de: 0, ate: 16, porta: null }, // C3 | C4 (fechada)
  { z: 16, de: 16, ate: 32, porta: 24 }, // D3 | D4
];

// Plataformas (caixas quadradas) e as rampas retas para subir nelas
const PLATAFORMAS = [
  { x0: 25, x1: 32, z0: 6, z1: 14, altura: 2.5 }, // D3
  { x0: -32, x1: -21, z0: -32, z1: -22, altura: 2.4 }, // A1, primeiro andar
  { x0: -32, x1: -27, z0: -32, z1: -27, altura: 4.2 }, // A1, segundo andar
];
const RAMPAS = [
  { de: [28.5, 1], ate: [28.5, 6], alturaDe: 0, alturaAte: 2.5 }, // D3, subindo do lado da caverna
  { de: [-24, -17], ate: [-24, -22], alturaDe: 0, alturaAte: 2.4 }, // A1, logo depois da porta de A2
  { de: [-22, -29.5], ate: [-27, -29.5], alturaDe: 2.4, alturaAte: 4.2, largura: 2.5 }, // A1, do 1º para o 2º andar
];

// Cavernas: uma caixa de pedra com teto; por dentro, túneis (o chão em 0) e as paredes sólidas.
//   area: a caixa toda (o teto cobre tudo); tuneis: onde se anda por baixo; paredes: o resto.
const CAVERNAS = [
  { // B2: arena debaixo da terra, com entrada ao sul (de B3) e a leste (para C2)
    area: [-16, 0, -16, 0],
    tuneis: [
      { de: [-8, -13.5], ate: [-8, -2.5], largura: 11 },
      { de: [-8, -3], ate: [-8, 0.4], largura: 3 },
      { de: [-3, -8], ate: [0.4, -8], largura: 3 },
    ],
    paredes: [[-16, -13.5, -16, 0], [-13.5, 0, -16, -13.5], [-13.5, -9.5, -2.5, 0], [-6.5, 0, -2.5, 0], [-2.5, 0, -13.5, -9.5], [-2.5, 0, -6.5, -2.5]],
  },
  { // D2: caminho debaixo da terra, de D3 até a arena do Capelobo
    area: [16, 32, -16, 0],
    tuneis: [{ de: [24, 0.4], ate: [24, -16.4], largura: 3.5 }],
    paredes: [[16, 22.25, -16, 0], [25.75, 32, -16, 0]],
  },
];

// Morros suaves (dá para andar por cima)
const MORROS = [
  { tipo: 'morro', x: -6, z: 12, raio: 3.5, altura: 1.1 }, // B3
  { tipo: 'morro', x: -5, z: 29, raio: 3, altura: 1 }, // B4
];

// Caminhos de terra batida (ligam as portas)
const CAMINHOS = [
  [[-24, 30], [-24, -17]], [[-24, -17], [-18, -20]], [[-18, -20], [-16, -24]], [[-16, -24], [-9, -24]],
  [[-24, 8], [21, 8]], [[8, 8], [8, -20]],
  [[-8, 8], [-8, 0.4]], [[-8, 0.4], [-8, -8]], [[-8, -8], [8, -8]],
  [[-24, 24], [24, 24]], [[24, 24], [24, 16]], [[24, 16], [21, 13]], [[21, 13], [21, 3]], [[21, 3], [24, 0.4]],
  [[24, -16.4], [20, -21]],
];

// ===== Sorteio com semente: o mapa sai sempre igual =====
function criarSorteio(semente) {
  let estado = semente;
  return () => {
    estado = (estado * 16807) % 2147483647;
    return (estado - 1) / 2147483646;
  };
}

// Retângulo [x de, x até, z de, z até] na ordem que criarPecaPorAneis espera (girando em volta)
function criarQuadrado(x0, x1, z0, z1) {
  return [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
}

// Polígono irregular em volta de (x, z), na ordem que criarPecaPorAneis espera
function criarPoligonoIrregular(centroX, centroZ, raio, lados, sorteio, variacao = 0.15) {
  return anelRedondo(lados, raio, raio).map(([x, z]) => {
    const escala = 1 - variacao + sorteio() * variacao * 2;
    return [centroX + x * escala, centroZ + z * escala];
  });
}

// Retângulo ao longo de um segmento (de → até), na ordem que criarPecaPorAneis espera
function criarRetanguloDoSegmento(de, ate, largura, folgaNasPontas = 0) {
  const comprimento = Math.hypot(ate[0] - de[0], ate[1] - de[1]);
  const direcaoX = (ate[0] - de[0]) / comprimento;
  const direcaoZ = (ate[1] - de[1]) / comprimento;
  const ladoX = -direcaoZ * largura / 2;
  const ladoZ = direcaoX * largura / 2;
  const inicioX = de[0] - direcaoX * folgaNasPontas;
  const inicioZ = de[1] - direcaoZ * folgaNasPontas;
  const fimX = ate[0] + direcaoX * folgaNasPontas;
  const fimZ = ate[1] + direcaoZ * folgaNasPontas;
  return ordenarEmVolta([[inicioX + ladoX, inicioZ + ladoZ], [fimX + ladoX, fimZ + ladoZ], [fimX - ladoX, fimZ - ladoZ], [inicioX - ladoX, inicioZ - ladoZ]]);
}

// Põe os cantos na ordem dos anéis (girando de +z para +x em volta do centro)
function ordenarEmVolta(pontos) {
  const centroX = pontos.reduce((soma, ponto) => soma + ponto[0], 0) / pontos.length;
  const centroZ = pontos.reduce((soma, ponto) => soma + ponto[1], 0) / pontos.length;
  return pontos.slice().sort((a, b) => Math.atan2(a[0] - centroX, a[1] - centroZ) - Math.atan2(b[0] - centroX, b[1] - centroZ));
}

// Distância de um ponto até um segmento
function medirDistanciaAoSegmento(x, z, [ax, az], [bx, bz]) {
  const comprimentoX = bx - ax;
  const comprimentoZ = bz - az;
  const proporcao = Math.max(0, Math.min(1, ((x - ax) * comprimentoX + (z - az) * comprimentoZ) / (comprimentoX * comprimentoX + comprimentoZ * comprimentoZ)));
  return Math.hypot(x - (ax + comprimentoX * proporcao), z - (az + comprimentoZ * proporcao));
}

// ===== Juntar peças: uma malha (e um contorno) por cor =====
function criarJuntador() {
  const porCor = new Map();
  return {
    // geometria já em coordenadas do mundo (matriz opcional)
    adicionar(cor, geometria, matriz = null) {
      if (!porCor.has(cor)) porCor.set(cor, []);
      porCor.get(cor).push({ geometria, matriz });
    },
    colocarNaCena(cena, coresSemContorno = []) {
      for (const [cor, lista] of porCor) {
        const geometria = juntarGeometrias(lista);
        cena.add(new THREE.Mesh(geometria, obterMaterial(cor, OPCOES_DOS_MAPAS)));
        if (coresSemContorno.includes(cor)) continue;
        cena.add(new THREE.Mesh(criarGeometriaDoContorno(geometria, ESPESSURA_DO_CONTORNO_DO_CENARIO), obterMaterialDoContorno(OPCOES_DOS_MAPAS)));
      }
    },
  };
}

// ===== Peças do cenário =====

// Caixa reta (paredes, plataformas, teto): só os lados e o topo
function criarCaixaNoMundo(x0, x1, z0, z1, alturaDeBaixo, alturaDeCima) {
  const cantos = criarQuadrado(x0, x1, z0, z1);
  return criarPecaPorAneis([{ y: alturaDeBaixo, pontos: cantos }, { y: alturaDeCima, pontos: cantos }], { fecharEmbaixo: false });
}

// Caixa centrada na origem (vagões, trilhos, dormentes)
const criarCaixa = (largura, altura, profundidade) =>
  criarCaixaNoMundo(-largura / 2, largura / 2, -profundidade / 2, profundidade / 2, 0, altura);

// Rampa: cunha reta subindo de alturaDe até alturaAte
function adicionarRampa(juntador, rampa) {
  const cantos = criarRetanguloDoSegmento(rampa.de, rampa.ate, rampa.largura);
  const comprimentoX = rampa.ate[0] - rampa.de[0];
  const comprimentoZ = rampa.ate[1] - rampa.de[1];
  const comprimentoAoQuadrado = comprimentoX * comprimentoX + comprimentoZ * comprimentoZ;
  const alturaNoCanto = ([x, z]) => {
    const proporcao = ((x - rampa.de[0]) * comprimentoX + (z - rampa.de[1]) * comprimentoZ) / comprimentoAoQuadrado;
    return rampa.alturaDe + (rampa.alturaAte - rampa.alturaDe) * proporcao + 0.03;
  };
  juntador.adicionar(CORES.rampa, criarPecaPorAneis3D([
    { pontos: cantos.map(([x, z]) => [x, Math.min(rampa.alturaDe, 0) - 0.05, z]) },
    { pontos: cantos.map((canto) => [canto[0], alturaNoCanto(canto), canto[1]]) },
  ], { fecharEmbaixo: false }));
}

// Morro suave: anéis descendo do topo até o chão (a mesma curva do terreno)
function adicionarMorro(juntador, morro, sorteio) {
  const aneis = [];
  for (const fracao of [1, 0.75, 0.5, 0.25]) {
    const subida = 1 - fracao;
    const altura = morro.altura * subida * subida * (3 - 2 * subida);
    aneis.push({ y: fracao === 1 ? -0.1 : altura + 0.03, pontos: criarPoligonoIrregular(morro.x, morro.z, morro.raio * fracao, 8, sorteio, 0.05) });
  }
  aneis.push({ y: morro.altura + 0.03, pontos: [[morro.x, morro.z]] });
  juntador.adicionar(CORES.morro, criarPecaPorAneis(aneis, { fecharEmbaixo: false }));
}

// Faixa de caminho (terra clara) rente ao chão
function adicionarCaminho(juntador, de, ate) {
  const cantos = criarRetanguloDoSegmento(de, ate, LARGURA_DOS_CAMINHOS, LARGURA_DOS_CAMINHOS / 2);
  juntador.adicionar(CORES.caminho, criarPecaPorAneis([
    { y: 0.015, pontos: cantos },
    { y: 0.025, pontos: cantos },
  ], { fecharEmbaixo: false }));
}

// Árvore retorcida de casca de ferro: tronco torto e copa achatada
const criarTroncoRetorcido = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(5, 0.22, 0.22) },
  { y: 0.9, pontos: anelRedondo(5, 0.16, 0.16).map(([x, z]) => [x + 0.25, z]) },
  { y: 1.7, pontos: anelRedondo(5, 0.13, 0.13).map(([x, z]) => [x - 0.1, z + 0.15]) },
  { y: 2.3, pontos: anelRedondo(5, 0.09, 0.09).map(([x, z]) => [x + 0.15, z + 0.1]) },
]);
const criarCopaSeca = () => criarPecaPorAneis([
  { y: 2.0, pontos: anelRedondo(6, 0.9, 0.8).map(([x, z]) => [x + 0.15, z + 0.1]) },
  { y: 2.45, pontos: anelRedondo(6, 1.35, 1.2).map(([x, z], i) => [x * (i % 2 ? 1.1 : 0.9) + 0.15, z + 0.1]) },
  { y: 2.85, pontos: anelRedondo(6, 0.8, 0.7).map(([x, z]) => [x + 0.15, z + 0.1]) },
  { y: 3.0, pontos: [[0.15, 0.1]] },
]);
// Buriti: tronco reto e alto, coroa de folhas em estrela
const criarTroncoDoBuriti = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(5, 0.2, 0.2) },
  { y: 4.4, pontos: anelRedondo(5, 0.16, 0.16) },
]);
const criarFolhasDoBuriti = () => criarPecaPorAneis([
  { y: 4.2, pontos: [[0, 0]] },
  { y: 4.6, pontos: anelRedondo(12, 1.0, 1.0).map(([x, z], i) => (i % 2 ? [x * 0.35, z * 0.35] : [x * 1.9, z * 1.9])) },
  { y: 4.85, pontos: [[0, 0]] },
]);
// Cano de latão deitado (vazando nas veredas)
const criarCanoDeitado = () => criarPecaPorAneis([
  { y: -1.6, pontos: anelRedondo(6, 0.22, 0.22) },
  { y: 1.6, pontos: anelRedondo(6, 0.22, 0.22) },
]);
// Cupinzeiro-chaminé: monte de terra irregular afinando para cima, com um cano de latão no topo
const criarCupinzeiro = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 1.0, 0.9).map(([x, z], i) => [x * (i % 2 ? 1.1 : 0.9), z]) },
  { y: 0.9, pontos: anelRedondo(7, 0.75, 0.7).map(([x, z], i) => [x + (i % 3 ? 0 : 0.08), z]) },
  { y: 1.9, pontos: anelRedondo(7, 0.5, 0.48).map(([x, z]) => [x + 0.06, z]) },
  { y: 2.8, pontos: anelRedondo(7, 0.28, 0.26).map(([x, z]) => [x + 0.1, z - 0.05]) },
], { fecharEmbaixo: false });
const criarCanoDoCupinzeiro = () => criarPecaPorAneis([
  { y: 2.6, pontos: anelRedondo(6, 0.16, 0.16).map(([x, z]) => [x + 0.1, z - 0.05]) },
  { y: 3.3, pontos: anelRedondo(6, 0.16, 0.16).map(([x, z]) => [x + 0.1, z - 0.05]) },
  { y: 3.4, pontos: anelRedondo(6, 0.24, 0.24).map(([x, z]) => [x + 0.1, z - 0.05]) },
  { y: 3.5, pontos: anelRedondo(6, 0.24, 0.24).map(([x, z]) => [x + 0.1, z - 0.05]) },
], { fecharEmbaixo: false, fecharEmCima: false });

const eixoY = new THREE.Vector3(0, 1, 0);
function criarMatriz(x, y, z, giroY = 0, escala = 1, giroExtra = null) {
  const giro = new THREE.Quaternion().setFromAxisAngle(eixoY, giroY);
  if (giroExtra) giro.multiply(giroExtra);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), giro, new THREE.Vector3(escala, escala, escala));
}

// ===== O mapa =====

// Devolve o mapa no formato que a tela de missão usa (ver telaDeMissao.js)
export function criarMapaDoCerrado() {
  const sorteio = criarSorteio(1817);
  const cena = criarCenaDoMapa({
    corDoCeu: COR_DO_CEU, inicioDaNeblina: INICIO_DA_NEBLINA, fimDaNeblina: FIM_DA_NEBLINA,
    corDaLuzAmbiente: 0x8a5a4a, corDoSol: 0xffa870,
  });
  const luzes = cena.children.filter((filho) => filho.isLight);
  const intensidadesNormais = luzes.map((luz) => luz.intensity);
  cena.add(criarChao(TAMANHO_DO_MAPA, 4, CORES.chaoClaro, CORES.chaoEscuro));
  adicionarAguaEmVolta(cena, TAMANHO_DO_MAPA, CORES.chaoEscuro); // é uma ilha: sem paredes em volta

  const terreno = [];
  const obstaculos = [];
  const juntador = criarJuntador();
  const portas = [];

  // Bloco sólido: entra no terreno (não dá para subir) e no desenho
  // corDoTopo: uma tampa fina por cima (null = sem tampa)
  function adicionarBloco(x0, x1, z0, z1, altura, corDoTopo = CORES.topoDaParede) {
    terreno.push({ tipo: 'planalto', pontos: criarQuadrado(x0, x1, z0, z1), altura });
    juntador.adicionar(CORES.parede, criarCaixaNoMundo(x0, x1, z0, z1, -0.05, altura));
    if (corDoTopo !== null) juntador.adicionar(corDoTopo, criarCaixaNoMundo(x0 + 0.02, x1 - 0.02, z0 + 0.02, z1 - 0.02, altura, altura + 0.04));
  }

  // ----- Paredes finas entre as áreas, cada uma com uma porta (ou inteira) -----
  const meiaEspessura = ESPESSURA_DAS_PAREDES / 2;
  const meiaPorta = LARGURA_DAS_PORTAS / 2;
  // Divide o trecho [de, até] em dois pedaços, deixando o vão da porta
  const separarPelaPorta = ({ de, ate, porta }) => (porta === null ? [[de, ate]] : [[de, porta - meiaPorta], [porta + meiaPorta, ate]]);
  for (const parede of PAREDES_AO_LONGO_DE_Z) {
    for (const [de, ate] of separarPelaPorta(parede)) adicionarBloco(parede.x - meiaEspessura, parede.x + meiaEspessura, de, ate, ALTURA_DAS_PAREDES);
    if (parede.porta !== null) portas.push([parede.x, parede.porta]);
  }
  for (const parede of PAREDES_AO_LONGO_DE_X) {
    for (const [de, ate] of separarPelaPorta(parede)) adicionarBloco(de, ate, parede.z - meiaEspessura, parede.z + meiaEspessura, ALTURA_DAS_PAREDES);
    if (parede.porta !== null) portas.push([parede.porta, parede.z]);
  }

  // ----- Plataformas e rampas (dá para subir e lutar lá em cima) -----
  for (const { x0, x1, z0, z1, altura } of PLATAFORMAS) {
    adicionarBloco(x0, x1, z0, z1, altura, CORES.topoDaPlataforma);
  }
  for (const rampa of RAMPAS) {
    const formaDaRampa = { tipo: 'rampa', largura: LARGURA_DAS_RAMPAS, ...rampa };
    terreno.push(formaDaRampa);
    adicionarRampa(juntador, formaDaRampa);
  }

  // ----- Cavernas: paredes sólidas embaixo, túneis por onde se anda e o teto por cima -----
  // O teto tem material próprio: fica quase transparente quando o jogador está debaixo dele
  const materialDoTeto = aplicarCurvaturaDoMundo(obterMaterial(CORES.parede, OPCOES_DOS_MAPAS).clone());
  materialDoTeto.transparent = true;
  const pecasDoTeto = [];
  for (const caverna of CAVERNAS) {
    for (const tunel of caverna.tuneis) terreno.push({ tipo: 'tunel', ...tunel });
    for (const [x0, x1, z0, z1] of caverna.paredes) adicionarBloco(x0, x1, z0, z1, ALTURA_DAS_CAVERNAS - ESPESSURA_DO_TETO, null); // o teto cobre
    const [x0, x1, z0, z1] = caverna.area;
    const geometriaDoTeto = criarCaixaNoMundo(x0, x1, z0, z1, ALTURA_DAS_CAVERNAS - ESPESSURA_DO_TETO, ALTURA_DAS_CAVERNAS + 0.02);
    const teto = new THREE.Mesh(geometriaDoTeto, materialDoTeto);
    const contornoDoTeto = new THREE.Mesh(criarGeometriaDoContorno(geometriaDoTeto, ESPESSURA_DO_CONTORNO_DO_CENARIO), obterMaterialDoContorno(OPCOES_DOS_MAPAS));
    cena.add(teto, contornoDoTeto);
    pecasDoTeto.push({ teto, contornoDoTeto });
  }
  let opacidadeDoTeto = 1;

  // ----- Morros suaves -----
  for (const morro of MORROS) {
    terreno.push(morro);
    adicionarMorro(juntador, morro, sorteio);
  }

  // O terreno já vale (para colocar mobs, árvores e pontos de coleta na altura certa)
  definirTerreno(terreno);

  // ----- Caminhos -----
  for (const [de, ate] of CAMINHOS) adicionarCaminho(juntador, de, ate);
  const estaPertoDeUmCaminho = (x, z, folga) => CAMINHOS.some(([de, ate]) => medirDistanciaAoSegmento(x, z, de, ate) < folga);

  // ----- Ferrovia (A4) e vagões tombados (A4, A3) -----
  for (let z = 31; z >= 17.5; z -= 1.3) {
    juntador.adicionar(CORES.dormente, criarCaixa(2.2, 0.12, 0.35), criarMatriz(-29.5, 0, z));
  }
  for (const x of [-30.2, -28.8]) juntador.adicionar(CORES.trilho, criarCaixa(0.12, 0.22, 14), criarMatriz(x, 0, 24.5));
  const vagaoDeitado = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 1.35);
  for (const [x, z, giro] of [[-19.5, 20.5, 0.3], [-28.5, 5, -0.5], [-20, 3, 1.2]]) {
    juntador.adicionar(CORES.vagao, criarCaixa(1.8, 3.4, 1.7), criarMatriz(x, 0.9, z, giro, 1, vagaoDeitado));
    juntador.adicionar(CORES.tetoDoVagao, criarCaixa(1.9, 0.15, 1.8), criarMatriz(x, 0.9, z, giro, 1, vagaoDeitado));
    // Obstáculo: dois círculos ao longo do vagão deitado
    obstaculos.push({ x: x + Math.cos(giro) * 0.9, z: z - Math.sin(giro) * 0.9, raio: 1.1 }, { x: x - Math.cos(giro) * 0.9, z: z + Math.sin(giro) * 0.9, raio: 1.1 });
  }

  // ----- Veredas (A2, B1): poças, buritis e canos vazando -----
  for (const [x, z, raio] of [[-27, -9, 3], [-7, -26, 3.2]]) {
    const pontos = criarPoligonoIrregular(x, z, raio, 9, sorteio, 0.12);
    juntador.adicionar(CORES.agua, criarPecaPorAneis([{ y: 0.02, pontos }, { y: 0.035, pontos }], { fecharEmbaixo: false }));
    for (let i = 0; i < 4; i++) {
      const angulo = (i / 4) * Math.PI * 2 + sorteio();
      const buritiX = x + Math.sin(angulo) * (raio + 1.2);
      const buritiZ = z + Math.cos(angulo) * (raio + 1.2);
      if (obterAlturaDoChao(buritiX, buritiZ) > 0 || estaPertoDeUmCaminho(buritiX, buritiZ, 1.8)) continue;
      const matriz = criarMatriz(buritiX, 0, buritiZ, sorteio() * 6, 0.9 + sorteio() * 0.3);
      juntador.adicionar(CORES.troncoDoBuriti, criarTroncoDoBuriti(), matriz);
      juntador.adicionar(CORES.folhasDoBuriti, criarFolhasDoBuriti(), matriz);
      obstaculos.push({ x: buritiX, z: buritiZ, raio: 0.35 });
    }
  }
  const canoDeitado = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
  for (const [x, z, giro] of [[-21, -11, 0.4], [-3, -21, -0.8]]) {
    juntador.adicionar(CORES.latao, criarCanoDeitado(), criarMatriz(x, 0.25, z, giro, 1, canoDeitado));
    obstaculos.push({ x: x + Math.cos(giro) * 1, z: z - Math.sin(giro) * 1, raio: 0.5 }, { x: x - Math.cos(giro) * 1, z: z + Math.sin(giro) * 1, raio: 0.5 });
  }

  // ----- Árvores retorcidas e pedras soltas, sorteadas longe dos caminhos, paredes e portas -----
  const ehArenaDoCapelobo = (x, z) => x > 0 && z < -16;
  const lugaresOcupados = [[POSICAO_INICIAL.x, POSICAO_INICIAL.z, 4], ...portas.map(([x, z]) => [x, z, 3])];
  const estaLivre = (x, z, folga) =>
    obterAlturaDoChao(x, z) === 0 && obterAlturaDoChao(x + folga, z) === 0 && obterAlturaDoChao(x - folga, z) === 0 &&
    obterAlturaDoChao(x, z + folga) === 0 && obterAlturaDoChao(x, z - folga) === 0 &&
    !acharTunel(x, z) && !acharTunel(x, z + folga + 1) && !acharTunel(x + folga + 1, z) &&
    !estaPertoDeUmCaminho(x, z, folga + 1.5) && !ehArenaDoCapelobo(x, z) &&
    !(x < -26 && z > 16) && // trilhos
    lugaresOcupados.every(([ox, oz, raio]) => Math.hypot(x - ox, z - oz) > raio + folga);
  const sortearLugar = () => [(sorteio() - 0.5) * (TAMANHO_DO_MAPA - 3), (sorteio() - 0.5) * (TAMANHO_DO_MAPA - 3)];
  for (let tentativa = 0, arvores = 0; tentativa < 400 && arvores < 22; tentativa++) {
    const [x, z] = sortearLugar();
    if (!estaLivre(x, z, 1.5)) continue;
    const matriz = criarMatriz(x, 0, z, sorteio() * 6, 0.8 + sorteio() * 0.4);
    if (x < -16 && z < 0) {
      juntador.adicionar(CORES.troncoDoBuriti, criarTroncoDoBuriti(), matriz);
      juntador.adicionar(CORES.folhasDoBuriti, criarFolhasDoBuriti(), matriz);
    } else {
      juntador.adicionar(CORES.troncoRetorcido, criarTroncoRetorcido(), matriz);
      juntador.adicionar(CORES.copaSeca, criarCopaSeca(), matriz);
    }
    obstaculos.push({ x, z, raio: 0.4 });
    lugaresOcupados.push([x, z, 2]);
    arvores++;
  }
  for (let tentativa = 0, pedras = 0; tentativa < 300 && pedras < 12; tentativa++) {
    const [x, z] = sortearLugar();
    if (!estaLivre(x, z, 1.2)) continue;
    const tamanho = 0.6 + sorteio() * 0.7;
    juntador.adicionar(CORES.pedra, criarPedra(), criarMatriz(x, 0, z, x * 0.7 + z, tamanho));
    obstaculos.push({ x, z, raio: 0.8 * tamanho });
    lugaresOcupados.push([x, z, 1.5]);
    pedras++;
  }

  juntador.colocarNaCena(cena, [CORES.caminho, CORES.agua]);

  // ----- Cupinzeiros-chaminés (C4, C3 e cobertura na arena do Capelobo) -----
  for (const [x, z, tamanho] of [[5, 28, 1], [12, 20, 0.9], [12, 13, 1.1], [3, 3, 0.9], [6, -27, 1], [22, -21, 0.9], [25, -28, 1.1]]) {
    const cupinzeiro = new THREE.Group();
    adicionarPecaComContorno(cupinzeiro, 'cupinzeiro', criarCupinzeiro, obterMaterial(CORES.cupinzeiro, OPCOES_DOS_MAPAS), OPCOES_DOS_MAPAS, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(cupinzeiro, 'cano-do-cupinzeiro', criarCanoDoCupinzeiro, obterMaterial(CORES.latao, OPCOES_DOS_MAPAS), OPCOES_DOS_MAPAS, CONTORNO_DOS_DETALHES);
    cupinzeiro.position.set(x, obterAlturaDoChao(x, z), z);
    cupinzeiro.scale.setScalar(tamanho);
    cupinzeiro.rotation.y = x + z;
    cena.add(cupinzeiro);
    obstaculos.push({ x, z, raio: 0.9 * tamanho });
  }

  // ----- Seriemas (uma em cima da plataforma de D3, duas na caverna) e as guardadas para o Capelobo -----
  const mobsDoMapa = criarMobsDoMapa(cena, [
    [8, 27], [27, 22], [-12, 4], [28.5, 10], [-27, -4], [-10, -10], [-5, -12], [10, -8],
  ], OPCOES_DOS_MAPAS, QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR);

  // ----- Pontos de coleta (alguns em cima das plataformas e na caverna) -----
  const pontosDeColeta = criarPontosDeColeta(cena, obstaculos, [
    ['sucata', -28, 28], ['sucata', -20, 12], ['sucata', 13, 10], ['sucata', 30, 12], ['sucata', 28, 28],
    ['ervaMedicinal', -30, -4], ['ervaMedicinal', -12, -28], ['ervaMedicinal', -12, -5],
    ['fungoDeArvore', -30, -30], ['fungoDeArvore', -4, -13], ['fungoDeArvore', 4, -5], ['fungoDeArvore', -11, 29],
  ], OPCOES_DOS_MAPAS);

  const chefe = criarCapelobo(cena, POSICAO_DO_CAPELOBO.x, POSICAO_DO_CAPELOBO.z, OPCOES_DOS_MAPAS);

  // Transparência do teto e luz (1 = fora da caverna)
  function aplicarTeto(opacidade) {
    opacidadeDoTeto = opacidade;
    materialDoTeto.opacity = opacidade;
    materialDoTeto.depthWrite = opacidade > 0.95;
    for (const { teto, contornoDoTeto } of pecasDoTeto) {
      contornoDoTeto.visible = opacidade > 0.95;
      teto.renderOrder = opacidade < 1 ? 1 : 0;
    }
    const escuridao = (1 - opacidade) / (1 - OPACIDADE_DO_TETO_POR_DENTRO);
    const fatorDaLuz = 1 - (1 - LUZ_DENTRO_DA_CAVERNA) * escuridao;
    luzes.forEach((luz, i) => { luz.intensity = intensidadesNormais[i] * fatorDaLuz; });
  }

  return {
    cena,
    obstaculos,
    terreno,
    limite: LIMITE_DO_MAPA,
    posicaoInicial: POSICAO_INICIAL,
    anguloInicial: Math.PI, // olhando para o norte (para cima na tela)
    inicioDaNeblina: INICIO_DA_NEBLINA,
    fimDaNeblina: FIM_DA_NEBLINA,
    bonecos: [],
    armadilhas: [],
    mobsDoMapa,
    pontosDeColeta,
    chefe,
    // Toda vez que o jogador entra: Capelobo de pé, seriemas de volta, teto das cavernas inteiro
    reiniciar() {
      mobsDoMapa.reiniciar();
      chefe.reiniciar();
      aplicarTeto(1);
    },
    // A cada quadro: debaixo da terra, o teto fica quase invisível e a luz diminui
    atualizarCenario(posicaoDoJogador, segundosDoQuadro) {
      const estaNaCaverna = Boolean(acharTunel(posicaoDoJogador.x, posicaoDoJogador.z));
      const opacidadeDesejada = estaNaCaverna ? OPACIDADE_DO_TETO_POR_DENTRO : 1;
      if (Math.abs(opacidadeDoTeto - opacidadeDesejada) < 0.002) {
        if (opacidadeDoTeto !== opacidadeDesejada) aplicarTeto(opacidadeDesejada);
        return;
      }
      aplicarTeto(opacidadeDoTeto + (opacidadeDesejada - opacidadeDoTeto) * (1 - Math.exp(-RAPIDEZ_DO_TETO * segundosDoQuadro)));
    },
  };
}
