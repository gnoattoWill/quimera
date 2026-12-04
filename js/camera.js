// Câmera do laboratório (HUB). É uma câmera só para tudo: escolher o tanque, criar o
// personagem, a cena do despertar e o jogo. Cada parte pede um "enquadramento" (onde a
// câmera quer estar e para onde quer olhar) e a câmera desliza até lá sem pular.
// Assim, trocar de tela parece um movimento contínuo dentro do mesmo lugar.
//
// No jogo, o enquadramento é o "rolling log": atrás e acima do jogador, sempre no mesmo
// ângulo. A curva do chão vem de curvatura.js.
import * as THREE from 'three';
import { definirCentroDaCurvatura } from './curvatura.js';

// ----- Enquadramento de jogo -----
const DISTANCIA_ATRAS = 7;
const ALTURA_ACIMA = 7.5;
const ALTURA_DO_ALVO = 1.0; // a câmera mira um pouco acima dos pés
const MIRA_A_FRENTE = 1.5; // mira à frente do jogador, para ele ficar mais embaixo na tela e mostrar o caminho

// ----- Enquadramento de cena (despertar): mais baixa e de frente, para ver o rosto -----
const DISTANCIA_ATRAS_NA_CENA = 6;
const ALTURA_ACIMA_NA_CENA = 2.6;
const ALTURA_DO_ALVO_NA_CENA = 1.4;

// ----- Enquadramentos de um tanque do laboratório -----
const ENQUADRAMENTOS_DO_TANQUE = {
  // Escolha do save: tanque inteiro no meio, vizinhos aparecendo nas bordas
  escolha: { distancia: 6.6, altura: 2.0, alturaDoAlvo: 0.95, deslocamentoNaTela: 0 },
  // Criação: tanque mais perto e na metade esquerda da tela (a direita é das categorias)
  criacao: { distancia: 5.0, altura: 2.0, alturaDoAlvo: 1.7, deslocamentoNaTela: 0.22 },
  // Criação, escolhendo partes da cabeça: bem perto do rosto (que fica a ~1,85 m do chão no tubo)
  criacaoRosto: { distancia: 1.45, altura: 1.95, alturaDoAlvo: 1.84, deslocamentoNaTela: 0.22 },
  // Menu do Pai: perto dele, com o Pai na metade esquerda (a direita é da lista de opções)
  paiMenu: { distancia: 3.7, altura: 1.5, alturaDoAlvo: 0.9, deslocamentoNaTela: 0.22 },
  // Conversa: o Pai no centro e mais embaixo, deixando o topo para o balão de fala
  paiConversa: { distancia: 3.5, altura: 1.35, alturaDoAlvo: 1.3, deslocamentoNaTela: 0 },
};

// Suavidade: maior = chega mais rápido. Depois de cada troca de enquadramento, a câmera
// começa devagar e vai ficando mais ágil, para a transição ser lenta e o jogo responsivo.
const SUAVIDADE_NO_JOGO = 6;
const SUAVIDADE_NA_TRANSICAO = 2.2;
const RAPIDEZ_PARA_VOLTAR_A_SER_AGIL = 0.8;

// Zoom (pinça): multiplica a distância da câmera no jogo. Menor = mais perto do jogador.
const ZOOM_MINIMO = 0.55;
const ZOOM_MAXIMO = 1.6;
const SUAVIDADE_DO_ZOOM = 10;

// Distância normal entre a câmera e o ponto que ela olha (no jogo, sem zoom)
const DISTANCIA_PADRAO_DA_CAMERA = Math.hypot(DISTANCIA_ATRAS + MIRA_A_FRENTE, ALTURA_ACIMA - ALTURA_DO_ALVO);

// Vetores criados uma vez só, para não gerar lixo de memória a cada quadro
const posicaoDesejada = new THREE.Vector3();
const alvoDesejado = new THREE.Vector3();
const posicaoAtual = new THREE.Vector3();
const alvoAtual = new THREE.Vector3();

let centroDaCurvaturaDesejado = 0;
let centroDaCurvaturaAtual = 0;
let deslocamentoNaTelaDesejado = 0;
let deslocamentoNaTelaAtual = 0;
let suavidadeAtual = SUAVIDADE_NO_JOGO;
let zoomDesejado = 1;
let zoomAtual = 1;
let precisaPularDireto = true; // na primeira vez, a câmera vai direto para o lugar
let forcaDoTremor = 0; // tremor de impacto (golpes fortes), diminui sozinho
const tremor = new THREE.Vector3();

