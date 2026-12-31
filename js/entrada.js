// Entrada por toque: reconhece os gestos do GDD 5.3 e avisa o resto do jogo.
//
// Na luta (telas com joystick), cada dedo faz o seu gesto sozinho, até 2 ao mesmo tempo (versão
// 1.1.3, pedido do dono: um dedo anda e o outro bate). Tanto faz o lado e qual encostou antes:
// - Arrastar: o primeiro dedo que se arrasta vira o joystick flutuante. Só um dedo é o joystick.
// - Toque: sai quase sem mover.
// - Deslizar: movimento rápido e curto, e o dedo sai logo.
// - Pinça: os DOIS dedos se movem em sentidos contrários, sem nenhum andando antes. Vira zoom.
// Nas telas sem joystick (hub, visualizador) só o primeiro dedo faz gestos, e o segundo vira pinça.
import { GIRO_DA_CAMERA } from './camera.js';

// ---------- Limites dos gestos (ajustáveis testando) ----------
const MOVIMENTO_MINIMO_PARA_ARRASTAR = 12; // px: abaixo disso, o dedo conta como parado
const TEMPO_MAXIMO_DO_DESLIZE = 300; // ms: deslize precisa terminar antes disso
const DISTANCIA_MINIMA_DO_DESLIZE = 40; // px: deslize precisa andar pelo menos isso
const MUDANCA_MINIMA_PARA_PINCA = 15; // px de mudança na distância entre os dedos
const TEMPO_ENTRE_OS_DEDOS_DA_PINCA = 200; // ms: na luta, os dois dedos da pinça encostam quase juntos
const SENTIDO_CONTRARIO = -0.5; // -1 = dedos em sentidos opostos; acima disso não é pinça
const MAXIMO_DE_DEDOS = 2;

// ---------- Joystick ----------
const RAIO_MAXIMO_DO_JOYSTICK = 60; // em pixels: até onde o pino pode ir
const ZONA_MORTA = 0.15; // movimentos menores que isso são ignorados (evita tremidas)

// Estado lido pelo resto do jogo a cada quadro.
// direcaoX e direcaoY: para onde andar no mapa (x e z), com tamanho de 0 a 1.
export const joystick = {
  estaAtivo: false,
  direcaoX: 0,
  direcaoY: 0,
};

// Estados possíveis de um dedo
const DEDO_INDEFINIDO = 'indefinido'; // acabou de encostar, ainda não se sabe o gesto
const DEDO_ARRASTANDO = 'arrastando';
const DEDO_CANCELADO = 'cancelado'; // virou pinça, ou a tela mudou: não faz mais nada até sair

// Funções chamadas quando um gesto é reconhecido. Começam vazias.
const acoes = {
  aoTocar: () => {}, // (x, y) em pixels da tela
  aoDeslizar: () => {}, // (direcaoX, direcaoY, nomeDaDirecao): direção com tamanho 1
  aoFazerPinca: () => {}, // (fator): < 1 dedos se afastaram, > 1 se aproximaram
  // Arrasto nas telas sem joystick (ex.: girar o personagem na criação):
  // (deslocamentoX, deslocamentoY) em pixels desde o último movimento
  aoArrastar: () => {},
  // O dedo que arrastava saiu da tela (só nas telas sem joystick). Vem ANTES do aoDeslizar,
  // quando o arrasto também foi rápido o bastante para ser um deslize.
  aoTerminarArrasto: () => {},
};

// Dedos encostados agora: id do toque -> dedo (criarDedo), na ordem em que encostaram
const dedosNaTela = new Map();
let dedoDoJoystick = null; // o dedo que está andando

// Gesto de dois dedos
let podeVirarPinca = false;
let virouPinca = false;
let distanciaInicialDosDedos = 0;
let distanciaAnteriorDosDedos = 0;

// Visual dos gestos (só nas telas com joystick), um para cada dedo: círculo no ponto A e seta de A
// até o dedo
const visuais = []; // { circulo, seta, dedo, temporizadores }
const DURACAO_DO_SUMICO = 200; // ms para o círculo e a seta sumirem depois que o dedo sai

// Telas de menu desligam o joystick: arrastar não mostra o círculo nem move nada
let joystickEstaHabilitado = true;

export function definirJoystickHabilitado(estaHabilitado) {
  joystickEstaHabilitado = estaHabilitado;
  if (!estaHabilitado) {
    desligarJoystick();
    visuais.forEach(esconderVisual);
  }
}

