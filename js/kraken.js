// Kraken gigante, o chefe final, no convés do navio (versão 1.2.8, pedido do dono; ROGUELITE.md 4.3). Aqui fica a LUTA.
// A cabeça (chefesIlustrados/krakenAbissal.js) fica no mar, atrás do navio, longe do tapa: quem a fere é o BICHO
// ARREMESSADO. De perto, o jogador bate nos TENTÁCULOS que ficam presos no convés (tentaculosDoKraken.js). É uma vida só.
// 3 fases iguais, e em cada uma a cabeça sai mais do mar. Os 7 golpes estão em golpesDoKraken.js.
// Quando ele chega, arranca as tábuas de fora: só a arena fica (navio.js). Derrotado, afunda, e o convés volta inteiro.
import * as THREE from 'three';
import {
  criarKrakenAbissal, posarKraken, POSE_ZERADA_DO_KRAKEN, SUBIDA_POR_FASE, ALTURA_DOS_OLHOS,
} from './chefesIlustrados/krakenAbissal.js';
import { mudarDeEstadoDoChefe, obedecerOrdens, medirAteOJogador, terminarDerrotaDoChefe } from './chefes.js';
import { criarTentaculos, atualizarTentaculo, guardarTentaculo, soltarTentaculoDaPlaca, mandarParaCasa, mandarParaOFundo } from './tentaculosDoKraken.js';
import { criarEfeitosDoKraken } from './efeitosDoKraken.js';
import {
  ligarGolpesDoKraken, alcancaComPeteleco,
  GOLPE_FAIXAS, GOLPE_PETELECO, GOLPE_ENTULHO, GOLPE_OLHAR, GOLPE_ABRACO, GOLPE_VAGALHAO, GOLPE_QUEBRAR,
} from './golpesDoKraken.js';
import { ARENA, ehDaArena } from './navio.js';
import { TAMANHO_DO_BLOCO, acharBloco } from './gradeDeBlocos.js';

// ===== Valores para ajustar testando =====
const VIDA = 880; // as 3 fases juntas
const FASES = 3;
const DISTANCIA_DO_MEIO = 13; // metros ao norte do meio do navio (o rosto)
const ESPERA_ENTRE_ATAQUES = 0.7; // segundos, depois dos 2 parado
const VIRADA_MAXIMA = 0.3; // radianos: a cabeça acompanha o jogador até aqui
const DURACAO_DO_URRO = 2.2; // entre as fases, enquanto sobe
const RAPIDEZ_DA_SUBIDA = 2.4;
const CHANCE_DO_PETELECO = 0.6; // com o jogador perto
const PRIMEIRO_TENTACULO = 0.15; // segundos entre um e outro, quando nascem
const DURACAO_DA_DERROTA = 2.8;
const TABUAS_CAEM = 0.9; // segundos da apresentação
const PASSO_PARA_A_ARENA = 7; // m/s: quem está nas tábuas que vão cair é puxado para dentro
const FOLGA_NA_BEIRA = 0.6;
// ========================================

// ---------- Extras: os tentáculos e o que os golpes desenham ----------

function criarExtras(cena, opcoes) {
  const desenho = criarEfeitosDoKraken(cena, opcoes);
  return { desenho, tentaculos: criarTentaculos(cena, desenho.grupo, opcoes), vezDosTentaculos: false, golpeNovo: null };
}
function esconderExtras({ extras, contexto }) {
  extras.desenho.limpar();
  extras.desenho.tirarDaPlaca();
  for (const tentaculo of extras.tentaculos) {
    guardarTentaculo(tentaculo);
    soltarTentaculoDaPlaca(tentaculo);
  }
  contexto.conves?.pararAviso();
}
function atualizarExtras(chefe, segundos) {
  const { partes, fase, extras: { desenho, tentaculos }, contexto: { centroDaIlha } } = chefe;
  desenho.limpar(); // o estado desenha de novo logo depois
  desenho.grupo.position.set(centroDaIlha.x, 0, centroDaIlha.z);
  const passo = 1 - Math.exp(-RAPIDEZ_DA_SUBIDA * segundos);
  partes.subida += (SUBIDA_POR_FASE[fase - 1] - partes.subida) * passo;
  partes.racha += ((fase >= FASES ? 1 : 0) - partes.racha) * passo;
  for (const tentaculo of tentaculos) atualizarTentaculo(tentaculo, chefe, desenho, segundos);
}

