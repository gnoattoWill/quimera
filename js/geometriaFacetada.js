// Ferramentas para montar modelos no estilo PS1 com vértices posicionados à mão
// (MODELAGEM.md: nada de BoxGeometry, SphereGeometry, CylinderGeometry ou CapsuleGeometry).
//
// - criarPecaPorAneis: um sólido facetado feito de "anéis" de pontos empilhados
//   (ex.: peito em trapézio, bota com bico, antebraço que alarga no punho).
// - criarFolha: polígono fino sem espessura (orelha, garra, espinho, mecha).
// - criarMecha: mecha de cabelo em forma de folha alongada e curva.
// - juntarGeometrias: junta várias peças numa geometria só (um desenho só para a placa de vídeo).
//
// Todas as geometrias guardam uma "luz" por vértice (cor de vértice em tons de cinza).
// O material multiplica essa luz pela cor da parte: assim uma mesma peça fica mais
// escura embaixo e mais clara em cima, um degradê leve como nos modelos de PS1.
import * as THREE from 'three';

// ---------- Anéis ----------

// Anel de 8 pontos em forma de retângulo com as quinas cortadas (chanfro).
// largura e profundidade são METADES. centroX/centroZ deslocam o anel.
// A ordem dos pontos começa na frente (+z) e gira para +x (necessário para as faces
// ficarem viradas para fora).
export function anelChanfrado(largura, profundidade, chanfro, centroX = 0, centroZ = 0) {
  const quinaX = Math.max(largura - chanfro, 0.001);
  const quinaZ = Math.max(profundidade - chanfro, 0.001);
  return [
    [quinaX, profundidade], [largura, quinaZ], [largura, -quinaZ], [quinaX, -profundidade],
    [-quinaX, -profundidade], [-largura, -quinaZ], [-largura, quinaZ], [-quinaX, profundidade],
  ].map(([x, z]) => [x + centroX, z + centroZ]);
}

// Anel de n pontos em volta (polígono regular esticado em x e z).
// giro: começa meia face girado, para ter uma face reta virada para a frente.
export function anelRedondo(quantidadeDePontos, raioX, raioZ, giro = true) {
  const pontos = [];
  const deslocamento = giro ? Math.PI / quantidadeDePontos : 0;
  for (let i = 0; i < quantidadeDePontos; i++) {
    const angulo = deslocamento + (i / quantidadeDePontos) * Math.PI * 2;
    pontos.push([Math.sin(angulo) * raioX, Math.cos(angulo) * raioZ]);
  }
  return pontos;
}

// ---------- Construtor de geometria ----------

// Junta triângulos soltos (cada face com seus próprios vértices = quinas bem marcadas)
class ConstrutorDeTriangulos {
  constructor() {
    this.posicoes = [];
    this.luzes = [];
    this.coordenadasDeTextura = [];
    this.ehFolha = false; // folhas e mechas: sem volume (o contorno escondido não infla)
  }

  adicionarTriangulo(pontoA, pontoB, pontoC, luzA, luzB, luzC, texturaA = [0, 0], texturaB = [0, 0], texturaC = [0, 0]) {
    this.posicoes.push(...pontoA, ...pontoB, ...pontoC);
    this.luzes.push(luzA, luzA, luzA, luzB, luzB, luzB, luzC, luzC, luzC);
    this.coordenadasDeTextura.push(...texturaA, ...texturaB, ...texturaC);
  }

  criarGeometria() {
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(this.posicoes, 3));
    geometria.setAttribute('color', new THREE.Float32BufferAttribute(this.luzes, 3));
    geometria.setAttribute('uv', new THREE.Float32BufferAttribute(this.coordenadasDeTextura, 2));
    geometria.computeVertexNormals();
    geometria.userData.ehFolha = this.ehFolha;
    return geometria;
  }
}

// Sólido facetado a partir de anéis empilhados (de baixo para cima):
// aneis: [{ y, pontos: [[x, z], ...], luz }]. Todos os anéis têm o mesmo número de pontos,
// ou só 1 ponto (uma ponta, como de pirâmide).
// opcoes.fecharEmbaixo / fecharEmCima: tampa as pontas abertas (padrão: sim).
export function criarPecaPorAneis(aneis, opcoes = {}) {
  return criarPecaPorAneis3D(
    aneis.map((anel) => ({ luz: anel.luz, pontos: anel.pontos.map(([x, z]) => [x, anel.y, z]) })),
    opcoes
  );
}

