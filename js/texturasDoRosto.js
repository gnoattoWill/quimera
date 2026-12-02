// Desenhos do rosto e dos detalhes do personagem, feitos com o "pincel" do navegador
// (Canvas 2D) e usados como textura em planos colados no modelo.
//
// Direção de arte (GDD 2.1): só o MODELO 3D é low poly. O que é desenhado (olhos,
// sobrancelhas, boca, detalhes do nariz e das orelhas, costura) tem curvas, degradês,
// brilhos e detalhes, fazendo contraste com as formas facetadas.
//
// Cada desenho é feito uma vez só e guardado. Fundo transparente: só o traço aparece.
import * as THREE from 'three';

const texturasGuardadas = new Map();

const COR_DO_TRACO = '#160b1c'; // quase preto, puxado para o roxo
const COR_DO_BRANCO_DO_OLHO = '#fbf7f0';

function criarTextura(nome, largura, altura, desenhar) {
  if (texturasGuardadas.has(nome)) return texturasGuardadas.get(nome);
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const contexto = canvas.getContext('2d');
  contexto.lineCap = 'round';
  contexto.lineJoin = 'round';
  desenhar(contexto, largura, altura);
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  // MODELAGEM.md 6: texturas pequenas com NearestFilter (pixels nítidos, como no PS1)
  textura.magFilter = THREE.NearestFilter;
  textura.minFilter = THREE.NearestFilter;
  textura.generateMipmaps = false;
  texturasGuardadas.set(nome, textura);
  return textura;
}

// ======================================================================
// Olhos (desenhados para o olho DIREITO da tela: canto de dentro à esquerda)
// Tela de 128 x 128.
// ======================================================================

// Formatos das pálpebras: canto de dentro, canto de fora e os pontos de controle das curvas
const FORMATOS_DO_OLHO = {
  normal: { dentro: [16, 72], fora: [114, 58], cima: [[36, 26], [88, 18]], baixo: [[98, 104], [40, 108]] },
  redondo: { dentro: [14, 68], fora: [116, 62], cima: [[24, 8], [104, 6]], baixo: [[108, 124], [20, 124]] },
  bravo: { dentro: [16, 62], fora: [116, 46], cima: [[44, 46], [86, 30]], baixo: [[100, 104], [36, 104]] },
  sonolento: { dentro: [16, 70], fora: [114, 64], cima: [[40, 54], [88, 50]], baixo: [[98, 102], [40, 106]] },
  amendoa: { dentro: [12, 70], fora: [118, 56], cima: [[40, 34], [90, 26]], baixo: [[94, 92], [40, 98]] },
};

function tracarContornoDoOlho(contexto, formato) {
  contexto.beginPath();
  contexto.moveTo(...formato.dentro);
  contexto.bezierCurveTo(...formato.cima[0], ...formato.cima[1], ...formato.fora);
  contexto.bezierCurveTo(...formato.baixo[0], ...formato.baixo[1], ...formato.dentro);
  contexto.closePath();
}

function tracarPalpebraDeCima(contexto, formato) {
  contexto.beginPath();
  contexto.moveTo(...formato.dentro);
  contexto.bezierCurveTo(...formato.cima[0], ...formato.cima[1], ...formato.fora);
}

function tracarPalpebraDeBaixo(contexto, formato) {
  contexto.beginPath();
  contexto.moveTo(...formato.fora);
  contexto.bezierCurveTo(...formato.baixo[0], ...formato.baixo[1], ...formato.dentro);
}

// Estrela de 4 pontas (brilho de olho de anime)
function desenharEstrela(contexto, centroX, centroY, raio) {
  contexto.beginPath();
  for (let i = 0; i < 8; i++) {
    const angulo = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const distancia = i % 2 === 0 ? raio : raio * 0.28;
    contexto.lineTo(centroX + Math.cos(angulo) * distancia, centroY + Math.sin(angulo) * distancia);
  }
  contexto.closePath();
  contexto.fill();
}

