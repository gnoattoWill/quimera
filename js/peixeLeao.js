// Peixe-leão, chefe do Recife de coral (versão 1.0.36, etapa R4; ROGUELITE.md 4.5).
// Peixe grande, listrado, escuro e sujo, com um leque de espinhos venenosos nas costas. Maligno
// (seção 4): olhos pequenos e semicerrados, sobrancelha pesada, queixo para fora com dentes demais,
// cicatrizes e um trapo de rede. Cor forte só nos olhos e na boca.
// Fora d'água ele se arrasta: o corpo rente à areia, apoiado nas duas nadadeiras abertas.
// Modelo pintado, sem contorno (MODELAGEM.md 6.1): chefesIlustrados/chefes.js. Olha para +z.
//
// A luta (o chefe de "chuva de tiros"; os tiros são os de projeteis.js e somem quando ele leva um bicho):
// - LEQUE: abre os espinhos e solta 5 em leque; a rajada seguinte vem pelos vãos da primeira.
//   Passa-se entre eles, ou se esconde atrás de um coral, que quebra.
// - RODA: encolhe e solta espinhos para todos os lados, duas vezes.
// - INVESTIDA: nada em linha reta e quebra os corais do caminho.
// - VENENO: cospe 3 bolotas; onde caem fica uma mancha roxa que machuca por alguns segundos.
// - CHUVA DE ESPINHOS (fase 2): atira para o alto; as sombras no chão mostram onde caem.
// - ESPIRAL (fase 2): gira no lugar soltando 3 braços de espinhos; anda-se junto com o vão.
import * as THREE from 'three';
import { criarPeixeLeaoNoJogo, vestirPeixeLeao } from './chefesIlustrados/peixeLeaoNoJogo.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { criarChuva, sortearPontoPertoDoJogador } from './chuvaDoChefe.js';
import { criarAnelQueFecha, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarJaulaDeEspinhos } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, andarComChefe, TEMPO_TONTO_DA_BATIDA } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.2;
const RAIO_DO_CORPO = 0.95;
// Rondando
const VELOCIDADE_ANDANDO = 2.6; // m/s
const VELOCIDADE_DE_VIRAR = 3.6; // rad/s
const DISTANCIA_QUE_ELE_QUER_FICAR = 4.6; // metros: é um chefe de longe
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.55;
const ESPERA_ENTRE_ATAQUES_MAXIMA = 1.0;
const DESCANSO_DEPOIS_DO_ATAQUE = 0.55;
// Leque
const AVISO_DO_LEQUE = 0.8;
const ESPINHOS_NO_LEQUE = 5;
const ESPINHOS_NO_LEQUE_DA_FASE_2 = 6;
const VAO_DO_LEQUE = 0.43; // radianos entre um espinho e o outro
const RAJADAS_DO_LEQUE = 2;
const RAJADAS_DO_LEQUE_DA_FASE_2 = 3;
const TEMPO_ENTRE_RAJADAS = 0.68;
const VELOCIDADE_DO_LEQUE = 4.2; // m/s
// Roda
const AVISO_DA_RODA = 0.75;
const ESPINHOS_NA_RODA = 9;
const RODAS = 2;
const RODAS_DA_FASE_2 = 3;
const TEMPO_ENTRE_RODAS = 0.82;
const VELOCIDADE_DA_RODA = 3.3;
// Investida
const AVISO_DA_INVESTIDA = 0.7;
const VELOCIDADE_DA_INVESTIDA = 10; // m/s
const DURACAO_MAXIMA_DA_INVESTIDA = 1.3;
const FORCA_DA_INVESTIDA = 0.8;
const TEMPO_ENTRE_ESPINHOS_NA_INVESTIDA = 0.23; // fase 2: solta espinhos para os lados
const VELOCIDADE_DOS_ESPINHOS_DA_INVESTIDA = 2.4;
// Veneno
const AVISO_DO_VENENO = 0.6;
const BOLOTAS_DE_VENENO = 3;
const TEMPO_DO_VOO_DO_VENENO = 0.7; // segundos no ar (a mancha clara no chão mostra onde cai)
const DURACAO_DO_VENENO = 5; // segundos machucando
const TEMPO_ENTRE_VENENOS = 1; // segundos: parado na mancha, não fere a cada quadro (versão 1.0.82)
const RAIO_DO_VENENO = 1.05; // metros
const ESPALHAR_DO_VENENO = 2.4; // metros do jogador (as outras bolotas)
const QUANTIDADE_DE_MANCHAS = 6;
// Chuva de espinhos (fase 2)
const AVISO_DA_CHUVA = 0.8;
const ESPINHOS_DA_CHUVA = 14;
const TEMPO_ENTRE_GOTAS = 0.16;
const TEMPO_CAINDO = 1.0; // segundos entre a sombra aparecer e o espinho bater
const RAIO_DA_GOTA = 0.7;
const ESPALHAR_DA_CHUVA = 3.6;
const TEMPO_FINCADO = 0.5;
// Espiral (fase 2)
const AVISO_DA_ESPIRAL = 0.9;
const DURACAO_DA_ESPIRAL = 3.2;
const BRACOS_DA_ESPIRAL = 3;
const TEMPO_ENTRE_TIROS_DA_ESPIRAL = 0.25;
const GIRO_POR_TIRO_DA_ESPIRAL = 0.35; // radianos
const VELOCIDADE_DA_ESPIRAL = 3.2;
const CHANCE_DO_ATAQUE_DA_FASE_2 = 0.5;
// ========================================

