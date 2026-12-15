// Seriema gigante (versão 0.20.6, Cerrado ★2): chefe mais fácil, feito do modelo da seriema
// 2,5 vezes maior. Usa a IA dos chefes (chefes.js: escolha do golpe pela posição, fúria,
// cansaço e manca com pouca vida), sem partes que quebram. Avisos mais longos que os do
// Capelobo e da Mula.
//
// Ataques:
// - bicada forte: puxa o pescoço para trás e bica com força na frente;
// - chute duplo: as duas patas para trás, em quem está nas costas ou dos lados;
// - corrida em zigue-zague: corre na direção do jogador trocando de lado; no fim fica cansada;
// - salto com pisão: pula até onde o jogador estava e cai pisando; o chão solta uma onda de
//   choque que se espalha (pule ou fique longe).
//
// TODOS os números de ajuste ficam aqui no topo.
import { criarModeloDaSeriema, posarSeriema, COR_DO_OLHO } from './seriema.js';
import {
  criarChefe, mudarDeEstado, ferirComOAtaque, estadoRecuperando, medirDistanciaAteOJogador,
  moverChefe, virarPara,
} from './chefes.js';
import {
  criarModeloGigante, posarExtrasDoGigante, sortearItensDoGigante, criarOndaDeChoque, comecarOndaDeChoque,
  atualizarOndaDeChoque, esconderOndaDeChoque, medirPosicaoNoGolpe,
} from './chefesGigantes.js';

const REGRAS_DA_SERIEMA_GIGANTE = {
  nome: 'Seriema gigante',
  ehFeminino: true, // "SERIEMA GIGANTE DERROTADA!"
  vidaMaxima: 1800, // versão 0.20.15: o dobro (antes 900)
  raio: 0.9,
  alturaDoNumero: 3.6,
  velocidadeAndando: 1.6,
  velocidadeCorrendo: 3.4, // mais lenta que o jogador (5,5)
  velocidadeDeVirar: 3.5,
  raioDaPatrulha: 3,
  distanciaDeVisao: 10,
  distanciaMinimaDoJogador: 1.6,
  proporcaoDoDanoProtegido: 0.8, // penas: fora da janela leva 80% do dano (mais fácil)
  pausaEntreAtaques: 0.9,
  vidaPerdidaComTodosOsMachucados: 0.85,
};

const ESCOLHAS_DE_LONGE = { corridaZigueZague: 4, saltoComPisao: 3, aproximar: 3 };
const ESCOLHAS_DA_SERIEMA_GIGANTE = {
  'frente-perto': { bicadaForte: 5, saltoComPisao: 1 },
  'frente-medio': { bicadaForte: 3, saltoComPisao: 3, corridaZigueZague: 2 },
  'frente-longe': ESCOLHAS_DE_LONGE,
  'lado-perto': { chuteDuplo: 4, virar: 3 },
  'lado-medio': { virar: 3, saltoComPisao: 2, aproximar: 1 },
  'lado-longe': ESCOLHAS_DE_LONGE,
  'atras-perto': { chuteDuplo: 6, virar: 1 },
  'atras-medio': { virar: 3, saltoComPisao: 2 },
  'atras-longe': ESCOLHAS_DE_LONGE,
};

const ATAQUES_DA_SERIEMA_GIGANTE = {
  bicadaForte: { tempoDeAviso: 0.9, recarga: 2.5, dano: 16, giraNoAviso: true, distanciaIdeal: 2.2 },
  chuteDuplo: { tempoDeAviso: 0.75, recarga: 4, dano: 18, giraNoAviso: false },
  corridaZigueZague: { tempoDeAviso: 1.0, recarga: 7, dano: 18, giraNoAviso: true },
  saltoComPisao: { tempoDeAviso: 1.1, recarga: 6, dano: 20, giraNoAviso: true },
};

