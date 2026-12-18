// Armas (GDD 9.1 e 11). Desde a versão 0.20.63 (decisão do dono) só existe o ESPADÃO (2 mãos).
// Os facões, o Forjar e o Melhorar do Ferreiro e o Escolher arma do Baú saíram (estão no
// histórico do git, versão 0.20.62). O martelo saiu na 0.20.43; a pistola e o canhão, na 0.20.21.
// - Combos (versão 0.20.22): a ordem de toques (F) e o lançador (L) escolhem o golpe (COMBOS, abaixo).
// - Dano: o danoBase do Espadão vezes o multiplicador de cada passo do combo (a vida em pontos
//   da 0.20.63 voltou a ser em números na 0.20.64).
//   Raridade e nível continuam no save (para não mexer no formato), sem uso.
// - Armas não gastam nem quebram (a durabilidade saiu na versão 0.20.13).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DOS_DETALHES, METADE_DO_ANTEBRACO } from './personagem.js';

export const RARIDADES = {
  comum: { nome: 'Comum', nivelMaximo: 7, bonus: 0 },
  incomum: { nome: 'Incomum', nivelMaximo: 5, bonus: 0.2 },
  rara: { nome: 'Rara', nivelMaximo: 3, bonus: 0.4 },
};
const AUMENTO_POR_NIVEL = 0.1; // 10% do dano base por nível (saves antigos)
// Tipos de arma. icone: reserva da grade (os menus usam a miniatura 3D). maos: 1 ou 2.
// familiaDeCombo: qual lista de COMBOS a arma usa (sem ela: a lista 'basica').
// inclinacao / abertura: como a arma fica na mão (ver criarModeloDaArma).
// deslocamentoNoCabo (2 mãos): quanto o modelo sobe para a mão direita ficar no alto do cabo
// e a esquerda logo abaixo (ver PONTO_DA_SEGUNDA_MAO).
export const TIPOS_DE_ARMA = {
  espadao: {
    nome: 'Espadão', icone: '⚔️', danoBase: 70,
    maos: 2, familiaDeCombo: 'espadao', inclinacao: -0.3, abertura: 0.15, deslocamentoNoCabo: -0.16,
  },
};

// ---------- Combos (versão 0.20.22, decisão do dono; GDD 9.2) ----------
// F = toque. L = lançador (deslizar para baixo e logo para cima, no chão; versão 0.20.44).
// Segurar não ataca mais (versão 0.20.44, decisão do dono). Cada linha é um passo, achado pela
// sequência inteira até ele (ex.: 'FFF'). Uma entrada que não continua nenhuma linha começa um
// combo novo com ela. Depois de um FINAL o combo volta ao começo.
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
// - ondaNoChao: no instante do golpe sai a onda de poeira no chão (a mesma do mergulho);
// - lancaParaCima: o lançador; os mobs atingidos sobem e o jogador sobe junto (combate.js).
// Armas lentas (lentidaoDoGolpe) esticam todos os tempos do passo.
// Lançador (versão 0.20.44, decisão do dono): corte de baixo para cima que joga os mobs para o
// alto (chefes e gigantes levam o dano, mas não sobem); o jogador sobe junto e segue no ar
const PASSO_DO_LANCADOR = {
  sequencia: 'L', nome: 'Lançador', animacao: 'corteParaCima', mao: 'direita', multiplicador: 1.2, lancaParaCima: true,
  preparo: 0.1, golpe: 0.18, duracao: 0.42, alcance: 1.6, avanco: 0.3, area: 'leque', pausa: 0.07, tremor: 0.1,
};
export const COMBOS = {
  // Espadão (2 mãos, versão 0.20.24): golpes largos e mais lentos; a mão esquerda segura o cabo.
  // Versão 0.20.45 (decisão do dono): corta da direita para a esquerda, volta da esquerda para a
  // direita e depois gira
  espadao: {
    chao: [
      { sequencia: 'F', nome: 'Corte horizontal', animacao: 'corteHorizontal', mao: 'direita', multiplicador: 1,
        preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.8, avanco: 0.3, area: 'leque', pausa: 0.07, tremor: 0.08 },
      { sequencia: 'FF', nome: 'Corte horizontal de volta', animacao: 'corteHorizontalDeVolta', mao: 'direita', multiplicador: 1.1,
        preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: 0.3, area: 'leque', pausa: 0.07, tremor: 0.09 },
      { sequencia: 'FFF', nome: 'Giro de 360°', animacao: 'giroDoEspadao', mao: 'direita', multiplicador: 2, ehFinal: true,
        preparo: 0.26, golpe: 0.56, duracao: 1.05, alcance: 2, avanco: 0.2, area: 'volta', pausa: 0.13, tremor: 0.2 },
      { ...PASSO_DO_LANCADOR, alcance: 1.9 },
    ],
    ar: [
      { sequencia: 'F', nome: 'Corte horizontal no ar', animacao: 'corteHorizontal', mao: 'direita', multiplicador: 1,
        preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.8, avanco: 0.2, area: 'leque', pausa: 0.07, tremor: 0.08 },
      { sequencia: 'FF', nome: 'Corte horizontal de volta no ar', animacao: 'corteHorizontalDeVolta', mao: 'direita', multiplicador: 1.1,
        preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: 0.2, area: 'leque', pausa: 0.07, tremor: 0.09 },
    ],
  },
  // Arma sem família de combos (nenhuma hoje; para armas novas): golpe e lançador
  basica: {
    chao: [
      { sequencia: 'F', nome: 'Golpe', animacao: 'corteDiagonal', mao: 'daVez', multiplicador: 1,
        preparo: 0.05, golpe: 0.1, duracao: 0.22, alcance: 1.35, avanco: 0.3, area: 'leque', pausa: 0.06, tremor: 0.05 },
      PASSO_DO_LANCADOR,
    ],
  },
};

