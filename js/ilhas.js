// Peças das ilhas tropicais (versão 1.0.7, pedido do dono: "a ilha com um visual mais alegre,
// tons mais claros, coqueiros, grama e areia"; GDD 8.2 e 13). Só o desenho: onde se pisa é
// terreno.js, e quem sobe, afunda e troca as ilhas é o arquipélago (mapaDaArena.js).
// - ILHA: um "bolo" de areia (topo plano de RAIO_DA_ILHA m, praia descendo até o mar e a base
//   embaixo d'água), um tapete de grama verde-clara no meio, pedras claras e coqueiros. A ENTRADA
//   fica no sul (+z) e a SAÍDA no norte (-z): pedras e coqueiros ficam fora desses caminhos.
// - PASSAGEM: uma faixa de areia, com a mesma praia dos lados, que liga duas ilhas.
// Desde a versão 1.1.8 as ilhas onde se luta são de blocos e sorteadas (ilhaDeBlocos.js); a redonda daqui ficou para a do
// vendedor e a da macaquinha. As pedras, os coqueiros e as colunas são as mesmas peças.
// Modelos segundo o MODELAGEM.md: low poly, vértices à mão, toon de 2 tons e contorno preto.
// Cada ilha é criada uma vez (são só 2, reaproveitadas); a geometria de cada peça é a mesma
// para todas as cópias.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D } from './geometriaFacetada.js';
import { criarCostelasDeBaleia, ALTURA_DAS_COSTELAS, COR_DAS_COSTELAS } from './plantasDoAbismo.js';

// ===== Valores para ajustar testando =====
// Versão 1.0.13 (pedido do dono: "faça as ilhas menores"): raio de 14 m para 10 m
export const RAIO_DA_ILHA = 10; // metros: o topo plano (onde se anda)
export const NIVEL_DO_MAR = -0.45; // metros (o topo da ilha fica no 0)
export const MEIA_LARGURA_DA_PASSAGEM = 2.25; // metros (onde se anda)
const RAIO_DA_GRAMA = 7.6;
const PEDACOS_DA_VOLTA = 48;
// Perfil da ilha (do meio para fora): [raio, altura]. A praia desce até o mar e continua embaixo.
export const PERFIL_DA_ILHA = [[0, 0], [2, 0], [4, 0], [6, 0], [8, 0], [RAIO_DA_ILHA, 0],
  [RAIO_DA_ILHA + 1.2, -0.6], [RAIO_DA_ILHA + 2.5, -1.4], [RAIO_DA_ILHA + 3.5, -7]];
// Perfil da passagem (do meio para o lado): [distância do meio, altura]
const PERFIL_DA_PASSAGEM = [[0, 0.015], [MEIA_LARGURA_DA_PASSAGEM, 0.015], [3.6, -1.4], [4.2, -7]];
const METROS_POR_PEDACO_DA_PASSAGEM = 1.5; // divisões ao longo dela (a curvatura do mundo dobra por elas)
// Coqueiro (metros, antes da escala)
const ALTURA_DO_COQUEIRO = 4.4;
const CURVA_DO_COQUEIRO = 0.35; // quanto o topo do tronco sai para o lado
const RAIO_DO_TRONCO = 0.24;
const RAIO_DO_TRONCO_NO_CHAO = 0.3; // o tronco, para quem anda (terreno.js)
const QUANTIDADE_DE_FOLHAS = 7;
// Ilha vulcânica (versão 1.0.21)
const ALTURAS_DAS_COLUNAS = [2.6, 2.0, 1.4]; // metros: as 3 colunas de basalto de cada grupo
const RAIO_DA_COLUNA = 0.27;
const RAIO_DO_GRUPO_DE_COLUNAS = 0.55; // para quem anda (terreno.js)
// ========================================

// Disposição das pedras e dos coqueiros de cada ilha (uma só para cada desde a versão 1.1.0).
// Ângulo: 0 = sul (+z, entrada), π = norte (saída); a entrada e a saída ficam livres (±40°).
// Pedra: { raio da roda, ângulo, tamanho (raio), altura }. Coqueiro: { raio da roda, ângulo, giro }.
const DISPOSICAO = {
  pedras: [[4.5, 1.25, 1.0, 2.0], [4.2, -1.9, 0.9, 1.6], [6.3, 2.15, 1.1, 2.3]],
  coqueiros: [[8.6, 0.95, 0.4], [8.8, 1.7, 2.1], [8.4, -1.15, 4.0], [8.7, -2.15, 1.2]],
};

