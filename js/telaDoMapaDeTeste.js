// Tela do mapa de teste (etapa 8): o jogador entra pela opção Missões do Pai e testa o combate.
// Etapa 10: seriemas (mobs pequenos) que deixam carne; a carne pega vai para o inventário ao voltar ao HUB.
// Gestos (GDD 5.1 e 5.2):
// - toque com dois dedos: liga/desliga o modo de ataque;
// - modo de ataque: toque rápido = ataque (mãos se revezando; médias e pesadas carregam
//   com 2 e 3 toques); deslizar = esquiva;
// - arrastar = andar (sempre); pinça = zoom.
import * as THREE from 'three';
import {
  criarMapaDeTeste, LIMITE_DO_MAPA_DE_TESTE, POSICAO_INICIAL_NO_MAPA,
  INICIO_DA_NEBLINA_DO_MAPA, FIM_DA_NEBLINA_DO_MAPA,
} from './mapaDeTeste.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import {
  criarCamera, enquadrarJogador, multiplicarZoom, ajustarNeblinaACamera, pularCameraParaOEnquadramento, tremerCamera,
} from './camera.js';
import { joystick } from './entrada.js';
import { mostrarAvisoDeGesto } from './avisoDeGesto.js';
import { contarTempoJogado, obterSaveAtual, guardarColetaNoInventario } from './save.js';
import { estaAvisando } from './mobs.js';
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

