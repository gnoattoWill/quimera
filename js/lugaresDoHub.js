// Lugares do HUB (GDD 3.1): o acampamento é dividido em lugares fixos, um por tela, em CÍRCULO
// em volta da fogueira. Arrastar o dedo para os lados gira a câmera até o lugar vizinho
// (do último volta ao primeiro). Desde a versão 1.0.1 (decisão do dono) são só dois lugares:
// - Tenda-laboratório: os 3 tanques (hub.js) dentro de uma tenda grande (o Baú de armas saiu);
// - Poleiro da harpia: o Quadro de missões num poste, com a águia-harpia pousada em cima.
// O lugar do Ferreiro e do Cozinheiro saiu na versão 1.0.1, junto com os dois NPCs.
// Entre os lugares ficam barraquinhas e varais de enfeite.
//
// Os lugares se dividem por igual no círculo: organizarLugares() calcula os ângulos uma vez,
// gira o cenário de cada lugar e põe os NPCs no lugar.
//
// Geometria: cada lugar tem um ângulo. "frente" é a direção do centro até o lugar, no chão.
// - a câmera fica atrás do centro, olhando para a frente do lugar;
// - o personagem fica no meio, a RAIO_DO_PERSONAGEM do centro, de frente para a câmera;
// - o NPC fica mais longe, de um lado; o cenário de cada lugar fica atrás dele.
import * as THREE from 'three';
import { criarNpc } from './npcs.js';
import { anelRedondo, anelChanfrado, criarPecaPorAneis, criarFolha } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { juntarPecasParadas } from './juntarPecas.js';

// Ordem do círculo: cada lugar fica à DIREITA do anterior (ângulo maior = mais para a direita).
// angulo: muda em organizarLugares (posição no círculo × ângulo entre os lugares que aparecem).
// ladoDoNpc: -1 o NPC fica à esquerda do personagem, 1 à direita.
export const LUGARES_DO_HUB = [
  { id: 'tendaLaboratorio', nome: 'Tenda-laboratório', npcs: [], ladoDoNpc: -1, angulo: 0 },
  { id: 'poleiro', nome: 'Poleiro da harpia', npcs: ['quadroDeMissoes'], ladoDoNpc: 1, angulo: 0 },
];
export const INDICE_DOS_TANQUES = 0; // a tenda com os tanques fica em -z (hub.js), ângulo 0 (sempre a 1ª)
export const INDICE_DO_POLEIRO = 1;

// Índices (em LUGARES_DO_HUB) dos lugares, na ordem do círculo (hoje, todos).
// A posição de um lugar nesta lista é a posição dele no círculo.
export const lugaresVisiveis = LUGARES_DO_HUB.map((lugar, indice) => indice);

// Ângulo entre dois lugares vizinhos que aparecem (com 2 lugares, 180°; com 4, 90°)
export function obterAnguloEntreLugares() {
  return (Math.PI * 2) / lugaresVisiveis.length;
}

// Distâncias a partir do centro do HUB, em metros
export const RAIO_DO_PERSONAGEM = 4.2;
const RAIO_DOS_NPCS = 6.0;
const AFASTAMENTO_DOS_NPCS_PARA_O_LADO = 1.5;
const RAIO_DA_CAMERA = -2.4; // negativo: atrás do centro
const ALTURA_DA_CAMERA = 2.6;
const ALTURA_DO_ALVO_DA_CAMERA = 1.2;

// Direção do centro até o lugar (no chão). Ângulo 0 = para -z (onde ficam os tanques).
export function calcularFrente(angulo) {
  return { x: Math.sin(angulo), z: -Math.cos(angulo) };
}

// Ponto a "raio" metros do centro, na direção do ângulo, mais "lado" metros para a direita
// (direita de quem olha do centro para o lugar)
function calcularPonto(angulo, raio, lado, alvo) {
  const frenteX = Math.sin(angulo);
  const frenteZ = -Math.cos(angulo);
  // direita = frente girada 90° no chão
  return alvo.set(frenteX * raio - frenteZ * lado, alvo.y, frenteZ * raio + frenteX * lado);
}

export function calcularPosicaoDoPersonagem(angulo, alvo) {
  alvo.y = 0;
  return calcularPonto(angulo, RAIO_DO_PERSONAGEM, 0, alvo);
}

// Ângulo do corpo (rotation.y) para olhar para o centro do HUB, onde está a câmera
export function calcularAnguloDeFrenteParaACamera(angulo) {
  const frente = calcularFrente(angulo);
  return Math.atan2(-frente.x, -frente.z);
}

