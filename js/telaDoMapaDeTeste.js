// Tela do mapa de teste (etapa 8): o jogador entra pela opção Missões do Pai e testa o combate.
// Gestos (GDD 5.1 e 5.2):
// - toque com dois dedos: liga/desliga o modo de ataque;
// - modo de ataque: toque rápido = soco (mãos se revezando); deslizar = esquiva;
// - arrastar = andar (sempre); pinça = zoom.
import * as THREE from 'three';
import {
  criarMapaDeTeste, LIMITE_DO_MAPA_DE_TESTE, POSICAO_INICIAL_NO_MAPA,
  INICIO_DA_NEBLINA_DO_MAPA, FIM_DA_NEBLINA_DO_MAPA,
} from './mapaDeTeste.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import {
  criarCamera, enquadrarJogador, multiplicarZoom, ajustarNeblinaACamera, pularCameraParaOEnquadramento,
} from './camera.js';
import { joystick } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual } from './save.js';
import {
  criarEstadoDeCombate, alternarModoDeAtaque, tentarAtacar, tentarEsquivar, causarDanoNoJogador,
  atualizarCombate, VIDA_MAXIMA_DO_JOGADOR, COOLDOWN_DA_ESQUIVA,
} from './combate.js';

const JOYSTICK_PARADO = { estaAtivo: false, direcaoX: 0, direcaoY: 0 };
const DURACAO_DO_NUMERO_DE_DANO = 800; // milissegundos

