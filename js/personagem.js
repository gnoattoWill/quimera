// Modelo do personagem: um MACAQUINHO (versão 1.0.2, pedido do dono: "Faça o personagem um
// macaquinho com as proporções da cabeça maior e as maos pes e orelhas maiores tambem").
// Segue o MODELAGEM.md (modelos de RPG de PS1 + anime de traço grosso):
// - cada parte é uma geometria própria com vértices posicionados à mão (geometriaFacetada.js),
//   facetada e angulosa. Nada de cubos, esferas ou cilindros prontos;
// - partes finas (orelhas, máscara, barriga, topete) são "folhas" sem espessura;
// - CONTORNO preto grosso com "casco invertido" em volta de cada peça;
// - sombra TOON de 2 tons e cores chapadas: pelo MARROM; cara, barriga, mãos e pés cor de
//   PÊSSEGO; sem roupa (decisão do dono);
// - rosto desenhado com traço grosso (texturasDoRosto.js), com EXPRESSÕES trocáveis;
// - esqueleto de juntas, animado girando as peças (os nomes das juntas são os do personagem
//   antigo, então todas as animações continuam valendo); rabo comprido enrolado na ponta, que
//   balança (animacaoDoPersonagem.js);
// - orçamento: cerca de 500 triângulos (sem contar o contorno).
// Não há mais personalização (saiu na versão 1.0.2): todo personagem é este macaquinho.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterTexturaDoOlho, oOlhoBrilha, obterTexturaDaSobrancelha, obterTexturaDaBoca, obterTexturaDaBocaAberta,
  obterTexturaDoNariz,
} from './texturasDoRosto.js';
import {
  anelRedondo, criarPecaPorAneis, criarFolha, criarQuadrado, montarComMaisLados,
  estaComMaisLados,
  criarGeometriaDoContorno, criarGeometriaDoContornoDaFolha,
} from './geometriaFacetada.js';

// Cores do macaquinho (decisão do dono: marrom com a cara clara). Versão 1.0.8 (pedido do dono:
// combinar com a ilha): caramelo mais claro e quente, cara cor de areia
const COR_DO_PELO = 0xb0622c;
const COR_DA_CARA = 0xffd9a8; // pêssego: máscara, focinho, barriga, mãos, pés e dentro das orelhas
const COR_DO_CONTORNO = 0x0c0610;
// Desenhos do rosto (ids de texturasDoRosto.js)
const ROSTO_DO_MACACO = { olhos: 'cartoon', sobrancelha: 'curtas', boca: 'sorriso' };

// Espessura do contorno de cada tipo de peça (em metros).
// (Estas ferramentas também são usadas por outros modelos, como os mobs e os chefes.)
export const CONTORNO_DA_CABECA = 0.034; // a cabeça é encolhida depois, então fica ~3 cm
export const CONTORNO_DO_CORPO = 0.02;
export const CONTORNO_DAS_MAOS_E_BOTAS = 0.026;
export const CONTORNO_DOS_DETALHES = 0.01;
// Braços e pernas fininhos (versão 1.0.11): contorno fino, para o traço preto não ficar mais grosso
// que o próprio braço e o corpo parecer de uma peça só
const CONTORNO_DOS_MEMBROS = 0.012;

// ---------- Medidas (em metros, com os pés em y = 0) ----------
// Cabeça BEM grande (mais de 1/3 da altura), tronco baixo e quadrado, braços sem ombro, mãos, pés
// e orelhas bem grandes (versão 1.0.3, pedido do dono).
// Versão 1.0.11 (pedido do dono: "diminua a altura da perna"): pernas mais curtas
export const ALTURA_DO_QUADRIL = 0.49; // 0,62 até a versão 1.0.10
export const COMPRIMENTO_DA_COXA = 0.16; // 0,22
export const COMPRIMENTO_DA_CANELA = 0.17; // 0,24
// Versão 1.0.10 (pedido do dono): tronco BEM menor e braços e pernas fininhos
const ALTURA_DO_TRONCO = 0.17; // peito (0,24 até a versão 1.0.9; era 0,38 antes da 1.0.3)
const ALTURA_DO_OMBRO_NO_TRONCO = 0.15; // medida a partir do quadril: o braço sai do alto do peito
const LARGURA_DOS_OMBROS = 0.17; // distância do centro até cada braço (0,29 até a versão 1.0.9)
const LARGURA_DO_QUADRIL = 0.065; // distância do centro até cada perna (era 0,1)
const RAIO_DO_BRACO = 0.042; // braços e pernas finos (eram ~0,09 a 0,11)
const RAIO_DA_PERNA = 0.046;
const COMPRIMENTO_DO_BRACO = 0.18; // 0,2 até a versão 1.0.10 (braços acompanham as pernas mais curtas)
const COMPRIMENTO_DO_ANTEBRACO = 0.18;
export const METADE_DO_ANTEBRACO = COMPRIMENTO_DO_ANTEBRACO / 2; // do meio do antebraço até o pulso
const RAIO_DO_MEIO_DO_ANTEBRACO = 0.04; // grossura do antebraço no meio dele (era 0,1)
const ALTURA_DA_CABECA_NO_TRONCO = 0.54; // desce junto com a cabeça menor (0,6 na 1.0.10; 0,66 até a 1.0.9)
// A cabeça é desenhada com raio ~0,4 e encolhida aqui. Versão 1.0.11 (pedido do dono: "diminua um
// pouco a cabeça"): 0,8 (era 0,92)
const ESCALA_DA_CABECA = 0.8;
const AUMENTO_DA_NUCA = 1.08; // a parte de trás do crânio é um pouco mais funda que a da frente
const TAMANHO_DAS_MAOS = 1.45; // mãos grandes (1,7 até a versão 1.0.10; menores desde a 1.0.11, com as pernas mais curtas)
const TAMANHO_DOS_PES = 1.6; // (1,3 na versão 1.0.2)
const RAIO_DA_ORELHA = 0.16; // orelha redonda e bem grande (0,12 na versão 1.0.2)
// Rabo: pedaços em corrente; cada número é quanto aquele pedaço dobra (radianos, para cima).
// O primeiro aponta para trás e um pouco para baixo; os últimos enrolam a ponta.
const CURVAS_DO_RABO = [1.25, 0.35, 0.35, 0.45, 1.0, 1.1, 1.1];
const COMPRIMENTO_DO_PEDACO_DO_RABO = 0.1;
const GROSSURA_DO_RABO = 0.036;

