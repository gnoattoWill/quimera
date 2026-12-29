// Visualizador de modelos (MODELAGEM.md 9): abre com index.html?visualizar=personagem.
// Mostra o modelo girando devagar, com botões para frente, lado, costas, zoom, animação
// parado/correndo e trocar a expressão (ou a pose dos monstros). O dono avalia os modelos aqui
// antes de entrarem no jogo. Também mostra quantos triângulos o modelo tem (orçamento).
import * as THREE from 'three';
import { montarPersonagem, definirExpressao, EXPRESSOES } from './personagem.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';
import { contarTriangulos } from './geometriaFacetada.js';
import { posarPeixe } from './peixe.js';
import { criarModeloDoPeixeDesenho } from './peixeDesenho.js';
import { criarModeloDoCavaloMarinho, posarCavaloMarinho } from './cavaloMarinho.js';
import { criarModeloDoPolvo, posarPolvo } from './polvo.js';
import { BICHOS_DAS_ILHAS, LISTA_DE_BICHOS } from './bichosDasIlhas.js';
import { TIPOS_DE_MOB } from './mobs.js';
import { criarMoreiaNoVisualizador, posarMoreiaNoVisualizador, POSES_DA_MOREIA_NO_VISUALIZADOR } from './chefesIlustrados/moreiaAbissal.js';
import { criarChaoPartido } from './bichosAbissais/todos.js';
import { BIOMA_TROPICAL, BIOMA_VULCANICO, BIOMA_DE_GELO, BIOMA_DO_ABISMO, BIOMA_DO_CEMITERIO } from './biomas.js';
import { posarFocaNoVisualizador, POSES_DA_FOCA_NO_VISUALIZADOR } from './focaLeopardo.js';
import { criarModeloDoMorador, posarMorador } from './modelosDosMoradores.js';
import { posarKrakenNoVisualizador, POSES_DO_KRAKEN_NO_VISUALIZADOR } from './kraken.js';
import { posarCrocodiloNoVisualizador, POSES_DO_CROCODILO_NO_VISUALIZADOR } from './crocodilo.js';
import { posarTamborilNoVisualizador, POSES_DO_TAMBORIL_NO_VISUALIZADOR } from './tamboril.js';
import { posarTamarutacaNoVisualizador, POSES_DA_TAMARUTACA_NO_VISUALIZADOR } from './tamarutaca.js';
import { FICHAS_DOS_MINICHEFES, criarPosarNoVisualizador, POSES_DOS_MINICHEFES_NO_VISUALIZADOR } from './minichefes.js';
import { criarFocaAbissal } from './chefesIlustrados/focaAbissal.js';
import { criarTamborilAbissal } from './chefesIlustrados/tamborilAbissal.js';
import { criarCrocodiloNoJogo } from './chefesIlustrados/crocodiloNoJogo.js';
import { criarKrakenAbissal } from './chefesIlustrados/krakenAbissal.js';
import { criarTamarutacaAbissal } from './chefesIlustrados/tamarutacaAbissal.js';

const VELOCIDADE_DO_GIRO = 0.5; // radianos por segundo quando está girando sozinho
const SUAVIDADE_DA_CAMERA = 6;
const ZOOM_MINIMO = 0.45;
const ZOOM_MAXIMO = 1.6;
const DISTANCIA_NORMAL = 4.6;
const ALTURA_DO_ALVO = 0.55; // mira abaixo do meio do corpo: o modelo sobe na tela e fica acima dos botões
const ANGULOS_DAS_VISTAS = { frente: 0, lado: Math.PI / 2, costas: Math.PI };

