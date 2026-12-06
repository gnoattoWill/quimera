// Menu dos NPCs do HUB (GDD 7): balão de fala no topo e lista de opções à direita
// (o NPC fica na metade esquerda da tela, com zoom).
// Cada NPC cuida de uma parte do jogo:
// - Costureira: braços novos (mãos feitas com partes de chefe, maos.js);
// - Armário de braços: escolher a mão de cada braço;
// - Ferreiro: melhorias das mãos;
// - Cozinheiro: cozinhar comidas (itens.js), comidas na hora (até 3, valem a próxima missão);
// - Quadro de missões: dificuldade (só as liberadas) → missão → partir;
// - Contador de histórias: dicas do jogo e histórias.
// Pessoas têm Conversar (a lista some, o NPC vai para o centro e fala uma frase por vez).
// Objetos (armário, quadro) não falam: no lugar do balão aparece uma placa com o título.
// Criar ou escolher um item (comida, mão) usa uma GRADE de quadradinhos: tocar seleciona,
// o balão mostra os detalhes e o botão de baixo faz a ação.
// O texto do balão aparece letra por letra; enquanto aparece, o NPC "fala" (gesticula).

import { obterSaveAtual, criarMaoNova, melhorarMao, equiparMao, cozinharComida } from './save.js';
import { COMIDAS, LIMITE_DE_EFEITOS, descreverEfeitos } from './itens.js';
import {
  TIPOS_DE_MAO, RARIDADES, calcularDanoDaMao, calcularCustoDaMelhoria, escreverNomeDaMao, temMateriais, temAlgumMaterial,
} from './maos.js';
import { NOMES_DOS_ITENS } from './coleta.js';
import {
  DIFICULDADES, TREINO, TUTORIAIS, escreverEstrelas, contarMissoesCompletas, estaLiberada,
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
  'Antes de sair, coma alguma coisa com o Cozinheiro. O efeito dura a missão inteira!',
  'No Quadro de missões tem uma pasta de Tutoriais: lá você treina andar, fôlego e mira.',
  'Ervas, fungos e metais servem para muita coisa. O Ferreiro e o Cozinheiro vão adorar o que você trouxer!',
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
  cozinheiro: {
    nome: 'Cozinheiro',
    opcoes: [{ id: 'cozinhar', nome: 'Cozinhar' }],
    saudacoes: ['Chegou na hora! O caldeirão está fervendo.', 'Saco vazio não para em pé. Vai comer algo antes de sair?'],
    conversas: [
      'Um ensopado de ervas deixa a pele dura como couro. Mais vida para aguentar pancada!',
      'Espetinho de cogumelo dá uma força nos braços... não pergunte como.',
      'Cabem só ' + LIMITE_DE_EFEITOS + ' pratos na barriga antes de cada missão. Escolha bem!',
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
const PERGUNTA_DA_COZINHA = 'O que eu cozinho? Você come na hora e o efeito dura a próxima missão.';
const PERGUNTA_DA_MISSAO = 'Escolha a missão.';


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

  // Grade de itens: cada célula tem ícone, nome e uma linha de detalhe (ex.: dano, "faltam").
  // celulas: [{ icone, nome, detalhe, estaApagada, estaMarcada, estaSelecionada, aoTocar }]
  function criarGrade(celulas) {
    const grade = document.createElement('div');
    grade.className = 'gradeDoNpc';
    for (const celula of celulas) {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'celulaDaGrade' + (celula.estaApagada ? ' emBreve' : '') + (celula.estaMarcada ? ' completa' : '') +
        (celula.estaSelecionada ? ' selecionada' : '');
      const icone = document.createElement('span');
      icone.className = 'iconeDaCelula';
      icone.textContent = celula.icone;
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

  // Monta a tela de grade: botão de ação (embaixo, perto do dedo), a grade e Voltar.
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
    if (idDaOpcao === 'bracosNovos') mostrarBracosNovos();
    else if (idDaOpcao === 'melhorias') mostrarMelhorias();
    else if (idDaOpcao === 'bracoDireito') mostrarTrocaDeBraco('direita');
    else if (idDaOpcao === 'bracoEsquerdo') mostrarTrocaDeBraco('esquerda');
    else if (idDaOpcao === 'cozinhar') mostrarCozinha();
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

  // "faltam materiais" ou "pode fazer", para a linha de detalhe da célula
  function escreverSePode(pode) {
    return pode ? 'pode fazer' : 'faltam materiais';
  }

  // "2 Pelo do Capelobo (tem 1), 1 Garra do Capelobo (tem 0)"
  function escreverCusto(custo) {
    const inventario = obterSaveAtual().inventario;
    return Object.entries(custo)
      .map(([material, quantidade]) => quantidade + ' ' + NOMES_DOS_ITENS[material] + ' (tem ' + (inventario[material] || 0) + ')')
      .join(', ');
  }

  // ---------- Costureira: braços novos (etapa 15, GDD 11) ----------

  // Grade com os tipos para os quais o jogador tem pelo menos um material.
  // Tocar seleciona (o balão mostra a receita); o botão Criar embaixo cria a mão.
  function mostrarBracosNovos(idSelecionado = null, fala = null) {
    const inventario = obterSaveAtual().inventario;
    const tipos = Object.entries(TIPOS_DE_MAO).filter(([, tipo]) => tipo.custoParaCriar && temAlgumMaterial(inventario, tipo.custoParaCriar));
    if (tipos.length === 0) {
      mostrarSubmenu([], AVISO_SEM_PARTES);
      return;
    }
    const celulas = tipos.map(([idDoTipo, tipo]) => {
      const podeCriar = temMateriais(inventario, tipo.custoParaCriar);
      return {
        icone: tipo.icone, nome: tipo.nome, detalhe: escreverSePode(podeCriar), estaApagada: !podeCriar,
        estaSelecionada: idDoTipo === idSelecionado, aoTocar: () => mostrarBracosNovos(idDoTipo),
      };
    });
    let botaoDeAcao = null;
    if (idSelecionado) {
      const tipo = TIPOS_DE_MAO[idSelecionado];
      const podeCriar = temMateriais(inventario, tipo.custoParaCriar);
      const descricao = tipo.nome + ': dano ' + tipo.danoBase + '. Preciso de ' + escreverCusto(tipo.custoParaCriar) + '.';
      botaoDeAcao = criarBotao('Criar', () => {
        if (!criarMaoNova(idSelecionado)) {
          falar('Faltam partes! ' + descricao);
          return;
        }
        mostrarBracosNovos(null, 'Pronto! ' + tipo.nome + ' novinha! Vá ao armário de braços para colocar num braço.');
      }, podeCriar ? ' botaoDeAcao' : ' botaoDeAcao emBreve');
      fala = fala || descricao;
    }
    mostrarGrade(celulas, botaoDeAcao, voltarAoMenu);
    falar(fala || PERGUNTA_DO_BRACO_NOVO);
  }

  // ---------- Ferreiro: melhorias ----------

  // Grade com as mãos que ainda podem subir de nível e para as quais há algum material.
  // Tocar seleciona (o balão mostra dano antes → depois e o custo); Melhorar embaixo.
  function mostrarMelhorias(idSelecionado = null, fala = null) {
    const save = obterSaveAtual();
    const maos = save.maos.filter((mao) => {
      const custo = calcularCustoDaMelhoria(mao);
      return custo && temAlgumMaterial(save.inventario, custo);
    });
    if (maos.length === 0) {
      mostrarSubmenu([], fala ? fala + ' ' + AVISO_SEM_MELHORIAS : AVISO_SEM_MELHORIAS);
      return;
    }
    const maoSelecionada = maos.find((mao) => mao.id === idSelecionado) || null;
    const celulas = maos.map((mao) => {
      const podeMelhorar = temMateriais(save.inventario, calcularCustoDaMelhoria(mao));
      return {
        icone: TIPOS_DE_MAO[mao.tipo].icone, nome: escreverNomeDaMao(mao) + escreverOndeEsta(mao),
        detalhe: 'dano ' + calcularDanoDaMao(mao) + (podeMelhorar ? '' : ' · faltam'), estaApagada: !podeMelhorar,
        estaSelecionada: mao === maoSelecionada, aoTocar: () => mostrarMelhorias(mao.id),
      };
    });
    let botaoDeAcao = null;
    if (maoSelecionada) {
      const custo = calcularCustoDaMelhoria(maoSelecionada);
      const podeMelhorar = temMateriais(save.inventario, custo);
      const descricao = escreverNomeDaMao(maoSelecionada) + ' (' + RARIDADES[maoSelecionada.raridade].nome + ', máx. +' +
        RARIDADES[maoSelecionada.raridade].nivelMaximo + '): dano ' + calcularDanoDaMao(maoSelecionada) + ' → ' +
        calcularDanoDaMao({ ...maoSelecionada, nivel: maoSelecionada.nivel + 1 }) + '. Preciso de ' + escreverCusto(custo) + '.';
      botaoDeAcao = criarBotao('Melhorar', () => {
        if (!melhorarMao(maoSelecionada.id)) {
          falar('Faltam materiais! ' + descricao);
          return;
        }
        aoTrocarMaos();
        mostrarMelhorias(maoSelecionada.id, 'Pronto! ' + escreverNomeDaMao(maoSelecionada) + ' agora dá ' + calcularDanoDaMao(maoSelecionada) + ' de dano!');
      }, podeMelhorar ? ' botaoDeAcao' : ' botaoDeAcao emBreve');
      fala = fala || descricao;
    }
    mostrarGrade(celulas, botaoDeAcao, voltarAoMenu);
    falar(fala || PERGUNTA_DA_MELHORIA);
  }

  // " (dir.)" / " (esq.)" se a mão está equipada
  function escreverOndeEsta(mao) {
    const save = obterSaveAtual();
    if (save.maoDireita === mao.id) return ' (dir.)';
    if (save.maoEsquerda === mao.id) return ' (esq.)';
    return '';
  }

  // ---------- Armário de braços: trocar mão direita e esquerda ----------

  // Grade com todas as mãos; a do braço fica marcada. Tocar equipa na hora (o personagem muda).
  function mostrarTrocaDeBraco(lado, fala = null) {
    const save = obterSaveAtual();
    const idNoBraco = lado === 'direita' ? save.maoDireita : save.maoEsquerda;
    const nomeDoBraco = lado === 'direita' ? 'direito' : 'esquerdo';
    const celulas = save.maos.map((mao) => {
      const estaNoBraco = mao.id === idNoBraco;
      return {
        icone: TIPOS_DE_MAO[mao.tipo].icone, nome: (estaNoBraco ? '✓ ' : '') + escreverNomeDaMao(mao) + (estaNoBraco ? '' : escreverOndeEsta(mao)),
        detalhe: 'dano ' + calcularDanoDaMao(mao), estaMarcada: estaNoBraco,
        aoTocar: () => {
          equiparMao(lado, mao.id);
          aoTrocarMaos();
          mostrarTrocaDeBraco(lado, escreverNomeDaMao(mao) + ' no braço ' + nomeDoBraco + '.');
        },
      };
    });
    mostrarGrade(celulas, null, voltarAoMenu);
    falar(fala || 'Qual mão vai no braço ' + nomeDoBraco + '?');
  }

  // ---------- Cozinheiro: cozinhar e comer (GDD 10.2) ----------

  // Grade com todas as comidas; as que faltam materiais ficam apagadas. Tocar seleciona
  // (o balão mostra o efeito e a receita); "Cozinhar e comer" gasta os materiais e o efeito
  // fica guardado para a próxima missão (até LIMITE_DE_EFEITOS comidas).
  function mostrarCozinha(idSelecionado = null, fala = null) {
    const save = obterSaveAtual();
    const comidasComidas = save.efeitosDaProximaMissao.length;
    const estaCheio = comidasComidas >= LIMITE_DE_EFEITOS;
    const celulas = Object.entries(COMIDAS).map(([idDaComida, comida]) => {
      const podeCozinhar = temMateriais(save.inventario, comida.receita);
      return {
        icone: comida.icone, nome: comida.nome, detalhe: comida.descricao, estaApagada: !podeCozinhar || estaCheio,
        estaSelecionada: idDaComida === idSelecionado, aoTocar: () => mostrarCozinha(idDaComida),
      };
    });
    let botaoDeAcao = null;
    if (idSelecionado) {
      const comida = COMIDAS[idSelecionado];
      const podeCozinhar = temMateriais(save.inventario, comida.receita) && !estaCheio;
      const descricao = comida.nome + ': ' + comida.descricao + '. Preciso de ' + escreverCusto(comida.receita) + '.';
      botaoDeAcao = criarBotao('Cozinhar e comer', () => {
        const resultado = cozinharComida(idSelecionado);
        if (resultado === 'cheio') mostrarCozinha(idSelecionado, 'Chega! Já comeu ' + LIMITE_DE_EFEITOS + '. Agora vá para a missão!');
        else if (resultado === 'semMateriais') falar('Faltam ingredientes! ' + descricao);
        else mostrarCozinha(idSelecionado, 'Nham! ' + comida.descricao + ' na próxima missão.');
      }, podeCozinhar ? ' botaoDeAcao' : ' botaoDeAcao emBreve');
      fala = fala || descricao;
    }
    mostrarGrade(celulas, botaoDeAcao, voltarAoMenu);
    const efeitos = descreverEfeitos(save.efeitosDaProximaMissao);
    falar((fala || PERGUNTA_DA_COZINHA) + ' (' + comidasComidas + '/' + LIMITE_DE_EFEITOS + (efeitos.length ? ': ' + efeitos.join(' ') : '') + ')');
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
