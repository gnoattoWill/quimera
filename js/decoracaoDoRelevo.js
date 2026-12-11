// Decoração automática do relevo natural (versão 0.19.11, GDD 13.1.3): espalhada por regras a
// partir das listas que relevoNatural.js monta. Nada dela tem colisão e nada fica alto na área
// de jogo (não atrapalha a câmera nem quem anda).
// - Pedras: no pé dos paredões (paredes de 1,5 m ou mais).
// - Capim: tufos no chão plano, em manchas (ruído), menos onde tem um andar logo em cima.
// - Cipós e raízes: pendurados nas paredes altas (2 m ou mais, as que dá para escalar).
// (Árvores: só as de billboard, arvores.js, decisão do dono na versão 0.19.12.)
// Quantidade de capim, pedras e cipós: porcentagens do editor (detalhesDoRelevo.js).
// - Pontes de ferro: vigas embaixo da laje, travessas e um cano de cobre (estilo steampunk).
// Desempenho: cada tipo é UMA InstancedMesh (a mesma peça desenhada várias vezes num pedido só).
// As pedras têm contorno preto (MODELAGEM.md), outra InstancedMesh que divide as posições.
import * as THREE from 'three';
import { obterMaterial, obterMaterialDoContorno, MAPA_DE_SOMBRA_DE_2_TONS } from './personagem.js';
import { criarGeometriaDoContorno } from './geometriaFacetada.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { obterAlturaDoChao } from './terreno.js';
import { acharQuadradinho } from './gradeDoMapa.js';
import { obterTexturasDoRelevo } from './texturasDoRelevo.js';
import { medirRuido, sortearNaPosicao } from './relevoNatural.js';

const ESPESSURA_DO_CONTORNO = 0.03;
const MAXIMO_DE_TUFOS = 600; // com 100% de capim
const CHANCE_DE_PEDRA = 0.6; // por pedaço de pé de paredão
const CHANCE_DE_CIPO = 0.4; // por pedaço de parede alta
const COR_DA_PEDRA = 0x7c6a60;
const COR_DO_CAPIM = 0xc8c870;
const COR_DO_CIPO = 0x6f8a3c;
const COR_DA_VIGA = 0x3a3436;
const COR_DO_CANO = 0xb06a3a; // cobre

// ---------- Peças (criadas uma vez) ----------
let pecasGuardadas = null;
function obterPecas() {
  if (pecasGuardadas) return pecasGuardadas;
  // Pedra: icosaedro achatado (20 faces), com o pé no chão
  const pedra = new THREE.IcosahedronGeometry(1, 0).toNonIndexed();
  pedra.scale(1, 0.62, 0.85);
  // Tufo de capim: dois planos cruzados com o desenho do capim
  const tufo = juntarGeometrias([
    new THREE.PlaneGeometry(0.8, 0.55).translate(0, 0.275, 0),
    new THREE.PlaneGeometry(0.8, 0.55).translate(0, 0.275, 0).rotateY(Math.PI / 2),
  ]);
  // Cipó: plano de 1 m que desce a partir do topo (y de 0 a -1)
  const cipo = new THREE.PlaneGeometry(0.7, 1).translate(0, -0.5, 0).toNonIndexed();
  pecasGuardadas = {
    pedra, contornoDaPedra: criarGeometriaDoContorno(pedra, ESPESSURA_DO_CONTORNO),
    tufo, cipo,
    viga: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
    cano: new THREE.CylinderGeometry(1, 1, 1, 6, 1).rotateZ(Math.PI / 2).toNonIndexed(), // deitado em x
  };
  return pecasGuardadas;
}

// Junta várias geometrias numa só (sem índices), levando a cor de cada vértice se houver
function juntarGeometrias(geometrias, cores = null) {
  const posicoes = [];
  const coordenadas = [];
  const coresDosVertices = [];
  geometrias.forEach((geometria, numero) => {
    const solta = geometria.index ? geometria.toNonIndexed() : geometria;
    posicoes.push(...solta.attributes.position.array);
    if (solta.attributes.uv) coordenadas.push(...solta.attributes.uv.array);
    if (cores) for (let i = 0; i < solta.attributes.position.count; i++) coresDosVertices.push(cores[numero].r, cores[numero].g, cores[numero].b);
  });
  const juntas = new THREE.BufferGeometry();
  juntas.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  if (coordenadas.length) juntas.setAttribute('uv', new THREE.Float32BufferAttribute(coordenadas, 2));
  if (cores) juntas.setAttribute('color', new THREE.Float32BufferAttribute(coresDosVertices, 3));
  juntas.computeVertexNormals();
  return juntas;
}

// Material de um desenho com fundo transparente (capim, cipó), curvado com o mundo
function criarMaterialDeRecorte(textura, cor) {
  const material = new THREE.MeshToonMaterial({
    map: textura, color: cor, alphaTest: 0.5, side: THREE.DoubleSide, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS,
  });
  return aplicarCurvaturaDoMundo(material);
}

