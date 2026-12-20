// Peixe-espada (versão 1.0.16, pedido do dono: "substitua a seriema por um peixe-espada").
// Nada no ar, rente ao chão (é a versão sombria do jogo), e ataca com a mesma VARRIDA em pêndulo
// da seriema: a espada do focinho varre a frente de um lado ao outro e volta. Capturado, vira a
// espada do macaquinho (seguro pelo rabo, mobPego.js, jeito 'comoArma').
// Modelo segundo o MODELAGEM.md: anéis facetados à mão, nadadeiras em folhas, contorno grosso,
// toon de 2 tons, cara de mau e um anel de latão na base da espada (o toque steampunk).
// Olha para +z. Cerca de 1,2 m do rabo à ponta da espada (antes da escala dos mobs).
//
// Juntas (para animar girando as peças, sem esqueleto): corpo, cabeca, espada, cauda e pegada
// (o ponto do rabo onde a mão segura quando ele vira arma).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

// Cores no tom tropical da ilha (versão 1.0.8): costas azul-marinho, barriga prateada
const COR_DAS_COSTAS = 0x2f5f9e;
const COR_DA_BARRIGA = 0xdce8f0;
const COR_DAS_NADADEIRAS = 0x234a80;
const COR_DA_ESPADA = 0xa9b8c4;
const COR_DO_OLHO = 0xffd23a;
const COR_DA_PUPILA = 0x14101a;
const COR_DO_LATAO = 0xc8963a;

const ALTURA_DO_NADO = 0.5; // metros do chão até o meio do corpo
const ESCALA_DO_PEIXE_ESPADA = 1.3;
// Quando vira arma, o "para a frente" (+z, a espada) tem que apontar para a lâmina do Espadão
// escondido (-y nas peças dele): um quarto de volta em x (mobPego.js, colocarComoArma)
export const GIRO_COMO_ARMA = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

// Gira uma geometria feita "de pé" (anéis em y) para ficar deitada ao longo de +z.
// (Antes de deitar: y = trás/frente; o "z" do anel vira para BAIXO.)
function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Corpo de torpedo: grosso no meio, afinando no rabo, achatado dos lados
const criarCorpo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.44, pontos: anelRedondo(6, 0.022, 0.035) },
  { y: -0.3, pontos: anelRedondo(6, 0.055, 0.09) },
  { y: -0.1, pontos: anelRedondo(6, 0.1, 0.16) },
  { y: 0.08, pontos: anelRedondo(6, 0.105, 0.165).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.2, pontos: anelRedondo(6, 0.085, 0.13).map(([x, z]) => [x, z + 0.01]) },
]));

// Barriga prateada: uma placa embaixo do corpo (o toon de 2 tons faz o resto)
const PONTOS_DA_BARRIGA = [[-0.07, -0.13, 0.18], [0.07, -0.13, 0.18], [0.08, -0.15, -0.05], [0, -0.12, -0.3], [-0.08, -0.15, -0.05]];

// Cabeça: o bico do torpedo, afinando até a base da espada
const criarCabeca = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.085, 0.13).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.1, pontos: anelRedondo(6, 0.06, 0.08).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.17, pontos: anelRedondo(6, 0.035, 0.04) },
]));

// Anel de latão na base da espada
const criarAnel = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.02, pontos: anelRedondo(6, 0.043, 0.048) },
  { y: 0.03, pontos: anelRedondo(6, 0.04, 0.044) },
]));

// A espada: comprida, chata (larga dos lados, fina de cima a baixo) e pontuda
const criarEspada = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(4, 0.035, 0.02) },
  { y: 0.35, pontos: anelRedondo(4, 0.024, 0.012) },
  { y: 0.52, pontos: [[0, 0]] },
], { fecharEmCima: false }));

// Olho grande e amarelo, com pupila pequena (folhas coladas na lateral da cabeça)
const criarPontosDoOlho = (raio, lado) => anelRedondo(6, raio, raio, false).map(([y, z]) => [lado * 0.078, y + 0.035, z + 0.05]);

// Nadadeira de cima, alta e curvada para trás (a "vela" do peixe-espada)
const PONTOS_DA_NADADEIRA_DE_CIMA = [[0, 0.14, 0.1], [0, 0.42, -0.1], [0, 0.33, -0.1], [0, 0.15, -0.1]];
// Nadadeiras do peito, abertas para os lados e para trás
const criarPontosDaNadadeiraDoPeito = (lado) => [[lado * 0.09, -0.07, 0.12], [lado * 0.32, -0.2, -0.1], [lado * 0.09, -0.08, 0.0]];
// Rabo em meia-lua: dois lóbulos (em cima e embaixo), cada um uma folha em pé
const PONTOS_DO_RABO_DE_CIMA = [[0, 0.03, 0.02], [0, 0.3, -0.2], [0, 0.18, -0.19], [0, 0, -0.06]];
const PONTOS_DO_RABO_DE_BAIXO = [[0, -0.03, 0.02], [0, 0, -0.06], [0, -0.18, -0.19], [0, -0.3, -0.2]];

