// O tentáculo do Kraken nas cenas de chegada e no mar do hub (versão 1.2.14; cenasDeChegada.js). É o mesmo da luta
// (bichosAbissais/krakenGigante.js): a mesma malha, a mesma pintura e o mesmo contorno. Lá ele dobra em 9 juntas grandes, que
// não chegam para dar uma volta e meia numa macaquinha; aqui cada anel da malha segue um caminho de pontos.
import * as THREE from 'three';
import { criarAbissal, registrarPedaco } from './bichosAbissais/todos.js';

// ===== Valores para ajustar testando =====
const CONTORNO = 0.04; // metros
const TEXTURA = 256; // pixels: metade da do tentáculo da luta (este é três vezes mais fino)
const FRACAO_DA_TORCIDA = [0.4, 0.92]; // do trecho até o abraço: onde ele torce para as ventosas ficarem do lado de dentro
// ========================================
registrarPedaco('tentaculo-da-cena', 'tentaculo', { papel: TEXTURA });

// Reaproveitados
const tangente = new THREE.Vector3();
const tangenteDeAntes = new THREE.Vector3();
const virada = new THREE.Quaternion();
const eixoDoLado = new THREE.Vector3();
const eixoDaBarriga = new THREE.Vector3();

// raios: o de cada ponto do caminho, do mar até a ponta; doAbraco: em que ponto a ponta começa a enrolar.
// Devolve { modelo, pontos, atualizar(), tirarDaPlaca() }: escreva os pontos (Float32Array, [x, y, z] de cada um) e chame atualizar
export function criarTentaculoDaCena({ raios, doAbraco }, opcoes) {
  const ultimo = raios.length - 1;
  const pontos = new Float32Array(raios.length * 3);
  const modelo = new THREE.Group();
  modelo.userData.naoJuntarAsPecas = true;
  const malhas = [];
  criarAbissal('tentaculo', { ...opcoes, receita: 'tentaculo-da-cena' }).modelo.traverse((peca) => {
    if (peca.isSkinnedMesh && peca.geometry.index.count > 0) malhas.push(peca); // a pele e o contorno (as da cara, que ele não tem, vêm vazias)
  });
  const { uv, position } = malhas[0].geometry.attributes;
  const total = position.count;
  let porAnel = 1; // o v da pintura é o mesmo no anel inteiro
  while (uv.getY(porAnel) === uv.getY(0)) porAnel++;
  const aneis = total / porAnel;
  const normais = new THREE.BufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const cascas = malhas.map(({ geometry, material, userData: { ehContorno = false } }) => {
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geometria.setAttribute('normal', normais);
    geometria.setAttribute('uv', uv);
    geometria.setIndex(geometry.index);
    const malha = new THREE.Mesh(geometria, material);
    malha.frustumCulled = false; // a forma muda todo quadro
    malha.userData.ehContorno = ehContorno;
    modelo.add(malha);
    return { geometria, material, lugares: geometria.attributes.position, folga: ehContorno ? CONTORNO : 0 };
  });

  const lerPonto = (onde, eixo) => {
    const i = Math.min(ultimo - 1, Math.floor(onde));
    return pontos[i * 3 + eixo] + (pontos[i * 3 + 3 + eixo] - pontos[i * 3 + eixo]) * (onde - i);
  };
  function atualizar() {
    eixoDoLado.set(1, 0, 0);
    for (let anel = 0; anel < aneis; anel++) {
      const onde = (anel / (aneis - 1)) * ultimo;
      const [antes, depois] = [Math.max(0, onde - 0.6), Math.min(ultimo, onde + 0.6)];
      tangente.set(lerPonto(antes, 0) - lerPonto(depois, 0), lerPonto(antes, 1) - lerPonto(depois, 1), lerPonto(antes, 2) - lerPonto(depois, 2)).normalize();
      // O lado vira junto com o caminho, do anel anterior para este: não amassa nem na virada mais fechada
      if (anel > 0) eixoDoLado.applyQuaternion(virada.setFromUnitVectors(tangenteDeAntes, tangente));
      eixoDoLado.addScaledVector(tangente, -eixoDoLado.dot(tangente)).normalize();
      tangenteDeAntes.copy(tangente);
      eixoDaBarriga.crossVectors(tangente, eixoDoLado);
      const torcida = Math.PI * THREE.MathUtils.smoothstep(onde / doAbraco, ...FRACAO_DA_TORCIDA);
      const i = Math.min(ultimo - 1, Math.floor(onde));
      const raio = anel === aneis - 1 ? 0 : raios[i] + (raios[i + 1] - raios[i]) * (onde - i);
      for (let k = 0; k < porAnel; k++) {
        const angulo = (k / (porAnel - 1)) * Math.PI * 2 + torcida; // 0: o meio da barriga, onde ficam as ventosas
        const [seno, cosseno] = [Math.sin(angulo), Math.cos(angulo)];
        const vertice = anel * porAnel + k;
        const paraForaX = eixoDoLado.x * seno + eixoDaBarriga.x * cosseno;
        const paraForaY = eixoDoLado.y * seno + eixoDaBarriga.y * cosseno;
        const paraForaZ = eixoDoLado.z * seno + eixoDaBarriga.z * cosseno;
        normais.setXYZ(vertice, paraForaX, paraForaY, paraForaZ);
        for (const { lugares, folga } of cascas) {
          const longe = raio + folga;
          lugares.setXYZ(vertice, lerPonto(onde, 0) + paraForaX * longe, lerPonto(onde, 1) + paraForaY * longe, lerPonto(onde, 2) + paraForaZ * longe);
        }
      }
    }
    normais.needsUpdate = true;
    for (const { lugares } of cascas) lugares.needsUpdate = true;
  }
  // Acabou a cena: a placa de vídeo esquece dele (volta sozinho na próxima)
  function tirarDaPlaca() {
    for (const { geometria, material } of cascas) {
      geometria.dispose();
      material.map?.dispose();
    }
  }
  return { modelo, pontos, atualizar, tirarDaPlaca };
}
