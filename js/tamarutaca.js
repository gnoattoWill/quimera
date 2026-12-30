// Tamarutaca, chefe da ilha Tropical (versão 1.0.28, etapa R1; ROGUELITE.md 4.1).
// Camarão boxeador do tamanho de 3 macaquinhos, com luvas naturais enormes e carapaça escura com
// restos de cor. Maligna (seção 4): olhos pequenos e semicerrados em talos, sobrancelha pesada,
// sorriso torto com dentes demais; corpo curvado e assimétrico (uma luva maior, uma antena
// quebrada), cicatrizes e um pedaço de rede velha com uma boia no ombro.
// Tons escuros e sujos; cor forte só nos olhos e na boca.
// Modelo pintado, sem contorno (MODELAGEM.md 6.1): chefesIlustrados/tamarutaca.js. Olha para +z.
// Juntas: corpo (quadril) > tronco > cabeca; tronco > ombros[2] > cotovelos[2] > luvas[2];
// corpo > patas[6] e cauda. Índice 0 = lado -x (a luva grande), 1 = lado +x.
//
// 4 ataques (versão 1.1.24, pedido do dono), todos desde a 1ª fase e com aviso pela postura:
// - INVESTIDA (físico, arrancada): abaixa a cabeça e raspa o chão; corre em linha reta, envolvida pela onda de choque
//   como um foguete, até bater em pedra ou coqueiro ou acabar a corrida. Depois fica ATORDOADA: a hora de bater.
// - UM-DOIS (físico, curto alcance): ergue as luvas e balança; 2 socos rápidos para a frente, sem onda.
// - RAJADA DE SOCOS e CHUVA DE SOCOS (tiros): socosDaTamarutaca.js.
import * as THREE from 'three';
import { criarTamarutacaNoJogo, vestirTamarutaca } from './chefesIlustrados/tamarutacaNoJogo.js';
import { criarGeometriaDaOndaDeChoque, obterMaterialDaOndaDeChoque } from './ondaDeChoque.js';
import { criarEstrelinhas, ESTRELAS_DO_NOCAUTE } from './estrelinhas.js';
import { criarRajadaDeSocos, criarChuvaDeSocos, criarChuvaDeOndas } from './socosDaTamarutaca.js';
import {
  mudarDeEstadoDoChefe, criarEstadoRecuperando, obedecerOrdens, medirAteOJogador, virarChefePara, medirAnguloForaDaFrente, andarComChefe,
  tentarAcertarJogador, sortearEntre,
} from './chefes.js';
import { virarRostoNoGolpe } from './rostoDoChefe.js';

// ===== Valores para ajustar testando =====
// (a vida e a velocidade de cada ilha são iguais para todos os chefes: chefes.js)
const ACELERACAO_NA_FASE_2 = 1.4; // (era 1,25)
const RAIO_DO_CORPO = 0.95; // metros (para golpes e empurrão)
// Andar e escolher o ataque
// Versão 1.0.30 (pedido do dono: "mais ativos"): anda mais rápido e espera menos entre ataques
const VELOCIDADE_ANDANDO = 3.2; // metros por segundo (era 2,7)
const VELOCIDADE_DE_VIRAR = 3.5; // radianos por segundo
const DISTANCIA_QUE_ELA_QUER_FICAR = 2.1; // metros do jogador (de centro a centro)
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.25; // segundos rondando antes do próximo ataque (era 0,45)
const ESPERA_ENTRE_ATAQUES_MAXIMA = 0.6; // (era 0,9)
const DISTANCIA_DE_PERTO = 3; // metros: até aqui é sempre o um-dois; mais longe, a investida e os tiros
// Um-dois
const AVISO_DO_UM_DOIS = 0.55; // segundos
const TEMPO_DE_CADA_SOCO = 0.3;
const ALCANCE_DO_SOCO = 2.6; // metros do centro dela
const ANGULO_DO_SOCO = 0.75; // radianos para cada lado da frente
const AVANCO_EM_CADA_SOCO = 0.5; // metros para a frente
const FORCA_DO_SOCO = 0.55; // de 0 a 1: o quanto o jogador voa
// Investida
const AVISO_DA_INVESTIDA = 0.8;
const VELOCIDADE_DA_INVESTIDA = 10.5; // metros por segundo
const DURACAO_MAXIMA_DA_INVESTIDA = 1.3; // segundos
const FORCA_DA_INVESTIDA = 1;
const TEMPO_ATORDOADA = 3.5; // segundos de verdade, depois da investida (versão 1.1.22, pedido do dono)
const ESTRELINHAS = { altura: 0.75, tamanho: 1.6 }; // altura: metros acima da cabeça
// A onda de choque em volta do corpo, na investida
const VAPOR = { tamanho: 2.9, altura: 1.05, naFrente: 0.75, crescer: 7 }; // crescer: por segundo, de 0 a 1
// ========================================