const COR_DO_VENENO = 0x8a2fd0;
const COR_DA_BORDA_DO_VENENO = 0x4a1478;

// ---------- Pose ----------
// passo/corrida: arrastando-se; leque: 0 (espinhos deitados) a 1 (abertos como cauda de pavão);
// recuo: puxa o corpo para trás; achatado: rente ao chão, tudo dobrado; empinado: ergue a frente;
// emPe: os espinhos apontam para o alto; bochechas/boca: cuspindo; mais as da base (chefes.js).
export const POSE_ZERADA_DO_PEIXE_LEAO = {
  passo: 0, corrida: 0, leque: 0, recuo: 0, achatado: 0, empinado: 0, emPe: 0, boca: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
};

export function posarPeixeLeao(partes, pose, tempo = 0) {
  const { corpo, mandibula, rabo, espinhos, nadadeiras } = partes;
  const { lerp } = THREE.MathUtils;
  const respiro = Math.sin(tempo * 2.4);
  const tremida = Math.sin(tempo * 58) * 0.03 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 28) * 0.05 * pose.riso;
  const remada = Math.sin(pose.passo) * pose.corrida;
  const leque = Math.min(1, Math.max(pose.leque, pose.furia, pose.provocacao * (0.7 + 0.3 * Math.sin(tempo * 3))));

  corpo.position.y = 0.02 + respiro * 0.015 - pose.achatado * 0.1 + pose.empinado * 0.12 + Math.abs(remada) * 0.05 + risada;
  corpo.position.z = -pose.recuo * 0.45;
  corpo.rotation.set(
    -pose.empinado * 0.42 - pose.furia * 0.3 - pose.provocacao * 0.12 - pose.recuo * 0.12 + pose.achatado * 0.06 + tremida,
    remada * 0.14 + Math.sin(tempo * 13) * 0.35 * pose.tonta,
    remada * 0.07 + tremida,
  );
  rabo.rotation.set(pose.empinado * 0.3 + pose.furia * 0.2, -remada * 0.55 + Math.sin(tempo * 2.1) * 0.12 + Math.sin(tempo * 20) * 0.3 * pose.achatado + Math.sin(tempo * 15) * 0.5 * pose.tonta, 0);

  const abertura = Math.max(pose.boca, pose.furia, pose.riso * (0.45 + 0.25 * Math.sin(tempo * 28)), pose.tonta * 0.7);
  mandibula.rotation.x = 0.06 + 0.03 * respiro + abertura * 0.62;

  espinhos.forEach((espinho, i) => {
    const lado = (i / (espinhos.length - 1)) * 2 - 1; // -1 a 1
    const deitado = -0.62 - i * 0.06 + Math.sin(tempo * 2.4 - i * 0.6) * 0.04;
    const balanco = Math.sin(tempo * 30 + i) * 0.03 * Math.max(pose.tremor, leque * 0.4);
    let paraTras = lerp(deitado, -0.18, leque);
    paraTras = lerp(paraTras, 0.05 - i * 0.02, pose.emPe);
    paraTras = lerp(paraTras, -1.35, pose.achatado);
    espinho.rotation.set(paraTras + balanco, 0, lado * 1.3 * leque * (1 - pose.emPe * 0.75) + balanco);
  });

  nadadeiras.forEach((nadadeira, i) => {
    const lado = i === 0 ? -1 : 1;
    const passada = Math.sin(pose.passo + (i ? Math.PI : 0)) * pose.corrida;
    const dobrada = Math.max(pose.achatado, pose.tonta * 0.4);
    const erguida = leque * 0.32 + pose.empinado * 0.25;
    nadadeira.rotation.set(0, lado * (0.15 + dobrada * 1.0 - pose.recuo * 0.3) + passada * 0.45 * -lado, lado * (erguida + Math.max(0, passada) * 0.3 + 0.04 * respiro) + Math.sin(tempo * 18) * 0.3 * pose.tonta);
  });
}