export function calcularPontoDeVista(angulo, posicaoDaCamera, alvoDaCamera) {
  posicaoDaCamera.y = ALTURA_DA_CAMERA;
  calcularPonto(angulo, RAIO_DA_CAMERA, 0, posicaoDaCamera);
  alvoDaCamera.y = ALTURA_DO_ALVO_DA_CAMERA;
  calcularPonto(angulo, RAIO_DO_PERSONAGEM, 0, alvoDaCamera);
}

// Cria os NPCs e o cenário de cada lugar. Devolve, por lugar, a lista dos NPCs:
// [[], [npc]]. Cada NPC ganha "lado" (-1 esquerda, 1 direita). O cenário de cada lugar fica
// num grupo montado no ângulo 0 e girado até o ângulo do lugar (lugar.cenario).
let enfeitesEntreOsLugares = [];
let npcsDeTodosOsLugares = [];

export function criarLugaresDoHub(cena) {
  npcsDeTodosOsLugares = LUGARES_DO_HUB.map((lugar) => lugar.npcs.map((idDoNpc) => {
    const npc = criarNpc(idDoNpc);
    npc.lado = lugar.ladoDoNpc;
    cena.add(npc.modelo);
    return npc;
  }));
  const criadoresDoCenario = {
    tendaLaboratorio: criarCenarioDaTendaLaboratorio,
    poleiro: criarCenarioDoPoleiro,
  };
  for (const lugar of LUGARES_DO_HUB) {
    lugar.cenario = new THREE.Group();
    criadoresDoCenario[lugar.id]?.(lugar.cenario, 0);
    juntarPecasParadas(lugar.cenario);
    cena.add(lugar.cenario);
  }
  enfeitesEntreOsLugares = criarEnfeitesEntreOsLugares(cena);
  organizarLugares();
  return npcsDeTodosOsLugares;
}

// Divide o círculo entre os lugares e põe cenário, NPCs e enfeites no lugar. Chamada uma vez,
// ao criar o HUB (a liberação aos poucos dos NPCs saiu na versão 1.0.1).
function organizarLugares() {
  const anguloEntreLugares = obterAnguloEntreLugares();
  const ponto = new THREE.Vector3();
  lugaresVisiveis.forEach((indiceDoLugar, posicaoNoCirculo) => {
    const lugar = LUGARES_DO_HUB[indiceDoLugar];
    lugar.angulo = posicaoNoCirculo * anguloEntreLugares;
    lugar.cenario.rotation.y = -lugar.angulo; // o cenário foi montado no ângulo 0
    for (const npc of npcsDeTodosOsLugares[indiceDoLugar]) {
      calcularPonto(lugar.angulo, RAIO_DOS_NPCS, npc.lado * AFASTAMENTO_DOS_NPCS_PARA_O_LADO, ponto);
      npc.modelo.position.set(ponto.x, 0, ponto.z);
      // Olha para a câmera, virado um pouquinho para o meio do lugar
      npc.modelo.rotation.y = calcularAnguloDeFrenteParaACamera(lugar.angulo) - npc.lado * 0.25;
    }
  });

  // Uma barraquinha de enfeite no meio do caminho entre cada par de lugares vizinhos
  enfeitesEntreOsLugares.forEach((enfeite, indice) => {
    enfeite.visible = indice < lugaresVisiveis.length;
    if (enfeite.visible) colocarNoLugar(enfeite, (indice + 0.5) * anguloEntreLugares, 9.4, 0);
  });
}

// ---------- Cenário do acampamento ----------
// Peças facetadas com 2 tons de toon e contorno preto (MODELAGEM.md). Lonas e toldos são cascas
// abertas (vistas por dentro também), então ficam sem contorno: o casco preto taparia o lado de dentro.
// No fim de cada lugar, juntarPecasParadas junta as peças de mesmo material (menos desenhos por quadro).

const OPCOES_DO_CENARIO = { usarCurvatura: true };

// Coloca um objeto no lugar: raio a partir do centro, lado para a direita, virado para o centro
function colocarNoLugar(objeto, angulo, raio, lado) {
  const ponto = calcularPonto(angulo, raio, lado, new THREE.Vector3());
  objeto.position.set(ponto.x, objeto.position.y, ponto.z);
  objeto.rotation.y = calcularAnguloDeFrenteParaACamera(angulo);
}

// Caixa chanfrada com a base em y = 0 (medidas inteiras, não metades)
function criarBloco(largura, altura, profundidade, chanfro = 0.05) {
  const anel = anelChanfrado(largura / 2, profundidade / 2, chanfro);
  return criarPecaPorAneis([{ y: 0, pontos: anel }, { y: altura, pontos: anel }]);
}

