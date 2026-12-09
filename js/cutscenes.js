// Cutscenes rápidas do HUB (GDD 7.1), cerca de 2 segundos cada. Um toque na tela pula para o fim.
// - comerPrato: o Cozinheiro mexe a panela, os ingredientes caem nela e o prato aparece com os efeitos;
// - forjarArma: o Ferreiro martela (faíscas a cada batida); depois o personagem mostra a arma (mostrarItem.js);
// - harpiaLevando: a águia-harpia desce do Poleiro, agarra o personagem pelos ombros e sobe
//   com ele para longe enquanto a tela escurece (ao escolher a missão);
// - harpiaTrazendo: a harpia desce do céu com o personagem, solta-o no ponto de chegada e vai
//   embora (no começo da missão) ou volta para o Poleiro (na volta ao HUB).
// Cada cena é um objeto { duracao, atualizar(tempo, segundosDoQuadro), terminar() }. O tocador
// cuida da camada por cima do jogo (texto, ícones, "toque para pular") e chama terminar() uma vez
// só, quando acaba ou quando o jogador pula.
import * as THREE from 'three';
import { DURACAO_DA_MARTELADA } from './npcs.js';
import { animarHarpiaVoando, tirarDoPoleiro, devolverAoPoleiro, colocarPoseDePousada } from './harpia.js';
import { animarPersonagem, aplicarPoseCarregado, aplicarPoseNoAr, somarPoseAgachado } from './animacaoDoPersonagem.js';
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

// ---------- Harpia ----------

// Dos pés da harpia até os pés do personagem, quando ela o carrega pelos ombros
const ALTURA_DO_PERSONAGEM_PENDURADO = 1.2;

// Ponto numa curva suave (Bézier de 3 pontos): sai de inicio, puxada para controle, chega em fim
function calcularPontoNaCurva(inicio, controle, fim, fracao, alvo) {
  const resto = 1 - fracao;
  return alvo.set(
    resto * resto * inicio.x + 2 * resto * fracao * controle.x + fracao * fracao * fim.x,
    resto * resto * inicio.y + 2 * resto * fracao * controle.y + fracao * fracao * fim.y,
    resto * resto * inicio.z + 2 * resto * fracao * controle.z + fracao * fracao * fim.z,
  );
}

const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao); // começa e termina devagar
const limitar = (valor) => Math.min(1, Math.max(0, valor));

// Gira um objeto (em y) aos poucos para olhar na direção (dx, dz) no chão
function virarPara(objeto, direcaoX, direcaoZ, fracao) {
  if (Math.abs(direcaoX) + Math.abs(direcaoZ) < 0.0001) return;
  const anguloDesejado = Math.atan2(direcaoX, direcaoZ);
  const diferenca = Math.atan2(Math.sin(anguloDesejado - objeto.rotation.y), Math.cos(anguloDesejado - objeto.rotation.y));
  objeto.rotation.y += diferenca * fracao;
}

// Pendura o personagem embaixo da harpia, virado para o mesmo lado que ela
function pendurarPersonagem(jogador, harpia, tempo, segundosDoQuadro) {
  const posicao = harpia.modelo.position;
  if (jogador.sombra) jogador.sombra.visible = false; // a sombra redonda ficaria flutuando
  jogador.modelo.position.set(posicao.x, posicao.y - ALTURA_DO_PERSONAGEM_PENDURADO, posicao.z);
  jogador.modelo.rotation.y = harpia.modelo.rotation.y;
  jogador.anguloDoCorpo = harpia.modelo.rotation.y;
  animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDoQuadro, 0);
  aplicarPoseCarregado(jogador.juntas, tempo);
}

const DURACAO_DA_HARPIA_LEVANDO = 4.0;
const MOMENTO_DE_AGARRAR = 1.3;
const MOMENTO_DE_ESCURECER_NA_HARPIA = 2.8;
const ponto = new THREE.Vector3();
const pontoAnterior = new THREE.Vector3();

