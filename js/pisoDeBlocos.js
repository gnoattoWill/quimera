// O chão das ilhas, montado com peças de 2 m (versão 1.1.8, pedido do dono: "faça ilhas com tilesets"). Tileset é um
// jogo de peças quadradas que se encaixam: piso, beira e quina. Cada tema tem o dele:
// - tropical: areia em volta e grama xadrez no meio, com tufos, flores, conchas e pedrinhas;
//   (a casa, a ilha do vendedor e a da macaquinha usam este também, desde a versão 1.1.12)
// - vulcânica: cascalho e placas de rocha; gelo: neve e placas de gelo liso (onde se escorrega); abismo: lodo.
// Tudo vira UMA malha só, com a cor em cada ponto: a placa de vídeo desenha a ilha de uma vez.
// Que blocos têm chão vem do sorteio (sorteioDaIlha.js) ou de um mapa desenhado (mapasDoMundo.js).
// Versão 1.1.12 (pedido do dono: o mundo todo num tileset só): as ilhas e as pontes são malhas separadas, para subirem e
// afundarem, mas cada bloco olha também os vizinhos da parte ao lado. Assim a beira, a quina e a praia só aparecem
// onde é mar mesmo, e não há emenda entre a ilha e a ponte.
import * as THREE from 'three';
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';

// ===== Valores para ajustar testando =====
const PEDACOS = 4; // de cada bloco, por lado: a curvatura do mundo dobra por eles
const PRAIA = [[0, 0], [1.2, -0.6], [2.5, -1.4], [3.5, -7]]; // [metros para fora da beira, altura]
const TAPETE = { altura: 0.03, recuo: 0.12, quina: 0.42, onda: 0.07, saia: 0.13 }; // a grama, a rocha ou a neve do meio
const AREIA = { altura: 0, recuo: 0, quina: 0.4, onda: 0.06 };
const PLACA_DE_GELO = { altura: 0.05, recuo: 0.06, quina: 0.1, onda: 0 };
const TOM_DO_XADREZ = 0.965; // a areia, um bloco sim e outro não
const TOM_MOLHADO = 0.86;
const TOM_DA_SAIA = 0.78;
const ENFEITES = 0.5; // chance de cada bloco ter um
// ========================================

const PASSO = TAMANHO_DO_BLOCO / PEDACOS;
const LADOS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const CANTOS = [...LADOS, [1, 1], [1, -1], [-1, 1], [-1, -1]];

// Junta triângulos com cor. ponto: [x, y, z]; cor: THREE.Color
class Malha {
  constructor() { this.pontos = []; this.cores = []; }

  triangulo(a, b, c, cor, tom = 1) {
    this.pontos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.cores.push(cor.r * tom, cor.g * tom, cor.b * tom);
  }

  quadro(a, b, c, d, cor, tom = 1) {
    this.triangulo(a, b, c, cor, tom);
    this.triangulo(a, c, d, cor, tom);
  }

  // Reaproveita a mesma geometria a cada ilha
  escrever(geometria) {
    geometria.dispose(); // solta da placa de vídeo o chão de antes
    geometria.deleteAttribute('normal'); // a de antes tinha outro tamanho
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(this.pontos, 3));
    geometria.setAttribute('color', new THREE.Float32BufferAttribute(this.cores, 3));
    geometria.computeVertexNormals();
    return geometria;
  }
}

// Para onde fica o lado de fora num ponto da divisão entre blocos (0, 0: está no meio do chão)
function lerParaFora(temBloco, x, z) {
  let foraX = 0;
  let foraZ = 0;
  let cheios = 0;
  for (const ladoX of [-0.01, 0.01]) {
    for (const ladoZ of [-0.01, 0.01]) {
      if (temBloco(Math.round((x + ladoX) / TAMANHO_DO_BLOCO), Math.round((z + ladoZ) / TAMANHO_DO_BLOCO))) cheios += 1;
      else {
        foraX += Math.sign(ladoX);
        foraZ += Math.sign(ladoZ);
      }
    }
  }
  const tamanho = Math.hypot(foraX, foraZ) || 1;
  return { x: foraX / tamanho, z: foraZ / tamanho, cheios };
}

