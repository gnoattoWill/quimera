// Espeto do Cozinheiro (versão 0.20.55, decisão do dono; GDD 10.2). O restaurante virou de
// espetinhos: em "Montar espeto" a câmera vira os olhos do personagem e só aparece a mão
// esquerda dele segurando o espeto, do lado esquerdo da tela (os ingredientes ficam do lado
// direito, no menu; versão 0.20.56, decisão do dono). Cada ingrediente escolhido entra no espeto já assado; tocar num pedaço
// tira ele. Depois, a cutscene de comer (cutscenes.js) usa um espeto igual na mão do corpo.
//
// - criarModeloDoEspeto: a vareta com 3 encaixes para os pedaços (um por ingrediente);
// - criarVistaDoEspeto: a mão em primeira pessoa, a câmera e os toques nos pedaços.
import * as THREE from 'three';
import { criarModeloDoItem } from './modelosDosItens.js';
import { obterMaterial, adicionarPecaComContorno, criarAntebracoSolto, METADE_DO_ANTEBRACO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarPecaPorAneis, anelRedondo } from './geometriaFacetada.js';
import { churrasqueiraDoCozinheiro } from './lugaresDoHub.js';

// ---------- Modelo do espeto ----------

const COMPRIMENTO_DA_VARETA = 0.66; // metros, do cabo até a ponta
const COR_DA_VARETA = 0xd0a870;
// Onde fica cada pedaço na vareta (a partir do cabo): o primeiro escolhido fica perto da mão
export const ALTURAS_DOS_PEDACOS = [0.3, 0.42, 0.54];
const TAMANHO_DO_PEDACO = 0.13; // maior medida de cada pedaço, em metros
const DURACAO_DO_PULO_DO_PEDACO = 0.28; // segundos: o pedaço entra no espeto dando um "pulo"

// Assado: a cor do ingrediente escurece e puxa para o marrom tostado
const COR_DO_TOSTADO = new THREE.Color(0x6a3010);
const corDeTrabalho = new THREE.Color();
function tostarCor(corOriginal) {
  corDeTrabalho.setHex(corOriginal).lerp(COR_DO_TOSTADO, 0.5).multiplyScalar(0.9);
  return corDeTrabalho.getHex();
}

// Um pedaço assado de cada ingrediente, montado uma vez só (por ingrediente e tipo de material);
// cada espeto usa uma cópia, que divide a forma e o material com o original
const pedacosAssados = new Map();
const caixaDeMedida = new THREE.Box3();
const tamanhoDaCaixa = new THREE.Vector3();
const meioDaCaixa = new THREE.Vector3();
function obterPedacoAssado(idDoIngrediente, opcoes) {
  const chave = idDoIngrediente + '|' + Boolean(opcoes.usarCurvatura);
  if (!pedacosAssados.has(chave)) {
    const item = criarModeloDoItem(idDoIngrediente, opcoes);
    const pedaco = new THREE.Group();
    if (item) {
      // O contorno preto continua; as cores viram as do assado
      item.traverse((objeto) => {
        if (objeto.isMesh && objeto.material.isMeshToonMaterial) objeto.material = obterMaterial(tostarCor(objeto.material.color.getHex()), opcoes);
      });
      // Cabe no espeto: a maior medida vira TAMANHO_DO_PEDACO, com o meio na vareta
      caixaDeMedida.setFromObject(item);
      caixaDeMedida.getSize(tamanhoDaCaixa);
      caixaDeMedida.getCenter(meioDaCaixa);
      const escala = TAMANHO_DO_PEDACO / Math.max(tamanhoDaCaixa.x, tamanhoDaCaixa.y, tamanhoDaCaixa.z, 0.001);
      item.scale.setScalar(escala);
      item.position.copy(meioDaCaixa).multiplyScalar(-escala);
      pedaco.add(item);
    }
    pedacosAssados.set(chave, pedaco);
  }
  return pedacosAssados.get(chave).clone();
}

