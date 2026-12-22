// A loja da ilha do vendedor (versão 1.0.59, vendedor.js; GDD 9.0.59). Ocupa a parte de baixo da tela, com a
// barraca à vista em cima; o jogo espera. Tocar numa coisa a escolhe (a roupa aparece nele); "Comprar" leva.
import { COISAS_DO_VENDEDOR, lerImpedimento } from './vendedor.js';
import { contarPerolasLivres } from './perolas.js';

// aoEscolher(coisa); aoComprar(coisa): devolve se comprou; aoFechar()
export function criarTelaDoVendedor({ aoEscolher, aoComprar, aoFechar }) {
  const tela = document.getElementById('telaDoVendedor');
  const fala = document.getElementById('falaDoVendedor');
  const perolas = document.getElementById('perolasNoVendedor');
  const botaoDeComprar = document.getElementById('botaoComprarDoVendedor');
  const lista = document.getElementById('coisasDoVendedor');
  let combate = null;
  let escolhida = null;

  const cartoes = COISAS_DO_VENDEDOR.map((coisa) => {
    const cartao = document.createElement('button');
    cartao.type = 'button';
    cartao.className = 'cartaoDaDecoracao';
    const nome = document.createElement('strong');
    nome.textContent = coisa.nome;
    const situacao = document.createElement('small');
    cartao.append(nome, situacao);
    cartao.addEventListener('click', () => {
      escolhida = coisa;
      fala.textContent = coisa.efeito;
      aoEscolher(coisa);
      mostrar();
    });
    lista.appendChild(cartao);
    return { coisa, cartao, situacao };
  });

  function mostrar() {
    perolas.textContent = String(contarPerolasLivres());
    for (const { coisa, cartao, situacao } of cartoes) {
      cartao.classList.toggle('escolhida', coisa === escolhida);
      const impedimento = lerImpedimento(coisa, combate);
      if (impedimento && impedimento !== 'Faltam pérolas') {
        situacao.textContent = impedimento;
        continue;
      }
      const icone = document.createElement('i');
      icone.className = 'iconeDePerola';
      situacao.replaceChildren(icone, String(coisa.preco));
    }
    const impedimento = escolhida && lerImpedimento(escolhida, combate);
    botaoDeComprar.hidden = !escolhida;
    botaoDeComprar.disabled = Boolean(impedimento);
    botaoDeComprar.textContent = impedimento ?? 'Comprar';
  }

  botaoDeComprar.addEventListener('click', () => {
    if (!escolhida || !aoComprar(escolhida)) return;
    fala.textContent = escolhida.lugarDoCorpo ? 'Ficou lindo em você!' : 'Ótima escolha! Vale até o fim da partida.';
    mostrar();
  });
  document.getElementById('botaoFecharVendedor').addEventListener('click', () => {
    tela.hidden = true;
    aoFechar();
  });

  return {
    estaAberta: () => !tela.hidden,
    abrir(combateDeAgora, saudacao) {
      combate = combateDeAgora;
      escolhida = null;
      fala.textContent = saudacao;
      tela.hidden = false;
      mostrar();
    },
    fechar() {
      tela.hidden = true;
    },
  };
}
