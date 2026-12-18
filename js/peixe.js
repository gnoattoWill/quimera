// Peixe de bolhas (versão 1.0.4, decisão do dono; GDD 12): ficou no lugar do sapo de bolhas.
// Fora da água, ele anda aos PULOS no chão (se debatendo) e cospe as mesmas bolhas que flutuam
// até o jogador (mobs.js, ataque 'bolhas'; bolhas.js). No código continua com o id
// 'sapoDeBolhas' (as regras, o jeito de segurar e os pontos da arena são os mesmos).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), corpo alto e achatado dos
// lados, nadadeiras e rabo em polígonos-folha, olho grande de lado, boca de beiço grosso, papo
// que incha antes de cuspir, válvula de latão nas costas (de onde "sai o ar"), contorno grosso e
// toon de 2 tons. Olha para +z.
//
// Juntas: corpo (todo o tronco), rabo (balança), boca (o beiço de baixo abre), papo (incha),
// nadadeiraDireita/nadadeiraEsquerda (batem).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const COR_DAS_COSTAS = 0x3f6f98;
const COR_DA_BARRIGA = 0xd8ecea;
const COR_DAS_NADADEIRAS = 0xff8a3a;
const COR_DAS_MANCHAS = 0x24476a;
const COR_DO_OLHO = 0xfff2b0;
const COR_DA_PUPILA = 0x14101a;
const COR_DO_PAPO = 0x9ad0e0;
const COR_DO_LATAO = 0xc8963a;
const COR_DA_BOCA = 0x3a1420;
const ESCALA_DO_PEIXE = 1.15;
const TAMANHO_DO_PAPO = 1.3;

const ALTURA_DO_CORPO = 0.2; // centro do corpo acima do chão
const ALTURA_DO_PULO = 0.14; // metros que o corpo sobe a cada pulinho

function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Corpo: alto e fino (achatado dos lados), mais gordo na frente. (Antes de deitar: y = frente/trás;
// o "z" do anel vira para baixo, então o raio em z é a altura.) Anéis de 8 lados sem giro: o ponto
// mais largo fica bem no meio da altura (é ali que o olho e as manchas encostam).
const anelDoCorpo = (largura, altura) => anelRedondo(8, largura, altura, false);
const criarCorpo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.22, pontos: anelDoCorpo(0.035, 0.045) },
  { y: -0.1, pontos: anelDoCorpo(0.075, 0.115) },
  { y: 0.04, pontos: anelDoCorpo(0.1, 0.15) },
  { y: 0.17, pontos: anelDoCorpo(0.088, 0.12) },
  { y: 0.27, pontos: anelDoCorpo(0.045, 0.06) },
]));

// Talo do rabo (a nadadeira do rabo é folha)
const criarTaloDoRabo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.13, pontos: anelRedondo(6, 0.018, 0.03) },
  { y: 0.02, pontos: anelRedondo(6, 0.035, 0.05) },
]));

// Beiço de baixo (gira para baixo e abre a boca)
const criarBeico = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.02, pontos: anelRedondo(6, 0.045, 0.02) },
  { y: 0.06, pontos: anelRedondo(6, 0.05, 0.028) },
  { y: 0.09, pontos: anelRedondo(6, 0.03, 0.018) },
]));

// Papo embaixo da boca: bola facetada que incha antes de cuspir as bolhas
const criarPapo = () => criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(6, 0.04, 0.04) },
  { y: -0.025, pontos: anelRedondo(6, 0.08, 0.075) },
  { y: 0.02, pontos: anelRedondo(6, 0.07, 0.065) },
  { y: 0.045, pontos: anelRedondo(6, 0.035, 0.03) },
]);

// Válvula de latão nas costas (de onde "sai o ar" das bolhas)
const criarValvula = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.035, 0.035) },
  { y: 0.05, pontos: anelRedondo(6, 0.028, 0.028) },
  { y: 0.065, pontos: anelRedondo(6, 0.05, 0.05) },
  { y: 0.085, pontos: anelRedondo(6, 0.05, 0.05) },
]);

