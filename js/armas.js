// Armas (GDD 9.1 e 11). Antes eram as próprias mãos; hoje são:
// - facões (1 mão); espadão (2 mãos);
// - martelo-ferradura (1 mão): mais lento e mais forte que o facão (versão 0.20.1).
// - Sem tipos de dano e sem armas de fogo (versão 0.20.21, decisão do dono). A pistola e o
//   canhão saíram por enquanto (estão no histórico do git, versão 0.20.20).
// - Combos (versão 0.20.22): a ordem de toques (F) e seguros (S) escolhe o golpe (COMBOS, abaixo).
// - Cada arma é UMA só (vai numa mão de cada vez; as de 2 mãos ocupam as duas), com raridade,
//   nível de melhoria. Armas não gastam nem quebram (a durabilidade saiu na versão 0.20.13,
//   decisão do dono).
// - O jogador sempre tem os dois facões iniciais (um para cada mão).
// - Arma nova: o Ferreiro forja (Facão do Capelobo: partes do chefe; as outras: sucata de latão).
// - Melhoria: cada nível soma 10% do dano base. Custo do nível N: N sucatas de latão e,
//   nos facões de chefe, (N ÷ 2, para cima) partes comuns do chefe e, a partir do nível 4, 1 parte rara.
//   Os facões iniciais pedem só sucata.
// - Raridade: comum (até nível 7), incomum (até 5, começa +20%), rara (até 3, começa +40%).
//   Por enquanto só há missões ★, então todo facão criado é comum (GDD 11.1).
// - Modelo: o facão fica preso na mão de pele, com a lâmina saindo do punho para baixo e um pouco para a frente.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import { anelRedondo, anelChanfrado, criarPecaPorAneis, criarPecaPorAneis3D } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DOS_DETALHES, METADE_DO_ANTEBRACO } from './personagem.js';

export const RARIDADES = {
  comum: { nome: 'Comum', nivelMaximo: 7, bonus: 0 },
  incomum: { nome: 'Incomum', nivelMaximo: 5, bonus: 0.2 },
  rara: { nome: 'Rara', nivelMaximo: 3, bonus: 0.4 },
};
const AUMENTO_POR_NIVEL = 0.1; // 10% do dano base por nível de melhoria
const NIVEL_QUE_PEDE_PARTE_RARA = 4;
// Tipos de arma. icone: reserva da grade (os menus usam a miniatura 3D). custoParaCriar: o que
// o Ferreiro precisa para forjar (null = não se forja). parteComum / parteRara: partes do chefe
// usadas nas melhorias. maos: 1 ou 2.
// lentidaoDoGolpe: o golpe demora essa vez mais (martelo: 1,45 = 45% mais lento).
// familiaDeCombo: qual lista de COMBOS a arma usa (sem ela: a lista 'basica').
// inclinacao / abertura: como a arma fica na mão (ver criarModeloDaArma).
// deslocamentoNoCabo (2 mãos): quanto o modelo sobe para a mão direita ficar no alto do cabo
// e a esquerda logo abaixo (ver PONTO_DA_SEGUNDA_MAO).
export const TIPOS_DE_ARMA = {
  facao: {
    nome: 'Facão', icone: '🔪', danoBase: 40, custoParaCriar: null, parteComum: null, parteRara: null,
    maos: 1, familiaDeCombo: 'facao', inclinacao: -0.35, abertura: 0.4,
  },
  facaoDoCapelobo: {
    nome: 'Facão do Capelobo', icone: '🗡️', danoBase: 55,
    custoParaCriar: { garraDoCapelobo: 2 }, // o Pelo do Capelobo saiu do jogo (decisão do dono)
    parteComum: 'garraDoCapelobo', parteRara: null,
    maos: 1, familiaDeCombo: 'facao', inclinacao: -0.35, abertura: 0.4,
  },
  marteloFerradura: {
    nome: 'Martelo-ferradura', icone: '🔨', danoBase: 62,
    custoParaCriar: { ferraduraEmBrasa: 2, engrenagem: 2 }, parteComum: 'ferraduraEmBrasa', parteRara: null,
    maos: 1, lentidaoDoGolpe: 1.45, familiaDeCombo: 'martelo', inclinacao: -0.35, abertura: 0.4,
  },
  espadao: {
    nome: 'Espadão', icone: '⚔️', danoBase: 70, custoParaCriar: { sucataDeLatao: 6 }, parteComum: null, parteRara: null,
    maos: 2, familiaDeCombo: 'espadao', inclinacao: -0.3, abertura: 0.15, deslocamentoNoCabo: -0.16,
  },
};