// Peça sólida com contorno preto, no ponto dado do grupo
function adicionarPeca(pai, nome, criarGeometria, cor, posicaoX = 0, posicaoY = 0, posicaoZ = 0, brilho = 0x000000, contorno = CONTORNO_DO_CORPO) {
  adicionarPecaComContorno(pai, nome, criarGeometria, obterMaterial(cor, OPCOES_DO_CENARIO, { brilho }), OPCOES_DO_CENARIO, contorno, posicaoX, posicaoY, posicaoZ);
}

// Peça sem contorno (lonas, cascas abertas, chamas)
function adicionarCasca(pai, geometria, cor, posicaoX = 0, posicaoY = 0, posicaoZ = 0, brilho = 0x000000) {
  const casca = new THREE.Mesh(geometria, obterMaterial(cor, OPCOES_DO_CENARIO, { brilho }));
  casca.position.set(posicaoX, posicaoY, posicaoZ);
  pai.add(casca);
  return casca;
}

const criarBarril = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.3, 0.3) },
  { y: 0.4, pontos: anelRedondo(8, 0.36, 0.36) },
  { y: 0.8, pontos: anelRedondo(8, 0.3, 0.3) },
]);

const criarCaixote = () => criarBloco(0.7, 0.6, 0.6, 0.04);

// Lampião (latão e vidro aceso), com a base em y = 0
function adicionarLampiao(pai, posicaoX, posicaoY, posicaoZ) {
  adicionarPeca(pai, 'hub-lampiao', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(6, 0.1, 0.1) },
    { y: 0.05, pontos: anelRedondo(6, 0.1, 0.1) },
    { y: 0.06, pontos: anelRedondo(6, 0.08, 0.08) },
    { y: 0.26, pontos: anelRedondo(6, 0.08, 0.08) },
    { y: 0.27, pontos: anelRedondo(6, 0.11, 0.11) },
    { y: 0.36, pontos: [[0, 0]] },
  ]), 0xc8963a, posicaoX, posicaoY, posicaoZ, 0x000000, CONTORNO_DOS_DETALHES);
  adicionarCasca(pai, criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(6, 0.085, 0.085) },
    { y: 0.19, pontos: anelRedondo(6, 0.085, 0.085) },
  ]), 0xffd070, posicaoX, posicaoY + 0.065, posicaoZ, 0xffa020);
}

// Bandeirolas: triângulos pendurados ao longo de uma linha (de inicio até fim, pontos [x, y, z])
function adicionarBandeirolas(pai, inicio, fim, quantidade, cores) {
  for (let i = 0; i < quantidade; i++) {
    const comeco = (i + 0.1) / quantidade;
    const final = (i + 0.9) / quantidade;
    const pontoEm = (fracao) => inicio.map((valor, eixo) => valor + (fim[eixo] - valor) * fracao);
    const pontaDeCima1 = pontoEm(comeco);
    const pontaDeCima2 = pontoEm(final);
    const pontaDeBaixo = pontoEm((comeco + final) / 2);
    pontaDeBaixo[1] -= 0.28;
    adicionarCasca(pai, criarFolha([pontaDeCima1, pontaDeCima2, pontaDeBaixo]), cores[i % cores.length]);
  }
}

