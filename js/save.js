// Sistema de save: um save só (desde a versão 1.0.3, sem tanques nem HUB), guardado no
// localStorage (memória do navegador que continua lá depois de fechar o jogo).
//
// Formato guardado:
// { versao: 25, personagem: dadosDoPersonagem | null }
// (até a versão 20 eram 3 espaços: { tanques: [ ... 3 itens ] })

import { trocarPerolas } from './trocaDasPerolas.js';

const CHAVE_DO_SAVE = 'quimera.saves';
const CHAVE_DO_SAVE_DANIFICADO = 'quimera.saves.danificado';
const VERSAO_ATUAL_DO_SAVE = 25;
// Nome do personagem (desde a versão 1.0.2 não há tela de criação)
const NOME_PADRAO = 'Filho';
const SEGUNDOS_ENTRE_SALVAMENTOS = 10;
let dadosDoArquivo = criarArquivoVazio();
let saveDeVerdade = null; // guardado de lado enquanto a sala de testes está aberta (versão 1.0.63)
let estaJogando = false; // a partida começou (comecarPartida)
let foiExcluido = false; // até a página recarregar, nada é gravado de novo
let segundosDesdeUltimoSalvamento = 0;

function criarArquivoVazio() {
  return { versao: VERSAO_ATUAL_DO_SAVE, personagem: null };
}

// Personagem novo, com os dados mínimos do GDD 15.
// Campos das próximas etapas entram junto com elas.
function criarPersonagemNovo(nome) {
  return {
    nome, // desde a versão 1.0.2 é sempre NOME_PADRAO (não há mais tela de criação)
    segundosJogados: 0,
    carteira: { moedas: 0 }, // versão 1.1.5 (carteira.js)
    // Mobs já apresentados (versão 1.0.29): a cena de cada um passa uma vez só
    apresentacoesVistas: [],
    // Catálogo (versão 1.0.40, catalogo.js); saves antigos ganham o deles na primeira leitura
    // Quem foi solto das gaiolas (versão 1.0.41, moradores.js)
    moradores: { soltos: [], conhecidos: [] },
    catalogo: { conhecidos: [], capturas: {}, chefes: {} },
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
      dados.personagem.perolas = { conquistas: [], niveis: {}, ondas: 0, ajuste: 0 };
    }
    dados.versao = 23;
  }
  // Versão 23 -> 24 (versão 1.1.5 do jogo, pedido do dono): saem as pérolas, entram as moedas
  if (dados.versao < 24 && dados.personagem) trocarPerolas(dados.personagem);
  // Versão 24 -> 25 (versão 1.3.1 do jogo, pedido do dono): saem as melhorias, as conchas, a decoração e os bilhetes
  if (dados.versao < 25 && dados.personagem) {
    const { carteira, historia } = dados.personagem;
    dados.personagem.carteira = { moedas: carteira?.moedas ?? 0 };
    delete dados.personagem.decoracao;
    if (historia) dados.personagem.historia = { chegadas: historia.chegadas, finalVisto: historia.finalVisto };
  }
  dados.versao = VERSAO_ATUAL_DO_SAVE;
  return dados;
}

export function salvarAgora() {
  if (saveDeVerdade || foiExcluido) return; // na sala de testes nada é gravado
  segundosDesdeUltimoSalvamento = 0;
  try {
    localStorage.setItem(CHAVE_DO_SAVE, JSON.stringify(dadosDoArquivo));
  } catch (erro) {
    console.warn('Não foi possível salvar:', erro);
  }
}

// Excluir dados salvos (versão 1.1.33, pedido do dono): apaga o save e recarrega a página, que cria um novo.
// A qualidade gráfica (configuracoes.js) e os mapas do editor (mapasDoDono.js) não são progresso: ficam.
export function excluirSave() {
  foiExcluido = true; // senão a saída da página gravaria tudo outra vez
  try {
    localStorage.removeItem(CHAVE_DO_SAVE);
    localStorage.removeItem(CHAVE_DO_SAVE_DANIFICADO);
  } catch (erro) {
    console.warn('Não foi possível excluir o save:', erro);
  }
  location.reload();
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
}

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
