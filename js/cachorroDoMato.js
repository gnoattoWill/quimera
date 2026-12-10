// Cachorro-do-mato (GDD 12, Caatinga ★2): mob pequeno de quatro patas, a versão sombria e
// steampunk da raposinha do sertão. Anda em bando, corre mais que a seriema e morde num bote.
// Modelo segundo o MODELAGEM.md: anéis facetados à mão, orelhas e olhos em polígonos-folha,
// contorno grosso, toon de 2 tons e uma coleira de latão com rebites (o toque steampunk).
// Olha para +z. Cerca de 0,6 m de altura no ombro (maior que o bicho real, para aparecer).
//
// Juntas (para animar girando as peças, sem esqueleto): corpo, cabeca, mandibula, orelhas,
// cauda, as 4 pernas (ombro/quadril) e as 4 canelas (joelho).
// A pose usa os mesmos números da seriema (mobs.js): fasePasso, corrida, aviso e bicada
// (aqui a "bicada" é a mordida).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const COR_DO_PELO = 0x8a6448; // pardo puxado para o ruivo
const COR_DA_BARRIGA = 0xc8ac88;
const COR_DAS_PATAS = 0x3a2c24; // patas e focinho escuros, como no bicho real
export const COR_DO_OLHO = 0xffc23a;
const COR_DA_PUPILA = 0x14101a;
const COR_DO_LATAO = 0xc8963a;
const COR_DA_BOCA = 0x8a2a2a;

const ALTURA_DO_OMBRO = 0.44;
const COMPRIMENTO_DA_COXA = 0.21;
const COMPRIMENTO_DA_CANELA = 0.21;
const FRENTE_DAS_PERNAS = 0.2; // ombro, para a frente do centro
const TRAS_DAS_PERNAS = -0.22; // quadril
const ESCALA_DO_CACHORRO = 1.3;

// Gira uma geometria feita "de pé" (anéis em y) para ficar deitada ao longo de +z.
// Depois de deitar: o "z" do anel vira para baixo.
function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Corpo comprido: peito fundo na frente, cintura fina e anca um pouco mais alta
const criarCorpo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.34, pontos: anelRedondo(6, 0.06, 0.06).map(([x, z]) => [x, z - 0.02]) },
  { y: -0.24, pontos: anelRedondo(6, 0.12, 0.12).map(([x, z]) => [x, z - 0.01]) },
  { y: -0.04, pontos: anelRedondo(6, 0.11, 0.11) },
  { y: 0.16, pontos: anelRedondo(6, 0.13, 0.15).map(([x, z]) => [x, z + 0.03]) },
  { y: 0.3, pontos: anelRedondo(6, 0.09, 0.1).map(([x, z]) => [x, z]) },
]));

// Barriga clara (placa embaixo do peito)
const PONTOS_DA_BARRIGA = [[-0.09, -0.15, 0.24], [0.09, -0.15, 0.24], [0.07, -0.17, 0.04], [0, -0.14, -0.12], [-0.07, -0.17, 0.04]];

// Coleira de latão: um anel em pé em volta do pescoço
const criarColeira = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.025, pontos: anelRedondo(7, 0.1, 0.105) },
  { y: 0.025, pontos: anelRedondo(7, 0.1, 0.105) },
]));
const criarRebite = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(4, 0.018, 0.018) },
  { y: 0.02, pontos: [[0, 0]] },
]);

// Cabeça: crânio largo e focinho fino e comprido (cara de raposa)
const criarCabeca = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.07, pontos: anelRedondo(6, 0.06, 0.06) },
  { y: -0.01, pontos: anelRedondo(6, 0.085, 0.08) },
  { y: 0.06, pontos: anelRedondo(6, 0.065, 0.06).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.13, pontos: anelRedondo(6, 0.035, 0.03).map(([x, z]) => [x, z + 0.03]) },
  { y: 0.18, pontos: anelRedondo(6, 0.025, 0.022).map(([x, z]) => [x, z + 0.03]) },
]));
// Nariz preto na ponta do focinho
const criarNariz = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0.17, pontos: anelRedondo(4, 0.024, 0.02).map(([x, z]) => [x, z + 0.025]) },
  { y: 0.2, pontos: [[0, 0.025]] },
]));
// Mandíbula: cunha fina embaixo do focinho (abre na mordida), com a boca vermelha por dentro
const criarMandibula = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(4, 0.04, 0.02) },
  { y: 0.1, pontos: anelRedondo(4, 0.022, 0.014) },
  { y: 0.14, pontos: [[0, 0]] },
]));
const PONTOS_DA_BOCA = [[-0.02, 0.012, 0.0], [0.02, 0.012, 0.0], [0, 0.012, 0.12]];
// Dentes: duas presas brancas na frente da mandíbula
const PONTOS_DA_PRESA = (lado) => [[lado * 0.012, 0.01, 0.1], [lado * 0.022, 0.01, 0.1], [lado * 0.016, 0.045, 0.105]];

// Orelhas grandes e pontudas, em pé
const PONTOS_DA_ORELHA = (lado) => [[lado * 0.03, 0.05, -0.03], [lado * 0.08, 0.04, 0.01], [lado * 0.07, 0.15, -0.03]];