// InstancedMesh com as posições já prontas (e o contorno, se pedido, dividindo as posições).
// Versão 0.20.12 (mapas de 192 x 192): uma InstancedMesh por pedaço do mapa, cada uma com a sua
// "bolha" (boundingSphere): o Three.js deixa de desenhar os pedaços fora da vista.
const LADO_DO_PEDACO = 32; // metros (como o chão, mapaDeGrade.js)
const FOLGA_DA_BOLHA = 8; // metros: tamanho das peças + curvatura do mundo (que desce o que está longe)
function criarInstancias(cena, geometria, material, matrizes, cores = null, geometriaDoContorno = null, opcoes = null) {
  if (matrizes.length === 0) return null;
  const grupos = new Map(); // pedaço → índices das peças
  const lugar = new THREE.Vector3();
  matrizes.forEach((matriz, i) => {
    lugar.setFromMatrixPosition(matriz);
    const chave = Math.floor(lugar.x / LADO_DO_PEDACO) + '|' + Math.floor(lugar.z / LADO_DO_PEDACO);
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(i);
  });
  let primeira = null;
  for (const indices of grupos.values()) {
    const malha = new THREE.InstancedMesh(geometria, material, indices.length);
    const centro = new THREE.Vector3();
    indices.forEach((indice, i) => {
      malha.setMatrixAt(i, matrizes[indice]);
      if (cores) malha.setColorAt(i, cores[indice]);
      centro.add(lugar.setFromMatrixPosition(matrizes[indice]));
    });
    centro.divideScalar(indices.length);
    let raio = 0;
    for (const indice of indices) raio = Math.max(raio, centro.distanceTo(lugar.setFromMatrixPosition(matrizes[indice])));
    malha.boundingSphere = new THREE.Sphere(centro, raio + FOLGA_DA_BOLHA);
    cena.add(malha);
    if (geometriaDoContorno) {
      const contorno = new THREE.InstancedMesh(geometriaDoContorno, obterMaterialDoContorno(opcoes), indices.length);
      contorno.instanceMatrix = malha.instanceMatrix;
      contorno.boundingSphere = malha.boundingSphere;
      cena.add(contorno);
    }
    primeira = primeira || malha;
  }
  return primeira;
}

const posicao = new THREE.Vector3();
const giro = new THREE.Quaternion();
const tamanho = new THREE.Vector3();
const EIXO_Y = new THREE.Vector3(0, 1, 0);
function montarMatriz(x, y, z, anguloY, escalaX, escalaY = escalaX, escalaZ = escalaX) {
  posicao.set(x, y, z);
  giro.setFromAxisAngle(EIXO_Y, anguloY);
  tamanho.set(escalaX, escalaY, escalaZ);
  return new THREE.Matrix4().compose(posicao, giro, tamanho);
}

// Tem bloco de um andar de cima logo acima desta altura? (capim não nasce embaixo da laje)
function temAndarLogoAcima(grade, x, z, y) {
  const indice = acharQuadradinho(grade, x, z);
  if (indice < 0) return false;
  return (grade.andaresDeCima || []).some((andar) => andar.existe[indice] && andar.fundo > y - 0.1 && andar.fundo - y < 1.5);
}

