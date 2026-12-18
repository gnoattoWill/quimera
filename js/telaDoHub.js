// Tela do HUB (jogando). O HUB é um acampamento nômade dividido em LUGARES fixos em círculo
// (lugaresDoHub.js): Tenda-laboratório (tanques) e Poleiro da harpia (Quadro de missões). Desde a
// versão 1.0.1 (decisão do dono) não há Ferreiro, Cozinheiro nem Baú. Não há joystick aqui:
// - arrastar o dedo para os lados gira a câmera JUNTO com o dedo (dedo para a esquerda = a
//   câmera vira para a esquerda) e o personagem corre junto pelo círculo. Ao soltar, a câmera
//   termina de girar até o lugar mais perto (ou até o próximo, se o dedo foi "jogado" rápido);
// - um deslize rápido (sem chegar a arrastar) leva ao lugar vizinho daquele lado;
// - tocar no Quadro de missões abre o menu dele (menuDoNpc.js), com zoom.
// Usa a mesma cena e câmera da escolha do save (mundoDoHub.js).
//
// Estados:
// - 'despertando': cena do tanque abrindo; o jogador só assiste;
// - 'indoAoLugar': depois de despertar, o personagem corre do tanque até o meio da Tenda;
// - 'parado': no meio do lugar, de frente para a câmera; aceita arrastar e tocar;
// - 'arrastando': o dedo está girando a câmera;
// - 'trocandoDeLugar': o dedo soltou (ou foi um deslize rápido): a câmera termina de girar sozinha;
// - 'comNpc': menu do Quadro de missões aberto (GDD 7).
// - 'entrandoNaMissao' / 'chegandoComAHarpia': cutscene da harpia levando ou trazendo o personagem.
//
// indiceDoLugar é a POSIÇÃO no círculo dos lugares que aparecem (lugaresVisiveis); o lugar
// de verdade é LUGARES_DO_HUB[lugaresVisiveis[indiceDoLugar]].
import * as THREE from 'three';
import { ESCALA_DOS_TANQUES_DO_HUB, CURVATURA_DO_HUB } from './hub.js';
import {
  LUGARES_DO_HUB, INDICE_DO_POLEIRO, lugaresVisiveis, obterAnguloEntreLugares,
  calcularPosicaoDoPersonagem, calcularAnguloDeFrenteParaACamera, calcularPontoDeVista, calcularFrente,
} from './lugaresDoHub.js';
import { vestirJogador } from './jogador.js';
import { animarPersonagem } from './animacaoDoPersonagem.js';
import {
  enquadrarJogador, enquadrarTanque, enquadrarLugar, comecarTransicaoDeCamera, pularCameraParaOEnquadramento,
} from './camera.js';
import { definirJoystickHabilitado } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual, obterArmasEquipadas } from './save.js';
import { criarMenuDoNpc, obterNomeDoNpc } from './menuDoNpc.js';
import { esvaziarTanque, posicionarAberturaDoTanque } from './tanqueDeVidro.js';
import { comecarDespertar, atualizarDespertar } from './despertar.js';
import {
  tentarMostrarProximoTutorial, TUTORIAIS_DO_HUB, registrarAcaoDoTutorial, esconderPopupDeAcao,
} from './tutoriais.js';
import { mostrarSavesNosTanques, atualizarMundoDoHub } from './mundoDoHub.js';
import { clarearTela, escurecerTela } from './telaPreta.js';
import { criarTocadorDeCutscene, criarCenaDaHarpiaLevando, criarCenaDaHarpiaTrazendo } from './cutscenes.js';
import { esconderArmaDoJogador } from './mobPego.js';

