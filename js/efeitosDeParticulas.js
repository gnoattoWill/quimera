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
    aneis.push({ malha, idade: 0, tamanho: 1 });
  }
  let proximo = 0;
  return {
    colocarNaCena(cena) {
      for (const anel of aneis) {
        anel.malha.visible = false;
        cena.add(anel.malha);
      }
    },
    // tamanho: quantas vezes maior (versão 1.0.63)
    emitir(x, y, z, tamanho = 1) {
      const anel = aneis[proximo];
      proximo = (proximo + 1) % aneis.length;
      anel.idade = 0;
      anel.tamanho = tamanho;
      anel.malha.position.set(x, y + ALTURA_DO_ANEL, z);
      anel.malha.rotation.y = Math.random() * Math.PI * 2;
      anel.malha.scale.setScalar(tamanhoInicial * tamanho);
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
        anel.malha.scale.setScalar((tamanhoInicial + (tamanhoFinal - tamanhoInicial) * abertura) * anel.tamanho);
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

// ---------- Splash em pé (versão 1.0.16, pedido do dono: "faça um sprite de splash quando mobs e
// o personagem caem na água") ----------
// Uma coroa d'água desenhada (sprite de pé, sempre de frente para a câmera) que pula da água,
// sobe e cai de volta, e gotas que voam em arco. Vai junto com o anel de espuma.
const QUANTIDADE_DE_SPLASHES = 10; // versão 1.0.63: uma onda grande solta mais de 6 de uma vez
const GOTAS_POR_SPLASH = 9;
const VIDA_DA_COROA = 1.1; // segundos
const LARGURA_DA_COROA = 2.2; // metros, no fim (tamanho 1)
const ALTURA_DA_COROA = 2; // metros, no alto do pulo
const TAMANHO_DA_GOTA = 0.28; // metros
const GRAVIDADE_DAS_GOTAS = 14; // m/s²
const COR_DA_BORDA_DA_AGUA = '#2f86c8';

// Coroa d'água: corpo branco-azulado com pontas para cima e uma gotinha em cima de cada ponta
function desenharCoroaDeAgua(contexto, tamanho) {
  const pontas = [[0.08, 0.5], [0.24, 0.18], [0.38, 0.4], [0.5, 0.06], [0.62, 0.4], [0.76, 0.16], [0.92, 0.5]];
  const vales = [0.62, 0.55, 0.62, 0.55, 0.62, 0.55];
  contexto.lineWidth = tamanho * 0.03;
  contexto.lineJoin = 'round';
  contexto.strokeStyle = COR_DA_BORDA_DA_AGUA;
  const degrade = contexto.createLinearGradient(0, 0, 0, tamanho);
  degrade.addColorStop(0, '#ffffff');
  degrade.addColorStop(0.7, '#bfe9ff');
  degrade.addColorStop(1, '#7cc8f0');
  contexto.fillStyle = degrade;
  contexto.beginPath();
  contexto.moveTo(tamanho * 0.02, tamanho * 0.98);
  for (let i = 0; i < pontas.length; i++) {
    contexto.lineTo(tamanho * pontas[i][0], tamanho * pontas[i][1]);
    if (i < vales.length) contexto.lineTo(tamanho * (pontas[i][0] + pontas[i + 1][0]) / 2, tamanho * vales[i]);
  }
  contexto.lineTo(tamanho * 0.98, tamanho * 0.98);
  contexto.closePath();
  contexto.fill();
  contexto.stroke();
  // Gotinhas soltas em cima das pontas mais altas
  for (const [x, y] of [pontas[1], pontas[3], pontas[5]]) {
    contexto.beginPath();
    contexto.arc(tamanho * x, tamanho * (y - 0.09), tamanho * 0.04, 0, Math.PI * 2);
    contexto.fill();
    contexto.stroke();
  }
}

// Gota: bolinha branca com borda azul e um brilho
function desenharGota(contexto, tamanho) {
  const meio = tamanho / 2;
  contexto.fillStyle = '#e8f8ff';
  contexto.strokeStyle = COR_DA_BORDA_DA_AGUA;
  contexto.lineWidth = tamanho * 0.1;
  contexto.beginPath();
  contexto.arc(meio, meio, meio * 0.75, 0, Math.PI * 2);
  contexto.fill();
  contexto.stroke();
  contexto.fillStyle = '#ffffff';
  contexto.beginPath();
  contexto.arc(meio * 0.75, meio * 0.7, meio * 0.2, 0, Math.PI * 2);
  contexto.fill();
}

// emitir(x, y, z, tamanho): uma coroa e as gotas (y = altura da água; tamanho 1 = um mob)
function criarSplashesEmPe() {
  const texturaDaCoroa = criarTexturaDesenhada(128, desenharCoroaDeAgua);
  const texturaDaGota = criarTexturaDesenhada(32, desenharGota);
  const splashes = [];
  for (let i = 0; i < QUANTIDADE_DE_SPLASHES; i++) {
    const coroa = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaDaCoroa, transparent: true, depthWrite: false }));
    coroa.center.set(0.5, 0); // cresce a partir da água
    coroa.visible = false;
    coroa.renderOrder = 3;
    const gotas = [];
    for (let j = 0; j < GOTAS_POR_SPLASH; j++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaDaGota, transparent: true, depthWrite: false }));
      sprite.visible = false;
      sprite.renderOrder = 3;
      gotas.push({ sprite, x: 0, y: 0, z: 0, velocidadeX: 0, velocidadeY: 0, velocidadeZ: 0 });
    }
    splashes.push({ coroa, gotas, idade: 0, x: 0, y: 0, z: 0, tamanho: 1, viva: false });
  }
  let proximo = 0;
  return {
    colocarNaCena(cena) {
      for (const splash of splashes) {
        splash.viva = false;
        splash.coroa.visible = false;
        cena.add(splash.coroa);
        for (const gota of splash.gotas) {
          gota.sprite.visible = false;
          cena.add(gota.sprite);
        }
      }
    },
    emitir(x, y, z, tamanho = 1) {
      const splash = splashes[proximo];
      proximo = (proximo + 1) % splashes.length;
      splash.idade = 0;
      splash.x = x;
      splash.y = y;
      splash.z = z;
      splash.tamanho = tamanho;
      splash.viva = true;
      splash.gotas.forEach((gota, indice) => {
        const angulo = (indice / GOTAS_POR_SPLASH) * Math.PI * 2 + Math.random() * 0.6;
        const espalhar = (1 + Math.random() * 1.2) * tamanho;
        gota.x = x;
        gota.y = y + 0.2 * tamanho;
        gota.z = z;
        gota.velocidadeX = Math.sin(angulo) * espalhar;
        gota.velocidadeZ = Math.cos(angulo) * espalhar;
        gota.velocidadeY = (4 + Math.random() * 2.5) * Math.sqrt(tamanho);
        gota.sprite.scale.setScalar(TAMANHO_DA_GOTA * tamanho * (0.7 + Math.random() * 0.6));
        gota.sprite.visible = true;
      });
    },
    atualizar(segundos) {
      for (const splash of splashes) {
        if (!splash.viva) continue;
        splash.idade += segundos;
        const quedaDaCurvatura = medirQuedaDaCurvatura(splash.x, splash.z);
        // Coroa: pula da água (sobe e desce como meia volta de seno), abrindo para os lados
        const proporcao = splash.idade / VIDA_DA_COROA;
        const coroa = splash.coroa;
        coroa.visible = proporcao < 1;
        if (coroa.visible) {
          const abertura = 1 - (1 - proporcao) * (1 - proporcao);
          coroa.position.set(splash.x, splash.y - quedaDaCurvatura, splash.z);
          coroa.scale.set(
            LARGURA_DA_COROA * splash.tamanho * (0.45 + 0.55 * abertura),
            Math.max(0.01, ALTURA_DA_COROA * splash.tamanho * Math.sin(Math.PI * Math.min(1, proporcao * 1.1))),
            1,
          );
          coroa.material.opacity = proporcao < 0.6 ? 1 : 1 - (proporcao - 0.6) / 0.4;
        }
        // Gotas: voam em arco e somem ao voltar para a água
        let algumaNoAr = coroa.visible;
        for (const gota of splash.gotas) {
          if (!gota.sprite.visible) continue;
          gota.velocidadeY -= GRAVIDADE_DAS_GOTAS * segundos;
          gota.x += gota.velocidadeX * segundos;
          gota.y += gota.velocidadeY * segundos;
          gota.z += gota.velocidadeZ * segundos;
          if (gota.y < splash.y && gota.velocidadeY < 0) {
            gota.sprite.visible = false;
            continue;
          }
          gota.sprite.position.set(gota.x, gota.y - quedaDaCurvatura, gota.z);
          algumaNoAr = true;
        }
        if (!algumaNoAr) splash.viva = false;
      }
    },
    esconderTudo() {
      for (const splash of splashes) {
        splash.viva = false;
        splash.coroa.visible = false;
        for (const gota of splash.gotas) gota.sprite.visible = false;
      }
    },
  };
}

// emitir(x, y, z, tamanho): espirro d'água (y = altura da água): o anel de espuma deitado na
// água (versão 1.0.11) e, desde a 1.0.16, a coroa e as gotas em pé (criarSplashesEmPe)
export function criarEspirrosDeAgua() {
  const aneis = criarAneisNoChao({
    quantidade: 10, vida: 1, tamanhoInicial: 0.4, tamanhoFinal: 2.6,
    textura: criarTexturaDesenhada(64, desenharEspuma),
  });
  const splashes = criarSplashesEmPe();
  return {
    colocarNaCena(cena) {
      aneis.colocarNaCena(cena);
      splashes.colocarNaCena(cena);
    },
    emitir(x, y, z, tamanho = 1) {
      aneis.emitir(x, y, z, Math.max(1, tamanho));
      splashes.emitir(x, y, z, tamanho);
    },
    atualizar(segundos) {
      aneis.atualizar(segundos);
      splashes.atualizar(segundos);
    },
    esconderTudo() {
      aneis.esconderTudo();
      splashes.esconderTudo();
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