// ---------- Manchas de veneno e chuva de espinhos ----------

function criarExtrasDoPeixeLeao(cena, opcoes) {
  const circulo = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  // A borda da mancha é ondulada
  const pontos = circulo.attributes.position;
  for (let i = 1; i < pontos.count; i++) {
    const angulo = Math.atan2(pontos.getZ(i), pontos.getX(i));
    const borda = 1 + 0.09 * Math.sin(angulo * 5);
    pontos.setX(i, pontos.getX(i) * borda);
    pontos.setZ(i, pontos.getZ(i) * borda);
  }
  const criarBolota = () => criarPecaPorAneis([
    { y: -0.24, pontos: [[0, 0]] }, { y: -0.1, pontos: anelRedondo(6, 0.22, 0.22) }, { y: 0.1, pontos: anelRedondo(6, 0.22, 0.22) }, { y: 0.24, pontos: [[0, 0]] },
  ]);
  const manchas = [];
  for (let i = 0; i < QUANTIDADE_DE_MANCHAS; i++) {
    const grupo = new THREE.Group();
    const borda = new THREE.Mesh(circulo, criarMaterialDeMancha(COR_DA_BORDA_DO_VENENO, 0.8));
    const meio = new THREE.Mesh(circulo, criarMaterialDeMancha(COR_DO_VENENO, 0.85));
    borda.position.y = 0.075;
    meio.position.y = 0.085;
    meio.scale.setScalar(0.82);
    borda.renderOrder = 1;
    meio.renderOrder = 2;
    grupo.add(borda, meio);
    grupo.visible = false;
    cena.add(grupo);
    const bolota = new THREE.Group();
    adicionarPecaComContorno(bolota, 'peixeLeao-bolota', criarBolota, obterMaterial(COR_DO_VENENO, opcoes, { brilho: 0x3a0a60 }), opcoes, CONTORNO_DO_CORPO);
    bolota.visible = false;
    cena.add(bolota);
    manchas.push({ grupo, borda, meio, bolota, ativa: false, tempo: 0, x: 0, z: 0, deX: 0, deZ: 0 });
  }
  const criarEspinhoCaindo = () => criarPecaPorAneis([
    { y: 0, pontos: [[0, 0]], luz: 1.4 }, { y: 0.5, pontos: anelRedondo(5, 0.13, 0.13), luz: 1.1 }, { y: 0.95, pontos: anelRedondo(5, 0.17, 0.17), luz: 0.9 }, { y: 1.15, pontos: anelRedondo(5, 0.06, 0.06), luz: 0.7 },
  ]);
  const chuva = criarChuva(cena, opcoes, {
    quantidade: ESPINHOS_DA_CHUVA, nomeDaPeca: 'peixeLeao-espinhoCaindo', criarPeca: criarEspinhoCaindo, corDaPeca: 0xb04cff, brilho: 0x5a1a96,
    corDaSombra: COR_DA_BORDA_DO_VENENO, raio: RAIO_DA_GOTA, tempoCaindo: TEMPO_CAINDO, tempoFincada: TEMPO_FINCADO,
  });
  return { manchas, chuva, proximaMancha: 0 };
}

