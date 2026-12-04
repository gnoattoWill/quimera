// Mãos (as armas do jogo, GDD 9.1 e 11). Etapa 15.
// - Cada mão criada é UMA mão só (vai num braço de cada vez), com raridade e nível de melhoria.
// - A mão nova troca o braço da costura para baixo (metade do antebraço + mão).
// - O jogador sempre tem as duas mãos iniciais (uma para cada lado).
// - Mão nova: o Pai cria com partes de chefe (Garras do Capelobo: 2 pelos + 1 garra).
// - Melhoria: cada nível soma 10% do dano base. Custo do nível N: N sucatas de latão e,
//   nas mãos de chefe, (N ÷ 2, para cima) partes comuns do chefe e, a partir do nível 4, 1 parte rara.
//   As mãos iniciais pedem só sucata.
// - Raridade: comum (até nível 7), incomum (até 5, começa +20%), rara (até 3, começa +40%).
//   Por enquanto só há missões ★, então toda mão criada é comum (GDD 11.1).
import * as THREE from 'three';
import { anelChanfrado, anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import {
  colocarNaMao, obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno,
  CONTORNO_DO_CORPO, CONTORNO_DAS_MAOS_E_BOTAS, CONTORNO_DOS_DETALHES, METADE_DO_ANTEBRACO, RAIO_DA_COSTURA,
} from './personagem.js';

export const RARIDADES = {
  comum: { nome: 'Comum', nivelMaximo: 7, bonus: 0 },
  incomum: { nome: 'Incomum', nivelMaximo: 5, bonus: 0.2 },
  rara: { nome: 'Rara', nivelMaximo: 3, bonus: 0.4 },
};
const AUMENTO_POR_NIVEL = 0.1; // 10% do dano base por nível de melhoria
const NIVEL_QUE_PEDE_PARTE_RARA = 4;

// Tipos de mão. custoParaCriar: o que o Pai precisa para criar (null = não se cria).
// parteComum / parteRara: partes do chefe usadas nas melhorias (null = só sucata).
export const TIPOS_DE_MAO = {
  inicial: {
    nome: 'Mão inicial', danoBase: 40, custoParaCriar: null, parteComum: null, parteRara: null,
  },
  garrasDoCapelobo: {
    nome: 'Garras do Capelobo', danoBase: 55,
    custoParaCriar: { peloDoCapelobo: 2, garraDoCapelobo: 1 },
    parteComum: 'peloDoCapelobo', parteRara: 'garraDoCapelobo',
  },
};

// Dano de um golpe com essa mão (dano base + raridade + melhorias)
export function calcularDanoDaMao(mao) {
  const tipo = TIPOS_DE_MAO[mao.tipo];
  return Math.round(tipo.danoBase * (1 + RARIDADES[mao.raridade].bonus + AUMENTO_POR_NIVEL * mao.nivel));
}

// Nome para mostrar nos botões, ex.: "Garras do Capelobo +2"
export function escreverNomeDaMao(mao) {
  return TIPOS_DE_MAO[mao.tipo].nome + (mao.nivel > 0 ? ' +' + mao.nivel : '');
}

export function estaNoNivelMaximo(mao) {
  return mao.nivel >= RARIDADES[mao.raridade].nivelMaximo;
}

// O que custa o próximo nível (null se já está no máximo). Ex.: { sucataDeLatao: 3, peloDoCapelobo: 2 }
export function calcularCustoDaMelhoria(mao) {
  if (estaNoNivelMaximo(mao)) return null;
  const tipo = TIPOS_DE_MAO[mao.tipo];
  const proximoNivel = mao.nivel + 1;
  const custo = { sucataDeLatao: proximoNivel };
  if (tipo.parteComum) custo[tipo.parteComum] = Math.ceil(proximoNivel / 2);
  if (tipo.parteRara && proximoNivel >= NIVEL_QUE_PEDE_PARTE_RARA) custo[tipo.parteRara] = 1;
  return custo;
}

export function temMateriais(inventario, custo) {
  return Object.entries(custo).every(([material, quantidade]) => (inventario[material] || 0) >= quantidade);
}

// GDD 7: Braços novos e Melhorias só mostram opções para as quais há pelo menos um dos materiais
export function temAlgumMaterial(inventario, custo) {
  return Object.keys(custo).some((material) => (inventario[material] || 0) > 0);
}

// ---------- Modelos ----------

// O personagem olha para +z. O modelo começa na linha da costura (y = 0) e desce:
// metade de baixo do antebraço até o pulso (y = -METADE_DO_ANTEBRACO) e a mão abaixo dele.
const COR_DO_PELO = 0x5a4a3e;
const COR_DO_PELO_CLARO = 0x7a6450;
const COR_DAS_GARRAS = 0xe0d4b8;
const COR_DO_LATAO = 0xc8963a;

// Antebraço peludo: um pouco mais grosso que o de pele, para cobrir a emenda na costura
const criarAntebracoPeludo = () => criarPecaPorAneis([
  { y: -METADE_DO_ANTEBRACO, pontos: anelRedondo(4, 0.078, 0.078) },
  { y: 0.005, pontos: anelRedondo(4, RAIO_DA_COSTURA + 0.012, RAIO_DA_COSTURA + 0.012) },
], { fecharEmbaixo: false, fecharEmCima: false });
// Mão peluda do Capelobo: um pouco maior que a mão de pele
const criarMaoPeluda = () => criarPecaPorAneis([
  { y: -0.2, pontos: anelChanfrado(0.085, 0.06, 0.0001).filter((ponto, indice) => indice % 2 === 0) },
  { y: -0.09, pontos: anelChanfrado(0.12, 0.085, 0.0001).filter((ponto, indice) => indice % 2 === 0) },
  { y: 0.0, pontos: anelChanfrado(0.09, 0.07, 0.0001).filter((ponto, indice) => indice % 2 === 0) },
], { fecharEmCima: false });
// Garra de osso: sai dos nós dos dedos, desce e curva para a frente até a ponta
const criarGarraDaMao = (comprimento) => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(4, 0.03, 0.028) },
  { y: -comprimento * 0.5, pontos: anelRedondo(4, 0.024, 0.022).map(([x, z]) => [x, z + comprimento * 0.1]) },
  { y: -comprimento * 0.85, pontos: anelRedondo(4, 0.013, 0.012).map(([x, z]) => [x, z + comprimento * 0.3]) },
  { y: -comprimento * 0.95, pontos: [[0, comprimento * 0.5]] },
], { fecharEmCima: false });
// Pulseira de latão no pulso
const criarPulseira = () => criarPecaPorAneis([
  { y: -0.03, pontos: anelRedondo(6, 0.1, 0.085) },
  { y: 0.03, pontos: anelRedondo(6, 0.105, 0.09) },
]);
const GARRAS_DA_MAO = [[-0.05, 0.2], [0, 0.26], [0.05, 0.2]]; // [x, comprimento]: a do meio é a maior
// A mão do Capelobo foi desenhada para o corpo antigo, mais largo: encolhe para o braço fino de agora
const ESCALA_DA_MAO_DO_CAPELOBO = 0.68;

