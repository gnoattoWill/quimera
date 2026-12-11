// Águia-harpia (GDD 3.1): a ave enorme do acampamento. Fica pousada no alto do Poleiro,
// em cima do Quadro de missões; numa etapa seguinte, ela leva o personagem até o mapa da missão.
// Modelo low poly como pede o MODELAGEM.md: sólidos facetados feitos com anéis, 2 tons de toon
// e contorno preto. Costas e asas cinza-escuro, peito claro, cabeça cinza com crista dupla,
// bico curvo escuro e pernas amarelas com garras.
//
// As asas ficam em juntas (ombros) para poderem abrir no voo; pousada, ficam fechadas
// junto do corpo. A ave olha para +z, com as garras em y = 0.
import * as THREE from 'three';
import { anelRedondo, anelChanfrado, criarPecaPorAneis } from './geometriaFacetada.js';
import {
  obterMaterial, adicionarPecaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';

const COR_DAS_COSTAS = 0x4a4a56;
const COR_DO_PEITO = 0xe8e2d6;
const COR_DA_CABECA = 0x9a98a2;
const COR_DA_CRISTA = 0x2e2e36;
const COR_DO_BICO = 0x26262c;
const COR_DAS_PERNAS = 0xe8b830;
const COR_DOS_OLHOS = 0x1a0b10;

const ALTURA_DO_CORPO = 0.45; // onde o corpo começa (acima das pernas)

// Asas grandes: abertas no voo têm o dobro do comprimento da asa base; fechadas, ficam
// dobradas (mais curtas) para não arrastarem no chão quando ela está pousada.
const ESCALA_DA_ASA_ABERTA = { largura: 1.35, comprimento: 2.1 };
const ESCALA_DA_ASA_FECHADA = { largura: 1.1, comprimento: 1.15 };
// Garras 2,5 vezes maiores que as do primeiro modelo
const RAIO_DA_GARRA = 0.07;
const COMPRIMENTO_DA_GARRA = 0.4;
// Agarrando: quanto as pernas abrem para os lados (para os pés caírem nos ombros do personagem)
// e quanto cada garra fecha, curvando para baixo
const ABERTURA_DAS_PERNAS_AGARRANDO = 0.36;
const FECHAMENTO_DAS_GARRAS = 0.95;

// ---------- Peças ----------

// Corpo em pé (de quem está pousado): da base da cauda até o pescoço
const criarCorpo = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 0.12, 0.1) },
  { y: 0.15, pontos: anelRedondo(7, 0.3, 0.26) },
  { y: 0.5, pontos: anelRedondo(7, 0.36, 0.34) },
  { y: 0.82, pontos: anelRedondo(7, 0.3, 0.28) },
  { y: 1.0, pontos: anelRedondo(7, 0.17, 0.16) },
]);

// Peito claro: um pouco para a frente do corpo, aparece só na frente
const criarPeito = () => criarPecaPorAneis([
  { y: 0.12, pontos: anelRedondo(6, 0.16, 0.12) },
  { y: 0.45, pontos: anelRedondo(6, 0.27, 0.22) },
  { y: 0.85, pontos: anelRedondo(6, 0.2, 0.16) },
  { y: 0.98, pontos: anelRedondo(6, 0.1, 0.08) },
]);

const criarCabeca = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 0.14, 0.14) },
  { y: 0.12, pontos: anelRedondo(7, 0.2, 0.21) },
  { y: 0.27, pontos: anelRedondo(7, 0.18, 0.18) },
  { y: 0.36, pontos: anelRedondo(7, 0.09, 0.09) },
]);

// Cone (bico, crista, garras): de y = 0 até a ponta em y = comprimento
const criarCone = (raio, comprimento, lados = 5) => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(lados, raio, raio * 0.8) },
  { y: comprimento, pontos: [[0, 0]] },
]);

// Asa fechada: lâmina achatada pendurada do ombro (y = 0) para baixo, larga no meio
const criarAsa = () => criarPecaPorAneis([
  { y: -1.05, pontos: [[0, -0.12]] },
  { y: -0.75, pontos: anelChanfrado(0.05, 0.22, 0.02, 0, -0.08) },
  { y: -0.3, pontos: anelChanfrado(0.07, 0.3, 0.025, 0, -0.02) },
  { y: 0, pontos: anelChanfrado(0.07, 0.2, 0.025) },
]);

