// Sapos (GDD 12, versão 0.20.65, decisão do dono): eram dois mobs com o mesmo modelo e cores
// próprias. Desde a versão 1.0.4 o sapo de bolhas virou PEIXE (peixe.js); aqui ficou o saltador
// (a paleta do de bolhas continua, sem uso no jogo).
// - Sapo saltador: verde-musgo com manchas escuras e uma argola de latão na pata. Ataca com um
//   salto em cima do jogador (mobs.js, ataque 'salto').
// - Sapo de bolhas: azul-acinzentado, com um papo enorme e uma válvula de latão nas costas.
//   Fica longe e solta bolhas que flutuam até o jogador (mobs.js, ataque 'bolhas').
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), corpo achatado e corcunda,
// boca enorme com dentes-folha, olhos saltados, dedos em polígonos-folha, contorno grosso e
// toon de 2 tons. Olha para +z.
//
// Juntas: corpo (todo o tronco), boca (a mandíbula abre), papo (o saco da garganta incha),
// bracoDireito/bracoEsquerdo, coxaDireita/coxaEsquerda (com canela e pé).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const COR_DA_PUPILA = 0x14101a;
const COR_DO_LATAO = 0xc8963a;
const COR_DA_BOCA = 0x3a1420;
const COR_DOS_DENTES = 0xf0e8d0;

export const PALETAS_DOS_SAPOS = {
  sapoSaltador: {
    costas: 0x5a7a3a, barriga: 0xd8d08a, manchas: 0x2e4220, olho: 0xffc030, papo: 0xc8c070,
    escala: 1.25, temValvula: false, temArgola: true, tamanhoDoPapo: 1,
  },
  sapoDeBolhas: {
    costas: 0x4a6a7e, barriga: 0xc8d8d0, manchas: 0x2a3a4a, olho: 0xff7a3a, papo: 0x9ad0e0,
    escala: 1.15, temValvula: true, temArgola: false, tamanhoDoPapo: 1.5,
  },
};

const ALTURA_DO_CORPO = 0.2; // centro do tronco acima do chão
const COMPRIMENTO_DA_COXA = 0.2;
const COMPRIMENTO_DA_CANELA = 0.22;

function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Tronco achatado e largo, com corcunda nas costas e focinho chato. (Antes de deitar:
// y = frente/trás; o "z" do anel vira para baixo, então z negativo sobe.)
const criarTronco = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.26, pontos: anelRedondo(6, 0.1, 0.07).map(([x, z]) => [x, z - 0.01]) },
  { y: -0.13, pontos: anelRedondo(6, 0.21, 0.13).map(([x, z]) => [x, z - 0.03]) },
  { y: 0.03, pontos: anelRedondo(6, 0.24, 0.13).map(([x, z]) => [x, z - 0.01]) },
  { y: 0.16, pontos: anelRedondo(6, 0.21, 0.09).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.27, pontos: anelRedondo(6, 0.12, 0.05).map(([x, z]) => [x, z + 0.02]) },
]));

// Mandíbula: placa curva embaixo da frente (gira para baixo e abre a boca)
const criarMandibula = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.02, pontos: anelRedondo(6, 0.2, 0.035) },
  { y: 0.12, pontos: anelRedondo(6, 0.17, 0.03) },
  { y: 0.24, pontos: anelRedondo(6, 0.09, 0.02) },
]));

// Olho saltado: um calombo em cima da cabeça
const criarCalomboDoOlho = () => criarPecaPorAneis([
  { y: -0.02, pontos: anelRedondo(5, 0.06, 0.06) },
  { y: 0.04, pontos: anelRedondo(5, 0.055, 0.055) },
  { y: 0.075, pontos: anelRedondo(5, 0.03, 0.03) },
]);

// Papo (saco da garganta): bola facetada achatada, embaixo do queixo
const criarPapo = () => criarPecaPorAneis([
  { y: -0.07, pontos: anelRedondo(6, 0.05, 0.04) },
  { y: -0.03, pontos: anelRedondo(6, 0.11, 0.09) },
  { y: 0.02, pontos: anelRedondo(6, 0.1, 0.08) },
  { y: 0.05, pontos: anelRedondo(6, 0.05, 0.04) },
]);

