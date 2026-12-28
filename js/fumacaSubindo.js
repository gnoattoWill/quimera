// A fumaça que fica subindo de onde o terreno foi destruído (versão 1.2.4, pedido do dono): uma coluna de tufos que saem da
// cratera (crateras.js), sobem, crescem, vão com o vento e somem. Os tufos têm cores planas, como as nuvens do céu.
// O estouro rápido da quebra continua sendo o de efeitosDeParticulas.js. Tudo é criado uma vez e reaproveitado.
import * as THREE from 'three';
import { medirQuedaDaCurvatura } from './curvatura.js';

// ===== Valores para ajustar testando =====
const COLUNAS = 5; // ao mesmo tempo; com todas ocupadas, a nova não sai (nenhuma some no meio)
const TUFOS_POR_COLUNA = 8;
const TEMPO_SOLTANDO = 2.6; // segundos soltando tufos
const VIDA_DO_TUFO = 2.4; // segundos
const SUBIDA = 3.4; // metros
const VENTO = [0.7, -0.35]; // metros para o lado (x, z), no fim da subida
const TAMANHO_DO_TUFO = [0.6, 1.7]; // metros, ao sair e ao sumir
const OPACIDADE = 0.85;
// ========================================
const VOLTA = Math.PI * 2;

// Um tufo: várias bolas em três tons, a sombra embaixo e a luz em cima
function desenharTufo() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const contexto = canvas.getContext('2d');
  const BOLAS = [[64, 74, 34], [36, 76, 24], [92, 78, 23], [50, 48, 26], [80, 50, 25]];
  for (const [cor, sobe, encolhe] of [['#a8a4a6', 6, 1], ['#cfcbca', 0, 0.94], ['#f0ece6', -9, 0.66]]) {
    contexto.fillStyle = cor;
    for (const [x, y, raio] of BOLAS) {
      contexto.beginPath();
      contexto.arc(x - (sobe < 0 ? 5 : 0), y + sobe, raio * encolhe, 0, VOLTA);
      contexto.fill();
    }
  }
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

export function criarFumacaSubindo() {
  const textura = desenharTufo();
  const colunas = Array.from({ length: COLUNAS }, () => ({
    tempo: Infinity, x: 0, y: 0, z: 0, tamanho: 1,
    tufos: Array.from({ length: TUFOS_POR_COLUNA }, () => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
      sprite.visible = false;
      sprite.renderOrder = 3;
      return { sprite, desvioX: 0, desvioZ: 0, giro: 0 };
    }),
  }));
  const apagar = (coluna) => {
    coluna.tempo = Infinity;
    for (const { sprite } of coluna.tufos) sprite.visible = false;
  };
  return {
    colocarNaCena(cena) {
      for (const coluna of colunas) {
        apagar(coluna);
        for (const { sprite } of coluna.tufos) cena.add(sprite);
      }
    },
    // tamanho: 1 = uma pedra comum. cor: escurece os tufos (a cinza do vulcão, o escuro do Abismo)
    emitir(x, y, z, { tamanho = 1, cor = 0xffffff } = {}) {
      const coluna = colunas.find((outra) => outra.tempo === Infinity);
      if (!coluna) return;
      Object.assign(coluna, { tempo: 0, x, y, z, tamanho });
      for (const tufo of coluna.tufos) {
        tufo.desvioX = (Math.random() - 0.5) * 0.5;
        tufo.desvioZ = (Math.random() - 0.5) * 0.5;
        tufo.giro = (Math.random() - 0.5) * 0.9;
        tufo.sprite.material.color.set(cor);
      }
    },
    atualizar(segundos) {
      for (const coluna of colunas) {
        if (coluna.tempo === Infinity) continue;
        coluna.tempo += segundos;
        if (coluna.tempo >= TEMPO_SOLTANDO + VIDA_DO_TUFO) {
          apagar(coluna);
          continue;
        }
        const { x, y, z, tamanho } = coluna, queda = medirQuedaDaCurvatura(x, z);
        coluna.tufos.forEach(({ sprite, desvioX, desvioZ, giro }, i) => {
          const vida = (coluna.tempo - (i / TUFOS_POR_COLUNA) * TEMPO_SOLTANDO) / VIDA_DO_TUFO;
          sprite.visible = vida > 0 && vida < 1;
          if (!sprite.visible) return;
          const sobe = 1 - (1 - vida) ** 1.6; // depressa no começo
          sprite.position.set(x + (desvioX + VENTO[0] * vida * vida) * tamanho, y + (0.25 + SUBIDA * sobe) * tamanho - queda, z + (desvioZ + VENTO[1] * vida * vida) * tamanho);
          sprite.scale.setScalar(THREE.MathUtils.lerp(TAMANHO_DO_TUFO[0], TAMANHO_DO_TUFO[1], sobe) * tamanho);
          sprite.material.rotation = giro * (0.4 + vida);
          sprite.material.opacity = OPACIDADE * Math.min(1, vida * 8, (1 - vida) * 2);
        });
      }
    },
    esconderTudo() { colunas.forEach(apagar); },
  };
}
