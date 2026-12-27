// A pose do Bochechudo (versão 1.1.7, pedido do dono: "um peixe que enche bem a boca e lança um jato de água em um
// ângulo de 120 graus"). Solto e na mão, se mexe como o peixe (peixe.js). Para atacar, fica em pé, de boca fechada, e
// as bochechas enchem até virar uma bola (o aviso); depois elas se esvaziam enquanto o jato sai (jatoDeAgua.js).
// O modelo fica em peixeDesenho.js.
import { posarPeixe } from './peixe.js';

// ===== Valores para ajustar testando =====
const BOCHECHAS_CHEIAS = 1.15; // quanto elas crescem para os lados (1 = o dobro)
const SOBRA_NO_FIM = 0.15; // o que ainda há de água nas bochechas quando o jato acaba
const TREMOR_DE_CHEIO = 0.05; // no fim do aviso ele não aguenta mais
// ========================================

// valores: os de posarPeixe e "sopro" (feitas: 0 a 1, quanto do jato já saiu)
const doPeixe = {}; // reaproveitado
export function posarBochechudo(partes, valores) {
  const { aviso = 0, soprando = 0, tempoVivo = 0, sopro = null } = valores;
  // Em pé desde o começo do aviso (o peixe se dobraria todo)
  const emPe = Math.min(1, Math.max(aviso * 3, soprando));
  for (const nome of ['tempoVivo', 'fasePasso', 'corrida', 'estaPego', 'tempoAtordoado']) doPeixe[nome] = valores[nome];
  doPeixe.soprando = valores.estaPego ? 0 : emPe;
  doPeixe.aviso = valores.estaPego ? aviso : 0;
  doPeixe.bafo = valores.estaPego ? valores.bafo : 0;
  posarPeixe(partes, doPeixe);
  const { corpo, mandibula, queIncha, cabeca } = partes;
  const cheias = Math.max(aviso ** 0.7, soprando * (1 - (1 - SOBRA_NO_FIM) * (sopro?.feitas ?? 0)));
  const tremor = Math.sin(tempoVivo * 70) * TREMOR_DE_CHEIO * Math.max(0, aviso - 0.6) * 2.5;
  const inchaco = 1 + BOCHECHAS_CHEIAS * cheias + tremor;
  queIncha.scale.set(inchaco, 1 + (inchaco - 1) * 0.85, 1 + (inchaco - 1) * 0.25);
  if (emPe <= 0 || valores.estaPego) return;
  // Em pé o focinho fica reto (é dali que sai o jato). Enchendo, empina e vai para trás; soprando, aponta e recua
  corpo.rotation.x += (0.22 - 0.35 * aviso * (1 - soprando) - 0.08 * soprando) * emPe;
  corpo.position.y += 0.1 * cheias; // a bola embaixo do queixo não entra no chão
  corpo.position.z += -0.1 * aviso - 0.05 * soprando;
  cabeca.rotation.y *= 1 - emPe;
  mandibula.rotation.x = 0.22 * soprando;
}
