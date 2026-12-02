// Monta o boneco do personagem a partir da aparência escolhida.
// Usado no tanque do menu, na criação de personagem e no HUB.
//
// Estilo (GDD 2.1): personagem de campo de RPG de PS1. Blocos e cilindros de poucos lados,
// com quinas visíveis, uma cor chapada por parte do corpo e nenhuma textura.
// Proporções meio chibi e atléticas: cabeça grande, mãos e pés grandes, braços grossos,
// ombros largos e cintura fina.
//
// O corpo é montado como um esqueleto de juntas (quadril, joelhos, ombros, cotovelos),
// para a animação dobrar cada parte no lugar certo (ver animacaoDoPersonagem.js).
//
// Marca registrada (GDD 2): linha de costura no meio dos antebraços e das panturrilhas.
// As mãos são peças separadas, encaixadas no fim do antebraço, porque viram armas.
import * as THREE from 'three';
import { criarMaterialCurvado } from './curvatura.js';
import { completarAparencia, obterCorDaPele } from './aparencia.js';

const COR_DA_CAMISA = 0x2b2840;
const COR_DO_CINTO = 0x5a3a22;
const COR_DO_SHORT = 0x3a2a22;
const COR_DAS_BOTAS = 0x1a1418;
const COR_DA_SOLA = 0x6a4a30;
const COR_DO_CABELO = 0x9a2860;
const COR_DOS_DETALHES_DO_ROSTO = 0x1a1020;
const COR_DA_COSTURA = 0x2a1418;
const COR_BRANCA_DOS_OLHOS = 0xf4f0e8;
const COR_DO_BRILHO_DOS_OLHOS = 0xc8ff5c;
const COR_DO_DENTRO_DA_BOCA = 0x5a0f1e;

// Medidas do corpo (em metros, com os pés em y = 0)
// Chibi: a cabeça ocupa quase metade da altura; pernas e tronco curtos.
export const ALTURA_DO_QUADRIL = 0.55;
export const COMPRIMENTO_DA_COXA = 0.19;
export const COMPRIMENTO_DA_CANELA = 0.2;
const ALTURA_DO_OMBRO_NO_TRONCO = 0.3; // medida a partir do quadril
const LARGURA_DOS_OMBROS = 0.3; // distância do centro até cada ombro
const COMPRIMENTO_DO_BRACO = 0.19;
const COMPRIMENTO_DO_ANTEBRACO = 0.18;
const ALTURA_DA_CABECA_NO_TRONCO = 0.8;
const ESCALA_DA_CABECA = 1; // cabeça em tamanho cheio (~0.8 m de altura)

// Formatos de cabeça: perfil [raio, altura] do queixo ao topo, número de lados e largura.
// Poucos lados = quinas bem visíveis.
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

// Guarda o nome de cada formato dentro dele (usado para guardar a geometria do cabelo de cada um)
function prepararFormatosDaCabeca(formatos) {
  for (const [idDoFormato, formato] of Object.entries(formatos)) {
    formato.id = idDoFormato;
  }
  return formatos;
}

// ---------- Geometrias e materiais reaproveitados ----------
// Cada forma é criada uma vez só e guardada aqui, mesmo que existam vários bonecos.

const geometriasGuardadas = new Map();
const materiaisGuardados = new Map();

function obterGeometria(nome, criarGeometria) {
  if (!geometriasGuardadas.has(nome)) geometriasGuardadas.set(nome, criarGeometria());
  return geometriasGuardadas.get(nome);
}

// opcoes: { usarCurvatura, materialUnico }. materialUnico pinta tudo de uma cor só (silhueta).
function obterMaterial(cor, opcoes, corDoBrilho = 0x000000) {
  if (opcoes.materialUnico) return opcoes.materialUnico;
  const chave = cor + '|' + corDoBrilho + '|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    // flatShading: cada face com uma cor só, deixando as quinas bem visíveis
    const configuracao = { color: cor, emissive: corDoBrilho, flatShading: true, side: THREE.DoubleSide };
    materiaisGuardados.set(
      chave,
      opcoes.usarCurvatura ? criarMaterialCurvado(configuracao) : new THREE.MeshLambertMaterial(configuracao)
    );
  }
  return materiaisGuardados.get(chave);
}

