// Combate do jogador (GDD 5.2 e 9), por enquanto com MÃOS LEVES:
// - Modo de ataque: só nas missões; o toque com dois dedos liga e desliga.
// - Toque rápido (no modo de ataque) = soco. Mão leve: 1 toque = golpe na hora, multiplicador 1x.
// - As mãos se revezam (direita, esquerda, direita...). Uma mão só passa a vez quando
//   termina o golpe; um toque durante o golpe fica guardado e sai logo depois.
// - O golpe sai para onde o personagem está virado.
// - Deslizar (no modo de ataque) = esquiva na direção do deslize, com um pequeno cooldown.
//   A esquiva NÃO deixa o jogador invulnerável: só tira ele do lugar.
// - Vida: o jogador tem uma barra de vida; levar dano empurra para longe.
import { aplicarPoseDeSoco, somarPoseDeGuarda, somarPoseDeEsquiva } from './animacaoDoPersonagem.js';
import { manterDentroDoMapa } from './jogador.js';

export const VIDA_MAXIMA_DO_JOGADOR = 100;
const DANO_BASE_DA_MAO_LEVE = 40; // GDD 9.1 (exemplo: dano base 40)
const MULTIPLICADOR_DA_MAO_LEVE = 1;

// Golpe da mão leve (em segundos)
const DURACAO_DO_GOLPE = 0.28;
const MOMENTO_DO_IMPACTO = 0.09; // quando o braço chega lá na frente e o golpe acerta
const ALCANCE_DO_GOLPE = 1.35; // metros
const ANGULO_DO_GOLPE = 0.9; // radianos para cada lado da frente do personagem

// Esquiva [PROPOSTA nos valores]
const DISTANCIA_DA_ESQUIVA = 2.6;
const DURACAO_DA_ESQUIVA = 0.22;
export const COOLDOWN_DA_ESQUIVA = 0.9;

// Ao levar dano: empurrão e um tempinho sem levar dano de novo (para a armadilha não tirar
// vida a cada quadro). Isso não é invulnerabilidade da esquiva: vale só depois de um acerto.
const DISTANCIA_DO_EMPURRAO = 1.6;
const DURACAO_DO_EMPURRAO = 0.25;
const TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO = 1.0;
const SUAVIDADE_DA_GUARDA = 10;

export function criarEstadoDeCombate() {
  return {
    estaEmModoDeAtaque: false,
    pesoDaGuarda: 0, // 0 a 1: punhos subindo e descendo suavemente
    vida: VIDA_MAXIMA_DO_JOGADOR,
    maoDaVez: 'direita',
    golpe: null, // { lado, tempo, jaAcertou }
    temToqueGuardado: false,
    esquiva: null, // { direcaoX, direcaoZ, tempo }
    cooldownDaEsquiva: 0,
    empurrao: null, // { direcaoX, direcaoZ, tempo }
    tempoSemDano: 0,
  };
}

export function alternarModoDeAtaque(combate) {
  combate.estaEmModoDeAtaque = !combate.estaEmModoDeAtaque;
  return combate.estaEmModoDeAtaque;
}

// Toque rápido no modo de ataque
export function tentarAtacar(combate) {
  if (!combate.estaEmModoDeAtaque || combate.esquiva) return;
  if (combate.golpe) {
    combate.temToqueGuardado = true; // sai assim que a mão atual terminar
    return;
  }
  comecarGolpe(combate);
}

function comecarGolpe(combate) {
  combate.golpe = { lado: combate.maoDaVez, tempo: 0, jaAcertou: false };
  combate.temToqueGuardado = false;
}

// Deslize no modo de ataque. direcaoX/direcaoZ: direção do deslize no chão (tamanho 1).
// Devolve true se a esquiva saiu (false se ainda está no cooldown).
export function tentarEsquivar(combate, jogador, direcaoX, direcaoZ) {
  if (!combate.estaEmModoDeAtaque || combate.esquiva || combate.cooldownDaEsquiva > 0) return false;
  combate.esquiva = { direcaoX, direcaoZ, tempo: 0 };
  combate.cooldownDaEsquiva = COOLDOWN_DA_ESQUIVA;
  combate.golpe = null; // a esquiva interrompe o soco
  combate.temToqueGuardado = false;
  // O corpo vira para onde vai esquivar
  jogador.anguloDoCorpo = Math.atan2(direcaoX, direcaoZ);
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  return true;
}

