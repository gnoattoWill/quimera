// As poças de lama da ilha onde o Crocodilo-marinho luta (versão 1.0.48; na Tropical desde a 1.1.7, quando o Mangue
// saiu): deixam todo mundo lento, e as raízes deitadas por cima delas são o caminho firme.
// Aqui ficam os LUGARES e o desenho; quem põe na ilha é ilhas.js, e quem pergunta "estou na lama?"
// é a tela de missão (jogador), mobs.js (bichos) e crocodilo.js (de onde ele salta).
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { juntarPecasParadas } from './juntarPecas.js';

// ===== Valores para ajustar testando =====
export const VELOCIDADE_NA_LAMA = 0.5; // metade, para o jogador e para os bichos
const LARGURA_FIRME_DA_RAIZ = 0.55; // metros para cada lado do meio dela
// ========================================

// Lugares, em metros a partir do meio da ilha
export const POCAS = [[0.3, -0.2, 2.4], [-4.9, 2.5, 2.0], [5.2, 2.4, 1.9], [4.4, -4.3, 2.0], [-3.9, -4.7, 2.1]]; // [x, z, raio]
// Raízes deitadas, de um lado ao outro da poça: [[x, z], ...]
const RAIZES = [
  [[-2.7, 1.3], [-1.0, 0.35], [0.8, 0.25], [2.3, -0.9], [3.2, -1.3]], [[0.9, -3.1], [0.35, -1.6], [0.5, -0.2]],
  [[-7.0, 3.3], [-5.6, 2.3], [-4.2, 2.7], [-2.6, 1.7]], [[7.2, 1.6], [5.9, 2.4], [4.5, 2.1], [3.0, 3.1]],
  [[6.2, -5.6], [4.9, -4.2], [3.6, -4.5], [2.2, -3.3]], [[-6.2, -5.0], [-4.6, -4.4], [-3.2, -5.1], [-1.6, -4.6]],
];
const COR_DA_RAIZ_DO_CHAO = 0xc99a6a; // clara: tem de saltar aos olhos em cima da lama
const COR_DA_LAMA = 0x5a4030;
const COR_DA_BORDA = 0x7e6242;
const COR_DO_BRILHO = 0x8a6c52;

// (deX, deZ): a partir do meio da ilha. Dentro de uma poça e fora das raízes
export function estaNaLama(deX, deZ) {
  let estaNaPoca = false;
  for (const [x, z, raio] of POCAS) if (Math.hypot(deX - x, deZ - z) < raio) estaNaPoca = true;
  if (!estaNaPoca) return false;
  for (const raiz of RAIZES) {
    for (let i = 1; i < raiz.length; i++) if (medirAteOTrecho(deX, deZ, raiz[i - 1], raiz[i]) < LARGURA_FIRME_DA_RAIZ) return false;
  }
  return true;
}
function medirAteOTrecho(x, z, de, ate) {
  const comprimentoX = ate[0] - de[0];
  const comprimentoZ = ate[1] - de[1];
  const avanco = THREE.MathUtils.clamp(((x - de[0]) * comprimentoX + (z - de[1]) * comprimentoZ) / (comprimentoX ** 2 + comprimentoZ ** 2), 0, 1);
  return Math.hypot(x - de[0] - comprimentoX * avanco, z - de[1] - comprimentoZ * avanco);
}

// ---------- Desenho ----------

// Poça de 1 m de raio: a borda torta e úmida, a lama e uns brilhos molhados. y em metros (não escala)
const contornarPoca = (raio) => anelRedondo(18, raio, raio).map(([x, z], i) => {
  const torto = 1 + 0.045 * Math.sin(i * 2.1) + 0.03 * Math.sin(i * 4.3 + 1);
  return [x * torto, z * torto];
});
const criarDisco = (raio, y) => criarPecaPorAneis([
  { y: y - 0.02, pontos: contornarPoca(raio) }, { y, pontos: contornarPoca(raio * 0.96) }, { y: y + 0.002, pontos: contornarPoca(raio * 0.5) }, { y: y + 0.003, pontos: [[0, 0]] },
], { fecharEmbaixo: false });
const BRILHOS_DA_POCA = [[-0.45, -0.35, 0.3, 0.07], [0.35, 0.42, 0.24, 0.06], [0.5, -0.3, 0.16, 0.05], [-0.25, 0.6, 0.18, 0.05]]; // [x, z, meia largura, meia altura]
const criarBrilhoDaPoca = ([x, z, largura, altura]) => () => criarPecaPorAneis([
  { y: 0.078, pontos: anelRedondo(8, largura, altura) }, { y: 0.08, pontos: anelRedondo(8, largura * 0.6, altura * 0.6) },
], { fecharEmbaixo: false }).translate(x, 0, z);

// Raiz deitada: duas, lado a lado, meio enterradas (o par tem a largura em que se pisa firme)
const criarRaizNoChao = (caminho, ladoDaRaiz) => () => criarTuboPorCaminho(caminho.map(([x, z], i) => {
  const ehPonta = i === 0 || i === caminho.length - 1;
  const [antesX, antesZ] = caminho[Math.max(0, i - 1)];
  const [depoisX, depoisZ] = caminho[Math.min(caminho.length - 1, i + 1)];
  const tamanho = Math.hypot(depoisX - antesX, depoisZ - antesZ);
  const paraOLado = ladoDaRaiz * (0.24 + (i % 2) * 0.05);
  return [x - ((depoisZ - antesZ) / tamanho) * paraOLado, ehPonta ? -0.14 : -0.16, z + ((depoisX - antesX) / tamanho) * paraOLado, ehPonta ? 0.13 : 0.31 - ((i + (ladoDaRaiz > 0 ? 1 : 0)) % 2) * 0.03];
}), { lados: 6, lado: [0, 1, 0], luzDeBaixo: 1, luzDeCima: 0.9 });

// As poças e as raízes, juntas por cor
export function criarChaoDeLama(opcoes) {
  const chao = new THREE.Group();
  for (const [x, z, raio] of POCAS) {
    const primeira = chao.children.length;
    adicionarPecaComContorno(chao, 'lama-bordaDaPoca', () => criarDisco(1.1, 0.055), obterMaterial(COR_DA_BORDA, opcoes), opcoes, 0, x, 0, z);
    adicionarPecaComContorno(chao, 'lama-poca', () => criarDisco(1, 0.07), obterMaterial(COR_DA_LAMA, opcoes), opcoes, 0, x, 0, z);
    BRILHOS_DA_POCA.forEach((brilho, i) => adicionarPecaComContorno(chao, 'lama-brilho-' + i, criarBrilhoDaPoca(brilho), obterMaterial(COR_DO_BRILHO, opcoes), opcoes, 0, x, 0, z));
    // Direto no chão, sem grupo por poça: assim todas viram um desenho só por cor
    for (const peca of chao.children.slice(primeira)) {
      peca.scale.set(raio, 1, raio);
      peca.rotation.y = x * 2;
    }
  }
  RAIZES.forEach((raiz, i) => {
    for (const ladoDaRaiz of [-1, 1]) adicionarPecaComContorno(chao, ['lama-raiz', i, ladoDaRaiz].join('-'), criarRaizNoChao(raiz, ladoDaRaiz), obterMaterial(COR_DA_RAIZ_DO_CHAO, opcoes), opcoes, CONTORNO_DO_CORPO);
  });
  return juntarPecasParadas(chao);
}