// Tenda-laboratório (versão 0.19.16, no lugar da carroça): um pavilhão grande de lona listrada
// sobre os 3 tanques (hub.js, em x = -2,5, 0 e 2,5; z = -8). Fundo e lados fechados, frente
// aberta com as cortinas amarradas nos cantos, sanefa (franja de lona) na beira, 2 mastros
// que furam a cumeeira com flâmulas, bandeirolas entre eles e lampiões nos postes da frente.
// Montada com a frente em +z, no ângulo 0 (os tanques nunca saem de lá).
function criarCenarioDaTendaLaboratorio(grupo, angulo) {
  const tenda = new THREE.Group();
  const madeira = 0x7a5432;
  const madeiraEscura = 0x5a3a22;
  const lona = 0xe8dcc0;
  const listra = 0xa04a3a;
  const metadeDaLargura = 4.6;
  const frente = 2.2;
  const fundo = -2.4;
  const alturaDaBeira = 3.7;
  const alturaDaCumeeira = 5.2;
  const zDaCumeeira = -0.3;
  const sobra = 0.3; // o telhado passa um pouco das paredes
  // Paredes: fundo e os 2 lados (pentágonos até a cumeeira)
  adicionarCasca(tenda, criarFolha([
    [-metadeDaLargura, 0, fundo], [metadeDaLargura, 0, fundo], [metadeDaLargura, alturaDaBeira, fundo], [-metadeDaLargura, alturaDaBeira, fundo],
  ]), lona);
  for (const lado of [-1, 1]) {
    const x = lado * metadeDaLargura;
    adicionarCasca(tenda, criarFolha([
      [x, 0, fundo], [x, alturaDaBeira, fundo], [x, alturaDaCumeeira, zDaCumeeira], [x, alturaDaBeira, frente], [x, 0, frente],
    ]), lona);
  }
  // Telhado em gomos listrados (lona e vermelho), dos 2 lados da cumeeira
  const gomos = 8;
  for (let i = 0; i < gomos; i++) {
    const x0 = -metadeDaLargura - sobra + ((metadeDaLargura + sobra) * 2 * i) / gomos;
    const x1 = -metadeDaLargura - sobra + ((metadeDaLargura + sobra) * 2 * (i + 1)) / gomos;
    const cor = i % 2 === 0 ? lona : listra;
    for (const [zDaBeira, alturaDaPonta] of [[frente + sobra, alturaDaBeira - 0.15], [fundo - sobra, alturaDaBeira - 0.15]]) {
      adicionarCasca(tenda, criarFolha([
        [x0, alturaDaPonta, zDaBeira], [x1, alturaDaPonta, zDaBeira], [x1, alturaDaCumeeira, zDaCumeeira], [x0, alturaDaCumeeira, zDaCumeeira],
      ]), cor);
    }
  }
  // Sanefa: franja de pontas na beira da frente, alternando as cores
  adicionarBandeirolas(tenda, [-metadeDaLargura - sobra, alturaDaBeira - 0.12, frente + sobra + 0.01], [metadeDaLargura + sobra, alturaDaBeira - 0.12, frente + sobra + 0.01], 14, [listra, lona]);
  // Postes dos cantos da frente, com as cortinas amarradas e um lampião em cada
  for (const lado of [-1, 1]) {
    const x = lado * (metadeDaLargura - 0.05);
    adicionarPeca(tenda, 'hub-posteDaTenda', () => criarBloco(0.14, alturaDaBeira, 0.14, 0.02), madeiraEscura, x, 0, frente);
    adicionarCasca(tenda, criarFolha([
      [x, alturaDaBeira - 0.1, frente + 0.08], [x - lado * 1.3, alturaDaBeira - 0.1, frente + 0.08], [x - lado * 0.1, 1.2, frente + 0.12], [x, 0.9, frente + 0.1],
    ]), lona);
    adicionarCasca(tenda, criarFolha([
      [x - lado * 0.05, 1.35, frente + 0.14], [x - lado * 0.35, 1.25, frente + 0.14], [x - lado * 0.3, 1.1, frente + 0.14], [x - lado * 0.02, 1.2, frente + 0.14],
    ]), listra);
    adicionarLampiao(tenda, x + lado * 0.15, 2.4, frente + 0.12);
  }
  // Mastros que furam a cumeeira, com flâmulas no alto e bandeirolas entre eles
  const alturaDoMastro = 6.4;
  for (const lado of [-1, 1]) {
    const x = lado * 2.5;
    adicionarPeca(tenda, 'hub-mastroDaTenda', () => criarBloco(0.16, alturaDoMastro, 0.16, 0.03), madeiraEscura, x, 0, zDaCumeeira);
    adicionarCasca(tenda, criarFolha([
      [x, alturaDoMastro - 0.05, zDaCumeeira], [x, alturaDoMastro - 0.4, zDaCumeeira], [x + 1.0, alturaDoMastro - 0.2, zDaCumeeira],
    ]), lado < 0 ? listra : 0xd0a030);
  }
  adicionarBandeirolas(tenda, [-2.5, alturaDoMastro - 0.5, zDaCumeeira], [2.5, alturaDoMastro - 0.5, zDaCumeeira], 8, [0xd0a030, listra, 0x3a7a8a]);
  // Tapete grande embaixo dos tanques
  adicionarCasca(tenda, criarBloco(8.4, 0.03, 3.8, 0.12), 0x3a2028, 0, 0.02, -0.1);
  adicionarCasca(tenda, criarBloco(7.8, 0.035, 3.2, 0.12), 0x7a3a34, 0, 0.02, -0.1);
  colocarNoLugar(tenda, angulo, 8.0, 0);
  grupo.add(tenda);

  // Caixotes e barril do lado da tenda
  const cargas = new THREE.Group();
  adicionarPeca(cargas, 'hub-caixote', criarCaixote, 0x9a7040, 0, 0, 0);
  adicionarPeca(cargas, 'hub-caixote', criarCaixote, 0x8a6030, 0.1, 0.6, 0.05);
  adicionarPeca(cargas, 'hub-barril', criarBarril, madeira, 0.9, 0, 0.3);
  colocarNoLugar(cargas, angulo, 6.6, -4.9);
  grupo.add(cargas);
}

