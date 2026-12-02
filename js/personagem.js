// Modelo do personagem, seguindo o MODELAGEM.md (estilo dos modelos de RPG de PS1):
// - cada parte é uma geometria própria com vértices posicionados à mão (geometriaFacetada.js),
//   facetada, afinada e assimétrica: peito em trapézio, ombros angulosos, botas com bico,
//   antebraços que alargam no punho. Nada de cubos, esferas ou cilindros prontos;
// - partes finas (mechas de cabelo, orelhas) são "folhas" sem espessura;
// - cor chapada por parte, com degradê leve por cor de vértice;
// - rosto desenhado em textura pequena (texturasDoRosto.js);
// - esqueleto de juntas (quadril → tronco → cabeça; ombro → braço → antebraço → mão;
//   coxa → canela → pé), animado girando as peças, sem deformar;
// - mãos em encaixes separados, porque viram armas;
// - orçamento: 300 a 800 triângulos.
//
// Marca registrada (GDD 2): costura no meio dos antebraços e das panturrilhas.
import * as THREE from 'three';
import { criarMaterialCurvado, aplicarCurvaturaDoMundo } from './curvatura.js';
import { completarAparencia, obterCorDaPele } from './aparencia.js';
import {
  obterTexturaDoOlho, oOlhoBrilha, obterTexturaDaSobrancelha, obterTexturaDaBoca,
  obterTexturaDoNariz, obterTexturaDaOrelha, obterTexturaDaCostura,
} from './texturasDoRosto.js';
import {
  anelChanfrado, anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D, criarFolha, criarQuadrado,
  criarMecha, criarConstrutorDeMechas,
} from './geometriaFacetada.js';

const COR_DA_CAMISA = 0x2b2840;
const COR_DO_CINTO = 0x5a3a22;
const COR_DA_FIVELA = 0xc8c0b0;
const COR_DO_SHORT = 0x3a2a22;
const COR_DAS_BOTAS = 0x4a2c1a;
const COR_DO_CABELO = 0x9a2860;
const COR_DOS_DETALHES_DO_ROSTO = 0x1a1020;

// ---------- Medidas (em metros, com os pés em y = 0) ----------
// Cabeça grande (cerca de 1/3 da altura), ombros largos e quadrados, cintura fina,
// antebraços e mãos grandes, pés grandes com bico.
export const ALTURA_DO_QUADRIL = 0.62;
export const COMPRIMENTO_DA_COXA = 0.22;
export const COMPRIMENTO_DA_CANELA = 0.24;
const ALTURA_DO_OMBRO_NO_TRONCO = 0.34; // medida a partir do quadril
const LARGURA_DOS_OMBROS = 0.3; // distância do centro até cada ombro
const COMPRIMENTO_DO_BRACO = 0.2;
const COMPRIMENTO_DO_ANTEBRACO = 0.2;
const ALTURA_DA_CABECA_NO_TRONCO = 0.74;
const ESCALA_DA_CABECA = 0.74; // a cabeça é desenhada com raio ~0.4 e encolhida para ~1/3 da altura
const AUMENTO_DA_NUCA = 1.08; // a parte de trás do crânio é um pouco mais funda que a da frente

// Formatos de cabeça: perfil [raio, altura] do queixo ao topo, número de lados e largura.
const FORMATOS_DA_CABECA = prepararFormatosDaCabeca({
  redonda: { lados: 8, escalaX: 1, perfil: [[0, -0.37], [0.18, -0.36], [0.31, -0.28], [0.39, -0.1], [0.4, 0.1], [0.34, 0.28], [0.2, 0.38], [0, 0.4]] },
  oval: { lados: 8, escalaX: 0.92, perfil: [[0, -0.44], [0.16, -0.42], [0.3, -0.3], [0.38, -0.08], [0.38, 0.14], [0.32, 0.32], [0.18, 0.43], [0, 0.45]] },
  larga: { lados: 8, escalaX: 1.18, perfil: [[0, -0.33], [0.24, -0.32], [0.36, -0.22], [0.4, -0.04], [0.39, 0.12], [0.32, 0.27], [0.18, 0.34], [0, 0.35]] },
  quadrada: { lados: 4, escalaX: 1, perfil: [[0, -0.36], [0.4, -0.36], [0.47, -0.22], [0.48, 0.18], [0.44, 0.34], [0.3, 0.38], [0, 0.38]] },
  hexagonal: { lados: 6, escalaX: 1, perfil: [[0, -0.37], [0.22, -0.36], [0.36, -0.24], [0.43, -0.04], [0.43, 0.16], [0.36, 0.32], [0.2, 0.39], [0, 0.4]] },
  pontuda: { lados: 8, escalaX: 0.96, perfil: [[0, -0.47], [0.08, -0.45], [0.26, -0.26], [0.39, -0.04], [0.4, 0.12], [0.34, 0.29], [0.2, 0.39], [0, 0.41]] },
  pera: { lados: 8, escalaX: 1.05, perfil: [[0, -0.36], [0.28, -0.35], [0.41, -0.18], [0.41, -0.02], [0.35, 0.16], [0.26, 0.31], [0.13, 0.38], [0, 0.39]] },
  cabecao: { lados: 8, escalaX: 1, perfil: [[0, -0.33], [0.17, -0.32], [0.3, -0.2], [0.38, -0.02], [0.42, 0.18], [0.39, 0.36], [0.24, 0.48], [0, 0.5]] },
});

// Guarda o nome de cada formato dentro dele (usado para guardar as geometrias de cada um)
function prepararFormatosDaCabeca(formatos) {
  for (const [idDoFormato, formato] of Object.entries(formatos)) formato.id = idDoFormato;
  return formatos;
}

// ---------- Geometrias e materiais reaproveitados ----------
const geometriasGuardadas = new Map();
const materiaisGuardados = new Map();

function obterGeometria(nome, criarGeometria) {
  if (!geometriasGuardadas.has(nome)) geometriasGuardadas.set(nome, criarGeometria());
  return geometriasGuardadas.get(nome);
}

// opcoes: { usarCurvatura, materialUnico }. materialUnico pinta tudo de uma cor só (silhueta).
// vertexColors: a "luz" guardada em cada vértice escurece ou clareia a cor da parte (degradê).
function obterMaterial(cor, opcoes, corDoBrilho = 0x000000) {
  if (opcoes.materialUnico) return opcoes.materialUnico;
  const chave = cor + '|' + corDoBrilho + '|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    const configuracao = {
      color: cor, emissive: corDoBrilho, flatShading: true, side: THREE.DoubleSide, vertexColors: true,
    };
    materiaisGuardados.set(
      chave,
      opcoes.usarCurvatura ? criarMaterialCurvado(configuracao) : new THREE.MeshLambertMaterial(configuracao)
    );
  }
  return materiaisGuardados.get(chave);
}

