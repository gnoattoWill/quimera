// Escalada de paredes e pulo da parede (decisão do dono):
// - No ar (pulo, ataque pesado, queda), basta apontar o joystick para uma parede alta encostada:
//   agarra na hora, sem precisar correr contra ela (decisão do dono).
// - Correndo contra uma parede alta por TEMPO_CORRENDO_CONTRA_A_PAREDE, o personagem agarra
//   a parede e sobe enquanto o dedo segura o joystick apontando para ela. Tem um FÔLEGO
//   escondido (sem barra; a stamina saiu do jogo na versão 0.19.19): subindo ele dura ~2,2 s
//   (~5 m), pendurado ~5 s; acabou, escorrega e cai. Pisou no chão, o fôlego volta inteiro. No topo, sobe na beirada e fica em pé lá em cima.
// - Soltando o dedo na parede, ele pula para trás, gira e fica virado para o lado oposto à
//   parede, e cai com gravidade (dá para fazer o ataque aéreo no ar, ver combate.js).
// - No ar (pulo ou queda de beirada) há uma pose própria e, ao cair de alto, uma agachadinha.
// - Andando no ar (versão 0.20.45, decisão do dono): o corpo se joga para a frente, na direção
//   em que vai; pousando assim, dá uma cambalhota.
// - Deslizar para baixo no chão (versão 0.20.45): agacha até o fim da janela do lançador.
// Fases: null (no chão, normal), 'naParede', 'subindoNaBeirada', 'pulandoDaParede', 'caindo'.
import {
  animarPersonagem, aplicarPoseEscalando, aplicarPoseSubindoNaBeirada, aplicarPosePuloDaParede, aplicarPoseNoAr, somarPoseAgachado,
  aplicarPoseSeJogando, aplicarPoseDeCambalhota,
} from './animacaoDoPersonagem.js';
import { procurarParedeParaEscalar, prenderNaPosicao, lancarNoAr, estaNoAr, obterAlturaDoChao } from './terreno.js';

// ===== Valores para ajustar testando =====
const TEMPO_CORRENDO_CONTRA_A_PAREDE = 0.3; // segundos (decisão do dono)
const INTENSIDADE_PARA_CORRER = 0.6; // joystick a partir de 60% = correndo
const INTENSIDADE_PARA_AGARRAR_NO_AR = 0.35; // no ar, só apontar para a parede
const FOLEGO_MINIMO_PARA_AGARRAR = 0.15; // fração do fôlego da escalada (1 = cheio)
const VELOCIDADE_DE_SUBIDA = 2.2; // metros por segundo
const FOLEGO_POR_SEGUNDO_SUBINDO = 0.45; // decisão do dono: o fôlego cheio dá ~2,2 s subindo (~5 m)
const FOLEGO_POR_SEGUNDO_PENDURADO = 0.2; // ~5 s pendurado parado
const DISTANCIA_DO_CORPO_ATE_A_PAREDE = 0.3; // metros
const ALTURA_DAS_MAOS = 1.1; // a beirada ao alcance das mãos: sobe nela
const DURACAO_DA_SUBIDA_NA_BEIRADA = 0.45; // segundos
const DISTANCIA_PARA_DENTRO_DA_BEIRADA = 0.45; // onde os pés ficam lá em cima
const VELOCIDADE_DO_PULO_PARA_CIMA = 8.7; // metros por segundo (×1,34 com a gravidade 25)
const VELOCIDADE_DO_PULO_PARA_TRAS = 4.5;
const VELOCIDADE_AO_ESCORREGAR = 1.2; // sem fôlego: só se afasta um pouco da parede
const DURACAO_DO_GIRO_DO_PULO = 0.3; // segundos para virar para o lado oposto
const PASSADAS_DA_SUBIDA_POR_METRO = 1.4; // ritmo dos braços e pernas subindo
const TEMPO_NO_AR_PARA_AGACHAR = 0.3; // caiu de alto: agacha um instante ao pousar
// Versão 0.20.48 (decisão do dono): agachados e pose no ar bem mais marcados
const DURACAO_DA_AGACHADA = 0.4; // era 0,25
const QUANTO_AGACHA_AO_POUSAR = 1.3; // era 0,7 (passa de 1: agachamento bem fundo)
const SUAVIDADE_DA_POSE_NO_AR = 16; // entra rápido (era 8): a corrida não aparece no ar
const SUAVIDADE_DA_SUBIDA = 10; // troca da pose subindo para a pose caindo
const INTENSIDADE_PARA_SE_JOGAR = 0.3; // joystick a partir de 30% no ar: se joga para a frente
const PESO_PARA_A_CAMBALHOTA = 0.5; // pousou bem jogado para a frente: cambalhota
const DURACAO_DA_CAMBALHOTA = 0.5; // segundos
const ENTRADA_DO_AGACHADO_DO_DESLIZE = 0.08; // segundos para descer
const SAIDA_DO_AGACHADO_DO_DESLIZE = 0.15; // segundos para levantar no fim
const QUANTO_AGACHA_NO_DESLIZE = 1.3; // era 0,6
// =========================================

