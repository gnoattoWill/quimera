// Tela da fase (desde a versão 1.0.3 é a única tela do jogo: sem HUB, tanques nem Quadro de
// missões). Abre na tela de início: câmera perto do macaquinho, "QUIMERA" e "Toque para
// começar". O toque afasta a câmera e já começa a contagem para a primeira onda.
// Mapas (versão 0.20.65: os mapas grandes do Cerrado e da Caatinga saíram):
// - 'arena' (mapaDaArena.js): as fases do Arcade (o Labirinto saiu na versão 0.20.67).
// Sem itens nem coleta desde a versão 1.0.1 (decisão do dono): mob derrotado some na fumaça.
// Fim da fase (GDD 8 e 9.4):
// - chefe derrotado: a fase fica marcada como completa no save, contagem de 15 s e volta à
//   tela de início; durante a contagem o jogador não leva dano;
// - 3 estrelinhas na cabeça (3 golpes seguidos, versão 1.0.6): desmaio. O personagem cai, a tela escurece e volta a tela de início (a fase
//   recomeça do zero), sem perder nada.
//
// Cada mapa é um objeto com: cena, obstaculos, limite, posicaoInicial, anguloInicial,
// inicioDaNeblina, fimDaNeblina, bonecos, armadilhas, mobsDoMapa, chefe (ou null), chefes e,
// se quiser, reiniciar() (chamado toda vez que o jogador entra).
// Gestos (GDD 5.2): na missão o jogador está sempre no modo de ataque.
// - toque rápido = F (golpe fraco); segurar = S (golpe forte); a ordem faz os combos (armas.js);
// - deslizar para cima = pular (no chão); para baixo = mergulho (no ar); no chão não faz nada
//   (versão 0.20.21: a pistola e o canhão saíram e não há mais o que recarregar);
// - arrastar = andar; pinça = zoom.
// Sem mira travada e sem números de dano (versão 0.20.14, decisão do dono). No lugar, o
// contador do combo; e com um chefe perto a câmera mostra os dois juntos.
import { Vector3 } from 'three';
import { criarDetectorDeJogadorEscondido, mostrarContornoEscondido } from './contornoEscondido.js';
import { criarArena } from './mapaDaArena.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import { animarNoAr, pararPoseNoAr } from './poseNoAr.js';
import {
  criarCamera, enquadrarJogador, enquadrarJogadorEAlvo, multiplicarZoom, ajustarNeblinaACamera, pularCameraParaOEnquadramento, tremerCamera,
  enquadrarRostoDoJogador, comecarTransicaoDeCamera,
} from './camera.js';
import { joystick, definirJoystickHabilitado } from './entrada.js';
import { escurecerTela, clarearTela } from './telaPreta.js';
import {
  contarTempoJogado, obterSaveAtual, obterArmasEquipadas, marcarMissaoComoCompleta,
} from './save.js';
import {
  tentarMostrarProximoTutorial, TUTORIAIS_DA_MISSAO, TUTORIAIS_DO_FIM_DA_MISSAO, registrarAcaoDoTutorial, esconderPopupDeAcao,
} from './tutoriais.js';
import { definirTerreno, obterAlturaDoChao, estaNoAr, DIFERENCA_DE_ALTURA_PARA_ACERTAR } from './terreno.js';
import { criarOndasDeImpacto, criarNuvensDeFumaca } from './efeitosDeParticulas.js';
import { criarEstrelinhas, deixarEstrelasSumirem } from './estrelinhas.js';
import { tocarTapa, atualizarMacaco } from './sons.js';
import { ARCADES } from './missoes.js';
import {
  escolherMobsDaOnda, acharLugarEmVolta, TEMPO_ANTES_DA_PRIMEIRA_ONDA, TEMPO_ENTRE_AS_ONDAS,
  TEMPO_PARADO_AO_APARECER, ATRASO_DO_ATAQUE_NO_ARCADE,
} from './arcade.js';
import { criarBarraDoMenu } from './barraDoMenu.js';
import {
  criarEstadoDeCombate, tentarAtacar, causarDanoNoJogador,
  atualizarCombate, medirMultiplicadorDeVelocidade, cortarRecuperacaoParaAndar,
  tentarEsquivar,
  equiparArmasNoCombate,
} from './combate.js';
import {
  atualizarMobPego, trocarMobCapturado, esconderArmaDoJogador,
} from './mobPego.js';
import { comecarTapa, atualizarTapa, cancelarTapa } from './tapa.js';
import { comecarProximaDanca, dancar, pararDeDancar, lerDancaAtual } from './dancas.js';
import { criarRastrosDaArma, atualizarRastrosDaArma, limparRastrosDaArma, lerCorteDaArma } from './rastroDaArma.js';
import { criarSangue } from './sangue.js';

const JOYSTICK_PARADO = { estaAtivo: false, direcaoX: 0, direcaoY: 0 };
const rastrosDaArma = criarRastrosDaArma(); // rastro da lâmina no golpe (rastroDaArma.js)
// Câmera com chefe (decisão do dono): chefe perto, a câmera mostra ele e o personagem juntos
// Sem barra de vida, números de dano, barras dos inimigos, minimapa nem mapa desde a versão
// 1.0.6 (decisão do dono): quem apanha mostra estrelinhas na cabeça (estrelinhas.js).
const TAMANHO_DA_FUMACA_DO_MOB = 1.2; // mob morto some numa fumaça (versão 0.20.63)
const FRACAO_DO_SANGUE_PARA_FORA = 0.35; // do meio do alvo até o jogador
const ALTURA_DO_NUMERO_NO_MOB = 1.6;
const ALTURA_DAS_ESTRELINHAS_NO_JOGADOR = 2.15; // metros acima dos pés (em cima do cabelo)
const DISTANCIA_PARA_ENQUADRAR_O_CHEFE = 16; // metros: começa a enquadrar
const DISTANCIA_PARA_SOLTAR_O_CHEFE = 22; // metros: volta a seguir só o personagem (folga para não ficar trocando)