// ---------- Combos (versão 0.20.22, decisão do dono; GDD 9.2) ----------
// F = toque (golpe fraco), S = segurar (golpe forte). O combo é a ordem de F e S: cada linha é
// um passo, achado pela sequência inteira até ele (ex.: 'FFS'). Uma entrada que não continua
// nenhuma linha começa um combo novo com ela. Depois de um FINAL o combo volta ao começo.
// Quem manda é a arma da mão DIREITA (decisão do dono); nos passos da mão esquerda, ela bate
// com o dano e a velocidade da própria arma. Os golpes com as duas mãos usam o dano da direita.
//
// Números para ajustar testando (tempos em segundos, distâncias em metros):
// - mao: 'direita', 'esquerda', 'duas' (as duas lâminas juntas) ou 'daVez' (alterna as mãos);
// - animacao: a pose (animacaoDoPersonagem.js, aplicarPoseDoCombo);
// - multiplicador: vezes o dano da arma;
// - preparo: fim da preparação (a arma recua); golpe: o instante do dano (a lâmina passa);
//   duracao: fim da recuperação (o próximo passo só sai depois disso);
// - alcance: até onde acerta; avanco: o passinho para a frente entre o preparo e o golpe;
// - area: 'leque' (160° na frente) ou 'volta' (360°, todos em volta);
// - ehFinal: finalizador (pausa e tremor maiores, pose segurada, fica parado até o fim);
// - pausa / tremor: pausa de impacto e tremor da câmera no acerto;
// - queda (só no ar): metros por segundo para baixo a partir do fim do preparo; a pose para no
//   instante do golpe até pousar, e o dano sai no pouso;
// - viraMergulho (só no ar): depois do dano, vira o mergulho na hora (com a batida no chão);
// - poseSegurada: segundos parado na pose do golpe (sem ela: 0,22 no FINAL, 0,03 nos outros);
// - ondaNoChao: no instante do golpe sai a onda de poeira no chão (a mesma do mergulho).
// Armas lentas (lentidaoDoGolpe, o martelo) esticam todos os tempos do passo.
const PASSO_DO_GOLPE_FORTE = {
  sequencia: 'S', nome: 'Golpe forte', animacao: 'golpeForte', mao: 'daVez', multiplicador: 1.3,
  preparo: 0.2, golpe: 0.32, duracao: 0.6, alcance: 1.6, avanco: 0.4, area: 'leque', pausa: 0.06, tremor: 0.12,
};
export const COMBOS = {
  facao: {
    chao: [
      { sequencia: 'F', nome: 'Corte diagonal', animacao: 'corteDiagonal', mao: 'direita', multiplicador: 1,
        preparo: 0.06, golpe: 0.12, duracao: 0.26, alcance: 1.35, avanco: 0.3, area: 'leque', pausa: 0.06, tremor: 0.05 },
      { sequencia: 'FF', nome: 'Corte diagonal', animacao: 'corteDiagonal', mao: 'esquerda', multiplicador: 1,
        preparo: 0.06, golpe: 0.12, duracao: 0.26, alcance: 1.35, avanco: 0.3, area: 'leque', pausa: 0.06, tremor: 0.05 },
      { sequencia: 'FFF', nome: 'Corte horizontal', animacao: 'corteHorizontal', mao: 'direita', multiplicador: 1.1,
        preparo: 0.09, golpe: 0.16, duracao: 0.32, alcance: 1.45, avanco: 0.35, area: 'leque', pausa: 0.06, tremor: 0.06 },
      { sequencia: 'FFFF', nome: 'Corte em X', animacao: 'corteEmX', mao: 'duas', multiplicador: 2, ehFinal: true,
        preparo: 0.22, golpe: 0.32, duracao: 0.85, alcance: 1.5, avanco: 0.45, area: 'leque', pausa: 0.12, tremor: 0.18 },
      { sequencia: 'FS', nome: 'Estocada dupla', animacao: 'estocadaDupla', mao: 'duas', multiplicador: 1.6,
        preparo: 0.14, golpe: 0.24, duracao: 0.5, alcance: 1.8, avanco: 0.8, area: 'leque', pausa: 0.08, tremor: 0.1 },
      { sequencia: 'FFS', nome: 'Pião', animacao: 'piao', mao: 'duas', multiplicador: 1.5, ehFinal: true,
        preparo: 0.2, golpe: 0.46, duracao: 0.9, alcance: 1.7, avanco: 0.2, area: 'volta', pausa: 0.12, tremor: 0.16 },
      { ...PASSO_DO_GOLPE_FORTE, mao: 'direita' },
      { sequencia: 'SS', nome: 'Descida dupla', animacao: 'descidaDupla', mao: 'duas', multiplicador: 2, ehFinal: true,
        preparo: 0.22, golpe: 0.34, duracao: 0.85, alcance: 1.6, avanco: 0.4, area: 'leque', pausa: 0.12, tremor: 0.2 },
    ],
    // No ar (versão 0.20.23): três cortes alternando, o terceiro girando; F S cai cortando em X.
    // S sozinho no ar = golpe forte normal (decisão do dono).
    ar: [
      { sequencia: 'F', nome: 'Corte no ar', animacao: 'corteDiagonal', mao: 'direita', multiplicador: 1,
        preparo: 0.06, golpe: 0.12, duracao: 0.26, alcance: 1.35, avanco: 0.2, area: 'leque', pausa: 0.06, tremor: 0.05 },
      { sequencia: 'FF', nome: 'Corte no ar', animacao: 'corteDiagonal', mao: 'esquerda', multiplicador: 1,
        preparo: 0.06, golpe: 0.12, duracao: 0.26, alcance: 1.35, avanco: 0.2, area: 'leque', pausa: 0.06, tremor: 0.05 },
      { sequencia: 'FFF', nome: 'Giro no ar', animacao: 'giroNoAr', mao: 'direita', multiplicador: 1.2,
        preparo: 0.08, golpe: 0.26, duracao: 0.4, alcance: 1.5, avanco: 0.2, area: 'volta', pausa: 0.07, tremor: 0.08 },
      { sequencia: 'FS', nome: 'Cruz descendente', animacao: 'cruzDescendente', mao: 'duas', multiplicador: 1.8, ehFinal: true,
        preparo: 0.18, golpe: 0.3, duracao: 0.8, alcance: 1.6, avanco: 0.3, area: 'leque', pausa: 0.12, tremor: 0.2, queda: 16 },
      { ...PASSO_DO_GOLPE_FORTE, mao: 'direita' },
    ],
  },
  // Espadão (2 mãos, versão 0.20.24): golpes largos e mais lentos; a mão esquerda segura o cabo
  espadao: {
    chao: [
      { sequencia: 'F', nome: 'Corte diagonal', animacao: 'corteDiagonal', mao: 'direita', multiplicador: 1,
        preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.8, avanco: 0.3, area: 'leque', pausa: 0.07, tremor: 0.08 },
      { sequencia: 'FF', nome: 'Corte horizontal de volta', animacao: 'corteHorizontal', mao: 'direita', multiplicador: 1.1,
        preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: 0.3, area: 'leque', pausa: 0.07, tremor: 0.09 },
      { sequencia: 'FFF', nome: 'Giro de 360°', animacao: 'giroDoEspadao', mao: 'direita', multiplicador: 2, ehFinal: true,
        preparo: 0.26, golpe: 0.56, duracao: 1.05, alcance: 2, avanco: 0.2, area: 'volta', pausa: 0.13, tremor: 0.2 },
      { sequencia: 'FS', nome: 'Estocada longa', animacao: 'estocadaDupla', mao: 'direita', multiplicador: 1.8,
        preparo: 0.18, golpe: 0.28, duracao: 0.6, alcance: 2.4, avanco: 1, area: 'leque', pausa: 0.09, tremor: 0.12 },
      { ...PASSO_DO_GOLPE_FORTE, mao: 'direita', alcance: 1.9 },
      { sequencia: 'SS', nome: 'Corte vertical', animacao: 'corteVertical', mao: 'direita', multiplicador: 2.5, ehFinal: true,
        preparo: 0.45, golpe: 0.62, duracao: 1.5, alcance: 2, avanco: 0.4, area: 'leque', pausa: 0.16, tremor: 0.32, poseSegurada: 0.45 },
    ],
    ar: [
      { sequencia: 'F', nome: 'Corte no ar', animacao: 'corteDiagonal', mao: 'direita', multiplicador: 1,
        preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.8, avanco: 0.2, area: 'leque', pausa: 0.07, tremor: 0.08 },
      { sequencia: 'FF', nome: 'Corte horizontal no ar', animacao: 'corteHorizontal', mao: 'direita', multiplicador: 1.1,
        preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: 0.2, area: 'leque', pausa: 0.07, tremor: 0.09 },
      { sequencia: 'S', nome: 'Queda de lâmina', animacao: 'corteVertical', mao: 'direita', multiplicador: 2, ehFinal: true,
        preparo: 0.16, golpe: 0.26, duracao: 0.5, alcance: 1.9, avanco: 0.2, area: 'leque', pausa: 0.12, tremor: 0.15, viraMergulho: true },
    ],
  },
  // Martelo-ferradura (1 mão, versão 0.20.25): batidas mais lentas (lentidaoDoGolpe 1,45 estica os
  // tempos). Sem lista do ar: no ar usa a do chão (decisão do dono).
  martelo: {
    chao: [
      { sequencia: 'F', nome: 'Batida', animacao: 'corteDiagonal', mao: 'direita', multiplicador: 1,
        preparo: 0.07, golpe: 0.13, duracao: 0.27, alcance: 1.45, avanco: 0.3, area: 'leque', pausa: 0.08, tremor: 0.08 },
      { sequencia: 'FF', nome: 'Batida de volta', animacao: 'corteHorizontal', mao: 'direita', multiplicador: 1,
        preparo: 0.07, golpe: 0.13, duracao: 0.27, alcance: 1.45, avanco: 0.3, area: 'leque', pausa: 0.08, tremor: 0.08 },
      { sequencia: 'FFF', nome: 'Batida por cima', animacao: 'corteVertical', mao: 'direita', multiplicador: 2, ehFinal: true,
        preparo: 0.22, golpe: 0.34, duracao: 0.8, alcance: 1.6, avanco: 0.35, area: 'leque', pausa: 0.13, tremor: 0.22 },
      { ...PASSO_DO_GOLPE_FORTE, mao: 'direita' },
      { sequencia: 'SS', nome: 'Tremor', animacao: 'batidaNoChao', mao: 'direita', multiplicador: 2, ehFinal: true,
        preparo: 0.3, golpe: 0.44, duracao: 1, alcance: 2.4, avanco: 0.1, area: 'volta', pausa: 0.15, tremor: 0.3, ondaNoChao: true },
    ],
  },
  // Arma sem família de combos (nenhuma hoje; para armas novas): golpe fraco e forte
  basica: {
    chao: [
      { sequencia: 'F', nome: 'Golpe', animacao: 'corteDiagonal', mao: 'daVez', multiplicador: 1,
        preparo: 0.05, golpe: 0.1, duracao: 0.22, alcance: 1.35, avanco: 0.3, area: 'leque', pausa: 0.06, tremor: 0.05 },
      PASSO_DO_GOLPE_FORTE,
    ],
  },
};

