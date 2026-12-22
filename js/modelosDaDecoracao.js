// Modelos da decoração de casa (versão 1.0.46, etapa R10; MODELAGEM.md): contorno preto, toon de 2
// tons e poucos lados. Cada enfeite vira poucas peças (uma por cor): as repetidas são juntadas.
// Cada um só é feito na primeira vez que aparece (hub vazio não paga nada).
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, criarJunta, montarPersonagem, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { criarMontador, achatarLugares } from './montadorFofo.js';
import { juntarPecasParadas } from './juntarPecas.js';

const VERDE = 0x4faa3c;
const VERDE_ESCURO = 0x2f7f35;
const MADEIRA = 0xa8743e;
const MADEIRA_ESCURA = 0x7a4a26;
const CORDA = 0xe8d8a8;
const AREIA = 0xf0cf8a;
const PEDRA = 0xb9b4a8;
const OURO = 0xffc632;
const VERMELHO = 0xe8483c;
const BRANCO = 0xfff8ea;
const AGUA = 0x5cc8f0;
const SEM_RECUO = [0, 0, 0]; // folha sem contorno, igual dos dois lados

// Onde cada lugar fica, em volta do meio da ilha (o telhado e o jardim, em volta da cabana)
const LUGAR_DA_PRAIA = [-2.4, 0, -3.2];
const LUGAR_DA_PRACA = [-18, 0, -2.6];
const PES_DO_VARAL = [[-2.5, -8.4], [2.9, -8.7]]; // dos dois lados da entrada da passagem
const ALTURA_DO_VARAL = 2.5;

// solido: { raio, x, z } em volta do lugar. Só bloqueiam (terreno.js)
const SOLIDOS = {
  guardaSol: [{ x: 0, z: 0, raio: 0.25 }, { x: -0.9, z: 0.45, raio: 0.5 }],
  casteloDeAreia: [{ x: 0, z: 0, raio: 0.9 }],
  barquinho: [{ x: 0.8, z: 0.1, raio: 0.85 }],
  fogueira: [{ x: 0, z: 0, raio: 0.6 }],
  fonte: [{ x: 0, z: 0, raio: 1 }],
  estatua: [{ x: 0, z: 0, raio: 0.65 }],
};

// ---------- Telhados (em volta da ponta da parede da cabana) ----------

// Fileiras de telhas: saias que se encaixam, cada uma saindo por cima da de baixo
function criarFileirasDoTelhado(montador, grupo, cores, pontas, recorte) {
  const FILEIRAS = 4;
  for (let i = 0; i < FILEIRAS; i++) {
    const deBaixo = 1.92 * (1 - i / (FILEIRAS + 0.35));
    const deCima = 1.92 * (1 - (i + 1.1) / (FILEIRAS + 0.35));
    const recortar = (raio) => anelRedondo(pontas, raio, raio).map(([x, z], k) => (k % 2 ? [x, z] : [x * recorte, z * recorte]));
    montador.aneis(grupo, cores[i % cores.length], [
      { y: i * 0.38, pontos: recortar(deBaixo) }, { y: i * 0.38 + 0.12, pontos: recortar(deBaixo * 0.97) }, { y: i * 0.38 + 0.44, pontos: anelRedondo(pontas, Math.max(0.12, deCima), Math.max(0.12, deCima)) },
    ]);
  }
}
function montarTelhadoDeConchas(m, grupo) {
  criarFileirasDoTelhado(m, grupo, [0xffb3a6, 0xffe3cf], 18, 0.88);
  // Um caracol na ponta
  [[0, 1.66, 0.24], [0.03, 1.86, 0.18], [0.01, 2.02, 0.12], [0.03, 2.14, 0.06]].forEach(([x, y, raio], i) => m.ovo(grupo, i % 2 ? BRANCO : 0xff8f86, [x, y, 0], [raio, raio * 0.7, raio], { lados: 8 }));
  // Vieiras grandes em cima da porta e dos lados
  for (const angulo of [-0.9, 0, 0.9]) {
    const vieira = criarJunta(Math.sin(angulo) * 1.72, 0.36, Math.cos(angulo) * 1.72);
    vieira.rotation.set(-0.62, angulo, 0, 'YXZ');
    m.folha(vieira, 0xfff1dc, [[-0.08, -0.24, 0], [0.08, -0.24, 0], [0.3, 0.05, 0], [0.22, 0.2, 0], [0.09, 0.29, 0.02], [-0.09, 0.29, 0.02], [-0.22, 0.2, 0], [-0.3, 0.05, 0]], 1.16);
    for (const torto of [-0.55, 0, 0.55]) m.tubo(vieira, 0xff8f86, [[Math.sin(torto) * 0.05, -0.18, 0.01, 0.014], [Math.sin(torto) * 0.32, Math.cos(torto) * 0.24 - 0.02, 0.02, 0.02]], { lados: 4, contorno: 0 });
    grupo.add(vieira);
  }
}
function montarTelhadoAzul(m, grupo) {
  criarFileirasDoTelhado(m, grupo, [0x2f74c8, 0x4b9fe8], 16, 0.93);
  m.ovo(grupo, OURO, [0, 1.76, 0], [0.17, 0.17, 0.17], { lados: 8 });
  m.tubo(grupo, OURO, [[0, 1.9, 0, 0.05], [0, 2.2, 0, 0.015]], { lados: 5 });
}

