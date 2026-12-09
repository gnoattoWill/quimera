// Chão com altura (etapa 18): o mapa é uma grade de quadradinhos de 1 m (gradeDoMapa.js) com
// chão, plataformas, rampas, cavernas, água rasa e água funda.
// - Quem anda (jogador, mobs, chefe) segue a altura do chão (manterDentroDoMapa, em jogador.js).
// - Degrau alto demais para SUBIR (beirada de plataforma) bloqueia: só se sobe pelas rampas.
// - Para baixo, dá para cair de qualquer beirada: o corpo cai com gravidade até o chão.
// - Água funda (na altura do chão) ninguém atravessa.
// - Na água rasa, todos andam um pouco mais devagar.
// - Caminhos (acharDirecaoDoCaminho): o chefe contorna beiradas e água funda e procura a rampa.
// - No ar (pulo da parede, ataque aéreo): lancarNoAr, acelerarAQueda e estaNoAr; quem está no ar
//   pode pousar numa plataforma se o corpo estiver quase na altura dela.
// - Escalada (escalada.js): procurarParedeParaEscalar acha a parede alta na frente e
//   prenderNaPosicao segura o corpo onde a escalada o colocou.
// - Fora de um mapa com grade, o chão é plano (altura 0) e nada disso muda o jogo.
import { TIPOS_DE_BLOCO, acharQuadradinho, medirAlturaNoQuadradinho } from './gradeDoMapa.js';

// Maior diferença de altura que dá para subir de uma vez (descer, dá qualquer uma: cai)
export const DEGRAU_MAXIMO = 0.45;
// Queda das beiradas: aceleração para baixo (m/s²) e o maior intervalo entre dois quadros
const GRAVIDADE = 14; // decisão do dono: queda mais lenta (era 25)
const MAIOR_INTERVALO_DA_QUEDA = 0.1;
// Diferença de altura a partir da qual um golpe não alcança (um em cima da plataforma, outro embaixo)
export const DIFERENCA_DE_ALTURA_PARA_ACERTAR = 1.3;
// Na água rasa, cada passo anda só esta fração
const RAPIDEZ_NA_AGUA_RASA = 0.75;
// Caminhos: quantos quadradinhos à frente o chefe tenta mirar direto (se o caminho reto estiver livre)
const QUADRADINHOS_DE_ANTECIPACAO = 4;

let gradeAtual = null; // null = chão plano

// Liga a grade do mapa atual (montarGrade, em gradeDoMapa.js) ou null para chão plano
export function definirTerreno(grade) {
  gradeAtual = grade;
  passagens = null; // as passagens entre quadradinhos são calculadas no primeiro caminho pedido
  indiceDoDestino = -1;
}

export function temTerreno() {
  return gradeAtual !== null;
}

// É água funda? (ninguém entra)
function ehAguaFunda(x, z) {
  const indice = acharQuadradinho(gradeAtual, x, z);
  return indice >= 0 && gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.aguaFunda;
}

// Está na água rasa? (também usado pela tela de missão para as pisadas na água)
export function estaNaAguaRasa(x, z) {
  if (!gradeAtual) return false;
  const indice = acharQuadradinho(gradeAtual, x, z);
  return indice >= 0 && gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.aguaRasa;
}

// Está debaixo do teto de uma caverna?
export function estaNaCaverna(x, z) {
  if (!gradeAtual) return false;
  const indice = acharQuadradinho(gradeAtual, x, z);
  return indice >= 0 && gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.caverna;
}

// Altura do chão em (x, z)
export function obterAlturaDoChao(x, z) {
  if (!gradeAtual) return 0;
  const indice = acharQuadradinho(gradeAtual, x, z);
  return indice < 0 ? 0 : medirAlturaNoQuadradinho(gradeAtual, indice, x, z);
}

// Guarda o último lugar válido de cada posição (jogador, mob, chefe), para voltar se ela
// tentar subir ou descer um degrau alto
const ultimosLugares = new WeakMap();
const DISTANCIA_DE_TELETRANSPORTE = 1.5; // mudou mais que isso de uma vez: foi colocado ali (não bloqueia)
// Num quadro lento o passo pode ser maior que um quadradinho de 1 m, então o caminho é conferido
// em pedacinhos deste tamanho
const PASSO_DA_CONFERENCIA = 0.2;