// Formato da cabeça: perfil [raio, altura] do queixo ao topo, número de lados e largura.
// 6 lados: uma face da frente larga e reta para o rosto. Versão 1.0.9 (dobro de polígonos): os
// lados ficam 6 e o perfil ganha um anel no meio de cada par, numa curva suave (mais redonda).
const PERFIL_SIMPLES_DA_CABECA = [[0, -0.36], [0.3, -0.3], [0.42, -0.05], [0.4, 0.2], [0.24, 0.37], [0, 0.41]];
const FORMATO_DA_CABECA = { lados: 6, escalaX: 1.15, perfil: suavizarPerfil(PERFIL_SIMPLES_DA_CABECA) };

// Põe um ponto entre cada par do perfil, na curva que passa pelos pontos (Catmull-Rom)
function suavizarPerfil(perfil) {
  const suave = [];
  for (let i = 0; i < perfil.length - 1; i++) {
    const anterior = perfil[Math.max(0, i - 1)];
    const atual = perfil[i];
    const proximo = perfil[i + 1];
    const depois = perfil[Math.min(perfil.length - 1, i + 2)];
    suave.push(atual);
    suave.push([0, 1].map((eixo) => (-anterior[eixo] + 9 * atual[eixo] + 9 * proximo[eixo] - depois[eixo]) / 16));
  }
  suave.push(perfil[perfil.length - 1]);
  return suave;
}

// Rosto (em relação ao centro da cabeça)
const ALTURA_DOS_OLHOS = 0.05;
const ALTURA_DAS_SOBRANCELHAS = 0.185;
const ALTURA_DA_MASCARA = 0.06;
const ALTURA_DO_FOCINHO = -0.16;
const ALTURA_DAS_ORELHAS = 0.02;
const DISTANCIA_DOS_OLHOS_AO_CENTRO = 0.145; // olhos mais separados (0,11 na versão 1.0.2)
const TAMANHO_DO_OLHO = 0.22; // e maiores (0,18)
const LARGURA_DA_SOBRANCELHA = 0.15;
const LARGURA_DA_BOCA = 0.17;
const COMPRIMENTO_DO_FOCINHO = 0.1;
const AFASTAMENTO_DO_ROSTO = 0.006; // descola um pouco os desenhos da pele
// Máscara clara em forma de coração em volta dos olhos (plano x/y, colada na face da frente)
const PONTOS_DA_MASCARA = [
  [0, 0.09], [0.09, 0.15], [0.18, 0.13], [0.22, 0.05], [0.2, -0.07], [0.12, -0.14], [0, -0.16],
  [-0.12, -0.14], [-0.2, -0.07], [-0.22, 0.05], [-0.18, 0.13], [-0.09, 0.15],
].map(([x, y]) => [x * 1.1, y * 1.15, 0]); // maior desde a versão 1.0.3, para os olhos maiores e separados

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

