// Menu dos NPCs do HUB (GDD 7): balão de fala no topo e lista de opções à direita
// (o NPC fica na metade esquerda da tela, com zoom).
// Cada NPC cuida de uma parte do jogo:
// - Ferreiro: forjar facões novos (com partes de chefe, armas.js) e melhorar;
// - Baú de armas (nos Tanques): escolher a arma de cada mão;
// - Cozinheiro: montar o prato com até 3 ingredientes (itens.js), comido na hora (vale a próxima missão);
// - Quadro de missões: dificuldade (só as liberadas) → missão → partir;
// - Contador de histórias: dicas do jogo e histórias.
// Pessoas têm Conversar (a lista some, o NPC vai para o centro e fala uma frase por vez).
// Objetos (quadro) não falam: no lugar do balão aparece uma placa com o título.
// Criar ou escolher um item (ingrediente, facão) usa uma GRADE de quadradinhos: tocar seleciona,
// o balão mostra os detalhes e o botão de baixo faz a ação.
// O texto do balão aparece letra por letra; enquanto aparece, o NPC "fala" (gesticula).
// Comer o prato e forjar um facão tocam uma cutscene (cutscenes.js, pela tela do HUB).

import { obterSaveAtual, forjarArmaNova, melhorarArma, consertarArma, equiparArma, cozinharPrato, contarIngredientes } from './save.js';
import { INGREDIENTES, LIMITE_DE_INGREDIENTES, descreverEfeitos } from './itens.js';
import {
  TIPOS_DE_ARMA, RARIDADES, calcularDanoDaArma, calcularCustoDaMelhoria, escreverNomeDaArma, temMateriais, temAlgumMaterial,
  descreverArma, obterDurabilidade, obterDurabilidadeMaxima, estaQuebrada, calcularCustoDoConserto,
} from './armas.js';
import { NOMES_DOS_ITENS } from './coleta.js';
import { obterMiniaturaDoItem, obterMiniaturaDaArma } from './miniaturasDosItens.js';
import {
  DIFICULDADES, TREINO, TUTORIAIS, escreverEstrelas, contarMissoesCompletas, estaLiberada,
} from './missoes.js';

const LETRAS_POR_SEGUNDO = 38;
const TEMPO_DO_AVISO_NA_TELA = 2.5; // segundos que um aviso curto fica depois de escrito

// Dicas do Contador de histórias (o que o antigo Pai falava, sem ele)
const DICAS = [
  'Aqui no laboratório, arraste o dedo para os lados para girar e ir de um lugar a outro. Toque em alguém para conversar.',
  'Nas missões, arraste o dedo em qualquer lugar da tela para andar. Dois dedos se afastando aproximam a câmera.',
  'Nas missões você está sempre pronto para lutar: um toque rápido é um golpe de facão!',
  'Deslize o dedo para cima para travar a mira no inimigo mais perto, para os lados para trocar de alvo e para baixo para soltar.',
  'Os bichos não avisam antes de atacar. Repare no corpo deles: quando se preparam, saia do caminho!',
  'O Ferreiro forja facões novos com partes de chefe e melhora os que você tem. Para trocar a arma de cada mão, abra o Baú de armas, perto dos tanques.',
  'Cada golpe cansa. Com a stamina baixa, você erra mais! Pare de bater um pouquinho para recuperar o fôlego.',
  'Se você desmaiar, acorda de novo no tanque. Mas o que você coletou se perde, viu?',
  'Antes de sair, monte um prato com o Cozinheiro. O efeito dura a missão inteira!',
  'No Quadro de missões tem uma pasta de Tutoriais: lá você treina andar, fôlego e mira.',
  'Ervas, fungos e metais servem para muita coisa. O Ferreiro e o Cozinheiro vão adorar o que você trouxer!',
];

