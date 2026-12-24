// O rosto dos macaquinhos: desenhos animados numa textura, pintados na pele (peleDoMacaquinho.js). Aqui ficam os
// desenhos, as expressões e o laço da macaquinha. Trocar de expressão é só apontar para outro quadro da folha.
import * as THREE from 'three';
import { CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarMontador, BRANCO, PRETO } from './montadorFofo.js';
import { ALTURA } from './medidasDaCabeca.js';

// ===== Medidas (metros; o meio da cabeça é 0) =====
const OLHO = { x: 0.15, y: -0.055, largura: 0.058, altura: 0.08 }; // meia largura e meia altura (0,067 e 0,092 até a versão 1.0.84)
const ALTURA_DA_SOBRANCELHA = 0.108;
// ===== Ritmo da animação (segundos) =====
const TEMPO_ENTRE_PISCADAS = 3.4;
const DURACAO_DA_PISCADA = 0.16;
const TEMPO_ENTRE_OLHADAS = 7.5; // parado, às vezes ele olha para um lado
const DURACAO_DA_OLHADA = 0.9;
// ==================================================
const COR_DA_BOCA = 0x8a2a3a;
const COR_DA_LINGUA = 0xff8a96;
const COR_DO_LACO = 0xff5fa2;

// ---------- As expressões ----------
// olhos e boca: os quadros, trocados "porSegundo" vezes. pisca: o quadro usado para piscar de tempos em tempos
const ANIMACOES = {
  normal: { olhos: ['aberto'], boca: ['sorriso'], pisca: 'meio', olhaEmVolta: true },
  bocaAberta: { olhos: ['arqueado'], boca: ['grande', 'grande2'], porSegundo: 5, pisca: 'meio' },
  olhosFechados: { olhos: ['fechado'], boca: ['sorriso'] },
  feliz: { olhos: ['feliz'], boca: ['grande', 'grande2'], porSegundo: 6 },
  bravo: { olhos: ['bravo'], boca: ['reta', 'reta2'], porSegundo: 8, pisca: 'bravoFechado' },
  dor: { olhos: ['dor', 'dor2'], boca: ['grande', 'grande2'], porSegundo: 9 },
  tonto: { olhos: ['tonto'], boca: ['torta', 'torta2'], porSegundo: 7 }, // o redemoinho dos olhos é do peleDoMacaquinho.js
};
export const EXPRESSOES = Object.keys(ANIMACOES);

// O rosto de um personagem. quadros: o pedaço da folha de cada olho e da boca (x, y, largura e altura, de 0 a 1)
export function criarRosto(ehFemea, expressao) {
  const rosto = {
    expressao: null, animacao: ANIMACOES.normal, comecoDaExpressao: 0,
    atraso: ehFemea ? 1.6 : 0.4, // os dois não piscam juntos
    nomesDosQuadros: [], quadros: [0, 1, 2].map(() => new THREE.Vector4()),
    estaAtordoado: { value: 0 }, giroDoRedemoinho: { value: 0 }, // vão direto para o shader
  };
  definirExpressao(rosto, expressao || 'normal');
  return rosto;
}

export function definirExpressao(rosto, expressao) {
  if (!rosto || rosto.expressao === expressao) return;
  rosto.expressao = expressao;
  rosto.animacao = ANIMACOES[expressao] || ANIMACOES.normal;
  rosto.comecoDaExpressao = performance.now() / 1000;
  rosto.estaAtordoado.value = expressao === 'tonto' ? 1 : 0;
  atualizarRosto(rosto);
}

// Escolhe os quadros deste instante (chamado a cada desenho da pele)
export function atualizarRosto(rosto) {
  const agora = performance.now() / 1000;
  const { olhos, boca, porSegundo = 1, pisca, olhaEmVolta } = rosto.animacao;
  const passo = Math.floor((agora - rosto.comecoDaExpressao) * porSegundo);
  let olhar = olhos[passo % olhos.length];
  if (olhaEmVolta) {
    const olhadas = (agora + rosto.atraso * 3) / TEMPO_ENTRE_OLHADAS;
    if ((olhadas % 1) * TEMPO_ENTRE_OLHADAS < DURACAO_DA_OLHADA) olhar = Math.floor(olhadas) % 2 ? 'olhandoParaMais' : 'olhandoParaMenos';
  }
  if (pisca) {
    const fracao = ((agora + rosto.atraso) % TEMPO_ENTRE_PISCADAS) / DURACAO_DA_PISCADA;
    if (fracao < 1) olhar = pisca === 'meio' && fracao > 0.3 && fracao < 0.75 ? 'fechado' : pisca;
  }
  mostrarQuadro(rosto, 0, QUADRO.olho, olhar + '-');
  mostrarQuadro(rosto, 1, QUADRO.olho, olhar + '+');
  mostrarQuadro(rosto, 2, QUADRO.boca, boca[passo % boca.length]);
}