function esconderExtrasDoPeixeLeao(chefe) {
  for (const mancha of chefe.extras.manchas) {
    mancha.ativa = false;
    mancha.grupo.visible = false;
    mancha.bolota.visible = false;
  }
  chefe.extras.chuva.esconder();
}

// Um bicho o acertou: estouram os espinhos que caem e as bolotas no ar (a poça que já caiu fica)
function estourarExtrasDoPeixeLeao({ extras }, estouro) {
  extras.chuva.estourar(estouro);
  for (const mancha of extras.manchas) {
    if (!mancha.ativa || !mancha.bolota.visible) continue;
    const { x, y, z } = mancha.bolota.position;
    estouro.estourar(x, y, z, COR_DO_VENENO);
    mancha.ativa = false;
    mancha.grupo.visible = false;
    mancha.bolota.visible = false;
  }
}

function atualizarExtrasDoPeixeLeao(chefe, segundos) {
  const { extras, contexto } = chefe;
  const jogador = contexto.posicaoDoJogador;
  for (const mancha of extras.manchas) {
    if (!mancha.ativa) continue;
    mancha.tempo += segundos;
    mancha.esperaParaFerir -= segundos;
    const noChao = mancha.tempo - TEMPO_DO_VOO_DO_VENENO;
    if (noChao < 0) {
      // A bolota voando em arco; no chão, só a marca de onde ela cai
      const fracao = mancha.tempo / TEMPO_DO_VOO_DO_VENENO;
      mancha.bolota.position.set(
        mancha.deX + (mancha.x - mancha.deX) * fracao, 0.9 * (1 - fracao) + 0.2 + 7 * fracao * (1 - fracao), mancha.deZ + (mancha.z - mancha.deZ) * fracao,
      );
      mancha.grupo.scale.setScalar(RAIO_DO_VENENO);
      mancha.meio.visible = false;
      mancha.borda.material.opacity = 0.2 + 0.25 * fracao;
      continue;
    }
    if (mancha.bolota.visible) {
      mancha.bolota.visible = false;
      mancha.meio.visible = true;
      mancha.borda.material.opacity = 0.8;
      contexto.efeitos.poeira(mancha.x, 0.2, mancha.z, 0.6);
    }
    const fim = (DURACAO_DO_VENENO - noChao) / 0.5;
    if (fim <= 0) {
      mancha.ativa = false;
      mancha.grupo.visible = false;
      continue;
    }
    mancha.grupo.scale.setScalar(RAIO_DO_VENENO * Math.min(1, fim) * (1 + 0.04 * Math.sin(noChao * 6)));
    if (fim > 1 && !(mancha.esperaParaFerir > 0) && !contexto.jogadorEstaNoAr() && Math.hypot(jogador.x - mancha.x, jogador.z - mancha.z) < RAIO_DO_VENENO * 0.9) {
      mancha.esperaParaFerir = TEMPO_ENTRE_VENENOS;
      contexto.ferirDeLeve(mancha.x, mancha.z);
    }
  }
  extras.chuva.atualizar(contexto, segundos);
}