// Nadadeira das costas: duas pontas para trás
const PONTOS_DA_NADADEIRA_DAS_COSTAS = [
  [[0, 0.135, 0.08], [0, 0.11, -0.12], [0, 0.27, -0.1]],
  [[0, 0.135, 0.08], [0, 0.2, -0.02], [0, 0.25, 0.02]],
];
// Nadadeira de baixo (atrás da barriga)
const PONTOS_DA_NADADEIRA_DE_BAIXO = [[0, -0.1, -0.04], [0, -0.09, -0.15], [0, -0.17, -0.14]];
// Rabo: forquilha alta (duas pontas, em cima e embaixo)
const PONTOS_DO_RABO = [
  [[0, 0, -0.1], [0, 0.17, -0.25], [0, 0.03, -0.17]],
  [[0, 0, -0.1], [0, -0.03, -0.17], [0, -0.15, -0.23]],
];
// Nadadeira do lado (perto da guelra), para trás e para fora
const criarPontosDaNadadeiraDoLado = (lado) => [[0, 0.02, 0], [lado * 0.07, -0.05, -0.12], [lado * 0.02, -0.06, -0.06]];
// Manchas escuras nos lados e a guelra (folhas coladas no corpo)
const criarPontosDasManchas = (lado) => [
  [[lado * 0.088, 0.07, -0.02], [lado * 0.082, 0.09, -0.08], [lado * 0.09, 0.04, -0.09]],
  [[lado * 0.07, 0.05, -0.13], [lado * 0.06, 0.07, -0.17], [lado * 0.072, 0.02, -0.17]],
];
const criarPontosDaGuelra = (lado) => [[lado * 0.1, 0.07, 0.07], [lado * 0.1, -0.06, 0.07], [lado * 0.103, 0.0, 0.04]];
// Barriga clara embaixo (de um lado ao outro)
const PONTOS_DA_BARRIGA = [[-0.05, -0.135, 0.2], [0.05, -0.135, 0.2], [0.075, -0.142, 0.04], [0.04, -0.11, -0.12], [-0.04, -0.11, -0.12], [-0.075, -0.142, 0.04]];
const criarPontosDoOlho = (raio, lado, fora) => anelRedondo(8, raio, raio, false).map(([y, z]) => [lado * fora, y + 0.035, z + 0.15]);
// Céu da boca escuro (aparece quando o beiço abre)
const PONTOS_DO_CEU_DA_BOCA = [[-0.035, -0.04, 0.22], [0.035, -0.04, 0.22], [0.03, -0.035, 0.29], [-0.03, -0.035, 0.29]];

