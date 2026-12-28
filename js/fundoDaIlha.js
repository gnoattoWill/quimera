// O horizonte de cada ilha (versão 1.2.9, etapa 4 dos bichos abissais): torres, vulcão, montanhas, templo ou navios com a lua,
// desenhados num papel (LONGE, em cenariosAbissais.js). No lugar do vulcão que só a ilha vulcânica tinha.
// É cenário, como o céu: fica sempre lá longe, na frente da câmera, com o pé escondido atrás do horizonte. Não se chega perto.
// Enquanto o céu muda de uma ilha para a outra, o de antes desce e o novo sobe.
// Uso: criarFundoDaIlha() → { grupo, atualizar(camera, medirPeso) } (medirPeso(tipo): de 0 a 1, quanto do céu dele está na tela)
import * as THREE from 'three';
import { LONGE } from './cenariosAbissais.js';
import { medirInclinacaoDoHorizonte } from './curvatura.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_DA_CAMERA = 44; // metros (ela enxerga até 60)
const LARGURA = 34, ALTURA = 16; // o pedaço do desenho que aparece, nas medidas dele
const PIXELS = 30; // do papel, por medida
const TAMANHO = 1.05; // metros por medida
const PE = 0.6; // medidas do desenho escondidas atrás do horizonte
// ========================================

function criarPainel(tipo) {
  const papel = document.createElement('canvas');
  papel.width = LARGURA * PIXELS;
  papel.height = ALTURA * PIXELS;
  const pincel = papel.getContext('2d');
  pincel.scale(PIXELS, -PIXELS);
  pincel.translate(LARGURA / 2, -ALTURA);
  pincel.lineJoin = pincel.lineCap = 'round';
  LONGE[tipo](pincel);
  const textura = new THREE.CanvasTexture(papel);
  textura.colorSpace = THREE.SRGBColorSpace;
  const forma = new THREE.PlaneGeometry(LARGURA * TAMANHO, ALTURA * TAMANHO).translate(0, (ALTURA / 2 - PE) * TAMANHO, 0);
  const malha = new THREE.Mesh(forma, new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false, fog: false }));
  malha.renderOrder = -7; // depois do céu e antes das nuvens
  malha.frustumCulled = false;
  return malha;
}

export function criarFundoDaIlha() {
  const grupo = new THREE.Group();
  const paineis = {}; // pintado na primeira vez que aparece
  const paraFrente = new THREE.Vector3();
  return {
    grupo,
    // escuro: 0 a 1 (o Tamboril)
    atualizar(camera, medirPeso, escuro = 0) {
      if (!camera) return;
      camera.getWorldDirection(paraFrente).setY(0).normalize();
      grupo.position.copy(camera.position).addScaledVector(paraFrente, DISTANCIA_DA_CAMERA);
      grupo.position.y += DISTANCIA_DA_CAMERA * medirInclinacaoDoHorizonte(camera.position);
      grupo.rotation.y = Math.atan2(-paraFrente.x, -paraFrente.z);
      for (const tipo in LONGE) {
        const peso = medirPeso(tipo), painel = paineis[tipo];
        if (peso <= 0.01) {
          if (painel?.visible) {
            painel.visible = false;
            painel.material.map.dispose(); // sai da placa de vídeo; volta sozinho
          }
          continue;
        }
        if (!painel) grupo.add(paineis[tipo] = criarPainel(tipo));
        paineis[tipo].visible = true;
        paineis[tipo].position.y = -(1 - peso) * ALTURA * TAMANHO * 0.8;
        paineis[tipo].material.color.setScalar(1 - 0.85 * escuro);
      }
    },
  };
}
