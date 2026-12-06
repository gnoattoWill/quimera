// Mapa grande do Cerrado (etapa 18, GDD 13.1 "Chapada das Caldeiras"): cerca de 96 x 96 m em
// 4 quadrantes separados por paredões de pedra e ligados por caminhos, uma passagem aberta e
// dois túneis (cavernas). Tem chapadas com rampas (dá para subir e lutar lá em cima, decisão do
// dono), morros suaves e a arena do Capelobo.
//   Sudoeste: Acampamento da Ferrovia (onde o jogador chega; trilhos e vagões tombados).
//   Sudeste:  Campo das Chaminés (cupinzeiros-chaminés, sucata e uma chapada com rampa).
//   Noroeste: Veredas de Buritis (o único verde: buritis, poças e canos vazando; chapada de 2 andares).
//   Nordeste: Arena do Capelobo (área aberta cercada de pedras, com cupinzeiros de cobertura).
// O chão com altura fica em terreno.js. Desempenho: as peças repetidas (paredões, árvores,
// pedras, trilhos) são juntadas numa malha só por cor, e a neblina esconde o que está longe.
// Modelos segundo o MODELAGEM.md: vértices à mão, contorno grosso e toon de 2 tons.
import * as THREE from 'three';
import { anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D, juntarGeometrias, criarGeometriaDoContorno } from './geometriaFacetada.js';
import { OPCOES_DOS_MAPAS, criarCenaDoMapa, criarChao, criarPedra } from './cenario.js';
import {
  obterMaterial, obterMaterialDoContorno, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { criarMobsDoMapa } from './mobs.js';
import { criarCapelobo } from './chefes.js';
import { criarPontosDeColeta } from './materiais.js';
import { definirTerreno, obterAlturaDoChao, acharTunel } from './terreno.js';

// ===== Medidas e cores =====
const TAMANHO_DO_MAPA = 96;
const LIMITE_DO_MAPA = TAMANHO_DO_MAPA / 2 - 1;
const COR_DO_CEU = 0x4a2416; // fuligem alaranjada
const INICIO_DA_NEBLINA = 16;
const FIM_DA_NEBLINA = 42;
const ALTURA_DOS_PAREDOES = 3; // baixos o bastante para a câmera (atrás e acima) ver o jogador
const RAIO_DOS_BLOCOS_DO_PAREDAO = 3;
const ESPACO_ENTRE_BLOCOS = 3.4;
const LARGURA_DOS_TUNEIS = 3.6;
const LARGURA_DAS_RAMPAS = 3;
const LARGURA_DOS_CAMINHOS = 2.6;
const ESPESSURA_DO_CONTORNO_DO_CENARIO = 0.05;
const POSICAO_INICIAL = { x: -24, z: 43 };
const CENTRO_DA_ARENA = { x: 25, z: -25 };
const RAIO_DA_ARENA = 13;
const QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR = 2;
// Dentro do túnel: o teto fica quase invisível e a luz diminui
const OPACIDADE_DO_TETO_POR_DENTRO = 0.12;
const LUZ_DENTRO_DO_TUNEL = 0.45;
const RAPIDEZ_DO_TETO = 6;

const CORES = {
  chaoClaro: 0x8a5a34, chaoEscuro: 0x7e5230,
  rocha: 0x7a5444, // pedra de ferro oxidado
  topoDaChapada: 0x8a7a3a, // capim seco
  morro: 0x86603a,
  caminho: 0xd2a874, // terra batida, mais clara que o chão
  troncoRetorcido: 0x6a3a26, copaSeca: 0x5e6a2a,
  troncoDoBuriti: 0x6a5032, folhasDoBuriti: 0x4a8a3a,
  agua: 0x2a6a66,
  trilho: 0x4a3a34, dormente: 0x5a3a22,
  vagao: 0x8a3a22, tetoDoVagao: 0x5a2a1a,
  latao: 0xb8863a, cupinzeiro: 0x9a5a3a,
  pedra: 0x7a6a5e,
};

// ===== Sorteio com semente: o mapa sai sempre igual =====
function criarSorteio(semente) {
  let estado = semente;
  return () => {
    estado = (estado * 16807) % 2147483647;
    return (estado - 1) / 2147483646;
  };
}

// Polígono irregular em volta de (x, z), na ordem que criarPecaPorAneis espera
function criarPoligonoIrregular(centroX, centroZ, raio, lados, sorteio, variacao = 0.15) {
  return anelRedondo(lados, raio, raio).map(([x, z]) => {
    const escala = 1 - variacao + sorteio() * variacao * 2;
    return [centroX + x * escala, centroZ + z * escala];
  });
}

// Retângulo ao longo de um segmento (de → até), na ordem que criarPecaPorAneis espera
function criarRetanguloDoSegmento(de, ate, largura, folgaNasPontas = 0) {
  const comprimento = Math.hypot(ate[0] - de[0], ate[1] - de[1]);
  const direcaoX = (ate[0] - de[0]) / comprimento;
  const direcaoZ = (ate[1] - de[1]) / comprimento;
  const ladoX = -direcaoZ * largura / 2;
  const ladoZ = direcaoX * largura / 2;
  const inicioX = de[0] - direcaoX * folgaNasPontas;
  const inicioZ = de[1] - direcaoZ * folgaNasPontas;
  const fimX = ate[0] + direcaoX * folgaNasPontas;
  const fimZ = ate[1] + direcaoZ * folgaNasPontas;
  return ordenarEmVolta([[inicioX + ladoX, inicioZ + ladoZ], [fimX + ladoX, fimZ + ladoZ], [fimX - ladoX, fimZ - ladoZ], [inicioX - ladoX, inicioZ - ladoZ]]);
}

// Põe os cantos na ordem dos anéis (girando de +z para +x em volta do centro)
function ordenarEmVolta(pontos) {
  const centroX = pontos.reduce((soma, ponto) => soma + ponto[0], 0) / pontos.length;
  const centroZ = pontos.reduce((soma, ponto) => soma + ponto[1], 0) / pontos.length;
  return pontos.slice().sort((a, b) => Math.atan2(a[0] - centroX, a[1] - centroZ) - Math.atan2(b[0] - centroX, b[1] - centroZ));
}

function escalarEmVolta(pontos, escala) {
  const centroX = pontos.reduce((soma, ponto) => soma + ponto[0], 0) / pontos.length;
  const centroZ = pontos.reduce((soma, ponto) => soma + ponto[1], 0) / pontos.length;
  return pontos.map(([x, z]) => [centroX + (x - centroX) * escala, centroZ + (z - centroZ) * escala]);
}

// Distância de um ponto até um segmento
function medirDistanciaAoSegmento(x, z, [ax, az], [bx, bz]) {
  const comprimentoX = bx - ax;
  const comprimentoZ = bz - az;
  const proporcao = Math.max(0, Math.min(1, ((x - ax) * comprimentoX + (z - az) * comprimentoZ) / (comprimentoX * comprimentoX + comprimentoZ * comprimentoZ)));
  return Math.hypot(x - (ax + comprimentoX * proporcao), z - (az + comprimentoZ * proporcao));
}

// ===== Juntar peças: uma malha (e um contorno) por cor =====
function criarJuntador() {
  const porCor = new Map();
  return {
    // geometria já em coordenadas do mundo (matriz opcional)
    adicionar(cor, geometria, matriz = null) {
      if (!porCor.has(cor)) porCor.set(cor, []);
      porCor.get(cor).push({ geometria, matriz });
    },
    colocarNaCena(cena, coresSemContorno = []) {
      for (const [cor, lista] of porCor) {
        const geometria = juntarGeometrias(lista);
        cena.add(new THREE.Mesh(geometria, obterMaterial(cor, OPCOES_DOS_MAPAS)));
        if (coresSemContorno.includes(cor)) continue;
        cena.add(new THREE.Mesh(criarGeometriaDoContorno(geometria, ESPESSURA_DO_CONTORNO_DO_CENARIO), obterMaterialDoContorno(OPCOES_DOS_MAPAS)));
      }
    },
  };
}

// ===== Peças do cenário (geometria no lugar certo do mundo) =====

// Planalto: parede de pedra com o topo de capim. pontos: o polígono do topo (o mesmo do terreno).
function adicionarPlanalto(juntador, pontos, altura, sorteio, corDaParede = CORES.rocha) {
  const meio = pontos.map(([x, z]) => [x + (sorteio() - 0.5) * 0.4, z + (sorteio() - 0.5) * 0.4]);
  juntador.adicionar(corDaParede, criarPecaPorAneis([
    { y: -0.3, pontos: escalarEmVolta(pontos, 1.07) },
    { y: altura * 0.5, pontos: escalarEmVolta(meio, 1.03) },
    { y: altura, pontos },
  ], { fecharEmbaixo: false }));
  juntador.adicionar(CORES.topoDaChapada, criarPecaPorAneis([
    { y: altura + 0.01, pontos: escalarEmVolta(pontos, 0.99) },
    { y: altura + 0.05, pontos: escalarEmVolta(pontos, 0.98) },
  ], { fecharEmbaixo: false }));
}

// Rampa: cunha de terra subindo de alturaDe até alturaAte
function adicionarRampa(juntador, rampa) {
  const cantos = criarRetanguloDoSegmento(rampa.de, rampa.ate, rampa.largura);
  const comprimentoX = rampa.ate[0] - rampa.de[0];
  const comprimentoZ = rampa.ate[1] - rampa.de[1];
  const comprimentoAoQuadrado = comprimentoX * comprimentoX + comprimentoZ * comprimentoZ;
  const alturaNoCanto = ([x, z]) => {
    const proporcao = ((x - rampa.de[0]) * comprimentoX + (z - rampa.de[1]) * comprimentoZ) / comprimentoAoQuadrado;
    return rampa.alturaDe + (rampa.alturaAte - rampa.alturaDe) * proporcao + 0.04;
  };
  juntador.adicionar(CORES.caminho, criarPecaPorAneis3D([
    { pontos: cantos.map(([x, z]) => [x, -0.2, z]) },
    { pontos: cantos.map((canto) => [canto[0], alturaNoCanto(canto), canto[1]]) },
  ], { fecharEmbaixo: false }));
}

// Morro suave: anéis descendo do topo até o chão (a mesma curva do terreno)
function adicionarMorro(juntador, morro, sorteio) {
  const aneis = [];
  const fracoes = [1, 0.75, 0.5, 0.25, 0.05];
  for (const fracao of fracoes) {
    const subida = 1 - fracao;
    const altura = morro.altura * subida * subida * (3 - 2 * subida);
    aneis.push({ y: fracao === 1 ? -0.1 : altura + 0.03, pontos: criarPoligonoIrregular(morro.x, morro.z, morro.raio * fracao, 10, sorteio, 0.05) });
  }
  aneis.push({ y: morro.altura + 0.03, pontos: [[morro.x, morro.z]] });
  juntador.adicionar(CORES.morro, criarPecaPorAneis(aneis, { fecharEmbaixo: false }));
}

// Faixa de caminho (terra clara) rente ao chão
function adicionarCaminho(juntador, de, ate) {
  const cantos = criarRetanguloDoSegmento(de, ate, LARGURA_DOS_CAMINHOS, LARGURA_DOS_CAMINHOS / 2);
  juntador.adicionar(CORES.caminho, criarPecaPorAneis([
    { y: 0.015, pontos: cantos },
    { y: 0.025, pontos: cantos },
  ], { fecharEmbaixo: false }));
}

// Árvore retorcida de casca de ferro: tronco torto e copa achatada
const criarTroncoRetorcido = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(5, 0.22, 0.22) },
  { y: 0.9, pontos: anelRedondo(5, 0.16, 0.16).map(([x, z]) => [x + 0.25, z]) },
  { y: 1.7, pontos: anelRedondo(5, 0.13, 0.13).map(([x, z]) => [x - 0.1, z + 0.15]) },
  { y: 2.3, pontos: anelRedondo(5, 0.09, 0.09).map(([x, z]) => [x + 0.15, z + 0.1]) },
]);
const criarCopaSeca = () => criarPecaPorAneis([
  { y: 2.0, pontos: anelRedondo(6, 0.9, 0.8).map(([x, z]) => [x + 0.15, z + 0.1]) },
  { y: 2.45, pontos: anelRedondo(6, 1.35, 1.2).map(([x, z], i) => [x * (i % 2 ? 1.1 : 0.9) + 0.15, z + 0.1]) },
  { y: 2.85, pontos: anelRedondo(6, 0.8, 0.7).map(([x, z]) => [x + 0.15, z + 0.1]) },
  { y: 3.0, pontos: [[0.15, 0.1]] },
]);
// Buriti: tronco reto e alto, coroa de folhas em estrela
const criarTroncoDoBuriti = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(5, 0.2, 0.2) },
  { y: 4.4, pontos: anelRedondo(5, 0.16, 0.16) },
]);
const criarFolhasDoBuriti = () => criarPecaPorAneis([
  { y: 4.2, pontos: [[0, 0]] },
  { y: 4.6, pontos: anelRedondo(12, 1.0, 1.0).map(([x, z], i) => (i % 2 ? [x * 0.35, z * 0.35] : [x * 1.9, z * 1.9])) },
  { y: 4.85, pontos: [[0, 0]] },
]);
// Trilho, dormente e vagão (caixas)
const criarCaixa = (largura, altura, profundidade) => criarPecaPorAneis([
  { y: 0, pontos: [[-largura / 2, profundidade / 2], [largura / 2, profundidade / 2], [largura / 2, -profundidade / 2], [-largura / 2, -profundidade / 2]].reverse() },
  { y: altura, pontos: [[-largura / 2, profundidade / 2], [largura / 2, profundidade / 2], [largura / 2, -profundidade / 2], [-largura / 2, -profundidade / 2]].reverse() },
]);
// Cano de latão deitado (vazando nas veredas)
const criarCanoDeitado = () => criarPecaPorAneis([
  { y: -1.6, pontos: anelRedondo(6, 0.22, 0.22) },
  { y: 1.6, pontos: anelRedondo(6, 0.22, 0.22) },
]);

