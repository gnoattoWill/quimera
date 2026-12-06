// Armas (GDD 9.1 e 11). Antes eram as próprias mãos; hoje são:
// - facões (1 mão, cortante); espadão (2 mãos, cortante);
// - pistola com baioneta (1 mão): golpe perfurante; com a mira travada, ATIRA (perfurante);
// - canhão-tacape (2 mãos): pancada contundente; com a mira travada, ATIRA uma bala que acerta em área.
// - Cada arma é UMA só (vai numa mão de cada vez; as de 2 mãos ocupam as duas), com raridade,
//   nível de melhoria e DURABILIDADE: cada golpe gasta 1 (até errando), cada tiro gasta muito.
//   Sem durabilidade a arma QUEBRA: dá metade do dano e as de fogo não atiram. O Ferreiro conserta.
// - O jogador sempre tem os dois facões iniciais (um para cada mão).
// - Arma nova: o Ferreiro forja (Facão do Capelobo: partes do chefe; as outras: sucata de latão).
// - Melhoria: cada nível soma 10% do dano base. Custo do nível N: N sucatas de latão e,
//   nos facões de chefe, (N ÷ 2, para cima) partes comuns do chefe e, a partir do nível 4, 1 parte rara.
//   Os facões iniciais pedem só sucata.
// - Raridade: comum (até nível 7), incomum (até 5, começa +20%), rara (até 3, começa +40%).
//   Por enquanto só há missões ★, então todo facão criado é comum (GDD 11.1).
// - Modelo: o facão fica preso na mão de pele, com a lâmina saindo do punho para baixo e um pouco para a frente.
import * as THREE from 'three';
import { anelRedondo, anelChanfrado, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DOS_DETALHES, METADE_DO_ANTEBRACO } from './personagem.js';

export const RARIDADES = {
  comum: { nome: 'Comum', nivelMaximo: 7, bonus: 0 },
  incomum: { nome: 'Incomum', nivelMaximo: 5, bonus: 0.2 },
  rara: { nome: 'Rara', nivelMaximo: 3, bonus: 0.4 },
};
const AUMENTO_POR_NIVEL = 0.1; // 10% do dano base por nível de melhoria
const NIVEL_QUE_PEDE_PARTE_RARA = 4;
// Durabilidade [PROPOSTA, ajustar testando]
export const GASTO_DE_DURABILIDADE_POR_GOLPE = 1; // cada golpe, até o que erra ou vai no ar
export const DANO_DA_ARMA_QUEBRADA = 0.5; // quebrada: metade do dano
const DURABILIDADE_POR_SUCATA_NO_CONSERTO = 25; // 1 sucata de latão conserta 25 pontos
// Tipos de dano (GDD 9.6): cada golpe e cada tiro tem um
export const TIPOS_DE_DANO = {
  cortante: { nome: 'Cortante', icone: '🗡️' },
  perfurante: { nome: 'Perfurante', icone: '📌' },
  contundente: { nome: 'Contundente', icone: '🔨' },
};

// Tipos de arma. icone: reserva da grade (os menus usam a miniatura 3D). custoParaCriar: o que
// o Ferreiro precisa para forjar (null = não se forja). parteComum / parteRara: partes do chefe
// usadas nas melhorias. maos: 1 ou 2. tipoDeDano: do golpe. custoDeStamina: multiplica o do golpe
// (as de 2 mãos gastam mais; a velocidade é a mesma, decisão do dono).
// tiro (só armas de fogo, com a mira travada): dano (multiplica o da arma), tipoDeDano, gasto de
// durabilidade, recarga (segundos; recarregando, sai golpe), velocidade da bala e raio da área (0 = um alvo).
// inclinacao / abertura: como a arma fica na mão (ver criarModeloDaArma).
export const TIPOS_DE_ARMA = {
  facao: {
    nome: 'Facão', icone: '🔪', danoBase: 40, custoParaCriar: null, parteComum: null, parteRara: null,
    maos: 1, tipoDeDano: 'cortante', durabilidadeMaxima: 150, custoDeStamina: 1, tiro: null,
    inclinacao: -0.35, abertura: 0.4,
  },
  facaoDoCapelobo: {
    nome: 'Facão do Capelobo', icone: '🗡️', danoBase: 55,
    custoParaCriar: { peloDoCapelobo: 2, garraDoCapelobo: 1 },
    parteComum: 'peloDoCapelobo', parteRara: 'garraDoCapelobo',
    maos: 1, tipoDeDano: 'cortante', durabilidadeMaxima: 180, custoDeStamina: 1, tiro: null,
    inclinacao: -0.35, abertura: 0.4,
  },
  espadao: {
    nome: 'Espadão', icone: '⚔️', danoBase: 70, custoParaCriar: { sucataDeLatao: 6 }, parteComum: null, parteRara: null,
    maos: 2, tipoDeDano: 'cortante', durabilidadeMaxima: 160, custoDeStamina: 1.75, tiro: null,
    inclinacao: -0.3, abertura: 0.25,
  },
  pistola: {
    nome: 'Pistola com baioneta', icone: '🔫', danoBase: 35, custoParaCriar: { sucataDeLatao: 4 }, parteComum: null, parteRara: null,
    maos: 1, tipoDeDano: 'perfurante', durabilidadeMaxima: 120, custoDeStamina: 1,
    tiro: { dano: 1.4, tipoDeDano: 'perfurante', gasto: 8, recarga: 0.8, velocidade: 32, raioDaArea: 0 },
    inclinacao: -0.15, abertura: 0,
  },
  canhao: {
    nome: 'Canhão-tacape', icone: '💣', danoBase: 65, custoParaCriar: { sucataDeLatao: 8 }, parteComum: null, parteRara: null,
    maos: 2, tipoDeDano: 'contundente', durabilidadeMaxima: 160, custoDeStamina: 1.75,
    tiro: { dano: 1.6, tipoDeDano: 'contundente', gasto: 16, recarga: 2.0, velocidade: 20, raioDaArea: 2.2 },
    inclinacao: -0.25, abertura: 0.15,
  },
};