// Material para os desenhos (textura com fundo transparente).
// brilha: o desenho brilha no escuro (ex.: olhos brilhantes)
function obterMaterialDeDesenho(textura, opcoes, brilha = false) {
  const chave = 'desenho|' + textura.uuid + '|' + brilha + '|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    const configuracao = { map: textura, transparent: true, depthWrite: false, side: THREE.DoubleSide };
    if (brilha) {
      configuracao.emissive = 0xffffff;
      configuracao.emissiveMap = textura;
    }
    const material = new THREE.MeshLambertMaterial(configuracao);
    materiaisGuardados.set(chave, opcoes.usarCurvatura ? aplicarCurvaturaDoMundo(material) : material);
  }
  return materiaisGuardados.get(chave);
}

function criarPeca(geometria, material, posicaoX = 0, posicaoY = 0, posicaoZ = 0) {
  const peca = new THREE.Mesh(geometria, material);
  peca.position.set(posicaoX, posicaoY, posicaoZ);
  return peca;
}

// Junta: um ponto que gira levando junto tudo o que está preso nele
function criarJunta(posicaoX, posicaoY, posicaoZ) {
  const junta = new THREE.Group();
  junta.position.set(posicaoX, posicaoY, posicaoZ);
  return junta;
}

// ======================================================================
// Peças do corpo (vértices à mão, por anéis)
// ======================================================================

// Bacia/short: mais larga em cima, afinando no meio das pernas
const criarBacia = () => criarPecaPorAneis([
  { y: -0.09, pontos: anelChanfrado(0.15, 0.1, 0.05), luz: 0.7 },
  { y: 0.07, pontos: anelChanfrado(0.175, 0.112, 0.05), luz: 1 },
], { fecharEmCima: false });

// Coxa: grossa em cima, afinando no joelho (6 lados)
const criarCoxa = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_COXA, pontos: anelRedondo(6, 0.075, 0.08), luz: 0.8 },
  { y: 0.01, pontos: anelRedondo(6, 0.1, 0.1), luz: 1 },
], { fecharEmbaixo: false, fecharEmCima: false });

// Canela: panturrilha saliente atrás, fina no tornozelo
const criarCanela = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_CANELA, pontos: anelRedondo(6, 0.06, 0.065), luz: 0.8 },
  { y: 0.01, pontos: anelRedondo(6, 0.08, 0.085).map(([x, z]) => [x, z < 0 ? z * 1.15 : z]), luz: 1 },
], { fecharEmbaixo: false, fecharEmCima: false });

// Contorno da bota: traseira reta e a frente afinando até um bico
function anelDaBota(largura, tras, frente) {
  return [
    [0.03, frente], [largura, frente * 0.45], [largura, -tras + 0.035], [largura - 0.035, -tras],
    [-(largura - 0.035), -tras], [-largura, -tras + 0.035], [-largura, frente * 0.45], [-0.03, frente],
  ];
}

// Bota grande com bico, do meio da canela até o chão (sola mais escura)
const criarBota = () => criarPecaPorAneis([
  { y: -0.12, pontos: anelDaBota(0.1, 0.1, 0.25), luz: 0.55 },
  { y: -0.06, pontos: anelDaBota(0.095, 0.095, 0.2), luz: 0.85 },
  { y: 0.12, pontos: anelChanfrado(0.075, 0.08, 0.03), luz: 1.1 },
], { fecharEmCima: false });

// Peito em trapézio: cintura fina, peito largo, ombros caindo para o pescoço
const criarPeito = () => criarPecaPorAneis([
  { y: 0.0, pontos: anelChanfrado(0.15, 0.1, 0.04), luz: 0.7 },
  { y: 0.16, pontos: anelChanfrado(0.19, 0.12, 0.05, 0, 0.005), luz: 0.9 },
  { y: 0.31, pontos: anelChanfrado(0.26, 0.14, 0.07, 0, 0.012), luz: 1.05 },
  { y: 0.38, pontos: anelChanfrado(0.16, 0.1, 0.06), luz: 1.1 },
], { fecharEmbaixo: false });

const criarCinto = () => criarPecaPorAneis([
  { y: -0.015, pontos: anelChanfrado(0.16, 0.107, 0.045), luz: 0.85 },
  { y: 0.04, pontos: anelChanfrado(0.16, 0.107, 0.045), luz: 1.05 },
], { fecharEmbaixo: false, fecharEmCima: false });

// Fivela: folha em forma de trapézio na frente do cinto
const criarFivela = () => criarFolha([
  [-0.04, -0.012, 0.112], [0.04, -0.012, 0.112], [0.045, 0.037, 0.112], [-0.045, 0.037, 0.112],
], 0.9, 1.2);

const criarPescoco = () => criarPecaPorAneis([
  { y: 0.36, pontos: anelRedondo(6, 0.06, 0.06), luz: 0.8 },
  { y: 0.5, pontos: anelRedondo(6, 0.052, 0.055), luz: 0.95 },
], { fecharEmbaixo: false, fecharEmCima: false });

// Ombro anguloso, como uma ombreira de pele
const criarOmbro = () => criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(6, 0.095, 0.09), luz: 0.95 },
  { y: 0.065, pontos: anelRedondo(6, 0.06, 0.07), luz: 1.15 },
], { fecharEmbaixo: false });

const criarBraco = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DO_BRACO, pontos: anelRedondo(6, 0.062, 0.065), luz: 0.85 },
  { y: -0.05, pontos: anelRedondo(6, 0.072, 0.072), luz: 1 },
], { fecharEmbaixo: false, fecharEmCima: false });

// Antebraço: fino no cotovelo e bem largo no punho (onde a arma encaixa)
const criarAntebraco = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DO_ANTEBRACO, pontos: anelRedondo(6, 0.092, 0.087), luz: 1.05 },
  { y: 0.01, pontos: anelRedondo(6, 0.065, 0.065), luz: 0.85 },
], { fecharEmbaixo: false, fecharEmCima: false });

// Mão grande, tipo luva fechada, com polegar para a frente e para dentro.
// lado: -1 esquerda, 1 direita (o polegar fica do lado de dentro)
const criarMao = (lado) => {
  const palma = criarPecaPorAneis([
    { y: -0.2, pontos: anelChanfrado(0.075, 0.052, 0.025), luz: 0.8 },
    { y: -0.1, pontos: anelChanfrado(0.1, 0.07, 0.03), luz: 1.05 },
    { y: 0.0, pontos: anelChanfrado(0.075, 0.06, 0.024), luz: 0.95 },
  ], { fecharEmCima: false });
  const polegar = criarPecaPorAneis([
    { y: -0.15, pontos: [[-lado * 0.1, 0.085]], luz: 1.05 },
    { y: -0.04, pontos: anelChanfrado(0.03, 0.03, 0.012, -lado * 0.07, 0.045), luz: 0.9 },
  ], { fecharEmCima: false });
  return [palma, polegar];
};

