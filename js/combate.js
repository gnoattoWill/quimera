// Combate do jogador (GDD 5.2 e 9):
// - Nas missões o jogador está sempre no modo de ataque (não há modo normal nem troca de modo).
// - Toque rápido = 1 golpe com a mão da vez (1x o dano da arma daquela mão, armas.js).
//   Arma de 2 mãos: a mesma arma nos dois lados (golpes alternam de lado, mesma velocidade,
//   mais stamina). Arma de fogo com a mira travada e carregada: ATIRA (bala voando, a tela
//   desenha). Arma de fogo CARREGADA atira sempre (decisão do dono): com a mira travada, no
//   alvo; sem mira, reto para a frente, com ajuda na mira (o inimigo num cone estreito na
//   frente). 1 tiro por carga. Descarregada ou quebrada: golpe corpo a corpo (coronhada, clava).
// - Segurar o toque (decisão do dono): recarrega as armas de fogo descarregadas; se não houver
//   nada para recarregar, sai o ATAQUE PESADO: golpe de baixo para cima com 1,3x o dano e 1,3x
//   a stamina, que joga o personagem e os inimigos atingidos (menos o chefe) alto no ar.
// - Durabilidade (GDD 9.7): cada golpe gasta 1 (até no ar ou errando); cada tiro gasta muito.
//   Quebrada: metade do dano e não atira.
// - Tipos de dano (GDD 9.6): cortante (sangra um pouco depois), perfurante (atravessa parte
//   da proteção dos chefes) e contundente (empurra e atordoa mais). Os inimigos multiplicam
//   o dano pelas fraquezas deles.
//   As mãos se revezam (direita, esquerda...). Uma mão só passa a vez quando termina o golpe;
//   um toque durante o golpe fica guardado e sai logo depois.
// - Stamina (GDD 9.3): cada golpe gasta; recupera quando o jogador para de atacar.
//   Com pouca stamina, o golpe pode ERRAR (chance de acerto menor).
// - Mira travada (GDD 9.4): deslizar para cima trava no inimigo mais perto; travado, os golpes
//   vão na direção dele. Deslizar para os lados troca de alvo; para baixo destrava.
// - Sequência de golpes (etapa 16.11): cada toque faz o próximo golpe da arma (facão: corte
//   diagonal e estocada; espadão: diagonal, horizontal e estocada). A estocada é perfurante.
//   Cada mão tem a sua sequência; parar de atacar um tempinho volta ao começo.
// - Arma de 2 mãos fica apoiada no ombro e só sai dele durante o golpe, o tiro e a recarga.
// - Efeitos dos itens consumidos no HUB (GDD 10.2): valem a missão inteira (vida máxima
//   maior, mais dano, mais velocidade). Ligados no começo com ligarEfeitosDosItens.
// - Status (GDD 9.5, etapa 17, ver status.js): o jogador pega fogo, veneno ou paralisia dos
//   ataques dos inimigos (aplicarStatusNoJogador); armas feitas de chefe passam o status
//   do chefe aos inimigos (dano em pulsos, como o sangramento). Paralisado: não anda nem ataca.
// - No ar (decisão do dono): o toque faz o golpe normal (ou o tiro) e, enquanto ataca, o
//   personagem cai bem devagar. Acertando um inimigo que está no ar, ele quica e fica no alto.
//   Segurar o toque no ar: mergulho reto para baixo com pancada em área ao pousar (ataque aéreo).
// - Impacto: passo para a frente, pausa de impacto (o jogo congela um instante), tremor e
//   marca do corte (1 risco).
import {
  aplicarPoseDeGolpe, aplicarPoseDeClava, aplicarPoseDeTiro, somarPoseDeGuarda,
  aplicarPoseDeCorteHorizontal, aplicarPoseDeEstocada, aplicarPoseDoCanhaoAbracado, aplicarPoseDeRecargaDoCanhao, aplicarPoseDeRecargaDaPistola,
  aplicarPoseDeMergulho, somarPoseAgachado, aplicarPoseDeGolpePesado,
} from './animacaoDoPersonagem.js';
import { manterDentroDoMapa } from './jogador.js';
import {
  TIPOS_DE_ARMA, GASTO_DE_DURABILIDADE_POR_GOLPE, estaQuebrada, gastarDurabilidade, calcularDanoAtual,
} from './armas.js';
import {
  TIPOS_DE_STATUS, criarStatusDoJogador, aplicarStatus, limparStatus, estaComStatus, atualizarStatus,
} from './status.js';
import { obterAlturaDoChao, DIFERENCA_DE_ALTURA_PARA_ACERTAR, estaNoAr, lancarNoAr, acelerarAQueda, limitarQueda } from './terreno.js';

// ===== Valores para ajustar testando =====
export const VIDA_MAXIMA_DO_JOGADOR = 100; // sem itens (as comidas de vida aumentam)
export const STAMINA_MAXIMA = 100;
const CUSTO_DE_STAMINA_POR_GOLPE = 12; // ~8 golpes seguidos esvaziam a barra
const RECUPERACAO_DE_STAMINA_POR_SEGUNDO = 30; // de vazia a cheia em ~3,3 s
const TEMPO_PARADO_PARA_RECUPERAR = 0.6; // segundos sem atacar até a stamina começar a voltar
// Chance de acertar: 100% com a stamina acima de STAMINA_PARA_ACERTO_GARANTIDO (fração da barra);
// abaixo disso cai em linha reta até CHANCE_MINIMA_DE_ACERTO com a barra vazia.
const STAMINA_PARA_ACERTO_GARANTIDO = 0.6;
const CHANCE_MINIMA_DE_ACERTO = 0.25;
// Mira travada
const DISTANCIA_MAXIMA_PARA_TRAVAR = 15; // metros: só trava em quem está até essa distância
const DISTANCIA_PARA_SOLTAR_A_MIRA = 20; // longe assim, a mira solta sozinha
// ========================================

// Corte (cortante): sangra uma parte do dano depois, em pulsos [PROPOSTA]
const SANGRAMENTO = { proporcaoDoDano: 0.3, pulsos: 3, intervalo: 0.5 };
// Tiro: tempos da pose (o braço sobe, dispara, segura e desce)
const TIRO = { mira: 0.08, disparo: 0.1, duracao: 0.3, tremor: 0.08, tremorDoCanhao: 0.2 };
// Animação de recarga (só visual: a arma já fica carregada na hora; um ataque interrompe)
const DURACAO_DA_RECARGA = { pistola: 0.75, canhao: 1.0 };
const ENTRADA_DA_RECARGA = 0.12; // segundos para chegar na pose (e para sair dela)
// Sequência de golpes: tipo de dano de cada movimento e tempo sem atacar que volta ao começo
const TIPO_DE_DANO_DO_MOVIMENTO = { diagonal: 'cortante', horizontal: 'cortante', estocada: 'perfurante' };
const TEMPO_PARA_RECOMECAR_A_SEQUENCIA = 1.0;
// Arma de 2 mãos no ombro: quão rápido sai dele (golpe) e volta (depois do golpe)
const RAPIDEZ_PARA_SAIR_DO_OMBRO = 40;
const RAPIDEZ_PARA_VOLTAR_AO_OMBRO = 9;

