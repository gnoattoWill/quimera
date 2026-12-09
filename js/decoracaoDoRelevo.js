// Decoração automática do relevo natural (versão 0.19.11, GDD 13.1.3): espalhada por regras a
// partir das listas que relevoNatural.js monta. Nada dela tem colisão e nada fica alto na área
// de jogo (não atrapalha a câmera nem quem anda).
// - Pedras: no pé dos paredões (paredes de 1,5 m ou mais).
// - Capim: tufos no chão plano, em manchas (ruído), menos onde tem um andar logo em cima.
// - Cipós e raízes: pendurados nas paredes altas (2 m ou mais, as que dá para escalar).
// - Árvores retorcidas do Cerrado: só na beira da ilha, num lugar onde o jogador não chega.
//   Somem enquanto estiverem entre a câmera e o jogador (não tapam a vista).
// - Pontes de ferro: vigas embaixo da laje, travessas e um cano de cobre (estilo steampunk).
// Desempenho: cada tipo é UMA InstancedMesh (a mesma peça desenhada várias vezes num pedido só).
// Pedras e árvores têm contorno preto (MODELAGEM.md), outra InstancedMesh que divide as posições.
import * as THREE from 'three';
import { obterMaterial, obterMaterialDoContorno, MAPA_DE_SOMBRA_DE_2_TONS } from './personagem.js';
import { criarGeometriaDoContorno } from './geometriaFacetada.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { obterAlturaDoChao } from './terreno.js';
import { acharQuadradinho } from './gradeDoMapa.js';
import { obterTexturasDoRelevo } from './texturasDoRelevo.js';
import { medirRuido, sortearNaPosicao } from './relevoNatural.js';

const ESPESSURA_DO_CONTORNO = 0.03;
const MAXIMO_DE_TUFOS = 700;
const CHANCE_DE_PEDRA = 0.6; // por pedaço de pé de paredão
const CHANCE_DE_CIPO = 0.4; // por pedaço de parede alta
const CHANCE_DE_ARVORE = 0.3; // por quadradinho da beira
const DISTANCIA_PARA_ESCONDER_A_ARVORE = 2.2; // da linha câmera → jogador
const COR_DA_PEDRA = 0x7c6a60;
const COR_DO_CAPIM = 0xb4bc5a;
const COR_DO_CIPO = 0x6f8a3c;
const COR_DO_TRONCO = new THREE.Color(0x5a3a2a);
const COR_DA_COPA = new THREE.Color(0x6e7a32);
const COR_DA_COPA_CLARA = new THREE.Color(0x8e9440);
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
    arvore: criarGeometriaDaArvoreRetorcida(),
    viga: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
    cano: new THREE.CylinderGeometry(1, 1, 1, 6, 1).rotateZ(Math.PI / 2).toNonIndexed(), // deitado em x
  };
  pecasGuardadas.contornoDaArvore = criarGeometriaDoContorno(pecasGuardadas.arvore, ESPESSURA_DO_CONTORNO);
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

// Árvore retorcida do Cerrado (uns 2 m): tronco torto em 3 pedaços, 2 galhos e copa achatada
// em 3 bolas de 20 faces. Cores nos vértices (tronco marrom, copa verde-oliva em 2 tons).
function criarGeometriaDaArvoreRetorcida() {
  const partes = [];
  const cores = [];
  const adicionarGalho = (deX, deY, deZ, ateX, ateY, ateZ, raioDeBaixo, raioDeCima) => {
    const inicio = new THREE.Vector3(deX, deY, deZ);
    const fim = new THREE.Vector3(ateX, ateY, ateZ);
    const comprimento = inicio.distanceTo(fim);
    const galho = new THREE.CylinderGeometry(raioDeCima, raioDeBaixo, comprimento, 5, 1);
    galho.translate(0, comprimento / 2, 0);
    galho.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), fim.clone().sub(inicio).normalize()));
    galho.translate(deX, deY, deZ);
    partes.push(galho);
    cores.push(COR_DO_TRONCO);
  };
  adicionarGalho(0, -0.1, 0, 0.12, 0.6, 0.05, 0.13, 0.1);
  adicionarGalho(0.12, 0.6, 0.05, -0.1, 1.1, 0, 0.1, 0.08);
  adicionarGalho(-0.1, 1.1, 0, 0.05, 1.5, -0.05, 0.08, 0.06);
  adicionarGalho(-0.1, 1.1, 0, -0.55, 1.45, 0.1, 0.06, 0.04);
  adicionarGalho(0.12, 0.6, 0.05, 0.6, 1.25, 0, 0.06, 0.04);
  for (const [x, y, z, raio, clara] of [[0.05, 1.65, 0, 0.62, false], [-0.55, 1.55, 0.1, 0.42, true], [0.6, 1.4, 0, 0.45, true]]) {
    const copa = new THREE.IcosahedronGeometry(raio, 0);
    copa.scale(1.2, 0.55, 1);
    copa.translate(x, y, z);
    partes.push(copa);
    cores.push(clara ? COR_DA_COPA_CLARA : COR_DA_COPA);
  }
  return juntarGeometrias(partes, cores);
}

