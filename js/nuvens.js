// Nuvens dos mapas de missão (versão 0.20.13, decisão do dono): desenhos fofos, sem
// contorno, com volume e a barriga mais escura (pintados aqui; em SVG até a 1.1.39), que nascem pequenos lá no horizonte e VOAM NA DIREÇÃO DA
// TELA: chegam mais perto, crescem, sobem na tela e somem por cima da câmera. Depois renascem
// lá no fundo, num lugar sorteado.
// - Cada nuvem é um quadrado com a imagem, sempre virado para a câmera. A posição é medida a
//   partir da câmera (para a frente dela, para o lado e para cima), então elas vêm sempre na
//   direção da tela, para onde quer que a câmera esteja virada.
// - Sem neblina e sem gravar profundidade: morros e árvores na frente tapam a nuvem; a nuvem não
//   tapa nada (desde a versão 1.0.40 ela é desenhada na profundidade máxima: as de perto passavam na
//   frente da cabeça do Kraken).
// - Nas ilhas tropicais (versão 1.0.7) são brancas; sempre de dia (o ciclo do dia saiu).
// Uso: criarNuvens(nomeDoCeu) → { malhas, reiniciar(), atualizar(segundos) }.
import * as THREE from 'three';
import { criarSorteio } from './texturasDoRelevo.js';
import { obterRuido } from './texturaDeRuido.js';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_NUVENS = 7;
const DISTANCIA_DE_LONGE = 46; // metros na frente da câmera onde a nuvem nasce (a câmera vê até 60)
const DISTANCIA_DE_PERTO = 6; // onde ela some (já passou por cima da tela)
const VELOCIDADE_MINIMA = 2.2; // metros por segundo na direção da tela
const VELOCIDADE_MAXIMA = 3.4;
// Ângulo (graus, acima da linha reta) da nuvem vista da câmera: começa logo acima do horizonte
// curvado (que fica perto de -27°) e sobe até passar do topo da tela (perto de -6°)
const ANGULO_DE_LONGE = -23;
const ANGULO_DE_PERTO = 4;
const LADO_MAXIMO = 15; // metros para o lado, para a esquerda ou a direita
const LARGURA_MINIMA = 9; // metros
const LARGURA_MAXIMA = 15;
const PARTE_QUE_APARECE = 0.18; // a nuvem aparece aos poucos no começo do caminho...
const PARTE_QUE_SOME = 0.2; // ...e some aos poucos no fim
const OPACIDADE_MAXIMA = 0.92;
// Cor das nuvens de dia em cada bioma (multiplica o desenho branco)
const COR_DE_DIA_DAS_NUVENS = { neutro: 0xc8a090, tropical: 0xffffff }; // tropical: brancas (versão 1.0.7)
// =========================================

const VARIACOES_DO_DESENHO = 3;
const REALISMO = 0.75; // 0 = bolas lisas com três tons de borda nítida; 1 = tufos, luz macia e a beirada esfiapada
const GEOMETRIA_DA_NUVEM = new THREE.PlaneGeometry(1, 1);
const texturasDasNuvens = [];

const [LARGURA_DO_DESENHO, ALTURA_DO_DESENHO] = [256, 128]; // pontos
const ALISAR = Math.round(6 - 4 * REALISMO); // pontos
const BARRIGA = 104; // onde a nuvem é achatada embaixo (as medidas dela são de um quadro de 256 x 128)
const SOMBRA = [168, 184, 216];
const MEIO_TOM = [214, 224, 242];
const LUZ = [255, 255, 255];

// Troca cada ponto pela média dos vizinhos (passo 1: na linha; passo LARGURA: na coluna)
function alisar(valores, passo, alcance) {
  const copia = valores.slice();
  for (let i = 0; i < valores.length; i++) {
    let soma = 0;
    for (let j = -alcance; j <= alcance; j++) soma += copia[i + j * passo] || 0;
    valores[i] = soma / (alcance * 2 + 1);
  }
}

