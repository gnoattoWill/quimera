// Chão com altura (etapa 18): planaltos (plataformas e paredes finas), rampas para subir
// nas plataformas, morros suaves e túneis (cavernas: caminhos e arenas debaixo da terra).
// - Quem anda (jogador, mobs, chefe) segue a altura do chão (manterDentroDoMapa, em jogador.js).
// - Degrau alto demais (a parede de um planalto) bloqueia: só se sobe e desce pelas rampas.
// - Fora de um mapa com terreno, o chão é plano (altura 0) e nada disso muda o jogo.
// Formas (coordenadas do mundo, em metros):
//   planalto: { tipo: 'planalto', pontos: [[x, z], ...] (polígono), altura }
//   rampa:    { tipo: 'rampa', de: [x, z], ate: [x, z], largura, alturaDe, alturaAte }
//   morro:    { tipo: 'morro', x, z, raio, altura } (subida suave, dá para andar por cima)
//   tunel:    { tipo: 'tunel', de: [x, z], ate: [x, z], largura } (chão em 0, debaixo de um teto)

// Maior diferença de altura que dá para subir ou descer de uma vez (de um quadro para o outro)
export const DEGRAU_MAXIMO = 0.45;
// Diferença de altura a partir da qual um golpe não alcança (um em cima do planalto, outro embaixo)
export const DIFERENCA_DE_ALTURA_PARA_ACERTAR = 1.3;

let formasDoTerreno = null; // null = chão plano

// Liga o terreno do mapa atual (ou null para chão plano). Cada forma ganha uma caixa em volta
// (para testar rápido se o ponto pode estar nela).
export function definirTerreno(formas) {
  formasDoTerreno = formas;
  if (!formas) return;
  for (const forma of formas) {
    if (forma.caixa) continue;
    if (forma.tipo === 'planalto') {
      const xs = forma.pontos.map((ponto) => ponto[0]);
      const zs = forma.pontos.map((ponto) => ponto[1]);
      forma.caixa = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    } else if (forma.tipo === 'morro') {
      forma.caixa = [forma.x - forma.raio, forma.x + forma.raio, forma.z - forma.raio, forma.z + forma.raio];
    } else {
      // rampa e túnel: retângulo ao longo do segmento de → até
      const meiaLargura = forma.largura / 2;
      forma.caixa = [
        Math.min(forma.de[0], forma.ate[0]) - meiaLargura, Math.max(forma.de[0], forma.ate[0]) + meiaLargura,
        Math.min(forma.de[1], forma.ate[1]) - meiaLargura, Math.max(forma.de[1], forma.ate[1]) + meiaLargura,
      ];
    }
  }
}

export function temTerreno() {
  return formasDoTerreno !== null;
}

function estaNaCaixa(forma, x, z) {
  const caixa = forma.caixa;
  return x >= caixa[0] && x <= caixa[1] && z >= caixa[2] && z <= caixa[3];
}

// Ponto dentro de polígono (raio para a direita contando quantas bordas cruza)
function estaNoPoligono(pontos, x, z) {
  let dentro = false;
  for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) {
    const [xi, zi] = pontos[i];
    const [xj, zj] = pontos[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) dentro = !dentro;
  }
  return dentro;
}

// Onde o ponto fica ao longo do segmento (0 = no começo, 1 = no fim) e a distância até a linha.
// Devolve -1 se estiver fora do retângulo do segmento.
function medirPosicaoNoSegmento(forma, x, z) {
  const comprimentoX = forma.ate[0] - forma.de[0];
  const comprimentoZ = forma.ate[1] - forma.de[1];
  const comprimentoAoQuadrado = comprimentoX * comprimentoX + comprimentoZ * comprimentoZ;
  const proporcao = ((x - forma.de[0]) * comprimentoX + (z - forma.de[1]) * comprimentoZ) / comprimentoAoQuadrado;
  if (proporcao < 0 || proporcao > 1) return -1;
  const distanciaDaLinha = Math.abs((x - forma.de[0]) * comprimentoZ - (z - forma.de[1]) * comprimentoX) / Math.sqrt(comprimentoAoQuadrado);
  return distanciaDaLinha <= forma.largura / 2 ? proporcao : -1;
}

