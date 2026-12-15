// Capelobo (GDD 13.1, Cerrado): primeiro chefe. Tamanduá-bandeira misturado com a criatura do
// folclore: anda curvado sobre duas pernas, braços compridos com antebraços enormes e três
// garras gigantes (que ele crava no chão e ficam presas), focinho comprido de tamanduá com
// língua que chicoteia, faixa preta e branca no ombro, crina pálida nas costas e um rabo
// enorme em forma de bandeira. Toque steampunk: pulseiras de latão nos punhos.
//
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), polígonos-folha em crina,
// rabo, orelhas e faixa, contorno grosso, toon de 2 tons, olhos que brilham.
// Olha para +z. Cerca de 2,7 m de altura curvado.
//
// Juntas: quadril, tronco, pescoco, cabeca, lingua, cauda, ombro/cotovelo/mao de cada lado,
// perna/joelho/pe de cada lado.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DA_CABECA, CONTORNO_DO_CORPO, CONTORNO_DAS_MAOS_E_BOTAS, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarMachucados } from './efeitosDoChefe.js';
import { exportarModeloParaGlb, montarModeloDoArquivo, obterCenaDoModelo } from './modelosEmArquivo.js';

const COR_DO_PELO = 0x5a4a3e; // marrom-acinzentado
const COR_DO_PELO_CLARO = 0x8a7a68;
const COR_DA_FAIXA = 0x14101a; // faixa preta do tamanduá-bandeira
const COR_DA_BORDA_DA_FAIXA = 0xe8e0d0;
const COR_DA_CRINA = 0xd8d0c0; // crina pálida e desfiada
const COR_DO_FOCINHO = 0x3a3030;
const COR_DAS_GARRAS = 0xe0d4b8; // osso
const COR_DO_LATAO = 0xc8963a;
const COR_DA_LINGUA = 0xc03a6a;
const COR_DOS_OLHOS = 0xff5a2a;
// Fúria (GDD 12.1): olhos vermelhos e crina avermelhada
const COR_DOS_OLHOS_NA_FURIA = 0xff1408;
const COR_DA_CRINA_NA_FURIA = 0xc8544a;
// Partes quebradas (GDD 12.1): garra do meio fica um toco; rabo fica curto
const ESCALA_DA_GARRA_QUEBRADA = 0.35;

export const ESCALA_DO_CAPELOBO = 1.2;
const ALTURA_DO_QUADRIL = 1.05;
// Comprimento máximo da língua, em metros do mundo
export const ALCANCE_DA_LINGUA = 4.6;

// Ângulos das juntas na pose de pé (o resto da animação soma em cima)
const POSE_BASE = {
  tronco: 0.55, // curvado para a frente
  pescoco: -0.35, // ergue a cabeça de volta
  cabeca: 0.35, // focinho apontando para baixo e para a frente
  ombro: -0.45, // braços pendurados quase na vertical
  cotovelo: -0.25,
  perna: -0.35,
  joelho: 0.6,
  pe: -0.25,
  cauda: 0.35,
};

// Gira uma geometria feita "de pé" (anéis em y) para ficar deitada ao longo de +z
function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// ---------- Peças ----------

// Tronco: cintura, peito enorme e corcunda nas costas
const RAIOS_DO_TRONCO = [[0, 0.3, 0.24, 0], [0.35, 0.36, 0.28, 0], [0.7, 0.52, 0.4, -0.03], [0.95, 0.46, 0.38, -0.1], [1.12, 0.22, 0.22, 0.05]];
const criarTronco = () => criarPecaPorAneis(
  RAIOS_DO_TRONCO.map(([y, raioX, raioZ, centroZ]) => ({ y, pontos: anelRedondo(8, raioX, raioZ).map(([x, z]) => [x, z + centroZ]) }))
);

// Raio do tronco em x numa altura (para colar a faixa na lateral)
function medirLarguraDoTronco(altura) {
  for (let i = 0; i < RAIOS_DO_TRONCO.length - 1; i++) {
    const [y0, raio0] = RAIOS_DO_TRONCO[i];
    const [y1, raio1] = RAIOS_DO_TRONCO[i + 1];
    if (altura <= y1) return raio0 + (raio1 - raio0) * ((altura - y0) / (y1 - y0));
  }
  return RAIOS_DO_TRONCO[RAIOS_DO_TRONCO.length - 1][1];
}

// Faixa diagonal do peito até as costas, colada na face lateral do tronco (8 lados: a face do lado
// fica a 0,924 do raio). lado: -1 ou 1. afastamento: descola da pele (a borda branca fica atrás).
function criarPontosDaFaixa(lado, largura, afastamento) {
  const pontos = [[0.42, 0.13], [0.55 - largura * 0.3, 0.15 + largura * 0.2], [0.93, -0.11 + largura * 0.2], [0.82 + largura * 0.3, -0.15]];
  return pontos.map(([y, z]) => [lado * (0.924 * medirLarguraDoTronco(y) + afastamento), y, z]);
}

