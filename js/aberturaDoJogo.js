// Cutscene de abertura (versão 1.0.27, pedido do dono: "quando abre o jogo mostrar cutscene da
// macaquinha mandando um beijinho e a câmera passando por todas as ilhas até chegar no hub; se
// tocar na tela pula a cutscene"; GDD 3). Refeita na versão 1.3.0 (pedido do dono).
// Até o final verdadeiro:
// 1. Perto da macaquinha, na ilha dela: ela leva a mão à boca e manda um beijinho;
// 2. O beijo vira um coração grande, que voa por cima das ilhas (ilhasDaAbertura.js) atrás da câmera, soltando
//    coraçõezinhos;
// 3. Chega ao macaquinho, parado na frente de casa, estala na bochecha dele, e ele pula e começa a dançar.
// Depois do final, os dois já moram juntos: a câmera chega perto deles, e ela lhe dá um beijo na bochecha.
// A câmera termina exatamente no enquadramento da tela de início (a troca não dá pulo).
// Só toca uma vez, quando o jogo abre. A tela de missão chama: comecarAbertura, atualizarAbertura
// (a cada quadro, depois do cenário) e terminarAbertura (acabou ou o jogador tocou).
import * as THREE from 'three';
import { alcancarPonto } from './animacaoDoPersonagem.js';
import { definirExpressao } from './personagem.js';
import { criarCoracaoGrande } from './coracoes.js';
import { tocarBeijo, tocarEstrelaAparecendo, tocarMacaco } from './sons.js';
import { enquadrarLivre, medirEnquadramentoDoRosto } from './camera.js';

// ===== Valores para ajustar testando =====
const DURACAO_NA_MACAQUINHA = 1.7; // segundos perto dela
const DURACAO_DO_VOO = 3.4; // segundos da ilha dela até a casa
const DURACAO_DA_CHEGADA = 1.2; // depois de o beijo chegar: ele pula de alegria
const DURACAO_JUNTOS = 4.2; // a de depois do final
// O beijinho (segundos desde o começo)
const MOMENTO_DA_MAO_NA_BOCA = 0.38;
const MOMENTO_DO_BEIJO = 0.8; // a mão vai para a frente: estalinho, e o coração sai
const MOMENTO_DE_ABAIXAR = 1.4;
const MOMENTO_DO_BRACO_PARADO = 1.75;
// Pose do braço direito dela (radianos; o ombro negativo levanta o braço para a frente)
// Versão 1.0.44: com o braço curto, ela abaixa a cabeça e a mão vai até a boca (espaço do tronco)
const MAO_NA_BOCA = new THREE.Vector3(-0.045, 0.325, 0.36);
const CABECA_ABAIXADA = 0.3;
const OMBRO_MANDANDO_O_BEIJO = -1.55;
const COTOVELO_MANDANDO_O_BEIJO = -0.15;
// Câmera perto dela (em volta dos pés dela)
const CAMERA_PERTO = new THREE.Vector3(0, 1.2, 2.8);
const CAMERA_PERTO_NO_FIM = new THREE.Vector3(0, 1.1, 2.3); // chega um pouquinho mais perto
const ALVO_PERTO = new THREE.Vector3(0, 0.95, 0);
// No voo: altura e quanto a câmera olha à frente (para o norte) e para baixo
const ALTURA_DO_VOO = 15;
const OLHAR_A_FRENTE = 18;
// O coração, em volta da câmera: [fração do voo, x, y, z, tamanho]. Começa na mão dela e acaba na bochecha dele
const CORACAO_NO_VOO = [[0.12, 0, -0.5, -3.4, 1.6], [0.3, 0.4, -4.4, -7.5, 4.2], [0.68, -0.4, -4.2, -7.5, 4.2], [0.86, 0.5, -1.7, -3.2, 1.7]];
const BOCHECHA_DELE = new THREE.Vector3(0.2, 1.32, 0.36); // em volta dos pés dele
const BALANCO_DO_CORACAO = 0.55; // metros para cada lado, no alto
const ENTRE_CORACOEZINHOS = 0.2; // segundos: o rastro dele
// Depois do final
export const AO_LADO_DELE = -0.8; // metros: onde ela fica (mapaDaArena.js)
const MOMENTO_DO_BEIJO_NELE = 2.2;
const CAMERA_LONGE = new THREE.Vector3(2.6, 3.6, 8);
const CAMERA_NOS_DOIS = new THREE.Vector3(-0.4, 1.45, 2.7);
const ALVO_NOS_DOIS = new THREE.Vector3(-0.4, 1.1, 0);
// ========================================

