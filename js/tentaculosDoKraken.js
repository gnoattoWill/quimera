// Os 4 tentáculos do Kraken (versão 1.0.40, etapa R6; ROGUELITE.md 4.3), a fase 1 da luta.
// Cada um sai do mar em volta do convés: ESPREITA, AVISA (levanta e uma sombra mostra onde vai
// bater), BATE no convés e fica PRESO uns segundos: é a hora de acertá-lo com um bicho. Sem vida,
// fica TONTO no chão e o tapa o ARRANCA.
// O corpo é um tubo mole (corpoDeEnguia.js): a forma sai do ângulo de cada gomo, somados da base
// até a ponta, então levantar e bater são só misturas de duas listas de ângulos.
// Cada tentáculo é também um alvo dos golpes (x, z, raio, modelo, podeSerAcertado, receberGolpe...):
// o alvo é o ponto dele mais perto do jogador.
import * as THREE from 'three';
import { criarTentaculoDaLuta } from './chefesIlustrados/krakenNoJogo.js';
import { criarEstrelinhas } from './estrelinhas.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { DANO_DO_BICHO_ARREMESSADO, tentarAcertarJogador } from './chefes.js';
import { virarRostoPara } from './rostoDoChefe.js';

// ===== Valores para ajustar testando =====
export const VIDA_DE_CADA_TENTACULO = 15; // versão 1.0.71, pedido do dono: 50% a mais (10 desde a 1.0.58)
const DISTANCIA_DO_MEIO = 11.4; // metros do meio do navio até onde ele sai do mar
const ANGULOS_DOS_LUGARES = [-0.75, 0.75, -1.9, 1.9]; // radianos a partir do norte
const GOMOS = 17;
const COMPRIMENTO_DO_GOMO = 0.8; // metros
const AVISO = 1.05; // segundos levantado antes de bater
const PARTE_DO_AVISO_MIRANDO = 0.7; // depois disto a direção trava
const DESVIO_MAXIMO = 0.95; // radianos: quanto ele vira para os lados do meio do navio
const TEMPO_DA_BATIDA = 0.16;
const TEMPO_PRESO = 4.6;
const TEMPO_RECOLHENDO = 0.7;
const TEMPO_VOANDO = 1;
const COMECO_NO_CONVES = 1.7; // metros da base: dali até a ponta ele está deitado no convés
const ALCANCE = 11; // metros da base até a ponta, deitado
const MEIA_LARGURA_DA_BATIDA = 0.95;
const MEIA_LARGURA_DO_CORPO = 0.75; // metros: o jogador não entra nele
const FORCA_DA_BATIDA = 0.75; // de 0 a 1: o quanto o jogador voa
const LUGARES_DOS_TIROS = [3.4, 6, 8.6]; // metros da base: espirra nanquim dos dois lados
const VELOCIDADE_DOS_TIROS = 2.9;
const PROFUNDIDADE_ESCONDIDO = 9; // metros
const PROFUNDIDADE_ESPREITANDO = 2.6;
// ========================================

const GRAUS = Math.PI / 180;
// Ângulo de cada gomo (90 = para cima, 0 = deitado para a frente), da base à ponta
const ANGULOS_LEVANTADO = [92, 96, 100, 104, 106, 104, 98, 88, 74, 56, 34, 10, -16, -42, -66, -88, -104].map((angulo) => angulo * GRAUS);
const ANGULOS_DEITADO = [80, 68, 45, 14, 0, -3, 0, 2, 0, -1, 0, 1, 0, 0, 2, 8, 18].map((angulo) => angulo * GRAUS);
const ALTURA_DA_BASE = -1.7; // metros

const lerp = THREE.MathUtils.lerp;
const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);

