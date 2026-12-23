// Tamboril, chefe do Abismo (versão 1.0.47, etapa R12; ROGUELITE.md 4.7).
// Peixe do fundo do mar que é quase só boca: queixo enorme para a frente, dentes de agulha, olhos
// leitosos e uma luz pendurada na testa. Grotesco (seção 4): gengiva solta, pelancas no papo, um peixe
// meio engolido e, como nos tamboris de verdade, peixinhos parasitas grudados na barriga.
// Olhos e dentes têm brilho próprio: são só eles que se veem no escuro (escuridao.js).
// Modelo pintado, sem contorno (MODELAGEM.md 6.1): chefesIlustrados/chefes.js. Olha para +z.
//
// A luta (os tiros são os de projeteis.js e somem quando ele leva um bicho):
// - ISCA: apaga a luz, foge para o escuro e acende de novo, baixinha, da cor dos cogumelos. Chegou
//   perto, ele morde; ninguém foi, ele se irrita e solta um leque de luzes.
// - BOTE: a luz pisca e ele avança reto. Bateu numa planta, a planta acende.
// - RODA DE LUZES: bolinhas brilhantes para todos os lados.
// - APAGÃO (fase 2): a luz do macaquinho encolhe e aparecem 5 luzes em volta. Só uma tem olhos e
//   dentes atrás: é de lá que vem o bote; as falsas estouram em bolinhas.
// - CARROSSEL DE LUZES (fase 3): rodas que giram para um lado e para o outro (golpesDaFaseFinal.js).
// - HORA DE BATER: só quando ele cansa (chefes.js); a luz da testa apaga.
import * as THREE from 'three';
import { criarTamborilNoJogo, criarLuzFalsa, vestirTamboril } from './chefesIlustrados/tamborilNoJogo.js';
import { pedirLuz, pedirApagao } from './escuridao.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { criarEspiraisCruzadas, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarCarrosselDeLuzes } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, andarComChefe, TEMPO_TONTO_DA_BATIDA } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.2;
const RAIO_DO_CORPO = 1.05; // metros
const VELOCIDADE_ANDANDO = 2.4; // m/s
const VELOCIDADE_DE_VIRAR = 3.4; // rad/s
const DISTANCIA_QUE_ELE_QUER_FICAR = 4.2; // metros
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.6; // segundos
const ESPERA_ENTRE_ATAQUES_MAXIMA = 1.1;
const DESCANSO_DEPOIS_DO_ATAQUE = 0.6;
const RAIO_DA_LUZ_DELE = 2.7; // metros
const RAIO_DA_LUZ_FALSA = 1.1; // no Apagão, a dele e as falsas iluminam igual
// Isca
const TEMPO_FUGINDO = 1.3; // no escuro, longe do jogador
const VELOCIDADE_FUGINDO = 5.5;
const DISTANCIA_PARA_ARMAR_A_ISCA = 6.5; // metros: longe assim, já para
const TEMPO_DE_ISCA = 3.2; // esperando alguém chegar perto
const DISTANCIA_DA_ISCA = 3.1; // metros: chegou aqui, ele morde
const AVISO_DA_MORDIDA = 0.45; // os olhos abrem
const VELOCIDADE_DA_MORDIDA = 9;
const DURACAO_DA_MORDIDA = 0.26;
const FORCA_DA_MORDIDA = 0.8;
const LUZES_DO_LEQUE = 5; // ninguém caiu na isca
const VAO_DO_LEQUE = 0.42; // radianos
const VELOCIDADE_DO_LEQUE = 4;
// Bote
const AVISO_DO_BOTE = 0.85;
const AVISO_DO_SEGUNDO_BOTE = 0.5; // fase 2: dois seguidos
const VELOCIDADE_DO_BOTE = 10.5;
const DURACAO_MAXIMA_DO_BOTE = 1.15;
const FORCA_DO_BOTE = 0.85;
// Roda de luzes
const AVISO_DA_RODA = 0.8;
const LUZES_NA_RODA = 9;
const RODAS = 2;
const RODAS_DA_FASE_2 = 3;
const TEMPO_ENTRE_RODAS = 0.88;
const VELOCIDADE_DA_RODA = 3.2;
const CURVA_DA_RODA = 0.35; // fase 2: rad/s, uma roda para cada lado
// Apagão (fase 2)
const CHANCE_DO_APAGAO = 0.45;
const AVISO_DO_APAGAO = 0.9;
const LUZES_DO_APAGAO = 5; // contando com a verdadeira
const TEMPO_MUDANDO_DE_LUGAR = 1.3; // tudo apagado
const TEMPO_COM_AS_LUZES = 2.6; // chegando perto devagar
const TEMPO_PISCANDO = 0.8; // o aviso
const RAIO_DO_APAGAO = 5.4; // metros do jogador
const VELOCIDADE_DAS_LUZES = 0.8;
const VELOCIDADE_NO_ESCURO = 8;
const FORCA_DO_APAGAO = 0.58; // quanto a luz do jogador encolhe
const TIROS_DE_CADA_LUZ_FALSA = 4;
const VELOCIDADE_DAS_LUZES_FALSAS = 2.6;
// Levou um bicho
// ========================================

