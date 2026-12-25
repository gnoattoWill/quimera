// A ostra de casa (versão 1.0.35, pedido do dono; GDD 9.0.33), sempre entreaberta com uma pérola: é onde se compram as
// melhorias (hub.js). A que subia nas ilhas saiu com as pérolas na versão 1.1.5.
// Modelo segundo o MODELAGEM.md: conchas em leque por anéis facetados, contorno preto, toon.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

// ===== Valores para ajustar testando =====
const TAMANHO_DA_OSTRA = 1.05; // metros do meio até a beira
// Cores
const COR_DA_CONCHA = 0x8f7f9e;
const COR_DA_CONCHA_DE_CIMA = 0xa593b4;
const COR_DO_NACAR = 0xffc9d8;
const COR_DA_PEROLA = 0xfffaf0;
// ========================================

const PONTAS = 14;
const DOBRADICA = -0.72; // o z de trás, onde as duas conchas se prendem
// Leque: beira ondulada na frente, estreita atrás
function anelDeConcha(raio, onda) {
  const pontos = [];
  for (let i = 0; i < PONTAS; i++) {
    const angulo = (i / PONTAS) * Math.PI * 2;
    const frente = Math.cos(angulo);
    const alcance = raio * (1 + (i % 2 ? -onda : onda)) * (frente < -0.3 ? 0.82 : 1);
    pontos.push([Math.sin(angulo) * alcance, frente * alcance]);
  }
  return pontos;
}
const criarConchaDeBaixo = () => criarPecaPorAneis([
  { y: 0, pontos: anelDeConcha(0.5, 0.03), luz: 0.75 },
  { y: 0.14, pontos: anelDeConcha(0.84, 0.05), luz: 0.9 },
  { y: 0.27, pontos: anelDeConcha(1, 0.07), luz: 1.05 },
]);
const criarConchaDeCima = () => criarPecaPorAneis([
  { y: 0, pontos: anelDeConcha(1, 0.07), luz: 0.9 },
  { y: 0.16, pontos: anelDeConcha(0.84, 0.06), luz: 1 },
  { y: 0.3, pontos: anelDeConcha(0.5, 0.04), luz: 1.1 },
  { y: 0.36, pontos: anelDeConcha(0.16, 0), luz: 1.15 },
]);
const criarNacar = () => criarPecaPorAneis([
  { y: 0, pontos: anelDeConcha(0.86, 0.05), luz: 1 },
  { y: 0.03, pontos: anelDeConcha(0.8, 0.05), luz: 1.1 },
]);
const criarPerola = () => criarPecaPorAneis([
  { y: -0.16, pontos: anelRedondo(8, 0.06, 0.06), luz: 0.85 },
  { y: -0.1, pontos: anelRedondo(8, 0.14, 0.14), luz: 0.92 },
  { y: 0, pontos: anelRedondo(8, 0.18, 0.18), luz: 1 },
  { y: 0.1, pontos: anelRedondo(8, 0.14, 0.14), luz: 1.08 },
  { y: 0.16, pontos: anelRedondo(8, 0.06, 0.06), luz: 1.15 },
]);

function criarModeloDaPerola(opcoes) {
  const perola = new THREE.Group();
  adicionarPecaComContorno(perola, 'perola', criarPerola, obterMaterial(COR_DA_PEROLA, opcoes, { brilho: 0x4a3840 }), opcoes, CONTORNO_DOS_DETALHES);
  return perola;
}

// { grupo, tampa }: tampa.rotation.x = 0: fechada
function criarModeloDaOstra(opcoes) {
  const grupo = new THREE.Group();
  const nacar = obterMaterial(COR_DO_NACAR, opcoes);
  adicionarPecaComContorno(grupo, 'conchaDeBaixo', criarConchaDeBaixo, obterMaterial(COR_DA_CONCHA, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(grupo, 'nacarDaOstra', criarNacar, nacar, opcoes, 0, 0, 0.26, 0);
  const tampa = new THREE.Group();
  tampa.position.set(0, 0.3, DOBRADICA);
  adicionarPecaComContorno(tampa, 'conchaDeCima', criarConchaDeCima, obterMaterial(COR_DA_CONCHA_DE_CIMA, opcoes), opcoes, CONTORNO_DO_CORPO, 0, 0, -DOBRADICA);
  adicionarPecaComContorno(tampa, 'nacarDaOstra', criarNacar, nacar, opcoes, 0, 0, -0.025, -DOBRADICA);
  grupo.add(tampa);
  grupo.scale.setScalar(TAMANHO_DA_OSTRA);
  return { grupo, tampa };
}

export function criarOstraDeCasa(opcoes) {
  const { grupo, tampa } = criarModeloDaOstra(opcoes);
  tampa.rotation.x = -0.85;
  const perola = criarModeloDaPerola(opcoes);
  perola.position.set(0, 0.48, 0.15);
  perola.scale.setScalar(1.5);
  grupo.add(perola);
  return grupo;
}
