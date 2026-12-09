// Efeitos pequenos de partículas na missão (sprites: imagens 2D que ficam sempre de frente
// para a câmera):
// - Pisadas na água rasa: anéis de água (só os círculos) que abrem e somem na superfície da
//   água onde o pé pisou, e um respingo (splash) que sobe e cai (versão 0.19.13).
// - Ondas de impacto: anel de poeira grande que abre no chão onde o ataque aéreo bateu.
// Cada efeito tem uma "piscina" fixa de peças criadas uma vez só (nada é criado no loop):
// emitir pega uma peça livre (ou a mais velha) e atualizar anima todas as que estão no ar.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo, medirQuedaDaCurvatura } from './curvatura.js';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_PISADAS = 14;
const VIDA_DA_PISADA = 0.7; // segundos
const TAMANHO_INICIAL_DA_PISADA = 0.35; // metros
const TAMANHO_FINAL_DA_PISADA = 1.1;
const ALTURA_DA_PISADA = 0.03; // um pouco acima da água, para não piscar
const QUANTIDADE_DE_RESPINGOS = 10;
const VIDA_DO_RESPINGO = 0.45; // segundos
const LARGURA_DO_RESPINGO = 0.75; // metros
const ALTURA_MAXIMA_DO_RESPINGO = 0.9; // no ponto mais alto (no meio da vida)
const SUBIDA_DO_RESPINGO = 0.12; // o respingo inteiro sobe um pouco enquanto vive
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

// Pisada: dois anéis de água, um dentro do outro (sem os pontinhos em volta)
function desenharPisada(contexto, tamanho) {
  const meio = tamanho / 2;
  contexto.strokeStyle = 'rgba(225, 250, 245, 0.95)';
  contexto.lineWidth = tamanho * 0.07;
  contexto.beginPath();
  contexto.arc(meio, meio, meio * 0.78, 0, Math.PI * 2);
  contexto.stroke();
  contexto.lineWidth = tamanho * 0.045;
  contexto.beginPath();
  contexto.arc(meio, meio, meio * 0.45, 0, Math.PI * 2);
  contexto.stroke();
}

// Respingo (splash), cartunesco como o resto: coroa de água com 3 pontas e 2 gotas soltas em
// cima, cor clara com contorno escuro grosso. Desenho com o pé embaixo, no meio.
function desenharRespingo(contexto, tamanho) {
  const escala = tamanho / 100;
  const caminhar = () => {
    contexto.beginPath();
    contexto.moveTo(12 * escala, 98 * escala);
    contexto.quadraticCurveTo(14 * escala, 60 * escala, 4 * escala, 40 * escala); // ponta da esquerda
    contexto.quadraticCurveTo(26 * escala, 52 * escala, 32 * escala, 64 * escala);
    contexto.quadraticCurveTo(36 * escala, 30 * escala, 50 * escala, 14 * escala); // ponta do meio
    contexto.quadraticCurveTo(64 * escala, 30 * escala, 68 * escala, 64 * escala);
    contexto.quadraticCurveTo(74 * escala, 52 * escala, 96 * escala, 40 * escala); // ponta da direita
    contexto.quadraticCurveTo(86 * escala, 60 * escala, 88 * escala, 98 * escala);
    contexto.closePath();
  };
  contexto.lineJoin = 'round';
  contexto.lineWidth = 7 * escala;
  contexto.strokeStyle = 'rgb(28, 70, 76)';
  contexto.fillStyle = 'rgb(205, 245, 238)';
  caminhar();
  contexto.stroke();
  contexto.fill();
  // Brilho branco no meio
  contexto.strokeStyle = 'rgb(255, 255, 255)';
  contexto.lineWidth = 4 * escala;
  contexto.lineCap = 'round';
  contexto.beginPath();
  contexto.moveTo(44 * escala, 80 * escala);
  contexto.quadraticCurveTo(44 * escala, 50 * escala, 50 * escala, 34 * escala);
  contexto.stroke();
  // Gotas soltas
  for (const [x, y, raio] of [[28, 16, 6], [74, 10, 5]]) {
    contexto.beginPath();
    contexto.arc(x * escala, y * escala, raio * escala, 0, Math.PI * 2);
    contexto.lineWidth = 3.5 * escala;
    contexto.strokeStyle = 'rgb(28, 70, 76)';
    contexto.stroke();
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

// Anéis deitados no chão que abrem e somem (pisadas na água e ondas de impacto)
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

// Respingos (splash) na água rasa: emitir(x, y, z) faz um respingo subir da superfície da água
// e cair, sumindo. São sprites (sempre de frente para a câmera), com o pé na água.
export function criarRespingosNaAgua() {
  const textura = criarTexturaDesenhada(128, desenharRespingo);
  const respingos = [];
  for (let i = 0; i < QUANTIDADE_DE_RESPINGOS; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
    sprite.center.set(0.5, 0); // o pé do desenho fica na água
    sprite.visible = false;
    sprite.renderOrder = 3;
    respingos.push({ sprite, idade: 0, alturaInicial: 0, espelhado: false });
  }
  let proximo = 0;
  return {
    colocarNaCena(cena) {
      for (const respingo of respingos) {
        respingo.sprite.visible = false;
        cena.add(respingo.sprite);
      }
    },
    emitir(x, y, z) {
      const respingo = respingos[proximo];
      proximo = (proximo + 1) % respingos.length;
      respingo.idade = 0;
      respingo.alturaInicial = y;
      respingo.espelhado = !respingo.espelhado; // um para cada lado: não fica repetitivo
      respingo.sprite.position.set(x, y, z);
      respingo.sprite.scale.set(0.001, 0.001, 1);
      respingo.sprite.material.opacity = 1;
      respingo.sprite.visible = true;
    },
    atualizar(segundos) {
      for (const respingo of respingos) {
        if (!respingo.sprite.visible) continue;
        respingo.idade += segundos;
        const proporcao = respingo.idade / VIDA_DO_RESPINGO;
        if (proporcao >= 1) {
          respingo.sprite.visible = false;
          continue;
        }
        // Sobe rápido até o meio da vida e depois baixa; vai abrindo para os lados e sumindo no fim
        const altura = Math.sin(Math.PI * Math.min(1, proporcao * 1.15)) * ALTURA_MAXIMA_DO_RESPINGO;
        const largura = LARGURA_DO_RESPINGO * (0.55 + 0.45 * Math.min(1, proporcao * 2));
        respingo.sprite.scale.set(respingo.espelhado ? -largura : largura, Math.max(0.001, altura), 1);
        // O sprite não passa pelo shader curvado: desce aqui o mesmo que o chão desce ali
        const { x, z } = respingo.sprite.position;
        respingo.sprite.position.y = respingo.alturaInicial + SUBIDA_DO_RESPINGO * proporcao - medirQuedaDaCurvatura(x, z);
        respingo.sprite.material.opacity = proporcao < 0.6 ? 1 : 1 - (proporcao - 0.6) / 0.4;
      }
    },
    esconderTudo() {
      for (const respingo of respingos) respingo.sprite.visible = false;
    },
  };
}