// Como o golpe acontece. Tempos em segundos, distâncias em metros.
const GOLPE = {
  // duracao = tempo até a outra mão poder golpear (o "cooldown" do ataque)
  preparo: 0.05, impacto: 0.1, duracao: 0.22, // preparo: o facão sobe rapidinho antes de descer
  passo: 0.3, alcance: 1.35, pausaDeImpacto: 0.06, tremor: 0.05,
};
const ANGULO_DO_GOLPE = 0.9; // radianos para cada lado da frente do personagem
const VELOCIDADE_DURANTE_O_GOLPE = 0.5;

// Ataque aéreo: mergulho reto para baixo e pancada em área ao pousar
const ATAQUE_AEREO = {
  velocidadeDoMergulho: 20, // metros por segundo para baixo (a queda normal chega a ~10)
  levantada: 0.08, // segundos para erguer a arma
  raio: 1.8, // metros em volta de onde pousou
  multiplicadorDoDano: 1.5,
  duracaoDaBatida: 0.4, // segundos no chão depois da pancada (sem andar)
  pausaDeImpacto: 0.09,
  tremor: 0.2,
};
// Atacando no ar (golpe leve ou tiro): cai no máximo a esta velocidade (bem devagar)
const VELOCIDADE_DA_QUEDA_ATACANDO = 1.2; // metros por segundo (a queda normal chega a ~10)
const TEMPO_FLUTUANDO_DEPOIS_DO_GOLPE = 0.4; // segundos caindo devagar depois de cada golpe no ar
// Golpe leve num inimigo que está no ar: ele quica para cima e continua lá
const VELOCIDADE_DO_QUIQUE_DO_INIMIGO = 3.5;

// Ataque pesado (segurar o toque): golpe de baixo para cima que lança o personagem
const GOLPE_PESADO = {
  preparo: 0.2, impacto: 0.32, duracao: 0.6, // mais lento que o leve (0,05 / 0,1 / 0,22)
  passo: 0.4, alcance: 1.6,
  multiplicadorDoDano: 1.3, multiplicadorDeStamina: 1.3, // decisão do dono (era 2x)
  velocidadeDoLancamento: 9.2, // m/s para cima: sobe ~3 m com a gravidade do terreno.js
  lancamentoDoInimigo: 9.6, // um pouco mais que o jogador: o inimigo sobe junto, um tico acima
  tremor: 0.12,
};

// Tiro sem mira: ajuda na mira (cone na frente) e até onde a bala vai
const ALCANCE_DO_TIRO_LIVRE = 15; // metros
const ANGULO_DA_AJUDA_NA_MIRA = 0.35; // radianos para cada lado da frente (~20°)
const DIFERENCA_DE_ALTURA_PARA_O_TIRO = 3.5; // atira em quem está um pouco acima ou abaixo

// Ao levar dano: empurrão e um tempinho sem levar dano de novo
const DISTANCIA_DO_EMPURRAO = 1.6;
const DURACAO_DO_EMPURRAO = 0.25;
const TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO = 1.0;
const SUAVIDADE_DA_GUARDA = 10;

export function criarEstadoDeCombate() {
  return {
    estaEmModoDeAtaque: true, // nas missões é sempre modo de ataque (só o desmaio desliga)
    pesoDaGuarda: 0,
    vida: VIDA_MAXIMA_DO_JOGADOR,
    vidaMaxima: VIDA_MAXIMA_DO_JOGADOR, // maior com as comidas de vida
    stamina: STAMINA_MAXIMA,
    tempoSemAtacar: TEMPO_PARADO_PARA_RECUPERAR, // conta o tempo desde o último golpe
    // Arma de cada mão (objetos do save: o combate gasta a durabilidade direto neles).
    // estaCarregada: a arma de fogo daquela mão tem o tiro (1 por carga; segurar o toque recarrega).
    maos: { direita: { arma: null, estaCarregada: true, posicaoNaSequencia: 0 }, esquerda: { arma: null, estaCarregada: true, posicaoNaSequencia: 0 } },
    maoDaVez: 'direita',
    golpe: null, // { lado, tempo, jaAcertou, arma, ehTiro, ehPesado, alvoDoTiro }
    ataqueAereo: null, // { lado, arma, tempo, tempoNoChao (-1 = ainda no ar) } durante o mergulho
    bracosOcupados: false, // escalando: sem guarda e sem ataque (escalada.js)
    aoPousarDoMergulho: null, // ({ x, y, z }) => onda de impacto no chão (quem chama coloca)
    animacaoDeRecarga: null, // { lado, tempo, duracao, ehCanhao } enquanto a recarga anima
    pesoNoOmbro: 1, // arma de 2 mãos: 1 = apoiada no ombro; 0 = na frente (golpe, tiro, recarga)
    // Dano em pulsos nos inimigos: { alvo, tipo ('sangue', 'veneno' ou 'fogo'), dano, pulsosQueFaltam, intervalo, tempo }
    sangramentos: [],
    status: criarStatusDoJogador(), // fogo, veneno e paralisia no jogador
    venenoRecebido: 1, // fração do dano do veneno que o jogador leva (a Erva de agilidade diminui)
    aoSofrerStatus: null, // (tipo, dano) => mostrar o número do pulso (quem chama coloca)
    temToqueGuardado: false, // true = golpe leve guardado; 'pesado' = ataque pesado guardado
    alvoTravado: null, // inimigo da mira travada (ou null)
    tempoFlutuando: 0, // > 0: atacou no ar há pouco, cai devagar
    empurrao: null,
    tempoSemDano: 0,
    pausaDeImpacto: 0, // > 0: o jogo fica congelado (quem chama controla)
    aoImpactar: null, // ({ x, z, tremor, lado }) => efeitos do acerto (quem chama coloca)
    aoErrar: null, // (alvo) => mostrar "errou" (quem chama coloca)
    aoAtirar: null, // (tiro) => a tela lança a bala e chama acertarTiro quando ela chegar
    aoQuebrarArma: null, // (arma) => aviso "quebrou!" (quem chama coloca)
    // Bônus dos itens consumidos no HUB, valem a missão toda (0.25 = +25%)
    bonusDosItens: { dano: 0, velocidade: 0 },
  };
}

