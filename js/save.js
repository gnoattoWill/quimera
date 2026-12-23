// Sistema de save: um save só (desde a versão 1.0.3, sem tanques nem HUB), guardado no
// localStorage (memória do navegador que continua lá depois de fechar o jogo).
//
// Formato guardado:
// { versao: 23, personagem: dadosDoPersonagem | null }
// (até a versão 20 eram 3 espaços: { tanques: [ ... 3 itens ] })
import { TIPOS_DE_ARMA } from './armas.js';

const CHAVE_DO_SAVE = 'quimera.saves';
const CHAVE_DO_SAVE_DANIFICADO = 'quimera.saves.danificado';
const VERSAO_ATUAL_DO_SAVE = 23;
// Nome do personagem (desde a versão 1.0.2 não há tela de criação)
const NOME_PADRAO = 'Filho';
const QUANTIDADE_DE_TANQUES_ANTIGOS = 3; // saves até a versão 20
const SEGUNDOS_ENTRE_SALVAMENTOS = 10;
// SÓ PARA TESTE (pedido do dono): todo personagem ganha uma arma de cada tipo ao começar a jogar.
// Mudar para false antes de publicar na Google Play.
const MODO_DE_TESTE_COM_TODAS_AS_ARMAS = true;

let dadosDoArquivo = criarArquivoVazio();
let saveDeVerdade = null; // guardado de lado enquanto a sala de testes está aberta (versão 1.0.63)
let estaJogando = false; // a partida começou (comecarPartida)
let segundosDesdeUltimoSalvamento = 0;

function criarArquivoVazio() {
  return { versao: VERSAO_ATUAL_DO_SAVE, personagem: null };
}

// Pérolas (versão 1.0.35, perolas.js): o que já venceu e onde as pérolas estão
function criarPerolasIniciais() {
  return { conquistas: [], niveis: {}, ondas: 0, ajuste: 0 };
}

// Personagem novo, com os dados mínimos do GDD 15.
// Campos das próximas etapas entram junto com elas.
function criarPersonagemNovo(nome) {
  return {
    nome, // desde a versão 1.0.2 é sempre NOME_PADRAO (não há mais tela de criação)
    segundosJogados: 0,
    missoesCompletas: [], // ids das missões já completadas (GDD 8, ver missoes.js)
    perolas: criarPerolasIniciais(),
    ...criarArmasIniciais(),
    // Mobs já apresentados (versão 1.0.29): a cena de cada um passa uma vez só
    apresentacoesVistas: [],
    // Catálogo (versão 1.0.40, catalogo.js); saves antigos ganham o deles na primeira leitura
    // Moradores do hub (versão 1.0.41, moradores.js)
    moradores: { soltos: [], conhecidos: [] },
    catalogo: { conhecidos: [], capturas: {}, chefes: {} },
  };
}

// Versão 9 -> 10: as mãos viraram facões (mesmos ids e níveis; garras viram Facão do
// Capelobo). As partes desta migração que mexiam em NPCs e comidas saíram na versão 1.0.1:
// a versão 19 apaga esses campos de qualquer jeito.
const TIPOS_DE_ARMA_NO_LUGAR_DAS_MAOS = { inicial: 'facao', garrasDoCapelobo: 'facaoDoCapelobo' };
function trocarMaosPorFacoes(personagem) {
  personagem.armas = (personagem.maos || []).map((mao) => ({ ...mao, tipo: TIPOS_DE_ARMA_NO_LUGAR_DAS_MAOS[mao.tipo] || 'facao' }));
  personagem.armaDireita = personagem.maoDireita;
  personagem.armaEsquerda = personagem.maoEsquerda;
  personagem.proximoIdDeArma = personagem.proximoIdDeMao;
  for (const campo of ['maos', 'maoDireita', 'maoEsquerda', 'proximoIdDeMao']) delete personagem[campo];
}

