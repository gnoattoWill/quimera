// Armas (GDD 9.1 e 11): facões, um em cada mão (decisão do dono). Antes eram as próprias mãos.
// - Cada facão é UM só (vai numa mão de cada vez), com raridade e nível de melhoria.
// - O jogador sempre tem os dois facões iniciais (um para cada mão).
// - Facão novo: o Ferreiro forja com partes de chefe (Facão do Capelobo: 2 pelos + 1 garra).
// - Melhoria: cada nível soma 10% do dano base. Custo do nível N: N sucatas de latão e,
//   nos facões de chefe, (N ÷ 2, para cima) partes comuns do chefe e, a partir do nível 4, 1 parte rara.
//   Os facões iniciais pedem só sucata.
// - Raridade: comum (até nível 7), incomum (até 5, começa +20%), rara (até 3, começa +40%).
//   Por enquanto só há missões ★, então todo facão criado é comum (GDD 11.1).
// - Modelo: o facão fica preso na mão de pele, com a lâmina saindo do punho para baixo e um pouco para a frente.
import * as THREE from 'three';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DOS_DETALHES, METADE_DO_ANTEBRACO } from './personagem.js';

export const RARIDADES = {
  comum: { nome: 'Comum', nivelMaximo: 7, bonus: 0 },
  incomum: { nome: 'Incomum', nivelMaximo: 5, bonus: 0.2 },
  rara: { nome: 'Rara', nivelMaximo: 3, bonus: 0.4 },
};
const AUMENTO_POR_NIVEL = 0.1; // 10% do dano base por nível de melhoria
const NIVEL_QUE_PEDE_PARTE_RARA = 4;

// Tipos de arma. icone: o desenho na grade dos menus. custoParaCriar: o que o Ferreiro precisa
// para forjar (null = não se forja). parteComum / parteRara: partes do chefe usadas nas melhorias.
export const TIPOS_DE_ARMA = {
  facao: {
    nome: 'Facão', icone: '🔪', danoBase: 40, custoParaCriar: null, parteComum: null, parteRara: null,
  },
  facaoDoCapelobo: {
    nome: 'Facão do Capelobo', icone: '🗡️', danoBase: 55,
    custoParaCriar: { peloDoCapelobo: 2, garraDoCapelobo: 1 },
    parteComum: 'peloDoCapelobo', parteRara: 'garraDoCapelobo',
  },
};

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

// GDD 7: Facões novos e Melhorias só mostram opções para as quais há pelo menos um dos materiais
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
const ESPESSURA_DA_LAMINA = 0.012;
const INCLINACAO_DA_LAMINA = -0.35; // radianos: a ponta vai um pouco para a frente
const ABERTURA_DA_LAMINA = 0.4; // radianos: a ponta vai um pouco para fora do corpo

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

// Modelo do facão (já girado), para pôr na mão. lado: 'direita' ou 'esquerda' (o fio vira para fora)
export function criarModeloDaArma(tipo, opcoes = {}, lado = 'direita') {
  const facao = new THREE.Group();
  if (tipo === 'facaoDoCapelobo') {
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
  adicionarPecaComContorno(facao, 'facao-guarda', criarGuarda, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  // Fio (-z da montagem) para fora: a mão direita fica em -x, a esquerda em +x. Ponta para baixo e à frente.
  facao.rotation.set(INCLINACAO_DA_LAMINA, lado === 'direita' ? Math.PI / 2 : -Math.PI / 2, 0);
  // Dentro do punho fechado: abaixo do pulso, no meio da mão
  const naMao = new THREE.Group();
  naMao.position.set(0, -METADE_DO_ANTEBRACO - 0.1, 0.0);
  // Lâmina um pouco aberta para fora (em V): aparece até de costas, com os braços em guarda
  naMao.rotation.z = lado === 'direita' ? -ABERTURA_DA_LAMINA : ABERTURA_DA_LAMINA;
  naMao.add(facao);
  naMao.userData.ehArma = true;
  return naMao;
}

// Põe os facões equipados nas mãos de um personagem já montado (tira os que estavam).
// armasEquipadas: { direita, esquerda } do save.
export function equiparArmasNoModelo(partes, armasEquipadas, opcoes = {}) {
  if (!partes || !armasEquipadas) return;
  for (const lado of ['direita', 'esquerda']) {
    const encaixe = lado === 'esquerda' ? partes.encaixeDaMaoEsquerda : partes.encaixeDaMaoDireita;
    for (const filho of [...encaixe.children]) {
      if (filho.userData.ehArma) encaixe.remove(filho);
    }
    const arma = armasEquipadas[lado];
    if (arma) encaixe.add(criarModeloDaArma(arma.tipo, opcoes, lado));
  }
}
