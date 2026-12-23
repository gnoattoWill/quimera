// Combate do jogador (GDD 5.2 e 9):
// - Nas missões o jogador está sempre no modo de ataque (não há modo normal nem troca de modo).
// - Combos (versão 0.20.22, decisão do dono; GDD 9.2): TOQUE = F. A sequência escolhe o próximo
//   passo na tabela COMBOS (armas.js), cada um com a sua animação (preparo, golpe, recuperação),
//   dano, alcance e passinho para a frente. Segurar não ataca mais (versão 0.20.44).
//   - Janela: o próximo toque precisa vir durante o golpe ou até JANELA_DO_COMBO depois dele;
//     senão o combo volta ao começo. Um toque durante o golpe fica guardado e sai no fim dele.
//   - O dano sai no instante do golpe (quando a lâmina passa), não no começo.
//   - Finalizadores: dano, pausa e tremor maiores, pose segurada e recuperação longa (parado).
//   - Golpeando, o personagem não anda nem vira; entre os golpes o joystick vira o corpo.
// - Gesto: deslizar para cima PULA (só no chão). O mergulho e o lançador saíram na versão 1.0.76.
// - Sem tipos de dano, fraquezas, sequência de golpes nem armas de fogo (saíram na versão
//   0.20.21, decisão do dono): todo golpe tira o dano normal da arma.
// - Sem contador de combo (saiu na versão 0.20.62, decisão do dono): o dano não sobe com os
//   acertos seguidos; a tela mostra o dano de cada golpe (telaDeMissao.js).
// - Sem stamina (decisão do dono, versão 0.19.19): todo golpe que pega alguém acerta.
// - Arma de 2 mãos fica apoiada no ombro e só sai dele durante o golpe.
// - No ar (decisão do dono): o toque faz o golpe e o personagem cai como os mobs. Acertando um
//   inimigo que está no ar, ele quica e fica no alto, e o jogador no ar quica junto.
// - Bicho capturado (versão 0.20.70, decisão do dono): o jogador dá um tapa num mob tonto para
//   capturá-lo e os toques usam o ataque dele (mobPego.js). O combo é só o do peixe, que bate como
//   o Espadão (escondido).
// - Estrelinhas (versão 1.0.6, decisão do dono; no lugar da vida): cada golpe levado acende uma
//   estrela na cabeça; com 3 o jogador desmaia. Sem apanhar, uma some a cada 2 s.
// - Impacto: passo para a frente, pausa de impacto (o jogo congela um instante) e tremor.
import {
  aplicarPoseDoCombo, somarPoseDeGuarda, aplicarPoseDeCambalhota,
} from './animacaoDoPersonagem.js';
import { manterDentroDoMapa } from './jogador.js';
import {
  TIPOS_DE_ARMA, calcularDanoAtual, obterListaDeCombos, acharPassoDoCombo,
} from './armas.js';
import { obterAlturaDoChao, DIFERENCA_DE_ALTURA_PARA_ACERTAR, estaNoAr, lancarNoAr } from './terreno.js';
import { usarMobPego, soltarMobPego, medirMultiplicadorDoMobPego } from './mobPego.js';
import { medirRitmoDoAtaque } from './poderesDasRoupas.js';
import { levarUmGolpe, GOLPES_PARA_DERROTAR_JOGADOR } from './estrelinhas.js';

// ===== Valores para ajustar testando =====
// Vida em golpes (versão 1.0.6): "vida" = golpes que ainda faltam. Desde a versão 1.0.22 (pedido
// do dono) ela aparece numa barra de vida na tela; com GOLPES_PARA_DERROTAR_JOGADOR (10 desde a
// versão 1.0.27) golpes ele perde. A vida só volta comendo banana (versão 1.0.24).
// A cura por ataque (1 ponto de vida por ataque que acertava, versão 0.20.15) saiu na versão 0.20.59 (decisão do dono)
const DURACAO_DO_ATORDOAMENTO_DO_JOGADOR = 1.2; // segundos parado (golpe forte de chefe; versão 0.20.59)
// ========================================

// Arma de 2 mãos no ombro: quão rápido sai dele (golpe) e volta (depois do golpe)
const RAPIDEZ_PARA_SAIR_DO_OMBRO = 40;
const RAPIDEZ_PARA_VOLTAR_AO_OMBRO = 9;

