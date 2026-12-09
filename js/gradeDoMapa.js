// Grade do mapa (etapa 18): o mapa é um quadriculado de quadradinhos de 1 m, e cada um recebe
// um bloco de construção (chão, plataformas de 1 a 9 m, rampa, caverna, água rasa e água funda). O desenho fica guardado como texto: uma linha por fileira, um
// símbolo por quadradinho (ex.: gradePadraoDoCerrado.js). A linha de cima é o norte (longe da
// câmera) e a primeira coluna é o oeste.
// Daqui saem as alturas de cada quadradinho; terreno.js usa para quem anda, malhaDaGrade.js
// para o 3D e o editor de mapa (telaDoEditorDeMapa.js) para desenhar a vista de cima.
//
// Andares (etapa 19, GDD 13.1.2): o mapa é uma pilha de grades do mesmo tamanho. O andar 0 é a
// grade de sempre (chão, plataformas, rampas, cavernas, água). Cada andar de cima tem uma
// "base" (altura em metros) e só blocos que flutuam: '-' vazio (o ar), '=' ponte (laje fina
// com o topo na base), '1' a '9' bloco que vai da base até base + N, e rampas que sobem a
// partir da base. Todo bloco de um andar de cima tem o fundo em base - ESPESSURA_DO_ANDAR:
// por baixo dele dá para passar.

export const TAMANHO_DO_QUADRADINHO = 1; // metros
export const NIVEL_MAXIMO_DAS_PLATAFORMAS = 9; // plataformas de 1 a 9 m
// Água: as duas ficam na altura do chão (decisão do dono). A rasa dá para atravessar (um pouco
// mais devagar); na funda ninguém entra (terreno.js), mas ela não tapa a vista nem os tiros.
export const FUNDO_DA_AGUA_RASA = 0;
export const FUNDO_DA_AGUA_FUNDA = 0;

export const TIPOS_DE_BLOCO = { chao: 0, rampa: 2, caverna: 3, aguaRasa: 4, aguaFunda: 5 };
// Direções da rampa (para onde ela sobe): 0 = norte (-z), 1 = leste (+x), 2 = sul (+z), 3 = oeste (-x)
const PASSO_DA_DIRECAO = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// Blocos de construção: símbolo no texto → o que é
export const BLOCOS = {
  0: { nome: 'Chão', tipo: TIPOS_DE_BLOCO.chao, altura: 0 },
  // Plataformas: o número é a altura em metros (1 a 9)
  // A rampa sobe para onde a seta aponta. A altura vem dos vizinhos: começa na altura do
  // quadradinho de trás e termina na do quadradinho da frente. Várias rampas em fila dividem a
  // subida (ex.: 2 rampas do chão até a plataforma 2).
  '^': { nome: 'Rampa', tipo: TIPOS_DE_BLOCO.rampa, direcao: 0 },
  '>': { nome: 'Rampa', tipo: TIPOS_DE_BLOCO.rampa, direcao: 1 },
  v: { nome: 'Rampa', tipo: TIPOS_DE_BLOCO.rampa, direcao: 2 },
  '<': { nome: 'Rampa', tipo: TIPOS_DE_BLOCO.rampa, direcao: 3 },
  // Caverna: chão na altura 0 debaixo de um teto (o teto some quando o jogador entra)
  c: { nome: 'Caverna', tipo: TIPOS_DE_BLOCO.caverna, altura: 0 },
  '.': { nome: 'Água rasa', tipo: TIPOS_DE_BLOCO.aguaRasa, altura: FUNDO_DA_AGUA_RASA },
  '~': { nome: 'Água funda', tipo: TIPOS_DE_BLOCO.aguaFunda, altura: FUNDO_DA_AGUA_FUNDA },
};
for (let nivel = 1; nivel <= NIVEL_MAXIMO_DAS_PLATAFORMAS; nivel++) {
  BLOCOS[nivel] = { nome: 'Plataforma ' + nivel, tipo: TIPOS_DE_BLOCO.chao, altura: nivel };
}

// Pontos de jogo (ficam por cima dos blocos): onde o jogador começa, os mobs, o chefe e a coleta.
// unico: só pode haver um (colocar outro muda ele de lugar); minimo: não dá para apagar o último.
export const PONTOS_DE_JOGO = {
  inicio: { nome: 'Início', letra: 'J', unico: true, minimo: 1 },
  capelobo: { nome: 'Capelobo', letra: 'C', unico: true, minimo: 1 },
  seriema: { nome: 'Seriema', letra: 'S', minimo: 1, maximo: 16 },
  sucata: { nome: 'Sucata', coleta: true, maximo: 40 },
  ervaMedicinal: { nome: 'Erva', coleta: true, maximo: 40 },
  fungoDeArvore: { nome: 'Fungo', coleta: true, maximo: 40 },
  // Decoração: árvore em billboard (arvores.js); o tronco bloqueia a passagem
  arvore: { nome: 'Árvore', letra: 'A', maximo: 80 },
};

