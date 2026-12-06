// Lugares do HUB (GDD 3.1): o HUB é dividido em lugares fixos, um por tela, em CÍRCULO
// em volta do centro do laboratório. Arrastar o dedo para os lados gira a câmera até o lugar
// vizinho (do último volta ao primeiro). Os Tanques não têm NPC; os outros lugares têm 2 (npcs.js).
//
// Geometria: cada lugar tem um ângulo. "frente" é a direção do centro até o lugar, no chão.
// - a câmera fica atrás do centro, olhando para a frente do lugar;
// - o personagem fica no meio, a RAIO_DO_PERSONAGEM do centro, de frente para a câmera;
// - os NPCs ficam mais longe, um de cada lado; o cenário de cada lugar fica atrás deles.
import * as THREE from 'three';
import { criarNpc } from './npcs.js';
import { criarMaterialCurvado } from './curvatura.js';
import { anelRedondo, anelChanfrado, criarPecaPorAneis } from './geometriaFacetada.js';

// Ordem do círculo: cada lugar fica à DIREITA do anterior (ângulo maior = mais para a direita).
// Os ângulos são sempre indice × ANGULO_ENTRE_LUGARES (telaDoHub.js conta com isso).
export const LUGARES_DO_HUB = [
  { id: 'tanques', nome: 'Tanques', npcs: [] },
  { id: 'laboratorio', nome: 'Laboratório', npcs: ['costureira', 'armarioDeBracos'] },
  { id: 'oficina', nome: 'Oficina', npcs: ['ferreiro', 'cozinheiro'] },
  { id: 'portao', nome: 'Portão', npcs: ['quadroDeMissoes', 'contadorDeHistorias'] },
];
export const ANGULO_ENTRE_LUGARES = (Math.PI * 2) / LUGARES_DO_HUB.length;
LUGARES_DO_HUB.forEach((lugar, indice) => { lugar.angulo = indice * ANGULO_ENTRE_LUGARES; });
export const INDICE_DOS_TANQUES = 0; // os tanques ficam em -z (hub.js), ângulo 0
export const INDICE_DO_PORTAO = 3;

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

// Cria os NPCs e o cenário de cada lugar. Devolve, por lugar, a lista dos NPCs
// (cada um com o modelo já posicionado): [[npc, npc], [npc, npc], [npc, npc]].
export function criarLugaresDoHub(cena) {
  const npcsPorLugar = [];
  const ponto = new THREE.Vector3();
  for (const lugar of LUGARES_DO_HUB) {
    const npcsDoLugar = lugar.npcs.map((idDoNpc, indice) => {
      const npc = criarNpc(idDoNpc);
      const lado = indice === 0 ? -AFASTAMENTO_DOS_NPCS_PARA_O_LADO : AFASTAMENTO_DOS_NPCS_PARA_O_LADO;
      calcularPonto(lugar.angulo, RAIO_DOS_NPCS, lado, ponto);
      npc.modelo.position.set(ponto.x, 0, ponto.z);
      // Olha para a câmera, virado um pouquinho para o meio do lugar
      npc.modelo.rotation.y = calcularAnguloDeFrenteParaACamera(lugar.angulo) + (indice === 0 ? 0.25 : -0.25);
      cena.add(npc.modelo);
      return npc;
    });
    npcsPorLugar.push(npcsDoLugar);
  }
  criarCenarioDoLaboratorio(cena, LUGARES_DO_HUB[1].angulo);
  criarCenarioDaOficina(cena, LUGARES_DO_HUB[2].angulo);
  criarCenarioDoPortao(cena, LUGARES_DO_HUB[3].angulo);
  criarColunasEntreOsLugares(cena);
  return npcsPorLugar;
}

// ---------- Cenário (provisório, formas simples) ----------

// Coloca um objeto no lugar: raio a partir do centro, lado para a direita, virado para o centro
function colocarNoLugar(objeto, angulo, raio, lado) {
  const ponto = calcularPonto(angulo, raio, lado, new THREE.Vector3());
  objeto.position.set(ponto.x, objeto.position.y, ponto.z);
  objeto.rotation.y = calcularAnguloDeFrenteParaACamera(angulo);
}

