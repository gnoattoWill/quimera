// Corações do beijo (versão 1.0.26, pedido do dono: "quando ele chega eles se beijam"; GDD
// 9.0.24). Coraçõezinhos rosa que sobem balançando, crescem e somem. Um grupo fixo de corações
// criado uma vez (nada é criado durante o jogo); sempre de frente para a câmera.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_CORACOES = 10;
const TAMANHO_DO_CORACAO = 0.16; // metros (meia largura)
const DURACAO_DO_CORACAO = 1.8; // segundos subindo até sumir
const VELOCIDADE_DE_SUBIR = 0.7; // metros por segundo
const BALANCO = 0.18; // metros para cada lado
// ========================================

// Coração deitado de pé (plano XY): duas curvas de cima até a ponta de baixo
function criarGeometriaDoCoracao() {
  const tamanho = TAMANHO_DO_CORACAO;
  const forma = new THREE.Shape();
  forma.moveTo(0, -tamanho);
  forma.bezierCurveTo(-tamanho * 0.2, -tamanho * 0.6, -tamanho * 1.15, -tamanho * 0.1, -tamanho * 0.9, tamanho * 0.45);
  forma.bezierCurveTo(-tamanho * 0.7, tamanho * 0.95, -tamanho * 0.1, tamanho * 0.85, 0, tamanho * 0.4);
  forma.bezierCurveTo(tamanho * 0.1, tamanho * 0.85, tamanho * 0.7, tamanho * 0.95, tamanho * 0.9, tamanho * 0.45);
  forma.bezierCurveTo(tamanho * 1.15, -tamanho * 0.1, tamanho * 0.2, -tamanho * 0.6, 0, -tamanho);
  return new THREE.ShapeGeometry(forma, 4);
}

const criarMaterialDoCoracao = () => aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: '#ff4f93', side: THREE.DoubleSide, transparent: true, depthWrite: false }));

// O beijo que voa na abertura (versão 1.3.0, aberturaDoJogo.js): um coração só, com um brilho claro. Do tamanho dos outros: quem o move muda a escala
export function criarCoracaoGrande() {
  const grupo = new THREE.Group();
  const geometria = criarGeometriaDoCoracao();
  const coracao = new THREE.Mesh(geometria, criarMaterialDoCoracao());
  const brilho = new THREE.Mesh(geometria, aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: '#ffc2da', side: THREE.DoubleSide, transparent: true, depthWrite: false })));
  brilho.scale.set(0.34, 0.24, 1);
  brilho.position.set(-TAMANHO_DO_CORACAO * 0.42, TAMANHO_DO_CORACAO * 0.32, 0.005);
  brilho.rotation.z = 0.5;
  coracao.renderOrder = 6;
  brilho.renderOrder = 7;
  grupo.add(coracao, brilho);
  return grupo;
}

// Devolve { colocarNaCena(cena), soltar(x, y, z, quantidade), atualizar(segundos, camera), esconderTudo() }
export function criarCoracoes() {
  const geometria = criarGeometriaDoCoracao();
  const material = criarMaterialDoCoracao();
  // Cada coração tem o próprio material só para sumir sozinho (opacidade)
  const coracoes = [];
  for (let i = 0; i < QUANTIDADE_DE_CORACOES; i++) {
    const malha = new THREE.Mesh(geometria, material.clone());
    malha.visible = false;
    malha.renderOrder = 5;
    coracoes.push({ malha, tempo: -1, x: 0, y: 0, z: 0, fase: 0 });
  }
  let proximo = 0;
  return {
    colocarNaCena(cena) {
      for (const coracao of coracoes) cena.add(coracao.malha);
    },
    // Solta "quantidade" corações em volta de (x, y, z)
    soltar(x, y, z, quantidade = 1) {
      for (let i = 0; i < quantidade; i++) {
        const coracao = coracoes[proximo];
        proximo = (proximo + 1) % coracoes.length;
        coracao.tempo = 0;
        coracao.x = x + (Math.random() - 0.5) * 0.5;
        coracao.y = y + Math.random() * 0.2;
        coracao.z = z + (Math.random() - 0.5) * 0.5;
        coracao.fase = Math.random() * Math.PI * 2;
        coracao.malha.visible = true;
      }
    },
    atualizar(segundos, camera) {
      for (const coracao of coracoes) {
        if (coracao.tempo < 0) continue;
        coracao.tempo += segundos;
        const fracao = coracao.tempo / DURACAO_DO_CORACAO;
        if (fracao >= 1) {
          coracao.tempo = -1;
          coracao.malha.visible = false;
          continue;
        }
        const malha = coracao.malha;
        malha.position.set(
          coracao.x + Math.sin(coracao.fase + coracao.tempo * 4) * BALANCO,
          coracao.y + coracao.tempo * VELOCIDADE_DE_SUBIR,
          coracao.z
        );
        malha.quaternion.copy(camera.quaternion);
        malha.scale.setScalar(Math.min(1, fracao * 6) * (1 + fracao * 0.4)); // nasce rápido e cresce
        malha.material.opacity = fracao < 0.7 ? 1 : 1 - (fracao - 0.7) / 0.3;
      }
    },
    esconderTudo() {
      for (const coracao of coracoes) {
        coracao.tempo = -1;
        coracao.malha.visible = false;
      }
    },
  };
}
