// Tapa de mão aberta (versão 1.0.4, decisão do dono; GDD 9.0.4).
// De mãos vazias, cada toque na tela dá um tapa com a mão direita:
// - o corpo vira para o bicho que estiver bem perto (ALCANCE_DA_MIRA); sem nenhum, o tapa sai para a frente;
// - o braço vai para trás, depois varre para a frente ESTICANDO (de borracha) até o bicho,
//   e a mão cresce;
// - no momento do golpe, o bicho que estiver na frente, ao alcance, fica TONTO. Desde a
//   versão 1.0.34 (pedido do dono) o tapa NÃO DÁ DANO: nem no mob nem no chefe. Se ele
//   já está NOCAUTEADO (3 estrelas, atordoado), é CAPTURADO (capturarMob) e vira a arma;
// - o braço encolhe e a mão volta ao tamanho normal.
// Com um bicho na mão, o toque usa o ataque dele (mobPego.js), não o tapa.
// Sem ninguém por perto (versão 1.0.31, pedido do dono): no lugar do tapa ele BATE NO PEITO
// como um gorila. Versão 1.0.33 (pedido do dono): UMA batida de tambor POR TOQUE, na hora do toque
// (sons.js), com as mãos se alternando; tocar rápido vira um batuque.
// Sem espera (versão 1.0.13, pedido do dono: "toda vez que eu tocar ele golpeia"): tocar no meio
// de um tapa resolve o golpe dele na hora (se ainda não bateu) e começa outro.
// A pose do tapa é feita DEPOIS das outras (animação, golpe, bicho na mão).
import * as THREE from 'three';
import { capturarMob, podeSerCapturadoPeloTapa, medirDesvioDaFrente } from './mobPego.js';
import { DIFERENCA_DE_ALTURA_PARA_ACERTAR } from './terreno.js';
import { tocarTapa, tocarTamborDoPeito } from './sons.js';
import { medirAlcanceDoPoder, medirRitmoDoAtaque } from './poderesDasRoupas.js';

// ===== Valores para ajustar testando =====
const DURACAO_DO_TAPA = 0.45; // segundos do começo ao braço de volta
const FIM_DA_PREPARACAO = 0.12; // segundos: braço para trás
const MOMENTO_DO_GOLPE = 0.2; // segundos: a mão chega na frente (é aqui que captura)
const FIM_DA_ESPERA = 0.27; // segundos: o braço fica esticado um instante
const ALCANCE_DO_TAPA = 3.4; // metros (mais o raio do bicho) que a mão de borracha alcança
// Mira automática (versão 1.0.65, pedido do dono: voltou, só que mais de perto; era 3,5 e 4,5 no tapa)
export const ALCANCE_DA_MIRA = 2; // metros até a borda do alvo: daqui para dentro ele vira sozinho
const PERTO_PARA_O_TAPA = 4.5; // metros (mais o raio): com alguém até aqui, de qualquer lado, é tapa e não peito
const ANGULO_DO_GOLPE = 0.87; // radianos (~50°) para cada lado da frente
const ANGULO_COLADO_NO_CORPO = Math.PI / 2; // encostado nele vale até de lado, nunca nas costas
const ESTICADA_SEM_ALVO = 1.6; // sem bicho na frente: o braço estica 2,6 vezes
const ESTICADA_MAXIMA = 11; // 7 até a versão 1.0.71 (o polvo vestido alcança mais longe)
const TAMANHO_MAXIMO_DA_MAO = 1.9; // vezes o tamanho normal no golpe
const TREMOR_DO_TAPA = 0.12;
// Peito de gorila (versão 1.0.31)
const DURACAO_DA_BATIDA = 0.34; // segundos de cada batida (uma por toque, versão 1.0.33)
const MOMENTO_DA_BATIDA = 0.18; // fração da batida em que a mão encosta no peito
const BRACO_PARA_A_FRENTE_NO_PEITO = -1.05; // radianos (o ombro gira o braço para a frente)
const GIRO_PARA_DENTRO_NO_PEITO = -0.95; // radianos: o antebraço vira para o meio do peito
const ABERTURA_NO_PEITO = 0.5; // radianos: o cotovelo um pouco para o lado
// ========================================