// A da macaquinha: só nas beiras, para nada tapar o piquenique nem o sol
const DISPOSICAO_DA_FINAL = {
  pedras: [[7.9, 1.15, 0.8, 1]],
  coqueiros: [[8.8, -2.05, 0.4], [8.6, -1.4, 2.1], [8.7, -0.8, 1.2], [8.8, 1.6, 5.5], [8.7, 0.75, 4]],
};

// ---------- Geometrias (criadas uma vez) ----------

// Perfil girado em volta do meio (como num torno): a areia da ilha inteira
function criarGeometriaDaAreia(perfil = PERFIL_DA_ILHA) {
  const pontos = perfil.map(([raio, altura]) => new THREE.Vector2(raio, altura));
  const geometria = new THREE.LatheGeometry(pontos, PEDACOS_DA_VOLTA);
  return pintarPorAltura(geometria.toNonIndexed(), (altura) => (altura < -0.2 ? 'molhada' : 'seca'));
}

// Tapete de grama com a borda ondulada, em anéis (a curvatura do mundo dobra por eles)
function criarGeometriaDaGrama(raioDaGrama = RAIO_DA_GRAMA) {
  const geometria = new THREE.RingGeometry(0, raioDaGrama, PEDACOS_DA_VOLTA, 8);
  geometria.rotateX(-Math.PI / 2);
  const posicoes = geometria.attributes.position;
  for (let i = 0; i < posicoes.count; i++) {
    const x = posicoes.getX(i);
    const z = posicoes.getZ(i);
    const raio = Math.hypot(x, z);
    if (raio < raioDaGrama - 0.01) continue;
    const angulo = Math.atan2(z, x);
    const borda = 1 + 0.05 * Math.sin(angulo * 7) + 0.03 * Math.sin(angulo * 17);
    posicoes.setX(i, x * borda);
    posicoes.setZ(i, z * borda);
  }
  geometria.translate(0, 0.03, 0);
  return geometria; // com vértices divididos: as manchas da grama saem suaves (pintarManchasDaGrama)
}

// Cores por vértice (o material multiplica): areia seca e molhada, ou grama em manchas
export function pintarPorAltura(geometria, escolherTom) {
  const cores = new Float32Array(geometria.attributes.position.count * 3);
  const posicoes = geometria.attributes.position;
  for (let i = 0; i < posicoes.count; i += 3) {
    // Um tom por triângulo (a altura mais baixa dele), para as faixas ficarem retas
    const altura = Math.min(posicoes.getY(i), posicoes.getY(i + 1), posicoes.getY(i + 2));
    const tom = escolherTom(altura) === 'molhada' ? 0.86 : 1;
    for (let k = 0; k < 3; k++) cores.set([tom, tom * 0.97, tom * 0.94], (i + k) * 3);
  }
  geometria.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  return geometria;
}

// Manchas de grama mais clara: cada vértice sorteia o tom pela posição e a cor se mistura entre
// eles (manchas redondas e suaves)
export function pintarManchasDaGrama(geometria, corDaGrama, corClara) {
  const escura = new THREE.Color(corDaGrama);
  const clara = new THREE.Color(corClara);
  const cor = new THREE.Color();
  const cores = new Float32Array(geometria.attributes.position.count * 3);
  const posicoes = geometria.attributes.position;
  for (let i = 0; i < posicoes.count; i++) {
    const x = posicoes.getX(i);
    const z = posicoes.getZ(i);
    const mancha = Math.sin(x * 0.45 + 1.3) * Math.cos(z * 0.5) + 0.35 * Math.sin((x - z) * 0.9);
    cor.copy(mancha > 0.3 ? clara : escura);
    cores.set([cor.r, cor.g, cor.b], i * 3);
  }
  geometria.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  return geometria;
}

