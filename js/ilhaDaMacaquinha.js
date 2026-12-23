// A ilha da macaquinha (versão 1.0.77, pedido do dono: "a ilha dela tem uma casinha e um gramadinho onde o
// pôr do sol desce com um piquenique montado"): a casinha, o gramado mais claro, as flores, a cerca e o
// piquenique, perto da beira do norte, para o mar e o sol aparecerem logo atrás. O chão, a pedra e os
// coqueiros são de ilhas.js; quem põe tudo no mapa é mapaDaArena.js; as cenas, cenasDeChegada.js.
// Os lugares são em volta do meio da ilha; ele chega pelo sul (+z).
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { criarBananaSolta } from './bananeira.js';
import { juntarPecasParadas } from './juntarPecas.js';

// ===== Valores para ajustar testando =====
export const LUGAR_DO_PIQUENIQUE = { x: 0, z: -5.4 }; // o meio da toalha
export const LUGAR_DA_MACAQUINHA = { x: 1.6, z: -4.9 }; // onde ela espera, ao lado da toalha
export const DISTANCIA_PARA_CONVERSAR = 2.4; // metros dela: o botão "Conversar" aparece
const LUGAR_DA_CASINHA = { x: -4.4, z: -4.3, giro: 0.5 };
const RAIO_DA_CASINHA = 1.45; // metros (a parede)
const ALTURA_DA_PAREDE = 1.5;
const RAIO_DO_GRAMADO = 3.6;
// Cores
const COR_DA_PAREDE = 0xffe3c4;
const COR_DO_TELHADO = 0xf07a9a;
const COR_DA_MADEIRA = 0xa8683a;
const COR_DA_CERCA = 0xfff4e0;
const COR_DO_GRAMADO = 0xc6f070;
const CORES_DAS_FLORES = [0xff6fa3, 0xffffff, 0xffd23a];
// =========================================

// [x, z] de cada uma, em volta do piquenique e da casinha
const FLORES = [[-2.5, -3.2], [-2.9, -2.7], [-1.9, -2.9], [2.7, -6.6], [3.1, -6.1], [2.9, -3.3], [-5.9, -2.6], [-6.4, -3.2], [-2.2, -7.3], [-2.8, -6.9], [3.7, -4.6], [2.1, -7.4]];
const TUFOS = [[-1.7, -7.6], [1.5, -7.9], [3.4, -5.3], [-2.6, -4.1], [2.2, -2.6], [-1.2, -2.4], [-3.4, -1.9]];
// A cerca: ripas ao longo desta linha, no lado de trás da casinha
const CERCA = [[-6.9, -2.1], [-7.1, -3.2], [-6.9, -4.3], [-6.4, -5.4], [-5.6, -6.3], [-4.5, -6.9]];
// As pedras do caminho, da entrada até a toalha
const PEDRAS_DO_CAMINHO = [[0.25, 6.2], [-0.2, 4.9], [0.2, 3.6], [-0.15, 2.3], [0.25, 1], [-0.1, -0.3], [0.2, -1.6], [0.05, -2.8]];

