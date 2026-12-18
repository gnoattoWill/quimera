// Mob pego no mergulho (versão 0.20.69, decisão do dono; GDD 9.0.4).
// O mergulho que cai em cima de um mob PEGA o mob (o mais perto dos que a pancada pegou) e o
// jogador passa a usar o ataque dele. Cada toque de ataque gasta um uso:
// - Tatu (1 uso): segura a bola em cima da cabeça e joga; ela rola rápido, ricocheteia e acerta
//   os inimigos no caminho (mobs.js, estadoArremessado).
// - Sapo saltador (3 usos): monta nele e salta em cima dos inimigos; a pancada do pouso pega
//   todo mundo em volta.
// - Sapo de bolhas (3 usos): segura na frente do peito e solta bolhas que vão atrás dos inimigos.
// - Seriema (3 usos): segura pelo pescoço e bate com ela como se fosse o Espadão (o combo normal,
//   com mais dano).
// - Gavião (1 uso): segura em cima da cabeça e dá um rasante, voando baixo e rápido até o inimigo.
// Depois do último uso o mob vira fumaça e deixa a carne, como se tivesse sido derrotado. Sem usar
// por TEMPO_MAXIMO_SEM_USAR segundos, ou levando um golpe, o jogador solta o mob (que cai atordoado).
// Enquanto está na mão, o mob não é alvo nem ataca: quem o coloca no lugar é este arquivo.
import * as THREE from 'three';
import { manterDentroDoMapa } from './jogador.js';
import { calcularDanoAtual } from './armas.js';
import {
  estaNoAr, lancarNoAr, obterAlturaDoChao, GRAVIDADE, DIFERENCA_DE_ALTURA_PARA_ACERTAR,
} from './terreno.js';

// ===== Valores para ajustar testando =====
const TEMPO_MAXIMO_SEM_USAR = 6; // segundos com o mob na mão sem usar: solta
// Cada tipo: usos, dano de cada uso (vezes o dano da arma da mão direita) e jeito de segurar
const JEITOS_DE_USAR = {
  tatu: { usos: 1, multiplicadorDoDano: 3, segura: 'emCima' },
  sapoSaltador: { usos: 3, multiplicadorDoDano: 2, segura: 'montado' },
  sapoDeBolhas: { usos: 3, multiplicadorDoDano: 2, segura: 'naFrente' },
  seriema: { usos: 3, multiplicadorDoDano: 1.5, segura: 'comoArma' },
  gaviao: { usos: 1, multiplicadorDoDano: 3, segura: 'emCima' },
};
const ALCANCE_PARA_MIRAR = 10; // metros: o uso sai na direção do inimigo mais perto até aqui
// Segurando
const ALTURA_EM_CIMA_DA_CABECA = 1.75; // metros acima dos pés do jogador (pés do mob)
const DISTANCIA_NA_FRENTE = 0.55; // metros na frente do peito
const ALTURA_NA_FRENTE = 0.45;
const ALTURA_MONTADO = 0.6; // metros que o corpo do jogador sobe, sentado no sapo
// Tatu jogado: sai daqui
const DISTANCIA_DO_ARREMESSO = 0.9;
const ALTURA_DO_ARREMESSO = 0.6;
// Salto montado no sapo
const VELOCIDADE_DO_SALTO_MONTADO = 9; // m/s para cima: sobe ~1,6 m e fica ~0,7 s no ar
const ALCANCE_DO_SALTO_MONTADO = 8; // metros: inimigo mais longe que isso, salta SALTO_SEM_ALVO
const SALTO_SEM_ALVO = 4;
const RAIO_DO_POUSO_MONTADO = 2.2; // metros em volta de onde pousou
const TREMOR_DO_POUSO_MONTADO = 0.25;
// Rasante com o gavião
const DISTANCIA_DO_RASANTE = 7; // metros (menos, se o inimigo estiver mais perto)
const DURACAO_DO_RASANTE = 0.45; // segundos
const SUBIDA_DO_RASANTE = 4; // m/s para cima no começo (um pulinho)
const LARGURA_DO_RASANTE = 1.3; // metros para cada lado do caminho
const PAUSA_DO_ACERTO = 0.08;
const TREMOR_DO_ACERTO = 0.15;
// ========================================

// Reaproveitados (nada é criado a cada quadro)
const atingidosNoRasante = new Set();
const posicaoDaMao = new THREE.Vector3();
const giroDaArma = new THREE.Quaternion();
const posicaoDaCabeca = new THREE.Vector3();
const direcaoDoUso = { x: 0, z: 1, distancia: 0 };