// ---------- Durabilidade ----------

export function obterDurabilidadeMaxima(arma) {
  return TIPOS_DE_ARMA[arma.tipo].durabilidadeMaxima;
}

// Durabilidade atual (saves antigos sem o campo contam como nova)
export function obterDurabilidade(arma) {
  return arma.durabilidade ?? obterDurabilidadeMaxima(arma);
}

export function estaQuebrada(arma) {
  return obterDurabilidade(arma) <= 0;
}

// Gasta durabilidade (golpe ou tiro). Devolve true se a arma quebrou AGORA.
export function gastarDurabilidade(arma, quantidade) {
  const antes = obterDurabilidade(arma);
  arma.durabilidade = Math.max(0, antes - quantidade);
  return antes > 0 && arma.durabilidade <= 0;
}

// Sucatas de latão para consertar tudo o que falta (0 = está nova)
export function calcularCustoDoConserto(arma) {
  const falta = obterDurabilidadeMaxima(arma) - obterDurabilidade(arma);
  return falta <= 0 ? 0 : Math.ceil(falta / DURABILIDADE_POR_SUCATA_NO_CONSERTO);
}

// Dano de um golpe agora (quebrada: metade)
export function calcularDanoAtual(arma) {
  return Math.round(calcularDanoDaArma(arma) * (estaQuebrada(arma) ? DANO_DA_ARMA_QUEBRADA : 1));
}

