// O livro do catálogo (versão 1.0.40): aberto em cima de um toco de árvore, em casa (hub.js).
// Modelo segundo o MODELAGEM.md: toco por anéis, capa e páginas em folhas com contorno, toon.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const ALTURA_DO_TOCO = 0.62; // metros
const INCLINACAO_DO_LIVRO = 0.35; // radianos: virado para quem chega
const COR_DO_TRONCO = 0x9a6a3c;
const COR_DO_MIOLO = 0xe0b880;
const COR_DA_CAPA = 0xb8392e;
const COR_DO_PAPEL = 0xfff6de;
const COR_DA_TINTA = 0x4a3020;

const criarToco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.58, 0.55).map(([x, z], i) => [x * (i % 2 ? 1.15 : 0.95), z * (i % 2 ? 1.12 : 0.95)]), luz: 0.8 },
  { y: 0.2, pontos: anelRedondo(8, 0.45, 0.45), luz: 0.92 },
  { y: ALTURA_DO_TOCO, pontos: anelRedondo(8, 0.47, 0.46), luz: 1.05 },
]);
const criarMiolo = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.38, 0.37) }, { y: 0.015, pontos: anelRedondo(8, 0.37, 0.36), luz: 1.1 },
]);
// Metade do livro: capa fina e o monte de páginas, mais alto perto da dobra
const criarBloco = (lado, larguraX, larguraZ, baixo, altoNaDobra, altoNaBeira) => () => {
  const cantos = [[0, -larguraZ], [lado * larguraX, -larguraZ], [lado * larguraX, larguraZ], [0, larguraZ]];
  if (lado > 0) cantos.reverse();
  const anel = () => cantos.map(([x, z]) => [x, z]);
  const geometria = criarPecaPorAneis([{ y: 0, pontos: anel() }, { y: 1, pontos: anel(), luz: 1.05 }]);
  // Troca a altura do anel pela de cada canto
  const posicoes = geometria.attributes.position;
  for (let i = 0; i < posicoes.count; i++) {
    const naDobra = Math.abs(posicoes.getX(i)) < 0.05;
    const emCima = posicoes.getY(i) > 0.5;
    posicoes.setY(i, emCima ? (naDobra ? altoNaDobra : altoNaBeira) : baixo);
  }
  geometria.computeVertexNormals();
  return geometria;
};

export function criarLivroNoToco(opcoes) {
  const grupo = new THREE.Group();
  adicionarPecaComContorno(grupo, 'livro-toco', criarToco, obterMaterial(COR_DO_TRONCO, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(grupo, 'livro-miolo', criarMiolo, obterMaterial(COR_DO_MIOLO, opcoes), opcoes, 0, 0, ALTURA_DO_TOCO, 0);
  const livro = new THREE.Group();
  livro.position.set(0, ALTURA_DO_TOCO + 0.16, 0);
  livro.rotation.x = INCLINACAO_DO_LIVRO;
  livro.scale.setScalar(1.25);
  for (const lado of [-1, 1]) {
    adicionarPecaComContorno(livro, 'livro-capa' + lado, criarBloco(lado, 0.44, 0.32, -0.03, 0, 0), obterMaterial(COR_DA_CAPA, opcoes), opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(livro, 'livro-paginas' + lado, criarBloco(lado, 0.4, 0.28, 0, 0.09, 0.05), obterMaterial(COR_DO_PAPEL, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    // Desenho de peixe de um lado, linhas do outro
    const altura = (x) => 0.1 - Math.abs(x) * 0.1;
    const desenhos = lado < 0
      ? [[[-0.32, 0], [-0.24, -0.07], [-0.14, -0.02], [-0.08, -0.08], [-0.08, 0.08], [-0.14, 0.02], [-0.24, 0.07]]]
      : [-0.14, -0.04, 0.06, 0.16].map((z) => [[0.08, z - 0.015], [0.33, z - 0.015], [0.33, z + 0.015], [0.08, z + 0.015]]);
    desenhos.forEach((pontos, i) => {
      const folha = new THREE.Shape(pontos.map(([x, z]) => new THREE.Vector2(x, -z)));
      const geometria = new THREE.ShapeGeometry(folha).rotateX(-Math.PI / 2);
      const posicoes = geometria.attributes.position;
      for (let k = 0; k < posicoes.count; k++) posicoes.setY(k, altura(posicoes.getX(k)) + 0.004);
      const malha = new THREE.Mesh(geometria, obterMaterial(COR_DA_TINTA, opcoes));
      malha.name = 'livro-desenho' + lado + i;
      livro.add(malha);
    });
  }
  grupo.add(livro);
  return grupo;
}
