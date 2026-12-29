// Moreia, chefe da ilha Vulcânica (versão 1.0.33, etapa R3; ROGUELITE.md 4.3).
// Enguia comprida que vive nos 5 BURACOS da rocha (ilhaDeBlocos.js). Aqui fica a LUTA; os golpes estão em golpesDaMoreia.js, e o
// modelo e as poses (versão 1.2.7) em chefesIlustrados/moreiaAbissal.js. Na 2ª fase saem duas moreias menores ao lado dela. Olha para +z.
//
// A luta (versão 1.2.12, pedido do dono: os 5 golpes que ele desenhou, no lugar dos antigos): ela se esconde, um buraco AVISA
// (pedrinhas tremendo, fumaça e um clarão), ela sai, dá o golpe e fica 2 s com a cabeça de fora: é a hora de bater.
// Dentro do buraco nada a acerta.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarMoreiaAbissal, criarRaboDaMoreia, posarMoreia, vestirMoreia, POSE_ZERADA_DA_MOREIA } from './chefesIlustrados/moreiaAbissal.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { ordens } from './ordensDaSala.js';
import { mudarDeEstadoDoChefe, obedecerOrdens, medirAteOJogador, virarChefePara, sortearEntre, DURACAO_DA_FURIA } from './chefes.js';
import { criarEfeitosDosMinichefes } from './efeitosDosMinichefes.js';
import { ALCANCE_DE_PERTO, sortearGolpe } from './moldeDosGolpes.js';
import {
  listarBuracosPerto, medirDistancia, irParaOBuraco, definirEscondida, sairDoBuraco,
  GOLPE_AGULHA, GOLPE_FLOR, GOLPE_CHICOTADA, GOLPE_TRES_BOCAS, GOLPE_COR,
} from './golpesDaMoreia.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.35;
const RAIO_DO_CORPO = 0.75; // metros (para golpes e empurrão)
const VELOCIDADE_DE_VIRAR = 5; // radianos por segundo
const TEMPO_ESCONDIDA_MINIMO = 0.2; // segundos entre um ataque e o aviso do próximo
const TEMPO_ESCONDIDA_MAXIMO = 0.45;
const AVISO_DO_BURACO = 0.75; // (0,9 na 1.0.33)
const BURACOS_PERTO_PARA_SORTEAR = 2; // sai de um dos 2 mais perto do jogador
const CHANCE_DA_CHICOTADA = 0.6; // com o jogador perto de um buraco, sem repetir
const TEMPO_SAINDO = 0.3;
const TEMPO_ENTRANDO = 0.35;
const INTERVALO_DA_FUMACA = 0.28;
const PECAS = { discos: 8, aneis: 12, linhas: 24, bolas: 14, blocos: 130, pedras: 3 }; // dos golpes (efeitosDosMinichefes.js)
// ========================================

const COR_DO_CLARAO = 0xff8a20;

// ---------- O aviso do buraco, o rabo da chicotada e o desenho dos golpes ----------