// Braço curto (de pé, desce do ombro) e coxa/canela (deitadas ao longo de z)
const criarBraco = () => criarPecaPorAneis([
  { y: -0.14, pontos: anelRedondo(4, 0.025, 0.025) },
  { y: 0, pontos: anelRedondo(4, 0.04, 0.04) },
]);
const criarCoxa = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(5, 0.07, 0.06) },
  { y: COMPRIMENTO_DA_COXA * 0.6, pontos: anelRedondo(5, 0.065, 0.055) },
  { y: COMPRIMENTO_DA_COXA, pontos: anelRedondo(5, 0.035, 0.035) },
]));
const criarCanela = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_CANELA, pontos: anelRedondo(4, 0.025, 0.025) },
  { y: 0, pontos: anelRedondo(4, 0.035, 0.035) },
]));

// Válvula de latão nas costas do sapo de bolhas (de onde "sai o ar" das bolhas)
const criarValvula = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.045, 0.045) },
  { y: 0.06, pontos: anelRedondo(6, 0.035, 0.035) },
  { y: 0.08, pontos: anelRedondo(6, 0.06, 0.06) },
  { y: 0.1, pontos: anelRedondo(6, 0.06, 0.06) },
]);

// Argola de latão na coxa do saltador
const criarArgola = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.072, 0.064) },
  { y: 0.035, pontos: anelRedondo(6, 0.072, 0.064) },
], { fecharEmbaixo: false, fecharEmCima: false }));

// Pé de sapo: três dedos compridos em leque (polígonos-folha deitados no chão), com membrana
const PONTOS_DO_PE = [
  [[0, 0, 0], [-0.07, 0, 0.1], [-0.02, 0, 0.06]],
  [[0, 0, 0], [-0.015, 0, 0.12], [0.015, 0, 0.12]],
  [[0, 0, 0], [0.02, 0, 0.06], [0.07, 0, 0.1]],
];
const PONTOS_DA_MAO = [
  [[0, 0, 0], [-0.045, 0, 0.06], [-0.01, 0, 0.04]],
  [[0, 0, 0], [0.01, 0, 0.04], [0.045, 0, 0.06]],
];
// Manchas escuras nas costas (folhas coladas por cima do tronco)
const MANCHAS = [
  [[-0.09, 0.115, -0.02], [-0.03, 0.125, 0.0], [-0.06, 0.12, -0.07]],
  [[0.05, 0.12, -0.1], [0.11, 0.105, -0.08], [0.08, 0.115, -0.15]],
  [[0.0, 0.13, 0.06], [0.06, 0.12, 0.1], [0.02, 0.115, 0.12]],
];
// Barriga clara embaixo
const PONTOS_DA_BARRIGA = [[-0.15, -0.115, 0.12], [0.15, -0.115, 0.12], [0.17, -0.125, -0.06], [0, -0.13, -0.16], [-0.17, -0.125, -0.06]];
// Dentes-folha na borda da mandíbula (boca de monstro)
function criarPontosDosDentes() {
  const dentes = [];
  for (let i = 0; i < 6; i++) {
    const angulo = -1.1 + (i / 5) * 2.2;
    const x = Math.sin(angulo) * 0.15;
    const z = 0.06 + Math.cos(angulo) * 0.15;
    dentes.push([[x - 0.018, 0.005, z], [x + 0.018, 0.005, z], [x, 0.05, z]]);
  }
  return dentes;
}
const PONTOS_DOS_DENTES = criarPontosDosDentes();
// Céu da boca escuro (aparece quando a mandíbula abre)
const PONTOS_DO_CEU_DA_BOCA = [[-0.17, -0.06, 0.02], [0.17, -0.06, 0.02], [0.09, -0.06, 0.24], [-0.09, -0.06, 0.24]];
const criarPontosDoOlho = (raio, lado) => anelRedondo(6, raio, raio, false).map(([y, z]) => [lado * 0.05, y + 0.035, z + 0.01]);

