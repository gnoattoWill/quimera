// Sistema de save: 3 espaços (um por tanque), guardados no localStorage
// (memória do navegador que continua lá depois de fechar o jogo).
//
// Formato guardado:
// { versao: 9, tanques: [ dadosDoPersonagem | null, ... 3 itens ] }
import { completarAparencia } from './aparencia.js';
import { TIPOS_DE_MAO, calcularCustoDaMelhoria, temMateriais } from './maos.js';
import { COMIDAS, LIMITE_DE_EFEITOS } from './itens.js';
import { IDS_DOS_NPCS_LIBERAVEIS, NPCS_LIBERADOS_NO_COMECO, procurarNpcsParaLiberar } from './liberacaoDosNpcs.js';

const CHAVE_DO_SAVE = 'quimera.saves';
const CHAVE_DO_SAVE_DANIFICADO = 'quimera.saves.danificado';
const VERSAO_ATUAL_DO_SAVE = 9;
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
function criarPersonagemNovo(nome, aparencia) {
  return {
    nome,
    aparencia: completarAparencia(aparencia), // id escolhido em cada categoria (ver aparencia.js)
    segundosJogados: 0,
    tutorialVisto: false,
    inventario: criarInventarioVazio(),
    missoesCompletas: [], // ids das missões já completadas (GDD 8, ver missoes.js)
    ...criarMaosIniciais(),
    ...criarItensIniciais(),
    npcsLiberados: [...NPCS_LIBERADOS_NO_COMECO], // NPCs que já apareceram no HUB (GDD 3.2)
  };
}

// Comidas (GDD 10.2): os ids das comidas já comidas com o Cozinheiro, que valem na
// próxima missão (até LIMITE_DE_EFEITOS).
function criarItensIniciais() {
  return { efeitosDaProximaMissao: [] };
}

// Versão 8 -> 9: os tônicos viraram comidas, cozidas e comidas na hora (sem estoque).
// Tônicos que estavam guardados voltam a ser os materiais da receita deles.
const COMIDAS_NO_LUGAR_DOS_TONICOS = {
  tonicoDeVida: 'carneAssada', tonicoDeVidaForte: 'ensopadoDeErvas',
  tonicoDeForca: 'espetinhoDeCogumelo', tonicoDeAgilidade: 'sucoDeErvas',
};
function devolverMateriaisDosTonicos(personagem) {
  for (const [idDoTonico, quantidade] of Object.entries(personagem.itens || {})) {
    const comida = COMIDAS[COMIDAS_NO_LUGAR_DOS_TONICOS[idDoTonico]];
    if (!comida || !(quantidade > 0)) continue;
    for (const [material, porReceita] of Object.entries(comida.receita)) {
      personagem.inventario[material] = (personagem.inventario[material] || 0) + porReceita * quantidade;
    }
  }
  delete personagem.itens;
  personagem.efeitosDaProximaMissao = (personagem.efeitosDaProximaMissao || [])
    .map((id) => COMIDAS_NO_LUGAR_DOS_TONICOS[id] || id)
    .filter((id) => COMIDAS[id]);
}

// Versão 6 -> 7: materiais e itens com nomes novos; a mochila virou efeitos da próxima missão
const NOMES_NOVOS_DOS_MATERIAIS = { barbatimao: 'ervaMedicinal', orelhaDePau: 'fungoDeArvore' };
const NOMES_NOVOS_DOS_ITENS = {
  carneAssada: 'tonicoDeVida', pomadaDeBarbatimao: 'tonicoDeVidaForte',
  chaDeOrelhaDePau: 'tonicoDeForca', tonicoDoCerrado: 'tonicoDeAgilidade',
};
function trocarNomes(objeto, nomesNovos) {
  const resultado = {};
  for (const [nome, quantidade] of Object.entries(objeto || {})) {
    const nomeNovo = nomesNovos[nome] || nome;
    resultado[nomeNovo] = (resultado[nomeNovo] || 0) + quantidade;
  }
  return resultado;
}

