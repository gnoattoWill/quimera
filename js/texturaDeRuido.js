// Manchas sorteadas, sem emenda e sempre iguais, para os shaders recortarem fogo, espuma e ondas (fogo.js, aguaDaIlha.js e
// splashDeAgua.js). Vermelho: a altura da mancha. Verde e azul: para que lado ela se inclina (0,5 = plana), para a luz das ondas.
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
  textura.minFilter = THREE.LinearMipmapLinearFilter; // longe, as ondas se alisam em vez de piscar
  textura.generateMipmaps = true;
  textura.needsUpdate = true;
  return textura;
}

let ruido = null; // uma para o jogo todo
export const obterRuido = () => (ruido ??= criarRuido());

// Quanto a água e as nuvens são realistas: 0 = desenho de faixas e bordas nítidas, 1 = tudo macio e cheio de detalhes
export const REALISMO = Number(globalThis.REALISMO ?? 0.5);
// Para os shaders: um degrau entre a e b, que fica mais nítido quanto mais "desenho" for o estilo (nunca serrilhado)
export const DEGRAU = `
  const float REALISMO = ${REALISMO.toFixed(3)};
  float degrau( float a, float b, float valor ) {
    float metade = max( ( b - a ) * 0.5 * ${(0.05 + 0.95 * REALISMO ** 1.6).toFixed(3)}, fwidth( valor ) * 0.7 );
    return smoothstep( ( a + b ) * 0.5 - metade, ( a + b ) * 0.5 + metade, valor );
  }`;
