// Peças das ilhas (versão 1.0.7): as medidas delas, as pedras, os coqueiros, as colunas e a passagem que liga duas.
// O chão é de blocos (pisoDeBlocos.js) em todas desde a versão 1.1.10; as ilhas são montadas em ilhaDeBlocos.js e
// ilhaDeCasa.js. Onde se pisa é terreno.js, e quem sobe, afunda e troca as ilhas é o arquipélago (mapaDaArena.js).
// Modelos segundo o MODELAGEM.md: low poly, vértices à mão, toon de 2 tons e contorno preto.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D } from './geometriaFacetada.js';
import { criarGeometriaDaPassagem } from './pisoDeBlocos.js';
import { criarCostelasDeBaleia, ALTURA_DAS_COSTELAS, COR_DAS_COSTELAS } from './plantasDoAbismo.js';

// ===== Valores para ajustar testando =====
// Versão 1.0.13 (pedido do dono: "faça as ilhas menores"): raio de 14 m para 10 m
export const RAIO_DA_ILHA = 10; // metros: o topo plano (onde se anda)
export const NIVEL_DO_MAR = -0.45; // metros (o topo da ilha fica no 0)
export const MEIA_LARGURA_DA_PASSAGEM = 2.25; // metros (onde se anda)
// Perfil da ilha (do meio para fora): [raio, altura]. A praia desce até o mar e continua embaixo.
const PERFIL_DA_ILHA = [[0, 0], [2, 0], [4, 0], [6, 0], [8, 0], [RAIO_DA_ILHA, 0],
  [RAIO_DA_ILHA + 1.2, -0.6], [RAIO_DA_ILHA + 2.5, -1.4], [RAIO_DA_ILHA + 3.5, -7]];
// Perfil da passagem (da beira para fora): [distância do meio, altura]
const PERFIL_DA_PASSAGEM = [[MEIA_LARGURA_DA_PASSAGEM, 0.015], [3.6, -1.4], [4.2, -7]];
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

// ---------- Geometrias (criadas uma vez) ----------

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

// Uma pedra com 1 m de raio e de altura (a ilha de casa, ilhaDeCasa.js)
export function criarPedraSolta(paleta, opcoes) {
  const pedra = new THREE.Group();
  adicionarPecaComContorno(pedra, 'pedraDaIlha', criarPedraDaIlha, obterMaterial(paleta.rocha, opcoes), opcoes, CONTORNO_DO_CORPO);
  return pedra;
}

// Passagem de "comprimento" metros, saindo do ponto do grupo para -z. Devolve { grupo, pintar(paleta) }: a cor é a da
// ilha de onde ela sai (versão 1.1.10)
export function criarModeloDaPassagem(paleta, opcoes, comprimento) {
  const lerMaterial = ({ areia }) => obterMaterial(areia, opcoes, { degrade: true });
  const malha = new THREE.Mesh(obterGeometriaGuardada('passagem' + comprimento, () => criarGeometriaDaPassagem(comprimento, PERFIL_DA_PASSAGEM)), lerMaterial(paleta));
  const grupo = new THREE.Group();
  grupo.add(malha);
  return { grupo, pintar(outraPaleta) { malha.material = lerMaterial(outraPaleta); } };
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

// Geometrias grandes guardadas por nome (todas as passagens usam a mesma)
const geometriasGuardadas = new Map();
function obterGeometriaGuardada(nome, criar) {
  if (!geometriasGuardadas.has(nome)) geometriasGuardadas.set(nome, criar());
  return geometriasGuardadas.get(nome);
}
