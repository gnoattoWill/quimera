// Tela de missão: o jogador escolhe uma missão no Quadro de missões (missoes.js) e luta num mapa.
// Mapas:
// - 'cerrado' (etapa 18): o mapa grande do Cerrado, com as missões de caçada, coleta e o Capelobo.
// O que é coletado (carne, partes de chefe) vai para o inventário ao voltar ao HUB.
// Fim da missão (etapa 12, GDD 8 e 9.4):
// - objetivo da missão cumprido (caçada, coleta ou chefe, etapa 13): a missão fica marcada
//   como completa no save, contagem de 15 s e volta ao HUB guardando a coleta; durante a
//   contagem dá para pegar itens e o jogador não leva dano. O treino e a exploração (versão
//   0.20.9) não têm objetivo: o jogador volta pelo botão, levando a coleta;
// - vida zerada: desmaio. O personagem cai, a tela escurece e ele acorda no tanque do HUB,
//   perdendo a coleta da missão.
//
// Cada mapa é um objeto com: cena, obstaculos, limite, posicaoInicial, anguloInicial,
// inicioDaNeblina, fimDaNeblina, bonecos, armadilhas, mobsDoMapa, pontosDeColeta (materiais.js),
// chefe (ou null) e,
// se quiser, reiniciar() (chamado toda vez que o jogador entra).
// Gestos (GDD 5.2): na missão o jogador está sempre no modo de ataque.
// - toque rápido = F (golpe fraco); segurar = S (golpe forte); a ordem faz os combos (armas.js);
// - deslizar para cima = pular (no chão); para baixo = mergulho (no ar); no chão não faz nada
//   (versão 0.20.21: a pistola e o canhão saíram e não há mais o que recarregar);
// - arrastar = andar; pinça = zoom.
// Sem mira travada e sem números de dano (versão 0.20.14, decisão do dono). No lugar, o
// contador do combo; e com um chefe perto a câmera mostra os dois juntos.
// Itens (GDD 10.2): não se usa item na missão. Os itens consumidos com o Cozinheiro no HUB
// ligam os efeitos no começo da missão (o treino não usa nem gasta os efeitos).
import { Vector3 } from 'three';
import { criarDetectorDeJogadorEscondido, mostrarContornoEscondido } from './contornoEscondido.js';
import { criarMapaDoCerrado } from './mapaDoCerrado.js';
import { criarMapaDaCaatinga } from './mapaDaCaatinga.js';
import { criarArenaDoCerrado, criarArenaDaCaatinga } from './mapaDaArena.js';
import { criarAndarDoLabirinto, descartarAndarDoLabirinto, ID_DO_LABIRINTO, DISTANCIA_PARA_DESCER } from './labirinto.js';
import { OPCOES_DOS_MAPAS } from './cenario.js';
import { NOMES_DOS_ITENS } from './itens.js';
import { criarMostraDeItem, criarModeloDoItemParaMostrar } from './mostrarItem.js';
import { animarPersonagem } from './animacaoDoPersonagem.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import { atualizarEscalada, verificarComecoDaEscalada, animarNoAr, pararEscalada, largarDaParede } from './escalada.js';
import {
  criarCamera, enquadrarJogador, enquadrarJogadorEAlvo, multiplicarZoom, ajustarNeblinaACamera, pularCameraParaOEnquadramento, tremerCamera,
} from './camera.js';
import { joystick } from './entrada.js';
import { escurecerTela, clarearTela } from './telaPreta.js';
import { criarTocadorDeCutscene, criarCenaDaHarpiaTrazendo } from './cutscenes.js';
import { criarHarpia } from './harpia.js';
import {
  contarTempoJogado, obterSaveAtual, obterArmasEquipadas, guardarColetaNoInventario, marcarMissaoComoCompleta,
  usarEfeitosDaProximaMissao, lerRecordeDoLabirinto, registrarAndarDoLabirinto,
} from './save.js';
import { ICONES_DOS_EFEITOS, somarEfeitos } from './itens.js';
import {
  tentarMostrarProximoTutorial, TUTORIAIS_DA_MISSAO, TUTORIAIS_DO_FIM_DA_MISSAO, registrarAcaoDoTutorial, esconderPopupDeAcao,
} from './tutoriais.js';
import { definirTerreno, obterAlturaDoChao, estaNaAguaRasa, estaNoAr, DIFERENCA_DE_ALTURA_PARA_ACERTAR } from './terreno.js';
import { criarOndasDeImpacto, criarRespingosNaAgua, criarNuvensDeFumaca } from './efeitosDeParticulas.js';
import { criarEstrelinhas } from './estrelinhas.js';
import { TESTE_DO_MAPA, naoTemObjetivo } from './missoes.js';
import {
  escolherMobsDaOnda, acharLugarEmVolta, TEMPO_ANTES_DA_PRIMEIRA_ONDA, TEMPO_ENTRE_AS_ONDAS,
  TEMPO_PARADO_AO_APARECER, ATRASO_DO_ATAQUE_NO_ARCADE,
} from './arcade.js';
import { criarMinimapa, METROS_VISIVEIS_NO_MINIMAPA } from './minimapa.js';
import { criarBarraDoMenu } from './barraDoMenu.js';
import {
  criarEstadoDeCombate, tentarAtacar, causarDanoNoJogador,
  atualizarCombate, medirMultiplicadorDeVelocidade, cortarRecuperacaoParaAndar,
  tentarPular, tentarMergulho, ligarEfeitosDosItens, medirVidaDeBase,
  equiparArmasNoCombate, tentarLancador,
} from './combate.js';
import { criarRastrosDaArma, atualizarRastrosDaArma, limparRastrosDaArma, lerCorteDaArma } from './rastroDaArma.js';
import { criarSangue } from './sangue.js';

const JOYSTICK_PARADO = { estaAtivo: false, direcaoX: 0, direcaoY: 0 };
const rastrosDaArma = criarRastrosDaArma(); // rastro da lâmina no golpe (rastroDaArma.js)
// Câmera com chefe (decisão do dono): chefe perto, a câmera mostra ele e o personagem juntos
// Vida (versão 0.20.64, decisão do dono: volta a vida em barras, mais equilibrada; na 0.20.63
// era em pontos): barra do jogador no topo com o rastro vermelho, barrinha em cima de cada mob e
// chefe, e o número do dano de cada golpe subindo e sumindo.
const QUANTIDADE_DE_NUMEROS_DE_DANO = 8; // reaproveitados em roda (vários podem estar subindo)
const ESPALHAMENTO_DOS_NUMEROS = 36; // px para os lados, para não ficarem um em cima do outro
const ALTURA_DA_BARRA_ACIMA_DO_NUMERO_NO_MOB = 0.45; // metros acima da altura do número (acima das estrelinhas)
const ALTURA_DA_BARRA_ACIMA_DO_NUMERO_NO_CHEFE = 0.6;
const ALTURA_DO_NUMERO_NO_BONECO = 1.7; // metros acima do chão
const TAMANHO_DA_FUMACA_DO_MOB = 1.2; // mob morto some numa fumaça (versão 0.20.63)
const FRACAO_DO_SANGUE_PARA_FORA = 0.35; // do meio do alvo até o jogador
const ALTURA_DO_NUMERO_NO_MOB = 1.6;
const ALTURA_DAS_ESTRELINHAS_NO_JOGADOR = 2.15; // metros acima dos pés (em cima do cabelo)
const MOSTRAR_MINIMAPA = true; // de volta na versão 0.20.27 (decisão do dono; saiu de 0.20.16 a 0.20.26)
const DISTANCIA_PARA_ENQUADRAR_O_CHEFE = 16; // metros: começa a enquadrar
const DISTANCIA_PARA_SOLTAR_O_CHEFE = 22; // metros: volta a seguir só o personagem (folga para não ficar trocando)

