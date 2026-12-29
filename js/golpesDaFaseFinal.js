// O golpe novo da 3ª fase de cada chefe das ilhas (versão 1.0.57, pedido do dono: "faça os chefes
// terem 3 fases"). São a mistura dos golpes de cada um, com o tiro dele (projeteis.js), menos a Tamarutaca:
//
// Chefe      | Golpe                                                                 | Como se escapa
// Foca       | NEVASCA: vento de bolas de neve de um lado só, com cacos dela         | andando contra os vãos
// Tamboril   | CARROSSEL DE LUZES: rodas que giram para um lado e para o outro       | girando junto
// Crocodilo  | REDEMOINHO DE LAMA: 4 braços que giram e, no meio, voltam             | acompanhando o braço e voltando com ele
//
// O primeiro ataque da 3ª fase é sempre este; depois ele volta de vez em quando.
import { medirAteOJogador, virarChefePara } from './chefes.js';
import { criarEstadoDoDesenho } from './desenhosDosChefes.js';
import { RAIO_DA_ILHA } from './ilhas.js';

// ===== Valores para ajustar testando =====
const CHANCE_DO_GOLPE_FINAL = 0.4; // a cada ataque da 3ª fase (nunca duas vezes seguidas)
const BEIRA = RAIO_DA_ILHA + 0.4; // metros
const NEVASCA = { velocidade: 3.3, curva: 0.1, porVez: 2 };
const CARROSSEL = { luzes: 7, velocidade: 2.4, curva: 0.6 };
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

export const criarNevasca = (poses) => criarEstadoDoDesenho({
  nome: 'nevasca', aviso: 1, vezes: 16, intervalo: 0.38, descanso: 1,
  preparar(chefe) {
    chefe.dados.vento = Math.random() * Math.PI * 2;
    chefe.dados.faixa = Math.random();
  },
  aCadaQuadro(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, 1.5, segundos);
  },
  soltar(chefe, vez) {
    const { projeteis, efeitos, centroDaIlha } = chefe.contexto;
    const { dados } = chefe;
    const ventoX = Math.sin(dados.vento);
    const ventoZ = Math.cos(dados.vento);
    for (let i = 0; i < NEVASCA.porVez; i++) {
      // Passo da razão áurea: as faixas se espalham sem repetir nem juntar
      dados.faixa = (dados.faixa + 0.618) % 1;
      const deLado = (dados.faixa * 2 - 1) * BEIRA * 0.92;
      const paraTras = Math.sqrt(BEIRA * BEIRA - deLado * deLado) - 0.1;
      projeteis.soltar('neve', centroDaIlha.x - ventoX * paraTras + ventoZ * deLado, centroDaIlha.z - ventoZ * paraTras - ventoX * deLado, dados.vento, NEVASCA.velocidade, vez % 2 ? NEVASCA.curva : -NEVASCA.curva);
    }
    if (vez % 6 === 5) {
      projeteis.soltarRoda('caco', chefe.x, chefe.z, 6, 2.3, vez * 0.4, 0.9);
      efeitos.espinhos();
      efeitos.tremer(0.1);
    } else if (vez % 3 === 0) efeitos.projeteis();
  },
}, poses);

export const criarCarrosselDeLuzes = (poses) => criarEstadoDoDesenho({
  nome: 'carrosselDeLuzes', aviso: 0.9, vezes: 6, intervalo: 0.9, descanso: 0.9,
  soltar(chefe, vez) {
    const { projeteis, efeitos } = chefe.contexto;
    const curva = CARROSSEL.curva * (vez % 2 ? 1 : -1);
    projeteis.soltarRoda('luzinha', chefe.x, chefe.z, CARROSSEL.luzes, CARROSSEL.velocidade, chefe.angulo + vez * 0.35, 0.8, curva);
    efeitos.projeteis();
    efeitos.tremer(0.08);
  },
}, poses);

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
