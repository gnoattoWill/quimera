// Tela do HUB (jogando): o tanque do save escolhido abre (despertar), depois o jogador anda
// pelo laboratório e pode falar com o Pai. Usa a mesma cena e câmera da escolha do save (mundoDoHub.js).
//
// Estados:
// - 'despertando': cena do tanque abrindo; o jogador só assiste;
// - 'andando': joystick ligado; perto do Pai aparece "Toque para falar";
// - 'comPai': câmera aproxima do Pai e abre o menu dele (GDD 7).
import * as THREE from 'three';
import { LIMITE_DO_HUB, obstaculosDoHub, ESCALA_DOS_TANQUES_DO_HUB } from './hub.js';
import { moverJogador, vestirJogador } from './jogador.js';
import {
  enquadrarJogador, enquadrarTanque, multiplicarZoom, comecarTransicaoDeCamera, pularCameraParaOEnquadramento,
} from './camera.js';
import { joystick, definirJoystickHabilitado } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual, obterMaosEquipadas, marcarTutorialComoVisto } from './save.js';
import { criarTutorial } from './tutorial.js';
import { criarMenuDoPai } from './menuDoPai.js';
import { esvaziarTanque, posicionarAberturaDoTanque } from './tanqueDeVidro.js';
import { comecarDespertar, atualizarDespertar } from './despertar.js';
import { mostrarSavesNosTanques, atualizarMundoDoHub } from './mundoDoHub.js';
import { clarearTela } from './telaPreta.js';

const SETAS_DAS_DIRECOES = { esquerda: '←', direita: '→', cima: '↑', baixo: '↓' };
const DISTANCIA_PARA_FALAR_COM_O_PAI = 2.0; // metros
const ALTURA_DO_AVISO_SOBRE_O_PAI = 1.7; // onde o "Toque para falar" aparece, acima da cabeça
// Durante o menu, o jogador fica do lado do Pai, olhando para ele
const POSICAO_DO_JOGADOR_AO_LADO_DO_PAI = { x: 1.15, z: -0.05 };