// Costura: faixa em volta do membro com a cicatriz e os pontos DESENHADOS (textura)
function criarCostura(raioDoMembro, opcoes, posicaoX, posicaoY, posicaoZ) {
  const geometria = obterGeometria('costura-' + raioDoMembro, () => criarPecaPorAneis([
    { y: -0.033, pontos: anelRedondo(8, raioDoMembro, raioDoMembro) },
    { y: 0.033, pontos: anelRedondo(8, raioDoMembro, raioDoMembro) },
  ], { fecharEmbaixo: false, fecharEmCima: false }));
  const material = opcoes.materialUnico || obterMaterialDeDesenho(obterTexturaDaCostura(), opcoes);
  return criarPeca(geometria, material, posicaoX, posicaoY, posicaoZ);
}

// ======================================================================
// Corpo inteiro
// ======================================================================

// Apaga o que houver no grupo e monta o personagem nele, com os pés em y = 0.
// Devolve as juntas (para a animação) e os encaixes das mãos (para trocar por armas).
export function montarPersonagem(grupo, aparencia, opcoes = {}) {
  esvaziarGrupo(grupo);
  const aparenciaCompleta = completarAparencia(aparencia);
  const materialDaPele = obterMaterial(obterCorDaPele(aparenciaCompleta.corDaPele), opcoes);
  const materialDaCamisa = obterMaterial(COR_DA_CAMISA, opcoes);
  const materialDoShort = obterMaterial(COR_DO_SHORT, opcoes);
  const materialDasBotas = obterMaterial(COR_DAS_BOTAS, opcoes);

  // Quadril: raiz do esqueleto. Pernas e tronco saem dele.
  const quadril = criarJunta(0, ALTURA_DO_QUADRIL, 0);
  grupo.add(quadril);
  quadril.add(criarPeca(obterGeometria('bacia', criarBacia), materialDoShort));

  // ----- Pernas: coxa → canela → pé -----
  const pernas = [];
  const joelhos = [];
  const tornozelos = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.1, -0.05, 0);
    perna.add(criarPeca(obterGeometria('coxa', criarCoxa), materialDoShort));

    const joelho = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    joelho.add(criarPeca(obterGeometria('canela', criarCanela), materialDaPele));
    joelho.add(criarCostura(0.085, opcoes, 0, -0.085, 0));

    const tornozelo = criarJunta(0, -COMPRIMENTO_DA_CANELA, 0);
    tornozelo.add(criarPeca(obterGeometria('bota', criarBota), materialDasBotas));
    joelho.add(tornozelo);

    perna.add(joelho);
    quadril.add(perna);
    pernas.push(perna);
    joelhos.push(joelho);
    tornozelos.push(tornozelo);
  }

  // ----- Tronco → pescoço → cabeça -----
  const tronco = criarJunta(0, 0.05, 0);
  quadril.add(tronco);
  const peito = criarPeca(obterGeometria('peito', criarPeito), materialDaCamisa);
  tronco.add(peito);
  tronco.add(criarPeca(obterGeometria('cinto', criarCinto), obterMaterial(COR_DO_CINTO, opcoes)));
  tronco.add(criarPeca(obterGeometria('fivela', criarFivela), obterMaterial(COR_DA_FIVELA, opcoes)));
  tronco.add(criarPeca(obterGeometria('pescoco', criarPescoco), materialDaPele));

  const cabeca = criarJunta(0, ALTURA_DA_CABECA_NO_TRONCO, 0);
  cabeca.scale.setScalar(ESCALA_DA_CABECA);
  montarCabeca(cabeca, aparenciaCompleta, opcoes);
  tronco.add(cabeca);

  // ----- Ombro → braço → antebraço → mão -----
  const ombros = [];
  const cotovelos = [];
  const encaixesDasMaos = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJunta(lado * LARGURA_DOS_OMBROS, ALTURA_DO_OMBRO_NO_TRONCO, 0);
    ombro.add(criarPeca(obterGeometria('ombro', criarOmbro), materialDaPele));
    ombro.add(criarPeca(obterGeometria('braco', criarBraco), materialDaPele));

    const cotovelo = criarJunta(0, -COMPRIMENTO_DO_BRACO, 0);
    cotovelo.add(criarPeca(obterGeometria('antebraco', criarAntebraco), materialDaPele));
    cotovelo.add(criarCostura(0.08, opcoes, 0, -COMPRIMENTO_DO_ANTEBRACO / 2, 0));

    // Encaixe da mão: tudo o que estiver aqui dentro pode ser trocado por uma arma
    const encaixeDaMao = criarJunta(0, -COMPRIMENTO_DO_ANTEBRACO, 0);
    const mao = new THREE.Group();
    const [palma, polegar] = obterGeometria('mao' + lado, () => criarMao(lado));
    mao.add(criarPeca(palma, materialDaPele), criarPeca(polegar, materialDaPele));
    encaixeDaMao.add(mao);
    cotovelo.add(encaixeDaMao);

    ombro.add(cotovelo);
    tronco.add(ombro);
    ombros.push(ombro);
    cotovelos.push(cotovelo);
    encaixesDasMaos.push(encaixeDaMao);
  }

  // Índice 0 = lado esquerdo do personagem (x negativo), 1 = direito
  const partes = {
    quadril,
    tronco,
    peito,
    cabeca,
    pernaEsquerda: pernas[0],
    pernaDireita: pernas[1],
    joelhoEsquerdo: joelhos[0],
    joelhoDireito: joelhos[1],
    tornozeloEsquerdo: tornozelos[0],
    tornozeloDireito: tornozelos[1],
    ombroEsquerdo: ombros[0],
    ombroDireito: ombros[1],
    cotoveloEsquerdo: cotovelos[0],
    cotoveloDireito: cotovelos[1],
    encaixeDaMaoEsquerda: encaixesDasMaos[0],
    encaixeDaMaoDireita: encaixesDasMaos[1],
  };
  grupo.userData.partes = partes;
  return partes;
}

// Troca o que está na mão (a mão de pele, ou uma arma no futuro).
// lado: 'esquerda' ou 'direita'. novaPeca: um objeto 3D com o "pulso" em y = 0, pendurado para baixo.
export function colocarNaMao(partes, lado, novaPeca) {
  const encaixe = lado === 'esquerda' ? partes.encaixeDaMaoEsquerda : partes.encaixeDaMaoDireita;
  esvaziarGrupo(encaixe);
  encaixe.add(novaPeca);
}

