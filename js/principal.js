// Ponto de entrada do jogo: liga renderizador, HUB, jogador, câmera, entrada e o loop principal.
import { criarRenderizador, ajustarAoTamanhoDaTela } from './renderizador.js';
import {
  criarHub, LIMITE_DO_HUB, obstaculosDoHub, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB,
} from './hub.js';
import { criarJogador, moverJogador } from './jogador.js';
import {
  criarCamera, posicionarCameraNoJogador, seguirJogador, multiplicarZoom, ajustarNeblinaAoZoom,
} from './camera.js';
import { iniciarEntrada, joystick } from './entrada.js';
import { iniciarAvisoDeGesto, mostrarAvisoDeGesto } from './avisoDeGesto.js';

// Aumente a cada mudança enviada. Aparece ao lado do FPS para saber se o celular
// está rodando a versão nova ou uma cópia antiga guardada (cache).
const VERSAO_DO_JOGO = 'etapa 3.1';

// Limita o salto de tempo quando a aba volta do segundo plano
const MAXIMO_DE_SEGUNDOS_POR_QUADRO = 0.1;

const canvas = document.getElementById('telaDoJogo');
const elementoDoFps = document.getElementById('contadorDeFps');
document.getElementById('versaoDoJogo').textContent = VERSAO_DO_JOGO;

const renderizador = criarRenderizador(canvas);
const cena = criarHub();
const camera = criarCamera();
const jogador = criarJogador();
jogador.modelo.position.set(0, 0, 2);
cena.add(jogador.modelo);
posicionarCameraNoJogador(camera, jogador.modelo.position);

ajustarAoTamanhoDaTela(renderizador, camera);
window.addEventListener('resize', () => ajustarAoTamanhoDaTela(renderizador, camera));

// Liga cada gesto a uma ação. Por enquanto, só a pinça tem ação de verdade (zoom).
// Os outros mostram um aviso de teste; ganham ações nas próximas etapas
// (interagir, usar item, trocar item, modo de ataque).
const SETAS_DAS_DIRECOES = { esquerda: '←', direita: '→', cima: '↑', baixo: '↓' };
iniciarAvisoDeGesto();
iniciarEntrada(canvas, {
  aoFazerPinca: multiplicarZoom,
  aoTocar: () => mostrarAvisoDeGesto('Toque rápido'),
  aoSegurar: () => mostrarAvisoDeGesto('Segurar'),
  aoDeslizar: (direcaoX, direcaoY, nomeDaDirecao) =>
    mostrarAvisoDeGesto('Deslizar ' + SETAS_DAS_DIRECOES[nomeDaDirecao]),
  aoTocarComDoisDedos: () => mostrarAvisoDeGesto('Toque com dois dedos'),
});

// Bloqueia o menu de "segurar o toque" e o duplo toque para zoom
canvas.addEventListener('contextmenu', (evento) => evento.preventDefault());
document.addEventListener('dblclick', (evento) => evento.preventDefault());

let momentoDoQuadroAnterior = performance.now();
let quadrosContados = 0;
let momentoDaUltimaContagem = momentoDoQuadroAnterior;

function atualizarContadorDeFps(momentoAtual) {
  quadrosContados++;
  const milissegundosPassados = momentoAtual - momentoDaUltimaContagem;
  if (milissegundosPassados >= 1000) {
    const quadrosPorSegundo = Math.round((quadrosContados * 1000) / milissegundosPassados);
    elementoDoFps.textContent = quadrosPorSegundo + ' FPS';
    quadrosContados = 0;
    momentoDaUltimaContagem = momentoAtual;
  }
}

// Loop principal: roda uma vez por quadro de tela
function executarQuadro(momentoAtual) {
  const segundosDesdeUltimoQuadro = Math.min(
    (momentoAtual - momentoDoQuadroAnterior) / 1000,
    MAXIMO_DE_SEGUNDOS_POR_QUADRO
  );
  momentoDoQuadroAnterior = momentoAtual;

  moverJogador(jogador, joystick, segundosDesdeUltimoQuadro, LIMITE_DO_HUB, obstaculosDoHub);
  seguirJogador(camera, jogador.modelo.position, segundosDesdeUltimoQuadro);
  ajustarNeblinaAoZoom(cena.fog, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB);
  renderizador.render(cena, camera);
  atualizarContadorDeFps(momentoAtual);

  requestAnimationFrame(executarQuadro);
}

requestAnimationFrame(executarQuadro);
