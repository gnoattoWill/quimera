// Apresentação do inimigo novo (versão 1.0.18, pedido do dono: "vá introduzindo os inimigos por
// onda em uma cutscene pequena"; decisão: um tipo novo por onda). Na onda em que um tipo aparece
// pela primeira vez, assim que o primeiro bicho desse tipo cai do pulo do mar o jogo CONGELA
// (como na comemoração da captura): a câmera vai até ele, o nome aparece grande na tela, o bicho
// vira para a câmera dando pulinhos, e a câmera volta para o jogador.
// Quem chama (telaDeMissao.js) para de atualizar o resto do jogo enquanto estaApresentando().
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const DURACAO_DA_APRESENTACAO = 2.2; // segundos
const FIM_DA_ENTRADA = 0.45; // segundos até a câmera chegar no bicho
const COMECO_DA_SAIDA = 1.75; // segundos: a câmera começa a voltar
const ALTURA_DOS_PULINHOS = 0.25; // metros
const PULINHOS_POR_SEGUNDO = 2.5;
// ========================================

export function criarApresentacao() {
  return { tempo: -1, mob: null, anguloOriginal: 0, alturaOriginal: 0 };
}

export function comecarApresentacao(apresentacao, mob) {
  apresentacao.tempo = 0;
  apresentacao.mob = mob;
  apresentacao.anguloOriginal = mob.modelo.rotation.y;
  apresentacao.alturaOriginal = mob.modelo.position.y;
}

export function estaApresentando(apresentacao) {
  return apresentacao.tempo >= 0;
}

// Termina (no fim do tempo, ou cortada pelo fim da partida): o bicho volta como estava
export function pararApresentacao(apresentacao) {
  if (apresentacao.tempo < 0) return;
  const mob = apresentacao.mob;
  apresentacao.tempo = -1;
  apresentacao.mob = null;
  if (!mob) return;
  mob.modelo.rotation.y = apresentacao.anguloOriginal;
  mob.modelo.position.y = apresentacao.alturaOriginal;
}

// 0 = câmera no jogador, 1 = câmera no bicho (sobe e desce suave)
export function medirFocoNoMob(apresentacao) {
  const entrada = suavizar(apresentacao.tempo / FIM_DA_ENTRADA);
  const saida = suavizar((apresentacao.tempo - COMECO_DA_SAIDA) / (DURACAO_DA_APRESENTACAO - COMECO_DA_SAIDA));
  return entrada * (1 - saida);
}

function suavizar(valor) {
  const limitado = THREE.MathUtils.clamp(valor, 0, 1);
  return limitado * limitado * (3 - 2 * limitado);
}

// A cada quadro da apresentação: o bicho vira para a câmera (ela fica em +z) e dá pulinhos.
// Devolve true quando acabou.
export function atualizarApresentacao(apresentacao, segundos) {
  apresentacao.tempo += segundos;
  if (apresentacao.tempo >= DURACAO_DA_APRESENTACAO) {
    pararApresentacao(apresentacao);
    return true;
  }
  const mob = apresentacao.mob;
  const foco = medirFocoNoMob(apresentacao);
  const diferenca = Math.atan2(Math.sin(-apresentacao.anguloOriginal), Math.cos(-apresentacao.anguloOriginal));
  mob.modelo.rotation.y = apresentacao.anguloOriginal + diferenca * foco;
  const pulinho = Math.abs(Math.sin(apresentacao.tempo * Math.PI * PULINHOS_POR_SEGUNDO));
  mob.modelo.position.y = apresentacao.alturaOriginal + pulinho * ALTURA_DOS_PULINHOS * foco;
  return false;
}
