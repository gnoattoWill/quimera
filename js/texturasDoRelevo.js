// Texturas do relevo natural (versão 0.19.11, decisão do dono: desenhos em SVG, não pixel art).
// SVG é um desenho feito de formas (linhas, polígonos, círculos) escrito como texto. Aqui o texto
// é montado no próprio código, vira uma imagem e depois uma textura do Three.js. Não há arquivo
// de imagem para baixar: funciona offline e pesa quase nada.
// As texturas são claras e quase sem cor: a cor de verdade vem dos vértices (manchas de grama,
// terra e areia em relevoNatural.js), que tingem o desenho. Assim uma textura só serve para
// vários tipos de chão, com transição suave entre eles.
import * as THREE from 'three';

const TAMANHO_DA_TEXTURA = 256; // pixels (a imagem final, desenhada a partir do SVG)
const TAMANHO_DO_DESENHO = 100; // o SVG é pensado num quadrado de 100 x 100

// Sorteio com semente: o mesmo desenho sempre (sem Math.random)
function criarSorteio(semente) {
  let estado = semente >>> 0;
  return () => {
    estado = (estado * 1664525 + 1013904223) >>> 0;
    return estado / 4294967296;
  };
}

const casas = (valor) => valor.toFixed(1);

// Estilo (versão 0.19.12, decisão do dono): poucos detalhes e cartunesco, como os outros
// objetos do jogo. Formas grandes, 2 ou 3 tons e contorno escuro grosso.
const CONTORNO = 'rgb(40,32,30)';

// Chão: base clara, algumas manchas redondas grandes e poucos tufinhos em "V" (repete sem emenda)
function montarSvgDoChao() {
  const sortear = criarSorteio(11);
  const formas = [];
  for (let i = 0; i < 7; i++) {
    const x = sortear() * TAMANHO_DO_DESENHO;
    const y = sortear() * TAMANHO_DO_DESENHO;
    const raio = 9 + sortear() * 9;
    formas.push(`<ellipse cx="${casas(x)}" cy="${casas(y)}" rx="${casas(raio * 1.3)}" ry="${casas(raio)}" fill="rgb(222,222,222)"/>`);
  }
  for (let i = 0; i < 9; i++) {
    const x = sortear() * TAMANHO_DO_DESENHO;
    const y = sortear() * TAMANHO_DO_DESENHO;
    formas.push(`<path d="M${casas(x - 4)} ${casas(y - 5)} L${casas(x - 1)} ${casas(y)} L${casas(x)} ${casas(y - 7)} L${casas(x + 1)} ${casas(y)} L${casas(x + 4)} ${casas(y - 5)}" stroke="rgb(165,165,165)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`);
  }
  return montarSvgQueRepete('rgb(240,240,240)', formas);
}