export function iniciarEntrada(elementoDeToque, acoesDoJogo = {}) {
  document.querySelectorAll('.visualDoGesto').forEach((elemento) => visuais.push({
    circulo: elemento.querySelector('.circuloDoToque'), seta: elemento.querySelector('.setaDoGesto'),
    dedo: null, temporizadorDaCor: null, temporizadorDeEsconder: null,
  }));
  Object.assign(acoes, acoesDoJogo);

  elementoDeToque.addEventListener('pointerdown', comecarToque);
  elementoDeToque.addEventListener('pointermove', moverToque);
  elementoDeToque.addEventListener('pointerup', terminarToque);
  elementoDeToque.addEventListener('pointercancel', cancelarToque);
}

// ---------- Eventos do navegador ----------

function criarDedo(evento) {
  return {
    estado: DEDO_INDEFINIDO,
    origemX: evento.clientX, origemY: evento.clientY,
    x: evento.clientX, y: evento.clientY,
    inicio: performance.now(),
    visual: null,
  };
}

function comecarToque(evento) {
  evento.target.setPointerCapture(evento.pointerId);
  // O navegador diz que é o único dedo na tela: esquece os que ficaram presos (saída perdida)
  if (evento.isPrimary && dedosNaTela.size > 0) soltarTodosOsDedos();
  if (dedosNaTela.size >= MAXIMO_DE_DEDOS) return; // os extras são ignorados

  const dedo = criarDedo(evento);
  dedosNaTela.set(evento.pointerId, dedo);
  if (dedosNaTela.size === 2) comecarSegundoDedo(dedo);
  mostrarCirculoDoToque(dedo);
}

function moverToque(evento) {
  const dedo = dedosNaTela.get(evento.pointerId);
  if (!dedo) return;
  const anteriorX = dedo.x;
  const anteriorY = dedo.y;
  dedo.x = evento.clientX;
  dedo.y = evento.clientY;

  if (podeVirarPinca) atualizarPinca();
  if (!virouPinca) moverDedo(dedo, dedo.x - anteriorX, dedo.y - anteriorY);
}

function terminarToque(evento) {
  const dedo = dedosNaTela.get(evento.pointerId);
  if (!dedo) return;
  dedo.x = evento.clientX;
  dedo.y = evento.clientY;
  dedosNaTela.delete(evento.pointerId);
  podeVirarPinca = false;
  virouPinca = false; // o dedo que sobrou da pinça está cancelado: não anda sem querer
  terminarDedo(dedo);
}

// O sistema interrompeu o toque (ex.: notificação): solta tudo sem disparar gesto
function cancelarToque(evento) {
  if (dedosNaTela.has(evento.pointerId)) soltarTodosOsDedos();
}

function soltarTodosOsDedos() {
  dedosNaTela.clear();
  podeVirarPinca = false;
  virouPinca = false;
  desligarJoystick();
  visuais.forEach(esconderVisual);
}

// ---------- Um dedo ----------

function moverDedo(dedo, passoX, passoY) {
  const deslocamentoX = dedo.x - dedo.origemX;
  const deslocamentoY = dedo.y - dedo.origemY;

  // O dedo saiu do lugar: agora é arrasto, não toque
  if (dedo.estado === DEDO_INDEFINIDO && Math.hypot(deslocamentoX, deslocamentoY) >= MOVIMENTO_MINIMO_PARA_ARRASTAR) {
    dedo.estado = DEDO_ARRASTANDO;
  }
  if (dedo.estado !== DEDO_ARRASTANDO) return;

  if (!joystickEstaHabilitado) {
    acoes.aoArrastar(passoX, passoY);
    return;
  }
  desenharSeta(dedo);
  if (!dedoDoJoystick) ligarJoystick(dedo); // ninguém andando: este dedo anda
  if (dedo === dedoDoJoystick) moverJoystick(deslocamentoX, deslocamentoY);
}

function terminarDedo(dedo) {
  const estadoFinal = dedo.estado;
  const haviaOutroAndando = dedoDoJoystick !== null && dedoDoJoystick !== dedo;
  if (dedo === dedoDoJoystick) desligarJoystick();
  sumirVisual(dedo.visual);

  if (estadoFinal === DEDO_CANCELADO) return;
  if (estadoFinal === DEDO_ARRASTANDO && !joystickEstaHabilitado) acoes.aoTerminarArrasto();

  const ehRapido = performance.now() - dedo.inicio <= TEMPO_MAXIMO_DO_DESLIZE;
  const deslocamentoX = dedo.x - dedo.origemX;
  const deslocamentoY = dedo.y - dedo.origemY;
  const distancia = Math.hypot(deslocamentoX, deslocamentoY);

  // Rápido e andou o bastante: deslize (mesmo que o joystick tenha aparecido por um instante)
  if (ehRapido && distancia >= DISTANCIA_MINIMA_DO_DESLIZE) {
    const direcaoX = deslocamentoX / distancia;
    const direcaoY = deslocamentoY / distancia;
    acoes.aoDeslizar(direcaoX, direcaoY, nomearDirecao(direcaoX, direcaoY));
    return;
  }

  // Saiu sem se mover (rápido ou depois de segurar parado): toque. Com o outro dedo andando, vale
  // também o que escorregou um pouco: batendo depressa o dedo quase nunca fica parado
  if (estadoFinal === DEDO_INDEFINIDO || (haviaOutroAndando && ehRapido)) {
    acoes.aoTocar(dedo.origemX, dedo.origemY);
  }
  // Se estava arrastando, o arrasto só termina: nada a avisar
}