// ---------- Jardim (em volta da cabana, deixando a porta livre; a porta é +z) ----------

const CANTEIRO = [[-2.0, 1.82], [-1.55, 1.95], [-1.15, 1.75], [-0.75, 1.92], [-0.42, 1.7], [0.42, 1.7], [0.75, 1.92], [1.15, 1.75], [1.55, 1.95], [2.0, 1.82]]; // [ângulo, distância]
// Estrela de pétalas, deitada em "papel" (z = 0)
const criarPetalas = (quantidade, raio, dentro) => Array.from({ length: quantidade * 2 }, (_, i) => {
  const angulo = (i / (quantidade * 2)) * Math.PI * 2;
  return [Math.sin(angulo) * (i % 2 ? dentro : raio), Math.cos(angulo) * (i % 2 ? dentro : raio), 0];
});
function plantar(m, grupo, lista, montarPlanta) {
  lista.forEach(([angulo, distancia], i) => {
    const pe = criarJunta(Math.sin(angulo) * distancia, 0, Math.cos(angulo) * distancia);
    pe.rotation.y = angulo * 0.5;
    montarPlanta(pe, i);
    grupo.add(pe);
  });
}
function criarFlor(m, pe, altura, raio, petalas, cor, corDoMiolo, inclinacao) {
  m.tubo(pe, VERDE_ESCURO, [[0, 0, 0, 0.03], [0.03, altura * 0.55, 0.02, 0.026], [0, altura, 0.02, 0.022]], { lados: 5 });
  for (const lado of [-1, 1]) m.folha(pe, VERDE, [[0, altura * 0.18, 0.01], [lado * 0.12, altura * 0.42, 0.05], [lado * 0.26, altura * 0.4, 0.08], [lado * 0.12, altura * 0.24, 0.06]], 1.14);
  const cabeca = criarJunta(0, altura, 0.05);
  cabeca.rotation.x = inclinacao;
  m.folha(cabeca, cor, criarPetalas(petalas, raio, raio * 0.58), 1.17);
  m.ovo(cabeca, corDoMiolo, [0, 0, 0.02], [raio * 0.42, raio * 0.42, raio * 0.24], { lados: 7, contorno: 0 });
  pe.add(cabeca);
}
function montarFlores(m, grupo) {
  const CORES = [0xff7fb0, 0xffd84a, 0xb487f0, BRANCO, 0xff6a5a];
  plantar(m, grupo, CANTEIRO, (pe, i) => {
    criarFlor(m, pe, 0.42 + (i % 3) * 0.08, 0.2, 5, CORES[i % 5], CORES[i % 5] === 0xffd84a ? 0xc87820 : 0xffd84a, -0.75);
    const vizinha = criarJunta(0.24, 0, 0.16);
    criarFlor(m, vizinha, 0.28 + (i % 2) * 0.08, 0.15, 5, CORES[(i + 2) % 5], CORES[(i + 2) % 5] === 0xffd84a ? 0xc87820 : 0xffd84a, -0.75);
    pe.add(vizinha);
  });
}
function montarAbacaxis(m, grupo) {
  plantar(m, grupo, CANTEIRO.filter((_, i) => i % 3 !== 2), (pe, i) => {
    const tamanho = 0.9 + (i % 3) * 0.12;
    pe.scale.setScalar(tamanho);
    m.aneis(pe, 0xf2a22e, [{ y: 0.12, pontos: anelRedondo(8, 0.14, 0.14) }, { y: 0.24, pontos: anelRedondo(8, 0.21, 0.21) }, { y: 0.42, pontos: anelRedondo(8, 0.21, 0.21) }, { y: 0.58, pontos: anelRedondo(8, 0.13, 0.13) }], [0, 0, 0], CONTORNO_DO_CORPO);
    // Os gomos: riscos cruzados
    for (let k = 0; k < 3; k++) {
      for (const sentido of [-1, 1]) {
        m.tubo(pe, 0xa8641a, [0.16, 0.36, 0.56].map((y, j) => {
          const volta = (k / 3) * Math.PI * 2 + sentido * j * 0.7;
          const raio = [0.175, 0.225, 0.155][j];
          return [Math.sin(volta) * raio, y, Math.cos(volta) * raio, 0.012];
        }), { lados: 3, contorno: 0 });
      }
    }
    // Coroa em cima e folhas no pé
    for (let k = 0; k < 6; k++) {
      const volta = (k / 6) * Math.PI * 2;
      const [lado, frente] = [Math.sin(volta), Math.cos(volta)];
      const fora = k % 2 ? 0.2 : 0.1;
      m.tubo(pe, VERDE, [[lado * 0.05, 0.56, frente * 0.05, 0.045], [lado * fora * 0.7, 0.74, frente * fora * 0.7, 0.035], [lado * fora * 1.5, 0.86, frente * fora * 1.5, 0.006]], { lados: 4 });
      if (k % 2) m.tubo(pe, VERDE_ESCURO, [[lado * 0.08, 0.02, frente * 0.08, 0.05], [lado * 0.28, 0.2, frente * 0.28, 0.035], [lado * 0.42, 0.14, frente * 0.42, 0.006]], { lados: 4 });
    }
  });
}
function montarGirassois(m, grupo) {
  plantar(m, grupo, CANTEIRO.filter((_, i) => i % 3 !== 1), (pe, i) => criarFlor(m, pe, 0.95 + (i % 3) * 0.16, 0.3, 11, 0xffcb1f, 0x6a3c1a, -0.35));
}

