// Bichos raros (versão 1.0.73, pedido do dono; ROGUELITE 5.3): a mesma pintura, em tons de dourado. O preto dos
// olhos e o branco ficam. Vale para o bicho (troca os materiais dele) e para a roupa (troca as cores ao montar).
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const OURO_ESCURO = new THREE.Color(0xb8700c);
const OURO_CLARO = new THREE.Color(0xffcb3c);
const [CLARIDADE_DO_ESCURO, CLARIDADE_DO_CLARO] = [0.03, 0.5]; // 0 a 1: do ouro escuro ao claro
const CLARIDADE_DO_PRETO = 0.018; // mais escuro que isso continua preto
const CLARIDADE_DO_BRANCO = 0.72; // todas as cores acima disso: continua branco
// ========================================

const cor = new THREE.Color(); // reaproveitada
// A mesma conta do shader aqui embaixo, para as roupas (cada cor é um material)
export function dourarCor(hexadecimal) {
  cor.set(hexadecimal);
  const claridade = cor.r * 0.3 + cor.g * 0.59 + cor.b * 0.11;
  if (claridade < CLARIDADE_DO_PRETO || Math.min(cor.r, cor.g, cor.b) > CLARIDADE_DO_BRANCO) return hexadecimal;
  const fracao = THREE.MathUtils.smoothstep(claridade, CLARIDADE_DO_ESCURO, CLARIDADE_DO_CLARO);
  return cor.lerpColors(OURO_ESCURO, OURO_CLARO, fracao).getHex();
}

const escreverCor = ({ r, g, b }) => `vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})`;
const PINTURA_DOURADA = `#include <color_fragment>
  {
    float claridadeDoOuro = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
    float menorDasCores = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
    if (claridadeDoOuro > ${CLARIDADE_DO_PRETO.toFixed(4)} && menorDasCores < ${CLARIDADE_DO_BRANCO.toFixed(4)})
      diffuseColor.rgb = mix(${escreverCor(OURO_ESCURO)}, ${escreverCor(OURO_CLARO)}, smoothstep(${CLARIDADE_DO_ESCURO.toFixed(4)}, ${CLARIDADE_DO_CLARO.toFixed(4)}, claridadeDoOuro));
  }`;

const dourados = new Map(); // material → a cópia dourada
function obterMaterialDourado(material) {
  if (dourados.has(material)) return dourados.get(material);
  const dourado = material.clone();
  const chave = material.customProgramCacheKey();
  dourado.onBeforeCompile = (shader, renderizador) => {
    material.onBeforeCompile(shader, renderizador);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', PINTURA_DOURADA);
  };
  dourado.customProgramCacheKey = () => chave + '|dourado';
  dourados.set(material, dourado);
  return dourado;
}

// Liga ou desliga o dourado num modelo pronto (contornos, sombra e brilhos ficam como estão)
export function pintarDeDourado(modelo, estaDourado) {
  modelo.traverse((peca) => {
    if (!peca.isMesh || peca.userData.ehContorno || Array.isArray(peca.material)) return;
    if (estaDourado) {
      if (!peca.material.isMeshToonMaterial || peca.material.transparent || peca.userData.materialDeSempre) return;
      peca.userData.materialDeSempre = peca.material;
      peca.material = obterMaterialDourado(peca.material);
    } else if (peca.userData.materialDeSempre) {
      peca.material = peca.userData.materialDeSempre;
      peca.userData.materialDeSempre = null;
    }
  });
}
