// Cavalo-marinho (GDD 12, versão 1.0.20, pedido do dono: "faça um mob que solta bolhas para
// atacar; essas bolhas podem ser estouradas"). Fica em pé, quicando no rabo enrolado; de longe,
// enche o peito (aviso) e SOPRA BOLHAS pelo focinho (mobs.js, ataque 'bolhas'; bolhas.js). A
// bolha que pega o jogador o prende flutuando. Capturado, fica abraçado na frente do personagem
// e cada toque sopra uma bolha no inimigo mais perto (mobPego.js).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), focinho em tubo com a boca
// aberta em anel, rabo em tubo enrolado em espiral, nadadeira das costas e coroa em folhas,
// olhos nos lados com cara de mau, contorno e toon de 2 tons. Olha para +z.
//
// Juntas: corpo (quica), cabeca (sopra), barbatana (bate rápido), rabo (enrola mais no pulo).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

const COR_DO_CORPO = 0xffa63d; // laranja
const COR_DA_BARRIGA = 0xffe38a; // amarelo claro (os gomos da barriga)
const COR_DAS_NADADEIRAS = 0xff6f61; // coral
const COR_DO_OLHO = 0xffffff;
const COR_DA_PUPILA = 0x14101a;

const ESCALA_DO_CAVALO_MARINHO = 1.15;
const ALTURA_DO_CORPO = 0.3; // o rabo enrolado encosta no chão
// Gomos da barriga: [altura, frente (na pele da barriga), meia largura]
const GOMOS_DA_BARRIGA = [[0.08, 0.108, 0.038], [0.03, 0.146, 0.05], [-0.02, 0.143, 0.05], [-0.07, 0.128, 0.044]];

// Corpo: barriga estufada para a frente (+z), costas retas; pescoço curvado em cima
const deslocar = (pontos, frente) => pontos.map(([x, z]) => [x, z + frente]);
const criarCorpo = () => criarPecaPorAneis([
  { y: -0.13, pontos: deslocar(anelRedondo(8, 0.045, 0.05), 0), luz: 0.85 },
  { y: -0.06, pontos: deslocar(anelRedondo(8, 0.075, 0.09), 0.03) },
  { y: 0.03, pontos: deslocar(anelRedondo(8, 0.08, 0.1), 0.035), luz: 1.05 },
  { y: 0.1, pontos: deslocar(anelRedondo(8, 0.06, 0.07), 0.01) },
  { y: 0.15, pontos: deslocar(anelRedondo(8, 0.045, 0.05), -0.01), luz: 1.1 },
]);
// Cabeça: um ovo deitado para a frente; o focinho sai da frente dela
const criarCabeca = () => criarPecaPorAneis([
  { y: -0.04, pontos: deslocar(anelRedondo(8, 0.05, 0.06), 0.01), luz: 0.9 },
  { y: 0.0, pontos: deslocar(anelRedondo(8, 0.065, 0.075), 0.02) },
  { y: 0.05, pontos: deslocar(anelRedondo(8, 0.055, 0.065), 0.015), luz: 1.1 },
  { y: 0.08, pontos: deslocar(anelRedondo(8, 0.025, 0.03), 0.0), luz: 1.15 },
]);
// Focinho: tubo comprido para a frente, abrindo numa boca redonda (de onde saem as bolhas)
const criarFocinho = () => criarTuboPorCaminho([
  [0, 0, 0.04, 0.032], [0, -0.012, 0.1, 0.022], [0, -0.02, 0.16, 0.02], [0, -0.022, 0.19, 0.03],
], { lados: 6, luzDeCima: 1.1 });
// Rabo: desce das costas e enrola para a frente em espiral (anéis cada vez mais finos)
const criarRabo = () => criarTuboPorCaminho([
  [0, 0, 0, 0.045], [0, -0.07, -0.025, 0.04], [0, -0.13, -0.01, 0.033], [0, -0.165, 0.035, 0.026],
  [0, -0.16, 0.085, 0.021], [0, -0.12, 0.1, 0.016], [0, -0.09, 0.075, 0.012], [0, -0.1, 0.045, 0.008],
], { lados: 6, luzDeBaixo: 0.95, luzDeCima: 1.05, pontaRedonda: true });
// Nadadeira das costas (folha em leque, de lado: plano y-z) e a coroa em cima da cabeça
const PONTOS_DA_BARBATANA = [[0, 0.06, 0], [0, 0.04, -0.08], [0, -0.01, -0.1], [0, -0.06, -0.08], [0, -0.07, 0]];
const PONTOS_DA_COROA = [[0, 0, 0.03], [0, 0.07, 0.02], [0, 0.04, 0], [0, 0.08, -0.02], [0, 0.03, -0.04], [0, 0, -0.03]];
// Olho de lado (plano y-z), em x = lado * 0.058
const criarPontosDoOlho = (raio, lado) => anelRedondo(6, raio, raio, false).map(([y, z]) => [lado * 0.058, y + 0.02, z + 0.04]);

