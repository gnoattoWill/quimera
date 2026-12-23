// Bicho de roupa (versão 1.0.72, pedido do dono; ROGUELITE 5): os 5 bichos vestidos, no desenho do macaquinho
// (kit das formas fofas, contorno preto, cores chapadas, carinha feliz). O rosto dele fica sempre à vista.
// Presos nas juntas da cabeça e do tronco e montados junto com o corpo (personagem.js); cada cor vira um desenho só.
// O poder de cada um: poderesDasRoupas.js. Segue o MODELAGEM.md.
import { CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarMontador, BRANCO, PRETO } from './montadorFofo.js';
import { dourarCor } from './dourado.js';
import { LARGURA, ALTURA, FUNDO, FINO } from './medidasDaCabeca.js';

// ===== Valores para ajustar testando =====
const [AZUL, AMARELO] = [0x2f9be0, 0xffb52a]; // peixe
const [CORAL, VERMELHO] = [0xff6a3c, 0xff4a2e]; // caranguejo
const [ROSA, ROSA_CLARO] = [0xf2609e, 0xffb0d0]; // polvo
const [LILAS, LILAS_CLARO, FRANJA] = [0xc9a4ff, 0xf2e0ff, 0xff9ad0]; // água-viva
const [AZUL_DO_MAR, PINTAS] = [0x4fb3c8, 0xc8f0f4]; // arraia
const ABERTURA_DA_PINCA = 0.55; // radianos
const BELISCOES_POR_SEGUNDO = 1.1;
const BALANCO = 0.16; // radianos: franja, tentáculos e rabo
// ========================================

// Dois olhinhos, bochechas e sorriso, virados para +z, em volta de (x, y, z)
function porCarinha(m, pai, [x, y, z], tamanho, separacao = 0.075) {
  for (const lado of [-1, 1]) {
    m.olho(pai, x + lado * separacao, y, z, tamanho, lado * 0.25);
    m.ovo(pai, 0xff7f98, [x + lado * (separacao + tamanho * 1.1), y - tamanho * 1.05, z - 0.012], [tamanho * 0.5, tamanho * 0.32, tamanho * 0.25], { lados: 7, contorno: 0 });
  }
  const largura = separacao * 0.55;
  m.tubo(pai, PRETO, [[x - largura, y - tamanho * 0.55, z + 0.012, 0.009], [x, y - tamanho * 1.15, z + 0.016, 0.009], [x + largura, y - tamanho * 0.55, z + 0.012, 0.009]], { lados: 5, lado: [0, 0, 1], contorno: 0 });
}

// O capuz: um ovo maior que a cabeça e mais para trás; o rosto sai pela frente. Devolve a beira por onde ele
// sai (os pontos em que os dois ovos se cruzam), para a boca do peixe e a barra do capuz da arraia
function porCapuz(m, pai, cor, [cx, cy, cz], [largura, altura, fundo]) {
  m.ovo(pai, cor, [cx, cy, cz], [largura, altura, fundo], { lados: 16 });
  const beira = [];
  const VOLTAS = 22;
  for (let i = 0; i <= VOLTAS; i++) {
    const volta = (i / VOLTAS) * Math.PI * 2;
    let ponto = null;
    for (let abertura = 0.4; abertura < 2.2; abertura += 0.01) {
      const alturaNaCabeca = Math.sin(abertura) * Math.cos(volta);
      const estreita = 1 - FINO * (alturaNaCabeca + 1) * 0.5;
      ponto = [LARGURA * estreita * Math.sin(abertura) * Math.sin(volta), ALTURA * alturaNaCabeca, FUNDO * estreita * Math.cos(abertura)];
      if (((ponto[0] - cx) / largura) ** 2 + ((ponto[1] - cy) / altura) ** 2 + ((ponto[2] - cz) / fundo) ** 2 < 1) break;
    }
    beira.push(ponto);
  }
  return beira;
}
const comRaio = (caminho, raio) => caminho.map(([x, y, z]) => [x, y, z, raio]);