// Tufos de pelo (folhas) na borda de cima, espetados para cima e para fora por cima da costura:
// mostram que o antebraço do Capelobo foi costurado ali. Dois por face do antebraço.
const DISTANCIA_DA_FACE = (RAIO_DA_COSTURA + 0.012) * Math.SQRT1_2;
function criarPontosDoTufo(anguloDaFace, deslocamentoNaFace, altura) {
  const seno = Math.sin(anguloDaFace);
  const cosseno = Math.cos(anguloDaFace);
  // Monta virado para +z e gira para a face certa
  const girar = ([x, y, z]) => [x * cosseno + z * seno, y, -x * seno + z * cosseno];
  return [
    [deslocamentoNaFace - 0.03, -0.035, DISTANCIA_DA_FACE + 0.006],
    [deslocamentoNaFace + 0.03, -0.035, DISTANCIA_DA_FACE + 0.006],
    [deslocamentoNaFace + 0.012, altura, DISTANCIA_DA_FACE + 0.03],
  ].map(girar);
}
const TUFOS_DO_ANTEBRACO = [0, 1, 2, 3].flatMap((face) => [
  { face, deslocamento: -0.022, altura: 0.04 },
  { face, deslocamento: 0.024, altura: 0.055 },
]);

// Modelo para colocar no encaixe da mão (null = a mão de pele normal)
export function criarModeloDaMao(tipo, opcoes = {}) {
  if (tipo !== 'garrasDoCapelobo') return null;
  const modelo = new THREE.Group();
  const pelo = obterMaterial(COR_DO_PELO, opcoes);
  adicionarPecaComContorno(modelo, 'mao-capelobo-antebraco', criarAntebracoPeludo, pelo, opcoes, CONTORNO_DO_CORPO);
  const peloClaro = obterMaterial(COR_DO_PELO_CLARO, opcoes);
  for (const { face, deslocamento, altura } of TUFOS_DO_ANTEBRACO) {
    const angulo = face * Math.PI / 2;
    const pontos = criarPontosDoTufo(angulo, deslocamento, altura);
    // O "atrás" da folha é para dentro do braço
    adicionarFolhaComContorno(modelo, 'mao-capelobo-tufo-' + face + '-' + deslocamento, pontos, face % 2 ? pelo : peloClaro, opcoes, 1.2,
      [-Math.sin(angulo) * 0.006, 0, -Math.cos(angulo) * 0.006]);
  }
  // Do pulso para baixo
  const mao = new THREE.Group();
  mao.position.y = -METADE_DO_ANTEBRACO;
  mao.scale.setScalar(ESCALA_DA_MAO_DO_CAPELOBO);
  adicionarPecaComContorno(mao, 'mao-capelobo-palma', criarMaoPeluda, pelo, opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
  adicionarPecaComContorno(mao, 'mao-capelobo-pulseira', criarPulseira, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  for (const [x, comprimento] of GARRAS_DA_MAO) {
    adicionarPecaComContorno(mao, 'mao-capelobo-garra-' + comprimento, () => criarGarraDaMao(comprimento), obterMaterial(COR_DAS_GARRAS, opcoes), opcoes, CONTORNO_DOS_DETALHES, x, -0.18, 0.02);
  }
  modelo.add(mao);
  return modelo;
}

// Coloca as mãos equipadas num personagem já montado (jogador, ou a pessoa dentro de um tanque).
// maosEquipadas: { direita, esquerda } do save. As mãos iniciais deixam a mão de pele.
export function equiparMaosNoModelo(juntas, maosEquipadas, opcoes = {}) {
  if (!juntas || !maosEquipadas) return;
  for (const lado of ['direita', 'esquerda']) {
    const mao = maosEquipadas[lado];
    const modeloDaMao = mao ? criarModeloDaMao(mao.tipo, opcoes) : null;
    if (modeloDaMao) colocarNaMao(juntas, lado, modeloDaMao);
  }
}
