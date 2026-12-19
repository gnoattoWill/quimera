// Chão da arena (versão 1.0.6, decisão do dono: "Remova sistema de construção e arena antiga,
// faça uma nova circular"). Antes era uma grade de blocos de 1 m (gradeDoMapa.js, saiu); agora é
// uma forma só, descrita por números:
// - um chão REDONDO e plano (altura 0) de "raio" metros; a beira segura todo mundo (ninguém cai);
// - ROCHAS redondas (paredes): ninguém atravessa; quem anda desliza em volta delas, e o tatu
//   rolando quica nelas.
// O resto continua como antes: quem é lançado para cima (salto do sapo, golpe que joga longe)
// sobe e cai com gravidade até o chão.
// Uso: definirTerreno({ raio, rochas: [{ x, z, raio }] }) ao entrar no mapa (null = chão sem limite).

// Altura do corpo (o pé da câmera e das contas de quem anda)
export const ALTURA_DO_CORPO = 1.6;
// Queda: aceleração para baixo (m/s²) e o maior intervalo entre dois quadros
export const GRAVIDADE = 25;
const MAIOR_INTERVALO_DA_QUEDA = 0.1;
// Diferença de altura a partir da qual um golpe não alcança (um no ar alto, o outro no chão)
export const DIFERENCA_DE_ALTURA_PARA_ACERTAR = 1.3;
// Chefes: o golpe pega do pé até esta altura acima da cabeça do alcance normal
export const ALTURA_A_MAIS_PARA_ACERTAR_CHEFES = 2.2;
// Folga do corpo (metros): o meio de quem anda para a esta distância da beira e das rochas
const FOLGA_DO_CORPO = 0.35;
// Desvio das rochas: quantos metros para o lado o caminho passa delas
const FOLGA_DO_DESVIO = 1.2;

let arenaAtual = null; // { raio, rochas } ou null

// Liga a arena do mapa atual (ou null)
export function definirTerreno(arena) {
  arenaAtual = arena;
  ultimosLugares = new WeakMap();
}

// Altura do chão: a arena é plana
export function obterAlturaDoChao() {
  return 0;
}

// ---------- Paredes: a beira redonda e as rochas ----------

// Põe o ponto (x, z) de volta dentro da arena e fora das rochas. Escreve em "lugar".
function empurrarParaDentro(lugar) {
  if (!arenaAtual) return;
  for (const rocha of arenaAtual.rochas) {
    const distanciaX = lugar.x - rocha.x;
    const distanciaZ = lugar.z - rocha.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    const minimo = rocha.raio + FOLGA_DO_CORPO;
    if (distancia >= minimo) continue;
    if (distancia < 0.0001) {
      lugar.x = rocha.x + minimo;
      continue;
    }
    lugar.x = rocha.x + (distanciaX / distancia) * minimo;
    lugar.z = rocha.z + (distanciaZ / distancia) * minimo;
  }
  const limite = arenaAtual.raio - FOLGA_DO_CORPO;
  const distanciaDoMeio = Math.hypot(lugar.x, lugar.z);
  if (distanciaDoMeio > limite) {
    lugar.x *= limite / distanciaDoMeio;
    lugar.z *= limite / distanciaDoMeio;
  }
}

// O ponto fica dentro da arena e fora das rochas?
function ehLivre(x, z) {
  if (!arenaAtual) return true;
  if (Math.hypot(x, z) > arenaAtual.raio - FOLGA_DO_CORPO) return false;
  return arenaAtual.rochas.every((rocha) => Math.hypot(x - rocha.x, z - rocha.z) >= rocha.raio + FOLGA_DO_CORPO);
}

// Dá para ir andando em linha reta de (deX, deZ) até (ateX, ateZ)? Devolve a altura do chão no
// fim, ou null se houver rocha ou a beira no meio (arcade: onde nascem os mobs)
export function medirChaoNoCaminhoReto(deX, deZ, alturaDoComeco, ateX, ateZ) {
  const pedacos = Math.max(1, Math.ceil(Math.hypot(ateX - deX, ateZ - deZ) / 0.25));
  for (let i = 1; i <= pedacos; i++) {
    if (!ehLivre(deX + ((ateX - deX) * i) / pedacos, deZ + ((ateZ - deZ) * i) / pedacos)) return null;
  }
  return 0;
}

// ---------- Andar e cair ----------

// Guarda o registro de cada posição (jogador, mob, chefe) que está no ar
let ultimosLugares = new WeakMap();

