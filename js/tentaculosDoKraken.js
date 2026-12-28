// Os tentáculos do Kraken gigante (versão 1.2.8, pedido do dono): 8, soltos no mar em volta do navio. Cada um mergulha,
// nasce onde o golpe precisa (mandarPara) e bate no convés (bater): joga o corpo para trás com a faixa piscando no chão,
// cai de barriga, fica preso um instante e se recolhe. PRESO, ele é um alvo como um bicho: o tapa, o golpe com o bicho da
// mão e o bicho arremessado tiram vida do Kraken ali.
// Modelo: bichosAbissais/krakenGigante.js, sem mudar. Os golpes que os usam: golpesDoKraken.js.
import * as THREE from 'three';
import { criarAbissal } from './bichosAbissais/todos.js';
import { soltarDaPlacaDeVideo } from './bichoPintado.js';
import { causarDanoNoChefe, medirValorNoChefe, DANO_DO_BICHO_ARREMESSADO } from './chefes.js';
import { DANO_DE_UM_GOLPE } from './estrelinhas.js';
import { virarRostoPara } from './rostoDoChefe.js';

// ===== Valores para ajustar testando =====
// Onde ficam sem fazer nada: [x, z, giro], do meio da arena
const EM_VOLTA = [[-7.6, -8.4, 0.3], [7.6, -8.4, -0.3], [-9.4, -3.2, 1.2], [9.4, -3.2, -1.2], [-9.6, 1.4, 1.6], [9.6, 1.4, -1.6], [-10.5, -11, 0.5], [10.5, -11, -0.5]];
const TAMANHO_PARADO = 1.2;
const ALTURA_DA_BASE = -2.35; // metros: no fundo do mar
const DESCE_POR_TAMANHO = 3.5; // o maior desce mais, para a barriga encostar no convés
const TEMPO_MERGULHANDO = 0.35; // segundos
const TEMPO_NASCENDO = 0.5;
const FUNDURA = 19; // metros
const TEMPO_ARMANDO = 0.62; // segundos com a faixa no chão, e daí ele cai
const TEMPO_CAINDO = 0.2;
export const AVISO_DA_BATIDA = TEMPO_ARMANDO + TEMPO_CAINDO; // do pedido até a pancada
const TEMPO_PRESO = 0.9; // segundos (0,53 no pacote do dono: curto demais para o tapa chegar)
const TEMPO_SUBINDO = 0.4;
const ALCANCE = [1.5, 10.6]; // metros da base, no tamanho 1: a parte que bate no chão
const MEIA_LARGURA = 0.8; // metros, no tamanho 1: quem está nela apanha
const MEIA_LARGURA_DO_CORPO = 0.95; // preso, o jogador não passa por dentro
const FORCA_DA_BATIDA = 0.25;
// ========================================

export const QUANTIDADE_DE_TENTACULOS = EM_VOLTA.length;
const COR_DA_FAIXA = 0xff5a4a, COR_CLARA_DA_FAIXA = 0xffd0a0;
const suavizar = (valor) => valor * valor * (3 - 2 * valor);
const limitar = (valor, minimo = 0, maximo = 1) => Math.min(maximo, Math.max(minimo, valor));

// arena: o grupo com o zero no meio dela (efeitosDoKraken.js). Os lugares (deX, deZ) são contados dali; x e z, no mundo
export function criarTentaculos(cena, arena, opcoes) {
  return EM_VOLTA.map(([deX, deZ, giro], indice) => {
    const { modelo: raiz, posar } = criarAbissal('tentaculo', opcoes);
    raiz.rotation.order = 'YXZ';
    raiz.visible = false;
    arena.add(raiz);
    const alvo = new THREE.Group(); // só marca o lugar do golpe
    alvo.visible = false;
    cena.add(alvo);
    const tentaculo = {
      ehTentaculo: true, indice, raiz, posar, modelo: alvo, chefe: null,
      x: 0, y: 0, z: 0, raio: 0.7, alturaAMaisDoAlvo: 1, podeSerAcertado: false, // alturaAMaisDoAlvo: o do combo no ar também pega
      deX, deZ, giro, tamanho: TAMANHO_PARADO,
      estaNoMar: true, // escondido
      viagem: null, // { tempo, deX, deZ, giro, tamanho }: mergulha e nasce lá
      batida: null, // { tempo, preso (segundos), jaBateu }
      gesto: { arma: 0, deita: 0, varre: 0, tomba: 0 }, // o que o golpe pede neste quadro, sem bater
      tranco: 0,
      receberGolpe(dano, frenteX, frenteZ, forca, golpes = DANO_DE_UM_GOLPE) {
        if (dano > 0 && tentaculo.podeSerAcertado) ferir(tentaculo, medirValorNoChefe(golpes));
      },
      receberBichoJogado: (forca = 1) => ferir(tentaculo, Math.round(DANO_DO_BICHO_ARREMESSADO * forca)),
    };
    return tentaculo;
  });
}
function ferir(tentaculo, valor) {
  tentaculo.tranco = 1;
  causarDanoNoChefe(tentaculo.chefe, valor, 0, 0, tentaculo);
}