function criarExtrasDaMoreia(cena, opcoes, partes) {
  const rabo = criarRaboDaMoreia(opcoes); // com a mesma pele do corpo
  partes.rabo = rabo;
  rabo.grupo.visible = false;
  cena.add(rabo.grupo);
  // Aviso: um clarão no fundo do buraco e pedrinhas pulando em volta
  const criarPedrinha = () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(5, 0.1, 0.09) }, { y: 0.09, pontos: anelRedondo(5, 0.11, 0.1) }, { y: 0.15, pontos: anelRedondo(5, 0.05, 0.05) },
  ]);
  const grupo = new THREE.Group();
  const clarao = new THREE.Mesh(new THREE.CircleGeometry(0.62, 12).rotateX(-Math.PI / 2), aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: COR_DO_CLARAO, side: THREE.DoubleSide })));
  clarao.position.y = 0.12;
  grupo.add(clarao);
  const pedrinhas = [];
  for (let k = 0; k < 7; k++) {
    const pedrinha = new THREE.Group();
    adicionarPecaComContorno(pedrinha, 'moreia-pedrinha', criarPedrinha, obterMaterial(0x7a6a68, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    const angulo = (k / 7) * Math.PI * 2;
    pedrinha.position.set(Math.sin(angulo) * 0.92, 0.12, Math.cos(angulo) * 0.92);
    grupo.add(pedrinha);
    pedrinhas.push(pedrinha);
  }
  grupo.visible = false;
  cena.add(grupo);
  return {
    rabo, golpeDoRabo: { tempo: 0, sentido: 1, varrendo: false },
    aviso: { grupo, clarao, pedrinhas, tempo: 0, tempoAteAFumaca: 0 },
    desenho: criarEfeitosDosMinichefes(cena, opcoes, PECAS),
  };
}

// Larga o golpe: some o aviso, o rabo, o desenho, e o corpo sai do salto
function largarGolpeDaMoreia({ extras, partes }) {
  extras.aviso.grupo.visible = false;
  extras.rabo.grupo.visible = false;
  extras.desenho.limpar();
  partes.salto.ativo = false;
}

function atualizarExtrasDaMoreia(chefe, segundos) {
  const { extras: { aviso, desenho, rabo }, contexto: { efeitos } } = chefe;
  desenho.limpar(); // o golpe deste quadro desenha de novo, e mostra o rabo
  rabo.grupo.visible = false;
  if (chefe.foiDerrotado) aviso.grupo.visible = false;
  if (!aviso.grupo.visible) return;
  aviso.tempo += segundos;
  aviso.clarao.scale.setScalar(0.75 + 0.25 * Math.sin(aviso.tempo * 18));
  aviso.pedrinhas.forEach((pedrinha, k) => {
    pedrinha.position.y = 0.12 + Math.abs(Math.sin(aviso.tempo * 19 + k * 1.7)) * 0.2;
    pedrinha.rotation.y = aviso.tempo * 6 + k;
  });
  aviso.tempoAteAFumaca -= segundos;
  if (aviso.tempoAteAFumaca > 0) return;
  aviso.tempoAteAFumaca = INTERVALO_DA_FUMACA;
  efeitos.poeira(aviso.grupo.position.x, 0.3, aviso.grupo.position.z, 0.7);
}

export const acharBuracoMaisLonge = (buracos, ponto) => buracos.reduce((melhor, buraco) => (medirDistancia(buraco, ponto) > medirDistancia(melhor, ponto) ? buraco : melhor));

// ---------- Estados de luta (máquina de estados) ----------

// Dentro da rocha, indo para outro buraco: escolhe o próximo ataque
const ESTADO_ESCONDIDA = {
  nome: 'escondida',
  entrar(chefe) {
    definirEscondida(chefe, true);
    chefe.dados.espera = sortearEntre(TEMPO_ESCONDIDA_MINIMO, TEMPO_ESCONDIDA_MAXIMO);
  },
  atualizar(chefe) {
    if (obedecerOrdens(chefe)) {
      if (chefe.estado === ESTADO_ESCONDIDA) mudarDeEstadoDoChefe(chefe, ESTADO_PARADA);
      return;
    }
    if (chefe.tempoNoEstado >= chefe.dados.espera) comecarAtaque(chefe, escolherAtaque(chefe));
  },
};
// Encostado num buraco, a chicotada; senão, os outros, sem repetir
function escolherAtaque(chefe) {
  const [maisPerto] = listarBuracosPerto(chefe);
  const estaPerto = medirDistancia(maisPerto, chefe.contexto.posicaoDoJogador) < ALCANCE_DE_PERTO;
  if (estaPerto && chefe.ultimoAtaque !== GOLPE_CHICOTADA && Math.random() < CHANCE_DA_CHICOTADA) return GOLPE_CHICOTADA;
  return sortearGolpe(chefe, [GOLPE_AGULHA, GOLPE_FLOR], [GOLPE_TRES_BOCAS, GOLPE_COR]);
}
function comecarAtaque(chefe, golpe) {
  chefe.ultimoAtaque = golpe;
  const perto = listarBuracosPerto(chefe);
  const outros = golpe === GOLPE_CHICOTADA ? perto.slice(0, 1) : perto.filter((buraco) => buraco !== chefe.buraco).slice(0, BURACOS_PERTO_PARA_SORTEAR);
  irParaOBuraco(chefe, outros[Math.floor(Math.random() * outros.length)]);
  mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BURACO);
}
// Sala de testes: esperando a ordem, com a cabeça de fora
const ESTADO_PARADA = {
  nome: 'parada',
  entrar(chefe) {
    irParaOBuraco(chefe, listarBuracosPerto(chefe)[0]);
    sairDoBuraco(chefe);
  },
  atualizar(chefe, segundos) {
    chefe.poseAlvo.subida = 1;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    if (!ordens.estaParado) mudarDeEstadoDoChefe(chefe, ESTADO_ENTRANDO);
  },
};

