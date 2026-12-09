// Estilo de desenho dos materiais toon (personagens, NPCs, monstros, objetos e blocos do mapa).
// Muda o shader (programa da placa de vídeo) do MeshToonMaterial do Three.js para ter:
// - sombreado de 2 ou 3 tons, com troca seca entre eles;
// - sombra colorida: o lado escuro puxa para roxo-azulado em vez de só escurecer;
// - luz de borda: uma faixa clara nas beiradas do modelo (de lado para a câmera);
// - MatCap: a cor vem de uma "bolinha pintada" (gerada aqui, sem imagem), sem a luz da cena.
// Cada efeito é um interruptor (uniform) compartilhado por todos os materiais: ligar ou
// desligar no painel do desenvolvedor muda tudo na hora, sem recompilar nada.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { configuracoesVisuais, aoMudarConfiguracaoVisual } from './configuracoesVisuais.js';

const COR_DA_SOMBRA = new THREE.Color(0.74, 0.68, 1.1); // multiplicada no lado escuro (roxo-azulado)
const COR_DA_LUZ_DE_BORDA = new THREE.Color(1.0, 0.9, 0.7); // branco-amarelado
const FORCA_DA_LUZ_DE_BORDA = 0.22; // fraca, de propósito
const TAMANHO_DA_BOLINHA = 64; // pixels da textura do MatCap

const valorDe = (ligado) => (ligado ? 1 : 0);

// Interruptores compartilhados (o mesmo objeto em todos os materiais)
const uniformes = {
  usarTresTons: { value: valorDe(configuracoesVisuais.tresTons) },
  usarSombraColorida: { value: valorDe(configuracoesVisuais.sombraColorida) },
  usarLuzDeBorda: { value: valorDe(configuracoesVisuais.luzDeBorda) },
  usarMatcap: { value: valorDe(configuracoesVisuais.matcap) },
  corDaSombra: { value: COR_DA_SOMBRA },
  corDaLuzDeBorda: { value: COR_DA_LUZ_DE_BORDA.clone().multiplyScalar(FORCA_DA_LUZ_DE_BORDA) },
  texturaDoMatcap: { value: criarTexturaDoMatcap() },
};

const UNIFORME_DE_CADA_CONFIGURACAO = {
  tresTons: 'usarTresTons', sombraColorida: 'usarSombraColorida', luzDeBorda: 'usarLuzDeBorda', matcap: 'usarMatcap',
};
aoMudarConfiguracaoVisual((nome, valor) => {
  const nomeDoUniforme = UNIFORME_DE_CADA_CONFIGURACAO[nome];
  if (nomeDoUniforme) uniformes[nomeDoUniforme].value = valorDe(valor);
});

// Bolinha do MatCap: cada pixel é a cor de um ponto de uma esfera vista de frente.
// Vermelho = quanto a luz (vinda de cima, à esquerda) bate ali, no mesmo formato que o toon usa
// (0 = de costas, 1 = de frente para a luz); verde = um brilho pequeno e suave.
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
      const luzQueBate = normal.dot(luz) * 0.5 + 0.5;
      const brilho = Math.max(0, normal.dot(meioCaminho)) ** 40;
      const indice = (linha * TAMANHO_DA_BOLINHA + coluna) * 4;
      pixels[indice] = Math.round(luzQueBate * 255);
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

// Troca a função de tons do toon: 2 ou 3 tons, e guarda o tom mais claro que a luz deu
// (nivelDoToon), usado depois pela sombra colorida.
const CODIGO_DOS_TONS = `
#ifdef USE_GRADIENTMAP
  uniform sampler2D gradientMap;
#endif
uniform float usarTresTons;
uniform float usarSombraColorida;
uniform float usarLuzDeBorda;
uniform float usarMatcap;
uniform float temLuzDeBorda;
uniform vec3 corDaSombra;
uniform vec3 corDaLuzDeBorda;
uniform sampler2D texturaDoMatcap;
float nivelDoToon = -1.0; // -1: nenhuma luz calculou ainda
float calcularNivelDoToon( float luzQueBate ) {
  if ( usarTresTons > 0.5 ) return luzQueBate < 0.42 ? 0.4 : ( luzQueBate < 0.62 ? 0.7 : 1.0 );
  return luzQueBate < 0.5 ? 0.43 : 1.0;
}
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float nivel = calcularNivelDoToon( dot( normal, lightDirection ) * 0.5 + 0.5 );
  nivelDoToon = max( nivelDoToon, nivel );
  return vec3( nivel );
}
`;

// Roda depois da luz calculada e antes da neblina
const CODIGO_DOS_EFEITOS = `
vec3 direcaoParaACamera = normalize( vViewPosition );
if ( usarMatcap > 0.5 ) {
  // Ponto da bolinha para esta normal (vista da câmera)
  vec3 eixoX = normalize( vec3( direcaoParaACamera.z, 0.0, - direcaoParaACamera.x ) );
  vec3 eixoY = cross( direcaoParaACamera, eixoX );
  vec2 pontoDaBolinha = vec2( dot( eixoX, normal ), dot( eixoY, normal ) ) * 0.495 + 0.5;
  vec4 corDaBolinha = texture2D( texturaDoMatcap, pontoDaBolinha );
  nivelDoToon = calcularNivelDoToon( corDaBolinha.r );
  outgoingLight = diffuseColor.rgb * nivelDoToon + vec3( corDaBolinha.g * 0.25 ) + totalEmissiveRadiance;
}
if ( usarSombraColorida > 0.5 && nivelDoToon >= 0.0 ) {
  float quantoNaSombra = clamp( ( 1.0 - nivelDoToon ) / 0.6, 0.0, 1.0 );
  outgoingLight *= mix( vec3( 1.0 ), corDaSombra, quantoNaSombra );
}
if ( usarLuzDeBorda > 0.5 && temLuzDeBorda > 0.5 ) {
  float quantoDeLado = 1.0 - max( dot( normal, direcaoParaACamera ), 0.0 );
  outgoingLight += corDaLuzDeBorda * smoothstep( 0.55, 0.7, quantoDeLado );
}
#include <opaque_fragment>
`;

// Aplica o estilo num MeshToonMaterial. Chame uma vez ao criar o material.
// usarCurvatura: também curva o mundo (curvatura.js).
// temLuzDeBorda: false nos blocos do mapa (o chão visto de longe ficaria todo claro).
export function aplicarEstiloDeDesenho(material, { usarCurvatura = false, temLuzDeBorda = true } = {}) {
  const uniformeDaLuzDeBordaDoMaterial = { value: valorDe(temLuzDeBorda) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformes);
    shader.uniforms.temLuzDeBorda = uniformeDaLuzDeBordaDoMaterial;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <gradientmap_pars_fragment>', CODIGO_DOS_TONS)
      .replace('#include <opaque_fragment>', CODIGO_DOS_EFEITOS);
    if (usarCurvatura) curvarShader(shader);
  };
  // Todos os materiais com o mesmo estilo reaproveitam o mesmo programa compilado
  material.customProgramCacheKey = () => 'estiloDeDesenho|' + usarCurvatura;
  return material;
}
