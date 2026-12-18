// Mar em volta da ilha da arena (versão 1.0.4, decisão do dono; GDD 8.2). Só cenário: a beira da
// ilha continua segurando todo mundo (ninguém cai nem nada).
// Um anel achatado em volta da ilha, com um shader pequeno em faixas de desenho (toon):
// espuma branca batendo na praia, água rasa turquesa e o mar fundo azul, com linhas de espuma
// que andam devagar. O anel tem muitas voltas para a curvatura do mundo (curvatura.js) dobrá-lo
// junto com o chão.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';

// ===== Valores para ajustar testando =====
const ALTURA_DA_AGUA = -0.7; // metros (o chão da ilha fica no 0)
const RAIO_DE_DENTRO = 11.5; // metros: começa embaixo da beira (o penhasco esconde a costura)
const RAIO_DE_FORA = 90;
const VOLTAS_DO_ANEL = 40; // divisões do raio (para a curvatura dobrar a água)
const PEDACOS_DA_VOLTA = 72;
const RAIO_DA_PRAIA = 14.2; // metros: onde a espuma bate (a ilha tem 14 m)
const COR_DA_ESPUMA = new THREE.Color(0xf4fbff);
const COR_DO_RASO = new THREE.Color(0x3fd0c9);
const COR_DO_FUNDO = new THREE.Color(0x1b6fae);
const COR_DO_MAR_LONGE = new THREE.Color(0x174f8c);
const CLARIDADE_DE_NOITE = 0.35; // a água não recebe luz: escurece por conta própria
// ========================================

// Cria a água e devolve { malha, atualizar(segundos, noite) } (noite: 0 = dia, 1 = noite)
export function criarAguaDaIlha() {
  const geometria = new THREE.RingGeometry(RAIO_DE_DENTRO, RAIO_DE_FORA, PEDACOS_DA_VOLTA, VOLTAS_DO_ANEL);
  geometria.rotateX(-Math.PI / 2); // deitada no chão
  const uniformeDoTempo = { value: 0 };
  const uniformeDaClaridade = { value: 1 };
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  material.onBeforeCompile = (shader) => {
    curvarShader(shader);
    shader.uniforms.tempoDaAgua = uniformeDoTempo;
    shader.uniforms.claridadeDaAgua = uniformeDaClaridade;
    shader.uniforms.corDaEspuma = { value: COR_DA_ESPUMA };
    shader.uniforms.corDoRaso = { value: COR_DO_RASO };
    shader.uniforms.corDoFundo = { value: COR_DO_FUNDO };
    shader.uniforms.corDoMarLonge = { value: COR_DO_MAR_LONGE };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 pontoDaAgua;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\npontoDaAgua = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 pontoDaAgua;
        uniform float tempoDaAgua;
        uniform float claridadeDaAgua;
        uniform vec3 corDaEspuma;
        uniform vec3 corDoRaso;
        uniform vec3 corDoFundo;
        uniform vec3 corDoMarLonge;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float distanciaDaIlha = length( pontoDaAgua );
        float angulo = atan( pontoDaAgua.y, pontoDaAgua.x );
        // A espuma da praia vai e volta (e ondula um pouco em volta da ilha)
        float bordaDaEspuma = ${RAIO_DA_PRAIA.toFixed(2)} + 0.45 + 0.3 * sin( tempoDaAgua * 1.6 ) + 0.15 * sin( angulo * 7.0 + tempoDaAgua );
        vec3 cor = corDoMarLonge;
        if ( distanciaDaIlha < 34.0 ) cor = corDoFundo;
        if ( distanciaDaIlha < 18.0 + 0.4 * sin( angulo * 5.0 ) ) cor = corDoRaso;
        // Linhas de espuma que saem da ilha devagar
        float onda = fract( ( distanciaDaIlha - tempoDaAgua * 0.8 ) / 3.2 + 0.08 * sin( angulo * 9.0 ) );
        if ( distanciaDaIlha < 26.0 && onda < 0.07 ) cor = mix( cor, corDaEspuma, 0.75 );
        if ( distanciaDaIlha < bordaDaEspuma ) cor = corDaEspuma;
        diffuseColor.rgb = cor * claridadeDaAgua;`
      );
  };
  material.customProgramCacheKey = () => 'aguaDaIlha';
  const malha = new THREE.Mesh(geometria, material);
  malha.position.y = ALTURA_DA_AGUA;
  malha.name = 'aguaDaIlha';
  malha.frustumCulled = false; // a curvatura mexe nos vértices: a caixa original não vale
  return {
    malha,
    atualizar(segundos, noite) {
      uniformeDoTempo.value = (uniformeDoTempo.value + segundos) % 1000;
      uniformeDaClaridade.value = 1 + (CLARIDADE_DE_NOITE - 1) * noite;
    },
  };
}
