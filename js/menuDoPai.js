// Menu do Pai (GDD 7): lista de opções à direita e balão de fala no topo.
// - Abrir: o Pai cumprimenta no balão.
// - Opções que ainda não existem: o Pai avisa que está construindo.
// - Fabricar itens (etapa 16): o Pai fabrica itens com materiais de coleta (itens.js).
// - Braços novos, Melhorias e Alterar braço (etapa 15): mãos feitas com partes de chefe (maos.js).
// - Conversar: a lista some e o Pai dá uma dica do jogo (uma diferente a cada vez).
// - Missões: escolhe a dificuldade (★1 a ★5, trancadas com cadeado) e depois a missão (GDD 8).
//   Se o jogador tem itens, antes de partir escolhe o que leva na mochila (até 5 itens).
// - Sair: fecha o menu.
// O texto do balão aparece letra por letra; enquanto aparece, o Pai "fala" (boca e gestos).

import { obterSaveAtual, criarMaoNova, melhorarMao, equiparMao, fabricarItem, guardarMochila } from './save.js';
import { ITENS_FABRICADOS, LIMITE_DA_MOCHILA, contarItensNaMochila, ajustarMochila } from './itens.js';
import {
  TIPOS_DE_MAO, RARIDADES, calcularDanoDaMao, calcularCustoDaMelhoria, escreverNomeDaMao, temMateriais, temAlgumMaterial,
} from './maos.js';
import { NOMES_DOS_ITENS } from './coleta.js';
import {
  DIFICULDADES, TREINO, escreverEstrelas, contarMissoesCompletas, contarQuantasFaltamParaLiberar, estaLiberada,
} from './missoes.js';

const LETRAS_POR_SEGUNDO = 38;
const TEMPO_DO_AVISO_NA_TELA = 2.5; // segundos depois de terminar de escrever o "em breve"

const SAUDACOES = [
  'Oi, filho! O que vamos fazer hoje?',
  'Meu garoto! Precisa de alguma coisa do seu velho pai?',
  'Ah, você! Chegou na hora certa. O que manda?',
];

// Dicas da conversa (GDD 14: por enquanto o Pai dá dicas, com carinho)
const DICAS = [
  'Arraste o dedo em qualquer lugar da tela para andar. Seu velho pai pensou em tudo!',
  'Junte ou afaste dois dedos na tela para ver o laboratório de perto ou de longe.',
  'Nas missões você está sempre pronto para lutar: um toque rápido é um arranhão!',
  'Deslize o dedo para cima para travar a mira no inimigo mais perto, para os lados para trocar de alvo e para baixo para soltar.',
  'Os bichos não avisam antes de atacar. Repare no corpo deles: quando se preparam, saia do caminho!',
  'Me traga partes dos chefes que eu transformo em mãos novas para você. Ciência!',
  'Cada golpe cansa. Com a stamina baixa, você erra mais! Pare de bater um pouquinho para recuperar o fôlego.',
  'Se você desmaiar, eu te trago de volta para o tanque. Mas o que você coletou se perde, viu?',
  'Ervas, fungos e metais servem para fabricar coisas. Traga tudo o que achar pelo caminho!',
  'Com a mira solta, deslize para os lados para escolher o item e segure o dedo na tela para usar. Com a mira travada, os itens descansam!',
  'Eu fabrico carne assada, pomada de barbatimão, chá de orelha-de-pau e tônico do Cerrado. Na mochila cabem só 5 itens, escolha bem!',
];

const AVISO_EM_BREVE = 'Ainda estou construindo isso! Volte mais tarde, filho.';

// Opções do menu, na ordem do GDD 7. emBreve: ainda não existe (vira aviso do Pai).
const OPCOES_DO_MENU = [
  { id: 'missoes', nome: 'Missões' },
  { id: 'bracosNovos', nome: 'Braços novos' },
  { id: 'melhorias', nome: 'Melhorias' },
  { id: 'bracoDireito', nome: 'Alterar braço direito' },
  { id: 'bracoEsquerdo', nome: 'Alterar braço esquerdo' },
  { id: 'fabricar', nome: 'Fabricar itens' },
  { id: 'conversar', nome: 'Conversar' },
  { id: 'sair', nome: 'Sair' },
];

