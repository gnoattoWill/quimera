// Lugares do HUB (GDD 3.1): o acampamento é dividido em lugares fixos, um por tela, em CÍRCULO
// em volta da fogueira. Arrastar o dedo para os lados gira a câmera até o lugar vizinho
// (do último volta ao primeiro). Cada lugar tem 1 NPC (npcs.js):
// - Tenda-laboratório: os 3 tanques (hub.js) dentro de uma tenda grande e o Baú de armas;
// - Poleiro da harpia: o Quadro de missões num poste, com a águia-harpia pousada em cima;
// - Barraca do Ferreiro (forja e bigorna) e Barraca do Cozinheiro (fogão e caldeirão).
// Entre os lugares ficam barraquinhas e varais de enfeite.
//
// Liberação aos poucos (GDD 3.2): NPC não liberado fica escondido, e lugar sem nenhum NPC
// liberado também (a Tenda-laboratório sempre aparece). Os lugares que aparecem se dividem por igual
// no círculo: organizarLugares() refaz os ângulos, gira o cenário de cada lugar e move os NPCs.
//
// Geometria: cada lugar tem um ângulo. "frente" é a direção do centro até o lugar, no chão.
// - a câmera fica atrás do centro, olhando para a frente do lugar;
// - o personagem fica no meio, a RAIO_DO_PERSONAGEM do centro, de frente para a câmera;
// - o NPC fica mais longe, de um lado; o cenário de cada lugar fica atrás dele.
import * as THREE from 'three';
import { criarNpc } from './npcs.js';
import { anelRedondo, anelChanfrado, criarPecaPorAneis, criarPecaPorAneis3D, criarFolha } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { juntarPecasParadas } from './juntarPecas.js';

// Ordem do círculo: cada lugar fica à DIREITA do anterior (ângulo maior = mais para a direita).
// angulo: muda em organizarLugares (posição no círculo × ângulo entre os lugares que aparecem).
// ladoDoNpc: -1 o NPC fica à esquerda do personagem, 1 à direita.
export const LUGARES_DO_HUB = [
  { id: 'tendaLaboratorio', nome: 'Tenda-laboratório', npcs: ['bauDeArmas'], ladoDoNpc: -1, angulo: 0 },
  { id: 'poleiro', nome: 'Poleiro da harpia', npcs: ['quadroDeMissoes'], ladoDoNpc: 1, angulo: 0 },
  { id: 'barracaDoFerreiro', nome: 'Barraca do Ferreiro', npcs: ['ferreiro'], ladoDoNpc: -1, angulo: 0 },
  { id: 'barracaDoCozinheiro', nome: 'Barraca do Cozinheiro', npcs: ['cozinheiro'], ladoDoNpc: 1, angulo: 0 },
];
export const INDICE_DOS_TANQUES = 0; // a tenda com os tanques fica em -z (hub.js), ângulo 0 (sempre a 1ª)
export const INDICE_DO_POLEIRO = 1;

// Índices (em LUGARES_DO_HUB) dos lugares que aparecem agora, na ordem do círculo.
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
// [[npc], [npc], [npc], [npc]]. Cada NPC ganha "lado" (-1 esquerda, 1 direita)
// e "estaLiberado". O cenário de cada lugar fica num grupo montado no ângulo 0 e girado
// até o ângulo do lugar (lugar.cenario).
let enfeitesEntreOsLugares = [];
let npcsDeTodosOsLugares = [];

export function criarLugaresDoHub(cena) {
  npcsDeTodosOsLugares = LUGARES_DO_HUB.map((lugar) => lugar.npcs.map((idDoNpc) => {
    const npc = criarNpc(idDoNpc);
    npc.lado = lugar.ladoDoNpc;
    npc.estaLiberado = true;
    cena.add(npc.modelo);
    return npc;
  }));
  const criadoresDoCenario = {
    tendaLaboratorio: criarCenarioDaTendaLaboratorio,
    poleiro: criarCenarioDoPoleiro,
    barracaDoFerreiro: criarCenarioDaBarracaDoFerreiro,
    barracaDoCozinheiro: criarCenarioDaBarracaDoCozinheiro,
  };
  for (const lugar of LUGARES_DO_HUB) {
    lugar.cenario = new THREE.Group();
    criadoresDoCenario[lugar.id]?.(lugar.cenario, 0);
    juntarPecasParadas(lugar.cenario);
    cena.add(lugar.cenario);
  }
  enfeitesEntreOsLugares = criarEnfeitesEntreOsLugares(cena);
  organizarLugares(null);
  return npcsDeTodosOsLugares;
}

