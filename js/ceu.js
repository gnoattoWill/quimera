// Céus dos mapas.
// - Mapas de missão (versão 0.20.13, decisão do dono: sem a skybox pintada): o céu é só um
//   DEGRADÊ de cores (do horizonte até o alto) num cilindro enorme que acompanha a câmera. As
//   cores são as do fundo da cena (alto) e da neblina (horizonte), então o ciclo de dia e noite
//   (cicloDoDia.js), que já muda essas duas cores, muda o céu junto. Por cima voam as nuvens em
//   SVG (nuvens.js).
// - HUB (GDD 3.1): continua com o céu pintado do amanhecer (azul morno em cima, rosa e pêssego no
//   horizonte, sol nascendo, nuvens fofas e serras azuladas ao longe), pintado uma vez num canvas
//   e posto por dentro do cilindro.
// Por que um cilindro e não uma esfera: com a câmera olhando para baixo e o mundo curvado,
// o céu visível fica numa faixa estreita (mais ou menos de 30° a 5° abaixo da linha reta); o
// cilindro põe a imagem inteira nessa faixa, com mais detalhe.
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

// Cores do Cerrado (degradê de dia: fumaça escura em cima, fumaça parda no horizonte). Desde a
// versão 0.20.37 (decisão do dono) o meio-dia é menos laranja (antes 0x8a4024 e 0x1c0c16).
export const COR_DO_HORIZONTE_DO_CERRADO = 0x7c6454; // também é a cor da neblina (biomas.js)
const COR_DO_ALTO_DO_CERRADO = 0x1e1a22; // lá em cima: cinza-fumaça quase preto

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

// ---------- Entardecer e noite (ciclo do dia nos mapas) ----------
// O cicloDoDia.js leva o fundo e a neblina para estas cores (servem para todos os biomas).

export const COR_DO_HORIZONTE_DO_POR_DO_SOL = 0xf08a5a; // a neblina vai para esta cor no meio da troca
export const COR_DO_ALTO_DO_POR_DO_SOL = 0x3a2458;

export const COR_DO_HORIZONTE_DA_NOITE = 0x1a2650; // também é a neblina da noite
export const COR_DO_ALTO_DA_NOITE = 0x050818;

// ---------- Peças do céu ----------

// Cada céu pintado (hoje só o do HUB) é pintado uma vez e reaproveitado (por nome)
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
  prepararGeometriaDoCeu();
  return material;
}

