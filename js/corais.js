// Corais do recife (versão 1.0.36, etapa R4; ROGUELITE.md 4.2: "corais coloridos no lugar das
// pedras; os corais quebram com um golpe e às vezes soltam um bicho").
// 4 formas: CHIFRE (galhos), CÉREBRO (domo com sulcos), LEQUE (abanico em pé) e TUBOS. Cada uma tem
// 1 m de raio e perto de 1 m de altura; ilhas.js escala. Cores vivas, menos o roxo: roxo é o veneno
// do Peixe-leão (projeteis.js), e o jogador precisa separar um do outro num olhar.
// Só o desenho; quem segura o jogador e os tiros é o sólido (terreno.js) e quem quebra é
// objetosDestrutiveis.js.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { juntarPecasParadas } from './juntarPecas.js';

const CORES = { rosa: 0xff5c8e, laranja: 0xff8a3a, amarelo: 0xffd042, turquesa: 0x2fd2c2 };
const COR_DO_FUNDO_DOS_TUBOS = 0x7a2a3c;

// ---------- Chifre: um pé grosso e galhos de ponta redonda ----------
const GALHOS = [
  [[0, 0, 0, 0.34], [0.05, 0.35, 0, 0.24], [-0.04, 0.72, 0.05, 0.17], [0.06, 1.02, 0.02, 0.11]],
  [[0, 0.12, 0, 0.24], [0.46, 0.36, 0.1, 0.18], [0.72, 0.66, 0.14, 0.13], [0.76, 0.9, 0.1, 0.09]],
  [[0, 0.12, 0, 0.24], [-0.44, 0.34, 0.2, 0.18], [-0.66, 0.6, 0.32, 0.13], [-0.62, 0.84, 0.38, 0.09]],
  [[0, 0.12, 0, 0.22], [0.08, 0.34, -0.46, 0.17], [0.14, 0.62, -0.7, 0.12], [0.06, 0.82, -0.76, 0.08]],
  [[0.03, 0.4, 0.02, 0.17], [0.22, 0.62, 0.36, 0.13], [0.26, 0.86, 0.46, 0.09]],
];
const criarGalho = (caminho) => () => criarTuboPorCaminho(caminho, { lados: 5, luzDeBaixo: 0.8, luzDeCima: 1.2, pontaRedonda: true });

// ---------- Cérebro: domo com sulcos (raios alternados) ----------
const anelComSulcos = (raio, fundo) => anelRedondo(14, raio, raio * 0.94).map(([x, z], i) => [x * (i % 2 ? 1 : fundo), z * (i % 2 ? 1 : fundo)]);
const criarCerebro = () => criarPecaPorAneis([
  { y: 0, pontos: anelComSulcos(0.86, 0.94), luz: 0.75 },
  { y: 0.3, pontos: anelComSulcos(1, 0.86), luz: 0.95 },
  { y: 0.62, pontos: anelComSulcos(0.88, 0.84), luz: 1.05 },
  { y: 0.86, pontos: anelComSulcos(0.56, 0.8), luz: 1.15 },
  { y: 1, pontos: [[0, 0]], luz: 1.2 },
], { fecharEmbaixo: false });

// ---------- Leque: folha recortada com nervuras, em pé ----------
const PONTOS_DO_LEQUE = [
  [-0.1, 0.1, 0], [-0.5, 0.26, 0.03], [-0.92, 0.5, 0.07], [-0.84, 0.74, 0.05], [-0.98, 0.94, 0.08], [-0.62, 1.0, 0.04], [-0.5, 1.2, 0.03],
  [-0.2, 1.1, 0], [0.04, 1.28, 0], [0.26, 1.1, 0], [0.54, 1.18, -0.03], [0.62, 0.96, -0.04], [0.96, 0.88, -0.08], [0.82, 0.66, -0.05], [0.9, 0.42, -0.07], [0.46, 0.24, -0.03], [0.1, 0.1, 0],
];
const NERVURAS = [
  [[0, 0, 0, 0.12], [-0.3, 0.42, 0.02, 0.06], [-0.76, 0.84, 0.06, 0.03]],
  [[0, 0, 0, 0.12], [0.02, 0.6, 0, 0.07], [0.03, 1.16, 0, 0.03]],
  [[0, 0, 0, 0.12], [0.3, 0.42, -0.02, 0.06], [0.74, 0.8, -0.06, 0.03]],
];