// ======================================================================
// Cabeça
// ======================================================================
//
// O MODELO da cabeça é low poly: um sólido de poucos lados (4, 6 ou 8) com uma FACE RETA
// na frente e a nuca um pouco mais funda. O ROSTO é desenhado em textura pequena colada nessa face.

// Raio do perfil (até as quinas) numa altura, interpolando entre os pontos
function medirRaioDoPerfil(formato, altura) {
  const perfil = formato.perfil;
  if (altura <= perfil[0][1]) return perfil[0][0];
  for (let i = 0; i < perfil.length - 1; i++) {
    const [raioDeBaixo, alturaDeBaixo] = perfil[i];
    const [raioDeCima, alturaDeCima] = perfil[i + 1];
    if (altura <= alturaDeCima) {
      const proporcao = (altura - alturaDeBaixo) / (alturaDeCima - alturaDeBaixo);
      return raioDeBaixo + (raioDeCima - raioDeBaixo) * proporcao;
    }
  }
  return 0;
}

// Anel da cabeça numa altura: polígono com uma face reta na frente; atrás, mais fundo
function anelDaCabeca(formato, raio, folga = 1) {
  return anelRedondo(formato.lados, raio * folga, raio * folga).map(([x, z]) => [x, z < 0 ? z * AUMENTO_DA_NUCA : z]);
}

function criarGeometriaDaCabeca(formato) {
  return criarPecaPorAneis(formato.perfil.map(([raio, altura], indice) => ({
    y: altura,
    pontos: raio > 0.001 ? anelDaCabeca(formato, raio) : [[0, 0]],
    luz: 0.82 + 0.25 * (indice / (formato.perfil.length - 1)), // queixo mais escuro, topo mais claro
  })));
}

// Ponto na superfície da cabeça (folga 1) ou de uma casca maior (folga > 1).
// ângulo 0 = frente, PI = nuca, PI/2 = lado direito da tela. Considera as faces retas.
function calcularPontoNaCabeca(formato, altura, angulo, folga, alvo = new THREE.Vector3()) {
  const anguloDeUmaFace = (Math.PI * 2) / formato.lados;
  const distanciaAteOCentroDaFace = angulo - Math.round(angulo / anguloDeUmaFace) * anguloDeUmaFace;
  const raio = (medirRaioDoPerfil(formato, altura) * Math.cos(Math.PI / formato.lados)) /
    Math.cos(distanciaAteOCentroDaFace);
  const profundidade = Math.cos(angulo) * raio * folga;
  return alvo.set(Math.sin(angulo) * raio * folga, altura * folga, profundidade < 0 ? profundidade * AUMENTO_DA_NUCA : profundidade);
}

// Monta só a cabeça (com rosto, orelhas e cabelo) centrada na origem do grupo.
// Também usada pelas miniaturas da criação de personagem.
export function montarCabeca(grupo, aparencia, opcoes = {}) {
  esvaziarGrupo(grupo);
  const aparenciaCompleta = completarAparencia(aparencia);
  const formato = FORMATOS_DA_CABECA[aparenciaCompleta.formatoDaCabeca];
  const materialDaPele = obterMaterial(obterCorDaPele(aparenciaCompleta.corDaPele), opcoes);
  const ajustes = aparenciaCompleta.ajustes;

  // Tudo da cabeça fica neste grupo, que estica junto com a escalaX do formato
  const formaDaCabeca = new THREE.Group();
  formaDaCabeca.scale.x = formato.escalaX;
  grupo.add(formaDaCabeca);
  formaDaCabeca.add(new THREE.Mesh(obterGeometria('cabeca-' + formato.id, () => criarGeometriaDaCabeca(formato)), materialDaPele));

  adicionarOrelhas(formaDaCabeca, aparenciaCompleta.orelhas, formato, materialDaPele, opcoes, ajustes.orelhas);
  adicionarNariz(formaDaCabeca, aparenciaCompleta.nariz, formato, materialDaPele, opcoes, ajustes.nariz);
  // Silhueta (tanque vazio): sem rosto desenhado
  if (!opcoes.materialUnico) {
    adicionarOlhos(formaDaCabeca, aparenciaCompleta.olhos, formato, opcoes, ajustes.olhos);
    adicionarSobrancelhas(formaDaCabeca, aparenciaCompleta.sobrancelha, formato, opcoes, ajustes.sobrancelha);
    adicionarBoca(formaDaCabeca, aparenciaCompleta.boca, formato, opcoes, ajustes.boca);
  }
  adicionarCabelo(formaDaCabeca, aparenciaCompleta.cabelo, formato, opcoes);
}

// ---------- Rosto ----------

// Posição e tamanho normais das partes do rosto (em relação ao centro da cabeça)
const ALTURA_DOS_OLHOS = 0.02;
const ALTURA_DAS_SOBRANCELHAS = 0.135;
const ALTURA_DO_NARIZ = -0.06;
const ALTURA_DA_BOCA = -0.17;
const ALTURA_DAS_ORELHAS = 0.0;
const DISTANCIA_DOS_OLHOS_AO_CENTRO = 0.112;
const DISTANCIA_DAS_SOBRANCELHAS_AO_CENTRO = 0.112;
const TAMANHO_DO_OLHO = 0.21; // olhos grandes, de anime
const LARGURA_DA_SOBRANCELHA = 0.18;
const LARGURA_DA_BOCA = 0.19;
const TAMANHO_DO_NARIZ_DESENHADO = 0.1;
const AFASTAMENTO_DO_ROSTO = 0.006; // descola um pouco os desenhos da pele

// Quanto cada ajuste (de -1 a 1) muda a medida de verdade
const VARIACAO_DO_TAMANHO = 0.35; // de 65% a 135%
const VARIACAO_DA_ALTURA = 0.045; // 4,5 cm para cima ou para baixo
const VARIACAO_DA_DISTANCIA = 0.035;
const VARIACAO_DA_ALTURA_DAS_ORELHAS = 0.07;

function converterTamanho(ajuste) {
  return 1 + VARIACAO_DO_TAMANHO * (ajuste.tamanho || 0);
}

// Profundidade da face da frente numa altura, e a inclinação dela
function medirFrenteDaCabeca(formato, altura) {
  const perfil = formato.perfil;
  const encolhimentoDaFace = Math.cos(Math.PI / formato.lados); // distância do centro até a face reta
  for (let i = 0; i < perfil.length - 1; i++) {
    const [raioDeBaixo, alturaDeBaixo] = perfil[i];
    const [raioDeCima, alturaDeCima] = perfil[i + 1];
    if (altura >= alturaDeBaixo && altura <= alturaDeCima) {
      const proporcao = (altura - alturaDeBaixo) / (alturaDeCima - alturaDeBaixo);
      const raio = raioDeBaixo + (raioDeCima - raioDeBaixo) * proporcao;
      return {
        profundidade: raio * encolhimentoDaFace,
        inclinacao: Math.atan2((raioDeCima - raioDeBaixo) * encolhimentoDaFace, alturaDeCima - alturaDeBaixo),
      };
    }
  }
  return { profundidade: 0.3, inclinacao: 0 };
}