// Pancada do mergulho (combate.js, baterNoChao): pega o mob mais perto entre os atingidos que
// ainda pode ser pego. Devolve o mob pego (ou null).
export function pegarMobNoMergulho(combate, jogador, atingidos) {
  if (combate.mobPego) return null;
  const posicao = jogador.modelo.position;
  let maisPerto = null;
  let menorDistancia = Infinity;
  for (const alvo of atingidos) {
    if (!alvo.podeSerPego?.() || !JEITOS_DE_USAR[alvo.idDoTipo]) continue;
    const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z);
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      maisPerto = alvo;
    }
  }
  if (!maisPerto) return null;
  const jeito = JEITOS_DE_USAR[maisPerto.idDoTipo];
  maisPerto.serPego();
  if (maisPerto.idDoTipo === 'tatu') maisPerto.enrolado = 1; // vira bola na mão
  combate.mobPego = {
    mob: maisPerto,
    jeito,
    usosRestantes: jeito.usos,
    tempoSemUsar: 0,
    acao: null, // 'salto' (sapo saltador) ou 'rasante' (gavião) acontecendo
    tempoDaAcao: 0,
    direcaoX: 0,
    direcaoZ: 1,
    velocidade: 0,
  };
  // A arma some enquanto o mob está na mão (com a seriema, é ela que faz o papel da arma)
  mostrarArmasNaMao(jogador, false);
  return maisPerto;
}

// Toque de ataque com um mob na mão. Devolve true se o toque já foi usado aqui; false se ele
// deve seguir para o combo normal (seriema: o golpe do Espadão, com ela no lugar da lâmina).
export function usarMobPego(combate, jogador) {
  const pego = combate.mobPego;
  if (!pego) return false;
  if (combate.tempoAtordoado > 0 || combate.empurrao || pego.acao || pego.usosRestantes <= 0) return true;
  const mob = pego.mob;
  if (pego.jeito.segura === 'comoArma') {
    // Já tem um golpe guardado para sair depois do atual: este toque não gasta outro uso
    if (combate.golpe && combate.temToqueGuardado) return true;
    pego.usosRestantes -= 1;
    pego.tempoSemUsar = 0;
    return false;
  }
  pego.usosRestantes -= 1;
  pego.tempoSemUsar = 0;
  const posicao = jogador.modelo.position;
  medirDirecaoDoUso(combate, jogador, mob);
  // O corpo vira para onde o ataque vai
  jogador.anguloDoCorpo = Math.atan2(direcaoDoUso.x, direcaoDoUso.z);
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  const dano = medirDanoDoUso(combate, pego);
  switch (mob.idDoTipo) {
    case 'tatu':
      // Joga a bola: daqui em diante ela rola sozinha (mobs.js) e vira fumaça no fim
      soltarDaMao(combate, jogador);
      mob.arremessar(
        posicao.x + direcaoDoUso.x * DISTANCIA_DO_ARREMESSO, posicao.y + ALTURA_DO_ARREMESSO,
        posicao.z + direcaoDoUso.z * DISTANCIA_DO_ARREMESSO, direcaoDoUso.x, direcaoDoUso.z, dano,
      );
      combate.aoImpactar?.({ tremor: 0.08 });
      break;
    case 'sapoDeBolhas':
      mob.soltarBolhaDoJogador(direcaoDoUso.x, direcaoDoUso.z, dano);
      if (pego.usosRestantes <= 0) acabarComOMobPego(combate, jogador);
      break;
    case 'sapoSaltador': {
      // Salta (com o sapo embaixo) até o inimigo; o dano sai no pouso
      const distancia = direcaoDoUso.distancia > 0 ? Math.min(direcaoDoUso.distancia, ALCANCE_DO_SALTO_MONTADO) : SALTO_SEM_ALVO;
      const tempoNoAr = (2 * VELOCIDADE_DO_SALTO_MONTADO) / GRAVIDADE;
      lancarNoAr(posicao, VELOCIDADE_DO_SALTO_MONTADO);
      comecarAcao(pego, 'salto', distancia / tempoNoAr);
      break;
    }
    case 'gaviao': {
      const distancia = direcaoDoUso.distancia > 0 ? Math.min(direcaoDoUso.distancia + 1, DISTANCIA_DO_RASANTE) : DISTANCIA_DO_RASANTE;
      lancarNoAr(posicao, SUBIDA_DO_RASANTE);
      atingidosNoRasante.clear();
      comecarAcao(pego, 'rasante', distancia / DURACAO_DO_RASANTE);
      break;
    }
    default:
      break;
  }
  return true;
}

