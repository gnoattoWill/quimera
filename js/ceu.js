// Céu dos mapas (skybox): uma faixa pintada uma vez num canvas e posta por dentro de um
// cilindro enorme que acompanha a câmera (fica "infinitamente longe": não se aproxima quando
// o jogador anda, só gira junto com a vista). Acima do cilindro, o fundo é a cor do alto do céu.
// Por que um cilindro e não uma esfera: com a câmera olhando para baixo e o mundo curvado,
// o céu visível fica numa faixa estreita (mais ou menos de 30° a 5° abaixo da linha reta); o
// cilindro põe a imagem inteira nessa faixa, com mais detalhe.
// Céus prontos:
// - Cerrado de fuligem (GDD 13.1): faixa laranja no horizonte, sol baixo e enorme, nuvens de
//   fumaça, chapadas ao longe e céu escuro em cima;
// - Amanhecer do acampamento (HUB, GDD 3.1): azul morno (puxado para o lilás) em cima, rosa e pêssego no horizonte, sol
//   nascendo, nuvens fofas iluminadas por baixo e serras azuladas ao longe;
// - Caatinga (GDD 13.1.4): meio-dia quente, sol branco, faixa de calor, serras secas e moinhos.
// A cor da neblina dos mapas é a do horizonte: o chão longe some na mesma cor do céu atrás dele.
import * as THREE from 'three';

const LARGURA_DO_CEU = 2048; // pixels (a volta inteira)
const ALTURA_DO_CEU = 256; // pixels
const RAIO_DO_CEU = 50; // metros (a câmera enxerga até 60)
// Ângulos (graus, para cima da linha reta) que a imagem cobre, de baixo para cima
const ANGULO_DE_BAIXO = -36;
const ANGULO_DE_CIMA = 16;
const ANGULO_DO_HORIZONTE = -27; // onde o chão curvado some
const ALTURA_DE_BAIXO = RAIO_DO_CEU * Math.tan(THREE.MathUtils.degToRad(ANGULO_DE_BAIXO));
const ALTURA_DE_CIMA = RAIO_DO_CEU * Math.tan(THREE.MathUtils.degToRad(ANGULO_DE_CIMA));

// Linha da imagem (de cima para baixo) de um ângulo
function linhaDoAngulo(angulo) {
  const altura = RAIO_DO_CEU * Math.tan(THREE.MathUtils.degToRad(angulo));
  return ((ALTURA_DE_CIMA - altura) / (ALTURA_DE_CIMA - ALTURA_DE_BAIXO)) * ALTURA_DO_CEU;
}
const HORIZONTE = linhaDoAngulo(ANGULO_DO_HORIZONTE);

// Cores do céu do Cerrado
export const COR_DO_HORIZONTE_DO_CERRADO = 0x8a4024; // também é a cor da neblina
const COR_DO_ALTO_DO_CERRADO = 0x1c0c16; // lá em cima: roxo quase preto
const CORES_DO_CERRADO = {
  alto: '#' + new THREE.Color(COR_DO_ALTO_DO_CERRADO).getHexString(),
  meio: '#4a1a1e',
  horizonte: '#' + new THREE.Color(COR_DO_HORIZONTE_DO_CERRADO).getHexString(),
  brilho: '#c8642e', // faixa acesa logo acima do horizonte
  sol: '#ffd89a',
  nuvem: 'rgba(40, 14, 16, 0.6)',
  chapada: '#6a2e1c',
};

// Sorteio com semente (o céu sai sempre igual)
function criarSorteio(semente) {
  let estado = semente;
  return () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296;
    return estado / 4294967296;
  };
}

// Desenha uma forma 3 vezes (deslocada uma volta para cada lado) para emendar no fim da volta
function desenharDandoAVolta(desenhar) {
  for (const deslocamento of [-LARGURA_DO_CEU, 0, LARGURA_DO_CEU]) desenhar(deslocamento);
}

