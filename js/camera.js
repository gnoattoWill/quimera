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
const DISTANCIA_NO_JOGO = 10.7; // metros até o ponto que ela olha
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

// O pulo (versão 1.1.31, pedido do dono: "faça dar zoom quando pula"): conforme ele sobe, a câmera chega perto, e volta
// devagar quando ele pousa. Com um chefe ou alguém na mira chega menos, para o outro não sair da tela
const ALTURA_DO_ZOOM_DO_PULO = [0.5, 2.3]; // metros do chão: começa e está cheio
const APROXIMACAO_NO_PULO = { sozinho: 0.34, comAlvo: 0.22 }; // fração da distância
const PARA_ELE_NO_PULO = 0.6; // 1: com alguém na mira, olharia só para ele
const RAPIDEZ_DO_ZOOM_DO_PULO = { chegando: 9, voltando: 3.5 }; // por segundo
let zoomDoPulo = 0; // 0 a 1
export function suavizarZoomDoPulo(alturaDoChao, segundosDesdeUltimoQuadro) {
  const pedido = THREE.MathUtils.smoothstep(alturaDoChao, ...ALTURA_DO_ZOOM_DO_PULO);
  const rapidez = pedido > zoomDoPulo ? RAPIDEZ_DO_ZOOM_DO_PULO.chegando : RAPIDEZ_DO_ZOOM_DO_PULO.voltando;
  zoomDoPulo += (pedido - zoomDoPulo) * (1 - Math.exp(-rapidez * segundosDesdeUltimoQuadro));
}

