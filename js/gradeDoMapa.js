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
// Água rasa no alto (versão 0.20.12, decisão do dono: rios no alto e cachoeiras): 'A' a 'I' =
// água rasa em cima de uma plataforma de 1 a 9 m. Funciona como a água rasa do chão (dá para
// atravessar, faz respingo), só que mais alta. Onde ela encontra um degrau de 2 m ou mais para
// baixo, nasce uma cachoeira (agua.js), que não dá para escalar (terreno.js).
export const SIMBOLOS_DA_AGUA_NO_ALTO = 'ABCDEFGHI';
for (let nivel = 1; nivel <= NIVEL_MAXIMO_DAS_PLATAFORMAS; nivel++) {
  BLOCOS[nivel] = { nome: 'Plataforma ' + nivel, tipo: TIPOS_DE_BLOCO.chao, altura: nivel };
  BLOCOS[SIMBOLOS_DA_AGUA_NO_ALTO[nivel - 1]] = { nome: 'Água no alto ' + nivel, tipo: TIPOS_DE_BLOCO.aguaRasa, altura: nivel };
}

// Pontos de jogo (ficam por cima dos blocos): onde o jogador começa, os mobs, o chefe e a coleta.
// unico: só pode haver um (colocar outro muda ele de lugar); minimo: não dá para apagar o último.
// Máximos dobrados na versão 0.20.9 (mapas 4 vezes maiores em área).
export const PONTOS_DE_JOGO = {
  inicio: { nome: 'Início', letra: 'J', unico: true, minimo: 1 },
  capelobo: { nome: 'Capelobo', letra: 'C', unico: true, minimo: 1, ehChefe: true },
  seriema: { nome: 'Seriema', letra: 'S', minimo: 1, maximo: 32, ehMob: true },
  sucata: { nome: 'Sucata', coleta: true, maximo: 80 },
  ervaMedicinal: { nome: 'Erva', coleta: true, maximo: 80 },
  fungoDeArvore: { nome: 'Fungo', coleta: true, maximo: 80 },
  // Decoração: árvore 3D (arvores.js); o tronco bloqueia a passagem e dá para escalar
  arvore: { nome: 'Árvore', letra: 'A', maximo: 200 },
  // Caatinga (etapa 20, GDD 13.1.4)
  mula: { nome: 'Mula-sem-cabeça', letra: 'U', unico: true, minimo: 1, ehChefe: true }, // chefe (versão 0.20.1)
  cachorroDoMato: { nome: 'Cachorro-do-mato', letra: 'K', minimo: 1, maximo: 32, ehMob: true },
  engrenagem: { nome: 'Engrenagem', coleta: true, maximo: 80 },
  pimentaDeCheiro: { nome: 'Pimenta', coleta: true, maximo: 80 },
  espinhoDeMandacaru: { nome: 'Espinho', coleta: true, maximo: 80 },
  mandacaru: { nome: 'Mandacaru', letra: 'M', maximo: 200 }, // como a árvore: escala e derruba
  moinho: { nome: 'Moinho', letra: 'W', maximo: 24 }, // moinho de vento enferrujado (bloqueia)
  ruina: { nome: 'Ruína', letra: 'R', maximo: 40 }, // casinha de pedra em ruína (bloqueia)
  // Mais dois mobs por bioma (versão 0.20.49, decisão do dono): ehOutroMob = mob que não é o
  // principal do bioma (não é invocado pelo chefe nem tem gigante). Sem mínimo: um mapa sem eles
  // (cópia antiga do editor) usa os do desenho original.
  ema: { nome: 'Ema', letra: 'E', maximo: 32, ehOutroMob: true },
  gaviao: { nome: 'Gavião', letra: 'G', maximo: 32, ehOutroMob: true }, // voa
  teiu: { nome: 'Teiú', letra: 'T', maximo: 32, ehOutroMob: true },
  urubu: { nome: 'Urubu', letra: 'B', maximo: 32, ehOutroMob: true }, // voa (versão 0.20.50: no lugar do carcará)
};
// Pontos de cada bioma (o editor só mostra estes e o mapa só aceita estes; biomas.js).
export const PONTOS_DO_CERRADO = ['inicio', 'capelobo', 'seriema', 'ema', 'gaviao', 'sucata', 'ervaMedicinal', 'fungoDeArvore', 'arvore'];

