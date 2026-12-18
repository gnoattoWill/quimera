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
export function criarSorteio(semente) {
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

// Chão rachado (versão 0.20.0; desde a 0.20.65 é o chão do visual neutro): terra seca partida em placas, com fendas escuras.
// As placas saem de uma grade torta 4 x 4 (cada canto é empurrado um pouco), que repete sem emenda.
function montarSvgDoChaoRachado() {
  const sortear = criarSorteio(37);
  const PLACAS = 4;
  const tamanhoDaPlaca = TAMANHO_DO_DESENHO / PLACAS;
  // Cantos tortos: a borda direita/de baixo reaproveita os cantos da esquerda/de cima (repete sem emenda)
  const cantos = [];
  for (let linha = 0; linha < PLACAS; linha++) {
    cantos.push([]);
    for (let coluna = 0; coluna < PLACAS; coluna++) {
      cantos[linha].push([(sortear() - 0.5) * tamanhoDaPlaca * 0.5, (sortear() - 0.5) * tamanhoDaPlaca * 0.5]);
    }
  }
  const pegarCanto = (linha, coluna) => {
    const [empurraX, empurraY] = cantos[linha % PLACAS][coluna % PLACAS];
    return [coluna * tamanhoDaPlaca + empurraX, linha * tamanhoDaPlaca + empurraY];
  };
  const formas = [];
  for (let linha = 0; linha < PLACAS; linha++) {
    for (let coluna = 0; coluna < PLACAS; coluna++) {
      const pontos = [pegarCanto(linha, coluna), pegarCanto(linha, coluna + 1), pegarCanto(linha + 1, coluna + 1), pegarCanto(linha + 1, coluna)];
      const tom = 225 + Math.floor(sortear() * 25);
      const pontosEmTexto = pontos.map(([px, py]) => casas(px) + ',' + casas(py)).join(' ');
      formas.push(`<polygon points="${pontosEmTexto}" fill="rgb(${tom},${tom},${tom})" stroke="rgb(120,110,105)" stroke-width="2.4" stroke-linejoin="round"/>`);
      // Uma fenda curta saindo de um canto para dentro da placa
      if (sortear() < 0.5) {
        const [inicioX, inicioY] = pontos[0];
        formas.push(`<path d="M${casas(inicioX)} ${casas(inicioY)} L${casas(inicioX + 5 + sortear() * 4)} ${casas(inicioY + 4 + sortear() * 4)}" stroke="rgb(140,130,125)" stroke-width="1.4" stroke-linecap="round" fill="none"/>`);
      }
    }
  }
  return montarSvgQueRepete('rgb(130,120,115)', formas);
}

// Desenho que repete sem emenda: as formas são desenhadas 9 vezes (no meio e nos 8 vizinhos),
// então o que sai por um lado entra pelo outro
export function montarSvgQueRepete(corDoFundo, formas) {
  const todasAsFormas = formas.join('');
  let copias = '';
  for (const deslocamentoY of [-100, 0, 100]) {
    for (const deslocamentoX of [-100, 0, 100]) copias += `<g transform="translate(${deslocamentoX} ${deslocamentoY})">${todasAsFormas}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${corDoFundo}"/>${copias}</svg>`;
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

// Textura do chão só para quem precisa de uma própria (o HUB repete diferente dos mapas).
// Não use .clone() da textura guardada: quando o desenho termina de carregar, só a original é
// avisada, e a cópia ficaria branca (era o chão do HUB que só aparecia depois de uma missão).
export function criarTexturaDoChao() {
  return criarTexturaDoSvg(montarSvgDoChao(), true);
}

// Chãos (a ficha do bioma escolhe pelo nome em texturaDoChao)
const DESENHOS_DO_CHAO = { manchas: montarSvgDoChao, rachado: montarSvgDoChaoRachado };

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

// Textura de chão de um bioma: 'manchas' é a de sempre; as outras são criadas uma vez só
const chaosGuardados = {};
export function obterTexturaDoChao(nome = 'manchas') {
  if (nome === 'manchas' || !DESENHOS_DO_CHAO[nome]) return obterTexturasDoRelevo().chao;
  if (!chaosGuardados[nome]) chaosGuardados[nome] = criarTexturaDoSvg(DESENHOS_DO_CHAO[nome](), true);
  return chaosGuardados[nome];
}
