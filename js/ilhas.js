// Peças das ilhas tropicais (versão 1.0.7, pedido do dono: "a ilha com um visual mais alegre,
// tons mais claros, coqueiros, grama e areia"; GDD 8.2 e 13). Só o desenho: onde se pisa é
// terreno.js, e quem sobe, afunda e troca as ilhas é o arquipélago (mapaDaArena.js).
// - ILHA: um "bolo" de areia (topo plano de RAIO_DA_ILHA m, praia descendo até o mar e a base
//   embaixo d'água), um tapete de grama verde-clara no meio, pedras claras e coqueiros. A ENTRADA
//   fica no sul (+z) e a SAÍDA no norte (-z): pedras e coqueiros ficam fora desses caminhos.
// - PASSAGEM: uma faixa de areia, com a mesma praia dos lados, que liga duas ilhas.
// - ILHA VULCÂNICA (versão 1.0.21, pedido do dono: "depois da terceira ilha faça uma ilha
//   vulcânica"; da ilha 3 em diante): a mesma forma, mas de rocha escura com rachaduras de lava
//   brilhando no meio e colunas de pedra preta (basalto) no lugar dos coqueiros. Só visual: as
//   colunas são sólidos como as pedras (dá para escalar e quebrar).
// - RECIFE (versão 1.0.36, etapa R4; a ilha 2): areia clara com manchas rosadas e corais coloridos
//   no lugar das pedras (corais.js), que quebram com 1 golpe.
// Modelos segundo o MODELAGEM.md: low poly, vértices à mão, toon de 2 tons e contorno preto.
// Cada ilha é criada uma vez (são só 2, reaproveitadas); a geometria de cada peça é a mesma
// para todas as cópias.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D } from './geometriaFacetada.js';
import { criarSorteio } from './texturasDoRelevo.js';
import { criarCoral, lerCorDoCoral } from './corais.js';
import { ALTURA_DA_ARVORE, COR_DA_CASCA, criarArvoreDoMangue, criarChaoDoMangue, criarNoDeRaiz, lerLugaresDoMangue } from './lamaDoMangue.js';
import { criarPlantaQueBrilha, lerCorDaPlanta, criarCostelasDeBaleia, ALTURA_DAS_COSTELAS, COR_DAS_COSTELAS } from './plantasDoAbismo.js';

// ===== Valores para ajustar testando =====
// Versão 1.0.13 (pedido do dono: "faça as ilhas menores"): raio de 14 m para 10 m
export const RAIO_DA_ILHA = 10; // metros: o topo plano (onde se anda)
export const NIVEL_DO_MAR = -0.45; // metros (o topo da ilha fica no 0)
export const MEIA_LARGURA_DA_PASSAGEM = 2.25; // metros (onde se anda)
const RAIO_DA_GRAMA = 7.6;
// Ilhota de bananeiras (versão 1.0.25): a mesma ilha, bem menor
export const RAIO_DA_ILHOTA = 4.5;
const RAIO_DA_GRAMA_DA_ILHOTA = 3.2;
const PEDACOS_DA_VOLTA = 48;
// Perfil da ilha (do meio para fora): [raio, altura]. A praia desce até o mar e continua embaixo.
const PERFIL_DA_ILHA = [[0, 0], [2, 0], [4, 0], [6, 0], [8, 0], [RAIO_DA_ILHA, 0],
  [RAIO_DA_ILHA + 1.2, -0.6], [RAIO_DA_ILHA + 2.5, -1.4], [RAIO_DA_ILHA + 3.5, -7]];
const PERFIL_DA_ILHOTA = [[0, 0], [1.5, 0], [3, 0], [RAIO_DA_ILHOTA, 0],
  [RAIO_DA_ILHOTA + 1.0, -0.6], [RAIO_DA_ILHOTA + 2.0, -1.4], [RAIO_DA_ILHOTA + 3.0, -7]];
// Perfil da passagem (do meio para o lado): [distância do meio, altura]
const PERFIL_DA_PASSAGEM = [[0, 0.015], [MEIA_LARGURA_DA_PASSAGEM, 0.015], [3.6, -1.4], [4.2, -7]];
const METROS_POR_PEDACO_DA_PASSAGEM = 1.5; // divisões ao longo dela (a curvatura do mundo dobra por elas)
// Coqueiro (metros, antes da escala)
const ALTURA_DO_COQUEIRO = 4.4;
const CURVA_DO_COQUEIRO = 0.35; // quanto o topo do tronco sai para o lado
const RAIO_DO_TRONCO = 0.24;
const RAIO_DO_COQUEIRO_PARA_ESCALAR = 0.3; // o tronco, para quem anda e escala (terreno.js)
const RAIO_DA_COPA_PARA_FICAR_EM_PE = 0.9; // metros: em cima da copa dá para ficar em pé (versão 1.0.32)
const QUANTIDADE_DE_FOLHAS = 7;
// Ilha vulcânica (versão 1.0.21)
const QUANTIDADE_DE_RACHADURAS = 9;
const LARGURA_DA_RACHADURA = 0.13; // metros no começo (afina até a ponta)
const PASSO_DA_RACHADURA = 0.6; // metros de cada trecho (a curvatura do mundo dobra por eles)
const RAIO_ONDE_AS_RACHADURAS_ACABAM = 6.9; // dentro do chão de rocha (RAIO_DA_GRAMA)
const ALTURAS_DAS_COLUNAS = [2.6, 2.0, 1.4]; // metros: as 3 colunas de basalto de cada grupo
const RAIO_DA_COLUNA = 0.27;
const RAIO_DO_GRUPO_DE_COLUNAS = 0.55; // para quem anda e escala (terreno.js)
// Ilha de gelo (versão 1.0.37): o lago congelado do meio, onde se escorrega
const RAIO_DO_LAGO = 6.2; // metros
const RISCOS_DO_LAGO = [ // arranhões no gelo: [[x, z], ...]
  [[-3.9, 1.5], [-2.4, 2.1], [-0.8, 1.9], [0.4, 2.7]], [[1.2, -1.6], [2.5, -0.7], [3.9, -0.9]], [[-2.8, -3.2], [-1.4, -2.5], [-0.6, -3.4]],
  [[1.4, 3.9], [2.7, 3.1], [3.3, 3.5]], [[-1.4, 0.1], [0.2, -0.4], [1.0, 0.4]], [[-4.6, -1.2], [-3.6, -0.7]],
];
// ========================================

