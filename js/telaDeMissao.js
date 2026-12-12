// Tela de missão: o jogador escolhe uma missão no Quadro de missões (missoes.js) e luta num mapa.
// Mapas:
// - 'mapaDeTeste' (etapa 8): bonecos, armadilha e seriemas;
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
// - toque rápido = golpe (mãos se revezando); segurar = ataque pesado;
// - deslizar para cima = pular; para baixo = no ar, mergulho; no chão, recarregar (versão 0.20.14);
// - arrastar = andar; pinça = zoom.
// Sem mira travada e sem números de dano (versão 0.20.14, decisão do dono). No lugar, o
// contador do combo; e com um chefe perto a câmera mostra os dois juntos.
// Itens (GDD 10.2): não se usa item na missão. Os itens consumidos com o Cozinheiro no HUB
// ligam os efeitos no começo da missão (o treino não usa nem gasta os efeitos).
import { criarDetectorDeJogadorEscondido, mostrarContornoEscondido } from './contornoEscondido.js';
import * as THREE from 'three';
import { criarMapaDeTeste, criarArenaDeTreino } from './mapaDeTeste.js';
import { criarPainelDeTreino } from './painelDeTreino.js';
import { criarMapaDoCerrado } from './mapaDoCerrado.js';
import { criarMapaDaCaatinga } from './mapaDaCaatinga.js';
import { OPCOES_DOS_MAPAS } from './cenario.js';
import { NOMES_DOS_ITENS } from './itens.js';
import { criarMostraDeItem, criarModeloDoItemParaMostrar } from './mostrarItem.js';
import { animarPersonagem } from './animacaoDoPersonagem.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import { atualizarEscalada, verificarComecoDaEscalada, animarNoAr, pararEscalada, largarDaParede } from './escalada.js';
import {
  criarCamera, enquadrarJogador, enquadrarJogadorEAlvo, multiplicarZoom, definirAproximacaoDoCombo, ajustarNeblinaACamera, pularCameraParaOEnquadramento, tremerCamera,
} from './camera.js';
import { joystick } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { escurecerTela, clarearTela } from './telaPreta.js';
import { criarTocadorDeCutscene, criarCenaDaHarpiaTrazendo } from './cutscenes.js';
import { criarHarpia } from './harpia.js';
import {
  contarTempoJogado, obterSaveAtual, obterArmasEquipadas, guardarColetaNoInventario, marcarMissaoComoCompleta,
  usarEfeitosDaProximaMissao,
} from './save.js';
import { ICONES_DOS_EFEITOS, somarEfeitos } from './itens.js';
import { tentarMostrarTutorial, aindaVaiVerTutorial } from './tutoriais.js';
import { definirTerreno, obterAlturaDoChao, estaNaAguaRasa, estaNoAr, DIFERENCA_DE_ALTURA_PARA_ACERTAR } from './terreno.js';
import { criarOndasDeImpacto, criarRespingosNaAgua } from './efeitosDeParticulas.js';
import { TREINO, TREINO_DE_COMBOS, naoTemObjetivo } from './missoes.js';
import { criarMinimapa } from './minimapa.js';
import {
  criarEstadoDeCombate, tentarAtacar, causarDanoNoJogador,
  atualizarCombate, medirMultiplicadorDeVelocidade,
  tentarPular, tentarMergulho, registrarAcertoNoCombo, zerarCombo, TEMPO_PARA_PERDER_O_COMBO, ligarEfeitosDosItens, medirVidaDeBase,
  equiparArmasNoCombate, acertarTiro, recarregarArmas, tentarAtaquePesado,
} from './combate.js';

const JOYSTICK_PARADO = { estaAtivo: false, direcaoX: 0, direcaoY: 0 };
const DURACAO_DO_ARRANHAO = 300; // milissegundos
const TAMANHO_DO_ARRANHAO = 100; // pixels
const DURACAO_DA_MARCA_DE_IMPACTO = 350; // milissegundos (furo, pancada, clarão, explosão)
// Avisos de deslizar para baixo no chão (recarga)
const AVISOS_DA_RECARGA = {
  recarregou: 'Recarregou!',
  jaCarregada: 'Já está carregada',
  semArmaDeFogo: 'Sem arma de fogo',
};
// Balas (pistola e canhão): poucas, criadas uma vez e reaproveitadas
const QUANTIDADE_DE_BALAS = 6;
const ALTURA_DA_BALA = 1.1; // metros acima do chão
const TEMPO_MAXIMO_DA_BALA = 2; // segundos: some se não chegar (alvo morreu, etc.)
const DISTANCIA_PARA_ACERTAR_A_BALA = 0.35; // metros (somados ao raio do alvo)
const GEOMETRIA_DA_BALA = new THREE.IcosahedronGeometry(0.07, 0);
const GEOMETRIA_DA_BALA_DE_CANHAO = new THREE.IcosahedronGeometry(0.18, 0);
const MATERIAL_DA_BALA = new THREE.MeshBasicMaterial({ color: 0x2a2030 });
// Câmera com chefe (decisão do dono): chefe perto, a câmera mostra ele e o personagem juntos
// Combo (versão 0.20.16, decisão do dono): a câmera chega até 30% mais perto, no máximo com
// 30 golpes; o número cinza do combo que acabou fica um instante na tela
const APROXIMACAO_MAXIMA_DO_COMBO = 0.3;
const GOLPES_PARA_A_APROXIMACAO_MAXIMA = 30;
const TEMPO_DO_COMBO_CINZA_NA_TELA = 0.8;
// Voltar ao HUB: 5 deslizes para baixo seguidos (no máximo 1,2 s entre um e outro)
const DESLIZES_PARA_BAIXO_PARA_VOLTAR = 5;
const INTERVALO_MAXIMO_ENTRE_DESLIZES_PARA_VOLTAR = 1.2;
const MOSTRAR_MINIMAPA = false; // fora por enquanto (versão 0.20.16, decisão do dono)
const DISTANCIA_PARA_ENQUADRAR_O_CHEFE = 16; // metros: começa a enquadrar
const DISTANCIA_PARA_SOLTAR_O_CHEFE = 22; // metros: volta a seguir só o personagem (folga para não ficar trocando)

