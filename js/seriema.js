// Seriema (GDD 12): primeiro mob pequeno, ave do Cerrado na versão sombria e steampunk do jogo.
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), polígonos-folha no topete,
// na cauda e nos dedos, contorno grosso, toon de 2 tons e uma coleira de latão (toque steampunk).
// Olha para +z. Cerca de 1,25 m de altura: maior que a ave real (é a versão sombria),
// para não sumir atrás do jogador quando chega pela frente.
//
// Juntas (para animar girando as peças, sem esqueleto): corpo, pescoco, cabeca, topete,
// cauda, pernaDireita/pernaEsquerda (coxa) e canelaDireita/canelaEsquerda.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES, CONTORNO_DAS_MAOS_E_BOTAS,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

// Versão 1.0.8 (cores da ilha): penas mais claras e quentes
const COR_DAS_PENAS = 0xd2b07a; // pardo-areia
const COR_DA_BARRIGA = 0xfff0c8;
const COR_DA_CAUDA = 0x7a4a34;
const COR_DO_BICO_E_PERNAS = 0xff4a32; // vermelho forte, marca da seriema
export const COR_DO_OLHO = 0xffd23a;
const COR_DA_PUPILA = 0x14101a;
const COR_DO_LATAO = 0xc8963a;

const ALTURA_DO_QUADRIL = 0.5;
const COMPRIMENTO_DA_COXA = 0.22;
const COMPRIMENTO_DA_CANELA = 0.27;
const ESCALA_DA_SERIEMA = 1.3;

// Gira uma geometria feita "de pé" (anéis em y) para ficar deitada ao longo de +z
function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Corpo em forma de ovo deitado: costas retas, peito estufado, traseira afinando para a cauda.
// (Antes de deitar: y = frente/trás; o "z" do anel vira para baixo.)
const criarCorpo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.3, pontos: anelRedondo(6, 0.07, 0.06).map(([x, z]) => [x, z - 0.04]) },
  { y: -0.16, pontos: anelRedondo(6, 0.16, 0.14).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.02, pontos: anelRedondo(6, 0.19, 0.19).map(([x, z]) => [x, z + 0.04]) },
  { y: 0.17, pontos: anelRedondo(6, 0.15, 0.17).map(([x, z]) => [x, z + 0.03]) },
  { y: 0.26, pontos: anelRedondo(6, 0.07, 0.08).map(([x, z]) => [x, z - 0.03]) },
]));

// Barriga clara: uma placa na parte de baixo da frente do corpo
const PONTOS_DA_BARRIGA = [[-0.12, -0.12, 0.17], [0.12, -0.12, 0.17], [0.09, -0.2, 0.02], [0, -0.23, -0.06], [-0.09, -0.2, 0.02]];

// Pescoço fino e comprido, curvando para a frente
const criarPescoco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(5, 0.075, 0.07) },
  { y: 0.16, pontos: anelRedondo(5, 0.06, 0.055).map(([x, z]) => [x, z + 0.03]) },
  { y: 0.3, pontos: anelRedondo(5, 0.055, 0.055).map(([x, z]) => [x, z + 0.07]) },
], { fecharEmbaixo: false });

// Coleira de latão com rebites (o toque steampunk)
const criarColeira = () => criarPecaPorAneis([
  { y: 0.02, pontos: anelRedondo(6, 0.088, 0.083) },
  { y: 0.08, pontos: anelRedondo(6, 0.082, 0.078) },
]);

// Cabeça pequena e achatada nos lados
const criarCabeca = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.07, pontos: anelRedondo(5, 0.045, 0.05) },
  { y: 0.0, pontos: anelRedondo(5, 0.065, 0.07) },
  { y: 0.07, pontos: anelRedondo(5, 0.05, 0.05).map(([x, z]) => [x, z + 0.01]) },
]));

// Bico vermelho, grosso na base e com a ponta curvada para baixo
const criarBico = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0.06, pontos: anelRedondo(4, 0.035, 0.03).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.15, pontos: anelRedondo(4, 0.02, 0.018).map(([x, z]) => [x, z + 0.02]) },
  { y: 0.2, pontos: [[0, 0.05]] },
], { fecharEmCima: false }));

// Topete: o tufo de penas em pé na testa (marca da seriema). Três folhas em leque.
const PONTOS_DO_TOPETE = [
  [[0, 0, 0.05], [0, 0.17, 0.09], [0, 0.03, 0.0]],
  [[0, 0, 0.02], [0, 0.19, 0.0], [0, 0.03, -0.03]],
  [[0, 0, -0.01], [0, 0.15, -0.09], [0, 0.02, -0.05]],
];

// Olho grande e amarelo, com pupila pequena (folhas coladas na lateral da cabeça)
const criarPontosDoOlho = (raio, lado) => anelRedondo(6, raio, raio, false).map(([y, z]) => [lado * 0.062, y + 0.015, z + 0.02]);

