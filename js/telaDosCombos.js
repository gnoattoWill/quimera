// Visualizador dos combos: abre com index.html?visualizar=combos.
// Mostra o personagem com as armas escolhidas e um botão para cada combo da lista da arma.
// O botão manda as entradas (F = golpe fraco, S = golpe forte) para o MESMO motor de combate
// da missão (combate.js): a próxima entrada vai durante o golpe e fica guardada, como um
// jogador tocando rápido. Assim o que aparece aqui é exatamente o que acontece no jogo.
// "Lento" deixa tudo 4 vezes mais devagar; "Repetir" toca o último combo de novo sozinho.
// "No ar" mostra a lista do ar: o personagem flutua parado (sem mapa não há gravidade de verdade)
// e só desce nos golpes com queda (Cruz descendente).
import * as THREE from 'three';
import { montarPersonagem } from './personagem.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';
import { APARENCIA_PADRAO, clonarAparencia } from './aparencia.js';
import { equiparArmasNoModelo, obterListaDeCombos } from './armas.js';
import { criarRastrosDaArma, atualizarRastrosDaArma } from './rastroDaArma.js';
import {
  criarEstadoDeCombate, equiparArmasNoCombate, atualizarCombate, tentarAtacar, tentarAtaquePesado,
} from './combate.js';

const VELOCIDADE_LENTA = 0.25;
const ESPERA_PARA_REPETIR = 0.8; // segundos parado antes de repetir o combo
const ALTURA_NO_AR = 1.4; // metros acima do chão no modo "No ar"
const LIMITE_DO_PALCO = 40; // metros: o personagem anda um pouco a cada golpe
const SEM_OBSTACULOS = [];
const PASSO_PARA_A_FRENTE = { frente: 1, lado: 0 };
// Conjuntos de armas para escolher (o mesmo objeto nas duas mãos = arma de 2 mãos)
const ESPADAO = { id: 3, tipo: 'espadao', raridade: 'comum', nivel: 0 };
const CONJUNTOS_DE_ARMAS = [
  { nome: 'Facões', direita: { id: 1, tipo: 'facao', raridade: 'comum', nivel: 0 }, esquerda: { id: 2, tipo: 'facao', raridade: 'comum', nivel: 0 } },
  { nome: 'Espadão', direita: ESPADAO, esquerda: ESPADAO },
  { nome: 'Martelo', direita: { id: 4, tipo: 'marteloFerradura', raridade: 'comum', nivel: 0 }, esquerda: { id: 5, tipo: 'facao', raridade: 'comum', nivel: 0 } },
];