// Armas (GDD 11): lista de armas e a arma escolhida. Cada arma: { id, tipo, raridade, nivel }
// (ver armas.js). Desde a versão 0.20.63 (decisão do dono) só existe o Espadão.
function criarArmasIniciais() {
  return {
    armas: [{ id: 1, tipo: 'espadao', raridade: 'comum', nivel: 0 }],
    armaEquipada: 1,
    proximoIdDeArma: 2,
  };
}

// Formato antigo (versões 5 a 9), só para migrar saves bem velhos
function criarMaosIniciaisAntigas() {
  return {
    maos: [
      { id: 1, tipo: 'inicial', raridade: 'comum', nivel: 0 },
      { id: 2, tipo: 'inicial', raridade: 'comum', nivel: 0 },
    ],
    maoDireita: 1,
    maoEsquerda: 2,
    proximoIdDeMao: 3,
  };
}

// Lê o save do navegador. Chamar uma vez ao abrir o jogo.
export function carregarSaves() {
  let textoGuardado = null;
  try {
    textoGuardado = localStorage.getItem(CHAVE_DO_SAVE);
  } catch (erro) {
    console.warn('Não foi possível ler o save:', erro);
  }
  if (!textoGuardado) {
    dadosDoArquivo = criarArquivoVazio();
    return;
  }

  try {
    dadosDoArquivo = migrarSave(JSON.parse(textoGuardado));
  } catch (erro) {
    // Save danificado: guarda uma cópia à parte (para tentar recuperar depois) e começa do zero
    console.warn('Save danificado, começando do zero:', erro);
    try {
      localStorage.setItem(CHAVE_DO_SAVE_DANIFICADO, textoGuardado);
    } catch (erroAoGuardarCopia) {
      // sem espaço ou sem permissão: não há o que fazer
    }
    dadosDoArquivo = criarArquivoVazio();
  }
}

// Atualiza saves de versões antigas para a versão atual, um passo de cada vez.
function migrarSave(dados) {
  if (!dados || typeof dados.versao !== 'number') throw new Error('formato desconhecido');
  if (dados.versao > VERSAO_ATUAL_DO_SAVE) throw new Error('save de uma versão mais nova do jogo');
  if (dados.versao < 21) migrarSaveDosTanques(dados);
  // Versão 21 -> 22: ganhava o recorde (saiu na 23; nada a fazer)
  // Versão 22 -> 23 (versão 1.0.35 do jogo, pedido do dono): sai o recorde, entram as pérolas
  if (dados.versao < 23) {
    if (dados.personagem) {
      delete dados.personagem.recorde;
      dados.personagem.perolas = criarPerolasIniciais();
    }
    dados.versao = 23;
  }
  dados.versao = VERSAO_ATUAL_DO_SAVE;
  return dados;
}