// Cola uma peça na face da frente, deitada na mesma inclinação da face
function colocarNoRosto(peca, formato, posicaoX, posicaoY, afastamento = AFASTAMENTO_DO_ROSTO) {
  const frente = medirFrenteDaCabeca(formato, posicaoY);
  peca.position.set(posicaoX, posicaoY, frente.profundidade + afastamento);
  peca.rotation.x = frente.inclinacao;
  return peca;
}

// Quadrado com um desenho. largura e altura em metros; espelhar = lado esquerdo.
function criarDesenho(textura, opcoes, largura, altura, espelhar = false, brilha = false) {
  const plano = new THREE.Mesh(obterGeometria('quadradoDoDesenho', criarQuadrado), obterMaterialDeDesenho(textura, opcoes, brilha));
  plano.scale.set(espelhar ? -largura : largura, altura, 1);
  return plano;
}

// Os desenhos são feitos para o lado DIREITO da tela; o esquerdo é o mesmo desenho espelhado
function adicionarOlhos(grupo, tipoDosOlhos, formato, opcoes, ajuste) {
  const tamanho = TAMANHO_DO_OLHO * converterTamanho(ajuste);
  const altura = ALTURA_DOS_OLHOS + VARIACAO_DA_ALTURA * ajuste.altura;
  const distancia = DISTANCIA_DOS_OLHOS_AO_CENTRO + VARIACAO_DA_DISTANCIA * ajuste.distancia;
  const textura = obterTexturaDoOlho(tipoDosOlhos);
  for (const lado of [-1, 1]) {
    const olho = criarDesenho(textura, opcoes, tamanho, tamanho, lado < 0, oOlhoBrilha(tipoDosOlhos));
    grupo.add(colocarNoRosto(olho, formato, lado * distancia, altura));
  }
}

function adicionarSobrancelhas(grupo, tipoDaSobrancelha, formato, opcoes, ajuste) {
  const escala = converterTamanho(ajuste);
  const altura = ALTURA_DAS_SOBRANCELHAS + VARIACAO_DA_ALTURA * ajuste.altura;
  const distancia = DISTANCIA_DAS_SOBRANCELHAS_AO_CENTRO + VARIACAO_DA_DISTANCIA * ajuste.distancia;
  const textura = obterTexturaDaSobrancelha(tipoDaSobrancelha);

  // Monocelha: um desenho só, atravessando a testa
  if (tipoDaSobrancelha === 'monocelha') {
    const largura = (distancia * 2 + LARGURA_DA_SOBRANCELHA) * escala;
    const monocelha = criarDesenho(textura, opcoes, largura, LARGURA_DA_SOBRANCELHA * 0.5 * escala);
    grupo.add(colocarNoRosto(monocelha, formato, 0, altura, AFASTAMENTO_DO_ROSTO * 1.5));
    return;
  }
  for (const lado of [-1, 1]) {
    const sobrancelha = criarDesenho(
      textura, opcoes, LARGURA_DA_SOBRANCELHA * escala, LARGURA_DA_SOBRANCELHA * 0.5 * escala, lado < 0
    );
    grupo.add(colocarNoRosto(sobrancelha, formato, lado * distancia, altura, AFASTAMENTO_DO_ROSTO * 1.5));
  }
}

// Pirâmide de 4 lados apontando para +y (depois é deitada para a frente)
function criarPiramide(largura, profundidade, comprimento) {
  return criarPecaPorAneis([
    { y: 0, pontos: anelChanfrado(largura, profundidade, 0.001), luz: 0.85 },
    { y: comprimento, pontos: [[0, 0]], luz: 1.1 },
  ]);
}

function adicionarNariz(grupo, tipoDoNariz, formato, materialDaPele, opcoes, ajuste) {
  const escala = converterTamanho(ajuste);
  const altura = ALTURA_DO_NARIZ + VARIACAO_DA_ALTURA * ajuste.altura;

  // Narizes desenhados (estilo anime): só o traço, sem forma 3D
  if (tipoDoNariz === 'linha' || tipoDoNariz === 'ponto') {
    if (opcoes.materialUnico) return;
    const tamanho = TAMANHO_DO_NARIZ_DESENHADO * escala;
    grupo.add(colocarNoRosto(criarDesenho(obterTexturaDoNariz(tipoDoNariz), opcoes, tamanho, tamanho), formato, 0, altura));
    return;
  }

  // Narizes 3D low poly (vértices à mão)
  const nariz = new THREE.Group();
  nariz.scale.setScalar(escala * 1.2);
  const deitarParaAFrente = (peca, inclinacaoParaCima = 0) => {
    peca.rotation.x = Math.PI / 2 - inclinacaoParaCima;
    return peca;
  };

  if (tipoDoNariz === 'botao') {
    nariz.add(deitarParaAFrente(criarPeca(obterGeometria('narizBotao', () => criarPiramide(0.03, 0.025, 0.05)), materialDaPele)));
  } else if (tipoDoNariz === 'pontudo') {
    nariz.add(deitarParaAFrente(criarPeca(obterGeometria('narizPontudo', () => criarPiramide(0.035, 0.03, 0.14)), materialDaPele)));
  } else if (tipoDoNariz === 'arrebitado') {
    nariz.add(deitarParaAFrente(criarPeca(obterGeometria('narizArrebitado', () => criarPiramide(0.034, 0.028, 0.1)), materialDaPele), 0.55));
  } else if (tipoDoNariz === 'triangulo') {
    // Cunha: prisma de 3 lados com a ponta para baixo
    nariz.add(criarPeca(obterGeometria('narizTriangulo', () => criarPecaPorAneis([
      { y: 0, pontos: [[-0.045, 0.0], [0.045, 0.0], [0, 0.045]], luz: 0.85 },
      { y: 0.06, pontos: [[-0.02, 0.0], [0.02, 0.0], [0, 0.015]], luz: 1.1 },
    ])), materialDaPele, 0, -0.03, 0));
  } else if (tipoDoNariz === 'largo') {
    nariz.add(criarPeca(obterGeometria('narizLargo', () => criarPecaPorAneis([
      { y: -0.035, pontos: anelChanfrado(0.06, 0.035, 0.015, 0, 0.02), luz: 0.85 },
      { y: 0.03, pontos: anelChanfrado(0.025, 0.015, 0.006, 0, 0.005), luz: 1.1 },
    ])), materialDaPele));
  } else if (tipoDoNariz === 'batata') {
    nariz.add(criarPeca(obterGeometria('narizBatata', () => criarPecaPorAneis([
      { y: -0.04, pontos: anelRedondo(6, 0.03, 0.025).map(([x, z]) => [x, z + 0.02]), luz: 0.8 },
      { y: -0.01, pontos: anelRedondo(6, 0.055, 0.05).map(([x, z]) => [x, z + 0.03]), luz: 1 },
      { y: 0.03, pontos: anelRedondo(6, 0.03, 0.025).map(([x, z]) => [x, z + 0.015]), luz: 1.1 },
    ])), materialDaPele));
  } else if (tipoDoNariz === 'reto') {
    // Ponte comprida e fina
    nariz.add(criarPeca(obterGeometria('narizReto', () => criarPecaPorAneis([
      { y: -0.03, pontos: anelChanfrado(0.022, 0.03, 0.008, 0, 0.022), luz: 0.85 },
      { y: 0.09, pontos: anelChanfrado(0.012, 0.012, 0.004, 0, 0.008), luz: 1.1 },
    ])), materialDaPele));
  } else if (tipoDoNariz === 'focinho') {
    // Focinho comprido demais: o charme "estranho-fofo" do GDD 2.1
    const focinho = criarPeca(obterGeometria('focinho', () => criarPecaPorAneis([
      { y: 0, pontos: anelChanfrado(0.065, 0.045, 0.015), luz: 0.85 },
      { y: 0.18, pontos: anelChanfrado(0.055, 0.04, 0.015), luz: 1.1 },
    ])), materialDaPele);
    deitarParaAFrente(focinho);
    const ponta = criarPeca(obterGeometria('pontaDoFocinho', () => criarPiramide(0.035, 0.02, 0.025)), obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes), 0, 0.02, 0.18);
    deitarParaAFrente(ponta);
    nariz.add(focinho, ponta);
  }
  grupo.add(colocarNoRosto(nariz, formato, 0, altura, 0));

  // Sombra suave e narinas desenhadas embaixo do nariz 3D
  if (!opcoes.materialUnico) {
    const tamanho = 0.1 * escala;
    grupo.add(colocarNoRosto(criarDesenho(obterTexturaDoNariz('sombra'), opcoes, tamanho, tamanho), formato, 0, altura - 0.01));
  }
}

