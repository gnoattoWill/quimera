// A pose do Baiacu (versão 1.1.19, pedido do dono: "cada golpe de peixe virar um peixe diferente"): o peixe redondo que
// sopra a volta inteira de bolhas (tirosDosMobs.js). Solto e na mão, se mexe como o peixe (peixe.js); para atacar, incha
// até virar uma bola de espinhos e murcha enquanto as bolhas saem. O modelo fica em peixeDesenho.js.
import { posarPeixe } from './peixe.js';

// ===== Valores para ajustar testando =====
const INCHACO = 0.42; // quanto ele cresce (0 = nada)
const SOBRA_NO_FIM = 0.3; // parte do inchaço que ainda há quando a última bolha sai
const TREMOR_DE_CHEIO = 0.03;
// ========================================

// valores: os de posarPeixe e "sopro" (feitas e quantidade: as bolhas que já saíram e o total)
export function posarBaiacu(partes, valores) {
  posarPeixe(partes, valores);
  const { aviso = 0, soprando = 0, tempoVivo = 0, sopro = null, estaPego = false } = valores;
  const jaSaiu = sopro?.quantidade ? sopro.feitas / sopro.quantidade : 0;
  // Na mão, só incha no especial do combo (especiais.js)
  const cheio = estaPego ? soprando : Math.max(aviso, soprando * (1 - (1 - SOBRA_NO_FIM) * jaSaiu));
  partes.queIncha.scale.setScalar(1 + INCHACO * cheio + Math.sin(tempoVivo * 60) * TREMOR_DE_CHEIO * aviso);
  partes.corpo.position.y += 0.12 * cheio; // a bola não entra no chão
}
