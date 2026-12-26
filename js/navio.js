// Cemitério de navios (versão 1.0.40, etapa R6; ROGUELITE.md 4.3): onde se luta com o Kraken. É o convés de um galeão
// partido, com mastro quebrado, barris e caixotes, e outros navios afundados em volta.
// Versão 1.1.15 (pedido do dono: "a arena do Kraken usando tileset também"): o convés são blocos de 2 m na mesma grade
// das ilhas (gradeDeBlocos.js), desenhados em mapasDoMundo.js ('navio'; o editor também muda). As peças: o bloco de 3
// tábuas, em dois tons, e a viga da beira, que se abre onde encosta uma ponte.
// O MIOLO é firme. Os 3 PEDAÇOS (esquerda, direita e fundo) quebram durante a luta: piscam em vermelho (avisar) e caem
// no mar bloco por bloco, de fora para dentro (quebrar). Cada bloco que cai sai da grade, e ali não se pisa mais; o
// "corte" que terreno.js lê empurra quem estava em cima, sem pulo.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, anelChanfrado, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { fecharGrade, lerMapa, TAMANHO_DO_BLOCO, VIZINHOS } from './gradeDeBlocos.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { criarSorteio } from './texturasDoRelevo.js';

// ===== Valores para ajustar testando =====
const MIOLO = { colunas: 2, ultimaLinha: 2 }; // blocos: até a coluna 2 de cada lado, e do norte até a linha 2. Não cai
const TABUAS_POR_BLOCO = 3;
const VAO_ENTRE_TABUAS = 0.05;
const GROSSURA_DO_CONVES = 0.62;
const ALTURA_DO_CONVES = 0.03;
const VIGA = { largura: 0.2, altura: 0.15 }; // a da beira
const TOM_DO_XADREZ = 0.76; // um bloco sim e outro não
const TOM_DO_ESCURO = 0.14; // entre as tábuas e nos pregos
const TEMPO_ENCOLHENDO = 0.75; // segundos: do primeiro ao último bloco, quando um pedaço quebra
const TEMPO_CAINDO = 1.1; // segundos: cada bloco, até sumir no mar
const ATRASO_DO_BLOCO = 0.12; // segundos, no máximo: para não caírem em fila certinha
const MAXIMO_DE_AMURADAS = 10;
const CHANCE_DE_AMURADA = 0.55; // em cada lado de bloco que dá para o mar
const LUGAR_DO_TOCO = { x: -2.9, z: -2.2, raio: 0.55 };
const LUGAR_DO_LEME = { coluna: -2, linha: 4 }; // o bloco; some se o mapa não o tiver
const FUNDO = -60; // metros: onde ficam os barris e caixotes que o mapa não pediu
// ========================================

const MEIO_BLOCO = TAMANHO_DO_BLOCO / 2;
const COMECO_DO_CORTE = 5.5 * TAMANHO_DO_BLOCO; // a beira do maior convés
export const ehDoMiolo = (coluna, linha) => Math.abs(coluna) <= MIOLO.colunas && linha <= MIOLO.ultimaLinha;
export const OCUPADOS_NO_NAVIO = [[LUGAR_DO_TOCO.x, LUGAR_DO_TOCO.z, LUGAR_DO_TOCO.raio]]; // para o editor: [x, z, raio]
// Na ordem de kraken.js: 0 e 1 são os lados, 2 é o fundo
const PEDACOS = [
  { direcaoX: -1, direcaoZ: 0, limite: MIOLO.colunas * TAMANHO_DO_BLOCO + MEIO_BLOCO, ehDele: (coluna) => coluna < -MIOLO.colunas },
  { direcaoX: 1, direcaoZ: 0, limite: MIOLO.colunas * TAMANHO_DO_BLOCO + MEIO_BLOCO, ehDele: (coluna) => coluna > MIOLO.colunas },
  { direcaoX: 0, direcaoZ: 1, limite: MIOLO.ultimaLinha * TAMANHO_DO_BLOCO + MEIO_BLOCO, ehDele: (coluna, linha) => Math.abs(coluna) <= MIOLO.colunas && linha > MIOLO.ultimaLinha },
];

