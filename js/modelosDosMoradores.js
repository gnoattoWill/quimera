// Modelos dos 5 moradores do hub (versão 1.0.41, etapa R8; ROGUELITE.md 7 e 9): fofos e redondos, o
// oposto dos chefes. Olhos grandes e baixos com brilho branco, bochechas rosadas, cores claras.
// Tartaruga (óculos), Pelicano (carteiro), Caranguejo-eremita (concha em caracol), Lontra (com uma
// conchinha) e Papagaio pirata (chapéu e tapa-olho; em casa, num poleiro).
// Segundo o MODELAGEM.md: anéis facetados, tubos e folhas, contorno preto e toon. Olham para +z.
// criarModeloDoMorador(id, opcoes) → { modelo, partes }; posarMorador(partes, { tempo, alegria, fala })
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho, montarSemMaisLados } from './geometriaFacetada.js';

const PRETO = 0x1a1218;
const BRANCO = 0xffffff;
const ROSADO = 0xff9aa8;

// Ovo facetado: meia largura, meia altura e meia profundidade. fino: estreita em cima (0 a 1)
const FATIAS_DO_OVO = [-0.96, -0.62, -0.1, 0.42, 0.78, 0.97];
const FATIAS_DO_OVO_PEQUENO = [-0.9, 0, 0.9]; // detalhes de poucos lados
const criarOvo = (largura, altura, fundo, fino, lados) => () => criarPecaPorAneis((lados < 9 ? FATIAS_DO_OVO_PEQUENO : FATIAS_DO_OVO).map((fatia, i) => {
  const raio = Math.sqrt(1 - fatia * fatia) * (1 - fino * (fatia + 1) * 0.5);
  return { y: fatia * altura, luz: 0.86 + i * 0.05, pontos: anelRedondo(lados, largura * raio, fundo * raio) };
}));

// Quem monta as peças: guarda as opções e dá um nome próprio a cada geometria
function criarMontador(id, opcoes) {
  let contagem = 0;
  const darNome = () => id + '-' + contagem++;
  const pintar = (cor) => obterMaterial(cor, opcoes);
  const montador = {
    ovo(pai, cor, [x, y, z], [largura, altura, fundo], { fino = 0, contorno = CONTORNO_DO_CORPO, lados = 10, giro = [0, 0, 0] } = {}) {
      const lugar = criarJunta(x, y, z);
      lugar.rotation.set(...giro);
      adicionarPecaComContorno(lugar, darNome(), criarOvo(largura, altura, fundo, fino, lados), pintar(cor), opcoes, contorno);
      pai.add(lugar);
      return lugar;
    },
    tubo(pai, cor, caminho, { lados = 6, lado = [1, 0, 0], contorno = CONTORNO_DOS_DETALHES } = {}) {
      adicionarPecaComContorno(pai, darNome(), () => criarTuboPorCaminho(caminho, { lados, lado, pontaRedonda: true }), pintar(cor), opcoes, contorno);
    },
    aneis(pai, cor, lista, [x, y, z] = [0, 0, 0], contorno = CONTORNO_DO_CORPO) {
      adicionarPecaComContorno(pai, darNome(), () => criarPecaPorAneis(lista), pintar(cor), opcoes, contorno, x, y, z);
    },
    folha(pai, cor, pontos, aumento = 1.15) {
      adicionarFolhaComContorno(pai, darNome(), pontos, pintar(cor), opcoes, aumento);
    },
    // Olho fofo: oval preto com dois brilhos
    olho(pai, x, y, z, tamanho = 0.06, giro = 0) {
      const olho = criarJunta(x, y, z);
      olho.rotation.y = giro;
      montador.ovo(olho, PRETO, [0, 0, 0], [tamanho * 0.8, tamanho * 1.1, tamanho * 0.45], { contorno: 0, lados: 8 });
      montador.ovo(olho, BRANCO, [-tamanho * 0.22, tamanho * 0.42, tamanho * 0.36], [tamanho * 0.3, tamanho * 0.34, tamanho * 0.18], { contorno: 0, lados: 6 });
      montador.ovo(olho, BRANCO, [tamanho * 0.25, -tamanho * 0.35, tamanho * 0.36], [tamanho * 0.14, tamanho * 0.16, tamanho * 0.12], { contorno: 0, lados: 5 });
      pai.add(olho);
    },
    bochecha(pai, x, y, z, tamanho = 0.045) {
      montador.ovo(pai, ROSADO, [x, y, z], [tamanho, tamanho * 0.65, tamanho * 0.35], { contorno: 0, lados: 7, giro: [0, Math.sign(x) * 0.5, 0] });
    },
  };
  return montador;
}