// Chance de o golpe acertar com a stamina atual (0 a 1)
export function medirChanceDeAcerto(combate) {
  const proporcao = combate.stamina / STAMINA_MAXIMA;
  if (proporcao >= STAMINA_PARA_ACERTO_GARANTIDO) return 1;
  return CHANCE_MINIMA_DE_ACERTO + (1 - CHANCE_MINIMA_DE_ACERTO) * (proporcao / STAMINA_PARA_ACERTO_GARANTIDO);
}

// Velocidade de andar agora (mais lento golpeando, mais rápido com o buff de velocidade)
export function medirMultiplicadorDeVelocidade(combate) {
  if (estaComStatus(combate.status, 'paralisia')) return 0; // paralisado: não anda
  const multiplicadorDoItem = 1 + combate.bonusDosItens.velocidade;
  if (combate.ataqueAereo) return 0; // mergulho reto para baixo, e parado na batida
  return (combate.golpe ? VELOCIDADE_DURANTE_O_GOLPE : 1) * multiplicadorDoItem;
}

// ---------- Itens ----------

// Começo da missão: liga os efeitos dos itens consumidos no HUB (ver itens.js, somarEfeitos)
export function ligarEfeitosDosItens(combate, efeitos) {
  combate.vidaMaxima = VIDA_MAXIMA_DO_JOGADOR + efeitos.vida;
  combate.vida = combate.vidaMaxima;
  combate.bonusDosItens.dano = efeitos.dano;
  combate.bonusDosItens.velocidade = efeitos.velocidade;
  combate.venenoRecebido = efeitos.venenoRecebido ?? 1;
  limparStatus(combate.status);
}

// ---------- Status no jogador (GDD 9.5) ----------

// Um ataque que acertou o jogador passou um status (ex.: garras do Capelobo = veneno)
export function aplicarStatusNoJogador(combate, tipo) {
  aplicarStatus(combate.status, tipo);
  if (tipo === 'paralisia') {
    combate.golpe = null; // paralisado: o golpe para no meio
    combate.temToqueGuardado = false;
  }
}

// Desmaio: os status somem
export function limparStatusDoJogador(combate) {
  limparStatus(combate.status);
}

// Começo da missão: as armas de cada mão (do save). Arma de 2 mãos vem nos dois lados.
export function equiparArmasNoCombate(combate, armasEquipadas) {
  combate.maos.direita.arma = armasEquipadas.direita;
  combate.maos.esquerda.arma = armasEquipadas.esquerda;
  combate.maos.direita.estaCarregada = true; // começa a missão carregada
  combate.maos.esquerda.estaCarregada = true;
  combate.animacaoDeRecarga = null;
  combate.pesoNoOmbro = 1;
  combate.maos.direita.posicaoNaSequencia = 0;
  combate.maos.esquerda.posicaoNaSequencia = 0;
  combate.sangramentos.length = 0;
}

// Toque rápido no modo de ataque
export function tentarAtacar(combate, jogador) {
  if (!combate.estaEmModoDeAtaque) return;
  if (estaComStatus(combate.status, 'paralisia')) return; // paralisado: não ataca
  if (combate.bracosOcupados || combate.ataqueAereo) return; // escalando ou já mergulhando
  combate.animacaoDeRecarga = null; // atacar interrompe a animação de recarga
  if (combate.golpe) {
    combate.temToqueGuardado = true; // sai assim que a mão atual terminar
    return;
  }
  comecarGolpe(combate, jogador);
}

// Segurar o toque no ar: mergulho (ataque aéreo)
function atacarNoAr(combate, jogador) {
  const mao = combate.maos[combate.maoDaVez];
  const regras = TIPOS_DE_ARMA[mao.arma.tipo];
  combate.temToqueGuardado = false;
  combate.ataqueAereo = { lado: combate.maoDaVez, arma: mao.arma, tempo: 0, tempoNoChao: -1 };
  combate.stamina = Math.max(0, combate.stamina - CUSTO_DE_STAMINA_POR_GOLPE * regras.custoDeStamina);
  combate.tempoSemAtacar = 0;
  if (gastarDurabilidade(mao.arma, GASTO_DE_DURABILIDADE_POR_GOLPE)) combate.aoQuebrarArma?.(mao.arma);
  // Desce reto: o impulso do pulo da parede acaba aqui
  jogador.escalada.impulsoX = 0;
  jogador.escalada.impulsoZ = 0;
  acelerarAQueda(jogador.modelo.position, ATAQUE_AEREO.velocidadeDoMergulho);
  virarParaOAlvo(combate, jogador);
}

function comecarGolpe(combate, jogador) {
  combate.temToqueGuardado = false;
  const mao = combate.maos[combate.maoDaVez];
  const arma = mao.arma;
  const regras = TIPOS_DE_ARMA[arma.tipo];
  // Arma de fogo carregada e inteira atira (com ou sem mira); senão, golpe corpo a corpo
  // (coronhada ou clava)
  const ehTiro = Boolean(regras.tiro && !estaQuebrada(arma) && mao.estaCarregada);
  // Qual movimento: o próximo da sequência da arma (arma de 2 mãos: uma sequência só)
  if (combate.tempoSemAtacar >= TEMPO_PARA_RECOMECAR_A_SEQUENCIA) {
    combate.maos.direita.posicaoNaSequencia = 0;
    combate.maos.esquerda.posicaoNaSequencia = 0;
  }
  let movimento = regras.golpe;
  if (!ehTiro && regras.sequenciaDeGolpes) {
    const maoDaSequencia = regras.maos === 2 ? combate.maos.direita : mao;
    movimento = regras.sequenciaDeGolpes[maoDaSequencia.posicaoNaSequencia % regras.sequenciaDeGolpes.length];
    maoDaSequencia.posicaoNaSequencia += 1;
  }
  combate.golpe = { lado: combate.maoDaVez, tempo: 0, jaAcertou: false, arma, ehTiro, ehPesado: false, alvoDoTiro: null, movimento };
  combate.stamina = Math.max(0, combate.stamina - CUSTO_DE_STAMINA_POR_GOLPE * regras.custoDeStamina);
  combate.tempoSemAtacar = 0;
  if (ehTiro) {
    // Gastou o tiro (no canhão, as duas mãos são a mesma arma)
    for (const lado of ['direita', 'esquerda']) {
      if (combate.maos[lado].arma === arma) combate.maos[lado].estaCarregada = false;
    }
  }
  if (gastarDurabilidade(arma, ehTiro ? regras.tiro.gasto : GASTO_DE_DURABILIDADE_POR_GOLPE)) combate.aoQuebrarArma?.(arma);
  virarParaOAlvo(combate, jogador);
}