// Pontas das penas da asa, mais escuras, na beirada de baixo
const criarPontaDaAsa = () => criarPecaPorAneis([
  { y: -0.35, pontos: [[0, -0.15]] },
  { y: 0, pontos: anelChanfrado(0.055, 0.2, 0.02) },
]);

// Cauda em leque, pendurada para baixo e para trás
const criarCauda = () => criarPecaPorAneis([
  { y: -0.65, pontos: anelChanfrado(0.2, 0.03, 0.01) },
  { y: -0.3, pontos: anelChanfrado(0.17, 0.035, 0.01) },
  { y: 0, pontos: anelChanfrado(0.1, 0.04, 0.01) },
]);

// Perna: coxa emplumada (cinza) e canela amarela, do corpo (y = 0) até o pé
const criarCoxa = () => criarPecaPorAneis([
  { y: -0.2, pontos: anelRedondo(5, 0.07, 0.07) },
  { y: 0.05, pontos: anelRedondo(5, 0.11, 0.11) },
]);
const criarCanela = () => criarPecaPorAneis([
  { y: -0.25, pontos: anelRedondo(5, 0.045, 0.045) },
  { y: 0, pontos: anelRedondo(5, 0.05, 0.05) },
]);

// ---------- Montagem ----------

function adicionarPeca(pai, nome, criarGeometria, cor, opcoes, contorno = CONTORNO_DOS_DETALHES, posicaoX = 0, posicaoY = 0, posicaoZ = 0) {
  adicionarPecaComContorno(pai, nome, criarGeometria, obterMaterial(cor, opcoes), opcoes, contorno, posicaoX, posicaoY, posicaoZ);
}

// Peça girada dentro de um grupo (a peça e o contorno giram juntos)
function adicionarPecaGirada(pai, nome, criarGeometria, cor, opcoes, posicao, giro, contorno = CONTORNO_DOS_DETALHES) {
  const grupo = new THREE.Group();
  grupo.position.set(posicao[0], posicao[1], posicao[2]);
  grupo.rotation.set(giro[0], giro[1], giro[2]);
  adicionarPeca(grupo, nome, criarGeometria, cor, opcoes, contorno);
  pai.add(grupo);
  return grupo;
}