const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);
const suavizarMais = (fracao) => fracao * fracao * fracao * (fracao * (fracao * 6 - 15) + 10);
const limitar = (valor) => Math.min(1, Math.max(0, valor));
const passar = (tempo, comeco, fim) => suavizar(limitar((tempo - comeco) / (fim - comeco)));
const FIM_DO_VOO = DURACAO_NA_MACAQUINHA + DURACAO_DO_VOO;

export function criarAbertura() {
  return {
    tempo: -1, // >= 0: passando
    estaoJuntos: false, // depois do final verdadeiro
    recebeuOBeijo: false, // daí em diante ele dança
    curvaDoVoo: null, // por onde a câmera passa (criada no começo, uma vez)
    lugarDele: new THREE.Vector3(),
    lugarDela: new THREE.Vector3(),
    cameraDoRosto: new THREE.Vector3(),
    alvoDoRosto: new THREE.Vector3(),
    posicaoDaCamera: new THREE.Vector3(),
    alvoDaCamera: new THREE.Vector3(),
    alvoDoVoo: new THREE.Vector3(),
    maoDela: new THREE.Vector3(),
    coracao: criarCoracaoGrande(), // o beijo voando
  };
}

export const estaNaAbertura = (abertura) => abertura.tempo >= 0;

// lugarDela: os pés da macaquinha (na ilha dela, ou ao lado dele); posicaoDoJogador: na frente de casa
export function comecarAbertura(abertura, cena, lugarDela, posicaoDoJogador, estaoJuntos) {
  abertura.tempo = 0;
  abertura.estaoJuntos = estaoJuntos;
  abertura.recebeuOBeijo = false;
  abertura.lugarDele.copy(posicaoDoJogador);
  abertura.lugarDela.copy(lugarDela);
  abertura.posicaoDaCamera.copy(lugarDela); // o mar é desenhado em volta dela (versão 1.0.34)
  abertura.coracao.visible = false;
  cena.add(abertura.coracao);
  medirEnquadramentoDoRosto(posicaoDoJogador, abertura.cameraDoRosto, abertura.alvoDoRosto);
  if (estaoJuntos) return;
  // O voo: sai de perto dela, sobe, passa por cima das ilhas para o sul e desce no rosto dele
  const inicio = lugarDela.clone().add(CAMERA_PERTO_NO_FIM);
  const fim = abertura.cameraDoRosto;
  const pontoNoCaminho = (fracao, altura) => new THREE.Vector3(
    inicio.x + (fim.x - inicio.x) * fracao, altura, inicio.z + (fim.z - inicio.z) * fracao
  );
  abertura.curvaDoVoo = new THREE.CatmullRomCurve3([
    inicio,
    pontoNoCaminho(0.08, ALTURA_DO_VOO * 0.45),
    pontoNoCaminho(0.27, ALTURA_DO_VOO),
    pontoNoCaminho(0.55, ALTURA_DO_VOO),
    pontoNoCaminho(0.86, ALTURA_DO_VOO * 0.72),
    new THREE.Vector3(fim.x, 6.4, fim.z + 1.2), // por cima da casa, e só então desce
    new THREE.Vector3(fim.x, 3, fim.z + 1.9),
    fim.clone(),
  ], false, 'centripetal');
}

