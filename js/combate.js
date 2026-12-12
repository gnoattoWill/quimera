// Combate do jogador (GDD 5.2 e 9):
// - Nas missões o jogador está sempre no modo de ataque (não há modo normal nem troca de modo).
// - Cada arma tem só dois ataques (versão 0.20.21, decisão do dono):
//   - TOQUE = golpe fraco e rápido com a mão da vez (1x o dano da arma daquela mão, armas.js).
//     As mãos se revezam (direita, esquerda...). Arma de 2 mãos: a mesma arma nos dois lados.
//     Uma mão só passa a vez quando termina o golpe; um toque durante o golpe fica guardado.
//   - SEGURAR = golpe forte e demorado, de baixo para cima, com 1,3x o dano (não lança ninguém).
// - Gestos: deslizar para cima PULA (só no chão); deslizar para baixo no ar faz o MERGULHO
//   (ataque aéreo). Deslizar para baixo no chão e para cima no ar não fazem nada.
// - Sem tipos de dano, fraquezas, sequência de golpes nem armas de fogo (saíram na versão
//   0.20.21, decisão do dono): todo golpe tira o dano normal da arma.
// - Combo (versão 0.20.14, decisão do dono): cada acerto em mob, chefe ou boneco soma 1 no
//   contador; ficar um tempo sem acertar ou levar dano zera. A cada 10 golpes seguidos o dano
//   sobe 5%, até +25%.
// - Sem stamina (decisão do dono, versão 0.19.19): todo golpe que pega alguém acerta.
// - Arma de 2 mãos fica apoiada no ombro e só sai dele durante o golpe.
// - Efeitos dos itens consumidos no HUB (GDD 10.2): valem a missão inteira (vida máxima
//   maior, mais dano, mais velocidade). Ligados no começo com ligarEfeitosDosItens.
// - No ar (decisão do dono): o toque faz o golpe fraco e, enquanto ataca, o personagem cai bem
//   devagar. Acertando um inimigo que está no ar, ele quica e fica no alto. Segurar: o mesmo
//   golpe forte do chão. Deslizar para baixo: mergulho reto com pancada em área ao pousar.
// - Vida (versão 0.20.6): a missão começa com 70% da vida de base, mais a vida da comida
//   cheia (a barra mostra essa parte em outra cor). A comida é gasta primeiro. Cada ataque que
//   acerta mob ou chefe devolve 1 ponto de vida (versão 0.20.15).
// - Impacto: passo para a frente, pausa de impacto (o jogo congela um instante) e tremor.
import {
  aplicarPoseDeGolpe, somarPoseDeGuarda, aplicarPoseDeMergulho, somarPoseAgachado, aplicarPoseDeGolpePesado,
} from './animacaoDoPersonagem.js';
import { manterDentroDoMapa } from './jogador.js';
import {
  TIPOS_DE_ARMA, calcularDanoAtual,
} from './armas.js';
import { obterAlturaDoChao, DIFERENCA_DE_ALTURA_PARA_ACERTAR, estaNoAr, lancarNoAr, acelerarAQueda, limitarQueda } from './terreno.js';

// ===== Valores para ajustar testando =====
export const VIDA_MAXIMA_DO_JOGADOR = 100; // sem itens (as comidas de vida aumentam)
const PROPORCAO_DA_VIDA_NO_COMECO = 0.7; // começa a missão com 70% da vida de base (decisão do dono)
const CURA_POR_ATAQUE = 1; // cada ataque que acerta mob ou chefe devolve 1 ponto de vida (versão 0.20.15)
// ========================================

// Arma de 2 mãos no ombro: quão rápido sai dele (golpe) e volta (depois do golpe)
const RAPIDEZ_PARA_SAIR_DO_OMBRO = 40;
const RAPIDEZ_PARA_VOLTAR_AO_OMBRO = 9;