// opcoes: { usarCurvatura } (como no personagem). Devolve as juntas para a animação.
export function criarHarpia(opcoes = { usarCurvatura: true }) {
  const modelo = new THREE.Group();

  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  corpo.rotation.x = 0.12; // pousada, inclina um pouco para a frente
  modelo.add(corpo);
  adicionarPeca(corpo, 'harpia-corpo', criarCorpo, COR_DAS_COSTAS, opcoes, CONTORNO_DO_CORPO);
  adicionarPeca(corpo, 'harpia-peito', criarPeito, COR_DO_PEITO, opcoes, CONTORNO_DOS_DETALHES, 0, 0, 0.12);
  adicionarPecaGirada(corpo, 'harpia-cauda', criarCauda, COR_DAS_COSTAS, opcoes, [0, 0.08, -0.12], [0.45, 0, 0], CONTORNO_DO_CORPO);

  // Cabeça (numa junta, para virar e olhar em volta)
  const cabeca = criarJunta(0, 0.96, 0.04);
  corpo.add(cabeca);
  adicionarPeca(cabeca, 'harpia-cabeca', criarCabeca, COR_DA_CABECA, opcoes, CONTORNO_DO_CORPO);
  // Bico curvo: aponta para a frente e para baixo
  adicionarPecaGirada(cabeca, 'harpia-bico', () => criarCone(0.07, 0.2), COR_DO_BICO, opcoes, [0, 0.16, 0.17], [Math.PI / 2 + 0.5, 0, 0]);
  // Crista dupla: duas penas escuras para cima e para trás
  for (const lado of [-1, 1]) {
    adicionarPecaGirada(cabeca, 'harpia-crista', () => criarCone(0.06, 0.28, 4), COR_DA_CRISTA, opcoes, [lado * 0.07, 0.3, -0.04], [-0.75, 0, lado * 0.35]);
    const olho = new THREE.Mesh(criarConeGuardado(), obterMaterial(COR_DOS_OLHOS, opcoes));
    olho.position.set(lado * 0.09, 0.2, 0.16);
    olho.rotation.x = Math.PI / 2;
    cabeca.add(olho);
  }

  // Asas fechadas dos lados do corpo
  const asas = [];
  for (const lado of [-1, 1]) {
    const asa = criarJunta(lado * 0.3, 0.88, -0.02);
    asa.rotation.set(0.22, 0, lado * 0.12);
    adicionarPeca(asa, 'harpia-asa', criarAsa, COR_DAS_COSTAS, opcoes, CONTORNO_DO_CORPO);
    adicionarPeca(asa, 'harpia-pontaDaAsa', criarPontaDaAsa, COR_DA_CRISTA, opcoes, CONTORNO_DOS_DETALHES, 0, -0.78, -0.1);
    definirEscalaDaAsa(asa, ESCALA_DA_ASA_FECHADA);
    corpo.add(asa);
    asas.push(asa);
  }

  // Pernas com 3 garras grandes para a frente e 1 para trás.
  // Cada garra guarda o giro aberto (giroAberto) e para que lado fecha (sentidoDeFechar).
  const pernas = [];
  const criarGarra = () => criarCone(RAIO_DA_GARRA, COMPRIMENTO_DA_GARRA, 4);
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.14, ALTURA_DO_CORPO + 0.02, 0.02);
    adicionarPeca(perna, 'harpia-coxa', criarCoxa, COR_DAS_COSTAS, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPeca(perna, 'harpia-canela', criarCanela, COR_DAS_PERNAS, opcoes, CONTORNO_DOS_DETALHES, 0, -0.2, 0);
    const pe = criarJunta(0, -ALTURA_DO_CORPO + 0.03, 0);
    const garras = [];
    for (const giroY of [-0.45, 0, 0.45]) {
      const garra = adicionarPecaGirada(pe, 'harpia-garra', criarGarra, COR_DO_BICO, opcoes, [0, 0, 0], [Math.PI / 2 + 0.15, giroY, 0]);
      garras.push({ garra, giroAberto: garra.rotation.x, sentidoDeFechar: 1 });
    }
    const garraDeTras = adicionarPecaGirada(pe, 'harpia-garra', criarGarra, COR_DO_BICO, opcoes, [0, 0, -0.04], [-Math.PI / 2 - 0.15, 0, 0]);
    garras.push({ garra: garraDeTras, giroAberto: garraDeTras.rotation.x, sentidoDeFechar: -1 });
    perna.add(pe);
    modelo.add(perna);
    pernas.push({ perna, pe, garras, lado });
  }

  // índice 0 = x negativo = lado DIREITO da ave (ela olha para +z)
  // poleiro: onde ela fica pousada ({ pai, posicao, escala }), preenchido por quem a pousa
  return { modelo, corpo, cabeca, asaDireita: asas[0], asaEsquerda: asas[1], pernas, estaVoando: false, poleiro: null };
}

function definirEscalaDaAsa(asa, escala) {
  asa.scale.set(escala.largura, escala.comprimento, escala.largura);
}

// Pernas e garras. agarrando = true: as pernas abrem para os lados (os pés caem em cima dos
// ombros do personagem) e as garras fecham, curvando para baixo em volta deles.
export function colocarPernasAgarrando(harpia, agarrando) {
  for (const { perna, garras, lado } of harpia.pernas) {
    perna.rotation.z = agarrando ? lado * ABERTURA_DAS_PERNAS_AGARRANDO : 0;
    for (const { garra, giroAberto, sentidoDeFechar } of garras) {
      garra.rotation.x = giroAberto + (agarrando ? sentidoDeFechar * FECHAMENTO_DAS_GARRAS : 0);
    }
  }
}

