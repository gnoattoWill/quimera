// Entrada por toque:
// - um dedo: joystick flutuante, que aparece onde o dedo encosta;
// - dois dedos: pinça para zoom da câmera, mas só se os dedos se moverem.
//   Dois dedos que encostam e saem sem se mover ficam livres para o
//   "toque com dois dedos" do modo de ataque (etapa 3).

const RAIO_MAXIMO_DO_JOYSTICK = 60; // em pixels: até onde o pino pode ir
const ZONA_MORTA = 0.15; // movimentos menores que isso são ignorados (evita tremidas)

// Quanto a distância entre os dedos precisa mudar (em pixels) para virar pinça.
// Abaixo disso, é só o tremor natural de um toque com dois dedos.
const MUDANCA_MINIMA_PARA_PINCA = 15;

// Estado lido pelo resto do jogo a cada quadro.
// direcaoX: -1 (esquerda) a 1 (direita). direcaoY: -1 (para cima na tela) a 1 (para baixo).
export const joystick = {
  estaAtivo: false,
  direcaoX: 0,
  direcaoY: 0,
};

// Estado do gesto de dois dedos, para a etapa 3 saber se foi toque ou pinça
export const gestoDeDoisDedos = {
  estaAcontecendo: false,
  virouPinca: false,
};

// Dedos encostados agora: id do toque -> posição { x, y }
const dedosNaTela = new Map();

let idDoDedoDoJoystick = null;
let origemX = 0;
let origemY = 0;

// Depois de um gesto de dois dedos, o joystick só volta quando todos os dedos saírem.
// Assim, o dedo que sobra da pinça não faz o personagem andar sem querer.
let joystickBloqueadoAteSoltarTudo = false;

let distanciaInicialDosDedos = 0;
let distanciaAnteriorDosDedos = 0;

let elementoDaBase;
let elementoDoPino;
let avisarPinca = () => {};

// aoFazerPinca(fator): chamada a cada movimento da pinça.
// fator < 1 = dedos se afastaram; fator > 1 = dedos se aproximaram.
export function iniciarEntrada(elementoDeToque, { aoFazerPinca } = {}) {
  elementoDaBase = document.getElementById('baseDoJoystick');
  elementoDoPino = document.getElementById('pinoDoJoystick');
  if (aoFazerPinca) avisarPinca = aoFazerPinca;

  elementoDeToque.addEventListener('pointerdown', comecarToque);
  elementoDeToque.addEventListener('pointermove', moverToque);
  elementoDeToque.addEventListener('pointerup', terminarToque);
  elementoDeToque.addEventListener('pointercancel', terminarToque);
}

function comecarToque(evento) {
  evento.target.setPointerCapture(evento.pointerId);
  dedosNaTela.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });

  if (dedosNaTela.size === 1 && !joystickBloqueadoAteSoltarTudo) {
    ligarJoystick(evento);
  } else if (dedosNaTela.size === 2) {
    comecarGestoDeDoisDedos();
  }
  // Com 3 dedos ou mais, os extras são ignorados
}

function moverToque(evento) {
  const dedo = dedosNaTela.get(evento.pointerId);
  if (!dedo) return;
  dedo.x = evento.clientX;
  dedo.y = evento.clientY;

  if (gestoDeDoisDedos.estaAcontecendo) {
    atualizarPinca();
  } else if (evento.pointerId === idDoDedoDoJoystick) {
    moverJoystick(evento);
  }
}

function terminarToque(evento) {
  if (!dedosNaTela.has(evento.pointerId)) return;
  dedosNaTela.delete(evento.pointerId);

  if (evento.pointerId === idDoDedoDoJoystick) desligarJoystick();

  // Saiu um dos dois dedos: o gesto de dois dedos acabou
  if (gestoDeDoisDedos.estaAcontecendo && dedosNaTela.size < 2) {
    gestoDeDoisDedos.estaAcontecendo = false;
  }

  if (dedosNaTela.size === 0) {
    joystickBloqueadoAteSoltarTudo = false;
    gestoDeDoisDedos.virouPinca = false;
  }
}

