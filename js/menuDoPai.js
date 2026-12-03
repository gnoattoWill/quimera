// Menu do Pai (GDD 7): lista de opções à direita e balão de fala no topo.
// - Abrir: o Pai cumprimenta no balão.
// - Opções que ainda não existem (etapas 13, 15 e 16): o Pai avisa que está construindo.
// - Conversar: a lista some e o Pai dá uma dica do jogo (uma diferente a cada vez).
// - Missões: escolhe a dificuldade (★1 a ★5, trancadas com cadeado) e depois a missão (GDD 8).
// - Sair: fecha o menu.
// O texto do balão aparece letra por letra; enquanto aparece, o Pai "fala" (boca e gestos).

import { obterSaveAtual } from './save.js';
import {
  DIFICULDADES, TREINO, escreverEstrelas, contarMissoesCompletas, contarQuantasFaltamParaLiberar, estaLiberada,
} from './missoes.js';

const LETRAS_POR_SEGUNDO = 38;
const TEMPO_DO_AVISO_NA_TELA = 2.5; // segundos depois de terminar de escrever o "em breve"

const SAUDACOES = [
  'Oi, filho! O que vamos fazer hoje?',
  'Meu garoto! Precisa de alguma coisa do seu velho pai?',
  'Ah, você! Chegou na hora certa. O que manda?',
];

// Dicas da conversa (GDD 14: por enquanto o Pai dá dicas, com carinho)
const DICAS = [
  'Arraste o dedo em qualquer lugar da tela para andar. Seu velho pai pensou em tudo!',
  'Junte ou afaste dois dedos na tela para ver o laboratório de perto ou de longe.',
  'Nas missões você está sempre pronto para lutar: um toque rápido é um soco!',
  'Deslize o dedo para cima para travar a mira no inimigo mais perto, para os lados para trocar de alvo e para baixo para soltar.',
  'Os bichos não avisam antes de atacar. Repare no corpo deles: quando se preparam, saia do caminho!',
  'Me traga partes dos chefes que eu transformo em mãos novas para você. Ciência!',
  'Cada golpe cansa. Com a stamina baixa, você erra mais! Pare de bater um pouquinho para recuperar o fôlego.',
  'Se você desmaiar, eu te trago de volta para o tanque. Mas o que você coletou se perde, viu?',
  'Ervas, fungos e metais servem para fabricar coisas. Traga tudo o que achar pelo caminho!',
];

const AVISO_EM_BREVE = 'Ainda estou construindo isso! Volte mais tarde, filho.';

// Opções do menu, na ordem do GDD 7. emBreve: ainda não existe (vira aviso do Pai).
const OPCOES_DO_MENU = [
  { id: 'missoes', nome: 'Missões' },
  { id: 'bracosNovos', nome: 'Braços novos', emBreve: true },
  { id: 'melhorias', nome: 'Melhorias', emBreve: true },
  { id: 'bracoDireito', nome: 'Alterar braço direito', emBreve: true },
  { id: 'bracoEsquerdo', nome: 'Alterar braço esquerdo', emBreve: true },
  { id: 'fabricar', nome: 'Fabricar itens', emBreve: true },
  { id: 'conversar', nome: 'Conversar' },
  { id: 'sair', nome: 'Sair' },
];

const PERGUNTA_DA_DIFICULDADE = 'Que desafio você quer hoje, filho? Comece pelas mais fáceis!';
const PERGUNTA_DA_MISSAO = 'Escolha a missão. Eu fico aqui torcendo!';
const AVISO_SEM_MISSOES = 'Ainda estou preparando esse lugar. Volte mais tarde, filho!';

