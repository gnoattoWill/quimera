// Cutscenes rápidas do HUB (GDD 7.1), cerca de 2 segundos cada. Um toque na tela pula para o fim.
// - comerEspeto: a câmera sai da mão com o espeto e mostra o personagem comendo o espeto todo de
//   uma vez ("Nham!" e os efeitos embaixo); depois ele dá um "toca aqui" no Cozinheiro;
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
import { animarHarpiaVoando, tirarDoPoleiro, devolverAoPoleiro, colocarPoseDePousada, colocarPernasAgarrando } from './harpia.js';
import { animarPersonagem, aplicarPoseCarregado, aplicarPoseNoAr, somarPoseAgachado, alcancarPontoNoTronco, levarPontoAteOTronco } from './animacaoDoPersonagem.js';
import { definirExpressao } from './personagem.js';
import { segurarEspeto, PONTO_DA_MAO_SEGURANDO, GIRO_DO_ESPETO_SEGURANDO } from './espeto.js';
import { assumirPosicaoDaCamera } from './camera.js';

const camada = document.getElementById('camadaDaCutscene');
const iconeGrande = document.getElementById('iconeDaCutscene');
const textoDaCutscene = document.getElementById('textoDaCutscene');
const detalheDaCutscene = document.getElementById('detalheDaCutscene');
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
  const temIcone = Boolean(icone); // sem ícone: só o texto (cutscene do Cozinheiro)
  textoDaCutscene.textContent = texto;
  detalheDaCutscene.textContent = detalhe;
  iconeGrande.hidden = !temIcone;
  textoDaCutscene.hidden = false;
  detalheDaCutscene.hidden = !detalhe;
  reiniciarAnimacao(iconeGrande, 'pulando');
  reiniciarAnimacao(textoDaCutscene, 'pulando');
}