// Escolheu a missão: a harpia sai do Poleiro, desce num arco até o personagem, agarra-o pelos
// ombros e sobe para longe (direcaoDeSaida: { x, z }, do centro do HUB para fora). A câmera
// acompanha a subida olhando para cima; a tela escurece no caminho.
export function criarCenaDaHarpiaLevando({ harpia, jogador, cena, camera, direcaoDeSaida, nomeDaMissao, escurecer, aoTerminar }) {
  tirarDoPoleiro(harpia, cena);
  const inicio = harpia.modelo.position.clone();
  const pontoDeAgarrar = jogador.modelo.position.clone();
  pontoDeAgarrar.y += ALTURA_DO_PERSONAGEM_PENDURADO;
  const controleDaDescida = inicio.clone().lerp(pontoDeAgarrar, 0.5);
  controleDaDescida.y += 2.2;
  const controleDaSubida = pontoDeAgarrar.clone();
  controleDaSubida.y += 4;
  const fim = pontoDeAgarrar.clone();
  fim.x += direcaoDeSaida.x * 16;
  fim.z += direcaoDeSaida.z * 16;
  fim.y += 11;
  const alvoDoComeco = jogador.modelo.position.clone();
  alvoDoComeco.y += 1.2;
  const alvoDaCamera = new THREE.Vector3();
  let escureceu = false;

  return {
    duracao: DURACAO_DA_HARPIA_LEVANDO,
    atualizar(tempo, segundosDoQuadro) {
      if (tempo < 0.25) textoDaCutscene.hidden = true;
      else if (textoDaCutscene.hidden) {
        camada.classList.add('textoEmbaixo'); // a harpia e o personagem ficam visíveis no meio
        mostrarDestaque('', nomeDaMissao, 'Partindo...');
      }
      iconeGrande.hidden = true;
      pontoAnterior.copy(harpia.modelo.position);
      if (tempo < MOMENTO_DE_AGARRAR) {
        // Descendo até o personagem; perto dele, freia (peito para cima, batendo forte)
        const fracao = suavizar(tempo / MOMENTO_DE_AGARRAR);
        calcularPontoNaCurva(inicio, controleDaDescida, pontoDeAgarrar, fracao, harpia.modelo.position);
        const freando = fracao > 0.7;
        animarHarpiaVoando(harpia, tempo, 1, freando ? -0.35 : 0.35);
        // O personagem olha para cima, para a harpia chegando
        animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDoQuadro, 0);
        jogador.juntas.cabeca.rotation.x = -0.5 * fracao;
      } else {
        // Subindo com o personagem pendurado, cada vez mais rápido
        const fracao = limitar((tempo - MOMENTO_DE_AGARRAR) / (DURACAO_DA_HARPIA_LEVANDO - MOMENTO_DE_AGARRAR));
        calcularPontoNaCurva(pontoDeAgarrar, controleDaSubida, fim, Math.pow(fracao, 1.6), harpia.modelo.position);
        animarHarpiaVoando(harpia, tempo, 1, 0.25 + 0.3 * fracao);
        pendurarPersonagem(jogador, harpia, tempo, segundosDoQuadro);
        // A câmera vai erguendo o olhar atrás dos dois
        const peso = 0.8 * suavizar(limitar((tempo - MOMENTO_DE_AGARRAR) / 1.2));
        alvoDaCamera.copy(alvoDoComeco).lerp(harpia.modelo.position, peso);
        camera.lookAt(alvoDaCamera);
      }
      virarPara(harpia.modelo, harpia.modelo.position.x - pontoAnterior.x, harpia.modelo.position.z - pontoAnterior.z, Math.min(1, segundosDoQuadro * 8));
      if (!escureceu && tempo >= MOMENTO_DE_ESCURECER_NA_HARPIA) {
        escureceu = true;
        escurecer();
      }
    },
    terminar() {
      if (!escureceu) escurecer();
      devolverAoPoleiro(harpia);
      aoTerminar();
    },
  };
}

const DURACAO_DA_HARPIA_TRAZENDO = 3.6;
const MOMENTO_DE_SOLTAR = 2.0;
const MOMENTO_DE_ATERRISSAR = 2.25;
const DURACAO_DO_AGACHAMENTO = 0.6;