const criarBacia = () => criarPecaPorAneis([
  { y: -0.15, pontos: anelRedondo(6, 0.26, 0.2) },
  { y: 0.15, pontos: anelRedondo(6, 0.33, 0.26) },
]);

const criarCoxa = () => criarPecaPorAneis([
  { y: -0.5, pontos: anelRedondo(6, 0.14, 0.14) },
  { y: -0.2, pontos: anelRedondo(6, 0.2, 0.2) },
  { y: 0.05, pontos: anelRedondo(6, 0.19, 0.21) },
]);
const criarCanela = () => criarPecaPorAneis([
  { y: -0.5, pontos: anelRedondo(6, 0.09, 0.09) },
  { y: 0, pontos: anelRedondo(6, 0.13, 0.13) },
]);
// Pé comprido e achatado, com três unhas na frente
const criarPe = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.12, pontos: anelRedondo(6, 0.1, 0.06).map(([x, z]) => [x, z + 0.0]) },
  { y: 0.05, pontos: anelRedondo(6, 0.14, 0.07).map(([x, z]) => [x, z + 0.02]) },
  { y: 0.26, pontos: anelRedondo(6, 0.12, 0.04).map(([x, z]) => [x, z + 0.04]) },
]));
const PONTOS_DAS_UNHAS_DO_PE = [-0.08, 0, 0.08].map((x) => [[x - 0.03, -0.07, 0.24], [x + 0.03, -0.07, 0.24], [x, -0.08, 0.38]]);

const criarBraco = () => criarPecaPorAneis([
  { y: -0.65, pontos: anelRedondo(6, 0.12, 0.12) },
  { y: -0.35, pontos: anelRedondo(6, 0.15, 0.14) },
  { y: 0.05, pontos: anelRedondo(6, 0.18, 0.18) },
]);
// Antebraço enorme, alargando até o punho (onde ficam as armas, MODELAGEM.md 4)
const criarAntebraco = () => criarPecaPorAneis([
  { y: -0.62, pontos: anelRedondo(6, 0.19, 0.17) },
  { y: -0.3, pontos: anelRedondo(6, 0.23, 0.21) },
  { y: 0.05, pontos: anelRedondo(6, 0.13, 0.13) },
]);
const criarPulseira = () => criarPecaPorAneis([
  { y: -0.7, pontos: anelRedondo(6, 0.205, 0.185) },
  { y: -0.6, pontos: anelRedondo(6, 0.215, 0.195) },
]);
const criarPalma = () => criarPecaPorAneis([
  { y: -0.24, pontos: anelRedondo(6, 0.15, 0.08) },
  { y: -0.14, pontos: anelRedondo(6, 0.2, 0.1) },
  { y: 0.02, pontos: anelRedondo(6, 0.17, 0.12) },
]);

// Garra: tubo de 4 lados que afina até a ponta e faz curva para a frente (gancho)
function criarGeometriaDaGarra(comprimento) {
  return criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(4, 0.055, 0.05) },
    { y: -comprimento * 0.45, pontos: anelRedondo(4, 0.045, 0.04).map(([x, z]) => [x, z + comprimento * 0.08]) },
    { y: -comprimento * 0.8, pontos: anelRedondo(4, 0.025, 0.022).map(([x, z]) => [x, z + comprimento * 0.25]) },
    { y: -comprimento * 0.9, pontos: [[0, comprimento * 0.45]] },
  ], { fecharEmCima: false });
}
const GARRAS_DA_MAO = [[-0.1, 0.46], [0, 0.66], [0.1, 0.46]]; // [x, comprimento]: a do meio é a maior

const criarPescoco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.2, 0.2) },
  { y: 0.28, pontos: anelRedondo(6, 0.16, 0.17).map(([x, z]) => [x, z + 0.04]) },
], { fecharEmbaixo: false });

// Cabeça: crânio pequeno e focinho comprido de tamanduá, curvando para baixo na ponta
const criarCabeca = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.2, pontos: anelRedondo(6, 0.15, 0.15) },
  { y: -0.02, pontos: anelRedondo(6, 0.22, 0.22) },
  { y: 0.15, pontos: anelRedondo(6, 0.15, 0.16).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.45, pontos: anelRedondo(6, 0.09, 0.1).map(([x, z]) => [x, z + 0.02]) },
  { y: 0.8, pontos: anelRedondo(6, 0.06, 0.065).map(([x, z]) => [x, z + 0.06]) },
  { y: 0.88, pontos: anelRedondo(6, 0.045, 0.05).map(([x, z]) => [x, z + 0.08]) },
]));
// Anel de latão no focinho (focinheira quebrada)
const criarAnelDoFocinho = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0.5, pontos: anelRedondo(6, 0.1, 0.108).map(([x, z]) => [x, z + 0.025]) },
  { y: 0.58, pontos: anelRedondo(6, 0.094, 0.102).map(([x, z]) => [x, z + 0.03]) },
]));
// Língua: tubo fino de 1 m ao longo de +z (esticada mudando a escala em z)
const criarLingua = () => deitarParaAFrente(criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(4, 0.075, 0.06) },
  { y: 0.85, pontos: anelRedondo(4, 0.06, 0.05) },
  { y: 1, pontos: [[0, 0]] },
], { fecharEmbaixo: false }));

