// Texturas do mapa (tilesets): cada quadradinho da grade pode ganhar uma textura no topo
// (chão, topo da plataforma ou da rampa), escolhida no editor de mapa (aba 🎨 Texturas).
// "Sem textura" mantém a cor normal do bloco.
// As texturas são desenhos SVG (imagens feitas de formas, leves e nítidas em qualquer tamanho)
// em img/texturas/, que emendam sem costura de um quadradinho para o outro. Cada uma é
// desenhada uma vez numa imagem de 64 x 64 pixels, usada no 3D e na vista de cima do editor.
// Paredes: os lados das plataformas e das rampas também ganham textura (parede): a de
// cada textura do topo (grama → barranco de terra) ou, sem textura no topo, rocha (pedra).
// O desenho fica guardado como texto, igual aos blocos: uma linha por fileira e um símbolo por
// quadradinho ('-' = sem textura).
import * as THREE from 'three';

export const SIMBOLO_SEM_TEXTURA = '-';
const TAMANHO_DA_IMAGEM = 64; // pixels

// Cada textura: nome (no editor), arquivo SVG e a textura das paredes embaixo dela
export const TEXTURAS_DO_MAPA = {
  [SIMBOLO_SEM_TEXTURA]: { nome: 'Sem textura' },
  g: { nome: 'Grama', arquivo: './img/texturas/grama.svg', parede: 't' },
  t: { nome: 'Terra', arquivo: './img/texturas/terra.svg', parede: 't' },
  p: { nome: 'Pedra', arquivo: './img/texturas/pedra.svg', parede: 'p' },
  a: { nome: 'Areia', arquivo: './img/texturas/areia.svg', parede: 'a' },
};
export const SIMBOLOS_DAS_TEXTURAS = Object.keys(TEXTURAS_DO_MAPA);
// Paredes de quem não tem textura no topo: plataformas de rocha, rampas de terra
export const PAREDE_DA_PLATAFORMA_SEM_TEXTURA = 'p';
export const PAREDE_DA_RAMPA_SEM_TEXTURA = 't';

// Textura das paredes embaixo de um topo com esse símbolo
export function obterTexturaDaParede(simboloDoTopo, ehRampa) {
  if (simboloDoTopo !== SIMBOLO_SEM_TEXTURA && TEXTURAS_DO_MAPA[simboloDoTopo]) return TEXTURAS_DO_MAPA[simboloDoTopo].parede;
  return ehRampa ? PAREDE_DA_RAMPA_SEM_TEXTURA : PAREDE_DA_PLATAFORMA_SEM_TEXTURA;
}

// ---------- Carregar as imagens ----------
// O SVG carrega devagar (é um arquivo): a imagem começa vazia e é pintada quando ele chega.
// Quem precisa redesenhar quando todas chegarem (o editor) avisa em aoCarregarTexturas.
const canvasGuardados = new Map();
const texturasGuardadas = new Map();
const avisosDeCarregamento = [];
let quantidadeQueFalta = 0;

function carregarImagem(simbolo) {
  const canvas = document.createElement('canvas');
  canvas.width = TAMANHO_DA_IMAGEM;
  canvas.height = TAMANHO_DA_IMAGEM;
  canvasGuardados.set(simbolo, canvas);
  quantidadeQueFalta++;
  const imagem = new Image();
  imagem.onload = () => {
    canvas.getContext('2d').drawImage(imagem, 0, 0, TAMANHO_DA_IMAGEM, TAMANHO_DA_IMAGEM);
    const textura = texturasGuardadas.get(simbolo);
    if (textura) textura.needsUpdate = true;
    terminarUmCarregamento();
  };
  imagem.onerror = terminarUmCarregamento;
  imagem.src = TEXTURAS_DO_MAPA[simbolo].arquivo;
}

function terminarUmCarregamento() {
  quantidadeQueFalta--;
  if (quantidadeQueFalta === 0) avisosDeCarregamento.forEach((aviso) => aviso());
}

// Chama aviso() quando todas as imagens tiverem chegado (e de novo em cada recarga)
export function aoCarregarTexturas(aviso) {
  avisosDeCarregamento.push(aviso);
}

// Imagem (canvas) da textura, ou null para "sem textura"
export function obterCanvasDaTextura(simbolo) {
  if (!TEXTURAS_DO_MAPA[simbolo]?.arquivo) return null;
  if (!canvasGuardados.has(simbolo)) carregarImagem(simbolo);
  return canvasGuardados.get(simbolo);
}

// Endereço do SVG (para as amostras dos botões do editor)
export function obterArquivoDaTextura(simbolo) {
  return TEXTURAS_DO_MAPA[simbolo]?.arquivo || null;
}

// Textura 3D (repete a cada metro, nas paredes também) para os blocos
export function obterTexturaDoMapa(simbolo) {
  if (!texturasGuardadas.has(simbolo)) {
    const textura = new THREE.CanvasTexture(obterCanvasDaTextura(simbolo));
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.wrapS = THREE.RepeatWrapping;
    textura.wrapT = THREE.RepeatWrapping;
    textura.magFilter = THREE.NearestFilter; // pixels nítidos de perto, como o resto do jogo
    texturasGuardadas.set(simbolo, textura);
  }
  return texturasGuardadas.get(simbolo);
}

// Desenho de texturas vazio (tudo sem textura)
export function criarTexturasVazias(quantidadeDeColunas, quantidadeDeLinhas) {
  return Array.from({ length: quantidadeDeLinhas }, () => SIMBOLO_SEM_TEXTURA.repeat(quantidadeDeColunas));
}

// Texturas que saíram do jogo (ex.: tijolo, madeira) viram "sem textura"
export function limparTexturasAntigas(texturas) {
  return texturas.map((linha) => (typeof linha === 'string' ? [...linha].map((simbolo) => (simbolo in TEXTURAS_DO_MAPA ? simbolo : SIMBOLO_SEM_TEXTURA)).join('') : linha));
}

// O texto das texturas é válido? (mesmo tamanho da grade, só símbolos conhecidos)
export function validarTexturas(texturas, quantidadeDeColunas, quantidadeDeLinhas) {
  return Array.isArray(texturas) && texturas.length === quantidadeDeLinhas &&
    texturas.every((linha) => typeof linha === 'string' && linha.length === quantidadeDeColunas && [...linha].every((simbolo) => simbolo in TEXTURAS_DO_MAPA));
}