// Olho amarelo de bicho do mato, colado na lateral da cabeça, virado um pouco para a frente
const criarPontosDoOlho = (raio, lado) => anelRedondo(6, raio, raio, false).map(([y, z]) => [lado * 0.072, y + 0.025, z + 0.04]);

// Cauda peluda: grossa no meio e com a ponta escura (feita de pé e depois deitada para trás)
const criarCauda = () => {
  const geometria = criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(5, 0.035, 0.035) },
    { y: 0.12, pontos: anelRedondo(5, 0.065, 0.065) },
    { y: 0.26, pontos: anelRedondo(5, 0.05, 0.05) },
    { y: 0.34, pontos: [[0, 0]] },
  ]);
  geometria.rotateX(-Math.PI / 2); // aponta para trás (-z)
  return geometria;
};

// Perna: coxa de pelo e canela escura e fina, com uma pata no fim
const criarCoxa = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_COXA, pontos: anelRedondo(5, 0.035, 0.035) },
  { y: -0.06, pontos: anelRedondo(5, 0.055, 0.06) },
  { y: 0.04, pontos: anelRedondo(5, 0.05, 0.055) },
]);
const criarCanela = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_CANELA, pontos: anelRedondo(5, 0.026, 0.026) },
  { y: 0, pontos: anelRedondo(5, 0.034, 0.034) },
]);
const criarPata = () => criarPecaPorAneis([
  { y: -0.01, pontos: anelRedondo(5, 0.035, 0.045).map(([x, z]) => [x, z + 0.02]) },
  { y: 0.03, pontos: anelRedondo(5, 0.028, 0.03).map(([x, z]) => [x, z + 0.005]) },
]);