// Segurar o toque sem nada para recarregar: ataque pesado (no ar, vira ataque aéreo)
export function tentarAtaquePesado(combate, jogador) {
  if (!combate.estaEmModoDeAtaque || combate.bracosOcupados || combate.ataqueAereo) return;
  if (estaComStatus(combate.status, 'paralisia')) return;
  combate.animacaoDeRecarga = null;
  if (combate.golpe) {
    combate.temToqueGuardado = 'pesado'; // sai assim que a mão atual terminar
    return;
  }
  if (estaNoAr(jogador.modelo.position)) {
    atacarNoAr(combate, jogador);
    return;
  }
  comecarGolpePesado(combate, jogador);
}

function comecarGolpePesado(combate, jogador) {
  combate.temToqueGuardado = false;
  const arma = combate.maos[combate.maoDaVez].arma;
  const regras = TIPOS_DE_ARMA[arma.tipo];
  combate.golpe = { lado: combate.maoDaVez, tempo: 0, jaAcertou: false, arma, ehTiro: false, ehPesado: true, alvoDoTiro: null, movimento: 'pesado' };
  combate.stamina = Math.max(0, combate.stamina - CUSTO_DE_STAMINA_POR_GOLPE * regras.custoDeStamina * GOLPE_PESADO.multiplicadorDeStamina);
  combate.tempoSemAtacar = 0;
  combate.maos.direita.posicaoNaSequencia = 0; // depois do pesado, a sequência leve recomeça
  combate.maos.esquerda.posicaoNaSequencia = 0;
  if (gastarDurabilidade(arma, GASTO_DE_DURABILIDADE_POR_GOLPE * 2)) combate.aoQuebrarArma?.(arma);
  virarParaOAlvo(combate, jogador);
}

// Segurar o toque: recarrega na hora as armas de fogo inteiras que já atiraram (decisão do dono).
// Devolve 'recarregou', 'jaCarregada', 'quebrada' ou 'semArmaDeFogo' (para o aviso na tela).
export function recarregarArmas(combate) {
  let resultado = 'semArmaDeFogo';
  for (const lado of ['direita', 'esquerda']) {
    const mao = combate.maos[lado];
    if (!mao.arma || !TIPOS_DE_ARMA[mao.arma.tipo].tiro) continue;
    if (estaQuebrada(mao.arma)) {
      if (resultado === 'semArmaDeFogo') resultado = 'quebrada';
    } else if (!mao.estaCarregada) {
      mao.estaCarregada = true;
      // Arma de 2 mãos: a mesma arma nos dois lados (recarrega uma vez só)
      if (resultado !== 'recarregou') {
        const tipo = mao.arma.tipo;
        combate.animacaoDeRecarga = { lado, tempo: 0, duracao: DURACAO_DA_RECARGA[tipo] ?? 0.75, ehCanhao: tipo === 'canhao' };
      }
      resultado = 'recarregou';
    } else if (resultado !== 'recarregou') resultado = 'jaCarregada';
  }
  return resultado;
}

// ---------- Mira travada ----------

// Quem pode ser travado: inimigos de pé e visíveis, até a distância máxima
function podeSerTravado(alvo, posicao, distanciaMaxima) {
  if (alvo.podeSerAcertado === false) return false;
  return Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) <= distanciaMaxima;
}

// Deslizar para cima: trava no inimigo mais perto (se já estava travado, passa para o mais perto).
// Devolve true se travou em alguém.
export function travarMiraNoMaisPerto(combate, jogador, alvos) {
  const posicao = jogador.modelo.position;
  let maisPerto = null;
  let menorDistancia = Infinity;
  for (const alvo of alvos) {
    if (!podeSerTravado(alvo, posicao, DISTANCIA_MAXIMA_PARA_TRAVAR)) continue;
    const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z);
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      maisPerto = alvo;
    }
  }
  if (maisPerto) combate.alvoTravado = maisPerto;
  return Boolean(maisPerto);
}

// Deslizar para baixo: solta a mira. Devolve true se estava travada.
export function destravarMira(combate) {
  const estavaTravada = Boolean(combate.alvoTravado);
  combate.alvoTravado = null;
  return estavaTravada;
}

// Deslizar para os lados, com a mira travada: passa para o próximo inimigo daquele lado.
// lado: -1 = esquerda, 1 = direita. A câmera olha sempre na mesma direção (para -z),
// então esquerda/direita na tela é o x do mundo. Devolve true se trocou.
export function trocarAlvoTravado(combate, jogador, alvos, lado) {
  const atual = combate.alvoTravado;
  if (!atual) return false;
  const posicao = jogador.modelo.position;
  let proximo = null;
  let menorDiferenca = Infinity;
  for (const alvo of alvos) {
    if (alvo === atual || !podeSerTravado(alvo, posicao, DISTANCIA_MAXIMA_PARA_TRAVAR)) continue;
    const diferenca = (alvo.x - atual.x) * lado; // > 0: está do lado pedido
    if (diferenca <= 0.05) continue;
    // O mais perto naquele lado (conta um pouco a diferença de profundidade também)
    const custo = diferenca + Math.abs(alvo.z - atual.z) * 0.3;
    if (custo < menorDiferenca) {
      menorDiferenca = custo;
      proximo = alvo;
    }
  }
  if (!proximo) return false;
  combate.alvoTravado = proximo;
  return true;
}

// Vira o corpo para o alvo travado (os golpes vão na direção dele)
function virarParaOAlvo(combate, jogador) {
  // Atirando sem mira, vira para o alvo da ajuda na mira (se houver)
  const alvoDoTiro = combate.golpe?.alvoDoTiro;
  const alvo = alvoDoTiro && !alvoDoTiro.ehPonto ? alvoDoTiro : combate.alvoTravado;
  if (!alvo) return;
  const posicao = jogador.modelo.position;
  if (Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) < 0.01) return;
  jogador.anguloDoCorpo = Math.atan2(alvo.x - posicao.x, alvo.z - posicao.z);
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
}

// Altura dos pés do alvo: a do corpo (pode estar no ar, lançado) ou a do chão
function medirAlturaDoAlvo(alvo) {
  return alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z);
}

// ---------- Dano no jogador ----------

// Dano no jogador vindo de "origem": perde vida e é empurrado para longe.
// Devolve true se tirou vida (false se estava no tempinho sem dano).
export function causarDanoNoJogador(combate, jogador, dano, origemX, origemZ) {
  if (combate.tempoSemDano > 0) return false;
  combate.vida = Math.max(0, combate.vida - dano);
  combate.tempoSemDano = TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO;
  const distanciaX = jogador.modelo.position.x - origemX;
  const distanciaZ = jogador.modelo.position.z - origemZ;
  const distancia = Math.hypot(distanciaX, distanciaZ) || 1;
  combate.empurrao = { direcaoX: distanciaX / distancia, direcaoZ: distanciaZ / distancia, tempo: 0 };
  combate.golpe = null;
  combate.temToqueGuardado = false;
  return true;
}

// ---------- A cada quadro ----------

