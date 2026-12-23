// Modelo do personagem: um MACAQUINHO fofo, de cabeça grande. Segue o MODELAGEM.md:
// - o corpo é UMA pele só, que dobra nas juntas (peleDoMacaquinho.js); a forma está em corpoDoMacaquinho.js, as
//   mãos em maosDoMacaquinho.js e os desenhos do rosto em rostoDoMacaco.js;
// - CONTORNO preto com "casco invertido", sombra TOON de 2 tons e cores chapadas: pelo MARROM; cara, barriga, mãos
//   e pés cor de PÊSSEGO; de roupa, só os bichos vestidos (roupasDeBicho.js);
// - esqueleto de juntas, animado girando as peças (os nomes das juntas são os do personagem
//   antigo, então todas as animações continuam valendo); rabo comprido enrolado na ponta, que
//   balança (animacaoDoPersonagem.js).
// As ferramentas daqui (materiais, contorno, juntas) também são usadas pelos outros modelos.
// Não há mais personalização (saiu na versão 1.0.2): todo personagem é este macaquinho.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { criarFolha, montarSemMaisLados, criarGeometriaDoContorno, criarGeometriaDoContornoDaFolha } from './geometriaFacetada.js';
import { achatarLugares } from './montadorFofo.js';
import { virarMetal } from './dourado.js';
import { montarLaco } from './rostoDoMacaco.js';
import { montarPeleDoMacaquinho, soltarPeleDoMacaquinho } from './peleDoMacaquinho.js';
import { montarRoupaDeBicho, roupaDeBichoCobreOTopete } from './roupasDeBicho.js';

export { definirExpressao, EXPRESSOES } from './rostoDoMacaco.js';

// Cores do macaquinho (decisão do dono: marrom com a cara clara). Versão 1.0.8 (pedido do dono:
// combinar com a ilha): caramelo mais claro e quente, cara cor de areia
const COR_DO_PELO = 0xb0622c;
const COR_DA_CARA = 0xffd9a8; // pêssego: máscara, barriga, mãos, pés e dentro das orelhas
export const COR_DO_CONTORNO = 0x0c0610;

// Espessura do contorno de cada tipo de peça (em metros).
// (Estas ferramentas também são usadas por outros modelos, como os mobs e os chefes.)
export const CONTORNO_DO_CORPO = 0.02;
export const CONTORNO_DOS_DETALHES = 0.01;
// ---------- Lugares das juntas (em metros, com os pés em y = 0) ----------
// A pele (corpoDoMacaquinho.js) foi modelada em cima destes números: se um mudar, ela precisa ser gravada de novo.
export const ALTURA_DO_QUADRIL = 0.355;
export const COMPRIMENTO_DA_COXA = 0.095;
export const COMPRIMENTO_DA_CANELA = 0.095;
const ALTURA_DO_OMBRO_NO_TRONCO = 0.205; // medida a partir do tronco
const LARGURA_DOS_OMBROS = 0.17; // distância do centro até cada braço
const LARGURA_DO_QUADRIL = 0.095; // distância do centro até cada perna
const COMPRIMENTO_DO_BRACO = 0.15;
const COMPRIMENTO_DO_ANTEBRACO = 0.15;
export const METADE_DO_ANTEBRACO = COMPRIMENTO_DO_ANTEBRACO / 2; // do meio do antebraço até o pulso
const ALTURA_DA_CABECA_NO_TRONCO = 0.64;
// Rabo: curvas de cada pedaço (radianos), da base à ponta
const CURVAS_DO_RABO = [1.15, 0.3, 0.38, 0.55, 0.8, 0.95, 1.05];
const COMPRIMENTO_DO_PEDACO_DO_RABO = 0.095;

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

// Curvatura do mundo (curvatura.js) quando pedida (o modelo na fase); o visualizador não usa
function prepararComCurvatura(material, opcoes) {
  return opcoes.usarCurvatura ? aplicarCurvaturaDoMundo(material) : material;
}

