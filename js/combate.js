// Combate do jogador (GDD 5.2 e 9):
// - Nas missões o jogador está sempre no modo de ataque (não há modo normal nem troca de modo).
// - 4 golpes e um giro que espalha o golpe do bicho da mão (versão 1.1.37, pedido do dono; golpeEspalhado.js), e volta ao golpe 1.
// - Combos (versão 0.20.22, decisão do dono; GDD 9.2): TOQUE = F. A sequência escolhe o próximo
//   passo na tabela COMBOS (combos.js), cada um com a sua animação (preparo, golpe, recuperação),
//   dano, alcance e passinho para a frente. Segurar não ataca mais (versão 0.20.44).
//   - Janela: o próximo toque precisa vir durante o golpe ou até JANELA_DO_COMBO depois dele;
//     senão o combo volta ao começo. Um toque durante o golpe fica guardado e sai no fim dele.
//   - O dano sai no instante do golpe (quando a lâmina passa), não no começo.
//   - Golpeando, o personagem anda mais devagar (versão 1.1.3) e não vira; cada golpe novo sai para
//     onde o joystick aponta.
// - Gesto: deslizar para cima PULA (só no chão). Num golpe que acertou, ou até TEMPO_PARA_LANCAR depois, começa o COMBO
//   NO AR (versão 1.1.26, pedido do dono; comboNoAr.js): os bichos sobem com o jogador; o chefe, não.
// - Gesto: deslizar para baixo no ar, com um peixe na mão, MERGULHA (versão 1.1.31, pedido do dono): desce de cabeça e, no
//   chão, acerta todos em volta e espalha o golpe do bicho. No chão, o mesmo gesto joga o peixe (telaDeMissao.js).
// - Sem tipos de dano, fraquezas, sequência de golpes nem armas de fogo (saíram na versão
//   0.20.21, decisão do dono): todo golpe tira o mesmo dano.
// - Sem contador de combo (saiu na versão 0.20.62, decisão do dono): o dano não sobe com os
//   acertos seguidos; a tela mostra o dano de cada golpe (telaDeMissao.js).
// - Sem stamina (decisão do dono, versão 0.19.19): todo golpe que pega alguém acerta.
// - O peixe na mão fica apoiado no ombro e só sai dele durante o golpe.
// - Bicho capturado (versão 0.20.70, decisão do dono): o jogador dá um tapa num mob tonto para
//   capturá-lo (mobPego.js), e os toques batem com ele, como uma espada.
// - Estrelinhas (versão 1.0.6, decisão do dono; no lugar da vida): cada golpe levado acende uma
//   estrela na cabeça; com 3 o jogador desmaia. Sem apanhar, uma some a cada 2 s.
// - Impacto: passo para a frente, pausa de impacto (o jogo congela um instante) e tremor.
import {
  aplicarPoseDoCombo, somarPoseDeGuarda, aplicarPoseDeCambalhota,
} from './animacaoDoPersonagem.js';
import { manterDentroDoMapa } from './jogador.js';
import { COMBOS, PASSO_DO_LANCAMENTO, PASSO_DO_MERGULHO, acharPassoDoCombo } from './combos.js';
import { obterAlturaDoChao, DIFERENCA_DE_ALTURA_PARA_ACERTAR, estaNoAr, lancarNoAr } from './terreno.js';
import { levarUmGolpe, DANO_DE_UM_GOLPE, GOLPES_PARA_DERROTAR_JOGADOR } from './estrelinhas.js';

// ===== Valores para ajustar testando =====
// Vida em golpes (versão 1.0.6): "vida" = golpes que ainda faltam. Desde a versão 1.0.22 (pedido
// do dono) ela aparece numa barra de vida na tela; com GOLPES_PARA_DERROTAR_JOGADOR (10 desde a
// versão 1.0.27) golpes ele perde. A vida não volta durante a partida (versão 1.0.83).
// A cura por ataque (1 ponto de vida por ataque que acertava, versão 0.20.15) saiu na versão 0.20.59 (decisão do dono)
const DURACAO_DO_ATORDOAMENTO_DO_JOGADOR = 1.2; // segundos parado (golpe forte de chefe; versão 0.20.59)
// ========================================

