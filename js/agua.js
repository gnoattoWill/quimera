// Água dos mapas de grade (versão 0.20.7, GDD 13.1.3): um shader próprio (programa que roda na
// placa de vídeo e decide a cor de cada pixel), no estilo das águas claras e cartunescas de jogos
// de praia. Versão 0.20.8 (decisão do dono): os padrões viraram desenhos em SVG, como o chão e a
// rocha (texturasDoRelevo.js), com bordas lisas e cores em faixas (toon), no lugar dos "pixels"
// grandes e do pontilhado do PS1, que não combinavam com o resto do jogo.
// - Profundidade: turquesa clara perto da margem, azul forte longe dela, em faixas de cor.
// - Transparência: na rasa dá para ver o fundo; na funda, quase nada.
// - Cáusticas: rede de luz (desenho SVG de células) que se mexe no fundo da água rasa.
// - Espuma: faixa branca com borda de bolhas (desenho SVG) que vai e vem na margem (e em volta de
//   pedras e pilares), com um contorno mais escuro, e linhas que andam em direção à margem.
// - Superfície: ondinhas mexendo os pontos da malha e estrelinhas de sol (desenho SVG) piscando.
// - Anéis: quem anda na água rasa (ou cai nela) abre anéis na própria superfície (emitirOnda).
// Para saber "perto da margem" e "quão fundo", o jogo monta um mapa da água ao carregar o mapa: uma
// tabela de números (4 por metro) com a distância até a margem e a profundidade. O shader só
// consulta essa tabela.
// O fundo da água é desenhado mais baixo do que a colisão (abaixarFundoNoDesenho, usado por
// relevoNatural.js): dá o que ver através da água, e os pés continuam onde sempre estiveram.
// Desempenho: um material só para toda a água (lagos e mar em volta), 2 malhas e 3 desenhos SVG
// pequenos (256 px), feitos uma vez só.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { criarTexturaDoSvg, montarSvgQueRepete, criarSorteio } from './texturasDoRelevo.js';
import { acharQuadradinho, medirAlturaNoQuadradinho, NIVEL_DA_AGUA_NO_RELEVO, FUNDO_DA_AGUA_FUNDA_NO_RELEVO } from './gradeDoMapa.js';

// ===== Valores para ajustar testando =====
// Cores (do Cerrado; a Caatinga usa as do bioma: açude barrento)
const COR_DA_AGUA_RASA = 0x6ee0cc; // turquesa clara, perto da margem
const COR_DA_AGUA_FUNDA = 0x1d5fae; // azul forte, longe da margem
const COR_DA_ESPUMA = 0xf4fffb;
const COR_DAS_CAUSTICAS = 0xfdffe0; // luz do sol no fundo
const COR_DOS_BRILHOS = 0xffffff;
const COR_DOS_ANEIS = 0xe8fff8;
// Profundidade e transparência
const DISTANCIA_ATE_A_COR_FUNDA = 3.5; // metros da margem até a água ficar toda azul forte
const PESO_DA_PROFUNDIDADE_NA_COR = 0.3; // 0 = cor só pela distância da margem; 1 = só pela profundidade
const OPACIDADE_NA_RASA = 0.42; // 0 = invisível, 1 = não deixa ver nada
const OPACIDADE_NA_FUNDA = 0.93;
const PROFUNDIDADE_OPACA = 1.6; // metros (no desenho) em que a água chega na opacidade da funda
// Fundo visível: quanto o fundo desce só no desenho (a colisão fica igual)
const FATOR_DO_FUNDO_NO_DESENHO = 2.4; // a água rasa (23 cm) vira uns 55 cm
const DESCIDA_EXTRA_DA_FUNDA = 1.0; // a cada metro além da rasa, desce mais isto (a funda vira ~1,7 m)
const FUNDURA_DA_RASA = 0.23; // a água rasa da colisão: do nível da água até os pés
// Cores em faixas (toon, como os modelos do jogo): quantos tons da margem até o fundo
const TONS_DA_AGUA = 4; // 0 ou 1 = degradê liso
// Cáusticas (desenho de células: a luz é a linha entre elas)
const METROS_POR_DESENHO_DAS_CAUSTICAS = 4; // o desenho (5 x 5 células) cobre este tanto
const VELOCIDADE_DAS_CAUSTICAS = 0.5;
const TORCAO_DAS_CAUSTICAS = 0.05; // quanto a rede ondula
const FORCA_DAS_CAUSTICAS = 0.6;
const PROFUNDIDADE_SEM_CAUSTICAS = 1.3; // metros: mais fundo que isto, sem cáusticas
const DESVIO_DAS_CAUSTICAS = 0.6; // quanto elas "afundam" conforme o ângulo da câmera
// Espuma
const LARGURA_DA_ESPUMA = 0.28; // metros a partir da margem
const VAI_E_VEM_DA_ESPUMA = 0.35; // quanto a faixa encolhe e cresce (0 a 1)
const VELOCIDADE_DO_VAI_E_VEM = 1.6;
const RECORTE_DA_ESPUMA = 0.16; // metros: quanto as bolhas avançam para fora da faixa
const METROS_POR_DESENHO_DA_ESPUMA = 2.5;
const VELOCIDADE_DA_ESPUMA = 0.12; // as bolhas deslizam (metros por segundo)
const LARGURA_DO_CONTORNO_DA_ESPUMA = 0.07; // risco mais escuro logo fora da espuma
const ESCURO_DO_CONTORNO = 0.7; // 1 = sem contorno
const ESPACO_DAS_LINHAS_DE_ESPUMA = 0.9; // metros entre as linhas que andam para a margem
const VELOCIDADE_DAS_LINHAS_DE_ESPUMA = 0.45;
const ALCANCE_DAS_LINHAS_DE_ESPUMA = 2.0; // metros da margem
const LARGURA_DAS_LINHAS_DE_ESPUMA = 0.06; // em partes do espaço entre elas
// Superfície
const ALTURA_DAS_ONDINHAS = 0.035; // metros (para cima e para baixo)
const TAMANHO_DAS_ONDINHAS = 2.2; // metros de uma crista à outra
const VELOCIDADE_DAS_ONDINHAS = 1.3;
const CLARIDADE_DAS_CRISTAS = 3.0; // as cristas ficam um pouco mais claras
const METROS_POR_DESENHO_DOS_BRILHOS = 6; // o desenho tem 7 estrelinhas
const VELOCIDADE_DOS_BRILHOS = 0.5; // piscadas por segundo de cada estrelinha
const DURACAO_DO_BRILHO = 0.18; // parte da piscada em que ela aparece
// Anéis (pisadas e quedas)
const QUANTIDADE_DE_ONDAS = 12; // anéis ao mesmo tempo
const VIDA_DO_ANEL = 0.8; // segundos
const RAIO_INICIAL_DO_ANEL = 0.25; // metros (vezes a força)
const RAIO_FINAL_DO_ANEL = 1.0;
const ESPESSURA_DO_ANEL = 0.045;
// Mapa da água
const PONTOS_DO_MAPA_POR_METRO = 4;
const MARGEM_DO_MAPA_DA_AGUA = 4; // metros em volta da grade (o mar perto da ilha)
const DISTANCIA_MAXIMA_GUARDADA = 8; // metros
const PROFUNDIDADE_MAXIMA_GUARDADA = 2.5; // metros
// Mar em volta da ilha
const LARGURA_DO_MAR = 60;
const LADO_DO_PEDACO_DO_MAR = 2; // metros: pedaços menores = ondinhas mais bonitas e curva certa
// =========================================

