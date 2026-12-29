// Tamarutaca, chefe da ilha Tropical (versão 1.0.28, etapa R1; ROGUELITE.md 4.1).
// Camarão boxeador verde-mar, de barriga clara, luvas vermelhas e olhos em talos. Na 2ª fase, o leque das costas abre em
// uma auréola de olhos (versão 1.2.7, pedido do dono: os chefes abissais).
// Modelo: chefesIlustrados/tamarutacaAbissal.js. Olha para +z.
//
// 6 ataques, com aviso pela postura:
// - INVESTIDA (físico, arrancada): abaixa a cabeça e raspa o chão; corre em linha reta, envolvida pela onda de choque
//   como um foguete, até bater em pedra ou coqueiro ou acabar a corrida. Depois fica ATORDOADA: a hora de bater.
// - UM-DOIS (físico, curto alcance): ergue as luvas e balança; 2 socos rápidos para a frente, sem onda.
// - SOCO DE AR e BOLHAS PARADAS; da 2ª fase em diante, também AURÉOLA e ONDAS QUE SE CRUZAM (versão 1.2.12): golpesDaTamarutaca.js.
import * as THREE from 'three';
import { criarTamarutacaAbissal, posarTamarutaca } from './chefesIlustrados/tamarutacaAbissal.js';
import { criarGeometriaDaOndaDeChoque, obterMaterialDaOndaDeChoque } from './ondaDeChoque.js';
import { criarEstrelinhas, ESTRELAS_DO_NOCAUTE } from './estrelinhas.js';
import { criarEfeitosDosMinichefes } from './efeitosDosMinichefes.js';
import { sortearGolpe } from './moldeDosGolpes.js';
import { GOLPE_SOCO_DE_AR, GOLPE_BOLHAS_PARADAS, GOLPE_AUREOLA, GOLPE_ONDAS, estourarBolhasParadas } from './golpesDaTamarutaca.js';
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
const ESTRELINHAS = { altura: 1.05, tamanho: 1.6 }; // altura: metros acima da cabeça
// A onda de choque em volta do corpo, na investida
const VAPOR = { tamanho: 2.9, altura: 1.05, naFrente: 0.75, crescer: 7 }; // crescer: por segundo, de 0 a 1
// O ar que cada soco do um-dois empurra (versão 1.2.12): só enfeite
const AR_DO_SOCO = { adiante: 1.1, deLado: 0.32, altura: 1.05, avanco: 4, dura: 0.28, tamanho: 0.8, cresce: 3 };
const PECAS = { linhas: 16, bolhas: 12, cristais: 84, colunas: 16, vapores: 8 }; // dos golpes (efeitosDosMinichefes.js)
// ========================================

// ---------- Pose ----------
// As ações do corpo, de 0 a 1 (quem as põe no modelo é tamarutacaAbissal.js): provocacao, riso, os avisos, os socos (A: a luva
// do lado -x; B: a do lado +x), investida, furia (o rugido entre as fases) e tonta. Mais: passo (a fase das patas), corrida,
// tremor e transformacao (a cara da 2ª fase, chefes.js)
const ACOES = [
  'provocacao', 'riso', 'avisoUmDois', 'socoA', 'socoB', 'avisoRajada', 'avisoChuva', 'socoAltoA', 'socoAltoB', 'avisoInvestida', 'investida', 'furia', 'tonta',
];
export const POSE_ZERADA_DA_TAMARUTACA = Object.fromEntries([...ACOES, 'passo', 'corrida', 'tremor', 'transformacao'].map((chave) => [chave, 0]));

// ---------- Extras: o vapor e as estrelinhas da investida, e o desenho dos golpes ----------

function criarExtrasDaTamarutaca(cena, opcoes) {
  const vapor = new THREE.Mesh(criarGeometriaDaOndaDeChoque(), obterMaterialDaOndaDeChoque());
  vapor.frustumCulled = false; // a curvatura mexe nos pontos
  vapor.renderOrder = 2; // com os tiros, depois das manchas do chão
  vapor.visible = false;
  cena.add(vapor);
  return {
    vapor, forcaDoVapor: 0,
    estrelinhas: criarEstrelinhas(cena, 0, 1, ESTRELINHAS.tamanho, ESTRELAS_DO_NOCAUTE),
    desenho: criarEfeitosDosMinichefes(cena, opcoes, PECAS),
  };
}

