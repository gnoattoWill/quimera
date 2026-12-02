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

// Formatos de cabeça como elipsoides (raios em x, y, z). A quadrada é uma caixa.
const FORMATOS_DA_CABECA = {
  redonda: { ehCaixa: false, raioX: 0.38, raioY: 0.38, raioZ: 0.38 },
  oval: { ehCaixa: false, raioX: 0.33, raioY: 0.43, raioZ: 0.36 },
  larga: { ehCaixa: false, raioX: 0.44, raioY: 0.34, raioZ: 0.38 },
  quadrada: { ehCaixa: true, raioX: 0.34, raioY: 0.34, raioZ: 0.32 },
};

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

// Monta só a cabeça (com rosto e cabelo) centrada na origem do grupo.
// Também usada pelas miniaturas da criação de personagem.
export function montarCabeca(grupo, aparencia, opcoes = {}) {
  esvaziarGrupo(grupo);
  const aparenciaCompleta = completarAparencia(aparencia);
  const formato = FORMATOS_DA_CABECA[aparenciaCompleta.formatoDaCabeca];
  const materialDaPele = obterMaterial(obterCorDaPele(aparenciaCompleta.corDaPele), opcoes);

  const geometriaDaCabeca = formato.ehCaixa
    ? obterGeometria('cabecaCaixa', () => new THREE.BoxGeometry(2, 2, 2))
    : obterGeometria('cabecaEsfera', () => new THREE.IcosahedronGeometry(1, 1));
  const cabeca = new THREE.Mesh(geometriaDaCabeca, materialDaPele);
  cabeca.scale.set(formato.raioX, formato.raioY, formato.raioZ);
  grupo.add(cabeca);

  // Distâncias do rosto crescem junto com a cabeça
  const fatorX = formato.raioX / 0.38;
  const fatorY = formato.raioY / 0.38;

  adicionarOlhos(grupo, aparenciaCompleta.olhos, formato, fatorX, opcoes);
  adicionarSobrancelhas(grupo, aparenciaCompleta.sobrancelha, formato, fatorX, fatorY, opcoes);
  adicionarNariz(grupo, aparenciaCompleta.nariz, formato, fatorY, materialDaPele, opcoes);
  adicionarBoca(grupo, aparenciaCompleta.boca, formato, fatorY, opcoes);
  adicionarCabelo(grupo, aparenciaCompleta.cabelo, formato, opcoes);
}

// Coloca uma peça na superfície da frente da cabeça, virada para fora
function colocarNoRosto(peca, formato, posicaoX, posicaoY, afastamento) {
  let profundidade = formato.raioZ;
  if (!formato.ehCaixa) {
    const proporcaoDentroDaElipse =
      (posicaoX / formato.raioX) ** 2 + (posicaoY / formato.raioY) ** 2;
    profundidade = formato.raioZ * Math.sqrt(Math.max(0, 1 - proporcaoDentroDaElipse));
    // Inclina a peça para acompanhar a curva da cabeça
    peca.rotation.y = Math.atan2(posicaoX / formato.raioX ** 2, profundidade / formato.raioZ ** 2);
    peca.rotation.x = -Math.atan2(posicaoY / formato.raioY ** 2, profundidade / formato.raioZ ** 2);
  }
  peca.position.set(posicaoX, posicaoY, profundidade + afastamento);
  return peca;
}

function adicionarOlhos(grupo, tipoDosOlhos, formato, fatorX, opcoes) {
  const materialEscuro = obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes);
  const materialBranco = obterMaterial(COR_BRANCA_DOS_OLHOS, opcoes);

  for (const lado of [-1, 1]) {
    const posicaoX = lado * 0.14 * fatorX;
    const posicaoY = 0.01;
    const olho = new THREE.Group();

    if (tipoDosOlhos === 'pontinhos') {
      olho.add(new THREE.Mesh(obterGeometria('olhoPontinho', () => new THREE.IcosahedronGeometry(0.045, 0)), materialEscuro));
    } else if (tipoDosOlhos === 'grandes') {
      olho.add(new THREE.Mesh(obterGeometria('olhoGrandeBranco', () => new THREE.CircleGeometry(0.085, 8)), materialBranco));
      const pupila = new THREE.Mesh(obterGeometria('pupila', () => new THREE.CircleGeometry(0.045, 8)), materialEscuro);
      pupila.position.set(lado * -0.012, -0.01, 0.004); // pupilas olhando um pouco para o centro
      olho.add(pupila);
    } else if (tipoDosOlhos === 'sonolentos') {
      const palpebra = new THREE.Mesh(obterGeometria('olhoSonolento', () => new THREE.BoxGeometry(0.12, 0.025, 0.02)), materialEscuro);
      palpebra.rotation.z = lado * -0.12;
      olho.add(palpebra);
    } else if (tipoDosOlhos === 'brilhantes') {
      const materialBrilhante = obterMaterial(COR_DO_BRILHO_DOS_OLHOS, opcoes, 0x7acc20);
      olho.add(new THREE.Mesh(obterGeometria('olhoBrilhante', () => new THREE.IcosahedronGeometry(0.058, 0)), materialBrilhante));
    } else if (tipoDosOlhos === 'vazios') {
      olho.add(new THREE.Mesh(obterGeometria('olhoVazio', () => new THREE.CircleGeometry(0.07, 8)), materialBranco));
    }

    grupo.add(colocarNoRosto(olho, formato, posicaoX, posicaoY, 0.012));
  }
}

