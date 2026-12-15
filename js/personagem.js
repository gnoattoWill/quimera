// Modelo do personagem, seguindo o MODELAGEM.md (modelos de RPG de PS1 + anime de traço grosso):
// - cada parte é uma geometria própria com vértices posicionados à mão (geometriaFacetada.js),
//   facetada e angulosa. Nada de cubos, esferas ou cilindros prontos;
// - partes finas (mechas de cabelo, orelhas) são "folhas" sem espessura;
// - CONTORNO preto grosso com "casco invertido" em volta de cada peça (mais grosso na cabeça,
//   no cabelo, nas mãos e nas botas; mais fino nos detalhes);
// - sombra TOON de 2 tons (cor + um tom de sombra) e cores chapadas; degradê só no cabelo;
// - rosto desenhado com traço grosso (texturasDoRosto.js), com EXPRESSÕES trocáveis;
// - esqueleto de juntas, animado girando as peças; mãos em encaixes separados (seguram os facões);
// - orçamento: cerca de 400 triângulos (sem contar o contorno).
//
// Sem costuras no corpo (decisão do dono); os cílios do rosto continuam em forma de costura.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { completarAparencia, obterCorDaPele } from './aparencia.js';
import {
  obterTexturaDoOlho, oOlhoBrilha, obterTexturaDaSobrancelha, obterTexturaDaBoca, obterTexturaDaBocaAberta,
  obterTexturaDoNariz, obterTexturaDaOrelha,
} from './texturasDoRosto.js';
import {
  anelChanfrado, anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D, criarFolha, criarQuadrado,
  criarMecha, criarConstrutorDeMechas, criarGeometriaDoContorno, criarGeometriaDoContornoDaFolha,
} from './geometriaFacetada.js';

const COR_DA_CAMISA = 0x2e2a4a;
const COR_DO_CINTO = 0x6a4224;
const COR_DA_FIVELA = 0xd8d0c0;
const COR_DO_SHORT = 0x44302a;
const COR_DAS_BOTAS = 0x5a3420;
const COR_DO_CABELO = 0xb02a6a;
const COR_DOS_DETALHES_DO_ROSTO = 0x1a1020;
const COR_DO_CONTORNO = 0x0c0610;

// Espessura do contorno de cada tipo de peça (em metros).
// (Estas ferramentas também são usadas por outros modelos, como os NPCs do HUB, em npcs.js.)
export const CONTORNO_DA_CABECA = 0.034; // a cabeça é encolhida depois, então fica ~2,5 cm
export const CONTORNO_DO_CORPO = 0.02;
export const CONTORNO_DAS_MAOS_E_BOTAS = 0.026;
export const CONTORNO_DOS_DETALHES = 0.01;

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
export const METADE_DO_ANTEBRACO = COMPRIMENTO_DO_ANTEBRACO / 2; // do meio do antebraço até o pulso
const RAIO_DO_MEIO_DO_ANTEBRACO = 0.1; // grossura do antebraço no meio dele
const ALTURA_DA_CABECA_NO_TRONCO = 0.74;
const ESCALA_DA_CABECA = 0.74; // a cabeça é desenhada com raio ~0.4 e encolhida para ~1/3 da altura
const AUMENTO_DA_NUCA = 1.08; // a parte de trás do crânio é um pouco mais funda que a da frente

// Formatos de cabeça: perfil [raio, altura] do queixo ao topo, número de lados e largura.
// Poucos pontos e 6 lados: menos polígonos e uma face da frente larga para o rosto.
const FORMATOS_DA_CABECA = prepararFormatosDaCabeca({
  redonda: { lados: 6, escalaX: 1, perfil: [[0, -0.37], [0.3, -0.3], [0.41, -0.05], [0.39, 0.2], [0.23, 0.37], [0, 0.4]] },
  oval: { lados: 6, escalaX: 0.92, perfil: [[0, -0.44], [0.28, -0.33], [0.39, -0.05], [0.37, 0.24], [0.21, 0.42], [0, 0.45]] },
  larga: { lados: 6, escalaX: 1.15, perfil: [[0, -0.33], [0.34, -0.25], [0.41, -0.03], [0.38, 0.18], [0.21, 0.33], [0, 0.35]] },
  quadrada: { lados: 4, escalaX: 1, perfil: [[0, -0.36], [0.42, -0.34], [0.48, -0.15], [0.48, 0.2], [0.38, 0.36], [0, 0.38]] },
  hexagonal: { lados: 6, escalaX: 1.05, perfil: [[0, -0.37], [0.36, -0.36], [0.43, -0.04], [0.43, 0.2], [0.3, 0.37], [0, 0.39]] },
  pontuda: { lados: 6, escalaX: 0.96, perfil: [[0, -0.47], [0.2, -0.32], [0.4, -0.04], [0.39, 0.2], [0.22, 0.38], [0, 0.41]] },
  pera: { lados: 6, escalaX: 1.05, perfil: [[0, -0.36], [0.36, -0.3], [0.43, -0.08], [0.35, 0.18], [0.18, 0.36], [0, 0.39]] },
  cabecao: { lados: 6, escalaX: 1, perfil: [[0, -0.33], [0.27, -0.24], [0.39, -0.02], [0.43, 0.24], [0.26, 0.47], [0, 0.5]] },
});

// Guarda o nome de cada formato dentro dele (usado para guardar as geometrias de cada um)
function prepararFormatosDaCabeca(formatos) {
  for (const [idDoFormato, formato] of Object.entries(formatos)) formato.id = idDoFormato;
  return formatos;
}

// ---------- Geometrias e materiais reaproveitados ----------
const geometriasGuardadas = new Map();
const materiaisGuardados = new Map();

export function obterGeometria(nome, criarGeometria) {
  if (!geometriasGuardadas.has(nome)) geometriasGuardadas.set(nome, criarGeometria());
  return geometriasGuardadas.get(nome);
}

