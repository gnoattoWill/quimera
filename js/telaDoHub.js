// Tela do HUB: junta o cenário, o jogador e a câmera, e diz o que cada gesto faz aqui.
import {
  criarHub, LIMITE_DO_HUB, obstaculosDoHub, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB,
} from './hub.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import {
  criarCamera, posicionarCameraNoJogador, seguirJogador, multiplicarZoom, ajustarNeblinaAoZoom,
} from './camera.js';
import { joystick } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual } from './save.js';

const SETAS_DAS_DIRECOES = { esquerda: '←', direita: '→', cima: '↑', baixo: '↓' };

export function criarTelaDoHub() {
  const cena = criarHub();
  const camera = criarCamera();
  const jogador = criarJogador();
  cena.add(jogador.modelo);

  return {
    cena,
    camera,
    usaJoystick: true,

    entrar() {
      vestirJogador(jogador, obterSaveAtual().aparencia);
      // O personagem aparece na frente dos tanques
      jogador.modelo.position.set(0, 0, 2);
      posicionarCameraNoJogador(camera, jogador.modelo.position);
    },

    sair() {},

    atualizar(segundosDesdeUltimoQuadro) {
      moverJogador(jogador, joystick, segundosDesdeUltimoQuadro, LIMITE_DO_HUB, obstaculosDoHub);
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
