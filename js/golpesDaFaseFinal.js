// O golpe da 3ª fase do Crocodilo-marinho (versão 1.0.57, pedido do dono: "faça os chefes terem 3 fases"). Os dos outros
// chefes saíram com os golpes novos (versões 1.2.12 e 1.2.13).
// REDEMOINHO DE LAMA: braços de bolas de lama que giram e, no meio, voltam. Escapa-se acompanhando o braço.
// O primeiro ataque da 3ª fase é sempre este; depois ele volta de vez em quando.
import { criarEstadoDoDesenho } from './desenhosDosChefes.js';

// ===== Valores para ajustar testando =====
const CHANCE_DO_GOLPE_FINAL = 0.4; // a cada ataque da 3ª fase (nunca duas vezes seguidas)
const REDEMOINHO = { bracos: 3, velocidade: 2.5, giro: 0.34, vezes: 13 };
// ========================================

// Hora do golpe final? (perguntar uma vez a cada escolha de ataque)
export function ehHoraDoGolpeFinal(chefe) {
  if (chefe.fase < 3) return false;
  const vaiDar = !chefe.jaDeuOGolpeFinal || (!chefe.acabouDeDarOGolpeFinal && Math.random() < CHANCE_DO_GOLPE_FINAL);
  chefe.jaDeuOGolpeFinal = true;
  chefe.acabouDeDarOGolpeFinal = vaiDar;
  return vaiDar;
}
const sortearLado = () => (Math.random() < 0.5 ? -1 : 1);

export const criarRedemoinhoDeLama = (poses) => criarEstadoDoDesenho({
  nome: 'redemoinhoDeLama', aviso: 0.9, vezes: REDEMOINHO.vezes, intervalo: 0.36, descanso: 0.7,
  preparar(chefe) {
    Object.assign(chefe.dados, { lado: sortearLado(), giro: chefe.angulo + Math.PI / 4 });
  },
  aCadaQuadro(chefe, segundos) {
    const jaVoltou = chefe.dados.batidas > REDEMOINHO.vezes / 2;
    chefe.angulo += chefe.dados.lado * (jaVoltou ? -1 : 1) * 5.5 * segundos;
  },
  soltar(chefe, vez) {
    const { projeteis, efeitos } = chefe.contexto;
    const { dados } = chefe;
    if (vez > 0) dados.giro += dados.lado * (vez > REDEMOINHO.vezes / 2 ? -1 : 1) * REDEMOINHO.giro;
    projeteis.soltarRoda('lama', chefe.x, chefe.z, REDEMOINHO.bracos, REDEMOINHO.velocidade, dados.giro, 0.9);
    if (vez % 4 === 0) {
      efeitos.projeteis();
      efeitos.respingo();
      efeitos.tremer(0.08);
    }
  },
}, poses);