// ---------- Tubos: canos abertos de alturas diferentes ----------
const TUBOS = [[0, 0, 1.0, 0.3], [0.5, 0.14, 0.72, 0.25], [-0.44, 0.26, 0.82, 0.26], [0.06, -0.52, 0.6, 0.25], [-0.28, -0.36, 0.42, 0.2], [0.3, 0.56, 0.46, 0.2]];
const criarTuboDeCoral = (altura, raio) => () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, raio * 0.8, raio * 0.8), luz: 0.75 },
  { y: altura * 0.55, pontos: anelRedondo(7, raio * 0.86, raio * 0.86), luz: 1 },
  { y: altura, pontos: anelRedondo(7, raio * 1.1, raio * 1.1), luz: 1.2 },
  { y: altura - 0.06, pontos: anelRedondo(7, raio * 0.72, raio * 0.72), luz: 1 },
], { fecharEmbaixo: false, fecharEmCima: false });
const criarFundoDoTubo = (altura, raio) => () => criarPecaPorAneis([
  { y: altura - 0.12, pontos: anelRedondo(7, raio * 0.74, raio * 0.74) }, { y: altura - 0.07, pontos: anelRedondo(7, raio * 0.74, raio * 0.74) },
], { fecharEmbaixo: false });

const MONTADORES = {
  chifre(grupo, material, opcoes) {
    GALHOS.forEach((caminho, i) => adicionarPecaComContorno(grupo, 'coral-galho-' + i, criarGalho(caminho), material, opcoes, CONTORNO_DO_CORPO));
  },
  cerebro(grupo, material, opcoes) {
    adicionarPecaComContorno(grupo, 'coral-cerebro', criarCerebro, material, opcoes, CONTORNO_DO_CORPO);
  },
  leque(grupo, material, opcoes) {
    // Dois abanicos cruzados: cobre de todos os lados (é um esconderijo)
    for (const [giro, tamanho] of [[0, 1], [1.25, 0.82]]) {
      const abanico = new THREE.Group();
      abanico.rotation.y = giro;
      abanico.scale.setScalar(tamanho);
      adicionarFolhaComContorno(abanico, 'coral-leque', PONTOS_DO_LEQUE, material, opcoes, 1.06, [0, 0, -0.02]);
      NERVURAS.forEach((caminho, i) => adicionarPecaComContorno(abanico, 'coral-nervura-' + i, criarGalho(caminho), material, opcoes, CONTORNO_DO_CORPO * 0.6));
      grupo.add(abanico);
    }
  },
  tubos(grupo, material, opcoes) {
    TUBOS.forEach(([x, z, altura, raio], i) => {
      adicionarPecaComContorno(grupo, 'coral-tubo-' + i, criarTuboDeCoral(altura, raio), material, opcoes, CONTORNO_DO_CORPO, x, 0, z);
      adicionarPecaComContorno(grupo, 'coral-fundo-' + i, criarFundoDoTubo(altura, raio), obterMaterial(COR_DO_FUNDO_DOS_TUBOS, opcoes), opcoes, 0, x, 0, z);
    });
  },
};
export const lerCorDoCoral = (nomeDaCor) => CORES[nomeDaCor];

// forma: 'chifre' | 'cerebro' | 'leque' | 'tubos'; nomeDaCor: uma das CORES
export function criarCoral(forma, nomeDaCor, opcoes) {
  const grupo = new THREE.Group();
  MONTADORES[forma](grupo, obterMaterial(CORES[nomeDaCor], opcoes), opcoes);
  return juntarPecasParadas(grupo);
}