function adicionarBoca(grupo, tipoDaBoca, formato, opcoes, ajuste) {
  const escala = converterTamanho(ajuste);
  const altura = ALTURA_DA_BOCA + VARIACAO_DA_ALTURA * ajuste.altura;
  const boca = criarDesenho(obterTexturaDaBoca(tipoDaBoca), opcoes, LARGURA_DA_BOCA * escala, LARGURA_DA_BOCA * 0.5 * escala);
  grupo.add(colocarNoRosto(boca, formato, 0, altura));
}

// ---------- Orelhas (polígonos-folha, sem espessura) ----------
// Contornos no plano x (para fora) / y (para cima), da orelha DIREITA; a esquerda é espelhada.
const CONTORNOS_DAS_ORELHAS = {
  humana: [[0, -0.07], [0.05, -0.06], [0.08, -0.01], [0.08, 0.06], [0.05, 0.1], [0.01, 0.1], [-0.01, 0.04], [-0.01, -0.03]],
  pontuda: [[0, -0.06], [0.06, -0.04], [0.13, 0.08], [0.22, 0.2], [0.08, 0.1], [0.02, 0.09], [-0.01, 0.03]],
  caida: [[0, 0.06], [0.06, 0.04], [0.1, -0.06], [0.09, -0.2], [0.04, -0.24], [-0.01, -0.18], [-0.02, -0.02]],
  felina: [[-0.09, 0], [0.09, 0], [0.04, 0.12], [0.0, 0.2], [-0.04, 0.12]],
  urso: [[-0.07, 0], [0.07, 0], [0.085, 0.06], [0.06, 0.12], [0, 0.145], [-0.06, 0.12], [-0.085, 0.06]],
};

function obterGeometriaDaOrelha(tipo) {
  return obterGeometria('orelha-' + tipo, () => criarFolha(CONTORNOS_DAS_ORELHAS[tipo].map(([x, y]) => [x, y, 0]), 0.95, 0.8));
}

function adicionarOrelhas(grupo, tipoDasOrelhas, formato, materialDaPele, opcoes, ajuste) {
  const escala = converterTamanho(ajuste);
  const altura = ALTURA_DAS_ORELHAS + VARIACAO_DA_ALTURA_DAS_ORELHAS * ajuste.altura;
  const topo = formato.perfil[formato.perfil.length - 1][1];
  const ponto = new THREE.Vector3();

  for (const lado of [-1, 1]) {
    const orelha = new THREE.Group();

    if (tipoDasOrelhas === 'felinas' || tipoDasOrelhas === 'ursinho') {
      // Orelhas de bicho no alto da cabeça (por cima do cabelo), viradas para a frente
      const ehFelina = tipoDasOrelhas === 'felinas';
      calcularPontoNaCabeca(formato, topo * 0.72 + VARIACAO_DA_ALTURA_DAS_ORELHAS * ajuste.altura * 0.5, lado * (ehFelina ? 0.6 : 0.8), 1.1, ponto);
      orelha.position.copy(ponto);
      orelha.rotation.z = -lado * 0.35; // inclinadas para fora
      orelha.add(criarPeca(obterGeometriaDaOrelha(ehFelina ? 'felina' : 'urso'), materialDaPele));
      if (!opcoes.materialUnico) {
        const desenho = criarDesenho(obterTexturaDaOrelha(ehFelina ? 'triangulo' : 'redonda'), opcoes, ehFelina ? 0.13 : 0.12, ehFelina ? 0.18 : 0.13);
        desenho.position.set(0, ehFelina ? 0.08 : 0.07, 0.004);
        orelha.add(desenho);
      }
    } else {
      // Orelhas dos lados da cabeça: folha saindo da lateral, virada um pouco para a frente
      calcularPontoNaCabeca(formato, altura, lado * Math.PI / 2, 1, ponto);
      orelha.position.copy(ponto);
      orelha.scale.x = lado; // espelha a orelha da esquerda
      const contornos = { redondas: 'humana', pequenas: 'humana', abano: 'humana', pontudas: 'pontuda', caidas: 'caida' };
      const tamanhosHumanos = { pequenas: 0.72, abano: 1.2 };
      const viradas = { abano: 1.0, caidas: 0.25 };
      const folha = new THREE.Group();
      folha.add(criarPeca(obterGeometriaDaOrelha(contornos[tipoDasOrelhas] || 'humana'), materialDaPele));
      folha.scale.setScalar(tamanhosHumanos[tipoDasOrelhas] || 1);
      if (!opcoes.materialUnico && tipoDasOrelhas !== 'caidas') {
        const desenho = criarDesenho(
          obterTexturaDaOrelha(tipoDasOrelhas === 'pontudas' ? 'triangulo' : 'humana'), opcoes,
          tipoDasOrelhas === 'pontudas' ? 0.09 : 0.08, tipoDasOrelhas === 'pontudas' ? 0.2 : 0.15
        );
        desenho.position.set(tipoDasOrelhas === 'pontudas' ? 0.08 : 0.035, tipoDasOrelhas === 'pontudas' ? 0.06 : 0.015, 0.003);
        if (tipoDasOrelhas === 'pontudas') desenho.rotation.z = -0.75;
        folha.add(desenho);
      }
      // A folha nasce de frente (+z); gira para apontar para fora, e um pouco de volta para a frente
      folha.rotation.y = Math.PI / 2 - (viradas[tipoDasOrelhas] ?? 0.55);
      orelha.add(folha);
    }

    orelha.scale.multiplyScalar(escala);
    grupo.add(orelha);
  }
}

