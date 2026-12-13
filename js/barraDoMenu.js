// Barrinha do menu da missão (versão 0.20.32, decisão do dono): uma alça pequena embaixo da
// tela. Parada um tempo, ela quase some (fica bem apagada, mas continua tocável). Tocar nela
// abre a fileira com Inventário, Mapa, Configurações e Voltar ao HUB; sem uso, a fileira fecha
// sozinha. Inventário, Mapa e Configurações abrem um painel que pausa o jogo (telaDeMissao.js
// pergunta estaComPainelAberto). Voltar ao HUB abre a pergunta de sempre ("Voltar e encerrar?").
// A alça e os botões seguram o toque: tocar neles não vira golpe nem joystick.
import { NOMES_DOS_ITENS } from './itens.js';
import { obterMiniaturaDoItem } from './miniaturasDosItens.js';
import { QUALIDADES_GRAFICAS, obterQualidadeGrafica, definirQualidadeGrafica } from './configuracoes.js';

const TEMPO_ATE_APAGAR = 3000; // ms parada até a alça ficar apagada
const TEMPO_ATE_FECHAR_A_FILEIRA = 5000; // ms aberta sem tocar em nada até fechar sozinha

// lerColeta(): { idDoItem: quantidade } pego nesta missão; lerInventario(): o do save;
// desenharMapaGrande(canvas): desenha o mapa (devolve false se o lugar não tem mapa);
// aoPedirVoltar(): abre a pergunta de voltar ao HUB
export function criarBarraDoMenu({ lerColeta, lerInventario, desenharMapaGrande, aoPedirVoltar }) {
  const barra = document.getElementById('barraDoMenu');
  const alca = document.getElementById('alcaDaBarraDoMenu');
  const painel = document.getElementById('painelDoMenu');
  const tituloDoPainel = document.getElementById('tituloDoPainelDoMenu');
  const partesDoPainel = {
    inventario: document.getElementById('conteudoDoInventario'),
    mapa: document.getElementById('conteudoDoMapa'),
    configuracoes: document.getElementById('conteudoDasConfiguracoes'),
  };
  const TITULOS = { inventario: 'Inventário', mapa: 'Mapa', configuracoes: 'Configurações' };
  let temporizadorDeApagar = 0;
  let temporizadorDeFechar = 0;

  // ---------- Alça e fileira ----------

  function acordar() {
    barra.classList.remove('apagada');
    clearTimeout(temporizadorDeApagar);
    clearTimeout(temporizadorDeFechar);
    if (barra.classList.contains('aberta')) {
      temporizadorDeFechar = setTimeout(fecharFileira, TEMPO_ATE_FECHAR_A_FILEIRA);
    } else {
      temporizadorDeApagar = setTimeout(() => barra.classList.add('apagada'), TEMPO_ATE_APAGAR);
    }
  }

  function abrirFileira() {
    barra.classList.add('aberta');
    acordar();
  }

  function fecharFileira() {
    barra.classList.remove('aberta');
    acordar();
  }

  // O toque na barra não chega no jogo (a entrada escuta o canvas, que fica por baixo)
  barra.addEventListener('pointerdown', (evento) => evento.stopPropagation());
  alca.addEventListener('click', () => {
    if (barra.classList.contains('aberta')) fecharFileira();
    else abrirFileira();
  });
  for (const botao of barra.querySelectorAll('[data-opcao]')) {
    botao.addEventListener('click', () => {
      const opcao = botao.dataset.opcao;
      fecharFileira();
      if (opcao === 'voltar') aoPedirVoltar();
      else abrirPainel(opcao);
    });
  }

  // ---------- Painel (pausa o jogo) ----------

  function abrirPainel(opcao) {
    tituloDoPainel.textContent = TITULOS[opcao];
    for (const [nome, parte] of Object.entries(partesDoPainel)) parte.hidden = nome !== opcao;
    if (opcao === 'inventario') montarInventario();
    if (opcao === 'configuracoes') montarConfiguracoes();
    painel.hidden = false;
    // O mapa só se desenha depois de o painel aparecer (o canvas precisa ter tamanho na tela)
    if (opcao === 'mapa') {
      const temMapa = desenharMapaGrande(document.getElementById('mapaGrande'));
      document.getElementById('avisoSemMapa').hidden = temMapa;
    }
  }

  function fecharPainel() {
    painel.hidden = true;
    acordar();
  }
  document.getElementById('botaoFecharPainelDoMenu').addEventListener('click', fecharPainel);

  // Duas listas: o que foi pego nesta missão (vai para o inventário ao voltar) e o inventário
  function montarInventario() {
    preencherListaDeItens(document.getElementById('listaDaColeta'), lerColeta(), 'Nada ainda.');
    preencherListaDeItens(document.getElementById('listaDoInventario'), lerInventario(), 'Vazio.');
  }

  function preencherListaDeItens(lista, itens, textoSeVazio) {
    const linhas = [];
    for (const [idDoItem, quantidade] of Object.entries(itens || {})) {
      if (!quantidade) continue;
      const linha = document.createElement('li');
      const imagem = obterMiniaturaDoItem(idDoItem);
      if (imagem) {
        const figura = document.createElement('img');
        figura.src = imagem;
        figura.alt = '';
        linha.append(figura);
      }
      const nome = document.createElement('span');
      nome.textContent = NOMES_DOS_ITENS[idDoItem] || idDoItem;
      const numero = document.createElement('b');
      numero.textContent = '×' + quantidade;
      linha.append(nome, numero);
      linhas.push(linha);
    }
    if (linhas.length === 0) {
      const vazio = document.createElement('li');
      vazio.className = 'vazio';
      vazio.textContent = textoSeVazio;
      linhas.push(vazio);
    }
    lista.replaceChildren(...linhas);
  }

  // Qualidade gráfica: três botões, o escolhido marcado
  function montarConfiguracoes() {
    const escolhida = obterQualidadeGrafica();
    const botoes = QUALIDADES_GRAFICAS.map((qualidade) => {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.textContent = qualidade.nome;
      botao.classList.toggle('escolhida', qualidade.id === escolhida);
      botao.addEventListener('click', () => {
        definirQualidadeGrafica(qualidade.id);
        montarConfiguracoes();
      });
      return botao;
    });
    document.getElementById('botoesDeQualidade').replaceChildren(...botoes);
  }

  return {
    // Começo da missão: a alça aparece (e depois apaga)
    mostrar() {
      barra.hidden = false;
      painel.hidden = true;
      barra.classList.remove('aberta');
      acordar();
    },
    // Fim da missão
    esconder() {
      clearTimeout(temporizadorDeApagar);
      clearTimeout(temporizadorDeFechar);
      barra.hidden = true;
      painel.hidden = true;
    },
    estaComPainelAberto() {
      return !painel.hidden;
    },
  };
}