// Igual ao anterior, mas cada ponto do anel tem sua própria altura: [x, y, z].
// (Ex.: a casca do cabelo, cuja borda é alta na testa e desce até a nuca.)
export function criarPecaPorAneis3D(aneis, opcoes = {}) {
  const fecharEmbaixo = opcoes.fecharEmbaixo !== false;
  const fecharEmCima = opcoes.fecharEmCima !== false;
  const construtor = new ConstrutorDeTriangulos();
  const ultimo = aneis.length - 1;
  const quantidade = Math.max(...aneis.map((anel) => anel.pontos.length));
  const pontoDoAnel = (anel, indice) => (anel.pontos.length === 1 ? anel.pontos[0] : anel.pontos[indice % anel.pontos.length]);

  for (let i = 0; i < ultimo; i++) {
    const deBaixo = aneis[i];
    const deCima = aneis[i + 1];
    const luzDeBaixo = deBaixo.luz ?? 1;
    const luzDeCima = deCima.luz ?? 1;
    const texturaDeBaixo = i / ultimo;
    const texturaDeCima = (i + 1) / ultimo;
    for (let k = 0; k < quantidade; k++) {
      const a0 = pontoDoAnel(deBaixo, k);
      const a1 = pontoDoAnel(deBaixo, k + 1);
      const b0 = pontoDoAnel(deCima, k);
      const b1 = pontoDoAnel(deCima, k + 1);
      const u0 = k / quantidade;
      const u1 = (k + 1) / quantidade;
      if (deBaixo.pontos.length > 1) {
        construtor.adicionarTriangulo(a0, a1, b1, luzDeBaixo, luzDeBaixo, luzDeCima,
          [u0, texturaDeBaixo], [u1, texturaDeBaixo], [u1, texturaDeCima]);
      }
      if (deCima.pontos.length > 1) {
        construtor.adicionarTriangulo(a0, b1, b0, luzDeBaixo, luzDeCima, luzDeCima,
          [u0, texturaDeBaixo], [u1, texturaDeCima], [u0, texturaDeCima]);
      }
    }
  }

  // Tampas: um leque de triângulos a partir do centro do anel
  const tampar = (anel, viradaParaCima) => {
    if (anel.pontos.length < 3) return;
    const centro = [0, 0, 0];
    for (const ponto of anel.pontos) for (let eixo = 0; eixo < 3; eixo++) centro[eixo] += ponto[eixo] / anel.pontos.length;
    const luz = anel.luz ?? 1;
    for (let k = 0; k < anel.pontos.length; k++) {
      const pontoAtual = pontoDoAnel(anel, k);
      const proximo = pontoDoAnel(anel, k + 1);
      if (viradaParaCima) construtor.adicionarTriangulo(centro, pontoAtual, proximo, luz, luz, luz);
      else construtor.adicionarTriangulo(centro, proximo, pontoAtual, luz, luz, luz);
    }
  };
  if (fecharEmbaixo) tampar(aneis[0], false);
  if (fecharEmCima) tampar(aneis[ultimo], true);

  return construtor.criarGeometria();
}

// Folha: polígono plano e fino (sem espessura) a partir de pontos 3D em volta da borda.
// luzDoMeio clareia ou escurece o centro (degradê do meio para a borda).
export function criarFolha(pontos, luzDaBorda = 1, luzDoMeio = 1) {
  const construtor = new ConstrutorDeTriangulos();
  construtor.ehFolha = true;
  const centro = [0, 0, 0];
  for (const ponto of pontos) for (let eixo = 0; eixo < 3; eixo++) centro[eixo] += ponto[eixo] / pontos.length;
  for (let k = 0; k < pontos.length; k++) {
    construtor.adicionarTriangulo(centro, pontos[k], pontos[(k + 1) % pontos.length], luzDoMeio, luzDaBorda, luzDaBorda);
  }
  return construtor.criarGeometria();
}

// Quadrado de 1 x 1 de frente para +z, com coordenadas de textura (para desenhos colados)
export function criarQuadrado() {
  const construtor = new ConstrutorDeTriangulos();
  construtor.adicionarTriangulo([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], 1, 1, 1, [0, 0], [1, 0], [1, 1]);
  construtor.adicionarTriangulo([-0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], 1, 1, 1, [0, 0], [1, 1], [0, 1]);
  return construtor.criarGeometria();
}

// ---------- Mechas de cabelo ----------

const vetorDaLargura = new THREE.Vector3();
const vetorDoMeio = new THREE.Vector3();
const vetorDaPonta = new THREE.Vector3();
const direcaoNormalizada = new THREE.Vector3();

