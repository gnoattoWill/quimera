// Modelos dos itens (decisão do dono: bem simples). Usados nas miniaturas dos menus e na
// animação de mostrar o item (mostrarItem.js). Cada um tem 1 ou 2 peças facetadas, com
// poucos triângulos, e fica centralizado em volta do (0, 0, 0), com uns 30 cm de altura.
import * as THREE from 'three';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';

const COR_DA_CARNE = 0xb8324a;
const COR_DO_OSSO = 0xf0e8d0;
const COR_DO_LATAO = 0xd8a23a;
const COR_DA_FOLHA = 0x6aa03a;
const COR_DO_CHAPEU_DO_COGUMELO = 0xe8583a;
const COR_DO_PE_DO_COGUMELO = 0xf0e0c0;
const COR_DA_GARRA = 0xe0d4b8;
const COR_DO_CACTO = 0x4f8a5a;
const COR_DO_ESPINHO = 0xf0e4c0;
const COR_DA_PIMENTA = 0xe03a2a;
const COR_DO_CABINHO = 0x4a7a2a;
const COR_DO_FERRO_VELHO = 0x8a6a52;
const COR_DA_BRASA = 0xff6a1a;
const COR_DA_PENA = 0x8a7a68; // pena cinza-parda da seriema
const COR_DA_PONTA_DA_PENA = 0x3a3028;
const COR_DA_PRESA = 0xf4ecd8;
const COR_DA_GENGIVA = 0x9a5a48;

// Pena gigante (Seriema gigante): uma pena comprida e chata com a ponta escura
const PONTOS_DA_PENA = [[0, -0.17, 0], [0.06, -0.04, 0.01], [0.05, 0.1, 0], [0, 0.18, 0], [-0.05, 0.1, 0], [-0.06, -0.04, 0.01]];
const PONTOS_DA_PONTA_DA_PENA = [[0.05, 0.1, 0.004], [0, 0.18, 0.004], [-0.05, 0.1, 0.004]];
// Presa gigante (Cachorro-do-mato gigante): um dente grande e curvo saindo de um pedaço de gengiva
const criarPresa = () => criarPecaPorAneis([
  { y: -0.08, pontos: anelRedondo(5, 0.05, 0.045) },
  { y: 0.06, pontos: anelRedondo(5, 0.035, 0.03).map(([x, z]) => [x, z + 0.025]) },
  { y: 0.17, pontos: [[0, 0.07]] },
], { fecharEmCima: false });
const criarGengiva = () => criarPecaPorAneis([
  { y: -0.15, pontos: anelRedondo(5, 0.06, 0.05) },
  { y: -0.07, pontos: anelRedondo(5, 0.07, 0.06) },
]);

// Ferradura em brasa (Mula-sem-cabeça): um U grosso de ferro em brasa, em pé
const criarFerradura = () => criarTuboPorCaminho(Array.from({ length: 9 }, (_, i) => {
  const angulo = -2.4 + (i / 8) * 4.8;
  return [Math.sin(angulo) * 0.11, -Math.cos(angulo) * 0.12, 0, 0.032];
}), { lados: 5, lado: [0, 0, 1] });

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
// Sucata: porca sextavada de latão, em pé
const criarPorca = () => {
  const geometria = criarPecaPorAneis([
    { y: -0.05, pontos: anelRedondo(6, 0.13, 0.13) },
    { y: 0.05, pontos: anelRedondo(6, 0.13, 0.13) },
  ]);
  geometria.rotateX(Math.PI / 2);
  return geometria;
};
// Erva: uma folha comprida (4 pontos)
const PONTOS_DA_FOLHA = [[0, -0.15, 0], [0.07, -0.02, 0.01], [0, 0.17, 0], [-0.07, -0.02, 0.01]];
// Cogumelo: chapéu de 6 lados e pé curto
const criarChapeuDoCogumelo = () => criarPecaPorAneis([
  { y: 0.02, pontos: anelRedondo(6, 0.15, 0.15) },
  { y: 0.12, pontos: anelRedondo(6, 0.04, 0.04) },
]);
const criarPeDoCogumelo = () => criarPecaPorAneis([
  { y: -0.12, pontos: anelRedondo(4, 0.05, 0.05) },
  { y: 0.03, pontos: anelRedondo(4, 0.04, 0.04) },
]);
// Garra: cone curvo de 4 lados
const criarGarra = () => criarPecaPorAneis([
  { y: -0.14, pontos: anelRedondo(4, 0.06, 0.055) },
  { y: 0.04, pontos: anelRedondo(4, 0.04, 0.035).map(([x, z]) => [x, z + 0.03]) },
  { y: 0.16, pontos: [[0, 0.1]] },
], { fecharEmCima: false });