// Como o golpe acontece. Tempos em segundos, distâncias em metros.
const GOLPE = {
  // duracao = tempo até a outra mão poder golpear (o "cooldown" do ataque)
  preparo: 0.05, impacto: 0.1, duracao: 0.22, // preparo: o facão sobe rapidinho antes de descer
  passo: 0.3, alcance: 1.35, pausaDeImpacto: 0.06, tremor: 0.05,
};
const ANGULO_DO_GOLPE = (80 * Math.PI) / 180; // 80° para cada lado: acerta num leque de 160° na frente (versão 0.20.20; 120° na 0.20.15)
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
// Atacando no ar (golpe fraco ou forte): cai no máximo a esta velocidade (bem devagar)
const VELOCIDADE_DA_QUEDA_ATACANDO = 1.2; // metros por segundo (a queda normal chega a ~10)
const TEMPO_FLUTUANDO_DEPOIS_DO_GOLPE = 0.4; // segundos caindo devagar depois de cada golpe no ar
// Golpe leve num inimigo que está no ar: ele quica para cima e continua lá
const VELOCIDADE_DO_QUIQUE_DO_INIMIGO = 3.5;

// Ataque pesado (segurar o toque): golpe forte de baixo para cima. Desde a versão 0.20.15
// (decisão do dono) não lança mais ninguém para o alto: nem o personagem nem o inimigo.
const GOLPE_PESADO = {
  preparo: 0.2, impacto: 0.32, duracao: 0.6, // mais lento que o leve (0,05 / 0,1 / 0,22)
  passo: 0.4, alcance: 1.6,
  multiplicadorDoDano: 1.3, // decisão do dono (era 2x)
  tremor: 0.12,
};
const FORCA_DO_GOLPE_FORTE = 1; // golpe forte e mergulho: o chefe e o boneco reagem mais

// Pulo (deslizar para cima)
const VELOCIDADE_DO_PULO = 7.8; // m/s para cima: sobe ~2,2 m com a gravidade do terreno.js
// Combo [PROPOSTA, ajustar testando]
export const TEMPO_PARA_PERDER_O_COMBO = 2.5; // segundos sem acertar ninguém
const GOLPES_POR_FAIXA_DO_COMBO = 10; // a cada 10 golpes seguidos...
const BONUS_POR_FAIXA_DO_COMBO = 0.05; // ...+5% de dano
const BONUS_MAXIMO_DO_COMBO = 0.25;

// Ao levar dano: empurrão e um tempinho sem levar dano de novo
const DISTANCIA_DO_EMPURRAO = 1.6;
const DURACAO_DO_EMPURRAO = 0.25;
// Golpe de chefe (versão 0.20.16, decisão do dono): lança o personagem para longe e um
// pouco para cima; o joystick espera até o fim do voo
const DISTANCIA_DO_LANCAMENTO_PELO_CHEFE = 5.5;
const DURACAO_DO_LANCAMENTO_PELO_CHEFE = 0.55;
const VELOCIDADE_PARA_CIMA_NO_LANCAMENTO = 5; // m/s: sobe ~0,9 m
const TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO = 1.0;
const SUAVIDADE_DA_GUARDA = 10;

export function criarEstadoDeCombate() {
  return {
    estaEmModoDeAtaque: true, // nas missões é sempre modo de ataque (só o desmaio desliga)
    pesoDaGuarda: 0,
    vida: VIDA_MAXIMA_DO_JOGADOR,
    vidaMaxima: VIDA_MAXIMA_DO_JOGADOR, // maior com as comidas de vida
    vidaDaComida: 0, // parte da vida que veio da comida (fica no fim da barra, em outra cor)
    vidaMaximaDaComida: 0,
    ultimoAtaqueFoiPesado: false, // o último ataque foi o pesado (aviso dos ataques no ar)
    golpesDoCombo: 0, // acertos seguidos (zera sem acertar por um tempo ou levando dano)
    tempoSemAcertar: 0,
    bonusDoCombo: 0, // 0.1 = +10% de dano
    // Arma de cada mão (objetos do save)
    maos: { direita: { arma: null }, esquerda: { arma: null } },
    maoDaVez: 'direita',
    golpe: null, // { lado, tempo, jaAcertou, arma, ehPesado }
    ataqueAereo: null, // { lado, arma, tempo, tempoNoChao (-1 = ainda no ar) } durante o mergulho
    bracosOcupados: false, // escalando: sem guarda e sem ataque (escalada.js)
    aoPousarDoMergulho: null, // ({ x, y, z }) => onda de impacto no chão (quem chama coloca)
    pesoNoOmbro: 1, // arma de 2 mãos: 1 = apoiada no ombro; 0 = na frente (golpe)
    temToqueGuardado: false, // true = golpe leve guardado; 'pesado' = ataque pesado guardado
    tempoFlutuando: 0, // > 0: atacou no ar há pouco, cai devagar
    empurrao: null,
    tempoSemDano: 0,
    pausaDeImpacto: 0, // > 0: o jogo fica congelado (quem chama controla)
    aoImpactar: null, // ({ tremor }) => efeitos do acerto (quem chama coloca)
    // Bônus dos itens consumidos no HUB, valem a missão toda (0.25 = +25%)
    bonusDosItens: { dano: 0, velocidade: 0 },
  };
}

