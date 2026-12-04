// Modelo do personagem, seguindo o MODELAGEM.md e os desenhos de conceito do dono
// (mandados na conversa): corpo esguio, cabeça facetada de ~1/5 da altura, mão de 3 pontas
// e cabelo em placas grossas e facetadas.
// - cada parte é uma geometria própria com vértices posicionados à mão (geometriaFacetada.js),
//   facetada e angulosa. Nada de cubos, esferas ou cilindros prontos;
// - CONTORNO preto grosso com "casco invertido" em volta de cada peça;
// - sombra TOON de 2 tons (cor + um tom de sombra) e cores chapadas; degradê só no cabelo;
// - rosto desenhado com traço grosso (texturasDoRosto.js), com EXPRESSÕES trocáveis;
// - esqueleto de juntas, animado girando as peças; mãos em encaixes separados (viram armas).
//
// NÍVEIS DE DETALHE: o mesmo personagem pode ser montado com ~256, ~512 ou ~800 triângulos
// (sem contar o contorno). Muda o número de lados e de anéis das peças e de placas no cabelo.
//
// Marca registrada (GDD 2): costura no meio dos antebraços e das panturrilhas.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { completarAparencia, obterCorDaPele } from './aparencia.js';
import {
  obterTexturaDoOlho, oOlhoBrilha, obterTexturaDaSobrancelha, obterTexturaDaBoca, obterTexturaDaBocaAberta,
  obterTexturaDoNariz, obterTexturaDaOrelha, obterTexturaDaCostura,
} from './texturasDoRosto.js';
import {
  anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D, criarFolha, criarQuadrado,
  criarGeometriaDoContorno, criarGeometriaDoContornoDaFolha, juntarGeometrias,
} from './geometriaFacetada.js';

const COR_DA_CAMISA = 0x2e2a4a;
const COR_DO_CINTO = 0x6a4224;
const COR_DA_FIVELA = 0xd8d0c0;
const COR_DO_SHORT = 0x44302a;
const COR_DAS_BOTAS = 0x5a3420;
const COR_DO_CABELO = 0x2a2436; // escuro, como nos desenhos
const COR_DOS_DETALHES_DO_ROSTO = 0x1a1020;
const COR_DO_CONTORNO = 0x0c0610;

// Espessura do contorno de cada tipo de peça (em metros).
// (Estas ferramentas também são usadas por outros modelos, como o Pai, em pai.js.)
export const CONTORNO_DA_CABECA = 0.034;
export const CONTORNO_DO_CORPO = 0.02;
export const CONTORNO_DAS_MAOS_E_BOTAS = 0.026;
export const CONTORNO_DOS_DETALHES = 0.01;
// A cabeça do personagem é desenhada grande (~0,8 de altura) e encolhida: o contorno dela
// é mais grosso no desenho para ficar com ~2 cm depois de encolher
const CONTORNO_DA_CABECA_DO_PERSONAGEM = 0.05;
const CONTORNO_DO_CORPO_DO_PERSONAGEM = 0.016; // o corpo novo é mais fino

// ---------- Medidas (em metros, com os pés em y = 0) ----------
// Pelos desenhos: ~1,7 m, cabeça ~1/5 da altura, ombros retos, cintura fina,
// pernas compridas e braços que chegam no meio da coxa.
export const ALTURA_DO_QUADRIL = 0.86;
export const COMPRIMENTO_DA_COXA = 0.37;
export const COMPRIMENTO_DA_CANELA = 0.37;
const ALTURA_DA_PERNA_NO_QUADRIL = -0.06;
const DISTANCIA_DAS_PERNAS = 0.075;
const ALTURA_DO_TRONCO_NO_QUADRIL = 0.06;
const ALTURA_DO_OMBRO_NO_TRONCO = 0.35; // medida a partir do tronco
const LARGURA_DOS_OMBROS = 0.18; // distância do centro até cada ombro
const COMPRIMENTO_DO_BRACO = 0.26;
const COMPRIMENTO_DO_ANTEBRACO = 0.26;
export const METADE_DO_ANTEBRACO = COMPRIMENTO_DO_ANTEBRACO / 2; // da costura até o pulso
export const RAIO_DA_COSTURA = 0.052; // grossura do antebraço na linha da costura
const ALTURA_DA_CABECA_NO_TRONCO = 0.6;
const ESCALA_DA_CABECA = 0.41; // a cabeça é desenhada com ~0,82 de altura e encolhida para ~0,34 m
const AUMENTO_DA_NUCA = 1.18; // a parte de trás do crânio é bem mais funda que a da frente (desenho de lado)