// idDoSapo: 'sapoSaltador' ou 'sapoDeBolhas'. opcoes: { usarCurvatura }
export function criarModeloDoSapo(idDoSapo, opcoes = {}) {
  const paleta = PALETAS_DOS_SAPOS[idDoSapo] || PALETAS_DOS_SAPOS.sapoSaltador;
  const prefixo = idDoSapo + '-';
  const modelo = new THREE.Group();
  const pele = obterMaterial(paleta.costas, opcoes);
  const barriga = obterMaterial(paleta.barriga, opcoes);
  const latao = obterMaterial(COR_DO_LATAO, opcoes);

  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, prefixo + 'tronco', criarTronco, pele, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(corpo, prefixo + 'barriga', PONTOS_DA_BARRIGA, barriga, opcoes, 1.0);
  const corDasManchas = obterMaterial(paleta.manchas, opcoes);
  MANCHAS.forEach((pontos, i) => adicionarFolhaComContorno(corpo, prefixo + 'mancha-' + i, pontos, corDasManchas, opcoes, 1.0));
  adicionarFolhaComContorno(corpo, prefixo + 'ceuDaBoca', PONTOS_DO_CEU_DA_BOCA, obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.0);
  if (paleta.temValvula) {
    const valvula = criarJunta(0, 0.11, -0.1);
    adicionarPecaComContorno(valvula, prefixo + 'valvula', criarValvula, latao, opcoes, CONTORNO_DOS_DETALHES);
    corpo.add(valvula);
  }

  // Olhos saltados em cima da cabeça
  for (const lado of [-1, 1]) {
    const olho = criarJunta(lado * 0.11, 0.08, 0.13);
    adicionarPecaComContorno(olho, prefixo + 'calombo', criarCalomboDoOlho, pele, opcoes, CONTORNO_DO_CORPO);
    adicionarFolhaComContorno(olho, prefixo + 'olho-' + lado, criarPontosDoOlho(0.035, lado), obterMaterial(paleta.olho, opcoes), opcoes, 1.25, [-lado * 0.004, 0, 0]);
    // Pupila de fenda deitada (olhar de sapo)
    adicionarFolhaComContorno(olho, prefixo + 'pupila-' + lado,
      [[lado * 0.0535, 0.03, -0.012], [lado * 0.0535, 0.03, 0.032], [lado * 0.0535, 0.042, 0.01]],
      obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
    corpo.add(olho);
  }

  // Boca: a mandíbula gira para baixo na frente
  const boca = criarJunta(0, -0.06, 0.02);
  adicionarPecaComContorno(boca, prefixo + 'mandibula', criarMandibula, pele, opcoes, CONTORNO_DO_CORPO);
  PONTOS_DOS_DENTES.forEach((pontos, i) => adicionarFolhaComContorno(boca, prefixo + 'dente-' + i, pontos, obterMaterial(COR_DOS_DENTES, opcoes), opcoes, 1.2));
  corpo.add(boca);

  // Papo embaixo do queixo (o de bolhas é bem maior)
  const papo = criarJunta(0, -0.1, 0.13);
  papo.scale.setScalar(paleta.tamanhoDoPapo);
  adicionarPecaComContorno(papo, prefixo + 'papo', criarPapo, obterMaterial(paleta.papo, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  corpo.add(papo);

  // Braços curtos na frente
  const bracos = [];
  for (const lado of [-1, 1]) {
    const braco = criarJunta(lado * 0.15, -0.02, 0.12);
    adicionarPecaComContorno(braco, prefixo + 'braco', criarBraco, pele, opcoes, CONTORNO_DO_CORPO);
    const mao = criarJunta(0, -0.15, 0);
    PONTOS_DA_MAO.forEach((pontos, i) => adicionarFolhaComContorno(mao, prefixo + 'mao-' + i, pontos, barriga, opcoes, 1.3, [0, -0.004, 0]));
    braco.add(mao);
    corpo.add(braco);
    bracos.push(braco);
  }

  // Pernas de trás dobradas: coxa para a frente, canela para trás, pé no chão
  const coxas = [];
  const canelas = [];
  for (const lado of [-1, 1]) {
    const coxa = criarJunta(lado * 0.17, ALTURA_DO_CORPO - 0.06, -0.12);
    adicionarPecaComContorno(coxa, prefixo + 'coxa', criarCoxa, pele, opcoes, CONTORNO_DO_CORPO);
    if (paleta.temArgola && lado === 1) adicionarPecaComContorno(coxa, prefixo + 'argola', criarArgola, latao, opcoes, CONTORNO_DOS_DETALHES, 0, 0, 0.08);
    const canela = criarJunta(0, 0, COMPRIMENTO_DA_COXA);
    adicionarPecaComContorno(canela, prefixo + 'canela', criarCanela, pele, opcoes, CONTORNO_DO_CORPO);
    const pe = criarJunta(0, 0, -COMPRIMENTO_DA_CANELA);
    PONTOS_DO_PE.forEach((pontos, i) => adicionarFolhaComContorno(pe, prefixo + 'pe-' + i, pontos, barriga, opcoes, 1.3, [0, -0.004, 0]));
    canela.add(pe);
    coxa.add(canela);
    modelo.add(coxa);
    coxas.push(coxa);
    canelas.push(canela);
  }

  // Ele olha para +z: o índice 0 (x negativo) é o lado DIREITO dele
  const partes = {
    corpo, boca, papo,
    bracoDireito: bracos[0], bracoEsquerdo: bracos[1],
    coxaDireita: coxas[0], coxaEsquerda: coxas[1],
    canelaDireita: canelas[0], canelaEsquerda: canelas[1],
    tamanhoDoPapo: paleta.tamanhoDoPapo,
  };
  juntarPecasParadas(modelo, [corpo, boca, papo, ...bracos, ...coxas, ...canelas]);
  modelo.scale.setScalar(paleta.escala);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose do sapo a cada quadro (valores do mob, mobs.js):
// - fasePasso / corrida: anda aos pulinhos (o corpo sobe e desce, as pernas esticam um pouco);
// - aviso: agacha e levanta o focinho (salto) ou incha o papo (bolhas);
// - bicada: a boca abre (cuspindo bolha ou mordendo no pouso);
// - pernasEsticadas: 0 a 1, as pernas de trás esticadas para trás (no ar, saltando).
export function posarSapo(partes, { fasePasso = 0, corrida = 0, aviso = 0, bicada = 0, pernasEsticadas = 0, regras }) {
  const pulinho = Math.max(0, Math.sin(fasePasso)) * (0.3 + corrida);
  const esticado = Math.max(pernasEsticadas, pulinho * 0.5);
  const ehDeBolhas = regras?.ataque === 'bolhas';
  const agachado = ehDeBolhas ? 0 : aviso;

  partes.corpo.position.y = ALTURA_DO_CORPO + pulinho * 0.06 - 0.06 * agachado;
  partes.corpo.rotation.x = -0.25 * agachado - 0.2 * pernasEsticadas - 0.1 * pulinho + (ehDeBolhas ? -0.15 * aviso : 0);
  for (const coxa of [partes.coxaDireita, partes.coxaEsquerda]) {
    coxa.rotation.x = 0.35 - 0.2 * agachado + 2.4 * esticado;
    coxa.position.y = ALTURA_DO_CORPO - 0.06 - 0.05 * agachado;
  }
  partes.coxaDireita.rotation.y = -0.55 * (1 - esticado);
  partes.coxaEsquerda.rotation.y = 0.55 * (1 - esticado);
  partes.canelaDireita.rotation.x = -0.1 + 0.15 * agachado + Math.PI * 0.9 * esticado;
  partes.canelaEsquerda.rotation.x = -0.1 + 0.15 * agachado + Math.PI * 0.9 * esticado;
  partes.bracoDireito.rotation.x = 0.3 * pernasEsticadas - 0.2 * pulinho;
  partes.bracoEsquerdo.rotation.x = 0.3 * pernasEsticadas - 0.2 * pulinho;
  partes.boca.rotation.x = 0.7 * bicada;
  // Papo: respira devagar; no sapo de bolhas, incha bastante no aviso
  const respiracao = 1 + Math.sin(fasePasso * 0.7 + performance.now() * 0.004) * 0.06;
  const inchaco = ehDeBolhas ? 1 + 0.9 * aviso : 1 + 0.15 * aviso;
  partes.papo.scale.setScalar(partes.tamanhoDoPapo * respiracao * inchaco);
}
