// Mobs pequenos (GDD 12): IA mais simples que a dos chefes, como máquina de estados
// (um estado por função). Primeiro mob: a seriema (Cerrado). Depois: o cachorro-do-mato
// (Caatinga, versão 0.20.0), com a mesma IA e números próprios (TIPOS_DE_MOB).
//
//   patrulhando ──vê o jogador──▶ perseguindo ──chegou perto──▶ avisando ──▶ bicando ──▶ recuperando
//        ▲                            │                                                      │
//        └────jogador fugiu longe─────┘◀──────────────────────────────────────────────────────┘
//   levou golpe ▶ atordoado ▶ (vida baixa? fugindo : perseguindo)
//   fugindo ──depois de tempoDaFuga──▶ perseguindo (foge uma vez só; depois luta até o fim)
//   vida zerada ▶ morrendo (cai e deixa carne) ▶ esperandoParaVoltar ▶ reaparece em casa
//   (mobs invocados por chefes não voltam: ficam guardados até a próxima invocação)
import { criarModeloDaSeriema, posarSeriema } from './seriema.js';
import { criarModeloDoCachorroDoMato, posarCachorroDoMato } from './cachorroDoMato.js';
import { manterDentroDoMapa } from './jogador.js';
import { lancarNoAr, estaNoAr } from './terreno.js';
import { obterAlturaDoChao } from './terreno.js';

// Valores da seriema [PROPOSTA]
const REGRAS_DA_SERIEMA = {
  vidaMaxima: 120, // 3 golpes
  dano: 10,
  velocidadeAndando: 1.1,
  velocidadeCorrendo: 3.6,
  velocidadeFugindo: 4.6, // um pouco mais lenta que o jogador (5,5): dá para alcançar
  raioDaPatrulha: 2.5,
  distanciaDeVisao: 5.5,
  distanciaParaDesistir: 9,
  distanciaParaAtacar: 1.7, // para longe o bastante para ser vista na frente do jogador
  alcanceDaBicada: 1.5,
  avancoDaBicada: 0.6, // bote para a frente
  tempoDeAviso: 0.55, // dá tempo de sair do caminho
  tempoDaBicada: 0.2,
  tempoDeRecuperar: 0.8, // a hora boa para bater
  tempoAtordoada: 0.35,
  proporcaoDeVidaParaFugir: 0.35, // depois de 2 golpes ela foge
  distanciaSegura: 7,
  tempoDaFuga: 3.5, // segundos fugindo/vigiando antes de voltar a lutar
  tempoParaReaparecer: 10,
  raio: 0.35,
  // Tipos de dano (GDD 9.6): ave leve, de penas finas. 1 = normal, mais = fraca, menos = resiste [PROPOSTA]
  fraquezas: { cortante: 1, perfurante: 1.25, contundente: 1 },
  tempoAtordoadaComPancada: 0.8, // golpe contundente atordoa mais
};
// Cachorro-do-mato [PROPOSTA]: mais rápido e com um bote mais comprido que a bicada da seriema,
// mas avisa do mesmo jeito (abaixa a frente e mostra os dentes). Pelo grosso: resiste um pouco
// à pancada; a pele fina corta fácil.
const REGRAS_DO_CACHORRO_DO_MATO = {
  ...REGRAS_DA_SERIEMA,
  vidaMaxima: 140, // 3 a 4 golpes
  dano: 12,
  velocidadeAndando: 1.3,
  velocidadeCorrendo: 4.2,
  velocidadeFugindo: 5.0,
  distanciaDeVisao: 6.5,
  distanciaParaAtacar: 2.0,
  alcanceDaBicada: 1.6,
  avancoDaBicada: 1.1, // o bote: pula para a frente
  tempoDeAviso: 0.5,
  tempoDaBicada: 0.24,
  tempoDeRecuperar: 0.7,
  raio: 0.4,
  fraquezas: { cortante: 1.25, perfurante: 1, contundente: 0.85 },
};

