// A ilha de casa (versão 1.0.53, pedido do dono: "parecida com o hub do Greedy Cave, onde você desliza
// pra um lado e pro outro para passar por diferentes partes do mapa"): comprida, com 3 partes lado a
// lado (versão 1.0.77, pedido do dono; eram 4): a Casa à esquerda, a Praia com a ostra no meio do mapa
// (0, 0), e a Praça à direita, de onde sai a ponte para as ilhas dos biomas (versão 1.1.29).
// O chão, a trilha, as pedras e os coqueiros estão desenhados em mapasDoMundo.js (versão 1.1.12). Aqui ficam as medidas; o
// que há em cada parte é hub.js, moradores.js e correio.js, e quem anda por elas, passeioEmCasa.js.
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { ILHAS_DA_FILA } from './progressoDasIlhas.js';

const METROS_ENTRE_PARTES = 9;
export const PARTES_DE_CASA = [
  { id: 'casa', nome: 'Casa', x: -METROS_ENTRE_PARTES },
  { id: 'praia', nome: 'Praia', x: 0 },
  { id: 'praca', nome: 'Praça', x: METROS_ENTRE_PARTES },
];
// De onde até onde vai a parte reta da ilha (x); depois vêm as pontas redondas
export const COMECO_DE_CASA = -METROS_ENTRE_PARTES;
export const FIM_DE_CASA = METROS_ENTRE_PARTES;
export const Z_DA_TRILHA = 1.9; // onde o macaquinho anda de uma parte para a outra
// À direita da Praça, a fila de ilhas dos biomas (versão 1.1.29; filaDeIlhas.js). Em blocos de 2 m
export const COLUNA_DA_PRIMEIRA_ILHA = 14;
export const COLUNAS_ENTRE_ILHAS = 7;
// Tudo por onde se desliza
export const PARTES_DO_HUB = [
  ...PARTES_DE_CASA,
  ...ILHAS_DA_FILA.map(({ id, nome }, i) => ({ id, nome, x: (COLUNA_DA_PRIMEIRA_ILHA + i * COLUNAS_ENTRE_ILHAS) * TAMANHO_DO_BLOCO, ehIlha: true })),
];
