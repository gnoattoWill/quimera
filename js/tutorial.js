// Tutorial da primeira vez (GDD 5.4): pop-ups ensinando a andar e a interagir.
// Aparece no HUB depois do despertar, só se o save ainda não viu o tutorial.
// 1. "Andar": some sozinho quando o jogador anda alguns metros.
// 2. "Interagir": o jogador toca em "Entendi".
// No fim, avisa quem chamou (para gravar no save que o tutorial foi visto).

const DISTANCIA_PARA_APRENDER_A_ANDAR = 3; // metros andados
const TEMPO_DO_PARABENS = 1.2; // segundos mostrando "Muito bem!" antes do próximo passo

const PASSOS_DO_TUTORIAL = [
  {
    id: 'andar',
    texto: 'Arraste o dedo em qualquer lugar da tela para andar.',
    dica: 'O controle aparece onde o dedo encostar.',
    temBotao: false, // avança sozinho quando o jogador anda
  },
  {
    id: 'interagir',
    texto: 'Toque rápido para interagir com objetos e pessoas.',
    dica: 'É assim que você vai falar com o Pai.',
    temBotao: true,
  },
];

export function criarTutorial({ aoTerminar }) {
  const caixa = document.getElementById('caixaDoTutorial');
  const texto = document.getElementById('textoDoTutorial');
  const dica = document.getElementById('dicaDoTutorial');
  const botao = document.getElementById('botaoDoTutorial');

  let indiceDoPasso = -1; // -1 = tutorial desligado
  let distanciaAndada = 0;
  let tempoDoParabens = 0; // > 0 enquanto mostra "Muito bem!"
  let ultimaPosicaoX = 0;
  let ultimaPosicaoZ = 0;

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

    comecar(posicaoDoJogador) {
      distanciaAndada = 0;
      tempoDoParabens = 0;
      ultimaPosicaoX = posicaoDoJogador.x;
      ultimaPosicaoZ = posicaoDoJogador.z;
      mostrarPasso(0);
    },

    // Chamado a cada quadro com a posição do jogador
    atualizar(segundosDesdeUltimoQuadro, posicaoDoJogador) {
      if (indiceDoPasso < 0) return;

      if (tempoDoParabens > 0) {
        tempoDoParabens -= segundosDesdeUltimoQuadro;
        if (tempoDoParabens <= 0) avancar();
        return;
      }

      if (PASSOS_DO_TUTORIAL[indiceDoPasso].id === 'andar') {
        distanciaAndada += Math.hypot(posicaoDoJogador.x - ultimaPosicaoX, posicaoDoJogador.z - ultimaPosicaoZ);
        if (distanciaAndada >= DISTANCIA_PARA_APRENDER_A_ANDAR) {
          texto.textContent = 'Muito bem!';
          dica.textContent = '';
          tempoDoParabens = TEMPO_DO_PARABENS;
        }
      }
      ultimaPosicaoX = posicaoDoJogador.x;
      ultimaPosicaoZ = posicaoDoJogador.z;
    },

    // O jogador interagiu com algo (ex.: falou com o Pai): se o passo atual era
    // ensinar a interagir, ele foi cumprido
    avisarQueInteragiu() {
      if (indiceDoPasso >= 0 && PASSOS_DO_TUTORIAL[indiceDoPasso].id === 'interagir') avancar();
    },

    // Esconde a caixa por um tempo (ex.: enquanto o menu do Pai está aberto), sem perder o passo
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