// Altura do chão no fim de um passo em linha reta, ou null se no meio houver um degrau alto
// para subir ou água funda (descer qualquer altura pode: quem anda cai da beirada)
// alturaDoCorpo: no ar, o corpo pode pousar em chão até um degrau acima dele
function medirAlturaNoFimDoPasso(deX, deZ, alturaDoComeco, ateX, ateZ, alturaDoCorpo = alturaDoComeco) {
  const pedacos = Math.max(1, Math.ceil(Math.hypot(ateX - deX, ateZ - deZ) / PASSO_DA_CONFERENCIA));
  let alturaAnterior = alturaDoComeco;
  for (let i = 1; i <= pedacos; i++) {
    const x = deX + ((ateX - deX) * i) / pedacos;
    const z = deZ + ((ateZ - deZ) * i) / pedacos;
    if (ehAguaFunda(x, z)) return null;
    const altura = obterAlturaDoChao(x, z);
    if (altura - Math.max(alturaAnterior, alturaDoCorpo) > DEGRAU_MAXIMO) return null;
    alturaAnterior = altura;
  }
  return alturaAnterior;
}

// Segue a altura do chão e não deixa subir degraus altos nem entrar na água funda (desliza ao
// longo da beirada). Saindo de uma beirada, o corpo cai com gravidade até o chão de baixo.
// Na água rasa, encurta o passo (todos andam mais devagar).
// Chamado por manterDentroDoMapa (jogador.js) depois de mover a posição.
export function seguirOChao(posicao) {
  if (!gradeAtual) return;
  let ultimo = ultimosLugares.get(posicao);
  if (!ultimo || Math.hypot(posicao.x - ultimo.x, posicao.z - ultimo.z) > DISTANCIA_DE_TELETRANSPORTE) {
    if (!ultimo) {
      ultimo = { x: 0, z: 0, altura: 0, alturaDoCorpo: 0, velocidadeDaQueda: 0, momento: 0 };
      ultimosLugares.set(posicao, ultimo);
    }
    ultimo.x = posicao.x;
    ultimo.z = posicao.z;
    ultimo.altura = obterAlturaDoChao(posicao.x, posicao.z);
    ultimo.alturaDoCorpo = ultimo.altura;
    ultimo.velocidadeDaQueda = 0;
    ultimo.momento = performance.now();
    posicao.y = ultimo.altura;
    return;
  }
  if (estaNaAguaRasa(ultimo.x, ultimo.z)) {
    posicao.x = ultimo.x + (posicao.x - ultimo.x) * RAPIDEZ_NA_AGUA_RASA;
    posicao.z = ultimo.z + (posicao.z - ultimo.z) * RAPIDEZ_NA_AGUA_RASA;
  }
  const corpo = ultimo.alturaDoCorpo;
  let altura = medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, posicao.x, posicao.z, corpo);
  if (altura === null) {
    // Bateu num degrau alto: tenta andar só em x, depois só em z; senão fica onde estava
    const alturaSoEmX = medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, posicao.x, ultimo.z, corpo);
    const alturaSoEmZ = alturaSoEmX === null ? medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, ultimo.x, posicao.z, corpo) : null;
    if (alturaSoEmX !== null) {
      posicao.z = ultimo.z;
      altura = alturaSoEmX;
    } else if (alturaSoEmZ !== null) {
      posicao.x = ultimo.x;
      altura = alturaSoEmZ;
    } else {
      posicao.x = ultimo.x;
      posicao.z = ultimo.z;
      altura = ultimo.altura;
    }
  }
  ultimo.x = posicao.x;
  ultimo.z = posicao.z;
  ultimo.altura = altura;
  // Queda: o corpo desce com gravidade até o chão (subindo rampa, acompanha o chão na hora)
  const agora = performance.now();
  const segundos = Math.min(MAIOR_INTERVALO_DA_QUEDA, Math.max(0, (agora - ultimo.momento) / 1000));
  ultimo.momento = agora;
  // Descida pequena (rampa, degrauzinho) sem estar caindo: acompanha o chão, sem flutuar
  if (ultimo.velocidadeDaQueda === 0 && ultimo.alturaDoCorpo - altura <= DEGRAU_MAXIMO) ultimo.alturaDoCorpo = altura;
  // (velocidadeDaQueda negativa = subindo, depois de um pulo)
  if (ultimo.alturaDoCorpo > altura || ultimo.velocidadeDaQueda < 0) {
    ultimo.velocidadeDaQueda += GRAVIDADE * segundos;
    ultimo.alturaDoCorpo = Math.max(altura, ultimo.alturaDoCorpo - ultimo.velocidadeDaQueda * segundos);
  }
  if (ultimo.alturaDoCorpo <= altura) {
    ultimo.alturaDoCorpo = altura;
    if (ultimo.velocidadeDaQueda > 0) ultimo.velocidadeDaQueda = 0; // pousou (subindo, continua o pulo)
  }
  posicao.y = ultimo.alturaDoCorpo;
}

