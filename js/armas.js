// Armas (GDD 9.1 e 11). Antes eram as próprias mãos; hoje são:
// - facões (1 mão, cortante); espadão (2 mãos, cortante);
// - martelo-ferradura (1 mão, contundente): mais lento e mais forte que o facão (versão 0.20.1);
// - pistola de pederneira (1 mão): sem mira, coronhada (contundente); com a mira travada, ATIRA (perfurante);
// - canhão-tacape (2 mãos): sem mira, golpe de clava gigante (contundente); com a mira travada, ATIRA
//   uma bala que acerta em área. As duas dão 1 tiro e precisam ser recarregadas (segurar o toque).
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
// Durabilidade [PROPOSTA, ajustar testando]
export const GASTO_DE_DURABILIDADE_POR_GOLPE = 1; // cada golpe, até o que erra ou vai no ar
export const DANO_DA_ARMA_QUEBRADA = 0.5; // quebrada: metade do dano
const DURABILIDADE_POR_SUCATA_NO_CONSERTO = 75; // 1 sucata de latão conserta 75 pontos (conserto barato, decisão do dono)
// Tipos de dano (GDD 9.6): cada golpe e cada tiro tem um
export const TIPOS_DE_DANO = {
  cortante: { nome: 'Cortante', icone: '🗡️' },
  perfurante: { nome: 'Perfurante', icone: '📌' },
  contundente: { nome: 'Contundente', icone: '🔨' },
};

