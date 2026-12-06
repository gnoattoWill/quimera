// Entrada por toque: reconhece os gestos do GDD 5.3 e avisa o resto do jogo.
//
// Um dedo:
// - Toque rápido: sai rápido e quase sem mover.
// - Segurar: fica parado por mais de TEMPO_PARA_SEGURAR.
// - Deslizar: movimento rápido e curto, e o dedo sai logo.
// - Arrastar: o dedo fica na tela e se move. Vira o joystick flutuante.
// Dois dedos:
// - Toque com dois dedos: encostam e saem sem mudar a distância entre eles.
// - Pinça: a distância entre os dedos muda. Vira zoom da câmera.

// ---------- Limites dos gestos (ajustáveis testando) ----------
const MOVIMENTO_MINIMO_PARA_ARRASTAR = 12; // px: abaixo disso, o dedo conta como parado
const TEMPO_PARA_SEGURAR = 400; // ms parado para virar "segurar"
const TEMPO_MAXIMO_DO_DESLIZE = 300; // ms: deslize precisa terminar antes disso
const DISTANCIA_MINIMA_DO_DESLIZE = 40; // px: deslize precisa andar pelo menos isso
const TEMPO_MAXIMO_DO_TOQUE_COM_DOIS_DEDOS = 400; // ms com os dois dedos na tela
const MUDANCA_MINIMA_PARA_PINCA = 15; // px de mudança na distância entre os dedos

// ---------- Joystick ----------
const RAIO_MAXIMO_DO_JOYSTICK = 60; // em pixels: até onde o pino pode ir
const ZONA_MORTA = 0.15; // movimentos menores que isso são ignorados (evita tremidas)

// Estado lido pelo resto do jogo a cada quadro.
// direcaoX: -1 (esquerda) a 1 (direita). direcaoY: -1 (para cima na tela) a 1 (para baixo).
export const joystick = {
  estaAtivo: false,
  direcaoX: 0,
  direcaoY: 0,
};

// Estados possíveis do dedo principal
const DEDO_INDEFINIDO = 'indefinido'; // acabou de encostar, ainda não se sabe o gesto
const DEDO_ARRASTANDO = 'arrastando';
const DEDO_SEGURANDO = 'segurando';
const DEDO_CANCELADO = 'cancelado'; // outro dedo encostou: virou gesto de dois dedos

// Funções chamadas quando um gesto é reconhecido. Começam vazias.
const acoes = {
  aoTocar: () => {}, // (x, y) em pixels da tela
  aoSegurar: () => {}, // (x, y)
  aoDeslizar: () => {}, // (direcaoX, direcaoY, nomeDaDirecao): direção com tamanho 1
  aoTocarComDoisDedos: () => {}, // ()
  aoFazerPinca: () => {}, // (fator): < 1 dedos se afastaram, > 1 se aproximaram
  // Arrasto nas telas sem joystick (ex.: girar o personagem na criação):
  // (deslocamentoX, deslocamentoY) em pixels desde o último movimento
  aoArrastar: () => {},
  // O dedo que arrastava saiu da tela (só nas telas sem joystick). Vem ANTES do aoDeslizar,
  // quando o arrasto também foi rápido o bastante para ser um deslize.
  aoTerminarArrasto: () => {},
};

// Dedos encostados agora: id do toque -> posição { x, y }
const dedosNaTela = new Map();

// Dedo principal (o primeiro a encostar)
let idDoDedoPrincipal = null;
let estadoDoDedoPrincipal = DEDO_INDEFINIDO;
let origemX = 0;
let origemY = 0;
let posicaoAnteriorX = 0;
let posicaoAnteriorY = 0;
let momentoDoInicioDoToque = 0;
let temporizadorDoSegurar = null;

// Gesto de dois dedos
let estaComDoisDedos = false;
let podeSerToqueComDoisDedos = false;
let virouPinca = false;
let momentoDoSegundoDedo = 0;
let distanciaInicialDosDedos = 0;
let distanciaAnteriorDosDedos = 0;

let elementoDaBase;
let elementoDoPino;

// Telas de menu desligam o joystick: arrastar não mostra o círculo nem move nada
let joystickEstaHabilitado = true;

export function definirJoystickHabilitado(estaHabilitado) {
  joystickEstaHabilitado = estaHabilitado;
  if (!estaHabilitado) desligarJoystick();
}