// ---------- No ar (pulos e ataque aéreo) ----------

// Registro da posição (cria se ainda não tiver, como no primeiro seguirOChao)
function obterRegistro(posicao) {
  let ultimo = ultimosLugares.get(posicao);
  if (!ultimo) {
    ultimo = { x: posicao.x, z: posicao.z, altura: obterAlturaDoChao(posicao.x, posicao.z), alturaDoCorpo: posicao.y, velocidadeDaQueda: 0, momento: performance.now() };
    ultimosLugares.set(posicao, ultimo);
  }
  return ultimo;
}

// Está no ar? (caindo de uma beirada, pulando ou mergulhando)
export function estaNoAr(posicao) {
  const ultimo = ultimosLugares.get(posicao);
  return Boolean(gradeAtual && ultimo) && (ultimo.velocidadeDaQueda < 0 || ultimo.alturaDoCorpo > ultimo.altura + 0.001);
}

// Joga o corpo para cima (metros por segundo); a gravidade traz de volta
export function lancarNoAr(posicao, velocidadeParaCima) {
  if (!gradeAtual) return;
  obterRegistro(posicao).velocidadeDaQueda = -velocidadeParaCima;
}

// Faz o corpo descer pelo menos a esta velocidade (ataque aéreo: mergulho)
export function acelerarAQueda(posicao, velocidadeParaBaixo) {
  if (!gradeAtual) return;
  const ultimo = obterRegistro(posicao);
  ultimo.velocidadeDaQueda = Math.max(ultimo.velocidadeDaQueda, velocidadeParaBaixo);
}

// Não deixa o corpo cair mais rápido que isso (atacando no ar: cai bem devagar)
export function limitarQueda(posicao, velocidadeMaxima) {
  if (!gradeAtual) return;
  const ultimo = obterRegistro(posicao);
  if (ultimo.velocidadeDaQueda > velocidadeMaxima) ultimo.velocidadeDaQueda = velocidadeMaxima;
}

// O corpo fica exatamente onde está (escalada: quem move é a escalada, não o chão).
// Parado no ar: quando a escalada soltar, ele começa a cair daqui.
export function prenderNaPosicao(posicao) {
  if (!gradeAtual) return;
  const ultimo = obterRegistro(posicao);
  ultimo.x = posicao.x;
  ultimo.z = posicao.z;
  ultimo.altura = obterAlturaDoChao(posicao.x, posicao.z);
  ultimo.alturaDoCorpo = Math.max(posicao.y, ultimo.altura);
  ultimo.velocidadeDaQueda = 0;
  ultimo.momento = performance.now();
  posicao.y = ultimo.alturaDoCorpo;
}