// Dano no jogador, vindo de "origem" (posição { x, z }): perde vida e é empurrado para longe.
// Devolve true se tirou vida (false se estava no tempinho sem dano depois de outro acerto).
export function causarDanoNoJogador(combate, jogador, dano, origemX, origemZ) {
  if (combate.tempoSemDano > 0) return false;
  combate.vida = Math.max(0, combate.vida - dano);
  combate.tempoSemDano = TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO;
  const distanciaX = jogador.modelo.position.x - origemX;
  const distanciaZ = jogador.modelo.position.z - origemZ;
  const distancia = Math.hypot(distanciaX, distanciaZ) || 1;
  combate.empurrao = { direcaoX: distanciaX / distancia, direcaoZ: distanciaZ / distancia, tempo: 0 };
  // Levar um golpe cancela o soco (GDD 9.3: perde a carga; para a mão leve, perde o golpe)
  combate.golpe = null;
  combate.temToqueGuardado = false;
  return true;
}

// Chamado a cada quadro DEPOIS de moverJogador (que já fez a animação normal).
// alvos: lista de { x, z, receberGolpe(dano) } que podem ser acertados.
// Devolve true enquanto a esquiva ou o empurrão estão movendo o jogador (o joystick espera).
export function atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos) {
  const partes = jogador.juntas;
  const posicao = jogador.modelo.position;
  combate.cooldownDaEsquiva = Math.max(0, combate.cooldownDaEsquiva - segundosDesdeUltimoQuadro);
  combate.tempoSemDano = Math.max(0, combate.tempoSemDano - segundosDesdeUltimoQuadro);

  // Guarda: punhos sobem no modo de ataque
  const fracao = 1 - Math.exp(-SUAVIDADE_DA_GUARDA * segundosDesdeUltimoQuadro);
  combate.pesoDaGuarda += ((combate.estaEmModoDeAtaque ? 1 : 0) - combate.pesoDaGuarda) * fracao;
  somarPoseDeGuarda(partes, combate.pesoDaGuarda);

  let estaSendoMovido = false;

  // Empurrão depois de levar dano
  if (combate.empurrao) {
    const empurrao = combate.empurrao;
    empurrao.tempo += segundosDesdeUltimoQuadro;
    const passo = (DISTANCIA_DO_EMPURRAO / DURACAO_DO_EMPURRAO) * segundosDesdeUltimoQuadro;
    posicao.x += empurrao.direcaoX * passo;
    posicao.z += empurrao.direcaoZ * passo;
    manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
    if (empurrao.tempo >= DURACAO_DO_EMPURRAO) combate.empurrao = null;
    estaSendoMovido = true;
  }

  // Esquiva: arranque rápido na direção do deslize
  if (combate.esquiva) {
    const esquiva = combate.esquiva;
    esquiva.tempo += segundosDesdeUltimoQuadro;
    const proporcao = Math.min(esquiva.tempo / DURACAO_DA_ESQUIVA, 1);
    const passo = (DISTANCIA_DA_ESQUIVA / DURACAO_DA_ESQUIVA) * segundosDesdeUltimoQuadro;
    posicao.x += esquiva.direcaoX * passo;
    posicao.z += esquiva.direcaoZ * passo;
    manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
    somarPoseDeEsquiva(partes, Math.sin(proporcao * Math.PI));
    if (esquiva.tempo >= DURACAO_DA_ESQUIVA) combate.esquiva = null;
    estaSendoMovido = true;
  }

  // Golpe da mão leve
  if (combate.golpe) {
    const golpe = combate.golpe;
    golpe.tempo += segundosDesdeUltimoQuadro;
    // Braço vai rápido até o impacto e volta mais devagar
    const intensidade = golpe.tempo < MOMENTO_DO_IMPACTO
      ? golpe.tempo / MOMENTO_DO_IMPACTO
      : 1 - (golpe.tempo - MOMENTO_DO_IMPACTO) / (DURACAO_DO_GOLPE - MOMENTO_DO_IMPACTO);
    aplicarPoseDeSoco(partes, golpe.lado, Math.max(0, Math.min(1, intensidade)));

    if (!golpe.jaAcertou && golpe.tempo >= MOMENTO_DO_IMPACTO) {
      golpe.jaAcertou = true;
      acertarAlvosNaFrente(jogador, alvos, DANO_BASE_DA_MAO_LEVE * MULTIPLICADOR_DA_MAO_LEVE);
    }
    if (golpe.tempo >= DURACAO_DO_GOLPE) {
      // Terminou: a outra mão fica com a vez
      combate.maoDaVez = golpe.lado === 'direita' ? 'esquerda' : 'direita';
      combate.golpe = null;
      if (combate.temToqueGuardado) comecarGolpe(combate);
    }
  }

  return estaSendoMovido;
}

// Acerta todos os alvos perto e na frente do personagem
function acertarAlvosNaFrente(jogador, alvos, dano) {
  const posicao = jogador.modelo.position;
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  for (const alvo of alvos) {
    const distanciaX = alvo.x - posicao.x;
    const distanciaZ = alvo.z - posicao.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia > ALCANCE_DO_GOLPE + (alvo.raio || 0)) continue;
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (cossenoDoAngulo >= Math.cos(ANGULO_DO_GOLPE)) alvo.receberGolpe(dano, frenteX, frenteZ);
  }
}
