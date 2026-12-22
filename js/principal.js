// Ponto de entrada do jogo: liga renderizador, telas, entrada, save e o loop principal.
import { criarRenderizador, ajustarAoTamanhoDaTela } from './renderizador.js';
import { ligarConfiguracoes } from './configuracoes.js';
import { iniciarEntrada, definirJoystickHabilitado } from './entrada.js';
import { iniciarAvisoDeGesto } from './avisoDeGesto.js';
import { carregarSaves, salvarAgora, comecarPartida } from './save.js';
import { criarTelaDosCombos } from './telaDosCombos.js';
import { comecarTransicaoDeCamera } from './camera.js';
import { criarTelaDoVisualizador } from './telaDoVisualizador.js';
import { criarTelaDeMissao } from './telaDeMissao.js';
import { carregarModelosEmArquivo } from './modelosEmArquivo.js';
import { iniciarTutoriais, haTutorialAberto } from './tutoriais.js';

// Aparece ao lado do FPS para saber se o celular está rodando a versão nova ou uma cópia
// antiga guardada (cache).
// Versão 1.0.N: soma 1 a cada pull request juntado à main (ver CLAUDE.md, "Versão do jogo").
const VERSAO_DO_JOGO = 'versão 1.0.48';

// Limita o salto de tempo quando a aba volta do segundo plano
const MAXIMO_DE_SEGUNDOS_POR_QUADRO = 0.1;

const canvas = document.getElementById('telaDoJogo');
const elementoDoFps = document.getElementById('contadorDeFps');
document.getElementById('versaoDoJogo').textContent = VERSAO_DO_JOGO;

const renderizador = criarRenderizador(canvas);
ligarConfiguracoes(renderizador); // qualidade gráfica gravada no aparelho (configuracoes.js)
// Modelos editados no Blender (pasta modelos/): lidos antes de montar qualquer tela
await carregarModelosEmArquivo();
carregarSaves();
comecarPartida(); // um save só desde a versão 1.0.3 (sem tanques): cria na primeira vez

// ---------- Telas ----------
// Cada tela tem: cena, camera, usaJoystick, entrar(), sair(), atualizar(segundos)
// e, se quiser, as ações de gesto (aoTocar, aoDeslizar, aoTocarComDoisDedos, aoFazerPinca).
// Desde a versão 1.0.3 (decisão do dono) o jogo é uma tela só: as ilhas (sem chefe desde a 1.0.7), que abrem
// na tela de início (telaDeMissao.js). Sem HUB, tanques nem Quadro de missões.

// Fim da fase (vitória, desmaio ou desistência): a mesma tela entra de novo, na tela de início
const telaDeMissao = criarTelaDeMissao({
  renderizador,
  aoRecomecar: (parametros) => trocarDeTela(telaDeMissao, parametros),
});
let telaAtual = null;

// "Clique fantasma": depois que o dedo sai da tela, o navegador ainda manda um clique no mesmo
// lugar. Se a tela acabou de trocar, esse clique cairia num botão da tela nova. Por isso, logo depois de trocar de tela,
// os cliques são ignorados por um instante.
const TEMPO_SEM_CLIQUES_DEPOIS_DE_TROCAR_DE_TELA = 500; // milissegundos
let momentoDaUltimaTrocaDeTela = 0;
document.addEventListener('click', (evento) => {
  if (performance.now() - momentoDaUltimaTrocaDeTela < TEMPO_SEM_CLIQUES_DEPOIS_DE_TROCAR_DE_TELA) {
    evento.stopPropagation();
    evento.preventDefault();
  }
}, true); // "true": pega o clique antes de ele chegar no botão

// parametros: informações que a nova tela precisa ao entrar (opcional)
function trocarDeTela(novaTela, parametros = {}) {
  momentoDaUltimaTrocaDeTela = performance.now();
  if (telaAtual) {
    telaAtual.sair();
    comecarTransicaoDeCamera(); // a câmera viaja devagar até o novo enquadramento
  }
  telaAtual = novaTela;
  definirJoystickHabilitado(novaTela.usaJoystick);
  ajustarAoTamanhoDaTela(renderizador, novaTela.camera);
  novaTela.entrar(parametros);
}

window.addEventListener('resize', () => ajustarAoTamanhoDaTela(renderizador, telaAtual.camera));