// Bicada forte
const MOMENTO_DA_BICADA = 0.12;
const ALCANCE_DA_BICADA = 3.0;
const LARGURA_DA_BICADA = 1.3;
const TEMPO_RECUPERANDO_DA_BICADA = 0.8;
// Chute duplo (para trás e para os lados)
const MOMENTO_DO_CHUTE = 0.12;
const ALCANCE_DO_CHUTE = 3.0;
const TEMPO_RECUPERANDO_DO_CHUTE = 0.8;
// Corrida em zigue-zague
const VELOCIDADE_DO_ZIGUE_ZAGUE = 7;
const DURACAO_DO_ZIGUE_ZAGUE = 2.2;
const TEMPO_DE_CADA_ZAGUE = 0.45;
const ANGULO_DO_ZAGUE = 0.6; // radianos para cada lado da direção do jogador
const GIRO_DO_ZAGUE = 8; // quão rápido troca de lado
const ALCANCE_DA_CORRIDA = 0.8; // além do raio dela
const TEMPO_CANSADA_DEPOIS_DA_CORRIDA = 1.4;
// Salto com pisão
const DURACAO_DO_SALTO = 0.75;
const ALTURA_DO_SALTO = 2.4;
const DISTANCIA_MAXIMA_DO_SALTO = 6;
const RAIO_DO_PISAO = 2.2;
const ONDA_DO_PISAO = { raioInicial: RAIO_DO_PISAO, raioFinal: 7, duracao: 0.65, dano: 12 };
const TEMPO_RECUPERANDO_DO_SALTO = 1.1;

export function criarSeriemaGigante(cena, x, z, opcoes) {
  const chefe = criarChefe(cena, x, z, opcoes, FICHA_DA_SERIEMA_GIGANTE);
  chefe.ondaDeChoque = criarOndaDeChoque(cena);
  return chefe;
}

function criarModeloDaSeriemaGigante(opcoes) {
  return criarModeloGigante(criarModeloDaSeriema, COR_DO_OLHO, listarLocaisDosMachucados, opcoes);
}

// Onde os machucados aparecem, na ordem (medidas da seriema pequena: o grupo gigante aumenta)
function listarLocaisDosMachucados(partes) {
  return [
    { junta: partes.corpo, centro: [0, 0, 0.05], direcao: [1, 0.3, 0], tamanho: 0.14, tipo: 'arranhao', giro: 0.3 },
    { junta: partes.corpo, centro: [0, 0, -0.1], direcao: [-1, 0.3, 0], tamanho: 0.14, tipo: 'corte', giro: 0.9 },
    { junta: partes.pescoco, centro: [0, 0.15, 0.03], direcao: [1, 0, 0.4], tamanho: 0.08, tipo: 'corte', giro: 0.2 },
    { junta: partes.corpo, centro: [0, 0.05, 0.1], direcao: [0, 1, 0.2], tamanho: 0.14, tipo: 'arranhao', giro: 1.1 },
    { junta: partes.pernaDireita, centro: [0, -0.1, 0], direcao: [-1, 0, 0.3], tamanho: 0.07, tipo: 'arranhao', giro: -0.4 },
    { junta: partes.corpo, centro: [0, -0.05, -0.15], direcao: [0.3, 0.4, -1], tamanho: 0.12, tipo: 'corte', giro: -0.7 },
  ];
}

// Pose da chefe: a pose da seriema (com o rugido e o cansaço por cima) e os extras do gigante
function posarSeriemaGigante(partes, pose, chefe) {
  const aviso = Math.max(pose.aviso || 0, 0.8 * (pose.ruge || 0), 0.3 * (pose.cansaco || 0));
  posarSeriema(partes, {
    fasePasso: pose.fasePasso, corrida: pose.corrida, aviso, bicada: pose.bicada,
    preparoDoChute: pose.preparoDoChute, chute: pose.chute, coice: pose.coice,
  });
  // Ofego: o corpo sobe e desce com a respiração
  partes.corpo.position.y += Math.sin(pose.faseDoOfego || 0) * 0.015 * (pose.cansaco || 0);
  posarExtrasDoGigante(partes, pose, chefe);
}