// Uma nuvem fofa, pintada uma vez ao abrir o jogo: as mesmas bolas de sempre viram um relevo, e a luz vem do alto, da
// esquerda (versão 1.1.40, pedido do dono)
function pintarNuvem(semente) {
  const sorteio = criarSorteio(semente);
  const quantidadeDeBolas = 5 + Math.floor(sorteio() * 3);
  const bolas = [];
  for (let i = 0; i < quantidadeDeBolas; i++) {
    const posicao = (i + 0.5) / quantidadeDeBolas;
    const meio = 1 - Math.abs(posicao - 0.5) * 2; // bolas maiores no meio
    const raio = 18 + meio * 26 + sorteio() * 10;
    bolas.push({ x: 34 + posicao * 188 + (sorteio() - 0.5) * 12, y: 92 - raio * 0.55 - sorteio() * 8, raio, frente: 0 });
  }
  // Tufos: bolas menores espalhadas por cima das grandes
  for (const bola of bolas.slice()) {
    for (let i = 0; i < Math.round(16 * REALISMO); i++) {
      const angulo = Math.PI * (-0.05 + 1.1 * sorteio());
      const longe = bola.raio * (0.35 + 0.6 * sorteio());
      bolas.push({ x: bola.x + Math.cos(angulo) * longe, y: bola.y - Math.sin(angulo) * longe * 0.9, raio: bola.raio * (0.16 + 0.34 * sorteio() ** 2), frente: Math.sqrt(bola.raio ** 2 - longe ** 2) * 0.85 });
    }
  }
  const ruido = obterRuido().image.data;
  const lerRuido = (x, y) => ruido[((Math.floor(y) & 127) * 128 + (Math.floor(x) & 127)) * 4] / 255 - 0.5;
  const relevo = new Float32Array(LARGURA_DO_DESENHO * ALTURA_DO_DESENHO);
  const beirada = new Float32Array(relevo.length); // pontos do quadro até o lado de fora
  const escala = 256 / LARGURA_DO_DESENHO;
  for (let linha = 0; linha < ALTURA_DO_DESENHO; linha++) {
    for (let coluna = 0; coluna < LARGURA_DO_DESENHO; coluna++) {
      const y = linha * escala;
      const naTela = coluna * escala;
      const tremida = (lerRuido(naTela * 1.1 + semente, y * 1.1) * 9 + lerRuido(naTela * 3.1, y * 3.1 + semente) * 7) * REALISMO;
      // Entorta o desenho, para as bolas não saírem redondas demais
      const x = naTela + lerRuido(naTela * 0.7 + 40, y * 0.7) * 26 * REALISMO;
      const yTorto = y + lerRuido(naTela * 0.7, y * 0.7 + 70) * 22 * REALISMO;
      let [alto, dentro] = [0, -99];
      for (const bola of bolas) {
        const [ateX, ateY] = [x - bola.x, yTorto - bola.y];
        const falta = bola.raio * bola.raio - ateX * ateX - ateY * ateY;
        if (falta < -bola.raio * 24) continue; // longe demais para contar
        dentro = Math.max(dentro, bola.raio - Math.sqrt(bola.raio * bola.raio - falta));
        if (falta > 0) alto = Math.max(alto, bola.frente + Math.sqrt(falta));
      }
      const i = linha * LARGURA_DO_DESENHO + coluna;
      relevo[i] = alto + tremida * 0.5;
      beirada[i] = Math.min(dentro, BARRIGA - y) + tremida;
    }
  }
  // Alisa o relevo: sem isso sobram vincos onde uma bola encontra a outra
  for (let vez = 0; vez < 3; vez++) {
    alisar(relevo, 1, ALISAR);
    alisar(relevo, LARGURA_DO_DESENHO, ALISAR);
  }
  const pontos = new Uint8Array(relevo.length * 4);
  const degrau = (a, b, valor, macio) => {
    const metade = Math.max(((b - a) / 2) * macio, 0.012);
    return THREE.MathUtils.smoothstep(valor, (a + b) / 2 - metade, (a + b) / 2 + metade);
  };
  const macio = 0.1 + 0.9 * REALISMO;
  const passo = 1;
  for (let linha = 0; linha < ALTURA_DO_DESENHO; linha++) {
    for (let coluna = 0; coluna < LARGURA_DO_DESENHO; coluna++) {
      const ler = (maisX, maisY) => relevo[Math.min(ALTURA_DO_DESENHO - 1, Math.max(0, linha + maisY)) * LARGURA_DO_DESENHO + Math.min(LARGURA_DO_DESENHO - 1, Math.max(0, coluna + maisX))];
      const paraX = (ler(-passo, 0) - ler(passo, 0)) / (passo * 2 * escala);
      const paraY = (ler(0, passo) - ler(0, -passo)) / (passo * 2 * escala); // para cima
      const tamanho = Math.hypot(paraX, paraY, 1);
      const paraBaixo = (linha * escala) / BARRIGA; // 1 = na barriga
      const claridade = ((paraX * -0.4 + paraY * 0.62 + 0.68) / tamanho) * (0.45 + 0.15 * REALISMO) + 0.92 - paraBaixo * 0.88;
      const [doMeio, daLuz] = [degrau(0.05, 0.5, claridade, macio), degrau(0.4, 0.95, claridade, macio)];
      const i = linha * LARGURA_DO_DESENHO + coluna;
      const noQuadro = ((ALTURA_DO_DESENHO - 1 - linha) * LARGURA_DO_DESENHO + coluna) * 4; // a imagem começa por baixo
      for (let canal = 0; canal < 3; canal++) {
        const sombra = SOMBRA[canal] + (MEIO_TOM[canal] - SOMBRA[canal]) * doMeio;
        pontos[noQuadro + canal] = sombra + (LUZ[canal] - sombra) * daLuz;
      }
      pontos[noQuadro + 3] = 255 * THREE.MathUtils.smoothstep(beirada[i], 0, 1 + 11 * REALISMO ** 1.5);
    }
  }
  const textura = new THREE.DataTexture(pontos, LARGURA_DO_DESENHO, ALTURA_DO_DESENHO);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.needsUpdate = true;
  return textura;
}

