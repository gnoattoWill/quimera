// Visualizador de modelos (MODELAGEM.md 9): abre com index.html?visualizar=personagem.
// Mostra o modelo girando devagar, com botões para frente, lado, costas, zoom, animação
// parado/correndo e trocar a expressão (ou a pose dos monstros). O dono avalia os modelos aqui
// antes de entrarem no jogo. Também mostra quantos triângulos o modelo tem (orçamento).
import * as THREE from 'three';
import { montarPersonagem, definirExpressao, EXPRESSOES } from './personagem.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';
import { contarTriangulos, montarComMaisLados } from './geometriaFacetada.js';
import { criarModeloDoPeixe, posarPeixe } from './peixe.js';
import { criarModeloDoSapo, posarSapo } from './sapo.js';
import { criarModeloDoCaranguejo, posarCaranguejo } from './caranguejo.js';
import { criarModeloDoPolvo, posarPolvo } from './polvo.js';
import { criarModeloDaEstrelaDoMar, posarEstrelaDoMar } from './estrelaDoMar.js';
import { criarModeloDaAguaViva, posarAguaViva } from './aguaViva.js';
import { criarModeloDaArraia, posarArraia } from './arraia.js';
import { criarModeloDoCavaloMarinho, posarCavaloMarinho } from './cavaloMarinho.js';
import { criarMoreiaNoVisualizador, posarMoreiaIlustradaNoVisualizador, POSES_DA_MOREIA_ILUSTRADA } from './chefesIlustrados/moreiaNoJogo.js';
import { adicionarBuraco } from './ilhas.js';
import { BIOMA_TROPICAL, BIOMA_VULCANICO, BIOMA_RECIFE, BIOMA_DE_GELO, BIOMA_DO_ABISMO, BIOMA_DO_MANGUE, BIOMA_DO_CEMITERIO } from './biomas.js';
import { criarModeloDaFocaLeopardo, posarFocaNoVisualizador, POSES_DA_FOCA_NO_VISUALIZADOR } from './focaLeopardo.js';
import { criarModeloDoMorador, posarMorador } from './modelosDosMoradores.js';
import { criarModeloDoKraken, posarKrakenNoVisualizador, POSES_DO_KRAKEN_NO_VISUALIZADOR } from './kraken.js';
import { criarModeloDoCrocodilo, posarCrocodiloNoVisualizador, POSES_DO_CROCODILO_NO_VISUALIZADOR } from './crocodilo.js';
import { criarModeloDoTamboril, posarTamborilNoVisualizador, POSES_DO_TAMBORIL_NO_VISUALIZADOR } from './tamboril.js';
import { criarModeloDoPeixeLeao, posarPeixeLeaoNoVisualizador, POSES_DO_PEIXE_LEAO_NO_VISUALIZADOR } from './peixeLeao.js';
import { criarModeloDaTamarutaca, posarTamarutacaNoVisualizador, POSES_DA_TAMARUTACA_NO_VISUALIZADOR } from './tamarutaca.js';
import { lerArquivoGlb, obterEnderecoDoModelo } from './modelosEmArquivo.js';
import { criarPeixeLeaoNoJogo } from './chefesIlustrados/peixeLeaoNoJogo.js';
import { criarFocaLeopardoNoJogo } from './chefesIlustrados/focaLeopardoNoJogo.js';
import { criarTamborilNoJogo } from './chefesIlustrados/tamborilNoJogo.js';
import { criarCrocodiloNoJogo } from './chefesIlustrados/crocodiloNoJogo.js';
import { criarKrakenNoJogo } from './chefesIlustrados/krakenNoJogo.js';
import { criarTamarutacaNoJogo } from './chefesIlustrados/tamarutacaNoJogo.js';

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
export const MONSTROS = { // o catálogo usa também (retratosDoCatalogo.js)
  // Peixe (versão 1.0.61, no lugar do peixe-espada)
  peixe: {
    nome: 'Peixe', criar: criarModeloDoPeixe, posar: posarPeixe, velocidadeDoPasso: 12, distancia: 1.1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso', valores: { aviso: 1 } }, { nome: 'Se debatendo: esquerda', valores: { bicada: 0.6, pendulo: -1 } },
      { nome: 'Na mão', valores: { estaPego: true } }, { nome: 'Se debatendo: direita', valores: { bicada: 0.6, pendulo: 1 } }],
  },
  // Mobs da versão 0.20.65 (pedido do dono)
  sapoSaltador: {
    nome: 'Sapo saltador', criar: (opcoes) => criarModeloDoSapo('sapoSaltador', opcoes), posar: posarSapo, velocidadeDoPasso: 9, distancia: 0.8,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso do salto', valores: { aviso: 1 } }, { nome: 'Saltando', valores: { pernasEsticadas: 1 } }],
  },
  // Mobs da praia (versão 1.0.8, pedido do dono)
  caranguejo: {
    nome: 'Caranguejo', criar: criarModeloDoCaranguejo, posar: posarCaranguejo, velocidadeDoPasso: 12, distancia: 0.8,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso: pinças abertas', valores: { aviso: 1 } }, { nome: 'Beliscão', valores: { pinca: 1 } }],
  },
  polvo: {
    nome: 'Polvo', criar: criarModeloDoPolvo, posar: posarPolvo, velocidadeDoPasso: 8, distancia: 1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso: tentáculos', valores: { aviso: 1 } }, { nome: 'Chicote', valores: { chicote: 1, giroDosTentaculos: 0.5 } }],
  },
  // Mobs do mar (versão 1.0.9)
  estrelaDoMar: {
    nome: 'Estrela-do-mar', criar: criarModeloDaEstrelaDoMar, posar: posarEstrelaDoMar, velocidadeDoPasso: 8, distancia: 1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso: levantando', valores: { aviso: 1 } }, { nome: 'Girando', valores: { enrolado: 1, giroDaBola: 0.6 } }],
  },
  aguaViva: {
    nome: 'Água-viva', criar: criarModeloDaAguaViva, posar: posarAguaViva, velocidadeDoPasso: 6, distancia: 1.1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso: piscando', valores: { aviso: 1 } }, { nome: 'Choque', valores: { choque: 1 } }],
  },

  arraia: {
    nome: 'Arraia', criar: criarModeloDaArraia, posar: posarArraia, velocidadeDoPasso: 8, distancia: 1.1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso: rabo para cima', valores: { aviso: 1 } }, { nome: 'Ferrão', valores: { ferrao: 1 } }],
  },
  // Versão 1.0.20 (pedido do dono)
  cavaloMarinho: {
    nome: 'Cavalo-marinho', criar: criarModeloDoCavaloMarinho, posar: posarCavaloMarinho, velocidadeDoPasso: 8, distancia: 1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso: enchendo o peito', valores: { aviso: 1 } }, { nome: 'Soprando bolha', valores: { sopro: 1 } }],
  },
  // Chefe da ilha Tropical (versão 1.0.28, etapa R1): todos os avisos e ataques no botão de pose
  moreia: {
    nome: 'Moreia', criar: criarMoreiaNoVisualizador, posar: posarMoreiaIlustradaNoVisualizador, velocidadeDoPasso: 9, distancia: 2.4,
    poses: POSES_DA_MOREIA_ILUSTRADA,
  },
  // Chefe do gelo (versão 1.0.37, etapa R5)
  tartaruga: mostrarMorador('tartaruga', 'Tartaruga'),
  pelicano: mostrarMorador('pelicano', 'Pelicano'),
  eremita: mostrarMorador('eremita', 'Caranguejo-eremita'),
  lontra: mostrarMorador('lontra', 'Lontra'),
  papagaio: mostrarMorador('papagaio', 'Papagaio pirata'),
  kraken: {
    nome: 'Kraken', criar: criarKrakenNoJogo, posar: posarKrakenNoVisualizador, velocidadeDoPasso: 8, distancia: 5.2,
    poses: POSES_DO_KRAKEN_NO_VISUALIZADOR,
  },
  focaLeopardo: {
    nome: 'Foca-leopardo', criar: criarFocaLeopardoNoJogo, posar: posarFocaNoVisualizador, velocidadeDoPasso: 8, distancia: 2.4,
    poses: POSES_DA_FOCA_NO_VISUALIZADOR,
  },
  // Chefe do Mangue (versão 1.0.48, etapa R12)
  crocodilo: {
    nome: 'Crocodilo-marinho', criar: criarCrocodiloNoJogo, posar: posarCrocodiloNoVisualizador, velocidadeDoPasso: 7, distancia: 3.4,
    poses: POSES_DO_CROCODILO_NO_VISUALIZADOR,
  },
  // Chefe do Abismo (versão 1.0.47, etapa R12)
  tamboril: {
    nome: 'Tamboril', criar: criarTamborilNoJogo, posar: posarTamborilNoVisualizador, velocidadeDoPasso: 8, distancia: 2.6,
    poses: POSES_DO_TAMBORIL_NO_VISUALIZADOR,
  },
  // Chefe do recife (versão 1.0.36, etapa R4)
  peixeLeao: {
    nome: 'Peixe-leão', criar: criarPeixeLeaoNoJogo, posar: posarPeixeLeaoNoVisualizador, velocidadeDoPasso: 9, distancia: 2.4,
    poses: POSES_DO_PEIXE_LEAO_NO_VISUALIZADOR,
  },
  tamarutaca: {
    nome: 'Tamarutaca', criar: criarTamarutacaNoJogo, posar: posarTamarutacaNoVisualizador, velocidadeDoPasso: 9, distancia: 2.4,
    poses: POSES_DA_TAMARUTACA_NO_VISUALIZADOR,
  },
};