// Cabeça (desenho de frente e de lado): topo largo e reto, lados quase retos até a bochecha,
// mandíbula afinando até um queixo estreito. Perfil [raio, altura] do queixo ao topo.
// Cada nível de detalhe tem mais ou menos lados e anéis.
// alturasDaCasca: anéis da casca do cabelo (precisa acompanhar as quinas da cabeça para
// a pele não furar o cabelo).
const FORMATOS_DA_CABECA = {
  256: { id: 'c256', lados: 6, escalaX: 0.95, perfil: [[0.17, -0.38], [0.4, -0.08], [0.39, 0.3], [0, 0.44]], alturasDaCasca: [-0.08, 0.3] },
  512: {
    id: 'c512', lados: 8, escalaX: 0.95,
    perfil: [[0.17, -0.38], [0.31, -0.26], [0.4, -0.06], [0.41, 0.2], [0.33, 0.39], [0, 0.44]],
    alturasDaCasca: [-0.06, 0.2, 0.39],
  },
  800: {
    id: 'c800', lados: 10, escalaX: 0.95,
    perfil: [[0.16, -0.38], [0.3, -0.28], [0.39, -0.1], [0.415, 0.1], [0.4, 0.28], [0.3, 0.41], [0, 0.45]],
    alturasDaCasca: [-0.1, 0.28, 0.41],
  },
};

// O que muda em cada nível de detalhe (lados das peças, peças extras e placas do cabelo)
export const NIVEIS_DE_DETALHE = [256, 512, 800];
export const NIVEL_DE_DETALHE_PADRAO = 512;
// secaoDoCabelo: pontos do corte de cada placa (3 = triângulo com a base virada para a cabeça,
// 4 = losango). temDesenhoNaOrelha: o traço de dentro da orelha (só fica bem com mais detalhe).
const DETALHES = {
  256: {
    ladosDoMembro: 3, ladosDoTronco: 6, ladosDaBota: 4, ladosDoDedo: 3, peitoSimples: true,
    temOmbro: false, temCinto: false, temDesenhoNaOrelha: false, cabelo: 'pouco', secaoDoCabelo: 3,
  },
  512: {
    ladosDoMembro: 5, ladosDoTronco: 8, ladosDaBota: 6, ladosDoDedo: 3, peitoSimples: false,
    temOmbro: false, temCinto: true, temDesenhoNaOrelha: true, cabelo: 'medio', secaoDoCabelo: 3,
  },
  800: {
    ladosDoMembro: 6, ladosDoTronco: 10, ladosDaBota: 8, ladosDoDedo: 4, peitoSimples: false,
    temOmbro: true, temCinto: true, temDesenhoNaOrelha: true, cabelo: 'muito', secaoDoCabelo: 4,
  },
};
function obterDetalhe(opcoes) {
  const nivel = DETALHES[opcoes.detalhe] ? opcoes.detalhe : NIVEL_DE_DETALHE_PADRAO;
  return { nivel, ...DETALHES[nivel], formato: FORMATOS_DA_CABECA[nivel] };
}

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
function obterMaterialDoContorno(opcoes) {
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

// Junta: um ponto que gira levando junto tudo o que está preso nele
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

export function criarJunta(posicaoX, posicaoY, posicaoZ) {
  const junta = new THREE.Group();
  junta.position.set(posicaoX, posicaoY, posicaoZ);
  return junta;
}

// ======================================================================
// Peças do corpo (vértices à mão, por anéis, com poucos lados)
// ======================================================================

// Bacia/short: mais larga em cima, afinando no gancho
const criarBacia = (lados) => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(lados, 0.125, 0.085) },
  { y: 0.08, pontos: anelRedondo(lados, 0.135, 0.09) },
], { fecharEmCima: false, fecharEmbaixo: false }); // as coxas tapam o gancho

