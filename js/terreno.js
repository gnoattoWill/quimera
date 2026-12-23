// Chão das ilhas (GDD 8.2 e 13). Versão 1.0.6: arena redonda feita de formas (sem grade de blocos).
// Versão 1.0.7 (pedido do dono: ilhas que sobem do mar, ligadas por uma passagem de areia): o chão
// é a soma de algumas formas planas (altura 0), que o arquipélago (mapaDaArena.js) troca durante
// o jogo:
// - ILHAS: círculos (x, z, raio). cortes (opcional, versão 1.0.40): lados que caíram do convés do
//   navio (navio.js): lista de { direcaoX, direcaoZ, limite }, em metros a partir do meio;
// - FAIXAS: a passagem de areia entre duas ilhas (segmento de A até B, com meia largura);
// - SÓLIDOS: pedras e coqueiros (círculos com altura). Ninguém atravessa; quem anda desliza em
//   volta e o tatu rolando quica. O jogador ESCALA (escalada.js) e pode ficar EM CIMA das pedras
//   (o topo delas vira chão); quem está acima de um sólido passa por cima dele. soBloqueia: true
//   (versão 1.0.46: moradores e enfeites de casa): ninguém sobe, escala nem passa por cima.
// Quem é lançado para cima (salto do sapo, golpe que joga longe) ou sai do topo de uma pedra cai
// com gravidade até o chão embaixo.
// Uso: definirTerreno({ ilhas: [], faixas: [], solidos: [] }) ao entrar no mapa (null = sem limite).
// O objeto é o mesmo o jogo todo: o arquipélago muda as listas dele.

// Altura do corpo (o pé da câmera e das contas de quem anda)
export const ALTURA_DO_CORPO = 1.6;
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

// Pedras e coqueiros de agora (escalada.js usa)
export function obterSolidos() {
  return arenaAtual ? arenaAtual.solidos : [];
}

// Altura do chão em (x, z) para quem está na altura "alturaAtual": o topo de uma pedra (se estiver
// em cima dela) ou o chão plano (0)
export function obterAlturaDoChao(x, z, alturaAtual = 0) {
  if (!arenaAtual) return 0;
  for (const solido of arenaAtual.solidos) {
    // A copa do coqueiro também é chão para quem está em cima (versão 1.0.32)
    const raioDeCima = solido.raioDoTopo || solido.raioDaCopa;
    if (!raioDeCima || solido.soBloqueia || alturaAtual < solido.altura - TOLERANCIA_DO_TOPO) continue;
    if (Math.hypot(x - solido.x, z - solido.z) <= raioDeCima) return solido.altura;
  }
  return 0;
}

// ---------- Onde dá para pisar: ilhas e faixas ----------

// Ponto mais perto de (x, z) dentro da ilha (encolhida pela folga). Escreve em "saida".
function projetarNaIlha(ilha, x, z, saida) {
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

// O ponto fica no chão firme e fora dos sólidos? (menos o sólido "ignorado")
function ehLivre(x, z, solidoIgnorado = null) {
  if (!arenaAtual) return true;
  if (!estaNoChaoFirme(x, z)) return false;
  return arenaAtual.solidos.every((solido) => solido === solidoIgnorado || Math.hypot(x - solido.x, z - solido.z) >= solido.raio + FOLGA_DO_CORPO);
}

// Dá para ir andando em linha reta de (deX, deZ) até (ateX, ateZ)? Devolve a altura do chão no
// fim, ou null se houver sólido ou água no meio (arcade: onde nascem os mobs). Quem começa
// grudado num sólido (escalando ou em cima de uma pedra) pode sair dele.
export function medirChaoNoCaminhoReto(deX, deZ, alturaDoComeco, ateX, ateZ) {
  const solidoDoComeco = arenaAtual?.solidos.find((solido) => Math.hypot(deX - solido.x, deZ - solido.z) < solido.raio + FOLGA_DO_CORPO + 0.15) || null;
  const pedacos = Math.max(1, Math.ceil(Math.hypot(ateX - deX, ateZ - deZ) / 0.25));
  for (let i = 1; i <= pedacos; i++) {
    if (!ehLivre(deX + ((ateX - deX) * i) / pedacos, deZ + ((ateZ - deZ) * i) / pedacos, solidoDoComeco)) return null;
  }
  // O fim não pode ficar dentro do sólido do começo
  if (solidoDoComeco && Math.hypot(ateX - solidoDoComeco.x, ateZ - solidoDoComeco.z) < solidoDoComeco.raio + FOLGA_DO_CORPO) return null;
  return 0;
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

// Faz o corpo descer pelo menos a esta velocidade (só quem está no ar)
export function acelerarAQueda(posicao, velocidadeParaBaixo) {
  const ultimo = ultimosLugares.get(posicao);
  if (ultimo) ultimo.velocidadeDaQueda = Math.max(ultimo.velocidadeDaQueda, velocidadeParaBaixo);
}

// Planando (a arraia vestida, versão 1.0.72): desce no máximo a esta velocidade
export function amaciarAQueda(posicao, velocidadeMaxima) {
  const ultimo = ultimosLugares.get(posicao);
  if (ultimo) ultimo.velocidadeDaQueda = Math.min(ultimo.velocidadeDaQueda, velocidadeMaxima);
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

// Esquece que o corpo estava no ar (a escalada segura o corpo na parede)
export function esquecerQueda(posicao) {
  ultimosLugares.delete(posicao);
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

// Para onde fugir: um ponto longe de (longeDeX, longeDeZ), dentro do chão. Escreve em saida.
export function acharLugarMaisLongeAlcancavel(deX, deZ, longeDeX, longeDeZ, saida, distancia = 14) {
  const fugaX = deX - longeDeX;
  const fugaZ = deZ - longeDeZ;
  const tamanho = Math.hypot(fugaX, fugaZ) || 1;
  saida.x = deX + (fugaX / tamanho) * distancia;
  saida.z = deZ + (fugaZ / tamanho) * distancia;
  saida.y = 0;
  empurrarParaDentro(saida);
  return saida;
}