export function criarTentaculos(cena, opcoes, partesDoKraken) {
  const raios = Array.from({ length: GOMOS }, (_, i) => lerp(0.72, 0.2, (i / (GOMOS - 1)) ** 0.9));
  raios[GOMOS - 1] = 0.07; // ponta fina
  const geometriaDaSombra = new THREE.PlaneGeometry(MEIA_LARGURA_DA_BATIDA * 2, ALCANCE - COMECO_NO_CONVES, 2, 8).rotateX(-Math.PI / 2).translate(0, 0, (ALCANCE + COMECO_NO_CONVES) / 2);
  return ANGULOS_DOS_LUGARES.map((angulo, indice) => {
    const corpo = criarTentaculoDaLuta(partesDoKraken, raios); // com a pele e as ventosas do Kraken (versão 1.0.67)
    const sombra = new THREE.Mesh(geometriaDaSombra, criarMaterialDeMancha(0x7a1030, 0.5));
    sombra.renderOrder = 1;
    const alvo = new THREE.Group(); // vazio: só o lugar das estrelinhas e a altura do alvo
    cena.add(corpo.grupo, sombra, alvo);
    const tentaculo = {
      ehTentaculo: true, indice, corpo, sombra, modelo: alvo,
      doMeioX: Math.sin(angulo) * DISTANCIA_DO_MEIO, doMeioZ: -Math.cos(angulo) * DISTANCIA_DO_MEIO,
      baseX: 0, baseZ: 0, angulo: 0, x: 0, y: 0, z: 0, raio: 0.6,
      vida: VIDA_DE_CADA_TENTACULO, estado: 'guardado', tempo: 0, tempoVivo: indice * 1.7,
      batida: 0, // 0 = levantado, 1 = deitado no convés
      profundidade: PROFUNDIDADE_ESCONDIDO, tranco: 0, podeSerAcertado: false, chefe: null,
      receberGolpe(dano, frenteX, frenteZ, forca, golpes = 1) {
        if (dano <= 0 || !tentaculo.podeSerAcertado) return;
        if (tentaculo.estado === 'tonto') arrancarTentaculo(tentaculo);
        else ferirTentaculo(tentaculo, tentaculo.chefe.medirValorDoGolpe?.(golpes) ?? golpes);
      },
      receberBichoJogado() {
        // Conta mesmo se ele se soltou com o bicho no ar (versão 1.0.71)
        if (estaVivo(tentaculo) && estaNaLuta(tentaculo)) ferirTentaculo(tentaculo, DANO_DO_BICHO_ARREMESSADO);
      },
      // Dano certo, sem arrancar (versão 1.0.72): o beliscão do caranguejo e a volta da arraia
      receberDano(valor) {
        if (tentaculo.podeSerAcertado && tentaculo.estado !== 'tonto') ferirTentaculo(tentaculo, valor);
      },
      // Tapa: arranca o tonto; no que ainda luta não faz nada (como nos chefes)
      receberTapa() {
        if (!tentaculo.podeSerAcertado) return;
        if (tentaculo.estado === 'tonto') arrancarTentaculo(tentaculo);
        else {
          tentaculo.tranco = 0.5;
          tentaculo.chefe.eventos.aoLevarTapa?.();
        }
      },
    };
    tentaculo.estrelinhas = criarEstrelinhas(alvo, 1.5, 1, 1.3, 3);
    guardarTentaculo(tentaculo);
    return tentaculo;
  });
}

function mudarEstado(tentaculo, estado) {
  tentaculo.estado = estado;
  tentaculo.tempo = 0;
  tentaculo.podeSerAcertado = estado === 'preso' || estado === 'tonto';
  tentaculo.modelo.visible = tentaculo.podeSerAcertado;
}

export function guardarTentaculo(tentaculo) {
  mudarEstado(tentaculo, 'guardado');
  tentaculo.corpo.grupo.visible = false;
  tentaculo.sombra.visible = false;
  tentaculo.estrelinhas.zerar();
}

// Começo da luta: todos inteiros, subindo do mar
export function prepararTentaculo(tentaculo, chefe) {
  const centro = chefe.contexto.centroDaIlha;
  Object.assign(tentaculo, {
    chefe, vida: VIDA_DE_CADA_TENTACULO, batida: 0, profundidade: PROFUNDIDADE_ESCONDIDO, tranco: 0,
    baseX: centro.x + tentaculo.doMeioX, baseZ: centro.z + tentaculo.doMeioZ,
  });
  tentaculo.angulo = medirAnguloParaOMeio(tentaculo);
  tentaculo.corpo.grupo.visible = true;
  tentaculo.corpo.grupo.rotation.set(0, tentaculo.angulo, 0);
  mudarEstado(tentaculo, 'espreitando');
}
const medirAnguloParaOMeio = (tentaculo) => Math.atan2(-tentaculo.doMeioX, -tentaculo.doMeioZ);