// Disposição das pedras e dos coqueiros de cada cópia da ilha (cada uma tem a sua).
// Ângulo: 0 = sul (+z, entrada), π = norte (saída); a entrada e a saída ficam livres (±40°).
// Pedra: { raio da roda, ângulo, tamanho (raio), altura }. Coqueiro: { raio da roda, ângulo, giro }.
const DISPOSICOES = [
  {
    pedras: [[4.5, 1.25, 1.0, 2.0], [4.2, -1.9, 0.9, 1.6], [6.3, 2.15, 1.1, 2.3]],
    coqueiros: [[8.6, 0.95, 0.4], [8.8, 1.7, 2.1], [8.4, -1.15, 4.0], [8.7, -2.15, 1.2]],
  },
  {
    pedras: [[4.4, -1.25, 1.0, 2.2], [4.3, 1.95, 0.95, 1.7], [6.4, -2.2, 1.1, 2.1]],
    coqueiros: [[8.7, -0.95, 3.3], [8.5, -1.7, 0.9], [8.8, 1.2, 5.5], [8.6, 2.1, 2.6]],
  },
];

// Buracos da Moreia na ilha vulcânica (versão 1.0.33, moreia.js): [x, z] em volta do meio, longe das
// pedras de cada disposição e a 4 m ou mais uns dos outros
const BURACOS_DA_VULCANICA = [
  [[0.6, -0.4], [0, 5.2], [-4.6, 2.6], [-2.2, -5.4], [2.2, -4.6]],
  [[-0.6, -0.4], [0, 5.2], [4.6, 2.6], [2.2, -5.4], [-2.2, -4.6]],
];

// Gelo (versão 1.0.37): os blocos ficam na beira do lago, onde a Foca-leopardo bate e volta
const DISPOSICOES_DO_GELO = [
  {
    pedras: [[4.6, 1.3, 1.0, 1.7], [4.4, -1.75, 0.95, 1.5], [6.0, 2.25, 1.1, 2.0], [6.2, -0.95, 1.0, 1.6], [6.4, -2.3, 0.95, 1.8]],
    coqueiros: [[8.6, 0.95, 0.4], [8.8, 1.8, 2.1], [8.6, -1.5, 4.0]],
  },
  {
    pedras: [[4.6, -1.3, 1.0, 1.7], [4.4, 1.75, 0.95, 1.5], [6.0, -2.25, 1.1, 2.0], [6.2, 0.95, 1.0, 1.6], [6.4, 2.3, 0.95, 1.8]],
    coqueiros: [[8.6, -0.95, 0.4], [8.8, -1.8, 2.1], [8.6, 1.5, 4.0]],
  },
];