export function criarTelaDoMapaDeTeste({ aoVoltar }) {
  const mapa = criarMapaDeTeste();
  const camera = criarCamera();
  const jogador = criarJogador();
  mapa.cena.add(jogador.modelo);
  let combate = criarEstadoDeCombate();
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
  let carneColetada = 0; // carne pega nesta missão (vai para o inventário ao voltar)

  // Um "!" em cima de cada mob, que aparece quando ele avisa que vai atacar
  const avisosDosMobs = mapa.mobsDoMapa.mobs.map(() => {
    const aviso = document.createElement('div');
    aviso.className = 'avisoDoMob';
    aviso.textContent = '!';
    aviso.hidden = true;
    return aviso;
  });
  const avisos = document.getElementById('avisosDosMobs');
  avisos.replaceChildren(...avisosDosMobs);

  // O que os mobs precisam saber do mundo (um objeto só, reaproveitado a cada quadro)
  const contextoDosMobs = {
    posicaoDoJogador: null,
    limiteDoMapa: LIMITE_DO_MAPA_DE_TESTE,
    obstaculos: mapa.obstaculos,
    ferirJogador(dano, origemX, origemZ) {
      if (causarDanoNoJogador(combate, jogador, dano, origemX, origemZ)) {
        mostrarNumeroDeDano(dano, jogador.modelo.position.x, 1.9, jogador.modelo.position.z);
        tremerCamera(0.08);
      }
    },
    aoPegarCarne(x, z) {
      carneColetada++;
      textoDaCarne.textContent = String(carneColetada);
      contadorDeCarne.classList.remove('pegou');
      void contadorDeCarne.offsetWidth; // reinicia a animação do contador
      contadorDeCarne.classList.add('pegou');
      mostrarNumeroDeDano('+1 carne', x, 1.2, z, 'carne');
    },
  };

  // Só para testes automáticos (index.html?depurar): deixa ler o estado do mapa
  if (new URLSearchParams(window.location.search).has('depurar')) {
    window.depuracaoDoMapa = { mapa, jogador, lerCombate: () => combate };
  }

  // Alvos dos golpes: bonecos e mobs (lista montada uma vez só)
  const alvosDosGolpes = [...mapa.bonecos, ...mapa.mobsDoMapa.mobs];
  const indicadorDaCarga = document.getElementById('indicadorDaCarga');
  const botoesDosPesos = {
    direita: document.getElementById('botaoPesoDaMaoDireita'),
    esquerda: document.getElementById('botaoPesoDaMaoEsquerda'),
  };
  document.getElementById('botaoVoltarAoHub').addEventListener('click', () => aoVoltar());

  // Botões de teste: trocam o peso de cada mão (Leve → Média → Pesada)
  for (const lado of ['direita', 'esquerda']) {
    botoesDosPesos[lado].addEventListener('click', () => {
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

  // O número de dano usa o peso da mão que está golpeando agora
  for (const boneco of mapa.bonecos) {
    boneco.aoLevarGolpe = (dano) => mostrarNumeroDeDano(dano, boneco.x, 1.7, boneco.z, combate.golpe ? combate.golpe.peso : 'leve');
  }
  for (const mob of mapa.mobsDoMapa.mobs) {
    mob.aoLevarGolpe = (dano) => mostrarNumeroDeDano(dano, mob.x, 1.6, mob.z, combate.golpe ? combate.golpe.peso : 'leve');
  }

  // Mostra o "!" em cima dos mobs que estão avisando
  function mostrarAvisosDosMobs() {
    const mobs = mapa.mobsDoMapa.mobs;
    for (let i = 0; i < mobs.length; i++) {
      const estaVisivel = estaAvisando(mobs[i]);
      avisosDosMobs[i].hidden = !estaVisivel;
      if (!estaVisivel) continue;
      pontoNaTela.set(mobs[i].x, 1.7, mobs[i].z).project(camera);
      avisosDosMobs[i].style.left = ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px';
      avisosDosMobs[i].style.top = ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px';
    }
  }

  function prepararEfeitosDeImpacto() {
    combate.aoImpactar = ({ x, z, peso, tremor }) => {
      mostrarEstrelaDeImpacto(x, z, peso);
      tremerCamera(tremor);
    };
  }

  return {
    cena: mapa.cena,
    camera,
    usaJoystick: true,

    entrar() {
      vestirJogador(jogador, obterSaveAtual().aparencia);
      jogador.modelo.position.set(POSICAO_INICIAL_NO_MAPA.x, 0, POSICAO_INICIAL_NO_MAPA.z);
      jogador.anguloDoCorpo = Math.PI; // de costas para a câmera, olhando para os bonecos
      jogador.modelo.rotation.y = jogador.anguloDoCorpo;
      combate = criarEstadoDeCombate();
      prepararEfeitosDeImpacto();
      contextoDosMobs.posicaoDoJogador = jogador.modelo.position;
      carneColetada = 0;
      textoDaCarne.textContent = '0';
      mostrarPesosDasMaos();
      pularCameraParaOEnquadramento();
      hud.hidden = false;
      atualizarHud();
    },

    sair() {
      // Fim da missão (provisório: o botão Voltar ao HUB): a carne vai para o inventário
      if (carneColetada > 0) guardarColetaNoInventario({ carne: carneColetada });
      carneColetada = 0;
      for (const aviso of avisosDosMobs) aviso.hidden = true;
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
        LIMITE_DO_MAPA_DE_TESTE, mapa.obstaculos, medirMultiplicadorDeVelocidade(combate)
      );
      atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, LIMITE_DO_MAPA_DE_TESTE, mapa.obstaculos);

      for (const boneco of mapa.bonecos) boneco.atualizar(segundosDesdeUltimoQuadro);
      mapa.mobsDoMapa.atualizar(segundosDesdeUltimoQuadro, contextoDosMobs);

      // Armadilha: fere quem estiver em cima quando os espinhos sobem (e faz perder a carga)
      const armadilha = mapa.armadilha;
      armadilha.atualizar(segundosDesdeUltimoQuadro);
      const distanciaAteAArmadilha = Math.hypot(jogador.modelo.position.x - armadilha.x, jogador.modelo.position.z - armadilha.z);
      if (armadilha.estaFerindo() && distanciaAteAArmadilha < armadilha.raio) {
        if (causarDanoNoJogador(combate, jogador, armadilha.dano, armadilha.x, armadilha.z)) {
          mostrarNumeroDeDano(armadilha.dano, jogador.modelo.position.x, 1.9, jogador.modelo.position.z);
        }
      }

      // Vida zerada: por enquanto só enche de novo (o desmaio de verdade é a etapa 12)
      if (combate.vida <= 0) {
        combate.vida = VIDA_MAXIMA_DO_JOGADOR;
        mostrarAvisoDeGesto('Desmaiou! (o desmaio chega na etapa 12)');
      }

      // Pisca enquanto está no tempinho sem dano depois de um acerto
      jogador.modelo.visible = combate.tempoSemDano <= 0 || Math.floor(combate.tempoSemDano * 12) % 2 === 0;

      enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
      ajustarNeblinaACamera(mapa.cena.fog, INICIO_DA_NEBLINA_DO_MAPA, FIM_DA_NEBLINA_DO_MAPA);
      atualizarHud();
      mostrarAvisosDosMobs();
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