const ALTURA_DO_QUADRIL = 0.4;

// ---------- Pose ----------
// Cada ação é uma pose-alvo dos braços e do tronco; a pose final mistura a guarda com as ações
// ligadas (0 a 1). Braço: [giro para a frente/trás (x), abertura para fora]; cotovelo: [dobra (x),
// para dentro]. Índice 0 = braço do lado -1 (a luva grande), 1 = lado +1.
const GUARDA = {
  ombros: [[-0.55, 0.32], [-0.55, 0.32]], cotovelos: [[-1.85, 0.35], [-1.85, 0.35]],
  troncoX: 0.12, troncoY: 0, cabecaX: 0.05, alturaDoQuadril: 0,
};
const POSES_DAS_ACOES = {
  provocacao: { ombros: [[-1.0, 0.15], [-1.0, 0.15]], cotovelos: [[-1.5, 0.75], [-1.5, 0.75]], troncoX: 0.25, troncoY: 0, cabecaX: 0.15, alturaDoQuadril: -0.03 },
  riso: { ombros: [[-0.3, 0.4], [-0.3, 0.4]], cotovelos: [[-1.6, 0.1], [-1.6, 0.1]], troncoX: -0.25, troncoY: 0, cabecaX: -0.35, alturaDoQuadril: 0 },
  avisoUmDois: { ombros: [[-1.3, 0.2], [-1.3, 0.2]], cotovelos: [[-1.7, 0.5], [-1.7, 0.5]], troncoX: 0.05, troncoY: 0, cabecaX: 0.1, alturaDoQuadril: 0.04 },
  socoA: { ombros: [[-1.45, 0.05], [-0.4, 0.35]], cotovelos: [[-0.1, 0], [-1.9, 0.35]], troncoX: 0.35, troncoY: 0.35, cabecaX: 0.1, alturaDoQuadril: -0.04 },
  socoB: { ombros: [[-0.4, 0.35], [-1.45, 0.05]], cotovelos: [[-1.9, 0.35], [-0.1, 0]], troncoX: 0.35, troncoY: -0.35, cabecaX: 0.1, alturaDoQuadril: -0.04 },
  // As duas luvas lá atrás, carregando
  avisoRajada: { ombros: [[0.85, 0.3], [0.85, 0.3]], cotovelos: [[-1.8, 0.1], [-1.8, 0.1]], troncoX: 0.35, troncoY: 0, cabecaX: -0.25, alturaDoQuadril: -0.08 },
  // Agachada, com as luvas embaixo e olhando para o céu; depois soca para cima
  avisoChuva: { ombros: [[-0.1, 0.35], [-0.1, 0.35]], cotovelos: [[-1.2, 0.2], [-1.2, 0.2]], troncoX: -0.12, troncoY: 0, cabecaX: -0.6, alturaDoQuadril: -0.14 },
  socoAltoA: { ombros: [[-2.95, 0.1], [-0.7, 0.35]], cotovelos: [[-0.1, 0], [-1.9, 0.35]], troncoX: -0.15, troncoY: 0.2, cabecaX: -0.5, alturaDoQuadril: 0.04 },
  socoAltoB: { ombros: [[-0.7, 0.35], [-2.95, 0.1]], cotovelos: [[-1.9, 0.35], [-0.1, 0]], troncoX: -0.15, troncoY: -0.2, cabecaX: -0.5, alturaDoQuadril: 0.04 },
  avisoInvestida: { ombros: [[-1.0, 0.15], [-1.0, 0.15]], cotovelos: [[-1.2, 0.3], [-1.2, 0.3]], troncoX: 0.6, troncoY: 0, cabecaX: 0.35, alturaDoQuadril: -0.1 },
  investida: { ombros: [[-1.35, 0.1], [-1.35, 0.1]], cotovelos: [[-0.7, 0.35], [-0.7, 0.35]], troncoX: 0.75, troncoY: 0, cabecaX: 0.4, alturaDoQuadril: -0.06 },
  furia: { ombros: [[-1.5, 1.15], [-1.5, 1.15]], cotovelos: [[-0.6, -0.2], [-0.6, -0.2]], troncoX: -0.3, troncoY: 0, cabecaX: -0.35, alturaDoQuadril: 0.05 },
  tonta: { ombros: [[0.05, 0.25], [0.05, 0.25]], cotovelos: [[-0.3, 0], [-0.3, 0]], troncoX: 0.3, troncoY: 0, cabecaX: 0.45, alturaDoQuadril: -0.08 },
};
const ORDEM_DAS_ACOES = Object.keys(POSES_DAS_ACOES);
// A pose zerada (a base dos chefes usa para começar cada quadro); os valores extras:
// passo (fase das patas), corrida (0 a 1), tremor (0 a 1)
export const POSE_ZERADA_DA_TAMARUTACA = Object.fromEntries([...ORDEM_DAS_ACOES, 'passo', 'corrida', 'tremor'].map((chave) => [chave, 0]));
const poseMisturada = { ombros: [[0, 0], [0, 0]], cotovelos: [[0, 0], [0, 0]], troncoX: 0, troncoY: 0, cabecaX: 0, alturaDoQuadril: 0 };