// A cabeça vira devagar para o jogador, sem dar as costas para o navio
function olharParaOJogador(chefe, segundos) {
  const alvo = THREE.MathUtils.clamp(medirAteOJogador(chefe).angulo, -VIRADA_MAXIMA, VIRADA_MAXIMA);
  chefe.angulo += (alvo - chefe.angulo) * (1 - Math.exp(-3 * segundos));
}

// ---------- Estados ----------

const estaNaArena = (x, z) => ehDaArena(acharBloco(x), acharBloco(z));

// Apresentação: a cabeça rompe a água, as tábuas de fora caem e ele provoca
const ESTADO_APRESENTANDO_O_KRAKEN = {
  nome: 'apresentando',
  tempoReal: true,
  entrar({ pose, partes, extras }) {
    pose.fundo = 1;
    partes.subida = SUBIDA_POR_FASE[0];
    partes.racha = 0;
    extras.golpeNovo = null;
    extras.vezDosTentaculos = true;
  },
  atualizar(chefe, segundos) {
    const { tempoNoEstado, poseAlvo, dados, contexto } = chefe;
    poseAlvo.fundo = tempoNoEstado < 0.35 ? 1 : 0;
    poseAlvo.provocacao = tempoNoEstado > 1 ? 1 : 0;
    poseAlvo.riso = tempoNoEstado > 1.4 ? 1 : 0;
    trazerParaAArena(contexto, segundos);
    if (dados.arrancou || tempoNoEstado < TABUAS_CAEM) return;
    dados.arrancou = true;
    arrancarTabuas(contexto);
  },
};
function arrancarTabuas({ conves, efeitos, quebrarObjetos, centroDaIlha: { x: centroX, z: centroZ } }) {
  conves.prepararArena();
  quebrarObjetos((x, z) => !estaNaArena(x - centroX, z - centroZ));
  efeitos.terremoto();
  efeitos.tremer(0.4);
  for (const [x, z] of [[-9, 0], [9, 0], [-6, 8], [6, 8], [0, 8]]) efeitos.espirro(centroX + x, centroZ + z, 1.8);
}
function trazerParaAArena({ posicaoDoJogador, centroDaIlha: { x: centroX, z: centroZ } }, segundos) {
  const meioBloco = TAMANHO_DO_BLOCO / 2 - FOLGA_NA_BEIRA;
  const beiraX = ARENA.colunas * TAMANHO_DO_BLOCO + meioBloco;
  const x = THREE.MathUtils.clamp(posicaoDoJogador.x - centroX, -beiraX, beiraX) + centroX;
  const z = THREE.MathUtils.clamp(posicaoDoJogador.z - centroZ, ARENA.primeiraLinha * TAMANHO_DO_BLOCO - meioBloco, ARENA.ultimaLinha * TAMANHO_DO_BLOCO + meioBloco) + centroZ;
  const longe = Math.hypot(x - posicaoDoJogador.x, z - posicaoDoJogador.z);
  if (longe === 0) return;
  const fracao = Math.min(1, (PASSO_PARA_A_ARENA * segundos) / longe);
  posicaoDoJogador.x += (x - posicaoDoJogador.x) * fracao;
  posicaoDoJogador.z += (z - posicaoDoJogador.z) * fracao;
}