const criarPontosDoOlho = (lado) => anelRedondo(5, 0.04, 0.03, false).map(([z, y]) => [lado * 0.165, y + 0.07, z + 0.05]);
const criarPontosDaOrelha = (lado) => [[lado * 0.1, 0.12, -0.12], [lado * 0.2, 0.14, -0.14], [lado * 0.17, 0.27, -0.2]];

// Crina: mechas pálidas saindo das costas, apontando para trás e para cima
const PONTOS_DA_CRINA = [0.35, 0.55, 0.75, 0.92, 1.05].map((altura, indice) => {
  const costas = -0.924 * (RAIOS_DO_TRONCO.find(([y]) => y >= altura)?.[2] ?? 0.3) - 0.02;
  const comprimento = 0.3 + 0.08 * indice;
  return [[0, altura - 0.08, costas + 0.04], [0, altura + 0.08, costas + 0.04], [0, altura + comprimento * 0.6, costas - comprimento]];
});

// Rabo de bandeira: duas folhas cruzadas (em pé e deitada) e franja pálida embaixo
const PONTOS_DO_RABO_EM_PE = [[0, 0.12, 0], [0, -0.12, 0], [0, -0.5, -0.7], [0, -0.42, -1.35], [0, 0.18, -1.25], [0, 0.4, -0.6]];
const PONTOS_DO_RABO_DEITADO = [[-0.1, 0, 0], [0.1, 0, 0], [0.25, -0.15, -0.8], [0, -0.2, -1.3], [-0.25, -0.15, -0.8]];
const PONTOS_DA_FRANJA = [[-0.5, -0.7], [-0.46, -1.0], [-0.42, -1.3]].map(([y, z]) => [[0, y + 0.06, z + 0.1], [0, y + 0.06, z - 0.1], [0, y - 0.25, z - 0.05]]);

// opcoes: { usarCurvatura } (na arena a curvatura do mundo vale também para o chefe)
// Juntas que o arquivo .glb precisa ter (junta_quadril, junta_tronco...): sem elas não dá
// para animar. As garras do meio e o anel do focinho são opcionais (partes que quebram).
export const JUNTAS_OBRIGATORIAS_DO_CAPELOBO = [
  'quadril', 'tronco', 'pescoco', 'cabeca', 'lingua', 'cauda',
  'ombroDireito', 'ombroEsquerdo', 'cotoveloDireito', 'cotoveloEsquerdo', 'maoDireita', 'maoEsquerda',
  'pernaDireita', 'pernaEsquerda', 'joelhoDireito', 'joelhoEsquerdo', 'peDireito', 'peEsquerdo',
];

// opcoes.cenaDoArquivo: modelo lido de um .glb (botão Abrir .glb do visualizador).
// Sem ela, usa modelos/capelobo.glb se existir (versão 0.20.5); se esse arquivo estiver com
// defeito (ex.: falta junta), avisa no console e usa o modelo do código.
// opcoes.usarModeloDoCodigo: ignora o arquivo (botão Baixar .glb e comparação no visualizador).
export function criarModeloDoCapelobo(opcoes = {}) {
  if (opcoes.cenaDoArquivo) return terminarCapelobo(montarCapeloboDoArquivo(opcoes), opcoes);
  const cenaDaPasta = opcoes.usarModeloDoCodigo ? null : obterCenaDoModelo('capelobo');
  if (cenaDaPasta) {
    try {
      const capelobo = terminarCapelobo(montarCapeloboDoArquivo({ ...opcoes, cenaDoArquivo: cenaDaPasta }), opcoes);
      capelobo.vemDoArquivo = true; // o visualizador mostra de onde veio
      return capelobo;
    } catch (erro) {
      console.warn('modelos/capelobo.glb com defeito, usando o modelo do código:', erro.message);
    }
  }
  return terminarCapelobo(montarCapeloboPeloCodigo(opcoes), opcoes);
}


// Baixa o Capelobo do código como capelobo.glb (para editar no Blender)
export function exportarCapelobo() {
  const opcoes = {};
  const montado = montarCapeloboPeloCodigo(opcoes);
  const juntas = { ...montado.partes, anelDoFocinho: montado.anelDoFocinho };
  montado.garras.forEach((garra, indice) => { juntas[garra.nome] = garra.junta; });
  const nomesDosMateriais = new Map(Object.entries(montado.materiais).map(([nome, material]) => [material, nome]));
  return exportarModeloParaGlb({ raiz: montado.modelo, juntas, nomesDosMateriais, nomeDoArquivo: 'capelobo.glb' });
}

