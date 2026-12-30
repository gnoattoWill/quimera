// O encontro com a macaquinha (versão 1.0.43, etapa R9; ROGUELITE.md 8, GDD 9.3.0): o que acontece quando o macaquinho
// chega perto dela. Desde a versão 1.3.0 são duas cenas (historia.js): o final verdadeiro, na primeira vez, e, daí em
// diante, um piquenique.
// Cada cena é uma função do tempo: o lugar de cada um sai de uma lista de momentos [segundo, x, y, z]
// (seguirCaminho). Por isso pular é só pôr o tempo no fim.
// O palco (versão 1.0.77) é a ilha da macaquinha, e a câmera olha sempre para o norte: ele à esquerda (x < 0),
// ela à direita, z > 0 é para a câmera, e o mar com o sol descendo fica atrás (z < 0).
import * as THREE from 'three';
import { CENA_DO_FINAL, CENA_DO_PIQUENIQUE } from './historia.js';
import { criarBananaSolta } from './banana.js';
import { criarEstadoDaAnimacao, animarPersonagem, limitarDobraDosCotovelos, alcancarPonto } from './animacaoDoPersonagem.js';
import { definirExpressao } from './personagem.js';
import { enquadrarLivre } from './camera.js';
import { tocarBeijo, tocarEstrelaAparecendo, tocarMacaco, tocarTapa } from './sons.js';

// ===== Valores para ajustar testando =====
// Onde cada um fica no começo da cena (x dele é o negativo do dela) e quanto o palco fica na frente da toalha
const MARCAS = { [CENA_DO_FINAL]: 1.5, [CENA_DO_PIQUENIQUE]: 1.05 };
const NA_FRENTE_DA_TOALHA = 1.9; // metros
const AVANCOS = { [CENA_DO_FINAL]: NA_FRENTE_DA_TOALHA, [CENA_DO_PIQUENIQUE]: 0 };
const VELOCIDADE_ATE_A_MARCA = 2.2; // metros por segundo
const DURACOES = { [CENA_DO_FINAL]: 15, [CENA_DO_PIQUENIQUE]: 10.5 }; // segundos
// O beijo na toalha: segundos desde que se sentam
const BEIJO = 3; // as cabeças se encostam
const FIM_DO_BEIJO = 4.4;
const LADO_NA_TOALHA = 0.44; // metros do meio até cada um
const VIRADOS_UM_PARA_O_OUTRO = 0.75; // radianos (0 = de frente para a câmera)
// Altura do sol em cada cena: [segundo, raios acima do mar]. 1 = encostando no mar, que é a hora do beijo
const SOL = {
  [CENA_DO_FINAL]: [[0, 1.5], [7, 1.35], [11.2, 1], [15, 0.35]],
  [CENA_DO_PIQUENIQUE]: [[0, 1.5], [7.6, 1], [10.5, 0.35]],
};
const RAPIDEZ_DA_CAMERA = 3.2;
// ========================================

const limitar = (valor) => Math.min(1, Math.max(0, valor));
const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);
const passar = (tempo, comeco, fim) => suavizar(limitar((tempo - comeco) / (fim - comeco)));
// Sobe de 0 a 1 e volta, entre comeco e fim
const pulsar = (tempo, comeco, fim) => Math.sin(limitar((tempo - comeco) / (fim - comeco)) * Math.PI);

function seguirCaminho(chaves, tempo, saida) {
  let i = 0;
  while (i < chaves.length - 1 && tempo >= chaves[i + 1][0]) i++;
  const de = chaves[i];
  const para = chaves[Math.min(i + 1, chaves.length - 1)];
  const fracao = para === de ? 0 : suavizar(limitar((tempo - de[0]) / (para[0] - de[0])));
  return saida.set(de[1] + (para[1] - de[1]) * fracao, de[2] + (para[2] - de[2]) * fracao, de[3] + (para[3] - de[3]) * fracao);
}

// ---------- As cenas ----------