function criarBloco(largura, altura, profundidade, chanfro = 0.05) {
  const anel = anelChanfrado(largura / 2, profundidade / 2, chanfro);
  return criarPecaPorAneis([{ y: 0, pontos: anel }, { y: altura, pontos: anel }]);
}

function criarCenarioDoLaboratorio(cena, angulo) {
  const madeira = criarMaterialCurvado({ color: 0x5a3a24 });
  // Mesa de costura (atrás da Costureira) com um rolo de tecido e um carretel grande
  const mesa = new THREE.Group();
  const tampo = new THREE.Mesh(criarBloco(1.8, 0.1, 0.8), madeira);
  tampo.position.y = 0.85;
  mesa.add(tampo);
  for (const [pernaX, pernaZ] of [[-0.8, -0.32], [0.8, -0.32], [-0.8, 0.32], [0.8, 0.32]]) {
    const perna = new THREE.Mesh(criarBloco(0.1, 0.85, 0.1, 0.02), madeira);
    perna.position.set(pernaX, 0, pernaZ);
    mesa.add(perna);
  }
  const rolo = new THREE.Mesh(criarPecaPorAneis([
    { y: -0.7, pontos: anelRedondo(8, 0.18, 0.18) },
    { y: 0.7, pontos: anelRedondo(8, 0.18, 0.18) },
  ]), criarMaterialCurvado({ color: 0x9a3a5a }));
  rolo.rotation.z = Math.PI / 2;
  rolo.position.set(-0.2, 1.13, 0);
  mesa.add(rolo);
  const carretel = new THREE.Mesh(criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(7, 0.16, 0.16) },
    { y: 0.05, pontos: anelRedondo(7, 0.16, 0.16) },
    { y: 0.05, pontos: anelRedondo(7, 0.11, 0.11) },
    { y: 0.3, pontos: anelRedondo(7, 0.11, 0.11) },
    { y: 0.3, pontos: anelRedondo(7, 0.16, 0.16) },
    { y: 0.35, pontos: anelRedondo(7, 0.16, 0.16) },
  ]), criarMaterialCurvado({ color: 0xd0b060 }));
  carretel.position.set(0.6, 0.9, 0);
  mesa.add(carretel);
  colocarNoLugar(mesa, angulo, 7.8, -2.0);
  cena.add(mesa);
}

function criarCenarioDaOficina(cena, angulo) {
  const pedra = criarMaterialCurvado({ color: 0x5a5058 });
  const ferro = criarMaterialCurvado({ color: 0x3a3a42 });

  // Forja (atrás do ferreiro): bloco de pedra com brasas brilhando e chaminé
  const forja = new THREE.Group();
  forja.add(new THREE.Mesh(criarBloco(1.6, 1.0, 1.0), pedra));
  const brasas = new THREE.Mesh(criarBloco(1.2, 0.08, 0.6, 0.02), criarMaterialCurvado({ color: 0xff6a20, emissive: 0xff4a10 }));
  brasas.position.y = 1.0;
  forja.add(brasas);
  const chamine = new THREE.Mesh(criarBloco(0.6, 2.6, 0.6), pedra);
  chamine.position.set(0, 1.0, -0.3);
  forja.add(chamine);
  colocarNoLugar(forja, angulo, 8.2, -1.9);
  cena.add(forja);

  // Bigorna na frente da forja
  const bigorna = new THREE.Group();
  bigorna.add(new THREE.Mesh(criarBloco(0.35, 0.45, 0.3), ferro));
  const topoDaBigorna = new THREE.Mesh(criarPecaPorAneis([
    { y: 0.45, pontos: anelChanfrado(0.35, 0.16, 0.03) },
    { y: 0.62, pontos: anelChanfrado(0.45, 0.18, 0.03) },
  ]), ferro);
  bigorna.add(topoDaBigorna);
  colocarNoLugar(bigorna, angulo, 7.0, -2.4);
  cena.add(bigorna);

  // Fogão do cozinheiro: bancada de pedra com um caldeirão fumegando e uma panela
  const mesa = new THREE.Group();
  mesa.add(new THREE.Mesh(criarBloco(1.8, 0.9, 0.8), pedra));
  const brasasDoFogao = new THREE.Mesh(criarBloco(0.7, 0.05, 0.5, 0.02), criarMaterialCurvado({ color: 0xff6a20, emissive: 0xff4a10 }));
  brasasDoFogao.position.set(-0.4, 0.9, 0);
  mesa.add(brasasDoFogao);
  const caldeirao = new THREE.Mesh(criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.2, 0.2) },
    { y: 0.15, pontos: anelRedondo(8, 0.34, 0.34) },
    { y: 0.4, pontos: anelRedondo(8, 0.32, 0.32) },
    { y: 0.44, pontos: anelRedondo(8, 0.35, 0.35) },
  ]), ferro);
  caldeirao.position.set(-0.4, 0.95, 0);
  mesa.add(caldeirao);
  const sopa = new THREE.Mesh(criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.3, 0.3) },
    { y: 0.02, pontos: anelRedondo(8, 0.3, 0.3) },
  ]), criarMaterialCurvado({ color: 0xe0a040, emissive: 0x803010, emissiveIntensity: 0.5 }));
  sopa.position.set(-0.4, 1.3, 0);
  mesa.add(sopa);
  const panela = new THREE.Mesh(criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(7, 0.18, 0.18) },
    { y: 0.2, pontos: anelRedondo(7, 0.2, 0.2) },
  ]), criarMaterialCurvado({ color: 0xb06a30 }));
  panela.position.set(0.5, 0.9, 0);
  mesa.add(panela);
  colocarNoLugar(mesa, angulo, 7.8, 2.0);
  cena.add(mesa);
}