// Do arquivo: acha as juntas pelo nome. Faltando alguma obrigatória, dá erro dizendo qual.
function montarCapeloboDoArquivo(opcoes) {
  const { raiz, juntas, materiais } = montarModeloDoArquivo(opcoes.cenaDoArquivo, opcoes);
  const faltam = JUNTAS_OBRIGATORIAS_DO_CAPELOBO.filter((nome) => !juntas[nome]);
  if (faltam.length) throw new Error('Faltam as juntas: ' + faltam.map((nome) => 'junta_' + nome).join(', '));
  const partes = Object.fromEntries(JUNTAS_OBRIGATORIAS_DO_CAPELOBO.map((nome) => [nome, juntas[nome]]));
  const anelDoFocinho = juntas.anelDoFocinho || null;
  if (anelDoFocinho) anelDoFocinho.userData.naoJuntarAsPecas = true;
  const modelo = new THREE.Group();
  modelo.add(raiz);
  return {
    modelo, partes, anelDoFocinho,
    garrasDoMeio: [juntas.garraDireitaMeio || null, juntas.garraEsquerdaMeio || null],
    // Sem material "olhos" ou "crina" no arquivo, a fúria não troca a cor deles
    materiais: { olhos: materiais.olhos || null, crina: materiais.crina || null },
  };
}

