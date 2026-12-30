// A cena da ilha liberada (versão 1.1.32, pedido do dono): ele volta para o hub na ilha que venceu; a câmera vai até o mar, a
// ponte sobe, e ele a atravessa enquanto a ilha nova ganha cor. Um toque pula.
// Aqui fica o tempo de cada parte. A ponte e as cores são de filaDeIlhas.js; quem corre é passeioEmCasa.js; quem chama, a
// tela de missão.
import { COLUNAS_ENTRE_ILHAS } from './ilhaDeCasa.js';
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';

// ===== Valores para ajustar testando =====
// [começo, fim] de cada parte, em segundos
const CAMERA_ATE_A_PONTE = [0.2, 1.1];
const PONTE = [0.8, 1.8];
const CAMERA_ATE_A_ILHA = [1.8, 2.7];
const CORES = [2.4, 3.5];
const DURACAO = 3.8;
const ENTRE_ESPIRROS = 0.13; // enquanto a ponte sobe
// ========================================

const METROS_ENTRE_ILHAS = COLUNAS_ENTRE_ILHAS * TAMANHO_DO_BLOCO;
const medirFracao = (tempo, [comeco, fim]) => Math.min(1, Math.max(0, (tempo - comeco) / (fim - comeco)));
const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);

// acoes: { lerFila(), aoSubirPonte(), aoEspirrar(x), aoLigarPonte(id), aoColorir(), aoAcabar() }
export function criarCenaDaIlhaNova(acoes) {
  let id = null; // a ilha nova (null: sem cena)
  let x = 0; // onde ela fica
  let tempo = 0;
  let espera = 0;

  const passouDe = (antes, instante) => antes < instante && tempo >= instante;
  function acabar() {
    acoes.lerFila().terminarDeLiberar(id);
    id = null;
    acoes.aoAcabar();
  }

  return {
    estaAcontecendo: () => id !== null,
    comecar(qual, ondeFica) {
      id = qual;
      x = ondeFica;
      tempo = espera = 0;
      acoes.lerFila().prepararParaLiberar(id);
    },
    // Saiu do hub no meio: arrumar a fila de novo já desfaz o resto
    esquecer() {
      id = null;
    },
    pular() {
      if (tempo < PONTE[1]) acoes.aoLigarPonte(id);
      acabar();
    },
    // O x que a câmera olha: da ilha vencida até a ponte e, dela, até a ilha nova
    lerCentroDaCamera: () => x - METROS_ENTRE_ILHAS + (METROS_ENTRE_ILHAS / 2) * (suavizar(medirFracao(tempo, CAMERA_ATE_A_PONTE)) + suavizar(medirFracao(tempo, CAMERA_ATE_A_ILHA))),
    atualizar(segundos) {
      const antes = tempo;
      tempo += segundos;
      const fila = acoes.lerFila();
      if (passouDe(antes, PONTE[0])) acoes.aoSubirPonte();
      if (antes < PONTE[1] && tempo >= PONTE[0]) {
        const fracao = medirFracao(tempo, PONTE);
        fila.subirPonte(id, suavizar(fracao));
        espera -= segundos;
        if (espera <= 0) {
          espera = ENTRE_ESPIRROS;
          acoes.aoEspirrar(x - METROS_ENTRE_ILHAS / 2 + (Math.random() - 0.5) * 4);
        }
        if (fracao >= 1) acoes.aoLigarPonte(id);
      }
      if (passouDe(antes, CORES[0])) acoes.aoColorir();
      if (tempo >= CORES[0]) fila.colorir(id, medirFracao(tempo, CORES));
      if (tempo >= DURACAO) acabar();
    },
  };
}
