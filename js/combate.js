// Combate do jogador (GDD 5.2 e 9):
// - Modo de ataque: só nas missões; o toque com dois dedos liga e desliga.
// - Toque rápido (no modo de ataque) ataca com a mão da vez. As mãos se revezam
//   (direita, esquerda...). Uma mão só passa a vez quando termina o golpe; um toque
//   durante o golpe fica guardado e sai logo depois.
// - Peso da mão (GDD 9.1):
//     leve:    1 toque  → golpe na hora (1x)
//     média:   2 toques → 1º recua o braço, 2º soca (2,5x)
//     pesada:  3 toques → 1º e 2º recuam cada vez mais, 3º golpeia (4x)
// - Carga (GDD 9.3): não zera na hora se o jogador parar de tocar, mas parada demais perde
//   um toque a cada 2,5 s; com carga, anda mais devagar;
//   levar um golpe empurra para longe e PERDE a carga.
// - Impacto: passo para a frente, pausa de impacto (o jogo congela um instante), tremor e
//   estrela de impacto; mais fortes quanto mais pesada a mão.
// - Deslizar (no modo de ataque) = esquiva, com cooldown e SEM invulnerabilidade.
import { aplicarPoseDeGolpe, somarPoseDeGuarda, somarPoseDeEsquiva } from './animacaoDoPersonagem.js';
import { manterDentroDoMapa } from './jogador.js';

export const VIDA_MAXIMA_DO_JOGADOR = 100;
export const PESOS_DAS_MAOS = ['leve', 'media', 'pesada'];
export const NOMES_DOS_PESOS = { leve: 'Leve', media: 'Média', pesada: 'Pesada' };
const DANO_BASE = 40; // GDD 9.1: o dano base vem da origem da mão, não do peso

// Como cada peso de mão golpeia. Tempos em segundos, distâncias em metros.
const GOLPES = {
  leve: {
    toques: 1, multiplicador: 1, velocidadeCarregando: 1,
    preparo: 0.05, impacto: 0.11, duracao: 0.34, // preparo: recua o braço antes de soltar (só a leve)
    passo: 0.3, alcance: 1.35, pausaDeImpacto: 0.06, tremor: 0.05, forca: 0,
  },
  media: {
    toques: 2, multiplicador: 2.5, velocidadeCarregando: 0.55,
    preparo: 0, impacto: 0.1, duracao: 0.45,
    passo: 0.5, alcance: 1.5, pausaDeImpacto: 0.1, tremor: 0.11, forca: 0.5,
  },
  pesada: {
    toques: 3, multiplicador: 4, velocidadeCarregando: 0.38,
    preparo: 0, impacto: 0.13, duracao: 0.6,
    passo: 0.75, alcance: 1.7, pausaDeImpacto: 0.15, tremor: 0.2, forca: 1,
  },
};
const ANGULO_DO_GOLPE = 0.9; // radianos para cada lado da frente do personagem
const VELOCIDADE_DURANTE_O_GOLPE = 0.5;
const SUAVIDADE_DO_RECUO = 18; // quão rápido o braço vai para a posição de carga
// Carga parada se desfaz com o tempo: a cada TEMPO_PARA_PERDER_UM_TOQUE sem tocar, perde um toque
const TEMPO_PARA_PERDER_UM_TOQUE = 2.5; // segundos [PROPOSTA]
const AVISO_ANTES_DE_PERDER_A_CARGA = 0.8; // segundos: as bolinhas piscam antes de perder

// Esquiva [PROPOSTA nos valores]
const DISTANCIA_DA_ESQUIVA = 2.6;
const DURACAO_DA_ESQUIVA = 0.22;
export const COOLDOWN_DA_ESQUIVA = 0.9;

// Ao levar dano: empurrão e um tempinho sem levar dano de novo
const DISTANCIA_DO_EMPURRAO = 1.6;
const DURACAO_DO_EMPURRAO = 0.25;
const TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO = 1.0;
const SUAVIDADE_DA_GUARDA = 10;

export function criarEstadoDeCombate() {
  return {
    estaEmModoDeAtaque: false,
    pesoDaGuarda: 0,
    vida: VIDA_MAXIMA_DO_JOGADOR,
    pesosDasMaos: { direita: 'leve', esquerda: 'leve' },
    maoDaVez: 'direita',
    carga: null, // { lado, toques, tempoParada }: braço recuado esperando o próximo toque
    recuoAtual: 0, // 0 a 1: quanto o braço está recuado agora (para animar suave)
    golpe: null, // { lado, peso, tempo, jaAcertou, recuoInicial }
    temToqueGuardado: false,
    esquiva: null,
    cooldownDaEsquiva: 0,
    empurrao: null,
    tempoSemDano: 0,
    pausaDeImpacto: 0, // > 0: o jogo fica congelado (quem chama controla)
    aoImpactar: null, // (informações do acerto) => efeitos visuais (quem chama coloca)
  };
}

export function alternarModoDeAtaque(combate) {
  combate.estaEmModoDeAtaque = !combate.estaEmModoDeAtaque;
  if (!combate.estaEmModoDeAtaque) combate.carga = null; // saindo do modo de ataque, solta a carga
  return combate.estaEmModoDeAtaque;
}