// ---------- Pose ----------
// passo/corrida: arrastando-se; recuo: puxa o corpo para trás; achatado: rente ao chão; empinado: ergue
// a frente; boca: aberta; apagada: a luz da testa; pisca: a luz pisca; isca: a haste desce à frente;
// olhosFechados; mais as da base (chefes.js).
export const POSE_ZERADA_DO_TAMBORIL = {
  passo: 0, corrida: 0, recuo: 0, achatado: 0, empinado: 0, boca: 0, apagada: 0, pisca: 0, isca: 0, olhosFechados: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
};
const PISCADAS_POR_SEGUNDO = 7;

export function posarTamboril(partes, pose, tempo = 0) {
  const { corpo, mandibula, rabo, haste, acesa, apagada, nadadeiras, palpebras } = partes;
  const respiro = Math.sin(tempo * 2.1);
  const tremida = Math.sin(tempo * 58) * 0.03 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 26) * 0.05 * pose.riso;
  const remada = Math.sin(pose.passo) * pose.corrida;

  corpo.position.y = respiro * 0.015 - pose.achatado * 0.12 + pose.empinado * 0.16 + Math.abs(remada) * 0.07 + risada;
  corpo.position.z = -pose.recuo * 0.4;
  corpo.rotation.set(
    -pose.empinado * 0.34 - pose.furia * 0.28 - pose.provocacao * 0.1 - pose.recuo * 0.1 + pose.achatado * 0.07 + tremida,
    remada * 0.1 + Math.sin(tempo * 11) * 0.3 * pose.tonta,
    remada * 0.08 + tremida + Math.sin(tempo * 7) * 0.1 * pose.tonta,
  );
  rabo.rotation.set(pose.empinado * 0.25 + pose.furia * 0.2, -remada * 0.5 + Math.sin(tempo * 1.9) * 0.14 + Math.sin(tempo * 13) * 0.4 * pose.tonta, 0);
  // A boca nunca fecha de todo: os dentes não deixam
  const abertura = Math.max(pose.boca, pose.furia, pose.riso * (0.4 + 0.25 * Math.sin(tempo * 26)), pose.tonta * 0.6);
  mandibula.rotation.x = 0.14 + 0.03 * respiro + abertura * 0.55;

  // A haste balança atrasada, um pedaço depois do outro; na isca, desce até perto do chão
  haste.forEach((pedaco, i) => {
    const balanco = Math.sin(tempo * 2.3 - i * 0.9) * 0.07 + Math.sin(tempo * 15 - i) * 0.12 * pose.tonta;
    const paraFrente = [0.3, 0.55, 0.6][i] + pose.isca * [0.75, 0.25, 0.3][i] - pose.achatado * 0.25 - pose.recuo * 0.25 + pose.furia * -0.2;
    pedaco.rotation.set(paraFrente + balanco * 0.6 - Math.abs(remada) * 0.05, 0, balanco);
  });
  const estaAcesa = pose.apagada < 0.5 && !(pose.pisca > 0.5 && Math.sin(tempo * PISCADAS_POR_SEGUNDO * Math.PI * 2) < 0);
  acesa.visible = estaAcesa;
  apagada.visible = !estaAcesa;
  for (const palpebra of palpebras) palpebra.visible = pose.olhosFechados > 0.5;

  nadadeiras.forEach((nadadeira, i) => {
    const lado = i === 0 ? -1 : 1;
    const passada = Math.sin(pose.passo + (i ? Math.PI : 0)) * pose.corrida;
    nadadeira.rotation.set(-passada * 0.5 + pose.empinado * 0.3 + pose.furia * 0.3, lado * (pose.achatado * 0.7 - pose.recuo * 0.3) * 0.8, lado * (Math.max(0, passada) * 0.35 + pose.furia * 0.3 + pose.empinado * 0.25 + pose.provocacao * 0.2 * (1 + respiro)));
  });
}

