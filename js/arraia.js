// Arraia (GDD 12, versão 1.0.9, pedido do dono): mob da praia que desliza rente à areia,
// rápida; perto, levanta o rabo (aviso) e dá uma RABADA com o ferrão por cima do corpo, de longe
// e estreita (mobs.js, ataque 'ferrao'). Capturada, o personagem SURFA nela: cada toque é um
// deslize rápido que atropela os inimigos do caminho (mobPego.js).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), corpo chato com asas que
// ondulam, rabo em tubo com ferrão em cone, olhos em cima e pintas em polígonos-folha, contorno e
// toon de 2 tons. Olha para +z.
//
// Juntas: corpo, asas (2), rabo.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, anelPorPontos, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

const COR_DA_ARRAIA = 0x4fb3c8; // azul do mar
const COR_DAS_PINTAS = 0xc8f0f4;
const COR_DO_FERRAO = 0xfff0c0;
const COR_DO_OLHO = 0xffffff;
const COR_DA_PUPILA = 0x14101a;

const ESCALA_DA_ARRAIA = 1.15;
const ALTURA_DO_CORPO = 0.07;
const COMPRIMENTO_DO_RABO = 0.42;

const criarCorpo = () => criarPecaPorAneis([
  { y: -0.03, pontos: anelRedondo(8, 0.08, 0.15), luz: 0.85 },
  { y: 0, pontos: anelRedondo(8, 0.1, 0.18) },
  { y: 0.04, pontos: anelRedondo(8, 0.07, 0.14), luz: 1.1 },
  { y: 0.06, pontos: anelRedondo(8, 0.03, 0.07), luz: 1.15 },
]);
// Asa do lado direito (+x); a esquerda é o espelho (ordem dos pontos invertida para a frente
// das faces continuar para fora)
const CONTORNO_DA_ASA = [[0, 0.15], [0.17, 0.06], [0.31, -0.04], [0.13, -0.1], [0, -0.13]];
function criarAsa(lado) {
  const pontos = CONTORNO_DA_ASA.map(([x, z]) => [x * lado, z]);
  if (lado < 0) pontos.reverse();
  const contorno = anelPorPontos(pontos);
  return () => criarPecaPorAneis([
    { y: -0.014, pontos: contorno, luz: 0.9 },
    { y: 0.016, pontos: contorno.map(([x, z]) => [x * 0.85, z * 0.85]), luz: 1.1 },
  ]);
}
const criarRabo = () => criarTuboPorCaminho([
  [0, 0, 0, 0.026], [0, 0.01, -0.15, 0.018], [0, 0.02, -0.3, 0.012], [0, 0.02, -COMPRIMENTO_DO_RABO, 0.007],
], { lados: 4 });
// Ferrão: cone na ponta do rabo, apontando para trás (-z)
const criarFerrao = () => {
  const geometria = criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(4, 0.02, 0.012) },
    { y: 0.09, pontos: [[0, 0]] },
  ], { fecharEmCima: false });
  geometria.rotateX(-Math.PI / 2);
  geometria.translate(0, 0.02, -COMPRIMENTO_DO_RABO + 0.01);
  return geometria;
};

export function criarModeloDaArraia(opcoes = {}) {
  const modelo = new THREE.Group();
  const pele = obterMaterial(COR_DA_ARRAIA, opcoes);
  const corDasPintas = obterMaterial(COR_DAS_PINTAS, opcoes);
  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'arraia-corpo', criarCorpo, pele, opcoes, CONTORNO_DO_CORPO);
  for (const lado of [-1, 1]) {
    const criarPontosDeCima = (raio, x, y, z) => anelRedondo(6, raio, raio).map(([px, pz]) => [x + px, y, z + pz]);
    adicionarFolhaComContorno(corpo, 'arraia-olho-' + lado, criarPontosDeCima(0.024, lado * 0.045, 0.058, 0.075), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.15, [0, -0.004, 0]);
    adicionarFolhaComContorno(corpo, 'arraia-pupila-' + lado, criarPontosDeCima(0.012, lado * 0.045, 0.06, 0.083), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0, [0, -0.002, 0]);
  }
  adicionarCaraDeMau(corpo, opcoes, { nome: 'arraia', papel: 'cima', raio: 0.024, folga: 0.006, centro: (lado) => [lado * 0.045, 0.058, 0.075] });

  const asas = [];
  for (const lado of [-1, 1]) {
    const asa = criarJunta(lado * 0.07, 0, 0);
    adicionarPecaComContorno(asa, 'arraia-asa-' + lado, criarAsa(lado), pele, opcoes, CONTORNO_DO_CORPO);
    [[0.12, 0.02], [0.2, -0.03], [0.08, -0.07]].forEach(([x, z], i) => {
      const pontos = anelRedondo(5, 0.018, 0.018).map(([px, pz]) => [lado * x + px, 0.017, z + pz]);
      adicionarFolhaComContorno(asa, 'arraia-pinta-' + lado + '-' + i, pontos, corDasPintas, opcoes, 1.0, [0, -0.004, 0]);
    });
    corpo.add(asa);
    asas.push(asa);
  }

  const rabo = criarJunta(0, 0, -0.16);
  adicionarPecaComContorno(rabo, 'arraia-rabo', criarRabo, pele, opcoes, CONTORNO_DOS_DETALHES);
  adicionarPecaComContorno(rabo, 'arraia-ferrao', criarFerrao, obterMaterial(COR_DO_FERRAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  corpo.add(rabo);

  const partes = { corpo, asas, rabo };
  juntarPecasParadas(modelo, [corpo, rabo, ...asas]);
  modelo.scale.setScalar(ESCALA_DA_ARRAIA);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose da arraia a cada quadro (valores do mob, mobs.js):
// - tempoVivo / fasePasso / corrida: as asas ondulam (mais rápido deslizando);
// - aviso: 0 a 1, levanta o rabo; ferrao: 0 a 1, o rabo passa por cima do corpo e bate na frente.
export function posarArraia(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, ferrao = 0 }) {
  const tempo = tempoVivo * 3 + fasePasso * 0.6;
  const batida = Math.sin(tempo) * (0.12 + 0.25 * corrida);
  partes.asas[0].rotation.z = -batida; // esquerda
  partes.asas[1].rotation.z = batida;
  partes.corpo.position.y = ALTURA_DO_CORPO + Math.sin(tempo + 1) * 0.015 + 0.03 * corrida;
  partes.corpo.rotation.x = -0.15 * ferrao;
  partes.rabo.rotation.x = 0.12 + 0.9 * aviso + 1.6 * ferrao;
  partes.rabo.rotation.y = Math.sin(tempo * 0.7) * 0.25 * (1 - aviso) * (1 - ferrao);
}
