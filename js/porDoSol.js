// Sol se pondo no fundo da ilha final (versão 1.0.34, pedido do dono: "faça a skybox clarear em um
// pôr do sol cor de rosa logo que a ilha 5 aparecer"). É cenário, como o vulcão: fica sempre lá
// longe, ao norte da câmera (o caminho das ilhas), com a parte de baixo escondida no horizonte.
// As cores do céu, do mar e das luzes são o CEU_DO_POR_DO_SOL (biomas.js), misturadas no mapaDaArena.js.
// Na ilha da macaquinha (versão 1.0.77) ele desce até encostar no mar, na hora do beijo: moverPara.
// Uso: criarSolSePondo() → { grupo, atualizar(camera, mistura), moverPara(altura, lado, tamanho, segundos), reiniciar() }
import * as THREE from 'three';
import { medirInclinacaoDoHorizonte } from './curvatura.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_DA_CAMERA = 48; // metros (a câmera enxerga até 60)
const ALTURA_DO_SOL = 1.6; // raios do sol acima do horizonte (1 = encostando no mar)
const DESCIDA_ANTES_DE_APARECER = 9; // metros: ele surge de trás do horizonte
const PARA_O_LADO = 5; // metros para a direita (o vulcão desce à esquerda)
const RAIO_DO_SOL = 4.6;
const RAIO_DO_BRILHO = 13;
const COR_DO_SOL = 0xfff0c2;
const COR_DO_BRILHO = '255, 226, 178';
// ========================================

const RAPIDEZ_AO_MUDAR = 1.2;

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
  let altura = ALTURA_DO_SOL;
  let lado = PARA_O_LADO;
  let tamanho = 1;
  return {
    grupo,
    reiniciar() {
      altura = ALTURA_DO_SOL;
      lado = PARA_O_LADO;
      tamanho = 1;
    },
    // Aos poucos, até a altura (em raios acima do mar), o lado (metros) e o tamanho pedidos
    moverPara(alturaPedida, ladoPedido, tamanhoPedido, segundos) {
      const fracao = 1 - Math.exp(-RAPIDEZ_AO_MUDAR * segundos);
      altura += (alturaPedida - altura) * fracao;
      lado += (ladoPedido - lado) * fracao;
      tamanho += (tamanhoPedido - tamanho) * fracao;
    },
    atualizar(camera, mistura) {
      grupo.visible = mistura > 0.01;
      if (!grupo.visible || !camera) return;
      grupo.position.set(
        camera.position.x + lado,
        camera.position.y + DISTANCIA_DA_CAMERA * medirInclinacaoDoHorizonte(camera.position) + altura * tamanho * RAIO_DO_SOL - (1 - mistura) * DESCIDA_ANTES_DE_APARECER,
        camera.position.z - DISTANCIA_DA_CAMERA,
      );
      grupo.scale.setScalar(tamanho);
      grupo.quaternion.copy(camera.quaternion);
      brilho.material.opacity = mistura;
      disco.material.opacity = mistura;
    },
  };
}
