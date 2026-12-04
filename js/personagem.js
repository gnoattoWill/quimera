// Personagem do jogador e ferramentas de modelagem usadas por todos os modelos do jogo.
//
// PERSONAGEM: vem do arquivo modelos/personagem.fbx, feito pelo dono (preparado em
// modeloDoPersonagem.js). Aqui são montadas as cópias dele (jogador, pessoas nos tanques),
// cada uma com seu próprio esqueleto de juntas, que a animação gira (animacaoDoPersonagem.js).
// As mãos são as armas: a mão do modelo some e a mão do chefe entra no lugar (colocarNaMao).
//
// FERRAMENTAS (Pai, chefes, mobs, cenário), seguindo o MODELAGEM.md:
// - peças com vértices posicionados à mão (geometriaFacetada.js), facetadas;
// - CONTORNO preto grosso com "casco invertido" em volta de cada peça;
// - sombra TOON de 2 tons e cores chapadas;
// - rosto desenhado com traço grosso (texturasDoRosto.js), com EXPRESSÕES trocáveis.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import {
  obterTexturaDoOlho, oOlhoBrilha, obterTexturaDaSobrancelha, obterTexturaDaBoca, obterTexturaDaBocaAberta,
  obterTexturaDaCostura,
} from './texturasDoRosto.js';
import {
  anelRedondo, criarPecaPorAneis, criarFolha, criarQuadrado, criarGeometriaDoContorno, criarGeometriaDoContornoDaFolha,
} from './geometriaFacetada.js';
import { prepararModeloDoPersonagem, MATERIAIS_DO_PERSONAGEM } from './modeloDoPersonagem.js';

const COR_DO_CONTORNO = 0x0c0610;

// Espessura do contorno de cada tipo de peça (em metros).
// Mais grosso na silhueta, na cabeça, nas mãos e nas botas; mais fino nos detalhes.
export const CONTORNO_DA_CABECA = 0.034;
export const CONTORNO_DO_CORPO = 0.02;
export const CONTORNO_DAS_MAOS_E_BOTAS = 0.026;
export const CONTORNO_DOS_DETALHES = 0.01;

// Cabeças facetadas (Pai): a parte de trás do crânio é um pouco mais funda que a da frente
const AUMENTO_DA_NUCA = 1.08;
const AFASTAMENTO_DO_ROSTO = 0.006; // descola um pouco os desenhos da pele

// ---------- Geometrias e materiais reaproveitados ----------
const geometriasGuardadas = new Map();
const materiaisGuardados = new Map();

export function obterGeometria(nome, criarGeometria) {
  if (!geometriasGuardadas.has(nome)) {
    const geometria = criarGeometria();
    // O nome ajuda a conferir o orçamento de cada peça (só se a geometria ainda não tiver um)
    if (geometria.isBufferGeometry && !geometria.name) geometria.name = nome;
    geometriasGuardadas.set(nome, geometria);
  }
  return geometriasGuardadas.get(nome);
}

// Mapa da sombra toon: só 2 tons (sombra e luz), com troca seca entre eles
const MAPA_DE_SOMBRA_DE_2_TONS = (() => {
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
// suave: sombreado liso (modelos que vêm de arquivo, como o personagem do FBX).
export function obterMaterial(cor, opcoes, { brilho = 0x000000, degrade = false, suave = false } = {}) {
  if (opcoes.materialUnico) return opcoes.materialUnico;
  const chave = 'toon|' + cor + '|' + brilho + '|' + degrade + '|' + suave + '|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    const material = new THREE.MeshToonMaterial({
      color: cor, emissive: brilho, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, side: THREE.DoubleSide, vertexColors: degrade,
    });
    material.flatShading = !suave; // facetado: cada face com uma cor, quinas bem visíveis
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
function obterMaterialDoContorno(opcoes) {
  const chave = 'contorno|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    materiaisGuardados.set(chave, prepararParaOHub(new THREE.MeshBasicMaterial({ color: COR_DO_CONTORNO, side: THREE.BackSide }), opcoes));
  }
  return materiaisGuardados.get(chave);
}

