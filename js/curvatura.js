// Efeito "rolling log": o chão parece um tronco rolando, curvando para baixo
// conforme se afasta do jogador, na direção para onde a câmera olha (o "tronco" fica
// deitado de lado na tela, qualquer que seja a direção da câmera). Feito no shader (programa que roda na placa de vídeo),
// então não custa nada a mais por objeto.
import * as THREE from 'three';

// Quanto maior, mais o mundo "cai" no horizonte
const FORCA_DA_CURVATURA = 0.02;

// Valores compartilhados por todos os materiais curvados.
// Atualizar aqui atualiza todos de uma vez.
const uniformeDoCentro = { value: new THREE.Vector2(0, 0) }; // (x, z) do topo do tronco
const uniformeDaDirecao = { value: new THREE.Vector2(0, -1) }; // (x, z) para onde a câmera olha
const uniformeDaForca = { value: FORCA_DA_CURVATURA };
// Curvatura redonda (HUB, versão 0.19.17): em vez do tronco que rola para onde a câmera olha,
// o chão desce igual em TODAS as direções a partir de um círculo plano em volta do centro
// (a fogueira). Assim, girando a câmera entre os lugares, o horizonte não se mexe nem entorta.
// raioSemCurva < 0: desligada (usa o rolling log).
const uniformeDoRaioSemCurva = { value: -1 };

// Diz onde fica o "topo do tronco" (normalmente, onde está o jogador) e para que lado
// (no chão) a câmera olha. direcaoX/direcaoZ não precisam ter tamanho 1.
export function definirCentroDaCurvatura(centroX, centroZ, direcaoX = 0, direcaoZ = -1) {
  uniformeDoCentro.value.set(centroX, centroZ);
  const comprimento = Math.hypot(direcaoX, direcaoZ);
  if (comprimento > 0.0001) uniformeDaDirecao.value.set(direcaoX / comprimento, direcaoZ / comprimento);
}

// Liga a curvatura redonda em volta de (centroX, centroZ), plana até raioSemCurva metros,
// ou desliga (ligada = false) e volta ao rolling log. Chamado ao trocar de tela (principal.js).
export function usarCurvaturaRedonda(ligada, centroX = 0, centroZ = 0, raioSemCurva = 0) {
  uniformeDoRaioSemCurva.value = ligada ? raioSemCurva : -1;
  if (ligada) uniformeDoCentroRedondo.value.set(centroX, centroZ);
}
const uniformeDoCentroRedondo = { value: new THREE.Vector2(0, 0) };

// Quanto o mundo desce em (x, z) por causa da curvatura (a mesma conta do shader). Para o que
// não passa pelo shader curvado, como os sprites (efeitosDeParticulas.js).
export function medirQuedaDaCurvatura(x, z) {
  if (uniformeDoRaioSemCurva.value >= 0) {
    const foraDoCirculo = Math.max(0, Math.hypot(x - uniformeDoCentroRedondo.value.x, z - uniformeDoCentroRedondo.value.y) - uniformeDoRaioSemCurva.value);
    return foraDoCirculo * foraDoCirculo * uniformeDaForca.value;
  }
  const distanciaNaFrente = (x - uniformeDoCentro.value.x) * uniformeDaDirecao.value.x + (z - uniformeDoCentro.value.y) * uniformeDaDirecao.value.y;
  return distanciaNaFrente * distanciaNaFrente * uniformeDaForca.value;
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
  shader.uniforms.raioSemCurva = uniformeDoRaioSemCurva;
  shader.uniforms.centroRedondo = uniformeDoCentroRedondo;

  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
      uniform vec2 centroDaCurvatura;
      uniform vec2 direcaoDaCurvatura;
      uniform float forcaDaCurvatura;
      uniform float raioSemCurva;
      uniform vec2 centroRedondo;
      // Quanto o ponto (x, z) do mundo desce: rolling log ou, no HUB, a curva redonda
      float medirQuedaDaCurvatura( vec2 pontoNoChao ) {
        if ( raioSemCurva >= 0.0 ) {
          float foraDoCirculo = max( 0.0, length( pontoNoChao - centroRedondo ) - raioSemCurva );
          return foraDoCirculo * foraDoCirculo * forcaDaCurvatura;
        }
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
}

// Atalho: cria um material Lambert já curvado e com sombreado chapado
export function criarMaterialCurvado(opcoes) {
  return aplicarCurvaturaDoMundo(new THREE.MeshLambertMaterial({ flatShading: true, ...opcoes }));
}
