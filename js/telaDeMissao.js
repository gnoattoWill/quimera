// Tela de missão: o jogador entra pela opção Missões do Pai e luta num mapa.
// Por enquanto há dois mapas (provisórios até os mapas de verdade, etapa 18):
// - 'mapaDeTeste' (etapa 8): bonecos, armadilha e seriemas;
// - 'arenaDoCapelobo' (etapa 11): o primeiro chefe.
// O que é coletado (carne, partes de chefe) vai para o inventário ao voltar ao HUB.
//
// Cada mapa é um objeto com: cena, obstaculos, limite, posicaoInicial, anguloInicial,
// inicioDaNeblina, fimDaNeblina, bonecos, armadilhas, mobsDoMapa, chefe (ou null) e,
// se quiser, reiniciar() (chamado toda vez que o jogador entra).
// Gestos (GDD 5.1 e 5.2):
// - toque com dois dedos: liga/desliga o modo de ataque;
// - modo de ataque: toque rápido = ataque (mãos se revezando; médias e pesadas carregam
//   com 2 e 3 toques); deslizar = esquiva;
// - arrastar = andar (sempre); pinça = zoom.
import * as THREE from 'three';
import { criarMapaDeTeste } from './mapaDeTeste.js';
import { criarArenaDoCapelobo } from './arenaDoCapelobo.js';
import { OPCOES_DOS_MAPAS } from './cenario.js';
import { criarItensNoChao, NOMES_DOS_ITENS } from './coleta.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import {
  criarCamera, enquadrarJogador, multiplicarZoom, ajustarNeblinaACamera, pularCameraParaOEnquadramento, tremerCamera,
} from './camera.js';
import { joystick } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual, guardarColetaNoInventario } from './save.js';
import { estaAvisando } from './mobs.js';
import { estaTelegrafando } from './chefes.js';
import {
  criarEstadoDeCombate, alternarModoDeAtaque, tentarAtacar, tentarEsquivar, causarDanoNoJogador,
  atualizarCombate, lerCarga, medirMultiplicadorDeVelocidade,
  VIDA_MAXIMA_DO_JOGADOR, COOLDOWN_DA_ESQUIVA, PESOS_DAS_MAOS, NOMES_DOS_PESOS,
} from './combate.js';

const JOYSTICK_PARADO = { estaAtivo: false, direcaoX: 0, direcaoY: 0 };
const DURACAO_DO_NUMERO_DE_DANO = 800; // milissegundos
const DURACAO_DA_ESTRELA_DE_IMPACTO = 260; // milissegundos
// Tamanho provisório da mão de cada peso (GDD 9.1: leve pequena, média maior, pesada maior ainda).
// Na etapa 15, cada mão vira a arma feita com partes do chefe.
const ESCALA_DA_MAO_POR_PESO = { leve: 1, media: 1.35, pesada: 1.75 };
const TAMANHO_DA_ESTRELA_POR_PESO = { leve: 70, media: 105, pesada: 145 }; // pixels

// Como criar cada mapa (cada um é criado só na primeira vez que o jogador entra nele)
const CRIADORES_DOS_MAPAS = {
  mapaDeTeste: criarMapaDeTeste,
  arenaDoCapelobo: criarArenaDoCapelobo,
};
const TEMPO_DO_AVISO_DE_VITORIA = 3.5; // segundos