export function iniciarEntrada(elementoDeToque, acoesDoJogo = {}) {
  elementoDaBase = document.getElementById('baseDoJoystick');
  elementoDoPino = document.getElementById('pinoDoJoystick');
  Object.assign(acoes, acoesDoJogo);

  elementoDeToque.addEventListener('pointerdown', comecarToque);
  elementoDeToque.addEventListener('pointermove', moverToque);
  elementoDeToque.addEventListener('pointerup', terminarToque);
  elementoDeToque.addEventListener('pointercancel', cancelarToque);
}

// ---------- Eventos do navegador ----------

function comecarToque(evento) {
  evento.target.setPointerCapture(evento.pointerId);
  dedosNaTela.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });

  if (dedosNaTela.size === 1) {
    comecarDedoPrincipal(evento);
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

  if (estaComDoisDedos) {
    atualizarPinca();
  } else if (evento.pointerId === idDoDedoPrincipal) {
    moverDedoPrincipal(evento);
  }
}

function terminarToque(evento) {
  if (!dedosNaTela.has(evento.pointerId)) return;
  dedosNaTela.delete(evento.pointerId);

  if (estaComDoisDedos) {
    terminarGestoDeDoisDedos();
  } else if (evento.pointerId === idDoDedoPrincipal) {
    terminarDedoPrincipal(evento);
  }

  if (dedosNaTela.size === 0) idDoDedoPrincipal = null;
}

// O sistema interrompeu o toque (ex.: notificação): solta tudo sem disparar gesto
function cancelarToque(evento) {
  if (!dedosNaTela.has(evento.pointerId)) return;
  dedosNaTela.delete(evento.pointerId);
  pararTemporizadorDoSegurar();
  desligarJoystick();
  estaComDoisDedos = false;
  estadoDoDedoPrincipal = DEDO_CANCELADO;
  if (dedosNaTela.size === 0) idDoDedoPrincipal = null;
}

// ---------- Um dedo ----------

function comecarDedoPrincipal(evento) {
  idDoDedoPrincipal = evento.pointerId;
  estadoDoDedoPrincipal = DEDO_INDEFINIDO;
  origemX = evento.clientX;
  origemY = evento.clientY;
  posicaoAnteriorX = origemX;
  posicaoAnteriorY = origemY;
  momentoDoInicioDoToque = performance.now();

  // Se o dedo ficar parado até o tempo acabar, vira "segurar"
  temporizadorDoSegurar = setTimeout(dispararSegurar, TEMPO_PARA_SEGURAR);
}

function dispararSegurar() {
  temporizadorDoSegurar = null;
  if (estadoDoDedoPrincipal !== DEDO_INDEFINIDO) return;
  estadoDoDedoPrincipal = DEDO_SEGURANDO;
  acoes.aoSegurar(origemX, origemY);
}

function moverDedoPrincipal(evento) {
  const deslocamentoX = evento.clientX - origemX;
  const deslocamentoY = evento.clientY - origemY;

  // O dedo saiu do lugar: agora é arrasto (joystick), não toque nem segurar
  if (estadoDoDedoPrincipal === DEDO_INDEFINIDO &&
      Math.hypot(deslocamentoX, deslocamentoY) >= MOVIMENTO_MINIMO_PARA_ARRASTAR) {
    estadoDoDedoPrincipal = DEDO_ARRASTANDO;
    pararTemporizadorDoSegurar();
    ligarJoystick();
  }

  if (estadoDoDedoPrincipal === DEDO_ARRASTANDO) {
    if (joystick.estaAtivo) {
      moverJoystick(deslocamentoX, deslocamentoY);
    } else if (!joystickEstaHabilitado) {
      acoes.aoArrastar(evento.clientX - posicaoAnteriorX, evento.clientY - posicaoAnteriorY);
    }
  }
  posicaoAnteriorX = evento.clientX;
  posicaoAnteriorY = evento.clientY;
}

function terminarDedoPrincipal(evento) {
  pararTemporizadorDoSegurar();
  const estadoFinal = estadoDoDedoPrincipal;
  estadoDoDedoPrincipal = DEDO_CANCELADO;
  desligarJoystick();

  if (estadoFinal === DEDO_CANCELADO || estadoFinal === DEDO_SEGURANDO) return;
  if (estadoFinal === DEDO_ARRASTANDO && !joystickEstaHabilitado) acoes.aoTerminarArrasto();

  const duracao = performance.now() - momentoDoInicioDoToque;
  const deslocamentoX = evento.clientX - origemX;
  const deslocamentoY = evento.clientY - origemY;
  const distancia = Math.hypot(deslocamentoX, deslocamentoY);

  // Rápido e andou o bastante: deslize (mesmo que o joystick tenha aparecido por um instante)
  if (duracao <= TEMPO_MAXIMO_DO_DESLIZE && distancia >= DISTANCIA_MINIMA_DO_DESLIZE) {
    const direcaoX = deslocamentoX / distancia;
    const direcaoY = deslocamentoY / distancia;
    acoes.aoDeslizar(direcaoX, direcaoY, nomearDirecao(direcaoX, direcaoY));
    return;
  }

  // Saiu sem se mover e antes de virar "segurar": toque rápido
  if (estadoFinal === DEDO_INDEFINIDO) {
    acoes.aoTocar(origemX, origemY);
  }
  // Se estava arrastando, o arrasto só termina: nada a avisar
}

