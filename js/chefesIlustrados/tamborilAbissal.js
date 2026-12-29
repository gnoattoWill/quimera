// A cara nova do Tamboril (versão 1.2.7). A luta fica em ../tamboril.js; aqui a pose dela vira os valores do modelo abissal.
// A luz da testa agora é uma banana: o clarão em volta dela é que acende e apaga (partes.acesa).
import * as THREE from 'three';
import { criarModeloPintado } from '../bichoPintado.js';
import { registrarPedaco } from '../bichosAbissais/todos.js';
import { aplicarCurvaturaDoMundo } from '../curvatura.js';
import { LADOS, criarChefeAbissal, maior, tremer } from './chefeAbissal.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 0.95;
const BANANA_DESCE = 0.5; // radianos que a vara se inclina quando ele arma a isca
const CLARAO = { cor: 0xffd860, meio: [-0.03, -0.35, 0], camadas: [[0.44, 0.2], [0.62, 0.12]] }; // [raio em metros, força]
const PISCADAS_POR_SEGUNDO = 7;
// ========================================

const formaDoClarao = new THREE.IcosahedronGeometry(1, 2);
const materiaisDoClarao = {};
function criarClarao(usarCurvatura) {
  const clarao = new THREE.Group();
  clarao.position.set(...CLARAO.meio);
  const materiais = materiaisDoClarao[usarCurvatura] ??= CLARAO.camadas.map(([, forca]) => {
    const material = new THREE.MeshBasicMaterial({ color: CLARAO.cor, transparent: true, opacity: forca, depthWrite: false, blending: THREE.AdditiveBlending });
    return usarCurvatura ? aplicarCurvaturaDoMundo(material) : material;
  });
  CLARAO.camadas.forEach(([raio], i) => {
    const camada = new THREE.Mesh(formaDoClarao, materiais[i]);
    camada.scale.set(raio, raio * 1.25, raio);
    clarao.add(camada);
  });
  return clarao;
}

export function criarTamborilAbissal(opcoes = {}) {
  const chefe = criarChefeAbissal('tamboril', TAMANHO, opcoes);
  const { partes } = chefe;
  partes.lampada = partes.isca;
  partes.acesa = criarClarao(Boolean(opcoes.usarCurvatura));
  partes.isca.add(partes.acesa);
  return chefe;
}
export const estaPiscandoAcesa = (tempo) => Math.sin(tempo * PISCADAS_POR_SEGUNDO * Math.PI * 2) >= 0;

export function posarTamboril(partes, pose, tempo = 0) {
  const { corpo, vara, isca, nadadeiras, cauda, pernas, acesa, olhosVivos } = partes;
  partes.posarBicho({
    tempoVivo: tempo, furia: pose.transformacao, tempoAtordoado: pose.tonta,
    aviso: maior(pose.recuo, pose.empinado, pose.provocacao * 0.4),
    soprando: maior(pose.boca, pose.furia, pose.riso * (0.4 + 0.25 * Math.sin(tempo * 26)), pose.tonta * 0.6),
    perto: maior((pose.achatado - 0.5) * 2) * pose.boca * 0.5, // inteiro, a boca descola do corpo
  });
  const remada = Math.sin(pose.passo) * pose.corrida;
  const tremida = tremer(tempo, pose);
  corpo.position.y += 0.2 * maior((pose.achatado - 0.5) * 2) * (1 - pose.isca) + Math.abs(remada) * 0.08 + 0.12 * pose.empinado + Math.sin(tempo * 26) * 0.04 * pose.riso;
  corpo.position.z = -0.4 * pose.recuo;
  corpo.rotation.x += -0.2 * pose.empinado - 0.25 * pose.furia + tremida;
  corpo.rotation.y = remada * 0.1 + Math.sin(tempo * 11) * 0.3 * pose.tonta;
  corpo.rotation.z += remada * 0.07 + tremida;
  vara.rotation.x += BANANA_DESCE * pose.isca - 0.2 * pose.furia;
  isca.rotation.x = -BANANA_DESCE * pose.isca; // a banana continua pendurada para baixo
  cauda.rotation.y -= remada * 0.5;
  nadadeiras.forEach((nadadeira, i) => {
    const passada = Math.sin(pose.passo + i * Math.PI) * pose.corrida;
    nadadeira.rotation.x = -passada * 0.5;
    nadadeira.rotation.z += LADOS[i] * (0.3 * pose.furia + 0.2 * pose.provocacao);
  });
  pernas.forEach((perna, i) => { perna.rotation.x = Math.sin(tempo * 2.5 + i * 2.1) * 0.1 + Math.sin(pose.passo + i * 2.1) * 0.3 * pose.corrida; });
  for (const olho of olhosVivos) olho.scale.y *= 1 - 0.75 * maior(pose.olhosFechados);
  acesa.visible = pose.apagada < 0.5 && !(pose.pisca > 0.5 && !estaPiscandoAcesa(tempo));
}

// As bananas falsas que ele joga (golpesDoTamboril.js): a mesma banana, com o mesmo clarão e o mesmo olho da 2ª fase
registrarPedaco('banana-do-tamboril', 'tamboril', { ficam: (nome) => nome === 'isca' || nome.startsWith('olho0.1'), papel: 256 });
export function criarBananaFalsa(opcoes = {}) {
  const { modelo, partes } = criarModeloPintado('banana-do-tamboril', opcoes);
  const bicho = modelo.children[0];
  partes.isca.getWorldPosition(bicho.position).negate(); // o ponto onde ela fica pendurada vai para o meio do grupo
  const grupo = new THREE.Group();
  modelo.scale.setScalar(TAMANHO);
  const acesa = criarClarao(Boolean(opcoes.usarCurvatura));
  acesa.scale.setScalar(TAMANHO);
  acesa.position.multiplyScalar(TAMANHO);
  grupo.add(modelo, acesa);
  return { grupo, acesa, abrirOlho: (quanto) => partes.trocarOlhosPlanos(false, quanto) };
}