// Saves até a versão 21 (3 tanques): sobe passo a passo até a 21
function migrarSaveDosTanques(dados) {
  // Até a versão 20: 3 tanques
  if (!Array.isArray(dados.tanques)) throw new Error('formato desconhecido');
  while (dados.tanques.length < QUANTIDADE_DE_TANQUES_ANTIGOS) dados.tanques.push(null);

  // Versão 1 -> 2: completava a aparência (saiu na versão 20; nada a fazer)
  if (dados.versao < 2) dados.versao = 2;
  // Versão 2 -> 3: ganhava o inventário (saiu na versão 19; nada a fazer)
  if (dados.versao < 3) dados.versao = 3;
  // Versão 3 -> 4: ganhou a lista de missões completadas (etapa 13)
  if (dados.versao < 4) {
    for (const personagem of dados.tanques) {
      if (personagem) personagem.missoesCompletas = [];
    }
    dados.versao = 4;
  }
  // Versão 4 -> 5: ganhou as mãos (etapa 15)
  if (dados.versao < 5) {
    for (const personagem of dados.tanques) {
      if (personagem) Object.assign(personagem, criarMaosIniciaisAntigas());
    }
    dados.versao = 5;
  }
  // Versões 5 -> 9: itens, mochila, comidas e NPCs liberados aos poucos. Tudo isso saiu na
  // versão 19 (versão 1.0.1 do jogo), que apaga esses campos: nada a fazer aqui.
  if (dados.versao < 9) dados.versao = 9;
  // Versão 9 -> 10: facões no lugar das mãos; prato de ingredientes no lugar das comidas
  if (dados.versao < 10) {
    for (const personagem of dados.tanques) {
      if (personagem) trocarMaosPorFacoes(personagem);
    }
    dados.versao = 10;
  }
  // Versão 10 -> 11: armas ganhavam durabilidade (saiu na versão 14; nada a fazer)
  if (dados.versao < 11) dados.versao = 11;
  // Versão 11 -> 12: trocava pelos do Capelobo por garras no inventário (saiu na versão 19)
  if (dados.versao < 12) dados.versao = 12;
  // Versão 12 -> 13: guardava os tutoriais (saíram na versão 1.0.61; nada a fazer)
  if (dados.versao < 13) dados.versao = 13;
  // Versão 13 -> 14: a durabilidade das armas saiu do jogo (versão 0.20.13, decisão do dono)
  if (dados.versao < 14) {
    for (const personagem of dados.tanques) {
      for (const arma of personagem?.armas || []) delete arma.durabilidade;
    }
    dados.versao = 14;
  }
  // Versão 14 -> 15: a pistola e o canhão saíram por enquanto (versão 0.20.21, decisão do dono).
  // Quem tinha fica com um facão comum no lugar (mesmo id, então o equipamento continua valendo),
  // com o nível limitado ao máximo do facão. O canhão ocupava as duas mãos: a esquerda pega
  // outra arma de 1 mão.
  if (dados.versao < 15) {
    for (const personagem of dados.tanques) {
      if (!personagem) continue;
      for (const arma of personagem.armas || []) {
        if (arma.tipo !== 'pistola' && arma.tipo !== 'canhao') continue;
        arma.tipo = 'facao';
        arma.raridade = 'comum';
        arma.nivel = Math.min(arma.nivel || 0, 7);
      }
      const armaDasDuasMaos = personagem.armas?.find((arma) => arma.id === personagem.armaDireita);
      if (personagem.armaDireita === personagem.armaEsquerda && armaDasDuasMaos && TIPOS_DE_ARMA[armaDasDuasMaos.tipo]?.maos !== 2) {
        const livre = personagem.armas.find((arma) => arma.id !== personagem.armaDireita && TIPOS_DE_ARMA[arma.tipo]?.maos !== 2);
        if (livre) personagem.armaEsquerda = livre.id;
      }
    }
    dados.versao = 15;
  }
  // Versão 15 -> 16 (versão 0.20.43, decisão do dono): sem mão direita e esquerda. Os facões
  // soltos viram UM par de Facões duplos (com o maior nível entre eles); os Facões do Capelobo
  // soltos viram UM par de Facões do Capelobo; o martelo some. O resto é apagado, sem devolver
  // materiais (decisão do dono). A arma escolhida é a que estava na mão direita.
  if (dados.versao < 16) {
    for (const personagem of dados.tanques) {
      if (personagem) migrarArmasParaPares(personagem);
    }
    dados.versao = 16;
  }
  // Versão 16 -> 17 (versão 0.20.63, decisão do dono): só existe o Espadão. Todo personagem
  // fica com um Espadão só (o que já tinha, se tinha; senão um novo), e ele é a arma escolhida.
  if (dados.versao < 17) {
    for (const personagem of dados.tanques) {
      if (personagem) deixarSoOEspadao(personagem);
    }
    dados.versao = 17;
  }
  // Versão 17 -> 18: deixava só a carne crua no inventário (saiu na versão 19)
  if (dados.versao < 18) dados.versao = 18;
  // Versão 18 -> 19 (versão 1.0.1 do jogo, decisão do dono): sem inventário, itens, comida nem
  // liberação de NPCs (o Ferreiro, o Cozinheiro e o Baú saíram). Os campos antigos são apagados.
  if (dados.versao < 19) {
    for (const personagem of dados.tanques) {
      if (!personagem) continue;
      for (const campo of ['inventario', 'itens', 'mochila', 'efeitosDaProximaMissao', 'npcsLiberados']) delete personagem[campo];
    }
    dados.versao = 19;
  }
  // Versão 19 -> 20 (versão 1.0.2 do jogo, pedido do dono: "Remova customização de
  // personagem"): todo personagem é o macaquinho, então a aparência escolhida é apagada.
  if (dados.versao < 20) {
    for (const personagem of dados.tanques) {
      if (personagem) delete personagem.aparencia;
    }
    dados.versao = 20;
  }
  // Versão 20 -> 21 (versão 1.0.3 do jogo, decisão do dono): sem HUB nem tanques, um save só.
  // Fica o primeiro tanque com personagem (o tanque 1, se tiver).
  if (dados.versao < 21) {
    dados.personagem = dados.tanques.find(Boolean) || null;
    delete dados.tanques;
    dados.versao = 21;
  }
}