const DURACAO_DA_TROCA_DE_LUGAR = 1.2; // segundos para girar de um lugar ao vizinho (deslize rápido)
const DURACAO_MINIMA_DO_GIRO = 0.3; // segundos, quando falta pouco para chegar
// Arrastar esta fração da largura da tela gira a câmera de um lugar até o vizinho
const FRACAO_DA_TELA_POR_LUGAR = 0.8;
// Dedo solto mais rápido que isto (pixels por segundo) vai para o próximo lugar naquela direção
const VELOCIDADE_DO_ARREMESSO = 350;
// Troca de lugar: o personagem CORRE atrás da câmera, mais devagar que ela (decisão do dono).
// Ele fica para trás na tela e chega ao meio um pouco depois de a câmera parar.
const GIRO_MAXIMO_DO_PERSONAGEM = 2.7; // radianos por segundo no círculo (cerca de 11 m/s)
const FORCA_PARA_ALCANCAR_A_CAMERA = 10; // quanto mais longe da câmera, mais rápido (até o máximo)
const ARRANCADA_DO_PERSONAGEM = 12; // quão rápido a velocidade dele muda (suaviza arrancada e freada)
// Tutoriais (tutoriais.js): abrir o Quadro de missões conta como a ação do passo "toque no Quadro"
const ACAO_DE_ABRIR_CADA_NPC = { quadroDeMissoes: 'abrirQuadro' };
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
  // Posição no círculo do lugar atual (ou do mais perto, durante o giro). A Tenda (tanques) é sempre o 0.
  let indiceDoLugar = 0;
  // Ângulo da câmera no círculo. Não volta para 0 ao dar a volta: posição = ângulo ÷ ângulo entre lugares
  let anguloDaCamera = 0;
  // Ângulo do personagem no círculo: persegue o da câmera, mais devagar (fica para trás)
  let anguloDoPersonagem = 0;
  let velocidadeDoPersonagem = 0; // radianos por segundo, suavizada
  let npcDoMenu = null;
  // Arrasto do dedo
  const arrasto = { indiceNoComeco: 0, velocidadeDoDedo: 0, momentoDoUltimoMovimento: 0 };
  // Giro sozinho até um lugar (depois de soltar o dedo ou num deslize rápido)
  const troca = { anguloInicial: 0, anguloFinal: 0, tempo: 0, duracao: 1, comecaDevagar: true, indiceAntes: 0 };
  // Corrida do tanque até o meio da Tenda (depois de despertar)
  const corrida = { inicio: new THREE.Vector3(), fim: new THREE.Vector3(), tempo: 0, duracao: 1 };

  // Vetores reaproveitados a cada quadro (para não criar lixo de memória)
  const posicaoDaCamera = new THREE.Vector3();
  const alvoDaCamera = new THREE.Vector3();
  const pontoNaTela = new THREE.Vector3();

  // ---------- Interface: nomes dos NPCs e bolinhas ----------
  const navegacao = document.getElementById('navegacaoDoHub');
  const nomesDosNpcs = [...document.querySelectorAll('#nomesDosNpcs .nomeDoNpc')];
  const nomeDoLugar = document.getElementById('nomeDoLugar');
  const bolinhasDosLugares = document.getElementById('bolinhasDosLugares');
  let bolinhas = [];

  // Uma bolinha por lugar
  function montarBolinhas() {
    bolinhas = lugaresVisiveis.map(() => {
      const bolinha = document.createElement('div');
      bolinha.className = 'bolinhaDoLugar';
      return bolinha;
    });
    bolinhasDosLugares.replaceChildren(...bolinhas);
  }

  function obterLugarAtual() {
    return LUGARES_DO_HUB[lugaresVisiveis[indiceDoLugar]];
  }

  // NPCs do lugar atual (troca só quando o lugar muda, em mostrarPosicaoNoHub)
  let npcsDoLugarAtual = [];
  function obterNpcsDoLugarAtual() {
    return npcsDoLugarAtual;
  }

  // A escolha do save esconde os NPCs (mundoDoHub.js); no HUB eles aparecem sempre
  function mostrarNpcs() {
    for (const npcsDoLugar of npcsPorLugar) {
      for (const npc of npcsDoLugar) npc.modelo.visible = true;
    }
  }

  function mostrarPosicaoNoHub() {
    nomeDoLugar.textContent = obterLugarAtual().nome;
    bolinhas.forEach((bolinha, indice) => bolinha.classList.toggle('atual', indice === indiceDoLugar));
    // Os Tanques não têm NPC: os nomes que sobram somem
    npcsDoLugarAtual = npcsPorLugar[lugaresVisiveis[indiceDoLugar]];
    nomesDosNpcs.forEach((nome, indice) => {
      const npc = npcsDoLugarAtual[indice];
      nome.hidden = !npc;
      if (npc) nome.textContent = obterNomeDoNpc(npc.id);
    });
  }

  // Posição no círculo (0 até a quantidade de lugares que aparecem) de um ângulo qualquer
  function calcularIndiceDoAngulo(angulo) {
    const quantidade = lugaresVisiveis.length;
    return ((Math.round(angulo / obterAnguloEntreLugares()) % quantidade) + quantidade) % quantidade;
  }

  // Durante o giro, o nome e as bolinhas mostram o lugar mais perto
  function atualizarLugarMaisPerto() {
    const indice = calcularIndiceDoAngulo(anguloDaCamera);
    if (indice === indiceDoLugar) return;
    indiceDoLugar = indice;
    mostrarPosicaoNoHub();
  }

  // Tutorial do HUB (navegar e partir). Só começa com o personagem parado.
  function verificarTutoriaisDoHub() {
    if (estado !== 'parado' || estaOcupado()) return;
    tentarMostrarProximoTutorial(TUTORIAIS_DO_HUB);
  }

  // A navegação (bolinhas, nomes) aparece fora do menu e da cena do despertar
  function atualizarNavegacao() {
    const deveAparecer = estado === 'parado' || estado === 'arrastando' || estado === 'trocandoDeLugar';
    if (navegacao.hidden === deveAparecer) navegacao.hidden = !deveAparecer;
    if (!deveAparecer) return;
    obterNpcsDoLugarAtual().forEach((npc, indice) => {
      pontoNaTela.set(npc.modelo.position.x, npc.alturaDoNome, npc.modelo.position.z).project(mundo.camera);
      nomesDosNpcs[indice].style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
      nomesDosNpcs[indice].style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    });
  }

  // Cutscenes rápidas (cutscenes.js): a harpia levando e trazendo o personagem
  const tocadorDeCutscene = criarTocadorDeCutscene();

  const menuDoNpc = criarMenuDoNpc({
    aoSair: () => {
      estado = 'parado';
      npcDoMenu = null;
      comecarTransicaoDeCamera();
    },
    aoEscolherMissao: comecarEntradaNaMissao,
  });

  const estaOcupado = () => tocadorDeCutscene.estaTocando();

  // A águia-harpia pousada no Poleiro (em cima do Quadro de missões)
  const obterHarpia = () => npcsPorLugar[INDICE_DO_POLEIRO][0].harpia;

  // Escolheu a missão no Quadro: a harpia desce, agarra o personagem e sobe com ele (cutscene)
  function comecarEntradaNaMissao(missao) {
    estado = 'entrandoNaMissao';
    registrarAcaoDoTutorial('partir'); // último passo do tutorial do acampamento
    tocadorDeCutscene.tocar(criarCenaDaHarpiaLevando({
      harpia: obterHarpia(),
      jogador,
      cena: mundo.cena,
      camera: mundo.camera,
      direcaoDeSaida: calcularFrente(obterLugarAtual().angulo),
      nomeDaMissao: missao.nome,
      escurecer: () => escurecerTela(''),
      aoTerminar: () => aoIrParaAMissao(missao),
    }));
  }

  // ---------- Lugares ----------

  // Coloca o personagem parado no meio do lugar, de frente para a câmera
  // Põe a câmera no lugar. manterAtrasoDoPersonagem: no fim de um giro, o personagem continua
  // correndo de onde estava (atrás da câmera); senão ele aparece direto no meio, de frente.
  function colocarNoLugar(indice, manterAtrasoDoPersonagem = false) {
    const atraso = calcularDiferencaDeAngulo(anguloDoPersonagem, anguloDaCamera);
    indiceDoLugar = indice;
    anguloDaCamera = LUGARES_DO_HUB[lugaresVisiveis[indice]].angulo;
    mostrarPosicaoNoHub();
    if (manterAtrasoDoPersonagem) {
      anguloDoPersonagem = anguloDaCamera + atraso;
      return;
    }
    anguloDoPersonagem = anguloDaCamera;
    velocidadeDoPersonagem = 0;
    calcularPosicaoDoPersonagem(anguloDaCamera, jogador.modelo.position);
    jogador.anguloDoCorpo = calcularAnguloDeFrenteParaACamera(anguloDaCamera);
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  }

  // Diferença a - b, entre -π e π (o círculo dá voltas)
  function calcularDiferencaDeAngulo(anguloA, anguloB) {
    const diferenca = anguloA - anguloB;
    return Math.atan2(Math.sin(diferenca), Math.cos(diferenca));
  }

  // Começa o giro sozinho até o lugar de número "posicaoFinal" (pode passar de 3 ou ficar
  // negativo: o círculo dá voltas). comecaDevagar: false continua o embalo do dedo.
  function comecarGiroAte(posicaoFinal, comecaDevagar) {
    estado = 'trocandoDeLugar';
    troca.anguloInicial = anguloDaCamera;
    troca.anguloFinal = posicaoFinal * obterAnguloEntreLugares();
    troca.tempo = 0;
    const lugaresDeDistancia = Math.abs(troca.anguloFinal - troca.anguloInicial) / obterAnguloEntreLugares();
    troca.duracao = Math.max(DURACAO_MINIMA_DO_GIRO, DURACAO_DA_TROCA_DE_LUGAR * lugaresDeDistancia);
    troca.comecaDevagar = comecaDevagar;
  }

  // Deslize rápido: sentido 1 = lugar da direita, -1 = lugar da esquerda
  function comecarTrocaDeLugar(sentido) {
    if (estado !== 'parado') return;
    troca.indiceAntes = indiceDoLugar;
    comecarGiroAte(Math.round(anguloDaCamera / obterAnguloEntreLugares()) + sentido, true);
  }

  // O dedo arrastou: a câmera gira junto (dedo para a esquerda = câmera vira para a esquerda)
  function arrastarCamera(deslocamentoX) {
    if (estado === 'parado' || estado === 'trocandoDeLugar') {
      // Pode pegar a câmera no meio de um giro
      if (estado === 'parado') arrasto.indiceNoComeco = indiceDoLugar;
      else arrasto.indiceNoComeco = troca.indiceAntes;
      estado = 'arrastando';
      arrasto.velocidadeDoDedo = 0;
      arrasto.momentoDoUltimoMovimento = performance.now();
    }
    if (estado !== 'arrastando') return;
    const pixelsPorLugar = FRACAO_DA_TELA_POR_LUGAR * window.innerWidth;
    anguloDaCamera += (deslocamentoX / pixelsPorLugar) * obterAnguloEntreLugares();
    // Velocidade do dedo (suavizada), para saber se ele foi "jogado" ao soltar
    const agora = performance.now();
    const segundos = Math.max((agora - arrasto.momentoDoUltimoMovimento) / 1000, 0.004);
    arrasto.momentoDoUltimoMovimento = agora;
    arrasto.velocidadeDoDedo += (deslocamentoX / segundos - arrasto.velocidadeDoDedo) * 0.5;
  }

  // O dedo soltou: termina de girar até o lugar mais perto, ou até o próximo na direção
  // do dedo se ele foi solto rápido
  function soltarCamera() {
    if (estado !== 'arrastando') return;
    // Dedo parado antes de soltar: não conta como jogado
    const dedoParouAntes = performance.now() - arrasto.momentoDoUltimoMovimento > 120;
    const velocidade = dedoParouAntes ? 0 : arrasto.velocidadeDoDedo;
    const posicao = anguloDaCamera / obterAnguloEntreLugares();
    let posicaoFinal = Math.round(posicao);
    if (velocidade > VELOCIDADE_DO_ARREMESSO) posicaoFinal = Math.ceil(posicao);
    else if (velocidade < -VELOCIDADE_DO_ARREMESSO) posicaoFinal = Math.floor(posicao);
    troca.indiceAntes = arrasto.indiceNoComeco;
    comecarGiroAte(posicaoFinal, false);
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

  // A câmera termina de girar sozinha até o lugar escolhido
  function atualizarTrocaDeLugar(segundosDesdeUltimoQuadro) {
    troca.tempo += segundosDesdeUltimoQuadro;
    const proporcao = Math.min(troca.tempo / troca.duracao, 1);
    const suave = troca.comecaDevagar
      ? proporcao * proporcao * (3 - 2 * proporcao) // começa e termina devagar (deslize rápido)
      : 1 - (1 - proporcao) ** 3; // já sai rápido (continua o embalo do dedo) e freia no fim
    anguloDaCamera = troca.anguloInicial + (troca.anguloFinal - troca.anguloInicial) * suave;
    if (proporcao >= 1) {
      const indiceFinal = calcularIndiceDoAngulo(troca.anguloFinal);
      colocarNoLugar(indiceFinal, true); // volta o ângulo para 0 a 2π
      estado = 'parado';
      // Tutorial do HUB (tutoriais.js): conta quando chega num lugar diferente
      if (indiceFinal !== troca.indiceAntes) registrarAcaoDoTutorial('trocarDeLugar');
    }
  }

  // Enquanto a câmera gira, o personagem corre pelo círculo atrás dela, mais devagar (fica
  // para trás na tela) e alcança o meio depois; quando chega, vira de frente para a câmera.
  function atualizarPersonagemNoCirculo(segundosDesdeUltimoQuadro) {
    const falta = calcularDiferencaDeAngulo(anguloDaCamera, anguloDoPersonagem);
    const velocidadeDesejada = Math.max(-GIRO_MAXIMO_DO_PERSONAGEM,
      Math.min(GIRO_MAXIMO_DO_PERSONAGEM, falta * FORCA_PARA_ALCANCAR_A_CAMERA));
    velocidadeDoPersonagem += (velocidadeDesejada - velocidadeDoPersonagem) * Math.min(1, ARRANCADA_DO_PERSONAGEM * segundosDesdeUltimoQuadro);
    anguloDoPersonagem += velocidadeDoPersonagem * segundosDesdeUltimoQuadro;
    calcularPosicaoDoPersonagem(anguloDoPersonagem, jogador.modelo.position);
    const intensidadeDaCorrida = Math.min(1, Math.abs(velocidadeDoPersonagem) / (GIRO_MAXIMO_DO_PERSONAGEM * 0.5));
    const sentido = Math.sign(velocidadeDoPersonagem) || 1;
    const anguloDaCorrida = Math.atan2(sentido * Math.cos(anguloDoPersonagem), sentido * Math.sin(anguloDoPersonagem));
    const anguloDesejado = intensidadeDaCorrida > 0.15 ? anguloDaCorrida : calcularAnguloDeFrenteParaACamera(anguloDoPersonagem);
    const velocidadeDeGiroDoCorpo = virarCorpoPara(anguloDesejado, segundosDesdeUltimoQuadro);
    animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDesdeUltimoQuadro, intensidadeDaCorrida, velocidadeDeGiroDoCorpo);
  }

  // Depois de despertar: corre do tanque até o meio da Tenda-laboratório
  function comecarCorridaAteOLugar() {
    estado = 'indoAoLugar';
    corrida.inicio.copy(jogador.modelo.position);
    calcularPosicaoDoPersonagem(0, corrida.fim); // a Tenda fica sempre no ângulo 0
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
      colocarNoLugar(0);
      estado = 'parado';
    }
  }

  // ---------- NPCs ----------

  // NPC do lugar atual que está perto do ponto tocado na tela (ou null)
  function procurarNpcTocado(toqueX, toqueY) {
    let npcMaisPerto = null;
    let menorDistancia = Infinity;
    for (const npc of obterNpcsDoLugarAtual()) {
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
    menuDoNpc.abrir(npc);
    // Tutoriais (tutoriais.js): abrir o NPC é um passo (ex.: "toque no Quadro de missões")
    registrarAcaoDoTutorial(ACAO_DE_ABRIR_CADA_NPC[npc.id]);
  }

  // Volta de uma missão: o tanque do jogador continua aberto e ele aparece no Poleiro da harpia.
  // trazidoPelaHarpia: a harpia chega do céu com ele e o solta ali (cutscene; um toque pula).
  function voltarDaMissao(trazidoPelaHarpia) {
    mostrarSavesNosTanques(mundo);
    const { tanque } = mundo.tanquesDoHub[indiceDoTanqueAtual];
    esvaziarTanque(tanque);
    posicionarAberturaDoTanque(tanque, 1, 0, 1);
    vestirJogador(jogador, obterSaveAtual().aparencia, obterArmasEquipadas());
    esconderArmaDoJogador(jogador); // sem espada no HUB também (versão 0.20.71, decisão do dono)
    jogador.modelo.visible = true;
    jogador.sombra.visible = true;
    mostrarNpcs();
    colocarNoLugar(lugaresVisiveis.indexOf(INDICE_DO_POLEIRO));
    estado = 'parado';
    pularCameraParaOEnquadramento();
    if (!trazidoPelaHarpia) return;
    estado = 'chegandoComAHarpia';
    const angulo = obterLugarAtual().angulo;
    tocadorDeCutscene.tocar(criarCenaDaHarpiaTrazendo({
      harpia: obterHarpia(),
      jogador,
      cena: mundo.cena,
      pontoDeChegada: jogador.modelo.position.clone(),
      anguloNoFim: calcularAnguloDeFrenteParaACamera(angulo),
      direcaoDeOndeVem: calcularFrente(angulo),
      aoTerminar: () => { estado = 'parado'; },
    }));
  }

  return {
    cena: mundo.cena,
    camera: mundo.camera,
    usaJoystick: false, // no HUB, arrastar gira a câmera entre os lugares (o joystick é só das missões)
    curvaturaRedonda: CURVATURA_DO_HUB, // hub.js: o horizonte não entorta ao girar

    // parametros.indiceDoTanque: o tanque do save escolhido, que vai abrir.
    // parametros.voltandoDaMissao: volta de uma missão (sem despertar, no Poleiro)
    // parametros.trazidoPelaHarpia: na volta, a harpia traz o personagem (cutscene)
    // parametros.desmaiou: desmaiou na missão; acorda de novo no próprio tanque (GDD 9.4)
    entrar(parametros) {
      definirJoystickHabilitado(false);
      if (parametros.voltandoDaMissao) {
        voltarDaMissao(Boolean(parametros.trazidoPelaHarpia));
        return;
      }
      voltouDeUmDesmaio = Boolean(parametros.desmaiou);
      const indiceDoTanque = voltouDeUmDesmaio ? indiceDoTanqueAtual : parametros.indiceDoTanque;
      if (voltouDeUmDesmaio) {
        pularCameraParaOEnquadramento(); // a câmera não viaja do mapa da missão até aqui
        clarearTela(); // a tela preta do desmaio clareia já com o tanque fechado
      }
      indiceDoTanqueAtual = indiceDoTanque;
      mostrarNpcs();
      montarBolinhas();
      indiceDoLugar = 0;
      anguloDaCamera = 0;
      anguloDoPersonagem = 0;
      velocidadeDoPersonagem = 0;
      mostrarPosicaoNoHub();

      // Os outros tanques mostram os personagens dos outros saves; o escolhido fica vazio,
      // porque quem está dentro dele agora é o próprio jogador.
      mostrarSavesNosTanques(mundo);
      esvaziarTanque(mundo.tanquesDoHub[indiceDoTanque].tanque);

      vestirJogador(jogador, obterSaveAtual().aparencia, obterArmasEquipadas());
      esconderArmaDoJogador(jogador); // sem espada no HUB também (versão 0.20.71, decisão do dono)
      jogador.modelo.visible = true;
      comecarDespertar(despertar, mundo.tanquesDoHub[indiceDoTanque], ESCALA_DOS_TANQUES_DO_HUB, jogador);
      estado = 'despertando'; // durante o despertar o jogador só assiste
    },

    sair() {
      esconderPopupDeAcao();
      menuDoNpc.esconder();
      navegacao.hidden = true;
      mundo.npcFalando = null;
      jogador.modelo.visible = false;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      atualizarMundoDoHub(mundo, segundosDesdeUltimoQuadro);

      const aindaDespertando = atualizarDespertar(despertar, segundosDesdeUltimoQuadro);
      if (estado === 'despertando' && !aindaDespertando) {
        comecarCorridaAteOLugar();
        if (voltouDeUmDesmaio) mostrarAvisoDeGesto('Desmaiou!');
        voltouDeUmDesmaio = false;
      }

      if (estado === 'despertando') {
        enquadrarJogador(mundo.camera, jogador.modelo.position, segundosDesdeUltimoQuadro, true);
      } else if (estado === 'comNpc') {
        // A câmera aproxima do Quadro, olhando na direção do lugar
        animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDesdeUltimoQuadro, 0);
        enquadrarTanque(mundo.camera, npcDoMenu.modelo.position, 'npcMenu', segundosDesdeUltimoQuadro, obterLugarAtual().angulo);
      } else {
        if (estado === 'indoAoLugar') {
          atualizarCorridaAteOLugar(segundosDesdeUltimoQuadro);
        } else if (estado === 'entrandoNaMissao' || estado === 'chegandoComAHarpia') {
          // a cutscene da harpia (abaixo) move o personagem; a câmera fica olhando o lugar
        } else {
          if (estado === 'trocandoDeLugar') atualizarTrocaDeLugar(segundosDesdeUltimoQuadro);
          if (estado !== 'parado') atualizarLugarMaisPerto();
          atualizarPersonagemNoCirculo(segundosDesdeUltimoQuadro); // parado: respira de frente
        }
        calcularPontoDeVista(anguloDaCamera, posicaoDaCamera, alvoDaCamera);
        enquadrarLugar(mundo.camera, posicaoDaCamera, alvoDaCamera, segundosDesdeUltimoQuadro);
      }

      // Por último: a cutscene mexe nos NPCs, no personagem e na câmera por cima do resto
      tocadorDeCutscene.atualizar(segundosDesdeUltimoQuadro);
      atualizarNavegacao();
      verificarTutoriaisDoHub();
      contarTempoJogado(segundosDesdeUltimoQuadro);
    },

    // Gestos do HUB: arrastar gira a câmera junto com o dedo; tocar no Quadro abre o menu dele.
    aoTocar: (toqueX, toqueY) => {
      if (estado !== 'parado' || estaOcupado()) return;
      const npc = procurarNpcTocado(toqueX, toqueY);
      if (npc) abrirMenuDoNpc(npc);
    },
    aoArrastar: (deslocamentoX) => {
      if (!estaOcupado()) arrastarCamera(deslocamentoX);
    },
    aoTerminarArrasto: () => soltarCamera(),
    // Deslize tão rápido que nem chegou a ser arrasto: vai para o lugar daquele lado
    // (com arrasto, o soltarCamera já cuidou e este é ignorado, porque o estado não é 'parado')
    // (o Editor de mapa, que abria com 5 deslizes para baixo, saiu na versão 0.20.65)
    aoDeslizar: (direcaoX, direcaoY, nomeDaDirecao) => {
      if (estaOcupado()) return;
      if (nomeDaDirecao === 'esquerda') comecarTrocaDeLugar(-1);
      else if (nomeDaDirecao === 'direita') comecarTrocaDeLugar(1);
    },
  };
}