// Recife (versão 1.0.36): corais no lugar das pedras, espalhados para sempre haver um por perto (é
// atrás deles que se foge dos espinhos do Peixe-leão), e só 2 coqueiros, na praia.
// Coral: [raio da roda, ângulo, forma, cor, tamanho (raio), altura, giro]
const DISPOSICOES_DO_RECIFE = [
  {
    corais: [
      [4.6, 1.2, 'chifre', 'rosa', 1.0, 1.9, 0.3], [4.4, -1.35, 'cerebro', 'amarelo', 1.0, 1.35, 0], [6.9, 2.05, 'tubos', 'laranja', 1.0, 1.9, 1.1],
      [6.8, -2.15, 'leque', 'turquesa', 1.0, 1.6, 0.6], [4.0, 2.55, 'cerebro', 'turquesa', 0.85, 1.2, 0.8], [4.2, -2.6, 'tubos', 'rosa', 0.9, 1.7, 2.4],
      [7.4, 1.45, 'leque', 'rosa', 1.05, 1.7, 2.0], [7.3, -1.0, 'chifre', 'laranja', 1.05, 1.9, 1.7], [4.4, 0.35, 'tubos', 'amarelo', 0.8, 1.5, 0.2],
    ],
    coqueiros: [[8.7, 0.85, 0.4], [8.8, -1.65, 4.0]],
  },
  {
    corais: [
      [4.6, -1.2, 'tubos', 'laranja', 1.0, 1.9, 0.3], [4.4, 1.35, 'chifre', 'turquesa', 1.0, 1.8, 0], [6.9, -2.05, 'cerebro', 'rosa', 1.05, 1.4, 1.1],
      [6.8, 2.15, 'chifre', 'amarelo', 1.0, 1.9, 0.6], [4.0, -2.55, 'leque', 'laranja', 0.95, 1.6, 0.8], [4.2, 2.6, 'cerebro', 'amarelo', 0.9, 1.2, 2.4],
      [7.4, -1.45, 'tubos', 'turquesa', 1.0, 1.8, 2.0], [7.3, 1.0, 'leque', 'rosa', 1.05, 1.7, 1.7], [4.4, -0.35, 'chifre', 'rosa', 0.8, 1.6, 0.2],
    ],
    coqueiros: [[8.7, -0.85, 3.3], [8.8, 1.7, 5.5]],
  },
];
// Abismo (versão 1.0.47): plantas que brilham, espalhadas para sempre haver uma por perto (um golpe
// acende a área), 2 pedras e as costelas da baleia na beira.
// Planta: [raio da roda, ângulo, forma, cor, tamanho (raio), altura, giro]
const DISPOSICOES_DO_ABISMO = [
  {
    plantas: [
      [4.7, 1.05, 'cogumelo', 'verde', 0.95, 1.5, 0.4], [4.6, -1.5, 'dedos', 'azul', 0.95, 1.6, 0], [6.6, 2.2, 'cogumelo', 'rosa', 1.0, 1.7, 1.6],
      [6.7, -2.3, 'cogumelo', 'verde', 0.95, 1.6, 2.6], [6.9, -0.85, 'dedos', 'rosa', 1.0, 1.7, 1.1], [7.4, 1.6, 'dedos', 'azul', 0.95, 1.5, 2.2],
    ],
    pedras: [[4.3, 2.75, 0.9, 1.5]],
    coqueiros: [[8.7, 0.85, 2.4], [8.6, -1.6, 0]],
  },
  {
    plantas: [
      [4.7, -1.05, 'dedos', 'verde', 0.95, 1.6, 0.4], [4.6, 1.5, 'cogumelo', 'azul', 0.95, 1.5, 0], [6.6, -2.2, 'dedos', 'azul', 1.0, 1.7, 1.6],
      [6.7, 2.3, 'cogumelo', 'verde', 0.95, 1.6, 2.6], [6.9, 0.85, 'cogumelo', 'rosa', 1.0, 1.7, 1.1], [7.4, -1.6, 'cogumelo', 'verde', 0.95, 1.5, 2.2],
    ],
    pedras: [[4.3, -2.75, 0.9, 1.5]],
    coqueiros: [[8.7, -0.85, 0.7], [8.6, 1.6, 3.1]],
  },
];
const GOLPES_NO_NO_DE_RAIZ = 6; // aguenta mais que uma pedra: é nele que o Crocodilo-marinho bate a cabeça
// Plantinhas rasteiras, só enfeite: [raio da roda, ângulo, forma, cor, tamanho]
const PLANTINHAS = [
  [9.0, 2.5, 'cogumelo', 'azul', 0.34], [9.0, -2.4, 'dedos', 'rosa', 0.36], [9.1, 1.2, 'cogumelo', 'verde', 0.3], [9.1, -1.1, 'cogumelo', 'rosa', 0.32], [3.4, -2.2, 'cogumelo', 'azul', 0.24], [2.9, 0.5, 'dedos', 'verde', 0.24],
];
// Coraizinhos rasteiros, só enfeite (não seguram ninguém): [raio da roda, ângulo, forma, cor, tamanho]
const CORAIZINHOS = [
  [8.9, 2.5, 'chifre', 'rosa', 0.42], [8.9, -2.45, 'tubos', 'amarelo', 0.4], [9.1, 1.2, 'cerebro', 'laranja', 0.4], [9.1, -0.7, 'chifre', 'turquesa', 0.38],
  [9.0, 1.95, 'tubos', 'rosa', 0.36], [9.0, -2.0, 'chifre', 'laranja', 0.4],
];

// ---------- Geometrias (criadas uma vez) ----------

// Perfil girado em volta do meio (como num torno): a areia da ilha inteira
function criarGeometriaDaAreia(perfil = PERFIL_DA_ILHA) {
  const pontos = perfil.map(([raio, altura]) => new THREE.Vector2(raio, altura));
  const geometria = new THREE.LatheGeometry(pontos, PEDACOS_DA_VOLTA);
  return pintarPorAltura(geometria.toNonIndexed(), (altura) => (altura < -0.2 ? 'molhada' : 'seca'));
}

// Tapete de grama com a borda ondulada, em anéis (a curvatura do mundo dobra por eles)
function criarGeometriaDaGrama(raioDaGrama = RAIO_DA_GRAMA) {
  const geometria = new THREE.RingGeometry(0, raioDaGrama, PEDACOS_DA_VOLTA, 8);
  geometria.rotateX(-Math.PI / 2);
  const posicoes = geometria.attributes.position;
  for (let i = 0; i < posicoes.count; i++) {
    const x = posicoes.getX(i);
    const z = posicoes.getZ(i);
    const raio = Math.hypot(x, z);
    if (raio < raioDaGrama - 0.01) continue;
    const angulo = Math.atan2(z, x);
    const borda = 1 + 0.05 * Math.sin(angulo * 7) + 0.03 * Math.sin(angulo * 17);
    posicoes.setX(i, x * borda);
    posicoes.setZ(i, z * borda);
  }
  geometria.translate(0, 0.03, 0);
  return geometria; // com vértices divididos: as manchas da grama saem suaves (pintarManchasDaGrama)
}

// Cores por vértice (o material multiplica): areia seca e molhada, ou grama em manchas
function pintarPorAltura(geometria, escolherTom) {
  const cores = new Float32Array(geometria.attributes.position.count * 3);
  const posicoes = geometria.attributes.position;
  for (let i = 0; i < posicoes.count; i += 3) {
    // Um tom por triângulo (a altura mais baixa dele), para as faixas ficarem retas
    const altura = Math.min(posicoes.getY(i), posicoes.getY(i + 1), posicoes.getY(i + 2));
    const tom = escolherTom(altura) === 'molhada' ? 0.86 : 1;
    for (let k = 0; k < 3; k++) cores.set([tom, tom * 0.97, tom * 0.94], (i + k) * 3);
  }
  geometria.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  return geometria;
}