// Faixa de areia de "comprimento" metros ao longo de -z (começa no 0), com a praia dos lados
function criarGeometriaDaPassagem(comprimento) {
  const pedacos = Math.max(2, Math.ceil(comprimento / METROS_POR_PEDACO_DA_PASSAGEM));
  const perfil = [...PERFIL_DA_PASSAGEM.slice().reverse().map(([lado, altura]) => [-lado, altura]), ...PERFIL_DA_PASSAGEM.slice(1)];
  const vertices = [];
  for (let passo = 0; passo < pedacos; passo++) {
    const z0 = (-comprimento * passo) / pedacos;
    const z1 = (-comprimento * (passo + 1)) / pedacos;
    for (let k = 0; k < perfil.length - 1; k++) {
      const [xa, ya] = perfil[k];
      const [xb, yb] = perfil[k + 1];
      vertices.push(xa, ya, z0, xb, yb, z0, xb, yb, z1);
      vertices.push(xa, ya, z0, xb, yb, z1, xa, ya, z1);
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometria.computeVertexNormals();
  return pintarPorAltura(geometria, (altura) => (altura < -0.2 ? 'molhada' : 'seca'));
}

// Pedra de topo achatado (dá para ficar em pé em cima), 1 m de raio e 1 m de altura
const criarPedraDaIlha = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 1, 0.95).map(([x, z], i) => [x * (i % 2 ? 1.06 : 0.94), z]) },
  { y: 0.5, pontos: anelRedondo(7, 0.96, 0.92).map(([x, z], i) => [x * (i % 3 ? 1 : 1.07), z * (i % 2 ? 0.94 : 1.04)]) },
  { y: 0.88, pontos: anelRedondo(7, 0.76, 0.72).map(([x, z]) => [x + 0.03, z - 0.02]) },
  { y: 1, pontos: anelRedondo(7, 0.55, 0.52).map(([x, z]) => [x + 0.04, z - 0.03]) },
], { fecharEmbaixo: false });

// Bloco de gelo (versão 1.0.37): mais reto e quebrado que a pedra, com neve por cima
const criarBlocoDeGelo = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 1, 0.96).map(([x, z], i) => [x * (i % 2 ? 1.04 : 0.95), z]), luz: 0.85 },
  { y: 0.62, pontos: anelRedondo(6, 0.98, 0.9).map(([x, z], i) => [x * (i % 3 ? 1 : 0.92), z * (i % 2 ? 1.05 : 0.94)]), luz: 1 },
  { y: 0.93, pontos: anelRedondo(6, 0.82, 0.76), luz: 1.15 },
], { fecharEmbaixo: false });
const criarNeveDoBloco = () => criarPecaPorAneis([
  { y: 0.86, pontos: anelRedondo(7, 0.9, 0.84).map(([x, z], i) => [x * (i % 2 ? 1.05 : 0.92), z * (i % 3 ? 1 : 0.9)]) },
  { y: 0.95, pontos: anelRedondo(7, 0.86, 0.8) },
  { y: 1, pontos: anelRedondo(7, 0.58, 0.54) },
], { fecharEmbaixo: false });
// Tronco do coqueiro: anéis subindo e entortando para +x, com os gomos marcados
const criarTroncoDoCoqueiro = () => {
  const aneis = [];
  const quantidadeDeAneis = 9;
  for (let i = 0; i < quantidadeDeAneis; i++) {
    const subida = i / (quantidadeDeAneis - 1);
    const y = subida * ALTURA_DO_COQUEIRO;
    const desvio = CURVA_DO_COQUEIRO * subida * subida;
    const raio = RAIO_DO_TRONCO * (1.15 - 0.35 * subida) * (i % 2 ? 0.92 : 1.05); // gomos
    aneis.push({ pontos: anelRedondo(6, raio, raio).map(([x, z]) => [x + desvio, y, z]) });
  }
  return criarPecaPorAneis3D(aneis);
};

// Coco: bolinha de 6 lados
const criarCoco = () => criarPecaPorAneis([
  { y: -0.15, pontos: [[0, 0]] },
  { y: -0.06, pontos: anelRedondo(6, 0.15, 0.15) },
  { y: 0.08, pontos: anelRedondo(6, 0.14, 0.14) },
  { y: 0.15, pontos: [[0, 0]] },
]);