// Chefes com o visual Ilustrado (js/chefesIlustrados, versão 1.0.67). luzDaIlha: as cores da ilha dele, no
// botão "Luz"; criarPalco: o que fica no chão; antigo: o modelo de antes, enquanto o dono não aprova o
// novo (o botão "Modelo" troca entre os dois)
const ILUSTRADOS = {
  moreia: { luzDaIlha: BIOMA_VULCANICO, alturaDoRosto: 1.55, criarPalco: (palco) => adicionarBuraco(palco, BIOMA_VULCANICO.paleta, {}) },
  tamarutaca: { luzDaIlha: BIOMA_TROPICAL, alturaDoRosto: 1.9, antigo: { ...MONSTROS.tamarutaca, criar: criarModeloDaTamarutaca } },
  peixeLeao: { luzDaIlha: BIOMA_RECIFE, alturaDoRosto: 1.2, antigo: { ...MONSTROS.peixeLeao, criar: criarModeloDoPeixeLeao } },
  focaLeopardo: { luzDaIlha: BIOMA_DE_GELO, alturaDoRosto: 1.3, antigo: { ...MONSTROS.focaLeopardo, criar: criarModeloDaFocaLeopardo } },
  tamboril: { luzDaIlha: BIOMA_DO_ABISMO, alturaDoRosto: 1.4, antigo: { ...MONSTROS.tamboril, criar: criarModeloDoTamboril } },
  crocodilo: { luzDaIlha: BIOMA_DO_MANGUE, alturaDoRosto: 1, antigo: { ...MONSTROS.crocodilo, criar: criarModeloDoCrocodilo } },
  kraken: { luzDaIlha: BIOMA_DO_CEMITERIO, alturaDoRosto: 2.6, antigo: { ...MONSTROS.kraken, criar: criarModeloDoKraken } },
};
const COR_DO_CHAO = 0x3a2c50;
const RAIO_DO_CHAO_GRANDE = 20; // metros: esconde o corpo que desce pelo buraco
const contarDesenhos = (objeto) => {
  let total = 0;
  objeto.traverseVisible((peca) => { if (peca.isMesh) total += 1; });
  return total;
};

