// O ouro do jogo: a estátua, os enfeites e as peças pintadas com OURO. Desde a versão 1.0.75 (pedido do dono) ele
// brilha como METAL: o shader (o programa que roda na placa de vídeo) inventa um lugar em volta da peça (chão escuro,
// céu claro, um sol) e mostra o reflexo dele. Não usa luz nem textura nova. O reflexo escorrega quando a peça ou a
// câmera se mexe, e de vez em quando passa um brilho.
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
export const OURO = 0xffc632; // a cor das peças de ouro: quem pinta com ela (montadorFofo.js) ganha o metal
// O que o metal reflete, de baixo para cima
const REFLEXO_DO_CHAO = new THREE.Color(0x7a3c06);
const REFLEXO_DO_MEIO = new THREE.Color(0xf0a014);
const REFLEXO_DO_CEU = new THREE.Color(0xffe88a);
const BRILHO_DO_SOL = 0.85; // 0 a 1: o ponto quase branco
const BRILHOS_POR_SEGUNDO = 0.3; // a faixa de luz que passa pela peça
// ========================================

const escreverCor = ({ r, g, b }) => `vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})`;
// ---------- O metal ----------
const relogioDoOuro = { get value() { return (performance.now() / 1000 * BRILHOS_POR_SEGUNDO) % 1; } }; // um só para todos
// Soma o metal a um shader toon. quantoEhOuro (0 a 1) pode ser mudado em cada ponto: os olhos não são de metal.
// Chame antes de curvarShader (a escuridão do Abismo vem depois dele)
export function porMetalNoShader(shader) {
  shader.uniforms.relogioDoOuro = relogioDoOuro;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float relogioDoOuro;\nfloat quantoEhOuro = 1.0;')
    .replace('#include <opaque_fragment>', `
      {
        vec3 reflexo = inverseTransformDirection( reflect( -normalize( vViewPosition ), normal ), viewMatrix );
        vec3 metal = mix( ${escreverCor(REFLEXO_DO_CHAO)}, ${escreverCor(REFLEXO_DO_MEIO)}, smoothstep( -0.75, 0.1, reflexo.y ) );
        metal = mix( metal, ${escreverCor(REFLEXO_DO_CEU)}, smoothstep( 0.25, 0.8, reflexo.y ) );
        metal *= 1.0 - 0.35 * smoothstep( 0.14, 0.0, abs( reflexo.y - 0.12 ) ); // a linha escura do horizonte
        metal *= 0.72 + 0.4 * smoothstep( 0.05, 0.6, dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ) ); // a pintura continua à vista
        float sol = smoothstep( 0.86, 0.95, dot( reflexo, vec3( 0.42, 0.62, 0.663 ) ) );
        float faixa = 1.0 - smoothstep( 0.05, 0.16, abs( reflexo.x * 0.75 + reflexo.y * 0.65 + 1.6 - relogioDoOuro * 5.0 ) );
        metal = mix( metal, vec3( 1.0, 0.97, 0.82 ), max( sol, faixa * 0.7 ) * ${BRILHO_DO_SOL.toFixed(2)} );
        // Gastando na mão (desgasteDoBicho.js acende o vermelho): o metal fica em brasa
        metal *= mix( vec3( 1.0 ), vec3( 1.0, 0.32, 0.16 ), clamp( ( totalEmissiveRadiance.r - totalEmissiveRadiance.g ) * 6.0, 0.0, 1.0 ) );
        outgoingLight = mix( outgoingLight, metal + totalEmissiveRadiance, quantoEhOuro );
      }
      #include <opaque_fragment>`);
}
// Um material pronto (toon) vira metal
export function virarMetal(material) {
  const mudarShader = material.onBeforeCompile;
  const chave = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderizador) => {
    porMetalNoShader(shader);
    mudarShader.call(material, shader, renderizador);
  };
  material.customProgramCacheKey = () => chave + '|metal';
  return material;
}
