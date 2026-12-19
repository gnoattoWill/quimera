// Polvo (GDD 12, versão 1.0.8, pedido do dono): mob da praia que chega perto e CHICOTEIA com os
// tentáculos girando em volta dele (mobs.js, ataque 'chicote'). Capturado, o personagem gira com
// ele e acerta todo mundo em volta (mobPego.js).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), cabeça em bulbo, olhos grandes,
// 6 tentáculos em tubos curvados, manchas em polígonos-folha, contorno e toon de 2 tons.
// Olha para +z.
//
// Juntas: corpo, cabeca, roda (grupo dos tentáculos, que gira), tentaculos (6).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

const COR_DO_POLVO = 0xf2609e; // rosa-choque
const COR_DAS_MANCHAS = 0xffb0d0;
const COR_DO_OLHO = 0xffffff;
const COR_DA_PUPILA = 0x14101a;

const ESCALA_DO_POLVO = 1.15;
const ALTURA_DA_BASE = 0.2; // onde os tentáculos saem
const QUANTIDADE_DE_TENTACULOS = 6;

// Cabeça em bulbo, mais alta atrás (inclinada como a de um polvo)
const criarCabeca = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 0.13, 0.13), luz: 0.85 },
  { y: 0.09, pontos: anelRedondo(7, 0.17, 0.16).map(([x, z]) => [x, z - 0.01]) },
  { y: 0.2, pontos: anelRedondo(7, 0.17, 0.17).map(([x, z]) => [x, z - 0.03]), luz: 1.05 },
  { y: 0.3, pontos: anelRedondo(7, 0.13, 0.13).map(([x, z]) => [x, z - 0.05]), luz: 1.1 },
  { y: 0.36, pontos: anelRedondo(7, 0.05, 0.05).map(([x, z]) => [x, z - 0.06]), luz: 1.15 },
]);
const MANCHAS = [[0.07, 0.25, -0.12], [-0.08, 0.2, -0.13], [0.0, 0.31, -0.08]].map(([x, y, z]) => anelRedondo(5, 0.025, 0.025).map(([px, pz]) => [x + px, y + pz * 0.6, z - 0.03 + pz * 0.3]));
const criarPontosDoOlho = (lado, raio, frente) => anelRedondo(6, raio, raio * 1.15, false).map(([x, y]) => [lado * 0.07 + x, 0.12 + y, 0.155 + frente]);

// Tentáculo: sai da base para fora (+z da junta), desce até o chão e enrola a ponta para cima
const criarTentaculo = () => criarTuboPorCaminho([
  [0, 0, 0, 0.05], [0, -0.1, 0.1, 0.042], [0, -0.17, 0.22, 0.032], [0, -0.17, 0.32, 0.022], [0, -0.11, 0.38, 0.012],
], { lados: 5, pontaRedonda: true });

export function criarModeloDoPolvo(opcoes = {}) {
  const modelo = new THREE.Group();
  const pele = obterMaterial(COR_DO_POLVO, opcoes);

  const corpo = criarJunta(0, ALTURA_DA_BASE, 0);
  modelo.add(corpo);
  const cabeca = criarJunta(0, -0.02, 0);
  adicionarPecaComContorno(cabeca, 'polvo-cabeca', criarCabeca, pele, opcoes, CONTORNO_DO_CORPO);
  MANCHAS.forEach((pontos, i) => adicionarFolhaComContorno(cabeca, 'polvo-mancha-' + i, pontos, obterMaterial(COR_DAS_MANCHAS, opcoes), opcoes, 1.0, [0, 0, 0.004]));
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(cabeca, 'polvo-olho-' + lado, criarPontosDoOlho(lado, 0.04, 0), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.15);
    adicionarFolhaComContorno(cabeca, 'polvo-pupila-' + lado, criarPontosDoOlho(lado, 0.02, 0.006).map(([x, y, z]) => [x, y - 0.005, z]), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0, [0, 0, -0.003]);
  }
  adicionarCaraDeMau(cabeca, opcoes, { nome: 'polvo', papel: 'frente', raio: 0.042, centro: (lado) => [lado * 0.07, 0.12, 0.162] });
  corpo.add(cabeca);

  // Roda dos tentáculos: gira inteira no chicote
  const roda = new THREE.Group();
  roda.userData.naoJuntarAsPecas = true;
  corpo.add(roda);
  const tentaculos = [];
  for (let i = 0; i < QUANTIDADE_DE_TENTACULOS; i++) {
    const angulo = ((i + 0.5) / QUANTIDADE_DE_TENTACULOS) * Math.PI * 2;
    const tentaculo = criarJunta(Math.sin(angulo) * 0.08, 0.02, Math.cos(angulo) * 0.08);
    tentaculo.rotation.y = angulo;
    adicionarPecaComContorno(tentaculo, 'polvo-tentaculo', criarTentaculo, pele, opcoes, CONTORNO_DOS_DETALHES);
    roda.add(tentaculo);
    tentaculos.push(tentaculo);
  }

  const partes = { corpo, cabeca, roda, tentaculos };
  juntarPecasParadas(modelo, [corpo, cabeca, roda, ...tentaculos]);
  modelo.scale.setScalar(ESCALA_DO_POLVO);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose do polvo a cada quadro (valores do mob, mobs.js):
// - fasePasso / corrida: tentáculos ondulando (anda arrastando);
// - aviso: 0 a 1, levanta os tentáculos e a cabeça incha um pouco;
// - giroDosTentaculos: quanto a roda já girou (radianos); chicote: 0 a 1, tentáculos esticados.
export function posarPolvo(partes, { fasePasso = 0, corrida = 0, aviso = 0, chicote = 0, giroDosTentaculos = 0 }) {
  partes.roda.rotation.y = giroDosTentaculos;
  partes.tentaculos.forEach((tentaculo, i) => {
    const onda = Math.sin(fasePasso * 1.2 + i * 1.1) * (0.12 + 0.25 * corrida) * (1 - chicote);
    tentaculo.rotation.x = onda - 0.5 * aviso - 0.35 * chicote;
    const esticado = 1 + 0.35 * chicote;
    tentaculo.scale.set(1, 1, esticado);
  });
  const inchado = 1 + 0.12 * aviso;
  partes.cabeca.scale.set(inchado, inchado * (1 + Math.sin(fasePasso * 1.2) * 0.04), inchado);
  partes.cabeca.rotation.x = -0.15 * corrida + 0.2 * aviso;
  partes.corpo.position.y = ALTURA_DA_BASE + 0.06 * chicote + Math.abs(Math.sin(fasePasso * 1.2)) * 0.02 * corrida;
}
