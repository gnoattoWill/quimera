// Barrinha do menu da missão (versão 0.20.32, decisão do dono): uma faixa embaixo da tela.
// Parada um tempo, ela quase some (fica bem apagada, mas continua tocável). Tocar nela abre a
// fileira com Configurações e Voltar ao início; sem uso, a fileira fecha sozinha (o
// Inventário saiu na versão 1.0.1 e o Mapa na 1.0.6). Configurações abre DENTRO da barra, que cresce para
// cima (versão 0.20.34; antes era uma janela) e pausa o jogo (telaDeMissao.js pergunta
// estaComPainelAberto). Tocar no mesmo tópico (ou na alça) fecha. Voltar ao início (desde a
// versão 1.0.3; era Voltar ao HUB) abre a pergunta "Desistir e voltar ao início?".
// Em casa há também o Arrumar (versão 1.0.75), que abre a loja da decoração, e o Catálogo (versão 1.0.77;
// era um livro num toco da ilha).
// Testes (versão 1.1.11) também abre dentro da barra: o que aparece nele é de salaDeTestes.js.
// A alça e os botões seguram o toque: tocar neles não vira golpe nem joystick.
import { QUALIDADES_GRAFICAS, obterQualidadeGrafica, definirQualidadeGrafica } from './configuracoes.js';
import { excluirSave } from './save.js';

const TEMPO_ATE_APAGAR = 3000; // ms parada até a alça ficar apagada
const TEMPO_ATE_FECHAR_A_FILEIRA = 5000; // ms aberta sem tocar em nada até fechar sozinha

// aoPedirVoltar(): abre a pergunta de voltar à tela de início
// aoArrumar(): abre a arrumação da ilha ou do quarto (versão 1.0.75; era um botão solto na tela)
// aoAbrirCatalogo(): abre o catálogo de bichos e chefes
// montarTestes(): escreve o tópico Testes (versão 1.1.11)
export function criarBarraDoMenu({ aoPedirVoltar, aoArrumar, aoAbrirCatalogo, montarTestes }) {
  const barra = document.getElementById('barraDoMenu');
  const alca = document.getElementById('alcaDaBarraDoMenu');
  const painel = document.getElementById('painelDaBarraDoMenu');
  // As opções que fecham a barra e fazem uma coisa na hora (as outras abrem um tópico dentro dela)
  const ACOES = { voltar: aoPedirVoltar, arrumar: aoArrumar, catalogo: aoAbrirCatalogo };
  const partesDoPainel = {
    configuracoes: document.getElementById('conteudoDasConfiguracoes'),
    testes: document.getElementById('conteudoDosTestes'),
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
      if (ACOES[opcao]) {
        fecharTopico();
        fecharFileira();
        ACOES[opcao]();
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
    if (opcao === 'configuracoes') montarConfiguracoes();
    else if (opcao === 'testes') montarTestes();
    painel.hidden = false;
    painel.scrollTop = 0;
  }

  function fecharTopico() {
    if (!topicoAberto) return;
    topicoAberto = null;
    painel.hidden = true;
    barra.classList.remove('comTopico');
    for (const botao of botoesDasOpcoes) botao.classList.remove('escolhida');
    acordar();
  }

  // Excluir dados salvos (versão 1.1.33): sempre pergunta antes. O tópico continua aberto por trás, e o jogo, parado
  const confirmacaoDeExcluir = document.getElementById('confirmacaoDeExcluir');
  document.getElementById('botaoExcluirDados').addEventListener('click', () => {
    confirmacaoDeExcluir.hidden = false;
  });
  document.getElementById('botaoConfirmarExcluir').addEventListener('click', excluirSave);
  document.getElementById('botaoCancelarExcluir').addEventListener('click', () => {
    confirmacaoDeExcluir.hidden = true;
  });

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
      fecharTopico();
      barra.classList.remove('aberta');
      acordar();
    },
    // Um botão de dentro do tópico já fez o que devia: mostra o jogo
    fechar() {
      fecharTopico();
      fecharFileira();
    },
    // Fim da missão
    esconder() {
      clearTimeout(temporizadorDeApagar);
      clearTimeout(temporizadorDeFechar);
      barra.hidden = true;
      fecharTopico();
    },
    // Arrumar e Catálogo só aparecem em casa, quando dá para usar
    mostrarOpcoesDeCasa(daParaUsar) {
      for (const opcao of ['arrumar', 'catalogo']) barra.querySelector(`[data-opcao="${opcao}"]`).hidden = !daParaUsar;
    },
    estaComPainelAberto() {
      return !painel.hidden;
    },
  };
}
