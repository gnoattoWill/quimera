// Efeitos pequenos de partículas na missão (sprites: imagens 2D que ficam sempre de frente
// para a câmera):
// - Ondas de impacto: anel de poeira grande que abre no chão onde o ataque aéreo bateu.
// Cada efeito tem uma "piscina" fixa de peças criadas uma vez só (nada é criado no loop):
// emitir pega uma peça livre (ou a mais velha) e atualizar anima todas as que estão no ar.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo, medirQuedaDaCurvatura } from './curvatura.js';

// ===== Valores para ajustar testando =====
const ALTURA_DO_ANEL = 0.03; // um pouco acima do chão, para não piscar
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

// Anéis deitados no chão que abrem e somem (ondas de impacto)
function criarAneisNoChao({ quantidade, vida, tamanhoInicial, tamanhoFinal, textura }) {
  const geometria = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const aneis = [];
  for (let i = 0; i < quantidade; i++) {
    // Curvado com o mundo (rolling log): longe do jogador o anel desce junto com o chão
    const malha = new THREE.Mesh(geometria, aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false })));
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
      anel.malha.position.set(x, y + ALTURA_DO_ANEL, z);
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

// Ondas de impacto do ataque aéreo: emitir(x, y, z) abre uma onda de poeira no chão
export function criarOndasDeImpacto() {
  return criarAneisNoChao({
    quantidade: QUANTIDADE_DE_ONDAS, vida: VIDA_DA_ONDA,
    tamanhoInicial: TAMANHO_INICIAL_DA_ONDA, tamanhoFinal: TAMANHO_FINAL_DA_ONDA,
    textura: criarTexturaDesenhada(64, desenharOnda),
  });
}

// ---------- Espirro d'água (versão 1.0.11) ----------
// Anel de espuma branca que abre na água onde um mob pula do mar ou cai nele
function desenharEspuma(contexto, tamanho) {
  const meio = tamanho / 2;
  const degrade = contexto.createRadialGradient(meio, meio, meio * 0.45, meio, meio, meio * 0.95);
  degrade.addColorStop(0, 'rgba(255, 255, 255, 0)');
  degrade.addColorStop(0.55, 'rgba(255, 255, 255, 0.95)');
  degrade.addColorStop(1, 'rgba(200, 240, 255, 0)');
  contexto.fillStyle = degrade;
  contexto.fillRect(0, 0, tamanho, tamanho);
  contexto.fillStyle = 'rgba(255, 255, 255, 0.95)';
  for (let i = 0; i < 12; i++) {
    const angulo = (i / 12) * Math.PI * 2;
    contexto.beginPath();
    contexto.arc(meio + Math.cos(angulo) * meio * 0.82, meio + Math.sin(angulo) * meio * 0.82, tamanho * 0.035, 0, Math.PI * 2);
    contexto.fill();
  }
}

// emitir(x, y, z): espirro d'água (y = altura da água)
export function criarEspirrosDeAgua() {
  return criarAneisNoChao({
    quantidade: 8, vida: 0.7, tamanhoInicial: 0.4, tamanhoFinal: 2.6,
    textura: criarTexturaDesenhada(64, desenharEspuma),
  });
}

// ---------- Fumaça (versão 0.20.59, decisão do dono) ----------
// Nuvem de fumaça cinza: os mobs das ondas do arcade aparecem e somem dentro dela.
// Cada nuvem são alguns sprites (bolotas) que incham, sobem um pouco e somem.
const QUANTIDADE_DE_NUVENS = 8;
const BOLOTAS_POR_NUVEM = 8;
const VIDA_DA_FUMACA = 0.8; // segundos
const RAIO_DA_NUVEM = 0.55; // metros: até onde as bolotas se espalham
const TAMANHO_DA_BOLOTA = 1.5; // metros, no fim
const SUBIDA_DA_FUMACA = 0.7; // metros que a nuvem sobe enquanto vive

function desenharBolotaDeFumaca(contexto, tamanho) {
  const meio = tamanho / 2;
  const gradiente = contexto.createRadialGradient(meio * 0.85, meio * 0.8, 0, meio, meio, meio);
  gradiente.addColorStop(0, 'rgba(245, 240, 232, 1)');
  gradiente.addColorStop(0.55, 'rgba(200, 192, 184, 0.9)');
  gradiente.addColorStop(1, 'rgba(160, 150, 145, 0)');
  contexto.fillStyle = gradiente;
  contexto.fillRect(0, 0, tamanho, tamanho);
}

