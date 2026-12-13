// Ponto de entrada do jogo: liga renderizador, telas, entrada, save e o loop principal.
import { criarRenderizador, ajustarAoTamanhoDaTela } from './renderizador.js';
import { ligarConfiguracoes } from './configuracoes.js';
import { iniciarEntrada, definirJoystickHabilitado } from './entrada.js';
import { usarCurvaturaRedonda } from './curvatura.js';
import { iniciarAvisoDeGesto } from './avisoDeGesto.js';
import {
  carregarSaves, salvarAgora, obterSaveDoTanque, criarSaveNoTanque, comecarPartida,
} from './save.js';
import { criarTelaDosTanques } from './telaDosTanques.js';
import { criarTelaDoHub } from './telaDoHub.js';
import { criarTelaDeCriacao } from './telaDeCriacao.js';
import { prepararMiniaturas } from './miniaturasDosItens.js';
import { criarTelaDasAnimacoes } from './telaDasAnimacoes.js';
import { criarTelaDosCombos } from './telaDosCombos.js';
import { criarMundoDoHub } from './mundoDoHub.js';
import { comecarTransicaoDeCamera } from './camera.js';
import { criarTelaDoVisualizador } from './telaDoVisualizador.js';
import { IDS_DOS_NPCS } from './npcs.js';
import { criarTelaDeMissao } from './telaDeMissao.js';
import { criarTelaDoEditorDeMapa } from './telaDoEditorDeMapa.js';
import { TESTE_DO_MAPA } from './missoes.js';
import { carregarModelosEmArquivo } from './modelosEmArquivo.js';
import { iniciarTutoriais, haTutorialAberto } from './tutoriais.js';

// Aparece ao lado do FPS para saber se o celular está rodando a versão nova ou uma cópia
// antiga guardada (cache).
// Versão 0.ETAPA.MERGES: a etapa atual do ROADMAP e quantos pull requests foram juntados à main
// nela depois do da própria etapa (ver CLAUDE.md, "Versão do jogo"). Muda a cada entrega.
const VERSAO_DO_JOGO = 'versão 0.20.32';

// Limita o salto de tempo quando a aba volta do segundo plano
const MAXIMO_DE_SEGUNDOS_POR_QUADRO = 0.1;

const canvas = document.getElementById('telaDoJogo');
const elementoDoFps = document.getElementById('contadorDeFps');
document.getElementById('versaoDoJogo').textContent = VERSAO_DO_JOGO;

const renderizador = criarRenderizador(canvas);
ligarConfiguracoes(renderizador); // qualidade gráfica gravada no aparelho (configuracoes.js)
prepararMiniaturas(renderizador); // imagens dos itens 3D para os menus (desenhadas quando forem usadas)
// Modelos editados no Blender (pasta modelos/): lidos antes de montar qualquer tela
await carregarModelosEmArquivo();
carregarSaves();

// ---------- Telas ----------
// Cada tela tem: cena, camera, usaJoystick, entrar(), sair(), atualizar(segundos)
// e, se quiser, as ações de gesto (aoTocar, aoSegurar, aoDeslizar, aoTocarComDoisDedos, aoFazerPinca).
// As três telas usam o MESMO laboratório (mesma cena e câmera): trocar de tela é só a
// câmera se movendo, então escolher o save, criar o personagem e jogar parecem uma coisa só.