// Manchas de grama mais clara: cada vértice sorteia o tom pela posição e a cor se mistura entre
// eles (manchas redondas e suaves)
function pintarManchasDaGrama(geometria, corDaGrama, corClara) {
  const escura = new THREE.Color(corDaGrama);
  const clara = new THREE.Color(corClara);
  const cor = new THREE.Color();
  const cores = new Float32Array(geometria.attributes.position.count * 3);
  const posicoes = geometria.attributes.position;
  for (let i = 0; i < posicoes.count; i++) {
    const x = posicoes.getX(i);
    const z = posicoes.getZ(i);
    const mancha = Math.sin(x * 0.45 + 1.3) * Math.cos(z * 0.5) + 0.35 * Math.sin((x - z) * 0.9);
    cor.copy(mancha > 0.3 ? clara : escura);
    cores.set([cor.r, cor.g, cor.b], i * 3);
  }
  geometria.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  return geometria;
}

// Faixa de areia de "comprimento" metros ao longo de -z (começa no 0), com a praia dos lados
function criarGeometriaDaPassagem(comprimento) {
  const pedacos = Math.max(2, Math.ceil(comprimento / METROS_POR_PEDACO_DA_PASSAGEM));
  const perfil = [...PERFIL_DA_PASSAGEM.slice().reverse().map(([lado, altura]) => [-lado, altura]), ...PERFIL_DA_PASSAGEM.slice(1)];
  const vertices = [];
  for (let passo = 0; passo < pedacos; passo++) {
    const z0 = (-comprimento * passo) / pedacos;
    const z1 = (-comprimento * (passo + 1)) / pedacos;
    for (let k = 0; k < perfil.length - 1; k++) {
      const [xa, ya] = perfil[k];
      const [xb, yb] = perfil[k + 1];
      vertices.push(xa, ya, z0, xb, yb, z0, xb, yb, z1);
      vertices.push(xa, ya, z0, xb, yb, z1, xa, ya, z1);
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometria.computeVertexNormals();
  return pintarPorAltura(geometria, (altura) => (altura < -0.2 ? 'molhada' : 'seca'));
}

// Pedra de topo achatado (dá para ficar em pé em cima), 1 m de raio e 1 m de altura
const criarPedraDaIlha = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 1, 0.95).map(([x, z], i) => [x * (i % 2 ? 1.06 : 0.94), z]) },
  { y: 0.5, pontos: anelRedondo(7, 0.96, 0.92).map(([x, z], i) => [x * (i % 3 ? 1 : 1.07), z * (i % 2 ? 0.94 : 1.04)]) },
  { y: 0.88, pontos: anelRedondo(7, 0.76, 0.72).map(([x, z]) => [x + 0.03, z - 0.02]) },
  { y: 1, pontos: anelRedondo(7, 0.55, 0.52).map(([x, z]) => [x + 0.04, z - 0.03]) },
], { fecharEmbaixo: false });

// Bloco de gelo (versão 1.0.37): mais reto e quebrado que a pedra, com neve por cima
const criarBlocoDeGelo = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 1, 0.96, true, false).map(([x, z], i) => [x * (i % 2 ? 1.04 : 0.95), z]), luz: 0.85 },
  { y: 0.62, pontos: anelRedondo(6, 0.98, 0.9, true, false).map(([x, z], i) => [x * (i % 3 ? 1 : 0.92), z * (i % 2 ? 1.05 : 0.94)]), luz: 1 },
  { y: 0.93, pontos: anelRedondo(6, 0.82, 0.76, true, false), luz: 1.15 },
], { fecharEmbaixo: false });
const criarNeveDoBloco = () => criarPecaPorAneis([
  { y: 0.86, pontos: anelRedondo(7, 0.9, 0.84).map(([x, z], i) => [x * (i % 2 ? 1.05 : 0.92), z * (i % 3 ? 1 : 0.9)]) },
  { y: 0.95, pontos: anelRedondo(7, 0.86, 0.8) },
  { y: 1, pontos: anelRedondo(7, 0.58, 0.54) },
], { fecharEmbaixo: false });
function criarGeometriaDosRiscos() {
  const vertices = [];
  for (const pontos of RISCOS_DO_LAGO) adicionarFitaNoChao(vertices, pontos, 0.16, 0.062);
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometria.computeVertexNormals();
  return geometria;
}
// (deX, deZ): do meio da ilha. O lago é onde se escorrega (jogador.js)
export const estaNoLago = (deX, deZ) => Math.hypot(deX, deZ) < RAIO_DO_LAGO;

// Tronco do coqueiro: anéis subindo e entortando para +x, com os gomos marcados
const criarTroncoDoCoqueiro = () => {
  const aneis = [];
  const quantidadeDeAneis = 9;
  for (let i = 0; i < quantidadeDeAneis; i++) {
    const subida = i / (quantidadeDeAneis - 1);
    const y = subida * ALTURA_DO_COQUEIRO;
    const desvio = CURVA_DO_COQUEIRO * subida * subida;
    const raio = RAIO_DO_TRONCO * (1.15 - 0.35 * subida) * (i % 2 ? 0.92 : 1.05); // gomos
    aneis.push({ pontos: anelRedondo(6, raio, raio).map(([x, z]) => [x + desvio, y, z]) });
  }
  return criarPecaPorAneis3D(aneis);
};

// Coco: bolinha de 6 lados
const criarCoco = () => criarPecaPorAneis([
  { y: -0.15, pontos: [[0, 0]] },
  { y: -0.06, pontos: anelRedondo(6, 0.15, 0.15) },
  { y: 0.08, pontos: anelRedondo(6, 0.14, 0.14) },
  { y: 0.15, pontos: [[0, 0]] },
]);

// Folha do coqueiro: comprida, saindo para +x e caindo na ponta (os pontos da borda)
const PONTOS_DA_FOLHA = [
  [0, 0, 0], [0.5, 0.08, 0.26], [1.1, -0.08, 0.32], [1.7, -0.48, 0.22], [2.2, -1.0, 0],
  [1.7, -0.48, -0.22], [1.1, -0.08, -0.32], [0.5, 0.08, -0.26],
];