// O peixe no ombro: quão rápido sai dele (golpe) e volta (depois do golpe)
const RAPIDEZ_PARA_SAIR_DO_OMBRO = 40;
const RAPIDEZ_PARA_VOLTAR_AO_OMBRO = 9;

// Combos: os números de cada golpe ficam na tabela COMBOS (combos.js)
export const JANELA_DO_COMBO = 0.5; // segundos depois do golpe para o próximo toque continuar o combo (0,35 até a 1.1.24)
const POSE_SEGURADA = 0.03; // segundos parado na pose do golpe
const ANGULO_DO_GOLPE = (80 * Math.PI) / 180; // 80° para cada lado = 160° na frente (versão 0.20.20)

// O golpe e a mira automática (versão 1.3.2, miraAutomatica.js)
const AVANCO_MAXIMO = 1.9; // metros: até onde o passinho do golpe vai para alcançar o alvo
const FOLGA_DO_AVANCO = 0.4; // metros a mais, para não acertar raspando
const GIRO_SEGUINDO = 10; // radianos por segundo, acompanhando o alvo
const PERTO_DEMAIS_PARA_SEGUIR = 0.5; // metros: em cima dele, a direção não quer dizer nada

const TEMPO_PARA_FICAR_DE_CABECA = 0.06; // segundos, no mergulho

const TEMPO_PARA_LANCAR = 0.5; // segundos depois do acerto
const DISTANCIA_PARA_LANCAR = 2.8; // metros, da borda do alvo: não saiu de perto

// Pulo (deslizar para cima)
const VELOCIDADE_DO_PULO = 13; // m/s para cima: sobe ~3,4 m com a gravidade do terreno.js (25). Até a versão 1.0.83: 10,4 (~2,2 m)

// Ao levar dano: empurrão e um tempinho sem levar dano de novo
const DISTANCIA_DO_EMPURRAO = 1.6;
const DURACAO_DO_EMPURRAO = 0.25;
// Golpe de chefe (versão 0.20.16, decisão do dono): lança o personagem para longe e um
// pouco para cima; o joystick espera até o fim do voo
const DISTANCIA_DO_LANCAMENTO_PELO_CHEFE = 5.5;
const DURACAO_DO_LANCAMENTO_PELO_CHEFE = 0.55;
const VELOCIDADE_PARA_CIMA_NO_LANCAMENTO = 6.7; // m/s: sobe ~0,9 m

// Jogado longe pelo chefe (versão 0.20.48, decisão do dono): dá uma cambalhota para trás no ar,
// de frente para quem bateu
const DURACAO_DA_CAMBALHOTA_PARA_TRAS = 0.65; // segundos (o voo dura ~0,7 s)
const SUAVIDADE_DA_GUARDA = 10;

