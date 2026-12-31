// Mira automática (GDD 9.4). Versão 1.3.2, pedido do dono: "faça a trava automática funcionar melhor".
// Um lugar só escolhe em quem o personagem mira; o corpo, o tapa, os golpes, o mergulho, o bicho jogado e a câmera
// seguem esse alvo (combate.alvoDaMira). Antes o tapa e os golpes escolhiam cada um o seu.
// - Andando, ela pega quem está bem perto; ao tocar para golpear, alcança mais longe.
// - Ganha quem está mais perto e mais na direção do joystick (parado: na frente do corpo). Apontar para outro troca.
// - De mãos vazias, o tonto (dá para capturar) vem antes, e o chefe fica por último. Com um bicho na mão, o tonto é
//   que fica por último.
// - Fugindo (o joystick para longe dele), ela solta: o corpo vira para onde ele corre.
// - No meio de um golpe, o alvo não troca.
import { estaNaAlturaDoGolpe, JANELA_DO_COMBO } from './combate.js';
import { obterAlturaDoChao, estaNoAr } from './terreno.js';
import { medirDesvioDaFrente } from './mobPego.js';

// ===== Valores para ajustar testando =====
// Metros até a borda do alvo
const ALCANCE_ANDANDO = 3.2; // daqui para dentro ele mira sozinho
const ALCANCE_GOLPEANDO = 4.2; // com um toque, no meio de um golpe ou do combo
const ALCANCE_PARA_SOLTAR = 5.4; // já mirando, só solta passando disso
const DISTANCIA_PARA_FUGIR = 1.4; // mais perto que isto, andar de costas não solta
const ANGULO_DE_FUGA = 2.1; // radianos (~120°) entre o joystick e o alvo
// O quanto cada coisa vale na escolha, em metros
const PESO_DO_JOYSTICK = 1.5; // por radiano fora de para onde ele aponta
const PESO_DA_FRENTE = 0.6; // idem da frente do corpo, com o joystick parado
const VANTAGEM_DE_QUEM_JA_ESTA = 0.7; // para não ficar trocando entre dois à mesma distância
const VANTAGEM_DO_TONTO = 2; // de mãos vazias
const DESVANTAGEM_DO_TONTO = 3; // com um bicho na mão
const DESVANTAGEM_DO_CHEFE = 2; // de mãos vazias
// ========================================


const medirFolga = (alvo, posicao) => Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) - (alvo.raio || 0);
const daParaAcertar = (alvo) => alvo.podeSerAcertado !== false && !alvo.capturado && alvo.modelo?.visible !== false;

function estaFugindo({ anguloDoJoystick }, posicao, alvo) {
  return anguloDoJoystick !== null && medirFolga(alvo, posicao) > DISTANCIA_PARA_FUGIR
    && medirDesvioDaFrente(anguloDoJoystick, posicao, alvo) > ANGULO_DE_FUGA;
}

// Menor = melhor
function darNota(combate, jogador, alvo) {
  const posicao = jogador.modelo.position;
  const { anguloDoJoystick } = combate;
  let nota = medirFolga(alvo, posicao) + (anguloDoJoystick === null
    ? PESO_DA_FRENTE * medirDesvioDaFrente(jogador.anguloDoCorpo, posicao, alvo)
    : PESO_DO_JOYSTICK * medirDesvioDaFrente(anguloDoJoystick, posicao, alvo));
  if (alvo === combate.alvoDaMira) nota -= VANTAGEM_DE_QUEM_JA_ESTA;
  if (alvo.estaNocauteado) nota += combate.mobPego ? DESVANTAGEM_DO_TONTO : -VANTAGEM_DO_TONTO;
  if (alvo.ehChefe && !combate.mobPego) nota += DESVANTAGEM_DO_CHEFE;
  return nota;
}

function escolherAlvo(combate, jogador, inimigos, alcance, podeFugir) {
  const posicao = jogador.modelo.position;
  const alturaDoChao = obterAlturaDoChao(posicao.x, posicao.z, posicao.y); // pulando, ele escolhe onde vai cair
  let melhor = null;
  let menorNota = Infinity;
  for (const alvo of inimigos) {
    if (!daParaAcertar(alvo)) continue;
    const ehOAtual = alvo === combate.alvoDaMira;
    if (medirFolga(alvo, posicao) > (ehOAtual ? ALCANCE_PARA_SOLTAR : alcance)) continue;
    // O alvo que pula (ou o jogador no ar) não solta a mira
    if (!ehOAtual && !estaNaAlturaDoGolpe(alvo, alturaDoChao)) continue;
    if (podeFugir && estaFugindo(combate, posicao, alvo)) continue;
    const nota = darNota(combate, jogador, alvo);
    if (nota >= menorNota) continue;
    menorNota = nota;
    melhor = alvo;
  }
  combate.alvoDaMira = melhor;
  return melhor;
}

// Um golpe que ainda não acertou, com o alvo ainda valendo: não troca
function prendeOAlvo({ alvoDaMira: alvo, golpe, tapa }, jogador) {
  const estaNoMeio = (golpe && !golpe.jaAcertou) || (tapa && !tapa.jaGolpeou);
  return Boolean(alvo && estaNoMeio && daParaAcertar(alvo) && medirFolga(alvo, jogador.modelo.position) <= ALCANCE_PARA_SOLTAR);
}

// A cada quadro, antes de mover o jogador
export function atualizarMiraAutomatica(combate, jogador, inimigos) {
  if (prendeOAlvo(combate, jogador)) return;
  const estaGolpeando = estaNoAr(jogador.modelo.position) || combate.golpe || (combate.tapa && !combate.tapa.ehPeito) || combate.tempoDesdeOGolpe < JANELA_DO_COMBO;
  escolherAlvo(combate, jogador, inimigos, estaGolpeando ? ALCANCE_GOLPEANDO : ALCANCE_ANDANDO, !estaGolpeando);
}

// No toque: procura mais longe, e vale também para quem ele estava fugindo. Devolve o alvo (ou null)
export function mirarParaGolpear(combate, jogador, inimigos, alcance = ALCANCE_GOLPEANDO) {
  return prendeOAlvo(combate, jogador) ? combate.alvoDaMira : escolherAlvo(combate, jogador, inimigos, alcance, false);
}
