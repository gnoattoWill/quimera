// Tela de missão: o jogador escolhe uma missão no Quadro de missões (missoes.js) e luta num mapa.
// Por enquanto há dois mapas (provisórios até os mapas de verdade, etapa 18):
// - 'mapaDeTeste' (etapa 8): bonecos, armadilha e seriemas;
// - 'arenaDoCapelobo' (etapa 11): o primeiro chefe.
// O que é coletado (carne, partes de chefe) vai para o inventário ao voltar ao HUB.
// Fim da missão (etapa 12, GDD 8 e 9.4):
// - objetivo da missão cumprido (caçada, coleta ou chefe, etapa 13): a missão fica marcada
//   como completa no save, contagem de 15 s e volta ao HUB guardando a coleta; durante a
//   contagem dá para pegar itens e o jogador não leva dano. O treino não tem objetivo;
// - vida zerada: desmaio. O personagem cai, a tela escurece e ele acorda no tanque do HUB,
//   perdendo a coleta da missão.
//
// Cada mapa é um objeto com: cena, obstaculos, limite, posicaoInicial, anguloInicial,
// inicioDaNeblina, fimDaNeblina, bonecos, armadilhas, mobsDoMapa, pontosDeColeta (materiais.js),
// chefe (ou null) e,
// se quiser, reiniciar() (chamado toda vez que o jogador entra).
// Gestos (GDD 5.2): na missão o jogador está sempre no modo de ataque.
// - toque rápido = golpe (mãos se revezando, gasta stamina);
// - deslizar para cima = travar a mira; para baixo = destravar;
//   para os lados = com a mira travada, trocar o alvo; com a mira solta, trocar o item;
// - segurar = usar o item selecionado (só com a mira solta, etapa 16);
// - arrastar = andar; pinça = zoom.
// Itens (GDD 10.2): o jogador leva a mochila escolhida no Quadro de missões (até 5 itens).
import * as THREE from 'three';
import { criarMapaDeTeste } from './mapaDeTeste.js';
import { criarArenaDoCapelobo } from './arenaDoCapelobo.js';
import { OPCOES_DOS_MAPAS } from './cenario.js';
import { criarItensNoChao, NOMES_DOS_ITENS } from './coleta.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import {
  criarCamera, enquadrarJogador, enquadrarJogadorEAlvo, multiplicarZoom, ajustarNeblinaACamera, pularCameraParaOEnquadramento, tremerCamera,
} from './camera.js';
import { joystick } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { escurecerTela } from './telaPreta.js';
import {
  contarTempoJogado, obterSaveAtual, obterMaosEquipadas, guardarColetaNoInventario, marcarMissaoComoCompleta, gastarItem,
} from './save.js';
import { ITENS_FABRICADOS, ICONES_DOS_BUFFS, ajustarMochila } from './itens.js';
import { METADE_DO_ANTEBRACO } from './personagem.js';
import { TREINO } from './missoes.js';
import { calcularDanoDaMao } from './maos.js';
import {
  criarEstadoDeCombate, tentarAtacar, causarDanoNoJogador,
  atualizarCombate, medirMultiplicadorDeVelocidade, medirChanceDeAcerto,
  travarMiraNoMaisPerto, destravarMira, trocarAlvoTravado, curarJogador, aplicarBuff,
  comecarUsoDeItem, estaUsandoItem, cancelarUsoDeItem,
  VIDA_MAXIMA_DO_JOGADOR, STAMINA_MAXIMA,
} from './combate.js';

const JOYSTICK_PARADO = { estaAtivo: false, direcaoX: 0, direcaoY: 0 };
const DURACAO_DO_NUMERO_DE_DANO = 800; // milissegundos
const SEGUNDOS_PARA_O_BUFF_PISCAR = 5; // o ícone do buff pisca nos últimos segundos
const TAMANHO_DO_ITEM_NA_MAO = 0.3; // metros
const DURACAO_DO_ARRANHAO = 300; // milissegundos
const TAMANHO_DO_ARRANHAO = 100; // pixels
const ALTURA_DO_MARCADOR_EM_MOBS = 1.9; // metros acima do chão (chefes usam alturaDoNumero)