// Faz a câmera tremer (impacto de um golpe). forca: o quanto ela se desloca, em metros.
export function tremerCamera(forca) {
  forcaDoTremor = Math.max(forcaDoTremor, forca);
}

export function criarCamera() {
  // Ângulo de visão mais aberto, porque a tela em retrato é estreita
  return new THREE.PerspectiveCamera(62, 1, 0.1, 60);
}

// Recebe quanto a pinça mudou desde o último movimento dos dedos.
// fator < 1: dedos se afastaram (aproxima). fator > 1: dedos se aproximaram (afasta).
export function multiplicarZoom(fator) {
  zoomDesejado = THREE.MathUtils.clamp(zoomDesejado * fator, ZOOM_MINIMO, ZOOM_MAXIMO);
}

// Na próxima vez, a câmera vai direto para o enquadramento, sem viajar (ex.: ao entrar
// num mapa diferente, onde não faz sentido deslizar do lugar anterior)
export function pularCameraParaOEnquadramento() {
  precisaPularDireto = true;
}

// Chamar quando o enquadramento mudar (ex.: de escolher tanque para criar personagem):
// a câmera faz a viagem devagar e depois volta a ser ágil.
export function comecarTransicaoDeCamera() {
  suavidadeAtual = SUAVIDADE_NA_TRANSICAO;
}

// Enquadramento de jogo (ou de cena, se estaEmCena) seguindo o jogador
export function enquadrarJogador(camera, posicaoDoJogador, segundosDesdeUltimoQuadro, estaEmCena = false) {
  const fracaoDoZoom = 1 - Math.exp(-SUAVIDADE_DO_ZOOM * segundosDesdeUltimoQuadro);
  zoomAtual += (zoomDesejado - zoomAtual) * fracaoDoZoom;

  if (estaEmCena) {
    posicaoDesejada.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_ACIMA_NA_CENA, posicaoDoJogador.z + DISTANCIA_ATRAS_NA_CENA);
    alvoDesejado.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_ALVO_NA_CENA, posicaoDoJogador.z);
  } else {
    // As distâncias crescem juntas com o zoom, então o ângulo da câmera quase não muda
    posicaoDesejada.set(
      posicaoDoJogador.x,
      posicaoDoJogador.y + ALTURA_ACIMA * zoomAtual,
      posicaoDoJogador.z + DISTANCIA_ATRAS * zoomAtual
    );
    alvoDesejado.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_ALVO, posicaoDoJogador.z - MIRA_A_FRENTE * zoomAtual);
  }
  // O "topo do tronco" fica onde está o jogador, para ele estar sempre na parte reta
  centroDaCurvaturaDesejado = posicaoDoJogador.z;
  deslocamentoNaTelaDesejado = 0;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Mira travada: enquadra o jogador e o alvo juntos. A câmera olha para o meio dos dois
