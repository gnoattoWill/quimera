// Tela do HUB (jogando). O HUB é dividido em LUGARES fixos em círculo (lugaresDoHub.js):
// Laboratório (com os tanques), Oficina e Portão. Não há joystick aqui:
// - deslizar o dedo para os lados (ou tocar nas setas) leva ao lugar vizinho; a câmera gira
//   em volta do centro e o personagem corre junto até o meio do próximo lugar;
// - tocar num NPC abre o menu dele (menuDoNpc.js), com zoom.
// Usa a mesma cena e câmera da escolha do save (mundoDoHub.js).
//
// Estados:
// - 'despertando': cena do tanque abrindo; o jogador só assiste;
// - 'indoAoLugar': depois de despertar, o personagem corre do tanque até o meio do Laboratório;
// - 'parado': no meio do lugar, de frente para a câmera; aceita deslizar e tocar;
// - 'trocandoDeLugar': câmera girando e personagem correndo até o lugar vizinho;
// - 'comNpc': menu de um NPC aberto (GDD 7).
import * as THREE from 'three';
import { ESCALA_DOS_TANQUES_DO_HUB } from './hub.js';
import {
  LUGARES_DO_HUB, INDICE_DO_LABORATORIO, INDICE_DO_PORTAO, calcularPosicaoDoPersonagem, calcularAnguloDeFrenteParaACamera,
  calcularPontoDeVista,
} from './lugaresDoHub.js';
import { vestirJogador } from './jogador.js';
import { animarPersonagem } from './animacaoDoPersonagem.js';
import {
  enquadrarJogador, enquadrarTanque, enquadrarLugar, comecarTransicaoDeCamera, pularCameraParaOEnquadramento,
} from './camera.js';
import { definirJoystickHabilitado } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual, obterMaosEquipadas, marcarTutorialComoVisto } from './save.js';
import { criarTutorial } from './tutorial.js';
import { criarMenuDoNpc, obterNomeDoNpc } from './menuDoNpc.js';
import { esvaziarTanque, posicionarAberturaDoTanque } from './tanqueDeVidro.js';
import { comecarDespertar, atualizarDespertar } from './despertar.js';
import { mostrarSavesNosTanques, atualizarMundoDoHub } from './mundoDoHub.js';
import { clarearTela } from './telaPreta.js';

const DURACAO_DA_TROCA_DE_LUGAR = 1.4; // segundos (a câmera gira 120°)
const ANGULO_ENTRE_LUGARES = (Math.PI * 2) / LUGARES_DO_HUB.length;
const VELOCIDADE_DA_CORRIDA_ATE_O_LUGAR = 5; // metros por segundo, depois de despertar
const VELOCIDADE_DE_VIRAR = 10; // quão rápido o corpo gira para a direção desejada
// Toque num NPC: vale se cair perto dele na tela (fração da largura da tela, para cada lado)
const LARGURA_DO_TOQUE_NO_NPC = 0.17;