// A cada quadro, DEPOIS de atualizarCombate (a pose do golpe já está pronta): põe o mob na mão,
// faz a pose de segurar e cuida do salto e do rasante.
// alvos: os mesmos dos golpes (combate.js).
export function atualizarMobPego(combate, jogador, segundos, alvos, limiteDoMapa, obstaculos) {
  const pego = combate.mobPego;
  if (!pego) return;
  const mob = pego.mob;
  // O mapa recomeçou (o mob voltou para casa): só esquece o mob
  if (!mob.estaPego) {
    soltarDaMao(combate, jogador);
    return;
  }
  // Escalando ou desmaiado: solta
  if (combate.bracosOcupados || !combate.estaEmModoDeAtaque) {
    soltarMobPego(combate, jogador);
    return;
  }
  const ehComoArma = pego.jeito.segura === 'comoArma';
  if (!pego.acao && !(ehComoArma && combate.golpe)) pego.tempoSemUsar += segundos;
  if (pego.tempoSemUsar >= TEMPO_MAXIMO_SEM_USAR) {
    soltarMobPego(combate, jogador);
    return;
  }
  const partes = jogador.juntas;
  const posicao = jogador.modelo.position;
  const angulo = jogador.anguloDoCorpo;
  const frenteX = Math.sin(angulo);
  const frenteZ = Math.cos(angulo);
  switch (pego.jeito.segura) {
    case 'emCima':
      posarBracosParaCima(partes);
      mob.posicionarPego(posicao.x, posicao.y + ALTURA_EM_CIMA_DA_CABECA, posicao.z, angulo);
      break;
    case 'naFrente':
      posarBracosNaFrente(partes);
      mob.posicionarPego(posicao.x + frenteX * DISTANCIA_NA_FRENTE, posicao.y + ALTURA_NA_FRENTE, posicao.z + frenteZ * DISTANCIA_NA_FRENTE, angulo);
      break;
    case 'montado':
      posarMontado(partes);
      mob.posicionarPego(posicao.x, posicao.y, posicao.z, angulo);
      break;
    case 'comoArma':
      colocarComoArma(jogador, mob);
      break;
    default:
      break;
  }
  if (pego.acao === 'salto') atualizarSaltoMontado(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos);
  else if (pego.acao === 'rasante') atualizarRasante(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos);
  // Seriema: o último golpe acabou
  else if (ehComoArma && pego.usosRestantes <= 0 && !combate.golpe && !combate.temToqueGuardado) acabarComOMobPego(combate, jogador);
}

// Solta o mob antes de usar tudo (golpe no jogador, demora, escalada): ele cai atordoado
export function soltarMobPego(combate, jogador) {
  const pego = combate.mobPego;
  if (!pego) return;
  soltarDaMao(combate, jogador);
  pego.mob.soltarPego();
}

// Dano de cada uso do mob pego (seriema: o multiplicador vale para cada golpe do combo)
export function medirMultiplicadorDoMobPego(combate) {
  return combate.mobPego ? combate.mobPego.jeito.multiplicadorDoDano : 1;
}

// ---------- Ajudantes ----------

function medirDanoDoUso(combate, pego) {
  const arma = combate.maos.direita.arma;
  const danoDaArma = arma ? calcularDanoAtual(arma) : 1;
  return Math.max(1, Math.round(danoDaArma * pego.jeito.multiplicadorDoDano));
}

function comecarAcao(pego, acao, velocidade) {
  pego.acao = acao;
  pego.tempoDaAcao = 0;
  pego.direcaoX = direcaoDoUso.x;
  pego.direcaoZ = direcaoDoUso.z;
  pego.velocidade = velocidade;
}

// Direção do uso: o inimigo mais perto (até ALCANCE_PARA_MIRAR) ou a frente do corpo.
// Preenche direcaoDoUso (distancia 0 = sem inimigo).
function medirDirecaoDoUso(combate, jogador, mobPego) {
  const posicao = jogador.modelo.position;
  let maisPerto = null;
  let menorDistancia = ALCANCE_PARA_MIRAR;
  for (const inimigo of combate.inimigos || []) {
    if (inimigo === mobPego || inimigo.podeSerAcertado === false) continue;
    if (inimigo.modelo && !inimigo.modelo.visible) continue;
    const distancia = Math.hypot(inimigo.x - posicao.x, inimigo.z - posicao.z);
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      maisPerto = inimigo;
    }
  }
  if (maisPerto && menorDistancia > 0.01) {
    direcaoDoUso.x = (maisPerto.x - posicao.x) / menorDistancia;
    direcaoDoUso.z = (maisPerto.z - posicao.z) / menorDistancia;
    direcaoDoUso.distancia = menorDistancia;
    return;
  }
  direcaoDoUso.x = Math.sin(jogador.anguloDoCorpo);
  direcaoDoUso.z = Math.cos(jogador.anguloDoCorpo);
  direcaoDoUso.distancia = 0;
}