// Direção principal do deslize, para quem só liga para esquerda/direita (trocar item)
function nomearDirecao(direcaoX, direcaoY) {
  if (Math.abs(direcaoX) >= Math.abs(direcaoY)) {
    return direcaoX > 0 ? 'direita' : 'esquerda';
  }
  return direcaoY > 0 ? 'baixo' : 'cima';
}

// ---------- Dois dedos ----------

function comecarSegundoDedo(segundoDedo) {
  const primeiroDedo = dedosNaTela.values().next().value;
  virouPinca = false;
  distanciaInicialDosDedos = medirDistanciaEntreOsDedos();
  if (joystickEstaHabilitado) {
    // Só pode ser pinça se os dois encostaram quase juntos e o primeiro não está andando
    podeVirarPinca = primeiroDedo.estado === DEDO_INDEFINIDO
      && segundoDedo.inicio - primeiroDedo.inicio <= TEMPO_ENTRE_OS_DEDOS_DA_PINCA;
    return;
  }
  // Sem joystick, dois dedos são sempre pinça: nada de toque nem arrasto
  podeVirarPinca = true;
  primeiroDedo.estado = DEDO_CANCELADO;
  segundoDedo.estado = DEDO_CANCELADO;
}

function atualizarPinca() {
  const distanciaAtual = medirDistanciaEntreOsDedos();

  // Só vira pinça quando os dedos realmente se mexem
  if (!virouPinca) {
    if (Math.abs(distanciaAtual - distanciaInicialDosDedos) < MUDANCA_MINIMA_PARA_PINCA) return;
    if (joystickEstaHabilitado && !estaoEmSentidosContrarios()) return;
    virouPinca = true;
    distanciaAnteriorDosDedos = distanciaAtual; // começa a contar daqui, sem salto
    for (const dedo of dedosNaTela.values()) {
      dedo.estado = DEDO_CANCELADO;
      esconderVisual(dedo.visual);
    }
    desligarJoystick();
    return;
  }

  if (distanciaAtual > 0 && distanciaAnteriorDosDedos > 0) {
    // Dedos se afastando: distância cresce, fator fica menor que 1, câmera aproxima
    acoes.aoFazerPinca(distanciaAnteriorDosDedos / distanciaAtual);
  }
  distanciaAnteriorDosDedos = distanciaAtual;
}

// Os dois dedos saíram do lugar, um para cada lado? (Um andando e o outro parado não é pinça)
function estaoEmSentidosContrarios() {
  const [primeiroDedo, segundoDedo] = dedosNaTela.values();
  const primeiroX = primeiroDedo.x - primeiroDedo.origemX;
  const primeiroY = primeiroDedo.y - primeiroDedo.origemY;
  const segundoX = segundoDedo.x - segundoDedo.origemX;
  const segundoY = segundoDedo.y - segundoDedo.origemY;
  const tamanhos = Math.hypot(primeiroX, primeiroY) * Math.hypot(segundoX, segundoY);
  return tamanhos > 0 && (primeiroX * segundoX + primeiroY * segundoY) / tamanhos <= SENTIDO_CONTRARIO;
}

function medirDistanciaEntreOsDedos() {
  const [primeiroDedo, segundoDedo] = dedosNaTela.values();
  return Math.hypot(segundoDedo.x - primeiroDedo.x, segundoDedo.y - primeiroDedo.y);
}

// ---------- Joystick (visual e valores) ----------

function ligarJoystick(dedo) {
  dedoDoJoystick = dedo;
  joystick.estaAtivo = true;
}

