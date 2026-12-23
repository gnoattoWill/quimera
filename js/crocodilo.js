// Crocodilo-marinho, chefe do Mangue (versão 1.0.48, etapa R12, parte 2; ROGUELITE.md 4.8).
// Bicho enorme e velho, cor de lodo. Grotesco (seção 4): cicatrizes,
// cracas, verrugas e papo mole.
// Modelo pintado, sem contorno (MODELAGEM.md 6.1): chefesIlustrados/chefes.js. Olha para +z.
//
// A luta (os tiros são os de projeteis.js e somem quando ele leva um bicho):
// - EMBOSCADA: corre para uma poça e some na lama; numa poça (outra, às vezes) sobem bolhas e dois
//   olhos, e é dali que ele salta com a boca aberta. Na fase 2,
//   três seguidas.
// - RABADA: dá as costas, ergue o rabo e joga lama em leque, um para cada lado.
// - GIRO DA MORTE: rola em linha reta como um parafuso. Bateu num nó de raiz ou numa árvore: cai de
//   barriga para cima, tonto (dano em dobro). É a HORA DE BATER.
// - CHUVA DE LAMA (fase 2): urra para o alto e a lama cai onde há sombra.
// - REDEMOINHO DE LAMA (fase 3): gira no lugar (golpesDaFaseFinal.js).
import * as THREE from 'three';
import { criarCrocodiloNoJogo, vestirCrocodilo } from './chefesIlustrados/crocodiloNoJogo.js';
import { obterMaterial, adicionarPecaComContorno } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { criarChuva, sortearPontoPertoDoJogador } from './chuvaDoChefe.js';
import { criarGeiseresDeLama, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarRedemoinhoDeLama } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, andarComChefe, TEMPO_TONTO_DA_BATIDA } from './chefes.js';
import { virarRostoNoGolpe } from './rostoDoChefe.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.2;
const RAIO_DO_CORPO = 1.1; // metros
const VELOCIDADE_ANDANDO = 2.2; // m/s
const VELOCIDADE_DE_VIRAR = 3; // rad/s
const DISTANCIA_QUE_ELE_QUER_FICAR = 4.4; // metros
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.6; // segundos
const ESPERA_ENTRE_ATAQUES_MAXIMA = 1.1;
const DESCANSO_DEPOIS_DO_ATAQUE = 0.6;
// Emboscada
const VELOCIDADE_ATE_A_POCA = 5.5;
const VELOCIDADE_ATE_A_PROXIMA_POCA = 7.5; // fase 2, entre um salto e outro
const TEMPO_MAXIMO_ATE_A_POCA = 2.2; // segundos: se algo prende o caminho, desiste
const TEMPO_AFUNDANDO = 0.55;
const TEMPO_SUMIDO = 0.6;
const AVISO_DO_SALTO = 1.0; // bolhas e olhos
const AVISO_DO_PROXIMO_SALTO = 0.75; // fase 2
const TEMPO_COM_A_MIRA_PRESA = 0.25; // no fim do aviso ele já não corrige a direção
const EMBOSCADAS_NA_FASE_2 = 3;
const DISTANCIA_MINIMA_DA_POCA = 2.4; // metros do jogador: nunca salta debaixo dele
const DURACAO_DO_SALTO = 0.62;
const ALTURA_DO_SALTO = 1.5; // metros
const SALTO_MAIS_CURTO = 2.5; // metros
const SALTO_MAIS_LONGO = 6.5;
const PASSA_DO_JOGADOR = 0.7;
const FORCA_DO_SALTO = 0.9;
// Rabada
const AVISO_DA_RABADA = 0.85;
const RABADAS = 2;
const RABADAS_DA_FASE_2 = 3;
const TEMPO_DE_CADA_RABADA = 0.55;
const LAMAS_NO_LEQUE = [5, 4, 5]; // o leque par sai pelos vãos do ímpar
const VAO_DO_LEQUE = 0.38; // radianos
const VELOCIDADE_DA_LAMA = 4.2;
const DISTANCIA_DO_RABO = 2.5; // metros atrás do meio dele
const RAIO_DA_RABADA = 1.25;
const FORCA_DA_RABADA = 0.8;
// Giro da morte
const AVISO_DO_GIRO = 0.95;
const VELOCIDADE_DO_GIRO = 8.5;
const VOLTAS_POR_SEGUNDO = 2.2;
const DURACAO_MAXIMA_DO_GIRO = 1.5;
const FORCA_DO_GIRO = 0.9;
// Chuva de lama (fase 2)
const CHANCE_DA_CHUVA = 0.35;
const AVISO_DA_CHUVA = 0.9;
const GOTAS_DE_LAMA = 14;
const TEMPO_ENTRE_GOTAS = 0.13;
const TEMPO_DA_LAMA_CAINDO = 1.25;
const RAIO_DA_GOTA = 0.75; // metros
const ESPALHA_PERTO = 1.4; // metade das gotas mira o jogador
const ESPALHA_LONGE = 6.5;
// Levou um bicho
// Afundado na lama: 1 = sumiu; assim, só os olhos ficam de fora
const SO_OS_OLHOS_DE_FORA = 0.53;
const PROFUNDIDADE = 2.7; // metros
const ALTURA_DO_ACERTO_NA_LAMA = 0.35; // metros: o bicho jogado bate nos olhos
// ========================================