function misturarPose(alvo, peso) {
  if (peso <= 0.001) return;
  for (let i = 0; i < 2; i++) {
    for (let eixo = 0; eixo < 2; eixo++) {
      poseMisturada.ombros[i][eixo] += (alvo.ombros[i][eixo] - poseMisturada.ombros[i][eixo]) * peso;
      poseMisturada.cotovelos[i][eixo] += (alvo.cotovelos[i][eixo] - poseMisturada.cotovelos[i][eixo]) * peso;
    }
  }
  poseMisturada.troncoX += (alvo.troncoX - poseMisturada.troncoX) * peso;
  poseMisturada.troncoY += (alvo.troncoY - poseMisturada.troncoY) * peso;
  poseMisturada.cabecaX += (alvo.cabecaX - poseMisturada.cabecaX) * peso;
  poseMisturada.alturaDoQuadril += (alvo.alturaDoQuadril - poseMisturada.alturaDoQuadril) * peso;
}

// Pose a cada quadro. pose: os valores de POSE_ZERADA_DA_TAMARUTACA (0 a 1); tempo: segundos de vida
export function posarTamarutaca(partes, pose, tempo = 0) {
  for (let i = 0; i < 2; i++) {
    poseMisturada.ombros[i][0] = GUARDA.ombros[i][0];
    poseMisturada.ombros[i][1] = GUARDA.ombros[i][1];
    poseMisturada.cotovelos[i][0] = GUARDA.cotovelos[i][0];
    poseMisturada.cotovelos[i][1] = GUARDA.cotovelos[i][1];
  }
  poseMisturada.troncoX = GUARDA.troncoX;
  poseMisturada.troncoY = GUARDA.troncoY;
  poseMisturada.cabecaX = GUARDA.cabecaX;
  poseMisturada.alturaDoQuadril = GUARDA.alturaDoQuadril;
  for (const acao of ORDEM_DAS_ACOES) misturarPose(POSES_DAS_ACOES[acao], Math.min(1, pose[acao] || 0));

  // Balanço de boxeador (some nas ações fortes), tremor de força, cambaleio de tonta, riso
  const acaoForte = Math.min(1, pose.investida + pose.tonta + pose.furia);
  const balanco = Math.sin(tempo * 4.2) * (1 - acaoForte);
  const tremor = Math.sin(tempo * 55) * 0.06 * Math.max(pose.tremor, pose.furia * 0.7);
  const cambaleio = Math.sin(tempo * 3) * pose.tonta;
  const risada = Math.sin(tempo * 30) * 0.05 * pose.riso;
  const balancoDasLuvas = Math.sin(tempo * 9) * 0.25 * pose.avisoUmDois;
  partes.corpo.position.y = ALTURA_DO_QUADRIL + poseMisturada.alturaDoQuadril + Math.abs(balanco) * 0.03 + Math.abs(Math.sin(pose.passo * 2)) * 0.04 * pose.corrida;
  partes.corpo.rotation.z = balanco * 0.04 + cambaleio * 0.12;
  partes.tronco.rotation.set(poseMisturada.troncoX + risada + tremor * 0.5, poseMisturada.troncoY + balanco * 0.05, 0.06 + cambaleio * 0.1 + tremor);
  partes.cabeca.rotation.set(poseMisturada.cabecaX + risada * 1.5, Math.sin(tempo * 1.3) * 0.06, cambaleio * 0.35);
  partes.ombros.forEach((ombro, i) => {
    const lado = i === 0 ? -1 : 1;
    const balancoDoBraco = (i === 0 ? balancoDasLuvas : -balancoDasLuvas) + balanco * 0.06;
    ombro.rotation.set(poseMisturada.ombros[i][0] + balancoDoBraco + tremor, 0, lado * poseMisturada.ombros[i][1]);
    partes.cotovelos[i].rotation.set(poseMisturada.cotovelos[i][0], 0, -lado * poseMisturada.cotovelos[i][1]);
  });
  // Patas: andando, correndo ou raspando a areia (aviso da investida)
  const fase = pose.passo;
  partes.patas.forEach((pata, i) => {
    const raspando = i === 0 ? Math.sin(tempo * 16) * 0.5 * pose.avisoInvestida : 0;
    pata.rotation.x = Math.sin(fase + i * 1.4) * 0.45 * pose.corrida + raspando;
    pata.rotation.z = Math.cos(fase + i * 1.4) * 0.15 * pose.corrida * pata.userData.lado;
  });
  partes.cauda.rotation.y = Math.sin(tempo * 2.1) * 0.12;
  partes.cauda.rotation.x = 0.1 * pose.investida;
  // As patinhas da boca nunca param (mais depressa quando ela vai bater)
  partes.patinhasDaBoca.forEach((grupo, i) => {
    const pressa = 1 + Math.min(1, pose.tremor + pose.furia);
    grupo.rotation.set(Math.sin(tempo * 7 * pressa + i * 2.1) * 0.28 - pose.furia * 0.5, 0, Math.sin(tempo * 5.3 * pressa + i * 1.3) * 0.2);
  });
}