// ---------- Um por um ----------

function montarTartaruga(m, corpo) {
  const [pele, casco, borda] = [0x9fd96a, 0x3f9a66, 0xf3dca0];
  m.ovo(corpo, borda, [0, 0.3, 0], [0.5, 0.13, 0.55]);
  m.ovo(corpo, casco, [0, 0.42, -0.02], [0.46, 0.34, 0.5], { fino: 0.15 });
  // Placas do casco: gominhos claros
  for (const [x, y, z] of [[0, 0.74, -0.05], [0.26, 0.62, 0.05], [-0.26, 0.62, 0.05], [0.2, 0.6, -0.3], [-0.2, 0.6, -0.3]]) {
    m.ovo(corpo, 0x66c07e, [x, y, z], [0.1, 0.035, 0.1], { contorno: 0, lados: 6, giro: [-z * 1.6, 0, -x * 2.2] });
  }
  for (const [x, z] of [[0.33, 0.33], [-0.33, 0.33], [0.32, -0.34], [-0.32, -0.34]]) m.ovo(corpo, pele, [x, 0.13, z], [0.12, 0.15, 0.13]);
  m.ovo(corpo, pele, [0, 0.24, -0.58], [0.05, 0.05, 0.1]);
  const cabeca = criarJunta(0, 0.42, 0.46);
  m.tubo(cabeca, pele, [[0, -0.08, -0.1, 0.13], [0, 0.12, 0.08, 0.12]], { contorno: CONTORNO_DO_CORPO });
  m.ovo(cabeca, pele, [0, 0.3, 0.16], [0.25, 0.23, 0.23]);
  for (const lado of [-1, 1]) {
    m.olho(cabeca, lado * 0.11, 0.3, 0.365, 0.062, lado * 0.25);
    m.bochecha(cabeca, lado * 0.17, 0.2, 0.325);
    // Óculos redondos
    m.tubo(cabeca, 0xc98a2e, Array.from({ length: 9 }, (_, i) => [lado * 0.115 + Math.sin((i / 8) * Math.PI * 2) * 0.095, 0.3 + Math.cos((i / 8) * Math.PI * 2) * 0.095, 0.41 - Math.abs(Math.sin((i / 8) * Math.PI * 2)) * 0.02, 0.012]), { lados: 4, lado: [0, 0, 1], contorno: 0.006 });
    // Sobrancelhas brancas de vovó
    m.ovo(cabeca, 0xf7f4ea, [lado * 0.12, 0.44, 0.32], [0.08, 0.028, 0.04], { contorno: 0.008, lados: 6, giro: [0, 0, -lado * 0.25] });
  }
  m.tubo(cabeca, 0x4c7a34, [[-0.05, 0.175, 0.38, 0.01], [0, 0.155, 0.39, 0.012], [0.05, 0.175, 0.38, 0.01]], { lados: 4, lado: [0, 1, 0], contorno: 0 });
  return { cabeca };
}