// Mãos (GDD 11, etapa 15): lista de mãos criadas e qual está em cada braço.
// Cada mão: { id, tipo, raridade, nivel } (ver maos.js). As duas iniciais existem sempre.
function criarMaosIniciais() {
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

// Materiais guardados (GDD 15). Os outros materiais entram nas próximas etapas.
function criarInventarioVazio() {
  return { carne: 0 };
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
  if (!dados || !Array.isArray(dados.tanques)) throw new Error('formato desconhecido');
  if (dados.versao > VERSAO_ATUAL_DO_SAVE) throw new Error('save de uma versão mais nova do jogo');

  while (dados.tanques.length < QUANTIDADE_DE_TANQUES) dados.tanques.push(null);

  // Versão 1 -> 2: a aparência era vazia; agora tem uma opção por categoria
  if (dados.versao < 2) {
    for (const personagem of dados.tanques) {
      if (personagem) personagem.aparencia = completarAparencia(personagem.aparencia);
    }
    dados.versao = 2;
  }
  // Versão 2 -> 3: ganhou o inventário (carne dos mobs, etapa 10)
  if (dados.versao < 3) {
    for (const personagem of dados.tanques) {
      if (personagem) personagem.inventario = criarInventarioVazio();
    }
    dados.versao = 3;
  }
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
      if (personagem) Object.assign(personagem, criarMaosIniciais());
    }
    dados.versao = 5;
  }
  // Versão 5 -> 6: ganhou os itens fabricados e a mochila (etapa 16)
  if (dados.versao < 6) {
    for (const personagem of dados.tanques) {
      if (personagem) Object.assign(personagem, criarItensIniciais());
    }
    dados.versao = 6;
  }
  // Versão 6 -> 7: nomes novos de materiais e itens; sai a mochila, entram os efeitos
  if (dados.versao < 7) {
    for (const personagem of dados.tanques) {
      if (!personagem) continue;
      personagem.inventario = trocarNomes(personagem.inventario, NOMES_NOVOS_DOS_MATERIAIS);
      personagem.itens = trocarNomes(personagem.itens, NOMES_NOVOS_DOS_ITENS);
      delete personagem.mochila;
      personagem.efeitosDaProximaMissao = [];
    }
    dados.versao = 7;
  }
  // Versão 7 -> 8: NPCs liberados aos poucos. Quem já jogava fica com todos liberados.
  if (dados.versao < 8) {
    for (const personagem of dados.tanques) {
      if (personagem) personagem.npcsLiberados = [...IDS_DOS_NPCS_LIBERAVEIS];
    }
    dados.versao = 8;
  }
  // Versão 8 -> 9: tônicos viram comidas (os guardados voltam a ser materiais)
  if (dados.versao < 9) {
    for (const personagem of dados.tanques) {
      if (personagem) devolverMateriaisDosTonicos(personagem);
    }
    dados.versao = 9;
  }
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

export function criarSaveNoTanque(indiceDoTanque, nome, aparencia) {
  dadosDoArquivo.tanques[indiceDoTanque] = criarPersonagemNovo(nome, aparencia);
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

// Grava no save que o tutorial da primeira vez já foi visto (GDD 5.4)
export function marcarTutorialComoVisto() {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  saveAtual.tutorialVisto = true;
  salvarAgora();
}

// Guarda no inventário o que foi coletado numa missão (ex.: { carne: 2 }) e salva
export function guardarColetaNoInventario(coleta) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  for (const [material, quantidade] of Object.entries(coleta)) {
    saveAtual.inventario[material] = (saveAtual.inventario[material] || 0) + quantidade;
  }
  salvarAgora();
}

// Grava que a missão foi completada (uma vez só, mesmo repetindo a missão) e salva
export function marcarMissaoComoCompleta(idDaMissao) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  if (!saveAtual.missoesCompletas.includes(idDaMissao)) saveAtual.missoesCompletas.push(idDaMissao);
  salvarAgora();
}

// ---------- Mãos ----------

export function obterMaoPeloId(idDaMao, save = obterSaveAtual()) {
  return save?.maos.find((mao) => mao.id === idDaMao) || null;
}

