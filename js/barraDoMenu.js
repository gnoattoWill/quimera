// Barrinha do menu da missão (versão 0.20.32, decisão do dono): uma faixa embaixo da tela.
// Parada um tempo, ela quase some (fica bem apagada, mas continua tocável). Tocar nela abre a
// fileira com Inventário, Mapa, Configurações e Voltar ao HUB; sem uso, a fileira fecha sozinha.
// Inventário, Mapa e Configurações abrem DENTRO da barra, que cresce para cima (versão 0.20.34;
// antes era uma janela) e pausa o jogo (telaDeMissao.js pergunta estaComPainelAberto). Tocar no
// mesmo tópico (ou na alça) fecha. O inventário é uma grade de itens. Voltar ao HUB abre a
// pergunta de sempre ("Voltar e encerrar?").
// A alça e os botões seguram o toque: tocar neles não vira golpe nem joystick.
import { NOMES_DOS_ITENS } from './itens.js';
import { obterMiniaturaDoItem } from './miniaturasDosItens.js';
import { QUALIDADES_GRAFICAS, obterQualidadeGrafica, definirQualidadeGrafica } from './configuracoes.js';
import { TUTORIAIS, mostrarTutorial } from './tutoriais.js';

const TEMPO_ATE_APAGAR = 3000; // ms parada até a alça ficar apagada
const TEMPO_ATE_FECHAR_A_FILEIRA = 5000; // ms aberta sem tocar em nada até fechar sozinha

// lerColeta(): { idDoItem: quantidade } pego nesta missão; lerInventario(): o do save;
// desenharMapaGrande(canvas): desenha o mapa (devolve false se o lugar não tem mapa);
// aoPedirVoltar(): abre a pergunta de voltar ao HUB
export function criarBarraDoMenu({ lerColeta, lerInventario, desenharMapaGrande, aoPedirVoltar }) {
  const barra = document.getElementById('barraDoMenu');
  const alca = document.getElementById('alcaDaBarraDoMenu');
  const painel = document.getElementById('painelDaBarraDoMenu');
  const partesDoPainel = {
    inventario: document.getElementById('conteudoDoInventario'),
    mapa: document.getElementById('conteudoDoMapa'),
    configuracoes: document.getElementById('conteudoDasConfiguracoes'),
  };
  let topicoAberto = null;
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
    if (topicoAberto) fecharTopico();
    if (barra.classList.contains('aberta')) fecharFileira();
    else abrirFileira();
  });
  const botoesDasOpcoes = [...barra.querySelectorAll('[data-opcao]')];
  for (const botao of botoesDasOpcoes) {
    botao.addEventListener('click', () => {
      const opcao = botao.dataset.opcao;
      if (opcao === 'voltar') {
        fecharTopico();
        fecharFileira();
        aoPedirVoltar();
      } else if (topicoAberto === opcao) {
        fecharTopico();
      } else {
        abrirTopico(opcao);
      }
    });
  }

  // ---------- Tópico aberto dentro da barra (pausa o jogo) ----------

  function abrirTopico(opcao) {
    topicoAberto = opcao;
    clearTimeout(temporizadorDeFechar); // aberto, não fecha sozinho
    clearTimeout(temporizadorDeApagar);
    barra.classList.add('comTopico', 'aberta'); // a fileira fica à mostra embaixo do tópico
    for (const [nome, parte] of Object.entries(partesDoPainel)) parte.hidden = nome !== opcao;
    for (const botao of botoesDasOpcoes) botao.classList.toggle('escolhida', botao.dataset.opcao === opcao);
    if (opcao === 'inventario') montarInventario();
    if (opcao === 'configuracoes') montarConfiguracoes();
    painel.hidden = false;
    // O mapa só se desenha depois de aparecer (o canvas precisa ter tamanho na tela)
    if (opcao === 'mapa') {
      const temMapa = desenharMapaGrande(document.getElementById('mapaGrande'));
      document.getElementById('avisoSemMapa').hidden = temMapa;
    }
  }

  function fecharTopico() {
    if (!topicoAberto) return;
    topicoAberto = null;
    painel.hidden = true;
    barra.classList.remove('comTopico');
    for (const botao of botoesDasOpcoes) botao.classList.remove('escolhida');
    acordar();
  }

  // Duas grades: o que foi pego nesta missão (vai para o inventário ao voltar) e o inventário
  function montarInventario() {
    preencherGradeDeItens(document.getElementById('gradeDaColeta'), lerColeta(), 'Nada ainda.');
    preencherGradeDeItens(document.getElementById('gradeDoInventario'), lerInventario(), 'Vazio.');
  }

  // Uma célula por item: miniatura, quantidade no canto e o nome embaixo
  function preencherGradeDeItens(grade, itens, textoSeVazio) {
    const celulas = [];
    for (const [idDoItem, quantidade] of Object.entries(itens || {})) {
      if (!quantidade) continue;
      const celula = document.createElement('div');
      celula.className = 'celulaDoItem';
      const imagem = obterMiniaturaDoItem(idDoItem);
      if (imagem) {
        const figura = document.createElement('img');
        figura.src = imagem;
        figura.alt = '';
        celula.append(figura);
      }
      const numero = document.createElement('span');
      numero.className = 'quantidadeDoItem';
      numero.textContent = '×' + quantidade;
      const nome = document.createElement('span');
      nome.className = 'nomeDoItem';
      nome.textContent = NOMES_DOS_ITENS[idDoItem] || idDoItem;
      celula.append(numero, nome);
      celulas.push(celula);
    }
    if (celulas.length === 0) {
      const vazio = document.createElement('div');
      vazio.className = 'vazio';
      vazio.textContent = textoSeVazio;
      celulas.push(vazio);
    }
    grade.replaceChildren(...celulas);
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

  // Tutoriais (versão 0.20.35, decisão do dono): um botão por tutorial; tocar abre o pop-up
  // dele (com OK), por cima da barra. O jogo já está parado pelo tópico aberto.
  document.getElementById('botoesDosTutoriais').replaceChildren(...TUTORIAIS.map((tutorial) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = tutorial.titulo;
    botao.addEventListener('click', () => mostrarTutorial(tutorial.id));
    return botao;
  }));

  return {
    // Começo da missão: a alça aparece (e depois apaga)
    mostrar() {
      barra.hidden = false;
      fecharTopico();
      barra.classList.remove('aberta');
      acordar();
    },
    // Fim da missão
    esconder() {
      clearTimeout(temporizadorDeApagar);
      clearTimeout(temporizadorDeFechar);
      barra.hidden = true;
      fecharTopico();
    },
    estaComPainelAberto() {
      return !painel.hidden;
    },
  };
}
