// Ilha hub (versão 1.0.23, pedido do dono: "faça uma ilha hub para a tela inicial e pra começar o
// jogo só tem que passar pela passagem"). É a casa do macaquinho: a primeira ilha tropical com uma
// CABANA de palha atrás dele (aparece na tela de início) e uma PLACA com seta na entrada da passagem
// que leva à ilha 1. Não há ondas no hub; a partida começa quando ele chega na ilha 1.
// Só os enfeites: quem os mostra, esconde e põe no chão é o arquipélago (mapaDaArena.js).
// Modelos segundo o MODELAGEM.md: anéis facetados, folhas, contorno preto e toon de 2 tons.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarBananeira } from './bananeira.js';
import { criarOstraDeCasa } from './ostra.js';
import { criarLivroNoToco } from './livroDoCatalogo.js';

// ===== Valores para ajustar testando =====
// Desde a versão 1.0.53 a ilha é comprida, com 4 partes (ilhaDeCasa.js): Casa, Praça, Ostra e Praia
export const LUGAR_DA_CABANA = { x: -27, z: -2.6 }; // na parte Casa
const TAMANHO_DA_CABANA = 1.5; // versão 1.0.53: maior, porque agora se entra nela
export const LUGAR_DA_PLACA = { x: 1.7, z: -5.6 }; // na entrada da passagem (norte)
export const LUGAR_DA_BANANEIRA = { x: -6.7, z: -3.4 }; // versão 1.0.24
export const LUGAR_DA_OSTRA = { x: -8.2, z: -1.2 }; // versão 1.0.35: na parte Ostra
export const LUGAR_DO_LIVRO = { x: -10.8, z: -0.4 }; // versão 1.0.40: idem, à esquerda
const RAIO_DA_CABANA = 1.3; // metros (a parede)
const ALTURA_DA_PAREDE = 1.35;
const ALTURA_DO_TELHADO = 1.55;
// Cores
const COR_DA_PAREDE = 0xc9a066; // bambu
const COR_DA_PALHA = 0xe6c46a;
const COR_DA_PORTA = 0x4a2a14;
const COR_DA_MADEIRA = 0xa8743e;
const COR_DA_SETA = 0xfff4d6;
// =========================================

// Parede: um tambor de 8 lados, mais estreito em cima
const criarParedeDaCabana = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, RAIO_DA_CABANA, RAIO_DA_CABANA, true, false) },
  { y: ALTURA_DA_PAREDE, pontos: anelRedondo(8, RAIO_DA_CABANA * 0.94, RAIO_DA_CABANA * 0.94, true, false) },
], { fecharEmbaixo: false });

// Telhado de palha: cone de 8 lados que sai para fora da parede, com a ponta um pouco torta
const criarTelhadoDaCabana = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, RAIO_DA_CABANA * 1.45, RAIO_DA_CABANA * 1.45, true, false).map(([x, z], i) => [x, z * (i % 2 ? 1 : 1.04)]) },
  { y: 0.12, pontos: anelRedondo(8, RAIO_DA_CABANA * 1.38, RAIO_DA_CABANA * 1.38, true, false) },
  { y: ALTURA_DO_TELHADO * 0.6, pontos: anelRedondo(8, RAIO_DA_CABANA * 0.6, RAIO_DA_CABANA * 0.6, true, false).map(([x, z]) => [x + 0.04, z]) },
  { y: ALTURA_DO_TELHADO, pontos: [[0.1, 0]] },
]);

// Poste e tábua da placa
const criarPosteDaPlaca = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.08, 0.08, true, false) },
  { y: 1.5, pontos: anelRedondo(6, 0.07, 0.07, true, false) },
]);
const criarTabuaDaPlaca = () => criarPecaPorAneis([
  { y: -0.25, pontos: [[-0.55, -0.05], [0.55, -0.05], [0.55, 0.05], [-0.55, 0.05]] },
  { y: 0.25, pontos: [[-0.55, -0.05], [0.55, -0.05], [0.55, 0.05], [-0.55, 0.05]] },
]);

