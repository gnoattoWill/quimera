// Treino vertical (etapa 19, GDD 13.1.2): mapa pequeno (24 x 24 m) para testar os andares.
// - Torre de 3 andares no nordeste: a base (plataforma de 3 m do andar 0) tem rampa; o 2º andar
//   (andar 1, base 3 m) e o 3º (andar 2, base 6 m) têm rampas por fora. Do topo (9 m) sai uma
//   ponte bem alta (andar 3, base 9 m) até uma plataforma no ar sobre o caminho.
// - Ponte (andar 1) passando por cima do caminho de terra entre duas plataformas de 3 m.
// - Degraus flutuantes (andar 1) com vãos: para subir, escale ou use o ataque pesado para pular.
// - 2 seriemas no chão e pontos de coleta lá em cima. Sem chefe.
// Linha de cima = norte; primeira coluna = oeste. Símbolos em gradeDoMapa.js.
import { criarMapaDeGrade } from './mapaDeGrade.js';
import { criarTexturasVazias } from './texturasDoMapa.js';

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
  '--------------33--------',
  '--------------33--------',
  '--------------3<<<------',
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
const ANDAR_3 = [
  '------------------------',
  '------------------------',
  '-------===--------------',
  '-------=======----------',
  '-------===--------------',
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

// Texturas: grama no chão, terra no caminho, pedra na torre
function criarTexturas(andar, escolher) {
  return andar.map((linha, numeroDaLinha) => [...linha].map((simbolo, coluna) => escolher(simbolo, coluna, numeroDaLinha)).join(''));
}
const TEXTURAS_DO_ANDAR_0 = criarTexturas(ANDAR_0, (simbolo, coluna) => {
  if (simbolo === '.') return '-';
  if (coluna >= 4 && coluna <= 7 && simbolo === '0') return 't';
  return simbolo === '3' ? 'p' : simbolo === '0' ? 'g' : '-';
});
const TEXTURAS_DA_TORRE = (andar) => criarTexturas(andar, (simbolo) => (simbolo >= '1' && simbolo <= '9' ? 'p' : '-'));

export const MAPA_ORIGINAL_TREINO_VERTICAL = {
  andares: [
    { base: 0, linhas: ANDAR_0, texturas: TEXTURAS_DO_ANDAR_0 },
    { base: 3, linhas: ANDAR_1, texturas: TEXTURAS_DA_TORRE(ANDAR_1) },
    { base: 6, linhas: ANDAR_2, texturas: TEXTURAS_DA_TORRE(ANDAR_2) },
    { base: 9, linhas: ANDAR_3, texturas: criarTexturasVazias(24, 24) },
  ],
  // [tipo, coluna, linha, andar]
  pontos: [
    ['inicio', 12, 20, 0],
    ['seriema', 5, 8, 0],
    ['seriema', 20, 16, 0],
    ['sucata', 5, 14, 0], // embaixo da ponte
    ['fungoDeArvore', 15, 17, 1], // no degrau flutuante mais alto
    ['ervaMedicinal', 14, 2, 2], // no topo da torre
    ['sucata', 8, 3, 3], // na plataforma no ar
  ],
  temChefe: false,
};

export function criarMapaTreinoVertical() {
  return criarMapaDeGrade({ id: ID_DO_MAPA_TREINO_VERTICAL, original: MAPA_ORIGINAL_TREINO_VERTICAL });
}