function criarPeca(geometria, material, posicaoX, posicaoY, posicaoZ) {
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

// Bloco afunilado de 4 lados (topo e base com larguras diferentes), com quinas retas
function criarGeometriaDeBloco(larguraDoTopo, larguraDaBase, altura, profundidadeRelativa) {
  // Um cilindro de 4 lados girado 45° vira um bloco; depois é achatado na profundidade
  const geometria = new THREE.CylinderGeometry(
    larguraDoTopo / Math.SQRT2, larguraDaBase / Math.SQRT2, altura, 4, 1
  );
  geometria.rotateY(Math.PI / 4);
  geometria.scale(1, 1, profundidadeRelativa);
  return geometria;
}

// ---------- Corpo inteiro ----------

// Apaga o que houver no grupo e monta o personagem nele, com os pés em y = 0.
// Devolve as juntas (para a animação) e os encaixes das mãos (para trocar por armas).
export function montarPersonagem(grupo, aparencia, opcoes = {}) {
  esvaziarGrupo(grupo);
  const aparenciaCompleta = completarAparencia(aparencia);
  const materialDaPele = obterMaterial(obterCorDaPele(aparenciaCompleta.corDaPele), opcoes);
  const materialDaCamisa = obterMaterial(COR_DA_CAMISA, opcoes);
  const materialDoCinto = obterMaterial(COR_DO_CINTO, opcoes);
  const materialDoShort = obterMaterial(COR_DO_SHORT, opcoes);
  const materialDasBotas = obterMaterial(COR_DAS_BOTAS, opcoes);
  const materialDaSola = obterMaterial(COR_DA_SOLA, opcoes);
  const materialDaCostura = obterMaterial(COR_DA_COSTURA, opcoes);

  // Quadril: raiz do esqueleto. Pernas e tronco saem dele.
  const quadril = criarJunta(0, ALTURA_DO_QUADRIL, 0);
  grupo.add(quadril);
  const geometriaDaBacia = obterGeometria('bacia', () => criarGeometriaDeBloco(0.38, 0.34, 0.15, 0.72));
  quadril.add(criarPeca(geometriaDaBacia, materialDoShort, 0, 0.0, 0));

  // ----- Pernas -----
  const geometriaDaCoxa = obterGeometria('coxa', () => new THREE.CylinderGeometry(0.13, 0.11, COMPRIMENTO_DA_COXA, 6));
  const geometriaDaCanela = obterGeometria('canela', () => new THREE.CylinderGeometry(0.105, 0.085, COMPRIMENTO_DA_CANELA, 6));
  const geometriaDaBota = obterGeometria('bota', () => criarGeometriaDeBloco(0.2, 0.25, 0.14, 1.75));
  const geometriaDaSola = obterGeometria('sola', () => new THREE.BoxGeometry(0.27, 0.045, 0.44));
  const pernas = [];
  const joelhos = [];
  const tornozelos = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.105, -0.04, 0);
    perna.add(criarPeca(geometriaDaCoxa, materialDoShort, 0, -COMPRIMENTO_DA_COXA / 2, 0));

    const joelho = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    joelho.add(criarPeca(geometriaDaCanela, materialDaPele, 0, -COMPRIMENTO_DA_CANELA / 2, 0));
    joelho.add(criarCostura(0.097, materialDaCostura, 0, -COMPRIMENTO_DA_CANELA / 2, 0));

    // Pé grande: bota em bloco com sola mais clara, um pouco para a frente
    const tornozelo = criarJunta(0, -COMPRIMENTO_DA_CANELA, 0);
    tornozelo.add(criarPeca(geometriaDaBota, materialDasBotas, 0, -0.05, 0.06));
    tornozelo.add(criarPeca(geometriaDaSola, materialDaSola, 0, -0.1, 0.07));
    joelho.add(tornozelo);

    perna.add(joelho);
    quadril.add(perna);
    pernas.push(perna);
    joelhos.push(joelho);
    tornozelos.push(tornozelo);
  }

  // ----- Tronco: peito largo e cintura fina (forma de V) -----
  const tronco = criarJunta(0, 0.06, 0);
  quadril.add(tronco);
  const geometriaDoPeito = obterGeometria('peito', () => criarGeometriaDeBloco(0.54, 0.34, 0.34, 0.66));
  const peito = criarPeca(geometriaDoPeito, materialDaCamisa, 0, 0.17, 0);
  tronco.add(peito);
  const geometriaDoCinto = obterGeometria('cinto', () => criarGeometriaDeBloco(0.36, 0.36, 0.06, 0.72));
  tronco.add(criarPeca(geometriaDoCinto, materialDoCinto, 0, 0.0, 0));

  const geometriaDoPescoco = obterGeometria('pescoco', () => new THREE.CylinderGeometry(0.08, 0.09, 0.1, 6));
  tronco.add(criarPeca(geometriaDoPescoco, materialDaPele, 0, 0.38, 0));

  const cabeca = criarJunta(0, ALTURA_DA_CABECA_NO_TRONCO, 0);
  cabeca.scale.setScalar(ESCALA_DA_CABECA);
  montarCabeca(cabeca, aparenciaCompleta, opcoes);
  tronco.add(cabeca);

  // ----- Braços grossos -----
  const geometriaDoDeltoide = obterGeometria('deltoide', () => new THREE.BoxGeometry(0.18, 0.16, 0.18));
  const geometriaDoBraco = obterGeometria('braco', () => new THREE.CylinderGeometry(0.09, 0.08, COMPRIMENTO_DO_BRACO, 5));
  const geometriaDoAntebraco = obterGeometria('antebraco', () => new THREE.CylinderGeometry(0.085, 0.1, COMPRIMENTO_DO_ANTEBRACO, 5));
  const geometriaDaMao = obterGeometria('mao', () => new THREE.BoxGeometry(0.21, 0.21, 0.18));
  const geometriaDoPolegar = obterGeometria('polegar', () => new THREE.BoxGeometry(0.07, 0.11, 0.07));
  const ombros = [];
  const cotovelos = [];
  const encaixesDasMaos = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJunta(lado * LARGURA_DOS_OMBROS, ALTURA_DO_OMBRO_NO_TRONCO, 0);
    ombro.add(criarPeca(geometriaDoDeltoide, materialDaPele, 0, 0, 0));
    ombro.add(criarPeca(geometriaDoBraco, materialDaPele, 0, -COMPRIMENTO_DO_BRACO / 2, 0));

    const cotovelo = criarJunta(0, -COMPRIMENTO_DO_BRACO, 0);
    cotovelo.add(criarPeca(geometriaDoAntebraco, materialDaPele, 0, -COMPRIMENTO_DO_ANTEBRACO / 2, 0));
    cotovelo.add(criarCostura(0.093, materialDaCostura, 0, -COMPRIMENTO_DO_ANTEBRACO / 2, 0));

    // Encaixe da mão: tudo o que estiver aqui dentro pode ser trocado por uma arma
    const encaixeDaMao = criarJunta(0, -COMPRIMENTO_DO_ANTEBRACO, 0);
    const mao = new THREE.Group();
    mao.add(criarPeca(geometriaDaMao, materialDaPele, 0, -0.1, 0.01));
    mao.add(criarPeca(geometriaDoPolegar, materialDaPele, lado * -0.1, -0.06, 0.09));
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

