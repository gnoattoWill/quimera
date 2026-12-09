// Efeitos pequenos de partículas na missão (sprites: imagens 2D que ficam sempre de frente
// para a câmera):
// - Bolhas de veneno: bolhinhas roxas que sobem e somem em volta de quem está envenenado.
// - Pisadas na água rasa: anéis de água que abrem e somem no chão onde o pé pisou.
// - Ondas de impacto: anel de poeira grande que abre no chão onde o ataque aéreo bateu.
// Cada efeito tem uma "piscina" fixa de peças criadas uma vez só (nada é criado no loop):
// emitir pega uma peça livre (ou a mais velha) e atualizar anima todas as que estão no ar.
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_BOLHAS = 32;
const VIDA_DA_BOLHA = 1.1; // segundos
const SUBIDA_DA_BOLHA = 0.9; // metros por segundo
const TAMANHO_DA_BOLHA = 0.22; // metros
const QUANTIDADE_DE_PISADAS = 14;
const VIDA_DA_PISADA = 0.7; // segundos
const TAMANHO_INICIAL_DA_PISADA = 0.35; // metros
const TAMANHO_FINAL_DA_PISADA = 1.1;
const ALTURA_DA_PISADA = 0.03; // um pouco acima da água, para não piscar
const QUANTIDADE_DE_ONDAS = 3;
const VIDA_DA_ONDA = 0.45;
const TAMANHO_INICIAL_DA_ONDA = 0.6;
const TAMANHO_FINAL_DA_ONDA = 4.2; // um pouco mais que o raio do ataque aéreo (1,8 m)
// =========================================