// Velocidade de andar agora (mais lento golpeando, mais rápido com o buff de velocidade)
export function medirMultiplicadorDeVelocidade(combate) {
  const multiplicadorDoItem = 1 + combate.bonusDosItens.velocidade;
  if (combate.ataqueAereo) return 0; // mergulho reto para baixo, e parado na batida
  return (combate.golpe ? VELOCIDADE_DURANTE_O_GOLPE : 1) * multiplicadorDoItem;
}

// ---------- Itens ----------

// Começo da missão: liga os efeitos dos itens consumidos no HUB (ver itens.js, somarEfeitos)
export function ligarEfeitosDosItens(combate, efeitos) {
  combate.vidaMaxima = VIDA_MAXIMA_DO_JOGADOR + efeitos.vida;
  combate.vidaMaximaDaComida = efeitos.vida;
  combate.vidaDaComida = efeitos.vida; // a parte da comida começa cheia
  combate.vida = Math.round(VIDA_MAXIMA_DO_JOGADOR * PROPORCAO_DA_VIDA_NO_COMECO) + efeitos.vida;
  combate.bonusDosItens.dano = efeitos.dano;
  combate.bonusDosItens.velocidade = efeitos.velocidade;
}

// Começo da missão: as armas de cada mão (do save). Arma de 2 mãos vem nos dois lados.
export function equiparArmasNoCombate(combate, armasEquipadas) {
  combate.maos.direita.arma = armasEquipadas.direita;
  combate.maos.esquerda.arma = armasEquipadas.esquerda;
  combate.pesoNoOmbro = 1;
  combate.ultimoAtaqueFoiPesado = false;
}

// Vida de base (sem a comida): a parte verde da barra
export function medirVidaDeBase(combate) {
  return combate.vida - combate.vidaDaComida;
}

// Cura: enche primeiro a vida de base, depois a da comida
function curarJogador(combate, quantidade) {
  const espacoNaBase = VIDA_MAXIMA_DO_JOGADOR - medirVidaDeBase(combate);
  const naBase = Math.min(quantidade, Math.max(0, espacoNaBase));
  const naComida = Math.min(quantidade - naBase, combate.vidaMaximaDaComida - combate.vidaDaComida);
  combate.vidaDaComida += Math.max(0, naComida);
  combate.vida = Math.min(combate.vidaMaxima, combate.vida + naBase + Math.max(0, naComida));
}

// Toque rápido no modo de ataque
export function tentarAtacar(combate, jogador) {
  if (!combate.estaEmModoDeAtaque) return;
  if (combate.bracosOcupados || combate.ataqueAereo) return; // escalando ou já mergulhando
  if (combate.golpe) {
    combate.temToqueGuardado = true; // sai assim que a mão atual terminar
    return;
  }
  comecarGolpe(combate, jogador);
}

// Deslizar para baixo no ar: mergulho (ataque aéreo). Devolve true se mergulhou.
export function tentarMergulho(combate, jogador) {
  if (!combate.estaEmModoDeAtaque || combate.bracosOcupados || combate.ataqueAereo) return false;
  if (!estaNoAr(jogador.modelo.position)) return false;
  combate.golpe = null; // o mergulho corta o golpe que estava no meio
  atacarNoAr(combate, jogador);
  return true;
}