// Saída de procurarParedeParaEscalar (reaproveitada, nada é criado no loop)
const paredeEncontrada = { ehNoEixoX: true, sinal: 1, borda: 0, alturaDoTopo: 0 };

export function criarEstadoDaEscalada() {
  return {
    fase: null,
    tempoNaFase: 0,
    folego: 1, // fôlego escondido da escalada (0 a 1); volta inteiro ao pisar no chão
    tempoContraAParede: 0,
    // A parede agarrada
    ehNoEixoX: true,
    sinal: 1,
    borda: 0,
    alturaDoTopo: 0,
    faseDaSubida: 0,
    // Subindo na beirada: de onde sai
    inicioX: 0,
    inicioY: 0,
    inicioZ: 0,
    // Pulo: para onde vai (metros por segundo) e o giro do corpo
    impulsoX: 0,
    impulsoZ: 0,
    anguloDaParede: 0,
    anguloDeSaida: 0,
    // No ar e pouso
    tempoNoAr: 0,
    pesoDaPoseNoAr: 0,
    agachada: 0,
    pesoDoSeJogar: 0, // 0 a 1: andando no ar, o corpo se joga para a frente
    tempoDaCambalhota: -1, // segundos desde o começo da cambalhota (-1 = sem cambalhota)
    duracaoDoAgachadoDoDeslize: 0, // deslizou para baixo no chão: agacha por esse tempo
    tempoAgachadoPeloDeslize: 0,
    alturaAnterior: 0, // para saber se está subindo ou caindo
    pesoDaSubida: 0, // 1 = subindo, 0 = caindo (suavizado)
  };
}

// Volta tudo ao normal (começo da missão, desmaio)
export function pararEscalada(jogador, combate) {
  const escalada = jogador.escalada;
  escalada.fase = null;
  escalada.tempoContraAParede = 0;
  escalada.impulsoX = 0;
  escalada.impulsoZ = 0;
  escalada.tempoNoAr = 0;
  escalada.pesoDaPoseNoAr = 0;
  escalada.agachada = 0;
  escalada.pesoDoSeJogar = 0;
  escalada.tempoDaCambalhota = -1;
  escalada.duracaoDoAgachadoDoDeslize = 0;
  if (combate) combate.bracosOcupados = false;
}

// Está agarrado na parede (ou subindo na beirada)? Aí o joystick não anda e não dá para atacar.
export function estaEscalando(jogador) {
  return jogador.escalada.fase === 'naParede' || jogador.escalada.fase === 'subindoNaBeirada';
}

// A parede sumiu (árvore derrubada): larga e cai
export function largarDaParede(jogador, combate) {
  if (estaEscalando(jogador)) soltarDaParede(jogador, combate, VELOCIDADE_AO_ESCORREGAR, 0);
}

