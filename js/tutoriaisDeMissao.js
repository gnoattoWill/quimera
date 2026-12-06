// Guia das missões tutoriais (GDD 8.1, dados em missoes.js → TUTORIAIS).
// Mostra o passo atual na caixa do tutorial (a mesma do HUB, mais para baixo na missão)
// e confere se o jogador já fez o que o passo pede. Ao cumprir um passo, mostra
// "Muito bem!" e avisa a tela de missão (que conta o progresso e termina a missão no último).
import { STAMINA_MAXIMA, medirChanceDeAcerto } from './combate.js';

const TEMPO_DO_PARABENS = 1.2; // segundos com "Muito bem!" antes do próximo passo
const DISTANCIA_PARA_CHEGAR_PERTO = 2.5; // metros até o boneco

// aoCumprirPasso(): o jogador fez o passo atual
export function criarGuiaDoTutorial({ aoCumprirPasso }) {
  const caixa = document.getElementById('caixaDoTutorial');
  const texto = document.getElementById('textoDoTutorial');
  const dica = document.getElementById('dicaDoTutorial');
  const botao = document.getElementById('botaoDoTutorial');

  let passos = null; // passos da missão tutorial atual, ou null (missão normal)
  let indiceDoPasso = 0;
  let contagemDoPasso = 0; // quanto o jogador já fez do passo atual (metros, golpes...)
  let tempoDoParabens = 0; // > 0 enquanto mostra "Muito bem!"
  let ultimoX = 0; // posição do quadro anterior, para medir quanto andou
  let ultimoZ = 0;

  function mostrarPasso() {
    const passo = passos[indiceDoPasso];
    contagemDoPasso = 0;
    texto.textContent = passo.texto;
    dica.textContent = passo.dica;
    caixa.classList.remove('entrando');
    void caixa.offsetWidth; // reinicia a animação de entrada
    caixa.classList.add('entrando');
  }

  // Soma ao passo atual, se ele for desse tipo; completo, comemora e avisa a missão
  function contar(verificacao, quanto = 1) {
    if (!passos || tempoDoParabens > 0 || indiceDoPasso >= passos.length) return;
    const passo = passos[indiceDoPasso];
    if (passo.verificacao !== verificacao) return;
    contagemDoPasso += quanto;
    if (contagemDoPasso < passo.quantidade) return;
    indiceDoPasso += 1;
    texto.textContent = indiceDoPasso >= passos.length ? 'Tutorial completo!' : 'Muito bem!';
    dica.textContent = '';
    tempoDoParabens = TEMPO_DO_PARABENS;
    aoCumprirPasso();
  }

  return {
    // Começo da missão: liga o guia só nas missões tutoriais
    comecar(missao, posicaoDoJogador) {
      passos = missao.tipo === 'tutorial' ? missao.passos : null;
      caixa.classList.toggle('naMissao', Boolean(passos));
      if (!passos) return;
      indiceDoPasso = 0;
      tempoDoParabens = 0;
      ultimoX = posicaoDoJogador.x;
      ultimoZ = posicaoDoJogador.z;
      botao.hidden = true;
      caixa.hidden = false;
      mostrarPasso();
    },

    parar() {
      if (!passos) return;
      passos = null;
      caixa.hidden = true;
      caixa.classList.remove('naMissao');
    },

    // A cada quadro: confere andar, chegar perto e stamina; passa de passo depois do "Muito bem!"
    atualizar(segundosDoQuadro, posicaoDoJogador, combate, bonecos) {
      if (!passos) return;
      if (tempoDoParabens > 0) {
        tempoDoParabens -= segundosDoQuadro;
        if (tempoDoParabens <= 0) {
          if (indiceDoPasso < passos.length) mostrarPasso();
          else caixa.hidden = true;
        }
      }
      const andou = Math.hypot(posicaoDoJogador.x - ultimoX, posicaoDoJogador.z - ultimoZ);
      ultimoX = posicaoDoJogador.x;
      ultimoZ = posicaoDoJogador.z;
      if (andou > 0) contar('andar', andou);
      for (const boneco of bonecos) {
        if (Math.hypot(boneco.x - posicaoDoJogador.x, boneco.z - posicaoDoJogador.z) < DISTANCIA_PARA_CHEGAR_PERTO) {
          contar('chegarPerto');
          break;
        }
      }
      if (medirChanceDeAcerto(combate) < 1) contar('cansar');
      if (combate.stamina >= STAMINA_MAXIMA) contar('descansar');
    },

    // Gestos e acontecimentos da missão (ver telaDeMissao.js)
    avisarGolpe(estaTravado) {
      contar('golpear');
      if (estaTravado) contar('golpearTravado');
    },
    avisarQueTravou: () => contar('travar'),
    avisarQueDestravou: () => contar('destravar'),
    avisarQueTrocouDeAlvo: () => contar('trocarAlvo'),
    avisarPinca: () => contar('pinca'),
    avisarQueMobMorreu: () => contar('derrotarMob'),
  };
}