// Mapa da sombra toon: só 2 tons (sombra e luz), com troca seca entre eles
export const MAPA_DE_SOMBRA_DE_2_TONS = (() => {
  const textura = new THREE.DataTexture(new Uint8Array([110, 255]), 2, 1, THREE.RedFormat);
  textura.minFilter = THREE.NearestFilter;
  textura.magFilter = THREE.NearestFilter;
  textura.generateMipmaps = false;
  textura.needsUpdate = true;
  return textura;
})();

function prepararParaOHub(material, opcoes) {
  return opcoes.usarCurvatura ? aplicarCurvaturaDoMundo(material) : material;
}

// Material toon de 2 tons. opcoes: { usarCurvatura, materialUnico (silhueta) }.
// degrade: usa a "luz" guardada nos vértices (só no cabelo, como pede o guia).
export function obterMaterial(cor, opcoes, { brilho = 0x000000, degrade = false } = {}) {
  if (opcoes.materialUnico) return opcoes.materialUnico;
  const chave = 'toon|' + cor + '|' + brilho + '|' + degrade + '|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    const material = new THREE.MeshToonMaterial({
      color: cor, emissive: brilho, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, side: THREE.DoubleSide, vertexColors: degrade,
    });
    material.flatShading = true; // cada face com uma cor: quinas bem visíveis
    materiaisGuardados.set(chave, prepararParaOHub(material, opcoes));
  }
  return materiaisGuardados.get(chave);
}

// Material dos desenhos (textura com fundo transparente), também em 2 tons.
// brilha: o desenho brilha no escuro (ex.: olhos brilhantes)
export function obterMaterialDeDesenho(textura, opcoes, brilha = false) {
  const chave = 'desenho|' + textura.uuid + '|' + brilha + '|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    const configuracao = {
      map: textura, transparent: true, depthWrite: false, side: THREE.DoubleSide, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS,
    };
    if (brilha) {
      configuracao.emissive = 0xffffff;
      configuracao.emissiveMap = textura;
    }
    materiaisGuardados.set(chave, prepararParaOHub(new THREE.MeshToonMaterial(configuracao), opcoes));
  }
  return materiaisGuardados.get(chave);
}

// Contorno de casco invertido: preto, desenhado só pelo lado de dentro
export function obterMaterialDoContorno(opcoes) {
  const chave = 'contorno|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    materiaisGuardados.set(chave, prepararParaOHub(new THREE.MeshBasicMaterial({ color: COR_DO_CONTORNO, side: THREE.BackSide }), opcoes));
  }
  return materiaisGuardados.get(chave);
}

// Contorno das folhas (mechas, orelhas): preto dos dois lados, atrás da folha
export function obterMaterialDoContornoDaFolha(opcoes) {
  const chave = 'contornoDaFolha|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    materiaisGuardados.set(chave, prepararParaOHub(new THREE.MeshBasicMaterial({ color: COR_DO_CONTORNO, side: THREE.DoubleSide }), opcoes));
  }
  return materiaisGuardados.get(chave);
}

export function criarPeca(geometria, material, posicaoX = 0, posicaoY = 0, posicaoZ = 0) {
  const peca = new THREE.Mesh(geometria, material);
  peca.position.set(posicaoX, posicaoY, posicaoZ);
  return peca;
}

// Adiciona uma peça e o contorno dela (casco invertido) no mesmo lugar
export function adicionarPecaComContorno(pai, nomeDaGeometria, criarGeometria, material, opcoes, espessuraDoContorno, posicaoX = 0, posicaoY = 0, posicaoZ = 0) {
  const geometria = obterGeometria(nomeDaGeometria, criarGeometria);
  const peca = criarPeca(geometria, material, posicaoX, posicaoY, posicaoZ);
  peca.name = nomeDaGeometria; // nome e espessura vão junto no .glb (modelosEmArquivo.js)
  peca.userData.espessuraDoContorno = espessuraDoContorno;
  pai.add(peca);
  if (!opcoes.materialUnico && espessuraDoContorno > 0) {
    const geometriaDoContorno = obterGeometria(
      'contorno-' + nomeDaGeometria + '-' + espessuraDoContorno,
      () => criarGeometriaDoContorno(geometria, espessuraDoContorno)
    );
    const contorno = criarPeca(geometriaDoContorno, obterMaterialDoContorno(opcoes), posicaoX, posicaoY, posicaoZ);
    contorno.userData.ehContorno = true;
    pai.add(contorno);
  }
}

// Junta: um ponto que gira levando junto tudo o que está preso nele
// Folha (peça fina, sem volume) com o contorno preto: uma cópia maior, um pouco atrás.
// deslocamentoParaTras: para onde fica o "atrás" da folha ([x, y, z]).
export function adicionarFolhaComContorno(pai, nome, pontos, material, opcoes, aumentoDoContorno = 1.22, deslocamentoParaTras = [0, 0, -0.006]) {
  const folha = criarPeca(obterGeometria(nome, () => criarFolha(pontos)), material);
  folha.name = nome; // nome e contorno vão junto no .glb (modelosEmArquivo.js)
  folha.userData.aumentoDoContorno = aumentoDoContorno;
  folha.userData.deslocamentoParaTras = deslocamentoParaTras;
  pai.add(folha);
  if (opcoes.materialUnico) return;
  const contorno = criarPeca(
    obterGeometria('contorno-' + nome, () => criarGeometriaDoContornoDaFolha(pontos, aumentoDoContorno, deslocamentoParaTras)),
    obterMaterialDoContornoDaFolha(opcoes)
  );
  contorno.userData.ehContorno = true;
  pai.add(contorno);
}

export function criarJunta(posicaoX, posicaoY, posicaoZ) {
  const junta = new THREE.Group();
  junta.position.set(posicaoX, posicaoY, posicaoZ);
  return junta;
}

// ======================================================================
// Peças do corpo (vértices à mão, por anéis, com poucos lados)
// ======================================================================

