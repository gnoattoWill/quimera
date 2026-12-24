// Mais triângulos numa forma pronta, para ela ficar mais redonda (versão 1.0.85, pedido do dono: "modelo dos
// macaquinhos com mais 300 tri"). Quem usa é o peleDoMacaquinho.js, uma vez, ao criar a forma.
// Cada aresta (a linha entre dois triângulos) partida ao meio dá 2 triângulos a mais. São partidas primeiro as que
// ficam mais longe da curva de verdade: o ponto novo sai para cima dela, seguindo as normais das duas pontas.
// Beiras e emendas entre partes da pele (cabeça e orelha, por exemplo) ficam como estão: não abre fresta.

const VOLTAS = 3; // em cada uma, um triângulo só pode ser partido uma vez

// forma: listas de números { posicoes, normais (3 por ponto), partes (2), juntas, pesos (4), triangulos (3 por triângulo) }.
// Muda as próprias listas
export function arredondarForma(forma, triangulosAMais) {
  let cortesQueFaltam = Math.floor(triangulosAMais / 2);
  for (let volta = 0; volta < VOLTAS && cortesQueFaltam > 0; volta++) {
    const jaPartidos = new Set();
    const cortesDaVolta = Math.ceil(cortesQueFaltam / (VOLTAS - volta));
    let feitos = 0;
    for (const { a, b, doisLados } of listarArestas(forma)) {
      if (feitos === cortesDaVolta) break;
      if (doisLados.some((triangulo) => jaPartidos.has(triangulo))) continue;
      const meio = criarPontoDoMeio(forma, a, b);
      for (const triangulo of doisLados) {
        jaPartidos.add(triangulo);
        partirTriangulo(forma.triangulos, triangulo, a, b, meio);
      }
      feitos += 1;
    }
    cortesQueFaltam -= feitos;
  }
}

// As arestas que podem ser partidas, da mais longe da curva para a mais perto
function listarArestas(forma) {
  const { triangulos, partes } = forma;
  const arestas = new Map();
  for (let triangulo = 0; triangulo < triangulos.length / 3; triangulo++) {
    for (let lado = 0; lado < 3; lado++) {
      const de = triangulos[triangulo * 3 + lado];
      const ate = triangulos[triangulo * 3 + ((lado + 1) % 3)];
      const chave = Math.min(de, ate) * 100000 + Math.max(de, ate);
      if (!arestas.has(chave)) arestas.set(chave, { a: Math.min(de, ate), b: Math.max(de, ate), doisLados: [], desvio: 0 });
      arestas.get(chave).doisLados.push(triangulo);
    }
  }
  const ehMesmaParte = (a, b) => partes[a * 2] === partes[b * 2] && Math.sign(partes[a * 2 + 1]) === Math.sign(partes[b * 2 + 1]);
  const lista = [...arestas.values()].filter(({ a, b, doisLados }) => doisLados.length === 2 && ehMesmaParte(a, b));
  for (const aresta of lista) aresta.desvio = Math.hypot(...medirDesvio(forma, aresta.a, aresta.b));
  return lista.sort((uma, outra) => outra.desvio - uma.desvio);
}

// Do meio da linha reta até a curva (x, y, z): a conta dos "triângulos PN", que usa a normal de cada ponta
function medirDesvio({ posicoes, normais }, a, b) {
  let subidaEmA = 0;
  let subidaEmB = 0;
  for (let eixo = 0; eixo < 3; eixo++) {
    const deAAteB = posicoes[b * 3 + eixo] - posicoes[a * 3 + eixo];
    subidaEmA += deAAteB * normais[a * 3 + eixo];
    subidaEmB -= deAAteB * normais[b * 3 + eixo];
  }
  return [0, 1, 2].map((eixo) => -(subidaEmA * normais[a * 3 + eixo] + subidaEmB * normais[b * 3 + eixo]) / 8);
}

function criarPontoDoMeio(forma, a, b) {
  const { posicoes, normais, partes, juntas, pesos } = forma;
  const desvio = medirDesvio(forma, a, b);
  const normal = [0, 1, 2].map((eixo) => normais[a * 3 + eixo] + normais[b * 3 + eixo]);
  const tamanho = Math.hypot(...normal) || 1;
  // As juntas que puxam as duas pontas puxam o meio: as 4 mais fortes
  const puxoes = new Map();
  for (const ponto of [a, b]) {
    for (let i = ponto * 4; i < ponto * 4 + 4; i++) if (pesos[i] > 0) puxoes.set(juntas[i], (puxoes.get(juntas[i]) ?? 0) + pesos[i]);
  }
  const maisFortes = [...puxoes].sort((um, outro) => outro[1] - um[1]).slice(0, 4);
  const total = maisFortes.reduce((soma, [, puxao]) => soma + puxao, 0);
  for (let eixo = 0; eixo < 3; eixo++) {
    posicoes.push((posicoes[a * 3 + eixo] + posicoes[b * 3 + eixo]) / 2 + desvio[eixo]);
    normais.push(normal[eixo] / tamanho);
  }
  partes.push(partes[a * 2], (partes[a * 2 + 1] + partes[b * 2 + 1]) / 2);
  for (let i = 0; i < 4; i++) {
    juntas.push(maisFortes[i]?.[0] ?? 0);
    pesos.push((maisFortes[i]?.[1] ?? 0) / total);
  }
  return posicoes.length / 3 - 1;
}

// (a, b, outro) vira (a, meio, outro) e (meio, b, outro), virados para o mesmo lado
function partirTriangulo(triangulos, triangulo, a, b, meio) {
  const pontos = triangulos.slice(triangulo * 3, triangulo * 3 + 3);
  triangulos.push(...pontos.map((ponto) => (ponto === a ? meio : ponto)));
  pontos.forEach((ponto, i) => { if (ponto === b) triangulos[triangulo * 3 + i] = meio; });
}
