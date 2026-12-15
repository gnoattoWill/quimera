// Aves de rapina (GDD 12, versão 0.20.49): os mobs que voam. Um modelo só, com cores e
// detalhes de cada ave:
// - Gavião (Cerrado): pardo-acinzentado, peito claro com listras e um monóculo de latão;
// - Urubu-de-cabeça-vermelha (Caatinga, versão 0.20.50 no lugar do carcará, decisão do dono):
//   preto-amarronzado, cabeça pelada vermelha e pequena, bico claro, as penas grandes das asas
//   prateadas e anilhas de latão nas pernas.
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), asas, cauda e garras em
// polígonos-folha, contorno grosso e toon de 2 tons. Olha para +z.
//
// Juntas: corpo (gira inteiro: deitado voando, em pé no chão), cabeca, asaDireita/asaEsquerda
// (ombro) com pontaDaAsaDireita/pontaDaAsaEsquerda, cauda, pernaDireita/pernaEsquerda.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const COR_DA_PUPILA = 0x14101a;
const COR_DO_LATAO = 0xc8963a;
const COR_DA_PONTA_DO_BICO = 0x2a2420;

export const PALETAS_DAS_AVES = {
  gaviao: {
    costas: 0x6e6050, peito: 0xdccca8, listras: 0x8a6a4a, cabeca: 0x7a6c5c, bico: 0xe8c040,
    pernas: 0xe8c040, olho: 0xffb020, cauda: 0x5a4a3c, faixaDaCauda: 0xc8b898, escala: 1.55,
    temMonoculo: true, temBone: false,
  },
  urubu: {
    costas: 0x2e2622, peito: 0x3a302a, listras: 0x2e2622, cabeca: 0xc8402e, bico: 0xe8e0c8,
    pontaDoBico: 0xd8d0b8, pernas: 0xc8a090, olho: 0x8a3020, cauda: 0x262020, faixaDaCauda: 0x3a302a,
    penasDasAsas: 0xa8a098, escala: 1.7, escalaDaCabeca: 0.8, temMonoculo: false, temBone: false, temAnilha: true,
  },
};

const ALTURA_DO_QUADRIL = 0.3;
const COMPRIMENTO_DA_PERNA = 0.24;

function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Corpo: ovo comprido e deitado, peito estufado na frente, afinando para a cauda
const criarCorpo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.24, pontos: anelRedondo(6, 0.05, 0.04) },
  { y: -0.12, pontos: anelRedondo(6, 0.1, 0.09) },
  { y: 0.04, pontos: anelRedondo(6, 0.125, 0.13).map(([x, z]) => [x, z + 0.02]) },
  { y: 0.16, pontos: anelRedondo(6, 0.1, 0.11).map(([x, z]) => [x, z + 0.02]) },
  { y: 0.23, pontos: anelRedondo(6, 0.06, 0.06) },
]));
// Peito claro: placa na frente de baixo do corpo, com listras escuras por cima
const PONTOS_DO_PEITO = [[-0.09, -0.06, 0.18], [0.09, -0.06, 0.18], [0.08, -0.12, 0.0], [0, -0.13, -0.1], [-0.08, -0.12, 0.0]];
const LISTRAS_DO_PEITO = [0.12, 0.04, -0.04].map((z) => [[-0.07, -0.128, z + 0.02], [0.07, -0.128, z + 0.02], [0, -0.135, z - 0.01]]);

const criarCabeca = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(6, 0.06, 0.06) },
  { y: 0.01, pontos: anelRedondo(6, 0.075, 0.075).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.07, pontos: anelRedondo(6, 0.05, 0.05).map(([x, z]) => [x, z + 0.015]) },
]));
// Bico de gancho: grosso na base e com a ponta escura curvada para baixo
const criarBico = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0.06, pontos: anelRedondo(4, 0.032, 0.03).map(([x, z]) => [x, z + 0.012]) },
  { y: 0.1, pontos: anelRedondo(4, 0.022, 0.024).map(([x, z]) => [x, z + 0.01]) },
], { fecharEmbaixo: false }));
const criarPontaDoBico = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0.1, pontos: anelRedondo(4, 0.022, 0.024).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.13, pontos: anelRedondo(4, 0.012, 0.014).map(([x, z]) => [x, z - 0.012]) },
  { y: 0.14, pontos: [[0, -0.04]] },
], { fecharEmbaixo: false, fecharEmCima: false }));