function prepararTexturas() {
  if (texturasDasNuvens.length) return;
  for (let i = 0; i < VARIACOES_DO_DESENHO; i++) texturasDasNuvens.push(pintarNuvem(301 + i * 17));
}

// Vetores reaproveitados (nada é criado durante o jogo)
const frenteDaCamera = new THREE.Vector3();
const ladoDaCamera = new THREE.Vector3();

export function criarNuvens(nomeDoCeu) {
  prepararTexturas();
  const sorteio = Math.random;
  const corDeDia = new THREE.Color(COR_DE_DIA_DAS_NUVENS[nomeDoCeu] ?? 0xffffff);
  const tangenteDeLonge = Math.tan(THREE.MathUtils.degToRad(ANGULO_DE_LONGE));
  const tangenteDePerto = Math.tan(THREE.MathUtils.degToRad(ANGULO_DE_PERTO));

  const nuvens = [];
  for (let i = 0; i < QUANTIDADE_DE_NUVENS; i++) {
    const material = new THREE.MeshBasicMaterial({
      map: texturasDasNuvens[i % VARIACOES_DO_DESENHO], color: corDeDia, transparent: true, opacity: 0,
      fog: false, depthWrite: false,
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z = gl_Position.w * 0.99999;');
    };
    const malha = new THREE.Mesh(GEOMETRIA_DA_NUVEM, material);
    malha.frustumCulled = false; // a posição só é calculada na hora de desenhar
    malha.renderOrder = -5;
    const nuvem = { malha, distancia: 0, lado: 0, velocidade: 0, largura: 0 };
    // Na hora de desenhar: coloca a nuvem na frente da câmera e vira para ela
    malha.onBeforeRender = (renderizador, cena, camera) => {
      camera.getWorldDirection(frenteDaCamera);
      frenteDaCamera.y = 0;
      frenteDaCamera.normalize();
      ladoDaCamera.set(-frenteDaCamera.z, 0, frenteDaCamera.x);
      const caminho = (DISTANCIA_DE_LONGE - nuvem.distancia) / (DISTANCIA_DE_LONGE - DISTANCIA_DE_PERTO);
      const subida = nuvem.distancia * (tangenteDeLonge + (tangenteDePerto - tangenteDeLonge) * caminho);
      malha.position.copy(camera.position)
        .addScaledVector(frenteDaCamera, nuvem.distancia)
        .addScaledVector(ladoDaCamera, nuvem.lado);
      malha.position.y += subida;
      malha.quaternion.copy(camera.quaternion);
      malha.updateMatrixWorld();
    };
    nuvens.push(nuvem);
  }

  // Nuvem nova lá no fundo (comecoDoCaminho: 0 = no horizonte; no começo da missão elas já vêm espalhadas)
  function sortearNuvem(nuvem, comecoDoCaminho) {
    nuvem.distancia = DISTANCIA_DE_LONGE - comecoDoCaminho * (DISTANCIA_DE_LONGE - DISTANCIA_DE_PERTO);
    nuvem.lado = (sorteio() * 2 - 1) * LADO_MAXIMO;
    nuvem.velocidade = VELOCIDADE_MINIMA + sorteio() * (VELOCIDADE_MAXIMA - VELOCIDADE_MINIMA);
    nuvem.largura = LARGURA_MINIMA + sorteio() * (LARGURA_MAXIMA - LARGURA_MINIMA);
    nuvem.malha.scale.set(nuvem.largura * (sorteio() < 0.5 ? -1 : 1), nuvem.largura * 0.5, 1); // às vezes espelhada
  }

  function atualizarOpacidade(nuvem) {
    const caminho = (DISTANCIA_DE_LONGE - nuvem.distancia) / (DISTANCIA_DE_LONGE - DISTANCIA_DE_PERTO);
    const aparecendo = Math.min(1, caminho / PARTE_QUE_APARECE);
    const sumindo = Math.min(1, (1 - caminho) / PARTE_QUE_SOME);
    nuvem.malha.material.opacity = OPACIDADE_MAXIMA * Math.max(0, Math.min(aparecendo, sumindo));
  }

  return {
    malhas: nuvens.map((nuvem) => nuvem.malha),
    // Versão 1.0.21: as nuvens viram nuvens de cinza aos poucos (fracao 0 = cor de dia do bioma)
    misturarCor(outraCor, fracao) {
      for (const nuvem of nuvens) nuvem.malha.material.color.copy(corDeDia).lerp(outraCor, fracao);
    },
    // Começo da missão: nuvens espalhadas pelo caminho, para o céu não começar vazio
    reiniciar() {
      nuvens.forEach((nuvem, indice) => {
        sortearNuvem(nuvem, (indice + sorteio() * 0.6) / QUANTIDADE_DE_NUVENS);
        atualizarOpacidade(nuvem);
      });
    },
    atualizar(segundos) {
      for (const nuvem of nuvens) {
        nuvem.distancia -= nuvem.velocidade * segundos;
        if (nuvem.distancia <= DISTANCIA_DE_PERTO) sortearNuvem(nuvem, 0);
        atualizarOpacidade(nuvem);
      }
    },
  };
}