// Contorno que já vem pronto no modelo (casco com as faces viradas para dentro):
// preto, desenhado pelo lado da frente das faces
function obterMaterialDoContornoPronto(opcoes) {
  const chave = 'contornoPronto|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    materiaisGuardados.set(chave, prepararParaOHub(new THREE.MeshBasicMaterial({ color: COR_DO_CONTORNO, side: THREE.FrontSide }), opcoes));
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
  pai.add(criarPeca(geometria, material, posicaoX, posicaoY, posicaoZ));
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

// Folha (peça fina, sem volume) com o contorno preto: uma cópia maior, um pouco atrás.
// deslocamentoParaTras: para onde fica o "atrás" da folha ([x, y, z]).
export function adicionarFolhaComContorno(pai, nome, pontos, material, opcoes, aumentoDoContorno = 1.22, deslocamentoParaTras = [0, 0, -0.006]) {
  pai.add(criarPeca(obterGeometria(nome, () => criarFolha(pontos)), material));
  if (opcoes.materialUnico) return;
  const contorno = criarPeca(
    obterGeometria('contorno-' + nome, () => criarGeometriaDoContornoDaFolha(pontos, aumentoDoContorno, deslocamentoParaTras)),
    obterMaterialDoContornoDaFolha(opcoes)
  );
  contorno.userData.ehContorno = true;
  pai.add(contorno);
}

// Junta: um ponto que gira levando junto tudo o que está preso nele
export function criarJunta(posicaoX, posicaoY, posicaoZ) {
  const junta = new THREE.Group();
  junta.position.set(posicaoX, posicaoY, posicaoZ);
  return junta;
}

// ======================================================================
// Personagem do jogador (modelo do FBX)
// ======================================================================

// Cores chapadas de cada parte (a textura original não veio com o arquivo)
const CORES_DO_PERSONAGEM = {
  pele: 0xf6d7c3,
  cabelo: 0x2a2436,
  roupa: 0x2e2a4a,
  saia: 0x44302a,
  sapato: 0x5a3420,
  detalhe: 0xd8d0c0,
};
// Rosto fixo (a criação de personagem agora é só o nome)
const OLHOS_DO_PERSONAGEM = 'cartoon';
const SOBRANCELHAS_DO_PERSONAGEM = 'finas';
const BOCA_DO_PERSONAGEM = 'sorriso';
const ESCALA_DA_MAO_ESCONDIDA = 0.0001; // a mão do modelo encolhe até sumir quando entra a do chefe

// Medidas do esqueleto, usadas pela animação. Começam com valores aproximados e são
// trocadas pelas medidas de verdade quando o modelo termina de carregar.
export let ALTURA_DO_QUADRIL = 0.86;
export let COMPRIMENTO_DA_COXA = 0.38;
export let COMPRIMENTO_DA_CANELA = 0.38;
export let METADE_DO_ANTEBRACO = 0.11; // da costura até o pulso
export const RAIO_DA_COSTURA = 0.035; // grossura do antebraço na linha da costura (para as mãos dos chefes)

let modeloDoPersonagem = null;

// Lê o arquivo do personagem. Chamada uma vez, antes de abrir a primeira tela (principal.js).
export async function carregarPersonagem() {
  modeloDoPersonagem = await prepararModeloDoPersonagem();
  ALTURA_DO_QUADRIL = modeloDoPersonagem.medidas.alturaDoQuadril;
  COMPRIMENTO_DA_COXA = modeloDoPersonagem.medidas.comprimentoDaCoxa;
  COMPRIMENTO_DA_CANELA = modeloDoPersonagem.medidas.comprimentoDaCanela;
  METADE_DO_ANTEBRACO = modeloDoPersonagem.medidas.metadeDoAntebraco;
}

export function contarTriangulosDoPersonagem() {
  return modeloDoPersonagem ? modeloDoPersonagem.quantidadeDeTriangulos : 0;
}

// Material invisível: esconde o contorno pronto na silhueta do tanque vazio
const MATERIAL_INVISIVEL = new THREE.MeshBasicMaterial({ visible: false });

function obterMateriaisDoPersonagem(opcoes) {
  return MATERIAIS_DO_PERSONAGEM.map((nome) => {
    if (nome === 'contorno') return opcoes.materialUnico ? MATERIAL_INVISIVEL : obterMaterialDoContornoPronto(opcoes);
    return obterMaterial(CORES_DO_PERSONAGEM[nome], opcoes, { suave: true });
  });
}

// Desenho colado na superfície: posição e direção (normal) já calculadas
function colarDesenho(desenho, lugar, afastamento = AFASTAMENTO_DO_ROSTO) {
  desenho.position.copy(lugar.posicao).addScaledVector(lugar.normal, afastamento);
  desenho.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), lugar.normal);
  return desenho;
}