// Combos: os números de cada golpe ficam na tabela COMBOS (armas.js)
// Rapidez dos golpes em relação aos tempos da tabela COMBOS. Era 1,35 (versão 0.20.28); na
// versão 0.20.63 (decisão do dono) os golpes ficaram mais lentos: os tempos da tabela, sem pressa
const RAPIDEZ_DOS_GOLPES = 1;
export const JANELA_DO_COMBO = 0.35; // segundos depois do golpe para o próximo toque continuar o combo
const POSE_SEGURADA_NO_FINAL = 0.22; // segundos com a pose final parada nos finalizadores
const POSE_SEGURADA_NORMAL = 0.03;
const ANGULO_DO_GOLPE = (80 * Math.PI) / 180; // área 'leque': 80° para cada lado = 160° na frente (versão 0.20.20)

// Atacando no ar (golpe fraco ou forte): cai no máximo a esta velocidade (bem devagar)
// Atacando no ar o jogador cai como os mobs (versão 0.20.46, decisão do dono): sem flutuar.
// Para o combo no ar continuar, quando um golpe faz um mob no ar quicar, o jogador no ar quica
// junto, com a mesma velocidade (VELOCIDADE_DO_QUIQUE_DO_INIMIGO). (Antes caía a 1,2 m/s por 0,4 s.)
// Golpe leve num inimigo que está no ar: ele quica para cima e continua lá
const VELOCIDADE_DO_QUIQUE_DO_INIMIGO = 4.7; // (×1,34 com a gravidade 25 da versão 0.20.49)

// Pulo (deslizar para cima)
const VELOCIDADE_DO_PULO = 10.4; // m/s para cima: sobe ~2,2 m com a gravidade do terreno.js (25)

// Ao levar dano: empurrão e um tempinho sem levar dano de novo
const DISTANCIA_DO_EMPURRAO = 1.6;
const DURACAO_DO_EMPURRAO = 0.25;
// Golpe de chefe (versão 0.20.16, decisão do dono): lança o personagem para longe e um
// pouco para cima; o joystick espera até o fim do voo
const DISTANCIA_DO_LANCAMENTO_PELO_CHEFE = 5.5;
const DURACAO_DO_LANCAMENTO_PELO_CHEFE = 0.55;
const VELOCIDADE_PARA_CIMA_NO_LANCAMENTO = 6.7; // m/s: sobe ~0,9 m
const TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO = 1.3; // (1,0 até a versão 1.0.36) // (sem piscar desde a versão 0.20.48)
// Jogado longe pelo chefe (versão 0.20.48, decisão do dono): dá uma cambalhota para trás no ar,
// de frente para quem bateu
const DURACAO_DA_CAMBALHOTA_PARA_TRAS = 0.65; // segundos (o voo dura ~0,7 s)
const SUAVIDADE_DA_GUARDA = 10;
// Imobilizado (versão 1.0.15): saiu de vez na versão 1.0.27 (a explosão do bicho também não
// imobiliza mais); o campo tempoImobilizado ficou, sempre 0.

