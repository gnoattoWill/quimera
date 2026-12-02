// Câmera estilo "rolling log": fica atrás e acima do jogador, sempre no mesmo ângulo,
// e segue ele com suavidade. A curva do chão vem de curvatura.js.
import * as THREE from 'three';
import { definirCentroDaCurvatura } from './curvatura.js';

const DISTANCIA_ATRAS = 7;
const ALTURA_ACIMA = 7.5;
const ALTURA_DO_ALVO = 1.0; // a câmera mira um pouco acima dos pés
const MIRA_A_FRENTE = 1.5; // mira à frente do jogador, para ele ficar mais embaixo na tela e mostrar o caminho
const SUAVIDADE_DE_SEGUIR = 6; // maior = acompanha mais rápido

// Vetores criados uma vez só, para não gerar lixo de memória a cada quadro
const posicaoDesejada = new THREE.Vector3();
const pontoDeMira = new THREE.Vector3();

export function criarCamera() {
  // Ângulo de visão mais aberto, porque a tela em retrato é estreita
  return new THREE.PerspectiveCamera(62, 1, 0.1, 60);
}

// Coloca a câmera direto na posição certa, sem animação (usar ao começar)
export function posicionarCameraNoJogador(camera, posicaoDoJogador) {
  camera.position.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_ACIMA, posicaoDoJogador.z + DISTANCIA_ATRAS);
  seguirJogador(camera, posicaoDoJogador, 0);
}

export function seguirJogador(camera, posicaoDoJogador, segundosDesdeUltimoQuadro) {
  posicaoDesejada.set(
    posicaoDoJogador.x,
    posicaoDoJogador.y + ALTURA_ACIMA,
    posicaoDoJogador.z + DISTANCIA_ATRAS
  );
  const fracaoDoCaminho = 1 - Math.exp(-SUAVIDADE_DE_SEGUIR * segundosDesdeUltimoQuadro);
  camera.position.lerp(posicaoDesejada, fracaoDoCaminho);

  // Mira no ponto equivalente ao jogador, mantendo o ângulo da câmera fixo
  pontoDeMira.set(
    camera.position.x,
    camera.position.y - ALTURA_ACIMA + ALTURA_DO_ALVO,
    camera.position.z - DISTANCIA_ATRAS - MIRA_A_FRENTE
  );
  camera.lookAt(pontoDeMira);

  // O "topo do tronco" acompanha a câmera, para o jogador ficar sempre na parte reta
  definirCentroDaCurvatura(camera.position.z - DISTANCIA_ATRAS);
}
