// Menu dos NPCs do HUB (GDD 7): balão de fala no topo e lista de opções à direita
// (o NPC fica na metade esquerda da tela, com zoom).
// Cada NPC cuida de uma parte do jogo:
// - Ferreiro: só conversa (versão 0.20.63: só existe o Espadão, sem forja nem melhorias);
// - Baú de armas (na Tenda-laboratório, ao lado dos tanques): o inventário;
// - Cozinheiro: montar o espeto com até 3 ingredientes (itens.js), comido na hora (vale a próxima missão);
// - Quadro de missões: o cartão da missão (com o ícone do alvo) → partir; e o editor de mapa;
// Pessoas têm Conversar (a lista some, o NPC vai para o centro e fala uma frase por vez).
// Objetos (quadro) não falam: no lugar do balão aparece uma placa com o título.
// Escolher um item (ingrediente, item do inventário) usa uma GRADE de quadradinhos: tocar seleciona,
// o balão mostra os detalhes e o botão de baixo faz a ação.
// O texto do balão aparece letra por letra; enquanto aparece, o NPC "fala" (gesticula).
// Comer o espeto toca uma cutscene (cutscenes.js, pela tela do HUB).

import { obterSaveAtual, lerRecordeDoLabirinto, cozinharPrato, contarIngredientes, excluirItemDoInventario } from './save.js';
import { INGREDIENTES, LIMITE_DE_INGREDIENTES, NOMES_DOS_ITENS, descreverEfeitos, descreverEfeitosEmPalavras } from './itens.js';
import { obterMiniaturaDoItem, obterMiniaturaDaArma } from './miniaturasDosItens.js';
import { DIFICULDADES, EXPLORACOES, ARCADES, LABIRINTO, escreverEstrelas, estaLiberada, estaLiberadoNoArcade } from './missoes.js';
import { registrarAcaoDoTutorial } from './tutoriais.js';

const LETRAS_POR_SEGUNDO = 38;
const TEMPO_DO_AVISO_NA_TELA = 2.5; // segundos que um aviso curto fica depois de escrito

// Dados de cada NPC: nome, se é objeto, as opções (além de Conversar e Sair) e as falas.
// abrirDireto: o objeto já abre numa lista (o quadro abre nas dificuldades).
const DADOS_DOS_NPCS = {
  ferreiro: {
    nome: 'Ferreiro',
    opcoes: [], // Armas novas e Melhorias saíram na versão 0.20.63 (só o Espadão)
    saudacoes: ['Ô de casa! Como vai esse espadão?', 'A forja está quente. Cuidado onde pisa!'],
    conversas: [
      'Espadão pesa, mas acerta quem estiver em volta. Arma boa é a que acerta!',
      'Bicho que apanha nove vezes cai. Você também: não fique parado na frente deles.',
      'Pule! Pular é mais rápido que terminar um golpe.',
    ],
  },
  cozinheiro: {
    nome: 'Cozinheiro',
    opcoes: [{ id: 'cozinhar', nome: 'Montar espeto' }],
    saudacoes: ['Chegou na hora! A brasa está no ponto.', 'Saco vazio não para em pé. Bora de espetinho antes de sair?'],
    conversas: [
      'Carne dá sustância: mais vida para aguentar pancada!',
      'Erva de agilidade deixa as pernas leves. Corre que é uma beleza!',
      'Cabem só ' + LIMITE_DE_INGREDIENTES + ' pedaços no espeto. Escolha bem!',
    ],
  },
  bauDeArmas: {
    nome: 'Baú de armas',
    ehObjeto: true,
    // Inventário: os itens em grade, com o botão Excluir. O Escolher arma saiu na versão 0.20.63
    // (só o Espadão).
    opcoes: [{ id: 'inventario', nome: 'Inventário' }],
    titulo: 'Baú de armas: veja o inventário.',
  },
  quadroDeMissoes: {
    nome: 'Quadro de missões',
    ehObjeto: true,
    opcoes: [],
    abrirDireto: 'missoes',
    titulo: 'Quadro de missões: escolha uma pasta de missões.',
  },
};