const COR_DA_LAMA = 0x5a4030;
const COR_DA_ONDA = 0xffe2a0;
const TAMANHO = 1.16;

// Cabeça (em volta da junta do pescoço): larga atrás, focinho comprido com a ponta inchada
const LUGAR_DA_CABECA = [0, 0.72, 1.05];

// ---------- Pose ----------
// passo/corrida: andando; recuo; achatado: rente ao chão; empinado: ergue a frente; boca; afundado:
// 0 a 1, dentro da lama; espia: levanta só os olhos; salto: corpo esticado no ar; rabo: de -1 a 1,
// para que lado está; raboErguido; giro: radianos em volta do próprio corpo (não é suavizado durante
// o giro da morte); mais as da base (chefes.js).
export const POSE_ZERADA_DO_CROCODILO = {
  passo: 0, corrida: 0, recuo: 0, achatado: 0, empinado: 0, boca: 0, afundado: 0, espia: 0, salto: 0, rabo: 0, raboErguido: 0, giro: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
};
const DOS_OLHOS_ATE_O_MEIO = 1.4; // metros
const MEIO_DO_CORPO = 0.62 * TAMANHO; // metros: o eixo em que ele rola

export function posarCrocodilo(partes, pose, tempo = 0) {
  const { corpo, cabeca, mandibula, rabo, patas } = partes;
  const respiro = Math.sin(tempo * 1.8);
  const tremida = Math.sin(tempo * 58) * 0.025 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 26) * 0.04 * pose.riso;
  const ginga = Math.sin(pose.passo) * pose.corrida;
  const esperneio = Math.sin(tempo * 14) * pose.tonta;

  const giro = pose.giro + ginga * 0.05 + tremida + esperneio * 0.08;
  // Rola em volta do meio do corpo, e não do chão
  corpo.position.set(
    Math.sin(giro) * MEIO_DO_CORPO,
    MEIO_DO_CORPO * (1 - Math.cos(giro)) + respiro * 0.012 + Math.abs(ginga) * 0.05 + risada + pose.empinado * 0.12 - pose.achatado * 0.08 - pose.afundado * PROFUNDIDADE,
    -pose.recuo * 0.4 - pose.espia * DOS_OLHOS_ATE_O_MEIO, // espreitando, são os olhos que ficam no meio da poça
  );
  corpo.rotation.set(-pose.empinado * 0.3 - pose.furia * 0.24 - pose.recuo * 0.05 - pose.espia * 0.12 - pose.salto * 0.22 + tremida, ginga * 0.12, giro);
  cabeca.position.y = LUGAR_DA_CABECA[1] + pose.espia * 0.25;
  cabeca.rotation.set(-0.04 - pose.boca * 0.22 - pose.provocacao * 0.12 - pose.furia * 0.2 + pose.espia * 0.12 + pose.recuo * 0.06, -ginga * 0.2 + Math.sin(tempo * 0.9) * 0.06 * (1 - pose.espia) + pose.rabo * 0.18, 0);
  const abertura = Math.max(pose.boca, pose.furia, pose.riso * (0.4 + 0.25 * Math.sin(tempo * 26)), pose.tonta * 0.5, pose.provocacao * 0.45);
  mandibula.rotation.x = 0.05 + 0.02 * respiro + abertura * 0.62;

  // O rabo dobra atrasado, um pedaço depois do outro
  rabo.forEach((pedaco, i) => {
    const onda = Math.sin(tempo * 1.7 - i * 0.8) * 0.1 - Math.sin(pose.passo - i * 0.7) * 0.22 * pose.corrida + Math.sin(tempo * 12 - i) * 0.2 * pose.tonta;
    const queda = [-0.13, 0.05, 0.07][i];
    pedaco.rotation.set(queda + pose.raboErguido * [0.42, 0.24, 0.16][i] - pose.salto * 0.12 + pose.empinado * [-0.1, 0.12, 0.12][i], onda - pose.rabo * [0.42, 0.5, 0.5][i], 0);
  });

  patas.forEach((pata, i) => {
    const lado = i % 2 === 0 ? -1 : 1;
    const ehDaFrente = i < 2;
    // Passo cruzado: a da frente de um lado com a de trás do outro
    const fase = pose.passo + ((i === 0 || i === 3) ? 0 : Math.PI);
    const passada = Math.sin(fase) * pose.corrida;
    const aberta = Math.max(pose.achatado, pose.salto) * 0.5;
    pata.rotation.set(-passada * 0.45 + pose.salto * (ehDaFrente ? -0.7 : 0.7) + esperneio * 0.3 * lado, lado * passada * -0.35, lado * (Math.max(0, Math.cos(fase)) * 0.28 * pose.corrida + aberta + (ehDaFrente ? pose.empinado * 0.4 + pose.furia * 0.4 : 0) + pose.tonta * 0.35));
  });
}

