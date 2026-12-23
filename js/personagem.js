// Modelo do personagem: um MACAQUINHO (versão 1.0.2, pedido do dono), fofo e redondo como os
// moradores desde a versão 1.0.44 (etapa R11). Segue o MODELAGEM.md:
// - cada parte é um ovo, um tubo ou um anel facetado, do mesmo kit dos moradores (montadorFofo.js);
//   a cabeça, com as expressões, fica em rostoDoMacaco.js;
// - CONTORNO preto com "casco invertido" em volta das peças (menos as do rosto);
// - sombra TOON de 2 tons e cores chapadas: pelo MARROM; cara, barriga, mãos e pés cor de
//   PÊSSEGO; as roupinhas são de enfeite (versão 1.0.54, modelosDasRoupas.js);
// - esqueleto de juntas, animado girando as peças (os nomes das juntas são os do personagem
//   antigo, então todas as animações continuam valendo); rabo comprido enrolado na ponta, que
//   balança (animacaoDoPersonagem.js).
// As ferramentas daqui (materiais, contorno, juntas) também são usadas pelos outros modelos.
// Não há mais personalização (saiu na versão 1.0.2): todo personagem é este macaquinho.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { anelRedondo, criarPecaPorAneis, criarFolha, montarSemMaisLados, criarGeometriaDoContorno, criarGeometriaDoContornoDaFolha } from './geometriaFacetada.js';
import { achatarLugares, criarMontador } from './montadorFofo.js';
import { montarCabeca } from './rostoDoMacaco.js';
import { porRoupas, roupaCobreOTopete } from './modelosDasRoupas.js';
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
// Braços e pernas fininhos (versão 1.0.11): contorno fino, para o traço preto não ficar mais grosso
// que o próprio braço e o corpo parecer de uma peça só
const CONTORNO_DOS_MEMBROS = 0.012;

