// Tela do HUB (jogando). O HUB é dividido em LUGARES fixos em círculo (lugaresDoHub.js):
// Tanques, Portão e Oficina. Num save novo, os NPCs (e os lugares deles) aparecem
// aos poucos (liberacaoDosNpcs.js, GDD 3.2). Não há joystick aqui:
// - arrastar o dedo para os lados gira a câmera JUNTO com o dedo (dedo para a esquerda = a
//   câmera vira para a esquerda) e o personagem corre junto pelo círculo. Ao soltar, a câmera
//   termina de girar até o lugar mais perto (ou até o próximo, se o dedo foi "jogado" rápido);
// - um deslize rápido (sem chegar a arrastar) leva ao lugar vizinho daquele lado;
// - tocar num NPC abre o menu dele (menuDoNpc.js), com zoom.
// Usa a mesma cena e câmera da escolha do save (mundoDoHub.js).
//
// Estados:
// - 'despertando': cena do tanque abrindo; o jogador só assiste;
// - 'indoAoLugar': depois de despertar, o personagem corre do tanque até o meio dos Tanques;
// - 'parado': no meio do lugar, de frente para a câmera; aceita arrastar e tocar;
// - 'arrastando': o dedo está girando a câmera;
// - 'trocandoDeLugar': o dedo soltou (ou foi um deslize rápido): a câmera termina de girar sozinha;
// - 'comNpc': menu de um NPC aberto (GDD 7).
//
// indiceDoLugar é a POSIÇÃO no círculo dos lugares que aparecem (lugaresVisiveis); o lugar
// de verdade é LUGARES_DO_HUB[lugaresVisiveis[indiceDoLugar]].
import * as THREE from 'three';
import { ESCALA_DOS_TANQUES_DO_HUB } from './hub.js';
import {
  LUGARES_DO_HUB, INDICE_DO_PORTAO, lugaresVisiveis, obterAnguloEntreLugares, organizarLugares,
  calcularPosicaoDoPersonagem, calcularAnguloDeFrenteParaACamera, calcularPontoDeVista,
} from './lugaresDoHub.js';
import { vestirJogador } from './jogador.js';
import { animarPersonagem } from './animacaoDoPersonagem.js';
import { criarMostraDeItem, criarModeloDaArmaParaMostrar } from './mostrarItem.js';
import { criarBotaoDoMatcap, fecharPainelDoMatcap } from './configuracoesDoMatcap.js';
import {
  enquadrarJogador, enquadrarTanque, enquadrarLugar, comecarTransicaoDeCamera, pularCameraParaOEnquadramento,
} from './camera.js';
import { definirJoystickHabilitado } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual, obterArmasEquipadas, marcarTutorialComoVisto, liberarNpcsNovos } from './save.js';
import { criarTutorial } from './tutorial.js';
import { criarMenuDoNpc, obterNomeDoNpc } from './menuDoNpc.js';
import { descreverEfeitos } from './itens.js';
import { esvaziarTanque, posicionarAberturaDoTanque } from './tanqueDeVidro.js';
import { comecarDespertar, atualizarDespertar } from './despertar.js';
import { mostrarSavesNosTanques, atualizarMundoDoHub } from './mundoDoHub.js';
import { clarearTela, escurecerTela } from './telaPreta.js';
import { TIPOS_DE_ARMA } from './armas.js';
import {
  criarTocadorDeCutscene, criarCenaDeComerPrato, criarCenaDeForjarArma, criarCenaDeEntrarNaMissao,
} from './cutscenes.js';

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
const VELOCIDADE_DA_CORRIDA_ATE_O_LUGAR = 5; // metros por segundo, depois de despertar
const VELOCIDADE_DE_VIRAR = 10; // quão rápido o corpo gira para a direção desejada
// Toque num NPC: vale se cair perto dele na tela (fração da largura da tela, para cada lado)
const LARGURA_DO_TOQUE_NO_NPC = 0.17;