// Linha de costura: anel escuro em volta do membro, com pontinhos atravessados
function criarCostura(raioDoMembro, material, posicaoX, posicaoY, posicaoZ) {
  const costura = new THREE.Group();
  costura.position.set(posicaoX, posicaoY, posicaoZ);

  const geometriaDoAnel = obterGeometria('anelDaCostura', () => new THREE.CylinderGeometry(1, 1, 1, 8, 1, true));
  const anel = new THREE.Mesh(geometriaDoAnel, material);
  anel.scale.set(raioDoMembro * 1.12, 0.02, raioDoMembro * 1.12);
  costura.add(anel);

  const geometriaDoPonto = obterGeometria('pontoDaCostura', () => new THREE.BoxGeometry(0.016, 0.065, 0.016));
  const QUANTIDADE_DE_PONTOS = 6;
  for (let i = 0; i < QUANTIDADE_DE_PONTOS; i++) {
    const angulo = (i / QUANTIDADE_DE_PONTOS) * Math.PI * 2;
    const ponto = new THREE.Mesh(geometriaDoPonto, material);
    ponto.position.set(Math.sin(angulo) * raioDoMembro * 1.1, 0, Math.cos(angulo) * raioDoMembro * 1.1);
    costura.add(ponto);
  }
  return costura;
}

// ---------- Cabeça ----------
//
// Estilo de cabeça de personagem de campo de PS1: um sólido de poucos lados (4, 6 ou 8)
// girado para ter uma FACE RETA na frente. O rosto (olhos, sobrancelhas, boca) é feito de
// polígonos planos colados nessa face, e o nariz é uma cunha ou pirâmide.
//
// Cada formato é um perfil (raio, altura) girado em volta do eixo vertical,
// do queixo (embaixo) até o topo. escalaX alarga ou estreita a cabeça.

// Monta só a cabeça (com rosto e cabelo) centrada na origem do grupo.
// Também usada pelas miniaturas da criação de personagem.
export function montarCabeca(grupo, aparencia, opcoes = {}) {
  esvaziarGrupo(grupo);
  const aparenciaCompleta = completarAparencia(aparencia);
  const formato = FORMATOS_DA_CABECA[aparenciaCompleta.formatoDaCabeca];
  const materialDaPele = obterMaterial(obterCorDaPele(aparenciaCompleta.corDaPele), opcoes);

  // Tudo da cabeça fica neste grupo, que estica junto com a escalaX do formato
  const formaDaCabeca = new THREE.Group();
  formaDaCabeca.scale.x = formato.escalaX;
  grupo.add(formaDaCabeca);

  const geometriaDaCabeca = obterGeometria('cabeca-' + aparenciaCompleta.formatoDaCabeca, () =>
    new THREE.LatheGeometry(
      formato.perfil.map(([raio, altura]) => new THREE.Vector2(raio, altura)),
      formato.lados,
      Math.PI / formato.lados // gira meia face: assim uma face reta fica virada para a frente
    )
  );
  formaDaCabeca.add(new THREE.Mesh(geometriaDaCabeca, materialDaPele));

  adicionarOlhos(formaDaCabeca, aparenciaCompleta.olhos, formato, opcoes);
  adicionarSobrancelhas(formaDaCabeca, aparenciaCompleta.sobrancelha, formato, opcoes);
  adicionarNariz(formaDaCabeca, aparenciaCompleta.nariz, formato, materialDaPele, opcoes);
  adicionarBoca(formaDaCabeca, aparenciaCompleta.boca, formato, opcoes);
  adicionarCabelo(formaDaCabeca, aparenciaCompleta.cabelo, formato, opcoes);
}