// Na próxima vez, a câmera vai direto para o enquadramento, sem viajar (ex.: ao entrar
// num mapa diferente, onde não faz sentido deslizar do lugar anterior)
export function pularCameraParaOEnquadramento() {
  precisaPularDireto = true;
  lentePulaJunto = true;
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
export function enquadrarJogador(camera, posicaoDoJogador, segundosDesdeUltimoQuadro) {
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro) * (1 - APROXIMACAO_NO_PULO.sozinho * zoomDoPulo);
  porAlvoNoJogador(alvoDesejado, posicaoDoJogador, distancia);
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
const DISTANCIA_NO_HUB = 12.1;
export function enquadrarIlhaDoHub(camera, x, segundosDesdeUltimoQuadro) {
  alvoDesejado.set(x - 1, 0.9, 1.1);
  posicaoDesejada.copy(alvoDesejado).addScaledVector(paraACamera, DISTANCIA_NO_HUB);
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

// Comemoração da captura (versão 1.0.10, comemoracaoDaCaptura.js): aproximacao vai de 0 (lugar de
// jogo) a 1 (perto, mirando o macaquinho e o bicho erguido). Também a do fim da ilha (comemoracaoDaIlha.js), que vem
// para a visão de perto, de frente, com o mar atrás (vemParaPerto)
const DISTANCIA_NA_COMEMORACAO = 4.2;
const ALTURA_NA_COMEMORACAO = 2.6;
const ALTURA_DO_ALVO_NA_COMEMORACAO = 1.4;
export function enquadrarComemoracao(camera, posicaoDoJogador, aproximacao, segundosDesdeUltimoQuadro, vemParaPerto = false) {
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro);
  const { x, y, z } = posicaoDoJogador;
  porAlvoNoJogador(alvoDesejado, posicaoDoJogador, distancia);
  posicaoDesejada.copy(alvoDesejado).addScaledVector(paraACamera, DISTANCIA_NO_JOGO * distancia);
  alvoPerto.set(x, y + ALTURA_DO_ALVO_NA_COMEMORACAO, z);
  if (vemParaPerto) posicaoPerto.set(x, y + ALTURA_NA_COMEMORACAO, z + DISTANCIA_NA_COMEMORACAO);
  else posicaoPerto.copy(alvoPerto).addScaledVector(paraACamera, DISTANCIA_NA_COMEMORACAO);
  posicaoDesejada.lerp(posicaoPerto, aproximacao);
  alvoDesejado.lerp(alvoPerto, aproximacao);
  pesoDesejado = vemParaPerto ? 1 - aproximacao : 1;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Apresentação do inimigo novo (versão 1.0.18, apresentacaoDoMob.js): a câmera sai do jogador e
// vai até o alvo (foco 0 → 1). Versão 1.0.19 (pedido do dono: "mais dramática"): a câmera fica
// BAIXA, olhando o bicho de baixo para cima, gira devagar em volta dele (giro, em radianos, a
// partir de trás = +z) e chega perto conforme "aproximacao" (1 = longe, menor = mais perto).
// tamanho: 1 para os mobs; maior para alvos grandes (o chefe, a ilha).
const DISTANCIA_NA_APRESENTACAO = 5.2;
const ALTURA_NA_APRESENTACAO = 1.3;
const ALTURA_DO_ALVO_NA_APRESENTACAO = 0.9;
// As ilhas novas (versão 1.1.6): do alto e de longe, olhando abaixo delas, para ficarem acima dos cartões
const ALTURA_NAS_ILHAS = 2.4;
const ALTURA_DO_ALVO_NAS_ILHAS = -0.75;
export function enquadrarApresentacao(camera, posicaoDoJogador, centroX, centroY, centroZ, foco, giro, aproximacao, tamanho, segundosDesdeUltimoQuadro, ehDasIlhas = false) {
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro);
  const distanciaPerto = DISTANCIA_NA_APRESENTACAO * aproximacao * tamanho;
  porAlvoNoJogador(alvoDesejado, posicaoDoJogador, distancia);
  posicaoDesejada.copy(alvoDesejado).addScaledVector(paraACamera, DISTANCIA_NO_JOGO * distancia);
  posicaoPerto.set(
    centroX + Math.sin(giro) * distanciaPerto,
    centroY + (ehDasIlhas ? ALTURA_NAS_ILHAS : ALTURA_NA_APRESENTACAO) * tamanho,
    centroZ + Math.cos(giro) * distanciaPerto,
  );
  alvoPerto.set(centroX, centroY + (ehDasIlhas ? ALTURA_DO_ALVO_NAS_ILHAS : ALTURA_DO_ALVO_NA_APRESENTACAO) * tamanho, centroZ);
  posicaoDesejada.lerp(posicaoPerto, foco);
  alvoDesejado.lerp(alvoPerto, foco);
  pesoDesejado = 1 - foco;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// O chefe, a gaiola ou o alvo da mira automática: enquadra o jogador e o
// alvo juntos. A câmera olha para o meio dos dois e se afasta conforme a distância entre
// eles, para os dois caberem na tela (em retrato a tela é estreita, então a distância para
// os lados pesa mais). O tamanho do alvo (raio) entra na folga, para o chefe grande caber.
// A pinça só vale enquanto os dois ainda cabem: nunca corta o alvo para fora da tela.
// Metros do chão que aparecem na distância normal, medidos na tela: para cada lado, e para cima ou para baixo
const MEIA_LARGURA_VISIVEL = 2.7;
const MEIA_PROFUNDIDADE_VISIVEL = 7;
const FOLGA_NAS_BORDAS_NA_MIRA = 0.9; // metros em volta dos dois: perto, a câmera quase não recua
const AFASTAMENTO_MAXIMO_DA_MIRA = 2.2;
// Chefe tonto (versão 1.0.58, pedido do dono: "dê um zoom enquanto o personagem se aproxima do chefe
// pra mostrar ele apanhando"): a câmera chega perto conforme a distância entre os dois.
const ZOOM_COMECA = 9; // metros entre o jogador e o corpo do chefe (5,5 até a versão 1.0.60)
const ZOOM_CHEIO = 2.5; // (era 1,4)
// Bem mais perto desde a versão 1.0.61 (pedido do dono): eram 4,4 + 1,6 por metro de raio + 0,8
const PERTO_DO_CHEFE = { base: 2.5, porRaio: 1.1, porSeparacao: 0.95 };
const RAPIDEZ_DO_ZOOM_NO_CHEFE = 4; // por segundo
let zoomNoChefe = 0; // 0 = câmera normal, 1 = perto
function aproximarDoChefe(posicaoDoJogador, alvoX, alvoZ, raio) {
  const separacao = Math.hypot(posicaoDoJogador.x - alvoX, posicaoDoJogador.z - alvoZ);
  const distancia = PERTO_DO_CHEFE.base + raio * PERTO_DO_CHEFE.porRaio + separacao * PERTO_DO_CHEFE.porSeparacao;
  alvoPerto.set((posicaoDoJogador.x + alvoX) / 2, posicaoDoJogador.y + 0.5 + raio * 0.35, (posicaoDoJogador.z + alvoZ) / 2);
  posicaoPerto.copy(alvoPerto).addScaledVector(paraACamera, distancia);
  posicaoDesejada.lerp(posicaoPerto, zoomNoChefe);
  alvoDesejado.lerp(alvoPerto, zoomNoChefe);
}
const posicaoPerto = new THREE.Vector3();
const alvoPerto = new THREE.Vector3();

// estaApanhando: o golpe que acaba a fase do chefe (câmera lenta)
export function enquadrarJogadorEAlvo(camera, posicaoDoJogador, alvoX, alvoZ, raioDoAlvo, estaApanhando, segundosDesdeUltimoQuadro) {
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro);
  // No pulo ela olha mais para ele do que para o meio dos dois: senão, mais perto, ele sairia por baixo
  const paraOAlvo = 0.5 * (1 - PARA_ELE_NO_PULO * zoomDoPulo);
  const meioX = posicaoDoJogador.x + (alvoX - posicaoDoJogador.x) * paraOAlvo;
  const meioZ = posicaoDoJogador.z + (alvoZ - posicaoDoJogador.z) * paraOAlvo;
  const folga = FOLGA_NAS_BORDAS_NA_MIRA + raioDoAlvo;
  const separacaoX = alvoX - posicaoDoJogador.x;
  const separacaoZ = alvoZ - posicaoDoJogador.z;
  const deLado = Math.abs(separacaoX * Math.cos(GIRO_DA_CAMERA) - separacaoZ * Math.sin(GIRO_DA_CAMERA));
  const paraCima = Math.abs(separacaoX * Math.sin(GIRO_DA_CAMERA) + separacaoZ * Math.cos(GIRO_DA_CAMERA));
  const afastamentoPelosLados = (deLado / 2 + folga) / MEIA_LARGURA_VISIVEL;
  const afastamentoPelaFrente = (paraCima / 2 + folga) / MEIA_PROFUNDIDADE_VISIVEL;
  const afastamentoParaCaber = Math.min(AFASTAMENTO_MAXIMO_DA_MIRA, Math.max(afastamentoPelosLados, afastamentoPelaFrente));
  const afastamento = Math.max(distancia, afastamentoParaCaber) * (1 - APROXIMACAO_NO_PULO.comAlvo * zoomDoPulo);
  alvoDesejado.set(meioX, posicaoDoJogador.y + ALTURA_DO_ALVO, meioZ);
  posicaoDesejada.copy(alvoDesejado).addScaledVector(paraACamera, DISTANCIA_NO_JOGO * afastamento);
  pesoDesejado = 1;
  const ateOCorpo = Math.hypot(alvoX - posicaoDoJogador.x, alvoZ - posicaoDoJogador.z) - raioDoAlvo;
  const zoomPedido = estaApanhando ? THREE.MathUtils.smoothstep(ZOOM_COMECA - ateOCorpo, 0, ZOOM_COMECA - ZOOM_CHEIO) : 0;
  zoomNoChefe += (zoomPedido - zoomNoChefe) * (1 - Math.exp(-RAPIDEZ_DO_ZOOM_NO_CHEFE * segundosDesdeUltimoQuadro));
  if (zoomNoChefe > 0.001) aproximarDoChefe(posicaoDoJogador, alvoX, alvoZ, raioDoAlvo);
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
