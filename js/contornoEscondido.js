// Contorno preto do jogador escondido (decisão do dono): quando uma parede, ponte ou plataforma
// fica entre a câmera e o jogador, aparece a borda dele em preto, para não perder o personagem.
// Usa o "stencil" (uma máscara da placa de vídeo, um número guardado em cada pixel):
//   1) máscara: o corpo é desenhado sem cor, marcando 1 nos pixels que ele cobre;
//   2) borda: o corpo "inflado" (cada ponto empurrado para fora) é desenhado só onde está ATRÁS
//      de algo (teste de profundidade invertido) e só fora da máscara: sobra a faixa em volta;
//   3) o jogador de verdade por cima, normal.
// A ordem vem do renderOrder (o cenário é desenhado antes, com 0).
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { calcularNormaisDoContorno } from './geometriaFacetada.js';

const COR_DO_CONTORNO = 0x0c0610;
const ESPESSURA_DO_CONTORNO = 0.06; // metros
const ORDEM_DA_MASCARA = 1;
const ORDEM_DO_CONTORNO = 2;
const ORDEM_DO_JOGADOR = 3;

// Materiais únicos, reaproveitados por todas as partes
let materialDaMascara = null;
let materialDoContorno = null;

function obterMaterialDaMascara() {
  if (!materialDaMascara) {
    materialDaMascara = new THREE.MeshBasicMaterial({
      colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
    });
    materialDaMascara.onBeforeCompile = curvarShader;
    materialDaMascara.customProgramCacheKey = () => 'mascaraDoJogador';
  }
  return materialDaMascara;
}

function obterMaterialDoContorno() {
  if (!materialDoContorno) {
    materialDoContorno = new THREE.MeshBasicMaterial({
      color: COR_DO_CONTORNO,
      side: THREE.DoubleSide,
      depthFunc: THREE.GreaterDepth, // só onde há algo mais perto da câmera
      depthWrite: false,
      // Um pouquinho de folga: os pés encostados no chão (rampa) não acendem o contorno
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, // fora da máscara
    });
    // Infla cada ponto na direção da média das normais (sem abrir frestas nas quinas)
    materialDoContorno.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 normalDoContorno;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalDoContorno * ' + ESPESSURA_DO_CONTORNO.toFixed(3) + ';');
      curvarShader(shader);
    };
    materialDoContorno.customProgramCacheKey = () => 'contornoEscondido';
  }
  return materialDoContorno;
}

// Cria a máscara e o contorno de cada parte do corpo (e das armas). As cópias ficam presas na
// própria parte, então seguem a animação; ao vestir de novo, somem junto com as partes.
export function criarContornoDoJogadorEscondido(partesDoCorpo) {
  const malhas = [];
  partesDoCorpo.traverse((objeto) => {
    if (objeto.isMesh && !objeto.userData.ehCopiaDoContorno) malhas.push(objeto);
  });
  for (const malha of malhas) {
    malha.renderOrder = ORDEM_DO_JOGADOR;
    const material = Array.isArray(malha.material) ? malha.material[0] : malha.material;
    if (material.transparent) continue; // desenhos do rosto
    if (malha.userData.ehContorno) continue; // casco preto das peças (já é a borda de sempre)
    // Cabelo e orelhas (folhas, sem volume): ficam de fora; se entrassem só na máscara,
    // cortariam o contorno da cabeça em pedacinhos
    if (malha.geometry.userData.ehFolha) continue;
    adicionarCopia(malha, obterMaterialDaMascara(), ORDEM_DA_MASCARA);
    if (!malha.geometry.attributes.normalDoContorno) {
      malha.geometry.setAttribute('normalDoContorno', new THREE.BufferAttribute(calcularNormaisDoContorno(malha.geometry), 3));
    }
    adicionarCopia(malha, obterMaterialDoContorno(), ORDEM_DO_CONTORNO);
  }
}

function adicionarCopia(malha, material, ordem) {
  const copia = new THREE.Mesh(malha.geometry, material);
  copia.userData.ehCopiaDoContorno = true;
  copia.renderOrder = ordem;
  copia.frustumCulled = malha.frustumCulled;
  malha.add(copia);
}
