// Bananeira (versão 1.0.24, pedido do dono: "faça bananeiras e quando o macaco sobe nelas come uma
// banana e recupera vida").
// - Um sólido como o coqueiro (ehCoqueiro: sobe até a copa) com ehBananeira e um CACHO de 3 bananas.
// - Chegando no alto (telaDeMissao.js), se a vida não está cheia, come UMA banana: ela some do cacho,
//   voa até a boca do macaquinho e a barra enche 2 golpes. Para comer outra, desce e sobe de novo.
// - As bananas voltam quando a ilha é usada de novo (restaurarCacho).
// Modelo segundo o MODELAGEM.md: tronco em anéis de 7 lados, folhas largas e caídas (folhas com
// contorno), cacho pendurado com bananas em tubo curvo e o "coração" roxo na ponta; toon de 2 tons.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D, criarTuboPorCaminho } from './geometriaFacetada.js';

// ===== Valores para ajustar testando =====
export const ALTURA_DA_BANANEIRA = 2.7; // metros (o topo do tronco, onde nascem as folhas)
export const BANANAS_POR_CACHO = 3;
export const VIDA_POR_BANANA = 4; // golpes que a banana devolve (a barra tem 10; eram 2 de 5 até a versão 1.0.26)
const RAIO_DA_BANANEIRA_PARA_ESCALAR = 0.3; // o tronco, para quem anda e escala (terreno.js)
const QUANTIDADE_DE_FOLHAS = 6;
// Cores
const COR_DO_TRONCO = 0x7f9a46;
const COR_DA_FOLHA = 0x4fc44a;
const COR_DA_BANANA = 0xf8d23a;
const COR_DO_CABO = 0x5e7a2e;
const COR_DO_CORACAO = 0x8a2a5a;
// =========================================

// Tronco (pseudocaule): anéis de 7 lados, grosso embaixo, um pouco torto
const criarTroncoDaBananeira = () => {
  const aneis = [];
  for (let i = 0; i < 6; i++) {
    const subida = i / 5;
    const raio = 0.24 - 0.09 * subida;
    aneis.push({ pontos: anelRedondo(7, raio, raio, true, false).map(([x, z]) => [x + 0.08 * subida * subida, subida * ALTURA_DA_BANANEIRA, z]) });
  }
  return criarPecaPorAneis3D(aneis);
};

// Folha larga e comprida, saindo para +x, que cai na ponta
const PONTOS_DA_FOLHA = [
  [0, 0, 0], [0.35, 0.22, 0.26], [0.9, 0.3, 0.42], [1.45, 0.05, 0.36], [1.85, -0.45, 0.14], [1.95, -0.62, 0],
  [1.85, -0.45, -0.14], [1.45, 0.05, -0.36], [0.9, 0.3, -0.42], [0.35, 0.22, -0.26],
];

// Cabo do cacho: sai do alto e desce para fora (+x), em curva
const CAMINHO_DO_CABO = [[0.1, ALTURA_DA_BANANEIRA - 0.05, 0, 0.05], [0.35, ALTURA_DA_BANANEIRA - 0.15, 0, 0.045], [0.5, ALTURA_DA_BANANEIRA - 0.55, 0, 0.04], [0.52, ALTURA_DA_BANANEIRA - 0.95, 0, 0.035]];
const criarCaboDoCacho = () => criarTuboPorCaminho(CAMINHO_DO_CABO, { lados: 5 });
const criarCoracao = () => criarPecaPorAneis([
  { y: 0, pontos: [[0, 0]] },
  { y: 0.1, pontos: anelRedondo(6, 0.08, 0.08, true, false) },
  { y: 0.22, pontos: anelRedondo(6, 0.06, 0.06, true, false) },
  { y: 0.26, pontos: [[0, 0]] },
]);
// Banana: tubo curvo que sobe e entorta, com as pontas redondas (feita deitada em +y)
const criarBanana = () => criarTuboPorCaminho([
  [0, 0, 0, 0.035], [0.02, 0.12, 0, 0.055], [0.0, 0.25, 0, 0.055], [-0.06, 0.36, 0, 0.035],
], { lados: 5, pontaRedonda: true });