// Do código: vértices à mão (o modelo de sempre)
function montarCapeloboPeloCodigo(opcoes) {
  const modelo = new THREE.Group();
  const pelo = obterMaterial(COR_DO_PELO, opcoes);
  const peloClaro = obterMaterial(COR_DO_PELO_CLARO, opcoes);
  const crina = obterMaterial(COR_DA_CRINA, opcoes);
  const osso = obterMaterial(COR_DAS_GARRAS, opcoes);
  const latao = obterMaterial(COR_DO_LATAO, opcoes);
  const focinho = obterMaterial(COR_DO_FOCINHO, opcoes);
  const olhos = obterMaterial(COR_DOS_OLHOS, opcoes, { brilho: COR_DOS_OLHOS });
  const faixa = obterMaterial(COR_DA_FAIXA, opcoes);
  const bordaDaFaixa = obterMaterial(COR_DA_BORDA_DA_FAIXA, opcoes);
  const materialDaLingua = obterMaterial(COR_DA_LINGUA, opcoes);
  const garras = []; // { nome, junta }: todas as garras, para o .glb

  const quadril = criarJunta(0, ALTURA_DO_QUADRIL, 0);
  modelo.add(quadril);
  adicionarPecaComContorno(quadril, 'capelobo-bacia', criarBacia, pelo, opcoes, CONTORNO_DO_CORPO);

  // Rabo de bandeira
  const cauda = criarJunta(0, 0.05, -0.25);
  adicionarFolhaComContorno(cauda, 'capelobo-rabo-em-pe', PONTOS_DO_RABO_EM_PE, pelo, opcoes, 1.1, [0.01, 0, 0]);
  adicionarFolhaComContorno(cauda, 'capelobo-rabo-deitado', PONTOS_DO_RABO_DEITADO, peloClaro, opcoes, 1.1, [0, -0.01, 0]);
  PONTOS_DA_FRANJA.forEach((pontos, indice) => adicionarFolhaComContorno(cauda, 'capelobo-franja-' + indice, pontos, crina, opcoes, 1.25, [0.008, 0, 0]));
  quadril.add(cauda);

  // Tronco curvado com faixa, crina e corcunda
  const tronco = criarJunta(0, 0.1, 0);
  quadril.add(tronco);
  adicionarPecaComContorno(tronco, 'capelobo-tronco', criarTronco, pelo, opcoes, CONTORNO_DO_CORPO);
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(tronco, 'capelobo-borda-da-faixa-' + lado, criarPontosDaFaixa(lado, 0.16, 0.008), bordaDaFaixa, opcoes, 1.0);
    adicionarFolhaComContorno(tronco, 'capelobo-faixa-' + lado, criarPontosDaFaixa(lado, 0.0, 0.016), faixa, opcoes, 1.0);
  }
  PONTOS_DA_CRINA.forEach((pontos, indice) => adicionarFolhaComContorno(tronco, 'capelobo-crina-' + indice, pontos, crina, opcoes, 1.25, [0.008, 0, 0]));

  // Pescoço, cabeça, olhos, orelhas e língua
  const pescoco = criarJunta(0, 1.08, 0.04);
  tronco.add(pescoco);
  adicionarPecaComContorno(pescoco, 'capelobo-pescoco', criarPescoco, pelo, opcoes, CONTORNO_DO_CORPO);
  const cabeca = criarJunta(0, 0.26, 0.06);
  pescoco.add(cabeca);
  adicionarPecaComContorno(cabeca, 'capelobo-cabeca', criarCabeca, focinho, opcoes, CONTORNO_DA_CABECA);
  // O anel fica num grupo próprio (fora da junção de peças): cai quando a cabeça quebra
  const anelDoFocinho = new THREE.Group();
  anelDoFocinho.userData.naoJuntarAsPecas = true;
  adicionarPecaComContorno(anelDoFocinho, 'capelobo-anel-do-focinho', criarAnelDoFocinho, latao, opcoes, CONTORNO_DOS_DETALHES);
  cabeca.add(anelDoFocinho);
  for (const lado of [-1, 1]) {
    // Olhos pequenos que brilham no escuro
    adicionarFolhaComContorno(cabeca, 'capelobo-olho-' + lado, criarPontosDoOlho(lado), olhos, opcoes, 1.35, [-lado * 0.006, 0, 0]);
    adicionarFolhaComContorno(cabeca, 'capelobo-orelha-' + lado, criarPontosDaOrelha(lado), pelo, opcoes, 1.25, [0, 0, -0.008]);
  }
  const lingua = criarJunta(0, -0.08, 0.86);
  adicionarPecaComContorno(lingua, 'capelobo-lingua', criarLingua, materialDaLingua, opcoes, CONTORNO_DOS_DETALHES);
  lingua.visible = false;
  cabeca.add(lingua);

  // Braços compridos com antebraços enormes, pulseiras de latão e três garras gigantes
  const ombros = [];
  const cotovelos = [];
  const maos = [];
  const garrasDoMeio = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJunta(lado * 0.52, 0.82, 0);
    adicionarPecaComContorno(ombro, 'capelobo-braco', criarBraco, pelo, opcoes, CONTORNO_DO_CORPO);
    const cotovelo = criarJunta(0, -0.66, 0);
    adicionarPecaComContorno(cotovelo, 'capelobo-antebraco', criarAntebraco, pelo, opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(cotovelo, 'capelobo-pulseira', criarPulseira, latao, opcoes, CONTORNO_DOS_DETALHES);
    const mao = criarJunta(0, -0.7, 0);
    adicionarPecaComContorno(mao, 'capelobo-palma', criarPalma, peloClaro, opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
    for (const [posicaoX, comprimento] of GARRAS_DA_MAO) {
      const garra = criarJunta(posicaoX, -0.2, 0.02);
      adicionarPecaComContorno(garra, 'capelobo-garra-' + comprimento, () => criarGeometriaDaGarra(comprimento), osso, opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
      mao.add(garra);
      if (posicaoX === 0) garrasDoMeio.push(garra);
      const nomeDoLado = lado === -1 ? 'Direita' : 'Esquerda'; // x negativo = lado direito dele
      garras.push({ nome: 'garra' + nomeDoLado + (posicaoX === 0 ? 'Meio' : posicaoX * lado > 0 ? 'Fora' : 'Dentro'), junta: garra });
    }
    cotovelo.add(mao);
    ombro.add(cotovelo);
    tronco.add(ombro);
    ombros.push(ombro);
    cotovelos.push(cotovelo);
    maos.push(mao);
  }

  // Pernas grossas e dobradas, pés compridos com unhas
  const pernas = [];
  const joelhos = [];
  const pes = [];
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.27, -0.05, 0);
    adicionarPecaComContorno(perna, 'capelobo-coxa', criarCoxa, pelo, opcoes, CONTORNO_DO_CORPO);
    const joelho = criarJunta(0, -0.5, 0);
    adicionarPecaComContorno(joelho, 'capelobo-canela', criarCanela, pelo, opcoes, CONTORNO_DO_CORPO);
    const pe = criarJunta(0, -0.5, 0);
    adicionarPecaComContorno(pe, 'capelobo-pe', criarPe, peloClaro, opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
    PONTOS_DAS_UNHAS_DO_PE.forEach((pontos, indice) => adicionarFolhaComContorno(pe, 'capelobo-unha-do-pe-' + indice, pontos, osso, opcoes, 1.3, [0, -0.006, 0]));
    joelho.add(pe);
    perna.add(joelho);
    quadril.add(perna);
    pernas.push(perna);
    joelhos.push(joelho);
    pes.push(pe);
  }

  // Ele olha para +z: o índice 0 (x negativo) é o lado DIREITO dele
  const partes = {
    quadril, tronco, pescoco, cabeca, lingua, cauda,
    ombroDireito: ombros[0], ombroEsquerdo: ombros[1],
    cotoveloDireito: cotovelos[0], cotoveloEsquerdo: cotovelos[1],
    maoDireita: maos[0], maoEsquerda: maos[1],
    pernaDireita: pernas[0], pernaEsquerda: pernas[1],
    joelhoDireito: joelhos[0], joelhoEsquerdo: joelhos[1],
    peDireito: pes[0], peEsquerdo: pes[1],
  };
  return {
    modelo, partes, anelDoFocinho, garrasDoMeio, garras,
    materiais: { pelo, peloClaro, crina, osso, latao, focinho, olhos, faixa, bordaDaFaixa, lingua: materialDaLingua },
  };
}