// Rachaduras de lava (versão 1.0.21): fitas finas e tortas no chão, saindo de perto do meio para
// fora. "largura" multiplica a largura (a borda de brilho é uma fita mais larga por baixo) e
// "altura" é quanto fica acima do chão. O sorteio tem semente: as rachaduras são sempre iguais.
// Os caminhos ([[x, z], ...] em volta do meio da ilha) servem também ao chão quente (chaoQuente.js).
let caminhosDasRachaduras = null;
export function obterCaminhosDasRachaduras() {
  if (caminhosDasRachaduras) return caminhosDasRachaduras;
  const sorteio = criarSorteio(7031);
  caminhosDasRachaduras = [];
  for (let i = 0; i < QUANTIDADE_DE_RACHADURAS; i++) {
    let angulo = (i / QUANTIDADE_DE_RACHADURAS) * Math.PI * 2 + sorteio() * 0.5;
    const raioDoComeco = 0.8 + sorteio() * 1.8;
    const pontos = [[Math.sin(angulo) * raioDoComeco, Math.cos(angulo) * raioDoComeco]];
    let direcao = angulo + (sorteio() - 0.5) * 0.8;
    for (let passo = 0; passo < 20; passo++) {
      const [x, z] = pontos[pontos.length - 1];
      direcao += (sorteio() - 0.5) * 1.1; // zigue-zague
      // Puxa de volta para fora (não volta para o meio)
      const paraFora = Math.atan2(x, z);
      direcao += Math.atan2(Math.sin(paraFora - direcao), Math.cos(paraFora - direcao)) * 0.35;
      const proximoX = x + Math.sin(direcao) * PASSO_DA_RACHADURA;
      const proximoZ = z + Math.cos(direcao) * PASSO_DA_RACHADURA;
      if (Math.hypot(proximoX, proximoZ) > RAIO_ONDE_AS_RACHADURAS_ACABAM) break;
      pontos.push([proximoX, proximoZ]);
    }
    caminhosDasRachaduras.push(pontos);
  }
  return caminhosDasRachaduras;
}
function criarGeometriaDasRachaduras(largura, altura) {
  const vertices = [];
  for (const pontos of obterCaminhosDasRachaduras()) adicionarFitaNoChao(vertices, pontos, LARGURA_DA_RACHADURA * largura, altura);
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometria.computeVertexNormals();
  return geometria;
}

// Fita deitada passando pelos pontos [[x, z], ...], afinando até a ponta
export function adicionarFitaNoChao(vertices, pontos, larguraDoComeco, altura) {
  const ultimo = pontos.length - 1;
  if (ultimo < 1) return;
  const lados = pontos.map(([x, z], k) => {
    const [antesX, antesZ] = pontos[Math.max(0, k - 1)];
    const [depoisX, depoisZ] = pontos[Math.min(ultimo, k + 1)];
    const direcaoX = depoisX - antesX;
    const direcaoZ = depoisZ - antesZ;
    const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
    const meiaLargura = (larguraDoComeco * (1 - 0.8 * (k / ultimo))) / 2;
    return [
      [x - (direcaoZ / tamanho) * meiaLargura, altura, z + (direcaoX / tamanho) * meiaLargura],
      [x + (direcaoZ / tamanho) * meiaLargura, altura, z - (direcaoX / tamanho) * meiaLargura],
    ];
  });
  for (let k = 0; k < ultimo; k++) {
    const [esquerdaA, direitaA] = lados[k];
    const [esquerdaB, direitaB] = lados[k + 1];
    vertices.push(...esquerdaA, ...direitaA, ...direitaB, ...esquerdaA, ...direitaB, ...esquerdaB);
  }
}

// Coluna de basalto: prisma de 6 lados com o topo cortado meio torto
const criarColunaDeBasalto = (altura) => () => criarPecaPorAneis3D([
  { pontos: anelRedondo(6, RAIO_DA_COLUNA, RAIO_DA_COLUNA, false, false).map(([x, z]) => [x, 0, z]) },
  { pontos: anelRedondo(6, RAIO_DA_COLUNA * 0.96, RAIO_DA_COLUNA * 0.96, false, false).map(([x, z]) => [x, altura - 0.12 + x * 0.25, z]) },
]);

// Buraco na rocha: uma borda baixa de pedra em volta (dá para andar por cima) e o fundo preto
const criarBordaDoBuraco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(9, 1.05, 1.05).map(([x, z], i) => [x * (i % 2 ? 1.08 : 0.94), z * (i % 3 ? 1 : 1.08)]) },
  { y: 0.17, pontos: anelRedondo(9, 0.84, 0.84).map(([x, z], i) => [x * (i % 2 ? 0.96 : 1.05), z]) },
  { y: 0.09, pontos: anelRedondo(9, 0.64, 0.64) },
], { fecharEmbaixo: false, fecharEmCima: false });
const criarFundoDoBuraco = () => criarPecaPorAneis([
  { y: 0.07, pontos: anelRedondo(9, 0.68, 0.68) },
  { y: 0.09, pontos: anelRedondo(9, 0.66, 0.66) },
], { fecharEmbaixo: false });

// ---------- Modelos ----------

// Grupo de 3 colunas de basalto (pedra preta), no lugar de um coqueiro na ilha vulcânica
function criarGrupoDeColunas(paleta, opcoes) {
  const grupo = new THREE.Group();
  const material = obterMaterial(paleta.basalto, opcoes);
  const lugares = [[0, 0], [0.3, 0.24], [-0.16, 0.33]];
  ALTURAS_DAS_COLUNAS.forEach((altura, i) => {
    adicionarPecaComContorno(grupo, 'colunaDeBasalto' + i, criarColunaDeBasalto(altura), material, opcoes, CONTORNO_DO_CORPO, lugares[i][0], 0, lugares[i][1]);
  });
  return grupo;
}

