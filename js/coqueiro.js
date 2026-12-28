// O coqueiro (versão 1.2.3, pedido do dono: "refaça o coqueiro para combinar mais com o estilo atual do jogo").
// Mesmo kit dos mobs (bichoPintado.js): pele pintada por código, sombra de 2 tons e contorno preto. Tronco torto de pé gordo,
// com os anéis pintados; folhas dobradas no meio, com as beiras cortadas em dedos; três cocos com carinha.
// Forma, pintura e materiais são um só para todos os coqueiros. Cada um custa 3 desenhos (eram 22).
import { criarObjetoPintado, V, VOLTA, limitar, misturar, suave, morro, mudar, vezes, mancha, nuvem, tubo } from './bichoPintado.js';

// ===== Valores para ajustar testando =====
export const ALTURA_DO_COQUEIRO = 4.4; // metros
const TOPO = [0.5, ALTURA_DO_COQUEIRO, 0]; // onde nascem as folhas
const ANEIS_DO_TRONCO = 9;
const DEDOS_DA_FOLHA = 9; // de cada lado
// [giro em volta, quanto levanta (radianos), tamanho]: as de baixo caem, as de cima são curtas e em pé
const FOLHAS = [[0.1, -0.12, 1], [1.2, 0.04, 0.94], [2.2, -0.16, 1.02], [3.3, 0, 0.96], [4.3, -0.1, 1], [5.4, 0.06, 0.92], [0.7, 0.5, 0.72], [2.8, 0.44, 0.76], [4.9, 0.52, 0.7]];
// ========================================
const CASCA = [198, 142, 84], CASCA_ESCURA = [132, 82, 50], CASCA_CLARA = [238, 194, 130];
const FOLHA = [70, 188, 70], FOLHA_ESCURA = [28, 122, 66], FOLHA_CLARA = [178, 232, 84], NERVURA = [226, 240, 140];
const COCO = [132, 80, 44], COCO_ESCURO = [70, 38, 26], PRETO = [16, 10, 18];

// A folha de 1 vez o tamanho: sai para +x, sobe um pouco e cai. u: de uma beira à outra; v: do pé à ponta
const lerFolha = (tamanho) => (u, v) => {
  const lado = u * 2 - 1, meiaLargura = 0.46 * Math.sin(Math.PI * (0.1 + 0.88 * v ** 0.85)) ** 0.75;
  return V(2.2 * v, 0.95 * v - 1.95 * v * v - Math.abs(lado) * meiaLargura * 0.55, lado * meiaLargura).multiplyScalar(tamanho);
};

function pintarFolha(t) {
  const { u, v, p, c } = t, doMeio = Math.abs(u * 2 - 1);
  // Os dedos apontam para a ponta: o corte anda para a frente na beira
  const dedo = (v * 1.12 - doMeio * 0.12) * DEDOS_DA_FOLHA, noDedo = Math.abs(dedo - Math.floor(dedo) - 0.5) * 2; // 0 no meio, 1 no corte
  const ateABeira = Math.min(1 - noDedo ** 3 * 0.62, 1 - suave(0.9, 1, v) * 0.6) - doMeio;
  c.splice(0, 3, ...FOLHA);
  mudar(c, FOLHA_ESCURA, suave(0.45, 0.95, noDedo) * suave(0.1, 0.4, doMeio) * 0.6 + suave(0.25, 0, v) * 0.55);
  mudar(c, FOLHA_CLARA, suave(0.35, 1, v) * 0.45 + suave(0.5, 0, noDedo) * suave(0.35, 0.8, doMeio) * 0.4);
  mudar(c, FOLHA_ESCURA, mancha(nuvem(p, 3), 0.62, 0.3) * 0.25);
  mudar(c, NERVURA, suave(0.1, 0.05, doMeio) * suave(1, 0.8, v));
  mudar(c, PRETO, suave(0.1, 0.06, ateABeira));
  t.alfa = ateABeira > 0 ? 1 : 0;
}

