// Água dos mapas de grade (versão 0.20.7, GDD 13.1.3): um shader próprio (programa que roda na
// placa de vídeo e decide a cor de cada pixel), no estilo das águas claras e cartunescas de jogos
// de praia, mas com cara de PS1 (padrões em "pixels" grandes e poucas cores). Nada de imagem de
// textura: os padrões saem de contas.
// - Profundidade: turquesa clara perto da margem, azul forte longe dela.
// - Transparência: na rasa dá para ver o fundo; na funda, quase nada.
// - Cáusticas: manchas de luz que se mexem, desenhadas como se estivessem no fundo da água rasa.
// - Espuma: faixa branca recortada que vai e vem na margem (e em volta de pedras e pilares), e
//   linhas finas que andam em direção à margem.
// - Superfície: ondinhas mexendo os pontos da malha e brilhos de sol piscando.
// - Anéis: quem anda na água rasa (ou cai nela) abre anéis na própria superfície (emitirOnda).
// Para saber "perto da margem" e "quão fundo", o jogo monta um mapa da água ao carregar o mapa: uma
// tabela de números (4 por metro) com a distância até a margem e a profundidade. O shader só
// consulta essa tabela.
// O fundo da água é desenhado mais baixo do que a colisão (abaixarFundoNoDesenho, usado por
// relevoNatural.js): dá o que ver através da água, e os pés continuam onde sempre estiveram.
// Desempenho: um material só para toda a água (lagos e mar em volta), 2 malhas.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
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
// Cáusticas
const ESCALA_DAS_CAUSTICAS = 0.9; // manchas por metro (maior = menores)
const VELOCIDADE_DAS_CAUSTICAS = 0.7;
const FORCA_DAS_CAUSTICAS = 0.7;
const PROFUNDIDADE_SEM_CAUSTICAS = 1.3; // metros: mais fundo que isto, sem cáusticas
const DESVIO_DAS_CAUSTICAS = 0.6; // quanto elas "afundam" conforme o ângulo da câmera
// Espuma
const LARGURA_DA_ESPUMA = 0.32; // metros a partir da margem
const VAI_E_VEM_DA_ESPUMA = 0.35; // quanto a faixa encolhe e cresce (0 a 1)
const VELOCIDADE_DO_VAI_E_VEM = 1.6;
const RECORTE_DA_ESPUMA = 0.22; // metros: quanto a borda da espuma fica irregular
const VELOCIDADE_DA_ESPUMA = 0.35; // o recorte desliza
const ESPACO_DAS_LINHAS_DE_ESPUMA = 0.9; // metros entre as linhas que andam para a margem
const VELOCIDADE_DAS_LINHAS_DE_ESPUMA = 0.45;
const ALCANCE_DAS_LINHAS_DE_ESPUMA = 2.0; // metros da margem
// Superfície
const ALTURA_DAS_ONDINHAS = 0.035; // metros (para cima e para baixo)
const TAMANHO_DAS_ONDINHAS = 2.2; // metros de uma crista à outra
const VELOCIDADE_DAS_ONDINHAS = 1.3;
const CLARIDADE_DAS_CRISTAS = 3.0; // as cristas ficam um pouco mais claras
const BRILHOS_POR_METRO = 1.4; // densidade da grade de brilhos
const PROPORCAO_DE_BRILHOS = 0.2; // fração das casas da grade que têm brilho
const VELOCIDADE_DOS_BRILHOS = 0.8; // piscadas por segundo (mais ou menos)
const DURACAO_DO_BRILHO = 0.14; // parte da piscada em que o brilho fica aceso
// Anéis (pisadas e quedas)
const QUANTIDADE_DE_ONDAS = 12; // anéis ao mesmo tempo
const VIDA_DO_ANEL = 0.8; // segundos
const RAIO_INICIAL_DO_ANEL = 0.25; // metros (vezes a força)
const RAIO_FINAL_DO_ANEL = 1.0;
const ESPESSURA_DO_ANEL = 0.09; // mais que meio "pixel" (senão o anel some entre eles)
// Estilo PS1
const PIXELS_POR_METRO = 8; // tamanho dos "pixels" dos padrões
const QUADROS_POR_SEGUNDO_DOS_PADROES = 12; // os padrões andam aos trancos, como animação antiga
const NIVEIS_DE_COR = 18;
const FORCA_DO_PONTILHADO = 0.6; // 0 = sem pontilhado; 1 = forte // tons por canal de cor (menos = mais "8 bits")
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

