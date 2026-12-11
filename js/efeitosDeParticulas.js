// Efeitos pequenos de partículas na missão (sprites: imagens 2D que ficam sempre de frente
// para a câmera):
// - Pisadas na água rasa: um respingo (splash) que sobe e cai (versão 0.19.13). Desde a 0.20.7
//   os anéis da pisada são desenhados pela própria água (agua.js); o respingo pode vir maior
//   quando alguém cai na água.
// - Ondas de impacto: anel de poeira grande que abre no chão onde o ataque aéreo bateu.
// Cada efeito tem uma "piscina" fixa de peças criadas uma vez só (nada é criado no loop):
// emitir pega uma peça livre (ou a mais velha) e atualizar anima todas as que estão no ar.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo, medirQuedaDaCurvatura } from './curvatura.js';
import { criarTexturaDoSvg } from './texturasDoRelevo.js';

// ===== Valores para ajustar testando =====
const ALTURA_DO_ANEL = 0.03; // um pouco acima do chão, para não piscar
const QUANTIDADE_DE_RESPINGOS = 10;
const VIDA_DO_RESPINGO = 0.45; // segundos
const LARGURA_DO_RESPINGO = 0.7; // metros
const ALTURA_MAXIMA_DO_RESPINGO = 0.45; // no ponto mais alto (no meio da vida); metade da de antes (versão 0.20.10)
const SUBIDA_DO_RESPINGO = 0.06; // o respingo inteiro sobe um pouco enquanto vive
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

// Respingo (splash), versão 0.20.10 (decisão do dono): no estilo da água nova (agua.js), em SVG
// com bordas lisas. Línguas de água turquesa abrindo em leque, com borda branca, contorno
// azul-petróleo fino (o mesmo tom escuro da borda da espuma), bolhas brancas na base e gotinhas.
// Desenho com o pé embaixo, no meio (o sprite fica com o pé na água).
const CONTORNO_DA_AGUA = '#2c7a82';
function montarSvgDoRespingo() {
  const formas = [];
  // Línguas de água: [ângulo da ponta (graus, 0 = para cima), comprimento, largura]
  for (const [angulo, comprimento, largura] of [[-62, 34, 13], [-30, 46, 15], [0, 54, 16], [30, 44, 15], [62, 32, 13]]) {
    const radianos = (angulo * Math.PI) / 180;
    const pontaX = 50 + Math.sin(radianos) * comprimento;
    const pontaY = 86 - Math.cos(radianos) * comprimento;
    const ladoX = Math.cos(radianos) * largura / 2;
    const ladoY = Math.sin(radianos) * largura / 2;
    const c = (valor) => valor.toFixed(1);
    formas.push(`<path d="M${c(50 - ladoX)} ${c(86 - ladoY)} Q${c(pontaX - ladoX * 1.3)} ${c(pontaY - ladoY * 1.3 + 8)} ${c(pontaX)} ${c(pontaY)} Q${c(pontaX + ladoX * 1.3)} ${c(pontaY + ladoY * 1.3 + 8)} ${c(50 + ladoX)} ${c(86 + ladoY)} Z" fill="#8fe3d4" stroke="${CONTORNO_DA_AGUA}" stroke-width="2.4" stroke-linejoin="round"/>`);
    // Brilho branco ao longo da língua
    formas.push(`<path d="M${c(50 + Math.sin(radianos) * comprimento * 0.25)} ${c(86 - Math.cos(radianos) * comprimento * 0.25)} L${c(50 + Math.sin(radianos) * comprimento * 0.75)} ${c(86 - Math.cos(radianos) * comprimento * 0.75)}" stroke="white" stroke-width="3" stroke-linecap="round"/>`);
  }
  // Gotinhas soltas acima das pontas
  for (const [x, y, raio] of [[24, 30, 3.2], [50, 18, 3.6], [78, 28, 3], [36, 14, 2.2], [66, 12, 2.4]]) {
    formas.push(`<circle cx="${x}" cy="${y}" r="${raio}" fill="#c8f5ee" stroke="${CONTORNO_DA_AGUA}" stroke-width="1.6"/>`);
  }
  // Bolhas de espuma na base
  for (const [x, raio] of [[22, 7], [34, 9], [50, 10], [66, 9], [78, 7]]) {
    formas.push(`<circle cx="${x}" cy="${92 - raio * 0.3}" r="${raio}" fill="white" stroke="${CONTORNO_DA_AGUA}" stroke-width="2.2"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${formas.join('')}</svg>`;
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

// Respingos (splash) na água rasa: emitir(x, y, z, tamanho) faz um respingo subir da superfície
// da água e cair, sumindo (tamanho: 1 = o de uma pisada). São sprites (sempre de frente para a câmera), com o pé na água.
export function criarRespingosNaAgua() {
  const textura = criarTexturaDoSvg(montarSvgDoRespingo(), false, 128, 128);
  const respingos = [];
  for (let i = 0; i < QUANTIDADE_DE_RESPINGOS; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
    sprite.center.set(0.5, 0); // o pé do desenho fica na água
    sprite.visible = false;
    sprite.renderOrder = 3;
    respingos.push({ sprite, idade: 0, alturaInicial: 0, espelhado: false, tamanho: 1 });
  }
  let proximo = 0;
  return {
    colocarNaCena(cena) {
      for (const respingo of respingos) {
        respingo.sprite.visible = false;
        cena.add(respingo.sprite);
      }
    },
    emitir(x, y, z, tamanho = 1) {
      const respingo = respingos[proximo];
      respingo.tamanho = tamanho;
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
        const altura = Math.sin(Math.PI * Math.min(1, proporcao * 1.15)) * ALTURA_MAXIMA_DO_RESPINGO * respingo.tamanho;
        const largura = LARGURA_DO_RESPINGO * (0.55 + 0.45 * Math.min(1, proporcao * 2)) * respingo.tamanho;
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
