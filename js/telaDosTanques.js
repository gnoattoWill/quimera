// Tela inicial: 3 tanques de vidro com líquido verde, um por save (GDD 3).
// Deslizar para os lados troca o tanque em foco; tocar entra no tanque.
import * as THREE from 'three';
import {
  QUANTIDADE_DE_TANQUES, obterSaveDoTanque, apagarSaveDoTanque, formatarTempoJogado,
} from './save.js';

const COR_DO_FUNDO = 0x0b0614;
const ESPACO_ENTRE_TANQUES = 2.1; // distância em x entre o centro de um tanque e o do lado
const RAIO_DO_TANQUE = 0.6;
const ALTURA_DO_TANQUE = 2.4;
const BOLHAS_POR_TANQUE = 7;
const VELOCIDADE_DAS_BOLHAS = 0.5; // metros por segundo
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

  const pecas = criarPecasCompartilhadas();
  const tanques = [];
  for (let i = 0; i < QUANTIDADE_DE_TANQUES; i++) {
    const tanque = criarTanque(pecas, i);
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
      mostrarPessoaDoTanque(tanques[i], pecas, obterSaveDoTanque(i) !== null);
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

        // Pessoa flutuando devagar no líquido, cada tanque num ritmo
        tanque.pessoa.position.y = 1.1 + Math.sin(tempoDaAnimacao * 1.3 + i * 2) * 0.06;
        tanque.pessoa.rotation.y = Math.sin(tempoDaAnimacao * 0.5 + i) * 0.3;

        moverBolhas(tanque, segundosDesdeUltimoQuadro);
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

// Geometrias e materiais criados uma vez e usados pelos 3 tanques
function criarPecasCompartilhadas() {
  return {
    geometriaDoVidro: new THREE.CylinderGeometry(RAIO_DO_TANQUE, RAIO_DO_TANQUE, ALTURA_DO_TANQUE, 12, 1, true),
    materialDoVidro: new THREE.MeshLambertMaterial({
      color: 0xaaffdd, emissive: 0x113322, transparent: true, opacity: 0.25,
      side: THREE.DoubleSide, depthWrite: false,
    }),
    geometriaDoLiquido: new THREE.CylinderGeometry(RAIO_DO_TANQUE * 0.94, RAIO_DO_TANQUE * 0.94, ALTURA_DO_TANQUE * 0.92, 12),
    materialDoLiquido: new THREE.MeshLambertMaterial({
      color: 0x3dff8a, emissive: 0x0b6b30, transparent: true, opacity: 0.45, depthWrite: false,
    }),
    geometriaDaPonta: new THREE.CylinderGeometry(RAIO_DO_TANQUE * 1.15, RAIO_DO_TANQUE * 1.2, 0.28, 12),
    materialDaPonta: new THREE.MeshLambertMaterial({ color: 0x7a5a3a, flatShading: true }),
    geometriaDaBolha: new THREE.IcosahedronGeometry(0.045, 0),
    materialDaBolha: new THREE.MeshBasicMaterial({ color: 0xc8ffe0, transparent: true, opacity: 0.7 }),

    // Pessoa provisória (a mesma forma do jogador)
    geometriaDoCorpo: new THREE.CapsuleGeometry(0.22, 0.42, 2, 6),
    geometriaDaCabeca: new THREE.IcosahedronGeometry(0.24, 0),
    materialDoCorpo: new THREE.MeshLambertMaterial({ color: 0xe8a0b8, flatShading: true }),
    materialDaCabeca: new THREE.MeshLambertMaterial({ color: 0xf2c6a0, flatShading: true }),
    // Silhueta apagada para tanque sem save
    materialDaSilhueta: new THREE.MeshBasicMaterial({ color: 0x061a10, transparent: true, opacity: 0.75 }),
  };
}

function criarTanque(pecas, indiceDoTanque) {
  const grupo = new THREE.Group();
  grupo.position.x = (indiceDoTanque - 1) * ESPACO_ENTRE_TANQUES; // tanques -1, 0, 1 em volta do centro

  const base = new THREE.Mesh(pecas.geometriaDaPonta, pecas.materialDaPonta);
  base.position.y = 0.14;
  const tampa = new THREE.Mesh(pecas.geometriaDaPonta, pecas.materialDaPonta);
  tampa.position.y = 0.28 + ALTURA_DO_TANQUE + 0.14;

  // Pessoa dentro do tanque
  const pessoa = new THREE.Group();
  const corpo = new THREE.Mesh(pecas.geometriaDoCorpo, pecas.materialDoCorpo);
  const cabeca = new THREE.Mesh(pecas.geometriaDaCabeca, pecas.materialDaCabeca);
  cabeca.position.y = 0.55;
  pessoa.add(corpo, cabeca);

  const liquido = new THREE.Mesh(pecas.geometriaDoLiquido, pecas.materialDoLiquido);
  liquido.position.y = 0.28 + ALTURA_DO_TANQUE / 2;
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
      Math.cos(angulo) * RAIO_DO_TANQUE * 0.6,
      0.4 + Math.random() * ALTURA_DO_TANQUE * 0.85,
      Math.sin(angulo) * RAIO_DO_TANQUE * 0.6
    );
    bolha.renderOrder = 3;
    grupo.add(bolha);
    bolhas.push(bolha);
  }

  return { grupo, pessoa, corpo, cabeca, bolhas };
}

function mostrarPessoaDoTanque(tanque, pecas, temSave) {
  tanque.corpo.material = temSave ? pecas.materialDoCorpo : pecas.materialDaSilhueta;
  tanque.cabeca.material = temSave ? pecas.materialDaCabeca : pecas.materialDaSilhueta;
}

function moverBolhas(tanque, segundosDesdeUltimoQuadro) {
  const alturaDoTopo = 0.28 + ALTURA_DO_TANQUE * 0.92;
  for (const bolha of tanque.bolhas) {
    bolha.position.y += VELOCIDADE_DAS_BOLHAS * segundosDesdeUltimoQuadro;
    if (bolha.position.y > alturaDoTopo) bolha.position.y = 0.4;
  }
}