// Chamado a cada quadro depois de moverJogador: conta o tempo correndo contra uma parede alta
// e agarra nela quando passar de TEMPO_CORRENDO_CONTRA_A_PAREDE. No ar, agarra na hora.
export function verificarComecoDaEscalada(jogador, combate, joystick, segundos) {
  const escalada = jogador.escalada;
  const posicao = jogador.modelo.position;
  const intensidade = Math.hypot(joystick.direcaoX, joystick.direcaoY);
  const estaNoArAgora = estaNoAr(posicao);
  const faseLivre = escalada.fase === null || escalada.fase === 'pulandoDaParede' || escalada.fase === 'caindo';
  const podeAgarrar = faseLivre && joystick.estaAtivo &&
    intensidade >= (estaNoArAgora ? INTENSIDADE_PARA_AGARRAR_NO_AR : INTENSIDADE_PARA_CORRER) &&
    !combate.ataqueAereo && !combate.empurrao && escalada.folego >= FOLEGO_MINIMO_PARA_AGARRAR &&
    (estaNoArAgora || !combate.golpe) &&
    procurarParedeParaEscalar(posicao.x, posicao.z, posicao.y, joystick.direcaoX, joystick.direcaoY, paredeEncontrada);
  if (!podeAgarrar) {
    escalada.tempoContraAParede = 0;
    return;
  }
  escalada.tempoContraAParede += segundos;
  if (estaNoArAgora || escalada.tempoContraAParede >= TEMPO_CORRENDO_CONTRA_A_PAREDE) agarrarAParede(jogador, combate);
}

function agarrarAParede(jogador, combate) {
  const escalada = jogador.escalada;
  const posicao = jogador.modelo.position;
  escalada.fase = 'naParede';
  escalada.tempoNaFase = 0;
  escalada.tempoContraAParede = 0;
  escalada.ehNoEixoX = paredeEncontrada.ehNoEixoX;
  escalada.sinal = paredeEncontrada.sinal;
  escalada.borda = paredeEncontrada.borda;
  escalada.alturaDoTopo = paredeEncontrada.alturaDoTopo;
  escalada.faseDaSubida = 0;
  escalada.impulsoX = 0; // agarrou no meio de um pulo: o pulo acaba
  escalada.impulsoZ = 0;
  escalada.tempoNoAr = 0;
  combate.golpe = null; // agarrou no meio do ataque pesado: o golpe acaba
  combate.temToqueGuardado = false;
  // Encosta na parede e vira de frente para ela
  if (escalada.ehNoEixoX) posicao.x = escalada.borda - escalada.sinal * DISTANCIA_DO_CORPO_ATE_A_PAREDE;
  else posicao.z = escalada.borda - escalada.sinal * DISTANCIA_DO_CORPO_ATE_A_PAREDE;
  escalada.anguloDaParede = escalada.ehNoEixoX ? (escalada.sinal > 0 ? Math.PI / 2 : -Math.PI / 2) : (escalada.sinal > 0 ? 0 : Math.PI);
  jogador.anguloDoCorpo = escalada.anguloDaParede;
  jogador.modelo.rotation.y = escalada.anguloDaParede;
  jogador.velocidadeDeGiro = 0;
  prenderNaPosicao(posicao);
  combate.bracosOcupados = true; // sem guarda e sem ataque enquanto escala
}