// Está dentro de algum túnel? (devolve o túnel ou null)
export function acharTunel(x, z) {
  if (!formasDoTerreno) return null;
  for (const forma of formasDoTerreno) {
    if (forma.tipo === 'tunel' && estaNaCaixa(forma, x, z) && medirPosicaoNoSegmento(forma, x, z) >= 0) return forma;
  }
  return null;
}

// Altura do chão em (x, z): o mais alto entre as formas que cobrem o ponto.
// Dentro de um túnel o chão é 0 (passa por baixo do paredão).
export function obterAlturaDoChao(x, z) {
  if (!formasDoTerreno) return 0;
  if (acharTunel(x, z)) return 0;
  let altura = 0;
  for (const forma of formasDoTerreno) {
    if (forma.tipo === 'tunel' || !estaNaCaixa(forma, x, z)) continue;
    if (forma.tipo === 'planalto') {
      if (forma.altura > altura && estaNoPoligono(forma.pontos, x, z)) altura = forma.altura;
    } else if (forma.tipo === 'rampa') {
      const proporcao = medirPosicaoNoSegmento(forma, x, z);
      if (proporcao >= 0) altura = Math.max(altura, forma.alturaDe + (forma.alturaAte - forma.alturaDe) * proporcao);
    } else if (forma.tipo === 'morro') {
      const distancia = Math.hypot(x - forma.x, z - forma.z) / forma.raio;
      if (distancia < 1) {
        const subida = 1 - distancia;
        altura = Math.max(altura, forma.altura * subida * subida * (3 - 2 * subida)); // curva suave nas bordas
      }
    }
  }
  return altura;
}

// Guarda o último lugar válido de cada posição (jogador, mob, chefe), para voltar se ela
// tentar subir ou descer uma parede
const ultimosLugares = new WeakMap();
const DISTANCIA_DE_TELETRANSPORTE = 1.5; // mudou mais que isso de uma vez: foi colocado ali (não bloqueia)
// As paredes são finas (0,5 m): num quadro lento o passo pode ser maior que a parede, então o
// caminho é conferido em pedacinhos deste tamanho
const PASSO_DA_CONFERENCIA = 0.2;

// Altura do chão no fim de um passo em linha reta, ou null se no meio houver um degrau alto
function medirAlturaNoFimDoPasso(deX, deZ, alturaDoComeco, ateX, ateZ) {
  const pedacos = Math.max(1, Math.ceil(Math.hypot(ateX - deX, ateZ - deZ) / PASSO_DA_CONFERENCIA));
  let alturaAnterior = alturaDoComeco;
  for (let i = 1; i <= pedacos; i++) {
    const altura = obterAlturaDoChao(deX + ((ateX - deX) * i) / pedacos, deZ + ((ateZ - deZ) * i) / pedacos);
    if (Math.abs(altura - alturaAnterior) > DEGRAU_MAXIMO) return null;
    alturaAnterior = altura;
  }
  return alturaAnterior;
}

// Segue a altura do chão e não deixa passar por degraus altos (desliza ao longo da parede).
// Chamado por manterDentroDoMapa (jogador.js) depois de mover a posição.
export function seguirOChao(posicao) {
  if (!formasDoTerreno) return;
  let ultimo = ultimosLugares.get(posicao);
  if (!ultimo || Math.hypot(posicao.x - ultimo.x, posicao.z - ultimo.z) > DISTANCIA_DE_TELETRANSPORTE) {
    if (!ultimo) {
      ultimo = { x: 0, z: 0, altura: 0 };
      ultimosLugares.set(posicao, ultimo);
    }
    ultimo.x = posicao.x;
    ultimo.z = posicao.z;
    ultimo.altura = obterAlturaDoChao(posicao.x, posicao.z);
    posicao.y = ultimo.altura;
    return;
  }
  let altura = medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, posicao.x, posicao.z);
  if (altura === null) {
    // Bateu numa parede: tenta andar só em x, depois só em z; senão fica onde estava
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
  posicao.y = altura;
}
