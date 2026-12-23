// Foca-leopardo, chefe da ilha de gelo (versão 1.0.37, etapa R5; ROGUELITE.md 4.6).
// Comprida e pesada, cinza-escura, manchada, com uma bocarra de cobra. Maligna (seção 4): olhos
// pequenos e semicerrados, sobrancelha pesada, dentes demais, cicatrizes e
// um trapo de rede no rabo. Cor forte só nos olhos e na boca.
// Modelo pintado, sem contorno (MODELAGEM.md 6.1): chefesIlustrados/chefes.js. Olha para +z.
//
// A luta (os tiros são os de projeteis.js e somem quando ela leva um bicho):
// - DESLIZE: deita e recua; desliza de barriga e RICOCHETEIA nos blocos e na beira, 2 vezes.
// - MORDIDA: de perto, ergue o pescoço e dá um bote curto.
// - SOPRO DE GELO: enche o peito e sopra rajadas de cacos em leque, uma pelos vãos da outra.
// - RABADA NA NEVE: levanta o rabo e bate: rodas de bolas de neve, que saem fazendo curva.
// - ESTALACTITES (fase 2): urra para o alto; caem onde há sombra e soltam cacos para os lados.
import * as THREE from 'three';
import { criarFocaLeopardoNoJogo, vestirFocaLeopardo } from './chefesIlustrados/focaLeopardoNoJogo.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarChuva, sortearPontoPertoDoJogador } from './chuvaDoChefe.js';
import { criarFlocoDeNeve, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarNevasca } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, andarComChefe } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.25;
const RAIO_DO_CORPO = 0.95; // metros (para golpes e empurrão)
const VELOCIDADE_ANDANDO = 2.7; // metros por segundo
const VELOCIDADE_DE_VIRAR = 3.6; // radianos por segundo
const DISTANCIA_QUE_ELA_QUER_FICAR = 3.4; // metros do jogador
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.45; // segundos
const ESPERA_ENTRE_ATAQUES_MAXIMA = 0.95;
const DESCANSO_DEPOIS_DO_ATAQUE = 0.55;
// Deslize
const AVISO_DO_DESLIZE = 0.8;
const VELOCIDADE_DO_DESLIZE = 9.5; // metros por segundo
const RICOCHETES = 2;
const DURACAO_MAXIMA_DE_CADA_TRECHO = 1.7; // segundos
const FORCA_DO_DESLIZE = 0.8; // de 0 a 1: o quanto o jogador voa
const CACOS_NO_RICOCHETE_DA_FASE_2 = 5;
// Mordida
const DISTANCIA_PARA_MORDER = 4; // metros
const AVISO_DA_MORDIDA = 0.55;
const TEMPO_DO_BOTE = 0.22;
const AVANCO_DO_BOTE = 2.3; // metros
const FRENTE_DA_CABECA = 1.5; // metros do meio do corpo até a boca
const RAIO_DA_MORDIDA = 1.05;
const FORCA_DA_MORDIDA = 0.6;
// Sopro de gelo
const AVISO_DO_SOPRO = 0.75;
const RAJADAS_DO_SOPRO = 3;
const RAJADAS_DO_SOPRO_NA_FASE_2 = 4;
const TEMPO_ENTRE_RAJADAS = 0.58;
const CACOS_POR_RAJADA = 5; // as rajadas pares têm um a menos: saem pelos vãos
const VAO_ENTRE_CACOS = 0.4; // radianos
const VELOCIDADE_DOS_CACOS = 3.7;
// Rabada na neve
const AVISO_DA_RABADA = 0.75;
const RODAS_DE_NEVE = 2;
const RODAS_DE_NEVE_NA_FASE_2 = 3;
const TEMPO_ENTRE_RODAS = 0.88;
const BOLAS_NA_RODA = 8;
const VELOCIDADE_DA_NEVE = 3;
const CURVA_DA_NEVE = 0.28; // radianos por segundo
// Estalactites (fase 2)
const AVISO_DAS_ESTALACTITES = 0.9;
const ESTALACTITES = 9;
const TEMPO_ENTRE_ESTALACTITES = 0.28;
const TEMPO_CAINDO = 1.1; // segundos entre a sombra aparecer e a estalactite bater
const RAIO_DA_ESTALACTITE = 0.8;
const ESPALHAR_DAS_ESTALACTITES = 4;
const CACOS_POR_ESTALACTITE = 3;
const VELOCIDADE_DOS_CACOS_DA_ESTALACTITE = 2.4;
const CHANCE_DO_ATAQUE_DA_FASE_2 = 0.4;
// ========================================