export function criarModeloDoCavaloMarinho(opcoes = {}) {
  const modelo = new THREE.Group();
  const pele = obterMaterial(COR_DO_CORPO, opcoes);
  const nadadeiras = obterMaterial(COR_DAS_NADADEIRAS, opcoes);
  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'cavaloMarinho-corpo', criarCorpo, pele, opcoes, CONTORNO_DO_CORPO);
  // Gomos da barriga: faixas claras na frente, de cima para baixo
  const corDaBarriga = obterMaterial(COR_DA_BARRIGA, opcoes);
  GOMOS_DA_BARRIGA.forEach(([y, frente, largura], i) => {
    const pontos = [[-largura, y - 0.016, frente - 0.006], [largura, y - 0.016, frente - 0.006], [largura * 0.9, y + 0.016, frente], [-largura * 0.9, y + 0.016, frente]];
    adicionarFolhaComContorno(corpo, 'cavaloMarinho-gomo-' + i, pontos, corDaBarriga, opcoes, 1.0, [0, 0, -0.004]);
  });

  // Cabeça em cima do pescoço, inclinada para a frente
  const cabeca = criarJunta(0, 0.19, 0.0);
  corpo.add(cabeca);
  adicionarPecaComContorno(cabeca, 'cavaloMarinho-cabeca', criarCabeca, pele, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(cabeca, 'cavaloMarinho-focinho', criarFocinho, pele, opcoes, CONTORNO_DOS_DETALHES);
  adicionarFolhaComContorno(cabeca, 'cavaloMarinho-coroa', PONTOS_DA_COROA.map(([x, y, z]) => [x, y + 0.07, z]), nadadeiras, opcoes, 1.2, [0.005, 0, 0]);
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(cabeca, 'cavaloMarinho-olho-' + lado, criarPontosDoOlho(0.026, lado), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.3, [-lado * 0.004, 0, 0]);
    adicionarFolhaComContorno(cabeca, 'cavaloMarinho-pupila-' + lado, criarPontosDoOlho(0.012, lado * 1.05), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
  }
  adicionarCaraDeMau(cabeca, opcoes, { nome: 'cavaloMarinho', papel: 'lado', raio: 0.026, centro: (lado) => [lado * 0.06, 0.02, 0.04] });

  // Nadadeira das costas (bate rápido) e o rabo enrolado embaixo
  const barbatana = criarJunta(0, 0.0, -0.085);
  corpo.add(barbatana);
  adicionarFolhaComContorno(barbatana, 'cavaloMarinho-barbatana', PONTOS_DA_BARBATANA, nadadeiras, opcoes, 1.2, [0.005, 0, 0]);
  const rabo = criarJunta(0, -0.12, -0.005);
  corpo.add(rabo);
  adicionarPecaComContorno(rabo, 'cavaloMarinho-rabo', criarRabo, pele, opcoes, CONTORNO_DOS_DETALHES);

  const partes = { corpo, cabeca, barbatana, rabo };
  juntarPecasParadas(modelo, [corpo, cabeca, barbatana, rabo]);
  modelo.scale.setScalar(ESCALA_DO_CAVALO_MARINHO);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose do cavalo-marinho a cada quadro (valores do mob, mobs.js):
// - tempoVivo / fasePasso / corrida: quica no rabo (mais alto andando) e a barbatana bate;
// - aviso: 0 a 1, enche o peito (incha) e joga a cabeça para trás;
// - sopro: 0 a 1, a cabeça vai para a frente e o corpo murcha (a bolha sai).
export function posarCavaloMarinho(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, sopro = 0 }) {
  const tempo = tempoVivo + fasePasso * 0.25;
  const quique = Math.abs(Math.sin(tempo * (3 + 5 * corrida))) * (0.015 + 0.05 * corrida);
  partes.corpo.position.y = ALTURA_DO_CORPO + quique;
  partes.corpo.rotation.x = 0.1 * corrida - 0.08 * aviso + 0.12 * sopro;
  const inchado = 1 + 0.18 * aviso - 0.1 * sopro + Math.sin(tempo * 2) * 0.02;
  partes.corpo.scale.set(inchado, 1 + 0.05 * aviso, inchado);
  partes.cabeca.rotation.x = 0.25 - 0.45 * aviso + 0.35 * sopro + Math.sin(tempo * 1.5) * 0.04;
  partes.barbatana.rotation.y = Math.sin(tempo * (14 + 10 * corrida)) * 0.5;
  partes.rabo.rotation.x = -quique * 3 + 0.15 * aviso;
}
