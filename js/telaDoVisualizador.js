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
import { criarNpc, IDS_DOS_NPCS } from './npcs.js';
import { criarModeloDaSeriema, posarSeriema } from './seriema.js';
import { criarModeloDoCachorroDoMato, posarCachorroDoMato } from './cachorroDoMato.js';
import { criarModeloDaEma } from './ema.js';
import { criarModeloDoTeiu, posarTeiu } from './teiu.js';
import { criarModeloDaAveDeRapina, posarAveDeRapina } from './aveDeRapina.js';
import { criarModeloDoCapelobo, posarCapelobo, exportarCapelobo, posarAgarraoDoCapelobo } from './capelobo.js';
import { lerArquivoGlb, obterEnderecoDoModelo } from './modelosEmArquivo.js';
import { criarModeloDaMula, posarMula, posarAgarraoDaMula } from './mula.js';
import { criarModeloDosMateriaisParaVisualizar } from './materiais.js';

const VELOCIDADE_DO_GIRO = 0.5; // radianos por segundo quando está girando sozinho
const SUAVIDADE_DA_CAMERA = 6;
const ZOOM_MINIMO = 0.45;
const ZOOM_MAXIMO = 1.6;
const DISTANCIA_NORMAL = 4.6;
const ALTURA_DO_ALVO = 0.55; // mira abaixo do meio do corpo: o modelo sobe na tela e fica acima dos botões
const ANGULOS_DAS_VISTAS = { frente: 0, lado: Math.PI / 2, costas: Math.PI };

// Monstros (mobs e chefes): como criar, como posar, e as poses que o botão de expressão mostra.
// Cada pose é { nome, valores } com os valores passados para a função de posar.
const MONSTROS = {
  // Não é monstro, mas usa a mesma tela: pontos de coleta atrás e materiais soltos na frente
  materiais: {
    nome: 'Materiais (Cerrado e Caatinga)', criar: criarModeloDosMateriaisParaVisualizar, posar: () => {}, velocidadeDoPasso: 0, distancia: 3.2,
    poses: [{ nome: 'Normal', valores: {} }],
  },
  seriema: {
    nome: 'Seriema', criar: criarModeloDaSeriema, posar: posarSeriema, velocidadeDoPasso: 14, distancia: 1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso', valores: { aviso: 1 } }, { nome: 'Bicada', valores: { bicada: 1 } },
      { nome: 'Preparo do chute', valores: { preparoDoChute: 1 } }, { nome: 'Chute', valores: { chute: 1 } },
      { nome: 'Coice (gigante)', valores: { coice: 1 } }],
  },
  cachorroDoMato: {
    nome: 'Cachorro-do-mato', criar: criarModeloDoCachorroDoMato, posar: posarCachorroDoMato, velocidadeDoPasso: 10, distancia: 1.1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso', valores: { aviso: 1 } }, { nome: 'Mordida', valores: { bicada: 1 } }],
  },
  // Mobs da versão 0.20.49
  ema: {
    nome: 'Ema', criar: criarModeloDaEma, posar: posarSeriema, velocidadeDoPasso: 12, distancia: 1.3,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso', valores: { aviso: 1 } }, { nome: 'Bicada', valores: { bicada: 1 } }],
  },
  teiu: {
    nome: 'Teiú', criar: criarModeloDoTeiu, posar: posarTeiu, velocidadeDoPasso: 10, distancia: 1,
    poses: [{ nome: 'Normal', valores: {} }, { nome: 'Aviso', valores: { aviso: 1 } }, { nome: 'Mordida', valores: { bicada: 1 } },
      { nome: 'Preparo da rabada', valores: { preparoDoChute: 1 } }, { nome: 'Rabada', valores: { rabada: 1 } }],
  },
  gaviao: {
    nome: 'Gavião', criar: (opcoes) => criarModeloDaAveDeRapina('gaviao', opcoes), posar: posarAveDeRapina, velocidadeDoPasso: 12, distancia: 1,
    poses: [{ nome: 'Voando', valores: { pesoDoVoo: 1 } }, { nome: 'Planando', valores: { pesoDoVoo: 1, planando: 1 } },
      { nome: 'Aviso no ar', valores: { pesoDoVoo: 1, aviso: 1 } }, { nome: 'Rasante', valores: { pesoDoVoo: 1, rasante: 1 } },
      { nome: 'No chão', valores: {} }, { nome: 'Bicada', valores: { bicada: 1 } }],
  },
  urubu: {
    nome: 'Urubu', criar: (opcoes) => criarModeloDaAveDeRapina('urubu', opcoes), posar: posarAveDeRapina, velocidadeDoPasso: 12, distancia: 1,
    poses: [{ nome: 'Voando', valores: { pesoDoVoo: 1 } }, { nome: 'Planando', valores: { pesoDoVoo: 1, planando: 1 } },
      { nome: 'Aviso no ar', valores: { pesoDoVoo: 1, aviso: 1 } }, { nome: 'Rasante', valores: { pesoDoVoo: 1, rasante: 1 } },
      { nome: 'No chão', valores: {} }, { nome: 'Bicada', valores: { bicada: 1 } }],
  },
  capelobo: {
    nome: 'Capelobo', criar: criarModeloDoCapelobo,
    posar: (partes, valores) => { posarCapelobo(partes, valores); posarAgarraoDoCapelobo(partes, valores); }, velocidadeDoPasso: 6, distancia: 2.1,
    exportar: exportarCapelobo, // tem os botões Baixar .glb e Abrir .glb
    poses: [
      { nome: 'Normal', valores: {} },
      { nome: 'Ergue', valores: { ergue: 1 } },
      { nome: 'Crava', valores: { crava: 1 } },
      { nome: 'Preso', valores: { crava: 1, tremida: 1 } },
      { nome: 'Investida', valores: { investida: 1 } },
      { nome: 'Língua', valores: { mira: 1, lingua: 0.5 } },
      { nome: 'Puxa garra', valores: { puxaDireita: 1 } },
      { nome: 'Patada', valores: { patadaDireita: 1, puxaEsquerda: 1 } },
      { nome: 'Vai agarrar', valores: { preparoDoAgarrao: 1 } },
      { nome: 'Agarrando', valores: { preparoDoAgarrao: 1, agarra: 1, aperto: 0.5 } },
    ],
  },
  mula: {
    nome: 'Mula-sem-cabeça', criar: criarModeloDaMula,
    posar: (partes, valores) => { posarMula(partes, valores); posarAgarraoDaMula(partes, valores); }, velocidadeDoPasso: 5, distancia: 2.1,
    poses: [
      { nome: 'Normal', valores: {} },
      { nome: 'Empina', valores: { empina: 1 } },
      { nome: 'Pisão', valores: { pisao: 1 } },
      { nome: 'Coice', valores: { coice: 1 } },
      { nome: 'Jato de fogo', valores: { mira: 1, jato: 1 } },
      { nome: 'Bola', valores: { bola: 1 } },
      { nome: 'De costas', valores: { deCostas: 1 } },
      { nome: 'Dormindo', valores: { dorme: 1 } },
      { nome: 'Vai agarrar', valores: { preparoDoAgarrao: 1 } },
      { nome: 'Agarrando', valores: { preparoDoAgarrao: 1, agarra: 1, aperto: 0.5 } },
    ],
  },
};