function posarAvisoDaSeriemaGigante(chefe, subida, tremidaDoAviso) {
  const pose = chefe.pose;
  if (chefe.ataqueAtual === 'bicadaForte') {
    pose.aviso = subida;
    pose.tremida = tremidaDoAviso;
  } else if (chefe.ataqueAtual === 'chuteDuplo') {
    // Abaixa a frente e encolhe as patas antes de chutar para trás
    pose.preparoDoChute = subida;
    pose.coice = -0.2 * subida;
    pose.tremida = tremidaDoAviso;
  } else if (chefe.ataqueAtual === 'corridaZigueZague') {
    // Raspa as patas no lugar, topete em pé
    pose.aviso = 0.6 * subida;
    pose.fasePasso = chefe.tempoNoEstado * 12;
    pose.corrida = 0.3;
  } else if (chefe.ataqueAtual === 'saltoComPisao') {
    pose.preparoDoChute = subida; // agacha para pular
    pose.aviso = 0.5 * subida;
    pose.tremida = tremidaDoAviso;
  }
}

function posarRecuperandoDaSeriemaGigante(chefe, proporcao) {
  const pose = chefe.pose;
  if (chefe.ataqueAtual === 'bicadaForte') pose.bicada = 0.6 * (1 - proporcao);
  if (chefe.ataqueAtual === 'chuteDuplo') pose.coice = 1 - proporcao;
  if (chefe.ataqueAtual === 'saltoComPisao') pose.preparoDoChute = 0.8 * (1 - proporcao); // agachada da queda
  if (chefe.ataqueAtual === 'corridaZigueZague') pose.aviso = 0.4 * (1 - proporcao); // cabeça baixa, cansada
}

function terminarGolpe(chefe, tempoDeRecuperar) {
  chefe.tempoDeRecuperar = tempoDeRecuperar;
  mudarDeEstado(chefe, estadoRecuperando);
}