// Como criar cada mapa (cada um é criado só na primeira vez que o jogador entra nele)
const CRIADORES_DOS_MAPAS = {
  arena: criarArena, // arena redonda do Arcade (versão 0.20.60, mapaDaArena.js)
};
const TEMPO_DO_AVISO_DE_VITORIA = 3.5; // segundos
// Mira automática (versão 0.20.26, decisão do dono): perto de um alvo, o personagem fica sempre
// de frente para ele. Distâncias até a borda do alvo (o raio dele conta), em metros.
const ALCANCE_DA_MIRA = 3.5; // começa a mirar
const ALCANCE_PARA_SOLTAR_A_MIRA = 5; // já mirando, solta passando disso
// Lançador: segundos entre o toque e o deslize para cima (versão 0.20.53)
// Captura pelo toque (versão 0.20.70): o dedo precisa cair a até tantos pixels do meio do mob
// Dano no jogador (versão 0.20.70, decisão do dono): ele pisca enquanto não pode levar outro golpe
const PISCADAS_POR_SEGUNDO = 8;
const DURACAO_DA_CONTAGEM_DO_FIM = 15; // segundos (GDD 8)
// Desmaio: tempo do tombo, quando a tela começa a escurecer e quando volta à tela de início
const DURACAO_DO_TOMBO = 0.6;
const MOMENTO_DE_ESCURECER = 0.9;
const MOMENTO_DE_RECOMECAR = 3.0;