function limparCamada() {
  iconeGrande.hidden = true;
  textoDaCutscene.hidden = true;
  detalheDaCutscene.hidden = true;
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

// Comer o espeto (versão 0.20.55; refeita na 0.20.56 e na 0.20.57, decisões do dono).
// Tudo em terceira pessoa: a câmera sai de cima do ombro (montando) e gira para a FRENTE do
// personagem, que se vira um pouco para ela; ele põe o espeto deitado na boca e PUXA rápido,
// e os pedaços somem na boca um a um. Depois a câmera vira de perfil para o toca aqui
// esticado com o Cozinheiro. No fim ele volta andando ao meio do lugar (tela do HUB).
// Tempos em segundos desde o começo:
const DURACAO_DA_VIRADA_PARA_A_FRENTE = 0.6; // câmera e corpo viram; o espeto vai até a boca
const COMECO_DA_PUXADA = 0.7;
const FIM_DA_PUXADA = 1.0; // a puxada é rápida
const MOMENTO_DE_SUMIR_A_VARETA = 1.3; // a vareta vazia some e o braço desce
const FIM_DA_MASTIGADA = 2.0;
const COMECO_DO_TOCA_AQUI = 2.1; // os dois esticam a mão direita
const MOMENTO_DO_TAPA = 2.55;
const FIM_DO_TOCA_AQUI = 3.3;
const DURACAO_DO_ESPETO = 3.9;
// Câmera de frente: na diagonal pequena (o Cozinheiro, na frente dele, fica fora do quadro)
const ANGULO_DA_CAMERA_DE_FRENTE = 0.5; // radianos, a partir da frente do personagem
const DISTANCIA_DA_CAMERA_DE_FRENTE = 1.7; // a cabeça é grande: mais perto ela não cabe na largura da tela
const ALTURA_DA_CAMERA_DE_FRENTE = 1.5;
const ALTURA_DO_OLHAR_DE_FRENTE = 1.3;
// Câmera do toca aqui: de perfil, mirando um pouco à frente do personagem (onde as mãos batem)
const DISTANCIA_DA_CAMERA_DO_TOCA_AQUI = 2.2;
const ALTURA_DA_CAMERA_DO_TOCA_AQUI = 1.3;
const ALTURA_DO_OLHAR_DO_TOCA_AQUI = 1.1; // as mãos batem nessa altura: ficam no meio da tela, acima do texto
const MIRA_A_FRENTE_NO_TOCA_AQUI = 0.45;
const DURACAO_DA_VIRADA_DA_CAMERA = 0.4;
// Puxada: o espeto fica deitado na frente da boca, apontando para a direita do personagem, e
// a mão vai da boca para a esquerda (DIRECAO_DA_PUXADA, no tronco); cada pedaço que passa pela
// boca some
const DIRECAO_DA_PUXADA = new THREE.Vector3(1, -0.35, 0.25).normalize();
const PUXADA_NO_COMECO = 0.08; // metros entre a boca e a mão
const PUXADA_NO_FIM = 0.72;
const GIRO_DO_ESPETO_NA_BOCA = new THREE.Euler(0, -0.25, Math.PI / 2 + 0.35); // deitado, ponta para a direita
const PONTO_DA_MAO_DESCANSANDO = new THREE.Vector3(0.32, 0.12, 0.12); // depois de comer, mão baixa
// Toca aqui esticado (valores medidos no jogo para as mãos se tocarem a DISTANCIA_ATE_O_COZINHEIRO):
// o corpo gira de lado, levando o ombro direito à frente, e o tronco inclina só um pouco.
// Versão 0.20.61 (decisão do dono: batia no antebraço): braço erguido e as mãos param a ~22 cm
// uma da outra (de encaixe a encaixe), palma com palma, em vez de passarem uma pela outra
const INCLINACAO_DO_TRONCO_NO_TOCA_AQUI = 0.15;
const GIRO_DO_CORPO_NO_TOCA_AQUI = 1.15; // era 0,9
const ERGUIDA_DO_BRACO_NO_TOCA_AQUI = -2.75; // era -1,9 (braço reto para a frente)
const ABERTURA_DO_BRACO_NO_TOCA_AQUI = -0.35; // era -0,3

const cameraNoComeco = new THREE.Vector3();
const alvoNoComeco = new THREE.Vector3();
const posicaoDaCameraDeFrente = new THREE.Vector3();
const alvoDaCameraDeFrente = new THREE.Vector3();
const posicaoDaCameraDoTocaAqui = new THREE.Vector3();
const alvoDaCameraDoTocaAqui = new THREE.Vector3();
const alvoDaCamera = new THREE.Vector3();
const pontoDaBoca = new THREE.Vector3();
const pontoDoPedaco = new THREE.Vector3();
const pontoDaMao = new THREE.Vector3();
const pontoDoTapa = new THREE.Vector3();
const pontoDaOutraMao = new THREE.Vector3();
const direcaoDaCamera = new THREE.Vector3();
const frenteDoPersonagem = new THREE.Vector3();
const esquerdaDoPersonagem = new THREE.Vector3();
const giroDoEspeto = new THREE.Euler();
const BOCA_NA_CABECA = new THREE.Vector3(0, 0.05, 0.35); // a boca, no espaço da cabeça

// Toca aqui esticado: braço direito erguido para a frente e para o alto, tronco inclinado e o
// corpo girado (anguloDoCorpo = para onde ele olha parado)
function aplicarPoseTocaAqui(partes, modelo, anguloDoCorpo, subida) {
  partes.ombroDireito.rotation.set(ERGUIDA_DO_BRACO_NO_TOCA_AQUI * subida, 0, ABERTURA_DO_BRACO_NO_TOCA_AQUI * subida);
  partes.cotoveloDireito.rotation.set(0, 0, 0);
  partes.tronco.rotation.x = INCLINACAO_DO_TRONCO_NO_TOCA_AQUI * subida;
  partes.cabeca.rotation.x = -0.25 * subida; // olha para a mão do outro
  modelo.rotation.y = anguloDoCorpo + GIRO_DO_CORPO_NO_TOCA_AQUI * subida;
}

// Sobe 0 → 1, fica, desce 1 → 0 dentro da janela [comeco, fim]
function medirSubidaDoTocaAqui(tempo) {
  if (tempo <= COMECO_DO_TOCA_AQUI || tempo >= FIM_DO_TOCA_AQUI) return 0;
  if (tempo < MOMENTO_DO_TAPA) return suavizar((tempo - COMECO_DO_TOCA_AQUI) / (MOMENTO_DO_TAPA - COMECO_DO_TOCA_AQUI));
  const descida = (tempo - MOMENTO_DO_TAPA - 0.25) / (FIM_DO_TOCA_AQUI - MOMENTO_DO_TAPA - 0.25);
  return 1 - suavizar(limitar(descida));
}

// Mistura dois giros (Euler) do espeto: a = 0 → de, a = 1 → para
function misturarGiros(de, para, a, resultado) {
  resultado.set(de.x + (para.x - de.x) * a, de.y + (para.y - de.y) * a, de.z + (para.z - de.z) * a);
  return resultado;
}

// cozinheiro: o NPC; vista: a vista do espeto (espeto.js), com o espeto já na mão do personagem.
// textoDosEfeitos: ex.: "Vida +60   Dano +25%".
export function criarCenaDeComerEspeto({ cozinheiro, jogador, camera, vista, idsDosIngredientes, textoDosEfeitos, aoTerminar }) {
  let comecou = false;
  let mostrouONham = false;
  let deuOTapa = false;
  let anguloDoCozinheiro = 0;
  let bocaAberta = false;
  const espeto = vista.espeto;

  function comecar() {
    comecou = true;
    vista.esconderOsToques();
    // Ele já está (ou termina de chegar) na frente do Cozinheiro, de frente para ele
    jogador.modelo.position.copy(vista.posicaoDoPersonagem);
    jogador.modelo.rotation.y = vista.obterAnguloDoPersonagem();
    espeto.mostrarPedacos(idsDosIngredientes, false);
    anguloDoCozinheiro = cozinheiro.modelo.rotation.y;
    // Frente e esquerda do personagem (ele olha para +z do modelo; a esquerda é +x)
    const angulo = vista.obterAnguloDoPersonagem();
    frenteDoPersonagem.set(Math.sin(angulo), 0, Math.cos(angulo));
    esquerdaDoPersonagem.set(Math.cos(angulo), 0, -Math.sin(angulo));
    const posicao = jogador.modelo.position;
    // De frente: na diagonal pequena, do lado esquerdo (para onde ele se vira)
    posicaoDaCameraDeFrente.copy(posicao)
      .addScaledVector(frenteDoPersonagem, Math.cos(ANGULO_DA_CAMERA_DE_FRENTE) * DISTANCIA_DA_CAMERA_DE_FRENTE)
      .addScaledVector(esquerdaDoPersonagem, Math.sin(ANGULO_DA_CAMERA_DE_FRENTE) * DISTANCIA_DA_CAMERA_DE_FRENTE);
    posicaoDaCameraDeFrente.y = ALTURA_DA_CAMERA_DE_FRENTE;
    alvoDaCameraDeFrente.set(posicao.x, ALTURA_DO_OLHAR_DE_FRENTE, posicao.z);
    // Toca aqui: de perfil, do lado esquerdo, mirando onde as mãos se encontram
    alvoDaCameraDoTocaAqui.copy(posicao).addScaledVector(frenteDoPersonagem, MIRA_A_FRENTE_NO_TOCA_AQUI);
    alvoDaCameraDoTocaAqui.y = ALTURA_DO_OLHAR_DO_TOCA_AQUI;
    posicaoDaCameraDoTocaAqui.copy(alvoDaCameraDoTocaAqui).addScaledVector(esquerdaDoPersonagem, DISTANCIA_DA_CAMERA_DO_TOCA_AQUI);
    posicaoDaCameraDoTocaAqui.y = ALTURA_DA_CAMERA_DO_TOCA_AQUI;
    cameraNoComeco.copy(camera.position);
    camera.getWorldDirection(direcaoDaCamera);
    alvoNoComeco.copy(camera.position).addScaledVector(direcaoDaCamera, cameraNoComeco.distanceTo(alvoDaCameraDeFrente));
  }

  function terminarACena() {
    if (!comecou) return;
    // Ele fica onde está: a tela do HUB faz ele voltar andando ao meio do lugar
    jogador.modelo.rotation.y = vista.obterAnguloDoPersonagem();
    jogador.anguloDoCorpo = jogador.modelo.rotation.y;
    definirExpressao(jogador.juntas.rosto, 'normal');
    // Os dois voltam ao normal (a animação de parado segue daqui)
    aplicarPoseTocaAqui(cozinheiro.partes, cozinheiro.modelo, anguloDoCozinheiro, 0);
    jogador.juntas.tronco.rotation.x = 0;
    // A câmera volta para o lugar de sempre a partir daqui, deslizando
    assumirPosicaoDaCamera(camera, alvoDaCameraDoTocaAqui);
  }

  return {
    duracao: DURACAO_DO_ESPETO,
    atualizar(tempo) {
      if (window.depuracaoDoEspeto) Object.assign(window.depuracaoDoEspeto, { tempoDaCena: tempo, camera });
      if (!comecou) comecar();
      const partes = jogador.juntas;
      const suporte = vista.obterSuporte();

      // Câmera: de cima do ombro para a frente dele; no toca aqui, vira de perfil
      const virada = suavizar(limitar(tempo / DURACAO_DA_VIRADA_PARA_A_FRENTE));
      const viradaDoTocaAqui = suavizar(limitar((tempo - COMECO_DO_TOCA_AQUI + 0.2) / DURACAO_DA_VIRADA_DA_CAMERA));
      if (viradaDoTocaAqui > 0) {
        camera.position.lerpVectors(posicaoDaCameraDeFrente, posicaoDaCameraDoTocaAqui, viradaDoTocaAqui);
        alvoDaCamera.lerpVectors(alvoDaCameraDeFrente, alvoDaCameraDoTocaAqui, viradaDoTocaAqui);
      } else {
        camera.position.lerpVectors(cameraNoComeco, posicaoDaCameraDeFrente, virada);
        alvoDaCamera.lerpVectors(alvoNoComeco, alvoDaCameraDeFrente, virada);
      }
      camera.lookAt(alvoDaCamera);
      if (camera.view?.enabled) {
        camera.clearViewOffset();
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
      }

      // O corpo vira para a câmera enquanto come e volta para o Cozinheiro antes do toca aqui
      const virandoParaACamera = virada * (1 - suavizar(limitar((tempo - FIM_DA_MASTIGADA + 0.3) / 0.4)));
      jogador.modelo.rotation.y = vista.obterAnguloDoPersonagem() + ANGULO_DA_CAMERA_DE_FRENTE * virandoParaACamera;

      // Espeto: da mão em pé até deitado na boca; puxa rápido; a vareta some e a mão desce
      if (tempo < MOMENTO_DE_SUMIR_A_VARETA) {
        partes.cabeca.updateMatrix();
        levarPontoAteOTronco(partes, partes.cabeca, pontoDaBoca.copy(BOCA_NA_CABECA));
        const puxada = suavizar(limitar((tempo - COMECO_DA_PUXADA) / (FIM_DA_PUXADA - COMECO_DA_PUXADA)));
        pontoDaMao.copy(pontoDaBoca).addScaledVector(DIRECAO_DA_PUXADA, PUXADA_NO_COMECO + (PUXADA_NO_FIM - PUXADA_NO_COMECO) * puxada);
        const indoParaABoca = suavizar(limitar(tempo / DURACAO_DA_VIRADA_PARA_A_FRENTE));
        pontoDaMao.lerpVectors(PONTO_DA_MAO_SEGURANDO, pontoDaMao, indoParaABoca);
        segurarEspeto(partes, suporte, pontoDaMao, misturarGiros(GIRO_DO_ESPETO_SEGURANDO, GIRO_DO_ESPETO_NA_BOCA, indoParaABoca, giroDoEspeto));
        // Pedaço que passou da boca (no sentido da puxada) foi comido
        espeto.encaixes.forEach((encaixe, indice) => {
          if (!encaixe.visible || !encaixe.userData.idDoIngrediente) return;
          levarPontoAteOTronco(partes, encaixe, pontoDoPedaco.set(0, 0, 0));
          if (pontoDoPedaco.sub(pontoDaBoca).dot(DIRECAO_DA_PUXADA) > -0.02 && tempo > COMECO_DA_PUXADA) espeto.esconderPedaco(indice);
        });
      } else {
        espeto.grupo.visible = false;
        const descida = suavizar(limitar((tempo - MOMENTO_DE_SUMIR_A_VARETA) / 0.4));
        if (tempo < COMECO_DO_TOCA_AQUI) {
          levarPontoAteOTronco(partes, partes.cabeca, pontoDaBoca.copy(BOCA_NA_CABECA));
          pontoDaMao.copy(pontoDaBoca).addScaledVector(DIRECAO_DA_PUXADA, PUXADA_NO_FIM);
          pontoDaMao.lerp(PONTO_DA_MAO_DESCANSANDO, descida);
          alcancarPontoNoTronco(partes, 'esquerda', pontoDaMao, 1 - descida * 0.5);
        }
      }
      // Boca: aberta na puxada, depois mastiga (abre e fecha rápido)
      const mastigando = tempo >= FIM_DA_PUXADA && tempo < FIM_DA_MASTIGADA;
      const deveAbrir = tempo < COMECO_DO_TOCA_AQUI && ((tempo >= COMECO_DA_PUXADA - 0.15 && tempo < FIM_DA_PUXADA) || (mastigando && Math.sin(tempo * 30) > 0));
      if (deveAbrir !== bocaAberta) {
        bocaAberta = deveAbrir;
        definirExpressao(partes.rosto, bocaAberta ? 'bocaAberta' : 'normal');
      }
      if (!mostrouONham && tempo >= FIM_DA_PUXADA) {
        mostrouONham = true;
        camada.classList.add('textoEmbaixo'); // o rosto fica visível no meio
        mostrarDestaque('', 'Nham!', textoDosEfeitos);
      }

      // Toca aqui esticado: os dois giram de lado e esticam a mão direita; no tapa, um clarão
      // entre as mãos e um tremor
      const subida = medirSubidaDoTocaAqui(tempo);
      if (subida > 0) {
        aplicarPoseTocaAqui(partes, jogador.modelo, vista.obterAnguloDoPersonagem(), subida);
        aplicarPoseTocaAqui(cozinheiro.partes, cozinheiro.modelo, anguloDoCozinheiro, subida);
      }
      if (!deuOTapa && tempo >= MOMENTO_DO_TAPA) {
        deuOTapa = true;
        partes.encaixeDaMaoDireita.getWorldPosition(pontoDoTapa);
        cozinheiro.partes.encaixeDaMaoDireita.getWorldPosition(pontoDaOutraMao);
        pontoDoTapa.add(pontoDaOutraMao).multiplyScalar(0.5).project(camera);
        faiscas.style.setProperty('--xDaFaisca', ((pontoDoTapa.x * 0.5 + 0.5) * 100).toFixed(1) + '%');
        faiscas.style.setProperty('--yDaFaisca', ((-pontoDoTapa.y * 0.5 + 0.5) * 100).toFixed(1) + '%');
        reiniciarAnimacao(faiscas, 'brilhando');
      }
      if (deuOTapa && tempo < MOMENTO_DO_TAPA + 0.12) camera.position.y += 0.03 * Math.sin(tempo * 90);
    },
    terminar() {
      terminarACena();
      faiscas.style.removeProperty('--xDaFaisca');
      faiscas.style.removeProperty('--yDaFaisca');
      aoTerminar();
    },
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
// (os pés dela ficam logo acima dos ombros dele, e as garras fecham em volta)
const ALTURA_DO_PERSONAGEM_PENDURADO = 1.05;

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
  colocarPernasAgarrando(harpia, true);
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
        colocarPernasAgarrando(harpia, false); // as garras abrem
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
