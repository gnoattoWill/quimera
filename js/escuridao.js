// Escuridão (versão 1.0.47; desde a 1.3.0, só a da tinta do polvo, cegueira.js): tudo fica escuro, menos o que
// está dentro de um círculo de luz. Não são luzes de verdade (cada uma pesaria na placa de vídeo):
// é uma conta no fim do shader dos materiais que passam por escurecerMaterial, com até 16 círculos no chão.
// - quem tem brilho próprio (olhos, dentes, tiros) nunca escurece: o perigo sempre aparece;
// - material sem luz (contorno, marcas de aviso no chão) também não passa por aqui.
// A cada quadro: pedirLuz(...) de quem quiser iluminar e, no cenário, atualizarEscuridao(...).
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const MAXIMO_DE_LUZES = 16;
const RAIO_DA_LUZ_DO_JOGADOR = 3.4; // metros (4,7 até a versão 1.0.82; pedido do dono: mais escuro)
const TOM_DO_ESCURO = [0.012, 0.018, 0.05]; // o que sobra das cores no escuro (quase nada; era 0,07 / 0,1 / 0,22)
const RITMO_DA_ESCURIDAO = 2.2; // quanto o céu escurece ou clareia por segundo
export const FORCA_DO_APAGAO = 0.58; // quanto a luz do jogador encolhe
const RITMO_DO_APAGAO = 4; // quanto a luz do jogador encolhe ou cresce por segundo
// ========================================

const uniformeDaEscuridao = { value: 0 };
const uniformeDaQuantidade = { value: 0 };
const uniformeDasLuzes = { value: Array.from({ length: MAXIMO_DE_LUZES }, () => new THREE.Vector4(0, 0, 1, 0)) }; // x, z, raio, força

let quantidadePedida = 0;
let apagaoPedido = 0;
let apagao = 0;
let escuridaoPedida = 0;
let escuridao = 0;

// Um círculo claro no chão, só neste quadro. forca: 0 a 1
export function pedirLuz(x, z, raio, forca = 1) {
  if (quantidadePedida >= MAXIMO_DE_LUZES - 1 || raio <= 0.01) return; // o último lugar é o do jogador
  uniformeDasLuzes.value[quantidadePedida].set(x, z, raio, forca);
  quantidadePedida += 1;
}
// Encolhe a luz em volta do jogador, só neste quadro (cegueira.js). quanto: 0 a 1
export function pedirApagao(quanto) {
  apagaoPedido = Math.max(apagaoPedido, quanto);
}
// Escurece a ilha inteira, só neste quadro (cegueira.js). quanto: 0 a 1
export function pedirEscuridao(quanto) {
  escuridaoPedida = Math.max(escuridaoPedida, quanto);
}
// Uma vez por quadro. pedirLuzes(): chamada só no escuro, para quem quiser iluminar. Devolve quanto está escuro (0 a 1), que muda aos poucos
export function atualizarEscuridao(posicaoDoJogador, segundos, pedirLuzes) {
  escuridao += (escuridaoPedida - escuridao) * (1 - Math.exp(-RITMO_DA_ESCURIDAO * segundos));
  if (escuridaoPedida === 0 && escuridao < 0.01) escuridao = 0;
  escuridaoPedida = 0;
  uniformeDaEscuridao.value = escuridao;
  apagao += (apagaoPedido - apagao) * (1 - Math.exp(-RITMO_DO_APAGAO * segundos));
  if (escuridao > 0) {
    pedirLuzes();
    uniformeDasLuzes.value[quantidadePedida].set(posicaoDoJogador.x, posicaoDoJogador.z, RAIO_DA_LUZ_DO_JOGADOR * (1 - apagao), 1);
    uniformeDaQuantidade.value = quantidadePedida + 1;
  }
  quantidadePedida = 0;
  apagaoPedido = 0;
  return escuridao;
}

// Prepara um material (com luz e sombra: toon ou padrão) para escurecer. Chame uma vez, ao criar
export function escurecerMaterial(material) {
  material.onBeforeCompile = escurecerShader;
  // Todos reaproveitam o mesmo programa compilado
  material.customProgramCacheKey = () => 'escuridao';
  return material;
}

// A mudança no shader, separada para poder juntar com outras
export function escurecerShader(shader) {
  shader.uniforms.escuridao = uniformeDaEscuridao;
  shader.uniforms.quantidadeDeLuzes = uniformeDaQuantidade;
  shader.uniforms.luzesNoEscuro = uniformeDasLuzes;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 pontoNoEscuro;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 pontoNoMundo = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        pontoNoMundo = instanceMatrix * pontoNoMundo;
      #endif
      pontoNoEscuro = ( modelMatrix * pontoNoMundo ).xz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec2 pontoNoEscuro;
      uniform float escuridao;
      uniform int quantidadeDeLuzes;
      uniform vec4 luzesNoEscuro[ ${MAXIMO_DE_LUZES} ];`)
    .replace('#include <opaque_fragment>', `
      if ( escuridao > 0.001 ) {
        float claridade = step( 0.02, totalEmissiveRadiance.r + totalEmissiveRadiance.g + totalEmissiveRadiance.b );
        #ifdef SEM_LUZ_PROPRIA
          claridade = 0.0; // a pele pintada dos chefes ilustrados clareia a si mesma um pouco, mas não é lâmpada
        #endif
        for ( int i = 0; i < ${MAXIMO_DE_LUZES}; i++ ) {
          if ( i >= quantidadeDeLuzes ) break;
          vec4 luz = luzesNoEscuro[ i ];
          float distancia = distance( pontoNoEscuro, luz.xy ) / luz.z;
          // Dois degraus, como a sombra de 2 tons: claro no meio e meia-luz na borda
          claridade = max( claridade, luz.w * ( smoothstep( 1.0, 0.95, distancia ) * 0.45 + smoothstep( 0.8, 0.75, distancia ) * 0.55 ) );
        }
        outgoingLight *= mix( vec3( 1.0 ), mix( vec3( ${TOM_DO_ESCURO.map((tom) => tom.toFixed(3)).join(', ')} ), vec3( 1.0 ), claridade ), escuridao );
      }
      #include <opaque_fragment>`);
}
