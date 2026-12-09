// Lugares do HUB (GDD 3.1): o acampamento é dividido em lugares fixos, um por tela, em CÍRCULO
// em volta da fogueira. Arrastar o dedo para os lados gira a câmera até o lugar vizinho
// (do último volta ao primeiro). Cada lugar tem 1 NPC (npcs.js):
// - Carroça-laboratório: os 3 tanques (hub.js) dentro de uma carroça coberta e o Baú de armas;
// - Poleiro da harpia: o Quadro de missões num poste, com a águia-harpia pousada em cima;
// - Barraca do Ferreiro (forja e bigorna) e Barraca do Cozinheiro (fogão e caldeirão).
// Entre os lugares ficam barraquinhas e varais de enfeite.
//
// Liberação aos poucos (GDD 3.2): NPC não liberado fica escondido, e lugar sem nenhum NPC
// liberado também (a Carroça sempre aparece). Os lugares que aparecem se dividem por igual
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
  { id: 'carroca', nome: 'Carroça-laboratório', npcs: ['bauDeArmas'], ladoDoNpc: -1, angulo: 0 },
  { id: 'poleiro', nome: 'Poleiro da harpia', npcs: ['quadroDeMissoes'], ladoDoNpc: 1, angulo: 0 },
  { id: 'barracaDoFerreiro', nome: 'Barraca do Ferreiro', npcs: ['ferreiro'], ladoDoNpc: -1, angulo: 0 },
  { id: 'barracaDoCozinheiro', nome: 'Barraca do Cozinheiro', npcs: ['cozinheiro'], ladoDoNpc: 1, angulo: 0 },
];
export const INDICE_DOS_TANQUES = 0; // a carroça com os tanques fica em -z (hub.js), ângulo 0 (sempre a 1ª)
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
    carroca: criarCenarioDaCarroca,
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

const RAIO_DAS_BARRACAS = 8.8;

function criarCenarioDaBarracaDoFerreiro(grupo, angulo) {
  const barraca = criarBarraca({ corDaLona: 0x8a5a3a, corDaFaixa: 0xc8963a, corDoTapete: 0x5a2a20, corDaBeiraDoTapete: 0x3a1a14 });
  colocarNoLugar(barraca, angulo, RAIO_DAS_BARRACAS, 0);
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
  colocarNoLugar(barraca, angulo, RAIO_DAS_BARRACAS, 0);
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
  colocarNoLugar(lampiao, angulo, 6.7, -2.4);
  grupo.add(lampiao);
}

// Carroça-laboratório: os 3 tanques (hub.js, em x = -2,5, 0 e 2,5; z = -8) ficam em cima
// do assoalho de uma carroça coberta, com rodas grandes, aros de madeira e a lona em arco.
// Montada no ângulo 0 (os tanques nunca saem de lá).
function criarCenarioDaCarroca(grupo, angulo) {
  const carroca = new THREE.Group();
  const madeira = 0x7a5432;
  const madeiraEscura = 0x5a3a22;
  const metadeDoComprimento = 4.3;
  const metadeDaLargura = 1.7;
  const alturaDoArco = 3.55;
  adicionarPeca(carroca, 'hub-assoalho', () => criarBloco(metadeDoComprimento * 2, 0.05, metadeDaLargura * 2, 0.05), madeira);
  // Tábua de trás (o lado da frente fica aberto para os tanques aparecerem)
  adicionarPeca(carroca, 'hub-tabuaDeTras', () => criarBloco(metadeDoComprimento * 2, 0.55, 0.1, 0.02), madeiraEscura, 0, 0.05, -metadeDaLargura + 0.05);
  // Rodas: aro escuro e miolo claro com o cubo de latão, viradas para os lados
  const criarDisco = (raio, espessura) => criarPecaPorAneis([
    { y: -espessura, pontos: anelRedondo(10, raio, raio) },
    { y: espessura, pontos: anelRedondo(10, raio, raio) },
  ]);
  for (const ladoX of [-1, 1]) {
    for (const ladoZ of [-1, 1]) {
      const roda = new THREE.Group();
      roda.position.set(ladoX * (metadeDoComprimento - 0.75), 0.78, ladoZ * (metadeDaLargura + 0.12));
      roda.rotation.x = Math.PI / 2;
      adicionarPeca(roda, 'hub-aroDaRoda', () => criarDisco(0.78, 0.06), madeiraEscura);
      adicionarCasca(roda, criarDisco(0.6, 0.075), madeira);
      adicionarCasca(roda, criarDisco(0.16, 0.12), 0xc8963a);
      carroca.add(roda);
    }
  }
  // Postes dos cantos, aros de madeira e a lona em arco por cima
  for (const ladoX of [-1, 1]) {
    for (const ladoZ of [-1, 1]) {
      adicionarPeca(carroca, 'hub-posteDaCarroca', () => criarBloco(0.12, alturaDoArco, 0.12, 0.02), madeiraEscura, ladoX * (metadeDoComprimento - 0.06), 0.05, ladoZ * (metadeDaLargura - 0.02));
    }
  }
  for (const posicaoX of [-metadeDoComprimento + 0.06, -1.25, 1.25, metadeDoComprimento - 0.06]) {
    adicionarCasca(carroca, criarArco(metadeDaLargura + 0.1, metadeDaLargura - 0.02, alturaDoArco, posicaoX - 0.08, posicaoX + 0.08), madeiraEscura);
  }
  // Lona só na metade de trás; a da frente fica enrolada no alto (os tanques aparecem inteiros)
  adicionarCasca(carroca, criarArco(metadeDaLargura + 0.06, metadeDaLargura, alturaDoArco, -metadeDoComprimento + 0.15, metadeDoComprimento - 0.15, 5, Math.PI * 0.45, Math.PI), 0xe0d2b0);
  const pontoDoRolo = [Math.cos(Math.PI * 0.45) * (metadeDaLargura + 0.1), alturaDoArco + Math.sin(Math.PI * 0.45) * (metadeDaLargura + 0.1)];
  adicionarPeca(carroca, 'hub-roloDaLona', () => criarPecaPorAneis3D([
    { pontos: anelRedondo(7, 0.16, 0.16).map(([z, y]) => [-metadeDoComprimento + 0.15, y, z]) },
    { pontos: anelRedondo(7, 0.16, 0.16).map(([z, y]) => [metadeDoComprimento - 0.15, y, z]) },
  ]), 0xd0c098, 0, pontoDoRolo[1], pontoDoRolo[0]);
  // Varais (onde se atrela o animal), saindo para a direita
  for (const ladoZ of [-1, 1]) {
    adicionarPeca(carroca, 'hub-varal', () => criarBloco(2.2, 0.09, 0.09, 0.02), madeiraEscura, metadeDoComprimento + 1.0, 0.55, ladoZ * 0.55);
  }
  // Lampiões pendurados nos postes da frente
  for (const ladoX of [-1, 1]) adicionarLampiao(carroca, ladoX * (metadeDoComprimento + 0.05), 2.3, metadeDaLargura + 0.1);
  colocarNoLugar(carroca, angulo, 8.0, 0);
  grupo.add(carroca);

  // Caixotes e barril do lado da carroça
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