// Poleiro da harpia: o poste com o Quadro e a harpia é o próprio NPC (npcs.js). Em volta,
// um poste de lampião, caixotes e um ninho de galhos no chão.
function criarCenarioDoPoleiro(grupo, angulo) {
  const postes = new THREE.Group();
  adicionarPeca(postes, 'hub-posteDoLampiao', () => criarBloco(0.12, 2.2, 0.12, 0.02), 0x5a3a22, 0, 0, 0);
  adicionarPeca(postes, 'hub-bracoDoLampiao', () => criarBloco(0.5, 0.08, 0.08, 0.02), 0x5a3a22, 0.22, 2.1, 0);
  adicionarLampiao(postes, 0.42, 1.72, 0);
  colocarNoLugar(postes, angulo, 7.4, -2.0);
  grupo.add(postes);

  const cargas = new THREE.Group();
  adicionarPeca(cargas, 'hub-caixote', criarCaixote, 0x9a7040, 0, 0, 0);
  adicionarPeca(cargas, 'hub-barril', criarBarril, 0x7a5432, -0.8, 0, -0.2);
  colocarNoLugar(cargas, angulo, 8.6, -1.0);
  grupo.add(cargas);

  // Ninho: anel baixo de galhos trançados com penas no meio
  const ninho = new THREE.Group();
  adicionarPeca(ninho, 'hub-ninho', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(9, 0.7, 0.7) },
    { y: 0.25, pontos: anelRedondo(9, 0.85, 0.85) },
    { y: 0.32, pontos: anelRedondo(9, 0.6, 0.6) },
    { y: 0.15, pontos: anelRedondo(9, 0.45, 0.45) },
  ]), 0x6a4a2a);
  colocarNoLugar(ninho, angulo, 8.4, 2.6);
  grupo.add(ninho);
}

// Enfeites entre os lugares: uma barraquinha cônica, um varal com panos e um barril.
// Uma por lugar; organizarLugares põe cada uma no lugar certo e esconde as que sobram.
const CORES_DAS_BARRAQUINHAS = [0xc8a070, 0x8a6a8a, 0xa05a3a, 0x7a8a6a];
function criarEnfeitesEntreOsLugares(cena) {
  return LUGARES_DO_HUB.map((lugar, indice) => {
    const enfeite = new THREE.Group();
    const cor = CORES_DAS_BARRAQUINHAS[indice % CORES_DAS_BARRAQUINHAS.length];
    adicionarPeca(enfeite, 'hub-barraquinha', () => criarPecaPorAneis([
      { y: 0, pontos: anelRedondo(6, 1.2, 1.2) },
      { y: 0.5, pontos: anelRedondo(6, 1.05, 1.05) },
      { y: 2.1, pontos: [[0, 0]] },
    ]), cor, 0, 0, -0.4);
    // Porta: um triângulo escuro na frente
    adicionarCasca(enfeite, criarFolha([[-0.35, 0.02, 0.73], [0.35, 0.02, 0.73], [0, 1.1, 0.58]]), 0x2a1a20);
    adicionarPeca(enfeite, 'hub-pontaDaBarraquinha', () => criarBloco(0.06, 0.45, 0.06, 0.01), 0x5a3a22, 0, 2.0, -0.4);
    // Varal: duas varas, a corda e três panos pendurados
    for (const lado of [-1, 1]) {
      adicionarPeca(enfeite, 'hub-varaDoVaral', () => criarBloco(0.08, 1.9, 0.08, 0.015), 0x6a4428, lado * 1.0 + 2.0, 0, 0.6);
    }
    adicionarCasca(enfeite, criarBloco(2.0, 0.03, 0.03, 0.005), 0x2a1a14, 2.0, 1.82, 0.6);
    const coresDosPanos = [0xe8e0c8, 0xb0303a, 0x4a6a9a];
    coresDosPanos.forEach((corDoPano, indiceDoPano) => {
      adicionarCasca(enfeite, criarBloco(0.42, 0.6, 0.02, 0.005), corDoPano, 1.4 + indiceDoPano * 0.6, 1.22 + (indiceDoPano % 2) * 0.08, 0.6);
    });
    adicionarPeca(enfeite, 'hub-barril', criarBarril, 0x7a5432, -1.6, 0, 0.5);
    juntarPecasParadas(enfeite);
    cena.add(enfeite);
    return enfeite;
  });
}