let geometriaDoOlho = null;
function criarConeGuardado() {
  if (!geometriaDoOlho) {
    geometriaDoOlho = criarPecaPorAneis([
      { y: -0.02, pontos: [[0, 0]] },
      { y: 0, pontos: anelRedondo(5, 0.035, 0.035) },
      { y: 0.02, pontos: [[0, 0]] },
    ]);
  }
  return geometriaDoOlho;
}

// Pousada: asas fechadas, corpo um pouco inclinado para a frente
export function colocarPoseDePousada(harpia) {
  harpia.corpo.rotation.set(0.12, 0, 0);
  harpia.corpo.scale.set(1, 1, 1);
  harpia.cabeca.rotation.set(0, 0, 0);
  harpia.asaDireita.rotation.set(0.22, 0, -0.12);
  harpia.asaEsquerda.rotation.set(0.22, 0, 0.12);
  definirEscalaDaAsa(harpia.asaDireita, ESCALA_DA_ASA_FECHADA);
  definirEscalaDaAsa(harpia.asaEsquerda, ESCALA_DA_ASA_FECHADA);
  colocarPernasAgarrando(harpia, false);
}

// Voando: asas abertas batendo. forcaDaBatida: 0 = planando, 1 = batendo forte.
// inclinacao: quanto o corpo deita para a frente (negativo = freando, com o peito para cima).
const BATIDAS_POR_SEGUNDO = 2.4;
export function animarHarpiaVoando(harpia, tempo, forcaDaBatida = 1, inclinacao = 0.5) {
  const batida = Math.sin(tempo * BATIDAS_POR_SEGUNDO * Math.PI * 2);
  // A asa sai do ombro para baixo; girando em z ela abre para o lado (direita = -x)
  harpia.asaDireita.rotation.set(0, 0, -(1.45 + 0.6 * batida * forcaDaBatida));
  harpia.asaEsquerda.rotation.set(0, 0, 1.45 + 0.6 * batida * forcaDaBatida);
  definirEscalaDaAsa(harpia.asaDireita, ESCALA_DA_ASA_ABERTA);
  definirEscalaDaAsa(harpia.asaEsquerda, ESCALA_DA_ASA_ABERTA);
  harpia.corpo.rotation.set(inclinacao, 0, 0);
  harpia.corpo.scale.set(1, 1, 1);
  harpia.cabeca.rotation.set(-inclinacao * 0.7, 0, 0); // a cabeça continua olhando para a frente
}

// Tira a harpia do poleiro e a põe solta na cena, no mesmo lugar do mundo (para voar)
export function tirarDoPoleiro(harpia, cena) {
  if (harpia.modelo.parent !== cena) cena.attach(harpia.modelo);
  harpia.modelo.rotation.set(0, harpia.modelo.rotation.y, 0);
  harpia.estaVoando = true;
}

// Devolve a harpia ao poleiro (ou a esconde, se ela não tiver poleiro, como nas missões)
export function devolverAoPoleiro(harpia) {
  harpia.estaVoando = false;
  colocarPoseDePousada(harpia);
  if (!harpia.poleiro) {
    harpia.modelo.visible = false;
    return;
  }
  const { pai, posicao, escala } = harpia.poleiro;
  pai.add(harpia.modelo);
  harpia.modelo.position.copy(posicao);
  harpia.modelo.rotation.set(0, 0, 0);
  harpia.modelo.scale.setScalar(escala);
}

// Pousada: respira devagar e, de vez em quando, vira a cabeça para olhar em volta
export function animarHarpiaPousada(harpia, tempo) {
  if (harpia.estaVoando) return;
  const respiracao = Math.sin(tempo * 1.6);
  harpia.corpo.scale.set(1 + 0.015 * respiracao, 1 + 0.01 * respiracao, 1 + 0.015 * respiracao);
  // Olhar em volta em "trancos", como as aves: a cabeça para num ângulo e depois pula para outro
  const passo = Math.floor(tempo / 1.7);
  const anguloDesejado = Math.sin(passo * 2.3) * 0.7;
  harpia.cabeca.rotation.y += (anguloDesejado - harpia.cabeca.rotation.y) * 0.25;
  harpia.cabeca.rotation.z = 0.12 * Math.sin(passo * 1.3);
}