// ---------- As peças do convés ----------

// Junta retângulos com cor
class Malha {
  constructor() { this.pontos = []; this.cores = []; }

  quadro(a, b, c, d, cor, luz = 1) {
    this.pontos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) this.cores.push(cor.r * luz, cor.g * luz, cor.b * luz);
  }

  // Deitado, de (x0, z0) a (x1, z1)
  chao(x0, z0, x1, z1, y, cor, luz) {
    this.quadro([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], cor, luz);
  }

  // Em pé, olhando para (paraX, paraZ), no meio de um dos lados: metade é meia largura
  parede(x, z, paraX, paraZ, metade, embaixo, emCima, cor, luz) {
    const [aX, aZ, bX, bZ] = [x - paraZ * metade, z + paraX * metade, x + paraZ * metade, z - paraX * metade];
    this.quadro([aX, emCima, aZ], [aX, embaixo, aZ], [bX, embaixo, bZ], [bX, emCima, bZ], cor, luz);
  }

  escrever(geometria) {
    geometria.dispose(); // solta da placa de vídeo o desenho de antes
    geometria.deleteAttribute('normal');
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(this.pontos, 3));
    geometria.setAttribute('color', new THREE.Float32BufferAttribute(this.cores, 3));
    geometria.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.pontos.length / 3) * 2), 2));
    geometria.computeVertexNormals();
  }
}

function adicionarBloco(malha, coluna, linha, cores, sorteio, temLado, temViga) {
  const [x, z] = [coluna * TAMANHO_DO_BLOCO, linha * TAMANHO_DO_BLOCO];
  const cima = ALTURA_DO_CONVES;
  const xadrez = (coluna + linha) % 2 === 0 ? 1 : TOM_DO_XADREZ;
  const largura = TAMANHO_DO_BLOCO / TABUAS_POR_BLOCO;
  const vao = VAO_ENTRE_TABUAS / 2;
  // O escuro entre as tábuas, e as tábuas por cima. Duas partes por bloco: a curvatura do mundo dobra por elas
  for (const lado of [-1, 0]) malha.chao(x - MEIO_BLOCO, z + lado * MEIO_BLOCO, x + MEIO_BLOCO, z + (lado + 1) * MEIO_BLOCO, cima - 0.06, cores.madeira, TOM_DO_ESCURO);
  for (let i = 0; i < TABUAS_POR_BLOCO; i++) {
    const deX = x - MEIO_BLOCO + i * largura + vao;
    const ateX = deX + largura - vao * 2;
    const cor = sorteio() < 0.07 ? cores.molhada : cores.madeira;
    const tom = xadrez * (0.94 + sorteio() * 0.1);
    malha.chao(deX, z - MEIO_BLOCO + vao, ateX, z, cima, cor, tom);
    malha.chao(deX, z, ateX, z + MEIO_BLOCO - vao, cima, cor, tom);
    for (const ponta of [-1, 1]) { // os pregos
      const [pregoX, pregoZ] = [(deX + ateX) / 2, z + ponta * (MEIO_BLOCO - 0.16)];
      malha.chao(pregoX - 0.035, pregoZ - 0.035, pregoX + 0.035, pregoZ + 0.035, cima + 0.006, cores.madeira, TOM_DO_ESCURO * 2);
    }
  }
  for (const [paraX, paraZ] of VIZINHOS) {
    const [beiraX, beiraZ] = [x + paraX * MEIO_BLOCO, z + paraZ * MEIO_BLOCO];
    if (temLado(coluna + paraX, linha + paraZ)) malha.parede(beiraX, beiraZ, paraX, paraZ, MEIO_BLOCO, cima - GROSSURA_DO_CONVES, cima, cores.escura, 0.8);
    if (!temViga(coluna + paraX, linha + paraZ)) continue;
    // A viga da beira: em cima, para dentro e para fora
    const alto = cima + VIGA.altura;
    const [dentroX, dentroZ] = [beiraX - paraX * VIGA.largura, beiraZ - paraZ * VIGA.largura];
    const [ladoX, ladoZ] = [Math.abs(paraZ) * MEIO_BLOCO, Math.abs(paraX) * MEIO_BLOCO];
    malha.chao(Math.min(beiraX, dentroX) - ladoX, Math.min(beiraZ, dentroZ) - ladoZ, Math.max(beiraX, dentroX) + ladoX, Math.max(beiraZ, dentroZ) + ladoZ, alto, cores.escura, 1.15);
    malha.parede(dentroX, dentroZ, -paraX, -paraZ, MEIO_BLOCO, cima, alto, cores.escura, 0.7);
    malha.parede(beiraX, beiraZ, paraX, paraZ, MEIO_BLOCO, cima, alto, cores.escura, 0.85);
  }
}

