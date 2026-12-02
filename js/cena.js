// Monta a cena de teste: câmera, luzes, neblina, chão e um cubo girando.
import * as THREE from 'three';

const COR_DO_FUNDO = 0x1a0b2e; // roxo bem escuro, como o céu do GDD 2.1
const VELOCIDADE_DE_GIRO_DO_CUBO = 0.8; // em radianos por segundo

export function criarCenaDeTeste() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(COR_DO_FUNDO);
  // Neblina da mesma cor do fundo: esconde o horizonte e dá clima
  cena.fog = new THREE.Fog(COR_DO_FUNDO, 6, 18);

  // Câmera atrás e acima, olhando para o centro (pensada para retrato)
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 50);
  camera.position.set(0, 2.5, 5);
  camera.lookAt(0, 0.8, 0);

  // Iluminação simples: luz ambiente + uma luz direcional
  const luzAmbiente = new THREE.AmbientLight(0x6a4c9c, 1.2);
  const luzDoSol = new THREE.DirectionalLight(0xffb070, 2.0);
  luzDoSol.position.set(3, 5, 2);
  cena.add(luzAmbiente, luzDoSol);

  // Chão: plano com poucos polígonos
  const geometriaDoChao = new THREE.PlaneGeometry(30, 30, 1, 1);
  const materialDoChao = new THREE.MeshLambertMaterial({ color: 0x3b2a1a });
  const chao = new THREE.Mesh(geometriaDoChao, materialDoChao);
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao);

  // Cubo de teste com sombreado chapado (cada face com uma cor só)
  const geometriaDoCubo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
  const materialDoCubo = new THREE.MeshLambertMaterial({
    color: 0x3ad6a0,
    emissive: 0x401060, // leve brilho magenta, lembrando o neon do GDD
    flatShading: true,
  });
  const cubo = new THREE.Mesh(geometriaDoCubo, materialDoCubo);
  cubo.position.y = 1.2;
  cubo.rotation.set(0.5, 0.7, 0); // começa inclinado para mostrar várias faces
  cena.add(cubo);

  return { cena, camera, cubo };
}

// Gira o cubo de acordo com o tempo que passou desde o último quadro
export function girarCubo(cubo, segundosDesdeUltimoQuadro) {
  cubo.rotation.x += VELOCIDADE_DE_GIRO_DO_CUBO * 0.6 * segundosDesdeUltimoQuadro;
  cubo.rotation.y += VELOCIDADE_DE_GIRO_DO_CUBO * segundosDesdeUltimoQuadro;
}
