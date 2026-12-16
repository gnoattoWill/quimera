// Espeto do Cozinheiro (versão 0.20.55, decisão do dono; GDD 10.2). O restaurante virou de
// espetinhos. Em "Montar espeto" (terceira pessoa desde a 0.20.57, decisão do dono) o
// personagem vai até a frente do Cozinheiro e a câmera fica por cima do ombro esquerdo,
// mostrando a mão dele segurando o espeto do lado esquerdo da tela (as opções ficam do lado
// direito). Cada ingrediente escolhido entra no espeto já assado; tocar num pedaço tira ele.
// A cutscene de comer (cutscenes.js) usa o mesmo espeto, na mesma mão.
//
// - criarModeloDoEspeto: a vareta com 3 encaixes para os pedaços (um por ingrediente);
// - segurarEspeto: a mão esquerda do corpo segura o espeto (cinemática inversa);
// - criarVistaDoEspeto: o espeto na mão, a câmera e os toques nos pedaços.
import * as THREE from 'three';
import { criarModeloDoItem } from './modelosDosItens.js';
import { obterMaterial, adicionarPecaComContorno, METADE_DO_ANTEBRACO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { alcancarPontoNoTronco, levarPontoAteOTronco } from './animacaoDoPersonagem.js';
import { criarPecaPorAneis, anelRedondo } from './geometriaFacetada.js';

// ---------- Modelo do espeto ----------

const COMPRIMENTO_DA_VARETA = 0.84; // metros, do cabo até a ponta
const COR_DA_VARETA = 0xd0a870;
// Onde fica cada pedaço na vareta (a partir do cabo): o primeiro escolhido fica perto da mão
export const ALTURAS_DOS_PEDACOS = [0.3, 0.49, 0.68]; // pedaços maiores na 0.20.57
const TAMANHO_DO_PEDACO = 0.19; // maior medida de cada pedaço, em metros (0.13 até a 0.20.56)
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

// ---------- Espeto na mão do corpo (terceira pessoa) ----------
//
// O espeto não fica preso na mão: fica num suporte dentro do TRONCO, e o braço esquerdo vai
// até ele (alcancarPontoNoTronco). Assim a cutscene escolhe para onde a vareta aponta (em pé
// para montar, deitada na frente da boca para comer) e a mão sempre acompanha.

// Pontos no espaço do tronco (x = esquerda do personagem, y = para cima, z = para a frente)
export const PONTO_DA_MAO_SEGURANDO = new THREE.Vector3(0.42, 0.66, 0.24); // erguido na frente do ombro esquerdo, mostrando o espeto
export const GIRO_DO_ESPETO_SEGURANDO = new THREE.Euler(0.2, 0, -0.3); // em pé, um pouco para a frente e para fora
const PARTE_DO_CABO_ABAIXO_DA_MAO = 0.1; // metros da vareta que ficam abaixo do punho
const pontoDaPegada = new THREE.Vector3();

// Cria o suporte do espeto no tronco do personagem (chame de novo se o corpo for refeito)
export function criarSuporteDoEspeto(partes, espeto) {
  const suporte = new THREE.Group();
  espeto.grupo.position.y = -PARTE_DO_CABO_ABAIXO_DA_MAO;
  suporte.add(espeto.grupo);
  partes.tronco.add(suporte);
  return suporte;
}

// Pose: a mão esquerda vai até pontoDaMao (tronco) e o espeto fica no punho, virado com giro.
// Chamar depois da animação do corpo (respirar, andar), que mexe nos braços.
export function segurarEspeto(partes, suporte, pontoDaMao, giro) {
  alcancarPontoNoTronco(partes, 'esquerda', pontoDaMao, 1);
  // Onde o punho ficou de verdade (o braço pode não alcançar o ponto inteiro)
  pontoDaPegada.set(0, -METADE_DO_ANTEBRACO - 0.09, 0);
  levarPontoAteOTronco(partes, partes.encaixeDaMaoEsquerda, pontoDaPegada);
  suporte.position.copy(pontoDaPegada);
  suporte.rotation.copy(giro);
}

// ---------- Montar espeto em terceira pessoa ----------

// O personagem fica a essa distância do Cozinheiro, de frente para ele
export const DISTANCIA_ATE_O_COZINHEIRO = 1.2; // afastados: o toca aqui é de braço esticado (0.20.56)
// Câmera atrás do espeto (um pouco à esquerda), olhando a mão que segura (versão 0.20.57). Medida a
// partir do espeto: o Cozinheiro fica à direita, embaixo das opções, e não tampa os pedaços
const CAMERA_PARA_A_ESQUERDA = 0.3; // metros, para o lado esquerdo do personagem
const CAMERA_PARA_TRAS = 1.35;
const CAMERA_ACIMA_DO_ESPETO = -0.2; // um pouco abaixo: o espeto aparece contra o céu
const ESPETO_PARA_A_ESQUERDA_NA_TELA = 0.26; // metros: a câmera mira à direita do espeto, que fica à esquerda da tela
const TAMANHO_DO_TOQUE = 72; // pixels: área de toque de cada pedaço (no mínimo 48)

const pontoNaTela = new THREE.Vector3();
const frenteAteOCozinheiro = new THREE.Vector3();
const meioDoEspeto = new THREE.Vector3();
const frenteDoPersonagem = new THREE.Vector3();
const esquerdaDoPersonagem = new THREE.Vector3();
const direitaDaCamera = new THREE.Vector3();
const PARA_CIMA = new THREE.Vector3(0, 1, 0);

// aoTocarNoPedaco(indice): o jogador tocou num pedaço do espeto.
export function criarVistaDoEspeto({ aoTocarNoPedaco }) {
  const espeto = criarModeloDoEspeto({ usarCurvatura: true });
  let suporte = null;
  let partesComSuporte = null;
  let estaAberta = false;
  let jogadorDaVista = null;
  const posicaoDoPersonagem = new THREE.Vector3();
  let anguloDoPersonagem = 0;
  let armasEscondidas = []; // os facões saem das mãos enquanto ele segura o espeto
  // Versão 0.20.61 (pedido do dono): montando o espeto só aparecem a mão e o antebraço que
  // seguram o espeto; o resto do corpo (ombro) e o Cozinheiro somem até a cutscene de comer
  const pecasDoCorpoEscondidas = [];
  let cozinheiroDaVista = null;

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

  // O suporte fica no tronco do corpo atual (o corpo é refeito quando troca de arma)
  function prenderNoCorpo(jogador) {
    if (partesComSuporte === jogador.juntas && suporte) return;
    suporte?.removeFromParent();
    suporte = criarSuporteDoEspeto(jogador.juntas, espeto);
    partesComSuporte = jogador.juntas;
  }

  // Esconde as peças do corpo fora do antebraço esquerdo (a mão do espeto) e fora do espeto
  function esconderOCorpoMenosAMao(jogador) {
    const antebraco = jogador.juntas.cotoveloEsquerdo;
    jogador.modelo.traverse((objeto) => {
      if (!objeto.isMesh || !objeto.visible) return;
      for (let pai = objeto; pai; pai = pai.parent) {
        if (pai === antebraco || pai === suporte) return;
      }
      objeto.visible = false;
      pecasDoCorpoEscondidas.push(objeto);
    });
  }

  // Corpo inteiro e Cozinheiro de volta (cutscene de comer ou Voltar)
  function mostrarOCorpoEOCozinheiro() {
    for (const peca of pecasDoCorpoEscondidas) peca.visible = true;
    pecasDoCorpoEscondidas.length = 0;
    if (cozinheiroDaVista) cozinheiroDaVista.modelo.visible = true;
    cozinheiroDaVista = null;
  }

  return {
    estaAberta: () => estaAberta,
    espeto,
    obterSuporte: () => suporte,
    posicaoDoPersonagem,
    obterAnguloDoPersonagem: () => anguloDoPersonagem,

    // Abre a vista: o espeto aparece na mão e o personagem vai (andando, pela tela do HUB)
    // até a frente do Cozinheiro
    abrir(cozinheiro, jogador, idsNoEspeto) {
      estaAberta = true;
      jogadorDaVista = jogador;
      prenderNoCorpo(jogador);
      armasEscondidas = [];
      jogador.modelo.traverse((objeto) => {
        if (objeto.userData.ehArma && objeto.visible) {
          objeto.visible = false;
          armasEscondidas.push(objeto);
        }
      });
      suporte.visible = true;
      espeto.grupo.visible = true;
      mostrarOCorpoEOCozinheiro(); // por garantia, se abrir duas vezes seguidas
      esconderOCorpoMenosAMao(jogador);
      cozinheiroDaVista = cozinheiro;
      cozinheiro.modelo.visible = false;
      espeto.mostrarPedacos(idsNoEspeto, false);
      // Do Cozinheiro para o centro do HUB (de onde o personagem vem), no chão
      const posicaoDoCozinheiro = cozinheiro.modelo.position;
      frenteAteOCozinheiro.set(-posicaoDoCozinheiro.x, 0, -posicaoDoCozinheiro.z).normalize();
      posicaoDoPersonagem.copy(posicaoDoCozinheiro).addScaledVector(frenteAteOCozinheiro, DISTANCIA_ATE_O_COZINHEIRO);
      posicaoDoPersonagem.y = 0;
      anguloDoPersonagem = Math.atan2(-frenteAteOCozinheiro.x, -frenteAteOCozinheiro.z);
      if (location.search.includes('depurar')) window.depuracaoDoEspeto = { jogador, cozinheiro, posicaoDoPersonagem, espeto };
      toques.hidden = false;
    },

    mostrarPedacos(idsNoEspeto) {
      espeto.mostrarPedacos(idsNoEspeto);
    },

    // A cutscene de comer começa: os toques somem (o espeto continua na mão) e o corpo inteiro
    // e o Cozinheiro voltam (a câmera vira para o personagem de frente)
    esconderOsToques() {
      toques.hidden = true;
      mostrarOCorpoEOCozinheiro();
    },

    // Fecha a vista (Voltar): o espeto some da mão
    fechar() {
      estaAberta = false;
      toques.hidden = true;
      if (suporte) suporte.visible = false;
      for (const arma of armasEscondidas) arma.visible = true;
      armasEscondidas = [];
      mostrarOCorpoEOCozinheiro();
    },

    // Câmera atrás e à esquerda da mão, com o espeto do lado esquerdo da tela
    obterPontoDeVista(posicao, alvo) {
      frenteDoPersonagem.set(Math.sin(anguloDoPersonagem), 0, Math.cos(anguloDoPersonagem));
      esquerdaDoPersonagem.set(Math.cos(anguloDoPersonagem), 0, -Math.sin(anguloDoPersonagem));
      espeto.encaixes[1].getWorldPosition(meioDoEspeto);
      posicao.copy(meioDoEspeto)
        .addScaledVector(esquerdaDoPersonagem, CAMERA_PARA_A_ESQUERDA)
        .addScaledVector(frenteDoPersonagem, -CAMERA_PARA_TRAS);
      posicao.y = meioDoEspeto.y + CAMERA_ACIMA_DO_ESPETO;
      direitaDaCamera.subVectors(meioDoEspeto, posicao).cross(PARA_CIMA).setY(0).normalize();
      alvo.copy(meioDoEspeto).addScaledVector(direitaDaCamera, ESPETO_PARA_A_ESQUERDA_NA_TELA);
    },

    // Depois da animação do corpo: a mão segura o espeto em pé; os toques seguem os pedaços
    atualizar(camera, segundos) {
      if (!estaAberta) return;
      segurarEspeto(jogadorDaVista.juntas, suporte, PONTO_DA_MAO_SEGURANDO, GIRO_DO_ESPETO_SEGURANDO);
      if (window.depuracaoDoEspeto) window.depuracaoDoEspeto.camera = camera;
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
