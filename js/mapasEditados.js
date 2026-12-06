// Mapas editados no celular (editor de mapa, telaDoEditorDeMapa.js): guardados no localStorage,
// separados do save dos tanques. Cada mapa é a lista de linhas de texto da grade (gradeDoMapa.js).
// Se não houver cópia editada (ou ela estiver estragada), vale o desenho original do jogo.
import { validarLinhas } from './gradeDoMapa.js';

const CHAVE_DOS_MAPAS = 'quimera.mapas';
const VERSAO_DOS_MAPAS = 1; // aumente se o formato mudar (para migrar mapas antigos)

function lerTudo() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CHAVE_DOS_MAPAS));
    if (guardado && guardado.versao === VERSAO_DOS_MAPAS && guardado.mapas) return guardado;
  } catch {
    // texto estragado: começa do zero
  }
  return { versao: VERSAO_DOS_MAPAS, mapas: {} };
}

// Linhas do mapa: a cópia editada, se existir e for válida, senão o original
export function lerLinhasDoMapa(idDoMapa, linhasOriginais) {
  const linhas = lerTudo().mapas[idDoMapa];
  return validarLinhas(linhas, linhasOriginais[0].length, linhasOriginais.length) ? linhas.slice() : linhasOriginais.slice();
}

export function temMapaEditado(idDoMapa) {
  return Boolean(lerTudo().mapas[idDoMapa]);
}

export function guardarLinhasDoMapa(idDoMapa, linhas) {
  const tudo = lerTudo();
  tudo.mapas[idDoMapa] = linhas.slice();
  localStorage.setItem(CHAVE_DOS_MAPAS, JSON.stringify(tudo));
}

// Volta ao desenho original do jogo
export function apagarMapaEditado(idDoMapa) {
  const tudo = lerTudo();
  delete tudo.mapas[idDoMapa];
  localStorage.setItem(CHAVE_DOS_MAPAS, JSON.stringify(tudo));
}