// ---------- Bolhas, respingos e chuva de lama ----------

const BOLHAS = 7;
const RESPINGOS = 14;
const TEMPO_DO_RESPINGO = 0.7;
const GRAVIDADE_DO_RESPINGO = 12;
const criarBolha = () => criarPecaPorAneis([{ y: -0.5, pontos: anelRedondo(7, 0.8, 0.8) }, { y: 0, pontos: anelRedondo(7, 1, 1) }, { y: 0.6, pontos: anelRedondo(7, 0.72, 0.72) }, { y: 0.9, pontos: anelRedondo(7, 0.3, 0.3) }]);
const criarGotaDeLama = () => criarPecaPorAneis([{ y: 0, pontos: anelRedondo(7, 0.12, 0.12), luz: 0.8 }, { y: 0.22, pontos: anelRedondo(7, 0.34, 0.34), luz: 1 }, { y: 0.5, pontos: anelRedondo(7, 0.3, 0.3), luz: 1.1 }, { y: 1.15, pontos: [[0, 0]], luz: 1.3 }]);

// Um anel claro que cresce e some na lama, de novo e de novo, em volta dos olhos
function criarOndaNaLama(cena) {
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2), criarMaterialDeMancha(COR_DA_ONDA));
  onda.renderOrder = 1;
  onda.visible = false;
  cena.add(onda);
  return onda;
}

function criarExtrasDoCrocodilo(cena, opcoes) {
  const criarLista = (quantidade, cor, contorno) => Array.from({ length: quantidade }, () => {
    const grupo = new THREE.Group();
    adicionarPecaComContorno(grupo, 'crocodilo-bolha', criarBolha, obterMaterial(cor, opcoes), opcoes, contorno);
    grupo.visible = false;
    cena.add(grupo);
    return { grupo, tempo: 0, x: 0, z: 0, velocidadeX: 0, velocidadeY: 0, velocidadeZ: 0, tamanho: 0 };
  });
  return {
    bolhas: criarLista(BOLHAS, 0x9a7a58, 0.12),
    estaBorbulhando: false,
    onda: criarOndaNaLama(cena),
    respingos: criarLista(RESPINGOS, COR_DA_LAMA, 0.2),
    proximoRespingo: 0,
    chuva: criarChuva(cena, opcoes, {
      quantidade: GOTAS_DE_LAMA, nomeDaPeca: 'crocodilo-gotaDeLama', criarPeca: criarGotaDeLama, corDaPeca: 0xa85f28, brilho: 0x3c1a04,
      corDaSombra: 0x3a2412, raio: RAIO_DA_GOTA, tempoCaindo: TEMPO_DA_LAMA_CAINDO, tempoFincada: 0.35,
      aoBater(contexto) {
        contexto.efeitos.respingo();
      },
    }),
  };
}
function esconderExtrasDoCrocodilo(chefe) {
  const { extras } = chefe;
  extras.estaBorbulhando = false;
  extras.onda.visible = false;
  for (const { grupo } of [...extras.bolhas, ...extras.respingos]) grupo.visible = false;
  extras.chuva.esconder();
}
// Lama voando para os lados: ele entrou ou saiu da poça
function respingarLama(chefe, forca) {
  const { extras } = chefe;
  for (let i = 0; i < RESPINGOS / 2; i++) {
    const respingo = extras.respingos[extras.proximoRespingo];
    extras.proximoRespingo = (extras.proximoRespingo + 1) % RESPINGOS;
    const angulo = (i / (RESPINGOS / 2)) * Math.PI * 2 + Math.random();
    Object.assign(respingo, {
      tempo: TEMPO_DO_RESPINGO, x: chefe.x + Math.sin(angulo) * 0.8, z: chefe.z + Math.cos(angulo) * 0.8,
      velocidadeX: Math.sin(angulo) * 2.6 * forca, velocidadeZ: Math.cos(angulo) * 2.6 * forca, velocidadeY: (3 + Math.random() * 2) * forca, tamanho: 0.12 + Math.random() * 0.12,
    });
    respingo.grupo.position.set(respingo.x, 0.1, respingo.z);
    respingo.grupo.visible = true;
  }
  chefe.contexto.efeitos.respingo(true);
}

