// Uma música para cada chefe (versão 1.0.47, pedido do dono). Como o pagodinho (musica.js, que tem o
// relógio e o volume), nada de arquivo de som: as notas são tocadas na hora pela Web Audio API.
// - Tamarutaca: baião de ringue, com metais em dupla ("um-dois") e o gongo da luta;
// - Moreia: serpente, com uma palheta sinuosa, tambores e um chocalho;
// - Peixe-leão: frevo em menor, rodando rápido como a chuva de espinhos;
// - Foca-leopardo: valsa gelada de sininhos, com cordas pesadas na segunda parte;
// - Tamboril: tango lento e escuro, com um sininho que pinga como um sonar;
// - Crocodilo-marinho: maracatu pesado, com tambores grandes e um metal grave;
// - Kraken: cantiga de marinheiro num órgão, cada vez mais cheia.
//
// Como se escreve: cada compasso é um texto com um pedaço por passo. Nota ("E4", "Bb3"), "-" (a nota
// anterior continua) e "." (silêncio). Bateria: "x" bate, "X" bate forte, "." não bate.
// Uma camada com "desde" só entra dali em diante: 1 = sempre, 2 = fase 2, 3 = da fase 3 em diante.
// Na fase 2 a música também acelera.

// ===== Valores para ajustar testando =====
const FASES_QUE_ACELERAM = 3; // o Kraken tem 5: na última a música só ficaria atropelada
const ACELERACAO_POR_FASE = 0.07; // +7% de velocidade a cada fase
// ========================================

const repetir = (compasso, vezes) => Array(vezes).fill(compasso);