// ======================================================================
// Cabelo (MODELAGEM.md 3): mechas-folha em camadas cobrindo a cabeça inteira,
// do topo até a nuca, com costeletas na frente das orelhas e franja na testa.
// ======================================================================

const FOLGA_DA_CASCA = 1.045; // casca de cabelo por baixo das mechas, um pouco maior que a cabeça
const FOLGA_DAS_MECHAS = 1.06;
const CENTRO_DA_CABECA = new THREE.Vector3(0, -0.05, 0);
const PARA_BAIXO = new THREE.Vector3(0, -1, 0);
const PARA_TRAS = new THREE.Vector3(0, 0, -1);

// Altura da linha do cabelo em cada ângulo: alta na testa, acima das orelhas nos lados,
// e descendo até a nuca atrás.
const LINHA_DO_CABELO_NA_TESTA = 0.19;
const LINHA_DO_CABELO_NOS_LADOS = 0.08; // logo acima das orelhas
const LINHA_DO_CABELO_NA_NUCA = -0.24;

function medirLinhaDoCabelo(angulo) {
  const frente = Math.cos(angulo); // 1 na frente, -1 atrás
  return frente > 0
    ? LINHA_DO_CABELO_NOS_LADOS + (LINHA_DO_CABELO_NA_TESTA - LINHA_DO_CABELO_NOS_LADOS) * frente
    : LINHA_DO_CABELO_NOS_LADOS + (LINHA_DO_CABELO_NA_NUCA - LINHA_DO_CABELO_NOS_LADOS) * -frente;
}

// Casca: cobre o couro cabeludo inteiro por baixo das mechas (sem buracos entre elas)
function criarCascaDoCabelo(formato, luz) {
  const topo = formato.perfil[formato.perfil.length - 1][1];
  // Os anéis seguem as mesmas alturas do perfil da cabeça: assim a casca acompanha a curva
  // e a pele não aparece entre um anel e outro
  const alturas = [LINHA_DO_CABELO_NA_NUCA - 0.02];
  for (const [, altura] of formato.perfil) {
    if (altura > alturas[0] + 0.03 && altura < topo - 0.001) alturas.push(altura);
  }
  const ponto = new THREE.Vector3();
  const aneis = alturas.map((alturaDoAnel, indice) => ({
    luz: luz * (0.75 + 0.3 * (indice / alturas.length)),
    pontos: anelRedondo(formato.lados, 1, 1).map(([seno, cosseno]) => {
      const angulo = Math.atan2(seno, cosseno);
      const altura = Math.max(alturaDoAnel, medirLinhaDoCabelo(angulo));
      calcularPontoNaCabeca(formato, altura, angulo, FOLGA_DA_CASCA, ponto);
      return [ponto.x, ponto.y, ponto.z];
    }),
  }));
  aneis.push({ luz: luz * 1.05, pontos: [[0, topo * FOLGA_DA_CASCA, 0]] });
  return criarPecaPorAneis3D(aneis, { fecharEmbaixo: false });
}

// Penteados: fileiras de mechas. Cada fileira: altura onde nascem, ângulos (de onde até onde
// em volta da cabeça), quantas mechas, comprimento, largura, para onde apontam e curva.
// direcao: 'baixo' (caindo), 'tras' (penteada para trás), 'fora' (espetada) ou 'cima'.
const COBERTURA = (comprimento, curva = 0.25) => [
  { altura: 'coroa', de: 0, ate: 360, quantidade: 6, comprimento: comprimento * 1.1, largura: 0.16, direcao: 'baixo', curva },
  { altura: 0.24, de: 40, ate: 320, quantidade: 8, comprimento, largura: 0.15, direcao: 'baixo', curva },
  { altura: 0.06, de: 115, ate: 245, quantidade: 5, comprimento, largura: 0.15, direcao: 'baixo', curva },
  { altura: -0.1, de: 120, ate: 240, quantidade: 5, comprimento: comprimento * 0.8, largura: 0.13, direcao: 'baixo', curva: curva * 0.5 },
];
const COSTELETAS = (comprimento = 0.15) => [
  { altura: 0.06, angulos: [68, -68], comprimento, largura: 0.06, direcao: 'baixo', curva: 0.05 },
];
const FRANJA = (comprimento, quantidade = 4, abertura = 38) => [
  { altura: 0.26, de: -abertura, ate: abertura, quantidade, comprimento, largura: 0.11, direcao: 'baixo', curva: 0.12, incluirFim: true },
];

