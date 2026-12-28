// Os mapas que o dono desenhou no editor (versão 1.1.13; editorDeMapas.js). Ficam só neste aparelho, fora do save. O jogo
// usa o desenho dele no lugar do original (mapasDoMundo.js), desde que dê para jogar nele (conferirMapa).
// Um "id" é: 'casa', 'vendedor', 'macaquinha', uma das 3 pontes, 'navio', 'chefe-<tema>' ou 'onda-<tema>-<número>'. Nas ondas pode
// haver vários por tema: a partida sorteia entre eles. Sem nenhum, a ilha é sorteada como sempre (sorteioDaIlha.js).
// Um desenho pronto para todos entra em mapasDoMundo.js, com o mesmo id.
import { lerMapa, VIZINHOS } from './gradeDeBlocos.js';
import { lerIlhaDoMapa } from './ilhaDoMapa.js';
import { MAPAS } from './mapasDoMundo.js';
import { temCaminhoLivre } from './sorteioDaIlha.js';

const CHAVE_DOS_MAPAS = 'quimera.mapas';
const VERSAO_DOS_MAPAS = 1;
const MINIMO_DE_BLOCOS = 40; // menor que isto, os bichos e o chefe não cabem
const LINHA_DA_SAIDA = -4; // o último bloco que toda ilha tem no norte...
const LINHA_DA_CHEGADA = 4; // ...e no sul

const desenhos = lerDoAparelho();
const prontos = new Map(); // id -> o mapa completo, já conferido

function lerDoAparelho() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CHAVE_DOS_MAPAS));
    if (guardado?.versao !== VERSAO_DOS_MAPAS) return {};
    // Um desenho da casa de antes da versão 1.1.30, com 3 partes, taparia a fila de ilhas
    if (guardado.desenhos.casa?.canto[0] < MAPAS.casa.canto[0]) delete guardado.desenhos.casa;
    return guardado.desenhos;
  } catch {
    return {}; // texto estragado: como se não houvesse nenhum
  }
}
function escreverNoAparelho() {
  try {
    localStorage.setItem(CHAVE_DOS_MAPAS, JSON.stringify({ versao: VERSAO_DOS_MAPAS, desenhos }));
    return true;
  } catch {
    return false; // memória cheia ou bloqueada
  }
}

// ---------- O que cada id quer dizer ----------

// { parte: 'chefe' | 'onda' | 'ponte' | o próprio id, tipo: o da ilha (mapaDaArena.js) }
export function lerFichaDoMapa(id) {
  if (id === 'navio') return { parte: 'navio', tipo: 'navio' };
  if (id.startsWith('ponte')) return { parte: 'ponte', tipo: 'tropical' };
  const [parte, tipo = 'tropical'] = id.split('-');
  return { parte, tipo };
}

// ---------- Ler e guardar ----------

export const foiDesenhado = (id) => id in desenhos;
// O que está no editor: o dele, mesmo com problema, ou o original (null: o original é sorteado)
export const lerDesenho = (id) => (desenhos[id] ? { ...MAPAS[id], ...desenhos[id] } : MAPAS[id] ?? null);
// Devolve falso se não deu para guardar no aparelho
export function guardarDesenho(id, { canto, blocos, pedras, coqueiros, plantas, armadilhas }) {
  desenhos[id] = { canto, blocos, pedras, coqueiros, plantas, armadilhas };
  prontos.delete(id);
  return escreverNoAparelho();
}
export function apagarDesenho(id) {
  delete desenhos[id];
  prontos.delete(id);
  escreverNoAparelho();
}

// O que o jogo usa. O mesmo objeto enquanto o desenho não muda. null: não há, sorteie
export function obterMapa(id) {
  if (!prontos.has(id)) {
    const desenho = lerDesenho(id);
    prontos.set(id, desenho && foiDesenhado(id) && conferirMapa(id, desenho) ? MAPAS[id] ?? null : desenho);
  }
  return prontos.get(id);
}
// Os ids dos desenhos de onda de um tema, em ordem
export function listarMapasDeOnda(tipo) {
  const comeco = 'onda-' + tipo + '-';
  return [...new Set([...Object.keys(MAPAS), ...Object.keys(desenhos)])].filter((id) => id.startsWith(comeco))
    .sort((a, b) => a.slice(comeco.length) - b.slice(comeco.length));
}

// ---------- Dá para jogar nele? ----------

// Devolve o problema, em palavras, ou null
export function conferirMapa(id, mapa) {
  const { parte, tipo } = lerFichaDoMapa(id);
  if (parte === 'ponte') return ligaAsIlhas(mapa) ? null : 'A ponte não liga as duas ilhas';
  if (parte === 'casa') return null; // o caminho dela não dá para apagar
  const ilha = lerIlhaDoMapa(mapa, tipo);
  if (ilha.grade.blocos.length < MINIMO_DE_BLOCOS) return 'Ilha pequena: faltam ' + (MINIMO_DE_BLOCOS - ilha.grade.blocos.length) + ' blocos de chão';
  // Um bicho pode nascer em qualquer chão: se não desse para chegar lá, a onda nunca acabaria
  if (acharLigados(ilha.grade, [[0, 0]]).length < ilha.grade.blocos.length) return 'Tem chão solto no mar, separado do resto';
  return temCaminhoLivre(ilha.grade, ilha.solidos, ilha.armadilhas, tipo) ? null : 'Sem caminho livre da entrada até a saída';
}

// De bloco em bloco, da ponta norte de uma ilha à ponta sul da outra
function ligaAsIlhas(mapa) {
  const [colunaDaOutra, linhaDaOutra] = mapa.leva;
  const ligados = acharLigados(lerMapa(mapa).grade, [-1, 0, 1].map((coluna) => [coluna, LINHA_DA_SAIDA]));
  return ligados.some(([coluna, linha]) => linha === linhaDaOutra + LINHA_DA_CHEGADA + 1 && Math.abs(coluna - colunaDaOutra) <= 1);
}
// Os blocos aonde se chega andando pelos lados, a partir dos primeiros (que entram na lista)
function acharLigados(grade, primeiros) {
  const lerChave = ([coluna, linha]) => coluna + ',' + linha;
  const vistos = new Set(primeiros.map(lerChave));
  const ligados = [...primeiros];
  for (const [coluna, linha] of ligados) { // a lista cresce enquanto é lida
    for (const [ladoX, ladoZ] of VIZINHOS) {
      const vizinho = [coluna + ladoX, linha + ladoZ];
      if (!grade.tem(...vizinho) || vistos.has(lerChave(vizinho))) continue;
      vistos.add(lerChave(vizinho));
      ligados.push(vizinho);
    }
  }
  return ligados;
}