// Altura das partes do rosto (em relação ao centro da cabeça)
const ALTURA_DOS_OLHOS = 0.03;
const ALTURA_DAS_SOBRANCELHAS = 0.115;
const ALTURA_DO_NARIZ = -0.06;
const ALTURA_DA_BOCA = -0.17;
const DISTANCIA_DOS_OLHOS_AO_CENTRO = 0.11;
// Detalhes do rosto grandes e bem marcados, como nos modelos de PS1
const ESCALA_DOS_OLHOS_E_SOBRANCELHAS = 1.5;
const ESCALA_DA_BOCA = 1.5;
const ESCALA_DO_NARIZ = 1.25;
const AFASTAMENTO_DO_ROSTO = 0.006; // descola um pouco as peças planas da pele

// Raio do perfil na altura pedida (interpolando entre os pontos do perfil)
// e a inclinação da face da frente nessa altura.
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

// Polígono plano (de frente para +z) a partir de uma lista de pontos [x, y].
// Aceita vários polígonos de uma vez (ex.: sobrancelha cortada em duas partes).
function obterFormaPlana(nome, ...listasDePontos) {
  return obterGeometria('plano-' + nome, () =>
    new THREE.ShapeGeometry(
      listasDePontos.map((pontos) => new THREE.Shape(pontos.map(([x, y]) => new THREE.Vector2(x, y))))
    )
  );
}

function criarPlano(nome, material, pontos, posicaoX = 0, posicaoY = 0, posicaoZ = 0) {
  const plano = new THREE.Mesh(obterFormaPlana(nome, pontos), material);
  plano.position.set(posicaoX, posicaoY, posicaoZ);
  return plano;
}

// Os desenhos são feitos para o olho/sobrancelha DIREITO da tela (x positivo, "fora" = +x).
// O outro lado é espelhado.
function adicionarOlhos(grupo, tipoDosOlhos, formato, opcoes) {
  const preto = obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes);
  const branco = obterMaterial(COR_BRANCA_DOS_OLHOS, opcoes);
  const brilhante = obterMaterial(COR_DO_BRILHO_DOS_OLHOS, opcoes, 0x7acc20);

  for (const lado of [-1, 1]) {
    const olho = new THREE.Group();
    olho.scale.set(lado * ESCALA_DOS_OLHOS_E_SOBRANCELHAS, ESCALA_DOS_OLHOS_E_SOBRANCELHAS, 1); // lado negativo espelha o olho da esquerda

    if (tipoDosOlhos === 'pontinhos') {
      olho.add(criarPlano('olhoPontinho', preto, [[-0.025, -0.025], [0.025, -0.025], [0.025, 0.025], [-0.025, 0.025]]));
    } else if (tipoDosOlhos === 'losango') {
      olho.add(criarPlano('olhoLosango', preto, [[0, -0.048], [0.036, 0], [0, 0.048], [-0.036, 0]]));
    } else if (tipoDosOlhos === 'grandes') {
      olho.add(criarPlano('olhoGrande', branco, [[-0.05, -0.045], [0.05, -0.04], [0.046, 0.05], [-0.046, 0.046]]));
      olho.add(criarPlano('pupilaQuadrada', preto, [[-0.022, -0.026], [0.022, -0.026], [0.022, 0.026], [-0.022, 0.026]], -0.01, -0.004, 0.002));
    } else if (tipoDosOlhos === 'amendoa') {
      olho.add(criarPlano('olhoAmendoa', branco, [[-0.062, -0.004], [-0.03, -0.03], [0.032, -0.028], [0.066, 0.012], [0.03, 0.036], [-0.03, 0.03]]));
      olho.add(criarPlano('pupilaLosango', preto, [[0, -0.026], [0.02, 0], [0, 0.026], [-0.02, 0]], -0.004, 0.002, 0.002));
    } else if (tipoDosOlhos === 'sonolentos') {
      olho.add(criarPlano('olhoSonolento', branco, [[-0.05, -0.018], [0.05, -0.018], [0.05, 0.008], [-0.05, 0.008]]));
      olho.add(criarPlano('palpebra', preto, [[-0.056, 0.004], [0.056, 0.004], [0.05, 0.028], [-0.05, 0.028]], 0, 0, 0.002));
      olho.add(criarPlano('pupilaBaixa', preto, [[-0.016, -0.018], [0.016, -0.018], [0.016, 0.006], [-0.016, 0.006]], -0.008, 0, 0.002));
    } else if (tipoDosOlhos === 'brilhantes') {
      olho.add(criarPlano('olhoBrilhante', brilhante, [[0, -0.052], [0.046, 0], [0, 0.052], [-0.046, 0]]));
    } else if (tipoDosOlhos === 'vazios') {
      olho.add(criarPlano('olhoVazio', branco, [[-0.045, -0.04], [0.045, -0.04], [0.045, 0.04], [-0.045, 0.04]]));
    } else if (tipoDosOlhos === 'bravos') {
      // Borda de cima descendo para o centro do rosto
      olho.add(criarPlano('olhoBravo', branco, [[-0.05, -0.03], [0.05, -0.03], [0.05, 0.04], [-0.05, 0.008]]));
      olho.add(criarPlano('pupilaBrava', preto, [[-0.02, -0.03], [0.014, -0.03], [0.014, 0.012], [-0.02, 0.0]], -0.012, 0, 0.002));
    } else if (tipoDosOlhos === 'fechados') {
      // Olhos fechados de alegria: um "^"
      olho.add(criarPlano('olhoFechado', preto, [[-0.05, -0.02], [0, 0.03], [0.05, -0.02], [0.04, -0.034], [0, 0.012], [-0.04, -0.034]]));
    }

    grupo.add(colocarNoRosto(olho, formato, lado * DISTANCIA_DOS_OLHOS_AO_CENTRO, ALTURA_DOS_OLHOS));
  }
}

