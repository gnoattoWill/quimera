// Tela de distribuir as pérolas (versão 1.0.35, GDD 9.0.33). Perto da ostra de casa aparece o botão
// "Melhorias"; ele abre a caixa com as melhorias (melhorias.js) e o jogo para enquanto ela está
// aberta. − tira e + põe; as pérolas tiradas voltam inteiras.
import { MELHORIAS, lerNivel, medirCustoDoProximo, podeSubir, podeDescer, mudarNivel, daParaMelhorar } from './melhorias.js';
import { contarPerolasGanhas, contarPerolasLivres, escreverPerolas } from './perolas.js';

// aoFechar(): a tela da fase aplica o que mudou. aoMudar(): som
export function criarTelaDeMelhorias({ aoFechar, aoMudar }) {
  const tela = document.getElementById('telaDeMelhorias');
  const botaoDeAbrir = document.getElementById('botaoMelhorias');
  const perolasLivres = document.getElementById('perolasLivres');
  const dica = document.getElementById('dicaDasPerolas');
  const lista = document.getElementById('listaDeMelhorias');

  const linhas = MELHORIAS.map((melhoria) => {
    const linha = document.createElement('div');
    linha.className = 'linhaDeMelhoria';
    linha.innerHTML = '<div class="textoDaMelhoria"><strong></strong><small></small><span class="niveisDaMelhoria"></span></div>'
      + '<button type="button" class="botaoDaMelhoria">−</button><button type="button" class="botaoDaMelhoria">+</button>';
    linha.querySelector('strong').textContent = melhoria.nome;
    linha.querySelector('small').textContent = melhoria.efeito;
    const custo = document.createElement('em');
    linha.querySelector('.textoDaMelhoria').appendChild(custo);
    const niveis = linha.querySelector('.niveisDaMelhoria');
    for (let i = 0; i < melhoria.custos.length; i++) niveis.appendChild(document.createElement('i'));
    const [menos, mais] = linha.querySelectorAll('button');
    menos.setAttribute('aria-label', 'Tirar de ' + melhoria.nome);
    mais.setAttribute('aria-label', 'Pôr em ' + melhoria.nome);
    menos.addEventListener('click', () => mudar(melhoria, -1));
    mais.addEventListener('click', () => mudar(melhoria, 1));
    lista.appendChild(linha);
    return { melhoria, niveis: [...niveis.children], custo, menos, mais };
  });

  function mudar(melhoria, quanto) {
    if (!mudarNivel(melhoria, quanto)) return;
    aoMudar(quanto);
    mostrarValores();
  }

  function mostrarValores() {
    perolasLivres.textContent = contarPerolasLivres();
    dica.textContent = contarPerolasGanhas() === 0
      ? 'Vença uma onda para ganhar 1 pérola.'
      : 'Você pode tirar e pôr de novo quando quiser.';
    for (const { melhoria, niveis, custo, menos, mais } of linhas) {
      const nivel = lerNivel(melhoria.id);
      niveis.forEach((bolinha, i) => bolinha.classList.toggle('cheia', i < nivel));
      const proximo = medirCustoDoProximo(melhoria);
      custo.textContent = proximo === null ? 'No máximo' : 'Custa ' + escreverPerolas(proximo);
      menos.disabled = !podeDescer(melhoria);
      mais.disabled = !podeSubir(melhoria);
    }
  }

  botaoDeAbrir.addEventListener('click', () => {
    mostrarValores();
    botaoDeAbrir.hidden = true;
    tela.hidden = false;
  });
  document.getElementById('botaoFecharMelhorias').addEventListener('click', () => {
    tela.hidden = true;
    aoFechar();
  });

  return {
    estaAberta: () => !tela.hidden,
    // A cada quadro: só mexe na página quando muda
    mostrarBotao(estaPerto) {
      if (botaoDeAbrir.hidden !== estaPerto) return;
      botaoDeAbrir.hidden = !estaPerto;
      if (estaPerto) botaoDeAbrir.classList.toggle('temPerolas', daParaMelhorar());
    },
    fechar() {
      tela.hidden = true;
      botaoDeAbrir.hidden = true;
    },
  };
}