// e se afasta conforme a distância entre eles, para os dois caberem na tela (em retrato a
// tela é estreita, então a distância para os lados pesa mais).
const MEIA_LARGURA_VISIVEL = 2.3; // metros visíveis para cada lado, na distância normal
const MEIA_PROFUNDIDADE_VISIVEL = 4.5; // metros visíveis para frente/trás, na distância normal
const FOLGA_NAS_BORDAS = 1.8; // metros de folga em volta dos dois
const AFASTAMENTO_MAXIMO_DA_MIRA = 2.2;
export function enquadrarJogadorEAlvo(camera, posicaoDoJogador, alvoX, alvoZ, segundosDesdeUltimoQuadro) {
  const fracaoDoZoom = 1 - Math.exp(-SUAVIDADE_DO_ZOOM * segundosDesdeUltimoQuadro);
  zoomAtual += (zoomDesejado - zoomAtual) * fracaoDoZoom;
  const meioX = (posicaoDoJogador.x + alvoX) / 2;
  const meioZ = (posicaoDoJogador.z + alvoZ) / 2;
  const afastamentoPelosLados = (Math.abs(alvoX - posicaoDoJogador.x) / 2 + FOLGA_NAS_BORDAS) / MEIA_LARGURA_VISIVEL;
  const afastamentoPelaFrente = (Math.abs(alvoZ - posicaoDoJogador.z) / 2 + FOLGA_NAS_BORDAS) / MEIA_PROFUNDIDADE_VISIVEL;
  const afastamento = zoomAtual * THREE.MathUtils.clamp(Math.max(afastamentoPelosLados, afastamentoPelaFrente), 1, AFASTAMENTO_MAXIMO_DA_MIRA);
  posicaoDesejada.set(meioX, posicaoDoJogador.y + ALTURA_ACIMA * afastamento, meioZ + DISTANCIA_ATRAS * afastamento);
  alvoDesejado.set(meioX, posicaoDoJogador.y + ALTURA_DO_ALVO, meioZ);
  centroDaCurvaturaDesejado = meioZ;
  deslocamentoNaTelaDesejado = 0;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Enquadramento de um tanque (ou de outro ponto do laboratório, como o Pai).
// tipo: 'escolha', 'criacao', 'criacaoRosto', 'paiMenu' ou 'paiConversa'.
export function enquadrarTanque(camera, posicaoDoTanque, tipo, segundosDesdeUltimoQuadro) {
  const enquadramento = ENQUADRAMENTOS_DO_TANQUE[tipo];
  posicaoDesejada.set(posicaoDoTanque.x, enquadramento.altura, posicaoDoTanque.z + enquadramento.distancia);
  alvoDesejado.set(posicaoDoTanque.x, enquadramento.alturaDoAlvo, posicaoDoTanque.z);
  centroDaCurvaturaDesejado = posicaoDoTanque.z;
  deslocamentoNaTelaDesejado = enquadramento.deslocamentoNaTela;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Leva a câmera uma fração do caminho até o enquadramento pedido
function moverCamera(camera, segundosDesdeUltimoQuadro) {
  if (precisaPularDireto) {
    posicaoAtual.copy(posicaoDesejada);
    alvoAtual.copy(alvoDesejado);
    centroDaCurvaturaAtual = centroDaCurvaturaDesejado;
    deslocamentoNaTelaAtual = deslocamentoNaTelaDesejado;
    precisaPularDireto = false;
  }

  suavidadeAtual += (SUAVIDADE_NO_JOGO - suavidadeAtual) * Math.min(1, RAPIDEZ_PARA_VOLTAR_A_SER_AGIL * segundosDesdeUltimoQuadro);
  const fracao = 1 - Math.exp(-suavidadeAtual * segundosDesdeUltimoQuadro);
  posicaoAtual.lerp(posicaoDesejada, fracao);
  alvoAtual.lerp(alvoDesejado, fracao);
  centroDaCurvaturaAtual += (centroDaCurvaturaDesejado - centroDaCurvaturaAtual) * fracao;
  deslocamentoNaTelaAtual += (deslocamentoNaTelaDesejado - deslocamentoNaTelaAtual) * fracao;

  camera.position.copy(posicaoAtual);
  camera.lookAt(alvoAtual);
  // Tremor de impacto: empurrões aleatórios que somem rápido
  if (forcaDoTremor > 0.001) {
    tremor.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(forcaDoTremor * 2);
    camera.position.add(tremor);
    forcaDoTremor *= Math.exp(-14 * segundosDesdeUltimoQuadro);
  }
  definirCentroDaCurvatura(centroDaCurvaturaAtual);

  // Desloca a imagem para o lado (na criação, o tanque fica na metade esquerda).
  // Atenção: setViewOffset também muda a proporção da câmera para largura/altura que
  // recebe. Por isso passamos a proporção real da tela; senão a imagem fica esticada.
  const proporcaoDaTela = window.innerWidth / window.innerHeight;
  if (Math.abs(deslocamentoNaTelaAtual) > 0.001) {
    camera.setViewOffset(proporcaoDaTela, 1, deslocamentoNaTelaAtual * proporcaoDaTela, 0, proporcaoDaTela, 1);
  } else if (camera.view && camera.view.enabled) {
    camera.clearViewOffset();
    camera.aspect = proporcaoDaTela;
    camera.updateProjectionMatrix();
  }
}

// A neblina é medida a partir da câmera. Quando a câmera se afasta (zoom) ou chega perto
// (escolha do tanque), a neblina acompanha, para o lugar ficar igualmente visível.
// Recebe as distâncias da neblina com a câmera na distância normal de jogo.
export function ajustarNeblinaACamera(neblina, inicioBase, fimBase) {
  const diferencaDeDistancia = posicaoAtual.distanceTo(alvoAtual) - DISTANCIA_PADRAO_DA_CAMERA;
  neblina.near = Math.max(1, inicioBase + diferencaDeDistancia);
  neblina.far = fimBase + diferencaDeDistancia;
}