// Chamado a cada quadro ANTES de moverJogador. Devolve true se a escalada moveu o personagem
// neste quadro (aí moverJogador não é chamado).
export function atualizarEscalada(jogador, combate, joystick, segundos, podeSubir) {
  const escalada = jogador.escalada;
  escalada.tempoNaFase += segundos;
  if (escalada.fase === 'naParede') {
    // Levou um golpe: solta da parede
    if (combate.empurrao) {
      soltarDaParede(jogador, combate, VELOCIDADE_AO_ESCORREGAR, 0);
      return false;
    }
    // Soltou o dedo: pulo da parede (decisão do dono)
    if (!joystick.estaAtivo) {
      soltarDaParede(jogador, combate, VELOCIDADE_DO_PULO_PARA_TRAS, VELOCIDADE_DO_PULO_PARA_CIMA);
      escalada.fase = 'pulandoDaParede';
      return false;
    }
    subirNaParede(jogador, combate, joystick, segundos, podeSubir);
    return escalada.fase === 'naParede' || escalada.fase === 'subindoNaBeirada';
  }
  if (escalada.fase === 'subindoNaBeirada') {
    subirNaBeirada(jogador, combate);
    return true;
  }
  return false;
}

function subirNaParede(jogador, combate, joystick, segundos, podeSubir) {
  const escalada = jogador.escalada;
  const posicao = jogador.modelo.position;
  // Quanto o joystick aponta para a parede: só sobe empurrando para ela
  const paraAParede = escalada.sinal * (escalada.ehNoEixoX ? joystick.direcaoX : joystick.direcaoY);
  const estaSubindo = podeSubir && paraAParede > 0.3;
  if (estaSubindo) {
    const subida = VELOCIDADE_DE_SUBIDA * Math.min(1, paraAParede) * segundos;
    posicao.y += subida;
    escalada.faseDaSubida += subida * PASSADAS_DA_SUBIDA_POR_METRO * Math.PI;
  }
  escalada.folego = Math.max(0, escalada.folego - (estaSubindo ? FOLEGO_POR_SEGUNDO_SUBINDO : FOLEGO_POR_SEGUNDO_PENDURADO) * segundos);
  prenderNaPosicao(posicao);

  // Pose: animação normal parada por baixo (cuida da arma de 2 mãos), escalada por cima
  animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundos, 0, 0);
  aplicarPoseEscalando(jogador.juntas, escalada.faseDaSubida, Math.min(1, escalada.tempoNaFase / 0.1));

  // A beirada chegou ao alcance das mãos: sobe nela
  if (posicao.y + ALTURA_DAS_MAOS >= escalada.alturaDoTopo) {
    escalada.fase = 'subindoNaBeirada';
    escalada.tempoNaFase = 0;
    escalada.inicioX = posicao.x;
    escalada.inicioY = posicao.y;
    escalada.inicioZ = posicao.z;
    return;
  }
  // Acabou o fôlego: escorrega e cai
  if (escalada.folego <= 0) soltarDaParede(jogador, combate, VELOCIDADE_AO_ESCORREGAR, 0);
}

// O corpo sobe até o topo e depois anda para dentro da beirada
function subirNaBeirada(jogador, combate) {
  const escalada = jogador.escalada;
  const posicao = jogador.modelo.position;
  const proporcao = Math.min(1, escalada.tempoNaFase / DURACAO_DA_SUBIDA_NA_BEIRADA);
  const subida = Math.min(1, proporcao / 0.6);
  const avanco = Math.max(0, (proporcao - 0.35) / 0.65);
  posicao.y = escalada.inicioY + (escalada.alturaDoTopo - escalada.inicioY) * (1 - (1 - subida) * (1 - subida));
  const paraDentro = (DISTANCIA_DO_CORPO_ATE_A_PAREDE + DISTANCIA_PARA_DENTRO_DA_BEIRADA) * avanco * escalada.sinal;
  if (escalada.ehNoEixoX) posicao.x = escalada.inicioX + paraDentro;
  else posicao.z = escalada.inicioZ + paraDentro;
  prenderNaPosicao(posicao);
  animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, 0, 0, 0);
  aplicarPoseSubindoNaBeirada(jogador.juntas, proporcao);
  if (proporcao >= 1) {
    escalada.fase = null;
    combate.bracosOcupados = false;
    posicao.y = obterAlturaDoChao(posicao.x, posicao.z, escalada.alturaDoTopo);
    prenderNaPosicao(posicao);
  }
}

