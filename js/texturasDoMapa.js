// Texturas do mapa (tilesets): cada quadradinho da grade pode ganhar uma textura no topo
// (chão, topo da plataforma ou da rampa), escolhida no editor de mapa (aba 🎨 Texturas).
// "Sem textura" mantém a cor normal do bloco. Os lados das plataformas continuam de pedra.
// As texturas são desenhadas pelo próprio jogo, uma vez só, em imagens de 16 x 16 pixels
// (pixel art, sem arquivo para baixar), com um sorteio fixo: ficam iguais toda vez.
// O desenho fica guardado como texto, igual aos blocos: uma linha por fileira e um símbolo por
// quadradinho ('-' = sem textura).
import * as THREE from 'three';

export const SIMBOLO_SEM_TEXTURA = '-';
const TAMANHO_DA_TEXTURA = 16; // pixels

// Sorteio com semente (sempre os mesmos números para a mesma semente)
function criarSorteio(semente) {
  let estado = semente;
  return () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296;
    return estado / 4294967296;
  };
}

// Pinta pontinhos de cores sorteadas sobre a imagem
function salpicar(contexto, sorteio, cores, quantidade, tamanho = 1) {
  for (let i = 0; i < quantidade; i++) {
    contexto.fillStyle = cores[Math.floor(sorteio() * cores.length)];
    contexto.fillRect(Math.floor(sorteio() * TAMANHO_DA_TEXTURA), Math.floor(sorteio() * TAMANHO_DA_TEXTURA), tamanho, tamanho);
  }
}

// Cada textura: nome (no editor) e como desenhar
export const TEXTURAS_DO_MAPA = {
  [SIMBOLO_SEM_TEXTURA]: { nome: 'Sem textura' },
  g: {
    nome: 'Capim',
    desenhar(contexto, sorteio) {
      contexto.fillStyle = '#86803a';
      contexto.fillRect(0, 0, 16, 16);
      salpicar(contexto, sorteio, ['#6e6a2c', '#9a9244'], 50);
      // Folhinhas de capim (traços de 1 x 3 pixels)
      for (let i = 0; i < 14; i++) {
        contexto.fillStyle = sorteio() < 0.5 ? '#b8ac58' : '#5e5a24';
        contexto.fillRect(Math.floor(sorteio() * 16), Math.floor(sorteio() * 14), 1, 3);
      }
    },
  },
  t: {
    nome: 'Terra',
    desenhar(contexto, sorteio) {
      contexto.fillStyle = '#8a5a3a';
      contexto.fillRect(0, 0, 16, 16);
      salpicar(contexto, sorteio, ['#7a4c30', '#9c6a46', '#6c4228'], 70);
      salpicar(contexto, sorteio, ['#b08460'], 6, 2); // pedrinhas
    },
  },
  p: {
    nome: 'Pedra',
    desenhar(contexto, sorteio) {
      contexto.fillStyle = '#4e4640'; // rejunte
      contexto.fillRect(0, 0, 16, 16);
      // 4 pedras grandes, desencontradas
      const pedras = [[0, 0, 9, 7], [10, 0, 6, 7], [0, 8, 5, 8], [6, 8, 10, 8]];
      for (const [x, y, largura, altura] of pedras) {
        contexto.fillStyle = sorteio() < 0.5 ? '#8a8078' : '#7a706a';
        contexto.fillRect(x, y, largura - 1, altura - 1);
        contexto.fillStyle = '#a0968c'; // luz na borda de cima
        contexto.fillRect(x, y, largura - 1, 1);
      }
      salpicar(contexto, sorteio, ['#6a6058', '#968c82'], 20);
    },
  },
  a: {
    nome: 'Areia',
    desenhar(contexto, sorteio) {
      contexto.fillStyle = '#d4bc86';
      contexto.fillRect(0, 0, 16, 16);
      salpicar(contexto, sorteio, ['#c4a872', '#e4d09c', '#b89a64'], 60);
    },
  },
  l: {
    nome: 'Lama',
    desenhar(contexto, sorteio) {
      contexto.fillStyle = '#5a4030';
      contexto.fillRect(0, 0, 16, 16);
      salpicar(contexto, sorteio, ['#4a3424', '#664a36'], 60);
      // Pocinhas brilhando
      contexto.fillStyle = '#7a6250';
      contexto.fillRect(3, 4, 4, 1);
      contexto.fillRect(10, 11, 3, 1);
      contexto.fillRect(9, 2, 2, 1);
    },
  },
  f: {
    nome: 'Folhas secas',
    desenhar(contexto, sorteio) {
      contexto.fillStyle = '#6a4a2c';
      contexto.fillRect(0, 0, 16, 16);
      salpicar(contexto, sorteio, ['#c07030', '#a85a28', '#d0a040', '#8a4a24'], 30, 2);
      salpicar(contexto, sorteio, ['#e0b050'], 8);
    },
  },
  m: {
    nome: 'Madeira',
    desenhar(contexto, sorteio) {
      // Tábuas deitadas de 4 pixels, com emendas desencontradas
      for (let tabua = 0; tabua < 4; tabua++) {
        contexto.fillStyle = tabua % 2 === 0 ? '#9a6a40' : '#8e6038';
        contexto.fillRect(0, tabua * 4, 16, 4);
        contexto.fillStyle = '#5e3c22';
        contexto.fillRect(0, tabua * 4 + 3, 16, 1);
        contexto.fillRect((tabua * 7 + 3) % 16, tabua * 4, 1, 3);
      }
      salpicar(contexto, sorteio, ['#7a5030', '#aa7a4c'], 24); // veios
    },
  },
  b: {
    nome: 'Tijolo',
    desenhar(contexto) {
      contexto.fillStyle = '#c4b49c'; // massa
      contexto.fillRect(0, 0, 16, 16);
      for (let fileira = 0; fileira < 4; fileira++) {
        const deslocamento = fileira % 2 === 0 ? 0 : 4;
        for (let x = -8; x < 16; x += 8) {
          contexto.fillStyle = (fileira + x) % 3 === 0 ? '#a24e36' : '#b05a3e';
          contexto.fillRect(x + deslocamento, fileira * 4, 7, 3);
        }
      }
    },
  },
};
export const SIMBOLOS_DAS_TEXTURAS = Object.keys(TEXTURAS_DO_MAPA);