// Mão ligeira (versão 1.0.59, vendedor.js): até o fim da partida o tapa é mais rápido e vai mais longe
const RITMO_DA_MAO_LIGEIRA = 1.5;
const METROS_A_MAIS_DA_MAO_LIGEIRA = 1.3;
let maoLigeira = false;
export function definirMaoLigeira(estaLigeira) {
  maoLigeira = estaLigeira;
}
export const temMaoLigeira = () => maoLigeira;
const medirAlcanceAMais = (combate) => (maoLigeira ? METROS_A_MAIS_DA_MAO_LIGEIRA : 0) + medirAlcanceDoPoder(combate);

// Pimenta (guardada, frutas.js): o tapa valia mais. Sem efeito desde a versão 1.0.34 (tapa sem dano).
let forcaDoTapa = 1;
export function definirForcaDoTapa(novaForca) {
  forcaDoTapa = novaForca;
}
export function lerForcaDoTapa() {
  return forcaDoTapa;
}

// Reaproveitados (nada é criado a cada quadro)
const posicaoDoOmbro = new THREE.Vector3();
const posicaoDaMao = new THREE.Vector3();

// Começa um tapa (toque com as mãos vazias). Devolve true se começou.
export function comecarTapa(combate, jogador, mobs) {
  if (!combate.estaEmModoDeAtaque || combate.mobPego) return false;
  if (combate.tempoAtordoado > 0 || combate.empurrao) return false;
  const batidaAnterior = combate.tapa?.ehPeito ? combate.tapa : null;
  if (batidaAnterior) terminarTapa(combate, jogador.juntas); // este toque é outra batida, ou um tapa se apareceu alguém
  if (combate.tapa) {
    const anterior = combate.tapa;
    if (!anterior.jaGolpeou) golpearComTapa(combate, jogador, mobs, anterior);
    if (combate.mobPego) return true; // o tapa anterior capturou: este toque fica com ele
    terminarTapa(combate, jogador.juntas);
  }
  const posicao = jogador.modelo.position;
  const temAlguemPerto = acharAlvoDoTapa(mobs, posicao, PERTO_PARA_O_TAPA + medirAlcanceAMais(combate), null);
  const alvoDaMira = acharAlvoDoTapa(mobs, posicao, ALCANCE_DA_MIRA, null);
  const alvo = alvoDaMira || acharAlvoDoTapa(mobs, posicao, ALCANCE_DO_TAPA + medirAlcanceAMais(combate), jogador.anguloDoCorpo); // quem está na frente
  // Ninguém por perto (nem pedra ou coqueiro na frente): bate uma vez no peito, com a
  // outra mão da batida anterior
  const temObjetoNaFrente = acharBichoMaisPerto(combate.objetosDestrutiveis || [], posicao, ALCANCE_DO_TAPA, jogador.anguloDoCorpo);
  if (!temAlguemPerto && !temObjetoNaFrente) {
    const ehMaoDireita = !combate.ultimaBatidaFoiDireita;
    combate.ultimaBatidaFoiDireita = ehMaoDireita;
    combate.tapa = { tempo: 0, ehPeito: true, ehMaoDireita, continuaDaAnterior: Boolean(batidaAnterior), jaGolpeou: true };
    tocarTamborDoPeito(ehMaoDireita);
    return true;
  }
  if (alvoDaMira) {
    jogador.anguloDoCorpo = Math.atan2(alvoDaMira.x - posicao.x, alvoDaMira.z - posicao.z);
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  }
  combate.tapa = {
    tempo: 0,
    angulo: jogador.anguloDoCorpo,
    esticada: medirEsticada(jogador, alvo),
    jaGolpeou: false,
  };
  return true;
}