// Material toon de 2 tons. opcoes: { usarCurvatura, materialUnico (silhueta) }.
// degrade: usa a "luz" guardada nos vértices (só no cabelo, como pede o guia).
// liso: a sombra segue as normais da geometria, sem quina por face (corpo redondo do macaquinho,
// versão 1.0.44: com faces pequenas, a sombra de 2 tons virava um xadrez).
// ehOuro: brilha como metal (dourado.js, versão 1.0.75).
export function obterMaterial(cor, opcoes, { brilho = 0x000000, degrade = false, liso = false, ehOuro = false } = {}) {
  if (opcoes.materialUnico) return opcoes.materialUnico;
  const chave = 'toon|' + cor + '|' + brilho + '|' + degrade + '|' + liso + '|' + ehOuro + '|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    const material = new THREE.MeshToonMaterial({
      color: cor, emissive: brilho, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, side: THREE.DoubleSide, vertexColors: degrade,
    });
    material.flatShading = !liso; // cada face com uma cor: quinas bem visíveis
    prepararComCurvatura(material, opcoes);
    materiaisGuardados.set(chave, ehOuro ? virarMetal(material) : material);
  }
  return materiaisGuardados.get(chave);
}

// Contorno de casco invertido: preto, desenhado só pelo lado de dentro
export function obterMaterialDoContorno(opcoes) {
  const chave = 'contorno|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    materiaisGuardados.set(chave, prepararComCurvatura(new THREE.MeshBasicMaterial({ color: COR_DO_CONTORNO, side: THREE.BackSide }), opcoes));
  }
  return materiaisGuardados.get(chave);
}

