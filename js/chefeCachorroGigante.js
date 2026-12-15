// Cachorro-do-mato gigante (versão 0.20.6, Caatinga ★2): chefe mais fácil, feito do modelo do
// cachorro-do-mato 2,5 vezes maior. Usa a IA dos chefes (chefes.js: escolha do golpe pela
// posição, fúria, cansaço e manca com pouca vida), sem partes que quebram. Avisos mais longos
// que os do Capelobo e da Mula.
//
// Ataques:
// - mordida: abaixa a frente, mostra os dentes e morde na frente;
// - bote longo: pula de longe para a frente e morde ao cair;
// - cerco: corre em volta do jogador, para, abaixa (o aviso) e dá o bote pelas costas;
// - mordida tripla: três mordidas seguidas, andando um pouco para a frente a cada uma.
//
// TODOS os números de ajuste ficam aqui no topo.
import { criarModeloDoCachorroDoMato, posarCachorroDoMato, COR_DO_OLHO } from './cachorroDoMato.js';
import {
  criarChefe, mudarDeEstado, ferirComOAtaque, estadoRecuperando, medirDistanciaAteOJogador,
  moverChefe, virarPara,
} from './chefes.js';
import { criarModeloGigante, posarExtrasDoGigante, sortearItensDoGigante, medirPosicaoNoGolpe } from './chefesGigantes.js';

const REGRAS_DO_CACHORRO_GIGANTE = {
  nome: 'Cachorro-do-mato gigante',
  ehFeminino: false, // "CACHORRO-DO-MATO GIGANTE DERROTADO!"
  vidaMaxima: 1900, // versão 0.20.15: o dobro (antes 950)
  raio: 1.0,
  alturaDoNumero: 3.0,
  velocidadeAndando: 1.8,
  velocidadeCorrendo: 3.8, // mais lento que o jogador (5,5)
  velocidadeDeVirar: 4,
  raioDaPatrulha: 3,
  distanciaDeVisao: 10,
  distanciaMinimaDoJogador: 1.8,
  proporcaoDoDanoProtegido: 0.8, // pelo: fora da janela leva 80% do dano (mais fácil)
  pausaEntreAtaques: 0.9,
  vidaPerdidaComTodosOsMachucados: 0.85,
};

const ESCOLHAS_DE_LONGE = { boteLongo: 3, cerco: 3, aproximar: 3 };
const ESCOLHAS_DO_CACHORRO_GIGANTE = {
  'frente-perto': { mordida: 5, mordidaTripla: 3 },
  'frente-medio': { boteLongo: 4, mordida: 2, cerco: 2 },
  'frente-longe': ESCOLHAS_DE_LONGE,
  'lado-perto': { virar: 3, mordida: 1, cerco: 1 },
  'lado-medio': { cerco: 3, virar: 2, aproximar: 1 },
  'lado-longe': ESCOLHAS_DE_LONGE,
  'atras-perto': { virar: 4, cerco: 2 },
  'atras-medio': { virar: 3, cerco: 2 },
  'atras-longe': ESCOLHAS_DE_LONGE,
};

const ATAQUES_DO_CACHORRO_GIGANTE = {
  mordida: { tempoDeAviso: 0.8, recarga: 2, dano: 15, giraNoAviso: true, distanciaIdeal: 2.0 },
  boteLongo: { tempoDeAviso: 1.0, recarga: 5, dano: 20, giraNoAviso: true },
  // o aviso do cerco é só agachar antes de começar a correr em volta (o bote tem aviso próprio)
  cerco: { tempoDeAviso: 0.5, recarga: 9, dano: 18, giraNoAviso: false },
  mordidaTripla: { tempoDeAviso: 0.9, recarga: 6, dano: 11, giraNoAviso: true, distanciaIdeal: 1.8 },
};