function montarPelicano(m, corpo) {
  const [pena, asa, bico] = [0xfdf8ee, 0xe6e4ea, 0xffa23c];
  m.ovo(corpo, pena, [0, 0.5, 0], [0.32, 0.36, 0.34], { fino: 0.2 });
  m.ovo(corpo, asa, [0, 0.42, -0.34], [0.13, 0.07, 0.16], { giro: [0.5, 0, 0] });
  for (const lado of [-1, 1]) {
    m.tubo(corpo, bico, [[lado * 0.12, 0.2, 0, 0.035], [lado * 0.12, 0.04, 0.02, 0.035]]);
    m.ovo(corpo, bico, [lado * 0.12, 0.04, 0.09], [0.1, 0.04, 0.14], { lados: 7 });
  }
  // Bolsa de carteiro: a alça atravessa o peito
  m.tubo(corpo, 0x8a5a34, [[-0.2, 0.78, 0.1, 0.025], [0, 0.58, 0.34, 0.025], [0.24, 0.42, 0.27, 0.025], [0.35, 0.36, 0.08, 0.025]], { lados: 4, lado: [0, 0, 1] });
  m.ovo(corpo, 0xb57a48, [0.4, 0.3, 0.02], [0.08, 0.13, 0.16], { lados: 6 });
  m.ovo(corpo, BRANCO, [0.42, 0.42, 0.02], [0.02, 0.07, 0.09], { lados: 5, contorno: 0.01 });
  const asas = [-1, 1].map((lado) => {
    const junta = criarJunta(lado * 0.27, 0.68, -0.02);
    m.ovo(junta, asa, [lado * 0.05, -0.18, -0.04], [0.06, 0.24, 0.17], { giro: [0.2, 0, lado * 0.12] });
    corpo.add(junta);
    return junta;
  });
  const cabeca = criarJunta(0, 0.8, 0.06);
  m.ovo(cabeca, pena, [0, 0.16, 0], [0.21, 0.21, 0.2]);
  m.ovo(cabeca, bico, [0, 0.12, 0.38], [0.1, 0.045, 0.26], { lados: 8 });
  m.ovo(cabeca, 0xffc46a, [0, 0.03, 0.31], [0.095, 0.11, 0.19], { lados: 8 }); // o papo
  for (const lado of [-1, 1]) {
    m.olho(cabeca, lado * 0.135, 0.2, 0.15, 0.055, lado * 0.6);
    m.bochecha(cabeca, lado * 0.165, 0.1, 0.12, 0.04);
  }
  // Boné azul de carteiro
  m.aneis(cabeca, 0x3f7fd0, [
    { y: 0, pontos: anelRedondo(10, 0.18, 0.17) }, { y: 0.1, pontos: anelRedondo(10, 0.21, 0.2), luz: 1.05 }, { y: 0.13, pontos: anelRedondo(10, 0.13, 0.12), luz: 1.1 },
  ], [0, 0.3, -0.02]);
  m.ovo(cabeca, 0x2a4f8a, [0, 0.31, 0.17], [0.13, 0.018, 0.09], { lados: 8 });
  m.ovo(cabeca, 0xffd84a, [0, 0.365, 0.17], [0.035, 0.035, 0.015], { lados: 6, contorno: 0.008 });
  return { cabeca, asas };
}

function montarEremita(m, corpo) {
  const [pele, clara, concha] = [0xff8a5c, 0xffb58c, 0xf6d3a8];
  // Concha: gomos que diminuem em caracol para trás e para cima
  for (const [cor, lugar, tamanho] of [
    [concha, [0, 0.45, -0.12], [0.42, 0.38, 0.4]], [0xf2a0a8, [0.1, 0.76, -0.26], [0.29, 0.21, 0.28]],
    [concha, [0.2, 0.95, -0.36], [0.19, 0.14, 0.19]], [0xf2a0a8, [0.27, 1.08, -0.43], [0.1, 0.1, 0.1]],
  ]) m.ovo(corpo, cor, lugar, tamanho, { giro: [-0.4, 0, -0.35] });
  m.ovo(corpo, 0x8a4a4a, [0, 0.3, 0.2], [0.3, 0.25, 0.1], { contorno: 0 }); // a boca da concha
  for (const lado of [-1, 1]) {
    for (const [z, abre] of [[0.24, 0.42], [0.06, 0.52]]) {
      m.tubo(corpo, pele, [[lado * 0.16, 0.2, z, 0.05], [lado * abre, 0.24, z + 0.06, 0.045], [lado * (abre + 0.06), 0.02, z + 0.1, 0.025]], { lado: [0, 0, 1] });
    }
  }
  const asas = [-1, 1].map((lado) => { // as pinças acenam como asas
    const junta = criarJunta(lado * 0.2, 0.26, 0.32);
    const tamanho = lado > 0 ? 1.25 : 1; // uma maior que a outra
    m.tubo(junta, pele, [[0, 0, 0, 0.05], [lado * 0.14, -0.04, 0.12, 0.05]], { lado: [0, 1, 0] });
    m.ovo(junta, pele, [lado * 0.18, -0.02, 0.2], [0.1 * tamanho, 0.1 * tamanho, 0.12 * tamanho]);
    m.ovo(junta, clara, [lado * 0.18 - 0.05, 0.05, 0.31], [0.035 * tamanho, 0.035, 0.09 * tamanho], { lados: 6 });
    m.ovo(junta, clara, [lado * 0.18 + 0.05, 0.05, 0.31], [0.035 * tamanho, 0.035, 0.09 * tamanho], { lados: 6 });
    corpo.add(junta);
    return junta;
  });
  const cabeca = criarJunta(0, 0.3, 0.24);
  m.ovo(cabeca, pele, [0, 0.04, 0.06], [0.24, 0.2, 0.17]);
  for (const lado of [-1, 1]) {
    m.tubo(cabeca, pele, [[lado * 0.09, 0.18, 0.08, 0.035], [lado * 0.12, 0.34, 0.1, 0.03]]);
    m.ovo(cabeca, BRANCO, [lado * 0.12, 0.42, 0.1], [0.095, 0.105, 0.085]);
    m.olho(cabeca, lado * 0.115, 0.42, 0.175, 0.055);
    m.bochecha(cabeca, lado * 0.15, 0.02, 0.19);
  }
  m.tubo(cabeca, 0x8a2f24, [[-0.05, 0.05, 0.225, 0.01], [0, 0.025, 0.235, 0.013], [0.05, 0.05, 0.225, 0.01]], { lados: 4, lado: [0, 1, 0], contorno: 0 });
  return { cabeca, asas };
}

