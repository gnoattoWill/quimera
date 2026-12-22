// O que há no Mangue (versão 1.0.48, etapa R12, parte 2; ROGUELITE.md 4.8): poças de lama que
// deixam todo mundo lento, raízes por cima delas (o caminho firme), nós de raiz e árvores de
// mangue com as pernas para fora do chão.
// Aqui ficam os LUGARES e o desenho; quem põe na ilha é ilhas.js, e quem pergunta "estou na lama?"
// é a tela de missão (jogador), mobs.js (bichos) e crocodilo.js (de onde ele salta).
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { juntarPecasParadas } from './juntarPecas.js';

// ===== Valores para ajustar testando =====
export const VELOCIDADE_NA_LAMA = 0.5; // metade, para o jogador e para os bichos
const LARGURA_FIRME_DA_RAIZ = 0.55; // metros para cada lado do meio dela
// ========================================

// Lugares, em metros a partir do meio da ilha (a 2ª cópia da ilha é o espelho da 1ª)
const POCAS = [[0.3, -0.2, 2.4], [-4.9, 2.5, 2.0], [5.2, 2.4, 1.9], [4.4, -4.3, 2.0], [-3.9, -4.7, 2.1]]; // [x, z, raio]
// Raízes deitadas, de um lado ao outro da poça: [[x, z], ...]
const RAIZES = [
  [[-2.7, 1.3], [-1.0, 0.35], [0.8, 0.25], [2.3, -0.9], [3.2, -1.3]], [[0.9, -3.1], [0.35, -1.6], [0.5, -0.2]],
  [[-7.0, 3.3], [-5.6, 2.3], [-4.2, 2.7], [-2.6, 1.7]], [[7.2, 1.6], [5.9, 2.4], [4.5, 2.1], [3.0, 3.1]],
  [[6.2, -5.6], [4.9, -4.2], [3.6, -4.5], [2.2, -3.3]], [[-6.2, -5.0], [-4.6, -4.4], [-3.2, -5.1], [-1.6, -4.6]],
];
// Nós de raiz, no lugar das pedras: [x, z, raio, altura]
const NOS_DE_RAIZ = [[3.7, -0.3, 0.75, 1.3], [-2.8, -1.8, 0.8, 1.45], [-1.7, 3.6, 0.75, 1.2], [1.2, 4.6, 0.6, 1.0]];
// Só na metade norte: a câmera olha do sul, e uma copa na frente taparia a luta. [x, z, giro]
const ARVORES = [[8.7, -1.5, 2.1], [6.7, -6.0, 0.4], [-8.6, -2.0, 1.2], [-7.0, -6.0, 4.0]];
// Raizinhas que respiram, espetadas em volta das poças (só enfeite): [x, z, tamanho]
const RESPIRADORES = [[2.5, 1.7, 1], [-2.3, -0.9, 0.9], [-3.2, 4.1, 1], [-6.9, 1.4, 0.9], [6.5, 4.0, 1], [6.7, -3.4, 1], [2.9, -6.0, 0.9], [-5.4, -7.0, 1], [7.4, 4.6, 1], [-7.3, 4.8, 1], [-1.9, -3.4, 0.8], [3.4, 1.4, 0.8]];

export const ALTURA_DA_ARVORE = 3.9;
export const COR_DA_CASCA = 0x8a5f42;
const COR_DA_CASCA_CLARA = 0xa87b56;
const COR_DA_RAIZ_DO_CHAO = 0xc99a6a; // clara: tem de saltar aos olhos em cima da lama
const COR_DA_FOLHAGEM = 0x5f9a3c;
const COR_DA_FOLHAGEM_CLARA = 0x82b84a;

const LISTAS = { pocas: POCAS, raizes: RAIZES, nos: NOS_DE_RAIZ, arvores: ARVORES, respiradores: RESPIRADORES };
const espelharX = (lista) => lista.map((item) => (Array.isArray(item[0]) ? espelharX(item) : [-item[0], ...item.slice(1)]));
const ESPELHADAS = Object.fromEntries(Object.entries(LISTAS).map(([nome, lista]) => [nome, espelharX(lista)]));
export const lerLugaresDoMangue = (indiceDaDisposicao) => (indiceDaDisposicao % 2 ? ESPELHADAS : LISTAS);