export function criarEstadoDeCombate() {
  return {
    estaEmModoDeAtaque: true, // nas missões é sempre modo de ataque (só o desmaio desliga)
    pesoDaGuarda: 0,
    vida: GOLPES_PARA_DERROTAR_JOGADOR, // golpes que ainda faltam para desmaiar
    vidaMaxima: GOLPES_PARA_DERROTAR_JOGADOR,
    tempoSemApanhar: 0, // segundos desde o último golpe (as estrelinhas somem aos poucos)
    // Arma de cada mão (objetos do save)
    maos: { direita: { arma: null }, esquerda: { arma: null } },
    maoDaVez: 'direita',
    golpe: null, // { passo (linha de COMBOS), lado, arma, tempo, jaAcertou, angulo }
    sequenciaDoCombo: '', // entradas do combo até agora (ex.: 'FF'); '' = começo
    tempoDesdeOGolpe: 99, // segundos desde o fim do último golpe (janela do combo)
    alvoDaMira: null, // mira automática: alvo bem perto (quem chama escolhe; o golpe sai na direção dele)
    pesoNoOmbro: 1, // arma de 2 mãos: 1 = apoiada no ombro; 0 = na frente (golpe)
    temToqueGuardado: false, // 'F' guardado para sair quando o golpe atual terminar
    empurrao: null,
    tempoDaCambalhotaParaTras: -1, // segundos desde que foi jogado longe (-1 = sem cambalhota)
    duracaoDaCambalhota: 0, // segundos da cambalhota (menor quando o golpe é mais fraco)
    tempoSemDano: 0,
    tempoAtordoado: 0, // > 0: atordoado (estrelinhas na cabeça), sem andar nem atacar
    tempoImobilizado: 0, // > 0: imobilizado (3 estrelas ou explosão; versão 1.0.15): outro golpe perde
    perdeu: false, // levou um golpe imobilizado: a tela começa o "você perdeu"
    pausaDeImpacto: 0, // > 0: o jogo fica congelado (quem chama controla)
    aoImpactar: null, // ({ tremor }) => efeitos do acerto (quem chama coloca)
    mobPego: null, // bicho capturado (mobPego.js, versão 0.20.70)
    // Bicho de roupa (versão 1.0.72, bichoDeRoupa.js e poderesDasRoupas.js)
    bichoVestido: null, // { mob, golpesUsados, tempo, jaVirouRoupa }
    esperaDaRoupa: null, // segundos até ela ir para a mão vazia
    esperaDasPincas: 0, // segundos até o caranguejo segurar outro golpe
    esperaDaSegundaPinca: 0, // a do caranguejo raro (versão 1.0.73)
    golpesParaORaio: 0, // água-viva
    alvoDoRaio: null, // o raio sai no próximo quadro
    golpeDeFora: false, // o golpe de agora não é do bicho da mão
    tapa: null, // { tempo, angulo, esticada, jaGolpeou } durante o tapa de mão aberta (tapa.js)
    arremessoNoMar: null, // segundos da pose de jogar o bicho no mar (mobPego.js, versão 1.0.12)
    inimigos: [], // mobs e chefes (a tela coloca): para onde vai o ataque do mob pego
    objetosDestrutiveis: [], // pedras e coqueiros (a tela coloca; versão 1.0.18): o tapa também bate neles
  };
}

// Velocidade de andar agora: parado golpeando (o golpe tem o próprio passinho)
export function medirMultiplicadorDeVelocidade(combate) {
  if (combate.golpe) return 0;
  return 1;
}

// Começo da missão: as armas de cada mão (do save). Arma de 2 mãos vem nos dois lados.
export function equiparArmasNoCombate(combate, armasEquipadas) {
  combate.maos.direita.arma = armasEquipadas.direita;
  combate.maos.esquerda.arma = armasEquipadas.esquerda;
  combate.pesoNoOmbro = 1;
}

// Toque rápido = F (GDD 5.2)
// Com um mob na mão (versão 0.20.69), o toque usa o ataque dele (mobPego.js)
export function tentarAtacar(combate, jogador) {
  if (combate.mobPego && usarMobPego(combate, jogador)) return;
  receberEntradaDoCombo(combate, jogador, 'F');
}

// Golpeando: guarda a entrada para sair no fim do golpe. Parado: começa o passo na hora.
function receberEntradaDoCombo(combate, jogador, entrada) {
  if (!combate.estaEmModoDeAtaque || combate.tempoAtordoado > 0) return; // atordoado não ataca
  if (combate.golpe) {
    combate.temToqueGuardado = entrada;
    return;
  }
  comecarPassoDoCombo(combate, jogador, entrada);
}

// Interrompe o combo (pulo, dano): o próximo golpe começa do zero
function interromperCombo(combate) {
  combate.golpe = null;
  combate.temToqueGuardado = false;
  combate.sequenciaDoCombo = '';
}

// Deslizar para cima: pulo (só com os pés no chão). Devolve true se pulou.
// O pulo tem PRIORIDADE (versão 0.20.63, decisão do dono): corta na hora qualquer golpe, em
// qualquer parte dele (preparo, corte ou volta).
export function tentarPular(combate, jogador) {
  if (combate.empurrao || combate.tempoAtordoado > 0) return false;
  if (estaNoAr(jogador.modelo.position)) return false;
  interromperCombo(combate); // pular corta o golpe e o combo
  lancarNoAr(jogador.modelo.position, VELOCIDADE_DO_PULO);
  return true;
}

