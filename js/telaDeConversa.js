// Conversa com os moradores (versão 1.0.41, etapa R8). Perto de um deles aparece o botão "Conversar";
// a caixa mostra uma fala por vez e o jogo espera enquanto ela está aberta.
import { montarConversa, registrarConversa } from './moradores.js';

// aoFalar(id): começou uma fala (som e a cabeça balançando); aoFechar()
export function criarTelaDeConversa({ aoFalar, aoFechar }) {
  const tela = document.getElementById('telaDeConversa');
  const botaoDeAbrir = document.getElementById('botaoConversar');
  const nome = document.getElementById('nomeDoMorador');
  const texto = document.getElementById('falaDoMorador');
  const botaoDeSeguir = document.getElementById('botaoSeguirConversa');
  let morador = null; // o que está perto
  let falas = [];
  let indice = 0;

  function mostrarFala() {
    texto.textContent = falas[indice];
    botaoDeSeguir.textContent = indice === falas.length - 1 ? 'Tchau!' : 'Continuar';
    aoFalar(morador.id);
  }
  function fechar() {
    tela.hidden = true;
    botaoDeAbrir.hidden = true;
  }

  botaoDeAbrir.addEventListener('click', () => {
    if (!morador) return;
    falas = montarConversa(morador.id);
    registrarConversa(morador.id);
    indice = 0;
    nome.textContent = morador.nome;
    botaoDeAbrir.hidden = true;
    tela.hidden = false;
    mostrarFala();
  });
  botaoDeSeguir.addEventListener('click', () => {
    indice += 1;
    if (indice < falas.length) {
      mostrarFala();
      return;
    }
    fechar();
    aoFechar();
  });

  return {
    estaAberta: () => !tela.hidden,
    // moradorPerto: null esconde o botão
    mostrarBotao(moradorPerto) {
      morador = moradorPerto;
      if (botaoDeAbrir.hidden === Boolean(morador)) botaoDeAbrir.hidden = !morador;
    },
    fechar,
  };
}
