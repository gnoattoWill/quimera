// Caretas dos chefes quando apanham (versão 1.0.57, pedido do dono: "faça eles terem reações
// exageradas quando são golpeados, virando a cara da esquerda pra direita com os golpes ficando com
// os olhos esbugalhados"). Serve para todos: cada ficha só diz ONDE fica a cara (ficha.cara):
//   { junta(partes): a junta que vira; olhos?: 2 { lugar: [x, y, z], raio } (só para quem não tem sobrancelha:
//     nos outros a careta usa os olhos do modelo), boca: [x, y, z],
//     galo: { lugar, raio }, giro: quanto vira (radianos), tamanhoDaBaba?: 1, semContorno?, presa?(partes) }, com as medidas
//     dentro da junta. presa: a peça que leva o galo quando a cabeça se curva atrasada da junta (medidas dele nela).
// - cada golpe vira a cara para o lado contrário do anterior, amassa a bochecha e abre a boca;
// - os olhos saltam: duas bolas brancas de pupila miudinha crescem por cima dos olhos do modelo;
// - baba voa a cada golpe, e um dente no golpe que acaba uma fase;
// - a cara vai inchando: um galo na cabeça na fase 2 e um olho roxo na fase 3.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, criarJunta } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

// ===== Valores para ajustar testando =====
const DURACAO_DA_CARETA = 0.34; // segundos com a cara virada
const RAPIDEZ_DO_GIRO = 26; // por segundo
const RAPIDEZ_DOS_OLHOS = 20;
const OLHO_SALTADO = 0.42; // quanto cresce (1,15 até a versão 1.0.57 e 0,72 até a 1.0.60; pedidos do dono: um pouco menos)
const FOLGA_NO_OLHO_DO_MODELO = 1.1; // a bola que salta é 10% maior que o olho pintado
const SOBRANCELHA_SOBE = 0.42; // em raios do olho, com ele todo aberto
const SOBRANCELHA_AVANCA = 0.55;
const SOBRANCELHA_CRESCE = 0.14;
const AMASSADO = 0.17; // a bochecha entra 17%
const BABAS = 10;
const BABAS_POR_GOLPE = 4;
const TEMPO_DA_BABA = 0.7;
const TEMPO_DO_DENTE = 2.6; // voa, quica e fica um pouco no chão
const GRAVIDADE = 14;
const GOLPES_ATE_A_CARETA_MAIOR = 6; // golpes seguidos na mesma tontura
// ========================================

const criarBola = () => criarPecaPorAneis([-0.95, -0.6, 0, 0.6, 0.95].map((y) => {
  const raio = Math.sqrt(Math.max(0.05, 1 - y * y));
  return { y, pontos: anelRedondo(8, raio, raio), luz: 0.95 + y * 0.1 };
}));
const criarDente = () => criarPecaPorAneis([
  { y: -0.13, pontos: anelRedondo(5, 0.05, 0.05), luz: 0.8 }, { y: -0.03, pontos: anelRedondo(5, 0.1, 0.09), luz: 1 }, { y: 0.2, pontos: [[0, 0]], luz: 1.3 },
]);
const pontoDaBoca = new THREE.Vector3();