// Cauda comprida: duas folhas cruzadas (deitada e em pé), para aparecer de qualquer ângulo
const PONTOS_DA_CAUDA_DEITADA = [[-0.05, 0, 0], [0.05, 0, 0], [0.07, -0.08, -0.32], [0, -0.1, -0.38], [-0.07, -0.08, -0.32]];
const PONTOS_DA_CAUDA_EM_PE = [[0, 0.04, 0], [0, -0.05, 0], [0, -0.16, -0.3], [0, -0.1, -0.4], [0, 0.0, -0.33]];

// Perna: coxa de penas, canela vermelha e fina
const criarCoxa = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_COXA, pontos: anelRedondo(4, 0.03, 0.03) },
  { y: -0.06, pontos: anelRedondo(4, 0.06, 0.065) },
  { y: 0.03, pontos: anelRedondo(4, 0.05, 0.05) },
]);
const criarCanela = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_CANELA, pontos: anelRedondo(4, 0.02, 0.02) },
  { y: 0, pontos: anelRedondo(4, 0.026, 0.026) },
]);
// Pé: três dedos-folha para a frente e um para trás, deitados no chão
const PONTOS_DOS_DEDOS = [
  [[-0.02, 0, 0], [0.02, 0, 0], [-0.07, 0, 0.11]],
  [[-0.015, 0, 0], [0.015, 0, 0], [0, 0, 0.13]],
  [[-0.02, 0, 0], [0.02, 0, 0], [0.07, 0, 0.11]],
  [[-0.012, 0, 0], [0.012, 0, 0], [0, 0, -0.07]],
];