// Fundo da água no desenho: abaixo do nível da água, o chão desce mais do que na colisão
export function abaixarFundoNoDesenho(altura) {
  if (altura >= NIVEL_DA_AGUA_NO_RELEVO) return altura;
  const fundura = NIVEL_DA_AGUA_NO_RELEVO - altura;
  return NIVEL_DA_AGUA_NO_RELEVO - (fundura * FATOR_DO_FUNDO_NO_DESENHO + Math.max(0, fundura - FUNDURA_DA_RASA) * DESCIDA_EXTRA_DA_FUNDA);
}

// ---------- Mapa da água (distância até a margem e profundidade) ----------
// Devolve { textura, origemX, origemZ, tamanhoX, tamanhoZ }
function criarMapaDaAgua(grade) {
  const largura = Math.ceil((grade.colunas + 2 * MARGEM_DO_MAPA_DA_AGUA) * PONTOS_DO_MAPA_POR_METRO);
  const altura = Math.ceil((grade.linhas + 2 * MARGEM_DO_MAPA_DA_AGUA) * PONTOS_DO_MAPA_POR_METRO);
  const origemX = grade.origemX - MARGEM_DO_MAPA_DA_AGUA;
  const origemZ = grade.origemZ - MARGEM_DO_MAPA_DA_AGUA;
  const quantidade = largura * altura;
  // Altura do chão (a da colisão) no centro de cada ponto; fora da grade, o fundo do mar
  const alturas = new Float32Array(quantidade);
  for (let linha = 0; linha < altura; linha++) {
    for (let coluna = 0; coluna < largura; coluna++) {
      const x = origemX + (coluna + 0.5) / PONTOS_DO_MAPA_POR_METRO;
      const z = origemZ + (linha + 0.5) / PONTOS_DO_MAPA_POR_METRO;
      const indice = acharQuadradinho(grade, x, z);
      alturas[linha * largura + coluna] = indice < 0 ? FUNDO_DA_AGUA_FUNDA_NO_RELEVO : medirAlturaNoQuadradinho(grade, indice, x, z);
    }
  }
  const ehTerra = (indice) => alturas[indice] >= NIVEL_DA_AGUA_NO_RELEVO;

  // Distância (em pontos) até a margem. Na água do lado da terra, a margem fica onde o chão
  // cruza o nível da água (conta de regra de três entre os dois pontos): mais preciso que o
  // centro do ponto. Depois, duas passadas espalham a distância (ida e volta).
  const distancias = new Float32Array(quantidade).fill(Infinity);
  const VIZINHOS_RETOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let linha = 0; linha < altura; linha++) {
    for (let coluna = 0; coluna < largura; coluna++) {
      const indice = linha * largura + coluna;
      if (ehTerra(indice)) { distancias[indice] = 0; continue; }
      for (const [passoColuna, passoLinha] of VIZINHOS_RETOS) {
        const outraColuna = coluna + passoColuna;
        const outraLinha = linha + passoLinha;
        if (outraColuna < 0 || outraColuna >= largura || outraLinha < 0 || outraLinha >= altura) continue;
        const vizinho = outraLinha * largura + outraColuna;
        if (!ehTerra(vizinho)) continue;
        const ateAMargem = (NIVEL_DA_AGUA_NO_RELEVO - alturas[indice]) / (alturas[vizinho] - alturas[indice]);
        distancias[indice] = Math.min(distancias[indice], ateAMargem);
      }
    }
  }
  const DIAGONAL = Math.SQRT2;
  const espalhar = (indice, coluna, linha, passoColuna, passoLinha, custo) => {
    const outraColuna = coluna + passoColuna;
    const outraLinha = linha + passoLinha;
    if (outraColuna < 0 || outraColuna >= largura || outraLinha < 0 || outraLinha >= altura) return;
    const pelaVizinha = distancias[outraLinha * largura + outraColuna] + custo;
    if (pelaVizinha < distancias[indice]) distancias[indice] = pelaVizinha;
  };
  for (let linha = 0; linha < altura; linha++) {
    for (let coluna = 0; coluna < largura; coluna++) {
      const indice = linha * largura + coluna;
      espalhar(indice, coluna, linha, -1, 0, 1);
      espalhar(indice, coluna, linha, 0, -1, 1);
      espalhar(indice, coluna, linha, -1, -1, DIAGONAL);
      espalhar(indice, coluna, linha, 1, -1, DIAGONAL);
    }
  }
  for (let linha = altura - 1; linha >= 0; linha--) {
    for (let coluna = largura - 1; coluna >= 0; coluna--) {
      const indice = linha * largura + coluna;
      espalhar(indice, coluna, linha, 1, 0, 1);
      espalhar(indice, coluna, linha, 0, 1, 1);
      espalhar(indice, coluna, linha, 1, 1, DIAGONAL);
      espalhar(indice, coluna, linha, -1, 1, DIAGONAL);
    }
  }

  // Guarda em 2 canais de 0 a 255: distância e profundidade (do desenho)
  const dados = new Uint8Array(quantidade * 2);
  for (let indice = 0; indice < quantidade; indice++) {
    const distanciaEmMetros = distancias[indice] / PONTOS_DO_MAPA_POR_METRO;
    const profundidade = NIVEL_DA_AGUA_NO_RELEVO - abaixarFundoNoDesenho(alturas[indice]);
    dados[indice * 2] = Math.round(Math.min(1, distanciaEmMetros / DISTANCIA_MAXIMA_GUARDADA) * 255);
    dados[indice * 2 + 1] = Math.round(Math.min(1, Math.max(0, profundidade) / PROFUNDIDADE_MAXIMA_GUARDADA) * 255);
  }
  const textura = new THREE.DataTexture(dados, largura, altura, THREE.RGFormat, THREE.UnsignedByteType);
  textura.magFilter = THREE.LinearFilter; // suave entre os pontos (a borda fica redonda)
  textura.minFilter = THREE.LinearFilter;
  textura.wrapS = THREE.ClampToEdgeWrapping;
  textura.wrapT = THREE.ClampToEdgeWrapping;
  textura.unpackAlignment = 1;
  textura.needsUpdate = true;
  return { textura, origemX, origemZ, tamanhoX: largura / PONTOS_DO_MAPA_POR_METRO, tamanhoZ: altura / PONTOS_DO_MAPA_POR_METRO };
}