// ---------- Escalada ----------
// Procura uma parede para escalar logo na frente, na direção (direcaoX, direcaoZ): o
// quadradinho vizinho (em x ou em z, as paredes da grade são retas) mais alto que um degrau
// acima do corpo. Preenche saida = { ehNoEixoX, sinal (+1/-1, para onde fica a parede),
// borda (x ou z da parede), alturaDoTopo } e devolve true se achou.
const DISTANCIA_MAXIMA_ATE_A_PAREDE = 0.55; // metros do meio do corpo até a parede
const DIRECAO_MINIMA_PARA_A_PAREDE = 0.35; // quanto o joystick precisa apontar para ela
export function procurarParedeParaEscalar(x, z, alturaDoCorpo, direcaoX, direcaoZ, saida) {
  if (!gradeAtual) return false;
  // Testa primeiro o eixo para onde o joystick mais aponta
  const xPrimeiro = Math.abs(direcaoX) >= Math.abs(direcaoZ);
  return testarParede(x, z, alturaDoCorpo, xPrimeiro, xPrimeiro ? direcaoX : direcaoZ, saida) ||
    testarParede(x, z, alturaDoCorpo, !xPrimeiro, xPrimeiro ? direcaoZ : direcaoX, saida);
}

function testarParede(x, z, alturaDoCorpo, ehNoEixoX, direcao, saida) {
  if (Math.abs(direcao) < DIRECAO_MINIMA_PARA_A_PAREDE) return false;
  const sinal = Math.sign(direcao);
  const coordenada = ehNoEixoX ? x : z;
  const origem = ehNoEixoX ? gradeAtual.origemX : gradeAtual.origemZ;
  const borda = origem + Math.floor(coordenada - origem) + (sinal > 0 ? 1 : 0);
  if (Math.abs(borda - coordenada) > DISTANCIA_MAXIMA_ATE_A_PAREDE) return false;
  // Um pouquinho depois da parede: o chão lá em cima
  const depoisX = ehNoEixoX ? borda + sinal * 0.3 : x;
  const depoisZ = ehNoEixoX ? z : borda + sinal * 0.3;
  if (acharQuadradinho(gradeAtual, depoisX, depoisZ) < 0 || ehAguaFunda(depoisX, depoisZ)) return false;
  const alturaDoTopo = obterAlturaDoChao(depoisX, depoisZ);
  if (alturaDoTopo - alturaDoCorpo <= DEGRAU_MAXIMO) return false;
  saida.ehNoEixoX = ehNoEixoX;
  saida.sinal = sinal;
  saida.borda = borda;
  saida.alturaDoTopo = alturaDoTopo;
  return true;
}

// ---------- Caminhos (o chefe contorna beiradas e acha a rampa) ----------
// A grade vira um labirinto: de cada quadradinho dá para ir para o vizinho (norte, leste, sul,
// oeste) se o passo reto de centro a centro for permitido (não sobe degrau alto, não entra na
// água funda; descer pode). A partir do destino, uma "onda" conta quantos passos cada
// quadradinho está dele; quem anda segue sempre para o vizinho mais perto. A onda só é refeita
// quando o destino muda de quadradinho.
const PASSOS_DOS_VIZINHOS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
let passagens = null; // Uint8Array: bit d ligado = dá para ir do quadradinho para o vizinho d
let passosAteODestino = null; // Int16Array: -1 = não chega
let filaDaOnda = null;
let indiceDoDestino = -1;

function centroDoQuadradinho(indice) {
  return [gradeAtual.origemX + (indice % gradeAtual.colunas) + 0.5, gradeAtual.origemZ + Math.floor(indice / gradeAtual.colunas) + 0.5];
}

function calcularPassagens() {
  const total = gradeAtual.colunas * gradeAtual.linhas;
  passagens = new Uint8Array(total);
  passosAteODestino = new Int16Array(total);
  filaDaOnda = new Int32Array(total);
  for (let indice = 0; indice < total; indice++) {
    if (gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.aguaFunda) continue;
    const coluna = indice % gradeAtual.colunas;
    const linha = Math.floor(indice / gradeAtual.colunas);
    const [x, z] = centroDoQuadradinho(indice);
    PASSOS_DOS_VIZINHOS.forEach(([passoX, passoZ], direcao) => {
      const colunaVizinha = coluna + passoX;
      const linhaVizinha = linha + passoZ;
      if (colunaVizinha < 0 || colunaVizinha >= gradeAtual.colunas || linhaVizinha < 0 || linhaVizinha >= gradeAtual.linhas) return;
      if (medirAlturaNoFimDoPasso(x, z, obterAlturaDoChao(x, z), x + passoX, z + passoZ) !== null) passagens[indice] |= 1 << direcao;
    });
  }
}