// Lista de passos da arma da mão direita no chão ou no ar (sem lista do ar: usa a do chão)
export function obterListaDeCombos(arma, estaNoAr) {
  const familia = COMBOS[TIPOS_DE_ARMA[arma.tipo].familiaDeCombo] || COMBOS.basica;
  return (estaNoAr && familia.ar) || familia.chao;
}

// O próximo passo: continua a sequência, ou começa um combo novo com a entrada ('F' ou 'L')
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

export function temMateriais(inventario, custo) {
  return Object.entries(custo).every(([material, quantidade]) => (inventario[material] || 0) >= quantidade);
}

// ---------- Modelos ----------
//
// A arma é montada "pendurada" (cabo em cima, lâmina descendo em -y; dorso em +z, fio em -z)
// e depois girado: a lâmina continua o antebraço, um pouco inclinada para a frente, com o fio
// virado para FORA do corpo. Assim a parte larga da lâmina aparece de frente e de costas
// (para quem olha da câmera), e não só o fio fininho.
const COR_DA_LAMINA = 0xc4ccd4;
const COR_DO_CABO_DE_MADEIRA = 0x6a4024;
const COR_DO_LATAO = 0xc8963a;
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
// Onde a mão esquerda segura as armas de 2 mãos (no cabo, logo abaixo da direita)
const PONTO_DA_SEGUNDA_MAO = new THREE.Vector3(0, -0.13, 0);
// Rastro do golpe (rastroDaArma.js): [y do meio, y da ponta, z] na montagem "pendurada" da arma
const PONTOS_DO_RASTRO = {
  espadao: [-0.45, -1.15, -0.06],
};
// Modelo da arma (já girado), para pôr na mão. lado: 'direita' ou 'esquerda' (o fio vira para fora)
export function criarModeloDaArma(tipoPedido, opcoes = {}, lado = 'direita') {
  const tipo = tipoPedido;
  const facao = new THREE.Group();
  if (tipo === 'espadao') {
    adicionarPecaComContorno(facao, 'espadao-lamina', criarLaminaDoEspadao, obterMaterial(COR_DA_LAMINA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'espadao-cabo', criarCaboDoEspadao, obterMaterial(COR_DO_CABO_DE_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'espadao-guarda2', criarGuardaDoEspadao, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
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
