// Câmera do jogo. Cada momento pede um "enquadramento" (onde a câmera quer estar e para onde
// quer olhar) e a câmera desliza até lá sem pular.
//
// Na luta e no hub a visão é ISOMÉTRICA (versão 1.3.3, pedido do dono): na diagonal e do alto, sem as coisas
// encolherem ao longe, como num tabuleiro. É a mesma câmera, bem de longe e com muito zoom. O norte do mapa fica
// para cima e para a direita, e o joystick gira junto (entrada.js). As cenas e a loja usam a visão de perto; de uma
// para a outra, a câmera se afasta e o zoom fecha juntos (pesoIsometrico), sem corte. Na tela de início (versão 1.0.3), ela fica
// perto e de frente para o macaquinho (enquadrarRostoDoJogador); ao tocar, se afasta devagar até o
// enquadramento da fase.
import * as THREE from 'three';

// ----- Enquadramento de jogo -----
export const GIRO_DA_CAMERA = Math.PI / 4; // radianos: o quanto ela fica para o lado do sul
const INCLINACAO = 0.6155; // radianos acima do chão (~35°): a da vista isométrica
// A mesma distância o tempo todo (versão 1.3.4, pedido do dono: "mais consistente, sem muitos zoom e zoom outs"):
// só a pinça e a ilha do chefe mudam. Ela segue o chão embaixo dele, e não sobe com o pulo
const DISTANCIA_NO_JOGO = 11.7; // metros até o ponto que ela olha (a do hub também)
const AFASTAMENTO_COM_CHEFE = 1.5; // vezes a de sempre, na luta toda
const AFASTAMENTO_NAS_ILHAS = 2.7; // mostrando a ilha que sobe
const ALTURA_DO_ALVO = 1.0; // a câmera mira um pouco acima dos pés
const MIRA_A_FRENTE = 1; // metros para cima na tela: ele fica um pouco mais embaixo, e aparece o caminho

// ----- As duas lentes -----
const ANGULO_DE_PERTO = 62; // graus. Bem aberto, porque a tela em retrato é estreita
const ANGULO_ISOMETRICO = 10;
const PERTO_NO_ISOMETRICO = 45; // metros antes do alvo em que ela começa a desenhar
const LONGE_DEMAIS = 60; // metros que ela enxerga, a mais do que se afastou

// ----- Tela de início: perto e de frente, para ver o rosto (versão 1.0.3) -----
const DISTANCIA_NA_FRENTE_NO_INICIO = 1.75; // versão 1.0.6: mais perto, do torso para cima (era 2,6)
const ALTURA_ACIMA_NO_INICIO = 1.5; // era 1,25
const ALTURA_DO_ALVO_NO_INICIO = 1.3; // mira no peito (era 0,85, a cintura)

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
const DISTANCIA_PADRAO_DA_CAMERA = DISTANCIA_NO_JOGO;

const paraACamera = new THREE.Vector3(Math.sin(GIRO_DA_CAMERA) * Math.cos(INCLINACAO), Math.sin(INCLINACAO), Math.cos(GIRO_DA_CAMERA) * Math.cos(INCLINACAO));
const tangenteDaMetade = (graus) => Math.tan(THREE.MathUtils.degToRad(graus / 2));

// Vetores criados uma vez só, para não gerar lixo de memória a cada quadro
const posicaoDesejada = new THREE.Vector3();
const alvoDesejado = new THREE.Vector3();
const posicaoAtual = new THREE.Vector3();
const alvoAtual = new THREE.Vector3();

let pesoIsometrico = 0; // 0 = visão de perto, 1 = isométrica
let pesoDesejado = 0;
let lentePulaJunto = true; // no corte, a lente também troca na hora
let recuo = 0; // metros que a lente afasta a câmera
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
  return new THREE.PerspectiveCamera(ANGULO_DE_PERTO, 1, 0.1, LONGE_DEMAIS);
}

// Recebe quanto a pinça mudou desde o último movimento dos dedos.
// fator < 1: dedos se afastaram (aproxima). fator > 1: dedos se aproximaram (afasta).
export function multiplicarZoom(fator) {
  zoomDesejado = THREE.MathUtils.clamp(zoomDesejado * fator, ZOOM_MINIMO, ZOOM_MAXIMO);
}

// Zoom da pinça anda suave até o valor pedido. A câmera chegando perto no combo saiu na
// versão 0.20.62 (decisão do dono: sem contador de combo).
function suavizarZoom(segundosDesdeUltimoQuadro) {
  zoomAtual += (zoomDesejado - zoomAtual) * (1 - Math.exp(-SUAVIDADE_DO_ZOOM * segundosDesdeUltimoQuadro));
  return zoomAtual;
}


