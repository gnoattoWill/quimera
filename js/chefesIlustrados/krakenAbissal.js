// A cabeça do Kraken gigante (versão 1.2.8, pedido do dono) e as poses dela. A luta fica em ../kraken.js; os tentáculos são
// outro modelo (../tentaculosDoKraken.js) e nunca ficam presos nela.
// Ela fica no mar, atrás do navio, e sai da água aos poucos: a altura é partes.subida (metros), que a luta muda devagar.
import { criarChefeAbissal, maior, tremer } from './chefeAbissal.js';

// ===== Valores para ajustar testando =====
export const SUBIDA_POR_FASE = [-6.6, -3.4, 0.4]; // metros: só os olhos, meia cara e a cabeça inteira
const FUNDURA = 17; // metros que ela desce para sumir
export const DO_ROSTO_AO_MEIO = 4; // metros: a luta conta o lugar do rosto, e o modelo fica atrás dele
export const ALTURA_DOS_OLHOS = 8.35; // metros acima da subida
const DEBRUCADA = 0.16; // radianos, no Vagalhão
// ========================================

// recuo: joga a cabeça para trás (o aviso); olhar: os olhos acendem e crescem; debrucada: cai para a frente; fundo: 1 =
// escondida no mar; transformacao e racha: a cara da 2ª e da 3ª fase; mais as da base (chefes.js)
export const POSE_ZERADA_DO_KRAKEN = {
  fundo: 0, recuo: 0, olhar: 0, debrucada: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0, transformacao: 0, racha: 0,
};

export function criarKrakenAbissal(opcoes = {}) {
  const chefe = criarChefeAbissal('kraken', 1, opcoes);
  chefe.partes.subida = SUBIDA_POR_FASE[2];
  return chefe;
}

export function posarKraken(partes, pose, tempo = 0) {
  const { bicho, corpo } = partes;
  const risada = Math.sin(tempo * 26) * pose.riso;
  partes.posarBicho({
    tempoVivo: tempo, aviso: maior(pose.recuo), soprando: maior(pose.olhar, pose.furia, pose.debrucada), bafo: maior(pose.debrucada),
    furia: pose.transformacao, racha: pose.racha,
  });
  bicho.position.set(0, partes.subida - FUNDURA * pose.fundo + risada * 0.12, -DO_ROSTO_AO_MEIO);
  corpo.rotation.x += DEBRUCADA * pose.debrucada - 0.12 * pose.furia + tremer(tempo, pose, 0.012);
  corpo.rotation.y += Math.sin(tempo * 9) * 0.14 * pose.tonta;
  corpo.rotation.z += Math.sin(tempo * 2.6) * 0.06 * pose.provocacao + Math.sin(tempo * 7) * 0.1 * pose.tonta;
}