export const estaVivo = (tentaculo) => tentaculo.vida > 0;
export const estaNaLuta = (tentaculo) => tentaculo.estado !== 'arrancado' && tentaculo.estado !== 'guardado';
export const medirDistanciaAteOJogador = (tentaculo) => {
  const jogador = tentaculo.chefe.contexto.posicaoDoJogador;
  return Math.hypot(jogador.x - tentaculo.baseX, jogador.z - tentaculo.baseZ);
};
export const alcancaOJogador = (tentaculo) => medirDistanciaAteOJogador(tentaculo) < ALCANCE + 0.3 && Math.abs(medirDesvioDoJogador(tentaculo)) < DESVIO_MAXIMO;
export const comecarBatida = (tentaculo) => mudarEstado(tentaculo, 'avisando');

// Radianos entre o meio do navio e o jogador, visto da base
function medirDesvioDoJogador(tentaculo) {
  const jogador = tentaculo.chefe.contexto.posicaoDoJogador;
  const desvio = Math.atan2(jogador.x - tentaculo.baseX, jogador.z - tentaculo.baseZ) - medirAnguloParaOMeio(tentaculo);
  return Math.atan2(Math.sin(desvio), Math.cos(desvio));
}

function ferirTentaculo(tentaculo, valor) {
  const { chefe } = tentaculo;
  const dano = Math.min(valor, tentaculo.vida);
  tentaculo.vida -= dano;
  tentaculo.tranco = 1;
  chefe.vida -= dano;
  chefe.eventos.aoLevarGolpe?.(dano, false, tentaculo);
  if (tentaculo.vida > 0) return;
  mudarEstado(tentaculo, 'tonto');
  if (!chefe.extras.tentaculos.some(estaVivo)) chefe.eventos.aoAcabarFase?.(); // o último: câmera lenta (versão 1.0.58)
}

function arrancarTentaculo(tentaculo) {
  const { efeitos } = tentaculo.chefe.contexto;
  mudarEstado(tentaculo, 'voando');
  tentaculo.estrelinhas.zerar();
  efeitos.soco();
  efeitos.tremer(0.3);
  efeitos.ondaNoChao(tentaculo.x, 0, tentaculo.z);
  efeitos.poeira(tentaculo.x, 0.3, tentaculo.z, 1.4);
}

// ---------- A cada quadro ----------

export function atualizarTentaculo(tentaculo, segundos) {
  if (!estaNaLuta(tentaculo)) return;
  tentaculo.tempo += segundos;
  tentaculo.tempoVivo += segundos;
  tentaculo.tranco = Math.max(0, tentaculo.tranco - segundos * 4);
  let profundidade = 0;
  if (tentaculo.estado === 'espreitando') {
    profundidade = PROFUNDIDADE_ESPREITANDO;
    virarPara(tentaculo, 0, 1.2 * segundos);
  } else if (tentaculo.estado === 'avisando') avisar(tentaculo, segundos);
  else if (tentaculo.estado === 'batendo') {
    tentaculo.batida = Math.min(1, tentaculo.tempo / TEMPO_DA_BATIDA) ** 2;
    if (tentaculo.batida >= 1) baterNoConves(tentaculo);
  } else if (tentaculo.estado === 'preso') {
    if (tentaculo.tempo >= TEMPO_PRESO) mudarEstado(tentaculo, 'recolhendo');
  } else if (tentaculo.estado === 'recolhendo') {
    tentaculo.batida = 1 - suavizar(Math.min(1, tentaculo.tempo / TEMPO_RECOLHENDO));
    if (tentaculo.batida <= 0) mudarEstado(tentaculo, 'espreitando');
  } else if (tentaculo.estado === 'tonto') {
    tentaculo.batida = Math.min(1, tentaculo.batida + segundos * 4); // caiu enquanto se recolhia: deita no convés
  } else if (tentaculo.estado === 'voando') {
    voarParaOMar(tentaculo);
    return;
  }
  tentaculo.sombra.visible = tentaculo.estado === 'avisando';
  tentaculo.profundidade += (profundidade - tentaculo.profundidade) * (1 - Math.exp(-4.5 * segundos));
  if (tentaculo.podeSerAcertado) acompanharOJogador(tentaculo);
  tentaculo.estrelinhas.atualizar(segundos, tentaculo.estado === 'tonto' ? 3 : 0);
  posarTentaculo(tentaculo);
}