// Mordida
const MOMENTO_DA_MORDIDA = 0.12;
const ALCANCE_DA_MORDIDA = 2.7;
const LARGURA_DA_MORDIDA = 1.4;
const TEMPO_RECUPERANDO_DA_MORDIDA = 0.7;
// Bote longo
const DURACAO_DO_BOTE = 0.5;
const DISTANCIA_DO_BOTE = 6;
const ALTURA_DO_BOTE = 1.0;
const ALCANCE_DO_BOTE = 1.0; // além do raio dele
const TEMPO_RECUPERANDO_DO_BOTE = 1.1;
// Cerco
const DURACAO_DA_VOLTA = 1.8; // correndo em volta do jogador
const RAIO_DO_CERCO = 4.2;
const VELOCIDADE_DO_CERCO = 6;
const TEMPO_DE_AVISO_DO_BOTE_DO_CERCO = 0.55; // para e abaixa: a deixa para se virar
const DURACAO_DO_BOTE_DO_CERCO = 0.4;
const VELOCIDADE_DO_BOTE_DO_CERCO = 10;
const TEMPO_RECUPERANDO_DO_CERCO = 1.0;
// Mordida tripla
const MOMENTOS_DAS_MORDIDAS = [0.1, 0.45, 0.8];
const DURACAO_DE_CADA_MORDIDA = 0.12;
const AVANCO_ENTRE_AS_MORDIDAS = 0.9;
const TEMPO_RECUPERANDO_DA_TRIPLA = 1.1;

export function criarCachorroGigante(cena, x, z, opcoes) {
  return criarChefe(cena, x, z, opcoes, FICHA_DO_CACHORRO_GIGANTE);
}

function criarModeloDoCachorroGigante(opcoes) {
  return criarModeloGigante(criarModeloDoCachorroDoMato, COR_DO_OLHO, listarLocaisDosMachucados, opcoes);
}

// Onde os machucados aparecem, na ordem (medidas do cachorro pequeno: o grupo gigante aumenta)
function listarLocaisDosMachucados(partes) {
  return [
    { junta: partes.corpo, centro: [0, 0, 0.1], direcao: [1, 0.3, 0], tamanho: 0.13, tipo: 'arranhao', giro: 0.3 },
    { junta: partes.corpo, centro: [0, 0, -0.1], direcao: [-1, 0.3, 0], tamanho: 0.13, tipo: 'corte', giro: 0.9 },
    { junta: partes.cabeca, centro: [0, 0, 0], direcao: [1, 0.4, 0.2], tamanho: 0.07, tipo: 'corte', giro: 0.2 },
    { junta: partes.corpo, centro: [0, 0, 0], direcao: [0, 1, 0.1], tamanho: 0.13, tipo: 'arranhao', giro: 1.1 },
    { junta: partes.pernaDianteiraDireita, centro: [0, -0.1, 0], direcao: [-1, 0, 0.3], tamanho: 0.06, tipo: 'arranhao', giro: -0.4 },
    { junta: partes.corpo, centro: [0, 0, -0.2], direcao: [0.3, 0.4, -1], tamanho: 0.11, tipo: 'corte', giro: -0.7 },
  ];
}

// Pose do chefe: a pose do cachorro (com o rugido e o cansaço por cima) e os extras do gigante
function posarCachorroGigante(partes, pose, chefe) {
  const aviso = Math.max(pose.aviso || 0, 0.8 * (pose.ruge || 0), 0.3 * (pose.cansaco || 0));
  posarCachorroDoMato(partes, { fasePasso: pose.fasePasso, corrida: pose.corrida, aviso, bicada: pose.bicada });
  // Ofego: o corpo sobe e desce e a boca abre com a respiração
  const ofego = Math.sin(pose.faseDoOfego || 0) * (pose.cansaco || 0);
  partes.corpo.position.y += ofego * 0.012;
  partes.mandibula.rotation.x += 0.25 * (pose.cansaco || 0) + 0.1 * ofego;
  posarExtrasDoGigante(partes, pose, chefe);
}

function posarAvisoDoCachorroGigante(chefe, subida, tremidaDoAviso) {
  const pose = chefe.pose;
  pose.aviso = subida; // todos os golpes começam abaixando a frente e mostrando os dentes
  pose.tremida = tremidaDoAviso;
  if (chefe.ataqueAtual === 'boteLongo') {
    // Raspa as patas de trás antes de pular
    pose.fasePasso = chefe.tempoNoEstado * 10;
    pose.corrida = 0.15;
  }
}