// ---------- Varal (na entrada da passagem, alto: passa-se por baixo) ----------

function criarCordas(m, grupo) {
  for (const [x, z] of PES_DO_VARAL) {
    m.tubo(grupo, MADEIRA, [[x, 0, z, 0.09], [x + 0.03, ALTURA_DO_VARAL * 0.5, z, 0.08], [x, ALTURA_DO_VARAL + 0.12, z, 0.07]], { lados: 6, contorno: CONTORNO_DO_CORPO });
    m.ovo(grupo, OURO, [x, ALTURA_DO_VARAL + 0.24, z], [0.11, 0.11, 0.11], { lados: 7 });
  }
  const pontas = PES_DO_VARAL.map(([x, z]) => [x, ALTURA_DO_VARAL, z]);
  // [de onde, até onde, quantos enfeites, quanto a corda barriga]
  const cordas = [[pontas[0], pontas[1], 9, 0.45]];
  const lugares = [];
  for (const [comeco, fim, quantidade, barriga] of cordas) {
    const pontoDaCorda = (fracao) => [0, 1, 2].map((eixo) => comeco[eixo] + (fim[eixo] - comeco[eixo]) * fracao - (eixo === 1 ? Math.sin(fracao * Math.PI) * barriga : 0));
    m.tubo(grupo, CORDA, Array.from({ length: 9 }, (_, i) => [...pontoDaCorda(i / 8), 0.02]), { lados: 4, lado: [0, 1, 0] });
    const giro = Math.atan2(-(fim[2] - comeco[2]), fim[0] - comeco[0]); // para o enfeite ficar ao longo da corda
    for (let i = 0; i < quantidade; i++) lugares.push({ lugar: pontoDaCorda((i + 0.5) / quantidade), giro });
  }
  return lugares;
}
function montarBandeirinhas(m, grupo) {
  const CORES = [VERMELHO, 0xffd23c, 0x3f9fe0, 0x58b84a, 0xf07ab0];
  criarCordas(m, grupo).forEach(({ lugar, giro }, i) => {
    const bandeira = criarJunta(...lugar);
    bandeira.rotation.set(0, giro, 0);
    m.folha(bandeira, CORES[i % 5], [[-0.2, 0, 0], [0.2, 0, 0], [0.2, -0.42, 0], [0, -0.27, 0], [-0.2, -0.42, 0]], 1.14);
    grupo.add(bandeira);
  });
}
function montarLanternas(m, grupo, opcoes) {
  const CORES = [[0xff6a3c, 0x8a2408], [0xffd24a, 0x8a5a08], [0xff8fb8, 0x8a2450]];
  criarCordas(m, grupo).forEach(({ lugar: [x, y, z] }, i) => {
    const [cor, brilho] = CORES[i % 3];
    adicionarPecaComContorno(grupo, 'decoracao-lanterna', () => criarPecaPorAneis([
      { y: -0.46, pontos: anelRedondo(8, 0.09, 0.09) }, { y: -0.38, pontos: anelRedondo(8, 0.18, 0.18) }, { y: -0.2, pontos: anelRedondo(8, 0.21, 0.21) }, { y: -0.06, pontos: anelRedondo(8, 0.1, 0.1) },
    ]), obterMaterial(cor, opcoes, { brilho }), opcoes, CONTORNO_DO_CORPO, x, y, z);
    m.aneis(grupo, MADEIRA_ESCURA, [{ y: -0.07, pontos: anelRedondo(6, 0.11, 0.11) }, { y: 0.0, pontos: anelRedondo(6, 0.07, 0.07) }], [x, y, z], CONTORNO_DOS_DETALHES);
    m.tubo(grupo, VERMELHO, [[x, y - 0.46, z, 0.02], [x, y - 0.6, z, 0.035]], { lados: 4 });
  });
}

