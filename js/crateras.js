// Crateras (versão 1.2.4, pedido do dono: "quando uma parte do terreno é destruída faça uma cratera na textura").
// Onde uma pedra, um coqueiro ou uma coluna quebra (objetosDestrutiveis.js), o bloco do chão onde ele estava fica com um
// buraco pintado: a terra revirada, o fundo escuro e umas rachaduras. Desde a versão 1.2.5 (pedido do dono: "cobrir apenas o
// quadradinho dela") ela preenche esse bloco e nada passa para os vizinhos. Cores planas, as do tema da ilha (MODELAGEM.md 6).
// É só desenho: ninguém tropeça nem cai. Fica até a ilha ser usada de novo, e sobe e afunda com ela.
// As malhas são poucas e reaproveitadas; quebrar só reescreve os pontos de uma.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { acharBloco, TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { MAPA_DE_SOMBRA_DE_2_TONS, COR_DO_CONTORNO } from './personagem.js';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_CRATERAS = 14; // mais que isso, some a mais velha
const TEMPO_ABRINDO = 0.14; // segundos
const LADOS = 16; // múltiplo de 8: tem um ponto em cada quina
const RACHADURAS = 5;
// De fora para dentro: [metros do meio, altura, cor até o próximo anel, se segue o quadrado do bloco]
const ANEIS = [[0.95, 0.056, 'traco', true], [0.9, 0.062, 'borda', true], [0.68, 0.1, 'parede'], [0.44, 0.07, 'fundo'], [0, 0.066]];
const QUINA = 5; // o quadrado arredondado: maior, quina mais viva. Na beira da ilha, a quina do bloco também é redonda
// ========================================
// borda: a terra revirada; parede: o lado de dentro; fundo: o buraco
const CORES_DO_TEMA = {
  tropical: { borda: 0xb48c58, parede: 0x84603c, fundo: 0x4c3624 },
  vulcanica: { borda: 0x8c7078, parede: 0x483844, fundo: 0x1e161e },
  gelo: { borda: 0xf4f4ec, parede: 0x9cc0cc, fundo: 0x4c8098 },
  abismo: { borda: 0x84908c, parede: 0x3c5450, fundo: 0x142420 },
  navio: { borda: 0xc89a62, parede: 0x7a5636, fundo: 0x1c1612 }, // as tábuas arrebentadas
};
CORES_DO_TEMA.lama = CORES_DO_TEMA.tropical;
const TRIANGULOS = LADOS * (2 * (ANEIS.length - 2) + 1) + RACHADURAS;

// O meio do bloco onde o sólido está, na ilha dele
export const acharMeioDaCratera = (solido) => ({ x: acharBloco(solido.x) * TAMANHO_DO_BLOCO, z: acharBloco(solido.z) * TAMANHO_DO_BLOCO });

