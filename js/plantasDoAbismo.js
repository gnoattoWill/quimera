// O que nasce no Abismo (versão 1.0.47, etapa R12; ROGUELITE.md 4.7): cogumelos e corais que brilham
// sozinhos e as costelas de uma baleia que afundou ali há muito tempo.
// Só o desenho, com cerca de 1 m de raio e 1 m de altura (ilhas.js escala). Quem acende a área com um
// golpe é objetosDestrutiveis.js; a luz no chão é escuridao.js.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { juntarPecasParadas } from './juntarPecas.js';

// Verde é também a cor da luz do Tamboril: é assim que ela engana
const CORES = { verde: [0xa6ff6a, 0x3f8a1e], azul: [0x54dcff, 0x0e5a86], rosa: [0xff86d8, 0x8a1e6a] }; // [cor, brilho]
const COR_DO_PE = 0x8e93b8;
const COR_DO_OSSO = 0xc9c6b4;
export const lerCorDaPlanta = (nomeDaCor) => CORES[nomeDaCor][0];

// ---------- Cogumelos: três, de tamanhos diferentes ----------
const COGUMELOS = [[0, 0, 1, 0.62, 0.1], [0.55, 0.28, 0.58, 0.4, -0.12], [-0.5, 0.34, 0.42, 0.34, 0.14]]; // [x, z, altura, raio do chapéu, torto]
const criarPe = ([x, z, altura, raio, torto]) => () => criarTuboPorCaminho([
  [x, 0, z, raio * 0.42], [x + torto * 0.4, altura * 0.4, z, raio * 0.26], [x + torto, altura * 0.84, z, raio * 0.3],
], { lados: 6 });
const criarChapeu = ([x, z, altura, raio, torto]) => () => criarPecaPorAneis([
  { y: altura * 0.76, pontos: anelRedondo(8, raio * 0.94, raio * 0.94), luz: 0.7 },
  { y: altura * 0.8, pontos: anelRedondo(8, raio, raio), luz: 0.95 },
  { y: altura * 0.94, pontos: anelRedondo(8, raio * 0.74, raio * 0.74), luz: 1.1 },
  { y: altura, pontos: anelRedondo(8, raio * 0.34, raio * 0.34), luz: 1.2 },
]).translate(x + torto, 0, z);
// Pintas claras no chapéu
const criarPintas = ([x, z, altura, raio, torto]) => () => criarPecaPorAneis([
  { y: altura * 0.985, pontos: anelRedondo(6, raio * 0.26, raio * 0.22) }, { y: altura * 1.03, pontos: anelRedondo(6, raio * 0.16, raio * 0.14) },
], { fecharEmbaixo: false }).translate(x + torto, 0, z);

// ---------- Coral: dedos compridos com a ponta acesa ----------
const DEDOS = [[0, 0, 1, 0.05, 0.02], [0.4, 0.16, 0.74, 0.2, 0.06], [-0.4, 0.2, 0.82, -0.2, 0.1], [0.1, -0.42, 0.66, 0.04, -0.2], [-0.24, -0.26, 0.48, -0.16, -0.1], [0.22, 0.5, 0.5, 0.1, 0.2]]; // [x, z, altura, para onde entorta]
const criarDedo = ([x, z, altura, tortoX, tortoZ]) => () => criarTuboPorCaminho([
  [x, 0, z, 0.2], [x + tortoX * 0.4, altura * 0.45, z + tortoZ * 0.4, 0.12], [x + tortoX, altura * 0.86, z + tortoZ, 0.11],
], { lados: 6 });
const criarPontaDoDedo = ([x, z, altura, tortoX, tortoZ]) => () => criarPecaPorAneis([
  { y: altura * 0.78, pontos: anelRedondo(6, 0.12, 0.12) }, { y: altura * 0.88, pontos: anelRedondo(6, 0.19, 0.19) }, { y: altura * 0.98, pontos: anelRedondo(6, 0.14, 0.14) }, { y: altura * 1.03, pontos: [[0, 0]] },
]).translate(x + tortoX, 0, z + tortoZ);

const MONTADORES = {
  cogumelo(grupo, material, pe, opcoes) {
    COGUMELOS.forEach((medidas, i) => {
      adicionarPecaComContorno(grupo, 'abismo-pe-' + i, criarPe(medidas), pe, opcoes, CONTORNO_DO_CORPO);
      adicionarPecaComContorno(grupo, 'abismo-chapeu-' + i, criarChapeu(medidas), material, opcoes, CONTORNO_DO_CORPO);
      adicionarPecaComContorno(grupo, 'abismo-pintas-' + i, criarPintas(medidas), obterMaterial(0xf4ffe8, opcoes, { brilho: 0x606a50 }), opcoes, 0);
    });
  },
  dedos(grupo, material, pe, opcoes) {
    DEDOS.forEach((medidas, i) => {
      adicionarPecaComContorno(grupo, 'abismo-dedo-' + i, criarDedo(medidas), pe, opcoes, CONTORNO_DO_CORPO);
      adicionarPecaComContorno(grupo, 'abismo-ponta-' + i, criarPontaDoDedo(medidas), material, opcoes, CONTORNO_DO_CORPO);
    });
  },
};
// forma: 'cogumelo' | 'dedos'; nomeDaCor: uma das CORES
export function criarPlantaQueBrilha(forma, nomeDaCor, opcoes) {
  const grupo = new THREE.Group();
  const [cor, brilho] = CORES[nomeDaCor];
  MONTADORES[forma](grupo, obterMaterial(cor, opcoes, { brilho }), obterMaterial(COR_DO_PE, opcoes), opcoes);
  return juntarPecasParadas(grupo);
}

// ---------- Costelas de baleia: fincadas no chão, dobrando para +x ----------
export const ALTURA_DAS_COSTELAS = 2.9; // metros
const COSTELAS = [[0, 0, 1], [0.12, 0.5, 0.84], [0.05, -0.48, 0.66]]; // [x, z, tamanho]
const criarCostela = ([x, z, tamanho]) => () => criarTuboPorCaminho([
  [x, -0.1, z, 0.2 * tamanho], [x - 0.24 * tamanho, 0.9 * tamanho, z, 0.17 * tamanho], [x - 0.1 * tamanho, 1.9 * tamanho, z, 0.15 * tamanho],
  [x + 0.4 * tamanho, 2.65 * tamanho, z, 0.12 * tamanho], [x + 1.0 * tamanho, 2.95 * tamanho, z, 0.05 * tamanho],
], { lados: 6, lado: [0, 0, 1], luzDeBaixo: 0.75, luzDeCima: 1.1 });
export function criarCostelasDeBaleia(opcoes) {
  const grupo = new THREE.Group();
  COSTELAS.forEach((medidas, i) => adicionarPecaComContorno(grupo, 'abismo-costela-' + i, criarCostela(medidas), obterMaterial(COR_DO_OSSO, opcoes), opcoes, CONTORNO_DO_CORPO));
  return juntarPecasParadas(grupo);
}
export const COR_DAS_COSTELAS = COR_DO_OSSO;
