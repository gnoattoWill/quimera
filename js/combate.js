// Combate do jogador (GDD 5.2 e 9):
// - Nas missões o jogador está sempre no modo de ataque (não há modo normal nem troca de modo).
// - Combos (versão 0.20.22, decisão do dono; GDD 9.2): TOQUE = F. A sequência escolhe o próximo
//   passo na tabela COMBOS (armas.js), cada um com a sua animação (preparo, golpe, recuperação),
//   dano, alcance e passinho para a frente. Segurar não ataca mais (versão 0.20.44).
//   - Lançador (versão 0.20.44): deslizar para baixo e logo para cima, no chão = L: joga os mobs
//     para o alto e o jogador sobe junto para seguir o combo no ar.
//   - Janela: o próximo toque precisa vir durante o golpe ou até JANELA_DO_COMBO depois dele;
//     senão o combo volta ao começo. Um toque durante o golpe fica guardado e sai no fim dele.
//   - O dano sai no instante do golpe (quando a lâmina passa), não no começo.
//   - Finalizadores: dano, pausa e tremor maiores, pose segurada e recuperação longa (parado).
//   - Golpeando, o personagem não anda nem vira; entre os golpes o joystick vira o corpo.
//   - Só o lançador joga alguém para o alto (e só mobs; chefes e gigantes não sobem).
// - Gestos: deslizar para cima PULA (só no chão); deslizar para baixo no ar faz o MERGULHO
//   (ataque aéreo). No chão, para baixo e logo para cima = lançador (no lugar do pulo).
// - Sem tipos de dano, fraquezas, sequência de golpes nem armas de fogo (saíram na versão
//   0.20.21, decisão do dono): todo golpe tira o dano normal da arma.
// - Sem contador de combo (saiu na versão 0.20.62, decisão do dono): o dano não sobe com os
//   acertos seguidos; a tela mostra o dano de cada golpe (telaDeMissao.js).
// - Sem stamina (decisão do dono, versão 0.19.19): todo golpe que pega alguém acerta.
// - Arma de 2 mãos fica apoiada no ombro e só sai dele durante o golpe.
// - No ar (decisão do dono): o toque faz o golpe e o personagem cai como os mobs (versão
//   0.20.46; antes caía bem devagar atacando). Acertando um inimigo que está no ar, ele quica
//   e fica no alto, e o jogador no ar quica junto. Deslizar para
//   baixo: mergulho reto com pancada em área ao pousar (atordoa, mas não tira vida: 0.20.63).
// - Bicho capturado (versão 0.20.70, decisão do dono; na 0.20.69 era pego no mergulho): sem
//   espada, pulo nem mergulho nas missões. O jogador toca num mob perto para capturá-lo e os
//   toques usam o ataque dele (mobPego.js). Deslizar faz a ESQUIVA para aquele lado. O combo, o
//   lançador e o mergulho continuam aqui só para o peixe-espada (que bate como o Espadão) e para o
//   visualizador dos combos.
// - Estrelinhas (versão 1.0.6, decisão do dono; no lugar da vida): cada golpe levado acende uma
//   estrela na cabeça; com 3 o jogador desmaia. Sem apanhar, uma some a cada 2 s.
// - Impacto: passo para a frente, pausa de impacto (o jogo congela um instante) e tremor.
import {
  aplicarPoseDoCombo, somarPoseDeGuarda, aplicarPoseDeMergulho, somarPoseAgachado, aplicarPoseDeCambalhota,
} from './animacaoDoPersonagem.js';
import { manterDentroDoMapa } from './jogador.js';
import {
  TIPOS_DE_ARMA, calcularDanoAtual, obterListaDeCombos, acharPassoDoCombo,
} from './armas.js';
import { obterAlturaDoChao, DIFERENCA_DE_ALTURA_PARA_ACERTAR, estaNoAr, lancarNoAr, acelerarAQueda } from './terreno.js';
import { usarMobPego, soltarMobPego, medirMultiplicadorDoMobPego } from './mobPego.js';
import { levarUmGolpe, GOLPES_PARA_DERROTAR_JOGADOR } from './estrelinhas.js';

