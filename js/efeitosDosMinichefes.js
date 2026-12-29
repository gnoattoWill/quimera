// O que os golpes dos minichefes desenham (versão 1.2.10), e os da Tamarutaca e da Moreia (1.2.12): as marcas e os barris são do lápis (lapisDeEfeitos.js); aqui, as
// bolas, os cristais, as chamas, as bolhas, as colunas de luz, os cones de vapor, os blocos cobertos e as pedras chatas. Cores planas e contorno preto, como o resto do jogo.
// Cada um monta só o que os golpes dele usam (pedidos: quantas peças de cada).
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { criarMaterialDeBolha } from './bolha.js';
import { criarLapis } from './lapisDeEfeitos.js';
import { criarGeometriaDaOndaDeChoque, obterMaterialDaOndaDeChoque } from './ondaDeChoque.js';
import { criarMaterialDeMancha } from './curvatura.js';

const BRILHO = 0x2c2c34; // os cristais e as chamas não somem na sombra
const LADOS_DA_COLUNA = 10;

export function criarEfeitosDosMinichefes(cena, opcoes, pedidos) {
  const lapis = criarLapis(cena, opcoes, { discos: 0, aneis: 0, fundos: 0, linhas: 0, barris: 0, ...pedidos });
  const { criarMalha, comCores, criarBando, obterLuz, por, porBando, compor, comporEntre } = lapis;
  const comeco = new THREE.Vector3(), fim = new THREE.Vector3();
  const montar = (qual, criar) => (pedidos[qual] ? criar(pedidos[qual]) : null);

  const bolas = montar('bolas', (quantas) => criarBando((modelo) => adicionarPecaComContorno(modelo, 'minichefe-bola', () => new THREE.IcosahedronGeometry(1, 1), obterLuz(0xffffff, 1), opcoes, 0.11), quantas, true));
  const cristais = montar('cristais', (quantos) => criarBando((modelo) => adicionarPecaComContorno(modelo, 'minichefe-cristal', () => criarPecaPorAneis([
    { y: -0.05, pontos: anelRedondo(5, 0.17, 0.17), luz: 0.85 }, { y: 0.5, pontos: anelRedondo(5, 0.21, 0.21) }, { y: 1, pontos: anelRedondo(5, 0.02, 0.02), luz: 1.2 },
  ]), obterMaterial(0xffffff, opcoes, { brilho: BRILHO }), opcoes, CONTORNO_DOS_DETALHES), quantos, true));
  const chamas = montar('chamas', (quantas) => criarBando((modelo) => adicionarPecaComContorno(modelo, 'minichefe-chama', () => criarTuboPorCaminho(
    [[0, -0.05, 0, 0.2], [0, 0.2, 0, 0.29], [0.07, 0.45, 0, 0.2], [-0.04, 0.7, 0, 0.11], [0.1, 1, 0, 0.01]], { lados: 6, lado: [0, 0, 1] },
  ), obterMaterial(0xffffff, opcoes, { brilho: BRILHO }), opcoes, CONTORNO_DOS_DETALHES), quantas, true));
  const bolhas = montar('bolhas', (quantas) => criarMalha(new THREE.SphereGeometry(1, 16, 12), criarMaterialDeBolha({ cor: 0x8ff0c8, meio: 0.4, beira: 0.95, contorno: 0x0f5a48 }), quantas, 2));
  const colunas = montar('colunas', (quantas) => comCores(criarMalha(new THREE.CylinderGeometry(1, 1, 1, LADOS_DA_COLUNA, 6, true).translate(0, 0.5, 0), obterLuz(0xffffff), quantas, 3)));
  const vapores = montar('vapores', (quantos) => criarMalha(criarGeometriaDaOndaDeChoque(), obterMaterialDaOndaDeChoque(), quantos, 3));
  const blocos = montar('blocos', (quantos) => comCores(criarMalha(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), criarMaterialDeMancha(0xffffff, 0.94), quantos, 1)));
  const pedras = montar('pedras', (quantas) => criarBando((modelo) => adicionarPecaComContorno(modelo, 'chefe-pedra-chata', () => criarPecaPorAneis([
    { y: -0.05, pontos: anelRedondo(7, 1, 0.95), luz: 0.8 }, { y: 0.14, pontos: anelRedondo(7, 0.97, 0.92) }, { y: 0.2, pontos: anelRedondo(7, 0.85, 0.8), luz: 1.15 },
  ]), obterMaterial(0x8a78a0, opcoes, { brilho: BRILHO }), opcoes, CONTORNO_DOS_DETALHES), quantas));

  return {
    ...lapis,
    bola(x, y, z, raio, cor) { compor(x, y, z, raio); porBando(bolas, cor); },
    // Uma bola com o miolo claro: o tiro
    tiro(x, y, z, raio, cor, corDoMiolo) {
      compor(x, y, z, raio);
      porBando(bolas, cor);
      compor(x, y + raio * 0.62, z + raio * 0.3, raio * 0.5);
      por(bolas[0], corDoMiolo); // sem contorno
    },
    cristal(x, z, altura, grossura, giro, cor) { compor(x, 0, z, grossura, altura, grossura, 0, giro, 0); porBando(cristais, cor); },
    chama(x, z, altura, grossura, giro, cor) { compor(x, 0, z, grossura, altura, grossura, 0, giro, 0); porBando(chamas, cor); },
    bolha(x, y, z, raio, treme) { compor(x, y, z, raio * (1 + treme), raio * (1 - treme), raio * (1 + treme)); por(bolhas); },
    // O cone de vapor da Tamarutaca, com o bico para "giro" (ondaDeChoque.js)
    vapor(x, y, z, quanto, giro) { compor(x, y, z, quanto, quanto, quanto, 0, giro, 0); por(vapores); },
    // Um bloco do chão coberto por uma cor
    bloco(x, z, lado, cor) { compor(x, 0.06, z, lado, 1, lado); por(blocos, cor); },
    pedra(x, z, raio, giro) { compor(x, 0, z, raio, 1, raio, 0, giro, 0); porBando(pedras); },
    // Tubo de luz de um ponto ao outro: a cor por fora e o miolo claro
    luz(x, y, z, ateX, ateY, ateZ, raio, cor, corDoMiolo) {
      comeco.set(x, y, z);
      fim.set(ateX, ateY, ateZ);
      comporEntre(comeco, fim, raio);
      por(colunas, cor);
      comporEntre(comeco, fim, raio * 0.55);
      por(colunas, corDoMiolo);
    },
  };
}
