// O visual do Crocodilo-marinho no jogo. A luta e a conta da pose (posarCrocodilo) ficam em ../crocodilo.js: ela gira
// juntas vazias, e vestirCrocodilo curva o corpo Ilustrado (chefes.js) seguindo esses giros.
import * as THREE from 'three';
import { criarCrocodilo, pisca } from './chefes.js';
import { criarJuntaVazia, juntarPecasQueMexem, tirarDaPlacaDeVideo } from './kit.js';
import { V, limitar } from './estilo.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 1.08;
const PARA_A_FRENTE = 0.2; // metros
const QUEDA_DO_RABO = -0.12; // radianos: do quadril até a ponta encostar no chão
const BOCA_PARADA = 0.08; // radianos
// ========================================
const PONTO_DO_QUADRIL = 3; // da espinha: daqui para trás é rabo
const PONTO_DA_CABECA = 5; // e daqui para a frente, cabeça
const PEDACO_DO_RABO = 1.06; // metros
const giroDoRabo = new THREE.Quaternion();
const pedaco = V(0, 0, 0);

export function criarCrocodiloNoJogo(opcoes = {}) {
  const { grupo, partes: ilustrada } = criarCrocodilo(4, { usarCurvatura: Boolean(opcoes.usarCurvatura) });
  ilustrada.dentro.position.set(0, 0, 0);
  ilustrada.dentro.rotation.set(0, 0, 0);
  juntarPecasQueMexem(grupo);
  const modelo = new THREE.Group();
  const corpo = criarJuntaVazia(modelo);
  grupo.scale.setScalar(TAMANHO);
  grupo.position.z = PARA_A_FRENTE;
  corpo.add(grupo);
  const partes = {
    corpo, ilustrada, cabeca: criarJuntaVazia(grupo, 0, 0, ilustrada.BASE[PONTO_DA_CABECA].z), mandibula: criarJuntaVazia(),
    rabo: [criarJuntaVazia(), criarJuntaVazia(), criarJuntaVazia()], patas: [0, 1, 2, 3].map(() => criarJuntaVazia()),
    espinha: ilustrada.BASE.map((ponto) => ponto.clone()),
  };
  return { modelo, partes, tirarDaPlaca: () => tirarDaPlacaDeVideo(modelo) };
}

export function vestirCrocodilo(partes, pose, tempo = 0) {
  const { cabeca, mandibula, rabo, patas, espinha, ilustrada } = partes;
  const { BASE } = ilustrada;
  // Rabo: 3 pedaços, cada um gira a partir do anterior
  giroDoRabo.identity();
  rabo[0].rotation.x += QUEDA_DO_RABO;
  rabo.forEach((junta, i) => {
    giroDoRabo.multiply(junta.quaternion);
    espinha[PONTO_DO_QUADRIL - 1 - i].copy(espinha[PONTO_DO_QUADRIL - i]).add(pedaco.set(0, 0, -PEDACO_DO_RABO).applyQuaternion(giroDoRabo));
  });
  // Cabeça: dura, em volta da nuca
  for (let i = PONTO_DA_CABECA; i < espinha.length; i++) {
    espinha[i].copy(BASE[i]).sub(BASE[PONTO_DA_CABECA]).applyQuaternion(cabeca.quaternion).add(cabeca.position);
  }
  ilustrada.corpo.curvar(espinha);
  ilustrada.queixo.rotation.x = BOCA_PARADA + limitar(mandibula.rotation.x - 0.05, 0, 0.9) * 1.1;
  for (const { p, lado, i } of ilustrada.pernas) p.rotation.copy(patas[(i < 2 ? 0 : 2) + (lado > 0 ? 1 : 0)].rotation);
  const arregalado = limitar(Math.max(pose.furia, pose.espia, pose.tremor));
  const palpebra = pose.tonta * 0.5 - arregalado * 0.3 + pisca(tempo) * (1 - arregalado);
  for (const olho of ilustrada.olhos) olho.piscar(palpebra);
}
