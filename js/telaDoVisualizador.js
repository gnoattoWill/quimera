// Visualizador de modelos (MODELAGEM.md 9): abre com index.html?visualizar=personagem.
// Mostra o modelo girando devagar, com botões para frente, lado, costas, zoom, animação
// parado/correndo, trocar o cabelo e sortear uma aparência. O dono avalia os modelos aqui
// antes de entrarem no jogo. Também mostra quantos triângulos o modelo tem (orçamento).
// Personagem: o botão "Detalhe" troca entre os níveis (256, 512, 800 triângulos) e o
// "Lado a lado" mostra os três níveis juntos (abre direto com ?visualizar=comparacao).
import * as THREE from 'three';
import { montarPersonagem, definirExpressao, EXPRESSOES, NIVEIS_DE_DETALHE, NIVEL_DE_DETALHE_PADRAO } from './personagem.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';
import { CATEGORIAS_DE_APARENCIA, APARENCIA_PADRAO, clonarAparencia } from './aparencia.js';
import { obterSaveDoTanque, QUANTIDADE_DE_TANQUES } from './save.js';
import { contarTriangulos } from './geometriaFacetada.js';
import { criarPai } from './pai.js';
import { criarModeloDaSeriema, posarSeriema } from './seriema.js';
import { criarModeloDoCapelobo, posarCapelobo } from './capelobo.js';
import { criarModeloDosMateriaisParaVisualizar } from './materiais.js';

const VELOCIDADE_DO_GIRO = 0.5; // radianos por segundo quando está girando sozinho
const SUAVIDADE_DA_CAMERA = 6;
const ZOOM_MINIMO = 0.45;
const ZOOM_MAXIMO = 1.6;
const DISTANCIA_NORMAL = 4.6;
const ALTURA_DO_ALVO = 0.55; // mira abaixo do meio do corpo: o modelo sobe na tela e fica acima dos botões
const ANGULOS_DAS_VISTAS = { frente: 0, lado: Math.PI / 2, costas: Math.PI };
const ESPACO_ENTRE_OS_MODELOS = 0.75; // no modo lado a lado
const AFASTAMENTO_LADO_A_LADO = 1.35; // a câmera recua para caberem os três

// Monstros (mobs e chefes): como criar, como posar, e as poses que o botão de expressão mostra.
// Cada pose é { nome, valores } com os valores passados para a função de posar.
const MONSTROS = {
  // Não é monstro, mas usa a mesma tela: pontos de coleta atrás e materiais soltos na frente
  materiais: {
    nome: 'Materiais do Cerrado', criar: criarModeloDosMateriaisParaVisualizar, posar: () => {}, velocidadeDoPasso: 0, distancia: 2.2,
    poses: [{ nome: 'Normal', valores: {} }],
  },
  seriema: {
    nome: 'Seriema', criar: criarModeloDaSeriema, posar: posarSeriema, velocidadeDoPasso: 14, distancia: 1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso', valores: { aviso: 1 } }, { nome: 'Bicada', valores: { bicada: 1 } }],
  },
  capelobo: {
    nome: 'Capelobo', criar: criarModeloDoCapelobo, posar: posarCapelobo, velocidadeDoPasso: 6, distancia: 2.1,
    poses: [
      { nome: 'Normal', valores: {} },
      { nome: 'Ergue', valores: { ergue: 1 } },
      { nome: 'Crava', valores: { crava: 1 } },
      { nome: 'Preso', valores: { crava: 1, tremida: 1 } },
      { nome: 'Investida', valores: { investida: 1 } },
      { nome: 'Língua', valores: { mira: 1, lingua: 0.5 } },
      { nome: 'Em pé', valores: { emPe: 1 } },
      { nome: 'Urro', valores: { emPe: 1, urro: 1 } },
    ],
  },
};