function atualizarExtrasDoCrocodilo(chefe, segundos) {
  const { extras } = chefe;
  extras.chuva.atualizar(chefe.contexto, segundos);
  if (!chefe.estaEscondido) extras.estaBorbulhando = false; // um bicho acabou a fase com ele na lama
  extras.onda.visible = extras.estaBorbulhando && chefe.modelo.visible;
  if (extras.onda.visible) {
    const crescendo = (chefe.tempoVivo * 1.6) % 1;
    extras.onda.position.set(chefe.x, 0.09, chefe.z);
    extras.onda.scale.setScalar(0.6 + crescendo * 1.3);
    extras.onda.material.opacity = 0.85 * (1 - crescendo);
  }
  // As bolhas incham e estouram em volta dos olhos, uma depois da outra
  extras.bolhas.forEach((bolha, i) => {
    bolha.grupo.visible = extras.estaBorbulhando && chefe.modelo.visible;
    if (!bolha.grupo.visible) return;
    const fracao = (chefe.tempoVivo * 1.9 + i * 0.37) % 1;
    const angulo = i * 2.4;
    const longe = 0.55 + (i % 3) * 0.28;
    bolha.grupo.position.set(chefe.x + Math.sin(angulo) * longe, 0.04 + fracao * 0.14, chefe.z + Math.cos(angulo) * longe);
    bolha.grupo.scale.setScalar(0.06 + (0.2 + (i % 2) * 0.08) * fracao);
  });
  for (const respingo of extras.respingos) {
    if (!respingo.grupo.visible) continue;
    respingo.tempo -= segundos;
    respingo.velocidadeY -= GRAVIDADE_DO_RESPINGO * segundos;
    const { position } = respingo.grupo;
    position.x += respingo.velocidadeX * segundos;
    position.z += respingo.velocidadeZ * segundos;
    position.y += respingo.velocidadeY * segundos;
    respingo.grupo.scale.setScalar(respingo.tamanho * Math.min(1, Math.max(0.01, respingo.tempo * 4)));
    if (respingo.tempo <= 0 || position.y < -0.2) respingo.grupo.visible = false;
  }
}

// ---------- Estados de luta (máquina de estados) ----------

const ESTADO_RECUPERANDO = {
  nome: 'recuperando',
  atualizar(chefe) {
    if (chefe.tempoNoEstado >= DESCANSO_DEPOIS_DO_ATAQUE) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};
// Um valor de pose que o estado manda na hora, sem suavizar
function fixarPose(chefe, nome, valor) {
  chefe.pose[nome] = valor;
  chefe.poseAlvo[nome] = valor;
}
function andarComAsPatas(chefe, segundos, ritmo) {
  chefe.poseAlvo.corrida = 1;
  fixarPose(chefe, 'passo', chefe.pose.passo + segundos * ritmo);
}

const ESTADO_RONDANDO = {
  nome: 'rondando',
  entrar(chefe) {
    chefe.dados.espera = sortearEntre(ESPERA_ENTRE_ATAQUES_MINIMA, ESPERA_ENTRE_ATAQUES_MAXIMA);
    chefe.dados.lado = Math.random() < 0.5 ? -1 : 1;
  },
  atualizar(chefe, segundos) {
    const { distancia, direcaoX, direcaoZ, angulo } = medirAteOJogador(chefe);
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    const paraPerto = THREE.MathUtils.clamp((distancia - DISTANCIA_QUE_ELE_QUER_FICAR) / 1.5, -1, 1);
    const { lado } = chefe.dados;
    const andarX = direcaoX * paraPerto + direcaoZ * lado * 0.6;
    const andarZ = direcaoZ * paraPerto - direcaoX * lado * 0.6;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    const passo = andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_ANDANDO * segundos);
    if (passo.bateuNaBeira || passo.bateuEmSolido) chefe.dados.lado = -lado;
    andarComAsPatas(chefe, segundos, 6);
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe));
  },
};