function cuspirVeneno(chefe, x, z) {
  const { extras } = chefe;
  const mancha = extras.manchas[extras.proximaMancha];
  extras.proximaMancha = (extras.proximaMancha + 1) % extras.manchas.length;
  Object.assign(mancha, { ativa: true, tempo: 0, x, z, deX: chefe.x + Math.sin(chefe.angulo) * 1.5, deZ: chefe.z + Math.cos(chefe.angulo) * 1.5 });
  mancha.grupo.position.set(x, 0, z);
  mancha.grupo.visible = true;
  mancha.bolota.visible = true;
}

// ---------- Estados de luta (máquina de estados) ----------

const criarEstadoRecuperando = (duracao) => ({
  nome: 'recuperando',
  atualizar(chefe) {
    if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
});
const ESTADO_RECUPERANDO = criarEstadoRecuperando(DESCANSO_DEPOIS_DO_ATAQUE);
// Tonto depois da investida, da espiral e do anel (versão 1.0.55)
const ESTADO_TONTO = criarEstadoTonto({ lerProximo: () => ESTADO_RONDANDO });
const ESTADO_TONTO_DA_BATIDA = criarEstadoTonto({ duracao: TEMPO_TONTO_DA_BATIDA, lerProximo: () => ESTADO_RONDANDO });

function arrastar(chefe, segundos, ritmo) {
  chefe.poseAlvo.corrida = 1;
  chefe.pose.passo += segundos * ritmo;
  chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
}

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
    arrastar(chefe, segundos, 9);
    chefe.poseAlvo.passo = chefe.pose.passo;
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe, distancia));
  },
};

// Escolhe o próximo ataque, sem repetir o anterior
function escolherAtaque(chefe, distancia) {
  // O golpe que o deixa tonto é com o corpo (versão 1.0.60)
  if (chefe.precisaDeGolpeFisico) {
    chefe.ultimoAtaque = ESTADO_AVISO_DA_INVESTIDA;
    return chefe.ultimoAtaque;
  }
  if (ehHoraDoGolpeFinal(chefe)) {
    chefe.ultimoAtaque = ESTADO_JAULA;
    return ESTADO_JAULA;
  }
  if (chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
    chefe.ultimoAtaque = ESTADO_ANEL;
    return ESTADO_ANEL;
  }
  let opcoes = [ESTADO_AVISO_DO_LEQUE, ESTADO_AVISO_DO_LEQUE, ESTADO_AVISO_DA_RODA, ESTADO_AVISO_DO_VENENO];
  if (distancia > 2.5) opcoes.push(ESTADO_AVISO_DA_INVESTIDA);
  if (chefe.fase >= 2 && Math.random() < CHANCE_DO_ATAQUE_DA_FASE_2) opcoes = [ESTADO_AVISO_DA_CHUVA, ESTADO_AVISO_DA_ESPIRAL];
  opcoes = opcoes.filter((estado) => estado !== chefe.ultimoAtaque);
  chefe.ultimoAtaque = opcoes[Math.floor(Math.random() * opcoes.length)];
  return chefe.ultimoAtaque;
}

// Aviso genérico: mira o jogador e faz a pose até a hora
const criarEstadoDeAviso = (nome, duracao, lerProximo, posar, mira = true) => ({
  nome,
  atualizar(chefe, segundos) {
    if (mira) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    posar(chefe.poseAlvo);
    if (chefe.tempoNoEstado > duracao * 0.5) chefe.poseAlvo.tremor = 1;
    if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, lerProximo());
  },
});