// Cupinzeiro-chaminé: monte de terra irregular afinando para cima, com um cano de latão no topo
const criarCupinzeiro = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 1.0, 0.9).map(([x, z], i) => [x * (i % 2 ? 1.1 : 0.9), z]) },
  { y: 0.9, pontos: anelRedondo(7, 0.75, 0.7).map(([x, z], i) => [x + (i % 3 ? 0 : 0.08), z]) },
  { y: 1.9, pontos: anelRedondo(7, 0.5, 0.48).map(([x, z]) => [x + 0.06, z]) },
  { y: 2.8, pontos: anelRedondo(7, 0.28, 0.26).map(([x, z]) => [x + 0.1, z - 0.05]) },
], { fecharEmbaixo: false });
const criarCanoDoCupinzeiro = () => criarPecaPorAneis([
  { y: 2.6, pontos: anelRedondo(6, 0.16, 0.16).map(([x, z]) => [x + 0.1, z - 0.05]) },
  { y: 3.3, pontos: anelRedondo(6, 0.16, 0.16).map(([x, z]) => [x + 0.1, z - 0.05]) },
  { y: 3.4, pontos: anelRedondo(6, 0.24, 0.24).map(([x, z]) => [x + 0.1, z - 0.05]) },
  { y: 3.5, pontos: anelRedondo(6, 0.24, 0.24).map(([x, z]) => [x + 0.1, z - 0.05]) },
], { fecharEmbaixo: false, fecharEmCima: false });