function adicionarSobrancelhas(grupo, tipoDaSobrancelha, formato, opcoes) {
  const preto = obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes);

  // Monocelha: uma peça só, atravessando a testa
  if (tipoDaSobrancelha === 'monocelha') {
    const monocelha = criarPlano('monocelha', preto, [[-0.11, -0.006], [0, -0.016], [0.11, -0.006], [0.11, 0.022], [0, 0.012], [-0.11, 0.022]]);
    monocelha.scale.set(ESCALA_DOS_OLHOS_E_SOBRANCELHAS, ESCALA_DOS_OLHOS_E_SOBRANCELHAS, 1);
    grupo.add(colocarNoRosto(monocelha, formato, 0, ALTURA_DAS_SOBRANCELHAS));
    return;
  }

  // Desenhos da sobrancelha direita; x negativo é a ponta de dentro (perto do nariz)
  const desenhos = {
    finas: [[-0.05, -0.006], [0.05, -0.006], [0.05, 0.01], [-0.05, 0.01]],
    grossas: [[-0.055, -0.014], [0.055, -0.01], [0.055, 0.024], [-0.055, 0.022]],
    bravas: [[-0.05, -0.024], [0.056, 0.016], [0.056, 0.038], [-0.05, 0.0]],
    tristes: [[-0.05, 0.018], [0.056, -0.018], [0.056, 0.002], [-0.05, 0.04]],
    arqueadas: [[-0.056, -0.008], [0, 0.022], [0.056, -0.008], [0.056, 0.008], [0, 0.04], [-0.056, 0.008]],
    curtas: [[-0.022, -0.01], [0.026, -0.01], [0.026, 0.018], [-0.022, 0.018]],
  };

  for (const lado of [-1, 1]) {
    const suporte = new THREE.Group();
    suporte.scale.set(lado * ESCALA_DOS_OLHOS_E_SOBRANCELHAS, ESCALA_DOS_OLHOS_E_SOBRANCELHAS, 1);
    if (tipoDaSobrancelha === 'cortada') {
      // Sobrancelha com um corte no meio (visual punk)
      const geometria = obterFormaPlana(
        'sobrancelhaCortada',
        [[-0.05, -0.012], [-0.008, -0.01], [-0.008, 0.018], [-0.05, 0.016]],
        [[0.01, -0.008], [0.055, -0.006], [0.055, 0.02], [0.01, 0.02]]
      );
      suporte.add(new THREE.Mesh(geometria, preto));
    } else {
      suporte.add(criarPlano('sobrancelha-' + tipoDaSobrancelha, preto, desenhos[tipoDaSobrancelha]));
    }
    grupo.add(colocarNoRosto(suporte, formato, lado * DISTANCIA_DOS_OLHOS_AO_CENTRO, ALTURA_DAS_SOBRANCELHAS));
  }
}