// (deX, deZ): a partir do meio da ilha. Dentro de uma poça e fora das raízes
export function estaNaLama(lugares, deX, deZ) {
  let estaNaPoca = false;
  for (const [x, z, raio] of lugares.pocas) if (Math.hypot(deX - x, deZ - z) < raio) estaNaPoca = true;
  if (!estaNaPoca) return false;
  for (const raiz of lugares.raizes) {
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

// Nó: raízes grossas dobradas umas por cima das outras (1 m de raio e 1 de altura)
const VOLTAS_DO_NO = [
  [[-0.95, -0.1, 0.25, 0.16], [-0.6, 0.55, 0.15, 0.2], [0, 0.82, 0, 0.21], [0.6, 0.5, -0.2, 0.19], [0.92, -0.1, -0.3, 0.15]],
  [[-0.35, -0.1, -0.9, 0.16], [-0.25, 0.5, -0.55, 0.2], [0.05, 0.86, 0, 0.2], [0.25, 0.5, 0.55, 0.2], [0.35, -0.1, 0.9, 0.15]],
  [[0.75, -0.1, 0.62, 0.14], [0.5, 0.4, 0.4, 0.17], [-0.1, 0.62, 0.15, 0.17], [-0.55, 0.35, -0.45, 0.17], [-0.75, -0.1, -0.62, 0.14]],
];
const criarMioloDoNo = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 0.62, 0.62) }, { y: 0.5, pontos: anelRedondo(7, 0.55, 0.52) }, { y: 0.92, pontos: anelRedondo(7, 0.42, 0.4) }, { y: 1, pontos: anelRedondo(7, 0.28, 0.26) },
], { fecharEmbaixo: false });
export function criarNoDeRaiz(opcoes) {
  const no = new THREE.Group();
  adicionarPecaComContorno(no, 'mangue-miolo', criarMioloDoNo, obterMaterial(COR_DA_CASCA, opcoes), opcoes, CONTORNO_DO_CORPO);
  VOLTAS_DO_NO.forEach((volta, i) => adicionarPecaComContorno(no, 'mangue-volta-' + i, () => criarTuboPorCaminho(volta, { lados: 6, lado: [0.3, 0, 0.95] }), obterMaterial(i === 1 ? COR_DA_CASCA_CLARA : COR_DA_CASCA, opcoes), opcoes, CONTORNO_DO_CORPO));
  return juntarPecasParadas(no);
}