// Como criar cada mapa (cada um é criado só na primeira vez que o jogador entra nele)
const CRIADORES_DOS_MAPAS = {
  mapaDeTeste: criarMapaDeTeste,
  arenaDeTreino: criarArenaDeTreino, // treino de combos (versão 0.20.18)
  cerrado: criarMapaDoCerrado,
  caatinga: criarMapaDaCaatinga,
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
const DURACAO_DA_CONTAGEM_DO_FIM = 15; // segundos (GDD 8)
// Desmaio: tempo do tombo, quando a tela começa a escurecer e quando troca para o HUB
const DURACAO_DO_TOMBO = 0.6;
const MOMENTO_DE_ESCURECER = 0.9;
const MOMENTO_DE_IR_PARA_O_TANQUE = 3.0;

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
  jogador.mostraContornoEscondido = true; // atrás de parede, ponte ou plataforma: contorno preto
  const mapasCriados = {};
  let mapa = null;
  // Chefes que aparecem: o da missão de chefe; na exploração (versão 0.20.10), todos os do mapa
  let chefesAtivos = [];
  const mostraDeItem = criarMostraDeItem(); // animação de mostrar o item ganho (mostrarItem.js)
  // Treino de combos: histórico dos gestos, rotas da árvore e reiniciar o boneco
  const painelDeTreino = criarPainelDeTreino({
    aoReiniciarBoneco() {
      for (const boneco of mapa.bonecos) boneco.reiniciar();
      zerarCombo(combate);
    },
  });
  let combate = criarEstadoDeCombate();
  let estaAtiva = false;
  const pontoNaTela = new THREE.Vector3();

  // ---------- HUD ----------
  const hud = document.getElementById('hudDoCombate');
  const preenchimentoDaVida = document.getElementById('preenchimentoDaVida');
  const preenchimentoDaComida = document.getElementById('preenchimentoDaComida');
  const textoDaVida = document.getElementById('textoDaVida');
  const contadorDoCombo = document.getElementById('contadorDoCombo');
  const numeroDoCombo = document.getElementById('numeroDoCombo');
  const numeroCinzaDoCombo = document.getElementById('numeroCinzaDoCombo');
  const numeroBrancoDoCombo = document.getElementById('numeroBrancoDoCombo');
  let golpesDoComboMostrados = -1;
  let corteMostradoDoCombo = -1; // % da camada branca já cortada (só mexe no estilo quando muda)
  let tempoDoComboAcabado = 0; // > 0: o combo acabou e o número cinza ainda fica um instante
  // Voltar ao HUB (versão 0.20.16, decisão do dono): deslizar para baixo 5 vezes seguidas abre
  // a pergunta. Sem botão no canto. Um deslize mais de 1,2 s depois do outro recomeça a conta.
  const confirmacaoDeVoltar = document.getElementById('confirmacaoDeVoltar');
  const botaoConfirmarVoltar = document.getElementById('botaoConfirmarVoltar');
  let deslizesParaBaixoSeguidos = 0;
  let momentoDoUltimoDeslizeParaBaixo = 0;
  let chefeEnquadrado = null; // chefe que a câmera está mostrando junto com o personagem
  const camadaDosNumeros = document.getElementById('numerosDeDano');
  const avisoDeVitoria = document.getElementById('avisoDeVitoria');
  let coleta = {}; // o que foi pego nesta missão (vai para o inventário ao voltar)
  // Quem apanha dos golpes: bonecos de treino, mobs, chefe, pontos de coleta, árvores e corpos
  let alvosDosGolpes = [];
  let tempoDoAvisoDeVitoria = 0;
  let tempoDaContagemDoFim = 0; // > 0: objetivo cumprido, contando para voltar
  let tempoDesmaiado = -1; // >= 0: desmaiou (conta o tempo desde o desmaio)
  const contagemDoFim = document.getElementById('contagemDoFim');
  const botaoVoltarNoFimDaMissao = document.getElementById('botaoVoltarNoFimDaMissao');
  const objetivoDaMissao = document.getElementById('objetivoDaMissao');
  const minimapa = criarMinimapa(document.getElementById('minimapa'));
  // O que o minimapa precisa ler (um objeto só, reaproveitado a cada quadro)
  const estadoDoMinimapa = { jogador, missao: null, mobs: [], pontosDeColeta: [], chefe: null };
  // Ícones dos efeitos dos itens no HUD (valem a missão toda; só aparecem os ligados)
  const iconeDoEfeitoDeDano = document.getElementById('buffDeDano');
  const iconeDoEfeitoDeVelocidade = document.getElementById('buffDeVelocidade');
  iconeDoEfeitoDeDano.textContent = ICONES_DOS_EFEITOS.dano;
  iconeDoEfeitoDeVelocidade.textContent = ICONES_DOS_EFEITOS.velocidade;
  // Balas voando (pool: as mesmas 6 malhas a missão toda, sem criar nada no loop)
  const balas = [];
  for (let i = 0; i < QUANTIDADE_DE_BALAS; i++) {
    const malha = new THREE.Mesh(GEOMETRIA_DA_BALA, MATERIAL_DA_BALA);
    malha.visible = false;
    balas.push({ malha, estaVoando: false, tempo: 0, tiro: null });
  }
  let cenaDasBalas = null;
  // Partículas (os anéis de quem pisa na água rasa são desenhados pela própria água: agua.js)
  const ondasDeImpacto = criarOndasDeImpacto(); // onde o ataque aéreo bate no chão
  const respingosNaAgua = criarRespingosNaAgua(); // splash que sobe a cada pisada na água rasa
  // Quanto cada um já andou desde a última pisada (o jogador e cada inimigo têm o seu)
  const registroDasPisadasDoJogador = { x: 0, z: 0, andou: 0, estavaNoAr: false };
  const registrosDasPisadas = new Map(); // posição (Vector3) → registro

  let missao = TREINO; // missão atual (ver missoes.js)
  let progressoDaMissao = 0; // seriemas mortas, carnes pegas, chefes derrotados ou passos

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
    ferirJogador(dano, origemX, origemZ, tremor = 0.08, origemY = undefined, emSequencia = false, lancaLonge = false) {
      // Desmaiado ou com o objetivo cumprido, não leva mais dano
      if (tempoDesmaiado >= 0 || tempoDaContagemDoFim > 0) return;
      // Um em cima do planalto e o outro embaixo: o ataque não alcança
      if (Math.abs((origemY ?? obterAlturaDoChao(origemX, origemZ)) - jogador.modelo.position.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) return;
      if (causarDanoNoJogador(combate, jogador, dano, origemX, origemZ, emSequencia, lancaLonge)) {
        tremerCamera(tremor);
      }
    },
    tremerCamera,
  };

  // Nada cai no chão (decisão do dono): cada item vai para a coleta na hora e o personagem
  // mostra o item (um de cada tipo, com a quantidade: "+2 Sucata"). O jogo pausa enquanto isso.
  function entregarItens(tipos) {
    const quantidades = {};
    for (const tipo of tipos) quantidades[tipo] = (quantidades[tipo] || 0) + 1;
    for (const [tipo, quantidade] of Object.entries(quantidades)) {
      for (let i = 0; i < quantidade; i++) {
        coleta[tipo] = (coleta[tipo] || 0) + 1;
        if (missao.tipo === 'coleta' && tipo === missao.item) avancarMissao();
      }
      const modelo = criarModeloDoItemParaMostrar(tipo, OPCOES_DOS_MAPAS);
      if (modelo) mostraDeItem.comecar(jogador, mapa.cena, modelo, '+' + quantidade + ' ' + NOMES_DOS_ITENS[tipo]);
    }
  }

  // Vira o personagem para a câmera (para mostrar o item)
  function medirAnguloParaACamera() {
    return Math.atan2(camera.position.x - jogador.modelo.position.x, camera.position.z - jogador.modelo.position.z);
  }

  // Monta (ou reaproveita) o mapa pedido e liga tudo nele
  function prepararMapa(idDoMapa) {
    if (!mapasCriados[idDoMapa]) {
      const novoMapa = CRIADORES_DOS_MAPAS[idDoMapa]();
      for (const boneco of novoMapa.bonecos) {
        boneco.aoLevarGolpe = (dano) => {
          registrarAcertoNoCombo(combate);
          painelDeTreino.somarDano(dano);
        };
      }
      for (const mob of novoMapa.mobsDoMapa.mobs) {
        mob.aoLevarGolpe = () => registrarAcertoNoCombo(combate);
        mob.aoMorrer = () => {
          if (missao.tipo === 'cacada') avancarMissao();
        };
      }
      // Pontos de coleta: o material vai direto para a coleta (com a animação de mostrar)
      for (const ponto of novoMapa.pontosDeColeta.pontos) {
        ponto.aoSoltarMaterial = (tipos) => entregarItens(tipos);
      }
      // Árvore derrubada: tremidinha e, se o jogador estava escalando ela, ele cai
      if (novoMapa.arvoresDoMapa) {
        novoMapa.arvoresDoMapa.aoDerrubar = (arvore) => {
          tremerCamera(0.12);
          const posicao = jogador.modelo.position;
          if (Math.abs(posicao.x - arvore.x) < 1.1 && Math.abs(posicao.z - arvore.z) < 1.1) largarDaParede(jogador, combate);
        };
      }
      // Chefes do mapa (o do bioma e o gigante do mob): combo e aviso de vitória
      for (const chefe of Object.values(novoMapa.chefes || {})) {
        chefe.aoLevarGolpe = () => registrarAcertoNoCombo(combate);
        chefe.aoSerDerrotado = () => {
          avisoDeVitoria.textContent = chefe.nome.toUpperCase() + (chefe.ehFeminino ? ' DERROTADA!' : ' DERROTADO!');
          avisoDeVitoria.hidden = false;
          tempoDoAvisoDeVitoria = TEMPO_DO_AVISO_DE_VITORIA;
          if (missao.tipo === 'chefe') avancarMissao(false);
        };
        // Corpo no chão: cada golpe solta um item (corpos.js)
        chefe.corpo.aoSoltarItens = (tipos) => entregarItens(tipos);
      }
      for (const mob of novoMapa.mobsDoMapa.mobs) mob.corpo.aoSoltarItens = (tipos) => entregarItens(tipos);
      mapasCriados[idDoMapa] = novoMapa;
    }
    if (mapa) mapa.cena.remove(jogador.modelo);
    mapa = mapasCriados[idDoMapa];
    definirTerreno(mapa.terreno || null); // chão com altura (mapa do Cerrado) ou plano
    mapa.cena.add(jogador.modelo);
    mostraDeItem.parar(jogador);
    mapa.reiniciar?.();
    mapa.pontosDeColeta.reiniciar();

    contextoDosInimigos.limiteDoMapa = mapa.limite;
    contextoDosInimigos.obstaculos = mapa.obstaculos;
    contextoDosInimigos.mobsDoMapa = mapa.mobsDoMapa;
    // Quais chefes aparecem (versão 0.20.2, decisão do dono; exploração na 0.20.10):
    // - missão de chefe: só o dela (idDoChefe: o do bioma ou um gigante);
    // - exploração: todos os chefes do mapa (o do bioma e o gigante, cada um no seu lugar);
    // - teste do mapa do editor: o chefe do bioma;
    // - outras missões: nenhum. Os que não aparecem ficam escondidos e parados.
    const chefesDoMapa = mapa.chefes || {};
    if (missao.tipo === 'chefe') chefesAtivos = chefesDoMapa[missao.idDoChefe] ? [chefesDoMapa[missao.idDoChefe]] : [];
    else if (missao.tipo === 'exploracao') chefesAtivos = Object.values(chefesDoMapa);
    else if (missao.id === 'testeDoMapa' && mapa.chefe) chefesAtivos = [mapa.chefe];
    else chefesAtivos = [];
    for (const chefe of Object.values(chefesDoMapa)) chefe.modelo.visible = chefesAtivos.includes(chefe);
    alvosDosGolpes = [...mapa.bonecos, ...mapa.mobsDoMapa.mobs, ...mapa.pontosDeColeta.pontos, ...(mapa.arvoresDoMapa?.arvores || [])];
    alvosDosGolpes.push(...chefesAtivos);
    // Corpos no chão (mobs e chefes): batendo neles saem os itens
    const corpos = mapa.mobsDoMapa.mobs.map((mob) => mob.corpo);
    for (const chefe of chefesAtivos) corpos.push(chefe.corpo);
    alvosDosGolpes.push(...corpos);
    for (const mob of mapa.mobsDoMapa.mobs) mob.devolveVida = true; // bater nele devolve um pouco de vida (combate.js)
    for (const chefe of chefesAtivos) chefe.devolveVida = true;
    // Minimapa: terreno desenhado uma vez; sem grade (mapa plano de treino) ele some.
    // Fora por enquanto (versão 0.20.16, decisão do dono): o lugar dele é do contador do combo.
    if (MOSTRAR_MINIMAPA) minimapa.prepararTerreno(mapa.terreno || null, idDoMapa);
    estadoDoMinimapa.missao = missao;
    estadoDoMinimapa.mobs = mapa.mobsDoMapa.mobs;
    estadoDoMinimapa.pontosDeColeta = mapa.pontosDeColeta.pontos;
    estadoDoMinimapa.chefes = chefesAtivos;

    // Só para testes automáticos (index.html?depurar): deixa ler o estado do mapa
    if (new URLSearchParams(window.location.search).has('depurar')) {
      window.depuracaoDoMapa = { mapa, jogador, camera, lerCombate: () => combate, lerColeta: () => coleta, entregarItens, mostrarArma: (tipo) => mostraDeItem.comecarComArma(jogador, mapa.cena, tipo, OPCOES_DOS_MAPAS, tipo), lerProgresso: () => progressoDaMissao, lerChefes: () => chefesAtivos };
    }
  }
  botaoConfirmarVoltar.addEventListener('click', () => {
    confirmacaoDeVoltar.hidden = true;
    if (estaAtiva && tempoDesmaiado < 0) aoVoltar();
  });
  document.getElementById('botaoContinuarNaMissao').addEventListener('click', () => {
    confirmacaoDeVoltar.hidden = true;
  });

  // Conta os deslizes para baixo seguidos; no quinto, pergunta se quer voltar ao HUB
  function contarDeslizeParaBaixo() {
    const agora = performance.now() / 1000;
    if (agora - momentoDoUltimoDeslizeParaBaixo > INTERVALO_MAXIMO_ENTRE_DESLIZES_PARA_VOLTAR) deslizesParaBaixoSeguidos = 0;
    momentoDoUltimoDeslizeParaBaixo = agora;
    deslizesParaBaixoSeguidos += 1;
    if (deslizesParaBaixoSeguidos < DESLIZES_PARA_BAIXO_PARA_VOLTAR) return false;
    deslizesParaBaixoSeguidos = 0;
    confirmacaoDeVoltar.hidden = false;
    return true;
  }
  // Botão grande embaixo, que aparece com a missão cumprida: volta sem esperar a contagem
  botaoVoltarNoFimDaMissao.addEventListener('click', () => {
    if (estaAtiva && tempoDaContagemDoFim > 0) aoVoltar();
  });

  // Objetivo da missão (ex.: "Seriemas 1/3") no canto esquerdo: aparece quando muda e some
  // esmaecendo logo depois (animação do CSS). Escondido no treino e na exploração.
  function mostrarObjetivo() {
    objetivoDaMissao.hidden = naoTemObjetivo(missao); // treino e exploração: sem objetivo
    const cumprida = progressoDaMissao >= missao.quantidade;
    objetivoDaMissao.textContent = (cumprida ? '✓ ' : '') + missao.nomeDoAlvo + ' ' + Math.min(progressoDaMissao, missao.quantidade) + '/' + missao.quantidade;
    objetivoDaMissao.classList.toggle('cumprida', cumprida);
    objetivoDaMissao.classList.remove('mostrando');
    void objetivoDaMissao.offsetWidth; // reinicia a animação
    objetivoDaMissao.classList.add('mostrando');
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
    if (tempoDaContagemDoFim > 0 || tempoDesmaiado >= 0) return;
    tempoDaContagemDoFim = DURACAO_DA_CONTAGEM_DO_FIM;
    contagemDoFim.hidden = false;
    botaoVoltarNoFimDaMissao.hidden = false;
  }

  function mostrarContagemDoFim() {
    contagemDoFim.innerHTML = 'Voltando ao HUB em <span>' + Math.ceil(tempoDaContagemDoFim) + '</span>';
  }

  // ---------- Itens (GDD 10.2) ----------

  // Começo da missão: liga os efeitos dos itens consumidos no HUB e mostra os ícones.
  // O treino não usa os efeitos (ficam guardados para a próxima missão de verdade).
  function ligarEfeitosDaMissao() {
    const usaOsEfeitos = missao.tipo !== 'treino';
    const idsDosItens = usaOsEfeitos ? usarEfeitosDaProximaMissao() : [];
    const efeitos = somarEfeitos(idsDosItens);
    ligarEfeitosDosItens(combate, efeitos);
    iconeDoEfeitoDeDano.hidden = efeitos.dano <= 0;
    iconeDoEfeitoDeVelocidade.hidden = efeitos.velocidade <= 0;
  }

  // Vida zerada: perde o controle e cai. A coleta será perdida.
  function comecarDesmaio() {
    tempoDesmaiado = 0;
    coleta = {};
    combate.golpe = null;
    combate.temToqueGuardado = false;
    combate.empurrao = null;
    combate.ataqueAereo = null;
    zerarCombo(combate);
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

  // Tutoriais da missão (save novo; tutoriais.js), cada um na primeira vez que a situação
  // acontece. Um por vez: o pop-up para o jogo até o OK.
  const DISTANCIA_PARA_O_TUTORIAL_DE_ATAQUE = 9;
  function verificarTutoriaisDaMissao() {
    if (missao.tipo === 'treino' || tempoDesmaiado >= 0) return;
    if (tentarMostrarTutorial('movimento')) return;
    const posicao = jogador.modelo.position;
    const inimigosVivos = mapa.mobsDoMapa.mobs.filter((mob) => mob.podeSerAcertado && mob.modelo.visible);
    inimigosVivos.push(...chefesAtivos.filter((chefe) => chefe.podeSerAcertado));
    if (aindaVaiVerTutorial('ataques')
      && inimigosVivos.some((inimigo) => Math.hypot(inimigo.x - posicao.x, inimigo.z - posicao.z) < DISTANCIA_PARA_O_TUTORIAL_DE_ATAQUE)
      && tentarMostrarTutorial('ataques')) return;
    // Gestos (pulo, mergulho, recarga): depois do primeiro golpe que acertou um inimigo
    if (aindaVaiVerTutorial('gestos') && inimigosVivos.some((inimigo) => inimigo.vida < (inimigo.vidaMaxima ?? inimigo.regras.vidaMaxima)) && tentarMostrarTutorial('gestos')) return;
    // No ar: jogado para o alto pelo ataque pesado
    if (combate.ultimoAtaqueFoiPesado && estaNoAr(posicao) && tentarMostrarTutorial('noAr')) return;
    if (jogador.escalada.fase === 'naParede' && tentarMostrarTutorial('escalada')) return;
    if (aindaVaiVerTutorial('corpo') && alvosDosGolpes.some((alvo) => alvo.ehCorpo && alvo.podeSerAcertado)) tentarMostrarTutorial('corpo');
  }

  function atualizarHud(segundosDoQuadro = 0) {
    const proporcaoDaVida = combate.vida / combate.vidaMaxima;
    // Verde: vida de base; laranja logo depois: a vida a mais da comida (versão 0.20.6)
    preenchimentoDaVida.style.width = medirVidaDeBase(combate) / combate.vidaMaxima * 100 + '%';
    preenchimentoDaComida.style.width = combate.vidaDaComida / combate.vidaMaxima * 100 + '%';
    preenchimentoDaVida.classList.toggle('vidaBaixa', proporcaoDaVida <= 0.3);
    textoDaVida.textContent = Math.ceil(combate.vida) + ' / ' + combate.vidaMaxima;
    atualizarContadorDoCombo(segundosDoQuadro);
  }

  // Contador do combo (versão 0.20.16): aparece a partir de 2 golpes seguidos, ao lado da
  // barra de vida. O número é branco e a cor escoa para baixo conforme o tempo do combo passa
  // (a camada branca é cortada por cima); quando o combo acaba, fica cinza um instante e some.
  // Só mexe no HTML quando o valor muda. A cada golpe o número dá um pulinho.
  function atualizarContadorDoCombo(segundosDoQuadro) {
    const golpes = combate.golpesDoCombo;
    if (golpes !== golpesDoComboMostrados) {
      const acabou = golpes < golpesDoComboMostrados && golpesDoComboMostrados >= 2;
      if (golpes >= 2) {
        numeroCinzaDoCombo.textContent = String(golpes);
        numeroBrancoDoCombo.textContent = String(golpes);
        contadorDoCombo.hidden = false;
        tempoDoComboAcabado = 0;
        numeroDoCombo.classList.remove('pulinho');
        void numeroDoCombo.offsetWidth; // faz o navegador esquecer a animação anterior
        numeroDoCombo.classList.add('pulinho');
      } else if (acabou) {
        tempoDoComboAcabado = TEMPO_DO_COMBO_CINZA_NA_TELA; // fica o número antigo, todo cinza
      } else if (tempoDoComboAcabado <= 0) {
        contadorDoCombo.hidden = true;
      }
      golpesDoComboMostrados = golpes;
    }
    if (contadorDoCombo.hidden) return;
    let corte = 100; // combo acabado: sem branco nenhum
    if (golpes >= 2) corte = Math.round(Math.min(1, combate.tempoSemAcertar / TEMPO_PARA_PERDER_O_COMBO) * 100);
    if (corte !== corteMostradoDoCombo) {
      corteMostradoDoCombo = corte;
      numeroBrancoDoCombo.style.clipPath = 'inset(' + corte + '% 0 0 0)';
    }
    if (golpes < 2 && tempoDoComboAcabado > 0) {
      tempoDoComboAcabado -= segundosDoQuadro;
      if (tempoDoComboAcabado <= 0) contadorDoCombo.hidden = true;
    }
  }


  function lancarBala(tiro) {
    const bala = balas.find((cadaBala) => !cadaBala.estaVoando);
    if (!bala) {
      acertarTiro(combate, tiro, alvosDosGolpes, tiro.alvo.x, tiro.alvo.z); // sem bala livre: acerta na hora
      return;
    }
    bala.estaVoando = true;
    bala.tempo = 0;
    bala.tiro = tiro;
    bala.malha.geometry = tiro.ehCanhao ? GEOMETRIA_DA_BALA_DE_CANHAO : GEOMETRIA_DA_BALA;
    bala.malha.position.set(tiro.deX, jogador.modelo.position.y + ALTURA_DA_BALA, tiro.deZ);
    bala.malha.visible = true;
  }

  // Cada bala persegue o seu alvo; chegando perto, acerta (no canhão, explode em área)
  function atualizarBalas(segundosDoQuadro) {
    for (const bala of balas) {
      if (!bala.estaVoando) continue;
      const tiro = bala.tiro;
      const posicao = bala.malha.position;
      const distanciaX = tiro.alvo.x - posicao.x;
      const distanciaZ = tiro.alvo.z - posicao.z;
      const distancia = Math.hypot(distanciaX, distanciaZ);
      const passo = tiro.velocidade * segundosDoQuadro;
      bala.tempo += segundosDoQuadro;
      if (distancia <= passo + DISTANCIA_PARA_ACERTAR_A_BALA + (tiro.alvo.raio || 0) * 0.5) {
        terminarBala(bala);
        acertarTiro(combate, tiro, alvosDosGolpes, posicao.x + distanciaX * 0.7, posicao.z + distanciaZ * 0.7);
      } else if (bala.tempo > TEMPO_MAXIMO_DA_BALA) {
        terminarBala(bala);
      } else {
        posicao.x += (distanciaX / distancia) * passo;
        posicao.z += (distanciaZ / distancia) * passo;
        // Sobe ou desce aos poucos até a altura do alvo (planaltos)
        const alturaDoAlvo = (tiro.alvo.modelo ? tiro.alvo.modelo.position.y : obterAlturaDoChao(tiro.alvo.x, tiro.alvo.z, jogador.modelo.position.y)) + ALTURA_DA_BALA;
        posicao.y += (alturaDoAlvo - posicao.y) * Math.min(1, passo / distancia);
      }
    }
  }

  function terminarBala(bala) {
    bala.estaVoando = false;
    bala.malha.visible = false;
    bala.tiro = null;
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

  // Coloca as balas na cena do mapa atual (cada mapa tem a sua cena)
  function colocarBalasNaCena(cena) {
    for (const bala of balas) {
      terminarBala(bala);
      if (cenaDasBalas) cenaDasBalas.remove(bala.malha);
      cena.add(bala.malha);
    }
    cenaDasBalas = cena;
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

  // Marca do corte de facão (1 risco, estilo quadrinho) no ponto do golpe.
  // A mão direita corta de cima à direita para baixo à esquerda; a esquerda, espelhado.
  function mostrarArranhao(x, z, lado) {
    pontoNaTela.set(x, obterAlturaDoChao(x, z, jogador.modelo.position.y) + 1.15, z).project(camera);
    const arranhao = document.createElement('div');
    arranhao.className = 'arranhao' + (lado === 'esquerda' ? ' espelhado' : '');
    arranhao.style.width = TAMANHO_DO_ARRANHAO + 'px';
    arranhao.style.height = TAMANHO_DO_ARRANHAO + 'px';
    arranhao.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    arranhao.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    arranhao.innerHTML = '<div class="risco"></div>'; // corte de facão: um risco só
    camadaDosNumeros.appendChild(arranhao);
    setTimeout(() => arranhao.remove(), DURACAO_DO_ARRANHAO);
  }

  // Marca de impacto por tipo (GDD 9.6): furo (perfurante), "POW!" (contundente),
  // clarão na boca da arma (disparo) e "BUM!" (bala de canhão explodindo)
  function mostrarMarcaDeImpacto(x, z, classe, texto) {
    pontoNaTela.set(x, obterAlturaDoChao(x, z, jogador.modelo.position.y) + 1.15, z).project(camera);
    const marca = document.createElement('div');
    marca.className = 'marcaDeImpacto ' + classe;
    marca.textContent = texto;
    marca.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    marca.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    camadaDosNumeros.appendChild(marca);
    setTimeout(() => marca.remove(), DURACAO_DA_MARCA_DE_IMPACTO);
  }

  function prepararEfeitosDeImpacto() {
    combate.aoImpactar = ({ x, z, tremor, lado, tipoDeDano, ehDoTiro }) => {
      if (tipoDeDano === 'disparo') mostrarMarcaDeImpacto(x, z, 'claraoDoTiro', '');
      else if (ehDoTiro && tipoDeDano === 'contundente') mostrarMarcaDeImpacto(x, z, 'explosao', 'BUM!');
      else if (tipoDeDano === 'perfurante') mostrarMarcaDeImpacto(x, z, 'furo', '');
      else if (tipoDeDano === 'contundente' || tipoDeDano === 'mergulho') mostrarMarcaDeImpacto(x, z, 'pancada', 'POW!');
      else mostrarArranhao(x, z, lado);
      tremerCamera(tremor);
    };
    // Ataque aéreo bateu no chão: onda de poeira
    combate.aoPousarDoMergulho = ({ x, y, z }) => ondasDeImpacto.emitir(x, y, z);
    // Bala saindo: a tela pega uma bala livre e ela voa até o alvo
    combate.aoAtirar = (tiro) => lancarBala(tiro);
  }

  return {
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
      missao = parametros.missao || TREINO;
      // Testando um mapa do editor: o botão volta para o editor
      botaoConfirmarVoltar.textContent = missao.id === 'testeDoMapa' ? 'Voltar ao editor' : 'Voltar ao HUB';
      deslizesParaBaixoSeguidos = 0;
      progressoDaMissao = 0;
      prepararMapa(missao.idDoMapa);
      this.cena = mapa.cena;
      vestirJogador(jogador, obterSaveAtual().aparencia, obterArmasEquipadas());
      jogador.modelo.position.set(mapa.posicaoInicial.x, mapa.posicaoInicial.y ?? obterAlturaDoChao(mapa.posicaoInicial.x, mapa.posicaoInicial.z), mapa.posicaoInicial.z);
      jogador.alturaDoDesmaio = undefined;
      jogador.anguloDoCorpo = mapa.anguloInicial;
      jogador.modelo.rotation.y = jogador.anguloDoCorpo;
      jogador.modelo.rotation.z = 0;
      combate = criarEstadoDeCombate();
      // Cada mão usa a arma equipada nela (GDD 9.1 e 11); arma de 2 mãos ocupa as duas
      equiparArmasNoCombate(combate, obterArmasEquipadas());
      colocarBalasNaCena(mapa.cena);
      respingosNaAgua.colocarNaCena(mapa.cena);
      ondasDeImpacto.colocarNaCena(mapa.cena);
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
      mostrarObjetivo();
      // A harpia traz o personagem (menos no teste do editor, para testar rápido)
      if (missao.id !== 'testeDoMapa') {
        tocadorDeCutscene.tocar(criarCenaDaHarpiaTrazendo({
          harpia: harpiaDaMissao,
          jogador,
          cena: mapa.cena,
          pontoDeChegada: jogador.modelo.position.clone(),
          anguloNoFim: mapa.anguloInicial,
          direcaoDeOndeVem: DIRECAO_DA_CHEGADA_DA_HARPIA,
          aoTerminar: () => {},
        }));
      }
      pularCameraParaOEnquadramento();
      clarearTela(); // a cutscene de entrada escureceu a tela no HUB
      hud.hidden = false;
      painelDeTreino.mostrar(missao.id === TREINO_DE_COMBOS.id);
      atualizarHud();
    },

    sair() {
      // Fim da missão (provisório: o botão Voltar ao HUB): a coleta vai para o inventário
      estaAtiva = false;
      mostraDeItem.parar(jogador);
      if (Object.keys(coleta).length > 0) guardarColetaNoInventario(coleta);
      for (const bala of balas) terminarBala(bala);
      respingosNaAgua.esconderTudo();
      ondasDeImpacto.esconderTudo();
      coleta = {};
      avisoDeVitoria.hidden = true;
      contagemDoFim.hidden = true;
      botaoVoltarNoFimDaMissao.hidden = true;
      hud.hidden = true;
      painelDeTreino.mostrar(false);
      camadaDosNumeros.replaceChildren();
      jogador.modelo.visible = true;
      contadorDoCombo.hidden = true;
      golpesDoComboMostrados = -1;
      corteMostradoDoCombo = -1;
      tempoDoComboAcabado = 0;
      confirmacaoDeVoltar.hidden = true;
      definirAproximacaoDoCombo(1);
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
      // Perguntando se volta ao HUB: o jogo espera parado
      if (!confirmacaoDeVoltar.hidden) return;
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
        // Escalando, quem move o corpo é a escalada (escalada.js). Senão: durante o empurrão,
        // o joystick espera; golpeando, anda mais devagar.
        const multiplicadorDeVelocidade = medirMultiplicadorDeVelocidade(combate);
        if (!atualizarEscalada(jogador, combate, joystick, segundosDesdeUltimoQuadro, multiplicadorDeVelocidade > 0)) {
          moverJogador(
            jogador, combate.empurrao ? JOYSTICK_PARADO : joystick, segundosDesdeUltimoQuadro,
            mapa.limite, mapa.obstaculos, multiplicadorDeVelocidade
          );
          verificarComecoDaEscalada(jogador, combate, joystick, segundosDesdeUltimoQuadro);
        }
        animarNoAr(jogador, segundosDesdeUltimoQuadro);
        atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, mapa.limite, mapa.obstaculos);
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
          aoVoltar();
          return;
        }
      }

      // Vida zerada: desmaio
      if (combate.vida <= 0 && tempoDesmaiado < 0) comecarDesmaio();

      // Pisca enquanto está no tempinho sem dano depois de um acerto
      if (tempoDesmaiado < 0) {
        jogador.modelo.visible = combate.tempoSemDano <= 0 || Math.floor(combate.tempoSemDano * 12) % 2 === 0;
      }

      // Quanto maior o combo, mais perto a câmera (versão 0.20.16, decisão do dono)
      definirAproximacaoDoCombo(1 - APROXIMACAO_MAXIMA_DO_COMBO * Math.min(1, combate.golpesDoCombo / GOLPES_PARA_A_APROXIMACAO_MAXIMA));
      // Chefe perto: a câmera enquadra o jogador e o chefe juntos (decisão do dono)
      const alvo = acharChefeParaEnquadrar();
      if (alvo) enquadrarJogadorEAlvo(camera, jogador.modelo.position, alvo.x, alvo.z, segundosDoQuadro);
      else enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
      // Contorno preto só quando algo esconde o jogador (as cópias custam desenho)
      mostrarContornoEscondido(jogador.partesDoCorpo, detectarJogadorEscondido(segundosDoQuadro, camera, jogador.modelo.position, mapa.malhasQueEscondem));
      ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
      atualizarBalas(segundosDesdeUltimoQuadro);
      atualizarParticulas(segundosDoQuadro);
      atualizarHud(segundosDoQuadro);
      painelDeTreino.atualizar(segundosDoQuadro, estaNoAr(jogador.modelo.position));
      verificarTutoriaisDaMissao();
      if (MOSTRAR_MINIMAPA) minimapa.atualizar(segundosDoQuadro, estadoDoMinimapa);
      contarTempoJogado(segundosDoQuadro);
    },

    // Gestos da missão (sempre modo de ataque, GDD 5.2)
    aoTocar() {
      deslizesParaBaixoSeguidos = 0;
      if (tempoDesmaiado >= 0 || mostraDeItem.estaMostrando()) return;
      painelDeTreino.registrarGesto('TAP');
      tentarAtacar(combate, jogador);
    },
    // Deslizar (decisão do dono, versão 0.20.14): para cima pula; para baixo, no ar, mergulha
    // e, no chão, recarrega a pistola e o canhão. 5 para baixo seguidos: pergunta se volta ao HUB.
    aoDeslizar(direcaoX, direcaoY, nomeDaDirecao) {
      if (nomeDaDirecao !== 'baixo') deslizesParaBaixoSeguidos = 0;
      if (tempoDesmaiado >= 0 || mostraDeItem.estaMostrando()) return;
      if (nomeDaDirecao === 'baixo' && contarDeslizeParaBaixo()) return;
      if (nomeDaDirecao === 'cima' || nomeDaDirecao === 'baixo') painelDeTreino.registrarGesto(nomeDaDirecao === 'cima' ? 'UP' : 'DOWN');
      if (nomeDaDirecao === 'cima') tentarPular(combate, jogador);
      else if (nomeDaDirecao === 'baixo' && !tentarMergulho(combate, jogador) && !estaNoAr(jogador.modelo.position)) {
        const resultado = recarregarArmas(combate);
        // No treino de combos o aviso da recarga não aparece (tela limpa)
        if (!painelDeTreino.estaVisivel()) mostrarAvisoDeGesto(AVISOS_DA_RECARGA[resultado]);
      }
    },
    // Segurar o dedo parado (decisão do dono): ataque pesado (GDD 5.2)
    aoSegurar() {
      deslizesParaBaixoSeguidos = 0;
      if (tempoDesmaiado >= 0 || mostraDeItem.estaMostrando()) return;
      painelDeTreino.registrarGesto('HOLD');
      tentarAtaquePesado(combate, jogador);
    },

    aoFazerPinca(fator) {
      multiplicarZoom(fator);
    },
  };
}