// ---------- Extras: o vapor e as estrelinhas da investida, e a chuva de socos ----------

function criarExtrasDaTamarutaca(cena, opcoes) {
  const vapor = new THREE.Mesh(criarGeometriaDaOndaDeChoque(), obterMaterialDaOndaDeChoque());
  vapor.frustumCulled = false; // a curvatura mexe nos pontos
  vapor.renderOrder = 2; // com os tiros, depois das manchas do chão
  vapor.visible = false;
  cena.add(vapor);
  return {
    vapor, forcaDoVapor: 0,
    estrelinhas: criarEstrelinhas(cena, 0, 1, ESTRELINHAS.tamanho, ESTRELAS_DO_NOCAUTE),
    chuva: criarChuvaDeOndas(cena),
  };
}

function esconderExtrasDaTamarutaca({ extras }) {
  extras.forcaDoVapor = 0;
  extras.vapor.visible = false;
  extras.estrelinhas.zerar();
  extras.chuva.esconder();
}

// O vapor abre quando ela arranca, vai com ela e se desfaz quando para. Não machuca: quem bate é o corpo
function atualizarExtrasDaTamarutaca(chefe, segundos) {
  const { extras } = chefe;
  if (chefe.estado.nome === 'furia') extras.chuva.esconder(); // some como os outros tiros, ao mudar de fase
  extras.chuva.atualizar(chefe.contexto, segundos);
  extras.estrelinhas.atualizar(segundos, chefe.estado === ESTADO_ATORDOADA ? ESTRELAS_DO_NOCAUTE : 0);
  if (extras.estrelinhas.grupo.visible) { // em cima da cabeça, que pende para a frente
    chefe.partes.cabeca.getWorldPosition(extras.estrelinhas.grupo.position);
    extras.estrelinhas.grupo.position.y += ESTRELINHAS.altura;
  }
  const sentido = chefe.estado === ESTADO_INVESTIDA ? 1 : -1;
  extras.forcaDoVapor = Math.max(0, Math.min(1, extras.forcaDoVapor + sentido * VAPOR.crescer * segundos));
  extras.vapor.visible = extras.forcaDoVapor > 0;
  if (!extras.vapor.visible) return;
  extras.vapor.position.set(chefe.x + Math.sin(chefe.angulo) * VAPOR.naFrente, VAPOR.altura, chefe.z + Math.cos(chefe.angulo) * VAPOR.naFrente);
  extras.vapor.rotation.y = chefe.angulo;
  extras.vapor.scale.setScalar(VAPOR.tamanho * extras.forcaDoVapor);
}