// Uma camada de blocos: as quinas ficam cortadas, e as beiras, de leve onduladas. escolherCor(coluna, linha) devolve
// [cor, tom]. Devolve os trechos da beira: [{ a, b, foraA, foraB }], para pendurar a praia neles
// noMundo: { x, z } do meio da peça. A onda da beira sai do lugar no mundo, para bater com a da peça ao lado
function montarCamada(malha, blocos, temBloco, medidas, noMundo, escolherCor) {
  const lerPonto = (x, z) => {
    const fora = lerParaFora(temBloco, x, z);
    if (fora.cheios === 4) return { ponto: [x, medidas.altura, z], fora };
    const [mundoX, mundoZ] = [x + noMundo.x, z + noMundo.z];
    const onda = medidas.onda * Math.sin(mundoX * 2.9 + mundoZ * 1.7) * Math.sin(mundoZ * 2.3 - mundoX * 0.8);
    const anda = fora.cheios === 1 ? -medidas.recuo * 1.4 - medidas.quina : fora.cheios === 3 ? medidas.quina * 0.7 - medidas.recuo : -medidas.recuo + onda;
    return { ponto: [x + fora.x * anda, medidas.altura, z + fora.z * anda], fora };
  };
  const beira = [];
  for (const [coluna, linha] of blocos) {
    const [cor, tom] = escolherCor(coluna, linha);
    const x0 = (coluna - 0.5) * TAMANHO_DO_BLOCO;
    const z0 = (linha - 0.5) * TAMANHO_DO_BLOCO;
    const noMeio = CANTOS.every(([deX, deZ]) => temBloco(coluna + deX, linha + deZ)); // nenhum ponto dele sai do lugar
    for (let i = 0; i < PEDACOS; i++) {
      for (let j = 0; j < PEDACOS; j++) {
        const [a, b, c, d] = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([u, v]) => (noMeio ? [x0 + u * PASSO, medidas.altura, z0 + v * PASSO] : lerPonto(x0 + u * PASSO, z0 + v * PASSO).ponto));
        malha.quadro(a, b, c, d, cor, tom);
      }
    }
    for (const [deX, deZ] of LADOS) {
      if (temBloco(coluna + deX, linha + deZ)) continue;
      for (let i = 0; i < PEDACOS; i++) {
        const [a, b] = [i, i + 1].map((u) => lerPonto(coluna * TAMANHO_DO_BLOCO + deX + (deZ !== 0 ? u * PASSO - 1 : 0), linha * TAMANHO_DO_BLOCO + deZ + (deX !== 0 ? u * PASSO - 1 : 0)));
        beira.push({ a: a.ponto, b: b.ponto, foraA: a.fora, foraB: b.fora, tom });
      }
    }
  }
  return beira;
}

const levarParaFora = ([x, , z], fora, metros, altura) => [x + fora.x * metros, altura, z + fora.z * metros];

// A praia: desce para o mar a partir da beira
function pendurarPraia(malha, beira, cor) {
  for (const { a, b, foraA, foraB, tom } of beira) {
    for (let i = 0; i < PRAIA.length - 1; i++) {
      const [perto, alturaPerto] = PRAIA[i];
      const [longe, alturaLonge] = PRAIA[i + 1];
      malha.quadro(levarParaFora(a, foraA, perto, alturaPerto), levarParaFora(b, foraB, perto, alturaPerto), levarParaFora(b, foraB, longe, alturaLonge), levarParaFora(a, foraA, longe, alturaLonge), cor, TOM_MOLHADO * tom);
    }
  }
}

// ---------- Enfeites do piso: só desenho, ninguém tropeça ----------

function porTufo(malha, x, z, cor, sorteio) {
  for (let i = 0; i < 4; i++) {
    const angulo = sorteio() * 6.28;
    const alto = 0.16 + sorteio() * 0.12;
    const [pertoX, pertoZ] = [Math.cos(angulo) * 0.05, Math.sin(angulo) * 0.05];
    malha.triangulo([x - pertoZ, 0.03, z + pertoX], [x + pertoZ, 0.03, z - pertoX], [x + pertoX * 3, alto, z + pertoZ * 3], cor, 0.85 + sorteio() * 0.3);
  }
}
function porFlor(malha, x, z, cor, miolo) {
  for (let i = 0; i < 5; i++) {
    const [de, ate] = [i, i + 0.72].map((parte) => (parte / 5) * Math.PI * 2);
    malha.triangulo([x, 0.05, z], [x + Math.cos(de) * 0.15, 0.07, z + Math.sin(de) * 0.15], [x + Math.cos(ate) * 0.15, 0.07, z + Math.sin(ate) * 0.15], cor);
  }
  malha.quadro([x - 0.045, 0.085, z], [x, 0.085, z + 0.045], [x + 0.045, 0.085, z], [x, 0.085, z - 0.045], miolo);
}
// Pedrinha, monte de neve ou concha: uma pirâmide baixa e torta
function porMontinho(malha, x, z, cor, tamanho, altura, sorteio) {
  const giro = sorteio() * 6.28;
  const volta = [0, 1, 2, 3, 4].map((i) => {
    const angulo = giro + (i / 5) * Math.PI * 2;
    const raio = tamanho * (0.8 + sorteio() * 0.4);
    return [x + Math.cos(angulo) * raio, 0.02, z + Math.sin(angulo) * raio];
  });
  const topo = [x + tamanho * 0.15, altura, z];
  volta.forEach((ponto, i) => malha.triangulo(ponto, volta[(i + 1) % 5], topo, cor, 0.86 + 0.07 * i));
}

