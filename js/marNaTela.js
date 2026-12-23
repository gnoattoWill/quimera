// O mar que a câmera está mostrando (versão 1.0.63, pedido do dono: "ele não está mais mostrando o
// splash quando entra e sai da água"). Quem pula do mar, ou cai nele, usa o pedaço de mar visível mais
// perto de onde ia pular: assim o espirro d'água nunca acontece atrás da câmera.
import * as THREE from 'three';
import { medirQuedaDaCurvatura } from './curvatura.js';
import { porCameraNoEnquadramentoDoJogo } from './camera.js';

const PONTOS_NA_VOLTA = 60; // quantos lugares da costa são olhados
const BORDA_DO_LADO = 0.75; // da tela: -1 a 1. Mais para fora, o espirro sai cortado
const BORDA_DE_BAIXO = -0.6; // a barra de vida fica mais embaixo
const BORDA_DE_CIMA = 0.9;
const DISTANCIA_QUE_APARECE = 13.5; // metros do jogador: mais longe, a curva do mundo esconde a água
const FOLGA_ENTRE_OS_PULOS = 1.4; // metros entre um bicho e outro
const noOlharDaCamera = new THREE.Vector3(); // reaproveitados
const candidato = { x: 0, y: 0, z: 0 };
const cameraDepois = new THREE.PerspectiveCamera();

function estaNaTela(ponto, camera, posicaoDoJogador, distanciaMaxima = DISTANCIA_QUE_APARECE) {
  if (Math.hypot(ponto.x - posicaoDoJogador.x, ponto.z - posicaoDoJogador.z) > distanciaMaxima) return false;
  noOlharDaCamera.set(ponto.x, ponto.y - medirQuedaDaCurvatura(ponto.x, ponto.z), ponto.z).applyMatrix4(camera.matrixWorldInverse);
  if (noOlharDaCamera.z > -1) return false; // atrás da câmera
  noOlharDaCamera.applyMatrix4(camera.projectionMatrix);
  return Math.abs(noOlharDaCamera.x) < BORDA_DO_LADO && noOlharDaCamera.y > BORDA_DE_BAIXO && noOlharDaCamera.y < BORDA_DE_CIMA;
}

// Muda "ponto" para o mais perto dele que aparece nesta câmera. Devolve false se não há nenhum
function acharOMaisPerto(ponto, mapa, camera, posicaoDoJogador, distanciaDaPraia, distanciaMaxima, estaLivre) {
  const centro = mapa.lerCentroDaIlha();
  const { x: deX, z: deZ } = ponto;
  let menorDistancia = Infinity;
  let achouLivre = false;
  for (let i = 0; i < PONTOS_NA_VOLTA; i++) {
    const angulo = (i / PONTOS_NA_VOLTA) * Math.PI * 2;
    mapa.acharPontoNoMar(centro.x + Math.sin(angulo), centro.z + Math.cos(angulo), distanciaDaPraia, candidato);
    if (!estaNaTela(candidato, camera, posicaoDoJogador, distanciaMaxima)) continue;
    const ehLivre = estaLivre(candidato);
    const distancia = Math.hypot(candidato.x - deX, candidato.z - deZ);
    if ((achouLivre && !ehLivre) || (ehLivre === achouLivre && distancia >= menorDistancia)) continue;
    achouLivre = ehLivre;
    menorDistancia = distancia;
    ponto.x = candidato.x;
    ponto.z = candidato.z;
  }
  return menorDistancia < Infinity;
}

// ponto: o lugar no mar que já tinha sido escolhido (mapa.acharPontoNoMar); se não aparece na tela,
// muda para o mais perto que aparece.
// ocupados: lista de pontos já usados nesta leva (os bichos não pulam todos do mesmo lugar)
export function trazerParaOMarNaTela(ponto, mapa, camera, posicaoDoJogador, distanciaDaPraia, ocupados = null) {
  const estaLivre = (lugar) => !ocupados || ocupados.every((outro) => Math.hypot(outro.x - lugar.x, outro.z - lugar.z) > FOLGA_ENTRE_OS_PULOS);
  if (!estaNaTela(ponto, camera, posicaoDoJogador) || !estaLivre(ponto)) {
    const procurar = (qualCamera, distanciaMaxima) => acharOMaisPerto(ponto, mapa, qualCamera, posicaoDoJogador, distanciaDaPraia, distanciaMaxima, estaLivre);
    if (!procurar(camera, DISTANCIA_QUE_APARECE)) {
      // Com a câmera colada no chefe não há mar na tela: vale o que ela mostra ao voltar para o jogador
      cameraDepois.projectionMatrix.copy(camera.projectionMatrix);
      porCameraNoEnquadramentoDoJogo(cameraDepois, posicaoDoJogador);
      // Longe de toda praia: a da frente, onde só a parte de cima do espirro aparece
      if (!procurar(cameraDepois, DISTANCIA_QUE_APARECE)) procurar(cameraDepois, Infinity);
    }
  }
  ocupados?.push({ x: ponto.x, z: ponto.z });
  return ponto;
}