// ---------- Praia ----------

function montarGuardaSol(m, grupo) {
  const chapeu = criarJunta(0, 0, 0);
  chapeu.rotation.z = 0.14;
  m.tubo(chapeu, BRANCO, [[0, -0.1, 0, 0.05], [0, 2.1, 0, 0.045]], { lados: 6 });
  const LADOS = 10;
  const naBeirada = (i, folga) => { const volta = (i / LADOS) * Math.PI * 2; return [Math.sin(volta) * 1.25 * folga, 1.62, Math.cos(volta) * 1.25 * folga]; };
  m.aneis(chapeu, BRANCO, [{ y: 1.6, pontos: anelRedondo(LADOS, 1.25, 1.25, false) }, { y: 2.1, pontos: [[0, 0]] }], [0, 0, 0], 0.03);
  for (let i = 0; i < LADOS; i += 2) m.folha(chapeu, VERMELHO, [naBeirada(i, 1.02), naBeirada(i + 1, 1.02), [0, 2.13, 0]], 1, SEM_RECUO);
  m.ovo(chapeu, OURO, [0, 2.16, 0], [0.08, 0.08, 0.08], { lados: 6 });
  grupo.add(chapeu);
  // Cadeira de praia, com um coco para beber
  const cadeira = criarJunta(-0.9, 0, 0.45);
  cadeira.rotation.y = 0.5;
  for (const lado of [-1, 1]) {
    m.tubo(cadeira, MADEIRA, [[lado * 0.36, 0, 0.5, 0.04], [lado * 0.36, 0.34, 0.1, 0.04], [lado * 0.36, 0.95, -0.55, 0.04]], { lados: 5 });
    m.tubo(cadeira, MADEIRA, [[lado * 0.36, 0, -0.5, 0.04], [lado * 0.36, 0.3, -0.1, 0.04], [lado * 0.36, 0.36, 0.55, 0.04]], { lados: 5 });
  }
  [0, 1, 2, 3, 4].forEach((i) => {
    const [y0, z0, y1, z1] = i < 2 ? [0.37 - i * 0.03, 0.5 - i * 0.3, 0.34 - i * 0.03, 0.2 - i * 0.3] : [0.31 + (i - 2) * 0.21, -0.1 - (i - 2) * 0.15, 0.52 + (i - 2) * 0.21, -0.25 - (i - 2) * 0.15];
    m.folha(cadeira, i % 2 ? BRANCO : 0x3f9fe0, [[-0.34, y0, z0], [0.34, y0, z0], [0.34, y1, z1], [-0.34, y1, z1]], 1, SEM_RECUO);
  });
  grupo.add(cadeira);
  m.ovo(grupo, 0x7a4a26, [0.62, 0.16, 0.5], [0.17, 0.17, 0.17], { lados: 8 });
  m.ovo(grupo, BRANCO, [0.62, 0.3, 0.5], [0.11, 0.035, 0.11], { lados: 8, contorno: 0 });
  m.tubo(grupo, VERMELHO, [[0.64, 0.28, 0.5, 0.018], [0.72, 0.52, 0.5, 0.018]], { lados: 4 });
}
function montarCasteloDeAreia(m, grupo) {
  const quadrado = (meio) => [[-meio, -meio], [meio, -meio], [meio, meio], [-meio, meio]];
  m.aneis(grupo, AREIA, [{ y: -0.05, pontos: anelRedondo(10, 1.05, 1.05) }, { y: 0.1, pontos: anelRedondo(10, 0.88, 0.88) }]);
  m.aneis(grupo, AREIA, [{ y: 0.08, pontos: quadrado(0.55) }, { y: 0.52, pontos: quadrado(0.5) }]);
  const torre = (x, z, raio, altura) => {
    m.aneis(grupo, AREIA, [{ y: 0.06, pontos: anelRedondo(8, raio * 1.12, raio * 1.12) }, { y: altura, pontos: anelRedondo(8, raio * 0.92, raio * 0.92) }, { y: altura + 0.04, pontos: anelRedondo(8, raio * 1.16, raio * 1.16) }, { y: altura + 0.14, pontos: anelRedondo(8, raio * 1.16, raio * 1.16) }], [x, 0, z]);
    for (let i = 0; i < 4; i++) {
      const volta = (i / 4) * Math.PI * 2 + 0.4;
      m.aneis(grupo, AREIA, [{ y: 0, pontos: quadrado(raio * 0.24) }, { y: raio * 0.5, pontos: quadrado(raio * 0.22) }], [x + Math.sin(volta) * raio * 0.85, altura + 0.13, z + Math.cos(volta) * raio * 0.85], CONTORNO_DOS_DETALHES);
    }
  };
  for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]]) torre(x, z, 0.23, 0.66);
  torre(0, 0, 0.32, 1.05);
  // Porta, janelas de concha e a bandeira
  m.folha(grupo, MADEIRA_ESCURA, [[-0.13, 0.1, 0.56], [0.13, 0.1, 0.56], [0.13, 0.32, 0.55], [0, 0.42, 0.545], [-0.13, 0.32, 0.55]], 1.14);
  for (const lado of [-1, 1]) m.ovo(grupo, 0xffb3a6, [lado * 0.55, 0.42, 0.78], [0.07, 0.07, 0.03], { lados: 6 });
  m.tubo(grupo, MADEIRA, [[0, 1.15, 0, 0.025], [0, 1.75, 0, 0.02]], { lados: 4 });
  m.folha(grupo, VERMELHO, [[0.01, 1.74, 0], [0.4, 1.62, 0], [0.01, 1.48, 0]], 1.16, [0, 0, -0.01]);
  m.folha(grupo, VERMELHO, [[0.01, 1.74, -0.02], [0.4, 1.62, -0.02], [0.01, 1.48, -0.02]], 1, SEM_RECUO);
  // Balde e pazinha
  m.aneis(grupo, 0x3f9fe0, [{ y: 0, pontos: anelRedondo(8, 0.13, 0.13) }, { y: 0.28, pontos: anelRedondo(8, 0.18, 0.18) }], [-1.1, 0, 0.75]);
  m.aneis(grupo, AREIA, [{ y: 0.27, pontos: anelRedondo(8, 0.15, 0.15) }, { y: 0.34, pontos: anelRedondo(8, 0.08, 0.08) }], [-1.1, 0, 0.75], 0);
  m.tubo(grupo, VERMELHO, [[-0.75, 0.02, 1.05, 0.03], [-0.62, 0.42, 0.98, 0.03]], { lados: 5 });
}
function montarBarquinho(m, grupo) {
  const barco = criarJunta(0.8, 0.06, 0.1);
  barco.rotation.set(0.05, 0.6, 0.12);
  // Contorno do casco visto de cima: a proa em +z, a popa reta
  const criarAnelDoCasco = (largura, frente, tras) => [[0, frente], [largura * 0.62, frente * 0.62], [largura, 0.05], [largura * 0.86, -tras * 0.75], [largura * 0.6, -tras], [-largura * 0.6, -tras], [-largura * 0.86, -tras * 0.75], [-largura, 0.05], [-largura * 0.62, frente * 0.62]];
  m.aneis(barco, 0x3f9fe0, [{ y: 0, pontos: criarAnelDoCasco(0.28, 0.75, 0.62) }, { y: 0.34, pontos: criarAnelDoCasco(0.52, 1.15, 0.86) }]);
  m.aneis(barco, BRANCO, [{ y: 0.33, pontos: criarAnelDoCasco(0.55, 1.2, 0.89) }, { y: 0.43, pontos: criarAnelDoCasco(0.56, 1.23, 0.9) }]);
  m.aneis(barco, MADEIRA, [{ y: 0.42, pontos: criarAnelDoCasco(0.44, 1.02, 0.78) }, { y: 0.445, pontos: criarAnelDoCasco(0.44, 1.02, 0.78) }], [0, 0, 0], 0);
  m.tubo(barco, MADEIRA_ESCURA, [[0, 0.4, 0.15, 0.05], [0, 2.3, 0.15, 0.035]], { lados: 6 });
  m.tubo(barco, MADEIRA_ESCURA, [[0, 0.72, 0.15, 0.03], [0.04, 0.72, -0.85, 0.028]], { lados: 5 });
  // Vela com uma listra. Num plano próprio (x = para a popa), com pano dos dois lados do contorno
  const vela = criarJunta(0, 0, 0.1);
  vela.rotation.y = Math.PI / 2;
  const criarPano = (z) => [[0, 0.8, z], [0, 2.22, z], [0.5, 1.5, z], [0.95, 0.8, z]];
  const criarListra = (z) => [[0, 1.1, z], [0, 1.36, z], [0.59, 1.36, z], [0.76, 1.1, z]];
  m.folha(vela, BRANCO, criarPano(0), 1.1, [0, 0, -0.01]);
  m.folha(vela, BRANCO, criarPano(-0.02), 1, SEM_RECUO);
  for (const z of [0.01, -0.03]) m.folha(vela, VERMELHO, criarListra(z), 1, SEM_RECUO);
  m.folha(vela, OURO, [[0, 2.32, 0], [0, 2.52, 0], [0.4, 2.42, 0]], 1.2, [0, 0, -0.01]);
  m.folha(vela, OURO, [[0, 2.32, -0.02], [0, 2.52, -0.02], [0.4, 2.42, -0.02]], 1, SEM_RECUO);
  barco.add(vela);
  grupo.add(barco);
  // Remo e corda na areia
  m.tubo(grupo, MADEIRA, [[-0.5, 0.05, 0.9, 0.035], [-0.05, 0.12, -0.6, 0.035]], { lados: 5 });
  m.ovo(grupo, MADEIRA, [-0.55, 0.07, 1.08], [0.12, 0.03, 0.24], { lados: 7, giro: [0, -0.3, 0] });
}