export function criarTelaDeMissao({ aoVoltar }) {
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
  const indicadorDoModo = document.getElementById('indicadorDoModoDeAtaque');
  const indicadorDaEsquiva = document.getElementById('indicadorDaEsquiva');
  const camadaDosNumeros = document.getElementById('numerosDeDano');
  const contadorDeCarne = document.getElementById('contadorDeCarne');
  const textoDaCarne = document.getElementById('textoDaCarne');
  const camadaDosAvisos = document.getElementById('avisosDosMobs');
  const barraDoChefe = document.getElementById('barraDoChefe');
  const nomeDoChefe = document.getElementById('nomeDoChefe');
  const preenchimentoDaVidaDoChefe = document.getElementById('preenchimentoDaVidaDoChefe');
  const avisoDeVitoria = document.getElementById('avisoDeVitoria');
  let coleta = {}; // o que foi pego nesta missão (vai para o inventário ao voltar)
  let avisosDosMobs = [];
  let alvosDosGolpes = [];
  let tempoDoAvisoDeVitoria = 0;

  // Um "!" de quadrinho (para os avisos dos mobs e do chefe)
  function criarAvisoDeAtaque() {
    const aviso = document.createElement('div');
    aviso.className = 'avisoDoMob';
    aviso.textContent = '!';
    aviso.hidden = true;
    return aviso;
  }
  const avisoDoChefe = criarAvisoDeAtaque();
  avisoDoChefe.classList.add('avisoDoChefe');

  // O que mobs e chefes precisam saber do mundo (um objeto só, reaproveitado a cada quadro)
  const contextoDosInimigos = {
    posicaoDoJogador: jogador.modelo.position,
    limiteDoMapa: 0,
    obstaculos: [],
    mobsDoMapa: null,
    ferirJogador(dano, origemX, origemZ, tremor = 0.08) {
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
    if (tipo === 'carne') {
      textoDaCarne.textContent = String(coleta.carne);
      contadorDeCarne.classList.remove('pegou');
      void contadorDeCarne.offsetWidth; // reinicia a animação do contador
      contadorDeCarne.classList.add('pegou');
    }
    mostrarNumeroDeDano('+1 ' + NOMES_DOS_ITENS[tipo], x, 1.2, z, 'carne');
  }

  // Monta (ou reaproveita) o mapa pedido e liga tudo nele
  function prepararMapa(idDoMapa) {
    if (!mapasCriados[idDoMapa]) {
      const novoMapa = CRIADORES_DOS_MAPAS[idDoMapa]();
      novoMapa.itensNoChao = criarItensNoChao(novoMapa.cena, OPCOES_DOS_MAPAS);
      for (const boneco of novoMapa.bonecos) {
        boneco.aoLevarGolpe = (dano) => mostrarNumeroDeDano(dano, boneco.x, 1.7, boneco.z, combate.golpe ? combate.golpe.peso : 'leve');
      }
      for (const mob of novoMapa.mobsDoMapa.mobs) {
        mob.aoLevarGolpe = (dano) => mostrarNumeroDeDano(dano, mob.x, 1.6, mob.z, combate.golpe ? combate.golpe.peso : 'leve');
      }
      if (novoMapa.chefe) {
        const chefe = novoMapa.chefe;
        chefe.aoLevarGolpe = (dano) => mostrarNumeroDeDano(dano, chefe.x, chefe.alturaDoNumero, chefe.z, combate.golpe ? combate.golpe.peso : 'leve');
        chefe.aoSerDerrotado = () => {
          avisoDeVitoria.textContent = chefe.nome.toUpperCase() + ' DERROTADO!';
          avisoDeVitoria.hidden = false;
          tempoDoAvisoDeVitoria = TEMPO_DO_AVISO_DE_VITORIA;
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

    contextoDosInimigos.limiteDoMapa = mapa.limite;
    contextoDosInimigos.obstaculos = mapa.obstaculos;
    contextoDosInimigos.mobsDoMapa = mapa.mobsDoMapa;
    alvosDosGolpes = [...mapa.bonecos, ...mapa.mobsDoMapa.mobs];
    if (mapa.chefe) alvosDosGolpes.push(mapa.chefe);
    avisosDosMobs = mapa.mobsDoMapa.mobs.map(criarAvisoDeAtaque);
    camadaDosAvisos.replaceChildren(...avisosDosMobs, avisoDoChefe);
    nomeDoChefe.textContent = mapa.chefe ? mapa.chefe.nome : '';

    // Só para testes automáticos (index.html?depurar): deixa ler o estado do mapa
    if (new URLSearchParams(window.location.search).has('depurar')) {
      window.depuracaoDoMapa = { mapa, jogador, lerCombate: () => combate, lerColeta: () => coleta };
    }
  }
  const indicadorDaCarga = document.getElementById('indicadorDaCarga');
  const botoesDosPesos = {
    direita: document.getElementById('botaoPesoDaMaoDireita'),
    esquerda: document.getElementById('botaoPesoDaMaoEsquerda'),
  };
  document.getElementById('botaoVoltarAoHub').addEventListener('click', () => {
    if (estaAtiva) aoVoltar();
  });

  // Botões de teste: trocam o peso de cada mão (Leve → Média → Pesada)
  for (const lado of ['direita', 'esquerda']) {
    botoesDosPesos[lado].addEventListener('click', () => {
      if (!estaAtiva) return;
      const pesoAtual = combate.pesosDasMaos[lado];
      combate.pesosDasMaos[lado] = PESOS_DAS_MAOS[(PESOS_DAS_MAOS.indexOf(pesoAtual) + 1) % PESOS_DAS_MAOS.length];
      combate.carga = null;
      mostrarPesosDasMaos();
    });
  }

  function mostrarPesosDasMaos() {
    for (const lado of ['direita', 'esquerda']) {
      const peso = combate.pesosDasMaos[lado];
      botoesDosPesos[lado].textContent = (lado === 'direita' ? 'Mão dir.: ' : 'Mão esq.: ') + NOMES_DOS_PESOS[peso];
      const encaixe = lado === 'direita' ? jogador.juntas.encaixeDaMaoDireita : jogador.juntas.encaixeDaMaoEsquerda;
      encaixe.scale.setScalar(ESCALA_DA_MAO_POR_PESO[peso]);
    }
  }

  function atualizarHud() {
    const proporcaoDaVida = combate.vida / VIDA_MAXIMA_DO_JOGADOR;
    preenchimentoDaVida.style.width = proporcaoDaVida * 100 + '%';
    preenchimentoDaVida.classList.toggle('vidaBaixa', proporcaoDaVida <= 0.3);
    textoDaVida.textContent = Math.ceil(combate.vida) + ' / ' + VIDA_MAXIMA_DO_JOGADOR;
    indicadorDoModo.classList.toggle('ligado', combate.estaEmModoDeAtaque);
    indicadorDoModo.textContent = combate.estaEmModoDeAtaque ? 'MODO DE ATAQUE' : 'Modo normal';
    // Cooldown da esquiva: o círculo enche conforme a esquiva volta a ficar pronta
    const prontidao = 1 - combate.cooldownDaEsquiva / COOLDOWN_DA_ESQUIVA;
    indicadorDaEsquiva.style.setProperty('--prontidao', String(prontidao));
    indicadorDaEsquiva.classList.toggle('pronta', prontidao >= 1);
    indicadorDaEsquiva.hidden = !combate.estaEmModoDeAtaque;
    // Carga: uma bolinha por toque (só para mãos média e pesada)
    const carga = lerCarga(combate);
    indicadorDaCarga.hidden = !combate.estaEmModoDeAtaque || carga.toquesNecessarios <= 1;
    let bolinhas = '';
    for (let i = 0; i < carga.toquesNecessarios; i++) bolinhas += i < carga.toquesDados ? '●' : '○';
    indicadorDaCarga.textContent = 'Carga ' + bolinhas;
    indicadorDaCarga.classList.toggle('perdendoCarga', carga.estaPerdendoCarga);
  }

  // Estrela de impacto desenhada (estilo quadrinho) no ponto do golpe
  function mostrarEstrelaDeImpacto(x, z, peso) {
    pontoNaTela.set(x, 1.15, z).project(camera);
    const estrela = document.createElement('div');
    estrela.className = 'estrelaDeImpacto';
    const tamanho = TAMANHO_DA_ESTRELA_POR_PESO[peso];
    estrela.style.width = tamanho + 'px';
    estrela.style.height = tamanho + 'px';
    estrela.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    estrela.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    estrela.innerHTML = '<div class="estrelaPreta"></div><div class="estrelaAmarela"></div>';
    camadaDosNumeros.appendChild(estrela);
    setTimeout(() => estrela.remove(), DURACAO_DA_ESTRELA_DE_IMPACTO);
  }

  // Número de dano subindo e sumindo em cima do que levou o golpe
  function mostrarNumeroDeDano(dano, x, altura, z, peso = 'leve') {
    pontoNaTela.set(x, altura, z).project(camera);
    const numero = document.createElement('div');
    numero.className = 'numeroDeDano dano-' + peso;
    numero.textContent = String(dano);
    numero.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    numero.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    camadaDosNumeros.appendChild(numero);
    setTimeout(() => numero.remove(), DURACAO_DO_NUMERO_DE_DANO);
  }

  // Mostra o "!" em cima dos mobs e do chefe quando avisam que vão atacar
  function mostrarAvisosDeAtaque() {
    const mobs = mapa.mobsDoMapa.mobs;
    for (let i = 0; i < mobs.length; i++) {
      posicionarAviso(avisosDosMobs[i], estaAvisando(mobs[i]), mobs[i].x, 1.7, mobs[i].z);
    }
    const chefe = mapa.chefe;
    posicionarAviso(avisoDoChefe, Boolean(chefe) && estaTelegrafando(chefe), chefe?.x, chefe?.alturaDoNumero + 0.3, chefe?.z);
  }

  function posicionarAviso(aviso, estaVisivel, x, altura, z) {
    aviso.hidden = !estaVisivel;
    if (!estaVisivel) return;
    pontoNaTela.set(x, altura, z).project(camera);
    aviso.style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
    aviso.style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
  }

  // Barra de vida do chefe: aparece quando ele vê o jogador e some depois da derrota
  function mostrarBarraDoChefe() {
    const chefe = mapa.chefe;
    barraDoChefe.hidden = !chefe || !chefe.viuOJogador || chefe.foiDerrotado;
    if (barraDoChefe.hidden) return;
    preenchimentoDaVidaDoChefe.style.width = Math.max(0, chefe.vida / chefe.vidaMaxima) * 100 + '%';
  }

  function prepararEfeitosDeImpacto() {
    combate.aoImpactar = ({ x, z, peso, tremor }) => {
      mostrarEstrelaDeImpacto(x, z, peso);
      tremerCamera(tremor);
    };
  }

  return {
    cena: null, // trocada a cada entrada, conforme o mapa
    camera,
    usaJoystick: true,

    // parametros.idDoMapa: 'mapaDeTeste' ou 'arenaDoCapelobo'
    entrar(parametros = {}) {
      estaAtiva = true;
      prepararMapa(parametros.idDoMapa || 'mapaDeTeste');
      this.cena = mapa.cena;
      vestirJogador(jogador, obterSaveAtual().aparencia);
      jogador.modelo.position.set(mapa.posicaoInicial.x, 0, mapa.posicaoInicial.z);
      jogador.anguloDoCorpo = mapa.anguloInicial;
      jogador.modelo.rotation.y = jogador.anguloDoCorpo;
      combate = criarEstadoDeCombate();
      prepararEfeitosDeImpacto();
      coleta = {};
      textoDaCarne.textContent = '0';
      avisoDeVitoria.hidden = true;
      tempoDoAvisoDeVitoria = 0;
      mostrarPesosDasMaos();
      pularCameraParaOEnquadramento();
      hud.hidden = false;
      atualizarHud();
    },

    sair() {
      // Fim da missão (provisório: o botão Voltar ao HUB): a coleta vai para o inventário
      estaAtiva = false;
      if (Object.keys(coleta).length > 0) guardarColetaNoInventario(coleta);
      coleta = {};
      camadaDosAvisos.replaceChildren();
      barraDoChefe.hidden = true;
      avisoDeVitoria.hidden = true;
      hud.hidden = true;
      camadaDosNumeros.replaceChildren();
      jogador.modelo.visible = true;
    },

    atualizar(segundosDoQuadro) {
      // Pausa de impacto: o jogo congela um instante no acerto (a câmera continua tremendo)
      let segundosDesdeUltimoQuadro = segundosDoQuadro;
      if (combate.pausaDeImpacto > 0) {
        combate.pausaDeImpacto -= segundosDoQuadro;
        segundosDesdeUltimoQuadro = 0;
      }

      // Durante a esquiva ou o empurrão, o joystick espera; carregando, anda mais devagar
      const estaSendoMovido = Boolean(combate.esquiva || combate.empurrao);
      moverJogador(
        jogador, estaSendoMovido ? JOYSTICK_PARADO : joystick, segundosDesdeUltimoQuadro,
        mapa.limite, mapa.obstaculos, medirMultiplicadorDeVelocidade(combate)
      );
      atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, mapa.limite, mapa.obstaculos);

      for (const boneco of mapa.bonecos) boneco.atualizar(segundosDesdeUltimoQuadro);
      mapa.mobsDoMapa.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);
      mapa.chefe?.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);
      itensNoChao.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position, pegarItem);

      // Armadilhas: ferem quem estiver em cima quando os espinhos sobem (e fazem perder a carga)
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

      // Vida zerada: por enquanto só enche de novo (o desmaio de verdade é a etapa 12)
      if (combate.vida <= 0) {
        combate.vida = VIDA_MAXIMA_DO_JOGADOR;
        mostrarAvisoDeGesto('Desmaiou! (o desmaio chega na etapa 12)');
      }

      // Pisca enquanto está no tempinho sem dano depois de um acerto
      jogador.modelo.visible = combate.tempoSemDano <= 0 || Math.floor(combate.tempoSemDano * 12) % 2 === 0;

      enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
      ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
      atualizarHud();
      mostrarAvisosDeAtaque();
      mostrarBarraDoChefe();
      contarTempoJogado(segundosDoQuadro);
    },

    aoTocarComDoisDedos() {
      alternarModoDeAtaque(combate);
    },
    aoTocar() {
      if (combate.estaEmModoDeAtaque) tentarAtacar(combate);
      else mostrarAvisoDeGesto('Toque rápido');
    },
    aoDeslizar(direcaoX, direcaoY, nomeDaDirecao) {
      // A direção do deslize na tela vira direção no chão (igual ao joystick)
      if (combate.estaEmModoDeAtaque) tentarEsquivar(combate, jogador, direcaoX, direcaoY);
      else if (nomeDaDirecao === 'esquerda' || nomeDaDirecao === 'direita') mostrarAvisoDeGesto('Trocar item (etapa 16)');
    },
    aoSegurar() {
      if (!combate.estaEmModoDeAtaque) mostrarAvisoDeGesto('Usar item (etapa 16)');
    },
    aoFazerPinca: multiplicarZoom,
  };
}