// ---------- Enfeites ----------

const criarToco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.52, 0.52), luz: 0.8 }, { y: 0.35, pontos: anelRedondo(8, 0.42, 0.42), luz: 0.9 },
  { y: 2.1, pontos: anelRedondo(8, 0.36, 0.36), luz: 1.05 }, { y: 2.5, pontos: anelRedondo(8, 0.34, 0.3).map(([x, z], i) => [x * (i % 2 ? 0.7 : 1), z]), luz: 1.2 },
]);
const criarCintaDoToco = () => criarPecaPorAneis([
  { y: 1.15, pontos: anelRedondo(8, 0.42, 0.42) }, { y: 1.42, pontos: anelRedondo(8, 0.41, 0.41) },
]);
const criarBarril = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.36, 0.36), luz: 0.85 }, { y: 0.5, pontos: anelRedondo(8, 0.47, 0.47) }, { y: 1, pontos: anelRedondo(8, 0.36, 0.36), luz: 1.15 },
]);
const criarArcoDoBarril = (altura) => () => criarPecaPorAneis([
  { y: altura - 0.05, pontos: anelRedondo(8, 0.45, 0.45) }, { y: altura + 0.05, pontos: anelRedondo(8, 0.45, 0.45) },
]);
const criarCaixote = () => criarPecaPorAneis([
  { y: 0, pontos: anelChanfrado(0.98, 0.98, 0.05), luz: 0.85 }, { y: 0.92, pontos: anelChanfrado(1, 1, 0.05), luz: 1.1 },
]);
const criarRipaDoCaixote = () => criarTuboPorCaminho([[-0.42, 0.1, 0.51, 0.06], [0.42, 0.82, 0.51, 0.06]], { lados: 4, lado: [0, 0, 1] });
const criarPoste = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(5, 0.1, 0.1), luz: 0.85 }, { y: 0.8, pontos: anelRedondo(5, 0.08, 0.08) }, { y: 0.92, pontos: anelRedondo(5, 0.13, 0.13), luz: 1.2 },
]);

// Amurada: dois postes e um corrimão, no lado do bloco que dá para o mar (+x, a partir do meio do bloco)
function criarAmurada(madeira, opcoes) {
  const grupo = new THREE.Group();
  const pecas = new THREE.Group();
  for (const z of [-0.8, 0.8]) adicionarPecaComContorno(pecas, 'navio-poste', criarPoste, madeira, opcoes, CONTORNO_DO_CORPO, 0.88, 0.1, z);
  adicionarPecaComContorno(pecas, 'navio-corrimao', () => criarTuboPorCaminho([[0.88, 0.86, -0.95, 0.06], [0.88, 0.82, 0, 0.07], [0.88, 0.86, 0.95, 0.06]], { lados: 4, lado: [0, 1, 0] }), madeira, opcoes, CONTORNO_DO_CORPO);
  grupo.add(juntarPecasParadas(pecas));
  return grupo;
}