// Lista de passos da arma da mão direita no chão ou no ar (sem lista do ar: usa a do chão)
export function obterListaDeCombos(arma, estaNoAr) {
  const familia = COMBOS[TIPOS_DE_ARMA[arma.tipo].familiaDeCombo] || COMBOS.basica;
  return (estaNoAr && familia.ar) || familia.chao;
}

// O próximo passo: continua a sequência, ou começa um combo novo com a entrada ('F' ou 'S')
export function acharPassoDoCombo(lista, sequenciaAtual, entrada) {
  return lista.find((passo) => passo.sequencia === sequenciaAtual + entrada)
    || lista.find((passo) => passo.sequencia === entrada);
}

// Dano de um golpe agora
export function calcularDanoAtual(arma) {
  return Math.round(calcularDanoDaArma(arma));
}

// Ex.: "1 mão" ou "2 mãos" (sem tipos de dano desde a versão 0.20.21)
export function descreverArma(tipo) {
  return TIPOS_DE_ARMA[tipo].maos === 2 ? '2 mãos' : '1 mão';
}

// Dano de um golpe com essa arma (dano base + raridade + melhorias)
export function calcularDanoDaArma(arma) {
  const tipo = TIPOS_DE_ARMA[arma.tipo];
  return Math.round(tipo.danoBase * (1 + RARIDADES[arma.raridade].bonus + AUMENTO_POR_NIVEL * arma.nivel));
}