// Deslizar para cima: pulo (só com os pés no chão). Devolve true se pulou.
export function tentarPular(combate, jogador) {
  if (combate.bracosOcupados || combate.ataqueAereo || combate.empurrao) return false;
  if (estaNoAr(jogador.modelo.position)) return false;
  lancarNoAr(jogador.modelo.position, VELOCIDADE_DO_PULO);
  return true;
}

// Mergulho (ataque aéreo)
function atacarNoAr(combate, jogador) {
  const mao = combate.maos[combate.maoDaVez];
  combate.temToqueGuardado = false;
  combate.ultimoAtaqueFoiPesado = false; // o mergulho fecha a dupla de pesados
  combate.ataqueAereo = { lado: combate.maoDaVez, arma: mao.arma, tempo: 0, tempoNoChao: -1 };
  // Desce reto: o impulso do pulo da parede acaba aqui
  jogador.escalada.impulsoX = 0;
  jogador.escalada.impulsoZ = 0;
  acelerarAQueda(jogador.modelo.position, ATAQUE_AEREO.velocidadeDoMergulho);
}

// Golpe fraco (toque): sempre o mesmo golpe da arma, com a mão da vez
function comecarGolpe(combate, jogador) {
  combate.temToqueGuardado = false;
  combate.ultimoAtaqueFoiPesado = false;
  const arma = combate.maos[combate.maoDaVez].arma;
  combate.golpe = { lado: combate.maoDaVez, tempo: 0, jaAcertou: false, arma, ehPesado: false };
}

// Segurar o toque: ataque pesado (no ar, pesado no ar)
export function tentarAtaquePesado(combate, jogador) {
  if (!combate.estaEmModoDeAtaque || combate.bracosOcupados || combate.ataqueAereo) return;
  if (combate.golpe) {
    combate.temToqueGuardado = 'pesado'; // sai assim que a mão atual terminar
    return;
  }
  comecarGolpePesado(combate, jogador);
}

// Pesado: o mesmo golpe no chão e no ar (no ar, cai devagar como no golpe leve)
function comecarGolpePesado(combate, jogador) {
  combate.temToqueGuardado = false;
  combate.ultimoAtaqueFoiPesado = true;
  const arma = combate.maos[combate.maoDaVez].arma;
  combate.golpe = { lado: combate.maoDaVez, tempo: 0, jaAcertou: false, arma, ehPesado: true };
}

// Altura dos pés do alvo: a do corpo (pode estar no ar, lançado) ou a do chão
function medirAlturaDoAlvo(alvo) {
  return alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z);
}

// ---------- Dano no jogador ----------

// Dano no jogador vindo de "origem": perde vida e é empurrado para longe.
// Devolve true se tirou vida (false se estava no tempinho sem dano).
// emSequencia: golpe seguido do mesmo ataque (garra rápida): acerta mesmo no tempo sem dano
// lancaLonge: golpe de chefe, que joga o personagem longe (senão, o empurrãozinho de sempre)
export function causarDanoNoJogador(combate, jogador, dano, origemX, origemZ, emSequencia = false, lancaLonge = false) {
  if (combate.tempoSemDano > 0 && !emSequencia) return false;
  combate.vida = Math.max(0, combate.vida - dano);
  zerarCombo(combate);
  combate.vidaDaComida = Math.max(0, combate.vidaDaComida - dano); // a comida é gasta primeiro
  combate.tempoSemDano = TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO;
  const distanciaX = jogador.modelo.position.x - origemX;
  const distanciaZ = jogador.modelo.position.z - origemZ;
  const distancia = Math.hypot(distanciaX, distanciaZ) || 1;
  combate.empurrao = {
    direcaoX: distanciaX / distancia, direcaoZ: distanciaZ / distancia, tempo: 0,
    distancia: lancaLonge ? DISTANCIA_DO_LANCAMENTO_PELO_CHEFE : DISTANCIA_DO_EMPURRAO,
    duracao: lancaLonge ? DURACAO_DO_LANCAMENTO_PELO_CHEFE : DURACAO_DO_EMPURRAO,
  };
  if (lancaLonge) {
    combate.ataqueAereo = null; // o mergulho é cortado
    lancarNoAr(jogador.modelo.position, VELOCIDADE_PARA_CIMA_NO_LANCAMENTO);
  }
  combate.golpe = null;
  combate.temToqueGuardado = false;
  return true;
}

