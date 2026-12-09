// Árvores do Cerrado em "billboard" (decisão do dono, teste visual): cada árvore é um quadro
// pintado (uma imagem com fundo transparente) que sempre vira de frente para a câmera.
//
// Como fica com o "rolling log" (curvatura.js):
// - o pé da árvore desce junto com o chão curvado (a árvore não fica flutuando no horizonte);
// - a árvore se inclina para fora, seguindo a curva do "tronco" que rola, como num planetinha;
// - ela gira só em volta do eixo de pé (não deita quando a câmera olha de cima).
// Tudo isso é feito no shader (programa da placa de vídeo), então não custa nada por quadro no JS.
//
// Desempenho: todas as árvores são UMA peça só (InstancedMesh: a mesma peça desenhada várias
// vezes num pedido só, cada cópia com posição e tamanho próprios). As sombras redondas no chão
// são outra. Total: 2 pedidos de desenho, quantas árvores houver.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';

const LARGURA_DA_ARVORE = 3.2; // metros
const ALTURA_DA_ARVORE = 4.4;
const ENTERRADO = 0.08; // o pé entra um pouco no chão (não aparece a beirada da imagem)
const RAIO_DO_TRONCO = 0.35; // colisão com o jogador e os bichos
const RAIO_DA_SOMBRA = 1.3;
const VARIACAO_DO_TAMANHO = 0.3; // 0,85x a 1,15x
const COR_DO_CONTORNO = '#0c0610';

// Imagem da árvore desenhada uma vez (canvas): tronco torto de cerrado e copa larga,
// em 2 tons (luz e sombra, como o toon do resto do jogo) e com contorno preto grosso.
function desenharTexturaDaArvore() {
  const largura = 256;
  const altura = Math.round(largura * ALTURA_DA_ARVORE / LARGURA_DA_ARVORE);
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const pincel = canvas.getContext('2d');
  const escala = largura / 100; // desenho pensado em 100 de largura

  // Tronco torto com dois galhos (pontos em 0..100 de largura)
  const tronco = [
    [44, 138], [40, 118], [44, 100], [38, 84], [28, 70], [32, 66], [43, 78], [48, 64],
    [56, 72], [68, 60], [71, 64], [58, 82], [54, 100], [58, 118], [56, 138],
  ];
  // Copa: bolas que se juntam numa nuvem achatada (como as árvores do cerrado)
  const copa = [
    [50, 46, 26], [28, 54, 18], [73, 54, 19], [36, 36, 18], [64, 34, 19], [50, 28, 17], [16, 60, 11], [86, 60, 11],
  ];
  const caminharTronco = () => {
    pincel.beginPath();
    tronco.forEach(([x, y], indice) => (indice ? pincel.lineTo(x * escala, y * escala) : pincel.moveTo(x * escala, y * escala)));
    pincel.closePath();
  };
  const caminharCopa = (aumento = 0, deslocamentoX = 0, deslocamentoY = 0, proporcao = 1) => {
    pincel.beginPath();
    for (const [x, y, raio] of copa) {
      pincel.moveTo((x + deslocamentoX + raio * proporcao + aumento) * escala, (y + deslocamentoY) * escala);
      pincel.arc((x + deslocamentoX) * escala, (y + deslocamentoY) * escala, (raio * proporcao + aumento) * escala, 0, Math.PI * 2);
    }
  };

  // 1) Contorno preto: tudo desenhado mais grosso, em preto, por baixo
  pincel.lineJoin = 'round';
  pincel.fillStyle = COR_DO_CONTORNO;
  pincel.strokeStyle = COR_DO_CONTORNO;
  pincel.lineWidth = 5 * escala;
  caminharTronco();
  pincel.fill();
  pincel.stroke();
  caminharCopa(2.6);
  pincel.fill();

  // 2) Tronco: marrom, com o lado direito na sombra
  caminharTronco();
  pincel.fillStyle = '#6a4630';
  pincel.fill();
  pincel.save();
  caminharTronco();
  pincel.clip();
  pincel.fillStyle = '#43291c';
  pincel.fillRect(50 * escala, 0, 50 * escala, altura);
  pincel.restore();

  // 3) Copa: verde-oliva escuro (sombra) e, por cima, o verde claro (luz vindo de cima, à esquerda)
  caminharCopa();
  pincel.fillStyle = '#4b5a2a';
  pincel.fill();
  pincel.save();
  caminharCopa();
  pincel.clip();
  caminharCopa(0, -5, -6, 0.78);
  pincel.fillStyle = '#7f8f3c';
  pincel.fill();
  // Tufos: alguns traços escuros curtos dentro da copa
  pincel.strokeStyle = COR_DO_CONTORNO;
  pincel.lineWidth = 1.6 * escala;
  pincel.lineCap = 'round';
  for (const [x, y] of [[40, 50], [60, 44], [30, 60], [70, 60], [52, 34], [22, 64], [80, 64]]) {
    pincel.beginPath();
    pincel.arc(x * escala, y * escala, 5 * escala, 0.2 * Math.PI, 0.8 * Math.PI);
    pincel.stroke();
  }
  pincel.restore();

  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 2;
  return textura;
}

