// Ema (GDD 12, versão 0.20.49): segundo mob do Cerrado, a ave grande que corre e atropela.
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), penas desgrenhadas em
// polígonos-folha caindo do corpo como uma saia, contorno grosso, toon de 2 tons e uma
// coleira de latão (toque steampunk). Olha para +z. Cerca de 1,75 m de altura.
//
// Usa as mesmas juntas da seriema (corpo, pescoco, cabeca, topete, cauda, pernas e canelas)
// para aproveitar a pose dela (posarSeriema): andar, aviso, bicada e corrida.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const COR_DAS_PENAS = 0x8a8274; // cinza-pardo
const COR_DAS_PENAS_ESCURAS = 0x4e4840; // pontas da saia e a mancha preta na base do pescoço
const COR_DO_PESCOCO = 0x9c968a;
const COR_DO_BICO_E_PERNAS = 0x6e6a62; // cinza de pele grossa
const COR_DO_OLHO = 0xe8a030;
const COR_DA_PUPILA = 0x14101a;
const COR_DO_LATAO = 0xc8963a;

// Mesma altura de quadril da seriema (a pose dela usa esse número), corpo e pernas mais grossos
const ALTURA_DO_QUADRIL = 0.5;
const COMPRIMENTO_DA_COXA = 0.22;
const COMPRIMENTO_DA_CANELA = 0.27;
const ESCALA_DA_EMA = 1.75;

function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Corpo: ovo grande e alto, com as costas arredondadas (a ema é "corcunda")
const criarCorpo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.3, pontos: anelRedondo(7, 0.09, 0.08).map(([x, z]) => [x, z - 0.02]) },
  { y: -0.17, pontos: anelRedondo(7, 0.2, 0.2).map(([x, z]) => [x, z - 0.02]) },
  { y: 0.02, pontos: anelRedondo(7, 0.23, 0.24).map(([x, z]) => [x, z - 0.03]) },
  { y: 0.18, pontos: anelRedondo(7, 0.17, 0.19).map(([x, z]) => [x, z - 0.01]) },
  { y: 0.27, pontos: anelRedondo(7, 0.08, 0.09) },
]));

// Pescoço bem comprido, fino em cima
const criarPescoco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(5, 0.085, 0.08) },
  { y: 0.2, pontos: anelRedondo(5, 0.06, 0.055).map(([x, z]) => [x, z + 0.03]) },
  { y: 0.42, pontos: anelRedondo(5, 0.045, 0.045).map(([x, z]) => [x, z + 0.08]) },
], { fecharEmbaixo: false });

const criarColeira = () => criarPecaPorAneis([
  { y: 0.05, pontos: anelRedondo(6, 0.09, 0.085) },
  { y: 0.11, pontos: anelRedondo(6, 0.083, 0.078) },
]);

// Cabeça pequena e achatada, com o bico largo e chato
const criarCabeca = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(5, 0.045, 0.045) },
  { y: 0.0, pontos: anelRedondo(5, 0.06, 0.06) },
  { y: 0.06, pontos: anelRedondo(5, 0.045, 0.04).map(([x, z]) => [x, z + 0.01]) },
]));
const criarBico = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0.05, pontos: anelRedondo(4, 0.04, 0.022).map(([x, z]) => [x, z + 0.012]) },
  { y: 0.14, pontos: anelRedondo(4, 0.026, 0.012).map(([x, z]) => [x, z + 0.018]) },
  { y: 0.16, pontos: [[0, 0.025]] },
], { fecharEmCima: false }));

const criarPontosDoOlho = (raio, lado) => anelRedondo(6, raio, raio, false).map(([y, z]) => [lado * 0.057, y + 0.015, z + 0.015]);

// Saia de penas desgrenhadas: folhas caindo dos lados e de trás do corpo
const PENAS_DA_SAIA = [];
for (let i = 0; i < 9; i++) {
  const angulo = -2.1 + (i / 8) * 4.2; // dos lados até atrás (0 = atrás)
  const x = Math.sin(angulo) * 0.21;
  const z = -Math.cos(angulo) * 0.22 - 0.03;
  const paraFora = [Math.sin(angulo) * 0.07, -Math.cos(angulo) * 0.07];
  PENAS_DA_SAIA.push([
    [x - Math.cos(angulo) * 0.07, 0.02, z - Math.sin(angulo) * 0.07],
    [x + Math.cos(angulo) * 0.07, 0.02, z + Math.sin(angulo) * 0.07],
    [x + paraFora[0] + Math.cos(angulo) * 0.02, -0.28 - (i % 2) * 0.05, z + paraFora[1] + Math.sin(angulo) * 0.02],
  ]);
}