function mostrarQuadro(rosto, pedaco, { largura, altura }, nome) {
  if (rosto.nomesDosQuadros[pedaco] === nome) return;
  rosto.nomesDosQuadros[pedaco] = nome;
  const [esquerda, alto] = LUGAR_NA_FOLHA.get(nome);
  // Um pixel de folga em volta: o quadro do lado não vaza
  rosto.quadros[pedaco].set((esquerda + 1) / FOLHA.largura, 1 - (alto + altura - 1) / FOLHA.altura, (largura - 2) / FOLHA.largura, (altura - 2) / FOLHA.altura);
}

// ---------- A folha de desenhos ----------
// 3 fileiras de olhos (com a sobrancelha) e 1 de bocas. Os olhos do lado -x e do +x são desenhos diferentes: assim
// o brilho fica do mesmo lado nos dois.
const FOLHA = { largura: 2048, altura: 1024 };
const TAMANHO_DA_TEXTURA = 0.625; // a folha é guardada menor (1280 x 640), para gastar menos memória no celular
const QUADRO = {
  olho: { largura: 170, altura: 256, x: [0.036, 0.251], y: [-0.156, 0.168], colunas: 12 }, // x e y: o pedaço do rosto que ele cobre
  boca: { largura: 256, altura: 256, linha: 3 },
};
const TAMANHO_DA_BOCA = 0.15; // lado do quadro da boca, em metros
const MEIO_DA_BOCA = -0.045; // do meio do focinho para baixo
const QUADROS_DOS_OLHOS = ['aberto', 'arqueado', 'bravo', 'olhandoParaMais', 'olhandoParaMenos', 'meio', 'fechado', 'bravoFechado', 'feliz', 'dor', 'dor2', 'tonto'];
const QUADROS_DA_BOCA = ['sorriso', 'reta', 'reta2', 'torta', 'torta2', 'grande', 'grande2'];
const LUGAR_NA_FOLHA = new Map(); // nome → [esquerda, alto] em pixels
QUADROS_DOS_OLHOS.flatMap((nome) => [nome + '-', nome + '+']).forEach((nome, i) => LUGAR_NA_FOLHA.set(nome, [(i % QUADRO.olho.colunas) * QUADRO.olho.largura, Math.floor(i / QUADRO.olho.colunas) * QUADRO.olho.altura]));
QUADROS_DA_BOCA.forEach((nome, i) => LUGAR_NA_FOLHA.set(nome, [i * QUADRO.boca.largura, QUADRO.boca.linha * QUADRO.boca.altura]));

const folhas = new Map(); // a dele e a dela (cílios): cada uma é pintada uma vez
export function obterFolhaDoRosto(ehFemea) {
  if (folhas.has(ehFemea)) return folhas.get(ehFemea);
  const canvas = document.createElement('canvas');
  canvas.width = FOLHA.largura * TAMANHO_DA_TEXTURA;
  canvas.height = FOLHA.altura * TAMANHO_DA_TEXTURA;
  const tela = canvas.getContext('2d');
  tela.scale(TAMANHO_DA_TEXTURA, TAMANHO_DA_TEXTURA);
  tela.lineCap = tela.lineJoin = 'round';
  const { olho, boca } = QUADRO;
  const meioDoOlho = [(olho.x[0] + olho.x[1]) / 2, (olho.y[0] + olho.y[1]) / 2];
  for (const nome of QUADROS_DOS_OLHOS) for (const lado of [-1, 1]) {
    const pincel = criarPincel(tela, LUGAR_NA_FOLHA.get(nome + (lado < 0 ? '-' : '+')), olho, (olho.y[1] - olho.y[0]) / olho.altura, [lado * meioDoOlho[0], meioDoOlho[1]]);
    pincel.comecar();
    desenharOlho(pincel, nome, lado, ehFemea);
    pincel.terminar();
  }
  for (const nome of QUADROS_DA_BOCA) {
    const pincel = criarPincel(tela, LUGAR_NA_FOLHA.get(nome), boca, TAMANHO_DA_BOCA / boca.altura, [0, MEIO_DA_BOCA]);
    pincel.comecar();
    desenharBoca(pincel, nome);
    pincel.terminar();
  }
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  folhas.set(ehFemea, textura);
  return textura;
}