// ---------- As luzes falsas do Apagão ----------

function criarExtrasDoTamboril(cena, opcoes, partes) {
  const falsas = [];
  for (let i = 0; i < LUZES_DO_APAGAO - 1; i++) {
    const { grupo: lampada, acesa, apagada } = criarLuzFalsa(partes); // igualzinha à da testa dele
    lampada.visible = false;
    cena.add(lampada);
    falsas.push({ lampada, acesa, apagada, x: 0, z: 0 });
  }
  return { falsas, estaoAcesas: false, estaoPiscando: false, lugarDaLuz: new THREE.Vector3() };
}
function apagarFalsas(chefe) {
  chefe.extras.estaoAcesas = false;
  for (const { lampada } of chefe.extras.falsas) lampada.visible = false;
}
function esconderExtrasDoTamboril(chefe) {
  apagarFalsas(chefe);
}

// A cada quadro: a luz da testa ilumina o chão, e as falsas flutuam como se houvesse alguém embaixo
function atualizarExtrasDoTamboril(chefe, segundos) {
  const { extras, partes } = chefe;
  if (!chefe.modelo.visible) return;
  if (partes.acesa.visible) {
    partes.lampada.getWorldPosition(extras.lugarDaLuz);
    // Na isca o círculo é pequeno, como o de um cogumelo
    pedirLuz(extras.lugarDaLuz.x, extras.lugarDaLuz.z, extras.estaoAcesas ? RAIO_DA_LUZ_FALSA : RAIO_DA_LUZ_DELE * (1 - 0.45 * chefe.pose.isca), 1 - 0.3 * chefe.pose.isca);
  }
  if (chefe.tempoDeAbertura > 0 || chefe.estado.nome === 'furia') pedirLuz(chefe.x, chefe.z, 3); // tonto ou furioso: ele aparece
  if (!extras.estaoAcesas) return;
  const estaoAcesas = !extras.estaoPiscando || Math.sin(chefe.tempoVivo * PISCADAS_POR_SEGUNDO * Math.PI * 2) >= 0;
  extras.falsas.forEach((falsa, i) => {
    falsa.lampada.position.set(falsa.x + Math.sin(chefe.tempoVivo * 2.3 + i) * 0.08, 1.9 + Math.sin(chefe.tempoVivo * 2.1 + i * 2) * 0.1, falsa.z);
    falsa.lampada.rotation.set(1.2, 0, Math.sin(chefe.tempoVivo * 2.3 + i) * 0.15);
    falsa.acesa.visible = estaoAcesas;
    falsa.apagada.visible = !estaoAcesas;
    if (estaoAcesas) pedirLuz(falsa.x, falsa.z, RAIO_DA_LUZ_FALSA, 0.7);
  });
}