// Começa o próximo passo do combo com a entrada ('F'). Quem escolhe a lista é a arma da
// mão direita; a mão do passo bate com a própria arma (dano e velocidade dela).
function comecarPassoDoCombo(combate, jogador, entrada) {
  combate.temToqueGuardado = false;
  if (combate.mobPego) combate.mobPego.usoJaContou = false; // peixe: cada golpe é um ataque (versão 1.0.14)
  const armaDaDireita = combate.maos.direita.arma;
  const lista = obterListaDeCombos(armaDaDireita, estaNoAr(jogador.modelo.position));
  const sequenciaAtual = combate.tempoDesdeOGolpe <= JANELA_DO_COMBO ? combate.sequenciaDoCombo : '';
  const passo = acharPassoDoCombo(lista, sequenciaAtual, entrada);
  if (!passo) return;
  combate.sequenciaDoCombo = passo.ehFinal ? '' : passo.sequencia;
  let lado = passo.mao === 'esquerda' ? 'esquerda' : 'direita';
  if (passo.mao === 'daVez') {
    lado = combate.maoDaVez;
    combate.maoDaVez = lado === 'direita' ? 'esquerda' : 'direita';
  }
  if (TIPOS_DE_ARMA[armaDaDireita.tipo].maos === 2) lado = 'direita'; // arma de 2 mãos fica na direita
  const arma = lado === 'esquerda' ? combate.maos.esquerda.arma : armaDaDireita;
  // Mirando (alvo perto): o golpe sai direto na direção do alvo, mesmo que o corpo ainda esteja virando
  const alvo = combate.alvoDaMira;
  const posicao = jogador.modelo.position;
  if (alvo && Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) > 0.01) jogador.anguloDoCorpo = Math.atan2(alvo.x - posicao.x, alvo.z - posicao.z);
  combate.golpe = { passo, lado, arma, tempo: 0, jaAcertou: false, angulo: jogador.anguloDoCorpo };
}

// Altura dos pés do alvo: a do corpo (pode estar no ar, lançado) ou a do chão
function medirAlturaDoAlvo(alvo) {
  return alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z);
}

// O golpe dado com os pés em alturaDoJogador alcança o alvo? Um em cima do planalto e o outro
// embaixo (ou um no ar) não se alcançam. alturaAMaisDoAlvo (chefes, versão 0.20.49): o corpo é
// alto, então o golpe pega também com o jogador pulando na altura do corpo dele.
export function estaNaAlturaDoGolpe(alvo, alturaDoJogador) {
  const diferenca = alturaDoJogador - medirAlturaDoAlvo(alvo);
  return diferenca >= -DIFERENCA_DE_ALTURA_PARA_ACERTAR && diferenca <= DIFERENCA_DE_ALTURA_PARA_ACERTAR + (alvo.alturaAMaisDoAlvo || 0);
}

// ---------- Dano no jogador ----------

// Golpe no jogador vindo de "origem": ganha uma estrelinha e é empurrado para longe.
// O "dano" das fichas não importa mais (versão 1.0.6): todo golpe vale uma estrela.
// Devolve true se acertou (false se estava no tempinho sem dano).
// emSequencia: golpe seguido do mesmo ataque (garra rápida): acerta mesmo no tempo sem dano
// lancaLonge: golpe de chefe, que joga o personagem longe (senão, o empurrãozinho de sempre).
// Também pode ser um número: a fração da força do chefe (os golpes dos mobs usam 0,5, versão 0.20.67).
// atordoa (versão 0.20.59): golpe forte de chefe; o jogador fica parado um tempo depois de cair
// golpes: quanto da barra o acerto tira (versão 1.0.30: mobs 2, chefe 3; antes sempre 1)
// ehArranhao (versão 1.0.36): um projétil não faz largar o bicho da mão
export function causarDanoNoJogador(combate, jogador, dano, origemX, origemZ, emSequencia = false, lancaLonge = false, atordoa = false, golpes = 1, ehArranhao = false) {
  if (combate.tempoSemDano > 0 && !emSequencia) return false;
  // Versão 1.0.22 (pedido do dono): barra de vida de 5 golpes. Zerou, perde (a tela vê "perdeu":
  // o voo para o mar e "VOCÊ PERDEU", como antes). Imobilizado (bicho explodiu) só apanha normal.
  if (levarUmGolpe(combate, golpes)) combate.perdeu = true;
  combate.tempoSemDano = TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO + (combate.protecaoAMais || 0); // melhoria Casca grossa
  const distanciaX = jogador.modelo.position.x - origemX;
  const distanciaZ = jogador.modelo.position.z - origemZ;
  const distancia = Math.hypot(distanciaX, distanciaZ) || 1;
  // Força do lançamento: 1 = chefe. Menor: voa mais perto e mais baixo (a altura e o tempo no ar
  // crescem com a raiz da força, como num pulo de verdade)
  const forca = lancaLonge === true ? 1 : Number(lancaLonge) || 0;
  const raizDaForca = Math.sqrt(forca);
  combate.empurrao = {
    direcaoX: distanciaX / distancia, direcaoZ: distanciaZ / distancia, tempo: 0,
    distancia: forca > 0 ? DISTANCIA_DO_LANCAMENTO_PELO_CHEFE * forca : DISTANCIA_DO_EMPURRAO,
    duracao: forca > 0 ? DURACAO_DO_LANCAMENTO_PELO_CHEFE * raizDaForca : DURACAO_DO_EMPURRAO,
  };
  if (forca > 0) {
    lancarNoAr(jogador.modelo.position, VELOCIDADE_PARA_CIMA_NO_LANCAMENTO * raizDaForca);
    combate.duracaoDaCambalhota = DURACAO_DA_CAMBALHOTA_PARA_TRAS * raizDaForca;
    // Vira de frente para quem bateu: assim voa de costas e a cambalhota é para trás
    jogador.anguloDoCorpo = Math.atan2(-distanciaX, -distanciaZ);
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    combate.tempoDaCambalhotaParaTras = 0;
  }
  interromperCombo(combate);
  if (!ehArranhao || combate.perdeu) soltarMobPego(combate, jogador); // apanhou: perde o bicho, que cai atordoado (versão 0.20.70)
  if (atordoa) {
    // Conta depois do voo do lançamento; enquanto isso não leva outro golpe
    combate.tempoAtordoado = (forca > 0 ? DURACAO_DO_LANCAMENTO_PELO_CHEFE * raizDaForca : 0) + DURACAO_DO_ATORDOAMENTO_DO_JOGADOR;
    combate.tempoSemDano = Math.max(combate.tempoSemDano, combate.tempoAtordoado);
  }
  return true;
}