// A cada quadro, depois de atualizarMobPego: pose do braço e captura no momento do golpe
export function atualizarTapa(combate, jogador, mobs, segundos) {
  const tapa = combate.tapa;
  const partes = jogador.juntas;
  if (!tapa) return;
  // Levou um golpe ou desmaiou no meio: para o tapa
  if (!combate.estaEmModoDeAtaque || combate.tempoAtordoado > 0) {
    terminarTapa(combate, partes);
    return;
  }
  tapa.tempo += segundos * (tapa.ehPeito ? 1 : (maoLigeira ? RITMO_DA_MAO_LIGEIRA : 1) * medirRitmoDoAtaque(combate));
  if (tapa.ehPeito) {
    atualizarPeito(combate, partes, tapa);
    return;
  }
  if (tapa.tempo >= DURACAO_DO_TAPA) {
    terminarTapa(combate, partes);
    return;
  }
  // O corpo fica virado para onde o tapa vai
  jogador.anguloDoCorpo = tapa.angulo;
  jogador.modelo.rotation.y = tapa.angulo;
  posarTapa(partes, tapa);
  if (!tapa.jaGolpeou && tapa.tempo >= MOMENTO_DO_GOLPE) golpearComTapa(combate, jogador, mobs, tapa);
}

// O momento do golpe: deixa tonto o bicho da frente ou captura o nocauteado
function golpearComTapa(combate, jogador, mobs, tapa) {
  const partes = jogador.juntas;
  tapa.jaGolpeou = true;
  // Sem bicho na frente, bate na pedra ou no coqueiro da frente (versão 1.0.18: eles quebram)
  const alvo = acharAlvoDoTapa(mobs, jogador.modelo.position, ALCANCE_DO_TAPA + medirAlcanceAMais(combate), tapa.angulo)
    || acharBichoMaisPerto(combate.objetosDestrutiveis || [], jogador.modelo.position, ALCANCE_DO_TAPA, tapa.angulo);
  combate.aoImpactar?.({ tremor: alvo ? TREMOR_DO_TAPA : 0 });
  if (alvo && !alvo.ehObjeto && podeSerCapturadoPeloTapa(alvo)) {
    tocarTapa(); // o estalo da mão (versão 1.0.6, sons.js)
    capturarMob(combate, jogador, alvo);
    // Versão 1.0.10: a tela faz a comemoração da captura (comemoracaoDaCaptura.js); o braço já volta
    if (combate.mobPego?.mob === alvo) {
      combate.acabouDeCapturar = true;
      terminarTapa(combate, partes);
    }
  } else if (alvo) {
    // Bicho e chefe: sem dano (receberTapa). Pedra, coqueiro e bolha: um golpe, como antes
    if (alvo.receberTapa) {
      alvo.receberTapa();
      return;
    }
    const distancia = Math.hypot(alvo.x - jogador.modelo.position.x, alvo.z - jogador.modelo.position.z) || 1;
    alvo.receberGolpe(1, (alvo.x - jogador.modelo.position.x) / distancia, (alvo.z - jogador.modelo.position.z) / distancia);
  }
}

// Peito de gorila: uma batida por toque (o tambor já tocou no toque). Dá para andar batendo.
function atualizarPeito(combate, partes, tapa) {
  if (tapa.tempo >= DURACAO_DA_BATIDA) {
    terminarTapa(combate, partes);
    return;
  }
  posarPeito(partes, tapa);
}