// ---------- Estados de luta (máquina de estados) ----------

// Rondando: vai até perto do jogador, de frente para ele; depois de uma espera, escolhe um ataque
const ESTADO_RONDANDO = {
  nome: 'rondando',
  entrar(chefe) {
    chefe.dados.espera = sortearEntre(ESPERA_ENTRE_ATAQUES_MINIMA, ESPERA_ENTRE_ATAQUES_MAXIMA);
  },
  atualizar(chefe, segundos) {
    const ateOJogador = medirAteOJogador(chefe);
    virarChefePara(chefe, ateOJogador.angulo, VELOCIDADE_DE_VIRAR, segundos);
    if (obedecerOrdens(chefe)) return;
    const falta = ateOJogador.distancia - DISTANCIA_QUE_ELA_QUER_FICAR;
    if (Math.abs(falta) > 0.3) {
      const sentido = Math.sign(falta);
      andarComChefe(chefe, ateOJogador.direcaoX * sentido, ateOJogador.direcaoZ * sentido, Math.min(Math.abs(falta), VELOCIDADE_ANDANDO * segundos));
      chefe.poseAlvo.corrida = 1;
    }
    chefe.pose.passo += segundos * 9 * (chefe.poseAlvo.corrida || 0.2);
    chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
    if (chefe.tempoNoEstado < chefe.dados.espera) return;
    mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe, ateOJogador.distancia));
  },
};

// Escolhe o próximo ataque pela distância. De perto, sempre o um-dois (versão 1.2.3, pedido do dono); de longe, a investida
// ou os tiros, sem repetir o anterior
function escolherAtaque(chefe, distancia) {
  if (distancia <= DISTANCIA_DE_PERTO) {
    chefe.ultimoAtaque = ESTADO_AVISO_DO_UM_DOIS;
    return chefe.ultimoAtaque;
  }
  const semRepetir = [ESTADO_RAJADA, ESTADO_CHUVA, ESTADO_AVISO_DA_INVESTIDA].filter((estado) => estado !== chefe.ultimoAtaque);
  chefe.ultimoAtaque = semRepetir[Math.floor(Math.random() * semRepetir.length)];
  return chefe.ultimoAtaque;
}

const ESTADO_RECUPERANDO = criarEstadoRecuperando(() => ESTADO_RONDANDO);