// A harpia chega do céu carregando o personagem e o solta em pontoDeChegada (os pés dele),
// virado para anguloNoFim. direcaoDeOndeVem: { x, z }, para onde fica o céu de onde ela vem.
// Depois ela sobe e vai embora (some) ou, se tiver poleiro, volta para ele. Sem texto na tela.
export function criarCenaDaHarpiaTrazendo({ harpia, jogador, cena, pontoDeChegada, anguloNoFim, direcaoDeOndeVem, aoTerminar }) {
  tirarDoPoleiro(harpia, cena);
  harpia.modelo.visible = true;
  const pontoDeSoltar = pontoDeChegada.clone();
  pontoDeSoltar.y += ALTURA_DO_PERSONAGEM_PENDURADO + 0.35;
  const inicio = pontoDeSoltar.clone();
  inicio.x += direcaoDeOndeVem.x * 12;
  inicio.z += direcaoDeOndeVem.z * 12;
  inicio.y += 9;
  const controleDaDescida = pontoDeSoltar.clone();
  controleDaDescida.x += direcaoDeOndeVem.x * 4;
  controleDaDescida.z += direcaoDeOndeVem.z * 4;
  controleDaDescida.y += 1;
  // Depois de soltar: volta ao poleiro ou sobe para o lado e some
  const destino = new THREE.Vector3();
  if (harpia.poleiro) {
    harpia.poleiro.pai.updateWorldMatrix(true, false);
    destino.copy(harpia.poleiro.posicao).applyMatrix4(harpia.poleiro.pai.matrixWorld);
  } else {
    destino.set(pontoDeSoltar.x - direcaoDeOndeVem.z * 12, pontoDeSoltar.y + 10, pontoDeSoltar.z + direcaoDeOndeVem.x * 12);
  }
  const controleDaSaida = pontoDeSoltar.clone().lerp(destino, 0.5);
  controleDaSaida.y = Math.max(pontoDeSoltar.y, destino.y) + 2.5;
  const alturaDeSoltar = pontoDeSoltar.y - ALTURA_DO_PERSONAGEM_PENDURADO;
  harpia.modelo.position.copy(inicio);
  harpia.modelo.rotation.y = Math.atan2(-direcaoDeOndeVem.x, -direcaoDeOndeVem.z);
  pendurarPersonagem(jogador, harpia, 0, 0);

  function colocarPersonagemNoChao() {
    jogador.modelo.position.copy(pontoDeChegada);
    if (jogador.sombra) jogador.sombra.visible = true;
    jogador.modelo.rotation.y = anguloNoFim;
    jogador.anguloDoCorpo = anguloNoFim;
  }

  return {
    duracao: DURACAO_DA_HARPIA_TRAZENDO,
    atualizar(tempo, segundosDoQuadro) {
      iconeGrande.hidden = true;
      textoDaCutscene.hidden = true;
      pontoAnterior.copy(harpia.modelo.position);
      if (tempo < MOMENTO_DE_SOLTAR) {
        // Descendo com o personagem; perto do chão, freia
        const fracao = 1 - Math.pow(1 - tempo / MOMENTO_DE_SOLTAR, 2);
        calcularPontoNaCurva(inicio, controleDaDescida, pontoDeSoltar, fracao, harpia.modelo.position);
        animarHarpiaVoando(harpia, tempo, fracao > 0.75 ? 1 : 0.5, fracao > 0.75 ? -0.35 : 0.3);
        pendurarPersonagem(jogador, harpia, tempo, segundosDoQuadro);
      } else {
        // Soltou: o personagem cai um pouquinho, aterrissa agachado e se levanta
        const desdeQueSoltou = tempo - MOMENTO_DE_SOLTAR;
        const quedaTotal = MOMENTO_DE_ATERRISSAR - MOMENTO_DE_SOLTAR;
        colocarPersonagemNoChao();
        animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDoQuadro, 0);
        if (tempo < MOMENTO_DE_ATERRISSAR) {
          const fracaoDaQueda = desdeQueSoltou / quedaTotal;
          jogador.modelo.position.y = alturaDeSoltar + (pontoDeChegada.y - alturaDeSoltar) * fracaoDaQueda * fracaoDaQueda;
          aplicarPoseNoAr(jogador.juntas, tempo, 1);
        } else {
          somarPoseAgachado(jogador.juntas, 1 - limitar((tempo - MOMENTO_DE_ATERRISSAR) / DURACAO_DO_AGACHAMENTO));
        }
        // A harpia sobe e vai para o destino
        const fracao = suavizar(limitar(desdeQueSoltou / (DURACAO_DA_HARPIA_TRAZENDO - MOMENTO_DE_SOLTAR)));
        calcularPontoNaCurva(pontoDeSoltar, controleDaSaida, destino, fracao, harpia.modelo.position);
        if (harpia.poleiro && fracao > 0.9) colocarPoseDePousada(harpia);
        else animarHarpiaVoando(harpia, tempo, 1, harpia.poleiro && fracao > 0.7 ? -0.35 : 0.4);
      }
      virarPara(harpia.modelo, harpia.modelo.position.x - pontoAnterior.x, harpia.modelo.position.z - pontoAnterior.z, Math.min(1, segundosDoQuadro * 8));
    },
    terminar() {
      colocarPersonagemNoChao();
      devolverAoPoleiro(harpia);
      aoTerminar();
    },
  };
}