// O mob sai da mão (a arma volta a aparecer). Não muda o mob.
function soltarDaMao(combate, jogador) {
  combate.mobPego = null;
  mostrarArmasNaMao(jogador, true);
}

// Último uso: o mob vira fumaça e deixa a carne. A arma volta ANTES da fumaça (a tela pode mostrar
// a carne na hora, e essa mostra esconde e devolve as armas que estiverem aparecendo).
function acabarComOMobPego(combate, jogador) {
  const mob = combate.mobPego.mob;
  soltarDaMao(combate, jogador);
  mob.morrerPeloJogador();
}

function mostrarArmasNaMao(jogador, mostrar) {
  const partes = jogador.juntas;
  if (!partes) return;
  for (const encaixe of [partes.encaixeDaMaoDireita, partes.encaixeDaMaoEsquerda]) {
    if (!encaixe) continue;
    for (const filho of encaixe.children) if (filho.userData.ehArma) filho.visible = mostrar;
  }
}

// O pivô da arma da mão direita: as peças da arma de 2 mãos (a lâmina aponta para -y nelas) ou
// a própria arma
function acharPecasDaArma(partes) {
  for (const filho of partes.encaixeDaMaoDireita.children) {
    if (filho.userData.ehArma) return filho.userData.pecas || filho;
  }
  return null;
}

// Seriema no lugar da lâmina: a cabeça na mão, o corpo pendurado ao longo da lâmina, girando junto
// com a arma em cada golpe
function colocarComoArma(jogador, mob) {
  const pecas = acharPecasDaArma(jogador.juntas);
  if (!pecas) {
    posarBracosNaFrente(jogador.juntas);
    const posicao = jogador.modelo.position;
    mob.posicionarPego(posicao.x, posicao.y + ALTURA_NA_FRENTE, posicao.z, jogador.anguloDoCorpo);
    return;
  }
  // A pose deste quadro já foi feita: atualiza as matrizes para a seriema não ficar um quadro atrás
  jogador.modelo.updateMatrixWorld(true);
  pecas.getWorldPosition(posicaoDaMao);
  pecas.getWorldQuaternion(giroDaArma);
  // O "para baixo" da seriema é a lâmina (que aponta para -y nas peças): os pés vão para a ponta
  mob.posicionarPego(posicaoDaMao.x, posicaoDaMao.y, posicaoDaMao.z, jogador.anguloDoCorpo);
  mob.modelo.quaternion.copy(giroDaArma);
  // Agora arrasta o corpo todo para a cabeça ficar bem na mão (pego pelo pescoço)
  const cabeca = mob.partes.cabeca;
  if (!cabeca) return;
  mob.modelo.updateMatrixWorld(true);
  cabeca.getWorldPosition(posicaoDaCabeca);
  mob.modelo.position.x += posicaoDaMao.x - posicaoDaCabeca.x;
  mob.modelo.position.y += posicaoDaMao.y - posicaoDaCabeca.y;
  mob.modelo.position.z += posicaoDaMao.z - posicaoDaCabeca.z;
  mob.x = mob.modelo.position.x;
  mob.z = mob.modelo.position.z;
}

// Montado no sapo: pula com ele; ao pousar, pancada em volta (igual ao mergulho, com dano)
function atualizarSaltoMontado(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos) {
  const posicao = jogador.modelo.position;
  pego.tempoDaAcao += segundos;
  moverJogadorReto(posicao, pego.direcaoX, pego.direcaoZ, pego.velocidade * segundos, limiteDoMapa, obstaculos);
  pego.mob.pernasEsticadas = 1;
  pego.mob.posicionarPego(posicao.x, posicao.y, posicao.z, jogador.anguloDoCorpo);
  if (pego.tempoDaAcao < 0.1 || estaNoAr(posicao)) return;
  pego.acao = null;
  combate.aoPousarDoMergulho?.({ x: posicao.x, y: posicao.y, z: posicao.z });
  acertarEmVolta(combate, alvos, posicao, RAIO_DO_POUSO_MONTADO, medirDanoDoUso(combate, pego), null);
  combate.pausaDeImpacto = PAUSA_DO_ACERTO;
  combate.aoImpactar?.({ tremor: TREMOR_DO_POUSO_MONTADO });
  if (pego.usosRestantes <= 0) acabarComOMobPego(combate, jogador);
}