// Apaga o que houver no grupo e monta o personagem nele, com os pés em y = 0.
// opcoes: { usarCurvatura, materialUnico (silhueta), expressao }.
// A aparência não muda mais o modelo (a criação de personagem é só o nome); fica no
// parâmetro para os saves e para o futuro.
// Devolve as juntas (para a animação), os encaixes das mãos (para trocar por armas) e o rosto.
export function montarPersonagem(grupo, aparencia, opcoes = {}) {
  esvaziarGrupo(grupo);
  const modelo = modeloDoPersonagem;

  // Esqueleto: as mesmas juntas do resto do jogo, sem giro na pose de descanso
  const juntas = {};
  const ossos = [];
  for (const junta of modelo.juntas) {
    const objeto = criarJunta(junta.posicaoNoPai.x, junta.posicaoNoPai.y, junta.posicaoNoPai.z);
    (junta.pai ? juntas[junta.pai] : grupo).add(objeto);
    juntas[junta.nome] = objeto;
    ossos.push(objeto);
  }

  // Malha única com esqueleto: cada ponto segue a junta (ou as 2 juntas) que mandam nele
  const malha = new THREE.SkinnedMesh(modelo.geometria, obterMateriaisDoPersonagem(opcoes));
  malha.frustumCulled = false; // a caixa dela muda com a animação; é um personagem só, sempre perto
  grupo.add(malha);
  malha.bind(new THREE.Skeleton(ossos, modelo.inversasDosOssos.map((matriz) => matriz.clone())), new THREE.Matrix4());

  // Encaixes das mãos, na linha da costura e apontando ao longo do antebraço:
  // a mão de um chefe entra aqui (colocarNaMao)
  const encaixes = {};
  for (const lado of ['Direito', 'Esquerdo']) {
    const encaixe = new THREE.Group();
    encaixe.position.copy(juntas['antebracoDeBaixo' + lado].position);
    encaixe.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), modelo.direcaoDosAntebracos[lado]);
    juntas['cotovelo' + lado].add(encaixe);
    encaixes[lado] = encaixe;
  }

  // Costuras (GDD 2) e rosto desenhado
  let rosto = null;
  if (!opcoes.materialUnico) {
    for (const costura of modelo.costuras) {
      const desenho = criarDesenho(obterTexturaDaCostura(), opcoes, 0.055, 0.03);
      juntas[costura.junta].add(colarDesenho(desenho, costura, 0.004));
    }
    rosto = montarRosto(juntas.cabeca, modelo.rosto, opcoes);
  }

  // O personagem olha para +z: o lado DIREITO dele fica em x negativo
  const partes = {
    quadril: juntas.quadril,
    tronco: juntas.tronco,
    peito: new THREE.Object3D(), // a animação "respira" no peito; neste modelo não há peça separada
    cabeca: juntas.cabeca,
    rosto,
    pernaDireita: juntas.pernaDireita,
    pernaEsquerda: juntas.pernaEsquerda,
    joelhoDireito: juntas.joelhoDireito,
    joelhoEsquerdo: juntas.joelhoEsquerdo,
    tornozeloDireito: juntas.tornozeloDireito,
    tornozeloEsquerdo: juntas.tornozeloEsquerdo,
    ombroDireito: juntas.ombroDireito,
    ombroEsquerdo: juntas.ombroEsquerdo,
    cotoveloDireito: juntas.cotoveloDireito,
    cotoveloEsquerdo: juntas.cotoveloEsquerdo,
    antebracoDeBaixoDireito: juntas.antebracoDeBaixoDireito,
    antebracoDeBaixoEsquerdo: juntas.antebracoDeBaixoEsquerdo,
    encaixeDaMaoDireita: encaixes.Direito,
    encaixeDaMaoEsquerda: encaixes.Esquerdo,
  };
  grupo.userData.partes = partes;
  return partes;
}

