// A cena da ilha liberada (versão 1.1.32, pedido do dono): ele volta para o hub na ilha que venceu; a câmera vai até o mar, a
// ponte sobe, e ele a atravessa enquanto a ilha nova ganha cor. Um toque pula.
// Desde a versão 1.1.34, antes da ponte um tentáculo passa pelo mar com a macaquinha, até a ilha nova.
// Aqui fica o tempo de cada parte. A ponte e as cores são de filaDeIlhas.js; quem corre é passeioEmCasa.js; quem chama, a
// tela de missão.
import { COLUNAS_ENTRE_ILHAS } from './ilhaDeCasa.js';
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';

// ===== Valores para ajustar testando =====
// [começo, fim] de cada parte, em segundos
const TENTACULO = [0.3, 2.7]; // de trás da ilha vencida até trás da nova
const TENTACULO_SUBINDO = [0.3, 0.8];
const TENTACULO_DESCENDO = [2.2, 2.7];
const CAMERA_ATE_A_PONTE = [0.7, 1.8];
const PONTE = [2.3, 3.1];
const CAMERA_ATE_A_ILHA = [3.1, 3.9];
const CORES = [3.7, 4.7];
const DURACAO = 5;
const SAI_E_CHEGA = [2, 17]; // metros a partir do meio da ilha vencida (a nova fica a 18)
const ALTURA_DO_TENTACULO = [-4, 3.5]; // da ponta dele: escondida e no alto
const ENTRE_ESPIRROS = 0.13; // enquanto a ponte sobe
// ========================================

const METROS_ENTRE_ILHAS = COLUNAS_ENTRE_ILHAS * TAMANHO_DO_BLOCO;
const medirFracao = (tempo, [comeco, fim]) => Math.min(1, Math.max(0, (tempo - comeco) / (fim - comeco)));
const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);

// acoes: { lerFila(), levarMacaquinha(segundos, x, y), aoSairDoMar(x), aoSumirNoMar(), aoSubirPonte(), aoEspirrar(x), aoLigarPonte(id), aoColorir(), aoAcabar() }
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
      const saida = x - METROS_ENTRE_ILHAS;
      if (passouDe(antes, TENTACULO[0])) acoes.aoSairDoMar(saida + SAI_E_CHEGA[0]);
      if (passouDe(antes, TENTACULO_DESCENDO[1] - 0.1)) acoes.aoSairDoMar(saida + SAI_E_CHEGA[1]);
      if (antes < TENTACULO[1] && tempo >= TENTACULO[0]) {
        const noAlto = suavizar(medirFracao(tempo, TENTACULO_SUBINDO)) * (1 - suavizar(medirFracao(tempo, TENTACULO_DESCENDO)));
        acoes.levarMacaquinha(segundos, saida + SAI_E_CHEGA[0] + (SAI_E_CHEGA[1] - SAI_E_CHEGA[0]) * medirFracao(tempo, TENTACULO), ALTURA_DO_TENTACULO[0] + (ALTURA_DO_TENTACULO[1] - ALTURA_DO_TENTACULO[0]) * noAlto);
      }
      if (passouDe(antes, TENTACULO[1])) acoes.aoSumirNoMar();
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