// ---------- Praça ----------

function montarFogueira(m, grupo, opcoes) {
  for (let i = 0; i < 9; i++) {
    const volta = (i / 9) * Math.PI * 2;
    const tamanho = 0.13 + (i % 3) * 0.02;
    m.ovo(grupo, i % 2 ? PEDRA : 0x98938a, [Math.sin(volta) * 0.56, 0.07, Math.cos(volta) * 0.56], [tamanho, tamanho * 0.85, tamanho], { lados: 6, giro: [0, volta, 0] });
  }
  for (let i = 0; i < 5; i++) {
    const volta = (i / 5) * Math.PI * 2 + 0.3;
    m.tubo(grupo, i % 2 ? MADEIRA : MADEIRA_ESCURA, [[Math.sin(volta) * 0.4, 0.05, Math.cos(volta) * 0.4, 0.07], [Math.sin(volta) * -0.04, 0.42, Math.cos(volta) * -0.04, 0.055]], { lados: 6 });
  }
  // Dois tocos para sentar
  for (const [x, z] of [[-0.95, 0.75], [1.05, 0.55]]) {
    m.aneis(grupo, MADEIRA, [{ y: 0, pontos: anelRedondo(8, 0.24, 0.24) }, { y: 0.32, pontos: anelRedondo(8, 0.21, 0.21) }], [x, 0, z]);
    m.aneis(grupo, 0xe0b878, [{ y: 0.32, pontos: anelRedondo(8, 0.16, 0.16) }, { y: 0.335, pontos: anelRedondo(8, 0.15, 0.15) }], [x, 0, z], 0);
  }
  // O fogo dança (fora das peças juntadas)
  const fogo = criarJunta(0, 0.12, 0);
  const criarChama = (raio, altura) => () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(7, raio * 0.7, raio * 0.7) }, { y: altura * 0.28, pontos: anelRedondo(7, raio, raio) }, { y: altura * 0.62, pontos: anelRedondo(7, raio * 0.55, raio * 0.55).map(([x, z]) => [x + raio * 0.14, z]) }, { y: altura, pontos: [[-raio * 0.1, 0]] },
  ]);
  const deFora = criarJunta(0, 0, 0);
  adicionarPecaComContorno(deFora, 'decoracao-chamaDeFora', criarChama(0.32, 0.95), obterMaterial(0xff7a1e, opcoes, { brilho: 0xa83400 }), opcoes, CONTORNO_DO_CORPO);
  const deDentro = criarJunta(0, 0.02, 0.17);
  adicionarPecaComContorno(deDentro, 'decoracao-chamaDeDentro', criarChama(0.19, 0.58), obterMaterial(0xffe04a, opcoes, { brilho: 0xa86a00 }), opcoes, 0);
  fogo.add(deFora, deDentro);
  grupo.add(fogo);
  return {
    manter: [fogo],
    animar(tempo) {
      deFora.scale.set(1 + Math.sin(tempo * 9) * 0.07, 1 + Math.sin(tempo * 7.3) * 0.13, 1 + Math.cos(tempo * 8.1) * 0.07);
      deDentro.scale.y = 1 + Math.sin(tempo * 11 + 1) * 0.2;
      fogo.rotation.y = Math.sin(tempo * 2.1) * 0.4;
    },
  };
}
function montarFonte(m, grupo, opcoes) {
  m.aneis(grupo, PEDRA, [{ y: 0, pontos: anelRedondo(10, 1.0, 1.0) }, { y: 0.36, pontos: anelRedondo(10, 0.94, 0.94) }, { y: 0.46, pontos: anelRedondo(10, 1.02, 1.02) }, { y: 0.48, pontos: anelRedondo(10, 0.84, 0.84) }]);
  m.aneis(grupo, AGUA, [{ y: 0.46, pontos: anelRedondo(10, 0.82, 0.82) }, { y: 0.5, pontos: anelRedondo(10, 0.8, 0.8) }], [0, 0, 0], 0);
  m.aneis(grupo, PEDRA, [{ y: 0.46, pontos: anelRedondo(8, 0.2, 0.2) }, { y: 0.7, pontos: anelRedondo(8, 0.12, 0.12) }, { y: 0.98, pontos: anelRedondo(8, 0.16, 0.16) }, { y: 1.12, pontos: anelRedondo(8, 0.46, 0.46) }, { y: 1.2, pontos: anelRedondo(8, 0.48, 0.48) }]);
  m.aneis(grupo, AGUA, [{ y: 1.2, pontos: anelRedondo(8, 0.4, 0.4) }, { y: 1.225, pontos: anelRedondo(8, 0.38, 0.38) }], [0, 0, 0], 0);
  // Conchas na beirada
  for (let i = 0; i < 5; i++) {
    const volta = (i / 5) * Math.PI * 2 + Math.PI / 10;
    m.ovo(grupo, i % 2 ? 0xffe3cf : 0xffb3a6, [Math.sin(volta) * 0.98, 0.26, Math.cos(volta) * 0.98], [0.13, 0.12, 0.06], { lados: 7, giro: [0, volta, 0] });
  }
  // A água caindo: os fios giram e o do meio sobe e desce
  const fios = criarJunta(0, 0, 0);
  const agua = obterMaterial(0xa8e8ff, opcoes, { brilho: 0x1c4a60 });
  adicionarPecaComContorno(fios, 'decoracao-fioDoMeio', () => criarTuboPorCaminho([[0, 1.2, 0, 0.07], [0, 1.5, 0, 0.055], [0, 1.72, 0, 0.09], [0, 1.8, 0, 0.02]], { lados: 6 }), agua, opcoes, CONTORNO_DOS_DETALHES);
  for (let i = 0; i < 5; i++) {
    const volta = (i / 5) * Math.PI * 2;
    adicionarPecaComContorno(fios, 'decoracao-fio-' + i, () => criarTuboPorCaminho([[0.42, 1.2, 0.05], [0.56, 1.12, 0.045], [0.63, 0.85, 0.05], [0.66, 0.5, 0.07]].map(([longe, y, raio]) => [Math.sin(volta) * longe, y, Math.cos(volta) * longe, raio]), { lados: 5, lado: [Math.cos(volta), 0, -Math.sin(volta)] }), agua, opcoes, CONTORNO_DOS_DETALHES);
  }
  juntarPecasParadas(fios);
  grupo.add(fios);
  return {
    manter: [fios],
    animar(tempo) {
      fios.rotation.y = tempo * 0.5;
      const largura = 1 + Math.sin(tempo * 8) * 0.03;
      fios.scale.set(largura, 1 + Math.sin(tempo * 6) * 0.02, largura);
    },
  };
}
function montarEstatua(m, grupo, opcoes) {
  m.aneis(grupo, PEDRA, [{ y: 0, pontos: anelRedondo(8, 0.68, 0.68) }, { y: 0.16, pontos: anelRedondo(8, 0.64, 0.64) }]);
  m.aneis(grupo, 0xd8d2c4, [{ y: 0.16, pontos: anelRedondo(8, 0.5, 0.5) }, { y: 0.52, pontos: anelRedondo(8, 0.45, 0.45) }, { y: 0.6, pontos: anelRedondo(8, 0.54, 0.54) }, { y: 0.68, pontos: anelRedondo(8, 0.54, 0.54) }]);
  m.folha(grupo, OURO, [[-0.24, 0.28, 0.485], [0.24, 0.28, 0.485], [0.24, 0.46, 0.465], [-0.24, 0.46, 0.465]], 1.16);
  // O próprio macaquinho, de ouro, com um braço para o alto e a mão no peito
  const macaquinho = criarJunta(0, 0.68, 0);
  const { ombroEsquerdo, cotoveloEsquerdo, ombroDireito, cotoveloDireito } = montarPersonagem(macaquinho, { ...opcoes, corDoPelo: OURO, corDaCara: 0xffe48c });
  ombroEsquerdo.rotation.set(0, 0, 2.5);
  cotoveloEsquerdo.rotation.set(0, 0, 0.15);
  ombroDireito.rotation.set(-0.5, 0, -0.35);
  cotoveloDireito.rotation.set(-1.9, 0, 0);
  // As peças das outras expressões do rosto ficam escondidas: fora, senão entrariam na junção
  const escondidas = [];
  macaquinho.traverse((peca) => { if (!peca.visible) escondidas.push(peca); });
  for (const peca of escondidas) peca.removeFromParent();
  grupo.add(macaquinho);
}