// Olhos, sobrancelhas e boca colados no rosto liso do modelo, presos na junta da cabeça
function montarRosto(cabeca, lugares, opcoes) {
  const largura = lugares.largura;
  const rosto = { opcoes, tipoDosOlhos: OLHOS_DO_PERSONAGEM, tipoDaBoca: BOCA_DO_PERSONAGEM, olhos: [] };
  const tamanhoDoOlho = largura * 0.2;
  lugares.olhos.forEach((lugar, indice) => {
    if (!lugar) return;
    const olho = criarDesenho(obterTexturaDoOlho(OLHOS_DO_PERSONAGEM), opcoes, tamanhoDoOlho, tamanhoDoOlho, indice === 0, oOlhoBrilha(OLHOS_DO_PERSONAGEM));
    cabeca.add(colarDesenho(olho, lugar));
    rosto.olhos.push(olho);
  });
  lugares.sobrancelhas.forEach((lugar, indice) => {
    if (!lugar) return;
    const sobrancelha = criarDesenho(obterTexturaDaSobrancelha(SOBRANCELHAS_DO_PERSONAGEM), opcoes, largura * 0.2, largura * 0.1, indice === 0);
    cabeca.add(colarDesenho(sobrancelha, lugar, AFASTAMENTO_DO_ROSTO * 1.5));
  });
  const larguraDaBoca = largura * 0.2;
  const boca = criarDesenho(obterTexturaDaBoca(BOCA_DO_PERSONAGEM), opcoes, larguraDaBoca, larguraDaBoca * 0.5);
  if (lugares.boca) colarDesenho(boca, lugares.boca);
  cabeca.add(boca);
  boca.userData.largura = larguraDaBoca;
  boca.userData.alturaNormal = boca.position.y;
  rosto.boca = boca;
  definirExpressao(rosto, opcoes.expressao || 'normal');
  return rosto;
}

// Troca a mão do personagem pela mão de um chefe.
// lado: 'esquerda' ou 'direita'. novaPeca: um objeto 3D com a costura em y = 0, pendurado para baixo
// (o pulso fica em y = -METADE_DO_ANTEBRACO). A mão do modelo, da costura para baixo, some.
export function colocarNaMao(partes, lado, novaPeca) {
  const ehEsquerda = lado === 'esquerda';
  const encaixe = ehEsquerda ? partes.encaixeDaMaoEsquerda : partes.encaixeDaMaoDireita;
  const antebracoDoModelo = ehEsquerda ? partes.antebracoDeBaixoEsquerdo : partes.antebracoDeBaixoDireito;
  esvaziarGrupo(encaixe);
  encaixe.add(novaPeca);
  antebracoDoModelo.scale.setScalar(ESCALA_DA_MAO_ESCONDIDA);
}

// ======================================================================
// Cabeças facetadas (usadas pelo Pai)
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

// Quadrado com um desenho. largura e altura em metros; espelhar = lado esquerdo.
export function criarDesenho(textura, opcoes, largura, altura, espelhar = false, brilha = false) {
  const plano = new THREE.Mesh(obterGeometria('quadradoDoDesenho', criarQuadrado), obterMaterialDeDesenho(textura, opcoes, brilha));
  plano.scale.set(espelhar ? -largura : largura, altura, 1);
  return plano;
}

// Remove as peças antigas. Geometrias e materiais ficam guardados para reaproveitar.
function esvaziarGrupo(grupo) {
  while (grupo.children.length > 0) grupo.remove(grupo.children[0]);
}