// Mostra só os NPCs liberados (lista de ids; null = todos) e os lugares que têm algum,
// e divide o círculo entre esses lugares. Devolve true se os lugares que aparecem mudaram.
export function organizarLugares(idsDosNpcsLiberados) {
  const lugaresAntes = lugaresVisiveis.join(',');
  lugaresVisiveis.length = 0;
  LUGARES_DO_HUB.forEach((lugar, indice) => {
    let temAlgumNpc = false;
    for (const npc of npcsDeTodosOsLugares[indice]) {
      npc.estaLiberado = !idsDosNpcsLiberados || idsDosNpcsLiberados.includes(npc.id);
      npc.modelo.visible = npc.estaLiberado;
      if (npc.estaLiberado) temAlgumNpc = true;
    }
    const apareceNoCirculo = indice === INDICE_DOS_TANQUES || temAlgumNpc;
    lugar.cenario.visible = apareceNoCirculo;
    if (apareceNoCirculo) lugaresVisiveis.push(indice);
  });

  // Ângulos novos: os lugares que aparecem se dividem por igual no círculo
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
  return lugaresVisiveis.join(',') !== lugaresAntes;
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

// Prisma: um perfil no plano xy (pontos [x, y]) esticado de zDeTras até zDaFrente
function criarPrisma(perfil, zDeTras, zDaFrente, fecharAtras = true, fecharNaFrente = true) {
  return criarPecaPorAneis3D([
    { pontos: perfil.map(([x, y]) => [x, y, zDeTras]) },
    { pontos: perfil.map(([x, y]) => [x, y, zDaFrente]) },
  ], { fecharEmbaixo: fecharAtras, fecharEmCima: fecharNaFrente });
}

// Arco grosso no plano zy, esticado em x: lona da carroça e os aros dela.
// anguloInicial/anguloFinal: 0 = embaixo na frente (+z), π/2 = no alto, π = embaixo atrás.
function criarArco(raioDeFora, raioDeDentro, alturaDoCentro, xDaEsquerda, xDaDireita, segmentos = 8, anguloInicial = 0, anguloFinal = Math.PI) {
  const perfil = [];
  const anguloEm = (i) => anguloInicial + (i / segmentos) * (anguloFinal - anguloInicial);
  for (let i = 0; i <= segmentos; i++) {
    const angulo = anguloEm(i);
    perfil.push([Math.cos(angulo) * raioDeFora, alturaDoCentro + Math.sin(angulo) * raioDeFora]);
  }
  for (let i = segmentos; i >= 0; i--) {
    const angulo = anguloEm(i);
    perfil.push([Math.cos(angulo) * raioDeDentro, alturaDoCentro + Math.sin(angulo) * raioDeDentro]);
  }
  return criarPecaPorAneis3D([
    { pontos: perfil.map(([z, y]) => [xDaEsquerda, y, z]) },
    { pontos: perfil.map(([z, y]) => [xDaDireita, y, z]) },
  ], { fecharEmbaixo: false, fecharEmCima: false });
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

// Barraca grande de um NPC: lona com a frente aberta, toldo na frente apoiado em 2 varas,
// bandeirolas na beira do toldo, flâmula no alto e tapete no chão. Montada com a frente em +z.
const LARGURA_DA_BARRACA = 2.0; // metade
const ALTURA_DA_PAREDE = 1.3;
const ALTURA_DA_CUMEEIRA = 2.8;
const FUNDO_DA_BARRACA = 1.4; // metade
const COMPRIMENTO_DO_TOLDO = 1.0;
function criarBarraca({ corDaLona, corDaFaixa, corDoTapete, corDaBeiraDoTapete }) {
  const barraca = new THREE.Group();
  const perfil = [
    [-LARGURA_DA_BARRACA, 0.02], [-LARGURA_DA_BARRACA, ALTURA_DA_PAREDE], [0, ALTURA_DA_CUMEEIRA],
    [LARGURA_DA_BARRACA, ALTURA_DA_PAREDE], [LARGURA_DA_BARRACA, 0.02],
  ];
  adicionarCasca(barraca, criarPrisma(perfil, -FUNDO_DA_BARRACA, FUNDO_DA_BARRACA, true, false), corDaLona);
  // Faixa colorida na parte de baixo das paredes
  for (const lado of [-1, 1]) {
    adicionarCasca(barraca, criarPrisma([
      [lado * (LARGURA_DA_BARRACA + 0.01), 0.35], [lado * (LARGURA_DA_BARRACA + 0.01), 0.6],
      [lado * (LARGURA_DA_BARRACA + 0.03), 0.6], [lado * (LARGURA_DA_BARRACA + 0.03), 0.35],
    ], -FUNDO_DA_BARRACA, FUNDO_DA_BARRACA), corDaFaixa);
  }
  // Toldo: continua o telhado para a frente, numa casca fina
  const fimDoToldo = FUNDO_DA_BARRACA + COMPRIMENTO_DO_TOLDO;
  const larguraDoToldo = LARGURA_DA_BARRACA + 0.25;
  const beiraDoToldo = ALTURA_DA_PAREDE - 0.2;
  adicionarCasca(barraca, criarPrisma([
    [-larguraDoToldo, beiraDoToldo], [0, ALTURA_DA_CUMEEIRA + 0.04], [larguraDoToldo, beiraDoToldo],
    [larguraDoToldo, beiraDoToldo - 0.06], [0, ALTURA_DA_CUMEEIRA - 0.02], [-larguraDoToldo, beiraDoToldo - 0.06],
  ], FUNDO_DA_BARRACA - 0.3, fimDoToldo, false, false), corDaLona);
  // Varas do toldo e a da flâmula, no alto da frente
  for (const lado of [-1, 1]) {
    adicionarPeca(barraca, 'hub-varaDoToldo', () => criarBloco(0.1, beiraDoToldo, 0.1, 0.02), 0x6a4428, lado * (larguraDoToldo - 0.1), 0, fimDoToldo - 0.08);
  }
  adicionarPeca(barraca, 'hub-varaDaFlamula', () => criarBloco(0.07, 0.8, 0.07, 0.015), 0x6a4428, 0, ALTURA_DA_CUMEEIRA - 0.1, fimDoToldo - 0.1);
  const topoDaVara = ALTURA_DA_CUMEEIRA + 0.66;
  adicionarCasca(barraca, criarFolha([
    [0.03, topoDaVara, fimDoToldo - 0.1], [0.03, topoDaVara - 0.3, fimDoToldo - 0.1], [0.6, topoDaVara - 0.12, fimDoToldo - 0.1],
  ]), corDaFaixa);
  // Bandeirolas penduradas na beira da frente do toldo
  const cores = [corDaFaixa, 0xf0e0b0];
  adicionarBandeirolas(barraca, [-larguraDoToldo, beiraDoToldo, fimDoToldo + 0.01], [0, ALTURA_DA_CUMEEIRA, fimDoToldo + 0.01], 4, cores);
  adicionarBandeirolas(barraca, [0, ALTURA_DA_CUMEEIRA, fimDoToldo + 0.01], [larguraDoToldo, beiraDoToldo, fimDoToldo + 0.01], 4, cores);
  // Tapete de 2 cores no chão
  adicionarCasca(barraca, criarBloco(3.2, 0.03, 2.2, 0.1), corDaBeiraDoTapete, 0, 0.02, 0.2);
  adicionarCasca(barraca, criarBloco(2.7, 0.035, 1.7, 0.1), corDoTapete, 0, 0.02, 0.2);
  return barraca;
}

const RAIO_DAS_BARRACAS = 8.8; // onde ficam as coisas de cada barraca (forja, fogão...)
// Barracas do Ferreiro e do Cozinheiro maiores (versão 0.19.18, decisão do dono): 1,35x, e um
// pouco mais para trás, para a frente do toldo não chegar perto demais do personagem
const ESCALA_DAS_BARRACAS_GRANDES = 1.35;
const RAIO_DAS_BARRACAS_GRANDES = RAIO_DAS_BARRACAS + 0.7;

function criarCenarioDaBarracaDoFerreiro(grupo, angulo) {
  const barraca = criarBarraca({ corDaLona: 0x8a5a3a, corDaFaixa: 0xc8963a, corDoTapete: 0x5a2a20, corDaBeiraDoTapete: 0x3a1a14 });
  barraca.scale.setScalar(ESCALA_DAS_BARRACAS_GRANDES);
  colocarNoLugar(barraca, angulo, RAIO_DAS_BARRACAS_GRANDES, 0);
  grupo.add(barraca);

  // Forja a vapor: fornalha redonda de ferro com a boca acesa, cintas de latão e a chaminé
  // que sai pelo telhado
  const forja = new THREE.Group();
  adicionarPeca(forja, 'hub-fornalha', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.55, 0.55) },
    { y: 0.15, pontos: anelRedondo(8, 0.6, 0.6) },
    { y: 0.95, pontos: anelRedondo(8, 0.58, 0.58) },
    { y: 1.15, pontos: anelRedondo(8, 0.35, 0.35) },
  ]), 0x3a3a44);
  for (const altura of [0.25, 0.8]) {
    adicionarCasca(forja, criarPecaPorAneis([
      { y: 0, pontos: anelRedondo(8, 0.62, 0.62) },
      { y: 0.07, pontos: anelRedondo(8, 0.62, 0.62) },
    ]), 0xc8963a, 0, altura, 0);
  }
  adicionarCasca(forja, criarBloco(0.5, 0.32, 0.1, 0.03), 0xff6a20, 0, 0.38, 0.55, 0xff4a10);
  adicionarPeca(forja, 'hub-chamineDaForja', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(6, 0.14, 0.14) },
    { y: 2.0, pontos: anelRedondo(6, 0.14, 0.14) },
    { y: 2.05, pontos: anelRedondo(6, 0.2, 0.2) },
    { y: 2.25, pontos: anelRedondo(6, 0.2, 0.2) },
  ]), 0x2a2a32, 0, 1.1, 0);
  colocarNoLugar(forja, angulo, RAIO_DAS_BARRACAS + 0.5, 0.9);
  grupo.add(forja);

  // Bigorna num toco, embaixo do toldo
  const bigorna = new THREE.Group();
  adicionarPeca(bigorna, 'hub-tocoDaBigorna', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(7, 0.3, 0.3) },
    { y: 0.45, pontos: anelRedondo(7, 0.26, 0.26) },
  ]), 0x7a5432);
  adicionarPeca(bigorna, 'hub-bigorna', () => criarPecaPorAneis([
    { y: 0.45, pontos: anelChanfrado(0.2, 0.12, 0.03) },
    { y: 0.58, pontos: anelChanfrado(0.16, 0.1, 0.03) },
    { y: 0.62, pontos: anelChanfrado(0.36, 0.13, 0.03) },
    { y: 0.74, pontos: anelChanfrado(0.4, 0.14, 0.03) },
  ]), 0x4a4a54);
  colocarNoLugar(bigorna, angulo, 7.2, 0.6);
  grupo.add(bigorna);

  // Barril de água para temperar e caixote de sucata
  const barril = new THREE.Group();
  adicionarPeca(barril, 'hub-barril', criarBarril, 0x7a5432);
  colocarNoLugar(barril, angulo, RAIO_DAS_BARRACAS + 0.6, -1.3);
  grupo.add(barril);
  const caixote = new THREE.Group();
  adicionarPeca(caixote, 'hub-caixote', criarCaixote, 0x9a7040);
  colocarNoLugar(caixote, angulo, RAIO_DAS_BARRACAS - 0.2, 1.9);
  caixote.rotation.y += 0.3;
  grupo.add(caixote);
}