// Os pontos são válidos? ([tipo, coluna, linha, andar] dentro da grade, com os obrigatórios).
// O andar é opcional (sem ele, andar 0). temChefe: false nos mapas sem chefe.
// pontosPermitidos: os tipos que o mapa aceita (os do bioma dele).
export function validarPontos(pontos, quantidadeDeColunas, quantidadeDeLinhas, quantidadeDeAndares = 1, temChefe = true, pontosPermitidos = PONTOS_DO_CERRADO) {
  if (!Array.isArray(pontos)) return false;
  const contagem = {};
  for (const ponto of pontos) {
    if (!Array.isArray(ponto) || !pontosPermitidos.includes(ponto[0])) return false;
    const [tipo, coluna, linha, andar = 0] = ponto;
    if (!Number.isInteger(coluna) || !Number.isInteger(linha) || coluna < 0 || coluna >= quantidadeDeColunas || linha < 0 || linha >= quantidadeDeLinhas) return false;
    if (!Number.isInteger(andar) || andar < 0 || andar >= quantidadeDeAndares) return false;
    contagem[tipo] = (contagem[tipo] || 0) + 1;
  }
  return pontosPermitidos.every((tipo) => {
    const regra = PONTOS_DE_JOGO[tipo];
    const quantidade = contagem[tipo] || 0;
    if (regra.ehChefe && !temChefe) return quantidade === 0;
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

// Altura do chão dentro de um quadradinho (na rampa, depende de onde está nela).
// Com relevo natural (prepararRelevoNatural), a altura vem da superfície suavizada.
export function medirAlturaNoQuadradinho(grade, indice, x, z) {
  if (grade.relevo) return medirAlturaNoRelevo(grade, indice, x, z);
  if (grade.tipos[indice] !== TIPOS_DE_BLOCO.rampa) return grade.alturaAlta[indice];
  const dentroX = (x - grade.origemX) / TAMANHO_DO_QUADRADINHO - (indice % grade.colunas);
  const dentroZ = (z - grade.origemZ) / TAMANHO_DO_QUADRADINHO - Math.floor(indice / grade.colunas);
  // Quanto já subiu dentro do quadradinho (0 no pé, 1 no topo)
  const subida = [1 - dentroZ, dentroX, dentroZ, 1 - dentroX][grade.direcoes[indice]];
  return grade.alturaBaixa[indice] + (grade.alturaAlta[indice] - grade.alturaBaixa[indice]) * Math.min(1, Math.max(0, subida));
}

// ---------- Relevo natural (versões 0.19.11 e 0.19.12, GDD 13.1.3) ----------
// No andar 0 dos mapas de grade. A grade continua igual; muda a superfície onde se pisa (e que
// relevoNatural.js desenha):
// - cada quadradinho vira 8 triângulos em leque em volta do centro, com 9 alturas: o centro, os
//   4 cantos e o meio dos 4 lados;
// - vizinhos com diferença de até 1 m (DIFERENCA_MAXIMA_DA_ENCOSTA) se juntam: o meio do lado e
//   os cantos ficam na média deles. Assim um degrau de 1 m vira encosta (dá para subir andando)
//   e uma escada de degraus de 1 m vira um morro;
// - diferença maior que 1 m continua parede (paredão de rocha no desenho, escalada igual);
// - o centro fica na altura do bloco (o topo de uma plataforma larga continua plano);
// - água (versão 0.19.12): o fundo da água rasa e da funda fica abaixo do nível da água e se
//   junta com o chão em volta. A margem vira uma rampinha que desce para dentro da água, e a
//   linha onde o chão encontra a água fica arredondada. Fora da grade conta como água funda
//   (a beira da ilha também desce para o mar);
// - rampa e caverna ficam como eram.
export const DIFERENCA_MAXIMA_DA_ENCOSTA = 1.001;
export const NIVEL_DA_AGUA_NO_RELEVO = -0.12; // a superfície da água (o chão fica em 0)
const FUNDO_DA_AGUA_RASA_NO_RELEVO = -0.35; // os pés ficam aqui dentro da água rasa
export const FUNDO_DA_AGUA_FUNDA_NO_RELEVO = -0.7;
// Cantos: 0 = noroeste, 1 = nordeste, 2 = sudeste, 3 = sudoeste.
// Meios dos lados: 0 = norte, 1 = leste, 2 = sul, 3 = oeste.

// O quadradinho entra na suavização? (chão, plataforma e água; não rampa nem caverna)
export function entraNaEncosta(grade, indice) {
  const tipo = grade.tipos[indice];
  return tipo === TIPOS_DE_BLOCO.chao || tipo === TIPOS_DE_BLOCO.aguaRasa || tipo === TIPOS_DE_BLOCO.aguaFunda;
}

// Altura do bloco para a suavização (na água, o fundo; a água no alto fica sobre a plataforma)
function medirAlturaParaORelevo(grade, indice) {
  if (grade.tipos[indice] === TIPOS_DE_BLOCO.aguaRasa) return grade.alturaAlta[indice] + FUNDO_DA_AGUA_RASA_NO_RELEVO;
  if (grade.tipos[indice] === TIPOS_DE_BLOCO.aguaFunda) return FUNDO_DA_AGUA_FUNDA_NO_RELEVO;
  return grade.alturaAlta[indice];
}

// Alturas dos 4 cantos como a grade manda (na rampa, o lado de cima é mais alto)
export function medirCantosDaGrade(grade, indice, cantos) {
  if (grade.tipos[indice] === TIPOS_DE_BLOCO.caverna) return cantos.fill(0);
  cantos.fill(grade.alturaBaixa[indice]);
  if (grade.tipos[indice] === TIPOS_DE_BLOCO.rampa) {
    const cantosDoAlto = [[0, 1], [1, 2], [2, 3], [3, 0]][grade.direcoes[indice]];
    cantos[cantosDoAlto[0]] = grade.alturaAlta[indice];
    cantos[cantosDoAlto[1]] = grade.alturaAlta[indice];
  }
  return cantos;
}

// Calcula as 9 alturas de cada quadradinho (guardadas em grade.relevo)
export function prepararRelevoNatural(grade) {
  const { colunas, linhas } = grade;
  const total = colunas * linhas;
  const cantos = new Float32Array(total * 4);
  const meios = new Float32Array(total * 4);
  const centros = new Float32Array(total);
  const cantosDaGrade = [0, 0, 0, 0];
  const indiceDe = (coluna, linha) => (coluna >= 0 && coluna < colunas && linha >= 0 && linha < linhas ? linha * colunas + coluna : -1);
  // 1) Quem não entra na encosta: as alturas de sempre (rampa: plano inclinado)
  for (let indice = 0; indice < total; indice++) {
    medirCantosDaGrade(grade, indice, cantosDaGrade);
    for (let k = 0; k < 4; k++) {
      cantos[indice * 4 + k] = cantosDaGrade[k];
      meios[indice * 4 + k] = (cantosDaGrade[k] + cantosDaGrade[(k + 1) % 4]) / 2;
    }
    centros[indice] = (cantosDaGrade[0] + cantosDaGrade[1] + cantosDaGrade[2] + cantosDaGrade[3]) / 4;
  }
  // 2) Meio dos lados: média com o vizinho do outro lado, se a diferença for de até 1 m
  const PASSOS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let linha = 0; linha < linhas; linha++) {
    for (let coluna = 0; coluna < colunas; coluna++) {
      const indice = linha * colunas + coluna;
      if (!entraNaEncosta(grade, indice)) continue;
      const altura = medirAlturaParaORelevo(grade, indice);
      for (let lado = 0; lado < 4; lado++) {
        const vizinho = indiceDe(coluna + PASSOS[lado][0], linha + PASSOS[lado][1]);
        // Fora da grade: água funda (o mar em volta da ilha)
        let alturaDoVizinho = null;
        if (vizinho < 0) alturaDoVizinho = FUNDO_DA_AGUA_FUNDA_NO_RELEVO;
        else if (entraNaEncosta(grade, vizinho)) alturaDoVizinho = medirAlturaParaORelevo(grade, vizinho);
        const juntaComOVizinho = alturaDoVizinho !== null && Math.abs(alturaDoVizinho - altura) <= DIFERENCA_MAXIMA_DA_ENCOSTA;
        meios[indice * 4 + lado] = juntaComOVizinho ? (altura + alturaDoVizinho) / 2 : altura;
      }
    }
  }
  // 3) Cantos: os até 4 quadradinhos que se encontram em cada ponto da grade formam grupos
  //    (alturas em sequência, sem pulo maior que 1 m); cada um fica na média do seu grupo
  const alturasNoPonto = [];
  const grupoFoiCalculado = new Uint8Array(total * 4);
  for (let linhaDoPonto = 0; linhaDoPonto <= linhas; linhaDoPonto++) {
    for (let colunaDoPonto = 0; colunaDoPonto <= colunas; colunaDoPonto++) {
      // Quadradinhos em volta do ponto e qual canto deles é este ponto
      alturasNoPonto.length = 0;
      const emVolta = [[-1, -1, 2], [0, -1, 3], [-1, 0, 1], [0, 0, 0]];
      for (const [passoColuna, passoLinha, canto] of emVolta) {
        const indice = indiceDe(colunaDoPonto + passoColuna, linhaDoPonto + passoLinha);
        if (indice < 0) alturasNoPonto.push([FUNDO_DA_AGUA_FUNDA_NO_RELEVO, -1]); // fora: o mar
        else if (entraNaEncosta(grade, indice)) alturasNoPonto.push([medirAlturaParaORelevo(grade, indice), indice * 4 + canto]);
      }
      if (alturasNoPonto.length < 1) continue;
      alturasNoPonto.sort((a, b) => a[0] - b[0]);
      let inicioDoGrupo = 0;
      for (let i = 1; i <= alturasNoPonto.length; i++) {
        const fimDoGrupo = i === alturasNoPonto.length || alturasNoPonto[i][0] - alturasNoPonto[i - 1][0] > DIFERENCA_MAXIMA_DA_ENCOSTA;
        if (!fimDoGrupo) continue;
        let soma = 0;
        for (let j = inicioDoGrupo; j < i; j++) soma += alturasNoPonto[j][0];
        for (let j = inicioDoGrupo; j < i; j++) {
          if (alturasNoPonto[j][1] < 0) continue;
          cantos[alturasNoPonto[j][1]] = soma / (i - inicioDoGrupo);
          grupoFoiCalculado[alturasNoPonto[j][1]] = 1;
        }
        inicioDoGrupo = i;
      }
    }
  }
  for (let indice = 0; indice < total; indice++) {
    if (!entraNaEncosta(grade, indice)) continue;
    centros[indice] = medirAlturaParaORelevo(grade, indice);
    // Ponto que só tinha este quadradinho em volta (canto sozinho): a altura dele
    for (let k = 0; k < 4; k++) if (!grupoFoiCalculado[indice * 4 + k]) cantos[indice * 4 + k] = centros[indice];
  }
  grade.relevo = { cantos, meios, centros };
}

// Posição (dentro do quadradinho, de 0 a 1) dos 9 pontos: cantos 0-3, meios 4-7, centro 8
const POSICAO_DOS_PONTOS = [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5], [0.5, 0.5]];
// Os 8 triângulos (centro, ponto, ponto) em volta: por lado, canto-meio e meio-canto
export const TRIANGULOS_DO_QUADRADINHO = [
  [8, 0, 4], [8, 4, 1], [8, 1, 5], [8, 5, 2], [8, 2, 6], [8, 6, 3], [8, 3, 7], [8, 7, 0],
];
export { POSICAO_DOS_PONTOS };

// Altura de um dos 9 pontos de um quadradinho (0-3 cantos, 4-7 meios, 8 centro)
export function obterAlturaDoPonto(relevo, indice, ponto) {
  if (ponto < 4) return relevo.cantos[indice * 4 + ponto];
  if (ponto < 8) return relevo.meios[indice * 4 + ponto - 4];
  return relevo.centros[indice];
}

// Altura da superfície suavizada em (x, z): acha o triângulo do leque e interpola
function medirAlturaNoRelevo(grade, indice, x, z) {
  const relevo = grade.relevo;
  const u = Math.min(1, Math.max(0, x - grade.origemX - (indice % grade.colunas)));
  const v = Math.min(1, Math.max(0, z - grade.origemZ - Math.floor(indice / grade.colunas)));
  const du = u - 0.5;
  const dv = v - 0.5;
  // Lado (fatia do leque) e metade dele
  let lado;
  if (Math.abs(dv) >= Math.abs(du)) lado = dv < 0 ? 0 : 2;
  else lado = du > 0 ? 1 : 3;
  const aoLongo = lado === 0 ? du : lado === 1 ? dv : lado === 2 ? -du : -dv; // < 0: primeira metade
  const triangulo = TRIANGULOS_DO_QUADRADINHO[lado * 2 + (aoLongo < 0 ? 0 : 1)];
  // Coordenadas baricêntricas (peso de cada ponto do triângulo)
  const [a, b, c] = triangulo;
  const [ax, az] = POSICAO_DOS_PONTOS[a];
  const [bx, bz] = POSICAO_DOS_PONTOS[b];
  const [cx, cz] = POSICAO_DOS_PONTOS[c];
  const determinante = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  const pesoA = ((bz - cz) * (u - cx) + (cx - bx) * (v - cz)) / determinante;
  const pesoB = ((cz - az) * (u - cx) + (ax - cx) * (v - cz)) / determinante;
  const pesoC = 1 - pesoA - pesoB;
  return pesoA * obterAlturaDoPonto(relevo, indice, a) + pesoB * obterAlturaDoPonto(relevo, indice, b) + pesoC * obterAlturaDoPonto(relevo, indice, c);
}

// ---------- Nível da água em cada lugar (versão 0.20.12: água no alto) ----------
// A água do chão fica em NIVEL_DA_AGUA_NO_RELEVO; a água no alto, na altura da plataforma dela
// + esse nível. Na margem da água no alto (quadradinho seco vizinho, da mesma altura mais ou
// menos 1 m) vale o nível dela, para a margem e o fundo serem desenhados certos. Embaixo de uma
// cachoeira (vizinho 2 m ou mais abaixo), vale o nível do próprio lugar.
export function ehAguaNoAlto(grade, indice) {
  return indice >= 0 && grade.tipos[indice] === TIPOS_DE_BLOCO.aguaRasa && grade.alturaAlta[indice] > 0;
}

export function medirNivelDaAgua(grade, x, z) {
  const indice = acharQuadradinho(grade, x, z);
  if (indice < 0) return NIVEL_DA_AGUA_NO_RELEVO;
  // Guardado por quadradinho (o desenho do relevo pergunta muitas vezes)
  if (!grade.niveisDaAgua) {
    grade.niveisDaAgua = new Float32Array(grade.colunas * grade.linhas);
    for (let i = 0; i < grade.niveisDaAgua.length; i++) grade.niveisDaAgua[i] = calcularNivelDoQuadradinho(grade, i);
  }
  return grade.niveisDaAgua[indice];
}

function calcularNivelDoQuadradinho(grade, indice) {
  if (ehAguaNoAlto(grade, indice)) return grade.alturaAlta[indice] + NIVEL_DA_AGUA_NO_RELEVO;
  const alturaAqui = grade.alturaAlta[indice];
  if (alturaAqui < 0.5 || grade.tipos[indice] === TIPOS_DE_BLOCO.aguaRasa) return NIVEL_DA_AGUA_NO_RELEVO;
  const coluna = indice % grade.colunas;
  const linha = Math.floor(indice / grade.colunas);
  let nivel = NIVEL_DA_AGUA_NO_RELEVO;
  for (let passoZ = -1; passoZ <= 1; passoZ++) {
    for (let passoX = -1; passoX <= 1; passoX++) {
      const outraColuna = coluna + passoX;
      const outraLinha = linha + passoZ;
      if (outraColuna < 0 || outraColuna >= grade.colunas || outraLinha < 0 || outraLinha >= grade.linhas) continue;
      const vizinho = outraLinha * grade.colunas + outraColuna;
      if (!ehAguaNoAlto(grade, vizinho)) continue;
      const alturaDaAgua = grade.alturaAlta[vizinho];
      if (Math.abs(alturaDaAgua - alturaAqui) <= DIFERENCA_MAXIMA_DA_ENCOSTA) nivel = Math.max(nivel, alturaDaAgua + NIVEL_DA_AGUA_NO_RELEVO);
    }
  }
  return nivel;
}