const criarPontosDoOlho = (raio, lado, centro = [0.025, 0.02]) => anelRedondo(6, raio, raio, false).map(([y, z]) => [lado * 0.07, y + centro[1], z + centro[0]]);
// Sobrancelha de rapina: uma folha escura por cima do olho (o olhar bravo)
const criarPontosDaSobrancelha = (lado) => [[lado * 0.072, 0.05, 0.06], [lado * 0.074, 0.055, -0.01], [lado * 0.06, 0.07, 0.0]];
// Boné preto do carcará (folha deitada no alto da cabeça, com uma pontinha atrás)
const PONTOS_DO_BONE = [[-0.05, 0.075, 0.05], [0.05, 0.075, 0.05], [0.055, 0.07, -0.03], [0, 0.06, -0.11], [-0.055, 0.07, -0.03]];
// Cara vermelha do carcará: uma folha de cada lado, entre o olho e o bico
const criarPontosDaCara = (lado) => [[lado * 0.071, 0.0, 0.08], [lado * 0.072, 0.04, 0.07], [lado * 0.074, 0.035, 0.02], [lado * 0.072, -0.01, 0.03]];

// Asa: parte de dentro (do ombro) e a ponta, com as penas grandes em "dedos" no fim
const criarPontosDaAsa = (lado) => [[0, 0, 0.07], [lado * 0.34, 0, 0.06], [lado * 0.34, 0, -0.13], [0, 0, -0.1]];
const criarPontosDaPonta = (lado) => [[0, 0, 0.06], [lado * 0.22, 0, 0.03], [lado * 0.3, 0, -0.05], [lado * 0.2, 0, -0.14], [0, 0, -0.13]];
const criarPenasDaPonta = (lado) => [0.0, -0.05, -0.1].map((z, i) => [
  [lado * (0.22 + i * 0.01), 0, z + 0.03], [lado * (0.22 + i * 0.01), 0, z - 0.02], [lado * (0.36 - i * 0.03), 0, z - 0.02 - i * 0.02],
]);
// Cauda em leque, com uma faixa clara
const PONTOS_DA_CAUDA = [[-0.04, 0, 0], [0.04, 0, 0], [0.1, 0, -0.2], [0, 0, -0.23], [-0.1, 0, -0.2]];
const PONTOS_DA_FAIXA_DA_CAUDA = [[-0.085, 0.004, -0.15], [0.085, 0.004, -0.15], [0.09, 0.004, -0.18], [-0.09, 0.004, -0.18]];

const criarCoxa = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(5, 0.03, 0.03) },
  { y: -0.02, pontos: anelRedondo(5, 0.05, 0.05) },
  { y: 0.04, pontos: anelRedondo(5, 0.04, 0.04) },
]);
const criarCanela = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_PERNA, pontos: anelRedondo(4, 0.016, 0.016) },
  { y: -0.1, pontos: anelRedondo(4, 0.02, 0.02) },
], { fecharEmCima: false });
const criarAnilha = () => criarPecaPorAneis([
  { y: -0.2, pontos: anelRedondo(5, 0.026, 0.026) },
  { y: -0.15, pontos: anelRedondo(5, 0.027, 0.027) },
]);
// Garras: três dedos para a frente e um para trás, com unhas escuras
const PONTOS_DAS_GARRAS = [
  [[-0.012, 0, 0], [0.012, 0, 0], [-0.045, -0.01, 0.07]],
  [[-0.012, 0, 0], [0.012, 0, 0], [0, -0.01, 0.08]],
  [[-0.012, 0, 0], [0.012, 0, 0], [0.045, -0.01, 0.07]],
  [[-0.01, 0, 0], [0.01, 0, 0], [0, -0.01, -0.06]],
];