function criarCenarioDaBarracaDoCozinheiro(grupo, angulo) {
  const barraca = criarBarraca({ corDaLona: 0xd8c8a0, corDaFaixa: 0xb0303a, corDoTapete: 0x8a3a2a, corDaBeiraDoTapete: 0xd0a040 });
  barraca.scale.setScalar(ESCALA_DAS_BARRACAS_GRANDES);
  colocarNoLugar(barraca, angulo, RAIO_DAS_BARRACAS_GRANDES, 0);
  grupo.add(barraca);

  // Fogão: bancada de pedra com brasas, o caldeirão de sopa e uma panela
  const mesa = new THREE.Group();
  adicionarPeca(mesa, 'hub-bancada', () => criarBloco(1.8, 0.9, 0.8), 0x5a5058);
  adicionarCasca(mesa, criarBloco(0.7, 0.05, 0.5, 0.02), 0xff6a20, -0.4, 0.9, 0, 0xff4a10);
  adicionarPeca(mesa, 'hub-caldeirao', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.2, 0.2) },
    { y: 0.15, pontos: anelRedondo(8, 0.34, 0.34) },
    { y: 0.4, pontos: anelRedondo(8, 0.32, 0.32) },
    { y: 0.44, pontos: anelRedondo(8, 0.35, 0.35) },
  ], { fecharEmCima: false }), 0x3a3a42, -0.4, 0.95, 0);
  adicionarCasca(mesa, criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.3, 0.3) },
    { y: 0.02, pontos: anelRedondo(8, 0.3, 0.3) },
  ]), 0xe0a040, -0.4, 1.3, 0, 0x803010);
  adicionarPeca(mesa, 'hub-panela', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(7, 0.18, 0.18) },
    { y: 0.2, pontos: anelRedondo(7, 0.2, 0.2) },
  ]), 0xb06a30, 0.5, 0.9, 0);
  colocarNoLugar(mesa, angulo, RAIO_DAS_BARRACAS - 0.2, -1.0);
  grupo.add(mesa);

  // Almofadas no tapete e sacos de mantimentos no fundo
  const almofadas = new THREE.Group();
  const criarAlmofada = () => criarPecaPorAneis([
    { y: 0, pontos: anelChanfrado(0.3, 0.3, 0.12) },
    { y: 0.1, pontos: anelChanfrado(0.35, 0.35, 0.14) },
    { y: 0.2, pontos: anelChanfrado(0.28, 0.28, 0.12) },
  ]);
  adicionarPeca(almofadas, 'hub-almofada', criarAlmofada, 0xd0a040, 0, 0.05, 0);
  adicionarPeca(almofadas, 'hub-almofada', criarAlmofada, 0x6a2a5a, 0.75, 0.05, -0.3);
  colocarNoLugar(almofadas, angulo, RAIO_DAS_BARRACAS + 0.2, 0.6);
  grupo.add(almofadas);
  const sacos = new THREE.Group();
  const criarSaco = () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(6, 0.28, 0.24) },
    { y: 0.35, pontos: anelRedondo(6, 0.3, 0.26) },
    { y: 0.6, pontos: anelRedondo(6, 0.12, 0.1) },
    { y: 0.7, pontos: anelRedondo(6, 0.16, 0.14) },
  ]);
  adicionarPeca(sacos, 'hub-saco', criarSaco, 0xc0a070, 0, 0, 0);
  adicionarPeca(sacos, 'hub-saco', criarSaco, 0xb09060, 0.55, 0, 0.15);
  colocarNoLugar(sacos, angulo, RAIO_DAS_BARRACAS + 0.9, 1.0);
  grupo.add(sacos);
  const lampiao = new THREE.Group();
  adicionarLampiao(lampiao, 0, 0, 0);
  colocarNoLugar(lampiao, angulo, 6.4, -3.3);
  grupo.add(lampiao);

  // Mesa de comer com 2 cadeiras, à esquerda do personagem (versão 0.19.18, decisão do dono):
  // ao pedir um prato, o personagem senta na cadeira de trás e come (cutscenes.js)
  const refeitorio = criarMesaDeComer();
  colocarNoLugar(refeitorio, angulo, 7.0, -1.9);
  grupo.add(refeitorio);
}