// Cada tipo de mob: os números, o modelo e a pose (a IA é a mesma para todos)
export const TIPOS_DE_MOB = {
  seriema: { regras: REGRAS_DA_SERIEMA, criarModelo: criarModeloDaSeriema, posar: posarSeriema },
  cachorroDoMato: { regras: REGRAS_DO_CACHORRO_DO_MATO, criarModelo: criarModeloDoCachorroDoMato, posar: posarCachorroDoMato },
};

const ANGULO_DA_BICADA = 0.8; // radianos para cada lado da frente
const VELOCIDADE_DE_VIRAR = 8;
const PASSOS_POR_METRO = 4.5; // quanto a fase do passo anda por metro percorrido
const DURACAO_DO_TOMBO = 0.35;
const TEMPO_CAIDA_NO_CHAO = 1.0;
const DISTANCIA_MINIMA_DO_JOGADOR = 0.75; // a seriema não entra dentro do jogador
const ALTURA_PARA_SE_EMPURRAR = 1.2; // metros: mais que isso de diferença, um passa por baixo do outro

// posicoes: [[x, z, y], ...] onde cada mob mora (y: altura do chão dela; sem y, o chão do andar 0). opcoes: as mesmas do mapa (curvatura).
// quantidadeGuardada: mobs a mais, escondidos, para os chefes invocarem (etapa 11).
// tipoDoMob: 'seriema' ou 'cachorroDoMato' (TIPOS_DE_MOB).
export function criarMobsDoMapa(cena, posicoes, opcoes, quantidadeGuardada = 0, tipoDoMob = 'seriema') {
  const tipo = TIPOS_DE_MOB[tipoDoMob] || TIPOS_DE_MOB.seriema;
  const mobs = posicoes.map(([x, z, y]) => criarMob(tipo, x, z, y, opcoes));
  for (let i = 0; i < quantidadeGuardada; i++) {
    const mob = criarMob(tipo, 0, 0, undefined, opcoes);
    mob.reaparece = false;
    guardarMob(mob);
    mobs.push(mob);
  }
  for (const mob of mobs) cena.add(mob.modelo);

  // contexto: { posicaoDoJogador, limiteDoMapa, obstaculos, ferirJogador(dano, x, z, tremor, y), soltarItens(tipos, x, z, y) }
  function atualizar(segundosDesdeUltimoQuadro, contexto) {
    for (const mob of mobs) {
      mob.tempoNoEstado += segundosDesdeUltimoQuadro;
      mob.estado(mob, contexto, segundosDesdeUltimoQuadro);
      if (mob.carneParaSoltar) {
        mob.carneParaSoltar = false;
        contexto.soltarItens(['carne'], mob.x, mob.z, mob.modelo.position.y);
      }
    }
    separarMobs(mobs, contexto);
  }

  // Um chefe chama um mob guardado para o lugar (x, z). Devolve false se não houver nenhum livre.
  function invocarMob(x, z, y = 0) {
    const mob = mobs.find((mobDaLista) => mobDaLista.estado === estadoGuardado);
    if (!mob) return false;
    colocarMobEmCasa(mob, x, z, y);
    mudarDeEstado(mob, estadoPerseguindo);
    return true;
  }

  // Volta tudo ao começo (ao entrar de novo no mapa)
  function reiniciar() {
    for (const mob of mobs) {
      if (mob.reaparece) {
        colocarMobEmCasa(mob, mob.casa.x, mob.casa.z, mob.casa.y);
        mudarDeEstado(mob, estadoPatrulhando);
      } else {
        guardarMob(mob);
      }
    }
  }

  return { mobs, atualizar, invocarMob, reiniciar };
}

