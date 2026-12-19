// Tartaruga (GDD 12, versão 1.0.8, pedido do dono): mob da praia LENTO, protegido pela frente
// pelo casco (só leva golpe por trás ou de lado) e que morde (mobs.js, ataque 'mordida').
// Apanhando pela frente, se esconde no casco. Capturada, o personagem joga o casco, que desliza
// reto e derruba quem estiver no caminho (mobPego.js).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), casco em domo com a borda e as
// placas de outra cor, cabeça, 4 nadadeiras-pata e rabinho, contorno grosso e toon de 2 tons.
// Olha para +z.
//
// Juntas: corpo, cabeca, patas (4), rabo.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const COR_DO_CASCO = 0x2fae8e; // verde-mar
const COR_DAS_PLACAS = 0x8ee07a;
const COR_DA_BORDA = 0xf2d58a; // areia
const COR_DA_PELE = 0xa8dc6a;
const COR_DO_OLHO = 0x14101a;
const COR_DA_BOCA = 0x3a1420;

const ESCALA_DA_TARTARUGA = 1.2;
const ALTURA_DO_CORPO = 0.1;
const POSICAO_DA_CABECA = 0.32;

// Casco: domo largo, a barriga achatada embaixo
const criarCasco = () => criarPecaPorAneis([
  { y: -0.04, pontos: anelRedondo(8, 0.25, 0.3), luz: 0.8 },
  { y: 0.02, pontos: anelRedondo(8, 0.3, 0.35) },
  { y: 0.11, pontos: anelRedondo(8, 0.27, 0.32) },
  { y: 0.2, pontos: anelRedondo(8, 0.19, 0.23), luz: 1.1 },
  { y: 0.25, pontos: anelRedondo(8, 0.08, 0.1), luz: 1.15 },
]);
// Borda clara em volta do casco (anel aberto, um pouco maior)
const criarBorda = () => criarPecaPorAneis([
  { y: 0.0, pontos: anelRedondo(8, 0.315, 0.365) },
  { y: 0.045, pontos: anelRedondo(8, 0.31, 0.36) },
], { fecharEmbaixo: false, fecharEmCima: false });
// Placas: hexágono no topo e 4 em volta, deitadas sobre o domo
const PLACA_DO_TOPO = anelRedondo(6, 0.09, 0.1, false).map(([x, z]) => [x, 0.258, z]);
const PLACAS_EM_VOLTA = [[0, 0.17], [0, -0.17], [0.15, 0], [-0.15, 0]].map(([centroX, centroZ]) => {
  const inclinacaoX = centroX * 0.9;
  const inclinacaoZ = centroZ * 0.9;
  return anelRedondo(6, 0.06, 0.065, false).map(([x, z]) => [centroX + x, 0.215 - (x * inclinacaoX + z * inclinacaoZ) * 1.6, centroZ + z]);
});

// Cabeça (pescoço curto e cabeça redonda), deitada para a frente
const criarCabeca = () => criarPecaPorAneis([
  { y: -0.08, pontos: anelRedondo(6, 0.06, 0.055) },
  { y: 0.0, pontos: anelRedondo(6, 0.075, 0.07) },
  { y: 0.07, pontos: anelRedondo(6, 0.07, 0.065) },
  { y: 0.12, pontos: anelRedondo(6, 0.035, 0.035) },
]).rotateX(Math.PI / 2);
const criarPontosDoOlho = (lado) => anelRedondo(5, 0.016, 0.018, false).map(([z, y]) => [lado * 0.074, y + 0.02, z + 0.06]);
const PONTOS_DA_BOCA = [[-0.04, -0.02, 0.112], [0.04, -0.02, 0.112], [0, -0.035, 0.105]];

// Pata em nadadeira curta: um cilindro achatado descendo até o chão
const criarPata = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(5, 0.055, 0.045) },
  { y: -0.03, pontos: anelRedondo(5, 0.06, 0.05) },
  { y: 0.03, pontos: anelRedondo(5, 0.045, 0.04) },
]);
const criarRabo = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(4, 0.03, 0.025) },
  { y: 0.08, pontos: [[0, 0]] },
], { fecharEmCima: false }).rotateX(-Math.PI / 2);