// Quantos toques de carga já foram dados e quantos são precisos (para o HUD)
export function lerCarga(combate) {
  const peso = combate.pesosDasMaos[combate.maoDaVez];
  const carga = combate.carga;
  return {
    toquesDados: carga ? carga.toques : 0,
    toquesNecessarios: GOLPES[peso].toques,
    peso,
    estaPerdendoCarga: Boolean(carga) && carga.tempoParada > TEMPO_PARA_PERDER_UM_TOQUE - AVISO_ANTES_DE_PERDER_A_CARGA,
  };
}

// Velocidade de andar agora (mais lento carregando ou golpeando)
export function medirMultiplicadorDeVelocidade(combate) {
  if (combate.golpe) return VELOCIDADE_DURANTE_O_GOLPE;
  if (combate.carga) return GOLPES[combate.pesosDasMaos[combate.carga.lado]].velocidadeCarregando;
  return 1;
}

// Toque rápido no modo de ataque
export function tentarAtacar(combate) {
  if (!combate.estaEmModoDeAtaque || combate.esquiva) return;
  if (combate.golpe) {
    combate.temToqueGuardado = true; // sai assim que a mão atual terminar
    return;
  }
  darToqueDeAtaque(combate);
}

function darToqueDeAtaque(combate) {
  combate.temToqueGuardado = false;
  const lado = combate.maoDaVez;
  const peso = combate.pesosDasMaos[lado];
  const toques = (combate.carga ? combate.carga.toques : 0) + 1;
  if (toques >= GOLPES[peso].toques) {
    // Último toque: solta o golpe, saindo do ponto em que o braço já estava recuado
    combate.golpe = { lado, peso, tempo: 0, jaAcertou: false, recuoInicial: combate.recuoAtual };
    combate.carga = null;
  } else {
    combate.carga = { lado, toques, tempoParada: 0 }; // recua mais o braço e espera o próximo toque
  }
}

// Deslize no modo de ataque. Devolve true se a esquiva saiu (false no cooldown).
export function tentarEsquivar(combate, jogador, direcaoX, direcaoZ) {
  if (!combate.estaEmModoDeAtaque || combate.esquiva || combate.cooldownDaEsquiva > 0) return false;
  combate.esquiva = { direcaoX, direcaoZ, tempo: 0 };
  combate.cooldownDaEsquiva = COOLDOWN_DA_ESQUIVA;
  combate.golpe = null; // a esquiva interrompe o golpe (a carga continua guardada)
  combate.temToqueGuardado = false;
  jogador.anguloDoCorpo = Math.atan2(direcaoX, direcaoZ);
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  return true;
}

// Dano no jogador vindo de "origem": perde vida, é empurrado e PERDE A CARGA (GDD 9.3).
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
  combate.carga = null;
  combate.temToqueGuardado = false;
  return true;
}

