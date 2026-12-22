// Sol se pondo no fundo da ilha final (versão 1.0.34, pedido do dono: "faça a skybox clarear em um
// pôr do sol cor de rosa logo que a ilha 5 aparecer"). É cenário, como o vulcão: fica sempre lá
// longe, ao norte da câmera (o caminho das ilhas), com a parte de baixo escondida no horizonte.
// As cores do céu, do mar e das luzes são o CEU_DO_POR_DO_SOL (biomas.js), misturadas no mapaDaArena.js.
// Uso: criarSolSePondo() → { grupo, atualizar(camera, mistura) } (mistura de 0 a 1).
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const DISTANCIA_DA_CAMERA = 48; // metros (a câmera enxerga até 60)
const ANGULO_DO_SOL = -21; // graus: o meio do sol, logo acima do horizonte curvado (~-27°)
const DESCIDA_ANTES_DE_APARECER = 9; // metros: ele surge de trás do horizonte
const PARA_O_LADO = 5; // metros para a direita (o vulcão desce à esquerda)
const RAIO_DO_SOL = 4.6;
const RAIO_DO_BRILHO = 13;
const COR_DO_SOL = 0xfff0c2;
const COR_DO_BRILHO = '255, 226, 178';
// ========================================

const TANGENTE_DO_ANGULO = Math.tan(THREE.MathUtils.degToRad(ANGULO_DO_SOL));

function criarTexturaDoBrilho() {
  const tela = document.createElement('canvas');
  tela.width = tela.height = 128;
  const pincel = tela.getContext('2d');
  const degrade = pincel.createRadialGradient(64, 64, 16, 64, 64, 64);
  degrade.addColorStop(0, `rgba(${COR_DO_BRILHO}, 0.85)`);
  degrade.addColorStop(1, `rgba(${COR_DO_BRILHO}, 0)`);
  pincel.fillStyle = degrade;
  pincel.fillRect(0, 0, 128, 128);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

export function criarSolSePondo() {
  const grupo = new THREE.Group();
  grupo.name = 'solSePondo';
  grupo.visible = false;
  const criarMaterial = (dados) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, ...dados });
  const brilho = new THREE.Mesh(new THREE.PlaneGeometry(RAIO_DO_BRILHO * 2, RAIO_DO_BRILHO * 2), criarMaterial({ map: criarTexturaDoBrilho() }));
  const disco = new THREE.Mesh(new THREE.CircleGeometry(RAIO_DO_SOL, 28), criarMaterial({ color: COR_DO_SOL }));
  brilho.renderOrder = -8; // antes das nuvens (-5), que passam na frente
  disco.renderOrder = -7;
  grupo.add(brilho, disco);
  return {
    grupo,
    atualizar(camera, mistura) {
      grupo.visible = mistura > 0.01;
      if (!grupo.visible || !camera) return;
      grupo.position.set(
        camera.position.x + PARA_O_LADO,
        camera.position.y + DISTANCIA_DA_CAMERA * TANGENTE_DO_ANGULO - (1 - mistura) * DESCIDA_ANTES_DE_APARECER,
        camera.position.z - DISTANCIA_DA_CAMERA,
      );
      grupo.quaternion.copy(camera.quaternion);
      brilho.material.opacity = mistura;
      disco.material.opacity = mistura;
    },
  };
}