// opcoes: { usarCurvatura } (no mapa a curvatura do mundo vale também para o mob)
export function criarModeloDoPeixeEspada(opcoes = {}) {
  const modelo = new THREE.Group();
  const costas = obterMaterial(COR_DAS_COSTAS, opcoes);
  const nadadeiras = obterMaterial(COR_DAS_NADADEIRAS, opcoes);

  // Corpo: nada no ar; gira inteiro na varrida (a espada vai junto)
  const corpo = criarJunta(0, ALTURA_DO_NADO, 0);
  corpo.rotation.order = 'YXZ'; // primeiro varre para o lado, depois inclina
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'peixeEspada-corpo', criarCorpo, costas, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(corpo, 'peixeEspada-barriga', PONTOS_DA_BARRIGA, obterMaterial(COR_DA_BARRIGA, opcoes), opcoes, 1.0);
  adicionarFolhaComContorno(corpo, 'peixeEspada-nadadeira-cima', PONTOS_DA_NADADEIRA_DE_CIMA, nadadeiras, opcoes, 1.15, [0.006, 0, 0]);
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(corpo, 'peixeEspada-nadadeira-peito-' + lado, criarPontosDaNadadeiraDoPeito(lado), nadadeiras, opcoes, 1.2, [0, 0.006, 0]);
  }

  // Cabeça na frente do corpo, com a espada saindo do focinho
  const cabeca = criarJunta(0, 0, 0.2);
  corpo.add(cabeca);
  adicionarPecaComContorno(cabeca, 'peixeEspada-cabeca', criarCabeca, costas, opcoes, CONTORNO_DO_CORPO);
  for (const lado of [-1, 1]) {
    const olho = new THREE.Group();
    adicionarFolhaComContorno(olho, 'peixeEspada-olho-' + lado, criarPontosDoOlho(0.032, lado), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.3, [-lado * 0.004, 0, 0]);
    adicionarFolhaComContorno(olho, 'peixeEspada-pupila-' + lado, criarPontosDoOlho(0.013, lado * 1.04), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
    cabeca.add(olho);
  }
  adicionarCaraDeMau(cabeca, opcoes, { nome: 'peixeEspada', papel: 'lado', raio: 0.032, centro: (lado) => [lado * 0.08, 0.035, 0.05] });
  const espada = criarJunta(0, -0.01, 0.16);
  cabeca.add(espada);
  adicionarPecaComContorno(espada, 'peixeEspada-anel', criarAnel, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarPecaComContorno(espada, 'peixeEspada-espada', criarEspada, obterMaterial(COR_DA_ESPADA, opcoes), opcoes, CONTORNO_DOS_DETALHES);

  // Rabo: abana de um lado para o outro (é ele que "nada")
  const cauda = criarJunta(0, 0, -0.43);
  corpo.add(cauda);
  adicionarFolhaComContorno(cauda, 'peixeEspada-rabo-cima', PONTOS_DO_RABO_DE_CIMA, nadadeiras, opcoes, 1.15, [0.006, 0, 0]);
  adicionarFolhaComContorno(cauda, 'peixeEspada-rabo-baixo', PONTOS_DO_RABO_DE_BAIXO, nadadeiras, opcoes, 1.15, [0.006, 0, 0]);
  // Onde a mão segura quando ele vira arma: o talo do rabo
  const pegada = criarJunta(0, 0, -0.38);
  corpo.add(pegada);

  const partes = { corpo, cabeca, espada, cauda, pegada };
  // Menos pedidos de desenho: junta as peças paradas de cada junta
  juntarPecasParadas(modelo, Object.values(partes));
  // O tamanho fica num grupo de dentro: o de fora pode ser esticado pelos efeitos (tranco)
  modelo.scale.setScalar(ESCALA_DO_PEIXE_ESPADA);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose a cada quadro (os mesmos números da seriema, para a mesma IA):
// - fasePasso: avança com a distância andada (o rabo abana com ela);
// - corrida: 0 parado, 1 correndo (abana mais e inclina para a frente);
// - aviso: 0 a 1, recua e levanta a espada antes da varrida;
// - bicada: 0 a 1, avança o corpo (a estocada);
// - pendulo: -1 a 1, o corpo inteiro gira para um lado e para o outro (a espada varre a frente).
export function posarPeixeEspada(partes, { fasePasso = 0, corrida = 0, aviso = 0, bicada = 0, pendulo = 0 }) {
  const abano = Math.sin(fasePasso);
  partes.cauda.rotation.y = abano * (0.3 + 0.35 * corrida);
  partes.corpo.position.y = ALTURA_DO_NADO + Math.sin(fasePasso * 0.5) * 0.04 - 0.05 * aviso;
  partes.corpo.position.z = -0.1 * aviso + 0.14 * bicada;
  partes.corpo.rotation.y = -abano * 0.08 * (0.4 + corrida) + 1.0 * pendulo;
  partes.corpo.rotation.x = 0.08 * corrida - 0.35 * aviso + 0.12 * bicada;
  partes.corpo.rotation.z = -0.3 * pendulo;
  partes.cabeca.rotation.y = 0.15 * pendulo;
  partes.espada.rotation.x = -0.15 * aviso;
}
