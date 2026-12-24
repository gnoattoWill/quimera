// Onda redonda que cresce no chão: uma fita deitada em roda, baixa por dentro e alta por fora. O raio vem da
// escala (x e z). Usada no terremoto da Tamarutaca e na raiva dos chefes (raivaDoChefe.js).
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

const LADOS_DO_ANEL = 40;
let geometriaDoAnel = null; // a mesma para todos

function criarGeometria() {
  const pontosDoAnel = [];
  for (let i = 0; i <= LADOS_DO_ANEL; i++) {
    const angulo = (i / LADOS_DO_ANEL) * Math.PI * 2;
    pontosDoAnel.push(Math.sin(angulo), Math.cos(angulo));
  }
  const posicoes = [];
  for (let i = 0; i < LADOS_DO_ANEL; i++) {
    const [ax, az, bx, bz] = pontosDoAnel.slice(i * 2, i * 2 + 4);
    // Dentro (raio 0,92) baixo e fora (raio 1,06) alto
    posicoes.push(ax * 0.92, 0.05, az * 0.92, bx * 0.92, 0.05, bz * 0.92, bx * 1.06, 0.35, bz * 1.06);
    posicoes.push(ax * 0.92, 0.05, az * 0.92, bx * 1.06, 0.35, bz * 1.06, ax * 1.06, 0.35, az * 1.06);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  geometria.computeVertexNormals();
  return geometria;
}

export function criarAnelDeOnda(cor) {
  geometriaDoAnel ??= criarGeometria();
  const anel = new THREE.Mesh(geometriaDoAnel, aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })));
  anel.visible = false;
  anel.frustumCulled = false;
  return anel;
}
