// Nuvens dos mapas de missão (versão 0.20.13, decisão do dono): desenhos em SVG (de blocos desde a 1.1.10, sem
// contorno, com a barriga mais escura) que nascem pequenos lá no horizonte e VOAM NA DIREÇÃO DA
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
import { criarTexturaDoSvg, criarSorteio } from './texturasDoRelevo.js';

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

const VARIACOES_DO_DESENHO = 5;
const GEOMETRIA_DA_NUVEM = new THREE.PlaneGeometry(1, 1);
const texturasDasNuvens = [];

// Uma nuvem em SVG (256 x 128), montada com peças quadradas que se encaixam (versão 1.1.10, pedido do dono): pontas e
// topos com a quina redonda, meios inteiros e cantos de dentro preenchidos; xadrez de leve e a barriga mais escura.
// A semente sorteia a altura de cada coluna.
const PECA = 28; // pontos
const COLUNAS = 8;
const QUINA = 13;
const CANTO_DE_DENTRO = 9;
function montarSvgDaNuvem(semente) {
  const sorteio = criarSorteio(semente);
  const maisAlta = 2 + Math.floor(sorteio() * 4);
  const alturas = Array.from({ length: COLUNAS }, (_, i) => {
    if (i === 0 || i === COLUNAS - 1) return 1;
    return Math.max(1, Math.min(3, Math.round(3.4 - Math.abs(i - maisAlta) * 0.75 - sorteio() * 0.9)));
  });
  const tem = (coluna, linha) => linha >= 0 && linha < (alturas[coluna] ?? 0); // linha 0: a de baixo
  const pecas = [];
  const cantos = [];
  const claras = [];
  for (let coluna = 0; coluna < COLUNAS; coluna++) {
    for (let linha = 0; linha < 3; linha++) {
      const [x, y] = [16 + coluna * PECA, 116 - (linha + 1) * PECA];
      if (!tem(coluna, linha)) {
        // Um canto de dentro: embaixo e de um lado há peça
        for (const lado of [-1, 1]) {
          if (!tem(coluna, linha - 1) || !tem(coluna + lado, linha)) continue;
          const [quinaX, quinaY] = [lado < 0 ? x : x + PECA, y + PECA];
          cantos.push(`<path d="M${quinaX} ${quinaY + 1}V${quinaY - CANTO_DE_DENTRO}Q${quinaX} ${quinaY} ${quinaX - lado * CANTO_DE_DENTRO} ${quinaY}V${quinaY + 1}Z"/>`);
        }
        continue;
      }
      const lerQuina = (ladoX, ladoY) => (tem(coluna + ladoX, linha) || tem(coluna, linha + ladoY) ? 0 : QUINA);
      const [a, b, c, d] = [lerQuina(-1, 1), lerQuina(1, 1), lerQuina(1, -1), lerQuina(-1, -1)];
      // Meio ponto a mais para cada lado: sem risco entre as peças
      const [x0, y0, x1, y1] = [x - 0.5, y - 0.5, x + PECA + 0.5, y + PECA + 0.5];
      const desenho = `<path d="M${x0 + a} ${y0}H${x1 - b}Q${x1} ${y0} ${x1} ${y0 + b}V${y1 - c}Q${x1} ${y1} ${x1 - c} ${y1}H${x0 + d}Q${x0} ${y1} ${x0} ${y1 - d}V${y0 + a}Q${x0} ${y0} ${x0 + a} ${y0}Z"/>`;
      pecas.push(desenho);
      if ((coluna + linha) % 2) claras.push(desenho);
    }
  }
  const forma = pecas.join('') + cantos.join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128" viewBox="0 0 256 128">
    <defs><clipPath id="corte">${forma}</clipPath></defs>
    <g fill="#c9cfe0">${forma}</g>
    <g clip-path="url(#corte)"><g transform="translate(0 -9)"><g fill="#ffffff">${forma}</g><g fill="#eef2fb">${claras.join('')}</g></g></g>
  </svg>`;
}

function prepararTexturas() {
  if (texturasDasNuvens.length) return;
  for (let i = 0; i < VARIACOES_DO_DESENHO; i++) texturasDasNuvens.push(criarTexturaDoSvg(montarSvgDaNuvem(301 + i * 17), false, 256, 128));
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
