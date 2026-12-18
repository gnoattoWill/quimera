// Bicho capturado (versão 0.20.70, decisão do dono; GDD 9.0.4). Na 0.20.69 o mob era pego no
// mergulho e tinha usos contados; agora não há espada, pulo nem mergulho:
// - Capturar: o jogador TOCA num mob perto (até ALCANCE_PARA_CAPTURAR) e o personagem o pega.
//   A tela acha o mob embaixo do dedo (telaDeMissao.js) e chama capturarMob.
// - Atacar: com o bicho na mão, cada toque usa o ataque dele, SEM LIMITE:
//   - Tatu: segura a bola em cima da cabeça e joga; ela rola rápido, ricocheteia, acerta os
//     inimigos no caminho (mobs.js, estadoArremessado) e VOLTA para a mão.
//   - Sapo saltador: monta nele e salta em cima dos inimigos; o pouso pega todo mundo em volta.
//   - Sapo de bolhas: segura na frente do peito e solta bolhas que vão atrás dos inimigos.
//   - Seriema: segura pelo pescoço e bate com ela (o combo do Espadão, que ficou escondido).
//   - Gavião: segura em cima da cabeça e dá um rasante até o inimigo.
// - Trocar: o bicho derrotou um inimigo? O personagem pega o derrotado, e o antigo some numa
//   fumaça deixando a carne (trocarMobCapturado, chamado pelo mob que morreu).
// - Perder: levando um golpe (combate.js), o bicho cai atordoado e volta a lutar.
// - O bicho continua na mão de uma onda para a outra (a tela não o guarda).
// Enquanto está na mão, o mob não é alvo nem ataca: quem o coloca no lugar é este arquivo.
import * as THREE from 'three';
import { manterDentroDoMapa } from './jogador.js';
import { calcularDanoAtual } from './armas.js';
import {
  estaNoAr, lancarNoAr, obterAlturaDoChao, GRAVIDADE, DIFERENCA_DE_ALTURA_PARA_ACERTAR,
} from './terreno.js';

// ===== Valores para ajustar testando =====
export const ALCANCE_PARA_CAPTURAR = 3.5; // metros (mais o raio do mob) entre o personagem e o mob tocado
// De mãos vazias, encostou num mob: pega sozinho (versão 0.20.71, decisão do dono)
const DISTANCIA_PARA_PEGAR_SOZINHO = 1.5; // metros além do raio do mob (eles esperam a 3,2 m: é preciso ir até eles)
const TEMPO_SEM_PEGAR_DEPOIS_DE_PERDER = 1.5; // segundos: o bicho perdido (tonto do lado) não volta na hora
// Cada tipo: dano de cada ataque (vezes o dano do Espadão escondido, 7), jeito de segurar e
// recarga (segundos entre um ataque e outro)
const JEITOS_DE_USAR = {
  tatu: { multiplicadorDoDano: 3, segura: 'emCima', recarga: 0.2 },
  sapoSaltador: { multiplicadorDoDano: 2, segura: 'montado', recarga: 0.15 },
  sapoDeBolhas: { multiplicadorDoDano: 2, segura: 'naFrente', recarga: 0.45 },
  seriema: { multiplicadorDoDano: 1.5, segura: 'comoArma', recarga: 0 },
  gaviao: { multiplicadorDoDano: 3, segura: 'emCima', recarga: 0.35 },
};
const ALCANCE_PARA_MIRAR = 10; // metros: o ataque sai na direção do inimigo mais perto até aqui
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

// O mob está perto o bastante para o personagem pegar?
export function podeCapturar(jogador, mob) {
  if (!mob.podeSerPego?.() || !JEITOS_DE_USAR[mob.idDoTipo]) return false;
  const posicao = jogador.modelo.position;
  return Math.hypot(mob.x - posicao.x, mob.z - posicao.z) <= ALCANCE_PARA_CAPTURAR + (mob.raio || 0);
}