const TAMANHO = 1.2;

// ---------- Pose ----------
// passo/corrida: arrasta-se ondulando; erguido: pescoço para o alto; achatado: de barriga, esticada;
// recuo: puxa o corpo para trás (negativo: joga para a frente); peito: estufado; raboAlto: rabo no ar;
// boca: aberta; urro: cabeça para o céu; mais as da base (chefes.js).
export const POSE_ZERADA_DA_FOCA = {
  passo: 0, corrida: 0, erguido: 0, achatado: 0, recuo: 0, peito: 0, raboAlto: 0, boca: 0, urro: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
};

export function posarFocaLeopardo(partes, pose, tempo = 0) {
  const { corpo, pescoco, mandibula, rabo, nadadeiras } = partes;
  const respiro = Math.sin(tempo * 2.1);
  const tremida = Math.sin(tempo * 58) * 0.03 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 28) * 0.05 * pose.riso;
  const onda = Math.sin(pose.passo) * pose.corrida * (1 - pose.achatado);
  const urro = Math.max(pose.urro, pose.furia);
  const emPe = pose.erguido * 0.5 + urro * 0.6 + pose.provocacao * 0.45 + pose.peito * 0.35;

  const estufado = 1 + pose.peito * 0.14 + respiro * 0.012;
  corpo.scale.set(TAMANHO * estufado, TAMANHO * (1 + pose.peito * 0.08 - pose.achatado * 0.12), TAMANHO * (1 + pose.achatado * 0.06));
  corpo.position.set(0, 0.01 + Math.max(0, onda) * 0.14 + emPe * 0.12 + risada, -pose.recuo * 0.5);
  corpo.rotation.set(-emPe * 0.42 - onda * 0.1 + pose.raboAlto * 0.12 + tremida, Math.sin(tempo * 13) * 0.35 * pose.tonta, tremida + Math.sin(tempo * 7) * 0.05 * pose.provocacao);

  // O pescoço compensa o corpo erguido, para a cara continuar olhando o jogador
  pescoco.rotation.set(
    -pose.erguido * 0.55 + emPe * 0.3 - urro * 0.75 + pose.achatado * 0.12 + onda * 0.16 + respiro * 0.02 - pose.recuo * 0.12,
    Math.sin(tempo * 1.7) * 0.1 * (1 - pose.achatado) + Math.sin(tempo * 15) * 0.4 * pose.tonta,
    Math.sin(tempo * 3.2) * 0.12 * pose.provocacao,
  );
  const abertura = Math.max(pose.boca, urro, pose.riso * (0.45 + 0.25 * Math.sin(tempo * 28)), pose.tonta * 0.7, pose.provocacao * 0.3);
  mandibula.rotation.x = 0.05 + 0.03 * respiro + abertura * 1.02; // abre demais (0,75 até a versão 1.0.44)

  rabo.rotation.set(
    emPe * 0.4 + onda * 0.3 + pose.raboAlto * 0.85 - pose.achatado * 0.04,
    Math.sin(tempo * 1.9) * 0.14 * (1 - pose.achatado) + Math.sin(tempo * 24) * 0.12 * pose.raboAlto + Math.sin(tempo * 17) * 0.45 * pose.tonta,
    0,
  );
  nadadeiras.forEach((nadadeira, i) => {
    const lado = i === 0 ? -1 : 1;
    const remada = Math.sin(pose.passo + 0.8) * pose.corrida * (1 - pose.achatado);
    // Achatada: as nadadeiras coladas no corpo, para trás; estufando: abertas
    nadadeira.rotation.set(remada * 0.25, lado * (0.1 + pose.achatado * 0.95 - remada * 0.35), lado * (Math.max(0, remada) * 0.25 + pose.peito * 0.3 + urro * 0.3 - emPe * 0.12) + Math.sin(tempo * 18) * 0.3 * pose.tonta);
  });
}

// ---------- Estalactites ----------