// Chamado a cada quadro DEPOIS de moverJogador (que já fez a animação normal).
// alvos: lista de { x, z, raio, receberGolpe(dano, frenteX, frenteZ, forca), podeSerAcertado }.
export function atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos) {
  const partes = jogador.juntas;
  const posicao = jogador.modelo.position;
  combate.tempoSemDano = Math.max(0, combate.tempoSemDano - segundosDesdeUltimoQuadro);

  // Stamina volta quando o jogador fica um tempinho sem atacar
  combate.tempoSemAtacar += segundosDesdeUltimoQuadro;
  if (!combate.golpe && combate.tempoSemAtacar >= TEMPO_PARADO_PARA_RECUPERAR) {
    combate.stamina = Math.min(STAMINA_MAXIMA, combate.stamina + RECUPERACAO_DE_STAMINA_POR_SEGUNDO * segundosDesdeUltimoQuadro);
  }

  // Mira travada solta sozinha se o alvo caiu ou ficou longe demais
  if (combate.alvoTravado && !podeSerTravado(combate.alvoTravado, posicao, DISTANCIA_PARA_SOLTAR_A_MIRA)) {
    combate.alvoTravado = null;
  }

  atualizarSangramentos(combate, segundosDesdeUltimoQuadro);
  atualizarStatus(combate.status, segundosDesdeUltimoQuadro, sofrerPulsoDeStatus, combate);

  // Guarda relaxada no modo de ataque: armas prontas
  const fracaoDaGuarda = 1 - Math.exp(-SUAVIDADE_DA_GUARDA * segundosDesdeUltimoQuadro);
  combate.pesoDaGuarda += ((combate.estaEmModoDeAtaque && !combate.bracosOcupados ? 1 : 0) - combate.pesoDaGuarda) * fracaoDaGuarda;
  somarPoseDeGuarda(partes, combate.pesoDaGuarda);
  animarArmaNoOmbroEAsRecargas(combate, partes, segundosDesdeUltimoQuadro);

  // Empurrão depois de levar dano
  if (combate.empurrao) {
    const empurrao = combate.empurrao;
    empurrao.tempo += segundosDesdeUltimoQuadro;
    moverPara(posicao, empurrao.direcaoX, empurrao.direcaoZ, (DISTANCIA_DO_EMPURRAO / DURACAO_DO_EMPURRAO) * segundosDesdeUltimoQuadro, limiteDoMapa, obstaculos);
    if (empurrao.tempo >= DURACAO_DO_EMPURRAO) combate.empurrao = null;
  }

  // Atacando no ar (e um tempinho depois): cai bem devagar (o pesado lança e cai normal)
  if (combate.golpe && !combate.golpe.ehPesado && estaNoAr(posicao)) combate.tempoFlutuando = TEMPO_FLUTUANDO_DEPOIS_DO_GOLPE;
  if (combate.tempoFlutuando > 0) {
    combate.tempoFlutuando -= segundosDesdeUltimoQuadro;
    if (estaNoAr(posicao)) limitarQueda(posicao, VELOCIDADE_DA_QUEDA_ATACANDO);
    else combate.tempoFlutuando = 0;
  }
  if (combate.ataqueAereo) {
    atualizarAtaqueAereo(combate, jogador, segundosDesdeUltimoQuadro, alvos);
    return;
  }
  if (!combate.golpe) return;

  const golpe = combate.golpe;
  golpe.tempo += segundosDesdeUltimoQuadro;

  virarParaOAlvo(combate, jogador); // travado: continua de frente para o alvo
  if (golpe.ehTiro) {
    atualizarTiro(combate, jogador, golpe, alvos);
    return;
  }
  if (golpe.ehPesado) {
    atualizarGolpePesado(combate, jogador, golpe, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos);
    return;
  }

  // Golpe: preparo (a arma sobe) → desce na diagonal com passo à frente → segura e volta
  let recuo;
  let extensao;
  if (golpe.tempo < GOLPE.preparo) {
    recuo = golpe.tempo / GOLPE.preparo;
    extensao = 0;
  } else if (golpe.tempo < GOLPE.impacto) {
    const proporcao = (golpe.tempo - GOLPE.preparo) / (GOLPE.impacto - GOLPE.preparo);
    recuo = 1 - proporcao;
    extensao = proporcao * proporcao;
    const passo = (GOLPE.passo / (GOLPE.impacto - GOLPE.preparo)) * segundosDesdeUltimoQuadro;
    moverPara(posicao, Math.sin(jogador.anguloDoCorpo), Math.cos(jogador.anguloDoCorpo), passo, limiteDoMapa, obstaculos);
  } else {
    const proporcaoDaVolta = Math.max(0, (golpe.tempo - GOLPE.impacto - 0.03) / (GOLPE.duracao - GOLPE.impacto - 0.03));
    recuo = 0;
    extensao = 1 - proporcaoDaVolta * proporcaoDaVolta;
  }
  // Arma de 2 mãos: o golpe sai sempre do lado direito (onde ela está), com mais peso.
  // Canhão: golpe de clava, de cima para baixo com as duas mãos.
  const ehDeDuasMaos = TIPOS_DE_ARMA[golpe.arma.tipo].maos === 2;
  const ladoDoGolpe = ehDeDuasMaos ? 'direita' : golpe.lado;
  const forca = ehDeDuasMaos ? 0.6 : 0;
  if (golpe.movimento === 'clava') aplicarPoseDeClava(partes, recuo, extensao);
  else if (golpe.movimento === 'horizontal') aplicarPoseDeCorteHorizontal(partes, ladoDoGolpe, recuo, extensao, forca, ehDeDuasMaos);
  else if (golpe.movimento === 'estocada') aplicarPoseDeEstocada(partes, ladoDoGolpe, recuo, extensao, forca, ehDeDuasMaos);
  else aplicarPoseDeGolpe(partes, ladoDoGolpe, recuo, extensao, forca, ehDeDuasMaos);

  if (!golpe.jaAcertou && golpe.tempo >= GOLPE.impacto) {
    golpe.jaAcertou = true;
    acertarOuErrar(combate, jogador, alvos, golpe.arma, TIPO_DE_DANO_DO_MOVIMENTO[golpe.movimento]);
  }
  if (golpe.tempo >= GOLPE.duracao) terminarGolpe(combate, jogador);
}

