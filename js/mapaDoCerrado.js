// Mapa do Cerrado (etapa 18, GDD 13.1.1): uma ilha de 64 x 64 m, montada por mapaDeGrade.js a
// partir do desenho original (gradePadraoDoCerrado.js) ou da cópia feita no editor de mapa.
// O desenho original só tem o andar 0; no editor dá para criar andares de cima (etapa 19).
import { criarMapaDeGrade } from './mapaDeGrade.js';
import { GRADE_PADRAO_DO_CERRADO, PONTOS_PADRAO_DO_CERRADO } from './gradePadraoDoCerrado.js';
import { criarTexturasVazias } from './texturasDoMapa.js';

export const ID_DO_MAPA_DO_CERRADO = 'cerrado';
export const MAPA_ORIGINAL_DO_CERRADO = {
  andares: [{ base: 0, linhas: GRADE_PADRAO_DO_CERRADO, texturas: criarTexturasVazias(GRADE_PADRAO_DO_CERRADO[0].length, GRADE_PADRAO_DO_CERRADO.length) }],
  pontos: PONTOS_PADRAO_DO_CERRADO,
  temChefe: true,
};

export function criarMapaDoCerrado() {
  return criarMapaDeGrade({ id: ID_DO_MAPA_DO_CERRADO, original: MAPA_ORIGINAL_DO_CERRADO });
}
