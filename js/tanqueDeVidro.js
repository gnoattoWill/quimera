// Tanque de vidro com líquido verde e bolhas, onde o personagem nasce.
// Usado na tela dos tanques, na criação de personagem e no HUB (onde ele abre).
import * as THREE from 'three';
import { montarPersonagem } from './personagem.js';
import { equiparMaosNoModelo } from './maos.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

const RAIO_DO_TANQUE = 0.6;
const ALTURA_DO_TANQUE = 2.4;
export const ALTURA_DA_BASE = 0.28;
const ALTURA_DO_LIQUIDO = ALTURA_DO_TANQUE * 0.92;
const BOLHAS_POR_TANQUE = 7;
const VELOCIDADE_DAS_BOLHAS = 0.5; // metros por segundo
const ESCALA_DA_PESSOA = 0.8; // a pessoa cabe inteira no tanque
const ALTURA_DOS_PES_DA_PESSOA = 0.42;
const SOBRA_DA_BASE_NO_CHAO = 0.012; // aberto, a base fica quase no nível do chão, como uma tampa de alçapão

// Geometrias e materiais criados uma vez e usados por todos os tanques.
// Duas versões dos materiais: normal (menus) e curvada (HUB, com o chão "rolling log").
const geometrias = {
  vidro: new THREE.CylinderGeometry(RAIO_DO_TANQUE, RAIO_DO_TANQUE, ALTURA_DO_TANQUE, 12, 1, true),
  liquido: new THREE.CylinderGeometry(RAIO_DO_TANQUE * 0.94, RAIO_DO_TANQUE * 0.94, ALTURA_DO_LIQUIDO, 12),
  ponta: new THREE.CylinderGeometry(RAIO_DO_TANQUE * 1.15, RAIO_DO_TANQUE * 1.2, ALTURA_DA_BASE, 12),
  bolha: new THREE.IcosahedronGeometry(0.045, 0),
};
const materiaisPorTipo = new Map();

function obterMateriaisDoTanque(usarCurvatura) {
  if (materiaisPorTipo.has(usarCurvatura)) return materiaisPorTipo.get(usarCurvatura);
  const prepararMaterial = (material) => (usarCurvatura ? aplicarCurvaturaDoMundo(material) : material);
  const materiais = {
    vidro: prepararMaterial(new THREE.MeshLambertMaterial({
      color: 0xaaffdd, emissive: 0x113322, transparent: true, opacity: 0.25,
      side: THREE.DoubleSide, depthWrite: false,
    })),
    liquido: prepararMaterial(new THREE.MeshLambertMaterial({
      color: 0x3dff8a, emissive: 0x063d1b, transparent: true, opacity: 0.22, depthWrite: false,
    })),
    ponta: prepararMaterial(new THREE.MeshLambertMaterial({ color: 0x7a5a3a, flatShading: true })),
    bolha: prepararMaterial(new THREE.MeshBasicMaterial({ color: 0xc8ffe0, transparent: true, opacity: 0.7 })),
    // Silhueta apagada, para tanque sem personagem
    silhueta: prepararMaterial(new THREE.MeshBasicMaterial({ color: 0x061a10, transparent: true, opacity: 0.75 })),
  };
  materiaisPorTipo.set(usarCurvatura, materiais);
  return materiais;
}

// opcoes.usarCurvatura: true no HUB, para o tanque acompanhar a curva do chão
export function criarTanqueDeVidro(opcoes = {}) {
  const usarCurvatura = Boolean(opcoes.usarCurvatura);
  const materiais = obterMateriaisDoTanque(usarCurvatura);
  const grupo = new THREE.Group();

  const base = new THREE.Mesh(geometrias.ponta, materiais.ponta);
  const tampa = new THREE.Mesh(geometrias.ponta, materiais.ponta);

  // Pessoa dentro do tanque (preenchida por mostrarPessoaNoTanque)
  const pessoa = new THREE.Group();
  pessoa.scale.setScalar(ESCALA_DA_PESSOA);
  pessoa.position.y = ALTURA_DOS_PES_DA_PESSOA;

  const liquido = new THREE.Mesh(geometrias.liquido, materiais.liquido);
  liquido.renderOrder = 1; // desenha depois da pessoa, para ela aparecer através do líquido
  const vidro = new THREE.Mesh(geometrias.vidro, materiais.vidro);
  vidro.renderOrder = 2;

  grupo.add(base, tampa, pessoa, liquido, vidro);

  // Bolhas sobem e voltam para baixo; cada uma começa numa altura diferente
  const bolhas = [];
  for (let i = 0; i < BOLHAS_POR_TANQUE; i++) {
    const bolha = new THREE.Mesh(geometrias.bolha, materiais.bolha);
    const angulo = (i / BOLHAS_POR_TANQUE) * Math.PI * 2;
    bolha.position.set(
      Math.cos(angulo) * RAIO_DO_TANQUE * 0.7,
      0.4 + Math.random() * ALTURA_DO_TANQUE * 0.85,
      Math.sin(angulo) * RAIO_DO_TANQUE * 0.7
    );
    bolha.renderOrder = 3;
    grupo.add(bolha);
    bolhas.push(bolha);
  }

  const tanque = {
    grupo, base, tampa, vidro, liquido, pessoa, bolhas,
    usarCurvatura,
    juntas: null,
    estadoDaAnimacao: criarEstadoDaAnimacao(),
  };
  posicionarAberturaDoTanque(tanque, 0, 1, 0); // começa fechado e cheio
  return tanque;
}

