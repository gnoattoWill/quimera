// Mula-sem-cabeça (GDD 12.3, Caatinga ★2): segundo chefe. Usa a mesma IA do Capelobo
// (chefes.js: escolha do golpe pela posição, fúria, cansaço, partes que quebram e manca com
// pouca vida). Aqui fica só a FICHA dela: números, ataques, poses e os efeitos de fogo.
//
// Ataques:
// - rolar: enrola como tatu-bola e rola em linha reta, quicando nas paredes (até 3 vezes).
//   No fim fica de costas, tonta, com a barriga para cima: a janela grande para bater;
// - pisotão: empina e bate as patas da frente; o chão solta uma onda de choque que se espalha
//   (pule ou fique longe);
// - coice: patada para trás em quem está nas costas dela;
// - jato de fogo: solta fogo pela labareda do pescoço, varrendo devagar; deixa chão em brasa.
// O fogo só tira vida (sem queimadura que continua), decisão do dono.
//
// TODOS os números de ajuste da Mula ficam aqui no topo.
import * as THREE from 'three';
import { criarModeloDaMula, posarMula, posarAgarraoDaMula } from './mula.js';
import {
  criarChefe, mudarDeEstado, voltarAPerseguir, ferirComOAtaque, MULTIPLICADOR_DO_DANO_DOS_CHEFES, estadoRecuperando, medirDistanciaAteOJogador,
  moverChefe, virarPara, ESTADOS_DO_CHEFE,
} from './chefes.js';
import { obterAlturaDoChao } from './terreno.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

const REGRAS_DA_MULA = {
  nome: 'Mula-sem-cabeça',
  ehFeminino: true, // "MULA-SEM-CABEÇA DERROTADA!"
  vidaMaxima: 3600, // versão 0.20.15: o dobro (antes 1800)
  raio: 1.1,
  alturaDoNumero: 3.2,
  velocidadeAndando: 1.4,
  velocidadeCorrendo: 3.2, // mais rápida que o Capelobo, ainda mais lenta que o jogador (5,5)
  velocidadeDeVirar: 3.2,
  raioDaPatrulha: 3,
  distanciaDeVisao: 10,
  distanciaMinimaDoJogador: 1.7,
  proporcaoDoDanoProtegido: 0.5, // carapaça: fora da janela leva metade do dano
  // Carapaça de tatu resiste a corte; pancada racha as placas [PROPOSTA]
  pausaEntreAtaques: 0.6,
  vidaPerdidaComTodosOsMachucados: 0.85,
};

const ESCOLHAS_DE_LONGE = { rolar: 5, aproximar: 3 };
const ESCOLHAS_DA_MULA = {
  'frente-perto': { pisotao: 4, jatoDeFogo: 3 },
  'frente-medio': { jatoDeFogo: 5, rolar: 2 },
  'frente-longe': ESCOLHAS_DE_LONGE,
  'lado-perto': { pisotao: 5, virar: 2 },
  'lado-medio': { virar: 3, aproximar: 2 },
  'lado-longe': ESCOLHAS_DE_LONGE,
  'atras-perto': { coice: 6, pisotao: 2 },
  'atras-medio': { virar: 3, aproximar: 2 },
  'atras-longe': ESCOLHAS_DE_LONGE,
};

const ATAQUES_DA_MULA = {
  rolar: { tempoDeAviso: 0.9, recarga: 7, dano: 24, giraNoAviso: true },
  pisotao: { tempoDeAviso: 0.8, recarga: 4, dano: 22, giraNoAviso: true },
  coice: { tempoDeAviso: 0.55, recarga: 4, dano: 26, giraNoAviso: false },
  // dano de CADA toque do jato (a cada 0,25 s dentro do fogo)
  jatoDeFogo: { tempoDeAviso: 0.7, recarga: 6, dano: 7, giraNoAviso: true },
};

