// Ponto de entrada do jogo: liga renderizador, cena e o loop principal.
import { criarRenderizador, ajustarAoTamanhoDaTela } from './renderizador.js';
import { criarCenaDeTeste, girarCubo } from './cena.js';

// Limita o salto de tempo quando a aba volta do segundo plano
const MAXIMO_DE_SEGUNDOS_POR_QUADRO = 0.1;

const canvas = document.getElementById('telaDoJogo');
const elementoDoFps = document.getElementById('contadorDeFps');

const renderizador = criarRenderizador(canvas);
const { cena, camera, cubo } = criarCenaDeTeste();

ajustarAoTamanhoDaTela(renderizador, camera);
window.addEventListener('resize', () => ajustarAoTamanhoDaTela(renderizador, camera));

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

  girarCubo(cubo, segundosDesdeUltimoQuadro);
  renderizador.render(cena, camera);
  atualizarContadorDeFps(momentoAtual);

  requestAnimationFrame(executarQuadro);
}

requestAnimationFrame(executarQuadro);
