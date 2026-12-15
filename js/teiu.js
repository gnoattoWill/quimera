// Teiú (GDD 12, versão 0.20.49): segundo mob da Caatinga, o lagarto grande preto e branco que
// morde e dá rabada (chicotada com a cauda, girando o corpo inteiro).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), faixas brancas, garras e
// língua bifurcada em polígonos-folha, contorno grosso, toon de 2 tons e coleira de latão.
// Olha para +z. Cerca de 1,5 m de comprimento (com a cauda) e 0,35 m de altura.
//
// Juntas: corpo, cabeca, mandibula, lingua, cauda1 → cauda2 → cauda3 (a cauda dobra em
// três pedaços) e as quatro patas (pataDianteiraDireita, pataTraseiraEsquerda...).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const COR_DO_COURO = 0x2a282e; // preto azulado
const COR_DAS_FAIXAS = 0xe4e0d0; // faixas e pintas brancas
const COR_DA_BARRIGA = 0xd8d0b8;
const COR_DA_BOCA = 0xb83a3a;
const COR_DO_OLHO = 0xffc030;
const COR_DA_PUPILA = 0x14101a;
const COR_DO_LATAO = 0xc8963a;

const ALTURA_DO_CORPO = 0.15;
const ESCALA_DO_TEIU = 1.3;

function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Tronco comprido e baixo, mais largo que alto
const criarCorpo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.26, pontos: anelRedondo(6, 0.075, 0.06) },
  { y: -0.12, pontos: anelRedondo(6, 0.12, 0.085) },
  { y: 0.06, pontos: anelRedondo(6, 0.13, 0.09) },
  { y: 0.22, pontos: anelRedondo(6, 0.09, 0.07) },
  { y: 0.3, pontos: anelRedondo(6, 0.06, 0.05) },
]));
// Faixas brancas atravessando as costas (folhas por cima do couro)
const FAIXAS_DAS_COSTAS = [-0.18, -0.06, 0.06, 0.17].map((z, i) => {
  const largura = 0.11 - Math.abs(z) * 0.12;
  const altura = 0.088 - Math.abs(z) * 0.03;
  return [[-largura, altura - 0.02, z + 0.025], [0, altura + 0.004, z + 0.035 + (i % 2) * 0.01], [largura, altura - 0.02, z + 0.025], [0, altura + 0.004, z - 0.01]];
});

// Cabeça em cunha, com a mandíbula separada (abre a boca no aviso)
const criarCabeca = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.04, pontos: anelRedondo(6, 0.06, 0.045).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.06, pontos: anelRedondo(6, 0.055, 0.035).map(([x, z]) => [x, z + 0.008]) },
  { y: 0.15, pontos: anelRedondo(6, 0.03, 0.02).map(([x, z]) => [x, z + 0.004]) },
]));
const criarMandibula = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.02, pontos: anelRedondo(5, 0.05, 0.018) },
  { y: 0.13, pontos: anelRedondo(5, 0.025, 0.012) },
]));
const PONTOS_DA_BOCA = [[-0.04, 0.012, 0.0], [0.04, 0.012, 0.0], [0.02, 0.012, 0.12], [-0.02, 0.012, 0.12]];
const PONTOS_DA_LINGUA = [[-0.008, 0, 0], [0.008, 0, 0], [0.006, 0, 0.1], [0.02, 0, 0.14], [0, 0, 0.11], [-0.02, 0, 0.14], [-0.006, 0, 0.1]];
const criarColeira = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.05, pontos: anelRedondo(6, 0.07, 0.056) },
  { y: -0.02, pontos: anelRedondo(6, 0.068, 0.054) },
]));
const criarPontosDoOlho = (raio, lado) => anelRedondo(6, raio, raio, false).map(([y, z]) => [lado * 0.052, y + 0.02, z + 0.045]);

// Pedaço da cauda: cone deitado que afina até a ponta (cada um começa onde o anterior acaba)
const criarPedacoDaCauda = (raioDoComeco, raioDoFim, comprimento) => () => deitarParaAFrente(criarPecaPorAneis([
  { y: -comprimento, pontos: raioDoFim > 0 ? anelRedondo(5, raioDoFim, raioDoFim * 0.8) : [[0, 0]] },
  { y: 0, pontos: anelRedondo(5, raioDoComeco, raioDoComeco * 0.8) },
]));
const PEDACOS_DA_CAUDA = [[0.07, 0.05, 0.24], [0.05, 0.03, 0.24], [0.03, 0, 0.26]];
const criarFaixaDaCauda = (raio, z) => [[-raio, raio * 0.8, z + 0.02], [raio, raio * 0.8, z + 0.02], [raio, raio * 0.8, z - 0.02], [-raio, raio * 0.8, z - 0.02]];