// Olho de anime completo: branco com sombra da pálpebra, íris em degradê com anel,
// pupila, brilhos, cílios de cima grossos com "pontinha" no canto e cílio de baixo fino.
function desenharOlhoDeAnime(contexto, opcoes) {
  const formato = FORMATOS_DO_OLHO[opcoes.formato || 'normal'];
  const centroDaIrisX = 62;
  const centroDaIrisY = opcoes.centroDaIrisY || 66;
  const raioDaIris = 34 * (opcoes.tamanhoDaIris || 1);

  // Branco do olho
  tracarContornoDoOlho(contexto, formato);
  contexto.fillStyle = COR_DO_BRANCO_DO_OLHO;
  contexto.fill();

  contexto.save();
  tracarContornoDoOlho(contexto, formato);
  contexto.clip(); // tudo daqui até o restore fica só dentro do olho

  // Íris: escura em cima, clara embaixo
  const degradeDaIris = contexto.createLinearGradient(0, centroDaIrisY - raioDaIris, 0, centroDaIrisY + raioDaIris);
  degradeDaIris.addColorStop(0, opcoes.corEscura);
  degradeDaIris.addColorStop(0.55, opcoes.corDaIris);
  degradeDaIris.addColorStop(1, opcoes.corClara);
  contexto.fillStyle = degradeDaIris;
  contexto.beginPath();
  contexto.ellipse(centroDaIrisX, centroDaIrisY, raioDaIris * 0.92, raioDaIris, 0, 0, Math.PI * 2);
  contexto.fill();
  // Anel escuro em volta da íris
  contexto.strokeStyle = opcoes.corEscura;
  contexto.lineWidth = 3;
  contexto.stroke();
  // Riscos finos saindo da pupila (textura da íris)
  contexto.strokeStyle = 'rgba(255,255,255,0.18)';
  contexto.lineWidth = 1.2;
  for (let i = 0; i < 14; i++) {
    const angulo = (i / 14) * Math.PI * 2;
    contexto.beginPath();
    contexto.moveTo(centroDaIrisX + Math.cos(angulo) * raioDaIris * 0.42, centroDaIrisY + Math.sin(angulo) * raioDaIris * 0.46);
    contexto.lineTo(centroDaIrisX + Math.cos(angulo) * raioDaIris * 0.82, centroDaIrisY + Math.sin(angulo) * raioDaIris * 0.88);
    contexto.stroke();
  }
  // Pupila
  contexto.fillStyle = '#0c0a12';
  contexto.beginPath();
  contexto.ellipse(centroDaIrisX, centroDaIrisY + 2, raioDaIris * 0.36, raioDaIris * 0.46, 0, 0, Math.PI * 2);
  contexto.fill();

  // Sombra da pálpebra de cima caindo sobre o olho
  const sombra = contexto.createLinearGradient(0, 10, 0, 62);
  sombra.addColorStop(0, 'rgba(50,20,70,0.55)');
  sombra.addColorStop(1, 'rgba(50,20,70,0)');
  contexto.fillStyle = sombra;
  contexto.fillRect(0, 0, 128, 64);

  // Brilhos
  contexto.fillStyle = '#ffffff';
  if (opcoes.brilhoDeEstrela) {
    desenharEstrela(contexto, centroDaIrisX - 12, centroDaIrisY - 14, 15);
    desenharEstrela(contexto, centroDaIrisX + 14, centroDaIrisY + 16, 7);
  } else {
    contexto.beginPath();
    contexto.ellipse(centroDaIrisX - 13, centroDaIrisY - 13, 11, 9, -0.4, 0, Math.PI * 2);
    contexto.fill();
    contexto.beginPath();
    contexto.arc(centroDaIrisX + 13, centroDaIrisY + 15, 4.5, 0, Math.PI * 2);
    contexto.fill();
    if (opcoes.brilhoExtra) {
      contexto.beginPath();
      contexto.arc(centroDaIrisX + 4, centroDaIrisY - 20, 4, 0, Math.PI * 2);
      contexto.fill();
    }
  }
  contexto.restore();

  // Cílios de cima: traço grosso e afinando
  contexto.strokeStyle = COR_DO_TRACO;
  contexto.lineWidth = opcoes.espessuraDoCilio || 8;
  tracarPalpebraDeCima(contexto, formato);
  contexto.stroke();
  // Pontinha dos cílios no canto de fora
  const [foraX, foraY] = formato.fora;
  contexto.fillStyle = COR_DO_TRACO;
  contexto.beginPath();
  contexto.moveTo(foraX - 14, foraY - 4);
  contexto.quadraticCurveTo(foraX + 4, foraY - 10, foraX + 12, foraY - 20);
  contexto.quadraticCurveTo(foraX + 6, foraY - 2, foraX - 2, foraY + 4);
  contexto.closePath();
  contexto.fill();
  // Cílio de baixo, fino e só até a metade
  contexto.lineWidth = 2.5;
  contexto.strokeStyle = 'rgba(22,11,28,0.75)';
  contexto.beginPath();
  contexto.moveTo(...formato.fora);
  contexto.bezierCurveTo(formato.baixo[0][0], formato.baixo[0][1], formato.baixo[0][0] - 20, formato.baixo[0][1] + 2, 60, formato.baixo[0][1] + 2);
  contexto.stroke();
}