// Chamado a cada quadro DEPOIS de moverJogador (que já fez a animação normal).
// alvos: lista de { x, z, raio, receberGolpe(dano, frenteX, frenteZ, forca) }.
export function atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos) {
  const partes = jogador.juntas;
  const posicao = jogador.modelo.position;
  combate.cooldownDaEsquiva = Math.max(0, combate.cooldownDaEsquiva - segundosDesdeUltimoQuadro);
  combate.tempoSemDano = Math.max(0, combate.tempoSemDano - segundosDesdeUltimoQuadro);

  // Guarda: punhos sobem no modo de ataque
  const fracaoDaGuarda = 1 - Math.exp(-SUAVIDADE_DA_GUARDA * segundosDesdeUltimoQuadro);
  combate.pesoDaGuarda += ((combate.estaEmModoDeAtaque ? 1 : 0) - combate.pesoDaGuarda) * fracaoDaGuarda;
  somarPoseDeGuarda(partes, combate.pesoDaGuarda);

  // Empurrão depois de levar dano
  if (combate.empurrao) {
    const empurrao = combate.empurrao;
    empurrao.tempo += segundosDesdeUltimoQuadro;
    moverPara(posicao, empurrao.direcaoX, empurrao.direcaoZ, (DISTANCIA_DO_EMPURRAO / DURACAO_DO_EMPURRAO) * segundosDesdeUltimoQuadro, limiteDoMapa, obstaculos);
    if (empurrao.tempo >= DURACAO_DO_EMPURRAO) combate.empurrao = null;
  }

  // Esquiva: arranque rápido na direção do deslize
  if (combate.esquiva) {
    const esquiva = combate.esquiva;
    esquiva.tempo += segundosDesdeUltimoQuadro;
    moverPara(posicao, esquiva.direcaoX, esquiva.direcaoZ, (DISTANCIA_DA_ESQUIVA / DURACAO_DA_ESQUIVA) * segundosDesdeUltimoQuadro, limiteDoMapa, obstaculos);
    somarPoseDeEsquiva(partes, Math.sin(Math.min(esquiva.tempo / DURACAO_DA_ESQUIVA, 1) * Math.PI));
    if (esquiva.tempo >= DURACAO_DA_ESQUIVA) combate.esquiva = null;
  }

  // Carga: o braço vai recuando a cada toque e fica lá esperando
  const fracaoDoRecuo = 1 - Math.exp(-SUAVIDADE_DO_RECUO * segundosDesdeUltimoQuadro);
  // Carga parada demais vai se desfazendo, um toque por vez
  if (combate.carga) {
    combate.carga.tempoParada += segundosDesdeUltimoQuadro;
    if (combate.carga.tempoParada >= TEMPO_PARA_PERDER_UM_TOQUE) {
      combate.carga.toques--;
      combate.carga.tempoParada = 0;
      if (combate.carga.toques <= 0) combate.carga = null;
    }
  }
  if (combate.carga) {
    const peso = combate.pesosDasMaos[combate.carga.lado];
    const recuoDesejado = combate.carga.toques / (GOLPES[peso].toques - 1);
    combate.recuoAtual += (recuoDesejado - combate.recuoAtual) * fracaoDoRecuo;
    // Carga completa da pesada: o braço treme de tanta força guardada
    const tremida = peso === 'pesada' && recuoDesejado >= 1 ? Math.sin(performance.now() * 0.08) * 0.04 : 0;
    aplicarPoseDeGolpe(partes, combate.carga.lado, combate.recuoAtual + tremida, 0, GOLPES[peso].forca);
  } else if (!combate.golpe) {
    combate.recuoAtual += (0 - combate.recuoAtual) * fracaoDoRecuo;
  }

  // Golpe
  if (combate.golpe) {
    const golpe = combate.golpe;
    const regras = GOLPES[golpe.peso];
    golpe.tempo += segundosDesdeUltimoQuadro;
    let recuo;
    let extensao;
    if (golpe.tempo < regras.preparo) {
      // Mão leve: puxa o braço rapidinho antes de soltar
      recuo = golpe.tempo / regras.preparo;
      extensao = 0;
    } else if (golpe.tempo < regras.impacto) {
      // Braço dispara para a frente: do recuo até esticado, acelerando
      const proporcao = (golpe.tempo - regras.preparo) / (regras.impacto - regras.preparo);
      recuo = (regras.preparo > 0 ? 1 : golpe.recuoInicial) * (1 - proporcao);
      extensao = proporcao * proporcao;
      // Passo para a frente junto com o soco
      const passo = (regras.passo / (regras.impacto - regras.preparo)) * segundosDesdeUltimoQuadro;
      moverPara(posicao, Math.sin(jogador.anguloDoCorpo), Math.cos(jogador.anguloDoCorpo), passo, limiteDoMapa, obstaculos);
    } else {
      // Segura um instante esticado e volta devagar
      const proporcaoDaVolta = Math.max(0, (golpe.tempo - regras.impacto - 0.05) / (regras.duracao - regras.impacto - 0.05));
      recuo = 0;
      extensao = 1 - proporcaoDaVolta * proporcaoDaVolta;
    }
    combate.recuoAtual = recuo;
    aplicarPoseDeGolpe(partes, golpe.lado, recuo, extensao, regras.forca);

    if (!golpe.jaAcertou && golpe.tempo >= regras.impacto) {
      golpe.jaAcertou = true;
      const acertos = acertarAlvosNaFrente(jogador, alvos, DANO_BASE * regras.multiplicador, regras);
      if (acertos > 0) {
        combate.pausaDeImpacto = regras.pausaDeImpacto;
        combate.aoImpactar?.({
          x: posicao.x + Math.sin(jogador.anguloDoCorpo) * 0.9,
          z: posicao.z + Math.cos(jogador.anguloDoCorpo) * 0.9,
          peso: golpe.peso,
          tremor: regras.tremor,
        });
      }
    }
    if (golpe.tempo >= regras.duracao) {
      // Terminou: a outra mão fica com a vez
      combate.maoDaVez = golpe.lado === 'direita' ? 'esquerda' : 'direita';
      combate.golpe = null;
      if (combate.temToqueGuardado) darToqueDeAtaque(combate);
    }
  }
}

function moverPara(posicao, direcaoX, direcaoZ, distancia, limiteDoMapa, obstaculos) {
  posicao.x += direcaoX * distancia;
  posicao.z += direcaoZ * distancia;
  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
}

// Acerta todos os alvos perto e na frente do personagem. Devolve quantos acertou.
function acertarAlvosNaFrente(jogador, alvos, dano, regras) {
  const posicao = jogador.modelo.position;
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  let acertos = 0;
  for (const alvo of alvos) {
    if (alvo.podeSerAcertado === false) continue; // mob caído ou esperando para voltar
    const distanciaX = alvo.x - posicao.x;
    const distanciaZ = alvo.z - posicao.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia > regras.alcance + (alvo.raio || 0)) continue;
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (cossenoDoAngulo >= Math.cos(ANGULO_DO_GOLPE)) {
      alvo.receberGolpe(dano, frenteX, frenteZ, regras.forca);
      acertos++;
    }
  }
  return acertos;
}