// Pata: braço curto e grosso para fora, com quatro garras-folha
const criarPata = () => criarPecaPorAneis([
  { y: -0.12, pontos: anelRedondo(4, 0.025, 0.025) },
  { y: -0.05, pontos: anelRedondo(4, 0.035, 0.035) },
  { y: 0.02, pontos: anelRedondo(4, 0.04, 0.04) },
]);
const PONTOS_DAS_GARRAS = [-0.6, -0.2, 0.2, 0.6].map((angulo) => [
  [-0.01, 0, 0], [0.01, 0, 0], [Math.sin(angulo) * 0.07, -0.005, Math.cos(angulo) * 0.07],
]);

export function criarModeloDoTeiu(opcoes = {}) {
  const modelo = new THREE.Group();
  const couro = obterMaterial(COR_DO_COURO, opcoes);
  const branco = obterMaterial(COR_DAS_FAIXAS, opcoes);

  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'teiu-corpo', criarCorpo, couro, opcoes, CONTORNO_DO_CORPO);
  FAIXAS_DAS_COSTAS.forEach((pontos, i) => adicionarFolhaComContorno(corpo, 'teiu-faixa-' + i, pontos, branco, opcoes, 1.0));
  adicionarFolhaComContorno(corpo, 'teiu-barriga', [[-0.08, -0.088, 0.2], [0.08, -0.088, 0.2], [0.1, -0.088, -0.12], [-0.1, -0.088, -0.12]], obterMaterial(COR_DA_BARRIGA, opcoes), opcoes, 1.0, [0, 0.004, 0]);

  // Cabeça na frente, com a coleira de latão no pescoço
  const cabeca = criarJunta(0, 0.01, 0.3);
  corpo.add(cabeca);
  adicionarPecaComContorno(cabeca, 'teiu-cabeca', criarCabeca, couro, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(cabeca, 'teiu-coleira', criarColeira, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(cabeca, 'teiu-olho-' + lado, criarPontosDoOlho(0.018, lado), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.3, [-lado * 0.004, 0, 0]);
    adicionarFolhaComContorno(cabeca, 'teiu-pupila-' + lado, criarPontosDoOlho(0.008, lado * 1.05), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
  }
  const mandibula = criarJunta(0, -0.02, 0.0);
  adicionarPecaComContorno(mandibula, 'teiu-mandibula', criarMandibula, couro, opcoes, CONTORNO_DOS_DETALHES);
  adicionarFolhaComContorno(mandibula, 'teiu-boca', PONTOS_DA_BOCA, obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.0, [0, -0.004, 0]);
  cabeca.add(mandibula);
  const lingua = criarJunta(0, 0.014, 0.08);
  adicionarFolhaComContorno(lingua, 'teiu-lingua', PONTOS_DA_LINGUA, obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.2, [0, -0.004, 0]);
  mandibula.add(lingua);

  // Cauda em três pedaços (cada um preso na ponta do anterior), com faixas brancas
  const caudas = [];
  let paiDaCauda = corpo;
  let zDoComeco = -0.25;
  PEDACOS_DA_CAUDA.forEach(([raioDoComeco, raioDoFim, comprimento], i) => {
    const pedaco = criarJunta(0, 0, zDoComeco);
    adicionarPecaComContorno(pedaco, 'teiu-cauda-' + i, criarPedacoDaCauda(raioDoComeco, raioDoFim, comprimento), couro, opcoes, CONTORNO_DO_CORPO);
    if (raioDoFim > 0) adicionarFolhaComContorno(pedaco, 'teiu-faixa-da-cauda-' + i, criarFaixaDaCauda((raioDoComeco + raioDoFim) / 2 + 0.004, -comprimento * 0.55), branco, opcoes, 1.0);
    paiDaCauda.add(pedaco);
    caudas.push(pedaco);
    paiDaCauda = pedaco;
    zDoComeco = -comprimento;
  });

  // Patas abertas para os lados (lagarto), com as garras no chão
  const patas = [];
  for (const z of [0.17, -0.17]) {
    for (const lado of [-1, 1]) {
      const pata = criarJunta(lado * 0.11, -0.05, z);
      pata.rotation.z = lado * 0.9; // abertas para fora
      adicionarPecaComContorno(pata, 'teiu-pata', criarPata, couro, opcoes, CONTORNO_DOS_DETALHES);
      const pe = criarJunta(0, -0.12, 0);
      pe.rotation.z = -lado * 0.9; // o pé fica deitado no chão
      PONTOS_DAS_GARRAS.forEach((pontos, i) => adicionarFolhaComContorno(pe, 'teiu-garra-' + i, pontos, couro, opcoes, 1.35, [0, -0.004, 0]));
      pata.add(pe);
      corpo.add(pata);
      patas.push(pata);
    }
  }

  // Ele olha para +z: x negativo é o lado DIREITO dele
  const partes = {
    corpo, cabeca, mandibula, lingua,
    cauda1: caudas[0], cauda2: caudas[1], cauda3: caudas[2],
    pataDianteiraDireita: patas[0], pataDianteiraEsquerda: patas[1],
    pataTraseiraDireita: patas[2], pataTraseiraEsquerda: patas[3],
  };
  juntarPecasParadas(modelo, Object.values(partes));
  modelo.scale.setScalar(ESCALA_DO_TEIU);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose do teiú a cada quadro:
// - fasePasso/corrida: patas em diagonal (dianteira de um lado com a traseira do outro) e o corpo
//   ondulando em S, com a cauda balançando do lado contrário;
// - aviso: 0 a 1, levanta a cabeça, abre a boca e põe a língua para fora;
// - bicada: 0 a 1, a mordida (cabeça para a frente, boca fechando);
// - preparoDoChute: 0 a 1, o preparo da rabada (encolhe e enrola a cauda de lado);
// - rabada: 0 a 1, a cauda esticada e arrastada pelo giro do corpo.
export function posarTeiu(partes, { fasePasso = 0, corrida = 0, aviso = 0, bicada = 0, preparoDoChute = 0, rabada = 0 }) {
  const passo = Math.sin(fasePasso);
  const abertura = 0.35 + 0.35 * corrida;
  partes.pataDianteiraDireita.rotation.y = passo * abertura;
  partes.pataTraseiraEsquerda.rotation.y = passo * abertura;
  partes.pataDianteiraEsquerda.rotation.y = -passo * abertura;
  partes.pataTraseiraDireita.rotation.y = -passo * abertura;

  // Corpo ondula em S; no preparo da rabada, torce para o lado
  const onda = passo * (0.12 + 0.1 * corrida);
  partes.corpo.rotation.y = onda * 0.5 - 0.35 * preparoDoChute;
  partes.corpo.position.y = ALTURA_DO_CORPO + 0.04 * aviso - 0.03 * preparoDoChute;
  partes.corpo.rotation.x = -0.12 * aviso + 0.1 * bicada;
  partes.cabeca.rotation.y = -onda * 0.6;
  partes.cabeca.rotation.x = -0.35 * aviso + 0.25 * bicada;
  partes.cabeca.position.z = 0.3 + 0.06 * bicada;
  partes.mandibula.rotation.x = 0.55 * aviso + 0.15 * bicada * (1 - bicada) * 4;
  partes.lingua.scale.z = 0.2 + 1.2 * aviso;
  partes.lingua.rotation.x = 0.2 * Math.sin(fasePasso * 3) * aviso;

  // Cauda: balança contra o corpo; enrolada no preparo da rabada; esticada e arrastada na rabada
  const balancoDaCauda = -onda * 1.1;
  const enrolada = 0.55 * preparoDoChute;
  const arrastada = -0.25 * rabada;
  partes.cauda1.rotation.y = balancoDaCauda * 0.6 + enrolada + arrastada;
  partes.cauda2.rotation.y = balancoDaCauda * 0.9 + enrolada + arrastada * 1.4;
  partes.cauda3.rotation.y = balancoDaCauda * 1.2 + enrolada + arrastada * 1.8;
  partes.cauda1.rotation.x = -0.15 * aviso;
}