// A cada quadro (depois do cenário, que já animou a macaquinha parada). Devolve true quando acaba.
export function atualizarAbertura(abertura, segundosDoQuadro, camera, macaquinha, jogador, coracoes) {
  const segundos = Math.max(0, segundosDoQuadro); // o 1º quadro do jogo pode vir com tempo negativo
  const tempoAntes = abertura.tempo;
  abertura.tempo += segundos;
  const { tempo } = abertura;
  const naHora = (instante) => tempoAntes < instante && tempo >= instante;
  if (abertura.estaoJuntos) {
    mostrarOsDois(abertura, naHora, macaquinha, jogador, coracoes);
    enquadrarLivre(camera, abertura.posicaoDaCamera, abertura.alvoDaCamera, segundos);
    return tempo >= DURACAO_JUNTOS;
  }
  animarBeijinho(tempo, macaquinha);
  if (naHora(MOMENTO_DO_BEIJO)) {
    tocarBeijo();
    macaquinha.juntas.encaixeDaMaoDireita.getWorldPosition(abertura.maoDela);
  }

  const progresso = limitar((tempo - DURACAO_NA_MACAQUINHA) / DURACAO_DO_VOO);
  if (tempo < DURACAO_NA_MACAQUINHA) {
    // Perto dela, chegando devagar
    abertura.posicaoDaCamera.copy(CAMERA_PERTO).lerp(CAMERA_PERTO_NO_FIM, suavizar(tempo / DURACAO_NA_MACAQUINHA)).add(abertura.lugarDela);
    abertura.alvoDaCamera.copy(ALVO_PERTO).add(abertura.lugarDela);
  } else {
    // O voo: a câmera segue a curva; olha para a frente e para baixo (as ilhas passando). No
    // começo ainda olha para ela, e no fim para o rosto dele.
    abertura.curvaDoVoo.getPointAt(suavizarMais(progresso), abertura.posicaoDaCamera);
    const camera3D = abertura.posicaoDaCamera;
    abertura.alvoDoVoo.set(camera3D.x, 0, camera3D.z - OLHAR_A_FRENTE);
    const saindoDela = suavizar(limitar(progresso / 0.3));
    const chegandoNele = suavizar(limitar((progresso - 0.6) / 0.25));
    abertura.alvoDaCamera.copy(ALVO_PERTO).add(abertura.lugarDela).lerp(abertura.alvoDoVoo, saindoDela).lerp(abertura.alvoDoRosto, chegandoNele);
  }
  enquadrarLivre(camera, abertura.posicaoDaCamera, abertura.alvoDaCamera, segundos);
  moverCoracao(abertura, progresso, tempoAntes, camera, coracoes);
  if (naHora(FIM_DO_VOO)) {
    const { x, y, z } = abertura.coracao.position;
    coracoes.soltar(x, y + 0.2, z - 1.1, 5); // atrás da cabeça: na frente dela, tapariam a tela
    receberOBeijo(abertura, jogador);
  }
  if (abertura.recebeuOBeijo) pularDeSusto(jogador, tempo - FIM_DO_VOO);
  return tempo >= FIM_DO_VOO + DURACAO_DA_CHEGADA;
}

function receberOBeijo(abertura, jogador) {
  abertura.recebeuOBeijo = true;
  tocarBeijo();
  tocarEstrelaAparecendo(3);
  tocarMacaco();
  definirExpressao(jogador.juntas.rosto, 'feliz');
}
// Um pulinho, somado à altura do chão
function pularDeSusto(jogador, desde) {
  jogador.modelo.position.y += Math.sin(limitar(desde / 0.45) * Math.PI) * 0.22;
}

// O beijo: da mão dela para o alto, na frente da câmera, e no fim para a bochecha dele
function moverCoracao(abertura, progresso, tempoAntes, camera, coracoes) {
  const { coracao, tempo, posicaoDaCamera } = abertura;
  coracao.visible = tempo >= MOMENTO_DO_BEIJO && tempo < FIM_DO_VOO;
  if (!coracao.visible) return;
  let i = 0;
  while (i < CORACAO_NO_VOO.length && progresso >= CORACAO_NO_VOO[i][0]) i++;
  const lerLugar = (qual, saida) => { // no mundo; devolve o tamanho
    if (qual < 0) {
      // Saindo da mão, sobe na frente dela até a câmera ir embora
      const saindo = passar(tempo, MOMENTO_DO_BEIJO, DURACAO_NA_MACAQUINHA);
      saida.copy(abertura.maoDela);
      saida.y += 0.35 * saindo;
      saida.z += 0.5 * saindo;
      return 0.35 + 0.65 * saindo;
    }
    if (qual >= CORACAO_NO_VOO.length) {
      saida.copy(BOCHECHA_DELE).add(abertura.lugarDele);
      return 0.7;
    }
    const [, x, y, z, tamanho] = CORACAO_NO_VOO[qual];
    saida.set(posicaoDaCamera.x + x, posicaoDaCamera.y + y, posicaoDaCamera.z + z);
    return tamanho;
  };
  const de = CORACAO_NO_VOO[i - 1]?.[0] ?? 0;
  const ate = CORACAO_NO_VOO[i]?.[0] ?? 1;
  const fracao = suavizar(limitar((progresso - de) / (ate - de)));
  const tamanhoDe = lerLugar(i - 1, coracao.position);
  const tamanhoAte = lerLugar(i, lugarSeguinte);
  coracao.position.lerp(lugarSeguinte, fracao);
  coracao.position.x += Math.sin(tempo * 3.2) * BALANCO_DO_CORACAO * passar(progresso, 0.1, 0.3) * (1 - passar(progresso, 0.75, 0.95));
  const batida = 1 + 0.12 * Math.max(0, Math.sin(tempo * 11));
  coracao.scale.setScalar((tamanhoDe + (tamanhoAte - tamanhoDe) * fracao) * batida);
  coracao.quaternion.copy(camera.quaternion);
  if (progresso > 0.05 && Math.floor(tempo / ENTRE_CORACOEZINHOS) !== Math.floor(tempoAntes / ENTRE_CORACOEZINHOS)) coracoes.soltar(coracao.position.x, coracao.position.y, coracao.position.z - 0.3, 1);
}
const lugarSeguinte = new THREE.Vector3(); // reaproveitado