// Monstros (mobs e chefes): como criar, como posar, e as poses que o botão de expressão mostra.
// Cada pose é { nome, valores } com os valores passados para a função de posar.
// Moradores do hub (versão 1.0.41)
const mostrarMorador = (id, nome) => ({
  nome, criar: (opcoes) => criarModeloDoMorador(id, opcoes), velocidadeDoPasso: 1, distancia: 1.1,
  posar: (partes, valores) => posarMorador(partes, { ...valores, tempo: valores.tempoVivo }),
  poses: [{ nome: 'Normal', valores: {} }, { nome: 'Falando', valores: { fala: 1 } }, { nome: 'Comemorando', valores: { alegria: 1 } }],
});
const mostrarBicho = (nome, criar, posar, nomeDoGolpe) => ({
  nome, criar, posar, velocidadeDoPasso: 12, distancia: 1.2,
  poses: [{ nome: 'Normal', valores: {} }, { nome: 'Começo do aviso', valores: { aviso: 0.5 } }, { nome: 'Aviso', valores: { aviso: 1 } },
    { nome: nomeDoGolpe, valores: { soprando: 1, bafo: 0.5, sopro: { feitas: 0.4 } } }, { nome: 'Tonto', valores: { tempoAtordoado: 1 } }, { nome: 'Na mão', valores: { estaPego: true } }],
});
export const MONSTROS = { // o catálogo usa também (retratosDoCatalogo.js)
  peixe: mostrarBicho('Peixe', criarModeloDoPeixeDesenho, posarPeixe, 'Soltando o jato'),
  cavaloMarinho: mostrarBicho('Cavalo-marinho', criarModeloDoCavaloMarinho, posarCavaloMarinho, 'Soprando bolhas'), // versão 1.1.36
  polvo: mostrarBicho('Polvo', criarModeloDoPolvo, posarPolvo, 'Soltando tinta'),
  // Os das ilhas (bichosDasIlhas.js)
  ...Object.fromEntries(LISTA_DE_BICHOS.map(({ id, nome }) => [id, mostrarBicho(nome, TIPOS_DE_MOB[id].criarModelo, TIPOS_DE_MOB[id].posar, 'Atacando')])),
  // Chefe da ilha Tropical (versão 1.0.28, etapa R1): todos os avisos e ataques no botão de pose
  moreia: {
    nome: 'Moreia', criar: criarMoreiaNoVisualizador, posar: posarMoreiaNoVisualizador, velocidadeDoPasso: 9, distancia: 2.4,
    poses: POSES_DA_MOREIA_NO_VISUALIZADOR,
  },
  // Chefe do gelo (versão 1.0.37, etapa R5)
  eremita: mostrarMorador('eremita', 'Caranguejo-eremita'),
  kraken: {
    nome: 'Kraken', criar: criarKrakenAbissal, posar: posarKrakenNoVisualizador, velocidadeDoPasso: 8, distancia: 10,
    poses: POSES_DO_KRAKEN_NO_VISUALIZADOR,
  },
  focaLeopardo: {
    nome: 'Foca-leopardo', criar: criarFocaAbissal, posar: posarFocaNoVisualizador, velocidadeDoPasso: 8, distancia: 2.4,
    poses: POSES_DA_FOCA_NO_VISUALIZADOR,
  },
  // O outro chefe da Tropical (versão 1.0.48)
  crocodilo: {
    nome: 'Crocodilo-marinho', criar: criarCrocodiloNoJogo, posar: posarCrocodiloNoVisualizador, velocidadeDoPasso: 7, distancia: 3.4,
    poses: POSES_DO_CROCODILO_NO_VISUALIZADOR,
  },
  // Chefe do Abismo (versão 1.0.47, etapa R12)
  tamboril: {
    nome: 'Tamboril', criar: criarTamborilAbissal, posar: posarTamborilNoVisualizador, velocidadeDoPasso: 8, distancia: 2.6,
    poses: POSES_DO_TAMBORIL_NO_VISUALIZADOR,
  },
  tamarutaca: {
    nome: 'Tamarutaca', criar: criarTamarutacaAbissal, posar: posarTamarutacaNoVisualizador, velocidadeDoPasso: 9, distancia: 2.4,
    poses: POSES_DA_TAMARUTACA_NO_VISUALIZADOR,
  },
  // Os minichefes (versão 1.2.10)
  ...Object.fromEntries(Object.entries(FICHAS_DOS_MINICHEFES).map(([id, { nome, criarModelo }]) => [id, {
    nome: nome.charAt(0) + nome.slice(1).toLowerCase(), criar: criarModelo, posar: criarPosarNoVisualizador(id), velocidadeDoPasso: 8, distancia: 2.4,
    poses: POSES_DOS_MINICHEFES_NO_VISUALIZADOR,
  }])),
};