function adicionarSobrancelhas(grupo, tipoDaSobrancelha, formato, fatorX, fatorY, opcoes) {
  const material = obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes);
  const espessuras = { finas: 0.022, grossas: 0.05, bravas: 0.035, tristes: 0.03 };
  const espessura = espessuras[tipoDaSobrancelha];
  const geometria = obterGeometria('sobrancelha' + espessura, () => new THREE.BoxGeometry(0.13, espessura, 0.02));

  for (const lado of [-1, 1]) {
    const suporte = new THREE.Group();
    const sobrancelha = new THREE.Mesh(geometria, material);
    // Bravas: ponta de dentro para baixo. Tristes: ponta de dentro para cima.
    if (tipoDaSobrancelha === 'bravas') sobrancelha.rotation.z = lado * 0.38;
    if (tipoDaSobrancelha === 'tristes') sobrancelha.rotation.z = lado * -0.3;
    suporte.add(sobrancelha);
    grupo.add(colocarNoRosto(suporte, formato, lado * 0.14 * fatorX, 0.13 * fatorY, 0.012));
  }
}

function adicionarNariz(grupo, tipoDoNariz, formato, fatorY, materialDaPele, opcoes) {
  const nariz = new THREE.Group();

  if (tipoDoNariz === 'botao') {
    nariz.add(new THREE.Mesh(obterGeometria('narizBotao', () => new THREE.IcosahedronGeometry(0.05, 0)), materialDaPele));
  } else if (tipoDoNariz === 'pontudo') {
    const cone = new THREE.Mesh(obterGeometria('narizPontudo', () => new THREE.ConeGeometry(0.05, 0.14, 5)), materialDaPele);
    cone.rotation.x = Math.PI / 2; // ponta para a frente
    cone.position.z = 0.05;
    nariz.add(cone);
  } else if (tipoDoNariz === 'largo') {
    const bola = new THREE.Mesh(obterGeometria('narizBotao', () => new THREE.IcosahedronGeometry(0.05, 0)), materialDaPele);
    bola.scale.set(1.7, 0.85, 0.9);
    nariz.add(bola);
  } else if (tipoDoNariz === 'focinho') {
    // Focinho comprido demais: o charme "estranho-fofo" do GDD 2.1
    const focinho = new THREE.Mesh(obterGeometria('focinho', () => new THREE.BoxGeometry(0.13, 0.1, 0.2)), materialDaPele);
    focinho.position.z = 0.07;
    const ponta = new THREE.Mesh(
      obterGeometria('pontaDoFocinho', () => new THREE.IcosahedronGeometry(0.035, 0)),
      obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes)
    );
    ponta.position.set(0, 0.02, 0.175);
    nariz.add(focinho, ponta);
  }

  grupo.add(colocarNoRosto(nariz, formato, 0, -0.08 * fatorY, 0));
}

function adicionarBoca(grupo, tipoDaBoca, formato, fatorY, opcoes) {
  const materialEscuro = obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes);
  const boca = new THREE.Group();

  if (tipoDaBoca === 'sorriso') {
    const arco = new THREE.Mesh(obterGeometria('sorriso', () => new THREE.TorusGeometry(0.07, 0.016, 4, 8, Math.PI)), materialEscuro);
    arco.rotation.z = Math.PI; // metade de baixo do anel = sorriso
    arco.position.y = 0.035;
    boca.add(arco);
  } else if (tipoDaBoca === 'reta') {
    boca.add(new THREE.Mesh(obterGeometria('bocaReta', () => new THREE.BoxGeometry(0.13, 0.022, 0.02)), materialEscuro));
  } else if (tipoDaBoca === 'aberta') {
    const abertura = new THREE.Mesh(
      obterGeometria('bocaAberta', () => new THREE.CircleGeometry(0.06, 8)),
      obterMaterial(COR_DO_DENTRO_DA_BOCA, opcoes)
    );
    abertura.scale.y = 0.7;
    boca.add(abertura);
  } else if (tipoDaBoca === 'dentes') {
    boca.add(new THREE.Mesh(obterGeometria('bocaDentes', () => new THREE.BoxGeometry(0.14, 0.055, 0.02)), materialEscuro));
    const dentes = new THREE.Mesh(
      obterGeometria('dentes', () => new THREE.BoxGeometry(0.11, 0.02, 0.02)),
      obterMaterial(COR_BRANCA_DOS_OLHOS, opcoes)
    );
    dentes.position.set(0, 0.012, 0.008);
    boca.add(dentes);
  } else if (tipoDaBoca === 'surpresa') {
    boca.add(new THREE.Mesh(obterGeometria('bocaSurpresa', () => new THREE.TorusGeometry(0.03, 0.013, 4, 8)), materialEscuro));
  }

  grupo.add(colocarNoRosto(boca, formato, 0, -0.19 * fatorY, 0.012));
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
