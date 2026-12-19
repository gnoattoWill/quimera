// Caranguejo (GDD 12, versão 1.0.8, pedido do dono): mob da praia que corre DE LADO, rápido, e
// belisca com as pinças (mobs.js, ataque 'pinca'). Capturado, o personagem belisca os inimigos
// com ele: golpes curtos e rápidos de perto (mobPego.js).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), olhos em talos, pinças grandes
// com o dedo de baixo que abre e fecha, 6 patas em tubos dobrados, contorno e toon de 2 tons.
// Olha para +z. Correndo, o corpo todo gira de lado (anda de lado como um caranguejo de verdade).
//
// Juntas: giro (o corpo todo), corpo, garras (2) com dedos (2), patas (6).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

const COR_DA_CARAPACA = 0xff6a3c; // laranja-coral, aparece bem na areia e na grama
const COR_DA_BARRIGA = 0xffc89a;
const COR_DAS_PINCAS = 0xff4a2e;
const COR_DO_OLHO = 0xffffff;
const COR_DA_PUPILA = 0x14101a;

const ESCALA_DO_CARANGUEJO = 1.15;
const ALTURA_DO_CORPO = 0.16;

// Carapaça larga e achatada (mais larga em x), com a frente um pouco reta
const criarCarapaca = () => criarPecaPorAneis([
  { y: -0.05, pontos: anelRedondo(8, 0.14, 0.09), luz: 0.8 },
  { y: 0.0, pontos: anelRedondo(8, 0.22, 0.15) },
  { y: 0.06, pontos: anelRedondo(8, 0.23, 0.155) },
  { y: 0.1, pontos: anelRedondo(8, 0.17, 0.12), luz: 1.1 },
  { y: 0.12, pontos: anelRedondo(8, 0.07, 0.05), luz: 1.15 },
]);
// Barriga clara por baixo (uma folha deitada)
const PONTOS_DA_BARRIGA = anelRedondo(8, 0.15, 0.1).map(([x, z]) => [x, -0.052, z]);
// Talos dos olhos e os olhos
const criarTalo = (lado) => () => criarTuboPorCaminho([[lado * 0.06, 0.08, 0.1, 0.014], [lado * 0.07, 0.2, 0.12, 0.012]], { lados: 4 });
const criarOlho = () => criarPecaPorAneis([
  { y: -0.03, pontos: anelRedondo(5, 0.012, 0.012) },
  { y: -0.012, pontos: anelRedondo(5, 0.034, 0.034) },
  { y: 0.012, pontos: anelRedondo(5, 0.034, 0.034) },
  { y: 0.03, pontos: anelRedondo(5, 0.012, 0.012) },
]);
const criarPontosDaPupila = (lado) => anelRedondo(5, 0.016, 0.016, false).map(([y, x]) => [lado * 0.07 + x, 0.225 + y, 0.155]);

// Braço da pinça (sai do lado da carapaça para a frente) e a pinça
const criarBraco = (lado) => () => criarTuboPorCaminho([[0, 0, 0, 0.028], [lado * 0.08, 0.03, 0.06, 0.024], [lado * 0.07, 0.04, 0.14, 0.024]], { lados: 5 });
const criarPalma = () => criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(6, 0.035, 0.045) },
  { y: -0.02, pontos: anelRedondo(6, 0.065, 0.075) },
  { y: 0.04, pontos: anelRedondo(6, 0.06, 0.07) },
  { y: 0.08, pontos: anelRedondo(6, 0.03, 0.04) },
]).rotateX(Math.PI / 2);
// Dedo da pinça: cone curvado para dentro, apontando para +z
const criarDedo = (curva) => () => criarTuboPorCaminho([[0, 0, 0, 0.03], [0, curva * 0.02, 0.06, 0.022], [0, curva * 0.035, 0.11, 0.008]], { lados: 4 });

// Pata: sai do lado, sobe até o joelho e desce até o chão (lado: -1 esquerda, 1 direita)
const criarPata = (lado) => () => criarTuboPorCaminho([
  [lado * 0.12, 0, 0, 0.022], [lado * 0.24, 0.07, 0, 0.018], [lado * 0.33, -0.06, 0, 0.014], [lado * 0.36, -0.15, 0, 0.006],
], { lados: 4, lado: [0, 0, 1] });
const POSICOES_DAS_PATAS = [-0.07, 0.0, 0.07];