// Rolar
const VELOCIDADE_ROLANDO = 10;
const TEMPO_MAXIMO_ROLANDO = 2.6;
const QUIQUES_MAXIMOS = 3; // bate na parede e volta; na 4ª batida para
const TEMPO_DE_COSTAS = 2.8; // tonta de barriga para cima (vulnerável)
const TEMPO_PARA_DESENROLAR = 0.3;
const TEMPO_PARA_DESVIRAR = 0.6;
// Pisotão
const MOMENTO_DO_PISAO = 0.15;
const RAIO_DO_PISAO = 2.4;
const DISTANCIA_DO_PISAO = 1.2; // as patas caem um pouco na frente dela
const RAIO_FINAL_DA_ONDA = 7.5;
const DURACAO_DA_ONDA = 0.6;
const LARGURA_DA_ONDA = 0.6;
const DANO_DA_ONDA = 14;
const ALTURA_PARA_PULAR_A_ONDA = 0.4; // no ar, mais alto que isto, a onda passa por baixo
const TEMPO_RECUPERANDO_DO_PISOTAO = 0.8;
// Coice
const MOMENTO_DO_COICE = 0.1;
const ALCANCE_DO_COICE = 3.2;
const LARGURA_DO_COICE = 1.6;
const TEMPO_RECUPERANDO_DO_COICE = 0.6;
// Jato de fogo
const DURACAO_DO_JATO = 1.4;
const ALCANCE_DO_JATO = 5.5;
const RAIO_DA_PONTA_DO_JATO = 0.9;
const INTERVALO_DOS_TOQUES_DO_JATO = 0.25;
const GIRO_DO_JATO = 0.35; // varre devagar seguindo o jogador
const TEMPO_RECUPERANDO_DO_JATO = 0.7;
// Chão em brasa (deixado pelo jato)
const QUANTIDADE_DE_BRASAS = 8;
const RAIO_DA_BRASA = 0.9;
const DURACAO_DA_BRASA = 5;
const INTERVALO_DAS_BRASAS = 0.3;
const DANO_DA_BRASA = 6;
const INTERVALO_DO_DANO_DA_BRASA = 0.6;

// Partes: cabeça (a coleira de latão cai) e patas da frente (a ferradura cai). O rabo não quebra
// mais (versão 0.20.21, decisão do dono).
const REGRAS_DAS_PARTES = {
  cabeca: { danoParaQuebrar: 280 },
  pataDireita: { danoParaQuebrar: 240 },
  pataEsquerda: { danoParaQuebrar: 240 },
};
const FERRADURAS_POR_PARTE_QUEBRADA = 1;

export function criarMula(cena, x, z, opcoes) {
  const chefe = criarChefe(cena, x, z, opcoes, FICHA_DA_MULA);
  chefe.efeitosDoFogo = criarEfeitosDoFogo(cena);
  return chefe;
}

// ---------- Efeitos de fogo (criados uma vez; reaproveitados) ----------

function criarMaterialDoFogo(cor, opacidade) {
  return aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
    color: cor, transparent: true, opacity: opacidade, depthWrite: false, side: THREE.DoubleSide,
  }));
}