// Lugares das bananas em volta do cabo (no meio do cacho), apontando para cima e para fora
const ALTURA_DO_CACHO = ALTURA_DA_BANANEIRA - 0.62;
const LUGARES_DAS_BANANAS = [0, 2.1, 4.2].map((angulo) => ({ angulo, x: 0.5 + Math.cos(angulo) * 0.07, z: Math.sin(angulo) * 0.07 }));

// Uma banana solta (para a que voa até a boca, na tela de missão)
export function criarBananaSolta(opcoes) {
  const banana = new THREE.Group();
  adicionarPecaComContorno(banana, 'banana', criarBanana, obterMaterial(COR_DA_BANANA, opcoes), opcoes, CONTORNO_DO_CORPO);
  return banana;
}

// Bananeira em (x, z) da ilha (local), girada "giro". Devolve { grupo, solidoLocal }; o sólido
// tem o cacho ({ bananas, restantes }), que a tela usa para comer.
export function criarBananeira(opcoes, x, z, giro = 0) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  grupo.rotation.y = giro;
  adicionarPecaComContorno(grupo, 'troncoDaBananeira', criarTroncoDaBananeira, obterMaterial(COR_DO_TRONCO, opcoes), opcoes, CONTORNO_DO_CORPO);
  const copa = new THREE.Group();
  copa.position.set(0.08, ALTURA_DA_BANANEIRA - 0.05, 0);
  grupo.add(copa);
  const materialDaFolha = obterMaterial(COR_DA_FOLHA, opcoes);
  for (let i = 0; i < QUANTIDADE_DE_FOLHAS; i++) {
    const folha = new THREE.Group();
    folha.rotation.y = (i / QUANTIDADE_DE_FOLHAS) * Math.PI * 2 + 0.5 + (i % 2) * 0.25;
    folha.rotation.z = 0.25 + (i % 3) * 0.12; // sobem um pouco e caem na ponta
    adicionarFolhaComContorno(folha, 'folhaDaBananeira', PONTOS_DA_FOLHA, materialDaFolha, opcoes, 1.08, [0, -0.012, 0]);
    copa.add(folha);
  }
  // Cacho: o cabo, o coração roxo na ponta e as bananas
  adicionarPecaComContorno(grupo, 'caboDoCacho', criarCaboDoCacho, obterMaterial(COR_DO_CABO, opcoes), opcoes, CONTORNO_DO_CORPO);
  const coracao = new THREE.Group();
  coracao.position.set(0.52, ALTURA_DA_BANANEIRA - 1.18, 0);
  adicionarPecaComContorno(coracao, 'coracaoDaBananeira', criarCoracao, obterMaterial(COR_DO_CORACAO, opcoes), opcoes, CONTORNO_DO_CORPO);
  grupo.add(coracao);
  const bananas = LUGARES_DAS_BANANAS.map(({ angulo, x: bananaX, z: bananaZ }) => {
    const banana = criarBananaSolta(opcoes);
    banana.position.set(bananaX, ALTURA_DO_CACHO, bananaZ);
    // Deitada para fora do cabo e virada para cima
    banana.rotation.set(Math.sin(angulo) * 0.7, 0, -Math.cos(angulo) * 0.7);
    grupo.add(banana);
    return banana;
  });
  const cacho = { bananas, restantes: BANANAS_POR_CACHO };
  const solidoLocal = {
    x, z, raio: RAIO_DA_BANANEIRA_PARA_ESCALAR, altura: ALTURA_DA_BANANEIRA - 0.5, raioDoTopo: 0,
    ehCoqueiro: true, ehBananeira: true, cacho, modelo: grupo,
  };
  return { grupo, solidoLocal };
}

// As bananas voltam todas (a ilha vai ser usada de novo)
export function restaurarCacho(cacho) {
  cacho.restantes = BANANAS_POR_CACHO;
  for (const banana of cacho.bananas) banana.visible = true;
}

// Tira uma banana do cacho e escreve em "saida" onde ela estava (no mundo). Devolve false se acabou.
export function tirarBananaDoCacho(cacho, saida) {
  if (cacho.restantes <= 0) return false;
  cacho.restantes -= 1;
  const banana = cacho.bananas[cacho.restantes];
  banana.getWorldPosition(saida);
  banana.visible = false;
  return true;
}
