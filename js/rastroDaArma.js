// Rastro da arma (versão 0.20.30, decisão do dono): durante o golpe, uma fita 3D segue a lâmina,
// do meio até a ponta, e some aos poucos. Uma fita por mão. Os pontos ficam no espaço do mundo
// (a fita fica para trás quando o corpo anda ou gira) e são ligados por uma curva suave
// (Catmull-Rom), para o rastro não ficar quebrado quando o jogo roda a 30 quadros por segundo.
//
// Cada arma diz onde é o meio e a ponta da lâmina em pecas.userData.pontosDoRastro (armas.js).
import * as THREE from 'three';

const DURACAO_DO_RASTRO = 0.16; // segundos que cada pedaço do rastro dura
const MAXIMO_DE_AMOSTRAS = 12; // posições da lâmina guardadas (uma por quadro)
const SUBDIVISOES_DA_CURVA = 4; // pontos da curva entre duas amostras
const MAXIMO_DE_PONTOS = (MAXIMO_DE_AMOSTRAS - 1) * SUBDIVISOES_DA_CURVA + 1;
const OPACIDADE_NA_PONTA = 0.7;
const OPACIDADE_NO_MEIO = 0.08; // perto da mão o rastro quase some
// O rastro começa um pouco antes do instante do golpe e vai um pouco além dele
const COMECO_NO_PREPARO = 0.6; // fração do preparo
const SOBRA_DEPOIS_DO_GOLPE = 0.05; // segundos (tempo do golpe)
const CORES_DO_RASTRO = {
  facao: new THREE.Color(0xe4f4ff),
  espadao: new THREE.Color(0xe4f4ff),
  facaoDoCapelobo: new THREE.Color(0xfff0d4),
  marteloFerradura: new THREE.Color(0xff8a3a), // brasa da ferradura
};
const COR_PADRAO = new THREE.Color(0xffffff);

// Reaproveitados a cada quadro (nada é criado dentro do loop)
const pontoDaCurva = new THREE.Vector3();

// Um rastro para cada mão, dentro de um grupo que vai para a cena da missão (ou do visualizador)
export function criarRastrosDaArma() {
  const grupo = new THREE.Group();
  const rastros = { grupo, direita: criarRastro(grupo), esquerda: criarRastro(grupo) };
  return rastros;
}

function criarRastro(grupo) {
  const amostras = [];
  for (let i = 0; i < MAXIMO_DE_AMOSTRAS; i++) {
    amostras.push({ meio: new THREE.Vector3(), ponta: new THREE.Vector3(), idade: 0 });
  }
  const posicoes = new Float32Array(MAXIMO_DE_PONTOS * 2 * 3);
  const cores = new Float32Array(MAXIMO_DE_PONTOS * 2 * 4); // com transparência (RGBA)
  // Cada trecho da curva vira um retângulo (dois triângulos) entre o meio e a ponta da lâmina
  const indices = [];
  for (let i = 0; i < MAXIMO_DE_PONTOS - 1; i++) {
    const meio = i * 2;
    indices.push(meio, meio + 1, meio + 2, meio + 1, meio + 3, meio + 2);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(posicoes, 3).setUsage(THREE.DynamicDrawUsage));
  geometria.setAttribute('color', new THREE.BufferAttribute(cores, 4).setUsage(THREE.DynamicDrawUsage));
  geometria.setIndex(indices);
  geometria.setDrawRange(0, 0);
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const malha = new THREE.Mesh(geometria, material);
  malha.frustumCulled = false; // os pontos mudam todo quadro; a caixa da malha não acompanharia
  malha.renderOrder = 2;
  grupo.add(malha);
  return { amostras, quantidade: 0, geometria, posicoes, cores, malha, cor: COR_PADRAO };
}

// Todo quadro, depois do combate: envelhece o rastro e, golpeando, põe a posição nova da lâmina
export function atualizarRastrosDaArma(rastros, partes, combate, segundosDesdeUltimoQuadro) {
  if (!partes) return;
  let usaDireita = false;
  let usaEsquerda = false;
  const golpe = combate.golpe;
  if (golpe) {
    const passo = golpe.passo;
    const estaCortando = golpe.tempo >= passo.preparo * COMECO_NO_PREPARO && golpe.tempo <= passo.golpe + SOBRA_DEPOIS_DO_GOLPE;
    if (estaCortando) {
      usaDireita = passo.mao === 'duas' || golpe.lado === 'direita';
      usaEsquerda = passo.mao === 'duas' || golpe.lado === 'esquerda';
    }
  }
  // Mergulho: as duas lâminas deixam rastro enquanto descem
  if (combate.ataqueAereo && combate.ataqueAereo.tempoNoChao < 0) {
    usaDireita = true;
    usaEsquerda = true;
  }
  // Arma de 2 mãos: o modelo fica só na mão direita
  if (partes.armaDeDuasMaos && usaEsquerda) usaDireita = true;
  atualizarRastro(rastros.direita, partes.encaixeDaMaoDireita, usaDireita, segundosDesdeUltimoQuadro);
  atualizarRastro(rastros.esquerda, partes.encaixeDaMaoEsquerda, usaEsquerda, segundosDesdeUltimoQuadro);
}