function adicionarNariz(grupo, tipoDoNariz, formato, materialDaPele, opcoes) {
  const nariz = new THREE.Group();
  nariz.scale.setScalar(ESCALA_DO_NARIZ);
  const preto = obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes);

  // Pirâmide de 4 lados apontando para a frente
  function criarPiramide(nome, largura, comprimento, inclinacaoParaCima = 0) {
    const piramide = new THREE.Mesh(
      obterGeometria(nome, () => new THREE.ConeGeometry(largura, comprimento, 4)),
      materialDaPele
    );
    piramide.rotation.x = Math.PI / 2 - inclinacaoParaCima;
    piramide.position.z = comprimento / 2;
    return piramide;
  }

  if (tipoDoNariz === 'botao') {
    nariz.add(criarPiramide('narizBotao', 0.035, 0.05));
  } else if (tipoDoNariz === 'pontudo') {
    nariz.add(criarPiramide('narizPontudo', 0.042, 0.14));
  } else if (tipoDoNariz === 'arrebitado') {
    nariz.add(criarPiramide('narizArrebitado', 0.04, 0.1, 0.55));
  } else if (tipoDoNariz === 'triangulo') {
    // Cunha triangular: ponta para baixo, como um nariz desenhado com 3 linhas
    const cunha = new THREE.Mesh(
      obterGeometria('narizTriangulo', () => new THREE.CylinderGeometry(0.05, 0.05, 0.05, 3)),
      materialDaPele
    );
    cunha.rotation.x = Math.PI / 2; // deita o prisma: uma ponta do triângulo fica para baixo
    cunha.position.z = 0.012;
    nariz.add(cunha);
  } else if (tipoDoNariz === 'largo') {
    const bloco = new THREE.Mesh(
      obterGeometria('narizLargo', () => criarGeometriaDeBloco(0.05, 0.12, 0.07, 0.6)),
      materialDaPele
    );
    bloco.position.z = 0.02;
    nariz.add(bloco);
  } else if (tipoDoNariz === 'batata') {
    const batata = new THREE.Mesh(
      obterGeometria('narizBatata', () => new THREE.DodecahedronGeometry(0.055, 0)),
      materialDaPele
    );
    batata.position.set(0, -0.01, 0.02);
    nariz.add(batata);
  } else if (tipoDoNariz === 'reto') {
    // Ponte do nariz comprida e fina
    const ponte = new THREE.Mesh(obterGeometria('narizReto', () => new THREE.BoxGeometry(0.035, 0.12, 0.05)), materialDaPele);
    ponte.position.set(0, 0.03, 0.022);
    nariz.add(ponte);
  } else if (tipoDoNariz === 'focinho') {
    // Focinho comprido demais: o charme "estranho-fofo" do GDD 2.1
    const focinho = new THREE.Mesh(obterGeometria('focinho', () => new THREE.BoxGeometry(0.13, 0.09, 0.18)), materialDaPele);
    focinho.position.z = 0.07;
    const ponta = new THREE.Mesh(obterGeometria('pontaDoFocinho', () => new THREE.BoxGeometry(0.07, 0.04, 0.03)), preto);
    ponta.position.set(0, 0.02, 0.165);
    nariz.add(focinho, ponta);
  }

  grupo.add(colocarNoRosto(nariz, formato, 0, ALTURA_DO_NARIZ, 0));
}

function adicionarBoca(grupo, tipoDaBoca, formato, opcoes) {
  const preto = obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes);
  const branco = obterMaterial(COR_BRANCA_DOS_OLHOS, opcoes);
  const dentroDaBoca = obterMaterial(COR_DO_DENTRO_DA_BOCA, opcoes);
  const boca = new THREE.Group();
  boca.scale.set(ESCALA_DA_BOCA, ESCALA_DA_BOCA, 1);

  if (tipoDaBoca === 'sorriso') {
    boca.add(criarPlano('bocaSorriso', preto, [[-0.062, 0.016], [0, -0.022], [0.062, 0.016], [0.062, 0.0], [0, -0.036], [-0.062, 0.0]]));
  } else if (tipoDaBoca === 'reta') {
    boca.add(criarPlano('bocaReta', preto, [[-0.056, -0.009], [0.056, -0.009], [0.056, 0.009], [-0.056, 0.009]]));
  } else if (tipoDaBoca === 'aberta') {
    boca.add(criarPlano('bocaAberta', dentroDaBoca, [[-0.05, 0.016], [0.05, 0.016], [0.03, -0.036], [-0.03, -0.036]]));
  } else if (tipoDaBoca === 'dentes') {
    boca.add(criarPlano('bocaDentes', preto, [[-0.062, -0.024], [0.062, -0.024], [0.062, 0.024], [-0.062, 0.024]]));
    boca.add(criarPlano('dentes', branco, [[-0.052, 0.0], [0.052, 0.0], [0.052, 0.018], [-0.052, 0.018]], 0, 0, 0.002));
  } else if (tipoDaBoca === 'surpresa') {
    boca.add(criarPlano('bocaSurpresa', dentroDaBoca, [[0, -0.032], [0.026, 0], [0, 0.032], [-0.026, 0]]));
  } else if (tipoDaBoca === 'torto') {
    // Meio sorriso de lado
    boca.add(criarPlano('bocaTorta', preto, [[-0.05, -0.008], [0.03, -0.014], [0.064, 0.02], [0.056, 0.03], [0.024, 0.004], [-0.05, 0.008]]));
  } else if (tipoDaBoca === 'triste') {
    boca.add(criarPlano('bocaTriste', preto, [[-0.056, -0.022], [0, 0.012], [0.056, -0.022], [0.056, -0.006], [0, 0.028], [-0.056, -0.006]]));
  } else if (tipoDaBoca === 'presas') {
    boca.add(criarPlano('bocaPresas', dentroDaBoca, [[-0.054, -0.022], [0.054, -0.022], [0.054, 0.016], [-0.054, 0.016]]));
    boca.add(criarPlano('presaEsquerda', branco, [[-0.044, 0.016], [-0.02, 0.016], [-0.032, -0.016]], 0, 0, 0.002));
    boca.add(criarPlano('presaDireita', branco, [[0.02, 0.016], [0.044, 0.016], [0.032, -0.016]], 0, 0, 0.002));
  }

  grupo.add(colocarNoRosto(boca, formato, 0, ALTURA_DA_BOCA));
}