// Escolhe o próximo ataque, sem repetir o anterior
function escolherAtaque(chefe) {
  // O golpe que o deixa tonto é com o corpo (versão 1.0.60)
  if (chefe.precisaDeGolpeFisico) {
    chefe.ultimoAtaque = Math.random() < 0.5 ? ESTADO_INDO_PARA_A_POCA : ESTADO_AVISO_DO_GIRO;
    return chefe.ultimoAtaque;
  }
  if (ehHoraDoGolpeFinal(chefe)) {
    chefe.ultimoAtaque = ESTADO_REDEMOINHO;
    return ESTADO_REDEMOINHO;
  }
  if (chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
    chefe.ultimoAtaque = ESTADO_GEISERES;
    return ESTADO_GEISERES;
  }
  let opcoes = [ESTADO_INDO_PARA_A_POCA, ESTADO_INDO_PARA_A_POCA, ESTADO_AVISO_DA_RABADA, ESTADO_AVISO_DO_GIRO];
  if (chefe.fase >= 2 && Math.random() < CHANCE_DA_CHUVA) opcoes = [ESTADO_AVISO_DA_CHUVA];
  opcoes = opcoes.filter((estado) => estado !== chefe.ultimoAtaque);
  chefe.ultimoAtaque = opcoes.length ? opcoes[Math.floor(Math.random() * opcoes.length)] : ESTADO_AVISO_DA_RABADA;
  return chefe.ultimoAtaque;
}

// ----- Emboscada -----
const medirAteAPoca = (poca, ponto) => Math.hypot(poca.x - ponto.x, poca.z - ponto.z);
function definirEscondido(chefe, estaEscondido) {
  chefe.estaEscondido = estaEscondido;
  chefe.podeSerAcertado = !estaEscondido;
}
// Vai até a poça mais perto dele...
const ESTADO_INDO_PARA_A_POCA = {
  nome: 'indoParaAPoca',
  entrar(chefe) {
    chefe.dados.poca = chefe.contexto.pocas.reduce((melhor, poca) => (!melhor || medirAteAPoca(poca, chefe) < medirAteAPoca(melhor, chefe) ? poca : melhor), null);
    chefe.dados.emboscadasQueFaltam = chefe.fase >= 2 && !chefe.precisaDeGolpeFisico ? EMBOSCADAS_NA_FASE_2 : 1; // uma só antes de ficar tonto (três demoram)
    chefe.dados.ehAPrimeira = true;
  },
  atualizar(chefe, segundos) {
    const { dados } = chefe;
    if (!dados.poca) {
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DA_RABADA);
      return;
    }
    const distancia = medirAteAPoca(dados.poca, chefe);
    if (distancia < 0.5) {
      const { emboscadasQueFaltam } = dados;
      mudarDeEstadoDoChefe(chefe, ESTADO_AFUNDANDO);
      chefe.dados.emboscadasQueFaltam = emboscadasQueFaltam;
      return;
    }
    if (chefe.tempoNoEstado > TEMPO_MAXIMO_ATE_A_POCA) {
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_GIRO);
      return;
    }
    const direcaoX = (dados.poca.x - chefe.x) / distancia;
    const direcaoZ = (dados.poca.z - chefe.z) / distancia;
    virarChefePara(chefe, Math.atan2(direcaoX, direcaoZ), VELOCIDADE_DE_VIRAR * 2.5, segundos);
    const passo = andarComChefe(chefe, direcaoX, direcaoZ, Math.min(distancia, (dados.ehAPrimeira ? VELOCIDADE_ATE_A_POCA : VELOCIDADE_ATE_A_PROXIMA_POCA) * segundos));
    if (passo.bateuEmSolido) andarComChefe(chefe, direcaoZ, -direcaoX, 2.5 * segundos); // dá a volta no nó
    andarComAsPatas(chefe, segundos, 15);
    chefe.poseAlvo.achatado = 0.5;
  },
};
// ...some nela...
const ESTADO_AFUNDANDO = {
  nome: 'afundando',
  entrar(chefe) {
    respingarLama(chefe, 0.8);
  },
  atualizar(chefe) {
    fixarPose(chefe, 'afundado', Math.min(1, (chefe.tempoNoEstado / TEMPO_AFUNDANDO) ** 1.4));
    if (chefe.tempoNoEstado < TEMPO_AFUNDANDO) return;
    const { emboscadasQueFaltam } = chefe.dados;
    definirEscondido(chefe, true);
    mudarDeEstadoDoChefe(chefe, ESTADO_ESPREITANDO);
    chefe.dados.emboscadasQueFaltam = emboscadasQueFaltam;
  },
};
// Uma das 3 poças mais perto do jogador, mas não a que está embaixo dele
function sortearPoca(chefe) {
  const { pocas, posicaoDoJogador } = chefe.contexto;
  const candidatas = pocas.filter((poca) => medirAteAPoca(poca, posicaoDoJogador) >= DISTANCIA_MINIMA_DA_POCA)
    .sort((a, b) => medirAteAPoca(a, posicaoDoJogador) - medirAteAPoca(b, posicaoDoJogador));
  return candidatas[Math.floor(Math.random() * Math.min(3, candidatas.length))] || pocas[0];
}
// ...e espreita: primeiro nada, depois bolhas e dois olhos no lugar de onde ele vai saltar
const ESTADO_ESPREITANDO = {
  nome: 'espreitando',
  entrar(chefe) {
    chefe.dados.aviso = chefe.fase >= 2 ? AVISO_DO_PROXIMO_SALTO : AVISO_DO_SALTO;
  },
  atualizar(chefe, segundos) {
    const { dados, extras, contexto } = chefe;
    if (chefe.tempoNoEstado < TEMPO_SUMIDO) {
      fixarPose(chefe, 'afundado', 1);
      return;
    }
    if (!dados.jaEscolheu) {
      dados.jaEscolheu = true;
      const { x, z } = sortearPoca(chefe);
      chefe.x = x;
      chefe.z = z;
      chefe.angulo = medirAteOJogador(chefe).angulo;
      extras.estaBorbulhando = true;
      contexto.efeitos.ronco();
    }
    const tempoDoAviso = chefe.tempoNoEstado - TEMPO_SUMIDO;
    if (tempoDoAviso < dados.aviso - TEMPO_COM_A_MIRA_PRESA) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 1.5, segundos);
    else chefe.poseAlvo.tremor = 1;
    chefe.poseAlvo.espia = 1;
    fixarPose(chefe, 'afundado', THREE.MathUtils.lerp(1, SO_OS_OLHOS_DE_FORA, Math.min(1, tempoDoAviso / 0.3)));
    if (tempoDoAviso < dados.aviso) return;
    const { emboscadasQueFaltam } = dados;
    mudarDeEstadoDoChefe(chefe, ESTADO_SALTO);
    chefe.dados.emboscadasQueFaltam = emboscadasQueFaltam;
  },
};
const ESTADO_SALTO = {
  nome: 'salto',
  ehFisico: true,
  entrar(chefe) {
    const { distancia } = medirAteOJogador(chefe);
    Object.assign(chefe.dados, {
      direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false,
      velocidade: THREE.MathUtils.clamp(distancia + PASSA_DO_JOGADOR, SALTO_MAIS_CURTO, SALTO_MAIS_LONGO) / DURACAO_DO_SALTO,
    });
    chefe.extras.estaBorbulhando = false;
    definirEscondido(chefe, false);
    respingarLama(chefe, 1.3);
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const fracao = Math.min(1, chefe.tempoNoEstado / DURACAO_DO_SALTO);
    fixarPose(chefe, 'afundado', SO_OS_OLHOS_DE_FORA * Math.max(0, 1 - fracao * 5));
    chefe.poseAlvo.salto = fracao < 0.75 ? 1 : 0;
    chefe.poseAlvo.boca = 1;
    andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, dados.velocidade * segundos);
    chefe.y += 4 * ALTURA_DO_SALTO * fracao * (1 - fracao);
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.6) {
      dados.jaAcertou = tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DO_SALTO);
    }
    if (fracao < 1) return;
    contexto.efeitos.soco();
    contexto.efeitos.tremer(0.25);
    contexto.efeitos.poeira(chefe.x, 0.1, chefe.z, 0.9);
    const faltam = dados.emboscadasQueFaltam - 1;
    mudarDeEstadoDoChefe(chefe, faltam > 0 ? ESTADO_INDO_PARA_A_POCA : ESTADO_TONTO);
    if (faltam > 0) Object.assign(chefe.dados, { emboscadasQueFaltam: faltam, ehAPrimeira: false });
  },
};

