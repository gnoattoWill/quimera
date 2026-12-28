// Câmera do jogo. Cada momento pede um "enquadramento" (onde a câmera quer estar e para onde
// quer olhar) e a câmera desliza até lá sem pular.
//
// Na fase, o enquadramento é o "rolling log": atrás e acima do jogador, sempre no mesmo
// ângulo. Na tela de início (versão 1.0.3), a câmera fica perto e de frente para o macaquinho
// (enquadrarRostoDoJogador); ao tocar, ela se afasta devagar até o enquadramento da fase.
// A curva do chão vem de curvatura.js e segue a direção da câmera.
import * as THREE from 'three';
import { definirCentroDaCurvatura } from './curvatura.js';

// ----- Enquadramento de jogo -----
const DISTANCIA_ATRAS = 7;
const ALTURA_ACIMA = 7.5;
const ALTURA_DO_ALVO = 1.0; // a câmera mira um pouco acima dos pés
const MIRA_A_FRENTE = 1.5; // mira à frente do jogador, para ele ficar mais embaixo na tela e mostrar o caminho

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
const DISTANCIA_PADRAO_DA_CAMERA = Math.hypot(DISTANCIA_ATRAS + MIRA_A_FRENTE, ALTURA_ACIMA - ALTURA_DO_ALVO);

// Vetores criados uma vez só, para não gerar lixo de memória a cada quadro
const posicaoDesejada = new THREE.Vector3();
const alvoDesejado = new THREE.Vector3();
const posicaoAtual = new THREE.Vector3();
const alvoAtual = new THREE.Vector3();

const centroDaCurvaturaDesejado = new THREE.Vector2(); // (x, z) do topo do "tronco"
const centroDaCurvaturaAtual = new THREE.Vector2();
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
}

// Chamar quando o enquadramento mudar (ex.: da tela de início para a fase):
// a câmera faz a viagem devagar e depois volta a ser ágil.
export function comecarTransicaoDeCamera() {
  suavidadeAtual = SUAVIDADE_NA_TRANSICAO;
}

// Enquadramento de jogo seguindo o jogador
export function enquadrarJogador(camera, posicaoDoJogador, segundosDesdeUltimoQuadro) {
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro) * (1 - APROXIMACAO_NO_PULO.sozinho * zoomDoPulo);
  // As distâncias crescem juntas com o zoom, então o ângulo da câmera quase não muda
  posicaoDesejada.set(
    posicaoDoJogador.x,
    posicaoDoJogador.y + ALTURA_ACIMA * distancia,
    posicaoDoJogador.z + DISTANCIA_ATRAS * distancia
  );
  alvoDesejado.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_ALVO, posicaoDoJogador.z - MIRA_A_FRENTE * distancia);
  // O "topo do tronco" fica onde está o jogador, para ele estar sempre na parte reta
  centroDaCurvaturaDesejado.set(posicaoDoJogador.x, posicaoDoJogador.z);
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Põe "outraCamera" onde a do jogo vai parar quando só segue o jogador (versão 1.0.63, marNaTela.js)
export function porCameraNoEnquadramentoDoJogo(outraCamera, posicaoDoJogador) {
  const { x, y, z } = posicaoDoJogador;
  outraCamera.position.set(x, y + ALTURA_ACIMA, z + DISTANCIA_ATRAS);
  outraCamera.lookAt(x, y + ALTURA_DO_ALVO, z - MIRA_A_FRENTE);
  outraCamera.updateMatrixWorld();
}

// Tela de início (versão 1.0.3): perto do macaquinho, do mesmo lado da câmera da fase (+z),
// um pouco acima do rosto. Como a câmera da fase também fica em +z, o afastamento ao tocar é
// um movimento só, para trás e para cima.
export function enquadrarRostoDoJogador(camera, posicaoDoJogador, segundosDesdeUltimoQuadro) {
  posicaoDesejada.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_ACIMA_NO_INICIO, posicaoDoJogador.z + DISTANCIA_NA_FRENTE_NO_INICIO);
  alvoDesejado.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_ALVO_NO_INICIO, posicaoDoJogador.z);
  centroDaCurvaturaDesejado.set(posicaoDoJogador.x, posicaoDoJogador.z);
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Onde a câmera da tela de início fica e para onde olha (a cutscene de abertura termina ali)
export function medirEnquadramentoDoRosto(posicaoDoJogador, saidaDaCamera, saidaDoAlvo) {
  saidaDaCamera.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_ACIMA_NO_INICIO, posicaoDoJogador.z + DISTANCIA_NA_FRENTE_NO_INICIO);
  saidaDoAlvo.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_ALVO_NO_INICIO, posicaoDoJogador.z);
}

