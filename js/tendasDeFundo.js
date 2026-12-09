// Tendas de fundo do HUB (versão 0.19.16): um anel de tendas desenhadas em volta do acampamento,
// atrás dos lugares, para ele parecer uma cidade nômade cheia. São "billboards": cada tenda é
// um quadro pintado (SVG com fundo transparente) que sempre vira de frente para a câmera.
// Como ficam longe, ninguém percebe que são planas, e custam quase nada.
//
// - 4 desenhos: cônica (com a porta acesa), de cumeeira, iurta redonda (com fumaça saindo) e
//   pavilhão de 2 pontas. Cada desenho é UMA peça instanciada (todas as cópias num pedido só).
// - Cada cópia tem tamanho e um tom um pouco diferentes (instanceColor) e algumas ficam
//   espelhadas. Posições "sorteadas" com uma semente fixa: o acampamento é sempre o mesmo.
// - A neblina do HUB (cor do horizonte do amanhecer) apaga as mais distantes no céu.
// - O pé de cada tenda desce com a curvatura do mundo (curvatura.js), como as árvores antigas.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { criarTexturaDoSvg } from './texturasDoRelevo.js';

const RAIO_MINIMO = 12.5; // metros do centro do HUB (os lugares vão até ~9,5)
const RAIO_MAXIMO = 21;
const QUANTIDADE_DE_TENDAS = 46;
const ENTERRADO = 0.05; // o pé entra um pouco no chão (não aparece a beirada da imagem)
const CONTORNO = '#2a1e1c';

// Cada desenho: viewBox 100 x 100 (pé em y = 100), largura em metros e proporção altura/largura
const DESENHOS_DAS_TENDAS = [
  {
    nome: 'conica', largura: 3.0, altura: 3.4,
    svg: `<polygon points="50,4 92,97 8,97" fill="#d8c8a8" stroke="${CONTORNO}" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="50,4 92,97 70,97" fill="#b8a488"/>
      <path d="M30 52 L70 52 M22 70 L78 70" stroke="#a04a3a" stroke-width="5"/>
      <path d="M44 0 L50 14 M56 0 L50 14 M50 0 L50 14" stroke="${CONTORNO}" stroke-width="3"/>
      <polygon points="50,58 64,97 36,97" fill="#ffb84a" stroke="${CONTORNO}" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="50,70 58,97 42,97" fill="#ffe08a"/>`,
  },
  {
    nome: 'cumeeira', largura: 3.6, altura: 2.4,
    svg: `<polygon points="6,97 22,22 78,22 94,97" fill="#c89070" stroke="${CONTORNO}" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="50,22 78,22 94,97 50,97" fill="#a87458"/>
      <polygon points="50,40 66,97 34,97" fill="#3a2420" stroke="${CONTORNO}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M20 22 L20 12 M80 22 L80 12" stroke="${CONTORNO}" stroke-width="3.5"/>
      <path d="M12 72 L88 72" stroke="#e8dcc0" stroke-width="4"/>`,
  },
  {
    nome: 'iurta', largura: 3.4, altura: 3.6,
    svg: `<circle cx="58" cy="14" r="7" fill="#e8e0e8" opacity="0.85"/><circle cx="66" cy="6" r="5" fill="#e8e0e8" opacity="0.7"/>
      <circle cx="54" cy="24" r="6" fill="#e8e0e8" opacity="0.9"/>
      <path d="M8 97 L8 62 Q50 22 92 62 L92 97 Z" fill="#eadcc4" stroke="${CONTORNO}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M50 37 Q76 40 92 62 L92 97 L50 97 Z" fill="#cbbca4"/>
      <path d="M8 66 L92 66" stroke="#3a6a8a" stroke-width="6"/>
      <rect x="46" y="30" width="8" height="10" fill="#6a5a4a" stroke="${CONTORNO}" stroke-width="2.5"/>
      <rect x="38" y="72" width="24" height="25" fill="#ffb84a" stroke="${CONTORNO}" stroke-width="3.5"/>
      <rect x="44" y="78" width="12" height="19" fill="#ffe08a"/>`,
  },
  {
    nome: 'pavilhao', largura: 4.6, altura: 3.4,
    svg: `<path d="M4 97 L4 52 L28 12 L50 44 L72 12 L96 52 L96 97 Z" fill="#c8b890" stroke="${CONTORNO}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M50 44 L72 12 L96 52 L96 97 L50 97 Z" fill="#a89870"/>
      <path d="M4 52 L96 52" stroke="#8a4a6a" stroke-width="6"/>
      <path d="M28 12 L28 0 M72 12 L72 0" stroke="${CONTORNO}" stroke-width="3"/>
      <polygon points="28,0 42,4 28,8" fill="#d0a030"/><polygon points="72,0 86,4 72,8" fill="#a04a3a"/>
      <rect x="18" y="64" width="18" height="33" fill="#3a2420" stroke="${CONTORNO}" stroke-width="3"/>
      <rect x="62" y="64" width="18" height="33" fill="#ffb84a" stroke="${CONTORNO}" stroke-width="3"/>`,
  },
];