// ===== Valores para ajustar testando =====
// Sem vida desde a versão 1.0.6 (decisão do dono): cada golpe que o jogador leva acende uma
// estrelinha na cabeça dele; com GOLPES_PARA_DERROTAR_JOGADOR ele desmaia. Sem apanhar, uma
// estrela some a cada 2 s (estrelinhas.js). "vida" = golpes que ainda faltam.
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
const PROPORCAO_DA_BATIDA_PARADA = 0.35; // parte da batida do mergulho com a pancada parada no chão
const ANGULO_DO_GOLPE = (80 * Math.PI) / 180; // área 'leque': 80° para cada lado = 160° na frente (versão 0.20.20)

// Ataque aéreo: mergulho reto para baixo e pancada em área ao pousar
const ATAQUE_AEREO = {
  velocidadeDoMergulho: 20, // metros por segundo para baixo (a queda normal chega a ~10)
  levantada: 0.08, // segundos para erguer a arma
  raio: 1.8, // metros em volta de onde pousou
  duracaoDaBatida: 0.3, // segundos no chão depois da pancada (sem andar; versão 0.20.28, era 0.4)
  pausaDeImpacto: 0.09,
  tremor: 0.2,
  // Descendo, joga para baixo o mob no ar que estiver na frente (versão 0.20.52, decisão do dono)
  alcanceParaJogarParaBaixo: 1.6, // metros na frente (mais o raio do mob)
  velocidadeDoMobJogado: 22, // metros por segundo para baixo (um pouco mais que o mergulho)
  tremorAoJogar: 0.12,
};
// Atacando no ar (golpe fraco ou forte): cai no máximo a esta velocidade (bem devagar)
// Atacando no ar o jogador cai como os mobs (versão 0.20.46, decisão do dono): sem flutuar.
// Para o combo no ar continuar, quando um golpe faz um mob no ar quicar, o jogador no ar quica
// junto, com a mesma velocidade (VELOCIDADE_DO_QUIQUE_DO_INIMIGO). (Antes caía a 1,2 m/s por 0,4 s.)
// Golpe leve num inimigo que está no ar: ele quica para cima e continua lá
const VELOCIDADE_DO_QUIQUE_DO_INIMIGO = 4.7; // (×1,34 com a gravidade 25 da versão 0.20.49)

const FORCA_DO_GOLPE_FORTE = 1; // finalizadores, lançador e mergulho: o chefe e o boneco reagem mais

// Pulo (deslizar para cima)
const VELOCIDADE_DO_PULO = 10.4; // m/s para cima: sobe ~2,2 m com a gravidade do terreno.js (25)
// Lançador: o mob e o jogador sobem com a mesma velocidade (sobem ~2,6 m juntos)
const VELOCIDADE_DO_LANCADOR = 11.4; // (×1,34 com a gravidade 25)