function criarMob(tipo, x, z, y, opcoes) {
  const { modelo, partes } = tipo.criarModelo(opcoes);
  const regras = tipo.regras;
  modelo.position.set(x, y ?? obterAlturaDoChao(x, z), z);
  const mob = {
    modelo,
    partes,
    regras,
    posarModelo: tipo.posar,
    casa: { x, z, y: modelo.position.y },
    x,
    z,
    raio: regras.raio,
    vida: regras.vidaMaxima,
    angulo: Math.random() * Math.PI * 2,
    estado: estadoPatrulhando,
    tempoNoEstado: 0,
    destino: null,
    tempoDeEspera: 0,
    fasePasso: 0,
    corrida: 0,
    aviso: 0,
    bicada: 0,
    jaBicou: false,
    empurraoX: 0,
    empurraoZ: 0,
    podeSerAcertado: true,
    jaFugiu: false, // foge uma vez só por vida
    carneParaSoltar: false,
    reaparece: true, // false: mob invocado, que fica guardado depois de morrer
    aoLevarGolpe: null, // a tela coloca aqui o que fazer (mostrar o número do dano)
    aoMorrer: null, // a tela coloca aqui o que fazer quando ele morre (contar na caçada)

    tempoAtordoada: regras.tempoAtordoada, // muda com o tipo de dano do golpe

    // Ataque pesado do jogador (decisão do dono): joga a seriema para o alto. Fica atordoada
    // até cair no chão. Golpes no ar dão um quique e mantêm ela lá em cima.
    lancarParaCima(velocidade) {
      if (!mob.podeSerAcertado) return;
      lancarNoAr(mob.modelo.position, velocidade);
    },
    estaNoAr() {
      return estaNoAr(mob.modelo.position);
    },

    // Chamado pelo combate (mesma forma dos bonecos). tipoDeDano: 'cortante', 'perfurante' ou
    // 'contundente' (multiplica pelas fraquezas; a pancada atordoa mais).
    receberGolpe(dano, frenteX, frenteZ, forca = 0, tipoDeDano = 'cortante') {
      if (!mob.podeSerAcertado) return;
      const danoReal = Math.round(dano * (mob.regras.fraquezas[tipoDeDano] ?? 1));
      mob.vida -= danoReal;
      mob.empurraoX = frenteX * (3 + 4 * forca);
      mob.empurraoZ = frenteZ * (3 + 4 * forca);
      mob.tempoAtordoada = tipoDeDano === 'contundente' ? mob.regras.tempoAtordoadaComPancada : mob.regras.tempoAtordoada;
      mob.aoLevarGolpe?.(danoReal, mob);
      mudarDeEstado(mob, mob.vida <= 0 ? estadoMorrendo : estadoAtordoado);
    },

  };
  mob.modelo.rotation.y = mob.angulo;
  return mob;
}

function mudarDeEstado(mob, novoEstado) {
  mob.estado = novoEstado;
  mob.tempoNoEstado = 0;
  mob.jaBicou = false;
}

// ---------- Estados ----------

// Anda devagar entre pontos perto de casa, parando um pouco em cada um
function estadoPatrulhando(mob, contexto, segundos) {
  const regras = mob.regras;
  if (medirDistanciaAteOJogador(mob, contexto) < regras.distanciaDeVisao) {
    mudarDeEstado(mob, estadoPerseguindo);
    return;
  }
  if (mob.tempoDeEspera > 0) {
    mob.tempoDeEspera -= segundos;
    andar(mob, 0, 0, 0, segundos, contexto);
  } else {
    if (!mob.destino) {
      const angulo = Math.random() * Math.PI * 2;
      const distancia = Math.random() * regras.raioDaPatrulha;
      mob.destino = { x: mob.casa.x + Math.sin(angulo) * distancia, z: mob.casa.z + Math.cos(angulo) * distancia };
    }
    const distanciaX = mob.destino.x - mob.x;
    const distanciaZ = mob.destino.z - mob.z;
    if (Math.hypot(distanciaX, distanciaZ) < 0.2) {
      mob.destino = null;
      mob.tempoDeEspera = 0.6 + Math.random() * 1.4;
    } else {
      andar(mob, distanciaX, distanciaZ, regras.velocidadeAndando, segundos, contexto);
    }
  }
  posar(mob, segundos, 0.3);
}