// Folha do coqueiro: comprida, saindo para +x e caindo na ponta (os pontos da borda)
const PONTOS_DA_FOLHA = [
  [0, 0, 0], [0.5, 0.08, 0.26], [1.1, -0.08, 0.32], [1.7, -0.48, 0.22], [2.2, -1.0, 0],
  [1.7, -0.48, -0.22], [1.1, -0.08, -0.32], [0.5, 0.08, -0.26],
];

// Fita deitada passando pelos pontos [[x, z], ...], afinando até a ponta
export function adicionarFitaNoChao(vertices, pontos, larguraDoComeco, altura) {
  const ultimo = pontos.length - 1;
  if (ultimo < 1) return;
  const lados = pontos.map(([x, z], k) => {
    const [antesX, antesZ] = pontos[Math.max(0, k - 1)];
    const [depoisX, depoisZ] = pontos[Math.min(ultimo, k + 1)];
    const direcaoX = depoisX - antesX;
    const direcaoZ = depoisZ - antesZ;
    const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
    const meiaLargura = (larguraDoComeco * (1 - 0.8 * (k / ultimo))) / 2;
    return [
      [x - (direcaoZ / tamanho) * meiaLargura, altura, z + (direcaoX / tamanho) * meiaLargura],
      [x + (direcaoZ / tamanho) * meiaLargura, altura, z - (direcaoX / tamanho) * meiaLargura],
    ];
  });
  for (let k = 0; k < ultimo; k++) {
    const [esquerdaA, direitaA] = lados[k];
    const [esquerdaB, direitaB] = lados[k + 1];
    vertices.push(...esquerdaA, ...direitaA, ...direitaB, ...esquerdaA, ...direitaB, ...esquerdaB);
  }
}

// Coluna de basalto: prisma de 6 lados com o topo cortado meio torto
const criarColunaDeBasalto = (altura) => () => criarPecaPorAneis3D([
  { pontos: anelRedondo(6, RAIO_DA_COLUNA, RAIO_DA_COLUNA, false).map(([x, z]) => [x, 0, z]) },
  { pontos: anelRedondo(6, RAIO_DA_COLUNA * 0.96, RAIO_DA_COLUNA * 0.96, false).map(([x, z]) => [x, altura - 0.12 + x * 0.25, z]) },
]);

// Buraco na rocha: uma borda baixa de pedra em volta (dá para andar por cima) e o fundo preto
const criarBordaDoBuraco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(9, 1.05, 1.05).map(([x, z], i) => [x * (i % 2 ? 1.08 : 0.94), z * (i % 3 ? 1 : 1.08)]) },
  { y: 0.17, pontos: anelRedondo(9, 0.84, 0.84).map(([x, z], i) => [x * (i % 2 ? 0.96 : 1.05), z]) },
  { y: 0.09, pontos: anelRedondo(9, 0.64, 0.64) },
], { fecharEmbaixo: false, fecharEmCima: false });
const criarFundoDoBuraco = () => criarPecaPorAneis([
  { y: 0.07, pontos: anelRedondo(9, 0.68, 0.68) },
  { y: 0.09, pontos: anelRedondo(9, 0.66, 0.66) },
], { fecharEmbaixo: false });

// (o visualizador também usa, embaixo da Moreia)
export function adicionarBuraco(grupo, paleta, opcoes, x = 0, z = 0) {
  adicionarPecaComContorno(grupo, 'bordaDoBuraco', criarBordaDoBuraco, obterMaterial(paleta.rocha, opcoes), opcoes, CONTORNO_DO_CORPO, x, 0, z);
  adicionarPecaComContorno(grupo, 'fundoDoBuraco', criarFundoDoBuraco, obterMaterial(0x0c0608, opcoes), opcoes, 0, x, 0, z);
}

// ---------- Modelos ----------

// Grupo de 3 colunas de basalto (pedra preta), no lugar de um coqueiro na ilha vulcânica
function criarGrupoDeColunas(paleta, opcoes) {
  const grupo = new THREE.Group();
  const material = obterMaterial(paleta.basalto, opcoes);
  const lugares = [[0, 0], [0.3, 0.24], [-0.16, 0.33]];
  ALTURAS_DAS_COLUNAS.forEach((altura, i) => {
    adicionarPecaComContorno(grupo, 'colunaDeBasalto' + i, criarColunaDeBasalto(altura), material, opcoes, CONTORNO_DO_CORPO, lugares[i][0], 0, lugares[i][1]);
  });
  return grupo;
}