// Na próxima vez, a câmera vai direto para o enquadramento, sem viajar (ex.: ao entrar
// num mapa diferente, onde não faz sentido deslizar do lugar anterior)
export function pularCameraParaOEnquadramento() {
  precisaPularDireto = true;
  lentePulaJunto = true;
  pesoDoChefe = 0;
  desvioDeLado = 0;
  desvioParaCima = 0;
}

// Chamar quando o enquadramento mudar (ex.: da tela de início para a fase):
// a câmera faz a viagem devagar e depois volta a ser ágil.
export function comecarTransicaoDeCamera() {
  suavidadeAtual = SUAVIDADE_NA_TRANSICAO;
}

// Enquadramento de jogo seguindo o jogador
function porAlvoNoJogador(alvo, { x, y, z }, distancia) {
  alvo.set(x - Math.sin(GIRO_DA_CAMERA) * MIRA_A_FRENTE * distancia, y + ALTURA_DO_ALVO, z - Math.cos(GIRO_DA_CAMERA) * MIRA_A_FRENTE * distancia);
}

// chefe: o que está lutando ({ x, z }), ou null. Com ele, a câmera fica um pouco mais longe e olha entre os dois
const RAPIDEZ_PARA_O_CHEFE = 2; // por segundo: devagar, para ela não balançar com ele
const DESVIO_MAXIMO = { deLado: 2.6, paraCima: 5 }; // metros do chão: o jogador nunca sai da tela
let pesoDoChefe = 0; // 0 a 1
let desvioDeLado = 0;
let desvioParaCima = 0;
function seguirChefe(posicaoDoJogador, chefe, peso, fracao) {
  let deLado = 0;
  let paraCima = 0;
  if (chefe) {
    const metadeX = (chefe.x - posicaoDoJogador.x) / 2;
    const metadeZ = (chefe.z - posicaoDoJogador.z) / 2;
    const seno = Math.sin(GIRO_DA_CAMERA);
    const cosseno = Math.cos(GIRO_DA_CAMERA);
    deLado = THREE.MathUtils.clamp(metadeX * cosseno - metadeZ * seno, -DESVIO_MAXIMO.deLado, DESVIO_MAXIMO.deLado);
    paraCima = THREE.MathUtils.clamp(-metadeX * seno - metadeZ * cosseno, -DESVIO_MAXIMO.paraCima, DESVIO_MAXIMO.paraCima);
  }
  pesoDoChefe += (peso - pesoDoChefe) * fracao;
  desvioDeLado += (deLado - desvioDeLado) * fracao;
  desvioParaCima += (paraCima - desvioParaCima) * fracao;
}
function somarDesvioDoChefe() {
  alvoDesejado.x += desvioDeLado * Math.cos(GIRO_DA_CAMERA) - desvioParaCima * Math.sin(GIRO_DA_CAMERA);
  alvoDesejado.z += -desvioDeLado * Math.sin(GIRO_DA_CAMERA) - desvioParaCima * Math.cos(GIRO_DA_CAMERA);
}
export function enquadrarJogador(camera, posicaoDoJogador, segundosDesdeUltimoQuadro, chefe = null) {
  seguirChefe(posicaoDoJogador, chefe, chefe ? 1 : 0, 1 - Math.exp(-RAPIDEZ_PARA_O_CHEFE * segundosDesdeUltimoQuadro));
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro) * (1 + (AFASTAMENTO_COM_CHEFE - 1) * pesoDoChefe);
  porAlvoNoJogador(alvoDesejado, posicaoDoJogador, distancia);
  somarDesvioDoChefe();
  posicaoDesejada.copy(alvoDesejado).addScaledVector(paraACamera, DISTANCIA_NO_JOGO * distancia);
  pesoDesejado = 1;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

const alvoDaOutra = new THREE.Vector3();
const posicaoDaOutra = new THREE.Vector3();
// Põe "outraCamera" onde a do jogo vai parar quando só segue o jogador (versão 1.0.63, marNaTela.js)
export function porCameraNoEnquadramentoDoJogo(outraCamera, posicaoDoJogador) {
  porAlvoNoJogador(alvoDaOutra, posicaoDoJogador, 1);
  porLente(outraCamera, alvoDaOutra, posicaoDaOutra.copy(alvoDaOutra).addScaledVector(paraACamera, DISTANCIA_NO_JOGO), 1);
  outraCamera.updateMatrixWorld();
}