function criarCoqueiro(paleta, opcoes) {
  const coqueiro = new THREE.Group();
  adicionarPecaComContorno(coqueiro, 'troncoDoCoqueiro', criarTroncoDoCoqueiro, obterMaterial(paleta.troncoDoCoqueiro, opcoes), opcoes, CONTORNO_DO_CORPO);
  const copa = new THREE.Group();
  copa.position.set(CURVA_DO_COQUEIRO, ALTURA_DO_COQUEIRO - 0.05, 0);
  coqueiro.add(copa);
  const materialDaFolha = obterMaterial(paleta.folhaDoCoqueiro, opcoes);
  for (let i = 0; i < QUANTIDADE_DE_FOLHAS; i++) {
    const folha = new THREE.Group();
    folha.rotation.y = (i / QUANTIDADE_DE_FOLHAS) * Math.PI * 2 + (i % 2) * 0.2;
    folha.rotation.z = (i % 3) * 0.12 - 0.05; // umas mais caídas que as outras
    adicionarFolhaComContorno(folha, 'folhaDoCoqueiro', PONTOS_DA_FOLHA, materialDaFolha, opcoes, 1.08, [0, -0.012, 0]);
    copa.add(folha);
  }
  const materialDoCoco = obterMaterial(paleta.coco, opcoes);
  for (let i = 0; i < 3; i++) {
    const angulo = (i / 3) * Math.PI * 2 + 0.4;
    adicionarPecaComContorno(copa, 'coco', criarCoco, materialDoCoco, opcoes, CONTORNO_DO_CORPO, Math.cos(angulo) * 0.2, -0.22, Math.sin(angulo) * 0.2);
  }
  return coqueiro;
}