// De mãos vazias (versão 0.20.71, decisão do dono): chegou perto de um mob, pega o mais perto.
// Chamado a cada quadro pela tela. Depois de perder o bicho, espera um pouco.
export function pegarAoChegarPerto(combate, jogador, mobs, segundos) {
  combate.tempoSemPegar = Math.max(0, (combate.tempoSemPegar || 0) - segundos);
  if (combate.mobPego || combate.tempoSemPegar > 0 || !combate.estaEmModoDeAtaque || combate.tempoAtordoado > 0) return;
  const posicao = jogador.modelo.position;
  let maisPerto = null;
  let menorFolga = DISTANCIA_PARA_PEGAR_SOZINHO;
  for (const mob of mobs) {
    if (!mob.podeSerPego?.() || !JEITOS_DE_USAR[mob.idDoTipo]) continue;
    if (Math.abs(mob.modelo.position.y - posicao.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) continue; // ave lá no alto: não
    const folga = Math.hypot(mob.x - posicao.x, mob.z - posicao.z) - (mob.raio || 0);
    if (folga < menorFolga) {
      menorFolga = folga;
      maisPerto = mob;
    }
  }
  if (maisPerto) capturarMob(combate, jogador, maisPerto);
}

// O personagem pega o mob (tocado pelo jogador, ou derrotado pelo bicho que ele já tinha)
export function capturarMob(combate, jogador, mob) {
  if (combate.mobPego) return;
  const jeito = JEITOS_DE_USAR[mob.idDoTipo];
  if (!jeito) return;
  mob.serPego();
  if (mob.idDoTipo === 'tatu') mob.enrolado = 1; // vira bola na mão
  combate.mobPego = {
    mob,
    jeito,
    recarga: 0,
    acao: null, // 'salto' (sapo saltador), 'rasante' (gavião) ou 'arremesso' (tatu rolando)
    tempoDaAcao: 0,
    direcaoX: 0,
    direcaoZ: 1,
    velocidade: 0,
  };
  // A seriema faz o papel da lâmina: as peças do Espadão (escondido) voltam a mandar nas mãos
  jogador.juntas.armaDeDuasMaos = jeito.segura === 'comoArma' ? acharPecasDaArma(jogador.juntas) : null;
}

// Um inimigo foi derrotado. Se foi pelo bicho do jogador, o derrotado vira o bicho novo e o antigo
// some numa fumaça (deixando a carne). Devolve true se trocou (o derrotado não morre).
export function trocarMobCapturado(combate, jogador, mobDerrotado) {
  const pego = combate.mobPego;
  if (!pego || pego.mob === mobDerrotado || !JEITOS_DE_USAR[mobDerrotado.idDoTipo]) return false;
  const antigo = pego.mob;
  combate.mobPego = null;
  antigo.morrerPeloJogador();
  capturarMob(combate, jogador, mobDerrotado);
  return true;
}

// Toque com o bicho na mão. Devolve true se o toque já foi usado aqui; false se ele deve seguir
// para o combo (seriema: o golpe do Espadão, com ela no lugar da lâmina).
export function usarMobPego(combate, jogador) {
  const pego = combate.mobPego;
  if (!pego) return false;
  if (combate.tempoAtordoado > 0 || combate.empurrao || combate.esquiva || pego.acao || pego.recarga > 0) return true;
  const mob = pego.mob;
  if (pego.jeito.segura === 'comoArma') return false; // o combo cuida (combate.js)
  pego.recarga = pego.jeito.recarga;
  const posicao = jogador.modelo.position;
  medirDirecaoDoUso(combate, jogador, mob);
  // O corpo vira para onde o ataque vai
  jogador.anguloDoCorpo = Math.atan2(direcaoDoUso.x, direcaoDoUso.z);
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  const dano = medirDanoDoUso(combate, pego);
  switch (mob.idDoTipo) {
    case 'tatu':
      // Joga a bola: ela rola sozinha (mobs.js) e volta para a mão no fim
      mob.arremessar(
        posicao.x + direcaoDoUso.x * DISTANCIA_DO_ARREMESSO, posicao.y + ALTURA_DO_ARREMESSO,
        posicao.z + direcaoDoUso.z * DISTANCIA_DO_ARREMESSO, direcaoDoUso.x, direcaoDoUso.z, dano,
      );
      pego.acao = 'arremesso';
      combate.aoImpactar?.({ tremor: 0.08 });
      break;
    case 'sapoDeBolhas':
      mob.soltarBolhaDoJogador(direcaoDoUso.x, direcaoDoUso.z, dano);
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

// A cada quadro, DEPOIS de atualizarCombate (a pose do golpe já está pronta): põe o bicho na mão,
// faz a pose de segurar e cuida do salto e do rasante.
// alvos: os mesmos dos golpes (combate.js).
export function atualizarMobPego(combate, jogador, segundos, alvos, limiteDoMapa, obstaculos) {
  const pego = combate.mobPego;
  if (!pego) return;
  const mob = pego.mob;
  // O mapa recomeçou (o mob voltou para casa): só esquece o bicho
  if (!mob.capturado) {
    soltarDaMao(combate, jogador);
    return;
  }
  // Desmaiado: solta
  if (!combate.estaEmModoDeAtaque) {
    soltarMobPego(combate, jogador);
    return;
  }
  pego.recarga = Math.max(0, pego.recarga - segundos);
  // Tatu rolando longe: as mãos ficam vazias até ele voltar
  if (pego.acao === 'arremesso') {
    if (!mob.estaPego) return;
    pego.acao = null;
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
}

// Perde o bicho (golpe no jogador, desmaio): ele cai atordoado e volta a lutar
export function soltarMobPego(combate, jogador) {
  const pego = combate.mobPego;
  if (!pego) return;
  soltarDaMao(combate, jogador);
  combate.tempoSemPegar = TEMPO_SEM_PEGAR_DEPOIS_DE_PERDER;
  pego.mob.soltarPego();
}

// Dano de cada golpe da seriema (o multiplicador vale para cada golpe do combo)
export function medirMultiplicadorDoMobPego(combate) {
  return combate.mobPego ? combate.mobPego.jeito.multiplicadorDoDano : 1;
}

// Sem espada (versão 0.20.70, decisão do dono): a arma fica escondida e longe do ombro. O
// Espadão continua equipado por dentro (dá o dano de base e o combo da seriema).
export function esconderArmaDoJogador(jogador) {
  const partes = jogador.juntas;
  if (!partes) return;
  for (const encaixe of [partes.encaixeDaMaoDireita, partes.encaixeDaMaoEsquerda]) {
    if (!encaixe) continue;
    for (const filho of encaixe.children) if (filho.userData.ehArma) filho.visible = false;
  }
  partes.armaDeDuasMaos = null;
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

// Direção do ataque: o inimigo mais perto (até ALCANCE_PARA_MIRAR) ou a frente do corpo.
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

// O bicho sai da mão (não muda o mob). A arma continua escondida.
function soltarDaMao(combate, jogador) {
  combate.mobPego = null;
  if (jogador.juntas) jogador.juntas.armaDeDuasMaos = null;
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

// Montado no sapo: pula com ele; ao pousar, pancada em volta (com dano)
function atualizarSaltoMontado(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos) {
  const posicao = jogador.modelo.position;
  pego.tempoDaAcao += segundos;
  moverJogadorReto(posicao, pego.direcaoX, pego.direcaoZ, pego.velocidade * segundos, limiteDoMapa, obstaculos);
  pego.mob.pernasEsticadas = 1;
  pego.mob.posicionarPego(posicao.x, posicao.y, posicao.z, jogador.anguloDoCorpo);
  if (pego.tempoDaAcao < 0.1 || estaNoAr(posicao)) return;
  pego.acao = null;
  combate.aoPousarDoMergulho?.({ x: posicao.x, y: posicao.y, z: posicao.z });
  combate.pausaDeImpacto = PAUSA_DO_ACERTO;
  combate.aoImpactar?.({ tremor: TREMOR_DO_POUSO_MONTADO });
  acertarEmVolta(combate, alvos, posicao, RAIO_DO_POUSO_MONTADO, medirDanoDoUso(combate, pego), null);
}

// Rasante com o gavião: voa baixo e rápido, acertando uma vez cada inimigo do caminho
function atualizarRasante(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos) {
  const posicao = jogador.modelo.position;
  pego.tempoDaAcao += segundos;
  moverJogadorReto(posicao, pego.direcaoX, pego.direcaoZ, pego.velocidade * segundos, limiteDoMapa, obstaculos);
  pego.mob.rasante = 1;
  posarBracosParaCima(jogador.juntas);
  pego.mob.posicionarPego(posicao.x, posicao.y + ALTURA_EM_CIMA_DA_CABECA, posicao.z, jogador.anguloDoCorpo);
  if (pego.tempoDaAcao >= DURACAO_DO_RASANTE) pego.acao = null;
  acertarEmVolta(combate, alvos, posicao, LARGURA_DO_RASANTE, medirDanoDoUso(combate, pego), atingidosNoRasante);
}

// Acerta quem estiver a até "raio" metros (mesma altura). jaAtingidos (opcional): quem já levou
// não leva de novo (e quem levar agora entra na lista). Um acerto pode derrotar alguém e trocar o
// bicho da mão (trocarMobCapturado): por isso é a última coisa que o salto e o rasante fazem.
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
