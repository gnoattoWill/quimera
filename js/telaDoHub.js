// Tela do HUB (jogando): o tanque do save escolhido abre (despertar) e depois o jogador
// anda pelo laboratório. Usa a mesma cena e câmera da escolha do save (mundoDoHub.js).
import { LIMITE_DO_HUB, obstaculosDoHub, ESCALA_DOS_TANQUES_DO_HUB } from './hub.js';
import { moverJogador, vestirJogador } from './jogador.js';
import { enquadrarJogador, multiplicarZoom, comecarTransicaoDeCamera } from './camera.js';
import { joystick, definirJoystickHabilitado } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual, marcarTutorialComoVisto } from './save.js';
import { criarTutorial } from './tutorial.js';
import { esvaziarTanque } from './tanqueDeVidro.js';
import { comecarDespertar, atualizarDespertar } from './despertar.js';
import { mostrarSavesNosTanques, atualizarMundoDoHub } from './mundoDoHub.js';

const SETAS_DAS_DIRECOES = { esquerda: '←', direita: '→', cima: '↑', baixo: '↓' };

export function criarTelaDoHub({ mundo }) {
  const { jogador, despertar } = mundo;
  let estaDespertando = false;
  // Pop-ups da primeira vez; ao terminar, o save guarda que já foram vistos
  const tutorial = criarTutorial({ aoTerminar: marcarTutorialComoVisto });

  return {
    cena: mundo.cena,
    camera: mundo.camera,
    usaJoystick: true,

    // parametros.indiceDoTanque: o tanque do save escolhido, que vai abrir
    entrar(parametros) {
      const indiceDoTanque = parametros.indiceDoTanque;

      // Os outros tanques mostram os personagens dos outros saves; o escolhido fica vazio,
      // porque quem está dentro dele agora é o próprio jogador.
      mostrarSavesNosTanques(mundo);
      esvaziarTanque(mundo.tanquesDoHub[indiceDoTanque].tanque);

      vestirJogador(jogador, obterSaveAtual().aparencia);
      jogador.modelo.visible = true;
      comecarDespertar(despertar, mundo.tanquesDoHub[indiceDoTanque], ESCALA_DOS_TANQUES_DO_HUB, jogador);

      // Durante o despertar o jogador só assiste
      estaDespertando = true;
      definirJoystickHabilitado(false);
    },

    sair() {
      tutorial.esconder();
      jogador.modelo.visible = false;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      atualizarMundoDoHub(mundo, segundosDesdeUltimoQuadro);

      const aindaDespertando = atualizarDespertar(despertar, segundosDesdeUltimoQuadro);
      if (estaDespertando && !aindaDespertando) {
        estaDespertando = false;
        definirJoystickHabilitado(true); // acabou: agora o jogador controla
        comecarTransicaoDeCamera(); // câmera vai devagar da cena para a posição de jogo
        // Primeira vez jogando: começa o tutorial
        if (!obterSaveAtual().tutorialVisto) tutorial.comecar(jogador.modelo.position);
      }
      if (!estaDespertando) {
        moverJogador(jogador, joystick, segundosDesdeUltimoQuadro, LIMITE_DO_HUB, obstaculosDoHub);
      }
      enquadrarJogador(mundo.camera, jogador.modelo.position, segundosDesdeUltimoQuadro, estaDespertando);
      tutorial.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position);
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
