// Os modelos das roupinhas (versão 1.0.54, roupas.js), feitos com o kit das formas fofas e presos nas juntas
// do macaquinho (personagem.js): o chapéu balança com a cabeça, a manga com o braço. São montados antes
// de juntar as peças paradas, então cada cor vira um desenho só. Segue o MODELAGEM.md.
import { anelRedondo } from './geometriaFacetada.js';
import { criarJunta, CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarMontador, BRANCO, PRETO } from './montadorFofo.js';

const OURO = 0xffc928;
const VERMELHO = 0xe8433a;
const PALHA = 0xf2cf72;
const FOLHA = 0x4fae3c;
const AMARELO = 0xffd93b;
const CORES_DAS_FLORES = [0xff6fa8, BRANCO, 0xffa02e];

// Um ponto em volta de um oval deitado; angulo 0: a frente
const pontoEmVolta = (angulo, largura, fundo) => [Math.sin(angulo) * largura, Math.cos(angulo) * fundo];
// Volta inteira de tubo. altura(angulo): sobe ou desce em cada lado
function darVolta(m, pai, cor, altura, largura, fundo, raio, { voltas = 18, contorno = CONTORNO_DOS_DETALHES, lados = 6 } = {}) {
  const caminho = [];
  for (let i = 0; i <= voltas; i++) {
    const angulo = (i / voltas) * Math.PI * 2;
    const [x, z] = pontoEmVolta(angulo, largura, fundo);
    caminho.push([x, altura(angulo), z, raio]);
  }
  m.tubo(pai, cor, caminho, { lados, lado: [0, 1, 0], contorno });
}
// Flor gordinha: uma bolinha achatada de cada cor e o miolo, virada para fora
function porFlor(m, pai, cor, [x, y, z], tamanho, giro) {
  for (let i = 0; i < 5; i++) {
    const volta = (i / 5) * Math.PI * 2;
    const [lado, cima] = [Math.sin(volta) * tamanho * 0.62, Math.cos(volta) * tamanho * 0.62];
    m.ovo(pai, cor, [x + lado * Math.cos(giro), y + cima, z - lado * Math.sin(giro)], [tamanho * 0.5, tamanho * 0.5, tamanho * 0.3], { lados: 6, contorno: 0.006, giro: [0, giro, 0] });
  }
  m.ovo(pai, cor === BRANCO ? OURO : BRANCO, [x + Math.sin(giro) * tamanho * 0.25, y, z + Math.cos(giro) * tamanho * 0.25], [tamanho * 0.32, tamanho * 0.32, tamanho * 0.2], { lados: 6, contorno: 0, giro: [0, giro, 0] });
}
// O chapéu fica um pouco para trás, para não tapar os olhos
function criarApoioDoChapeu(cabeca, giro) {
  const apoio = criarJunta(0, 0, 0);
  apoio.rotation.x = giro;
  cabeca.add(apoio);
  return apoio;
}
const anel = (y, largura, fundo, luz) => ({ y, luz, pontos: anelRedondo(14, largura, fundo) });