const PERGUNTA_DO_BRACO_NOVO = 'Me dê as partes certas que eu faço uma mão novinha para você!';
const PERGUNTA_DA_MELHORIA = 'Qual mão vamos deixar mais forte?';
const AVISO_SEM_PARTES = 'Você ainda não tem partes de chefe, filho. Derrote o Capelobo e me traga o pelo e a garra dele!';
const AVISO_SEM_MELHORIAS = 'Para melhorar, preciso de sucata de latão (e partes do chefe, nas mãos de chefe). Traga das missões!';
const PERGUNTA_DA_DIFICULDADE = 'Que desafio você quer hoje, filho? Comece pelas mais fáceis!';
const PERGUNTA_DA_MISSAO = 'Escolha a missão. Eu fico aqui torcendo!';
const PERGUNTA_DA_FABRICACAO = 'O que eu fabrico para você? Toque num item para ver a receita.';
const PERGUNTA_DA_MOCHILA = 'O que vai levar? Cabem ' + LIMITE_DA_MOCHILA + ' itens. Toque num item para pôr mais um na mochila.';
const AVISO_SEM_MISSOES = 'Ainda estou preparando esse lugar. Volte mais tarde, filho!';

// aoEscolherMissao(missao): o jogador escolheu uma missão (ou o treino), ver missoes.js
// aoTrocarMaos(): as mãos equipadas mudaram (a tela veste o personagem de novo)
export function criarMenuDoPai({ aoSair, aoEscolherMissao, aoTrocarMaos }) {
  const interfaceDoPai = document.getElementById('interfaceDoPai');
  const listaDoPai = document.getElementById('listaDoPai');
  const balao = document.getElementById('balaoDoPai');
  const textoDoBalao = document.getElementById('textoDoBalaoDoPai');
  const botoesDaConversa = document.getElementById('botoesDaConversa');

  let estaAberto = false;
  let estaConversando = false;
  let textoCompleto = '';
  let letrasVisiveis = 0;
  let tempoAteEsconderOBalao = 0; // > 0: o balão some sozinho quando chegar a 0
  let indiceDaDica = 0;
  let indiceDaSaudacao = 0;

  function falar(texto, someSozinho = false) {
    textoCompleto = texto;
    letrasVisiveis = 0;
    textoDoBalao.textContent = '';
    balao.hidden = false;
    tempoAteEsconderOBalao = someSozinho ? -1 : 0; // -1: começa a contar quando terminar de escrever
  }

  function mostrarLista() {
    estaConversando = false;
    listaDoPai.hidden = false;
    botoesDaConversa.hidden = true;
    balao.classList.remove('balaoNoCentro');
  }

  function conversar() {
    estaConversando = true;
    listaDoPai.hidden = true;
    botoesDaConversa.hidden = false;
    balao.classList.add('balaoNoCentro');
    falar(DICAS[indiceDaDica]);
    indiceDaDica = (indiceDaDica + 1) % DICAS.length;
  }

  function criarBotao(nome, aoTocar, classeExtra = '') {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'opcaoDoPai' + classeExtra;
    botao.textContent = nome;
    botao.addEventListener('click', aoTocar);
    return botao;
  }

  // Lista principal: um botão para cada opção
  const botoesDoMenu = OPCOES_DO_MENU.map((opcao) => criarBotao(opcao.nome, () => {
    if (opcao.id === 'sair') fechar();
    else if (opcao.id === 'missoes') mostrarDificuldades();
    else if (opcao.id === 'conversar') conversar();
    else if (opcao.id === 'bracosNovos') mostrarBracosNovos();
    else if (opcao.id === 'melhorias') mostrarMelhorias();
    else if (opcao.id === 'bracoDireito') mostrarTrocaDeBraco('direita');
    else if (opcao.id === 'bracoEsquerdo') mostrarTrocaDeBraco('esquerda');
    else if (opcao.id === 'fabricar') mostrarFabricacao();
    else if (opcao.emBreve) falar(AVISO_EM_BREVE, true);
  }, opcao.emBreve ? ' emBreve' : ''));

  // ---------- Mãos (etapa 15, GDD 7 e 11) ----------

  // "2 Pelo do Capelobo (tem 1), 1 Garra do Capelobo (tem 0)"
  function escreverCusto(custo) {
    const inventario = obterSaveAtual().inventario;
    return Object.entries(custo)
      .map(([material, quantidade]) => quantidade + ' ' + NOMES_DOS_ITENS[material] + ' (tem ' + (inventario[material] || 0) + ')')
      .join(', ');
  }

  // Lista com os botões dados e um Voltar para o menu principal
  function mostrarSubmenu(botoes, fala) {
    botoes.push(criarBotao('Voltar', voltarAoMenu));
    listaDoPai.replaceChildren(...botoes);
    falar(fala);
  }

  // Braços novos: só os tipos para os quais o jogador tem pelo menos um material
  function mostrarBracosNovos() {
    const inventario = obterSaveAtual().inventario;
    const tipos = Object.entries(TIPOS_DE_MAO).filter(([, tipo]) => tipo.custoParaCriar && temAlgumMaterial(inventario, tipo.custoParaCriar));
    if (tipos.length === 0) {
      mostrarSubmenu([], AVISO_SEM_PARTES);
      return;
    }
    mostrarSubmenu(tipos.map(([idDoTipo, tipo]) => criarBotao(tipo.nome, () => mostrarReceita(idDoTipo))), PERGUNTA_DO_BRACO_NOVO);
  }

  function mostrarReceita(idDoTipo) {
    const tipo = TIPOS_DE_MAO[idDoTipo];
    const podeCriar = temMateriais(obterSaveAtual().inventario, tipo.custoParaCriar);
    const fala = tipo.nome + ': dano ' + tipo.danoBase + '. Preciso de ' + escreverCusto(tipo.custoParaCriar) + '.';
    listaDoPai.replaceChildren(
      criarBotao('Criar', () => {
        if (!criarMaoNova(idDoTipo)) {
          falar('Faltam partes, filho! ' + fala);
          return;
        }
        mostrarSubmenu([criarBotao('Equipar agora', mostrarEscolhaDoBraco)], 'Pronto! ' + tipo.nome + ' novinha! Quer colocar num braço?');
      }, podeCriar ? '' : ' emBreve'),
      criarBotao('Voltar', mostrarBracosNovos)
    );
    falar(fala);
  }

  // Melhorias: mãos que ainda podem subir de nível e para as quais há algum material
  function mostrarMelhorias() {
    const save = obterSaveAtual();
    const maos = save.maos.filter((mao) => {
      const custo = calcularCustoDaMelhoria(mao);
      return custo && temAlgumMaterial(save.inventario, custo);
    });
    if (maos.length === 0) {
      mostrarSubmenu([], AVISO_SEM_MELHORIAS);
      return;
    }
    mostrarSubmenu(maos.map((mao) => criarBotao(escreverNomeDaMao(mao) + escreverOndeEsta(mao), () => mostrarMelhoria(mao))), PERGUNTA_DA_MELHORIA);
  }

  function mostrarMelhoria(mao) {
    const custo = calcularCustoDaMelhoria(mao);
    const podeMelhorar = temMateriais(obterSaveAtual().inventario, custo);
    const danoAgora = calcularDanoDaMao(mao);
    const danoDepois = calcularDanoDaMao({ ...mao, nivel: mao.nivel + 1 });
    const fala = escreverNomeDaMao(mao) + ' (' + RARIDADES[mao.raridade].nome + ', máx. +' + RARIDADES[mao.raridade].nivelMaximo +
      '): dano ' + danoAgora + ' → ' + danoDepois + '. Preciso de ' + escreverCusto(custo) + '.';
    listaDoPai.replaceChildren(
      criarBotao('Melhorar', () => {
        if (!melhorarMao(mao.id)) {
          falar('Faltam materiais, filho! ' + fala);
          return;
        }
        aoTrocarMaos();
        mostrarSubmenu([], 'Pronto! ' + escreverNomeDaMao(mao) + ' agora dá ' + calcularDanoDaMao(mao) + ' de dano!');
      }, podeMelhorar ? '' : ' emBreve'),
      criarBotao('Voltar', mostrarMelhorias)
    );
    falar(fala);
  }

  // " (dir.)" / " (esq.)" se a mão está equipada
  function escreverOndeEsta(mao) {
    const save = obterSaveAtual();
    if (save.maoDireita === mao.id) return ' (dir.)';
    if (save.maoEsquerda === mao.id) return ' (esq.)';
    return '';
  }

  // Depois de criar: escolhe em qual braço colocar
  function mostrarEscolhaDoBraco() {
    mostrarSubmenu([
      criarBotao('Braço direito', () => mostrarTrocaDeBraco('direita')),
      criarBotao('Braço esquerdo', () => mostrarTrocaDeBraco('esquerda')),
    ], 'Em qual braço?');
  }

  // Alterar braço: todas as mãos; a do braço tem ✓. Tocar equipa na hora (o personagem muda do lado do Pai).
  function mostrarTrocaDeBraco(lado) {
    const save = obterSaveAtual();
    const idNoBraco = lado === 'direita' ? save.maoDireita : save.maoEsquerda;
    const botoes = save.maos.map((mao) => {
      const estaNoBraco = mao.id === idNoBraco;
      return criarBotao((estaNoBraco ? '✓ ' : '') + escreverNomeDaMao(mao) + (estaNoBraco ? '' : escreverOndeEsta(mao)) + ' · ' + calcularDanoDaMao(mao), () => {
        equiparMao(lado, mao.id);
        aoTrocarMaos();
        mostrarTrocaDeBraco(lado);
        falar('Prontinho! ' + escreverNomeDaMao(mao) + ' no braço ' + (lado === 'direita' ? 'direito' : 'esquerdo') + '.');
      }, estaNoBraco ? ' completa' : '');
    });
    botoes.push(criarBotao('Voltar', voltarAoMenu));
    listaDoPai.replaceChildren(...botoes);
    falar('Qual mão vai no braço ' + (lado === 'direita' ? 'direito' : 'esquerdo') + '? O número é o dano.');
  }

  // ---------- Itens (etapa 16, GDD 10.2) ----------

  // Fabricar itens: todas as receitas aparecem; as que faltam materiais ficam apagadas
  function mostrarFabricacao() {
    const save = obterSaveAtual();
    const botoes = Object.entries(ITENS_FABRICADOS).map(([idDoItem, item]) => {
      const podeFabricar = temMateriais(save.inventario, item.receita);
      return criarBotao(item.icone + ' ' + item.nome + ' (tem ' + (save.itens[idDoItem] || 0) + ')', () => mostrarReceitaDoItem(idDoItem), podeFabricar ? '' : ' emBreve');
    });
    mostrarSubmenu(botoes, PERGUNTA_DA_FABRICACAO);
  }

  // Receita de um item. Depois de fabricar, a tela continua aberta para fabricar mais.
  function mostrarReceitaDoItem(idDoItem, falaDepoisDeFabricar = null) {
    const item = ITENS_FABRICADOS[idDoItem];
    const podeFabricar = temMateriais(obterSaveAtual().inventario, item.receita);
    const fala = item.nome + ': ' + item.descricao + '. Preciso de ' + escreverCusto(item.receita) + '.';
    listaDoPai.replaceChildren(
      criarBotao('Fabricar', () => {
        if (!fabricarItem(idDoItem)) {
          falar('Faltam materiais, filho! ' + fala);
          return;
        }
        mostrarReceitaDoItem(idDoItem, 'Pronto! Agora você tem ' + obterSaveAtual().itens[idDoItem] + ' ' + item.nome + '.');
      }, podeFabricar ? '' : ' emBreve'),
      criarBotao('Voltar', mostrarFabricacao)
    );
    falar(falaDepoisDeFabricar || fala);
  }

  // Mochila: antes de partir, escolhe o que levar (até LIMITE_DA_MOCHILA itens no total).
  // Começa com a última escolha (guardada no save), ajustada ao que o jogador ainda tem.
  function mostrarMochila(missao, mochila, fala = PERGUNTA_DA_MOCHILA) {
    const save = obterSaveAtual();
    const total = contarItensNaMochila(mochila);
    const botoes = Object.entries(ITENS_FABRICADOS)
      .filter(([idDoItem]) => save.itens[idDoItem] > 0)
      .map(([idDoItem, item]) => {
        const naMochila = mochila[idDoItem] || 0;
        const textoDoBotao = item.icone + ' ' + item.nome + ': ' + naMochila + ' (tem ' + save.itens[idDoItem] + ')';
        return criarBotao(textoDoBotao, () => {
          if (total >= LIMITE_DA_MOCHILA) {
            mostrarMochila(missao, mochila, 'A mochila está cheia! Toque em Esvaziar para escolher de novo.');
          } else if (naMochila >= save.itens[idDoItem]) {
            mostrarMochila(missao, mochila, 'Você só tem ' + save.itens[idDoItem] + ' ' + item.nome + ', filho.');
          } else {
            mochila[idDoItem] = naMochila + 1;
            mostrarMochila(missao, mochila, null);
          }
        }, naMochila > 0 ? ' completa' : '');
      });
    botoes.push(criarBotao('Esvaziar mochila', () => mostrarMochila(missao, {}, null)));
    botoes.push(criarBotao('Partir! (' + total + '/' + LIMITE_DA_MOCHILA + ' itens)', () => {
      guardarMochila(mochila);
      partirParaAMissao(missao);
    }));
    botoes.push(criarBotao('Voltar', mostrarDificuldades));
    listaDoPai.replaceChildren(...botoes);
    if (fala) falar(fala); // null: só a lista muda (o balão não começa a escrever de novo)
  }

  function voltarAoMenu() {
    listaDoPai.replaceChildren(...botoesDoMenu);
    balao.hidden = true;
  }

  // Escolheu a missão: com itens guardados, passa antes pela mochila
  function entrarNaMissao(missao) {
    const save = obterSaveAtual();
    const temItens = Object.values(save.itens).some((quantidade) => quantidade > 0);
    if (!temItens) {
      partirParaAMissao(missao);
      return;
    }
    mostrarMochila(missao, ajustarMochila(save.mochila, save.itens));
  }

  function partirParaAMissao(missao) {
    fechar();
    aoEscolherMissao(missao);
  }

  // Missões > dificuldades (GDD 8): ★ liberada mostra quantas já completou; trancada mostra
  // um cadeado e o Pai diz quantas faltam na anterior. A lista é refeita toda vez (o save muda).
  function mostrarDificuldades() {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = DIFICULDADES.map((dificuldade, indice) => {
      const estrelas = escreverEstrelas(dificuldade.estrelas);
      if (!estaLiberada(indice, missoesCompletas)) {
        const anterior = DIFICULDADES[indice - 1];
        const faltam = contarQuantasFaltamParaLiberar(anterior, missoesCompletas);
        const aviso = anterior.missoes.length === 0 || !estaLiberada(indice - 1, missoesCompletas)
          ? 'Primeiro libere ' + escreverEstrelas(anterior.estrelas) + ', filho.'
          : 'Complete mais ' + faltam + (faltam === 1 ? ' missão' : ' missões') + ' de ' + escreverEstrelas(anterior.estrelas) + ' para liberar.';
        return criarBotao('🔒 ' + estrelas, () => falar(aviso, true), ' emBreve');
      }
      if (dificuldade.missoes.length === 0) {
        return criarBotao(estrelas + ' ' + dificuldade.bioma, () => falar(AVISO_SEM_MISSOES, true), ' emBreve');
      }
      const completas = contarMissoesCompletas(dificuldade, missoesCompletas);
      return criarBotao(estrelas + ' ' + dificuldade.bioma + ' (' + completas + '/' + dificuldade.missoes.length + ')', () => mostrarMissoes(dificuldade));
    });
    botoes.push(criarBotao('Treino', () => entrarNaMissao(TREINO)));
    botoes.push(criarBotao('Voltar', voltarAoMenu));
    listaDoPai.replaceChildren(...botoes);
    falar(PERGUNTA_DA_DIFICULDADE);
  }

  // Missões de uma dificuldade: ✓ nas já completadas (dá para repetir)
  function mostrarMissoes(dificuldade) {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = dificuldade.missoes.map((missao) => {
      const estaCompleta = missoesCompletas.includes(missao.id);
      return criarBotao((estaCompleta ? '✓ ' : '') + missao.nome, () => entrarNaMissao(missao), estaCompleta ? ' completa' : '');
    });
    botoes.push(criarBotao('Voltar', mostrarDificuldades));
    listaDoPai.replaceChildren(...botoes);
    falar(PERGUNTA_DA_MISSAO);
  }

  // Tocar no balão termina de escrever o texto na hora
  // (os botões dentro do balão não contam: "Mais uma" tem que começar uma fala nova)
  balao.addEventListener('click', (evento) => {
    if (evento.target.closest('button')) return;
    letrasVisiveis = textoCompleto.length;
  });
  document.getElementById('botaoOutraDica').addEventListener('click', conversar);
  document.getElementById('botaoVoltarDaConversa').addEventListener('click', () => {
    mostrarLista();
    balao.hidden = true;
  });

  function fechar() {
    estaAberto = false;
    interfaceDoPai.hidden = true;
    balao.hidden = true;
    aoSair();
  }

  return {
    estaAberto: () => estaAberto,
    estaConversando: () => estaConversando,
    // O Pai fala enquanto o texto ainda está aparecendo no balão
    paiEstaFalando: () => estaAberto && !balao.hidden && letrasVisiveis < textoCompleto.length,

    abrir() {
      estaAberto = true;
      interfaceDoPai.hidden = false;
      listaDoPai.replaceChildren(...botoesDoMenu);
      mostrarLista();
      falar(SAUDACOES[indiceDaSaudacao]);
      indiceDaSaudacao = (indiceDaSaudacao + 1) % SAUDACOES.length;
    },

    // Fecha sem avisar (ex.: saiu da tela)
    esconder() {
      estaAberto = false;
      interfaceDoPai.hidden = true;
      balao.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      if (!estaAberto || balao.hidden) return;
      if (letrasVisiveis < textoCompleto.length) {
        letrasVisiveis = Math.min(textoCompleto.length, letrasVisiveis + LETRAS_POR_SEGUNDO * segundosDesdeUltimoQuadro);
        textoDoBalao.textContent = textoCompleto.slice(0, Math.floor(letrasVisiveis));
        return;
      }
      textoDoBalao.textContent = textoCompleto;
      // Aviso "em breve": some sozinho um tempo depois de terminar de escrever
      if (tempoAteEsconderOBalao === -1) tempoAteEsconderOBalao = TEMPO_DO_AVISO_NA_TELA;
      if (tempoAteEsconderOBalao > 0) {
        tempoAteEsconderOBalao -= segundosDesdeUltimoQuadro;
        if (tempoAteEsconderOBalao <= 0) balao.hidden = true;
      }
    },
  };
}
