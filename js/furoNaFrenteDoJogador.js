// Furo na frente do jogador: o que fica entre a câmera e o jogador (plataforma alta, teto de
// caverna) fica transparente num círculo grande em volta dele, para dar para vê-lo andando.
// Feito no shader: cada pixel desses objetos que estiver mais perto da câmera que o jogador e
// dentro do círculo fica translúcido (transparência lisa, sem pontinhos), com a borda suave.
// Os materiais com furo são desenhados depois dos opacos (o jogador já está na tela e aparece
// por trás). Só os materiais marcados com aplicarFuroNaFrenteDoJogador mudam; o chão e os
// personagens não.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

const RAIO_DO_FURO = 3.5; // metros em volta do jogador
const ALTURA_DO_MEIO_DO_CORPO = 0.9; // o centro do furo fica no peito
const FOLGA_NA_FRENTE = 1.2; // metros: o que estiver mais perto que isso do jogador não some (o chão aos pés)
const OPACIDADE_NO_MEIO_DO_FURO = 0.2; // quanto do objeto ainda aparece no meio do furo

// Valores compartilhados por todos os materiais com furo (atualizados uma vez por quadro)
const uniformes = {
  centroDoFuro: { value: new THREE.Vector2() }, // posição do jogador na tela (-1 a 1)
  profundidadeDoFuro: { value: -2 }, // só some o que estiver mais perto que isso (-2 = nada)
  raioDoFuro: { value: 0 },
  proporcaoDaTela: { value: 1 },
};

// Troca o material para curvar o mundo (curvatura.js) e ganhar o furo
export function aplicarFuroNaFrenteDoJogador(material) {
  aplicarCurvaturaDoMundo(material);
  material.transparent = true;
  const aplicarCurvatura = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderizador) => {
    aplicarCurvatura(shader, renderizador);
    Object.assign(shader.uniforms, uniformes);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec4 posicaoNoRecorte;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nposicaoNoRecorte = gl_Position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec4 posicaoNoRecorte;
uniform vec2 centroDoFuro;
uniform float profundidadeDoFuro;
uniform float raioDoFuro;
uniform float proporcaoDaTela;`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
  {
    vec2 naTela = posicaoNoRecorte.xy / posicaoNoRecorte.w;
    float profundidade = posicaoNoRecorte.z / posicaoNoRecorte.w;
    float distancia = length((naTela - centroDoFuro) * vec2(proporcaoDaTela, 1.0));
    if (profundidade < profundidadeDoFuro && distancia < raioDoFuro) {
      float forca = smoothstep(raioDoFuro, raioDoFuro * 0.55, distancia);
      gl_FragColor.a *= mix(1.0, ${OPACIDADE_NO_MEIO_DO_FURO.toFixed(2)}, forca);
    }
  }`);
  };
  material.customProgramCacheKey = () => 'curvaturaDoMundo|furo';
  return material;
}

const peito = new THREE.Vector3();
const pontoDaFolga = new THREE.Vector3();
const paraACamera = new THREE.Vector3();

// A cada quadro: onde fica o furo (posição do jogador vista pela câmera)
export function atualizarFuroNaFrenteDoJogador(camera, posicaoDoJogador) {
  peito.set(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_MEIO_DO_CORPO, posicaoDoJogador.z);
  paraACamera.subVectors(camera.position, peito);
  const distancia = paraACamera.length();
  paraACamera.multiplyScalar(1 / Math.max(distancia, 0.001));
  pontoDaFolga.copy(peito).addScaledVector(paraACamera, Math.min(FOLGA_NA_FRENTE, distancia * 0.5)).project(camera);
  uniformes.profundidadeDoFuro.value = pontoDaFolga.z;
  peito.project(camera);
  uniformes.centroDoFuro.value.set(peito.x, peito.y);
  uniformes.raioDoFuro.value = RAIO_DO_FURO / (distancia * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  uniformes.proporcaoDaTela.value = camera.aspect;
}

// Sem furo (ex.: fora da missão)
export function desligarFuroNaFrenteDoJogador() {
  uniformes.profundidadeDoFuro.value = -2;
}
