// Chefes (GDD 12.1): cada chefe é uma máquina de estados, um estado por função.
// Primeiro chefe: o Capelobo (etapa 11).
//
//   patrulhando ──vê o jogador──▶ perseguindo ──escolhe um ataque──▶ telegrafando ──▶ atacando
//                                     ▲                                                │
//                                     ├────────── recuperando ◀─────────────────────────┤ (garra rápida, investida, língua)
//                                     └────────── preso (garras cravadas no chão) ◀────┘ (garrada)
//   vida zerada ▶ derrotado (cai e deixa partes)
//
// Vida e aparência (sem barra de vida: o jogador lê o corpo do chefe):
// - machucados vão aparecendo no corpo conforme ele perde vida;
// - abaixo de 15% fica CANSADO: tudo nele fica mais lento (andar, virar, atacar) e ele ofega,
//   soltando bafo pela boca.
//
// Ataques do Capelobo: garra rápida (duas patadas), garrada cravada, língua e investida de quatro.
// Cada ataque tem uma postura de preparo antes (sem marcas no chão nem "!": o jogador lê o corpo do chefe).
import * as THREE from 'three';
import { criarModeloDoCapelobo, posarCapelobo, ALCANCE_DA_LINGUA } from './capelobo.js';
import { manterDentroDoMapa } from './jogador.js';
import { obterAlturaDoChao, acharDirecaoDoCaminho } from './terreno.js';
import { mostrarMachucados, criarBafo, soltarNuvem, atualizarBafo, esconderBafo } from './efeitosDoChefe.js';

// Valores do Capelobo [PROPOSTA]
const REGRAS_DO_CAPELOBO = {
  nome: 'Capelobo',
  vidaMaxima: 1500,
  raio: 0.9,
  alturaDoNumero: 3.1, // onde aparecem o dano e o "!"
  velocidadeAndando: 1.2,
  velocidadeCorrendo: 2.8, // bem mais lento que o jogador (5,5)
  velocidadeDeVirar: 3, // vira devagar: dá para rodear
  raioDaPatrulha: 3,
  distanciaDeVisao: 9,
  distanciaMinimaDoJogador: 1.5,
  // Couro grosso: fora da janela de vulnerabilidade (preso ou recuperando) leva só metade do dano
  proporcaoDoDanoProtegido: 0.5,
  // Tipos de dano (GDD 9.6): pelo grosso resiste a corte, pancada atravessa [PROPOSTA]
  fraquezas: { cortante: 0.75, perfurante: 1, contundente: 1.3 },
  pausaEntreAtaques: 0.5, // segundos andando antes de poder atacar de novo
  proporcaoDeVidaCansado: 0.15, // abaixo disso fica cansado
  ritmoQuandoCansado: 0.55, // cansado, o tempo dele passa a 55%: anda, vira e ataca mais devagar
  vidaPerdidaComTodosOsMachucados: 0.85, // perdeu 85% (ficou cansado): todos os machucados à mostra
};
const PERFURANTE_ATRAVESSA_A_PROTECAO = 0.5; // perfurante: ignora metade da proteção do couro
// Ofego do chefe cansado: respirações por segundo (o peito sobe e desce) e uma nuvem a cada bafo
const RESPIRACOES_POR_SEGUNDO_CANSADO = 2.2;
const SUAVIDADE_DO_CANSACO = 3; // quão rápido entra na pose de cansado

// Cada ataque: quando pode ser escolhido (distância), quanto tempo avisa, quanto tempo leva
// para usar de novo (recarga) e quanto dano dá.
const ATAQUES_DO_CAPELOBO = {
  // Garra rápida: dano de CADA uma das duas patadas (decisão do dono, versão 0.19.7)
  garraRapida: { distanciaMinima: 0, distanciaMaxima: 2.8, tempoDeAviso: 0.45, recarga: 3, dano: 12 },
  garrada: { distanciaMinima: 0, distanciaMaxima: 3.0, tempoDeAviso: 0.85, recarga: 2.5, dano: 25 },
  lingua: { distanciaMinima: 3.4, distanciaMaxima: 5.2, tempoDeAviso: 0.6, recarga: 4, dano: 15 },
  investida: { distanciaMinima: 5.5, distanciaMaxima: 99, tempoDeAviso: 0.9, recarga: 7, dano: 20 },
};
// Ordem de preferência quando mais de um ataque serve
const ORDEM_DOS_ATAQUES = ['garraRapida', 'garrada', 'lingua', 'investida'];

