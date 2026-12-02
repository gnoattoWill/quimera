// Visualizador de modelos (MODELAGEM.md 9): abre com index.html?visualizar=personagem.
// Mostra o modelo girando devagar, com botões para frente, lado, costas, zoom, animação
// parado/correndo, trocar o cabelo e sortear uma aparência. O dono avalia os modelos aqui
// antes de entrarem no jogo. Também mostra quantos triângulos o modelo tem (orçamento).
import * as THREE from 'three';
import { montarPersonagem, definirExpressao, EXPRESSOES } from './personagem.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';
import { CATEGORIAS_DE_APARENCIA, APARENCIA_PADRAO, clonarAparencia } from './aparencia.js';
import { obterSaveDoTanque, QUANTIDADE_DE_TANQUES } from './save.js';
import { contarTriangulos } from './geometriaFacetada.js';
import { criarPai } from './pai.js';
import { criarModeloDaSeriema, posarSeriema } from './seriema.js';

const VELOCIDADE_DO_GIRO = 0.5; // radianos por segundo quando está girando sozinho
const SUAVIDADE_DA_CAMERA = 6;
const ZOOM_MINIMO = 0.45;
const ZOOM_MAXIMO = 1.6;
const DISTANCIA_NORMAL = 4.6;
const ALTURA_DO_ALVO = 0.55; // mira abaixo do meio do corpo: o modelo sobe na tela e fica acima dos botões
const ANGULOS_DAS_VISTAS = { frente: 0, lado: Math.PI / 2, costas: Math.PI };

