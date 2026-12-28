// O hub (versão 1.0.53, pedido do dono: "parecida com o hub do Greedy Cave, onde você desliza pra um lado e pro outro para
// passar por diferentes partes do mapa"). Desde a versão 1.1.30 (pedido do dono: sem a Praia e a Praça) são a Casa, no
// meio do mapa (0, 0), com a cabana, a ostra e a garrafa, e à direita a fila de ilhas dos biomas (filaDeIlhas.js).
// O chão, a trilha, as pedras e os coqueiros estão desenhados em mapasDoMundo.js (versão 1.1.12). Aqui ficam as medidas; o
// que há na casa é hub.js e correio.js, e quem anda por elas, passeioEmCasa.js.
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { ILHAS_DA_FILA } from './progressoDasIlhas.js';

export const Z_DA_TRILHA = 1.9; // onde o macaquinho anda de uma parte para a outra
// Em blocos de 2 m: as ilhas têm 7 de largura, e as pontes entre elas, 2
export const COLUNA_DA_PRIMEIRA_ILHA = 10;
export const COLUNAS_ENTRE_ILHAS = 9;
// Tudo por onde se desliza
export const PARTES_DO_HUB = [
  { id: 'casa', nome: 'Casa', x: 0 },
  ...ILHAS_DA_FILA.map(({ id, nome }, i) => ({ id, nome, x: (COLUNA_DA_PRIMEIRA_ILHA + i * COLUNAS_ENTRE_ILHAS) * TAMANHO_DO_BLOCO, ehIlha: true })),
];
