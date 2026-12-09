// Mapa da Caatinga (etapa 20, GDD 13.1.4): ilha de 64 x 64 m, montada por mapaDeGrade.js a partir
// do desenho original (gradePadraoDaCaatinga.js) ou da cópia feita no editor de mapa.
// O que é da Caatinga (céu quente, chão rachado, cachorros-do-mato, mandacarus, moinhos e
// ruínas) vem da ficha do bioma (biomas.js).
// Ainda sem chefe: a Mula-sem-cabeça chega no próximo pull request (versão 0.20.1).
import { criarMapaDeGrade } from './mapaDeGrade.js';
import { GRADE_PADRAO_DA_CAATINGA, PONTOS_PADRAO_DA_CAATINGA } from './gradePadraoDaCaatinga.js';
import { BIOMAS } from './biomas.js';

export const ID_DO_MAPA_DA_CAATINGA = 'caatinga';
export const MAPA_ORIGINAL_DA_CAATINGA = {
  andares: [{ base: 0, linhas: GRADE_PADRAO_DA_CAATINGA }],
  pontos: PONTOS_PADRAO_DA_CAATINGA,
  temChefe: false,
  bioma: 'caatinga',
  pontosPermitidos: BIOMAS.caatinga.pontos,
};

export function criarMapaDaCaatinga() {
  return criarMapaDeGrade({ id: ID_DO_MAPA_DA_CAATINGA, original: MAPA_ORIGINAL_DA_CAATINGA, relevoNatural: true });
}