const criarEstalactite = () => criarPecaPorAneis([
  { y: 0, pontos: [[0, 0]], luz: 1.4 }, { y: 0.7, pontos: anelRedondo(5, 0.17, 0.17), luz: 1.15 }, { y: 1.5, pontos: anelRedondo(5, 0.32, 0.3), luz: 1 }, { y: 1.75, pontos: anelRedondo(5, 0.2, 0.2), luz: 1.3 },
]);
const criarExtrasDaFoca = (cena, opcoes) => ({
  estalactites: criarChuva(cena, opcoes, {
    quantidade: ESTALACTITES, nomeDaPeca: 'foca-estalactite', criarPeca: criarEstalactite, corDaPeca: 0x5cc4f4, brilho: 0x0c4470,
    corDaSombra: 0x1c4a78, raio: RAIO_DA_ESTALACTITE, tempoCaindo: TEMPO_CAINDO, tempoFincada: 0.6,
    aoBater(contexto, x, z) {
      contexto.projeteis.soltarRoda('caco', x, z, CACOS_POR_ESTALACTITE, VELOCIDADE_DOS_CACOS_DA_ESTALACTITE, Math.random() * Math.PI * 2, 0.4);
      contexto.efeitos.espinhos();
    },
  }),
});

// ---------- Estados de luta (máquina de estados) ----------

const ESTADO_RECUPERANDO = {
  nome: 'recuperando',
  atualizar(chefe) {
    if (chefe.tempoNoEstado >= DESCANSO_DEPOIS_DO_ATAQUE) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// Tonta depois do deslize, do sopro (ficou sem ar) e do floco (versão 1.0.55)
const ESTADO_TONTA = criarEstadoTonto({ lerProximo: () => ESTADO_RONDANDO });

// Rondando: ondula em volta do jogador e depois escolhe um ataque
const ESTADO_RONDANDO = {
  nome: 'rondando',
  entrar(chefe) {
    chefe.dados.espera = sortearEntre(ESPERA_ENTRE_ATAQUES_MINIMA, ESPERA_ENTRE_ATAQUES_MAXIMA);
    chefe.dados.lado = Math.random() < 0.5 ? -1 : 1;
  },
  atualizar(chefe, segundos) {
    const { distancia, direcaoX, direcaoZ, angulo } = medirAteOJogador(chefe);
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    const paraPerto = THREE.MathUtils.clamp((distancia - DISTANCIA_QUE_ELA_QUER_FICAR) / 1.5, -1, 1);
    const { lado } = chefe.dados;
    const andarX = direcaoX * paraPerto + direcaoZ * lado * 0.6;
    const andarZ = direcaoZ * paraPerto - direcaoX * lado * 0.6;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    const passo = andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_ANDANDO * segundos);
    if (passo.bateuNaBeira || passo.bateuEmSolido) chefe.dados.lado = -lado;
    chefe.poseAlvo.corrida = 1;
    chefe.pose.passo += segundos * 8;
    chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe, distancia));
  },
};

// Escolhe o próximo ataque, sem repetir o anterior
function escolherAtaque(chefe, distancia) {
  // O golpe que o deixa tonto é com o corpo (versão 1.0.60)
  if (chefe.precisaDeGolpeFisico) {
    chefe.ultimoAtaque = distancia > DISTANCIA_PARA_MORDER ? ESTADO_AVISO_DO_DESLIZE : ESTADO_AVISO_DA_MORDIDA;
    return chefe.ultimoAtaque;
  }
  if (ehHoraDoGolpeFinal(chefe)) {
    chefe.ultimoAtaque = ESTADO_NEVASCA;
    return ESTADO_NEVASCA;
  }
  if (chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
    chefe.ultimoAtaque = ESTADO_FLOCO;
    return ESTADO_FLOCO;
  }
  let opcoes = [ESTADO_AVISO_DO_DESLIZE, ESTADO_AVISO_DO_SOPRO, ESTADO_AVISO_DA_RABADA];
  if (distancia > DISTANCIA_PARA_MORDER) opcoes.push(ESTADO_AVISO_DO_DESLIZE);
  else opcoes.push(ESTADO_AVISO_DA_MORDIDA, ESTADO_AVISO_DA_MORDIDA);
  if (chefe.fase >= 2 && Math.random() < CHANCE_DO_ATAQUE_DA_FASE_2) opcoes = [ESTADO_AVISO_DAS_ESTALACTITES, ESTADO_AVISO_DO_DESLIZE];
  opcoes = opcoes.filter((estado) => estado !== chefe.ultimoAtaque);
  chefe.ultimoAtaque = opcoes[Math.floor(Math.random() * opcoes.length)];
  return chefe.ultimoAtaque;
}