// Ex.: "dano 40 · 🗡️ cortante" ou "dano 35 · 📌 perfurante · tiro"
export function descreverArma(tipo) {
  const regras = TIPOS_DE_ARMA[tipo];
  return TIPOS_DE_DANO[regras.tipoDeDano].icone + ' ' + TIPOS_DE_DANO[regras.tipoDeDano].nome.toLowerCase() +
    (regras.maos === 2 ? ' · 2 mãos' : '') + (regras.tiro ? ' · atira' : '');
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

// O que custa o próximo nível (null se já está no máximo). Ex.: { sucataDeLatao: 3, peloDoCapelobo: 2 }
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
const COR_DA_BOCA_DO_CANO = 0x0c0610;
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

// Espadão: lâmina larga e comprida, guarda em cruz, cabo longo e pomo de latão
const criarLaminaDoEspadao = () => criarLamina([[-0.1, 0.05, -0.05], [-0.85, 0.045, -0.045], [-1.0, 0.035, -0.035]], [-1.16, 0]);
const criarCaboDoEspadao = () => criarPecaPorAneis([
  { y: -0.08, pontos: anelRedondo(5, 0.026, 0.026) },
  { y: 0.2, pontos: anelRedondo(5, 0.024, 0.024) },
]);
const criarGuardaEmCruz = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelChanfrado(0.035, 0.17, 0.012) },
  { y: -0.07, pontos: anelChanfrado(0.035, 0.17, 0.012) },
]);
const criarPomo = () => criarPecaPorAneis([
  { y: 0.2, pontos: anelRedondo(6, 0.04, 0.04) },
  { y: 0.26, pontos: anelRedondo(6, 0.03, 0.03) },
]);
// Pistola: a coronha de madeira fica no punho; o cano de ferro sai do punho para baixo (para a
// frente, quando o braço mira) e a baioneta continua depois da boca do cano.
const criarCoronha = () => criarPecaPorAneis([
  { y: -0.09, pontos: anelChanfrado(0.035, 0.05, 0.01) },
  { y: 0.1, pontos: anelChanfrado(0.03, 0.04, 0.01, 0, 0.03) },
]);
const criarCanoDaPistola = () => criarPecaPorAneis([
  { y: -0.09, pontos: anelRedondo(6, 0.024, 0.024) },
  { y: -0.4, pontos: anelRedondo(6, 0.02, 0.02) },
]);
const criarBocaDaPistola = () => criarPecaPorAneis([
  { y: -0.4, pontos: anelRedondo(6, 0.03, 0.03) },
  { y: -0.43, pontos: anelRedondo(6, 0.03, 0.03) },
]);
const criarCaoDaPistola = () => criarPecaPorAneis([
  { y: -0.06, pontos: anelChanfrado(0.012, 0.03, 0.004, 0, -0.06) },
  { y: 0.0, pontos: anelChanfrado(0.012, 0.02, 0.004, 0, -0.07) },
]);
const criarBaioneta = () => criarLamina([[-0.42, 0.012, -0.012], [-0.62, 0.012, -0.018]], [-0.72, -0.004]);
// Canhão-tacape: clava grossa de madeira com um cano de ferro na ponta (a boca fica embaixo)
const criarCaboDoTacape = () => criarPecaPorAneis([
  { y: 0.2, pontos: anelRedondo(6, 0.032, 0.032) },
  { y: -0.15, pontos: anelRedondo(6, 0.036, 0.036) },
  { y: -0.32, pontos: anelRedondo(6, 0.075, 0.075) },
  { y: -0.7, pontos: anelRedondo(6, 0.11, 0.1) },
  { y: -0.78, pontos: anelRedondo(6, 0.1, 0.09) },
]);
const criarCanoDoCanhao = () => criarPecaPorAneis([
  { y: -0.45, pontos: anelRedondo(8, 0.07, 0.07) },
  { y: -0.86, pontos: anelRedondo(8, 0.085, 0.085) },
  { y: -0.94, pontos: anelRedondo(8, 0.1, 0.1) },
]);
const criarBocaDoCanhao = () => criarPecaPorAneis([
  { y: -0.94, pontos: anelRedondo(8, 0.06, 0.06) },
  { y: -0.945, pontos: anelRedondo(8, 0.06, 0.06) },
]);
const criarAnelDeLatao = (y, raio) => () => criarPecaPorAneis([
  { y, pontos: anelRedondo(8, raio, raio) },
  { y: y - 0.04, pontos: anelRedondo(8, raio, raio) },
]);

// Modelo do facão (já girado), para pôr na mão. lado: 'direita' ou 'esquerda' (o fio vira para fora)
export function criarModeloDaArma(tipo, opcoes = {}, lado = 'direita') {
  const facao = new THREE.Group();
  if (tipo === 'espadao') {
    adicionarPecaComContorno(facao, 'espadao-lamina', criarLaminaDoEspadao, obterMaterial(COR_DA_LAMINA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'espadao-cabo', criarCaboDoEspadao, obterMaterial(COR_DO_CABO_DE_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'espadao-guarda', criarGuardaEmCruz, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'espadao-pomo', criarPomo, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  } else if (tipo === 'pistola') {
    adicionarPecaComContorno(facao, 'pistola-coronha', criarCoronha, obterMaterial(COR_DO_CABO_DE_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-cano', criarCanoDaPistola, obterMaterial(COR_DO_FERRO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-boca', criarBocaDaPistola, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-cao', criarCaoDaPistola, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-baioneta', criarBaioneta, obterMaterial(COR_DA_LAMINA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  } else if (tipo === 'canhao') {
    adicionarPecaComContorno(facao, 'canhao-tacape', criarCaboDoTacape, obterMaterial(COR_DO_CABO_DE_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'canhao-cano', criarCanoDoCanhao, obterMaterial(COR_DO_FERRO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'canhao-boca', criarBocaDoCanhao, obterMaterial(COR_DA_BOCA_DO_CANO, opcoes), opcoes, 0);
    adicionarPecaComContorno(facao, 'canhao-anel1', criarAnelDeLatao(-0.5, 0.082), obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'canhao-anel2', criarAnelDeLatao(-0.84, 0.095), obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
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
  // Fio (-z da montagem) para fora: a mão direita fica em -x, a esquerda em +x. Ponta para baixo e à frente.
  facao.rotation.set(regras.inclinacao, lado === 'direita' ? Math.PI / 2 : -Math.PI / 2, 0);
  // Dentro do punho fechado: abaixo do pulso, no meio da mão
  const naMao = new THREE.Group();
  naMao.position.set(0, -METADE_DO_ANTEBRACO - 0.1, 0.0);
  // Lâmina um pouco aberta para fora (em V): aparece até de costas, com os braços em guarda
  naMao.rotation.z = lado === 'direita' ? -regras.abertura : regras.abertura;
  naMao.add(facao);
  naMao.userData.ehArma = true;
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
}