// tipoDoModelo: 'personagem', 'pai' ou 'seriema'
export function criarTelaDoVisualizador(tipoDoModelo = 'personagem') {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x24183a);
  cena.add(new THREE.HemisphereLight(0xc8b8ff, 0x3a2a1a, 1.6));
  const luzPrincipal = new THREE.DirectionalLight(0xfff0dd, 2.2);
  luzPrincipal.position.set(2, 4, 3);
  cena.add(luzPrincipal);

  // Chão com um círculo, para dar noção de altura
  const chao = new THREE.Mesh(
    new THREE.CircleGeometry(1.2, 24),
    new THREE.MeshLambertMaterial({ color: 0x3a2c50 })
  );
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 30);
  const modelo = new THREE.Group();
  cena.add(modelo);

  const interfaceDoVisualizador = document.getElementById('interfaceDoVisualizador');
  const informacao = document.getElementById('informacaoDoVisualizador');

  let aparencia = clonarAparencia(APARENCIA_PADRAO);
  let juntas = null;
  const estadoDaAnimacao = criarEstadoDaAnimacao();
  let estaGirando = true;
  let estaCorrendo = false;
  let anguloAtual = 0;
  let anguloDesejado = 0;
  let zoomAtual = 1;
  let zoomDesejado = 1;
  let indiceDaExpressao = 0;
  const NOMES_DAS_EXPRESSOES = { normal: 'Normal', bocaAberta: 'Boca aberta', olhosFechados: 'Olhos fechados' };

  let pai = null;
  let estaAvisando = false;
  let seriema = null;
  let fasePassoDaSeriema = 0;

  function remontar() {
    if (tipoDoModelo === 'seriema') {
      // Mob: o botão Correr faz ela correr; Expressão mostra o aviso do ataque
      modelo.clear();
      seriema = criarModeloDaSeriema();
      modelo.add(seriema.modelo);
      informacao.textContent = contarTriangulos(modelo) + ' triângulos (+' + contarTriangulos(modelo, true) + ' do contorno) · Seriema';
      document.getElementById('botaoExpressao').textContent = 'Aviso';
      return;
    }
    if (tipoDoModelo === 'pai') {
      // O Pai: o botão Correr vira "Falar" (boca e gestos)
      modelo.clear();
      pai = criarPai();
      modelo.add(pai.modelo);
      informacao.textContent = contarTriangulos(modelo) + ' triângulos (+' + contarTriangulos(modelo, true) + ' do contorno) · Pai';
      document.getElementById('botaoAnimacao').textContent = 'Falar';
      return;
    }
    juntas = montarPersonagem(modelo, aparencia, { expressao: EXPRESSOES[indiceDaExpressao] });
    const categoriaDoCabelo = CATEGORIAS_DE_APARENCIA.find((categoria) => categoria.id === 'cabelo');
    const nomeDoCabelo = categoriaDoCabelo.opcoes.find((opcao) => opcao.id === aparencia.cabelo).nome;
    informacao.textContent = contarTriangulos(modelo) + ' triângulos (+' + contarTriangulos(modelo, true) +
      ' do contorno) · cabelo: ' + nomeDoCabelo;
  }

  function trocarCabelo(passo) {
    const opcoes = CATEGORIAS_DE_APARENCIA.find((categoria) => categoria.id === 'cabelo').opcoes;
    const indiceAtual = opcoes.findIndex((opcao) => opcao.id === aparencia.cabelo);
    aparencia.cabelo = opcoes[(indiceAtual + passo + opcoes.length) % opcoes.length].id;
    remontar();
  }

  function sortearAparencia() {
    for (const categoria of CATEGORIAS_DE_APARENCIA) {
      aparencia[categoria.id] = categoria.opcoes[Math.floor(Math.random() * categoria.opcoes.length)].id;
    }
    remontar();
  }

  function mostrarVista(nomeDaVista) {
    estaGirando = false;
    // Vai pelo caminho mais curto até a vista pedida
    const alvo = ANGULOS_DAS_VISTAS[nomeDaVista];
    const diferenca = Math.atan2(Math.sin(alvo - anguloAtual), Math.cos(alvo - anguloAtual));
    anguloDesejado = anguloAtual + diferenca;
  }

  function mudarZoom(fator) {
    zoomDesejado = THREE.MathUtils.clamp(zoomDesejado * fator, ZOOM_MINIMO, ZOOM_MAXIMO);
  }

  const acoesDosBotoes = {
    botaoVistaFrente: () => mostrarVista('frente'),
    botaoVistaLado: () => mostrarVista('lado'),
    botaoVistaCostas: () => mostrarVista('costas'),
    botaoGirar: () => { estaGirando = !estaGirando; anguloDesejado = anguloAtual; },
    botaoAproximar: () => mudarZoom(0.8),
    botaoAfastar: () => mudarZoom(1.25),
    botaoAnimacao: (botao) => {
      estaCorrendo = !estaCorrendo;
      if (tipoDoModelo === 'pai') botao.textContent = estaCorrendo ? 'Calar' : 'Falar';
      else botao.textContent = estaCorrendo ? 'Parar' : 'Correr';
    },
    botaoCabeloAnterior: () => trocarCabelo(-1),
    botaoCabeloSeguinte: () => trocarCabelo(1),
    botaoAleatorio: sortearAparencia,
    botaoExpressao: (botao) => {
      if (tipoDoModelo === 'seriema') {
        estaAvisando = !estaAvisando;
        return;
      }
      if (tipoDoModelo === 'pai') return; // o Pai troca de expressão sozinho quando fala
      indiceDaExpressao = (indiceDaExpressao + 1) % EXPRESSOES.length;
      definirExpressao(juntas.rosto, EXPRESSOES[indiceDaExpressao]);
      botao.textContent = NOMES_DAS_EXPRESSOES[EXPRESSOES[indiceDaExpressao]];
    },
  };
  for (const [id, acao] of Object.entries(acoesDosBotoes)) {
    const botao = document.getElementById(id);
    botao.addEventListener('click', () => acao(botao));
  }

  return {
    cena,
    camera,
    usaJoystick: false,

    entrar() {
      interfaceDoVisualizador.hidden = false;
      // Começa com o personagem do primeiro save, se houver
      for (let i = 0; i < QUANTIDADE_DE_TANQUES; i++) {
        const save = obterSaveDoTanque(i);
        if (save) { aparencia = clonarAparencia(save.aparencia); break; }
      }
      remontar();
    },

    sair() {
      interfaceDoVisualizador.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      const fracao = 1 - Math.exp(-SUAVIDADE_DA_CAMERA * segundosDesdeUltimoQuadro);
      if (estaGirando) {
        anguloDesejado += VELOCIDADE_DO_GIRO * segundosDesdeUltimoQuadro;
        anguloAtual = anguloDesejado;
      } else {
        anguloAtual += (anguloDesejado - anguloAtual) * fracao;
      }
      zoomAtual += (zoomDesejado - zoomAtual) * fracao;

      modelo.rotation.y = anguloAtual;
      const distancia = DISTANCIA_NORMAL * zoomAtual;
      // Quanto mais perto, mais a câmera mira no rosto
      const alturaDoAlvo = ALTURA_DO_ALVO + (1 - Math.min(zoomAtual, 1)) * 1.6;
      camera.position.set(0, alturaDoAlvo + 0.5 * zoomAtual, distancia);
      camera.lookAt(0, alturaDoAlvo, 0);

      if (seriema) {
        if (estaCorrendo) fasePassoDaSeriema += segundosDesdeUltimoQuadro * 14;
        posarSeriema(seriema.partes, { fasePasso: fasePassoDaSeriema, corrida: estaCorrendo ? 1 : 0, aviso: estaAvisando ? 1 : 0 });
      } else if (pai) pai.atualizar(segundosDesdeUltimoQuadro, estaCorrendo);
      else animarPersonagem(juntas, estadoDaAnimacao, segundosDesdeUltimoQuadro, estaCorrendo ? 1 : 0);
    },

    // Gestos: deslizar gira 45 graus, pinça dá zoom
    aoDeslizar(direcaoX, direcaoY, nomeDaDirecao) {
      if (nomeDaDirecao !== 'esquerda' && nomeDaDirecao !== 'direita') return;
      estaGirando = false;
      anguloDesejado += (nomeDaDirecao === 'direita' ? 1 : -1) * Math.PI / 4;
    },
    aoFazerPinca: mudarZoom,
  };
}
