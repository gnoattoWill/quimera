// Escolha do save (GDD 3): acontece dentro do próprio laboratório, olhando os 3 tanques do HUB.
// Deslizar para os lados troca o tanque em foco (a câmera desliza até ele); tocar escolhe.
import { CURVATURA_DO_HUB } from './hub.js';
import * as THREE from 'three';
import {
  QUANTIDADE_DE_TANQUES, obterSaveDoTanque, apagarSaveDoTanque, formatarTempoJogado,
} from './save.js';
import { mostrarSavesNosTanques, atualizarMundoDoHub } from './mundoDoHub.js';
import { enquadrarTanque } from './camera.js';
import { TUTORIAIS, mostrarTutorial } from './tutoriais.js';

// aoEscolherTanque(indiceDoTanque): chamada quando o jogador toca para escolher
export function criarTelaDosTanques({ mundo, aoEscolherTanque }) {
  // ---------- Interface por cima do 3D (textos e botões) ----------
  const interfaceDosTanques = document.getElementById('interfaceDosTanques');
  const elementoDoNumero = document.getElementById('numeroDoTanque');
  const elementoDoNome = document.getElementById('nomeNoTanque');
  const elementoDoTempo = document.getElementById('tempoNoTanque');
  const elementoDosPontos = document.getElementById('pontosDosTanques');
  const botaoApagar = document.getElementById('botaoApagarSave');
  const caixaDeConfirmacao = document.getElementById('confirmacaoDeApagar');
  const textoDaConfirmacao = document.getElementById('textoDaConfirmacao');

  let indiceEmFoco = 0;

  // Ver tutoriais (decisão do dono): lista com cada tutorial; tocar abre o pop-up dele
  const listaDeTutoriais = document.getElementById('listaDeTutoriais');
  document.getElementById('botoesDosTutoriais').replaceChildren(...TUTORIAIS.map((tutorial) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = tutorial.titulo;
    botao.addEventListener('click', () => mostrarTutorial(tutorial.id));
    return botao;
  }));
  document.getElementById('botaoVerTutoriais').addEventListener('click', () => { listaDeTutoriais.hidden = false; });
  document.getElementById('botaoFecharListaDeTutoriais').addEventListener('click', () => { listaDeTutoriais.hidden = true; });

  botaoApagar.addEventListener('click', () => {
    const save = obterSaveDoTanque(indiceEmFoco);
    if (!save) return;
    textoDaConfirmacao.textContent =
      'Apagar o save de ' + save.nome + ' (tanque ' + (indiceEmFoco + 1) + ')? Não dá para desfazer.';
    caixaDeConfirmacao.hidden = false;
  });
  document.getElementById('botaoCancelarApagar').addEventListener('click', () => {
    caixaDeConfirmacao.hidden = true;
  });
  document.getElementById('botaoConfirmarApagar').addEventListener('click', () => {
    apagarSaveDoTanque(indiceEmFoco);
    caixaDeConfirmacao.hidden = true;
    mostrarSavesNosTanques(mundo);
    atualizarInformacoes();
  });

  // Mostra no tanque em foco: nome e tempo, ou "Vazio"
  function atualizarInformacoes() {
    const save = obterSaveDoTanque(indiceEmFoco);
    elementoDoNumero.textContent = 'Tanque ' + (indiceEmFoco + 1) + ' de ' + QUANTIDADE_DE_TANQUES;
    if (save) {
      elementoDoNome.textContent = save.nome;
      elementoDoTempo.textContent = formatarTempoJogado(save.segundosJogados);
      botaoApagar.hidden = false;
    } else {
      elementoDoNome.textContent = 'Vazio';
      elementoDoTempo.textContent = 'Toque para criar um personagem';
      botaoApagar.hidden = true;
    }

    // Pontinhos: ● no tanque em foco, ○ nos outros
    let pontos = '';
    for (let i = 0; i < QUANTIDADE_DE_TANQUES; i++) pontos += i === indiceEmFoco ? '● ' : '○ ';
    elementoDosPontos.textContent = pontos.trim();
  }

  function mudarFoco(passo) {
    const novoIndice = THREE.MathUtils.clamp(indiceEmFoco + passo, 0, QUANTIDADE_DE_TANQUES - 1);
    if (novoIndice === indiceEmFoco) return;
    indiceEmFoco = novoIndice;
    atualizarInformacoes();
  }

  return {
    cena: mundo.cena,
    camera: mundo.camera,
    usaJoystick: false,
    curvaturaRedonda: CURVATURA_DO_HUB, // hub.js: o horizonte não entorta ao girar

    entrar() {
      interfaceDosTanques.hidden = false;
      caixaDeConfirmacao.hidden = true;
      mostrarSavesNosTanques(mundo);
      atualizarInformacoes();
    },

    sair() {
      interfaceDosTanques.hidden = true;
      listaDeTutoriais.hidden = true;
      caixaDeConfirmacao.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      atualizarMundoDoHub(mundo, segundosDesdeUltimoQuadro);
      // A câmera desliza até o tanque em foco
      const posicaoDoTanque = mundo.tanquesDoHub[indiceEmFoco].tanque.grupo.position;
      enquadrarTanque(mundo.camera, posicaoDoTanque, 'escolha', segundosDesdeUltimoQuadro);
    },

    aoDeslizar(direcaoX, direcaoY, nomeDaDirecao) {
      // Deslizar para a esquerda puxa o tanque da direita para o centro
      if (nomeDaDirecao === 'esquerda') mudarFoco(1);
      if (nomeDaDirecao === 'direita') mudarFoco(-1);
    },

    aoTocar() {
      aoEscolherTanque(indiceEmFoco);
    },
  };
}