// Os pontos são válidos? ([tipo, coluna, linha, andar] dentro da grade, com os obrigatórios).
// O andar é opcional (sem ele, andar 0). temChefe: false nos mapas sem chefe (sem Capelobo).
export function validarPontos(pontos, quantidadeDeColunas, quantidadeDeLinhas, quantidadeDeAndares = 1, temChefe = true) {
  if (!Array.isArray(pontos)) return false;
  const contagem = {};
  for (const ponto of pontos) {
    if (!Array.isArray(ponto) || !(ponto[0] in PONTOS_DE_JOGO)) return false;
    const [tipo, coluna, linha, andar = 0] = ponto;
    if (!Number.isInteger(coluna) || !Number.isInteger(linha) || coluna < 0 || coluna >= quantidadeDeColunas || linha < 0 || linha >= quantidadeDeLinhas) return false;
    if (!Number.isInteger(andar) || andar < 0 || andar >= quantidadeDeAndares) return false;
    contagem[tipo] = (contagem[tipo] || 0) + 1;
  }
  return Object.entries(PONTOS_DE_JOGO).every(([tipo, regra]) => {
    const quantidade = contagem[tipo] || 0;
    if (tipo === 'capelobo' && !temChefe) return quantidade === 0;
    return quantidade >= (regra.minimo || 0) && (!regra.unico || quantidade === 1) && (!regra.maximo || quantidade <= regra.maximo);
  });
}
export const SIMBOLO_DA_RAMPA = ['^', '>', 'v', '<']; // por direção

// ---------- Andares de cima ----------
export const SIMBOLO_VAZIO = '-';
export const SIMBOLO_DA_PONTE = '=';
export const ESPESSURA_DO_ANDAR = 0.3; // metros: espessura da ponte e do fundo dos blocos
export const MAXIMO_DE_ANDARES = 4; // contando o andar 0 (decisão do dono: 4 andares)
export const BASE_MAXIMA_DOS_ANDARES = 60; // metros
// Blocos que um andar de cima aceita
export const BLOCOS_DOS_ANDARES = {
  '-': { nome: 'Vazio' },
  '=': { nome: 'Ponte' },
  '^': BLOCOS['^'], '>': BLOCOS['>'], v: BLOCOS.v, '<': BLOCOS['<'],
};
for (let nivel = 1; nivel <= NIVEL_MAXIMO_DAS_PLATAFORMAS; nivel++) BLOCOS_DOS_ANDARES[nivel] = { nome: 'Bloco ' + nivel };

// As linhas de um andar de cima são válidas?
export function validarLinhasDoAndar(linhas, quantidadeDeColunas, quantidadeDeLinhas) {
  return Array.isArray(linhas) && linhas.length === quantidadeDeLinhas &&
    linhas.every((linha) => typeof linha === 'string' && linha.length === quantidadeDeColunas && [...linha].every((simbolo) => simbolo in BLOCOS_DOS_ANDARES));
}

// A base de um andar de cima é válida? (número entre 1 e a base máxima)
export function validarBase(base) {
  return typeof base === 'number' && Number.isFinite(base) && base >= 1 && base <= BASE_MAXIMA_DOS_ANDARES;
}

// Andar de cima vazio (só ar)
export function criarLinhasVazias(quantidadeDeColunas, quantidadeDeLinhas) {
  return Array.from({ length: quantidadeDeLinhas }, () => SIMBOLO_VAZIO.repeat(quantidadeDeColunas));
}

// Monta um andar de cima: a mesma grade do andar 0 (vazio e ponte contam como chão plano),
// com as alturas somadas à base, mais quais quadradinhos existem e quais são ponte.
function montarAndarDeCima(linhas, base) {
  const grade = montarGrade(linhas.map((linha) => linha.replace(/[-=]/g, '0')));
  const total = grade.colunas * grade.linhas;
  grade.base = base;
  grade.fundo = base - ESPESSURA_DO_ANDAR;
  grade.existe = new Uint8Array(total);
  grade.ehPonte = new Uint8Array(total);
  for (let indice = 0; indice < total; indice++) {
    const simbolo = linhas[Math.floor(indice / grade.colunas)][indice % grade.colunas];
    grade.existe[indice] = simbolo === SIMBOLO_VAZIO ? 0 : 1;
    grade.ehPonte[indice] = simbolo === SIMBOLO_DA_PONTE ? 1 : 0;
    grade.alturaBaixa[indice] += base;
    grade.alturaAlta[indice] += base;
  }
  return grade;
}

// Monta o mapa inteiro: o andar 0 (os campos de sempre: tipos, alturas...) com a lista dos
// andares de cima em andaresDeCima (cada um com base, fundo, existe, ehPonte e as alturas).
// andares: [{ linhas }, { base, linhas }, ...]
export function montarMapaComAndares(andares) {
  const grade = montarGrade(andares[0].linhas);
  grade.andaresDeCima = andares.slice(1).map((andar) => montarAndarDeCima(andar.linhas, andar.base));
  return grade;
}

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
    return tipo === TIPOS_DE_BLOCO.chao || tipo === TIPOS_DE_BLOCO.caverna || tipo === TIPOS_DE_BLOCO.aguaRasa ? grade.alturaAlta[indice] : null;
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