// ---------- Cabelo ----------
//
// Para não atravessar a cabeça, o cabelo é uma "casca" feita com o MESMO perfil da cabeça
// escolhida, só um pouco maior (FOLGA_DO_CABELO), cortada numa altura (a linha do cabelo).
// Espetos, franja, rabo etc. são colocados exatamente na superfície dessa casca.

const FOLGA_DO_CABELO = 1.09; // casca 9% maior que a cabeça
const ALTURA_DA_LINHA_DO_CABELO = 0.17; // logo acima das sobrancelhas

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

// Ponto na superfície da casca numa altura e num ângulo em volta da cabeça
// (ângulo 0 = frente, PI = nuca, PI/2 = lado direito da tela). Leva em conta as faces retas.
function calcularPontoNaCasca(formato, altura, angulo, alvo = new THREE.Vector3()) {
  const anguloDeUmaFace = (Math.PI * 2) / formato.lados;
  const distanciaAteOCentroDaFace = angulo - Math.round(angulo / anguloDeUmaFace) * anguloDeUmaFace;
  const raio = (medirRaioDoPerfil(formato, altura) * Math.cos(Math.PI / formato.lados)) /
    Math.cos(distanciaAteOCentroDaFace);
  const raioComFolga = raio * FOLGA_DO_CABELO;
  return alvo.set(Math.sin(angulo) * raioComFolga, altura * FOLGA_DO_CABELO, Math.cos(angulo) * raioComFolga);
}

function obterGeometriaDaCasca(formato, alturaDoCorte, folgaExtra = 1) {
  const folga = FOLGA_DO_CABELO * folgaExtra;
  return obterGeometria('casca-' + formato.id + '-' + alturaDoCorte + '-' + folgaExtra, () => {
    const pontos = [new THREE.Vector2(medirRaioDoPerfil(formato, alturaDoCorte) * folga, alturaDoCorte * folga)];
    for (const [raio, altura] of formato.perfil) {
      if (altura > alturaDoCorte) pontos.push(new THREE.Vector2(raio * folga, altura * folga));
    }
    return new THREE.LatheGeometry(pontos, formato.lados, Math.PI / formato.lados);
  });
}

const EIXO_DO_CONE = new THREE.Vector3(0, 1, 0);

// Espeto (pirâmide de 4 lados) saindo da casca numa direção
function criarEspeto(material, posicao, direcao, raio, comprimento) {
  const espeto = new THREE.Mesh(
    obterGeometria('espeto-' + raio + '-' + comprimento, () => new THREE.ConeGeometry(raio, comprimento, 4)),
    material
  );
  const direcaoNormalizada = direcao.clone().normalize();
  espeto.quaternion.setFromUnitVectors(EIXO_DO_CONE, direcaoNormalizada);
  // Base um pouco para dentro da casca, para não deixar fresta
  espeto.position.copy(posicao).addScaledVector(direcaoNormalizada, comprimento / 2 - 0.03);
  return espeto;
}