// ---------- Malhas ----------
// Lagos: uma grade de 50 cm em cada quadradinho com água (lista [x0, z0] de relevoNatural.js),
// com os pontos compartilhados entre vizinhos (as ondinhas não abrem frestas)
function criarGeometriaDosLagos(quadradinhosDaAgua) {
  const DIVISOES = 2;
  const posicoes = [];
  const indices = [];
  const pontoPorChave = new Map();
  const obterPonto = (x, z) => {
    const chave = Math.round(x * DIVISOES) + '|' + Math.round(z * DIVISOES);
    if (!pontoPorChave.has(chave)) {
      pontoPorChave.set(chave, posicoes.length / 3);
      posicoes.push(x, NIVEL_DA_AGUA_NO_RELEVO, z);
    }
    return pontoPorChave.get(chave);
  };
  for (const [x0, z0] of quadradinhosDaAgua) {
    for (let passoZ = 0; passoZ < DIVISOES; passoZ++) {
      for (let passoX = 0; passoX < DIVISOES; passoX++) {
        const x = x0 + passoX / DIVISOES;
        const z = z0 + passoZ / DIVISOES;
        const lado = 1 / DIVISOES;
        const a = obterPonto(x, z);
        const b = obterPonto(x + lado, z);
        const c = obterPonto(x + lado, z + lado);
        const d = obterPonto(x, z + lado);
        indices.push(a, d, c, a, c, b); // de frente para cima
      }
    }
  }
  if (indices.length === 0) return null;
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  geometria.setIndex(indices);
  return geometria;
}