// Nome para mostrar nos menus, ex.: "Facão do Capelobo +2"
export function escreverNomeDaArma(arma) {
  return TIPOS_DE_ARMA[arma.tipo].nome + (arma.nivel > 0 ? ' +' + arma.nivel : '');
}

export function estaNoNivelMaximo(arma) {
  return arma.nivel >= RARIDADES[arma.raridade].nivelMaximo;
}

// O que custa o próximo nível (null se já está no máximo). Ex.: { sucataDeLatao: 3, garraDoCapelobo: 2 }
export function calcularCustoDaMelhoria(arma) {
  if (estaNoNivelMaximo(arma)) return null;
  const tipo = TIPOS_DE_ARMA[arma.tipo];
  const proximoNivel = arma.nivel + 1;
  const custo = { sucataDeLatao: proximoNivel };
  if (tipo.parteComum) custo[tipo.parteComum] = Math.ceil(proximoNivel / 2);
  if (tipo.parteRara && proximoNivel >= NIVEL_QUE_PEDE_PARTE_RARA) custo[tipo.parteRara] = 1;
  return custo;
}

export function temMateriais(inventario, custo) {
  return Object.entries(custo).every(([material, quantidade]) => (inventario[material] || 0) >= quantidade);
}

// GDD 7: Armas novas e Melhorias só mostram opções para as quais há pelo menos um dos materiais
export function temAlgumMaterial(inventario, custo) {
  return Object.keys(custo).some((material) => (inventario[material] || 0) > 0);
}