function deixarSoOEspadao(personagem) {
  const espadao = (personagem.armas || []).find((arma) => arma.tipo === 'espadao')
    || { id: personagem.proximoIdDeArma || 1, tipo: 'espadao', raridade: 'comum', nivel: 0 };
  personagem.armas = [espadao];
  personagem.armaEquipada = espadao.id;
  personagem.proximoIdDeArma = espadao.id + 1;
}

function migrarArmasParaPares(personagem) {
  const armasAntigas = personagem.armas || [];
  const armaDaDireita = armasAntigas.find((arma) => arma.id === personagem.armaDireita);
  // Ids novos para os pares (maiores que todos os antigos: o espadão guarda o id dele)
  let proximoId = Math.max(personagem.proximoIdDeArma || 1, ...armasAntigas.map((arma) => arma.id + 1));
  const armas = [];
  let armaEquipada = null;
  // Um par por tipo antigo de facão; nível = o maior entre os facões desse tipo
  for (const [tipoAntigo, tipoDoPar] of [['facao', 'facoesDuplos'], ['facaoDoCapelobo', 'facoesDoCapelobo']]) {
    const soltos = armasAntigas.filter((arma) => arma.tipo === tipoAntigo);
    if (soltos.length === 0 && tipoDoPar !== 'facoesDuplos') continue;
    const par = { id: proximoId, tipo: tipoDoPar, raridade: 'comum', nivel: Math.max(0, ...soltos.map((arma) => arma.nivel || 0)) };
    proximoId += 1;
    armas.push(par);
    if (armaDaDireita?.tipo === tipoAntigo) armaEquipada = par.id;
  }
  for (const arma of armasAntigas) {
    if (arma.tipo !== 'espadao') continue;
    armas.push(arma);
    if (armaDaDireita === arma) armaEquipada = arma.id;
  }
  personagem.armas = armas;
  personagem.armaEquipada = armaEquipada ?? armas[0].id;
  personagem.proximoIdDeArma = Math.max(proximoId, ...armas.map((arma) => arma.id + 1));
  delete personagem.armaDireita;
  delete personagem.armaEsquerda;
}

export function salvarAgora() {
  if (saveDeVerdade) return; // na sala de testes nada é gravado
  segundosDesdeUltimoSalvamento = 0;
  try {
    localStorage.setItem(CHAVE_DO_SAVE, JSON.stringify(dadosDoArquivo));
  } catch (erro) {
    console.warn('Não foi possível salvar:', erro);
  }
}

