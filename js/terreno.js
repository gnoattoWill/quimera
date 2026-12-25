// Chão das ilhas (GDD 8.2 e 13). Versão 1.0.6: arena redonda feita de formas (sem grade de blocos).
// Versão 1.0.7 (pedido do dono: ilhas que sobem do mar, ligadas por uma passagem de areia): o chão
// é a soma de algumas formas planas (altura 0), que o arquipélago (mapaDaArena.js) troca durante
// o jogo:
// - ILHAS: círculos (x, z, raio). cortes (opcional, versão 1.0.40): lados que caíram do convés do
//   navio (navio.js): lista de { direcaoX, direcaoZ, limite }, em metros a partir do meio. grade (versão 1.1.8): a ilha
//   feita de blocos (sorteioDaIlha.js); aí quem diz onde há chão é ela, e não o círculo;
// - FAIXAS: a passagem de areia entre duas ilhas (segmento de A até B, com meia largura);
// - SÓLIDOS: pedras e coqueiros (círculos com altura). Ninguém atravessa; quem anda desliza em
//   volta. O jogador PULA para cima das pedras (escalar saiu na versão 1.0.84)
//   (o topo delas vira chão); quem está acima de um sólido passa por cima dele. soBloqueia: true
//   (versão 1.0.46: moradores e enfeites de casa): ninguém sobe nem passa por cima.
// Quem é lançado para cima (pulo, golpe que joga longe) ou sai do topo de uma pedra cai
// com gravidade até o chão embaixo.
// Uso: definirTerreno({ ilhas: [], faixas: [], solidos: [] }) ao entrar no mapa (null = sem limite).
// O objeto é o mesmo o jogo todo: o arquipélago muda as listas dele.

import { acharBloco, TAMANHO_DO_BLOCO } from './sorteioDaIlha.js';

// Queda: aceleração para baixo (m/s²) e o maior intervalo entre dois quadros
export const GRAVIDADE = 25;
const MAIOR_INTERVALO_DA_QUEDA = 0.1;
// Diferença de altura a partir da qual um golpe não alcança (um no ar alto, o outro no chão)
export const DIFERENCA_DE_ALTURA_PARA_ACERTAR = 1.3;
// Folga do corpo (metros): o meio de quem anda para a esta distância da beira e dos sólidos
export const FOLGA_DO_CORPO = 0.35;
// Desvio dos sólidos: quantos metros para o lado o caminho passa deles
const FOLGA_DO_DESVIO = 1.2;
// Quem está até esta altura abaixo do topo de um sólido já conta como "em cima" dele
const TOLERANCIA_DO_TOPO = 0.35;

let arenaAtual = null; // { ilhas, faixas, solidos } ou null

// Liga o chão do mapa atual (ou null)
export function definirTerreno(arena) {
  arenaAtual = arena;
  ultimosLugares = new WeakMap();
}

// A ilha de blocos em que o ponto está (ou undefined): caminhoPelosBlocos.js
export const obterIlhaDeBlocosEm = (x, z) => arenaAtual?.ilhas.find((ilha) => ilha.grade?.temEm(x - ilha.x, z - ilha.z));

// Pedras e coqueiros de agora
export function obterSolidos() {
  return arenaAtual ? arenaAtual.solidos : [];
}

// Altura do chão em (x, z) para quem está na altura "alturaAtual": o topo de uma pedra (se estiver
// em cima dela) ou o chão plano (0)
export function obterAlturaDoChao(x, z, alturaAtual = 0) {
  if (!arenaAtual) return 0;
  for (const solido of arenaAtual.solidos) {
    if (!solido.raioDoTopo || solido.soBloqueia || alturaAtual < solido.altura - TOLERANCIA_DO_TOPO) continue;
    if (Math.hypot(x - solido.x, z - solido.z) <= solido.raioDoTopo) return solido.altura;
  }
  return 0;
}

// ---------- Onde dá para pisar: ilhas e faixas ----------