// ---------- Modelos ----------
//
// O facão é montado "pendurado" (cabo em cima, lâmina descendo em -y; dorso em +z, fio em -z)
// e depois girado: a lâmina continua o antebraço, um pouco inclinada para a frente, com o fio
// virado para FORA do corpo. Assim a parte larga da lâmina aparece de frente e de costas
// (para quem olha da câmera), e não só o fio fininho.
const COR_DA_LAMINA = 0xc4ccd4;
const COR_DO_CABO_DE_MADEIRA = 0x6a4024;
const COR_DO_LATAO = 0xc8963a;
const COR_DO_OSSO = 0xe8dcc0;
const COR_DO_PELO = 0x5a4a3e;
const COR_DO_FERRO = 0x3a3a44;
const COR_DA_BRASA = 0xff6a1a;
const ESPESSURA_DA_LAMINA = 0.012;
// Cada tipo tem inclinacao (radianos: a ponta vai para a frente) e abertura (a ponta vai
// para fora do corpo, em V), ver TIPOS_DE_ARMA.

// Lâmina com corte em losango (dorso, lado, fio, lado). medidas: [y, dorso, fio] de cada anel;
// a ponta é um ponto só, no lado do fio.
function criarLamina(medidas, ponta) {
  const aneis = medidas.map(([y, dorso, fio]) => ({
    y,
    pontos: [[0, dorso], [ESPESSURA_DA_LAMINA, (dorso + fio) / 2], [0, fio], [-ESPESSURA_DA_LAMINA, (dorso + fio) / 2]],
  }));
  aneis.push({ y: ponta[0], pontos: [[0, ponta[1]]] });
  return criarPecaPorAneis(aneis, { fecharEmCima: true });
}

