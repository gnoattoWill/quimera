// O papel do bilhete (versão 1.0.43, etapa R9): abre os novos, ou os já lidos para reler. O jogo espera.
import { lerTextoDoBilhete, marcarBilheteLido } from './historia.js';

export function criarTelaDeBilhetes({ aoAbrir, aoFechar }) {
  const tela = document.getElementById('telaDeBilhetes');
  const texto = document.getElementById('textoDoBilhete');
  const conta = document.getElementById('contaDosBilhetes');
  const botaoAnterior = document.getElementById('botaoBilheteAnterior');
  const botaoProximo = document.getElementById('botaoProximoBilhete');
  let ids = [];
  let indice = 0;

  function mostrar() {
    texto.textContent = lerTextoDoBilhete(ids[indice]);
    marcarBilheteLido(ids[indice]);
    conta.textContent = ids.length > 1 ? (indice + 1) + ' de ' + ids.length : '';
    botaoAnterior.hidden = ids.length < 2;
    botaoAnterior.disabled = indice === 0;
    botaoProximo.hidden = ids.length < 2;
    botaoProximo.disabled = indice === ids.length - 1;
    aoAbrir();
  }
  const andar = (passo) => {
    indice = Math.min(ids.length - 1, Math.max(0, indice + passo));
    mostrar();
  };
  const fechar = () => { tela.hidden = true; };
  botaoAnterior.addEventListener('click', () => andar(-1));
  botaoProximo.addEventListener('click', () => andar(1));
  document.getElementById('botaoGuardarBilhete').addEventListener('click', () => {
    // Os que ele não chegou a abrir continuam novos
    fechar();
    aoFechar();
  });

  return {
    estaAberta: () => !tela.hidden,
    abrir(lista, comeco = 0) {
      if (lista.length === 0) return;
      ids = lista;
      indice = comeco;
      tela.hidden = false;
      mostrar();
    },
    fechar,
  };
}
