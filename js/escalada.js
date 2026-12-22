// Escalada (versão 1.0.7, pedido do dono: "o macaco escala qualquer superfície quando anda contra
// ela"; decisão: "Pedras e coqueiros"). Só o jogador escala.
// - Começa sozinha: andando contra uma pedra ou um coqueiro (o joystick apontando para ele),
//   o macaquinho agarra e sobe.
// - Agarrado: empurrar para o sólido sobe; para o lado, dá a volta nele; parado, fica pendurado;
//   puxar para longe solta (e ele cai, terreno.js).
// - Pedra: chegando no topo, ele sobe e fica EM PÉ em cima (o topo vira chão, terreno.js).
// - Coqueiro: sobe até a copa e, desde a versão 1.0.32 (pedido do dono: "conseguir subir no
//   coqueiro"), sobe EM CIMA dela e fica em pé lá (a copa vira chão, como o topo da pedra).
// - Versão 1.0.32 (pedido do dono): agarrado, SOLTAR O DEDO faz ele pular para longe da parede
//   (pularDaParede; a tela empurra o corpo para trás no ar).
// - Levar um golpe (empurrão) ou ficar atordoado solta na hora.
// Quem chama é a tela de missão (telaDeMissao.js), no lugar de moverJogador enquanto escala.
// Os sólidos vêm de terreno.js (obterSolidos), com x, z, raio, altura, raioDoTopo e ehCoqueiro.
import { obterSolidos, esquecerQueda, lancarNoAr, FOLGA_DO_CORPO } from './terreno.js';
import { animarPersonagem } from './animacaoDoPersonagem.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_PARA_AGARRAR = 0.3; // metros além da folga do corpo (0,15 até a versão 1.0.17)
const APONTANDO_PARA_O_SOLIDO = 0.4; // o joystick precisa apontar para o sólido (cosseno; 0,5 até a 1.0.17)
const PUXANDO_PARA_LONGE = -0.3; // abaixo disso, solta
const VELOCIDADE_DE_SUBIR = 4.5; // metros por segundo (era 2,6 até a versão 1.0.17: "subir é devagar")
const VELOCIDADE_EM_VOLTA = 2.2; // metros por segundo (de lado, em volta do sólido)
const ALTURA_MINIMA_PARA_AGARRAR = 0.35; // abaixo do topo disso já está "em cima"
const VELOCIDADE_AO_SOLTAR = 2; // metros por segundo para cima (um pulinho para trás)
const AFASTAMENTO_AO_SOLTAR = 0.25; // metros
const RITMO_DOS_BRACOS = 7; // ciclos da pose por metro subido (aprox.)
const VELOCIDADE_DO_PULO_DA_PAREDE = 5.5; // metros por segundo para cima ao soltar o dedo (versão 1.0.32)
const AFASTAMENTO_NO_PULO_DA_PAREDE = 0.3; // metros
// ========================================

export function criarEstadoDaEscalada() {
  // dedoEstavaNaTela: o joystick estava ativo agarrado (soltar o dedo depois disso pula da parede)
  return { solido: null, anguloEmVolta: 0, tempoDaPose: 0, estaSubindo: false, dedoEstavaNaTela: false };
}

export const estaEscalando = (escalada) => escalada.solido !== null;

// Raio do sólido na altura "altura" (a pedra afina para cima; o tronco do coqueiro, quase nada)
function medirRaioNaAltura(solido, altura) {
  const fracao = Math.min(1, Math.max(0, altura / solido.altura));
  const raioDeCima = solido.raioDoTopo ? solido.raioDoTopo * 1.1 : solido.raio * 0.8;
  return solido.raio + (raioDeCima - solido.raio) * fracao * fracao;
}

