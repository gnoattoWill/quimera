// Tela do catálogo (versão 1.0.40, GDD 9.0.39). No hub, a opção "Catálogo" da barra do menu
// abre a caixa com duas abas (Bichos e Chefes) de cartões; tocar num cartão aberto mostra a ficha,
// com o modelo girando. A terceira são as conquistas (marcos.js; versão 1.3.1: ficavam na loja da
// decoração). O jogo para enquanto ela está aberta.
import {
  BICHOS_DO_CATALOGO, CHEFES_DO_CATALOGO, TOTAL_DO_CATALOGO, bichoFoiVisto, bichoEstaAberto, chefeEstaAberto,
  contarCapturas, contarDescobertos, lerFeitosContraOChefe,
} from './catalogo.js';
import { MARCOS, marcoFoiCumprido } from './marcos.js';
import { criarRetratos } from './retratosDoCatalogo.js';
import { escreverTempoCurto } from './tempoDaPartida.js';

const LADO_DO_RETRATO = 256; // pixels
const LADO_DA_FICHA = 512;
const ABA_DAS_CONQUISTAS = 2;

export function criarTelaDoCatalogo({ renderizador, aoTocar }) {
  const achar = (id) => document.getElementById(id);
  const tela = achar('telaDoCatalogo');
  const abas = [achar('abaDosBichos'), achar('abaDosChefes'), achar('abaDosMarcos')];
  const lista = achar('listaDoCatalogo');
  const listaDeMarcos = achar('listaDeMarcos');
  const ficha = achar('fichaDoCatalogo');
  const textoDaFicha = achar('textoDaFicha');
  const canvasDaFicha = achar('modeloDaFicha');
  const botaoDeFechar = achar('botaoFecharCatalogo');
  canvasDaFicha.width = canvasDaFicha.height = LADO_DA_FICHA;
  let retratos = null; // criado na primeira vez que abre
  let abaAtual = 0;
  let fichaAberta = null; // o id do modelo
  let tempoDaFicha = 0;
  const retratosPorFazer = []; // um por quadro, para não travar

  const cartoes = [];
  for (const [aba, itens] of [BICHOS_DO_CATALOGO, CHEFES_DO_CATALOGO].entries()) {
    for (const item of itens) {
      const cartao = document.createElement('button');
      cartao.type = 'button';
      cartao.className = 'cartaoDoCatalogo';
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = LADO_DO_RETRATO;
      const nome = document.createElement('strong');
      const situacao = document.createElement('small');
      cartao.append(canvas, nome, situacao);
      cartao.addEventListener('click', () => {
        if (!estaAberto(aba, item)) return;
        aoTocar();
        abrirFicha(aba, item);
      });
      lista.appendChild(cartao);
      cartoes.push({ aba, item, cartao, canvas, nome, situacao, retratoFeito: null });
    }
  }
  const estaAberto = (aba, item) => (aba === 0 ? bichoEstaAberto(item.id) : chefeEstaAberto(item.chave));

  function mostrarAba(aba) {
    abaAtual = aba;
    fichaAberta = null;
    ficha.hidden = true;
    lista.hidden = aba === ABA_DAS_CONQUISTAS;
    listaDeMarcos.hidden = !lista.hidden;
    botaoDeFechar.textContent = 'Fechar';
    abas.forEach((botao, i) => botao.classList.toggle('escolhida', i === aba));
    const cumpridos = MARCOS.filter(({ id }) => marcoFoiCumprido(id)).length;
    achar('descobertosDoCatalogo').textContent = aba === ABA_DAS_CONQUISTAS ? 'Conquistas: ' + cumpridos + ' de ' + MARCOS.length
      : 'Descobertos: ' + contarDescobertos() + ' de ' + TOTAL_DO_CATALOGO;
    retratosPorFazer.length = 0;
    if (aba === ABA_DAS_CONQUISTAS) mostrarMarcos();
    for (const dados of cartoes) {
      const { item, cartao, nome, situacao } = dados;
      cartao.hidden = dados.aba !== aba;
      if (cartao.hidden) continue;
      const aberto = estaAberto(aba, item);
      const visto = aberto || (aba === 0 && bichoFoiVisto(item.id));
      cartao.classList.toggle('fechado', !aberto);
      nome.textContent = visto ? item.nome : '???';
      situacao.textContent = aberto ? 'Toque para ver' : aba === 1 ? 'Vença para abrir' : visto ? 'Capture para abrir' : 'Ainda não encontrado';
      const retratoCerto = visto ? 'colorido' : 'silhueta';
      if (dados.retratoFeito !== retratoCerto) retratosPorFazer.push([dados, retratoCerto]);
    }
    lista.scrollTop = 0;
  }

  // Primeiro os que faltam, com o quanto já foi feito
  function mostrarMarcos() {
    listaDeMarcos.replaceChildren();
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
        linha.append(texto);
        if (cumprido) {
          const certo = document.createElement('b');
          certo.textContent = '✓';
          linha.append(certo);
        }
        listaDeMarcos.appendChild(linha);
      }
    }
    listaDeMarcos.scrollTop = 0;
  }

  // Um pedaço da ficha: título e texto
  function escrever(marca, texto, titulo = '') {
    const elemento = document.createElement(marca);
    if (titulo) {
      const forte = document.createElement('b');
      forte.textContent = titulo + ' ';
      elemento.appendChild(forte);
    }
    elemento.append(texto);
    textoDaFicha.appendChild(elemento);
  }
  function abrirFicha(aba, item) {
    fichaAberta = item.id;
    tempoDaFicha = 0;
    textoDaFicha.replaceChildren();
    escrever('h3', item.nome);
    if (aba === 0) {
      escrever('p', item.contra, 'Contra você:');
      escrever('p', item.naMao, 'Na sua mão:');
      escrever('p', item.jogado, 'Jogado:');
      escrever('p', String(contarCapturas(item.id)), 'Capturados:');
    } else {
      const { vezes, melhorTempo } = lerFeitosContraOChefe(item.chave);
      escrever('p', item.ilha, 'Onde vive:');
      escrever('p', '', 'Ataques e avisos:');
      const ataques = document.createElement('ul');
      for (const [ataque, aviso] of item.ataques) {
        const linha = document.createElement('li');
        const forte = document.createElement('b');
        forte.textContent = ataque;
        linha.append(forte, ': ' + aviso);
        ataques.appendChild(linha);
      }
      textoDaFicha.appendChild(ataques);
      escrever('p', item.dica, 'Dica:');
      escrever('p', String(vezes), 'Vitórias:');
      escrever('p', melhorTempo === null ? '—' : escreverTempoCurto(melhorTempo), 'Melhor tempo:');
    }
    retratos.desenharGirando(fichaAberta, canvasDaFicha, 0);
    lista.hidden = true;
    ficha.hidden = false;
    ficha.scrollTop = 0;
    botaoDeFechar.textContent = 'Voltar';
  }

  function fechar() {
    tela.hidden = true;
    fichaAberta = null;
  }

  abas.forEach((botao, i) => botao.addEventListener('click', () => {
    aoTocar();
    mostrarAba(i);
  }));
  botaoDeFechar.addEventListener('click', () => {
    if (fichaAberta) mostrarAba(abaAtual);
    else fechar();
  });

  return {
    estaAberta: () => !tela.hidden,
    // A cada quadro com ela aberta, antes de o jogo desenhar
    atualizar(segundos) {
      if (fichaAberta) {
        tempoDaFicha += segundos;
        retratos.desenharGirando(fichaAberta, canvasDaFicha, tempoDaFicha);
        return;
      }
      const proximo = retratosPorFazer.shift();
      if (!proximo) return;
      const [dados, retratoCerto] = proximo;
      retratos.desenharRetrato(dados.item.id, dados.canvas, retratoCerto === 'silhueta');
      dados.retratoFeito = retratoCerto;
    },
    abrir() {
      retratos ??= criarRetratos(renderizador);
      tela.hidden = false;
      mostrarAba(0);
    },
    fechar,
  };
}