// O que vale para os dois (código e arquivo): pose, machucados, juntar peças, tamanho, fúria
// e partes que quebram
function terminarCapelobo({ modelo, partes, anelDoFocinho, garrasDoMeio, materiais }, opcoes) {
  posarCapelobo(partes, {});
  const machucados = criarMachucados(listarLocaisDosMachucados(partes), opcoes);
  // Menos pedidos de desenho: junta as peças paradas de cada junta (depois dos machucados,
  // que procuram a peça de cada junta). A língua estica sozinha: fica de fora.
  juntarPecasParadas(modelo, Object.values(partes));

  // O tamanho fica num grupo de dentro: o de fora pode ser esticado pelos efeitos
  modelo.scale.setScalar(ESCALA_DO_CAPELOBO);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);

  // Fúria: troca o material dos olhos e da crina (depois de juntar, nas peças já juntas)
  const olhosNormais = materiais.olhos;
  const crina = materiais.crina;
  const olhosNaFuria = obterMaterial(COR_DOS_OLHOS_NA_FURIA, opcoes, { brilho: COR_DOS_OLHOS_NA_FURIA });
  const crinaNaFuria = obterMaterial(COR_DA_CRINA_NA_FURIA, opcoes);
  const pecasDosOlhos = [];
  const pecasDaCrina = [];
  modelo.traverse((peca) => {
    if (olhosNormais && peca.material === olhosNormais) pecasDosOlhos.push(peca);
    if (crina && peca.material === crina) pecasDaCrina.push(peca);
  });
  function mostrarFuria(estaFurioso) {
    for (const peca of pecasDosOlhos) peca.material = estaFurioso ? olhosNaFuria : olhosNormais;
    for (const peca of pecasDaCrina) peca.material = estaFurioso ? crinaNaFuria : crina;
  }

  // Partes que quebram: cabeça (o anel cai) e patas (a garra do meio vira toco)
  function mostrarParteQuebrada(nomeDaParte, estaQuebrada) {
    if (nomeDaParte === 'cabeca' && anelDoFocinho) anelDoFocinho.visible = !estaQuebrada;
    const garra = nomeDaParte === 'pataDireita' ? garrasDoMeio[0] : nomeDaParte === 'pataEsquerda' ? garrasDoMeio[1] : null;
    if (garra) garra.scale.set(1, estaQuebrada ? ESCALA_DA_GARRA_QUEBRADA : 1, estaQuebrada ? ESCALA_DA_GARRA_QUEBRADA : 1);
  }

  return { modelo: grupoDeFora, partes, machucados, mostrarFuria, mostrarParteQuebrada };
}

// Onde os machucados aparecem, na ordem (os primeiros aparecem com pouco dano).
// Espalhados pelo corpo todo, para dar para ver de qualquer lado.
function listarLocaisDosMachucados(partes) {
  return [
    { junta: partes.tronco, centro: [0, 0.5, 0], direcao: [0, 0, 1], tamanho: 0.49, tipo: 'arranhao', giro: 0.3 },
    { junta: partes.ombroDireito, centro: [0, -0.35, 0], direcao: [0, 0, 1], tamanho: 0.35, tipo: 'corte', giro: 0.2 },
    { junta: partes.pernaEsquerda, centro: [0, -0.2, 0], direcao: [0.3, 0, 1], tamanho: 0.38, tipo: 'arranhao', giro: -0.4 },
    { junta: partes.tronco, centro: [0, 0.7, 0], direcao: [0.6, 0, -1], tamanho: 0.55, tipo: 'arranhao', giro: 0.6 },
    { junta: partes.cotoveloEsquerdo, centro: [0, -0.3, 0], direcao: [0, 0, 1], tamanho: 0.43, tipo: 'arranhao', giro: 1.2 },
    { junta: partes.cabeca, centro: [0, 0, 0.05], direcao: [0.3, 1, 0.2], tamanho: 0.32, tipo: 'corte', giro: 0.8 },
    { junta: partes.tronco, centro: [0, 0.3, 0], direcao: [1, 0, 0.3], tamanho: 0.43, tipo: 'corte', giro: -0.3 },
    { junta: partes.cotoveloDireito, centro: [0, -0.35, 0], direcao: [-1, 0, 0.2], tamanho: 0.43, tipo: 'corte', giro: 0.5 },
    { junta: partes.pernaDireita, centro: [0, -0.2, 0], direcao: [-0.3, 0, 1], tamanho: 0.38, tipo: 'corte', giro: 0.9 },
    { junta: partes.ombroEsquerdo, centro: [0, -0.3, 0], direcao: [0.5, 0, 1], tamanho: 0.38, tipo: 'arranhao', giro: -0.8 },
    { junta: partes.tronco, centro: [0, 0.45, 0], direcao: [-0.6, 0, -1], tamanho: 0.52, tipo: 'corte', giro: 1.4 },
    { junta: partes.cotoveloEsquerdo, centro: [0, -0.4, 0], direcao: [1, 0, 0.1], tamanho: 0.41, tipo: 'corte', giro: -0.6 },
  ];
}