function virarPara(tentaculo, desvio, passo) {
  const desejado = medirAnguloParaOMeio(tentaculo) + THREE.MathUtils.clamp(desvio, -DESVIO_MAXIMO, DESVIO_MAXIMO);
  const falta = Math.atan2(Math.sin(desejado - tentaculo.angulo), Math.cos(desejado - tentaculo.angulo));
  tentaculo.angulo += THREE.MathUtils.clamp(falta, -passo, passo);
}

function avisar(tentaculo, segundos) {
  const fracao = tentaculo.tempo / AVISO;
  if (fracao < PARTE_DO_AVISO_MIRANDO) virarPara(tentaculo, medirDesvioDoJogador(tentaculo), 5 * segundos);
  tentaculo.sombra.position.set(tentaculo.baseX, 0.09, tentaculo.baseZ);
  tentaculo.sombra.rotation.y = tentaculo.angulo;
  tentaculo.sombra.material.opacity = 0.25 + 0.3 * fracao + 0.12 * Math.sin(tentaculo.tempo * 22);
  if (fracao >= 1) mudarEstado(tentaculo, 'batendo');
}

function baterNoConves(tentaculo) {
  const { chefe } = tentaculo;
  const { efeitos, projeteis, posicaoDoJogador: jogador } = chefe.contexto;
  mudarEstado(tentaculo, 'preso');
  const direcaoX = Math.sin(tentaculo.angulo);
  const direcaoZ = Math.cos(tentaculo.angulo);
  efeitos.soco();
  efeitos.tremer(0.35);
  for (const longe of LUGARES_DOS_TIROS) {
    const x = tentaculo.baseX + direcaoX * longe;
    const z = tentaculo.baseZ + direcaoZ * longe;
    efeitos.poeira(x, 0.2, z, 0.9);
    for (const lado of [-1, 1]) projeteis.soltar('nanquim', x + direcaoZ * lado * 0.7, z - direcaoX * lado * 0.7, tentaculo.angulo + (lado * Math.PI) / 2, VELOCIDADE_DOS_TIROS);
  }
  virarRostoPara(chefe, tentaculo.baseX, tentaculo.baseZ); // a cara vira para o tentáculo que bateu
  efeitos.projeteis();
  // Acerta quem está embaixo dele, no chão ou pulando
  const [aoLongo, deLado] = medirNoTentaculo(tentaculo, jogador);
  if (aoLongo > 0 && aoLongo < ALCANCE + 0.4 && Math.abs(deLado) < MEIA_LARGURA_DA_BATIDA) {
    const paraOLado = deLado >= 0 ? 1 : -1; // joga para o lado mais perto
    tentarAcertarJogador(chefe, jogador.x - direcaoZ * paraOLado, jogador.z + direcaoX * paraOLado, FORCA_DA_BATIDA);
  }
}

// O ponto no referencial do tentáculo: [metros da base, metros para o lado]
const medida = [0, 0];
function medirNoTentaculo(tentaculo, ponto) {
  const deX = ponto.x - tentaculo.baseX;
  const deZ = ponto.z - tentaculo.baseZ;
  const direcaoX = Math.sin(tentaculo.angulo);
  const direcaoZ = Math.cos(tentaculo.angulo);
  medida[0] = deX * direcaoX + deZ * direcaoZ;
  medida[1] = deX * direcaoZ - deZ * direcaoX;
  return medida;
}