function pintarCeu(contexto, cores) {
  const sorteio = criarSorteio(2024);
  // Degradê: alto → meio → brilho → horizonte
  const degrade = contexto.createLinearGradient(0, 0, 0, HORIZONTE);
  degrade.addColorStop(0, cores.alto);
  degrade.addColorStop(linhaDoAngulo(-8) / HORIZONTE, cores.meio);
  degrade.addColorStop(linhaDoAngulo(-21) / HORIZONTE, cores.brilho);
  degrade.addColorStop(1, cores.horizonte);
  contexto.fillStyle = degrade;
  contexto.fillRect(0, 0, LARGURA_DO_CEU, HORIZONTE);
  // Abaixo do horizonte: a cor da neblina
  contexto.fillStyle = cores.horizonte;
  contexto.fillRect(0, HORIZONTE, LARGURA_DO_CEU, ALTURA_DO_CEU - HORIZONTE);

  // Sol baixo, com brilho em volta (na frente da câmera no começo da missão, que olha para o norte)
  const solX = LARGURA_DO_CEU * 0.53;
  const solY = linhaDoAngulo(-13);
  desenharDandoAVolta((deslocamento) => {
    const brilho = contexto.createRadialGradient(solX + deslocamento, solY, 6, solX + deslocamento, solY, 70);
    brilho.addColorStop(0, 'rgba(255, 190, 110, 0.6)');
    brilho.addColorStop(1, 'rgba(255, 150, 80, 0)');
    contexto.fillStyle = brilho;
    contexto.fillRect(solX + deslocamento - 70, solY - 70, 140, 140);
    contexto.beginPath();
    contexto.arc(solX + deslocamento, solY, 11, 0, Math.PI * 2);
    contexto.fillStyle = cores.sol;
    contexto.fill();
  });

  // Nuvens de fumaça: faixas compridas e achatadas
  for (let i = 0; i < 30; i++) {
    const x = sorteio() * LARGURA_DO_CEU;
    const y = linhaDoAngulo(-22 + sorteio() * 30);
    const largura = 60 + sorteio() * 140;
    const altura = 3 + sorteio() * 4;
    desenharDandoAVolta((deslocamento) => {
      contexto.beginPath();
      contexto.ellipse(x + deslocamento, y, largura / 2, altura / 2, 0, 0, Math.PI * 2);
      contexto.fillStyle = cores.nuvem;
      contexto.fill();
    });
  }

  // Chapadas ao longe: morros de topo reto encostados no horizonte
  contexto.fillStyle = cores.chapada;
  let x = 0;
  while (x < LARGURA_DO_CEU) {
    const largura = 60 + sorteio() * 180;
    const altura = 6 + sorteio() * 18;
    const rampa = 8 + sorteio() * 16;
    const inicio = x;
    desenharDandoAVolta((deslocamento) => {
      contexto.beginPath();
      contexto.moveTo(inicio + deslocamento, HORIZONTE + 2);
      contexto.lineTo(inicio + rampa + deslocamento, HORIZONTE - altura);
      contexto.lineTo(inicio + largura - rampa + deslocamento, HORIZONTE - altura);
      contexto.lineTo(inicio + largura + deslocamento, HORIZONTE + 2);
      contexto.fill();
    });
    x += largura + sorteio() * 120;
  }
}

// ---------- Amanhecer (HUB) ----------

export const COR_DO_HORIZONTE_DO_AMANHECER = 0xf6c098; // também é a cor da neblina do HUB
export const COR_DO_ALTO_DO_AMANHECER = 0x5a66a0;
const CORES_DO_AMANHECER = {
  alto: '#' + new THREE.Color(COR_DO_ALTO_DO_AMANHECER).getHexString(),
  meio: '#a6a2cc',
  rosa: '#f4a8a2',
  horizonte: '#' + new THREE.Color(COR_DO_HORIZONTE_DO_AMANHECER).getHexString(),
  sol: '#fff4c8',
  nuvem: '#fde6dc',
  sombraDaNuvem: '#e09a9c',
  serraDeLonge: '#c0a2b8',
  serraDePerto: '#9e82a8',
};

