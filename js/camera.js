// Câmera estilo "rolling log": fica atrás e acima do jogador, sempre no mesmo ângulo,
// e segue ele com suavidade. A curva do chão vem de curvatura.js.
import * as THREE from 'three';
import { definirCentroDaCurvatura } from './curvatura.js';

const DISTANCIA_ATRAS = 7;
const ALTURA_ACIMA = 7.5;
const ALTURA_DO_ALVO = 1.0; // a câmera mira um pouco acima dos pés
const MIRA_A_FRENTE = 1.5; // mira à frente do jogador, para ele ficar mais embaixo na tela e mostrar o caminho
const SUAVIDADE_DE_SEGUIR = 6; // maior = acompanha mais rápido

// Zoom: multiplica a distância da câmera. Menor = mais perto do jogador.
const ZOOM_MINIMO = 0.55; // o mais perto possível
const ZOOM_MAXIMO = 1.6; // o mais longe possível
const ZOOM_INICIAL = 1;
const SUAVIDADE_DO_ZOOM = 10; // maior = o zoom chega mais rápido no valor pedido

// Vetores criados uma vez só, para não gerar lixo de memória a cada quadro
const focoSuavizado = new THREE.Vector3(); // ponto que a câmera acompanha, com atraso suave
const pontoDeMira = new THREE.Vector3();

let zoomDesejado = ZOOM_INICIAL; // para onde o gesto de pinça quer levar o zoom
let zoomAtual = ZOOM_INICIAL; // valor usado agora; vai chegando no desejado aos poucos

export function criarCamera() {
  // Ângulo de visão mais aberto, porque a tela em retrato é estreita
  return new THREE.PerspectiveCamera(62, 1, 0.1, 60);
}

// Recebe quanto a pinça mudou desde o último movimento dos dedos.
// fator < 1: dedos se afastaram (aproxima). fator > 1: dedos se aproximaram (afasta).
export function multiplicarZoom(fator) {
  zoomDesejado = THREE.MathUtils.clamp(zoomDesejado * fator, ZOOM_MINIMO, ZOOM_MAXIMO);
}

// Coloca a câmera direto na posição certa, sem animação (usar ao começar)
export function posicionarCameraNoJogador(camera, posicaoDoJogador) {
  focoSuavizado.copy(posicaoDoJogador);
  zoomAtual = zoomDesejado;
  seguirJogador(camera, posicaoDoJogador, 0);
}

export function seguirJogador(camera, posicaoDoJogador, segundosDesdeUltimoQuadro) {
  // O foco e o zoom andam uma fração do caminho a cada quadro: movimento suave
  const fracaoDoSeguir = 1 - Math.exp(-SUAVIDADE_DE_SEGUIR * segundosDesdeUltimoQuadro);
  focoSuavizado.lerp(posicaoDoJogador, fracaoDoSeguir);

  const fracaoDoZoom = 1 - Math.exp(-SUAVIDADE_DO_ZOOM * segundosDesdeUltimoQuadro);
  zoomAtual += (zoomDesejado - zoomAtual) * fracaoDoZoom;

  // As distâncias crescem juntas com o zoom, então o ângulo da câmera quase não muda
  camera.position.set(
    focoSuavizado.x,
    focoSuavizado.y + ALTURA_ACIMA * zoomAtual,
    focoSuavizado.z + DISTANCIA_ATRAS * zoomAtual
  );
  pontoDeMira.set(
    focoSuavizado.x,
    focoSuavizado.y + ALTURA_DO_ALVO,
    focoSuavizado.z - MIRA_A_FRENTE * zoomAtual
  );
  camera.lookAt(pontoDeMira);

  // O "topo do tronco" fica onde está o jogador, para ele estar sempre na parte reta
  definirCentroDaCurvatura(focoSuavizado.z);
}

// Distância da câmera até o jogador com zoom 1
const DISTANCIA_DA_CAMERA_SEM_ZOOM = Math.hypot(DISTANCIA_ATRAS, ALTURA_ACIMA);

// A neblina é medida a partir da câmera. Ela anda junto com a câmera no zoom,
// para o mundo em volta do jogador ficar igualmente visível em qualquer zoom.
// Recebe as distâncias da neblina com zoom 1.
export function ajustarNeblinaAoZoom(neblina, inicioBase, fimBase) {
  const deslocamentoDaCamera = (zoomAtual - 1) * DISTANCIA_DA_CAMERA_SEM_ZOOM;
  neblina.near = inicioBase + deslocamentoDaCamera;
  neblina.far = fimBase + deslocamentoDaCamera;
}