// Deitado: o alvo é o ponto dele mais perto do jogador, que também não passa por dentro
function acompanharOJogador(tentaculo) {
  const jogador = tentaculo.chefe.contexto.posicaoDoJogador;
  const [aoLongo, deLado] = medirNoTentaculo(tentaculo, jogador);
  const onde = THREE.MathUtils.clamp(aoLongo, COMECO_NO_CONVES + 0.6, ALCANCE - 0.6);
  const direcaoX = Math.sin(tentaculo.angulo);
  const direcaoZ = Math.cos(tentaculo.angulo);
  tentaculo.x = tentaculo.baseX + direcaoX * onde;
  tentaculo.z = tentaculo.baseZ + direcaoZ * onde;
  tentaculo.modelo.position.set(tentaculo.x, 0, tentaculo.z);
  if (aoLongo <= 0 || aoLongo >= ALCANCE || Math.abs(deLado) >= MEIA_LARGURA_DO_CORPO || jogador.y > 0.9) return;
  const empurrao = (deLado >= 0 ? 1 : -1) * MEIA_LARGURA_DO_CORPO - deLado;
  jogador.x += direcaoZ * empurrao;
  jogador.z -= direcaoX * empurrao;
}

function posarTentaculo(tentaculo) {
  const { corpo, tempoVivo } = tentaculo;
  const solto = 1 - tentaculo.batida;
  const tremor = tentaculo.estado === 'preso' && tentaculo.tempo > TEMPO_PRESO - 0.8 ? 1 : 0;
  const recuo = tentaculo.estado === 'avisando' ? suavizar(Math.min(1, tentaculo.tempo / AVISO)) : 0;
  const pontos = corpo.pontos;
  let y = ALTURA_DA_BASE - tentaculo.profundidade + tentaculo.tranco * 0.15;
  let z = 0;
  let x = 0;
  for (let i = 0; i < GOMOS; i++) {
    pontos[i * 3] = x;
    pontos[i * 3 + 1] = y;
    pontos[i * 3 + 2] = z;
    const daPonta = i / GOMOS;
    const onda = Math.sin(tempoVivo * 2.1 - i * 0.45) * 0.16 * daPonta * solto * (1 - recuo * 0.6);
    // No aviso ele joga o corpo para trás e desenrola a ponta, juntando força
    const levantado = lerp(ANGULOS_LEVANTADO[i], ANGULOS_LEVANTADO[Math.min(i, 5)] + 0.12, recuo * 0.75) + onda;
    const angulo = lerp(levantado, ANGULOS_DEITADO[i], tentaculo.batida);
    y += Math.sin(angulo) * COMPRIMENTO_DO_GOMO + Math.sin(tempoVivo * 60 + i) * 0.012 * tremor;
    z += Math.cos(angulo) * COMPRIMENTO_DO_GOMO;
    x += Math.sin(tempoVivo * 1.6 - i * 0.5) * 0.05 * solto;
  }
  corpo.atualizar();
  corpo.grupo.position.set(tentaculo.baseX, 0, tentaculo.baseZ);
  corpo.grupo.rotation.set(0, tentaculo.angulo, 0);
}

// Arrancado: voa girando para longe do navio e cai no mar
function voarParaOMar(tentaculo) {
  const fracao = Math.min(1, tentaculo.tempo / TEMPO_VOANDO);
  const longe = 1 + fracao * 0.9;
  const { centroDaIlha, efeitos } = tentaculo.chefe.contexto;
  const grupo = tentaculo.corpo.grupo;
  grupo.position.set(centroDaIlha.x + tentaculo.doMeioX * longe, 26 * fracao * (1 - fracao) - fracao * 3, centroDaIlha.z + tentaculo.doMeioZ * longe);
  grupo.rotation.set(-fracao * 1.2, tentaculo.angulo + fracao * 9, 0);
  if (fracao < 1) return;
  efeitos.espirro(grupo.position.x, grupo.position.z, 2);
  mudarEstado(tentaculo, 'arrancado');
  grupo.visible = false;
}