// { direita: mão, esquerda: mão } do save atual (ou de outro save, ex.: o de um tanque do HUB)
export function obterMaosEquipadas(save = obterSaveAtual()) {
  if (!save) return null;
  return { direita: obterMaoPeloId(save.maoDireita, save), esquerda: obterMaoPeloId(save.maoEsquerda, save) };
}

function gastarMateriais(inventario, custo) {
  for (const [material, quantidade] of Object.entries(custo)) inventario[material] -= quantidade;
}

// A Costureira cria uma mão nova (gasta as partes). Devolve a mão criada, ou null se faltam materiais.
export function criarMaoNova(tipo) {
  const saveAtual = obterSaveAtual();
  const custo = TIPOS_DE_MAO[tipo].custoParaCriar;
  if (!saveAtual || !custo || !temMateriais(saveAtual.inventario, custo)) return null;
  gastarMateriais(saveAtual.inventario, custo);
  const mao = { id: saveAtual.proximoIdDeMao, tipo, raridade: 'comum', nivel: 0 };
  saveAtual.proximoIdDeMao += 1;
  saveAtual.maos.push(mao);
  salvarAgora();
  return mao;
}

// Sobe um nível da mão (gasta os materiais). Devolve true se melhorou.
export function melhorarMao(idDaMao) {
  const saveAtual = obterSaveAtual();
  const mao = obterMaoPeloId(idDaMao);
  if (!mao) return false;
  const custo = calcularCustoDaMelhoria(mao);
  if (!custo || !temMateriais(saveAtual.inventario, custo)) return false;
  gastarMateriais(saveAtual.inventario, custo);
  mao.nivel += 1;
  salvarAgora();
  return true;
}

// ---------- Comidas ----------

// O Cozinheiro cozinha uma comida e o jogador come na hora: gasta os materiais da receita
// e o efeito fica guardado para a próxima missão.
// Devolve 'comeu', 'semMateriais' ou 'cheio' (já comeu LIMITE_DE_EFEITOS).
export function cozinharComida(idDaComida) {
  const saveAtual = obterSaveAtual();
  const comida = COMIDAS[idDaComida];
  if (!saveAtual || !comida || !temMateriais(saveAtual.inventario, comida.receita)) return 'semMateriais';
  if (saveAtual.efeitosDaProximaMissao.length >= LIMITE_DE_EFEITOS) return 'cheio';
  gastarMateriais(saveAtual.inventario, comida.receita);
  saveAtual.efeitosDaProximaMissao.push(idDaComida);
  salvarAgora();
  return 'comeu';
}

// A missão começou: devolve as comidas já comidas (para ligar os efeitos) e limpa a lista.
// Os efeitos acabam com a missão, mesmo se o jogador desmaiar ou voltar antes.
export function usarEfeitosDaProximaMissao() {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return [];
  const idsDosItens = saveAtual.efeitosDaProximaMissao;
  saveAtual.efeitosDaProximaMissao = [];
  salvarAgora();
  return idsDosItens;
}

// Libera os NPCs que o jogador já pode usar (GDD 3.2). Devolve os ids dos que acabaram de
// aparecer (lista vazia se nenhum).
export function liberarNpcsNovos() {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return [];
  const novos = procurarNpcsParaLiberar(saveAtual);
  if (novos.length > 0) {
    saveAtual.npcsLiberados.push(...novos);
    salvarAgora();
  }
  return novos;
}

// Põe a mão no braço. Se ela estava no outro braço, os dois trocam (cada mão é uma só).
export function equiparMao(lado, idDaMao) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual || !obterMaoPeloId(idDaMao)) return;
  const campo = lado === 'direita' ? 'maoDireita' : 'maoEsquerda';
  const campoDoOutroLado = lado === 'direita' ? 'maoEsquerda' : 'maoDireita';
  if (saveAtual[campoDoOutroLado] === idDaMao) saveAtual[campoDoOutroLado] = saveAtual[campo];
  saveAtual[campo] = idDaMao;
  salvarAgora();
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