// Larga a parede: vai para trás (para longe dela) e, no pulo, para cima e girando
function soltarDaParede(jogador, combate, velocidadeParaTras, velocidadeParaCima) {
  const escalada = jogador.escalada;
  const posicao = jogador.modelo.position;
  escalada.fase = 'caindo';
  escalada.tempoNaFase = 0;
  escalada.tempoNoAr = 0;
  escalada.impulsoX = escalada.ehNoEixoX ? -escalada.sinal * velocidadeParaTras : 0;
  escalada.impulsoZ = escalada.ehNoEixoX ? 0 : -escalada.sinal * velocidadeParaTras;
  combate.bracosOcupados = false;
  prenderNaPosicao(posicao);
  if (velocidadeParaCima > 0) {
    // Pulo: fica virado para o lado oposto à parede (o giro é animado em animarNoAr)
    escalada.anguloDeSaida = escalada.anguloDaParede + Math.PI;
    jogador.anguloDoCorpo = Math.atan2(Math.sin(escalada.anguloDeSaida), Math.cos(escalada.anguloDeSaida));
    lancarNoAr(posicao, velocidadeParaCima);
  }
}

// Deslizou para baixo no chão (telaDeMissao.js): agacha por esse tempo (0 = levanta já)
export function agacharPeloDeslize(jogador, duracao) {
  const escalada = jogador.escalada;
  escalada.duracaoDoAgachadoDoDeslize = duracao;
  escalada.tempoAgachadoPeloDeslize = 0;
}