// ----- Rabada -----
// Dá as costas para o jogador e ergue o rabo...
const ESTADO_AVISO_DA_RABADA = {
  nome: 'avisoDaRabada',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo + Math.PI, VELOCIDADE_DE_VIRAR * 2.2, segundos);
    Object.assign(chefe.poseAlvo, { raboErguido: 1, rabo: -1, tremor: chefe.tempoNoEstado > AVISO_DA_RABADA * 0.5 ? 1 : 0 });
    if (chefe.tempoNoEstado >= AVISO_DA_RABADA) mudarDeEstadoDoChefe(chefe, ESTADO_RABADA);
  },
};
// ...e chicoteia de um lado para o outro, jogando lama
const ESTADO_RABADA = {
  nome: 'rabada',
  entrar(chefe) {
    chefe.dados.rabadas = 0;
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const total = chefe.fase >= 2 ? RABADAS_DA_FASE_2 : RABADAS;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo + Math.PI, VELOCIDADE_DE_VIRAR * 0.6, segundos);
    const raboX = chefe.x - Math.sin(chefe.angulo) * DISTANCIA_DO_RABO;
    const raboZ = chefe.z - Math.cos(chefe.angulo) * DISTANCIA_DO_RABO;
    if (dados.rabadas < total && chefe.tempoNoEstado >= dados.rabadas * TEMPO_DE_CADA_RABADA) {
      const quantidade = LAMAS_NO_LEQUE[dados.rabadas % LAMAS_NO_LEQUE.length];
      dados.rabadas += 1;
      dados.jaAcertou = false;
      contexto.projeteis.soltarLeque('lama', raboX, raboZ, chefe.angulo + Math.PI, quantidade, (quantidade - 1) * VAO_DO_LEQUE, VELOCIDADE_DA_LAMA);
      virarRostoNoGolpe(chefe, dados.rabadas % 2 ? 1 : -1); // a cara vai com o rabo
      contexto.efeitos.projeteis();
      contexto.efeitos.soco();
      contexto.efeitos.poeira(raboX, 0.2, raboZ, 0.7);
      contexto.efeitos.tremer(0.1);
    }
    Object.assign(chefe.poseAlvo, { raboErguido: 0.35, rabo: dados.rabadas % 2 ? 1 : -1 });
    const jogador = contexto.posicaoDoJogador;
    const estaVarrendo = chefe.tempoNoEstado - (dados.rabadas - 1) * TEMPO_DE_CADA_RABADA < 0.25;
    if (estaVarrendo && !dados.jaAcertou && Math.hypot(jogador.x - raboX, jogador.z - raboZ) < RAIO_DA_RABADA) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DA_RABADA);
    }
    if (chefe.tempoNoEstado >= total * TEMPO_DE_CADA_RABADA) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// ----- Giro da morte -----