// ---------- A cada quadro ----------

// Chamado a cada quadro DEPOIS de moverJogador (que já fez a animação normal).
// alvos: lista de { x, z, raio, receberGolpe(dano, frenteX, frenteZ, forca), podeSerAcertado }.
export function atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos) {
  const partes = jogador.juntas;
  const posicao = jogador.modelo.position;
  combate.tempoSemDano = Math.max(0, combate.tempoSemDano - segundosDesdeUltimoQuadro);
  combate.tempoAtordoado = Math.max(0, combate.tempoAtordoado - segundosDesdeUltimoQuadro);
  if (combate.tempoImobilizado > 0 && !combate.perdeu) {
    combate.tempoImobilizado = Math.max(0, combate.tempoImobilizado - segundosDesdeUltimoQuadro);
  }

  if (!combate.golpe) combate.tempoDesdeOGolpe += segundosDesdeUltimoQuadro;

  // Guarda relaxada no modo de ataque: armas prontas
  const fracaoDaGuarda = 1 - Math.exp(-SUAVIDADE_DA_GUARDA * segundosDesdeUltimoQuadro);
  // No ar não há guarda (versão 0.20.48): a pose do pulo aparece inteira
  const querGuarda = combate.estaEmModoDeAtaque && !estaNoAr(posicao);
  combate.pesoDaGuarda += ((querGuarda ? 1 : 0) - combate.pesoDaGuarda) * fracaoDaGuarda;
  somarPoseDeGuarda(partes, combate.pesoDaGuarda);
  animarArmaNoOmbro(combate, partes, segundosDesdeUltimoQuadro);

  // Empurrão depois de levar dano
  if (combate.empurrao) {
    const empurrao = combate.empurrao;
    empurrao.tempo += segundosDesdeUltimoQuadro;
    // O voo desacelera no fim (mais rápido no começo, como uma pancada)
    const velocidade = (empurrao.distancia / empurrao.duracao) * 2 * (1 - Math.min(1, empurrao.tempo / empurrao.duracao));
    moverPara(posicao, empurrao.direcaoX, empurrao.direcaoZ, velocidade * segundosDesdeUltimoQuadro, limiteDoMapa, obstaculos);
    if (empurrao.tempo >= empurrao.duracao) combate.empurrao = null;
  }
  // Cambalhota para trás de quem foi jogado longe (acaba ao golpear)
  if (combate.tempoDaCambalhotaParaTras >= 0) {
    combate.tempoDaCambalhotaParaTras += segundosDesdeUltimoQuadro;
    const progresso = combate.tempoDaCambalhotaParaTras / (combate.duracaoDaCambalhota || DURACAO_DA_CAMBALHOTA_PARA_TRAS);
    if (progresso >= 1 || combate.golpe) combate.tempoDaCambalhotaParaTras = -1;
    else aplicarPoseDeCambalhota(partes, progresso, -1, 0);
  }

  if (!combate.golpe) return;

  atualizarPassoDoCombo(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos);
}