// Tela de início (versão 1.0.3): perto do macaquinho, do mesmo lado da câmera da fase (+z),
// um pouco acima do rosto. Como a câmera da fase também fica em +z, o afastamento ao tocar é
// um movimento só, para trás e para cima.
export function enquadrarRostoDoJogador(camera, posicaoDoJogador, segundosDesdeUltimoQuadro) {
  posicaoDesejada.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_ACIMA_NO_INICIO, posicaoDoJogador.z + DISTANCIA_NA_FRENTE_NO_INICIO);
  alvoDesejado.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_ALVO_NO_INICIO, posicaoDoJogador.z);
  pesoDesejado = 0;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Onde a câmera da tela de início fica e para onde olha (a cutscene de abertura termina ali)
export function medirEnquadramentoDoRosto(posicaoDoJogador, saidaDaCamera, saidaDoAlvo) {
  saidaDaCamera.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_ACIMA_NO_INICIO, posicaoDoJogador.z + DISTANCIA_NA_FRENTE_NO_INICIO);
  saidaDoAlvo.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_ALVO_NO_INICIO, posicaoDoJogador.z);
}

// Cutscene de abertura (versão 1.0.27): a câmera vai exatamente onde a cena manda (sem deslizar)
export function enquadrarLivre(camera, posicao, alvo, segundosDesdeUltimoQuadro) {
  posicaoDesejada.copy(posicao);
  alvoDesejado.copy(alvo);
  pesoDesejado = 0;
  precisaPularDireto = true;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// No hub: parada, de frente para uma ilha; o centro muda quando se desliza
const RAPIDEZ_NO_HUB = 1.5; // em relação ao tempo do jogo
export function enquadrarIlhaDoHub(camera, x, segundosDesdeUltimoQuadro) {
  alvoDesejado.set(x - 1, 0.9, 1.1);
  posicaoDesejada.copy(alvoDesejado).addScaledVector(paraACamera, DISTANCIA_NO_JOGO);
  pesoDesejado = 1;
  moverCamera(camera, segundosDesdeUltimoQuadro * RAPIDEZ_NO_HUB);
}
// Loja do vendedor: desliza até a barraca. O lugar fica na metade de cima da
// tela, porque a loja ocupa a de baixo.
const ALTURA_DA_CAMERA_NA_LOJA = 0.5; // vezes a distância
const MIRA_ABAIXO_NA_LOJA = 0.17; // idem
export function enquadrarNaLoja(camera, x, y, z, distancia, giro, segundosDesdeUltimoQuadro) {
  posicaoDesejada.set(x + Math.sin(giro) * distancia, y + distancia * ALTURA_DA_CAMERA_NA_LOJA, z + Math.cos(giro) * distancia);
  alvoDesejado.set(x, y - distancia * MIRA_ABAIXO_NA_LOJA, z);
  pesoDesejado = 0;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Comemoração do fim da ilha (comemoracaoDaIlha.js): aproximacao vai de 0 (lugar de jogo) a 1 (a visão de perto, de
// frente para o macaquinho, com o mar atrás)
const DISTANCIA_NA_COMEMORACAO = 4.2;
const ALTURA_NA_COMEMORACAO = 2.6;
const ALTURA_DO_ALVO_NA_COMEMORACAO = 1.4;
export function enquadrarComemoracao(camera, posicaoDoJogador, aproximacao, segundosDesdeUltimoQuadro) {
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro);
  const { x, y, z } = posicaoDoJogador;
  porAlvoNoJogador(alvoDesejado, posicaoDoJogador, distancia);
  posicaoDesejada.copy(alvoDesejado).addScaledVector(paraACamera, DISTANCIA_NO_JOGO * distancia);
  alvoPerto.set(x, y + ALTURA_DO_ALVO_NA_COMEMORACAO, z);
  posicaoPerto.set(x, y + ALTURA_NA_COMEMORACAO, z + DISTANCIA_NA_COMEMORACAO);
  posicaoDesejada.lerp(posicaoPerto, aproximacao);
  alvoDesejado.lerp(alvoPerto, aproximacao);
  pesoDesejado = 1 - aproximacao;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

const posicaoPerto = new THREE.Vector3();
const alvoPerto = new THREE.Vector3();
// Apresentação do inimigo novo, do chefe e das ilhas (apresentacaoDoMob.js): a câmera só desliza até o centro da cena
// e volta. foco: 0 = no jogador, 1 = na cena. qual: 'mob', 'chefe' ou 'ilhas'
const AFASTAMENTOS_DA_CENA = { mob: 1, chefe: AFASTAMENTO_COM_CHEFE, ilhas: AFASTAMENTO_NAS_ILHAS };
export function enquadrarApresentacao(camera, posicaoDoJogador, { x, y, z }, foco, qual, segundosDesdeUltimoQuadro) {
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro);
  porAlvoNoJogador(alvoDesejado, posicaoDoJogador, distancia);
  if (qual === 'chefe' && foco >= 1) seguirChefe(posicaoDoJogador, { x, z }, 1, 1); // a volta já é para o lugar da luta
  if (qual === 'chefe') somarDesvioDoChefe();
  alvoDesejado.lerp(alvoPerto.set(x, y, z), foco);
  const deOnde = distancia * (1 + (AFASTAMENTO_COM_CHEFE - 1) * pesoDoChefe);
  const afastamento = deOnde + (AFASTAMENTOS_DA_CENA[qual] * distancia - deOnde) * foco;
  posicaoDesejada.copy(alvoDesejado).addScaledVector(paraACamera, DISTANCIA_NO_JOGO * afastamento);
  pesoDesejado = 1;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Põe a câmera e a lente: quanto mais fechada, mais longe, para o alvo ficar do mesmo tamanho. Devolve o quanto se afastou
const direcaoAteACamera = new THREE.Vector3();
function porLente(camera, alvo, posicao, peso) {
  const aberta = tangenteDaMetade(ANGULO_DE_PERTO);
  const fechada = tangenteDaMetade(ANGULO_ISOMETRICO);
  const tangente = aberta * (fechada / aberta) ** peso;
  const distancia = posicao.distanceTo(alvo);
  const daLente = (distancia * aberta) / tangente;
  direcaoAteACamera.subVectors(posicao, alvo).normalize();
  camera.position.copy(alvo).addScaledVector(direcaoAteACamera, daLente);
  camera.lookAt(alvo);
  camera.fov = THREE.MathUtils.radToDeg(Math.atan(tangente)) * 2;
  camera.near = Math.max(0.1, daLente - PERTO_NO_ISOMETRICO);
  camera.far = LONGE_DEMAIS + daLente - distancia;
  camera.updateProjectionMatrix();
  return daLente - distancia;
}

// 0 = visão de perto, 1 = isométrica (não há horizonte: o vulcão e o sol do fundo se escondem)
export const medirPesoIsometrico = () => pesoIsometrico;

// Onde a câmera estaria com a lente de perto, e para onde olha (as cenas saem daqui)
export function lerEnquadramento(saidaDaCamera, saidaDoAlvo) {
  saidaDaCamera.copy(posicaoAtual);
  saidaDoAlvo.copy(alvoAtual);
}

// Leva a câmera uma fração do caminho até o enquadramento pedido
function moverCamera(camera, segundosDesdeUltimoQuadro) {
  if (precisaPularDireto) {
    posicaoAtual.copy(posicaoDesejada);
    alvoAtual.copy(alvoDesejado);
    precisaPularDireto = false;
    if (lentePulaJunto) pesoIsometrico = pesoDesejado;
    lentePulaJunto = false;
  }

  suavidadeAtual += (SUAVIDADE_NO_JOGO - suavidadeAtual) * Math.min(1, RAPIDEZ_PARA_VOLTAR_A_SER_AGIL * segundosDesdeUltimoQuadro);
  const fracao = 1 - Math.exp(-suavidadeAtual * segundosDesdeUltimoQuadro);
  posicaoAtual.lerp(posicaoDesejada, fracao);
  alvoAtual.lerp(alvoDesejado, fracao);

  pesoIsometrico += (pesoDesejado - pesoIsometrico) * fracao;
  if (Math.abs(pesoDesejado - pesoIsometrico) < 0.002) pesoIsometrico = pesoDesejado;
  recuo = porLente(camera, alvoAtual, posicaoAtual, pesoIsometrico);
  // Tremor de impacto: empurrões aleatórios que somem rápido
  if (forcaDoTremor > 0.001) {
    tremor.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(forcaDoTremor * 2);
    camera.position.add(tremor);
    forcaDoTremor *= Math.exp(-14 * segundosDesdeUltimoQuadro);
  }
}

// A neblina é medida a partir da câmera. Quando a câmera se afasta (zoom) ou chega perto
// (tela de início), a neblina acompanha, para o lugar ficar igualmente visível.
// Recebe as distâncias da neblina com a câmera na distância normal de jogo.
export function ajustarNeblinaACamera(neblina, inicioBase, fimBase) {
  const diferencaDeDistancia = posicaoAtual.distanceTo(alvoAtual) - DISTANCIA_PADRAO_DA_CAMERA + recuo;
  neblina.near = Math.max(1, inicioBase + diferencaDeDistancia);
  neblina.far = fimBase + diferencaDeDistancia;
}
