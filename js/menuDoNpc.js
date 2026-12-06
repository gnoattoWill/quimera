// Menu dos NPCs do HUB (GDD 7): balão de fala no topo e lista de opções à direita
// (o NPC fica na metade esquerda da tela, com zoom).
// Cada NPC cuida de uma parte do jogo:
// - Costureira: braços novos (mãos feitas com partes de chefe, maos.js);
// - Armário de braços: escolher a mão de cada braço;
// - Ferreiro: melhorias das mãos;
// - Alquimista: fabricar itens (itens.js);
// - Quadro de missões: dificuldade → missão → mochila (até 5 itens) → partir;
// - Contador de histórias: dicas do jogo e histórias.
// Pessoas têm Conversar (a lista some, o NPC vai para o centro e fala uma frase por vez).
// Objetos (armário, quadro) não falam: no lugar do balão aparece uma placa com o título.
// O texto do balão aparece letra por letra; enquanto aparece, o NPC "fala" (gesticula).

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
const TEMPO_DO_AVISO_NA_TELA = 2.5; // segundos que um aviso curto fica depois de escrito

// Dicas do Contador de histórias (o que o antigo Pai falava, sem ele)
const DICAS = [
  'Aqui no laboratório, arraste o dedo para os lados para girar e ir de um lugar a outro. Toque em alguém para conversar.',
  'Nas missões, arraste o dedo em qualquer lugar da tela para andar. Dois dedos se afastando aproximam a câmera.',
  'Nas missões você está sempre pronto para lutar: um toque rápido é um arranhão!',
  'Deslize o dedo para cima para travar a mira no inimigo mais perto, para os lados para trocar de alvo e para baixo para soltar.',
  'Os bichos não avisam antes de atacar. Repare no corpo deles: quando se preparam, saia do caminho!',
  'A Costureira transforma partes de chefe em mãos novas. Depois é só escolher a mão no armário de braços.',
  'Cada golpe cansa. Com a stamina baixa, você erra mais! Pare de bater um pouquinho para recuperar o fôlego.',
  'Se você desmaiar, acorda de novo no tanque. Mas o que você coletou se perde, viu?',
  'Com a mira solta, deslize para os lados para escolher o item e segure o dedo na tela para usar.',
  'Ervas, fungos e metais servem para muita coisa. O Ferreiro e o Alquimista vão adorar o que você trouxer!',
];

// Dados de cada NPC: nome, se é objeto, as opções (além de Conversar e Sair) e as falas.
// abrirDireto: o objeto já abre numa lista (o quadro abre nas dificuldades).
const DADOS_DOS_NPCS = {
  costureira: {
    nome: 'Costureira',
    opcoes: [{ id: 'bracosNovos', nome: 'Braços novos' }],
    saudacoes: ['Olá, olá! Vamos costurar um braço novo?', 'Linha, agulha e partes de chefe: é só disso que eu preciso!'],
    conversas: [
      'Cada costura que eu faço é firme. Pode puxar à vontade!',
      'As garras do Capelobo dão um trabalho para costurar... mas ficam lindas.',
      'Se trouxer partes de outros chefes, eu invento braços que você nem imagina.',
    ],
  },
  armarioDeBracos: {
    nome: 'Armário de braços',
    ehObjeto: true,
    opcoes: [{ id: 'bracoDireito', nome: 'Braço direito' }, { id: 'bracoEsquerdo', nome: 'Braço esquerdo' }],
    titulo: 'Armário de braços: escolha a mão de cada braço.',
  },
  ferreiro: {
    nome: 'Ferreiro',
    opcoes: [{ id: 'melhorias', nome: 'Melhorias' }],
    saudacoes: ['Ô de casa! Quer deixar essas mãos mais fortes?', 'A forja está quente. O que vamos martelar hoje?'],
    conversas: [
      'Sucata de latão é ouro para mim. Traga tudo o que achar!',
      'Uma mão bem afiada vale mais que dez golpes tortos.',
      'Mãos de chefe precisam de partes do mesmo chefe para melhorar.',
    ],
  },
  alquimista: {
    nome: 'Alquimista',
    opcoes: [{ id: 'fabricar', nome: 'Fabricar itens' }],
    saudacoes: ['Hehe... veio atrás das minhas misturas?', 'Cuidado onde pisa! Esse líquido verde não sai da bota.'],
    conversas: [
      'Barbatimão fecha qualquer ferida. A natureza é a melhor química!',
      'Orelha-de-pau no chá deixa o braço mais forte. Não pergunte como.',
      'Na mochila cabem só ' + LIMITE_DA_MOCHILA + ' itens. Escolha bem antes de sair!',
    ],
  },
  quadroDeMissoes: {
    nome: 'Quadro de missões',
    ehObjeto: true,
    opcoes: [],
    abrirDireto: 'missoes',
    titulo: 'Quadro de missões: escolha a dificuldade. Comece pelas mais fáceis!',
  },
  contadorDeHistorias: {
    nome: 'Contador de histórias',
    opcoes: [{ id: 'dica', nome: 'Ouvir uma dica' }],
    saudacoes: ['Sente-se, sente-se. Quer ouvir uma história ou um conselho?', 'Ah, você voltou! Tenho tantas histórias...'],
    conversas: [
      'Dizem que o Capelobo caça de noite no Cerrado, farejando quem anda sozinho...',
      'Contam que, além do portão, cada bioma tem um guardião. Ninguém voltou para contar como são todos.',
      'Toda criatura deste laboratório tem uma costura. A sua também conta uma história.',
    ],
  },
};