// O mesmo, dentro de um bloco: a folga só vale nos lados e nas quinas que dão para o mar
const MEIO_BLOCO = TAMANHO_DO_BLOCO / 2;
function projetarNoBloco(grade, coluna, linha, x, z, saida) {
  const meioX = coluna * TAMANHO_DO_BLOCO;
  const meioZ = linha * TAMANHO_DO_BLOCO;
  const daBeira = MEIO_BLOCO - FOLGA_DO_CORPO;
  saida.x = Math.min(meioX + (grade.tem(coluna + 1, linha) ? MEIO_BLOCO : daBeira), Math.max(meioX - (grade.tem(coluna - 1, linha) ? MEIO_BLOCO : daBeira), x));
  saida.z = Math.min(meioZ + (grade.tem(coluna, linha + 1) ? MEIO_BLOCO : daBeira), Math.max(meioZ - (grade.tem(coluna, linha - 1) ? MEIO_BLOCO : daBeira), z));
  const ladoX = saida.x >= meioX ? 1 : -1;
  const ladoZ = saida.z >= meioZ ? 1 : -1;
  if (grade.tem(coluna + ladoX, linha + ladoZ) || !grade.tem(coluna + ladoX, linha) || !grade.tem(coluna, linha + ladoZ)) return;
  const quinaX = meioX + ladoX * MEIO_BLOCO;
  const quinaZ = meioZ + ladoZ * MEIO_BLOCO;
  const distancia = Math.hypot(saida.x - quinaX, saida.z - quinaZ);
  if (distancia >= FOLGA_DO_CORPO) return;
  // Bem na quina, sai para o meio do bloco
  const paraX = distancia > 0.001 ? (saida.x - quinaX) / distancia : -ladoX * Math.SQRT1_2;
  const paraZ = distancia > 0.001 ? (saida.z - quinaZ) / distancia : -ladoZ * Math.SQRT1_2;
  saida.x = quinaX + paraX * FOLGA_DO_CORPO;
  saida.z = quinaZ + paraZ * FOLGA_DO_CORPO;
}
const pontoNoBloco = { x: 0, z: 0 };
function projetarNosBlocos(ilha, x, z, saida) {
  const { grade } = ilha;
  const deX = x - ilha.x;
  const deZ = z - ilha.z;
  const coluna = acharBloco(deX);
  const linha = acharBloco(deZ);
  if (grade.tem(coluna, linha)) projetarNoBloco(grade, coluna, linha, deX, deZ, saida);
  else {
    let menor = Infinity;
    for (const [outraColuna, outraLinha] of grade.blocos) {
      projetarNoBloco(grade, outraColuna, outraLinha, deX, deZ, pontoNoBloco);
      const distancia = Math.hypot(pontoNoBloco.x - deX, pontoNoBloco.z - deZ);
      if (distancia >= menor) continue;
      menor = distancia;
      saida.x = pontoNoBloco.x;
      saida.z = pontoNoBloco.z;
    }
  }
  saida.x += ilha.x;
  saida.z += ilha.z;
}

// Ponto mais perto de (x, z) dentro da ilha (encolhida pela folga). Escreve em "saida".
function projetarNaIlha(ilha, x, z, saida) {
  if (ilha.grade) {
    projetarNosBlocos(ilha, x, z, saida);
    return;
  }
  const limite = ilha.raio - FOLGA_DO_CORPO;
  const distanciaX = x - ilha.x;
  const distanciaZ = z - ilha.z;
  const distancia = Math.hypot(distanciaX, distanciaZ);
  if (distancia <= limite) {
    saida.x = x;
    saida.z = z;
  } else {
    saida.x = ilha.x + (distanciaX / distancia) * limite;
    saida.z = ilha.z + (distanciaZ / distancia) * limite;
  }
  for (const corte of ilha.cortes || []) {
    const passou = medirQuantoPassouDoCorte(ilha, corte, saida.x, saida.z);
    if (passou <= 0) continue;
    saida.x -= corte.direcaoX * passou;
    saida.z -= corte.direcaoZ * passou;
  }
}
// Metros além do corte (0 ou menos: tem chão)
function medirQuantoPassouDoCorte(ilha, corte, x, z) {
  return (x - ilha.x) * corte.direcaoX + (z - ilha.z) * corte.direcaoZ - (corte.limite - FOLGA_DO_CORPO);
}

// Ponto mais perto de (x, z) dentro da faixa (encolhida pela folga dos lados). Escreve em "saida".
function projetarNaFaixa(faixa, x, z, saida) {
  const comprimentoX = faixa.bx - faixa.ax;
  const comprimentoZ = faixa.bz - faixa.az;
  const comprimento = Math.hypot(comprimentoX, comprimentoZ) || 1;
  const direcaoX = comprimentoX / comprimento;
  const direcaoZ = comprimentoZ / comprimento;
  const avanco = Math.min(comprimento, Math.max(0, (x - faixa.ax) * direcaoX + (z - faixa.az) * direcaoZ));
  const limiteDoLado = faixa.meiaLargura - FOLGA_DO_CORPO;
  const lado = Math.min(limiteDoLado, Math.max(-limiteDoLado, (x - faixa.ax) * -direcaoZ + (z - faixa.az) * direcaoX));
  saida.x = faixa.ax + direcaoX * avanco - direcaoZ * lado;
  saida.z = faixa.az + direcaoZ * avanco + direcaoX * lado;
}