// Tipos de arma. icone: reserva da grade (os menus usam a miniatura 3D). custoParaCriar: o que
// o Ferreiro precisa para forjar (null = não se forja). parteComum / parteRara: partes do chefe
// usadas nas melhorias. maos: 1 ou 2. tipoDeDano: do golpe.
// (as de 2 mãos gastam mais; a velocidade é a mesma, decisão do dono).
// tiro (só armas de fogo, com a mira travada): dano (multiplica o da arma), tipoDeDano, gasto de
// durabilidade, velocidade da bala, raio da área (0 = um alvo) e distância da boca do cano até o
// corpo (de onde a bala sai). 1 tiro por carga (decisão do dono).
// golpe: 'corte', 'coronhada', 'martelada' (de cima para baixo, como a coronhada) ou 'clava'
// (as duas mãos por cima da cabeça).
// lentidaoDoGolpe: o golpe demora essa vez mais (martelo: 1,45 = 45% mais lento).
// sequenciaDeGolpes (armas de corte): os golpes saem nessa ordem, um por toque (decisão do dono,
// etapa 16.11): 'diagonal' e 'horizontal' (cortantes) e 'estocada' (perfurante).
// inclinacao / abertura / giro / escala: como a arma fica na mão (ver criarModeloDaArma).
// deslocamentoNoCabo (2 mãos): quanto o modelo sobe para a mão direita ficar no alto do cabo
// e a esquerda logo abaixo (ver PONTO_DA_SEGUNDA_MAO).
export const TIPOS_DE_ARMA = {
  facao: {
    nome: 'Facão', icone: '🔪', danoBase: 40, custoParaCriar: null, parteComum: null, parteRara: null,
    maos: 1, tipoDeDano: 'cortante', durabilidadeMaxima: 150, tiro: null,
    golpe: 'corte', sequenciaDeGolpes: ['diagonal', 'estocada'], inclinacao: -0.35, abertura: 0.4,
  },
  facaoDoCapelobo: {
    nome: 'Facão do Capelobo', icone: '🗡️', danoBase: 55,
    custoParaCriar: { garraDoCapelobo: 2 }, // o Pelo do Capelobo saiu do jogo (decisão do dono)
    parteComum: 'garraDoCapelobo', parteRara: null,
    maos: 1, tipoDeDano: 'cortante', durabilidadeMaxima: 180, tiro: null,
    golpe: 'corte', sequenciaDeGolpes: ['diagonal', 'estocada'], inclinacao: -0.35, abertura: 0.4,
  },
  marteloFerradura: {
    nome: 'Martelo-ferradura', icone: '🔨', danoBase: 62,
    custoParaCriar: { ferraduraEmBrasa: 2, engrenagem: 2 }, parteComum: 'ferraduraEmBrasa', parteRara: null,
    maos: 1, tipoDeDano: 'contundente', durabilidadeMaxima: 200, tiro: null,
    golpe: 'martelada', lentidaoDoGolpe: 1.45, inclinacao: -0.35, abertura: 0.4,
  },
  espadao: {
    nome: 'Espadão', icone: '⚔️', danoBase: 70, custoParaCriar: { sucataDeLatao: 6 }, parteComum: null, parteRara: null,
    maos: 2, tipoDeDano: 'cortante', durabilidadeMaxima: 160, tiro: null,
    golpe: 'corte', sequenciaDeGolpes: ['diagonal', 'horizontal', 'estocada'], inclinacao: -0.3, abertura: 0.15, deslocamentoNoCabo: -0.16,
  },
  pistola: {
    nome: 'Pistola de pederneira', icone: '🔫', danoBase: 35, custoParaCriar: { sucataDeLatao: 4 }, parteComum: null, parteRara: null,
    maos: 1, tipoDeDano: 'contundente', durabilidadeMaxima: 120,
    tiro: { dano: 2.5, tipoDeDano: 'perfurante', gasto: 8, velocidade: 32, raioDaArea: 0, distanciaDaBoca: 1.0 },
    golpe: 'coronhada', inclinacao: 0, abertura: 0, giro: 0, escala: 1.4,
  },
  canhao: {
    nome: 'Canhão-tacape', icone: '💣', danoBase: 65, custoParaCriar: { sucataDeLatao: 8 }, parteComum: null, parteRara: null,
    maos: 2, tipoDeDano: 'contundente', durabilidadeMaxima: 160,
    tiro: { dano: 3, tipoDeDano: 'contundente', gasto: 16, velocidade: 20, raioDaArea: 2.2, distanciaDaBoca: 1.5 },
    golpe: 'clava', inclinacao: -0.25, abertura: 0.1, giro: 0, deslocamentoNoCabo: 0,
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

// Ex.: "🗡️ cortante · 2 mãos" ou "🔨 contundente · tiro 📌 perfurante"
export function descreverArma(tipo) {
  const regras = TIPOS_DE_ARMA[tipo];
  const tipoDoTiro = regras.tiro && TIPOS_DE_DANO[regras.tiro.tipoDeDano];
  return TIPOS_DE_DANO[regras.tipoDeDano].icone + ' ' + TIPOS_DE_DANO[regras.tipoDeDano].nome.toLowerCase() +
    (regras.maos === 2 ? ' · 2 mãos' : '') + (tipoDoTiro ? ' · tiro ' + tipoDoTiro.icone + ' ' + tipoDoTiro.nome.toLowerCase() : '');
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
const COR_DA_BOCA_DO_CANO = 0x0c0610;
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
// Tubo facetado que segue um caminho em 3D (para peças tortas: o cabo curvo da pistola, o cão,
// os munhões do canhão). eixo: [[x, y, z, raio], ...]; cada anel fica de frente para o caminho.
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

// Pistola de pederneira do século XVII (decisão do dono: maior, sem baioneta).
// Montada como a mão segura: o cano corre ao longo de -y (para a frente quando o braço mira)
// por cima do punho (+z = para cima na mira); o cabo curvo desce pelo punho fechado e termina
// num pomo de latão (usado na coronhada). Coronha de madeira por baixo do cano, cão e fuzil de
// ferro atrás, guarda-mato de latão embaixo.
const ALTURA_DO_CANO_DA_PISTOLA = 0.1;
const criarCaboDaPistola = () => criarTubo([
  [0, 0.0, 0.09, 0.03], [0, 0.03, 0.03, 0.027], [0, 0.055, -0.04, 0.025], [0, 0.07, -0.09, 0.027],
]);
const criarPomoDaPistola = () => criarTubo([
  [0, 0.07, -0.085, 0.025], [0, 0.075, -0.105, 0.042], [0, 0.08, -0.135, 0.038], [0, 0.082, -0.15, 0.015],
], 8);
const criarCoronhaDaPistola = () => criarPecaPorAneis([
  { y: 0.02, pontos: anelChanfrado(0.026, 0.03, 0.008, 0, 0.075) },
  { y: -0.36, pontos: anelChanfrado(0.02, 0.022, 0.006, 0, 0.082) },
  { y: -0.38, pontos: anelChanfrado(0.012, 0.012, 0.004, 0, 0.088) },
]);
const criarCanoDaPistola = () => criarPecaPorAneis([
  { y: -0.47, pontos: anelRedondo(8, 0.02, 0.02).map(([x, z]) => [x, z + ALTURA_DO_CANO_DA_PISTOLA]) },
  { y: 0.04, pontos: anelRedondo(8, 0.025, 0.025).map(([x, z]) => [x, z + ALTURA_DO_CANO_DA_PISTOLA]) },
]);
const criarBocaDaPistola = () => criarPecaPorAneis([
  { y: -0.475, pontos: anelRedondo(8, 0.028, 0.028).map(([x, z]) => [x, z + ALTURA_DO_CANO_DA_PISTOLA]) },
  { y: -0.44, pontos: anelRedondo(8, 0.026, 0.026).map(([x, z]) => [x, z + ALTURA_DO_CANO_DA_PISTOLA]) },
]);
const criarCaoDaPistola = () => criarTubo([
  [0, 0.035, 0.115, 0.01], [0, 0.045, 0.15, 0.011], [0, 0.03, 0.175, 0.013], [0, 0.012, 0.172, 0.01],
], 5);
const criarFuzilDaPistola = () => criarTubo([[0, -0.005, 0.115, 0.012], [0, -0.012, 0.15, 0.01]], 5);
const criarGuardaMato = () => criarTubo([
  [0, -0.07, 0.055, 0.007], [0, -0.055, 0.005, 0.007], [0, -0.01, -0.01, 0.007], [0, 0.02, 0.03, 0.007],
], 5, false);
const criarGatilho = () => criarTubo([[0, -0.03, 0.055, 0.006], [0, -0.025, 0.015, 0.005]], 4);

// Canhão de bronze do século XVII, sem cabo (decisão do dono): é um canhão normal, que o jogador
// segura pela parte mais fina (o pescoço, logo atrás da boca) e usa como clava: a culatra grossa
// e o cascavel (botão de trás) são a "cabeça" da clava. Montado com a boca em cima (+y, perto
// do punho) e a culatra embaixo (-y). Reforços em anel e os munhões (pinos dos lados, onde o
// canhão se apoiava na carreta). Para atirar, a animação vira o canhão (ver animacaoDoPersonagem.js).
const RAIO_DA_BOCA_DO_CANHAO = 0.068;
const ALTURA_DA_BOCA_DO_CANHAO = 0.19;
const criarCorpoDoCanhao = () => criarPecaPorAneis([
  { y: -1.17, pontos: anelRedondo(10, 0.03, 0.03) },
  { y: -1.13, pontos: anelRedondo(10, 0.075, 0.075) },
  { y: -1.09, pontos: anelRedondo(10, 0.045, 0.045) },
  { y: -1.06, pontos: anelRedondo(10, 0.12, 0.12) },
  { y: -1.02, pontos: anelRedondo(10, 0.155, 0.155) },
  { y: -0.98, pontos: anelRedondo(10, 0.145, 0.145) },
  { y: -0.6, pontos: anelRedondo(10, 0.12, 0.12) },
  { y: -0.25, pontos: anelRedondo(10, 0.09, 0.09) },
  { y: -0.05, pontos: anelRedondo(10, 0.078, 0.078) },
  { y: 0.06, pontos: anelRedondo(10, 0.075, 0.075) },
  { y: 0.11, pontos: anelRedondo(10, 0.1, 0.1) },
  { y: 0.17, pontos: anelRedondo(10, 0.112, 0.112) },
  { y: ALTURA_DA_BOCA_DO_CANHAO, pontos: anelRedondo(10, 0.1, 0.1) },
]);
const criarReforcoDoCanhao = (y, raio) => () => criarPecaPorAneis([
  { y: y - 0.04, pontos: anelRedondo(10, raio, raio) },
  { y, pontos: anelRedondo(10, raio, raio) },
]);
const REFORCOS_DO_CANHAO = [[-0.9, 0.155], [-0.6, 0.13], [-0.28, 0.1]];
const criarMunhoes = () => criarTubo([[-0.2, -0.62, 0, 0.04], [0.2, -0.62, 0, 0.04]], 6);
const criarBocaDoCanhao = () => criarPecaPorAneis([
  { y: ALTURA_DA_BOCA_DO_CANHAO + 0.001, pontos: anelRedondo(10, RAIO_DA_BOCA_DO_CANHAO, RAIO_DA_BOCA_DO_CANHAO) },
  { y: ALTURA_DA_BOCA_DO_CANHAO + 0.002, pontos: anelRedondo(10, RAIO_DA_BOCA_DO_CANHAO, RAIO_DA_BOCA_DO_CANHAO) },
]);
const COR_DO_BRONZE = 0xb8783a;
const COR_DO_BRONZE_ESCURO = 0x7e4e24;
// Onde a mão esquerda segura as armas de 2 mãos (no cabo, logo abaixo da direita)
const PONTO_DA_SEGUNDA_MAO = new THREE.Vector3(0, -0.13, 0);
// Boca do cano (de onde sai a bala e onde a vareta entra na recarga), no espaço das peças
const PONTOS_DA_BOCA = {
  pistola: new THREE.Vector3(0, -0.475, ALTURA_DO_CANO_DA_PISTOLA),
  canhao: new THREE.Vector3(0, ALTURA_DA_BOCA_DO_CANHAO, 0),
};

// Modelo do facão (já girado), para pôr na mão. lado: 'direita' ou 'esquerda' (o fio vira para fora)
export function criarModeloDaArma(tipo, opcoes = {}, lado = 'direita') {
  const facao = new THREE.Group();
  if (tipo === 'espadao') {
    adicionarPecaComContorno(facao, 'espadao-lamina', criarLaminaDoEspadao, obterMaterial(COR_DA_LAMINA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'espadao-cabo', criarCaboDoEspadao, obterMaterial(COR_DO_CABO_DE_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'espadao-guarda2', criarGuardaDoEspadao, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  } else if (tipo === 'pistola') {
    const madeira = obterMaterial(COR_DO_CABO_DE_MADEIRA, opcoes);
    const latao = obterMaterial(COR_DO_LATAO, opcoes);
    const ferro = obterMaterial(COR_DO_FERRO, opcoes);
    adicionarPecaComContorno(facao, 'pistola-cabo', criarCaboDaPistola, madeira, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-pomo', criarPomoDaPistola, latao, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-coronha', criarCoronhaDaPistola, madeira, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-cano', criarCanoDaPistola, ferro, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-boca', criarBocaDaPistola, latao, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-cao', criarCaoDaPistola, ferro, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-fuzil', criarFuzilDaPistola, ferro, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-guardaMato', criarGuardaMato, latao, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'pistola-gatilho', criarGatilho, ferro, opcoes, 0);
  } else if (tipo === 'canhao') {
    const bronze = obterMaterial(COR_DO_BRONZE, opcoes);
    const bronzeEscuro = obterMaterial(COR_DO_BRONZE_ESCURO, opcoes);
    adicionarPecaComContorno(facao, 'canhao-corpo', criarCorpoDoCanhao, bronze, opcoes, CONTORNO_DOS_DETALHES);
    for (const [y, raio] of REFORCOS_DO_CANHAO) {
      adicionarPecaComContorno(facao, 'canhao-reforco' + y, criarReforcoDoCanhao(y, raio), bronzeEscuro, opcoes, CONTORNO_DOS_DETALHES);
    }
    adicionarPecaComContorno(facao, 'canhao-munhoes', criarMunhoes, bronzeEscuro, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(facao, 'canhao-boca', criarBocaDoCanhao, obterMaterial(COR_DA_BOCA_DO_CANO, opcoes), opcoes, 0);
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
  // giro 0 (pistola, canhão): o que fica em +z na montagem fica para cima quando o braço mira.
  const giro = regras.giro ?? Math.PI / 2;
  // As peças ficam num grupo próprio (a animação mexe nele: o canhão vira para atirar)
  const pecas = facao;
  juntarPecasParadas(pecas); // as peças da arma viram poucas (menos pedidos de desenho)
  pecas.scale.setScalar(regras.escala ?? 1);
  if (regras.maos === 2) pecas.userData.pontoDaSegundaMao = PONTO_DA_SEGUNDA_MAO.clone();
  if (PONTOS_DA_BOCA[tipo]) pecas.userData.pontoDaBoca = PONTOS_DA_BOCA[tipo];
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