// Abre a boca, encolhe e balança de um lado para o outro (mira até quase o fim)...
const ESTADO_AVISO_DO_GIRO = {
  nome: 'avisoDoGiro',
  atualizar(chefe, segundos) {
    if (chefe.tempoNoEstado < AVISO_DO_GIRO - TEMPO_COM_A_MIRA_PRESA) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 1.4, segundos);
    Object.assign(chefe.poseAlvo, { boca: 1, recuo: 1, achatado: 1, tremor: 1, giro: Math.sin(chefe.tempoNoEstado * 13) * 0.5 });
    if (chefe.tempoNoEstado >= AVISO_DO_GIRO) mudarDeEstadoDoChefe(chefe, ESTADO_GIRO);
  },
};
// ...e vai reto, rolando
const ESTADO_GIRO = {
  nome: 'giro',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, { direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false, tempoAteAPoeira: 0 });
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    fixarPose(chefe, 'giro', chefe.pose.giro + VOLTAS_POR_SEGUNDO * Math.PI * 2 * segundos);
    Object.assign(chefe.poseAlvo, { salto: 0.7, boca: 0.4 });
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DO_GIRO * segundos);
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.08;
      contexto.efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.55) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DO_GIRO);
    }
    const acabou = passo.bateuEmSolido || passo.bateuNaBeira || chefe.tempoNoEstado >= DURACAO_MAXIMA_DO_GIRO;
    if (!acabou) return;
    const bateuEmSolido = passo.bateuEmSolido;
    pararDeGirar(chefe);
    if (bateuEmSolido) {
      contexto.efeitos.terremoto();
      contexto.efeitos.tremer(0.35);
    }
    mudarDeEstadoDoChefe(chefe, bateuEmSolido ? ESTADO_TONTO_DA_BATIDA : ESTADO_TONTO);
  },
};
// Esquece as voltas inteiras: a pose volta ao normal pelo caminho mais curto
function pararDeGirar(chefe) {
  chefe.pose.giro = Math.atan2(Math.sin(chefe.pose.giro), Math.cos(chefe.pose.giro));
}
// Bateu a cabeça: de barriga para cima, esperneando
const ESTADO_TONTO_DA_BATIDA = criarEstadoTonto({
  duracao: TEMPO_TONTO_DA_BATIDA,
  posar(chefe) {
    const deCostas = chefe.pose.giro < 0 ? -Math.PI : Math.PI;
    Object.assign(chefe.poseAlvo, { tonta: 1, giro: chefe.tempoNoEstado < TEMPO_TONTO_DA_BATIDA - 0.25 ? deCostas : 0 });
  },
  lerProximo: () => ESTADO_RONDANDO,
});
// Depois do giro sem bater em nada, do último salto da emboscada e dos gêiseres (versão 1.0.55)
const ESTADO_TONTO = criarEstadoTonto({ lerProximo: () => ESTADO_RONDANDO });

