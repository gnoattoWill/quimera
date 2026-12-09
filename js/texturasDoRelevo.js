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

// Chão: base clara com folhinhas de capim, pedrinhas e pontinhos (repete sem emenda)
function montarSvgDoChao() {
  const sortear = criarSorteio(11);
  const formas = [];
  for (let i = 0; i < 40; i++) {
    const x = sortear() * TAMANHO_DO_DESENHO;
    const y = sortear() * TAMANHO_DO_DESENHO;
    const raio = 3 + sortear() * 7;
    const tom = 225 + Math.floor(sortear() * 30);
    formas.push(`<ellipse cx="${casas(x)}" cy="${casas(y)}" rx="${casas(raio * 1.4)}" ry="${casas(raio)}" fill="rgb(${tom},${tom},${tom})"/>`);
  }
  for (let i = 0; i < 70; i++) {
    const x = sortear() * TAMANHO_DO_DESENHO;
    const y = sortear() * TAMANHO_DO_DESENHO;
    const altura = 3 + sortear() * 4;
    const torto = (sortear() - 0.5) * 3;
    const tom = 150 + Math.floor(sortear() * 50);
    formas.push(`<path d="M${casas(x - 0.8)} ${casas(y)} L${casas(x + torto)} ${casas(y - altura)} L${casas(x + 0.8)} ${casas(y)} Z" fill="rgb(${tom},${tom},${tom})"/>`);
  }
  for (let i = 0; i < 25; i++) {
    const x = sortear() * TAMANHO_DO_DESENHO;
    const y = sortear() * TAMANHO_DO_DESENHO;
    const tom = 170 + Math.floor(sortear() * 40);
    formas.push(`<circle cx="${casas(x)}" cy="${casas(y)}" r="${casas(0.7 + sortear() * 1.2)}" fill="rgb(${tom},${tom},${tom})"/>`);
  }
  return montarSvgQueRepete('rgb(240,240,240)', formas);
}

// Rocha: placas de pedra em faixas (camadas), rachaduras escuras e lascas claras
function montarSvgDaRocha() {
  const sortear = criarSorteio(23);
  const formas = [];
  const alturaDaFaixa = 20;
  for (let faixa = 0; faixa < TAMANHO_DO_DESENHO / alturaDaFaixa; faixa++) {
    const topo = faixa * alturaDaFaixa;
    let x = 0;
    while (x < TAMANHO_DO_DESENHO) {
      const largura = 14 + sortear() * 22;
      const tom = 185 + Math.floor(sortear() * 55);
      const tortoEmBaixoDaDireita = (sortear() - 0.5) * 4;
      const tortoEmBaixoDaEsquerda = (sortear() - 0.5) * 4;
      const pontos = [[x, topo], [x + largura, topo], [x + largura + tortoEmBaixoDaDireita, topo + alturaDaFaixa], [x + tortoEmBaixoDaEsquerda, topo + alturaDaFaixa]];
      formas.push(`<polygon points="${pontos.map(([px, py]) => casas(px) + ',' + casas(py)).join(' ')}" fill="rgb(${tom},${tom},${tom})"/>`);
      x += largura;
    }
    formas.push(`<rect x="0" y="${topo + alturaDaFaixa - 1.4}" width="100" height="1.4" fill="rgb(110,110,110)"/>`);
  }
  for (let i = 0; i < 14; i++) {
    let x = sortear() * TAMANHO_DO_DESENHO;
    let y = sortear() * TAMANHO_DO_DESENHO;
    let caminho = `M${casas(x)} ${casas(y)}`;
    for (let passo = 0; passo < 3; passo++) {
      x += (sortear() - 0.5) * 10;
      y += 3 + sortear() * 5;
      caminho += ` L${casas(x)} ${casas(y)}`;
    }
    formas.push(`<path d="${caminho}" stroke="rgb(90,90,90)" stroke-width="1" fill="none"/>`);
  }
  for (let i = 0; i < 18; i++) {
    const x = sortear() * TAMANHO_DO_DESENHO;
    const y = sortear() * TAMANHO_DO_DESENHO;
    formas.push(`<polygon points="${casas(x)},${casas(y)} ${casas(x + 4)},${casas(y + 1)} ${casas(x + 1)},${casas(y + 3)}" fill="rgb(250,250,250)"/>`);
  }
  return montarSvgQueRepete('rgb(200,200,200)', formas);
}