// Como criar cada mapa (cada um é criado só na primeira vez que o jogador entra nele)
const CRIADORES_DOS_MAPAS = {
  mapaDeTeste: criarMapaDeTeste,
  arenaDoCapelobo: criarArenaDoCapelobo,
};
const TEMPO_DO_AVISO_DE_VITORIA = 3.5; // segundos
const DURACAO_DA_CONTAGEM_DO_FIM = 15; // segundos (GDD 8)
// Desmaio: tempo do tombo, quando a tela começa a escurecer e quando troca para o HUB
const DURACAO_DO_TOMBO = 0.6;
const MOMENTO_DE_ESCURECER = 0.9;
const MOMENTO_DE_IR_PARA_O_TANQUE = 3.0;

// aoVoltar(): volta ao HUB guardando a coleta. aoDesmaiar(): volta ao tanque, sem a coleta.
export function criarTelaDeMissao({ aoVoltar, aoDesmaiar }) {
  const camera = criarCamera();
  const jogador = criarJogador();
  const mapasCriados = {};
  let mapa = null;
  let itensNoChao = null;
  let combate = criarEstadoDeCombate();
  let estaAtiva = false;
  const pontoNaTela = new THREE.Vector3();

  // ---------- HUD ----------
  const hud = document.getElementById('hudDoCombate');
  const preenchimentoDaVida = document.getElementById('preenchimentoDaVida');
  const textoDaVida = document.getElementById('textoDaVida');
  const preenchimentoDaStamina = document.getElementById('preenchimentoDaStamina');
  const marcadorDaMira = document.getElementById('marcadorDaMira');
  const camadaDosNumeros = document.getElementById('numerosDeDano');
  const avisoDeVitoria = document.getElementById('avisoDeVitoria');
  let coleta = {}; // o que foi pego nesta missão (vai para o inventário ao voltar)
  let alvosDosGolpes = [];
  let alvosDaMira = []; // quem pode ser travado: bonecos de treino, mobs e chefe
  let tempoDoAvisoDeVitoria = 0;
  let tempoDaContagemDoFim = 0; // > 0: objetivo cumprido, contando para voltar
  let tempoDesmaiado = -1; // >= 0: desmaiou (conta o tempo desde o desmaio)
  const contagemDoFim = document.getElementById('contagemDoFim');
  const objetivoDaMissao = document.getElementById('objetivoDaMissao');
  // Itens levados (etapa 16): quantidade de cada um e qual está no quadradinho
  const carrosselDeItens = document.getElementById('carrosselDeItens');
  const quadradinhoDoItem = document.getElementById('quadradinhoDoItem');
  const iconeDoItem = document.getElementById('iconeDoItem');
  const quantidadeDoItem = document.getElementById('quantidadeDoItem');
  const itemAnterior = document.getElementById('itemAnterior');
  const itemProximo = document.getElementById('itemProximo');
  const nomeDoItem = document.getElementById('nomeDoItem');
  const imagensDosItensNaMao = {}; // um sprite por tipo de item, criado na primeira vez que é usado
  // Ícone de cada buff no HUD e se ele está aparecendo / piscando (para só mexer no HTML quando muda)
  const iconesDosBuffs = {
    dano: { elemento: document.getElementById('buffDeDano'), estaAparecendo: false, estaPiscando: false },
    velocidade: { elemento: document.getElementById('buffDeVelocidade'), estaAparecendo: false, estaPiscando: false },
  };
  iconesDosBuffs.dano.elemento.textContent = ICONES_DOS_BUFFS.dano;
  iconesDosBuffs.velocidade.elemento.textContent = ICONES_DOS_BUFFS.velocidade;
  let itensLevados = {}; // { idDoItem: quantidade }
  let idsDosItensLevados = []; // ordem do quadradinho (só os que ainda têm)
  let indiceDoItemSelecionado = 0;
  let missao = TREINO; // missão atual (ver missoes.js)
  let progressoDaMissao = 0; // seriemas mortas, carnes pegas ou chefes derrotados

  // O que mobs e chefes precisam saber do mundo (um objeto só, reaproveitado a cada quadro)
  const contextoDosInimigos = {
    posicaoDoJogador: jogador.modelo.position,
    limiteDoMapa: 0,
    obstaculos: [],
    mobsDoMapa: null,
    ferirJogador(dano, origemX, origemZ, tremor = 0.08) {
      // Desmaiado ou com o objetivo cumprido, não leva mais dano
      if (tempoDesmaiado >= 0 || tempoDaContagemDoFim > 0) return;
      if (causarDanoNoJogador(combate, jogador, dano, origemX, origemZ)) {
        mostrarNumeroDeDano(dano, jogador.modelo.position.x, 1.9, jogador.modelo.position.z);
        tremerCamera(tremor);
      }
    },
    soltarItens(tipos, x, z) {
      itensNoChao.soltarItens(tipos, x, z);
    },
    tremerCamera,
  };

  function pegarItem(tipo, x, z) {
    coleta[tipo] = (coleta[tipo] || 0) + 1;
    if (missao.tipo === 'coleta' && tipo === missao.item) avancarMissao();
    mostrarNumeroDeDano('+1 ' + NOMES_DOS_ITENS[tipo], x, 1.2, z, 'carne');
  }

  // Monta (ou reaproveita) o mapa pedido e liga tudo nele
  function prepararMapa(idDoMapa) {
    if (!mapasCriados[idDoMapa]) {
      const novoMapa = CRIADORES_DOS_MAPAS[idDoMapa]();
      novoMapa.itensNoChao = criarItensNoChao(novoMapa.cena, OPCOES_DOS_MAPAS);
      for (const boneco of novoMapa.bonecos) {
        boneco.aoLevarGolpe = (dano) => mostrarNumeroDeDano(dano, boneco.x, 1.7, boneco.z);
      }
      for (const mob of novoMapa.mobsDoMapa.mobs) {
        mob.aoLevarGolpe = (dano) => mostrarNumeroDeDano(dano, mob.x, 1.6, mob.z);
        mob.aoMorrer = () => { if (missao.tipo === 'cacada') avancarMissao(); };
      }
      // Pontos de coleta: o material solto cai no chão para pegar (igual à carne)
      for (const ponto of novoMapa.pontosDeColeta.pontos) {
        ponto.aoSoltarMaterial = (tipos, x, z) => itensNoChao.soltarItens(tipos, x, z);
      }
      if (novoMapa.chefe) {
        const chefe = novoMapa.chefe;
        chefe.aoLevarGolpe = (dano) => mostrarNumeroDeDano(dano, chefe.x, chefe.alturaDoNumero, chefe.z);
        chefe.aoSerDerrotado = () => {
          avisoDeVitoria.textContent = chefe.nome.toUpperCase() + ' DERROTADO!';
          avisoDeVitoria.hidden = false;
          tempoDoAvisoDeVitoria = TEMPO_DO_AVISO_DE_VITORIA;
          if (missao.tipo === 'chefe') avancarMissao(false);
        };
      }
      mapasCriados[idDoMapa] = novoMapa;
    }
    if (mapa) mapa.cena.remove(jogador.modelo);
    mapa = mapasCriados[idDoMapa];
    mapa.cena.add(jogador.modelo);
    itensNoChao = mapa.itensNoChao;
    itensNoChao.esvaziar();
    mapa.reiniciar?.();
    mapa.pontosDeColeta.reiniciar();

    contextoDosInimigos.limiteDoMapa = mapa.limite;
    contextoDosInimigos.obstaculos = mapa.obstaculos;
    contextoDosInimigos.mobsDoMapa = mapa.mobsDoMapa;
    alvosDaMira = [...mapa.bonecos, ...mapa.mobsDoMapa.mobs];
    if (mapa.chefe) alvosDaMira.push(mapa.chefe);
    alvosDosGolpes = [...alvosDaMira, ...mapa.pontosDeColeta.pontos]; // pontos de coleta apanham, mas não entram na mira

    // Só para testes automáticos (index.html?depurar): deixa ler o estado do mapa
    if (new URLSearchParams(window.location.search).has('depurar')) {
      window.depuracaoDoMapa = { mapa, jogador, camera, lerCombate: () => combate, lerColeta: () => coleta, lerProgresso: () => progressoDaMissao };
    }
  }
  document.getElementById('botaoVoltarAoHub').addEventListener('click', () => {
    if (estaAtiva && tempoDesmaiado < 0) aoVoltar();
  });

  // Objetivo da missão (ex.: "Seriemas 1/3") no canto esquerdo: aparece quando muda e some
  // esmaecendo logo depois (animação do CSS). Escondido no treino.
  function mostrarObjetivo() {
    objetivoDaMissao.hidden = missao.tipo === 'treino';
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

  // Objetivo cumprido: 15 s para pegar o que sobrou no chão e voltar sozinho ao HUB
  function comecarContagemDoFim() {
    if (tempoDaContagemDoFim > 0 || tempoDesmaiado >= 0) return;
    tempoDaContagemDoFim = DURACAO_DA_CONTAGEM_DO_FIM;
    contagemDoFim.hidden = false;
  }

  function mostrarContagemDoFim() {
    contagemDoFim.innerHTML = 'Voltando ao HUB em <span>' + Math.ceil(tempoDaContagemDoFim) + '</span>';
  }

  // ---------- Itens (etapa 16) ----------

  function prepararItensLevados() {
    const save = obterSaveAtual();
    itensLevados = ajustarMochila(save.mochila, save.itens);
    idsDosItensLevados = Object.keys(ITENS_FABRICADOS).filter((idDoItem) => itensLevados[idDoItem] > 0);
    indiceDoItemSelecionado = 0;
    mostrarItemSelecionado();
  }

  // Desenha o carrossel: item selecionado no meio, metade do anterior e do próximo atrás.
  // Com 2 itens, o outro aparece só à direita; com 1, sem vizinhos.
  // Mochila vazia: o carrossel some e as barras voltam a ocupar a largura toda.
  // animacao: null (nada), 'girarParaDireita' / 'girarParaEsquerda' (trocou de item:
  // os quadrados giram como uma roda) ou 'pular' (usou um item).
  function mostrarItemSelecionado(animacao = null) {
    const quantidadeDeTipos = idsDosItensLevados.length;
    carrosselDeItens.hidden = quantidadeDeTipos === 0;
    hud.classList.toggle('comItens', quantidadeDeTipos > 0);
    if (quantidadeDeTipos === 0) return;
    const idDoItem = idsDosItensLevados[indiceDoItemSelecionado];
    iconeDoItem.textContent = ITENS_FABRICADOS[idDoItem].icone;
    quantidadeDoItem.textContent = String(itensLevados[idDoItem]);
    const idDoProximo = idsDosItensLevados[(indiceDoItemSelecionado + 1) % quantidadeDeTipos];
    const idDoAnterior = idsDosItensLevados[(indiceDoItemSelecionado - 1 + quantidadeDeTipos) % quantidadeDeTipos];
    itemProximo.hidden = quantidadeDeTipos < 2;
    itemAnterior.hidden = quantidadeDeTipos < 3;
    itemProximo.textContent = ITENS_FABRICADOS[idDoProximo].icone;
    itemAnterior.textContent = ITENS_FABRICADOS[idDoAnterior].icone;
    // Hífen que não quebra linha: "orelha-de-pau" fica junto (quebra só nos espaços)
    nomeDoItem.textContent = ITENS_FABRICADOS[idDoItem].nome.replaceAll('-', '\u2011');
    if (animacao) {
      carrosselDeItens.classList.remove('girarParaDireita', 'girarParaEsquerda', 'pular');
      void carrosselDeItens.offsetWidth; // reinicia a animação do CSS
      carrosselDeItens.classList.add(animacao);
    }
  }

  // Deslizar para os lados com a mira solta. sentido: 1 = próximo, -1 = anterior
  function trocarItem(sentido) {
    if (idsDosItensLevados.length === 0) {
      mostrarAvisoDeGesto('Sem itens na mochila');
      return;
    }
    const quantidade = idsDosItensLevados.length;
    indiceDoItemSelecionado = (indiceDoItemSelecionado + sentido + quantidade) % quantidade;
    // Deslizou para a direita: o item da direita gira para o meio
    mostrarItemSelecionado(sentido > 0 ? 'girarParaDireita' : 'girarParaEsquerda');
    mostrarAvisoDeGesto(ITENS_FABRICADOS[idsDosItensLevados[indiceDoItemSelecionado]].nome);
  }

  // Imagem do item que aparece na mão durante o uso (o ícone desenhado num quadradinho de textura)
  function obterImagemDoItemNaMao(idDoItem) {
    if (!imagensDosItensNaMao[idDoItem]) {
      const tela = document.createElement('canvas');
      tela.width = 64;
      tela.height = 64;
      const pincel = tela.getContext('2d');
      pincel.font = '52px sans-serif';
      pincel.textAlign = 'center';
      pincel.textBaseline = 'middle';
      pincel.fillText(ITENS_FABRICADOS[idDoItem].icone, 32, 36);
      const textura = new THREE.CanvasTexture(tela);
      textura.colorSpace = THREE.SRGBColorSpace;
      // depthTest desligado: o item aparece por cima do corpo, mesmo com a câmera atrás do
      // personagem (senão a cabeça esconderia o item na boca)
      const imagem = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, fog: false, depthTest: false }));
      imagem.renderOrder = 10;
      imagem.scale.setScalar(TAMANHO_DO_ITEM_NA_MAO);
      // Na palma: um pouco depois do pulso (o encaixe começa na costura e desce)
      imagem.position.set(0, -METADE_DO_ANTEBRACO - 0.1, 0.06);
      imagensDosItensNaMao[idDoItem] = imagem;
    }
    return imagensDosItensNaMao[idDoItem];
  }

  // Segurar com a mira solta: usa o item do quadradinho.
  // O item sai da mochila na hora; o efeito acontece no gole da animação (combate.js).
  function usarItemSelecionado() {
    if (idsDosItensLevados.length === 0) {
      mostrarAvisoDeGesto('Sem itens na mochila');
      return;
    }
    const idDoItem = idsDosItensLevados[indiceDoItemSelecionado];
    const item = ITENS_FABRICADOS[idDoItem];
    if (item.efeito.tipo === 'cura' && combate.vida >= VIDA_MAXIMA_DO_JOGADOR) {
      mostrarAvisoDeGesto('A vida já está cheia');
      return; // não gasta o item à toa
    }
    const imagemNaMao = obterImagemDoItemNaMao(idDoItem);
    const comecou = comecarUsoDeItem(
      combate,
      () => {
        // Gole: o item some da mão e o efeito acontece
        imagemNaMao.visible = false;
        const posicao = jogador.modelo.position;
        if (item.efeito.tipo === 'cura') {
          const vidaRecuperada = curarJogador(combate, item.efeito.vida);
          mostrarNumeroDeDano('+' + vidaRecuperada, posicao.x, 1.9, posicao.z, 'cura');
        } else {
          aplicarBuff(combate, item.efeito.atributo, item.efeito.multiplicador, item.efeito.segundos);
          mostrarNumeroDeDano(ICONES_DOS_BUFFS[item.efeito.atributo], posicao.x, 1.9, posicao.z, 'buff');
        }
      },
      () => imagemNaMao.removeFromParent()
    );
    if (!comecou) return;
    imagemNaMao.visible = true;
    jogador.juntas.encaixeDaMaoDireita.add(imagemNaMao);

    gastarItem(idDoItem);
    itensLevados[idDoItem] -= 1;
    if (itensLevados[idDoItem] <= 0) {
      idsDosItensLevados.splice(indiceDoItemSelecionado, 1);
      if (indiceDoItemSelecionado >= idsDosItensLevados.length) indiceDoItemSelecionado = 0;
    }
    mostrarItemSelecionado('pular');
  }

  // Buffs ligados: só os ícones (sem números). Piscam quando faltam poucos segundos.
  // Só mexe no HTML quando algo muda.
  function mostrarBuffs() {
    for (const atributo in iconesDosBuffs) {
      const icone = iconesDosBuffs[atributo];
      const buff = combate.buffs[atributo];
      const deveAparecer = Boolean(buff);
      const devePiscar = deveAparecer && buff.segundosRestantes <= SEGUNDOS_PARA_O_BUFF_PISCAR;
      if (deveAparecer !== icone.estaAparecendo) {
        icone.estaAparecendo = deveAparecer;
        icone.elemento.hidden = !deveAparecer;
      }
      if (devePiscar !== icone.estaPiscando) {
        icone.estaPiscando = devePiscar;
        icone.elemento.classList.toggle('acabando', devePiscar);
      }
    }
  }

  // Vida zerada: perde o controle e cai. A coleta será perdida.
  function comecarDesmaio() {
    tempoDesmaiado = 0;
    coleta = {};
    cancelarUsoDeItem(combate);
    combate.golpe = null;
    combate.temToqueGuardado = false;
    combate.empurrao = null;
    combate.alvoTravado = null;
    combate.estaEmModoDeAtaque = false;
    jogador.modelo.visible = true;
  }

  // Tombo de lado (igual à seriema), depois a tela escurece e o jogador vai para o tanque
  function atualizarDesmaio(segundosDoQuadro) {
    const tempoAntes = tempoDesmaiado;
    tempoDesmaiado += segundosDoQuadro;
    const tombo = Math.min(tempoDesmaiado / DURACAO_DO_TOMBO, 1);
    jogador.modelo.rotation.z = tombo * tombo * 1.45;
    jogador.modelo.position.y = 0.12 * tombo;
    if (tempoAntes < MOMENTO_DE_ESCURECER && tempoDesmaiado >= MOMENTO_DE_ESCURECER) escurecerTela('DESMAIOU...');
    if (tempoAntes < MOMENTO_DE_IR_PARA_O_TANQUE && tempoDesmaiado >= MOMENTO_DE_IR_PARA_O_TANQUE) {
      aoDesmaiar();
      return true; // trocou de tela
    }
    return false;
  }

  function atualizarHud() {
    const proporcaoDaVida = combate.vida / VIDA_MAXIMA_DO_JOGADOR;
    preenchimentoDaVida.style.width = proporcaoDaVida * 100 + '%';
    preenchimentoDaVida.classList.toggle('vidaBaixa', proporcaoDaVida <= 0.3);
    textoDaVida.textContent = Math.ceil(combate.vida) + ' / ' + VIDA_MAXIMA_DO_JOGADOR;
    // Com a mira travada os itens não funcionam: o quadradinho fica apagado
    carrosselDeItens.classList.toggle('miraTravada', Boolean(combate.alvoTravado));
    mostrarBuffs();
    // Stamina: fica laranja piscando quando os golpes já podem errar
    preenchimentoDaStamina.style.width = (combate.stamina / STAMINA_MAXIMA) * 100 + '%';
    preenchimentoDaStamina.classList.toggle('staminaBaixa', medirChanceDeAcerto(combate) < 1);
  }

  // Seta em cima do inimigo da mira travada
  function mostrarMarcadorDaMira() {
    const alvo = combate.alvoTravado;
    marcadorDaMira.hidden = !alvo;
    if (!alvo) return;
    pontoNaTela.set(alvo.x, (alvo.alturaDoNumero ?? ALTURA_DO_MARCADOR_EM_MOBS) + 0.4, alvo.z).project(camera);
    marcadorDaMira.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    marcadorDaMira.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
  }

  // Marca de arranhão (3 riscos de garra, estilo quadrinho) no ponto do golpe.
  // A mão direita corta de cima à direita para baixo à esquerda; a esquerda, espelhado.
  function mostrarArranhao(x, z, lado) {
    pontoNaTela.set(x, 1.15, z).project(camera);
    const arranhao = document.createElement('div');
    arranhao.className = 'arranhao' + (lado === 'esquerda' ? ' espelhado' : '');
    arranhao.style.width = TAMANHO_DO_ARRANHAO + 'px';
    arranhao.style.height = TAMANHO_DO_ARRANHAO + 'px';
    arranhao.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    arranhao.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    arranhao.innerHTML = '<div class="risco"></div><div class="risco"></div><div class="risco"></div>';
    camadaDosNumeros.appendChild(arranhao);
    setTimeout(() => arranhao.remove(), DURACAO_DO_ARRANHAO);
  }

  // Número de dano subindo e sumindo em cima do que levou o golpe.
  // estilo: 'leve' (dano normal), 'carne' (item pego) ou 'errou' (golpe que errou)
  function mostrarNumeroDeDano(dano, x, altura, z, estilo = 'leve') {
    pontoNaTela.set(x, altura, z).project(camera);
    const numero = document.createElement('div');
    numero.className = 'numeroDeDano dano-' + estilo;
    numero.textContent = String(dano);
    numero.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    numero.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    camadaDosNumeros.appendChild(numero);
    setTimeout(() => numero.remove(), DURACAO_DO_NUMERO_DE_DANO);
  }

  function prepararEfeitosDeImpacto() {
    combate.aoImpactar = ({ x, z, tremor, lado }) => {
      mostrarArranhao(x, z, lado);
      tremerCamera(tremor);
    };
    // Golpe que errou por falta de stamina: "ERROU!" cinza em cima do alvo
    combate.aoErrar = (alvo) => {
      mostrarNumeroDeDano('ERROU!', alvo.x, alvo.alturaDoNumero ?? 1.6, alvo.z, 'errou');
    };
  }

  return {
    cena: null, // trocada a cada entrada, conforme o mapa
    camera,
    usaJoystick: true,

    // parametros.missao: a missão escolhida (ver missoes.js); sem missão = treino
    entrar(parametros = {}) {
      estaAtiva = true;
      missao = parametros.missao || TREINO;
      progressoDaMissao = 0;
      prepararMapa(missao.idDoMapa);
      this.cena = mapa.cena;
      vestirJogador(jogador, obterSaveAtual().aparencia, obterMaosEquipadas());
      jogador.modelo.position.set(mapa.posicaoInicial.x, 0, mapa.posicaoInicial.z);
      jogador.anguloDoCorpo = mapa.anguloInicial;
      jogador.modelo.rotation.y = jogador.anguloDoCorpo;
      jogador.modelo.rotation.z = 0;
      jogador.modelo.position.y = 0;
      combate = criarEstadoDeCombate();
      // Dano de cada braço vem da mão equipada (GDD 11, etapa 15)
      const maosEquipadas = obterMaosEquipadas();
      combate.maos.direita.danoBase = calcularDanoDaMao(maosEquipadas.direita);
      combate.maos.esquerda.danoBase = calcularDanoDaMao(maosEquipadas.esquerda);
      prepararEfeitosDeImpacto();
      prepararItensLevados();
      coleta = {};
      avisoDeVitoria.hidden = true;
      tempoDoAvisoDeVitoria = 0;
      tempoDaContagemDoFim = 0;
      tempoDesmaiado = -1;
      contagemDoFim.hidden = true;
      mostrarObjetivo();
      pularCameraParaOEnquadramento();
      hud.hidden = false;
      atualizarHud();
    },

    sair() {
      // Fim da missão (provisório: o botão Voltar ao HUB): a coleta vai para o inventário
      estaAtiva = false;
      cancelarUsoDeItem(combate); // tira o item da mão, se estava usando
      if (Object.keys(coleta).length > 0) guardarColetaNoInventario(coleta);
      coleta = {};
      avisoDeVitoria.hidden = true;
      contagemDoFim.hidden = true;
      hud.hidden = true;
      camadaDosNumeros.replaceChildren();
      jogador.modelo.visible = true;
      marcadorDaMira.hidden = true;
    },

    atualizar(segundosDoQuadro) {
      // Pausa de impacto: o jogo congela um instante no acerto (a câmera continua tremendo)
      let segundosDesdeUltimoQuadro = segundosDoQuadro;
      if (combate.pausaDeImpacto > 0) {
        combate.pausaDeImpacto -= segundosDoQuadro;
        segundosDesdeUltimoQuadro = 0;
      }

      if (tempoDesmaiado >= 0) {
        if (atualizarDesmaio(segundosDoQuadro)) return;
      } else {
        // Durante o empurrão, o joystick espera; golpeando, anda mais devagar.
        // Com a mira travada, o corpo fica sempre de frente para o alvo (GDD 9.4).
        moverJogador(
          jogador, combate.empurrao ? JOYSTICK_PARADO : joystick, segundosDesdeUltimoQuadro,
          mapa.limite, mapa.obstaculos, medirMultiplicadorDeVelocidade(combate), combate.alvoTravado
        );
        atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, mapa.limite, mapa.obstaculos);
      }

      for (const boneco of mapa.bonecos) boneco.atualizar(segundosDesdeUltimoQuadro);
      mapa.mobsDoMapa.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);
      mapa.chefe?.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);
      mapa.pontosDeColeta.atualizar(segundosDesdeUltimoQuadro);
      // Desmaiado não pega nada do chão
      if (tempoDesmaiado < 0) itensNoChao.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position, pegarItem);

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

      // Mira travada: a câmera enquadra o jogador e o alvo juntos
      const alvo = combate.alvoTravado;
      if (alvo) enquadrarJogadorEAlvo(camera, jogador.modelo.position, alvo.x, alvo.z, segundosDoQuadro);
      else enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
      ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
      atualizarHud();
      mostrarMarcadorDaMira();
      contarTempoJogado(segundosDoQuadro);
    },

    // Gestos da missão (sempre modo de ataque, GDD 5.2)
    aoTocar() {
      if (tempoDesmaiado >= 0) return;
      tentarAtacar(combate, jogador);
    },
    aoDeslizar(direcaoX, direcaoY, nomeDaDirecao) {
      if (tempoDesmaiado >= 0) return;
      if (nomeDaDirecao === 'cima') {
        if (travarMiraNoMaisPerto(combate, jogador, alvosDaMira)) mostrarAvisoDeGesto('Mira travada');
        else mostrarAvisoDeGesto('Nenhum inimigo perto');
      } else if (nomeDaDirecao === 'baixo') {
        if (destravarMira(combate)) mostrarAvisoDeGesto('Mira solta');
      } else if (!combate.alvoTravado) {
        trocarItem(nomeDaDirecao === 'direita' ? 1 : -1); // mira solta: troca o item
      } else if (!trocarAlvoTravado(combate, jogador, alvosDaMira, nomeDaDirecao === 'direita' ? 1 : -1)) {
        mostrarAvisoDeGesto('Nenhum inimigo para a ' + nomeDaDirecao);
      }
    },
    aoSegurar() {
      if (tempoDesmaiado >= 0) return;
      if (combate.alvoTravado) {
        mostrarAvisoDeGesto('Solte a mira para usar itens');
        return;
      }
      if (estaUsandoItem(combate)) return; // um item de cada vez
      usarItemSelecionado();
    },
    aoFazerPinca: multiplicarZoom,
  };
}