// ---------- Combo ----------

// Um acerto em mob, chefe ou boneco (a tela de missão chama em cada golpe que pegou)
export function registrarAcertoNoCombo(combate) {
  combate.golpesDoCombo += 1;
  combate.tempoSemAcertar = 0;
  const faixas = Math.floor(combate.golpesDoCombo / GOLPES_POR_FAIXA_DO_COMBO);
  combate.bonusDoCombo = Math.min(BONUS_MAXIMO_DO_COMBO, faixas * BONUS_POR_FAIXA_DO_COMBO);
}

export function zerarCombo(combate) {
  combate.golpesDoCombo = 0;
  combate.tempoSemAcertar = 0;
  combate.bonusDoCombo = 0;
}

// Multiplicador do dano agora: itens do HUB e combo
function medirBonusDeDano(combate) {
  return (combate.bonusDosItens.dano + 1) * (combate.bonusDoCombo + 1);
}

// ---------- A cada quadro ----------

// Chamado a cada quadro DEPOIS de moverJogador (que já fez a animação normal).
// alvos: lista de { x, z, raio, receberGolpe(dano, frenteX, frenteZ, forca), podeSerAcertado }.
export function atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos) {
  const partes = jogador.juntas;
  const posicao = jogador.modelo.position;
  combate.tempoSemDano = Math.max(0, combate.tempoSemDano - segundosDesdeUltimoQuadro);

  combate.tempoSemAcertar += segundosDesdeUltimoQuadro;
  if (combate.golpesDoCombo > 0 && combate.tempoSemAcertar > TEMPO_PARA_PERDER_O_COMBO) zerarCombo(combate);

  // Guarda relaxada no modo de ataque: armas prontas
  const fracaoDaGuarda = 1 - Math.exp(-SUAVIDADE_DA_GUARDA * segundosDesdeUltimoQuadro);
  combate.pesoDaGuarda += ((combate.estaEmModoDeAtaque && !combate.bracosOcupados ? 1 : 0) - combate.pesoDaGuarda) * fracaoDaGuarda;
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

  // Atacando no ar (e um tempinho depois): cai bem devagar
  if (combate.golpe && estaNoAr(posicao)) combate.tempoFlutuando = TEMPO_FLUTUANDO_DEPOIS_DO_GOLPE;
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
  // Armas pesadas (martelo) golpeiam mais devagar: o tempo do golpe anda mais devagar
  golpe.tempo += segundosDesdeUltimoQuadro / (TIPOS_DE_ARMA[golpe.arma.tipo].lentidaoDoGolpe ?? 1);

  if (golpe.ehPesado) {
    atualizarGolpePesado(combate, jogador, golpe, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos);
    return;
  }

  // Golpe fraco: preparo (a arma sobe) → desce na diagonal com passo à frente → segura e volta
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
  // Arma de 2 mãos: o golpe sai sempre do lado direito (onde ela está), com mais peso
  const ehDeDuasMaos = TIPOS_DE_ARMA[golpe.arma.tipo].maos === 2;
  const ladoDoGolpe = ehDeDuasMaos ? 'direita' : golpe.lado;
  const forca = ehDeDuasMaos ? 0.6 : 0;
  aplicarPoseDeGolpe(partes, ladoDoGolpe, recuo, extensao, forca, ehDeDuasMaos);

  if (!golpe.jaAcertou && golpe.tempo >= GOLPE.impacto) {
    golpe.jaAcertou = true;
    acertarOuErrar(combate, jogador, alvos, golpe.arma);
  }
  if (golpe.tempo >= GOLPE.duracao) terminarGolpe(combate, jogador);
}

// Ataque pesado: agacha com a arma lá embaixo e atrás (preparo), sobe varrendo de baixo para
// cima (impacto: acerta mais forte e mais longe) e fica esticado lá em cima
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
    acertarOuErrar(combate, jogador, alvos, golpe.arma, GOLPE_PESADO.multiplicadorDoDano, GOLPE_PESADO.alcance, GOLPE_PESADO.tremor, FORCA_DO_GOLPE_FORTE);
  }
  if (golpe.tempo >= GOLPE_PESADO.duracao) terminarGolpe(combate, jogador);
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