// aparencia: mostra o personagem com essa aparência. null: mostra a silhueta apagada.
// expressao: dentro do tubo, os personagens dormem de olhos fechados (a criação usa 'normal').
// maosEquipadas (opcional): { direita, esquerda } do save, para mostrar as mãos novas no tanque.
export function mostrarPessoaNoTanque(tanque, aparencia, expressao = 'olhosFechados', maosEquipadas = null) {
  const opcoes = { usarCurvatura: tanque.usarCurvatura, expressao };
  if (!aparencia) opcoes.materialUnico = obterMateriaisDoTanque(tanque.usarCurvatura).silhueta;
  tanque.juntas = montarPersonagem(tanque.pessoa, aparencia, opcoes);
  if (aparencia) equiparMaosNoModelo(tanque.juntas, maosEquipadas, opcoes);
}

// Tira a pessoa de dentro (no HUB, o tanque escolhido é ocupado pelo próprio jogador)
export function esvaziarTanque(tanque) {
  tanque.pessoa.clear();
  tanque.juntas = null;
}

// Coloca as peças do tanque de acordo com o andamento da abertura:
// descidaDoVidro: 0 (fechado) a 1 (vidro e tampa sumiram dentro do chão)
// nivelDaAgua: 1 (cheio) a 0 (vazio)
// descidaDaBase: 0 (base inteira) a 1 (base no nível do chão)
export function posicionarAberturaDoTanque(tanque, descidaDoVidro, nivelDaAgua, descidaDaBase) {
  const descidaTotalDoVidro = ALTURA_DO_TANQUE + ALTURA_DA_BASE * 2 + 0.2;
  const quantoABaseDesce = (ALTURA_DA_BASE - SOBRA_DA_BASE_NO_CHAO) * descidaDaBase;
  const topoDaBase = ALTURA_DA_BASE - quantoABaseDesce;

  tanque.base.position.y = ALTURA_DA_BASE / 2 - quantoABaseDesce;
  tanque.vidro.position.y = ALTURA_DA_BASE + ALTURA_DO_TANQUE / 2 - descidaTotalDoVidro * descidaDoVidro;
  tanque.tampa.position.y = ALTURA_DA_BASE * 1.5 + ALTURA_DO_TANQUE - descidaTotalDoVidro * descidaDoVidro;

  // A água baixa a partir de cima: o fundo fica sempre em cima da base
  tanque.liquido.visible = nivelDaAgua > 0.01;
  tanque.liquido.scale.y = Math.max(nivelDaAgua, 0.01);
  tanque.liquido.position.y = topoDaBase + (ALTURA_DO_LIQUIDO * nivelDaAgua) / 2;

  const estaFechado = descidaDoVidro === 0;
  for (const bolha of tanque.bolhas) bolha.visible = estaFechado;
}

// Bolhas subindo e a pessoa flutuando devagar. "fase" deixa cada tanque num ritmo diferente.
export function animarTanque(tanque, segundosDesdeUltimoQuadro, tempoDaAnimacao, fase) {
  const alturaDoTopo = ALTURA_DA_BASE + ALTURA_DO_LIQUIDO;
  for (const bolha of tanque.bolhas) {
    bolha.position.y += VELOCIDADE_DAS_BOLHAS * segundosDesdeUltimoQuadro;
    if (bolha.position.y > alturaDoTopo) bolha.position.y = 0.4;
  }
  if (!tanque.juntas) return;
  tanque.pessoa.position.y = ALTURA_DOS_PES_DA_PESSOA + Math.sin(tempoDaAnimacao * 1.3 + fase * 2) * 0.05;
  tanque.pessoa.rotation.y = Math.sin(tempoDaAnimacao * 0.5 + fase) * 0.3;
  // Parado no líquido: só respira e olha em volta
  animarPersonagem(tanque.juntas, tanque.estadoDaAnimacao, segundosDesdeUltimoQuadro, 0);
}