function criarEfeitosDoFogo(cena) {
  // Jato: cone com a ponta na labareda, abrindo para a frente (+z)
  const geometriaDoJato = new THREE.ConeGeometry(RAIO_DA_PONTA_DO_JATO, ALCANCE_DO_JATO, 7, 1, true);
  geometriaDoJato.translate(0, -ALCANCE_DO_JATO / 2, 0);
  geometriaDoJato.rotateX(-Math.PI / 2);
  const jato = new THREE.Group();
  const jatoDeFora = new THREE.Mesh(geometriaDoJato, criarMaterialDoFogo(0xff6a1a, 0.55));
  const jatoDeDentro = new THREE.Mesh(geometriaDoJato, criarMaterialDoFogo(0xffd060, 0.7));
  jatoDeDentro.scale.set(0.5, 0.5, 0.95);
  jato.add(jatoDeFora, jatoDeDentro);
  jato.visible = false;
  cena.add(jato);

  // Brasas no chão
  const geometriaDaBrasa = new THREE.CircleGeometry(RAIO_DA_BRASA, 8);
  geometriaDaBrasa.rotateX(-Math.PI / 2);
  const brasas = [];
  for (let i = 0; i < QUANTIDADE_DE_BRASAS; i++) {
    const malha = new THREE.Mesh(geometriaDaBrasa, criarMaterialDoFogo(0xff5a10, 0));
    malha.visible = false;
    cena.add(malha);
    brasas.push({ malha, idade: DURACAO_DA_BRASA, x: 0, z: 0 });
  }

  // Onda de choque do pisotão: anel no chão que cresce
  const geometriaDaOnda = new THREE.RingGeometry(0.85, 1, 24);
  geometriaDaOnda.rotateX(-Math.PI / 2);
  const malhaDaOnda = new THREE.Mesh(geometriaDaOnda, criarMaterialDoFogo(0xffe0a0, 0));
  malhaDaOnda.visible = false;
  cena.add(malhaDaOnda);

  return {
    jato, brasas, proximaBrasa: 0, tempoAteABrasa: 0, tempoAteQueimar: 0,
    onda: { malha: malhaDaOnda, ativa: false, idade: 0, x: 0, z: 0, jaAcertou: false },
  };
}

function soltarBrasa(efeitos, x, z) {
  const brasa = efeitos.brasas[efeitos.proximaBrasa];
  efeitos.proximaBrasa = (efeitos.proximaBrasa + 1) % efeitos.brasas.length;
  brasa.idade = 0;
  brasa.x = x;
  brasa.z = z;
  brasa.malha.position.set(x, obterAlturaDoChao(x, z) + 0.04, z);
  brasa.malha.visible = true;
}

function comecarOnda(efeitos, x, z) {
  const onda = efeitos.onda;
  onda.ativa = true;
  onda.idade = 0;
  onda.x = x;
  onda.z = z;
  onda.jaAcertou = false;
  onda.malha.position.set(x, obterAlturaDoChao(x, z) + 0.06, z);
  onda.malha.visible = true;
}

// O jogador está no chão (não pulando)?
function estaNoChao(contexto) {
  const posicao = contexto.posicaoDoJogador;
  return posicao.y - obterAlturaDoChao(posicao.x, posicao.z, posicao.y) < ALTURA_PARA_PULAR_A_ONDA;
}

// Brasas e onda: continuam mesmo depois do golpe (chamado a cada quadro pela IA)
function atualizarEfeitosDoFogo(chefe, segundos, contexto) {
  const efeitos = chefe.efeitosDoFogo;
  if (!efeitos) return;
  const jogador = contexto.posicaoDoJogador;
  // Brasas: apagam aos poucos; queimam quem pisa nelas
  efeitos.tempoAteQueimar = Math.max(0, efeitos.tempoAteQueimar - segundos);
  for (const brasa of efeitos.brasas) {
    if (brasa.idade >= DURACAO_DA_BRASA) continue;
    brasa.idade += segundos;
    const proporcao = brasa.idade / DURACAO_DA_BRASA;
    brasa.malha.material.opacity = 0.7 * (1 - proporcao * proporcao);
    brasa.malha.scale.setScalar(1 + 0.06 * Math.sin(brasa.idade * 9));
    if (proporcao >= 1) {
      brasa.malha.visible = false;
      continue;
    }
    if (efeitos.tempoAteQueimar <= 0 && !chefe.foiDerrotado && estaNoChao(contexto)
      && Math.hypot(jogador.x - brasa.x, jogador.z - brasa.z) < RAIO_DA_BRASA) {
      efeitos.tempoAteQueimar = INTERVALO_DO_DANO_DA_BRASA;
      contexto.ferirJogador(Math.round(DANO_DA_BRASA * MULTIPLICADOR_DO_DANO_DOS_CHEFES), brasa.x, brasa.z, 0.05); // fogo no chão: só queima, não lança
    }
  }
  // Onda de choque: cresce do pisão até longe; acerta uma vez quem está no chão no anel
  const onda = efeitos.onda;
  if (onda.ativa) {
    onda.idade += segundos;
    const proporcao = Math.min(onda.idade / DURACAO_DA_ONDA, 1);
    const raio = RAIO_DO_PISAO + (RAIO_FINAL_DA_ONDA - RAIO_DO_PISAO) * proporcao;
    onda.malha.scale.setScalar(raio);
    onda.malha.material.opacity = 0.8 * (1 - proporcao);
    const distancia = Math.hypot(jogador.x - onda.x, jogador.z - onda.z);
    if (!onda.jaAcertou && !chefe.foiDerrotado && Math.abs(distancia - raio) < LARGURA_DA_ONDA && estaNoChao(contexto)) {
      onda.jaAcertou = true;
      contexto.ferirJogador(Math.round(DANO_DA_ONDA * MULTIPLICADOR_DO_DANO_DOS_CHEFES), onda.x, onda.z, 0.1, undefined, false, true);
    }
    if (proporcao >= 1) {
      onda.ativa = false;
      onda.malha.visible = false;
    }
  }
  // O jato só aparece enquanto ela está soltando fogo
  const estaSoltandoFogo = chefe.estado === ESTADOS_DO_CHEFE.estadoAtacando && chefe.ataqueAtual === 'jatoDeFogo';
  efeitos.jato.visible = estaSoltandoFogo;
}