// Ilha número "indiceDaDisposicao" (0 ou 1). Devolve { grupo, solidosLocais, malhasQueEscondem }:
// os sólidos em volta do meio da ilha (o arquipélago soma a posição dela).
// tipo: 'tropical'; 'vulcanica' (versão 1.0.21): rocha escura, rachaduras de lava e colunas de
// basalto no lugar dos coqueiros; 'recife' (versão 1.0.36): corais no lugar das pedras; 'gelo'
// (versão 1.0.37): o lago congelado, com blocos e colunas de gelo; 'abismo' (versão 1.0.47): plantas que
// brilham no lugar das pedras e costelas de baleia no dos coqueiros; 'mangue' (versão 1.0.48): poças de
// lama, nós de raiz e árvores de mangue (lamaDoMangue.js, que tem os lugares). A paleta é a
// do bioma dela (biomas.js).
export function criarModeloDaIlha(paleta, opcoes, indiceDaDisposicao, tipo = 'tropical') {
  const ehVulcanica = tipo === 'vulcanica';
  const ehRecife = tipo === 'recife';
  const ehGelo = tipo === 'gelo';
  const ehAbismo = tipo === 'abismo';
  const grupo = new THREE.Group();
  const areia = new THREE.Mesh(obterGeometriaGuardada('areiaDaIlha', criarGeometriaDaAreia), obterMaterial(paleta.areia, opcoes, { degrade: true }));
  grupo.add(areia);
  // O tapete do meio: grama, ou rocha escura em manchas na vulcânica
  const nomeDoTapete = { vulcanica: 'rochaDaIlhaVulcanica', recife: 'areiaDoRecife', gelo: 'neveDaIlhaDeGelo', abismo: 'lodoDoAbismo', mangue: 'terraDoMangue', tropical: 'gramaDaIlha' }[tipo];
  const grama = new THREE.Mesh(
    obterGeometriaGuardada(nomeDoTapete, () => pintarManchasDaGrama(criarGeometriaDaGrama(), paleta.grama, paleta.gramaClara)),
    obterMaterial(0xffffff, opcoes, { degrade: true })
  );
  grupo.add(grama);
  if (ehGelo) {
    const lago = new THREE.Mesh(
      obterGeometriaGuardada('lagoCongelado', () => pintarManchasDaGrama(criarGeometriaDaGrama(RAIO_DO_LAGO), paleta.lago, paleta.lagoClaro)),
      obterMaterial(0xffffff, opcoes, { degrade: true })
    );
    lago.position.y = 0.02;
    const riscos = new THREE.Mesh(obterGeometriaGuardada('riscosDoLago', criarGeometriaDosRiscos), obterMaterial(paleta.riscoDoLago, opcoes));
    grupo.add(lago, riscos);
  }
  if (ehVulcanica) {
    // Rachaduras de lava: uma borda alaranjada larga por baixo e o meio brilhante por cima
    const borda = new THREE.Mesh(obterGeometriaGuardada('bordaDasRachaduras', () => criarGeometriaDasRachaduras(2.2, 0.04)), obterMaterial(paleta.bordaDaLava, opcoes, { brilho: paleta.brilhoDaBorda }));
    const lava = new THREE.Mesh(obterGeometriaGuardada('lavaDasRachaduras', () => criarGeometriaDasRachaduras(1, 0.05)), obterMaterial(paleta.lava, opcoes, { brilho: paleta.brilhoDaLava }));
    grupo.add(borda, lava);
  }

  if (tipo === 'mangue') return montarMangue(grupo, paleta, opcoes, indiceDaDisposicao);

  const listaDeDisposicoes = ehRecife ? DISPOSICOES_DO_RECIFE : ehGelo ? DISPOSICOES_DO_GELO : ehAbismo ? DISPOSICOES_DO_ABISMO : DISPOSICOES;
  const disposicao = listaDeDisposicoes[indiceDaDisposicao % listaDeDisposicoes.length];
  const solidosLocais = [];
  const buracosLocais = ehVulcanica ? BURACOS_DA_VULCANICA[indiceDaDisposicao % BURACOS_DA_VULCANICA.length] : [];
  for (const [x, z] of buracosLocais) {
    adicionarPecaComContorno(grupo, 'bordaDoBuraco', criarBordaDoBuraco, obterMaterial(paleta.rocha, opcoes), opcoes, CONTORNO_DO_CORPO, x, 0, z);
    adicionarPecaComContorno(grupo, 'fundoDoBuraco', criarFundoDoBuraco, obterMaterial(0x0c0608, opcoes), opcoes, 0, x, 0, z);
  }
  const malhasQueEscondem = [];
  const materialDaPedra = obterMaterial(paleta.rocha, opcoes);
  for (const [raioDaRoda, angulo, forma, cor, tamanho, altura, giro] of disposicao.corais || []) {
    const x = Math.sin(angulo) * raioDaRoda;
    const z = Math.cos(angulo) * raioDaRoda;
    const coral = new THREE.Group();
    coral.add(criarCoral(forma, cor, opcoes));
    coral.children[0].scale.set(tamanho, altura, tamanho);
    coral.position.set(x, 0, z);
    coral.rotation.y = giro;
    grupo.add(coral);
    solidosLocais.push({
      x, z, raio: tamanho * 0.85, altura, raioDoTopo: tamanho * 0.4, ehCoqueiro: false, ehCoral: true, golpesParaQuebrar: 1,
      modelo: coral, coresDosPedacos: [lerCorDoCoral(cor)],
    });
  }
  for (const [raioDaRoda, angulo, forma, cor, tamanho, altura, giro] of disposicao.plantas || []) {
    const x = Math.sin(angulo) * raioDaRoda;
    const z = Math.cos(angulo) * raioDaRoda;
    const planta = new THREE.Group();
    planta.add(criarPlantaQueBrilha(forma, cor, opcoes));
    planta.children[0].scale.set(tamanho, altura, tamanho);
    planta.position.set(x, 0, z);
    planta.rotation.y = giro;
    grupo.add(planta);
    // acende: o golpe não quebra, ilumina em volta (objetosDestrutiveis.js e escuridao.js)
    solidosLocais.push({ x, z, raio: tamanho * 0.7, altura, raioDoTopo: tamanho * 0.35, ehCoqueiro: false, acende: true, modelo: planta, coresDosPedacos: [lerCorDaPlanta(cor)] });
  }
  if (ehAbismo) {
    for (const [raioDaRoda, angulo, forma, cor, tamanho] of PLANTINHAS) {
      const plantinha = criarPlantaQueBrilha(forma, cor, opcoes);
      plantinha.position.set(Math.sin(angulo) * raioDaRoda, 0, Math.cos(angulo) * raioDaRoda);
      plantinha.scale.setScalar(tamanho);
      plantinha.rotation.y = angulo * 3;
      grupo.add(plantinha);
    }
  }
  if (ehRecife) {
    for (const [raioDaRoda, angulo, forma, cor, tamanho] of CORAIZINHOS) {
      const coralzinho = criarCoral(forma, cor, opcoes);
      coralzinho.position.set(Math.sin(angulo) * raioDaRoda, 0, Math.cos(angulo) * raioDaRoda);
      coralzinho.scale.setScalar(tamanho);
      coralzinho.rotation.y = angulo * 3;
      grupo.add(coralzinho);
    }
  }
  for (const [raioDaRoda, angulo, tamanho, altura] of disposicao.pedras || []) {
    const x = Math.sin(angulo) * raioDaRoda;
    const z = Math.cos(angulo) * raioDaRoda;
    const pedra = new THREE.Group();
    if (ehGelo) {
      adicionarPecaComContorno(pedra, 'blocoDeGelo', criarBlocoDeGelo, materialDaPedra, opcoes, CONTORNO_DO_CORPO);
      adicionarPecaComContorno(pedra, 'neveDoBloco', criarNeveDoBloco, obterMaterial(paleta.neve, opcoes), opcoes, CONTORNO_DO_CORPO);
    } else {
      adicionarPecaComContorno(pedra, 'pedraDaIlha', criarPedraDaIlha, materialDaPedra, opcoes, CONTORNO_DO_CORPO);
    }
    pedra.position.set(x, 0, z);
    pedra.scale.set(tamanho, altura, tamanho);
    pedra.rotation.y = angulo * 2.3;
    grupo.add(pedra);
    malhasQueEscondem.push(pedra.children[0]);
    // O topo plano da pedra tem uns 55% do raio: dá para ficar em cima dele
    solidosLocais.push({ x, z, raio: tamanho, altura, raioDoTopo: tamanho * 0.5, ehCoqueiro: false, modelo: pedra, coresDosPedacos: [paleta.rocha] });
  }
  for (const [raioDaRoda, angulo, giro] of disposicao.coqueiros) {
    const x = Math.sin(angulo) * raioDaRoda;
    const z = Math.cos(angulo) * raioDaRoda;
    if (ehAbismo) {
      const costelas = criarCostelasDeBaleia(opcoes);
      costelas.position.set(x, 0, z);
      costelas.rotation.y = giro;
      grupo.add(costelas);
      malhasQueEscondem.push(costelas.children[0]);
      solidosLocais.push({ x, z, raio: 0.6, altura: ALTURA_DAS_COSTELAS, raioDoTopo: 0.2, ehCoqueiro: false, modelo: costelas, coresDosPedacos: [COR_DAS_COSTELAS] });
      continue;
    }
    if (ehVulcanica || ehGelo) {
      // Colunas de basalto (ou de gelo) no lugar do coqueiro: um sólido como as pedras (topo da mais alta)
      const colunas = criarGrupoDeColunas(paleta, opcoes);
      colunas.position.set(x, 0, z);
      colunas.rotation.y = giro;
      grupo.add(colunas);
      malhasQueEscondem.push(colunas.children[0]);
      solidosLocais.push({
        x, z, raio: RAIO_DO_GRUPO_DE_COLUNAS, altura: ALTURAS_DAS_COLUNAS[0] - 0.15, raioDoTopo: RAIO_DA_COLUNA * 0.8,
        ehCoqueiro: false, modelo: colunas, coresDosPedacos: [paleta.basalto],
      });
      continue;
    }
    const coqueiro = criarCoqueiro(paleta, opcoes);
    coqueiro.position.set(x, 0, z);
    coqueiro.rotation.y = giro;
    grupo.add(coqueiro);
    malhasQueEscondem.push(coqueiro.children[0]);
    solidosLocais.push({ x, z, raio: RAIO_DO_COQUEIRO_PARA_ESCALAR, altura: ALTURA_DO_COQUEIRO - 0.6, raioDoTopo: 0, raioDaCopa: RAIO_DA_COPA_PARA_FICAR_EM_PE, ehCoqueiro: true, modelo: coqueiro });
  }
  return { grupo, solidosLocais, malhasQueEscondem, buracosLocais };
}