// Facão comum: lâmina de aço que alarga perto da ponta, guarda de latão e cabo de madeira
const criarLaminaDoFacao = () => criarLamina([[-0.07, 0.03, -0.03], [-0.38, 0.035, -0.055], [-0.52, 0.025, -0.065]], [-0.6, -0.03]);
// Lâmina do Capelobo: de osso, mais larga e mais comprida, com a ponta curvada para baixo
const criarLaminaDoCapelobo = () => criarLamina([[-0.07, 0.034, -0.034], [-0.4, 0.045, -0.068], [-0.58, 0.028, -0.078]], [-0.68, -0.06]);
const criarCabo = () => criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(5, 0.024, 0.024) },
  { y: 0.1, pontos: anelRedondo(5, 0.022, 0.022) },
]);
const criarGuarda = () => criarPecaPorAneis([
  { y: -0.075, pontos: anelRedondo(5, 0.034, 0.04) },
  { y: -0.055, pontos: anelRedondo(5, 0.034, 0.04) },
]);
// Dentes no dorso da lâmina do Capelobo (folhas triangulares): [y de cima, y de baixo, altura]
const DENTES_DO_CAPELOBO = [[-0.16, -0.22, 0.06], [-0.26, -0.32, 0.065], [-0.36, -0.42, 0.06]];

// Espadão: um facão gigante (decisão do dono, etapa 16.11): lâmina de um fio só que alarga
// perto da ponta, guarda de latão em anel e cabo longo de madeira (para as duas mãos)
const criarLaminaDoEspadao = () => criarLamina([[-0.1, 0.04, -0.04], [-0.75, 0.05, -0.09], [-1.0, 0.035, -0.105]], [-1.15, -0.05]);
const criarCaboDoEspadao = () => criarPecaPorAneis([
  { y: -0.08, pontos: anelRedondo(5, 0.026, 0.026) },
  { y: 0.2, pontos: anelRedondo(5, 0.024, 0.024) },
]);
const criarGuardaDoEspadao = () => criarPecaPorAneis([
  { y: -0.11, pontos: anelRedondo(5, 0.046, 0.054) },
  { y: -0.08, pontos: anelRedondo(5, 0.046, 0.054) },
]);
// Martelo-ferradura: cabo de madeira com anel de latão e uma cabeça de ferro; na face que bate,
// uma ferradura em brasa da Mula-sem-cabeça (a face fica para fora, como o fio do facão)
const criarCaboDoMartelo = () => criarPecaPorAneis([
  { y: -0.4, pontos: anelRedondo(5, 0.021, 0.021) },
  { y: 0.1, pontos: anelRedondo(5, 0.024, 0.024) },
]);
const criarCabecaDoMartelo = () => criarPecaPorAneis([
  { y: -0.53, pontos: anelChanfrado(0.06, 0.13, 0.02) },
  { y: -0.35, pontos: anelChanfrado(0.06, 0.13, 0.02) },
]);
const criarFerraduraDoMartelo = () => criarTubo(Array.from({ length: 7 }, (_, i) => {
  const angulo = -2.3 + (i / 6) * 4.6;
  return [Math.sin(angulo) * 0.052, -0.44 + Math.cos(angulo) * 0.052, -0.136, 0.013];
}), 4);
// Tubo facetado que segue um caminho em 3D (para peças tortas: a ferradura do martelo). eixo: [[x, y, z, raio], ...]; cada anel fica de frente para o caminho.
// No fim, garante as faces viradas para fora (o contorno preto depende disso).
const vetorDoEixo = new THREE.Vector3();
const vetorDeReferencia = new THREE.Vector3();
const primeiroLadoDoAnel = new THREE.Vector3();
const segundoLadoDoAnel = new THREE.Vector3();
function criarTubo(eixo, lados = 6, tamparAsPontas = true) {
  const aneis = eixo.map(([x, y, z, raio], indice) => {
    const anterior = eixo[Math.max(indice - 1, 0)];
    const proximo = eixo[Math.min(indice + 1, eixo.length - 1)];
    vetorDoEixo.set(proximo[0] - anterior[0], proximo[1] - anterior[1], proximo[2] - anterior[2]).normalize();
    vetorDeReferencia.set(Math.abs(vetorDoEixo.y) < 0.9 ? 0 : 1, Math.abs(vetorDoEixo.y) < 0.9 ? 1 : 0, 0);
    primeiroLadoDoAnel.crossVectors(vetorDoEixo, vetorDeReferencia).normalize();
    segundoLadoDoAnel.crossVectors(vetorDoEixo, primeiroLadoDoAnel).normalize();
    const pontos = [];
    for (let i = 0; i < lados; i++) {
      const angulo = (i + 0.5) / lados * Math.PI * 2;
      const seno = Math.sin(angulo) * raio;
      const cosseno = Math.cos(angulo) * raio;
      pontos.push([
        x + primeiroLadoDoAnel.x * seno + segundoLadoDoAnel.x * cosseno,
        y + primeiroLadoDoAnel.y * seno + segundoLadoDoAnel.y * cosseno,
        z + primeiroLadoDoAnel.z * seno + segundoLadoDoAnel.z * cosseno,
      ]);
    }
    return { pontos };
  });
  const geometria = criarPecaPorAneis3D(aneis, { fecharEmbaixo: tamparAsPontas, fecharEmCima: tamparAsPontas });
  virarFacesParaFora(geometria);
  return geometria;
}

