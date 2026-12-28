// Cemitério de navios (versão 1.0.40, etapa R6; ROGUELITE.md 4.3): onde se luta com o Kraken. É o convés de um galeão
// partido, com mastro quebrado, barris e caixotes, e outros navios afundados em volta.
// Versão 1.1.15 (pedido do dono: "a arena do Kraken usando tileset também"): o convés são blocos de 2 m na mesma grade
// das ilhas (gradeDeBlocos.js), desenhados em mapasDoMundo.js ('navio'; o editor também muda). As peças: o bloco de 3
// tábuas, em dois tons, e a viga da beira, que se abre onde encosta uma ponte.
// Versão 1.2.8 (pedido do dono: o Kraken abissal): quando ele chega, tudo o que está fora da ARENA (5 colunas por 4 linhas)
// cai no mar bloco por bloco (prepararArena). No golpe "Quebrar o navio" caem blocos da própria arena, que voltam boiando
// (derrubar e consertar). Cada bloco que cai sai da grade, e ali não se pisa mais.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, anelChanfrado, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { fecharGrade, lerMapa, TAMANHO_DO_BLOCO, VIZINHOS } from './gradeDeBlocos.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { Malha } from './malhaDeCores.js';
import { criarSorteio } from './texturasDoRelevo.js';
import { pedirPecas, porPecas } from './cenarioDaIlha.js';

// ===== Valores para ajustar testando =====
const MIOLO = { colunas: 2, ultimaLinha: 2 }; // blocos: até a coluna 2 de cada lado, e do norte até a linha 2. No editor, sempre tem chão
export const ARENA = { colunas: 2, primeiraLinha: -1, ultimaLinha: 2 }; // onde se luta: x de -5 a 5 e z de -3 a 5 metros
const TABUAS_POR_BLOCO = 3;
const VAO_ENTRE_TABUAS = 0.05;
const GROSSURA_DO_CONVES = 0.62;
const ALTURA_DO_CONVES = 0.03;
const VIGA = { largura: 0.2, altura: 0.15 }; // a da beira
const TOM_DO_XADREZ = 0.76; // um bloco sim e outro não
const TOM_DO_ESCURO = 0.14; // entre as tábuas e nos pregos
const TEMPO_CAINDO = 1.1; // segundos: cada bloco, até sumir no mar
const TEMPO_COM_CHAO = 0.3; // segundos caindo em que ainda segura quem está em cima (ele voa com a pancada)
const TEMPO_SUBINDO = 0.8;
const FUNDURA = 9; // metros que o bloco desce
const ATRASO_POR_METRO = 0.09; // segundos: em volta da arena, os de fora caem primeiro
const ATRASO_DO_BLOCO = 0.12; // segundos, no máximo: para não caírem em fila certinha
const MAXIMO_DE_AMURADAS = 10;
const CHANCE_DE_AMURADA = 0.55; // em cada lado de bloco que dá para o mar
const LUGAR_DO_TOCO = { x: -2.9, z: -2.2, raio: 0.55 };
const LUGAR_DO_LEME = { coluna: -2, linha: 4 }; // o bloco; some se o mapa não o tiver
const BLOCOS_DA_ARENA = (ARENA.colunas * 2 + 1) * (ARENA.ultimaLinha - ARENA.primeiraLinha + 1);
// Peças do cenário (versão 1.2.9; cenariosAbissais.js). As fixas saem do mar e furam o convés: ficam quando ele cai
const PECAS_FIXAS = [
  ...[-1, 1].flatMap((lado) => [
    { nome: 'espinha', x: lado * 7.7, z: -4.8, y: -0.6, giro: lado < 0 ? 0 : Math.PI, raio: 0.45, altura: 8 },
    { nome: 'trapo', x: lado * 7.5, z: -4.4, y: 5.2 },
    { nome: 'gaiola', x: lado * 6.1, z: -4.5, y: 1.7, giro: lado * 0.2, tamanho: 0.95 },
    ...[-1.8, 1.2].map((z) => ({ nome: 'costela', x: lado * 7.4, z, y: -0.9, giro: lado < 0 ? 0 : Math.PI, tamanho: 1.25, raio: 0.35, altura: 3 })),
  ]),
];
// As soltas caem com o bloco delas: [peça, coluna, linha, giro, tamanho, raio, altura]
const PECAS_SOLTAS = [
  ['lanterna', -3, -4, 0, 1, 0.3, 2.4], ['lanterna', 3, -4, Math.PI, 1, 0.3, 2.4], ['caixao', -4, 0, 0.5, 1, 0.9, 0.8], ['sino', 4, -1, 0.1, 0.85, 0.65, 1.1],
  ['velas', 4, 2, 1, 1, 0.45, 0.8], ['caveira', -4, 2, 0.8, 0.8, 0.95, 1.3], ['caixao', 3, 3, -0.7, 0.9, 0.85, 0.8],
];
const OLHO = { nome: 'olhoAgua', x: 0.05, y: 0.5, z: -0.35, tamanho: 0.12 }; // dentro do primeiro caixão
const FUNDO = -60; // metros: onde ficam os barris e caixotes que o mapa não pediu
// ========================================