// Depois do final: a câmera chega, ela se inclina e dá um beijo na bochecha dele, e ele pula de alegria
function mostrarOsDois(abertura, naHora, macaquinha, jogador, coracoes) {
  const { tempo, lugarDele, lugarDela } = abertura;
  const { modelo, juntas } = macaquinha;
  const perto = passar(tempo, MOMENTO_DO_BEIJO_NELE - 0.6, MOMENTO_DO_BEIJO_NELE) * (1 - passar(tempo, MOMENTO_DO_BEIJO_NELE + 0.35, MOMENTO_DO_BEIJO_NELE + 0.8));
  modelo.position.x = lugarDela.x + 0.28 * perto;
  modelo.rotation.y = 0.35 + 0.95 * perto;
  juntas.tronco.rotation.x += 0.12 * perto;
  juntas.cabeca.rotation.x -= 0.06 * perto;
  definirExpressao(juntas.rosto, perto > 0.6 ? 'olhosFechados' : 'feliz');
  if (naHora(MOMENTO_DO_BEIJO_NELE)) {
    coracoes.soltar(lugarDele.x - 0.2, lugarDele.y + 1.5, lugarDele.z - 0.7, 5);
    receberOBeijo(abertura, jogador);
  }
  if (abertura.recebeuOBeijo) pularDeSusto(jogador, tempo - MOMENTO_DO_BEIJO_NELE);
  const chegando = passar(tempo, 0, MOMENTO_DO_BEIJO_NELE - 0.5);
  const noRosto = passar(tempo, MOMENTO_DO_BEIJO_NELE + 0.7, DURACAO_JUNTOS);
  abertura.posicaoDaCamera.copy(CAMERA_LONGE).lerp(CAMERA_NOS_DOIS, chegando).add(lugarDele).lerp(abertura.cameraDoRosto, noRosto);
  abertura.alvoDaCamera.copy(ALVO_NOS_DOIS).add(lugarDele).lerp(abertura.alvoDoRosto, noRosto);
}

// Acabou ou foi pulada: ela e o coração voltam ao normal
export function terminarAbertura(abertura, macaquinha, jogador, coracoes) {
  if (abertura.estaoJuntos) macaquinha.modelo.position.x = abertura.lugarDela.x;
  abertura.tempo = -1;
  abertura.coracao.visible = false;
  definirExpressao(macaquinha.juntas.rosto, abertura.estaoJuntos ? 'feliz' : 'normal');
  definirExpressao(jogador.juntas.rosto, 'normal');
  coracoes.esconderTudo();
}

// O braço direito dela: mão na boca, depois para a frente (o beijo sai), depois desce
function animarBeijinho(tempo, macaquinha) {
  const juntas = macaquinha.juntas;
  if (tempo >= MOMENTO_DO_BRACO_PARADO + 0.5) return; // daqui em diante: parada (a animação normal)
  const levantando = passar(tempo, 0, MOMENTO_DA_MAO_NA_BOCA);
  const mandando = passar(tempo, MOMENTO_DO_BEIJO - 0.15, MOMENTO_DO_BEIJO + 0.1);
  const peso = mandando * (1 - passar(tempo, MOMENTO_DE_ABAIXAR, MOMENTO_DO_BRACO_PARADO));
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
}