export function criarCoqueiro(paleta, opcoes) {
  const coqueiro = new THREE.Group();
  adicionarPecaComContorno(coqueiro, 'troncoDoCoqueiro', criarTroncoDoCoqueiro, obterMaterial(paleta.troncoDoCoqueiro, opcoes), opcoes, CONTORNO_DO_CORPO);
  const copa = new THREE.Group();
  copa.position.set(CURVA_DO_COQUEIRO, ALTURA_DO_COQUEIRO - 0.05, 0);
  coqueiro.add(copa);
  const materialDaFolha = obterMaterial(paleta.folhaDoCoqueiro, opcoes);
  for (let i = 0; i < QUANTIDADE_DE_FOLHAS; i++) {
    const folha = new THREE.Group();
    folha.rotation.y = (i / QUANTIDADE_DE_FOLHAS) * Math.PI * 2 + (i % 2) * 0.2;
    folha.rotation.z = (i % 3) * 0.12 - 0.05; // umas mais caídas que as outras
    adicionarFolhaComContorno(folha, 'folhaDoCoqueiro', PONTOS_DA_FOLHA, materialDaFolha, opcoes, 1.08, [0, -0.012, 0]);
    copa.add(folha);
  }
  const materialDoCoco = obterMaterial(paleta.coco, opcoes);
  for (let i = 0; i < 3; i++) {
    const angulo = (i / 3) * Math.PI * 2 + 0.4;
    adicionarPecaComContorno(copa, 'coco', criarCoco, materialDoCoco, opcoes, CONTORNO_DO_CORPO, Math.cos(angulo) * 0.2, -0.22, Math.sin(angulo) * 0.2);
  }
  return coqueiro;
}