// ---------- Entrada ----------
// Cada gesto vai para a tela atual, se ela usar esse gesto
iniciarAvisoDeGesto();
iniciarTutoriais();
iniciarEntrada(canvas, {
  aoTocar: (x, y) => telaAtual.aoTocar?.(x, y),
  aoSegurar: (x, y) => Boolean(!haTutorialAberto() && telaAtual.aoSegurar?.(x, y)), // versão 1.0.12
  aoSoltarSegurado: () => telaAtual.aoSoltarSegurado?.(), // versão 1.0.13
  aoCancelarSegurado: () => telaAtual.aoCancelarSegurado?.(),
  aoDeslizar: (direcaoX, direcaoY, nomeDaDirecao) =>
    telaAtual.aoDeslizar?.(direcaoX, direcaoY, nomeDaDirecao),
  aoTocarComDoisDedos: () => telaAtual.aoTocarComDoisDedos?.(),
  aoFazerPinca: (fator) => telaAtual.aoFazerPinca?.(fator),
  aoArrastar: (deslocamentoX, deslocamentoY) => telaAtual.aoArrastar?.(deslocamentoX, deslocamentoY),
  aoTerminarArrasto: () => telaAtual.aoTerminarArrasto?.(),
});

// Bloqueia o menu de "segurar o toque" e o duplo toque para zoom
canvas.addEventListener('contextmenu', (evento) => evento.preventDefault());
document.addEventListener('dblclick', (evento) => evento.preventDefault());

// Salva quando o jogo vai para segundo plano ou é fechado
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') salvarAgora();
});
window.addEventListener('pagehide', salvarAgora);

// ---------- Loop principal ----------
let momentoDoQuadroAnterior = performance.now();
let quadrosContados = 0;
let momentoDaUltimaContagem = momentoDoQuadroAnterior;
let quadroMaisLento = 0; // milissegundos do quadro mais demorado no último segundo

// Mostra a média do último segundo e, entre parênteses, o "mínimo": o FPS do quadro mais
// lento. Média boa com mínimo baixo = travadas (um quadro que demora); os dois baixos = peso constante.
function atualizarContadorDeFps(momentoAtual, milissegundosDoQuadro) {
  quadrosContados++;
  quadroMaisLento = Math.max(quadroMaisLento, milissegundosDoQuadro);
  const milissegundosPassados = momentoAtual - momentoDaUltimaContagem;
  if (milissegundosPassados >= 1000) {
    const quadrosPorSegundo = Math.round((quadrosContados * 1000) / milissegundosPassados);
    const fpsMinimo = Math.round(1000 / Math.max(quadroMaisLento, 1));
    elementoDoFps.textContent = quadrosPorSegundo + ' FPS (mín ' + Math.min(fpsMinimo, quadrosPorSegundo) + ')';
    quadrosContados = 0;
    quadroMaisLento = 0;
    momentoDaUltimaContagem = momentoAtual;
  }
}

// Roda uma vez por quadro de tela
function executarQuadro(momentoAtual) {
  const milissegundosDoQuadro = momentoAtual - momentoDoQuadroAnterior;
  const segundosDesdeUltimoQuadro = Math.min(
    milissegundosDoQuadro / 1000,
    MAXIMO_DE_SEGUNDOS_POR_QUADRO
  );
  momentoDoQuadroAnterior = momentoAtual;

  // Tutorial aberto: o jogo fica parado (só desenha) até o OK
  if (!haTutorialAberto()) telaAtual.atualizar(segundosDesdeUltimoQuadro);
  renderizador.render(telaAtual.cena, telaAtual.camera);
  atualizarContadorDeFps(momentoAtual, milissegundosDoQuadro);

  requestAnimationFrame(executarQuadro);
}

// O jogo abre na tela de início da fase. Com ?visualizar=personagem no endereço,
// abre o visualizador de modelos (para avaliar o modelo girando).
const parametrosDoEndereco = new URLSearchParams(window.location.search);
const modeloParaVisualizar = parametrosDoEndereco.get('visualizar');
if (modeloParaVisualizar === 'combos') {
  trocarDeTela(criarTelaDosCombos()); // golpes dos combos do jogador (?visualizar=combos)
} else if (['personagem', 'peixeEspada', 'sapoSaltador', 'caranguejo', 'polvo', 'estrelaDoMar', 'aguaViva', 'arraia', 'cavaloMarinho', 'tamarutaca', 'moreia', 'peixeLeao', 'focaLeopardo', 'tamboril', 'crocodilo', 'kraken', 'vovo', 'tartaruga', 'pelicano', 'eremita', 'lontra', 'papagaio'].includes(modeloParaVisualizar)) {
  trocarDeTela(criarTelaDoVisualizador(modeloParaVisualizar));
} else {
  trocarDeTela(telaDeMissao);
}
requestAnimationFrame(executarQuadro);
