// Loja da decoração (versão 1.0.46, etapa R10; GDD 9.0.45). Abre pelo botão "Decorar" da conversa com a
// Lontra (a ilha) ou de dentro da casa (o quarto, versão 1.0.53). Ocupa a metade de baixo da tela: em cima, a câmera mostra o lugar escolhido e o enfeite
// aparece na hora, mesmo antes de comprar (fechou sem comprar, some). Na outra aba, os marcos que
// dão pérolas. O jogo espera enquanto ela está aberta.
import { foiComprado, lerMontado, montarDecoracao } from './decoracao.js';
import { contarPerolasLivres, escreverPerolas } from './perolas.js';
import { MARCOS, marcoFoiCumprido } from './marcos.js';

// aoMostrar(lugar, id): põe o enfeite na ilha (sem guardar); aoComprar(), aoTocar(): sons;
// aoFechar(): volta a ilha ao que está guardado
export function criarTelaDeDecoracao({ aoMostrar, aoComprar, aoTocar, aoFechar }) {
  const achar = (id) => document.getElementById(id);
  const tela = achar('telaDeDecoracao');
  const abas = [achar('abaDeDecorar'), achar('abaDosMarcos')];
  const paginas = [achar('lojaDaDecoracao'), achar('listaDeMarcos')];
  const perolasDaLoja = achar('perolasDaLoja').querySelector('span');
  const botoesDosLugares = achar('lugaresDaDecoracao');
  const cartoes = achar('opcoesDaDecoracao');
  const botaoDeComprar = achar('botaoComprarDecoracao');
  let lugares = []; // os da ilha ou os do quarto (versão 1.0.53)
  let lugar = null;
  let escolhida = null; // o id da opção à mostra (null: nada)

  function criarBotaoDoLugar(este) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = este.nome;
    botao.addEventListener('click', () => {
      aoTocar();
      escolherLugar(este);
    });
    return botao;
  }

  function escolherLugar(novo) {
    // O que estava só à mostra volta ao que é dele
    aoMostrar(lugar.id, lerMontado(lugar.id));
    lugar = novo;
    escolhida = lerMontado(lugar.id);
    mostrarLoja();
  }
  function escolherOpcao(id) {
    escolhida = id;
    if (foiComprado(id)) montarDecoracao(lugar.id, id); // já é dele: troca na hora, de graça
    aoMostrar(lugar.id, id);
    aoTocar();
    mostrarLoja();
  }

  function mostrarLoja() {
    const livres = contarPerolasLivres();
    perolasDaLoja.textContent = String(livres);
    [...botoesDosLugares.children].forEach((botao, i) => botao.classList.toggle('escolhida', lugares[i] === lugar));
    cartoes.replaceChildren();
    cartoes.classList.toggle('emDuasLinhas', lugar.opcoes.length > 4);
    const montado = lerMontado(lugar.id);
    for (const { id, nome, preco } of [{ id: null, nome: lugar.semNada, preco: 0 }, ...lugar.opcoes]) {
      const cartao = document.createElement('button');
      cartao.type = 'button';
      cartao.className = 'cartaoDaDecoracao';
      cartao.classList.toggle('escolhida', id === escolhida);
      const titulo = document.createElement('strong');
      titulo.textContent = nome;
      const situacao = document.createElement('small');
      if (id === montado) situacao.textContent = 'Usando';
      else if (id === null) situacao.textContent = 'Grátis';
      else if (foiComprado(id)) situacao.textContent = 'É seu';
      else {
        const icone = document.createElement('i');
        icone.className = 'iconeDePerola';
        situacao.append(icone, String(preco));
      }
      cartao.append(titulo, situacao);
      cartao.addEventListener('click', () => escolherOpcao(id));
      cartoes.appendChild(cartao);
    }
    // Só aparece com um enfeite ainda não comprado à mostra
    const opcao = lugar.opcoes.find(({ id }) => id === escolhida);
    const estaAVenda = Boolean(opcao) && !foiComprado(escolhida);
    botaoDeComprar.hidden = !estaAVenda;
    if (!estaAVenda) return;
    const faltam = opcao.preco - livres;
    botaoDeComprar.disabled = faltam > 0;
    botaoDeComprar.textContent = faltam > 0 ? (faltam === 1 ? 'Falta ' : 'Faltam ') + escreverPerolas(faltam) : 'Comprar';
  }

  // Primeiro os que faltam, com o quanto já foi feito
  function mostrarMarcos() {
    const lista = paginas[1];
    lista.replaceChildren();
    const daOnda = document.createElement('div');
    daOnda.className = 'linhaDoMarco';
    daOnda.innerHTML = '<span>Vença uma onda<small>Vale sempre</small></span><b>+1<i class="iconeDePerola"></i></b>';
    lista.appendChild(daOnda);
    for (const cumprido of [false, true]) {
      for (const marco of MARCOS) {
        if (marcoFoiCumprido(marco.id) !== cumprido) continue;
        const linha = document.createElement('div');
        linha.className = 'linhaDoMarco' + (cumprido ? ' cumprido' : '');
        const texto = document.createElement('span');
        texto.textContent = marco.nome;
        if (!cumprido && marco.meta > 1) {
          const quanto = document.createElement('small');
          quanto.textContent = Math.min(marco.medir(), marco.meta) + ' de ' + marco.meta;
          texto.appendChild(quanto);
        }
        const premio = document.createElement('b');
        const icone = document.createElement('i');
        icone.className = 'iconeDePerola';
        premio.append(cumprido ? '✓' : '+' + marco.perolas, icone);
        linha.append(texto, premio);
        lista.appendChild(linha);
      }
    }
    lista.scrollTop = 0;
  }

  function mostrarAba(aba) {
    abas.forEach((botao, i) => botao.classList.toggle('escolhida', i === aba));
    paginas.forEach((pagina, i) => { pagina.hidden = i !== aba; });
    if (aba === 0) mostrarLoja();
    else mostrarMarcos();
  }
  abas.forEach((botao, i) => botao.addEventListener('click', () => {
    aoTocar();
    mostrarAba(i);
  }));
  botaoDeComprar.addEventListener('click', () => {
    if (!montarDecoracao(lugar.id, escolhida)) return;
    aoComprar();
    mostrarLoja();
  });
  function fechar() {
    tela.hidden = true;
    document.body.classList.remove('naLoja');
  }
  achar('botaoFecharDecoracao').addEventListener('click', () => {
    fechar();
    aoFechar();
  });

  return {
    estaAberta: () => !tela.hidden,
    lerEnquadre: () => lugar.enquadre,
    // Os lugares à venda (decoracao.js e roupas.js)
    abrir(lugaresDaVez, nomeDaAba = 'Decorar') {
      abas[0].textContent = nomeDaAba;
      lugares = lugaresDaVez;
      botoesDosLugares.replaceChildren(...lugares.map(criarBotaoDoLugar));
      tela.hidden = false;
      document.body.classList.add('naLoja'); // esconde o HUD: só a ilha e a loja
      lugar = lugares[0];
      escolhida = lerMontado(lugar.id);
      mostrarAba(0);
    },
    fechar,
  };
}