// Parado: olha o jogador e escolhe um golpe. Um dos golpes em que os tentáculos ficam presos, um dos outros
const ESTADO_RONDANDO = {
  nome: 'rondando',
  tempoReal: true,
  entrar({ extras: { tentaculos }, contexto: { conves } }) {
    tentaculos.forEach((tentaculo, i) => mandarParaCasa(tentaculo, tentaculo.estaNoMar ? i * PRIMEIRO_TENTACULO : 0));
    conves.pararAviso();
    if (!conves.estaInteiro()) conves.consertar(ehDaArena); // o golpe foi cortado pela sala de testes
  },
  atualizar(chefe, segundos) {
    olharParaOJogador(chefe, segundos);
    if (chefe.tempoNoEstado < ESPERA_ENTRE_ATAQUES || obedecerOrdens(chefe)) return;
    chefe.ultimoAtaque = escolherAtaque(chefe);
    chefe.extras.vezDosTentaculos = !DOS_TENTACULOS.includes(chefe.ultimoAtaque);
    mudarDeEstadoDoChefe(chefe, chefe.ultimoAtaque);
  },
};
const DOS_TENTACULOS = [GOLPE_FAIXAS, GOLPE_ABRACO]; // terminam presos no convés
const GOLPES_DA_FASE = {
  1: [GOLPE_FAIXAS, GOLPE_ENTULHO],
  2: [GOLPE_FAIXAS, GOLPE_ABRACO, GOLPE_ENTULHO, GOLPE_OLHAR],
  3: [GOLPE_FAIXAS, GOLPE_ABRACO, GOLPE_OLHAR, GOLPE_VAGALHAO, GOLPE_QUEBRAR, GOLPE_ENTULHO],
};
const GOLPE_NOVO_DA_FASE = { 2: GOLPE_OLHAR, 3: GOLPE_QUEBRAR }; // abre a fase
function escolherAtaque(chefe) {
  const { extras, fase, ultimoAtaque } = chefe;
  if (extras.golpeNovo) {
    const golpe = extras.golpeNovo;
    extras.golpeNovo = null;
    return golpe;
  }
  if (ultimoAtaque !== GOLPE_PETELECO && alcancaComPeteleco(chefe) && Math.random() < CHANCE_DO_PETELECO) return GOLPE_PETELECO;
  const opcoes = GOLPES_DA_FASE[fase].filter((golpe) => golpe !== ultimoAtaque && DOS_TENTACULOS.includes(golpe) === extras.vezDosTentaculos);
  return opcoes[Math.floor(Math.random() * opcoes.length)] ?? GOLPE_FAIXAS;
}
ligarGolpesDoKraken(ESTADO_RONDANDO);