// Bolota de fogo (versão 1.0.14): amarelo no meio, laranja e vermelho na borda
function desenharBolotaDeFogo(contexto, tamanho) {
  const meio = tamanho / 2;
  const gradiente = contexto.createRadialGradient(meio * 0.9, meio * 0.85, 0, meio, meio, meio);
  gradiente.addColorStop(0, 'rgba(255, 250, 200, 1)');
  gradiente.addColorStop(0.35, 'rgba(255, 196, 60, 1)');
  gradiente.addColorStop(0.7, 'rgba(240, 90, 30, 0.85)');
  gradiente.addColorStop(1, 'rgba(180, 40, 20, 0)');
  contexto.fillStyle = gradiente;
  contexto.fillRect(0, 0, tamanho, tamanho);
}

// Explosão do bicho gasto na mão (versão 1.0.14): a mesma nuvem, mas de fogo
export function criarBolasDeFogo() {
  return criarNuvensDeFumaca(desenharBolotaDeFogo);
}

// emitir(x, y, z, tamanho): uma nuvem nos pés de quem aparece ou some (tamanho: 1 = um mob).
// desenharBolota: o desenho de cada bolota (fumaça cinza; o fogo usa o dele)
export function criarNuvensDeFumaca(desenharBolota = desenharBolotaDeFumaca) {
  const textura = criarTexturaDesenhada(64, desenharBolota);
  const nuvens = [];
  for (let i = 0; i < QUANTIDADE_DE_NUVENS; i++) {
    const bolotas = [];
    for (let j = 0; j < BOLOTAS_POR_NUVEM; j++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
      sprite.visible = false;
      sprite.renderOrder = 3;
      bolotas.push({ sprite, direcaoX: 0, direcaoZ: 0, alturaDaBolota: 0, atraso: 0 });
    }
    nuvens.push({ bolotas, idade: 0, x: 0, y: 0, z: 0, tamanho: 1, viva: false });
  }
  let proxima = 0;
  return {
    colocarNaCena(cena) {
      for (const nuvem of nuvens) {
        nuvem.viva = false;
        for (const bolota of nuvem.bolotas) {
          bolota.sprite.visible = false;
          cena.add(bolota.sprite);
        }
      }
    },
    emitir(x, y, z, tamanho = 1) {
      const nuvem = nuvens[proxima];
      proxima = (proxima + 1) % nuvens.length;
      nuvem.idade = 0;
      nuvem.x = x;
      nuvem.y = y;
      nuvem.z = z;
      nuvem.tamanho = tamanho;
      nuvem.viva = true;
      nuvem.bolotas.forEach((bolota, indice) => {
        const angulo = (indice / BOLOTAS_POR_NUVEM) * Math.PI * 2 + Math.random() * 0.8;
        bolota.direcaoX = Math.sin(angulo);
        bolota.direcaoZ = Math.cos(angulo);
        bolota.alturaDaBolota = 0.15 + Math.random() * 0.6;
        bolota.atraso = Math.random() * 0.12;
        bolota.sprite.visible = false;
      });
    },
    atualizar(segundos) {
      for (const nuvem of nuvens) {
        if (!nuvem.viva) continue;
        nuvem.idade += segundos;
        if (nuvem.idade >= VIDA_DA_FUMACA + 0.12) {
          nuvem.viva = false;
          for (const bolota of nuvem.bolotas) bolota.sprite.visible = false;
          continue;
        }
        const quedaDaCurvatura = medirQuedaDaCurvatura(nuvem.x, nuvem.z);
        for (const bolota of nuvem.bolotas) {
          const proporcao = Math.min(1, Math.max(0, (nuvem.idade - bolota.atraso) / VIDA_DA_FUMACA));
          const sprite = bolota.sprite;
          sprite.visible = proporcao > 0 && proporcao < 1;
          if (!sprite.visible) continue;
          // Abre rápido no começo e devagar no fim
          const abertura = 1 - (1 - proporcao) * (1 - proporcao);
          const raio = RAIO_DA_NUVEM * nuvem.tamanho * abertura;
          sprite.position.set(
            nuvem.x + bolota.direcaoX * raio,
            nuvem.y + (bolota.alturaDaBolota + SUBIDA_DA_FUMACA * proporcao) * nuvem.tamanho - quedaDaCurvatura,
            nuvem.z + bolota.direcaoZ * raio,
          );
          sprite.scale.setScalar(TAMANHO_DA_BOLOTA * nuvem.tamanho * (0.4 + 0.6 * abertura));
          sprite.material.opacity = proporcao < 0.5 ? 1 : 1 - (proporcao - 0.5) / 0.5;
        }
      }
    },
    esconderTudo() {
      for (const nuvem of nuvens) {
        nuvem.viva = false;
        for (const bolota of nuvem.bolotas) bolota.sprite.visible = false;
      }
    },
  };
}
