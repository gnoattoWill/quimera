// 3D dos blocos da grade (gradeDoMapa.js): cada quadradinho vira um topo (na altura dele) e
// lados só onde o vizinho é mais baixo. Assim duas plataformas coladas não desenham as faces que
// ficam escondidas entre elas, e o mapa todo vira poucas malhas (uma por cor).
// O chão também sai daqui (quadriculado de 2 cores).
// Tudo em cores lisas (decisão do dono: sem texturas). Os lados (paredes) têm cor própria:
// pedra nas plataformas e terra nas rampas.
// Andares de cima (etapa 19): cada bloco que flutua ganha topo, fundo (virado para baixo) e
// lados onde o vizinho do mesmo andar é mais baixo ou vazio, nas mesmas malhas do andar 0.
import * as THREE from 'three';
import { TIPOS_DE_BLOCO } from './gradeDoMapa.js';


export const ALTURA_DO_TETO_DAS_CAVERNAS = 3.0;
export const ALTURA_DE_BAIXO_DO_TETO = 2.4; // espessura do teto: de 2,4 m até 3 m

// Lados de cada quadradinho: [passo da coluna, passo da linha, normal x, normal z,
// canto A, canto B, cantos do vizinho que encostam em A e B]. Cantos: 0 = noroeste,
// 1 = nordeste, 2 = sudeste, 3 = sudoeste.
const LADOS = [
  { coluna: 0, linha: -1, normalX: 0, normalZ: -1, cantos: [0, 1], cantosDoVizinho: [3, 2] }, // norte
  { coluna: 1, linha: 0, normalX: 1, normalZ: 0, cantos: [1, 2], cantosDoVizinho: [0, 3] }, // leste
  { coluna: 0, linha: 1, normalX: 0, normalZ: 1, cantos: [2, 3], cantosDoVizinho: [1, 0] }, // sul
  { coluna: -1, linha: 0, normalX: -1, normalZ: 0, cantos: [3, 0], cantosDoVizinho: [2, 1] }, // oeste
];

// Alturas dos 4 cantos do topo de um quadradinho (na rampa, o lado de cima é mais alto)
function medirCantos(grade, indice, cantos) {
  if (grade.tipos[indice] === TIPOS_DE_BLOCO.caverna) {
    cantos.fill(0);
    return cantos;
  }
  const baixa = grade.alturaBaixa[indice];
  const alta = grade.alturaAlta[indice];
  cantos.fill(baixa);
  if (grade.tipos[indice] === TIPOS_DE_BLOCO.rampa) {
    const cantosDoAlto = [[0, 1], [1, 2], [2, 3], [3, 0]][grade.direcoes[indice]]; // lado para onde sobe
    cantos[cantosDoAlto[0]] = alta;
    cantos[cantosDoAlto[1]] = alta;
  }
  return cantos;
}

// Lista de triângulos de uma cor (posições soltas; vira BufferGeometry no fim)
function criarListaDeTriangulos() {
  const posicoes = [];
  const vetorA = new THREE.Vector3();
  const vetorB = new THREE.Vector3();
  return {
    posicoes,
    // Quadrilátero p0-p1-p2-p3 (em volta), virado para a normal pedida.
    adicionarQuadrilatero(p0, p1, p2, p3, normalX, normalY, normalZ) {
      vetorA.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      vetorB.set(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]);
      vetorA.cross(vetorB);
      const estaAoContrario = vetorA.x * normalX + vetorA.y * normalY + vetorA.z * normalZ < 0;
      const ordem = estaAoContrario ? [0, 3, 2, 1] : [0, 1, 2, 3];
      const cantos = [p0, p1, p2, p3];
      for (const canto of [0, 1, 2, 0, 2, 3]) {
        posicoes.push(...cantos[ordem[canto]]);
      }
    },
    criarGeometria() {
      const geometria = new THREE.BufferGeometry();
      const quantidade = posicoes.length / 3;
      geometria.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
      geometria.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(quantidade * 3).fill(1), 3));
      geometria.computeVertexNormals();
      return geometria;
    },
  };
}