// aoRecomecar(): fim da fase (vitória, desmaio ou desistência): a tela entra de novo e volta à
// tela de início, com a fase do zero.
export function criarTelaDeMissao({ aoRecomecar }) {
  const camera = criarCamera();
  const detectarJogadorEscondido = criarDetectorDeJogadorEscondido();
  const jogador = criarJogador();
  // Estrelinhas dos golpes levados (versão 1.0.6): com 3 o jogador desmaia
  const estrelinhasDoJogador = criarEstrelinhas(jogador.modelo, ALTURA_DAS_ESTRELINHAS_NO_JOGADOR);
  jogador.mostraContornoEscondido = true; // atrás de parede, ponte ou plataforma: contorno preto
  const mapasCriados = {};
  let mapa = null;
  // Chefes que aparecem: o da missão de chefe; na exploração (versão 0.20.10), todos os do mapa
  let chefesAtivos = [];
  let combate = criarEstadoDeCombate();
  let estaAtiva = false;
  // Tela de início (versão 1.0.3): câmera perto do macaquinho, esperando o toque
  let estaNaTelaDeInicio = false;
  const telaDeBloqueio = document.getElementById('telaDeBloqueio');

  // ---------- HUD ----------
  const hud = document.getElementById('hudDoCombate');
  // Voltar ao início (desistir): a pergunta abre pela barra do menu (versão 0.20.35; antes eram 5 deslizes para baixo)
  const confirmacaoDeVoltar = document.getElementById('confirmacaoDeVoltar');
  const botaoConfirmarVoltar = document.getElementById('botaoConfirmarVoltar');
  let chefeEnquadrado = null; // chefe que a câmera está mostrando junto com o personagem
  const avisoDeVitoria = document.getElementById('avisoDeVitoria');
  // Quem apanha dos golpes: bonecos, mobs e chefes
  let alvosDosGolpes = [];
  // Mira automática: mobs e chefes primeiro; sem nenhum perto, os bonecos
  let alvosPrincipaisDaMira = [];
  let alvosSecundariosDaMira = [];
  let tempoDoAvisoDeVitoria = 0;
  let estavaPiscando = false;
  let tempoDaContagemDoFim = 0; // > 0: objetivo cumprido, contando para voltar
  let tempoDesmaiado = -1; // >= 0: desmaiou (conta o tempo desde o desmaio)
  const contagemDoFim = document.getElementById('contagemDoFim');
  const botaoVoltarNoFimDaMissao = document.getElementById('botaoVoltarNoFimDaMissao');
  const botaoProximaOnda = document.getElementById('botaoProximaOnda');
  const objetivoDaMissao = document.getElementById('objetivoDaMissao');
  const barraDoMenu = criarBarraDoMenu({
    aoPedirVoltar: () => {
      if (estaAtiva && tempoDesmaiado < 0) confirmacaoDeVoltar.hidden = false;
    },
  });
  // Partículas (efeitosDeParticulas.js)
  const ondasDeImpacto = criarOndasDeImpacto(); // onde o ataque aéreo bate no chão
  const nuvensDeFumaca = criarNuvensDeFumaca(); // mobs mortos somem nela; no arcade, os das ondas aparecem nela
  const sangue = criarSangue(); // jato de sangue quando o golpe acerta mob ou chefe (sangue.js)
  const direcaoDoCorte = new Vector3();
  const pontaDaLamina = new Vector3();

  let missao = ARCADES[0]; // missão atual (ver missoes.js)
  let progressoDaMissao = 0; // chefes derrotados (o arcade conta as ondas à parte)
  // Arcade (versão 0.20.58, GDD 8.1): -1 antes da primeira onda; igual a ondas.length = o chefe
  let indiceDaOnda = -1;
  let tempoAteAProximaOnda = -1; // > 0: contando para a próxima onda (ou o chefe)
  let totalDaOnda = 0;
  let mortosNaOnda = 0;
  let chefeDoArcade = null; // o chefe da fase, escondido até as ondas acabarem
  const mobsDaOnda = new Set(); // os mobs vivos da onda atual
  const capturadosNaOnda = new Set(); // mobs da onda atual que estão (ou estavam) na mão do jogador
  const lugarDoMobDaOnda = { x: 0, z: 0, y: 0 };
  // Ações para os tutoriais (verificarAcoesDoTutorial): como estava no quadro anterior
  let golpeDoQuadroAnterior = null;
  let estavaAndando = false;

  // O que mobs e chefes precisam saber do mundo (um objeto só, reaproveitado a cada quadro)
  const contextoDosInimigos = {
    posicaoDoJogador: jogador.modelo.position,
    limiteDoMapa: 0,
    obstaculos: [],
    mobsDoMapa: null,
    chefeEstaLutando: false, // algum chefe está brigando com o jogador (mobs mais calmos)
    inimigos: [], // mobs e chefes: o tatu jogado acerta estes (versão 0.20.69)
    // origemY: altura dos pés de quem atacou (andares); sem ela, o chão do andar 0
    // emSequencia: segunda patada da garra rápida (acerta mesmo logo depois da primeira)
    // lancaLonge: golpe de chefe, que joga o personagem longe (combate.js)
    // atordoa (versão 0.20.59): golpe forte de chefe, que deixa o jogador atordoado
    ferirJogador(dano, origemX, origemZ, tremor = 0.08, origemY = undefined, emSequencia = false, lancaLonge = false, atordoa = false) {
      // Desmaiado ou com o objetivo cumprido, não leva mais dano
      if (tempoDesmaiado >= 0 || tempoDaContagemDoFim > 0) return;
      // Um em cima do planalto e o outro embaixo: o ataque não alcança
      if (Math.abs((origemY ?? obterAlturaDoChao(origemX, origemZ)) - jogador.modelo.position.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) return;
      if (causarDanoNoJogador(combate, jogador, dano, origemX, origemZ, emSequencia, lancaLonge, atordoa)) {
        tremerCamera(tremor);
      }
    },
    tremerCamera,
    // Mob jogado para baixo pelo mergulho batendo no chão (versão 0.20.52): a mesma poeira
    mostrarImpactoNoChao(x, y, z) {
      ondasDeImpacto.emitir(x, y, z);
    },
  };

  // Liga os avisos do mapa recém-criado (golpes, mortes, chefes)
  function ligarMapaNovo(novoMapa) {
    for (const mob of novoMapa.mobsDoMapa.mobs) {
      mob.aoLevarGolpe = () => {
        tocarTapa();
        espirrarSangue(mob, mob.regras.alturaDoNumero ?? ALTURA_DO_NUMERO_NO_MOB);
      };
      // Morreu (versão 0.20.63, decisão do dono): some na hora numa fumaça (sem carne desde a 1.0.1).
      // Bicho capturado (versão 0.20.70, mobPego.js): o derrotado pelo bicho vira o bicho novo;
      // capturar conta como derrotar para a onda; perdido (o jogador apanhou), volta a contar
      mob.aoSerDerrotado = (mobDerrotado) => tempoDesmaiado < 0 && trocarMobCapturado(combate, jogador, mobDerrotado);
      mob.aoSerCapturado = (mobCapturado) => {
        registrarAcaoDoTutorial('capturar');
        if (missao.tipo !== 'arcade' || !mobsDaOnda.has(mobCapturado)) return;
        capturadosNaOnda.add(mobCapturado);
        contarMobDaOnda(mobCapturado);
      };
      mob.aoSerSoltoPeloJogador = (mobSolto) => {
        const temOndaLutando = missao.tipo === 'arcade' && tempoAteAProximaOnda < 0 && indiceDaOnda >= 0 && indiceDaOnda < missao.ondas.length;
        if (!temOndaLutando || mobsDaOnda.has(mobSolto)) return;
        mobsDaOnda.add(mobSolto);
        // Era desta onda: volta a faltar. Veio de uma onda anterior: é um inimigo a mais nesta
        if (capturadosNaOnda.delete(mobSolto)) mortosNaOnda = Math.max(0, mortosNaOnda - 1);
        else totalDaOnda += 1;
        mostrarObjetivo();
      };
      mob.aoMorrer = () => {
        registrarAcaoDoTutorial('derrotarMob');
        nuvensDeFumaca.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_FUMACA_DO_MOB);
        if (missao.tipo === 'arcade' && mobsDaOnda.has(mob)) contarMobDaOnda(mob);
      };
    }
    // Chefes do mapa (Capelobo e Mula): sangue e aviso de vitória
    for (const chefe of Object.values(novoMapa.chefes || {})) {
      chefe.aoLevarGolpe = () => {
        tocarTapa();
        espirrarSangue(chefe, chefe.alturaDoNumero);
      };
      chefe.aoSerDerrotado = () => {
        avisoDeVitoria.textContent = chefe.nome.toUpperCase() + (chefe.ehFeminino ? ' DERROTADA!' : ' DERROTADO!');
        avisoDeVitoria.hidden = false;
        tempoDoAvisoDeVitoria = TEMPO_DO_AVISO_DE_VITORIA;
        if (missao.tipo === 'chefe' || missao.tipo === 'arcade') avancarMissao(false);
      };
    }
    return novoMapa;
  }

  // Monta (ou reaproveita) o mapa pedido e liga tudo nele
  function prepararMapa(idDoMapa) {
    if (!mapasCriados[idDoMapa]) mapasCriados[idDoMapa] = ligarMapaNovo(CRIADORES_DOS_MAPAS[idDoMapa]());
    if (mapa) mapa.cena.remove(jogador.modelo);
    mapa = mapasCriados[idDoMapa];
    definirTerreno(mapa.arena || null); // arena redonda com as pedras (versão 1.0.6)
    mapa.cena.add(jogador.modelo);
    mapa.cena.add(rastrosDaArma.grupo);
    limparRastrosDaArma(rastrosDaArma);
    mapa.reiniciar?.();
    // Arcade: os mobs do mapa somem; eles voltam aos poucos, nas ondas
    if (missao.tipo === 'arcade') mapa.mobsDoMapa.guardarTodos();

    contextoDosInimigos.limiteDoMapa = mapa.limite;
    contextoDosInimigos.obstaculos = mapa.obstaculos;
    contextoDosInimigos.mobsDoMapa = mapa.mobsDoMapa;
    // Chefes: nenhum no começo. No arcade, o da fase entra depois da última onda
    // (chamarChefeDoArcade); os outros ficam escondidos e parados.
    const chefesDoMapa = mapa.chefes || {};
    chefeDoArcade = missao.tipo === 'arcade' ? chefesDoMapa[missao.idDoChefe] || null : null;
    chefesAtivos = [];
    for (const chefe of Object.values(chefesDoMapa)) chefe.modelo.visible = false;
    alvosDosGolpes = [...mapa.bonecos, ...mapa.mobsDoMapa.mobs];
    alvosDosGolpes.push(...chefesAtivos);
    alvosPrincipaisDaMira = [...mapa.mobsDoMapa.mobs, ...chefesAtivos];
    alvosSecundariosDaMira = [...mapa.bonecos];

    // Só para testes automáticos (index.html?depurar): deixa ler o estado do mapa
    if (new URLSearchParams(window.location.search).has('depurar')) {
      window.depuracaoDoMapa = { mapa, jogador, camera, lerDancaAtual, lerCombate: () => combate, lerProgresso: () => progressoDaMissao, lerChefes: () => chefesAtivos };
    }
  }
  // Partículas na cena do mapa atual (entrada na missão)
  function colocarEfeitosNaCena() {
    ondasDeImpacto.colocarNaCena(mapa.cena);
    nuvensDeFumaca.colocarNaCena(mapa.cena);
    sangue.colocarNaCena(mapa.cena);
  }

  // Levou dano: pisca enquanto não pode levar outro golpe (a esquiva também protege, sem piscar)
  function piscarAoLevarDano() {
    const estaPiscando = combate.tempoSemDano > 0 && !combate.esquiva && tempoDesmaiado < 0;
    if (estaPiscando) jogador.modelo.visible = Math.floor(combate.tempoSemDano * PISCADAS_POR_SEGUNDO * 2) % 2 === 0;
    else if (estavaPiscando || tempoDesmaiado < 0) jogador.modelo.visible = true;
    estavaPiscando = estaPiscando;
  }

  // Põe o personagem no ponto de início do mapa, de pé, olhando para o norte
  function colocarJogadorNoInicio() {
    jogador.modelo.position.set(mapa.posicaoInicial.x, mapa.posicaoInicial.y ?? obterAlturaDoChao(mapa.posicaoInicial.x, mapa.posicaoInicial.z), mapa.posicaoInicial.z);
    jogador.alturaDoDesmaio = undefined;
    jogador.anguloDoCorpo = mapa.anguloInicial;
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    jogador.modelo.rotation.z = 0;
  }

  botaoConfirmarVoltar.addEventListener('click', () => {
    confirmacaoDeVoltar.hidden = true;
    if (estaAtiva && tempoDesmaiado < 0) aoRecomecar();
  });
  document.getElementById('botaoContinuarNaMissao').addEventListener('click', () => {
    confirmacaoDeVoltar.hidden = true;
  });

  // Botão grande embaixo, que aparece com a missão cumprida: volta sem esperar a contagem
  botaoVoltarNoFimDaMissao.addEventListener('click', () => {
    if (!estaAtiva || tempoDaContagemDoFim <= 0) return;
    registrarAcaoDoTutorial('voltarAoInicio');
    aoRecomecar();
  });

  // Arcade (versão 0.20.61, pedido do dono): pula o resto do intervalo e chama já a próxima onda
  // (ou o chefe)
  botaoProximaOnda.addEventListener('click', () => {
    if (!estaAtiva || tempoAteAProximaOnda <= 0 || tempoDesmaiado >= 0) return;
    tempoAteAProximaOnda = -1;
    comecarProximaOnda();
  });


  // Objetivo da missão (ex.: "Seriemas 1/3") no canto esquerdo: sempre na tela, meio transparente
  // (versão 0.20.38); quando muda, acende um instante (animação do CSS). 
  function mostrarObjetivo() {
    objetivoDaMissao.hidden = false;
    const cumprida = progressoDaMissao >= missao.quantidade;
    objetivoDaMissao.textContent = (cumprida ? '✓ ' : '') + escreverObjetivo();
    objetivoDaMissao.classList.toggle('cumprida', cumprida);
    objetivoDaMissao.classList.remove('mostrando');
    void objetivoDaMissao.offsetWidth; // reinicia a animação
    objetivoDaMissao.classList.add('mostrando');
  }

  // Texto do objetivo: "Seriemas 1/3"; no arcade, "Onda 2/3: 1/4" e depois o nome do chefe
  function escreverObjetivo() {
    if (missao.tipo !== 'arcade') return missao.nomeDoAlvo + ' ' + Math.min(progressoDaMissao, missao.quantidade) + '/' + missao.quantidade;
    const quantidadeDeOndas = missao.ondas.length;
    if (indiceDaOnda < 0) return 'Prepare-se!';
    if (indiceDaOnda < quantidadeDeOndas) return 'Onda ' + (indiceDaOnda + 1) + '/' + quantidadeDeOndas + ': ' + mortosNaOnda + '/' + totalDaOnda;
    return 'Chefe: ' + missao.nomeDoAlvo;
  }

  // ---------- Arcade (versão 0.20.58, GDD 8.1) ----------

  // Aviso grande no meio da tela ("ONDA 2", "CHEFE!"), o mesmo da vitória
  function mostrarAvisoGrande(texto) {
    avisoDeVitoria.textContent = texto;
    avisoDeVitoria.hidden = false;
    tempoDoAvisoDeVitoria = TEMPO_DO_AVISO_DE_VITORIA;
  }

  // Começo da fase: nenhuma onda ainda; a primeira vem logo depois do toque na tela de início
  function prepararArcade() {
    indiceDaOnda = -1;
    totalDaOnda = 0;
    mortosNaOnda = 0;
    mobsDaOnda.clear();
    tempoAteAProximaOnda = missao.tipo === 'arcade' ? TEMPO_ANTES_DA_PRIMEIRA_ONDA : -1;
  }

  // Próxima onda: os mobs aparecem em volta do jogador, já correndo (ou voando) atrás dele.
  // Depois da última onda, entra o chefe.
  function comecarProximaOnda() {
    contagemDoFim.hidden = true;
    botaoProximaOnda.hidden = true;
    mapa.mobsDoMapa.guardarTodos(true); // o bicho capturado continua na mão (versão 0.20.70)
    indiceDaOnda += 1;
    if (indiceDaOnda >= missao.ondas.length) {
      chamarChefeDoArcade();
      return;
    }
    const escolhidos = escolherMobsDaOnda(mapa.mobsDoMapa, missao.ondas[indiceDaOnda]);
    mobsDaOnda.clear();
    capturadosNaOnda.clear();
    escolhidos.forEach((mob, indice) => {
      acharLugarEmVolta(jogador.modelo.position, indice, escolhidos.length, mapa.limite, lugarDoMobDaOnda);
      mapa.mobsDoMapa.chamarMob(mob, lugarDoMobDaOnda.x, lugarDoMobDaOnda.z, lugarDoMobDaOnda.y, TEMPO_PARADO_AO_APARECER, ATRASO_DO_ATAQUE_NO_ARCADE);
      nuvensDeFumaca.emitir(lugarDoMobDaOnda.x, lugarDoMobDaOnda.y, lugarDoMobDaOnda.z, 1.2);
      mobsDaOnda.add(mob);
    });
    totalDaOnda = escolhidos.length;
    mortosNaOnda = 0;
    mostrarAvisoGrande('ONDA ' + (indiceDaOnda + 1));
    mostrarObjetivo();
    // Sem mobs livres no mapa (não deveria acontecer): pula para a próxima
    if (totalDaOnda === 0) tempoAteAProximaOnda = TEMPO_ENTRE_AS_ONDAS;
  }

  // Um mob da onda morreu: conta; o último faz a próxima onda vir depois de uma folga
  function contarMobDaOnda(mob) {
    if (tempoDesmaiado >= 0) return;
    mobsDaOnda.delete(mob);
    mortosNaOnda += 1;
    mostrarObjetivo();
    if (mobsDaOnda.size > 0) return;
    // Onda vencida (versão 0.20.60, decisão do dono): intervalo com contador
    tempoAteAProximaOnda = TEMPO_ENTRE_AS_ONDAS;
    const ehAUltima = indiceDaOnda + 1 >= missao.ondas.length;
    mostrarAvisoGrande(ehAUltima ? 'ONDAS VENCIDAS!' : 'ONDA VENCIDA!');
  }

  // Contador do intervalo ("Onda 2 em 7", "Chefe em 3"), no lugar da contagem do fim da missão
  function mostrarContagemDaOnda() {
    const proxima = indiceDaOnda + 1;
    const nome = proxima >= missao.ondas.length ? 'Chefe' : 'Onda ' + (proxima + 1);
    contagemDoFim.innerHTML = nome + ' em <span>' + Math.ceil(tempoAteAProximaOnda) + '</span>';
    contagemDoFim.hidden = false;
    botaoProximaOnda.hidden = false;
  }

  // O chefe da fase aparece no lugar dele na arena e passa a contar como alvo (golpes e mira)
  function chamarChefeDoArcade() {
    mostrarObjetivo();
    const chefe = chefeDoArcade;
    if (!chefe || chefesAtivos.includes(chefe)) return;
    chefe.modelo.visible = true;
    nuvensDeFumaca.emitir(chefe.x, chefe.modelo.position.y, chefe.z, 3); // entra numa fumaça grande
    chefesAtivos.push(chefe);
    alvosDosGolpes.push(chefe);
    alvosPrincipaisDaMira.push(chefe);
    mostrarAvisoGrande('CHEFE: ' + chefe.nome.toUpperCase() + '!');
  }

  function atualizarOndas(segundos) {
    if (tempoAteAProximaOnda < 0) return;
    tempoAteAProximaOnda -= segundos;
    if (tempoAteAProximaOnda > 0) {
      mostrarContagemDaOnda();
      return;
    }
    tempoAteAProximaOnda = -1;
    comecarProximaOnda();
  }

  // ---------- Mira automática (versão 0.20.26, GDD 9.4) ----------

  // O alvo ainda conta: vivo, visível, no mesmo andar e a até "alcance" metros da borda dele
  function podeMirarEm(alvo, alcance) {
    if (alvo.podeSerAcertado === false || (alvo.modelo && !alvo.modelo.visible)) return false;
    const posicao = jogador.modelo.position;
    const alturaDoAlvo = alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z);
    if (Math.abs(alturaDoAlvo - posicao.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) return false;
    return Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) - (alvo.raio || 0) <= alcance;
  }

  // O mais perto da lista que está no alcance (ou null)
  function acharAlvoMaisPerto(alvos) {
    const posicao = jogador.modelo.position;
    let maisPerto = null;
    let menorDistancia = Infinity;
    for (const alvo of alvos) {
      if (!podeMirarEm(alvo, ALCANCE_DA_MIRA)) continue;
      const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) - (alvo.raio || 0);
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        maisPerto = alvo;
      }
    }
    return maisPerto;
  }

  // A cada quadro: mantém o alvo enquanto ele estiver a até 5 m; senão procura outro a até 3,5 m
  // Um mob ou chefe chegando perto tira a mira de um boneco.
  function atualizarMiraAutomatica() {
    const alvoAtual = combate.alvoDaMira;
    const alvoAtualEhPrincipal = alvoAtual && alvosPrincipaisDaMira.includes(alvoAtual);
    if (alvoAtual && podeMirarEm(alvoAtual, ALCANCE_PARA_SOLTAR_A_MIRA) && alvoAtualEhPrincipal) return;
    const principal = acharAlvoMaisPerto(alvosPrincipaisDaMira);
    if (principal) {
      combate.alvoDaMira = principal;
      return;
    }
    if (alvoAtual && podeMirarEm(alvoAtual, ALCANCE_PARA_SOLTAR_A_MIRA)) return;
    combate.alvoDaMira = acharAlvoMaisPerto(alvosSecundariosDaMira);
  }

  // Ações que os tutoriais das missões contam (tutoriais.js): começar a andar, um golpe novo,
  // atacar no ar. Pulo e corpo são avisados onde acontecem.
  function verificarAcoesDoTutorial() {
    const estaAndando = joystick.estaAtivo;
    if (estaAndando && !estavaAndando) registrarAcaoDoTutorial('andar');
    estavaAndando = estaAndando;
    const golpe = combate.golpe;
    if (golpe && golpe !== golpeDoQuadroAnterior) {
      registrarAcaoDoTutorial('golpe');
      if (estaNoAr(jogador.modelo.position)) registrarAcaoDoTutorial('ataqueNoAr');
    }
    golpeDoQuadroAnterior = golpe;
  }

  // Mais um passo do objetivo. Ao completar: grava no save e começa a contagem.
  // mostrarAviso: false quando já há outro aviso na tela (ex.: "CAPELOBO DERROTADO!")
  function avancarMissao(mostrarAviso = true) {
    if (tempoDesmaiado >= 0 || progressoDaMissao >= missao.quantidade) return;
    progressoDaMissao += 1;
    mostrarObjetivo();
    if (progressoDaMissao < missao.quantidade) return;
    marcarMissaoComoCompleta(missao.id);
    if (mostrarAviso) {
      avisoDeVitoria.textContent = 'MISSÃO CUMPRIDA!';
      avisoDeVitoria.hidden = false;
      tempoDoAvisoDeVitoria = TEMPO_DO_AVISO_DE_VITORIA;
    }
    comecarContagemDoFim();
  }

  // Objetivo cumprido: 15 s e volta sozinho à tela de início
  function comecarContagemDoFim() {
    barraDoMenu.esconder(); // o botão Voltar ao início do fim fica embaixo, no lugar da alça
    if (tempoDaContagemDoFim > 0 || tempoDesmaiado >= 0) return;
    tempoDaContagemDoFim = DURACAO_DA_CONTAGEM_DO_FIM;
    contagemDoFim.hidden = false;
    botaoVoltarNoFimDaMissao.hidden = false;
    // O tutorial aberto some (volta na próxima missão) e o do fim da missão aparece no lugar
    if (!obterSaveAtual()?.tutoriais?.vistos.includes('fimDaMissao')) esconderPopupDeAcao();
  }

  function mostrarContagemDoFim() {
    contagemDoFim.innerHTML = 'Voltando ao início em <span>' + Math.ceil(tempoDaContagemDoFim) + '</span>';
  }

  // Vida zerada: perde o controle e cai.
  function comecarDesmaio() {
    tempoDesmaiado = 0;
    contagemDoFim.hidden = true; // arcade: o contador do intervalo para
    botaoProximaOnda.hidden = true;
    combate.golpe = null;
    combate.temToqueGuardado = false;
    combate.empurrao = null;
    combate.ataqueAereo = null;
    chefeEnquadrado = null;
    combate.estaEmModoDeAtaque = false;
    pararPoseNoAr(jogador);
    jogador.modelo.visible = true;
  }

  // Tombo de lado (igual à seriema), depois a tela escurece e volta a tela de início
  function atualizarDesmaio(segundosDoQuadro) {
    const tempoAntes = tempoDesmaiado;
    tempoDesmaiado += segundosDoQuadro;
    const tombo = Math.min(tempoDesmaiado / DURACAO_DO_TOMBO, 1);
    jogador.modelo.rotation.z = tombo * tombo * 1.45;
    jogador.modelo.position.y = obterAlturaDoChao(jogador.modelo.position.x, jogador.modelo.position.z, jogador.alturaDoDesmaio ??= jogador.modelo.position.y) + 0.12 * tombo;
    if (tempoAntes < MOMENTO_DE_ESCURECER && tempoDesmaiado >= MOMENTO_DE_ESCURECER) escurecerTela('DESMAIOU...');
    if (tempoAntes < MOMENTO_DE_RECOMECAR && tempoDesmaiado >= MOMENTO_DE_RECOMECAR) {
      aoRecomecar({ desmaiou: true });
      return true; // a fase recomeçou
    }
    return false;
  }

  // Tutoriais da missão (save novo; tutoriais.js): desde a versão 0.20.36 (decisão do dono)
  // em ordem fixa (andar, combate, captura...), cada um logo depois do anterior.
  // Versão 0.20.51: com o objetivo cumprido, só "Terminar uma missão"
  function verificarTutoriaisDaMissao() {
    if (tempoDesmaiado >= 0) return;
    if (tempoDaContagemDoFim > 0) tentarMostrarProximoTutorial(TUTORIAIS_DO_FIM_DA_MISSAO);
    else tentarMostrarProximoTutorial(TUTORIAIS_DA_MISSAO);
  }


  // Sangue (versão 0.20.31, decisão do dono): sai na direção em que a lâmina estava passando
  // (paralelo ao corte), na altura da lâmina, do lado do alvo virado para o jogador.
  // No mergulho (ou sem rastro), sai do jogador para fora.
  function espirrarSangue(alvo, alturaDoAlvo) {
    const posicaoDoJogador = jogador.modelo.position;
    const alturaDoChao = alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z, posicaoDoJogador.y);
    const temCorte = !combate.ataqueAereo && lerCorteDaArma(rastrosDaArma, direcaoDoCorte, pontaDaLamina);
    if (!temCorte) {
      direcaoDoCorte.set(alvo.x - posicaoDoJogador.x, 0.3, alvo.z - posicaoDoJogador.z);
      pontaDaLamina.set(alvo.x, alturaDoChao + alturaDoAlvo * 0.45, alvo.z);
    }
    const alturaDoSangue = Math.min(alturaDoChao + alturaDoAlvo * 0.8, Math.max(alturaDoChao + 0.3, pontaDaLamina.y));
    // Um pouco para fora do alvo, na direção do jogador (aparece na superfície, não dentro)
    const x = alvo.x + (posicaoDoJogador.x - alvo.x) * FRACAO_DO_SANGUE_PARA_FORA;
    const z = alvo.z + (posicaoDoJogador.z - alvo.z) * FRACAO_DO_SANGUE_PARA_FORA;
    sangue.espirrar(x, alturaDoSangue, z, direcaoDoCorte);
  }

  // Partículas de todos (a cada quadro)
  function atualizarParticulas(segundos) {
    ondasDeImpacto.atualizar(segundos);
    nuvensDeFumaca.atualizar(segundos);
    // Estrelinhas do jogador (versão 1.0.6): uma por golpe levado; sem apanhar, somem aos poucos
    if (tempoDesmaiado < 0) deixarEstrelasSumirem(combate, combate.vidaMaxima, segundos);
    estrelinhasDoJogador.atualizar(segundos, tempoDesmaiado < 0 ? combate.vidaMaxima - combate.vida : 0, tempoDesmaiado < 0);
    sangue.atualizar(segundos);
  }

  // Chefe que a câmera deve enquadrar junto com o personagem: o ativo e de pé mais perto,
  // até DISTANCIA_PARA_ENQUADRAR_O_CHEFE; o que já está enquadrado só sai a partir de
  // DISTANCIA_PARA_SOLTAR_O_CHEFE (para a câmera não ficar indo e voltando na beirada).
  function acharChefeParaEnquadrar() {
    const posicao = jogador.modelo.position;
    let maisPerto = null;
    let menorDistancia = Infinity;
    for (const chefe of chefesAtivos) {
      if (!chefe.podeSerAcertado || !chefe.modelo.visible) continue;
      const distancia = Math.hypot(chefe.x - posicao.x, chefe.z - posicao.z);
      const limite = chefe === chefeEnquadrado ? DISTANCIA_PARA_SOLTAR_O_CHEFE : DISTANCIA_PARA_ENQUADRAR_O_CHEFE;
      if (distancia <= limite && distancia < menorDistancia) {
        maisPerto = chefe;
        menorDistancia = distancia;
      }
    }
    chefeEnquadrado = maisPerto;
    return maisPerto;
  }

  function prepararEfeitosDeImpacto() {
    // Acerto: só o tremor da câmera (as marcas de corte, furo, "POW!" e "BUM!" saíram na
    // versão 0.20.21, decisão do dono; a pausa de impacto o combate já liga sozinho)
    combate.aoImpactar = ({ tremor }) => tremerCamera(tremor);
    // Ataque aéreo bateu no chão: onda de poeira
    combate.aoPousarDoMergulho = ({ x, y, z }) => ondasDeImpacto.emitir(x, y, z);
  }

  // ---------- Tela de início (versão 1.0.3, decisão do dono) ----------

  // Câmera perto do macaquinho, de frente para ele; sem HUD, joystick nem menu. As ondas
  // esperam o toque (atualizarOndas não roda aqui).
  function mostrarTelaDeInicio() {
    estaNaTelaDeInicio = true;
    hud.hidden = true;
    barraDoMenu.esconder();
    telaDeBloqueio.hidden = false;
    definirJoystickHabilitado(false);
    cancelarTapa(combate, jogador);
    // Vira de frente para a câmera (a câmera da fase fica do lado +z, atrás do início)
    jogador.anguloDoCorpo = 0;
    jogador.modelo.rotation.y = 0;
    // Uma dança diferente da última cada vez que a tela de início aparece (versão 1.0.4)
    comecarProximaDanca();
  }

  // O macaquinho dança (dancas.js) por cima da animação de parado; o mapa segue vivo
  function atualizarTelaDeInicio(segundosDoQuadro) {
    moverJogador(jogador, JOYSTICK_PARADO, segundosDoQuadro, mapa.limite, mapa.obstaculos, 1, null);
    dancar(jogador, segundosDoQuadro);
    mapa.atualizarCenario?.(jogador.modelo.position, segundosDoQuadro, camera);
    enquadrarRostoDoJogador(camera, jogador.modelo.position, segundosDoQuadro);
    ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
    atualizarParticulas(segundosDoQuadro);
  }

  // Toque na tela de início: a câmera se afasta devagar até o enquadramento da fase e a
  // contagem da primeira onda já começa (prepararArcade deixou o tempo pronto)
  function comecarFase() {
    estaNaTelaDeInicio = false;
    pararDeDancar(jogador);
    telaDeBloqueio.hidden = true;
    hud.hidden = false;
    barraDoMenu.mostrar();
    definirJoystickHabilitado(true);
    comecarTransicaoDeCamera();
  }

  const tela = {
    cena: null, // trocada a cada entrada, conforme o mapa
    camera,
    usaJoystick: true,

    // Entra sempre na tela de início, com a fase do Capelobo do zero.
    // parametros.desmaiou: a tela está preta, então a câmera pula direto para o rosto (sem viajar)
    entrar(parametros = {}) {
      estaAtiva = true;
      missao = ARCADES[0];
      progressoDaMissao = 0;
      prepararMapa(missao.idDoMapa);
      prepararArcade();
      this.cena = mapa.cena;
      vestirJogador(jogador, obterArmasEquipadas());
      // Arcade: a arena (mapaDaArena.js) já põe o início no meio, olhando para o norte
      colocarJogadorNoInicio();
      combate = criarEstadoDeCombate();
      estrelinhasDoJogador.zerar();
      // Cada mão usa a arma equipada nela (GDD 9.1 e 11); arma de 2 mãos ocupa as duas
      equiparArmasNoCombate(combate, obterArmasEquipadas());
      esconderArmaDoJogador(jogador); // sem espada nas missões (versão 0.20.70, decisão do dono)
      colocarEfeitosNaCena();
      pararPoseNoAr(jogador);
      prepararEfeitosDeImpacto();
      avisoDeVitoria.hidden = true;
      tempoDoAvisoDeVitoria = 0;
      tempoDaContagemDoFim = 0;
      tempoDesmaiado = -1;
      contagemDoFim.hidden = true;
      botaoVoltarNoFimDaMissao.hidden = true;
      botaoProximaOnda.hidden = true;
      mostrarObjetivo();
      esconderPopupDeAcao();
      mostrarTelaDeInicio();
      if (parametros.desmaiou) pularCameraParaOEnquadramento();
      clarearTela(); // o desmaio escureceu a tela
    },

    sair() {
      // Fim da fase (Voltar ao início, contagem do fim ou desmaio)
      estaAtiva = false;
      telaDeBloqueio.hidden = true;
      barraDoMenu.esconder();
      esconderPopupDeAcao(); // tutorial que não terminou volta na próxima missão
      ondasDeImpacto.esconderTudo();
      nuvensDeFumaca.esconderTudo();
      estrelinhasDoJogador.zerar();
      sangue.esconderTudo();
      avisoDeVitoria.hidden = true;
      contagemDoFim.hidden = true;
      botaoVoltarNoFimDaMissao.hidden = true;
      botaoProximaOnda.hidden = true;
      hud.hidden = true;
      jogador.modelo.visible = true;
      confirmacaoDeVoltar.hidden = true;
    },

    atualizar(segundosDoQuadro) {
      // "Uh uh ah ah" do macaquinho de vez em quando (sons.js); dançando na tela de início, mais vezes
      atualizarMacaco(segundosDoQuadro, estaNaTelaDeInicio);
      if (estaNaTelaDeInicio) {
        atualizarTelaDeInicio(segundosDoQuadro);
        return;
      }
      // Perguntando se volta ao início ou com um painel do menu aberto: o jogo espera parado
      if (!confirmacaoDeVoltar.hidden || barraDoMenu.estaComPainelAberto()) return;
      // Pausa de impacto: o jogo congela um instante no acerto (a câmera continua tremendo)
      let segundosDesdeUltimoQuadro = segundosDoQuadro;
      if (combate.pausaDeImpacto > 0) {
        combate.pausaDeImpacto -= segundosDoQuadro;
        segundosDesdeUltimoQuadro = 0;
      }

      if (tempoDesmaiado >= 0) {
        if (atualizarDesmaio(segundosDoQuadro)) return;
      } else {
        atualizarOndas(segundosDesdeUltimoQuadro);
        // Durante o empurrão o joystick espera; golpeando, fica parado. Com um alvo perto, fica de frente para ele.
        // Responsivo (versão 0.20.29): mexer o joystick corta o fim do golpe e já anda
        // Atordoado (versão 0.20.59): o joystick não move o personagem
        const controle = combate.empurrao || combate.tempoAtordoado > 0 ? JOYSTICK_PARADO : joystick;
        cortarRecuperacaoParaAndar(combate, controle.estaAtivo);
        const multiplicadorDeVelocidade = medirMultiplicadorDeVelocidade(combate);
        atualizarMiraAutomatica();
        moverJogador(
          jogador, controle, segundosDesdeUltimoQuadro,
          mapa.limite, mapa.obstaculos, multiplicadorDeVelocidade, combate.alvoDaMira
        );
        animarNoAr(jogador, segundosDesdeUltimoQuadro, Math.min(1, Math.hypot(controle.direcaoX, controle.direcaoY)), combate);
        combate.inimigos = alvosPrincipaisDaMira; // para onde vai o ataque do mob pego (mobPego.js)
        atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, mapa.limite, mapa.obstaculos);
        // Bicho capturado (versão 0.20.70): depois do golpe, para a seriema seguir a mão
        atualizarMobPego(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, mapa.limite, mapa.obstaculos);
        // Tapa de mão aberta (versão 1.0.4): a pose vem por cima das outras; o tapa captura
        atualizarTapa(combate, jogador, mapa.mobsDoMapa.mobs, segundosDesdeUltimoQuadro);
        atualizarRastrosDaArma(rastrosDaArma, jogador.juntas, combate, segundosDesdeUltimoQuadro);
      }

      for (const boneco of mapa.bonecos) boneco.atualizar(segundosDesdeUltimoQuadro);
      mapa.atualizarCenario?.(jogador.modelo.position, segundosDoQuadro, camera); // ex.: teto da caverna some
      // Brigando com o chefe, os mobs ficam mais calmos (mobs.js)
      contextoDosInimigos.chefeEstaLutando = chefesAtivos.some((chefe) => chefe.estaLutando());
      contextoDosInimigos.inimigos = alvosPrincipaisDaMira; // o tatu jogado acerta estes
      mapa.mobsDoMapa.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);
      for (const chefe of chefesAtivos) chefe.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);

      // Armadilhas: ferem quem estiver em cima quando os espinhos sobem 
      for (const armadilha of mapa.armadilhas) {
        armadilha.atualizar(segundosDesdeUltimoQuadro);
        const distanciaAteAArmadilha = Math.hypot(jogador.modelo.position.x - armadilha.x, jogador.modelo.position.z - armadilha.z);
        if (armadilha.estaFerindo() && distanciaAteAArmadilha < armadilha.raio) {
          contextoDosInimigos.ferirJogador(armadilha.dano, armadilha.x, armadilha.z, 0);
        }
      }

      // Aviso de vitória some sozinho
      if (tempoDoAvisoDeVitoria > 0) {
        tempoDoAvisoDeVitoria -= segundosDoQuadro;
        if (tempoDoAvisoDeVitoria <= 0) avisoDeVitoria.hidden = true;
      }

      // Contagem do fim: chegou a zero, volta à tela de início
      if (tempoDaContagemDoFim > 0) {
        tempoDaContagemDoFim -= segundosDoQuadro;
        mostrarContagemDoFim();
        if (tempoDaContagemDoFim <= 0) {
          registrarAcaoDoTutorial('voltarAoInicio'); // voltou sozinho: o tutorial do fim conta como visto
          aoRecomecar();
          return;
        }
      }

      // 3 estrelinhas (versão 1.0.6): desmaio
      if (combate.vida <= 0 && tempoDesmaiado < 0) comecarDesmaio();

      // Pisca depois de um acerto (de volta na versão 0.20.70, decisão do dono; de 0.20.48 a
      // 0.20.69 não piscava)
      piscarAoLevarDano();

      // Chefe perto: a câmera enquadra o jogador e o chefe juntos (decisão do dono). Sem
      // chefe, enquadra o mob ou item da mira automática (versão 0.20.54, decisão do dono)
      const chefe = acharChefeParaEnquadrar();
      const alvo = chefe || combate.alvoDaMira;
      if (alvo) enquadrarJogadorEAlvo(camera, jogador.modelo.position, alvo.x, alvo.z, alvo.raio || 0, Boolean(chefe), segundosDoQuadro);
      else enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
      // Contorno preto só quando algo esconde o jogador (as cópias custam desenho)
      mostrarContornoEscondido(jogador.partesDoCorpo, detectarJogadorEscondido(segundosDoQuadro, camera, jogador.modelo.position, mapa.malhasQueEscondem));
      ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
      atualizarParticulas(segundosDoQuadro);
      verificarAcoesDoTutorial();
      verificarTutoriaisDaMissao();
      contarTempoJogado(segundosDoQuadro);
    },

    // Gestos da missão (versão 0.20.70, decisão do dono; GDD 5.2 e 9.0.4). Sem espada, pulo,
    // mergulho nem lançador. Tocar: com um bicho na mão, ataca com ele; sem bicho, captura o mob
    // tocado, se ele estiver perto.
    aoTocar(x, y) {
      if (estaNaTelaDeInicio) {
        comecarFase();
        return;
      }
      if (tempoDesmaiado >= 0) return;
      if (combate.mobPego) {
        tentarAtacar(combate, jogador);
        return;
      }
      // Mãos vazias: tapa (versão 1.0.4); o bicho acertado é capturado
      comecarTapa(combate, jogador, mapa.mobsDoMapa.mobs);
    },
    // Deslizar: esquiva para o lado do deslize (na tela: para cima = para longe da câmera, como o
    // joystick). Voltar ao início é só pela barra do menu (versão 0.20.35).
    aoDeslizar(direcaoX, direcaoY) {
      if (estaNaTelaDeInicio || tempoDesmaiado >= 0) return;
      if (tentarEsquivar(combate, jogador, direcaoX, direcaoY)) registrarAcaoDoTutorial('esquiva');
    },

    aoFazerPinca(fator) {
      if (estaNaTelaDeInicio) return;
      multiplicarZoom(fator);
    },
  };
  return tela;
}