// Desenha uma imagem pequena num canvas e devolve como textura
function criarTexturaDesenhada(tamanho, desenhar) {
  const canvas = document.createElement('canvas');
  canvas.width = tamanho;
  canvas.height = tamanho;
  desenhar(canvas.getContext('2d'), tamanho);
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

// Bolha roxa: círculo com borda mais escura e um brilho em cima
function desenharBolha(contexto, tamanho) {
  const meio = tamanho / 2;
  contexto.beginPath();
  contexto.arc(meio, meio, meio - 2, 0, Math.PI * 2);
  contexto.fillStyle = 'rgba(176, 80, 255, 0.75)';
  contexto.fill();
  contexto.lineWidth = 3;
  contexto.strokeStyle = '#4a1080';
  contexto.stroke();
  contexto.beginPath();
  contexto.arc(meio * 0.7, meio * 0.68, meio * 0.22, 0, Math.PI * 2);
  contexto.fillStyle = 'rgba(255, 235, 255, 0.95)';
  contexto.fill();
}

// Pisada: anel de água com respingos em volta
function desenharPisada(contexto, tamanho) {
  const meio = tamanho / 2;
  contexto.strokeStyle = 'rgba(225, 250, 245, 0.95)';
  contexto.lineWidth = tamanho * 0.07;
  contexto.beginPath();
  contexto.arc(meio, meio, meio * 0.78, 0, Math.PI * 2);
  contexto.stroke();
  contexto.lineWidth = tamanho * 0.04;
  contexto.beginPath();
  contexto.arc(meio, meio, meio * 0.45, 0, Math.PI * 2);
  contexto.stroke();
  contexto.fillStyle = 'rgba(235, 255, 250, 0.95)';
  for (let i = 0; i < 8; i++) {
    const angulo = (i / 8) * Math.PI * 2 + 0.3;
    contexto.beginPath();
    contexto.arc(meio + Math.cos(angulo) * meio * 0.92, meio + Math.sin(angulo) * meio * 0.92, tamanho * 0.035, 0, Math.PI * 2);
    contexto.fill();
  }
}

// Onda de impacto: anel grosso de poeira com pedrinhas voando para fora
function desenharOnda(contexto, tamanho) {
  const meio = tamanho / 2;
  const degrade = contexto.createRadialGradient(meio, meio, meio * 0.5, meio, meio, meio * 0.95);
  degrade.addColorStop(0, 'rgba(235, 200, 150, 0)');
  degrade.addColorStop(0.6, 'rgba(235, 200, 150, 0.9)');
  degrade.addColorStop(1, 'rgba(200, 150, 100, 0)');
  contexto.fillStyle = degrade;
  contexto.fillRect(0, 0, tamanho, tamanho);
  contexto.fillStyle = 'rgba(120, 80, 50, 0.9)';
  for (let i = 0; i < 10; i++) {
    const angulo = (i / 10) * Math.PI * 2;
    contexto.beginPath();
    contexto.arc(meio + Math.cos(angulo) * meio * 0.8, meio + Math.sin(angulo) * meio * 0.8, tamanho * 0.025, 0, Math.PI * 2);
    contexto.fill();
  }
}

// Bolhas de veneno: emitir(x, y, z) solta uma bolha perto desse ponto
export function criarBolhasDeVeneno() {
  const textura = criarTexturaDesenhada(32, desenharBolha);
  const bolhas = [];
  for (let i = 0; i < QUANTIDADE_DE_BOLHAS; i++) {
    // Material próprio de cada bolha: cada uma some no seu tempo
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
    sprite.visible = false;
    sprite.renderOrder = 2;
    bolhas.push({ sprite, idade: 0, balanco: 0, fase: 0, baseX: 0, baseZ: 0 });
  }
  let proxima = 0;
  return {
    // Põe as bolhas na cena do mapa atual (cada mapa tem a sua cena)
    colocarNaCena(cena) {
      for (const bolha of bolhas) {
        bolha.sprite.visible = false;
        cena.add(bolha.sprite);
      }
    },
    emitir(x, y, z, espalhamento = 0.35) {
      const bolha = bolhas[proxima];
      proxima = (proxima + 1) % bolhas.length;
      bolha.idade = 0;
      bolha.fase = Math.random() * Math.PI * 2;
      bolha.balanco = 0.05 + Math.random() * 0.06;
      bolha.baseX = x + (Math.random() - 0.5) * 2 * espalhamento;
      bolha.baseZ = z + (Math.random() - 0.5) * 2 * espalhamento;
      bolha.sprite.position.set(bolha.baseX, y + Math.random() * 0.4, bolha.baseZ);
      bolha.sprite.visible = true;
    },
    atualizar(segundos) {
      for (const bolha of bolhas) {
        if (!bolha.sprite.visible) continue;
        bolha.idade += segundos;
        const proporcao = bolha.idade / VIDA_DA_BOLHA;
        if (proporcao >= 1) {
          bolha.sprite.visible = false;
          continue;
        }
        // Sobe balançando, cresce um pouco e some no fim
        bolha.sprite.position.y += SUBIDA_DA_BOLHA * segundos;
        bolha.sprite.position.x = bolha.baseX + Math.sin(bolha.fase + bolha.idade * 7) * bolha.balanco;
        bolha.sprite.position.z = bolha.baseZ + Math.cos(bolha.fase + bolha.idade * 6) * bolha.balanco;
        bolha.sprite.scale.setScalar(TAMANHO_DA_BOLHA * (0.7 + proporcao * 0.6));
        bolha.sprite.material.opacity = proporcao < 0.7 ? 1 : 1 - (proporcao - 0.7) / 0.3;
      }
    },
    esconderTudo() {
      for (const bolha of bolhas) bolha.sprite.visible = false;
    },
  };
}

// Anéis deitados no chão que abrem e somem (pisadas na água e ondas de impacto)
function criarAneisNoChao({ quantidade, vida, tamanhoInicial, tamanhoFinal, textura }) {
  const geometria = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const aneis = [];
  for (let i = 0; i < quantidade; i++) {
    const malha = new THREE.Mesh(geometria, new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false }));
    malha.visible = false;
    malha.renderOrder = 2;
    aneis.push({ malha, idade: 0 });
  }
  let proximo = 0;
  return {
    colocarNaCena(cena) {
      for (const anel of aneis) {
        anel.malha.visible = false;
        cena.add(anel.malha);
      }
    },
    emitir(x, y, z) {
      const anel = aneis[proximo];
      proximo = (proximo + 1) % aneis.length;
      anel.idade = 0;
      anel.malha.position.set(x, y + ALTURA_DA_PISADA, z);
      anel.malha.rotation.y = Math.random() * Math.PI * 2;
      anel.malha.scale.setScalar(tamanhoInicial);
      anel.malha.visible = true;
    },
    atualizar(segundos) {
      for (const anel of aneis) {
        if (!anel.malha.visible) continue;
        anel.idade += segundos;
        const proporcao = anel.idade / vida;
        if (proporcao >= 1) {
          anel.malha.visible = false;
          continue;
        }
        // Abre rápido no começo e devagar no fim, sumindo
        const abertura = 1 - (1 - proporcao) * (1 - proporcao);
        anel.malha.scale.setScalar(tamanhoInicial + (tamanhoFinal - tamanhoInicial) * abertura);
        anel.malha.material.opacity = 1 - proporcao;
      }
    },
    esconderTudo() {
      for (const anel of aneis) anel.malha.visible = false;
    },
  };
}

// Pisadas na água rasa: emitir(x, y, z) abre um anel no chão
export function criarPisadasNaAgua() {
  return criarAneisNoChao({
    quantidade: QUANTIDADE_DE_PISADAS, vida: VIDA_DA_PISADA,
    tamanhoInicial: TAMANHO_INICIAL_DA_PISADA, tamanhoFinal: TAMANHO_FINAL_DA_PISADA,
    textura: criarTexturaDesenhada(64, desenharPisada),
  });
}

// Ondas de impacto do ataque aéreo: emitir(x, y, z) abre uma onda de poeira no chão
export function criarOndasDeImpacto() {
  return criarAneisNoChao({
    quantidade: QUANTIDADE_DE_ONDAS, vida: VIDA_DA_ONDA,
    tamanhoInicial: TAMANHO_INICIAL_DA_ONDA, tamanhoFinal: TAMANHO_FINAL_DA_ONDA,
    textura: criarTexturaDesenhada(64, desenharOnda),
  });
}