// Espalha a decoração. Precisa do terreno já ligado (definirTerreno), para pôr tudo no chão.
export function criarDecoracaoDoRelevo(cena, grade, decoracao, opcoes, detalhes = {}) {
  const { capim = 1, pedras: quantidadeDePedras = 1, cipos: quantidadeDeCipos = 1 } = detalhes;
  const pecas = obterPecas();
  const texturas = obterTexturasDoRelevo();

  // ----- Pedras no pé dos paredões -----
  const pedras = [];
  for (const pe of decoracao.pesDosParedoes) {
    const sorteio = sortearNaPosicao(pe.x, pe.z, 1);
    if (sorteio > CHANCE_DE_PEDRA * quantidadeDePedras) continue;
    const quantidade = sorteio < 0.2 ? 2 : 1;
    for (let i = 0; i < quantidade; i++) {
      const sorteioDaPedra = sortearNaPosicao(pe.x + i, pe.z - i, 2);
      const distancia = 0.22 + sorteioDaPedra * 0.25;
      const deLado = (sortearNaPosicao(pe.x, pe.z + i, 3) - 0.5) * 0.7;
      const x = pe.x + pe.normalX * distancia - pe.normalZ * deLado;
      const z = pe.z + pe.normalZ * distancia + pe.normalX * deLado;
      const escala = 0.16 + sorteioDaPedra * 0.26;
      pedras.push(montarMatriz(x, obterAlturaDoChao(x, z, pe.y) - escala * 0.15, z, sorteioDaPedra * 6.28, escala, escala, escala));
    }
  }
  criarInstancias(cena, pecas.pedra, obterMaterial(COR_DA_PEDRA, opcoes), pedras, null, pecas.contornoDaPedra, opcoes);

  // ----- Capim no chão plano -----
  const tufos = [];
  const coresDosTufos = [];
  for (const [centroX, alturaDoCentro, centroZ] of decoracao.chaoPlano) {
    if (tufos.length >= MAXIMO_DE_TUFOS * capim) break;
    if (capim <= 0 || medirRuido(centroX * 0.35, centroZ * 0.35, 20) < 1 - 0.4 * Math.min(capim, 1.5)) continue; // em manchas
    const quantidade = Math.round((0.5 + sortearNaPosicao(centroX, centroZ, 4) * 1.5) * capim);
    for (let i = 0; i < quantidade; i++) {
      const x = centroX + (sortearNaPosicao(centroX + i, centroZ, 5) - 0.5) * 0.85;
      const z = centroZ + (sortearNaPosicao(centroX, centroZ + i, 6) - 0.5) * 0.85;
      if (temAndarLogoAcima(grade, x, z, alturaDoCentro)) continue;
      const escala = 0.45 + sortearNaPosicao(x, z, 7) * 0.4;
      tufos.push(montarMatriz(x, obterAlturaDoChao(x, z, alturaDoCentro) - 0.03, z, sortearNaPosicao(x, z, 8) * 3.14, escala));
      coresDosTufos.push(new THREE.Color(1, 1, 1).multiplyScalar(0.8 + sortearNaPosicao(x, z, 9) * 0.35));
    }
  }
  criarInstancias(cena, pecas.tufo, criarMaterialDeRecorte(texturas.capim, COR_DO_CAPIM), tufos, coresDosTufos);

  // ----- Cipós e raízes nas paredes altas -----
  const cipos = [];
  for (const parede of decoracao.paredesAltas) {
    const sorteio = sortearNaPosicao(parede.x, parede.z + parede.topo, 10);
    if (sorteio > CHANCE_DE_CIPO * quantidadeDeCipos) continue;
    const comprimento = Math.min(parede.topo - parede.base - 0.2, 0.8 + sorteio * 4);
    const angulo = Math.atan2(parede.normalX, parede.normalZ); // o plano fica de frente para fora
    const afastamento = 0.2; // na frente da rocha torta
    cipos.push(montarMatriz(parede.x + parede.normalX * afastamento, parede.topo + 0.05, parede.z + parede.normalZ * afastamento, angulo, 0.8 + sorteio, comprimento, 1));
  }
  criarInstancias(cena, pecas.cipo, criarMaterialDeRecorte(texturas.cipo, COR_DO_CIPO), cipos);

  // ----- Pontes de ferro: vigas, travessas e cano -----
  const vigas = [];
  const canos = [];
  for (const ponte of decoracao.pontes) {
    const { andar, coluna, linha } = ponte;
    const ehPonteEm = (passoColuna, passoLinha) => {
      const outraColuna = coluna + passoColuna;
      const outraLinha = linha + passoLinha;
      return outraColuna >= 0 && outraColuna < grade.colunas && outraLinha >= 0 && outraLinha < grade.linhas &&
        andar.existe[outraLinha * grade.colunas + outraColuna] === 1 && andar.ehPonte[outraLinha * grade.colunas + outraColuna] === 1;
    };
    // A ponte corre em x se tiver ponte (ou chão) a leste/oeste; senão em z
    const correEmX = ehPonteEm(1, 0) || ehPonteEm(-1, 0) || !(ehPonteEm(0, 1) || ehPonteEm(0, -1));
    const angulo = correEmX ? 0 : Math.PI / 2;
    const ladoA = correEmX ? ehPonteEm(0, -1) : ehPonteEm(-1, 0);
    const ladoB = correEmX ? ehPonteEm(0, 1) : ehPonteEm(1, 0);
    const alturaDaViga = ponte.fundo - 0.13;
    // Vigas compridas nas beiradas abertas da ponte
    for (const [ehBeirada, sinal] of [[!ladoA, -1], [!ladoB, 1]]) {
      if (!ehBeirada) continue;
      const deslocamento = sinal * 0.4;
      vigas.push(montarMatriz(ponte.x + (correEmX ? 0 : deslocamento), alturaDaViga, ponte.z + (correEmX ? deslocamento : 0), angulo, 1.02, 0.26, 0.12));
      // Cano de cobre só de um lado
      if (sinal < 0) canos.push(montarMatriz(ponte.x + (correEmX ? 0 : deslocamento * 1.1), alturaDaViga - 0.2, ponte.z + (correEmX ? deslocamento * 1.1 : 0), angulo, 1.02, 0.07, 0.07));
    }
    // Travessa no meio de cada quadradinho
    vigas.push(montarMatriz(ponte.x, ponte.fundo - 0.07, ponte.z, angulo + Math.PI / 2, 0.92, 0.14, 0.09));
  }
  criarInstancias(cena, pecas.viga, obterMaterial(COR_DA_VIGA, opcoes), vigas);
  criarInstancias(cena, pecas.cano, obterMaterial(COR_DO_CANO, opcoes), canos);
}
