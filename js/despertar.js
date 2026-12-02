// Despertar: quando o jogador cria um personagem ou escolhe um save, o tanque dele abre no HUB.
// 1. O personagem dorme flutuando no líquido.
// 2. O vidro desce para dentro do chão e a água vaza rápido, espirrando e formando uma poça.
// 3. Sem a água, o personagem cai, aterrissa agachado e se levanta.
// 4. A partir daí o jogador controla o personagem.
import * as THREE from 'three';
import { posicionarAberturaDoTanque, ALTURA_DA_BASE } from './tanqueDeVidro.js';
import {
  aplicarPoseFlutuando, aplicarPoseCaindo, somarPoseAgachado, somarPoseDePronto, animarPersonagem,
} from './animacaoDoPersonagem.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

// Linha do tempo, em segundos desde o começo
const INICIO_DA_ABERTURA = 1.0; // tempo dormindo antes de abrir
const DURACAO_DA_DESCIDA_DO_VIDRO = 0.9;
const DURACAO_DO_ESVAZIAMENTO = 0.45; // a água sai bem rápido
const ATRASO_DA_DESCIDA_DA_BASE = 0.3;
const DURACAO_DA_DESCIDA_DA_BASE = 0.5;
const ATRASO_DA_QUEDA = 0.3; // o personagem cai quando a água já baixou
const TEMPO_AGACHADO = 0.6;
const DURACAO_DO_LEVANTAR = 0.6;
const DURACAO_DA_POSE_DE_PRONTO = 0.75; // punho para o alto depois de levantar

const GRAVIDADE = 14; // um pouco mais forte que a real: queda rápida e com peso, estilo jogo de plataforma
const ALTURA_FLUTUANDO_ACIMA_DA_BASE = 0.12;

const RAIO_MAXIMO_DA_POCA = 1.9;
const DURACAO_DA_POCA_CRESCENDO = 0.8;
const DURACAO_DA_POCA_SECANDO = 4;
const OPACIDADE_DA_POCA = 0.32;

const QUANTIDADE_DE_GOTAS = 16;

// Funções de suavização: deixam o movimento começar ou terminar devagar
function limitarEntreZeroEUm(valor) {
  return Math.min(Math.max(valor, 0), 1);
}
function acelerar(progresso) {
  return progresso * progresso;
}
function desacelerar(progresso) {
  return 1 - (1 - progresso) * (1 - progresso);
}

// Cria a poça e as gotas (uma vez só) e põe na cena do HUB
export function criarDespertar(cena) {
  const materialDaAgua = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
    color: 0x3dff8a, transparent: true, opacity: OPACIDADE_DA_POCA, depthWrite: false,
  }));
  const poca = new THREE.Mesh(new THREE.CircleGeometry(1, 14), materialDaAgua);
  poca.rotation.x = -Math.PI / 2;
  poca.visible = false;
  cena.add(poca);

  const materialDasGotas = aplicarCurvaturaDoMundo(new THREE.MeshLambertMaterial({
    color: 0x5dffa0, emissive: 0x0b6b30, flatShading: true,
  }));
  const geometriaDaGota = new THREE.BoxGeometry(0.07, 0.07, 0.07);
  const gotas = [];
  for (let i = 0; i < QUANTIDADE_DE_GOTAS; i++) {
    const malha = new THREE.Mesh(geometriaDaGota, materialDasGotas);
    malha.visible = false;
    cena.add(malha);
    gotas.push({ malha, velocidade: new THREE.Vector3(), atraso: 0, saiu: false });
  }

  return {
    poca,
    materialDaAgua,
    gotas,
    estaAcontecendo: false,
    tempo: 0,
    tanque: null,
    obstaculoDoTanque: null,
    escalaDoTanque: 1,
    jogador: null,
    velocidadeDeQueda: 0,
    estaCaindo: false,
    momentoDaAterrissagem: null,
    tempoDaPocaSecando: 0,
  };
}

