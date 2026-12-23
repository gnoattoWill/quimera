// O visual da Tamarutaca no jogo. A luta e a conta da pose (posarTamarutaca) ficam em ../tamarutaca.js: ela gira um
// esqueleto de juntas vazias, com as medidas do corpo de antes, e vestirTamarutaca põe cada luva Ilustrada exatamente onde
// a luva desse esqueleto está: o soco bate no mesmo lugar e na mesma hora. O cotovelo se ajeita sozinho.
import * as THREE from 'three';
import { criarTamarutaca } from './tamarutaca.js';
import { criarJuntaVazia, juntarPecasQueMexem, tirarDaPlacaDeVideo } from './kit.js';
import { V, suave, limitar } from './estilo.js';
import { pisca } from './chefes.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 1.1;
const QUADRIL = V(0, 0.5, -0.3); // onde o corpo dobra quando ela se inclina
// ========================================
const ESCALA_DO_ESQUELETO = 1.15 / TAMANHO; // o corpo de antes tinha 1,15
const ALTURA_DO_QUADRIL_ANTIGO = 0.4;
const PARADO = new THREE.Quaternion();
const giroDaqui = new THREE.Quaternion(), giroDaCabeca = new THREE.Quaternion();
const ponto = V(0, 0, 0), normal = V(0, 0, 0), mao = V(0, 0, 0), direcao = V(0, 0, 0);

export function criarTamarutacaNoJogo(opcoes = {}) {
  const { grupo, partes: ilustrada } = criarTamarutaca(4, { usarCurvatura: Boolean(opcoes.usarCurvatura) });
  const { corpo, cabeca, tronco: pele } = ilustrada;
  pele.frustumCulled = false; // ela se dobra: fica fora das peças juntadas
  corpo.position.set(0, 0, 0);
  corpo.rotation.set(0, 0, 0);
  corpo.scale.set(1, 1, 1);
  const inclinacao = criarJuntaVazia(corpo, ...QUADRIL.toArray()); // a parte de cima do corpo
  cabeca.position.sub(QUADRIL);
  inclinacao.add(cabeca);
  ilustrada.doTronco.position.sub(QUADRIL); // cracas, arpão e cordas acompanham a parte de cima
  inclinacao.add(ilustrada.doTronco);
  juntarPecasQueMexem(grupo);
  const modelo = new THREE.Group();
  grupo.scale.setScalar(TAMANHO);
  modelo.add(grupo);

  // O esqueleto não entra na cena: só guarda os giros da pose do jogo
  const esqueleto = criarJuntaVazia();
  esqueleto.scale.setScalar(ESCALA_DO_ESQUELETO);
  const quadril = criarJuntaVazia(esqueleto, 0, ALTURA_DO_QUADRIL_ANTIGO, 0);
  const tronco = criarJuntaVazia(quadril, 0, 0.42, 0.02);
  const ombros = [-1, 1].map((lado) => criarJuntaVazia(tronco, lado * 0.52, 0.56, 0.14));
  const cotovelos = ombros.map((ombro) => criarJuntaVazia(ombro, 0, -0.42, 0));
  const patas = ilustrada.patas.map((_, i) => { const pata = criarJuntaVazia(); pata.userData.lado = i < 3 ? 1 : -1; return pata; });
  const { position, normal: normais, uv } = pele.geometry.attributes;
  const partes = {
    ilustrada, inclinacao, esqueleto, corpo: quadril, tronco, cabeca, ombros, cotovelos, encaixesDasLuvas: cotovelos.map((cotovelo) => criarJuntaVazia(cotovelo, 0, -0.5, 0)),
    patas, cauda: criarJuntaVazia(), patinhasDaBoca: [], ombrosParados: ilustrada.bracos.map((braco) => braco.ombro.clone().sub(QUADRIL)),
    // A pele parada, e o quanto cada ponto acompanha a inclinação e a cabeça (0 a 1)
    pele: {
      pontos: position.array.slice(), normais: normais.array.slice(),
      seguemOTronco: Array.from({ length: position.count }, (_, i) => suave(0.45, 1.15, position.getY(i))),
      seguemACabeca: Array.from({ length: position.count }, (_, i) => suave(0.76, 0.9, uv.getX(i))),
    },
  };
  return { modelo, partes, tirarDaPlaca: () => tirarDaPlacaDeVideo(modelo) };
}

