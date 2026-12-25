// A loja da ilha do vendedor (versão 1.0.59, vendedor.js; GDD 9.0.59). Ocupa a parte de baixo da tela, com a
// barraca à vista em cima; o jogo espera. Tocar numa coisa a escolhe; "Comprar" leva.
import { COISAS_DO_VENDEDOR, FALTAM_MOEDAS, lerImpedimento } from './vendedor.js';
import { lerSaldo } from './carteira.js';
import { criarIcone } from './iconesDosPremios.js';

// aoEscolher(); aoComprar(coisa): devolve se comprou; aoFechar()
export function criarTelaDoVendedor({ aoEscolher, aoComprar, aoFechar }) {
  const tela = document.getElementById('telaDoVendedor');
  const fala = document.getElementById('falaDoVendedor');
  const moedas = document.getElementById('moedasNoVendedor');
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
      aoEscolher();
      mostrar();
    });
    lista.appendChild(cartao);
    return { coisa, cartao, situacao };
  });

  function mostrar() {
    moedas.textContent = String(lerSaldo('moedas'));
    for (const { coisa, cartao, situacao } of cartoes) {
      cartao.classList.toggle('escolhida', coisa === escolhida);
      const impedimento = lerImpedimento(coisa, combate);
      if (impedimento && impedimento !== FALTAM_MOEDAS) {
        situacao.textContent = impedimento;
        continue;
      }
      situacao.replaceChildren(criarIcone('moedas'), String(coisa.preco));
    }
    const impedimento = escolhida && lerImpedimento(escolhida, combate);
    botaoDeComprar.hidden = !escolhida;
    botaoDeComprar.disabled = Boolean(impedimento);
    botaoDeComprar.textContent = impedimento ?? 'Comprar';
  }

  botaoDeComprar.addEventListener('click', () => {
    if (!escolhida || !aoComprar(escolhida)) return;
    fala.textContent = escolhida.agradece;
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