const CODIGO_DO_PIXEL_ANTES = `
  uniform sampler2D mapaDaAgua;
  uniform vec4 areaDoMapaDaAgua; // origem x, origem z, tamanho x, tamanho z
  uniform vec4 ondasNaAgua[ ${QUANTIDADE_DE_ONDAS} ]; // x, z, idade, força (0 = apagada)
  uniform vec3 corDaAguaRasa;
  uniform vec3 corDaAguaFunda;
  uniform vec3 corDaEspuma;
  uniform vec3 corDasCausticas;
  uniform vec3 corDosBrilhos;
  uniform vec3 corDosAneis;

  float sortearNaAgua( vec2 ponto ) {
    return fract( sin( dot( ponto, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
  }
  // Ruído de valor (manchas suaves de 0 a 1)
  float medirRuidoNaAgua( vec2 ponto ) {
    vec2 inteiro = floor( ponto );
    vec2 resto = fract( ponto );
    resto = resto * resto * ( 3.0 - 2.0 * resto );
    float a = sortearNaAgua( inteiro );
    float b = sortearNaAgua( inteiro + vec2( 1.0, 0.0 ) );
    float c = sortearNaAgua( inteiro + vec2( 0.0, 1.0 ) );
    float d = sortearNaAgua( inteiro + vec2( 1.0, 1.0 ) );
    return mix( mix( a, b, resto.x ), mix( c, d, resto.x ), resto.y );
  }
  // Cáusticas: rede de células (pontos que passeiam); a luz fica nas bordas entre elas
  float medirCausticas( vec2 ponto, float tempo ) {
    vec2 inteiro = floor( ponto );
    vec2 resto = fract( ponto );
    float maisPerto = 8.0;
    float segundoMaisPerto = 8.0;
    for ( int j = -1; j <= 1; j++ ) {
      for ( int i = -1; i <= 1; i++ ) {
        vec2 casa = vec2( float( i ), float( j ) );
        float sorteio = sortearNaAgua( inteiro + casa );
        vec2 centro = casa + 0.5 + 0.4 * sin( tempo + 6.2832 * vec2( sorteio, fract( sorteio * 7.31 ) ) );
        float distancia = length( centro - resto );
        if ( distancia < maisPerto ) { segundoMaisPerto = maisPerto; maisPerto = distancia; }
        else if ( distancia < segundoMaisPerto ) { segundoMaisPerto = distancia; }
      }
    }
    return 1.0 - smoothstep( 0.0, 0.2, segundoMaisPerto - maisPerto );
  }
  // Matriz de pontilhado 4x4 (dither): troca degradê por pontinhos, como no PS1
  float medirPontilhado( vec2 casa ) {
    vec2 posicao = mod( casa, 4.0 );
    int indice = int( posicao.x ) + int( posicao.y ) * 4;
    float valores[ 16 ] = float[ 16 ]( 0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0 );
    return valores[ indice ] / 16.0;
  }
`;