function montarLontra(m, corpo) {
  const [pelo, claro] = [0xa8714a, 0xf4dcb8];
  m.tubo(corpo, pelo, [[0, 0.2, -0.16, 0.12], [0, 0.08, -0.4, 0.09], [0.08, 0.1, -0.62, 0.05]], { lado: [1, 0, 0], contorno: CONTORNO_DO_CORPO });
  m.ovo(corpo, pelo, [0, 0.4, 0], [0.27, 0.38, 0.25], { fino: 0.25 });
  m.ovo(corpo, claro, [0, 0.36, 0.085], [0.2, 0.29, 0.18], { fino: 0.2, contorno: 0 });
  for (const lado of [-1, 1]) m.ovo(corpo, pelo, [lado * 0.15, 0.05, 0.12], [0.1, 0.055, 0.16], { lados: 8 });
  const asas = [-1, 1].map((lado) => { // os braços
    const junta = criarJunta(lado * 0.2, 0.6, 0.06);
    m.tubo(junta, pelo, [[0, 0, 0, 0.07], [lado * 0.05, -0.13, 0.08, 0.062], [-lado * 0.05, -0.18, 0.22, 0.055]], { lado: [1, 0, 0] });
    corpo.add(junta);
    return junta;
  });
  // A conchinha que ela carrega
  m.aneis(corpo, 0xffd35c, [
    { y: 0, pontos: anelRedondo(9, 0.05, 0.03) }, { y: 0.09, pontos: anelRedondo(9, 0.14, 0.05), luz: 1.05 }, { y: 0.17, pontos: anelRedondo(9, 0.1, 0.035), luz: 1.15 },
  ], [0, 0.36, 0.31], CONTORNO_DOS_DETALHES);
  const cabeca = criarJunta(0, 0.74, 0.02);
  m.ovo(cabeca, pelo, [0, 0.17, 0], [0.28, 0.23, 0.24]);
  m.ovo(cabeca, claro, [0, 0.1, 0.17], [0.15, 0.1, 0.1], { contorno: 0 });
  m.ovo(cabeca, 0x3a2430, [0, 0.165, 0.265], [0.045, 0.032, 0.025], { contorno: 0, lados: 7 });
  for (const lado of [-1, 1]) {
    m.ovo(cabeca, pelo, [lado * 0.2, 0.36, -0.02], [0.065, 0.065, 0.04], { lados: 8 });
    m.olho(cabeca, lado * 0.13, 0.2, 0.205, 0.062, lado * 0.35);
    m.bochecha(cabeca, lado * 0.19, 0.11, 0.17);
    for (const altura of [0.1, 0.07]) m.tubo(cabeca, PRETO, [[lado * 0.1, altura, 0.25, 0.006], [lado * 0.28, altura + (altura - 0.08) * 2, 0.22, 0.004]], { lados: 3, lado: [0, 1, 0], contorno: 0 });
  }
  m.tubo(cabeca, 0x3a2430, [[-0.05, 0.105, 0.262, 0.008], [0, 0.08, 0.272, 0.009], [0.05, 0.105, 0.262, 0.008]], { lados: 4, lado: [0, 1, 0], contorno: 0 });
  return { cabeca, asas };
}