// idDaAve: 'gaviao' ou 'urubu' (PALETAS_DAS_AVES). opcoes: { usarCurvatura }
export function criarModeloDaAveDeRapina(idDaAve, opcoes = {}) {
  const paleta = PALETAS_DAS_AVES[idDaAve];
  const nome = (peca) => idDaAve + '-' + peca;
  const modelo = new THREE.Group();
  const costas = obterMaterial(paleta.costas, opcoes);
  const amarelo = obterMaterial(paleta.pernas, opcoes);

  const corpo = criarJunta(0, ALTURA_DO_QUADRIL + 0.04, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, nome('corpo'), criarCorpo, costas, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(corpo, nome('peito'), PONTOS_DO_PEITO, obterMaterial(paleta.peito, opcoes), opcoes, 1.0);
  LISTRAS_DO_PEITO.forEach((pontos, i) => adicionarFolhaComContorno(corpo, nome('listra-' + i), pontos, obterMaterial(paleta.listras, opcoes), opcoes, 1.0));

  const cauda = criarJunta(0, 0.02, -0.22);
  adicionarFolhaComContorno(cauda, nome('cauda'), PONTOS_DA_CAUDA, obterMaterial(paleta.cauda, opcoes), opcoes, 1.15, [0, -0.006, 0]);
  adicionarFolhaComContorno(cauda, nome('faixa-da-cauda'), PONTOS_DA_FAIXA_DA_CAUDA, obterMaterial(paleta.faixaDaCauda, opcoes), opcoes, 1.0);
  corpo.add(cauda);

  const cabeca = criarJunta(0, 0.06, 0.22);
  cabeca.scale.setScalar(paleta.escalaDaCabeca ?? 1); // urubu: cabeça pelada pequena
  corpo.add(cabeca);
  adicionarPecaComContorno(cabeca, nome('cabeca'), criarCabeca, obterMaterial(paleta.cabeca, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(cabeca, nome('bico'), criarBico, obterMaterial(paleta.bico, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarPecaComContorno(cabeca, nome('ponta-do-bico'), criarPontaDoBico, obterMaterial(paleta.pontaDoBico ?? COR_DA_PONTA_DO_BICO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  for (const lado of [-1, 1]) {
    if (paleta.temBone) adicionarFolhaComContorno(cabeca, nome('cara-' + lado), criarPontosDaCara(lado), obterMaterial(paleta.cara, opcoes), opcoes, 1.0);
    // Monóculo de latão do gavião: um aro maior atrás do olho direito
    if (paleta.temMonoculo && lado === -1) {
      adicionarFolhaComContorno(cabeca, nome('monoculo'), criarPontosDoOlho(0.034, lado * 1.02), obterMaterial(COR_DO_LATAO, opcoes), opcoes, 1.25, [-lado * 0.004, 0, 0]);
    }
    adicionarFolhaComContorno(cabeca, nome('olho-' + lado), criarPontosDoOlho(0.024, lado * 1.04), obterMaterial(paleta.olho, opcoes), opcoes, 1.3, [-lado * 0.004, 0, 0]);
    adicionarFolhaComContorno(cabeca, nome('pupila-' + lado), criarPontosDoOlho(0.011, lado * 1.07), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
    adicionarFolhaComContorno(cabeca, nome('sobrancelha-' + lado), criarPontosDaSobrancelha(lado), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
  }
  if (paleta.temBone) {
    adicionarFolhaComContorno(cabeca, nome('bone'), PONTOS_DO_BONE, obterMaterial(paleta.bone, opcoes), opcoes, 1.15, [0, -0.006, 0]);
  }

  // Asas: o ombro fica no alto das costas; a ponta dobra sozinha
  const asas = [];
  const pontas = [];
  for (const lado of [-1, 1]) {
    const asa = criarJunta(lado * 0.09, 0.07, 0.06);
    adicionarFolhaComContorno(asa, nome('asa-' + lado), criarPontosDaAsa(lado), costas, opcoes, 1.12, [0, -0.006, 0]);
    const ponta = criarJunta(lado * 0.34, 0, 0);
    adicionarFolhaComContorno(ponta, nome('ponta-da-asa-' + lado), criarPontosDaPonta(lado), costas, opcoes, 1.12, [0, -0.006, 0]);
    criarPenasDaPonta(lado).forEach((pontos, i) => adicionarFolhaComContorno(ponta, nome('pena-' + lado + '-' + i), pontos, obterMaterial(paleta.penasDasAsas ?? paleta.cauda, opcoes), opcoes, 1.15, [0, -0.006, 0]));
    asa.add(ponta);
    corpo.add(asa);
    asas.push(asa);
    pontas.push(ponta);
  }

  // Pernas amarelas com garras (presas no modelo, não no corpo: ficam no chão quando ele se inclina)
  const pernas = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.06, ALTURA_DO_QUADRIL, 0);
    adicionarPecaComContorno(perna, nome('coxa'), criarCoxa, costas, opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(perna, nome('canela'), criarCanela, amarelo, opcoes, CONTORNO_DOS_DETALHES);
    // Anilha de latão na perna do urubu (o toque steampunk dele)
    if (paleta.temAnilha) adicionarPecaComContorno(perna, nome('anilha'), criarAnilha, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    const pe = criarJunta(0, -COMPRIMENTO_DA_PERNA - 0.05, 0);
    PONTOS_DAS_GARRAS.forEach((pontos, i) => adicionarFolhaComContorno(pe, nome('garra-' + i), pontos, amarelo, opcoes, 1.35, [0, -0.004, 0]));
    perna.add(pe);
    modelo.add(perna);
    pernas.push(perna);
  }

  // Ela olha para +z: o índice 0 (x negativo) é o lado DIREITO dela
  const partes = {
    corpo, cabeca, cauda,
    asaDireita: asas[0], asaEsquerda: asas[1], pontaDaAsaDireita: pontas[0], pontaDaAsaEsquerda: pontas[1],
    pernaDireita: pernas[0], pernaEsquerda: pernas[1],
  };
  juntarPecasParadas(modelo, Object.values(partes));
  modelo.scale.setScalar(paleta.escala);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

const misturar = (noChao, voando, pesoDoVoo) => noChao + (voando - noChao) * pesoDoVoo;

// Pose da ave a cada quadro:
// - pesoDoVoo: 0 no chão (em pé, asas dobradas), 1 voando (deitada, asas abertas);
// - faseDasAsas: avança sozinha (as asas batem com ela); planando: 0 a 1 (asas paradas, abertas);
// - aviso: 0 a 1 (no ar: empina, abre as asas para cima e mostra as garras; no chão: abre as asas);
// - rasante: 0 a 1 (mergulho: bico para baixo, asas para trás, garras para a frente);
// - fasePasso/corrida: andar no chão (pulinhos); bicada: 0 a 1.
export function posarAveDeRapina(partes, { pesoDoVoo = 0, faseDasAsas = 0, planando = 0, aviso = 0, rasante = 0, fasePasso = 0, corrida = 0, bicada = 0 }) {
  const passo = Math.sin(fasePasso);
  const batida = Math.sin(faseDasAsas) * (1 - planando) * (1 - rasante);
  const avisoNoAr = aviso * pesoDoVoo;
  const avisoNoChao = aviso * (1 - pesoDoVoo);

  // Corpo: em pé no chão (inclina correndo e na bicada), deitado no ar (bico para baixo no rasante)
  partes.corpo.rotation.x = misturar(-0.55 + 0.35 * corrida + 0.8 * bicada, 0.1 + 0.6 * rasante - 0.9 * avisoNoAr, pesoDoVoo);
  partes.corpo.position.y = ALTURA_DO_QUADRIL + 0.04 + Math.abs(Math.cos(fasePasso)) * 0.03 * corrida * (1 - pesoDoVoo)
    - batida * 0.03 * pesoDoVoo;
  partes.cabeca.rotation.x = misturar(0.5 - 0.35 * corrida - 0.3 * bicada - 0.2 * avisoNoChao, -0.1 - 0.4 * rasante + 0.7 * avisoNoAr, pesoDoVoo);
  partes.cauda.rotation.x = misturar(0.5, -0.05 + 0.25 * avisoNoAr, pesoDoVoo);
  partes.cauda.scale.x = 1 + 0.4 * pesoDoVoo * (1 - rasante); // leque aberto voando

  // Asas: dobradas para trás no chão (abrem no aviso), batendo ou planando no ar
  for (const [asa, ponta, lado] of [[partes.asaDireita, partes.pontaDaAsaDireita, -1], [partes.asaEsquerda, partes.pontaDaAsaEsquerda, 1]]) {
    const dobrada = (1 - pesoDoVoo) * (1 - avisoNoChao);
    asa.rotation.y = lado * (1.35 * dobrada + 0.9 * rasante * pesoDoVoo);
    asa.rotation.z = lado * (misturar(-0.2 + 0.9 * avisoNoChao, 0.15 + batida * 0.8 + 0.7 * avisoNoAr, pesoDoVoo) - 0.15 * rasante);
    ponta.rotation.z = lado * (batida * 0.4 * pesoDoVoo - 0.1 * dobrada);
    ponta.rotation.y = lado * (0.3 * rasante * pesoDoVoo - 2.9 * dobrada); // dobrada: a ponta volta por cima da asa
  }

  // Pernas: andando no chão; encolhidas para trás voando; garras para a frente no rasante e no aviso
  const pernasNoAr = 1.2 - 2.0 * Math.max(rasante, aviso);
  partes.pernaDireita.rotation.x = misturar(passo * 0.6 * corrida, pernasNoAr, pesoDoVoo);
  partes.pernaEsquerda.rotation.x = misturar(-passo * 0.6 * corrida, pernasNoAr, pesoDoVoo);
}