// A vareta sai do cabo (y = 0) para cima (+y) e termina em ponta. Devolve:
// { grupo, encaixes, mostrarPedacos(ids), animar(segundos), esconderPedaco(indice) }
export function criarModeloDoEspeto(opcoes) {
  const grupo = new THREE.Group();
  grupo.userData.naoJuntarAsPecas = true; // os pedaços entram e saem
  adicionarPecaComContorno(grupo, 'espeto-vareta', () => criarPecaPorAneis([
    { y: -0.04, pontos: anelRedondo(5, 0.014, 0.014) },
    { y: COMPRIMENTO_DA_VARETA - 0.05, pontos: anelRedondo(5, 0.012, 0.012) },
    { y: COMPRIMENTO_DA_VARETA, pontos: [[0, 0]] },
  ]), obterMaterial(COR_DA_VARETA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  const encaixes = ALTURAS_DOS_PEDACOS.map((altura) => {
    const encaixe = new THREE.Group();
    encaixe.position.y = altura;
    encaixe.userData.idDoIngrediente = null;
    encaixe.userData.tempoDoPulo = DURACAO_DO_PULO_DO_PEDACO;
    grupo.add(encaixe);
    return encaixe;
  });

  return {
    grupo,
    encaixes,
    // Põe os pedaços da lista (até 3); só os que mudaram são trocados (e dão o pulo)
    mostrarPedacos(idsDosIngredientes, comPulo = true) {
      encaixes.forEach((encaixe, indice) => {
        const id = idsDosIngredientes[indice] || null;
        encaixe.visible = true;
        if (encaixe.userData.idDoIngrediente === id) return;
        encaixe.userData.idDoIngrediente = id;
        encaixe.clear();
        if (!id) return;
        encaixe.add(obterPedacoAssado(id, opcoes));
        encaixe.userData.tempoDoPulo = comPulo ? 0 : DURACAO_DO_PULO_DO_PEDACO;
        encaixe.scale.setScalar(comPulo ? 0.01 : 1);
      });
    },
    // Pulo de quem acabou de entrar: cresce passando um pouco do tamanho e volta
    animar(segundos) {
      for (const encaixe of encaixes) {
        if (encaixe.userData.tempoDoPulo >= DURACAO_DO_PULO_DO_PEDACO) continue;
        encaixe.userData.tempoDoPulo += segundos;
        const progresso = Math.min(1, encaixe.userData.tempoDoPulo / DURACAO_DO_PULO_DO_PEDACO);
        // "easeOutBack": passa um pouco do tamanho final e volta
        const falta = progresso - 1;
        encaixe.scale.setScalar(Math.max(0.01, 1 + 2.7 * falta ** 3 + 1.7 * falta ** 2));
      }
    },
    esconderPedaco(indice) {
      encaixes[indice].visible = false;
    },
  };
}

// Espeto preso no encaixe de uma mão (do corpo ou da mão solta): a vareta sai do punho fechado
// para cima, como uma tocha. Devolve o grupo que segura o espeto.
export function prenderEspetoNaMao(encaixeDaMao, espeto) {
  const naMao = new THREE.Group();
  naMao.position.set(0, -METADE_DO_ANTEBRACO - 0.09, 0);
  naMao.rotation.x = Math.PI; // +y da vareta = -y do encaixe (para longe do braço)
  naMao.add(espeto.grupo);
  encaixeDaMao.add(naMao);
  return naMao;
}

// ---------- Vista em primeira pessoa ----------

// Onde fica a mão, no espaço da câmera (x para a direita, y para cima, -z para a frente)
const POSICAO_DO_COTOVELO_NA_TELA = new THREE.Vector3(-0.17, -0.72, -1.0);
// O antebraço sobe da borda de baixo, quase em pé, um pouco inclinado para longe e para a direita
const GIRO_DO_ANTEBRACO = new THREE.Euler(-0.45, 0, Math.PI - 0.12);
const TORCAO_DO_ANTEBRACO = -1.3; // gira no próprio eixo: os dedos do punho ficam virados para a câmera
// O personagem fica a essa distância do Cozinheiro, de frente para ele (a cutscene usa)
export const DISTANCIA_ATE_O_COZINHEIRO = 1.2; // afastados: o toca aqui é de braço esticado (0.20.56)
// Os "olhos" ficam na frente da churrasqueira, olhando para a grelha (o Cozinheiro fica ao lado)
const DISTANCIA_DOS_OLHOS_ATE_A_GRELHA = 3.0;
const ALTURA_DOS_OLHOS = 1.6;
const ALTURA_DO_OLHAR = 1.05; // a grelha com os espetos assando
const TAMANHO_DO_TOQUE = 72; // pixels: área de toque de cada pedaço (no mínimo 48)

const pontoNaTela = new THREE.Vector3();
const frenteAteOCozinheiro = new THREE.Vector3();
const frenteAteAGrelha = new THREE.Vector3();

// cena: onde a mão é desenhada. aoTocarNoPedaco(indice): o jogador tocou num pedaço do espeto.
export function criarVistaDoEspeto({ cena, aoTocarNoPedaco }) {
  const opcoes = { usarCurvatura: false }; // pertinho da câmera: sem a curva do chão
  const raiz = new THREE.Group(); // segue a câmera
  raiz.visible = false;
  cena.add(raiz);
  let antebraco = null;
  const suporteDoAntebraco = new THREE.Group(); // põe o antebraço no canto da tela, inclinado
  suporteDoAntebraco.position.copy(POSICAO_DO_COTOVELO_NA_TELA);
  suporteDoAntebraco.rotation.copy(GIRO_DO_ANTEBRACO);
  raiz.add(suporteDoAntebraco);
  const espeto = criarModeloDoEspeto(opcoes);
  let estaAberta = false;
  const posicaoDosOlhos = new THREE.Vector3();
  const alvoDosOlhos = new THREE.Vector3();
  const posicaoDoPersonagem = new THREE.Vector3(); // onde o corpo fica (escondido) durante a vista
  let anguloDoPersonagem = 0;

  // Áreas de toque em cima dos pedaços (botões redondos invisíveis, seguem o pedaço na tela)
  const toques = document.createElement('div');
  toques.id = 'toquesDoEspeto';
  toques.hidden = true;
  const botoesDosPedacos = ALTURAS_DOS_PEDACOS.map((altura, indice) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'toqueNoPedaco';
    botao.setAttribute('aria-label', 'Tirar do espeto');
    botao.style.width = botao.style.height = TAMANHO_DO_TOQUE + 'px';
    botao.addEventListener('click', () => aoTocarNoPedaco(indice));
    toques.append(botao);
    return botao;
  });
  document.body.append(toques);

  return {
    estaAberta: () => estaAberta,
    espeto,
    posicaoDoPersonagem,
    obterAnguloDoPersonagem: () => anguloDoPersonagem,

    // Abre a vista: o corpo vai para a frente do Cozinheiro (escondido) e a câmera vira os olhos
    abrir(cozinheiro, jogador, aparencia, idsNoEspeto) {
      estaAberta = true;
      antebraco?.removeFromParent();
      antebraco = criarAntebracoSolto(aparencia, opcoes, 1); // 1 = mão esquerda
      antebraco.rotation.y = TORCAO_DO_ANTEBRACO;
      suporteDoAntebraco.add(antebraco);
      espeto.grupo.removeFromParent();
      prenderEspetoNaMao(antebraco.userData.encaixeDaMao, espeto);
      espeto.mostrarPedacos(idsNoEspeto, false);
      // Do Cozinheiro para o centro do HUB (de onde o personagem vem), no chão
      const posicaoDoCozinheiro = cozinheiro.modelo.position;
      frenteAteOCozinheiro.set(-posicaoDoCozinheiro.x, 0, -posicaoDoCozinheiro.z).normalize();
      posicaoDoPersonagem.copy(posicaoDoCozinheiro).addScaledVector(frenteAteOCozinheiro, DISTANCIA_ATE_O_COZINHEIRO);
      posicaoDoPersonagem.y = 0;
      anguloDoPersonagem = Math.atan2(-frenteAteOCozinheiro.x, -frenteAteOCozinheiro.z);
      const grelha = churrasqueiraDoCozinheiro.grupo;
      if (grelha) grelha.getWorldPosition(alvoDosOlhos);
      else alvoDosOlhos.copy(posicaoDoCozinheiro);
      frenteAteAGrelha.set(-alvoDosOlhos.x, 0, -alvoDosOlhos.z).normalize();
      posicaoDosOlhos.copy(alvoDosOlhos).addScaledVector(frenteAteAGrelha, DISTANCIA_DOS_OLHOS_ATE_A_GRELHA);
      posicaoDosOlhos.y = ALTURA_DOS_OLHOS;
      alvoDosOlhos.y = ALTURA_DO_OLHAR;
      jogador.modelo.visible = false;
      raiz.visible = true;
      if (location.search.includes('depurar')) window.depuracaoDoEspeto = { jogador, cozinheiro, posicaoDosOlhos, alvoDosOlhos, posicaoDoPersonagem, raiz, espeto };
      toques.hidden = false;
    },

    mostrarPedacos(idsNoEspeto) {
      espeto.mostrarPedacos(idsNoEspeto);
    },

    // A cutscene de comer começa: some a mão (o corpo aparece com o espeto dele)
    esconderAMao() {
      raiz.visible = false;
      toques.hidden = true;
    },

    fechar(jogador) {
      if (!estaAberta) return;
      estaAberta = false;
      raiz.visible = false;
      toques.hidden = true;
      jogador.modelo.visible = true;
    },

    // Câmera nos olhos (desliza até lá: enquadrarLugar suaviza)
    obterPontoDeVista(posicao, alvo) {
      posicao.copy(posicaoDosOlhos);
      alvo.copy(alvoDosOlhos);
    },

    // Depois de a câmera andar: a mão segue a câmera e os toques seguem os pedaços na tela
    atualizar(camera, segundos) {
      if (!raiz.visible) return;
      raiz.position.copy(camera.position);
      raiz.quaternion.copy(camera.quaternion);
      raiz.updateMatrixWorld(true);
      espeto.animar(segundos);
      espeto.encaixes.forEach((encaixe, indice) => {
        const botao = botoesDosPedacos[indice];
        if (!encaixe.userData.idDoIngrediente) {
          botao.hidden = true;
          return;
        }
        encaixe.getWorldPosition(pontoNaTela).project(camera);
        botao.hidden = false;
        const x = (pontoNaTela.x * 0.5 + 0.5) * window.innerWidth - TAMANHO_DO_TOQUE / 2;
        const y = (-pontoNaTela.y * 0.5 + 0.5) * window.innerHeight - TAMANHO_DO_TOQUE / 2;
        botao.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px)';
      });
    },
  };
}