// Corre atrás do jogador
function estadoPerseguindo(mob, contexto, segundos) {
  const regras = mob.regras;
  const distancia = medirDistanciaAteOJogador(mob, contexto);
  if (distancia > regras.distanciaParaDesistir) {
    mudarDeEstado(mob, estadoPatrulhando);
    return;
  }
  if (distancia < regras.distanciaParaAtacar) {
    mudarDeEstado(mob, estadoAvisando);
    return;
  }
  andar(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, regras.velocidadeCorrendo, segundos, contexto);
  posar(mob, segundos, 1);
}

// Para, mira no jogador, puxa o pescoço para trás e eriça o topete (o aviso do ataque)
function estadoAvisando(mob, contexto, segundos) {
  virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos);
  andar(mob, 0, 0, 0, segundos, contexto);
  mob.aviso = Math.min(mob.tempoNoEstado / mob.regras.tempoDeAviso, 1);
  // Treme um pouco no fim do aviso
  mob.modelo.position.x = mob.x + (mob.aviso > 0.7 ? Math.sin(mob.tempoNoEstado * 90) * 0.02 : 0);
  posar(mob, segundos, 0);
  if (mob.tempoNoEstado >= mob.regras.tempoDeAviso) mudarDeEstado(mob, estadoBicando);
}

// Bicada: o corpo avança um pouco e o pescoço é lançado para a frente
function estadoBicando(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDaBicada, 1);
  mob.aviso = 1 - proporcao;
  mob.bicada = Math.sin(proporcao * Math.PI * 0.5);
  const frenteX = Math.sin(mob.angulo);
  const frenteZ = Math.cos(mob.angulo);
  moverMob(mob, frenteX, frenteZ, (regras.avancoDaBicada / regras.tempoDaBicada) * segundos, contexto);
  if (!mob.jaBicou && proporcao >= 0.6) {
    mob.jaBicou = true;
    const distanciaX = contexto.posicaoDoJogador.x - mob.x;
    const distanciaZ = contexto.posicaoDoJogador.z - mob.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (distancia < regras.alcanceDaBicada && cossenoDoAngulo > Math.cos(ANGULO_DA_BICADA)) {
      contexto.ferirJogador(regras.dano, mob.x, mob.z, undefined, mob.modelo.position.y);
    }
  }
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, estadoRecuperando);
}

// Depois de bicar, fica parada um tempo, de bico baixo: a hora boa para bater
function estadoRecuperando(mob, contexto, segundos) {
  const proporcao = Math.min(mob.tempoNoEstado / mob.regras.tempoDeRecuperar, 1);
  mob.bicada = 1 - proporcao;
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, deveFugir(mob) ? estadoFugindo : estadoPerseguindo);
}

// Levou um golpe: escorrega para trás e perde o ataque que estava fazendo
function estadoAtordoado(mob, contexto, segundos) {
  const amortecimento = Math.exp(-10 * segundos);
  mob.empurraoX *= amortecimento;
  mob.empurraoZ *= amortecimento;
  moverMob(mob, mob.empurraoX, mob.empurraoZ, segundos, contexto);
  mob.aviso = 0;
  mob.bicada = 0;
  posar(mob, segundos, 0);
  // Encolhe e estica rápido, como quem levou um tranco
  const tranco = Math.max(0, 1 - mob.tempoNoEstado / mob.tempoAtordoada);
  mob.modelo.scale.set(1 + 0.15 * tranco, 1 - 0.2 * tranco, 1 + 0.15 * tranco);
  // No ar (lançada pelo ataque pesado): continua atordoada até cair
  if (estaNoAr(mob.modelo.position)) mob.tempoNoEstado = Math.min(mob.tempoNoEstado, mob.tempoAtordoada * 0.5);
  if (mob.tempoNoEstado >= mob.tempoAtordoada) {
    mob.modelo.scale.setScalar(1);
    mudarDeEstado(mob, deveFugir(mob) ? estadoFugindo : estadoPerseguindo);
  }
}