// Ataque pesado: agacha com a arma lá embaixo e atrás (preparo), sobe varrendo de baixo para
// cima (impacto: acerta e lança o personagem para o alto) e fica esticado lá em cima
function atualizarGolpePesado(combate, jogador, golpe, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos) {
  const posicao = jogador.modelo.position;
  let recuo;
  let extensao;
  if (golpe.tempo < GOLPE_PESADO.preparo) {
    recuo = Math.min(1, golpe.tempo / (GOLPE_PESADO.preparo * 0.6));
    extensao = 0;
  } else if (golpe.tempo < GOLPE_PESADO.impacto) {
    const proporcao = (golpe.tempo - GOLPE_PESADO.preparo) / (GOLPE_PESADO.impacto - GOLPE_PESADO.preparo);
    recuo = 1 - proporcao;
    extensao = proporcao;
    const passo = (GOLPE_PESADO.passo / (GOLPE_PESADO.impacto - GOLPE_PESADO.preparo)) * segundosDesdeUltimoQuadro;
    moverPara(posicao, Math.sin(jogador.anguloDoCorpo), Math.cos(jogador.anguloDoCorpo), passo, limiteDoMapa, obstaculos);
  } else {
    recuo = 0;
    extensao = 1 - Math.max(0, (golpe.tempo - GOLPE_PESADO.impacto - 0.12) / (GOLPE_PESADO.duracao - GOLPE_PESADO.impacto - 0.12));
  }
  const ehDeDuasMaos = TIPOS_DE_ARMA[golpe.arma.tipo].maos === 2;
  aplicarPoseDeGolpePesado(jogador.juntas, ehDeDuasMaos ? 'direita' : golpe.lado, recuo, extensao, ehDeDuasMaos);
  if (!golpe.jaAcertou && golpe.tempo >= GOLPE_PESADO.impacto) {
    golpe.jaAcertou = true;
    acertarOuErrar(combate, jogador, alvos, golpe.arma, null, GOLPE_PESADO.multiplicadorDoDano, GOLPE_PESADO.alcance, GOLPE_PESADO.tremor, GOLPE_PESADO.lancamentoDoInimigo);
    lancarNoAr(posicao, GOLPE_PESADO.velocidadeDoLancamento); // decisão do dono: joga alto no ar
  }
  if (golpe.tempo >= GOLPE_PESADO.duracao) terminarGolpe(combate, jogador);
}

// Arma de 2 mãos: sai do ombro rápido para o golpe (ou tiro, ou recarga) e volta depois
// (a animação normal, em animarPersonagem, lê partes.pesoNoOmbro no próximo quadro).
// Recarga: toca a animação por cima de tudo, entrando e saindo suave.
function animarArmaNoOmbroEAsRecargas(combate, partes, segundosDesdeUltimoQuadro) {
  const estaUsandoAArma = Boolean(combate.golpe || combate.animacaoDeRecarga || combate.ataqueAereo);
  const rapidez = estaUsandoAArma ? RAPIDEZ_PARA_SAIR_DO_OMBRO : RAPIDEZ_PARA_VOLTAR_AO_OMBRO;
  combate.pesoNoOmbro += ((estaUsandoAArma ? 0 : 1) - combate.pesoNoOmbro) * (1 - Math.exp(-rapidez * segundosDesdeUltimoQuadro));
  if (partes) partes.pesoNoOmbro = combate.pesoNoOmbro;
  const recarga = combate.animacaoDeRecarga;
  if (!recarga) return;
  recarga.tempo += segundosDesdeUltimoQuadro;
  if (recarga.tempo >= recarga.duracao) {
    combate.animacaoDeRecarga = null;
    return;
  }
  const peso = Math.min(1, recarga.tempo / ENTRADA_DA_RECARGA, (recarga.duracao - recarga.tempo) / ENTRADA_DA_RECARGA);
  if (recarga.ehCanhao) aplicarPoseDeRecargaDoCanhao(partes, peso, recarga.tempo);
  else aplicarPoseDeRecargaDaPistola(partes, recarga.lado, peso, recarga.tempo);
}

// Mergulho: arma erguida enquanto desce rápido; ao pousar, pancada em área e um instante
// agachado com a arma no chão
function atualizarAtaqueAereo(combate, jogador, segundosDesdeUltimoQuadro, alvos) {
  const ataque = combate.ataqueAereo;
  const posicao = jogador.modelo.position;
  const partes = jogador.juntas;
  ataque.tempo += segundosDesdeUltimoQuadro;
  virarParaOAlvo(combate, jogador);
  if (ataque.tempoNoChao < 0) {
    if (estaNoAr(posicao)) {
      acelerarAQueda(posicao, ATAQUE_AEREO.velocidadeDoMergulho);
      aplicarPoseDeMergulho(partes, Math.min(1, ataque.tempo / ATAQUE_AEREO.levantada), 0);
      return;
    }
    ataque.tempoNoChao = 0;
    baterNoChao(combate, jogador, alvos, ataque);
  }
  ataque.tempoNoChao += segundosDesdeUltimoQuadro;
  const proporcao = ataque.tempoNoChao / ATAQUE_AEREO.duracaoDaBatida;
  // A pancada fica um instante e depois o corpo levanta
  const batida = proporcao < 0.35 ? 1 : Math.max(0, 1 - (proporcao - 0.35) / 0.65);
  aplicarPoseDeMergulho(partes, 0, batida);
  somarPoseAgachado(partes, 0.8 * batida);
  if (proporcao >= 1) {
    combate.ataqueAereo = null;
    combate.maoDaVez = ataque.lado === 'direita' ? 'esquerda' : 'direita';
  }
}

// Pousou do mergulho: acerta todo mundo em volta (mesmo andar), com o sorteio da stamina
function baterNoChao(combate, jogador, alvos, ataque) {
  const posicao = jogador.modelo.position;
  combate.aoPousarDoMergulho?.({ x: posicao.x, y: posicao.y, z: posicao.z });
  combate.pausaDeImpacto = ATAQUE_AEREO.pausaDeImpacto;
  const regras = TIPOS_DE_ARMA[ataque.arma.tipo];
  const atingidos = [];
  for (const alvo of alvos) {
    if (alvo.podeSerAcertado === false) continue;
    if (Math.abs(medirAlturaDoAlvo(alvo) - posicao.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) continue;
    if (Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) > ATAQUE_AEREO.raio + (alvo.raio || 0)) continue;
    atingidos.push(alvo);
  }
  const tipoDeDano = regras.tipoDeDano;
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  combate.aoImpactar?.({ x: posicao.x + frenteX * 0.6, z: posicao.z + frenteZ * 0.6, tremor: ATAQUE_AEREO.tremor, lado: ataque.lado, tipoDeDano: 'mergulho' });
  if (atingidos.length === 0) return;
  if (Math.random() > medirChanceDeAcerto(combate)) {
    combate.aoErrar?.(atingidos[0]);
    return;
  }
  const dano = Math.round(calcularDanoAtual(ataque.arma) * ATAQUE_AEREO.multiplicadorDoDano * (1 + combate.bonusDosItens.dano));
  const statusDaArma = regras.status || null;
  for (const alvo of atingidos) {
    // Empurra cada um para longe de onde caiu
    aplicarDanoNoAlvo(combate, alvo, dano, tipoDeDano, alvo.x - posicao.x || frenteX, alvo.z - posicao.z || frenteZ, statusDaArma);
  }
}