// aoEscolherMissao(missao): o jogador escolheu uma missão (ou o treino), ver missoes.js
export function criarMenuDoPai({ aoSair, aoEscolherMissao }) {
  const interfaceDoPai = document.getElementById('interfaceDoPai');
  const listaDoPai = document.getElementById('listaDoPai');
  const balao = document.getElementById('balaoDoPai');
  const textoDoBalao = document.getElementById('textoDoBalaoDoPai');
  const botoesDaConversa = document.getElementById('botoesDaConversa');

  let estaAberto = false;
  let estaConversando = false;
  let textoCompleto = '';
  let letrasVisiveis = 0;
  let tempoAteEsconderOBalao = 0; // > 0: o balão some sozinho quando chegar a 0
  let indiceDaDica = 0;
  let indiceDaSaudacao = 0;

  function falar(texto, someSozinho = false) {
    textoCompleto = texto;
    letrasVisiveis = 0;
    textoDoBalao.textContent = '';
    balao.hidden = false;
    tempoAteEsconderOBalao = someSozinho ? -1 : 0; // -1: começa a contar quando terminar de escrever
  }

  function mostrarLista() {
    estaConversando = false;
    listaDoPai.hidden = false;
    botoesDaConversa.hidden = true;
    balao.classList.remove('balaoNoCentro');
  }

  function conversar() {
    estaConversando = true;
    listaDoPai.hidden = true;
    botoesDaConversa.hidden = false;
    balao.classList.add('balaoNoCentro');
    falar(DICAS[indiceDaDica]);
    indiceDaDica = (indiceDaDica + 1) % DICAS.length;
  }

  function criarBotao(nome, aoTocar, classeExtra = '') {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'opcaoDoPai' + classeExtra;
    botao.textContent = nome;
    botao.addEventListener('click', aoTocar);
    return botao;
  }

  // Lista principal: um botão para cada opção
  const botoesDoMenu = OPCOES_DO_MENU.map((opcao) => criarBotao(opcao.nome, () => {
    if (opcao.id === 'sair') fechar();
    else if (opcao.id === 'missoes') mostrarDificuldades();
    else if (opcao.id === 'conversar') conversar();
    else if (opcao.emBreve) falar(AVISO_EM_BREVE, true);
  }, opcao.emBreve ? ' emBreve' : ''));

  function voltarAoMenu() {
    listaDoPai.replaceChildren(...botoesDoMenu);
    balao.hidden = true;
  }

  function entrarNaMissao(missao) {
    fechar();
    aoEscolherMissao(missao);
  }

  // Missões > dificuldades (GDD 8): ★ liberada mostra quantas já completou; trancada mostra
  // um cadeado e o Pai diz quantas faltam na anterior. A lista é refeita toda vez (o save muda).
  function mostrarDificuldades() {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = DIFICULDADES.map((dificuldade, indice) => {
      const estrelas = escreverEstrelas(dificuldade.estrelas);
      if (!estaLiberada(indice, missoesCompletas)) {
        const anterior = DIFICULDADES[indice - 1];
        const faltam = contarQuantasFaltamParaLiberar(anterior, missoesCompletas);
        const aviso = anterior.missoes.length === 0 || !estaLiberada(indice - 1, missoesCompletas)
          ? 'Primeiro libere ' + escreverEstrelas(anterior.estrelas) + ', filho.'
          : 'Complete mais ' + faltam + (faltam === 1 ? ' missão' : ' missões') + ' de ' + escreverEstrelas(anterior.estrelas) + ' para liberar.';
        return criarBotao('🔒 ' + estrelas, () => falar(aviso, true), ' emBreve');
      }
      if (dificuldade.missoes.length === 0) {
        return criarBotao(estrelas + ' ' + dificuldade.bioma, () => falar(AVISO_SEM_MISSOES, true), ' emBreve');
      }
      const completas = contarMissoesCompletas(dificuldade, missoesCompletas);
      return criarBotao(estrelas + ' ' + dificuldade.bioma + ' (' + completas + '/' + dificuldade.missoes.length + ')', () => mostrarMissoes(dificuldade));
    });
    botoes.push(criarBotao('Treino', () => entrarNaMissao(TREINO)));
    botoes.push(criarBotao('Voltar', voltarAoMenu));
    listaDoPai.replaceChildren(...botoes);
    falar(PERGUNTA_DA_DIFICULDADE);
  }

  // Missões de uma dificuldade: ✓ nas já completadas (dá para repetir)
  function mostrarMissoes(dificuldade) {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = dificuldade.missoes.map((missao) => {
      const estaCompleta = missoesCompletas.includes(missao.id);
      return criarBotao((estaCompleta ? '✓ ' : '') + missao.nome, () => entrarNaMissao(missao), estaCompleta ? ' completa' : '');
    });
    botoes.push(criarBotao('Voltar', mostrarDificuldades));
    listaDoPai.replaceChildren(...botoes);
    falar(PERGUNTA_DA_MISSAO);
  }

  // Tocar no balão termina de escrever o texto na hora
  // (os botões dentro do balão não contam: "Mais uma" tem que começar uma fala nova)
  balao.addEventListener('click', (evento) => {
    if (evento.target.closest('button')) return;
    letrasVisiveis = textoCompleto.length;
  });
  document.getElementById('botaoOutraDica').addEventListener('click', conversar);
  document.getElementById('botaoVoltarDaConversa').addEventListener('click', () => {
    mostrarLista();
    balao.hidden = true;
  });

  function fechar() {
    estaAberto = false;
    interfaceDoPai.hidden = true;
    balao.hidden = true;
    aoSair();
  }

  return {
    estaAberto: () => estaAberto,
    estaConversando: () => estaConversando,
    // O Pai fala enquanto o texto ainda está aparecendo no balão
    paiEstaFalando: () => estaAberto && !balao.hidden && letrasVisiveis < textoCompleto.length,

    abrir() {
      estaAberto = true;
      interfaceDoPai.hidden = false;
      listaDoPai.replaceChildren(...botoesDoMenu);
      mostrarLista();
      falar(SAUDACOES[indiceDaSaudacao]);
      indiceDaSaudacao = (indiceDaSaudacao + 1) % SAUDACOES.length;
    },

    // Fecha sem avisar (ex.: saiu da tela)
    esconder() {
      estaAberto = false;
      interfaceDoPai.hidden = true;
      balao.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      if (!estaAberto || balao.hidden) return;
      if (letrasVisiveis < textoCompleto.length) {
        letrasVisiveis = Math.min(textoCompleto.length, letrasVisiveis + LETRAS_POR_SEGUNDO * segundosDesdeUltimoQuadro);
        textoDoBalao.textContent = textoCompleto.slice(0, Math.floor(letrasVisiveis));
        return;
      }
      textoDoBalao.textContent = textoCompleto;
      // Aviso "em breve": some sozinho um tempo depois de terminar de escrever
      if (tempoAteEsconderOBalao === -1) tempoAteEsconderOBalao = TEMPO_DO_AVISO_NA_TELA;
      if (tempoAteEsconderOBalao > 0) {
        tempoAteEsconderOBalao -= segundosDesdeUltimoQuadro;
        if (tempoAteEsconderOBalao <= 0) balao.hidden = true;
      }
    },
  };
}
