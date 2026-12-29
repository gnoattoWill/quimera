// Cego de tinta (versão 1.1.36, pedido do dono: "o jogador fica cego com o mesmo efeito do Tamboril"): a gota do polvo
// acertou, e por alguns segundos tudo escurece, menos um círculo pequeno em volta do macaquinho. É a escuridão do Farol do Tamboril
// (escuridao.js): tiros, olhos e as marcas de aviso no chão continuam aparecendo.
import { pedirApagao, pedirEscuridao, FORCA_DO_APAGAO } from './escuridao.js';

// ===== Valores para ajustar testando =====
const DURACAO = 3; // segundos. Outra gota recomeça a conta, sem somar
// ========================================

export function criarCegueira() {
  let falta = 0;
  return {
    comecar() {
      falta = DURACAO;
    },
    acabar() {
      falta = 0;
    },
    // A cada quadro
    atualizar(segundos) {
      if (falta <= 0) return;
      falta -= segundos;
      pedirApagao(FORCA_DO_APAGAO);
      pedirEscuridao(1);
    },
    estaCego: () => falta > 0,
  };
}
