// Desenhos em SVG que viram textura, e o sorteio com semente (as nuvens, as ilhas e o navio usam).
// SVG é um desenho feito de formas escrito como texto: não há arquivo de imagem para baixar.
// Os desenhos do chão antigo saíram na versão 1.0.76.
import * as THREE from 'three';

const TAMANHO_DA_TEXTURA = 256; // pixels (a imagem final, desenhada a partir do SVG)

// Sorteio com semente: o mesmo desenho sempre (sem Math.random)
export function criarSorteio(semente) {
  let estado = semente >>> 0;
  return () => {
    estado = (estado * 1664525 + 1013904223) >>> 0;
    return estado / 4294967296;
  };
}

// SVG → textura. A imagem carrega em seguida (é rápido); até lá a textura fica branca.
// largura/altura: tamanho da imagem em pixels (quadrada, se não disser); corDeEspera: a cor até
// o desenho carregar (o que repete fica branco, se não disser)
export function criarTexturaDoSvg(svg, repete, largura = TAMANHO_DA_TEXTURA, altura = largura, corDeEspera = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const pincel = canvas.getContext('2d');
  if (repete) {
    pincel.fillStyle = corDeEspera;
    pincel.fillRect(0, 0, largura, altura);
  }
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 2;
  if (repete) textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  const imagem = new Image();
  imagem.onload = () => {
    pincel.clearRect(0, 0, largura, altura);
    pincel.drawImage(imagem, 0, 0, largura, altura);
    textura.needsUpdate = true;
  };
  imagem.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return textura;
}