// Devolve { grupo, solidosLocais, cachos, cabana (para modelosDaDecoracao.js) } (em volta do meio da ilha, como os da ilha). cachos: os
// das bananeiras (o arquipélago põe as bananas de volta no recomeço)
export function criarEnfeitesDoHub(opcoes) {
  const grupo = new THREE.Group();
  grupo.name = 'enfeitesDoHub';

  const cabana = new THREE.Group();
  cabana.position.set(LUGAR_DA_CABANA.x, 0, LUGAR_DA_CABANA.z);
  cabana.scale.setScalar(TAMANHO_DA_CABANA); // a porta olha para a câmera (+z)
  adicionarPecaComContorno(cabana, 'paredeDaCabana', criarParedeDaCabana, obterMaterial(COR_DA_PAREDE, opcoes), opcoes, CONTORNO_DO_CORPO);
  // Num grupo só dele: a decoração (versão 1.0.46) troca o telhado
  const telhadoDePalha = new THREE.Group();
  telhadoDePalha.position.y = ALTURA_DA_PAREDE - 0.1;
  adicionarPecaComContorno(telhadoDePalha, 'telhadoDaCabana', criarTelhadoDaCabana, obterMaterial(COR_DA_PALHA, opcoes), opcoes, CONTORNO_DO_CORPO);
  cabana.add(telhadoDePalha);
  // Porta: uma folha escura arredondada em cima, na face da frente (+z do grupo)
  const porta = new THREE.Group();
  porta.position.set(0, 0, RAIO_DA_CABANA * 0.93 + 0.02);
  adicionarFolhaComContorno(porta, 'portaDaCabana', [
    [-0.32, 0, 0], [0.32, 0, 0], [0.32, 0.8, 0], [0.2, 1.0, 0], [0, 1.06, 0], [-0.2, 1.0, 0], [-0.32, 0.8, 0],
  ], obterMaterial(COR_DA_PORTA, opcoes), opcoes, 1.12);
  cabana.add(porta);
  grupo.add(cabana);

  const placa = new THREE.Group();
  placa.position.set(LUGAR_DA_PLACA.x, 0, LUGAR_DA_PLACA.z);
  // A tábua fica virada para o sul (para quem vem do meio) e a seta aponta para o norte
  const materialDaMadeira = obterMaterial(COR_DA_MADEIRA, opcoes);
  adicionarPecaComContorno(placa, 'posteDaPlaca', criarPosteDaPlaca, materialDaMadeira, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(placa, 'tabuaDaPlaca', criarTabuaDaPlaca, materialDaMadeira, opcoes, CONTORNO_DO_CORPO, 0, 1.25, 0);
  const seta = new THREE.Group();
  seta.position.set(0, 1.25, 0.065);
  adicionarFolhaComContorno(seta, 'setaDaPlaca', [
    [-0.4, -0.06, 0], [0.12, -0.06, 0], [0.12, -0.17, 0], [0.42, 0, 0], [0.12, 0.17, 0], [0.12, 0.06, 0], [-0.4, 0.06, 0],
  ], obterMaterial(COR_DA_SETA, opcoes), opcoes, 1.15);
  seta.rotation.z = Math.PI / 2; // aponta para cima na tábua = "siga em frente"
  placa.add(seta);
  grupo.add(placa);

  // Uma bananeira em casa (versão 1.0.24)
  const bananeira = criarBananeira(opcoes, LUGAR_DA_BANANEIRA.x, LUGAR_DA_BANANEIRA.z, 2.4);
  grupo.add(bananeira.grupo);

  // A ostra das melhorias (versão 1.0.35), virada para quem vem do meio
  const ostra = criarOstraDeCasa(opcoes);
  ostra.position.set(LUGAR_DA_OSTRA.x, 0, LUGAR_DA_OSTRA.z);
  ostra.rotation.y = 0;
  grupo.add(ostra);

  // O livro do catálogo num toco (versão 1.0.40), virado para o começo
  const livro = criarLivroNoToco(opcoes);
  livro.position.set(LUGAR_DO_LIVRO.x, 0, LUGAR_DO_LIVRO.z);
  livro.rotation.y = 0.25;
  grupo.add(livro);

  const solidosLocais = [
    // Só bloqueia: ele não sobe nem agarra nela (terreno.js)
    { x: LUGAR_DA_OSTRA.x, z: LUGAR_DA_OSTRA.z, raio: 0.85, altura: 0.35, soBloqueia: true, ehCoqueiro: false },
    { x: LUGAR_DO_LIVRO.x, z: LUGAR_DO_LIVRO.z, raio: 0.55, altura: 0.35, soBloqueia: true, ehCoqueiro: false },
    { x: LUGAR_DA_CABANA.x, z: LUGAR_DA_CABANA.z, raio: RAIO_DA_CABANA * TAMANHO_DA_CABANA, altura: 0.35, soBloqueia: true, ehCoqueiro: false },
    bananeira.solidoLocal,
  ];
  return { grupo, solidosLocais, cachos: [bananeira.solidoLocal.cacho],
    cabana: { ...LUGAR_DA_CABANA, giro: 0, tamanho: TAMANHO_DA_CABANA, alturaDoTelhado: telhadoDePalha.position.y * TAMANHO_DA_CABANA, telhadoDePalha } };
}