// A pedra de cada tema, com 1 m de raio e de altura (bloco de gelo com neve no gelo)
export function criarPedraDoTema(paleta, opcoes, tipo) {
  if (tipo !== 'gelo') return criarPedraSolta(paleta, opcoes);
  const bloco = new THREE.Group();
  adicionarPecaComContorno(bloco, 'blocoDeGelo', criarBlocoDeGelo, obterMaterial(paleta.rocha, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(bloco, 'neveDoBloco', criarNeveDoBloco, obterMaterial(paleta.neve, opcoes), opcoes, CONTORNO_DO_CORPO);
  return bloco;
}
// O que há de alto em cada tema: coqueiro; colunas de basalto ou de gelo (sólidas como as pedras); costelas de baleia
// no Abismo. Devolve { modelo, raio, altura, raioDoTopo, ehCoqueiro, coresDosPedacos }
export function criarAltoDaIlha(paleta, opcoes, tipo) {
  if (tipo === 'abismo') return { modelo: criarCostelasDeBaleia(opcoes), raio: 0.6, altura: ALTURA_DAS_COSTELAS, raioDoTopo: 0.2, ehCoqueiro: false, coresDosPedacos: [COR_DAS_COSTELAS] };
  if (tipo === 'vulcanica' || tipo === 'gelo') {
    return { modelo: criarGrupoDeColunas(paleta, opcoes), raio: RAIO_DO_GRUPO_DE_COLUNAS, altura: ALTURAS_DAS_COLUNAS[0] - 0.15, raioDoTopo: RAIO_DA_COLUNA * 0.8, ehCoqueiro: false, coresDosPedacos: [paleta.basalto] };
  }
  return { modelo: criarCoqueiro(paleta, opcoes), raio: RAIO_DO_TRONCO_NO_CHAO, altura: ALTURA_DO_COQUEIRO - 0.6, raioDoTopo: 0, ehCoqueiro: true };
}

// A ilha tropical redonda: a do vendedor e, com ehFinal, a da macaquinha. Devolve { grupo, solidosLocais,
// malhasQueEscondem, buracosLocais, pocasLocais }: os sólidos em volta do meio dela (o arquipélago soma a posição)
export function criarModeloDaIlha(paleta, opcoes, ehFinal = false) {
  const grupo = new THREE.Group();
  const areia = new THREE.Mesh(obterGeometriaGuardada('areiaDaIlha', criarGeometriaDaAreia), obterMaterial(paleta.areia, opcoes, { degrade: true }));
  const grama = new THREE.Mesh(
    obterGeometriaGuardada('gramaDaIlha', () => pintarManchasDaGrama(criarGeometriaDaGrama(), paleta.grama, paleta.gramaClara)),
    obterMaterial(0xffffff, opcoes, { degrade: true })
  );
  grupo.add(areia, grama);
  const disposicao = ehFinal ? DISPOSICAO_DA_FINAL : DISPOSICAO;
  const solidosLocais = [];
  const malhasQueEscondem = [];
  const porPeca = (peca, raioDaRoda, angulo, giro, dados) => {
    const x = Math.sin(angulo) * raioDaRoda;
    const z = Math.cos(angulo) * raioDaRoda;
    peca.position.set(x, 0, z);
    peca.rotation.y = giro;
    grupo.add(peca);
    malhasQueEscondem.push(peca.children[0]);
    solidosLocais.push({ x, z, ...dados, modelo: peca });
  };
  for (const [raioDaRoda, angulo, tamanho, altura] of disposicao.pedras) {
    const pedra = criarPedraSolta(paleta, opcoes);
    pedra.scale.set(tamanho, altura, tamanho);
    // O topo plano da pedra tem uns 55% do raio: dá para ficar em cima dele
    porPeca(pedra, raioDaRoda, angulo, angulo * 2.3, { raio: tamanho, altura, raioDoTopo: tamanho * 0.5, ehCoqueiro: false, coresDosPedacos: [paleta.rocha] });
  }
  for (const [raioDaRoda, angulo, giro] of disposicao.coqueiros) {
    const { modelo, ...dados } = criarAltoDaIlha(paleta, opcoes, 'tropical');
    porPeca(modelo, raioDaRoda, angulo, giro, dados);
  }
  return { grupo, solidosLocais, malhasQueEscondem, buracosLocais: [], pocasLocais: [] };
}

// Uma pedra com 1 m de raio e de altura (a ilha de casa, ilhaDeCasa.js)
export function criarPedraSolta(paleta, opcoes) {
  const pedra = new THREE.Group();
  adicionarPecaComContorno(pedra, 'pedraDaIlha', criarPedraDaIlha, obterMaterial(paleta.rocha, opcoes), opcoes, CONTORNO_DO_CORPO);
  return pedra;
}

// Passagem de areia de "comprimento" metros, saindo do ponto do grupo para -z
export function criarModeloDaPassagem(paleta, opcoes, comprimento) {
  const grupo = new THREE.Group();
  grupo.add(new THREE.Mesh(obterGeometriaGuardada('passagem' + comprimento, () => criarGeometriaDaPassagem(comprimento)), obterMaterial(paleta.areia, opcoes, { degrade: true })));
  return grupo;
}

// Até onde vai a praia (metros do meio) quando a peça está na altura "altura": onde o perfil
// cruza o nível do mar. 0 = a peça está toda embaixo d'água. (A água desenha a espuma ali.)
function medirCostaDoPerfil(perfil, altura) {
  const alturaQueChegaNoMar = NIVEL_DO_MAR - altura;
  if (perfil[0][1] < alturaQueChegaNoMar) return 0; // o topo ainda está embaixo d'água
  for (let i = 0; i < perfil.length - 1; i++) {
    const [distanciaA, alturaA] = perfil[i];
    const [distanciaB, alturaB] = perfil[i + 1];
    if (alturaB > alturaQueChegaNoMar) continue;
    const fracao = (alturaA - alturaQueChegaNoMar) / Math.max(0.0001, alturaA - alturaB);
    return distanciaA + (distanciaB - distanciaA) * fracao;
  }
  return perfil[perfil.length - 1][0];
}
export const medirCostaDaIlha = (altura) => medirCostaDoPerfil(PERFIL_DA_ILHA, altura);
export const medirCostaDaPassagem = (altura) => medirCostaDoPerfil(PERFIL_DA_PASSAGEM, altura);

// Geometrias grandes guardadas por nome (as duas ilhas usam as mesmas)
const geometriasGuardadas = new Map();
function obterGeometriaGuardada(nome, criar) {
  if (!geometriasGuardadas.has(nome)) geometriasGuardadas.set(nome, criar());
  return geometriasGuardadas.get(nome);
}
