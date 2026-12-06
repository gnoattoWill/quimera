// Tutorial da primeira vez (GDD 5.4): pop-ups ensinando a andar pelo HUB e a interagir.
// Aparece no HUB depois do despertar, só se o save ainda não viu o tutorial.
// 1. "Trocar de lugar": avança sozinho quando o jogador vai para outro lugar do HUB.
// 2. "Interagir": avança quando o jogador toca num NPC (ou em "Entendi").
// No fim, avisa quem chamou (para gravar no save que o tutorial foi visto).

const TEMPO_DO_PARABENS = 1.2; // segundos mostrando "Muito bem!" antes do próximo passo

const PASSOS_DO_TUTORIAL = [
  {
    id: 'trocarDeLugar',
    texto: 'Arraste o dedo para os lados para girar e ir de um lugar a outro.',
    dica: 'Solte o dedo e a câmera para no lugar mais perto.',
    temBotao: false, // avança sozinho quando o jogador troca de lugar
  },
  {
    id: 'interagir',
    texto: 'Toque num personagem para falar com ele.',
    dica: 'Cada um ajuda com uma coisa diferente.',
    temBotao: true,
  },
];

export function criarTutorial({ aoTerminar }) {
  const caixa = document.getElementById('caixaDoTutorial');
  const texto = document.getElementById('textoDoTutorial');
  const dica = document.getElementById('dicaDoTutorial');
  const botao = document.getElementById('botaoDoTutorial');

  let indiceDoPasso = -1; // -1 = tutorial desligado
  let tempoDoParabens = 0; // > 0 enquanto mostra "Muito bem!"

  function mostrarPasso(indice) {
    indiceDoPasso = indice;
    const passo = PASSOS_DO_TUTORIAL[indice];
    texto.textContent = passo.texto;
    dica.textContent = passo.dica;
    botao.hidden = !passo.temBotao;
    caixa.hidden = false;
    // Reinicia a animação de entrada da caixa
    caixa.classList.remove('entrando');
    void caixa.offsetWidth;
    caixa.classList.add('entrando');
  }

  function avancar() {
    if (indiceDoPasso + 1 < PASSOS_DO_TUTORIAL.length) {
      mostrarPasso(indiceDoPasso + 1);
    } else {
      indiceDoPasso = -1;
      caixa.hidden = true;
      aoTerminar();
    }
  }

  botao.addEventListener('click', avancar);

  return {
    estaAtivo: () => indiceDoPasso >= 0,

    comecar() {
      tempoDoParabens = 0;
      mostrarPasso(0);
    },

    // Chamado a cada quadro
    atualizar(segundosDesdeUltimoQuadro) {
      if (indiceDoPasso < 0 || tempoDoParabens <= 0) return;
      tempoDoParabens -= segundosDesdeUltimoQuadro;
      if (tempoDoParabens <= 0) avancar();
    },

    // O jogador foi para outro lugar do HUB: se o passo atual era ensinar isso, foi cumprido
    avisarQueTrocouDeLugar() {
      if (indiceDoPasso < 0 || tempoDoParabens > 0 || PASSOS_DO_TUTORIAL[indiceDoPasso].id !== 'trocarDeLugar') return;
      texto.textContent = 'Muito bem!';
      dica.textContent = '';
      tempoDoParabens = TEMPO_DO_PARABENS;
    },

    // O jogador interagiu com algo (ex.: falou com um NPC): se o passo atual era
    // ensinar a interagir, ele foi cumprido
    avisarQueInteragiu() {
      if (indiceDoPasso >= 0 && PASSOS_DO_TUTORIAL[indiceDoPasso].id === 'interagir') avancar();
    },

    // Esconde a caixa por um tempo (ex.: enquanto o menu de um NPC está aberto), sem perder o passo
    pausar(estaPausado) {
      if (indiceDoPasso >= 0) caixa.hidden = estaPausado;
    },

    // Esconde sem terminar (ex.: saiu da tela no meio do tutorial)
    esconder() {
      indiceDoPasso = -1;
      caixa.hidden = true;
    },
  };
}