// cabeca, tronco, ombros: as juntas do corpo
const MONTAGENS = {
  chapeuDePalha(m, { cabeca }) {
    const chapeu = criarApoioDoChapeu(cabeca, -0.16);
    const SUBIDA = [0, 0.03, 0]; // a aba fica acima das orelhas
    m.aneis(chapeu, PALHA, [anel(0.185, 0.3, 0.28, 0.85), anel(0.175, 0.6, 0.57, 0.85), anel(0.2, 0.6, 0.57), anel(0.235, 0.34, 0.31), anel(0.4, 0.3, 0.27), anel(0.455, 0.2, 0.18, 1.08)], SUBIDA);
    m.aneis(chapeu, VERMELHO, [anel(0.235, 0.35, 0.32), anel(0.3, 0.337, 0.307)], SUBIDA, 0);
  },
  chapeuDePirata(m, { cabeca }) {
    const chapeu = criarApoioDoChapeu(cabeca, -0.14);
    const COR = 0x3a3350;
    m.aneis(chapeu, COR, [anel(0.17, 0.33, 0.3), anel(0.36, 0.28, 0.25), anel(0.43, 0.17, 0.15)]);
    // As duas abas viradas para cima, com a beirada dourada
    for (const lado of [1, -1]) {
      m.ovo(chapeu, OURO, [0, 0.29, lado * 0.27], [0.5, 0.19, 0.045], { lados: 12, giro: [lado * -0.12, 0, 0] });
      m.ovo(chapeu, COR, [0, 0.27, lado * 0.285], [0.49, 0.18, 0.05], { lados: 12, contorno: 0, giro: [lado * -0.12, 0, 0] });
    }
    // Um coco com cara de caveira
    m.ovo(chapeu, BRANCO, [0, 0.31, 0.335], [0.085, 0.075, 0.03], { lados: 9, contorno: 0 });
    m.ovo(chapeu, BRANCO, [0, 0.245, 0.335], [0.05, 0.035, 0.025], { lados: 7, contorno: 0 });
    for (const lado of [-1, 1]) m.ovo(chapeu, COR, [lado * 0.034, 0.305, 0.36], [0.02, 0.024, 0.012], { lados: 6, contorno: 0 });
  },
  coroaDeFlores(m, { cabeca }) {
    const coroa = criarApoioDoChapeu(cabeca, -0.18);
    darVolta(m, coroa, FOLHA, () => 0.21, 0.31, 0.285, 0.03);
    for (let i = 0; i < 10; i++) {
      const angulo = (i / 10) * Math.PI * 2;
      const [x, z] = pontoEmVolta(angulo, 0.325, 0.3);
      porFlor(m, coroa, CORES_DAS_FLORES[i % 3 === 0 ? 0 : i % 3], [x, 0.22, z], i % 2 ? 0.07 : 0.088, angulo);
    }
  },
  bone(m, { cabeca }) {
    const bone = criarApoioDoChapeu(cabeca, -0.14);
    m.aneis(bone, 0x2f9be0, [anel(0.13, 0.375, 0.335), anel(0.25, 0.325, 0.29), anel(0.35, 0.225, 0.2), anel(0.41, 0.09, 0.08, 1.08)]);
    m.ovo(bone, VERMELHO, [0, 0.15, 0.42], [0.24, 0.028, 0.2], { lados: 12, giro: [0.12, 0, 0] });
    m.ovo(bone, VERMELHO, [0, 0.42, 0], [0.04, 0.028, 0.04], { lados: 7, contorno: CONTORNO_DOS_DETALHES });
    // A estrela da frente é uma banana sorrindo
    m.tubo(bone, AMARELO, [[-0.075, 0.275, 0.3, 0.012], [-0.04, 0.232, 0.325, 0.026], [0.04, 0.232, 0.325, 0.026], [0.075, 0.275, 0.3, 0.012]], { lados: 6, lado: [0, 0, 1], contorno: 0.007 });
  },
  // Só na ilha do vendedor (versão 1.0.59): uma concha de leque aberta, com uma pérola
  chapeuDeConcha(m, { cabeca }) {
    const chapeu = criarApoioDoChapeu(cabeca, -0.16);
    m.aneis(chapeu, 0xffe3ec, [anel(0.17, 0.33, 0.3), anel(0.3, 0.32, 0.29), anel(0.42, 0.24, 0.21), anel(0.47, 0.1, 0.09)]);
    for (let i = 0; i < 7; i++) {
      const angulo = (i / 6 - 0.5) * 2;
      m.ovo(chapeu, i % 2 ? 0xffe3ec : 0xff8fb5, [Math.sin(angulo) * 0.24, 0.3 + Math.cos(angulo) * 0.24, 0.12], [0.075, 0.25, 0.07], { lados: 9, giro: [-0.12, 0, -angulo] });
    }
    m.ovo(chapeu, BRANCO, [0, 0.3, 0.27], [0.08, 0.08, 0.08], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.4 });
  },
  coroaDeRei(m, { cabeca }) {
    const coroa = criarApoioDoChapeu(cabeca, -0.14);
    m.aneis(coroa, OURO, [anel(0.2, 0.3, 0.27), anel(0.22, 0.315, 0.285), anel(0.33, 0.325, 0.295), anel(0.34, 0.3, 0.27)]);
    for (let i = 0; i < 7; i++) {
      const angulo = (i / 7) * Math.PI * 2;
      const [x, z] = pontoEmVolta(angulo, 0.305, 0.275);
      m.aneis(coroa, OURO, [{ y: 0, pontos: anelRedondo(6, 0.085, 0.085) }, { y: 0.13, pontos: anelRedondo(6, 0.022, 0.022) }], [x, 0.325, z], CONTORNO_DOS_DETALHES * 1.4);
      m.ovo(coroa, BRANCO, [x, 0.47, z], [0.034, 0.034, 0.034], { lados: 7, contorno: CONTORNO_DOS_DETALHES }); // uma pérola em cada ponta
      const [fora, frente] = pontoEmVolta(angulo, 0.325, 0.295);
      m.ovo(coroa, [VERMELHO, 0x2f9be0][i % 2], [fora, 0.275, frente], [0.034, 0.034, 0.018], { lados: 7, contorno: 0.006, giro: [0, angulo, 0] });
    }
  },

  tapaOlho(m, { cabeca }) {
    // O elástico: em volta da cabeça, mais alto de um lado
    darVolta(m, cabeca, PRETO, (angulo) => 0.06 + Math.sin(angulo + 0.9) * -0.11, 0.398, 0.352, 0.014, { contorno: 0, lados: 5 });
    m.ovo(cabeca, PRETO, [0.155, -0.045, 0.335], [0.118, 0.115, 0.035], { lados: 10, contorno: 0, giro: [0, 0.36, 0] });
    m.ovo(cabeca, 0x5b4a68, [0.135, 0.005, 0.366], [0.04, 0.02, 0.01], { lados: 7, contorno: 0, giro: [0, 0.36, 0.4] });
  },
  oculosEscuros(m, { cabeca }) {
    for (const lado of [-1, 1]) {
      m.ovo(cabeca, 0xff5fa2, [lado * 0.16, -0.045, 0.342], [0.142, 0.125, 0.03], { lados: 12, giro: [0, lado * 0.34, 0], contorno: CONTORNO_DOS_DETALHES });
      m.ovo(cabeca, 0x2a2440, [lado * 0.164, -0.045, 0.358], [0.112, 0.097, 0.03], { lados: 12, contorno: 0, giro: [0, lado * 0.34, 0] });
      m.ovo(cabeca, 0x9fd8ff, [lado * 0.164 - 0.04, -0.008, 0.392 - (lado > 0 ? 0 : 0.012)], [0.016, 0.036, 0.008], { lados: 6, contorno: 0, giro: [0, lado * 0.34, -0.5] });
      m.tubo(cabeca, 0xff5fa2, [[lado * 0.285, -0.03, 0.3, 0.02], [lado * 0.385, -0.01, 0.14, 0.018], [lado * 0.4, 0, 0.02, 0.016]], { contorno: CONTORNO_DOS_DETALHES });
    }
    m.tubo(cabeca, 0xff5fa2, [[-0.05, -0.02, 0.372, 0.018], [0, -0.005, 0.38, 0.018], [0.05, -0.02, 0.372, 0.018]], { contorno: CONTORNO_DOS_DETALHES });
  },
  mascaraDeMergulho(m, { cabeca }) {
    const AZUL = 0x1fb6d8;
    // A moldura em volta dos dois olhos, curvada como o rosto. O vidro não aparece: o olhar continua à vista
    const caminho = [];
    for (let i = 0; i <= 20; i++) {
      const angulo = (i / 20) * Math.PI * 2;
      const quadrado = (valor) => Math.sign(valor) * Math.abs(valor) ** 0.6;
      const [x, y] = [quadrado(Math.sin(angulo)) * 0.29, -0.035 + quadrado(Math.cos(angulo)) * 0.125];
      // Embaixo ela passa por cima do focinho, que é mais para a frente (versão 1.0.74)
      caminho.push([x, y, 0.395 - x * x * 1.5 + Math.max(0, -0.1 - y) * Math.max(0, 1 - Math.abs(x) * 4) * 1.2, 0.026]);
    }
    m.tubo(cabeca, AZUL, caminho, { lados: 6, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES });
    for (const lado of [-1, 1]) m.tubo(cabeca, 0x33405a, [[lado * 0.29, -0.02, 0.27, 0.024], [lado * 0.4, 0.06, 0.08, 0.024], [lado * 0.355, 0.09, -0.185, 0.024], [lado * 0.2, 0.09, -0.32, 0.024], [0, 0.09, -0.355, 0.024]], { contorno: 0 });
    // O tubo de respirar, de um lado
    m.tubo(cabeca, 0xff8a2e, [[0.2, -0.21, 0.32, 0.028], [0.34, -0.2, 0.25, 0.028], [0.42, 0.02, 0.17, 0.028], [0.43, 0.3, 0.1, 0.028], [0.4, 0.46, 0.06, 0.028]], { lados: 7, contorno: CONTORNO_DOS_DETALHES });
    m.tubo(cabeca, BRANCO, [[0.415, 0.38, 0.08, 0.032], [0.405, 0.44, 0.066, 0.032]], { lados: 7, contorno: 0 });
  },

  colarDeFlores(m, { tronco }) {
    for (let i = 0; i < 12; i++) {
      const angulo = (i / 12) * Math.PI * 2;
      const [x, z] = pontoEmVolta(angulo, 0.205, 0.2);
      porFlor(m, tronco, CORES_DAS_FLORES[i % 3], [x, 0.215 - Math.max(0, Math.cos(angulo)) * 0.07, z], 0.07, angulo);
    }
  },
  camisaFlorida(m, { tronco, ombros }) {
    const COR = 0x18a6a0;
    m.aneis(tronco, COR, [anel(-0.105, 0.225, 0.225), anel(-0.03, 0.25, 0.246), anel(0.08, 0.244, 0.238), anel(0.19, 0.205, 0.19), anel(0.265, 0.13, 0.12)]);
    for (const [angulo, y, cor] of [[0.45, 0.1, 0], [-0.5, -0.02, 2], [0.25, -0.045, 1], [-0.3, 0.13, 1], [1.5, 0.02, 2], [-1.6, 0.05, 0], [2.5, 0.09, 1], [-2.5, -0.02, 0], [3.1, 0.12, 2]]) {
      const [x, z] = pontoEmVolta(angulo, y > 0.08 ? 0.236 : 0.25, y > 0.08 ? 0.228 : 0.246);
      porFlor(m, tronco, CORES_DAS_FLORES[cor], [x, y, z], 0.05, angulo);
    }
    ombros.forEach((ombro) => {
      criarMontador('roupa-manga', m.opcoes).aneis(ombro, COR, [
        { y: -0.115, pontos: anelRedondo(9, 0.086, 0.086) }, { y: -0.02, pontos: anelRedondo(9, 0.078, 0.078) }, { y: 0.045, pontos: anelRedondo(9, 0.05, 0.05), luz: 1.05 },
      ], [0, 0, 0], CONTORNO_DOS_DETALHES * 1.3);
    });
  },
  capa(m, { tronco }) {
    // Cada fatia é uma meia-lua: o lado de fora e o de dentro do pano
    const fatia = (y, largura, fundo, abertura) => {
      const pontos = [];
      const LADOS = 8;
      for (const [grossura, sentido] of [[0, 1], [0.025, -1]]) {
        for (let i = 0; i <= LADOS; i++) {
          const angulo = Math.PI + sentido * (i / LADOS - 0.5) * 2 * abertura;
          pontos.push(pontoEmVolta(angulo, largura - grossura, fundo - grossura));
        }
      }
      return { y, pontos };
    };
    m.aneis(tronco, VERMELHO, [fatia(-0.07, 0.36, 0.4, 0.95), fatia(0.03, 0.31, 0.32, 1.1), fatia(0.14, 0.26, 0.25, 1.35), fatia(0.26, 0.17, 0.17, 1.75)], [0, 0, 0], CONTORNO_DOS_DETALHES * 1.4);
    darVolta(m, tronco, VERMELHO, (angulo) => 0.235 - Math.max(0, Math.cos(angulo)) * 0.03, 0.175, 0.185, 0.032);
    m.ovo(tronco, OURO, [0, 0.195, 0.21], [0.05, 0.05, 0.025], { lados: 9, contorno: CONTORNO_DOS_DETALHES });
  },
  // Só na ilha do vendedor: a concha em caracol nas costas, como a dele, presa por alças
  cascoDeCaracol(m, { tronco }) {
    for (const [cor, lugar, tamanho] of [
      [0xf6d3a8, [0, 0.06, -0.33], [0.29, 0.27, 0.21]], [0xf2a0a8, [0.08, 0.27, -0.4], [0.2, 0.15, 0.17]],
      [0xf6d3a8, [0.15, 0.41, -0.45], [0.13, 0.1, 0.12]], [0xf2a0a8, [0.2, 0.5, -0.49], [0.07, 0.07, 0.07]],
    ]) m.ovo(tronco, cor, lugar, tamanho, { giro: [-0.3, 0, -0.35] });
    for (const lado of [-1, 1]) m.tubo(tronco, 0x9a5a2c, [[lado * 0.15, 0.2, -0.16, 0.026], [lado * 0.15, 0.25, 0.06, 0.026], [lado * 0.16, 0.12, 0.225, 0.026], [lado * 0.2, -0.04, 0.17, 0.026], [lado * 0.22, -0.06, -0.12, 0.026]], { lados: 5, contorno: CONTORNO_DOS_DETALHES });
  },
  boiaDePatinho(m, { tronco }) {
    const ALTURA_DA_BOIA = -0.075;
    darVolta(m, tronco, AMARELO, () => ALTURA_DA_BOIA, 0.285, 0.275, 0.085, { voltas: 20, lados: 9, contorno: 0.016 });
    m.ovo(tronco, AMARELO, [0, 0.03, 0.4], [0.1, 0.095, 0.095], { lados: 10, contorno: 0.016 });
    m.ovo(tronco, 0xff8a2e, [0, 0.015, 0.505], [0.052, 0.022, 0.045], { lados: 8, contorno: CONTORNO_DOS_DETALHES });
    for (const lado of [-1, 1]) m.olho(tronco, lado * 0.05, 0.055, 0.477, 0.02, lado * 0.4);
    m.ovo(tronco, AMARELO, [0, 0, -0.36], [0.06, 0.035, 0.07], { lados: 8, contorno: CONTORNO_DOS_DETALHES, giro: [0.7, 0, 0] });
  },
};
// Estes tapam o topete
const COBREM_O_TOPETE = ['chapeuDePalha', 'chapeuDePirata', 'bone', 'chapeuDeConcha'];
export const roupaCobreOTopete = (roupas) => roupas.some((id) => COBREM_O_TOPETE.includes(id));

