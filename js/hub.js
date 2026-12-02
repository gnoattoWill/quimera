// O HUB: laboratório do Pai, feito com formas simples por enquanto.
import * as THREE from 'three';
import { criarMaterialCurvado } from './curvatura.js';
import { criarTanqueDeVidro } from './tanqueDeVidro.js';

const COR_DO_FUNDO = 0x1a0b2e;
const TAMANHO_DO_PISO = 24; // lado do piso quadrado, em metros
const LADO_DO_LADRILHO = 2;

// Distâncias da neblina com o zoom normal (a câmera ajusta conforme o zoom)
export const INICIO_DA_NEBLINA_DO_HUB = 10;
export const FIM_DA_NEBLINA_DO_HUB = 26;

// Metade do piso menos uma margem: o jogador não passa daqui
export const LIMITE_DO_HUB = TAMANHO_DO_PISO / 2 - 0.6;

// Objetos sólidos do HUB, como círculos no chão: { x, z, raio }
export const obstaculosDoHub = [];

// Os 3 tanques do laboratório, na mesma ordem dos saves: { tanque, obstaculo }
export const tanquesDoHub = [];
export const ESCALA_DOS_TANQUES_DO_HUB = 1.15; // maiores que nos menus: o jogador cabe dentro em tamanho real
const RAIO_DE_COLISAO_DO_TANQUE = 0.8;

export function criarHub() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(COR_DO_FUNDO);
  cena.fog = new THREE.Fog(COR_DO_FUNDO, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB);

  const luzAmbiente = new THREE.AmbientLight(0x6a4c9c, 1.3);
  const luzPrincipal = new THREE.DirectionalLight(0xffb070, 2.0);
  luzPrincipal.position.set(4, 8, 3);
  cena.add(luzAmbiente, luzPrincipal);

  cena.add(criarPisoQuadriculado());
  adicionarObjetosDoLaboratorio(cena);

  return cena;
}

// Piso de ladrilhos alternados: ajuda a perceber o movimento e a curvatura
function criarPisoQuadriculado() {
  const ladrilhosPorLado = TAMANHO_DO_PISO / LADO_DO_LADRILHO;
  const geometria = new THREE.PlaneGeometry(
    TAMANHO_DO_PISO, TAMANHO_DO_PISO, ladrilhosPorLado, ladrilhosPorLado
  ).toNonIndexed(); // cada triângulo com vértices próprios, para pintar cada ladrilho

  const corClara = new THREE.Color(0x4a3a30);
  const corEscura = new THREE.Color(0x2e231d);
  const quantidadeDeVertices = geometria.attributes.position.count;
  const cores = new Float32Array(quantidadeDeVertices * 3);

  // Cada ladrilho tem 2 triângulos = 6 vértices, na ordem das linhas e colunas
  for (let i = 0; i < quantidadeDeVertices; i++) {
    const indiceDoLadrilho = Math.floor(i / 6);
    const coluna = indiceDoLadrilho % ladrilhosPorLado;
    const linha = Math.floor(indiceDoLadrilho / ladrilhosPorLado);
    const cor = (coluna + linha) % 2 === 0 ? corClara : corEscura;
    cores[i * 3] = cor.r;
    cores[i * 3 + 1] = cor.g;
    cores[i * 3 + 2] = cor.b;
  }
  geometria.setAttribute('color', new THREE.BufferAttribute(cores, 3));

  const piso = new THREE.Mesh(geometria, criarMaterialCurvado({ vertexColors: true }));
  piso.rotation.x = -Math.PI / 2;
  return piso;
}

function adicionarObjetosDoLaboratorio(cena) {
  // Geometrias e materiais criados uma vez e reaproveitados por todos os objetos iguais
  const geometriaDoPilar = new THREE.CylinderGeometry(0.5, 0.6, 4, 6);
  const materialDoPilar = criarMaterialCurvado({ color: 0x7a5a3a });
  const geometriaDaCaixa = new THREE.BoxGeometry(1.2, 1.2, 1.2);
  const materialDaCaixa = criarMaterialCurvado({ color: 0x5c3d6e });

  // Tanques de vidro no fundo do laboratório (tanque 1 à esquerda, 3 à direita)
  for (let i = 0; i < 3; i++) {
    const tanque = criarTanqueDeVidro({ usarCurvatura: true });
    tanque.grupo.scale.setScalar(ESCALA_DOS_TANQUES_DO_HUB);
    tanque.grupo.position.set((i - 1) * 2.5, 0, -8);
    cena.add(tanque.grupo);
    const obstaculo = { x: tanque.grupo.position.x, z: tanque.grupo.position.z, raio: RAIO_DE_COLISAO_DO_TANQUE };
    obstaculosDoHub.push(obstaculo);
    tanquesDoHub.push({ tanque, obstaculo });
  }

  // Pilares nos cantos
  const posicoesDosPilares = [[-9, -9], [9, -9], [-9, 9], [9, 9], [-9, 0], [9, 0]];
  for (const [posicaoX, posicaoZ] of posicoesDosPilares) {
    adicionarObjeto(cena, geometriaDoPilar, materialDoPilar, posicaoX, 2, posicaoZ, 0.65);
  }

  // Caixas espalhadas
  const posicoesDasCaixas = [[-4, 3], [5, -3], [3, 6], [-6, -4]];
  for (const [posicaoX, posicaoZ] of posicoesDasCaixas) {
    const caixa = adicionarObjeto(cena, geometriaDaCaixa, materialDaCaixa, posicaoX, 0.6, posicaoZ, 0.85);
    caixa.rotation.y = posicaoX * 0.7; // cada caixa num ângulo diferente
  }
}

function adicionarObjeto(cena, geometria, material, posicaoX, posicaoY, posicaoZ, raioDeColisao) {
  const objeto = new THREE.Mesh(geometria, material);
  objeto.position.set(posicaoX, posicaoY, posicaoZ);
  cena.add(objeto);
  obstaculosDoHub.push({ x: posicaoX, z: posicaoZ, raio: raioDeColisao });
  return objeto;
}
