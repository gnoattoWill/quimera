// Cria o renderizador do Three.js em resolução cheia, com bordas suavizadas,
// e mantém o tamanho certo quando a tela muda.
import * as THREE from 'three';

// Limite da densidade de pixels. Celulares modernos têm 3x ou mais,
// mas desenhar tudo isso pesa muito; 2x já fica nítido.
const DENSIDADE_MAXIMA_DE_PIXELS = 2;

export function criarRenderizador(canvas) {
  const renderizador = new THREE.WebGLRenderer({
    canvas,
    antialias: true, // suaviza as bordas serrilhadas
    stencil: true, // máscara usada pela borda colorida do jogador escondido (contorno.js)
    powerPreference: 'high-performance',
  });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, DENSIDADE_MAXIMA_DE_PIXELS));
  return renderizador;
}

// Ajusta o tamanho do desenho e a proporção da câmera à tela atual
export function ajustarAoTamanhoDaTela(renderizador, camera) {
  const larguraDaTela = window.innerWidth;
  const alturaDaTela = window.innerHeight;

  // "false" = não mexe no tamanho do canvas no CSS (o CSS já faz ele ocupar a tela)
  renderizador.setSize(larguraDaTela, alturaDaTela, false);

  camera.aspect = larguraDaTela / alturaDaTela;
  camera.updateProjectionMatrix();
}