// Sala de testes (versão 1.0.63): o jogo mexe numa cópia, que some na saída
export function comecarTestesNoSave() {
  if (saveDeVerdade) return;
  salvarAgora();
  saveDeVerdade = dadosDoArquivo;
  dadosDoArquivo = JSON.parse(JSON.stringify(saveDeVerdade));
}
export function terminarTestesNoSave() {
  if (!saveDeVerdade) return;
  dadosDoArquivo = saveDeVerdade;
  saveDeVerdade = null;
}

// Começa a jogar com o save (chamado uma vez ao abrir o jogo). Sem save ainda (primeira vez),
// cria um personagem novo.
export function comecarPartida() {
  if (!dadosDoArquivo.personagem) {
    dadosDoArquivo.personagem = criarPersonagemNovo(NOME_PADRAO);
    salvarAgora();
  }
  estaJogando = true;
  segundosDesdeUltimoSalvamento = 0;
  if (MODO_DE_TESTE_COM_TODAS_AS_ARMAS) darUmaArmaDeCadaTipo(dadosDoArquivo.personagem);
}

// Modo de teste: põe no save uma arma de cada tipo que ele ainda não tem (hoje só existe o
// Espadão, que todo save já tem; continua aqui para quando voltarem armas novas)
function darUmaArmaDeCadaTipo(personagem) {
  if (!personagem) return;
  let ganhouAlguma = false;
  for (const tipo of Object.keys(TIPOS_DE_ARMA)) {
    if (personagem.armas.some((arma) => arma.tipo === tipo)) continue;
    personagem.armas.push({ id: personagem.proximoIdDeArma, tipo, raridade: 'comum', nivel: 0 });
    personagem.proximoIdDeArma += 1;
    ganhouAlguma = true;
  }
  if (ganhouAlguma) salvarAgora();
}

// Grava que a missão foi completada (uma vez só, mesmo repetindo a missão) e salva
export function marcarMissaoComoCompleta(idDaMissao) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  if (!saveAtual.missoesCompletas.includes(idDaMissao)) saveAtual.missoesCompletas.push(idDaMissao);
  salvarAgora();
}

// O recorde do Labirinto (campo recordeDoLabirinto) ficou sem uso na versão 0.20.67: o modo saiu.

// ---------- Apresentações (versão 1.0.29, pedido do dono) ----------
// "Introdução de mobs aparece apenas uma vez, a de chefes continua toda vez": guarda os ids dos
// mobs já apresentados. Saves antigos não têm o campo: contam como nenhum visto.
export function jaFoiApresentado(idDoTipo) {
  return Boolean(obterSaveAtual()?.apresentacoesVistas?.includes(idDoTipo));
}
export function marcarComoApresentado(idDoTipo) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  if (!saveAtual.apresentacoesVistas) saveAtual.apresentacoesVistas = [];
  if (saveAtual.apresentacoesVistas.includes(idDoTipo)) return;
  saveAtual.apresentacoesVistas.push(idDoTipo);
  salvarAgora();
}

// ---------- Armas ----------

export function obterArmaPeloId(idDaArma, save = obterSaveAtual()) {
  return save?.armas.find((arma) => arma.id === idDaArma) || null;
}

// { direita, esquerda }: o que vai em cada mão. O Espadão é de 2 mãos: o MESMO objeto nas
// duas (é assim que o modelo e o combate reconhecem).
export function obterArmasEquipadas(save = obterSaveAtual()) {
  if (!save) return null;
  const arma = obterArmaPeloId(save.armaEquipada, save) || save.armas[0];
  return { direita: arma, esquerda: arma };
}

export function obterSaveAtual() {
  return estaJogando ? dadosDoArquivo.personagem : null;
}

// Soma o tempo de jogo. Chamado a cada quadro enquanto o jogador está jogando
// (na fase, não nos menus). Salva sozinho a cada alguns segundos.
export function contarTempoJogado(segundos) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  saveAtual.segundosJogados += segundos;
  segundosDesdeUltimoSalvamento += segundos;
  if (segundosDesdeUltimoSalvamento >= SEGUNDOS_ENTRE_SALVAMENTOS) salvarAgora();
}