// Garrada: as garras caem neste círculo na frente dele
const DISTANCIA_DA_GARRADA = 2.0;
const RAIO_DA_GARRADA = 1.4;
const MOMENTO_DO_IMPACTO_DA_GARRADA = 0.12;
const TEMPO_PRESO = 2.8;
const TEMPO_PARA_SOLTAR_AS_GARRAS = 0.45;
// Investida
const VELOCIDADE_DA_INVESTIDA = 10;
const TEMPO_MAXIMO_DA_INVESTIDA = 1.3;
const LARGURA_DA_INVESTIDA = 1.6;
const TEMPO_TONTO_DEPOIS_DA_INVESTIDA = 1.4;
// Língua
const TEMPO_DA_LINGUA_ESTICANDO = 0.18;
const TEMPO_DA_LINGUA_ESTICADA = 0.12;
const TEMPO_DA_LINGUA_VOLTANDO = 0.3;
const LARGURA_DA_LINGUA = 0.7;
const TEMPO_RECUPERANDO = 0.6;
// Garra rápida: patada com a direita, depois com a esquerda
const MOMENTOS_DAS_PATADAS = [0.1, 0.4]; // segundos depois do aviso (0,3 s entre uma e outra)
const DURACAO_DA_PATADA = 0.12; // tempo do braço indo de trás para a frente
const ALCANCE_DA_PATADA = 2.8;
const AVANCO_ENTRE_AS_PATADAS = 1.6; // metros que ele anda para a frente até a segunda patada (o jogador foi empurrado)
const TEMPO_RECUPERANDO_DA_GARRA_RAPIDA = 0.5;
// Derrota
const DURACAO_DA_QUEDA = 0.8;
const MOMENTO_DE_SOLTAR_AS_PARTES = 1.0;
const PASSOS_POR_METRO = 2.2;