// Um-dois: ergue as luvas e balança...
const ESTADO_AVISO_DO_UM_DOIS = {
  nome: 'avisoDoUmDois',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    chefe.poseAlvo.avisoUmDois = 1;
    if (chefe.tempoNoEstado >= AVISO_DO_UM_DOIS) mudarDeEstadoDoChefe(chefe, ESTADO_UM_DOIS);
  },
};
// ...e dá 2 socos rápidos, avançando um pouco em cada um
const ESTADO_UM_DOIS = {
  nome: 'umDois',
  ehFisico: true,
  entrar(chefe) {
    chefe.dados.socosDados = 0;
  },
  atualizar(chefe, segundos) {
    const tempo = chefe.tempoNoEstado;
    const indiceDoSoco = Math.min(1, Math.floor(tempo / TEMPO_DE_CADA_SOCO));
    chefe.poseAlvo[indiceDoSoco === 0 ? 'socoA' : 'socoB'] = 1;
    if (tempo < TEMPO_DE_CADA_SOCO * 2) {
      andarComChefe(chefe, Math.sin(chefe.angulo), Math.cos(chefe.angulo), (AVANCO_EM_CADA_SOCO / TEMPO_DE_CADA_SOCO) * segundos);
    }
    // Cada soco acerta no meio do movimento
    const momentoDoSoco = (chefe.dados.socosDados + 0.5) * TEMPO_DE_CADA_SOCO;
    if (chefe.dados.socosDados < 2 && tempo >= momentoDoSoco) {
      virarRostoNoGolpe(chefe, chefe.dados.socosDados === 0 ? 1 : -1); // a cara acompanha o ombro que vai para a frente
      chefe.dados.socosDados += 1;
      chefe.contexto.efeitos.soco();
      const ateOJogador = medirAteOJogador(chefe);
      const jogador = chefe.contexto.posicaoDoJogador;
      if (ateOJogador.distancia <= ALCANCE_DO_SOCO && medirAnguloForaDaFrente(chefe, jogador.x, jogador.z) <= ANGULO_DO_SOCO) {
        tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DO_SOCO);
      }
    }
    if (tempo >= TEMPO_DE_CADA_SOCO * 2 + 0.15) {
      mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
    }
  },
};