// opcoes: { usarCurvatura } (no mapa a curvatura do mundo vale também para o mob)
export function criarModeloDaSeriema(opcoes = {}) {
  const modelo = new THREE.Group();
  const penas = obterMaterial(COR_DAS_PENAS, opcoes);
  const vermelho = obterMaterial(COR_DO_BICO_E_PERNAS, opcoes);

  // Corpo: preso no quadril, balança ao andar
  const corpo = criarJunta(0, ALTURA_DO_QUADRIL + 0.08, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'seriema-corpo', criarCorpo, penas, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(corpo, 'seriema-barriga', PONTOS_DA_BARRIGA, obterMaterial(COR_DA_BARRIGA, opcoes), opcoes, 1.0);

  const cauda = criarJunta(0, 0.04, -0.28);
  const corDaCauda = obterMaterial(COR_DA_CAUDA, opcoes);
  adicionarFolhaComContorno(cauda, 'seriema-cauda-deitada', PONTOS_DA_CAUDA_DEITADA, corDaCauda, opcoes, 1.15, [0, -0.008, 0]);
  adicionarFolhaComContorno(cauda, 'seriema-cauda-em-pe', PONTOS_DA_CAUDA_EM_PE, corDaCauda, opcoes, 1.15, [0.006, 0, 0]);
  corpo.add(cauda);

  // Pescoço sai da frente do corpo, um pouco inclinado para a frente
  const pescoco = criarJunta(0, 0.1, 0.2);
  pescoco.rotation.x = 0.25;
  adicionarPecaComContorno(pescoco, 'seriema-pescoco', criarPescoco, penas, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(pescoco, 'seriema-coleira', criarColeira, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  corpo.add(pescoco);

  const cabeca = criarJunta(0, 0.3, 0.07);
  pescoco.add(cabeca);
  adicionarPecaComContorno(cabeca, 'seriema-cabeca', criarCabeca, penas, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(cabeca, 'seriema-bico', criarBico, vermelho, opcoes, CONTORNO_DOS_DETALHES);
  for (const lado of [-1, 1]) {
    const olho = new THREE.Group();
    adicionarFolhaComContorno(olho, 'seriema-olho-' + lado, criarPontosDoOlho(0.03, lado), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.3, [-lado * 0.004, 0, 0]);
    adicionarFolhaComContorno(olho, 'seriema-pupila-' + lado, criarPontosDoOlho(0.012, lado * 1.04), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
    cabeca.add(olho);
  }
  adicionarCaraDeMau(cabeca, opcoes, { nome: 'seriema', papel: 'lado', raio: 0.03, centro: (lado) => [lado * 0.064, 0.015, 0.02] });
  const topete = criarJunta(0, 0.05, 0.03);
  for (let i = 0; i < PONTOS_DO_TOPETE.length; i++) {
    adicionarFolhaComContorno(topete, 'seriema-topete-' + i, PONTOS_DO_TOPETE[i], penas, opcoes, 1.2, [0.004, 0, 0]);
  }
  cabeca.add(topete);

  // Pernas compridas e vermelhas
  const pernas = [];
  const canelas = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.09, ALTURA_DO_QUADRIL, 0);
    adicionarPecaComContorno(perna, 'seriema-coxa', criarCoxa, penas, opcoes, CONTORNO_DO_CORPO);
    const canela = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    adicionarPecaComContorno(canela, 'seriema-canela', criarCanela, vermelho, opcoes, CONTORNO_DOS_DETALHES);
    const pe = criarJunta(0, -COMPRIMENTO_DA_CANELA, 0);
    for (let i = 0; i < PONTOS_DOS_DEDOS.length; i++) {
      adicionarFolhaComContorno(pe, 'seriema-dedo-' + i, PONTOS_DOS_DEDOS[i], vermelho, opcoes, 1.35, [0, -0.004, 0]);
    }
    canela.add(pe);
    perna.add(canela);
    modelo.add(perna);
    pernas.push(perna);
    canelas.push(canela);
  }

  // Ela olha para +z: o índice 0 (x negativo) é o lado DIREITO dela
  const partes = {
    corpo, pescoco, cabeca, topete, cauda,
    pernaDireita: pernas[0], pernaEsquerda: pernas[1],
    canelaDireita: canelas[0], canelaEsquerda: canelas[1],
  };
  // Menos pedidos de desenho: junta as peças paradas de cada junta
  juntarPecasParadas(modelo, Object.values(partes));
  // O tamanho fica num grupo de dentro: o de fora pode ser esticado pelos efeitos (tranco)
  modelo.scale.setScalar(ESCALA_DA_SERIEMA);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose da seriema a cada quadro (tudo somado a partir da pose de pé):
// - fasePasso: avança com a distância andada (as pernas balançam com ela);
// - corrida: 0 parada, 1 correndo;
// - aviso: 0 a 1, pescoço puxado para trás e topete eriçado antes da bicada;
// - bicada: 0 a 1, pescoço e corpo lançados para a frente.
// preparoDoChute / chute (versão 0.20.6): agacha com as patas dobradas e chuta com as duas
// para a frente, o corpo jogado para trás. coice (seriema gigante): as duas patas para trás.
// pendulo (versão 0.20.67): -1 a 1, o pescoço balançando para um lado e para o outro (o ataque
// em pêndulo: a cabeça varre a frente de um lado ao outro e volta).
export function posarSeriema(partes, { fasePasso = 0, corrida = 0, aviso = 0, bicada = 0, preparoDoChute = 0, chute = 0, coice = 0, pendulo = 0 }) {
  const balanco = Math.sin(fasePasso);
  const abertura = (0.25 + 0.45 * corrida) * (1 - Math.max(chute, coice));

  partes.pernaDireita.rotation.x = balanco * abertura + 0.5 * preparoDoChute - 1.3 * chute + 0.9 * coice;
  partes.pernaEsquerda.rotation.x = -balanco * abertura + 0.5 * preparoDoChute - 1.1 * chute + 0.9 * coice;
  // Joelho de ave: dobra para trás quando a perna sobe
  partes.canelaDireita.rotation.x = -0.2 - Math.max(0, -balanco) * 0.9 * (0.4 + corrida) * (1 - chute) - 1.0 * preparoDoChute + 0.15 * chute;
  partes.canelaEsquerda.rotation.x = -0.2 - Math.max(0, balanco) * 0.9 * (0.4 + corrida) * (1 - chute) - 1.0 * preparoDoChute + 0.15 * chute;

  // Corpo sobe e desce a cada passo e inclina para a frente correndo
  partes.corpo.position.y = ALTURA_DO_QUADRIL + 0.08 + Math.abs(Math.cos(fasePasso)) * 0.03 * (0.5 + corrida) - 0.06 * aviso
    - 0.12 * preparoDoChute;
  partes.corpo.rotation.x = 0.12 * corrida - 0.15 * aviso + 0.25 * bicada - 0.5 * chute + 0.15 * preparoDoChute + 0.45 * coice;

  // Cabeça de ave: vai e volta com o passo; no aviso puxa para trás, na bicada é lançada
  partes.pescoco.rotation.x = 0.25 + Math.cos(fasePasso * 2) * 0.1 * (0.3 + corrida) - 0.75 * aviso + 1.1 * bicada;
  // Pêndulo: gira o pescoço em volta do eixo de pé (ordem YXZ: primeiro inclina, depois varre
  // para o lado); o corpo torce um pouco para o lado contrário
  partes.pescoco.rotation.order = 'YXZ';
  partes.pescoco.rotation.y = 1.1 * pendulo;
  partes.corpo.rotation.y = -0.25 * pendulo;
  partes.cabeca.rotation.x = 0.35 * aviso - 0.5 * bicada;
  partes.cabeca.rotation.z = -0.3 * pendulo;
  partes.topete.rotation.x = -0.6 * Math.max(aviso, preparoDoChute);
  partes.topete.scale.setScalar(1 + 0.4 * Math.max(aviso, preparoDoChute));
  partes.cauda.rotation.x = 0.15 * corrida + 0.4 * aviso;
}