export function criarTelaDoMapaDeTeste({ aoVoltar }) {
  const mapa = criarMapaDeTeste();
  const camera = criarCamera();
  const jogador = criarJogador();
  mapa.cena.add(jogador.modelo);
  let combate = criarEstadoDeCombate();
  const pontoNaTela = new THREE.Vector3();

  // ---------- HUD ----------
  const hud = document.getElementById('hudDoCombate');
  const preenchimentoDaVida = document.getElementById('preenchimentoDaVida');
  const textoDaVida = document.getElementById('textoDaVida');
  const indicadorDoModo = document.getElementById('indicadorDoModoDeAtaque');
  const indicadorDaEsquiva = document.getElementById('indicadorDaEsquiva');
  const camadaDosNumeros = document.getElementById('numerosDeDano');
  document.getElementById('botaoVoltarAoHub').addEventListener('click', () => aoVoltar());

  function atualizarHud() {
    const proporcaoDaVida = combate.vida / VIDA_MAXIMA_DO_JOGADOR;
    preenchimentoDaVida.style.width = proporcaoDaVida * 100 + '%';
    preenchimentoDaVida.classList.toggle('vidaBaixa', proporcaoDaVida <= 0.3);
    textoDaVida.textContent = Math.ceil(combate.vida) + ' / ' + VIDA_MAXIMA_DO_JOGADOR;
    indicadorDoModo.classList.toggle('ligado', combate.estaEmModoDeAtaque);
    indicadorDoModo.textContent = combate.estaEmModoDeAtaque ? 'MODO DE ATAQUE' : 'Modo normal';
    // Cooldown da esquiva: o círculo enche conforme a esquiva volta a ficar pronta
    const prontidao = 1 - combate.cooldownDaEsquiva / COOLDOWN_DA_ESQUIVA;
    indicadorDaEsquiva.style.setProperty('--prontidao', String(prontidao));
    indicadorDaEsquiva.classList.toggle('pronta', prontidao >= 1);
    indicadorDaEsquiva.hidden = !combate.estaEmModoDeAtaque;
  }

  // Número de dano subindo e sumindo em cima do que levou o golpe
  function mostrarNumeroDeDano(dano, x, altura, z) {
    pontoNaTela.set(x, altura, z).project(camera);
    const numero = document.createElement('div');
    numero.className = 'numeroDeDano';
    numero.textContent = String(dano);
    numero.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    numero.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    camadaDosNumeros.appendChild(numero);
    setTimeout(() => numero.remove(), DURACAO_DO_NUMERO_DE_DANO);
  }

  for (const boneco of mapa.bonecos) {
    boneco.aoLevarGolpe = (dano) => mostrarNumeroDeDano(dano, boneco.x, 1.7, boneco.z);
  }

  return {
    cena: mapa.cena,
    camera,
    usaJoystick: true,

    entrar() {
      vestirJogador(jogador, obterSaveAtual().aparencia);
      jogador.modelo.position.set(POSICAO_INICIAL_NO_MAPA.x, 0, POSICAO_INICIAL_NO_MAPA.z);
      jogador.anguloDoCorpo = Math.PI; // de costas para a câmera, olhando para os bonecos
      jogador.modelo.rotation.y = jogador.anguloDoCorpo;
      combate = criarEstadoDeCombate();
      pularCameraParaOEnquadramento();
      hud.hidden = false;
      atualizarHud();
    },

    sair() {
      hud.hidden = true;
      camadaDosNumeros.replaceChildren();
      jogador.modelo.visible = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      // Durante a esquiva ou o empurrão, o joystick espera
      const estaSendoMovido = Boolean(combate.esquiva || combate.empurrao);
      moverJogador(jogador, estaSendoMovido ? JOYSTICK_PARADO : joystick, segundosDesdeUltimoQuadro, LIMITE_DO_MAPA_DE_TESTE, mapa.obstaculos);
      atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, mapa.bonecos, LIMITE_DO_MAPA_DE_TESTE, mapa.obstaculos);

      for (const boneco of mapa.bonecos) boneco.atualizar(segundosDesdeUltimoQuadro);

      // Armadilha: fere quem estiver em cima quando os espinhos sobem
      const armadilha = mapa.armadilha;
      armadilha.atualizar(segundosDesdeUltimoQuadro);
      const distanciaAteAArmadilha = Math.hypot(jogador.modelo.position.x - armadilha.x, jogador.modelo.position.z - armadilha.z);
      if (armadilha.estaFerindo() && distanciaAteAArmadilha < armadilha.raio) {
        if (causarDanoNoJogador(combate, jogador, armadilha.dano, armadilha.x, armadilha.z)) {
          mostrarNumeroDeDano(armadilha.dano, jogador.modelo.position.x, 1.9, jogador.modelo.position.z);
        }
      }

      // Vida zerada: por enquanto só enche de novo (o desmaio de verdade é a etapa 12)
      if (combate.vida <= 0) {
        combate.vida = VIDA_MAXIMA_DO_JOGADOR;
        mostrarAvisoDeGesto('Desmaiou! (o desmaio chega na etapa 12)');
      }

      // Pisca enquanto está no tempinho sem dano depois de um acerto
      jogador.modelo.visible = combate.tempoSemDano <= 0 || Math.floor(combate.tempoSemDano * 12) % 2 === 0;

      enquadrarJogador(camera, jogador.modelo.position, segundosDesdeUltimoQuadro);
      ajustarNeblinaACamera(mapa.cena.fog, INICIO_DA_NEBLINA_DO_MAPA, FIM_DA_NEBLINA_DO_MAPA);
      atualizarHud();
      contarTempoJogado(segundosDesdeUltimoQuadro);
    },

    aoTocarComDoisDedos() {
      alternarModoDeAtaque(combate);
    },
    aoTocar() {
      if (combate.estaEmModoDeAtaque) tentarAtacar(combate);
      else mostrarAvisoDeGesto('Toque rápido');
    },
    aoDeslizar(direcaoX, direcaoY, nomeDaDirecao) {
      // A direção do deslize na tela vira direção no chão (igual ao joystick)
      if (combate.estaEmModoDeAtaque) tentarEsquivar(combate, jogador, direcaoX, direcaoY);
      else if (nomeDaDirecao === 'esquerda' || nomeDaDirecao === 'direita') mostrarAvisoDeGesto('Trocar item (etapa 16)');
    },
    aoSegurar() {
      if (!combate.estaEmModoDeAtaque) mostrarAvisoDeGesto('Usar item (etapa 16)');
    },
    aoFazerPinca: multiplicarZoom,
  };
}
