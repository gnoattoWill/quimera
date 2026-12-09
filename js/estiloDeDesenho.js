// Estilo de desenho: só MatCap (decisão do dono; sem toon, sem contorno).
// MatCap ("material capture") = a cor de cada ponto vem de uma "bolinha pintada": olhando para
// a direção em que a face aponta (vista da câmera), pega-se o ponto da bolinha com essa mesma
// direção. A bolinha é gerada aqui (64 x 64, sem imagem guardada): clara em cima à esquerda,
// escurecendo suavemente para baixo e para as bordas, com um brilho pequeno.
// Não usa as luzes da cena (é barato: uma leitura de textura por pixel). Para a caverna escurecer,
// a claridade é um valor compartilhado (definirClaridadeDoMatcap). O jogador ajusta claridade,
// contraste, brilho e tom no botão ⚙ (configuracoesDoMatcap.js).
// Feito mudando o shader do MeshToonMaterial do Three.js, para manter o que ele já tem
// (cor, cor nos vértices, desenhos com transparência, brilho próprio, neblina).
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';

const TAMANHO_DA_BOLINHA = 64; // pixels
const ESCURO_DA_BOLINHA = 0.42; // tom do lado de costas para a luz
const CLARO_DA_BOLINHA = 0.95; // tom de frente para a luz
const FORCA_DO_BRILHO = 0.14;

const MEIO_DA_BOLINHA = (ESCURO_DA_BOLINHA + CLARO_DA_BOLINHA) / 2; // o contraste estica em volta deste tom

// Valores compartilhados por todos os materiais
const uniformes = {
  texturaDoMatcap: { value: criarTexturaDoMatcap() },
  claridadeDoMatcap: { value: 1 },
  contrasteDoMatcap: { value: 1 },
  brilhoDoMatcap: { value: FORCA_DO_BRILHO },
  corDoTomDoMatcap: { value: new THREE.Color(1, 1, 1) },
};

// Claridade do lugar (caverna escurece) e a escolhida pelo jogador nas configurações (⚙)
let claridadeDoLugar = 1;
let claridadeEscolhida = 1;

// 1 = normal; menor escurece tudo (caverna)
export function definirClaridadeDoMatcap(claridade) {
  claridadeDoLugar = claridade;
  uniformes.claridadeDoMatcap.value = claridadeDoLugar * claridadeEscolhida;
}

// Ajustes do jogador (configuracoesDoMatcap.js). Todos com 1 = padrão, menos o tom (0 = neutro).
// claridade: multiplica a cor; contraste: estica claro/escuro; brilho: multiplica o brilho;
// tom: -1 (frio, azulado) a 1 (quente, alaranjado).
export function definirAjustesDoMatcap({ claridade, contraste, brilho, tom }) {
  claridadeEscolhida = claridade;
  uniformes.claridadeDoMatcap.value = claridadeDoLugar * claridadeEscolhida;
  uniformes.contrasteDoMatcap.value = contraste;
  uniformes.brilhoDoMatcap.value = FORCA_DO_BRILHO * brilho;
  uniformes.corDoTomDoMatcap.value.setRGB(1 + 0.14 * tom, 1 + 0.03 * tom, 1 - 0.14 * tom);
}

// Vermelho = tom da bolinha naquele ponto; verde = brilho
function criarTexturaDoMatcap() {
  const pixels = new Uint8Array(TAMANHO_DA_BOLINHA * TAMANHO_DA_BOLINHA * 4);
  const luz = new THREE.Vector3(-0.45, 0.6, 0.66).normalize();
  const meioCaminho = new THREE.Vector3(0, 0, 1).add(luz).normalize();
  const normal = new THREE.Vector3();
  for (let linha = 0; linha < TAMANHO_DA_BOLINHA; linha++) {
    for (let coluna = 0; coluna < TAMANHO_DA_BOLINHA; coluna++) {
      const x = ((coluna + 0.5) / TAMANHO_DA_BOLINHA) * 2 - 1;
      const y = ((linha + 0.5) / TAMANHO_DA_BOLINHA) * 2 - 1; // linha 0 = embaixo
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      normal.set(x, y, z).normalize();
      const luzQueBate = THREE.MathUtils.smoothstep(normal.dot(luz) * 0.5 + 0.5, 0, 1);
      const tom = ESCURO_DA_BOLINHA + (CLARO_DA_BOLINHA - ESCURO_DA_BOLINHA) * luzQueBate;
      const brilho = Math.max(0, normal.dot(meioCaminho)) ** 30;
      const indice = (linha * TAMANHO_DA_BOLINHA + coluna) * 4;
      pixels[indice] = Math.round(tom * 255);
      pixels[indice + 1] = Math.round(brilho * 255);
      pixels[indice + 3] = 255;
    }
  }
  const textura = new THREE.DataTexture(pixels, TAMANHO_DA_BOLINHA, TAMANHO_DA_BOLINHA, THREE.RGBAFormat);
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

const CODIGO_DAS_DECLARACOES = `
#include <common>
uniform sampler2D texturaDoMatcap;
uniform float claridadeDoMatcap;
uniform float contrasteDoMatcap;
uniform float brilhoDoMatcap;
uniform vec3 corDoTomDoMatcap;
`;

// Troca a luz calculada pela cor da bolinha (antes da neblina)
const CODIGO_DO_MATCAP = `
vec3 direcaoParaACamera = normalize( vViewPosition );
vec3 eixoX = normalize( vec3( direcaoParaACamera.z, 0.0, - direcaoParaACamera.x ) );
vec3 eixoY = cross( direcaoParaACamera, eixoX );
vec2 pontoDaBolinha = vec2( dot( eixoX, normal ), dot( eixoY, normal ) ) * 0.495 + 0.5;
vec4 corDaBolinha = texture2D( texturaDoMatcap, pontoDaBolinha );
float tomDaBolinha = max( 0.0, ${MEIO_DA_BOLINHA.toFixed(3)} + ( corDaBolinha.r - ${MEIO_DA_BOLINHA.toFixed(3)} ) * contrasteDoMatcap );
outgoingLight = ( diffuseColor.rgb * tomDaBolinha + vec3( corDaBolinha.g * brilhoDoMatcap ) ) * corDoTomDoMatcap * claridadeDoMatcap
  + totalEmissiveRadiance;
#include <opaque_fragment>
`;

// Aplica o MatCap num MeshToonMaterial. Chame uma vez ao criar o material.
// usarCurvatura: também curva o mundo (curvatura.js).
export function aplicarEstiloDeDesenho(material, usarCurvatura = false) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformes);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', CODIGO_DAS_DECLARACOES)
      .replace('#include <opaque_fragment>', CODIGO_DO_MATCAP);
    if (usarCurvatura) curvarShader(shader);
  };
  // Todos os materiais reaproveitam o mesmo programa compilado
  material.customProgramCacheKey = () => 'matcap|' + usarCurvatura;
  return material;
}