export function criarTelaDosCombos() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x24183a);
  cena.add(new THREE.HemisphereLight(0xc8b8ff, 0x3a2a1a, 1.6));
  const luzPrincipal = new THREE.DirectionalLight(0xfff0dd, 2.2);
  luzPrincipal.position.set(2, 4, 3);
  cena.add(luzPrincipal);
  const chao = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24), new THREE.MeshLambertMaterial({ color: 0x3a2c50 }));
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);

  // Um "jogador" só com o que o motor de combate usa (sem mapa, sem colisão)
  const modelo = new THREE.Group();
  const partesDoCorpo = new THREE.Group();
  modelo.add(partesDoCorpo);
  cena.add(modelo);
  const rastrosDaArma = criarRastrosDaArma(); // rastro da lâmina no golpe
  cena.add(rastrosDaArma.grupo);
  const jogador = {
    modelo, partesDoCorpo, juntas: null, estadoDaAnimacao: criarEstadoDaAnimacao(),
    anguloDoCorpo: Math.PI * 0.75, velocidadeDeGiro: 0,
    escalada: { impulsoX: 0, impulsoZ: 0 }, // o mergulho zera o impulso do pulo da parede
  };
  modelo.rotation.y = jogador.anguloDoCorpo;
  const combate = criarEstadoDeCombate();
  combate.aoImpactar = () => {};
  // Ar de mentira para o motor de combate (ver estaNoArNoCombate em combate.js)
  let estaNoModoAr = false;
  const simulacaoDoAr = {
    altura: 0, velocidadeDaQueda: 0,
    estaNoAr: () => simulacaoDoAr.altura > 0,
    cair: (velocidade) => { simulacaoDoAr.velocidadeDaQueda = velocidade; },
  };
  combate.simulacaoDoAr = simulacaoDoAr;

  // Interface (mesmo estilo do visualizador de animações)
  const interfaceDosCombos = document.createElement('div');
  interfaceDosCombos.id = 'interfaceDasAnimacoes';
  interfaceDosCombos.hidden = true;
  const titulo = document.createElement('div');
  titulo.className = 'tituloDasAnimacoes';
  titulo.textContent = 'Combos';
  const informacao = document.createElement('div');
  informacao.className = 'informacaoDasAnimacoes';
  const informacaoDoGolpe = document.createElement('div');
  informacaoDoGolpe.className = 'informacaoDasAnimacoes';
  const botoes = document.createElement('div');
  botoes.className = 'botoesDoVisualizador';
  interfaceDosCombos.append(titulo, informacao, informacaoDoGolpe, botoes);
  document.body.append(interfaceDosCombos);

  let indiceDoConjunto = 0;
  let velocidade = 1;
  let estaRepetindo = false;
  let comboTocando = null; // passo (linha de COMBOS) que está tocando
  let entradasQueFaltam = []; // F/S que ainda vão ser mandados
  let tempoParado = 0;
  let botoesDosCombos = [];

  function criarBotao(texto, aoTocar) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = texto;
    botao.addEventListener('click', aoTocar);
    botoes.append(botao);
    return botao;
  }

  // Botões fixos: trocar de arma, câmera lenta, repetir
  function montarBotoes() {
    botoes.replaceChildren();
    criarBotao('Arma ›', () => escolherConjunto(indiceDoConjunto + 1));
    const botaoLento = criarBotao(velocidade < 1 ? 'Normal' : 'Lento', () => {
      velocidade = velocidade < 1 ? 1 : VELOCIDADE_LENTA;
      botaoLento.textContent = velocidade < 1 ? 'Normal' : 'Lento';
      botaoLento.classList.toggle('botaoEscolhido', velocidade < 1);
    });
    botaoLento.classList.toggle('botaoEscolhido', velocidade < 1);
    const botaoRepetir = criarBotao('Repetir', () => {
      estaRepetindo = !estaRepetindo;
      botaoRepetir.classList.toggle('botaoEscolhido', estaRepetindo);
    });
    botaoRepetir.classList.toggle('botaoEscolhido', estaRepetindo);
    const botaoAr = criarBotao(estaNoModoAr ? 'No chão' : 'No ar', () => {
      estaNoModoAr = !estaNoModoAr;
      montarBotoes();
      voltarAoComeco();
    });
    botaoAr.classList.toggle('botaoEscolhido', estaNoModoAr);
    criarBotao('Frente', () => {
      jogador.anguloDoCorpo = jogador.anguloDoCorpo === 0 ? Math.PI * 0.75 : 0;
      modelo.rotation.y = jogador.anguloDoCorpo;
    });
    // Um botão para cada combo da lista da mão direita (só os que levam a um passo novo)
    const lista = obterListaDeCombos(CONJUNTOS_DE_ARMAS[indiceDoConjunto].direita, estaNoModoAr);
    botoesDosCombos = lista.map((passo) => {
      const botao = criarBotao(passo.sequencia.split('').join(' '), () => tocarCombo(passo));
      botao.title = passo.nome;
      return { botao, passo };
    });
  }

  function escolherConjunto(indice) {
    indiceDoConjunto = (indice + CONJUNTOS_DE_ARMAS.length) % CONJUNTOS_DE_ARMAS.length;
    const conjunto = CONJUNTOS_DE_ARMAS[indiceDoConjunto];
    partesDoCorpo.clear();
    jogador.juntas = montarPersonagem(partesDoCorpo, clonarAparencia(APARENCIA_PADRAO));
    equiparArmasNoModelo(jogador.juntas, conjunto);
    equiparArmasNoCombate(combate, conjunto);
    combate.golpe = null;
    combate.sequenciaDoCombo = '';
    combate.temToqueGuardado = false;
    combate.maoDaVez = 'direita';
    comboTocando = null;
    entradasQueFaltam = [];
    voltarAoComeco();
    informacao.textContent = conjunto.nome + ' · toque num combo (F = toque, S = segurar)';
    informacaoDoGolpe.textContent = '';
    montarBotoes();
  }

  // No chão ou flutuando no ar, parado
  function voltarAoComeco() {
    simulacaoDoAr.altura = estaNoModoAr ? ALTURA_NO_AR : 0;
    simulacaoDoAr.velocidadeDaQueda = 0;
    modelo.position.y = simulacaoDoAr.altura;
  }

  // Começa o combo do zero: volta ao meio e manda a primeira entrada
  function tocarCombo(passo) {
    comboTocando = passo;
    for (const { botao, passo: passoDoBotao } of botoesDosCombos) botao.classList.toggle('botaoEscolhido', passoDoBotao === passo);
    combate.golpe = null;
    combate.temToqueGuardado = false;
    combate.sequenciaDoCombo = '';
    combate.tempoDesdeOGolpe = 99;
    combate.maoDaVez = 'direita';
    modelo.position.set(0, 0, 0);
    voltarAoComeco();
    entradasQueFaltam = passo.sequencia.split('');
    mandarProximaEntrada();
    tempoParado = 0;
  }

  function mandarProximaEntrada() {
    const entrada = entradasQueFaltam.shift();
    if (entrada === 'F') tentarAtacar(combate, jogador);
    else if (entrada === 'S') tentarAtaquePesado(combate, jogador);
  }

  function escreverGolpeAtual() {
    const golpe = combate.golpe;
    if (!golpe) return;
    const passo = golpe.passo;
    informacaoDoGolpe.textContent = passo.sequencia + ' · ' + passo.nome + ' · ' +
      String(passo.multiplicador).replace('.', ',') + 'x' + (passo.ehFinal ? ' · FINAL' : '');
  }

  return {
    cena,
    camera,
    usaJoystick: false,

    entrar() {
      interfaceDosCombos.hidden = false;
      escolherConjunto(0);
    },

    sair() {
      interfaceDosCombos.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      const segundos = segundosDesdeUltimoQuadro * velocidade;
      // Durante um golpe, a próxima entrada vai logo (fica guardada, como um toque rápido)
      if (combate.golpe && entradasQueFaltam.length > 0 && !combate.temToqueGuardado) mandarProximaEntrada();
      animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundos, 0, 0, PASSO_PARA_A_FRENTE);
      atualizarCombate(combate, jogador, segundos, [], LIMITE_DO_PALCO, SEM_OBSTACULOS);
      // Queda simulada (só nos golpes com queda): desce até o chão
      if (simulacaoDoAr.velocidadeDaQueda > 0) {
        simulacaoDoAr.altura = Math.max(0, simulacaoDoAr.altura - simulacaoDoAr.velocidadeDaQueda * segundos);
        if (simulacaoDoAr.altura === 0) simulacaoDoAr.velocidadeDaQueda = 0;
      }
      modelo.position.y = simulacaoDoAr.altura;
      atualizarRastrosDaArma(rastrosDaArma, jogador.juntas, combate, segundos);
      escreverGolpeAtual();

      if (!combate.golpe && entradasQueFaltam.length === 0 && comboTocando) {
        tempoParado += segundosDesdeUltimoQuadro;
        if (estaRepetindo && tempoParado > ESPERA_PARA_REPETIR) tocarCombo(comboTocando);
      }

      // A câmera acompanha o personagem de lado, um pouco de cima
      const alturaDaCamera = estaNoModoAr ? ALTURA_NO_AR * 0.6 : 0; // no ar, olha um pouco mais para cima
      camera.position.set(modelo.position.x + 3.2, 2.3 + alturaDaCamera, modelo.position.z + 4.2);
      camera.lookAt(modelo.position.x, 0.9 + alturaDaCamera, modelo.position.z);
      chao.position.set(modelo.position.x, 0.001, modelo.position.z);
    },

    aoDeslizar() {},
  };
}