// Pose do Capelobo a cada quadro. Tudo de 0 a 1, somado a partir da pose de pé:
// - fasePasso / corrida: passada (corrida 0 = parado, 1 = correndo);
// - ergue: braços levantados acima da cabeça (aviso da garrada);
// - crava: garras cravadas no chão na frente dele (garrada e preso);
// - tremida: puxões tentando soltar as garras (preso);
// - investida: de quatro, tronco deitado e patas da frente no chão (aviso e corrida da investida);
// - lingua: quanto a língua está esticada; mira: cabeça apontando para a frente (ataque da língua);
// - puxaDireita / puxaEsquerda: braço puxado para trás, tronco torcido (preparo da garra rápida);
// - patadaDireita / patadaEsquerda: braço jogado para a frente e atravessado (a patada);
// - cansaco: humor cansado: mais curvado, cabeça e braços caídos, ofegando
//   (faseDoOfego: o peito sobe e desce no ritmo do bafo);
// - rabada: agachado com o rabo erguido e o tronco torcido (preparo e giro da rabada);
// - preparoTapaDireita / preparoTapaEsquerda: braço cruzado na frente do corpo (preparo da patada de lado);
// - tapaDireita / tapaEsquerda: braço varrendo para fora, de costas da mão (patada de lado);
// - ruge: em pé, peito estufado, cabeça para cima e braços abertos (rugido da fúria);
// - manca: vida baixa: passada torta, quadril caindo de um lado;
// - dorme: encolhido no chão, cabeça nos braços, rabo enrolado.
export function posarCapelobo(partes, {
  fasePasso = 0, corrida = 0, ergue = 0, crava = 0, tremida = 0, investida = 0, lingua = 0, mira = 0,
  puxaDireita = 0, puxaEsquerda = 0, patadaDireita = 0, patadaEsquerda = 0, cansaco = 0, faseDoOfego = 0,
  rabada = 0, preparoTapaDireita = 0, preparoTapaEsquerda = 0, tapaDireita = 0, tapaEsquerda = 0,
  ruge = 0, manca = 0, dorme = 0,
}) {
  const balanco = Math.sin(fasePasso);
  const ofego = Math.sin(faseDoOfego) * cansaco; // -1 a 1: peito enchendo e esvaziando
  const passada = (0.2 + 0.4 * corrida) * (1 - crava);
  const sacudida = Math.sin(tremida * 40) * 0.08 * tremida;

  // Pernas: passada e agachamento (crava e investida abaixam o corpo)
  const agachado = 0.35 * crava + 0.5 * investida + 0.2 * ergue + 0.12 * cansaco // cansado: joelhos mais dobrados
    + 0.3 * rabada + 0.75 * dorme - 0.1 * ruge;
  // Mancando: a perna direita (machucada) dá passo curto e o corpo cai quando pisa nela
  const passadaDaDireita = passada * (1 - 0.6 * manca);
  const pisaNaMachucada = Math.max(0, balanco) * manca;
  partes.pernaDireita.rotation.x = POSE_BASE.perna + balanco * passadaDaDireita - agachado;
  partes.pernaEsquerda.rotation.x = POSE_BASE.perna - balanco * passada - agachado;
  partes.joelhoDireito.rotation.x = POSE_BASE.joelho + Math.max(0, -balanco) * passadaDaDireita + agachado * 1.6;
  partes.joelhoEsquerdo.rotation.x = POSE_BASE.joelho + Math.max(0, balanco) * passada + agachado * 1.6;
  partes.peDireito.rotation.x = POSE_BASE.pe - agachado * 0.6;
  partes.peEsquerdo.rotation.x = POSE_BASE.pe - agachado * 0.6;
  partes.quadril.position.y = ALTURA_DO_QUADRIL - 0.28 * agachado + Math.abs(Math.cos(fasePasso)) * 0.05 * corrida
    - 0.08 * pisaNaMachucada - 0.12 * dorme;
  partes.quadril.rotation.y = balanco * 0.08 * corrida - 0.5 * rabada;
  partes.quadril.rotation.z = -0.1 * pisaNaMachucada + 0.15 * dorme;

  // Tronco: curvado; mais baixo na investida e na cravada, ereto em pé
  partes.tronco.rotation.x = POSE_BASE.tronco + 0.06 * corrida + 0.35 * crava + 0.85 * investida - 0.25 * ergue + sacudida
    + 0.18 * cansaco + 0.05 * ofego + Math.sin(fasePasso) * 0.06 * investida // de quatro: o tronco sobe e desce galopando
    + 0.25 * rabada - 0.45 * ruge + 0.55 * dorme;
  // Garra rápida: torce o tronco para trás do lado que puxa e para a frente do lado que bate.
  // Rabada: torce para o lado contrário do quadril (o rabo fica "armado").
  partes.tronco.rotation.y = 0.35 * (patadaDireita - puxaDireita) - 0.35 * (patadaEsquerda - puxaEsquerda)
    + 0.6 * rabada + 0.3 * (preparoTapaDireita - tapaDireita) - 0.3 * (preparoTapaEsquerda - tapaEsquerda);
  partes.tronco.rotation.z = sacudida * 0.6 + 0.08 * Math.sin(fasePasso) * manca;
  partes.tronco.scale.set(1 + 0.04 * ofego + 0.06 * ruge, 1, 1 + 0.05 * ofego + 0.06 * ruge); // peito enche e esvazia
  partes.pescoco.rotation.x = POSE_BASE.pescoco - 0.55 * investida + 0.2 * crava + 0.12 * cansaco - 0.35 * ruge + 0.4 * dorme;
  partes.cabeca.rotation.x = POSE_BASE.cabeca - 0.35 * mira - 0.3 * investida + 0.15 * cansaco - 0.08 * ofego
    - 0.55 * ruge + 0.3 * dorme;

  // Braços: balançam andando (quase tocando o chão); erguidos no aviso; cravados na frente;
  // de quatro na investida (patas no chão, galopando); puxados e jogados na garra rápida
  // Patada de lado: o braço cruza na frente do corpo (preparo) e varre para fora (tapa)
  for (const [ombro, cotovelo, sinal, puxa, patada, preparoTapa, tapa] of [
    [partes.ombroDireito, partes.cotoveloDireito, -1, puxaDireita, patadaDireita, preparoTapaDireita, tapaDireita],
    [partes.ombroEsquerdo, partes.cotoveloEsquerdo, 1, puxaEsquerda, patadaEsquerda, preparoTapaEsquerda, tapaEsquerda],
  ]) {
    const balancoDoBraco = (sinal === -1 ? -balanco : balanco) * passada * (0.9 + 0.5 * investida);
    ombro.rotation.x = POSE_BASE.ombro + balancoDoBraco - 2.3 * ergue - 1.45 * crava - 1.7 * investida - 0.15 * cansaco
      + 0.9 * puxa - 1.3 * patada - 0.7 * preparoTapa - 0.9 * tapa - 0.9 * ruge - 1.1 * dorme;
    ombro.rotation.z = sinal * (0.12 + 0.25 * ergue - 0.06 * cansaco + 0.55 * puxa - 0.45 * patada // patada: atravessa na frente
      - 0.75 * preparoTapa + 1.35 * tapa + 0.7 * ruge - 0.2 * dorme);
    cotovelo.rotation.x = POSE_BASE.cotovelo - 0.6 * ergue + 0.1 * crava - 0.35 * investida + 0.15 * cansaco - 0.9 * puxa + 0.15 * patada
      - 0.8 * preparoTapa + 0.2 * tapa - 0.3 * ruge - 0.9 * dorme;
  }

  partes.cauda.rotation.x = POSE_BASE.cauda + Math.sin(fasePasso * 0.5) * 0.08 + 0.35 * ergue + 0.1 * investida
    - 0.45 * rabada - 0.25 * ruge + 0.3 * dorme;
  partes.cauda.rotation.y = Math.sin(fasePasso) * 0.15 * corrida - 0.7 * rabada + 1.1 * dorme; // dormindo: rabo enrolado do lado

  // Língua: tamanho em metros do modelo (o modelo é aumentado pela escala)
  partes.lingua.visible = lingua > 0.02;
  partes.lingua.scale.set(1, 1, Math.max(0.01, lingua * ALCANCE_DA_LINGUA / ESCALA_DO_CAPELOBO));
}

