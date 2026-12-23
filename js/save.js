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


// Armas (GDD 11): lista de armas e a arma escolhida. Cada arma: { id, tipo, raridade, nivel }
// (ver armas.js). Desde a versão 0.20.63 (decisão do dono) só existe o Espadão.
function criarArmasIniciais() {
  return {
    armas: [{ id: 1, tipo: 'espadao', raridade: 'comum', nivel: 0 }],
    armaEquipada: 1,
    proximoIdDeArma: 2,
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
  // Saves de antes da versão 21 (os 3 tanques, até a versão 1.0.2 do jogo) não são mais lidos desde a 1.0.76
  if (dados.versao < 21) throw new Error('save antigo demais');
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