// Bacia/short: mais larga em cima, afinando no meio das pernas
const criarBacia = () => criarPecaPorAneis([
  { y: -0.09, pontos: anelRedondo(6, 0.16, 0.1) },
  { y: 0.07, pontos: anelRedondo(6, 0.19, 0.115) },
], { fecharEmCima: false });

// Membros de 4 lados (seção quadrada com uma face reta virada para a frente)
const criarMembro = (comprimento, raioDeCima, raioDeBaixo) => criarPecaPorAneis([
  { y: -comprimento, pontos: anelRedondo(4, raioDeBaixo, raioDeBaixo) },
  { y: 0.01, pontos: anelRedondo(4, raioDeCima, raioDeCima) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Bota grande com bico (6 pontos): traseira reta e a frente afinando até a ponta
function anelDaBota(largura, tras, frente) {
  return [
    [0.03, frente], [largura, frente * 0.35], [largura * 0.85, -tras],
    [-largura * 0.85, -tras], [-largura, frente * 0.35], [-0.03, frente],
  ];
}
const criarBota = () => criarPecaPorAneis([
  { y: -0.12, pontos: anelDaBota(0.11, 0.1, 0.26) },
  { y: 0.12, pontos: anelDaBota(0.085, 0.085, 0.09) },
], { fecharEmCima: false });

// Peito em trapézio (6 pontos): cintura fina, peito largo, ombros caindo para o pescoço
const criarPeito = () => criarPecaPorAneis([
  { y: 0.0, pontos: anelRedondo(6, 0.16, 0.1) },
  { y: 0.3, pontos: anelRedondo(6, 0.3, 0.15).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.38, pontos: anelRedondo(6, 0.18, 0.1) },
], { fecharEmbaixo: false });

const criarCinto = () => criarPecaPorAneis([
  { y: -0.015, pontos: anelRedondo(6, 0.172, 0.108) },
  { y: 0.04, pontos: anelRedondo(6, 0.172, 0.108) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Fivela: folha em forma de trapézio na frente do cinto
const PONTOS_DA_FIVELA = [[-0.04, -0.01, 0.11], [0.04, -0.01, 0.11], [0.045, 0.035, 0.11], [-0.045, 0.035, 0.11]];

const criarPescoco = () => criarPecaPorAneis([
  { y: 0.36, pontos: anelRedondo(4, 0.075, 0.075) },
  { y: 0.5, pontos: anelRedondo(4, 0.068, 0.068) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Ombro anguloso, como uma ombreira de pele
const criarOmbro = () => criarPecaPorAneis([
  { y: -0.07, pontos: anelRedondo(4, 0.12, 0.12) },
  { y: 0.065, pontos: anelRedondo(4, 0.085, 0.09) },
], { fecharEmbaixo: false });

// Mão grande e quadrada, tipo luva fechada, com polegar para a frente e para dentro.
// lado: -1 esquerda, 1 direita (o polegar fica do lado de dentro)
const criarMao = (lado) => criarPecaPorAneis([
  { y: -0.2, pontos: anelChanfrado(0.075, 0.055, 0.0001).filter((ponto, indice) => indice % 2 === 0) },
  { y: -0.09, pontos: anelChanfrado(0.105, 0.075, 0.0001).filter((ponto, indice) => indice % 2 === 0) },
  { y: 0.0, pontos: anelChanfrado(0.08, 0.06, 0.0001).filter((ponto, indice) => indice % 2 === 0) },
], { fecharEmCima: false });
// Polegar: pirâmide de 3 lados saindo da palma
const criarPolegar = (lado) => criarPecaPorAneis([
  { y: -0.15, pontos: [[-lado * 0.1, 0.09]] },
  { y: -0.04, pontos: [[-lado * 0.04, 0.03], [-lado * 0.1, 0.03], [-lado * 0.07, 0.075]] },
], { fecharEmCima: false });

// ======================================================================
// Corpo inteiro
// ======================================================================

// Apaga o que houver no grupo e monta o personagem nele, com os pés em y = 0.
// opcoes: { usarCurvatura, materialUnico, expressao, roupa }.
// roupa (opcional, NPCs): troca as cores da roupa e do cabelo: { camisa, short, botas, cinto, cabelo }.
// Devolve as juntas (para a animação), os encaixes das mãos (para trocar por armas) e o rosto.
export function montarPersonagem(grupo, aparencia, opcoes = {}) {
  esvaziarGrupo(grupo);
  const aparenciaCompleta = completarAparencia(aparencia);
  const materialDaPele = obterMaterial(obterCorDaPele(aparenciaCompleta.corDaPele), opcoes);
  const roupa = opcoes.roupa || {};
  const materialDaCamisa = obterMaterial(roupa.camisa ?? COR_DA_CAMISA, opcoes);
  const materialDoShort = obterMaterial(roupa.short ?? COR_DO_SHORT, opcoes);
  const materialDasBotas = obterMaterial(roupa.botas ?? COR_DAS_BOTAS, opcoes);

  // Quadril: raiz do esqueleto. Pernas e tronco saem dele.
  const quadril = criarJunta(0, ALTURA_DO_QUADRIL, 0);
  grupo.add(quadril);
  adicionarPecaComContorno(quadril, 'bacia', criarBacia, materialDoShort, opcoes, CONTORNO_DO_CORPO);

  // ----- Pernas: coxa → canela → pé -----
  const pernas = [];
  const joelhos = [];
  const tornozelos = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.1, -0.05, 0);
    adicionarPecaComContorno(perna, 'coxa', () => criarMembro(COMPRIMENTO_DA_COXA, 0.11, 0.085), materialDoShort, opcoes, CONTORNO_DO_CORPO);

    const joelho = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    adicionarPecaComContorno(joelho, 'canela', () => criarMembro(COMPRIMENTO_DA_CANELA, 0.088, 0.065), materialDaPele, opcoes, CONTORNO_DO_CORPO);

    const tornozelo = criarJunta(0, -COMPRIMENTO_DA_CANELA, 0);
    adicionarPecaComContorno(tornozelo, 'bota', criarBota, materialDasBotas, opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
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
  adicionarPecaComContorno(tronco, 'peito', criarPeito, materialDaCamisa, opcoes, CONTORNO_DO_CORPO);
  const peito = tronco.children[0];
  adicionarPecaComContorno(tronco, 'cinto', criarCinto, obterMaterial(roupa.cinto ?? COR_DO_CINTO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  tronco.add(criarPeca(obterGeometria('fivela', () => criarFolha(PONTOS_DA_FIVELA)), obterMaterial(COR_DA_FIVELA, opcoes)));
  adicionarPecaComContorno(tronco, 'pescoco', criarPescoco, materialDaPele, opcoes, CONTORNO_DOS_DETALHES);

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
    adicionarPecaComContorno(ombro, 'ombro', criarOmbro, materialDaPele, opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(ombro, 'braco', () => criarMembro(COMPRIMENTO_DO_BRACO, 0.09, 0.08), materialDaPele, opcoes, CONTORNO_DO_CORPO);

    // Antebraço: fino no cotovelo e bem largo no punho, em duas metades.
    const cotovelo = criarJunta(0, -COMPRIMENTO_DO_BRACO, 0);
    adicionarPecaComContorno(cotovelo, 'antebracoDeCima', () => criarMembro(METADE_DO_ANTEBRACO, 0.085, RAIO_DO_MEIO_DO_ANTEBRACO), materialDaPele, opcoes, CONTORNO_DO_CORPO);

    // Encaixe da mão, no meio do antebraço: a metade de baixo do antebraço e a mão.
    // O facão equipado entra aqui também (armas.js, equiparArmasNoModelo).
    const encaixeDaMao = criarJunta(0, -METADE_DO_ANTEBRACO, 0);
    encaixeDaMao.add(criarMaoDePele(lado, materialDaPele, opcoes));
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
    rosto: cabeca.userData.rosto,
    // O personagem olha para +z: o índice 0 (x negativo) é o lado DIREITO dele
    pernaDireita: pernas[0],
    pernaEsquerda: pernas[1],
    joelhoDireito: joelhos[0],
    joelhoEsquerdo: joelhos[1],
    tornozeloDireito: tornozelos[0],
    tornozeloEsquerdo: tornozelos[1],
    ombroDireito: ombros[0],
    ombroEsquerdo: ombros[1],
    cotoveloDireito: cotovelos[0],
    cotoveloEsquerdo: cotovelos[1],
    encaixeDaMaoDireita: encaixesDasMaos[0],
    encaixeDaMaoEsquerda: encaixesDasMaos[1],
  };
  // Menos pedidos de desenho: junta as peças paradas de cada junta (o peito respira: fica de fora)
  juntarPecasParadas(grupo, [peito]);
  grupo.userData.partes = partes;
  return partes;
}

// Antebraço inteiro e a mão direita, soltos do corpo (versão 0.20.55): a mão que segura o
// espeto na tela do Cozinheiro (espeto.js). A raiz é o cotovelo; o antebraço desce em -y e o
// encaixe da mão (onde vai o espeto) fica em userData.encaixeDaMao, como no corpo.
export function criarAntebracoSolto(aparencia, opcoes = {}, lado = -1) {
  const materialDaPele = obterMaterial(obterCorDaPele(completarAparencia(aparencia).corDaPele), opcoes);
  const cotovelo = new THREE.Group();
  adicionarPecaComContorno(cotovelo, 'antebracoDeCima', () => criarMembro(METADE_DO_ANTEBRACO, 0.085, RAIO_DO_MEIO_DO_ANTEBRACO), materialDaPele, opcoes, CONTORNO_DO_CORPO);
  const encaixeDaMao = criarJunta(0, -METADE_DO_ANTEBRACO, 0);
  encaixeDaMao.add(criarMaoDePele(lado, materialDaPele, opcoes));
  cotovelo.add(encaixeDaMao);
  cotovelo.userData.encaixeDaMao = encaixeDaMao;
  return cotovelo;
}

// Metade de baixo do antebraço + mão de pele.
// lado: -1 ou 1. O meio do antebraço fica em y = 0; o pulso em y = -METADE_DO_ANTEBRACO.
function criarMaoDePele(lado, materialDaPele, opcoes) {
  const grupo = new THREE.Group();
  adicionarPecaComContorno(grupo, 'antebracoDeBaixo', () => criarMembro(METADE_DO_ANTEBRACO, RAIO_DO_MEIO_DO_ANTEBRACO, 0.115), materialDaPele, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(grupo, 'mao' + lado, () => criarMao(lado), materialDaPele, opcoes, CONTORNO_DAS_MAOS_E_BOTAS, 0, -METADE_DO_ANTEBRACO, 0);
  adicionarPecaComContorno(grupo, 'polegar' + lado, () => criarPolegar(lado), materialDaPele, opcoes, CONTORNO_DOS_DETALHES, 0, -METADE_DO_ANTEBRACO, 0);
  return grupo;
}

// ======================================================================
// Cabeça
// ======================================================================
//
// O MODELO da cabeça é um sólido de poucos lados com uma FACE RETA e larga na frente e a nuca
// um pouco mais funda. O ROSTO é desenhado com traço grosso em texturas coladas nessa face.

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
function anelDaCabeca(formato, raio) {
  return anelRedondo(formato.lados, raio, raio).map(([x, z]) => [x, z < 0 ? z * AUMENTO_DA_NUCA : z]);
}

export function criarGeometriaDaCabeca(formato) {
  return criarPecaPorAneis(formato.perfil.map(([raio, altura]) => ({
    y: altura,
    pontos: raio > 0.001 ? anelDaCabeca(formato, raio) : [[0, 0]],
  })));
}

// Ponto na superfície da cabeça (folga 1) ou de uma casca maior (folga > 1).
// ângulo 0 = frente, PI = nuca, PI/2 = lado direito da tela. Considera as faces retas.
export function calcularPontoNaCabeca(formato, altura, angulo, folga, alvo = new THREE.Vector3()) {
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
  // A cabeça não junta as peças (juntarPecas.js): juntando, o contorno da cabeça
  // aparecia em pontinhos pela borda do rosto. São poucas peças, custa pouco.
  formaDaCabeca.userData.naoJuntarAsPecas = true;
  grupo.add(formaDaCabeca);
  adicionarPecaComContorno(formaDaCabeca, 'cabeca-' + formato.id, () => criarGeometriaDaCabeca(formato), materialDaPele, opcoes, CONTORNO_DA_CABECA);

  adicionarOrelhas(formaDaCabeca, aparenciaCompleta.orelhas, formato, materialDaPele, opcoes, ajustes.orelhas);
  adicionarNariz(formaDaCabeca, aparenciaCompleta.nariz, formato, materialDaPele, opcoes, ajustes.nariz);
  // Silhueta (tanque vazio): sem rosto desenhado
  grupo.userData.rosto = null;
  if (!opcoes.materialUnico) {
    const rosto = { opcoes, tipoDosOlhos: aparenciaCompleta.olhos, tipoDaBoca: aparenciaCompleta.boca };
    rosto.olhos = adicionarOlhos(formaDaCabeca, aparenciaCompleta.olhos, formato, opcoes, ajustes.olhos);
    adicionarSobrancelhas(formaDaCabeca, aparenciaCompleta.sobrancelha, formato, opcoes, ajustes.sobrancelha);
    rosto.boca = adicionarBoca(formaDaCabeca, aparenciaCompleta.boca, formato, opcoes, ajustes.boca);
    grupo.userData.rosto = rosto;
    definirExpressao(rosto, opcoes.expressao || 'normal');
  }
  adicionarCabelo(formaDaCabeca, aparenciaCompleta.cabelo, formato, opcoes);
}

// ---------- Expressões ----------
// Trocam só as texturas do rosto, na hora, sem remontar o personagem.
export const EXPRESSOES = ['normal', 'bocaAberta', 'olhosFechados'];

export function definirExpressao(rosto, expressao) {
  if (!rosto) return;
  const { opcoes } = rosto;
  const tipoDosOlhos = expressao === 'olhosFechados' ? 'fechados' : rosto.tipoDosOlhos;
  const materialDosOlhos = obterMaterialDeDesenho(obterTexturaDoOlho(tipoDosOlhos), opcoes, oOlhoBrilha(tipoDosOlhos));
  for (const olho of rosto.olhos) olho.material = materialDosOlhos;

  const boca = rosto.boca;
  if (expressao === 'bocaAberta') {
    // Boca enorme aberta (rindo/gritando): desenho mais alto que a boca normal
    boca.material = obterMaterialDeDesenho(obterTexturaDaBocaAberta(), opcoes);
    boca.scale.set(boca.userData.largura * 1.25, boca.userData.largura * 1.25, 1); // desenho quadrado (128 x 128)
    boca.position.y = boca.userData.alturaNormal - boca.userData.largura * 0.18;
  } else {
    boca.material = obterMaterialDeDesenho(obterTexturaDaBoca(rosto.tipoDaBoca), opcoes);
    boca.scale.set(boca.userData.largura, boca.userData.largura * 0.5, 1);
    boca.position.y = boca.userData.alturaNormal;
  }
}

// ---------- Rosto ----------

// Posição e tamanho normais das partes do rosto (em relação ao centro da cabeça)
const ALTURA_DOS_OLHOS = 0.02;
const ALTURA_DAS_SOBRANCELHAS = 0.14;
const ALTURA_DO_NARIZ = -0.06;
const ALTURA_DA_BOCA = -0.18;
const ALTURA_DAS_ORELHAS = 0.0;
const DISTANCIA_DOS_OLHOS_AO_CENTRO = 0.135; // olhos bem separados
const DISTANCIA_DAS_SOBRANCELHAS_AO_CENTRO = 0.135;
const TAMANHO_DO_OLHO = 0.19;
const LARGURA_DA_SOBRANCELHA = 0.18;
const LARGURA_DA_BOCA = 0.22; // boca grande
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
export function colocarNoRosto(peca, formato, posicaoX, posicaoY, afastamento = AFASTAMENTO_DO_ROSTO) {
  const frente = medirFrenteDaCabeca(formato, posicaoY);
  peca.position.set(posicaoX, posicaoY, frente.profundidade + afastamento);
  peca.rotation.x = frente.inclinacao;
  return peca;
}

// Quadrado com um desenho. largura e altura em metros; espelhar = lado esquerdo.
export function criarDesenho(textura, opcoes, largura, altura, espelhar = false, brilha = false) {
  const plano = new THREE.Mesh(obterGeometria('quadradoDoDesenho', criarQuadrado), obterMaterialDeDesenho(textura, opcoes, brilha));
  plano.scale.set(espelhar ? -largura : largura, altura, 1);
  return plano;
}

// Os desenhos são feitos para o lado DIREITO da tela; o esquerdo é o mesmo desenho espelhado.
// Devolve os dois olhos (para a troca de expressão).
function adicionarOlhos(grupo, tipoDosOlhos, formato, opcoes, ajuste) {
  const tamanho = TAMANHO_DO_OLHO * converterTamanho(ajuste);
  const altura = ALTURA_DOS_OLHOS + VARIACAO_DA_ALTURA * ajuste.altura;
  const distancia = DISTANCIA_DOS_OLHOS_AO_CENTRO + VARIACAO_DA_DISTANCIA * ajuste.distancia;
  const textura = obterTexturaDoOlho(tipoDosOlhos);
  const olhos = [];
  for (const lado of [-1, 1]) {
    const olho = criarDesenho(textura, opcoes, tamanho, tamanho, lado < 0, oOlhoBrilha(tipoDosOlhos));
    grupo.add(colocarNoRosto(olho, formato, lado * distancia, altura));
    olhos.push(olho);
  }
  return olhos;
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

// Pirâmide de 4 lados deitada, apontando para a frente (+z)
function criarPiramide(largura, altura, comprimento, inclinacaoParaCima = 0) {
  const geometria = criarPecaPorAneis([
    { y: 0, pontos: [[largura, altura], [largura, -altura], [-largura, -altura], [-largura, altura]] },
    { y: comprimento, pontos: [[0, 0]] },
  ]);
  geometria.rotateX(Math.PI / 2 - inclinacaoParaCima);
  return geometria;
}

// Bloco deitado para a frente (base no rosto, ponta para fora)
function criarBlocoDeitado(larguraDaBase, alturaDaBase, larguraDaPonta, alturaDaPonta, comprimento) {
  const geometria = criarPecaPorAneis([
    { y: 0, pontos: [[larguraDaBase, alturaDaBase], [larguraDaBase, -alturaDaBase], [-larguraDaBase, -alturaDaBase], [-larguraDaBase, alturaDaBase]] },
    { y: comprimento, pontos: [[larguraDaPonta, alturaDaPonta], [larguraDaPonta, -alturaDaPonta], [-larguraDaPonta, -alturaDaPonta], [-larguraDaPonta, alturaDaPonta]] },
  ]);
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

function adicionarNariz(grupo, tipoDoNariz, formato, materialDaPele, opcoes, ajuste) {
  const escala = converterTamanho(ajuste);
  const altura = ALTURA_DO_NARIZ + VARIACAO_DA_ALTURA * ajuste.altura;

  // Narizes desenhados: só o traço, sem forma 3D
  if (tipoDoNariz === 'linha' || tipoDoNariz === 'ponto') {
    if (opcoes.materialUnico) return;
    const tamanho = TAMANHO_DO_NARIZ_DESENHADO * escala;
    grupo.add(colocarNoRosto(criarDesenho(obterTexturaDoNariz(tipoDoNariz), opcoes, tamanho, tamanho), formato, 0, altura));
    return;
  }

  // Narizes 3D low poly (vértices à mão), com contorno fino
  const nariz = new THREE.Group();
  nariz.scale.setScalar(escala * 1.2);
  const formasDosNarizes = {
    botao: () => criarPiramide(0.03, 0.025, 0.05),
    pontudo: () => criarPiramide(0.035, 0.03, 0.14),
    arrebitado: () => criarPiramide(0.034, 0.028, 0.1, 0.55),
    triangulo: () => criarPiramide(0.045, 0.012, 0.05, -0.4),
    largo: () => criarBlocoDeitado(0.06, 0.03, 0.03, 0.015, 0.05),
    batata: () => criarBlocoDeitado(0.04, 0.035, 0.055, 0.045, 0.06),
    reto: () => criarBlocoDeitado(0.02, 0.06, 0.012, 0.05, 0.05),
    focinho: () => criarBlocoDeitado(0.065, 0.045, 0.055, 0.04, 0.18),
  };
  adicionarPecaComContorno(nariz, 'nariz-' + tipoDoNariz, formasDosNarizes[tipoDoNariz] || formasDosNarizes.botao, materialDaPele, opcoes, CONTORNO_DOS_DETALHES);
  if (tipoDoNariz === 'focinho') {
    const ponta = criarPeca(obterGeometria('pontaDoFocinho', () => criarPiramide(0.035, 0.02, 0.025)), obterMaterial(COR_DOS_DETALHES_DO_ROSTO, opcoes), 0, 0.02, 0.18);
    nariz.add(ponta);
  }
  grupo.add(colocarNoRosto(nariz, formato, 0, altura, 0));

  // Narinas desenhadas embaixo do nariz 3D
  if (!opcoes.materialUnico) {
    const tamanho = 0.1 * escala;
    grupo.add(colocarNoRosto(criarDesenho(obterTexturaDoNariz('sombra'), opcoes, tamanho, tamanho), formato, 0, altura - 0.01));
  }
}

function adicionarBoca(grupo, tipoDaBoca, formato, opcoes, ajuste) {
  const escala = converterTamanho(ajuste);
  const altura = ALTURA_DA_BOCA + VARIACAO_DA_ALTURA * ajuste.altura;
  const largura = LARGURA_DA_BOCA * escala;
  const boca = criarDesenho(obterTexturaDaBoca(tipoDaBoca), opcoes, largura, largura * 0.5);
  grupo.add(colocarNoRosto(boca, formato, 0, altura));
  boca.userData.largura = largura;
  boca.userData.alturaNormal = boca.position.y;
  return boca;
}

// ---------- Orelhas (polígonos-folha, sem espessura) ----------
// Contornos no plano x (para fora) / y (para cima), da orelha DIREITA; a esquerda é espelhada.
const CONTORNOS_DAS_ORELHAS = {
  humana: [[0, -0.07], [0.07, -0.04], [0.08, 0.06], [0.03, 0.1], [-0.01, 0.03]],
  pontuda: [[0, -0.06], [0.07, -0.03], [0.22, 0.2], [0.04, 0.1], [-0.01, 0.03]],
  caida: [[0, 0.06], [0.08, 0.02], [0.09, -0.18], [0.03, -0.24], [-0.02, -0.04]],
  felina: [[-0.09, 0], [0.09, 0], [0.0, 0.2]],
  urso: [[-0.07, 0], [0.07, 0], [0.08, 0.08], [0, 0.145], [-0.08, 0.08]],
};

function adicionarFolhaDaOrelha(pai, tipo, material, opcoes) {
  const pontos = CONTORNOS_DAS_ORELHAS[tipo].map(([x, y]) => [x, y, 0]);
  pai.add(criarPeca(obterGeometria('orelha-' + tipo, () => criarFolha(pontos)), material));
  if (!opcoes.materialUnico) {
    // Contorno da folha: cópia preta maior, um pouco atrás
    const contorno = criarPeca(
      obterGeometria('contornoDaOrelha-' + tipo, () => criarGeometriaDoContornoDaFolha(pontos, 1.22, [0, 0, -0.006])),
      obterMaterialDoContornoDaFolha(opcoes)
    );
    contorno.userData.ehContorno = true;
    pai.add(contorno);
  }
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
      calcularPontoNaCabeca(formato, topo * 0.72 + VARIACAO_DA_ALTURA_DAS_ORELHAS * ajuste.altura * 0.5, lado * (ehFelina ? 0.6 : 0.8), 1.12, ponto);
      orelha.position.copy(ponto);
      orelha.rotation.z = -lado * 0.35; // inclinadas para fora
      adicionarFolhaDaOrelha(orelha, ehFelina ? 'felina' : 'urso', materialDaPele, opcoes);
      if (!opcoes.materialUnico) {
        const desenho = criarDesenho(obterTexturaDaOrelha(ehFelina ? 'triangulo' : 'redonda'), opcoes, ehFelina ? 0.13 : 0.12, (ehFelina ? 0.18 : 0.13) * (4 / 3));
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
      adicionarFolhaDaOrelha(folha, contornos[tipoDasOrelhas] || 'humana', materialDaPele, opcoes);
      folha.scale.setScalar(tamanhosHumanos[tipoDasOrelhas] || 1);
      if (!opcoes.materialUnico && tipoDasOrelhas !== 'caidas') {
        const ehPontuda = tipoDasOrelhas === 'pontudas';
        const desenho = criarDesenho(obterTexturaDaOrelha(ehPontuda ? 'triangulo' : 'humana'), opcoes, ehPontuda ? 0.09 : 0.08, (ehPontuda ? 0.2 : 0.15) * (4 / 3));
        desenho.position.set(ehPontuda ? 0.08 : 0.035, ehPontuda ? 0.06 : 0.015, 0.003);
        if (ehPontuda) desenho.rotation.z = -0.75;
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
// Cabelo (MODELAGEM.md 3): mechas-folha GROSSAS e LONGAS em camadas, cobrindo a cabeça
// inteira, do topo até a nuca, com costeletas na frente das orelhas e franja na testa.
// Cada mecha tem contorno preto e degradê da raiz (mais escura) até a ponta (mais clara).
// ======================================================================

const FOLGA_DA_CASCA = 1.045; // casca de cabelo por baixo das mechas, um pouco maior que a cabeça
const FOLGA_DAS_MECHAS = 1.07;
const CENTRO_DA_CABECA = new THREE.Vector3(0, -0.05, 0);
const PARA_BAIXO = new THREE.Vector3(0, -1, 0);
const PARA_TRAS = new THREE.Vector3(0, 0, -1);
const LINHA_DO_CABELO_NA_TESTA = 0.19;
const LINHA_DO_CABELO_NOS_LADOS = 0.08; // logo acima das orelhas
const LINHA_DO_CABELO_NA_NUCA = -0.24;

// Altura da linha do cabelo em cada ângulo: alta na testa, acima das orelhas nos lados,
// e descendo até a nuca atrás.
function medirLinhaDoCabelo(angulo) {
  const frente = Math.cos(angulo); // 1 na frente, -1 atrás
  return frente > 0
    ? LINHA_DO_CABELO_NOS_LADOS + (LINHA_DO_CABELO_NA_TESTA - LINHA_DO_CABELO_NOS_LADOS) * frente
    : LINHA_DO_CABELO_NOS_LADOS + (LINHA_DO_CABELO_NA_NUCA - LINHA_DO_CABELO_NOS_LADOS) * -frente;
}

// Casca: cobre o couro cabeludo inteiro por baixo das mechas (sem buracos entre elas).
// Os anéis seguem as alturas do perfil da cabeça, para a pele não aparecer entre eles.
function criarCascaDoCabelo(formato, luz) {
  const topo = formato.perfil[formato.perfil.length - 1][1];
  const alturas = [LINHA_DO_CABELO_NA_NUCA - 0.02];
  for (const [, altura] of formato.perfil) {
    if (altura > alturas[0] + 0.03 && altura < topo - 0.001) alturas.push(altura);
  }
  const ponto = new THREE.Vector3();
  const aneis = alturas.map((alturaDoAnel, indice) => ({
    luz: luz * (0.7 + 0.3 * (indice / alturas.length)),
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
  { altura: 'coroa', de: 0, ate: 360, quantidade: 5, comprimento: comprimento * 1.15, largura: 0.24, direcao: 'baixo', curva },
  { altura: 0.22, de: 45, ate: 315, quantidade: 6, comprimento, largura: 0.22, direcao: 'baixo', curva },
  { altura: 0.02, de: 120, ate: 240, quantidade: 3, comprimento, largura: 0.22, direcao: 'baixo', curva: curva * 0.6 },
];
const COSTELETAS = (comprimento = 0.17) => [
  { altura: 0.07, angulos: [66, -66], comprimento, largura: 0.08, direcao: 'baixo', curva: 0.05 },
];
const FRANJA = (comprimento, quantidade = 3, abertura = 34) => [
  { altura: 0.26, de: -abertura, ate: abertura, quantidade, comprimento, largura: 0.16, direcao: 'baixo', curva: 0.12, incluirFim: true },
];

const PENTEADOS = {
  curto: [...COBERTURA(0.22, 0.18), ...FRANJA(0.15), ...COSTELETAS(0.15)],
  tigela: [...COBERTURA(0.26, 0.05), ...FRANJA(0.16, 4, 40), ...COSTELETAS(0.15)],
  franja: [...COBERTURA(0.25), ...FRANJA(0.22, 4, 42), ...COSTELETAS()],
  topete: [
    ...COBERTURA(0.24),
    { altura: 0.3, de: -28, ate: 28, quantidade: 3, comprimento: 0.3, largura: 0.18, direcao: 'cima', curva: -0.3, incluirFim: true },
    ...COSTELETAS(),
  ],
  espetado: [
    { altura: 'coroa', de: 0, ate: 360, quantidade: 5, comprimento: 0.38, largura: 0.22, direcao: 'fora', levantar: 0.75, curva: -0.1 },
    { altura: 0.2, de: 45, ate: 315, quantidade: 6, comprimento: 0.34, largura: 0.2, direcao: 'fora', levantar: 0.4, curva: -0.1 },
    { altura: 0.0, de: 120, ate: 240, quantidade: 3, comprimento: 0.26, largura: 0.2, direcao: 'baixo', curva: 0.2 },
    ...FRANJA(0.2, 3, 30),
    ...COSTELETAS(0.2),
  ],
  moicano: [
    // Laterais raspadas (só a casca escura) e uma crista de mechas em pé no meio
    { altura: 0.26, angulos: [0], comprimento: 0.3, largura: 0.18, direcao: 'cima', curva: -0.2 },
    { altura: 'coroa', angulos: [0, 180], comprimento: 0.38, largura: 0.2, direcao: 'cima', curva: -0.15 },
    { altura: 0.22, angulos: [180], comprimento: 0.34, largura: 0.2, direcao: 'cima', levantar: 0.6, curva: -0.1 },
    { altura: 0.0, angulos: [180], comprimento: 0.26, largura: 0.18, direcao: 'fora', levantar: 0.4, curva: 0 },
    ...COSTELETAS(0.12),
  ],
  rabo: [
    ...COBERTURA(0.22, 0.1),
    ...FRANJA(0.15, 3, 28),
    ...COSTELETAS(),
    // Rabo de cavalo: feixe de mechas longas saindo da nuca
    { altura: 0.12, angulos: [170, 190], comprimento: 0.5, largura: 0.15, direcao: 'baixo', levantar: -0.1, curva: 0.35 },
  ],
  coque: [...COBERTURA(0.2, 0.1), ...FRANJA(0.14, 3, 28), ...COSTELETAS()],
  chiquinhas: [
    ...COBERTURA(0.22, 0.12),
    ...FRANJA(0.16),
    ...COSTELETAS(),
    { altura: 0.16, angulos: [88, 104, -88, -104], comprimento: 0.4, largura: 0.15, direcao: 'fora', levantar: -0.35, curva: 0.25 },
  ],
  longo: [
    ...COBERTURA(0.3, 0.2),
    { altura: 0.0, de: 80, ate: 280, quantidade: 5, comprimento: 0.55, largura: 0.22, direcao: 'baixo', curva: 0.08 },
    ...FRANJA(0.22, 4, 42),
    ...COSTELETAS(0.34),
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

// Monta as mechas do penteado. Devolve [geometria das mechas, geometria dos contornos].
function criarGeometriasDoPenteado(formato, tipoDoCabelo) {
  const construtor = criarConstrutorDeMechas();
  const construtorDoContorno = criarConstrutorDeMechas();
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
      criarMecha(construtor, baseDaMecha, direcao, paraForaDaMecha, fileira.comprimento, fileira.largura, fileira.curva ?? 0.2, construtorDoContorno);
    }
  }
  return [construtor.criarGeometria(), construtorDoContorno.criarGeometria()];
}

function adicionarCabelo(grupo, tipoDoCabelo, formato, opcoes) {
  if (tipoDoCabelo === 'careca' || !PENTEADOS[tipoDoCabelo]) return;
  // Degradê da raiz até a ponta: o único lugar com degradê, como pede o guia
  const material = obterMaterial(opcoes.roupa?.cabelo ?? COR_DO_CABELO, opcoes, { degrade: true });
  // Moicano: laterais raspadas, casca bem mais escura
  const luzDaCasca = tipoDoCabelo === 'moicano' ? 0.45 : 0.85;
  adicionarPecaComContorno(grupo, 'casca-' + formato.id + '-' + luzDaCasca, () => criarCascaDoCabelo(formato, luzDaCasca), material, opcoes, CONTORNO_DA_CABECA);

  const [geometriaDasMechas, geometriaDosContornos] = obterGeometria(
    'penteado-' + formato.id + '-' + tipoDoCabelo, () => criarGeometriasDoPenteado(formato, tipoDoCabelo)
  );
  grupo.add(new THREE.Mesh(geometriaDasMechas, material));
  if (!opcoes.materialUnico) {
    const contornos = new THREE.Mesh(geometriaDosContornos, obterMaterialDoContornoDaFolha(opcoes));
    contornos.userData.ehContorno = true;
    grupo.add(contornos);
  }

  if (tipoDoCabelo === 'coque') {
    // Coque facetado no alto da nuca
    const topo = formato.perfil[formato.perfil.length - 1][1];
    const ponto = calcularPontoNaCabeca(formato, topo * 0.68, Math.PI, FOLGA_DA_CASCA);
    const coque = new THREE.Group();
    coque.position.set(0, ponto.y + 0.04, ponto.z - 0.06);
    coque.rotation.x = -0.5;
    adicionarPecaComContorno(coque, 'coque', () => criarPecaPorAneis([
      { y: -0.09, pontos: anelRedondo(5, 0.07, 0.07), luz: 0.7 },
      { y: 0.0, pontos: anelRedondo(5, 0.13, 0.12), luz: 0.95 },
      { y: 0.1, pontos: anelRedondo(5, 0.08, 0.08), luz: 1.1 },
    ]), material, opcoes, CONTORNO_DA_CABECA);
    grupo.add(coque);
  }
}

// Remove as peças antigas. Geometrias e materiais ficam guardados para reaproveitar.
function esvaziarGrupo(grupo) {
  while (grupo.children.length > 0) grupo.remove(grupo.children[0]);
}