// Entre as fases ("furia" é o nome desse estado em chefes.js): urra e sobe mais do mar
const ESTADO_ENFURECENDO = {
  nome: 'furia',
  tempoReal: true,
  entrar(chefe) {
    const { extras, contexto: { efeitos, conves } } = chefe;
    extras.golpeNovo = GOLPE_NOVO_DA_FASE[chefe.fase];
    extras.tentaculos.forEach((tentaculo) => mandarParaCasa(tentaculo));
    if (!conves.estaInteiro()) conves.consertar(ehDaArena);
    efeitos.espirro(chefe.x - 3, chefe.z + 1, 2.4);
    efeitos.espirro(chefe.x + 3, chefe.z + 1, 2.4);
    efeitos.tremer(0.4);
  },
  atualizar(chefe) {
    chefe.poseAlvo.furia = 1;
    if (chefe.tempoNoEstado >= DURACAO_DO_URRO) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// Derrotado: se debate e afunda, com os tentáculos, e o convés volta inteiro
const ESTADO_AFUNDANDO = {
  nome: 'afundando',
  ehDerrota: true,
  tempoReal: true,
  entrar(chefe) {
    const { projeteis, conves } = chefe.contexto;
    projeteis.limpar(true); // ganhou: nada mais o acerta enquanto ele afunda
    chefe.extras.tentaculos.forEach((tentaculo, i) => mandarParaOFundo(tentaculo, i * 0.2));
    conves.consertar();
  },
  atualizar(chefe) {
    const fracao = chefe.tempoNoEstado / DURACAO_DA_DERROTA;
    chefe.poseAlvo.tonta = 1;
    chefe.poseAlvo.fundo = fracao < 0.3 ? 0 : (fracao - 0.3) / 0.7;
    const espirros = Math.floor(chefe.tempoNoEstado / 0.3);
    if (espirros !== chefe.dados.espirros) {
      chefe.dados.espirros = espirros;
      chefe.contexto.efeitos.espirro(chefe.x + (Math.random() - 0.5) * 8, chefe.z + 1 + Math.random() * 1.5, 2);
      chefe.contexto.efeitos.tremer(0.12);
    }
    if (fracao >= 1) terminarDerrotaDoChefe(chefe);
  },
};

// ---------- Ficha ----------

export const FICHA_DO_KRAKEN = {
  nome: 'KRAKEN',
  ehMasculino: true,
  criarModelo(opcoes) {
    const chefe = criarKrakenAbissal(opcoes);
    chefe.partes.racha = 0;
    return chefe;
  },
  posar(partes, pose, tempo) {
    pose.racha = partes.racha;
    posarKraken(partes, pose, tempo);
  },
  criarExtras,
  atualizarExtras,
  esconderExtras,
  estourarExtras: (chefe, estouro) => chefe.estado.estourar?.(chefe, estouro),
  raio: 3,
  aceleracaoPorFase: 1, // os golpes são desenhados no tempo: não aceleram
  velocidade: 1,
  vidaMaxima: VIDA,
  poseZerada: POSE_ZERADA_DO_KRAKEN,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  estadoDaApresentacao: ESTADO_APRESENTANDO_O_KRAKEN,
  estadoDaFuria: ESTADO_ENFURECENDO,
  estadoDaDerrota: ESTADO_AFUNDANDO,
  // Os botões da sala de testes, na ordem das fases
  golpes: [
    { nome: 'Faixas', estado: GOLPE_FAIXAS }, { nome: 'Peteleco', estado: GOLPE_PETELECO }, { nome: 'Entulho', estado: GOLPE_ENTULHO },
    { nome: 'Olhar', estado: GOLPE_OLHAR }, { nome: 'Abraço', estado: GOLPE_ABRACO },
    { nome: 'Vagalhão', estado: GOLPE_VAGALHAO }, { nome: 'Quebrar o navio', estado: GOLPE_QUEBRAR },
  ],
  // No meio da testa: onde o bicho jogado bate e onde sai o número
  medirAlturaDoGolpe: medirAlturaDoRosto,
  alturaDoAcerto: medirAlturaDoRosto,
  cara: { junta: (partes) => partes.cabeca, olhos: (partes) => partes.olhosVivos, raioDoOlho: 0.64, giro: 0.35, galo: { lugar: [-1.1, 7.6, 1.6], raio: 0.7 } }, // não tem boca: não baba
  distanciaDoMeio: DISTANCIA_DO_MEIO,
  alcanceAMais: 12, // metros: o bicho jogado chega nele do fundo do navio
  alturaNaCena: 3,
  tamanhoNaCena: 5,
  enquadrarNoNavio: true, // a câmera mostra a cabeça e o convés (camera.js)
};
function medirAlturaDoRosto(chefe) {
  return Math.max(1, chefe.partes.subida + ALTURA_DOS_OLHOS);
}

// Visualizador (index.html?visualizar=kraken)
const poseDoVisualizador = { ...POSE_ZERADA_DO_KRAKEN };
export function posarKrakenNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DO_KRAKEN);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  posarKraken(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DO_KRAKEN_NO_VISUALIZADOR = [
  { nome: 'Parado', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1, riso: 1 } },
  { nome: 'Aviso de golpe', valores: { recuo: 1 } },
  { nome: 'Olhar', valores: { olhar: 1 } },
  { nome: 'Vagalhão', valores: { debrucada: 1 } },
  { nome: 'Fúria', valores: { furia: 1 } },
  { nome: '2ª fase', valores: { transformacao: 1 } },
  { nome: '3ª fase', valores: { transformacao: 1, racha: 1 } },
  { nome: 'Derrotado', valores: { tonta: 1 } },
];