// Modelos pintados (os chefes de js/chefesIlustrados e os bichos). luzDaIlha: as cores da ilha dele,
// no botão "Luz"; criarPalco: o que fica no chão
const LUZ_DAS_ILHAS = { tropical: BIOMA_TROPICAL, vulcanica: BIOMA_VULCANICO, gelo: BIOMA_DE_GELO, abismo: BIOMA_DO_ABISMO, navio: BIOMA_DO_CEMITERIO };
const ILUSTRADOS = {
  ...Object.fromEntries(Object.entries(BICHOS_DAS_ILHAS).flatMap(([ilha, bichos]) => bichos.map(({ id, voa }) => [id, { luzDaIlha: LUZ_DAS_ILHAS[ilha], alturaDoRosto: voa ? 1.1 : 0.4 }]))),
  peixe: { luzDaIlha: BIOMA_TROPICAL, alturaDoRosto: 0.35 },
  cavaloMarinho: { luzDaIlha: BIOMA_TROPICAL, alturaDoRosto: 0.5 },
  polvo: { luzDaIlha: BIOMA_VULCANICO, alturaDoRosto: 0.4 },
  moreia: { luzDaIlha: BIOMA_VULCANICO, alturaDoRosto: 1.55, criarPalco: (palco) => palco.add(criarChaoPartido({})) },
  tamarutaca: { luzDaIlha: BIOMA_TROPICAL, alturaDoRosto: 1.9 },
  focaLeopardo: { luzDaIlha: BIOMA_DE_GELO, alturaDoRosto: 1.3 },
  tamboril: { luzDaIlha: BIOMA_DO_ABISMO, alturaDoRosto: 1.4 },
  crocodilo: { luzDaIlha: BIOMA_TROPICAL, alturaDoRosto: 1 },
  kraken: { luzDaIlha: BIOMA_DO_CEMITERIO, alturaDoRosto: 7 },
  baiacu: { luzDaIlha: BIOMA_TROPICAL, alturaDoRosto: 1.2 },
  fornalha: { luzDaIlha: BIOMA_VULCANICO, alturaDoRosto: 1.5 },
  morsa: { luzDaIlha: BIOMA_DE_GELO, alturaDoRosto: 1.4 },
  sombrinha: { luzDaIlha: BIOMA_DO_ABISMO, alturaDoRosto: 1.6 },
  martelo: { luzDaIlha: BIOMA_DO_CEMITERIO, alturaDoRosto: 1.4 },
};
const COR_DO_CHAO = 0x3a2c50;
const RAIO_DO_CHAO_GRANDE = 20; // metros: esconde o corpo que desce pelo buraco
const contarDesenhos = (objeto) => {
  let total = 0;
  objeto.traverseVisible((peca) => { if (peca.isMesh) total += 1; });
  return total;
};