// tipoDoModelo: 'personagem', 'comparacao' (personagem lado a lado), 'pai' ou um dos MONSTROS
export function criarTelaDoVisualizador(tipoPedido = 'personagem') {
  const tipoDoModelo = tipoPedido === 'comparacao' ? 'personagem' : tipoPedido;
  let estaComparando = tipoPedido === 'comparacao';
  let nivelDeDetalhe = NIVEL_DE_DETALHE_PADRAO;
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
  // Personagens na tela: 1 (normal) ou 3 (lado a lado). Cada um com suas juntas e animação.
  const personagens = [];
  let estaGirando = true;
  let estaCorrendo = false;
  let anguloAtual = 0;
  let anguloDesejado = 0;
  let zoomAtual = 1;
  let zoomDesejado = 1;
  let indiceDaExpressao = 0;
  const NOMES_DAS_EXPRESSOES = { normal: 'Normal', bocaAberta: 'Boca aberta', olhosFechados: 'Olhos fechados' };

  let pai = null;
  const monstro = MONSTROS[tipoDoModelo] || null;
  let modeloDoMonstro = null;
  let indiceDaPoseDoMonstro = 0;
  let fasePassoDoMonstro = 0;
  const valoresDaPose = {}; // reaproveitado a cada quadro

  function remontar() {
    if (monstro) {
      // Monstro: o botão Correr faz ele andar; o de expressão troca a pose de ataque
      modelo.clear();
      modeloDoMonstro = monstro.criar();
      modelo.add(modeloDoMonstro.modelo);
      informacao.textContent = contarTriangulos(modelo) + ' triângulos (+' + contarTriangulos(modelo, true) + ' do contorno) · ' + monstro.nome;
      document.getElementById('botaoExpressao').textContent = monstro.poses[indiceDaPoseDoMonstro].nome;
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
    modelo.clear();
    personagens.length = 0;
    const niveis = estaComparando ? NIVEIS_DE_DETALHE : [nivelDeDetalhe];
    const contagens = [];
    niveis.forEach((nivel, indice) => {
      const grupo = new THREE.Group();
      grupo.position.x = (indice - (niveis.length - 1) / 2) * ESPACO_ENTRE_OS_MODELOS;
      modelo.add(grupo);
      const juntas = montarPersonagem(grupo, aparencia, { expressao: EXPRESSOES[indiceDaExpressao], detalhe: nivel });
      personagens.push({ grupo, juntas, estadoDaAnimacao: criarEstadoDaAnimacao() });
      contagens.push(estaComparando
        ? nivel + ': ' + contarTriangulos(grupo)
        : contarTriangulos(grupo) + ' triângulos (+' + contarTriangulos(grupo, true) + ' do contorno)');
    });
    const categoriaDoCabelo = CATEGORIAS_DE_APARENCIA.find((categoria) => categoria.id === 'cabelo');
    const nomeDoCabelo = categoriaDoCabelo.opcoes.find((opcao) => opcao.id === aparencia.cabelo).nome;
    informacao.textContent = contagens.join(' · ') + ' · cabelo: ' + nomeDoCabelo;
    document.getElementById('botaoDetalhe').textContent = estaComparando ? 'Detalhe' : 'Detalhe: ' + nivelDeDetalhe;
    document.getElementById('botaoLadoALado').textContent = estaComparando ? 'Um só' : 'Lado a lado';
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
    botaoCabelo: () => trocarCabelo(1),
    botaoDetalhe: () => {
      if (monstro || tipoDoModelo === 'pai') return;
      estaComparando = false;
      const indice = NIVEIS_DE_DETALHE.indexOf(nivelDeDetalhe);
      nivelDeDetalhe = NIVEIS_DE_DETALHE[(indice + 1) % NIVEIS_DE_DETALHE.length];
      remontar();
    },
    botaoLadoALado: () => {
      if (monstro || tipoDoModelo === 'pai') return;
      estaComparando = !estaComparando;
      remontar();
    },
    botaoAleatorio: sortearAparencia,
    botaoExpressao: (botao) => {
      if (monstro) {
        indiceDaPoseDoMonstro = (indiceDaPoseDoMonstro + 1) % monstro.poses.length;
        botao.textContent = monstro.poses[indiceDaPoseDoMonstro].nome;
        return;
      }
      if (tipoDoModelo === 'pai') return; // o Pai troca de expressão sozinho quando fala
      indiceDaExpressao = (indiceDaExpressao + 1) % EXPRESSOES.length;
      for (const personagem of personagens) definirExpressao(personagem.juntas.rosto, EXPRESSOES[indiceDaExpressao]);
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

      // Personagens giram cada um no seu lugar; monstros e o Pai giram o grupo todo
      if (personagens.length > 0) for (const personagem of personagens) personagem.grupo.rotation.y = anguloAtual;
      else modelo.rotation.y = anguloAtual;
      // Monstros grandes pedem a câmera mais longe e mirando mais alto
      const tamanhoDoModelo = monstro ? monstro.distancia : (estaComparando ? AFASTAMENTO_LADO_A_LADO : 1);
      const distancia = DISTANCIA_NORMAL * zoomAtual * tamanhoDoModelo;
      // Quanto mais perto, mais a câmera mira no rosto
      const alturaDoAlvo = (ALTURA_DO_ALVO + (1 - Math.min(zoomAtual, 1)) * 1.6) * (monstro ? tamanhoDoModelo : 1);
      camera.position.set(0, alturaDoAlvo + 0.5 * zoomAtual, distancia);
      camera.lookAt(0, alturaDoAlvo, 0);

      if (modeloDoMonstro) {
        if (estaCorrendo) fasePassoDoMonstro += segundosDesdeUltimoQuadro * monstro.velocidadeDoPasso;
        for (const chave of Object.keys(valoresDaPose)) delete valoresDaPose[chave];
        Object.assign(valoresDaPose, monstro.poses[indiceDaPoseDoMonstro].valores);
        valoresDaPose.fasePasso = fasePassoDoMonstro;
        valoresDaPose.corrida = estaCorrendo ? 1 : 0;
        monstro.posar(modeloDoMonstro.partes, valoresDaPose);
      } else if (pai) pai.atualizar(segundosDesdeUltimoQuadro, estaCorrendo);
      else {
        for (const personagem of personagens) {
          animarPersonagem(personagem.juntas, personagem.estadoDaAnimacao, segundosDesdeUltimoQuadro, estaCorrendo ? 1 : 0);
        }
      }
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
