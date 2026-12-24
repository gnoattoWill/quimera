// A ilha de casa (versão 1.0.53, pedido do dono: "parecida com o hub do Greedy Cave, onde você desliza
// pra um lado e pro outro para passar por diferentes partes do mapa"): comprida, com 3 partes lado a
// lado (versão 1.0.77, pedido do dono; eram 4): a Casa à esquerda, a Praia com a ostra no meio do mapa
// (0, 0), de onde sai a passagem para a ilha 1, e a Praça à direita.
// Só o desenho do chão e das plantas; o que há em cada parte é hub.js, moradores.js e correio.js, e
// quem anda por elas, passeioEmCasa.js.
import * as THREE from 'three';
import { obterMaterial } from './personagem.js';
import { PERFIL_DA_ILHA, criarCoqueiro, criarPedraSolta, pintarManchasDaGrama, pintarPorAltura } from './ilhas.js';

const METROS_ENTRE_PARTES = 9;
export const PARTES_DE_CASA = [
  { id: 'casa', nome: 'Casa', x: -METROS_ENTRE_PARTES },
  { id: 'praia', nome: 'Praia', x: 0 },
  { id: 'praca', nome: 'Praça', x: METROS_ENTRE_PARTES },
];
// De onde até onde vai a parte reta da ilha (x); depois vêm as pontas redondas
export const COMECO_DE_CASA = -METROS_ENTRE_PARTES;
export const FIM_DE_CASA = METROS_ENTRE_PARTES;
const COMPRIMENTO_DE_CASA = FIM_DE_CASA - COMECO_DE_CASA;
export const Z_DA_TRILHA = 1.9; // onde o macaquinho anda de uma parte para a outra
const PEDACOS_DA_PONTA = 22;
const PEDACOS_DA_RETA = 20; // a curvatura do mundo dobra por eles
const ANEIS_DA_GRAMA = [0, 1.6, 3.2, 4.8, 6.4, 7.7];
// As três camadas do chão, abaixo da sombra do macaquinho (0,02): assim ela aparece
const ALTURA_DA_AREIA_DE_BAIXO = -0.06;
const ALTURA_DA_GRAMA = -0.025; // a trilha fica no 0
const LADOS_DA_GRAMA = 44;
const GRAMA_PARA_O_MEIO = 4.9; // metros do meio da Casa (ou da Praça) até a areia da Praia
const MEIA_LARGURA_DA_TRILHA = 0.75;
// [x, z, giro] e [x, z, tamanho, altura]
export const COQUEIROS = [[-13.6, -4.6, 0.6], [-12.4, -7, 2.4], [-5.4, -6.8, 1.4], [-3.9, -7.9, 3.6], [3.9, -7.7, 5.2], [5.2, -7, 0.4], [13.4, -7.2, 0.2], [15, -4.6, 2.2]];
export const PEDRAS = [[-14.4, -1.8, 0.8, 1.1], [-6.3, -5, 0.7, 0.9], [4.5, -4.6, 0.8, 1.1], [12.4, -5.6, 0.9, 1.3]];