// ---------- Aviso de pérola ganha ----------

const TEMPO_DO_AVISO = 3.4; // segundos

// { mostrar(ganhos), passarTempo(segundos), mostrarProximo(), esconder() }: um aviso por vez; muitos de uma vez (save de
// antes da R10) viram um só
export function criarAvisoDePerola(aoAparecer) {
  const aviso = document.getElementById('avisoDePerola');
  const titulo = aviso.querySelector('strong');
  const motivo = aviso.querySelector('small');
  const fila = [];
  let tempo = 0;

  return {
    mostrar(ganhos) {
      if (ganhos.length === 0) return;
      const total = ganhos.reduce((soma, ganho) => soma + ganho.perolas, 0);
      if (ganhos.length > 2) fila.push([total, 'Pelo que você já fez! Gaste na ostra ou decorando a casa.']);
      else for (const ganho of ganhos) fila.push([ganho.perolas, ganho.nome]);
    },
    // Todo quadro, até nas cenas e com telas abertas: o aviso some na hora certa
    passarTempo(segundos) {
      if (tempo <= 0) return;
      tempo -= segundos;
      if (tempo <= 0) aviso.hidden = true;
    },
    // Só quando nada importante está na tela
    mostrarProximo() {
      if (tempo > 0 || fila.length === 0) return;
      const [quantas, nome] = fila.shift();
      titulo.textContent = '+' + escreverPerolas(quantas) + '!';
      motivo.textContent = nome;
      aviso.hidden = false;
      tempo = TEMPO_DO_AVISO;
      aoAparecer();
    },
    // Fim da partida: o que ainda está na fila aparece na próxima
    esconder() {
      aviso.hidden = true;
      tempo = 0;
    },
  };
}
