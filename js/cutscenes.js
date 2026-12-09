// Cutscenes rápidas do HUB (GDD 7.1), cerca de 2 segundos cada. Um toque na tela pula para o fim.
// - comerPrato: o Cozinheiro mexe a panela, os ingredientes caem nela e o prato aparece com os efeitos;
// - forjarArma: o Ferreiro martela (faíscas a cada batida); depois o personagem mostra a arma (mostrarItem.js);
// - entrarNaMissao: o personagem vira e corre para fora do acampamento enquanto a tela escurece.
// Cada cena é um objeto { duracao, atualizar(tempo, segundosDoQuadro), terminar() }. O tocador
// cuida da camada por cima do jogo (texto, ícones, "toque para pular") e chama terminar() uma vez
// só, quando acaba ou quando o jogador pula.
import { DURACAO_DA_MARTELADA } from './npcs.js';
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

const MARTELADAS = 3;
const MOMENTO_DA_ARMA_PRONTA = MARTELADAS * DURACAO_DA_MARTELADA;
const DURACAO_DA_FORJA = MOMENTO_DA_ARMA_PRONTA + 0.2;

// O Ferreiro dá 3 marteladas (faíscas e tremor em cada uma). Depois, a tela do HUB mostra a
// arma nova na mão do personagem (mostrarItem.js), igual a um item ganho na missão.
export function criarCenaDeForjarArma({ ferreiro, camera, aoTerminar }) {
  let marteladasDadas = 0;

  return {
    duracao: DURACAO_DA_FORJA,
    atualizar(tempo) {
      if (tempo >= MOMENTO_DA_ARMA_PRONTA) return;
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
    },
    terminar: aoTerminar,
  };
}

const DURACAO_DA_ENTRADA = 1.9;
const MOMENTO_DE_ESCURECER_A_ENTRADA = 0.6;
const VELOCIDADE_DA_CORRIDA_PARA_FORA = 3.2; // metros por segundo

// O personagem vira de costas para a câmera e corre para fora do acampamento; a tela escurece no caminho.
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
      correr(segundosDoQuadro, VELOCIDADE_DA_CORRIDA_PARA_FORA);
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