export function criarCrateras(opcoes) {
  // Sem marcar a profundidade, os avisos, as sombras e as manchas dos golpes aparecem por cima dela
  const material = new THREE.MeshToonMaterial({ vertexColors: true, depthWrite: false, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, side: THREE.DoubleSide });
  if (opcoes.usarCurvatura) aplicarCurvaturaDoMundo(material);
  const crateras = Array.from({ length: QUANTIDADE_DE_CRATERAS }, () => {
    const geometria = new THREE.BufferGeometry();
    for (const nome of ['position', 'normal', 'color']) geometria.setAttribute(nome, new THREE.Float32BufferAttribute(new Float32Array(TRIANGULOS * 9), 3));
    const malha = new THREE.Mesh(geometria, material);
    malha.frustumCulled = false; // a curvatura mexe nos pontos
    malha.renderOrder = 0.5; // depois do chão
    malha.visible = false;
    return { malha, objeto: null, tempo: 0, ordem: 0 };
  });
  let quantasAbriu = 0;
  const cor = new THREE.Color();

  const porPonto = (angulo, metros, altura) => [Math.cos(angulo) * metros, altura, Math.sin(angulo) * metros];
  // Do meio até o quadrado arredondado de meio lado 1, nesse ângulo
  const medirQuadrado = (angulo) => (Math.abs(Math.cos(angulo)) ** QUINA + Math.abs(Math.sin(angulo)) ** QUINA) ** (-1 / QUINA);

  function desenhar({ geometry: geometria }, solido) {
    const cores = { ...CORES_DO_TEMA[solido.tema], traco: COR_DO_CONTORNO };
    const { position, color } = geometria.attributes;
    let lugar = 0;
    const porTriangulo = (a, b, c, nomeDaCor) => {
      cor.set(cores[nomeDaCor]);
      for (const ponto of [a, b, c]) {
        position.setXYZ(lugar, ...ponto);
        color.setXYZ(lugar++, cor.r, cor.g, cor.b);
      }
    };
    const lados = Array.from({ length: LADOS }, (_, i) => ({ angulo: (i / LADOS) * Math.PI * 2, torto: 0.86 + Math.random() * 0.24 }));
    const aneis = ANEIS.map(([metros, altura, , ehQuadrado]) => lados.map(({ angulo, torto }) => porPonto(angulo, metros * (ehQuadrado ? medirQuadrado(angulo) : torto), altura)));
    for (let i = 0; i < ANEIS.length - 1; i++) {
      for (let j = 0; j < LADOS; j++) {
        const k = (j + 1) % LADOS, [fora, dentro] = [aneis[i], aneis[i + 1]];
        porTriangulo(fora[j], dentro[j], fora[k], ANEIS[i][2]);
        if (i < ANEIS.length - 2) porTriangulo(fora[k], dentro[j], dentro[k], ANEIS[i][2]); // o fundo termina num ponto só
      }
    }
    // Por cima da borda, do buraco até perto da beira do bloco
    const giro = Math.random() * 6;
    for (let i = 0; i < RACHADURAS; i++) {
      const angulo = giro + ((i + Math.random() * 0.6) / RACHADURAS) * Math.PI * 2;
      porTriangulo(porPonto(angulo - 0.1, 0.6, 0.1), porPonto(angulo + 0.06, 0.86 * medirQuadrado(angulo + 0.06), 0.066), porPonto(angulo + 0.1, 0.6, 0.1), 'fundo');
    }
    geometria.computeVertexNormals();
    position.needsUpdate = color.needsUpdate = geometria.attributes.normal.needsUpdate = true;
  }

  function fechar(cratera) {
    cratera.objeto = null;
    cratera.malha.visible = false;
    cratera.malha.removeFromParent();
  }

  return {
    // O objeto quebrou: abre uma cratera no bloco dele, presa à mesma ilha. Dois objetos do mesmo bloco dividem uma
    abrir(objeto) {
      const solido = objeto.solidoLocal, ilha = objeto.modelo.parent;
      if (!ilha || !solido.temChaoEm) return;
      const { x, z } = acharMeioDaCratera(solido);
      if (!solido.temChaoEm(x, z) || crateras.some(({ malha }) => malha.parent === ilha && malha.position.x === x && malha.position.z === z)) return;
      const cratera = crateras.find((outra) => !outra.objeto) ?? crateras.reduce((velha, outra) => (outra.ordem < velha.ordem ? outra : velha));
      desenhar(cratera.malha, solido);
      Object.assign(cratera, { objeto, tempo: 0, ordem: ++quantasAbriu });
      cratera.malha.position.set(x, 0, z);
      cratera.malha.scale.setScalar(0.01);
      cratera.malha.visible = true;
      ilha.add(cratera.malha);
    },
    // O objeto voltou: o chão dele também
    tapar(objeto) {
      for (const cratera of crateras) if (cratera.objeto === objeto) fechar(cratera);
    },
    atualizar(segundos) {
      for (const cratera of crateras) {
        if (!cratera.objeto || cratera.tempo >= TEMPO_ABRINDO) continue;
        cratera.tempo += segundos;
        cratera.malha.scale.setScalar(Math.min(1, cratera.tempo / TEMPO_ABRINDO));
      }
    },
  };
}