function adicionarCabelo(grupo, tipoDoCabelo, formato, opcoes) {
  if (tipoDoCabelo === 'careca') return;
  const material = obterMaterial(COR_DO_CABELO, opcoes);
  const cabelo = new THREE.Group();
  const topo = formato.perfil[formato.perfil.length - 1][1];
  const ponto = new THREE.Vector3();
  const direcao = new THREE.Vector3();

  function adicionarCasca(alturaDoCorte = ALTURA_DA_LINHA_DO_CABELO, folgaExtra = 1) {
    cabelo.add(new THREE.Mesh(obterGeometriaDaCasca(formato, alturaDoCorte, folgaExtra), material));
  }

  // Direção "para fora" num ponto, puxada um pouco para cima
  function calcularDirecaoParaFora(pontoNaCasca, puxarParaCima) {
    return direcao.set(pontoNaCasca.x, pontoNaCasca.y + puxarParaCima, pontoNaCasca.z);
  }

  if (tipoDoCabelo === 'curto') {
    adicionarCasca();
  } else if (tipoDoCabelo === 'tigela') {
    // Corte tigela: casca mais grossa, reta logo acima das sobrancelhas
    adicionarCasca(0.15, 1.04);
  } else if (tipoDoCabelo === 'moicano') {
    // Fileira de espetos no meio da cabeça, da testa até a nuca
    const alturas = [[0, 0.24], [0, 0.36], [0, topo * 0.98], [Math.PI, 0.36], [Math.PI, 0.2]];
    for (const [angulo, altura] of alturas) {
      calcularPontoNaCasca(formato, altura, angulo, ponto);
      cabelo.add(criarEspeto(material, ponto, calcularDirecaoParaFora(ponto, 0.15), 0.075, 0.3));
    }
  } else if (tipoDoCabelo === 'espetado') {
    adicionarCasca();
    // Espetos grandes em volta da cabeça: na frente apontam para a frente (franja espetada)
    const espetos = [
      [0, 0.26, 0.05], [0.7, 0.26, 0.1], [-0.7, 0.26, 0.1], [1.6, 0.22, 0.1], [-1.6, 0.22, 0.1],
      [2.4, 0.2, 0.05], [-2.4, 0.2, 0.05], [Math.PI, 0.22, 0], [0, topo * 0.95, 0.4], [Math.PI, topo * 0.8, 0.3],
    ];
    for (const [angulo, altura, puxarParaCima] of espetos) {
      calcularPontoNaCasca(formato, altura, angulo, ponto);
      cabelo.add(criarEspeto(material, ponto, calcularDirecaoParaFora(ponto, puxarParaCima), 0.1, 0.34));
    }
  } else if (tipoDoCabelo === 'franja') {
    adicionarCasca();
    // Placa de franja na frente, deitada na mesma inclinação da testa
    const alturaDaFranja = 0.2;
    const frente = medirFrenteDaCabeca(formato, alturaDaFranja);
    const larguraDaFace = 2 * medirRaioDoPerfil(formato, alturaDaFranja) * Math.sin(Math.PI / formato.lados);
    const franja = new THREE.Mesh(obterGeometria('franja', () => new THREE.BoxGeometry(1, 0.14, 0.07)), material);
    franja.scale.x = Math.max(larguraDaFace * 1.25, 0.3);
    franja.position.set(0, alturaDaFranja * FOLGA_DO_CABELO, frente.profundidade * FOLGA_DO_CABELO + 0.015);
    franja.rotation.x = frente.inclinacao;
    cabelo.add(franja);
  } else if (tipoDoCabelo === 'topete') {
    adicionarCasca();
    // Topete: bloco grande jogado para a frente no alto da testa
    calcularPontoNaCasca(formato, topo * 0.8, 0, ponto);
    const topete = new THREE.Mesh(
      obterGeometria('topete', () => criarGeometriaDeBloco(0.22, 0.32, 0.26, 1.1)),
      material
    );
    topete.position.set(0, ponto.y + 0.04, ponto.z - 0.02);
    topete.rotation.x = 0.6;
    cabelo.add(topete);
  } else if (tipoDoCabelo === 'rabo') {
    adicionarCasca(0.1);
    // Rabo de cavalo preso na nuca, descendo em blocos
    calcularPontoNaCasca(formato, 0.16, Math.PI, ponto);
    const geometriaDoGomo = obterGeometria('gomoDoRabo', () => criarGeometriaDeBloco(0.14, 0.1, 0.18, 1));
    for (let i = 0; i < 3; i++) {
      const gomo = new THREE.Mesh(geometriaDoGomo, material);
      gomo.position.set(0, ponto.y - 0.02 - i * 0.15, ponto.z - 0.06 - i * 0.05);
      gomo.rotation.x = -0.35;
      gomo.scale.setScalar(1 - i * 0.15);
      cabelo.add(gomo);
    }
  } else if (tipoDoCabelo === 'coque') {
    adicionarCasca(0.15);
    // Coque redondo (facetado) no alto da nuca
    calcularPontoNaCasca(formato, topo * 0.7, Math.PI, ponto);
    const coque = new THREE.Mesh(obterGeometria('coque', () => new THREE.DodecahedronGeometry(0.14, 0)), material);
    coque.position.set(0, ponto.y + 0.05, ponto.z - 0.06);
    cabelo.add(coque);
  } else if (tipoDoCabelo === 'chiquinhas') {
    adicionarCasca(0.15);
    // Dois tufos presos dos lados, apontando para fora e para baixo
    for (const lado of [-1, 1]) {
      calcularPontoNaCasca(formato, 0.18, lado * Math.PI / 2, ponto);
      direcao.set(lado, -0.6, -0.2);
      cabelo.add(criarEspeto(material, ponto, direcao, 0.1, 0.32));
    }
  } else if (tipoDoCabelo === 'longo') {
    adicionarCasca();
    // Painel de cabelo nas costas, descendo até abaixo do queixo
    calcularPontoNaCasca(formato, 0, Math.PI, ponto);
    const larguraDasCostas = 2 * medirRaioDoPerfil(formato, 0) * Math.cos(Math.PI / formato.lados);
    const geometriaDoPainel = obterGeometria('painelDoCabelo', () => new THREE.BoxGeometry(1, 1, 0.08));
    const costas = new THREE.Mesh(geometriaDoPainel, material);
    costas.scale.set(larguraDasCostas * 1.05, 0.62, 1);
    costas.position.set(0, -0.08, ponto.z - 0.03);
    cabelo.add(costas);
    // Mechas dos lados, encostadas nas faces laterais
    for (const lado of [-1, 1]) {
      calcularPontoNaCasca(formato, -0.02, lado * Math.PI / 2, ponto);
      const mecha = new THREE.Mesh(geometriaDoPainel, material);
      mecha.scale.set(0.22, 0.5, 1);
      mecha.rotation.y = Math.PI / 2;
      mecha.position.set(ponto.x + lado * 0.03, -0.04, -0.06);
      cabelo.add(mecha);
    }
  }

  grupo.add(cabelo);
}

// Remove as peças antigas. Geometrias e materiais ficam guardados para reaproveitar.
function esvaziarGrupo(grupo) {
  while (grupo.children.length > 0) grupo.remove(grupo.children[0]);
}