// opcoes: { usarCurvatura } (no mapa a curvatura do mundo vale também para o mob)
export function criarModeloDoCachorroDoMato(opcoes = {}) {
  const modelo = new THREE.Group();
  const pelo = obterMaterial(COR_DO_PELO, opcoes);
  const escuro = obterMaterial(COR_DAS_PATAS, opcoes);
  const latao = obterMaterial(COR_DO_LATAO, opcoes);

  // Corpo: preso no meio, entre o ombro e o quadril
  const corpo = criarJunta(0, ALTURA_DO_OMBRO + 0.02, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'cachorro-corpo', criarCorpo, pelo, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(corpo, 'cachorro-barriga', PONTOS_DA_BARRIGA, obterMaterial(COR_DA_BARRIGA, opcoes), opcoes, 1.0);
  adicionarPecaComContorno(corpo, 'cachorro-coleira', criarColeira, latao, opcoes, CONTORNO_DOS_DETALHES, 0, 0.04, 0.3);
  for (const lado of [-1, 0, 1]) {
    const rebite = criarJunta(lado * 0.07, 0.04 + 0.075 - Math.abs(lado) * 0.03, 0.3);
    rebite.rotation.z = -lado * 0.8;
    adicionarPecaComContorno(rebite, 'cachorro-rebite', criarRebite, latao, opcoes, CONTORNO_DOS_DETALHES);
    corpo.add(rebite);
  }

  const cauda = criarJunta(0, 0.03, -0.33);
  cauda.rotation.x = -0.5; // pendurada para baixo
  adicionarPecaComContorno(cauda, 'cachorro-cauda', criarCauda, pelo, opcoes, CONTORNO_DO_CORPO);
  corpo.add(cauda);

  // Cabeça: na frente do peito, um pouco acima
  const cabeca = criarJunta(0, 0.1, 0.36);
  corpo.add(cabeca);
  adicionarPecaComContorno(cabeca, 'cachorro-cabeca', criarCabeca, pelo, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(cabeca, 'cachorro-nariz', criarNariz, escuro, opcoes, CONTORNO_DOS_DETALHES);
  for (const lado of [-1, 1]) {
    const olho = new THREE.Group();
    adicionarFolhaComContorno(olho, 'cachorro-olho-' + lado, criarPontosDoOlho(0.022, lado), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.35, [-lado * 0.004, 0, 0]);
    adicionarFolhaComContorno(olho, 'cachorro-pupila-' + lado, criarPontosDoOlho(0.01, lado * 1.04), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
    cabeca.add(olho);
  }
  const orelhas = criarJunta(0, 0, 0);
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(orelhas, 'cachorro-orelha-' + lado, PONTOS_DA_ORELHA(lado), pelo, opcoes, 1.25, [0, 0, -0.004]);
  }
  cabeca.add(orelhas);
  const mandibula = criarJunta(0, -0.04, 0.03);
  adicionarPecaComContorno(mandibula, 'cachorro-mandibula', criarMandibula, pelo, opcoes, CONTORNO_DOS_DETALHES);
  adicionarFolhaComContorno(mandibula, 'cachorro-boca', PONTOS_DA_BOCA, obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.0);
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(mandibula, 'cachorro-presa-' + lado, PONTOS_DA_PRESA(lado), obterMaterial(0xf4ecd8, opcoes), opcoes, 1.2);
  }
  cabeca.add(mandibula);

  // 4 pernas: ombros na frente, quadris atrás
  const pernas = {};
  const canelas = {};
  for (const [nome, lado, frente] of [
    ['DianteiraDireita', -1, FRENTE_DAS_PERNAS], ['DianteiraEsquerda', 1, FRENTE_DAS_PERNAS],
    ['TraseiraDireita', -1, TRAS_DAS_PERNAS], ['TraseiraEsquerda', 1, TRAS_DAS_PERNAS],
  ]) {
    const perna = criarJunta(lado * 0.075, ALTURA_DO_OMBRO, frente);
    adicionarPecaComContorno(perna, 'cachorro-coxa', criarCoxa, pelo, opcoes, CONTORNO_DO_CORPO);
    const canela = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    adicionarPecaComContorno(canela, 'cachorro-canela', criarCanela, escuro, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(canela, 'cachorro-pata', criarPata, escuro, opcoes, CONTORNO_DOS_DETALHES, 0, -COMPRIMENTO_DA_CANELA, 0);
    perna.add(canela);
    modelo.add(perna);
    pernas[nome] = perna;
    canelas[nome] = canela;
  }

  // Ele olha para +z: x negativo é o lado DIREITO dele
  const partes = {
    corpo, cabeca, mandibula, orelhas, cauda,
    pernaDianteiraDireita: pernas.DianteiraDireita, pernaDianteiraEsquerda: pernas.DianteiraEsquerda,
    pernaTraseiraDireita: pernas.TraseiraDireita, pernaTraseiraEsquerda: pernas.TraseiraEsquerda,
    canelaDianteiraDireita: canelas.DianteiraDireita, canelaDianteiraEsquerda: canelas.DianteiraEsquerda,
    canelaTraseiraDireita: canelas.TraseiraDireita, canelaTraseiraEsquerda: canelas.TraseiraEsquerda,
  };
  // Menos pedidos de desenho: junta as peças paradas de cada junta
  juntarPecasParadas(modelo, Object.values(partes));
  modelo.scale.setScalar(ESCALA_DO_CACHORRO);
  // O tamanho fica num grupo de dentro: o de fora pode ser esticado pelos efeitos (tranco)
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose a cada quadro (tudo somado a partir da pose de pé):
// - fasePasso: avança com a distância andada (trote: pernas em diagonal juntas);
// - corrida: 0 parado, 1 correndo;
// - aviso: 0 a 1, abaixa a frente, encolhe as orelhas e mostra os dentes antes do bote;
// - bicada: 0 a 1, o bote (corpo esticado para a frente e boca aberta).
export function posarCachorroDoMato(partes, { fasePasso = 0, corrida = 0, aviso = 0, bicada = 0 }) {
  const balanco = Math.sin(fasePasso);
  const abertura = 0.3 + 0.5 * corrida;
  // Trote: dianteira direita com traseira esquerda, e o contrário
  const pernas = [
    [partes.pernaDianteiraDireita, partes.canelaDianteiraDireita, balanco],
    [partes.pernaTraseiraEsquerda, partes.canelaTraseiraEsquerda, balanco],
    [partes.pernaDianteiraEsquerda, partes.canelaDianteiraEsquerda, -balanco],
    [partes.pernaTraseiraDireita, partes.canelaTraseiraDireita, -balanco],
  ];
  for (const [perna, canela, lado] of pernas) {
    perna.rotation.x = -lado * abertura + 0.25 * bicada - 0.2 * aviso;
    // A pata sobe (dobra o joelho) quando a perna vai para a frente
    canela.rotation.x = Math.max(0, lado) * 0.9 * (0.3 + corrida) + 0.3 * aviso;
  }
  // Na hora do aviso as pernas da frente esticam para a frente e a traseira fica pronta para pular
  partes.pernaDianteiraDireita.rotation.x -= 0.35 * aviso;
  partes.pernaDianteiraEsquerda.rotation.x -= 0.35 * aviso;

  // Corpo sobe e desce no trote; abaixa a frente no aviso; estica no bote
  partes.corpo.position.y = ALTURA_DO_OMBRO + 0.02 + Math.abs(Math.cos(fasePasso)) * 0.025 * (0.5 + corrida) - 0.08 * aviso;
  partes.corpo.rotation.x = 0.06 * corrida + 0.22 * aviso - 0.15 * bicada;

  // Cabeça baixa e esticada no aviso; levantada no bote, com a boca aberta
  partes.cabeca.rotation.x = Math.cos(fasePasso * 2) * 0.05 * corrida + 0.1 * aviso - 0.3 * bicada;
  partes.mandibula.rotation.x = 0.25 * aviso + 0.7 * bicada;
  partes.orelhas.rotation.x = -0.7 * aviso; // orelhas para trás
  // Cauda balança andando; fica reta para trás no aviso
  partes.cauda.rotation.x = -0.5 + 0.15 * corrida + 0.4 * aviso;
  partes.cauda.rotation.y = Math.sin(fasePasso * 0.5) * 0.3 * (1 - aviso);
}
