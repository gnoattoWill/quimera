// Desenhos do rosto e dos detalhes do personagem, feitos com o "pincel" do navegador
// (Canvas 2D) e usados como textura em planos colados no modelo.
//
// Direção de arte (GDD 2.1 e MODELAGEM.md 6): anime de traço grosso. Traços pretos
// grossos (nada de linha fina), cores chapadas e no máximo 2 tons, pupilas pequenas e
// "cílios de costura", a marca do Quimera.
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
// Tela de 128 x 128. Traço preto GROSSO (MODELAGEM.md 6): contorno de 9 a 12 px,
// pupilas pequenas e "cílios de costura" (traços grossos e espaçados cruzando a pálpebra),
// a marca do Quimera.
// ======================================================================

const ESPESSURA_DO_CONTORNO = 10;
const ESPESSURA_DA_PALPEBRA = 13;

// Formatos das pálpebras: canto de dentro, canto de fora e os pontos de controle das curvas
const FORMATOS_DO_OLHO = {
  normal: { dentro: [18, 72], fora: [112, 62], cima: [[34, 34], [90, 28]], baixo: [[98, 104], [38, 106]] },
  bravo: { dentro: [16, 58], fora: [114, 40], cima: [[44, 50], [86, 38]], baixo: [[104, 100], [30, 100]] },
  sonolento: { dentro: [16, 68], fora: [114, 62], cima: [[40, 60], [88, 58]], baixo: [[98, 102], [40, 104]] },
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

// Ponto e direção na curva de cima (curva de Bézier), para pôr os cílios de costura
function calcularPontoNaPalpebra(formato, proporcao) {
  const [p0, p1, p2, p3] = [formato.dentro, formato.cima[0], formato.cima[1], formato.fora];
  const resto = 1 - proporcao;
  const ponto = [0, 1].map((eixo) =>
    resto ** 3 * p0[eixo] + 3 * resto ** 2 * proporcao * p1[eixo] + 3 * resto * proporcao ** 2 * p2[eixo] + proporcao ** 3 * p3[eixo]);
  const tangente = [0, 1].map((eixo) =>
    3 * resto ** 2 * (p1[eixo] - p0[eixo]) + 6 * resto * proporcao * (p2[eixo] - p1[eixo]) + 3 * proporcao ** 2 * (p3[eixo] - p2[eixo]));
  return { ponto, tangente };
}

// Cílios de costura: 3 traços grossos e curtos cruzando a pálpebra de cima, como pontos de linha
function desenharCiliosDeCostura(contexto, formato, proporcoes = [0.45, 0.68, 0.9]) {
  contexto.strokeStyle = COR_DO_TRACO;
  contexto.lineWidth = 6;
  for (const proporcao of proporcoes) {
    const { ponto, tangente } = calcularPontoNaPalpebra(formato, proporcao);
    const tamanho = Math.hypot(...tangente);
    // Perpendicular à pálpebra, apontando para fora do olho, um pouco inclinada para o canto de fora
    const perpendicularX = tangente[1] / tamanho;
    const perpendicularY = -tangente[0] / tamanho;
    contexto.beginPath();
    contexto.moveTo(ponto[0] - perpendicularX * 6 - 3, ponto[1] - perpendicularY * 6);
    contexto.lineTo(ponto[0] + perpendicularX * 13 + 4, ponto[1] + perpendicularY * 13);
    contexto.stroke();
  }
}

// Olho com branco, pupila pequena (ou íris), contorno grosso e cílios de costura
function desenharOlhoComContorno(contexto, opcoes) {
  const formato = FORMATOS_DO_OLHO[opcoes.formato || 'normal'];
  const centroX = opcoes.centroX ?? 60;
  const centroY = opcoes.centroY ?? 72;

  tracarContornoDoOlho(contexto, formato);
  contexto.fillStyle = COR_DO_BRANCO_DO_OLHO;
  contexto.fill();

  contexto.save();
  tracarContornoDoOlho(contexto, formato);
  contexto.clip();
  if (opcoes.corDaIris) {
    // Íris chapada com um tom de sombra em cima (2 tons) e contorno grosso
    contexto.fillStyle = opcoes.corDaIris;
    contexto.beginPath();
    contexto.arc(centroX, centroY, opcoes.raioDaIris, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = opcoes.corDaSombraDaIris;
    contexto.beginPath();
    contexto.arc(centroX, centroY, opcoes.raioDaIris, Math.PI, Math.PI * 2);
    contexto.fill();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 5;
    contexto.beginPath();
    contexto.arc(centroX, centroY, opcoes.raioDaIris, 0, Math.PI * 2);
    contexto.stroke();
  }
  // Pupila pequena
  contexto.fillStyle = COR_DO_TRACO;
  contexto.beginPath();
  contexto.arc(centroX, centroY + 1, opcoes.raioDaPupila ?? 9, 0, Math.PI * 2);
  contexto.fill();
  // Brilho único
  contexto.fillStyle = '#ffffff';
  contexto.beginPath();
  contexto.arc(centroX - 5, centroY - 5, 4, 0, Math.PI * 2);
  contexto.fill();
  contexto.restore();

  // Contorno grosso em volta de tudo e pálpebra de cima ainda mais grossa
  contexto.strokeStyle = COR_DO_TRACO;
  contexto.lineWidth = ESPESSURA_DO_CONTORNO;
  tracarContornoDoOlho(contexto, formato);
  contexto.stroke();
  contexto.lineWidth = ESPESSURA_DA_PALPEBRA;
  tracarPalpebraDeCima(contexto, formato);
  contexto.stroke();
  if (opcoes.cilios !== false) desenharCiliosDeCostura(contexto, formato);
}

const DESENHOS_DOS_OLHOS = {
  cartoon: (contexto) => {
    // Olho de desenho animado: oval branco, contorno grosso, pupila pequena, cílios de costura
    contexto.fillStyle = COR_DO_BRANCO_DO_OLHO;
    contexto.beginPath();
    contexto.ellipse(62, 70, 32, 38, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = COR_DO_TRACO;
    contexto.beginPath();
    contexto.arc(58, 74, 9, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = '#ffffff';
    contexto.beginPath();
    contexto.arc(54, 70, 3.5, 0, Math.PI * 2);
    contexto.fill();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = ESPESSURA_DO_CONTORNO;
    contexto.beginPath();
    contexto.ellipse(62, 70, 32, 38, 0, 0, Math.PI * 2);
    contexto.stroke();
    // Cílios de costura em cima do oval
    contexto.lineWidth = 6;
    for (const [inicioX, inicioY, fimX, fimY] of [[58, 34, 56, 18], [76, 37, 82, 22], [90, 46, 102, 36]]) {
      contexto.beginPath();
      contexto.moveTo(inicioX, inicioY);
      contexto.lineTo(fimX, fimY);
      contexto.stroke();
    }
  },
  cartoonBravo: (contexto) => desenharOlhoComContorno(contexto, { formato: 'bravo', centroX: 52, centroY: 74 }),
  esbugalhados: (contexto) => {
    // Olho arregalado: círculo branco enorme com pupila minúscula
    contexto.fillStyle = COR_DO_BRANCO_DO_OLHO;
    contexto.beginPath();
    contexto.arc(64, 66, 46, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = COR_DO_TRACO;
    contexto.beginPath();
    contexto.arc(64, 68, 6, 0, Math.PI * 2);
    contexto.fill();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = ESPESSURA_DO_CONTORNO;
    contexto.beginPath();
    contexto.arc(64, 66, 46, 0, Math.PI * 2);
    contexto.stroke();
  },
  sonolentos: (contexto) => desenharOlhoComContorno(contexto, { formato: 'sonolento', centroY: 84, raioDaPupila: 10 }),
  anime: (contexto) => desenharOlhoComContorno(contexto, {
    corDaIris: '#2fbf72', corDaSombraDaIris: '#167a45', raioDaIris: 22, raioDaPupila: 8,
  }),
  bravos: (contexto) => desenharOlhoComContorno(contexto, {
    formato: 'bravo', centroX: 54, centroY: 74,
    corDaIris: '#e0442a', corDaSombraDaIris: '#8a1a10', raioDaIris: 17, raioDaPupila: 7,
  }),
  pontinhos: (contexto) => {
    contexto.fillStyle = COR_DO_TRACO;
    contexto.beginPath();
    contexto.ellipse(64, 68, 16, 22, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = '#ffffff';
    contexto.beginPath();
    contexto.arc(58, 58, 5, 0, Math.PI * 2);
    contexto.fill();
  },
  losango: (contexto) => {
    // Olho de réptil: amarelo chapado com sombra, pupila em fenda e contorno grosso
    const formato = FORMATOS_DO_OLHO.amendoa;
    tracarContornoDoOlho(contexto, formato);
    contexto.fillStyle = '#f2c020';
    contexto.fill();
    contexto.save();
    tracarContornoDoOlho(contexto, formato);
    contexto.clip();
    contexto.fillStyle = '#b87010';
    contexto.fillRect(0, 0, 128, 54);
    contexto.restore();
    contexto.fillStyle = COR_DO_TRACO;
    contexto.beginPath();
    contexto.ellipse(64, 64, 7, 28, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = ESPESSURA_DO_CONTORNO;
    tracarContornoDoOlho(contexto, formato);
    contexto.stroke();
  },
  brilhantes: (contexto) => {
    // Olho que brilha no escuro: verde neon com centro branco e contorno grosso (material que brilha)
    contexto.fillStyle = '#9cff3a';
    contexto.beginPath();
    contexto.ellipse(64, 66, 38, 30, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = '#f4ffd0';
    contexto.beginPath();
    contexto.ellipse(64, 66, 18, 12, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = ESPESSURA_DO_CONTORNO;
    contexto.beginPath();
    contexto.ellipse(64, 66, 38, 30, 0, 0, Math.PI * 2);
    contexto.stroke();
  },
  vazios: (contexto) => desenharOlhoComContorno(contexto, { raioDaPupila: 0, cilios: false }),
  fechados: (contexto) => {
    // Olho fechado: arco grosso com cílios de costura (também usado dormindo no tanque)
    const formato = { dentro: [14, 70], fora: [114, 70], cima: [[40, 92], [88, 92]] };
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = ESPESSURA_DA_PALPEBRA;
    tracarPalpebraDeCima(contexto, formato);
    contexto.stroke();
    contexto.lineWidth = 6;
    for (const proporcao of [0.3, 0.55, 0.8]) {
      const { ponto } = calcularPontoNaPalpebra(formato, proporcao);
      contexto.beginPath();
      contexto.moveTo(ponto[0] - 3, ponto[1] - 2);
      contexto.lineTo(ponto[0] + 2, ponto[1] + 16);
      contexto.stroke();
    }
  },
};

export function obterTexturaDoOlho(tipo) {
  const desenho = DESENHOS_DOS_OLHOS[tipo] || DESENHOS_DOS_OLHOS.cartoon;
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
}

const DESENHOS_DAS_SOBRANCELHAS = {
  finas: { espessuraDeDentro: 13, espessuraDeFora: 7, alturaDeDentro: 36, alturaDeFora: 32, arco: 8 },
  grossas: { espessuraDeDentro: 26, espessuraDeFora: 16, alturaDeDentro: 34, alturaDeFora: 32, arco: 5 },
  bravas: { espessuraDeDentro: 20, espessuraDeFora: 11, alturaDeDentro: 46, alturaDeFora: 20, arco: -2 },
  tristes: { espessuraDeDentro: 17, espessuraDeFora: 9, alturaDeDentro: 20, alturaDeFora: 44, arco: 3 },
  arqueadas: { espessuraDeDentro: 16, espessuraDeFora: 8, alturaDeDentro: 42, alturaDeFora: 42, arco: 22 },
  curtas: { espessuraDeDentro: 18, espessuraDeFora: 15, alturaDeDentro: 34, alturaDeFora: 32, arco: 2, xInicio: 34, xFim: 92 },
  cortada: { espessuraDeDentro: 20, espessuraDeFora: 12, alturaDeDentro: 34, alturaDeFora: 30, arco: 6, corte: true },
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

function tracarLinhaDaBoca(contexto, pontos, espessura = 10) {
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
    contexto.lineWidth = 9;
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
    contexto.fillStyle = '#3a0612';
    contexto.fill();
    contexto.save();
    contexto.clip();
    contexto.fillStyle = '#e0607a';
    contexto.beginPath();
    contexto.ellipse(64, 58, 22, 13, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.restore();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 7;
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
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 5;
    for (let x = 40; x <= 88; x += 16) {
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
    contexto.lineWidth = 8;
    contexto.stroke();
  },
  presas: (contexto) => {
    // Sorriso com duas presinhas brancas aparecendo
    tracarLinhaDaBoca(contexto, [[30, 22], [48, 38], [80, 38], [98, 22]]);
    contexto.fillStyle = '#fbf7f0';
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 4;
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
    contexto.lineWidth = 8;
    contexto.stroke();
  },
};

// Expressão "boca enorme aberta" (rindo/gritando): substitui a boca escolhida.
// Tela de 128 x 128 (tamanho de potência de 2, que todo celular aceita);
// o desenho ocupa a faixa do meio (de 16 a 112 na altura).
export function obterTexturaDaBocaAberta() {
  return criarTextura('expressao-bocaAberta', 128, 128, (contexto) => {
    contexto.translate(0, 16);
    // Formato em "D" bem grande
    const tracarBoca = () => {
      contexto.beginPath();
      contexto.moveTo(10, 16);
      contexto.quadraticCurveTo(64, 6, 118, 16);
      contexto.quadraticCurveTo(116, 90, 64, 90);
      contexto.quadraticCurveTo(12, 90, 10, 16);
      contexto.closePath();
    };
    tracarBoca();
    contexto.fillStyle = '#3a0612';
    contexto.fill();
    contexto.save();
    tracarBoca();
    contexto.clip();
    // Língua chapada com um tom de sombra
    contexto.fillStyle = '#e0506a';
    contexto.beginPath();
    contexto.ellipse(64, 92, 40, 26, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = '#a8304a';
    contexto.fillRect(0, 62, 128, 6);
    // Fileira de dentes de cima com divisões grossas
    contexto.fillStyle = '#fbf7f0';
    contexto.fillRect(0, 0, 128, 30);
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 5;
    for (let x = 34; x <= 94; x += 20) {
      contexto.beginPath();
      contexto.moveTo(x, 8);
      contexto.lineTo(x, 30);
      contexto.stroke();
    }
    contexto.lineWidth = 6;
    contexto.beginPath();
    contexto.moveTo(0, 30);
    contexto.lineTo(128, 30);
    contexto.stroke();
    contexto.restore();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 10;
    tracarBoca();
    contexto.stroke();
  });
}

// Boca do Pai falando: oval aberto, vermelho vivo, com língua e uma fileira de dentes
// pequena (aparece abaixo do bigode). Tela de 128 x 128.
export function obterTexturaDaBocaFalando() {
  return criarTextura('expressao-bocaFalando', 128, 128, (contexto) => {
    const tracarBoca = () => {
      contexto.beginPath();
      contexto.ellipse(64, 64, 40, 30, 0, 0, Math.PI * 2);
    };
    tracarBoca();
    contexto.fillStyle = '#b0283c';
    contexto.fill();
    contexto.save();
    tracarBoca();
    contexto.clip();
    contexto.fillStyle = '#f07088'; // língua
    contexto.beginPath();
    contexto.ellipse(64, 92, 28, 18, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.fillStyle = '#fbf7f0'; // dentes de cima
    contexto.fillRect(0, 30, 128, 14);
    contexto.restore();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 8;
    tracarBoca();
    contexto.stroke();
  });
}

export function obterTexturaDaBoca(tipo) {
  const desenho = DESENHOS_DAS_BOCAS[tipo] || DESENHOS_DAS_BOCAS.sorriso;
  return criarTextura('boca-' + tipo, 128, 64, desenho);
}

// ======================================================================
// Narizes desenhados (sem forma 3D, estilo anime) e sombrinha dos narizes 3D
// Tela de 64 x 64.
// ======================================================================

const DESENHOS_DOS_NARIZES = {
  // Traço grosso em forma de "L" curvo, estilo desenho animado
  linha: (contexto) => {
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 7;
    contexto.beginPath();
    contexto.moveTo(36, 12);
    contexto.quadraticCurveTo(44, 40, 28, 46);
    contexto.stroke();
  },
  // Sombra chapada em triângulo embaixo do nariz (sem degradê)
  ponto: (contexto) => {
    contexto.fillStyle = 'rgba(70,20,40,0.55)';
    contexto.beginPath();
    contexto.moveTo(22, 46);
    contexto.lineTo(42, 46);
    contexto.lineTo(32, 30);
    contexto.closePath();
    contexto.fill();
  },
  // Narinas em traço grosso, coladas embaixo dos narizes 3D
  sombra: (contexto) => {
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 5;
    for (const lado of [-1, 1]) {
      contexto.beginPath();
      contexto.moveTo(32 + lado * 4, 46);
      contexto.quadraticCurveTo(32 + lado * 14, 48, 32 + lado * 14, 40);
      contexto.stroke();
    }
  },
};

export function obterTexturaDoNariz(tipo) {
  return criarTextura('nariz-' + tipo, 64, 64, DESENHOS_DOS_NARIZES[tipo]);
}

// ======================================================================
// Parte de dentro da orelha: dobras desenhadas em sombra translúcida
// (funciona em qualquer cor de pele). Tela de 64 x 128 (potência de 2); o desenho fica
// na faixa do meio, de 16 a 112 na altura.
// ======================================================================

export function obterTexturaDaOrelha(tipo) {
  return criarTextura('orelha-' + tipo, 64, 128, (contexto) => {
    contexto.translate(0, 16);
    const sombra = 'rgba(80,20,40,0.5)'; // um tom de sombra só (2 tons com a pele)
    if (tipo === 'triangulo') {
      // Orelha de bicho: miolo rosado chapado com traço grosso
      contexto.fillStyle = 'rgba(230,110,140,0.8)';
      contexto.strokeStyle = COR_DO_TRACO;
      contexto.lineWidth = 5;
      contexto.beginPath();
      contexto.moveTo(14, 90);
      contexto.quadraticCurveTo(28, 40, 32, 10);
      contexto.quadraticCurveTo(38, 40, 50, 90);
      contexto.closePath();
      contexto.fill();
      contexto.stroke();
      return;
    }
    if (tipo === 'redonda') {
      contexto.fillStyle = 'rgba(200,90,120,0.8)';
      contexto.strokeStyle = COR_DO_TRACO;
      contexto.lineWidth = 5;
      contexto.beginPath();
      contexto.ellipse(32, 54, 20, 22, 0, 0, Math.PI * 2);
      contexto.fill();
      contexto.stroke();
      return;
    }
    // Orelha humana: dobra da borda em traço grosso e concha em sombra chapada
    contexto.fillStyle = sombra;
    contexto.beginPath();
    contexto.ellipse(34, 56, 12, 16, 0, 0, Math.PI * 2);
    contexto.fill();
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 7;
    contexto.beginPath();
    contexto.moveTo(26, 86);
    contexto.bezierCurveTo(10, 60, 12, 14, 38, 12);
    contexto.bezierCurveTo(56, 12, 56, 40, 44, 52);
    contexto.stroke();
  });
}

// ======================================================================
// Costura dos antebraços e panturrilhas: cicatriz com pontos cruzados.
// Tela de 128 x 32, dá a volta inteira no membro.
// ======================================================================

export function obterTexturaDaCostura() {
  const textura = criarTextura('costura', 128, 32, (contexto) => {
    // Cicatriz: faixa vermelho-escura chapada
    contexto.fillStyle = '#7a2030';
    contexto.fillRect(0, 12, 128, 8);
    // Pontos de linha: traços pretos grossos cruzando a cicatriz
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 6;
    for (let i = 0; i < 6; i++) {
      const centroX = 10 + i * 21.3;
      contexto.beginPath();
      contexto.moveTo(centroX - 4, 3);
      contexto.lineTo(centroX + 4, 29);
      contexto.stroke();
    }
  });
  textura.wrapS = THREE.RepeatWrapping;
  return textura;
}

// ======================================================================
// Remendo de pano (jaleco do Pai): retângulo com contorno grosso e pontos de costura.
// Tela de 64 x 64.
// ======================================================================

export function obterTexturaDoRemendo(corDoPano) {
  return criarTextura('remendo-' + corDoPano, 64, 64, (contexto) => {
    contexto.fillStyle = corDoPano;
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 5;
    contexto.beginPath();
    contexto.moveTo(8, 10);
    contexto.lineTo(56, 6);
    contexto.lineTo(58, 54);
    contexto.lineTo(6, 58);
    contexto.closePath();
    contexto.fill();
    contexto.stroke();
    // Pontos de costura em volta, grossos e espaçados
    contexto.lineWidth = 4;
    for (const [x1, y1, x2, y2] of [
      [18, 2, 18, 16], [34, 1, 34, 14], [48, 0, 48, 13],
      [17, 52, 17, 64], [33, 51, 33, 63], [49, 50, 49, 62],
      [0, 26, 14, 26], [0, 42, 13, 42], [52, 24, 64, 24], [52, 40, 64, 40],
    ]) {
      contexto.beginPath();
      contexto.moveTo(x1, y1);
      contexto.lineTo(x2, y2);
      contexto.stroke();
    }
  });
}

// ======================================================================
// Machucados dos chefes (aparecem conforme o chefe perde vida). Tela de 64 x 64.
// - 'arranhao': três cortes de garra paralelos;
// - 'corte': um corte grande com hematoma roxo em volta.
// Cortes vermelho-vivo com o meio mais claro e contorno preto grosso (traço de anime).
// ======================================================================

// Corte em forma de folha (fino nas pontas, largo no meio), com contorno grosso
function desenharCorte(contexto, x1, y1, x2, y2, largura) {
  const meioX = (x1 + x2) / 2;
  const meioY = (y1 + y2) / 2;
  const comprimento = Math.hypot(x2 - x1, y2 - y1);
  const perpendicularX = (-(y2 - y1) / comprimento) * largura;
  const perpendicularY = ((x2 - x1) / comprimento) * largura;
  contexto.beginPath();
  contexto.moveTo(x1, y1);
  contexto.quadraticCurveTo(meioX + perpendicularX, meioY + perpendicularY, x2, y2);
  contexto.quadraticCurveTo(meioX - perpendicularX, meioY - perpendicularY, x1, y1);
  contexto.closePath();
  contexto.fillStyle = '#e0283a';
  contexto.lineWidth = 4;
  contexto.strokeStyle = COR_DO_TRACO;
  contexto.fill();
  contexto.stroke();
  // Meio do corte mais claro (carne viva)
  contexto.strokeStyle = '#ff9a7a';
  contexto.lineWidth = 3;
  contexto.beginPath();
  contexto.moveTo(x1 + (x2 - x1) * 0.25, y1 + (y2 - y1) * 0.25);
  contexto.lineTo(x1 + (x2 - x1) * 0.7, y1 + (y2 - y1) * 0.7);
  contexto.stroke();
}

export function obterTexturaDoMachucado(tipo) {
  return criarTextura('machucado-' + tipo, 64, 64, (contexto) => {
    if (tipo === 'arranhao') {
      desenharCorte(contexto, 10, 22, 40, 4, 5);
      desenharCorte(contexto, 12, 40, 50, 14, 6);
      desenharCorte(contexto, 20, 58, 54, 34, 5);
      return;
    }
    // Hematoma: mancha roxa irregular com contorno, e um corte por cima
    contexto.fillStyle = '#8a3a8e';
    contexto.strokeStyle = COR_DO_TRACO;
    contexto.lineWidth = 3;
    contexto.beginPath();
    contexto.moveTo(10, 30);
    contexto.lineTo(22, 10);
    contexto.lineTo(44, 12);
    contexto.lineTo(56, 30);
    contexto.lineTo(46, 52);
    contexto.lineTo(20, 54);
    contexto.closePath();
    contexto.fill();
    contexto.stroke();
    desenharCorte(contexto, 8, 46, 56, 18, 7);
  });
}
