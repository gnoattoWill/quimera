// O golpe novo da 3ª fase de cada chefe das ilhas (versão 1.0.57, pedido do dono: "faça os chefes
// terem 3 fases"). São a mistura dos golpes de cada um, com o tiro dele (projeteis.js):
//
// Chefe      | Golpe                                                                 | Como se escapa
// Tamarutaca | TEMPORAL DE SOCOS: 10 socos no ar, um de cada lado, e 2 rodas         | andando de lado, entre as nuvens
// Moreia     | VULCÕES DO COVIL: os buracos cospem brasas, um depois do outro        | longe do buraco que fumega
// Peixe-leão | JAULA DE ESPINHOS: fileiras que cruzam a ilha de lado e de comprido   | parado entre as fileiras, dando um passo
// Foca       | NEVASCA: vento de bolas de neve de um lado só, com cacos dela         | andando contra os vãos
// Tamboril   | CARROSSEL DE LUZES: rodas que giram para um lado e para o outro       | girando junto
// Crocodilo  | REDEMOINHO DE LAMA: 4 braços que giram e, no meio, voltam             | acompanhando o braço e voltando com ele
//
// O primeiro ataque da 3ª fase é sempre este; depois ele volta de vez em quando.
import { medirAteOJogador, virarChefePara, andarComChefe } from './chefes.js';
import { criarEstadoDoDesenho } from './desenhosDosChefes.js';
import { RAIO_DA_ILHA } from './ilhas.js';

// ===== Valores para ajustar testando =====
const CHANCE_DO_GOLPE_FINAL = 0.4; // a cada ataque da 3ª fase (nunca duas vezes seguidas)
const BEIRA = RAIO_DA_ILHA + 0.4; // metros
const TEMPORAL = { velocidade: 3, nuvens: 3, abertura: 1.25, andar: 0.9 };
const VULCOES = { brasas: 5, velocidade: 2.3, curva: 0.4, longeDoJogador: 2.4 };
const JAULA = { velocidade: 2.6, entreFileiras: 3.2 };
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

export const criarTemporalDeSocos = (poses) => criarEstadoDoDesenho({
  nome: 'temporalDeSocos', aviso: 0.9, vezes: 10, intervalo: 0.56, descanso: 0.5,
  aCadaQuadro(chefe, segundos) {
    const { angulo, distancia } = medirAteOJogador(chefe);
    virarChefePara(chefe, angulo, 2.4, segundos);
    if (distancia > 3) andarComChefe(chefe, Math.sin(chefe.angulo), Math.cos(chefe.angulo), TEMPORAL.andar * segundos);
  },
  soltar(chefe, vez) {
    const { projeteis, efeitos } = chefe.contexto;
    const lado = vez % 2 ? 1 : -1;
    const frenteX = Math.sin(chefe.angulo);
    const frenteZ = Math.cos(chefe.angulo);
    const luvaX = chefe.x + frenteX * 1.2 + frenteZ * lado * 0.6;
    const luvaZ = chefe.z + frenteZ * 1.2 - frenteX * lado * 0.6;
    projeteis.soltarLeque('poeira', luvaX, luvaZ, chefe.angulo + lado * 0.24, TEMPORAL.nuvens, TEMPORAL.abertura, TEMPORAL.velocidade);
    if (vez % 5 === 4) projeteis.soltarRoda('poeira', chefe.x, chefe.z, 7, 2.1, chefe.angulo + 0.28, 0.9);
    efeitos.soco();
    efeitos.poeira(luvaX, 0.7, luvaZ, 0.6);
    efeitos.tremer(vez % 5 === 4 ? 0.25 : 0.08);
  },
}, poses);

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

export const criarJaulaDeEspinhos = (poses) => criarEstadoDoDesenho({
  nome: 'jaulaDeEspinhos', aviso: 0.9, vezes: 6, intervalo: 1.35, descanso: 1.1,
  preparar(chefe) {
    chefe.dados.lado = sortearLado();
  },
  soltar(chefe, vez) {
    const { projeteis, efeitos, centroDaIlha } = chefe.contexto;
    const vemDeLado = vez % 2 === 0;
    // Cada volta da mesma direção vem pelos vãos da anterior
    const desvio = Math.floor(vez / 2) % 2 ? JAULA.entreFileiras / 2 : 0;
    const sentido = chefe.dados.lado * (vez % 4 < 2 ? 1 : -1);
    for (let faixa = desvio - 4 * JAULA.entreFileiras; faixa < BEIRA; faixa += JAULA.entreFileiras) {
      if (Math.abs(faixa) >= BEIRA) continue;
      const comeco = -sentido * (Math.sqrt(BEIRA * BEIRA - faixa * faixa) - 0.1);
      const x = centroDaIlha.x + (vemDeLado ? comeco : faixa);
      const z = centroDaIlha.z + (vemDeLado ? faixa : comeco);
      const angulo = vemDeLado ? sentido * (Math.PI / 2) : sentido > 0 ? 0 : Math.PI;
      projeteis.soltar('espinho', x, z, angulo, JAULA.velocidade);
    }
    efeitos.espinhos();
    efeitos.tremer(0.1);
  },
}, poses);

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