export function criarEstadoDeCombate() {
  return {
    estaEmModoDeAtaque: true, // nas missões é sempre modo de ataque (só o desmaio desliga)
    pesoDaGuarda: 0,
    vida: GOLPES_PARA_DERROTAR_JOGADOR, // golpes que ainda faltam para desmaiar
    vidaMaxima: GOLPES_PARA_DERROTAR_JOGADOR,
    forcaDoGolpe: 1, // vezes o dano de sempre; sobe com o prêmio da ilha (premios.js, versão 1.1.5)
    temBolha: false, // segura o próximo golpe (vendedor.js e premios.js)
    tempoSemApanhar: 0, // segundos desde o último golpe (as estrelinhas somem aos poucos)
    golpe: null, // { passo (linha de COMBOS), tempo, jaAcertou, angulo }
    sequenciaDoCombo: '', // entradas do combo até agora (ex.: 'FF'); '' = começo
    tempoDesdeOGolpe: 99, // segundos desde o fim do último golpe (janela do combo)
    alvoDaMira: null, // mira automática: alvo bem perto (quem chama escolhe; o golpe sai na direção dele)
    pesoNoOmbro: 1, // o peixe na mão: 1 = apoiado no ombro; 0 = na frente (golpe)
    temToqueGuardado: false, // 'F' guardado para sair quando o golpe atual terminar
    empurrao: null,
    tempoDaCambalhotaParaTras: -1, // segundos desde que foi jogado longe (-1 = sem cambalhota)
    duracaoDaCambalhota: 0, // segundos da cambalhota (menor quando o golpe é mais fraco)
    anguloDoJoystick: null, // para onde o joystick aponta agora (null: parado); a tela atualiza
    tempoSemDano: 0,
    tempoAtordoado: 0, // > 0: atordoado (estrelinhas na cabeça), sem andar nem atacar
    perdeu: false, // a vida zerou: a tela começa o "você perdeu"
    pausaDeImpacto: 0, // > 0: o jogo fica congelado (quem chama controla)
    // Combo no ar
    alvosDosGolpes: [], // os do último quadro
    acertados: [], // quem o último golpe do chão acertou...
    tempoDesdeOAcerto: 99, // ...e há quantos segundos
    querLancar: false, // deslizou antes de o golpe acertar
    comboNoAr: null, // comboNoAr.js
    aoLancar: null, // (alvos) => começa o combo no ar (a tela coloca)
    aoMergulhar: null, // () => começou a descer; aoBaterNoChao(): chegou
    aoBaterNoChao: null,
    aoGolpeFinal: null, // () => o giro ou o mergulho, um instante antes de acertar (comboNoAr.js)
    aoImpactar: null, // ({ tremor }) => efeitos do acerto (quem chama coloca)
    mobPego: null, // bicho capturado (mobPego.js, versão 0.20.70)
    tapa: null, // { tempo, angulo, esticada, jaGolpeou } durante o tapa de mão aberta (tapa.js)
    arremessoNoMar: null, // segundos da pose de jogar o bicho no mar (mobPego.js, versão 1.0.12)
    objetosDestrutiveis: [], // pedras e coqueiros (a tela coloca; versão 1.0.18): o tapa também bate neles
  };
}

// Velocidade de andar agora: golpeando, mais devagar (versão 1.1.3: um dedo anda e o outro bate;
// antes ficava parado)
const VELOCIDADE_GOLPEANDO = 0.6; // vezes a normal
export function medirMultiplicadorDeVelocidade(combate) {
  if (combate.golpe) return VELOCIDADE_GOLPEANDO;
  return 1;
}

// Toque rápido = F (GDD 5.2)
// Com um bicho na mão, o golpe é dado com ele no lugar da lâmina (mobPego.js)
export function tentarAtacar(combate, jogador) {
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
  combate.querLancar = false;
  combate.tempoDesdeOAcerto = 99;
}

// Deslizar para cima: pulo (só com os pés no chão). Devolve true se pulou.
// O pulo tem PRIORIDADE (versão 0.20.63, decisão do dono): corta na hora qualquer golpe, em
// qualquer parte dele (preparo, corte ou volta). Só espera o golpe que vai acertar alguém: daí vira o combo no ar.
export function tentarPular(combate, jogador) {
  if (combate.empurrao || combate.tempoAtordoado > 0) return false;
  if (estaNoAr(jogador.modelo.position)) return false;
  const { golpe } = combate;
  if (golpe && combate.mobPego && !golpe.jaAcertou && acharAtingidos(jogador, combate.alvosDosGolpes, golpe.passo).some(podeSerLancado)) {
    combate.querLancar = true;
    return true;
  }
  if (lancar(combate, jogador)) return true;
  interromperCombo(combate); // pular corta o golpe e o combo
  lancarNoAr(jogador.modelo.position, VELOCIDADE_DO_PULO);
  return true;
}

// Deslizar para baixo no ar: o mergulho. Como o pulo, corta qualquer golpe. Devolve true se mergulhou
export function tentarMergulhar(combate, jogador) {
  if (!combate.mobPego || combate.empurrao || combate.tempoAtordoado > 0 || combate.golpe?.passo.ehMergulho) return false;
  if (!estaNoAr(jogador.modelo.position)) return false;
  interromperCombo(combate);
  virarParaOAlvo(combate, jogador);
  comecarPasso(combate, jogador, PASSO_DO_MERGULHO);
  return true;
}