// Material de um desenho com fundo transparente (capim, cipó), curvado com o mundo
function criarMaterialDeRecorte(textura, cor) {
  const material = new THREE.MeshToonMaterial({
    map: textura, color: cor, alphaTest: 0.5, side: THREE.DoubleSide, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS,
  });
  return aplicarCurvaturaDoMundo(material);
}

// InstancedMesh com as posições já prontas (e o contorno, se pedido, dividindo as posições)
function criarInstancias(cena, geometria, material, matrizes, cores = null, geometriaDoContorno = null, opcoes = null) {
  if (matrizes.length === 0) return null;
  const malha = new THREE.InstancedMesh(geometria, material, matrizes.length);
  matrizes.forEach((matriz, i) => malha.setMatrixAt(i, matriz));
  if (cores) cores.forEach((cor, i) => malha.setColorAt(i, cor));
  malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malha.frustumCulled = false; // o mundo curva no shader: a caixa de corte não vale
  cena.add(malha);
  if (geometriaDoContorno) {
    const contorno = new THREE.InstancedMesh(geometriaDoContorno, obterMaterialDoContorno(opcoes), matrizes.length);
    contorno.instanceMatrix = malha.instanceMatrix;
    contorno.frustumCulled = false;
    cena.add(contorno);
  }
  return malha;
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
export function criarDecoracaoDoRelevo(cena, grade, decoracao, opcoes) {
  const pecas = obterPecas();
  const texturas = obterTexturasDoRelevo();

  // ----- Pedras no pé dos paredões -----
  const pedras = [];
  for (const pe of decoracao.pesDosParedoes) {
    const sorteio = sortearNaPosicao(pe.x, pe.z, 1);
    if (sorteio > CHANCE_DE_PEDRA) continue;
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
    if (tufos.length >= MAXIMO_DE_TUFOS) break;
    if (medirRuido(centroX * 0.35, centroZ * 0.35, 20) < 0.42) continue; // em manchas
    const quantidade = 1 + Math.floor(sortearNaPosicao(centroX, centroZ, 4) * 3);
    for (let i = 0; i < quantidade; i++) {
      const x = centroX + (sortearNaPosicao(centroX + i, centroZ, 5) - 0.5) * 0.85;
      const z = centroZ + (sortearNaPosicao(centroX, centroZ + i, 6) - 0.5) * 0.85;
      if (temAndarLogoAcima(grade, x, z, alturaDoCentro)) continue;
      const escala = 0.6 + sortearNaPosicao(x, z, 7) * 0.55;
      tufos.push(montarMatriz(x, obterAlturaDoChao(x, z, alturaDoCentro) - 0.03, z, sortearNaPosicao(x, z, 8) * 3.14, escala));
      coresDosTufos.push(new THREE.Color(1, 1, 1).multiplyScalar(0.8 + sortearNaPosicao(x, z, 9) * 0.35));
    }
  }
  criarInstancias(cena, pecas.tufo, criarMaterialDeRecorte(texturas.capim, COR_DO_CAPIM), tufos, coresDosTufos);

  // ----- Cipós e raízes nas paredes altas -----
  const cipos = [];
  for (const parede of decoracao.paredesAltas) {
    const sorteio = sortearNaPosicao(parede.x, parede.z + parede.topo, 10);
    if (sorteio > CHANCE_DE_CIPO) continue;
    const comprimento = Math.min(parede.topo - parede.base - 0.2, 0.8 + sorteio * 4);
    const angulo = Math.atan2(parede.normalX, parede.normalZ); // o plano fica de frente para fora
    const afastamento = 0.2; // na frente da rocha torta
    cipos.push(montarMatriz(parede.x + parede.normalX * afastamento, parede.topo + 0.05, parede.z + parede.normalZ * afastamento, angulo, 0.8 + sorteio, comprimento, 1));
  }
  criarInstancias(cena, pecas.cipo, criarMaterialDeRecorte(texturas.cipo, COR_DO_CIPO), cipos);

  // ----- Árvores retorcidas na beira da ilha (onde o jogador não chega) -----
  const arvores = [];
  for (const borda of decoracao.bordas) {
    if (sortearNaPosicao(borda.x, borda.z, 11) > CHANCE_DE_ARVORE) continue;
    if ((borda.coluna + borda.linha) % 2) continue; // espaçadas
    // Empurra para a beirada de fora (a 15 cm da borda; o jogador para a 40 cm)
    let x = borda.x;
    let z = borda.z;
    if (borda.coluna === 0) x -= 0.35;
    else if (borda.coluna === grade.colunas - 1) x += 0.35;
    if (borda.linha === 0) z -= 0.35;
    else if (borda.linha === grade.linhas - 1) z += 0.35;
    const escala = 0.85 + sortearNaPosicao(x, z, 12) * 0.35;
    arvores.push(montarMatriz(x, obterAlturaDoChao(x, z, borda.y), z, sortearNaPosicao(x, z, 13) * 6.28, escala));
  }
  const malhaDasArvores = criarInstancias(cena, pecas.arvore, obterMaterial(0xffffff, opcoes, { degrade: true }), arvores, null, pecas.contornoDaArvore, opcoes);
  const posicoesDasArvores = arvores.map((matriz) => [matriz.elements[12], matriz.elements[14]]);
  const arvoreEstaEscondida = new Uint8Array(arvores.length);
  const MATRIZ_ESCONDIDA = new THREE.Matrix4().makeScale(0, 0, 0);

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

  return {
    // A cada quadro: árvore da beira que fica perto da câmera ou entre ela e o jogador some
    // (a câmera às vezes passa por fora da ilha)
    esconderPertoDaCamera(camera, posicaoDoJogador) {
      if (!malhaDasArvores) return;
      const cameraX = camera.position.x;
      const cameraZ = camera.position.z;
      const linhaX = posicaoDoJogador.x - cameraX;
      const linhaZ = posicaoDoJogador.z - cameraZ;
      const tamanhoDaLinha = linhaX * linhaX + linhaZ * linhaZ || 1;
      let mudou = false;
      for (let i = 0; i < posicoesDasArvores.length; i++) {
        const [x, z] = posicoesDasArvores[i];
        // Ponto da linha câmera → jogador mais perto da árvore
        const fracao = Math.min(1, Math.max(0, ((x - cameraX) * linhaX + (z - cameraZ) * linhaZ) / tamanhoDaLinha));
        const distanciaDaLinha = Math.hypot(cameraX + linhaX * fracao - x, cameraZ + linhaZ * fracao - z);
        const deveEsconder = distanciaDaLinha < DISTANCIA_PARA_ESCONDER_A_ARVORE ? 1 : 0;
        if (deveEsconder === arvoreEstaEscondida[i]) continue;
        arvoreEstaEscondida[i] = deveEsconder;
        malhaDasArvores.setMatrixAt(i, deveEsconder ? MATRIZ_ESCONDIDA : arvores[i]);
        mudou = true;
      }
      if (mudou) malhaDasArvores.instanceMatrix.needsUpdate = true;
    },
  };
}