// Imagem (canvas) da textura, desenhada uma vez e guardada (o editor usa para a vista de cima)
const canvasGuardados = new Map();
export function obterCanvasDaTextura(simbolo) {
  if (!TEXTURAS_DO_MAPA[simbolo]?.desenhar) return null;
  if (!canvasGuardados.has(simbolo)) {
    const canvas = document.createElement('canvas');
    canvas.width = TAMANHO_DA_TEXTURA;
    canvas.height = TAMANHO_DA_TEXTURA;
    TEXTURAS_DO_MAPA[simbolo].desenhar(canvas.getContext('2d'), criarSorteio(simbolo.charCodeAt(0) * 7919));
    canvasGuardados.set(simbolo, canvas);
  }
  return canvasGuardados.get(simbolo);
}

// Textura 3D (pixels nítidos, sem borrar) para os topos dos blocos
const texturasGuardadas = new Map();
export function obterTexturaDoMapa(simbolo) {
  if (!texturasGuardadas.has(simbolo)) {
    const textura = new THREE.CanvasTexture(obterCanvasDaTextura(simbolo));
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.magFilter = THREE.NearestFilter;
    textura.minFilter = THREE.NearestMipmapLinearFilter;
    texturasGuardadas.set(simbolo, textura);
  }
  return texturasGuardadas.get(simbolo);
}

// Desenho de texturas vazio (tudo sem textura)
export function criarTexturasVazias(quantidadeDeColunas, quantidadeDeLinhas) {
  return Array.from({ length: quantidadeDeLinhas }, () => SIMBOLO_SEM_TEXTURA.repeat(quantidadeDeColunas));
}

// O texto das texturas é válido? (mesmo tamanho da grade, só símbolos conhecidos)
export function validarTexturas(texturas, quantidadeDeColunas, quantidadeDeLinhas) {
  return Array.isArray(texturas) && texturas.length === quantidadeDeLinhas &&
    texturas.every((linha) => typeof linha === 'string' && linha.length === quantidadeDeColunas && [...linha].every((simbolo) => simbolo in TEXTURAS_DO_MAPA));
}
