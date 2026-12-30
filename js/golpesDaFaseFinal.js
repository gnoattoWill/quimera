// O golpe novo da 3ª fase de cada chefe das ilhas (versão 1.0.57, pedido do dono: "faça os chefes
// terem 3 fases"). São a mistura dos golpes de cada um, com o tiro dele (projeteis.js), menos a Tamarutaca:
//
// Chefe      | Golpe                                                                 | Como se escapa
// Moreia     | VULCÕES DO COVIL: os buracos cospem brasas, um depois do outro        | longe do buraco que fumega
//
// O primeiro ataque da 3ª fase é sempre este; depois ele volta de vez em quando.
import { medirAteOJogador } from './chefes.js';
import { criarEstadoDoDesenho } from './desenhosDosChefes.js';

// ===== Valores para ajustar testando =====
const CHANCE_DO_GOLPE_FINAL = 0.4; // a cada ataque da 3ª fase (nunca duas vezes seguidas)
const VULCOES = { brasas: 5, velocidade: 2.3, curva: 0.4, longeDoJogador: 2.4 };
// ========================================

// Hora do golpe final? (perguntar uma vez a cada escolha de ataque)
export function ehHoraDoGolpeFinal(chefe) {
  if (chefe.fase < 3) return false;
  const vaiDar = !chefe.jaDeuOGolpeFinal || (!chefe.acabouDeDarOGolpeFinal && Math.random() < CHANCE_DO_GOLPE_FINAL);
  chefe.jaDeuOGolpeFinal = true;
  chefe.acabouDeDarOGolpeFinal = vaiDar;
  return vaiDar;
}

export const criarVulcoesDoCovil = (poses) => criarEstadoDoDesenho({
  nome: 'vulcoesDoCovil', aviso: 1.1, vezes: 7, intervalo: 0.82, descanso: 0.8,
  preparar(chefe) {
    chefe.dados.primeiro = Math.floor(Math.random() * chefe.contexto.buracos.length);
    chefe.dados.avisados = 0;
  },
  avisar(chefe, fracao) {
    const { buracos, efeitos } = chefe.contexto;
    if (chefe.dados.avisados >= buracos.length || fracao < chefe.dados.avisados / buracos.length) return;
    const buraco = buracos[(chefe.dados.primeiro + chefe.dados.avisados) % buracos.length];
    chefe.dados.avisados += 1;
    efeitos.poeira(buraco.x, 0.3, buraco.z, 1);
  },
  soltar(chefe, vez) {
    const { buracos, efeitos, projeteis, posicaoDoJogador } = chefe.contexto;
    // Com o jogador em cima, este buraco não cospe: vai o seguinte
    let buraco = chefe;
    for (let i = 0; i < buracos.length; i++) {
      const candidato = buracos[(chefe.dados.primeiro + vez + i) % buracos.length];
      if (Math.hypot(candidato.x - posicaoDoJogador.x, candidato.z - posicaoDoJogador.z) < VULCOES.longeDoJogador) continue;
      buraco = candidato;
      break;
    }
    projeteis.soltarRoda('brasa', buraco.x, buraco.z, VULCOES.brasas, VULCOES.velocidade, vez * 0.5, 0.5, vez % 2 ? VULCOES.curva : -VULCOES.curva);
    if (vez % 2) projeteis.soltarLeque('brasa', chefe.x, chefe.z, medirAteOJogador(chefe).angulo, 3, 1.15, 3);
    efeitos.poeira(buraco.x, 0.5, buraco.z, 1.4);
    efeitos.projeteis();
    efeitos.tremer(0.14);
  },
}, poses);