// Depois de mover a posição: não deixa sair da arena nem entrar nas rochas (desliza em volta) e,
// se estiver no ar, cai com gravidade até o chão. Chamado por manterDentroDoMapa (jogador.js).
export function seguirOChao(posicao) {
  empurrarParaDentro(posicao);
  const ultimo = ultimosLugares.get(posicao);
  if (!ultimo) {
    posicao.y = 0;
    return;
  }
  const agora = performance.now();
  const segundos = Math.min(MAIOR_INTERVALO_DA_QUEDA, Math.max(0, (agora - ultimo.momento) / 1000));
  ultimo.momento = agora;
  ultimo.velocidadeDaQueda += GRAVIDADE * segundos;
  ultimo.alturaDoCorpo = Math.max(0, ultimo.alturaDoCorpo - ultimo.velocidadeDaQueda * segundos);
  posicao.y = ultimo.alturaDoCorpo;
  if (ultimo.alturaDoCorpo <= 0 && ultimo.velocidadeDaQueda > 0) ultimosLugares.delete(posicao); // pousou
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
  return Boolean(ultimo) && (ultimo.velocidadeDaQueda < 0 || ultimo.alturaDoCorpo > 0.001);
}

// Joga o corpo para cima (metros por segundo); a gravidade traz de volta
export function lancarNoAr(posicao, velocidadeParaCima) {
  const ultimo = obterRegistro(posicao);
  ultimo.velocidadeDaQueda = -velocidadeParaCima;
  ultimo.momento = performance.now();
}

// Faz o corpo descer pelo menos a esta velocidade (só quem está no ar)
export function acelerarAQueda(posicao, velocidadeParaBaixo) {
  const ultimo = ultimosLugares.get(posicao);
  if (ultimo) ultimo.velocidadeDaQueda = Math.max(ultimo.velocidadeDaQueda, velocidadeParaBaixo);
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

// ---------- Caminhos (o chefe contorna as rochas) ----------

// Para onde andar, saindo de (deX, deZ), para chegar em (ateX, ateZ). Escreve a direção (sem
// tamanho fixo) em saida.x / saida.z: em linha reta, ou passando ao lado da primeira rocha que
// estiver no caminho.
export function acharDirecaoDoCaminho(deX, deZ, ateX, ateZ, saida) {
  saida.x = ateX - deX;
  saida.z = ateZ - deZ;
  if (!arenaAtual) return saida;
  const comprimento = Math.hypot(saida.x, saida.z);
  if (comprimento < 0.001) return saida;
  const direcaoX = saida.x / comprimento;
  const direcaoZ = saida.z / comprimento;
  let rochaNoCaminho = null;
  let menorAvanco = Infinity;
  for (const rocha of arenaAtual.rochas) {
    // Quanto o caminho anda até o ponto mais perto da rocha, e a que distância passa dela
    const avanco = (rocha.x - deX) * direcaoX + (rocha.z - deZ) * direcaoZ;
    if (avanco <= 0 || avanco > comprimento) continue;
    const lado = (rocha.x - deX) * direcaoZ - (rocha.z - deZ) * direcaoX;
    if (Math.abs(lado) >= rocha.raio + FOLGA_DO_CORPO + 0.3) continue;
    if (avanco < menorAvanco) {
      menorAvanco = avanco;
      rochaNoCaminho = { rocha, lado };
    }
  }
  if (!rochaNoCaminho) return saida;
  // Passa pelo lado da rocha onde o caminho já estava (o lado de fora da rocha)
  const { rocha, lado } = rochaNoCaminho;
  const sinal = lado >= 0 ? -1 : 1;
  const desvio = rocha.raio + FOLGA_DO_DESVIO;
  saida.x = rocha.x + direcaoZ * sinal * desvio - deX;
  saida.z = rocha.z - direcaoX * sinal * desvio - deZ;
  return saida;
}

// Para onde fugir: um ponto longe de (longeDeX, longeDeZ), dentro da arena. Escreve em saida.
export function acharLugarMaisLongeAlcancavel(deX, deZ, longeDeX, longeDeZ, saida, distancia = 14) {
  const fugaX = deX - longeDeX;
  const fugaZ = deZ - longeDeZ;
  const tamanho = Math.hypot(fugaX, fugaZ) || 1;
  saida.x = deX + (fugaX / tamanho) * distancia;
  saida.z = deZ + (fugaZ / tamanho) * distancia;
  empurrarParaDentro(saida);
  return saida;
}
