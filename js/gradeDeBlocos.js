// A grade do mundo (versão 1.1.12): tudo o que é chão são blocos de 2 m, num só quadriculado. Aqui ficam a grade (que
// blocos têm chão), a leitura dos mapas desenhados com letras (mapasDoMundo.js e editorDeMapas.js) e a junção de várias partes numa só.

export const TAMANHO_DO_BLOCO = 2; // metros
export const acharBloco = (metros) => Math.round(metros / TAMANHO_DO_BLOCO);
export const VIZINHOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ateColuna e ateLinha: quantos blocos vão do meio até a beira, para cada lado
export function criarGrade(ateColuna, ateLinha) {
  const largura = ateColuna * 2 + 1;
  const cheios = new Uint8Array(largura * (ateLinha * 2 + 1));
  const lerIndice = (coluna, linha) => (linha + ateLinha) * largura + coluna + ateColuna;
  const todos = [];
  for (let linha = -ateLinha; linha <= ateLinha; linha++) for (let coluna = -ateColuna; coluna <= ateColuna; coluna++) todos.push([coluna, linha]);
  const grade = {
    todos, // os lugares todos, com chão ou não
    blocos: [], // só os que têm chão (fecharGrade)
    tem: (coluna, linha) => Math.abs(coluna) <= ateColuna && Math.abs(linha) <= ateLinha && cheios[lerIndice(coluna, linha)] === 1,
    temEm: (x, z) => grade.tem(acharBloco(x), acharBloco(z)),
    por(coluna, linha, cheio = true) { cheios[lerIndice(coluna, linha)] = cheio ? 1 : 0; },
    // Tem chão no ponto e a "folga" metros dele, para os quatro lados
    cabe: (x, z, folga) => grade.temEm(x, z) && VIZINHOS.every(([deX, deZ]) => grade.temEm(x + deX * folga, z + deZ * folga)),
    contarVizinhos: (coluna, linha) => VIZINHOS.filter(([deX, deZ]) => grade.tem(coluna + deX, linha + deZ)).length,
    estaCercado: (coluna, linha) => [-1, 0, 1].every((deX) => [-1, 0, 1].every((deZ) => grade.tem(coluna + deX, linha + deZ))),
    listar: () => todos.filter(([coluna, linha]) => grade.tem(coluna, linha)),
  };
  return grade;
}
// A forma está pronta: a lista dos blocos fica guardada (terreno.js usa a cada passo)
export function fecharGrade(grade) {
  grade.blocos = grade.listar();
  return grade;
}

// Lê um mapa desenhado ({ canto, blocos }, de mapasDoMundo.js ou do editor). Devolve { grade, gelo (ou null),
// lerLetra(coluna, linha), ehPiso(coluna, linha), meio: { x, z } (do desenho, em metros) }
export function lerMapa({ canto: [primeiraColuna, primeiraLinha], blocos }) {
  const ultimaColuna = primeiraColuna + blocos[0].length - 1;
  const ultimaLinha = primeiraLinha + blocos.length - 1;
  const tamanho = [Math.max(-primeiraColuna, ultimaColuna), Math.max(-primeiraLinha, ultimaLinha)];
  const grade = criarGrade(...tamanho);
  const gelo = criarGrade(...tamanho);
  const lerLetra = (coluna, linha) => blocos[linha - primeiraLinha]?.[coluna - primeiraColuna] ?? '.';
  for (const [coluna, linha] of grade.todos) {
    grade.por(coluna, linha, lerLetra(coluna, linha) !== '.');
    gelo.por(coluna, linha, lerLetra(coluna, linha) === 'l');
  }
  fecharGrade(gelo);
  return {
    grade: fecharGrade(grade),
    gelo: gelo.blocos.length > 0 ? gelo : null,
    lerLetra,
    ehPiso: (coluna, linha) => 'gl'.includes(lerLetra(coluna, linha)), // embaixo do gelo também é piso
    meio: { x: ((primeiraColuna + ultimaColuna) / 2) * TAMANHO_DO_BLOCO, z: ((primeiraLinha + ultimaLinha) / 2) * TAMANHO_DO_BLOCO },
  };
}

// As partes ligadas viram um chão só. partes: [{ grade, coluna, linha }], onde fica o meio de cada uma
const COLUNAS_DO_MUNDO = 14; // para cada lado da ilha atual
const LINHAS_DO_MUNDO = 27; // na abertura a ponte da ilha 1 vai até a linha -26
export const COLUNAS_DO_HUB = 45; // com a fila de ilhas (versão 1.1.29)
export function juntarGrades(partes, colunas = COLUNAS_DO_MUNDO) {
  const mundo = criarGrade(colunas, LINHAS_DO_MUNDO);
  for (const { grade, coluna, linha } of partes) for (const [daColuna, daLinha] of grade.blocos) mundo.por(daColuna + coluna, daLinha + linha);
  return fecharGrade(mundo);
}