const ATAQUES_EM_ACAO = {
  // O pescoço é lançado para a frente: acerta quem está na frente, até o alcance
  bicadaForte(chefe, contexto) {
    const tempo = chefe.tempoNoEstado;
    const ida = Math.min(tempo / MOMENTO_DA_BICADA, 1);
    chefe.pose.bicada = ida;
    if (!chefe.jaAcertou && ida >= 1) {
      chefe.jaAcertou = true;
      contexto.tremerCamera(0.15);
      const posicao = medirPosicaoNoGolpe(chefe, contexto);
      if (posicao.naFrente > -0.3 && posicao.naFrente < ALCANCE_DA_BICADA && posicao.deLado < LARGURA_DA_BICADA) {
        ferirComOAtaque(chefe, contexto, 'bicadaForte', 0.15);
      }
    }
    if (tempo >= MOMENTO_DA_BICADA + 0.3) terminarGolpe(chefe, TEMPO_RECUPERANDO_DA_BICADA);
  },

  // As duas patas chutam para trás: acerta quem está atrás ou dos lados (não na frente)
  chuteDuplo(chefe, contexto) {
    const tempo = chefe.tempoNoEstado;
    const ida = Math.min(tempo / MOMENTO_DO_CHUTE, 1);
    chefe.pose.preparoDoChute = 1 - ida;
    chefe.pose.coice = ida;
    if (!chefe.jaAcertou && ida >= 1) {
      chefe.jaAcertou = true;
      contexto.tremerCamera(0.2);
      const posicao = medirPosicaoNoGolpe(chefe, contexto);
      if (posicao.naFrente < 0.5 && posicao.distancia < ALCANCE_DO_CHUTE) {
        ferirComOAtaque(chefe, contexto, 'chuteDuplo', 0.15);
      }
    }
    if (tempo >= MOMENTO_DO_CHUTE + 0.3) terminarGolpe(chefe, TEMPO_RECUPERANDO_DO_CHUTE);
  },

  // Corre rápido para o jogador, trocando de lado a cada meio segundo. Acerta uma vez.
  corridaZigueZague(chefe, contexto, segundos) {
    const tempo = chefe.tempoNoEstado;
    const zague = Math.floor(tempo / TEMPO_DE_CADA_ZAGUE);
    const lado = zague % 2 === 0 ? 1 : -1;
    const anguloParaOJogador = Math.atan2(contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z);
    const anguloDesejado = anguloParaOJogador + lado * ANGULO_DO_ZAGUE;
    virarPara(chefe, Math.sin(anguloDesejado), Math.cos(anguloDesejado), segundos * GIRO_DO_ZAGUE / chefe.regras.velocidadeDeVirar);
    const passo = VELOCIDADE_DO_ZIGUE_ZAGUE * segundos;
    contexto.derrubarArvores?.(chefe.x + Math.sin(chefe.angulo) * 1.0, chefe.z + Math.cos(chefe.angulo) * 1.0, 0.8, chefe.x, chefe.z);
    moverChefe(chefe, Math.sin(chefe.angulo) * passo, Math.cos(chefe.angulo) * passo, contexto);
    chefe.direcaoX = Math.sin(chefe.angulo);
    chefe.direcaoZ = Math.cos(chefe.angulo);
    chefe.pose.corrida = 1;
    chefe.pose.fasePasso += passo * 1.6;
    if (!chefe.jaAcertou && medirDistanciaAteOJogador(chefe, contexto) < chefe.raio + ALCANCE_DA_CORRIDA) {
      chefe.jaAcertou = true;
      ferirComOAtaque(chefe, contexto, 'corridaZigueZague', 0.2);
    }
    if (tempo >= DURACAO_DO_ZIGUE_ZAGUE) terminarGolpe(chefe, TEMPO_CANSADA_DEPOIS_DA_CORRIDA);
  },

  // Pula num arco até onde o jogador estava no fim do aviso e cai pisando forte
  saltoComPisao(chefe, contexto, segundos) {
    const tempo = chefe.tempoNoEstado;
    if (tempo <= segundos) {
      // Começo do pulo: guarda de onde sai e onde cai (até a distância máxima)
      const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
      const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
      const distancia = Math.hypot(distanciaX, distanciaZ) || 0.0001;
      const alcance = Math.min(distancia, DISTANCIA_MAXIMA_DO_SALTO);
      chefe.saida = { x: chefe.x, z: chefe.z };
      chefe.queda = { x: chefe.x + distanciaX / distancia * alcance, z: chefe.z + distanciaZ / distancia * alcance };
    }
    const proporcao = Math.min(tempo / DURACAO_DO_SALTO, 1);
    if (!chefe.jaAcertou) {
      const alvoX = chefe.saida.x + (chefe.queda.x - chefe.saida.x) * proporcao;
      const alvoZ = chefe.saida.z + (chefe.queda.z - chefe.saida.z) * proporcao;
      moverChefe(chefe, alvoX - chefe.x, alvoZ - chefe.z, contexto);
      chefe.pose.alturaDoPulo = ALTURA_DO_SALTO * 4 * proporcao * (1 - proporcao);
      chefe.pose.chute = 0.5 * Math.sin(Math.PI * proporcao); // patas encolhidas no ar
    }
    if (!chefe.jaAcertou && proporcao >= 1) {
      chefe.jaAcertou = true; // (reaproveitado: "já caiu")
      contexto.tremerCamera(0.35);
      contexto.derrubarArvores?.(chefe.x, chefe.z, RAIO_DO_PISAO, chefe.x, chefe.z);
      comecarOndaDeChoque(chefe.ondaDeChoque, chefe.x, chefe.z, ONDA_DO_PISAO);
      if (medirDistanciaAteOJogador(chefe, contexto) < RAIO_DO_PISAO) {
        ferirComOAtaque(chefe, contexto, 'saltoComPisao', 0.15);
        chefe.ondaDeChoque.jaAcertou = true; // quem levou o pisão não leva a onda junto
      }
    }
    if (chefe.jaAcertou) chefe.pose.preparoDoChute = 0.8; // agachada da queda
    if (tempo >= DURACAO_DO_SALTO + 0.2) terminarGolpe(chefe, TEMPO_RECUPERANDO_DO_SALTO);
  },
};