export function criarCapelobo(cena, x, z, opcoes) {
  const { modelo, partes, machucados } = criarModeloDoCapelobo(opcoes);
  cena.add(modelo);
  const bafo = criarBafo(cena);

  const regras = REGRAS_DO_CAPELOBO;
  const chefe = {
    nome: regras.nome,
    regras,
    modelo,
    partes,
    casa: { x, z },
    x,
    z,
    raio: regras.raio,
    alturaDoNumero: regras.alturaDoNumero,
    vidaMaxima: regras.vidaMaxima,
    vida: regras.vidaMaxima,
    angulo: Math.PI,
    estado: estadoPatrulhando,
    tempoNoEstado: 0,
    viuOJogador: false,
    foiDerrotado: false,
    podeSerAcertado: true,
    patadasDadas: 0,
    ataqueAtual: null,
    jaAcertou: false,
    direcaoX: 0, // direção travada do ataque
    direcaoZ: 1,
    recargas: { garraRapida: 0, garrada: 0, lingua: 0, investida: 0 },
    pausaAteAtacar: 0,
    destino: null,
    tempoDeEspera: 0,
    tranco: 0, // 0 a 1: encolhe um pouco ao levar golpe
    estaCansado: false,
    cansaco: 0, // 0 a 1, suavizado (para a pose de cansado entrar aos poucos)
    tempoDoOfego: 0,
    respiracoesDadas: 0,
    pose: {
      fasePasso: 0, corrida: 0, ergue: 0, crava: 0, tremida: 0, investida: 0, lingua: 0, mira: 0,
      puxaDireita: 0, puxaEsquerda: 0, patadaDireita: 0, patadaEsquerda: 0,
    },
    aoLevarGolpe: null, // a tela coloca aqui: mostrar o número do dano
    aoSerDerrotado: null, // a tela coloca aqui: mostrar o aviso de vitória

    // Chamado pelo combate (mesma forma dos bonecos e mobs)
    // tipoDeDano: multiplica pelas fraquezas. Perfurante atravessa metade da proteção do couro.
    receberGolpe(dano, frenteX, frenteZ, forca = 0, tipoDeDano = 'cortante') {
      if (!chefe.podeSerAcertado) return;
      const estaVulneravel = chefe.estado === estadoPreso || chefe.estado === estadoRecuperando;
      let protecao = estaVulneravel ? 1 : regras.proporcaoDoDanoProtegido;
      if (tipoDeDano === 'perfurante') protecao += (1 - protecao) * PERFURANTE_ATRAVESSA_A_PROTECAO;
      const danoReal = Math.round(dano * protecao * (regras.fraquezas[tipoDeDano] ?? 1));
      chefe.vida -= danoReal;
      chefe.tranco = 0.6 + 0.4 * forca;
      atualizarMachucados(chefe, machucados);
      chefe.aoLevarGolpe?.(danoReal, chefe);
      if (!chefe.viuOJogador) {
        chefe.viuOJogador = true;
        mudarDeEstado(chefe, estadoPerseguindo);
      }
      if (chefe.vida <= 0) mudarDeEstado(chefe, estadoDerrotado);
    },

    atualizar(segundosDesdeUltimoQuadro, contexto) {
      // Cansado (pouca vida): o tempo do chefe passa mais devagar, então ele anda, vira e ataca
      // mais devagar. Os efeitos (tranco, bafo) continuam no tempo normal.
      chefe.estaCansado = !chefe.foiDerrotado && chefe.vida <= regras.vidaMaxima * regras.proporcaoDeVidaCansado;
      const segundos = segundosDesdeUltimoQuadro * (chefe.estaCansado ? regras.ritmoQuandoCansado : 1);
      chefe.tempoNoEstado += segundos;
      for (const nome of ORDEM_DOS_ATAQUES) chefe.recargas[nome] = Math.max(0, chefe.recargas[nome] - segundos);
      chefe.pausaAteAtacar = Math.max(0, chefe.pausaAteAtacar - segundos);
      zerarPose(chefe.pose);
      chefe.estado(chefe, contexto, segundos);
      if (chefe.podeSerAcertado) afastarDoJogador(chefe, contexto);
      // Tranco de quem levou golpe: achata e volta
      chefe.tranco = Math.max(0, chefe.tranco - segundosDesdeUltimoQuadro * 5);
      modelo.scale.set(1 + 0.06 * chefe.tranco, 1 - 0.08 * chefe.tranco, 1 + 0.06 * chefe.tranco);
      ofegar(chefe, bafo, segundosDesdeUltimoQuadro);
      posarCapelobo(partes, chefe.pose);
    },

    // Volta ao começo (toda vez que o jogador entra na arena)
    reiniciar() {
      chefe.x = chefe.casa.x;
      chefe.z = chefe.casa.z;
      chefe.angulo = Math.PI;
      modelo.position.set(chefe.x, obterAlturaDoChao(chefe.x, chefe.z), chefe.z);
      modelo.rotation.set(0, chefe.angulo, 0);
      chefe.vida = regras.vidaMaxima;
      chefe.estaCansado = false;
      chefe.cansaco = 0;
      atualizarMachucados(chefe, machucados);
      esconderBafo(bafo);
      chefe.viuOJogador = false;
      chefe.foiDerrotado = false;
      chefe.podeSerAcertado = true;
      chefe.destino = null;
      chefe.pausaAteAtacar = 0;
      for (const nome of ORDEM_DOS_ATAQUES) chefe.recargas[nome] = 0;
      mudarDeEstado(chefe, estadoPatrulhando);
    },
  };
  chefe.reiniciar();
  return chefe;
}

// Quanto mais vida perdeu, mais machucados aparecem (todos quando fica cansado)
function atualizarMachucados(chefe, machucados) {
  const vidaPerdida = 1 - Math.max(0, chefe.vida) / chefe.vidaMaxima;
  mostrarMachucados(machucados, vidaPerdida / chefe.regras.vidaPerdidaComTodosOsMachucados);
}