// Se o volume deu negativo, as faces estão viradas para dentro: troca a ordem dos cantos
function virarFacesParaFora(geometria) {
  const posicoes = geometria.attributes.position;
  let volume = 0;
  for (let i = 0; i < posicoes.count; i += 3) {
    const ax = posicoes.getX(i), ay = posicoes.getY(i), az = posicoes.getZ(i);
    const bx = posicoes.getX(i + 1), by = posicoes.getY(i + 1), bz = posicoes.getZ(i + 1);
    const cx = posicoes.getX(i + 2), cy = posicoes.getY(i + 2), cz = posicoes.getZ(i + 2);
    volume += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  if (volume >= 0) return;
  for (const atributo of Object.values(geometria.attributes)) {
    const tamanho = atributo.itemSize;
    for (let i = 0; i < atributo.count; i += 3) {
      for (let componente = 0; componente < tamanho; componente++) {
        const indiceB = (i + 1) * tamanho + componente;
        const indiceC = (i + 2) * tamanho + componente;
        const guardado = atributo.array[indiceB];
        atributo.array[indiceB] = atributo.array[indiceC];
        atributo.array[indiceC] = guardado;
      }
    }
  }
  geometria.computeVertexNormals();
}

// Onde a mão esquerda segura as armas de 2 mãos (no cabo, logo abaixo da direita)
const PONTO_DA_SEGUNDA_MAO = new THREE.Vector3(0, -0.13, 0);
// Rastro do golpe (rastroDaArma.js): [y do meio, y da ponta, z] na montagem "pendurada" da arma
const PONTOS_DO_RASTRO = {
  facao: [-0.25, -0.6, -0.04],
  facaoDoCapelobo: [-0.27, -0.68, -0.06],
  espadao: [-0.45, -1.15, -0.06],
  marteloFerradura: [-0.35, -0.53, -0.13], // a face da cabeça que bate
};
// Modelo do facão (já girado), para pôr na mão. lado: 'direita' ou 'esquerda' (o fio vira para fora)
export function criarModeloDaArma(tipo, opcoes = {}, lado = 'direita') {
  const facao = new THREE.Group();
  if (tipo === 'espadao') {
    adicionarPecaComContorno(facao, 'espadao-lamina', criarLaminaDoEspadao, obterMaterial(COR_DA_LAMINA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'espadao-cabo', criarCaboDoEspadao, obterMaterial(COR_DO_CABO_DE_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'espadao-guarda2', criarGuardaDoEspadao, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  } else if (tipo === 'marteloFerradura') {
    adicionarPecaComContorno(facao, 'martelo-cabo', criarCaboDoMartelo, obterMaterial(COR_DO_CABO_DE_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'martelo-anel', criarGuarda, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'martelo-cabeca', criarCabecaDoMartelo, obterMaterial(COR_DO_FERRO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'martelo-ferradura', criarFerraduraDoMartelo, obterMaterial(COR_DA_BRASA, opcoes, { brilho: COR_DA_BRASA }), opcoes, CONTORNO_DOS_DETALHES);
  } else if (tipo === 'facaoDoCapelobo') {
    adicionarPecaComContorno(facao, 'facaoDoCapelobo-lamina', criarLaminaDoCapelobo, obterMaterial(COR_DO_OSSO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'facaoDoCapelobo-cabo', criarCabo, obterMaterial(COR_DO_PELO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    for (const [yDeCima, yDeBaixo, altura] of DENTES_DO_CAPELOBO) {
      adicionarFolhaComContorno(facao, 'facaoDoCapelobo-dente' + yDeCima, [[0, yDeCima, 0.03], [0, yDeBaixo, 0.03], [0, yDeCima - 0.01, altura + 0.02]],
        obterMaterial(COR_DO_OSSO, opcoes), opcoes, 1.25, [0, 0, -0.004]);
    }
  } else {
    adicionarPecaComContorno(facao, 'facao-lamina', criarLaminaDoFacao, obterMaterial(COR_DA_LAMINA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'facao-cabo', criarCabo, obterMaterial(COR_DO_CABO_DE_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  }
  if (tipo === 'facao' || tipo === 'facaoDoCapelobo') {
    adicionarPecaComContorno(facao, 'facao-guarda', criarGuarda, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  }
  const regras = TIPOS_DE_ARMA[tipo];
  // Armas de 2 mãos sobem no cabo: a mão direita fica no alto e a esquerda logo abaixo
  if (regras.deslocamentoNoCabo) for (const peca of facao.children) peca.position.y += regras.deslocamentoNoCabo;
  // Fio (-z da montagem) para fora: a mão direita fica em -x, a esquerda em +x. Ponta para baixo e à frente.
  const giro = Math.PI / 2;
  // As peças ficam num grupo próprio (a animação mexe nele: arma de 2 mãos no ombro)
  const pecas = facao;
  juntarPecasParadas(pecas); // as peças da arma viram poucas (menos pedidos de desenho)
  if (regras.maos === 2) pecas.userData.pontoDaSegundaMao = PONTO_DA_SEGUNDA_MAO.clone();
  const pontosDoRastro = PONTOS_DO_RASTRO[tipo];
  if (pontosDoRastro) {
    const [yDoMeio, yDaPonta, z] = pontosDoRastro;
    const deslocamento = regras.deslocamentoNoCabo ?? 0;
    pecas.userData.pontosDoRastro = {
      tipo,
      meio: new THREE.Vector3(0, yDoMeio + deslocamento, z),
      ponta: new THREE.Vector3(0, yDaPonta + deslocamento, z),
    };
  }
  const girada = new THREE.Group();
  girada.rotation.set(regras.inclinacao, lado === 'direita' ? giro : -giro, 0);
  girada.add(pecas);
  // Dentro do punho fechado: abaixo do pulso, no meio da mão
  const naMao = new THREE.Group();
  naMao.position.set(0, -METADE_DO_ANTEBRACO - 0.1, 0.0);
  // Lâmina um pouco aberta para fora (em V): aparece até de costas, com os braços em guarda
  naMao.rotation.z = lado === 'direita' ? -regras.abertura : regras.abertura;
  naMao.add(girada);
  naMao.userData.ehArma = true;
  naMao.userData.pecas = pecas;
  return naMao;
}

// Põe as armas equipadas nas mãos de um personagem já montado (tira as que estavam).
// armasEquipadas: { direita, esquerda } do save. Arma de 2 mãos (a mesma nos dois lados)
// aparece só na mão direita.
export function equiparArmasNoModelo(partes, armasEquipadas, opcoes = {}) {
  if (!partes || !armasEquipadas) return;
  const ehDeDuasMaos = armasEquipadas.direita && armasEquipadas.direita === armasEquipadas.esquerda;
  for (const lado of ['direita', 'esquerda']) {
    const encaixe = lado === 'esquerda' ? partes.encaixeDaMaoEsquerda : partes.encaixeDaMaoDireita;
    for (const filho of [...encaixe.children]) {
      if (filho.userData.ehArma) encaixe.remove(filho);
    }
    const arma = armasEquipadas[lado];
    if (arma && !(ehDeDuasMaos && lado === 'esquerda')) encaixe.add(criarModeloDaArma(arma.tipo, opcoes, lado));
  }
  // Arma de 2 mãos: a animação põe a mão esquerda no cabo dela (segurarComAsDuasMaos)
  partes.armaDeDuasMaos = ehDeDuasMaos ? partes.encaixeDaMaoDireita.children.find((filho) => filho.userData.ehArma).userData.pecas : null;
}