// soltarCoracoesNoMundo(x, y, z, quantidade)
// Devolve { palco, preparar(qualCena), comecar(qualCena, dados), atualizar(segundos) => terminou, pular(), terminar() }
export function criarCenasDeChegada(opcoes, soltarCoracoesNoMundo) {
  const palco = new THREE.Group();
  palco.visible = false;
  let banana = null; // a do piquenique, criada só quando a cena precisa

  let numero = CENA_DO_FINAL;
  let tempo = 0;
  let tempoAntes = 0;
  let segundos = 0;
  let maosDadas = 0; // 0 a 1, na toalha
  let camera = null;
  let ele = null;
  let ela = null;
  const posicaoDaCamera = new THREE.Vector3();
  const alvoDaCamera = new THREE.Vector3();
  // Reaproveitados
  const ponto = new THREE.Vector3();
  const pontoDepois = new THREE.Vector3();
  const noMundo = new THREE.Vector3();

  const naHora = (instante) => tempoAntes < instante && tempo >= instante;
  const levarAoMundo = (x, y, z) => palco.localToWorld(noMundo.set(x, y, z));
  const soltarCoracoes = (x, y, z, quantidade) => {
    levarAoMundo(x, y, z);
    soltarCoracoesNoMundo(noMundo.x, noMundo.y, noMundo.z, quantidade);
  };

  // Põe um dos dois no lugar do caminho; andando, vira para onde vai e mexe as pernas
  function guiar(ator, chaves, olharX, olharZ) {
    seguirCaminho(chaves, tempo, ponto);
    seguirCaminho(chaves, tempo + 0.06, pontoDepois);
    const andouX = pontoDepois.x - ponto.x;
    const andouZ = pontoDepois.z - ponto.z;
    const rapidez = Math.hypot(andouX, andouZ) / 0.06;
    const estaNoChao = ponto.y < 0.02;
    const andando = estaNoChao ? limitar(rapidez / 3.5) : 0;
    const anguloDesejado = andando > 0.12 ? Math.atan2(andouX, andouZ) : Math.atan2((olharX - ponto.x), olharZ - ponto.z);
    const falta = Math.atan2(Math.sin(anguloDesejado - ator.angulo), Math.cos(anguloDesejado - ator.angulo));
    ator.angulo += falta * (segundos > 0 ? 1 - Math.exp(-14 * segundos) : 1);
    animarPersonagem(ator.juntas, ator.animacao, segundos, andando, 0);
    ator.x = ponto.x;
    ator.y = ponto.y;
    ator.z = ponto.z;
    ator.inclinar = 0;
    ator.tombar = 0;
    ator.giro = 0;
    ator.modelo.visible = true;
  }
  function assentar(ator) {
    levarAoMundo(ator.x, ator.y, ator.z);
    if (ator.modelo.parent) ator.modelo.parent.worldToLocal(noMundo);
    ator.modelo.position.copy(noMundo);
    if (ator.sombra) ator.sombra.visible = ator.y < 0.05; // no ar, ela subiria junto
    ator.modelo.rotation.set(ator.inclinar, palco.rotation.y + ator.angulo + ator.giro, ator.tombar);
  }
  const fazerCara = (ator, expressao) => definirExpressao(ator.juntas.rosto, expressao);
  // forca 0 a 1: leva os braços da pose de agora até o ângulo (-1.5: para a frente; -2.9: para cima)
  function erguerBracos(ator, angulo, forca, abertura = 0.25) {
    const { ombroDireito, ombroEsquerdo, cotoveloDireito, cotoveloEsquerdo } = ator.juntas;
    for (const [ombro, cotovelo, sinal] of [[ombroDireito, cotoveloDireito, -1], [ombroEsquerdo, cotoveloEsquerdo, 1]]) {
      ombro.rotation.x += (angulo - ombro.rotation.x) * forca;
      ombro.rotation.z += (sinal * abertura - ombro.rotation.z) * forca;
      cotovelo.rotation.x += (-0.25 - cotovelo.rotation.x) * forca;
    }
    limitarDobraDosCotovelos(ator.juntas);
  }
  function sentar(ator, forca) {
    const { quadril, pernaDireita, pernaEsquerda, joelhoDireito, joelhoEsquerdo } = ator.juntas;
    quadril.position.y += (0.2 - quadril.position.y) * forca;
    for (const [perna, joelho, sinal] of [[pernaDireita, joelhoDireito, -1], [pernaEsquerda, joelhoEsquerdo, 1]]) {
      perna.rotation.x += (-1.4 - perna.rotation.x) * forca;
      perna.rotation.z = sinal * 0.25 * forca;
      joelho.rotation.x += (0.2 - joelho.rotation.x) * forca;
    }
  }
  // O beijo na toalha (versão 1.0.77, no lugar do antigo, em que o corpo inteiro tombava): sentados lado a
  // lado, dão as mãos e se olham; só a cabeça e um pouco do tronco chegam perto. "desde": segundos sentados
  function namorar(desde, z, levantando = 0) {
    const sentados = passar(desde, 0, 0.6) * (1 - levantando);
    const seOlham = passar(desde, 0.9, 1.5) * (1 - levantando);
    const perto = passar(desde, 2.1, BEIJO) * (1 - passar(desde, FIM_DO_BEIJO, FIM_DO_BEIJO + 0.7));
    maosDadas = passar(desde, 0.6, 1.3) * (1 - levantando);
    for (const [ator, sinal] of [[ele, 1], [ela, -1]]) {
      ator.angulo += (sinal * VIRADOS_UM_PARA_O_OUTRO - ator.angulo) * passar(desde, 0, 0.6) * (1 - levantando);
      sentar(ator, sentados);
      const { cabeca, tronco } = ator.juntas;
      cabeca.rotation.y += (sinal * (Math.PI / 2 - VIRADOS_UM_PARA_O_OUTRO) * 0.92 - cabeca.rotation.y) * seOlham;
      cabeca.rotation.x += (0.05 * perto - cabeca.rotation.x) * seOlham;
      // De ladinho, cada um para um lado: os focinhos não batem de frente
      cabeca.rotation.z += (sinal * 0.05 - 0.16 * perto - cabeca.rotation.z) * seOlham;
      tronco.rotation.x += 0.07 * perto;
      tronco.rotation.z -= sinal * 0.07 * perto;
      if (desde > 0) fazerCara(ator, perto > 0.55 ? 'olhosFechados' : 'feliz');
    }
    if (naHora(tempo - desde + BEIJO)) {
      tocarBeijo();
      soltarCoracoes(0, 1.25, z + 0.1, 5);
    }
    if (desde > BEIJO && desde < FIM_DO_BEIJO + 1 && Math.floor(desde / 0.45) !== Math.floor((desde - segundos) / 0.45)) soltarCoracoes(0, 1.35, z, 1);
  }
  // As mãos de dentro se encontram no meio dos dois, na frente. Depois de assentar: usa o lugar de verdade
  function juntarMaos() {
    levarAoMundo((ele.x + ela.x) / 2, 0.36, (ele.z + ela.z) / 2 + 0.3);
    for (const [ator, mao] of [[ele, 'esquerda'], [ela, 'direita']]) {
      ator.modelo.updateWorldMatrix(true, true);
      alcancarPonto(ator.juntas, mao, ator.juntas.tronco.worldToLocal(ponto.copy(noMundo)), maosDadas);
    }
  }
  // Ela com os braços no pescoço dele e os pés no ar, os dois rodando
  function rodarAbracados(forca, quanto) {
    const angulo = Math.PI / 2 + quanto;
    ele.angulo = angulo;
    ela.angulo = angulo + Math.PI;
    const deEle = 0.02; // ele fica quase no meio
    ele.x = -Math.sin(angulo) * (0.21 - (0.21 - deEle) * forca);
    ele.z = -Math.cos(angulo) * (0.21 - (0.21 - deEle) * forca);
    ela.x = Math.sin(angulo) * (0.21 + 0.19 * forca);
    ela.z = Math.cos(angulo) * (0.21 + 0.19 * forca);
    ela.y = 0.3 * forca;
    ela.inclinar = -0.12 * forca;
    erguerBracos(ela, -1.5, forca, -0.1);
    erguerBracos(ele, -1.15, forca, 0.12);
    const { pernaDireita, pernaEsquerda, joelhoDireito, joelhoEsquerdo } = ela.juntas;
    pernaDireita.rotation.x = pernaEsquerda.rotation.x = 0.35 * forca;
    joelhoDireito.rotation.x = joelhoEsquerdo.rotation.x = 1.3 * forca;
  }
  function pularDeAlegria(ator, forca) {
    ator.y += Math.abs(Math.sin(tempo * 7)) * 0.35 * forca;
    erguerBracos(ator, -2.8, forca, 0.35);
  }

  function filmar(chaves, chavesDoAlvo) {
    const fracao = segundos > 0 ? 1 - Math.exp(-RAPIDEZ_DA_CAMERA * segundos) : 0;
    seguirCaminho(chaves, tempo, ponto);
    posicaoDaCamera.lerp(levarAoMundo(ponto.x, ponto.y, ponto.z), tempo === tempoAntes ? 1 : fracao);
    seguirCaminho(chavesDoAlvo, tempo, ponto);
    alvoDaCamera.lerp(levarAoMundo(ponto.x, ponto.y, ponto.z), tempo === tempoAntes ? 1 : fracao);
    // Acabou: olha mais para baixo, e eles sobem para cima do painel do fim
    const quantoBaixar = passar(tempo, DURACOES[numero], DURACOES[numero] + 1.2) * posicaoDaCamera.distanceTo(alvoDaCamera) * 0.32;
    ponto.set(alvoDaCamera.x, alvoDaCamera.y - quantoBaixar, alvoDaCamera.z);
    enquadrarLivre(camera, posicaoDaCamera, ponto, segundos);
  }

  const cenas = {
    // O final verdadeiro (versão 1.3.0): eles se veem, correm, se abraçam rodando, comemoram e se beijam na toalha
    [CENA_DO_FINAL]() {
      const CORREM = 1.1;
      const ABRACO = 2;
      const SOLTAM = 4.7;
      const SENTAM = 8.2;
      const longe = MARCAS[CENA_DO_FINAL];
      const naToalha = [LADO_NA_TOALHA, 0, -NA_FRENTE_DA_TOALHA];
      const abracados = passar(tempo, ABRACO - 0.1, ABRACO + 0.25) * (1 - passar(tempo, SOLTAM - 0.35, SOLTAM));
      for (const [ator, sinal] of [[ele, -1], [ela, 1]]) {
        const [x, y, z] = naToalha;
        guiar(ator, [[CORREM, sinal * longe, 0, 0], [ABRACO, sinal * 0.21, 0, 0], [SOLTAM - 0.35, sinal * 0.21, 0, 0], [SOLTAM + 0.1, sinal * 0.45, 0, 0], [SENTAM - 1.3, sinal * 0.45, 0, 0], [SENTAM, sinal * x, y, z]], -sinal * (tempo > SENTAM - 1.3 ? 0.2 : 9), tempo > SENTAM - 1.3 ? z : 0);
        fazerCara(ator, tempo < 0.8 ? 'bocaAberta' : abracados > 0.5 ? 'olhosFechados' : 'feliz');
        erguerBracos(ator, -1.5, passar(tempo, CORREM - 0.5, CORREM - 0.1) * (1 - passar(tempo, ABRACO, ABRACO + 0.2)), 0.55); // de braços abertos
        ator.y += 0.3 * pulsar(tempo, 0.35, 0.75); // o susto bom
      }
      if (naHora(0.35)) tocarMacaco();
      if (abracados > 0) rodarAbracados(abracados, passar(tempo, ABRACO + 0.1, SOLTAM - 0.2) * Math.PI * 4);
      if (naHora(ABRACO)) {
        tocarTapa();
        soltarCoracoes(0, 1.5, 0, 4);
      }
      if (tempo > ABRACO + 0.5 && tempo < SENTAM - 1.4 && Math.floor(tempo / 0.6) !== Math.floor(tempoAntes / 0.6)) soltarCoracoes(0, 1.8, 0, 1);
      const festa = passar(tempo, SOLTAM + 0.1, SOLTAM + 0.4) * (1 - passar(tempo, SENTAM - 1.7, SENTAM - 1.4));
      for (const ator of [ele, ela]) pularDeAlegria(ator, festa);
      if (naHora(SOLTAM + 0.3)) {
        tocarMacaco();
        tocarEstrelaAparecendo(3);
      }
      if (tempo > SENTAM) namorar(tempo - SENTAM, -NA_FRENTE_DA_TOALHA);
      const z = -NA_FRENTE_DA_TOALHA;
      filmar(
        [[0, 0, 1.8, 6.4], [ABRACO, 0, 1.6, 3.7], [SOLTAM, 0.5, 1.9, 3.9], [SENTAM - 1.4, 0, 1.6, 3.8], [SENTAM + BEIJO, 0, 1.2, 1.1], [SENTAM + FIM_DO_BEIJO + 0.4, 0, 1.2, 1.1], [DURACOES[CENA_DO_FINAL], 0, 1.9, 4.1]],
        [[0, 0, 0.9, 0], [ABRACO, 0, 1, 0], [SENTAM - 1.4, 0, 1, 0], [SENTAM + BEIJO, 0, 0.82, z], [SENTAM + FIM_DO_BEIJO + 0.4, 0, 0.82, z], [DURACOES[CENA_DO_FINAL], 0, 1.15, z]],
      );
    },

    // Depois do final: piquenique em paz
    [CENA_DO_PIQUENIQUE]() {
      const SE_JUNTAM = 4;
      const sentados = passar(tempo, 0, 0.5);
      // Para o beijo, chegam para o meio da toalha
      const pertinho = passar(tempo, SE_JUNTAM, SE_JUNTAM + 0.6);
      guiar(ele, [[SE_JUNTAM, -MARCAS[CENA_DO_PIQUENIQUE], 0, 0], [SE_JUNTAM + 0.6, -LADO_NA_TOALHA, 0, 0]], 1, 0);
      guiar(ela, [[SE_JUNTAM, MARCAS[CENA_DO_PIQUENIQUE], 0, 0], [SE_JUNTAM + 0.6, LADO_NA_TOALHA, 0, 0]], -1, 0);
      for (const ator of [ele, ela]) {
        sentar(ator, sentados * (1 - pulsar(tempo, SE_JUNTAM - 0.1, SE_JUNTAM + 0.7) * 0.5) * (1 - pertinho));
        fazerCara(ator, tempo > 2 && tempo < 3.6 && Math.sin(tempo * 14) > 0 ? 'normal' : 'feliz');
      }
      if (tempo > SE_JUNTAM) namorar(tempo - SE_JUNTAM - 0.6, 0);
      // Ela dá uma banana a ele, que come
      const entregou = passar(tempo, 1, 1.7);
      erguerBracos(ela, -1.4, passar(tempo, 0.5, 0.9) * (1 - passar(tempo, 1.8, 2.2)), 0);
      erguerBracos(ele, -1.3 - 0.6 * passar(tempo, 1.8, 2.2), passar(tempo, 0.9, 1.3) * (1 - passar(tempo, 3.4, 3.8)), -0.05);
      banana.visible = tempo > 0.5 && tempo < 3.4;
      banana.position.set((0.5 - entregou * 1.15 - 0.15 * passar(tempo, 1.8, 2.2)), 0.55 + pulsar(tempo, 1, 1.7) * 0.25 + 0.25 * passar(tempo, 1.8, 2.2), 0.05);
      banana.scale.setScalar(1 - 0.6 * passar(tempo, 2.2, 3.4));
      if (naHora(3.4)) tocarMacaco();
      if (tempo < SE_JUNTAM && Math.floor(tempo / 1.1) !== Math.floor(tempoAntes / 1.1)) soltarCoracoes(0, 1.6, 0.2, 1);
      filmar([[0, 0, 1.7, 4.8], [4, 0, 1.6, 4.6], [7.6, 0, 1.2, 3], [9, 0, 1.2, 3], [10.5, 0, 1.6, 5]], [[0, 0, 0.8, 0], [7.6, 0, 0.82, 0], [9, 0, 0.82, 0], [10.5, 0, 0.95, 0]]);
    },
  };

  // Antes da cena (tempo negativo), os dois andam de onde estavam até as marcas
  let tempoAteAsMarcas = 0;
  function irAteAsMarcas() {
    for (const [ator, sinal, outro] of [[ele, -1, 1], [ela, 1, -1]]) {
      guiar(ator, [[-tempoAteAsMarcas, ...ator.inicio], [0, sinal * MARCAS[numero], 0, 0]], outro * MARCAS[numero], 0);
      fazerCara(ator, 'feliz');
    }
    filmar([[-tempoAteAsMarcas, 0, 2.2, 5.6], [0, 0, 1.8, 4 + MARCAS[numero] * 1.3]], [[-tempoAteAsMarcas, 0, 0.9, 0]]);
  }
  function rodar() {
    maosDadas = 0;
    if (tempo < 0) irAteAsMarcas();
    else cenas[numero]();
    assentar(ele);
    assentar(ela);
    if (maosDadas > 0) juntarMaos();
  }
  const criarAtor = ({ juntas, modelo, sombra }) => ({ juntas, modelo, sombra, animacao: criarEstadoDaAnimacao(), angulo: modelo.rotation.y, giro: 0, inclinar: 0, tombar: 0, x: 0, y: 0, z: 0 });

  return {
    palco,
    // Monta os modelos da cena antes da hora (sem travar no meio)
    preparar(qualCena) {
      if (qualCena !== CENA_DO_PIQUENIQUE || banana) return;
      banana = criarBananaSolta(opcoes);
      palco.add(banana);
    },
    // toalha: o meio dela no mundo
    comecar(qualCena, dados) {
      numero = qualCena;
      camera = dados.camera;
      palco.position.copy(dados.toalha);
      palco.position.z += AVANCOS[numero];
      palco.visible = true;
      palco.updateMatrixWorld(true);
      ele = criarAtor(dados.jogador);
      ela = criarAtor(dados.macaquinha);
      tempoAteAsMarcas = 0.4;
      for (const ator of [ele, ela]) {
        ator.modelo.getWorldPosition(ponto);
        palco.worldToLocal(ponto);
        ator.inicio = [ponto.x, 0, ponto.z];
        const falta = Math.hypot(ponto.x - (ator === ele ? -1 : 1) * MARCAS[numero], ponto.z);
        tempoAteAsMarcas = Math.max(tempoAteAsMarcas, falta / VELOCIDADE_ATE_A_MARCA);
      }
      if (banana) banana.visible = false;
      tempo = tempoAntes = -tempoAteAsMarcas;
      segundos = 0;
      // A câmera sai de onde está, sem corte
      posicaoDaCamera.copy(camera.position);
      alvoDaCamera.copy(camera.getWorldDirection(noMundo)).multiplyScalar(4).add(camera.position);
    },
    // Depois do fim continua (parados, respirando), atrás da tela do fim
    atualizar(segundosDoQuadro) {
      segundos = segundosDoQuadro;
      tempoAntes = tempo;
      tempo += segundosDoQuadro;
      rodar();
      return tempo >= DURACOES[numero];
    },
    // Raios acima do mar (porDoSol.js)
    lerAlturaDoSol() {
      seguirCaminho(SOL[numero].map(([instante, altura]) => [instante, altura, 0, 0]), tempo, ponto);
      return ponto.x;
    },
    pular() {
      tempo = tempoAntes = Math.max(tempo, DURACOES[numero]);
      segundos = 0;
      rodar();
    },
    terminar() {
      palco.visible = false;
      for (const ator of [ele, ela]) {
        if (!ator) continue;
        ator.modelo.visible = true;
        if (ator.sombra) ator.sombra.visible = true;
        ator.modelo.rotation.x = ator.modelo.rotation.z = 0;
        definirExpressao(ator.juntas.rosto, 'normal');
      }
      ele = ela = null;
    },
  };
}
