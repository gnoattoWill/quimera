// Efeito "rolling log": o chão parece um tronco rolando, curvando para baixo
// conforme se afasta do jogador. Feito no shader (programa que roda na placa de vídeo),
// então não custa nada a mais por objeto.
import * as THREE from 'three';

// Quanto maior, mais o mundo "cai" no horizonte
const FORCA_DA_CURVATURA = 0.02;

// Valores compartilhados por todos os materiais curvados.
// Atualizar aqui atualiza todos de uma vez.
const uniformeDoCentroZ = { value: 0 };
const uniformeDaForca = { value: FORCA_DA_CURVATURA };

// Diz em que linha (z) do mundo fica o "topo do tronco" (normalmente, onde está o jogador)
export function definirCentroDaCurvatura(posicaoZ) {
  uniformeDoCentroZ.value = posicaoZ;
}

// Troca o cálculo de posição do material para curvar o mundo.
// Chame uma vez ao criar cada material.
export function aplicarCurvaturaDoMundo(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.centroDaCurvaturaZ = uniformeDoCentroZ;
    shader.uniforms.forcaDaCurvatura = uniformeDaForca;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float centroDaCurvaturaZ;\nuniform float forcaDaCurvatura;'
      )
      .replace(
        '#include <project_vertex>',
        `
        vec4 posicaoNoMundoCurva = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          posicaoNoMundoCurva = instanceMatrix * posicaoNoMundoCurva;
        #endif
        posicaoNoMundoCurva = modelMatrix * posicaoNoMundoCurva;
        float distanciaEmZ = posicaoNoMundoCurva.z - centroDaCurvaturaZ;
        posicaoNoMundoCurva.y -= distanciaEmZ * distanciaEmZ * forcaDaCurvatura;
        vec4 mvPosition = viewMatrix * posicaoNoMundoCurva;
        gl_Position = projectionMatrix * mvPosition;
        `
      );
  };
  // Todos os materiais curvados reaproveitam o mesmo programa compilado
  material.customProgramCacheKey = () => 'curvaturaDoMundo';
  return material;
}

// Atalho: cria um material Lambert já curvado e com sombreado chapado
export function criarMaterialCurvado(opcoes) {
  return aplicarCurvaturaDoMundo(new THREE.MeshLambertMaterial({ flatShading: true, ...opcoes }));
}