// Contorno da ilha a "raio" metros do meio: duas meias voltas ligadas por duas retas
function criarContorno(raio) {
  const pontos = [];
  for (let i = 0; i <= PEDACOS_DA_PONTA; i++) {
    const angulo = (i / PEDACOS_DA_PONTA) * Math.PI; // a ponta leste, do sul para o norte
    pontos.push([FIM_DE_CASA + Math.sin(angulo) * raio, Math.cos(angulo) * raio]);
  }
  for (let i = 1; i < PEDACOS_DA_RETA; i++) pontos.push([FIM_DE_CASA + (-COMPRIMENTO_DE_CASA * i) / PEDACOS_DA_RETA, -raio]);
  for (let i = 0; i <= PEDACOS_DA_PONTA; i++) {
    const angulo = Math.PI + (i / PEDACOS_DA_PONTA) * Math.PI;
    pontos.push([COMECO_DE_CASA + Math.sin(angulo) * raio, Math.cos(angulo) * raio]);
  }
  for (let i = PEDACOS_DA_RETA - 1; i > 0; i--) pontos.push([FIM_DE_CASA + (-COMPRIMENTO_DE_CASA * i) / PEDACOS_DA_RETA, raio]);
  return pontos;
}
// Liga os contornos vizinhos. aneis: [[x, y, z], ...] de cada um, do meio para fora
function ligarAneis(aneis) {
  const vertices = [];
  for (let k = 0; k < aneis.length - 1; k++) {
    const [dentro, fora] = [aneis[k], aneis[k + 1]];
    for (let i = 0; i < dentro.length; i++) {
      const j = (i + 1) % dentro.length;
      vertices.push(...dentro[i], ...fora[i], ...fora[j], ...dentro[i], ...fora[j], ...dentro[j]);
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometria.computeVertexNormals();
  return geometria;
}

const criarAreia = () => pintarPorAltura(
  ligarAneis(PERFIL_DA_ILHA.map(([raio, altura]) => criarContorno(raio).map(([x, z]) => [x, raio <= 8 ? ALTURA_DA_AREIA_DE_BAIXO : altura, z]))),
  (altura) => (altura < -0.2 ? 'molhada' : 'seca'),
);
// Duas manchas de grama, a da Casa e a da Praça; entre elas é praia de areia (versão 1.0.81, pedido do dono)
const criarManchaDeGrama = (meioX, ladoDeFora) => ligarAneis(ANEIS_DA_GRAMA.map((raio) => {
  const fracao = raio / ANEIS_DA_GRAMA.at(-1);
  return Array.from({ length: LADOS_DA_GRAMA }, (_, i) => {
    const angulo = (i / LADOS_DA_GRAMA) * Math.PI * 2;
    const [lado, fundo] = [Math.sin(angulo), Math.cos(angulo)];
    const alcance = Math.sign(lado) === ladoDeFora ? raio : fracao * GRAMA_PARA_O_MEIO;
    // A borda ondula
    const onda = fracao === 1 ? 1 + 0.05 * Math.sin(angulo * 5 + meioX) + 0.03 * Math.sin(angulo * 9) : 1;
    // Mais quadrada que um círculo, para cobrir os cantos
    return [meioX + Math.sign(lado) * Math.abs(lado) ** 0.8 * alcance * onda, ALTURA_DA_GRAMA, fundo * raio * onda];
  });
}));
// A trilha de areia: passa pelas 3 partes, sobe até a porta da casa e até a passagem
function criarTrilha() {
  const vertices = [];
  const fita = (pontos) => {
    const lados = pontos.map(([x, z], i) => {
      const [antes, depois] = [pontos[Math.max(0, i - 1)], pontos[Math.min(pontos.length - 1, i + 1)]];
      const tamanho = Math.hypot(depois[0] - antes[0], depois[1] - antes[1]) || 1;
      const largura = MEIA_LARGURA_DA_TRILHA * (1 + 0.14 * Math.sin(i * 1.9) + 0.08 * Math.sin(i * 4.3));
      const [ladoX, ladoZ] = [((depois[1] - antes[1]) / tamanho) * largura, (-(depois[0] - antes[0]) / tamanho) * largura];
      return [[x - ladoX, 0, z - ladoZ], [x + ladoX, 0, z + ladoZ]];
    });
    for (let i = 0; i < lados.length - 1; i++) vertices.push(...lados[i][0], ...lados[i][1], ...lados[i + 1][1], ...lados[i][0], ...lados[i + 1][1], ...lados[i + 1][0]);
  };
  const reta = (deX, deZ, ateX, ateZ, quantos) => Array.from({ length: quantos + 1 }, (_, i) => [deX + ((ateX - deX) * i) / quantos, deZ + ((ateZ - deZ) * i) / quantos]);
  fita(reta(COMECO_DE_CASA - 0.7, Z_DA_TRILHA, FIM_DE_CASA + 0.7, Z_DA_TRILHA, 28));
  fita(reta(COMECO_DE_CASA, Z_DA_TRILHA, COMECO_DE_CASA, -1, 5));
  fita(reta(0, Z_DA_TRILHA, 0, -8.6, 14));
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometria.computeVertexNormals();
  return geometria;
}

// No formato dos modelos de ilha (ilhas.js). Nada aqui quebra: em casa não se luta
export function criarModeloDeCasa(paleta, opcoes) {
  const grupo = new THREE.Group();
  grupo.add(
    new THREE.Mesh(criarAreia(), obterMaterial(paleta.areia, opcoes, { degrade: true })),
    ...[[COMECO_DE_CASA, -1], [FIM_DE_CASA, 1]].map(([meioX, ladoDeFora]) => new THREE.Mesh(
      pintarManchasDaGrama(criarManchaDeGrama(meioX, ladoDeFora), paleta.grama, paleta.gramaClara), obterMaterial(0xffffff, opcoes, { degrade: true }),
    )),
    new THREE.Mesh(criarTrilha(), obterMaterial(paleta.areia, opcoes)),
  );
  for (const [x, z, giro] of COQUEIROS) {
    const coqueiro = criarCoqueiro(paleta, opcoes);
    coqueiro.position.set(x, 0, z);
    coqueiro.rotation.y = giro;
    grupo.add(coqueiro);
  }
  for (const [x, z, tamanho, altura] of PEDRAS) {
    const pedra = criarPedraSolta(paleta, opcoes);
    pedra.position.set(x, 0, z);
    pedra.scale.set(tamanho, altura, tamanho);
    pedra.rotation.y = x;
    grupo.add(pedra);
  }
  return { grupo, solidosLocais: [], malhasQueEscondem: [], buracosLocais: [] };
}