// Morros arredondados de uma serra, de ponta a ponta da volta (emendam no fim)
function pintarSerra(contexto, sorteio, cor, alturaMinima, alturaMaxima, larguraMinima, larguraMaxima) {
  contexto.fillStyle = cor;
  let x = -larguraMaxima;
  while (x < LARGURA_DO_CEU) {
    const largura = larguraMinima + sorteio() * (larguraMaxima - larguraMinima);
    const altura = alturaMinima + sorteio() * (alturaMaxima - alturaMinima);
    const inicio = x;
    desenharDandoAVolta((deslocamento) => {
      contexto.beginPath();
      contexto.moveTo(inicio + deslocamento, HORIZONTE + 2);
      contexto.quadraticCurveTo(inicio + largura * 0.5 + deslocamento, HORIZONTE - altura * 2, inicio + largura + deslocamento, HORIZONTE + 2);
      contexto.fill();
    });
    x += largura * (0.45 + sorteio() * 0.3);
  }
}

// Nuvem fofa: várias bolas brancas com a barriga rosada (iluminada pelo sol baixo)
function pintarNuvem(contexto, sorteio, cores, x, y, tamanho) {
  const bolas = [];
  const quantidade = 4 + Math.floor(sorteio() * 4);
  for (let i = 0; i < quantidade; i++) {
    bolas.push([(i - quantidade / 2) * tamanho * 0.55 + sorteio() * tamanho * 0.3, -sorteio() * tamanho * 0.35, tamanho * (0.35 + sorteio() * 0.3)]);
  }
  desenharDandoAVolta((deslocamento) => {
    for (const [cor, descida] of [[cores.sombraDaNuvem, tamanho * 0.12], [cores.nuvem, 0]]) {
      contexto.fillStyle = cor;
      for (const [bolaX, bolaY, raio] of bolas) {
        contexto.beginPath();
        contexto.ellipse(x + bolaX + deslocamento, y + bolaY + descida, raio * 1.3, raio * 0.6, 0, 0, Math.PI * 2);
        contexto.fill();
      }
    }
  });
}

function pintarCeuDoAmanhecer(contexto, cores) {
  const sorteio = criarSorteio(77);
  const degrade = contexto.createLinearGradient(0, 0, 0, HORIZONTE);
  degrade.addColorStop(0, cores.alto);
  degrade.addColorStop(linhaDoAngulo(-6) / HORIZONTE, cores.meio);
  degrade.addColorStop(linhaDoAngulo(-19) / HORIZONTE, cores.rosa);
  degrade.addColorStop(1, cores.horizonte);
  contexto.fillStyle = degrade;
  contexto.fillRect(0, 0, LARGURA_DO_CEU, HORIZONTE);
  contexto.fillStyle = cores.horizonte;
  contexto.fillRect(0, HORIZONTE, LARGURA_DO_CEU, ALTURA_DO_CEU - HORIZONTE);

  // Sol nascendo: metade dele aparecendo atrás das serras, com um brilho grande em volta
  const solX = LARGURA_DO_CEU * 0.3;
  const solY = linhaDoAngulo(-24);
  desenharDandoAVolta((deslocamento) => {
    const brilho = contexto.createRadialGradient(solX + deslocamento, solY, 10, solX + deslocamento, solY, 120);
    brilho.addColorStop(0, 'rgba(255, 244, 200, 0.8)');
    brilho.addColorStop(1, 'rgba(255, 200, 170, 0)');
    contexto.fillStyle = brilho;
    contexto.fillRect(solX + deslocamento - 120, solY - 120, 240, 240);
    contexto.beginPath();
    contexto.arc(solX + deslocamento, solY, 18, 0, Math.PI * 2);
    contexto.fillStyle = cores.sol;
    contexto.fill();
  });

  // Nuvens fofas em várias alturas
  for (let i = 0; i < 16; i++) {
    pintarNuvem(contexto, sorteio, cores, sorteio() * LARGURA_DO_CEU, linhaDoAngulo(-16 + sorteio() * 26), 14 + sorteio() * 18);
  }

  // Serras ao longe: a de trás mais clara (mais longe), a da frente mais escura
  pintarSerra(contexto, sorteio, cores.serraDeLonge, 8, 22, 140, 320);
  pintarSerra(contexto, sorteio, cores.serraDePerto, 4, 12, 90, 220);
}

