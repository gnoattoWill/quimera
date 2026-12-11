// Mapa do Cerrado (etapa 18, GDD 13.1.1): uma ilha de 128 x 128 m (64 x 64 até a versão 0.20.8, ampliada por ampliarMapa.js), montada por mapaDeGrade.js a
// partir do desenho original (gradePadraoDoCerrado.js) ou da cópia feita no editor de mapa.
// O desenho original só tem o andar 0; no editor dá para criar andares de cima (etapa 19).
// Versão 0.20.2: desenho refeito do zero (versaoDoDesenho 2: cópias do desenho antigo não valem mais).
import { criarMapaDeGrade } from './mapaDeGrade.js';
import { GRADE_PADRAO_DO_CERRADO, PONTOS_PADRAO_DO_CERRADO } from './gradePadraoDoCerrado.js';

export const ID_DO_MAPA_DO_CERRADO = 'cerrado';
export const MAPA_ORIGINAL_DO_CERRADO = {
  andares: [{ base: 0, linhas: GRADE_PADRAO_DO_CERRADO }],
  pontos: PONTOS_PADRAO_DO_CERRADO,
  temChefe: true,
  bioma: 'cerrado', // biomas.js
  versaoDoDesenho: 2,
};

export function criarMapaDoCerrado() {
  return criarMapaDeGrade({ id: ID_DO_MAPA_DO_CERRADO, original: MAPA_ORIGINAL_DO_CERRADO, relevoNatural: true });
}