// tipoDoModelo: 'personagem', o id de um NPC (npcs.js) ou um dos MONSTROS ('seriema', 'cachorroDoMato', 'capelobo', 'mula', 'materiais')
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

  let npc = null;
  const ehNpc = IDS_DOS_NPCS.includes(tipoDoModelo);
  const monstro = MONSTROS[tipoDoModelo] || null;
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
      modelo.clear();
      modeloDoMonstro = monstro.criar(cenaDoArquivo ? { cenaDoArquivo } : {});
      modelo.add(modeloDoMonstro.modelo);
      informacao.textContent = contarTriangulos(modelo) + ' triângulos (+' + contarTriangulos(modelo, true) + ' do contorno) · ' +
        monstro.nome + (cenaDoArquivo ? ' · arquivo: ' + nomeDoArquivo
          : modeloDoMonstro.vemDoArquivo ? ' · arquivo: ' + obterEnderecoDoModelo(tipoDoModelo).replace('./', '') : '');
      document.getElementById('botaoExpressao').textContent = monstro.poses[indiceDaPoseDoMonstro].nome;
      return;
    }
    if (ehNpc) {
      // NPC do HUB: o botão Correr vira "Falar" (gestos de conversa)
      modelo.clear();
      npc = criarNpc(tipoDoModelo);
      modelo.add(npc.modelo);
      informacao.textContent = contarTriangulos(modelo) + ' triângulos (+' + contarTriangulos(modelo, true) + ' do contorno) · ' + tipoDoModelo;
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
      if (ehNpc) botao.textContent = estaCorrendo ? 'Calar' : 'Falar';
      else botao.textContent = estaCorrendo ? 'Parar' : 'Correr';
    },
    botaoCabeloAnterior: () => trocarCabelo(-1),
    botaoCabeloSeguinte: () => trocarCabelo(1),
    botaoAleatorio: sortearAparencia,
    botaoExpressao: (botao) => {
      if (monstro) {
        indiceDaPoseDoMonstro = (indiceDaPoseDoMonstro + 1) % monstro.poses.length;
        botao.textContent = monstro.poses[indiceDaPoseDoMonstro].nome;
        return;
      }
      if (ehNpc) return; // os NPCs não trocam de expressão
      indiceDaExpressao = (indiceDaExpressao + 1) % EXPRESSOES.length;
      definirExpressao(juntas.rosto, EXPRESSOES[indiceDaExpressao]);
      botao.textContent = NOMES_DAS_EXPRESSOES[EXPRESSOES[indiceDaExpressao]];
    },
  };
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
      // Monstros grandes pedem a câmera mais longe e mirando mais alto
      const tamanhoDoModelo = monstro ? monstro.distancia : 1;
      const distancia = DISTANCIA_NORMAL * zoomAtual * tamanhoDoModelo;
      // Quanto mais perto, mais a câmera mira no rosto
      const alturaDoAlvo = (ALTURA_DO_ALVO + (1 - Math.min(zoomAtual, 1)) * 1.6) * tamanhoDoModelo;
      camera.position.set(0, alturaDoAlvo + 0.5 * zoomAtual, distancia);
      camera.lookAt(0, alturaDoAlvo, 0);

      if (modeloDoMonstro) {
        if (estaCorrendo) fasePassoDoMonstro += segundosDesdeUltimoQuadro * monstro.velocidadeDoPasso;
        for (const chave of Object.keys(valoresDaPose)) delete valoresDaPose[chave];
        Object.assign(valoresDaPose, monstro.poses[indiceDaPoseDoMonstro].valores);
        valoresDaPose.fasePasso = fasePassoDoMonstro;
        valoresDaPose.corrida = estaCorrendo ? 1 : 0;
        valoresDaPose.faseDasAsas = performance.now() * 0.011; // aves: as asas batem sempre
        monstro.posar(modeloDoMonstro.partes, valoresDaPose);
      } else if (npc) npc.atualizar(segundosDesdeUltimoQuadro, estaCorrendo);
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