// Pousou do mergulho: acerta todo mundo em volta (mesmo andar)
function baterNoChao(combate, jogador, alvos, ataque) {
  const posicao = jogador.modelo.position;
  combate.aoPousarDoMergulho?.({ x: posicao.x, y: posicao.y, z: posicao.z });
  combate.pausaDeImpacto = ATAQUE_AEREO.pausaDeImpacto;
  const atingidos = [];
  for (const alvo of alvos) {
    if (alvo.podeSerAcertado === false) continue;
    if (Math.abs(medirAlturaDoAlvo(alvo) - posicao.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) continue;
    if (Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) > ATAQUE_AEREO.raio + (alvo.raio || 0)) continue;
    atingidos.push(alvo);
  }
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  combate.aoImpactar?.({ tremor: ATAQUE_AEREO.tremor });
  if (atingidos.length === 0) return;
  const dano = Math.round(calcularDanoAtual(ataque.arma) * ATAQUE_AEREO.multiplicadorDoDano * medirBonusDeDano(combate));
  for (const alvo of atingidos) {
    // Empurra cada um para longe de onde caiu
    aplicarDanoNoAlvo(alvo, dano, alvo.x - posicao.x || frenteX, alvo.z - posicao.z || frenteZ, FORCA_DO_GOLPE_FORTE);
  }
  curarPeloAtaque(combate, atingidos);
}

// Terminou: a outra mão fica com a vez (com arma de 2 mãos, o próximo golpe vem do outro lado)
function terminarGolpe(combate, jogador) {
  combate.maoDaVez = combate.golpe.lado === 'direita' ? 'esquerda' : 'direita';
  combate.golpe = null;
  if (!combate.temToqueGuardado) return;
  if (combate.temToqueGuardado !== 'pesado') comecarGolpe(combate, jogador);
  else comecarGolpePesado(combate, jogador);
}

// Dano no alvo. forca: 0 (golpe fraco) ou 1 (forte e mergulho): só muda a reação visual
// (o tranco do chefe, o balanço do boneco)
function aplicarDanoNoAlvo(alvo, dano, frenteX, frenteZ, forca) {
  const tamanho = Math.hypot(frenteX, frenteZ) || 1;
  alvo.receberGolpe(dano, frenteX / tamanho, frenteZ / tamanho, forca);
}

// Cada ataque (golpe ou mergulho) que acertou ao menos um mob ou chefe devolve 1 ponto
// de vida, não importa quantos acertou nem o dano (alvo.devolveVida: a tela de missão marca)
function curarPeloAtaque(combate, atingidos) {
  if (atingidos.some((alvo) => alvo.devolveVida)) curarJogador(combate, CURA_POR_ATAQUE);
}

function moverPara(posicao, direcaoX, direcaoZ, distancia, limiteDoMapa, obstaculos) {
  posicao.x += direcaoX * distancia;
  posicao.z += direcaoZ * distancia;
  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
}

// No momento do impacto: acha quem está na frente e acerta todos.
// multiplicadorDoDano, alcance, tremor e forca: o golpe forte bate mais forte e mais longe
function acertarOuErrar(combate, jogador, alvos, arma, multiplicadorDoDano = 1, alcance = GOLPE.alcance, tremor = GOLPE.tremor, forca = 0) {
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

  const danoComBuff = Math.round(calcularDanoAtual(arma) * multiplicadorDoDano * medirBonusDeDano(combate));
  for (const alvo of atingidos) {
    aplicarDanoNoAlvo(alvo, danoComBuff, frenteX, frenteZ, forca);
    // Inimigo que está no ar (pulou ou caiu): quica e continua lá em cima
    if (alvo.estaNoAr?.()) alvo.lancarParaCima?.(VELOCIDADE_DO_QUIQUE_DO_INIMIGO);
  }
  curarPeloAtaque(combate, atingidos);
  combate.pausaDeImpacto = GOLPE.pausaDeImpacto;
  combate.aoImpactar?.({ tremor });
}
