// Miniaturas da grade de opções da criação de personagem.
// Desenha a cabeça com cada opção numa imagem pequena, fora da tela,
// e copia o resultado para um <canvas> que vai dentro do botão da grade.
import * as THREE from 'three';
import { montarCabeca } from './personagem.js';

const TAMANHO_DA_PREVIA = 112; // em pixels

let cenaDaPrevia = null;
let cameraDaPrevia = null;
let cabecaDaPrevia = null;
let alvoDaPrevia = null; // imagem fora da tela onde a cabeça é desenhada
let pixelsLidos = null;
let tabelaParaSrgb = null;

function prepararPrevias() {
  cenaDaPrevia = new THREE.Scene();
  cenaDaPrevia.background = new THREE.Color(0x0e3b24); // verde escuro, como o líquido do tanque
  cenaDaPrevia.add(new THREE.AmbientLight(0x9a8acc, 1.6));
  const luzDaFrente = new THREE.DirectionalLight(0xffe0c0, 2.2);
  luzDaFrente.position.set(1, 2, 4);
  cenaDaPrevia.add(luzDaFrente);

  cabecaDaPrevia = new THREE.Group();
  cabecaDaPrevia.rotation.y = -0.35; // um pouco de lado, para mostrar volume
  cenaDaPrevia.add(cabecaDaPrevia);

  cameraDaPrevia = new THREE.PerspectiveCamera(32, 1, 0.1, 10);
  cameraDaPrevia.position.set(0, 0.12, 1.85);
  cameraDaPrevia.lookAt(0, 0.06, 0);

  alvoDaPrevia = new THREE.WebGLRenderTarget(TAMANHO_DA_PREVIA, TAMANHO_DA_PREVIA);
  pixelsLidos = new Uint8Array(TAMANHO_DA_PREVIA * TAMANHO_DA_PREVIA * 4);

  // A imagem fora da tela sai em cores "lineares" (mais escuras); esta tabela converte
  // cada valor para as cores normais da tela (sRGB), igual ao que o jogo faz na tela.
  tabelaParaSrgb = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const valorLinear = i / 255;
    const valorSrgb = valorLinear <= 0.0031308
      ? valorLinear * 12.92
      : 1.055 * Math.pow(valorLinear, 1 / 2.4) - 0.055;
    tabelaParaSrgb[i] = Math.round(valorSrgb * 255);
  }
}

// Devolve um <canvas> com a cabeça desenhada com essa aparência
export function desenharPrevia(renderizador, aparencia) {
  if (!cenaDaPrevia) prepararPrevias();
  montarCabeca(cabecaDaPrevia, aparencia);

  renderizador.setRenderTarget(alvoDaPrevia);
  renderizador.render(cenaDaPrevia, cameraDaPrevia);
  renderizador.readRenderTargetPixels(alvoDaPrevia, 0, 0, TAMANHO_DA_PREVIA, TAMANHO_DA_PREVIA, pixelsLidos);
  renderizador.setRenderTarget(null);

  const canvas = document.createElement('canvas');
  canvas.width = TAMANHO_DA_PREVIA;
  canvas.height = TAMANHO_DA_PREVIA;
  const contexto = canvas.getContext('2d');
  const imagem = contexto.createImageData(TAMANHO_DA_PREVIA, TAMANHO_DA_PREVIA);

  // A placa de vídeo entrega as linhas de baixo para cima; aqui elas são desviradas
  const bytesPorLinha = TAMANHO_DA_PREVIA * 4;
  for (let linha = 0; linha < TAMANHO_DA_PREVIA; linha++) {
    const inicioLido = (TAMANHO_DA_PREVIA - 1 - linha) * bytesPorLinha;
    const inicioNaImagem = linha * bytesPorLinha;
    for (let byte = 0; byte < bytesPorLinha; byte += 4) {
      imagem.data[inicioNaImagem + byte] = tabelaParaSrgb[pixelsLidos[inicioLido + byte]];
      imagem.data[inicioNaImagem + byte + 1] = tabelaParaSrgb[pixelsLidos[inicioLido + byte + 1]];
      imagem.data[inicioNaImagem + byte + 2] = tabelaParaSrgb[pixelsLidos[inicioLido + byte + 2]];
      imagem.data[inicioNaImagem + byte + 3] = 255;
    }
  }
  contexto.putImageData(imagem, 0, 0);
  return canvas;
}