function posarRecuperandoDoCachorroGigante(chefe, proporcao) {
  chefe.pose.bicada = 0.5 * (1 - proporcao);
}

function terminarGolpe(chefe, tempoDeRecuperar) {
  chefe.tempoDeRecuperar = tempoDeRecuperar;
  mudarDeEstado(chefe, estadoRecuperando);
}

// Mordida na frente (direção travada), até o alcance
function morderNaFrente(chefe, contexto, nomeDoAtaque, alcance = ALCANCE_DA_MORDIDA) {
  const posicao = medirPosicaoNoGolpe(chefe, contexto);
  if (posicao.naFrente > -0.3 && posicao.naFrente < alcance && posicao.deLado < LARGURA_DA_MORDIDA) {
    ferirComOAtaque(chefe, contexto, nomeDoAtaque, 0.15);
  }
}

const ATAQUES_EM_ACAO = {
  mordida(chefe, contexto) {
    const tempo = chefe.tempoNoEstado;
    const ida = Math.min(tempo / MOMENTO_DA_MORDIDA, 1);
    chefe.pose.aviso = 1 - ida;
    chefe.pose.bicada = ida;
    if (!chefe.jaAcertou && ida >= 1) {
      chefe.jaAcertou = true;
      contexto.tremerCamera(0.12);
      morderNaFrente(chefe, contexto, 'mordida');
    }
    if (tempo >= MOMENTO_DA_MORDIDA + 0.3) terminarGolpe(chefe, TEMPO_RECUPERANDO_DA_MORDIDA);
  },

  // Pula para a frente num arco baixo; acerta uma vez quem estiver no caminho ou onde cai
  boteLongo(chefe, contexto, segundos) {
    const tempo = chefe.tempoNoEstado;
    const proporcao = Math.min(tempo / DURACAO_DO_BOTE, 1);
    if (proporcao < 1) {
      const passo = DISTANCIA_DO_BOTE / DURACAO_DO_BOTE * segundos;
      contexto.derrubarArvores?.(chefe.x + chefe.direcaoX * 1.1, chefe.z + chefe.direcaoZ * 1.1, 0.9, chefe.x, chefe.z);
      moverChefe(chefe, chefe.direcaoX * passo, chefe.direcaoZ * passo, contexto);
      chefe.pose.alturaDoPulo = ALTURA_DO_BOTE * 4 * proporcao * (1 - proporcao);
    }
    chefe.pose.bicada = Math.min(1, proporcao * 1.5);
    chefe.pose.corrida = 1;
    if (!chefe.jaAcertou && medirDistanciaAteOJogador(chefe, contexto) < chefe.raio + ALCANCE_DO_BOTE) {
      chefe.jaAcertou = true;
      ferirComOAtaque(chefe, contexto, 'boteLongo', 0.2);
    }
    if (proporcao >= 1 && tempo >= DURACAO_DO_BOTE + 0.15) {
      contexto.tremerCamera(0.15);
      terminarGolpe(chefe, TEMPO_RECUPERANDO_DO_BOTE);
    }
  },

  // 1) corre em volta do jogador; 2) para virado para ele e abaixa (aviso); 3) bote rápido
  cerco(chefe, contexto, segundos) {
    const tempo = chefe.tempoNoEstado;
    const jogador = contexto.posicaoDoJogador;
    const paraOJogadorX = jogador.x - chefe.x;
    const paraOJogadorZ = jogador.z - chefe.z;
    const distancia = Math.hypot(paraOJogadorX, paraOJogadorZ) || 0.0001;
    if (tempo < DURACAO_DA_VOLTA) {
      // Anda de lado em volta do jogador (e um pouco para dentro/fora para manter o raio)
      const ajuste = (distancia - RAIO_DO_CERCO) / RAIO_DO_CERCO;
      const direcaoX = (-paraOJogadorZ * chefe.sentidoDoCerco + paraOJogadorX * ajuste * 2) / distancia;
      const direcaoZ = (paraOJogadorX * chefe.sentidoDoCerco + paraOJogadorZ * ajuste * 2) / distancia;
      virarPara(chefe, direcaoX, direcaoZ, segundos * 3); // vira rápido para seguir a curva
      const passo = VELOCIDADE_DO_CERCO * segundos;
      moverChefe(chefe, Math.sin(chefe.angulo) * passo, Math.cos(chefe.angulo) * passo, contexto);
      chefe.pose.fasePasso += passo * 1.2;
      chefe.pose.corrida = 1;
      return;
    }
    if (tempo < DURACAO_DA_VOLTA + TEMPO_DE_AVISO_DO_BOTE_DO_CERCO) {
      virarPara(chefe, paraOJogadorX, paraOJogadorZ, segundos * 4);
      chefe.direcaoX = Math.sin(chefe.angulo);
      chefe.direcaoZ = Math.cos(chefe.angulo);
      chefe.pose.aviso = Math.min(1, (tempo - DURACAO_DA_VOLTA) / 0.25);
      chefe.pose.tremida = 0.25;
      return;
    }
    const tempoDoBote = tempo - DURACAO_DA_VOLTA - TEMPO_DE_AVISO_DO_BOTE_DO_CERCO;
    if (tempoDoBote < DURACAO_DO_BOTE_DO_CERCO) {
      const passo = VELOCIDADE_DO_BOTE_DO_CERCO * segundos;
      moverChefe(chefe, chefe.direcaoX * passo, chefe.direcaoZ * passo, contexto);
      chefe.pose.bicada = 1;
      chefe.pose.corrida = 1;
      if (!chefe.jaAcertou && medirDistanciaAteOJogador(chefe, contexto) < chefe.raio + ALCANCE_DO_BOTE) {
        chefe.jaAcertou = true;
        ferirComOAtaque(chefe, contexto, 'cerco', 0.2);
      }
      return;
    }
    terminarGolpe(chefe, TEMPO_RECUPERANDO_DO_CERCO);
  },

  // Três mordidas seguidas, avançando um pouco e mirando de novo entre elas
  mordidaTripla(chefe, contexto, segundos) {
    const tempo = chefe.tempoNoEstado;
    const pose = chefe.pose;
    for (let i = 0; i < MOMENTOS_DAS_MORDIDAS.length; i++) {
      const desdeAMordida = tempo - MOMENTOS_DAS_MORDIDAS[i];
      if (desdeAMordida < -0.2 || desdeAMordida > 0.2) continue;
      pose.bicada = Math.max(pose.bicada, desdeAMordida < 0 ? 0 : Math.max(0, 1 - Math.abs(desdeAMordida - DURACAO_DE_CADA_MORDIDA) / 0.15));
      pose.aviso = Math.max(pose.aviso, desdeAMordida < 0 ? 1 + desdeAMordida / 0.2 : 0);
    }
    // Entre as mordidas: mira de novo e dá um passo
    virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos);
    chefe.direcaoX = Math.sin(chefe.angulo);
    chefe.direcaoZ = Math.cos(chefe.angulo);
    const passo = AVANCO_ENTRE_AS_MORDIDAS / (MOMENTOS_DAS_MORDIDAS[1] - MOMENTOS_DAS_MORDIDAS[0]) * segundos;
    if (tempo < MOMENTOS_DAS_MORDIDAS[2] && medirDistanciaAteOJogador(chefe, contexto) > chefe.raio + 0.8) {
      moverChefe(chefe, chefe.direcaoX * passo, chefe.direcaoZ * passo, contexto);
      pose.fasePasso += passo * 2;
      pose.corrida = 0.4;
    }
    while (chefe.mordidasDadas < MOMENTOS_DAS_MORDIDAS.length && tempo >= MOMENTOS_DAS_MORDIDAS[chefe.mordidasDadas] + DURACAO_DE_CADA_MORDIDA) {
      chefe.mordidasDadas++;
      contexto.tremerCamera(0.08);
      morderNaFrente(chefe, contexto, 'mordidaTripla');
    }
    if (tempo >= MOMENTOS_DAS_MORDIDAS[2] + 0.4) terminarGolpe(chefe, TEMPO_RECUPERANDO_DA_TRIPLA);
  },
};