// ---------- Caatinga (sertão de latão) ----------
// Céu de meio-dia quente: azul desbotado em cima, faixa branca de calor no horizonte, sol branco
// e grande, poucas nuvens finas, serras secas e silhuetas de moinhos de vento ao longe.

export const COR_DO_HORIZONTE_DA_CAATINGA = 0xe0b888; // também é a cor da neblina
const COR_DO_ALTO_DA_CAATINGA = 0x5a8ab8;
const CORES_DA_CAATINGA = {
  alto: '#' + new THREE.Color(COR_DO_ALTO_DA_CAATINGA).getHexString(),
  meio: '#9cbcd0',
  calor: '#f2e2c0', // faixa quase branca de calor logo acima do horizonte
  horizonte: '#' + new THREE.Color(COR_DO_HORIZONTE_DA_CAATINGA).getHexString(),
  sol: '#fffbea',
  nuvem: 'rgba(255, 250, 235, 0.55)',
  serraDeLonge: '#c8a080',
  serraDePerto: '#a87a58',
  moinho: '#7a5038',
};

// Moinho de vento ao longe: torre fina e um cata-vento de pás
function pintarMoinhoAoLonge(contexto, x, altura, cor) {
  desenharDandoAVolta((deslocamento) => {
    const centroX = x + deslocamento;
    const topo = HORIZONTE - altura;
    contexto.fillStyle = cor;
    contexto.beginPath();
    contexto.moveTo(centroX - altura * 0.18, HORIZONTE + 2);
    contexto.lineTo(centroX - 1, topo);
    contexto.lineTo(centroX + 1, topo);
    contexto.lineTo(centroX + altura * 0.18, HORIZONTE + 2);
    contexto.fill();
    contexto.strokeStyle = cor;
    contexto.lineWidth = 1.5;
    for (let pa = 0; pa < 8; pa++) {
      const angulo = (pa / 8) * Math.PI * 2;
      contexto.beginPath();
      contexto.moveTo(centroX, topo);
      contexto.lineTo(centroX + Math.cos(angulo) * altura * 0.35, topo + Math.sin(angulo) * altura * 0.35);
      contexto.stroke();
    }
  });
}

function pintarCeuDaCaatinga(contexto, cores) {
  const sorteio = criarSorteio(4321);
  const degrade = contexto.createLinearGradient(0, 0, 0, HORIZONTE);
  degrade.addColorStop(0, cores.alto);
  degrade.addColorStop(linhaDoAngulo(-10) / HORIZONTE, cores.meio);
  degrade.addColorStop(linhaDoAngulo(-22) / HORIZONTE, cores.calor);
  degrade.addColorStop(1, cores.horizonte);
  contexto.fillStyle = degrade;
  contexto.fillRect(0, 0, LARGURA_DO_CEU, HORIZONTE);
  contexto.fillStyle = cores.horizonte;
  contexto.fillRect(0, HORIZONTE, LARGURA_DO_CEU, ALTURA_DO_CEU - HORIZONTE);

  // Sol branco e alto, com um brilho grande (calor)
  const solX = LARGURA_DO_CEU * 0.55;
  const solY = linhaDoAngulo(4);
  desenharDandoAVolta((deslocamento) => {
    const brilho = contexto.createRadialGradient(solX + deslocamento, solY, 8, solX + deslocamento, solY, 110);
    brilho.addColorStop(0, 'rgba(255, 252, 230, 0.9)');
    brilho.addColorStop(1, 'rgba(255, 240, 200, 0)');
    contexto.fillStyle = brilho;
    contexto.fillRect(solX + deslocamento - 110, solY - 110, 220, 220);
    contexto.beginPath();
    contexto.arc(solX + deslocamento, solY, 16, 0, Math.PI * 2);
    contexto.fillStyle = cores.sol;
    contexto.fill();
  });

  // Poucas nuvens finas e compridas
  for (let i = 0; i < 10; i++) {
    const x = sorteio() * LARGURA_DO_CEU;
    const y = linhaDoAngulo(-12 + sorteio() * 22);
    const largura = 80 + sorteio() * 160;
    desenharDandoAVolta((deslocamento) => {
      contexto.beginPath();
      contexto.ellipse(x + deslocamento, y, largura / 2, 2 + sorteio() * 2, 0, 0, Math.PI * 2);
      contexto.fillStyle = cores.nuvem;
      contexto.fill();
    });
  }

  // Serras secas ao longe e, na frente delas, alguns moinhos de vento
  pintarSerra(contexto, sorteio, cores.serraDeLonge, 6, 16, 160, 340);
  pintarSerra(contexto, sorteio, cores.serraDePerto, 3, 9, 100, 240);
  for (let i = 0; i < 6; i++) pintarMoinhoAoLonge(contexto, sorteio() * LARGURA_DO_CEU, 14 + sorteio() * 10, cores.moinho);
}