// Dados de cada NPC: nome, se é objeto, as opções (além de Conversar e Sair) e as falas.
// abrirDireto: o objeto já abre numa lista (o quadro abre nas dificuldades).
const DADOS_DOS_NPCS = {
  ferreiro: {
    nome: 'Ferreiro',
    opcoes: [{ id: 'armasNovas', nome: 'Armas novas' }, { id: 'melhorias', nome: 'Melhorias' }, { id: 'consertar', nome: 'Consertar' }],
    saudacoes: ['Ô de casa! Quer uma arma nova?', 'A forja está quente. O que vamos martelar hoje?'],
    conversas: [
      'Sucata de latão é ouro para mim. Traga tudo o que achar!',
      'Um facão bem afiado vale mais que dez golpes tortos.',
      'Com a garra e o pelo do Capelobo eu forjo um facão de osso que corta qualquer coisa.',
      'Facões de chefe precisam de partes do mesmo chefe para melhorar.',
      'Toda arma gasta com o uso. Tiro gasta muito! Arma quebrada bate fraco e não atira: traga aqui que eu conserto.',
      'Pistola e canhão dão um tiro com a mira travada. Depois, segure o dedo na tela para recarregar! Sem mira, a pistola dá coronhada e o canhão vira clava.',
    ],
  },
  cozinheiro: {
    nome: 'Cozinheiro',
    opcoes: [{ id: 'cozinhar', nome: 'Montar prato' }],
    saudacoes: ['Chegou na hora! O caldeirão está fervendo.', 'Saco vazio não para em pé. Vai comer algo antes de sair?'],
    conversas: [
      'Carne dá sustância: mais vida para aguentar pancada!',
      'Fungo de árvore cozido dá uma força nos braços... não pergunte como.',
      'Erva medicinal deixa as pernas leves. Corre que é uma beleza!',
      'Cabem só ' + LIMITE_DE_INGREDIENTES + ' ingredientes no prato. Escolha bem!',
    ],
  },
  bauDeArmas: {
    nome: 'Baú de armas',
    ehObjeto: true,
    opcoes: [{ id: 'maoDireita', nome: 'Mão direita' }, { id: 'maoEsquerda', nome: 'Mão esquerda' }],
    titulo: 'Baú de armas: escolha a mão para trocar a arma.',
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
      'Este laboratório já viu muita criatura acordar nos tanques. Cada uma com uma história.',
    ],
  },
};

export function obterNomeDoNpc(idDoNpc) {
  return DADOS_DOS_NPCS[idDoNpc].nome;
}

const PERGUNTA_DA_ARMA_NOVA = 'Me traga sucata ou partes de chefe que eu forjo uma arma novinha!';
const AVISO_SEM_PARTES = 'Você não tem nada que eu possa forjar. Traga sucata de latão das missões, ou o pelo e a garra do Capelobo!';
const PERGUNTA_DA_MELHORIA = 'Qual arma vamos deixar mais forte?';
const PERGUNTA_DO_CONSERTO = 'Qual arma eu conserto? Cada sucata de latão devolve um bom pedaço.';
const AVISO_SEM_CONSERTO = 'Suas armas estão inteiras! Volte quando elas estiverem gastas.';
const AVISO_SEM_MELHORIAS = 'Para melhorar, preciso de sucata de latão (e partes do chefe, nos facões de chefe). Traga das missões!';
const PERGUNTA_DO_PRATO = 'Toque nos ingredientes para pôr no prato (toque no prato para tirar). Você come na hora!';
const AVISO_SEM_INGREDIENTES = 'Sua sacola está vazia! Traga carne, fungos ou ervas das missões.';
const PERGUNTA_DA_MISSAO = 'Escolha a missão.';