// ---------- O que os golpes pedem ----------

export function guardarTentaculo(tentaculo) {
  const [deX, deZ, giro] = EM_VOLTA[tentaculo.indice];
  Object.assign(tentaculo, { deX, deZ, giro, tamanho: TAMANHO_PARADO, estaNoMar: true, viagem: null, batida: null, podeSerAcertado: false });
  tentaculo.modelo.visible = tentaculo.raiz.visible = false;
}
export const soltarTentaculoDaPlaca = ({ raiz }) => soltarDaPlacaDeVideo(raiz);
// Mergulha e nasce em (deX, deZ), virado para "giro" (0 deita para +z). atraso: segundos até começar
export function mandarPara(tentaculo, deX, deZ, giro, tamanho = 1.1, atraso = 0) {
  const { viagem } = tentaculo;
  if (!viagem && !tentaculo.estaNoMar && tentaculo.deX === deX && tentaculo.deZ === deZ && tentaculo.giro === giro) return;
  tentaculo.viagem = { tempo: (viagem || tentaculo.estaNoMar ? TEMPO_MERGULHANDO : 0) - atraso, deX, deZ, giro, tamanho, jaNasceu: false };
}
export function mandarParaCasa(tentaculo, atraso = 0) {
  mandarPara(tentaculo, ...EM_VOLTA[tentaculo.indice], TAMANHO_PARADO, atraso);
}
// Foge para o fundo e não volta (a derrota)
export function mandarParaOFundo(tentaculo, atraso = 0) {
  tentaculo.viagem = { tempo: -atraso, some: true };
}
// preso: segundos no convés; Infinity: até soltarTentaculo
export function bater(tentaculo, preso = TEMPO_PRESO) {
  tentaculo.batida = { tempo: 0, preso, jaBateu: false };
}
export function soltarTentaculo({ batida }) {
  if (batida?.preso === Infinity) batida.preso = Math.max(0, batida.tempo - AVISO_DA_BATIDA);
}

// ---------- A cada quadro ----------

// desenho: efeitosDoKraken.js (as faixas no chão)
export function atualizarTentaculo(tentaculo, chefe, desenho, segundos) {
  tentaculo.chefe = chefe;
  if (tentaculo.estaNoMar && !tentaculo.viagem) return;
  tentaculo.tranco = Math.max(0, tentaculo.tranco - segundos * 4);
  const { gesto, batida } = tentaculo;
  let { arma, deita } = gesto;
  let treme = tentaculo.tranco * 0.15 * Math.sin(chefe.tempoVivo * 60);
  let estaPreso = false;
  if (batida) {
    batida.tempo += segundos;
    const desdeAPancada = batida.tempo - AVISO_DA_BATIDA;
    if (desdeAPancada < 0) {
      piscarFaixa(tentaculo, desenho, batida.tempo);
      const caindo = limitar((batida.tempo - TEMPO_ARMANDO) / TEMPO_CAINDO);
      deita = caindo * caindo;
      arma = limitar(batida.tempo * 2.2) * (1 - caindo);
    } else {
      if (!batida.jaBateu) baterNoConves(tentaculo, chefe);
      batida.jaBateu = true;
      estaPreso = desdeAPancada < batida.preso;
      deita = estaPreso ? 1 : 1 - suavizar(limitar((desdeAPancada - batida.preso) / TEMPO_SUBINDO));
      arma = 0;
      if (desdeAPancada < 0.15) treme += Math.sin(chefe.tempoVivo * 90) * 0.08;
      if (deita <= 0) tentaculo.batida = null;
    }
  }
  const fundura = viajar(tentaculo, chefe, segundos);
  tentaculo.podeSerAcertado = tentaculo.modelo.visible = estaPreso;
  if (estaPreso) acompanharOJogador(tentaculo, chefe);
  const { raiz, tamanho } = tentaculo;
  raiz.visible = !tentaculo.estaNoMar;
  raiz.position.set(tentaculo.deX, ALTURA_DA_BASE - (tamanho - 1) * DESCE_POR_TAMANHO * deita - FUNDURA * fundura + treme, tentaculo.deZ);
  raiz.rotation.set(0, tentaculo.giro, gesto.tomba);
  raiz.scale.setScalar(tamanho);
  valores.tempoVivo = chefe.tempoVivo;
  valores.fase = tentaculo.indice * 1.7;
  valores.arma = arma;
  valores.deita = deita;
  valores.varre = gesto.varre;
  tentaculo.posar(valores);
  gesto.arma = gesto.deita = gesto.varre = gesto.tomba = 0;
}
const valores = { tempoVivo: 0, deita: 0, arma: 0, varre: 0, fase: 0 };

