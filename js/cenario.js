// Peças de cenário usadas por mais de um mapa (mapa de teste, mapa do Cerrado...):
// a cena com céu, neblina e luzes; o chão de ladrilhos; a água em volta da ilha; e as pedras.
// Modelos segundo o MODELAGEM.md: vértices à mão, contorno grosso e toon de 2 tons.
import * as THREE from 'three';
import { criarMaterialCurvado } from './curvatura.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';

// Nos mapas o mundo curva como um tronco rolando (ver curvatura.js)
export const OPCOES_DOS_MAPAS = { usarCurvatura: true };

// Cena com céu de uma cor só, neblina da mesma cor, luz ambiente e uma luz de "sol"
export function criarCenaDoMapa({ corDoCeu, inicioDaNeblina, fimDaNeblina, corDaLuzAmbiente = 0x9a6a5a, corDoSol = 0xffc890 }) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(corDoCeu);
  cena.fog = new THREE.Fog(corDoCeu, inicioDaNeblina, fimDaNeblina);
  cena.add(new THREE.AmbientLight(corDaLuzAmbiente, 1.4));
  const sol = new THREE.DirectionalLight(corDoSol, 2.1);
  sol.position.set(4, 8, 3);
  cena.add(sol);
  return cena;
}

// Chão quadrado de ladrilhos alternando duas cores
export function criarChao(tamanho, ladoDoLadrilho, corClara, corEscura) {
  const ladrilhosPorLado = tamanho / ladoDoLadrilho;
  const geometria = new THREE.PlaneGeometry(tamanho, tamanho, ladrilhosPorLado, ladrilhosPorLado).toNonIndexed();
  const clara = new THREE.Color(corClara);
  const escura = new THREE.Color(corEscura);
  const cores = new Float32Array(geometria.attributes.position.count * 3);
  for (let i = 0; i < geometria.attributes.position.count; i++) {
    const indiceDoLadrilho = Math.floor(i / 6);
    const coluna = indiceDoLadrilho % ladrilhosPorLado;
    const linha = Math.floor(indiceDoLadrilho / ladrilhosPorLado);
    const cor = (coluna + linha) % 2 === 0 ? clara : escura;
    cores.set([cor.r, cor.g, cor.b], i * 3);
  }
  geometria.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  const chao = new THREE.Mesh(geometria, criarMaterialCurvado({ vertexColors: true }));
  chao.rotation.x = -Math.PI / 2;
  return chao;
}

// Todo mapa de missão é uma ilha (decisão do dono): em volta do chão, água funda na mesma altura
// do chão e da mesma cor da água funda dos mapas. O jogador para na beira (limite do mapa); não há
// paredes em volta.
export const COR_DA_AGUA_FUNDA = 0x24606a;
const LARGURA_DO_MAR = 60; // metros de água em volta da ilha (some na neblina)
const LADO_DO_LADRILHO_DO_MAR = 4; // dividido em pedaços para curvar junto com o mundo
// altura: onde fica a superfície (0 = na altura do chão; relevo natural: um pouco abaixo)
export function adicionarAguaEmVolta(cena, tamanhoDaIlha, corDaAgua = COR_DA_AGUA_FUNDA, altura = 0) {
  const metade = tamanhoDaIlha / 2;
  const material = obterMaterial(corDaAgua, OPCOES_DOS_MAPAS);
  // Quatro faixas em volta da ilha (sem passar por baixo dela: lá ficam os canais de água funda)
  const faixas = [
    [tamanhoDaIlha + 2 * LARGURA_DO_MAR, LARGURA_DO_MAR, 0, -(metade + LARGURA_DO_MAR / 2)], // norte
    [tamanhoDaIlha + 2 * LARGURA_DO_MAR, LARGURA_DO_MAR, 0, metade + LARGURA_DO_MAR / 2], // sul
    [LARGURA_DO_MAR, tamanhoDaIlha, -(metade + LARGURA_DO_MAR / 2), 0], // oeste
    [LARGURA_DO_MAR, tamanhoDaIlha, metade + LARGURA_DO_MAR / 2, 0], // leste
  ];
  for (const [largura, profundidade, centroX, centroZ] of faixas) {
    const geometria = new THREE.PlaneGeometry(largura, profundidade,
      Math.ceil(largura / LADO_DO_LADRILHO_DO_MAR), Math.ceil(profundidade / LADO_DO_LADRILHO_DO_MAR));
    geometria.rotateX(-Math.PI / 2);
    geometria.translate(centroX, altura, centroZ);
    cena.add(new THREE.Mesh(geometria, material));
  }
}

// Pedra irregular de 6 lados
export const criarPedra = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.8, 0.7).map(([x, z], i) => [x * (i % 2 ? 1.1 : 0.9), z]) },
  { y: 0.5, pontos: anelRedondo(6, 0.7, 0.65).map(([x, z], i) => [x * (i % 3 ? 1 : 1.2), z * (i % 2 ? 0.9 : 1.1)]) },
  { y: 0.95, pontos: [[0.1, -0.05]] },
], { fecharEmbaixo: false });

// Coloca pedras na cena e registra cada uma como obstáculo.
// listaDePedras: [[x, z, tamanho], ...]
export function adicionarPedras(cena, obstaculos, listaDePedras, cor = 0x8a7a6a) {
  for (const [x, z, tamanho] of listaDePedras) {
    const pedra = new THREE.Group();
    adicionarPecaComContorno(pedra, 'pedra', criarPedra, obterMaterial(cor, OPCOES_DOS_MAPAS), OPCOES_DOS_MAPAS, CONTORNO_DO_CORPO);
    pedra.position.set(x, 0, z);
    pedra.scale.setScalar(tamanho);
    pedra.rotation.y = x * 0.7 + z;
    cena.add(pedra);
    obstaculos.push({ x, z, raio: 0.8 * tamanho });
  }
}