const DESENHOS_DOS_OLHOS = {
  anime: (contexto) => desenharOlhoDeAnime(contexto, {
    corDaIris: '#2fcf7a', corEscura: '#0d3d2a', corClara: '#b8ff9c',
  }),
  animeFofo: (contexto) => desenharOlhoDeAnime(contexto, {
    formato: 'redondo', tamanhoDaIris: 1.3, centroDaIrisY: 68, brilhoExtra: true,
    corDaIris: '#e0508e', corEscura: '#4a0f2e', corClara: '#ffb3d6', espessuraDoCilio: 7,
  }),
  animeBrilho: (contexto) => desenharOlhoDeAnime(contexto, {
    tamanhoDaIris: 1.1, brilhoDeEstrela: true,
    corDaIris: '#7a5cff', corEscura: '#1e1050', corClara: '#c9b8ff',
  }),
  bravos: (contexto) => desenharOlhoDeAnime(contexto, {
    formato: 'bravo', tamanhoDaIris: 0.72, centroDaIrisY: 70,
    corDaIris: '#e03a2a', corEscura: '#4a0a08', corClara: '#ffb070', espessuraDoCilio: 9,
  }),
  sonolentos: (contexto) => desenharOlhoDeAnime(contexto, {
    formato: 'sonolento', tamanhoDaIris: 0.85, centroDaIrisY: 78,
    corDaIris: '#8a5a32', corEscura: '#2e1608', corClara: '#d8a66a', espessuraDoCilio: 9,
  }),
  amendoa: (contexto) => desenharOlhoDeAnime(contexto, {
    formato: 'amendoa', tamanhoDaIris: 0.78, centroDaIrisY: 64,
    corDaIris: '#6b4a2a', corEscura: '#22120a', corClara: '#c8925a', espessuraDoCilio: 5,
  }),
  grandes: (contexto) => {
    // Olho de desenho animado: oval branco com contorno, pupila preta e brilho
    contexto.fillStyle = COR_DO_BRANCO_DO_OLHO;
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 5;
    contexto.beginPath();
    contexto.ellipse(64, 64, 38, 50, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.stroke();
    contexto.fillStyle = '#0c0a12';
    contexto.beginPath();
    contexto.ellipse(56, 72, 17, 22, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = '#ffffff';
    contexto.beginPath();
    contexto.ellipse(50, 62, 6, 7, 0, 0, Math.PI * 2);
    contexto.fill();
  },
  pontinhos: (contexto) => {
    contexto.fillStyle = COR_DO_TRACO;
    contexto.beginPath();
    contexto.ellipse(64, 66, 15, 21, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = '#ffffff';
    contexto.beginPath();
    contexto.arc(58, 56, 5, 0, Math.PI * 2);
    contexto.fill();
  },
  losango: (contexto) => {
    // Olho de réptil: amarelo em degradê com pupila em fenda
    const formato = FORMATOS_DO_OLHO.amendoa;
    const degrade = contexto.createRadialGradient(64, 66, 4, 64, 66, 54);
    degrade.addColorStop(0, '#fff27a');
    degrade.addColorStop(0.6, '#f0a020');
    degrade.addColorStop(1, '#8a3a08');
    tracarContornoDoOlho(contexto, formato);
    contexto.fillStyle = degrade;
    contexto.fill();
    contexto.fillStyle = '#0c0a12';
    contexto.beginPath();
    contexto.ellipse(64, 64, 6, 30, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 4;
    tracarContornoDoOlho(contexto, formato);
    contexto.stroke();
    contexto.fillStyle = 'rgba(255,255,255,0.9)';
    contexto.beginPath();
    contexto.ellipse(48, 52, 7, 5, -0.4, 0, Math.PI * 2);
    contexto.fill();
  },
  brilhantes: (contexto) => {
    // Olho que brilha no escuro: halo verde neon com centro branco (usa material que brilha)
    const halo = contexto.createRadialGradient(64, 64, 2, 64, 64, 58);
    halo.addColorStop(0, '#ffffff');
    halo.addColorStop(0.25, '#e8ff9a');
    halo.addColorStop(0.55, 'rgba(120,255,60,0.85)');
    halo.addColorStop(1, 'rgba(60,255,60,0)');
    contexto.fillStyle = halo;
    contexto.beginPath();
    contexto.ellipse(64, 64, 58, 44, 0, 0, Math.PI * 2);
    contexto.fill();
  },
  vazios: (contexto) => {
    // Olhar vazio: branco sem pupila, com sombra suave nas bordas (estranho-fofo)
    const formato = FORMATOS_DO_OLHO.normal;
    const degrade = contexto.createRadialGradient(64, 60, 6, 64, 64, 56);
    degrade.addColorStop(0, '#ffffff');
    degrade.addColorStop(1, '#b9b0c8');
    tracarContornoDoOlho(contexto, formato);
    contexto.fillStyle = degrade;
    contexto.fill();
    contexto.strokeStyle = 'rgba(22,11,28,0.8)';
    contexto.lineWidth = 3;
    contexto.stroke();
  },
  fechados: (contexto) => {
    // Olho fechado de alegria: arco grosso com três cílios
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 9;
    contexto.beginPath();
    contexto.moveTo(16, 80);
    contexto.quadraticCurveTo(64, 22, 112, 76);
    contexto.stroke();
    contexto.lineWidth = 4;
    for (const [x, y, fimX, fimY] of [[96, 58, 112, 46], [104, 66, 122, 60], [84, 52, 94, 36]]) {
      contexto.beginPath();
      contexto.moveTo(x, y);
      contexto.lineTo(fimX, fimY);
      contexto.stroke();
    }
  },
};

export function obterTexturaDoOlho(tipo) {
  const desenho = DESENHOS_DOS_OLHOS[tipo] || DESENHOS_DOS_OLHOS.anime;
  return criarTextura('olho-' + tipo, 128, 128, desenho);
}

export function oOlhoBrilha(tipo) {
  return tipo === 'brilhantes';
}

// ======================================================================
// Sobrancelhas: pincelada que afina, com fiozinhos desenhados por cima
// Tela de 128 x 64 (direita da tela). Canto de dentro em x pequeno.
// ======================================================================

function desenharPincelada(contexto, opcoes) {
  const xInicio = opcoes.xInicio ?? 8;
  const xFim = opcoes.xFim ?? 120;
  const pontosDeCima = [];
  const pontosDeBaixo = [];
  const PASSOS = 20;
  for (let i = 0; i <= PASSOS; i++) {
    const proporcao = i / PASSOS;
    const x = xInicio + (xFim - xInicio) * proporcao;
    const meio = opcoes.alturaDeDentro + (opcoes.alturaDeFora - opcoes.alturaDeDentro) * proporcao -
      opcoes.arco * 4 * proporcao * (1 - proporcao);
    // Mais grossa no começo, afinando até a ponta (com a ponta arredondada)
    const espessura = (opcoes.espessuraDeDentro + (opcoes.espessuraDeFora - opcoes.espessuraDeDentro) * proporcao) *
      Math.min(1, (1 - proporcao) * 6 + 0.25);
    pontosDeCima.push([x, meio - espessura / 2]);
    pontosDeBaixo.push([x, meio + espessura / 2]);
  }
  contexto.fillStyle = COR_DO_TRACO;
  contexto.beginPath();
  contexto.moveTo(...pontosDeCima[0]);
  for (const ponto of pontosDeCima) contexto.lineTo(...ponto);
  for (let i = pontosDeBaixo.length - 1; i >= 0; i--) contexto.lineTo(...pontosDeBaixo[i]);
  contexto.closePath();
  contexto.fill();

  // Fiozinhos: riscos claros inclinados, dando textura de pelo
  contexto.strokeStyle = 'rgba(150,110,170,0.35)';
  contexto.lineWidth = 1.3;
  for (let i = 1; i < PASSOS; i += 2) {
    const [x, yDeCima] = pontosDeCima[i];
    const yDeBaixo = pontosDeBaixo[i][1];
    if (yDeBaixo - yDeCima < 3) continue;
    contexto.beginPath();
    contexto.moveTo(x - 2, yDeBaixo - 1);
    contexto.lineTo(x + 4, yDeCima + 1);
    contexto.stroke();
  }
}

const DESENHOS_DAS_SOBRANCELHAS = {
  finas: { espessuraDeDentro: 10, espessuraDeFora: 4, alturaDeDentro: 36, alturaDeFora: 32, arco: 8 },
  grossas: { espessuraDeDentro: 22, espessuraDeFora: 12, alturaDeDentro: 34, alturaDeFora: 32, arco: 5 },
  bravas: { espessuraDeDentro: 17, espessuraDeFora: 8, alturaDeDentro: 46, alturaDeFora: 20, arco: -2 },
  tristes: { espessuraDeDentro: 14, espessuraDeFora: 6, alturaDeDentro: 20, alturaDeFora: 44, arco: 3 },
  arqueadas: { espessuraDeDentro: 13, espessuraDeFora: 5, alturaDeDentro: 42, alturaDeFora: 42, arco: 22 },
  curtas: { espessuraDeDentro: 14, espessuraDeFora: 12, alturaDeDentro: 34, alturaDeFora: 32, arco: 2, xInicio: 34, xFim: 92 },
  cortada: { espessuraDeDentro: 16, espessuraDeFora: 9, alturaDeDentro: 34, alturaDeFora: 30, arco: 6, corte: true },
};

export function obterTexturaDaSobrancelha(tipo) {
  if (tipo === 'monocelha') {
    // Uma pincelada só, atravessando a testa (tela larga: 256 x 64).
    // Desenha a metade direita a partir do meio e copia espelhada para a esquerda.
    return criarTextura('sobrancelha-monocelha', 256, 64, (contexto) => {
      const metade = { espessuraDeDentro: 15, espessuraDeFora: 9, alturaDeDentro: 36, alturaDeFora: 30, arco: 4, xInicio: 128, xFim: 248 };
      desenharPincelada(contexto, metade);
      contexto.save();
      contexto.translate(256, 0);
      contexto.scale(-1, 1);
      desenharPincelada(contexto, metade);
      contexto.restore();
    });
  }
  const opcoes = DESENHOS_DAS_SOBRANCELHAS[tipo] || DESENHOS_DAS_SOBRANCELHAS.finas;
  return criarTextura('sobrancelha-' + tipo, 128, 64, (contexto) => {
    desenharPincelada(contexto, opcoes);
    if (opcoes.corte) {
      // Corte diagonal no meio (visual punk): apaga uma faixa
      contexto.globalCompositeOperation = 'destination-out';
      contexto.save();
      contexto.translate(64, 32);
      contexto.rotate(0.35);
      contexto.fillRect(-4, -30, 8, 60);
      contexto.restore();
      contexto.globalCompositeOperation = 'source-over';
    }
  });
}

// ======================================================================
// Bocas (tela de 128 x 64, centro em 64, 32)
// ======================================================================

function tracarLinhaDaBoca(contexto, pontos, espessura = 7) {
  contexto.strokeStyle = COR_DO_TRACO;
  contexto.lineWidth = espessura;
  contexto.beginPath();
  contexto.moveTo(...pontos[0]);
  contexto.bezierCurveTo(...pontos[1], ...pontos[2], ...pontos[3]);
  contexto.stroke();
}

const DESENHOS_DAS_BOCAS = {
  sorriso: (contexto) => {
    tracarLinhaDaBoca(contexto, [[30, 24], [48, 44], [80, 44], [98, 24]]);
    // Cantinhos da boca
    tracarLinhaDaBoca(contexto, [[26, 20], [28, 24], [30, 26], [32, 28]], 3);
    tracarLinhaDaBoca(contexto, [[102, 20], [100, 24], [98, 26], [96, 28]], 3);
  },
  reta: (contexto) => {
    tracarLinhaDaBoca(contexto, [[34, 32], [54, 35], [74, 29], [94, 32]]);
  },
  torto: (contexto) => {
    tracarLinhaDaBoca(contexto, [[34, 34], [60, 38], [84, 34], [98, 20]]);
    tracarLinhaDaBoca(contexto, [[96, 18], [98, 22], [100, 24], [102, 26]], 3);
  },
  triste: (contexto) => {
    tracarLinhaDaBoca(contexto, [[32, 42], [50, 22], [78, 22], [96, 42]]);
  },
  gato: (contexto) => {
    // Boca de gatinho ":3"
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 6.5;
    contexto.beginPath();
    contexto.moveTo(36, 26);
    contexto.quadraticCurveTo(50, 46, 64, 28);
    contexto.quadraticCurveTo(78, 46, 92, 26);
    contexto.stroke();
  },
  aberta: (contexto) => {
    // Boca aberta: contorno em "D", fundo escuro em degradê e língua
    contexto.beginPath();
    contexto.moveTo(32, 18);
    contexto.quadraticCurveTo(64, 14, 96, 18);
    contexto.quadraticCurveTo(92, 58, 64, 58);
    contexto.quadraticCurveTo(36, 58, 32, 18);
    contexto.closePath();
    const fundo = contexto.createLinearGradient(0, 16, 0, 58);
    fundo.addColorStop(0, '#2a0610');
    fundo.addColorStop(1, '#6a1424');
    contexto.fillStyle = fundo;
    contexto.fill();
    contexto.save();
    contexto.clip();
    contexto.fillStyle = '#e0607a';
    contexto.beginPath();
    contexto.ellipse(64, 58, 22, 13, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.restore();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 3.5;
    contexto.stroke();
  },
  dentes: (contexto) => {
    // Sorrisão mostrando os dentes, com as divisões desenhadas
    contexto.beginPath();
    contexto.moveTo(24, 20);
    contexto.quadraticCurveTo(64, 26, 104, 20);
    contexto.quadraticCurveTo(96, 54, 64, 54);
    contexto.quadraticCurveTo(32, 54, 24, 20);
    contexto.closePath();
    contexto.fillStyle = '#fbf7f0';
    contexto.fill();
    contexto.save();
    contexto.clip();
    contexto.strokeStyle = 'rgba(80,60,90,0.6)';
    contexto.lineWidth = 2;
    for (let x = 38; x <= 90; x += 13) {
      contexto.beginPath();
      contexto.moveTo(x, 20);
      contexto.lineTo(x, 56);
      contexto.stroke();
    }
    contexto.beginPath();
    contexto.moveTo(24, 37);
    contexto.quadraticCurveTo(64, 42, 104, 37);
    contexto.stroke();
    contexto.restore();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 4;
    contexto.stroke();
  },
  presas: (contexto) => {
    // Sorriso com duas presinhas brancas aparecendo
    tracarLinhaDaBoca(contexto, [[30, 22], [48, 38], [80, 38], [98, 22]]);
    contexto.fillStyle = '#fbf7f0';
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 2;
    for (const centroX of [48, 80]) {
      contexto.beginPath();
      contexto.moveTo(centroX - 6, 32);
      contexto.quadraticCurveTo(centroX, 50, centroX + 6, 32);
      contexto.closePath();
      contexto.fill();
      contexto.stroke();
    }
  },
  surpresa: (contexto) => {
    contexto.beginPath();
    contexto.ellipse(64, 32, 12, 16, 0, 0, Math.PI * 2);
    contexto.fillStyle = '#4a0a18';
    contexto.fill();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 4;
    contexto.stroke();
  },
};

export function obterTexturaDaBoca(tipo) {
  const desenho = DESENHOS_DAS_BOCAS[tipo] || DESENHOS_DAS_BOCAS.sorriso;
  return criarTextura('boca-' + tipo, 128, 64, desenho);
}

// ======================================================================
// Narizes desenhados (sem forma 3D, estilo anime) e sombrinha dos narizes 3D
// Tela de 64 x 64.
// ======================================================================

const DESENHOS_DOS_NARIZES = {
  linha: (contexto) => {
    contexto.strokeStyle = 'rgba(22,11,28,0.75)';
    contexto.lineWidth = 3.5;
    contexto.beginPath();
    contexto.moveTo(36, 14);
    contexto.quadraticCurveTo(44, 40, 30, 46);
    contexto.stroke();
  },
  ponto: (contexto) => {
    const sombra = contexto.createRadialGradient(32, 36, 1, 32, 36, 12);
    sombra.addColorStop(0, 'rgba(60,20,40,0.7)');
    sombra.addColorStop(1, 'rgba(60,20,40,0)');
    contexto.fillStyle = sombra;
    contexto.fillRect(0, 0, 64, 64);
  },
  // Sombra suave e narinas, colocadas embaixo dos narizes 3D
  sombra: (contexto) => {
    const sombra = contexto.createRadialGradient(32, 40, 2, 32, 40, 26);
    sombra.addColorStop(0, 'rgba(70,20,40,0.45)');
    sombra.addColorStop(1, 'rgba(70,20,40,0)');
    contexto.fillStyle = sombra;
    contexto.fillRect(0, 0, 64, 64);
    contexto.strokeStyle = 'rgba(40,10,25,0.6)';
    contexto.lineWidth = 2.5;
    for (const lado of [-1, 1]) {
      contexto.beginPath();
      contexto.arc(32 + lado * 9, 44, 4, lado > 0 ? Math.PI * 0.9 : Math.PI * 0.1, lado > 0 ? Math.PI * 1.9 : Math.PI * 1.1, lado < 0);
      contexto.stroke();
    }
  },
};

export function obterTexturaDoNariz(tipo) {
  return criarTextura('nariz-' + tipo, 64, 64, DESENHOS_DOS_NARIZES[tipo]);
}

// ======================================================================
// Parte de dentro da orelha: dobras desenhadas em sombra translúcida
// (funciona em qualquer cor de pele). Tela de 64 x 96.
// ======================================================================

export function obterTexturaDaOrelha(tipo) {
  return criarTextura('orelha-' + tipo, 64, 96, (contexto) => {
    const sombraFunda = 'rgba(80,20,40,0.42)';
    if (tipo === 'triangulo') {
      // Orelha de bicho: miolo rosado em triângulo com degradê
      const degrade = contexto.createLinearGradient(0, 90, 0, 10);
      degrade.addColorStop(0, 'rgba(230,110,140,0.75)');
      degrade.addColorStop(1, 'rgba(230,110,140,0.15)');
      contexto.fillStyle = degrade;
      contexto.beginPath();
      contexto.moveTo(12, 90);
      contexto.quadraticCurveTo(28, 40, 32, 8);
      contexto.quadraticCurveTo(38, 40, 52, 90);
      contexto.closePath();
      contexto.fill();
      return;
    }
    if (tipo === 'redonda') {
      // Orelha de urso: miolo redondo
      const degrade = contexto.createRadialGradient(32, 52, 4, 32, 52, 26);
      degrade.addColorStop(0, 'rgba(200,90,120,0.7)');
      degrade.addColorStop(1, 'rgba(200,90,120,0.05)');
      contexto.fillStyle = degrade;
      contexto.beginPath();
      contexto.ellipse(32, 52, 24, 26, 0, 0, Math.PI * 2);
      contexto.fill();
      return;
    }
    // Orelha humana: a dobra da borda (hélix) e a concha
    contexto.strokeStyle = sombraFunda;
    contexto.lineWidth = 6;
    contexto.beginPath();
    contexto.moveTo(26, 86);
    contexto.bezierCurveTo(10, 60, 12, 14, 38, 12);
    contexto.bezierCurveTo(56, 12, 56, 40, 44, 52);
    contexto.stroke();
    const concha = contexto.createRadialGradient(34, 56, 2, 34, 56, 18);
    concha.addColorStop(0, 'rgba(80,20,40,0.55)');
    concha.addColorStop(1, 'rgba(80,20,40,0)');
    contexto.fillStyle = concha;
    contexto.beginPath();
    contexto.ellipse(34, 56, 14, 18, 0, 0, Math.PI * 2);
    contexto.fill();
  });
}

// ======================================================================
// Costura dos antebraços e panturrilhas: cicatriz com pontos cruzados.
// Tela de 128 x 32, dá a volta inteira no membro.
// ======================================================================

export function obterTexturaDaCostura() {
  const textura = criarTextura('costura', 128, 32, (contexto) => {
    // Cicatriz: linha avermelhada ondulada
    contexto.strokeStyle = 'rgba(120,40,50,0.85)';
    contexto.lineWidth = 4;
    contexto.beginPath();
    for (let x = 0; x <= 128; x += 4) {
      const y = 16 + Math.sin((x / 128) * Math.PI * 6) * 1.5;
      if (x === 0) contexto.moveTo(x, y);
      else contexto.lineTo(x, y);
    }
    contexto.stroke();
    // Pontos de linha preta cruzando a cicatriz, com brilho de linha
    for (let i = 0; i < 8; i++) {
      const centroX = 8 + i * 16;
      contexto.strokeStyle = '#120810';
      contexto.lineWidth = 3;
      contexto.beginPath();
      contexto.moveTo(centroX - 4, 5);
      contexto.lineTo(centroX + 4, 27);
      contexto.stroke();
      contexto.strokeStyle = 'rgba(255,255,255,0.25)';
      contexto.lineWidth = 1;
      contexto.beginPath();
      contexto.moveTo(centroX - 3, 7);
      contexto.lineTo(centroX + 1, 17);
      contexto.stroke();
    }
  });
  textura.wrapS = THREE.RepeatWrapping;
  return textura;
}