// Rasante com o gavião: voa baixo e rápido, acertando uma vez cada inimigo do caminho
function atualizarRasante(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos) {
  const posicao = jogador.modelo.position;
  pego.tempoDaAcao += segundos;
  moverJogadorReto(posicao, pego.direcaoX, pego.direcaoZ, pego.velocidade * segundos, limiteDoMapa, obstaculos);
  pego.mob.rasante = 1;
  posarBracosParaCima(jogador.juntas);
  pego.mob.posicionarPego(posicao.x, posicao.y + ALTURA_EM_CIMA_DA_CABECA, posicao.z, jogador.anguloDoCorpo);
  acertarEmVolta(combate, alvos, posicao, LARGURA_DO_RASANTE, medirDanoDoUso(combate, pego), atingidosNoRasante);
  if (pego.tempoDaAcao >= DURACAO_DO_RASANTE) acabarComOMobPego(combate, jogador);
}

// Acerta quem estiver a até "raio" metros (mesma altura). jaAtingidos (opcional): quem já levou
// não leva de novo (e quem levar agora entra na lista).
function acertarEmVolta(combate, alvos, posicao, raio, dano, jaAtingidos) {
  let acertouAlguem = false;
  for (const alvo of alvos || []) {
    if (alvo.podeSerAcertado === false || jaAtingidos?.has(alvo)) continue;
    const alturaDoAlvo = alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z);
    const diferenca = posicao.y - alturaDoAlvo;
    if (diferenca < -DIFERENCA_DE_ALTURA_PARA_ACERTAR || diferenca > DIFERENCA_DE_ALTURA_PARA_ACERTAR + (alvo.alturaAMaisDoAlvo || 0)) continue;
    const distanciaX = alvo.x - posicao.x;
    const distanciaZ = alvo.z - posicao.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia > raio + (alvo.raio || 0)) continue;
    jaAtingidos?.add(alvo);
    alvo.receberGolpe(dano, distanciaX / (distancia || 1), distanciaZ / (distancia || 1), 1);
    acertouAlguem = true;
  }
  if (!acertouAlguem || !jaAtingidos) return;
  // Rasante: cada acerto tem a sua pausa (o pouso já tem a dele)
  combate.pausaDeImpacto = PAUSA_DO_ACERTO;
  combate.aoImpactar?.({ tremor: TREMOR_DO_ACERTO });
}

function moverJogadorReto(posicao, direcaoX, direcaoZ, distancia, limiteDoMapa, obstaculos) {
  posicao.x += direcaoX * distancia;
  posicao.z += direcaoZ * distancia;
  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
}

// ---------- Poses do jogador segurando (depois da animação normal) ----------

function posarBracosParaCima(partes) {
  partes.ombroDireito.rotation.x = -2.8;
  partes.ombroEsquerdo.rotation.x = -2.8;
  partes.ombroDireito.rotation.z = -0.3;
  partes.ombroEsquerdo.rotation.z = 0.3;
  partes.cotoveloDireito.rotation.x = -0.5;
  partes.cotoveloEsquerdo.rotation.x = -0.5;
}

function posarBracosNaFrente(partes) {
  partes.ombroDireito.rotation.x = -1.3;
  partes.ombroEsquerdo.rotation.x = -1.3;
  partes.ombroDireito.rotation.z = 0.25;
  partes.ombroEsquerdo.rotation.z = -0.25;
  partes.cotoveloDireito.rotation.x = -0.5;
  partes.cotoveloEsquerdo.rotation.x = -0.5;
}

// Sentado no sapo: o corpo sobe, as pernas abrem para os lados e as mãos seguram a cabeça dele
function posarMontado(partes) {
  partes.quadril.position.y += ALTURA_MONTADO;
  partes.pernaDireita.rotation.x = -1.2;
  partes.pernaEsquerda.rotation.x = -1.2;
  partes.pernaDireita.rotation.z = 0.5;
  partes.pernaEsquerda.rotation.z = -0.5;
  partes.joelhoDireito.rotation.x = 1.4;
  partes.joelhoEsquerdo.rotation.x = 1.4;
  partes.ombroDireito.rotation.x = -0.8;
  partes.ombroEsquerdo.rotation.x = -0.8;
  partes.ombroDireito.rotation.z = 0;
  partes.ombroEsquerdo.rotation.z = 0;
  partes.cotoveloDireito.rotation.x = -0.4;
  partes.cotoveloEsquerdo.rotation.x = -0.4;
}