// Cansado: pose caída, peito subindo e descendo rápido e uma nuvem de bafo a cada respiração
const posicaoDaBoca = new THREE.Vector3();
const direcaoDaBoca = new THREE.Vector3();
const quaternionDaCabeca = new THREE.Quaternion();
function ofegar(chefe, bafo, segundos) {
  const alvo = chefe.estaCansado ? 1 : 0;
  chefe.cansaco += (alvo - chefe.cansaco) * (1 - Math.exp(-SUAVIDADE_DO_CANSACO * segundos));
  atualizarBafo(bafo, segundos);
  if (chefe.cansaco < 0.05) return;
  chefe.tempoDoOfego += segundos;
  const fase = chefe.tempoDoOfego * RESPIRACOES_POR_SEGUNDO_CANSADO * Math.PI * 2;
  chefe.pose.cansaco = chefe.cansaco;
  chefe.pose.faseDoOfego = fase;
  // Uma nuvem por respiração, quando o peito esvazia (o ar sai pela boca)
  const respiracoes = Math.floor(fase / (Math.PI * 2) + 0.25);
  if (chefe.estaCansado && respiracoes > chefe.respiracoesDadas) {
    chefe.partes.lingua.getWorldPosition(posicaoDaBoca); // a língua sai da ponta do focinho
    chefe.partes.cabeca.getWorldQuaternion(quaternionDaCabeca);
    direcaoDaBoca.set(0, -0.3, 1).applyQuaternion(quaternionDaCabeca).normalize();
    soltarNuvem(bafo, posicaoDaBoca, direcaoDaBoca);
  }
  chefe.respiracoesDadas = respiracoes;
}

function mudarDeEstado(chefe, novoEstado) {
  chefe.estado = novoEstado;
  chefe.tempoNoEstado = 0;
  chefe.jaAcertou = false;
}

// Direção do caminho (reaproveitada a cada quadro, sem criar objeto novo)
const direcaoDoCaminho = { x: 0, z: 0 };

// ---------- Estados ----------

// Anda devagar em volta de casa, parando de vez em quando
function estadoPatrulhando(chefe, contexto, segundos) {
  const regras = chefe.regras;
  if (medirDistanciaAteOJogador(chefe, contexto) < regras.distanciaDeVisao) {
    chefe.viuOJogador = true;
    mudarDeEstado(chefe, estadoPerseguindo);
    return;
  }
  if (chefe.tempoDeEspera > 0) {
    chefe.tempoDeEspera -= segundos;
    return;
  }
  if (!chefe.destino) {
    const angulo = Math.random() * Math.PI * 2;
    chefe.destino = { x: chefe.casa.x + Math.sin(angulo) * regras.raioDaPatrulha, z: chefe.casa.z + Math.cos(angulo) * regras.raioDaPatrulha };
  }
  const distanciaX = chefe.destino.x - chefe.x;
  const distanciaZ = chefe.destino.z - chefe.z;
  if (Math.hypot(distanciaX, distanciaZ) < 0.3) {
    chefe.destino = null;
    chefe.tempoDeEspera = 1 + Math.random() * 1.5;
    return;
  }
  acharDirecaoDoCaminho(chefe.x, chefe.z, chefe.destino.x, chefe.destino.z, direcaoDoCaminho);
  andar(chefe, direcaoDoCaminho.x, direcaoDoCaminho.z, regras.velocidadeAndando, segundos, contexto);
  chefe.pose.corrida = 0.3;
}

// Vai atrás do jogador e escolhe um ataque conforme a distância
function estadoPerseguindo(chefe, contexto, segundos) {
  const regras = chefe.regras;
  const distancia = medirDistanciaAteOJogador(chefe, contexto);
  if (chefe.pausaAteAtacar <= 0) {
    for (const nome of ORDEM_DOS_ATAQUES) {
      const ataque = ATAQUES_DO_CAPELOBO[nome];
      if (chefe.recargas[nome] > 0 || distancia < ataque.distanciaMinima || distancia > ataque.distanciaMaxima) continue;
      chefe.ataqueAtual = nome;
      mudarDeEstado(chefe, estadoTelegrafando);
      return;
    }
  }
  if (distancia > regras.distanciaMinimaDoJogador + 0.3) {
    // Pelo caminho: contorna beiradas e água funda e sobe pela rampa (terreno.js)
    acharDirecaoDoCaminho(chefe.x, chefe.z, contexto.posicaoDoJogador.x, contexto.posicaoDoJogador.z, direcaoDoCaminho);
    andar(chefe, direcaoDoCaminho.x, direcaoDoCaminho.z, regras.velocidadeCorrendo, segundos, contexto);
    chefe.pose.corrida = 1;
  } else {
    virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos);
  }
}

