// O visual do Tamboril no jogo. A luta e a conta da pose (posarTamboril) ficam em ../tamboril.js: ela gira juntas
// vazias, e vestirTamboril leva os giros para o modelo Ilustrado (chefes.js).
import * as THREE from 'three';
import { criarTamboril, criarLampadaDoTamboril, pisca } from './chefes.js';
import { criarJuntaVazia, juntarPecasQueMexem, tirarDaPlacaDeVideo } from './kit.js';
import { V, misturar, limitar } from './estilo.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 1.07;
const PARA_A_FRENTE = 0.25; // metros
const BOCA_FECHADA = 0.3; // altura da boca, de 0 a 1 (nunca fecha de todo: os dentes não deixam)
const BOCA_ABERTA = 1.12;
const COMPRIMENTO_DO_RABO = 1; // metros que o giro do rabo empurra a ponta
// ========================================

export function criarTamborilNoJogo(opcoes = {}) {
  const { grupo, partes: ilustrada } = criarTamboril(4, { usarCurvatura: Boolean(opcoes.usarCurvatura) });
  const { acesa, apagada, grupo: lampada } = ilustrada.lampada;
  ilustrada.dentro.position.set(0, 0, 0);
  ilustrada.dentro.rotation.set(0, 0, 0);
  juntarPecasQueMexem(grupo, [acesa, apagada]);
  const modelo = new THREE.Group();
  const corpo = criarJuntaVazia(modelo);
  grupo.scale.setScalar(TAMANHO);
  grupo.position.z = PARA_A_FRENTE;
  corpo.add(grupo);
  const partes = {
    corpo, ilustrada, lampada, acesa, apagada, mandibula: criarJuntaVazia(), rabo: criarJuntaVazia(), palpebras: [],
    haste: ilustrada.talo.map(() => criarJuntaVazia()), nadadeiras: [criarJuntaVazia(), criarJuntaVazia()],
    espinha: ilustrada.BASE.map(() => V(0, 0, 0)),
    // A altura da beira da boca é a do último anel do corpo: os dois mudam juntos
    alturasDaBeira: ilustrada.corpo.larguras.at(-1).slice(2),
  };
  return { modelo, partes, tirarDaPlaca: () => tirarDaPlacaDeVideo(modelo) };
}
// As luzes do Apagão que não são ele: a mesma lâmpada, com as mesmas pinturas
export function criarLuzFalsa({ ilustrada }) {
  const lampada = criarLampadaDoTamboril(ilustrada.oficina);
  lampada.grupo.scale.setScalar(TAMANHO);
  return lampada;
}

export function vestirTamboril(partes, pose, tempo = 0) {
  const { mandibula, rabo, haste, nadadeiras, espinha, alturasDaBeira, ilustrada } = partes;
  ilustrada.BASE.forEach((base, i) => {
    const paraTras = (1 - i / (espinha.length - 1)) ** 2;
    espinha[i].copy(base);
    espinha[i].x += paraTras * (0.08 * Math.sin(tempo * 2.6 + i * 0.7) - rabo.rotation.y * COMPRIMENTO_DO_RABO);
    espinha[i].y += paraTras * rabo.rotation.x * COMPRIMENTO_DO_RABO;
  });
  const alturaDaBoca = misturar(BOCA_FECHADA, BOCA_ABERTA, limitar((mandibula.rotation.x - 0.14) / 0.55, 0, 1.1));
  const beira = ilustrada.corpo.larguras.at(-1);
  beira[2] = alturasDaBeira[0] * alturaDaBoca;
  beira[3] = alturasDaBeira[1] * alturaDaBoca;
  ilustrada.corpo.curvar(espinha);
  ilustrada.boca.scale.y = alturaDaBoca;
  ilustrada.moverDentes(alturaDaBoca);
  ilustrada.rabo.rotation.y = 0.25 * Math.sin(tempo * 2.6 - 0.6) + rabo.rotation.y * 0.5;
  ilustrada.talo.forEach((pedaco, i) => pedaco.rotation.copy(haste[i].rotation));
  ilustrada.lampada.halo.scale.setScalar(1 + 0.12 * Math.sin(tempo * 4));
  for (const { m, lado } of ilustrada.maos) m.rotation.copy(nadadeiras[lado < 0 ? 0 : 1].rotation);
  const arregalado = limitar(Math.max(pose.furia, pose.tremor));
  const palpebra = Math.max(pose.olhosFechados * 1.2, pose.tonta * 0.55 - arregalado * 0.3 + pisca(tempo) * (1 - arregalado));
  for (const olho of ilustrada.olhos) olho.piscar(palpebra);
}
