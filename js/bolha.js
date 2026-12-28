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

// O material de bolha: o meio quase some, a beira aparece e um risco de luz brilha em cima. forca: { value: 0 a 1 }.
// meio e beira: quanto cada um tampa. contorno: a cor de um risco escuro na beirada (as do cavalo-marinho, projeteis.js)
export function criarMaterialDeBolha({ forca = { value: 1 }, cor = 0xbdf3ff, meio = OPACIDADE_NO_MEIO, beira = OPACIDADE_NA_BEIRA, contorno = null }) {
  const material = new THREE.MeshBasicMaterial({ color: cor, transparent: true, depthWrite: false });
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
        diffuseColor.a = forcaDaBolha * max(brilho * 0.9, mix(${meio.toFixed(2)}, ${beira.toFixed(2)}, pow(beira, 2.5)));${contorno === null ? '' : `
        // Furta-cor (rosa de um lado, verde do outro) e o contorno
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1.0, 0.62, 0.9), vec3(0.6, 1.0, 0.82), paraFora.x * 0.5 + 0.5), 0.55 * smoothstep(0.25, 0.6, beira) * (1.0 - min(1.0, brilho)));
        float risco = smoothstep(0.6, 0.68, beira);
        diffuseColor = mix(diffuseColor, vec4(${new THREE.Color(contorno).toArray().map((parte) => parte.toFixed(3)).join(', ')}, forcaDaBolha), risco);`}`);
    curvarShader(shader);
  };
  material.customProgramCacheKey = () => ['bolha', meio, beira, contorno].join();
  return material;
}

// { atualizar(segundos, posicao dos pés, estaInteira), estourar() }
export function criarBolha(cena) {
  const forca = { value: 1 };
  const bolha = new THREE.Mesh(new THREE.SphereGeometry(RAIO, 24, 16), criarMaterialDeBolha({ forca }));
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