// Ao levar dano: empurrão e um tempinho sem levar dano de novo
const DISTANCIA_DO_EMPURRAO = 1.6;
const DURACAO_DO_EMPURRAO = 0.25;
// Golpe de chefe (versão 0.20.16, decisão do dono): lança o personagem para longe e um
// pouco para cima; o joystick espera até o fim do voo
const DISTANCIA_DO_LANCAMENTO_PELO_CHEFE = 5.5;
const DURACAO_DO_LANCAMENTO_PELO_CHEFE = 0.55;
const VELOCIDADE_PARA_CIMA_NO_LANCAMENTO = 6.7; // m/s: sobe ~0,9 m
const TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO = 1.0; // (sem piscar desde a versão 0.20.48)
// Jogado longe pelo chefe (versão 0.20.48, decisão do dono): dá uma cambalhota para trás no ar,
// de frente para quem bateu
const DURACAO_DA_CAMBALHOTA_PARA_TRAS = 0.65; // segundos (o voo dura ~0,7 s)
const SUAVIDADE_DA_GUARDA = 10;
// Esquiva (versão 0.20.70, decisão do dono): deslizar joga o personagem para aquele lado numa
// cambalhota; durante ela não leva dano
const DISTANCIA_DA_ESQUIVA = 3.2; // metros
// Imobilizado (versão 1.0.15, pedido do dono: "quando o personagem sofre 3 golpes ele fica
// imobilizado por 3 segundos e faz um som de passarinho / se ele tomar um golpe imobilizado perde /
// quando o mob explode o personagem fica imobilizado")
export const DURACAO_DO_IMOBILIZADO = 3; // segundos
const DURACAO_DA_ESQUIVA = 0.32; // segundos
const RECARGA_DA_ESQUIVA = 0.25; // segundos depois do fim até poder esquivar de novo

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
    alvoDaMira: null, // mira automática: alvo perto (quem chama escolhe; o golpe sai na direção dele)
    ataqueAereo: null, // { lado, arma, tempo, tempoNoChao (-1 = ainda no ar) } durante o mergulho
    aoPousarDoMergulho: null, // ({ x, y, z }) => onda de impacto no chão (mergulho e Tremor; quem chama coloca)
    pesoNoOmbro: 1, // arma de 2 mãos: 1 = apoiada no ombro; 0 = na frente (golpe)
    temToqueGuardado: false, // 'F' ou 'L' guardado para sair quando o golpe atual terminar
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
    esquiva: null, // { direcaoX, direcaoZ, tempo } durante a esquiva
    tapa: null, // { tempo, angulo, esticada, jaGolpeou } durante o tapa de mão aberta (tapa.js)
    arremessoNoMar: null, // segundos da pose de jogar o bicho no mar (mobPego.js, versão 1.0.12)
    preparoDoArremesso: null, // segurando o dedo para jogar o bicho no mar (versão 1.0.13, mobPego.js)
    recargaDaEsquiva: 0,
    inimigos: [], // mobs e chefes (a tela coloca): para onde vai o ataque do mob pego
  };
}