const PENTEADOS = {
  curto: [...COBERTURA(0.15, 0.18), ...FRANJA(0.11), ...COSTELETAS(0.12)],
  tigela: [...COBERTURA(0.2, 0.05), ...FRANJA(0.13, 5, 42), ...COSTELETAS(0.13)],
  franja: [...COBERTURA(0.18), ...FRANJA(0.17, 5, 45), ...COSTELETAS()],
  topete: [
    ...COBERTURA(0.17),
    { altura: 0.3, de: -30, ate: 30, quantidade: 3, comprimento: 0.24, largura: 0.13, direcao: 'cima', curva: -0.3, incluirFim: true },
    ...COSTELETAS(),
  ],
  espetado: [
    { altura: 'coroa', de: 0, ate: 360, quantidade: 6, comprimento: 0.3, largura: 0.15, direcao: 'fora', levantar: 0.75, curva: -0.1 },
    { altura: 0.22, de: 40, ate: 320, quantidade: 8, comprimento: 0.28, largura: 0.14, direcao: 'fora', levantar: 0.45, curva: -0.1 },
    { altura: 0.04, de: 75, ate: 285, quantidade: 7, comprimento: 0.24, largura: 0.13, direcao: 'fora', levantar: 0.25, curva: -0.05 },
    { altura: -0.1, de: 120, ate: 240, quantidade: 5, comprimento: 0.16, largura: 0.12, direcao: 'baixo', curva: 0.2 },
    ...FRANJA(0.16, 3, 30),
    ...COSTELETAS(0.17),
  ],
  moicano: [
    // Laterais raspadas (só a casca escura) e uma crista de mechas em pé no meio
    { altura: 0.26, angulos: [0], comprimento: 0.24, largura: 0.14, direcao: 'cima', curva: -0.2 },
    { altura: 'coroa', angulos: [0, 180], comprimento: 0.3, largura: 0.15, direcao: 'cima', curva: -0.15 },
    { altura: 0.24, angulos: [180], comprimento: 0.28, largura: 0.15, direcao: 'cima', levantar: 0.6, curva: -0.1 },
    { altura: 0.02, angulos: [180], comprimento: 0.22, largura: 0.14, direcao: 'fora', levantar: 0.4, curva: 0 },
    ...COSTELETAS(0.1),
  ],
  rabo: [
    ...COBERTURA(0.15, 0.1),
    ...FRANJA(0.12, 3, 28),
    ...COSTELETAS(),
    // Rabo de cavalo: feixe de mechas longas saindo da nuca
    { altura: 0.12, angulos: [168, 180, 192], comprimento: 0.42, largura: 0.1, direcao: 'baixo', levantar: -0.1, curva: 0.35 },
  ],
  coque: [...COBERTURA(0.14, 0.1), ...FRANJA(0.11, 3, 28), ...COSTELETAS()],
  chiquinhas: [
    ...COBERTURA(0.15, 0.12),
    ...FRANJA(0.13),
    ...COSTELETAS(),
    { altura: 0.16, angulos: [82, 95, 108, -82, -95, -108], comprimento: 0.32, largura: 0.1, direcao: 'fora', levantar: -0.35, curva: 0.25 },
  ],
  longo: [
    ...COBERTURA(0.22, 0.2),
    { altura: 0.0, de: 75, ate: 285, quantidade: 8, comprimento: 0.45, largura: 0.15, direcao: 'baixo', curva: 0.08 },
    ...FRANJA(0.16, 5, 45),
    ...COSTELETAS(0.3),
  ],
};

const direcaoDaMecha = new THREE.Vector3();
const paraForaDaMecha = new THREE.Vector3();
const baseDaMecha = new THREE.Vector3();
const tangente = new THREE.Vector3();

// Para onde a mecha aponta, a partir de onde nasce
function calcularDirecaoDaMecha(fileira, angulo) {
  paraForaDaMecha.copy(baseDaMecha).sub(CENTRO_DA_CABECA).normalize();
  const levantar = fileira.levantar ?? 0;
  if (fileira.direcao === 'cima') {
    direcaoDaMecha.set(0, 1, 0).addScaledVector(paraForaDaMecha, 0.35).addScaledVector(PARA_TRAS, 0.25);
  } else if (fileira.direcao === 'fora') {
    direcaoDaMecha.copy(paraForaDaMecha).addScaledVector(PARA_BAIXO, -levantar * 0.5);
  } else {
    // 'baixo' e 'tras': desliza pela cabeça (tangente), caindo ou indo para trás
    const referencia = fileira.direcao === 'tras' ? PARA_TRAS : PARA_BAIXO;
    tangente.copy(referencia).addScaledVector(paraForaDaMecha, -paraForaDaMecha.dot(referencia));
    if (tangente.lengthSq() < 0.02) tangente.set(Math.sin(angulo), 0, Math.cos(angulo)); // no topo: para fora
    direcaoDaMecha.copy(tangente.normalize()).addScaledVector(paraForaDaMecha, levantar);
  }
  return direcaoDaMecha.normalize();
}

function criarGeometriaDoPenteado(formato, tipoDoCabelo) {
  const construtor = criarConstrutorDeMechas();
  const topo = formato.perfil[formato.perfil.length - 1][1];
  for (const fileira of PENTEADOS[tipoDoCabelo]) {
    const altura = fileira.altura === 'coroa' ? topo * 0.82 : fileira.altura;
    let angulos = fileira.angulos;
    if (!angulos) {
      angulos = [];
      const passos = fileira.incluirFim ? fileira.quantidade - 1 : fileira.quantidade;
      for (let i = 0; i < fileira.quantidade; i++) angulos.push(fileira.de + ((fileira.ate - fileira.de) * i) / Math.max(passos, 1));
    }
    for (const anguloEmGraus of angulos) {
      const angulo = (anguloEmGraus * Math.PI) / 180;
      calcularPontoNaCabeca(formato, altura, angulo, FOLGA_DAS_MECHAS, baseDaMecha);
      const direcao = calcularDirecaoDaMecha(fileira, angulo);
      criarMecha(construtor, baseDaMecha, direcao, paraForaDaMecha, fileira.comprimento, fileira.largura, fileira.curva ?? 0.2);
    }
  }
  return construtor.criarGeometria();
}

function adicionarCabelo(grupo, tipoDoCabelo, formato, opcoes) {
  if (tipoDoCabelo === 'careca' || !PENTEADOS[tipoDoCabelo]) return;
  const material = obterMaterial(COR_DO_CABELO, opcoes);
  // Moicano: laterais raspadas, casca bem mais escura
  const luzDaCasca = tipoDoCabelo === 'moicano' ? 0.45 : 0.9;
  grupo.add(new THREE.Mesh(obterGeometria('casca-' + formato.id + '-' + luzDaCasca, () => criarCascaDoCabelo(formato, luzDaCasca)), material));
  grupo.add(new THREE.Mesh(obterGeometria('penteado-' + formato.id + '-' + tipoDoCabelo, () => criarGeometriaDoPenteado(formato, tipoDoCabelo)), material));

  if (tipoDoCabelo === 'coque') {
    // Coque facetado no alto da nuca
    const topo = formato.perfil[formato.perfil.length - 1][1];
    const ponto = calcularPontoNaCabeca(formato, topo * 0.68, Math.PI, FOLGA_DA_CASCA);
    const coque = new THREE.Mesh(obterGeometria('coque', () => criarPecaPorAneis([
      { y: -0.09, pontos: anelRedondo(6, 0.07, 0.07), luz: 0.7 },
      { y: 0.0, pontos: anelRedondo(6, 0.13, 0.12), luz: 0.95 },
      { y: 0.1, pontos: anelRedondo(6, 0.08, 0.08), luz: 1.1 },
    ])), material);
    coque.position.set(0, ponto.y + 0.04, ponto.z - 0.06);
    coque.rotation.x = -0.5;
    grupo.add(coque);
  }
}

// Remove as peças antigas. Geometrias e materiais ficam guardados para reaproveitar.
function esvaziarGrupo(grupo) {
  while (grupo.children.length > 0) grupo.remove(grupo.children[0]);
}