// Começa a sequência no tanque escolhido, com o jogador dentro dele
export function comecarDespertar(despertar, tanqueDoHub, escalaDoTanque, jogador) {
  despertar.estaAcontecendo = true;
  despertar.tempo = 0;
  despertar.tanque = tanqueDoHub.tanque;
  despertar.obstaculoDoTanque = tanqueDoHub.obstaculo;
  despertar.escalaDoTanque = escalaDoTanque;
  despertar.jogador = jogador;
  despertar.velocidadeDeQueda = 0;
  despertar.estaCaindo = false;
  despertar.momentoDaAterrissagem = null;
  despertar.tempoDaPocaSecando = 0;

  posicionarAberturaDoTanque(despertar.tanque, 0, 1, 0);

  const posicaoDoTanque = despertar.tanque.grupo.position;
  jogador.modelo.position.set(posicaoDoTanque.x, calcularAlturaFlutuando(despertar), posicaoDoTanque.z);
  jogador.anguloDoCorpo = 0; // de frente para a câmera
  jogador.modelo.rotation.y = 0;
  jogador.sombra.visible = false;

  const posicaoDaPoca = despertar.poca.position;
  posicaoDaPoca.set(posicaoDoTanque.x, 0.015, posicaoDoTanque.z);
  despertar.poca.visible = false;
  for (const gota of despertar.gotas) gota.malha.visible = false;
  prepararGotas(despertar);
}

function calcularAlturaFlutuando(despertar) {
  return (ALTURA_DA_BASE + ALTURA_FLUTUANDO_ACIMA_DA_BASE) * despertar.escalaDoTanque;
}

// Cada gota sai da borda do tanque, para fora e para cima, num momento diferente
function prepararGotas(despertar) {
  const posicaoDoTanque = despertar.tanque.grupo.position;
  const raioDaBorda = 0.6 * despertar.escalaDoTanque;
  for (let i = 0; i < despertar.gotas.length; i++) {
    const gota = despertar.gotas[i];
    const angulo = (i / despertar.gotas.length) * Math.PI * 2 + Math.random() * 0.3;
    const forcaParaFora = 2 + Math.random() * 1.8;
    gota.malha.position.set(
      posicaoDoTanque.x + Math.sin(angulo) * raioDaBorda,
      0.6 + Math.random() * 1.2,
      posicaoDoTanque.z + Math.cos(angulo) * raioDaBorda
    );
    gota.velocidade.set(Math.sin(angulo) * forcaParaFora, 1 + Math.random() * 1.5, Math.cos(angulo) * forcaParaFora);
    gota.atraso = INICIO_DA_ABERTURA + Math.random() * DURACAO_DO_ESVAZIAMENTO;
    gota.saiu = false;
  }
}

