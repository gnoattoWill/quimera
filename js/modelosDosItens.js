// Modelos dos itens (decisão do dono: bem simples). Usados nas miniaturas dos menus e na
// animação de mostrar o item (mostrarItem.js). Cada um tem 1 ou 2 peças facetadas, com
// poucos triângulos, e fica centralizado em volta do (0, 0, 0), com uns 30 cm de altura.
// Desde a versão 0.20.65 (decisão do dono) só existe a carne crua.
import * as THREE from 'three';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';

const COR_DA_CARNE = 0xb8324a;
const COR_DO_OSSO = 0xf0e8d0;

// Carne: coxa de 5 lados afinando até um osso curto
const criarCarne = () => criarPecaPorAneis([
  { y: -0.12, pontos: anelRedondo(5, 0.07, 0.07) },
  { y: -0.02, pontos: anelRedondo(5, 0.12, 0.11) },
  { y: 0.08, pontos: anelRedondo(5, 0.05, 0.05) },
]);
const criarOsso = () => criarPecaPorAneis([
  { y: 0.06, pontos: anelRedondo(4, 0.025, 0.025) },
  { y: 0.18, pontos: anelRedondo(4, 0.045, 0.03) },
]);

const CRIADORES = {
  carne: (modelo, opcoes) => {
    modelo.rotation.z = 0.5;
    adicionarPecaComContorno(modelo, 'item-carne', criarCarne, obterMaterial(COR_DA_CARNE, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(modelo, 'item-osso', criarOsso, obterMaterial(COR_DO_OSSO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  },
};

export const TIPOS_DE_ITEM_COM_MODELO = Object.keys(CRIADORES);

// Devolve um THREE.Group com o modelo do item (ou null se o tipo não existir).
// opcoes: { usarCurvatura } como nos outros modelos.
export function criarModeloDoItem(tipo, opcoes = {}) {
  const criar = CRIADORES[tipo];
  if (!criar) return null;
  const modelo = new THREE.Group();
  criar(modelo, opcoes);
  return modelo;
}
