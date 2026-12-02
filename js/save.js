// Sistema de save: 3 espaços (um por tanque), guardados no localStorage
// (memória do navegador que continua lá depois de fechar o jogo).
//
// Formato guardado:
// { versao: 1, tanques: [ dadosDoPersonagem | null, ... 3 itens ] }

const CHAVE_DO_SAVE = 'quimera.saves';
const CHAVE_DO_SAVE_DANIFICADO = 'quimera.saves.danificado';
const VERSAO_ATUAL_DO_SAVE = 1;
export const QUANTIDADE_DE_TANQUES = 3;
const SEGUNDOS_ENTRE_SALVAMENTOS = 10;

let dadosDoArquivo = criarArquivoVazio();
let indiceDoSaveAtual = null; // tanque em uso na partida atual
let segundosDesdeUltimoSalvamento = 0;

function criarArquivoVazio() {
  return { versao: VERSAO_ATUAL_DO_SAVE, tanques: [null, null, null] };
}

// Personagem novo, com os dados mínimos do GDD 15.
// Campos das próximas etapas (missões, inventário, mãos) entram junto com elas.
function criarPersonagemNovo(nome) {
  return {
    nome,
    aparencia: {}, // preenchida na criação de personagem (etapa 5)
    segundosJogados: 0,
    tutorialVisto: false,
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
// Exemplo para o futuro: if (dados.versao === 1) { ...acrescenta campos...; dados.versao = 2; }
function migrarSave(dados) {
  if (!dados || !Array.isArray(dados.tanques)) throw new Error('formato desconhecido');
  if (dados.versao > VERSAO_ATUAL_DO_SAVE) throw new Error('save de uma versão mais nova do jogo');

  while (dados.tanques.length < QUANTIDADE_DE_TANQUES) dados.tanques.push(null);
  dados.versao = VERSAO_ATUAL_DO_SAVE;
  return dados;
}

export function salvarAgora() {
  segundosDesdeUltimoSalvamento = 0;
  try {
    localStorage.setItem(CHAVE_DO_SAVE, JSON.stringify(dadosDoArquivo));
  } catch (erro) {
    console.warn('Não foi possível salvar:', erro);
  }
}

// Devolve os dados do personagem do tanque, ou null se o tanque estiver vazio
export function obterSaveDoTanque(indiceDoTanque) {
  return dadosDoArquivo.tanques[indiceDoTanque];
}

export function criarSaveNoTanque(indiceDoTanque, nome) {
  dadosDoArquivo.tanques[indiceDoTanque] = criarPersonagemNovo(nome);
  salvarAgora();
  return dadosDoArquivo.tanques[indiceDoTanque];
}

export function apagarSaveDoTanque(indiceDoTanque) {
  dadosDoArquivo.tanques[indiceDoTanque] = null;
  if (indiceDoSaveAtual === indiceDoTanque) indiceDoSaveAtual = null;
  salvarAgora();
}

// Começa a jogar com o save do tanque escolhido
export function comecarPartida(indiceDoTanque) {
  indiceDoSaveAtual = indiceDoTanque;
  segundosDesdeUltimoSalvamento = 0;
}

export function obterSaveAtual() {
  return indiceDoSaveAtual === null ? null : dadosDoArquivo.tanques[indiceDoSaveAtual];
}

// Soma o tempo de jogo. Chamado a cada quadro enquanto o jogador está jogando
// (HUB e missões, não nos menus). Salva sozinho a cada alguns segundos.
export function contarTempoJogado(segundos) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  saveAtual.segundosJogados += segundos;
  segundosDesdeUltimoSalvamento += segundos;
  if (segundosDesdeUltimoSalvamento >= SEGUNDOS_ENTRE_SALVAMENTOS) salvarAgora();
}

// 3725 segundos -> "01:02:05"
export function formatarTempoJogado(segundosJogados) {
  const segundosInteiros = Math.floor(segundosJogados);
  const horas = Math.floor(segundosInteiros / 3600);
  const minutos = Math.floor((segundosInteiros % 3600) / 60);
  const segundos = segundosInteiros % 60;
  return [horas, minutos, segundos].map((parte) => String(parte).padStart(2, '0')).join(':');
}
