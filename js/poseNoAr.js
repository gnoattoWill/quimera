// Pose do personagem no ar e no pouso (o que sobrou da escalada, que saiu na versão 1.0.2
// junto com a escalada e o pulo da parede, decisão do dono). O personagem ainda sai do chão
// (pulo, golpe de chefe que joga longe):
// - No ar há uma pose própria e, ao cair de alto, uma agachadinha.
// - Andando no ar (versão 0.20.45, decisão do dono): o corpo se joga para a frente, na direção
//   em que vai; pousando assim, dá uma cambalhota.
// - A sombra redonda no chão encolhe e clareia quanto mais alto ele está.
import {
  aplicarPoseNoAr, somarPoseAgachado, aplicarPoseSeJogando, aplicarPoseDeCambalhota,
} from './animacaoDoPersonagem.js';
import { estaNoAr, obterAlturaDoChao } from './terreno.js';
import { ALTURA_DA_SOMBRA } from './manchaNoChao.js';

// ===== Valores para ajustar testando =====
const TEMPO_NO_AR_PARA_AGACHAR = 0.3; // caiu de alto: agacha um instante ao pousar
const DURACAO_DA_AGACHADA = 0.4;
const QUANTO_AGACHA_AO_POUSAR = 1.3; // passa de 1: agachamento bem fundo
const SUAVIDADE_DA_POSE_NO_AR = 16; // entra rápido: a corrida não aparece no ar
const SUAVIDADE_DA_SUBIDA = 10; // troca da pose subindo para a pose caindo
const INTENSIDADE_PARA_SE_JOGAR = 0.3; // joystick a partir de 30% no ar: se joga para a frente
const PESO_PARA_A_CAMBALHOTA = 0.5; // pousou bem jogado para a frente: cambalhota
const DURACAO_DA_CAMBALHOTA = 0.5; // segundos
// ========================================

export function criarEstadoNoAr() {
  return {
    tempoNoAr: 0,
    pesoDaPoseNoAr: 0,
    agachada: 0,
    pesoDoSeJogar: 0, // 0 a 1: andando no ar, o corpo se joga para a frente
    tempoDaCambalhota: -1, // segundos desde o começo da cambalhota (-1 = sem cambalhota)
    alturaAnterior: 0, // para saber se está subindo ou caindo
    pesoDaSubida: 0, // 1 = subindo, 0 = caindo (suavizado)
  };
}

// Volta tudo ao normal (começo da missão, desmaio)
export function pararPoseNoAr(jogador) {
  const noAr = jogador.noAr;
  noAr.tempoNoAr = 0;
  noAr.pesoDaPoseNoAr = 0;
  noAr.agachada = 0;
  noAr.pesoDoSeJogar = 0;
  noAr.tempoDaCambalhota = -1;
}

// Chamado a cada quadro depois de moverJogador: pose no ar, se jogar no ar, cambalhota e
// agachadinha ao pousar de alto. Também ajusta a sombra no chão.
// intensidadeDoJoystick: 0 a 1; combate: para não brigar com os golpes.
export function animarNoAr(jogador, segundos, intensidadeDoJoystick = 0, combate = null) {
  const noAr = jogador.noAr;
  const posicao = jogador.modelo.position;
  const partes = jogador.juntas;
  const alturaDoChao = obterAlturaDoChao(posicao.x, posicao.z, posicao.y);
  // Sombra redonda no chão embaixo do corpo: mostra onde ele vai cair
  const alturaAcimaDoChao = Math.max(0, posicao.y - alturaDoChao);
  jogador.sombra.position.y = -alturaAcimaDoChao + ALTURA_DA_SOMBRA;
  const encolhida = 1 / (1 + alturaAcimaDoChao * 0.08);
  jogador.sombra.scale.setScalar(Math.max(0.5, encolhida));
  jogador.sombra.material.opacity = 0.4 * Math.max(0.45, encolhida);

  const estaNoArAgora = estaNoAr(posicao);
  const estaSubindo = estaNoArAgora && posicao.y > noAr.alturaAnterior + 0.001;
  noAr.alturaAnterior = posicao.y;
  noAr.pesoDaSubida += ((estaSubindo ? 1 : 0) - noAr.pesoDaSubida) * (1 - Math.exp(-SUAVIDADE_DA_SUBIDA * segundos));
  const estaAtacando = Boolean(combate && combate.golpe);
  if (estaNoArAgora) {
    noAr.tempoNoAr += segundos;
    noAr.tempoDaCambalhota = -1;
  } else {
    // Pousou: caiu de alto, agacha um instante; pousou se jogando para a frente, cambalhota
    if (noAr.tempoNoAr > 0 && noAr.pesoDoSeJogar >= PESO_PARA_A_CAMBALHOTA && !estaAtacando) {
      noAr.tempoDaCambalhota = 0;
    } else if (noAr.tempoNoAr >= TEMPO_NO_AR_PARA_AGACHAR) {
      noAr.agachada = 1;
    }
    noAr.tempoNoAr = 0;
    noAr.pesoDoSeJogar = 0;
  }

  // Pose no ar: braços abertos; andando, se joga para a frente por cima dela
  const fracao = 1 - Math.exp(-SUAVIDADE_DA_POSE_NO_AR * segundos);
  noAr.pesoDaPoseNoAr += ((estaNoArAgora ? 1 : 0) - noAr.pesoDaPoseNoAr) * fracao;
  if (noAr.pesoDaPoseNoAr > 0.01 && noAr.tempoNoAr > 0.03) {
    aplicarPoseNoAr(partes, noAr.tempoNoAr, noAr.pesoDaPoseNoAr, noAr.pesoDaSubida);
    const querSeJogar = intensidadeDoJoystick >= INTENSIDADE_PARA_SE_JOGAR && !estaAtacando;
    noAr.pesoDoSeJogar += ((querSeJogar ? 1 : 0) - noAr.pesoDoSeJogar) * fracao;
    if (noAr.pesoDoSeJogar > 0.01) aplicarPoseSeJogando(partes, noAr.tempoNoAr, noAr.pesoDoSeJogar * noAr.pesoDaPoseNoAr);
  }

  // Cambalhota: um golpe corta
  if (noAr.tempoDaCambalhota >= 0) {
    noAr.tempoDaCambalhota += segundos;
    const progresso = noAr.tempoDaCambalhota / DURACAO_DA_CAMBALHOTA;
    if (progresso >= 1 || estaAtacando) noAr.tempoDaCambalhota = -1;
    else aplicarPoseDeCambalhota(partes, progresso);
  }

  if (noAr.agachada > 0) {
    somarPoseAgachado(partes, QUANTO_AGACHA_AO_POUSAR * Math.min(1, noAr.agachada * 2)); // fica embaixo e levanta no fim
    noAr.agachada = Math.max(0, noAr.agachada - segundos / DURACAO_DA_AGACHADA);
  }
}