const matrizTemporaria = new THREE.Matrix4();
const giroTemporario = new THREE.Quaternion();
const eixoY = new THREE.Vector3(0, 1, 0);
function criarMatriz(x, y, z, giroY = 0, escala = 1, giroExtra = null) {
  giroTemporario.setFromAxisAngle(eixoY, giroY);
  if (giroExtra) giroTemporario.multiply(giroExtra);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), giroTemporario.clone(), new THREE.Vector3(escala, escala, escala));
}

// ===== O mapa =====

// Devolve o mapa no formato que a tela de missão usa (ver telaDeMissao.js)
export function criarMapaDoCerrado() {
  const sorteio = criarSorteio(1817);
  const cena = criarCenaDoMapa({
    corDoCeu: COR_DO_CEU, inicioDaNeblina: INICIO_DA_NEBLINA, fimDaNeblina: FIM_DA_NEBLINA,
    corDaLuzAmbiente: 0x8a5a4a, corDoSol: 0xffa870,
  });
  const luzes = cena.children.filter((filho) => filho.isLight);
  const intensidadesNormais = luzes.map((luz) => luz.intensity);
  cena.add(criarChao(TAMANHO_DO_MAPA + 24, 4, CORES.chaoClaro, CORES.chaoEscuro));

  const terreno = [];
  const obstaculos = [];
  const juntador = criarJuntador();

  // ----- Paredões: cadeias de blocos de pedra (planaltos que não têm rampa) -----
  function adicionarParedao(de, ate, altura = ALTURA_DOS_PAREDOES, raio = RAIO_DOS_BLOCOS_DO_PAREDAO) {
    const comprimento = Math.hypot(ate[0] - de[0], ate[1] - de[1]);
    const quantidade = Math.max(1, Math.round(comprimento / ESPACO_ENTRE_BLOCOS));
    for (let i = 0; i <= quantidade; i++) {
      const x = de[0] + ((ate[0] - de[0]) * i) / quantidade;
      const z = de[1] + ((ate[1] - de[1]) * i) / quantidade;
      const pontos = criarPoligonoIrregular(x, z, raio, 8, sorteio, 0.08);
      const alturaDoBloco = altura + (sorteio() - 0.5) * 0.5;
      terreno.push({ tipo: 'planalto', pontos, altura: alturaDoBloco });
      adicionarPlanalto(juntador, pontos, alturaDoBloco, sorteio);
    }
  }
  // Cruz que separa os quadrantes (z = 0 e x = 0), com as passagens:
  adicionarParedao([-47, 0], [-19, 0]); // passagem aberta entre -16 e -10 (sudoeste ↔ noroeste)
  adicionarParedao([-7, 0], [26, 0]);
  adicionarParedao([34, 0], [47, 0]); // túnel em x = 30 (sudeste ↔ arena)
  adicionarParedao([0, 3.4], [0, 11]); // passagem aberta entre z = 14 e 22 (sudoeste ↔ sudeste)
  adicionarParedao([0, 25], [0, 47]);
  adicionarParedao([0, -3.4], [0, -22]); // túnel em z = -26 (noroeste ↔ arena)
  adicionarParedao([0, -30], [0, -47]);
  // Borda do mundo (fora do limite: só para fechar a vista)
  for (const [de, ate] of [[[-52, -52], [52, -52]], [[52, -52], [52, 52]], [[52, 52], [-52, 52]], [[-52, 52], [-52, -52]]]) {
    adicionarParedao(de, ate, 4.5, 4);
  }

  // ----- Túneis (cavernas): o chão passa por baixo do paredão; o teto some quando o jogador entra -----
  const tuneis = [
    { tipo: 'tunel', de: [30, 4.5], ate: [30, -4.5], largura: LARGURA_DOS_TUNEIS },
    { tipo: 'tunel', de: [-4.5, -26], ate: [4.5, -26], largura: LARGURA_DOS_TUNEIS },
  ];
  terreno.push(...tuneis);
  // Blocos dos lados de cada túnel (as paredes da caverna)
  for (const [x, z] of [[26.6, 0], [33.4, 0]]) {
    const pontos = criarPoligonoIrregular(x, z, 2.2, 8, sorteio, 0.03).map(([px, pz]) => [px, pz * 1.9 - z * 0.9]);
    terreno.push({ tipo: 'planalto', pontos, altura: ALTURA_DOS_PAREDOES });
    adicionarPlanalto(juntador, pontos, ALTURA_DOS_PAREDOES, sorteio);
  }
  for (const [x, z] of [[0, -22.6], [0, -29.4]]) {
    const pontos = criarPoligonoIrregular(x, z, 2.2, 8, sorteio, 0.03).map(([px, pz]) => [px * 1.9 - x * 0.9, pz]);
    terreno.push({ tipo: 'planalto', pontos, altura: ALTURA_DOS_PAREDOES });
    adicionarPlanalto(juntador, pontos, ALTURA_DOS_PAREDOES, sorteio);
  }
  // Teto de cada túnel: material próprio (fica transparente por dentro)
  const materialDoTeto = aplicarCurvaturaDoMundo(obterMaterial(CORES.rocha, OPCOES_DOS_MAPAS).clone());
  materialDoTeto.transparent = true;
  const tetos = tuneis.map((tunel) => {
    const cantos = criarRetanguloDoSegmento(tunel.de, tunel.ate, tunel.largura + 2.2, 0.3);
    const teto = new THREE.Mesh(criarPecaPorAneis([
      { y: ALTURA_DOS_PAREDOES - 0.7, pontos: cantos },
      { y: ALTURA_DOS_PAREDOES + 0.15, pontos: cantos },
    ]), materialDoTeto);
    cena.add(teto);
    return teto;
  });
  let opacidadeDoTeto = 1;

  // ----- Chapadas com rampa (dá para subir e lutar lá em cima) -----
  const chapadas = [
    // Sudeste: chapada do Campo das Chaminés, rampa vindo do sul
    { centro: [26, 26], raio: 7, altura: 2.8, rampas: [{ de: [26, 39.5], ate: [26, 31.5] }] },
    // Noroeste: chapada das Veredas, rampa vindo do leste, e um segundo andar em cima
    { centro: [-27, -27], raio: 8, altura: 3.2, rampas: [{ de: [-11.5, -27], ate: [-20.5, -27] }] },
    { centro: [-29, -30], raio: 3.5, altura: 4.8, alturaDaBase: 3.2, rampas: [{ de: [-29, -21.2], ate: [-29, -26.4] }] },
  ];
  for (const chapada of chapadas) {
    const pontos = criarPoligonoIrregular(chapada.centro[0], chapada.centro[1], chapada.raio, 9, sorteio, 0.05);
    terreno.push({ tipo: 'planalto', pontos, altura: chapada.altura });
    adicionarPlanalto(juntador, pontos, chapada.altura, sorteio);
    for (const { de, ate } of chapada.rampas) {
      const rampa = { tipo: 'rampa', de, ate, largura: LARGURA_DAS_RAMPAS, alturaDe: chapada.alturaDaBase ?? 0, alturaAte: chapada.altura };
      terreno.push(rampa);
      adicionarRampa(juntador, rampa);
    }
  }

  // ----- Morros suaves (dá para andar por cima) -----
  for (const morro of [
    { tipo: 'morro', x: -12, z: 38, raio: 6, altura: 1.5 },
    { tipo: 'morro', x: 40, z: 42, raio: 6, altura: 1.4 },
    { tipo: 'morro', x: -14, z: -41, raio: 6, altura: 1.6 },
    { tipo: 'morro', x: 9, z: -40, raio: 5, altura: 1.2 },
    { tipo: 'morro', x: -40, z: 8, raio: 5, altura: 1.1 },
  ]) {
    terreno.push(morro);
    adicionarMorro(juntador, morro, sorteio);
  }

  // O terreno já vale (para colocar mobs, árvores e pontos de coleta na altura certa)
  definirTerreno(terreno);

  // ----- Caminhos -----
  const caminhos = [
    [[-24, 44], [-24, 28]], [[-24, 28], [-13, 10]], [[-13, 10], [-13, -4]], [[-13, -4], [-12, -20]], [[-12, -20], [-11.5, -27]],
    [[-24, 28], [-6, 18]], [[-6, 18], [10, 18]], [[10, 18], [30, 11]], [[30, 11], [30, 5]], [[30, -5], [28, -12]],
    [[10, 18], [18, 40]], [[18, 40], [26, 40]],
    [[-12, -20], [-5, -26]], [[5, -26], [13, -25]],
  ];
  for (const [de, ate] of caminhos) adicionarCaminho(juntador, de, ate);
  const estaPertoDeUmCaminho = (x, z, folga) => caminhos.some(([de, ate]) => medirDistanciaAoSegmento(x, z, de, ate) < folga);

  // ----- Sudoeste: ferrovia com vagões tombados -----
  for (let z = 47; z >= 6; z -= 1.3) {
    juntador.adicionar(CORES.dormente, criarCaixa(2.2, 0.12, 0.35), criarMatriz(-36, 0, z));
  }
  for (const x of [-36.7, -35.3]) juntador.adicionar(CORES.trilho, criarCaixa(0.12, 0.22, 41), criarMatriz(x, 0, 26.5));
  const vagaoDeitado = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 1.35);
  for (const [x, z, giro] of [[-32.5, 30, 0.3], [-39.5, 19, -0.5], [-33.5, 11, 1.2]]) {
    juntador.adicionar(CORES.vagao, criarCaixa(1.8, 3.4, 1.7), criarMatriz(x, 0.9, z, giro, 1, vagaoDeitado));
    juntador.adicionar(CORES.tetoDoVagao, criarCaixa(1.9, 0.15, 1.8), criarMatriz(x, 0.9, z, giro, 1, vagaoDeitado));
    // Obstáculo: dois círculos ao longo do vagão deitado
    obstaculos.push({ x: x + Math.cos(giro) * 0.9, z: z - Math.sin(giro) * 0.9, raio: 1.1 }, { x: x - Math.cos(giro) * 0.9, z: z + Math.sin(giro) * 0.9, raio: 1.1 });
  }

  // ----- Noroeste: veredas (poças, buritis e canos vazando) -----
  for (const [x, z, raio] of [[-38, -12, 3.5], [-19, -42, 3], [-40, -34, 2.6]]) {
    const pontos = criarPoligonoIrregular(x, z, raio, 9, sorteio, 0.12);
    juntador.adicionar(CORES.agua, criarPecaPorAneis([{ y: 0.02, pontos }, { y: 0.035, pontos }], { fecharEmbaixo: false }));
    for (let i = 0; i < 3; i++) {
      const angulo = sorteio() * Math.PI * 2;
      const buritiX = x + Math.sin(angulo) * (raio + 1.2);
      const buritiZ = z + Math.cos(angulo) * (raio + 1.2);
      if (obterAlturaDoChao(buritiX, buritiZ) > 0) continue;
      const matriz = criarMatriz(buritiX, 0, buritiZ, sorteio() * 6, 0.9 + sorteio() * 0.3);
      juntador.adicionar(CORES.troncoDoBuriti, criarTroncoDoBuriti(), matriz);
      juntador.adicionar(CORES.folhasDoBuriti, criarFolhasDoBuriti(), matriz);
      obstaculos.push({ x: buritiX, z: buritiZ, raio: 0.35 });
    }
  }
  const canoDeitado = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
  for (const [x, z, giro] of [[-34, -16, 0.4], [-23, -38, -0.8]]) {
    juntador.adicionar(CORES.latao, criarCanoDeitado(), criarMatriz(x, 0.25, z, giro, 1, canoDeitado));
    obstaculos.push({ x: x + Math.cos(giro) * 1, z: z - Math.sin(giro) * 1, raio: 0.5 }, { x: x - Math.cos(giro) * 1, z: z + Math.sin(giro) * 1, raio: 0.5 });
  }

  // ----- Nordeste: arena do Capelobo (anel de pedras com duas entradas) -----
  const pedras = [];
  const entradasDaArena = [Math.atan2(28 - CENTRO_DA_ARENA.x, -12 - CENTRO_DA_ARENA.z), Math.atan2(13 - CENTRO_DA_ARENA.x, -25 - CENTRO_DA_ARENA.z)];
  for (let i = 0; i < 26; i++) {
    const angulo = (i / 26) * Math.PI * 2;
    const estaNaEntrada = entradasDaArena.some((entrada) => Math.abs(Math.atan2(Math.sin(angulo - entrada), Math.cos(angulo - entrada))) < 0.28);
    if (estaNaEntrada) continue;
    const x = CENTRO_DA_ARENA.x + Math.sin(angulo) * RAIO_DA_ARENA;
    const z = CENTRO_DA_ARENA.z + Math.cos(angulo) * RAIO_DA_ARENA;
    if (Math.abs(x) > LIMITE_DO_MAPA || Math.abs(z) > LIMITE_DO_MAPA || obterAlturaDoChao(x, z) > 0) continue;
    pedras.push([x, z, 1.3 + sorteio() * 0.5]);
  }

  // ----- Árvores retorcidas e pedras soltas, sorteadas longe dos caminhos e das paredes -----
  const lugaresOcupados = [[POSICAO_INICIAL.x, POSICAO_INICIAL.z, 5], [CENTRO_DA_ARENA.x, CENTRO_DA_ARENA.z, RAIO_DA_ARENA + 2]];
  const estaLivre = (x, z, folga) =>
    obterAlturaDoChao(x, z) === 0 && obterAlturaDoChao(x + folga, z) === 0 && obterAlturaDoChao(x - folga, z) === 0 &&
    obterAlturaDoChao(x, z + folga) === 0 && obterAlturaDoChao(x, z - folga) === 0 && !acharTunel(x, z) &&
    !estaPertoDeUmCaminho(x, z, folga + 1.6) && Math.abs(x + 36) > folga + 1.5 &&
    lugaresOcupados.every(([ox, oz, raio]) => Math.hypot(x - ox, z - oz) > raio + folga);
  let arvores = 0;
  for (let tentativa = 0; tentativa < 400 && arvores < 38; tentativa++) {
    const x = (sorteio() - 0.5) * (TAMANHO_DO_MAPA - 6);
    const z = (sorteio() - 0.5) * (TAMANHO_DO_MAPA - 6);
    if (!estaLivre(x, z, 1.5)) continue;
    const ehVereda = x < 0 && z < 0;
    const matriz = criarMatriz(x, 0, z, sorteio() * 6, 0.8 + sorteio() * 0.5);
    if (ehVereda && sorteio() < 0.5) {
      juntador.adicionar(CORES.troncoDoBuriti, criarTroncoDoBuriti(), matriz);
      juntador.adicionar(CORES.folhasDoBuriti, criarFolhasDoBuriti(), matriz);
    } else {
      juntador.adicionar(CORES.troncoRetorcido, criarTroncoRetorcido(), matriz);
      juntador.adicionar(CORES.copaSeca, criarCopaSeca(), matriz);
    }
    obstaculos.push({ x, z, raio: 0.4 });
    lugaresOcupados.push([x, z, 2]);
    arvores++;
  }
  for (let tentativa = 0, soltas = 0; tentativa < 300 && soltas < 22; tentativa++) {
    const x = (sorteio() - 0.5) * (TAMANHO_DO_MAPA - 6);
    const z = (sorteio() - 0.5) * (TAMANHO_DO_MAPA - 6);
    if (!estaLivre(x, z, 1.2)) continue;
    pedras.push([x, z, 0.6 + sorteio() * 0.8]);
    lugaresOcupados.push([x, z, 1.5]);
    soltas++;
  }
  for (const [x, z, tamanho] of pedras) {
    juntador.adicionar(CORES.pedra, criarPedra(), criarMatriz(x, obterAlturaDoChao(x, z), z, x * 0.7 + z, tamanho));
    obstaculos.push({ x, z, raio: 0.8 * tamanho });
  }

  juntador.colocarNaCena(cena, [CORES.caminho, CORES.agua]);

  // ----- Cupinzeiros-chaminés (sudeste, um na chapada, e cobertura na arena) -----
  for (const [x, z, tamanho] of [[8, 30, 1], [14, 8, 0.9], [38, 14, 1.1], [41, 30, 0.9], [23, 23, 0.8], [20, -20, 1], [31, -29, 0.9], [22, -32, 0.8]]) {
    const cupinzeiro = new THREE.Group();
    adicionarPecaComContorno(cupinzeiro, 'cupinzeiro', criarCupinzeiro, obterMaterial(CORES.cupinzeiro, OPCOES_DOS_MAPAS), OPCOES_DOS_MAPAS, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(cupinzeiro, 'cano-do-cupinzeiro', criarCanoDoCupinzeiro, obterMaterial(CORES.latao, OPCOES_DOS_MAPAS), OPCOES_DOS_MAPAS, CONTORNO_DOS_DETALHES);
    cupinzeiro.position.set(x, obterAlturaDoChao(x, z), z);
    cupinzeiro.scale.setScalar(tamanho);
    cupinzeiro.rotation.y = x + z;
    cena.add(cupinzeiro);
    obstaculos.push({ x, z, raio: 0.9 * tamanho });
  }

  // ----- Seriemas (uma na chapada do sudeste) e as guardadas para o Capelobo invocar -----
  const mobsDoMapa = criarMobsDoMapa(cena, [
    [-30, 24], [-18, 40], [36, 8], [27, 28], [8, 40], [-36, -21], [-20, -12], [-26, -29],
  ], OPCOES_DOS_MAPAS, QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR);

  // ----- Pontos de coleta (alguns em cima das chapadas) -----
  const pontosDeColeta = criarPontosDeColeta(cena, obstaculos, [
    ['sucata', -31, 37], ['sucata', -41, 3], ['ervaMedicinal', -18, 32],
    ['sucata', 24, 25], ['sucata', 37, 22], ['fungoDeArvore', 6, 34],
    ['ervaMedicinal', -36, -8], ['ervaMedicinal', -22, -39], ['fungoDeArvore', -29, -31], ['fungoDeArvore', -17, -30],
    ['sucata', 17, -30], ['ervaMedicinal', 33, -18],
  ], OPCOES_DOS_MAPAS);

  const chefe = criarCapelobo(cena, CENTRO_DA_ARENA.x, CENTRO_DA_ARENA.z, OPCOES_DOS_MAPAS);

  return {
    cena,
    obstaculos,
    terreno,
    limite: LIMITE_DO_MAPA,
    posicaoInicial: POSICAO_INICIAL,
    anguloInicial: Math.PI, // olhando para o norte (para cima na tela)
    inicioDaNeblina: INICIO_DA_NEBLINA,
    fimDaNeblina: FIM_DA_NEBLINA,
    bonecos: [],
    armadilhas: [],
    mobsDoMapa,
    pontosDeColeta,
    chefe,
    // Toda vez que o jogador entra: Capelobo de pé, seriemas de volta, teto dos túneis inteiro
    reiniciar() {
      mobsDoMapa.reiniciar();
      chefe.reiniciar();
      opacidadeDoTeto = 1;
      materialDoTeto.opacity = 1;
      materialDoTeto.depthWrite = true;
      luzes.forEach((luz, i) => { luz.intensity = intensidadesNormais[i]; });
    },
    // A cada quadro: dentro de um túnel, o teto fica quase invisível e a luz diminui (caverna)
    atualizarCenario(posicaoDoJogador, segundosDoQuadro) {
      const estaNoTunel = Boolean(acharTunel(posicaoDoJogador.x, posicaoDoJogador.z));
      const opacidadeDesejada = estaNoTunel ? OPACIDADE_DO_TETO_POR_DENTRO : 1;
      if (Math.abs(opacidadeDoTeto - opacidadeDesejada) < 0.002) return;
      opacidadeDoTeto += (opacidadeDesejada - opacidadeDoTeto) * (1 - Math.exp(-RAPIDEZ_DO_TETO * segundosDoQuadro));
      materialDoTeto.opacity = opacidadeDoTeto;
      materialDoTeto.depthWrite = opacidadeDoTeto > 0.95;
      // Luz: de 1 (fora) até LUZ_DENTRO_DO_TUNEL (dentro), junto com o teto
      const escuridao = (1 - opacidadeDoTeto) / (1 - OPACIDADE_DO_TETO_POR_DENTRO);
      const fatorDaLuz = 1 - (1 - LUZ_DENTRO_DO_TUNEL) * escuridao;
      luzes.forEach((luz, i) => { luz.intensity = intensidadesNormais[i] * fatorDaLuz; });
      for (const teto of tetos) teto.renderOrder = opacidadeDoTeto < 1 ? 1 : 0;
    },
  };
}