// Agarrão (versão 0.20.51), por cima da pose normal: no preparo abre os braços para os lados e
// para a frente; agarrando, fecha os dois braços na frente do peito (abraço) e aperta com
// trancos; no arremesso, ergue os braços e joga o tronco para trás
export function posarAgarraoDoCapelobo(partes, { preparoDoAgarrao = 0, agarra = 0, aperto = 0, arremessa = 0 }) {
  if (preparoDoAgarrao === 0 && agarra === 0) return;
  const segurando = agarra * (1 - arremessa);
  for (const [ombro, cotovelo, sinal] of [
    [partes.ombroDireito, partes.cotoveloDireito, -1],
    [partes.ombroEsquerdo, partes.cotoveloEsquerdo, 1],
  ]) {
    ombro.rotation.x += -1.1 * preparoDoAgarrao * (1 - agarra) - 0.7 * segurando - 0.1 * aperto - 1.6 * arremessa;
    ombro.rotation.z += sinal * (1.0 * preparoDoAgarrao * (1 - agarra) - 0.55 * segurando - 0.2 * aperto);
    cotovelo.rotation.x += -0.2 * preparoDoAgarrao - 1.2 * segurando - 0.3 * aperto + 0.5 * arremessa;
  }
  partes.tronco.rotation.x += -0.15 * preparoDoAgarrao + 0.12 * segurando + 0.08 * aperto - 0.35 * arremessa;
  partes.cabeca.rotation.x += -0.2 * aperto; // focinho para cima a cada aperto (rosnando)
}

// O peito de quem está agarrado: entre as duas mãos
const posicaoDaOutraMao = new THREE.Vector3();
export function acharPontoDoAgarraoDoCapelobo(partes, ponto) {
  partes.maoDireita.getWorldPosition(ponto);
  partes.maoEsquerda.getWorldPosition(posicaoDaOutraMao);
  ponto.add(posicaoDaOutraMao).multiplyScalar(0.5);
}