function criarCenarioDoPortao(cena, angulo) {
  const pedra = criarMaterialCurvado({ color: 0x6a5a68 });
  const porta = criarMaterialCurvado({ color: 0x3a2418 });
  const ferro = criarMaterialCurvado({ color: 0x8a7a50 });

  // Portão grande no fundo: dois pilares, arco em cima e as duas folhas da porta
  const portao = new THREE.Group();
  for (const lado of [-1, 1]) {
    const pilar = new THREE.Mesh(criarBloco(0.9, 4.2, 0.9, 0.12), pedra);
    pilar.position.x = lado * 2.1;
    portao.add(pilar);
  }
  const arco = new THREE.Mesh(criarBloco(5.1, 0.8, 1.0, 0.12), pedra);
  arco.position.y = 4.2;
  portao.add(arco);
  for (const lado of [-1, 1]) {
    const folha = new THREE.Mesh(criarBloco(1.6, 3.9, 0.2, 0.03), porta);
    folha.position.set(lado * 0.85, 0.1, -0.1);
    portao.add(folha);
    const argola = new THREE.Mesh(criarBloco(0.12, 0.12, 0.08, 0.03), ferro);
    argola.position.set(lado * 0.25, 1.7, 0.05);
    portao.add(argola);
  }
  colocarNoLugar(portao, angulo, 9.0, 0);
  cena.add(portao);

  // Fogueira apagada e tocos onde o contador de histórias senta
  const toco = new THREE.Mesh(criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(7, 0.3, 0.3) },
    { y: 0.4, pontos: anelRedondo(7, 0.26, 0.26) },
  ]), criarMaterialCurvado({ color: 0x7a5432 }));
  colocarNoLugar(toco, angulo, 7.0, 2.4);
  cena.add(toco);
}

// Colunas de pedra entre os lugares, para separar um do outro
function criarColunasEntreOsLugares(cena) {
  const geometria = criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(6, 0.6, 0.6) },
    { y: 0.4, pontos: anelRedondo(6, 0.5, 0.5) },
    { y: 4.0, pontos: anelRedondo(6, 0.45, 0.45) },
    { y: 4.3, pontos: anelRedondo(6, 0.6, 0.6) },
  ]);
  const material = criarMaterialCurvado({ color: 0x7a5a3a });
  for (const lugar of LUGARES_DO_HUB) {
    const angulo = lugar.angulo + ANGULO_ENTRE_LUGARES / 2; // no meio do caminho até o próximo lugar
    const coluna = new THREE.Mesh(geometria, material);
    colocarNoLugar(coluna, angulo, 8.5, 0);
    cena.add(coluna);
  }
}