// As duas mãos fechadas na frente do peito; a da vez encosta logo no começo e se afasta, a outra
// espera um pouco afastada
function posarPeito(partes, tapa) {
  const fracao = tapa.tempo / DURACAO_DA_BATIDA;
  // 0 = longe do peito, 1 = encostada (chega rápido, junto com o som, e volta devagar)
  const encostar = fracao < MOMENTO_DA_BATIDA ? fracao / MOMENTO_DA_BATIDA : 1 - (fracao - MOMENTO_DA_BATIDA) / (1 - MOMENTO_DA_BATIDA);
  // Os braços vêm da pose normal e voltam a ela; numa batida seguida já estão no lugar
  const entrada = tapa.continuaDaAnterior ? 1 : Math.min(1, fracao / MOMENTO_DA_BATIDA);
  const peso = Math.min(entrada, (1 - fracao) * 3);
  for (const ladoDireito of [true, false]) {
    const ombro = ladoDireito ? partes.ombroDireito : partes.ombroEsquerdo;
    const cotovelo = ladoDireito ? partes.cotoveloDireito : partes.cotoveloEsquerdo;
    const sinal = ladoDireito ? -1 : 1;
    const proximidade = ladoDireito === tapa.ehMaoDireita ? encostar : 0;
    // Braço para a frente (x), um pouco aberto (z) e torcido para dentro (y), com o cotovelo
    // dobrado: o punho fica na frente do peito. A mão da vez se afasta e volta batendo
    ombro.rotation.set(
      THREE.MathUtils.lerp(ombro.rotation.x, BRACO_PARA_A_FRENTE_NO_PEITO, peso),
      THREE.MathUtils.lerp(ombro.rotation.y, sinal * GIRO_PARA_DENTRO_NO_PEITO * (0.55 + 0.45 * proximidade), peso),
      THREE.MathUtils.lerp(ombro.rotation.z, sinal * ABERTURA_NO_PEITO, peso),
    );
    cotovelo.rotation.set(THREE.MathUtils.lerp(cotovelo.rotation.x, -1.45, peso), 0, 0);
  }
  // O peito estufa e o corpo balança para o lado que bate
  partes.tronco.rotation.x = THREE.MathUtils.lerp(partes.tronco.rotation.x, -0.12, peso);
  partes.tronco.rotation.y = (tapa.ehMaoDireita ? 1 : -1) * 0.12 * encostar * peso;
}

// O tapa acabou (ou foi cortado): braço e mão voltam ao tamanho normal
function terminarTapa(combate, partes) {
  combate.tapa = null;
  partes.ombroDireito.scale.set(1, 1, 1);
  partes.encaixeDaMaoDireita.scale.set(1, 1, 1);
}

// Quanto o braço precisa esticar para a mão chegar no bicho (ou um tanto fixo, sem bicho)
function medirEsticada(jogador, alvo) {
  if (!alvo) return ESTICADA_SEM_ALVO;
  const partes = jogador.juntas;
  jogador.modelo.updateMatrixWorld(true);
  partes.ombroDireito.getWorldPosition(posicaoDoOmbro);
  partes.encaixeDaMaoDireita.getWorldPosition(posicaoDaMao);
  const comprimentoDoBraco = posicaoDoOmbro.distanceTo(posicaoDaMao) || 0.4;
  const distancia = Math.hypot(alvo.x - posicaoDoOmbro.x, alvo.z - posicaoDoOmbro.z) - (alvo.raio || 0) * 0.5;
  return THREE.MathUtils.clamp(distancia / comprimentoDoBraco - 1, 0.6, ESTICADA_MAXIMA);
}

// Bicho que dá para acertar mais perto, até "alcance" metros (mais o raio dele). Com "angulo",
// só os que estão na frente (ANGULO_DO_GOLPE para cada lado). Desde a versão 1.0.12 vale qualquer
// inimigo (o tapa bate); o nocauteado é pego.
// Um bicho sempre na frente do chefe: é ele que serve de arma (no chefe o tapa não tira nada)
const ehChefe = (alvo) => Boolean(alvo.ehChefe);
const naoEhChefe = (alvo) => !alvo.ehChefe;
function acharAlvoDoTapa(alvos, posicao, alcance, anguloDaFrente) {
  return acharBichoMaisPerto(alvos, posicao, alcance, anguloDaFrente, naoEhChefe)
    || acharBichoMaisPerto(alvos, posicao, alcance, anguloDaFrente, ehChefe);
}

