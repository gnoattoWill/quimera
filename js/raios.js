// Raios em zigue-zague de um ponto a outro (versão 1.0.72): o poder da água-viva vestida e o choque dela
// arremessada. Todos os pedaços saem num desenho só (InstancedMesh).
import * as THREE from 'three';
import { criarMaterialDeMancha } from './curvatura.js';

// ===== Valores para ajustar testando =====
const COR_DO_RAIO = 0xfff27a;
const COR_DA_BORDA = 0x7a5cff;
const DURACAO_DO_RAIO = 0.28; // segundos
const TROCAS_DE_FORMA = 4; // vezes que ele treme antes de sumir
const GROSSURA = 0.07; // metros
const TREMIDA = 0.32; // metros para os lados
const MAXIMO_DE_RAIOS = 14;
const PEDACOS_POR_RAIO = 6;
// ========================================

const de = new THREE.Vector3();
const ate = new THREE.Vector3();
const direcao = new THREE.Vector3();
const meio = new THREE.Vector3();
const tamanho = new THREE.Vector3();
const giro = new THREE.Quaternion();
const matriz = new THREE.Matrix4();
const PARA_A_FRENTE = new THREE.Vector3(0, 0, 1);

export function criarRaios() {
  const criarMalha = (cor, ordem) => {
    const malha = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), criarMaterialDeMancha(cor, 1), MAXIMO_DE_RAIOS * PEDACOS_POR_RAIO);
    malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malha.frustumCulled = false;
    malha.visible = false;
    malha.renderOrder = ordem;
    return malha;
  };
  const malhas = [criarMalha(COR_DA_BORDA, 4), criarMalha(COR_DO_RAIO, 5)];
  const lista = Array.from({ length: MAXIMO_DE_RAIOS }, () => ({
    tempo: Infinity, forma: -1, deX: 0, deY: 0, deZ: 0, ateX: 0, ateY: 0, ateZ: 0, desvios: new Float32Array((PEDACOS_POR_RAIO + 1) * 3),
  }));
  let proximo = 0;

  function trocarForma(raio) {
    for (let i = 1; i < PEDACOS_POR_RAIO; i++) for (let eixo = 0; eixo < 3; eixo++) raio.desvios[i * 3 + eixo] = (Math.random() - 0.5) * 2 * TREMIDA;
  }
  const porPonto = (raio, i, saida) => {
    const f = i / PEDACOS_POR_RAIO;
    return saida.set(
      raio.deX + (raio.ateX - raio.deX) * f + raio.desvios[i * 3],
      raio.deY + (raio.ateY - raio.deY) * f + raio.desvios[i * 3 + 1],
      raio.deZ + (raio.ateZ - raio.deZ) * f + raio.desvios[i * 3 + 2],
    );
  };

  const raios = {
    colocarNaCena(cena) {
      cena.add(...malhas);
      raios.esconderTudo();
    },
    soltar(deX, deY, deZ, ateX, ateY, ateZ) {
      const raio = lista[proximo];
      proximo = (proximo + 1) % MAXIMO_DE_RAIOS;
      Object.assign(raio, { tempo: 0, forma: -1, deX, deY, deZ, ateX, ateY, ateZ });
    },
    atualizar(segundos) {
      let quantos = 0;
      for (const raio of lista) {
        raio.tempo += segundos;
        if (raio.tempo >= DURACAO_DO_RAIO) continue;
        const forma = Math.floor((raio.tempo / DURACAO_DO_RAIO) * TROCAS_DE_FORMA);
        if (forma !== raio.forma) {
          raio.forma = forma;
          trocarForma(raio);
        }
        const grossura = GROSSURA * (1 - 0.6 * raio.tempo / DURACAO_DO_RAIO);
        for (let i = 0; i < PEDACOS_POR_RAIO; i++) {
          porPonto(raio, i, de);
          porPonto(raio, i + 1, ate);
          direcao.subVectors(ate, de);
          const comprimento = direcao.length() || 0.001;
          giro.setFromUnitVectors(PARA_A_FRENTE, direcao.divideScalar(comprimento));
          meio.addVectors(de, ate).multiplyScalar(0.5);
          malhas[0].setMatrixAt(quantos, matriz.compose(meio, giro, tamanho.set(grossura * 2.1, grossura * 2.1, comprimento + grossura)));
          malhas[1].setMatrixAt(quantos, matriz.compose(meio, giro, tamanho.set(grossura, grossura, comprimento + grossura * 0.6)));
          quantos += 1;
        }
      }
      for (const malha of malhas) {
        malha.visible = quantos > 0;
        malha.count = quantos;
        if (quantos > 0) malha.instanceMatrix.needsUpdate = true;
      }
    },
    esconderTudo() {
      for (const raio of lista) raio.tempo = Infinity;
      for (const malha of malhas) malha.visible = false;
    },
  };
  return raios;
}