const FICHA_DO_CACHORRO_GIGANTE = {
  regras: REGRAS_DO_CACHORRO_GIGANTE,
  ataques: ATAQUES_DO_CACHORRO_GIGANTE,
  escolhas: ESCOLHAS_DO_CACHORRO_GIGANTE,
  ataquesEmAcao: ATAQUES_EM_ACAO,
  regrasDasPartes: {}, // sem partes que quebram
  criarModelo: criarModeloDoCachorroGigante,
  posar: posarCachorroGigante,
  posarAgarrao: posarAgarraoDoCachorroGigante,
  acharPontoDoAgarrao: acharPontoDoAgarraoDoCachorroGigante,
  passosPorMetro: 1.2,
  poseInicial: { aviso: 0, bicada: 0, alturaDoPulo: 0 },
  posarAviso: posarAvisoDoCachorroGigante,
  posarRecuperando: posarRecuperandoDoCachorroGigante,
  aoComecarAtaque(chefe, nome, posicao) {
    chefe.mordidasDadas = 0;
    // Cerco: corre em volta para o lado em que o jogador já está (vai para as costas mais rápido)
    chefe.sentidoDoCerco = posicao.lado > 0 ? -1 : 1;
  },
  atualizarSempre(chefe) {
    // No bote ele passa pelo jogador sem ser empurrado
    chefe.naoAfastaDoJogador = chefe.pose.alturaDoPulo > 0.3;
  },
  reiniciar(chefe) {
    chefe.naoAfastaDoJogador = false;
    chefe.mordidasDadas = 0;
  },
  // O bafo do cansaço sai da boca
  acharBoca(partes, posicao, direcao, giro) {
    partes.mandibula.getWorldPosition(posicao);
    partes.cabeca.getWorldQuaternion(giro);
    direcao.set(0, -0.2, 1).applyQuaternion(giro).normalize();
  },
  sortearPartes: () => sortearItensDoGigante('presaDeCachorroGigante'),
};

