// A bolha que o vendedor vende (versão 1.0.85, pedido do dono: "o escudo vira uma bolha"; era uma concha girando).
// Fica em volta do macaquinho: quase invisível no meio e clara na beira, com um brilho. No golpe, estoura.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';

// ===== Valores para ajustar testando =====
const RAIO = 0.92; // metros
const ALTURA_DO_MEIO = 0.78; // metros acima dos pés
const DURACAO_DO_ESTOURO = 0.22; // segundos
const CRESCE_NO_ESTOURO = 0.45;
const OPACIDADE_NO_MEIO = 0.1;
const OPACIDADE_NA_BEIRA = 0.85;
// ========================================

function criarMaterial(forca) {
  const material = new THREE.MeshBasicMaterial({ color: 0xbdf3ff, transparent: true, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.forcaDaBolha = forca;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 normalNaTela;\nvarying vec3 lugarNaTela;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nnormalNaTela = normalMatrix * normal;\nlugarNaTela = mvPosition.xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 normalNaTela;\nvarying vec3 lugarNaTela;\nuniform float forcaDaBolha;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 paraFora = normalize(normalNaTela);
        float beira = 1.0 - abs(dot(paraFora, normalize(lugarNaTela)));
        // Um risco de brilho em cima, à esquerda, e um pontinho do outro lado
        float brilho = smoothstep(0.965, 0.98, dot(paraFora, normalize(vec3(-0.5, 0.55, 0.67)))) + smoothstep(0.992, 0.996, dot(paraFora, normalize(vec3(0.5, -0.4, 0.75))));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), brilho);
        diffuseColor.a = forcaDaBolha * max(brilho * 0.9, mix(${OPACIDADE_NO_MEIO.toFixed(2)}, ${OPACIDADE_NA_BEIRA.toFixed(2)}, pow(beira, 2.5)));`);
    curvarShader(shader);
  };
  material.customProgramCacheKey = () => 'bolha';
  return material;
}

// { atualizar(segundos, posicao dos pés, estaInteira), estourar() }
export function criarBolha(cena) {
  const forca = { value: 1 };
  const bolha = new THREE.Mesh(new THREE.SphereGeometry(RAIO, 24, 16), criarMaterial(forca));
  bolha.frustumCulled = false; // o mundo curvo a tira do lugar que a câmera espera
  bolha.renderOrder = 5;
  bolha.visible = false;
  cena.add(bolha);
  let tempo = 0;
  let tempoDoEstouro = -1; // -1: não está estourando
  return {
    estourar() {
      tempoDoEstouro = 0;
    },
    atualizar(segundos, posicao, estaInteira) {
      if (estaInteira) tempoDoEstouro = -1; // comprou outra
      if (tempoDoEstouro >= 0) tempoDoEstouro += segundos;
      const estaEstourando = tempoDoEstouro >= 0 && tempoDoEstouro < DURACAO_DO_ESTOURO;
      bolha.visible = estaInteira || estaEstourando;
      if (!bolha.visible) return;
      tempo += segundos;
      const estouro = estaEstourando ? tempoDoEstouro / DURACAO_DO_ESTOURO : 0;
      const balanco = Math.sin(tempo * 3.2) * 0.035; // mole, como sabão
      forca.value = 1 - estouro;
      bolha.scale.set(1 + balanco, 1 - balanco, 1 + balanco).multiplyScalar(1 + estouro * CRESCE_NO_ESTOURO);
      bolha.position.set(posicao.x, posicao.y + ALTURA_DO_MEIO, posicao.z);
    },
  };
}