// Rocha: placas grandes em 2 faixas, com junta escura grossa e um brilho claro em cima de cada
function montarSvgDaRocha() {
  const sortear = criarSorteio(23);
  const formas = [];
  const alturaDaFaixa = 50;
  for (let faixa = 0; faixa < 2; faixa++) {
    const topo = faixa * alturaDaFaixa;
    let x = faixa * -18;
    while (x < TAMANHO_DO_DESENHO) {
      const largura = 34 + sortear() * 22;
      const tom = 190 + Math.floor(sortear() * 45);
      const pontos = [[x + 2, topo + 3], [x + largura - 2, topo + 2], [x + largura - 1, topo + alturaDaFaixa - 3], [x + 3, topo + alturaDaFaixa - 2]];
      const pontosEmTexto = pontos.map(([px, py]) => casas(px) + ',' + casas(py)).join(' ');
      formas.push(`<polygon points="${pontosEmTexto}" fill="rgb(${tom},${tom},${tom})" stroke="${CONTORNO}" stroke-width="3" stroke-linejoin="round"/>`);
      formas.push(`<path d="M${casas(x + 7)} ${casas(topo + 8)} L${casas(x + largura * 0.55)} ${casas(topo + 7)}" stroke="rgb(255,255,255)" stroke-width="2.5" stroke-linecap="round"/>`);
      x += largura;
    }
  }
  // Duas rachaduras simples
  formas.push(`<path d="M30 60 L36 70 L32 80" stroke="${CONTORNO}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  formas.push(`<path d="M72 12 L68 22 L74 30" stroke="${CONTORNO}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  return montarSvgQueRepete('rgb(120,120,120)', formas);
}

// Ferro: 4 chapas com junta grossa e rebites grandes
function montarSvgDoFerro() {
  const formas = [];
  for (let linha = 0; linha < 2; linha++) {
    for (let coluna = 0; coluna < 2; coluna++) {
      const x = coluna * 50;
      const y = linha * 50;
      const tom = (linha + coluna) % 2 ? 215 : 235;
      formas.push(`<rect x="${x + 2}" y="${y + 2}" width="46" height="46" rx="3" fill="rgb(${tom},${tom},${tom})" stroke="${CONTORNO}" stroke-width="3"/>`);
      for (const [rebiteX, rebiteY] of [[8, 8], [42, 8], [8, 42], [42, 42]]) {
        formas.push(`<circle cx="${x + rebiteX}" cy="${y + rebiteY}" r="3" fill="rgb(255,255,255)" stroke="${CONTORNO}" stroke-width="1.6"/>`);
      }
    }
  }
  return montarSvgQueRepete('rgb(60,60,60)', formas);
}

// Tufo de capim (fundo transparente): 5 folhas largas com contorno grosso
function montarSvgDoCapim() {
  const formas = [];
  const folhas = [[50, 50, 95, 236], [35, 18, 75, 214], [65, 82, 78, 222], [24, 4, 52, 200], [76, 96, 55, 206]];
  for (const [base, ponta, altura, tom] of folhas) {
    formas.push(`<path d="M${base - 7} 98 Q${casas((base + ponta) / 2 - 3)} ${casas(98 - altura * 0.55)} ${ponta} ${casas(98 - altura)} Q${casas((base + ponta) / 2 + 6)} ${casas(98 - altura * 0.45)} ${base + 7} 98 Z" fill="rgb(${tom},${tom},${tom})" stroke="${CONTORNO}" stroke-width="3" stroke-linejoin="round"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${formas.join('')}</svg>`;
}

// Cipó (fundo transparente): um galho grosso que desce ondulando, com folhas grandes
function montarSvgDoCipo() {
  const formas = [];
  const caminho = 'M50 0 Q30 12 50 25 Q70 38 50 50 Q30 62 50 75 Q70 88 50 100';
  formas.push(`<path d="${caminho}" stroke="${CONTORNO}" stroke-width="9" fill="none"/><path d="${caminho}" stroke="rgb(175,175,175)" stroke-width="4.5" fill="none"/>`);
  for (const [x, y, lado] of [[40, 14, -1], [60, 36, 1], [40, 60, -1], [60, 84, 1]]) {
    formas.push(`<path d="M${x} ${y} q${lado * 10} -9 ${lado * 22} 0 q${-lado * 10} 9 ${-lado * 22} 0 Z" fill="rgb(235,235,235)" stroke="${CONTORNO}" stroke-width="2.5" stroke-linejoin="round"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${formas.join('')}</svg>`;
}

// ---------- Árvore do Cerrado em billboard (arvores.js), no mesmo estilo (versão 0.19.13) ----------
// Desenho de 100 de largura por alturaDoDesenho. Tronco torto com 2 galhos e copa de bolas
// juntas, em 3 tons (sombra, meio, luz), contorno escuro grosso e um brilho branco, como a rocha.
const PONTOS_DO_TRONCO = [
  [44, 138], [41, 118], [44, 100], [38, 84], [28, 70], [33, 65], [43, 77], [48, 64],
  [56, 72], [68, 60], [72, 65], [58, 82], [54, 100], [58, 118], [57, 138],
];
const BOLAS_DA_COPA = [
  [50, 46, 25], [28, 54, 17], [72, 54, 18], [36, 35, 17], [64, 34, 18], [50, 26, 16], [17, 60, 10], [84, 60, 10],
];
const pontosEmTexto = (pontos) => pontos.map(([x, y]) => casas(x) + ',' + casas(y)).join(' ');
const bolas = (aumento, deslocamentoX, deslocamentoY, proporcao, cor, extra = '') => BOLAS_DA_COPA
  .map(([x, y, raio]) => `<circle cx="${casas(x + deslocamentoX)}" cy="${casas(y + deslocamentoY)}" r="${casas(raio * proporcao + aumento)}" fill="${cor}"${extra}/>`).join('');

export function montarSvgDaArvore(alturaDoDesenho) {
  const tronco = pontosEmTexto(PONTOS_DO_TRONCO);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${alturaDoDesenho}">
  <defs>
    <clipPath id="tronco"><polygon points="${tronco}"/></clipPath>
    <clipPath id="copa">${bolas(0, 0, 0, 1, '#000')}</clipPath>
  </defs>
  <polygon points="${tronco}" fill="${CONTORNO}" stroke="${CONTORNO}" stroke-width="6" stroke-linejoin="round"/>
  ${bolas(3, 0, 0, 1, CONTORNO)}
  <polygon points="${tronco}" fill="#7a5034"/>
  <g clip-path="url(#tronco)">
    <rect x="51" y="0" width="50" height="${alturaDoDesenho}" fill="#563421"/>
    <path d="M44 132 L42 116 L45 100" stroke="#a8764c" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  </g>
  ${bolas(0, 0, 0, 1, '#5b7030')}
  <g clip-path="url(#copa)">
    ${bolas(0, -4, -5, 0.8, '#7f9a3a')}
    ${bolas(0, -7, -9, 0.45, '#a3b852')}
  </g>
  <path d="M26 30 Q32 22 41 22" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M55 17 Q60 13 66 15" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  ${[[42, 52], [62, 46], [28, 60], [74, 61], [50, 38]].map(([x, y]) => `<path d="M${x - 4} ${y - 2} Q${x} ${y + 3} ${x + 4} ${y - 2}" stroke="${CONTORNO}" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('')}
</svg>`;
}

// Toco: pé do tronco cortado, madeira clara no corte e farpas
export function montarSvgDoToco(alturaDoDesenho) {
  const contorno = [[22, 100], [26, 40], [32, 22], [40, 34], [48, 12], [56, 30], [64, 16], [70, 38], [76, 100]]
    .map(([x, y]) => [x, (y * alturaDoDesenho) / 100]);
  const pontos = pontosEmTexto(contorno);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${alturaDoDesenho}">
  <defs><clipPath id="toco"><polygon points="${pontos}"/></clipPath></defs>
  <polygon points="${pontos}" fill="#7a5034" stroke="${CONTORNO}" stroke-width="7" stroke-linejoin="round"/>
  <g clip-path="url(#toco)">
    <rect x="50" y="0" width="50" height="${alturaDoDesenho}" fill="#563421"/>
    <rect x="0" y="0" width="100" height="${casas(alturaDoDesenho * 0.4)}" fill="#e0b880"/>
  </g>
</svg>`;
}

// Desenho que repete sem emenda: as formas são desenhadas 9 vezes (no meio e nos 8 vizinhos),
// então o que sai por um lado entra pelo outro
function montarSvgQueRepete(corDoFundo, formas) {
  const todasAsFormas = formas.join('');
  let copias = '';
  for (const deslocamentoY of [-100, 0, 100]) {
    for (const deslocamentoX of [-100, 0, 100]) copias += `<g transform="translate(${deslocamentoX} ${deslocamentoY})">${todasAsFormas}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${corDoFundo}"/>${copias}</svg>`;
}

// SVG → textura. A imagem carrega em seguida (é rápido); até lá a textura fica branca.
// largura/altura: tamanho da imagem em pixels (quadrada, se não disser)
export function criarTexturaDoSvg(svg, repete, largura = TAMANHO_DA_TEXTURA, altura = largura) {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const pincel = canvas.getContext('2d');
  if (repete) {
    pincel.fillStyle = '#ffffff';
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

// Criadas uma vez e reaproveitadas por todos os mapas
let texturasGuardadas = null;
export function obterTexturasDoRelevo() {
  if (!texturasGuardadas) {
    texturasGuardadas = {
      chao: criarTexturaDoSvg(montarSvgDoChao(), true),
      rocha: criarTexturaDoSvg(montarSvgDaRocha(), true),
      ferro: criarTexturaDoSvg(montarSvgDoFerro(), true),
      capim: criarTexturaDoSvg(montarSvgDoCapim(), false),
      cipo: criarTexturaDoSvg(montarSvgDoCipo(), false),
    };
  }
  return texturasGuardadas;
}