// O buraco avisa: pedrinhas, fumaça e clarão. Depois ela sai e começa o golpe (com o aviso dele)
const ESTADO_AVISO_DO_BURACO = {
  nome: 'avisoDoBuraco',
  entrar(chefe) {
    const { aviso } = chefe.extras;
    aviso.grupo.position.set(chefe.buraco.x, 0, chefe.buraco.z);
    aviso.grupo.visible = true;
    aviso.tempo = aviso.tempoAteAFumaca = 0;
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe) {
    chefe.angulo = medirAteOJogador(chefe).angulo;
    if (chefe.tempoNoEstado < AVISO_DO_BURACO) return;
    chefe.extras.aviso.grupo.visible = false;
    sairDoBuraco(chefe);
    mudarDeEstadoDoChefe(chefe, chefe.ultimoAtaque);
  },
};

// Puxa o corpo de volta e some no buraco
const ESTADO_ENTRANDO = {
  nome: 'entrando',
  entrar(chefe) {
    irParaOBuraco(chefe, chefe.buraco);
  },
  atualizar(chefe) {
    chefe.poseAlvo.subida = chefe.tempoNoEstado < TEMPO_ENTRANDO * 0.6 ? 1 : 0;
    if (chefe.tempoNoEstado >= TEMPO_ENTRANDO + 0.2) mudarDeEstadoDoChefe(chefe, ESTADO_ESCONDIDA);
  },
};

// Entre as fases: ergue o corpo e ruge
const ESTADO_FURIA_DA_MOREIA = {
  nome: 'furia',
  tempoReal: true,
  entrar(chefe) {
    largarGolpeDaMoreia(chefe);
    irParaOBuraco(chefe, chefe.buraco);
    definirEscondida(chefe, false);
  },
  atualizar(chefe) {
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.furia = 1;
    if (chefe.tempoNoEstado >= DURACAO_DA_FURIA) mudarDeEstadoDoChefe(chefe, ESTADO_ENTRANDO);
  },
};

// Apresentação: rompe o buraco no pulo da cena (apresentacaoDoMob.js) e fica provocando
const ESTADO_APRESENTANDO_A_MOREIA = {
  nome: 'apresentando',
  tempoReal: true,
  entrar(chefe) {
    largarGolpeDaMoreia(chefe);
    irParaOBuraco(chefe, chefe.buraco);
    chefe.ultimoAtaque = null;
  },
  atualizar(chefe) {
    if (chefe.tempoNoEstado < TEMPO_SAINDO + 0.2) return; // ainda dentro
    if (!chefe.dados.saiu) {
      chefe.dados.saiu = true;
      chefe.contexto.efeitos.poeira(chefe.buraco.x, 0.3, chefe.buraco.z, 1.5);
    }
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.provocacao = 1;
    chefe.poseAlvo.riso = Math.sin(chefe.tempoNoEstado * 2.2) > 0.3 ? 1 : 0;
  },
};

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DA_MOREIA = {
  nome: 'MOREIA',
  viveEmBuracos: true,
  criarModelo: criarMoreiaAbissal,
  posar: posarMoreia,
  vestir: vestirMoreia,
  criarExtras: criarExtrasDaMoreia,
  atualizarExtras: atualizarExtrasDaMoreia,
  esconderExtras(chefe) {
    largarGolpeDaMoreia(chefe);
    chefe.extras.desenho.tirarDaPlaca();
  },
  raio: RAIO_DO_CORPO,
  alturaAMaisDoAlvo: 1.0,
  // Em pé a cabeça é alta; saltando, passa rente ao jogador
  medirAlturaDoGolpe: (chefe) => (chefe.partes.salto.ativo ? 1 : 1.6),
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoDaApresentacao: ESTADO_APRESENTANDO_A_MOREIA,
  estadoDaFuria: ESTADO_FURIA_DA_MOREIA,
  cara: {
    junta: (partes) => partes.cabeca, presa: (partes) => partes.ossoDaCabeca, olhos: (partes) => partes.olhosVivos.slice(0, 2), raioDoOlho: 0.16, giro: 0.7, boca: [0, 0, 1.3], galo: { lugar: [0.2, 0.56, -0.1], raio: 0.14 },
  },
  golpes: [
    ['Agulha e linha', GOLPE_AGULHA], ['Flor', GOLPE_FLOR], ['Chicotada', GOLPE_CHICOTADA], ['Três bocas', GOLPE_TRES_BOCAS], ['A cor que sobe', GOLPE_COR],
  ].map(([nome, golpe]) => ({ nome, comecar: (chefe) => comecarAtaque(chefe, golpe) })),
  posarParado(poseAlvo) { poseAlvo.subida = 1; }, // depois do golpe, a cabeça fica de fora
  // A luta começa com ela entrando de volta no buraco
  estadoInicialDaLuta: ESTADO_ENTRANDO,
  poseZerada: POSE_ZERADA_DA_MOREIA,
};