// Um passo do combo: preparo (a arma recua) → golpe (passinho à frente; o dano sai no fim) →
// recuperação (no finalizador a pose fica parada um instante antes de voltar)
function atualizarPassoDoCombo(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos) {
  const golpe = combate.golpe;
  const passo = golpe.passo;
  const posicao = jogador.modelo.position;
  // Armas pesadas (lentidaoDoGolpe) golpeiam mais devagar: o tempo do golpe anda mais devagar
  const segundosDoGolpe = segundosDesdeUltimoQuadro * medirRitmoDoAtaque(combate) * RAPIDEZ_DOS_GOLPES / (TIPOS_DE_ARMA[golpe.arma.tipo].lentidaoDoGolpe ?? 1);
  golpe.tempo += segundosDoGolpe;
  // Golpeando, o corpo não vira (o joystick vira entre um golpe e outro)
  jogador.anguloDoCorpo = golpe.angulo;
  jogador.modelo.rotation.y = golpe.angulo;

  let recuo;
  let extensao;
  let progresso; // 0 a 1 durante o golpe (ex.: quanto do giro do pião já foi)
  if (golpe.tempo < passo.preparo) {
    const proporcao = golpe.tempo / passo.preparo;
    recuo = proporcao * proporcao * (3 - 2 * proporcao); // sai e chega devagar
    extensao = 0;
    progresso = 0;
  } else if (golpe.tempo < passo.golpe) {
    progresso = (golpe.tempo - passo.preparo) / (passo.golpe - passo.preparo);
    // Curva do golpe (versão 0.20.45, decisão do dono: mais quadros no final): a lâmina sai
    // rápido e desacelera chegando ao fim do corte, que fica mais tempo na tela
    // Versão 0.20.46 (decisão do dono): curva mais exagerada; quase todo o caminho sai logo no
    // começo e o resto vai bem devagar até o fim do corte
    const falta = 1 - progresso;
    extensao = 1 - falta * falta * falta * falta * falta;
    recuo = 1 - extensao;
    const distancia = (passo.avanco / (passo.golpe - passo.preparo)) * segundosDoGolpe;
    moverPara(posicao, Math.sin(golpe.angulo), Math.cos(golpe.angulo), distancia, limiteDoMapa, obstaculos);
  } else {
    const poseSegurada = passo.poseSegurada ?? (passo.ehFinal ? POSE_SEGURADA_NO_FINAL : POSE_SEGURADA_NORMAL);
    const volta = Math.max(0, (golpe.tempo - passo.golpe - poseSegurada) / Math.max(0.01, passo.duracao - passo.golpe - poseSegurada));
    recuo = 0;
    extensao = 1 - volta * volta;
    progresso = 1;
  }
  const ehDeDuasMaos = TIPOS_DE_ARMA[golpe.arma.tipo].maos === 2;
  aplicarPoseDoCombo(jogador.juntas, passo.animacao, golpe.lado, recuo, extensao, progresso, ehDeDuasMaos);

  if (!golpe.jaAcertou && golpe.tempo >= passo.golpe) {
    golpe.jaAcertou = true;
    acertarOuErrar(combate, jogador, alvos, passo.mao === 'duas' ? combate.maos.direita.arma : golpe.arma, passo);
  }
  // Responsivo (versão 0.20.29, decisão do dono): com o próximo toque guardado, o golpe não espera
  // a volta da pose. Sem espera (versão 0.20.46, decisão do dono): o próximo passo sai logo no
  // instante do acerto, sem a pose parada (antes esperava a pose segurada do passo)
  if (golpe.tempo >= passo.duracao || (combate.temToqueGuardado && golpe.jaAcertou)) terminarGolpe(combate, jogador);
}

// Depois do acerto e da pose parada: falta só a volta da pose (pode ser cortada)
function estaNaRecuperacao(golpe) {
  const passo = golpe.passo;
  const poseSegurada = passo.poseSegurada ?? (passo.ehFinal ? POSE_SEGURADA_NO_FINAL : POSE_SEGURADA_NORMAL);
  return golpe.jaAcertou && golpe.tempo >= passo.golpe + poseSegurada;
}