function acharBichoMaisPerto(mobs, posicao, alcance, angulo, serve = null) {
  let maisPerto = null;
  let menorFolga = Infinity;
  for (const mob of mobs) {
    if (!mob.podeSerAcertado || !mob.modelo.visible || mob.capturado) continue;
    if (serve && !serve(mob)) continue;
    if (Math.abs(mob.modelo.position.y - posicao.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) continue;
    const distanciaX = mob.x - posicao.x;
    const distanciaZ = mob.z - posicao.z;
    const folga = Math.hypot(distanciaX, distanciaZ) - (mob.raio || 0);
    if (folga > alcance || folga >= menorFolga) continue;
    if (angulo !== null) {
      if (medirDesvioDaFrente(angulo, posicao, mob) > (folga > 0.3 ? ANGULO_DO_GOLPE : ANGULO_COLADO_NO_CORPO)) continue;
    }
    menorFolga = folga;
    maisPerto = mob;
  }
  return maisPerto;
}

// Braço direito: para trás e para o lado, varre para a frente esticando, segura, encolhe.
// O ombro com rotation.x = -PI/2 aponta o braço para a frente; rotation.z negativo abre para o lado.
function posarTapa(partes, tapa) {
  const tempo = tapa.tempo;
  let giroParaAFrente; // rotation.x do ombro
  let aberturaParaOLado; // rotation.z do ombro
  let esticada; // braço: 1 + esticada de comprimento
  let tamanhoDaMao;
  if (tempo < FIM_DA_PREPARACAO) {
    const fracao = suavizar(tempo / FIM_DA_PREPARACAO);
    giroParaAFrente = THREE.MathUtils.lerp(0, -0.9, fracao);
    aberturaParaOLado = THREE.MathUtils.lerp(0, -1.5, fracao);
    esticada = 0;
    tamanhoDaMao = THREE.MathUtils.lerp(1, 1.3, fracao);
  } else if (tempo < MOMENTO_DO_GOLPE) {
    const fracao = suavizar((tempo - FIM_DA_PREPARACAO) / (MOMENTO_DO_GOLPE - FIM_DA_PREPARACAO));
    giroParaAFrente = THREE.MathUtils.lerp(-0.9, -1.45, fracao);
    aberturaParaOLado = THREE.MathUtils.lerp(-1.5, 0.1, fracao);
    esticada = tapa.esticada * fracao;
    tamanhoDaMao = THREE.MathUtils.lerp(1.3, TAMANHO_MAXIMO_DA_MAO, fracao);
  } else if (tempo < FIM_DA_ESPERA) {
    giroParaAFrente = -1.45;
    aberturaParaOLado = 0.1;
    esticada = tapa.esticada;
    tamanhoDaMao = TAMANHO_MAXIMO_DA_MAO;
  } else {
    const fracao = suavizar((tempo - FIM_DA_ESPERA) / (DURACAO_DO_TAPA - FIM_DA_ESPERA));
    giroParaAFrente = THREE.MathUtils.lerp(-1.45, 0, fracao);
    aberturaParaOLado = THREE.MathUtils.lerp(0.1, 0, fracao);
    esticada = tapa.esticada * (1 - fracao);
    tamanhoDaMao = THREE.MathUtils.lerp(TAMANHO_MAXIMO_DA_MAO, 1, fracao);
  }
  partes.ombroDireito.rotation.set(giroParaAFrente, 0, aberturaParaOLado);
  partes.cotoveloDireito.rotation.set(0, 0, 0); // braço reto
  partes.ombroDireito.scale.set(1, 1 + esticada, 1);
  // A mão não pode esticar junto com o braço: desfaz o comprimento e aumenta por igual
  partes.encaixeDaMaoDireita.scale.set(tamanhoDaMao, tamanhoDaMao / (1 + esticada), tamanhoDaMao);
  // A mão fica aberta, de palma para a frente
  partes.encaixeDaMaoDireita.rotation.set(0, 0, 0);
  // O tronco gira junto com o braço
  partes.tronco.rotation.y = aberturaParaOLado * 0.25;
}

function suavizar(fracao) {
  const limitada = Math.min(1, Math.max(0, fracao));
  return limitada * limitada * (3 - 2 * limitada);
}

// Corta o tapa na hora (volta à tela de início, recomeço): braço e mão ao normal
export function cancelarTapa(combate, jogador) {
  if (jogador.juntas) terminarTapa(combate, jogador.juntas);
}