// Terminou: a outra mão fica com a vez (com arma de 2 mãos, o próximo golpe vem do outro lado)
function terminarGolpe(combate, jogador) {
  combate.maoDaVez = combate.golpe.lado === 'direita' ? 'esquerda' : 'direita';
  combate.golpe = null;
  if (!combate.temToqueGuardado) return;
  if (combate.temToqueGuardado !== 'pesado') comecarGolpe(combate, jogador);
  else if (estaNoAr(jogador.modelo.position)) atacarNoAr(combate, jogador);
  else comecarGolpePesado(combate, jogador);
}

// Tiro: o braço sobe apontando, dispara (coice), segura um instante e volta.
// A bala é lançada pela tela (aoAtirar) e acerta quando chegar (acertarTiro).
function atualizarTiro(combate, jogador, golpe, alvos) {
  // No começo do tiro escolhe o alvo: o travado, ou o da ajuda na mira, ou um ponto reto à frente
  if (!golpe.alvoDoTiro) {
    golpe.alvoDoTiro = combate.alvoTravado || acharAlvoNaFrente(jogador, alvos) || criarPontoNaFrente(jogador);
    virarParaOAlvo(combate, jogador);
  }
  const regras = TIPOS_DE_ARMA[golpe.arma.tipo];
  const duasMaos = regras.maos === 2;
  const lado = duasMaos ? 'direita' : golpe.lado; // o canhão fica na mão direita
  const mira = golpe.tempo < TIRO.mira ? golpe.tempo / TIRO.mira : 1 - Math.max(0, (golpe.tempo - TIRO.duracao * 0.7) / (TIRO.duracao * 0.3));
  const coice = golpe.tempo < TIRO.disparo ? 0 : Math.max(0, 1 - (golpe.tempo - TIRO.disparo) / 0.12);
  // Canhão: sai do ombro e atira abraçado (o coice empurra o canhão e o tronco para trás)
  if (golpe.arma.tipo === 'canhao') aplicarPoseDoCanhaoAbracado(jogador.juntas, mira, coice);
  else aplicarPoseDeTiro(jogador.juntas, lado, mira, coice, duasMaos);
  if (!golpe.jaAcertou && golpe.tempo >= TIRO.disparo) {
    golpe.jaAcertou = true;
    dispararTiro(combate, jogador, golpe.arma, lado, golpe.alvoDoTiro);
  }
  if (golpe.tempo >= TIRO.duracao) terminarGolpe(combate, jogador);
}

// Ajuda na mira: o inimigo mais perto num cone estreito à frente do personagem
function acharAlvoNaFrente(jogador, alvos) {
  const posicao = jogador.modelo.position;
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  const cossenoMinimo = Math.cos(ANGULO_DA_AJUDA_NA_MIRA);
  let maisPerto = null;
  let menorDistancia = ALCANCE_DO_TIRO_LIVRE;
  for (const alvo of alvos) {
    if (alvo.podeSerAcertado === false) continue;
    if (Math.abs(medirAlturaDoAlvo(alvo) - posicao.y) > DIFERENCA_DE_ALTURA_PARA_O_TIRO) continue;
    const distanciaX = alvo.x - posicao.x;
    const distanciaZ = alvo.z - posicao.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia > menorDistancia || distancia < 0.01) continue;
    if ((distanciaX * frenteX + distanciaZ * frenteZ) / distancia < cossenoMinimo) continue;
    maisPerto = alvo;
    menorDistancia = distancia;
  }
  return maisPerto;
}

// Sem ninguém na frente: a bala vai reto até o alcance e some (o canhão explode lá)
function criarPontoNaFrente(jogador) {
  const posicao = jogador.modelo.position;
  return {
    x: posicao.x + Math.sin(jogador.anguloDoCorpo) * ALCANCE_DO_TIRO_LIVRE,
    z: posicao.z + Math.cos(jogador.anguloDoCorpo) * ALCANCE_DO_TIRO_LIVRE,
    raio: 0,
    ehPonto: true,
  };
}

// Lança a bala na direção do alvo. O sorteio do acerto (stamina) é feito agora.
function dispararTiro(combate, jogador, arma, lado, alvo) {
  if (!alvo) return;
  const regras = TIPOS_DE_ARMA[arma.tipo];
  const posicao = jogador.modelo.position;
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  combate.aoAtirar?.({
    deX: posicao.x + frenteX * regras.tiro.distanciaDaBoca, deZ: posicao.z + frenteZ * regras.tiro.distanciaDaBoca,
    alvo, frenteX, frenteZ, lado,
    dano: Math.round(calcularDanoAtual(arma) * regras.tiro.dano * (1 + combate.bonusDosItens.dano)),
    tipoDeDano: regras.tiro.tipoDeDano,
    raioDaArea: regras.tiro.raioDaArea,
    velocidade: regras.tiro.velocidade,
    ehCanhao: regras.tiro.raioDaArea > 0,
    vaiAcertar: Math.random() <= medirChanceDeAcerto(combate),
  });
  combate.aoImpactar?.({ x: posicao.x + frenteX * 0.9, z: posicao.z + frenteZ * 0.9, tremor: regras.tiro.raioDaArea > 0 ? TIRO.tremorDoCanhao : TIRO.tremor, lado, tipoDeDano: 'disparo' });
}

// A bala chegou em (x, z): acerta o alvo (ou todos na área, no canhão)
export function acertarTiro(combate, tiro, alvos, x, z) {
  if (!tiro.vaiAcertar) {
    if (!tiro.alvo.ehPonto) combate.aoErrar?.(tiro.alvo);
    return;
  }
  if (tiro.raioDaArea <= 0) {
    if (tiro.alvo.ehPonto) return; // tiro no vazio
    if (tiro.alvo.podeSerAcertado !== false) aplicarDanoNoAlvo(combate, tiro.alvo, tiro.dano, tiro.tipoDeDano, tiro.frenteX, tiro.frenteZ);
  } else {
    for (const alvo of alvos) {
      if (alvo.podeSerAcertado === false) continue;
      if (Math.hypot(alvo.x - x, alvo.z - z) > tiro.raioDaArea + (alvo.raio || 0)) continue;
      aplicarDanoNoAlvo(combate, alvo, tiro.dano, tiro.tipoDeDano, alvo.x - x || tiro.frenteX, alvo.z - z || tiro.frenteZ);
    }
  }
  combate.aoImpactar?.({ x, z, tremor: tiro.raioDaArea > 0 ? TIRO.tremorDoCanhao : 0, lado: 'direita', tipoDeDano: tiro.tipoDeDano, ehDoTiro: true });
}