const MONTAGENS = {
  telhadoDeConchas: montarTelhadoDeConchas, telhadoAzul: montarTelhadoAzul,
  flores: montarFlores, abacaxis: montarAbacaxis, girassois: montarGirassois,
  bandeirinhas: montarBandeirinhas, lanternas: montarLanternas,
  guardaSol: montarGuardaSol, casteloDeAreia: montarCasteloDeAreia, barquinho: montarBarquinho,
  fogueira: montarFogueira, fonte: montarFonte, estatua: montarEstatua,
};
// { grupo, animar(tempo) ou null }: o enfeite em volta do ponto do lugar dele
export function criarModeloDaDecoracao(id, opcoes) {
  const grupo = new THREE.Group();
  grupo.name = 'decoracao-' + id;
  const extras = MONTAGENS[id](criarMontador('decoracao-' + id, opcoes), grupo, opcoes) ?? {};
  achatarLugares(grupo, extras.manter ?? []);
  juntarPecasParadas(grupo, extras.manter ?? []);
  return { grupo, animar: extras.animar ?? null };
}

// Os 5 lugares em casa. cabana: { x, z, giro, tamanho, alturaDoTelhado, telhadoDePalha }
// { grupo, mostrar(lugar, id), lerSolidos(), atualizar(segundos) }
export function criarDecoracaoDoHub(opcoes, cabana) {
  const grupo = new THREE.Group();
  grupo.name = 'decoracaoDoHub';
  const criarLugar = (x, y, z, giro = 0) => {
    const ponto = criarJunta(x, y, z);
    ponto.rotation.y = giro;
    grupo.add(ponto);
    return { ponto, id: null, modelos: new Map() };
  };
  const lugares = {
    telhado: criarLugar(cabana.x, cabana.alturaDoTelhado, cabana.z, cabana.giro),
    jardim: criarLugar(cabana.x, 0, cabana.z, cabana.giro),
    varal: criarLugar(0, 0, 0),
    praia: criarLugar(...LUGAR_DA_PRAIA),
    praca: criarLugar(...LUGAR_DA_PRACA),
  };
  for (const lugar of [lugares.telhado, lugares.jardim]) lugar.ponto.scale.setScalar(cabana.tamanho);
  let tempo = 0;

  return {
    grupo,
    // id: null = sem nada (o telhado volta a ser de palha)
    mostrar(idDoLugar, id) {
      const lugar = lugares[idDoLugar];
      if (idDoLugar === 'telhado') cabana.telhadoDePalha.visible = id === null;
      if (lugar.id === id) return;
      const antes = lugar.modelos.get(lugar.id);
      if (antes) antes.grupo.visible = false;
      lugar.id = id;
      if (id === null) return;
      if (!lugar.modelos.has(id)) {
        const modelo = criarModeloDaDecoracao(id, opcoes);
        lugar.modelos.set(id, modelo);
        lugar.ponto.add(modelo.grupo);
      }
      lugar.modelos.get(id).grupo.visible = true;
    },
    lerSolidos() {
      const pes = lugares.varal.id === null ? [] : PES_DO_VARAL.map(([x, z]) => ({ x, z, raio: 0.2 }));
      const dos = ['praia', 'praca'].flatMap((idDoLugar) => {
        const { ponto, id } = lugares[idDoLugar];
        return (SOLIDOS[id] ?? []).map(({ x, z, raio }) => ({ x: ponto.position.x + x, z: ponto.position.z + z, raio }));
      });
      return [...pes, ...dos].map((solido) => ({ ...solido, altura: 0.35, soBloqueia: true, ehCoqueiro: false }));
    },
    atualizar(segundos) {
      tempo += segundos;
      const { id, modelos } = lugares.praca; // só a praça se mexe (fogo e água)
      if (id !== null) modelos.get(id).animar?.(tempo);
    },
  };
}