// Aviso genérico: mira o jogador e faz a pose até a hora
const criarEstadoDeAviso = (nome, duracao, lerProximo, posar) => ({
  nome,
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    posar(chefe.poseAlvo);
    if (chefe.tempoNoEstado > duracao * 0.5) chefe.poseAlvo.tremor = 1;
    if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, lerProximo());
  },
});

// Deslize: deita de barriga e puxa o corpo para trás (a direção trava no fim do aviso)...
const ESTADO_AVISO_DO_DESLIZE = criarEstadoDeAviso('avisoDoDeslize', AVISO_DO_DESLIZE, () => ESTADO_DESLIZE, (pose) => {
  pose.achatado = 1;
  pose.recuo = 1;
  pose.boca = 0.4;
});
// ...e dispara. Bateu num bloco ou na beira: volta como bola de bilhar
const ESTADO_DESLIZE = {
  nome: 'deslize',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, { direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false, tempoAteAPoeira: 0, ricochetes: 0, desdeABatida: 0 });
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const { efeitos, projeteis, centroDaIlha } = contexto;
    chefe.poseAlvo.achatado = 1;
    chefe.poseAlvo.boca = 0.8;
    virarChefePara(chefe, Math.atan2(dados.direcaoX, dados.direcaoZ), 16, segundos);
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DO_DESLIZE * segundos);
    dados.desdeABatida += segundos;
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.09;
      efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.55) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DO_DESLIZE);
    }
    if (dados.desdeABatida >= DURACAO_MAXIMA_DE_CADA_TRECHO) {
      mudarDeEstadoDoChefe(chefe, ESTADO_TONTA);
      return;
    }
    if (!passo.bateuEmSolido && !passo.bateuNaBeira) return;
    // Para onde a parede empurra: para fora do bloco, ou para o meio da ilha
    let normalX = passo.bateuEmSolido ? chefe.x - passo.solido.x : centroDaIlha.x - chefe.x;
    let normalZ = passo.bateuEmSolido ? chefe.z - passo.solido.z : centroDaIlha.z - chefe.z;
    const tamanho = Math.hypot(normalX, normalZ) || 1;
    normalX /= tamanho;
    normalZ /= tamanho;
    const contraAParede = dados.direcaoX * normalX + dados.direcaoZ * normalZ;
    if (contraAParede >= -0.05) return; // raspou de lado (ou já está saindo): segue
    efeitos.soco();
    efeitos.tremer(0.25);
    if (chefe.fase >= 2) projeteis.soltarRoda('caco', chefe.x, chefe.z, CACOS_NO_RICOCHETE_DA_FASE_2, VELOCIDADE_DOS_CACOS_DA_ESTALACTITE, Math.random() * Math.PI, 0.8);
    if (dados.ricochetes >= RICOCHETES) {
      mudarDeEstadoDoChefe(chefe, ESTADO_TONTA);
      return;
    }
    dados.ricochetes += 1;
    dados.desdeABatida = 0;
    dados.jaAcertou = false;
    dados.direcaoX -= 2 * contraAParede * normalX;
    dados.direcaoZ -= 2 * contraAParede * normalZ;
  },
};

