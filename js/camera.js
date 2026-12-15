// Câmera do laboratório (HUB). É uma câmera só para tudo: escolher o tanque, criar o
// personagem, a cena do despertar e o jogo. Cada parte pede um "enquadramento" (onde a
// câmera quer estar e para onde quer olhar) e a câmera desliza até lá sem pular.
// Assim, trocar de tela parece um movimento contínuo dentro do mesmo lugar.
//
// Nas missões, o enquadramento é o "rolling log": atrás e acima do jogador, sempre no mesmo
// ângulo. No HUB, a câmera fica parada em cada lugar e gira de um lugar para o outro
// (enquadrarLugar). A curva do chão vem de curvatura.js e segue a direção da câmera.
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
  // Criação, escolhendo partes da cabeça: bem perto do rosto (que fica a ~1,78 m do chão no tubo)
  criacaoRosto: { distancia: 2.15, altura: 1.9, alturaDoAlvo: 1.78, deslocamentoNaTela: 0.22 },
  // Menu de um NPC do HUB: perto dele, com o NPC na metade esquerda (a direita é das opções)
  npcMenu: { distancia: 3.9, altura: 1.6, alturaDoAlvo: 1.0, deslocamentoNaTela: 0.22 },
  // Conversa: o NPC no centro e mais embaixo, deixando o topo para o balão de fala
  npcConversa: { distancia: 3.6, altura: 1.4, alturaDoAlvo: 1.35, deslocamentoNaTela: 0 },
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
// Combo (versão 0.20.16, decisão do dono): quanto maior o combo, mais perto a câmera fica.
// A tela de missão diz o fator (1 = normal; 0,7 = 30% mais perto); a câmera chega devagar.
const SUAVIDADE_DA_APROXIMACAO_DO_COMBO = 2.5;

// Distância normal entre a câmera e o ponto que ela olha (no jogo, sem zoom)
const DISTANCIA_PADRAO_DA_CAMERA = Math.hypot(DISTANCIA_ATRAS + MIRA_A_FRENTE, ALTURA_ACIMA - ALTURA_DO_ALVO);

// Vetores criados uma vez só, para não gerar lixo de memória a cada quadro
const posicaoDesejada = new THREE.Vector3();
const alvoDesejado = new THREE.Vector3();
const posicaoAtual = new THREE.Vector3();
const alvoAtual = new THREE.Vector3();

const centroDaCurvaturaDesejado = new THREE.Vector2(); // (x, z) do topo do "tronco"
const centroDaCurvaturaAtual = new THREE.Vector2();
let deslocamentoNaTelaDesejado = 0;
let deslocamentoNaTelaAtual = 0;
let suavidadeAtual = SUAVIDADE_NO_JOGO;
let zoomDesejado = 1;
let zoomAtual = 1;
let aproximacaoDoComboDesejada = 1;
let aproximacaoDoComboAtual = 1;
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

// Fator do combo: 1 = distância normal; menor = mais perto do personagem
export function definirAproximacaoDoCombo(fator) {
  aproximacaoDoComboDesejada = fator;
}

// Zoom da pinça e aproximação do combo andam suaves até o valor pedido
function suavizarZoom(segundosDesdeUltimoQuadro) {
  zoomAtual += (zoomDesejado - zoomAtual) * (1 - Math.exp(-SUAVIDADE_DO_ZOOM * segundosDesdeUltimoQuadro));
  aproximacaoDoComboAtual += (aproximacaoDoComboDesejada - aproximacaoDoComboAtual) * (1 - Math.exp(-SUAVIDADE_DA_APROXIMACAO_DO_COMBO * segundosDesdeUltimoQuadro));
  return zoomAtual * aproximacaoDoComboAtual;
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
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro);

  if (estaEmCena) {
    posicaoDesejada.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_ACIMA_NA_CENA, posicaoDoJogador.z + DISTANCIA_ATRAS_NA_CENA);
    alvoDesejado.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_ALVO_NA_CENA, posicaoDoJogador.z);
  } else {
    // As distâncias crescem juntas com o zoom, então o ângulo da câmera quase não muda
    posicaoDesejada.set(
      posicaoDoJogador.x,
      posicaoDoJogador.y + ALTURA_ACIMA * distancia,
      posicaoDoJogador.z + DISTANCIA_ATRAS * distancia
    );
    alvoDesejado.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_ALVO, posicaoDoJogador.z - MIRA_A_FRENTE * distancia);
  }
  // O "topo do tronco" fica onde está o jogador, para ele estar sempre na parte reta
  centroDaCurvaturaDesejado.set(posicaoDoJogador.x, posicaoDoJogador.z);
  deslocamentoNaTelaDesejado = 0;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Chefe perto, ou o mob/item da mira automática (versão 0.20.54): enquadra o jogador e o