// ---------- Peças do céu ----------

// Cada céu é pintado uma vez e reaproveitado (por nome)
const materiaisDosCeus = new Map();
let geometriaDoCeu = null;
function prepararCeu(nome, pintar, cores) {
  if (materiaisDosCeus.has(nome)) return materiaisDosCeus.get(nome);
  const canvas = document.createElement('canvas');
  canvas.width = LARGURA_DO_CEU;
  canvas.height = ALTURA_DO_CEU;
  pintar(canvas.getContext('2d'), cores);
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  // Por dentro do cilindro, sem neblina e atrás de tudo
  const material = new THREE.MeshBasicMaterial({ map: textura, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false });
  materiaisDosCeus.set(nome, material);
  if (!geometriaDoCeu) {
    geometriaDoCeu = new THREE.CylinderGeometry(RAIO_DO_CEU, RAIO_DO_CEU, ALTURA_DE_CIMA - ALTURA_DE_BAIXO, 48, 1, true);
    geometriaDoCeu.translate(0, (ALTURA_DE_CIMA + ALTURA_DE_BAIXO) / 2, 0);
  }
  return material;
}

// Põe um céu na cena: o fundo vira a cor do alto e o cilindro segue a câmera
function adicionarCeu(cena, material, corDoAlto) {
  cena.background = new THREE.Color(corDoAlto);
  const ceu = new THREE.Mesh(geometriaDoCeu, material);
  ceu.renderOrder = -10; // desenhado primeiro: todo o resto fica na frente
  ceu.frustumCulled = false;
  ceu.onBeforeRender = (renderizador, cenaDesenhada, camera) => {
    ceu.position.copy(camera.position);
    ceu.updateMatrixWorld();
  };
  cena.add(ceu);
  return ceu;
}

export function adicionarCeuDoCerrado(cena) {
  return adicionarCeu(cena, prepararCeu('cerrado', pintarCeu, CORES_DO_CERRADO), COR_DO_ALTO_DO_CERRADO);
}

export function adicionarCeuDaCaatinga(cena) {
  return adicionarCeu(cena, prepararCeu('caatinga', pintarCeuDaCaatinga, CORES_DA_CAATINGA), COR_DO_ALTO_DA_CAATINGA);
}

// Céu de um bioma pelo nome (biomas.js, campo ceu)
export function adicionarCeuDoBioma(cena, nomeDoCeu) {
  if (nomeDoCeu === 'caatinga') return adicionarCeuDaCaatinga(cena);
  return adicionarCeuDoCerrado(cena);
}

export function adicionarCeuDoAmanhecer(cena) {
  return adicionarCeu(cena, prepararCeu('amanhecer', pintarCeuDoAmanhecer, CORES_DO_AMANHECER), COR_DO_ALTO_DO_AMANHECER);
}