// A onda a partir do destino (de trás para a frente: quem pode CHEGAR em cada quadradinho)
function espalharAOnda(destino) {
  passosAteODestino.fill(-1);
  passosAteODestino[destino] = 0;
  filaDaOnda[0] = destino;
  let inicio = 0;
  let fim = 1;
  while (inicio < fim) {
    const atual = filaDaOnda[inicio++];
    const coluna = atual % gradeAtual.colunas;
    const linha = Math.floor(atual / gradeAtual.colunas);
    for (let direcao = 0; direcao < 4; direcao++) {
      // Vizinho que, andando na direção contrária (para cá), chega no atual
      const colunaVizinha = coluna - PASSOS_DOS_VIZINHOS[direcao][0];
      const linhaVizinha = linha - PASSOS_DOS_VIZINHOS[direcao][1];
      if (colunaVizinha < 0 || colunaVizinha >= gradeAtual.colunas || linhaVizinha < 0 || linhaVizinha >= gradeAtual.linhas) continue;
      const vizinho = linhaVizinha * gradeAtual.colunas + colunaVizinha;
      if (passosAteODestino[vizinho] !== -1 || !(passagens[vizinho] & (1 << direcao))) continue;
      passosAteODestino[vizinho] = passosAteODestino[atual] + 1;
      filaDaOnda[fim++] = vizinho;
    }
  }
}

// Para onde andar, saindo de (deX, deZ), para chegar em (ateX, ateZ) pelo chão. Escreve a
// direção (sem tamanho fixo) em saida.x / saida.z. Sem grade, sem caminho ou já perto: em linha reta.
export function acharDirecaoDoCaminho(deX, deZ, ateX, ateZ, saida) {
  saida.x = ateX - deX;
  saida.z = ateZ - deZ;
  if (!gradeAtual) return saida;
  const destino = acharQuadradinho(gradeAtual, ateX, ateZ);
  let atual = acharQuadradinho(gradeAtual, deX, deZ);
  if (destino < 0 || atual < 0 || destino === atual) return saida;
  if (!passagens) calcularPassagens();
  if (destino !== indiceDoDestino) {
    indiceDoDestino = destino;
    espalharAOnda(destino);
  }
  if (passosAteODestino[atual] <= 0) return saida; // não há caminho: tenta em linha reta
  // Segue a onda alguns quadradinhos e mira no mais longe que dá para alcançar em linha reta
  const alturaDaqui = obterAlturaDoChao(deX, deZ);
  let alvoX = saida.x;
  let alvoZ = saida.z;
  let achouAlvo = false;
  for (let passo = 0; passo < QUADRADINHOS_DE_ANTECIPACAO && passosAteODestino[atual] > 0; passo++) {
    const coluna = atual % gradeAtual.colunas;
    const linha = Math.floor(atual / gradeAtual.colunas);
    let proximo = -1;
    for (let direcao = 0; direcao < 4; direcao++) {
      if (!(passagens[atual] & (1 << direcao))) continue;
      const vizinho = (linha + PASSOS_DOS_VIZINHOS[direcao][1]) * gradeAtual.colunas + coluna + PASSOS_DOS_VIZINHOS[direcao][0];
      if (passosAteODestino[vizinho] === passosAteODestino[atual] - 1) {
        proximo = vizinho;
        break;
      }
    }
    if (proximo < 0) break;
    atual = proximo;
    const [centroX, centroZ] = centroDoQuadradinho(atual);
    // O primeiro passo sempre vale; os seguintes só se o caminho reto até lá estiver livre
    if (achouAlvo && medirAlturaNoFimDoPasso(deX, deZ, alturaDaqui, centroX, centroZ) === null) break;
    alvoX = centroX - deX;
    alvoZ = centroZ - deZ;
    achouAlvo = true;
  }
  saida.x = alvoX;
  saida.z = alvoZ;
  return saida;
}