const emCss = (cor) => '#' + cor.toString(16).padStart(6, '0');
const seguirArco = (quantidade, fazer) => Array.from({ length: quantidade }, (_, i) => fazer(i / (quantidade - 1)));

// Um pincel que desenha em metros, com o y para cima. meio: o ponto do rosto no centro do quadro
function criarPincel(tela, [esquerda, alto], { largura, altura }, metrosPorPixel, meio) {
  const emPixels = (metros) => metros / metrosPorPixel;
  const paraX = (metros) => emPixels(metros - meio[0]);
  const paraY = (metros) => -emPixels(metros - meio[1]);
  const abrirOval = (x, y, meiaLargura, meiaAltura) => { tela.beginPath(); tela.ellipse(paraX(x), paraY(y), emPixels(meiaLargura), emPixels(meiaAltura), 0, 0, Math.PI * 2); };
  return {
    comecar() { tela.save(); tela.beginPath(); tela.rect(esquerda, alto, largura, altura); tela.clip(); tela.translate(esquerda + largura / 2, alto + altura / 2); },
    terminar() { tela.restore(); },
    traco(pontos, grossura, cor = PRETO) {
      tela.beginPath();
      pontos.forEach(([x, y], i) => {
        if (i === 0) tela.moveTo(paraX(x), paraY(y));
        else if (i === pontos.length - 1 || pontos.length < 4) tela.lineTo(paraX(x), paraY(y));
        else tela.quadraticCurveTo(paraX(x), paraY(y), paraX((x + pontos[i + 1][0]) / 2), paraY((y + pontos[i + 1][1]) / 2)); // curva macia
      });
      tela.lineWidth = emPixels(grossura);
      tela.strokeStyle = emCss(cor);
      tela.stroke();
    },
    oval(x, y, meiaLargura, meiaAltura, cor) { tela.fillStyle = emCss(cor); abrirOval(x, y, meiaLargura, meiaAltura); tela.fill(); },
    recortarOval(x, y, meiaLargura, meiaAltura) { abrirOval(x, y, meiaLargura, meiaAltura); tela.clip(); },
  };
}

// De dentro para fora, em volta de [OLHO.x, ALTURA_DA_SOBRANCELHA]
const SOBRANCELHAS = {
  normal: [[-0.035, 0.002], [-0.012, 0.012], [0.012, 0.012], [0.035, 0]],
  arqueadas: [[-0.045, 0.012], [-0.02, 0.036], [0.018, 0.037], [0.045, 0.014]],
  bravas: [[-0.065, -0.045], [-0.02, -0.018], [0.02, 0.003], [0.055, 0.022]],
  tristes: [[-0.05, 0.035], [-0.015, 0.026], [0.02, 0.005], [0.05, -0.02]],
};
const SOBRANCELHA_DO_OLHO = { arqueado: 'arqueadas', feliz: 'arqueadas', bravo: 'bravas', bravoFechado: 'bravas', dor: 'tristes', dor2: 'tristes', tonto: 'tristes' };

