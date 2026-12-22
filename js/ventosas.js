// Ventosas com dentes dos tentáculos do Kraken (versão 1.0.46, chefes mais grotescos).
// Uma geometria só, com as cores nos vértices: beirada carnuda, buraco escuro e uma roda de dentes.
// Assim todas as ventosas de um tentáculo que se dobra são um desenho só (InstancedMesh = a placa de
// vídeo repete a mesma forma em vários lugares de uma vez), mais o contorno preto delas.
import * as THREE from 'three';
import { obterGeometria, obterMaterial, obterMaterialDoContorno } from './personagem.js';
import { anelRedondo, criarGeometriaDoContorno, criarPecaPorAneis, juntarGeometrias, montarSemMaisLados } from './geometriaFacetada.js';

const COR_DA_BEIRADA = 0xd99a92;
const COR_DO_BURACO = 0x3a0c18;
const COR_DO_DENTE = 0xefe4c4;
const LADOS = 7;
const DENTES = 5;

function pintar(geometria, cor) {
  const tinta = new THREE.Color(cor);
  const cores = geometria.attributes.color;
  for (let i = 0; i < cores.count; i++) cores.setXYZ(i, tinta.r, tinta.g, tinta.b);
  return geometria;
}
// Raio 1, em volta de 0, com o "para fora" em +y
const criarBeirada = () => montarSemMaisLados(() => criarPecaPorAneis([
  { y: -0.35, pontos: anelRedondo(LADOS, 0.8, 0.8) }, { y: 0.25, pontos: anelRedondo(LADOS, 1, 1) }, { y: 0.42, pontos: anelRedondo(LADOS, 0.66, 0.66) },
], { fecharEmCima: false, fecharEmbaixo: false }));
export const criarVentosaDentada = () => obterGeometria('kraken-ventosaDentada', () => montarSemMaisLados(() => {
  const buraco = criarPecaPorAneis([{ y: 0.42, pontos: anelRedondo(LADOS, 0.66, 0.66) }, { y: 0.2, pontos: [[0, 0]] }], { fecharEmbaixo: false });
  const dentes = Array.from({ length: DENTES }, (_, i) => {
    const angulo = (i / DENTES) * Math.PI * 2;
    const ponto = (volta, raio) => [Math.sin(angulo + volta) * raio, Math.cos(angulo + volta) * raio];
    return pintar(criarPecaPorAneis([{ y: 0.38, pontos: [ponto(-0.3, 0.72), ponto(0.3, 0.72), ponto(0, 0.5)] }, { y: 0.82, pontos: [ponto(0.1, 0.3)] }], { fecharEmbaixo: false }), COR_DO_DENTE);
  });
  return juntarGeometrias([pintar(criarBeirada(), COR_DA_BEIRADA), pintar(buraco, COR_DO_BURACO), ...dentes].map((geometria) => ({ geometria })));
}));
export const criarContornoDaVentosa = () => obterGeometria('kraken-contornoDaVentosa', () => criarGeometriaDoContorno(criarBeirada(), 0.2));

// Duas fileiras de ventosas do lado de agarrar de um corpo mole (corpoDeEnguia.js).
// raios: os do corpo; primeiro/ultimo: de que anel até que anel. Chame atualizar(pontos) depois dele.
export function criarFileirasDeVentosas(raios, primeiro, ultimo, opcoes) {
  const quantidade = (ultimo - primeiro) * 2;
  const grupo = new THREE.Group();
  const criarMalha = (geometria, material, ehContorno) => {
    const malha = new THREE.InstancedMesh(geometria, material, quantidade);
    malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malha.frustumCulled = false; // a forma muda todo quadro
    malha.userData.ehContorno = ehContorno;
    grupo.add(malha);
    return malha;
  };
  const ventosas = criarMalha(criarVentosaDentada(), obterMaterial(0xffffff, opcoes, { degrade: true }), false);
  const contornos = criarMalha(criarContornoDaVentosa(), obterMaterialDoContorno(opcoes), true);

  // Reaproveitados
  const tangente = new THREE.Vector3();
  const deLado = new THREE.Vector3();
  const doAgarre = new THREE.Vector3();
  const direcao = new THREE.Vector3();
  const lugar = new THREE.Vector3();
  const tamanho = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const matriz = new THREE.Matrix4();
  const PARA_CIMA = new THREE.Vector3(0, 1, 0);

  function atualizar(pontos) {
    for (let i = primeiro; i < ultimo; i++) {
      // No meio entre o anel i e o próximo; os mesmos eixos de corpoDeEnguia.js
      const a = i * 3;
      const b = a + 3;
      tangente.set(pontos[a] - pontos[b], pontos[a + 1] - pontos[b + 1], pontos[a + 2] - pontos[b + 2]).normalize();
      deLado.set(1, 0, 0).addScaledVector(tangente, -tangente.x).normalize();
      doAgarre.crossVectors(tangente, deLado); // o lado que bate no convés (o das manchas claras)
      const raio = (raios[i] + raios[i + 1]) / 2;
      for (let lado = 0; lado < 2; lado++) {
        direcao.copy(doAgarre).multiplyScalar(0.5).addScaledVector(deLado, lado ? 0.87 : -0.87).normalize();
        giro.setFromUnitVectors(PARA_CIMA, direcao);
        lugar.set((pontos[a] + pontos[b]) / 2, (pontos[a + 1] + pontos[b + 1]) / 2, (pontos[a + 2] + pontos[b + 2]) / 2).addScaledVector(direcao, raio * 0.92);
        tamanho.setScalar(raio * 0.46);
        matriz.compose(lugar, giro, tamanho);
        const indice = (i - primeiro) * 2 + lado;
        ventosas.setMatrixAt(indice, matriz);
        contornos.setMatrixAt(indice, matriz);
      }
    }
    ventosas.instanceMatrix.needsUpdate = true;
    contornos.instanceMatrix.needsUpdate = true;
  }
  return { grupo, atualizar };
}
