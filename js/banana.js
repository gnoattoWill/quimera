// Uma banana solta: só enfeite, no piquenique e nas cenas da macaquinha. As bananas que curavam (a bananeira, a de
// depois do chefe e o cacho do vendedor) saíram na versão 1.0.82, a pedido do dono.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { criarTuboPorCaminho } from './geometriaFacetada.js';

const COR_DA_BANANA = 0xf8d23a;
// Tubo curvo que sobe e entorta, com as pontas redondas (feito deitado em +y)
const criarBanana = () => criarTuboPorCaminho([
  [0, 0, 0, 0.035], [0.02, 0.12, 0, 0.055], [0.0, 0.25, 0, 0.055], [-0.06, 0.36, 0, 0.035],
], { lados: 5, pontaRedonda: true });

export function criarBananaSolta(opcoes) {
  const banana = new THREE.Group();
  adicionarPecaComContorno(banana, 'banana', criarBanana, obterMaterial(COR_DA_BANANA, opcoes), opcoes, CONTORNO_DO_CORPO);
  return banana;
}