// Cutscene de abertura (versão 1.0.27): a câmera vai exatamente onde a cena manda (sem deslizar);
// o chão curva em volta do ponto que ela olha
export function enquadrarLivre(camera, posicao, alvo, segundosDesdeUltimoQuadro) {
  posicaoDesejada.copy(posicao);
  alvoDesejado.copy(alvo);
  centroDaCurvaturaDesejado.set(alvo.x, alvo.z);
  precisaPularDireto = true;
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Em casa (versão 1.0.53): parada, de frente para uma parte da ilha; o centro muda quando se desliza
const RAPIDEZ_EM_CASA = 1.5; // em relação ao tempo do jogo
export function enquadrarParteDeCasa(camera, x, segundosDesdeUltimoQuadro) {
  posicaoDesejada.set(x, 6.2, 9.2);
  alvoDesejado.set(x, 0.9, -1.7);
  centroDaCurvaturaDesejado.set(x, 0);
  moverCamera(camera, segundosDesdeUltimoQuadro * RAPIDEZ_EM_CASA);
}
// Dentro da casa (maior desde a versão 1.0.62): segue o macaquinho, sem mostrar o lado de fora das
// paredes. Quanto mais estreita a tela, mais longe
const MEIA_LARGURA_DO_QUARTO_NA_TELA = 3;
const LIMITES_DA_CAMERA_NO_QUARTO = { x: 1.9, tras: -1.4, frente: 0.9 };
export function enquadrarQuarto(camera, posicaoDoJogador, segundosDesdeUltimoQuadro) {
  const distancia = MEIA_LARGURA_DO_QUARTO_NA_TELA / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  const x = THREE.MathUtils.clamp(posicaoDoJogador.x, -LIMITES_DA_CAMERA_NO_QUARTO.x, LIMITES_DA_CAMERA_NO_QUARTO.x);
  const z = THREE.MathUtils.clamp(posicaoDoJogador.z - 0.8, LIMITES_DA_CAMERA_NO_QUARTO.tras, LIMITES_DA_CAMERA_NO_QUARTO.frente);
  posicaoDesejada.set(x, 1 + distancia * 0.5, z + distancia * 0.87);
  alvoDesejado.set(x, 1, z);
  centroDaCurvaturaDesejado.set(posicaoDoJogador.x, posicaoDoJogador.z);
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Arrumando os enfeites (versão 1.0.56): mais de cima, para ver a grade. A loja ocupa a parte de baixo da
// tela, então tudo sobe: parteCoberta é quanto da altura ela tapa (0 a 1)
function subirEnquadramento(camera, parteCoberta) {
  const distancia = posicaoDesejada.distanceTo(alvoDesejado);
  const inclinacao = (posicaoDesejada.y - alvoDesejado.y) / distancia;
  const descida = (parteCoberta * distancia * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / Math.sqrt(1 - inclinacao * inclinacao);
  posicaoDesejada.y -= descida;
  alvoDesejado.y -= descida;
}
export function enquadrarIlhaAoArrumar(camera, x, parteCoberta, segundosDesdeUltimoQuadro) {
  posicaoDesejada.set(x, 13.5, 8.9);
  alvoDesejado.set(x, 0, -2.1);
  subirEnquadramento(camera, parteCoberta);
  centroDaCurvaturaDesejado.set(x, 0);
  moverCamera(camera, segundosDesdeUltimoQuadro);
}
export function enquadrarQuartoAoArrumar(camera, x, parteCoberta, segundosDesdeUltimoQuadro) {
  const distancia = MEIA_LARGURA_DO_QUARTO_NA_TELA / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  posicaoDesejada.set(x, 1.7 + distancia * 0.86, distancia * 0.92 - 1);
  alvoDesejado.set(x, 1.7, -1);
  subirEnquadramento(camera, parteCoberta);
  centroDaCurvaturaDesejado.set(x, -1);
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Loja da decoração (versão 1.0.46): desliza até um lugar da ilha. O lugar fica na metade de cima da
// tela, porque a loja ocupa a de baixo.
const ALTURA_DA_CAMERA_NA_LOJA = 0.5; // vezes a distância
const MIRA_ABAIXO_NA_LOJA = 0.17; // idem
export function enquadrarNaLoja(camera, x, y, z, distancia, giro, segundosDesdeUltimoQuadro) {
  posicaoDesejada.set(x + Math.sin(giro) * distancia, y + distancia * ALTURA_DA_CAMERA_NA_LOJA, z + Math.cos(giro) * distancia);
  alvoDesejado.set(x, y - distancia * MIRA_ABAIXO_NA_LOJA, z);
  centroDaCurvaturaDesejado.set(x, z);
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Comemoração da captura (versão 1.0.10, comemoracaoDaCaptura.js): aproximacao vai de 0 (lugar de
// jogo) a 1 (perto, um pouco acima, mirando o macaquinho e o bicho erguido)
const DISTANCIA_NA_COMEMORACAO = 4.2;
const ALTURA_NA_COMEMORACAO = 2.6;
const ALTURA_DO_ALVO_NA_COMEMORACAO = 1.4;
export function enquadrarComemoracao(camera, posicaoDoJogador, aproximacao, segundosDesdeUltimoQuadro) {
  const distancia = suavizarZoom(segundosDesdeUltimoQuadro);
  const misturar = (longe, perto) => longe + (perto - longe) * aproximacao;
  posicaoDesejada.set(
    posicaoDoJogador.x,
    posicaoDoJogador.y + misturar(ALTURA_ACIMA * distancia, ALTURA_NA_COMEMORACAO),
    posicaoDoJogador.z + misturar(DISTANCIA_ATRAS * distancia, DISTANCIA_NA_COMEMORACAO)
  );
  alvoDesejado.set(
    posicaoDoJogador.x,
    posicaoDoJogador.y + misturar(ALTURA_DO_ALVO, ALTURA_DO_ALVO_NA_COMEMORACAO),
    posicaoDoJogador.z + misturar(-MIRA_A_FRENTE * distancia, 0)
  );
  centroDaCurvaturaDesejado.set(posicaoDoJogador.x, posicaoDoJogador.z);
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
  const misturar = (longe, perto) => longe + (perto - longe) * foco;
  const meioX = misturar(posicaoDoJogador.x, centroX);
  const meioY = misturar(posicaoDoJogador.y, centroY);
  const meioZ = misturar(posicaoDoJogador.z, centroZ);
  const distanciaPerto = DISTANCIA_NA_APRESENTACAO * aproximacao * tamanho;
  const atrasX = misturar(0, Math.sin(giro) * distanciaPerto);
  const atrasZ = misturar(DISTANCIA_ATRAS * distancia, Math.cos(giro) * distanciaPerto);
  posicaoDesejada.set(
    meioX + atrasX,
    meioY + misturar(ALTURA_ACIMA * distancia, (ehDasIlhas ? ALTURA_NAS_ILHAS : ALTURA_NA_APRESENTACAO) * tamanho),
    meioZ + atrasZ
  );
  alvoDesejado.set(
    meioX,
    meioY + misturar(ALTURA_DO_ALVO, (ehDasIlhas ? ALTURA_DO_ALVO_NAS_ILHAS : ALTURA_DO_ALVO_NA_APRESENTACAO) * tamanho),
    meioZ + misturar(-MIRA_A_FRENTE * distancia, 0)
  );
  centroDaCurvaturaDesejado.set(meioX, meioZ);
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// O chefe, a gaiola ou o alvo da mira automática: enquadra o jogador e o
// alvo juntos. A câmera olha para o meio dos dois e se afasta conforme a distância entre
// eles, para os dois caberem na tela (em retrato a tela é estreita, então a distância para
// os lados pesa mais). O tamanho do alvo (raio) entra na folga, para o chefe grande caber.
// A pinça só vale enquanto os dois ainda cabem: nunca corta o alvo para fora da tela.
const MEIA_LARGURA_VISIVEL = 2.3; // metros visíveis para cada lado, na distância normal
const MEIA_PROFUNDIDADE_VISIVEL = 4.5; // metros visíveis para frente/trás, na distância normal
const FOLGA_NAS_BORDAS_NA_MIRA = 0.9; // metros em volta dos dois: perto, a câmera quase não recua
const AFASTAMENTO_MAXIMO_DA_MIRA = 2.2;
// Chefe tonto (versão 1.0.58, pedido do dono: "dê um zoom enquanto o personagem se aproxima do chefe
// pra mostrar ele apanhando"): a câmera desce e chega perto conforme a distância entre os dois, e
// gira um pouco para o macaquinho não tapar a cara do chefe.
const ZOOM_COMECA = 9; // metros entre o jogador e o corpo do chefe (5,5 até a versão 1.0.60)
const ZOOM_CHEIO = 2.5; // (era 1,4)
// Bem mais perto desde a versão 1.0.61 (pedido do dono): eram 4,4 + 1,6 por metro de raio + 0,8
const PERTO_DO_CHEFE = { base: 2.5, porRaio: 1.1, porSeparacao: 0.95 };
const RAPIDEZ_DO_ZOOM_NO_CHEFE = 4; // por segundo
const GIRO_NO_CHEFE = 0.55; // radianos: pouco, para o dedo continuar indo para o lado certo
let zoomNoChefe = 0; // 0 = câmera normal, 1 = perto
let ladoDoGiro = 1;
function aproximarDoChefe(posicaoDoJogador, alvoX, alvoZ, raio) {
  const deX = posicaoDoJogador.x - alvoX;
  const deZ = posicaoDoJogador.z - alvoZ;
  const separacao = Math.hypot(deX, deZ) || 0.001;
  // Para o lado que separa os dois na tela; quase em linha, fica no lado em que já estava
  if (Math.abs(deX) > separacao * 0.25) ladoDoGiro = -Math.sign(deX);
  const giro = (GIRO_NO_CHEFE * ladoDoGiro * deZ) / separacao;
  const distancia = PERTO_DO_CHEFE.base + raio * PERTO_DO_CHEFE.porRaio + separacao * PERTO_DO_CHEFE.porSeparacao;
  const meioX = alvoX + deX * 0.5;
  const meioZ = alvoZ + deZ * 0.5;
  // O macaquinho do outro lado: a câmera sobe, para o corpo do chefe não tampar ele
  const atrasDoChefe = THREE.MathUtils.smoothstep(-deZ / separacao, -0.5, 0.5);
  const paraTras = distancia * (0.84 - atrasDoChefe * 0.3);
  posicaoPerto.set(meioX + Math.sin(giro) * paraTras, posicaoDoJogador.y + 0.9 + distancia * (0.54 + atrasDoChefe * 0.42), meioZ + Math.cos(giro) * paraTras);
  alvoPerto.set(meioX, posicaoDoJogador.y + 0.5 + raio * 0.35, meioZ);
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
  const afastamentoPelosLados = (Math.abs(alvoX - posicaoDoJogador.x) / 2 + folga) / MEIA_LARGURA_VISIVEL;
  const afastamentoPelaFrente = (Math.abs(alvoZ - posicaoDoJogador.z) / 2 + folga) / MEIA_PROFUNDIDADE_VISIVEL;
  const afastamentoParaCaber = Math.min(AFASTAMENTO_MAXIMO_DA_MIRA, Math.max(afastamentoPelosLados, afastamentoPelaFrente));
  const afastamento = Math.max(distancia, afastamentoParaCaber) * (1 - APROXIMACAO_NO_PULO.comAlvo * zoomDoPulo);
  posicaoDesejada.set(meioX, posicaoDoJogador.y + ALTURA_ACIMA * afastamento, meioZ + DISTANCIA_ATRAS * afastamento);
  alvoDesejado.set(meioX, posicaoDoJogador.y + ALTURA_DO_ALVO, meioZ);
  const ateOCorpo = Math.hypot(alvoX - posicaoDoJogador.x, alvoZ - posicaoDoJogador.z) - raioDoAlvo;
  const zoomPedido = estaApanhando ? THREE.MathUtils.smoothstep(ZOOM_COMECA - ateOCorpo, 0, ZOOM_COMECA - ZOOM_CHEIO) : 0;
  zoomNoChefe += (zoomPedido - zoomNoChefe) * (1 - Math.exp(-RAPIDEZ_DO_ZOOM_NO_CHEFE * segundosDesdeUltimoQuadro));
  if (zoomNoChefe > 0.001) aproximarDoChefe(posicaoDoJogador, alvoX, alvoZ, raioDoAlvo);
  centroDaCurvaturaDesejado.set(meioX, meioZ);
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// A luta com o Kraken (versão 1.2.8): a câmera fica quase parada atrás do convés, para a cabeça dele e o macaquinho caberem na
// tela em pé. Quanto mais a cabeça sai do mar (subida, em metros), mais ela recua e olha para cima.
const NO_NAVIO = { altura: 7.8, atras: 18, alturaDoAlvo: 4, alvoNaFrente: 4, porSubida: { altura: 0.12, atras: 0.42, alvo: 0.3 } };
const SUBIDA_MENOR = -6.6;
const SEGUE_O_JOGADOR = 0.35; // 1: junto com ele para os lados
export function enquadrarNavio(camera, posicaoDoJogador, centroDoNavio, subida, segundosDesdeUltimoQuadro) {
  const estreita = 1 / THREE.MathUtils.clamp(camera.aspect, 0.8, 1.15); // tela em pé: mais longe
  const distancia = Math.max(0.8, suavizarZoom(segundosDesdeUltimoQuadro)) * (1 - APROXIMACAO_NO_PULO.comAlvo * 0.5 * zoomDoPulo);
  const saiu = subida - SUBIDA_MENOR;
  const x = centroDoNavio.x + (posicaoDoJogador.x - centroDoNavio.x) * SEGUE_O_JOGADOR;
  posicaoDesejada.set(x, (NO_NAVIO.altura + saiu * NO_NAVIO.porSubida.altura) * distancia, centroDoNavio.z + (NO_NAVIO.atras + saiu * NO_NAVIO.porSubida.atras) * estreita * distancia);
  alvoDesejado.set(x, NO_NAVIO.alturaDoAlvo + saiu * NO_NAVIO.porSubida.alvo, centroDoNavio.z - NO_NAVIO.alvoNaFrente);
  centroDaCurvaturaDesejado.set(centroDoNavio.x, centroDoNavio.z - NO_NAVIO.alvoNaFrente); // o convés e a cabeça ficam quase retos
  moverCamera(camera, segundosDesdeUltimoQuadro);
}

// Leva a câmera uma fração do caminho até o enquadramento pedido
function moverCamera(camera, segundosDesdeUltimoQuadro) {
  if (precisaPularDireto) {
    posicaoAtual.copy(posicaoDesejada);
    alvoAtual.copy(alvoDesejado);
    centroDaCurvaturaAtual.copy(centroDaCurvaturaDesejado);
    precisaPularDireto = false;
  }

  suavidadeAtual += (SUAVIDADE_NO_JOGO - suavidadeAtual) * Math.min(1, RAPIDEZ_PARA_VOLTAR_A_SER_AGIL * segundosDesdeUltimoQuadro);
  const fracao = 1 - Math.exp(-suavidadeAtual * segundosDesdeUltimoQuadro);
  posicaoAtual.lerp(posicaoDesejada, fracao);
  alvoAtual.lerp(alvoDesejado, fracao);
  centroDaCurvaturaAtual.lerp(centroDaCurvaturaDesejado, fracao);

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
}

// A neblina é medida a partir da câmera. Quando a câmera se afasta (zoom) ou chega perto
// (tela de início), a neblina acompanha, para o lugar ficar igualmente visível.
// Recebe as distâncias da neblina com a câmera na distância normal de jogo.
export function ajustarNeblinaACamera(neblina, inicioBase, fimBase) {
  const diferencaDeDistancia = posicaoAtual.distanceTo(alvoAtual) - DISTANCIA_PADRAO_DA_CAMERA;
  neblina.near = Math.max(1, inicioBase + diferencaDeDistancia);
  neblina.far = fimBase + diferencaDeDistancia;
}
