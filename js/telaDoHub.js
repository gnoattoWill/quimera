// Tela do HUB: junta o cenário, o jogador e a câmera, e diz o que cada gesto faz aqui.
import {
  criarHub, LIMITE_DO_HUB, obstaculosDoHub, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB,
  tanquesDoHub, ESCALA_DOS_TANQUES_DO_HUB,
} from './hub.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import {
  criarCamera, posicionarCameraNoJogador, seguirJogador, multiplicarZoom, ajustarNeblinaAoZoom,
  definirEnquadramentoDeCena,
} from './camera.js';
import { joystick, definirJoystickHabilitado } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual, obterSaveDoTanque } from './save.js';
import {
  mostrarPessoaNoTanque, esvaziarTanque, posicionarAberturaDoTanque, animarTanque,
} from './tanqueDeVidro.js';
import { criarDespertar, comecarDespertar, atualizarDespertar } from './despertar.js';

const SETAS_DAS_DIRECOES = { esquerda: '←', direita: '→', cima: '↑', baixo: '↓' };

export function criarTelaDoHub() {
  const cena = criarHub();
  const camera = criarCamera();
  const jogador = criarJogador();
  cena.add(jogador.modelo);
  const despertar = criarDespertar(cena);
  let estaDespertando = false;
  let tempoDaAnimacao = 0;

  return {
    cena,
    camera,
    usaJoystick: true,

    // parametros.indiceDoTanque: o tanque do save escolhido, que vai abrir
    entrar(parametros) {
      const indiceDoTanque = parametros.indiceDoTanque;

      // Fecha os 3 tanques. O escolhido fica vazio (o jogador vai dentro dele);
      // os outros mostram o personagem do save deles, ou a silhueta se estiverem vazios.
      for (let i = 0; i < tanquesDoHub.length; i++) {
        const { tanque, obstaculo } = tanquesDoHub[i];
        posicionarAberturaDoTanque(tanque, 0, 1, 0);
        obstaculo.raio = 0.8;
        if (i === indiceDoTanque) {
          esvaziarTanque(tanque);
        } else {
          const save = obterSaveDoTanque(i);
          mostrarPessoaNoTanque(tanque, save ? save.aparencia : null);
        }
      }

      vestirJogador(jogador, obterSaveAtual().aparencia);
      comecarDespertar(despertar, tanquesDoHub[indiceDoTanque], ESCALA_DOS_TANQUES_DO_HUB, jogador);
      definirEnquadramentoDeCena(true);
      posicionarCameraNoJogador(camera, jogador.modelo.position);

      // Durante o despertar o jogador só assiste
      estaDespertando = true;
      definirJoystickHabilitado(false);
    },

    sair() {},

    atualizar(segundosDesdeUltimoQuadro) {
      tempoDaAnimacao += segundosDesdeUltimoQuadro;
      for (let i = 0; i < tanquesDoHub.length; i++) {
        animarTanque(tanquesDoHub[i].tanque, segundosDesdeUltimoQuadro, tempoDaAnimacao, i);
      }

      const aindaDespertando = atualizarDespertar(despertar, segundosDesdeUltimoQuadro);
      if (estaDespertando && !aindaDespertando) {
        estaDespertando = false;
        definirJoystickHabilitado(true); // acabou: agora o jogador controla
        definirEnquadramentoDeCena(false); // câmera volta devagar para a posição de jogo
      }
      if (!estaDespertando) {
        moverJogador(jogador, joystick, segundosDesdeUltimoQuadro, LIMITE_DO_HUB, obstaculosDoHub);
      }
      seguirJogador(camera, jogador.modelo.position, segundosDesdeUltimoQuadro);
      ajustarNeblinaAoZoom(cena.fog, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB);
      contarTempoJogado(segundosDesdeUltimoQuadro);
    },

    // Gestos. Por enquanto só a pinça tem ação de verdade (zoom); os outros mostram
    // um aviso de teste e ganham ações nas próximas etapas (interagir, usar e trocar item).
    aoFazerPinca: multiplicarZoom,
    aoTocar: () => mostrarAvisoDeGesto('Toque rápido'),
    aoSegurar: () => mostrarAvisoDeGesto('Segurar'),
    aoDeslizar: (direcaoX, direcaoY, nomeDaDirecao) =>
      mostrarAvisoDeGesto('Deslizar ' + SETAS_DAS_DIRECOES[nomeDaDirecao]),
    aoTocarComDoisDedos: () => mostrarAvisoDeGesto('Toque com dois dedos'),
  };
}
