// O visual do Peixe-leão no jogo. A luta e a conta da pose (posarPeixeLeao) ficam em ../peixeLeao.js: ela gira juntas
// vazias, e vestirPeixeLeao leva cada giro para o modelo Ilustrado (chefes.js). Assim os tempos e os golpes não mudam.
import * as THREE from 'three';
import { criarPeixeLeao, pisca } from './chefes.js';
import { criarJuntaVazia, juntarPecasQueMexem, tirarDaPlacaDeVideo } from './kit.js';
import { V, misturar, limitar } from './estilo.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 1.1; // o tamanho do antigo
const PARA_A_FRENTE = 0.3; // metros: a boca fica onde a antiga ficava
const BOCA_FECHADA = 0.62; // de 0 a 1: a altura da boca sem abrir
const BOCA_ABERTA = 1.3;
const COMPRIMENTO_DO_RABO = 1.1; // metros que o giro do rabo empurra a ponta
// ========================================

export function criarPeixeLeaoNoJogo(opcoes = {}) {
  const { grupo, partes: ilustrada } = criarPeixeLeao(4, { usarCurvatura: Boolean(opcoes.usarCurvatura) });
  juntarPecasQueMexem(grupo);
  const modelo = new THREE.Group();
  const corpo = criarJuntaVazia(modelo);
  grupo.scale.setScalar(TAMANHO);
  grupo.position.z = PARA_A_FRENTE;
  corpo.add(grupo);
  const partes = {
    corpo, ilustrada, mandibula: criarJuntaVazia(), rabo: criarJuntaVazia(),
    espinhos: ilustrada.espinhos.map(() => criarJuntaVazia()), nadadeiras: [criarJuntaVazia(), criarJuntaVazia()],
    espinha: ilustrada.BASE.map(() => V(0, 0, 0)), alturasDaBeira: ilustrada.corpo.larguras.at(-1).slice(2),
  };
  return { modelo, partes, tirarDaPlaca: () => tirarDaPlacaDeVideo(modelo) };
}

export function vestirPeixeLeao(partes, pose, tempo = 0) {
  const { mandibula, rabo, espinhos, nadadeiras, espinha, alturasDaBeira, ilustrada } = partes;
  // A espinha: o rabo antigo girava numa dobradiça; aqui o corpo todo se curva atrás dele
  ilustrada.BASE.forEach((base, i) => {
    const paraTras = (1 - i / (espinha.length - 1)) ** 2;
    espinha[i].copy(base);
    espinha[i].x += paraTras * (0.06 * Math.sin(tempo * 3 + i * 0.8) - rabo.rotation.y * COMPRIMENTO_DO_RABO);
    espinha[i].y += paraTras * rabo.rotation.x * COMPRIMENTO_DO_RABO;
  });
  // A boca fica no último anel do corpo: os dois mudam de altura juntos
  const alturaDaBoca = misturar(BOCA_FECHADA, BOCA_ABERTA, limitar((mandibula.rotation.x - 0.06) / 0.62, 0, 1.2));
  const beira = ilustrada.corpo.larguras.at(-1);
  beira[2] = alturasDaBeira[0] * alturaDaBoca;
  beira[3] = alturasDaBeira[1] * alturaDaBoca;
  ilustrada.corpo.curvar(espinha);
  ilustrada.rabo.rotation.y = 0.2 * Math.sin(tempo * 3 - 0.6) + rabo.rotation.y * 0.5;
  ilustrada.espinhos.forEach(({ g }, i) => g.rotation.copy(espinhos[i].rotation));
  // Os leques dos lados abrem com os espinhos e se dobram para trás no corpo achatado
  const aberto = limitar(Math.max(pose.leque, pose.furia, pose.provocacao * 0.8));
  const dobrado = Math.max(pose.achatado, pose.tonta * 0.4);
  for (const { g, i, lado } of ilustrada.leques) {
    const nadadeira = nadadeiras[lado < 0 ? 0 : 1].rotation;
    const abertura = misturar(1.0 + i * 0.19, 0.42 + i * 0.32, aberto) + dobrado * 0.35 * (1 - i / 9) + 0.05 * Math.sin(tempo * 2.4 + i * 0.5) - lado * nadadeira.z * 0.4;
    g.rotation.set(-0.35, lado * (0.2 - 0.5 * aberto) + nadadeira.y, -lado * abertura, 'YXZ');
  }
  ilustrada.boca.scale.y = alturaDaBoca;
  ilustrada.moverDentes(alturaDaBoca);
  const arregalado = limitar(Math.max(pose.furia, pose.tremor));
  const palpebra = pose.tonta * 0.5 - arregalado * 0.3 + pisca(tempo) * (1 - arregalado);
  for (const olho of ilustrada.olhos) olho.piscar(palpebra);
}
