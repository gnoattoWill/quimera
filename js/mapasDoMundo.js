// Os mapas do mundo, desenhados com letras (versão 1.1.12, pedido do dono: "formate o mundo todo como se fosse um mapa
// configurável por tileset"). Aqui só há dados: cada letra é um bloco de 2 m, e as linhas vão do norte (em cima) para o
// sul (embaixo), como se vê na tela.
//   .  mar        a  areia        g  piso do tema (grama, rocha, neve ou lodo)
//   t  trilha: areia no meio do piso            p  ponte            l  gelo liso
//   m  convés do navio
// canto: [coluna, linha] da primeira letra, contando do bloco do meio da ilha (0, 0); -1 na linha é um bloco ao norte.
// Nas pontes o meio é o da ilha de onde se sai, e "leva" é onde fica o meio da outra. Elas entram nas duas ilhas de
// propósito: onde já há chão, vale o da ilha.
// pedras: [x, z, tamanho, altura, giro] e coqueiros: [x, z, giro], em metros a partir do meio.
// As ilhas das ondas são sorteadas (sorteioDaIlha.js); a do chefe tem a forma daqui, e o resto dela é sorteado.
// Um desenho feito no editor (editorDeMapas.js) entra aqui com o id dele: 'onda-tropical-1', 'chefe-gelo'... Pode ter também
// plantas: [x, z, tamanho, altura, giro] e armadilhas: [x, z]. O jogo lê tudo por mapasDoDono.js (obterMapa).
// Quem lê as letras é gradeDeBlocos.js; quem desenha, pisoDeBlocos.js; quem junta as partes, mapaDaArena.js.
export const MAPAS = {
  casa: {
    canto: [-4, -5],
    blocos: [
      '..aaaaa..',
      '.aaaaaaa.',
      'aagggggaa',
      'aggggggga',
      'aggggggga',
      'aggtgggga',
      'agttttttt',
      'aagggggaa',
      'aagggggaa',
      '.aaaaaaa.',
      '..aaaaa..',
    ],
    pedras: [[-5.3, -2.2, 0.8, 1.1, -14.4], [5.2, -4.4, 0.8, 1.1, 4.5]],
    coqueiros: [[-5.6, -5.4, 0.6], [-4.2, -7.4, 2.4], [6.2, -6.4, 5.2], [6.6, -3, 0.4]],
    enfeitaSoAAreia: true, // conchas e pedrinhas só na beira: a grama é das decorações
  },
  chefe: {
    canto: [-5, -5],
    blocos: [
      '....aaa....',
      '..aaagaaa..',
      '.aagggggaa.',
      '.aggggggga.',
      'aagggggggaa',
      'aggggggggga',
      'aagggggggaa',
      '.aggggggga.',
      '.aagggggaa.',
      '..aaagaaa..',
      '....aaa....',
    ],
  },
  vendedor: {
    canto: [-5, -5],
    blocos: [
      '....aaa....',
      '..aaagaaa..',
      '.aagggggaa.',
      '.aggggggga.',
      'aagggggggaa',
      'aggggggggga',
      'aagggggggaa',
      '.aggggggga.',
      '.aagggggaa.',
      '..aaagaaa..',
      '....aaa....',
    ],
    pedras: [[4.27, 1.42, 1, 2, 2.88], [-3.97, -1.36, 0.9, 1.6, -4.37], [5.27, -3.45, 1.1, 2.3, 4.95]],
    coqueiros: [[7, 5, 0.4], [8.73, -1.13, 2.1], [-7.67, 3.43, 4], [-7.28, -4.76, 1.2]],
    meioOcupado: 3, // metros: a barraca. Ali não nasce tufo nem flor
  },
  // Coqueiros só nas beiras, para nada tapar o piquenique nem o sol
  macaquinha: {
    canto: [-5, -5],
    blocos: [
      '....aaa....',
      '..aaagaaa..',
      '.aagggggaa.',
      '.aggggggga.',
      'aagggtgggaa',
      'aggggtgggga',
      'aagggtgggaa',
      '.agggtggga.',
      '.aaggtggaa.',
      '..aaataaa..',
      '....ata....',
    ],
    pedras: [[7.21, 3.23, 0.8, 1, 2.65]],
    coqueiros: [[-7.81, -4.06, 0.4], [-8.47, 1.46, 2.1], [-6.24, 6.06, 1.2], [8.8, -0.26, 5.5], [5.93, 6.37, 4]],
    meioOcupado: 6.5,
  },
  // O convés do Kraken (navio.js). As colunas -2 a 2, até a linha 2, são o miolo; quando ele chega, só a arena fica. Aqui "pedras"
  // são os barris e "coqueiros", os caixotes
  navio: {
    canto: [-5, -5],
    blocos: [
      '...........',
      '..mmmmmmm..',
      '.mmmmmmmmm.',
      'mmmmmmmmmmm',
      'mmmmmmmmmmm',
      'mmmmmmmmmmm',
      'mmmmmmmmmmm',
      'mmmmmmmmmmm',
      '.mmmmmmmmm.',
      '..mmmmmmm..',
      '....mmm....',
    ],
    pedras: [[3.5, -0.6, 0.5, 1, 0.3], [3, 0.4, 0.5, 1, 1.4]],
    coqueiros: [[-3.1, 3, 0.5]],
  },
  // Um caminho só
  ponteReta: {
    canto: [-1, -11],
    leva: [0, -15],
    blocos: [
      'ppp',
      'ppp',
      'ppp',
      'ppp',
      'ppp',
      'ppp',
      'ppp',
      'ppp',
    ],
  },
  // Quando há escolha sobem as duas, sempre juntas: o tronco do meio (3 blocos) é metade de uma, metade da outra
  ponteDaEsquerda: {
    canto: [-8, -11],
    leva: [-8, -15],
    blocos: [
      'pp.......',
      'pp.......',
      'pp.......',
      'ppppppppp',
      'ppppppppp',
      '.......pp',
      '.......pp',
      '.......pp',
    ],
  },
  ponteDaDireita: {
    canto: [1, -11],
    leva: [8, -15],
    blocos: [
      '......pp',
      '......pp',
      '......pp',
      'pppppppp',
      'pppppppp',
      'p.......',
      'p.......',
      'p.......',
    ],
  },
};