function pintarTronco(t) {
  const { u, v, p, c } = t, anel = v * ANEIS_DO_TRONCO, noAnel = anel - Math.floor(anel) + 0.05 * Math.sin(u * VOLTA * 3); // 0 no pé do gomo, 1 no alto
  c.splice(0, 3, ...CASCA);
  mudar(c, CASCA_ESCURA, suave(0.45, 0.02, noAnel) * 0.6);
  mudar(c, CASCA_CLARA, morro(noAnel, 0.84, 0.1) * 0.85);
  mudar(c, CASCA_ESCURA, mancha(nuvem([p[0] * 3, p[1] * 0.6, p[2] * 3], 3), 0.6, 0.25) * 0.35);
  mudar(c, [82, 44, 40], Math.max(suave(0.07, 0.02, noAnel), suave(0.95, 1, noAnel)) * 0.9);
  vezes(c, misturar(0.82, 1, suave(0, 0.15, v)));
}

function pintarCoco(t) {
  const { u, v, p, c } = t;
  c.splice(0, 3, ...COCO);
  mudar(c, COCO_ESCURO, mancha(nuvem(p, 14), 0.56, 0.2) * 0.5);
  mudar(c, [206, 146, 88], morro(v, 0.68, 0.1) * morro(u, 0.62, 0.09) * 0.8); // brilho
  for (const [aqui, alto, raio] of [[0.44, 0.52, 0.045], [0.56, 0.52, 0.045], [0.5, 0.36, 0.055]]) mudar(c, PRETO, suave(raio, raio * 0.7, Math.hypot(u - aqui, (v - alto) * 0.5)));
}

function montar(objeto) {
  const raiz = objeto.junta(null, 0, 0, 0);
  // Cada gomo abre no alto; o pé é gordo
  const caminho = Array.from({ length: ANEIS_DO_TRONCO * 2 + 1 }, (_, i) => {
    const subida = i / (ANEIS_DO_TRONCO * 2), raio = misturar(0.27, 0.16, subida) + 0.13 * limitar(1 - subida * 6) ** 2 + (i % 2 ? 0 : 0.022);
    return [TOPO[0] * subida ** 2 - 0.14 * Math.sin(subida * Math.PI), subida * ALTURA_DO_COQUEIRO, 0.06 * Math.sin(subida * 5), raio];
  });
  objeto.peca('tronco', [0, 0, 176, 512], { f: tubo(caminho, [0, 0, 1]), colunas: 7, linhas: 14, traco: 1.25, onde: [{ junta: raiz }], pintar: pintarTronco });
  FOLHAS.forEach(([giro, levanta, tamanho], i) => {
    const junta = objeto.junta(raiz, TOPO[0], TOPO[1] - 0.04, TOPO[2], giro);
    junta.rotation.z = levanta;
    objeto.peca('folha' + i, [176, 0, 240, 512], { f: lerFolha(tamanho), colunas: 2, linhas: [0, 0.18, 0.38, 0.58, 0.78, 1], tipo: 'folha', onde: [{ junta }], pintar: i ? null : pintarFolha });
  });
  const bola = tubo([[0, -0.19, 0, 0], [0, -0.15, 0, 0.13], [0, -0.02, 0, 0.19], [0, 0.11, 0, 0.14], [0, 0.17, 0, 0]], [0, 0, -1]);
  const cocos = [0.5, 2.6, 4.6].map((giro) => ({ junta: objeto.junta(raiz, TOPO[0] + Math.sin(giro) * 0.24, TOPO[1] - 0.26, TOPO[2] + Math.cos(giro) * 0.24, giro) }));
  objeto.peca('coco', [416, 0, 96, 96], { f: bola, colunas: 7, linhas: 4, traco: 1.25, onde: cocos, pintar: pintarCoco });
}

// opcoes: { usarCurvatura, materialUnico }. O pé fica em y = 0
export const criarCoqueiro = (opcoes = {}) => criarObjetoPintado('coqueiro', montar, opcoes);