// Contorno das folhas (mechas, orelhas): preto dos dois lados, atrás da folha
export function obterMaterialDoContornoDaFolha(opcoes) {
  const chave = 'contornoDaFolha|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    materiaisGuardados.set(chave, prepararComCurvatura(new THREE.MeshBasicMaterial({ color: COR_DO_CONTORNO, side: THREE.DoubleSide }), opcoes));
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
  // Contorno do mesmo tamanho e no mesmo lugar só brigava com a folha (manchas e cicatrizes saíam
  // pretas até a versão 1.0.45): nesse caso, sem contorno
  const semContorno = aumentoDoContorno === 1 && deslocamentoParaTras.every((valor) => valor === 0);
  if (opcoes.materialUnico || semContorno) return;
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
// Corpo inteiro: o macaquinho (versão 1.0.2; fofo e redondo desde a 1.0.44, etapa R11)
// ======================================================================

// Apaga o que houver no grupo e monta o macaquinho nele, com os pés em y = 0.
// opcoes: { usarCurvatura, materialUnico (silhueta), expressao }; para a macaquinha (versão
// 1.0.26): corDoPelo, corDaCara e comLaco (laço rosa e cílios; só ele tem a orelha mordida).
// roupaDeBicho: o tipo do bicho vestido (versão 1.0.72, roupasDeBicho.js); roupaDourada: em tons de ouro (o raro, 1.0.73).
// ehDeOuro: a pele inteira de metal, menos o rosto (a estátua, 1.0.75).
// Devolve as juntas (para a animação), os encaixes das mãos e o rosto (rostoDoMacaco.js).
export function montarPersonagem(grupo, opcoes = {}) {
  return montarSemMaisLados(() => montarPersonagemNoGrupo(grupo, opcoes));
}

function montarPersonagemNoGrupo(grupo, opcoes) {
  soltarPeleDoMacaquinho(grupo);
  while (grupo.children.length > 0) grupo.remove(grupo.children[0]); // geometrias e materiais ficam guardados
  const juntas = []; // todas, para achatar as peças de cada uma no fim
  const criarJuntaEm = (pai, x, y, z) => {
    const junta = criarJunta(x, y, z);
    pai.add(junta);
    juntas.push(junta);
    return junta;
  };

  // Quadril: raiz do esqueleto. Pernas, tronco e rabo saem dele.
  const quadril = criarJuntaEm(grupo, 0, ALTURA_DO_QUADRIL, 0);

  // ----- Pernas curtas: coxa → canela → pé -----
  const pernas = [];
  const joelhos = [];
  const tornozelos = [];
  for (const lado of [-1, 1]) {
    const perna = criarJuntaEm(quadril, lado * LARGURA_DO_QUADRIL, -0.05, 0);
    const joelho = criarJuntaEm(perna, 0, -COMPRIMENTO_DA_COXA, 0);
    pernas.push(perna);
    joelhos.push(joelho);
    tornozelos.push(criarJuntaEm(joelho, 0, -COMPRIMENTO_DA_CANELA, 0));
  }

  // ----- Rabo comprido, enrolado na ponta: uma corrente de juntas (balança andando) -----
  const rabo = [];
  let paiDoRabo = quadril;
  for (let indice = 0; indice < CURVAS_DO_RABO.length; indice++) {
    const pedaco = indice === 0 ? criarJuntaEm(paiDoRabo, 0, 0, -0.12) : criarJuntaEm(paiDoRabo, 0, -COMPRIMENTO_DO_PEDACO_DO_RABO, 0);
    pedaco.rotation.x = CURVAS_DO_RABO[indice];
    pedaco.userData.curva = CURVAS_DO_RABO[indice]; // a animação balança em volta desta curva
    rabo.push(pedaco);
    paiDoRabo = pedaco;
  }

  // ----- Tronco → peito (só respira: estica a pele) e cabeça -----
  const tronco = criarJuntaEm(quadril, 0, 0.05, 0);
  const peito = criarJuntaEm(tronco, 0, 0, 0);
  const cabeca = criarJuntaEm(tronco, 0, ALTURA_DA_CABECA_NO_TRONCO, 0);

  // ----- Braço → antebraço → mão (as juntas se chamam "ombro" e "cotovelo") -----
  const ombros = [];
  const cotovelos = [];
  const encaixesDasMaos = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJuntaEm(tronco, lado * LARGURA_DOS_OMBROS, ALTURA_DO_OMBRO_NO_TRONCO, 0);
    const cotovelo = criarJuntaEm(ombro, 0, -COMPRIMENTO_DO_BRACO, 0);
    // Encaixe da mão, no meio do antebraço. O tapa aumenta este encaixe; a arma escondida entra aqui.
    encaixesDasMaos.push(criarJuntaEm(cotovelo, 0, -METADE_DO_ANTEBRACO, 0));
    ombros.push(ombro);
    cotovelos.push(cotovelo);
  }
  if (opcoes.comLaco) montarLaco(cabeca, opcoes);
  const roupaDeBicho = montarRoupaDeBicho(opcoes.roupaDeBicho, { cabeca, tronco }, criarJuntaEm, opcoes);
  for (const junta of juntas) achatarLugares(junta, juntas);

  // Índice 0 = lado esquerdo do personagem (x negativo), 1 = direito
  const partes = {
    quadril,
    tronco,
    peito,
    cabeca,
    rabo,
    rosto: null, // preenchido logo abaixo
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
    roupaDeBicho, // versão 1.0.72
  };
  // Menos pedidos de desenho: junta as peças paradas (das roupas) de cada junta
  juntarPecasParadas(grupo);
  // A pele, por último: dobra com as juntas. O índice do pedaço do rabo vira nome: rabo0, rabo1...
  const juntasDaPele = { ...partes, ...Object.fromEntries(rabo.map((pedaco, indice) => ['rabo' + indice, pedaco])) };
  partes.rosto = montarPeleDoMacaquinho(grupo, juntasDaPele, {
    pelo: opcoes.corDoPelo ?? COR_DO_PELO,
    cara: opcoes.corDaCara ?? COR_DA_CARA,
    ehFemea: Boolean(opcoes.comLaco),
    temOrelhaMordida: !opcoes.comLaco,
    ehDeOuro: Boolean(opcoes.ehDeOuro),
    semTopete: roupaDeBichoCobreOTopete(opcoes.roupaDeBicho),
  }, opcoes);
  grupo.userData.partes = partes;
  return partes;
}
