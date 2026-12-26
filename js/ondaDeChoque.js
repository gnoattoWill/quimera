// A onda de choque da Tamarutaca (versão 1.1.21, pedido do dono: "sem camadas, como se fosse o efeito da atmosfera
// engolfando um foguete"; escolhido entre 3 exemplos): o cone de vapor que se abre em volta de um foguete quando ele
// passa a velocidade do som. É uma superfície só, lisa e transparente, com o bico em +z; a névoa corre para trás e
// some desfiada. Cada soco da rajada é um tiro (projeteis.js, tipo ondaDeChoque), a chuva de socos cai do céu (chuvaDoChefe.js); na investida,
// uma grande envolve o corpo dela (tamarutaca.js) e é só enfeite.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 0.48; // a boca do cone fica com uns 0,6 m de raio
const LADOS = 14;
const ANEIS = 6;
const VELOCIDADE_DA_NEVOA = 2.6;
const TEMPO_ATE_REPETIR = 600; // segundos: a conta da névoa perde a precisão com números enormes
// ========================================

// lugar: 0 no bico, 1 na beira de trás
const medirRaio = (lugar) => 0.12 + 1.15 * lugar ** 0.8;
const medirFrente = (lugar) => 0.45 - 1.05 * lugar;

export function criarGeometriaDaOndaDeChoque() {
  const pontos = [];
  const lugares = []; // [volta de 0 a 1, lugar]: o shader pinta por eles
  const triangulos = [];
  for (let anel = 0; anel <= ANEIS; anel++) {
    const lugar = (anel / ANEIS) ** 1.6; // mais anéis no bico, onde a curva é forte
    for (let lado = 0; lado <= LADOS; lado++) {
      const angulo = (lado / LADOS) * Math.PI * 2;
      pontos.push(Math.cos(angulo) * medirRaio(lugar), Math.sin(angulo) * medirRaio(lugar), medirFrente(lugar));
      lugares.push(lado / LADOS, lugar);
      if (lado === LADOS || anel === ANEIS) continue;
      const canto = anel * (LADOS + 1) + lado;
      triangulos.push(canto, canto + 1, canto + LADOS + 1, canto + 1, canto + LADOS + 2, canto + LADOS + 1);
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
  geometria.setAttribute('uv', new THREE.Float32BufferAttribute(lugares, 2));
  geometria.setIndex(triangulos);
  geometria.computeVertexNormals();
  return geometria.scale(TAMANHO, TAMANHO, TAMANHO);
}

const tempoDaNevoa = { value: 0 };
export function passarTempoDaOndaDeChoque(segundos) {
  tempoDaNevoa.value = (tempoDaNevoa.value + segundos) % TEMPO_ATE_REPETIR;
}

const NO_VERTICE = `
  mat4 matrizDaOnda = modelMatrix;
  #ifdef USE_INSTANCING
    matrizDaOnda = modelMatrix * instanceMatrix;
  #endif
  paraForaDaOnda = mat3(matrizDaOnda) * normal;
  pontoDaOnda = (matrizDaOnda * vec4(position, 1.0)).xyz;
  lugarNaOnda = uv;
  sorteDaOnda = matrizDaOnda[3].x * 0.31 + matrizDaOnda[3].z * 0.17;`; // cada uma com a névoa dela
const VARIAVEIS = `
  varying vec3 paraForaDaOnda;
  varying vec3 pontoDaOnda;
  varying vec2 lugarNaOnda;
  varying float sorteDaOnda;`;
// Ruído: manchas macias que não se repetem
const RUIDO = `
  uniform float tempoDaNevoa;
  float sortearCanto(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.5); }
  float medirNevoa(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(sortearCanto(i), sortearCanto(i + vec3(1, 0, 0)), f.x), mix(sortearCanto(i + vec3(0, 1, 0)), sortearCanto(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(sortearCanto(i + vec3(0, 0, 1)), sortearCanto(i + vec3(1, 0, 1)), f.x), mix(sortearCanto(i + vec3(0, 1, 1)), sortearCanto(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }`;
const NA_COR = `
  float volta = lugarNaOnda.x * 6.2832;
  float lugar = lugarNaOnda.y;
  vec3 emVolta = vec3(cos(volta), sin(volta), 0.0);
  float corre = sorteDaOnda - tempoDaNevoa * ${VELOCIDADE_DA_NEVOA.toFixed(1)};
  float nevoa = medirNevoa(vec3(emVolta.xy * 2.4, lugar * 1.6 + corre)) * 0.6 + medirNevoa(vec3(emVolta.xy * 5.5, lugar * 4.0 + corre * 1.7)) * 0.4;
  float beira = 1.0 - abs(dot(normalize(paraForaDaOnda), normalize(cameraPosition - pontoDaOnda)));
  // Branca em cima e azulada embaixo e na borda, para aparecer também na areia clara
  outgoingLight = mix(vec3(0.42, 0.62, 0.8), vec3(1.0), smoothstep(0.2, 0.7, nevoa + emVolta.y * 0.22));
  outgoingLight = mix(outgoingLight, vec3(0.35, 0.58, 0.8), smoothstep(0.7, 0.95, beira) * 0.45);
  float some = 1.0 - smoothstep(0.62, 1.0, lugar + (nevoa - 0.5) * 0.55);
  diffuseColor.a = clamp(max(smoothstep(0.0, 0.3, lugar) * some * (0.6 + nevoa * 0.6), beira * beira * 0.7 * (1.0 - smoothstep(0.5, 0.95, lugar))), 0.0, 1.0);
  #include <opaque_fragment>`;

let materialDaOnda = null;
export function obterMaterialDaOndaDeChoque() {
  if (materialDaOnda) return materialDaOnda;
  materialDaOnda = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  materialDaOnda.onBeforeCompile = (shader) => {
    shader.uniforms.tempoDaNevoa = tempoDaNevoa;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>' + VARIAVEIS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + NO_VERTICE);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>' + VARIAVEIS + RUIDO)
      .replace('#include <opaque_fragment>', NA_COR);
    curvarShader(shader);
  };
  materialDaOnda.customProgramCacheKey = () => 'ondaDeChoque';
  return materialDaOnda;
}