// Agarrão (versão 0.20.51), por cima da pose normal: no preparo ergue a cabeça com a boca bem
// aberta; agarrando, morde (boca quase fechada), levanta a cabeça e sacode de um lado para o
// outro como cachorro com brinquedo (mais forte a cada aperto); no arremesso, joga a cabeça
// para cima e abre a boca
function posarAgarraoDoCachorroGigante(partes, { preparoDoAgarrao = 0, agarra = 0, aperto = 0, arremessa = 0, faseDoAgarrao = 0 }) {
  partes.cabeca.rotation.y = 0; // (a pose normal não mexe no giro de lado)
  partes.cabeca.rotation.z = 0;
  if (preparoDoAgarrao === 0 && agarra === 0) return;
  const segurando = agarra * (1 - arremessa);
  const sacudida = Math.sin(faseDoAgarrao * 20) * (0.25 * segurando + 0.45 * aperto);
  partes.cabeca.rotation.x += -0.35 * preparoDoAgarrao * (1 - agarra) - 0.35 * segurando - 0.6 * arremessa;
  partes.cabeca.rotation.y = sacudida;
  partes.cabeca.rotation.z = 0.5 * sacudida;
  partes.mandibula.rotation.x = 0.9 * preparoDoAgarrao * (1 - agarra) + 0.15 * segurando + 0.8 * arremessa;
  partes.corpo.rotation.x += -0.12 * segurando - 0.1 * arremessa;
  partes.pernaDianteiraDireita.rotation.x += -0.2 * segurando; // apoia firme para puxar
  partes.pernaDianteiraEsquerda.rotation.x += -0.2 * segurando;
}

// O jogador fica preso na boca, pendurado logo abaixo dela
function acharPontoDoAgarraoDoCachorroGigante(partes, ponto) {
  partes.mandibula.getWorldPosition(ponto);
  ponto.y -= 0.2;
}
