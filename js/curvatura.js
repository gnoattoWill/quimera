// Efeito "rolling log": o chão parece um tronco rolando, curvando para baixo
// conforme se afasta do jogador, na direção para onde a câmera olha (o "tronco" fica
// deitado de lado na tela, qualquer que seja a direção da câmera). Feito no shader (programa que roda na placa de vídeo),
// então não custa nada a mais por objeto.
import * as THREE from 'three';
import { escurecerShader } from './escuridao.js';

// Quanto maior, mais o mundo "cai" no horizonte
const FORCA_DA_CURVATURA = 0.02;

// Valores compartilhados por todos os materiais curvados.
// Atualizar aqui atualiza todos de uma vez.
const uniformeDoCentro = { value: new THREE.Vector2(0, 0) }; // (x, z) do topo do tronco
const uniformeDaDirecao = { value: new THREE.Vector2(0, -1) }; // (x, z) para onde a câmera olha
const uniformeDaForca = { value: FORCA_DA_CURVATURA };

// Diz onde fica o "topo do tronco" (normalmente, onde está o jogador) e para que lado
// (no chão) a câmera olha. direcaoX/direcaoZ não precisam ter tamanho 1.
export function definirCentroDaCurvatura(centroX, centroZ, direcaoX = 0, direcaoZ = -1) {
  uniformeDoCentro.value.set(centroX, centroZ);
  const comprimento = Math.hypot(direcaoX, direcaoZ);
  if (comprimento > 0.0001) uniformeDaDirecao.value.set(direcaoX / comprimento, direcaoZ / comprimento);
}


// Quanto o mundo desce em (x, z) por causa da curvatura (a mesma conta do shader). Para o que
// não passa pelo shader curvado, como os sprites (efeitosDeParticulas.js).
export function medirQuedaDaCurvatura(x, z) {
  const distanciaNaFrente = (x - uniformeDoCentro.value.x) * uniformeDaDirecao.value.x + (z - uniformeDoCentro.value.y) * uniformeDaDirecao.value.y;
  return distanciaNaFrente * distanciaNaFrente * uniformeDaForca.value;
}

// Para onde fica o horizonte: quanto se desce por metro à frente, da câmera até onde o mar curvado some
// (a reta que só encosta na curva). O sol se pondo usa isto (porDoSol.js)
const NIVEL_DO_MAR = -0.45;
export function medirInclinacaoDoHorizonte(posicaoDaCamera) {
  const forca = uniformeDaForca.value;
  const altura = Math.max(0.1, posicaoDaCamera.y - NIVEL_DO_MAR);
  const ateOCentro = (uniformeDoCentro.value.x - posicaoDaCamera.x) * uniformeDaDirecao.value.x + (uniformeDoCentro.value.y - posicaoDaCamera.z) * uniformeDaDirecao.value.y;
  return -2 * forca * (Math.sqrt(ateOCentro * ateOCentro + altura / forca) - ateOCentro);
}

// Troca o cálculo de posição do material para curvar o mundo.
// Chame uma vez ao criar cada material.
export function aplicarCurvaturaDoMundo(material) {
  material.onBeforeCompile = curvarShader;
  // Todos os materiais curvados reaproveitam o mesmo programa compilado
  material.customProgramCacheKey = () => 'curvaturaDoMundo';
  return material;
}

// A mudança no shader, separada para poder juntar com outras (ex.: contornoEscondido.js)
export function curvarShader(shader) {
  shader.uniforms.centroDaCurvatura = uniformeDoCentro;
  shader.uniforms.direcaoDaCurvatura = uniformeDaDirecao;
  shader.uniforms.forcaDaCurvatura = uniformeDaForca;

  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
      uniform vec2 centroDaCurvatura;
      uniform vec2 direcaoDaCurvatura;
      uniform float forcaDaCurvatura;
      // Quanto o ponto (x, z) do mundo desce (rolling log). A curva redonda do HUB saiu com
      // ele na versão 1.0.3.
      float medirQuedaDaCurvatura( vec2 pontoNoChao ) {
        float distanciaNaFrente = dot( pontoNoChao - centroDaCurvatura, direcaoDaCurvatura );
        return distanciaNaFrente * distanciaNaFrente * forcaDaCurvatura;
      }`
    )
    .replace(
      '#include <project_vertex>',
      `
      vec4 posicaoNoMundoCurva = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        posicaoNoMundoCurva = instanceMatrix * posicaoNoMundoCurva;
      #endif
      posicaoNoMundoCurva = modelMatrix * posicaoNoMundoCurva;
      posicaoNoMundoCurva.y -= medirQuedaDaCurvatura( posicaoNoMundoCurva.xz );
      vec4 mvPosition = viewMatrix * posicaoNoMundoCurva;
      gl_Position = projectionMatrix * mvPosition;
      `
    );
  escurecerShader(shader); // o Abismo (versão 1.0.47)
}

// Atalho: cria um material Lambert já curvado e com sombreado chapado
export function criarMaterialCurvado(opcoes) {
  return aplicarCurvaturaDoMundo(new THREE.MeshLambertMaterial({ flatShading: true, ...opcoes }));
}

// Metros acima do chão da sombra redonda dos macaquinhos (versão 1.1.1): por cima da grama (0,03) e dos riscos da poça
// (0,062); a 0,02 ela ficava enterrada na grama
export const ALTURA_DA_SOMBRA = 0.07;

// Mancha lisa no chão (sombra dos projéteis, veneno, avisos): sem luz, meio transparente e curvada
export function criarMaterialDeMancha(cor, opacidade = 0.45) {
  return aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
    color: cor, transparent: true, opacity: opacidade, depthWrite: false, side: THREE.DoubleSide,
  }));
}