// aoIrParaAMissao(missao): o jogador escolheu uma missão no menu do Pai (ver missoes.js)
export function criarTelaDoHub({ mundo, aoIrParaAMissao }) {
  const { jogador, despertar, pai } = mundo;
  let estado = 'despertando';
  let indiceDoTanqueAtual = 0;
  let voltouDeUmDesmaio = false; // mostra um aviso quando terminar de acordar
  const avisoDoPai = document.getElementById('avisoDoPai');
  const pontoNaTela = new THREE.Vector3();

  // Pop-ups da primeira vez; ao terminar, o save guarda que já foram vistos
  const tutorial = criarTutorial({ aoTerminar: marcarTutorialComoVisto });

  const menuDoPai = criarMenuDoPai({
    aoSair: () => {
      estado = 'andando';
      definirJoystickHabilitado(true);
      comecarTransicaoDeCamera();
      tutorial.pausar(false);
    },
    aoEscolherMissao: (missao) => aoIrParaAMissao(missao),
    // Trocou ou melhorou uma mão: veste o personagem de novo (ele está ao lado do Pai)
    aoTrocarMaos: () => vestirJogador(jogador, obterSaveAtual().aparencia, obterMaosEquipadas()),
  });

  function medirDistanciaAteOPai() {
    return Math.hypot(jogador.modelo.position.x - pai.modelo.position.x, jogador.modelo.position.z - pai.modelo.position.z);
  }

  function abrirMenuDoPai() {
    estado = 'comPai';
    definirJoystickHabilitado(false);
    avisoDoPai.hidden = true;
    comecarTransicaoDeCamera();
    // O Pai olha para a câmera; o jogador fica ao lado dele, virado para ele
    pai.virarPara(0);
    jogador.modelo.position.set(
      pai.modelo.position.x + POSICAO_DO_JOGADOR_AO_LADO_DO_PAI.x, 0,
      pai.modelo.position.z + POSICAO_DO_JOGADOR_AO_LADO_DO_PAI.z
    );
    jogador.anguloDoCorpo = Math.atan2(-POSICAO_DO_JOGADOR_AO_LADO_DO_PAI.x, -POSICAO_DO_JOGADOR_AO_LADO_DO_PAI.z);
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    tutorial.avisarQueInteragiu();
    tutorial.pausar(true);
    menuDoPai.abrir();
  }

  // Volta de uma missão: o tanque do jogador continua aberto e ele aparece perto do Pai
  function voltarDaMissao() {
    mostrarSavesNosTanques(mundo);
    const { tanque, obstaculo } = mundo.tanquesDoHub[indiceDoTanqueAtual];
    esvaziarTanque(tanque);
    posicionarAberturaDoTanque(tanque, 1, 0, 1);
    obstaculo.raio = 0;
    vestirJogador(jogador, obterSaveAtual().aparencia, obterMaosEquipadas());
    jogador.modelo.visible = true;
    jogador.sombra.visible = true;
    jogador.modelo.position.set(pai.modelo.position.x + 1.6, 0, pai.modelo.position.z + 1.4);
    jogador.anguloDoCorpo = 0;
    jogador.modelo.rotation.y = 0;
    estado = 'andando';
    definirJoystickHabilitado(true);
    pularCameraParaOEnquadramento();
  }

  // Mostra "Toque para falar" em cima do Pai, quando o jogador está perto
  function atualizarAvisoDoPai(estaPerto) {
    avisoDoPai.hidden = !estaPerto;
    if (!estaPerto) return;
    pontoNaTela.set(pai.modelo.position.x, ALTURA_DO_AVISO_SOBRE_O_PAI, pai.modelo.position.z).project(mundo.camera);
    avisoDoPai.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    avisoDoPai.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
  }

  return {
    cena: mundo.cena,
    camera: mundo.camera,
    usaJoystick: true,

    // parametros.indiceDoTanque: o tanque do save escolhido, que vai abrir.
    // parametros.voltandoDaMissao: volta de uma missão (sem despertar, perto do Pai)
    // parametros.desmaiou: desmaiou na missão; acorda de novo no próprio tanque (GDD 9.4)
    entrar(parametros) {
      if (parametros.voltandoDaMissao) {
        voltarDaMissao();
        return;
      }
      voltouDeUmDesmaio = Boolean(parametros.desmaiou);
      const indiceDoTanque = voltouDeUmDesmaio ? indiceDoTanqueAtual : parametros.indiceDoTanque;
      if (voltouDeUmDesmaio) {
        pularCameraParaOEnquadramento(); // a câmera não viaja do mapa da missão até aqui
        clarearTela(); // a tela preta do desmaio clareia já com o tanque fechado
      }
      indiceDoTanqueAtual = indiceDoTanque;

      // Os outros tanques mostram os personagens dos outros saves; o escolhido fica vazio,
      // porque quem está dentro dele agora é o próprio jogador.
      mostrarSavesNosTanques(mundo);
      esvaziarTanque(mundo.tanquesDoHub[indiceDoTanque].tanque);

      vestirJogador(jogador, obterSaveAtual().aparencia, obterMaosEquipadas());
      jogador.modelo.visible = true;
      comecarDespertar(despertar, mundo.tanquesDoHub[indiceDoTanque], ESCALA_DOS_TANQUES_DO_HUB, jogador);

      // Durante o despertar o jogador só assiste
      estado = 'despertando';
      definirJoystickHabilitado(false);
    },

    sair() {
      tutorial.esconder();
      menuDoPai.esconder();
      avisoDoPai.hidden = true;
      mundo.paiEstaFalando = false;
      jogador.modelo.visible = false;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      mundo.paiEstaFalando = menuDoPai.paiEstaFalando();
      atualizarMundoDoHub(mundo, segundosDesdeUltimoQuadro);

      const aindaDespertando = atualizarDespertar(despertar, segundosDesdeUltimoQuadro);
      if (estado === 'despertando' && !aindaDespertando) {
        estado = 'andando';
        definirJoystickHabilitado(true); // acabou: agora o jogador controla
        comecarTransicaoDeCamera(); // câmera vai devagar da cena para a posição de jogo
        // Primeira vez jogando: começa o tutorial
        if (!obterSaveAtual().tutorialVisto) tutorial.comecar(jogador.modelo.position);
        if (voltouDeUmDesmaio) mostrarAvisoDeGesto('Desmaiou! Perdeu o que coletou');
        voltouDeUmDesmaio = false;
      }

      if (estado === 'andando') {
        moverJogador(jogador, joystick, segundosDesdeUltimoQuadro, LIMITE_DO_HUB, obstaculosDoHub);
        const estaPertoDoPai = medirDistanciaAteOPai() < DISTANCIA_PARA_FALAR_COM_O_PAI;
        // Perto, o Pai se vira para o jogador; longe, volta a olhar para o centro da sala
        pai.virarPara(estaPertoDoPai
          ? Math.atan2(jogador.modelo.position.x - pai.modelo.position.x, jogador.modelo.position.z - pai.modelo.position.z)
          : mundo.anguloPadraoDoPai);
        enquadrarJogador(mundo.camera, jogador.modelo.position, segundosDesdeUltimoQuadro);
        atualizarAvisoDoPai(estaPertoDoPai);
      } else if (estado === 'comPai') {
        // Parado ao lado do Pai (o joystick desligado deixa o personagem só respirando)
        moverJogador(jogador, joystick, segundosDesdeUltimoQuadro, LIMITE_DO_HUB, []);
        menuDoPai.atualizar(segundosDesdeUltimoQuadro);
        enquadrarTanque(mundo.camera, pai.modelo.position, menuDoPai.estaConversando() ? 'paiConversa' : 'paiMenu', segundosDesdeUltimoQuadro);
      } else {
        enquadrarJogador(mundo.camera, jogador.modelo.position, segundosDesdeUltimoQuadro, true);
      }

      tutorial.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position);
      contarTempoJogado(segundosDesdeUltimoQuadro);
    },

    // Gestos. Pinça: zoom. Toque rápido perto do Pai: falar com ele.
    // Os outros mostram um aviso de teste e ganham ações nas próximas etapas (usar e trocar item).
    aoFazerPinca: (fator) => { if (estado === 'andando') multiplicarZoom(fator); },
    aoTocar: () => {
      if (estado !== 'andando') return;
      if (medirDistanciaAteOPai() < DISTANCIA_PARA_FALAR_COM_O_PAI) abrirMenuDoPai();
      else mostrarAvisoDeGesto('Toque rápido');
    },
    aoSegurar: () => { if (estado === 'andando') mostrarAvisoDeGesto('Segurar'); },
    aoDeslizar: (direcaoX, direcaoY, nomeDaDirecao) => {
      if (estado === 'andando') mostrarAvisoDeGesto('Deslizar ' + SETAS_DAS_DIRECOES[nomeDaDirecao]);
    },
    aoTocarComDoisDedos: () => { if (estado === 'andando') mostrarAvisoDeGesto('Modo de ataque só nas missões'); },
  };
}
