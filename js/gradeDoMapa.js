// Grade do mapa (etapa 18): o mapa é um quadriculado de quadradinhos de 1 m, e cada um recebe
// um bloco de construção. O desenho fica guardado como texto: uma linha por fileira, um
// símbolo por quadradinho (ex.: gradePadraoDoCerrado.js). A linha de cima é o norte (longe da
// câmera) e a primeira coluna é o oeste.
// Daqui saem as alturas de cada quadradinho; terreno.js usa para quem anda, malhaDaGrade.js
// para o 3D e o editor de mapa (telaDoEditorDeMapa.js) para desenhar a vista de cima.

export const TAMANHO_DO_QUADRADINHO = 1; // metros
export const ALTURA_MINIMA_DAS_PAREDES = 2.4; // baixa o bastante para a câmera ver o jogador por cima
const PAREDE_ACIMA_DO_VIZINHO = 1.2; // parede ao lado de uma plataforma alta fica mais alta que ela

export const TIPOS_DE_BLOCO = { chao: 0, parede: 1, rampa: 2, caverna: 3 };
// Direções da rampa (para onde ela sobe): 0 = norte (-z), 1 = leste (+x), 2 = sul (+z), 3 = oeste (-x)
const PASSO_DA_DIRECAO = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// Blocos de construção: símbolo no texto → o que é
export const BLOCOS = {
  0: { nome: 'Chão', tipo: TIPOS_DE_BLOCO.chao, altura: 0 },
  1: { nome: 'Plataforma 1', tipo: TIPOS_DE_BLOCO.chao, altura: 1 },
  2: { nome: 'Plataforma 2', tipo: TIPOS_DE_BLOCO.chao, altura: 2 },
  3: { nome: 'Plataforma 3', tipo: TIPOS_DE_BLOCO.chao, altura: 3 },
  '#': { nome: 'Parede', tipo: TIPOS_DE_BLOCO.parede, altura: 0 },
  // A rampa sobe para onde a seta aponta. A altura vem dos vizinhos: começa na altura do
  // quadradinho de trás e termina na do quadradinho da frente. Várias rampas em fila dividem a
  // subida (ex.: 2 rampas do chão até a plataforma 2).
  '^': { nome: 'Rampa', tipo: TIPOS_DE_BLOCO.rampa, direcao: 0 },
  '>': { nome: 'Rampa', tipo: TIPOS_DE_BLOCO.rampa, direcao: 1 },
  v: { nome: 'Rampa', tipo: TIPOS_DE_BLOCO.rampa, direcao: 2 },
  '<': { nome: 'Rampa', tipo: TIPOS_DE_BLOCO.rampa, direcao: 3 },
  // Caverna: chão na altura 0 debaixo de um teto (o teto some quando o jogador entra)
  c: { nome: 'Caverna', tipo: TIPOS_DE_BLOCO.caverna, altura: 0 },
};
export const SIMBOLO_DA_RAMPA = ['^', '>', 'v', '<']; // por direção

// O texto é um mapa válido? (todas as linhas do mesmo tamanho, só símbolos conhecidos)
export function validarLinhas(linhas, quantidadeDeColunas, quantidadeDeLinhas) {
  return Array.isArray(linhas) && linhas.length === quantidadeDeLinhas &&
    linhas.every((linha) => typeof linha === 'string' && linha.length === quantidadeDeColunas && [...linha].every((simbolo) => simbolo in BLOCOS));
}