// O Mangue: os lugares são os de lamaDoMangue.js (a lama de lá também deixa lento)
function montarMangue(grupo, paleta, opcoes, indiceDaDisposicao) {
  const lugares = lerLugaresDoMangue(indiceDaDisposicao);
  const solidosLocais = [];
  const malhasQueEscondem = [];
  grupo.add(criarChaoDoMangue(paleta, lugares, opcoes, indiceDaDisposicao));
  for (const [x, z, raio, altura] of lugares.nos) {
    const no = new THREE.Group();
    no.add(criarNoDeRaiz(opcoes));
    no.children[0].scale.set(raio, altura, raio);
    no.position.set(x, 0, z);
    no.rotation.y = x * 1.7;
    grupo.add(no);
    solidosLocais.push({ x, z, raio: raio * 0.9, altura, raioDoTopo: raio * 0.5, ehCoqueiro: false, golpesParaQuebrar: GOLPES_NO_NO_DE_RAIZ, modelo: no, coresDosPedacos: [COR_DA_CASCA] });
  }
  for (const [x, z, giro] of lugares.arvores) {
    const arvore = criarArvoreDoMangue(opcoes);
    arvore.position.set(x, 0, z);
    arvore.rotation.y = giro;
    grupo.add(arvore);
    malhasQueEscondem.push(...arvore.children.filter((peca) => peca.isMesh));
    solidosLocais.push({ x, z, raio: 0.6, altura: ALTURA_DA_ARVORE, raioDoTopo: 0.7, ehCoqueiro: false, golpesParaQuebrar: GOLPES_NO_NO_DE_RAIZ, modelo: arvore, coresDosPedacos: [COR_DA_CASCA] });
  }
  return { grupo, solidosLocais, malhasQueEscondem, buracosLocais: [], lugaresDoMangue: lugares };
}

// Ilhota (versão 1.0.25): só a areia e a grama; as bananeiras vêm de ilhota.js
export function criarModeloDaIlhota(paleta, opcoes) {
  const grupo = new THREE.Group();
  grupo.add(new THREE.Mesh(obterGeometriaGuardada('areiaDaIlhota', () => criarGeometriaDaAreia(PERFIL_DA_ILHOTA)), obterMaterial(paleta.areia, opcoes, { degrade: true })));
  grupo.add(new THREE.Mesh(
    obterGeometriaGuardada('gramaDaIlhota', () => pintarManchasDaGrama(criarGeometriaDaGrama(RAIO_DA_GRAMA_DA_ILHOTA), paleta.grama, paleta.gramaClara)),
    obterMaterial(0xffffff, opcoes, { degrade: true })
  ));
  return grupo;
}

// Passagem de areia de "comprimento" metros, saindo do ponto do grupo para -z
export function criarModeloDaPassagem(paleta, opcoes, comprimento) {
  const grupo = new THREE.Group();
  grupo.add(new THREE.Mesh(obterGeometriaGuardada('passagem' + comprimento, () => criarGeometriaDaPassagem(comprimento)), obterMaterial(paleta.areia, opcoes, { degrade: true })));
  return grupo;
}

// Até onde vai a praia (metros do meio) quando a peça está na altura "altura": onde o perfil
// cruza o nível do mar. 0 = a peça está toda embaixo d'água. (A água desenha a espuma ali.)
function medirCostaDoPerfil(perfil, altura) {
  const alturaQueChegaNoMar = NIVEL_DO_MAR - altura;
  if (perfil[0][1] < alturaQueChegaNoMar) return 0; // o topo ainda está embaixo d'água
  for (let i = 0; i < perfil.length - 1; i++) {
    const [distanciaA, alturaA] = perfil[i];
    const [distanciaB, alturaB] = perfil[i + 1];
    if (alturaB > alturaQueChegaNoMar) continue;
    const fracao = (alturaA - alturaQueChegaNoMar) / Math.max(0.0001, alturaA - alturaB);
    return distanciaA + (distanciaB - distanciaA) * fracao;
  }
  return perfil[perfil.length - 1][0];
}
export const medirCostaDaIlha = (altura) => medirCostaDoPerfil(PERFIL_DA_ILHA, altura);
export const medirCostaDaIlhota = (altura) => medirCostaDoPerfil(PERFIL_DA_ILHOTA, altura);
export const medirCostaDaPassagem = (altura) => medirCostaDoPerfil(PERFIL_DA_PASSAGEM, altura);

// Geometrias grandes guardadas por nome (as duas ilhas usam as mesmas)
const geometriasGuardadas = new Map();
function obterGeometriaGuardada(nome, criar) {
  if (!geometriasGuardadas.has(nome)) geometriasGuardadas.set(nome, criar());
  return geometriasGuardadas.get(nome);
}