// passosPorMinuto: a velocidade. volume: acerta a força de cada música com a do pagodinho.
// partes: { nome: [camadas] }; camada: { som, volume, desde, compassos }
// As chaves são os nomes das fichas dos chefes (como no catálogo)
const MUSICAS = {
  // Mi menor, 126 batidas por minuto
  TAMARUTACA: {
    passosPorMinuto: 504, volume: 0.8, ordem: ['A', 'A', 'B', 'A', 'B', 'B'],
    partes: (() => {
      const bateria = [
        { som: 'bumbo', volume: 0.75, compassos: repetir('X..x....X..x..x.', 4) },
        { som: 'caixa', volume: 0.3, compassos: ['....X..x....X...', '....X..x....X...', '....X..x....X...', '....X..xX.x.XxXx'] },
        { som: 'triangulo', volume: 0.1, compassos: repetir('x.Xxx.Xxx.Xxx.Xx', 4) },
        { som: 'tambor', volume: 0.35, desde: 2, compassos: repetir('x.xx..x.x.xx.xx.', 4) },
      ];
      return {
        A: [
          ...bateria,
          { som: 'gongo', volume: 0.22, compassos: ['x...............', '................', '................', '................'] },
          { som: 'baixo', volume: 0.23, compassos: [
            'E2 - . E2 . . G2 - A2 - . A2 . . G2 .', 'E2 - . E2 . . G2 - B2 - A2 - G2 - D2 -',
            'E2 - . E2 . . G2 - A2 - . A2 . . G2 .', 'C3 - . C3 . . C3 - B2 - . B2 B1 - D#2 -'] },
          { som: 'metal', volume: 0.17, compassos: [
            'E4 . E4 . . . . . . . G4 . A4 - - .', 'B4 . B4 . . . . . A4 - G4 . E4 - - .',
            'E4 . E4 . . . . . . . B4 . D5 - - .', 'C5 - - . . . C5 . B4 - - - D#5 - - -'] },
        ],
        B: [
          ...bateria,
          { som: 'baixo', volume: 0.23, compassos: [
            'A1 - . A2 . . A1 - A1 - . A2 . . G2 -', 'E2 - . E2 . . B1 - E2 - . E2 . . D2 -',
            'C2 - . C3 . . C2 - C2 - . C3 . . C3 -', 'B1 - . B2 . . B1 - B1 - C#2 - D#2 - F#2 -'] },
          { som: 'metal', volume: 0.17, compassos: [
            'A4 - C5 - E5 - C5 - A4 - - - . . . .', 'G4 - B4 - E5 - B4 - G4 - - - . . . .',
            'C5 - E5 - G5 - E5 - C5 - - - D5 - C5 -', 'B4 - D#5 - F#5 - D#5 - B4 - - - - - - -'] },
          { som: 'cordas', volume: 0.07, desde: 2, compassos: [
            'E4 - - - - - - - - - - - - - - -', 'B3 - - - - - - - - - - - - - - -', 'E4 - - - - - - - - - - - - - - -', 'D#4 - - - - - - - F#4 - - - - - - -'] },
        ],
      };
    })(),
  },
  // Lá frígio (o si bemol dá o clima de cobra), 104 batidas por minuto
  MOREIA: {
    passosPorMinuto: 416, volume: 1.05, ordem: ['A', 'B', 'A', 'A', 'B'],
    partes: (() => {
      const bateria = [
        { som: 'bumbo', volume: 0.8, compassos: repetir('X.....x...X.....', 4) },
        { som: 'tambor', volume: 0.45, compassos: ['...x..X..x..x.X.', '...x..X..x..x.X.', '...x..X..x..x.X.', '...x..X.x.x.xxXX'] },
        { som: 'chocalho', volume: 0.42, compassos: repetir('x.x.X.x.x.xxX.x.', 4) },
        { som: 'caixa', volume: 0.26, desde: 2, compassos: repetir('....X.......X..x', 4) },
      ];
      return {
        A: [
          ...bateria,
          { som: 'baixo', volume: 0.26, compassos: [
            'A1 - Bb1 - A1 - G1 - A1 - . . C2 - Bb1 -', 'A1 - Bb1 - C2 - D2 - C2 - Bb1 - A1 - . .',
            'A1 - Bb1 - A1 - G1 - A1 - . . C2 - Bb1 -', 'F1 - - - G1 - - - Bb1 - - - A1 - - -'] },
          { som: 'palheta', volume: 0.12, compassos: [
            '. . . . . . . . E4 - F4 - E4 - D4 -', 'C4 - Bb3 - C4 - D4 - C4 - - - - - . .',
            '. . . . . . . . E4 F4 E4 D4 E4 - - -', 'F4 - E4 - D4 - C4 - Bb3 - - - A3 - - -'] },
        ],
        B: [
          ...bateria,
          { som: 'baixo', volume: 0.26, compassos: [
            'D2 - . D2 . . C2 - D2 - . D2 . . F2 -', 'A1 - . A1 . . G1 - A1 - . A1 . . C2 -',
            'Bb1 - . Bb1 . . A1 - Bb1 - . Bb1 . . D2 -', 'A1 - . A1 . . Bb1 - A1 - - - C#2 - E2 -'] },
          { som: 'palheta', volume: 0.12, compassos: [
            'D4 - F4 - A4 - G4 - F4 - E4 - D4 - - -', 'C4 - E4 - A4 - G4 - E4 - - - - - - -',
            'D4 - F4 - Bb4 - A4 - F4 - D4 - F4 - - -', 'E4 - F4 - E4 - C#4 - A3 - - - - - - -'] },
          { som: 'coro', volume: 0.07, desde: 2, compassos: [
            'D3 - - - - - - - - - - - - - - -', 'E3 - - - - - - - - - - - - - - -', 'F3 - - - - - - - - - - - - - - -', 'E3 - - - - - - - - - - - - - - -'] },
        ],
      };
    })(),
  },
  // Ré menor, frevo a 144
  'PEIXE-LEÃO': {
    passosPorMinuto: 576, volume: 0.95, ordem: ['A', 'A', 'B', 'A', 'B'],
    partes: (() => {
      const bateria = [
        { som: 'bumbo', volume: 0.6, compassos: repetir('x...X...x...X...', 4) },
        { som: 'caixa', volume: 0.26, compassos: ['X.xxXxx.XxxxXxx.', 'X.xxXxx.XxxxXxx.', 'X.xxXxx.XxxxXxx.', 'X.xxXxx.XXXXXXXX'] },
        { som: 'triangulo', volume: 0.08, desde: 2, compassos: repetir('xxXxxxXxxxXxxxXx', 4) },
      ];
      return {
        A: [
          ...bateria,
          { som: 'baixo', volume: 0.24, compassos: [
            'D2 - . . A1 - . . D2 - . . A1 - . .', 'G1 - . . D2 - . . G1 - . . Bb1 - . .',
            'A1 - . . E2 - . . A1 - . . C#2 - . .', 'D2 - . . A1 - . . D2 - A1 - D2 - . .'] },
          { som: 'metal', volume: 0.14, compassos: [
            'D5 . C#5 D5 E5 . D5 E5 F5 . E5 D5 A4 - . .', 'G4 A4 Bb4 C#5 D5 . Bb4 . G4 . Bb4 . D5 - - .',
            'E5 . D5 C#5 Bb4 . A4 G4 A4 . C#5 . E5 - - .', 'F5 E5 D5 C#5 D5 . A4 . D5 - - - . . . .'] },
          { som: 'palheta', volume: 0.1, compassos: [
            '. . F4 . . . F4 . . . F4 . . . F4 .', '. . D4 . . . D4 . . . D4 . . . D4 .',
            '. . C#4 . . . C#4 . . . E4 . . . E4 .', '. . F4 . . . F4 . . . F4 . . . . .'] },
        ],
        B: [
          ...bateria,
          { som: 'baixo', volume: 0.24, compassos: [
            'F2 - . . C2 - . . F2 - . . A1 - . .', 'C2 - . . G1 - . . C2 - . . E2 - . .',
            'Bb1 - . . F2 - . . Bb1 - . . D2 - . .', 'A1 - . . E2 - . . A1 - B1 - C#2 - E2 -'] },
          { som: 'metal', volume: 0.14, compassos: [
            'F5 - - . F5 . E5 D5 C5 - A4 - F4 - . .', 'E5 - - . E5 . D5 C5 Bb4 - G4 - C5 - . .',
            'D5 - - . D5 . C5 Bb4 A4 . Bb4 . D5 . F5 .', 'E5 . C#5 . A4 . C#5 . E5 . F5 . G5 . E5 .'] },
          { som: 'cordas', volume: 0.06, desde: 2, compassos: [
            'A4 - - - - - - - - - - - - - - -', 'G4 - - - - - - - - - - - - - - -', 'F4 - - - - - - - - - - - - - - -', 'E4 - - - - - - - G4 - - - - - - -'] },
        ],
      };
    })(),
  },
  // Dó menor, valsa (3 tempos de 4 passos) a 138
  'FOCA-LEOPARDO': {
    passosPorMinuto: 552, volume: 1.1, ordem: ['A', 'B', 'A', 'B'],
    partes: {
      A: [
        { som: 'bumbo', volume: 0.65, compassos: repetir('X...........', 8) },
        { som: 'chocalho', volume: 0.31, compassos: repetir('....x...x.x.', 8) },
        { som: 'caixa', volume: 0.22, desde: 2, compassos: repetir('....X...X...', 8) },
        { som: 'baixo', volume: 0.21, compassos: [
          'C2 - - - G2 - . . G2 - . .', 'Ab1 - - - Eb2 - . . Eb2 - . .', 'F1 - - - C2 - . . C2 - . .', 'G1 - - - D2 - . . D2 - . .',
          'C2 - - - G2 - . . G2 - . .', 'Ab1 - - - Eb2 - . . Eb2 - . .', 'G1 - - - D2 - . . F2 - . .', 'C2 - - - G1 - - - C2 - . .'] },
        { som: 'sino', volume: 0.16, compassos: [
          'G5 - - - Eb5 - - - C5 - - -', 'Ab5 - - - G5 - Eb5 - C5 - - -', 'F5 - - - Eb5 - D5 - C5 - D5 -', 'B4 - - - D5 - - - G4 - - -',
          'G5 - - - Eb5 - - - C6 - - -', 'Ab5 - - - C6 - Ab5 - Eb5 - - -', 'F5 - G5 - Ab5 - F5 - D5 - B4 -', 'C5 - - - - - - - - - - -'] },
      ],
      B: [
        { som: 'bumbo', volume: 0.75, compassos: repetir('X.....x.x...', 8) },
        { som: 'caixa', volume: 0.3, compassos: [...repetir('....X...X...', 7), '....X.x.XxXx'] },
        { som: 'tambor', volume: 0.35, desde: 2, compassos: repetir('x.x.x.xxx.xx', 8) },
        { som: 'baixo', volume: 0.24, compassos: ['Ab1', 'Bb1', 'C2', 'G1', 'F1', 'C2', 'G1', 'C2'].map((nota) => `${nota} - ${nota} . ${nota} - ${nota} . ${nota} - ${nota} .`) },
        { som: 'cordas', volume: 0.15, compassos: [
          'C5 - - - - - Bb4 - Ab4 - - -', 'D5 - - - - - C5 - Bb4 - - -', 'Eb5 - - - D5 - C5 - G4 - - -', 'D5 - - - B4 - - - G4 - - -',
          'F5 - - - - - Eb5 - C5 - - -', 'Eb5 - - - G5 - Eb5 - C5 - - -', 'D5 - F5 - Ab5 - F5 - D5 - B4 -', 'C5 - - - - - - - . . . .'] },
        { som: 'sino', volume: 0.08, desde: 2, compassos: [
          'Eb6 . C6 . Ab5 . Eb6 . C6 . Ab5 .', 'F6 . D6 . Bb5 . F6 . D6 . Bb5 .', 'G6 . Eb6 . C6 . G6 . Eb6 . C6 .', 'G6 . D6 . B5 . G6 . D6 . B5 .',
          'F6 . C6 . Ab5 . F6 . C6 . Ab5 .', 'G6 . Eb6 . C6 . G6 . Eb6 . C6 .', 'F6 . D6 . B5 . F6 . D6 . B5 .', 'Eb6 . C6 . G5 . C6 - - - . .'] },
      ],
    },
  },
  // Sol menor, tango lento a 112, com um sininho que pinga como sonar (versão 1.0.47)
  TAMBORIL: {
    passosPorMinuto: 448, volume: 0.9, ordem: ['A', 'A', 'B', 'A', 'B'],
    partes: (() => {
      const bateria = [
        { som: 'bumbo', volume: 0.7, compassos: repetir('X..x..x.X..x..x.', 4) },
        { som: 'caixa', volume: 0.24, compassos: ['....X.......X...', '....X.......X..x', '....X.......X...', '....X.....x.XxXx'] },
        { som: 'chocalho', volume: 0.3, compassos: repetir('..x...x...x...x.', 4) },
        { som: 'tambor', volume: 0.36, desde: 2, compassos: repetir('x.xx.xx.x.xx.xxx', 4) },
      ];
      return {
        A: [
          ...bateria,
          { som: 'baixo', volume: 0.25, compassos: [
            'G1 - - D2 - - G2 - D2 - - - Bb1 - A1 -', 'Eb2 - - Bb1 - - Eb2 - G2 - - - Eb2 - D2 -',
            'C2 - - G1 - - C2 - Eb2 - - - C2 - Bb1 -', 'D2 - - A1 - - D2 - F#2 - - - A2 - F#2 -'] },
          { som: 'palheta', volume: 0.12, compassos: [
            '. . D4 - Eb4 - D4 - C#4 - D4 - G4 - - -', 'Bb4 - - - A4 - G4 - F#4 - G4 - Eb4 - - -',
            '. . C4 - D4 - Eb4 - G4 - F#4 - G4 - Ab4 -', 'A4 - - - F#4 - Eb4 - D4 - - - - - . .'] },
          { som: 'sino', volume: 0.12, compassos: [
            'G5 . . . . . . . . . . . D6 . . .', 'G5 . . . . . . . . . . . Bb5 . . .', 'G5 . . . . . . . . . . . Eb6 . . .', 'F#5 . . . . . . . . . . . C6 . . .'] },
        ],
        B: [
          ...bateria,
          { som: 'baixo', volume: 0.25, compassos: [
            'C2 - . . G1 - . . C2 - . . Eb2 - D2 -', 'G1 - . . D2 - . . G1 - . . Bb1 - B1 -',
            'Ab1 - . . Eb2 - . . Ab1 - . . C2 - Ab1 -', 'D2 - . . A1 - . . D2 - F#2 - A2 - C3 -'] },
          { som: 'cordas', volume: 0.13, compassos: [
            'Eb5 - - - D5 - C5 - G4 - - - C5 - - -', 'D5 - - - C5 - Bb4 - G4 - - - Bb4 - - -',
            'C5 - - - Bb4 - Ab4 - C5 - - - Eb5 - - -', 'D5 - - - - - C5 - A4 - - - F#4 - - -'] },
          { som: 'coro', volume: 0.07, desde: 2, compassos: [
            'C3 - - - - - - - - - - - - - - -', 'D3 - - - - - - - - - - - - - - -', 'Eb3 - - - - - - - - - - - - - - -', 'D3 - - - - - - - - - - - - - - -'] },
        ],
      };
    })(),
  },
  // Mi menor, maracatu pesado a 98: tambores grandes e um metal grave que anda devagar (versão 1.0.48)
  'CROCODILO-MARINHO': {
    passosPorMinuto: 392, volume: 0.9, ordem: ['A', 'A', 'B', 'A', 'B'],
    partes: (() => {
      const bateria = [
        { som: 'bumbo', volume: 0.8, compassos: ['X..x..X...x.X...', 'X..x..X...x.X...', 'X..x..X...x.X...', 'X..x..X.x.x.X.x.'] },
        { som: 'tambor', volume: 0.44, compassos: ['..x.xX..x.xX..x.', '..x.xX..x.xX..x.', '..x.xX..x.xX..x.', '..x.xX..x.xXx.XX'] },
        { som: 'triangulo', volume: 0.09, compassos: repetir('X..x..X..x..X.x.', 4) }, // no lugar do gonguê
        { som: 'chocalho', volume: 0.32, compassos: repetir('x.xXx.xXx.xXx.xX', 4) },
        { som: 'caixa', volume: 0.22, desde: 2, compassos: repetir('x.xxX.xxx.xxX.xx', 4) },
      ];
      return {
        A: [
          ...bateria,
          { som: 'baixo', volume: 0.25, compassos: [
            'E2 - - E2 - - G2 - - - E2 - D2 - B1 -', 'E2 - - E2 - - G2 - - - A2 - G2 - E2 -',
            'E2 - - E2 - - G2 - - - E2 - D2 - B1 -', 'C2 - - C2 - - D2 - - - B1 - D2 - D#2 -'] },
          { som: 'metal', volume: 0.15, compassos: [
            'E3 - - - - - G3 - F#3 - E3 - . . . .', 'E3 - - - - - G3 - A3 - B3 - . . . .',
            'E3 - - - - - G3 - F#3 - E3 - . . . .', 'C4 - - - B3 - - - A3 - - - F#3 - - -'] },
        ],
        B: [
          ...bateria,
          { som: 'baixo', volume: 0.25, compassos: [
            'A1 - - A1 - - C2 - - - E2 - C2 - A1 -', 'E2 - - E2 - - D2 - - - B1 - D2 - E2 -',
            'C2 - - C2 - - E2 - - - G2 - E2 - C2 -', 'B1 - - B1 - - D#2 - - - F#2 - D#2 - B1 -'] },
          { som: 'metal', volume: 0.14, compassos: [
            'C4 - - - B3 - A3 - E4 - - - - - - -', 'B3 - - - A3 - G3 - E3 - - - - - - -',
            'G3 - - - A3 - B3 - C4 - - - - - D4 -', 'D#4 - - - - - C4 - B3 - - - - - - -'] },
          { som: 'palheta', volume: 0.08, desde: 2, compassos: [
            'A4 . C5 . E5 - . . A4 . C5 . E5 - . .', 'G4 . B4 . E5 - . . G4 . B4 . D5 - . .', 'G4 . C5 . E5 - . . G4 . C5 . E5 - . .', 'F#4 . B4 . D#5 - . . F#4 . B4 . A4 - . .'] },
        ],
      };
    })(),
  },
  // Ré menor, 6/8 (cada texto são 2 compassos; o passo é a colcheia)
  KRAKEN: {
    passosPorMinuto: 294, volume: 0.8, ordem: ['A', 'A', 'B', 'A', 'B'],
    partes: (() => {
      const bateria = [
        { som: 'bumbo', volume: 0.85, compassos: repetir('X.....X.....', 4) },
        { som: 'tambor', volume: 0.4, compassos: ['...x.x...x.x', '...x.x...x.x', '...x.x...x.x', '...x.x...xxx'] },
        { som: 'caixa', volume: 0.32, desde: 2, compassos: ['...X.....X..', '...X.....X..', '...X.....X..', '...X.....XxX'] },
        { som: 'tambor', volume: 0.35, desde: 3, compassos: repetir('xx.xx.xx.xx.', 4) },
      ];
      return {
        A: [
          ...bateria,
          { som: 'gongo', volume: 0.2, compassos: ['x...........', '............', '............', '............'] },
          { som: 'baixo', volume: 0.24, compassos: ['D2 - - A1 - - D2 - - A1 - -', 'C2 - - G1 - - C2 - - G1 - -', 'D2 - - A1 - - F2 - - D2 - -', 'C2 - - A1 - - D2 - - D2 - -'] },
          { som: 'orgao', volume: 0.07, compassos: ['A4 - A4 A4 - F4 D4 - F4 A4 - -', 'G4 - G4 G4 - E4 C4 - E4 G4 - -', 'A4 - A4 A4 - Bb4 C5 - Bb4 A4 - -', 'G4 - F4 E4 - C#4 D4 - - - - -'] },
          { som: 'coro', volume: 0.05, desde: 2, compassos: ['D3 - - - - - A3 - - - - -', 'C3 - - - - - G3 - - - - -', 'D3 - - - - - F3 - - - - -', 'E3 - - - - - D3 - - - - -'] },
        ],
        B: [
          ...bateria,
          { som: 'baixo', volume: 0.24, compassos: ['Bb1 - - F2 - - Bb1 - - D2 - -', 'F2 - - C2 - - F2 - - A1 - -', 'G1 - - D2 - - G1 - - Bb1 - -', 'A1 - - E2 - - A1 - - C#2 - -'] },
          { som: 'orgao', volume: 0.07, compassos: ['D5 - - D5 - C5 Bb4 - - F4 - -', 'C5 - - C5 - Bb4 A4 - - F4 - -', 'Bb4 - A4 G4 - A4 Bb4 - C5 D5 - -', 'C#5 - - - - - A4 - - - - -'] },
          { som: 'coro', volume: 0.05, desde: 2, compassos: ['F3 - - - - - D3 - - - - -', 'F3 - - - - - C3 - - - - -', 'D3 - - - - - G3 - - - - -', 'E3 - - - - - C#3 - - - - -'] },
          { som: 'metal', volume: 0.1, desde: 3, compassos: ['Bb4 . Bb4 F4 - . Bb4 . Bb4 D5 - .', 'A4 . A4 F4 - . A4 . A4 C5 - .', 'G4 . G4 D4 - . G4 . G4 Bb4 - .', 'A4 . A4 E4 - . A4 . C#5 E5 - .'] },
        ],
      };
    })(),
  },
};