// Dano com o tipo (GDD 9.6): contundente empurra mais; cortante começa a sangrar.
// statusDaArma (GDD 9.5): arma feita de chefe passa o status dele (ex.: veneno).
function aplicarDanoNoAlvo(combate, alvo, dano, tipoDeDano, frenteX, frenteZ, statusDaArma = null) {
  const tamanho = Math.hypot(frenteX, frenteZ) || 1;
  alvo.receberGolpe(dano, frenteX / tamanho, frenteZ / tamanho, tipoDeDano === 'contundente' ? 1 : 0, tipoDeDano);
  if (tipoDeDano === 'cortante') {
    comecarDanoEmPulsos(combate, alvo, 'sangue', (dano * SANGRAMENTO.proporcaoDoDano) / SANGRAMENTO.pulsos, SANGRAMENTO.pulsos, SANGRAMENTO.intervalo);
  }
  if (statusDaArma) aplicarStatusNoAlvo(combate, alvo, statusDaArma, dano);
}

// Status no inimigo: paralisia trava ele um instante; fogo e veneno viram dano em pulsos
// (o total é uma fração do dano do golpe, ver status.js)
function aplicarStatusNoAlvo(combate, alvo, tipo, danoDoGolpe) {
  const regras = TIPOS_DE_STATUS[tipo];
  if (!regras || alvo.podeSerAcertado === false) return;
  if (tipo === 'paralisia') {
    alvo.paralisar?.(regras.duracao);
    return;
  }
  const pulsos = Math.max(1, Math.round(regras.duracao / regras.intervalo));
  comecarDanoEmPulsos(combate, alvo, tipo, (danoDoGolpe * regras.proporcaoDoGolpe) / pulsos, pulsos, regras.intervalo);
}

// Dano em pulsos (sangramento, veneno, fogo). O mesmo tipo no mesmo alvo não soma: renova.
function comecarDanoEmPulsos(combate, alvo, tipo, danoDoPulso, pulsos, intervalo) {
  if (!alvo.perderVida) return;
  const dano = Math.max(1, Math.round(danoDoPulso));
  const existente = combate.sangramentos.find((sangramento) => sangramento.alvo === alvo && sangramento.tipo === tipo);
  if (existente) {
    existente.dano = Math.max(existente.dano, dano);
    existente.pulsosQueFaltam = pulsos;
    return;
  }
  combate.sangramentos.push({ alvo, tipo, dano, pulsosQueFaltam: pulsos, intervalo, tempo: 0 });
}

// Pulsos de dano nos inimigos: um a cada intervalo, até acabar ou o alvo cair
function atualizarSangramentos(combate, segundosDesdeUltimoQuadro) {
  for (let i = combate.sangramentos.length - 1; i >= 0; i--) {
    const sangramento = combate.sangramentos[i];
    sangramento.tempo += segundosDesdeUltimoQuadro;
    if (sangramento.tempo < sangramento.intervalo) continue;
    sangramento.tempo -= sangramento.intervalo;
    sangramento.pulsosQueFaltam -= 1;
    if (sangramento.alvo.podeSerAcertado !== false) sangramento.alvo.perderVida(sangramento.dano, sangramento.tipo);
    if (sangramento.pulsosQueFaltam <= 0 || sangramento.alvo.podeSerAcertado === false) combate.sangramentos.splice(i, 1);
  }
}

// Pulso de fogo ou veneno no jogador (o veneno diminui com a Erva medicinal do prato)
function sofrerPulsoDeStatus(combate, tipo, dano) {
  const danoReal = tipo === 'veneno' ? Math.round(dano * combate.venenoRecebido) : dano;
  if (danoReal <= 0) return;
  combate.vida = Math.max(0, combate.vida - danoReal);
  combate.aoSofrerStatus?.(tipo, danoReal);
}

function moverPara(posicao, direcaoX, direcaoZ, distancia, limiteDoMapa, obstaculos) {
  posicao.x += direcaoX * distancia;
  posicao.z += direcaoZ * distancia;
  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
}

// No momento do impacto: acha quem está na frente; sorteia se acerta (pela stamina).
// tipoDoMovimento: tipo de dano do movimento da sequência (estocada = perfurante), se houver.
// multiplicadorDoDano, alcance e tremor: o ataque pesado bate mais forte e mais longe
// lancamento: velocidade para cima dos inimigos atingidos (ataque pesado); 0 = não lança
function acertarOuErrar(combate, jogador, alvos, arma, tipoDoMovimento, multiplicadorDoDano = 1, alcance = GOLPE.alcance, tremor = GOLPE.tremor, lancamento = 0) {
  const tipoDeDano = tipoDoMovimento || TIPOS_DE_ARMA[arma.tipo].tipoDeDano;
  const posicao = jogador.modelo.position;
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  const atingidos = [];
  for (const alvo of alvos) {
    if (alvo.podeSerAcertado === false) continue; // caído ou esperando para voltar
    // Um em cima do planalto e o outro embaixo (ou um no ar): o golpe não alcança
    if (Math.abs(medirAlturaDoAlvo(alvo) - posicao.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) continue;
    const distanciaX = alvo.x - posicao.x;
    const distanciaZ = alvo.z - posicao.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia > alcance + (alvo.raio || 0)) continue;
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (cossenoDoAngulo >= Math.cos(ANGULO_DO_GOLPE)) atingidos.push(alvo);
  }
  if (atingidos.length === 0) return; // golpe no ar: nada a mostrar

  // Stamina baixa: o golpe pode errar (um sorteio por golpe)
  if (Math.random() > medirChanceDeAcerto(combate)) {
    combate.aoErrar?.(atingidos[0]);
    return;
  }
  const danoComBuff = Math.round(calcularDanoAtual(arma) * multiplicadorDoDano * (1 + combate.bonusDosItens.dano));
  const statusDaArma = TIPOS_DE_ARMA[arma.tipo].status || null;
  for (const alvo of atingidos) {
    aplicarDanoNoAlvo(combate, alvo, danoComBuff, tipoDeDano, frenteX, frenteZ, statusDaArma);
    // Pesado: joga o inimigo para o alto. Leve num inimigo no ar: quica e continua lá em cima.
    if (lancamento > 0) alvo.lancarParaCima?.(lancamento);
    else if (alvo.estaNoAr?.()) alvo.lancarParaCima?.(VELOCIDADE_DO_QUIQUE_DO_INIMIGO);
  }
  combate.pausaDeImpacto = GOLPE.pausaDeImpacto;
  combate.aoImpactar?.({ x: posicao.x + frenteX * 0.9, z: posicao.z + frenteZ * 0.9, tremor: tremor * (tipoDeDano === 'contundente' ? 2 : 1), lado: combate.golpe?.lado, tipoDeDano });
}