// Como criar cada mapa (cada um é criado só na primeira vez que o jogador entra nele)
const CRIADORES_DOS_MAPAS = {
  cerrado: criarMapaDoCerrado,
  caatinga: criarMapaDaCaatinga,
  // Arenas redondas do Arcade (versão 0.20.60, mapaDaArena.js)
  arenaDoCerrado: criarArenaDoCerrado,
  arenaDaCaatinga: criarArenaDaCaatinga,
};
// Partículas (efeitosDeParticulas.js)
const DISTANCIA_ENTRE_PISADAS = 0.55; // metros andados na água rasa entre um anel e outro
const FORCA_DO_ANEL_DA_QUEDA = 2.2; // anel de quem cai na água (1 = o de uma pisada; agua.js)
const TAMANHO_DO_RESPINGO_DA_QUEDA = 1.8; // respingo de quem cai na água (1 = o de uma pisada)
// Pé das cachoeiras (versão 0.20.12): respingos de vez em quando, só nas perto do jogador
const INTERVALO_DOS_RESPINGOS_DA_CACHOEIRA = 0.18; // segundos
const DISTANCIA_DOS_RESPINGOS_DA_CACHOEIRA = 22; // metros
const TAMANHO_DO_RESPINGO_DA_CACHOEIRA = 1.4;
const TEMPO_DO_AVISO_DE_VITORIA = 3.5; // segundos
// Mira automática (versão 0.20.26, decisão do dono): perto de um alvo, o personagem fica sempre
// de frente para ele. Distâncias até a borda do alvo (o raio dele conta), em metros.
const ALCANCE_DA_MIRA = 3.5; // começa a mirar
const ALCANCE_PARA_SOLTAR_A_MIRA = 5; // já mirando, solta passando disso
// Pontos de coleta e corpos (versão 0.20.38, decisão do dono): metade da distância, para a mira
// não puxar o personagem para um item de longe
const ALCANCE_DA_MIRA_EM_ITENS = ALCANCE_DA_MIRA / 2;
const ALCANCE_PARA_SOLTAR_A_MIRA_EM_ITENS = ALCANCE_PARA_SOLTAR_A_MIRA / 2;
// Lançador: segundos entre o toque e o deslize para cima (versão 0.20.53)
const JANELA_DO_LANCADOR = 0.2; // era 0,5 s; menor na versão 0.20.63 para o pulo ter prioridade
const DURACAO_DA_CONTAGEM_DO_FIM = 15; // segundos (GDD 8)
// Desmaio: tempo do tombo, quando a tela começa a escurecer e quando troca para o HUB
const DURACAO_DO_TOMBO = 0.6;
const MOMENTO_DE_ESCURECER = 0.9;
const MOMENTO_DE_IR_PARA_O_TANQUE = 3.0;
// Labirinto (versão 0.20.64): descendo a escada, a tela escurece (1,2 s no CSS) e o andar novo
// é montado com ela preta
const MOMENTO_DE_TROCAR_DE_ANDAR = 1.3; // segundos

// aoVoltar(): volta ao HUB guardando a coleta. aoDesmaiar(): volta ao tanque, sem a coleta.
// De onde a harpia chega no começo da missão: do céu à frente e à direita (a câmera olha para -z)
const DIRECAO_DA_CHEGADA_DA_HARPIA = { x: 0.5, z: -0.87 };

