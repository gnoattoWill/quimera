// Cutscenes rápidas do HUB (GDD 7.1), cerca de 2 segundos cada. Um toque na tela pula para o fim.
// - comerPrato: o Cozinheiro mexe a panela, os ingredientes caem nela e o prato aparece com os efeitos;
// - forjarArma: o Ferreiro martela (faíscas a cada batida) e o facão novo aparece girando;
// - entrarNaMissao: o personagem vira e corre para o Portão enquanto a tela escurece.
// Cada cena é um objeto { duracao, atualizar(tempo, segundosDoQuadro), terminar() }. O tocador
// cuida da camada por cima do jogo (texto, ícones, "toque para pular") e chama terminar() uma vez
// só, quando acaba ou quando o jogador pula.
import * as THREE from 'three';
import { DURACAO_DA_MARTELADA } from './npcs.js';
import { criarModeloDaArma } from './armas.js';
import { INGREDIENTES } from './itens.js';
import { obterMiniaturaDoItem } from './miniaturasDosItens.js';

const camada = document.getElementById('camadaDaCutscene');
const iconeGrande = document.getElementById('iconeDaCutscene');
const textoDaCutscene = document.getElementById('textoDaCutscene');
const detalheDaCutscene = document.getElementById('detalheDaCutscene');
const ingredientesCaindo = document.getElementById('ingredientesDaCutscene');
const faiscas = document.getElementById('faiscasDaCutscene');

// Reinicia uma animação do CSS num elemento (tirar e pôr a classe)
function reiniciarAnimacao(elemento, classe) {
  elemento.classList.remove(classe);
  void elemento.offsetWidth;
  elemento.classList.add(classe);
}

// Mostra o ícone grande e o texto do meio, com a animação de "pulo"
function mostrarDestaque(icone, texto, detalhe) {
  iconeGrande.textContent = icone;
  textoDaCutscene.textContent = texto;
  detalheDaCutscene.textContent = detalhe;
  iconeGrande.hidden = false;
  textoDaCutscene.hidden = false;
  detalheDaCutscene.hidden = !detalhe;
  reiniciarAnimacao(iconeGrande, 'pulando');
  reiniciarAnimacao(textoDaCutscene, 'pulando');
}

function limparCamada() {
  iconeGrande.hidden = true;
  textoDaCutscene.hidden = true;
  detalheDaCutscene.hidden = true;
  ingredientesCaindo.replaceChildren();
  faiscas.classList.remove('brilhando');
  camada.classList.remove('textoEmbaixo');
}

export function criarTocadorDeCutscene() {
  let cena = null; // a cena tocando agora, ou null
  let tempo = 0;

  function terminar() {
    const cenaQueAcabou = cena;
    cena = null;
    camada.hidden = true;
    limparCamada();
    cenaQueAcabou.terminar();
  }

  // Toque em qualquer lugar pula a cutscene
  camada.addEventListener('click', () => {
    if (cena) terminar();
  });

  return {
    estaTocando: () => cena !== null,

    tocar(novaCena) {
      cena = novaCena;
      tempo = 0;
      limparCamada();
      camada.hidden = false;
    },

    // Chamado a cada quadro, depois da câmera e dos NPCs (a cena pode mexer neles)
    atualizar(segundosDoQuadro) {
      if (!cena) return;
      tempo += segundosDoQuadro;
      cena.atualizar(Math.min(tempo, cena.duracao), segundosDoQuadro);
      if (tempo >= cena.duracao) terminar();
    },
  };
}

// ---------- Cenas ----------

const DURACAO_DO_PRATO = 2.1;
const MOMENTO_DO_PRATO_PRONTO = 1.15;

// O Cozinheiro mexe a panela; cada ingrediente do prato cai nela, um depois do outro;
// depois aparece o prato com "Nham!" e os efeitos. textoDosEfeitos: ex.: "❤️ +60 ⚔️ +25%".
export function criarCenaDeComerPrato({ cozinheiro, idsDosIngredientes, textoDosEfeitos, aoTerminar }) {
  let mostrouOPrato = false;
  return {
    duracao: DURACAO_DO_PRATO,
    atualizar(tempo) {
      // Na primeira chamada, prepara os ingredientes caindo (cada um com um atraso no CSS)
      if (tempo > 0 && ingredientesCaindo.childElementCount === 0 && !mostrouOPrato) {
        idsDosIngredientes.forEach((idDoIngrediente, indice) => {
          // Miniatura do modelo 3D do ingrediente (o emoji só se não houver)
          const imagem = obterMiniaturaDoItem(idDoIngrediente);
          const icone = document.createElement(imagem ? 'img' : 'span');
          if (imagem) icone.src = imagem;
          else icone.textContent = INGREDIENTES[idDoIngrediente].icone;
          icone.style.animationDelay = (0.1 + indice * 0.28) + 's';
          icone.style.left = (38 + indice * 12) + '%';
          ingredientesCaindo.append(icone);
        });
        mostrarDestaque('🥘', 'Mexendo...', '');
      }
      if (tempo < MOMENTO_DO_PRATO_PRONTO) cozinheiro.aplicarAcao('mexer', tempo);
      if (!mostrouOPrato && tempo >= MOMENTO_DO_PRATO_PRONTO) {
        mostrouOPrato = true;
        ingredientesCaindo.replaceChildren();
        mostrarDestaque('🍲', 'Nham!', textoDosEfeitos);
      }
    },
    terminar: aoTerminar,
  };
}

