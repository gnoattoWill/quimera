// Crateras (versão 1.2.4, pedido do dono: "quando uma parte do terreno é destruída faça uma cratera na textura").
// Onde uma pedra, um coqueiro ou uma coluna quebra (objetosDestrutiveis.js), o chão fica com um buraco pintado: a borda de
// terra revirada, um pouco levantada, o fundo escuro e umas rachaduras. Cores planas, as do tema da ilha (MODELAGEM.md 6).
// É só desenho: ninguém tropeça nem cai. Fica até a ilha ser usada de novo, e sobe e afunda com ela.
// As malhas são poucas e reaproveitadas; quebrar só reescreve os pontos de uma.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { MAPA_DE_SOMBRA_DE_2_TONS, COR_DO_CONTORNO } from './personagem.js';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_CRATERAS = 14; // mais que isso, some a mais velha
const MENOR_RAIO = 0.8; // metros
const VEZES_O_OBJETO = 1.3; // o raio dela, em raios do que quebrou
const TEMPO_ABRINDO = 0.14; // segundos
const LADOS = 11;
const RACHADURAS = 5;
// De fora para dentro: [fração do raio, altura em metros, cor até o próximo anel]
const ANEIS = [[1.05, 0.056, 'traco'], [1, 0.062, 'borda'], [0.8, 0.13, 'parede'], [0.56, 0.07, 'fundo'], [0, 0.066]];
// ========================================
// borda: a terra revirada; parede: o lado de dentro; fundo: o buraco
const CORES_DO_TEMA = {
  tropical: { borda: 0xc99860, parede: 0x9c6c42, fundo: 0x5f4028 },
  vulcanica: { borda: 0x7a686a, parede: 0x4e4246, fundo: 0x1e181c },
  gelo: { borda: 0xf4faff, parede: 0x9ccce6, fundo: 0x4f8cb8 },
  abismo: { borda: 0x5c6298, parede: 0x3a3f70, fundo: 0x14162e },
  navio: { borda: 0xc89a62, parede: 0x7a5636, fundo: 0x1c1612 }, // as tábuas arrebentadas
};
CORES_DO_TEMA.lama = CORES_DO_TEMA.tropical;
const TRIANGULOS = LADOS * (2 * (ANEIS.length - 2) + 1) + RACHADURAS;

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

  // Um ponto da cratera. Se ali já é mar, ele recua para o meio até achar chão
  function acharPonto(solido, angulo, distancia, altura) {
    const { x, z, temChaoEm } = solido;
    let metros = distancia;
    while (metros > 0.1 && !temChaoEm(x + Math.cos(angulo) * metros, z + Math.sin(angulo) * metros)) metros -= 0.08;
    return [Math.cos(angulo) * Math.max(0, metros), altura, Math.sin(angulo) * Math.max(0, metros)];
  }

  function desenhar({ geometry: geometria }, solido) {
    const raio = Math.max(MENOR_RAIO, solido.raio * VEZES_O_OBJETO), cores = { ...CORES_DO_TEMA[solido.tema], traco: COR_DO_CONTORNO };
    const { position, color } = geometria.attributes;
    let lugar = 0;
    const porTriangulo = (a, b, c, nomeDaCor) => {
      cor.set(cores[nomeDaCor]);
      for (const ponto of [a, b, c]) {
        position.setXYZ(lugar, ...ponto);
        color.setXYZ(lugar++, cor.r, cor.g, cor.b);
      }
    };
    const giro = Math.random() * 6;
    const lados = Array.from({ length: LADOS }, (_, i) => ({ angulo: giro + ((i + Math.random() * 0.4) / LADOS) * Math.PI * 2, torto: 0.86 + Math.random() * 0.26 }));
    const aneis = ANEIS.map(([fracao, altura]) => lados.map(({ angulo, torto }) => acharPonto(solido, angulo, raio * fracao * torto, altura)));
    for (let i = 0; i < RACHADURAS; i++) {
      const angulo = giro + ((i + Math.random() * 0.6) / RACHADURAS) * Math.PI * 2, comprida = raio * (1.35 + Math.random() * 0.4);
      porTriangulo(acharPonto(solido, angulo - 0.07, raio * 0.95, 0.054), acharPonto(solido, angulo + 0.15, comprida, 0.054), acharPonto(solido, angulo + 0.07, raio * 0.95, 0.054), 'fundo');
    }
    for (let i = 0; i < ANEIS.length - 1; i++) {
      for (let j = 0; j < LADOS; j++) {
        const k = (j + 1) % LADOS, [fora, dentro] = [aneis[i], aneis[i + 1]];
        porTriangulo(fora[j], dentro[j], fora[k], ANEIS[i][2]);
        if (i < ANEIS.length - 2) porTriangulo(fora[k], dentro[j], dentro[k], ANEIS[i][2]); // o fundo termina num ponto só
      }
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
    // O objeto quebrou: abre uma cratera no lugar dele, presa à mesma ilha
    abrir(objeto) {
      const solido = objeto.solidoLocal, ilha = objeto.modelo.parent;
      if (!ilha || !solido.temChaoEm) return;
      const cratera = crateras.find((outra) => !outra.objeto) ?? crateras.reduce((velha, outra) => (outra.ordem < velha.ordem ? outra : velha));
      desenhar(cratera.malha, solido);
      Object.assign(cratera, { objeto, tempo: 0, ordem: ++quantasAbriu });
      cratera.malha.position.set(solido.x, 0, solido.z);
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
