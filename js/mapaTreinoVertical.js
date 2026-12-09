// Treino vertical (etapa 19, GDD 13.1.2): mapa pequeno (24 x 24 m) para testar os andares.
// - Torre de 3 andares no nordeste: a base (plataforma de 3 m do andar 0) tem rampa; o 2º andar
//   (andar 1, base 3 m) e o 3º (andar 2, base 6 m) têm rampas por fora. Do topo (9 m) sai uma
//   passarela bem alta (blocos de 3 m do andar 2, flutuando) até uma plataforma no ar sobre o caminho.
// Só 3 andares (decisão do dono).
// - Ponte (andar 1) passando por cima do caminho de terra entre duas plataformas de 3 m.
// - Degraus flutuantes (andar 1) com vãos: para subir, escale ou use o ataque pesado para pular.
// - 2 seriemas no chão e pontos de coleta lá em cima. Sem chefe.
// Linha de cima = norte; primeira coluna = oeste. Símbolos em gradeDoMapa.js.
import { criarMapaDeGrade } from './mapaDeGrade.js';

export const ID_DO_MAPA_TREINO_VERTICAL = 'treinoVertical';

const ANDAR_0 = [
  '000000000000000000000000',
  '000000000000000000000000',
  '000000000000003333330000',
  '000000000000003333330000',
  '000000000000003333330000',
  '000000000000003333330000',
  '000000000000003333330000',
  '000000000000003333330000',
  '0000000000000000^0000000',
  '0000000000000000^0000000',
  '0000000000000000^0000000',
  '000000000000000000000000',
  '033300003330000000000000',
  '033300003330000000000000',
  '033300003330000000000000',
  '033300003330000000000000',
  '00^000000000000000000000',
  '00^000000000000000000000',
  '00^000000000000000000000',
  '000000000000000000000000',
  '00000000000000000000....',
  '00000000000000000000....',
  '00000000000000000000....',
  '00000000000000000000....',
];
const ANDAR_1 = [
  '------------------------',
  '------------------------',
  '--------------33333-----',
  '--------------33333-----',
  '--------------3333^-----',
  '--------------3333^-----',
  '------------------^-----',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '----====----------------',
  '----====----------------',
  '-----------1-2-3--------',
  '------------------------',
  '---------------4--------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
];
const ANDAR_2 = [
  '------------------------',
  '------------------------',
  '-------333----33--------',
  '-------333333333--------',
  '-------333----3<<<------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
  '------------------------',
];

export const MAPA_ORIGINAL_TREINO_VERTICAL = {
  andares: [
    { base: 0, linhas: ANDAR_0 },
    { base: 3, linhas: ANDAR_1 },
    { base: 6, linhas: ANDAR_2 },
  ],
  // [tipo, coluna, linha, andar]
  pontos: [
    ['inicio', 12, 20, 0],
    ['seriema', 5, 8, 0],
    ['seriema', 20, 16, 0],
    ['sucata', 5, 14, 0], // embaixo da ponte
    ['fungoDeArvore', 15, 17, 1], // no degrau flutuante mais alto
    ['ervaMedicinal', 14, 2, 2], // no topo da torre
    ['sucata', 8, 3, 2], // na plataforma no ar
  ],
  temChefe: false,
};

export function criarMapaTreinoVertical() {
  return criarMapaDeGrade({ id: ID_DO_MAPA_TREINO_VERTICAL, original: MAPA_ORIGINAL_TREINO_VERTICAL });
}