// ----- Chuva de lama (fase 2) -----
const ESTADO_AVISO_DA_CHUVA = {
  nome: 'avisoDaChuva',
  entrar(chefe) {
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe) {
    Object.assign(chefe.poseAlvo, { empinado: 1, boca: 1, tremor: 1, raboErguido: 0.6 });
    if (chefe.tempoNoEstado >= AVISO_DA_CHUVA) mudarDeEstadoDoChefe(chefe, ESTADO_CHUVA);
  },
};
const ESTADO_CHUVA = {
  nome: 'chuva',
  entrar(chefe) {
    chefe.dados.gotas = 0;
    respingarLama(chefe, 1.5);
  },
  atualizar(chefe, segundos) {
    const { dados, extras } = chefe;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 0.5, segundos);
    Object.assign(chefe.poseAlvo, { empinado: 0.6, boca: 0.8, rabo: Math.sin(chefe.tempoNoEstado * 9), raboErguido: 0.8 });
    while (dados.gotas < GOTAS_DE_LAMA && chefe.tempoNoEstado >= dados.gotas * TEMPO_ENTRE_GOTAS) {
      const { x, z } = sortearPontoPertoDoJogador(chefe, dados.gotas % 2 ? ESPALHA_LONGE : ESPALHA_PERTO);
      extras.chuva.soltar(dados.gotas, x, z);
      dados.gotas += 1;
    }
    if (chefe.tempoNoEstado >= GOTAS_DE_LAMA * TEMPO_ENTRE_GOTAS + 0.4) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Gêiseres de lama (fase 2, versão 1.0.50): as poças estouram uma depois da outra
const ESTADO_GEISERES = criarGeiseresDeLama({
  posarAviso: { empinado: 1, raboErguido: 1 }, posar: { achatado: 1, raboErguido: 0.3, boca: 0.6 }, lerProximo: () => ESTADO_TONTO,
});

// Redemoinho de lama (fase 3, versão 1.0.57): gira no lugar e, no meio, volta para o outro lado
const ESTADO_REDEMOINHO = criarRedemoinhoDeLama({
  posarAviso: { achatado: 1, recuo: 1, raboErguido: 1 }, posar: { achatado: 0.6, boca: 1, raboErguido: 0.4, rabo: 1 }, lerProximo: () => ESTADO_TONTO,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DO_CROCODILO = {
  nome: 'CROCODILO-MARINHO',
  ehMasculino: true,
  criarModelo: criarCrocodiloNoJogo,
  posar: posarCrocodilo,
  vestir: vestirCrocodilo,
  criarExtras: criarExtrasDoCrocodilo,
  atualizarExtras: atualizarExtrasDoCrocodilo,
  esconderExtras: esconderExtrasDoCrocodilo,
  estourarExtras: (chefe, estouro) => chefe.extras.chuva.estourar(estouro),
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.2,
  alturaAMaisDoAlvo: 0.6,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  // Quando os olhos aparecem, a câmera enquadra ele e o jogador (e não o bicho da mira)
  mostrarEscondido: (chefe) => chefe.extras.estaBorbulhando,
  // ...e um bicho jogado o acerta ali mesmo, na lama (versão 1.0.71)
  podeLevarBichoEscondido: (chefe) => chefe.extras.estaBorbulhando,
  alturaDoAcertoEscondido: ALTURA_DO_ACERTO_NA_LAMA,
  estadoTonto: ESTADO_TONTO,
  cara: {
    semContorno: true, junta: (partes) => partes.cabeca, presa: ({ ilustrada }) => ilustrada.olhos[0].g.parent, giro: 0.8, boca: [0, 0, 1.9], galo: { lugar: [0, 0.4, -0.12], raio: 0.14 },
  },
  poseZerada: POSE_ZERADA_DO_CROCODILO,
};

// Visualizador (index.html?visualizar=crocodilo)
const poseDoVisualizador = { ...POSE_ZERADA_DO_CROCODILO };
export function posarCrocodiloNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DO_CROCODILO);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarCrocodilo(partes, poseDoVisualizador, valores.tempoVivo || 0);
  vestirCrocodilo(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DO_CROCODILO_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Emboscada: só os olhos', valores: { afundado: SO_OS_OLHOS_DE_FORA, espia: 1 } },
  { nome: 'Salto da emboscada', valores: { salto: 1, boca: 1 } },
  { nome: 'Aviso: rabada', valores: { raboErguido: 1, rabo: -1, tremor: 1 } },
  { nome: 'Rabada', valores: { raboErguido: 0.35, rabo: 1 } },
  { nome: 'Aviso: giro da morte', valores: { boca: 1, recuo: 1, achatado: 1, tremor: 1, giro: 0.4 } },
  { nome: 'Aviso: chuva de lama', valores: { empinado: 1, boca: 1, tremor: 1, raboErguido: 0.6 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1 } },
  { nome: 'Tonto (de barriga para cima)', valores: { tonta: 1, giro: Math.PI } },
];