// Leque: abre os espinhos como um pavão...
const ESTADO_AVISO_DO_LEQUE = criarEstadoDeAviso('avisoDoLeque', AVISO_DO_LEQUE, () => ESTADO_LEQUE, (pose) => {
  pose.leque = 1;
  pose.recuo = 1;
});
// ...e solta as rajadas: a segunda vem pelos vãos da primeira
const ESTADO_LEQUE = {
  nome: 'leque',
  entrar(chefe) {
    chefe.dados.rajadas = 0;
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const ehFase2 = chefe.fase >= 2;
    const total = ehFase2 ? RAJADAS_DO_LEQUE_DA_FASE_2 : RAJADAS_DO_LEQUE;
    const desdeATirada = chefe.tempoNoEstado - (dados.rajadas - 1) * TEMPO_ENTRE_RAJADAS;
    chefe.poseAlvo.leque = 1;
    chefe.poseAlvo.recuo = desdeATirada > 0.2 && dados.rajadas < total ? 1 : 0;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 0.4, segundos);
    if (dados.rajadas < total && chefe.tempoNoEstado >= dados.rajadas * TEMPO_ENTRE_RAJADAS) {
      const quantidade = (ehFase2 ? ESPINHOS_NO_LEQUE_DA_FASE_2 : ESPINHOS_NO_LEQUE) - (dados.rajadas % 2);
      dados.rajadas += 1;
      contexto.projeteis.soltarLeque('espinho', chefe.x + Math.sin(chefe.angulo) * 0.8, chefe.z + Math.cos(chefe.angulo) * 0.8, chefe.angulo, quantidade, (quantidade - 1) * VAO_DO_LEQUE, VELOCIDADE_DO_LEQUE);
      contexto.efeitos.espinhos();
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RAJADAS) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Roda: se encolhe rente ao chão...
const ESTADO_AVISO_DA_RODA = criarEstadoDeAviso('avisoDaRoda', AVISO_DA_RODA, () => ESTADO_RODA, (pose) => {
  pose.achatado = 0.8;
});
// ...e estoura para todos os lados; cada roda sai girada, pelos vãos da anterior
const ESTADO_RODA = {
  nome: 'roda',
  entrar(chefe) {
    chefe.dados.rodas = 0;
  },
  atualizar(chefe) {
    const { dados, contexto } = chefe;
    const total = chefe.fase >= 2 ? RODAS_DA_FASE_2 : RODAS;
    chefe.poseAlvo.emPe = 1;
    chefe.poseAlvo.leque = 1;
    if (dados.rodas < total && chefe.tempoNoEstado >= dados.rodas * TEMPO_ENTRE_RODAS) {
      const giro = chefe.angulo + (dados.rodas % 2) * (Math.PI / ESPINHOS_NA_RODA);
      dados.rodas += 1;
      contexto.projeteis.soltarRoda('espinho', chefe.x, chefe.z, ESPINHOS_NA_RODA, VELOCIDADE_DA_RODA, giro, 0.7);
      contexto.efeitos.espinhos();
      contexto.efeitos.tremer(0.08);
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RODAS) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Veneno: ergue a frente com a boca cheia...
const ESTADO_AVISO_DO_VENENO = criarEstadoDeAviso('avisoDoVeneno', AVISO_DO_VENENO, () => ESTADO_VENENO, (pose) => {
  pose.empinado = 1;
});
// ...e cospe: uma bolota no jogador, as outras em volta
const ESTADO_VENENO = {
  nome: 'veneno',
  atualizar(chefe) {
    chefe.poseAlvo.boca = 1;
    chefe.poseAlvo.recuo = -0.4;
    if (!chefe.dados.cuspiu) {
      chefe.dados.cuspiu = true;
      const { posicaoDoJogador, efeitos } = chefe.contexto;
      cuspirVeneno(chefe, posicaoDoJogador.x, posicaoDoJogador.z);
      for (let i = 1; i < BOLOTAS_DE_VENENO; i++) {
        const { x, z } = sortearPontoPertoDoJogador(chefe, ESPALHAR_DO_VENENO);
        cuspirVeneno(chefe, x, z);
      }
      efeitos.cuspe();
    }
    if (chefe.tempoNoEstado >= 0.5) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// Investida: achata, dobra as nadadeiras e balança o rabo (a direção trava no fim do aviso)...
const ESTADO_AVISO_DA_INVESTIDA = criarEstadoDeAviso('avisoDaInvestida', AVISO_DA_INVESTIDA, () => ESTADO_INVESTIDA, (pose) => {
  pose.achatado = 1;
  pose.recuo = 1;
  pose.boca = 0.5;
});
// ...e desliza em linha reta. Coral quebra e ele continua; coqueiro, beira ou fim do tempo: freia
const ESTADO_INVESTIDA = {
  nome: 'investida',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, { direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false, tempoAteAPoeira: 0, tempoAteOEspinho: 0 });
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const { efeitos, projeteis } = contexto;
    chefe.poseAlvo.achatado = 1;
    chefe.poseAlvo.boca = 0.8;
    arrastar(chefe, segundos, 24);
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DA_INVESTIDA * segundos);
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.08;
      efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    dados.tempoAteOEspinho -= segundos;
    if (chefe.fase >= 2 && dados.tempoAteOEspinho <= 0) {
      dados.tempoAteOEspinho = TEMPO_ENTRE_ESPINHOS_NA_INVESTIDA;
      for (const lado of [-1, 1]) projeteis.soltar('espinho', chefe.x, chefe.z, chefe.angulo + lado * (Math.PI / 2), VELOCIDADE_DOS_ESPINHOS_DA_INVESTIDA);
    }
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.55) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DA_INVESTIDA);
    }
    if (passo.bateuEmSolido) {
      efeitos.soco();
      const quebrou = contexto.baterEmSolido(passo.solido, dados.direcaoX, dados.direcaoZ);
      efeitos.tremer(quebrou ? 0.15 : 0.3);
      if (!quebrou) {
        mudarDeEstadoDoChefe(chefe, ESTADO_TONTO_DA_BATIDA);
        return;
      }
    }
    if (passo.bateuNaBeira || chefe.tempoNoEstado >= DURACAO_MAXIMA_DA_INVESTIDA) mudarDeEstadoDoChefe(chefe, ESTADO_TONTO);
  },
};