function esconderEfeitosDoFogo(chefe) {
  const efeitos = chefe.efeitosDoFogo;
  if (!efeitos) return;
  efeitos.jato.visible = false;
  for (const brasa of efeitos.brasas) {
    brasa.idade = DURACAO_DA_BRASA;
    brasa.malha.visible = false;
  }
  efeitos.onda.ativa = false;
  efeitos.onda.malha.visible = false;
}

// ---------- Avisos e golpes ----------

function posarAvisoDaMula(chefe, subida, tremidaDoAviso) {
  const pose = chefe.pose;
  if (chefe.ataqueAtual === 'rolar') {
    // Enrola e começa a girar no lugar, cada vez mais rápido
    pose.bola = subida;
    chefe.giroDaBola = 4 * chefe.tempoNoEstado * chefe.tempoNoEstado;
    pose.giroDaBola = chefe.giroDaBola;
    pose.tremida = tremidaDoAviso;
  } else if (chefe.ataqueAtual === 'pisotao') {
    pose.empina = subida;
    pose.tremida = tremidaDoAviso;
  } else if (chefe.ataqueAtual === 'coice') {
    pose.preparoCoice = subida;
    pose.tremida = tremidaDoAviso;
  } else if (chefe.ataqueAtual === 'jatoDeFogo') {
    pose.mira = subida;
    pose.jato = 0.3 * subida; // a labareda incha antes de soltar
  }
}

const posicaoDaBoca = new THREE.Vector3();