export function criarCaraDoChefe({ cara: medidas }, partes, cena, opcoes) {
  if (!medidas) return null;
  const junta = medidas.junta(partes);
  const presa = medidas.presa?.(partes) ?? junta;
  const medirContorno = (grossura) => (medidas.semContorno ? 0 : grossura); // os ilustrados não têm contorno preto
  const branco = obterMaterial(0xffffff, opcoes, { brilho: 0x6a6a6a });
  const preto = obterMaterial(0x0c0610, opcoes);
  const roxo = obterMaterial(0x7a3aa8, opcoes, { brilho: 0x1e0a30 });
  const inchado = obterMaterial(0xe0486a, opcoes, { brilho: 0x4a0a1a });

  // Com sobrancelha (chefesIlustrados/grotesco.js), a bola nasce dentro do olho do modelo, para nunca desencontrar dele
  const olhosDoModelo = (partes.ilustrada?.olhos ?? []).map((olho) => olho.g ?? olho.olho).filter((grupo) => grupo.userData.sobrancelha);
  const lugares = olhosDoModelo.length ? olhosDoModelo.map((grupo) => ({
    lugar: [0, 0, grupo.userData.raio * 0.1], raio: grupo.userData.raio * FOLGA_NO_OLHO_DO_MODELO, pai: grupo, sobrancelha: grupo.userData.sobrancelha,
  })) : medidas.olhos.map((olho) => ({ ...olho, pai: presa }));
  const olhos = lugares.map(({ lugar, raio, pai, sobrancelha }) => {
    const olho = criarJunta(...lugar);
    adicionarPecaComContorno(olho, 'careta-olho', criarBola, branco, opcoes, medirContorno(0.1));
    const pupila = criarJunta(0, 0, 0.88);
    pupila.scale.setScalar(0.24);
    adicionarPecaComContorno(pupila, 'careta-pupila', criarBola, preto, opcoes, 0);
    olho.add(pupila);
    olho.visible = false;
    pai.add(olho);
    return { olho, raio, z: lugar[2], sobrancelha };
  });
  const galo = criarJunta(...medidas.galo.lugar);
  galo.scale.setScalar(medidas.galo.raio);
  adicionarPecaComContorno(galo, 'careta-galo', criarBola, inchado, opcoes, medirContorno(0.09));
  const pontaDoGalo = criarJunta(0, 0.8, 0);
  pontaDoGalo.scale.setScalar(0.5);
  adicionarPecaComContorno(pontaDoGalo, 'careta-galo', criarBola, inchado, opcoes, medirContorno(0.09));
  galo.add(pontaDoGalo);
  const doOlhoRoxo = lugares[lugares.length - 1];
  const olhoRoxo = criarJunta(doOlhoRoxo.lugar[0], doOlhoRoxo.lugar[1] - doOlhoRoxo.raio * 0.3, doOlhoRoxo.lugar[2] - doOlhoRoxo.raio * 0.35);
  olhoRoxo.scale.setScalar(doOlhoRoxo.raio * 1.35);
  if (doOlhoRoxo.sobrancelha) olhoRoxo.scale.z *= 0.5; // achatado atrás do olho: só a beira aparece, como uma olheira
  adicionarPecaComContorno(olhoRoxo, 'careta-olhoRoxo', criarBola, roxo, opcoes, medirContorno(0.08));
  presa.add(galo);
  doOlhoRoxo.pai.add(olhoRoxo);

  // Baba e dente voam soltos pela ilha
  const materialDaBaba = obterMaterial(0xc8f4d8, opcoes, { brilho: 0x3a6a4a });
  const criarVoador = (nome, criarForma, material, tamanho) => {
    const grupo = new THREE.Group();
    adicionarPecaComContorno(grupo, nome, criarForma, material, opcoes, medirContorno(0.02));
    grupo.visible = false;
    cena.add(grupo);
    return { grupo, tamanho, tempo: 0, duracao: 1, velocidadeX: 0, velocidadeY: 0, velocidadeZ: 0, quica: false };
  };
  const babas = Array.from({ length: BABAS }, (_, i) => criarVoador('careta-baba', criarBola, materialDaBaba, 0.055 + (i % 3) * 0.02));
  const dente = criarVoador('careta-dente', criarDente, branco, 1.5);
  for (const voador of [...babas, dente]) voador.tamanho *= medidas.tamanhoDaBaba ?? 1;
  const cara = {
    medidas, junta, olhos, galo, olhoRoxo, babas, dente, proximaBaba: 0,
    // A pose da ficha nem sempre mexe em tudo: volta daqui antes de cada quadro
    giroParado: junta.rotation.clone(), tamanhoParado: junta.scale.clone(),
    lado: 1, giro: 0, abertura: 0, forca: 0, tempoDaCareta: 0, tempoDoSusto: 0,
  };
  zerarCara(cara);
  return cara;
}

// O olho saltado leva a sobrancelha junto: assim ele nunca a atravessa (versão 1.0.69)
function empurrarSobrancelha({ sobrancelha, raio }, abertura) {
  if (!sobrancelha) return;
  sobrancelha.position.set(0, raio * abertura * SOBRANCELHA_SOBE, raio * abertura * SOBRANCELHA_AVANCA);
  sobrancelha.scale.setScalar(1 + abertura * SOBRANCELHA_CRESCE);
}

export function zerarCara(cara) {
  if (!cara) return;
  Object.assign(cara, { giro: 0, abertura: 0, forca: 0, tempoDaCareta: 0, tempoDoSusto: 0 });
  for (const olho of cara.olhos) { olho.olho.visible = false; empurrarSobrancelha(olho, 0); }
  for (const voador of [...cara.babas, cara.dente]) voador.grupo.visible = false;
  incharCara(cara, 1);
}
// Cada fase deixa uma marca
export function incharCara(cara, fase) {
  if (!cara) return;
  cara.galo.visible = fase >= 2;
  cara.olhoRoxo.visible = fase >= 3;
}

function jogarDaBoca(cara, voador, direcao, velocidade, subida, duracao) {
  pontoDaBoca.set(...cara.medidas.boca);
  cara.junta.localToWorld(pontoDaBoca);
  voador.grupo.position.copy(pontoDaBoca);
  Object.assign(voador, { tempo: 0, duracao, velocidadeX: Math.sin(direcao) * velocidade, velocidadeZ: Math.cos(direcao) * velocidade, velocidadeY: subida });
  voador.grupo.visible = true;
}