// Objeto quebrável não conta; o bicho que o golpe jogou no mar já não pode ser acertado
const podeSerLancado = (alvo) => (alvo.serLancado || alvo.ehChefe) && alvo.podeSerAcertado;
function lancar(combate, jogador) {
  if (!combate.mobPego || combate.tempoDesdeOAcerto > TEMPO_PARA_LANCAR) return false;
  const { x, z } = jogador.modelo.position;
  const alvos = combate.acertados.filter((alvo) => podeSerLancado(alvo) && Math.hypot(alvo.x - x, alvo.z - z) - (alvo.raio || 0) <= DISTANCIA_PARA_LANCAR);
  if (alvos.length === 0) return false;
  interromperCombo(combate);
  comecarPasso(combate, jogador, PASSO_DO_LANCAMENTO);
  combate.aoLancar(alvos);
  return true;
}

// Começa o próximo passo do combo com a entrada ('F')
function comecarPassoDoCombo(combate, jogador, entrada) {
  combate.temToqueGuardado = false;
  const lista = estaNoAr(jogador.modelo.position) ? COMBOS.ar : COMBOS.chao;
  const sequenciaAtual = combate.tempoDesdeOGolpe <= JANELA_DO_COMBO ? combate.sequenciaDoCombo : '';
  const passo = acharPassoDoCombo(lista, sequenciaAtual, entrada);
  if (!passo) return;
  combate.sequenciaDoCombo = passo.sequencia;
  virarParaOAlvo(combate, jogador);
  comecarPasso(combate, jogador, passo);
}

// acertados: quem um golpe que se espalha já acertou; cega: com o polvo na mão, quem leva fica cego
function comecarPasso(combate, jogador, passo) {
  combate.golpe = {
    passo, tempo: 0, jaAcertou: false, angulo: jogador.anguloDoCorpo, estaDescendo: false, avanco: 0, jaAndou: 0,
    acertados: passo.espalha ? [] : null, cega: Boolean(passo.espalha && combate.mobPego?.mob.regras.cega),
  };
}

// O passinho do golpe: com o alvo da mira longe da mão, vai até ele (versão 1.3.2)
function medirAvanco({ alvoDaMira: alvo }, jogador, { avanco, alcance }) {
  if (!alvo || !avanco) return avanco;
  const { x, z } = jogador.modelo.position;
  const falta = Math.hypot(alvo.x - x, alvo.z - z) - (alvo.raio || 0) - alcance + FOLGA_DO_AVANCO;
  return Math.max(avanco, Math.min(AVANCO_MAXIMO, falta));
}

// Até acertar, o golpe acompanha o alvo que anda. Devolve o ângulo novo
export function seguirAlvoDaMira({ alvoDaMira: alvo }, jogador, angulo, segundos) {
  const { x, z } = jogador.modelo.position;
  if (!alvo || Math.hypot(alvo.x - x, alvo.z - z) < PERTO_DEMAIS_PARA_SEGUIR) return angulo;
  const diferenca = Math.atan2(alvo.x - x, alvo.z - z) - angulo;
  const giro = Math.atan2(Math.sin(diferenca), Math.cos(diferenca));
  return angulo + Math.sign(giro) * Math.min(Math.abs(giro), GIRO_SEGUINDO * segundos);
}

// Mirando (alvo perto): o golpe sai direto na direção do alvo, mesmo que o corpo ainda esteja virando
function virarParaOAlvo({ alvoDaMira: alvo, anguloDoJoystick }, jogador) {
  const posicao = jogador.modelo.position;
  if (alvo && Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) > 0.01) jogador.anguloDoCorpo = Math.atan2(alvo.x - posicao.x, alvo.z - posicao.z);
  else if (anguloDoJoystick !== null) jogador.anguloDoCorpo = anguloDoJoystick; // sem alvo: para onde ele anda
}