const ATAQUES_EM_ACAO = {
  // Rola em linha reta. Bateu na parede (ou pedra): volta pelo eixo bloqueado. Cada passada
  // pode acertar uma vez. Depois da última batida (ou do tempo), fica de costas, tonta.
  rolar(chefe, contexto, segundos) {
    const pose = chefe.pose;
    pose.bola = 1;
    const xAntes = chefe.x;
    const zAntes = chefe.z;
    const passo = VELOCIDADE_ROLANDO * segundos;
    contexto.derrubarArvores?.(chefe.x + chefe.direcaoX * 1.1, chefe.z + chefe.direcaoZ * 1.1, 1.0, chefe.x, chefe.z);
    moverChefe(chefe, chefe.direcaoX * passo, chefe.direcaoZ * passo, contexto);
    const andouX = chefe.x - xAntes;
    const andouZ = chefe.z - zAntes;
    chefe.giroDaBola += Math.hypot(andouX, andouZ) / 1.0;
    pose.giroDaBola = chefe.giroDaBola;
    chefe.angulo = Math.atan2(chefe.direcaoX, chefe.direcaoZ);
    chefe.modelo.rotation.y = chefe.angulo;
    if (!chefe.jaAcertou && medirDistanciaAteOJogador(chefe, contexto) < chefe.raio + 0.6) {
      chefe.jaAcertou = true;
      ferirComOAtaque(chefe, contexto, 'rolar', 0.2);
    }
    const bateu = segundos > 0 && Math.hypot(andouX, andouZ) < passo * 0.4;
    if (bateu) {
      contexto.tremerCamera(0.25);
      chefe.quiquesDados++;
      if (chefe.quiquesDados > QUIQUES_MAXIMOS) {
        mudarDeEstado(chefe, estadoDeCostas);
        return;
      }
      // Volta pelo eixo que travou (como bola de bilhar); se travou nos dois, volta reto
      const travouX = Math.abs(andouX) < Math.abs(chefe.direcaoX * passo) * 0.4;
      const travouZ = Math.abs(andouZ) < Math.abs(chefe.direcaoZ * passo) * 0.4;
      if (travouX && !travouZ) chefe.direcaoX = -chefe.direcaoX;
      else if (travouZ && !travouX) chefe.direcaoZ = -chefe.direcaoZ;
      else {
        chefe.direcaoX = -chefe.direcaoX;
        chefe.direcaoZ = -chefe.direcaoZ;
      }
      chefe.jaAcertou = false; // a volta pode acertar de novo
    }
    if (chefe.tempoNoEstado >= TEMPO_MAXIMO_ROLANDO) mudarDeEstado(chefe, estadoDeCostas);
  },

  // As patas da frente batem no chão: dano em volta e a onda de choque sai dali
  pisotao(chefe, contexto) {
    const tempo = chefe.tempoNoEstado;
    const descida = Math.min(tempo / MOMENTO_DO_PISAO, 1);
    chefe.pose.empina = 1 - descida;
    chefe.pose.pisao = descida;
    if (!chefe.jaAcertou && descida >= 1) {
      chefe.jaAcertou = true;
      const centroX = chefe.x + chefe.direcaoX * DISTANCIA_DO_PISAO;
      const centroZ = chefe.z + chefe.direcaoZ * DISTANCIA_DO_PISAO;
      contexto.tremerCamera(0.35);
      contexto.derrubarArvores?.(centroX, centroZ, RAIO_DO_PISAO, chefe.x, chefe.z);
      const distancia = Math.hypot(contexto.posicaoDoJogador.x - centroX, contexto.posicaoDoJogador.z - centroZ);
      // A onda de fogo nasce no lugar de verdade (a Mula cresceu 1,5 vez na versão 0.20.50)
      comecarOnda(chefe.efeitosDoFogo, chefe.x + chefe.direcaoX * DISTANCIA_DO_PISAO * chefe.escala, chefe.z + chefe.direcaoZ * DISTANCIA_DO_PISAO * chefe.escala);
      if (distancia < RAIO_DO_PISAO) {
        ferirComOAtaque(chefe, contexto, 'pisotao', 0.15);
        chefe.efeitosDoFogo.onda.jaAcertou = true; // quem levou o pisão não leva a onda junto
      }
    }
    if (tempo >= MOMENTO_DO_PISAO + 0.35) {
      chefe.tempoDeRecuperar = TEMPO_RECUPERANDO_DO_PISOTAO;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },

  // Coice: as patas de trás chutam para trás. Acerta quem está nas costas dela.
  coice(chefe, contexto) {
    const tempo = chefe.tempoNoEstado;
    const ida = Math.min(tempo / MOMENTO_DO_COICE, 1);
    chefe.pose.preparoCoice = 1 - ida;
    chefe.pose.coice = ida;
    if (!chefe.jaAcertou && ida >= 1) {
      chefe.jaAcertou = true;
      contexto.tremerCamera(0.15);
      contexto.derrubarArvores?.(chefe.x - chefe.direcaoX * 2, chefe.z - chefe.direcaoZ * 2, 1.2, chefe.x, chefe.z);
      const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
      const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
      const naFrente = distanciaX * chefe.direcaoX + distanciaZ * chefe.direcaoZ;
      const deLado = Math.abs(distanciaX * chefe.direcaoZ - distanciaZ * chefe.direcaoX);
      if (naFrente < -0.3 && naFrente > -ALCANCE_DO_COICE && deLado < LARGURA_DO_COICE) {
        ferirComOAtaque(chefe, contexto, 'coice', 0.15);
      }
    }
    if (tempo >= MOMENTO_DO_COICE + 0.3) {
      chefe.tempoDeRecuperar = TEMPO_RECUPERANDO_DO_COICE;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },

  // Fogo pela labareda: cone na frente dela, varrendo devagar para o jogador.
  // Toca o jogador a cada 0,25 s e deixa brasas no chão onde o fogo bate.
  jatoDeFogo(chefe, contexto, segundos) {
    const pose = chefe.pose;
    const efeitos = chefe.efeitosDoFogo;
    pose.mira = 1;
    pose.jato = 1;
    virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos * GIRO_DO_JATO);
    chefe.direcaoX = Math.sin(chefe.angulo);
    chefe.direcaoZ = Math.cos(chefe.angulo);
    // O cone sai da labareda, apontando para a frente e um pouco para baixo
    chefe.ficha.posar(chefe.partes, pose, chefe);
    chefe.partes.labareda.getWorldPosition(posicaoDaBoca);
    const alturaDaBoca = posicaoDaBoca.y - obterAlturaDoChao(chefe.x, chefe.z);
    efeitos.jato.position.copy(posicaoDaBoca);
    efeitos.jato.rotation.set(Math.atan2(alturaDaBoca, ALCANCE_DO_JATO), chefe.angulo, 0, 'YXZ');
    const chama = 1 + 0.08 * Math.sin(chefe.tempoNoEstado * 40);
    efeitos.jato.scale.set(chama, chama, 1);
    // Toque no jogador: dentro do cone (no chão, visto de cima)
    chefe.tempoAteOToqueDoJato -= segundos;
    if (chefe.tempoAteOToqueDoJato <= 0) {
      chefe.tempoAteOToqueDoJato = INTERVALO_DOS_TOQUES_DO_JATO;
      const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
      const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
      const naFrente = distanciaX * chefe.direcaoX + distanciaZ * chefe.direcaoZ;
      const deLado = Math.abs(distanciaX * chefe.direcaoZ - distanciaZ * chefe.direcaoX);
      if (naFrente > 0.5 && naFrente < ALCANCE_DO_JATO + 1 && deLado < 0.4 + naFrente * (RAIO_DA_PONTA_DO_JATO / ALCANCE_DO_JATO)) {
        ferirComOAtaque(chefe, contexto, 'jatoDeFogo', 0.05);
      }
    }
    // Brasas onde o fogo bate no chão
    efeitos.tempoAteABrasa -= segundos;
    if (efeitos.tempoAteABrasa <= 0) {
      efeitos.tempoAteABrasa = INTERVALO_DAS_BRASAS;
      const distanciaDaBrasa = ALCANCE_DO_JATO * (0.6 + 0.3 * Math.random()) * chefe.escala; // no tamanho de verdade
      soltarBrasa(efeitos, chefe.x + chefe.direcaoX * distanciaDaBrasa, chefe.z + chefe.direcaoZ * distanciaDaBrasa);
    }
    if (chefe.tempoNoEstado >= DURACAO_DO_JATO) {
      chefe.tempoDeRecuperar = TEMPO_RECUPERANDO_DO_JATO;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },
};

// Depois de rolar: desenrola de barriga para cima, sacode as patas no ar e desvira.
// A janela grande de vulnerabilidade da Mula.
function estadoDeCostas(chefe) {
  const tempo = chefe.tempoNoEstado;
  const pose = chefe.pose;
  pose.bola = Math.max(0, 1 - tempo / TEMPO_PARA_DESENROLAR);
  pose.giroDaBola = chefe.giroDaBola;
  pose.deCostas = Math.min(1, (TEMPO_DE_COSTAS - tempo) / TEMPO_PARA_DESVIRAR);
  pose.tremida = tempo < 0.3 ? 0.4 : 0;
  if (tempo >= TEMPO_DE_COSTAS) voltarAPerseguir(chefe);
}
estadoDeCostas.ehVulneravel = true;

function posarRecuperandoDaMula(chefe, proporcao) {
  const pose = chefe.pose;
  if (chefe.ataqueAtual === 'pisotao') pose.pisao = 1 - proporcao;
  if (chefe.ataqueAtual === 'coice') pose.coice = 1 - proporcao;
  if (chefe.ataqueAtual === 'jatoDeFogo') pose.mira = 1 - proporcao;
}

// Partes que ficam [PROPOSTA]: 1 ferradura em brasa sempre e outra com 50%, mais 1 por parte
// quebrada na luta
function sortearPartesDaMula(partesQuebradas) {
  const partes = ['ferraduraEmBrasa'];
  if (Math.random() < 0.5) partes.push('ferraduraEmBrasa');
  for (let i = 0; i < partesQuebradas * FERRADURAS_POR_PARTE_QUEBRADA; i++) partes.push('ferraduraEmBrasa');
  return partes;
}

const FICHA_DA_MULA = {
  regras: REGRAS_DA_MULA,
  ataques: ATAQUES_DA_MULA,
  escolhas: ESCOLHAS_DA_MULA,
  ataquesEmAcao: ATAQUES_EM_ACAO,
  regrasDasPartes: REGRAS_DAS_PARTES,
  criarModelo: criarModeloDaMula,
  posar: posarMula,
  posarAgarrao: posarAgarraoDaMula,
  acharPontoDoAgarrao: acharPontoDoAgarraoDaMula,
  passosPorMetro: 1.8,
  poseInicial: {
    bola: 0, giroDaBola: 0, deCostas: 0, empina: 0, pisao: 0, preparoCoice: 0, coice: 0, mira: 0, jato: 0, tempoDoFogo: 0,
  },
  posarAviso: posarAvisoDaMula,
  posarRecuperando: posarRecuperandoDaMula,
  aoComecarAtaque(chefe, nome) {
    chefe.quiquesDados = 0;
    chefe.tempoAteOToqueDoJato = 0;
    if (nome === 'rolar') chefe.giroDaBola = 0;
  },
  // Cada quadro: o fogo treme, os efeitos andam e, rolando, ela passa pelo jogador sem ser empurrada
  atualizarSempre(chefe, segundos, contexto) {
    chefe.tempoDoFogo = (chefe.tempoDoFogo || 0) + segundos;
    chefe.pose.tempoDoFogo = chefe.tempoDoFogo;
    chefe.naoAfastaDoJogador = chefe.estado === ESTADOS_DO_CHEFE.estadoAtacando && chefe.ataqueAtual === 'rolar';
    atualizarEfeitosDoFogo(chefe, segundos, contexto);
  },
  reiniciar(chefe) {
    chefe.giroDaBola = 0;
    chefe.quiquesDados = 0;
    chefe.tempoAteOToqueDoJato = 0;
    chefe.naoAfastaDoJogador = false;
    esconderEfeitosDoFogo(chefe);
  },
  // O bafo do cansaço sai da labareda (fumaça)
  acharBoca(partes, posicao, direcao, giro) {
    partes.labareda.getWorldPosition(posicao);
    partes.corpo.getWorldQuaternion(giro);
    direcao.set(0, 0.3, 1).applyQuaternion(giro).normalize();
  },
  sortearPartes: sortearPartesDaMula,
};

// O peito de quem está agarrado: entre os joelhos das patas da frente
const posicaoDoOutroJoelho = new THREE.Vector3();
function acharPontoDoAgarraoDaMula(partes, ponto) {
  partes.canelaDianteiraDireita.getWorldPosition(ponto);
  partes.canelaDianteiraEsquerda.getWorldPosition(posicaoDoOutroJoelho);
  ponto.add(posicaoDoOutroJoelho).multiplyScalar(0.5);
}