// Preparo do ataque: só a postura (sem marcas nem "!"). Mira no jogador até perto do fim,
// depois trava a direção (é aí que dá para sair do caminho).
function estadoTelegrafando(chefe, contexto, segundos) {
  const ataque = ATAQUES_DO_CAPELOBO[chefe.ataqueAtual];
  const proporcao = Math.min(chefe.tempoNoEstado / ataque.tempoDeAviso, 1);
  if (proporcao < 0.7) {
    virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos * 2);
    chefe.direcaoX = Math.sin(chefe.angulo);
    chefe.direcaoZ = Math.cos(chefe.angulo);
  }
  const pose = chefe.pose;
  const subida = Math.min(proporcao / 0.6, 1); // a pose chega antes, depois segura
  const tremidaDoAviso = proporcao > 0.6 ? 0.25 : 0;
  if (chefe.ataqueAtual === 'garrada') {
    pose.ergue = subida;
    pose.tremida = tremidaDoAviso;
  } else if (chefe.ataqueAtual === 'garraRapida') {
    pose.puxaDireita = subida; // puxa o braço direito para trás
  } else if (chefe.ataqueAtual === 'lingua') {
    pose.mira = subida;
    pose.lingua = 0.04 * subida; // a pontinha aparece
  } else if (chefe.ataqueAtual === 'investida') {
    pose.investida = subida; // desce para ficar de quatro
    pose.tremida = tremidaDoAviso;
    // Raspa a pata no chão como touro
    pose.fasePasso = chefe.tempoNoEstado * 10;
    pose.corrida = 0.15;
  }
  if (proporcao >= 1) {
    chefe.recargas[chefe.ataqueAtual] = ataque.recarga;
    chefe.patadasDadas = 0;
    mudarDeEstado(chefe, estadoAtacando);
  }
}

// O golpe em si: cada ataque tem a sua função
function estadoAtacando(chefe, contexto, segundos) {
  ATAQUES_EM_ACAO[chefe.ataqueAtual](chefe, contexto, segundos);
}