const MEIO_BLOCO = TAMANHO_DO_BLOCO / 2;
export const ehDoMiolo = (coluna, linha) => Math.abs(coluna) <= MIOLO.colunas && linha <= MIOLO.ultimaLinha;
export const ehDaArena = (coluna, linha) => Math.abs(coluna) <= ARENA.colunas && linha >= ARENA.primeiraLinha && linha <= ARENA.ultimaLinha;
export const OCUPADOS_NO_NAVIO = [[LUGAR_DO_TOCO.x, LUGAR_DO_TOCO.z, LUGAR_DO_TOCO.raio]]; // para o editor: [x, z, raio]
// ---------- As peças do convés ----------

function adicionarBloco(malha, coluna, linha, cores, sorteio, temViga) {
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
    malha.parede(beiraX, beiraZ, paraX, paraZ, MEIO_BLOCO, cima - GROSSURA_DO_CONVES, cima, cores.escura, 0.8);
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
export function criarNavioAfundado(numero, paleta, opcoes) {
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

// O mesmo formato de criarModeloDeBlocos (ilhaDeBlocos.js), mais o "conves" (os blocos que caem e voltam)
export function criarModeloDoNavio(paleta, opcoes) {
  const grupo = new THREE.Group();
  const madeira = obterMaterial(paleta.madeiraEscura, opcoes);
  const materialDasTabuas = obterMaterial(0xffffff, opcoes, { degrade: true });
  const cores = { madeira: new THREE.Color(paleta.madeira), molhada: new THREE.Color(paleta.madeiraMolhada), escura: new THREE.Color(paleta.madeiraEscura) };
  const tabuas = new THREE.Mesh(new THREE.BufferGeometry(), materialDasTabuas);
  tabuas.frustumCulled = false; // a curvatura mexe nos pontos
  grupo.add(tabuas);
  // Aviso: os blocos que vão cair piscam em vermelho
  const avisos = new THREE.InstancedMesh(new THREE.PlaneGeometry(TAMANHO_DO_BLOCO, TAMANHO_DO_BLOCO).rotateX(-Math.PI / 2), criarMaterialDeMancha(0xff2418, 0), BLOCOS_DA_ARENA);
  avisos.position.y = 0.06;
  avisos.frustumCulled = false;
  avisos.visible = false;
  grupo.add(avisos);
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

  // As peças do cenário: pintadas na primeira vez que se vem aqui
  const fixas = new THREE.Group();
  grupo.add(fixas);
  const soltas = PECAS_SOLTAS.map(([nome, coluna, linha, giro, tamanho, raio, altura]) => ({ nome, coluna, linha, giro, tamanho, raio, altura, enfeite: new THREE.Group() }));
  let pediuPecas = false;
  function pedirCenario() {
    if (pediuPecas) return;
    pediuPecas = true;
    pedirPecas([...PECAS_FIXAS, ...soltas, OLHO].map(({ nome }) => nome), () => {
      porPecas(fixas, PECAS_FIXAS);
      const doOlho = soltas.find(({ nome }) => nome === 'caixao');
      for (const solta of soltas) {
        const { nome, giro, tamanho, enfeite } = solta, dentro = new THREE.Group();
        dentro.rotation.y = giro;
        dentro.scale.setScalar(tamanho);
        porPecas(dentro, [{ nome, x: 0, z: 0 }, ...(solta === doOlho ? [OLHO] : [])]);
        enfeite.add(dentro);
      }
    });
  }
  const temSolta = ({ coluna, linha }) => inteira.tem(coluna, linha);

  // ---------- Mastro, barris e caixotes (quebram): só no miolo ----------
  const solidosLocais = [];
  const modeloTemChao = (x, z) => modelo.grade.temEm(x, z); // para a cratera de quando um quebra (crateras.js)
  const criarSolido = (dados, montar) => {
    const modelo = new THREE.Group();
    montar(modelo);
    grupo.add(modelo);
    const solido = { x: 0, z: 0, ehCoqueiro: false, estaFora: false, modelo, tema: 'navio', temChaoEm: (x, z) => modeloTemChao(x, z), coresDosPedacos: [paleta.madeira], ...dados };
    solidosLocais.push(solido);
    return solido;
  };
  const toco = criarSolido({ ...LUGAR_DO_TOCO, altura: 2.4, raioDoTopo: 0.3 }, (modelo) => {
    adicionarPecaComContorno(modelo, 'navio-toco', criarToco, madeira, opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(modelo, 'navio-cintaDoToco', criarCintaDoToco, obterMaterial(paleta.ferro, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  }).modelo;
  toco.position.set(LUGAR_DO_TOCO.x, 0, LUGAR_DO_TOCO.z);
  toco.rotation.y = 0.4;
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
  let blocos = []; // { coluna, linha, de, ate (pontos na malha), estado: 'inteiro' | 'caindo' | 'caido' | 'subindo', tempo, giroX, giroZ, sorte }
  let parado = []; // os pontos da malha com tudo no lugar
  let enfeites = []; // { enfeite, coluna, linha }

  function prenderEnfeite(enfeite, coluna, linha) {
    enfeite.position.set(coluna * TAMANHO_DO_BLOCO, 0, linha * TAMANHO_DO_BLOCO);
    enfeite.rotation.set(0, 0, 0);
    enfeite.visible = true;
    grupo.add(enfeite);
    enfeites.push({ enfeite, coluna, linha });
  }
  function arrumarEnfeites(sorteio) {
    for (const enfeite of [...amuradas, leme, ...soltas.map((solta) => solta.enfeite)]) enfeite.removeFromParent();
    enfeites = [];
    if (inteira.tem(LUGAR_DO_LEME.coluna, LUGAR_DO_LEME.linha)) prenderEnfeite(leme, LUGAR_DO_LEME.coluna, LUGAR_DO_LEME.linha);
    for (const { enfeite, coluna, linha } of soltas.filter(temSolta)) prenderEnfeite(enfeite, coluna, linha);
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

  const giroDoBloco = new THREE.Euler();
  const matriz = new THREE.Matrix4();
  const ponto = new THREE.Vector3();
  // queda: 0 no lugar, 1 no fundo do mar. O bloco gira em volta do próprio meio. Mexe direto nos pontos: o convés é uma malha só
  function porBloco(bloco, queda) {
    const posicoes = tabuas.geometry.getAttribute('position');
    const altura = -FUNDURA * queda * queda;
    giroDoBloco.set(bloco.giroX * queda, 0, bloco.giroZ * queda);
    matriz.makeRotationFromEuler(giroDoBloco);
    const [meioX, meioZ] = [bloco.coluna * TAMANHO_DO_BLOCO, bloco.linha * TAMANHO_DO_BLOCO];
    for (let i = bloco.de; i < bloco.ate; i++) {
      ponto.set(parado[i * 3] - meioX, parado[i * 3 + 1], parado[i * 3 + 2] - meioZ).applyMatrix4(matriz);
      posicoes.setXYZ(i, ponto.x + meioX, ponto.y + altura, ponto.z + meioZ);
    }
    posicoes.needsUpdate = true;
    for (const { enfeite, coluna, linha } of enfeites) {
      if (coluna !== bloco.coluna || linha !== bloco.linha) continue;
      enfeite.position.y = altura;
      enfeite.visible = queda < 1;
      enfeite.rotation.copy(giroDoBloco);
    }
  }
  const medirQueda = ({ estado, tempo }) => (estado === 'inteiro' ? 0 : estado === 'caido' ? 1
    : estado === 'caindo' ? Math.min(1, Math.max(0, tempo / TEMPO_CAINDO)) : 1 - Math.min(1, Math.max(0, tempo / TEMPO_SUBINDO)));
  // Tem chão ali agora? Muda a grade; devolve se mudou
  function arrumarGrade({ coluna, linha, estado, tempo }) {
    const temChao = estado === 'inteiro' || (estado === 'caindo' && tempo < TEMPO_COM_CHAO) || (estado === 'subindo' && tempo > TEMPO_SUBINDO * 0.7);
    if (modelo.grade.tem(coluna, linha) === temChao) return false;
    modelo.grade.por(coluna, linha, temChao);
    return true;
  }

  let tempoDoAviso = 0;
  const conves = {
    // (deX, deZ): do meio do navio. Tem chão ali?
    temChao: (deX, deZ) => modelo.grade.temEm(deX, deZ),
    estaInteiro: () => blocos.every(({ coluna, linha, estado }) => !ehDaArena(coluna, linha) || estado === 'inteiro'),
    // O Kraken chegou: só a arena fica
    prepararArena() {
      for (const bloco of blocos) {
        const { coluna, linha } = bloco;
        if (!ehDaArena(coluna, linha)) conves.derrubar(coluna, linha, (12 - Math.min(12, Math.hypot(coluna, linha) * TAMANHO_DO_BLOCO)) * ATRASO_POR_METRO);
      }
    },
    // atraso: segundos até começar a cair
    derrubar(coluna, linha, atraso = 0) {
      const bloco = blocos.find((outro) => outro.coluna === coluna && outro.linha === linha);
      if (bloco?.estado === 'inteiro') Object.assign(bloco, { estado: 'caindo', tempo: -atraso - bloco.sorte * ATRASO_DO_BLOCO });
    },
    // Os que caíram voltam boiando. ehDele(coluna, linha): só estes
    consertar(ehDele = () => true) {
      conves.pararAviso();
      for (const bloco of blocos) if ((bloco.estado === 'caindo' || bloco.estado === 'caido') && ehDele(bloco.coluna, bloco.linha)) Object.assign(bloco, { estado: 'subindo', tempo: -bloco.sorte * ATRASO_DO_BLOCO * 2 });
    },
    // lista: [[coluna, linha], ...] piscando em vermelho
    avisar(lista) {
      tempoDoAviso = 0;
      avisos.count = Math.min(lista.length, BLOCOS_DA_ARENA);
      lista.slice(0, BLOCOS_DA_ARENA).forEach(([coluna, linha], i) => avisos.setMatrixAt(i, matriz.makeTranslation(coluna * TAMANHO_DO_BLOCO, 0, linha * TAMANHO_DO_BLOCO)));
      avisos.instanceMatrix.needsUpdate = true;
      avisos.visible = true;
    },
    pararAviso() {
      avisos.visible = false;
    },
    atualizar(segundos) {
      if (avisos.visible) {
        tempoDoAviso += segundos;
        avisos.material.opacity = 0.42 + 0.2 * Math.sin(tempoDoAviso * (9 + tempoDoAviso * 4));
      }
      let mudouAGrade = false;
      for (const bloco of blocos) {
        if (bloco.estado === 'inteiro' || bloco.estado === 'caido') continue;
        bloco.tempo += segundos;
        const queda = medirQueda(bloco);
        porBloco(bloco, queda);
        if (bloco.estado === 'caindo' && queda >= 1) bloco.estado = 'caido';
        else if (bloco.estado === 'subindo' && queda <= 0) bloco.estado = 'inteiro';
        mudouAGrade = arrumarGrade(bloco) || mudouAGrade;
      }
      if (mudouAGrade) fecharGrade(modelo.grade);
    },
  };

  const modelo = {
    grupo, solidosLocais, buracosLocais: [], conves,
    // O que não quebra: as peças do cenário (as que caíram estão onde não há chão)
    cenario: {
      lerSolidos: () => [...PECAS_FIXAS.filter(({ raio }) => raio), ...soltas.filter(temSolta).map((solta) => ({ ...solta, x: solta.coluna * TAMANHO_DO_BLOCO, z: solta.linha * TAMANHO_DO_BLOCO }))]
        .map(({ x, z, raio, altura }) => ({ x, z, raio, altura, raioDoTopo: 0 })),
      atualizar() {},
      soltar() {},
    },
    grade: null, // onde há convés agora
    semente: 0,
    // Um navio novo, inteiro. mapa: o de mapasDoMundo.js ou o do dono. O convés só é desenhado por desenharPiso
    sortear(semente, ehDoChefe, mapa) {
      modelo.semente = semente;
      inteira = lerMapa(mapa).grade;
      pedirCenario();
      modelo.grade = lerMapa(mapa).grade;
      arrumarSolidos(barris, (mapa.pedras ?? []).map(([x, z, , , giro]) => ({ x, z, giro })), criarSolidoDoBarril);
      arrumarSolidos(caixotes, (mapa.coqueiros ?? []).map(([x, z, giro]) => ({ x, z, giro })), criarSolidoDoCaixote);
      arrumarEnfeites(criarSorteio(semente));
      blocos = []; // tudo inteiro
      avisos.visible = false;
    },
    // x, z: não usa. temVizinho(coluna, linha): há chão ali, dele ou de uma ponte. O que caiu continua no mar
    desenharPiso(x, z, temVizinho = () => false) {
      const sorteio = criarSorteio(modelo.semente);
      const temViga = (coluna, linha) => !inteira.tem(coluna, linha) && !temVizinho(coluna, linha);
      const malha = new Malha();
      const deAntes = blocos;
      blocos = inteira.blocos.map(([coluna, linha], i) => {
        const de = malha.pontos.length / 3;
        adicionarBloco(malha, coluna, linha, cores, sorteio, temViga);
        const { estado = 'inteiro', tempo = 0 } = deAntes[i] ?? {};
        return { coluna, linha, de, ate: malha.pontos.length / 3, estado, tempo, giroX: (sorteio() - 0.5) * 2.4, giroZ: (sorteio() - 0.5) * 2.4, sorte: sorteio() };
      });
      malha.escrever(tabuas.geometry);
      parado = malha.pontos;
      for (const bloco of blocos) if (bloco.estado !== 'inteiro') porBloco(bloco, medirQueda(bloco));
    },
  };
  return modelo;
}