// opcoes: { usarCurvatura }
export function criarModeloDoPeixe(opcoes = {}) {
  const prefixo = 'peixe-';
  const modelo = new THREE.Group();
  const escamas = obterMaterial(COR_DAS_COSTAS, opcoes);
  const barriga = obterMaterial(COR_DA_BARRIGA, opcoes);
  const nadadeira = obterMaterial(COR_DAS_NADADEIRAS, opcoes);
  const manchas = obterMaterial(COR_DAS_MANCHAS, opcoes);

  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, prefixo + 'corpo', criarCorpo, escamas, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(corpo, prefixo + 'barriga', PONTOS_DA_BARRIGA, barriga, opcoes, 1.0, [0, 0.004, 0]);
  adicionarFolhaComContorno(corpo, prefixo + 'ceuDaBoca', PONTOS_DO_CEU_DA_BOCA, obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.0);
  PONTOS_DA_NADADEIRA_DAS_COSTAS.forEach((pontos, i) => adicionarFolhaComContorno(corpo, prefixo + 'nadadeiraDasCostas-' + i, pontos, nadadeira, opcoes, 1.25));
  adicionarFolhaComContorno(corpo, prefixo + 'nadadeiraDeBaixo', PONTOS_DA_NADADEIRA_DE_BAIXO, nadadeira, opcoes, 1.25);
  const valvula = criarJunta(0, 0.135, 0.14);
  adicionarPecaComContorno(valvula, prefixo + 'valvula', criarValvula, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  corpo.add(valvula);

  // Olhos grandes de lado, manchas e guelras
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(corpo, prefixo + 'olho-' + lado, criarPontosDoOlho(0.045, lado, 0.094), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.25, [-lado * 0.004, 0, 0]);
    adicionarFolhaComContorno(corpo, prefixo + 'pupila-' + lado, criarPontosDoOlho(0.022, lado, 0.098), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0, [-lado * 0.002, 0, 0]);
    criarPontosDasManchas(lado).forEach((pontos, i) => adicionarFolhaComContorno(corpo, prefixo + 'mancha-' + lado + '-' + i, pontos, manchas, opcoes, 1.0, [-lado * 0.003, 0, 0]));
    adicionarFolhaComContorno(corpo, prefixo + 'guelra-' + lado, criarPontosDaGuelra(lado), manchas, opcoes, 1.0, [-lado * 0.003, 0, 0]);
  }

  // Rabo: talo e forquilha, balança para os lados
  const rabo = criarJunta(0, 0, -0.2);
  adicionarPecaComContorno(rabo, prefixo + 'taloDoRabo', criarTaloDoRabo, escamas, opcoes, CONTORNO_DO_CORPO);
  PONTOS_DO_RABO.forEach((pontos, i) => adicionarFolhaComContorno(rabo, prefixo + 'rabo-' + i, pontos, nadadeira, opcoes, 1.25));
  corpo.add(rabo);

  // Boca na ponta: o beiço de baixo gira para baixo
  const boca = criarJunta(0, -0.035, 0.2);
  adicionarPecaComContorno(boca, prefixo + 'beico', criarBeico, nadadeira, opcoes, CONTORNO_DO_CORPO);
  corpo.add(boca);

  // Papo embaixo da boca
  const papo = criarJunta(0, -0.1, 0.15);
  papo.scale.setScalar(TAMANHO_DO_PAPO);
  adicionarPecaComContorno(papo, prefixo + 'papo', criarPapo, obterMaterial(COR_DO_PAPO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  corpo.add(papo);

  // Nadadeiras dos lados (batem quando ele pula)
  const nadadeiras = [];
  for (const lado of [-1, 1]) {
    const junta = criarJunta(lado * 0.095, -0.03, 0.06);
    adicionarFolhaComContorno(junta, prefixo + 'nadadeiraDoLado-' + lado, criarPontosDaNadadeiraDoLado(lado), nadadeira, opcoes, 1.25);
    corpo.add(junta);
    nadadeiras.push(junta);
  }

  // Ele olha para +z: o índice 0 (x negativo) é o lado DIREITO dele
  const partes = {
    corpo, rabo, boca, papo,
    nadadeiraDireita: nadadeiras[0], nadadeiraEsquerda: nadadeiras[1],
  };
  juntarPecasParadas(modelo, [corpo, rabo, boca, papo, ...nadadeiras]);
  modelo.scale.setScalar(ESCALA_DO_PEIXE);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose do peixe a cada quadro (os mesmos valores do mob que o sapo usava, mobs.js):
// - fasePasso / corrida: anda aos pulos, se debatendo (o corpo pula, tomba de lado, o rabo bate);
// - aviso: levanta a cabeça e incha o papo (vai cuspir bolhas);
// - bicada: o beiço abre (cuspindo bolha).
export function posarPeixe(partes, { fasePasso = 0, corrida = 0, aviso = 0, bicada = 0 }) {
  const agora = performance.now() * 0.001;
  const pulo = Math.max(0, Math.sin(fasePasso)) * (0.35 + corrida);
  // Parado ele também se debate um pouco (peixe fora d'água)
  const debatida = Math.sin(agora * 9) * 0.12 * (1 - Math.min(1, corrida + aviso));
  partes.corpo.position.y = ALTURA_DO_CORPO + pulo * ALTURA_DO_PULO;
  partes.corpo.rotation.z = Math.sin(fasePasso * 0.5) * 0.35 * Math.min(1, 0.3 + corrida) + debatida * 0.5;
  partes.corpo.rotation.x = -0.2 * pulo - 0.3 * aviso;
  partes.rabo.rotation.y = Math.sin(fasePasso * 2) * 0.6 * Math.min(1, corrida + 0.2) + debatida * 2;
  const batida = Math.sin(fasePasso * 2 + agora * 6) * 0.5;
  partes.nadadeiraDireita.rotation.y = -0.2 + batida;
  partes.nadadeiraEsquerda.rotation.y = 0.2 - batida;
  partes.boca.rotation.x = 0.7 * bicada + 0.1 * aviso;
  // Papo: respira devagar; incha bastante no aviso
  const respiracao = 1 + Math.sin(fasePasso * 0.7 + agora * 4) * 0.06;
  partes.papo.scale.setScalar(TAMANHO_DO_PAPO * respiracao * (1 + 0.9 * aviso));
}