// Joystick na volta do golpe: para o golpe e já sai andando.
// O combo continua valendo (a janela do combo conta a partir daqui).
export function cortarRecuperacaoParaAndar(combate, querAndar) {
  if (!querAndar) return;
  if (combate.golpe && !combate.temToqueGuardado && estaNaRecuperacao(combate.golpe)) {
    combate.golpe = null;
    combate.tempoDesdeOGolpe = 0;
  }
}

// Arma de 2 mãos: sai do ombro rápido para o golpe e volta depois
// (a animação normal, em animarPersonagem, lê partes.pesoNoOmbro no próximo quadro)
function animarArmaNoOmbro(combate, partes, segundosDesdeUltimoQuadro) {
  const estaUsandoAArma = Boolean(combate.golpe);
  const rapidez = estaUsandoAArma ? RAPIDEZ_PARA_SAIR_DO_OMBRO : RAPIDEZ_PARA_VOLTAR_AO_OMBRO;
  combate.pesoNoOmbro += ((estaUsandoAArma ? 0 : 1) - combate.pesoNoOmbro) * (1 - Math.exp(-rapidez * segundosDesdeUltimoQuadro));
  if (partes) partes.pesoNoOmbro = combate.pesoNoOmbro;
}

// Terminou o passo: abre a janela do combo e solta o toque guardado, se houver
function terminarGolpe(combate, jogador) {
  combate.golpe = null;
  combate.tempoDesdeOGolpe = 0;
  const guardado = combate.temToqueGuardado;
  if (guardado) comecarPassoDoCombo(combate, jogador, guardado);
}

// Dano no alvo
function aplicarDanoNoAlvo(alvo, dano, frenteX, frenteZ) {
  const tamanho = Math.hypot(frenteX, frenteZ) || 1;
  alvo.receberGolpe(dano, frenteX / tamanho, frenteZ / tamanho);
}

function moverPara(posicao, direcaoX, direcaoZ, distancia, limiteDoMapa, obstaculos) {
  posicao.x += direcaoX * distancia;
  posicao.z += direcaoZ * distancia;
  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
}

// No instante do golpe: acha quem está na área do passo (leque na frente ou volta inteira)
// e acerta todos, com o multiplicador, a pausa e o tremor do passo.
function acertarOuErrar(combate, jogador, alvos, arma, passo) {
  const alcance = passo.alcance;
  const posicao = jogador.modelo.position;
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  const atingidos = [];
  for (const alvo of alvos) {
    if (alvo.podeSerAcertado === false) continue; // caído ou esperando para voltar
    // Um em cima do planalto e o outro embaixo (ou um no ar): o golpe não alcança
    if (!estaNaAlturaDoGolpe(alvo, posicao.y)) continue;
    const distanciaX = alvo.x - posicao.x;
    const distanciaZ = alvo.z - posicao.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia > alcance + (alvo.raio || 0)) continue;
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (passo.area === 'volta' || cossenoDoAngulo >= Math.cos(ANGULO_DO_GOLPE)) atingidos.push(alvo);
  }
  if (atingidos.length === 0) return; // golpe no ar: nada a mostrar

  // Peixe na mão (era a seriema até a versão 1.0.16): bate mais forte que a arma
  const danoComBuff = Math.round(calcularDanoAtual(arma) * passo.multiplicador * medirMultiplicadorDoMobPego(combate));
  let quicouAlguem = false;
  for (const alvo of atingidos) {
    aplicarDanoNoAlvo(alvo, danoComBuff, frenteX, frenteZ);
    // Inimigo que está no ar: quica e continua lá em cima
    if (alvo.estaNoAr?.() && alvo.lancarParaCima) {
      alvo.lancarParaCima(VELOCIDADE_DO_QUIQUE_DO_INIMIGO);
      quicouAlguem = true;
    }
  }
  // O jogador no ar quica junto com o mob (os dois caem igual e continuam juntos lá em cima)
  if (quicouAlguem && estaNoAr(posicao)) lancarNoAr(posicao, VELOCIDADE_DO_QUIQUE_DO_INIMIGO);
  combate.pausaDeImpacto = passo.pausa;
  combate.aoImpactar?.({ tremor: passo.tremor });
}