// Devolve quanto está no fundo: 0 a 1
function viajar(tentaculo, chefe, segundos) {
  const { viagem } = tentaculo;
  if (!viagem) return 0;
  viagem.tempo += segundos;
  if (viagem.tempo < TEMPO_MERGULHANDO) return tentaculo.estaNoMar ? 1 : limitar(viagem.tempo / TEMPO_MERGULHANDO) ** 2;
  if (viagem.some) {
    guardarTentaculo(tentaculo);
    return 1;
  }
  if (!viagem.jaNasceu) {
    viagem.jaNasceu = true;
    const { deX, deZ, giro, tamanho } = viagem;
    Object.assign(tentaculo, { deX, deZ, giro, tamanho, estaNoMar: false });
    const { centroDaIlha, efeitos } = chefe.contexto;
    efeitos.espirro(centroDaIlha.x + deX, centroDaIlha.z + deZ, 1.3);
  }
  const nascendo = limitar((viagem.tempo - TEMPO_MERGULHANDO) / TEMPO_NASCENDO);
  if (nascendo >= 1) tentaculo.viagem = null;
  return (1 - nascendo) ** 2;
}

// Duas linhas piscando e o vermelho no meio, na parte do convés onde ele vai cair
function piscarFaixa({ deX, deZ, giro, tamanho }, desenho, tempo) {
  const [direcaoX, direcaoZ] = [Math.sin(giro), Math.cos(giro)];
  const largo = MEIA_LARGURA * tamanho;
  const ate = ALCANCE[1] * tamanho;
  const comeco = ALCANCE[0] * tamanho + 1.8; // a beira do convés
  desenho.faixa(deX + direcaoX * comeco, deZ + direcaoZ * comeco, deX + direcaoX * ate, deZ + direcaoZ * ate, largo, tempo % 0.2 < 0.1 ? COR_DA_FAIXA : COR_CLARA_DA_FAIXA);
}

function baterNoConves(tentaculo, chefe) {
  const { efeitos, posicaoDoJogador, centroDaIlha, quebrarObjetos } = chefe.contexto;
  const { deX, deZ, giro, tamanho } = tentaculo;
  const [direcaoX, direcaoZ] = [Math.sin(giro), Math.cos(giro)];
  efeitos.soco();
  efeitos.tremer(0.35);
  for (const longe of [4, 6.5, 9]) efeitos.poeira(centroDaIlha.x + deX + direcaoX * longe * tamanho, 0.2, centroDaIlha.z + deZ + direcaoZ * longe * tamanho, 0.9);
  virarRostoPara(chefe, centroDaIlha.x + deX, centroDaIlha.z + deZ); // a cara vira para o que bateu
  quebrarObjetos((x, z) => estaEmbaixo(tentaculo, x - centroDaIlha.x, z - centroDaIlha.z, 0.4));
  const { x, z } = posicaoDoJogador;
  if (!estaEmbaixo(tentaculo, x - centroDaIlha.x, z - centroDaIlha.z)) return;
  const paraOLado = medida.deLado >= 0 ? 1 : -1; // joga para o lado mais perto
  chefe.contexto.ferirJogador(x - direcaoZ * paraOLado, z + direcaoX * paraOLado, FORCA_DA_BATIDA);
}
// O ponto visto da base: metros para a frente e para o lado
const medida = { aoLongo: 0, deLado: 0 };
function medirNoTentaculo({ deX, deZ, giro }, x, z) {
  const [direcaoX, direcaoZ] = [Math.sin(giro), Math.cos(giro)];
  medida.aoLongo = (x - deX) * direcaoX + (z - deZ) * direcaoZ;
  medida.deLado = (x - deX) * direcaoZ - (z - deZ) * direcaoX;
}
function estaEmbaixo(tentaculo, x, z, folga = 0) {
  medirNoTentaculo(tentaculo, x, z);
  return medida.aoLongo > ALCANCE[0] * tentaculo.tamanho && medida.aoLongo < ALCANCE[1] * tentaculo.tamanho + 0.2 + folga && Math.abs(medida.deLado) < MEIA_LARGURA * tentaculo.tamanho + folga;
}

// Preso: o alvo é o ponto dele mais perto do jogador, que também não passa por dentro
function acompanharOJogador(tentaculo, { contexto: { posicaoDoJogador: jogador, centroDaIlha } }) {
  medirNoTentaculo(tentaculo, jogador.x - centroDaIlha.x, jogador.z - centroDaIlha.z);
  const { aoLongo, deLado } = medida;
  const { deX, deZ, giro, tamanho } = tentaculo;
  const [direcaoX, direcaoZ] = [Math.sin(giro), Math.cos(giro)];
  const onde = limitar(aoLongo, ALCANCE[0] * tamanho + 1.8, ALCANCE[1] * tamanho - 0.6);
  tentaculo.x = centroDaIlha.x + deX + direcaoX * onde;
  tentaculo.z = centroDaIlha.z + deZ + direcaoZ * onde;
  tentaculo.modelo.position.set(tentaculo.x, 0, tentaculo.z);
  if (aoLongo <= 0 || aoLongo >= ALCANCE[1] * tamanho || Math.abs(deLado) >= MEIA_LARGURA_DO_CORPO || jogador.y > 0.9) return;
  const empurrao = (deLado >= 0 ? 1 : -1) * MEIA_LARGURA_DO_CORPO - deLado;
  jogador.x += direcaoZ * empurrao;
  jogador.z -= direcaoX * empurrao;
}