// ---------- Estados de luta (máquina de estados) ----------

const ESTADO_RECUPERANDO = {
  nome: 'recuperando',
  atualizar(chefe) {
    if (chefe.tempoNoEstado >= DESCANSO_DEPOIS_DO_ATAQUE) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

function arrastar(chefe, segundos, ritmo) {
  chefe.poseAlvo.corrida = 1;
  chefe.pose.passo += segundos * ritmo;
  chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
}

// Apresentação: o rosto aparece na luz dele mesma
const ESTADO_APRESENTANDO_TAMBORIL = {
  nome: 'apresentando',
  tempoReal: true,
  atualizar(chefe) {
    chefe.poseAlvo.provocacao = 1;
    chefe.poseAlvo.isca = 0.35;
    chefe.poseAlvo.riso = Math.sin(chefe.tempoNoEstado * 2.2) > 0.3 ? 1 : 0;
    pedirLuz(chefe.modelo.position.x + Math.sin(chefe.angulo), chefe.modelo.position.z + Math.cos(chefe.angulo), 3.4);
  },
};

// Rondando: fica de longe, andando de lado em volta do jogador; depois escolhe um ataque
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
    const andarX = direcaoX * paraPerto + direcaoZ * lado * 0.7;
    const andarZ = direcaoZ * paraPerto - direcaoX * lado * 0.7;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    const passo = andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_ANDANDO * segundos);
    if (passo.bateuNaBeira || passo.bateuEmSolido) chefe.dados.lado = -lado;
    arrastar(chefe, segundos, 8);
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe));
  },
};

// Escolhe o próximo ataque, sem repetir o anterior
function escolherAtaque(chefe) {
  // O golpe que o deixa tonto é com o corpo (versão 1.0.60)
  if (chefe.precisaDeGolpeFisico) {
    chefe.ultimoAtaque = ESTADO_AVISO_DO_BOTE;
    return chefe.ultimoAtaque;
  }
  if (ehHoraDoGolpeFinal(chefe)) {
    chefe.ultimoAtaque = ESTADO_CARROSSEL;
    return ESTADO_CARROSSEL;
  }
  if (chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
    chefe.ultimoAtaque = ESTADO_ESPIRAIS;
    return ESTADO_ESPIRAIS;
  }
  let opcoes = [ESTADO_AVISO_DO_BOTE, ESTADO_AVISO_DO_BOTE, ESTADO_AVISO_DA_RODA, ESTADO_AVISO_DA_RODA, ESTADO_FUGINDO];
  if (chefe.fase >= 2 && Math.random() < CHANCE_DO_APAGAO) opcoes = [ESTADO_AVISO_DO_APAGAO];
  opcoes = opcoes.filter((estado) => estado !== chefe.ultimoAtaque);
  chefe.ultimoAtaque = opcoes.length ? opcoes[Math.floor(Math.random() * opcoes.length)] : ESTADO_AVISO_DA_RODA;
  return chefe.ultimoAtaque;
}