// Mesa e cadeiras do tamanho do personagem (quadril a 0,62 m; sentado, a 0,40 m).
// Montada com a frente em +z (virada para o centro). A cadeira de trás é a do personagem:
// mesaDoCozinheiro.pontoDeSentar marca o meio do assento (lá ficam os pés do modelo, que
// estica as coxas para a frente) e mesaDoCozinheiro.tigela aparece só na hora de comer.
export const ALTURA_DO_ASSENTO = 0.36;
const ALTURA_DA_MESA = 0.62;
export const mesaDoCozinheiro = { pontoDeSentar: null, tigela: null };
function criarCadeira() {
  const cadeira = new THREE.Group();
  const madeira = 0x8a5a34;
  adicionarPeca(cadeira, 'hub-assentoDaCadeira', () => criarBloco(0.44, 0.06, 0.42, 0.02), madeira, 0, ALTURA_DO_ASSENTO - 0.06, 0);
  for (const [x, z] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) {
    adicionarPeca(cadeira, 'hub-pernaDaCadeira', () => criarBloco(0.06, ALTURA_DO_ASSENTO - 0.06, 0.06, 0.01), 0x5a3a22, x, 0, z);
  }
  adicionarPeca(cadeira, 'hub-encostoDaCadeira', () => criarBloco(0.44, 0.42, 0.06, 0.02), madeira, 0, ALTURA_DO_ASSENTO, -0.2);
  return cadeira;
}
function criarMesaDeComer() {
  const refeitorio = new THREE.Group();
  const mesa = new THREE.Group();
  adicionarPeca(mesa, 'hub-tampoDaMesa', () => criarBloco(1.2, 0.07, 0.8, 0.03), 0x9a6a3c, 0, ALTURA_DA_MESA - 0.07, 0);
  for (const [x, z] of [[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]]) {
    adicionarPeca(mesa, 'hub-pernaDaMesa', () => criarBloco(0.08, ALTURA_DA_MESA - 0.07, 0.08, 0.015), 0x5a3a22, x, 0, z);
  }
  // Toalhinha e uma caneca de enfeite
  adicionarCasca(mesa, criarBloco(0.7, 0.01, 0.82, 0.02), 0xb0303a, 0, ALTURA_DA_MESA, 0);
  adicionarPeca(mesa, 'hub-caneca', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(7, 0.06, 0.06) },
    { y: 0.12, pontos: anelRedondo(7, 0.065, 0.065) },
  ], { fecharEmCima: false }), 0xc8963a, 0.42, ALTURA_DA_MESA, 0.2, 0x000000, CONTORNO_DOS_DETALHES);
  refeitorio.add(mesa);

  // Cadeira do personagem, atrás da mesa (de frente para o centro), e outra do lado
  const cadeiraDoPersonagem = criarCadeira();
  cadeiraDoPersonagem.position.set(0, 0, -0.62);
  refeitorio.add(cadeiraDoPersonagem);
  const outraCadeira = criarCadeira();
  outraCadeira.position.set(-0.85, 0, 0);
  outraCadeira.rotation.y = Math.PI / 2;
  refeitorio.add(outraCadeira);
  const pontoDeSentar = new THREE.Object3D();
  pontoDeSentar.position.set(0, 0, -0.66);
  refeitorio.add(pontoDeSentar);
  mesaDoCozinheiro.pontoDeSentar = pontoDeSentar;

  // Tigela de sopa na frente da cadeira (escondida até a hora de comer)
  const tigela = new THREE.Group();
  tigela.userData.naoJuntarAsPecas = true;
  adicionarPeca(tigela, 'hub-tigela', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.08, 0.08) },
    { y: 0.03, pontos: anelRedondo(8, 0.13, 0.13) },
    { y: 0.09, pontos: anelRedondo(8, 0.15, 0.15) },
  ], { fecharEmCima: false }), 0xd8c8a8, 0, 0, 0, 0x000000, CONTORNO_DOS_DETALHES);
  adicionarCasca(tigela, criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.135, 0.135) },
    { y: 0.01, pontos: anelRedondo(8, 0.135, 0.135) },
  ]), 0xe08a30, 0, 0.065, 0);
  tigela.position.set(0, ALTURA_DA_MESA, -0.2);
  tigela.visible = false;
  refeitorio.add(tigela);
  mesaDoCozinheiro.tigela = tigela;
  return refeitorio;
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