// O billboard no shader: a peça é um quadro de 1 x 1 com o pé em y = 0. Cada vértice vai para:
// pé da árvore (já curvado) + direita da câmera * x + "para cima" (inclinado pela curva) * y.
function prepararShaderDoBillboard(shader) {
  curvarShader(shader); // traz os valores da curvatura (centro, direção, força)
  shader.vertexShader = shader.vertexShader.replace(
    /vec4 posicaoNoMundoCurva = vec4\( transformed, 1\.0 \);[\s\S]*gl_Position = projectionMatrix \* mvPosition;/,
    `
      // Pé da árvore e tamanho dela (cada cópia tem o seu, na instanceMatrix)
      vec4 peDaArvore = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
      mat3 giroETamanho = mat3( instanceMatrix );
      float larguraDaCopia = length( giroETamanho[ 0 ] ) * sign( determinant( giroETamanho ) ); // negativo = espelhada
      float alturaDaCopia = length( giroETamanho[ 1 ] );
      // Rolling log: o pé desce como o chão em volta
      float distanciaNaFrente = dot( peDaArvore.xz - centroDaCurvatura, direcaoDaCurvatura );
      peDaArvore.y -= distanciaNaFrente * distanciaNaFrente * forcaDaCurvatura;
      // A árvore fica de pé na curva: inclina para fora, na mesma inclinação do chão ali
      float inclinacao = 2.0 * forcaDaCurvatura * distanciaNaFrente;
      vec3 paraCima = normalize( vec3( direcaoDaCurvatura.x * inclinacao, 1.0, direcaoDaCurvatura.y * inclinacao ) );
      // Direita da câmera, deitada (a árvore só gira em volta do eixo de pé)
      vec3 direitaDaCamera = normalize( vec3( viewMatrix[ 0 ][ 0 ], 0.0, viewMatrix[ 2 ][ 0 ] ) );
      vec4 posicaoNoMundoCurva = vec4( peDaArvore.xyz + direitaDaCamera * transformed.x * larguraDaCopia + paraCima * transformed.y * alturaDaCopia, 1.0 );
      vec4 mvPosition = viewMatrix * posicaoNoMundoCurva;
      gl_Position = projectionMatrix * mvPosition;
    `
  );
}

let materialDaArvore = null;
let materialDaSombra = null;
let geometriaDaArvore = null;
let geometriaDaSombra = null;

function prepararPecas() {
  if (materialDaArvore) return;
  materialDaArvore = new THREE.MeshBasicMaterial({
    map: desenharTexturaDaArvore(),
    alphaTest: 0.5, // borda seca, sem transparência (não precisa ordenar)
    side: THREE.DoubleSide,
    color: 0xfff0e6, // um pouco quente, como a luz do pôr do sol do Cerrado
  });
  materialDaArvore.onBeforeCompile = prepararShaderDoBillboard;
  materialDaArvore.customProgramCacheKey = () => 'arvoreBillboard';
  geometriaDaArvore = new THREE.PlaneGeometry(1, 1).translate(0, 0.5 - ENTERRADO, 0);

  // Sombra redonda no chão (segue a curvatura como o chão)
  materialDaSombra = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  materialDaSombra.onBeforeCompile = curvarShader;
  materialDaSombra.customProgramCacheKey = () => 'sombraDaArvore';
  geometriaDaSombra = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
}

// lugares: [[x, z, y], ...] (pé de cada árvore). Põe as árvores na cena e o tronco nos obstáculos.
export function criarArvores(cena, obstaculos, lugares) {
  if (lugares.length === 0) return null;
  prepararPecas();
  const arvores = new THREE.InstancedMesh(geometriaDaArvore, materialDaArvore, lugares.length);
  const sombras = new THREE.InstancedMesh(geometriaDaSombra, materialDaSombra, lugares.length);
  // O shader mexe nos pontos (curva e vira para a câmera): a conta de "está na tela?" não vale
  arvores.frustumCulled = false;
  sombras.frustumCulled = false;
  const matriz = new THREE.Matrix4();
  const posicao = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const tamanho = new THREE.Vector3();
  lugares.forEach(([x, z, y], indice) => {
    // Tamanho e espelho "sorteados" pela posição: a mesma árvore fica sempre igual
    const sorteio = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    const variacao = 1 + (sorteio - 0.5) * VARIACAO_DO_TAMANHO;
    const espelho = sorteio > 0.5 ? -1 : 1;
    matriz.compose(posicao.set(x, y, z), giro, tamanho.set(LARGURA_DA_ARVORE * variacao * espelho, ALTURA_DA_ARVORE * variacao, 1));
    arvores.setMatrixAt(indice, matriz);
    matriz.compose(posicao.set(x, y + 0.02, z), giro, tamanho.setScalar(RAIO_DA_SOMBRA * variacao));
    sombras.setMatrixAt(indice, matriz);
    obstaculos.push({ x, z, y, raio: RAIO_DO_TRONCO });
  });
  cena.add(arvores, sombras);
  return { arvores, sombras };
}