const pontoProjetado = { x: 0, z: 0 };
// Põe (lugar.x, lugar.z) no ponto de chão mais perto (ilhas e faixas). Sem nenhuma forma, não mexe.
function manterNoChao(lugar) {
  let melhorX = lugar.x;
  let melhorZ = lugar.z;
  let menorDistancia = Infinity;
  const formas = [...arenaAtual.ilhas, ...arenaAtual.faixas];
  for (const forma of formas) {
    if (forma.meiaLargura === undefined) projetarNaIlha(forma, lugar.x, lugar.z, pontoProjetado);
    else projetarNaFaixa(forma, lugar.x, lugar.z, pontoProjetado);
    const distancia = Math.hypot(pontoProjetado.x - lugar.x, pontoProjetado.z - lugar.z);
    if (distancia < 0.0001) return; // já está no chão
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      melhorX = pontoProjetado.x;
      melhorZ = pontoProjetado.z;
    }
  }
  if (menorDistancia === Infinity) return;
  lugar.x = melhorX;
  lugar.z = melhorZ;
}

// (x, z) está em cima de alguma ilha ou faixa?
function estaNoChaoFirme(x, z) {
  for (const ilha of arenaAtual.ilhas) {
    if (ilha.grade) {
      projetarNosBlocos(ilha, x, z, pontoProjetado);
      if (Math.hypot(pontoProjetado.x - x, pontoProjetado.z - z) < 0.001) return true;
      continue;
    }
    if (Math.hypot(x - ilha.x, z - ilha.z) > ilha.raio - FOLGA_DO_CORPO) continue;
    if (!ilha.cortes || ilha.cortes.every((corte) => medirQuantoPassouDoCorte(ilha, corte, x, z) <= 0.001)) return true;
  }
  for (const faixa of arenaAtual.faixas) {
    projetarNaFaixa(faixa, x, z, pontoProjetado);
    if (Math.hypot(pontoProjetado.x - x, pontoProjetado.z - z) < 0.001) return true;
  }
  return false;
}

// ---------- Paredes: a beira e os sólidos ----------

// Põe o ponto (x, y, z) de volta no chão e fora dos sólidos (quem está acima de um sólido passa
// por cima dele). Escreve em "lugar".
function empurrarParaDentro(lugar) {
  if (!arenaAtual) return;
  const altura = lugar.y ?? 0;
  for (const solido of arenaAtual.solidos) {
    if (!solido.soBloqueia && altura >= solido.altura - TOLERANCIA_DO_TOPO) continue;
    const distanciaX = lugar.x - solido.x;
    const distanciaZ = lugar.z - solido.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    const minimo = solido.raio + FOLGA_DO_CORPO;
    if (distancia >= minimo) continue;
    if (distancia < 0.0001) {
      lugar.x = solido.x + minimo;
      continue;
    }
    lugar.x = solido.x + (distanciaX / distancia) * minimo;
    lugar.z = solido.z + (distanciaZ / distancia) * minimo;
  }
  manterNoChao(lugar);
}

// O ponto fica no chão firme e fora dos sólidos?
export function ehLivre(x, z) {
  if (!arenaAtual) return true;
  if (!estaNoChaoFirme(x, z)) return false;
  return arenaAtual.solidos.every((solido) => Math.hypot(x - solido.x, z - solido.z) >= solido.raio + FOLGA_DO_CORPO);
}

// ---------- Andar e cair ----------

// Guarda o registro de cada posição (jogador, mob) que está no ar
let ultimosLugares = new WeakMap();

