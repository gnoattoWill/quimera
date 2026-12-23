// Brilhinhos em volta do que é raro (versão 1.0.73): estrelas de 4 pontas que crescem, giram e somem. Todas saem
// num desenho só (InstancedMesh), viradas para a câmera.
import * as THREE from 'three';
import { criarMaterialDeMancha } from './curvatura.js';

// ===== Valores para ajustar testando =====
const COR = 0xfff0a0;
const MAXIMO = 24;
const DURACAO = 0.7; // segundos
const TAMANHO = 0.17; // metros
const SUBIDA = 0.35; // metros por segundo
// ========================================

function criarEstrela() {
  const pontos = [];
  for (let i = 0; i < 8; i++) {
    const cantos = [i, i + 1].map((canto) => {
      const raio = canto % 2 ? 0.24 : 1;
      return [Math.sin((canto / 8) * Math.PI * 2) * raio, Math.cos((canto / 8) * Math.PI * 2) * raio, 0];
    });
    pontos.push(0, 0, 0, ...cantos[1], ...cantos[0]);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
  return geometria;
}

const lugar = new THREE.Vector3();
const tamanho = new THREE.Vector3();
const giro = new THREE.Quaternion();
const giroNaTela = new THREE.Quaternion();
const matriz = new THREE.Matrix4();
const PARA_A_CAMERA = new THREE.Vector3(0, 0, 1);

export function criarBrilhosDourados() {
  const malha = new THREE.InstancedMesh(criarEstrela(), criarMaterialDeMancha(COR, 1), MAXIMO);
  malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malha.frustumCulled = false;
  malha.visible = false;
  malha.renderOrder = 4;
  const lista = Array.from({ length: MAXIMO }, () => ({ tempo: Infinity, x: 0, y: 0, z: 0, volta: 0 }));
  let proximo = 0;
  const brilhos = {
    colocarNaCena(cena) {
      cena.add(malha);
      brilhos.esconderTudo();
    },
    // Um brilho em algum ponto até "raio" metros de (x, y, z)
    soltarEmVolta(x, y, z, raio) {
      const brilho = lista[proximo];
      proximo = (proximo + 1) % MAXIMO;
      const volta = Math.random() * Math.PI * 2;
      brilho.tempo = 0;
      brilho.x = x + Math.sin(volta) * raio;
      brilho.y = y + (Math.random() - 0.5) * raio * 1.4;
      brilho.z = z + Math.cos(volta) * raio;
      brilho.volta = Math.random() * 1.5;
    },
    atualizar(segundos, camera) {
      let quantos = 0;
      for (const brilho of lista) {
        brilho.tempo += segundos;
        if (brilho.tempo >= DURACAO) continue;
        const fracao = brilho.tempo / DURACAO;
        lugar.set(brilho.x, brilho.y + SUBIDA * brilho.tempo, brilho.z);
        giro.copy(camera.quaternion).multiply(giroNaTela.setFromAxisAngle(PARA_A_CAMERA, brilho.volta + fracao));
        malha.setMatrixAt(quantos, matriz.compose(lugar, giro, tamanho.setScalar(TAMANHO * Math.sin(fracao * Math.PI))));
        quantos += 1;
      }
      malha.visible = quantos > 0;
      malha.count = quantos;
      if (quantos > 0) malha.instanceMatrix.needsUpdate = true;
    },
    esconderTudo() {
      for (const brilho of lista) brilho.tempo = Infinity;
      malha.visible = false;
    },
  };
  return brilhos;
}