const DURACAO_DA_FORJA = 2.3;
const MARTELADAS = 3;
const MOMENTO_DA_ARMA_PRONTA = MARTELADAS * DURACAO_DA_MARTELADA;
const DISTANCIA_DA_ARMA_ATE_A_CAMERA = 1.7;
const direcaoDaCamera = new THREE.Vector3();

// O Ferreiro dá 3 marteladas (faíscas e tremor em cada uma) e o facão novo aparece girando
// na frente da câmera, com o nome dele.
export function criarCenaDeForjarArma({ ferreiro, arma, nomeDaArma, iconeDaArma, cena3D, camera, aoTerminar }) {
  // Modelo do facão para mostrar (o mesmo da mão), centralizado num grupo que gira
  const vitrine = new THREE.Group();
  const facao = criarModeloDaArma(arma.tipo, { usarCurvatura: true });
  facao.position.set(0, 0.27, 0); // a lâmina desce do cabo: sobe o facão para o meio ficar no centro
  vitrine.add(facao);
  vitrine.visible = false;
  cena3D.add(vitrine);
  let marteladasDadas = 0;

  return {
    duracao: DURACAO_DA_FORJA,
    atualizar(tempo) {
      if (tempo < MOMENTO_DA_ARMA_PRONTA) {
        ferreiro.aplicarAcao('martelar', tempo);
        // Batida: no fim de cada martelada (o braço desceu)
        const marteladasAgora = Math.floor((tempo + DURACAO_DA_MARTELADA * 0.05) / DURACAO_DA_MARTELADA);
        if (marteladasAgora > marteladasDadas && marteladasDadas < MARTELADAS) {
          marteladasDadas = marteladasAgora;
          reiniciarAnimacao(faiscas, 'brilhando');
        }
        // Tremor curto logo depois de cada batida
        const desdeABatida = tempo % DURACAO_DA_MARTELADA;
        if (tempo > DURACAO_DA_MARTELADA * 0.9 && desdeABatida < 0.08) camera.position.y += 0.02 * Math.sin(tempo * 90);
        return;
      }
      // Facão pronto: aparece na frente da câmera, crescendo e girando
      if (!vitrine.visible) {
        vitrine.visible = true;
        camada.classList.add('textoEmbaixo'); // o modelo 3D gira no meio; o nome vai para baixo
        mostrarDestaque(iconeDaArma, nomeDaArma + '!', 'Novo facão forjado');
        iconeGrande.hidden = true; // o modelo 3D já aparece no lugar do ícone
      }
      const desdeQueApareceu = tempo - MOMENTO_DA_ARMA_PRONTA;
      camera.getWorldDirection(direcaoDaCamera);
      vitrine.position.copy(camera.position).addScaledVector(direcaoDaCamera, DISTANCIA_DA_ARMA_ATE_A_CAMERA);
      vitrine.position.y += 0.08; // no meio da tela (o nome fica embaixo, ver textoEmbaixo)
      vitrine.scale.setScalar(Math.min(1, desdeQueApareceu / 0.25) * 0.85);
      vitrine.rotation.set(0, desdeQueApareceu * 4, 0.9); // deitado na diagonal, girando
    },
    terminar() {
      cena3D.remove(vitrine);
      aoTerminar();
    },
  };
}

const DURACAO_DA_ENTRADA = 1.9;
const MOMENTO_DE_ESCURECER_A_ENTRADA = 0.6;
const VELOCIDADE_DA_CORRIDA_ATE_O_PORTAO = 3.2; // metros por segundo

// O personagem vira de costas para a câmera e corre para o Portão; a tela escurece no caminho.
// correr(segundosDoQuadro, velocidade): a tela do HUB move e anima o personagem.
// escurecer(): começa a escurecer a tela.
export function criarCenaDeEntrarNaMissao({ nomeDaMissao, correr, escurecer, aoTerminar }) {
  let escureceu = false;
  return {
    duracao: DURACAO_DA_ENTRADA,
    atualizar(tempo, segundosDoQuadro) {
      if (tempo < 0.25) textoDaCutscene.hidden = true;
      else if (textoDaCutscene.hidden) {
        camada.classList.add('textoEmbaixo'); // o personagem correndo fica visível no meio
        mostrarDestaque('', nomeDaMissao, 'Partindo...');
      }
      iconeGrande.hidden = true;
      correr(segundosDoQuadro, VELOCIDADE_DA_CORRIDA_ATE_O_PORTAO);
      if (!escureceu && tempo >= MOMENTO_DE_ESCURECER_A_ENTRADA) {
        escureceu = true;
        escurecer();
      }
    },
    terminar() {
      if (!escureceu) escurecer();
      aoTerminar();
    },
  };
}