function moverJoystick(deslocamentoX, deslocamentoY) {
  const distancia = Math.hypot(deslocamentoX, deslocamentoY);

  // Prende o pino dentro do círculo da base
  if (distancia > RAIO_MAXIMO_DO_JOYSTICK) {
    deslocamentoX = (deslocamentoX / distancia) * RAIO_MAXIMO_DO_JOYSTICK;
    deslocamentoY = (deslocamentoY / distancia) * RAIO_MAXIMO_DO_JOYSTICK;
  }
  const intensidade = Math.min(distancia / RAIO_MAXIMO_DO_JOYSTICK, 1);
  if (intensidade < ZONA_MORTA) {
    joystick.direcaoX = 0;
    joystick.direcaoY = 0;
  } else {
    // Da tela para o mapa, que aparece na diagonal (versão 1.3.3): para cima na tela é para o fundo da vista
    const naTelaX = deslocamentoX / RAIO_MAXIMO_DO_JOYSTICK;
    const naTelaY = deslocamentoY / RAIO_MAXIMO_DO_JOYSTICK;
    joystick.direcaoX = naTelaX * Math.cos(GIRO_DA_CAMERA) + naTelaY * Math.sin(GIRO_DA_CAMERA);
    joystick.direcaoY = naTelaY * Math.cos(GIRO_DA_CAMERA) - naTelaX * Math.sin(GIRO_DA_CAMERA);
  }
}

function desligarJoystick() {
  dedoDoJoystick = null;
  joystick.estaAtivo = false;
  joystick.direcaoX = 0;
  joystick.direcaoY = 0;
}

// ---------- Visual dos gestos (decisão do dono) ----------
// Toque: círculo pequeno no ponto A.
// Arrastando: seta de neon de A até o dedo (B). Amarela = joystick; vermelha = se o dedo sair
// agora, vira deslize (rápido e comprido o bastante). Só nas telas com joystick (missões).

function mostrarCirculoDoToque(dedo) {
  if (!joystickEstaHabilitado) return;
  // O visual que nenhum dedo da tela está usando
  const visual = visuais.find((candidato) => ![...dedosNaTela.values()].includes(candidato.dedo));
  if (!visual) return;
  esconderVisual(visual);
  visual.dedo = dedo;
  dedo.visual = visual;
  visual.circulo.classList.remove('sumindo');
  visual.circulo.style.left = dedo.origemX + 'px';
  visual.circulo.style.top = dedo.origemY + 'px';
  visual.circulo.style.display = 'block';
  // Parado no meio do arrasto, o tempo do deslize passa: a seta volta a ficar fraca sozinha
  visual.temporizadorDaCor = setTimeout(() => atualizarCorDaSeta(dedo), TEMPO_MAXIMO_DO_DESLIZE + 10);
}

function desenharSeta(dedo) {
  if (!dedo.visual) return;
  const { seta } = dedo.visual;
  const deslocamentoX = dedo.x - dedo.origemX;
  const deslocamentoY = dedo.y - dedo.origemY;
  seta.style.display = 'block';
  seta.classList.remove('sumindo');
  seta.style.left = dedo.origemX + 'px';
  seta.style.top = dedo.origemY + 'px';
  // A ponta tem 24 px: a linha para antes, para a ponta encostar no dedo
  seta.style.width = Math.max(0, Math.hypot(deslocamentoX, deslocamentoY) - 24) + 'px';
  seta.style.transform = 'rotate(' + Math.atan2(deslocamentoY, deslocamentoX) + 'rad)';
  atualizarCorDaSeta(dedo);
}

// Mais forte se, soltando agora, o gesto vira deslize
function atualizarCorDaSeta(dedo) {
  const viraDeslize = dedo.estado === DEDO_ARRASTANDO && performance.now() - dedo.inicio <= TEMPO_MAXIMO_DO_DESLIZE
    && Math.hypot(dedo.x - dedo.origemX, dedo.y - dedo.origemY) >= DISTANCIA_MINIMA_DO_DESLIZE;
  dedo.visual.seta.classList.toggle('deslize', viraDeslize);
}

// O dedo saiu: o círculo e a seta somem devagar (a seta forte mostra o deslize que saiu)
function sumirVisual(visual) {
  if (!visual) return;
  clearTimeout(visual.temporizadorDaCor);
  visual.circulo.classList.add('sumindo');
  visual.seta.classList.add('sumindo');
  visual.temporizadorDeEsconder = setTimeout(esconderVisual, DURACAO_DO_SUMICO, visual);
}

// Esconde na hora (pinça, toque cancelado, tela sem joystick)
function esconderVisual(visual) {
  if (!visual) return;
  clearTimeout(visual.temporizadorDaCor);
  clearTimeout(visual.temporizadorDeEsconder);
  visual.circulo.style.display = 'none';
  visual.seta.style.display = 'none';
}
