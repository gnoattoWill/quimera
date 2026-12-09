// Configurações do MatCap (botão ⚙ no HUB e na missão): o jogador ajusta claridade, contraste,
// brilho e tom (frio ↔ quente) do desenho. Os valores ficam gravados no celular (localStorage),
// separados dos saves, porque valem para o jogo todo.
import { definirAjustesDoMatcap } from './estiloDeDesenho.js';

const CHAVE_DAS_CONFIGURACOES = 'quimera.configuracoesDoMatcap';
const AJUSTES_PADRAO = { claridade: 1, contraste: 1, brilho: 1, tom: 0 };

// Cada controle: nome na tela, faixa e passo do deslizador, o que cada ponta faz
const CONTROLES = [
  { chave: 'claridade', nome: 'Claridade', minimo: 0.6, maximo: 1.4, passo: 0.02, pontas: ['escuro', 'claro'] },
  { chave: 'contraste', nome: 'Contraste', minimo: 0.3, maximo: 2, passo: 0.05, pontas: ['suave', 'forte'] },
  { chave: 'brilho', nome: 'Brilho', minimo: 0, maximo: 3, passo: 0.1, pontas: ['sem', 'muito'] },
  { chave: 'tom', nome: 'Tom', minimo: -1, maximo: 1, passo: 0.05, pontas: ['frio', 'quente'] },
];

let ajustes = lerAjustesGravados();
definirAjustesDoMatcap(ajustes);

function lerAjustesGravados() {
  try {
    const gravados = JSON.parse(localStorage.getItem(CHAVE_DAS_CONFIGURACOES));
    const lidos = { ...AJUSTES_PADRAO };
    for (const controle of CONTROLES) {
      const valor = Number(gravados?.[controle.chave]);
      if (Number.isFinite(valor)) lidos[controle.chave] = Math.min(controle.maximo, Math.max(controle.minimo, valor));
    }
    return lidos;
  } catch {
    return { ...AJUSTES_PADRAO };
  }
}

function gravarAjustes() {
  localStorage.setItem(CHAVE_DAS_CONFIGURACOES, JSON.stringify(ajustes));
}

// ---------- Painel ----------

const painel = document.createElement('div');
painel.id = 'painelDoMatcap';
painel.hidden = true;
document.body.append(painel);

const titulo = document.createElement('div');
titulo.className = 'tituloDoPainelDoMatcap';
titulo.textContent = 'Desenho (MatCap)';
painel.append(titulo);

const deslizadores = {};
for (const controle of CONTROLES) {
  const linha = document.createElement('label');
  linha.className = 'linhaDoMatcap';
  const nome = document.createElement('span');
  nome.className = 'nomeDoAjuste';
  nome.innerHTML = controle.nome + '<small>' + controle.pontas[0] + ' ↔ ' + controle.pontas[1] + '</small>';
  const deslizador = document.createElement('input');
  deslizador.type = 'range';
  deslizador.min = controle.minimo;
  deslizador.max = controle.maximo;
  deslizador.step = controle.passo;
  // Muda na hora, enquanto arrasta (o jogo continua desenhando por trás)
  deslizador.addEventListener('input', () => {
    ajustes[controle.chave] = Number(deslizador.value);
    definirAjustesDoMatcap(ajustes);
  });
  deslizador.addEventListener('change', gravarAjustes);
  linha.append(nome, deslizador);
  painel.append(linha);
  deslizadores[controle.chave] = deslizador;
}

const botoes = document.createElement('div');
botoes.className = 'botoesDoMatcap';
const botaoPadrao = document.createElement('button');
botaoPadrao.type = 'button';
botaoPadrao.className = 'botaoSecundario';
botaoPadrao.textContent = 'Padrão';
botaoPadrao.addEventListener('click', () => {
  ajustes = { ...AJUSTES_PADRAO };
  definirAjustesDoMatcap(ajustes);
  gravarAjustes();
  mostrarValoresNosDeslizadores();
});
const botaoFechar = document.createElement('button');
botaoFechar.type = 'button';
botaoFechar.className = 'botaoPrincipal';
botaoFechar.textContent = 'Fechar';
botaoFechar.addEventListener('click', () => {
  painel.hidden = true;
});
botoes.append(botaoPadrao, botaoFechar);
painel.append(botoes);

function mostrarValoresNosDeslizadores() {
  for (const controle of CONTROLES) deslizadores[controle.chave].value = ajustes[controle.chave];
}

// O painel aberto pausa a missão (telaDeMissao.js pergunta)
export const painelDoMatcapEstaAberto = () => !painel.hidden;

export function fecharPainelDoMatcap() {
  painel.hidden = true;
}

// Cria um botão ⚙ dentro de um elemento da tela (HUD da missão ou navegação do HUB)
export function criarBotaoDoMatcap(elementoPai, classeDaPosicao) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'botaoDoMatcap ' + classeDaPosicao;
  botao.textContent = '⚙';
  botao.setAttribute('aria-label', 'Configurações do desenho');
  botao.addEventListener('click', () => {
    mostrarValoresNosDeslizadores();
    painel.hidden = !painel.hidden;
  });
  elementoPai.append(botao);
  return botao;
}