// Monta a grade a partir do texto: tipo, direção e alturas de cada quadradinho.
// alturaBaixa/alturaAlta: iguais nos blocos retos; na rampa, a altura do começo e do fim.
// O quadradinho (coluna, linha) fica de x = origemX + coluna até x + 1, e o mesmo em z.
export function montarGrade(linhas) {
  const quantidadeDeLinhas = linhas.length;
  const quantidadeDeColunas = linhas[0].length;
  const total = quantidadeDeColunas * quantidadeDeLinhas;
  const grade = {
    colunas: quantidadeDeColunas,
    linhas: quantidadeDeLinhas,
    origemX: -(quantidadeDeColunas * TAMANHO_DO_QUADRADINHO) / 2,
    origemZ: -(quantidadeDeLinhas * TAMANHO_DO_QUADRADINHO) / 2,
    tipos: new Uint8Array(total),
    direcoes: new Uint8Array(total),
    alturaBaixa: new Float32Array(total),
    alturaAlta: new Float32Array(total),
  };
  const indiceDe = (coluna, linha) => linha * quantidadeDeColunas + coluna;
  const estaDentro = (coluna, linha) => coluna >= 0 && coluna < quantidadeDeColunas && linha >= 0 && linha < quantidadeDeLinhas;

  // 1) Tipos e alturas dos blocos retos
  for (let linha = 0; linha < quantidadeDeLinhas; linha++) {
    for (let coluna = 0; coluna < quantidadeDeColunas; coluna++) {
      const bloco = BLOCOS[linhas[linha][coluna]] || BLOCOS[0];
      const indice = indiceDe(coluna, linha);
      grade.tipos[indice] = bloco.tipo;
      grade.direcoes[indice] = bloco.direcao || 0;
      grade.alturaBaixa[indice] = grade.alturaAlta[indice] = bloco.altura || 0;
    }
  }

  // 2) Rampas: cada fila de rampas na mesma direção sobe da altura de trás até a da frente
  const alturaDoPiso = (coluna, linha) => {
    if (!estaDentro(coluna, linha)) return null;
    const indice = indiceDe(coluna, linha);
    const tipo = grade.tipos[indice];
    return tipo === TIPOS_DE_BLOCO.chao || tipo === TIPOS_DE_BLOCO.caverna ? grade.alturaAlta[indice] : null;
  };
  const jaResolvida = new Uint8Array(total);
  for (let indice = 0; indice < total; indice++) {
    if (grade.tipos[indice] !== TIPOS_DE_BLOCO.rampa || jaResolvida[indice]) continue;
    const direcao = grade.direcoes[indice];
    const [passoX, passoZ] = PASSO_DA_DIRECAO[direcao];
    const ehRampaIgual = (coluna, linha) => estaDentro(coluna, linha) &&
      grade.tipos[indiceDe(coluna, linha)] === TIPOS_DE_BLOCO.rampa && grade.direcoes[indiceDe(coluna, linha)] === direcao;
    // Volta até o começo da fila (o pé da rampa)
    let coluna = indice % quantidadeDeColunas;
    let linha = Math.floor(indice / quantidadeDeColunas);
    while (ehRampaIgual(coluna - passoX, linha - passoZ)) { coluna -= passoX; linha -= passoZ; }
    const fila = [];
    const alturaDeTras = alturaDoPiso(coluna - passoX, linha - passoZ) ?? 0;
    while (ehRampaIgual(coluna, linha)) { fila.push(indiceDe(coluna, linha)); coluna += passoX; linha += passoZ; }
    const alturaDaFrente = alturaDoPiso(coluna, linha);
    // Sem plataforma mais alta na frente: sobe 1 m por quadradinho
    const alturaDoTopo = alturaDaFrente !== null && alturaDaFrente > alturaDeTras ? alturaDaFrente : alturaDeTras + fila.length;
    fila.forEach((indiceDaRampa, posicao) => {
      grade.alturaBaixa[indiceDaRampa] = alturaDeTras + ((alturaDoTopo - alturaDeTras) * posicao) / fila.length;
      grade.alturaAlta[indiceDaRampa] = alturaDeTras + ((alturaDoTopo - alturaDeTras) * (posicao + 1)) / fila.length;
      jaResolvida[indiceDaRampa] = 1;
    });
  }

  // 3) Paredes: 2,4 m, ou mais alta que a plataforma ao lado
  for (let linha = 0; linha < quantidadeDeLinhas; linha++) {
    for (let coluna = 0; coluna < quantidadeDeColunas; coluna++) {
      const indice = indiceDe(coluna, linha);
      if (grade.tipos[indice] !== TIPOS_DE_BLOCO.parede) continue;
      let alturaDoVizinho = 0;
      for (const [passoX, passoZ] of PASSO_DA_DIRECAO) {
        if (!estaDentro(coluna + passoX, linha + passoZ)) continue;
        const vizinho = indiceDe(coluna + passoX, linha + passoZ);
        if (grade.tipos[vizinho] !== TIPOS_DE_BLOCO.parede) alturaDoVizinho = Math.max(alturaDoVizinho, grade.alturaAlta[vizinho]);
      }
      grade.alturaBaixa[indice] = grade.alturaAlta[indice] = Math.max(ALTURA_MINIMA_DAS_PAREDES, alturaDoVizinho + PAREDE_ACIMA_DO_VIZINHO);
    }
  }
  return grade;
}

// Índice do quadradinho que contém (x, z), ou -1 fora da grade
export function acharQuadradinho(grade, x, z) {
  const coluna = Math.floor((x - grade.origemX) / TAMANHO_DO_QUADRADINHO);
  const linha = Math.floor((z - grade.origemZ) / TAMANHO_DO_QUADRADINHO);
  if (coluna < 0 || coluna >= grade.colunas || linha < 0 || linha >= grade.linhas) return -1;
  return linha * grade.colunas + coluna;
}

// Altura do chão dentro de um quadradinho (na rampa, depende de onde está nela)
export function medirAlturaNoQuadradinho(grade, indice, x, z) {
  if (grade.tipos[indice] !== TIPOS_DE_BLOCO.rampa) return grade.alturaAlta[indice];
  const dentroX = (x - grade.origemX) / TAMANHO_DO_QUADRADINHO - (indice % grade.colunas);
  const dentroZ = (z - grade.origemZ) / TAMANHO_DO_QUADRADINHO - Math.floor(indice / grade.colunas);
  // Quanto já subiu dentro do quadradinho (0 no pé, 1 no topo)
  const subida = [1 - dentroZ, dentroX, dentroZ, 1 - dentroX][grade.direcoes[indice]];
  return grade.alturaBaixa[indice] + (grade.alturaAlta[indice] - grade.alturaBaixa[indice]) * Math.min(1, Math.max(0, subida));
}