// Tufo de penas de trás (a "cauda" da ema: um penacho caído)
const PONTOS_DO_PENACHO = [[-0.08, 0.02, 0], [0.08, 0.02, 0], [0.06, -0.22, -0.12], [0, -0.3, -0.1], [-0.06, -0.22, -0.12]];
// Topete: só uma penugem curta no alto da cabeça
const PONTOS_DO_TOPETE = [[0, 0, 0.03], [0, 0.06, -0.02], [0, 0.01, -0.05]];

const criarCoxa = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_COXA, pontos: anelRedondo(5, 0.045, 0.045) },
  { y: -0.06, pontos: anelRedondo(5, 0.085, 0.09) },
  { y: 0.03, pontos: anelRedondo(5, 0.07, 0.07) },
]);
const criarCanela = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_CANELA, pontos: anelRedondo(4, 0.03, 0.03) },
  { y: 0, pontos: anelRedondo(4, 0.04, 0.04) },
]);
// Três dedos grossos para a frente (a ema não tem dedo para trás)
const PONTOS_DOS_DEDOS = [
  [[-0.025, 0, 0], [0.02, 0, 0], [-0.08, 0, 0.12]],
  [[-0.02, 0, 0], [0.02, 0, 0], [0, 0, 0.15]],
  [[-0.02, 0, 0], [0.025, 0, 0], [0.08, 0, 0.12]],
];

export function criarModeloDaEma(opcoes = {}) {
  const modelo = new THREE.Group();
  const penas = obterMaterial(COR_DAS_PENAS, opcoes);
  const penasEscuras = obterMaterial(COR_DAS_PENAS_ESCURAS, opcoes);
  const pele = obterMaterial(COR_DO_BICO_E_PERNAS, opcoes);

  const corpo = criarJunta(0, ALTURA_DO_QUADRIL + 0.08, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'ema-corpo', criarCorpo, penas, opcoes, CONTORNO_DO_CORPO);
  for (let i = 0; i < PENAS_DA_SAIA.length; i++) {
    adicionarFolhaComContorno(corpo, 'ema-saia-' + i, PENAS_DA_SAIA[i], i % 2 ? penasEscuras : penas, opcoes, 1.15, [0, 0, 0.006]);
  }

  const cauda = criarJunta(0, 0.06, -0.27);
  adicionarFolhaComContorno(cauda, 'ema-penacho', PONTOS_DO_PENACHO, penasEscuras, opcoes, 1.15, [0, 0.006, 0.004]);
  corpo.add(cauda);

  const pescoco = criarJunta(0, 0.12, 0.2);
  pescoco.rotation.x = 0.25;
  adicionarPecaComContorno(pescoco, 'ema-pescoco', criarPescoco, obterMaterial(COR_DO_PESCOCO, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(pescoco, 'ema-coleira', criarColeira, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  corpo.add(pescoco);

  const cabeca = criarJunta(0, 0.42, 0.08);
  pescoco.add(cabeca);
  adicionarPecaComContorno(cabeca, 'ema-cabeca', criarCabeca, obterMaterial(COR_DO_PESCOCO, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(cabeca, 'ema-bico', criarBico, pele, opcoes, CONTORNO_DOS_DETALHES);
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(cabeca, 'ema-olho-' + lado, criarPontosDoOlho(0.026, lado), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.3, [-lado * 0.004, 0, 0]);
    adicionarFolhaComContorno(cabeca, 'ema-pupila-' + lado, criarPontosDoOlho(0.011, lado * 1.04), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
  }
  const topete = criarJunta(0, 0.05, 0.0);
  adicionarFolhaComContorno(topete, 'ema-topete', PONTOS_DO_TOPETE, penasEscuras, opcoes, 1.2, [0.004, 0, 0]);
  cabeca.add(topete);

  const pernas = [];
  const canelas = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.11, ALTURA_DO_QUADRIL, 0);
    adicionarPecaComContorno(perna, 'ema-coxa', criarCoxa, penas, opcoes, CONTORNO_DO_CORPO);
    const canela = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    adicionarPecaComContorno(canela, 'ema-canela', criarCanela, pele, opcoes, CONTORNO_DOS_DETALHES);
    const pe = criarJunta(0, -COMPRIMENTO_DA_CANELA, 0);
    for (let i = 0; i < PONTOS_DOS_DEDOS.length; i++) {
      adicionarFolhaComContorno(pe, 'ema-dedo-' + i, PONTOS_DOS_DEDOS[i], pele, opcoes, 1.35, [0, -0.004, 0]);
    }
    canela.add(pe);
    perna.add(canela);
    modelo.add(perna);
    pernas.push(perna);
    canelas.push(canela);
  }

  const partes = {
    corpo, pescoco, cabeca, topete, cauda,
    pernaDireita: pernas[0], pernaEsquerda: pernas[1],
    canelaDireita: canelas[0], canelaEsquerda: canelas[1],
  };
  juntarPecasParadas(modelo, Object.values(partes));
  modelo.scale.setScalar(ESCALA_DA_EMA);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}