// Levou um golpe. golpesSeguidos: quantos já levou nesta tontura (a careta vai crescendo)
export function fazerCareta(chefe, golpesSeguidos, acabouAFase) {
  const { cara } = chefe;
  if (!cara) return;
  cara.lado = -cara.lado;
  cara.forca = acabouAFase ? 1.35 : 0.65 + 0.35 * Math.min(1, golpesSeguidos / GOLPES_ATE_A_CARETA_MAIOR);
  cara.tempoDaCareta = DURACAO_DA_CARETA * (acabouAFase ? 2 : 1);
  // A baba sai para o lado para onde a cara foi
  const paraOLado = chefe.angulo + cara.lado * 1.2;
  for (let i = 0; i < BABAS_POR_GOLPE; i++) {
    jogarDaBoca(cara, cara.babas[cara.proximaBaba], paraOLado + (Math.random() - 0.5) * 0.9, 2 + Math.random() * 2.5, 2 + Math.random() * 2, TEMPO_DA_BABA);
    cara.proximaBaba = (cara.proximaBaba + 1) % BABAS;
  }
  if (acabouAFase) jogarDaBoca(cara, cara.dente, paraOLado, 3.2, 6, TEMPO_DO_DENTE);
}
// Acordou da tontura e viu a besteira: olhos arregalados
export function levarSusto(cara, duracao) {
  if (cara) cara.tempoDoSusto = duracao;
}
export const estaDeBocaAberta = (cara) => Boolean(cara) && (cara.tempoDaCareta > 0 || cara.tempoDoSusto > 0);

function moverVoador(voador, segundos) {
  if (!voador.grupo.visible) return;
  voador.tempo += segundos;
  const { position, rotation, scale } = voador.grupo;
  voador.velocidadeY -= GRAVIDADE * segundos;
  position.x += voador.velocidadeX * segundos;
  position.y += voador.velocidadeY * segundos;
  position.z += voador.velocidadeZ * segundos;
  if (position.y < 0.12) {
    position.y = 0.12;
    const quique = voador.velocidadeY < -2 ? 0.45 : 0;
    voador.velocidadeY *= -quique;
    voador.velocidadeX *= quique;
    voador.velocidadeZ *= quique;
  } else rotation.set(voador.tempo * 13, 0, voador.tempo * 9);
  const resta = Math.min(1, (voador.duracao - voador.tempo) / 0.25);
  if (resta <= 0) voador.grupo.visible = false;
  else scale.setScalar(voador.tamanho * resta);
}

// Antes de ficha.posar: a junta volta ao que era sem a careta
export function desfazerCareta(cara) {
  if (!cara) return;
  cara.junta.rotation.copy(cara.giroParado);
  cara.junta.scale.copy(cara.tamanhoParado);
}
// Depois de ficha.posar: a careta por cima da pose
export function mostrarCareta(cara, segundos, tempoVivo) {
  if (!cara) return;
  cara.tempoDaCareta = Math.max(0, cara.tempoDaCareta - segundos);
  cara.tempoDoSusto = Math.max(0, cara.tempoDoSusto - segundos);
  const estaApanhando = cara.tempoDaCareta > 0;
  cara.giro += ((estaApanhando ? cara.lado * cara.forca : 0) - cara.giro) * (1 - Math.exp(-RAPIDEZ_DO_GIRO * segundos));
  const aberturaPedida = estaApanhando ? cara.forca : cara.tempoDoSusto > 0 ? 1.1 : 0;
  cara.abertura += (aberturaPedida - cara.abertura) * (1 - Math.exp(-RAPIDEZ_DOS_OLHOS * segundos));
  const { junta, medidas } = cara;
  junta.rotation.y += cara.giro * medidas.giro;
  junta.rotation.z -= cara.giro * medidas.giro * 0.35;
  const amassado = Math.abs(cara.giro) * AMASSADO;
  junta.scale.x *= 1 - amassado;
  junta.scale.y *= 1 + amassado * 0.6;
  for (const doChefe of cara.olhos) {
    const { olho, raio, z } = doChefe;
    olho.visible = cara.abertura > 0.04;
    empurrarSobrancelha(doChefe, olho.visible ? cara.abertura : 0);
    if (!olho.visible) continue;
    const tremida = Math.sin(tempoVivo * 47 + z) * 0.05;
    const tamanho = raio * (0.7 + cara.abertura * (OLHO_SALTADO + tremida));
    olho.scale.set(tamanho, tamanho * (1 + cara.abertura * 0.12), tamanho);
    olho.position.z = z + raio * cara.abertura * 0.45;
  }
  for (const baba of cara.babas) moverVoador(baba, segundos);
  moverVoador(cara.dente, segundos);
}
