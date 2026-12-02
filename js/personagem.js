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
export const ALTURA_DO_QUADRIL = 0.7;
const COMPRIMENTO_DA_COXA = 0.28;
const COMPRIMENTO_DA_CANELA = 0.3;
const ALTURA_DO_OMBRO_NO_TRONCO = 0.4; // medida a partir do quadril
const LARGURA_DOS_OMBROS = 0.33; // distância do centro até cada ombro
const COMPRIMENTO_DO_BRACO = 0.27;
const COMPRIMENTO_DO_ANTEBRACO = 0.26;
const ALTURA_DA_CABECA_NO_TRONCO = 0.8;
const ESCALA_DA_CABECA = 0.82; // a cabeça é desenhada com raio ~0.38 e encolhida para caber no corpo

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

// Calcula o tamanho de cada formato, usado para esticar o cabelo do jeito certo
function prepararFormatosDaCabeca(formatos) {
  for (const formato of Object.values(formatos)) {
    const maiorRaio = Math.max(...formato.perfil.map(([raio]) => raio));
    const topo = formato.perfil[formato.perfil.length - 1][1];
    formato.raioX = maiorRaio;
    formato.raioY = topo;
    formato.raioZ = maiorRaio;
    formato.ehCaixa = false;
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
  const geometriaDaBacia = obterGeometria('bacia', () => criarGeometriaDeBloco(0.4, 0.36, 0.17, 0.7));
  quadril.add(criarPeca(geometriaDaBacia, materialDoShort, 0, 0.0, 0));

  // ----- Pernas -----
  const geometriaDaCoxa = obterGeometria('coxa', () => new THREE.CylinderGeometry(0.12, 0.1, COMPRIMENTO_DA_COXA, 6));
  const geometriaDaCanela = obterGeometria('canela', () => new THREE.CylinderGeometry(0.1, 0.075, COMPRIMENTO_DA_CANELA, 6));
  const geometriaDaBota = obterGeometria('bota', () => criarGeometriaDeBloco(0.17, 0.2, 0.13, 1.7));
  const geometriaDaSola = obterGeometria('sola', () => new THREE.BoxGeometry(0.22, 0.04, 0.36));
  const pernas = [];
  const joelhos = [];
  const tornozelos = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.11, -0.04, 0);
    perna.add(criarPeca(geometriaDaCoxa, materialDoShort, 0, -COMPRIMENTO_DA_COXA / 2, 0));

    const joelho = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    joelho.add(criarPeca(geometriaDaCanela, materialDaPele, 0, -COMPRIMENTO_DA_CANELA / 2, 0));
    joelho.add(criarCostura(0.088, materialDaCostura, 0, -COMPRIMENTO_DA_CANELA / 2, 0));

    // Pé grande: bota em bloco com sola mais clara, um pouco para a frente
    const tornozelo = criarJunta(0, -COMPRIMENTO_DA_CANELA, 0);
    tornozelo.add(criarPeca(geometriaDaBota, materialDasBotas, 0, -0.045, 0.05));
    tornozelo.add(criarPeca(geometriaDaSola, materialDaSola, 0, -0.1, 0.06));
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
  const geometriaDoPeito = obterGeometria('peito', () => criarGeometriaDeBloco(0.56, 0.36, 0.44, 0.62));
  const peito = criarPeca(geometriaDoPeito, materialDaCamisa, 0, 0.22, 0);
  tronco.add(peito);
  const geometriaDoCinto = obterGeometria('cinto', () => criarGeometriaDeBloco(0.38, 0.38, 0.06, 0.7));
  tronco.add(criarPeca(geometriaDoCinto, materialDoCinto, 0, 0.0, 0));

  const geometriaDoPescoco = obterGeometria('pescoco', () => new THREE.CylinderGeometry(0.08, 0.09, 0.12, 6));
  tronco.add(criarPeca(geometriaDoPescoco, materialDaPele, 0, 0.48, 0));

  const cabeca = criarJunta(0, ALTURA_DA_CABECA_NO_TRONCO, 0);
  cabeca.scale.setScalar(ESCALA_DA_CABECA);
  montarCabeca(cabeca, aparenciaCompleta, opcoes);
  tronco.add(cabeca);

  // ----- Braços grossos -----
  const geometriaDoDeltoide = obterGeometria('deltoide', () => new THREE.BoxGeometry(0.17, 0.15, 0.17));
  const geometriaDoBraco = obterGeometria('braco', () => new THREE.CylinderGeometry(0.085, 0.075, COMPRIMENTO_DO_BRACO, 5));
  const geometriaDoAntebraco = obterGeometria('antebraco', () => new THREE.CylinderGeometry(0.08, 0.092, COMPRIMENTO_DO_ANTEBRACO, 5));
  const geometriaDaMao = obterGeometria('mao', () => new THREE.BoxGeometry(0.17, 0.17, 0.15));
  const geometriaDoPolegar = obterGeometria('polegar', () => new THREE.BoxGeometry(0.06, 0.09, 0.06));
  const ombros = [];
  const cotovelos = [];
  const encaixesDasMaos = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJunta(lado * LARGURA_DOS_OMBROS, ALTURA_DO_OMBRO_NO_TRONCO, 0);
    ombro.add(criarPeca(geometriaDoDeltoide, materialDaPele, 0, 0, 0));
    ombro.add(criarPeca(geometriaDoBraco, materialDaPele, 0, -COMPRIMENTO_DO_BRACO / 2, 0));

    const cotovelo = criarJunta(0, -COMPRIMENTO_DO_BRACO, 0);
    cotovelo.add(criarPeca(geometriaDoAntebraco, materialDaPele, 0, -COMPRIMENTO_DO_ANTEBRACO / 2, 0));
    cotovelo.add(criarCostura(0.086, materialDaCostura, 0, -COMPRIMENTO_DO_ANTEBRACO / 2, 0));

    // Encaixe da mão: tudo o que estiver aqui dentro pode ser trocado por uma arma
    const encaixeDaMao = criarJunta(0, -COMPRIMENTO_DO_ANTEBRACO, 0);
    const mao = new THREE.Group();
    mao.add(criarPeca(geometriaDaMao, materialDaPele, 0, -0.08, 0.01));
    mao.add(criarPeca(geometriaDoPolegar, materialDaPele, lado * -0.08, -0.05, 0.07));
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

// O cabelo é desenhado para uma cabeça de raio 1 e depois esticado para o formato escolhido
function adicionarCabelo(grupo, tipoDoCabelo, formato, opcoes) {
  if (tipoDoCabelo === 'careca') return;
  const material = obterMaterial(COR_DO_CABELO, opcoes);
  const cabelo = new THREE.Group();
  const folgaDaCaixa = formato.ehCaixa ? 1.2 : 1; // a cabeça quadrada precisa de cabelo mais largo
  cabelo.scale.set(formato.raioX * folgaDaCaixa, formato.raioY * folgaDaCaixa, formato.raioZ * folgaDaCaixa);

  // Calota: a parte de cima do cabelo, inclinada para trás para mostrar a testa
  const geometriaDaCalota = obterGeometria('calota', () =>
    new THREE.SphereGeometry(1.08, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.42)
  );
  function adicionarCalota() {
    const calota = new THREE.Mesh(geometriaDaCalota, material);
    calota.rotation.x = -0.3;
    cabelo.add(calota);
  }

  if (tipoDoCabelo === 'curto') {
    adicionarCalota();
  } else if (tipoDoCabelo === 'moicano') {
    // Fileira de espetos no meio da cabeça, da testa até a nuca
    const geometriaDoEspeto = obterGeometria('espetoDoMoicano', () => new THREE.ConeGeometry(0.16, 0.6, 4));
    for (let i = 0; i < 5; i++) {
      const angulo = -0.9 + i * 0.45; // de frente (negativo) para trás
      const espeto = new THREE.Mesh(geometriaDoEspeto, material);
      espeto.position.set(0, Math.cos(angulo) * 1.05, Math.sin(-angulo) * 1.05);
      espeto.rotation.x = -angulo;
      cabelo.add(espeto);
    }
  } else if (tipoDoCabelo === 'franja') {
    adicionarCalota();
    const franja = new THREE.Mesh(obterGeometria('franja', () => new THREE.BoxGeometry(1.4, 0.32, 0.3)), material);
    franja.position.set(0, 0.62, 0.78);
    franja.rotation.x = 0.35;
    cabelo.add(franja);
  } else if (tipoDoCabelo === 'rabo') {
    adicionarCalota();
    const geometriaDoRabo = obterGeometria('rabo', () => new THREE.IcosahedronGeometry(0.32, 0));
    const preso = new THREE.Mesh(geometriaDoRabo, material);
    preso.position.set(0, 0.35, -1.05);
    const ponta = new THREE.Mesh(geometriaDoRabo, material);
    ponta.position.set(0, -0.1, -1.25);
    ponta.scale.setScalar(0.8);
    cabelo.add(preso, ponta);
  } else if (tipoDoCabelo === 'espetado') {
    adicionarCalota();
    // Espetos apontando para fora em várias direções (ângulos fixos, sempre iguais)
    const geometriaDoEspeto = obterGeometria('espetoDoCabelo', () => new THREE.ConeGeometry(0.18, 0.55, 4));
    const direcoes = [[0, 1, 0.1], [0.6, 0.8, 0], [-0.6, 0.8, 0], [0.35, 0.8, -0.5], [-0.35, 0.8, -0.5], [0, 0.6, -0.8], [0.3, 0.85, 0.4], [-0.3, 0.85, 0.4]];
    const eixoDoCone = new THREE.Vector3(0, 1, 0);
    for (const [direcaoX, direcaoY, direcaoZ] of direcoes) {
      const direcao = new THREE.Vector3(direcaoX, direcaoY, direcaoZ).normalize();
      const espeto = new THREE.Mesh(geometriaDoEspeto, material);
      espeto.position.copy(direcao).multiplyScalar(1.1);
      espeto.quaternion.setFromUnitVectors(eixoDoCone, direcao);
      cabelo.add(espeto);
    }
  }

  grupo.add(cabelo);
}

// Remove as peças antigas. Geometrias e materiais ficam guardados para reaproveitar.
function esvaziarGrupo(grupo) {
  while (grupo.children.length > 0) grupo.remove(grupo.children[0]);
}
