// O hub (versão 1.3.1, pedido do dono: "deixe apenas as 2 ilhas pra selecionar"): as ilhas dos biomas, lado a lado, com a
// Tropical no meio do mapa (0, 0). A casa, que ficava à esquerda delas, saiu.
// O chão, a trilha, as pedras e os coqueiros estão desenhados em mapasDoMundo.js, e quem monta as ilhas é filaDeIlhas.js.
// Aqui ficam as medidas; quem anda por elas é passeioNoHub.js.
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { ILHAS_DA_FILA } from './progressoDasIlhas.js';

export const Z_DA_TRILHA = 1.9; // onde o macaquinho anda de uma ilha para a outra
export const COLUNAS_ENTRE_ILHAS = 9; // em blocos de 2 m: as ilhas têm 7 de largura, e a ponte entre elas, 2
// Tudo por onde se desliza
export const PARTES_DO_HUB = ILHAS_DA_FILA.map(({ id, nome }, i) => ({ id, nome, x: i * COLUNAS_ENTRE_ILHAS * TAMANHO_DO_BLOCO }));