// Roda do leme, torta, no fundo do convés
function criarLeme(madeira, opcoes) {
  const leme = new THREE.Group();
  adicionarPecaComContorno(leme, 'navio-peDoLeme', () => criarTuboPorCaminho([[0, 0, 0.25, 0.2], [0, 1.1, 0, 0.13]], { lados: 5 }), madeira, opcoes, CONTORNO_DO_CORPO);
  const roda = new THREE.Group();
  const pontosDaRoda = Array.from({ length: 11 }, (_, i) => [Math.sin((i / 10) * Math.PI * 2) * 0.55, Math.cos((i / 10) * Math.PI * 2) * 0.55, 0, 0.06]);
  adicionarPecaComContorno(roda, 'navio-rodaDoLeme', () => criarTuboPorCaminho(pontosDaRoda, { lados: 4, lado: [0, 0, 1] }), madeira, opcoes, CONTORNO_DO_CORPO);
  for (let i = 0; i < 3; i++) {
    const [x, y] = [Math.sin((i / 3) * Math.PI) * 0.78, Math.cos((i / 3) * Math.PI) * 0.78];
    adicionarPecaComContorno(roda, 'navio-raio-' + i, () => criarTuboPorCaminho([[-x, -y, 0, 0.04], [x, y, 0, 0.04]], { lados: 4, lado: [0, 0, 1] }), madeira, opcoes, CONTORNO_DOS_DETALHES);
  }
  roda.position.set(0, 1.15, -0.16);
  roda.rotation.set(-0.15, 0, 0.3);
  leme.add(roda);
  return leme;
}

// Navio afundado ao longe: a ponta do casco, um mastro torto com a verga e um trapo de vela
function criarNavioAfundado(numero, paleta, opcoes) {
  const navio = new THREE.Group();
  const madeira = obterMaterial(paleta.madeiraEscura, opcoes);
  const criarCasco = () => criarPecaPorAneis([
    { y: -2.4, pontos: [[-0.9, -3], [0.9, -3], [1.2, 0.5], [0, 3.4], [-1.2, 0.5]], luz: 0.7 }, { y: 1.1, pontos: [[-1.5, -3.4], [1.5, -3.4], [1.9, 0.6], [0, 5], [-1.9, 0.6]] },
  ]);
  adicionarPecaComContorno(navio, 'navio-casco', criarCasco, madeira, opcoes, 0.05);
  adicionarPecaComContorno(navio, 'navio-mastro', () => criarTuboPorCaminho([[0, 0.8, -0.6, 0.26], [0, 4, -0.6, 0.2], [0.15, 7, -0.6, 0.12]], { lados: 6 }), madeira, opcoes, 0.05);
  adicionarPecaComContorno(navio, 'navio-verga', () => criarTuboPorCaminho([[-2.1, 5.2, -0.5, 0.08], [0, 5.35, -0.5, 0.13], [2.1, 5.1, -0.5, 0.08]], { lados: 5, lado: [0, 1, 0] }), madeira, opcoes, 0.05);
  adicionarFolhaComContorno(navio, 'navio-vela', [[-1.8, 5.15, -0.4], [1.7, 5.05, -0.4], [1.5, 3.4, -0.2], [0.9, 3.9, -0.25], [0.3, 2.6, -0.1], [-0.5, 3.5, -0.2], [-1.2, 2.9, -0.15], [-1.6, 3.8, -0.25]], obterMaterial(paleta.vela, opcoes), opcoes, 1.05);
  navio.rotation.set([-0.45, 0.3, -0.3, 0.5][numero], [0.9, -1.2, 2.4, -2.2][numero], [0.3, -0.35, 0.25, -0.2][numero], 'YXZ');
  return navio;
}
const LUGARES_DOS_NAVIOS = [[19, 1.15], [21, -1.25], [18, 2.25], [20, -2.1]]; // [metros do meio, ângulo a partir do norte]