// ----- Bote -----
// A luz pisca, ele recua e abre a boca (mira até o fim do aviso)...
const criarAvisoDoBote = (nome, duracao, botesDepois) => ({
  nome,
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    Object.assign(chefe.poseAlvo, { pisca: 1, recuo: 1, boca: 0.5 });
    if (chefe.tempoNoEstado > duracao * 0.5) chefe.poseAlvo.tremor = 1;
    if (chefe.tempoNoEstado >= duracao) darBote(chefe, chefe.fase >= 2 ? botesDepois : 0);
  },
});
const ESTADO_AVISO_DO_BOTE = criarAvisoDoBote('avisoDoBote', AVISO_DO_BOTE, 1);
const ESTADO_AVISO_DO_SEGUNDO_BOTE = criarAvisoDoBote('avisoDoSegundoBote', AVISO_DO_SEGUNDO_BOTE, 0);
function darBote(chefe, botesDepois) {
  mudarDeEstadoDoChefe(chefe, ESTADO_BOTE);
  chefe.dados.botesDepois = botesDepois;
}
// ...e avança reto. Bateu numa planta, numa pedra ou na beira: para (e a planta acende)
const ESTADO_BOTE = {
  nome: 'bote',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, { direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false, tempoAteAPoeira: 0, botesDepois: 0 });
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    Object.assign(chefe.poseAlvo, { achatado: 1, boca: 1 });
    arrastar(chefe, segundos, 24);
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DO_BOTE * segundos);
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.08;
      contexto.efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.55) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DO_BOTE);
    }
    if (passo.bateuEmSolido) {
      contexto.efeitos.soco();
      contexto.efeitos.tremer(0.25);
      contexto.baterEmSolido(passo.solido, dados.direcaoX, dados.direcaoZ);
    }
    if (passo.bateuEmSolido || passo.bateuNaBeira || chefe.tempoNoEstado >= DURACAO_MAXIMA_DO_BOTE) {
      if (dados.botesDepois > 0) mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_SEGUNDO_BOTE);
      else mudarDeEstadoDoChefe(chefe, passo.bateuEmSolido ? ESTADO_TONTO_DA_BATIDA : ESTADO_TONTO);
    }
  },
};