export function vestirTamarutaca(partes, pose, tempo = 0) {
  const { ilustrada, inclinacao, esqueleto, corpo: quadril, tronco, encaixesDasLuvas, ombrosParados, patas, cauda } = partes;
  const { corpo, bracos, olhos, antenas } = ilustrada;
  corpo.position.y = quadril.position.y - ALTURA_DO_QUADRIL_ANTIGO;
  corpo.rotation.z = quadril.rotation.z;
  inclinacao.rotation.copy(tronco.rotation);
  dobrarPele(partes);

  esqueleto.updateMatrixWorld(true);
  for (const braco of bracos) {
    const luva = encaixesDasLuvas[braco.lado < 0 ? 0 : 1];
    mao.setFromMatrixPosition(luva.matrixWorld).sub(corpo.position);
    direcao.setFromMatrixColumn(luva.matrixWorld, 1).negate(); // a luva aponta para baixo na junta
    braco.ombro.copy(ombrosParados[bracos.indexOf(braco)]).applyQuaternion(inclinacao.quaternion).add(QUADRIL);
    ilustrada.dobrarBraco(braco, mao, direcao);
  }
  ilustrada.patas.forEach((pata, i) => pata.rotation.copy(patas[i].rotation));
  ilustrada.cauda.rotation.set(0.1 + 0.08 * Math.sin(tempo * 2.6) + cauda.rotation.x, cauda.rotation.y, 0);
  antenas.forEach((antena, i) => antena.rotation.set(0.12 * Math.sin(tempo * 2.3 + i), 0, 0.1 * Math.sin(tempo * 1.9 + i * 2)));
  const arregalada = limitar(Math.max(pose.furia, pose.tremor));
  const palpebra = 0.1 + pose.tonta * 0.5 - arregalada * 0.25 + pisca(tempo) * (1 - arregalada);
  for (const { talo, palpebra: tampa, lado } of olhos) {
    talo.rotation.set(0.06 * Math.sin(tempo * 2.1 + lado), 0, 0.08 * Math.sin(tempo * 1.6 + lado * 2) + pose.tonta * 0.35 * Math.sin(tempo * 4 + lado * 1.5));
    tampa.rotation.x = palpebra;
  }
}

// A pele é uma peça só: os pontos de cima acompanham o tronco, e os do focinho, também a cabeça
function dobrarPele({ ilustrada, inclinacao, cabeca, pele }) {
  const { position, normal: normais } = ilustrada.tronco.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    ponto.fromArray(pele.pontos, i * 3).sub(QUADRIL);
    normal.fromArray(pele.normais, i * 3);
    const comACabeca = pele.seguemACabeca[i];
    if (comACabeca > 0) {
      giroDaCabeca.copy(PARADO).slerp(cabeca.quaternion, comACabeca);
      ponto.sub(cabeca.position).applyQuaternion(giroDaCabeca).add(cabeca.position);
      normal.applyQuaternion(giroDaCabeca);
    }
    giroDaqui.copy(PARADO).slerp(inclinacao.quaternion, pele.seguemOTronco[i]);
    ponto.applyQuaternion(giroDaqui).add(QUADRIL);
    normal.applyQuaternion(giroDaqui);
    position.setXYZ(i, ponto.x, ponto.y, ponto.z);
    normais.setXYZ(i, normal.x, normal.y, normal.z);
  }
  position.needsUpdate = normais.needsUpdate = true;
}