export function criarTelaDeMissao({ aoVoltar, aoDesmaiar }) {
  // Chegada (GDD 3.1): a águia-harpia traz o personagem e o solta no ponto de início.
  // Um toque na tela pula a cena. A mesma ave serve para todos os mapas (muda de cena).
  const tocadorDeCutscene = criarTocadorDeCutscene();
  const harpiaDaMissao = criarHarpia(OPCOES_DOS_MAPAS);
  harpiaDaMissao.modelo.scale.setScalar(0.95);
  harpiaDaMissao.modelo.visible = false;

  const camera = criarCamera();
  const detectarJogadorEscondido = criarDetectorDeJogadorEscondido();
  const jogador = criarJogador();
  const estrelinhasDoJogador = criarEstrelinhas(jogador.modelo, ALTURA_DAS_ESTRELINHAS_NO_JOGADOR); // atordoado (versão 0.20.59)
  jogador.mostraContornoEscondido = true; // atrás de parede, ponte ou plataforma: contorno preto
  const mapasCriados = {};
  let mapa = null;
  // Chefes que aparecem: o da missão de chefe; na exploração (versão 0.20.10), todos os do mapa
  let chefesAtivos = [];
  const mostraDeItem = criarMostraDeItem(); // animação de mostrar o item ganho (mostrarItem.js)
  let combate = criarEstadoDeCombate();
  let estaAtiva = false;

  // ---------- HUD ----------
  const hud = document.getElementById('hudDoCombate');
  const preenchimentoDaVida = document.getElementById('preenchimentoDaVida');
  const preenchimentoDaComida = document.getElementById('preenchimentoDaComida');
  const textoDaVida = document.getElementById('textoDaVida');
  // Rastro vermelho da barra de vida (versão 0.20.62): fica atrás do verde e desce atrasado
  // (transição do CSS), mostrando o pedaço que acabou de perder
  const rastroDaVida = document.getElementById('rastroDaVida');
  // Números do dano (mostrarNumeroDeDano): criados uma vez, reaproveitados em roda
  const camadaDosNumerosDeDano = document.getElementById('numerosDeDano');
  const numerosDeDano = [];
  for (let i = 0; i < QUANTIDADE_DE_NUMEROS_DE_DANO; i++) {
    const elemento = document.createElement('div');
    elemento.className = 'numeroDeDano';
    elemento.hidden = true;
    elemento.addEventListener('animationend', () => { elemento.hidden = true; });
    camadaDosNumerosDeDano.append(elemento);
    numerosDeDano.push(elemento);
  }
  let indiceDoProximoNumeroDeDano = 0;
  const pontoNaTela = new Vector3();
  // Barras de vida dos inimigos (versão 0.20.62): uma por mob e por chefe, criadas quando o
  // mapa é montado (criarBarraDoInimigo), guardadas no próprio mapa (mapa.barrasDosInimigos)
  const camadaDasBarrasDosInimigos = document.getElementById('barrasDosInimigos');
  // Voltar ao HUB: a pergunta abre pela barra do menu (versão 0.20.35; antes eram 5 deslizes para baixo)
  const confirmacaoDeVoltar = document.getElementById('confirmacaoDeVoltar');
  const botaoConfirmarVoltar = document.getElementById('botaoConfirmarVoltar');
  let chefeEnquadrado = null; // chefe que a câmera está mostrando junto com o personagem
  const avisoDeVitoria = document.getElementById('avisoDeVitoria');
  let coleta = {}; // o que foi pego nesta missão (vai para o inventário ao voltar)
  // Quem apanha dos golpes: bonecos de treino, mobs, chefe, pontos de coleta, árvores e corpos
  let alvosDosGolpes = [];
  // Mira automática: mobs e chefes primeiro; sem nenhum perto, bonecos, pontos de coleta e corpos
  let alvosPrincipaisDaMira = [];
  let alvosSecundariosDaMira = [];
  let tempoDoAvisoDeVitoria = 0;
  let momentoDoUltimoToque = -Infinity; // ms (performance.now): começo do lançador
  let tempoDaContagemDoFim = 0; // > 0: objetivo cumprido, contando para voltar
  let tempoDesmaiado = -1; // >= 0: desmaiou (conta o tempo desde o desmaio)
  const contagemDoFim = document.getElementById('contagemDoFim');
  const botaoVoltarNoFimDaMissao = document.getElementById('botaoVoltarNoFimDaMissao');
  const botaoProximaOnda = document.getElementById('botaoProximaOnda');
  const objetivoDaMissao = document.getElementById('objetivoDaMissao');
  // Nome do personagem (em cima da barra), versão 0.20.41
  const nomeNaMissao = document.getElementById('nomeNaMissao');
  const minimapa = criarMinimapa(document.getElementById('minimapa'), { metrosVisiveis: METROS_VISIVEIS_NO_MINIMAPA });
  // Mapa grande do menu (barraDoMenu.js): o mesmo desenho do minimapa, num canvas maior
  const mapaGrande = criarMinimapa(document.getElementById('mapaGrande'));
  let lugarTemMapa = false;
  const barraDoMenu = criarBarraDoMenu({
    lerColeta: () => coleta,
    desenharMapaGrande: () => {
      if (lugarTemMapa) mapaGrande.atualizar(1, estadoDoMinimapa); // 1 s: redesenha na hora
      return lugarTemMapa;
    },
    aoPedirVoltar: () => {
      if (estaAtiva && tempoDesmaiado < 0 && tempoDaDescida < 0) confirmacaoDeVoltar.hidden = false;
    },
  });
  // O que o minimapa precisa ler (um objeto só, reaproveitado a cada quadro)
  const estadoDoMinimapa = { jogador, missao: null, mobs: [], pontosDeColeta: [], corpos: [], chefes: [] };
  // Ícones dos efeitos dos itens no HUD (valem a missão toda; só aparecem os ligados)
  const iconeDoEfeitoDeVelocidade = document.getElementById('buffDeVelocidade');
  iconeDoEfeitoDeVelocidade.textContent = ICONES_DOS_EFEITOS.velocidade;
  // Partículas (os anéis de quem pisa na água rasa são desenhados pela própria água: agua.js)
  const ondasDeImpacto = criarOndasDeImpacto(); // onde o ataque aéreo bate no chão
  const nuvensDeFumaca = criarNuvensDeFumaca(); // mobs mortos somem nela; no arcade, os das ondas aparecem nela
  const sangue = criarSangue(); // jato de sangue quando o golpe acerta mob ou chefe (sangue.js)
  const direcaoDoCorte = new Vector3();
  const pontaDaLamina = new Vector3();
  const respingosNaAgua = criarRespingosNaAgua(); // splash que sobe a cada pisada na água rasa
  // Quanto cada um já andou desde a última pisada (o jogador e cada inimigo têm o seu)
  const registroDasPisadasDoJogador = { x: 0, z: 0, andou: 0, estavaNoAr: false };
  const registrosDasPisadas = new Map(); // posição (Vector3) → registro

  let missao = TESTE_DO_MAPA; // missão atual (ver missoes.js)
  let progressoDaMissao = 0; // seriemas mortas, carnes pegas, chefes derrotados ou passos
  // Arcade (versão 0.20.58, GDD 8.1): -1 antes da primeira onda; igual a ondas.length = o chefe
  let indiceDaOnda = -1;
  let tempoAteAProximaOnda = -1; // > 0: contando para a próxima onda (ou o chefe)
  let totalDaOnda = 0;
  let mortosNaOnda = 0;
  let chefeDoArcade = null; // o chefe da fase, escondido até as ondas acabarem
  const mobsDaOnda = new Set(); // os mobs vivos da onda atual
  // Labirinto (versão 0.20.64, GDD 8.3): o andar atual e a descida da escada (-1 = parado)
  let andarDoLabirinto = 1;
  let tempoDaDescida = -1;
  const lugarDoMobDaOnda = { x: 0, z: 0, y: 0 };
  // Ações para os tutoriais (verificarAcoesDoTutorial): como estava no quadro anterior
  let golpeDoQuadroAnterior = null;
  let estavaAndando = false;
  let estavaNaParede = false;

  // O que mobs e chefes precisam saber do mundo (um objeto só, reaproveitado a cada quadro)
  const contextoDosInimigos = {
    posicaoDoJogador: jogador.modelo.position,
    limiteDoMapa: 0,
    obstaculos: [],
    mobsDoMapa: null,
    chefeEstaLutando: false, // algum chefe está brigando com o jogador (mobs mais calmos)
    // Ataque do chefe acertou a área (x, z, raio): as árvores ali caem de uma vez (arvores.js)
    derrubarArvores(x, z, raio, origemX, origemZ) {
      mapa?.arvoresDoMapa?.derrubarNaArea(x, z, raio, origemX, origemZ);
    },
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

  // Nada cai no chão (decisão do dono): cada item vai para a coleta na hora e o personagem
  // mostra o item (um de cada tipo, com a quantidade: "+2 Sucata"). O jogo pausa enquanto isso.
  function entregarItens(tipos) {
    for (const tipo of tipos) if (missao.tipo === 'coleta' && tipo === missao.item) avancarMissao();
    const quantidades = {};
    for (const tipo of tipos) quantidades[tipo] = (quantidades[tipo] || 0) + 1;
    for (const [tipo, quantidade] of Object.entries(quantidades)) {
      coleta[tipo] = (coleta[tipo] || 0) + quantidade;
      const modelo = criarModeloDoItemParaMostrar(tipo, OPCOES_DOS_MAPAS);
      if (modelo) mostraDeItem.comecar(jogador, mapa.cena, modelo, '+' + quantidade + ' ' + NOMES_DOS_ITENS[tipo]);
    }
  }

  // Vira o personagem para a câmera (para mostrar o item)
  function medirAnguloParaACamera() {
    return Math.atan2(camera.position.x - jogador.modelo.position.x, camera.position.z - jogador.modelo.position.z);
  }

  // Liga os avisos do mapa recém-criado (golpes, mortes, coleta, chefes) e cria as barras de vida
  function ligarMapaNovo(novoMapa) {
    for (const boneco of novoMapa.bonecos) {
      boneco.aoLevarGolpe = (dano) => mostrarNumeroDeDano(boneco, ALTURA_DO_NUMERO_NO_BONECO, dano);
    }
    for (const mob of novoMapa.mobsDoMapa.mobs) {
      mob.aoLevarGolpe = (dano) => {
        mostrarNumeroDeDano(mob, mob.regras.alturaDoNumero ?? ALTURA_DO_NUMERO_NO_MOB, dano);
        espirrarSangue(mob, mob.regras.alturaDoNumero ?? ALTURA_DO_NUMERO_NO_MOB);
      };
      // Morreu (versão 0.20.63, decisão do dono): some na hora numa fumaça e a carne vai
      // direto para a coleta (sem a animação de mostrar, para não parar a luta).
      // A caçada conta só os mobs do tipo pedido (idDaMiniatura da missão: 'seriema'...)
      mob.aoMorrer = (mobQueMorreu, itens) => {
        registrarAcaoDoTutorial('derrotarMob');
        nuvensDeFumaca.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_FUMACA_DO_MOB);
        for (const tipo of itens) {
          coleta[tipo] = (coleta[tipo] || 0) + 1;
          if (missao.tipo === 'coleta' && tipo === missao.item) avancarMissao();
        }
        if (missao.tipo === 'cacada' && mob.idDoTipo === missao.idDaMiniatura) avancarMissao();
        if (missao.tipo === 'arcade' && mobsDaOnda.has(mob)) contarMobDaOnda(mob);
      };
    }
    // Pontos de coleta: o material vai direto para a coleta (com a animação de mostrar)
    for (const ponto of novoMapa.pontosDeColeta.pontos) {
      ponto.aoSoltarMaterial = (tipos) => { registrarAcaoDoTutorial('coletar'); entregarItens(tipos); };
    }
    // Árvore derrubada: tremidinha e, se o jogador estava escalando ela, ele cai
    if (novoMapa.arvoresDoMapa) {
      novoMapa.arvoresDoMapa.aoDerrubar = (arvore) => {
        tremerCamera(0.12);
        const posicao = jogador.modelo.position;
        if (Math.abs(posicao.x - arvore.x) < 1.1 && Math.abs(posicao.z - arvore.z) < 1.1) largarDaParede(jogador, combate);
      };
    }
    // Chefes do mapa (o do bioma e o gigante do mob): sangue e aviso de vitória
    for (const chefe of Object.values(novoMapa.chefes || {})) {
      chefe.aoLevarGolpe = (dano) => {
        mostrarNumeroDeDano(chefe, chefe.alturaDoNumero, dano);
        espirrarSangue(chefe, chefe.alturaDoNumero);
      };
      chefe.aoSerDerrotado = () => {
        avisoDeVitoria.textContent = chefe.nome.toUpperCase() + (chefe.ehFeminino ? ' DERROTADA!' : ' DERROTADO!');
        avisoDeVitoria.hidden = false;
        tempoDoAvisoDeVitoria = TEMPO_DO_AVISO_DE_VITORIA;
        if (missao.tipo === 'chefe' || missao.tipo === 'arcade') avancarMissao(false);
      };
      // Corpo no chão: cada golpe solta um item (corpos.js)
      chefe.corpo.aoSoltarItens = (tipos) => { registrarAcaoDoTutorial('baterNoCorpo'); entregarItens(tipos); };
    }
    // Barras de vida em cima de cada mob e chefe (versão 0.20.62; de volta na 0.20.64)
    novoMapa.barrasDosInimigos = [
      ...novoMapa.mobsDoMapa.mobs.map((mob) => criarBarraDoInimigo(mob, false)),
      ...Object.values(novoMapa.chefes || {}).map((chefe) => criarBarraDoInimigo(chefe, true)),
    ];
    return novoMapa;
  }

  // Monta (ou reaproveita) o mapa pedido e liga tudo nele. O labirinto é montado de novo a cada
  // andar (andarDoLabirinto) e o andar de antes é jogado fora.
  function prepararMapa(idDoMapa) {
    const andarAntigoDoLabirinto = idDoMapa === ID_DO_LABIRINTO ? mapasCriados[idDoMapa] : null;
    if (idDoMapa === ID_DO_LABIRINTO) mapasCriados[idDoMapa] = ligarMapaNovo(criarAndarDoLabirinto(andarDoLabirinto));
    else if (!mapasCriados[idDoMapa]) mapasCriados[idDoMapa] = ligarMapaNovo(CRIADORES_DOS_MAPAS[idDoMapa]());
    if (mapa) mapa.cena.remove(jogador.modelo);
    mapa = mapasCriados[idDoMapa];
    definirTerreno(mapa.terreno || null); // chão com altura (mapa do Cerrado) ou plano
    mapa.cena.add(jogador.modelo);
    mapa.cena.add(rastrosDaArma.grupo);
    limparRastrosDaArma(rastrosDaArma);
    mostraDeItem.parar(jogador);
    mapa.reiniciar?.();
    mapa.pontosDeColeta.reiniciar();
    // Arcade: os mobs do mapa somem; eles voltam aos poucos, nas ondas
    if (missao.tipo === 'arcade') mapa.mobsDoMapa.guardarTodos();

    contextoDosInimigos.limiteDoMapa = mapa.limite;
    contextoDosInimigos.obstaculos = mapa.obstaculos;
    contextoDosInimigos.mobsDoMapa = mapa.mobsDoMapa;
    // Quais chefes aparecem (versão 0.20.2, decisão do dono; exploração na 0.20.10):
    // - missão de chefe: só o dela (idDoChefe: o do bioma ou um gigante);
    // - exploração: todos os chefes do mapa (o do bioma e o gigante, cada um no seu lugar);
    // - teste do mapa do editor: o chefe do bioma;
    // - outras missões: nenhum. Os que não aparecem ficam escondidos e parados.
    const chefesDoMapa = mapa.chefes || {};
    // - arcade: nenhum no começo; o da fase entra depois da última onda (chamarChefeDoArcade).
    chefeDoArcade = missao.tipo === 'arcade' ? chefesDoMapa[missao.idDoChefe] || null : null;
    if (missao.tipo === 'chefe') chefesAtivos = chefesDoMapa[missao.idDoChefe] ? [chefesDoMapa[missao.idDoChefe]] : [];
    else if (missao.tipo === 'exploracao') chefesAtivos = Object.values(chefesDoMapa);
    else if (missao.id === 'testeDoMapa' && mapa.chefe) chefesAtivos = [mapa.chefe];
    else chefesAtivos = [];
    for (const chefe of Object.values(chefesDoMapa)) chefe.modelo.visible = chefesAtivos.includes(chefe);
    alvosDosGolpes = [...mapa.bonecos, ...mapa.mobsDoMapa.mobs, ...mapa.pontosDeColeta.pontos, ...(mapa.arvoresDoMapa?.arvores || [])];
    alvosDosGolpes.push(...chefesAtivos);
    // Corpos no chão (só dos chefes desde a versão 0.20.63): batendo neles saem os itens
    const corpos = chefesAtivos.map((chefe) => chefe.corpo);
    alvosDosGolpes.push(...corpos);
    alvosPrincipaisDaMira = [...mapa.mobsDoMapa.mobs, ...chefesAtivos];
    alvosSecundariosDaMira = [...mapa.bonecos, ...mapa.pontosDeColeta.pontos, ...corpos];
    // Minimapa: terreno desenhado uma vez; sem grade (mapa plano de treino) ele some.
    // Fora por enquanto (versão 0.20.16, decisão do dono): o lugar dele é do contador do combo.
    if (MOSTRAR_MINIMAPA) minimapa.prepararTerreno(mapa.terreno || null, idDoMapa);
    mapaGrande.prepararTerreno(mapa.terreno || null, idDoMapa);
    lugarTemMapa = Boolean(mapa.terreno);
    estadoDoMinimapa.missao = missao;
    estadoDoMinimapa.mobs = mapa.mobsDoMapa.mobs;
    estadoDoMinimapa.pontosDeColeta = mapa.pontosDeColeta.pontos;
    estadoDoMinimapa.chefes = chefesAtivos;
    estadoDoMinimapa.corpos = corpos;
    estadoDoMinimapa.escada = mapa.escada || null;
    if (andarAntigoDoLabirinto) jogarForaAndarDoLabirinto(andarAntigoDoLabirinto);

    // Só para testes automáticos (index.html?depurar): deixa ler o estado do mapa
    if (new URLSearchParams(window.location.search).has('depurar')) {
      window.depuracaoDoMapa = { mapa, jogador, camera, lerCombate: () => combate, lerColeta: () => coleta, entregarItens, mostrarArma: (tipo) => mostraDeItem.comecarComArma(jogador, mapa.cena, tipo, OPCOES_DOS_MAPAS, tipo), lerProgresso: () => progressoDaMissao, lerChefes: () => chefesAtivos };
    }
  }
  // Andar do labirinto que ficou para trás: some com as barras de vida dele e libera a memória
  function jogarForaAndarDoLabirinto(andarAntigo) {
    for (const barra of andarAntigo.barrasDosInimigos) barra.elemento.remove();
    descartarAndarDoLabirinto(andarAntigo);
  }

  // Partículas na cena do mapa atual (entrada na missão e cada andar novo do labirinto)
  function colocarEfeitosNaCena() {
    respingosNaAgua.colocarNaCena(mapa.cena);
    ondasDeImpacto.colocarNaCena(mapa.cena);
    nuvensDeFumaca.colocarNaCena(mapa.cena);
    sangue.colocarNaCena(mapa.cena);
  }

  // Põe o personagem no ponto de início do mapa, de pé, olhando para o norte
  function colocarJogadorNoInicio() {
    jogador.modelo.position.set(mapa.posicaoInicial.x, mapa.posicaoInicial.y ?? obterAlturaDoChao(mapa.posicaoInicial.x, mapa.posicaoInicial.z), mapa.posicaoInicial.z);
    jogador.alturaDoDesmaio = undefined;
    jogador.anguloDoCorpo = mapa.anguloInicial;
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    jogador.modelo.rotation.z = 0;
  }

  // ---------- Labirinto (versão 0.20.64, GDD 8.3) ----------

  // No chão, perto do meio da escada: começa a descer (a tela escurece com o número do andar)
  function verificarEscada() {
    if (!mapa.escada || tempoDaDescida >= 0 || tempoDesmaiado >= 0) return;
    const posicao = jogador.modelo.position;
    if (estaNoAr(posicao) || jogador.escalada.fase !== null) return; // no ar ou escalando: não desce
    if (Math.hypot(posicao.x - mapa.escada.x, posicao.z - mapa.escada.z) > DISTANCIA_PARA_DESCER) return;
    tempoDaDescida = 0;
    combate.golpe = null;
    combate.temToqueGuardado = false;
    escurecerTela('ANDAR ' + (andarDoLabirinto + 1));
  }

  // Descendo: o jogo espera; com a tela preta, troca o andar e clareia. Devolve true enquanto desce.
  function atualizarDescida(segundosDoQuadro) {
    if (tempoDaDescida < 0) return false;
    tempoDaDescida += segundosDoQuadro;
    if (tempoDaDescida < MOMENTO_DE_TROCAR_DE_ANDAR) return true;
    tempoDaDescida = -1;
    descerParaOProximoAndar();
    return true;
  }

  // Monta o andar de baixo e põe o personagem no começo dele. A vida, a coleta e a comida
  // continuam as mesmas (é a mesma descida).
  function descerParaOProximoAndar() {
    andarDoLabirinto += 1;
    const bateuORecorde = registrarAndarDoLabirinto(andarDoLabirinto);
    prepararMapa(ID_DO_LABIRINTO);
    tela.cena = mapa.cena; // principal.js desenha a cena da tela
    colocarJogadorNoInicio();
    pararEscalada(jogador, combate);
    combate.golpe = null;
    combate.empurrao = null;
    combate.ataqueAereo = null;
    combate.alvoDaMira = null;
    chefeEnquadrado = null;
    registrosDasPisadas.clear();
    colocarEfeitosNaCena();
    pularCameraParaOEnquadramento();
    mostrarObjetivo();
    mostrarAvisoGrande('ANDAR ' + andarDoLabirinto + (bateuORecorde && andarDoLabirinto > 2 ? ' — RECORDE!' : ''));
    clarearTela();
  }

  botaoConfirmarVoltar.addEventListener('click', () => {
    confirmacaoDeVoltar.hidden = true;
    if (estaAtiva && tempoDesmaiado < 0) aoVoltar();
  });
  document.getElementById('botaoContinuarNaMissao').addEventListener('click', () => {
    confirmacaoDeVoltar.hidden = true;
  });

  // Botão grande embaixo, que aparece com a missão cumprida: volta sem esperar a contagem
  botaoVoltarNoFimDaMissao.addEventListener('click', () => {
    if (!estaAtiva || tempoDaContagemDoFim <= 0) return;
    registrarAcaoDoTutorial('voltarAoHub');
    aoVoltar();
  });

  // Arcade (versão 0.20.61, pedido do dono): pula o resto do intervalo e chama já a próxima onda
  // (ou o chefe)
  botaoProximaOnda.addEventListener('click', () => {
    if (!estaAtiva || tempoAteAProximaOnda <= 0 || tempoDesmaiado >= 0) return;
    tempoAteAProximaOnda = -1;
    comecarProximaOnda();
  });


  // Objetivo da missão (ex.: "Seriemas 1/3") no canto esquerdo: sempre na tela, meio transparente
  // (versão 0.20.38); quando muda, acende um instante (animação do CSS). Escondido no treino e na exploração.
  function mostrarObjetivo() {
    objetivoDaMissao.hidden = naoTemObjetivo(missao); // treino e exploração: sem objetivo
    const cumprida = progressoDaMissao >= missao.quantidade;
    objetivoDaMissao.textContent = (cumprida ? '✓ ' : '') + escreverObjetivo();
    objetivoDaMissao.classList.toggle('cumprida', cumprida);
    objetivoDaMissao.classList.remove('mostrando');
    void objetivoDaMissao.offsetWidth; // reinicia a animação
    objetivoDaMissao.classList.add('mostrando');
  }

  // Texto do objetivo: "Seriemas 1/3"; no arcade, "Onda 2/3: 1/4" e depois o nome do chefe
  function escreverObjetivo() {
    if (missao.tipo === 'labirinto') return 'Andar ' + andarDoLabirinto + ' (recorde ' + Math.max(andarDoLabirinto, lerRecordeDoLabirinto()) + ')';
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

  // Começo da fase: nenhuma onda ainda; a primeira vem logo depois que a harpia solta o jogador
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
    mapa.mobsDoMapa.guardarTodos();
    indiceDaOnda += 1;
    if (indiceDaOnda >= missao.ondas.length) {
      chamarChefeDoArcade();
      return;
    }
    const escolhidos = escolherMobsDaOnda(mapa.mobsDoMapa, missao.ondas[indiceDaOnda]);
    mobsDaOnda.clear();
    escolhidos.forEach((mob, indice) => {
      acharLugarEmVolta(jogador.modelo.position, indice, escolhidos.length, mapa.limite, lugarDoMobDaOnda);
      mapa.mobsDoMapa.chamarMob(mob, lugarDoMobDaOnda.x, lugarDoMobDaOnda.z, lugarDoMobDaOnda.y, TEMPO_PARADO_AO_APARECER, ATRASO_DO_ATAQUE_NO_ARCADE);
      nuvensDeFumaca.emitir(lugarDoMobDaOnda.x, lugarDoMobDaOnda.y, lugarDoMobDaOnda.z, mob.voando ? 0.8 : 1.2);
      if (mob.voando) nuvensDeFumaca.emitir(mob.x, mob.modelo.position.y - 0.4, mob.z, 0.8); // a ave aparece lá no alto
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
    // Onda vencida (versão 0.20.60, decisão do dono): intervalo com contador (a carne já foi
    // direto para a coleta desde a versão 0.20.63)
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

  // O chefe da fase aparece no lugar dele na arena e passa a contar como alvo (golpes, mira, minimapa)
  function chamarChefeDoArcade() {
    mostrarObjetivo();
    const chefe = chefeDoArcade;
    if (!chefe || chefesAtivos.includes(chefe)) return;
    chefe.modelo.visible = true;
    nuvensDeFumaca.emitir(chefe.x, chefe.modelo.position.y, chefe.z, 3); // entra numa fumaça grande
    chefesAtivos.push(chefe); // a mesma lista que o minimapa usa (estadoDoMinimapa.chefes)
    alvosDosGolpes.push(chefe, chefe.corpo);
    alvosPrincipaisDaMira.push(chefe);
    alvosSecundariosDaMira.push(chefe.corpo);
    estadoDoMinimapa.corpos.push(chefe.corpo);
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

  // Ponto de coleta (tem material) ou corpo de inimigo: a mira vai só na metade da distância
  const ehItemOuCorpo = (alvo) => Boolean(alvo.ehCorpo || alvo.regras?.material);

  // O mais perto da lista que está no alcance (ou null)
  function acharAlvoMaisPerto(alvos) {
    const posicao = jogador.modelo.position;
    let maisPerto = null;
    let menorDistancia = Infinity;
    for (const alvo of alvos) {
      if (!podeMirarEm(alvo, ehItemOuCorpo(alvo) ? ALCANCE_DA_MIRA_EM_ITENS : ALCANCE_DA_MIRA)) continue;
      const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) - (alvo.raio || 0);
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        maisPerto = alvo;
      }
    }
    return maisPerto;
  }

  // A cada quadro: mantém o alvo enquanto ele estiver a até 5 m; senão procura outro a até 3,5 m
  // (pontos de coleta e corpos: 2,5 m e 1,75 m).
  // Um mob ou chefe chegando perto tira a mira de um boneco, ponto de coleta ou corpo.
  function atualizarMiraAutomatica() {
    const alvoAtual = combate.alvoDaMira;
    const alvoAtualEhPrincipal = alvoAtual && alvosPrincipaisDaMira.includes(alvoAtual);
    if (alvoAtual && podeMirarEm(alvoAtual, ALCANCE_PARA_SOLTAR_A_MIRA) && alvoAtualEhPrincipal) return;
    const principal = acharAlvoMaisPerto(alvosPrincipaisDaMira);
    if (principal) {
      combate.alvoDaMira = principal;
      return;
    }
    if (alvoAtual && podeMirarEm(alvoAtual, ehItemOuCorpo(alvoAtual) ? ALCANCE_PARA_SOLTAR_A_MIRA_EM_ITENS : ALCANCE_PARA_SOLTAR_A_MIRA)) return;
    combate.alvoDaMira = acharAlvoMaisPerto(alvosSecundariosDaMira);
  }

  // Ações que os tutoriais das missões contam (tutoriais.js): começar a andar, um golpe novo,
  // atacar no ar, agarrar numa parede. Pulo e corpo são avisados onde acontecem.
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
    const estaNaParede = jogador.escalada.fase === 'naParede';
    if (estaNaParede && !estavaNaParede) registrarAcaoDoTutorial('agarrar');
    estavaNaParede = estaNaParede;
  }

  // Mais um passo do objetivo. Ao completar: grava no save e começa a contagem.
  // mostrarAviso: false quando já há outro aviso na tela (ex.: "CAPELOBO DERROTADO!")
  function avancarMissao(mostrarAviso = true) {
    if (tempoDesmaiado >= 0 || naoTemObjetivo(missao) || progressoDaMissao >= missao.quantidade) return;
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

  // Objetivo cumprido: 15 s para pegar o que sobrou no chão e voltar sozinho ao HUB
  function comecarContagemDoFim() {
    barraDoMenu.esconder(); // o botão Voltar ao HUB do fim fica embaixo, no lugar da alça
    if (tempoDaContagemDoFim > 0 || tempoDesmaiado >= 0) return;
    tempoDaContagemDoFim = DURACAO_DA_CONTAGEM_DO_FIM;
    contagemDoFim.hidden = false;
    botaoVoltarNoFimDaMissao.hidden = false;
    // O tutorial aberto some (volta na próxima missão) e o do fim da missão aparece no lugar
    if (!obterSaveAtual()?.tutoriais?.vistos.includes('fimDaMissao')) esconderPopupDeAcao();
  }

  function mostrarContagemDoFim() {
    contagemDoFim.innerHTML = 'Voltando ao HUB em <span>' + Math.ceil(tempoDaContagemDoFim) + '</span>';
  }

  // ---------- Itens (GDD 10.2) ----------

  // Começo da missão: liga os efeitos dos itens consumidos no HUB e mostra os ícones.
  // O treino não usa os efeitos (ficam guardados para a próxima missão de verdade).
  function ligarEfeitosDaMissao() {
    const usaOsEfeitos = missao.tipo !== 'treino'; // a comida fica para a próxima
    const idsDosItens = usaOsEfeitos ? usarEfeitosDaProximaMissao() : [];
    const efeitos = somarEfeitos(idsDosItens);
    ligarEfeitosDosItens(combate, efeitos);
    iconeDoEfeitoDeVelocidade.hidden = efeitos.velocidade <= 0;
  }

  // Vida zerada: perde o controle e cai. A coleta será perdida.
  function comecarDesmaio() {
    tempoDesmaiado = 0;
    contagemDoFim.hidden = true; // arcade: o contador do intervalo para
    botaoProximaOnda.hidden = true;
    coleta = {};
    combate.golpe = null;
    combate.temToqueGuardado = false;
    combate.empurrao = null;
    combate.ataqueAereo = null;
    chefeEnquadrado = null;
    combate.estaEmModoDeAtaque = false;
    pararEscalada(jogador, combate);
    jogador.modelo.visible = true;
  }

  // Tombo de lado (igual à seriema), depois a tela escurece e o jogador vai para o tanque
  function atualizarDesmaio(segundosDoQuadro) {
    const tempoAntes = tempoDesmaiado;
    tempoDesmaiado += segundosDoQuadro;
    const tombo = Math.min(tempoDesmaiado / DURACAO_DO_TOMBO, 1);
    jogador.modelo.rotation.z = tombo * tombo * 1.45;
    jogador.modelo.position.y = obterAlturaDoChao(jogador.modelo.position.x, jogador.modelo.position.z, jogador.alturaDoDesmaio ??= jogador.modelo.position.y) + 0.12 * tombo;
    if (tempoAntes < MOMENTO_DE_ESCURECER && tempoDesmaiado >= MOMENTO_DE_ESCURECER) escurecerTela('DESMAIOU...');
    if (tempoAntes < MOMENTO_DE_IR_PARA_O_TANQUE && tempoDesmaiado >= MOMENTO_DE_IR_PARA_O_TANQUE) {
      aoDesmaiar();
      return true; // trocou de tela
    }
    return false;
  }

  // Tutoriais da missão (save novo; tutoriais.js): desde a versão 0.20.36 (decisão do dono)
  // em ordem fixa (andar, escalar, combate, coleta, corpos), cada um logo depois do anterior.
  // Não aparecem no teste do mapa do editor.
  // Versão 0.20.51: "Começar uma missão" só nas missões com objetivo (não na exploração); com o
  // objetivo cumprido, só "Terminar uma missão"
  const podeMostrarTutorialDaMissao = (idDoTutorial) => idDoTutorial !== 'comecoDaMissao' || missao.tipo !== 'exploracao';
  function verificarTutoriaisDaMissao() {
    if (missao.tipo === 'treino' || tempoDesmaiado >= 0) return;
    if (tempoDaContagemDoFim > 0) tentarMostrarProximoTutorial(TUTORIAIS_DO_FIM_DA_MISSAO);
    else tentarMostrarProximoTutorial(TUTORIAIS_DA_MISSAO, podeMostrarTutorialDaMissao);
  }

  function atualizarHud(segundosDoQuadro = 0) {
    const proporcaoDaVida = combate.vida / combate.vidaMaxima;
    // Verde: vida de base; laranja logo depois: a vida a mais da comida (versão 0.20.6)
    preenchimentoDaVida.style.width = medirVidaDeBase(combate) / combate.vidaMaxima * 100 + '%';
    preenchimentoDaComida.style.width = combate.vidaDaComida / combate.vidaMaxima * 100 + '%';
    preenchimentoDaVida.classList.toggle('vidaBaixa', proporcaoDaVida <= 0.3);
    textoDaVida.textContent = Math.ceil(combate.vida) + ' / ' + combate.vidaMaxima;
    rastroDaVida.style.width = proporcaoDaVida * 100 + '%';
  }

  // ---------- Barras de vida dos inimigos (versão 0.20.62, decisão do dono) ----------

  // Uma barrinha (fundo, rastro vermelho e o verde) para um mob ou chefe, criada uma vez
  function criarBarraDoInimigo(alvo, ehChefe) {
    const elemento = document.createElement('div');
    elemento.className = 'barraDoInimigo' + (ehChefe ? ' doChefe' : '');
    elemento.hidden = true;
    const rastro = document.createElement('div');
    rastro.className = 'rastroDoInimigo';
    const preenchimento = document.createElement('div');
    preenchimento.className = 'vidaDoInimigo';
    elemento.append(rastro, preenchimento);
    camadaDasBarrasDosInimigos.append(elemento);
    const alturaDoNumero = ehChefe ? alvo.alturaDoNumero : alvo.regras.alturaDoNumero ?? ALTURA_DO_NUMERO_NO_MOB;
    return {
      alvo, elemento, rastro, preenchimento, ehChefe,
      altura: alturaDoNumero + (ehChefe ? ALTURA_DA_BARRA_ACIMA_DO_NUMERO_NO_CHEFE : ALTURA_DA_BARRA_ACIMA_DO_NUMERO_NO_MOB),
      proporcaoMostrada: -1,
    };
  }

  function esconderBarraDoInimigo(barra) {
    barra.elemento.hidden = true;
    barra.proporcaoMostrada = -1;
  }

  // Aparece depois do primeiro golpe (vida abaixo da máxima) e some quando o inimigo morre,
  // some da tela ou fica escondido (mobs guardados do arcade)
  function atualizarBarrasDosInimigos() {
    for (const barra of mapa.barrasDosInimigos) {
      const alvo = barra.alvo;
      const vidaMaxima = barra.ehChefe ? alvo.vidaMaxima : alvo.regras.vidaMaxima;
      const estaVivo = barra.ehChefe ? !alvo.foiDerrotado && chefesAtivos.includes(alvo) : alvo.podeSerAcertado;
      if (!estaVivo || alvo.vida <= 0 || alvo.vida >= vidaMaxima || !alvo.modelo.visible || tempoDesmaiado >= 0) {
        if (!barra.elemento.hidden) esconderBarraDoInimigo(barra);
        continue;
      }
      pontoNaTela.set(alvo.x, alvo.modelo.position.y + barra.altura, alvo.z).project(camera);
      if (pontoNaTela.z > 1 || Math.abs(pontoNaTela.x) > 1.2 || Math.abs(pontoNaTela.y) > 1.2) {
        if (!barra.elemento.hidden) esconderBarraDoInimigo(barra);
        continue;
      }
      const proporcao = Math.max(0, alvo.vida / vidaMaxima);
      if (barra.elemento.hidden) {
        // Primeira vez que aparece: o rastro começa cheio, para mostrar o pedaço do 1º golpe
        barra.rastro.style.width = '100%';
        barra.elemento.hidden = false;
        void barra.rastro.offsetWidth; // o navegador guarda os 100% antes de a largura descer
      }
      if (proporcao !== barra.proporcaoMostrada) {
        barra.proporcaoMostrada = proporcao;
        barra.preenchimento.style.width = proporcao * 100 + '%';
        barra.rastro.style.width = proporcao * 100 + '%';
      }
      const x = ((pontoNaTela.x + 1) / 2) * window.innerWidth;
      const y = ((1 - pontoNaTela.y) / 2) * window.innerHeight;
      barra.elemento.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px) translate(-50%, -50%)';
    }
  }

  // Número do dano (versão 0.20.62, decisão do dono; no lugar do número do combo): sobe e some
  // em cima de quem levou o golpe. Vários podem subir juntos, um pouco espalhados para os lados.
  // Uma reserva de elementos é reaproveitada (nada é criado durante o jogo).
  function mostrarNumeroDeDano(alvo, alturaAcimaDoChao, dano) {
    if (!(dano > 0)) return;
    const alturaDoChao = alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z, jogador.modelo.position.y);
    pontoNaTela.set(alvo.x, alturaDoChao + alturaAcimaDoChao, alvo.z).project(camera);
    const numero = numerosDeDano[indiceDoProximoNumeroDeDano];
    indiceDoProximoNumeroDeDano = (indiceDoProximoNumeroDeDano + 1) % numerosDeDano.length;
    numero.textContent = String(Math.round(dano));
    const espalhamento = (Math.random() * 2 - 1) * ESPALHAMENTO_DOS_NUMEROS;
    numero.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + espalhamento + 'px';
    numero.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    numero.hidden = false;
    numero.classList.remove('subindo');
    void numero.offsetWidth; // recomeça a animação
    numero.classList.add('subindo');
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

  // Quem anda na água rasa deixa um anel a cada passo (conta a distância andada desde o último);
  // quem cai nela (pulo, mergulho, arremessado) faz um respingo grande e um anel maior
  function verificarPisada(posicao, registro) {
    const andouAgora = Math.hypot(posicao.x - registro.x, posicao.z - registro.z);
    registro.x = posicao.x;
    registro.z = posicao.z;
    const estaNoArAgora = estaNoAr(posicao);
    const acabouDeCair = registro.estavaNoAr && !estaNoArAgora;
    registro.estavaNoAr = estaNoArAgora;
    if (andouAgora > 1 || !estaNaAguaRasa(posicao.x, posicao.z, posicao.y) || estaNoArAgora) {
      registro.andou = DISTANCIA_ENTRE_PISADAS; // ao entrar na água, a primeira pisada sai na hora
      return;
    }
    // Na superfície da água (no relevo natural ela fica acima dos pés, que estão no fundo)
    const alturaDaAgua = Math.max(posicao.y, mapa.medirNivelDaAgua?.(posicao.x, posicao.z) ?? posicao.y);
    if (acabouDeCair) {
      registro.andou = 0;
      mapa.agua?.emitirOnda(posicao.x, posicao.z, FORCA_DO_ANEL_DA_QUEDA);
      respingosNaAgua.emitir(posicao.x, alturaDaAgua, posicao.z, TAMANHO_DO_RESPINGO_DA_QUEDA);
      return;
    }
    registro.andou += andouAgora;
    if (registro.andou >= DISTANCIA_ENTRE_PISADAS) {
      registro.andou = 0;
      mapa.agua?.emitirOnda(posicao.x, posicao.z);
      respingosNaAgua.emitir(posicao.x, alturaDaAgua, posicao.z);
    }
  }
  function obterRegistroDaPisada(posicao) {
    if (!registrosDasPisadas.has(posicao)) registrosDasPisadas.set(posicao, { x: posicao.x, z: posicao.z, andou: 0, estavaNoAr: false });
    return registrosDasPisadas.get(posicao);
  }

  // Pisadas de todos na água rasa (a cada quadro)
  function atualizarParticulas(segundos) {
    const posicaoDoJogador = jogador.modelo.position;
    verificarPisada(posicaoDoJogador, registroDasPisadasDoJogador);
    for (const mob of mapa.mobsDoMapa.mobs) if (mob.modelo.visible) verificarPisada(mob.modelo.position, obterRegistroDaPisada(mob.modelo.position));
    for (const chefe of chefesAtivos) verificarPisada(chefe.modelo.position, obterRegistroDaPisada(chefe.modelo.position));
    mapa.agua?.atualizar(segundos); // ondinhas, espuma, cáusticas e anéis (agua.js)
    if (mapa.cicloDoDia) respingosNaAgua.definirLuz(mapa.cicloDoDia.corDaAgua);
    soltarRespingosDasCachoeiras(segundos, posicaoDoJogador);
    respingosNaAgua.atualizar(segundos);
    ondasDeImpacto.atualizar(segundos);
    nuvensDeFumaca.atualizar(segundos);
    estrelinhasDoJogador.atualizar(segundos, combate.tempoAtordoado > 0 && tempoDesmaiado < 0);
    sangue.atualizar(segundos);
  }

  // A cada pouco, um respingo no pé de uma cachoeira perto (sorteada), meio fora do lugar
  let tempoAteORespingoDaCachoeira = 0;
  function soltarRespingosDasCachoeiras(segundos, posicaoDoJogador) {
    const pes = mapa.agua?.pesDasCachoeiras;
    if (!pes || pes.length === 0) return;
    tempoAteORespingoDaCachoeira -= segundos;
    if (tempoAteORespingoDaCachoeira > 0) return;
    tempoAteORespingoDaCachoeira = INTERVALO_DOS_RESPINGOS_DA_CACHOEIRA;
    for (let tentativa = 0; tentativa < 6; tentativa++) {
      const [x, y, z] = pes[Math.floor(Math.random() * pes.length)];
      if (Math.abs(x - posicaoDoJogador.x) > DISTANCIA_DOS_RESPINGOS_DA_CACHOEIRA || Math.abs(z - posicaoDoJogador.z) > DISTANCIA_DOS_RESPINGOS_DA_CACHOEIRA) continue;
      respingosNaAgua.emitir(x + (Math.random() - 0.5) * 0.8, y, z + (Math.random() - 0.5) * 0.8, TAMANHO_DO_RESPINGO_DA_CACHOEIRA);
      return;
    }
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

  const tela = {
    // O mapa mudou (editor de mapa): na próxima entrada ele é montado de novo
    esquecerMapa(idDoMapa) {
      if (mapasCriados[idDoMapa] && mapasCriados[idDoMapa] === mapa) mapa = null;
      delete mapasCriados[idDoMapa];
    },
    cena: null, // trocada a cada entrada, conforme o mapa
    camera,
    usaJoystick: true,

    // parametros.missao: a missão escolhida (ver missoes.js); sem missão = treino
    entrar(parametros = {}) {
      estaAtiva = true;
      missao = parametros.missao || TESTE_DO_MAPA;
      // Testando um mapa do editor: o botão volta para o editor
      botaoConfirmarVoltar.textContent = missao.id === 'testeDoMapa' ? 'Voltar ao editor' : 'Voltar ao HUB';
      progressoDaMissao = 0;
      andarDoLabirinto = 1;
      tempoDaDescida = -1;
      if (missao.tipo === 'labirinto') registrarAndarDoLabirinto(1);
      prepararMapa(missao.idDoMapa);
      prepararArcade();
      this.cena = mapa.cena;
      vestirJogador(jogador, obterSaveAtual().aparencia, obterArmasEquipadas());
      // Arcade: a arena (mapaDaArena.js) já põe o início no meio, olhando para o norte
      colocarJogadorNoInicio();
      const anguloDaChegada = mapa.anguloInicial;
      combate = criarEstadoDeCombate();
      // Cada mão usa a arma equipada nela (GDD 9.1 e 11); arma de 2 mãos ocupa as duas
      equiparArmasNoCombate(combate, obterArmasEquipadas());
      colocarEfeitosNaCena();
      pararEscalada(jogador, combate);
      prepararEfeitosDeImpacto();
      ligarEfeitosDaMissao();
      coleta = {};
      avisoDeVitoria.hidden = true;
      tempoDoAvisoDeVitoria = 0;
      tempoDaContagemDoFim = 0;
      tempoDesmaiado = -1;
      contagemDoFim.hidden = true;
      botaoVoltarNoFimDaMissao.hidden = true;
      botaoProximaOnda.hidden = true;
      mostrarObjetivo();
      nomeNaMissao.textContent = obterSaveAtual()?.nome || '';
      esconderPopupDeAcao();
      // A harpia traz o personagem (menos no teste do editor, para testar rápido)
      if (missao.id !== 'testeDoMapa') {
        tocadorDeCutscene.tocar(criarCenaDaHarpiaTrazendo({
          harpia: harpiaDaMissao,
          jogador,
          cena: mapa.cena,
          pontoDeChegada: jogador.modelo.position.clone(),
          anguloNoFim: anguloDaChegada,
          direcaoDeOndeVem: DIRECAO_DA_CHEGADA_DA_HARPIA,
          aoTerminar: () => {},
        }));
      }
      pularCameraParaOEnquadramento();
      clarearTela(); // a cutscene de entrada escureceu a tela no HUB
      hud.hidden = false;
      barraDoMenu.mostrar();
      atualizarHud();
    },

    sair() {
      // Fim da missão (provisório: o botão Voltar ao HUB): a coleta vai para o inventário
      estaAtiva = false;
      barraDoMenu.esconder();
      esconderPopupDeAcao(); // tutorial que não terminou volta na próxima missão
      mostraDeItem.parar(jogador);
      if (Object.keys(coleta).length > 0) guardarColetaNoInventario(coleta);
      respingosNaAgua.esconderTudo();
      ondasDeImpacto.esconderTudo();
      nuvensDeFumaca.esconderTudo();
      estrelinhasDoJogador.atualizar(0, false);
      sangue.esconderTudo();
      coleta = {};
      avisoDeVitoria.hidden = true;
      contagemDoFim.hidden = true;
      botaoVoltarNoFimDaMissao.hidden = true;
      botaoProximaOnda.hidden = true;
      hud.hidden = true;
      jogador.modelo.visible = true;
      for (const numero of numerosDeDano) numero.hidden = true;
      for (const barra of mapa?.barrasDosInimigos || []) esconderBarraDoInimigo(barra);
      confirmacaoDeVoltar.hidden = true;
      if (tempoDaDescida >= 0) clarearTela(); // saiu no meio da descida do labirinto
      tempoDaDescida = -1;
    },

    atualizar(segundosDoQuadro) {
      // Chegada com a harpia: o jogo espera; só a cena da harpia e a câmera se mexem
      if (tocadorDeCutscene.estaTocando()) {
        tocadorDeCutscene.atualizar(segundosDoQuadro);
        enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
        ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
        atualizarParticulas(segundosDoQuadro);
        return;
      }
      // Descendo a escada do labirinto: o jogo espera a tela escurecer e o andar novo ficar pronto
      if (atualizarDescida(segundosDoQuadro)) {
        enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
        return;
      }
      // Perguntando se volta ao HUB ou com um painel do menu aberto: o jogo espera parado
      if (!confirmacaoDeVoltar.hidden || barraDoMenu.estaComPainelAberto()) return;
      // Mostrando um item: o jogo pausa; só o personagem (com o item) e a câmera se mexem
      if (mostraDeItem.estaMostrando()) {
        animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundosDoQuadro, 0);
        mostraDeItem.atualizar(segundosDoQuadro, jogador, medirAnguloParaACamera());
        jogador.modelo.visible = true;
        enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
        mostraDeItem.aproximarCamera(camera, jogador);
        ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
        atualizarParticulas(segundosDoQuadro);
        atualizarHud();
        return;
      }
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
        // Escalando, quem move o corpo é a escalada (escalada.js). Senão: durante o empurrão,
        // o joystick espera; golpeando, fica parado. Com um alvo perto, fica de frente para ele.
        // Responsivo (versão 0.20.29): mexer o joystick corta o fim do golpe e já anda
        // Atordoado (versão 0.20.59): o joystick não move o personagem
        const controle = combate.empurrao || combate.tempoAtordoado > 0 ? JOYSTICK_PARADO : joystick;
        cortarRecuperacaoParaAndar(combate, controle.estaAtivo);
        const multiplicadorDeVelocidade = medirMultiplicadorDeVelocidade(combate);
        atualizarMiraAutomatica();
        if (!atualizarEscalada(jogador, combate, controle, segundosDesdeUltimoQuadro, multiplicadorDeVelocidade > 0)) {
          moverJogador(
            jogador, controle, segundosDesdeUltimoQuadro,
            mapa.limite, mapa.obstaculos, multiplicadorDeVelocidade, combate.alvoDaMira
          );
          verificarComecoDaEscalada(jogador, combate, controle, segundosDesdeUltimoQuadro);
        }
        animarNoAr(jogador, segundosDesdeUltimoQuadro, Math.min(1, Math.hypot(controle.direcaoX, controle.direcaoY)), combate);
        atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, mapa.limite, mapa.obstaculos);
        atualizarRastrosDaArma(rastrosDaArma, jogador.juntas, combate, segundosDesdeUltimoQuadro);
        verificarEscada();
      }

      for (const boneco of mapa.bonecos) boneco.atualizar(segundosDesdeUltimoQuadro);
      mapa.atualizarCenario?.(jogador.modelo.position, segundosDoQuadro, camera); // ex.: teto da caverna some
      mapa.arvoresDoMapa?.atualizar(segundosDesdeUltimoQuadro, camera); // balanço e queda das árvores
      // Brigando com o chefe, os mobs ficam mais calmos (mobs.js)
      contextoDosInimigos.chefeEstaLutando = chefesAtivos.some((chefe) => chefe.estaLutando());
      mapa.mobsDoMapa.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);
      for (const chefe of chefesAtivos) chefe.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);
      mapa.pontosDeColeta.atualizar(segundosDesdeUltimoQuadro);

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

      // Contagem do fim: chegou a zero, volta ao HUB guardando a coleta
      if (tempoDaContagemDoFim > 0) {
        tempoDaContagemDoFim -= segundosDoQuadro;
        mostrarContagemDoFim();
        if (tempoDaContagemDoFim <= 0) {
          registrarAcaoDoTutorial('voltarAoHub'); // voltou sozinho: o tutorial do fim conta como visto
          aoVoltar();
          return;
        }
      }

      // Vida zerada: desmaio
      if (combate.vida <= 0 && tempoDesmaiado < 0) comecarDesmaio();

      // Não pisca mais depois de um acerto (versão 0.20.48, decisão do dono); o tempinho sem
      // dano continua valendo
      if (tempoDesmaiado < 0) jogador.modelo.visible = true;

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
      atualizarHud(segundosDoQuadro);
      atualizarBarrasDosInimigos();
      verificarAcoesDoTutorial();
      verificarTutoriaisDaMissao();
      if (MOSTRAR_MINIMAPA) minimapa.atualizar(segundosDoQuadro, estadoDoMinimapa);
      contarTempoJogado(segundosDoQuadro);
    },

    // Gestos da missão (sempre modo de ataque, GDD 5.2)
    aoTocar() {
      if (tempoDesmaiado >= 0 || mostraDeItem.estaMostrando()) return;
      momentoDoUltimoToque = performance.now();
      tentarAtacar(combate, jogador);
    },
    // Deslizar (decisão do dono): para cima pula (só no chão); para baixo mergulha (só no ar).
    // Lançador (versão 0.20.53): no chão, tocar e, em até JANELA_DO_LANCADOR, deslizar para
    // cima: o deslize vira o lançador no lugar do pulo. Voltar ao HUB agora é só pela barra
    // do menu (versão 0.20.35). Segurar não faz nada (versão 0.20.44).
    aoDeslizar(direcaoX, direcaoY, nomeDaDirecao) {
      if (tempoDesmaiado >= 0 || mostraDeItem.estaMostrando()) return;
      if (nomeDaDirecao === 'cima') {
        const vemDeUmToque = performance.now() - momentoDoUltimoToque <= JANELA_DO_LANCADOR * 1000;
        momentoDoUltimoToque = -Infinity;
        if (vemDeUmToque && tentarLancador(combate, jogador)) registrarAcaoDoTutorial('lancador');
        else if (tentarPular(combate, jogador)) registrarAcaoDoTutorial('pulo');
      } else if (nomeDaDirecao === 'baixo') {
        if (tentarMergulho(combate, jogador)) registrarAcaoDoTutorial('ataqueNoAr');
      }
    },

    aoFazerPinca(fator) {
      multiplicarZoom(fator);
    },
  };
  return tela;
}