// lado: -1 ou 1 (no rosto, x cresce para fora: por isso tudo leva o lado)
function desenharOlho(pincel, nome, lado, ehFemea) {
  const noOlho = (x, y) => [lado * (OLHO.x + x), OLHO.y + y];
  if (nome === 'feliz') pincel.traco(seguirArco(11, (f) => noOlho(-Math.cos(f * Math.PI) * 0.06, Math.sin(f * Math.PI) * 0.062 - 0.02)), 0.027);
  else if (nome === 'fechado' || nome === 'bravoFechado') pincel.traco(seguirArco(11, (f) => noOlho(-Math.cos(f * Math.PI) * 0.06, Math.sin(f * Math.PI) * -0.042 + 0.005)), 0.026);
  else if (nome.startsWith('dor')) {
    const aperto = nome === 'dor' ? 0 : 0.008;
    pincel.traco([noOlho(0.055, 0.05 - aperto), noOlho(-0.042 - aperto, 0), noOlho(0.055, -0.05 + aperto)], 0.026);
  } else if (nome !== 'tonto') { // tonto: só a sobrancelha; o redemoinho é desenhado e girado pela pele
    const abertura = nome === 'meio' ? 0.45 : 1;
    const olhada = nome === 'olhandoParaMais' ? 0.013 : nome === 'olhandoParaMenos' ? -0.013 : 0;
    const x = lado * OLHO.x + olhada;
    pincel.oval(x, OLHO.y, OLHO.largura, OLHO.altura * abertura, PRETO);
    if (nome !== 'meio') {
      pincel.oval(x - 0.017 + olhada * 0.7, OLHO.y + 0.031, 0.0165, 0.019, BRANCO);
      pincel.oval(x + 0.018 + olhada * 0.7, OLHO.y - 0.026, 0.0075, 0.0085, BRANCO);
    }
  }
  if (ehFemea && !nome.startsWith('dor') && nome !== 'tonto') { // cílios
    const estaFechado = nome.toLowerCase().includes('fechado');
    const desce = estaFechado ? -0.045 : nome === 'meio' ? -0.022 : 0;
    for (const altura of [0.045, 0.012]) pincel.traco([noOlho(0.04, altura + desce), noOlho(0.083, altura + desce + (estaFechado ? 0.006 : 0.028))], 0.018);
  }
  const sobrancelha = SOBRANCELHA_DO_OLHO[nome] || 'normal';
  pincel.traco(SOBRANCELHAS[sobrancelha].map(([x, y]) => [lado * (OLHO.x + x), ALTURA_DA_SOBRANCELHA + y]), sobrancelha === 'bravas' ? 0.032 : 0.024);
}

// (0, 0): o meio do focinho
function desenharBoca(pincel, nome) {
  const linha = (altura, grossura) => pincel.traco(seguirArco(13, (f) => [(f - 0.5) * 0.1, -0.021 + altura(f)]), grossura);
  if (nome === 'sorriso') linha((f) => -Math.sin(f * Math.PI) * 0.026 + 0.012, 0.0165);
  else if (nome.startsWith('reta')) linha((f) => Math.sin(f * Math.PI) * 0.012 - 0.008 + (nome === 'reta2' ? Math.sin(f * Math.PI * 4) * 0.0025 : 0), 0.0185);
  else if (nome.startsWith('torta')) linha((f) => Math.sin(f * Math.PI * 3) * (nome === 'torta' ? 0.014 : -0.014), 0.0185);
  else {
    const abertura = nome === 'grande' ? 1 : 0.86;
    const meio = -0.047 + (1 - abertura) * 0.02;
    pincel.oval(0, meio, 0.063, 0.05 * abertura + 0.0065, PRETO);
    pincel.recortarOval(0, meio, 0.0565, 0.05 * abertura);
    pincel.oval(0, meio, 0.06, 0.055, COR_DA_BOCA);
    pincel.oval(0, meio - 0.04 * abertura, 0.04, 0.03, COR_DA_LINGUA);
  }
}

// Laço rosa da macaquinha: duas abas e o nó, no alto da cabeça, de lado
export function montarLaco(cabeca, opcoes) {
  const m = criarMontador('macaquinha-laco', opcoes);
  const [x, y, z, giro] = [0.19, ALTURA - 0.015, 0.1, -0.5];
  const contorno = CONTORNO_DOS_DETALHES * 1.3;
  for (const lado of [-1, 1]) {
    m.ovo(cabeca, COR_DO_LACO, [x + lado * 0.09 * Math.cos(giro), y + lado * 0.09 * Math.sin(giro), z], [0.085, 0.068, 0.04], { lados: 9, contorno, giro: [0, 0, giro + lado * 0.15] });
  }
  m.ovo(cabeca, COR_DO_LACO, [x, y, z + 0.015], [0.035, 0.035, 0.035], { lados: 7, contorno });
}