// Com pouca vida: corre para longe do jogador; longe o bastante, fica parada vigiando
function estadoFugindo(mob, contexto, segundos) {
  // Depois de um tempinho, perde o medo e volta a lutar (e não foge de novo)
  if (mob.tempoNoEstado >= mob.regras.tempoDaFuga) {
    mob.jaFugiu = true;
    mudarDeEstado(mob, estadoPerseguindo);
    return;
  }
  const distanciaX = mob.x - contexto.posicaoDoJogador.x;
  const distanciaZ = mob.z - contexto.posicaoDoJogador.z;
  if (Math.hypot(distanciaX, distanciaZ) < mob.regras.distanciaSegura) {
    andar(mob, distanciaX, distanciaZ, mob.regras.velocidadeFugindo, segundos, contexto);
    posar(mob, segundos, 1);
  } else {
    virarPara(mob, -distanciaX, -distanciaZ, segundos);
    andar(mob, 0, 0, 0, segundos, contexto);
    posar(mob, segundos, 0);
  }
}

// Cai de lado, fica um instante no chão e some, deixando a carne
function estadoMorrendo(mob, contexto, segundos) {
  if (mob.podeSerAcertado) {
    mob.podeSerAcertado = false;
    mob.aviso = 0;
    mob.bicada = 0;
    mob.modelo.scale.setScalar(1);
    mob.aoMorrer?.(mob);
  }
  const amortecimento = Math.exp(-8 * segundos);
  mob.empurraoX *= amortecimento;
  mob.empurraoZ *= amortecimento;
  moverMob(mob, mob.empurraoX, mob.empurraoZ, segundos, contexto);
  const tombo = Math.min(mob.tempoNoEstado / DURACAO_DO_TOMBO, 1);
  mob.modelo.rotation.z = tombo * tombo * 1.5;
  // Morreu no ar: cai tombada até o chão (o tempo caída no chão só conta depois)
  if (estaNoAr(mob.modelo.position)) {
    mob.tempoNoEstado = Math.min(mob.tempoNoEstado, DURACAO_DO_TOMBO);
    return;
  }
  mob.modelo.position.y = obterAlturaDoChao(mob.x, mob.z, mob.alturaDaQueda ??= mob.modelo.position.y) - 0.15 * tombo;
  if (mob.tempoNoEstado >= DURACAO_DO_TOMBO + TEMPO_CAIDA_NO_CHAO) {
    mob.modelo.visible = false;
    mob.carneParaSoltar = true;
    if (mob.reaparece) mudarDeEstado(mob, estadoEsperandoParaVoltar);
    else guardarMob(mob);
  }
}

// Escondida; depois de um tempo, aparece de novo em casa com a vida cheia
function estadoEsperandoParaVoltar(mob) {
  if (mob.tempoNoEstado < mob.regras.tempoParaReaparecer) return;
  colocarMobEmCasa(mob, mob.casa.x, mob.casa.z, mob.casa.y);
  mudarDeEstado(mob, estadoPatrulhando);
}

// Mob guardado (escondido) esperando um chefe invocar
function estadoGuardado() {}

// ---------- Ajudantes ----------

function guardarMob(mob) {
  mob.modelo.visible = false;
  mob.podeSerAcertado = false;
  mudarDeEstado(mob, estadoGuardado);
}

// Põe o mob de pé, com a vida cheia, no lugar (x, z), que vira a casa dele.
// y: altura de onde ele fica (andares); pisa no chão que houver até um degrau acima dela.
function colocarMobEmCasa(mob, x, z, y = 0) {
  const altura = obterAlturaDoChao(x, z, y);
  mob.casa = { x, z, y: altura };
  mob.x = x;
  mob.z = z;
  mob.alturaDaQueda = undefined;
  mob.modelo.position.set(x, altura, z);
  mob.modelo.rotation.z = 0;
  mob.modelo.scale.setScalar(1);
  mob.modelo.visible = true;
  mob.vida = mob.regras.vidaMaxima;
  mob.podeSerAcertado = true;
  mob.jaFugiu = false;
  mob.destino = null;
  mob.empurraoX = 0;
  mob.empurraoZ = 0;
}

// Foge com pouca vida, mas uma vez só (depois da fuga, luta até o fim)
function deveFugir(mob) {
  return !mob.jaFugiu && mob.vida <= mob.regras.vidaMaxima * mob.regras.proporcaoDeVidaParaFugir;
}