function atualizarRastro(rastro, encaixe, estaCortando, segundosDesdeUltimoQuadro) {
  const amostras = rastro.amostras;
  // Envelhece e tira as mais velhas (ficam no começo da lista)
  let velhas = 0;
  for (let i = 0; i < rastro.quantidade; i++) {
    amostras[i].idade += segundosDesdeUltimoQuadro;
    if (amostras[i].idade >= DURACAO_DO_RASTRO) velhas = i + 1;
  }
  if (velhas > 0) descartarAmostras(rastro, velhas);

  const pecas = estaCortando ? acharPecasDaArma(encaixe) : null;
  const pontosDoRastro = pecas?.userData.pontosDoRastro;
  if (pontosDoRastro && segundosDesdeUltimoQuadro > 0) {
    if (rastro.quantidade === MAXIMO_DE_AMOSTRAS) descartarAmostras(rastro, 1);
    const nova = amostras[rastro.quantidade];
    pecas.updateWorldMatrix(true, false);
    nova.meio.copy(pontosDoRastro.meio).applyMatrix4(pecas.matrixWorld);
    nova.ponta.copy(pontosDoRastro.ponta).applyMatrix4(pecas.matrixWorld);
    nova.idade = 0;
    rastro.quantidade++;
    rastro.cor = CORES_DO_RASTRO[pontosDoRastro.tipo] ?? COR_PADRAO;
  }
  desenharRastro(rastro);
}

// Tira as primeiras amostras e passa as outras para a frente (os objetos são reaproveitados)
function descartarAmostras(rastro, quantasTirar) {
  const amostras = rastro.amostras;
  for (let i = 0; i < quantasTirar; i++) amostras.push(amostras.shift());
  rastro.quantidade = Math.max(0, rastro.quantidade - quantasTirar);
}

function acharPecasDaArma(encaixe) {
  for (const filho of encaixe.children) {
    if (filho.userData.ehArma) return filho.userData.pecas;
  }
  return null;
}

// Monta a fita: curva suave passando pelas amostras, mais transparente quanto mais velha
function desenharRastro(rastro) {
  const quantidade = rastro.quantidade;
  if (quantidade < 2) {
    rastro.geometria.setDrawRange(0, 0);
    return;
  }
  const amostras = rastro.amostras;
  const cor = rastro.cor;
  let ponto = 0;
  for (let i = 0; i < quantidade - 1; i++) {
    const anterior = amostras[Math.max(0, i - 1)];
    const atual = amostras[i];
    const proxima = amostras[i + 1];
    const depois = amostras[Math.min(quantidade - 1, i + 2)];
    const subdivisoes = i === quantidade - 2 ? SUBDIVISOES_DA_CURVA + 1 : SUBDIVISOES_DA_CURVA; // o último trecho fecha na amostra nova
    for (let passo = 0; passo < subdivisoes; passo++) {
      const fracao = passo / SUBDIVISOES_DA_CURVA;
      const idade = atual.idade + (proxima.idade - atual.idade) * fracao;
      const vida = Math.max(0, 1 - idade / DURACAO_DO_RASTRO);
      calcularCatmullRom(anterior.meio, atual.meio, proxima.meio, depois.meio, fracao, pontoDaCurva);
      escreverPonto(rastro, ponto * 2, pontoDaCurva, cor, OPACIDADE_NO_MEIO * vida);
      calcularCatmullRom(anterior.ponta, atual.ponta, proxima.ponta, depois.ponta, fracao, pontoDaCurva);
      escreverPonto(rastro, ponto * 2 + 1, pontoDaCurva, cor, OPACIDADE_NA_PONTA * vida * vida);
      ponto++;
    }
  }
  rastro.geometria.attributes.position.needsUpdate = true;
  rastro.geometria.attributes.color.needsUpdate = true;
  rastro.geometria.setDrawRange(0, (ponto - 1) * 6);
}

function escreverPonto(rastro, indice, posicao, cor, opacidade) {
  rastro.posicoes[indice * 3] = posicao.x;
  rastro.posicoes[indice * 3 + 1] = posicao.y;
  rastro.posicoes[indice * 3 + 2] = posicao.z;
  rastro.cores[indice * 4] = cor.r;
  rastro.cores[indice * 4 + 1] = cor.g;
  rastro.cores[indice * 4 + 2] = cor.b;
  rastro.cores[indice * 4 + 3] = opacidade;
}

// Curva que passa por b (fração 0) e c (fração 1), usando a e d para a direção
function calcularCatmullRom(a, b, c, d, fracao, saida) {
  saida.set(
    misturarCatmullRom(a.x, b.x, c.x, d.x, fracao),
    misturarCatmullRom(a.y, b.y, c.y, d.y, fracao),
    misturarCatmullRom(a.z, b.z, c.z, d.z, fracao),
  );
}

function misturarCatmullRom(a, b, c, d, fracao) {
  const f2 = fracao * fracao;
  return 0.5 * (2 * b + (c - a) * fracao + (2 * a - 5 * b + 4 * c - d) * f2 + (3 * b - a - 3 * c + d) * f2 * fracao);
}

// Ao sair da missão ou trocar de arma: apaga o rastro
export function limparRastrosDaArma(rastros) {
  for (const rastro of [rastros.direita, rastros.esquerda]) {
    rastro.quantidade = 0;
    rastro.geometria.setDrawRange(0, 0);
  }
}

// Para o sangue (sangue.js): para onde a ponta da lâmina estava indo agora há pouco e onde ela
// está. Devolve false se nenhuma lâmina está deixando rastro (ex.: mergulho já no chão).
export function lerCorteDaArma(rastros, direcao, ponta) {
  for (const rastro of [rastros.direita, rastros.esquerda]) {
    if (rastro.quantidade < 2) continue;
    const ultima = rastro.amostras[rastro.quantidade - 1];
    const penultima = rastro.amostras[rastro.quantidade - 2];
    direcao.subVectors(ultima.ponta, penultima.ponta);
    if (direcao.lengthSq() < 1e-6) continue;
    ponta.copy(ultima.ponta);
    return true;
  }
  return false;
}
