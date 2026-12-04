// O laboratório do Pai, criado uma vez só e compartilhado por três telas:
// escolha do save (telaDosTanques), criação de personagem (telaDeCriacao) e jogo (telaDoHub).
// Como todas usam a mesma cena e a mesma câmera, trocar de tela é só a câmera se movendo
// dentro do mesmo lugar: a escolha do save e o HUB são uma coisa contínua.
import {
  criarHub, tanquesDoHub, obstaculosDoHub, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB,
} from './hub.js';
import { criarPai } from './pai.js';
import { criarCamera, ajustarNeblinaACamera } from './camera.js';
import { criarJogador } from './jogador.js';
import { criarDespertar } from './despertar.js';
import { mostrarPessoaNoTanque, posicionarAberturaDoTanque, animarTanque } from './tanqueDeVidro.js';
import { obterSaveDoTanque, obterMaosEquipadas } from './save.js';

const RAIO_DE_COLISAO_DO_TANQUE_FECHADO = 0.8;
// O Pai fica do lado esquerdo do laboratório, perto dos tanques, virado para o centro da sala
// (fora do caminho entre a câmera e os tanques)
const POSICAO_DO_PAI = { x: -4.6, z: -5.0 };
const ANGULO_PADRAO_DO_PAI = Math.atan2(-POSICAO_DO_PAI.x, -POSICAO_DO_PAI.z);
const RAIO_DE_COLISAO_DO_PAI = 0.6;

export function criarMundoDoHub() {
  const cena = criarHub();
  const camera = criarCamera();
  const jogador = criarJogador();
  jogador.modelo.visible = false; // só aparece quando o personagem desperta
  cena.add(jogador.modelo);
  const despertar = criarDespertar(cena);

  const pai = criarPai({ usarCurvatura: true });
  pai.modelo.position.set(POSICAO_DO_PAI.x, 0, POSICAO_DO_PAI.z);
  pai.modelo.rotation.y = ANGULO_PADRAO_DO_PAI;
  pai.virarPara(ANGULO_PADRAO_DO_PAI);
  cena.add(pai.modelo);
  obstaculosDoHub.push({ x: POSICAO_DO_PAI.x, z: POSICAO_DO_PAI.z, raio: RAIO_DE_COLISAO_DO_PAI });

  return {
    cena,
    camera,
    jogador,
    despertar,
    tanquesDoHub,
    pai,
    anguloPadraoDoPai: ANGULO_PADRAO_DO_PAI,
    paiEstaFalando: false, // a tela do HUB liga isto enquanto o Pai fala no balão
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
    mostrarPessoaNoTanque(tanque, save ? save.aparencia : null, 'olhosFechados', obterMaosEquipadas(save));
  }
}

// O que acontece no laboratório a cada quadro, em qualquer uma das três telas
export function atualizarMundoDoHub(mundo, segundosDesdeUltimoQuadro) {
  mundo.tempoDaAnimacao += segundosDesdeUltimoQuadro;
  for (let i = 0; i < mundo.tanquesDoHub.length; i++) {
    animarTanque(mundo.tanquesDoHub[i].tanque, segundosDesdeUltimoQuadro, mundo.tempoDaAnimacao, i);
  }
  mundo.pai.atualizar(segundosDesdeUltimoQuadro, mundo.paiEstaFalando);
  ajustarNeblinaACamera(mundo.cena.fog, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB);
}