export function criarModeloDoCaranguejo(opcoes = {}) {
  const modelo = new THREE.Group();
  const carapaca = obterMaterial(COR_DA_CARAPACA, opcoes);
  const barriga = obterMaterial(COR_DA_BARRIGA, opcoes);
  const pincas = obterMaterial(COR_DAS_PINCAS, opcoes);

  const giro = new THREE.Group();
  modelo.add(giro);
  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  giro.add(corpo);
  adicionarPecaComContorno(corpo, 'caranguejo-carapaca', criarCarapaca, carapaca, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(corpo, 'caranguejo-barriga', PONTOS_DA_BARRIGA, barriga, opcoes, 1.05, [0, -0.004, 0]);
  for (const lado of [-1, 1]) {
    adicionarPecaComContorno(corpo, 'caranguejo-talo-' + lado, criarTalo(lado), carapaca, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(corpo, 'caranguejo-olho', criarOlho, obterMaterial(COR_DO_OLHO, opcoes), opcoes, CONTORNO_DOS_DETALHES, lado * 0.07, 0.225, 0.12);
    adicionarFolhaComContorno(corpo, 'caranguejo-pupila-' + lado, criarPontosDaPupila(lado), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
  }
  adicionarCaraDeMau(corpo, opcoes, { nome: 'caranguejo', papel: 'frente', raio: 0.032, centro: (lado) => [lado * 0.07, 0.225, 0.152] });

  // Pinças: a junta do braço gira (levanta), a do dedo de baixo abre e fecha
  const garras = [];
  const dedos = [];
  for (const lado of [-1, 1]) {
    const garra = criarJunta(lado * 0.16, 0.02, 0.08);
    adicionarPecaComContorno(garra, 'caranguejo-braco-' + lado, criarBraco(lado), carapaca, opcoes, CONTORNO_DOS_DETALHES);
    const pinca = criarJunta(lado * 0.07, 0.05, 0.2);
    adicionarPecaComContorno(pinca, 'caranguejo-palma', criarPalma, pincas, opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(pinca, 'caranguejo-dedoDeCima', criarDedo(-1), pincas, opcoes, CONTORNO_DOS_DETALHES, 0, 0.025, 0.06);
    const dedo = criarJunta(0, -0.025, 0.06);
    adicionarPecaComContorno(dedo, 'caranguejo-dedoDeBaixo', criarDedo(1), pincas, opcoes, CONTORNO_DOS_DETALHES);
    pinca.add(dedo);
    garra.add(pinca);
    corpo.add(garra);
    garras.push(garra);
    dedos.push(dedo);
  }

  // 3 patas de cada lado
  const patas = [];
  for (const lado of [-1, 1]) {
    for (const z of POSICOES_DAS_PATAS) {
      const pata = criarJunta(0, 0, z - 0.02);
      adicionarPecaComContorno(pata, 'caranguejo-pata-' + lado, criarPata(lado), carapaca, opcoes, CONTORNO_DOS_DETALHES);
      pata.userData.lado = lado;
      corpo.add(pata);
      patas.push(pata);
    }
  }

  const partes = { giro, corpo, garras, dedos, patas };
  juntarPecasParadas(modelo, [corpo, ...garras, ...dedos, ...patas]);
  modelo.scale.setScalar(ESCALA_DO_CARANGUEJO);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose do caranguejo a cada quadro (valores do mob, mobs.js):
// - fasePasso / corrida: patas correndo; correndo, o corpo gira de lado;
// - aviso: 0 a 1, levanta as pinças abertas;
// - pinca: 0 a 1, as pinças vão para a frente e fecham (o beliscão).
export function posarCaranguejo(partes, { fasePasso = 0, corrida = 0, aviso = 0, pinca = 0 }) {
  partes.giro.rotation.y = (Math.PI / 2) * corrida;
  const passo = fasePasso * 1.6;
  partes.corpo.position.y = ALTURA_DO_CORPO + Math.abs(Math.sin(passo)) * 0.02 * (0.3 + corrida);
  partes.corpo.rotation.z = Math.sin(passo) * 0.06 * corrida;
  partes.patas.forEach((pata, i) => {
    const balanco = Math.sin(passo + i * 1.3) * (0.15 + 0.35 * corrida);
    pata.rotation.z = balanco * pata.userData.lado;
    pata.rotation.y = Math.cos(passo + i * 1.3) * 0.25 * corrida;
  });
  partes.garras.forEach((garra, i) => {
    const lado = i === 0 ? -1 : 1;
    garra.rotation.x = -0.7 * aviso + 0.3 * pinca;
    garra.rotation.y = lado * 0.25 * aviso - lado * 0.2 * pinca;
    garra.position.z = 0.08 + 0.08 * pinca;
  });
  const abertura = Math.max(0, 0.7 * aviso - 0.9 * pinca);
  for (const dedo of partes.dedos) dedo.rotation.x = abertura;
}
