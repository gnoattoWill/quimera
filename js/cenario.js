// Peças de cenário usadas por mais de um mapa (a arena e os que vierem):
// a cena com céu, neblina e luzes.
// Modelos segundo o MODELAGEM.md: vértices à mão, contorno grosso e toon de 2 tons.
import * as THREE from 'three';

// Nos mapas o mundo curva como um tronco rolando (ver curvatura.js)
export const OPCOES_DOS_MAPAS = { usarCurvatura: true };

// Cena com céu de uma cor só, neblina da mesma cor, luz ambiente e uma luz de "sol"
export function criarCenaDoMapa({ corDoCeu, inicioDaNeblina, fimDaNeblina, corDaLuzAmbiente = 0x9a6a5a, corDoSol = 0xffc890 }) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(corDoCeu);
  cena.fog = new THREE.Fog(corDoCeu, inicioDaNeblina, fimDaNeblina);
  cena.add(new THREE.AmbientLight(corDaLuzAmbiente, 1.4));
  const sol = new THREE.DirectionalLight(corDoSol, 2.1);
  sol.position.set(4, 8, 3);
  cena.add(sol);
  return cena;
}