// aoIrParaAMissao(missao): o jogador escolheu uma missão no Quadro de missões (ver missoes.js)
// aoAbrirEditorDeMapa(): escolheu o Editor de mapa no Quadro de missões
export function criarTelaDoHub({ mundo, aoIrParaAMissao, aoAbrirEditorDeMapa }) {
  const { jogador, despertar, npcsPorLugar } = mundo;
  let estado = 'despertando';
  let indiceDoTanqueAtual = 0;
  let voltouDeUmDesmaio = false; // mostra um aviso quando terminar de acordar
  // Posição no círculo do lugar atual (ou do mais perto, durante o giro). Os Tanques são sempre o 0.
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
  // Corrida do tanque até o meio dos Tanques (depois de despertar)
  const corrida = { inicio: new THREE.Vector3(), fim: new THREE.Vector3(), tempo: 0, duracao: 1 };

  // Vetores reaproveitados a cada quadro (para não criar lixo de memória)
  const posicaoDaCamera = new THREE.Vector3();
  const alvoDaCamera = new THREE.Vector3();
  const pontoNaTela = new THREE.Vector3();

  // ---------- Interface: nomes dos NPCs, bolinhas e barra de efeitos ----------
  const navegacao = document.getElementById('navegacaoDoHub');
  criarBotaoDoMatcap(navegacao, 'noHub'); // ⚙: aparece junto com a navegação
  const nomesDosNpcs = [...document.querySelectorAll('#nomesDosNpcs .nomeDoNpc')];
  const nomeDoLugar = document.getElementById('nomeDoLugar');
  const bolinhasDosLugares = document.getElementById('bolinhasDosLugares');
  let bolinhas = [];

  // Uma bolinha por lugar que aparece (refeita quando um lugar novo é liberado)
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

  // NPCs liberados do lugar atual. Refeita só quando o lugar muda (em mostrarPosicaoNoHub),
  // para não criar uma lista nova a cada quadro.
  let npcsDoLugarAtual = [];
  function obterNpcsDoLugarAtual() {
    return npcsDoLugarAtual;
  }

  // Barra dos efeitos da próxima missão (itens consumidos com o Cozinheiro, GDD 10.2)
  const barraDeEfeitos = document.getElementById('barraDeEfeitos');
  const efeitosNaBarra = document.getElementById('efeitosNaBarra');
  let efeitosMostrados = null; // ids dos itens que a barra mostra agora (texto, para comparar)

  // Só aparece com a navegação (no menu do NPC, o balão ocupa o alto da tela)
  function atualizarBarraDeEfeitos(navegacaoEstaAparecendo) {
    const idsDosItens = obterSaveAtual()?.efeitosDaProximaMissao || [];
    const deveAparecer = navegacaoEstaAparecendo && idsDosItens.length > 0;
    if (barraDeEfeitos.hidden === deveAparecer) barraDeEfeitos.hidden = !deveAparecer;
    const chave = idsDosItens.join(',');
    if (!deveAparecer || chave === efeitosMostrados) return;
    efeitosMostrados = chave;
    efeitosNaBarra.replaceChildren(...descreverEfeitos(idsDosItens).map((texto) => {
      const efeito = document.createElement('span');
      efeito.textContent = texto;
      return efeito;
    }));
  }

  function mostrarPosicaoNoHub() {
    nomeDoLugar.textContent = obterLugarAtual().nome;
    bolinhas.forEach((bolinha, indice) => bolinha.classList.toggle('atual', indice === indiceDoLugar));
    // Os Tanques não têm NPC (e alguns NPCs ainda não apareceram): os nomes que sobram somem
    npcsDoLugarAtual = npcsPorLugar[lugaresVisiveis[indiceDoLugar]].filter((npc) => npc.estaLiberado);
    const npcsDoLugar = npcsDoLugarAtual;
    nomesDosNpcs.forEach((nome, indice) => {
      const npc = npcsDoLugar[indice];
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

  // A navegação (bolinhas, nomes) aparece fora do menu e da cena do despertar
  function atualizarNavegacao() {
    const deveAparecer = estado === 'parado' || estado === 'arrastando' || estado === 'trocandoDeLugar';
    if (navegacao.hidden === deveAparecer) navegacao.hidden = !deveAparecer;
    atualizarBarraDeEfeitos(deveAparecer);
    if (!deveAparecer) return;
    obterNpcsDoLugarAtual().forEach((npc, indice) => {
      pontoNaTela.set(npc.modelo.position.x, npc.alturaDoNome, npc.modelo.position.z).project(mundo.camera);
      nomesDosNpcs[indice].style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
      nomesDosNpcs[indice].style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    });
  }

  // Pop-ups da primeira vez; ao terminar, o save guarda que já foram vistos
  const tutorial = criarTutorial({ aoTerminar: marcarTutorialComoVisto });

  // Cutscenes rápidas (cutscenes.js): comer o prato, forjar um facão e partir para a missão
  const tocadorDeCutscene = criarTocadorDeCutscene();

  const menuDoNpc = criarMenuDoNpc({
    aoSair: () => {
      estado = 'parado';
      npcDoMenu = null;
      comecarTransicaoDeCamera();
      tutorial.pausar(false);
      atualizarLiberacao(); // ex.: trouxe ingredientes: aparece o Cozinheiro
    },
    aoEscolherMissao: comecarEntradaNaMissao,
    aoAbrirEditorDeMapa: () => aoAbrirEditorDeMapa(),
    // Trocou ou melhorou um facão: veste o personagem de novo
    aoTrocarArmas: () => vestirJogador(jogador, obterSaveAtual().aparencia, obterArmasEquipadas()),
    aoComerPrato: (idsDosIngredientes, textoDosEfeitos, aoTerminar) => tocadorDeCutscene.tocar(criarCenaDeComerPrato({
      cozinheiro: npcDoMenu, idsDosIngredientes, textoDosEfeitos, aoTerminar,
    })),
    // Forjou: marteladas do Ferreiro e depois o personagem mostra a arma nova
    aoForjarArma: (arma, aoTerminar) => tocadorDeCutscene.tocar(criarCenaDeForjarArma({
      ferreiro: npcDoMenu, camera: mundo.camera,
      aoTerminar: () => {
        vestirJogador(jogador, obterSaveAtual().aparencia, obterArmasEquipadas());
        mostrarArma(arma, 'Nova arma: ' + TIPOS_DE_ARMA[arma.tipo].nome + '!', aoTerminar);
      },
    })),
    // Escolheu uma arma no Baú: o personagem mostra a arma
    aoMostrarArma: (arma, aoTerminar) => mostrarArma(arma, TIPOS_DE_ARMA[arma.tipo].nome, aoTerminar),
  });

  // Mostrar a arma (mostrarItem.js): o personagem vira para a câmera com a arma na mão erguida
  const mostraDeItem = criarMostraDeItem();
  let aoTerminarDeMostrar = null;
  function mostrarArma(arma, texto, aoTerminar) {
    aoTerminarDeMostrar = aoTerminar;
    mostraDeItem.comecar(jogador, mundo.cena, criarModeloDaArmaParaMostrar(arma.tipo, { usarCurvatura: true }), texto);
  }
  function atualizarMostraDeItem(segundosDesdeUltimoQuadro) {
    if (!mostraDeItem.estaMostrando()) return;
    const posicao = jogador.modelo.position;
    mostraDeItem.atualizar(segundosDesdeUltimoQuadro, jogador, Math.atan2(mundo.camera.position.x - posicao.x, mundo.camera.position.z - posicao.z));
    mostraDeItem.aproximarCamera(mundo.camera, jogador);
    if (!mostraDeItem.estaMostrando() && aoTerminarDeMostrar) {
      const aoTerminar = aoTerminarDeMostrar;
      aoTerminarDeMostrar = null;
      aoTerminar();
    }
  }
  const estaOcupado = () => tocadorDeCutscene.estaTocando() || mostraDeItem.estaMostrando();

  // Escolheu a missão no Quadro: o personagem corre para o Portão (cutscene) e parte
  function comecarEntradaNaMissao(missao) {
    estado = 'entrandoNaMissao';
    tutorial.pausar(true);
    tocadorDeCutscene.tocar(criarCenaDeEntrarNaMissao({
      nomeDaMissao: missao.nome,
      correr: correrParaOPortao,
      escurecer: () => escurecerTela(''),
      aoTerminar: () => aoIrParaAMissao(missao),
    }));
  }

  // Na cutscene da missão: vira de costas para a câmera e corre para a frente do lugar
  function correrParaOPortao(segundosDesdeUltimoQuadro, velocidade) {
    // Frente do lugar (do centro para fora, igual a calcularFrente, sem criar objeto no loop)
    const anguloDoLugar = obterLugarAtual().angulo;
    const frenteX = Math.sin(anguloDoLugar);
    const frenteZ = -Math.cos(anguloDoLugar);
    const velocidadeDeGiro = virarCorpoPara(Math.atan2(frenteX, frenteZ), segundosDesdeUltimoQuadro);
    jogador.modelo.position.x += frenteX * velocidade * segundosDesdeUltimoQuadro;
    jogador.modelo.position.z += frenteZ * velocidade * segundosDesdeUltimoQuadro;
    animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDesdeUltimoQuadro, 1, velocidadeDeGiro);
  }

  // ---------- Lugares ----------

  // Preposição de cada lugar no aviso ("na Oficina", "no Portão")
  const PREPOSICOES_DOS_LUGARES = { tanques: 'nos', portao: 'no', oficina: 'na' };

  // Libera os NPCs que o jogador já pode usar (GDD 3.2), mostra/esconde NPCs e lugares e,
  // se o círculo mudou, recoloca o personagem no mesmo lugar em que estava. Avisa quem apareceu.
  function atualizarLiberacao() {
    const save = obterSaveAtual();
    if (!save) return;
    const novos = liberarNpcsNovos();
    const lugarAntes = lugaresVisiveis[indiceDoLugar];
    if (organizarLugares(save.npcsLiberados)) {
      montarBolinhas();
      colocarNoLugar(Math.max(0, lugaresVisiveis.indexOf(lugarAntes)));
    } else {
      mostrarPosicaoNoHub();
    }
    if (novos.length === 0) return;
    const avisos = novos.map((idDoNpc) => {
      const lugar = LUGARES_DO_HUB.find((cadaLugar) => cadaLugar.npcs.includes(idDoNpc));
      return obterNomeDoNpc(idDoNpc) + ' ' + PREPOSICOES_DOS_LUGARES[lugar.id] + ' ' + lugar.nome;
    });
    mostrarAvisoDeGesto((novos.length === 1 ? 'Novo: ' : 'Novos: ') + avisos.join(' · ') + '!');
  }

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
      colocarNoLugar(calcularIndiceDoAngulo(troca.anguloFinal), true); // volta o ângulo para 0 a 2π
      estado = 'parado';
      if (indiceDoLugar !== troca.indiceAntes) tutorial.avisarQueTrocouDeLugar();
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

  // Depois de despertar: corre do tanque até o meio do lugar dos Tanques
  function comecarCorridaAteOLugar() {
    estado = 'indoAoLugar';
    corrida.inicio.copy(jogador.modelo.position);
    calcularPosicaoDoPersonagem(0, corrida.fim); // os Tanques ficam sempre no ângulo 0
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
      atualizarLiberacao(); // NPCs que o jogador já pode usar aparecem agora (com aviso)
      // Primeira vez jogando: começa o tutorial
      if (!obterSaveAtual().tutorialVisto) tutorial.comecar();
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
    vestirJogador(jogador, obterSaveAtual().aparencia, obterArmasEquipadas());
    jogador.modelo.visible = true;
    jogador.sombra.visible = true;
    atualizarLiberacao(); // o que trouxe da missão pode liberar NPCs novos
    colocarNoLugar(lugaresVisiveis.indexOf(INDICE_DO_PORTAO));
    estado = 'parado';
    pularCameraParaOEnquadramento();
  }

  return {
    cena: mundo.cena,
    camera: mundo.camera,
    usaJoystick: false, // no HUB, arrastar gira a câmera entre os lugares (o joystick é só das missões)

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
      // Mostra só os NPCs e lugares já liberados neste save (os novos aparecem depois do despertar)
      organizarLugares(obterSaveAtual().npcsLiberados);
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
      jogador.modelo.visible = true;
      comecarDespertar(despertar, mundo.tanquesDoHub[indiceDoTanque], ESCALA_DOS_TANQUES_DO_HUB, jogador);
      estado = 'despertando'; // durante o despertar o jogador só assiste
    },

    sair() {
      mostraDeItem.parar(jogador);
      aoTerminarDeMostrar = null;
      fecharPainelDoMatcap();
      tutorial.esconder();
      menuDoNpc.esconder();
      navegacao.hidden = true;
      barraDeEfeitos.hidden = true;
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
        enquadrarTanque(mundo.camera, npcDoMenu.modelo.position, tipo, segundosDesdeUltimoQuadro, obterLugarAtual().angulo);
      } else {
        if (estado === 'indoAoLugar') {
          atualizarCorridaAteOLugar(segundosDesdeUltimoQuadro);
        } else if (estado === 'entrandoNaMissao') {
          // a cutscene (abaixo) move o personagem; a câmera fica olhando o lugar
        } else {
          if (estado === 'trocandoDeLugar') atualizarTrocaDeLugar(segundosDesdeUltimoQuadro);
          if (estado !== 'parado') atualizarLugarMaisPerto();
          atualizarPersonagemNoCirculo(segundosDesdeUltimoQuadro); // parado: respira de frente
        }
        calcularPontoDeVista(anguloDaCamera, posicaoDaCamera, alvoDaCamera);
        enquadrarLugar(mundo.camera, posicaoDaCamera, alvoDaCamera, segundosDesdeUltimoQuadro);
      }

      atualizarMostraDeItem(segundosDesdeUltimoQuadro);
      // Por último: a cutscene mexe nos NPCs, no personagem e na câmera por cima do resto
      tocadorDeCutscene.atualizar(segundosDesdeUltimoQuadro);
      atualizarNavegacao();
      tutorial.atualizar(segundosDesdeUltimoQuadro);
      contarTempoJogado(segundosDesdeUltimoQuadro);
    },

    // Gestos do HUB: arrastar gira a câmera junto com o dedo; tocar num NPC abre o menu dele.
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
    aoDeslizar: (direcaoX, direcaoY, nomeDaDirecao) => {
      if (estaOcupado()) return;
      if (nomeDaDirecao === 'esquerda') comecarTrocaDeLugar(-1);
      else if (nomeDaDirecao === 'direita') comecarTrocaDeLugar(1);
    },
  };
}