const criarParede = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, RAIO_DA_CASINHA, RAIO_DA_CASINHA, true, false), luz: 0.95 },
  { y: ALTURA_DA_PAREDE, pontos: anelRedondo(8, RAIO_DA_CASINHA * 0.95, RAIO_DA_CASINHA * 0.95, true, false) },
], { fecharEmbaixo: false });
// Telhado gorducho, com a barra caída e a ponta torta
const criarTelhado = () => criarPecaPorAneis([
  { y: -0.12, pontos: anelRedondo(10, 2, 2), luz: 0.85 },
  { y: 0.12, pontos: anelRedondo(10, 1.95, 1.95), luz: 1 },
  { y: 0.75, pontos: anelRedondo(10, 1.35, 1.35), luz: 1.05 },
  { y: 1.35, pontos: anelRedondo(10, 0.62, 0.62).map(([x, z]) => [x + 0.06, z]), luz: 1.1 },
  { y: 1.75, pontos: [[0.16, 0]], luz: 1.15 },
]);
const criarGramado = () => {
  const vertices = [];
  const ANEIS = 5;
  const VOLTA = 28;
  const lerPonto = (anel, i) => {
    const angulo = (i / VOLTA) * Math.PI * 2;
    const raio = (anel / ANEIS) * RAIO_DO_GRAMADO * (anel === ANEIS ? 1 + 0.05 * Math.sin(angulo * 6) + 0.04 * Math.sin(angulo * 11) : 1);
    return [Math.sin(angulo) * raio * 1.05, 0, Math.cos(angulo) * raio * 0.8];
  };
  // Em anéis, para a curvatura do mundo dobrar por eles
  for (let anel = 0; anel < ANEIS; anel++) {
    for (let i = 0; i < VOLTA; i++) {
      const [a, b, c, d] = [lerPonto(anel, i), lerPonto(anel + 1, i), lerPonto(anel + 1, i + 1), lerPonto(anel, i + 1)];
      vertices.push(...a, ...b, ...c, ...a, ...c, ...d); // virados para cima
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometria.computeVertexNormals();
  return geometria;
};

function criarCasinha(opcoes) {
  const casinha = new THREE.Group();
  const madeira = obterMaterial(COR_DA_MADEIRA, opcoes);
  adicionarPecaComContorno(casinha, 'casinha-parede', criarParede, obterMaterial(COR_DA_PAREDE, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(casinha, 'casinha-telhado', criarTelhado, obterMaterial(COR_DO_TELHADO, opcoes), opcoes, CONTORNO_DO_CORPO, 0, ALTURA_DA_PAREDE, 0);
  // Porta redonda em cima, com um coração, e uma janela acesa de cada lado
  const frente = RAIO_DA_CASINHA * 0.925 + 0.03;
  const porta = new THREE.Group();
  porta.position.set(0, 0, frente);
  const arco = Array.from({ length: 7 }, (_, i) => [Math.cos((i / 6) * Math.PI) * 0.36, 0.72 + Math.sin((i / 6) * Math.PI) * 0.36, 0]);
  adicionarFolhaComContorno(porta, 'casinha-porta', [[-0.36, 0.02, 0], [0.36, 0.02, 0], ...arco], madeira, opcoes, 1.12);
  adicionarFolhaComContorno(porta, 'casinha-coracao', [[0, 0.6, 0.03], [0.13, 0.76, 0.03], [0.09, 0.86, 0.03], [0, 0.81, 0.03], [-0.09, 0.86, 0.03], [-0.13, 0.76, 0.03]], obterMaterial(COR_DO_TELHADO, opcoes), opcoes, 1.15);
  casinha.add(porta);
  for (const lado of [-1, 1]) {
    const janela = new THREE.Group();
    janela.rotation.y = lado * (Math.PI / 4);
    const vidro = new THREE.Group();
    vidro.position.set(0, 0.85, frente);
    adicionarFolhaComContorno(vidro, 'casinha-janela', [[-0.24, -0.22, 0], [0.24, -0.22, 0], [0.24, 0.22, 0], [-0.24, 0.22, 0]], obterMaterial(0xffe27a, opcoes, { brilho: 0x6a4a10 }), opcoes, 1.18);
    for (const [largura, altura] of [[0.24, 0.025], [0.025, 0.22]]) {
      adicionarFolhaComContorno(vidro, 'casinha-grade' + largura, [[-largura, -altura, 0.02], [largura, -altura, 0.02], [largura, altura, 0.02], [-largura, altura, 0.02]], madeira, opcoes, 1);
    }
    janela.add(vidro);
    casinha.add(janela);
  }
  return casinha;
}

function criarFlor(corDasPetalas, opcoes) {
  const flor = new THREE.Group();
  adicionarPecaComContorno(flor, 'florzinha-cabo', () => criarTuboPorCaminho([[0, 0, 0, 0.02], [0.02, 0.2, 0, 0.016]], { lados: 4 }), obterMaterial(0x3f9a34, opcoes), opcoes, 0.012);
  adicionarPecaComContorno(flor, 'florzinha-petalas', () => criarPecaPorAneis([
    { y: 0.18, pontos: anelRedondo(10, 0.05, 0.05) },
    { y: 0.23, pontos: anelRedondo(10, 0.12, 0.12).map(([x, z], i) => (i % 2 ? [x * 0.6, z * 0.6] : [x, z])) },
    { y: 0.26, pontos: anelRedondo(10, 0.05, 0.05) },
  ]), obterMaterial(corDasPetalas, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarPecaComContorno(flor, 'florzinha-miolo', () => criarPecaPorAneis([{ y: 0.25, pontos: anelRedondo(6, 0.045, 0.045) }, { y: 0.29, pontos: anelRedondo(6, 0.025, 0.025) }]), obterMaterial(0xf5a623, opcoes), opcoes, 0);
  return flor;
}
function criarTufo(opcoes) {
  const tufo = new THREE.Group();
  for (const [giro, tombo] of [[0, 0.35], [2.1, 0.4], [4.2, 0.3]]) {
    const folha = new THREE.Group();
    folha.rotation.set(0, giro, tombo, 'YXZ');
    adicionarFolhaComContorno(folha, 'tufo-folha', [[-0.045, 0, 0], [0.045, 0, 0], [0.03, 0.18, 0], [0, 0.32, 0], [-0.03, 0.18, 0]], obterMaterial(0x5cb83c, opcoes), opcoes, 1.15);
    tufo.add(folha);
  }
  return tufo;
}
function criarCerca(opcoes) {
  const cerca = new THREE.Group();
  const branco = obterMaterial(COR_DA_CERCA, opcoes);
  const criarRipa = () => criarPecaPorAneis([
    { y: 0, pontos: [[-0.07, -0.03], [0.07, -0.03], [0.07, 0.03], [-0.07, 0.03]], luz: 0.9 },
    { y: 0.5, pontos: [[-0.07, -0.03], [0.07, -0.03], [0.07, 0.03], [-0.07, 0.03]] },
    { y: 0.62, pontos: [[0, 0]], luz: 1.1 },
  ]);
  const criarTravessa = () => criarPecaPorAneis([
    { y: -0.04, pontos: [[-0.5, -0.02], [0.5, -0.02], [0.5, 0.02], [-0.5, 0.02]] },
    { y: 0.04, pontos: [[-0.5, -0.02], [0.5, -0.02], [0.5, 0.02], [-0.5, 0.02]] },
  ]);
  for (let i = 0; i < CERCA.length - 1; i++) {
    const [deX, deZ] = CERCA[i];
    const [ateX, ateZ] = CERCA[i + 1];
    const comprimento = Math.hypot(ateX - deX, ateZ - deZ);
    const trecho = new THREE.Group();
    trecho.position.set((deX + ateX) / 2, 0, (deZ + ateZ) / 2);
    trecho.rotation.y = -Math.atan2(ateZ - deZ, ateX - deX);
    for (const y of [0.18, 0.4]) {
      const travessa = new THREE.Group();
      travessa.scale.x = comprimento;
      adicionarPecaComContorno(travessa, 'cerquinha-travessa', criarTravessa, branco, opcoes, CONTORNO_DOS_DETALHES, 0, y, 0);
      trecho.add(travessa);
    }
    for (let j = 0; j < 3; j++) adicionarPecaComContorno(trecho, 'cerquinha-ripa', criarRipa, branco, opcoes, CONTORNO_DOS_DETALHES, (j / 3 - 1 / 3) * comprimento, 0, 0.03);
    cerca.add(trecho);
  }
  return cerca;
}

// Toalha quadriculada com lugar para dois no meio; a cesta, as frutas e os copos ficam em volta
export function criarPiquenique(opcoes) {
  const grupo = new THREE.Group();
  const COLUNAS = 9;
  const LINHAS = 7;
  const LADO = 0.3;
  const retangulo = (x, z, meiaLargura, meioFundo, y) => [[x - meiaLargura, y, z - meioFundo], [x + meiaLargura, y, z - meioFundo], [x + meiaLargura, y, z + meioFundo], [x - meiaLargura, y, z + meioFundo]];
  // Quadrado por quadrado, para a curvatura do mundo dobrar por eles; o primeiro é a borda escura
  adicionarFolhaComContorno(grupo, 'piquenique-borda', retangulo(0, 0, (COLUNAS * LADO) / 2 + 0.04, (LINHAS * LADO) / 2 + 0.04, 0.012), obterMaterial(0x140a04, opcoes), opcoes, 1, [0, 0, 0]);
  const cores = [obterMaterial(0xe0483e, opcoes), obterMaterial(0xfff6e6, opcoes)];
  for (let i = 0; i < COLUNAS * LINHAS; i++) {
    adicionarFolhaComContorno(grupo, 'piquenique-quadrado-' + i, retangulo(((i % COLUNAS) - (COLUNAS - 1) / 2) * LADO, (Math.floor(i / COLUNAS) - (LINHAS - 1) / 2) * LADO, LADO / 2, LADO / 2, 0.04), cores[i % 2], opcoes, 1, [0, 0, 0]);
  }
  const palha = obterMaterial(0xc98f4a, opcoes);
  adicionarPecaComContorno(grupo, 'piquenique-cesta', () => criarPecaPorAneis([
    { y: 0.04, pontos: anelRedondo(8, 0.2, 0.15), luz: 0.85 }, { y: 0.26, pontos: anelRedondo(8, 0.27, 0.2) }, { y: 0.32, pontos: anelRedondo(8, 0.29, 0.22), luz: 1.15 },
  ]), palha, opcoes, CONTORNO_DO_CORPO, -1, 0, -0.72);
  adicionarPecaComContorno(grupo, 'piquenique-alca', () => criarTuboPorCaminho(Array.from({ length: 7 }, (_, i) => {
    const angulo = (i / 6) * Math.PI;
    return [Math.cos(angulo) * 0.26, 0.3 + Math.sin(angulo) * 0.26, 0, 0.03];
  }), { lados: 5 }), palha, opcoes, 0.02, -1, 0, -0.72);
  for (const [x, z, giro] of [[1, -0.75, 0.4], [1.08, -0.5, 1.2], [0.78, 0.78, 2.6]]) {
    const banana = criarBananaSolta(opcoes);
    banana.position.set(x, 0.1, z);
    banana.rotation.set(Math.PI / 2, 0, giro);
    grupo.add(banana);
  }
  // Meia melancia e dois copos de coco
  adicionarPecaComContorno(grupo, 'piquenique-melancia-casca', () => criarPecaPorAneis([
    { y: 0.04, pontos: anelRedondo(9, 0.1, 0.1), luz: 0.8 }, { y: 0.13, pontos: anelRedondo(9, 0.21, 0.21) }, { y: 0.21, pontos: anelRedondo(9, 0.23, 0.23), luz: 1.1 },
  ]), obterMaterial(0x3f9a34, opcoes), opcoes, CONTORNO_DO_CORPO, -0.8, 0, 0.74);
  adicionarPecaComContorno(grupo, 'piquenique-melancia-miolo', () => criarPecaPorAneis([{ y: 0.21, pontos: anelRedondo(9, 0.2, 0.2) }, { y: 0.225, pontos: anelRedondo(9, 0.19, 0.19) }]), obterMaterial(0xff5a5a, opcoes), opcoes, 0, -0.8, 0, 0.74);
  for (const x of [-0.2, 0.2]) {
    adicionarPecaComContorno(grupo, 'piquenique-copo', () => criarPecaPorAneis([
      { y: 0.04, pontos: anelRedondo(7, 0.06, 0.06), luz: 0.85 }, { y: 0.12, pontos: anelRedondo(7, 0.1, 0.1) }, { y: 0.17, pontos: anelRedondo(7, 0.085, 0.085), luz: 1.1 },
    ]), obterMaterial(0x7a4a28, opcoes), opcoes, CONTORNO_DOS_DETALHES, x, 0, 0.82);
    adicionarPecaComContorno(grupo, 'piquenique-leite', () => criarPecaPorAneis([{ y: 0.17, pontos: anelRedondo(7, 0.07, 0.07) }, { y: 0.18, pontos: anelRedondo(7, 0.06, 0.06) }]), obterMaterial(0xfff6e6, opcoes), opcoes, 0, x, 0, 0.82);
  }
  return grupo;
}

// { grupo, solidosLocais }: tudo o que é só dela, em volta do meio da ilha
export function criarCantinhoDaMacaquinha(opcoes) {
  const grupo = new THREE.Group();
  grupo.name = 'cantinhoDaMacaquinha';
  const gramado = new THREE.Mesh(criarGramado(), obterMaterial(COR_DO_GRAMADO, opcoes));
  gramado.position.set(LUGAR_DO_PIQUENIQUE.x, 0.01, LUGAR_DO_PIQUENIQUE.z + 0.4);
  const casinha = criarCasinha(opcoes);
  casinha.position.set(LUGAR_DA_CASINHA.x, 0, LUGAR_DA_CASINHA.z);
  casinha.rotation.y = LUGAR_DA_CASINHA.giro;
  const piquenique = criarPiquenique(opcoes);
  piquenique.position.set(LUGAR_DO_PIQUENIQUE.x, 0, LUGAR_DO_PIQUENIQUE.z);
  grupo.add(gramado, casinha, criarCerca(opcoes), piquenique);
  FLORES.forEach(([x, z], i) => {
    const flor = criarFlor(CORES_DAS_FLORES[i % CORES_DAS_FLORES.length], opcoes);
    flor.position.set(x, 0, z);
    flor.rotation.y = i * 1.7;
    flor.scale.setScalar(1.15 + (i % 3) * 0.15);
    grupo.add(flor);
  });
  TUFOS.forEach(([x, z], i) => {
    const tufo = criarTufo(opcoes);
    tufo.position.set(x, 0, z);
    tufo.rotation.y = i * 2.3;
    grupo.add(tufo);
  });
  const pedra = obterMaterial(0xe6d3ae, opcoes);
  PEDRAS_DO_CAMINHO.forEach(([x, z], i) => {
    const lugar = new THREE.Group();
    lugar.position.set(x, 0, z);
    lugar.rotation.y = i * 1.3;
    adicionarPecaComContorno(lugar, 'pedra-do-caminho', () => criarPecaPorAneis([
      { y: -0.02, pontos: anelRedondo(7, 0.42, 0.34) }, { y: 0.07, pontos: anelRedondo(7, 0.38, 0.3), luz: 1.1 },
    ]), pedra, opcoes, CONTORNO_DO_CORPO);
    grupo.add(lugar);
  });
  // Nada disto se mexe: uma malha só por cor (juntarPecas.js)
  const parado = juntarTudo(grupo);
  return {
    grupo: parado,
    solidosLocais: [
      { x: LUGAR_DA_CASINHA.x, z: LUGAR_DA_CASINHA.z, raio: RAIO_DA_CASINHA + 0.1, altura: 3, soBloqueia: true, ehCoqueiro: false },
      ...CERCA.map(([x, z]) => ({ x, z, raio: 0.5, altura: 0.6, soBloqueia: true, ehCoqueiro: false })),
    ],
  };
}

// juntarPecasParadas junta as peças de um mesmo pai: aqui todas viram filhas diretas do grupo
function juntarTudo(grupo) {
  grupo.updateMatrixWorld(true);
  const pecas = [];
  grupo.traverse((objeto) => { if (objeto.isMesh) pecas.push(objeto); });
  const junto = new THREE.Group();
  junto.name = grupo.name;
  for (const peca of pecas) {
    peca.matrixWorld.decompose(peca.position, peca.quaternion, peca.scale);
    junto.add(peca);
  }
  return juntarPecasParadas(junto);
}