// ---------- Medidas (em metros, com os pés em y = 0) ----------
// Versão 1.0.44 (etapa R11, pedido do dono: "faça o personagem fofinho que nem os npcs"): a cabeça é
// quase metade da altura (1,41 m, a mesma de antes), o corpo é uma gotinha e os membros são curtos e
// cheinhos. As medidas da cabeça ficam no rostoDoMacaco.js.
export const ALTURA_DO_QUADRIL = 0.355; // 0,49 até a versão 1.0.43
export const COMPRIMENTO_DA_COXA = 0.095; // 0,16
export const COMPRIMENTO_DA_CANELA = 0.095; // 0,17
const ALTURA_DO_OMBRO_NO_TRONCO = 0.205; // medida a partir do tronco
const LARGURA_DOS_OMBROS = 0.17; // distância do centro até cada braço
const LARGURA_DO_QUADRIL = 0.095; // distância do centro até cada perna
const RAIO_DO_BRACO = 0.054; // 0,042
const RAIO_DA_PERNA = 0.072; // 0,046
const COMPRIMENTO_DO_BRACO = 0.15; // 0,18
const COMPRIMENTO_DO_ANTEBRACO = 0.15;
export const METADE_DO_ANTEBRACO = COMPRIMENTO_DO_ANTEBRACO / 2; // do meio do antebraço até o pulso
const ALTURA_DA_CABECA_NO_TRONCO = 0.64;
// Rabo: curvas de cada pedaço (radianos), da base à ponta
const CURVAS_DO_RABO = [1.25, 0.35, 0.35, 0.45, 1.0, 1.1, 1.1];
const COMPRIMENTO_DO_PEDACO_DO_RABO = 0.095;
const GROSSURA_DO_RABO = 0.042;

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
export function obterMaterial(cor, opcoes, { brilho = 0x000000, degrade = false, liso = false } = {}) {
  if (opcoes.materialUnico) return opcoes.materialUnico;
  const chave = 'toon|' + cor + '|' + brilho + '|' + degrade + '|' + liso + '|' + Boolean(opcoes.usarCurvatura);
  if (!materiaisGuardados.has(chave)) {
    const material = new THREE.MeshToonMaterial({
      color: cor, emissive: brilho, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, side: THREE.DoubleSide, vertexColors: degrade,
    });
    material.flatShading = !liso; // cada face com uma cor: quinas bem visíveis
    materiaisGuardados.set(chave, prepararComCurvatura(material, opcoes));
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

// Pedaço do rabo: tubo de 7 lados, afinando
const criarPedacoDoRabo = (indice) => criarPecaPorAneis([1, 0].map((fim) => {
  const raio = GROSSURA_DO_RABO * (1 - (indice + fim) * 0.1);
  return { y: -COMPRIMENTO_DO_PEDACO_DO_RABO * fim + 0.01 * (1 - fim), pontos: anelRedondo(7, raio, raio) };
}), { fecharEmCima: false });

// Apaga o que houver no grupo e monta o macaquinho nele, com os pés em y = 0.
// opcoes: { usarCurvatura, materialUnico (silhueta), expressao }; para a macaquinha (versão
// 1.0.26): corDoPelo, corDaCara e comLaco (laço rosa e cílios). roupas: ids do roupas.js (versão 1.0.54).
// roupaDeBicho: o tipo do bicho vestido (versão 1.0.72, roupasDeBicho.js); roupaDourada: em tons de ouro (o raro, 1.0.73).
// Devolve as juntas (para a animação), os encaixes das mãos e o rosto (rostoDoMacaco.js).
export function montarPersonagem(grupo, opcoes = {}) {
  return montarSemMaisLados(() => montarPersonagemNoGrupo(grupo, opcoes));
}

function montarPersonagemNoGrupo(grupo, opcoes) {
  while (grupo.children.length > 0) grupo.remove(grupo.children[0]); // geometrias e materiais ficam guardados
  const roupas = opcoes.roupas ?? [];
  const pelo = opcoes.corDoPelo ?? COR_DO_PELO;
  const cara = opcoes.corDaCara ?? COR_DA_CARA;
  const juntas = []; // todas, para achatar as peças de cada uma no fim
  const criarJuntaEm = (pai, x, y, z) => {
    const junta = criarJunta(x, y, z);
    pai.add(junta);
    juntas.push(junta);
    return junta;
  };
  // Um montador por tipo de peça: os dois lados usam as mesmas geometrias
  const montar = (nome) => criarMontador('macaco-' + nome, opcoes, true);
  // Membro: cápsula de "comprimento", um pouco mais grossa em cima, com as pontas redondas (as
  // pontas entram uma na outra e a junta não abre quando dobra)
  const porMembro = (junta, nome, comprimento, raioDeCima, raioDeBaixo) => montar(nome).aneis(junta, pelo, [
    { y: -comprimento - raioDeBaixo * 0.75, pontos: anelRedondo(8, raioDeBaixo * 0.55, raioDeBaixo * 0.55) },
    { y: -comprimento, pontos: anelRedondo(8, raioDeBaixo, raioDeBaixo) },
    { y: 0, pontos: anelRedondo(8, raioDeCima, raioDeCima) },
    { y: raioDeCima * 0.75, pontos: anelRedondo(8, raioDeCima * 0.55, raioDeCima * 0.55), luz: 1.05 },
  ], [0, 0, 0], CONTORNO_DOS_MEMBROS);

  // Quadril: raiz do esqueleto. Pernas, tronco e rabo saem dele.
  const quadril = criarJuntaEm(grupo, 0, ALTURA_DO_QUADRIL, 0);
  montar('bacia').ovo(quadril, pelo, [0, 0, 0], [0.185, 0.125, 0.165]);

  // ----- Pernas curtas: coxa → canela → pé redondo -----
  const pernas = [];
  const joelhos = [];
  const tornozelos = [];
  for (const lado of [-1, 1]) {
    const perna = criarJuntaEm(quadril, lado * LARGURA_DO_QUADRIL, -0.05, 0);
    porMembro(perna, 'coxa', COMPRIMENTO_DA_COXA, RAIO_DA_PERNA * 1.08, RAIO_DA_PERNA);
    const joelho = criarJuntaEm(perna, 0, -COMPRIMENTO_DA_COXA, 0);
    porMembro(joelho, 'canela', COMPRIMENTO_DA_CANELA, RAIO_DA_PERNA, RAIO_DA_PERNA * 0.95);
    const tornozelo = criarJuntaEm(joelho, 0, -COMPRIMENTO_DA_CANELA, 0);
    montar('pe').ovo(tornozelo, cara, [0, -0.057, 0.045], [0.085, 0.06, 0.125]);
    pernas.push(perna);
    joelhos.push(joelho);
    tornozelos.push(tornozelo);
  }

  // ----- Rabo comprido, enrolado na ponta: uma corrente de juntas (balança andando) -----
  const rabo = [];
  let paiDoRabo = quadril;
  for (let indice = 0; indice < CURVAS_DO_RABO.length; indice++) {
    const pedaco = indice === 0 ? criarJuntaEm(paiDoRabo, 0, 0, -0.13) : criarJuntaEm(paiDoRabo, 0, -COMPRIMENTO_DO_PEDACO_DO_RABO, 0);
    pedaco.rotation.x = CURVAS_DO_RABO[indice];
    pedaco.userData.curva = CURVAS_DO_RABO[indice]; // a animação balança em volta desta curva
    adicionarPecaComContorno(pedaco, 'macaco-rabo' + indice, () => criarPedacoDoRabo(indice), obterMaterial(pelo, opcoes), opcoes, CONTORNO_DOS_MEMBROS);
    rabo.push(pedaco);
    paiDoRabo = pedaco;
  }

  // ----- Tronco: uma gotinha com a barriga clara → cabeça -----
  const tronco = criarJuntaEm(quadril, 0, 0.05, 0);
  const peito = montar('peito').ovo(tronco, pelo, [0, 0.085, 0], [0.225, 0.25, 0.195], { fino: 0.42, lados: 12 }).children[0];
  montar('barriga').ovo(tronco, cara, [0, 0.05, 0.05], [0.16, 0.175, 0.162], { fino: 0.25, contorno: 0 });
  const cabeca = criarJuntaEm(tronco, 0, ALTURA_DA_CABECA_NO_TRONCO, 0);
  const gruposDoRosto = montarCabeca(cabeca, { pelo, cara, ehFemea: Boolean(opcoes.comLaco), semTopete: roupaCobreOTopete(roupas) || roupaDeBichoCobreOTopete(opcoes.roupaDeBicho) }, opcoes);

  // ----- Braço → antebraço → mão (as juntas se chamam "ombro" e "cotovelo") -----
  const ombros = [];
  const cotovelos = [];
  const encaixesDasMaos = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJuntaEm(tronco, lado * LARGURA_DOS_OMBROS, ALTURA_DO_OMBRO_NO_TRONCO, 0);
    porMembro(ombro, 'braco', COMPRIMENTO_DO_BRACO, RAIO_DO_BRACO * 1.05, RAIO_DO_BRACO);
    const cotovelo = criarJuntaEm(ombro, 0, -COMPRIMENTO_DO_BRACO, 0);
    porMembro(cotovelo, 'antebraco', METADE_DO_ANTEBRACO, RAIO_DO_BRACO, RAIO_DO_BRACO * 0.97);
    // Encaixe da mão, no meio do antebraço: a metade de baixo dele e a mão, uma bolinha com o
    // polegar no lado de dentro (x = -lado). O tapa aumenta este encaixe; a arma escondida entra aqui.
    const encaixeDaMao = criarJuntaEm(cotovelo, 0, -METADE_DO_ANTEBRACO, 0);
    porMembro(encaixeDaMao, 'punho', METADE_DO_ANTEBRACO, RAIO_DO_BRACO * 0.97, RAIO_DO_BRACO * 0.95);
    montar('mao').ovo(encaixeDaMao, cara, [0, -METADE_DO_ANTEBRACO - 0.075, 0], [0.078, 0.085, 0.062]);
    montar('polegar').ovo(encaixeDaMao, cara, [-lado * 0.07, -METADE_DO_ANTEBRACO - 0.055, 0.01], [0.028, 0.045, 0.028], { lados: 8, contorno: CONTORNO_DOS_MEMBROS, giro: [0, 0, -lado * 0.7] });
    ombros.push(ombro);
    cotovelos.push(cotovelo);
    encaixesDasMaos.push(encaixeDaMao);
  }
  porRoupas(roupas, { cabeca, tronco, ombros }, opcoes);
  const roupaDeBicho = montarRoupaDeBicho(opcoes.roupaDeBicho, { cabeca, tronco }, criarJuntaEm, opcoes);
  const manter = [...juntas, ...gruposDoRosto];
  for (const junta of manter) achatarLugares(junta, manter);

  // Índice 0 = lado esquerdo do personagem (x negativo), 1 = direito
  const partes = {
    quadril,
    tronco,
    peito,
    cabeca,
    rabo,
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
    roupaDeBicho, // versão 1.0.72
  };
  // Menos pedidos de desenho: junta as peças paradas de cada junta (o peito respira: fica de fora)
  juntarPecasParadas(grupo, [peito]);
  grupo.userData.partes = partes;
  return partes;
}
