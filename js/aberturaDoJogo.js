// Cutscene de abertura (versão 1.0.27, pedido do dono: "quando abre o jogo mostrar cutscene da
// macaquinha mandando um beijinho e a câmera passando por todas as ilhas até chegar no hub; se
// tocar na tela pula a cutscene"; GDD 3).
// 1. Perto da macaquinha, na ilha final: ela leva a mão à boca e manda um beijinho (estalinho e
//    corações voando para a câmera).
// 2. A câmera recua para o sul, sobe e passa por cima da fila de ilhas (4, 3, 2, 1; elas estão
//    todas em cima só na cena, ilhasDaAbertura.js) e desce até o macaquinho dançando no hub,
//    exatamente no enquadramento da tela de início (a troca não dá pulo).
// Só toca uma vez, quando o jogo abre. A tela de missão chama: comecarAbertura, atualizarAbertura
// (a cada quadro, depois do cenário) e terminarAbertura (acabou ou o jogador tocou).
import * as THREE from 'three';
import { alcancarPonto } from './animacaoDoPersonagem.js';
import { definirExpressao } from './personagem.js';
import { tocarBeijo } from './sons.js';
import { enquadrarLivre, medirEnquadramentoDoRosto } from './camera.js';

// ===== Valores para ajustar testando =====
// Versão 1.0.29 (pedido do dono: "um pouco mais rápida"): 10,4 s → 7,6 s
// Versão 1.0.32 (pedido do dono: "aumente a velocidade"): 7,6 s → 5,1 s (tudo cerca de 1/3 mais rápido)
const DURACAO_NA_MACAQUINHA = 1.8; // segundos perto dela (era 2,6)
const DURACAO_DO_VOO = 3.3; // segundos da ilha final até o hub (era 5)
// O beijinho (segundos desde o começo)
const MOMENTO_DA_MAO_NA_BOCA = 0.38;
const MOMENTO_DO_BEIJO = 0.8; // a mão vai para a frente: estalinho e corações
const MOMENTO_DE_ABAIXAR = 1.1;
const MOMENTO_DO_BRACO_PARADO = 1.45;
// Pose do braço direito dela (radianos; o ombro negativo levanta o braço para a frente)
// Versão 1.0.44: com o braço curto, ela abaixa a cabeça e a mão vai até a boca (espaço do tronco)
const MAO_NA_BOCA = new THREE.Vector3(-0.045, 0.325, 0.36);
const CABECA_ABAIXADA = 0.3;
const OMBRO_MANDANDO_O_BEIJO = -1.55;
const COTOVELO_MANDANDO_O_BEIJO = -0.15;
const VELOCIDADE_DOS_CORACOES_PARA_A_CAMERA = 1.1; // metros por segundo
// Câmera perto dela (em volta dos pés dela)
const CAMERA_PERTO = new THREE.Vector3(0, 1.2, 2.8);
const CAMERA_PERTO_NO_FIM = new THREE.Vector3(0, 1.1, 2.3); // chega um pouquinho mais perto
const ALVO_PERTO = new THREE.Vector3(0, 0.95, 0);
// No voo: altura e quanto a câmera olha à frente (para o norte) e para baixo
const ALTURA_DO_VOO = 17;
const OLHAR_A_FRENTE = 20;
// ========================================
export const DURACAO_DA_ABERTURA = DURACAO_NA_MACAQUINHA + DURACAO_DO_VOO;

const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);
const suavizarMais = (fracao) => fracao * fracao * fracao * (fracao * (fracao * 6 - 15) + 10);
const limitar = (valor) => Math.min(1, Math.max(0, valor));

export function criarAbertura() {
  return {
    tempo: -1, // >= 0: passando
    jaBeijou: false,
    curvaDoVoo: null, // por onde a câmera passa (criada no começo, uma vez)
    lugarDela: new THREE.Vector3(),
    cameraDoRosto: new THREE.Vector3(),
    alvoDoRosto: new THREE.Vector3(),
    posicaoDaCamera: new THREE.Vector3(),
    alvoDaCamera: new THREE.Vector3(),
    alvoDoVoo: new THREE.Vector3(),
    maoDela: new THREE.Vector3(),
  };
}

export const estaNaAbertura = (abertura) => abertura.tempo >= 0;

// lugarDela: os pés da macaquinha (na ilha final da abertura); posicaoDoJogador: no hub
export function comecarAbertura(abertura, lugarDela, posicaoDoJogador) {
  abertura.tempo = 0;
  abertura.jaBeijou = false;
  abertura.lugarDela.copy(lugarDela);
  abertura.posicaoDaCamera.copy(lugarDela); // o mar é desenhado em volta dela (versão 1.0.34)
  medirEnquadramentoDoRosto(posicaoDoJogador, abertura.cameraDoRosto, abertura.alvoDoRosto);
  // O voo: sai de perto dela, sobe, passa por cima das ilhas para o sul e desce no rosto dele
  const inicio = lugarDela.clone().add(CAMERA_PERTO_NO_FIM);
  const fim = abertura.cameraDoRosto;
  const distancia = fim.z - inicio.z;
  const pontoNoCaminho = (fracao, altura) => new THREE.Vector3(
    inicio.x + (fim.x - inicio.x) * fracao, altura, inicio.z + distancia * fracao
  );
  abertura.curvaDoVoo = new THREE.CatmullRomCurve3([
    inicio,
    pontoNoCaminho(0.06, ALTURA_DO_VOO * 0.45),
    pontoNoCaminho(0.25, ALTURA_DO_VOO),
    pontoNoCaminho(0.55, ALTURA_DO_VOO),
    pontoNoCaminho(0.85, ALTURA_DO_VOO * 0.6),
    pontoNoCaminho(0.95, fim.y + 1.2),
    fim.clone(),
  ], false, 'centripetal');
}