export function obterNomeDoNpc(idDoNpc) {
  return DADOS_DOS_NPCS[idDoNpc].nome;
}

const PERGUNTA_DO_ESPETO = 'Toque nos ingredientes para pôr no espeto (toque no pedaço para tirar). Você come na hora!';
const AVISO_SEM_INGREDIENTES = 'Sua sacola está vazia! Traga carne, fungos ou ervas das missões.';
const PERGUNTA_DA_MISSAO = 'Escolha uma pasta de missões.';


// aoEscolherMissao(missao): o jogador escolheu uma missão (ou o treino), ver missoes.js
// aoAbrirEspeto(ids) / aoMudarEspeto(ids) / aoFecharEspeto(): a vista da mão com o espeto (espeto.js)
// aoComerEspeto(idsDosIngredientes, textoDosEfeitos, aoTerminar): toca a cutscene de comer o espeto
// aoSair(): o menu fechou
export function criarMenuDoNpc({
  aoSair, aoEscolherMissao, aoAbrirEspeto, aoMudarEspeto, aoFecharEspeto, aoComerEspeto,
}) {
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
  let falasDaConversa = []; // a lista que "Mais uma" percorre (conversas)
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

  // Cada opção também é um passo dos tutoriais dos NPCs (tutoriais.js, versão 0.20.36)
  function abrirOpcao(idDaOpcao) {
    if (idDaOpcao === 'cozinhar') registrarAcaoDoTutorial('montarPrato');
    if (idDaOpcao === 'inventario') mostrarInventario();
    else if (idDaOpcao === 'cozinhar') {
      espetoMontado.length = 0;
      mostrarEspeto();
    }
    else if (idDaOpcao === 'missoes') mostrarQuadro();
  }

  // Volta para a lista principal (o quadro, que abre direto nos cartões das missões, volta para eles)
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

  // Esconde o menu enquanto uma cutscene toca; mostrar() é chamado quando ela acaba
  function esconderParaACutscene() {
    listaDoNpc.hidden = true;
    balao.hidden = true;
  }

  // ---------- Baú de armas: inventário ----------
  // Versão 0.20.63 (decisão do dono): só existe o Espadão. Saíram as Armas novas e as Melhorias
  // do Ferreiro e o Escolher arma do Baú (estão no histórico do git, versão 0.20.62).

  // Inventário em grade (versão 0.20.43, decisão do dono): tocar num item seleciona; o botão
  // Excluir (em cima) pergunta antes e apaga a pilha toda.
  function mostrarInventario(idSelecionado = null, fala = null) {
    const inventario = obterSaveAtual().inventario;
    const itens = Object.entries(inventario).filter(([, quantidade]) => quantidade > 0);
    if (itens.length === 0) {
      mostrarSubmenu([], fala || 'O inventário está vazio.');
      return;
    }
    const celulas = itens.map(([idDoItem, quantidade]) => ({
      imagem: obterMiniaturaDoItem(idDoItem), icone: '📦', nome: NOMES_DOS_ITENS[idDoItem] || idDoItem,
      detalhe: '×' + quantidade, estaSelecionada: idDoItem === idSelecionado,
      aoTocar: () => mostrarInventario(idDoItem),
    }));
    let botaoDeAcao = null;
    if (idSelecionado && inventario[idSelecionado] > 0) {
      botaoDeAcao = criarBotao('Excluir', () => perguntarSeExclui(idSelecionado), ' botaoDeAcao');
      fala = fala || (NOMES_DOS_ITENS[idSelecionado] || idSelecionado) + ': ' + inventario[idSelecionado] + '.';
    }
    mostrarGrade(celulas, botaoDeAcao, voltarAoMenu);
    falar(fala || 'Seu inventário. Toque num item para excluir.');
  }

  // Confirmação antes de apagar a pilha toda (não dá para desfazer)
  function perguntarSeExclui(idDoItem) {
    const quantidade = obterSaveAtual().inventario[idDoItem] || 0;
    const nome = NOMES_DOS_ITENS[idDoItem] || idDoItem;
    listaDoNpc.replaceChildren(
      criarBotao('Sim, excluir', () => {
        excluirItemDoInventario(idDoItem);
        mostrarInventario(null, quantidade + ' ' + nome + ' excluído.');
      }, ' botaoDeAcao'),
      criarBotao('Cancelar', () => mostrarInventario(idDoItem)),
    );
    falar('Excluir ' + quantidade + ' ' + nome + '? Não dá para desfazer.');
  }

  // ---------- Cozinheiro: montar o espeto e comer (GDD 10.2) ----------

  const espetoMontado = []; // ids dos ingredientes já no espeto (até LIMITE_DE_INGREDIENTES)
  let estaMontandoEspeto = false;

  // Vista do espeto (versão 0.20.55, decisão do dono): a câmera mostra só a mão segurando o
  // espeto, à esquerda (versão 0.20.56); a lista fica à direita com a grade de ingredientes da
  // sacola (tocar põe no espeto, já assado), "Comer" e Voltar. Tocar num pedaço do espeto tira
  // ele (tirarDoEspeto, chamado pela tela do HUB). "Comer" gasta os ingredientes, toca a
  // cutscene e os efeitos ficam para a próxima missão. Dá para comer de novo (versão 0.20.56):
  // os efeitos do espeto mais novo SUBSTITUEM os do anterior.
  function mostrarEspeto(fala = null) {
    const save = obterSaveAtual();
    const idsDaSacola = Object.keys(INGREDIENTES).filter((id) => (save.inventario[id] || 0) > 0);
    if (idsDaSacola.length === 0 && espetoMontado.length === 0) {
      sairDoEspeto();
      mostrarSubmenu([], AVISO_SEM_INGREDIENTES);
      return;
    }
    if (!estaMontandoEspeto) {
      estaMontandoEspeto = true;
      interfaceDoNpc.classList.add('modoEspeto');
      aoAbrirEspeto([...espetoMontado]);
    } else {
      aoMudarEspeto([...espetoMontado]);
    }
    const noEspeto = contarIngredientes(espetoMontado);
    const espetoCheio = espetoMontado.length >= LIMITE_DE_INGREDIENTES;
    const celulasDaSacola = idsDaSacola.map((id) => {
      const sobra = save.inventario[id] - (noEspeto[id] || 0);
      return {
        imagem: obterMiniaturaDoItem(id), icone: INGREDIENTES[id].icone, nome: INGREDIENTES[id].nome + ' (' + sobra + ')', detalhe: INGREDIENTES[id].descricao,
        estaApagada: sobra <= 0 || espetoCheio,
        aoTocar: () => {
          if (sobra <= 0 || espetoCheio) return;
          espetoMontado.push(id);
          registrarAcaoDoTutorial('porIngrediente');
          mostrarEspeto();
        },
      };
    });
    const botaoDeAcao = criarBotao('Comer', () => {
      const ingredientes = [...espetoMontado];
      const resultado = cozinharPrato(ingredientes);
      if (resultado === 'vazio') {
        falar('Ponha pelo menos um pedaço no espeto!');
        return;
      }
      if (resultado !== 'comeu') {
        mostrarEspeto();
        return;
      }
      espetoMontado.length = 0;
      registrarAcaoDoTutorial('comerPrato');
      esconderParaACutscene();
      // Depois de comer, o menu fecha e a câmera volta para o lugar de sempre
      aoComerEspeto(ingredientes, descreverEfeitosEmPalavras(ingredientes).join('   '), () => {
        sairDoEspeto();
        listaDoNpc.hidden = false;
        fechar();
      });
    }, espetoMontado.length > 0 ? ' botaoDeAcao' : ' botaoDeAcao emBreve');
    listaDoNpc.replaceChildren(
      criarGrade(celulasDaSacola),
      botaoDeAcao,
      criarBotao('Voltar', () => {
        sairDoEspeto();
        voltarAoMenu();
      })
    );
    const efeitos = descreverEfeitos(espetoMontado);
    const jaComido = save.efeitosDaProximaMissao;
    const textoDoQueJaComeu = jaComido.length > 0 ? 'Já comeu: ' + descreverEfeitos(jaComido).join(' ') + '. O espeto novo troca esses efeitos.' : PERGUNTA_DO_ESPETO;
    falar(fala || (espetoMontado.length > 0 ? 'No espeto: ' + efeitos.join(' ') + ' (' + espetoMontado.length + '/' + LIMITE_DE_INGREDIENTES + ')' : textoDoQueJaComeu));
  }

  // Tocou num pedaço do espeto: tira ele
  function tirarDoEspeto(indice) {
    if (!estaMontandoEspeto || indice >= espetoMontado.length) return;
    espetoMontado.splice(indice, 1);
    mostrarEspeto();
  }

  function sairDoEspeto() {
    if (!estaMontandoEspeto) return;
    estaMontandoEspeto = false;
    interfaceDoNpc.classList.remove('modoEspeto');
    aoFecharEspeto();
  }

  // ---------- Quadro de missões (GDD 8) ----------

  // O quadro (versão 0.20.58, decisão do dono): mostra direto a lista do Arcade, uma fase por
  // chefe. As fases ainda trancadas aparecem mais escuras e não abrem. As pastas Missões e
  // Exploração ficaram escondidas (o código delas continua aqui, para voltar se o dono quiser).
  // A lista é refeita toda vez (o save muda).
  function mostrarQuadro() {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = ARCADES.map((fase, indice) => {
      const estaTrancada = !estaLiberadoNoArcade(indice, missoesCompletas);
      return criarCartaoDaMissao(fase, { estrelas: 0, bioma: fase.bioma }, missoesCompletas.includes(fase.id), estaTrancada);
    });
    // Labirinto (versão 0.20.64, pedido do dono): embaixo das fases, sempre liberado, com o recorde
    const recorde = lerRecordeDoLabirinto();
    botoes.push(criarCartaoDaMissao(LABIRINTO, { estrelas: 0, bioma: recorde > 0 ? 'Recorde: andar ' + recorde : 'Desça o mais fundo que puder' }, false));
    // O quadro abre direto aqui: o último botão fecha o menu
    botoes.push(dados.abrirDireto === 'missoes' ? criarBotao('Sair', fechar) : criarBotao('Voltar', voltarAoMenu));
    listaDoNpc.replaceChildren(...botoes);
    falar('Arcade: 3 ondas de inimigos e o chefe. Vença uma fase para liberar a próxima. Ou entre no Labirinto e desça andar por andar!');
  }

  // Botões antigos do quadro (escondidos desde a versão 0.20.58): Missões e Exploração
  function mostrarQuadroDeMissoes() {
    const botoes = [
      criarBotao('Missões', mostrarPastaDasMissoes),
      // Exploração (versão 0.20.9): pasta sempre aberta, sem estrelas
      criarBotao('Exploração', mostrarPastaDeExploracao),
      criarBotao('Voltar', mostrarQuadro),
    ];
    listaDoNpc.replaceChildren(...botoes);
    falar(dados.titulo || PERGUNTA_DA_MISSAO);
  }

  // Pasta "Missões": uma pasta por dificuldade ("Missões ★★"). Pasta trancada não aparece
  // (versão 0.20.3) até completar mais da metade da anterior.
  function mostrarPastaDasMissoes() {
    registrarAcaoDoTutorial('abrirPastaDasMissoes');
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = [];
    DIFICULDADES.forEach((dificuldade, indice) => {
      if (dificuldade.missoes.length === 0 || !estaLiberada(indice, missoesCompletas)) return;
      botoes.push(criarBotao('Missões ' + escreverEstrelas(dificuldade.estrelas), () => mostrarPastaDeMissoes(indice)));
    });
    botoes.push(criarBotao('Voltar', mostrarQuadroDeMissoes));
    listaDoNpc.replaceChildren(...botoes);
    falar('Missões: escolha a dificuldade.');
  }

  // Dentro da pasta: um cartão por missão (ícone quadrado do alvo no canto) e Voltar
  function mostrarPastaDeMissoes(indiceDaDificuldade) {
    if (indiceDaDificuldade > 0) registrarAcaoDoTutorial('abrirPastaDificil');
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const dificuldade = DIFICULDADES[indiceDaDificuldade];
    const botoes = dificuldade.missoes.map((missao) => criarCartaoDaMissao(missao, dificuldade, missoesCompletas.includes(missao.id)));
    botoes.push(criarBotao('Voltar', mostrarPastaDasMissoes));
    listaDoNpc.replaceChildren(...botoes);
    falar('Missões ' + escreverEstrelas(dificuldade.estrelas) + '. Escolha uma.');
  }

  // Pasta da Exploração: um cartão por mapa (andar livre, sem objetivo)
  function mostrarPastaDeExploracao() {
    registrarAcaoDoTutorial('abrirExploracao');
    const botoes = EXPLORACOES.map((missao) => criarCartaoDaMissao(missao, { estrelas: 0, bioma: missao.bioma }, false));
    botoes.push(criarBotao('Voltar', mostrarQuadroDeMissoes));
    listaDoNpc.replaceChildren(...botoes);
    falar('Exploração: ande livre pelo mapa e volte quando quiser.');
  }

  // Cartão da missão: ícone quadrado do alvo (miniatura 3D) no canto esquerdo, o nome e o lugar.
  // estaTrancada (arcade): mais escuro, com cadeado, e o toque não faz nada
  function criarCartaoDaMissao(missao, dificuldade, estaCompleta, estaTrancada = false) {
    const cartao = document.createElement('button');
    cartao.type = 'button';
    cartao.className = 'cartaoDaMissao' + (estaCompleta ? ' completa' : '') + (estaTrancada ? ' trancada' : '');
    const idDaMiniatura = missao.idDaMiniatura || missao.idDoChefe;
    const imagem = missao.armaDaMiniatura ? obterMiniaturaDaArma(missao.armaDaMiniatura)
      : idDaMiniatura ? obterMiniaturaDoItem(idDaMiniatura) : null;
    const icone = document.createElement(imagem ? 'img' : 'span');
    icone.className = 'iconeDaMissao';
    if (!imagem && missao.icone) icone.textContent = missao.icone;
    if (imagem) {
      icone.src = imagem;
      icone.alt = '';
      icone.draggable = false;
    }
    const textos = document.createElement('span');
    textos.className = 'textosDaMissao';
    const nome = document.createElement('span');
    nome.className = 'nomeDaMissao';
    nome.textContent = missao.nome;
    const lugar = document.createElement('span');
    lugar.className = 'lugarDaMissao';
    lugar.textContent = estaTrancada ? '🔒 Vença a fase anterior'
      : (dificuldade.estrelas ? escreverEstrelas(dificuldade.estrelas) + ' ' : '') + (missao.bioma || dificuldade.bioma);
    textos.append(nome, lugar);
    cartao.append(icone, textos);
    // Fase vencida (versão 0.20.61, pedido do dono): um ✓ grande no lado direito do cartão
    if (estaCompleta) {
      const marca = document.createElement('span');
      marca.className = 'marcaDeCompleta';
      marca.setAttribute('aria-label', 'Vencida');
      cartao.append(marca);
    }
    if (estaTrancada) cartao.setAttribute('aria-disabled', 'true');
    else cartao.addEventListener('click', () => entrarNaMissao(missao));
    return cartao;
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
    sairDoEspeto();
    npcAberto = null;
    interfaceDoNpc.hidden = true;
    balao.hidden = true;
    aoSair();
  }

  return {
    estaAberto: () => npcAberto !== null,
    estaConversando: () => estaConversando,
    estaMontandoEspeto: () => estaMontandoEspeto,
    tirarDoEspeto,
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
      sairDoEspeto();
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
