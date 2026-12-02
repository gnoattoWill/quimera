// Carne (GDD 10.1 e 12): o que os mobs deixam cair. Uma coxa de carne com osso,
// feita segundo o MODELAGEM.md (anéis facetados, contorno grosso, toon de 2 tons).
// No chão ela gira e flutua um pouquinho, para chamar a atenção.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const COR_DA_CARNE = 0xb8324a;
const COR_DO_OSSO = 0xf0e8d0;
const ALTURA_DE_FLUTUAR = 0.35;

// Pedaço de carne: gordo embaixo, afinando até o osso
const criarPedacoDeCarne = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(6, 0.06, 0.06) },
  { y: -0.03, pontos: anelRedondo(6, 0.12, 0.11) },
  { y: 0.07, pontos: anelRedondo(6, 0.1, 0.09) },
  { y: 0.13, pontos: anelRedondo(6, 0.04, 0.04) },
]);

// Osso saindo da carne, com a ponta em dois "nós"
const criarOsso = () => criarPecaPorAneis([
  { y: 0.12, pontos: anelRedondo(4, 0.022, 0.022) },
  { y: 0.24, pontos: anelRedondo(4, 0.02, 0.02) },
  { y: 0.26, pontos: anelRedondo(4, 0.045, 0.03) },
  { y: 0.31, pontos: anelRedondo(4, 0.035, 0.025) },
]);

export function criarModeloDaCarne(opcoes = {}) {
  const modelo = new THREE.Group();
  const peca = new THREE.Group();
  peca.rotation.z = 0.6; // deitada de lado, como num desenho animado
  adicionarPecaComContorno(peca, 'carne-pedaco', criarPedacoDeCarne, obterMaterial(COR_DA_CARNE, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(peca, 'carne-osso', criarOsso, obterMaterial(COR_DO_OSSO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  peca.position.y = ALTURA_DE_FLUTUAR;
  modelo.add(peca);
  return { modelo, peca };
}

// Gira e flutua. tempo: segundos desde que caiu.
export function animarCarne(carne, tempo) {
  carne.peca.rotation.y = tempo * 2.2;
  carne.peca.position.y = ALTURA_DE_FLUTUAR + Math.sin(tempo * 3.5) * 0.06;
  // Ao cair: começa pequena e "estoura" até o tamanho normal
  const crescimento = Math.min(tempo / 0.25, 1);
  carne.peca.scale.setScalar(0.3 + 0.7 * crescimento + Math.sin(crescimento * Math.PI) * 0.3);
}