// Mar: quatro faixas em volta da ilha, numa malha só
function criarGeometriaDoMar(tamanhoDaIlha) {
  const metade = tamanhoDaIlha / 2;
  const faixas = [
    [tamanhoDaIlha + 2 * LARGURA_DO_MAR, LARGURA_DO_MAR, 0, -(metade + LARGURA_DO_MAR / 2)], // norte
    [tamanhoDaIlha + 2 * LARGURA_DO_MAR, LARGURA_DO_MAR, 0, metade + LARGURA_DO_MAR / 2], // sul
    [LARGURA_DO_MAR, tamanhoDaIlha, -(metade + LARGURA_DO_MAR / 2), 0], // oeste
    [LARGURA_DO_MAR, tamanhoDaIlha, metade + LARGURA_DO_MAR / 2, 0], // leste
  ];
  const posicoes = [];
  const indices = [];
  for (const [largura, profundidade, centroX, centroZ] of faixas) {
    const geometria = new THREE.PlaneGeometry(largura, profundidade,
      Math.ceil(largura / LADO_DO_PEDACO_DO_MAR), Math.ceil(profundidade / LADO_DO_PEDACO_DO_MAR));
    geometria.rotateX(-Math.PI / 2);
    geometria.translate(centroX, NIVEL_DA_AGUA_NO_RELEVO, centroZ);
    const primeiro = posicoes.length / 3;
    posicoes.push(...geometria.attributes.position.array);
    for (const indice of geometria.index.array) indices.push(primeiro + indice);
    geometria.dispose();
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  geometria.setIndex(indices);
  return geometria;
}

// ---------- Desenhos em SVG (como texturasDoRelevo.js; nada de arquivo de imagem) ----------
// Brancos sobre preto (ou o contrário): o shader usa só o "quanto de branco" de cada ponto.
const TAMANHO_DO_DESENHO = 100;

// Corta o polígono pelo meio do caminho entre o ponto e um vizinho (fica do lado do ponto)
function cortarPeloMeio(poligono, ponto, vizinho) {
  const meioX = (ponto[0] + vizinho[0]) / 2;
  const meioY = (ponto[1] + vizinho[1]) / 2;
  const direcaoX = vizinho[0] - ponto[0];
  const direcaoY = vizinho[1] - ponto[1];
  const ladoDo = ([x, y]) => (x - meioX) * direcaoX + (y - meioY) * direcaoY; // <= 0: lado do ponto
  const resultado = [];
  for (let i = 0; i < poligono.length; i++) {
    const atual = poligono[i];
    const seguinte = poligono[(i + 1) % poligono.length];
    const ladoAtual = ladoDo(atual);
    const ladoSeguinte = ladoDo(seguinte);
    if (ladoAtual <= 0) resultado.push(atual);
    if ((ladoAtual <= 0) !== (ladoSeguinte <= 0)) {
      const corte = ladoAtual / (ladoAtual - ladoSeguinte);
      resultado.push([atual[0] + (seguinte[0] - atual[0]) * corte, atual[1] + (seguinte[1] - atual[1]) * corte]);
    }
  }
  return resultado;
}

// Cáusticas: células tortas (cada uma é a área mais perto de um ponto sorteado), escuras e com
// cantos redondos; o branco que sobra entre elas é a rede de luz. Repete sem emenda.
function montarSvgDasCausticas() {
  const sortear = criarSorteio(41);
  const CELULAS_POR_LADO = 5;
  const lado = TAMANHO_DO_DESENHO / CELULAS_POR_LADO;
  const pontos = [];
  for (let linha = 0; linha < CELULAS_POR_LADO; linha++) {
    for (let coluna = 0; coluna < CELULAS_POR_LADO; coluna++) {
      pontos.push([(coluna + 0.5 + (sortear() - 0.5) * 0.7) * lado, (linha + 0.5 + (sortear() - 0.5) * 0.7) * lado]);
    }
  }
  // Vizinhos também do outro lado da emenda (o desenho repete)
  const todos = [];
  for (const deslocamentoY of [-100, 0, 100]) for (const deslocamentoX of [-100, 0, 100]) for (const [x, y] of pontos) todos.push([x + deslocamentoX, y + deslocamentoY]);
  const formas = [];
  for (const ponto of pontos) {
    let celula = [[ponto[0] - 50, ponto[1] - 50], [ponto[0] + 50, ponto[1] - 50], [ponto[0] + 50, ponto[1] + 50], [ponto[0] - 50, ponto[1] + 50]];
    for (const vizinho of todos) {
      if (vizinho === ponto || Math.hypot(vizinho[0] - ponto[0], vizinho[1] - ponto[1]) > 60 || (vizinho[0] === ponto[0] && vizinho[1] === ponto[1])) continue;
      celula = cortarPeloMeio(celula, ponto, vizinho);
    }
    // Encolhe um pouco para o centro (abre a linha de luz) e arredonda os cantos com o traço
    const encolhida = celula.map(([x, y]) => (ponto[0] + (x - ponto[0]) * 0.74).toFixed(1) + ',' + (ponto[1] + (y - ponto[1]) * 0.74).toFixed(1)).join(' ');
    formas.push(`<polygon points="${encolhida}" fill="black" stroke="black" stroke-width="5" stroke-linejoin="round"/>`);
  }
  return montarSvgQueRepete('white', formas);
}

// Espuma: bolhas brancas redondas de vários tamanhos sobre preto (a borda da espuma)
function montarSvgDaEspuma() {
  const sortear = criarSorteio(57);
  const formas = [];
  for (let i = 0; i < 16; i++) {
    const raio = 5 + sortear() * 10;
    formas.push(`<circle cx="${(sortear() * 100).toFixed(1)}" cy="${(sortear() * 100).toFixed(1)}" r="${raio.toFixed(1)}" fill="white"/>`);
  }
  return montarSvgQueRepete('black', formas);
}

// Brilhos: estrelinhas de 4 pontas. O vermelho é a forma; o verde guarda a "hora" em que cada uma
// pisca (para não piscarem todas juntas)
function montarSvgDosBrilhos() {
  const sortear = criarSorteio(73);
  const formas = [];
  for (let i = 0; i < 7; i++) {
    const x = 8 + sortear() * 84;
    const y = 8 + sortear() * 84;
    const raio = 3 + sortear() * 2.5;
    const hora = Math.round(sortear() * 255);
    const c = (valor) => valor.toFixed(1);
    formas.push(`<path d="M${c(x)} ${c(y - raio)} Q${c(x)} ${c(y)} ${c(x + raio)} ${c(y)} Q${c(x)} ${c(y)} ${c(x)} ${c(y + raio)} Q${c(x)} ${c(y)} ${c(x - raio)} ${c(y)} Q${c(x)} ${c(y)} ${c(x)} ${c(y - raio)} Z" fill="rgb(255,${hora},0)"/>`);
  }
  return montarSvgQueRepete('black', formas);
}

// Feitos uma vez e reaproveitados por todos os mapas. Enquanto a imagem carrega, ficam pretos
// (sem cáusticas, espuma de bolhas nem brilhos), não brancos.
let desenhosGuardados = null;
function obterDesenhosDaAgua() {
  if (!desenhosGuardados) {
    const criar = (svg) => {
      const textura = criarTexturaDoSvg(svg, true, 256, 256, '#000000');
      textura.colorSpace = THREE.NoColorSpace; // são valores (quanto de branco), não cores
      return textura;
    };
    desenhosGuardados = {
      causticas: criar(montarSvgDasCausticas()),
      espuma: criar(montarSvgDaEspuma()),
      brilhos: criar(montarSvgDosBrilhos()),
    };
  }
  return desenhosGuardados;
}

// ---------- Shader ----------
const CODIGO_COMUM = `
  uniform float tempoDaAgua;
  varying vec3 pontoNaAgua; // posição no mundo, antes da curvatura
  varying float alturaDaOndinha;
`;

const CODIGO_DO_VERTICE = `
  uniform float tempoDaAgua;
  varying vec3 pontoNaAgua;
  varying float alturaDaOndinha;
`;

const CODIGO_DAS_ONDINHAS = `
  #include <begin_vertex>
  {
    vec3 pontoNoMundo = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
    float frequencia = 6.2832 / ${TAMANHO_DAS_ONDINHAS.toFixed(3)};
    float tempo = tempoDaAgua * ${VELOCIDADE_DAS_ONDINHAS.toFixed(3)};
    float onda = sin( dot( pontoNoMundo.xz, vec2( 0.92, 0.38 ) ) * frequencia + tempo )
      + 0.7 * sin( dot( pontoNoMundo.xz, vec2( -0.35, 0.94 ) ) * frequencia * 1.37 + tempo * 1.21 );
    alturaDaOndinha = onda * 0.5 * ${ALTURA_DAS_ONDINHAS.toFixed(4)};
    transformed.y += alturaDaOndinha;
    pontoNaAgua = pontoNoMundo;
  }
`;

const paraOShader = (numero) => numero.toFixed(4); // número escrito do jeito que o shader entende

const CODIGO_DO_PIXEL_ANTES = `
  uniform sampler2D mapaDaAgua;
  uniform vec4 areaDoMapaDaAgua; // origem x, origem z, tamanho x, tamanho z
  uniform vec4 ondasNaAgua[ ${QUANTIDADE_DE_ONDAS} ]; // x, z, idade, força (0 = apagada)
  uniform sampler2D desenhoDasCausticas;
  uniform sampler2D desenhoDaEspuma;
  uniform sampler2D desenhoDosBrilhos;
  uniform vec3 corDaAguaRasa;
  uniform vec3 corDaAguaFunda;
  uniform vec3 corDaEspuma;
  uniform vec3 corDasCausticas;
  uniform vec3 corDosBrilhos;
  uniform vec3 corDosAneis;
  uniform vec3 luzDaAgua; // escurece de noite (cicloDoDia.js)

  // Borda lisa (sem serrilhado nem "escadinha"): passa de 0 para 1 quando o valor cruza o limite,
  // numa faixa do tamanho de um pixel da tela
  float passarDoLimite( float valor, float limite ) {
    float largura = fwidth( valor ) * 0.75 + 0.0001;
    return smoothstep( limite - largura, limite + largura, valor );
  }
`;

const CODIGO_DO_PIXEL = `
  {
    float tempo = tempoDaAgua;
    vec2 ponto = pontoNaAgua.xz;

    // Distância até a margem e profundidade (o mapa da água; fora dele, mar aberto)
    vec2 noMapa = ( ponto - areaDoMapaDaAgua.xy ) / areaDoMapaDaAgua.zw;
    bool estaNoMapa = noMapa.x >= 0.0 && noMapa.x <= 1.0 && noMapa.y >= 0.0 && noMapa.y <= 1.0;
    vec2 dados = estaNoMapa ? texture2D( mapaDaAgua, noMapa ).rg : vec2( 1.0 );
    float distancia = dados.r * ${paraOShader(DISTANCIA_MAXIMA_GUARDADA)};
    float profundidade = dados.g * ${paraOShader(PROFUNDIDADE_MAXIMA_GUARDADA)};

    // Cor: turquesa na margem, azul forte longe dela, em faixas (toon) com a borda lisa
    float longeDaMargem = mix( smoothstep( 0.0, ${paraOShader(DISTANCIA_ATE_A_COR_FUNDA)}, distancia ),
      smoothstep( 0.0, ${paraOShader(PROFUNDIDADE_OPACA)}, profundidade ), ${paraOShader(PESO_DA_PROFUNDIDADE_NA_COR)} );
    float tom = longeDaMargem;
    ${TONS_DA_AGUA > 1 ? `
    float faixa = longeDaMargem * ${paraOShader(TONS_DA_AGUA - 1)};
    float faixaDeBaixo = floor( faixa );
    float larguraDaBorda = fwidth( faixa ) * 0.75 + 0.0001;
    tom = ( faixaDeBaixo + smoothstep( 0.5 - larguraDaBorda, 0.5 + larguraDaBorda, faixa - faixaDeBaixo ) ) / ${paraOShader(TONS_DA_AGUA - 1)};` : ''}
    vec3 cor = mix( corDaAguaRasa, corDaAguaFunda, tom );
    float opacidade = mix( ${paraOShader(OPACIDADE_NA_RASA)}, ${paraOShader(OPACIDADE_NA_FUNDA)}, smoothstep( 0.0, ${paraOShader(PROFUNDIDADE_OPACA)}, profundidade ) );
    if ( !estaNoMapa ) opacidade = 1.0; // mar aberto: não há fundo desenhado embaixo

    // Cristas das ondinhas um pouco mais claras
    cor *= 1.0 + alturaDaOndinha * ${paraOShader(CLARIDADE_DAS_CRISTAS)};

    // Cáusticas no fundo da água rasa (o ponto do fundo que se vê depende do ângulo da câmera):
    // duas redes do desenho, de tamanhos diferentes, andando e ondulando para lados diferentes
    float pesoDasCausticas = 1.0 - smoothstep( 0.0, ${paraOShader(PROFUNDIDADE_SEM_CAUSTICAS)}, profundidade );
    if ( pesoDasCausticas > 0.01 ) {
      vec3 olhar = normalize( pontoNaAgua - cameraPosition );
      vec2 pontoNoFundo = ponto + olhar.xz / max( 0.3, -olhar.y ) * profundidade * ${paraOShader(DESVIO_DAS_CAUSTICAS)};
      vec2 noDesenho = pontoNoFundo / ${paraOShader(METROS_POR_DESENHO_DAS_CAUSTICAS)};
      float andar = tempo * ${paraOShader(VELOCIDADE_DAS_CAUSTICAS)};
      vec2 torcao = vec2( sin( noDesenho.y * 9.0 + andar * 2.0 ), cos( noDesenho.x * 8.0 + andar * 1.7 ) ) * ${paraOShader(TORCAO_DAS_CAUSTICAS)};
      float redeGrande = texture2D( desenhoDasCausticas, noDesenho + torcao + andar * vec2( 0.03, 0.02 ) ).r;
      float redePequena = texture2D( desenhoDasCausticas, noDesenho * 1.6 - torcao + vec2( 0.37, 0.61 ) - andar * vec2( 0.025, 0.04 ) ).r;
      float luz = min( 1.0, passarDoLimite( redeGrande, 0.5 ) + 0.55 * passarDoLimite( redePequena, 0.5 ) );
      cor = mix( cor, corDasCausticas, luz * pesoDasCausticas * ${paraOShader(FORCA_DAS_CAUSTICAS)} );
    }

    // Espuma: faixa que vai e vem na margem, com borda de bolhas e um risco mais escuro por fora,
    // e linhas que andam para a margem (cortadas pelas bolhas)
    float espuma = 0.0;
    if ( estaNoMapa && distancia < ${paraOShader(ALCANCE_DAS_LINHAS_DE_ESPUMA)} ) {
      vec2 deslize = vec2( tempo, -tempo * 0.7 ) * ${paraOShader(VELOCIDADE_DA_ESPUMA)};
      float bolhas = texture2D( desenhoDaEspuma, ( ponto + deslize ) / ${paraOShader(METROS_POR_DESENHO_DA_ESPUMA)} ).r;
      float vaiEVem = 1.0 - ${paraOShader(VAI_E_VEM_DA_ESPUMA)} * ( 0.5 + 0.5 * sin( tempo * ${paraOShader(VELOCIDADE_DO_VAI_E_VEM)} ) );
      float largura = ${paraOShader(LARGURA_DA_ESPUMA)} * vaiEVem + bolhas * ${paraOShader(RECORTE_DA_ESPUMA)};
      espuma = 1.0 - passarDoLimite( distancia, largura );
      float contorno = ( 1.0 - passarDoLimite( distancia, largura + ${paraOShader(LARGURA_DO_CONTORNO_DA_ESPUMA)} ) ) * ( 1.0 - espuma );
      cor *= mix( 1.0, ${paraOShader(ESCURO_DO_CONTORNO)}, contorno );
      float faixaDaLinha = fract( distancia / ${paraOShader(ESPACO_DAS_LINHAS_DE_ESPUMA)} + tempo * ${paraOShader(VELOCIDADE_DAS_LINHAS_DE_ESPUMA)} );
      float bolhasDaLinha = texture2D( desenhoDaEspuma, ponto / ${paraOShader(METROS_POR_DESENHO_DA_ESPUMA * 1.7)} - deslize * 0.5 ).r;
      float linha = ( 1.0 - passarDoLimite( abs( faixaDaLinha - 0.5 ), ${paraOShader(LARGURA_DAS_LINHAS_DE_ESPUMA)} ) )
        * passarDoLimite( bolhasDaLinha, 0.5 ) * ( 1.0 - smoothstep( 0.5, ${paraOShader(ALCANCE_DAS_LINHAS_DE_ESPUMA)}, distancia ) );
      espuma = max( espuma, linha * 0.85 );
    }

    // Brilhos de sol: estrelinhas do desenho que aparecem e somem, cada uma na sua hora
    vec4 desenhoDoBrilho = texture2D( desenhoDosBrilhos, ponto / ${paraOShader(METROS_POR_DESENHO_DOS_BRILHOS)} );
    if ( desenhoDoBrilho.r > 0.01 ) {
      float hora = desenhoDoBrilho.g / desenhoDoBrilho.r;
      float momento = fract( hora + tempo * ${paraOShader(VELOCIDADE_DOS_BRILHOS)} );
      float aceso = max( 0.0, 1.0 - abs( momento - ${paraOShader(DURACAO_DO_BRILHO / 2)} ) / ${paraOShader(DURACAO_DO_BRILHO / 2)} );
      float estrela = passarDoLimite( desenhoDoBrilho.r, 0.5 ) * aceso * ( 0.35 + 0.65 * longeDaMargem );
      cor = mix( cor, corDosBrilhos, estrela );
      opacidade = max( opacidade, estrela );
    }

    // Anéis de quem anda ou cai na água
    float anel = 0.0;
    for ( int i = 0; i < ${QUANTIDADE_DE_ONDAS}; i++ ) {
      vec4 onda = ondasNaAgua[ i ];
      if ( onda.w <= 0.0 ) continue;
      float proporcao = onda.z / ${paraOShader(VIDA_DO_ANEL)};
      float abertura = 1.0 - ( 1.0 - proporcao ) * ( 1.0 - proporcao );
      float raio = ( ${paraOShader(RAIO_INICIAL_DO_ANEL)} + ${paraOShader(RAIO_FINAL_DO_ANEL - RAIO_INICIAL_DO_ANEL)} * abertura ) * onda.w;
      float distanciaDoCentro = length( ponto - onda.xy );
      float espessura = ${paraOShader(ESPESSURA_DO_ANEL)} * ( 0.6 + 0.4 * onda.w );
      float linhas = 1.0 - passarDoLimite( abs( distanciaDoCentro - raio ), espessura );
      linhas += 0.7 * ( 1.0 - passarDoLimite( abs( distanciaDoCentro - raio * 0.55 ), espessura * 0.8 ) );
      anel = max( anel, min( 1.0, linhas ) * ( 1.0 - proporcao ) );
    }
    cor = mix( cor, corDosAneis, anel * 0.85 );
    opacidade = max( opacidade, anel * 0.9 );

    cor = mix( cor, corDaEspuma, espuma );
    opacidade = max( opacidade, espuma * 0.95 );

    outgoingLight = cor * luzDaAgua;
    diffuseColor.a = opacidade;
  }
  #include <opaque_fragment>
`;

// ---------- Água do mapa ----------
// grade: a grade do mapa (com relevo natural); quadradinhosDaAgua: [x0, z0] de cada quadradinho
// com água (relevoNatural.js); paleta: cores do bioma (aguaRasa, aguaFunda); tamanhoDaIlha: lado
// do mapa (para o mar em volta).
// Devolve { malhas, emitirOnda(x, z, forca), atualizar(segundos), reiniciar(), definirLuz(cor) }
export function criarAguaDoMapa(grade, quadradinhosDaAgua, paleta = {}, tamanhoDaIlha) {
  const mapaDaAgua = criarMapaDaAgua(grade);
  const desenhos = obterDesenhosDaAgua();
  const ondas = Array.from({ length: QUANTIDADE_DE_ONDAS }, () => new THREE.Vector4(0, 0, 0, 0));
  let proximaOnda = 0;
  const uniformes = {
    tempoDaAgua: { value: 0 },
    mapaDaAgua: { value: mapaDaAgua.textura },
    areaDoMapaDaAgua: { value: new THREE.Vector4(mapaDaAgua.origemX, mapaDaAgua.origemZ, mapaDaAgua.tamanhoX, mapaDaAgua.tamanhoZ) },
    ondasNaAgua: { value: ondas },
    corDaAguaRasa: { value: new THREE.Color(paleta.aguaRasa ?? COR_DA_AGUA_RASA) },
    corDaAguaFunda: { value: new THREE.Color(paleta.aguaFunda ?? COR_DA_AGUA_FUNDA) },
    corDaEspuma: { value: new THREE.Color(COR_DA_ESPUMA) },
    corDasCausticas: { value: new THREE.Color(COR_DAS_CAUSTICAS) },
    corDosBrilhos: { value: new THREE.Color(COR_DOS_BRILHOS) },
    corDosAneis: { value: new THREE.Color(COR_DOS_ANEIS) },
    luzDaAgua: { value: new THREE.Color(0xffffff) },
    desenhoDasCausticas: { value: desenhos.causticas },
    desenhoDaEspuma: { value: desenhos.espuma },
    desenhoDosBrilhos: { value: desenhos.brilhos },
  };
  // Material básico (sem luz: a água tem cor própria) com neblina, curvatura do mundo e o shader
  const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformes);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + CODIGO_DO_VERTICE)
      .replace('#include <begin_vertex>', CODIGO_DAS_ONDINHAS);
    curvarShader(shader); // depois das ondinhas: a curvatura usa o ponto já mexido
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + CODIGO_COMUM + CODIGO_DO_PIXEL_ANTES)
      .replace('#include <opaque_fragment>', CODIGO_DO_PIXEL);
  };
  material.customProgramCacheKey = () => 'aguaDoMundo';

  const malhas = [];
  const geometriaDosLagos = criarGeometriaDosLagos(quadradinhosDaAgua);
  if (geometriaDosLagos) malhas.push(new THREE.Mesh(geometriaDosLagos, material));
  malhas.push(new THREE.Mesh(criarGeometriaDoMar(tamanhoDaIlha), material));
  for (const malha of malhas) {
    malha.renderOrder = 1; // depois do chão e dos bonecos (ela é transparente)
    malha.frustumCulled = false; // as ondinhas mexem os pontos; a malha cobre o mapa todo
  }

  return {
    malhas,
    // Abre um anel na superfície em (x, z). forca: 1 = pisada; maior = anel maior (queda)
    emitirOnda(x, z, forca = 1) {
      const onda = ondas[proximaOnda];
      proximaOnda = (proximaOnda + 1) % QUANTIDADE_DE_ONDAS;
      onda.set(x, z, 0, forca);
    },
    atualizar(segundos) {
      uniformes.tempoDaAgua.value += segundos;
      for (const onda of ondas) {
        if (onda.w <= 0) continue;
        onda.z += segundos;
        if (onda.z >= VIDA_DO_ANEL) onda.w = 0;
      }
    },
    reiniciar() {
      for (const onda of ondas) onda.w = 0;
    },
    // A água não usa as luzes da cena: o ciclo do dia (cicloDoDia.js) diz quanto ela escurece
    definirLuz(cor) {
      uniformes.luzDaAgua.value.copy(cor);
    },
  };
}