// cores: { chao: [claro, escuro], chaoDaCaverna, aguaRasa, aguaFunda,
//   topoDaPlataforma: [nível 1 ... 9], topoDaRampa, ponte, paredeDaPlataforma, paredeDaRampa }
// Devolve { geometriasPorCor: Map(cor → geometria), geometriaDoTeto (cavernas) ou null }
export function criarMalhasDaGrade(grade, cores) {
  const listasPorCor = new Map();
  const listaDaCor = (cor) => {
    if (!listasPorCor.has(cor)) listasPorCor.set(cor, criarListaDeTriangulos());
    return listasPorCor.get(cor);
  };
  const teto = criarListaDeTriangulos();
  let temCaverna = false;
  const cantos = [0, 0, 0, 0];
  const cantosDoVizinho = [0, 0, 0, 0];

  for (let linha = 0; linha < grade.linhas; linha++) {
    for (let coluna = 0; coluna < grade.colunas; coluna++) {
      const indice = linha * grade.colunas + coluna;
      const tipo = grade.tipos[indice];
      const x0 = grade.origemX + coluna;
      const z0 = grade.origemZ + linha;
      // Posição (x, z) de cada canto
      const posicaoDosCantos = [[x0, z0], [x0 + 1, z0], [x0 + 1, z0 + 1], [x0, z0 + 1]];
      medirCantos(grade, indice, cantos);

      // Topo
      const nivel = Math.round(grade.alturaAlta[indice]);
      let corDoTopo;
      if (tipo === TIPOS_DE_BLOCO.rampa) corDoTopo = cores.topoDaRampa;
      else if (tipo === TIPOS_DE_BLOCO.caverna) corDoTopo = cores.chaoDaCaverna;
      else if (tipo === TIPOS_DE_BLOCO.aguaRasa) corDoTopo = cores.aguaRasa;
      else if (tipo === TIPOS_DE_BLOCO.aguaFunda) corDoTopo = cores.aguaFunda;
      else if (nivel <= 0) corDoTopo = cores.chao[(coluna + linha) % 2]; // quadriculado
      else corDoTopo = cores.topoDaPlataforma[Math.min(cores.topoDaPlataforma.length, nivel) - 1];
      const pontos = posicaoDosCantos.map(([x, z], i) => [x, cantos[i], z]);
      listaDaCor(corDoTopo).adicionarQuadrilatero(pontos[0], pontos[1], pontos[2], pontos[3], 0, 1, 0);

      // Lados (paredes): do topo do vizinho (mais baixo) até o meu topo
      const listaDaParede = listaDaCor(tipo === TIPOS_DE_BLOCO.rampa ? cores.paredeDaRampa : cores.paredeDaPlataforma);
      for (const lado of LADOS) {
        const colunaDoVizinho = coluna + lado.coluna;
        const linhaDoVizinho = linha + lado.linha;
        const vizinhoEstaDentro = colunaDoVizinho >= 0 && colunaDoVizinho < grade.colunas && linhaDoVizinho >= 0 && linhaDoVizinho < grade.linhas;
        if (vizinhoEstaDentro) medirCantos(grade, linhaDoVizinho * grade.colunas + colunaDoVizinho, cantosDoVizinho);
        else cantosDoVizinho.fill(0);
        const [cantoA, cantoB] = lado.cantos;
        const topoA = cantos[cantoA];
        const topoB = cantos[cantoB];
        const baseA = Math.min(topoA, cantosDoVizinho[lado.cantosDoVizinho[0]]);
        const baseB = Math.min(topoB, cantosDoVizinho[lado.cantosDoVizinho[1]]);
        if (topoA - baseA < 0.001 && topoB - baseB < 0.001) continue;
        const [xA, zA] = posicaoDosCantos[cantoA];
        const [xB, zB] = posicaoDosCantos[cantoB];
        // Imagem: largura do quadradinho na horizontal; na vertical, a própria altura (repete a cada metro)
        listaDaParede.adicionarQuadrilatero([xA, baseA - 0.02, zA], [xB, baseB - 0.02, zB], [xB, topoB, zB], [xA, topoA, zA], lado.normalX, 0, lado.normalZ,
          [[0, baseA - 0.02], [1, baseB - 0.02], [1, topoB], [0, topoA]]);
      }

      // Teto das cavernas: tampa em cima e borda onde a caverna acaba
      if (tipo === TIPOS_DE_BLOCO.caverna) {
        temCaverna = true;
        const pontosDoTeto = posicaoDosCantos.map(([x, z]) => [x, ALTURA_DO_TETO_DAS_CAVERNAS, z]);
        teto.adicionarQuadrilatero(pontosDoTeto[0], pontosDoTeto[1], pontosDoTeto[2], pontosDoTeto[3], 0, 1, 0);
        for (const lado of LADOS) {
          const colunaDoVizinho = coluna + lado.coluna;
          const linhaDoVizinho = linha + lado.linha;
          const vizinhoEstaDentro = colunaDoVizinho >= 0 && colunaDoVizinho < grade.colunas && linhaDoVizinho >= 0 && linhaDoVizinho < grade.linhas;
          const indiceDoVizinho = linhaDoVizinho * grade.colunas + colunaDoVizinho;
          if (vizinhoEstaDentro && (grade.tipos[indiceDoVizinho] === TIPOS_DE_BLOCO.caverna || grade.alturaAlta[indiceDoVizinho] >= ALTURA_DO_TETO_DAS_CAVERNAS)) continue;
          const [xA, zA] = posicaoDosCantos[lado.cantos[0]];
          const [xB, zB] = posicaoDosCantos[lado.cantos[1]];
          teto.adicionarQuadrilatero([xA, ALTURA_DE_BAIXO_DO_TETO, zA], [xB, ALTURA_DE_BAIXO_DO_TETO, zB], [xB, ALTURA_DO_TETO_DAS_CAVERNAS, zB], [xA, ALTURA_DO_TETO_DAS_CAVERNAS, zA], lado.normalX, 0, lado.normalZ);
        }
      }
    }
  }

  // ----- Andares de cima: blocos que flutuam -----
  for (const andar of grade.andaresDeCima || []) {
    for (let linha = 0; linha < andar.linhas; linha++) {
      for (let coluna = 0; coluna < andar.colunas; coluna++) {
        const indice = linha * andar.colunas + coluna;
        if (!andar.existe[indice]) continue;
        const tipo = andar.tipos[indice];
        const x0 = andar.origemX + coluna;
        const z0 = andar.origemZ + linha;
        const posicaoDosCantos = [[x0, z0], [x0 + 1, z0], [x0 + 1, z0 + 1], [x0, z0 + 1]];
        medirCantos(andar, indice, cantos);
        // Topo
        const nivel = Math.round(andar.alturaAlta[indice] - andar.base);
        let corDoTopo;
        if (andar.ehPonte[indice]) corDoTopo = cores.ponte ?? cores.topoDaRampa;
        else if (tipo === TIPOS_DE_BLOCO.rampa) corDoTopo = cores.topoDaRampa;
        else corDoTopo = cores.topoDaPlataforma[Math.max(1, Math.min(cores.topoDaPlataforma.length, nivel)) - 1];
        const pontos = posicaoDosCantos.map(([x, z], i) => [x, cantos[i], z]);
        listaDaCor(corDoTopo).adicionarQuadrilatero(pontos[0], pontos[1], pontos[2], pontos[3], 0, 1, 0);
        // Fundo (virado para baixo) e lados, na cor da parede
        const listaDaParede = listaDaCor(tipo === TIPOS_DE_BLOCO.rampa ? cores.paredeDaRampa : cores.paredeDaPlataforma);
        const fundo = andar.fundo;
        const pontosDoFundo = posicaoDosCantos.map(([x, z]) => [x, fundo, z]);
        listaDaParede.adicionarQuadrilatero(pontosDoFundo[0], pontosDoFundo[1], pontosDoFundo[2], pontosDoFundo[3], 0, -1, 0);
        for (const lado of LADOS) {
          const colunaDoVizinho = coluna + lado.coluna;
          const linhaDoVizinho = linha + lado.linha;
          const indiceDoVizinho = linhaDoVizinho * andar.colunas + colunaDoVizinho;
          const vizinhoExiste = colunaDoVizinho >= 0 && colunaDoVizinho < andar.colunas && linhaDoVizinho >= 0 && linhaDoVizinho < andar.linhas &&
            andar.existe[indiceDoVizinho];
          if (vizinhoExiste) medirCantos(andar, indiceDoVizinho, cantosDoVizinho);
          else cantosDoVizinho.fill(fundo);
          const [cantoA, cantoB] = lado.cantos;
          const topoA = cantos[cantoA];
          const topoB = cantos[cantoB];
          const baseA = Math.min(topoA, cantosDoVizinho[lado.cantosDoVizinho[0]]);
          const baseB = Math.min(topoB, cantosDoVizinho[lado.cantosDoVizinho[1]]);
          if (topoA - baseA < 0.001 && topoB - baseB < 0.001) continue;
          const [xA, zA] = posicaoDosCantos[cantoA];
          const [xB, zB] = posicaoDosCantos[cantoB];
          listaDaParede.adicionarQuadrilatero([xA, baseA, zA], [xB, baseB, zB], [xB, topoB, zB], [xA, topoA, zA], lado.normalX, 0, lado.normalZ);
        }
      }
    }
  }

  const geometriasPorCor = new Map();
  for (const [cor, lista] of listasPorCor) geometriasPorCor.set(cor, lista.criarGeometria());
  return { geometriasPorCor, geometriaDoTeto: temCaverna ? teto.criarGeometria() : null };
}
