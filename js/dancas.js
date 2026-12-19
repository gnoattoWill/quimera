// Danças do macaquinho na tela de início (versão 1.0.4, decisão do dono; GDD 3).
// Eram 3 danças; a do robô saiu na versão 1.0.12 (pedido do dono). Cada vez que o jogo mostra a tela de início, ele dança a PRÓXIMA da roda
// (1 → 2 → 1...), então nunca repete a mesma duas vezes seguidas. A primeira de cada vez que
// o jogo abre é sorteada.
// As poses vêm por cima da animação de parado (animarPersonagem, chamada por moverJogador): a
// tela chama dancar() logo depois de moverJogador, a cada quadro.
// O personagem olha para +z: ombro com rotation.z negativo levanta o braço DIREITO pelo lado
// (positivo, o esquerdo); perna com rotation.x negativo vai para a frente; joelho positivo dobra.
import { COMPRIMENTO_DA_COXA, COMPRIMENTO_DA_CANELA } from './personagem.js';

// ===== Valores para ajustar testando =====
const DURACAO_DA_BATIDA = 0.5; // segundos por batida (120 por minuto)
const ALTURA_DO_PULINHO = 0.22; // metros (dança dos pulinhos)
// ========================================

export const NOMES_DAS_DANCAS = ['Requebra com os braços para cima', 'Pulinhos com giro'];

let indiceDaDanca = Math.floor(Math.random() * NOMES_DAS_DANCAS.length);
let tempoDancando = 0;

// Troca para a próxima dança da roda (chamado sempre que a tela de início aparece)
export function comecarProximaDanca() {
  indiceDaDanca = (indiceDaDanca + 1) % NOMES_DAS_DANCAS.length;
  tempoDancando = 0;
  return indiceDaDanca;
}

// Qual dança está tocando (para testes)
export function lerDancaAtual() {
  return indiceDaDanca;
}

// A cada quadro da tela de início, depois de moverJogador
export function dancar(jogador, segundos) {
  const partes = jogador.juntas;
  if (!partes) return;
  tempoDancando += segundos;
  const batidas = tempoDancando / DURACAO_DA_BATIDA; // quantas batidas já passaram
  const fase = batidas * Math.PI; // meia volta do seno por batida
  if (indiceDaDanca === 0) dancarRequebrando(partes, fase);
  else dancarPulinhosComGiro(jogador, partes, batidas);
}

// Fim da dança (a fase começou): o corpo volta a olhar para onde o jogo manda. As juntas voltam
// sozinhas no próximo quadro (animarPersonagem refaz a pose toda).
export function pararDeDancar(jogador) {
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  if (jogador.juntas) jogador.juntas.quadril.position.x = 0;
}

// 1) Requebra: o quadril vai de um lado para o outro, os dois braços lá em cima acenando,
// joelhos marcando a batida e a cabeça balançando junto
function dancarRequebrando(partes, fase) {
  const lado = Math.sin(fase);
  const batida = Math.abs(Math.sin(fase));
  partes.quadril.position.x = lado * 0.06;
  partes.quadril.rotation.z = lado * 0.14;
  partes.tronco.rotation.z = -lado * 0.2;
  partes.cabeca.rotation.z = lado * 0.22;
  partes.cabeca.rotation.x = -0.1 * batida;
  partes.ombroDireito.rotation.set(0, 0, -2.6 + Math.sin(fase * 2) * 0.3);
  partes.ombroEsquerdo.rotation.set(0, 0, 2.6 + Math.sin(fase * 2 + Math.PI) * 0.3);
  partes.cotoveloDireito.rotation.set(-0.5 - Math.sin(fase * 2) * 0.4, 0, 0);
  partes.cotoveloEsquerdo.rotation.set(-0.5 + Math.sin(fase * 2) * 0.4, 0, 0);
  dobrarPernas(partes, 0.15 + 0.2 * batida);
  balancarRabo(partes, fase, 0.4);
}

// 2) Pulinhos: três pulinhos no lugar e um pulo maior dando uma volta inteira no ar, com os
// braços em V
function dancarPulinhosComGiro(jogador, partes, batidas) {
  const batidaDoCompasso = batidas % 4; // 0 a 4
  const fracaoDaBatida = batidaDoCompasso % 1;
  const ehOGiro = batidaDoCompasso >= 3;
  const alturaDoPulo = Math.sin(fracaoDaBatida * Math.PI) * ALTURA_DO_PULINHO * (ehOGiro ? 1.6 : 1);
  const noChao = 1 - Math.sin(fracaoDaBatida * Math.PI); // 1 no chão, 0 no alto
  partes.quadril.position.y += alturaDoPulo;
  // Encolhe as pernas no ar; agacha um pouco ao pousar
  dobrarPernas(partes, 0.12 + 0.35 * noChao * noChao + 0.25 * (1 - noChao));
  // Braços em V lá em cima no ar, descem na batida
  const abertura = 1.6 + 0.9 * (1 - noChao);
  partes.ombroDireito.rotation.set(0, 0, -abertura);
  partes.ombroEsquerdo.rotation.set(0, 0, abertura);
  partes.cotoveloDireito.rotation.set(-0.2, 0, 0);
  partes.cotoveloEsquerdo.rotation.set(-0.2, 0, 0);
  partes.cabeca.rotation.x = -0.2 * (1 - noChao);
  const giro = ehOGiro ? suavizar(fracaoDaBatida) * Math.PI * 2 : 0;
  jogador.modelo.rotation.y = jogador.anguloDoCorpo + giro;
  balancarRabo(partes, batidas * Math.PI, 0.5);
}

// ---------- Ajudantes ----------

// Agacha as duas pernas (quanto: 0 a ~0,6) e desce o quadril o tanto que elas encurtam
function dobrarPernas(partes, quanto) {
  const dobraDaCoxa = quanto;
  const dobraDoJoelho = quanto * 2;
  for (const [perna, joelho, tornozelo] of [
    [partes.pernaDireita, partes.joelhoDireito, partes.tornozeloDireito],
    [partes.pernaEsquerda, partes.joelhoEsquerdo, partes.tornozeloEsquerdo],
  ]) {
    perna.rotation.x = -dobraDaCoxa;
    joelho.rotation.x = dobraDoJoelho;
    tornozelo.rotation.x = -(dobraDoJoelho - dobraDaCoxa);
  }
  const alturaDasPernas = COMPRIMENTO_DA_COXA * Math.cos(dobraDaCoxa) + COMPRIMENTO_DA_CANELA * Math.cos(dobraDoJoelho - dobraDaCoxa);
  partes.quadril.position.y -= COMPRIMENTO_DA_COXA + COMPRIMENTO_DA_CANELA - alturaDasPernas;
}

// O rabo abana no ritmo
function balancarRabo(partes, fase, forca) {
  if (!partes.rabo) return;
  for (let i = 0; i < partes.rabo.length; i++) {
    partes.rabo[i].rotation.z = Math.sin(fase - i * 0.6) * forca;
  }
}

function suavizar(fracao) {
  return fracao * fracao * (3 - 2 * fracao);
}