const mundo = criarMundoDoHub();
const telaDoHub = criarTelaDoHub({
  mundo,
  aoIrParaAMissao: (missao) => trocarDeTela(telaDeMissao, { missao }),
  aoAbrirEditorDeMapa: () => trocarDeTela(telaDoEditorDeMapa),
});
// Missões (mapa de teste e mapa do Cerrado, escolhidos no Quadro de missões)
let estaTestandoOMapa = false; // entrou na missão pelo botão Testar do editor: volta para o editor
const telaDeMissao = criarTelaDeMissao({
  aoVoltar: () => {
    if (estaTestandoOMapa) trocarDeTela(telaDoEditorDeMapa);
    else trocarDeTela(telaDoHub, { voltandoDaMissao: true, trazidoPelaHarpia: true });
    estaTestandoOMapa = false;
  },
  aoDesmaiar: () => {
    estaTestandoOMapa = false;
    trocarDeTela(telaDoHub, { desmaiou: true });
  },
});
// Editor de mapa (etapa 18): desenha o mapa do Cerrado em quadradinhos; Testar entra nele
const telaDoEditorDeMapa = criarTelaDoEditorDeMapa({
  camera: mundo.camera,
  aoMudarOMapa: (idDoMapa) => telaDeMissao.esquecerMapa(idDoMapa),
  aoVoltar: () => trocarDeTela(telaDoHub, { voltandoDaMissao: true }),
  aoTestar: (idDoMapa) => {
    estaTestandoOMapa = true;
    trocarDeTela(telaDeMissao, { missao: { ...TESTE_DO_MAPA, idDoMapa } });
  },
});
const telaDosTanques = criarTelaDosTanques({ mundo, aoEscolherTanque: entrarNoTanque });
const telaDeCriacao = criarTelaDeCriacao({
  mundo,
  renderizador,
  aoVoltar: () => trocarDeTela(telaDosTanques),
  aoConcluir: (indiceDoTanque, nome, aparencia) => {
    criarSaveNoTanque(indiceDoTanque, nome, aparencia);
    comecarPartida(indiceDoTanque);
    trocarDeTela(telaDoHub, { indiceDoTanque });
  },
});
let telaAtual = null;

// "Clique fantasma": depois que o dedo sai da tela, o navegador ainda manda um clique no mesmo
// lugar. Se a tela acabou de trocar, esse clique cairia num botão da tela nova (ex.: tocar no
// tubo abria direto uma categoria da criação). Por isso, logo depois de trocar de tela,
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
  // HUB: curva redonda em volta da fogueira (não entorta ao girar); missões: rolling log
  const curva = novaTela.curvaturaRedonda;
  usarCurvaturaRedonda(Boolean(curva), curva?.centroX, curva?.centroZ, curva?.raioSemCurva);
  ajustarAoTamanhoDaTela(renderizador, novaTela.camera);
  novaTela.entrar(parametros);
}

// Tanque vazio vai para a criação de personagem; tanque com save continua de onde parou
function entrarNoTanque(indiceDoTanque) {
  if (!obterSaveDoTanque(indiceDoTanque)) {
    trocarDeTela(telaDeCriacao, { indiceDoTanque });
    return;
  }
  comecarPartida(indiceDoTanque);
  trocarDeTela(telaDoHub, { indiceDoTanque });
}

window.addEventListener('resize', () => ajustarAoTamanhoDaTela(renderizador, telaAtual.camera));

// ---------- Entrada ----------
// Cada gesto vai para a tela atual, se ela usar esse gesto
iniciarAvisoDeGesto();
iniciarTutoriais();
iniciarEntrada(canvas, {
  aoTocar: (x, y) => telaAtual.aoTocar?.(x, y),
  aoSegurar: (x, y) => telaAtual.aoSegurar?.(x, y),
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

// O jogo abre na escolha do save. Com ?visualizar=personagem no endereço,
// abre o visualizador de modelos (para avaliar o modelo girando).
const parametrosDoEndereco = new URLSearchParams(window.location.search);
const modeloParaVisualizar = parametrosDoEndereco.get('visualizar');
if (modeloParaVisualizar === 'animacoes') {
  trocarDeTela(criarTelaDasAnimacoes()); // animações dos NPCs (?visualizar=animacoes)
} else if (modeloParaVisualizar === 'combos') {
  trocarDeTela(criarTelaDosCombos()); // golpes dos combos do jogador (?visualizar=combos)
} else if (['personagem', 'seriema', 'cachorroDoMato', 'capelobo', 'mula', 'materiais', ...IDS_DOS_NPCS].includes(modeloParaVisualizar)) {
  trocarDeTela(criarTelaDoVisualizador(modeloParaVisualizar));
} else {
  trocarDeTela(telaDosTanques);
}
requestAnimationFrame(executarQuadro);