// Ferro: chapas rebitadas com emendas e manchas de ferrugem (a cor vem do material)
function montarSvgDoFerro() {
  const sortear = criarSorteio(37);
  const formas = [];
  for (let linha = 0; linha < 2; linha++) {
    for (let coluna = 0; coluna < 2; coluna++) {
      const x = coluna * 50;
      const y = linha * 50;
      const tom = 200 + Math.floor(sortear() * 40);
      formas.push(`<rect x="${x + 1}" y="${y + 1}" width="48" height="48" fill="rgb(${tom},${tom},${tom})"/>`);
      formas.push(`<rect x="${x + 1}" y="${y + 1}" width="48" height="3" fill="rgb(250,250,250)"/>`);
      for (const [rebiteX, rebiteY] of [[5, 6], [45, 6], [5, 45], [45, 45], [25, 6], [25, 45]]) {
        formas.push(`<circle cx="${x + rebiteX}" cy="${y + rebiteY}" r="1.6" fill="rgb(120,120,120)"/><circle cx="${x + rebiteX - 0.4}" cy="${y + rebiteY - 0.4}" r="0.7" fill="rgb(255,255,255)"/>`);
      }
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = sortear() * TAMANHO_DO_DESENHO;
    const y = sortear() * TAMANHO_DO_DESENHO;
    formas.push(`<ellipse cx="${casas(x)}" cy="${casas(y)}" rx="${casas(2 + sortear() * 5)}" ry="${casas(1 + sortear() * 3)}" fill="rgb(150,130,120)" opacity="0.6"/>`);
  }
  return montarSvgQueRepete('rgb(90,90,90)', formas);
}

// Tufo de capim (fundo transparente): folhas finas saindo de baixo
function montarSvgDoCapim() {
  const sortear = criarSorteio(5);
  const formas = [];
  for (let i = 0; i < 16; i++) {
    const base = 30 + sortear() * 40;
    const ponta = base + (sortear() - 0.5) * 50;
    const altura = 35 + sortear() * 60;
    const tom = 160 + Math.floor(sortear() * 95);
    formas.push(`<path d="M${casas(base - 3)} 100 Q${casas((base + ponta) / 2)} ${casas(100 - altura * 0.6)} ${casas(ponta)} ${casas(100 - altura)} Q${casas((base + ponta) / 2 + 2)} ${casas(100 - altura * 0.5)} ${casas(base + 3)} 100 Z" fill="rgb(${tom},${tom},${tom})" stroke="rgb(60,50,40)" stroke-width="0.7"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${formas.join('')}</svg>`;
}

// Cipó (fundo transparente): galho que desce ondulando, com folhas
function montarSvgDoCipo() {
  const sortear = criarSorteio(71);
  const formas = [];
  for (const meio of [30, 68]) {
    let caminho = `M${meio} 0`;
    for (let y = 10; y <= 100; y += 10) caminho += ` Q${casas(meio + (sortear() - 0.5) * 22)} ${y - 5} ${casas(meio + (sortear() - 0.5) * 8)} ${y}`;
    formas.push(`<path d="${caminho}" stroke="rgb(20,15,20)" stroke-width="5" fill="none"/><path d="${caminho}" stroke="rgb(170,170,170)" stroke-width="2.6" fill="none"/>`);
    for (let y = 6; y < 100; y += 9) {
      const lado = sortear() < 0.5 ? -1 : 1;
      const x = meio + (sortear() - 0.5) * 6;
      const tom = 190 + Math.floor(sortear() * 65);
      formas.push(`<path d="M${casas(x)} ${y} q${lado * 6} -4 ${lado * 11} 2 q${-lado * 6} 4 ${-lado * 11} -2 Z" fill="rgb(${tom},${tom},${tom})" stroke="rgb(20,15,20)" stroke-width="1"/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${formas.join('')}</svg>`;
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
function criarTexturaDoSvg(svg, repete) {
  const canvas = document.createElement('canvas');
  canvas.width = TAMANHO_DA_TEXTURA;
  canvas.height = TAMANHO_DA_TEXTURA;
  const pincel = canvas.getContext('2d');
  if (repete) {
    pincel.fillStyle = '#ffffff';
    pincel.fillRect(0, 0, TAMANHO_DA_TEXTURA, TAMANHO_DA_TEXTURA);
  }
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 2;
  if (repete) textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  const imagem = new Image();
  imagem.onload = () => {
    pincel.clearRect(0, 0, TAMANHO_DA_TEXTURA, TAMANHO_DA_TEXTURA);
    pincel.drawImage(imagem, 0, 0, TAMANHO_DA_TEXTURA, TAMANHO_DA_TEXTURA);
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
