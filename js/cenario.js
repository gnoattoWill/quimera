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

// Todo mapa de missão é uma ilha (decisão do dono): em volta do chão, um barranco baixo descendo
// até a água escura. O jogador para na beira (limite do mapa); não há paredes em volta.
const PROFUNDIDADE_DA_AGUA = 0.7;
export function adicionarAguaEmVolta(cena, tamanhoDaIlha, corDoBarranco, corDaAgua = 0x1c3434) {
  const metade = tamanhoDaIlha / 2;
  const quadrado = (lado) => [[-lado, -lado], [-lado, lado], [lado, lado], [lado, -lado]];
  const barranco = new THREE.Mesh(criarPecaPorAneis([
    { y: -PROFUNDIDADE_DA_AGUA - 0.3, pontos: quadrado(metade + 1) },
    { y: 0.02, pontos: quadrado(metade) },
  ], { fecharEmbaixo: false, fecharEmCima: false }), obterMaterial(corDoBarranco, OPCOES_DOS_MAPAS));
  cena.add(barranco);
  // Água: um chão grande (dividido em ladrilhos para curvar junto com o mundo) abaixo da ilha
  const agua = criarChao(tamanhoDaIlha + 120, 4, corDaAgua, new THREE.Color(corDaAgua).multiplyScalar(0.9).getHex());
  agua.position.y = -PROFUNDIDADE_DA_AGUA;
  cena.add(agua);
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