const FICHA_DA_SERIEMA_GIGANTE = {
  regras: REGRAS_DA_SERIEMA_GIGANTE,
  ataques: ATAQUES_DA_SERIEMA_GIGANTE,
  escolhas: ESCOLHAS_DA_SERIEMA_GIGANTE,
  ataquesEmAcao: ATAQUES_EM_ACAO,
  regrasDasPartes: {}, // sem partes que quebram
  criarModelo: criarModeloDaSeriemaGigante,
  posar: posarSeriemaGigante,
  posarAgarrao: posarAgarraoDaSeriemaGigante,
  acharPontoDoAgarrao: acharPontoDoAgarraoDaSeriemaGigante,
  passosPorMetro: 1.4,
  poseInicial: { aviso: 0, bicada: 0, preparoDoChute: 0, chute: 0, coice: 0, alturaDoPulo: 0 },
  posarAviso: posarAvisoDaSeriemaGigante,
  posarRecuperando: posarRecuperandoDaSeriemaGigante,
  atualizarSempre(chefe, segundos, contexto) {
    // No pulo ela passa por cima do jogador sem ser empurrada
    chefe.naoAfastaDoJogador = chefe.pose.alturaDoPulo > 0.5;
    if (chefe.ondaDeChoque) atualizarOndaDeChoque(chefe.ondaDeChoque, chefe, segundos, contexto);
  },
  reiniciar(chefe) {
    chefe.naoAfastaDoJogador = false;
    if (chefe.ondaDeChoque) esconderOndaDeChoque(chefe.ondaDeChoque); // (na criação ainda não existe)
  },
  // O bafo do cansaço sai do bico
  acharBoca(partes, posicao, direcao, giro) {
    partes.cabeca.getWorldPosition(posicao);
    partes.cabeca.getWorldQuaternion(giro);
    direcao.set(0, -0.2, 1).applyQuaternion(giro).normalize();
  },
  sortearPartes: () => sortearItensDoGigante('penaDeSeriemaGigante'),
};

// Agarrão (versão 0.20.51), por cima da pose normal: no preparo recolhe o pescoço com o bico
// aberto para a frente (topete em pé); agarrando, pega com o bico, ergue o pescoço e sacode a
// cabeça de um lado para o outro (mais forte a cada aperto); no arremesso, joga a cabeça para cima
function posarAgarraoDaSeriemaGigante(partes, { preparoDoAgarrao = 0, agarra = 0, aperto = 0, arremessa = 0, faseDoAgarrao = 0 }) {
  partes.cabeca.rotation.z = 0; // (a pose normal não mexe no giro de lado)
  partes.pescoco.rotation.z = 0;
  if (preparoDoAgarrao === 0 && agarra === 0) return;
  const segurando = agarra * (1 - arremessa);
  const sacudida = Math.sin(faseDoAgarrao * 22) * (0.15 * segurando + 0.35 * aperto);
  partes.pescoco.rotation.x += -0.5 * preparoDoAgarrao * (1 - agarra) + 0.5 * segurando - 1.0 * arremessa;
  partes.pescoco.rotation.z = sacudida;
  partes.cabeca.rotation.x += 0.4 * preparoDoAgarrao * (1 - agarra) - 0.3 * segurando - 0.5 * arremessa;
  partes.cabeca.rotation.z = 1.5 * sacudida;
  partes.corpo.rotation.x += 0.1 * segurando - 0.2 * arremessa;
  partes.topete.rotation.x = -0.6 * Math.max(preparoDoAgarrao, agarra);
}

// O jogador fica preso no bico, pendurado logo abaixo da cabeça
function acharPontoDoAgarraoDaSeriemaGigante(partes, ponto) {
  partes.cabeca.getWorldPosition(ponto);
  ponto.y -= 0.25;
}
