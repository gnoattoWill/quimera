// Tanque de vidro com líquido verde e bolhas, onde o personagem nasce.
// Usado na tela dos tanques e na criação de personagem.
import * as THREE from 'three';
import { montarPersonagem } from './personagem.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';

const RAIO_DO_TANQUE = 0.6;
const ALTURA_DO_TANQUE = 2.4;
const ALTURA_DA_BASE = 0.28;
const BOLHAS_POR_TANQUE = 7;
const VELOCIDADE_DAS_BOLHAS = 0.5; // metros por segundo
const ESCALA_DA_PESSOA = 0.8; // a pessoa cabe inteira no tanque
const ALTURA_DOS_PES_DA_PESSOA = 0.42;

// Geometrias e materiais criados uma vez e usados por todos os tanques
let pecasCompartilhadas = null;

function obterPecasDoTanque() {
  if (pecasCompartilhadas) return pecasCompartilhadas;
  pecasCompartilhadas = {
    geometriaDoVidro: new THREE.CylinderGeometry(RAIO_DO_TANQUE, RAIO_DO_TANQUE, ALTURA_DO_TANQUE, 12, 1, true),
    materialDoVidro: new THREE.MeshLambertMaterial({
      color: 0xaaffdd, emissive: 0x113322, transparent: true, opacity: 0.25,
      side: THREE.DoubleSide, depthWrite: false,
    }),
    geometriaDoLiquido: new THREE.CylinderGeometry(RAIO_DO_TANQUE * 0.94, RAIO_DO_TANQUE * 0.94, ALTURA_DO_TANQUE * 0.92, 12),
    materialDoLiquido: new THREE.MeshLambertMaterial({
      color: 0x3dff8a, emissive: 0x063d1b, transparent: true, opacity: 0.22, depthWrite: false,
    }),
    geometriaDaPonta: new THREE.CylinderGeometry(RAIO_DO_TANQUE * 1.15, RAIO_DO_TANQUE * 1.2, ALTURA_DA_BASE, 12),
    materialDaPonta: new THREE.MeshLambertMaterial({ color: 0x7a5a3a, flatShading: true }),
    geometriaDaBolha: new THREE.IcosahedronGeometry(0.045, 0),
    materialDaBolha: new THREE.MeshBasicMaterial({ color: 0xc8ffe0, transparent: true, opacity: 0.7 }),
    // Silhueta apagada, para tanque sem personagem
    materialDaSilhueta: new THREE.MeshBasicMaterial({ color: 0x061a10, transparent: true, opacity: 0.75 }),
  };
  return pecasCompartilhadas;
}

export function criarTanqueDeVidro() {
  const pecas = obterPecasDoTanque();
  const grupo = new THREE.Group();

  const base = new THREE.Mesh(pecas.geometriaDaPonta, pecas.materialDaPonta);
  base.position.y = ALTURA_DA_BASE / 2;
  const tampa = new THREE.Mesh(pecas.geometriaDaPonta, pecas.materialDaPonta);
  tampa.position.y = ALTURA_DA_BASE + ALTURA_DO_TANQUE + ALTURA_DA_BASE / 2;

  // Pessoa dentro do tanque (preenchida por mostrarPessoaNoTanque)
  const pessoa = new THREE.Group();
  pessoa.scale.setScalar(ESCALA_DA_PESSOA);
  pessoa.position.y = ALTURA_DOS_PES_DA_PESSOA;

  const liquido = new THREE.Mesh(pecas.geometriaDoLiquido, pecas.materialDoLiquido);
  liquido.position.y = ALTURA_DA_BASE + ALTURA_DO_TANQUE / 2;
  liquido.renderOrder = 1; // desenha depois da pessoa, para ela aparecer através do líquido
  const vidro = new THREE.Mesh(pecas.geometriaDoVidro, pecas.materialDoVidro);
  vidro.position.y = liquido.position.y;
  vidro.renderOrder = 2;

  grupo.add(base, tampa, pessoa, liquido, vidro);

  // Bolhas sobem e voltam para baixo; cada uma começa numa altura diferente
  const bolhas = [];
  for (let i = 0; i < BOLHAS_POR_TANQUE; i++) {
    const bolha = new THREE.Mesh(pecas.geometriaDaBolha, pecas.materialDaBolha);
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

  return { grupo, pessoa, bolhas, juntas: null, estadoDaAnimacao: criarEstadoDaAnimacao() };
}

// aparencia: mostra o personagem com essa aparência. null: mostra a silhueta apagada.
export function mostrarPessoaNoTanque(tanque, aparencia) {
  if (aparencia) {
    tanque.juntas = montarPersonagem(tanque.pessoa, aparencia);
  } else {
    tanque.juntas = montarPersonagem(tanque.pessoa, null, { materialUnico: obterPecasDoTanque().materialDaSilhueta });
  }
}

// Bolhas subindo e a pessoa flutuando devagar. "fase" deixa cada tanque num ritmo diferente.
export function animarTanque(tanque, segundosDesdeUltimoQuadro, tempoDaAnimacao, fase) {
  const alturaDoTopo = ALTURA_DA_BASE + ALTURA_DO_TANQUE * 0.92;
  for (const bolha of tanque.bolhas) {
    bolha.position.y += VELOCIDADE_DAS_BOLHAS * segundosDesdeUltimoQuadro;
    if (bolha.position.y > alturaDoTopo) bolha.position.y = 0.4;
  }
  tanque.pessoa.position.y = ALTURA_DOS_PES_DA_PESSOA + Math.sin(tempoDaAnimacao * 1.3 + fase * 2) * 0.05;
  tanque.pessoa.rotation.y = Math.sin(tempoDaAnimacao * 0.5 + fase) * 0.3;
  // Parado no líquido: só respira e olha em volta
  animarPersonagem(tanque.juntas, tanque.estadoDaAnimacao, segundosDesdeUltimoQuadro, 0);
}
