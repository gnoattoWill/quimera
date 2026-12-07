// Chão com altura (etapa 18): o mapa é uma grade de quadradinhos de 1 m (gradeDoMapa.js) com
// chão, plataformas, rampas, cavernas, água rasa e água funda.
// - Quem anda (jogador, mobs, chefe) segue a altura do chão (manterDentroDoMapa, em jogador.js).
// - Degrau alto demais para SUBIR (beirada de plataforma) bloqueia: só se sobe pelas rampas.
// - Para baixo, dá para cair de qualquer beirada: o corpo cai com gravidade até o chão.
// - Água funda (na altura do chão) ninguém atravessa.
// - Na água rasa, todos andam mais devagar.
// - Fora de um mapa com grade, o chão é plano (altura 0) e nada disso muda o jogo.
import { TIPOS_DE_BLOCO, acharQuadradinho, medirAlturaNoQuadradinho } from './gradeDoMapa.js';

// Maior diferença de altura que dá para subir de uma vez (descer, dá qualquer uma: cai)
export const DEGRAU_MAXIMO = 0.45;
// Queda das beiradas: aceleração para baixo (m/s²) e o maior intervalo entre dois quadros
const GRAVIDADE = 25;
const MAIOR_INTERVALO_DA_QUEDA = 0.1;
// Diferença de altura a partir da qual um golpe não alcança (um em cima da plataforma, outro embaixo)
export const DIFERENCA_DE_ALTURA_PARA_ACERTAR = 1.3;
// Na água rasa, cada passo anda só esta fração
const RAPIDEZ_NA_AGUA_RASA = 0.5;

let gradeAtual = null; // null = chão plano

// Liga a grade do mapa atual (montarGrade, em gradeDoMapa.js) ou null para chão plano
export function definirTerreno(grade) {
  gradeAtual = grade;
}

export function temTerreno() {
  return gradeAtual !== null;
}

// É água funda? (ninguém entra)
function ehAguaFunda(x, z) {
  const indice = acharQuadradinho(gradeAtual, x, z);
  return indice >= 0 && gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.aguaFunda;
}

// Está na água rasa?
function estaNaAguaRasa(x, z) {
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
function medirAlturaNoFimDoPasso(deX, deZ, alturaDoComeco, ateX, ateZ) {
  const pedacos = Math.max(1, Math.ceil(Math.hypot(ateX - deX, ateZ - deZ) / PASSO_DA_CONFERENCIA));
  let alturaAnterior = alturaDoComeco;
  for (let i = 1; i <= pedacos; i++) {
    const x = deX + ((ateX - deX) * i) / pedacos;
    const z = deZ + ((ateZ - deZ) * i) / pedacos;
    if (ehAguaFunda(x, z)) return null;
    const altura = obterAlturaDoChao(x, z);
    if (altura - alturaAnterior > DEGRAU_MAXIMO) return null;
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
  let altura = medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, posicao.x, posicao.z);
  if (altura === null) {
    // Bateu num degrau alto: tenta andar só em x, depois só em z; senão fica onde estava
    const alturaSoEmX = medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, posicao.x, ultimo.z);
    const alturaSoEmZ = alturaSoEmX === null ? medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, ultimo.x, posicao.z) : null;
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
  if (ultimo.alturaDoCorpo > altura) {
    ultimo.velocidadeDaQueda += GRAVIDADE * segundos;
    ultimo.alturaDoCorpo = Math.max(altura, ultimo.alturaDoCorpo - ultimo.velocidadeDaQueda * segundos);
  }
  if (ultimo.alturaDoCorpo <= altura) {
    ultimo.alturaDoCorpo = altura;
    ultimo.velocidadeDaQueda = 0;
  }
  posicao.y = ultimo.alturaDoCorpo;
}