function montarPapagaio(m, corpo) {
  const [pena, barriga, azul, bico] = [0xe8483a, 0xffc83c, 0x2f8fe0, 0x4a4450];
  m.ovo(corpo, pena, [0, 0.36, 0], [0.24, 0.32, 0.24], { fino: 0.15 });
  m.ovo(corpo, barriga, [0, 0.33, 0.08], [0.17, 0.23, 0.175], { contorno: 0 });
  for (const [x, comprido, cor] of [[-0.06, 0.4, azul], [0.06, 0.4, 0x3fb85a], [0, 0.5, pena]]) m.tubo(corpo, cor, [[x, 0.22, -0.18, 0.06], [x * 1.6, 0.22 - comprido * 0.55, -0.18 - comprido * 0.5, 0.04]], { lado: [1, 0, 0] });
  for (const lado of [-1, 1]) m.ovo(corpo, 0xf0a030, [lado * 0.1, 0.035, 0.05], [0.06, 0.04, 0.1], { lados: 7 });
  const asas = [-1, 1].map((lado) => {
    const junta = criarJunta(lado * 0.2, 0.54, 0);
    m.ovo(junta, pena, [lado * 0.045, -0.1, -0.02], [0.055, 0.15, 0.14], { giro: [0.15, 0, lado * 0.15] });
    m.ovo(junta, azul, [lado * 0.06, -0.23, -0.06], [0.045, 0.13, 0.11], { giro: [0.3, 0, lado * 0.15] });
    corpo.add(junta);
    return junta;
  });
  const cabeca = criarJunta(0, 0.64, 0.02);
  m.ovo(cabeca, pena, [0, 0.14, 0], [0.22, 0.2, 0.2]);
  for (const lado of [-1, 1]) m.ovo(cabeca, BRANCO, [lado * 0.12, 0.14, 0.12], [0.095, 0.1, 0.07], { contorno: 0, giro: [0, lado * 0.5, 0] });
  m.ovo(cabeca, bico, [0, 0.12, 0.22], [0.075, 0.09, 0.1], { lados: 8 });
  m.ovo(cabeca, bico, [0, 0.045, 0.28], [0.035, 0.065, 0.04], { lados: 6, giro: [0.35, 0, 0] });
  m.olho(cabeca, -0.135, 0.16, 0.175, 0.052, -0.5);
  // Tapa-olho com a tira
  m.ovo(cabeca, PRETO, [0.14, 0.16, 0.175], [0.075, 0.075, 0.025], { contorno: 0, lados: 8, giro: [0, 0.5, 0] });
  m.tubo(cabeca, PRETO, [[0.2, 0.2, 0.1, 0.014], [0.06, 0.255, 0.18, 0.014], [-0.12, 0.27, 0.13, 0.014], [-0.21, 0.25, 0, 0.014]], { lados: 4, lado: [0, 1, 0], contorno: 0 });
  // Chapéu de pirata: a aba dobrada para cima na frente e atrás
  m.ovo(cabeca, 0x2c2838, [0, 0.33, -0.01], [0.17, 0.11, 0.15], { contorno: CONTORNO_DOS_DETALHES });
  for (const z of [0.15, -0.16]) {
    m.aneis(cabeca, 0x3a3448, [
      { y: 0, pontos: anelRedondo(8, 0.25, 0.035) }, { y: 0.12, pontos: anelRedondo(8, 0.24, 0.03) }, { y: 0.21, pontos: anelRedondo(8, 0.1, 0.025), luz: 1.1 },
    ], [0, 0.27, z], CONTORNO_DOS_DETALHES);
  }
  m.ovo(cabeca, BRANCO, [0, 0.38, 0.185], [0.045, 0.045, 0.015], { contorno: 0, lados: 7 }); // caveirinha
  m.ovo(cabeca, BRANCO, [0, 0.335, 0.185], [0.025, 0.02, 0.012], { contorno: 0, lados: 5 });
  return { cabeca, asas };
}

