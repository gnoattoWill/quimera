// Manchas lisas no chão: a sombra dos personagens e dos tiros, veneno e avisos.
import * as THREE from 'three';

// Metros acima do chão da sombra redonda dos macaquinhos (versão 1.1.1): por cima da grama (0,03) e dos riscos da poça
// (0,062); a 0,02 ela ficava enterrada na grama
export const ALTURA_DA_SOMBRA = 0.07;

// Sem luz e meio transparente
export function criarMaterialDeMancha(cor, opacidade = 0.45) {
  return new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opacidade, depthWrite: false, side: THREE.DoubleSide });
}
