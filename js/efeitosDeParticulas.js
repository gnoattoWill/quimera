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
const QUANTIDADE_DE_RESPINGOS = 16; // 16 desde a 0.20.12 (cachoeiras também soltam)
const VIDA_DO_RESPINGO = 0.45; // segundos
const LARGURA_DO_RESPINGO = 1.05; // metros (mais largo na versão 0.20.11)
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

// Respingo (splash), versão 0.20.11 (decisão do dono): a coroa pontuda de antes (3 pontas;
// sem as gotas soltas desde a 0.20.12), agora em SVG com bordas lisas, sem contorno e no mesmo tom turquesa da água
// rasa (agua.js); um tom mais claro por dentro e um brilho no meio dão volume. Mais larga que a
// da 0.20.10, com a mesma altura. Desenho com o pé embaixo, no meio (o pé fica na água).
const COR_DO_RESPINGO = '#6ee0cc'; // a da água rasa (COR_DA_AGUA_RASA em agua.js)
const COR_DE_DENTRO_DO_RESPINGO = '#a8f0e2';
const COR_DO_BRILHO_DO_RESPINGO = '#e8fff8';
function montarSvgDoRespingo() {
  // Coroa: 3 pontas (esquerda, meio e direita), com a base larga
  const coroa = 'M10 98 Q12 62 2 40 Q24 52 31 64 Q35 30 50 12 Q65 30 69 64 Q76 52 98 40 Q88 62 90 98 Z';
  // Miolo mais claro, um pouco menor, para dar volume
  const miolo = 'M24 98 Q24 76 18 62 Q30 68 35 78 Q40 46 50 32 Q60 46 65 78 Q70 68 82 62 Q76 76 76 98 Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <path d="${coroa}" fill="${COR_DO_RESPINGO}"/>
    <path d="${miolo}" fill="${COR_DE_DENTRO_DO_RESPINGO}"/>
    <path d="M46 86 Q46 58 50 40" stroke="${COR_DO_BRILHO_DO_RESPINGO}" stroke-width="4" stroke-linecap="round" fill="none"/>
  </svg>`;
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
    // De noite o respingo escurece junto com a água (cicloDoDia.js)
    definirLuz(cor) {
      for (const respingo of respingos) respingo.sprite.material.color.copy(cor);
    },
    esconderTudo() {
      for (const respingo of respingos) respingo.sprite.visible = false;
    },
  };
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

// emitir(x, y, z, tamanho): uma nuvem nos pés de quem aparece ou some (tamanho: 1 = um mob)
export function criarNuvensDeFumaca() {
  const textura = criarTexturaDesenhada(64, desenharBolotaDeFumaca);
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