function pararTemporizadorDoSegurar() {
  if (temporizadorDoSegurar !== null) {
    clearTimeout(temporizadorDoSegurar);
    temporizadorDoSegurar = null;
  }
}

// Direção principal do deslize, para quem só liga para esquerda/direita (trocar item)
function nomearDirecao(direcaoX, direcaoY) {
  if (Math.abs(direcaoX) >= Math.abs(direcaoY)) {
    return direcaoX > 0 ? 'direita' : 'esquerda';
  }
  return direcaoY > 0 ? 'baixo' : 'cima';
}

// ---------- Dois dedos ----------

function comecarGestoDeDoisDedos() {
  // Só é toque com dois dedos se o primeiro dedo ainda não estava fazendo outro gesto
  podeSerToqueComDoisDedos = estadoDoDedoPrincipal === DEDO_INDEFINIDO;

  // O gesto do primeiro dedo é cancelado: personagem para, nada de toque ou segurar
  pararTemporizadorDoSegurar();
  desligarJoystick();
  estadoDoDedoPrincipal = DEDO_CANCELADO;

  estaComDoisDedos = true;
  virouPinca = false;
  momentoDoSegundoDedo = performance.now();
  distanciaInicialDosDedos = medirDistanciaEntreOsDedos();
  distanciaAnteriorDosDedos = distanciaInicialDosDedos;
}

function atualizarPinca() {
  const distanciaAtual = medirDistanciaEntreOsDedos();

  // Só vira pinça quando os dedos realmente se mexem
  if (!virouPinca) {
    if (Math.abs(distanciaAtual - distanciaInicialDosDedos) < MUDANCA_MINIMA_PARA_PINCA) return;
    virouPinca = true;
    distanciaAnteriorDosDedos = distanciaAtual; // começa a contar daqui, sem salto
    return;
  }

  if (distanciaAtual > 0 && distanciaAnteriorDosDedos > 0) {
    // Dedos se afastando: distância cresce, fator fica menor que 1, câmera aproxima
    acoes.aoFazerPinca(distanciaAnteriorDosDedos / distanciaAtual);
  }
  distanciaAnteriorDosDedos = distanciaAtual;
}

// Um dos dois dedos saiu: o gesto acabou. O dedo que sobrar não faz mais nada
// até todos saírem (assim o personagem não anda sem querer depois da pinça).
function terminarGestoDeDoisDedos() {
  estaComDoisDedos = false;
  const duracao = performance.now() - momentoDoSegundoDedo;
  if (podeSerToqueComDoisDedos && !virouPinca && duracao <= TEMPO_MAXIMO_DO_TOQUE_COM_DOIS_DEDOS) {
    acoes.aoTocarComDoisDedos();
  }
}

function medirDistanciaEntreOsDedos() {
  const iterador = dedosNaTela.values();
  const primeiroDedo = iterador.next().value;
  const segundoDedo = iterador.next().value;
  return Math.hypot(segundoDedo.x - primeiroDedo.x, segundoDedo.y - primeiroDedo.y);
}

// ---------- Joystick (visual e valores) ----------

function ligarJoystick() {
  if (!joystickEstaHabilitado) return;
  joystick.estaAtivo = true;
  elementoDaBase.style.left = origemX + 'px';
  elementoDaBase.style.top = origemY + 'px';
  elementoDaBase.style.display = 'block';
}

function moverJoystick(deslocamentoX, deslocamentoY) {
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
  joystick.estaAtivo = false;
  joystick.direcaoX = 0;
  joystick.direcaoY = 0;
  if (elementoDaBase) elementoDaBase.style.display = 'none';
}

function posicionarPino(deslocamentoX, deslocamentoY) {
  elementoDoPino.style.transform =
    'translate(calc(-50% + ' + deslocamentoX + 'px), calc(-50% + ' + deslocamentoY + 'px))';
}