// Investida: abaixa a cabeça e raspa a areia (a direção fica travada no fim do aviso)...
const ESTADO_AVISO_DA_INVESTIDA = {
  nome: 'avisoDaInvestida',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 1.5, segundos);
    chefe.poseAlvo.avisoInvestida = 1;
    chefe.dados.tempoAteAPoeira = (chefe.dados.tempoAteAPoeira ?? 0) - segundos;
    if (chefe.dados.tempoAteAPoeira <= 0) {
      chefe.dados.tempoAteAPoeira = 0.25;
      chefe.contexto.efeitos.poeira(chefe.x - Math.sin(chefe.angulo) * 0.3, 0.1, chefe.z - Math.cos(chefe.angulo) * 0.3, 0.5);
    }
    if (chefe.tempoNoEstado >= AVISO_DA_INVESTIDA) mudarDeEstadoDoChefe(chefe, ESTADO_INVESTIDA);
  },
};
// ...e corre reto, até bater em pedra ou coqueiro, chegar na beira ou acabar a corrida
const ESTADO_INVESTIDA = {
  nome: 'investida',
  ehFisico: true,
  entrar(chefe) {
    chefe.dados.direcaoX = Math.sin(chefe.angulo);
    chefe.dados.direcaoZ = Math.cos(chefe.angulo);
    chefe.dados.jaAcertou = false;
    chefe.dados.tempoAteAPoeira = 0;
  },
  atualizar(chefe, segundos) {
    const dados = chefe.dados;
    chefe.poseAlvo.investida = 1;
    chefe.poseAlvo.corrida = 1;
    chefe.pose.passo += segundos * 22;
    chefe.poseAlvo.passo = chefe.pose.passo;
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DA_INVESTIDA * segundos);
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.08;
      chefe.contexto.efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    const ateOJogador = medirAteOJogador(chefe);
    if (!dados.jaAcertou && ateOJogador.distancia < chefe.raio + 0.6) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DA_INVESTIDA);
    }
    if (passo.bateuEmSolido) {
      const efeitos = chefe.contexto.efeitos;
      efeitos.soco();
      efeitos.tremer(0.35);
      efeitos.ondaNoChao(chefe.x + dados.direcaoX, 0, chefe.z + dados.direcaoZ);
      efeitos.poeira(chefe.x + dados.direcaoX, 0.6, chefe.z + dados.direcaoZ, 1.4);
      mudarDeEstadoDoChefe(chefe, ESTADO_ATORDOADA);
      return;
    }
    if (passo.bateuNaBeira || chefe.tempoNoEstado >= DURACAO_MAXIMA_DA_INVESTIDA) mudarDeEstadoDoChefe(chefe, ESTADO_ATORDOADA);
  },
};
// ...e fica atordoada: cambaleia com estrelinhas na cabeça, sem atacar
const ESTADO_ATORDOADA = {
  nome: 'atordoada',
  tempoReal: true, // não encurta nas fases mais rápidas
  atualizar(chefe) {
    chefe.poseAlvo.tonta = 1;
    if (chefe.tempoNoEstado >= TEMPO_ATORDOADA) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

const ESTADO_RAJADA = criarRajadaDeSocos({ lerProximo: () => ESTADO_RECUPERANDO });
const ESTADO_CHUVA = criarChuvaDeSocos({ lerProximo: () => ESTADO_RECUPERANDO });

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DA_TAMARUTACA = {
  nome: 'TAMARUTACA',
  criarModelo: criarTamarutacaNoJogo,
  posar: posarTamarutaca,
  vestir: vestirTamarutaca,
  criarExtras: criarExtrasDaTamarutaca,
  atualizarExtras: atualizarExtrasDaTamarutaca,
  esconderExtras: esconderExtrasDaTamarutaca,
  estourarExtras: (chefe, estouro) => chefe.extras.chuva.estourar(estouro),
  raio: RAIO_DO_CORPO,
  alturaAMaisDoAlvo: 1.2,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  golpes: [
    { nome: 'Investida', estado: ESTADO_AVISO_DA_INVESTIDA },
    { nome: 'Um-dois', estado: ESTADO_AVISO_DO_UM_DOIS },
    { nome: 'Rajada de socos', estado: ESTADO_RAJADA },
    { nome: 'Chuva de socos', estado: ESTADO_CHUVA },
  ],
  estadoInicialDaLuta: ESTADO_RONDANDO,
  cara: {
    semContorno: true, junta: (partes) => partes.cabeca, giro: 0.95, boca: [0, -0.08, 0.36], galo: { lugar: [0.02, 0.2, 0.06], raio: 0.12 },
  },
  poseZerada: POSE_ZERADA_DA_TAMARUTACA,
};

// Visualizador (index.html?visualizar=tamarutaca): recebe os valores da pose escolhida mais
// fasePasso, corrida e tempoVivo (objeto reaproveitado)
const poseDoVisualizador = { ...POSE_ZERADA_DA_TAMARUTACA };
export function posarTamarutacaNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DA_TAMARUTACA);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  poseDoVisualizador.corrida = valores.corrida || 0;
  posarTamarutaca(partes, poseDoVisualizador, valores.tempoVivo || 0);
  vestirTamarutaca(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
// Todos os avisos e ataques, na ordem da luta
export const POSES_DA_TAMARUTACA_NO_VISUALIZADOR = [
  { nome: 'Guarda', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Aviso: um-dois', valores: { avisoUmDois: 1 } },
  { nome: 'Um-dois: 1º soco', valores: { socoA: 1 } },
  { nome: 'Um-dois: 2º soco', valores: { socoB: 1 } },
  { nome: 'Aviso: investida', valores: { avisoInvestida: 1 } },
  { nome: 'Investida', valores: { investida: 1, corrida: 1 } },
  { nome: 'Atordoada', valores: { tonta: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1, tremor: 1 } },
  { nome: 'Aviso: rajada de socos', valores: { avisoRajada: 1, tremor: 1 } },
  { nome: 'Aviso: chuva de socos', valores: { avisoChuva: 1, tremor: 1 } },
  { nome: 'Chuva de socos', valores: { socoAltoA: 1 } },
];