// Depois de andar: se o jogador está encostado num sólido e empurrando para ele, agarra.
// Devolve true se começou a escalar.
export function tentarComecarEscalada(escalada, jogador, controle) {
  if (escalada.solido || !controle.estaAtivo) return false;
  const intensidade = Math.hypot(controle.direcaoX, controle.direcaoY);
  if (intensidade < 0.3) return false;
  const posicao = jogador.modelo.position;
  for (const solido of obterSolidos()) {
    if (solido.soBloqueia || posicao.y >= solido.altura - ALTURA_MINIMA_PARA_AGARRAR) continue; // já está em cima
    const paraOSolidoX = solido.x - posicao.x;
    const paraOSolidoZ = solido.z - posicao.z;
    const distancia = Math.hypot(paraOSolidoX, paraOSolidoZ);
    if (distancia > medirRaioNaAltura(solido, posicao.y) + FOLGA_DO_CORPO + DISTANCIA_PARA_AGARRAR) continue;
    const apontando = (controle.direcaoX * paraOSolidoX + controle.direcaoY * paraOSolidoZ) / (intensidade * Math.max(distancia, 0.001));
    if (apontando < APONTANDO_PARA_O_SOLIDO) continue;
    escalada.solido = solido;
    escalada.anguloEmVolta = Math.atan2(-paraOSolidoX, -paraOSolidoZ); // de onde ele está, visto do sólido
    escalada.tempoDaPose = 0;
    escalada.dedoEstavaNaTela = true;
    esquecerQueda(posicao);
    return true;
  }
  return false;
}

// Solta do sólido: um pulinho para trás e cai com a gravidade
export function soltarEscalada(escalada, jogador) {
  if (!escalada.solido) return;
  const posicao = jogador.modelo.position;
  posicao.x += Math.sin(escalada.anguloEmVolta) * AFASTAMENTO_AO_SOLTAR;
  posicao.z += Math.cos(escalada.anguloEmVolta) * AFASTAMENTO_AO_SOLTAR;
  escalada.solido = null;
  escalada.estaSubindo = false;
  lancarNoAr(posicao, VELOCIDADE_AO_SOLTAR);
}

// Soltou o dedo agarrado (versão 1.0.32): pula para longe da parede, de costas para ela.
// Escreve em "direcao" para onde (x, z); a tela empurra o corpo nessa direção.
export function pularDaParede(escalada, jogador, direcao) {
  if (!escalada.solido) return false;
  const posicao = jogador.modelo.position;
  direcao.x = Math.sin(escalada.anguloEmVolta);
  direcao.z = Math.cos(escalada.anguloEmVolta);
  posicao.x += direcao.x * AFASTAMENTO_NO_PULO_DA_PAREDE;
  posicao.z += direcao.z * AFASTAMENTO_NO_PULO_DA_PAREDE;
  escalada.solido = null;
  escalada.estaSubindo = false;
  escalada.dedoEstavaNaTela = false;
  jogador.anguloDoCorpo = escalada.anguloEmVolta; // virado para onde pula
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  lancarNoAr(posicao, VELOCIDADE_DO_PULO_DA_PAREDE);
  return true;
}