// Avança a sequência. Devolve true enquanto o jogador ainda não pode controlar o personagem.
export function atualizarDespertar(despertar, segundosDesdeUltimoQuadro) {
  atualizarPocaEGotas(despertar, segundosDesdeUltimoQuadro);
  if (!despertar.estaAcontecendo) return false;

  despertar.tempo += segundosDesdeUltimoQuadro;
  const tempo = despertar.tempo;
  const jogador = despertar.jogador;
  const posicao = jogador.modelo.position;

  // ----- Tanque abrindo -----
  const tempoAbrindo = tempo - INICIO_DA_ABERTURA;
  const descidaDoVidro = acelerar(limitarEntreZeroEUm(tempoAbrindo / DURACAO_DA_DESCIDA_DO_VIDRO));
  const nivelDaAgua = 1 - limitarEntreZeroEUm(tempoAbrindo / DURACAO_DO_ESVAZIAMENTO);
  const descidaDaBase = desacelerar(
    limitarEntreZeroEUm((tempoAbrindo - ATRASO_DA_DESCIDA_DA_BASE) / DURACAO_DA_DESCIDA_DA_BASE)
  );
  posicionarAberturaDoTanque(despertar.tanque, descidaDoVidro, nivelDaAgua, descidaDaBase);
  if (tempoAbrindo > 0) despertar.obstaculoDoTanque.raio = 0; // tanque aberto não bloqueia mais a passagem

  // ----- Personagem -----
  if (despertar.momentoDaAterrissagem === null) {
    if (tempoAbrindo < ATRASO_DA_QUEDA) {
      // Dormindo, boiando devagar
      posicao.y = calcularAlturaFlutuando(despertar) + Math.sin(tempo * 1.3) * 0.04;
      aplicarPoseFlutuando(jogador.juntas, tempo);
    } else {
      // Caindo com gravidade até o chão
      despertar.velocidadeDeQueda -= GRAVIDADE * segundosDesdeUltimoQuadro;
      posicao.y += despertar.velocidadeDeQueda * segundosDesdeUltimoQuadro;
      aplicarPoseCaindo(jogador.juntas, tempo);
      if (posicao.y <= 0) {
        posicao.y = 0;
        despertar.momentoDaAterrissagem = tempo;
        jogador.sombra.visible = true;
      }
    }
    return true;
  }

  // Aterrissou: fica agachado um instante e depois levanta
  const tempoNoChao = tempo - despertar.momentoDaAterrissagem;
  // Pose parada por baixo; a pose agachada é somada por cima e vai sumindo ao levantar
  animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDesdeUltimoQuadro, 0);
  let quantoAgachado = 1;
  if (tempoNoChao < 0.12) {
    quantoAgachado = 1 + 0.15 * Math.sin((tempoNoChao / 0.12) * Math.PI); // afunda um pouco mais no impacto
  } else if (tempoNoChao > TEMPO_AGACHADO) {
    quantoAgachado = 1 - desacelerar(limitarEntreZeroEUm((tempoNoChao - TEMPO_AGACHADO) / DURACAO_DO_LEVANTAR));
  }
  somarPoseAgachado(jogador.juntas, quantoAgachado);

  // Já de pé: punho para o alto rapidinho, e volta
  const tempoDePe = tempoNoChao - TEMPO_AGACHADO - DURACAO_DO_LEVANTAR;
  if (tempoDePe > 0) {
    const proporcao = limitarEntreZeroEUm(tempoDePe / DURACAO_DA_POSE_DE_PRONTO);
    const pesoDaPose = proporcao < 0.3 ? desacelerar(proporcao / 0.3) : 1 - acelerar((proporcao - 0.3) / 0.7);
    somarPoseDePronto(jogador.juntas, pesoDaPose);
  }

  if (tempoDePe >= DURACAO_DA_POSE_DE_PRONTO) {
    despertar.estaAcontecendo = false;
    return false;
  }
  return true;
}

// A poça cresce quando a água vaza e depois seca devagar; as gotas voam e somem ao tocar o chão
function atualizarPocaEGotas(despertar, segundosDesdeUltimoQuadro) {
  if (!despertar.tanque) return;
  const tempoAbrindo = despertar.tempo - INICIO_DA_ABERTURA;

  if (tempoAbrindo > 0) {
    despertar.poca.visible = true;
    const crescimento = desacelerar(limitarEntreZeroEUm(tempoAbrindo / DURACAO_DA_POCA_CRESCENDO));
    despertar.poca.scale.setScalar(Math.max(0.01, RAIO_MAXIMO_DA_POCA * crescimento));
    if (!despertar.estaAcontecendo) {
      despertar.tempoDaPocaSecando += segundosDesdeUltimoQuadro;
      const secagem = limitarEntreZeroEUm(despertar.tempoDaPocaSecando / DURACAO_DA_POCA_SECANDO);
      despertar.materialDaAgua.opacity = OPACIDADE_DA_POCA * (1 - secagem);
      if (secagem >= 1) despertar.poca.visible = false;
    } else {
      despertar.materialDaAgua.opacity = OPACIDADE_DA_POCA;
    }
  }

  for (const gota of despertar.gotas) {
    if (!gota.saiu) {
      if (despertar.estaAcontecendo && despertar.tempo >= gota.atraso) {
        gota.saiu = true;
        gota.malha.visible = true;
      }
      continue;
    }
    if (!gota.malha.visible) continue;
    gota.velocidade.y -= GRAVIDADE * segundosDesdeUltimoQuadro;
    gota.malha.position.addScaledVector(gota.velocidade, segundosDesdeUltimoQuadro);
    gota.malha.rotation.x += 8 * segundosDesdeUltimoQuadro;
    if (gota.malha.position.y <= 0.02) gota.malha.visible = false;
  }
}
