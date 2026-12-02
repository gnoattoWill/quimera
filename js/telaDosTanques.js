// Tela inicial: 3 tanques de vidro com líquido verde, um por save (GDD 3).
// Deslizar para os lados troca o tanque em foco; tocar entra no tanque.
import * as THREE from 'three';
import {
  QUANTIDADE_DE_TANQUES, obterSaveDoTanque, apagarSaveDoTanque, formatarTempoJogado,
} from './save.js';
import { criarTanqueDeVidro, mostrarPessoaNoTanque, animarTanque } from './tanqueDeVidro.js';

const COR_DO_FUNDO = 0x0b0614;
const ESPACO_ENTRE_TANQUES = 2.1; // distância em x entre o centro de um tanque e o do lado
const DISTANCIA_DA_CAMERA = 7.2;
const SUAVIDADE_DA_CAMERA = 8;
const ESCALA_DO_TANQUE_EM_FOCO = 1;
const ESCALA_DOS_OUTROS_TANQUES = 0.82;

// aoEscolherTanque(indiceDoTanque): chamada quando o jogador toca para entrar
export function criarTelaDosTanques({ aoEscolherTanque }) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(COR_DO_FUNDO);
  cena.fog = new THREE.Fog(COR_DO_FUNDO, 7, 14);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 30);

  cena.add(new THREE.AmbientLight(0x6a4c9c, 1.4));
  const luzDeCima = new THREE.DirectionalLight(0xffd0a0, 1.6);
  luzDeCima.position.set(1, 6, 4);
  cena.add(luzDeCima);

  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshLambertMaterial({ color: 0x2a1f1a })
  );
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao);

  const tanques = [];
  for (let i = 0; i < QUANTIDADE_DE_TANQUES; i++) {
    const tanque = criarTanqueDeVidro();
    tanque.grupo.position.x = (i - 1) * ESPACO_ENTRE_TANQUES; // tanques -1, 0, 1 em volta do centro
    cena.add(tanque.grupo);
    tanques.push(tanque);
  }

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
  let posicaoXDaCamera = 0;
  let tempoDaAnimacao = 0;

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
    atualizarTanquesEInformacoes();
  });

  // Mostra no tanque em foco: nome e tempo, ou "Vazio". Também troca o visual da pessoa.
  function atualizarTanquesEInformacoes() {
    for (let i = 0; i < tanques.length; i++) {
      const save = obterSaveDoTanque(i);
      mostrarPessoaNoTanque(tanques[i], save ? save.aparencia : null);
    }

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
    atualizarTanquesEInformacoes();
  }

  function posicionarCamera() {
    camera.position.set(posicaoXDaCamera, 1.9, DISTANCIA_DA_CAMERA);
    camera.lookAt(posicaoXDaCamera, 0.75, 0); // mira abaixo do tanque: ele sobe na tela e sobra espaço para os textos
  }

  return {
    cena,
    camera,
    usaJoystick: false,

    entrar() {
      interfaceDosTanques.hidden = false;
      caixaDeConfirmacao.hidden = true;
      posicaoXDaCamera = tanques[indiceEmFoco].grupo.position.x;
      posicionarCamera();
      atualizarTanquesEInformacoes();
    },

    sair() {
      interfaceDosTanques.hidden = true;
      caixaDeConfirmacao.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      tempoDaAnimacao += segundosDesdeUltimoQuadro;

      // Câmera desliza até o tanque em foco
      const fracao = 1 - Math.exp(-SUAVIDADE_DA_CAMERA * segundosDesdeUltimoQuadro);
      posicaoXDaCamera += (tanques[indiceEmFoco].grupo.position.x - posicaoXDaCamera) * fracao;
      posicionarCamera();

      for (let i = 0; i < tanques.length; i++) {
        const tanque = tanques[i];
        const escalaDesejada = i === indiceEmFoco ? ESCALA_DO_TANQUE_EM_FOCO : ESCALA_DOS_OUTROS_TANQUES;
        const escalaAtual = tanque.grupo.scale.x + (escalaDesejada - tanque.grupo.scale.x) * fracao;
        tanque.grupo.scale.setScalar(escalaAtual);

        animarTanque(tanque, segundosDesdeUltimoQuadro, tempoDaAnimacao, i);
      }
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