// Depois de mover a posição: não deixa sair do chão nem entrar nos sólidos (desliza em volta) e,
// se estiver no ar (ou saiu do topo de uma pedra), cai com gravidade até o chão embaixo.
// Chamado por manterDentroDoMapa (jogador.js).
export function seguirOChao(posicao) {
  empurrarParaDentro(posicao);
  let ultimo = ultimosLugares.get(posicao);
  const chao = obterAlturaDoChao(posicao.x, posicao.z, posicao.y);
  if (!ultimo) {
    if (posicao.y <= chao + 0.05) {
      posicao.y = chao;
      return;
    }
    ultimo = obterRegistro(posicao); // saiu da beira de uma pedra: começa a cair
  }
  const agora = performance.now();
  const segundos = Math.min(MAIOR_INTERVALO_DA_QUEDA, Math.max(0, (agora - ultimo.momento) / 1000));
  ultimo.momento = agora;
  ultimo.velocidadeDaQueda += GRAVIDADE * segundos;
  ultimo.alturaDoCorpo = Math.max(chao, ultimo.alturaDoCorpo - ultimo.velocidadeDaQueda * segundos);
  posicao.y = ultimo.alturaDoCorpo;
  if (ultimo.alturaDoCorpo <= chao && ultimo.velocidadeDaQueda > 0) ultimosLugares.delete(posicao); // pousou
}

// Registro de quem está no ar (cria se ainda não tiver)
function obterRegistro(posicao) {
  let ultimo = ultimosLugares.get(posicao);
  if (!ultimo) {
    ultimo = { alturaDoCorpo: posicao.y, velocidadeDaQueda: 0, momento: performance.now() };
    ultimosLugares.set(posicao, ultimo);
  }
  return ultimo;
}

// Está no ar? (pulando, lançado ou caindo)
export function estaNoAr(posicao) {
  const ultimo = ultimosLugares.get(posicao);
  return Boolean(ultimo) && (ultimo.velocidadeDaQueda < 0 || ultimo.alturaDoCorpo > obterAlturaDoChao(posicao.x, posicao.z, posicao.y) + 0.001);
}

// Joga o corpo para cima (metros por segundo); a gravidade traz de volta
export function lancarNoAr(posicao, velocidadeParaCima) {
  const ultimo = obterRegistro(posicao);
  ultimo.alturaDoCorpo = posicao.y;
  ultimo.velocidadeDaQueda = -velocidadeParaCima;
  ultimo.momento = performance.now();
}

// O corpo fica exatamente onde está (quem move é quem chama). Parado no ar: quando soltar,
// começa a cair daqui.
export function prenderNaPosicao(posicao) {
  const ultimo = ultimosLugares.get(posicao);
  if (!ultimo) return;
  ultimo.alturaDoCorpo = posicao.y;
  ultimo.velocidadeDaQueda = 0;
  ultimo.momento = performance.now();
}

// ---------- Caminhos (quem persegue contorna os sólidos) ----------

// Para onde andar, saindo de (deX, deZ), para chegar em (ateX, ateZ). Escreve a direção (sem
// tamanho fixo) em saida.x / saida.z: em linha reta, ou passando ao lado do primeiro sólido que
// estiver no caminho.
export function acharDirecaoDoCaminho(deX, deZ, ateX, ateZ, saida) {
  saida.x = ateX - deX;
  saida.z = ateZ - deZ;
  if (!arenaAtual) return saida;
  const comprimento = Math.hypot(saida.x, saida.z);
  if (comprimento < 0.001) return saida;
  const direcaoX = saida.x / comprimento;
  const direcaoZ = saida.z / comprimento;
  let solidoNoCaminho = null;
  let ladoDoSolido = 0;
  let menorAvanco = Infinity;
  for (const solido of arenaAtual.solidos) {
    // Quanto o caminho anda até o ponto mais perto do sólido, e a que distância passa dele
    const avanco = (solido.x - deX) * direcaoX + (solido.z - deZ) * direcaoZ;
    if (avanco <= 0 || avanco > comprimento) continue;
    const lado = (solido.x - deX) * direcaoZ - (solido.z - deZ) * direcaoX;
    if (Math.abs(lado) >= solido.raio + FOLGA_DO_CORPO + 0.3) continue;
    if (avanco < menorAvanco) {
      menorAvanco = avanco;
      solidoNoCaminho = solido;
      ladoDoSolido = lado;
    }
  }
  if (!solidoNoCaminho) return saida;
  // Passa pelo lado do sólido onde o caminho já estava
  const sinal = ladoDoSolido >= 0 ? -1 : 1;
  const desvio = solidoNoCaminho.raio + FOLGA_DO_DESVIO;
  saida.x = solidoNoCaminho.x + direcaoZ * sinal * desvio - deX;
  saida.z = solidoNoCaminho.z - direcaoX * sinal * desvio - deZ;
  return saida;
}