function esconderExtrasDaTamarutaca({ extras }) {
  extras.forcaDoVapor = 0;
  extras.vapor.visible = false;
  extras.estrelinhas.zerar();
  extras.desenho.limpar();
  extras.desenho.tirarDaPlaca();
}

// O vapor abre quando ela arranca, vai com ela e se desfaz quando para. Não machuca: quem bate é o corpo
function atualizarExtrasDaTamarutaca(chefe, segundos) {
  const { extras } = chefe;
  extras.desenho.limpar(); // o golpe deste quadro desenha de novo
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
  chefe.ultimoAtaque = sortearGolpe(chefe, [GOLPE_SOCO_DE_AR, GOLPE_BOLHAS_PARADAS, ESTADO_AVISO_DA_INVESTIDA], [GOLPE_AUREOLA, GOLPE_ONDAS]);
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
    empurrarOAr(chefe, tempo);
    if (tempo >= TEMPO_DE_CADA_SOCO * 2 + 0.15) {
      mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
    }
  },
};

function empurrarOAr({ x, z, angulo, extras: { desenho } }, tempo) {
  for (let soco = 0; soco < 2; soco++) {
    const idade = tempo - (soco + 0.5) * TEMPO_DE_CADA_SOCO;
    if (idade < 0 || idade > AR_DO_SOCO.dura) continue;
    const adiante = AR_DO_SOCO.adiante + idade * AR_DO_SOCO.avanco;
    const deLado = soco === 0 ? -AR_DO_SOCO.deLado : AR_DO_SOCO.deLado;
    desenho.vapor(x + Math.sin(angulo) * adiante + Math.cos(angulo) * deLado, AR_DO_SOCO.altura, z + Math.cos(angulo) * adiante - Math.sin(angulo) * deLado, AR_DO_SOCO.tamanho + idade * AR_DO_SOCO.cresce, angulo);
  }
}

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

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DA_TAMARUTACA = {
  nome: 'TAMARUTACA',
  criarModelo: criarTamarutacaAbissal,
  posar: posarTamarutaca,
  criarExtras: criarExtrasDaTamarutaca,
  atualizarExtras: atualizarExtrasDaTamarutaca,
  esconderExtras: esconderExtrasDaTamarutaca,
  estourarExtras: estourarBolhasParadas,
  raio: RAIO_DO_CORPO,
  alturaAMaisDoAlvo: 1.2,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  golpes: [
    { nome: 'Investida', estado: ESTADO_AVISO_DA_INVESTIDA },
    { nome: 'Um-dois', estado: ESTADO_AVISO_DO_UM_DOIS },
    { nome: 'Soco de ar', estado: GOLPE_SOCO_DE_AR },
    { nome: 'Bolhas paradas', estado: GOLPE_BOLHAS_PARADAS },
    { nome: 'Auréola', estado: GOLPE_AUREOLA },
    { nome: 'Ondas que se cruzam', estado: GOLPE_ONDAS },
  ],
  estadoInicialDaLuta: ESTADO_RONDANDO,
  cara: {
    junta: (partes) => partes.cabeca, olhos: (partes) => partes.olhosVivos, raioDoOlho: 0.16, giro: 0.95, boca: [0, -0.08, 0.4], galo: { lugar: [0.02, 0.36, 0], raio: 0.12 },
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
  { nome: 'Fúria (fase 2)', valores: { furia: 1, tremor: 1, transformacao: 1 } },
  { nome: 'Da 2ª fase em diante', valores: { transformacao: 1 } },
  { nome: 'Aviso: soco de ar', valores: { avisoRajada: 1, tremor: 1 } },
  { nome: 'Aviso: bolhas paradas', valores: { avisoChuva: 1, tremor: 1 } },
  { nome: 'Aviso: ondas que se cruzam', valores: { socoAltoA: 1, socoAltoB: 1, tremor: 1 } },
  { nome: 'Auréola', valores: { furia: 0.45, transformacao: 1 } },
];