function prepararGeometriaDoCeu() {
  if (geometriaDoCeu) return;
  geometriaDoCeu = new THREE.CylinderGeometry(RAIO_DO_CEU, RAIO_DO_CEU, ALTURA_DE_CIMA - ALTURA_DE_BAIXO, 48, 1, true);
  geometriaDoCeu.translate(0, (ALTURA_DE_CIMA + ALTURA_DE_BAIXO) / 2, 0);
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

export function adicionarCeuDoAmanhecer(cena) {
  return adicionarCeu(cena, prepararCeu('amanhecer', pintarCeuDoAmanhecer, CORES_DO_AMANHECER), COR_DO_ALTO_DO_AMANHECER);
}

// ---------- Céu de cores (mapas de missão, versão 0.20.13) ----------

// Ângulos (graus) do degradê: até o horizonte é a cor do horizonte; perto do topo da tela, a do alto
const ANGULO_DO_COMECO_DO_DEGRADE = -28;
const ANGULO_DO_FIM_DO_DEGRADE = -4;
const CORES_DO_DIA_DOS_CEUS = {
  // Visual neutro (versão 0.20.65): o mesmo céu de fumaça que era o do Cerrado
  neutro: { alto: COR_DO_ALTO_DO_CERRADO, horizonte: COR_DO_HORIZONTE_DO_CERRADO },
};

const CODIGO_DOS_VERTICES_DO_DEGRADE = `
  varying float alturaNoCeu;
  void main() {
    alturaNoCeu = position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }`;
const CODIGO_DOS_PIXELS_DO_DEGRADE = `
  uniform vec3 corDoAlto;
  uniform vec3 corDoHorizonte;
  uniform float alturaDoComeco;
  uniform float alturaDoFim;
  varying float alturaNoCeu;
  void main() {
    float subida = smoothstep( alturaDoComeco, alturaDoFim, alturaNoCeu );
    gl_FragColor = vec4( mix( corDoHorizonte, corDoAlto, subida ), 1.0 );
    #include <colorspace_fragment>
  }`;

// Põe o céu de cores na cena. O fundo vira a cor do alto do bioma; a cada quadro o degradê lê o
// fundo e a neblina da cena (que o ciclo do dia muda), sem criar nada novo.
export function adicionarCeuDeCores(cena, nomeDoCeu) {
  const cores = CORES_DO_DIA_DOS_CEUS[nomeDoCeu] || CORES_DO_DIA_DOS_CEUS.neutro;
  cena.background = new THREE.Color(cores.alto);
  const corDoHorizontePadrao = new THREE.Color(cores.horizonte);
  const uniformes = {
    corDoAlto: { value: cena.background },
    corDoHorizonte: { value: corDoHorizontePadrao },
    alturaDoComeco: { value: RAIO_DO_CEU * Math.tan(THREE.MathUtils.degToRad(ANGULO_DO_COMECO_DO_DEGRADE)) },
    alturaDoFim: { value: RAIO_DO_CEU * Math.tan(THREE.MathUtils.degToRad(ANGULO_DO_FIM_DO_DEGRADE)) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms: uniformes, vertexShader: CODIGO_DOS_VERTICES_DO_DEGRADE, fragmentShader: CODIGO_DOS_PIXELS_DO_DEGRADE,
    side: THREE.BackSide, depthWrite: false, depthTest: false,
  });
  prepararGeometriaDoCeu();
  const ceu = new THREE.Mesh(geometriaDoCeu, material);
  // Metade do tamanho (versão 1.0.2): como o céu segue a câmera e é desenhado antes de tudo, o
  // tamanho não muda o desenho. Inteiro, a parte de baixo passava do alcance da câmera (60 m) e
  // sumia; antes o mar tapava esse buraco, agora a ilha flutua no céu.
  ceu.scale.setScalar(0.5);
  ceu.renderOrder = -10;
  ceu.frustumCulled = false;
  ceu.onBeforeRender = (renderizador, cenaDesenhada, camera) => {
    uniformes.corDoAlto.value = cenaDesenhada.background;
    uniformes.corDoHorizonte.value = cenaDesenhada.fog ? cenaDesenhada.fog.color : corDoHorizontePadrao;
    ceu.position.copy(camera.position);
    ceu.updateMatrixWorld();
  };
  cena.add(ceu);
  // Fundo do céu (versão 1.0.2: a ilha flutua no céu, sem mar embaixo): um disco fechando o
  // cilindro por baixo, na cor do horizonte. Sem ele, olhando da beira para baixo aparecia a cor
  // escura do alto. Também com a metade do tamanho, como o cilindro.
  const materialDoFundo = material.clone();
  materialDoFundo.uniforms = uniformes; // os mesmos valores (o ciclo do dia muda os dois)
  materialDoFundo.side = THREE.DoubleSide;
  const geometriaDoFundo = new THREE.CircleGeometry(RAIO_DO_CEU, 24);
  geometriaDoFundo.rotateX(-Math.PI / 2);
  geometriaDoFundo.translate(0, ALTURA_DE_BAIXO, 0);
  const fundo = new THREE.Mesh(geometriaDoFundo, materialDoFundo);
  fundo.scale.setScalar(0.5);
  fundo.renderOrder = -10;
  fundo.frustumCulled = false;
  fundo.onBeforeRender = (renderizador, cenaDesenhada, camera) => {
    fundo.position.copy(camera.position);
    fundo.updateMatrixWorld();
  };
  cena.add(fundo);
  return ceu;
}