// Mordida: ergue o pescoço como uma cobra...
const ESTADO_AVISO_DA_MORDIDA = criarEstadoDeAviso('avisoDaMordida', AVISO_DA_MORDIDA, () => ESTADO_MORDIDA, (pose) => {
  pose.erguido = 1;
  pose.recuo = 0.8;
  pose.boca = 0.9;
});
// ...e dá um bote curto para a frente
const ESTADO_MORDIDA = {
  nome: 'mordida',
  ehFisico: true,
  entrar(chefe) {
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const direcaoX = Math.sin(chefe.angulo);
    const direcaoZ = Math.cos(chefe.angulo);
    chefe.poseAlvo.recuo = -1;
    chefe.poseAlvo.boca = chefe.tempoNoEstado < TEMPO_DO_BOTE * 0.7 ? 1 : 0;
    andarComChefe(chefe, direcaoX, direcaoZ, (AVANCO_DO_BOTE / TEMPO_DO_BOTE) * segundos);
    const jogador = chefe.contexto.posicaoDoJogador;
    const longe = Math.hypot(jogador.x - chefe.x - direcaoX * FRENTE_DA_CABECA, jogador.z - chefe.z - direcaoZ * FRENTE_DA_CABECA);
    if (!chefe.dados.jaAcertou && longe < RAIO_DA_MORDIDA) {
      chefe.dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DA_MORDIDA);
    }
    if (chefe.tempoNoEstado >= TEMPO_DO_BOTE) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Sopro: enche o peito...
const ESTADO_AVISO_DO_SOPRO = criarEstadoDeAviso('avisoDoSopro', AVISO_DO_SOPRO, () => ESTADO_SOPRO, (pose) => {
  pose.peito = 1;
  pose.recuo = 0.6;
});
// ...e sopra rajadas de cacos: cada uma sai pelos vãos da anterior
const ESTADO_SOPRO = {
  nome: 'sopro',
  entrar(chefe) {
    chefe.dados.rajadas = 0;
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const total = chefe.fase >= 2 ? RAJADAS_DO_SOPRO_NA_FASE_2 : RAJADAS_DO_SOPRO;
    chefe.poseAlvo.boca = 1;
    chefe.poseAlvo.peito = 1 - chefe.tempoNoEstado / (total * TEMPO_ENTRE_RAJADAS);
    chefe.poseAlvo.recuo = -0.4;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 0.25, segundos);
    if (dados.rajadas < total && chefe.tempoNoEstado >= dados.rajadas * TEMPO_ENTRE_RAJADAS) {
      const quantidade = CACOS_POR_RAJADA - (dados.rajadas % 2);
      dados.rajadas += 1;
      contexto.projeteis.soltarLeque('caco', chefe.x + Math.sin(chefe.angulo) * 1.6, chefe.z + Math.cos(chefe.angulo) * 1.6, chefe.angulo, quantidade, (quantidade - 1) * VAO_ENTRE_CACOS, VELOCIDADE_DOS_CACOS);
      contexto.efeitos.espinhos();
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RAJADAS) mudarDeEstadoDoChefe(chefe, ESTADO_TONTA);
  },
};