// aoIrParaAMissao(missao): o jogador escolheu uma missão no Quadro de missões (ver missoes.js)
export function criarTelaDoHub({ mundo, aoIrParaAMissao }) {
  const { jogador, despertar, npcsPorLugar } = mundo;
  let estado = 'despertando';
  let indiceDoTanqueAtual = 0;
  let voltouDeUmDesmaio = false; // mostra um aviso quando terminar de acordar
  let indiceDoLugar = INDICE_DO_LABORATORIO;
  let anguloDaCamera = LUGARES_DO_HUB[INDICE_DO_LABORATORIO].angulo; // gira durante a troca de lugar
  let npcDoMenu = null;
  // Troca de lugar em andamento
  const troca = { anguloInicial: 0, anguloFinal: 0, tempo: 0, sentido: 1 };
  // Corrida do tanque até o meio do Laboratório (depois de despertar)
  const corrida = { inicio: new THREE.Vector3(), fim: new THREE.Vector3(), tempo: 0, duracao: 1 };

  // Vetores reaproveitados a cada quadro (para não criar lixo de memória)
  const posicaoDaCamera = new THREE.Vector3();
  const alvoDaCamera = new THREE.Vector3();
  const pontoNaTela = new THREE.Vector3();

  // ---------- Interface: nomes dos NPCs, setas e bolinhas ----------
  const navegacao = document.getElementById('navegacaoDoHub');
  const nomesDosNpcs = [...document.querySelectorAll('#nomesDosNpcs .nomeDoNpc')];
  const nomeDoLugar = document.getElementById('nomeDoLugar');
  const bolinhasDosLugares = document.getElementById('bolinhasDosLugares');
  const bolinhas = LUGARES_DO_HUB.map(() => {
    const bolinha = document.createElement('div');
    bolinha.className = 'bolinhaDoLugar';
    bolinhasDosLugares.appendChild(bolinha);
    return bolinha;
  });
  document.getElementById('setaDoLugarAnterior').addEventListener('click', () => comecarTrocaDeLugar(-1));
  document.getElementById('setaDoProximoLugar').addEventListener('click', () => comecarTrocaDeLugar(1));

  function mostrarPosicaoNoHub() {
    nomeDoLugar.textContent = LUGARES_DO_HUB[indiceDoLugar].nome;
    bolinhas.forEach((bolinha, indice) => bolinha.classList.toggle('atual', indice === indiceDoLugar));
    npcsPorLugar[indiceDoLugar].forEach((npc, indice) => { nomesDosNpcs[indice].textContent = obterNomeDoNpc(npc.id); });
  }

  // A navegação (setas, bolinhas, nomes) só aparece com o personagem parado num lugar
  function atualizarNavegacao() {
    const deveAparecer = estado === 'parado';
    if (navegacao.hidden === deveAparecer) navegacao.hidden = !deveAparecer;
    if (!deveAparecer) return;
    npcsPorLugar[indiceDoLugar].forEach((npc, indice) => {
      pontoNaTela.set(npc.modelo.position.x, npc.alturaDoNome, npc.modelo.position.z).project(mundo.camera);
      nomesDosNpcs[indice].style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
      nomesDosNpcs[indice].style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    });
  }

  // Pop-ups da primeira vez; ao terminar, o save guarda que já foram vistos
  const tutorial = criarTutorial({ aoTerminar: marcarTutorialComoVisto });

  const menuDoNpc = criarMenuDoNpc({
    aoSair: () => {
      estado = 'parado';
      npcDoMenu = null;
      comecarTransicaoDeCamera();
      tutorial.pausar(false);
    },
    aoEscolherMissao: (missao) => aoIrParaAMissao(missao),
    // Trocou ou melhorou uma mão: veste o personagem de novo
    aoTrocarMaos: () => vestirJogador(jogador, obterSaveAtual().aparencia, obterMaosEquipadas()),
  });

  // ---------- Lugares ----------

  // Coloca o personagem parado no meio do lugar, de frente para a câmera
  function colocarNoLugar(indice) {
    indiceDoLugar = indice;
    anguloDaCamera = LUGARES_DO_HUB[indice].angulo;
    calcularPosicaoDoPersonagem(anguloDaCamera, jogador.modelo.position);
    jogador.anguloDoCorpo = calcularAnguloDeFrenteParaACamera(anguloDaCamera);
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    mostrarPosicaoNoHub();
  }

  // sentido: 1 = próximo lugar (o da direita na tela), -1 = anterior (o da esquerda)
  function comecarTrocaDeLugar(sentido) {
    if (estado !== 'parado') return;
    estado = 'trocandoDeLugar';
    troca.anguloInicial = anguloDaCamera;
    troca.anguloFinal = anguloDaCamera + sentido * ANGULO_ENTRE_LUGARES;
    troca.tempo = 0;
    troca.sentido = sentido;
    indiceDoLugar = (indiceDoLugar + sentido + LUGARES_DO_HUB.length) % LUGARES_DO_HUB.length;
    mostrarPosicaoNoHub();
    tutorial.avisarQueTrocouDeLugar();
  }

  // Gira o corpo suavemente, pelo caminho mais curto, até o ângulo desejado
  function virarCorpoPara(anguloDesejado, segundosDesdeUltimoQuadro) {
    let diferenca = anguloDesejado - jogador.anguloDoCorpo;
    diferenca = Math.atan2(Math.sin(diferenca), Math.cos(diferenca));
    const giro = diferenca * Math.min(VELOCIDADE_DE_VIRAR * segundosDesdeUltimoQuadro, 1);
    jogador.anguloDoCorpo += giro;
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    return segundosDesdeUltimoQuadro > 0 ? giro / segundosDesdeUltimoQuadro : 0;
  }

  // Câmera gira e personagem corre pelo arco até o próximo lugar
  function atualizarTrocaDeLugar(segundosDesdeUltimoQuadro) {
    troca.tempo += segundosDesdeUltimoQuadro;
    const proporcao = Math.min(troca.tempo / DURACAO_DA_TROCA_DE_LUGAR, 1);
    const suave = proporcao * proporcao * (3 - 2 * proporcao); // começa e termina devagar
    anguloDaCamera = troca.anguloInicial + (troca.anguloFinal - troca.anguloInicial) * suave;
    calcularPosicaoDoPersonagem(anguloDaCamera, jogador.modelo.position);

    // Corre de lado na tela (pelo arco); no fim vira de frente para a câmera
    const anguloDaCorrida = Math.atan2(troca.sentido * Math.cos(anguloDaCamera), troca.sentido * Math.sin(anguloDaCamera));
    const anguloDesejado = proporcao < 0.85 ? anguloDaCorrida : calcularAnguloDeFrenteParaACamera(anguloDaCamera);
    const velocidadeDeGiro = virarCorpoPara(anguloDesejado, segundosDesdeUltimoQuadro);
    const intensidadeDaCorrida = Math.min(1, Math.sin(proporcao * Math.PI) * 1.6);
    animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDesdeUltimoQuadro, intensidadeDaCorrida, velocidadeDeGiro);

    if (proporcao >= 1) {
      // Mantém o ângulo entre 0 e 2π (o círculo dá voltas)
      colocarNoLugar(indiceDoLugar);
      estado = 'parado';
    }
  }

  // Depois de despertar: corre do tanque até o meio do Laboratório
  function comecarCorridaAteOLugar() {
    estado = 'indoAoLugar';
    corrida.inicio.copy(jogador.modelo.position);
    calcularPosicaoDoPersonagem(LUGARES_DO_HUB[INDICE_DO_LABORATORIO].angulo, corrida.fim);
    corrida.tempo = 0;
    corrida.duracao = Math.max(0.3, corrida.inicio.distanceTo(corrida.fim) / VELOCIDADE_DA_CORRIDA_ATE_O_LUGAR);
    comecarTransicaoDeCamera();
  }

  function atualizarCorridaAteOLugar(segundosDesdeUltimoQuadro) {
    corrida.tempo += segundosDesdeUltimoQuadro;
    const proporcao = Math.min(corrida.tempo / corrida.duracao, 1);
    jogador.modelo.position.lerpVectors(corrida.inicio, corrida.fim, proporcao);
    const anguloDaCorrida = Math.atan2(corrida.fim.x - corrida.inicio.x, corrida.fim.z - corrida.inicio.z);
    const anguloDesejado = proporcao < 0.9 ? anguloDaCorrida : calcularAnguloDeFrenteParaACamera(anguloDaCamera);
    const velocidadeDeGiro = virarCorpoPara(anguloDesejado, segundosDesdeUltimoQuadro);
    animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDesdeUltimoQuadro, proporcao < 1 ? 1 : 0, velocidadeDeGiro);
    if (proporcao >= 1) {
      colocarNoLugar(INDICE_DO_LABORATORIO);
      estado = 'parado';
      // Primeira vez jogando: começa o tutorial
      if (!obterSaveAtual().tutorialVisto) tutorial.comecar();
    }
  }

  // ---------- NPCs ----------

  // NPC do lugar atual que está perto do ponto tocado na tela (ou null)
  function procurarNpcTocado(toqueX, toqueY) {
    let npcMaisPerto = null;
    let menorDistancia = Infinity;
    for (const npc of npcsPorLugar[indiceDoLugar]) {
      const posicao = npc.modelo.position;
      pontoNaTela.set(posicao.x, npc.alturaDoNome, posicao.z).project(mundo.camera);
      const topo = ((1 - pontoNaTela.y) / 2) * window.innerHeight;
      pontoNaTela.set(posicao.x, 0, posicao.z).project(mundo.camera);
      const centroX = ((pontoNaTela.x + 1) / 2) * window.innerWidth;
      const base = ((1 - pontoNaTela.y) / 2) * window.innerHeight;
      const distanciaX = Math.abs(toqueX - centroX);
      // Vale do nome (com folga em cima) até os pés (com folga embaixo)
      if (distanciaX > LARGURA_DO_TOQUE_NO_NPC * window.innerWidth || toqueY < topo - 40 || toqueY > base + 40) continue;
      if (distanciaX < menorDistancia) {
        menorDistancia = distanciaX;
        npcMaisPerto = npc;
      }
    }
    return npcMaisPerto;
  }

  function abrirMenuDoNpc(npc) {
    estado = 'comNpc';
    npcDoMenu = npc;
    comecarTransicaoDeCamera();
    tutorial.avisarQueInteragiu();
    tutorial.pausar(true);
    menuDoNpc.abrir(npc);
  }

  // Volta de uma missão: o tanque do jogador continua aberto e ele aparece no Portão
  function voltarDaMissao() {
    mostrarSavesNosTanques(mundo);
    const { tanque } = mundo.tanquesDoHub[indiceDoTanqueAtual];
    esvaziarTanque(tanque);
    posicionarAberturaDoTanque(tanque, 1, 0, 1);
    vestirJogador(jogador, obterSaveAtual().aparencia, obterMaosEquipadas());
    jogador.modelo.visible = true;
    jogador.sombra.visible = true;
    colocarNoLugar(INDICE_DO_PORTAO);
    estado = 'parado';
    pularCameraParaOEnquadramento();
  }

  return {
    cena: mundo.cena,
    camera: mundo.camera,
    usaJoystick: false, // no HUB, deslizar troca de lugar (o joystick é só das missões)

    // parametros.indiceDoTanque: o tanque do save escolhido, que vai abrir.
    // parametros.voltandoDaMissao: volta de uma missão (sem despertar, no Portão)
    // parametros.desmaiou: desmaiou na missão; acorda de novo no próprio tanque (GDD 9.4)
    entrar(parametros) {
      definirJoystickHabilitado(false);
      if (parametros.voltandoDaMissao) {
        voltarDaMissao();
        return;
      }
      voltouDeUmDesmaio = Boolean(parametros.desmaiou);
      const indiceDoTanque = voltouDeUmDesmaio ? indiceDoTanqueAtual : parametros.indiceDoTanque;
      if (voltouDeUmDesmaio) {
        pularCameraParaOEnquadramento(); // a câmera não viaja do mapa da missão até aqui
        clarearTela(); // a tela preta do desmaio clareia já com o tanque fechado
      }
      indiceDoTanqueAtual = indiceDoTanque;
      indiceDoLugar = INDICE_DO_LABORATORIO;
      anguloDaCamera = LUGARES_DO_HUB[INDICE_DO_LABORATORIO].angulo;
      mostrarPosicaoNoHub();

      // Os outros tanques mostram os personagens dos outros saves; o escolhido fica vazio,
      // porque quem está dentro dele agora é o próprio jogador.
      mostrarSavesNosTanques(mundo);
      esvaziarTanque(mundo.tanquesDoHub[indiceDoTanque].tanque);

      vestirJogador(jogador, obterSaveAtual().aparencia, obterMaosEquipadas());
      jogador.modelo.visible = true;
      comecarDespertar(despertar, mundo.tanquesDoHub[indiceDoTanque], ESCALA_DOS_TANQUES_DO_HUB, jogador);
      estado = 'despertando'; // durante o despertar o jogador só assiste
    },

    sair() {
      tutorial.esconder();
      menuDoNpc.esconder();
      navegacao.hidden = true;
      mundo.npcFalando = null;
      jogador.modelo.visible = false;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      mundo.npcFalando = menuDoNpc.npcEstaFalando() ? npcDoMenu : null;
      atualizarMundoDoHub(mundo, segundosDesdeUltimoQuadro);

      const aindaDespertando = atualizarDespertar(despertar, segundosDesdeUltimoQuadro);
      if (estado === 'despertando' && !aindaDespertando) {
        comecarCorridaAteOLugar();
        if (voltouDeUmDesmaio) mostrarAvisoDeGesto('Desmaiou! Perdeu o que coletou');
        voltouDeUmDesmaio = false;
      }

      if (estado === 'despertando') {
        enquadrarJogador(mundo.camera, jogador.modelo.position, segundosDesdeUltimoQuadro, true);
      } else if (estado === 'comNpc') {
        // A câmera aproxima do NPC, olhando na direção do lugar
        menuDoNpc.atualizar(segundosDesdeUltimoQuadro);
        animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDesdeUltimoQuadro, 0);
        const tipo = menuDoNpc.estaConversando() ? 'npcConversa' : 'npcMenu';
        enquadrarTanque(mundo.camera, npcDoMenu.modelo.position, tipo, segundosDesdeUltimoQuadro, LUGARES_DO_HUB[indiceDoLugar].angulo);
      } else {
        if (estado === 'indoAoLugar') atualizarCorridaAteOLugar(segundosDesdeUltimoQuadro);
        else if (estado === 'trocandoDeLugar') atualizarTrocaDeLugar(segundosDesdeUltimoQuadro);
        else animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDesdeUltimoQuadro, 0); // parado: respira
        calcularPontoDeVista(anguloDaCamera, posicaoDaCamera, alvoDaCamera);
        enquadrarLugar(mundo.camera, posicaoDaCamera, alvoDaCamera, segundosDesdeUltimoQuadro);
      }

      atualizarNavegacao();
      tutorial.atualizar(segundosDesdeUltimoQuadro);
      contarTempoJogado(segundosDesdeUltimoQuadro);
    },

    // Gestos do HUB: deslizar para os lados troca de lugar; tocar num NPC abre o menu dele.
    aoTocar: (toqueX, toqueY) => {
      if (estado !== 'parado') return;
      const npc = procurarNpcTocado(toqueX, toqueY);
      if (npc) abrirMenuDoNpc(npc);
    },
    aoDeslizar: (direcaoX, direcaoY, nomeDaDirecao) => {
      // Deslizar para a esquerda puxa o lugar da direita para o meio (como nos tanques)
      if (nomeDaDirecao === 'esquerda') comecarTrocaDeLugar(1);
      else if (nomeDaDirecao === 'direita') comecarTrocaDeLugar(-1);
    },
  };
}