// m: o montador; cabeca, tronco: grupos presos nas juntas do corpo; criarJunta(pai, x, y, z). Cada um devolve
// as juntas que se mexem: { pincas, balancam }
const MONTAGENS = {
  // O peixe engoliu a cabeça dele: a boca é a beira do gorro, em volta do rosto
  peixe(m, { cabeca }) {
    const beira = porCapuz(m, cabeca, AZUL, [0, 0.075, -0.1], [0.435, 0.435, 0.405]);
    m.tubo(cabeca, AMARELO, comRaio(beira, 0.036), { lados: 7, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.3 });
    // Dentinhos redondos no lábio de cima
    for (const i of [-3, -1, 1, 3]) {
      const [x, y, z] = beira[(i + 22) % 22];
      m.ovo(cabeca, BRANCO, [x, y - 0.035, z + 0.018], [0.026, 0.03, 0.016], { lados: 7, contorno: 0.006 });
    }
    for (const lado of [-1, 1]) {
      // Olhões em cima, dos lados
      m.ovo(cabeca, BRANCO, [lado * 0.235, 0.365, 0.115], [0.105, 0.115, 0.075], { lados: 12, contorno: CONTORNO_DOS_DETALHES * 1.3, giro: [-0.35, lado * 0.55, 0] });
      m.olho(cabeca, lado * 0.258, 0.375, 0.175, 0.066, lado * 0.45);
      m.ovo(cabeca, 0xff8fa5, [lado * 0.32, 0.235, 0.135], [0.045, 0.028, 0.02], { lados: 7, contorno: 0, giro: [0, lado * 0.9, 0] });
      // Nadadeiras no lugar das orelhas
      m.ovo(cabeca, AMARELO, [lado * 0.5, 0.06, -0.13], [0.15, 0.09, 0.03], { lados: 10, contorno: CONTORNO_DOS_DETALHES * 1.3, giro: [0, lado * 0.5, lado * -0.45] });
    }
    // A nadadeira das costas e o rabo
    for (const [y, z, tamanho] of [[0.51, 0.0, 0.085], [0.5, -0.14, 0.11], [0.42, -0.3, 0.09]]) m.ovo(cabeca, AMARELO, [0, y, z], [0.03, tamanho, tamanho * 0.95], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.3 });
    for (const sinal of [-1, 1]) m.ovo(cabeca, AMARELO, [0, 0.06 + sinal * 0.085, -0.575], [0.035, 0.12, 0.07], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.3, giro: [sinal * -0.65, 0, 0] });
    m.ovo(cabeca, AZUL, [0, 0.06, -0.48], [0.07, 0.085, 0.09], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.3 });
    return {};
  },
  // Tiara com duas pinças em molinhas, abrindo e fechando, e a cara do caranguejo no meio
  caranguejo(m, { cabeca, criarJunta }) {
    const arco = [];
    for (let i = 0; i <= 12; i++) {
      const volta = (i / 12 - 0.5) * 2.7;
      arco.push([Math.sin(volta) * 0.395, Math.cos(volta) * 0.365, 0.05, 0.034]);
    }
    m.tubo(cabeca, VERMELHO, arco, { lados: 7, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.3 });
    m.ovo(cabeca, CORAL, [0, 0.41, 0.09], [0.15, 0.1, 0.085], { lados: 12, contorno: CONTORNO_DOS_DETALHES * 1.6 });
    porCarinha(m, cabeca, [0, 0.42, 0.16], 0.038, 0.052);
    const pincas = [];
    for (const lado of [-1, 1]) {
      m.tubo(cabeca, CORAL, [[lado * 0.215, 0.29, 0.05, 0.026], [lado * 0.27, 0.36, 0.05, 0.024], [lado * 0.29, 0.44, 0.05, 0.026]], { lados: 6, contorno: CONTORNO_DOS_DETALHES });
      const mao = criarJunta(cabeca, lado * 0.3, 0.47, 0.05);
      mao.rotation.z = lado * -0.3;
      m.ovo(mao, VERMELHO, [0, 0.045, 0], [0.085, 0.08, 0.055], { lados: 10, contorno: CONTORNO_DOS_DETALHES * 1.6 });
      m.tubo(mao, VERMELHO, [[lado * 0.045, 0.08, 0, 0.042], [lado * 0.085, 0.15, 0, 0.036], [lado * 0.05, 0.215, 0, 0.014]], { lados: 7, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.6 });
      m.ovo(mao, 0xffc89a, [lado * 0.02, 0.055, 0.05], [0.028, 0.02, 0.01], { lados: 6, contorno: 0 });
      const dedo = criarJunta(mao, lado * -0.04, 0.075, 0);
      m.tubo(dedo, VERMELHO, [[0, 0, 0, 0.034], [lado * -0.035, 0.065, 0, 0.03], [lado * 0.005, 0.125, 0, 0.012]], { lados: 7, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.6 });
      pincas.push({ dedo, mao, lado });
    }
    return { pincas };
  },
  // Touca: a cabeça do polvo em cima da dele, com os tentáculos abraçando as bochechas
  polvo(m, { cabeca, criarJunta }) {
m.ovo(cabeca, ROSA, [0, 0.315, -0.03], [0.41, 0.335, 0.385], { lados: 16 });
    porCarinha(m, cabeca, [0, 0.35, 0.348], 0.05, 0.1);
    for (const [x, y, z, tamanho] of [[0.2, 0.54, 0.12, 0.045], [-0.12, 0.6, 0.08, 0.035], [-0.27, 0.5, -0.05, 0.04]]) m.ovo(cabeca, ROSA_CLARO, [x, y, z], [tamanho, tamanho * 0.7, tamanho * 0.6], { lados: 7, contorno: 0 });
    const balancam = [];
    const tentaculo = (pai, caminho) => m.tubo(pai, ROSA, caminho, { lados: 7, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.5 });
    for (const lado of [-1, 1]) {
      // O da bochecha: desce na frente da orelha e enrola a ponta
      tentaculo(cabeca, [[lado * 0.335, 0.17, 0.17, 0.056], [lado * 0.372, 0.03, 0.19, 0.052], [lado * 0.355, -0.12, 0.225, 0.046], [lado * 0.285, -0.225, 0.275, 0.04], [lado * 0.205, -0.262, 0.3, 0.033], [lado * 0.165, -0.232, 0.325, 0.024]]);
      for (const [x, y, z] of [[0.395, 0.03, 0.235], [0.375, -0.11, 0.27], [0.295, -0.215, 0.318]]) m.ovo(cabeca, ROSA_CLARO, [lado * x, y, z], [0.022, 0.022, 0.012], { lados: 6, contorno: 0, giro: [0, lado * 0.5, 0] });
      const atras = criarJunta(cabeca, lado * 0.27, 0.14, -0.25);
      tentaculo(atras, [[0, 0, 0, 0.056], [lado * 0.07, -0.15, -0.05, 0.05], [lado * 0.06, -0.29, -0.06, 0.042], [lado * 0.13, -0.38, -0.05, 0.032], [lado * 0.19, -0.35, -0.04, 0.02]]);
      balancam.push({ junta: atras, eixo: 'z', lado });
    }
    const doMeio = criarJunta(cabeca, 0, 0.14, -0.34);
    tentaculo(doMeio, [[0, 0, 0, 0.056], [0.02, -0.16, -0.05, 0.05], [-0.02, -0.3, -0.05, 0.042], [0.05, -0.39, -0.06, 0.032], [0.1, -0.36, -0.06, 0.02]]);
    balancam.push({ junta: doMeio, eixo: 'x', lado: 1 });
    return { balancam };
  },
  // Touquinha: o sino, com a franja de tentáculos em volta (curta na testa, para não tapar os olhos)
  aguaViva(m, { cabeca, criarJunta }) {
    m.ovo(cabeca, LILAS, [0, 0.265, -0.03], [0.42, 0.31, 0.39], { lados: 16 });
    porCarinha(m, cabeca, [0, 0.345, 0.345], 0.047, 0.092);
    for (const [x, y, z, tamanho] of [[0.16, 0.515, 0.08, 0.05], [-0.2, 0.475, 0.1, 0.038], [-0.03, 0.555, 0.02, 0.035], [0.27, 0.4, -0.12, 0.045], [-0.28, 0.38, -0.14, 0.04]]) m.ovo(cabeca, LILAS_CLARO, [x, y, z], [tamanho, tamanho * 0.6, tamanho * 0.7], { lados: 7, contorno: 0 });
    // Babadinho na beira
    for (let i = 0; i < 14; i++) {
      const volta = (i / 14) * Math.PI * 2;
      m.ovo(cabeca, LILAS_CLARO, [Math.sin(volta) * 0.425, 0.205, Math.cos(volta) * 0.39 - 0.03], [0.062, 0.04, 0.045], { lados: 7, contorno: CONTORNO_DOS_DETALHES, giro: [0, volta, 0] });
    }
    // Três cachos que balançam: os lados e atrás
    const balancam = [];
    for (const [centro, quantos, eixo, lado] of [[1.62, 3, 'z', 1], [-1.62, 3, 'z', -1], [Math.PI, 4, 'x', 1]]) {
      const [x, z] = [Math.sin(centro) * 0.4, Math.cos(centro) * 0.36 - 0.03];
      const cacho = criarJunta(cabeca, x, 0.19, z);
      for (let i = 0; i < quantos; i++) {
        const volta = centro + (i - (quantos - 1) / 2) * 0.36;
        const [px, pz] = [Math.sin(volta) * 0.415 - x, Math.cos(volta) * 0.38 - 0.03 - z];
        const comprida = eixo === 'x' ? 1 : 0.8 + (i % 2) * 0.15;
        m.tubo(cacho, i % 2 ? LILAS_CLARO : FRANJA, [[px, 0, pz, 0.032], [px * 1.02 + 0.02, -0.15 * comprida, pz * 1.02, 0.029], [px - 0.02, -0.3 * comprida, pz, 0.025], [px + 0.015, -0.42 * comprida, pz, 0.014]], { lados: 6, contorno: CONTORNO_DOS_DETALHES * 1.2 });
      }
      balancam.push({ junta: cacho, eixo, lado });
    }
    return { balancam };
  },
  // Capinha em forma de arraia (as asas abertas nas costas), com capuz de olhinhos e o rabo
  arraia(m, { cabeca, tronco, criarJunta }) {
    const beira = porCapuz(m, cabeca, AZUL_DO_MAR, [0, 0.055, -0.1], [0.43, 0.405, 0.4]);
    m.tubo(cabeca, PINTAS, comRaio(beira, 0.027), { lados: 6, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.2 });
    for (const lado of [-1, 1]) {
      m.ovo(cabeca, AZUL_DO_MAR, [lado * 0.19, 0.43, 0.06], [0.1, 0.1, 0.09], { lados: 10, contorno: CONTORNO_DOS_DETALHES * 1.6 });
      m.olho(cabeca, lado * 0.195, 0.435, 0.135, 0.056, lado * 0.2);
      m.ovo(cabeca, 0xff8fa5, [lado * 0.275, 0.315, 0.095], [0.042, 0.026, 0.018], { lados: 7, contorno: 0, giro: [-0.3, lado * 0.8, 0] });
      m.ovo(cabeca, PINTAS, [lado * 0.2, 0.3, -0.38], [0.06, 0.06, 0.02], { lados: 8, contorno: 0, giro: [0.4, Math.PI + lado * -0.5, 0] });
    }
    m.tubo(cabeca, PRETO, [[-0.05, 0.335, 0.183, 0.009], [0, 0.308, 0.21, 0.009], [0.05, 0.335, 0.183, 0.009]], { lados: 5, lado: [0, 0, 1], contorno: 0 });
    // As asas: fatias em meia-lua, mais largas no meio (o losango da arraia visto de trás)
    const fatia = (y, largura, fundo, abertura) => {
      const pontos = [];
      const LADOS = 10;
      for (const [grossura, sentido] of [[0, 1], [0.03, -1]]) {
        for (let i = 0; i <= LADOS; i++) {
          const angulo = Math.PI + sentido * (i / LADOS - 0.5) * 2 * abertura;
          pontos.push([Math.sin(angulo) * (largura - grossura), Math.cos(angulo) * (fundo - grossura)]);
        }
      }
      return { y, pontos };
    };
    m.aneis(tronco, AZUL_DO_MAR, [fatia(-0.3, 0.12, 0.36, 0.9), fatia(-0.2, 0.31, 0.37, 1), fatia(-0.075, 0.52, 0.36, 1.15), fatia(-0.02, 0.55, 0.33, 1.2), fatia(0.07, 0.4, 0.29, 1.35), fatia(0.17, 0.27, 0.24, 1.6), fatia(0.27, 0.18, 0.18, 1.9)], [0, 0, 0], CONTORNO_DO_CORPO);
    for (const [x, y, z, tamanho] of [[0.16, -0.02, -0.335, 0.05], [-0.18, -0.06, -0.345, 0.042], [0.02, 0.08, -0.29, 0.038], [-0.05, -0.17, -0.375, 0.038], [0.32, -0.05, -0.27, 0.036], [-0.34, -0.02, -0.25, 0.034]]) m.ovo(tronco, PINTAS, [x, y, z], [tamanho, tamanho, 0.018], { lados: 8, contorno: 0, giro: [0, Math.atan2(x, z), 0] });
    // O laço na frente
    m.ovo(tronco, PINTAS, [0, 0.185, 0.165], [0.045, 0.045, 0.03], { lados: 8, contorno: CONTORNO_DOS_DETALHES });
    for (const lado of [-1, 1]) m.ovo(tronco, PINTAS, [lado * 0.07, 0.185, 0.15], [0.055, 0.04, 0.022], { lados: 8, contorno: CONTORNO_DOS_DETALHES, giro: [0, 0, lado * 0.35] });
    const rabo = criarJunta(tronco, 0, -0.27, -0.33);
    m.tubo(rabo, AZUL_DO_MAR, [[0, 0, 0, 0.04], [0, -0.05, -0.14, 0.032], [0, -0.03, -0.29, 0.025], [0, 0.05, -0.42, 0.016], [0, 0.13, -0.5, 0.008]], { lados: 6, contorno: CONTORNO_DOS_DETALHES * 1.3 });
    return { balancam: [{ junta: rabo, eixo: 'y', lado: 2 }] };
  },
};
// Todas cobrem o topete (na tiara do caranguejo, o topete novo atravessava o bichinho: versão 1.0.74)
export const roupaDeBichoCobreOTopete = (id) => Boolean(MONTAGENS[id]);
// Os lugares do guarda-roupa (roupas.js) que cada um ocupa: a peça de lá some enquanto isso
export const LUGARES_QUE_OCUPA = {
  peixe: ['cabeca'], caranguejo: ['cabeca'], polvo: ['cabeca'], aguaViva: ['cabeca'], arraia: ['cabeca', 'corpo'],
};