// ----- Roda de luzes -----
const ESTADO_AVISO_DA_RODA = {
  nome: 'avisoDaRoda',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    Object.assign(chefe.poseAlvo, { empinado: 1, tremor: chefe.tempoNoEstado > AVISO_DA_RODA * 0.5 ? 1 : 0 });
    if (chefe.tempoNoEstado >= AVISO_DA_RODA) mudarDeEstadoDoChefe(chefe, ESTADO_RODA);
  },
};
const ESTADO_RODA = {
  nome: 'roda',
  entrar(chefe) {
    chefe.dados.rodas = 0;
  },
  atualizar(chefe) {
    const { dados, contexto } = chefe;
    const ehFase2 = chefe.fase >= 2;
    const total = ehFase2 ? RODAS_DA_FASE_2 : RODAS;
    Object.assign(chefe.poseAlvo, { achatado: 0.5, boca: 0.7 });
    if (dados.rodas < total && chefe.tempoNoEstado >= dados.rodas * TEMPO_ENTRE_RODAS) {
      const ehPar = dados.rodas % 2 === 0;
      dados.rodas += 1;
      contexto.projeteis.soltarRoda('luzinha', chefe.x, chefe.z, LUZES_NA_RODA, VELOCIDADE_DA_RODA, chefe.angulo + (ehPar ? 0 : Math.PI / LUZES_NA_RODA), 0.8, ehFase2 ? (ehPar ? CURVA_DA_RODA : -CURVA_DA_RODA) : 0);
      contexto.efeitos.projeteis();
      contexto.efeitos.tremer(0.08);
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RODAS) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// ----- Isca -----
// Apaga tudo e foge para o escuro...
const ESTADO_FUGINDO = {
  nome: 'fugindo',
  atualizar(chefe, segundos) {
    const { distancia, direcaoX, direcaoZ } = medirAteOJogador(chefe);
    Object.assign(chefe.poseAlvo, { apagada: 1, olhosFechados: 1 });
    // Para longe do jogador, puxando para o meio da ilha (na beira ele escorrega de lado)
    const { centroDaIlha } = chefe.contexto;
    const andarX = -direcaoX - (chefe.x - centroDaIlha.x) / RAIO_DA_ILHA * 0.8;
    const andarZ = -direcaoZ - (chefe.z - centroDaIlha.z) / RAIO_DA_ILHA * 0.8;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    virarChefePara(chefe, Math.atan2(andarX, andarZ), VELOCIDADE_DE_VIRAR * 2, segundos);
    andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_FUGINDO * segundos);
    arrastar(chefe, segundos, 16);
    if (chefe.tempoNoEstado >= TEMPO_FUGINDO || distancia >= DISTANCIA_PARA_ARMAR_A_ISCA) mudarDeEstadoDoChefe(chefe, ESTADO_ISCA);
  },
};
// ...e espera, de olhos fechados, com a luz baixinha
const ESTADO_ISCA = {
  nome: 'isca',
  atualizar(chefe, segundos) {
    const { distancia, angulo } = medirAteOJogador(chefe);
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR * 0.7, segundos);
    Object.assign(chefe.poseAlvo, { isca: 1, olhosFechados: 1, achatado: 0.6, apagada: chefe.tempoNoEstado < 0.35 ? 1 : 0 });
    if (chefe.tempoNoEstado < 0.5) return;
    if (distancia < DISTANCIA_DA_ISCA) mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DA_MORDIDA);
    else if (chefe.tempoNoEstado >= TEMPO_DE_ISCA) mudarDeEstadoDoChefe(chefe, ESTADO_IRRITADO);
  },
};
// Alguém chegou: os olhos abrem, a boca também...
const ESTADO_AVISO_DA_MORDIDA = {
  nome: 'avisoDaMordida',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    Object.assign(chefe.poseAlvo, { boca: 1, recuo: 1, pisca: 1, tremor: 1 });
    if (chefe.tempoNoEstado >= AVISO_DA_MORDIDA) mudarDeEstadoDoChefe(chefe, ESTADO_MORDIDA);
  },
};
const ESTADO_MORDIDA = {
  nome: 'mordida',
  ehFisico: true,
  entrar(chefe) {
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    chefe.poseAlvo.boca = chefe.tempoNoEstado < DURACAO_DA_MORDIDA * 0.7 ? 1 : 0;
    if (chefe.tempoNoEstado < DURACAO_DA_MORDIDA) {
      andarComChefe(chefe, Math.sin(chefe.angulo), Math.cos(chefe.angulo), VELOCIDADE_DA_MORDIDA * segundos);
      if (!chefe.dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.6) {
        chefe.dados.jaAcertou = true;
        tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DA_MORDIDA);
      }
    } else if (chefe.tempoNoEstado >= DURACAO_DA_MORDIDA + 0.2) mudarDeEstadoDoChefe(chefe, ESTADO_TONTO);
  },
};
// Ninguém caiu: ele se irrita e cospe um leque
const ESTADO_IRRITADO = {
  nome: 'irritado',
  atualizar(chefe, segundos) {
    const { angulo } = medirAteOJogador(chefe);
    if (!chefe.dados.jaCuspiu) virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    Object.assign(chefe.poseAlvo, chefe.tempoNoEstado < 0.55 ? { empinado: 0.7, pisca: 1, tremor: 1 } : { boca: 1 });
    if (chefe.tempoNoEstado >= 0.6 && !chefe.dados.jaCuspiu) {
      chefe.dados.jaCuspiu = true;
      chefe.contexto.projeteis.soltarLeque('luzinha', chefe.x + Math.sin(chefe.angulo) * 1.2, chefe.z + Math.cos(chefe.angulo) * 1.2, chefe.angulo, LUZES_DO_LEQUE, (LUZES_DO_LEQUE - 1) * VAO_DO_LEQUE, VELOCIDADE_DO_LEQUE);
      chefe.contexto.efeitos.cuspe();
    }
    if (chefe.tempoNoEstado >= 1) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// ----- Apagão (fase 2) -----
const ESTADO_AVISO_DO_APAGAO = {
  nome: 'avisoDoApagao',
  entrar(chefe) {
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe) {
    Object.assign(chefe.poseAlvo, { empinado: 1, boca: 1, pisca: 1, tremor: 1 });
    if (chefe.tempoNoEstado >= AVISO_DO_APAGAO) mudarDeEstadoDoChefe(chefe, ESTADO_APAGAO);
  },
};
// Ponto número "lugar" da roda de luzes em volta do jogador, dentro da ilha
const pontoDaRoda = { x: 0, z: 0 };
function acharPontoDaRoda(chefe, lugar) {
  const { posicaoDoJogador, centroDaIlha } = chefe.contexto;
  const angulo = chefe.dados.giro + (lugar / LUZES_DO_APAGAO) * Math.PI * 2;
  pontoDaRoda.x = posicaoDoJogador.x + Math.sin(angulo) * RAIO_DO_APAGAO - centroDaIlha.x;
  pontoDaRoda.z = posicaoDoJogador.z + Math.cos(angulo) * RAIO_DO_APAGAO - centroDaIlha.z;
  const encolher = Math.min(1, (RAIO_DA_ILHA - 1.6) / (Math.hypot(pontoDaRoda.x, pontoDaRoda.z) || 1));
  pontoDaRoda.x = centroDaIlha.x + pontoDaRoda.x * encolher;
  pontoDaRoda.z = centroDaIlha.z + pontoDaRoda.z * encolher;
  return pontoDaRoda;
}
const ESTADO_APAGAO = {
  nome: 'apagao',
  entrar(chefe) {
    // O lugar dele na roda é o 0: num lado sorteado
    Object.assign(chefe.dados, { giro: Math.random() * Math.PI * 2, jaAcendeu: false });
    chefe.contexto.efeitos.risada();
  },
  atualizar(chefe, segundos) {
    const { dados, extras, contexto } = chefe;
    pedirApagao(FORCA_DO_APAGAO);
    const { angulo } = medirAteOJogador(chefe);
    if (chefe.tempoNoEstado < TEMPO_MUDANDO_DE_LUGAR) {
      // Tudo apagado: ele corre até o lugar dele
      Object.assign(chefe.poseAlvo, { apagada: 1, olhosFechados: 1 });
      const { x, z } = acharPontoDaRoda(chefe, 0);
      const distancia = Math.hypot(x - chefe.x, z - chefe.z);
      if (distancia > 0.4) {
        virarChefePara(chefe, Math.atan2(x - chefe.x, z - chefe.z), VELOCIDADE_DE_VIRAR * 3, segundos);
        andarComChefe(chefe, (x - chefe.x) / distancia, (z - chefe.z) / distancia, Math.min(distancia, VELOCIDADE_NO_ESCURO * segundos));
        arrastar(chefe, segundos, 20);
      } else virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR * 3, segundos);
      return;
    }
    if (!dados.jaAcendeu) {
      dados.jaAcendeu = true;
      extras.estaoAcesas = true;
      extras.falsas.forEach((falsa, i) => {
        const { x, z } = acharPontoDaRoda(chefe, i + 1);
        falsa.x = x;
        falsa.z = z;
        falsa.lampada.visible = true;
      });
    }
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    // Todas chegam perto devagar; nele, os olhos e os dentes aparecem no escuro
    const jogador = contexto.posicaoDoJogador;
    for (const falsa of extras.falsas) {
      const distancia = Math.hypot(jogador.x - falsa.x, jogador.z - falsa.z) || 1;
      if (distancia < 2.6) continue;
      falsa.x += ((jogador.x - falsa.x) / distancia) * VELOCIDADE_DAS_LUZES * segundos;
      falsa.z += ((jogador.z - falsa.z) / distancia) * VELOCIDADE_DAS_LUZES * segundos;
    }
    if (medirAteOJogador(chefe).distancia > 3) andarComChefe(chefe, Math.sin(chefe.angulo), Math.cos(chefe.angulo), VELOCIDADE_DAS_LUZES * segundos);
    const estaPiscando = chefe.tempoNoEstado > TEMPO_MUDANDO_DE_LUGAR + TEMPO_COM_AS_LUZES;
    extras.estaoPiscando = estaPiscando;
    Object.assign(chefe.poseAlvo, { boca: estaPiscando ? 0.8 : 0.35, pisca: estaPiscando ? 1 : 0, recuo: estaPiscando ? 1 : 0, tremor: estaPiscando ? 1 : 0 });
    if (chefe.tempoNoEstado < TEMPO_MUDANDO_DE_LUGAR + TEMPO_COM_AS_LUZES + TEMPO_PISCANDO) return;
    // As falsas estouram e a verdadeira dá o bote
    for (const falsa of extras.falsas) {
      contexto.projeteis.soltarRoda('luzinha', falsa.x, falsa.z, TIROS_DE_CADA_LUZ_FALSA, VELOCIDADE_DAS_LUZES_FALSAS, Math.random() * Math.PI * 2, 0.2);
      contexto.efeitos.poeira(falsa.x, 1.2, falsa.z, 0.5);
    }
    contexto.efeitos.projeteis();
    apagarFalsas(chefe);
    darBote(chefe, 0);
  },
};

// A luz apagou: tonto. Também depois do bote (na fase 2, do segundo), da mordida e das espirais (versão 1.0.55)
const criarLuzApagada = (duracao) => criarEstadoTonto({ duracao, posar: { tonta: 1, apagada: 1 }, lerProximo: () => ESTADO_RONDANDO });
const ESTADO_TONTO = criarLuzApagada();
const ESTADO_TONTO_DA_BATIDA = criarLuzApagada(TEMPO_TONTO_DA_BATIDA);

// Espirais cruzadas (fase 2, versão 1.0.50)
const ESTADO_ESPIRAIS = criarEspiraisCruzadas({
  posarAviso: { empinado: 1, pisca: 1 }, posar: { achatado: 0.5, boca: 0.9 }, lerProximo: () => ESTADO_TONTO,
});

// Carrossel de luzes (fase 3, versão 1.0.57): rodas que giram para um lado e para o outro
const ESTADO_CARROSSEL = criarCarrosselDeLuzes({
  posarAviso: { empinado: 1, pisca: 1 }, posar: { empinado: 0.6, boca: 1 }, lerProximo: () => ESTADO_TONTO,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DO_TAMBORIL = {
  nome: 'TAMBORIL',
  ehMasculino: true,
  criarModelo: criarTamborilNoJogo,
  posar: posarTamboril,
  vestir: vestirTamboril,
  criarExtras: criarExtrasDoTamboril,
  atualizarExtras: atualizarExtrasDoTamboril,
  esconderExtras: esconderExtrasDoTamboril,
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.6,
  alturaAMaisDoAlvo: 1.0,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoDaApresentacao: ESTADO_APRESENTANDO_TAMBORIL,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  estadoTonto: ESTADO_TONTO,
  cara: {
    semContorno: true, junta: (partes) => partes.corpo, giro: 0.7, boca: [0, 1.05, 1.5], galo: { lugar: [0.18, 2.0, 0.85], raio: 0.17 },
  },
  poseZerada: POSE_ZERADA_DO_TAMBORIL,
};

// Visualizador (index.html?visualizar=tamboril)
const poseDoVisualizador = { ...POSE_ZERADA_DO_TAMBORIL };
export function posarTamborilNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DO_TAMBORIL);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarTamboril(partes, poseDoVisualizador, valores.tempoVivo || 0);
  vestirTamboril(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DO_TAMBORIL_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1, isca: 0.35 } },
  { nome: 'Aviso: bote', valores: { pisca: 1, recuo: 1, boca: 0.5, tremor: 1 } },
  { nome: 'Bote', valores: { achatado: 1, boca: 1, corrida: 1 } },
  { nome: 'Aviso: roda de luzes', valores: { empinado: 1, tremor: 1 } },
  { nome: 'Isca', valores: { isca: 1, olhosFechados: 1, achatado: 0.6 } },
  { nome: 'Aviso: mordida', valores: { boca: 1, recuo: 1, pisca: 1, tremor: 1 } },
  { nome: 'Aviso: apagão', valores: { empinado: 1, boca: 1, pisca: 1, tremor: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1 } },
  { nome: 'Tonto (luz apagada)', valores: { tonta: 1, apagada: 1 } },
];