// Espinho de mandacaru: um gomo de cacto com 3 espinhos claros
const criarGomoDeCacto = () => criarPecaPorAneis([
  { y: -0.13, pontos: anelRedondo(6, 0.06, 0.06) },
  { y: 0.0, pontos: anelRedondo(6, 0.085, 0.085) },
  { y: 0.12, pontos: anelRedondo(6, 0.06, 0.06) },
  { y: 0.16, pontos: [[0, 0]] },
]);
const PONTOS_DO_ESPINHO = (altura, lado) => [[lado * 0.07, altura - 0.015, 0], [lado * 0.07, altura + 0.015, 0], [lado * 0.17, altura + 0.04, 0]];
// Pimenta-de-cheiro: gota vermelha e gorda com um cabinho verde
const criarPimenta = () => criarPecaPorAneis([
  { y: -0.13, pontos: [[0, 0]] },
  { y: -0.06, pontos: anelRedondo(6, 0.06, 0.06) },
  { y: 0.04, pontos: anelRedondo(6, 0.09, 0.09) },
  { y: 0.1, pontos: anelRedondo(6, 0.06, 0.06) },
]);
const criarCabinho = () => criarPecaPorAneis([
  { y: 0.1, pontos: anelRedondo(4, 0.02, 0.02) },
  { y: 0.18, pontos: anelRedondo(4, 0.012, 0.012).map(([x, z]) => [x + 0.03, z]) },
]);
// Engrenagem: roda achatada com 8 dentes (anel de 16 pontos, alternando o raio)
const criarEngrenagem = () => {
  const dentes = Array.from({ length: 16 }, (_, i) => {
    const angulo = (i / 16) * Math.PI * 2;
    const raio = i % 2 === 0 ? 0.16 : 0.12;
    return [Math.sin(angulo) * raio, Math.cos(angulo) * raio];
  });
  const geometria = criarPecaPorAneis([{ y: -0.03, pontos: dentes }, { y: 0.03, pontos: dentes }]);
  geometria.rotateX(Math.PI / 2); // em pé, de frente
  return geometria;
};
const criarEixoDaEngrenagem = () => {
  const geometria = criarPecaPorAneis([
    { y: -0.045, pontos: anelRedondo(6, 0.045, 0.045) },
    { y: 0.045, pontos: anelRedondo(6, 0.045, 0.045) },
  ]);
  geometria.rotateX(Math.PI / 2);
  return geometria;
};

const CRIADORES = {
  carne: (modelo, opcoes) => {
    modelo.rotation.z = 0.5;
    adicionarPecaComContorno(modelo, 'item-carne', criarCarne, obterMaterial(COR_DA_CARNE, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(modelo, 'item-osso', criarOsso, obterMaterial(COR_DO_OSSO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  },
  sucataDeLatao: (modelo, opcoes) => {
    adicionarPecaComContorno(modelo, 'item-porca', criarPorca, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  },
  ervaMedicinal: (modelo, opcoes) => {
    modelo.rotation.z = -0.3;
    adicionarFolhaComContorno(modelo, 'item-folha', PONTOS_DA_FOLHA, obterMaterial(COR_DA_FOLHA, opcoes), opcoes);
  },
  fungoDeArvore: (modelo, opcoes) => {
    adicionarPecaComContorno(modelo, 'item-chapeu', criarChapeuDoCogumelo, obterMaterial(COR_DO_CHAPEU_DO_COGUMELO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(modelo, 'item-pe', criarPeDoCogumelo, obterMaterial(COR_DO_PE_DO_COGUMELO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  },
  garraDoCapelobo: (modelo, opcoes) => {
    modelo.rotation.z = 0.4;
    adicionarPecaComContorno(modelo, 'item-garra', criarGarra, obterMaterial(COR_DA_GARRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  },
  espinhoDeMandacaru: (modelo, opcoes) => {
    modelo.rotation.z = 0.25;
    adicionarPecaComContorno(modelo, 'item-gomo', criarGomoDeCacto, obterMaterial(COR_DO_CACTO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    const materialDoEspinho = obterMaterial(COR_DO_ESPINHO, opcoes);
    for (const [altura, lado] of [[0.05, 1], [-0.03, -1], [-0.08, 1]]) {
      adicionarFolhaComContorno(modelo, 'item-espinho-' + altura + lado, PONTOS_DO_ESPINHO(altura, lado), materialDoEspinho, opcoes, 1.3);
    }
  },
  pimentaDeCheiro: (modelo, opcoes) => {
    modelo.rotation.z = -0.35;
    adicionarPecaComContorno(modelo, 'item-pimenta', criarPimenta, obterMaterial(COR_DA_PIMENTA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(modelo, 'item-cabinho', criarCabinho, obterMaterial(COR_DO_CABINHO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  },
  ferraduraEmBrasa: (modelo, opcoes) => {
    modelo.rotation.z = 0.3;
    adicionarPecaComContorno(modelo, 'item-ferradura', criarFerradura, obterMaterial(COR_DA_BRASA, opcoes, { brilho: COR_DA_BRASA }), opcoes, CONTORNO_DOS_DETALHES);
  },
  penaDeSeriemaGigante: (modelo, opcoes) => {
    modelo.rotation.z = -0.4;
    adicionarFolhaComContorno(modelo, 'item-pena', PONTOS_DA_PENA, obterMaterial(COR_DA_PENA, opcoes), opcoes);
    adicionarFolhaComContorno(modelo, 'item-ponta-da-pena', PONTOS_DA_PONTA_DA_PENA, obterMaterial(COR_DA_PONTA_DA_PENA, opcoes), opcoes);
  },
  presaDeCachorroGigante: (modelo, opcoes) => {
    modelo.rotation.z = 0.35;
    adicionarPecaComContorno(modelo, 'item-presa', criarPresa, obterMaterial(COR_DA_PRESA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(modelo, 'item-gengiva', criarGengiva, obterMaterial(COR_DA_GENGIVA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  },
  engrenagem: (modelo, opcoes) => {
    adicionarPecaComContorno(modelo, 'item-engrenagem', criarEngrenagem, obterMaterial(COR_DO_FERRO_VELHO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(modelo, 'item-eixo', criarEixoDaEngrenagem, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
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