// A mesma roupa em tons de dourado (o bicho raro, versão 1.0.73). As bochechas e os olhos ficam
const BOCHECHAS = [0xff7f98, 0xff8fa5];
function criarMontadorDourado(montador) {
  const dourado = { ...montador };
  for (const peca of ['ovo', 'tubo', 'aneis']) dourado[peca] = (pai, cor, ...resto) => montador[peca](pai, BOCHECHAS.includes(cor) ? cor : dourarCor(cor), ...resto);
  return dourado;
}

// criarJunta(pai, x, y, z): uma junta do corpo que não é achatada (personagem.js)
export function montarRoupaDeBicho(id, { cabeca, tronco }, criarJunta, opcoes) {
  if (!MONTAGENS[id]) return null;
  const grupos = [criarJunta(cabeca, 0, 0, 0)];
  if (id === 'arraia') grupos.push(criarJunta(tronco, 0, 0, 0));
  const montador = criarMontador('bicho-' + id, opcoes, true);
  const { pincas = [], balancam = [] } = MONTAGENS[id](opcoes.roupaDourada ? criarMontadorDourado(montador) : montador, { cabeca: grupos[0], tronco: grupos[1], criarJunta });
  return { id, grupos, pincas, balancam, tempo: 0 };
}

// A cada quadro. tamanho: 0 a 1 (aparecendo no "puf"; passa um pouco de 1 e volta)
export function animarRoupaDeBicho(roupa, segundos, tamanho = 1) {
  if (!roupa) return;
  roupa.tempo += segundos;
  for (const grupo of roupa.grupos) {
    grupo.visible = tamanho > 0.01;
    grupo.scale.setScalar(Math.max(0.01, tamanho));
  }
  // Dois beliscões rápidos e uma pausa
  const beliscao = Math.max(0, Math.sin(roupa.tempo * BELISCOES_POR_SEGUNDO * Math.PI * 4)) * (Math.sin(roupa.tempo * BELISCOES_POR_SEGUNDO * Math.PI) > -0.2 ? 1 : 0);
  for (const { dedo, mao, lado } of roupa.pincas) {
    dedo.rotation.z = lado * ABERTURA_DA_PINCA * (1 - beliscao);
    mao.rotation.z = lado * (-0.3 + Math.sin(roupa.tempo * 3 + lado) * 0.1);
  }
  for (let i = 0; i < roupa.balancam.length; i++) {
    const { junta, eixo, lado } = roupa.balancam[i];
    junta.rotation[eixo] = Math.sin(roupa.tempo * 3.2 + i * 1.3) * BALANCO * lado;
  }
}