// ---------- Modelo ----------

// O mesmo formato de criarModeloDeBlocos (ilhaDeBlocos.js), mais o "conves" (os pedaços que quebram) e os "cortes"
export function criarModeloDoNavio(paleta, opcoes) {
  const grupo = new THREE.Group();
  const madeira = obterMaterial(paleta.madeiraEscura, opcoes);
  const materialDasTabuas = obterMaterial(0xffffff, opcoes, { degrade: true });
  const cores = { madeira: new THREE.Color(paleta.madeira), molhada: new THREE.Color(paleta.madeiraMolhada), escura: new THREE.Color(paleta.madeiraEscura) };
  const criarParte = () => {
    const parte = new THREE.Group();
    const malha = new THREE.Mesh(new THREE.BufferGeometry(), materialDasTabuas);
    malha.frustumCulled = false; // a curvatura mexe nos pontos
    parte.add(malha);
    grupo.add(parte);
    return { parte, geometria: malha.geometry };
  };
  const miolo = criarParte();
  const pedacos = PEDACOS.map((medidas) => {
    const pedaco = { ...medidas, ...criarParte(), blocos: [], enfeites: [], estado: 'inteiro', tempo: 0 }; // 'inteiro' | 'avisando' | 'caindo' | 'quebrado'
    // Aviso: o próprio pedaço, por cima, em vermelho piscando
    pedaco.aviso = new THREE.Mesh(pedaco.geometria, criarMaterialDeMancha(0xff2418, 0));
    pedaco.aviso.position.y = 0.04;
    pedaco.aviso.frustumCulled = false;
    pedaco.parte.add(pedaco.aviso);
    pedaco.corte = { direcaoX: pedaco.direcaoX, direcaoZ: pedaco.direcaoZ, limite: Infinity }; // Infinity: inteiro
    return pedaco;
  });
  // Amuradas e leme: presos num bloco, caem junto com ele
  const amuradas = Array.from({ length: MAXIMO_DE_AMURADAS }, () => criarAmurada(madeira, opcoes));
  const leme = new THREE.Group();
  leme.add(criarLeme(madeira, opcoes));
  leme.children[0].rotation.y = 0.35;

  LUGARES_DOS_NAVIOS.forEach(([longe, angulo], i) => {
    const navio = criarNavioAfundado(i, paleta, opcoes);
    navio.position.set(Math.sin(angulo) * longe, -0.6, -Math.cos(angulo) * longe);
    grupo.add(navio);
  });

  // ---------- Mastro, barris e caixotes (quebram): só no miolo ----------
  const solidosLocais = [];
  const malhasQueEscondem = [];
  const criarSolido = (dados, montar) => {
    const modelo = new THREE.Group();
    montar(modelo);
    grupo.add(modelo);
    const solido = { x: 0, z: 0, ehCoqueiro: false, estaFora: false, modelo, coresDosPedacos: [paleta.madeira], ...dados };
    solidosLocais.push(solido);
    return solido;
  };
  const toco = criarSolido({ ...LUGAR_DO_TOCO, altura: 2.4, raioDoTopo: 0.3 }, (modelo) => {
    adicionarPecaComContorno(modelo, 'navio-toco', criarToco, madeira, opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(modelo, 'navio-cintaDoToco', criarCintaDoToco, obterMaterial(paleta.ferro, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  }).modelo;
  toco.position.set(LUGAR_DO_TOCO.x, 0, LUGAR_DO_TOCO.z);
  toco.rotation.y = 0.4;
  malhasQueEscondem.push(toco.children[0]);
  const criarSolidoDoBarril = () => criarSolido({ raio: 0.5, altura: 1, raioDoTopo: 0.35 }, (modelo) => {
    adicionarPecaComContorno(modelo, 'navio-barril', criarBarril, obterMaterial(paleta.madeira, opcoes), opcoes, CONTORNO_DO_CORPO);
    for (const altura of [0.26, 0.74]) adicionarPecaComContorno(modelo, 'navio-arco-' + altura, criarArcoDoBarril(altura), obterMaterial(paleta.ferro, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  });
  const criarSolidoDoCaixote = () => criarSolido({ raio: 0.68, altura: 0.92, raioDoTopo: 0.5 }, (modelo) => {
    adicionarPecaComContorno(modelo, 'navio-caixote', criarCaixote, obterMaterial(paleta.madeira, opcoes), opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(modelo, 'navio-ripa', criarRipaDoCaixote, madeira, opcoes, CONTORNO_DOS_DETALHES);
  });
  const barris = [];
  const caixotes = [];
  // lugares: [{ x, z, giro }]. Os que faltam são criados; os que sobram vão para o fundo
  function arrumarSolidos(solidos, lugares, criarMais) {
    while (solidos.length < lugares.length) solidos.push(criarMais());
    solidos.forEach((solido, i) => {
      const { x, z, giro } = lugares[i] ?? { x: 0, z: 0, giro: 0 };
      solido.estaFora = !lugares[i];
      solido.modelo.visible = !solido.estaFora;
      Object.assign(solido, { x, z });
      solido.modelo.position.set(x, solido.estaFora ? FUNDO : 0, z);
      solido.modelo.rotation.y = giro;
    });
  }

  // ---------- O convés ----------
  let inteira = null; // a grade do mapa, sem nada quebrado
  const lerPedaco = (coluna, linha) => pedacos.findIndex((pedaco) => pedaco.ehDele(coluna, linha));

  function prenderEnfeite(enfeite, coluna, linha) {
    const pedaco = pedacos[lerPedaco(coluna, linha)];
    enfeite.position.set(coluna * TAMANHO_DO_BLOCO, 0, linha * TAMANHO_DO_BLOCO);
    pedaco.parte.add(enfeite);
    pedaco.enfeites.push({ enfeite, coluna, linha });
  }
  function arrumarEnfeites(sorteio) {
    for (const enfeite of [...amuradas, leme]) enfeite.removeFromParent();
    for (const pedaco of pedacos) pedaco.enfeites = [];
    if (inteira.tem(LUGAR_DO_LEME.coluna, LUGAR_DO_LEME.linha)) prenderEnfeite(leme, LUGAR_DO_LEME.coluna, LUGAR_DO_LEME.linha);
    const lados = inteira.blocos.filter(([coluna, linha]) => !ehDoMiolo(coluna, linha) && !(Math.abs(coluna) <= 1 && linha > MIOLO.ultimaLinha)) // no meio do fundo chega a ponte
      .flatMap(([coluna, linha]) => VIZINHOS.filter(([paraX, paraZ]) => !inteira.tem(coluna + paraX, linha + paraZ)).map(([paraX, paraZ]) => ({ coluna, linha, giro: Math.atan2(-paraZ, paraX) })))
      .filter(() => sorteio() < CHANCE_DE_AMURADA);
    amuradas.slice(0, lados.length).forEach((amurada, i) => {
      // Espalhadas pela lista: ela vai do norte para o sul
      const { coluna, linha, giro } = lados[Math.floor((i * lados.length) / Math.min(amuradas.length, lados.length))];
      amurada.children[0].rotation.y = giro;
      prenderEnfeite(amurada, coluna, linha);
    });
  }

  function restaurarPedacos() {
    for (const pedaco of pedacos) {
      pedaco.estado = 'inteiro';
      pedaco.corte.limite = Infinity;
      pedaco.aviso.visible = false;
      pedaco.parte.visible = true;
      pedaco.parte.position.y = 0;
      for (const { enfeite, coluna, linha } of pedaco.enfeites) {
        enfeite.position.set(coluna * TAMANHO_DO_BLOCO, 0, linha * TAMANHO_DO_BLOCO);
        enfeite.rotation.set(0, 0, 0);
      }
    }
  }

  const giroDoBloco = new THREE.Euler();
  const matriz = new THREE.Matrix4();
  const ponto = new THREE.Vector3();
  // Cada bloco gira em volta do próprio meio e afunda. Mexe direto nos pontos: o pedaço é uma malha só
  function derrubarBlocos(pedaco) {
    const posicoes = pedaco.geometria.getAttribute('position');
    for (const bloco of pedaco.blocos) {
      const queda = Math.min(1, Math.max(0, (pedaco.tempo - bloco.comeca) / TEMPO_CAINDO));
      if (queda === 0) continue;
      const altura = -9 * queda * queda;
      giroDoBloco.set(bloco.giroX * queda, 0, bloco.giroZ * queda);
      matriz.makeRotationFromEuler(giroDoBloco);
      const [meioX, meioZ] = [bloco.coluna * TAMANHO_DO_BLOCO, bloco.linha * TAMANHO_DO_BLOCO];
      for (let i = bloco.de; i < bloco.ate; i++) {
        ponto.set(pedaco.parado[i * 3] - meioX, pedaco.parado[i * 3 + 1], pedaco.parado[i * 3 + 2] - meioZ).applyMatrix4(matriz);
        posicoes.setXYZ(i, ponto.x + meioX, ponto.y + altura, ponto.z + meioZ);
      }
      for (const { enfeite, coluna, linha } of pedaco.enfeites) {
        if (coluna !== bloco.coluna || linha !== bloco.linha) continue;
        enfeite.position.y = altura;
        enfeite.rotation.copy(giroDoBloco);
      }
    }
    posicoes.needsUpdate = true;
  }
  // Do bloco até onde o corte chegou para trás: sai da grade
  function tirarDaGrade(pedaco) {
    const { corte, blocos } = pedaco;
    let mudou = false;
    for (const { coluna, linha } of blocos) {
      const ateODeDentro = (coluna * corte.direcaoX + linha * corte.direcaoZ) * TAMANHO_DO_BLOCO - MEIO_BLOCO;
      if (corte.limite > ateODeDentro + 0.001 || !modelo.grade.tem(coluna, linha)) continue;
      modelo.grade.por(coluna, linha, false);
      mudou = true;
    }
    if (mudou) fecharGrade(modelo.grade);
  }

  const cortes = pedacos.map((pedaco) => pedaco.corte);
  const conves = {
    cortes,
    // (deX, deZ): do meio do navio. Está em cima do pedaço "indice"?
    estaNoPedaco: (indice, deX, deZ) => deX * cortes[indice].direcaoX + deZ * cortes[indice].direcaoZ > pedacos[indice].limite,
    // Ainda tem chão ali?
    temChao: (deX, deZ) => modelo.grade.temEm(deX, deZ),
    estaInteiro: (indice) => pedacos[indice].estado === 'inteiro',
    avisar(indice) {
      Object.assign(pedacos[indice], { estado: 'avisando', tempo: 0 });
    },
    quebrar(indice) {
      Object.assign(pedacos[indice], { estado: 'caindo', tempo: 0 });
      pedacos[indice].aviso.visible = false;
      pedacos[indice].parte.position.y = 0;
    },
    // Parou no meio do aviso (o Kraken caiu): o pedaço fica
    cancelarAvisos() {
      for (const pedaco of pedacos) {
        if (pedaco.estado !== 'avisando') continue;
        pedaco.estado = 'inteiro';
        pedaco.aviso.visible = false;
        pedaco.parte.position.y = 0;
      }
    },
    atualizar(segundos) {
      for (const pedaco of pedacos) {
        if (pedaco.estado === 'inteiro' || pedaco.estado === 'quebrado') continue;
        pedaco.tempo += segundos;
        if (pedaco.estado === 'avisando') {
          pedaco.aviso.visible = true;
          pedaco.aviso.material.opacity = 0.5 + 0.22 * Math.sin(pedaco.tempo * (9 + pedaco.tempo * 4));
          pedaco.parte.position.y = Math.sin(pedaco.tempo * 50) * 0.02; // treme
          continue;
        }
        pedaco.corte.limite = COMECO_DO_CORTE + (pedaco.limite - COMECO_DO_CORTE) * Math.min(1, pedaco.tempo / TEMPO_ENCOLHENDO);
        tirarDaGrade(pedaco);
        derrubarBlocos(pedaco);
        if (pedaco.tempo < TEMPO_ENCOLHENDO + ATRASO_DO_BLOCO + TEMPO_CAINDO) continue;
        pedaco.estado = 'quebrado';
        pedaco.parte.visible = false;
      }
    },
  };

  const modelo = {
    grupo, solidosLocais, malhasQueEscondem, buracosLocais: [], conves, cortes,
    grade: null, // onde há convés agora
    semente: 0,
    // Um navio novo, inteiro. mapa: o de mapasDoMundo.js ou o do dono. O convés só é desenhado por desenharPiso
    sortear(semente, ehDoChefe, mapa) {
      modelo.semente = semente;
      inteira = lerMapa(mapa).grade;
      modelo.grade = lerMapa(mapa).grade;
      arrumarSolidos(barris, (mapa.pedras ?? []).map(([x, z, , , giro]) => ({ x, z, giro })), criarSolidoDoBarril);
      arrumarSolidos(caixotes, (mapa.coqueiros ?? []).map(([x, z, giro]) => ({ x, z, giro })), criarSolidoDoCaixote);
      arrumarEnfeites(criarSorteio(semente));
      restaurarPedacos();
    },
    // x, z: não usa. temVizinho(coluna, linha): há chão ali, dele ou de uma ponte. O que já caiu continua no mar
    desenharPiso(x, z, temVizinho = () => false) {
      const sorteio = criarSorteio(modelo.semente);
      const temViga = (coluna, linha) => !inteira.tem(coluna, linha) && !temVizinho(coluna, linha);
      const malhas = [miolo, ...pedacos].map(() => new Malha());
      for (const pedaco of pedacos) pedaco.blocos = [];
      for (const [coluna, linha] of inteira.blocos) {
        const indice = lerPedaco(coluna, linha);
        const malha = malhas[indice + 1];
        const de = malha.pontos.length / 3;
        // Os blocos que caem têm todos os lados; no miolo, só os de fora
        adicionarBloco(malha, coluna, linha, cores, sorteio, (daColuna, daLinha) => indice >= 0 || !inteira.tem(daColuna, daLinha) || !ehDoMiolo(daColuna, daLinha), temViga);
        const [comAtraso, giroX, giroZ] = [sorteio(), sorteio(), sorteio()]; // sorteados sempre, para o resto não mudar
        if (indice < 0) continue;
        const { direcaoX, direcaoZ, limite, blocos } = pedacos[indice];
        const longe = (coluna * direcaoX + linha * direcaoZ) * TAMANHO_DO_BLOCO;
        blocos.push({
          coluna, linha, de, ate: malha.pontos.length / 3,
          comeca: ((COMECO_DO_CORTE - longe) / (COMECO_DO_CORTE - limite)) * TEMPO_ENCOLHENDO + comAtraso * ATRASO_DO_BLOCO, // quando o corte passa pelo meio dele
          giroX: (giroX - 0.5) * 2.4, giroZ: (giroZ - 0.5) * 2.4,
        });
      }
      malhas[0].escrever(miolo.geometria);
      pedacos.forEach((pedaco, i) => {
        malhas[i + 1].escrever(pedaco.geometria);
        pedaco.parado = malhas[i + 1].pontos;
      });
    },
  };
  return modelo;
}
