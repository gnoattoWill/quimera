// Cria o renderizador do Three.js em baixa resolução (estilo PS1)
// e mantém o tamanho certo quando a tela muda.
import * as THREE from 'three';

// Altura interna da imagem, em pixels. A largura segue a proporção da tela.
// Valor baixo = visual mais retrô e jogo mais leve.
const ALTURA_DE_RENDERIZACAO = 320;

export function criarRenderizador(canvas) {
  const renderizador = new THREE.WebGLRenderer({
    canvas,
    antialias: false, // sem suavizar bordas: as quinas serrilhadas fazem parte do estilo
    powerPreference: 'high-performance',
  });
  // Ignora a densidade de pixels do celular: desenhamos poucos pixels de propósito
  renderizador.setPixelRatio(1);
  return renderizador;
}

// Ajusta o tamanho interno do desenho e a proporção da câmera à tela atual
export function ajustarAoTamanhoDaTela(renderizador, camera) {
  const larguraDaTela = window.innerWidth;
  const alturaDaTela = window.innerHeight;
  const proporcaoDaTela = larguraDaTela / alturaDaTela;

  const larguraInterna = Math.round(ALTURA_DE_RENDERIZACAO * proporcaoDaTela);

  // "false" = não mexe no tamanho do canvas no CSS; o CSS estica a imagem pequena
  renderizador.setSize(larguraInterna, ALTURA_DE_RENDERIZACAO, false);

  camera.aspect = proporcaoDaTela;
  camera.updateProjectionMatrix();
}