function medirDistanciaAteOJogador(mob, contexto) {
  return Math.hypot(contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z);
}

// Anda na direção (direcaoX, direcaoZ) com a velocidade pedida, virando o corpo para lá.
// Velocidade 0: fica parada (a corrida da pose vai diminuindo).
function andar(mob, direcaoX, direcaoZ, velocidade, segundos, contexto) {
  const tamanho = Math.hypot(direcaoX, direcaoZ);
  if (velocidade > 0 && tamanho > 0.0001) {
    virarPara(mob, direcaoX, direcaoZ, segundos);
    const distancia = velocidade * segundos;
    moverMob(mob, (direcaoX / tamanho) * distancia, (direcaoZ / tamanho) * distancia, 1, contexto);
    mob.fasePasso += distancia * PASSOS_POR_METRO;
  }
}

function moverMob(mob, deslocamentoX, deslocamentoZ, fator, contexto) {
  const posicao = mob.modelo.position;
  posicao.x = mob.x + deslocamentoX * fator;
  posicao.z = mob.z + deslocamentoZ * fator;
  manterDentroDoMapa(posicao, contexto.limiteDoMapa, contexto.obstaculos);
  mob.x = posicao.x;
  mob.z = posicao.z;
}

function virarPara(mob, direcaoX, direcaoZ, segundos) {
  if (Math.hypot(direcaoX, direcaoZ) < 0.0001) return;
  const anguloDesejado = Math.atan2(direcaoX, direcaoZ);
  const diferenca = Math.atan2(Math.sin(anguloDesejado - mob.angulo), Math.cos(anguloDesejado - mob.angulo));
  mob.angulo += diferenca * (1 - Math.exp(-VELOCIDADE_DE_VIRAR * segundos));
  mob.modelo.rotation.y = mob.angulo;
}

// Suaviza a corrida até o valor pedido e aplica a pose
function posar(mob, segundos, corridaDesejada) {
  mob.corrida += (corridaDesejada - mob.corrida) * (1 - Math.exp(-8 * segundos));
  if (mob.estado !== estadoAvisando && mob.estado !== estadoBicando) mob.aviso = Math.max(0, mob.aviso - segundos * 4);
  if (mob.estado !== estadoBicando && mob.estado !== estadoRecuperando) mob.bicada = Math.max(0, mob.bicada - segundos * 4);
  mob.posarModelo(mob.partes, mob);
}

// Mobs não entram uns nos outros nem dentro do jogador
function separarMobs(mobs, contexto) {
  for (const mob of mobs) {
    if (!mob.podeSerAcertado) continue;
    // Um em cima de uma ponte e o outro embaixo: não se empurram
    const estaNaMesmaAltura = Math.abs(mob.modelo.position.y - contexto.posicaoDoJogador.y) < ALTURA_PARA_SE_EMPURRAR;
    const distanciaX = estaNaMesmaAltura ? mob.x - contexto.posicaoDoJogador.x : Infinity;
    const distanciaZ = mob.z - contexto.posicaoDoJogador.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia < DISTANCIA_MINIMA_DO_JOGADOR && distancia > 0.0001) {
      const empurrao = (DISTANCIA_MINIMA_DO_JOGADOR - distancia) / distancia;
      moverMob(mob, distanciaX * empurrao, distanciaZ * empurrao, 1, contexto);
    }
    for (const outro of mobs) {
      if (outro === mob || !outro.podeSerAcertado || Math.abs(mob.modelo.position.y - outro.modelo.position.y) >= ALTURA_PARA_SE_EMPURRAR) continue;
      const entreX = mob.x - outro.x;
      const entreZ = mob.z - outro.z;
      const entre = Math.hypot(entreX, entreZ);
      const minimo = mob.raio + outro.raio;
      if (entre < minimo && entre > 0.0001) {
        const empurrao = ((minimo - entre) / entre) * 0.5;
        moverMob(mob, entreX * empurrao, entreZ * empurrao, 1, contexto);
      }
    }
  }
}
