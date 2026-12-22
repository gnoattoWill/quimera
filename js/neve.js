// Neve caindo na ilha de gelo (versão 1.0.37, etapa R5): flocos em volta do jogador, um desenho só
// (THREE.Points). Quem sai de um lado da caixa volta do outro: nada é criado durante o jogo.
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_FLOCOS = 110;
const LADO_DA_CAIXA = 18; // metros
const ALTURA_DA_CAIXA = 9;
const VELOCIDADE_DA_QUEDA = 1.7; // metros por segundo
const VENTO = 0.7;
const TAMANHO_DO_FLOCO = 0.13; // metros
// ========================================

const dentroDaCaixa = (valor, lado) => ((valor % lado) + lado) % lado;

// Devolve { malha, atualizar(segundos, centro, forca) } (forca: 0 sem neve, 1 nevando)
export function criarNeve() {
  const posicoes = new Float32Array(QUANTIDADE_DE_FLOCOS * 3);
  const flocos = [];
  for (let i = 0; i < QUANTIDADE_DE_FLOCOS; i++) {
    flocos.push({ x: Math.random() * LADO_DA_CAIXA, y: Math.random() * ALTURA_DA_CAIXA, z: Math.random() * LADO_DA_CAIXA, fase: Math.random() * 6.3, pressa: 0.7 + Math.random() * 0.6 });
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(posicoes, 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.PointsMaterial({ color: 0xffffff, size: TAMANHO_DO_FLOCO, transparent: true, opacity: 0, depthWrite: false });
  const malha = new THREE.Points(geometria, material);
  malha.frustumCulled = false; // anda junto com o jogador
  malha.visible = false;
  let tempo = 0;
  return {
    malha,
    atualizar(segundos, centro, forca) {
      malha.visible = forca > 0.02;
      if (!malha.visible) return;
      tempo += segundos;
      material.opacity = 0.95 * forca;
      const cantoX = centro.x - LADO_DA_CAIXA / 2;
      const cantoZ = centro.z - LADO_DA_CAIXA / 2;
      flocos.forEach((floco, i) => {
        // O lugar no mundo é fixo (não anda com o jogador); a caixa é que se repete
        const x = floco.x + tempo * VENTO * floco.pressa + Math.sin(tempo * 1.3 + floco.fase) * 0.4;
        posicoes[i * 3] = cantoX + dentroDaCaixa(x - cantoX, LADO_DA_CAIXA);
        posicoes[i * 3 + 1] = dentroDaCaixa(floco.y - tempo * VELOCIDADE_DA_QUEDA * floco.pressa, ALTURA_DA_CAIXA);
        posicoes[i * 3 + 2] = cantoZ + dentroDaCaixa(floco.z - cantoZ, LADO_DA_CAIXA);
      });
      geometria.attributes.position.needsUpdate = true;
    },
  };
}