const ATAQUES_EM_ACAO = {
  // Duas patadas rápidas na frente dele: direita, depois esquerda (0,3 s entre elas).
  // Cada patada acerta quem estiver na frente, até o alcance. Cada uma pode acertar uma vez.
  garraRapida(chefe, contexto, segundos) {
    const tempo = chefe.tempoNoEstado;
    const pose = chefe.pose;
    const [momentoDaDireita, momentoDaEsquerda] = MOMENTOS_DAS_PATADAS;
    // Entre as patadas, ainda vira um pouco para o jogador (a segunda segue quem desviou devagar)
    virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos);
    chefe.direcaoX = Math.sin(chefe.angulo);
    chefe.direcaoZ = Math.cos(chefe.angulo);
    // Braço direito: de trás (puxado) para a frente e atravessado
    const idaDaDireita = Math.min(Math.max((tempo - (momentoDaDireita - DURACAO_DA_PATADA)) / DURACAO_DA_PATADA, 0), 1);
    pose.puxaDireita = 1 - idaDaDireita;
    pose.patadaDireita = idaDaDireita * (1 - Math.max(0, tempo - momentoDaEsquerda) / 0.3);
    // Braço esquerdo: puxa enquanto a direita bate, depois vem
    const idaDaEsquerda = Math.min(Math.max((tempo - (momentoDaEsquerda - DURACAO_DA_PATADA)) / DURACAO_DA_PATADA, 0), 1);
    pose.puxaEsquerda = Math.min(tempo / (momentoDaEsquerda - DURACAO_DA_PATADA), 1) * (1 - idaDaEsquerda);
    pose.patadaEsquerda = idaDaEsquerda;
    // Entre as patadas, dá um passo para a frente (acompanha o jogador empurrado pela primeira)
    if (tempo > momentoDaDireita && tempo < momentoDaEsquerda) {
      const passo = AVANCO_ENTRE_AS_PATADAS / (momentoDaEsquerda - momentoDaDireita) * segundos;
      if (medirDistanciaAteOJogador(chefe, contexto) > chefe.raio + 0.8) {
        moverChefe(chefe, chefe.direcaoX * passo, chefe.direcaoZ * passo, contexto);
        pose.fasePasso += passo * PASSOS_POR_METRO;
      }
    }
    if (chefe.patadasDadas < MOMENTOS_DAS_PATADAS.length && tempo >= MOMENTOS_DAS_PATADAS[chefe.patadasDadas]) {
      const ehASegunda = chefe.patadasDadas > 0;
      chefe.patadasDadas++;
      contexto.tremerCamera(0.12);
      contexto.derrubarArvores?.(chefe.x + chefe.direcaoX * 1.4, chefe.z + chefe.direcaoZ * 1.4, 1.4, chefe.x, chefe.z);
      if (estaNaFrenteDoChefe(chefe, contexto, ALCANCE_DA_PATADA + 0.3)) {
        contexto.ferirJogador(ATAQUES_DO_CAPELOBO.garraRapida.dano, chefe.x, chefe.z, 0.12, undefined, ehASegunda);
      }
    }
    if (tempo >= momentoDaEsquerda + 0.1) {
      chefe.tempoDeRecuperar = TEMPO_RECUPERANDO_DA_GARRA_RAPIDA;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },

  // Crava as garras no chão na frente dele: quem estiver na frente leva dano. As garras ficam presas.
  garrada(chefe, contexto) {
    const proporcao = Math.min(chefe.tempoNoEstado / MOMENTO_DO_IMPACTO_DA_GARRADA, 1);
    chefe.pose.ergue = 1 - proporcao;
    chefe.pose.crava = proporcao;
    if (!chefe.jaAcertou && proporcao >= 1) {
      chefe.jaAcertou = true;
      const centroX = chefe.x + chefe.direcaoX * DISTANCIA_DA_GARRADA;
      const centroZ = chefe.z + chefe.direcaoZ * DISTANCIA_DA_GARRADA;
      contexto.tremerCamera(0.3);
      contexto.derrubarArvores?.(centroX, centroZ, RAIO_DA_GARRADA, chefe.x, chefe.z);
      const distancia = Math.hypot(contexto.posicaoDoJogador.x - centroX, contexto.posicaoDoJogador.z - centroZ);
      if (distancia < RAIO_DA_GARRADA + 0.3) contexto.ferirJogador(ATAQUES_DO_CAPELOBO.garrada.dano, chefe.x, chefe.z, 0.15);
      mudarDeEstado(chefe, estadoPreso);
    }
  },

  // De quatro, corre em linha reta na direção travada. Se bater na borda ou numa pedra, fica tonto.
  investida(chefe, contexto, segundos) {
    const xAntes = chefe.x;
    const zAntes = chefe.z;
    // Passa por cima das árvores: derruba o que estiver logo na frente
    contexto.derrubarArvores?.(chefe.x + chefe.direcaoX * 1.2, chefe.z + chefe.direcaoZ * 1.2, chefe.raio, chefe.x, chefe.z);
    moverChefe(chefe, chefe.direcaoX * VELOCIDADE_DA_INVESTIDA * segundos, chefe.direcaoZ * VELOCIDADE_DA_INVESTIDA * segundos, contexto);
    chefe.pose.investida = 1;
    chefe.pose.corrida = 1;
    chefe.pose.fasePasso += VELOCIDADE_DA_INVESTIDA * segundos * PASSOS_POR_METRO;
    if (!chefe.jaAcertou && medirDistanciaAteOJogador(chefe, contexto) < chefe.raio + 0.6) {
      chefe.jaAcertou = true;
      contexto.ferirJogador(ATAQUES_DO_CAPELOBO.investida.dano, chefe.x, chefe.z, 0.2);
    }
    const andou = Math.hypot(chefe.x - xAntes, chefe.z - zAntes);
    const bateu = segundos > 0 && andou < VELOCIDADE_DA_INVESTIDA * segundos * 0.4;
    if (bateu) contexto.tremerCamera(0.25);
    if (bateu || chefe.tempoNoEstado >= TEMPO_MAXIMO_DA_INVESTIDA) {
      chefe.tempoDeRecuperar = TEMPO_TONTO_DEPOIS_DA_INVESTIDA;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },

  // A língua estica até longe na frente dele e volta
  lingua(chefe, contexto) {
    const tempo = chefe.tempoNoEstado;
    let tamanho;
    if (tempo < TEMPO_DA_LINGUA_ESTICANDO) tamanho = tempo / TEMPO_DA_LINGUA_ESTICANDO;
    else if (tempo < TEMPO_DA_LINGUA_ESTICANDO + TEMPO_DA_LINGUA_ESTICADA) tamanho = 1;
    else tamanho = 1 - (tempo - TEMPO_DA_LINGUA_ESTICANDO - TEMPO_DA_LINGUA_ESTICADA) / TEMPO_DA_LINGUA_VOLTANDO;
    chefe.pose.mira = 1;
    chefe.pose.lingua = Math.max(0, tamanho);
    if (!chefe.jaAcertou && tempo >= TEMPO_DA_LINGUA_ESTICANDO) {
      chefe.jaAcertou = true;
      // O jogador está na faixa da língua? (na frente, até o alcance, perto da linha do meio)
      const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
      const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
      const naFrente = distanciaX * chefe.direcaoX + distanciaZ * chefe.direcaoZ;
      const deLado = Math.abs(distanciaX * chefe.direcaoZ - distanciaZ * chefe.direcaoX);
      // A língua derruba as árvores no caminho dela
      for (let distanciaNaLingua = 1; distanciaNaLingua <= ALCANCE_DA_LINGUA; distanciaNaLingua += 1) {
        contexto.derrubarArvores?.(chefe.x + chefe.direcaoX * distanciaNaLingua, chefe.z + chefe.direcaoZ * distanciaNaLingua, LARGURA_DA_LINGUA / 2, chefe.x, chefe.z);
      }
      if (naFrente > 0 && naFrente < ALCANCE_DA_LINGUA + 0.4 && deLado < LARGURA_DA_LINGUA / 2 + 0.35) {
        contexto.ferirJogador(ATAQUES_DO_CAPELOBO.lingua.dano, chefe.x, chefe.z, 0.1);
      }
    }
    if (tamanho <= 0) {
      chefe.tempoDeRecuperar = TEMPO_RECUPERANDO;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },

};

// Garras presas no chão: ele puxa tremendo e não ataca. A janela de vulnerabilidade.
function estadoPreso(chefe) {
  const tempoParaSoltar = TEMPO_PRESO - TEMPO_PARA_SOLTAR_AS_GARRAS;
  if (chefe.tempoNoEstado < tempoParaSoltar) {
    chefe.pose.crava = 1;
    chefe.pose.tremida = 0.5 + 0.5 * Math.abs(Math.sin(chefe.tempoNoEstado * 3)); // puxões
  } else {
    chefe.pose.crava = 1 - (chefe.tempoNoEstado - tempoParaSoltar) / TEMPO_PARA_SOLTAR_AS_GARRAS;
  }
  if (chefe.tempoNoEstado >= TEMPO_PRESO) {
    chefe.pausaAteAtacar = chefe.regras.pausaEntreAtaques;
    mudarDeEstado(chefe, estadoPerseguindo);
  }
}

// Depois de um ataque: parado, meio tonto (também é janela de vulnerabilidade)
function estadoRecuperando(chefe) {
  const proporcao = Math.min(chefe.tempoNoEstado / chefe.tempoDeRecuperar, 1);
  chefe.pose.tremida = 0.3 * (1 - proporcao);
  chefe.pose.investida = chefe.ataqueAtual === 'investida' ? 1 - proporcao : 0;
  chefe.pose.patadaEsquerda = chefe.ataqueAtual === 'garraRapida' ? 1 - proporcao : 0; // abaixa o braço
  if (proporcao >= 1) {
    chefe.pausaAteAtacar = chefe.regras.pausaEntreAtaques;
    mudarDeEstado(chefe, estadoPerseguindo);
  }
}

// Cai de lado, fica no chão e deixa as partes (GDD 11: com chance, não garantidas)
function estadoDerrotado(chefe, contexto) {
  if (chefe.podeSerAcertado) {
    chefe.podeSerAcertado = false;
    chefe.foiDerrotado = true;
    contexto.tremerCamera(0.4);
    chefe.aoSerDerrotado?.(chefe);
  }
  const queda = Math.min(chefe.tempoNoEstado / DURACAO_DA_QUEDA, 1);
  chefe.modelo.rotation.z = queda * queda * 1.45;
  chefe.modelo.position.y = obterAlturaDoChao(chefe.x, chefe.z) - 0.25 * queda;
  chefe.pose.tremida = 0.3 * (1 - queda);
  if (!chefe.jaAcertou && chefe.tempoNoEstado >= MOMENTO_DE_SOLTAR_AS_PARTES) {
    chefe.jaAcertou = true; // (reaproveitado: "já soltou as partes")
    contexto.soltarItens(sortearPartesDoCapelobo(), chefe.x + Math.sin(chefe.angulo) * 1.5, chefe.z + Math.cos(chefe.angulo) * 1.5);
  }
}

// Partes que ficam [PROPOSTA]: 1 garra sempre e outra com 50% (o pelo saiu do jogo, decisão do dono)
function sortearPartesDoCapelobo() {
  const partes = ['garraDoCapelobo'];
  if (Math.random() < 0.5) partes.push('garraDoCapelobo');
  return partes;
}

// ---------- Ajudantes ----------

function zerarPose(pose) {
  const fasePasso = pose.fasePasso;
  for (const chave of Object.keys(pose)) pose[chave] = 0;
  pose.fasePasso = fasePasso; // a passada continua de onde parou
}

// O jogador está na frente dele (meia-volta da frente), até o alcance?
function estaNaFrenteDoChefe(chefe, contexto, alcance) {
  const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
  const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
  const naFrente = distanciaX * chefe.direcaoX + distanciaZ * chefe.direcaoZ;
  return naFrente > -0.3 && Math.hypot(distanciaX, distanciaZ) < alcance;
}

function medirDistanciaAteOJogador(chefe, contexto) {
  return Math.hypot(contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z);
}

function andar(chefe, direcaoX, direcaoZ, velocidade, segundos, contexto) {
  const tamanho = Math.hypot(direcaoX, direcaoZ);
  if (tamanho < 0.0001) return;
  virarPara(chefe, direcaoX, direcaoZ, segundos);
  // Anda para onde está virado (vira devagar: faz curvas largas)
  const distancia = velocidade * segundos;
  moverChefe(chefe, Math.sin(chefe.angulo) * distancia, Math.cos(chefe.angulo) * distancia, contexto);
  chefe.pose.fasePasso += distancia * PASSOS_POR_METRO;
}

function moverChefe(chefe, deslocamentoX, deslocamentoZ, contexto) {
  const posicao = chefe.modelo.position;
  posicao.x = chefe.x + deslocamentoX;
  posicao.z = chefe.z + deslocamentoZ;
  manterDentroDoMapa(posicao, contexto.limiteDoMapa - 0.5, contexto.obstaculos);
  chefe.x = posicao.x;
  chefe.z = posicao.z;
}

function virarPara(chefe, direcaoX, direcaoZ, segundos) {
  if (Math.hypot(direcaoX, direcaoZ) < 0.0001) return;
  const anguloDesejado = Math.atan2(direcaoX, direcaoZ);
  const diferenca = Math.atan2(Math.sin(anguloDesejado - chefe.angulo), Math.cos(anguloDesejado - chefe.angulo));
  chefe.angulo += diferenca * (1 - Math.exp(-chefe.regras.velocidadeDeVirar * segundos));
  chefe.modelo.rotation.y = chefe.angulo;
}

// O chefe não entra dentro do jogador
function afastarDoJogador(chefe, contexto) {
  const distanciaX = chefe.x - contexto.posicaoDoJogador.x;
  const distanciaZ = chefe.z - contexto.posicaoDoJogador.z;
  const distancia = Math.hypot(distanciaX, distanciaZ);
  const minimo = chefe.raio + 0.4;
  if (distancia < minimo && distancia > 0.0001) {
    const empurrao = (minimo - distancia) / distancia;
    moverChefe(chefe, distanciaX * empurrao, distanciaZ * empurrao, contexto);
  }
}
