// Nuvens dos mapas de missão (versão 0.20.13, decisão do dono): desenhos em SVG (fofos, sem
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

const VARIACOES_DO_DESENHO = 3;
const GEOMETRIA_DA_NUVEM = new THREE.PlaneGeometry(1, 1);
const texturasDasNuvens = [];

// Uma nuvem fofa em SVG (256 x 128): bolas brancas por cima, barriga achatada um pouco mais
// escura e um brilho claro no alto. A semente muda o formato.
function montarSvgDaNuvem(semente) {
  const sorteio = criarSorteio(semente);
  const quantidadeDeBolas = 5 + Math.floor(sorteio() * 3);
  const bolas = [];
  for (let i = 0; i < quantidadeDeBolas; i++) {
    const posicao = (i + 0.5) / quantidadeDeBolas;
    const meio = 1 - Math.abs(posicao - 0.5) * 2; // bolas maiores no meio
    const raio = 18 + meio * 26 + sorteio() * 10;
    bolas.push({ x: 34 + posicao * 188 + (sorteio() - 0.5) * 12, y: 92 - raio * 0.55 - sorteio() * 8, raio });
  }
  const circulos = (deslocamentoY, encolher) => bolas
    .map((bola) => `<circle cx="${bola.x.toFixed(1)}" cy="${(bola.y + deslocamentoY).toFixed(1)}" r="${(bola.raio * encolher).toFixed(1)}"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128" viewBox="0 0 256 128">
    <defs><clipPath id="corte"><rect x="0" y="0" width="256" height="104"/></clipPath></defs>
    <g clip-path="url(#corte)">
      <g fill="#c9cfe0">${circulos(4, 1)}<rect x="30" y="78" width="196" height="26" rx="13"/></g>
      <g fill="#ffffff">${circulos(-2, 0.94)}</g>
      <g fill="#ffffff" opacity="0.6">${circulos(-8, 0.55)}</g>
    </g>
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