export function obterNomeDoNpc(idDoNpc) {
  return DADOS_DOS_NPCS[idDoNpc].nome;
}

const PERGUNTA_DO_BRACO_NOVO = 'Me dê as partes certas que eu costuro uma mão novinha para você!';
const AVISO_SEM_PARTES = 'Você ainda não tem partes de chefe. Derrote o Capelobo e me traga o pelo e a garra dele!';
const PERGUNTA_DA_MELHORIA = 'Qual mão vamos deixar mais forte?';
const AVISO_SEM_MELHORIAS = 'Para melhorar, preciso de sucata de latão (e partes do chefe, nas mãos de chefe). Traga das missões!';
const PERGUNTA_DA_FABRICACAO = 'O que eu preparo para você? Toque num item para ver a receita.';
const PERGUNTA_DA_MISSAO = 'Escolha a missão.';
const AVISO_SEM_MISSOES = 'Ainda não há missões aqui. Volte mais tarde!';
const PERGUNTA_DA_MOCHILA = 'O que vai levar? Cabem ' + LIMITE_DA_MOCHILA + ' itens. Toque num item para pôr mais um na mochila.';

// aoEscolherMissao(missao): o jogador escolheu uma missão (ou o treino), ver missoes.js
// aoTrocarMaos(): as mãos equipadas mudaram (a tela veste o personagem de novo)
// aoSair(): o menu fechou
export function criarMenuDoNpc({ aoSair, aoEscolherMissao, aoTrocarMaos }) {
  const interfaceDoNpc = document.getElementById('interfaceDoNpc');
  const listaDoNpc = document.getElementById('listaDoNpc');
  const balao = document.getElementById('balaoDoNpc');
  const textoDoBalao = document.getElementById('textoDoBalaoDoNpc');
  const botoesDaConversa = document.getElementById('botoesDaConversa');
  const botaoOutraFala = document.getElementById('botaoOutraFala');

  let npcAberto = null; // o NPC do menu aberto (de npcs.js), ou null
  let dados = null; // DADOS_DOS_NPCS do NPC aberto
  let estaConversando = false;
  let textoCompleto = '';
  let letrasVisiveis = 0;
  let tempoAteEsconderOBalao = 0; // > 0: o balão some sozinho quando chegar a 0
  let falasDaConversa = []; // a lista que "Mais uma" percorre (conversas ou dicas)
  const proximaFala = {}; // por NPC e lista: qual a próxima frase (cada vez uma diferente)

  function falar(texto, someSozinho = false) {
    textoCompleto = texto;
    // Objetos não falam: a placa mostra o texto inteiro na hora
    letrasVisiveis = dados?.ehObjeto ? texto.length : 0;
    textoDoBalao.textContent = dados?.ehObjeto ? texto : '';
    balao.hidden = false;
    tempoAteEsconderOBalao = someSozinho ? -1 : 0; // -1: começa a contar quando terminar de escrever
  }

  function mostrarLista() {
    estaConversando = false;
    listaDoNpc.hidden = false;
    botoesDaConversa.hidden = true;
    balao.classList.remove('balaoNoCentro');
  }

  // Conversa: a lista some, o NPC vai para o centro e fala uma frase da lista (uma por vez)
  function conversar(falas, chave) {
    estaConversando = true;
    falasDaConversa = falas;
    listaDoNpc.hidden = true;
    botoesDaConversa.hidden = false;
    balao.classList.add('balaoNoCentro');
    falarAProxima(chave);
  }

  function falarAProxima(chave) {
    const indice = proximaFala[chave] || 0;
    falar(falasDaConversa[indice]);
    proximaFala[chave] = (indice + 1) % falasDaConversa.length;
  }
  let chaveDaConversa = '';
  botaoOutraFala.addEventListener('click', () => falarAProxima(chaveDaConversa));

  function criarBotao(nome, aoTocar, classeExtra = '') {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'opcaoDoNpc' + classeExtra;
    botao.textContent = nome;
    botao.addEventListener('click', aoTocar);
    return botao;
  }

  // Lista principal do NPC: as opções dele, Conversar (só pessoas) e Sair
  function montarListaPrincipal() {
    const botoes = dados.opcoes.map((opcao) => criarBotao(opcao.nome, () => abrirOpcao(opcao.id)));
    if (!dados.ehObjeto) {
      botoes.push(criarBotao('Conversar', () => {
        chaveDaConversa = npcAberto.id + '|conversas';
        conversar(dados.conversas, chaveDaConversa);
      }));
    }
    botoes.push(criarBotao('Sair', fechar));
    listaDoNpc.replaceChildren(...botoes);
  }

  function abrirOpcao(idDaOpcao) {
    if (idDaOpcao === 'bracosNovos') mostrarBracosNovos();
    else if (idDaOpcao === 'melhorias') mostrarMelhorias();
    else if (idDaOpcao === 'bracoDireito') mostrarTrocaDeBraco('direita');
    else if (idDaOpcao === 'bracoEsquerdo') mostrarTrocaDeBraco('esquerda');
    else if (idDaOpcao === 'fabricar') mostrarFabricacao();
    else if (idDaOpcao === 'missoes') mostrarDificuldades();
    else if (idDaOpcao === 'dica') {
      chaveDaConversa = 'dicas';
      conversar(DICAS, chaveDaConversa);
    }
  }

  // Volta para a lista principal (o quadro, que abre direto nas dificuldades, volta para elas)
  function voltarAoMenu() {
    if (dados.abrirDireto) {
      abrirOpcao(dados.abrirDireto);
      return;
    }
    montarListaPrincipal();
    if (dados.ehObjeto) falar(dados.titulo);
    else balao.hidden = true;
  }

  // Lista com os botões dados e um Voltar para o menu principal
  function mostrarSubmenu(botoes, fala) {
    botoes.push(criarBotao('Voltar', voltarAoMenu));
    listaDoNpc.replaceChildren(...botoes);
    falar(fala);
  }

  // "2 Pelo do Capelobo (tem 1), 1 Garra do Capelobo (tem 0)"
  function escreverCusto(custo) {
    const inventario = obterSaveAtual().inventario;
    return Object.entries(custo)
      .map(([material, quantidade]) => quantidade + ' ' + NOMES_DOS_ITENS[material] + ' (tem ' + (inventario[material] || 0) + ')')
      .join(', ');
  }

  // ---------- Costureira: braços novos (etapa 15, GDD 11) ----------

  // Só os tipos para os quais o jogador tem pelo menos um material
  function mostrarBracosNovos() {
    const inventario = obterSaveAtual().inventario;
    const tipos = Object.entries(TIPOS_DE_MAO).filter(([, tipo]) => tipo.custoParaCriar && temAlgumMaterial(inventario, tipo.custoParaCriar));
    if (tipos.length === 0) {
      mostrarSubmenu([], AVISO_SEM_PARTES);
      return;
    }
    mostrarSubmenu(tipos.map(([idDoTipo, tipo]) => criarBotao(tipo.nome, () => mostrarReceitaDaMao(idDoTipo))), PERGUNTA_DO_BRACO_NOVO);
  }

  function mostrarReceitaDaMao(idDoTipo) {
    const tipo = TIPOS_DE_MAO[idDoTipo];
    const podeCriar = temMateriais(obterSaveAtual().inventario, tipo.custoParaCriar);
    const fala = tipo.nome + ': dano ' + tipo.danoBase + '. Preciso de ' + escreverCusto(tipo.custoParaCriar) + '.';
    listaDoNpc.replaceChildren(
      criarBotao('Criar', () => {
        if (!criarMaoNova(idDoTipo)) {
          falar('Faltam partes! ' + fala);
          return;
        }
        mostrarSubmenu([], 'Pronto! ' + tipo.nome + ' novinha! Vá ao armário de braços para colocar num braço.');
      }, podeCriar ? '' : ' emBreve'),
      criarBotao('Voltar', mostrarBracosNovos)
    );
    falar(fala);
  }

  // ---------- Ferreiro: melhorias ----------

  // Mãos que ainda podem subir de nível e para as quais há algum material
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
    listaDoNpc.replaceChildren(
      criarBotao('Melhorar', () => {
        if (!melhorarMao(mao.id)) {
          falar('Faltam materiais! ' + fala);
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

  // ---------- Armário de braços: trocar mão direita e esquerda ----------

  // Todas as mãos; a do braço tem ✓. Tocar equipa na hora (o personagem muda na tela).
  function mostrarTrocaDeBraco(lado) {
    const save = obterSaveAtual();
    const idNoBraco = lado === 'direita' ? save.maoDireita : save.maoEsquerda;
    const nomeDoBraco = lado === 'direita' ? 'direito' : 'esquerdo';
    const botoes = save.maos.map((mao) => {
      const estaNoBraco = mao.id === idNoBraco;
      return criarBotao((estaNoBraco ? '✓ ' : '') + escreverNomeDaMao(mao) + (estaNoBraco ? '' : escreverOndeEsta(mao)) + ' · ' + calcularDanoDaMao(mao), () => {
        equiparMao(lado, mao.id);
        aoTrocarMaos();
        mostrarTrocaDeBraco(lado);
        falar(escreverNomeDaMao(mao) + ' no braço ' + nomeDoBraco + '.');
      }, estaNoBraco ? ' completa' : '');
    });
    botoes.push(criarBotao('Voltar', voltarAoMenu));
    listaDoNpc.replaceChildren(...botoes);
    falar('Qual mão vai no braço ' + nomeDoBraco + '? O número é o dano.');
  }

  // ---------- Alquimista: fabricar itens (etapa 16, GDD 10.2) ----------

  // Todas as receitas aparecem; as que faltam materiais ficam apagadas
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
    listaDoNpc.replaceChildren(
      criarBotao('Fabricar', () => {
        if (!fabricarItem(idDoItem)) {
          falar('Faltam materiais! ' + fala);
          return;
        }
        mostrarReceitaDoItem(idDoItem, 'Pronto! Agora você tem ' + obterSaveAtual().itens[idDoItem] + ' ' + item.nome + '.');
      }, podeFabricar ? '' : ' emBreve'),
      criarBotao('Voltar', mostrarFabricacao)
    );
    falar(falaDepoisDeFabricar || fala);
  }

  // ---------- Quadro de missões (GDD 8) ----------

  // Dificuldades: ★ liberada mostra quantas já completou; trancada mostra um cadeado e
  // quantas faltam na anterior. A lista é refeita toda vez (o save muda).
  function mostrarDificuldades() {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = DIFICULDADES.map((dificuldade, indice) => {
      const estrelas = escreverEstrelas(dificuldade.estrelas);
      if (!estaLiberada(indice, missoesCompletas)) {
        const anterior = DIFICULDADES[indice - 1];
        const faltam = contarQuantasFaltamParaLiberar(anterior, missoesCompletas);
        const aviso = anterior.missoes.length === 0 || !estaLiberada(indice - 1, missoesCompletas)
          ? 'Primeiro libere ' + escreverEstrelas(anterior.estrelas) + '.'
          : 'Complete mais ' + faltam + (faltam === 1 ? ' missão' : ' missões') + ' de ' + escreverEstrelas(anterior.estrelas) + ' para liberar.';
        return criarBotao('🔒 ' + estrelas, () => falar(aviso), ' emBreve');
      }
      if (dificuldade.missoes.length === 0) {
        return criarBotao(estrelas + ' ' + dificuldade.bioma, () => falar(AVISO_SEM_MISSOES), ' emBreve');
      }
      const completas = contarMissoesCompletas(dificuldade, missoesCompletas);
      return criarBotao(estrelas + ' ' + dificuldade.bioma + ' (' + completas + '/' + dificuldade.missoes.length + ')', () => mostrarMissoes(dificuldade));
    });
    botoes.push(criarBotao('Treino', () => entrarNaMissao(TREINO)));
    // O quadro abre direto aqui: o último botão fecha o menu
    botoes.push(dados.abrirDireto === 'missoes' ? criarBotao('Sair', fechar) : criarBotao('Voltar', voltarAoMenu));
    listaDoNpc.replaceChildren(...botoes);
    falar(dados.titulo || 'Escolha a dificuldade.');
  }

  // Missões de uma dificuldade: ✓ nas já completadas (dá para repetir)
  function mostrarMissoes(dificuldade) {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = dificuldade.missoes.map((missao) => {
      const estaCompleta = missoesCompletas.includes(missao.id);
      return criarBotao((estaCompleta ? '✓ ' : '') + missao.nome, () => entrarNaMissao(missao), estaCompleta ? ' completa' : '');
    });
    botoes.push(criarBotao('Voltar', mostrarDificuldades));
    listaDoNpc.replaceChildren(...botoes);
    falar(PERGUNTA_DA_MISSAO);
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
            mostrarMochila(missao, mochila, 'Você só tem ' + save.itens[idDoItem] + ' ' + item.nome + '.');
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
    listaDoNpc.replaceChildren(...botoes);
    if (fala) falar(fala); // null: só a lista muda (o balão não começa a escrever de novo)
  }

  function partirParaAMissao(missao) {
    fechar();
    aoEscolherMissao(missao);
  }

  // ---------- Abrir e fechar ----------

  // Tocar no balão termina de escrever o texto na hora
  // (os botões dentro do balão não contam: "Mais uma" tem que começar uma fala nova)
  balao.addEventListener('click', (evento) => {
    if (evento.target.closest('button')) return;
    letrasVisiveis = textoCompleto.length;
  });
  document.getElementById('botaoVoltarDaConversa').addEventListener('click', () => {
    mostrarLista();
    balao.hidden = true;
  });

  function fechar() {
    npcAberto = null;
    interfaceDoNpc.hidden = true;
    balao.hidden = true;
    aoSair();
  }

  return {
    estaAberto: () => npcAberto !== null,
    estaConversando: () => estaConversando,
    // O NPC fala enquanto o texto ainda está aparecendo no balão (objetos nunca falam)
    npcEstaFalando: () => npcAberto !== null && !dados.ehObjeto && !balao.hidden && letrasVisiveis < textoCompleto.length,

    abrir(npc) {
      npcAberto = npc;
      dados = DADOS_DOS_NPCS[npc.id];
      interfaceDoNpc.hidden = false;
      balao.classList.toggle('placa', Boolean(dados.ehObjeto));
      mostrarLista();
      if (dados.abrirDireto) {
        abrirOpcao(dados.abrirDireto);
        return;
      }
      montarListaPrincipal();
      if (dados.ehObjeto) {
        falar(dados.titulo);
        return;
      }
      const chave = npc.id + '|saudacoes';
      const indice = proximaFala[chave] || 0;
      falar(dados.saudacoes[indice]);
      proximaFala[chave] = (indice + 1) % dados.saudacoes.length;
    },

    // Fecha sem avisar (ex.: saiu da tela)
    esconder() {
      npcAberto = null;
      interfaceDoNpc.hidden = true;
      balao.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      if (!npcAberto || balao.hidden) return;
      if (letrasVisiveis < textoCompleto.length) {
        letrasVisiveis = Math.min(textoCompleto.length, letrasVisiveis + LETRAS_POR_SEGUNDO * segundosDesdeUltimoQuadro);
        textoDoBalao.textContent = textoCompleto.slice(0, Math.floor(letrasVisiveis));
        return;
      }
      textoDoBalao.textContent = textoCompleto;
      // Aviso curto: some sozinho um tempo depois de terminar de escrever
      if (tempoAteEsconderOBalao === -1) tempoAteEsconderOBalao = TEMPO_DO_AVISO_NA_TELA;
      if (tempoAteEsconderOBalao > 0) {
        tempoAteEsconderOBalao -= segundosDesdeUltimoQuadro;
        if (tempoAteEsconderOBalao <= 0) balao.hidden = true;
      }
    },
  };
}