// Membro (braço, perna): tubo aberto com poucos lados que afina ou alarga
const criarMembro = (comprimento, raioDeCima, raioDeBaixo, lados) => criarPecaPorAneis([
  { y: -comprimento, pontos: anelRedondo(lados, raioDeBaixo, raioDeBaixo) },
  { y: 0.01, pontos: anelRedondo(lados, raioDeCima, raioDeCima) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Bota em cunha (desenho de lado): baixa e comprida, com bico para a frente
function anelDaBota(lados, largura, tras, frente) {
  if (lados <= 4) return [[largura * 0.6, frente], [largura, -tras], [-largura, -tras], [-largura * 0.6, frente]];
  if (lados <= 5) return [[0, frente], [largura, frente * 0.3], [largura * 0.85, -tras], [-largura * 0.85, -tras], [-largura, frente * 0.3]];
  if (lados === 6) return [[0.015, frente], [largura, frente * 0.35], [largura * 0.85, -tras], [-largura * 0.85, -tras], [-largura, frente * 0.35], [-0.015, frente]];
  return [
    [0.02, frente], [largura * 0.8, frente * 0.6], [largura, frente * 0.1], [largura * 0.85, -tras],
    [-largura * 0.85, -tras], [-largura, frente * 0.1], [-largura * 0.8, frente * 0.6], [-0.02, frente],
  ];
}
const criarBota = (lados) => criarPecaPorAneis([
  { y: -0.07, pontos: anelDaBota(lados, 0.06, 0.06, 0.17) },
  { y: 0.05, pontos: anelDaBota(lados, 0.05, 0.05, 0.06) },
], { fecharEmCima: false, fecharEmbaixo: false }); // a sola quase nunca aparece

// Peito em trapézio (desenho do corpo): cintura fina, ombros largos e retos, fechando no pescoço
// simples: sem o anel do ombro (detalhe baixo)
const criarPeito = (lados, simples) => criarPecaPorAneis([
  { y: 0.0, pontos: anelRedondo(lados, 0.11, 0.075) },
  { y: 0.3, pontos: anelRedondo(lados, 0.19, 0.1).map(([x, z]) => [x, z + 0.005]) },
  ...(simples ? [] : [{ y: 0.37, pontos: anelRedondo(lados, 0.15, 0.085) }]),
  { y: 0.4, pontos: anelRedondo(lados, 0.05, 0.05) },
], { fecharEmbaixo: false, fecharEmCima: false });

const criarCinto = (lados) => criarPecaPorAneis([
  { y: -0.015, pontos: anelRedondo(lados, 0.118, 0.081) },
  { y: 0.03, pontos: anelRedondo(lados, 0.118, 0.081) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Fivela: folha em forma de trapézio na frente do cinto
const PONTOS_DA_FIVELA = [[-0.025, -0.01, 0.083], [0.025, -0.01, 0.083], [0.028, 0.025, 0.083], [-0.028, 0.025, 0.083]];

const criarPescoco = () => criarPecaPorAneis([
  { y: 0.36, pontos: anelRedondo(4, 0.042, 0.042) },
  { y: 0.52, pontos: anelRedondo(4, 0.038, 0.038) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Ombro anguloso (detalhe médio e alto)
const criarOmbro = (lados) => criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(lados, 0.062, 0.062) },
  { y: 0.04, pontos: anelRedondo(lados, 0.048, 0.05) },
], { fecharEmbaixo: false });

// Mão (desenho "mão"): punho quadrado que abre numa palma larga, com 3 pontas de dedo
// saindo embaixo, como uma garra (os golpes são arranhões). lado: -1 ou 1 (o polegar
// fica para a frente e para dentro). O pulso fica em y = 0.
const criarPalma = () => criarPecaPorAneis([
  { y: -0.07, pontos: [[0.05, 0.035], [0.05, -0.03], [-0.05, -0.03], [-0.05, 0.035]] },
  { y: 0.0, pontos: [[0.036, 0.03], [0.036, -0.03], [-0.036, -0.03], [-0.036, 0.03]] },
], { fecharEmCima: false, fecharEmbaixo: false }); // os dedos tapam a parte de baixo
// Dedo: pirâmide pontuda que sai da palma. base: [x, z] na palma; ponta: [x, y, z]
function criarDedo(lados, base, ponta, raio) {
  const anelDaBase = anelRedondo(lados, raio, raio * 0.8).map(([x, z]) => [x + base[0], z + base[1]]);
  return criarPecaPorAneis3D([
    { pontos: [[ponta[0], ponta[1], ponta[2]]], luz: 1.1 },
    { pontos: anelDaBase.map(([x, z]) => [x, -0.065, z]) },
  ], { fecharEmCima: false });
}
// Os 3 dedos: um de fora comprido, um do meio e o polegar para a frente e para dentro
function listarDedos(lado) {
  return [
    { base: [lado * 0.03, -0.005], ponta: [lado * 0.06, -0.17, 0.0], raio: 0.022 },
    { base: [-lado * 0.012, 0.0], ponta: [-lado * 0.012, -0.16, 0.01], raio: 0.022 },
    { base: [-lado * 0.035, 0.02], ponta: [-lado * 0.06, -0.13, 0.05], raio: 0.019 },
  ];
}
function criarMao(lado, ladosDoDedo) {
  const pecas = [{ geometria: criarPalma() }];
  for (const dedo of listarDedos(lado)) pecas.push({ geometria: criarDedo(ladosDoDedo, dedo.base, dedo.ponta, dedo.raio) });
  return juntarGeometrias(pecas);
}

// Costura desenhada colada na face da frente do membro (2 triângulos)
function criarCostura(raioDoMembro, lados, opcoes, posicaoY) {
  if (opcoes.materialUnico) return new THREE.Group();
  const costura = criarPeca(obterGeometria('quadradoDoDesenho', criarQuadrado), obterMaterialDeDesenho(obterTexturaDaCostura(), opcoes));
  // A face da frente de um membro de n lados fica a raio * cos(180°/n) do centro
  costura.position.set(0, posicaoY, raioDoMembro * Math.cos(Math.PI / lados) + 0.004);
  costura.scale.set(raioDoMembro * 2 * Math.sin(Math.PI / lados) * 0.95, 0.035, 1);
  return costura;
}

// ======================================================================
// Corpo inteiro
// ======================================================================

// Apaga o que houver no grupo e monta o personagem nele, com os pés em y = 0.
// opcoes: { usarCurvatura, materialUnico, expressao, detalhe (256, 512 ou 800) }.
// Devolve as juntas (para a animação), os encaixes das mãos (para trocar por armas) e o rosto.
export function montarPersonagem(grupo, aparencia, opcoes = {}) {
  esvaziarGrupo(grupo);
  const detalhe = obterDetalhe(opcoes);
  const n = '-n' + detalhe.nivel; // as geometrias de cada nível são guardadas separadas
  const ladosDoMembro = detalhe.ladosDoMembro;
  const aparenciaCompleta = completarAparencia(aparencia);
  const materialDaPele = obterMaterial(obterCorDaPele(aparenciaCompleta.corDaPele), opcoes);
  const materialDaCamisa = obterMaterial(COR_DA_CAMISA, opcoes);
  const materialDoShort = obterMaterial(COR_DO_SHORT, opcoes);
  const materialDasBotas = obterMaterial(COR_DAS_BOTAS, opcoes);
  const contorno = CONTORNO_DO_CORPO_DO_PERSONAGEM;

  // Quadril: raiz do esqueleto. Pernas e tronco saem dele.
  const quadril = criarJunta(0, ALTURA_DO_QUADRIL, 0);
  grupo.add(quadril);
  adicionarPecaComContorno(quadril, 'p-bacia' + n, () => criarBacia(detalhe.ladosDoTronco), materialDoShort, opcoes, contorno);

  // ----- Pernas: coxa → canela → pé -----
  const pernas = [];
  const joelhos = [];
  const tornozelos = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * DISTANCIA_DAS_PERNAS, ALTURA_DA_PERNA_NO_QUADRIL, 0);
    adicionarPecaComContorno(perna, 'p-coxa' + n, () => criarMembro(COMPRIMENTO_DA_COXA, 0.07, 0.056, ladosDoMembro), materialDoShort, opcoes, contorno);

    const joelho = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    adicionarPecaComContorno(joelho, 'p-canela' + n, () => criarMembro(COMPRIMENTO_DA_CANELA, 0.056, 0.042, ladosDoMembro), materialDaPele, opcoes, contorno);
    joelho.add(criarCostura(0.05, ladosDoMembro, opcoes, -COMPRIMENTO_DA_CANELA * 0.45));

    const tornozelo = criarJunta(0, -COMPRIMENTO_DA_CANELA, 0);
    adicionarPecaComContorno(tornozelo, 'p-bota' + n, () => criarBota(detalhe.ladosDaBota), materialDasBotas, opcoes, CONTORNO_DAS_MAOS_E_BOTAS * 0.8);
    joelho.add(tornozelo);

    perna.add(joelho);
    quadril.add(perna);
    pernas.push(perna);
    joelhos.push(joelho);
    tornozelos.push(tornozelo);
  }

  // ----- Tronco → pescoço → cabeça -----
  const tronco = criarJunta(0, ALTURA_DO_TRONCO_NO_QUADRIL, 0);
  quadril.add(tronco);
  adicionarPecaComContorno(tronco, 'p-peito' + n, () => criarPeito(detalhe.ladosDoTronco, detalhe.peitoSimples), materialDaCamisa, opcoes, contorno);
  const peito = tronco.children[0];
  if (detalhe.temCinto) {
    adicionarPecaComContorno(tronco, 'p-cinto' + n, () => criarCinto(detalhe.ladosDoTronco), obterMaterial(COR_DO_CINTO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    tronco.add(criarPeca(obterGeometria('p-fivela', () => criarFolha(PONTOS_DA_FIVELA)), obterMaterial(COR_DA_FIVELA, opcoes)));
  }
  adicionarPecaComContorno(tronco, 'p-pescoco', criarPescoco, materialDaPele, opcoes, CONTORNO_DOS_DETALHES);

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
    if (detalhe.temOmbro) adicionarPecaComContorno(ombro, 'p-ombro' + n, () => criarOmbro(ladosDoMembro), materialDaCamisa, opcoes, contorno);
    adicionarPecaComContorno(ombro, 'p-braco' + n, () => criarMembro(COMPRIMENTO_DO_BRACO, 0.048, 0.044, ladosDoMembro), materialDaPele, opcoes, contorno);

    // Antebraço: alarga até o punho. A metade de cima é sempre de pele;
    // a costura (GDD 2) marca onde começa a parte trocável.
    const cotovelo = criarJunta(0, -COMPRIMENTO_DO_BRACO, 0);
    adicionarPecaComContorno(cotovelo, 'p-antebracoDeCima' + n, () => criarMembro(METADE_DO_ANTEBRACO, 0.044, RAIO_DA_COSTURA, ladosDoMembro), materialDaPele, opcoes, contorno);
    cotovelo.add(criarCostura(RAIO_DA_COSTURA, ladosDoMembro, opcoes, -METADE_DO_ANTEBRACO));

    // Encaixe da mão, na linha da costura: a metade de baixo do antebraço e a mão.
    // Tudo aqui dentro é trocado quando o Pai coloca uma mão nova (as mãos são as armas).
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
    detalhe: detalhe.nivel,
  };
  grupo.userData.partes = partes;
  return partes;
}

// Metade de baixo do antebraço + mão de pele (o que vem no braço quando não há mão de chefe).
// lado: -1 ou 1. A costura fica em y = 0; o pulso em y = -METADE_DO_ANTEBRACO.
function criarMaoDePele(lado, materialDaPele, opcoes) {
  const detalhe = obterDetalhe(opcoes);
  const n = '-n' + detalhe.nivel;
  const grupo = new THREE.Group();
  adicionarPecaComContorno(grupo, 'p-antebracoDeBaixo' + n, () => criarMembro(METADE_DO_ANTEBRACO, RAIO_DA_COSTURA, 0.058, detalhe.ladosDoMembro), materialDaPele, opcoes, CONTORNO_DO_CORPO_DO_PERSONAGEM);
  adicionarPecaComContorno(grupo, 'p-mao' + lado + n, () => criarMao(lado, detalhe.ladosDoDedo), materialDaPele, opcoes, CONTORNO_DAS_MAOS_E_BOTAS * 0.7, 0, -METADE_DO_ANTEBRACO, 0);
  return grupo;
}

// Troca o que vem da costura para baixo (a mão de pele, ou uma mão de chefe).
// lado: 'esquerda' ou 'direita'. novaPeca: um objeto 3D com a costura em y = 0, pendurado para baixo
// (o pulso fica em y = -METADE_DO_ANTEBRACO).
export function colocarNaMao(partes, lado, novaPeca) {
  const encaixe = lado === 'esquerda' ? partes.encaixeDaMaoEsquerda : partes.encaixeDaMaoDireita;
  esvaziarGrupo(encaixe);
  encaixe.add(novaPeca);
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

// Aberta no topo (a casca do cabelo cobre) e embaixo do queixo (o pescoço cobre):
// economiza triângulos que nunca apareceriam.
export function criarGeometriaDaCabeca(formato) {
  return criarPecaPorAneis(formato.perfil.filter(([raio]) => raio > 0.001).map(([raio, altura]) => ({
    y: altura,
    pontos: anelDaCabeca(formato, raio),
  })), { fecharEmbaixo: false, fecharEmCima: false });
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
  const formato = obterDetalhe(opcoes).formato;
  const materialDaPele = obterMaterial(obterCorDaPele(aparenciaCompleta.corDaPele), opcoes);
  const ajustes = aparenciaCompleta.ajustes;

  // Tudo da cabeça fica neste grupo, que estica junto com a escalaX do formato
  const formaDaCabeca = new THREE.Group();
  formaDaCabeca.scale.x = formato.escalaX;
  grupo.add(formaDaCabeca);
  adicionarPecaComContorno(formaDaCabeca, 'cabeca-' + formato.id, () => criarGeometriaDaCabeca(formato), materialDaPele, opcoes, CONTORNO_DA_CABECA_DO_PERSONAGEM);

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
      if (!opcoes.materialUnico && obterDetalhe(opcoes).temDesenhoNaOrelha && tipoDasOrelhas !== 'caidas') {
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
  const alturas = [LINHA_DO_CABELO_NA_NUCA - 0.02, ...formato.alturasDaCasca];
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

// ---------- Placas de cabelo (desenhos "cabelo longo" e "cabelo curto") ----------
// Cada placa é um bloco grosso e facetado que sai da cabeça e termina numa ponta afiada.
// O caminho é dado em "coordenadas da cabeça": [altura, ângulo em graus, distância do centro].
// Uma distância 0 quer dizer "colada na casca" (calculada pelo formato da cabeça).
// Seção da placa: triângulo com a base virada para a cabeça (3 pontos) ou losango achatado (4).

const pontoDaPlaca = new THREE.Vector3();
const ladoDaPlaca = new THREE.Vector3();
const frenteDaPlaca = new THREE.Vector3();
const paraForaDaPlaca = new THREE.Vector3();

// Converte um ponto do caminho em x, y, z
function converterPontoDaPlaca(formato, [altura, anguloEmGraus, distancia], alvo) {
  const angulo = (anguloEmGraus * Math.PI) / 180;
  if (distancia > 0) {
    const profundidade = Math.cos(angulo) * distancia;
    return alvo.set(Math.sin(angulo) * distancia, altura, profundidade < 0 ? profundidade * AUMENTO_DA_NUCA : profundidade);
  }
  return calcularPontoNaCabeca(formato, altura, angulo, FOLGA_DAS_PLACAS, alvo);
}

// placa: { caminho: [[altura, ângulo, distância], ...], larguras: [...], grossura }
// O último ponto do caminho é a ponta (só 1 vértice). Devolve a geometria da placa.
function criarPlaca(formato, placa, ladosDaSecao) {
  const pontos = placa.caminho.map((passo) => converterPontoDaPlaca(formato, passo, new THREE.Vector3()));
  const aneis = [];
  const ultimo = pontos.length - 1;
  for (let k = 0; k < ultimo; k++) {
    // "frente" = para onde a placa segue; "lado" = de lado em volta da cabeça;
    // "para fora" = perpendicular aos dois (a grossura da placa)
    frenteDaPlaca.copy(pontos[k + 1]).sub(pontos[k]).normalize();
    const angulo = (placa.caminho[k][1] * Math.PI) / 180;
    ladoDaPlaca.set(Math.cos(angulo), 0, -Math.sin(angulo));
    paraForaDaPlaca.crossVectors(frenteDaPlaca, ladoDaPlaca).normalize();
    ladoDaPlaca.crossVectors(paraForaDaPlaca, frenteDaPlaca).normalize();
    const meiaLargura = placa.larguras[k] / 2;
    const meiaGrossura = (placa.grossura ?? 0.07) * (1 - (k / ultimo) * 0.4) / 2;
    const secao = ladosDaSecao === 3 ? [[1, -0.6], [0, 1], [-1, -0.6]] : [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const luz = 0.75 + 0.45 * (k / ultimo); // degradê: raiz escura, ponta clara
    aneis.push({
      luz,
      pontos: secao.map(([deLado, deFora]) => {
        pontoDaPlaca.copy(pontos[k]).addScaledVector(ladoDaPlaca, deLado * meiaLargura).addScaledVector(paraForaDaPlaca, deFora * meiaGrossura);
        return [pontoDaPlaca.x, pontoDaPlaca.y, pontoDaPlaca.z];
      }),
    });
  }
  aneis.push({ luz: 1.25, pontos: [[pontos[ultimo].x, pontos[ultimo].y, pontos[ultimo].z]] });
  // A raiz fica escondida dentro da casca: não precisa de tampa
  return criarPecaPorAneis3D(aneis, { fecharEmbaixo: false });
}

const FOLGA_DAS_PLACAS = 1.06;

// Distribui "quantidade" ângulos entre de e ate (com as pontas incluídas)
function espalharAngulos(de, ate, quantidade) {
  if (quantidade === 1) return [(de + ate) / 2];
  const lista = [];
  for (let i = 0; i < quantidade; i++) lista.push(de + ((ate - de) * i) / (quantidade - 1));
  return lista;
}

// Quantas placas cada parte do penteado tem em cada nível ('pouco', 'medio', 'muito').
// Com poucas placas, cada uma fica mais larga para cobrir o mesmo espaço.
const QUANTIDADES_DE_PLACAS = {
  curto: {
    pouco: { coroa: 0, franja: 2, nuca: 1, lateral: 0 },
    medio: { coroa: 4, franja: 3, nuca: 2, lateral: 1 },
    muito: { coroa: 8, franja: 4, nuca: 4, lateral: 1 },
  },
  longo: {
    pouco: { coroa: 0, franja: 1, cortina: 1, lateral: 0 },
    medio: { coroa: 3, franja: 2, cortina: 3, lateral: 1 },
    muito: { coroa: 6, franja: 3, cortina: 5, lateral: 2 },
  },
};

// Placas do alto da cabeça: saem da coroa e se abrem para todos os lados (desenho de cima)
function listarPlacasDaCoroa(quantidade, topo) {
  const placas = [];
  const largura = Math.min(0.5, 2.2 / Math.max(quantidade, 1));
  for (let i = 0; i < quantidade; i++) {
    const angulo = 180 + (360 / quantidade) * (i + 0.5);
    // As de trás descem mais; as da frente param no alto da testa (a franja cobre o resto)
    const atras = Math.max(0, -Math.cos((angulo * Math.PI) / 180));
    placas.push({
      caminho: [[topo * 0.97, angulo, 0], [topo * 0.55, angulo, 0], [topo * (0.2 - 0.4 * atras), angulo, 0]],
      larguras: [largura * 0.8, largura],
      grossura: 0.08,
    });
  }
  return placas;
}

// Franja-viseira (cabelo longo): placas que saem do alto e passam por cima da testa
function listarFranjaReta(quantidade) {
  const largura = 0.82 / quantidade + 0.06;
  return espalharAngulos(-38, 38, quantidade).map((angulo) => ({
    caminho: [[0.4, angulo * 0.6, 0], [0.33, angulo, 0.47], [0.08, angulo * 1.1, 0.46]],
    larguras: [largura, largura],
    grossura: 0.09,
  }));
}

// Franja de lado (cabelo curto): placas penteadas da direita da tela para a esquerda, com pontas afiadas
function listarFranjaDeLado(quantidade) {
  const largura = 0.7 / quantidade + 0.08;
  return espalharAngulos(40, -20, quantidade).map((angulo, i) => ({
    caminho: [[0.42, angulo + 25, 0], [0.32, angulo, 0.46], [0.12 - i * 0.03, angulo - 42, 0.45]],
    larguras: [largura, largura * 0.9],
    grossura: 0.09,
  }));
}

// Cortina das costas (cabelo longo): placas retas, a do meio mais comprida (ponta em V)
function listarCortina(quantidade) {
  const largura = 1.0 / quantidade + 0.14;
  return espalharAngulos(118, 242, quantidade).map((angulo) => {
    const distanciaDoMeio = Math.abs(angulo - 180) / 62; // 0 no meio, 1 nas pontas
    const fim = -1.2 + 0.5 * distanciaDoMeio;
    return {
      caminho: [[0.3, angulo, 0], [-0.15, angulo, 0.46], [fim, angulo, 0.36], [fim - 0.2, angulo, 0.33]],
      larguras: [largura, largura, largura * 0.85],
      grossura: 0.08,
    };
  });
}

// Mechas dos lados, na frente das orelhas (quantidade = de cada lado)
function listarLaterais(quantidade, comprimento) {
  const placas = [];
  for (const lado of [-1, 1]) {
    for (let i = 0; i < quantidade; i++) {
      const angulo = lado * (66 + i * 18);
      placas.push({
        caminho: [[0.24, angulo, 0], [0.0, angulo, 0.45], [-comprimento, angulo, 0.42]],
        larguras: [0.2, 0.18],
        grossura: 0.07,
      });
    }
  }
  return placas;
}

// Nuca do cabelo curto: placas curtas que terminam logo abaixo da linha do cabelo
function listarNucaCurta(quantidade) {
  const largura = 0.7 / quantidade + 0.1;
  return espalharAngulos(140, 220, quantidade).map((angulo) => ({
    caminho: [[0.15, angulo, 0], [-0.2, angulo, 0], [-0.36, angulo, 0.36]],
    larguras: [largura, largura * 0.85],
    grossura: 0.08,
  }));
}

const PENTEADOS = {
  curto: (quantidades, topo) => [
    ...listarPlacasDaCoroa(quantidades.coroa, topo),
    ...listarFranjaDeLado(quantidades.franja),
    ...listarNucaCurta(quantidades.nuca),
    ...listarLaterais(quantidades.lateral, 0.1),
  ],
  longo: (quantidades, topo) => [
    ...listarPlacasDaCoroa(quantidades.coroa, topo),
    ...listarFranjaReta(quantidades.franja),
    ...listarCortina(quantidades.cortina),
    ...listarLaterais(quantidades.lateral, 0.55),
  ],
};

function criarGeometriaDoPenteado(formato, tipoDoCabelo, quantidadeDePlacas, ladosDaSecao) {
  const topo = formato.perfil[formato.perfil.length - 1][1];
  const placas = PENTEADOS[tipoDoCabelo](QUANTIDADES_DE_PLACAS[tipoDoCabelo][quantidadeDePlacas], topo);
  return juntarGeometrias(placas.map((placa) => ({ geometria: criarPlaca(formato, placa, ladosDaSecao) })));
}

function adicionarCabelo(grupo, tipoDoCabelo, formato, opcoes) {
  if (!PENTEADOS[tipoDoCabelo]) return;
  const detalhe = obterDetalhe(opcoes);
  // Degradê da raiz até a ponta: o único lugar com degradê, como pede o guia
  const material = obterMaterial(COR_DO_CABELO, opcoes, { degrade: true });
  const espessura = CONTORNO_DA_CABECA_DO_PERSONAGEM * 0.8;
  adicionarPecaComContorno(grupo, 'casca-' + formato.id, () => criarCascaDoCabelo(formato, 0.8), material, opcoes, espessura);
  adicionarPecaComContorno(grupo, 'penteado-' + formato.id + '-' + tipoDoCabelo,
    () => criarGeometriaDoPenteado(formato, tipoDoCabelo, detalhe.cabelo, detalhe.secaoDoCabelo), material, opcoes, espessura);
}

// Remove as peças antigas. Geometrias e materiais ficam guardados para reaproveitar.
function esvaziarGrupo(grupo) {
  while (grupo.children.length > 0) grupo.remove(grupo.children[0]);
}