// Rabada: levanta o rabo, que treme no ar...
const ESTADO_AVISO_DA_RABADA = criarEstadoDeAviso('avisoDaRabada', AVISO_DA_RABADA, () => ESTADO_RABADA, (pose) => {
  pose.raboAlto = 1;
});
// ...e bate no chão: rodas de bolas de neve, cada uma curvando para um lado
const ESTADO_RABADA = {
  nome: 'rabada',
  entrar(chefe) {
    chefe.dados.rodas = 0;
  },
  atualizar(chefe) {
    const { dados, contexto } = chefe;
    const total = chefe.fase >= 2 ? RODAS_DE_NEVE_NA_FASE_2 : RODAS_DE_NEVE;
    const desdeABatida = chefe.tempoNoEstado - (dados.rodas - 1) * TEMPO_ENTRE_RODAS;
    chefe.poseAlvo.raboAlto = desdeABatida > TEMPO_ENTRE_RODAS * 0.45 && dados.rodas < total ? 1 : -0.15;
    if (dados.rodas < total && chefe.tempoNoEstado >= dados.rodas * TEMPO_ENTRE_RODAS) {
      const giro = chefe.angulo + (dados.rodas % 2) * (Math.PI / BOLAS_NA_RODA);
      const lado = dados.rodas % 2 ? -1 : 1;
      dados.rodas += 1;
      contexto.projeteis.soltarRoda('neve', chefe.x, chefe.z, BOLAS_NA_RODA, VELOCIDADE_DA_NEVE, giro, 0.8, lado * CURVA_DA_NEVE);
      contexto.efeitos.projeteis();
      contexto.efeitos.poeira(chefe.x - Math.sin(chefe.angulo) * 1.8, 0.1, chefe.z - Math.cos(chefe.angulo) * 1.8, 1);
      contexto.efeitos.tremer(0.14);
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RODAS) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Estalactites (fase 2): urra para o alto...
const ESTADO_AVISO_DAS_ESTALACTITES = criarEstadoDeAviso('avisoDasEstalactites', AVISO_DAS_ESTALACTITES, () => ESTADO_ESTALACTITES, (pose) => {
  pose.urro = 1;
});
// ...e o gelo despenca: cada sombra é uma. Uma em cada duas mira o jogador
const ESTADO_ESTALACTITES = {
  nome: 'estalactites',
  entrar(chefe) {
    chefe.dados.soltas = 0;
    chefe.contexto.efeitos.terremoto();
    chefe.contexto.efeitos.tremer(0.3);
  },
  atualizar(chefe) {
    const { dados, extras } = chefe;
    chefe.poseAlvo.urro = 0.6;
    while (dados.soltas < ESTALACTITES && chefe.tempoNoEstado >= dados.soltas * TEMPO_ENTRE_ESTALACTITES) {
      const { x, z } = sortearPontoPertoDoJogador(chefe, dados.soltas % 2 ? ESPALHAR_DAS_ESTALACTITES : 0.2);
      extras.estalactites.soltar(dados.soltas, x, z);
      dados.soltas += 1;
    }
    if (chefe.tempoNoEstado >= ESTALACTITES * TEMPO_ENTRE_ESTALACTITES + 0.5) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// Floco de neve (fase 2, versão 1.0.50)
const ESTADO_FLOCO = criarFlocoDeNeve({
  posarAviso: { peito: 1, urro: 0.6 }, posar: { urro: 1, boca: 1 }, lerProximo: () => ESTADO_TONTA,
});

// Nevasca (fase 3, versão 1.0.57): vento de bolas de neve de um lado só
const ESTADO_NEVASCA = criarNevasca({
  posarAviso: { peito: 1, erguido: 1 }, posar: { urro: 1, boca: 1 }, lerProximo: () => ESTADO_TONTA,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DA_FOCA_LEOPARDO = {
  nome: 'FOCA-LEOPARDO',
  criarModelo: criarFocaLeopardoNoJogo,
  posar: posarFocaLeopardo,
  vestir: vestirFocaLeopardo,
  criarExtras: criarExtrasDaFoca,
  atualizarExtras: (chefe, segundos) => chefe.extras.estalactites.atualizar(chefe.contexto, segundos),
  esconderExtras: (chefe) => chefe.extras.estalactites.esconder(),
  estourarExtras: (chefe, estouro) => chefe.extras.estalactites.estourar(estouro),
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.1,
  alturaAMaisDoAlvo: 0.9,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  estadoTonto: ESTADO_TONTA,
  cara: {
    semContorno: true, junta: (partes) => partes.pescoco, presa: ({ ilustrada }) => ilustrada.olhos[0].g.parent, giro: 0.8, boca: [0, 0.22, 2.0], galo: { lugar: [0.02, 0.38, -0.14], raio: 0.17 },
  },
  poseZerada: POSE_ZERADA_DA_FOCA,
};

// Visualizador (index.html?visualizar=focaLeopardo)
const poseDoVisualizador = { ...POSE_ZERADA_DA_FOCA };
export function posarFocaNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DA_FOCA);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarFocaLeopardo(partes, poseDoVisualizador, valores.tempoVivo || 0);
  vestirFocaLeopardo(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DA_FOCA_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Aviso: deslize', valores: { achatado: 1, recuo: 1, boca: 0.4, tremor: 1 } },
  { nome: 'Deslize', valores: { achatado: 1, boca: 0.8 } },
  { nome: 'Aviso: mordida', valores: { erguido: 1, recuo: 0.8, boca: 0.9, tremor: 1 } },
  { nome: 'Mordida', valores: { recuo: -1, boca: 1 } },
  { nome: 'Aviso: sopro de gelo', valores: { peito: 1, recuo: 0.6, tremor: 1 } },
  { nome: 'Aviso: rabada na neve', valores: { raboAlto: 1, tremor: 1 } },
  { nome: 'Aviso: estalactites', valores: { urro: 1, tremor: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1 } },
  { nome: 'Sem vida', valores: { tonta: 1 } },
];