// A cada quadro, agarrado: sobe, dá a volta ou solta, conforme o joystick. Põe o corpo grudado
// na superfície, virado para ela, e anima parado (a pose de escalar vem depois, posarEscalando).
export function atualizarEscalada(escalada, jogador, controle, segundos) {
  const solido = escalada.solido;
  if (!solido) return;
  if (controle.estaAtivo) escalada.dedoEstavaNaTela = true;
  const posicao = jogador.modelo.position;
  // Para onde o sólido fica, visto do jogador (o contrário do ângulo em volta)
  const paraOSolidoX = -Math.sin(escalada.anguloEmVolta);
  const paraOSolidoZ = -Math.cos(escalada.anguloEmVolta);
  const intensidade = Math.min(1, Math.hypot(controle.direcaoX, controle.direcaoY));
  const empurrando = controle.estaAtivo && intensidade > 0.15
    ? (controle.direcaoX * paraOSolidoX + controle.direcaoY * paraOSolidoZ) / Math.max(intensidade, 0.001)
    : 0;
  if (empurrando < PUXANDO_PARA_LONGE) {
    soltarEscalada(escalada, jogador);
    return;
  }
  // De lado: anda em volta (o lado direito do jogador, de frente para o sólido, é -paraOSolido girado)
  // Versão 1.0.18 (pedido do dono: "desliza pros lados quando sobe"): só anda em volta se o joystick
  // aponta MAIS para o lado do que para o sólido; subindo, o lado é ignorado.
  const ladoDoJoystick = controle.estaAtivo ? controle.direcaoX * -paraOSolidoZ + controle.direcaoY * paraOSolidoX : 0;
  const deLado = Math.abs(ladoDoJoystick) > Math.abs(empurrando) * intensidade ? ladoDoJoystick : 0;
  const raio = medirRaioNaAltura(solido, posicao.y) + FOLGA_DO_CORPO;
  escalada.anguloEmVolta += (deLado * VELOCIDADE_EM_VOLTA * segundos) / Math.max(raio, 0.3);
  const subida = deLado === 0 && empurrando > 0 ? intensidade * VELOCIDADE_DE_SUBIR * segundos : 0;
  escalada.estaSubindo = subida > 0 || Math.abs(deLado) > 0.3;
  escalada.tempoDaPose += (subida + Math.abs(deLado) * VELOCIDADE_EM_VOLTA * segundos) * RITMO_DOS_BRACOS;
  posicao.y += subida;

  const raioDeCima = solido.raioDoTopo || solido.raioDaCopa;
  if (raioDeCima && posicao.y >= solido.altura) {
    // Topo da pedra (ou a copa do coqueiro): sobe e fica em pé em cima (vira chão em terreno.js).
    // Na copa ele fica no meio, em cima do tronco
    const paraDentro = solido.raioDoTopo ? solido.raioDoTopo * 0.5 : 0;
    posicao.set(solido.x + Math.sin(escalada.anguloEmVolta) * paraDentro, solido.altura, solido.z + Math.cos(escalada.anguloEmVolta) * paraDentro);
    escalada.solido = null;
    escalada.estaSubindo = false;
    esquecerQueda(posicao);
  } else {
    if (solido.ehCoqueiro) posicao.y = Math.min(posicao.y, solido.altura); // a copa é o fim
    const raioAgora = medirRaioNaAltura(solido, posicao.y) + FOLGA_DO_CORPO;
    posicao.x = solido.x + Math.sin(escalada.anguloEmVolta) * raioAgora;
    posicao.z = solido.z + Math.cos(escalada.anguloEmVolta) * raioAgora;
    // De frente para o sólido
    jogador.anguloDoCorpo = escalada.anguloEmVolta + Math.PI;
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    esquecerQueda(posicao);
  }
  jogador.velocidadeDeGiro = 0;
  animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundos, 0, 0);
}

// Pose de escalar (por cima da animação): braços para cima, alternando, e pernas dobradas
// empurrando. Chamada depois de animarPersonagem e da pose no ar.
export function posarEscalando(escalada, partes) {
  if (!escalada.solido || !partes) return;
  const ciclo = Math.sin(escalada.tempoDaPose);
  partes.ombroDireito.rotation.set(-2.5 - 0.45 * ciclo, 0, -0.25);
  partes.ombroEsquerdo.rotation.set(-2.5 + 0.45 * ciclo, 0, 0.25);
  partes.cotoveloDireito.rotation.x = -0.35 - 0.35 * Math.max(0, ciclo);
  partes.cotoveloEsquerdo.rotation.x = -0.35 - 0.35 * Math.max(0, -ciclo);
  partes.pernaDireita.rotation.x = -0.75 + 0.45 * ciclo;
  partes.pernaEsquerda.rotation.x = -0.75 - 0.45 * ciclo;
  partes.joelhoDireito.rotation.x = 1.0 - 0.4 * ciclo;
  partes.joelhoEsquerdo.rotation.x = 1.0 + 0.4 * ciclo;
  partes.tronco.rotation.x = 0.15;
  partes.cabeca.rotation.x = -0.35; // olha para cima
}