// Árvore: o tronco nasce no ar, em cima de pernas dobradas
const PERNAS = [[0.0, 1.05], [1.1, 0.9], [2.2, 1.1], [3.4, 0.95], [4.5, 1.05], [5.5, 0.85]]; // [ângulo, até onde vai]
const criarPerna = ([angulo, longe]) => () => criarTuboPorCaminho([
  [0, 1.35, 0, 0.12], [Math.sin(angulo) * longe * 0.5, 1.12, Math.cos(angulo) * longe * 0.5, 0.11], [Math.sin(angulo) * longe * 0.88, 0.6, Math.cos(angulo) * longe * 0.88, 0.095], [Math.sin(angulo) * longe, -0.1, Math.cos(angulo) * longe, 0.08],
], { lados: 5, lado: [Math.cos(angulo), 0, -Math.sin(angulo)] });
const criarTronco = () => criarTuboPorCaminho([[0, 1.1, 0, 0.24], [0.12, 1.8, 0.03, 0.2], [0.05, 2.5, 0, 0.17], [0.22, 3.2, 0.05, 0.13]], { lados: 7, lado: [0, 0, 1] });
const criarGalho = () => criarTuboPorCaminho([[0.06, 2.3, 0, 0.11], [-0.45, 2.75, 0.1, 0.09], [-0.8, 3.05, 0.1, 0.07]], { lados: 5, lado: [0, 0, 1] });
const COPAS = [[0.3, 3.45, 0.05, 0.95, 0.55], [-0.8, 3.2, 0.15, 0.68, 0.42], [0.1, 3.75, -0.4, 0.68, 0.42]]; // [x, y, z, raio, meia altura]
const criarCopa = ([x, y, z, raio, altura]) => () => criarPecaPorAneis([
  { y: -altura * 0.7, pontos: anelRedondo(8, raio * 0.62, raio * 0.58), luz: 0.72 }, { y: -altura * 0.15, pontos: anelRedondo(8, raio, raio * 0.94).map(([px, pz], i) => [px * (i % 2 ? 1.07 : 0.93), pz * (i % 3 ? 1 : 1.08)]), luz: 0.9 },
  { y: altura * 0.5, pontos: anelRedondo(8, raio * 0.72, raio * 0.7), luz: 1.08 }, { y: altura, pontos: anelRedondo(8, raio * 0.26, raio * 0.26), luz: 1.2 },
]).translate(x, y, z);
// Vagens penduradas (a semente do mangue é comprida como um charuto)
const VAGENS = [[0.75, 3.05, 0.45], [-0.3, 3.0, 0.5], [-1.1, 2.9, -0.05], [0.65, 3.1, -0.5]];
const criarVagem = ([x, y, z]) => () => criarTuboPorCaminho([[x, y, z, 0.03], [x, y - 0.25, z, 0.07], [x + 0.03, y - 0.55, z, 0.05], [x + 0.04, y - 0.68, z, 0.01]], { lados: 5 });
export function criarArvoreDoMangue(opcoes) {
  const arvore = new THREE.Group();
  const casca = obterMaterial(COR_DA_CASCA, opcoes);
  adicionarPecaComContorno(arvore, 'mangue-tronco', criarTronco, casca, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(arvore, 'mangue-galho', criarGalho, casca, opcoes, CONTORNO_DO_CORPO);
  PERNAS.forEach((perna, i) => adicionarPecaComContorno(arvore, 'mangue-perna-' + i, criarPerna(perna), casca, opcoes, CONTORNO_DO_CORPO));
  COPAS.forEach((copa, i) => adicionarPecaComContorno(arvore, 'mangue-copa-' + i, criarCopa(copa), obterMaterial(i === 1 ? COR_DA_FOLHAGEM_CLARA : COR_DA_FOLHAGEM, opcoes), opcoes, CONTORNO_DO_CORPO));
  VAGENS.forEach((vagem, i) => adicionarPecaComContorno(arvore, 'mangue-vagem-' + i, criarVagem(vagem), obterMaterial(COR_DA_CASCA_CLARA, opcoes), opcoes, CONTORNO_DOS_DETALHES));
  return juntarPecasParadas(arvore);
}

// Tudo o que é chão: poças, raízes deitadas e respiradores, juntos por cor
export function criarChaoDoMangue(paleta, lugares, opcoes, indiceDaDisposicao) {
  const chao = new THREE.Group();
  const casca = obterMaterial(COR_DA_CASCA_CLARA, opcoes);
  for (const [x, z, raio] of lugares.pocas) {
    const primeira = chao.children.length;
    adicionarPecaComContorno(chao, 'mangue-bordaDaPoca', () => criarDisco(1.1, 0.055), obterMaterial(paleta.bordaDaLama, opcoes), opcoes, 0, x, 0, z);
    adicionarPecaComContorno(chao, 'mangue-poca', () => criarDisco(1, 0.07), obterMaterial(paleta.lama, opcoes), opcoes, 0, x, 0, z);
    BRILHOS_DA_POCA.forEach((brilho, i) => adicionarPecaComContorno(chao, 'mangue-brilho-' + i, criarBrilhoDaPoca(brilho), obterMaterial(paleta.brilhoDaLama, opcoes), opcoes, 0, x, 0, z));
    // Direto no chão, sem grupo por poça: assim todas viram um desenho só por cor
    for (const peca of chao.children.slice(primeira)) {
      peca.scale.set(raio, 1, raio);
      peca.rotation.y = x * 2;
    }
  }
  lugares.raizes.forEach((raiz, i) => {
    for (const ladoDaRaiz of [-1, 1]) adicionarPecaComContorno(chao, ['mangue-raiz', indiceDaDisposicao % 2, i, ladoDaRaiz].join('-'), criarRaizNoChao(raiz, ladoDaRaiz), obterMaterial(COR_DA_RAIZ_DO_CHAO, opcoes), opcoes, CONTORNO_DO_CORPO);
  });
  for (const [x, z, tamanho] of lugares.respiradores) {
    [[0, 0, 0.42], [0.26, 0.1, 0.3], [-0.2, 0.2, 0.34], [0.06, -0.26, 0.26]].forEach(([deX, deZ, altura], i) => adicionarPecaComContorno(chao, 'mangue-respirador-' + i, () => criarTuboPorCaminho([[0, -0.05, 0, 0.07], [0.02, altura * 0.6, 0, 0.055], [0.04, altura, 0, 0.015]], { lados: 5 }), casca, opcoes, CONTORNO_DOS_DETALHES, x + deX * tamanho, 0, z + deZ * tamanho));
  }
  // Uma moitinha de folhas no pé de cada árvore
  for (const [x, z, giro] of lugares.arvores) {
    for (let i = 0; i < 4; i++) {
      const folha = new THREE.Group();
      folha.position.set(x + Math.sin(giro + i * 1.6) * 0.5, 0, z + Math.cos(giro + i * 1.6) * 0.5);
      folha.rotation.y = giro + i * 1.6;
      adicionarFolhaComContorno(folha, 'mangue-folhaDoChao', [[-0.09, 0, 0], [-0.14, 0.3, 0.12], [0, 0.62, 0.34], [0.14, 0.3, 0.12], [0.09, 0, 0]], obterMaterial(COR_DA_FOLHAGEM, opcoes), opcoes, 1.12, [0, 0, -0.012]);
      chao.add(folha);
    }
  }
  return juntarPecasParadas(chao);
}