// Chamado a cada quadro depois de moverJogador (fora da parede): pose no ar, giro do pulo,
// se jogar no ar e cambalhota, agachadinha ao pousar de alto e o agachado do deslize.
// Também ajusta a sombra no chão. intensidadeDoJoystick: 0 a 1; combate: para não brigar com
// os golpes e o mergulho.
export function animarNoAr(jogador, segundos, intensidadeDoJoystick = 0, combate = null) {
  const escalada = jogador.escalada;
  const posicao = jogador.modelo.position;
  const partes = jogador.juntas;
  const alturaDoChao = obterAlturaDoChao(posicao.x, posicao.z, posicao.y);
  // Sombra redonda no chão embaixo do corpo (pulando, escalando, caindo de um andar): mostra
  // onde ele vai cair; quanto mais alto, menor e mais clara
  const alturaAcimaDoChao = Math.max(0, posicao.y - alturaDoChao);
  jogador.sombra.position.y = -alturaAcimaDoChao + 0.02;
  const encolhida = 1 / (1 + alturaAcimaDoChao * 0.08);
  jogador.sombra.scale.setScalar(Math.max(0.5, encolhida));
  jogador.sombra.material.opacity = 0.4 * Math.max(0.45, encolhida);
  if (estaEscalando(jogador)) {
    escalada.pesoDoSeJogar = 0;
    escalada.tempoDaCambalhota = -1;
    return;
  }

  const estaNoArAgora = estaNoAr(posicao);
  const estaSubindo = estaNoArAgora && posicao.y > escalada.alturaAnterior + 0.001;
  escalada.alturaAnterior = posicao.y;
  escalada.pesoDaSubida += ((estaSubindo ? 1 : 0) - escalada.pesoDaSubida) * (1 - Math.exp(-SUAVIDADE_DA_SUBIDA * segundos));
  const estaAtacando = Boolean(combate && (combate.golpe || combate.ataqueAereo));
  if (estaNoArAgora) {
    escalada.tempoNoAr += segundos;
    escalada.tempoDaCambalhota = -1;
  } else {
    // Pousou: o pulo e o impulso acabam; caiu de alto, agacha um instante. O fôlego da escalada volta.
    // Pousou se jogando para a frente: cambalhota no lugar da agachadinha.
    escalada.folego = 1;
    if (escalada.tempoNoAr > 0 && escalada.pesoDoSeJogar >= PESO_PARA_A_CAMBALHOTA && !estaAtacando) {
      escalada.tempoDaCambalhota = 0;
    } else if (escalada.tempoNoAr >= TEMPO_NO_AR_PARA_AGACHAR) {
      escalada.agachada = 1;
    }
    escalada.tempoNoAr = 0;
    escalada.pesoDoSeJogar = 0;
    if (escalada.fase === 'pulandoDaParede' || escalada.fase === 'caindo') {
      escalada.fase = null;
      escalada.impulsoX = 0;
      escalada.impulsoZ = 0;
    }
  }

  // Pose no ar: o pulo da parede tem a sua; caindo de uma beirada, braços abertos
  const fracao = 1 - Math.exp(-SUAVIDADE_DA_POSE_NO_AR * segundos);
  escalada.pesoDaPoseNoAr += ((estaNoArAgora ? 1 : 0) - escalada.pesoDaPoseNoAr) * fracao;
  if (escalada.fase === 'pulandoDaParede') {
    aplicarPosePuloDaParede(partes, escalada.tempoNaFase, Math.max(escalada.pesoDaPoseNoAr, 0.6));
    // Gira do lado da parede para o lado oposto
    const giro = Math.min(1, escalada.tempoNaFase / DURACAO_DO_GIRO_DO_PULO);
    const suave = giro * giro * (3 - 2 * giro);
    jogador.modelo.rotation.y = escalada.anguloDaParede + Math.PI * suave;
    if (giro >= 1) jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  } else if (escalada.pesoDaPoseNoAr > 0.01 && escalada.tempoNoAr > 0.03) {
    aplicarPoseNoAr(partes, escalada.tempoNoAr, escalada.pesoDaPoseNoAr, escalada.pesoDaSubida);
    // Andando no ar (sem golpe nem mergulho): se joga para a frente, por cima da pose no ar
    const querSeJogar = intensidadeDoJoystick >= INTENSIDADE_PARA_SE_JOGAR && !estaAtacando;
    escalada.pesoDoSeJogar += ((querSeJogar ? 1 : 0) - escalada.pesoDoSeJogar) * fracao;
    if (escalada.pesoDoSeJogar > 0.01) aplicarPoseSeJogando(partes, escalada.tempoNoAr, escalada.pesoDoSeJogar * escalada.pesoDaPoseNoAr);
  }

  // Cambalhota: um golpe, um pulo ou a escalada cortam
  if (escalada.tempoDaCambalhota >= 0) {
    escalada.tempoDaCambalhota += segundos;
    const progresso = escalada.tempoDaCambalhota / DURACAO_DA_CAMBALHOTA;
    if (progresso >= 1 || estaAtacando || escalada.fase) escalada.tempoDaCambalhota = -1;
    else aplicarPoseDeCambalhota(partes, progresso);
  }

  // Agachado do deslize para baixo: desce rápido e levanta no fim (no ar não agacha)
  if (escalada.duracaoDoAgachadoDoDeslize > 0) {
    escalada.tempoAgachadoPeloDeslize += segundos;
    const tempo = escalada.tempoAgachadoPeloDeslize;
    const duracao = escalada.duracaoDoAgachadoDoDeslize;
    if (tempo >= duracao || estaNoArAgora) {
      escalada.duracaoDoAgachadoDoDeslize = 0;
    } else {
      const peso = Math.min(1, tempo / ENTRADA_DO_AGACHADO_DO_DESLIZE, (duracao - tempo) / SAIDA_DO_AGACHADO_DO_DESLIZE);
      somarPoseAgachado(partes, QUANTO_AGACHA_NO_DESLIZE * peso);
    }
  }

  if (escalada.agachada > 0) {
    somarPoseAgachado(partes, QUANTO_AGACHA_AO_POUSAR * Math.min(1, escalada.agachada * 2)); // fica embaixo e levanta no fim
    escalada.agachada = Math.max(0, escalada.agachada - segundos / DURACAO_DA_AGACHADA);
  }
}
