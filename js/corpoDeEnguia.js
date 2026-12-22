// Corpo mole de enguia (versão 1.0.33, para a Moreia; serve para outros bichos compridos): um tubo
// que dobra por inteiro, sem emendas. Quem usa diz onde fica o meio de cada anel (um caminho de
// pontos) e aqui os vértices são recalculados, sem criar nada a cada quadro.
// Tem o contorno preto (o mesmo tubo mais gordo, desenhado só por dentro) e uma barbatana fina nas
// costas (uma folha comprida, com a beirada preta).
// Cores por vértice: costas escuras, barriga clara e manchas sujas.
import * as THREE from 'three';
import { obterMaterial, obterMaterialDoContorno, obterMaterialDoContornoDaFolha } from './personagem.js';

const BEIRADA_DA_BARBATANA = 0.035; // metros da linha preta na ponta dela

// Reaproveitados
const tangente = new THREE.Vector3();
const eixoDoLado = new THREE.Vector3();
const eixoDasCostas = new THREE.Vector3();

// raios: o raio de cada anel, do começo (perto da cabeça) ao fim; alturasDaBarbatana: idem (0 = sem)
// cores: { costas, barriga, mancha, barbatana } (números)
// semTorcer: o lado de cada anel continua o do anterior (versão 1.0.43); sem isto, um corpo que
// dobra para os lados (o tentáculo enrolado, cenasDeChegada.js) amassa onde aponta para x
// Devolve { grupo, pontos, atualizar() }: escreva os pontos ([x, y, z] de cada anel, num
// Float32Array) e chame atualizar.
export function criarCorpoDeEnguia({ raios, alturasDaBarbatana, lados = 10, contorno = 0.035, semTorcer = false, cores }, opcoes) {
  const quantidade = raios.length;
  const pontos = new Float32Array(quantidade * 3);
  const verticesDoTubo = quantidade * lados;
  const posicoes = new Float32Array(verticesDoTubo * 3);
  const posicoesDoContorno = new Float32Array(verticesDoTubo * 3);
  const coresDosVertices = new Float32Array(verticesDoTubo * 3);
  const posicoesDaBarbatana = new Float32Array(quantidade * 2 * 3);
  const posicoesDaBeirada = new Float32Array(quantidade * 2 * 3);

  // Cores: a barriga clara embaixo e manchas nas costas (sempre no mesmo lugar)
  const costas = new THREE.Color(cores.costas);
  const barriga = new THREE.Color(cores.barriga);
  const mancha = new THREE.Color(cores.mancha);
  for (let i = 0; i < quantidade; i++) {
    for (let k = 0; k < lados; k++) {
      const paraCima = Math.cos((k / lados) * Math.PI * 2);
      const temMancha = Math.sin(i * 2.3 + k * 1.9) + Math.sin(i * 1.1 - k * 2.7) > 0.75;
      const cor = paraCima < -0.55 ? barriga : temMancha ? mancha : costas;
      coresDosVertices.set([cor.r, cor.g, cor.b], (i * lados + k) * 3);
    }
  }

  const indices = [];
  const indicesDaBarbatana = [];
  for (let i = 0; i < quantidade - 1; i++) {
    for (let k = 0; k < lados; k++) {
      const a0 = i * lados + k;
      const a1 = i * lados + ((k + 1) % lados);
      indices.push(a0, a1, a0 + lados, a1, a1 + lados, a0 + lados);
    }
    indicesDaBarbatana.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }

  const grupo = new THREE.Group();
  grupo.userData.naoJuntarAsPecas = true;
  const criarMalha = (atributo, indicesDaMalha, material, ehContorno) => {
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.BufferAttribute(atributo, 3).setUsage(THREE.DynamicDrawUsage));
    geometria.setIndex(indicesDaMalha);
    const malha = new THREE.Mesh(geometria, material);
    malha.frustumCulled = false; // a forma muda todo quadro
    malha.userData.ehContorno = ehContorno;
    grupo.add(malha);
    return geometria;
  };
  const tubo = criarMalha(posicoes, indices, obterMaterial(0xffffff, opcoes, { degrade: true }), false);
  tubo.setAttribute('color', new THREE.BufferAttribute(coresDosVertices, 3));
  // Normais só para o shader ter o atributo: as faces são chapadas (flatShading calcula na hora)
  tubo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(verticesDoTubo * 3).fill(0.577), 3));
  const tuboDoContorno = criarMalha(posicoesDoContorno, indices, obterMaterialDoContorno(opcoes), true);
  const barbatana = criarMalha(posicoesDaBarbatana, indicesDaBarbatana, obterMaterial(cores.barbatana, opcoes), false);
  barbatana.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(quantidade * 6).fill(0.577), 3));
  const beirada = criarMalha(posicoesDaBeirada, indicesDaBarbatana, obterMaterialDoContornoDaFolha(opcoes), true);

  function atualizar() {
    for (let i = 0; i < quantidade; i++) {
      const antes = Math.max(0, i - 1) * 3;
      const depois = Math.min(quantidade - 1, i + 1) * 3;
      const meioX = pontos[i * 3];
      const meioY = pontos[i * 3 + 1];
      const meioZ = pontos[i * 3 + 2];
      // A tangente aponta para o começo (a cabeça); o lado fica deitado e as costas, atrás/em cima
      tangente.set(pontos[antes] - pontos[depois], pontos[antes + 1] - pontos[depois + 1], pontos[antes + 2] - pontos[depois + 2]).normalize();
      if (!semTorcer || i === 0) eixoDoLado.set(1, 0, 0);
      eixoDoLado.addScaledVector(tangente, -eixoDoLado.dot(tangente)).normalize();
      eixoDasCostas.crossVectors(tangente, eixoDoLado);
      const raio = raios[i];
      for (let k = 0; k < lados; k++) {
        const angulo = (k / lados) * Math.PI * 2;
        const paraOLado = Math.sin(angulo) * 0.86; // achatada dos lados
        const paraAsCostas = Math.cos(angulo) * 1.08;
        const indice = (i * lados + k) * 3;
        const direcaoX = eixoDoLado.x * paraOLado + eixoDasCostas.x * paraAsCostas;
        const direcaoY = eixoDoLado.y * paraOLado + eixoDasCostas.y * paraAsCostas;
        const direcaoZ = eixoDoLado.z * paraOLado + eixoDasCostas.z * paraAsCostas;
        posicoes[indice] = meioX + direcaoX * raio;
        posicoes[indice + 1] = meioY + direcaoY * raio;
        posicoes[indice + 2] = meioZ + direcaoZ * raio;
        const raioDoContorno = raio + contorno;
        posicoesDoContorno[indice] = meioX + direcaoX * raioDoContorno;
        posicoesDoContorno[indice + 1] = meioY + direcaoY * raioDoContorno;
        posicoesDoContorno[indice + 2] = meioZ + direcaoZ * raioDoContorno;
      }
      const altura = alturasDaBarbatana[i] * (i % 2 ? 1 : 0.72); // recortada
      const daBase = raio * 0.9;
      const daPonta = raio + altura;
      const indiceDaFolha = i * 6;
      for (let eixo = 0; eixo < 3; eixo++) {
        const meio = pontos[i * 3 + eixo];
        const costasDoEixo = eixoDasCostas.getComponent(eixo);
        posicoesDaBarbatana[indiceDaFolha + eixo] = meio + costasDoEixo * daBase;
        posicoesDaBarbatana[indiceDaFolha + 3 + eixo] = meio + costasDoEixo * daPonta;
        posicoesDaBeirada[indiceDaFolha + eixo] = meio + costasDoEixo * daPonta;
        posicoesDaBeirada[indiceDaFolha + 3 + eixo] = meio + costasDoEixo * (daPonta + BEIRADA_DA_BARBATANA);
      }
    }
    for (const geometria of [tubo, tuboDoContorno, barbatana, beirada]) geometria.attributes.position.needsUpdate = true;
  }

  return { grupo, pontos, atualizar };
}