// Mecha: folha alongada que sai do couro cabeludo e afina até a ponta, com uma curva.
// base: onde nasce; direcao: para onde aponta; paraFora: direção que se afasta da cabeça
// (a mecha se curva para esse lado, dando volume); curva: quanto ela se curva.
// Adiciona 3 triângulos ao construtor (lista de mechas que vira uma geometria só).
export function criarMecha(construtor, base, direcao, paraFora, comprimento, largura, curva = 0.2) {
  direcaoNormalizada.copy(direcao).normalize();
  vetorDaLargura.crossVectors(direcaoNormalizada, paraFora).normalize().multiplyScalar(largura / 2);
  // Meio da mecha: um pouco curvado para fora; ponta: mais curvada ainda
  vetorDoMeio.copy(base).addScaledVector(direcaoNormalizada, comprimento * 0.5).addScaledVector(paraFora, comprimento * curva * 0.5);
  vetorDaPonta.copy(base).addScaledVector(direcaoNormalizada, comprimento).addScaledVector(paraFora, comprimento * curva);

  const baseEsquerda = [base.x - vetorDaLargura.x, base.y - vetorDaLargura.y, base.z - vetorDaLargura.z];
  const baseDireita = [base.x + vetorDaLargura.x, base.y + vetorDaLargura.y, base.z + vetorDaLargura.z];
  const meioEsquerda = [vetorDoMeio.x - vetorDaLargura.x * 0.7, vetorDoMeio.y - vetorDaLargura.y * 0.7, vetorDoMeio.z - vetorDaLargura.z * 0.7];
  const meioDireita = [vetorDoMeio.x + vetorDaLargura.x * 0.7, vetorDoMeio.y + vetorDaLargura.y * 0.7, vetorDoMeio.z + vetorDaLargura.z * 0.7];
  const ponta = [vetorDaPonta.x, vetorDaPonta.y, vetorDaPonta.z];

  // Raiz mais escura, ponta mais clara (degradê da mecha)
  construtor.adicionarTriangulo(baseEsquerda, baseDireita, meioDireita, 0.7, 0.7, 0.95);
  construtor.adicionarTriangulo(baseEsquerda, meioDireita, meioEsquerda, 0.7, 0.95, 0.95);
  construtor.adicionarTriangulo(meioEsquerda, meioDireita, ponta, 0.95, 0.95, 1.15);
}

export function criarConstrutorDeMechas() {
  const construtor = new ConstrutorDeTriangulos();
  construtor.ehFolha = true;
  return construtor;
}

// Direção (tamanho 1) em que cada ponto anda para inflar a peça: a média das normais de todas as
// faces que se encontram naquele lugar (sem isso, o casco inflado abriria frestas nas quinas).
// Usada pelo contorno do jogador escondido (contornoEscondido.js).
export function calcularNormaisDoContorno(geometria) {
  if (!geometria.attributes.normal) geometria.computeVertexNormals();
  const posicoes = geometria.attributes.position;
  const normais = geometria.attributes.normal;
  const somaDasNormais = new Map();
  const chaveDoPonto = (indice) =>
    Math.round(posicoes.getX(indice) * 1000) + '|' + Math.round(posicoes.getY(indice) * 1000) + '|' + Math.round(posicoes.getZ(indice) * 1000);

  for (let i = 0; i < posicoes.count; i++) {
    const chave = chaveDoPonto(i);
    const soma = somaDasNormais.get(chave) || [0, 0, 0];
    soma[0] += normais.getX(i);
    soma[1] += normais.getY(i);
    soma[2] += normais.getZ(i);
    somaDasNormais.set(chave, soma);
  }

  const normaisMedias = new Float32Array(posicoes.count * 3);
  for (let i = 0; i < posicoes.count; i++) {
    const [somaX, somaY, somaZ] = somaDasNormais.get(chaveDoPonto(i));
    const tamanho = Math.hypot(somaX, somaY, somaZ) || 1;
    normaisMedias[i * 3] = somaX / tamanho;
    normaisMedias[i * 3 + 1] = somaY / tamanho;
    normaisMedias[i * 3 + 2] = somaZ / tamanho;
  }
  return normaisMedias;
}

// ---------- Utilidades ----------

// Junta geometrias criadas aqui (todas com posição, cor e uv) numa só, aplicando a matriz de cada uma
export function juntarGeometrias(listaDeGeometriasEMatrizes) {
  const posicoes = [];
  const cores = [];
  const coordenadas = [];
  const ponto = new THREE.Vector3();
  for (const { geometria, matriz } of listaDeGeometriasEMatrizes) {
    const atributoDePosicao = geometria.attributes.position;
    for (let i = 0; i < atributoDePosicao.count; i++) {
      ponto.fromBufferAttribute(atributoDePosicao, i);
      if (matriz) ponto.applyMatrix4(matriz);
      posicoes.push(ponto.x, ponto.y, ponto.z);
    }
    cores.push(...geometria.attributes.color.array);
    coordenadas.push(...geometria.attributes.uv.array);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  geometria.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  geometria.setAttribute('uv', new THREE.Float32BufferAttribute(coordenadas, 2));
  geometria.computeVertexNormals();
  return geometria;
}

// Conta os triângulos de um objeto e de tudo dentro dele (para conferir o orçamento).
export function contarTriangulos(objeto) {
  let total = 0;
  objeto.traverse((filho) => {
    if (!filho.isMesh || !filho.visible) return;
    const geometria = filho.geometry;
    total += geometria.index ? geometria.index.count / 3 : geometria.attributes.position.count / 3;
  });
  return Math.round(total);
}