// roupas: ids de roupas.js; juntas: { cabeca, tronco, ombros }
export function porRoupas(roupas, juntas, opcoes) {
  for (const id of roupas) {
    const montador = criarMontador('roupa-' + id, opcoes);
    montador.opcoes = opcoes;
    MONTAGENS[id]?.(montador, juntas);
  }
}

// O baú de roupas do quarto: a tampa aberta, com um chapéu e panos para fora
export function montarBauDeRoupas(pai, opcoes) {
  const m = criarMontador('bau-de-roupas', opcoes);
  const bau = criarJunta(0, 0, 0);
  const MADEIRA = 0x9a5a2c;
  const caixa = (y, largura, fundo) => ({ y, pontos: [[-largura, fundo], [largura, fundo], [largura, -fundo], [-largura, -fundo]] });
  m.aneis(bau, MADEIRA, [caixa(0, 0.42, 0.28), caixa(0.42, 0.46, 0.31)]);
  for (const x of [-0.3, 0.3]) m.aneis(bau, OURO, [caixa(0.01, 0.04, 0.295), caixa(0.43, 0.04, 0.325)], [x, 0, 0], 0);
  m.ovo(bau, OURO, [0, 0.33, 0.31], [0.06, 0.07, 0.03], { lados: 8, contorno: CONTORNO_DOS_DETALHES });
  // A tampa, em pé atrás
  const tampa = criarJunta(0, 0.44, -0.29);
  tampa.rotation.x = -0.35;
  m.aneis(tampa, MADEIRA, [caixa(0, 0.46, 0.07), caixa(0.4, 0.44, 0.05), caixa(0.48, 0.34, 0.03)]);
  bau.add(tampa);
  m.ovo(bau, 0x18a6a0, [-0.2, 0.44, 0.02], [0.2, 0.12, 0.2], { lados: 9 });
  m.ovo(bau, 0xff5fa2, [0.16, 0.43, 0.08], [0.2, 0.1, 0.18], { lados: 9 });
  m.ovo(bau, 0xff5fa2, [0.22, 0.36, 0.33], [0.11, 0.13, 0.03], { lados: 8 });
  m.ovo(bau, PALHA, [0.05, 0.55, -0.06], [0.26, 0.03, 0.22], { lados: 12, giro: [0.35, 0, 0.12] });
  m.ovo(bau, PALHA, [0.04, 0.6, -0.04], [0.14, 0.1, 0.13], { lados: 10, giro: [0.35, 0, 0.12] });
  pai.add(bau);
  return bau;
}