// Velocidade de andar agora: parado golpeando (o golpe tem o próprio passinho), no mergulho
// e na esquiva (ela tem o próprio movimento)
export function medirMultiplicadorDeVelocidade(combate) {
  if (combate.ataqueAereo || combate.golpe || combate.esquiva) return 0;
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

// Deslizar para baixo e logo para cima, no chão = lançador (L). Devolve true se valeu
// (no ar não vale: a tela não faz nada, como o pulo no ar).
export function tentarLancador(combate, jogador) {
  if (!combate.estaEmModoDeAtaque || combate.empurrao || combate.tempoAtordoado > 0 || combate.mobPego) return false;
  if (estaNoArNoCombate(combate, jogador.modelo.position)) return false;
  // Vem logo depois de um toque (versão 0.20.53): corta o golpe que o toque começou, para o
  // lançador sair na hora em vez de esperar o fim dele
  if (!combate.ataqueAereo) interromperCombo(combate);
  receberEntradaDoCombo(combate, jogador, 'L');
  return true;
}

// Golpeando: guarda a entrada para sair no fim do golpe. Parado: começa o passo na hora.
function receberEntradaDoCombo(combate, jogador, entrada) {
  if (!combate.estaEmModoDeAtaque || combate.tempoAtordoado > 0) return; // atordoado não ataca
  if (estaLevantandoDoMergulho(combate)) encerrarAtaqueAereo(combate); // corta o fim do mergulho
  if (combate.ataqueAereo) return; // já mergulhando
  if (combate.golpe) {
    combate.temToqueGuardado = entrada;
    return;
  }
  comecarPassoDoCombo(combate, jogador, entrada);
}

// Interrompe o combo (pulo, mergulho, dano): o próximo golpe começa do zero
function interromperCombo(combate) {
  combate.golpe = null;
  combate.temToqueGuardado = false;
  combate.sequenciaDoCombo = '';
}

// Deslizar para baixo no ar: mergulho (ataque aéreo). Devolve true se mergulhou.
export function tentarMergulho(combate, jogador) {
  if (!combate.estaEmModoDeAtaque || combate.ataqueAereo || combate.tempoAtordoado > 0) return false;
  if (combate.mobPego || !estaNoAr(jogador.modelo.position)) return false; // com um mob na mão não mergulha
  interromperCombo(combate); // o mergulho corta o golpe e o combo
  atacarNoAr(combate, jogador);
  return true;
}

// Deslizar para cima: pulo (só com os pés no chão). Devolve true se pulou.
// O pulo tem PRIORIDADE (versão 0.20.63, decisão do dono): corta na hora qualquer golpe, em
// qualquer parte dele (preparo, corte ou volta), e o fim do mergulho.
export function tentarPular(combate, jogador) {
  if (combate.ataqueAereo && !estaNoAr(jogador.modelo.position)) encerrarAtaqueAereo(combate);
  if (combate.ataqueAereo || combate.empurrao || combate.tempoAtordoado > 0) return false;
  if (estaNoAr(jogador.modelo.position)) return false;
  interromperCombo(combate); // pular corta o golpe e o combo
  lancarNoAr(jogador.modelo.position, VELOCIDADE_DO_PULO);
  return true;
}

// Deslizar (versão 0.20.70): esquiva na direção (direcaoX, direcaoZ) do mundo. Devolve true se esquivou.
export function tentarEsquivar(combate, jogador, direcaoX, direcaoZ) {
  if (!combate.estaEmModoDeAtaque || combate.empurrao || combate.tempoAtordoado > 0) return false;
  if (combate.esquiva || combate.recargaDaEsquiva > 0 || combate.mobPego?.acao === 'salto' || combate.mobPego?.acao === 'rasante') return false;
  const tamanho = Math.hypot(direcaoX, direcaoZ);
  if (tamanho < 0.001) return false;
  interromperCombo(combate);
  combate.ataqueAereo = null;
  combate.esquiva = { direcaoX: direcaoX / tamanho, direcaoZ: direcaoZ / tamanho, tempo: 0 };
  combate.tempoSemDano = Math.max(combate.tempoSemDano, DURACAO_DA_ESQUIVA);
  jogador.anguloDoCorpo = Math.atan2(direcaoX, direcaoZ);
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  return true;
}

// Durante a esquiva: anda rápido (mais no começo) e dá a cambalhota para a frente
function atualizarEsquiva(combate, jogador, segundos, limiteDoMapa, obstaculos) {
  const esquiva = combate.esquiva;
  esquiva.tempo += segundos;
  const progresso = Math.min(1, esquiva.tempo / DURACAO_DA_ESQUIVA);
  const velocidade = (DISTANCIA_DA_ESQUIVA / DURACAO_DA_ESQUIVA) * 2 * (1 - progresso);
  moverPara(jogador.modelo.position, esquiva.direcaoX, esquiva.direcaoZ, velocidade * segundos, limiteDoMapa, obstaculos);
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  if (!combate.mobPego) aplicarPoseDeCambalhota(jogador.juntas, progresso, 1, 0.3);
  if (progresso >= 1) {
    combate.esquiva = null;
    combate.recargaDaEsquiva = RECARGA_DA_ESQUIVA;
  }
}

// Mergulho (ataque aéreo)
function atacarNoAr(combate, jogador) {
  const mao = combate.maos[combate.maoDaVez];
  combate.temToqueGuardado = false;
  combate.ataqueAereo = { lado: combate.maoDaVez, arma: mao.arma, tempo: 0, tempoNoChao: -1 };
  cairRapido(combate, jogador.modelo.position, ATAQUE_AEREO.velocidadeDoMergulho);
}

// Começa o próximo passo do combo com a entrada ('F' ou 'L'). Quem escolhe a lista é a arma da
// mão direita; a mão do passo bate com a própria arma (dano e velocidade dela).
function comecarPassoDoCombo(combate, jogador, entrada) {
  combate.temToqueGuardado = false;
  if (combate.mobPego) combate.mobPego.usoJaContou = false; // peixe-espada: cada golpe é um ataque (versão 1.0.14)
  const armaDaDireita = combate.maos.direita.arma;
  const lista = obterListaDeCombos(armaDaDireita, estaNoArNoCombate(combate, jogador.modelo.position));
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

// No ar? O visualizador dos combos (sem mapa) simula o ar com combate.simulacaoDoAr
function estaNoArNoCombate(combate, posicao) {
  return combate.simulacaoDoAr ? combate.simulacaoDoAr.estaNoAr() : estaNoAr(posicao);
}

function cairRapido(combate, posicao, velocidade) {
  if (combate.simulacaoDoAr) combate.simulacaoDoAr.cair(velocidade);
  else acelerarAQueda(posicao, velocidade);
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
export function causarDanoNoJogador(combate, jogador, dano, origemX, origemZ, emSequencia = false, lancaLonge = false, atordoa = false) {
  if (combate.tempoSemDano > 0 && !emSequencia) return false;
  // Versão 1.0.15: imobilizado, qualquer golpe perde (a tela vê "perdeu"); o 3º golpe só imobiliza
  const estavaImobilizado = combate.tempoImobilizado > 0;
  if (levarUmGolpe(combate) && !estavaImobilizado) imobilizarJogador(combate);
  if (estavaImobilizado) combate.perdeu = true;
  combate.tempoSemDano = TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO;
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
    combate.ataqueAereo = null; // o mergulho é cortado
    lancarNoAr(jogador.modelo.position, VELOCIDADE_PARA_CIMA_NO_LANCAMENTO * raizDaForca);
    combate.duracaoDaCambalhota = DURACAO_DA_CAMBALHOTA_PARA_TRAS * raizDaForca;
    // Vira de frente para quem bateu: assim voa de costas e a cambalhota é para trás
    jogador.anguloDoCorpo = Math.atan2(-distanciaX, -distanciaZ);
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    combate.tempoDaCambalhotaParaTras = 0;
  }
  interromperCombo(combate);
  combate.esquiva = null;
  soltarMobPego(combate, jogador); // apanhou: perde o bicho, que cai atordoado (versão 0.20.70)
  if (atordoa) {
    // Conta depois do voo do lançamento; enquanto isso não leva outro golpe
    combate.tempoAtordoado = (forca > 0 ? DURACAO_DO_LANCAMENTO_PELO_CHEFE * raizDaForca : 0) + DURACAO_DO_ATORDOAMENTO_DO_JOGADOR;
    combate.tempoSemDano = Math.max(combate.tempoSemDano, combate.tempoAtordoado);
  }
  return true;
}

// Fica imobilizado (3 estrelas ou o bicho explodiu na mão): parado, sem atacar, com os
// passarinhos (a tela toca o som). Ao acabar, as estrelas zeram.
export function imobilizarJogador(combate) {
  combate.tempoImobilizado = DURACAO_DO_IMOBILIZADO;
  combate.tempoAtordoado = Math.max(combate.tempoAtordoado, DURACAO_DO_IMOBILIZADO);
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
    // Aguentou os 3 s: volta sem estrelas (versão 1.0.15)
    if (combate.tempoImobilizado === 0) {
      combate.vida = combate.vidaMaxima;
      combate.tempoSemApanhar = 0;
    }
  }
  combate.recargaDaEsquiva = Math.max(0, combate.recargaDaEsquiva - segundosDesdeUltimoQuadro);
  if (combate.esquiva) atualizarEsquiva(combate, jogador, segundosDesdeUltimoQuadro, limiteDoMapa, obstaculos);

  if (!combate.golpe) combate.tempoDesdeOGolpe += segundosDesdeUltimoQuadro;

  // Guarda relaxada no modo de ataque: armas prontas
  const fracaoDaGuarda = 1 - Math.exp(-SUAVIDADE_DA_GUARDA * segundosDesdeUltimoQuadro);
  // No ar não há guarda (versão 0.20.48): a pose do pulo aparece inteira
  const querGuarda = combate.estaEmModoDeAtaque && !estaNoArNoCombate(combate, posicao);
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
  // Cambalhota para trás de quem foi jogado longe (acaba ao golpear ou mergulhar)
  if (combate.tempoDaCambalhotaParaTras >= 0) {
    combate.tempoDaCambalhotaParaTras += segundosDesdeUltimoQuadro;
    const progresso = combate.tempoDaCambalhotaParaTras / (combate.duracaoDaCambalhota || DURACAO_DA_CAMBALHOTA_PARA_TRAS);
    if (progresso >= 1 || combate.golpe || combate.ataqueAereo) combate.tempoDaCambalhotaParaTras = -1;
    else aplicarPoseDeCambalhota(partes, progresso, -1, 0);
  }

  if (combate.ataqueAereo) {
    atualizarAtaqueAereo(combate, jogador, segundosDesdeUltimoQuadro, alvos);
    return;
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
  const segundosDoGolpe = segundosDesdeUltimoQuadro * RAPIDEZ_DOS_GOLPES / (TIPOS_DE_ARMA[golpe.arma.tipo].lentidaoDoGolpe ?? 1);
  golpe.tempo += segundosDoGolpe;
  // Passo com queda (Cruz descendente): depois do preparo cai rápido; a pose para no instante
  // do golpe até pousar, e aí sai o dano
  if (passo.queda && golpe.tempo >= passo.preparo) {
    cairRapido(combate, posicao, passo.queda);
    if (estaNoArNoCombate(combate, posicao)) golpe.tempo = Math.min(golpe.tempo, passo.golpe - 0.001);
  }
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
    // Lançador: o jogador sempre sobe, tenha lançado alguém ou não (versão 0.20.53), e os
    // toques seguintes já usam a lista do ar. O visualizador dos combos simula o ar sozinho.
    if (passo.lancaParaCima && !combate.simulacaoDoAr) {
      lancarNoAr(posicao, VELOCIDADE_DO_LANCADOR);
    }
    // Golpe com ondaNoChao: a onda de poeira do mergulho sai onde bateu
    if (passo.ondaNoChao) combate.aoPousarDoMergulho?.({ x: posicao.x, y: posicao.y, z: posicao.z });
    // Queda de lâmina (espadão no ar): o corte vira o mergulho na hora
    if (passo.viraMergulho) {
      interromperCombo(combate);
      combate.maoDaVez = 'direita';
      atacarNoAr(combate, jogador);
      return;
    }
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

// Mergulho que já bateu no chão: o resto é só o corpo levantando (pode ser cortado)
function estaLevantandoDoMergulho(combate) {
  return combate.ataqueAereo !== null && combate.ataqueAereo.tempoNoChao >= ATAQUE_AEREO.duracaoDaBatida * PROPORCAO_DA_BATIDA_PARADA;
}

// Corta o fim do mergulho: o corpo já pode fazer outra coisa
function encerrarAtaqueAereo(combate) {
  const ataque = combate.ataqueAereo;
  combate.ataqueAereo = null;
  combate.maoDaVez = ataque.lado === 'direita' ? 'esquerda' : 'direita';
}

// Joystick na volta do golpe (ou levantando do mergulho): para o golpe e já sai andando.
// O combo continua valendo (a janela do combo conta a partir daqui).
export function cortarRecuperacaoParaAndar(combate, querAndar) {
  if (!querAndar) return;
  if (combate.golpe && !combate.temToqueGuardado && estaNaRecuperacao(combate.golpe)) {
    combate.golpe = null;
    combate.tempoDesdeOGolpe = 0;
  }
  if (estaLevantandoDoMergulho(combate)) encerrarAtaqueAereo(combate);
}

// Arma de 2 mãos: sai do ombro rápido para o golpe e volta depois
// (a animação normal, em animarPersonagem, lê partes.pesoNoOmbro no próximo quadro)
function animarArmaNoOmbro(combate, partes, segundosDesdeUltimoQuadro) {
  const estaUsandoAArma = Boolean(combate.golpe || combate.ataqueAereo);
  const rapidez = estaUsandoAArma ? RAPIDEZ_PARA_SAIR_DO_OMBRO : RAPIDEZ_PARA_VOLTAR_AO_OMBRO;
  combate.pesoNoOmbro += ((estaUsandoAArma ? 0 : 1) - combate.pesoNoOmbro) * (1 - Math.exp(-rapidez * segundosDesdeUltimoQuadro));
  if (partes) partes.pesoNoOmbro = combate.pesoNoOmbro;
}

// Mergulho: arma erguida enquanto desce rápido; ao pousar, pancada em área e um instante
// agachado com a arma no chão
function atualizarAtaqueAereo(combate, jogador, segundosDesdeUltimoQuadro, alvos) {
  const ataque = combate.ataqueAereo;
  const posicao = jogador.modelo.position;
  const partes = jogador.juntas;
  ataque.tempo += segundosDesdeUltimoQuadro;
  if (ataque.tempoNoChao < 0) {
    if (estaNoArNoCombate(combate, posicao)) {
      cairRapido(combate, posicao, ATAQUE_AEREO.velocidadeDoMergulho);
      aplicarPoseDeMergulho(partes, Math.min(1, ataque.tempo / ATAQUE_AEREO.levantada), 0);
      jogarParaBaixoQuemEstaNaFrente(combate, jogador, alvos, ataque);
      return;
    }
    ataque.tempoNoChao = 0;
    baterNoChao(combate, jogador, alvos, ataque);
  }
  ataque.tempoNoChao += segundosDesdeUltimoQuadro;
  const proporcao = ataque.tempoNoChao / ATAQUE_AEREO.duracaoDaBatida;
  // A pancada fica um instante e depois o corpo levanta
  const batida = proporcao < PROPORCAO_DA_BATIDA_PARADA ? 1 : Math.max(0, 1 - (proporcao - PROPORCAO_DA_BATIDA_PARADA) / (1 - PROPORCAO_DA_BATIDA_PARADA));
  aplicarPoseDeMergulho(partes, 0, batida);
  somarPoseAgachado(partes, 0.8 * batida);
  if (proporcao >= 1) encerrarAtaqueAereo(combate);
}

// Descendo no mergulho (versão 0.20.52, decisão do dono): o mob no ar (lançado, pulando ou
// voando) que estiver na frente desce junto, mais rápido, e quica no chão (mobs.js). Desde a
// versão 0.20.63 o mergulho não tira vida (dano 0). Chefes não têm jogarParaBaixo.
function jogarParaBaixoQuemEstaNaFrente(combate, jogador, alvos, ataque) {
  if (!alvos) return;
  const posicao = jogador.modelo.position;
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  let jogouAlguem = false;
  for (const alvo of alvos) {
    if (!alvo.jogarParaBaixo || alvo.podeSerAcertado === false || alvo.foiJogadoParaBaixo()) continue;
    if (!alvo.estaNoAr()) continue;
    if (!estaNaAlturaDoGolpe(alvo, posicao.y)) continue;
    const distanciaX = alvo.x - posicao.x;
    const distanciaZ = alvo.z - posicao.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia > ATAQUE_AEREO.alcanceParaJogarParaBaixo + (alvo.raio || 0)) continue;
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (distancia > 0.3 && cossenoDoAngulo < Math.cos(ANGULO_DO_GOLPE)) continue;
    aplicarDanoNoAlvo(alvo, 0, frenteX, frenteZ, FORCA_DO_GOLPE_FORTE);
    alvo.jogarParaBaixo(ATAQUE_AEREO.velocidadeDoMobJogado);
    jogouAlguem = true;
  }
  if (!jogouAlguem) return;
  combate.pausaDeImpacto = ATAQUE_AEREO.pausaDeImpacto;
  combate.aoImpactar?.({ tremor: ATAQUE_AEREO.tremorAoJogar });
}

// Pousou do mergulho: empurra todo mundo em volta (mesmo andar), sem tirar vida nem atordoar
function baterNoChao(combate, jogador, alvos, ataque) {
  const posicao = jogador.modelo.position;
  combate.aoPousarDoMergulho?.({ x: posicao.x, y: posicao.y, z: posicao.z });
  combate.pausaDeImpacto = ATAQUE_AEREO.pausaDeImpacto;
  const atingidos = [];
  for (const alvo of alvos) {
    if (alvo.podeSerAcertado === false) continue;
    if (!estaNaAlturaDoGolpe(alvo, posicao.y)) continue;
    if (Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) > ATAQUE_AEREO.raio + (alvo.raio || 0)) continue;
    atingidos.push(alvo);
  }
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  combate.aoImpactar?.({ tremor: ATAQUE_AEREO.tremor });
  if (atingidos.length === 0) return;
  for (const alvo of atingidos) {
    // Empurra cada um para longe de onde caiu (dano 0: o mergulho não tira vida, versão 0.20.63)
    // Não atordoa mais (versão 0.20.66, decisão do dono)
    aplicarDanoNoAlvo(alvo, 0, alvo.x - posicao.x || frenteX, alvo.z - posicao.z || frenteZ, FORCA_DO_GOLPE_FORTE);
  }
}

// Terminou o passo: abre a janela do combo e solta o toque guardado, se houver
function terminarGolpe(combate, jogador) {
  combate.golpe = null;
  combate.tempoDesdeOGolpe = 0;
  const guardado = combate.temToqueGuardado;
  if (guardado) comecarPassoDoCombo(combate, jogador, guardado);
}

// Dano no alvo. forca: 0 (golpe fraco) ou 1 (forte e mergulho): só muda a reação visual
// (o tranco do chefe, o balanço do boneco)
function aplicarDanoNoAlvo(alvo, dano, frenteX, frenteZ, forca) {
  const tamanho = Math.hypot(frenteX, frenteZ) || 1;
  alvo.receberGolpe(dano, frenteX / tamanho, frenteZ / tamanho, forca);
}

function moverPara(posicao, direcaoX, direcaoZ, distancia, limiteDoMapa, obstaculos) {
  posicao.x += direcaoX * distancia;
  posicao.z += direcaoZ * distancia;
  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
}

// No instante do golpe: acha quem está na área do passo (leque na frente ou volta inteira)
// e acerta todos, com o multiplicador, a pausa e o tremor do passo.
// Devolve true se o lançador jogou algum mob para cima.
function acertarOuErrar(combate, jogador, alvos, arma, passo) {
  const alcance = passo.alcance;
  const forca = passo.ehFinal || passo.lancaParaCima ? FORCA_DO_GOLPE_FORTE : 0;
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
  if (atingidos.length === 0) return false; // golpe no ar: nada a mostrar

  // Peixe-espada na mão (era a seriema até a versão 1.0.16): bate mais forte que a arma
  const danoComBuff = Math.round(calcularDanoAtual(arma) * passo.multiplicador * medirMultiplicadorDoMobPego(combate));
  let lancouAlguem = false;
  let quicouAlguem = false;
  for (const alvo of atingidos) {
    aplicarDanoNoAlvo(alvo, danoComBuff, frenteX, frenteZ, forca);
    // Ataque forte (versão 0.20.59, decisão do dono): o lançador atordoa mobs e chefes (o mob
    // lançado fica atordoado quando cair)
    if (passo.lancaParaCima && alvo.podeSerAcertado !== false) alvo.atordoar?.();
    // Lançador: só os mobs (só eles têm lancarParaCima) sobem, se ainda estiverem de pé
    if (passo.lancaParaCima && alvo.lancarParaCima && alvo.podeSerAcertado !== false) {
      alvo.lancarParaCima(VELOCIDADE_DO_LANCADOR);
      lancouAlguem = true;
    } else if (alvo.estaNoAr?.()) {
      // Inimigo que está no ar (pulou ou caiu): quica e continua lá em cima
      alvo.lancarParaCima?.(VELOCIDADE_DO_QUIQUE_DO_INIMIGO);
      if (alvo.lancarParaCima) quicouAlguem = true;
    }
  }
  // O jogador no ar quica junto com o mob (os dois caem igual e continuam juntos lá em cima)
  if (quicouAlguem && !combate.simulacaoDoAr && estaNoAr(posicao)) lancarNoAr(posicao, VELOCIDADE_DO_QUIQUE_DO_INIMIGO);
  combate.pausaDeImpacto = passo.pausa;
  combate.aoImpactar?.({ tremor: passo.tremor });
  return lancouAlguem;
}