// ---------- Leitura das partituras (uma vez por música) ----------

const NOTAS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function lerFrequencia(texto) {
  const [, letra, acidente, oitava] = /^([A-G])(#|b)?(\d)$/.exec(texto);
  const nota = 12 * (Number(oitava) + 1) + NOTAS[letra] + (acidente === '#' ? 1 : acidente === 'b' ? -1 : 0);
  return 440 * Math.pow(2, (nota - 69) / 12);
}
// Cada passo da parte: lista de { som, desde, volume, frequencia, passos } que começam nele
function prepararParte(camadas) {
  const passosPorCompasso = medirCompasso(camadas[0].compassos[0]);
  const passos = Array.from({ length: camadas[0].compassos.length * passosPorCompasso }, () => []);
  for (const { som, volume, desde = 1, compassos } of camadas) {
    const pedacos = compassos.flatMap((compasso) => (ehBateria(compasso) ? [...compasso] : compasso.split(' ')));
    if (pedacos.length !== passos.length) throw new Error('Compasso com passos errados: ' + som);
    pedacos.forEach((pedaco, i) => {
      if (pedaco === '.' || pedaco === '-') return;
      const nota = { som, desde, volume, frequencia: 0, passos: 1 };
      if (pedaco === 'x') nota.volume *= 0.6;
      else if (pedaco !== 'X') {
        nota.frequencia = lerFrequencia(pedaco);
        while (pedacos[i + nota.passos] === '-') nota.passos += 1;
      }
      passos[i].push(nota);
    });
  }
  return passos;
}
const ehBateria = (compasso) => !compasso.includes(' ');
const medirCompasso = (compasso) => (ehBateria(compasso) ? compasso.length : compasso.split(' ').length);

const preparadas = new Map();
// { volume, ordem: [passos de cada parte], medirPasso(fase) } ou null (chefe sem música própria)
export function obterMusicaDoChefe(chave) {
  const musica = MUSICAS[chave];
  if (!musica) return null;
  if (!preparadas.has(chave)) {
    const partes = Object.fromEntries(Object.entries(musica.partes).map(([nome, camadas]) => [nome, prepararParte(camadas)]));
    preparadas.set(chave, {
      volume: musica.volume,
      ordem: musica.ordem.map((nome) => partes[nome]),
      medirPasso: (fase) => 60 / (musica.passosPorMinuto * (1 + ACELERACAO_POR_FASE * Math.min(fase - 1, FASES_QUE_ACELERAM))),
    });
  }
  return preparadas.get(chave);
}

// Toca as notas de um passo. saida: o volume da música (musica.js)
export function tocarPassoDoChefe(audio, saida, notas, horario, duracaoDoPasso, fase) {
  for (const nota of notas) {
    if (nota.desde <= fase) INSTRUMENTOS[nota.som](audio, saida, horario, nota.volume, nota.frequencia, nota.passos * duracaoDoPasso);
  }
}

// ---------- Instrumentos ----------

// Uma onda simples. Devolve o oscilador
function tocarOnda(audio, tipo, frequencia, horario, duracao, destino, desafinado = 0) {
  const onda = audio.contexto.createOscillator();
  onda.type = tipo;
  onda.frequency.setValueAtTime(frequencia, horario);
  onda.detune.value = desafinado;
  onda.connect(destino);
  onda.start(horario);
  onda.stop(horario + duracao + 0.03);
  return onda;
}
function criarFiltro(audio, tipo, frequencia, qualidade, destino) {
  const filtro = audio.contexto.createBiquadFilter();
  filtro.type = tipo;
  filtro.frequency.value = frequencia;
  filtro.Q.value = qualidade;
  filtro.connect(destino);
  return filtro;
}
function tocarChiado(audio, saida, horario, volume, duracao, tipoDoFiltro, corte, qualidade = 0.7) {
  const chiado = audio.contexto.createBufferSource();
  chiado.buffer = audio.ruidoBranco;
  chiado.connect(criarFiltro(audio, tipoDoFiltro, corte, qualidade, audio.criarEnvelope(horario, volume, duracao, 0.002, saida)));
  chiado.start(horario, Math.random() * 0.4);
  chiado.stop(horario + duracao + 0.02);
}
function tocarPele(audio, saida, horario, volume, duracao, comeco, fim) {
  const pele = tocarOnda(audio, 'sine', comeco, horario, duracao, audio.criarEnvelope(horario, volume, duracao, 0.003, saida));
  pele.frequency.exponentialRampToValueAtTime(fim, horario + duracao * 0.5);
}
// Nota que se sustenta: sobe em "ataque", fica e some no fim
function criarSustentacao(audio, saida, horario, volume, duracao, ataque) {
  const ganho = audio.contexto.createGain();
  const fim = horario + duracao;
  ganho.gain.setValueAtTime(0.0001, horario);
  ganho.gain.linearRampToValueAtTime(volume, horario + Math.min(ataque, duracao * 0.4));
  ganho.gain.setValueAtTime(volume, Math.max(horario + duracao * 0.4, fim - 0.06));
  ganho.gain.linearRampToValueAtTime(0.0001, fim);
  ganho.connect(saida);
  return ganho;
}

const INSTRUMENTOS = {
  bumbo: (audio, saida, horario, volume) => tocarPele(audio, saida, horario, volume, 0.24, 130, 46),
  tambor: (audio, saida, horario, volume) => tocarPele(audio, saida, horario, volume, 0.2, 230, 115),
  caixa(audio, saida, horario, volume) {
    tocarChiado(audio, saida, horario, volume, 0.13, 'highpass', 1800);
    tocarPele(audio, saida, horario, volume * 0.7, 0.09, 260, 170);
  },
  triangulo: (audio, saida, horario, volume) => tocarOnda(audio, 'square', 5200, horario, 0.05, audio.criarEnvelope(horario, volume, 0.05, 0.001, saida)),
  chocalho: (audio, saida, horario, volume) => tocarChiado(audio, saida, horario, volume, 0.07, 'bandpass', 5200, 1.2),
  // Gongo: 3 parciais que não combinam
  gongo(audio, saida, horario, volume) {
    const envelope = audio.criarEnvelope(horario, volume, 1.3, 0.003, saida);
    for (const frequencia of [620, 935, 1490]) tocarOnda(audio, 'sine', frequencia, horario, 1.3, envelope);
  },
  // Baixo com um pouco de serra, para aparecer no alto-falante pequeno do celular
  baixo(audio, saida, horario, volume, frequencia, duracao) {
    const envelope = criarSustentacao(audio, saida, horario, volume, duracao * 0.95, 0.008);
    tocarOnda(audio, 'triangle', frequencia, horario, duracao, envelope);
    const serra = audio.contexto.createGain();
    serra.gain.value = 0.35;
    serra.connect(envelope);
    tocarOnda(audio, 'sawtooth', frequencia, horario, duracao, criarFiltro(audio, 'lowpass', 900, 1, serra));
  },
  // Metal: serra dobrada; o brilho abre no ataque
  metal(audio, saida, horario, volume, frequencia, duracao) {
    const filtro = criarFiltro(audio, 'lowpass', 900, 1.4, criarSustentacao(audio, saida, horario, volume, Math.max(0.09, duracao * 0.92), 0.015));
    filtro.frequency.setValueAtTime(900, horario);
    filtro.frequency.linearRampToValueAtTime(3400, horario + 0.05);
    filtro.frequency.linearRampToValueAtTime(1700, horario + 0.05 + duracao);
    for (const desafinado of [-7, 7]) tocarOnda(audio, 'sawtooth', frequencia, horario, duracao, filtro, desafinado);
  },
  // Palheta: nasal, escorrega até a nota
  palheta(audio, saida, horario, volume, frequencia, duracao) {
    const filtro = criarFiltro(audio, 'bandpass', 1300, 0.9, criarSustentacao(audio, saida, horario, volume * 1.8, Math.max(0.08, duracao * 0.97), 0.02));
    const onda = tocarOnda(audio, 'square', frequencia * 0.95, horario, duracao, filtro);
    onda.frequency.linearRampToValueAtTime(frequencia, horario + 0.05);
  },
  cordas(audio, saida, horario, volume, frequencia, duracao) {
    const filtro = criarFiltro(audio, 'lowpass', 2300, 0.7, criarSustentacao(audio, saida, horario, volume, duracao, 0.05));
    for (const desafinado of [-10, 9]) tocarOnda(audio, 'sawtooth', frequencia, horario, duracao, filtro, desafinado);
  },
  sino(audio, saida, horario, volume, frequencia) {
    tocarOnda(audio, 'sine', frequencia, horario, 0.9, audio.criarEnvelope(horario, volume, 0.9, 0.003, saida));
    tocarOnda(audio, 'sine', frequencia * 2.76, horario, 0.25, audio.criarEnvelope(horario, volume * 0.35, 0.25, 0.002, saida));
  },
  // Órgão: a nota, a oitava e a quinta de cima
  orgao(audio, saida, horario, volume, frequencia, duracao) {
    const envelope = criarSustentacao(audio, saida, horario, volume, Math.max(0.1, duracao * 0.93), 0.015);
    for (const multiplo of [0.5, 1, 2, 3]) tocarOnda(audio, multiplo === 1 ? 'square' : 'sine', frequencia * multiplo, horario, duracao, envelope);
  },
  // Coro grave: "ôôô" filtrado
  coro(audio, saida, horario, volume, frequencia, duracao) {
    const filtro = criarFiltro(audio, 'lowpass', 750, 2.5, criarSustentacao(audio, saida, horario, volume * 1.6, duracao, 0.12));
    for (const desafinado of [-12, 0, 11]) tocarOnda(audio, 'sawtooth', frequencia, horario, duracao, filtro, desafinado);
  },
};