// Tons das lonas: cada cópia multiplica o desenho por um destes (perto de branco = cor original)
const TONS_DAS_TENDAS = [0xffffff, 0xf4e4e0, 0xe4ecf4, 0xfff0d8, 0xe8e0f0, 0xf0f4e4];

// O billboard no shader: a peça é um quadro de 1 x 1 com o pé em y = 0. Cada ponto vai para:
// pé da tenda (já curvado) + direita da câmera * x + para cima * y. Assim a tenda gira só em
// volta do eixo de pé (não deita quando a câmera olha de cima).
function prepararShaderDoBillboard(shader) {
  curvarShader(shader); // traz os valores da curvatura (centro, direção, força)
  shader.vertexShader = shader.vertexShader.replace(
    /vec4 posicaoNoMundoCurva = vec4\( transformed, 1\.0 \);[\s\S]*gl_Position = projectionMatrix \* mvPosition;/,
    `
      vec4 peDaTenda = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
      mat3 giroETamanho = mat3( instanceMatrix );
      float larguraDaCopia = length( giroETamanho[ 0 ] ) * sign( determinant( giroETamanho ) ); // negativo = espelhada
      float alturaDaCopia = length( giroETamanho[ 1 ] );
      float distanciaNaFrente = dot( peDaTenda.xz - centroDaCurvatura, direcaoDaCurvatura );
      peDaTenda.y -= distanciaNaFrente * distanciaNaFrente * forcaDaCurvatura;
      vec3 direitaDaCamera = normalize( vec3( viewMatrix[ 0 ][ 0 ], 0.0, viewMatrix[ 2 ][ 0 ] ) );
      vec4 posicaoNoMundoCurva = vec4( peDaTenda.xyz
        + direitaDaCamera * ( transformed.x * larguraDaCopia )
        + vec3( 0.0, transformed.y * alturaDaCopia, 0.0 ), 1.0 );
      vec4 mvPosition = viewMatrix * posicaoNoMundoCurva;
      gl_Position = projectionMatrix * mvPosition;
    `
  );
}

function criarMaterialDaTenda(desenho) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${desenho.svg}</svg>`;
  const material = new THREE.MeshBasicMaterial({
    map: criarTexturaDoSvg(svg, false, 256, 256),
    alphaTest: 0.5, // borda seca, sem transparência (não precisa ordenar)
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = prepararShaderDoBillboard;
  material.customProgramCacheKey = () => 'tendaDeFundo';
  return material;
}

// Sorteio com semente (o mesmo acampamento toda vez)
function criarSorteio(semente) {
  let estado = semente;
  return () => {
    estado = (estado * 16807) % 2147483647;
    return (estado - 1) / 2147483646;
  };
}

export function adicionarTendasDeFundo(cena) {
  const sorteio = criarSorteio(4242);
  const geometria = new THREE.PlaneGeometry(1, 1).translate(0, 0.5 - ENTERRADO, 0);
  const tendasPorDesenho = DESENHOS_DAS_TENDAS.map(() => []);
  for (let i = 0; i < QUANTIDADE_DE_TENDAS; i++) {
    // Ângulos espalhados por igual, com um pouco de sorte, e 2 "fileiras" de distância
    const angulo = ((i + sorteio() * 0.7) / QUANTIDADE_DE_TENDAS) * Math.PI * 2;
    const raio = RAIO_MINIMO + sorteio() * (RAIO_MAXIMO - RAIO_MINIMO);
    const tamanho = 0.8 + sorteio() * 0.5;
    const desenho = Math.floor(sorteio() * DESENHOS_DAS_TENDAS.length);
    tendasPorDesenho[desenho].push({
      x: Math.sin(angulo) * raio, z: -Math.cos(angulo) * raio, tamanho,
      espelho: sorteio() < 0.5 ? -1 : 1,
      tom: TONS_DAS_TENDAS[Math.floor(sorteio() * TONS_DAS_TENDAS.length)],
    });
  }
  const matriz = new THREE.Matrix4();
  const posicao = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const escala = new THREE.Vector3();
  const cor = new THREE.Color();
  DESENHOS_DAS_TENDAS.forEach((desenho, indice) => {
    const tendas = tendasPorDesenho[indice];
    if (tendas.length === 0) return;
    const malha = new THREE.InstancedMesh(geometria, criarMaterialDaTenda(desenho), tendas.length);
    tendas.forEach((tenda, copia) => {
      matriz.compose(posicao.set(tenda.x, 0, tenda.z), giro,
        escala.set(desenho.largura * tenda.tamanho * tenda.espelho, desenho.altura * tenda.tamanho, 1));
      malha.setMatrixAt(copia, matriz);
      malha.setColorAt(copia, cor.set(tenda.tom));
    });
    // O shader mexe nos pontos (curva e vira para a câmera): a conta de "está na tela?" não vale
    malha.frustumCulled = false;
    cena.add(malha);
  });
}