// tipoDoModelo: 'personagem' ou um dos MONSTROS
export function criarTelaDoVisualizador(tipoDoModelo = 'personagem') {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x24183a);
  const luzDoEstudio = new THREE.Group();
  luzDoEstudio.add(new THREE.HemisphereLight(0xc8b8ff, 0x3a2a1a, 1.6));
  const luzPrincipal = new THREE.DirectionalLight(0xfff0dd, 2.2);
  luzPrincipal.position.set(2, 4, 3);
  luzDoEstudio.add(luzPrincipal);
  cena.add(luzDoEstudio);

  // Chão com um círculo, para dar noção de altura
  const chao = new THREE.Mesh(
    new THREE.CircleGeometry(1.2, 24),
    new THREE.MeshLambertMaterial({ color: COR_DO_CHAO })
  );
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  const modelo = new THREE.Group();
  cena.add(modelo);

  const interfaceDoVisualizador = document.getElementById('interfaceDoVisualizador');
  const informacao = document.getElementById('informacaoDoVisualizador');

  let juntas = null;
  const estadoDaAnimacao = criarEstadoDaAnimacao();
  let estaGirando = true;
  let estaCorrendo = false;
  let anguloAtual = 0;
  let anguloDesejado = 0;
  let zoomAtual = 1;
  let zoomDesejado = 1;
  let indiceDaExpressao = 0;
  const NOMES_DAS_EXPRESSOES = {
    normal: 'Normal', bocaAberta: 'Boca aberta', olhosFechados: 'Olhos fechados',
    feliz: 'Feliz', bravo: 'Bravo', dor: 'Dor', tonto: 'Tonto', // versão 1.0.11
  };

  const ilustrado = ILUSTRADOS[tipoDoModelo] || null;
  let monstro = MONSTROS[tipoDoModelo] || null;
  // As mesmas luzes da ilha (cenario.js e biomas.js), para conferir as cores como na luta
  const luzDaIlha = new THREE.Group();
  luzDaIlha.visible = false;
  if (ilustrado) {
    const { corDaLuzAmbiente, corDoSol } = ilustrado.luzDaIlha;
    const sol = new THREE.DirectionalLight(corDoSol, 2.1);
    sol.position.set(4, 8, 3);
    luzDaIlha.add(new THREE.AmbientLight(corDaLuzAmbiente, 1.4), sol);
    cena.add(luzDaIlha);
    const palco = new THREE.Group();
    ilustrado.criarPalco?.(palco);
    chao.scale.setScalar(RAIO_DO_CHAO_GRANDE);
    cena.add(palco);
  }
  let modeloDoMonstro = null;
  let indiceDaPoseDoMonstro = 0;
  let fasePassoDoMonstro = 0;
  const valoresDaPose = {}; // reaproveitado a cada quadro

  function remontar() {
    if (monstro) {
      // Monstro: o botão Correr faz ele andar; o de expressão troca a pose de ataque
      modeloDoMonstro?.tirarDaPlaca?.(); // o visual novo limpa a memória dele
      modelo.clear();
      modeloDoMonstro = monstro.criar({});
      modelo.add(modeloDoMonstro.modelo);
      monstro.posar(modeloDoMonstro.partes, monstro.poses[indiceDaPoseDoMonstro].valores); // esconde o que não é desta pose
      informacao.textContent = contarTriangulos(modelo) + ' triângulos (+' + contarTriangulos(modelo, true) + ' do contorno) · ' + contarDesenhos(modelo) + ' desenhos · ' +
        monstro.nome;
      document.getElementById('botaoExpressao').textContent = monstro.poses[indiceDaPoseDoMonstro].nome;
      return;
    }
    juntas = montarPersonagem(modelo, { expressao: EXPRESSOES[indiceDaExpressao] });
    informacao.textContent = contarTriangulos(modelo) + ' triângulos (+' + contarTriangulos(modelo, true) +
      ' do contorno) · macaquinho';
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
      botao.textContent = estaCorrendo ? 'Parar' : 'Correr';
    },
    botaoExpressao: (botao) => {
      if (monstro) {
        indiceDaPoseDoMonstro = (indiceDaPoseDoMonstro + 1) % monstro.poses.length;
        botao.textContent = monstro.poses[indiceDaPoseDoMonstro].nome;
        return;
      }
      indiceDaExpressao = (indiceDaExpressao + 1) % EXPRESSOES.length;
      definirExpressao(juntas.rosto, EXPRESSOES[indiceDaExpressao]);
      botao.textContent = NOMES_DAS_EXPRESSOES[EXPRESSOES[indiceDaExpressao]];
    },
  };
  const botaoLuzDaIlha = document.getElementById('botaoLuzDaIlha');
  botaoLuzDaIlha.hidden = !ilustrado;
  botaoLuzDaIlha.addEventListener('click', () => {
    luzDaIlha.visible = !luzDaIlha.visible;
    luzDoEstudio.visible = !luzDaIlha.visible;
    chao.material.color.set(luzDaIlha.visible ? ilustrado.luzDaIlha.paleta.grama : COR_DO_CHAO);
    cena.background.set(luzDaIlha.visible ? ilustrado.luzDaIlha.corDaNeblina : 0x24183a);
    botaoLuzDaIlha.textContent = luzDaIlha.visible ? 'Luz: ilha' : 'Luz: estúdio';
  });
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
      remontar();
    },

    sair() {
      interfaceDoVisualizador.hidden = true;
      modeloDoMonstro?.tirarDaPlaca?.();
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
      // Monstros grandes pedem a câmera mais longe e mirando mais alto
      const tamanhoDoModelo = monstro ? monstro.distancia : 1;
      const distancia = DISTANCIA_NORMAL * zoomAtual * tamanhoDoModelo;
      // Quanto mais perto, mais a câmera mira no rosto
      const alturaDoAlvo = ilustrado
        ? THREE.MathUtils.lerp(ilustrado.alturaDoRosto, ALTURA_DO_ALVO * tamanhoDoModelo, THREE.MathUtils.smoothstep(zoomAtual, ZOOM_MINIMO, 1))
        : (ALTURA_DO_ALVO + (1 - Math.min(zoomAtual, 1)) * 1.6) * tamanhoDoModelo;
      camera.position.set(0, alturaDoAlvo + 0.5 * zoomAtual, distancia);
      camera.lookAt(0, alturaDoAlvo, 0);

      if (modeloDoMonstro) {
        if (estaCorrendo) fasePassoDoMonstro += segundosDesdeUltimoQuadro * monstro.velocidadeDoPasso;
        for (const chave of Object.keys(valoresDaPose)) delete valoresDaPose[chave];
        Object.assign(valoresDaPose, monstro.poses[indiceDaPoseDoMonstro].valores);
        valoresDaPose.fasePasso = fasePassoDoMonstro;
        valoresDaPose.corrida = estaCorrendo ? 1 : 0;
        valoresDaPose.faseDasAsas = performance.now() * 0.011; // aves: as asas batem sempre
        valoresDaPose.tempoVivo = performance.now() * 0.001; // água-viva e arraia ondulam sempre
        monstro.posar(modeloDoMonstro.partes, valoresDaPose);
      } else animarPersonagem(juntas, estadoDaAnimacao, segundosDesdeUltimoQuadro, estaCorrendo ? 1 : 0);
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