// Altura dos pés do alvo: a do corpo (pode estar no ar, lançado) ou a do chão
export function medirAlturaDoAlvo(alvo) {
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
// Devolve true se acertou (false se estava protegido).
// emSequencia: golpe seguido do mesmo ataque (garra rápida): acerta mesmo no tempo sem dano
// lancaLonge: golpe de chefe, que joga o personagem longe (senão, o empurrãozinho de sempre).
// Também pode ser um número: a fração da força do chefe (os golpes dos mobs usam 0,5, versão 0.20.67).
// atordoa (versão 0.20.59): golpe forte de chefe; o jogador fica parado um tempo depois de cair
// golpes: quanto da barra o acerto tira (versão 1.0.30: mobs 2, chefe 3; antes sempre 1)
// O bicho da mão não cai mais (versão 1.0.81, pedido do dono): só quando ele perde (mobPego.js)
export function causarDanoNoJogador(combate, jogador, dano, origemX, origemZ, emSequencia = false, lancaLonge = false, atordoa = false, golpes = 1) {
  // Sem proteção depois de apanhar (versão 1.0.82, pedido do dono): só a da bolha
  if (combate.perdeu || (combate.tempoSemDano > 0 && !emSequencia)) return false;
  // Versão 1.0.22 (pedido do dono): barra de vida de 5 golpes. Zerou, perde (a tela vê "perdeu":
  // o voo para o mar e "VOCÊ PERDEU", como antes). Imobilizado (bicho explodiu) só apanha normal.
  if (levarUmGolpe(combate, golpes)) combate.perdeu = true;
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
  if (atordoa) {
    // Conta depois do voo do lançamento
    combate.tempoAtordoado = (forca > 0 ? DURACAO_DO_LANCAMENTO_PELO_CHEFE * raizDaForca : 0) + DURACAO_DO_ATORDOAMENTO_DO_JOGADOR;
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

  if (!combate.golpe) combate.tempoDesdeOGolpe += segundosDesdeUltimoQuadro;
  combate.tempoDesdeOAcerto += segundosDesdeUltimoQuadro;
  combate.alvosDosGolpes = alvos;

  // Guarda relaxada no modo de ataque: armas prontas
  const fracaoDaGuarda = 1 - Math.exp(-SUAVIDADE_DA_GUARDA * segundosDesdeUltimoQuadro);
  // No ar não há guarda (versão 0.20.48): a pose do pulo aparece inteira
  const querGuarda = combate.estaEmModoDeAtaque && !estaNoAr(posicao);
  combate.pesoDaGuarda += ((querGuarda ? 1 : 0) - combate.pesoDaGuarda) * fracaoDaGuarda;
  somarPoseDeGuarda(partes, combate.pesoDaGuarda);
  animarPeixeNoOmbro(combate, partes, segundosDesdeUltimoQuadro);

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
// recuperação
function atualizarPassoDoCombo(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos) {
  const golpe = combate.golpe;
  const passo = golpe.passo;
  const posicao = jogador.modelo.position;
  golpe.tempo += segundosDesdeUltimoQuadro;
  // Golpeando, o joystick não vira o corpo (ele escolhe a direção do próximo golpe): só o alvo da mira
  if (!golpe.jaAcertou && !passo.ehGiro) golpe.angulo = seguirAlvoDaMira(combate, jogador, golpe.angulo, segundosDesdeUltimoQuadro);
  jogador.anguloDoCorpo = golpe.angulo;
  jogador.modelo.rotation.y = golpe.angulo;

  if (passo.ehMergulho && !golpe.jaAcertou) {
    descerNoMergulho(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos);
    return;
  }

  // O passinho (versão 1.3.2: medido na hora de sair, e inteiro antes do acerto, em 30 ou 60 FPS)
  if (passo.avanco && golpe.tempo >= passo.preparo && golpe.jaAndou < 1) {
    if (golpe.jaAndou === 0) golpe.avanco = medirAvanco(combate, jogador, passo);
    const fracao = Math.min(1, (golpe.tempo - passo.preparo) / (passo.golpe - passo.preparo));
    moverPara(posicao, Math.sin(golpe.angulo), Math.cos(golpe.angulo), golpe.avanco * (fracao - golpe.jaAndou), limiteDoMapa, obstaculos);
    golpe.jaAndou = fracao;
  }

  let recuo;
  let extensao;
  if (passo.ehGiro) {
    recuo = golpe.tempo < passo.preparo ? golpe.tempo / passo.preparo : Math.max(0, 1 - (golpe.tempo - passo.preparo) / TEMPO_ABRINDO_NO_GIRO);
    extensao = golpe.tempo < passo.preparo ? 0 : Math.min(1 - recuo, 1 - Math.max(0, (golpe.tempo - passo.soltaEm) / (passo.duracao - passo.soltaEm)));
    jogador.modelo.rotation.y = golpe.angulo + medirGiro(golpe);
  } else if (golpe.tempo < passo.preparo) {
    const proporcao = golpe.tempo / passo.preparo;
    recuo = proporcao * proporcao * (3 - 2 * proporcao); // sai e chega devagar
    extensao = 0;
  } else if (golpe.tempo < passo.golpe) {
    const progresso = (golpe.tempo - passo.preparo) / (passo.golpe - passo.preparo);
    // Curva do golpe (versão 0.20.45, decisão do dono: mais quadros no final): a lâmina sai
    // rápido e desacelera chegando ao fim do corte, que fica mais tempo na tela
    // Versão 0.20.46 (decisão do dono): curva mais exagerada; quase todo o caminho sai logo no
    // começo e o resto vai bem devagar até o fim do corte
    const falta = 1 - progresso;
    extensao = 1 - falta * falta * falta * falta * falta;
    recuo = 1 - extensao;
  } else {
    const volta = Math.max(0, (golpe.tempo - passo.golpe - POSE_SEGURADA) / Math.max(0.01, passo.duracao - passo.golpe - POSE_SEGURADA));
    recuo = 0;
    extensao = 1 - volta * volta;
  }
  // No chão, o mergulho acaba na pose do golpe 4
  aplicarPoseDoCombo(jogador.juntas, passo.ehMergulho ? 'cima' : passo.pose, recuo, extensao);

  if (!golpe.jaAcertou && golpe.tempo >= passo.golpe) {
    golpe.jaAcertou = true;
    if (!passo.naoAcerta) {
      if (passo.ehFinal) combate.aoGolpeFinal?.();
      acertarOuErrar(combate, jogador, alvos, golpe);
    }
    if (combate.querLancar) {
      combate.querLancar = false;
      tentarPular(combate, jogador);
      return;
    }
  }
  // Responsivo (versão 0.20.29, decisão do dono): com o próximo toque guardado, o golpe não espera
  // a volta da pose. Sem espera (versão 0.20.46, decisão do dono): o próximo passo sai logo no
  // instante do acerto, sem a pose parada (antes esperava a pose segurada do passo)
  if (golpe.tempo >= passo.duracao || (combate.temToqueGuardado && golpe.jaAcertou && golpe.tempo >= (passo.soltaEm ?? 0))) terminarGolpe(combate, jogador);
}

// Quanto o corpo já rodou no giro (radianos): recua um pouco, dispara e freia no fim
const RECUO_DO_GIRO = 0.7;
const TEMPO_ABRINDO_NO_GIRO = 0.06; // segundos até o bicho ficar esticado
function medirGiro({ tempo, passo }) {
  if (tempo < passo.preparo) return -RECUO_DO_GIRO * (tempo / passo.preparo);
  const falta = 1 - Math.min(1, (tempo - passo.preparo) / (passo.soltaEm - passo.preparo));
  const fracao = 1 - (falta * 0.6 + falta * falta * 0.4);
  return -RECUO_DO_GIRO + (passo.voltas * Math.PI * 2 + RECUO_DO_GIRO) * fracao;
}

// O mergulho até o chão: um instante encolhido no ar e a descida, para a frente
function descerNoMergulho(combate, jogador, segundos, alvos, limiteDoMapa, obstaculos) {
  const { golpe } = combate;
  const { passo } = golpe;
  const posicao = jogador.modelo.position;
  const jaDescia = golpe.estaDescendo;
  if (golpe.tempo < passo.preparo) lancarNoAr(posicao, passo.subida);
  else {
    if (!jaDescia) {
      golpe.estaDescendo = true;
      golpe.tempoDescendo = 0;
      combate.aoMergulhar?.();
      lancarNoAr(posicao, -passo.queda);
    }
    golpe.tempo = passo.preparo; // espera o chão
    golpe.tempoDescendo += segundos;
    moverPara(posicao, Math.sin(golpe.angulo), Math.cos(golpe.angulo), passo.velocidade * segundos, limiteDoMapa, obstaculos);
  }
  const deCabeca = golpe.estaDescendo ? Math.min(1, golpe.tempoDescendo / TEMPO_PARA_FICAR_DE_CABECA) : 0;
  aplicarPoseDoCombo(jogador.juntas, passo.pose, (1 - deCabeca) * Math.min(1, golpe.tempo / (passo.preparo * 0.7)), deCabeca);
  if (!jaDescia || estaNoAr(posicao)) return;
  golpe.jaAcertou = true;
  golpe.tempo = passo.golpe;
  combate.aoBaterNoChao?.();
  acertarOuErrar(combate, jogador, alvos, golpe);
}

// Depois do acerto e da pose parada: falta só a volta da pose (pode ser cortada)
function estaNaRecuperacao(golpe) {
  const passo = golpe.passo;
  return golpe.jaAcertou && golpe.tempo >= (passo.ehGiro ? passo.soltaEm : passo.golpe + POSE_SEGURADA); // o giro vai até o fim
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

// O peixe na mão: sai do ombro rápido para o golpe e volta depois
// (a animação normal, em animarPersonagem, lê partes.pesoNoOmbro no próximo quadro)
function animarPeixeNoOmbro(combate, partes, segundosDesdeUltimoQuadro) {
  const estaGolpeando = Boolean(combate.golpe);
  const rapidez = estaGolpeando ? RAPIDEZ_PARA_SAIR_DO_OMBRO : RAPIDEZ_PARA_VOLTAR_AO_OMBRO;
  combate.pesoNoOmbro += ((estaGolpeando ? 0 : 1) - combate.pesoNoOmbro) * (1 - Math.exp(-rapidez * segundosDesdeUltimoQuadro));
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
function aplicarDanoNoAlvo(alvo, frenteX, frenteZ, forca) {
  const tamanho = Math.hypot(frenteX, frenteZ) || 1;
  alvo.receberGolpe(1, frenteX / tamanho, frenteZ / tamanho, 0, DANO_DE_UM_GOLPE * forca); // cada um arredonda o dele
}

function moverPara(posicao, direcaoX, direcaoZ, distancia, limiteDoMapa, obstaculos) {
  posicao.x += direcaoX * distancia;
  posicao.z += direcaoZ * distancia;
  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
}

// O golpe espalhado (golpeEspalhado.js): cada inimigo leva o dano uma vez só. Devolve true se levou agora
export function acertarUmaVez(combate, golpe, alvo, frenteX, frenteZ) {
  if (golpe.acertados.includes(alvo)) return false;
  golpe.acertados.push(alvo);
  aplicarDanoNoAlvo(alvo, frenteX, frenteZ, combate.forcaDoGolpe * golpe.passo.peso);
  if (golpe.cega) alvo.cegar?.();
  return true;
}

// Quem está na área do passo: o leque na frente ou, no giro e no mergulho, a volta toda
function acharAtingidos(jogador, alvos, passo) {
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
    if (distancia > passo.alcance + (alvo.raio || 0)) continue;
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (passo.espalha || cossenoDoAngulo >= Math.cos(ANGULO_DO_GOLPE)) atingidos.push(alvo);
  }
  return atingidos;
}

// No instante do golpe: acerta todos, com o peso, a pausa e o tremor do passo
function acertarOuErrar(combate, jogador, alvos, golpe) {
  const { passo } = golpe;
  const atingidos = acharAtingidos(jogador, alvos, passo);
  if (atingidos.length === 0) return; // golpe no ar: nada a mostrar
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  const ehGolpeFinal = Boolean(passo.ehMergulho) && atingidos.some(podeSerLancado);
  for (const alvo of atingidos) {
    if (passo.espalha) acertarUmaVez(combate, golpe, alvo, alvo.x - jogador.modelo.position.x, alvo.z - jogador.modelo.position.z); // para fora
    else aplicarDanoNoAlvo(alvo, frenteX, frenteZ, combate.forcaDoGolpe * passo.peso);
  }
  if (!combate.comboNoAr) {
    combate.acertados = atingidos;
    combate.tempoDesdeOAcerto = 0;
  }
  combate.pausaDeImpacto = passo.pausa;
  combate.aoImpactar?.({ tremor: passo.tremor, ehGolpeFinal });
}
