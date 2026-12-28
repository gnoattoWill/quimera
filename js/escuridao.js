// Escuridão do Abismo (versão 1.0.47, etapa R12; ROGUELITE.md 4.7): tudo fica escuro, menos o que
// está dentro de um círculo de luz. Não são luzes de verdade (cada uma pesaria na placa de vídeo):
// é uma conta no fim do shader de todo material curvado (curvatura.js), com até 16 círculos no chão.
// - quem tem brilho próprio (olhos, dentes, tiros, lava) nunca escurece: o perigo sempre aparece;
// - material sem luz (contorno, marcas de aviso no chão) também não passa por aqui.
// A cada quadro: pedirLuz(...) de quem quiser iluminar e, no cenário, atualizarEscuridao(...).
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const MAXIMO_DE_LUZES = 16;
const RAIO_DA_LUZ_DO_JOGADOR = 3.4; // metros (4,7 até a versão 1.0.82; pedido do dono: mais escuro)
const TOM_DO_ESCURO = [0.012, 0.018, 0.05]; // o que sobra das cores no escuro (quase nada; era 0,07 / 0,1 / 0,22)
const RITMO_DA_ESCURIDAO_DO_CHEFE = 2.2; // quanto o céu escurece ou clareia por segundo
export const FORCA_DO_APAGAO = 0.58; // quanto a luz do jogador encolhe (Tamboril e tinta do polvo)
const RITMO_DO_APAGAO = 4; // quanto a luz do jogador encolhe ou cresce por segundo
// ========================================

const uniformeDaEscuridao = { value: 0 };
const uniformeDaQuantidade = { value: 0 };
const uniformeDasLuzes = { value: Array.from({ length: MAXIMO_DE_LUZES }, () => new THREE.Vector4(0, 0, 1, 0)) }; // x, z, raio, força

let quantidadePedida = 0;
let apagaoPedido = 0;
let apagao = 0;
let escuridaoPedida = 0;
let escuridaoDoChefe = 0;

// Um círculo claro no chão, só neste quadro. forca: 0 a 1
export function pedirLuz(x, z, raio, forca = 1) {
  if (quantidadePedida >= MAXIMO_DE_LUZES - 1 || raio <= 0.01) return; // o último lugar é o do jogador
  uniformeDasLuzes.value[quantidadePedida].set(x, z, raio, forca);
  quantidadePedida += 1;
}
// Encolhe a luz em volta do jogador, só neste quadro (o Apagão do Tamboril e a tinta do polvo, cegueira.js). quanto: 0 a 1
export function pedirApagao(quanto) {
  apagaoPedido = Math.max(apagaoPedido, quanto);
}
// Escurece a ilha inteira, só neste quadro (a tinta do Kraken, versão 1.0.58). quanto: 0 a 1
export function pedirEscuridao(quanto) {
  escuridaoPedida = Math.max(escuridaoPedida, quanto);
}
// Quanto o chefe já escureceu (aos poucos). Uma vez por quadro
export function atualizarEscuridaoDoChefe(segundos) {
  escuridaoDoChefe += (escuridaoPedida - escuridaoDoChefe) * (1 - Math.exp(-RITMO_DA_ESCURIDAO_DO_CHEFE * segundos));
  if (escuridaoPedida === 0 && escuridaoDoChefe < 0.01) escuridaoDoChefe = 0;
  escuridaoPedida = 0;
  return escuridaoDoChefe;
}
// quanto: 0 (claro, as outras ilhas) a 1 (o Abismo)
export function atualizarEscuridao(quanto, posicaoDoJogador, segundos) {
  uniformeDaEscuridao.value = quanto;
  apagao += (apagaoPedido - apagao) * (1 - Math.exp(-RITMO_DO_APAGAO * segundos));
  if (quanto > 0) {
    uniformeDasLuzes.value[quantidadePedida].set(posicaoDoJogador.x, posicaoDoJogador.z, RAIO_DA_LUZ_DO_JOGADOR * (1 - apagao), 1);
    uniformeDaQuantidade.value = quantidadePedida + 1;
  }
  quantidadePedida = 0;
  apagaoPedido = 0;
}
// Quanto das luzes fracas sobra (as das plantas quase somem no Apagão)
export const lerForcaDasPlantas = () => 1 - apagao;

// Soma a escuridão ao shader já curvado. Só nos materiais com luz e sombra (toon e Lambert)
export function escurecerShader(shader) {
  if (!shader.fragmentShader.includes('totalEmissiveRadiance')) return;
  shader.uniforms.escuridao = uniformeDaEscuridao;
  shader.uniforms.quantidadeDeLuzes = uniformeDaQuantidade;
  shader.uniforms.luzesNoEscuro = uniformeDasLuzes;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 pontoNoEscuro;')
    .replace('vec4 mvPosition = viewMatrix * posicaoNoMundoCurva;', 'pontoNoEscuro = posicaoNoMundoCurva.xz;\nvec4 mvPosition = viewMatrix * posicaoNoMundoCurva;');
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