// aoEscolherMissao(missao): o jogador escolheu uma missão (ou o treino), ver missoes.js
// aoTrocarArmas(): os facões equipados mudaram (a tela veste o personagem de novo)
// aoComerPrato(idsDosIngredientes, textoDosEfeitos, aoTerminar): toca a cutscene do prato
// aoForjarArma(arma, aoTerminar): toca a cutscene do facão novo
// aoSair(): o menu fechou
// aoAbrirEditorDeMapa(): o jogador escolheu o Editor de mapa no Quadro de missões
export function criarMenuDoNpc({ aoSair, aoEscolherMissao, aoTrocarArmas, aoComerPrato, aoForjarArma, aoAbrirEditorDeMapa }) {
  const interfaceDoNpc = document.getElementById('interfaceDoNpc');
  const listaDoNpc = document.getElementById('listaDoNpc');
  const balao = document.getElementById('balaoDoNpc');
  const textoDoBalao = document.getElementById('textoDoBalaoDoNpc');
  const botoesDaConversa = document.getElementById('botoesDaConversa');
  const botaoOutraFala = document.getElementById('botaoOutraFala');
  // A lista fica no meio da tela, às vezes em cima do NPC: o "clique" do mesmo toque que abriu
  // o menu cairia num botão da lista. Por isso a lista ignora toques logo depois de abrir.
  const TEMPO_SEM_TOQUE_DEPOIS_DE_ABRIR = 400; // milissegundos
  let momentoQueAbriu = 0;
  const estaLogoDepoisDeAbrir = () => performance.now() - momentoQueAbriu < TEMPO_SEM_TOQUE_DEPOIS_DE_ABRIR;
  listaDoNpc.addEventListener('click', (evento) => {
    if (estaLogoDepoisDeAbrir()) evento.stopPropagation();
  }, true); // fase de captura: chega antes dos botões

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

  // Grade de itens: cada célula tem ícone, nome e uma linha de detalhe (ex.: dano, "faltam").
  // celulas: [{ imagem, icone, nome, detalhe, arma, estaApagada, estaMarcada, estaSelecionada, aoTocar }]
  // arma: se a célula é uma arma do jogador, mostra a barra de durabilidade dela.
  // imagem: miniatura do modelo 3D do item (miniaturasDosItens.js); icone (emoji) só se não houver imagem.
  function criarGrade(celulas, classeExtra = '') {
    const grade = document.createElement('div');
    grade.className = 'gradeDoNpc' + classeExtra;
    for (const celula of celulas) {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'celulaDaGrade' + (celula.estaApagada ? ' emBreve' : '') + (celula.estaMarcada ? ' completa' : '') +
        (celula.estaSelecionada ? ' selecionada' : '');
      let icone;
      if (celula.imagem) {
        icone = document.createElement('img');
        icone.className = 'iconeDaCelula imagemDaCelula';
        icone.src = celula.imagem;
        icone.alt = '';
        icone.draggable = false;
      } else {
        icone = document.createElement('span');
        icone.className = 'iconeDaCelula';
        icone.textContent = celula.icone;
      }
      const nome = document.createElement('span');
      nome.className = 'nomeDaCelula';
      nome.textContent = celula.nome;
      const detalhe = document.createElement('span');
      detalhe.className = 'detalheDaCelula';
      detalhe.textContent = celula.detalhe || '';
      botao.append(icone, nome, detalhe);
      // Armas: barrinha de durabilidade embaixo (vermelha com 💥 se quebrou, GDD 9.7)
      if (celula.arma) {
        const barra = document.createElement('span');
        barra.className = 'durabilidadeDaCelula' + (estaQuebrada(celula.arma) ? ' quebrada' : '');
        const preenchimento = document.createElement('span');
        preenchimento.style.width = (obterDurabilidade(celula.arma) / obterDurabilidadeMaxima(celula.arma)) * 100 + '%';
        barra.append(preenchimento);
        botao.append(barra);
      }
      botao.addEventListener('click', celula.aoTocar);
      grade.append(botao);
    }
    return grade;
  }

  // Monta a tela de grade, de cima para baixo: botão de ação, a grade e Voltar.
  // botaoDeAcao pode ser null (nada selecionado, ou a ação já acontece no toque).
  function mostrarGrade(celulas, botaoDeAcao, aoVoltar) {
    const filhos = [];
    if (botaoDeAcao) filhos.push(botaoDeAcao);
    filhos.push(criarGrade(celulas), criarBotao('Voltar', aoVoltar));
    listaDoNpc.replaceChildren(...filhos);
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
    if (idDaOpcao === 'armasNovas') mostrarArmasNovas();
    else if (idDaOpcao === 'melhorias') mostrarMelhorias();
    else if (idDaOpcao === 'consertar') mostrarConsertos();
    else if (idDaOpcao === 'maoDireita') mostrarTrocaDeArma('direita');
    else if (idDaOpcao === 'maoEsquerda') mostrarTrocaDeArma('esquerda');
    else if (idDaOpcao === 'cozinhar') {
      pratoMontado.length = 0;
      mostrarPrato();
    }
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

  // Esconde o menu enquanto uma cutscene toca; mostrar() é chamado quando ela acaba
  function esconderParaACutscene() {
    listaDoNpc.hidden = true;
    balao.hidden = true;
  }

  // ---------- Ferreiro: armas novas (GDD 11) ----------

  // Grade com os tipos para os quais o jogador tem pelo menos um material.
  // Tocar seleciona (o balão mostra a receita); o botão Forjar (em cima da grade) forja e toca a cutscene.
  function mostrarArmasNovas(idSelecionado = null, fala = null) {
    const inventario = obterSaveAtual().inventario;
    const tipos = Object.entries(TIPOS_DE_ARMA).filter(([, tipo]) => tipo.custoParaCriar && temAlgumMaterial(inventario, tipo.custoParaCriar));
    if (tipos.length === 0) {
      mostrarSubmenu([], fala ? fala + ' ' + AVISO_SEM_PARTES : AVISO_SEM_PARTES);
      return;
    }
    const celulas = tipos.map(([idDoTipo, tipo]) => {
      const podeForjar = temMateriais(inventario, tipo.custoParaCriar);
      return {
        imagem: obterMiniaturaDaArma(idDoTipo), icone: tipo.icone, nome: tipo.nome,
        detalhe: podeForjar ? 'dano ' + tipo.danoBase + (tipo.maos === 2 ? ' · 2 mãos' : '') : 'faltam materiais', estaApagada: !podeForjar,
        estaSelecionada: idDoTipo === idSelecionado, aoTocar: () => mostrarArmasNovas(idDoTipo),
      };
    });
    let botaoDeAcao = null;
    if (idSelecionado) {
      const tipo = TIPOS_DE_ARMA[idSelecionado];
      const podeForjar = temMateriais(inventario, tipo.custoParaCriar);
      const descricao = tipo.nome + ': dano ' + tipo.danoBase + ' · ' + descreverArma(idSelecionado) + '. Preciso de ' + escreverCusto(tipo.custoParaCriar) + '.';
      botaoDeAcao = criarBotao('Forjar', () => {
        const arma = forjarArmaNova(idSelecionado);
        if (!arma) {
          falar('Faltam partes! ' + descricao);
          return;
        }
        esconderParaACutscene();
        aoForjarArma(arma, () => {
          listaDoNpc.hidden = false;
          mostrarArmasNovas(null, 'Pronto! ' + tipo.nome + ' novinho! Pegue no Baú de armas, perto dos tanques.');
        });
      }, podeForjar ? ' botaoDeAcao' : ' botaoDeAcao emBreve');
      fala = fala || descricao;
    }
    mostrarGrade(celulas, botaoDeAcao, voltarAoMenu);
    falar(fala || PERGUNTA_DA_ARMA_NOVA);
  }

  // ---------- Ferreiro: melhorias ----------

  // Grade com as armas que ainda podem subir de nível e para os quais há algum material.
  // Tocar seleciona (o balão mostra dano antes → depois e o custo); Melhorar em cima da grade.
  function mostrarMelhorias(idSelecionado = null, fala = null) {
    const save = obterSaveAtual();
    const armas = save.armas.filter((arma) => {
      const custo = calcularCustoDaMelhoria(arma);
      return custo && temAlgumMaterial(save.inventario, custo);
    });
    if (armas.length === 0) {
      mostrarSubmenu([], fala ? fala + ' ' + AVISO_SEM_MELHORIAS : AVISO_SEM_MELHORIAS);
      return;
    }
    const armaSelecionada = armas.find((arma) => arma.id === idSelecionado) || null;
    const celulas = armas.map((arma) => {
      const podeMelhorar = temMateriais(save.inventario, calcularCustoDaMelhoria(arma));
      return {
        imagem: obterMiniaturaDaArma(arma.tipo), icone: TIPOS_DE_ARMA[arma.tipo].icone, nome: escreverNomeDaArma(arma) + escreverOndeEsta(arma),
        detalhe: 'dano ' + calcularDanoDaArma(arma) + (podeMelhorar ? '' : ' · faltam'), estaApagada: !podeMelhorar, arma,
        estaSelecionada: arma === armaSelecionada, aoTocar: () => mostrarMelhorias(arma.id),
      };
    });
    let botaoDeAcao = null;
    if (armaSelecionada) {
      const custo = calcularCustoDaMelhoria(armaSelecionada);
      const podeMelhorar = temMateriais(save.inventario, custo);
      const descricao = escreverNomeDaArma(armaSelecionada) + ' (' + RARIDADES[armaSelecionada.raridade].nome + ', máx. +' +
        RARIDADES[armaSelecionada.raridade].nivelMaximo + '): dano ' + calcularDanoDaArma(armaSelecionada) + ' → ' +
        calcularDanoDaArma({ ...armaSelecionada, nivel: armaSelecionada.nivel + 1 }) + '. Preciso de ' + escreverCusto(custo) + '.';
      botaoDeAcao = criarBotao('Melhorar', () => {
        if (!melhorarArma(armaSelecionada.id)) {
          falar('Faltam materiais! ' + descricao);
          return;
        }
        aoTrocarArmas();
        mostrarMelhorias(armaSelecionada.id, 'Pronto! ' + escreverNomeDaArma(armaSelecionada) + ' agora dá ' + calcularDanoDaArma(armaSelecionada) + ' de dano!');
      }, podeMelhorar ? ' botaoDeAcao' : ' botaoDeAcao emBreve');
      fala = fala || descricao;
    }
    mostrarGrade(celulas, botaoDeAcao, voltarAoMenu);
    falar(fala || PERGUNTA_DA_MELHORIA);
  }

  // ---------- Ferreiro: consertar (GDD 9.7) ----------

  // Grade com as armas gastas. Tocar seleciona (o balão mostra durabilidade e custo em sucata);
  // Consertar em cima da grade deixa a arma inteira de novo.
  function mostrarConsertos(idSelecionado = null, fala = null) {
    const save = obterSaveAtual();
    const sucata = save.inventario.sucataDeLatao || 0;
    const armas = save.armas.filter((arma) => calcularCustoDoConserto(arma) > 0);
    if (armas.length === 0) {
      mostrarSubmenu([], fala ? fala + ' ' + AVISO_SEM_CONSERTO : AVISO_SEM_CONSERTO);
      return;
    }
    const armaSelecionada = armas.find((arma) => arma.id === idSelecionado) || null;
    const celulas = armas.map((arma) => {
      const custo = calcularCustoDoConserto(arma);
      return {
        imagem: obterMiniaturaDaArma(arma.tipo), icone: TIPOS_DE_ARMA[arma.tipo].icone, nome: escreverNomeDaArma(arma) + escreverOndeEsta(arma),
        detalhe: (estaQuebrada(arma) ? 'QUEBRADA · ' : '') + custo + ' sucata', estaApagada: sucata < custo, arma,
        estaSelecionada: arma === armaSelecionada, aoTocar: () => mostrarConsertos(arma.id),
      };
    });
    let botaoDeAcao = null;
    if (armaSelecionada) {
      const custo = calcularCustoDoConserto(armaSelecionada);
      const descricao = escreverNomeDaArma(armaSelecionada) + ': durabilidade ' + obterDurabilidade(armaSelecionada) + '/' +
        obterDurabilidadeMaxima(armaSelecionada) + '. Preciso de ' + escreverCusto({ sucataDeLatao: custo }) + '.';
      botaoDeAcao = criarBotao('Consertar', () => {
        if (consertarArma(armaSelecionada.id) !== 'consertou') {
          falar('Falta sucata! ' + descricao);
          return;
        }
        aoTrocarArmas();
        mostrarConsertos(null, 'Pronto! ' + escreverNomeDaArma(armaSelecionada) + ' novinha em folha!');
      }, sucata >= custo ? ' botaoDeAcao' : ' botaoDeAcao emBreve');
      fala = fala || descricao;
    }
    mostrarGrade(celulas, botaoDeAcao, voltarAoMenu);
    falar(fala || PERGUNTA_DO_CONSERTO);
  }

  // " (dir.)", " (esq.)" ou " (2 mãos)" se a arma está na mão
  function escreverOndeEsta(arma) {
    const save = obterSaveAtual();
    if (save.armaDireita === arma.id && save.armaEsquerda === arma.id) return ' (2 mãos)';
    if (save.armaDireita === arma.id) return ' (dir.)';
    if (save.armaEsquerda === arma.id) return ' (esq.)';
    return '';
  }

  // ---------- Baú de armas: equipar (qual arma vai em cada mão) ----------

  // Grade com todas as armas; a da mão fica marcada. Tocar equipa na hora (o personagem muda).
  // Arma de 2 mãos ocupa as duas mãos (save.js equiparArma cuida disso).
  function mostrarTrocaDeArma(lado, fala = null) {
    const save = obterSaveAtual();
    const idNaMao = lado === 'direita' ? save.armaDireita : save.armaEsquerda;
    const nomeDaMao = lado; // 'direita' ou 'esquerda'
    const celulas = save.armas.map((arma) => {
      const estaNaMao = arma.id === idNaMao;
      return {
        imagem: obterMiniaturaDaArma(arma.tipo), icone: TIPOS_DE_ARMA[arma.tipo].icone, nome: (estaNaMao ? '✓ ' : '') + escreverNomeDaArma(arma) + (estaNaMao ? '' : escreverOndeEsta(arma)),
        detalhe: 'dano ' + calcularDanoDaArma(arma) + (TIPOS_DE_ARMA[arma.tipo].maos === 2 ? ' · 2 mãos' : ''), estaMarcada: estaNaMao, arma,
        aoTocar: () => {
          equiparArma(lado, arma.id);
          aoTrocarArmas();
          const ehDeDuasMaos = TIPOS_DE_ARMA[arma.tipo].maos === 2;
          mostrarTrocaDeArma(lado, escreverNomeDaArma(arma) + (ehDeDuasMaos ? ' nas duas mãos.' : ' na mão ' + nomeDaMao + '.'));
        },
      };
    });
    mostrarGrade(celulas, null, voltarAoMenu);
    falar(fala || 'Qual arma vai na mão ' + nomeDaMao + '? O número é o dano; a barrinha é a durabilidade.');
  }

  // ---------- Cozinheiro: montar o prato e comer (GDD 10.2) ----------

  const pratoMontado = []; // ids dos ingredientes já postos no prato (até LIMITE_DE_INGREDIENTES)

  // De cima para baixo: o prato com 3 espaços (tocar num espaço tira o ingrediente), a grade
  // de ingredientes da sacola (tocar põe no prato), o botão "Cozinhar e comer" e Voltar.
  // "Cozinhar e comer" gasta os ingredientes, toca a cutscene e guarda os efeitos para a próxima missão.
  function mostrarPrato(fala = null) {
    const save = obterSaveAtual();
    if (save.efeitosDaProximaMissao.length > 0) {
      mostrarSubmenu([], (fala ? fala + ' ' : '') + 'Barriga cheia: ' + descreverEfeitos(save.efeitosDaProximaMissao).join(' ') +
        ' na próxima missão. Agora vá lutar!');
      return;
    }
    const idsDaSacola = Object.keys(INGREDIENTES).filter((id) => (save.inventario[id] || 0) > 0);
    if (idsDaSacola.length === 0) {
      mostrarSubmenu([], AVISO_SEM_INGREDIENTES);
      return;
    }
    const noPrato = contarIngredientes(pratoMontado);
    const pratoCheio = pratoMontado.length >= LIMITE_DE_INGREDIENTES;
    const celulasDoPrato = [];
    for (let i = 0; i < LIMITE_DE_INGREDIENTES; i++) {
      const idNoEspaco = pratoMontado[i];
      celulasDoPrato.push(idNoEspaco ? {
        imagem: obterMiniaturaDoItem(idNoEspaco), icone: INGREDIENTES[idNoEspaco].icone, nome: INGREDIENTES[idNoEspaco].nome, detalhe: 'tocar tira', estaMarcada: true,
        aoTocar: () => {
          pratoMontado.splice(i, 1);
          mostrarPrato();
        },
      } : { imagem: obterMiniaturaDoItem('pratoVazio'), icone: '🍽️', nome: 'vazio', detalhe: '', estaApagada: true, aoTocar: () => {} });
    }
    const celulasDaSacola = idsDaSacola.map((id) => {
      const sobra = save.inventario[id] - (noPrato[id] || 0);
      return {
        imagem: obterMiniaturaDoItem(id), icone: INGREDIENTES[id].icone, nome: INGREDIENTES[id].nome + ' (' + sobra + ')', detalhe: INGREDIENTES[id].descricao,
        estaApagada: sobra <= 0 || pratoCheio,
        aoTocar: () => {
          if (sobra <= 0 || pratoCheio) return;
          pratoMontado.push(id);
          mostrarPrato();
        },
      };
    });
    const botaoDeAcao = criarBotao('Cozinhar e comer', () => {
      const ingredientes = [...pratoMontado];
      const resultado = cozinharPrato(ingredientes);
      if (resultado === 'vazio') {
        falar('Ponha pelo menos um ingrediente no prato!');
        return;
      }
      if (resultado !== 'comeu') {
        mostrarPrato();
        return;
      }
      pratoMontado.length = 0;
      esconderParaACutscene();
      aoComerPrato(ingredientes, descreverEfeitos(ingredientes).join('  '), () => {
        listaDoNpc.hidden = false;
        mostrarPrato('Bom apetite!');
      });
    }, pratoMontado.length > 0 ? ' botaoDeAcao' : ' botaoDeAcao emBreve');
    listaDoNpc.replaceChildren(
      criarGrade(celulasDoPrato, ' gradeDoPrato'),
      criarGrade(celulasDaSacola),
      botaoDeAcao,
      criarBotao('Voltar', voltarAoMenu)
    );
    const efeitos = descreverEfeitos(pratoMontado);
    falar(fala || (pratoMontado.length > 0 ? 'No prato: ' + efeitos.join(' ') + ' (' + pratoMontado.length + '/' + LIMITE_DE_INGREDIENTES + ')' : PERGUNTA_DO_PRATO));
  }

  // ---------- Quadro de missões (GDD 8) ----------

  // Dificuldades: só aparecem as liberadas e que já têm missões (as outras ficam
  // escondidas). Cada uma mostra quantas missões já foram completadas. A lista é refeita
  // toda vez (o save muda).
  function mostrarDificuldades() {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = DIFICULDADES
      .filter((dificuldade, indice) => estaLiberada(indice, missoesCompletas) && dificuldade.missoes.length > 0)
      .map((dificuldade) => {
        const estrelas = escreverEstrelas(dificuldade.estrelas);
        const completas = contarMissoesCompletas(dificuldade, missoesCompletas);
        return criarBotao(estrelas + ' ' + dificuldade.bioma + ' (' + completas + '/' + dificuldade.missoes.length + ')', () => mostrarMissoes(dificuldade));
      });
    const tutoriaisCompletos = TUTORIAIS.filter((tutorial) => missoesCompletas.includes(tutorial.id)).length;
    botoes.push(criarBotao('📁 Tutoriais (' + tutoriaisCompletos + '/' + TUTORIAIS.length + ')', mostrarTutoriais));
    botoes.push(criarBotao('Treino', () => entrarNaMissao(TREINO)));
    botoes.push(criarBotao('🧱 Editor de mapa', () => {
      fechar();
      aoAbrirEditorDeMapa();
    }));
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

  // Pasta de tutoriais (GDD 8.1): sempre aberta e opcional, com ✓ nos já feitos
  function mostrarTutoriais() {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = TUTORIAIS.map((tutorial) => {
      const estaCompleto = missoesCompletas.includes(tutorial.id);
      return criarBotao((estaCompleto ? '✓ ' : '') + tutorial.nome, () => entrarNaMissao(tutorial), estaCompleto ? ' completa' : '');
    });
    botoes.push(criarBotao('Voltar', mostrarDificuldades));
    listaDoNpc.replaceChildren(...botoes);
    falar('Tutoriais: cada um ensina uma coisa, passo a passo.');
  }

  // Escolheu a missão: parte na hora (as comidas já foram comidas com o Cozinheiro)
  function entrarNaMissao(missao) {
    partirParaAMissao(missao);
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
      momentoQueAbriu = performance.now();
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