export function criarModeloDaTartaruga(opcoes = {}) {
  const modelo = new THREE.Group();
  const casco = obterMaterial(COR_DO_CASCO, opcoes);
  const placas = obterMaterial(COR_DAS_PLACAS, opcoes);
  const pele = obterMaterial(COR_DA_PELE, opcoes);

  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'tartaruga-casco', criarCasco, casco, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(corpo, 'tartaruga-borda', criarBorda, obterMaterial(COR_DA_BORDA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarFolhaComContorno(corpo, 'tartaruga-placa-topo', PLACA_DO_TOPO, placas, opcoes, 1.12, [0, -0.006, 0]);
  PLACAS_EM_VOLTA.forEach((pontos, i) => adicionarFolhaComContorno(corpo, 'tartaruga-placa-' + i, pontos, placas, opcoes, 1.12, [0, -0.006, 0]));

  const cabeca = criarJunta(0, 0.04, POSICAO_DA_CABECA);
  adicionarPecaComContorno(cabeca, 'tartaruga-cabeca', criarCabeca, pele, opcoes, CONTORNO_DO_CORPO);
  for (const lado of [-1, 1]) adicionarFolhaComContorno(cabeca, 'tartaruga-olho-' + lado, criarPontosDoOlho(lado), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.0);
  adicionarFolhaComContorno(cabeca, 'tartaruga-boca', PONTOS_DA_BOCA, obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.0);
  corpo.add(cabeca);

  const rabo = criarJunta(0, 0.0, -0.33);
  adicionarPecaComContorno(rabo, 'tartaruga-rabo', criarRabo, pele, opcoes, CONTORNO_DOS_DETALHES);
  corpo.add(rabo);

  const patas = [];
  for (const [lado, frente] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const pata = criarJunta(lado * 0.22, 0.0, frente * 0.2);
    adicionarPecaComContorno(pata, 'tartaruga-pata', criarPata, pele, opcoes, CONTORNO_DO_CORPO);
    corpo.add(pata);
    patas.push(pata);
  }

  const partes = { corpo, cabeca, rabo, patas };
  juntarPecasParadas(modelo, [corpo, cabeca, rabo, ...patas]);
  modelo.scale.setScalar(ESCALA_DA_TARTARUGA);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose da tartaruga a cada quadro (valores do mob, mobs.js):
// - fasePasso / corrida: patas remando devagar;
// - aviso: 0 a 1, puxa a cabeça para trás (vai morder);
// - bicada: 0 a 1, estica o pescoço para a frente (a mordida);
// - escondido: 0 a 1, cabeça, patas e rabo entram no casco.
export function posarTartaruga(partes, { fasePasso = 0, corrida = 0, aviso = 0, bicada = 0, escondido = 0 }) {
  const balanco = Math.sin(fasePasso) * (0.25 + 0.35 * corrida) * (1 - escondido);
  partes.patas[0].rotation.x = balanco;
  partes.patas[3].rotation.x = balanco;
  partes.patas[1].rotation.x = -balanco;
  partes.patas[2].rotation.x = -balanco;
  const encolhida = 1 - 0.75 * escondido;
  for (const pata of partes.patas) pata.scale.set(encolhida, encolhida, encolhida);
  partes.corpo.position.y = ALTURA_DO_CORPO * (1 - 0.6 * escondido) + Math.abs(Math.cos(fasePasso)) * 0.01 * corrida;
  partes.corpo.rotation.z = Math.sin(fasePasso) * 0.04 * corrida;
  const tamanhoDaCabeca = 1 - 0.8 * escondido;
  partes.cabeca.scale.set(tamanhoDaCabeca, tamanhoDaCabeca, tamanhoDaCabeca);
  partes.cabeca.position.z = POSICAO_DA_CABECA - 0.08 * aviso + 0.14 * bicada - 0.12 * escondido;
  partes.cabeca.rotation.x = -0.25 * aviso + 0.15 * bicada;
  partes.rabo.scale.setScalar(1 - escondido);
}