// ---------- Dois dedos (pinça) ----------

function comecarGestoDeDoisDedos() {
  // O segundo dedo encostou: o joystick para, para o personagem não andar durante a pinça
  desligarJoystick();
  joystickBloqueadoAteSoltarTudo = true;

  gestoDeDoisDedos.estaAcontecendo = true;
  gestoDeDoisDedos.virouPinca = false;
  distanciaInicialDosDedos = medirDistanciaEntreOsDedos();
  distanciaAnteriorDosDedos = distanciaInicialDosDedos;
}

function atualizarPinca() {
  const distanciaAtual = medirDistanciaEntreOsDedos();

  // Só vira pinça quando os dedos realmente se mexem
  if (!gestoDeDoisDedos.virouPinca) {
    if (Math.abs(distanciaAtual - distanciaInicialDosDedos) < MUDANCA_MINIMA_PARA_PINCA) return;
    gestoDeDoisDedos.virouPinca = true;
    distanciaAnteriorDosDedos = distanciaAtual; // começa a contar daqui, sem salto
    return;
  }

  if (distanciaAtual > 0 && distanciaAnteriorDosDedos > 0) {
    // Dedos se afastando: distância cresce, fator fica menor que 1, câmera aproxima
    avisarPinca(distanciaAnteriorDosDedos / distanciaAtual);
  }
  distanciaAnteriorDosDedos = distanciaAtual;
}

function medirDistanciaEntreOsDedos() {
  const iterador = dedosNaTela.values();
  const primeiroDedo = iterador.next().value;
  const segundoDedo = iterador.next().value;
  return Math.hypot(segundoDedo.x - primeiroDedo.x, segundoDedo.y - primeiroDedo.y);
}

// ---------- Um dedo (joystick) ----------

function ligarJoystick(evento) {
  idDoDedoDoJoystick = evento.pointerId;
  origemX = evento.clientX;
  origemY = evento.clientY;

  joystick.estaAtivo = true;
  elementoDaBase.style.left = origemX + 'px';
  elementoDaBase.style.top = origemY + 'px';
  elementoDaBase.style.display = 'block';
  posicionarPino(0, 0);
}

function moverJoystick(evento) {
  let deslocamentoX = evento.clientX - origemX;
  let deslocamentoY = evento.clientY - origemY;
  const distancia = Math.hypot(deslocamentoX, deslocamentoY);

  // Prende o pino dentro do círculo da base
  if (distancia > RAIO_MAXIMO_DO_JOYSTICK) {
    deslocamentoX = (deslocamentoX / distancia) * RAIO_MAXIMO_DO_JOYSTICK;
    deslocamentoY = (deslocamentoY / distancia) * RAIO_MAXIMO_DO_JOYSTICK;
  }
  posicionarPino(deslocamentoX, deslocamentoY);

  const intensidade = Math.min(distancia / RAIO_MAXIMO_DO_JOYSTICK, 1);
  if (intensidade < ZONA_MORTA) {
    joystick.direcaoX = 0;
    joystick.direcaoY = 0;
  } else {
    joystick.direcaoX = deslocamentoX / RAIO_MAXIMO_DO_JOYSTICK;
    joystick.direcaoY = deslocamentoY / RAIO_MAXIMO_DO_JOYSTICK;
  }
}

function desligarJoystick() {
  idDoDedoDoJoystick = null;
  joystick.estaAtivo = false;
  joystick.direcaoX = 0;
  joystick.direcaoY = 0;
  elementoDaBase.style.display = 'none';
}

function posicionarPino(deslocamentoX, deslocamentoY) {
  elementoDoPino.style.transform =
    'translate(calc(-50% + ' + deslocamentoX + 'px), calc(-50% + ' + deslocamentoY + 'px))';
}
