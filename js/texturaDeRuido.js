// Manchas sorteadas, sem emenda e sempre iguais, para os shaders recortarem ondas, espuma e nuvens (aguaDaIlha.js, splashDeAgua.js e
// nuvens.js). Vermelho: a altura da mancha. Verde e azul: para que lado ela se inclina (0,5 = plana), para a luz das ondas.
import * as THREE from 'three';

const LADO = 128; // pontos
const TAMANHOS = [[4, 0.5], [8, 0.28], [16, 0.15], [32, 0.07]]; // [manchas por lado, peso]
const FORCA_DA_INCLINACAO = 7;

function criarRuido() {
  const altura = new Float32Array(LADO * LADO);
  let semente = 7;
  const sortear = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);
  for (const [celulas, peso] of TAMANHOS) {
    const grade = Array.from({ length: celulas * celulas }, sortear);
    for (let y = 0; y < LADO; y++) {
      for (let x = 0; x < LADO; x++) {
        const [naColuna, naLinha] = [(x / LADO) * celulas, (y / LADO) * celulas];
        const [coluna, linha] = [Math.floor(naColuna), Math.floor(naLinha)];
        const [deX, deY] = [suavizar(naColuna - coluna), suavizar(naLinha - linha)];
        const ler = (maisX, maisY) => grade[((linha + maisY) % celulas) * celulas + ((coluna + maisX) % celulas)];
        altura[y * LADO + x] += peso * ((ler(0, 0) * (1 - deX) + ler(1, 0) * deX) * (1 - deY) + (ler(0, 1) * (1 - deX) + ler(1, 1) * deX) * deY);
      }
    }
  }
  const pontos = new Uint8Array(LADO * LADO * 4);
  const lerAltura = (x, y) => altura[((y + LADO) % LADO) * LADO + ((x + LADO) % LADO)];
  const guardar = (valor) => Math.max(0, Math.min(255, Math.round(valor * 255)));
  for (let y = 0; y < LADO; y++) {
    for (let x = 0; x < LADO; x++) {
      const i = (y * LADO + x) * 4;
      pontos[i] = guardar(lerAltura(x, y));
      pontos[i + 1] = guardar(0.5 + (lerAltura(x - 1, y) - lerAltura(x + 1, y)) * FORCA_DA_INCLINACAO);
      pontos[i + 2] = guardar(0.5 + (lerAltura(x, y - 1) - lerAltura(x, y + 1)) * FORCA_DA_INCLINACAO);
      pontos[i + 3] = 255;
    }
  }
  const textura = new THREE.DataTexture(pontos, LADO, LADO);
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearMipmapNearestFilter; // longe, as ondas se alisam em vez de piscar
  textura.generateMipmaps = true;
  textura.needsUpdate = true;
  return textura;
}

let ruido = null; // uma para o jogo todo
export const obterRuido = () => (ruido ??= criarRuido());

// Para os shaders: um degrau entre a e b, com a beirada nítida do desenho (nunca serrilhada). O meio-termo entre o realista e
// o visual do jogo (versão 1.1.40, pedido do dono) vem dele: as contas são as do realista, mas a luz e a espuma saem em faixas
const NITIDEZ = 0.36; // 0 = borda de papel recortado, 1 = degradê
export const DEGRAU = `
  float degrau( float a, float b, float valor ) {
    float metade = max( ( b - a ) * ${(NITIDEZ / 2).toFixed(3)}, fwidth( valor ) * 0.7 );
    return smoothstep( ( a + b ) * 0.5 - metade, ( a + b ) * 0.5 + metade, valor );
  }`;