const lerCor = (numero) => new THREE.Color(numero);
const TUFO = lerCor(0x4fb23c);
const PETALAS = [0xffffff, 0xff9ac0, 0xffd84a].map(lerCor);
const MIOLO = lerCor(0xffb52a);
const CONCHAS = [0xffb8a4, 0xfff4e2].map(lerCor);
const ENFEITES_POR_TIPO = {
  tropical: {
    noTapete: (malha, x, z, cores, sorteio) => (sorteio() < 0.6 ? porTufo(malha, x, z, TUFO, sorteio) : porFlor(malha, x, z, PETALAS[Math.floor(sorteio() * 3)], MIOLO)),
    naBeira: (malha, x, z, cores, sorteio) => porMontinho(malha, x, z, CONCHAS[Math.floor(sorteio() * 2)], 0.11, 0.09, sorteio),
  },
  vulcanica: { noTapete: (malha, x, z, cores, sorteio) => porMontinho(malha, x, z, cores.rocha, 0.16, 0.13, sorteio) },
  gelo: { noTapete: (malha, x, z, cores, sorteio) => porMontinho(malha, x, z, cores.grama, 0.3, 0.14, sorteio) },
  abismo: { noTapete: (malha, x, z, cores, sorteio) => porMontinho(malha, x, z, cores.rocha, 0.18, 0.12, sorteio) },
};
ENFEITES_POR_TIPO.lama = ENFEITES_POR_TIPO.tropical;

// Escreve na geometria o chão de uma peça do mundo (uma ilha ou uma ponte). paleta: a do bioma. estaLivre(x, z): dá para
// pôr um enfeite ali. O desenho:
// - grade: os blocos dela; x, z: onde fica o meio dela no mundo;
// - temTapete(coluna, linha): onde vai a grama (se faltar, em todo bloco dela cercado de chão);
// - temVizinho(coluna, linha): há chão ali, dela ou da peça ao lado (se faltar, só dela).
export function escreverPiso(geometria, desenho, paleta, tipo, sorteio, estaLivre) {
  const { grade, gelo, x: mundoX = 0, z: mundoZ = 0 } = desenho;
  const temTapete = desenho.temTapete || ((coluna, linha) => grade.tem(coluna, linha) && grade.estaCercado(coluna, linha));
  const temVizinho = desenho.temVizinho || grade.tem;
  const noMundo = { x: mundoX, z: mundoZ };
  const malha = new Malha();
  const cores = Object.fromEntries(['areia', 'grama', 'gramaClara', 'rocha', 'lago', 'lagoClaro'].map((nome) => [nome, lerCor(paleta[nome] ?? 0)]));
  const doMeio = Math.round((mundoX + mundoZ) / TAMANHO_DO_BLOCO);
  const ehPar = (coluna, linha) => (coluna + linha + doMeio) % 2 === 0; // o xadrez continua de uma peça para a outra
  const { blocos } = grade;
  const doTapete = blocos.filter(([coluna, linha]) => temTapete(coluna, linha));

  pendurarPraia(malha, montarCamada(malha, blocos, temVizinho, AREIA, noMundo, (coluna, linha) => [cores.areia, ehPar(coluna, linha) ? 1 : TOM_DO_XADREZ]), cores.areia);
  for (const { a, b, foraA, foraB } of montarCamada(malha, doTapete, temTapete, TAPETE, noMundo, (coluna, linha) => [ehPar(coluna, linha) ? cores.grama : cores.gramaClara, 1])) {
    malha.quadro(a, b, levarParaFora(b, foraB, TAPETE.saia, 0.012), levarParaFora(a, foraA, TAPETE.saia, 0.012), cores.grama, TOM_DA_SAIA);
  }
  // Cada placa de gelo é uma peça solta: entre elas aparece a neve
  for (const [coluna, linha] of gelo?.blocos || []) {
    montarCamada(malha, [[coluna, linha]], (outra, daLinha) => outra === coluna && daLinha === linha, PLACA_DE_GELO, noMundo, () => [ehPar(coluna, linha) ? cores.lago : cores.lagoClaro, 1]);
  }
  const enfeites = ENFEITES_POR_TIPO[tipo];
  for (const [coluna, linha] of blocos) {
    if (sorteio() > ENFEITES || gelo?.tem(coluna, linha)) continue;
    const x = coluna * TAMANHO_DO_BLOCO + (sorteio() - 0.5) * 1.3;
    const z = linha * TAMANHO_DO_BLOCO + (sorteio() - 0.5) * 1.3;
    const porEnfeite = temTapete(coluna, linha) ? enfeites.noTapete : enfeites.naBeira || enfeites.noTapete;
    if (estaLivre(x, z)) porEnfeite(malha, x, z, cores, sorteio);
  }
  return malha.escrever(geometria);
}