// Chuva (fase 2): todos os espinhos apontam para o alto...
const ESTADO_AVISO_DA_CHUVA = criarEstadoDeAviso('avisoDaChuva', AVISO_DA_CHUVA, () => ESTADO_CHUVA, (pose) => {
  pose.emPe = 1;
  pose.achatado = 0.25;
});
// ...e somem no céu: cada sombra no chão é um que vai cair. Metade mira onde o jogador está
const ESTADO_CHUVA = {
  nome: 'chuva',
  entrar(chefe) {
    chefe.dados.soltas = 0;
  },
  atualizar(chefe) {
    const { dados, extras, contexto } = chefe;
    chefe.poseAlvo.emPe = 1;
    chefe.poseAlvo.empinado = 0.4;
    chefe.poseAlvo.riso = 1;
    while (dados.soltas < ESPINHOS_DA_CHUVA && chefe.tempoNoEstado >= dados.soltas * TEMPO_ENTRE_GOTAS) {
      const { x, z } = sortearPontoPertoDoJogador(chefe, dados.soltas % 2 ? ESPALHAR_DA_CHUVA : 0.2);
      extras.chuva.soltar(dados.soltas, x, z);
      if (dados.soltas % 3 === 0) contexto.efeitos.espinhos();
      dados.soltas += 1;
    }
    if (chefe.tempoNoEstado >= ESPINHOS_DA_CHUVA * TEMPO_ENTRE_GOTAS + 0.5) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// Espiral (fase 2): empina e treme com o leque aberto...
const ESTADO_AVISO_DA_ESPIRAL = criarEstadoDeAviso('avisoDaEspiral', AVISO_DA_ESPIRAL, () => ESTADO_ESPIRAL, (pose) => {
  pose.empinado = 0.8;
  pose.leque = 1;
  pose.boca = 0.7;
});
// ...e gira no lugar: 3 braços de espinhos em caracol
const ESTADO_ESPIRAL = {
  nome: 'espiral',
  entrar(chefe) {
    Object.assign(chefe.dados, { tiros: 0, lado: Math.random() < 0.5 ? -1 : 1, giro: chefe.angulo + Math.PI / BRACOS_DA_ESPIRAL });
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    chefe.poseAlvo.leque = 1;
    chefe.poseAlvo.boca = 0.4;
    chefe.angulo += dados.lado * segundos * (GIRO_POR_TIRO_DA_ESPIRAL / TEMPO_ENTRE_TIROS_DA_ESPIRAL);
    arrastar(chefe, segundos, 14);
    if (chefe.tempoNoEstado >= dados.tiros * TEMPO_ENTRE_TIROS_DA_ESPIRAL) {
      contexto.projeteis.soltarRoda('espinho', chefe.x, chefe.z, BRACOS_DA_ESPIRAL, VELOCIDADE_DA_ESPIRAL, dados.giro + dados.lado * dados.tiros * GIRO_POR_TIRO_DA_ESPIRAL, 0.7);
      if (dados.tiros % 3 === 0) contexto.efeitos.espinhos();
      dados.tiros += 1;
    }
    if (chefe.tempoNoEstado >= DURACAO_DA_ESPIRAL) mudarDeEstadoDoChefe(chefe, ESTADO_TONTO);
  },
};

// Anel que fecha (fase 2, versão 1.0.50): sai pelo buraco do círculo
const ESTADO_ANEL = criarAnelQueFecha({
  posarAviso: { leque: 1, achatado: 0.8 }, posar: { leque: 1, emPe: 1, boca: 0.4 }, lerProximo: () => ESTADO_TONTO,
});

// Jaula de espinhos (fase 3, versão 1.0.57): fileiras que cruzam a ilha
const ESTADO_JAULA = criarJaulaDeEspinhos({
  posarAviso: { emPe: 1, achatado: 0.7 }, posar: { emPe: 1, leque: 1, riso: 1 }, lerProximo: () => ESTADO_TONTO,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DO_PEIXE_LEAO = {
  nome: 'PEIXE-LEÃO',
  ehMasculino: true, // "ELE FICOU FURIOSO!", "DERROTADO!"
  criarModelo: criarPeixeLeaoNoJogo,
  posar: posarPeixeLeao,
  vestir: vestirPeixeLeao,
  criarExtras: criarExtrasDoPeixeLeao,
  atualizarExtras: atualizarExtrasDoPeixeLeao,
  esconderExtras: esconderExtrasDoPeixeLeao,
  estourarExtras: estourarExtrasDoPeixeLeao,
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.7,
  alturaAMaisDoAlvo: 1.0,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  estadoTonto: ESTADO_TONTO,
  cara: {
    semContorno: true, junta: (partes) => partes.corpo, giro: 0.7, boca: [0, 1.0, 1.7], galo: { lugar: [-0.12, 1.6, 1.05], raio: 0.17 },
  },
  poseZerada: POSE_ZERADA_DO_PEIXE_LEAO,
};

// Visualizador (index.html?visualizar=peixeLeao)
const poseDoVisualizador = { ...POSE_ZERADA_DO_PEIXE_LEAO };
export function posarPeixeLeaoNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DO_PEIXE_LEAO);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarPeixeLeao(partes, poseDoVisualizador, valores.tempoVivo || 0);
  vestirPeixeLeao(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DO_PEIXE_LEAO_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Aviso: leque de espinhos', valores: { leque: 1, recuo: 1, tremor: 1 } },
  { nome: 'Aviso: roda', valores: { achatado: 0.8, tremor: 1 } },
  { nome: 'Roda', valores: { emPe: 1, leque: 1 } },
  { nome: 'Aviso: veneno', valores: { empinado: 1, tremor: 1 } },
  { nome: 'Cuspindo veneno', valores: { boca: 1, recuo: -0.4 } },
  { nome: 'Aviso: investida', valores: { achatado: 1, recuo: 1, boca: 0.5, tremor: 1 } },
  { nome: 'Investida', valores: { achatado: 1, boca: 0.8, corrida: 1 } },
  { nome: 'Aviso: chuva de espinhos', valores: { emPe: 1, achatado: 0.25, tremor: 1 } },
  { nome: 'Aviso: espiral', valores: { empinado: 0.8, leque: 1, boca: 0.7, tremor: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1 } },
  { nome: 'Sem vida', valores: { tonta: 1 } },
];