// A cada quadro (depois do cenário, que já animou a macaquinha parada). Devolve true quando acaba.
export function atualizarAbertura(abertura, segundosDoQuadro, camera, macaquinha, coracoes) {
  const segundos = Math.max(0, segundosDoQuadro); // o 1º quadro do jogo pode vir com tempo negativo
  const tempoAntes = abertura.tempo;
  abertura.tempo += segundos;
  const tempo = abertura.tempo;
  animarBeijinho(abertura, tempoAntes, tempo, macaquinha, coracoes);

  if (tempo < DURACAO_NA_MACAQUINHA) {
    // Perto dela, chegando devagar
    const aproximacao = suavizar(limitar(tempo / DURACAO_NA_MACAQUINHA));
    abertura.posicaoDaCamera.copy(CAMERA_PERTO).lerp(CAMERA_PERTO_NO_FIM, aproximacao).add(abertura.lugarDela);
    abertura.alvoDaCamera.copy(ALVO_PERTO).add(abertura.lugarDela);
  } else {
    // O voo: a câmera segue a curva; olha para a frente e para baixo (as ilhas passando). No
    // começo ainda olha para ela, e no fim para o rosto dele.
    const progresso = limitar((tempo - DURACAO_NA_MACAQUINHA) / DURACAO_DO_VOO);
    abertura.curvaDoVoo.getPointAt(suavizarMais(progresso), abertura.posicaoDaCamera);
    const camera3D = abertura.posicaoDaCamera;
    abertura.alvoDoVoo.set(camera3D.x, 0, camera3D.z - OLHAR_A_FRENTE);
    const saindoDela = suavizar(limitar(progresso / 0.12));
    const chegandoNele = suavizar(limitar((progresso - 0.8) / 0.2));
    abertura.alvoDaCamera.copy(ALVO_PERTO).add(abertura.lugarDela).lerp(abertura.alvoDoVoo, saindoDela).lerp(abertura.alvoDoRosto, chegandoNele);
  }
  enquadrarLivre(camera, abertura.posicaoDaCamera, abertura.alvoDaCamera, segundos);
  return tempo >= DURACAO_DA_ABERTURA;
}

// Acabou ou foi pulada: tira a pose do beijinho e os corações
export function terminarAbertura(abertura, macaquinha, coracoes) {
  abertura.tempo = -1;
  definirExpressao(macaquinha.juntas.rosto, 'normal');
  coracoes.esconderTudo();
}

// O braço direito dela: mão na boca, depois para a frente (o beijo sai), depois desce
function animarBeijinho(abertura, tempoAntes, tempo, macaquinha, coracoes) {
  const juntas = macaquinha.juntas;
  if (tempo >= MOMENTO_DO_BRACO_PARADO + 0.5) return; // daqui em diante: parada (a animação normal)
  const levantando = suavizar(limitar(tempo / MOMENTO_DA_MAO_NA_BOCA));
  const mandando = suavizar(limitar((tempo - MOMENTO_DO_BEIJO + 0.15) / 0.25));
  const abaixando = suavizar(limitar((tempo - MOMENTO_DE_ABAIXAR) / (MOMENTO_DO_BRACO_PARADO - MOMENTO_DE_ABAIXAR)));
  const peso = mandando * (1 - abaixando);
  alcancarPonto(juntas, 'direita', MAO_NA_BOCA, levantando * (1 - mandando));
  juntas.cabeca.rotation.x += CABECA_ABAIXADA * levantando * (1 - mandando);
  // O braço vem reto para a frente do corpo
  const { ombroDireito, cotoveloDireito } = juntas;
  ombroDireito.rotation.x += (OMBRO_MANDANDO_O_BEIJO - ombroDireito.rotation.x) * peso;
  ombroDireito.rotation.y *= 1 - peso;
  ombroDireito.rotation.z *= 1 - peso;
  cotoveloDireito.rotation.x += (COTOVELO_MANDANDO_O_BEIJO - cotoveloDireito.rotation.x) * peso;
  // Rosto: olhos fechados com a mão na boca, feliz depois do beijo
  if (tempo < MOMENTO_DA_MAO_NA_BOCA * 0.6) definirExpressao(juntas.rosto, 'normal');
  else if (tempo < MOMENTO_DO_BEIJO) definirExpressao(juntas.rosto, 'olhosFechados');
  else definirExpressao(juntas.rosto, 'feliz');
  if (!abertura.jaBeijou && tempoAntes < MOMENTO_DO_BEIJO && tempo >= MOMENTO_DO_BEIJO) {
    abertura.jaBeijou = true;
    tocarBeijo();
    juntas.encaixeDaMaoDireita.getWorldPosition(abertura.maoDela);
    coracoes.soltar(abertura.maoDela.x, abertura.maoDela.y, abertura.maoDela.z, 3, VELOCIDADE_DOS_CORACOES_PARA_A_CAMERA);
  }
}