// alvo juntos. A câmera olha para o meio dos dois e se afasta conforme a distância entre
// eles, para os dois caberem na tela (em retrato a tela é estreita, então a distância para
// os lados pesa mais). O tamanho do alvo (raio) entra na folga, para o chefe grande caber.
// A aproximação do combo e a pinça só valem enquanto os dois ainda cabem: nunca cortam o
// alvo para fora da tela (antes, no combo longo, o chefe saía do quadro).
const MEIA_LARGURA_VISIVEL = 2.3; // metros visíveis para cada lado, na distância normal
const MEIA_PROFUNDIDADE_VISIVEL = 4.5; // metros visíveis para frente/trás, na distância normal
const FOLGA_NAS_BORDAS = 1.8; // metros de folga em volta dos dois (chefe)
const FOLGA_NAS_BORDAS_NA_MIRA = 0.9; // mob ou item da mira: perto, a câmera quase não recua
const AFASTAMENTO_MAXIMO_DA_MIRA = 2.2;
export function enquadrarJogadorEAlvo(camera, posicaoDoJogador, alvoX, alvoZ, raioDoAlvo, ehChefe, segundosDesdeUltimoQuadro) {
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro);
  const meioX = (posicaoDoJogador.x + alvoX) / 2;
  const meioZ = (posicaoDoJogador.z + alvoZ) / 2;
  const folga = (ehChefe ? FOLGA_NAS_BORDAS : FOLGA_NAS_BORDAS_NA_MIRA) + raioDoAlvo;
  const afastamentoPelosLados = (Math.abs(alvoX - posicaoDoJogador.x) / 2 + folga) / MEIA_LARGURA_VISIVEL;
  const afastamentoPelaFrente = (Math.abs(alvoZ - posicaoDoJogador.z) / 2 + folga) / MEIA_PROFUNDIDADE_VISIVEL;
  const afastamentoParaCaber = Math.min(AFASTAMENTO_MAXIMO_DA_MIRA, Math.max(afastamentoPelosLados, afastamentoPelaFrente));
  const afastamento = Math.max(distancia, afastamentoParaCaber);
  posicaoDesejada.set(meioX, posicaoDoJogador.y + ALTURA_ACIMA * afastamento, meioZ + DISTANCIA_ATRAS * afastamento);
  alvoDesejado.set(meioX, posicaoDoJogador.y + ALTURA_DO_ALVO, meioZ);
  centroDaCurvaturaDesejado.set(meioX, meioZ);
  deslocamentoNaTelaDesejado = 0;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Enquadramento de um tanque (ou de outro ponto do HUB, como um NPC).
// tipo: 'escolha', 'criacao', 'criacaoRosto', 'npcMenu' ou 'npcConversa'.
// anguloDaFrente: de que lado a câmera olha (0 = olhando para -z, como nos tanques).
// A câmera fica do lado oposto a essa direção, de frente para o objeto.
export function enquadrarTanque(camera, posicaoDoTanque, tipo, segundosDesdeUltimoQuadro, anguloDaFrente = 0) {
  const enquadramento = ENQUADRAMENTOS_DO_TANQUE[tipo];
  const frenteX = Math.sin(anguloDaFrente);
  const frenteZ = -Math.cos(anguloDaFrente);
  posicaoDesejada.set(
    posicaoDoTanque.x - frenteX * enquadramento.distancia, enquadramento.altura, posicaoDoTanque.z - frenteZ * enquadramento.distancia
  );
  alvoDesejado.set(posicaoDoTanque.x, enquadramento.alturaDoAlvo, posicaoDoTanque.z);
  centroDaCurvaturaDesejado.set(posicaoDoTanque.x, posicaoDoTanque.z);
  deslocamentoNaTelaDesejado = enquadramento.deslocamentoNaTela;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// HUB: a câmera fica em posicaoDaCamera olhando para alvo (os dois calculados pela tela,
// que gira os dois juntos ao trocar de lugar)
export function enquadrarLugar(camera, posicaoDaCamera, alvo, segundosDesdeUltimoQuadro) {
  posicaoDesejada.copy(posicaoDaCamera);
  alvoDesejado.copy(alvo);
  centroDaCurvaturaDesejado.set(alvo.x, alvo.z);
  deslocamentoNaTelaDesejado = 0;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Uma cutscene mexeu na câmera por fora: o próximo enquadramento parte de onde ela está agora
// (olhando para alvo), em vez de pular de volta para onde estava antes da cena
export function assumirPosicaoDaCamera(camera, alvo) {
  posicaoAtual.copy(camera.position);
  alvoAtual.copy(alvo);
}

// Leva a câmera uma fração do caminho até o enquadramento pedido
function moverCamera(camera, segundosDesdeUltimoQuadro) {
  if (precisaPularDireto) {
    posicaoAtual.copy(posicaoDesejada);
    alvoAtual.copy(alvoDesejado);
    centroDaCurvaturaAtual.copy(centroDaCurvaturaDesejado);
    deslocamentoNaTelaAtual = deslocamentoNaTelaDesejado;
    precisaPularDireto = false;
  }

  suavidadeAtual += (SUAVIDADE_NO_JOGO - suavidadeAtual) * Math.min(1, RAPIDEZ_PARA_VOLTAR_A_SER_AGIL * segundosDesdeUltimoQuadro);
  const fracao = 1 - Math.exp(-suavidadeAtual * segundosDesdeUltimoQuadro);
  posicaoAtual.lerp(posicaoDesejada, fracao);
  alvoAtual.lerp(alvoDesejado, fracao);
  centroDaCurvaturaAtual.lerp(centroDaCurvaturaDesejado, fracao);
  deslocamentoNaTelaAtual += (deslocamentoNaTelaDesejado - deslocamentoNaTelaAtual) * fracao;

  camera.position.copy(posicaoAtual);
  camera.lookAt(alvoAtual);
  // Tremor de impacto: empurrões aleatórios que somem rápido
  if (forcaDoTremor > 0.001) {
    tremor.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(forcaDoTremor * 2);
    camera.position.add(tremor);
    forcaDoTremor *= Math.exp(-14 * segundosDesdeUltimoQuadro);
  }
  // O chão curva na direção para onde a câmera olha
  definirCentroDaCurvatura(centroDaCurvaturaAtual.x, centroDaCurvaturaAtual.y, alvoAtual.x - posicaoAtual.x, alvoAtual.z - posicaoAtual.z);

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
