// Joystick flutuante: aparece onde o dedo encosta, em qualquer parte da tela.
// Por enquanto todo toque vira joystick; a separação de gestos vem na etapa 3.

const RAIO_MAXIMO_DO_JOYSTICK = 60; // em pixels: até onde o pino pode ir
const ZONA_MORTA = 0.15; // movimentos menores que isso são ignorados (evita tremidas)

// Estado lido pelo resto do jogo a cada quadro.
// direcaoX: -1 (esquerda) a 1 (direita). direcaoY: -1 (para cima na tela) a 1 (para baixo).
export const joystick = {
  estaAtivo: false,
  direcaoX: 0,
  direcaoY: 0,
};

let idDoDedoDoJoystick = null;
let origemX = 0;
let origemY = 0;

let elementoDaBase;
let elementoDoPino;

export function iniciarEntrada(elementoDeToque) {
  elementoDaBase = document.getElementById('baseDoJoystick');
  elementoDoPino = document.getElementById('pinoDoJoystick');

  elementoDeToque.addEventListener('pointerdown', comecarToque);
  elementoDeToque.addEventListener('pointermove', moverToque);
  elementoDeToque.addEventListener('pointerup', terminarToque);
  elementoDeToque.addEventListener('pointercancel', terminarToque);
}

function comecarToque(evento) {
  // Só um dedo controla o joystick; os outros são ignorados por enquanto
  if (idDoDedoDoJoystick !== null) return;

  idDoDedoDoJoystick = evento.pointerId;
  evento.target.setPointerCapture(evento.pointerId);
  origemX = evento.clientX;
  origemY = evento.clientY;

  joystick.estaAtivo = true;
  elementoDaBase.style.left = origemX + 'px';
  elementoDaBase.style.top = origemY + 'px';
  elementoDaBase.style.display = 'block';
  posicionarPino(0, 0);
}

function moverToque(evento) {
  if (evento.pointerId !== idDoDedoDoJoystick) return;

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

function terminarToque(evento) {
  if (evento.pointerId !== idDoDedoDoJoystick) return;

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