// Curvatura do mundo (curvatura.js) quando pedida (o modelo na fase); o visualizador não usa
function prepararComCurvatura(material, opcoes) {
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
    materiaisGuardados.set(chave, prepararComCurvatura(material, opcoes));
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
    materiaisGuardados.set(chave, prepararComCurvatura(new THREE.MeshToonMaterial(configuracao), opcoes));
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

// Bacia: pequena e redonda (versão 1.0.10: cantos arredondados; antes era uma caixa de 4 lados)
const criarBacia = () => criarPecaPorAneis([
  { y: -0.08, pontos: anelRedondo(8, 0.1, 0.075), luz: 0.9 },
  { y: -0.04, pontos: anelRedondo(8, 0.135, 0.1) },
  { y: 0.06, pontos: anelRedondo(8, 0.14, 0.105) },
], { fecharEmCima: false });

// Membros de 4 lados (seção quadrada com uma face reta virada para a frente).
// Com o dobro de polígonos (versão 1.0.9): 8 lados e um anel no meio, um pouco mais gordo.
function criarAneisDoMembro(comprimento, raioDeCima, raioDeBaixo, temAnelNoMeio = true) {
  const aneis = [{ y: -comprimento, pontos: anelRedondo(4, raioDeBaixo, raioDeBaixo) }];
  if (temAnelNoMeio && estaComMaisLados()) {
    const raioDoMeio = ((raioDeCima + raioDeBaixo) / 2) * 1.06;
    aneis.push({ y: 0.01 - (comprimento + 0.01) / 2, pontos: anelRedondo(4, raioDoMeio, raioDoMeio) });
  }
  aneis.push({ y: 0.01, pontos: anelRedondo(4, raioDeCima, raioDeCima) });
  return aneis;
}
const criarMembro = (comprimento, raioDeCima, raioDeBaixo, temAnelNoMeio = true) => criarPecaPorAneis(
  criarAneisDoMembro(comprimento, raioDeCima, raioDeBaixo, temAnelNoMeio), { fecharEmbaixo: false, fecharEmCima: false });

// Triângulo isósceles visto de cima (pé): ponta fina atrás, no calcanhar, e a base larga na frente,
// nos dedos. As quinas são só um pouco arredondadas, para o contorno não fazer bico.
const FRACAO_DA_QUINA_DO_PE = 0.12;
const anelDoPe = (meiaLargura, tras, frente) => arredondarCantos(
  [[0, -tras], [-meiaLargura, frente], [meiaLargura, frente]], FRACAO_DA_QUINA_DO_PE);

// Pé chato em TRIÂNGULO ISÓSCELES (versão 1.0.11, pedido do dono; na 1.0.10 era uma prancha):
// placa chata com a base larga na frente (os dedos) e a ponta no calcanhar, com um tornozelo fino
// em cima. TAMANHO_DOS_PES aumenta a sola.
const criarPe = () => criarPecaPorAneis([
  { y: -0.115, pontos: anelDoPe(0.1 * TAMANHO_DOS_PES, 0.1, 0.22 * TAMANHO_DOS_PES), luz: 0.85 },
  { y: -0.085, pontos: anelDoPe(0.105 * TAMANHO_DOS_PES, 0.105, 0.225 * TAMANHO_DOS_PES) },
  { y: -0.06, pontos: anelDoPe(0.09 * TAMANHO_DOS_PES, 0.09, 0.2 * TAMANHO_DOS_PES), luz: 1.1 },
], {});
const criarTornozelo = () => criarPecaPorAneis([
  { y: -0.07, pontos: anelRedondo(4, 0.05, 0.05) },
  { y: 0.02, pontos: anelRedondo(4, RAIO_DA_PERNA * 0.85, RAIO_DA_PERNA * 0.85) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Tronco pequeno e redondinho (versão 1.0.10, pedido do dono: bem menor e de cantos arredondados;
// antes era uma caixa de 4 lados). Os braços saem dos lados, perto do alto.
const criarPeito = () => criarPecaPorAneis([
  { y: 0.0, pontos: anelRedondo(8, 0.13, 0.1) },
  { y: ALTURA_DO_TRONCO * 0.55, pontos: anelRedondo(8, 0.15, 0.11) },
  { y: ALTURA_DO_TRONCO, pontos: anelRedondo(8, 0.13, 0.095), luz: 1.1 },
  { y: ALTURA_DO_TRONCO + 0.03, pontos: anelRedondo(8, 0.07, 0.05), luz: 1.15 },
], { fecharEmbaixo: false });

// Barriga clara: folha oval colada na frente do tronco
const PONTOS_DA_BARRIGA = Array.from({ length: 8 }, (_, indice) => {
  const angulo = (indice / 8) * Math.PI * 2;
  return [Math.cos(angulo) * 0.07, ALTURA_DO_TRONCO * 0.5 + Math.sin(angulo) * 0.06, 0.112];
});

const criarPescoco = () => criarPecaPorAneis([
  { y: ALTURA_DO_TRONCO - 0.02, pontos: anelRedondo(4, 0.05, 0.05) },
  { y: ALTURA_DO_TRONCO + 0.13, pontos: anelRedondo(4, 0.045, 0.045) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Braço sem ombro (versão 1.0.3, pedido do dono): o mesmo membro de 4 lados, fechado em cima
const criarBraco = () => criarPecaPorAneis(criarAneisDoMembro(COMPRIMENTO_DO_BRACO, RAIO_DO_BRACO * 1.1, RAIO_DO_BRACO), { fecharEmbaixo: false });

// Mão de LUVA aberta (versão 1.0.11, pedido do dono: "mãos com menos polígonos, junte os dedos em
// uma peça e faça uma parte diferente para o polegar"; na 1.0.10 eram 4 dedos separados em leque).
// A palma e os dedos são uma pá achatada só (de frente para +z), que alarga nos dedos e tem a
// ponta redonda; o polegar é outra peça, saindo do lado de dentro. O pulso fica em y = 0 e os dedos
// apontam para baixo. Sem o dobro de lados: a mão é pequena e fica leve (~60 triângulos).
const GROSSURA_DA_MAO = 0.017; // metade da espessura da palma
const criarMao = () => criarPecaPorAneis([
  { y: -0.165, pontos: anelRedondo(6, 0.035, GROSSURA_DA_MAO * 0.6, true, false), luz: 0.85 },
  { y: -0.14, pontos: anelRedondo(6, 0.068, GROSSURA_DA_MAO * 0.85, true, false), luz: 0.9 },
  { y: -0.07, pontos: anelRedondo(6, 0.072, GROSSURA_DA_MAO, true, false) },
  { y: -0.015, pontos: anelRedondo(6, 0.055, GROSSURA_DA_MAO, true, false) },
  { y: 0.005, pontos: anelRedondo(6, 0.042, GROSSURA_DA_MAO * 0.9, true, false), luz: 1.1 },
]);
// Polegar: dedo gordinho de 4 lados com a ponta redonda, apontando para -y a partir da base
const COMPRIMENTO_DO_POLEGAR = 0.075;
const GIRO_DO_POLEGAR = 0.9; // quanto ele abre para o lado de dentro (radianos)
const criarPolegar = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DO_POLEGAR, pontos: anelRedondo(4, 0.01, 0.008, true, false) },
  { y: -COMPRIMENTO_DO_POLEGAR + 0.018, pontos: anelRedondo(4, 0.02, 0.015, true, false) },
  { y: 0.012, pontos: anelRedondo(4, 0.019, 0.014, true, false) },
]);

// Bolinha de junta (ombro, cotovelo, pulso, quadril, joelho, tornozelo): esfera facetada de 6 lados,
// da cor do pelo, que cobre a emenda entre duas peças. Assim braço e perna parecem um tubo só,
// dobrando, em vez de peças soltas (versão 1.0.11, pedido do dono: "as partes do corpo parecem
// desconectadas").
const criarBolinhaDeJunta = (raio) => criarPecaPorAneis([
  { y: -raio, pontos: [[0, 0]] },
  { y: -raio * 0.5, pontos: anelRedondo(6, raio * 0.87, raio * 0.87, true, false) },
  { y: raio * 0.5, pontos: anelRedondo(6, raio * 0.87, raio * 0.87, true, false) },
  { y: raio, pontos: [[0, 0]] },
]);
const RAIO_DA_JUNTA_DO_BRACO = RAIO_DO_BRACO * 1.12;
const RAIO_DA_JUNTA_DA_PERNA = RAIO_DA_PERNA * 1.12;

// Pedaço do rabo: tubo de 4 lados (8 com o dobro), afinando; curto, sem anel no meio
const criarPedacoDoRabo = (indice) => criarMembro(
  COMPRIMENTO_DO_PEDACO_DO_RABO,
  GROSSURA_DO_RABO * (1 - indice * 0.12),
  GROSSURA_DO_RABO * (1 - (indice + 1) * 0.12),
  false,
);

// ======================================================================
// Corpo inteiro: o macaquinho (versão 1.0.2)
// ======================================================================

// Apaga o que houver no grupo e monta o macaquinho nele, com os pés em y = 0.
// opcoes: { usarCurvatura, materialUnico (silhueta), expressao }; para a macaquinha (versão
// 1.0.26): corDoPelo, corDaCara e comLaco (laço rosa na cabeça).
// Devolve as juntas (para a animação), os encaixes das mãos e o rosto.
export function montarPersonagem(grupo, opcoes = {}) {
  return montarComMaisLados(() => montarPersonagemNoGrupo(grupo, opcoes)); // dobro de lados (versão 1.0.9)
}

function montarPersonagemNoGrupo(grupo, opcoes) {
  esvaziarGrupo(grupo);
  const materialDoPelo = obterMaterial(opcoes.corDoPelo ?? COR_DO_PELO, opcoes);
  const materialDaCara = obterMaterial(opcoes.corDaCara ?? COR_DA_CARA, opcoes);

  // Quadril: raiz do esqueleto. Pernas, tronco e rabo saem dele.
  const quadril = criarJunta(0, ALTURA_DO_QUADRIL, 0);
  grupo.add(quadril);
  adicionarPecaComContorno(quadril, 'bacia', criarBacia, materialDoPelo, opcoes, CONTORNO_DO_CORPO);

  // ----- Pernas: coxa → canela → pé -----
  const pernas = [];
  const joelhos = [];
  const tornozelos = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * LARGURA_DO_QUADRIL, -0.05, 0);
    adicionarPecaComContorno(perna, 'coxa', () => criarMembro(COMPRIMENTO_DA_COXA, RAIO_DA_PERNA * 1.1, RAIO_DA_PERNA), materialDoPelo, opcoes, CONTORNO_DOS_MEMBROS);
    adicionarBolinhaDeJunta(perna, RAIO_DA_JUNTA_DA_PERNA, materialDoPelo, opcoes);

    const joelho = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    adicionarPecaComContorno(joelho, 'canela', () => criarMembro(COMPRIMENTO_DA_CANELA, RAIO_DA_PERNA, RAIO_DA_PERNA * 0.85), materialDoPelo, opcoes, CONTORNO_DOS_MEMBROS);
    adicionarBolinhaDeJunta(joelho, RAIO_DA_JUNTA_DA_PERNA * 0.95, materialDoPelo, opcoes);

    const tornozelo = criarJunta(0, -COMPRIMENTO_DA_CANELA, 0);
    adicionarPecaComContorno(tornozelo, 'tornozelo', criarTornozelo, materialDoPelo, opcoes, CONTORNO_DOS_DETALHES);
    adicionarBolinhaDeJunta(tornozelo, RAIO_DA_PERNA * 0.95, materialDoPelo, opcoes);
    adicionarPecaComContorno(tornozelo, 'pe', criarPe, materialDaCara, opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
    joelho.add(tornozelo);

    perna.add(joelho);
    quadril.add(perna);
    pernas.push(perna);
    joelhos.push(joelho);
    tornozelos.push(tornozelo);
  }

  // ----- Rabo comprido, enrolado na ponta: uma corrente de juntas (balança andando) -----
  const rabo = [];
  let paiDoRabo = quadril;
  for (let indice = 0; indice < CURVAS_DO_RABO.length; indice++) {
    const pedaco = indice === 0 ? criarJunta(0, -0.02, -0.1) : criarJunta(0, -COMPRIMENTO_DO_PEDACO_DO_RABO, 0);
    pedaco.rotation.x = CURVAS_DO_RABO[indice];
    pedaco.userData.curva = CURVAS_DO_RABO[indice]; // a animação balança em volta desta curva
    adicionarPecaComContorno(pedaco, 'rabo' + indice, () => criarPedacoDoRabo(indice), materialDoPelo, opcoes, CONTORNO_DOS_DETALHES);
    paiDoRabo.add(pedaco);
    rabo.push(pedaco);
    paiDoRabo = pedaco;
  }

  // ----- Tronco → pescoço → cabeça -----
  const tronco = criarJunta(0, 0.05, 0);
  quadril.add(tronco);
  adicionarPecaComContorno(tronco, 'peito', criarPeito, materialDoPelo, opcoes, CONTORNO_DO_CORPO);
  const peito = tronco.children[0];
  tronco.add(criarPeca(obterGeometria('barriga', () => criarFolha(PONTOS_DA_BARRIGA)), materialDaCara));
  adicionarPecaComContorno(tronco, 'pescoco', criarPescoco, materialDoPelo, opcoes, CONTORNO_DOS_DETALHES);

  const cabeca = criarJunta(0, ALTURA_DA_CABECA_NO_TRONCO, 0);
  cabeca.scale.setScalar(ESCALA_DA_CABECA);
  montarCabeca(cabeca, opcoes);
  tronco.add(cabeca);

  // ----- Braço → antebraço → mão (sem ombro desde a versão 1.0.3) -----
  const ombros = [];
  const cotovelos = [];
  const encaixesDasMaos = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJunta(lado * LARGURA_DOS_OMBROS, ALTURA_DO_OMBRO_NO_TRONCO, 0);
    // A junta continua se chamando "ombro" (a animação gira o braço por ela), mas sem peça
    adicionarPecaComContorno(ombro, 'bracoSemOmbro', criarBraco, materialDoPelo, opcoes, CONTORNO_DOS_MEMBROS);
    adicionarBolinhaDeJunta(ombro, RAIO_DA_JUNTA_DO_BRACO * 1.08, materialDoPelo, opcoes);

    // Antebraço: fino no cotovelo e bem largo no punho, em duas metades.
    const cotovelo = criarJunta(0, -COMPRIMENTO_DO_BRACO, 0);
    adicionarPecaComContorno(cotovelo, 'antebracoDeCima', () => criarMembro(METADE_DO_ANTEBRACO, RAIO_DO_BRACO, RAIO_DO_MEIO_DO_ANTEBRACO), materialDoPelo, opcoes, CONTORNO_DOS_MEMBROS);
    adicionarBolinhaDeJunta(cotovelo, RAIO_DA_JUNTA_DO_BRACO, materialDoPelo, opcoes);

    // Encaixe da mão, no meio do antebraço: a metade de baixo do antebraço e a mão.
    // A arma escondida (armas.js) entra aqui também.
    const encaixeDaMao = criarJunta(0, -METADE_DO_ANTEBRACO, 0);
    encaixeDaMao.add(criarMaoDoMacaco(lado, materialDoPelo, materialDaCara, opcoes));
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
  };
  // Menos pedidos de desenho: junta as peças paradas de cada junta (o peito respira: fica de fora)
  juntarPecasParadas(grupo, [peito]);
  grupo.userData.partes = partes;
  return partes;
}

// Metade de baixo do antebraço (pelo) + mão grande (cor da cara).
// lado: -1 ou 1. O meio do antebraço fica em y = 0; o pulso em y = -METADE_DO_ANTEBRACO.
function criarMaoDoMacaco(lado, materialDoPelo, materialDaCara, opcoes) {
  const grupo = new THREE.Group();
  adicionarPecaComContorno(grupo, 'antebracoDeBaixo', () => criarMembro(METADE_DO_ANTEBRACO, RAIO_DO_MEIO_DO_ANTEBRACO, RAIO_DO_BRACO * 1.05), materialDoPelo, opcoes, CONTORNO_DOS_MEMBROS);
  const palma = criarJunta(0, -METADE_DO_ANTEBRACO, 0);
  palma.scale.setScalar(TAMANHO_DAS_MAOS); // pedido do dono: mãos maiores
  adicionarPecaComContorno(palma, 'maoDeLuva', criarMao, materialDaCara, opcoes, CONTORNO_DOS_MEMBROS);
  // Polegar: peça separada, no lado de dentro (x = -lado), aberto para fora da palma
  const polegar = criarJunta(-lado * 0.05, -0.03, 0.004);
  polegar.rotation.z = -lado * GIRO_DO_POLEGAR;
  adicionarPecaComContorno(polegar, 'polegar', criarPolegar, materialDaCara, opcoes, CONTORNO_DOS_MEMBROS);
  palma.add(polegar);
  grupo.add(palma);
  return grupo;
}

// Bolinha da cor do pelo no ponto da junta (veja criarBolinhaDeJunta)
function adicionarBolinhaDeJunta(junta, raio, material, opcoes) {
  const nome = 'bolinhaDeJunta' + Math.round(raio * 1000);
  adicionarPecaComContorno(junta, nome, () => criarBolinhaDeJunta(raio), material, opcoes, CONTORNO_DOS_MEMBROS);
}

// ======================================================================
// Cabeça do macaquinho
// ======================================================================
//
// Sólido de 6 lados com uma FACE RETA e larga na frente e a nuca um pouco mais funda, todo de
// pelo. Na frente, uma MÁSCARA clara em forma de coração (em volta dos olhos) e um FOCINHO claro
// saltado, com as narinas e a boca desenhadas nele. Orelhas grandes e redondas dos lados e um
// topete de 3 pontas no alto.

// Raio do perfil (até as quinas) numa altura, interpolando entre os pontos
function medirRaioDoPerfil(altura) {
  const perfil = FORMATO_DA_CABECA.perfil;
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

// Anel da cabeça numa altura: polígono com uma face reta na frente; atrás, mais fundo.
// Versão 1.0.10 (pedido do dono: cantos arredondados): cada quina vira uma curvinha de 3 pontos;
// o meio de cada face (onde fica o rosto) continua reto.
const FRACAO_DO_CANTO_REDONDO = 0.22; // quanto de cada lado da face entra na curva da quina
function anelDaCabeca(raio) {
  const quinas = anelRedondo(FORMATO_DA_CABECA.lados, raio, raio, true, false);
  return arredondarCantos(quinas, FRACAO_DO_CANTO_REDONDO).map(([x, z]) => [x, z < 0 ? z * AUMENTO_DA_NUCA : z]);
}

// Troca cada quina de um polígono [[x, z], ...] por 3 pontos numa curva (entrada, meio, saída)
function arredondarCantos(pontos, fracao) {
  const redondo = [];
  for (let i = 0; i < pontos.length; i++) {
    const quina = pontos[i];
    const anterior = pontos[(i - 1 + pontos.length) % pontos.length];
    const proximo = pontos[(i + 1) % pontos.length];
    const entrada = [0, 1].map((eixo) => quina[eixo] + (anterior[eixo] - quina[eixo]) * fracao);
    const saida = [0, 1].map((eixo) => quina[eixo] + (proximo[eixo] - quina[eixo]) * fracao);
    redondo.push(entrada, [0, 1].map((eixo) => entrada[eixo] * 0.25 + quina[eixo] * 0.5 + saida[eixo] * 0.25), saida);
  }
  return redondo;
}

function criarGeometriaDaCabeca() {
  return criarPecaPorAneis(FORMATO_DA_CABECA.perfil.map(([raio, altura]) => ({
    y: altura,
    pontos: raio > 0.001 ? anelDaCabeca(raio) : [[0, 0]],
  })));
}

// Ponto na superfície da cabeça (folga 1) ou de uma casca maior (folga > 1).
// ângulo 0 = frente, PI = nuca, PI/2 = lado direito da tela. Considera as faces retas.
function calcularPontoNaCabeca(altura, angulo, folga, alvo) {
  const anguloDeUmaFace = (Math.PI * 2) / FORMATO_DA_CABECA.lados;
  const distanciaAteOCentroDaFace = angulo - Math.round(angulo / anguloDeUmaFace) * anguloDeUmaFace;
  const raio = (medirRaioDoPerfil(altura) * Math.cos(Math.PI / FORMATO_DA_CABECA.lados)) /
    Math.cos(distanciaAteOCentroDaFace);
  const profundidade = Math.cos(angulo) * raio * folga;
  return alvo.set(Math.sin(angulo) * raio * folga, altura * folga, profundidade < 0 ? profundidade * AUMENTO_DA_NUCA : profundidade);
}

// Monta a cabeça (pelo, máscara, focinho, rosto, orelhas e topete) centrada na origem do grupo
function montarCabeca(grupo, opcoes = {}) {
  esvaziarGrupo(grupo);
  const materialDoPelo = obterMaterial(opcoes.corDoPelo ?? COR_DO_PELO, opcoes);
  const materialDaCara = obterMaterial(opcoes.corDaCara ?? COR_DA_CARA, opcoes);

  // Tudo da cabeça fica neste grupo, que estica junto com a escalaX do formato
  const formaDaCabeca = new THREE.Group();
  formaDaCabeca.scale.x = FORMATO_DA_CABECA.escalaX;
  // A cabeça não junta as peças (juntarPecas.js): juntando, o contorno da cabeça
  // aparecia em pontinhos pela borda do rosto. São poucas peças, custa pouco.
  formaDaCabeca.userData.naoJuntarAsPecas = true;
  grupo.add(formaDaCabeca);
  adicionarPecaComContorno(formaDaCabeca, 'cabecaDoMacaco', criarGeometriaDaCabeca, materialDoPelo, opcoes, CONTORNO_DA_CABECA);

  // Máscara clara em volta dos olhos (folha colada na face da frente)
  const mascara = criarPeca(obterGeometria('mascaraDoMacaco', () => criarFolha(PONTOS_DA_MASCARA)), materialDaCara);
  formaDaCabeca.add(colocarNoRosto(mascara, ALTURA_DA_MASCARA, AFASTAMENTO_DO_ROSTO * 0.5));

  // Focinho claro saltado, com as narinas e a boca desenhadas na frente dele
  const focinho = new THREE.Group();
  adicionarPecaComContorno(focinho, 'focinhoDoMacaco', () => criarBlocoDeitado(0.15, 0.085, 0.125, 0.07, COMPRIMENTO_DO_FOCINHO), materialDaCara, opcoes, CONTORNO_DOS_DETALHES);
  formaDaCabeca.add(colocarNoRosto(focinho, ALTURA_DO_FOCINHO, 0));

  adicionarOrelhas(formaDaCabeca, materialDoPelo, materialDaCara, opcoes);
  adicionarTopete(formaDaCabeca, materialDoPelo, opcoes);
  if (opcoes.comLaco) adicionarLaco(formaDaCabeca, opcoes);

  // Silhueta (tanque vazio): sem rosto desenhado
  grupo.userData.rosto = null;
  if (opcoes.materialUnico) return;
  const rosto = { opcoes, tipoDosOlhos: ROSTO_DO_MACACO.olhos, tipoDaBoca: ROSTO_DO_MACACO.boca };
  rosto.olhos = [];
  rosto.sobrancelhas = [];
  rosto.expressao = null;
  const texturaDoOlho = obterTexturaDoOlho(ROSTO_DO_MACACO.olhos);
  for (const lado of [-1, 1]) {
    const olho = criarDesenho(texturaDoOlho, opcoes, TAMANHO_DO_OLHO, TAMANHO_DO_OLHO, lado < 0, oOlhoBrilha(ROSTO_DO_MACACO.olhos));
    formaDaCabeca.add(colocarNoRosto(olho, ALTURA_DOS_OLHOS, AFASTAMENTO_DO_ROSTO * 1.5, lado * DISTANCIA_DOS_OLHOS_AO_CENTRO));
    rosto.olhos.push(olho);
  }
  const texturaDaSobrancelha = obterTexturaDaSobrancelha(ROSTO_DO_MACACO.sobrancelha);
  for (const lado of [-1, 1]) {
    const sobrancelha = criarDesenho(texturaDaSobrancelha, opcoes, LARGURA_DA_SOBRANCELHA, LARGURA_DA_SOBRANCELHA * 0.5, lado < 0);
    // (afastada um pouco mais que os olhos: na testa, a curva da cabeça escondia a sobrancelha)
    formaDaCabeca.add(colocarNoRosto(sobrancelha, ALTURA_DAS_SOBRANCELHAS, AFASTAMENTO_DO_ROSTO * 6, lado * DISTANCIA_DOS_OLHOS_AO_CENTRO));
    rosto.sobrancelhas.push(sobrancelha);
  }
  // Na frente do focinho: narinas em cima, boca embaixo
  const frenteDoFocinho = COMPRIMENTO_DO_FOCINHO + AFASTAMENTO_DO_ROSTO;
  const narinas = criarDesenho(obterTexturaDoNariz('sombra'), opcoes, 0.12, 0.12);
  narinas.position.set(0, 0.035, frenteDoFocinho);
  focinho.add(narinas);
  const boca = criarDesenho(obterTexturaDaBoca(ROSTO_DO_MACACO.boca), opcoes, LARGURA_DA_BOCA, LARGURA_DA_BOCA * 0.5);
  boca.position.set(0, -0.04, frenteDoFocinho);
  boca.userData.largura = LARGURA_DA_BOCA;
  boca.userData.alturaNormal = boca.position.y;
  focinho.add(boca);
  rosto.boca = boca;
  grupo.userData.rosto = rosto;
  definirExpressao(rosto, opcoes.expressao || 'normal');
}

// ---------- Expressões ----------
// Trocam só as texturas do rosto, na hora, sem remontar o personagem.
// Versão 1.0.11 (pedido do dono: "faça expressões pro macaquinho"): feliz (ao capturar), bravo (ao
// atacar), dor (ao apanhar) e tonto (desmaiado). Cada uma diz o desenho dos olhos, das sobrancelhas
// e da boca ('grande' = a boca enorme aberta).
const DESENHOS_DAS_EXPRESSOES = {
  normal: { olhos: ROSTO_DO_MACACO.olhos, sobrancelha: ROSTO_DO_MACACO.sobrancelha, boca: ROSTO_DO_MACACO.boca },
  bocaAberta: { olhos: ROSTO_DO_MACACO.olhos, sobrancelha: ROSTO_DO_MACACO.sobrancelha, boca: 'grande' },
  olhosFechados: { olhos: 'fechados', sobrancelha: ROSTO_DO_MACACO.sobrancelha, boca: ROSTO_DO_MACACO.boca },
  feliz: { olhos: 'felizes', sobrancelha: 'arqueadas', boca: 'grande' },
  bravo: { olhos: ROSTO_DO_MACACO.olhos, sobrancelha: 'bravas', boca: 'reta' },
  dor: { olhos: 'apertados', sobrancelha: 'tristes', boca: 'grande' },
  tonto: { olhos: 'espiral', sobrancelha: 'tristes', boca: 'torto' },
};
export const EXPRESSOES = Object.keys(DESENHOS_DAS_EXPRESSOES);

export function definirExpressao(rosto, expressao) {
  if (!rosto || rosto.expressao === expressao) return;
  rosto.expressao = expressao;
  const { opcoes } = rosto;
  const desenhos = DESENHOS_DAS_EXPRESSOES[expressao] || DESENHOS_DAS_EXPRESSOES.normal;
  const materialDosOlhos = obterMaterialDeDesenho(obterTexturaDoOlho(desenhos.olhos), opcoes, oOlhoBrilha(desenhos.olhos));
  for (const olho of rosto.olhos) olho.material = materialDosOlhos;
  const materialDaSobrancelha = obterMaterialDeDesenho(obterTexturaDaSobrancelha(desenhos.sobrancelha), opcoes);
  for (const sobrancelha of rosto.sobrancelhas) sobrancelha.material = materialDaSobrancelha;

  const boca = rosto.boca;
  if (desenhos.boca === 'grande') {
    // Boca enorme aberta (rindo/gritando): desenho mais alto que a boca normal
    boca.material = obterMaterialDeDesenho(obterTexturaDaBocaAberta(), opcoes);
    boca.scale.set(boca.userData.largura * 1.25, boca.userData.largura * 1.25, 1); // desenho quadrado (128 x 128)
    boca.position.y = boca.userData.alturaNormal - boca.userData.largura * 0.18;
  } else {
    boca.material = obterMaterialDeDesenho(obterTexturaDaBoca(desenhos.boca), opcoes);
    boca.scale.set(boca.userData.largura, boca.userData.largura * 0.5, 1);
    boca.position.y = boca.userData.alturaNormal;
  }
}

// ---------- Rosto ----------

// Profundidade da face da frente numa altura, e a inclinação dela
function medirFrenteDaCabeca(altura) {
  const perfil = FORMATO_DA_CABECA.perfil;
  const encolhimentoDaFace = Math.cos(Math.PI / FORMATO_DA_CABECA.lados); // distância do centro até a face reta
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

// Cola uma peça na face da frente (na altura dada, "posicaoX" para o lado), deitada na mesma
// inclinação da face
function colocarNoRosto(peca, posicaoY, afastamento = AFASTAMENTO_DO_ROSTO, posicaoX = 0) {
  const frente = medirFrenteDaCabeca(posicaoY);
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

// Bloco deitado para a frente (base no rosto, ponta para fora)
function criarBlocoDeitado(larguraDaBase, alturaDaBase, larguraDaPonta, alturaDaPonta, comprimento) {
  const geometria = criarPecaPorAneis([
    { y: 0, pontos: [[larguraDaBase, alturaDaBase], [larguraDaBase, -alturaDaBase], [-larguraDaBase, -alturaDaBase], [-larguraDaBase, alturaDaBase]] },
    { y: comprimento, pontos: [[larguraDaPonta, alturaDaPonta], [larguraDaPonta, -alturaDaPonta], [-larguraDaPonta, -alturaDaPonta], [-larguraDaPonta, alturaDaPonta]] },
  ]);
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// ---------- Orelhas grandes e redondas (folhas, sem espessura) ----------
// Pelo por fora e a parte de dentro clara. Contorno no plano x (para fora) / y (para cima), da
// orelha DIREITA; a esquerda é espelhada.
const PONTOS_DA_ORELHA = Array.from({ length: 8 }, (_, indice) => {
  const angulo = (indice / 8) * Math.PI * 2 + Math.PI; // começa grudada na cabeça
  return [RAIO_DA_ORELHA + Math.cos(angulo) * RAIO_DA_ORELHA, 0.02 + Math.sin(angulo) * RAIO_DA_ORELHA * 1.05, 0];
});
const PONTOS_DE_DENTRO_DA_ORELHA = PONTOS_DA_ORELHA.map(([x, y]) => [
  RAIO_DA_ORELHA + (x - RAIO_DA_ORELHA) * 0.62, 0.02 + (y - 0.02) * 0.62, 0.006,
]);

function adicionarOrelhas(grupo, materialDoPelo, materialDaCara, opcoes) {
  const ponto = new THREE.Vector3();
  for (const lado of [-1, 1]) {
    const orelha = new THREE.Group();
    calcularPontoNaCabeca(ALTURA_DAS_ORELHAS, lado * Math.PI / 2, 0.96, ponto);
    orelha.position.copy(ponto);
    orelha.scale.x = lado; // espelha a orelha da esquerda
    const folha = new THREE.Group();
    adicionarFolhaComContorno(folha, 'orelhaDoMacaco', PONTOS_DA_ORELHA, materialDoPelo, opcoes);
    folha.add(criarPeca(obterGeometria('dentroDaOrelhaDoMacaco', () => criarFolha(PONTOS_DE_DENTRO_DA_ORELHA)), materialDaCara));
    // Costas da orelha: outra folha de pelo atrás do contorno (vista de trás, a câmera do jogo,
    // a orelha fica marrom com a borda preta, e não toda preta)
    if (!opcoes.materialUnico) folha.add(criarPeca(obterGeometria('orelhaDoMacaco', () => criarFolha(PONTOS_DA_ORELHA)), materialDoPelo, 0, 0, -0.012));
    // A folha nasce de frente (+z), apontando para fora (+x): gira só um pouco, para a parte
    // clara de dentro aparecer de frente (orelha de macaco, aberta para os lados)
    folha.rotation.y = 0.3;
    orelha.add(folha);
    grupo.add(orelha);
  }
}

// ---------- Topete: 3 pontas de pelo no alto da cabeça ----------
const PONTOS_DA_PONTA_DO_TOPETE = [[-0.06, 0, 0], [0.06, 0, 0], [0.01, 0.16, -0.04]];
function adicionarTopete(grupo, materialDoPelo, opcoes) {
  const topo = FORMATO_DA_CABECA.perfil[FORMATO_DA_CABECA.perfil.length - 1][1];
  for (const [giro, inclinacao] of [[-0.45, 0.1], [0, 0], [0.45, -0.1]]) {
    const ponta = new THREE.Group();
    ponta.position.set(giro * 0.12, topo - 0.04, 0.05);
    ponta.rotation.set(-0.25, inclinacao, -giro);
    adicionarFolhaComContorno(ponta, 'pontaDoTopete', PONTOS_DA_PONTA_DO_TOPETE, materialDoPelo, opcoes);
    grupo.add(ponta);
  }
}

// Laço rosa da macaquinha (versão 1.0.26): duas abas de 6 lados e o nó, no alto da cabeça, de lado
const COR_DO_LACO = 0xff5fa2;
const criarAbaDoLaco = () => criarPecaPorAneis([
  { y: 0, pontos: [[0, 0]] },
  { y: 0.05, pontos: anelRedondo(6, 0.05, 0.022) },
  { y: 0.12, pontos: anelRedondo(6, 0.07, 0.026) },
  { y: 0.15, pontos: [[0, 0]] },
]);
const criarNoDoLaco = () => criarPecaPorAneis([
  { y: -0.03, pontos: [[0, 0]] },
  { y: -0.015, pontos: anelRedondo(6, 0.035, 0.03) },
  { y: 0.015, pontos: anelRedondo(6, 0.035, 0.03) },
  { y: 0.03, pontos: [[0, 0]] },
]);
function adicionarLaco(grupo, opcoes) {
  const topo = FORMATO_DA_CABECA.perfil[FORMATO_DA_CABECA.perfil.length - 1][1];
  const material = obterMaterial(COR_DO_LACO, opcoes);
  const laco = new THREE.Group();
  laco.position.set(0.13, topo - 0.03, 0.02);
  laco.rotation.z = -0.5; // tombado para o lado
  for (const lado of [-1, 1]) {
    const aba = new THREE.Group();
    aba.rotation.z = lado * -Math.PI / 2; // deitada, saindo para o lado
    adicionarPecaComContorno(aba, 'abaDoLaco', criarAbaDoLaco, material, opcoes, CONTORNO_DOS_DETALHES);
    laco.add(aba);
  }
  adicionarPecaComContorno(laco, 'noDoLaco', criarNoDoLaco, material, opcoes, CONTORNO_DOS_DETALHES);
  grupo.add(laco);
}

// Remove as peças antigas. Geometrias e materiais ficam guardados para reaproveitar.
function esvaziarGrupo(grupo) {
  while (grupo.children.length > 0) grupo.remove(grupo.children[0]);
}