const CODIGO_DO_PIXEL = `
  {
    float tempo = floor( tempoDaAgua * ${QUADROS_POR_SEGUNDO_DOS_PADROES.toFixed(1)} ) / ${QUADROS_POR_SEGUNDO_DOS_PADROES.toFixed(1)};
    // "Pixel" grande do padrão (estilo PS1): tudo é calculado no centro dele
    vec2 casaDoPixel = floor( pontoNaAgua.xz * ${PIXELS_POR_METRO.toFixed(1)} );
    vec2 ponto = ( casaDoPixel + 0.5 ) / ${PIXELS_POR_METRO.toFixed(1)};

    // Distância até a margem e profundidade (o mapa da água; fora dele, mar aberto)
    vec2 noMapa = ( ponto - areaDoMapaDaAgua.xy ) / areaDoMapaDaAgua.zw;
    bool estaNoMapa = noMapa.x >= 0.0 && noMapa.x <= 1.0 && noMapa.y >= 0.0 && noMapa.y <= 1.0;
    vec2 dados = estaNoMapa ? texture2D( mapaDaAgua, noMapa ).rg : vec2( 1.0 );
    float distancia = dados.r * ${DISTANCIA_MAXIMA_GUARDADA.toFixed(2)};
    float profundidade = dados.g * ${PROFUNDIDADE_MAXIMA_GUARDADA.toFixed(2)};

    // Cor: turquesa na margem, azul forte longe dela
    float longeDaMargem = mix( smoothstep( 0.0, ${DISTANCIA_ATE_A_COR_FUNDA.toFixed(2)}, distancia ),
      smoothstep( 0.0, ${PROFUNDIDADE_OPACA.toFixed(2)}, profundidade ), ${PESO_DA_PROFUNDIDADE_NA_COR.toFixed(2)} );
    vec3 cor = mix( corDaAguaRasa, corDaAguaFunda, longeDaMargem );
    float opacidade = mix( ${OPACIDADE_NA_RASA.toFixed(3)}, ${OPACIDADE_NA_FUNDA.toFixed(3)}, smoothstep( 0.0, ${PROFUNDIDADE_OPACA.toFixed(2)}, profundidade ) );
    if ( !estaNoMapa ) opacidade = 1.0; // mar aberto: não há fundo desenhado embaixo

    // Cristas das ondinhas um pouco mais claras
    cor *= 1.0 + alturaDaOndinha * ${CLARIDADE_DAS_CRISTAS.toFixed(2)};

    // Cáusticas no fundo da água rasa (o ponto do fundo que se vê depende do ângulo da câmera)
    float pesoDasCausticas = 1.0 - smoothstep( 0.0, ${PROFUNDIDADE_SEM_CAUSTICAS.toFixed(2)}, profundidade );
    if ( pesoDasCausticas > 0.01 ) {
      vec3 olhar = normalize( pontoNaAgua - cameraPosition );
      vec2 pontoNoFundo = ponto + olhar.xz / max( 0.3, -olhar.y ) * profundidade * ${DESVIO_DAS_CAUSTICAS.toFixed(2)};
      pontoNoFundo = ( floor( pontoNoFundo * ${PIXELS_POR_METRO.toFixed(1)} ) + 0.5 ) / ${PIXELS_POR_METRO.toFixed(1)};
      float luz = medirCausticas( pontoNoFundo * ${ESCALA_DAS_CAUSTICAS.toFixed(2)}, tempo * ${VELOCIDADE_DAS_CAUSTICAS.toFixed(2)} );
      cor = mix( cor, corDasCausticas, luz * pesoDasCausticas * ${FORCA_DAS_CAUSTICAS.toFixed(2)} );
    }

    // Espuma: faixa que vai e vem na margem, com a borda recortada, e linhas que andam para ela
    float espuma = 0.0;
    if ( estaNoMapa && distancia < ${ALCANCE_DAS_LINHAS_DE_ESPUMA.toFixed(2)} ) {
      float recorte = medirRuidoNaAgua( ponto * 2.6 + vec2( tempo, -tempo * 0.7 ) * ${VELOCIDADE_DA_ESPUMA.toFixed(2)} * 2.6 );
      float vaiEVem = 1.0 - ${VAI_E_VEM_DA_ESPUMA.toFixed(2)} * ( 0.5 + 0.5 * sin( tempo * ${VELOCIDADE_DO_VAI_E_VEM.toFixed(2)} ) );
      float largura = ${LARGURA_DA_ESPUMA.toFixed(3)} * vaiEVem + ( recorte - 0.5 ) * ${RECORTE_DA_ESPUMA.toFixed(3)};
      espuma = step( distancia, largura );
      float faixa = fract( distancia / ${ESPACO_DAS_LINHAS_DE_ESPUMA.toFixed(2)} + tempo * ${VELOCIDADE_DAS_LINHAS_DE_ESPUMA.toFixed(2)} );
      float linha = step( faixa, 0.1 ) * step( 0.42, medirRuidoNaAgua( ponto * 1.8 - tempo * 0.2 ) )
        * step( distancia / ${ALCANCE_DAS_LINHAS_DE_ESPUMA.toFixed(2)}, recorte + 0.25 );
      espuma = max( espuma, linha * 0.8 );
    }

    // Brilhos de sol: algumas casas de uma grade piscam uma cruzinha de pixels
    vec2 casaDoBrilho = floor( ponto * ${BRILHOS_POR_METRO.toFixed(2)} );
    float sorteioDoBrilho = sortearNaAgua( casaDoBrilho + 31.0 );
    if ( sorteioDoBrilho < ${PROPORCAO_DE_BRILHOS.toFixed(2)} ) {
      float piscada = fract( sorteioDoBrilho * 17.3 + tempo * ${VELOCIDADE_DOS_BRILHOS.toFixed(2)} * ( 0.6 + sorteioDoBrilho ) );
      vec2 centroDoBrilho = ( casaDoBrilho + 0.25 + 0.5 * vec2( fract( sorteioDoBrilho * 13.1 ), fract( sorteioDoBrilho * 29.7 ) ) ) / ${BRILHOS_POR_METRO.toFixed(2)};
      vec2 longeDoCentro = abs( floor( ponto * ${PIXELS_POR_METRO.toFixed(1)} ) - floor( centroDoBrilho * ${PIXELS_POR_METRO.toFixed(1)} ) );
      float cruz = ( longeDoCentro.x + longeDoCentro.y <= 1.0 ) ? 1.0 : 0.0;
      float aceso = step( piscada, ${DURACAO_DO_BRILHO.toFixed(3)} ) * cruz * ( 0.4 + 0.6 * longeDaMargem );
      cor = mix( cor, corDosBrilhos, aceso );
      opacidade = max( opacidade, aceso );
    }

    // Anéis de quem anda ou cai na água
    float anel = 0.0;
    for ( int i = 0; i < ${QUANTIDADE_DE_ONDAS}; i++ ) {
      vec4 onda = ondasNaAgua[ i ];
      if ( onda.w <= 0.0 ) continue;
      float proporcao = onda.z / ${VIDA_DO_ANEL.toFixed(3)};
      float abertura = 1.0 - ( 1.0 - proporcao ) * ( 1.0 - proporcao );
      float raio = ( ${RAIO_INICIAL_DO_ANEL.toFixed(3)} + ( ${RAIO_FINAL_DO_ANEL.toFixed(3)} - ${RAIO_INICIAL_DO_ANEL.toFixed(3)} ) * abertura ) * onda.w;
      float distanciaDoCentro = length( ponto - onda.xy );
      float espessura = ${ESPESSURA_DO_ANEL.toFixed(3)} * ( 0.6 + 0.4 * onda.w );
      float linhas = step( abs( distanciaDoCentro - raio ), espessura ) + 0.7 * step( abs( distanciaDoCentro - raio * 0.55 ), espessura * 0.8 );
      anel = max( anel, min( 1.0, linhas ) * ( 1.0 - proporcao ) );
    }
    cor = mix( cor, corDosAneis, anel * 0.85 );
    opacidade = max( opacidade, anel * 0.9 );

    cor = mix( cor, corDaEspuma, espuma );
    opacidade = max( opacidade, espuma * 0.95 );

    // Poucas cores, com pontilhado (estilo PS1): a conta é feita em "tons de tela" (sRGB)
    float pontilhado = medirPontilhado( casaDoPixel ) - 0.5;
    vec3 corNaTela = pow( max( cor, vec3( 0.0 ) ), vec3( 1.0 / 2.2 ) );
    corNaTela = floor( corNaTela * ${NIVEIS_DE_COR.toFixed(1)} + 0.5 + pontilhado * ${FORCA_DO_PONTILHADO.toFixed(2)} ) / ${NIVEIS_DE_COR.toFixed(1)};
    outgoingLight = pow( clamp( corNaTela, 0.0, 1.0 ), vec3( 2.2 ) );
    diffuseColor.a = opacidade;
  }
  #include <opaque_fragment>
`;

// ---------- Água do mapa ----------
// grade: a grade do mapa (com relevo natural); quadradinhosDaAgua: [x0, z0] de cada quadradinho
// com água (relevoNatural.js); paleta: cores do bioma (aguaRasa, aguaFunda); tamanhoDaIlha: lado
// do mapa (para o mar em volta).
// Devolve { malhas, emitirOnda(x, z, forca), atualizar(segundos), reiniciar() }
export function criarAguaDoMapa(grade, quadradinhosDaAgua, paleta = {}, tamanhoDaIlha) {
  const mapaDaAgua = criarMapaDaAgua(grade);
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
  };
}