// tipoDoModelo: 'personagem' ou um dos MONSTROS ('peixe' desde a 1.0.61, 'sapoSaltador' e, desde a 1.0.8, 'caranguejo',
// 'polvo' e, desde a 1.0.9, 'estrelaDoMar', 'aguaViva', 'arraia', 'cavaloMarinho' (1.0.20) (o 'ourico' saiu na 1.0.10; o tatu e o baiacu, na 1.0.16); o Capelobo saiu na versão 1.0.7)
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

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 30);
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

  // Modelo aberto de um .glb (Abrir .glb): fica no lugar do modelo do código até sair da tela
  let cenaDoArquivo = null;
  let nomeDoArquivo = '';

  function remontar() {
    if (monstro) {
      // Monstro: o botão Correr faz ele andar; o de expressão troca a pose de ataque
      modeloDoMonstro?.tirarDaPlaca?.(); // o visual novo limpa a memória dele
      modelo.clear();
      modeloDoMonstro = montarComMaisLados(() => monstro.criar(cenaDoArquivo ? { cenaDoArquivo } : {})); // como no jogo (versão 1.0.9)
      modelo.add(modeloDoMonstro.modelo);
      monstro.posar(modeloDoMonstro.partes, monstro.poses[indiceDaPoseDoMonstro].valores); // esconde o que não é desta pose
      informacao.textContent = contarTriangulos(modelo) + ' triângulos (+' + contarTriangulos(modelo, true) + ' do contorno) · ' + contarDesenhos(modelo) + ' desenhos · ' +
        monstro.nome + (cenaDoArquivo ? ' · arquivo: ' + nomeDoArquivo
          : modeloDoMonstro.vemDoArquivo ? ' · arquivo: ' + obterEnderecoDoModelo(tipoDoModelo).replace('./', '') : '');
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
  const botaoModeloNovo = document.getElementById('botaoModeloNovo');
  const botaoLuzDaIlha = document.getElementById('botaoLuzDaIlha');
  botaoModeloNovo.hidden = !ilustrado?.antigo;
  botaoLuzDaIlha.hidden = !ilustrado;
  botaoModeloNovo.addEventListener('click', () => {
    const vaiParaONovo = monstro !== MONSTROS[tipoDoModelo];
    monstro = vaiParaONovo ? MONSTROS[tipoDoModelo] : ilustrado.antigo;
    indiceDaPoseDoMonstro = 0;
    remontar();
    botaoModeloNovo.textContent = vaiParaONovo ? 'Modelo: novo' : 'Modelo: antigo';
  });
  botaoLuzDaIlha.addEventListener('click', () => {
    luzDaIlha.visible = !luzDaIlha.visible;
    luzDoEstudio.visible = !luzDaIlha.visible;
    chao.material.color.set(luzDaIlha.visible ? ilustrado.luzDaIlha.paleta.grama : COR_DO_CHAO);
    cena.background.set(luzDaIlha.visible ? ilustrado.luzDaIlha.corDaNeblina : 0x24183a);
    botaoLuzDaIlha.textContent = luzDaIlha.visible ? 'Luz: ilha' : 'Luz: estúdio';
  });
  // Baixar .glb: o modelo do código vira arquivo (vai para os Downloads)
  const botaoBaixarGlb = document.getElementById('botaoBaixarGlb');
  const botaoAbrirGlb = document.getElementById('botaoAbrirGlb');
  const campoDoArquivo = document.getElementById('arquivoGlb');
  botaoBaixarGlb.hidden = botaoAbrirGlb.hidden = !monstro?.exportar;
  botaoBaixarGlb.addEventListener('click', () => {
    monstro.exportar()
      .then((tamanho) => { informacao.textContent = 'Baixado: ' + Math.round(tamanho / 1024) + ' KB (veja nos Downloads)'; })
      .catch((erro) => { informacao.textContent = 'Erro ao baixar: ' + erro.message; });
  });
  // Abrir .glb: escolhe um arquivo do aparelho e mostra no lugar do modelo do código
  botaoAbrirGlb.addEventListener('click', () => campoDoArquivo.click());
  campoDoArquivo.addEventListener('change', () => {
    const arquivo = campoDoArquivo.files[0];
    campoDoArquivo.value = ''; // deixa abrir o mesmo arquivo de novo depois de editar
    if (!arquivo) return;
    informacao.textContent = 'Abrindo ' + arquivo.name + '...';
    arquivo.arrayBuffer().then(lerArquivoGlb).then((cena) => {
      cenaDoArquivo = cena;
      nomeDoArquivo = arquivo.name;
      remontar();
    }).catch((erro) => {
      // Arquivo com defeito ou sem as juntas: volta para o modelo do código e diz o que falta
      cenaDoArquivo = null;
      remontar();
      informacao.textContent = 'Não deu para abrir ' + arquivo.name + ': ' + erro.message;
    });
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