// As ilhas do hub, uma de cada bioma (versão 1.1.29; filaDeIlhas.js). Desde a versão 1.1.30, no estilo da ilha de casa: o
// gramado (ou o chão do bioma) com a trilha, e os coqueiros no fundo. Todas com a mesma forma: a do mar é uma só
const BLOCOS_DA_FILA = [
  '..aaa..',
  '.aataa.',
  'aagtgaa',
  'aggtgga',
  'aggtgga',
  'aggtgga',
  'ttttttt',
  'aagggaa',
  'aagggaa',
  '.aaaaa.',
  '..aaa..',
];
const criarMapaDaFila = (pecas) => ({ canto: [-3, -5], blocos: BLOCOS_DA_FILA, ...pecas });
export const MAPAS_DA_FILA = {
  tropical: criarMapaDaFila({ coqueiros: [[-5, -4.6, 0.6], [-3.6, -6.8, 2.4], [3.7, -6.9, 5.2], [5.2, -5, 0.4]], pedras: [[-3.9, -3.4, 0.7, 0.9, 1], [4.3, -3.2, 0.8, 1.1, 2]] }),
  vulcanica: criarMapaDaFila({ coqueiros: [[-4.6, -5.2, 0.4], [3.6, -6.9, 2]], pedras: [[-3.6, -3.2, 0.8, 1.1, 1], [4.6, -4.6, 1, 1.7, 2], [3.6, -2.4, 0.6, 0.8, 3]] }),
  gelo: criarMapaDaFila({ coqueiros: [[4.6, -5.2, 0.4], [-3.4, -6.9, 2]], pedras: [[-4.7, -4.6, 1, 1.6, 1], [-3.6, -2.6, 0.6, 0.8, 2], [3.8, -3, 0.7, 0.9, 3]] }),
  abismo: criarMapaDaFila({ coqueiros: [[-4.4, -5.4, 0.4]], pedras: [[4.7, -5.4, 0.8, 1.2, 1]], plantas: [[3.7, -3.6, 0.8, 1.3, 0], [-3.7, -2.8, 0.6, 0.9, 1], [-3.2, -6.8, 0.7, 1.1, 1]] }),
  navio: criarMapaDaFila({ pedras: [[-4.6, -4.6, 0.9, 1.3, 1], [-3.6, -2.8, 0.6, 0.7, 2]] }),
  // Da casa ou da ilha da esquerda até esta
  ponte: { canto: [-7, 0], blocos: ['pppp', 'pppp'] },
};
