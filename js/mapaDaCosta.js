// O desenho da costa para o mar (versão 1.1.8): uma imagem pequena em que cada ponto guarda quantos metros faltam até o
// bloco de chão mais perto. Com ela a espuma e o raso (aguaDaIlha.js) seguem a forma das ilhas e das pontes.
import * as THREE from 'three';
import { acharBloco, TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';

export const METROS_DO_MAPA_DA_COSTA = 40; // de lado
const PONTOS = 64;

export function criarMapaDaCosta() {
  const mapa = new THREE.DataTexture(new Uint16Array(PONTOS ** 2), PONTOS, PONTOS, THREE.RedFormat, THREE.HalfFloatType);
  mapa.minFilter = mapa.magFilter = THREE.LinearFilter;
  return mapa;
}

// meio: o ponto da grade que fica no meio da imagem
export function medirCosta(grade, mapa, meio = { x: 0, z: 0 }) {
  const distancias = mapa.image.data;
  const meioBloco = TAMANHO_DO_BLOCO / 2;
  // Só os da beira: os de dentro nunca são os mais perto de quem está fora
  const daBeira = grade.listar().filter(([coluna, linha]) => grade.contarVizinhos(coluna, linha) < 4);
  for (let linha = 0; linha < PONTOS; linha++) {
    for (let coluna = 0; coluna < PONTOS; coluna++) {
      const x = ((coluna + 0.5) / PONTOS - 0.5) * METROS_DO_MAPA_DA_COSTA + meio.x;
      const z = ((linha + 0.5) / PONTOS - 0.5) * METROS_DO_MAPA_DA_COSTA + meio.z;
      let menor = 0;
      if (!grade.tem(acharBloco(x), acharBloco(z))) {
        menor = Infinity;
        for (const bloco of daBeira) {
          const foraX = Math.max(0, Math.abs(x - bloco[0] * TAMANHO_DO_BLOCO) - meioBloco);
          const foraZ = Math.max(0, Math.abs(z - bloco[1] * TAMANHO_DO_BLOCO) - meioBloco);
          menor = Math.min(menor, foraX * foraX + foraZ * foraZ);
        }
        menor = Math.sqrt(menor);
      }
      distancias[linha * PONTOS + coluna] = THREE.DataUtils.toHalfFloat(menor);
    }
  }
  mapa.needsUpdate = true;
  return mapa;
}