const MONTAGENS = { tartaruga: montarTartaruga, pelicano: montarPelicano, eremita: montarEremita, lontra: montarLontra, papagaio: montarPapagaio };
export const ALTURA_DO_POLEIRO = 0.75; // metros: em casa, o papagaio fica em cima dele

export function criarModeloDoMorador(id, opcoes = {}) {
  return montarSemMaisLados(() => montarModelo(id, opcoes));
}
function montarModelo(id, opcoes) {
  const modelo = new THREE.Group();
  const corpo = criarJunta(0, 0, 0);
  modelo.add(corpo);
  const montador = criarMontador('morador-' + id, opcoes);
  const { cabeca, asas = [] } = MONTAGENS[id](montador, corpo);
  corpo.add(cabeca);
  // As peças de cada junta viram uma só por cor (os "lugares" dos ovos são achatados antes)
  for (const junta of [corpo, cabeca, ...asas]) achatarLugares(junta, [cabeca, ...asas]);
  juntarPecasParadas(modelo);
  return { modelo, partes: { corpo, cabeca, asas } };
}

// Os grupos que só põem um ovo no lugar somem: as peças sobem para a junta, já posicionadas
function achatarLugares(junta, manter) {
  junta.updateMatrixWorld(true);
  const paraDentro = junta.matrixWorld.clone().invert();
  const pecas = [];
  const procurar = (objeto) => {
    for (const filho of objeto.children) {
      if (manter.includes(filho)) continue;
      if (filho.isMesh) pecas.push(filho);
      else procurar(filho);
    }
  };
  procurar(junta);
  const matrizes = pecas.map((peca) => peca.matrixWorld.clone().premultiply(paraDentro));
  for (const filho of [...junta.children]) if (!manter.includes(filho)) junta.remove(filho);
  pecas.forEach((peca, i) => {
    matrizes[i].decompose(peca.position, peca.quaternion, peca.scale);
    junta.add(peca);
  });
}

// O poleiro do papagaio
export function criarPoleiro(opcoes) {
  const poleiro = new THREE.Group();
  const montador = criarMontador('poleiro', opcoes);
  montador.tubo(poleiro, 0xa8743e, [[0, 0, 0, 0.09], [0, ALTURA_DO_POLEIRO, 0, 0.06]], { contorno: CONTORNO_DO_CORPO });
  montador.tubo(poleiro, 0xa8743e, [[-0.36, ALTURA_DO_POLEIRO - 0.04, 0.04, 0.05], [0.36, ALTURA_DO_POLEIRO - 0.04, 0.04, 0.05]], { lado: [0, 1, 0], contorno: CONTORNO_DO_CORPO });
  return poleiro;
}

// tempo: segundos; alegria: 0 a 1 (pula e bate as asas ou acena); fala: 0 a 1 (balança a cabeça)
export function posarMorador({ corpo, cabeca, asas }, { tempo = 0, alegria = 0, fala = 0 }) {
  const respiro = Math.sin(tempo * 2.2);
  const pulo = Math.abs(Math.sin(tempo * 7)) * alegria;
  corpo.position.y = pulo * 0.32;
  corpo.scale.set(1 + respiro * 0.012 - pulo * 0.05, 1 + respiro * 0.018 + pulo * 0.08, 1 + respiro * 0.012 - pulo * 0.05);
  cabeca.rotation.set(
    Math.sin(tempo * 9) * 0.09 * fala - alegria * 0.15,
    Math.sin(tempo * 0.8) * 0.16 * (1 - fala),
    Math.sin(tempo * 1.3) * 0.05 + Math.sin(tempo * 5) * 0.08 * fala,
  );
  asas.forEach((asa, i) => {
    const lado = i === 0 ? -1 : 1;
    asa.rotation.z = lado * (0.04 + respiro * 0.03 + alegria * (0.75 + Math.sin(tempo * 22) * 0.45) + fala * Math.max(0, Math.sin(tempo * 4 + i * 2)) * 0.25);
  });
}
