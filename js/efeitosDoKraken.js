// O que os golpes do Kraken desenham no convés (versão 1.2.8): marcas, faixas, barris, tábuas voando, os raios dos olhos, o
// risco que explode e as ondas. As marcas, as faixas e os barris são do lápis (lapisDeEfeitos.js); aqui, o que é só dele.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { criarLapis } from './lapisDeEfeitos.js';
import { BIOMA_DO_CEMITERIO } from './biomas.js';

export const COMPRIMENTO_DA_ONDA = 8; // metros: cada parede d'água, de um lado do vão
export const ALTURA_DA_ONDA = 3.1;
const RAIO_DO_OLHO = 1.1; // metros: a luz sai da frente dele

const { madeiraEscura } = BIOMA_DO_CEMITERIO.paleta;

export function criarEfeitosDoKraken(cena, opcoes) {
  const lapis = criarLapis(cena, opcoes, { discos: 12, aneis: 24, fundos: 12, linhas: 120, barris: 9 });
  const { grupo, criarMalha, criarBando, obterLuz, por, porBando, compor, comporEntre } = lapis; // o zero do grupo é o meio da arena

  const raios = [0xf0a828, 0xffffff].map((qual, i) => criarMalha(new THREE.CylinderGeometry(1, 1, 1, 7, 8, true).translate(0, 0.5, 0), obterLuz(qual), 2, 3 + i));
  const clarao = criarMalha(new THREE.SphereGeometry(1, 12, 8), obterLuz(0xffe8a0), 4, 5);
  const cristais = criarBando((modelo) => adicionarPecaComContorno(modelo, 'kraken-cristal', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(5, 0.16, 0.16), luz: 0.8 }, { y: 0.45, pontos: anelRedondo(5, 0.2, 0.2) }, { y: 1, pontos: anelRedondo(5, 0.02, 0.02), luz: 1.3 },
  ]), obterMaterial(0xffc838, opcoes, { brilho: 0x8a5a08 }), opcoes, CONTORNO_DOS_DETALHES), 90);
  const tabuas = criarBando((modelo) => adicionarPecaComContorno(modelo, 'kraken-tabua', () => criarTuboPorCaminho([[-0.75, 0, 0, 0.13], [0, 0.03, 0, 0.15], [0.75, 0, 0, 0.1]], { lados: 4, lado: [0, 0, 1] }), obterMaterial(madeiraEscura, opcoes), opcoes, CONTORNO_DOS_DETALHES), 54);
  // A parede d'água anda para +z, com a crista enrolada na frente
  const ondas = criarBando((modelo) => {
    const criarParede = () => {
      const perfil = [[-1.7, -1.2], [-1.2, 0.9], [-0.7, 2.1], [-0.1, 2.9], [0.5, 3.1], [1, 2.8], [1.15, 2.3], [0.75, 2.35], [0.4, 1.8], [0.3, 0.9], [0.6, -0.2], [0.9, -1.2]];
      return new THREE.ExtrudeGeometry(new THREE.Shape(perfil.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: COMPRIMENTO_DA_ONDA, bevelEnabled: false }).translate(0, 0, -COMPRIMENTO_DA_ONDA / 2).rotateY(Math.PI / 2);
    };
    const criarEspuma = (z, y, raio) => () => criarTuboPorCaminho(Array.from({ length: 17 }, (_, i) => {
      const nasPontas = i === 0 || i === 16 ? 0.5 : 1;
      return [(i / 16 - 0.5) * COMPRIMENTO_DA_ONDA, y + (i % 3) * 0.08, z + (i % 2) * 0.12, raio * nasPontas * (0.85 + (i % 2) * 0.35)];
    }), { lados: 6, lado: [0, 0, 1] });
    adicionarPecaComContorno(modelo, 'kraken-onda', criarParede, obterMaterial(0x3f9aa6, opcoes, { brilho: 0x0c2e38 }), opcoes, 0.07);
    const espuma = obterMaterial(0xf4fbf4, opcoes, { brilho: 0x445a58 });
    adicionarPecaComContorno(modelo, 'kraken-crista', criarEspuma(1, 2.72, 0.3), espuma, opcoes, 0.05);
    adicionarPecaComContorno(modelo, 'kraken-pe', criarEspuma(0.75, 0.05, 0.3), espuma, opcoes, 0.05);
  }, 6);

  const noOlho = new THREE.Vector3(), noConves = new THREE.Vector3();
  const desenho = {
    ...lapis,
    tabua(x, y, z, giroDela, quanto) { compor(x, y, z, quanto, quanto, quanto, giroDela, giroDela * 1.7, giroDela * 0.6); porBando(tabuas); },
    cristal(x, z, altura, grossura, giroDele) { compor(x, 0, z, grossura, altura, grossura, 0, giroDele, 0); porBando(cristais); },
    onda(x, z, quanto) { compor(x, 0, z, 1, quanto, 1); porBando(ondas); },
    // Do olho (THREE.Vector3, no mundo) até o convés
    raio(olho, x, z, grossura) {
      noOlho.copy(olho).sub(grupo.position);
      noConves.set(x, 0.1, z);
      raios.forEach((malha, i) => {
        comporEntre(noOlho, noConves, grossura * (i ? 0.42 : 1));
        por(malha);
      });
    },
    luz(x, y, z, raio) { compor(x, y, z, raio); por(clarao); },
    luzNoOlho({ x, y, z }, raio) { desenho.luz(x - grupo.position.x, y - grupo.position.y, z - grupo.position.z + RAIO_DO_OLHO, raio); },
  };
  return desenho;
}
