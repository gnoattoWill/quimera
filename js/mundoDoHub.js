// O laboratório do Pai, criado uma vez só e compartilhado por três telas:
// escolha do save (telaDosTanques), criação de personagem (telaDeCriacao) e jogo (telaDoHub).
// Como todas usam a mesma cena e a mesma câmera, trocar de tela é só a câmera se movendo
// dentro do mesmo lugar: a escolha do save e o HUB são uma coisa contínua.
import {
  criarHub, tanquesDoHub, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB,
} from './hub.js';
import { criarCamera, ajustarNeblinaACamera } from './camera.js';
import { criarJogador } from './jogador.js';
import { criarDespertar } from './despertar.js';
import { mostrarPessoaNoTanque, posicionarAberturaDoTanque, animarTanque } from './tanqueDeVidro.js';
import { obterSaveDoTanque } from './save.js';

const RAIO_DE_COLISAO_DO_TANQUE_FECHADO = 0.8;

export function criarMundoDoHub() {
  const cena = criarHub();
  const camera = criarCamera();
  const jogador = criarJogador();
  jogador.modelo.visible = false; // só aparece quando o personagem desperta
  cena.add(jogador.modelo);
  const despertar = criarDespertar(cena);

  return {
    cena,
    camera,
    jogador,
    despertar,
    tanquesDoHub,
    tempoDaAnimacao: 0,
  };
}

// Fecha os 3 tanques e mostra em cada um o personagem do save, ou a silhueta se estiver vazio
export function mostrarSavesNosTanques(mundo) {
  for (let i = 0; i < mundo.tanquesDoHub.length; i++) {
    const { tanque, obstaculo } = mundo.tanquesDoHub[i];
    posicionarAberturaDoTanque(tanque, 0, 1, 0);
    obstaculo.raio = RAIO_DE_COLISAO_DO_TANQUE_FECHADO;
    const save = obterSaveDoTanque(i);
    mostrarPessoaNoTanque(tanque, save ? save.aparencia : null);
  }
}

// O que acontece no laboratório a cada quadro, em qualquer uma das três telas
export function atualizarMundoDoHub(mundo, segundosDesdeUltimoQuadro) {
  mundo.tempoDaAnimacao += segundosDesdeUltimoQuadro;
  for (let i = 0; i < mundo.tanquesDoHub.length; i++) {
    animarTanque(mundo.tanquesDoHub[i].tanque, segundosDesdeUltimoQuadro, mundo.tempoDaAnimacao, i);
  }
  ajustarNeblinaACamera(mundo.cena.fog, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB);
}
