// Os enfeites de dentro da casa (versão 1.0.53; MODELAGEM.md): contorno preto, toon de 2 tons e
// poucos lados, com as peças da mesma cor juntadas. Cada um fica em volta do ponto do lugar dele
// (quartoDeCasa.js); a frente é +z, para a câmera.
import * as THREE from 'three';
import { criarJunta, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo } from './geometriaFacetada.js';
import { criarMontador, achatarLugares } from './montadorFofo.js';
import { juntarPecasParadas } from './juntarPecas.js';

const MADEIRA = 0xa8743e;
const MADEIRA_ESCURA = 0x7a4a26;
const MADEIRA_CLARA = 0xd9a866;
const PALHA = 0xe6c46a;
const BRANCO = 0xfff8ea;
const VERMELHO = 0xe8483c;
const AMARELO = 0xffd24a;
const AZUL = 0x3f9fe0;
const VERDE = 0x4faa3c;
const ROSA = 0xff9ab8;
const ROXO = 0x9a6ad8;
const VOLTA = Math.PI * 2;

// Bloco reto de 4 lados: de y até y + altura
const bloco = (m, pai, cor, [x, y, z], [largura, altura, fundo]) => {
  const quadro = [[-largura / 2, -fundo / 2], [largura / 2, -fundo / 2], [largura / 2, fundo / 2], [-largura / 2, fundo / 2]];
  m.aneis(pai, cor, [{ y: 0, pontos: quadro }, { y: altura, pontos: quadro, luz: 1.08 }], [x, y, z]);
};
const disco = (m, pai, cor, [x, y, z], raio, altura, lados = 10) => m.aneis(pai, cor, [{ y: 0, pontos: anelRedondo(lados, raio, raio) }, { y: altura, pontos: anelRedondo(lados, raio, raio), luz: 1.08 }], [x, y, z]);
// Folha deitada no chão: [[x, z], ...]
const deitar = (m, pai, cor, pontos, altura, aumento = 1.06) => m.folha(pai, cor, pontos.map(([x, z]) => [x, altura, z]), aumento, [0, -0.006, 0]);
const roda = (quantos, raio, raioZ = raio) => Array.from({ length: quantos }, (_, i) => [Math.sin((i / quantos) * VOLTA) * raio, Math.cos((i / quantos) * VOLTA) * raioZ]);
const estrela = (pontas, fora, dentro) => Array.from({ length: pontas * 2 }, (_, i) => {
  const angulo = (i / (pontas * 2)) * VOLTA;
  return [Math.sin(angulo) * (i % 2 ? dentro : fora), Math.cos(angulo) * (i % 2 ? dentro : fora)];
});

// ---------- Cama (a cabeceira é -z) ----------
function montarEsteira(m, grupo) {
  bloco(m, grupo, PALHA, [0, 0, 0], [1.3, 0.12, 2.1]);
  for (const z of [-0.7, -0.35, 0, 0.35, 0.7]) m.tubo(grupo, 0xc79c48, [[-0.65, 0.13, z, 0.02], [0.65, 0.13, z, 0.02]], { lados: 4, contorno: 0 });
  m.ovo(grupo, 0x8fbf5a, [0, 0.22, -0.78], [0.4, 0.12, 0.2]);
}
function montarCamaDeMadeira(m, grupo) {
  bloco(m, grupo, MADEIRA, [0, 0.12, 0], [1.4, 0.22, 2.2]);
  bloco(m, grupo, BRANCO, [0, 0.34, 0], [1.26, 0.18, 2.06]);
  bloco(m, grupo, AZUL, [0, 0.36, 0.38], [1.32, 0.2, 1.34]);
  bloco(m, grupo, 0xbfe6ff, [0, 0.37, -0.22], [1.33, 0.2, 0.2]);
  m.ovo(grupo, BRANCO, [0, 0.62, -0.75], [0.42, 0.13, 0.22]);
  for (const [x, z, altura] of [[-0.68, -1.08, 1.15], [0.68, -1.08, 1.15], [-0.68, 1.08, 0.62], [0.68, 1.08, 0.62]]) {
    m.tubo(grupo, MADEIRA_ESCURA, [[x, 0, z, 0.08], [x, altura, z, 0.075]], { contorno: CONTORNO_DO_CORPO });
    m.ovo(grupo, AMARELO, [x, altura + 0.06, z], [0.1, 0.1, 0.1], { lados: 7 });
  }
  for (const y of [0.7, 0.95]) m.tubo(grupo, MADEIRA, [[-0.68, y, -1.08, 0.06], [0.68, y, -1.08, 0.06]]);
}
function montarCamaDeConcha(m, grupo) {
  // A concha aberta: a de baixo segura o colchão, a de cima é a cabeceira
  m.aneis(grupo, 0xffb3c8, [{ y: 0, pontos: anelRedondo(12, 0.55, 0.8) }, { y: 0.2, pontos: anelRedondo(12, 0.78, 1.12), luz: 1.02 }, { y: 0.4, pontos: anelRedondo(12, 0.86, 1.2), luz: 1.1 }]);
  m.ovo(grupo, BRANCO, [0, 0.42, 0.05], [0.72, 0.15, 1.02], { lados: 12 });
  m.ovo(grupo, ROSA, [0, 0.47, 0.42], [0.76, 0.16, 0.72], { lados: 12 });
  m.ovo(grupo, 0xfff0f6, [0, 0.62, -0.55], [0.26, 0.2, 0.2], { lados: 10 }); // a pérola é o travesseiro
  const leque = criarJunta(0, 0.35, -1.0);
  leque.rotation.x = -0.18;
  const pontas = Array.from({ length: 9 }, (_, i) => {
    const angulo = -1.25 + (i / 8) * 2.5;
    const raio = i % 2 ? 1.02 : 1.14;
    return [Math.sin(angulo) * raio * 0.86, Math.cos(angulo) * raio, 0];
  });
  m.folha(leque, 0xff9ab8, [[0.22, 0, 0], [-0.22, 0, 0], ...pontas], 1.06, [0, 0, -0.02]);
  for (const angulo of [-0.95, -0.48, 0, 0.48, 0.95]) m.tubo(leque, 0xfff0f6, [[Math.sin(angulo) * 0.15, 0.1, 0.03, 0.035], [Math.sin(angulo) * 0.78, Math.cos(angulo) * 0.96, 0.03, 0.045]], { lados: 5, contorno: 0 });
  grupo.add(leque);
}
function montarRede(m, grupo) {
  for (const z of [-1.1, 1.1]) {
    m.tubo(grupo, MADEIRA, [[0, 0, z, 0.1], [0, 1.45, z, 0.08]], { contorno: CONTORNO_DO_CORPO });
    m.tubo(grupo, MADEIRA_ESCURA, [[-0.45, 0.05, z, 0.07], [0.45, 0.05, z, 0.07]]);
  }
  const pano = criarJunta(0, 0, 0);
  const FAIXAS = 7;
  const altura = (z) => 0.5 + (z * z) * 0.62;
  for (let i = 0; i < FAIXAS; i++) {
    const [z0, z1] = [-0.95 + (i * 1.9) / FAIXAS, -0.95 + ((i + 1) * 1.9) / FAIXAS];
    const largura = (z) => 0.62 * Math.sqrt(Math.max(0.08, 1 - (z / 1.05) ** 2));
    for (const lado of [-1, 1]) {
      m.folha(pano, i % 2 ? AMARELO : 0xff7a5a, [[0, altura(z0), z0], [lado * largura(z0), altura(z0) + 0.24, z0], [lado * largura(z1), altura(z1) + 0.24, z1], [0, altura(z1), z1]], 1, [0, 0, 0]);
    }
  }
  grupo.add(pano);
  for (const lado of [-1, 1]) m.tubo(grupo, 0xe8d8a8, [[0, 1.35, lado * 1.1, 0.025], [0, 1.1, lado * 0.93, 0.025]], { lados: 4 });
}

// ---------- Tapete ----------
function montarTapeteDeFolha(m, grupo) {
  deitar(m, grupo, VERDE, [[0, -0.75], [0.35, -0.6], [0.62, -0.2], [0.9, -0.12], [0.78, 0.18], [0.95, 0.42], [0.55, 0.5], [0.38, 0.8], [0, 0.66], [-0.38, 0.8], [-0.55, 0.5], [-0.95, 0.42], [-0.78, 0.18], [-0.9, -0.12], [-0.62, -0.2], [-0.35, -0.6]], 0.01);
  for (const [x, z] of [[0, 0.58], [0.68, 0.32], [-0.68, 0.32], [0.62, -0.05], [-0.62, -0.05]]) m.tubo(grupo, 0x9ada6a, [[0, 0.025, -0.6, 0.03], [x * 0.5, 0.025, -0.3 + z * 0.45, 0.025], [x, 0.025, z, 0.012]], { lados: 4, contorno: 0 });
}
function montarTapeteDeEstrela(m, grupo) {
  deitar(m, grupo, 0xff8a4a, estrela(5, 1.12, 0.56), 0.01);
  deitar(m, grupo, 0xffc08a, estrela(5, 0.74, 0.36), 0.022, 1);
  for (const angulo of [0, 1, 2, 3, 4]) m.ovo(grupo, BRANCO, [Math.sin((angulo / 5) * VOLTA) * 0.86, 0.02, Math.cos((angulo / 5) * VOLTA) * 0.86], [0.06, 0.02, 0.06], { lados: 7, contorno: 0 });
}
function montarTapeteDeOndas(m, grupo) {
  [[1.08, 0x2f74c8], [0.88, BRANCO], [0.8, 0x4bb8e8], [0.54, BRANCO], [0.46, 0x2f74c8], [0.2, AMARELO]].forEach(([raio, cor], i) => {
    const borda = i === 0 ? roda(20, raio) : Array.from({ length: 20 }, (_, k) => {
      const onda = raio * (k % 2 ? 0.94 : 1.05);
      return [Math.sin((k / 20) * VOLTA) * onda, Math.cos((k / 20) * VOLTA) * onda];
    });
    deitar(m, grupo, cor, borda, 0.01 + i * 0.008, i === 0 ? 1.06 : 1);
  });
}

// ---------- Parede (de frente para +z) ----------
function montarQuadro(m, grupo) {
  bloco(m, grupo, MADEIRA_ESCURA, [0, -0.46, 0], [1.25, 0.92, 0.08]);
  m.folha(grupo, 0xffa07a, [[-0.53, -0.37, 0.06], [0.53, -0.37, 0.06], [0.53, 0.37, 0.06], [-0.53, 0.37, 0.06]], 1, [0, 0, 0]);
  m.folha(grupo, AMARELO, Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * Math.PI) * 0.22, -0.06 + Math.sin((i / 8) * Math.PI) * 0.22, 0.065]), 1, [0, 0, 0]);
  m.folha(grupo, 0x2f74c8, [[-0.53, -0.37, 0.07], [0.53, -0.37, 0.07], [0.53, -0.06, 0.07], [-0.53, -0.06, 0.07]], 1, [0, 0, 0]);
  m.folha(grupo, 0xffe2a6, [[-0.53, -0.37, 0.075], [0.1, -0.37, 0.075], [-0.12, -0.2, 0.075], [-0.53, -0.16, 0.075]], 1, [0, 0, 0]);
  m.tubo(grupo, MADEIRA_ESCURA, [[-0.36, -0.2, 0.09, 0.025], [-0.28, 0.12, 0.09, 0.02]], { lados: 4, contorno: 0 });
  for (const angulo of [-1.5, -0.6, 0.6, 1.5]) m.folha(grupo, VERDE, [[-0.28, 0.12, 0.095], [-0.28 + Math.sin(angulo) * 0.12, 0.2 + Math.cos(angulo) * 0.05, 0.095], [-0.28 + Math.sin(angulo) * 0.24, 0.08 + Math.cos(angulo) * 0.1, 0.095]], 1, [0, 0, 0]);
}
function montarLeme(m, grupo) {
  const aro = Array.from({ length: 17 }, (_, i) => [Math.sin((i / 16) * VOLTA) * 0.42, Math.cos((i / 16) * VOLTA) * 0.42, 0.08, 0.06]);
  m.tubo(grupo, MADEIRA, aro, { lados: 6, lado: [0, 0, 1], contorno: CONTORNO_DO_CORPO });
  for (let i = 0; i < 8; i++) {
    const [x, y] = [Math.sin((i / 8) * VOLTA), Math.cos((i / 8) * VOLTA)];
    m.tubo(grupo, MADEIRA_ESCURA, [[x * 0.1, y * 0.1, 0.08, 0.035], [x * 0.62, y * 0.62, 0.08, 0.045]], { lados: 5, lado: [0, 0, 1] });
  }
  m.ovo(grupo, AMARELO, [0, 0, 0.1], [0.14, 0.14, 0.09], { lados: 9 });
}
function montarMapaDoTesouro(m, grupo) {
  m.folha(grupo, 0xf0d69a, [[-0.62, -0.38, 0.03], [-0.2, -0.43, 0.03], [0.25, -0.38, 0.03], [0.64, -0.42, 0.03], [0.6, 0, 0.03], [0.65, 0.4, 0.03], [0.1, 0.44, 0.03], [-0.6, 0.4, 0.03], [-0.65, 0.05, 0.03]], 1.06, [0, 0, -0.012]);
  m.folha(grupo, 0x8ed07a, [[-0.45, -0.12, 0.04], [-0.2, -0.28, 0.04], [0.1, -0.2, 0.04], [0.05, 0.06, 0.04], [-0.22, 0.14, 0.04], [-0.46, 0.1, 0.04]], 1.04, [0, 0, -0.004]);
  m.folha(grupo, 0x8ed07a, [[0.24, 0.1, 0.04], [0.5, 0.06, 0.04], [0.5, 0.28, 0.04], [0.28, 0.32, 0.04]], 1.05, [0, 0, -0.004]);
  for (const [x, y] of [[-0.3, 0], [-0.17, -0.08], [-0.03, -0.06], [0.1, 0.03], [0.2, 0.13]]) m.ovo(grupo, MADEIRA_ESCURA, [x, y, 0.05], [0.032, 0.022, 0.01], { lados: 6, contorno: 0 });
  for (const lado of [-1, 1]) m.tubo(grupo, VERMELHO, [[0.38 - 0.08, 0.2 - lado * 0.08, 0.055, 0.024], [0.38 + 0.08, 0.2 + lado * 0.08, 0.055, 0.024]], { lados: 4, contorno: 0 });
  for (const x of [-0.55, 0.55]) m.ovo(grupo, VERMELHO, [x, 0.36, 0.05], [0.05, 0.05, 0.04], { lados: 7 });
}

// ---------- Mesa ----------
function montarCaixote(m, grupo) {
  bloco(m, grupo, MADEIRA_CLARA, [0, 0, 0], [0.95, 0.72, 0.8]);
  for (const y of [0.05, 0.31, 0.57]) bloco(m, grupo, MADEIRA, [0, y, 0.42], [0.97, 0.1, 0.05]);
}
function montarMesaDeToco(m, grupo) {
  m.aneis(grupo, MADEIRA_ESCURA, [{ y: 0, pontos: anelRedondo(9, 0.5, 0.48) }, { y: 0.15, pontos: anelRedondo(9, 0.38, 0.37) }, { y: 0.62, pontos: anelRedondo(9, 0.4, 0.38), luz: 1.05 }]);
  disco(m, grupo, MADEIRA_CLARA, [0, 0.62, 0], 0.62, 0.1);
  deitar(m, grupo, MADEIRA, roda(10, 0.4), 0.735, 1);
  deitar(m, grupo, MADEIRA_CLARA, roda(10, 0.27), 0.745, 1);
  // Uma vasilha de coco com flor
  m.ovo(grupo, MADEIRA_ESCURA, [0.15, 0.85, 0.05], [0.15, 0.13, 0.15], { lados: 9 });
  m.tubo(grupo, VERDE, [[0.15, 0.92, 0.05, 0.02], [0.17, 1.22, 0.05, 0.018]], { lados: 4 });
  const flor = criarJunta(0.17, 1.26, 0.09);
  m.folha(flor, ROSA, estrela(5, 0.17, 0.09).map(([x, y]) => [x, y, 0]), 1.15);
  m.ovo(flor, AMARELO, [0, 0, 0.02], [0.055, 0.055, 0.03], { lados: 7, contorno: 0 });
  grupo.add(flor);
}
function montarMesaDeFrutas(m, grupo) {
  for (const [x, z] of [[-0.42, -0.32], [0.42, -0.32], [-0.42, 0.32], [0.42, 0.32]]) m.tubo(grupo, MADEIRA_ESCURA, [[x, 0, z, 0.06], [x, 0.68, z, 0.06]]);
  bloco(m, grupo, MADEIRA, [0, 0.66, 0], [1.2, 0.1, 0.92]);
  bloco(m, grupo, BRANCO, [0, 0.7, 0], [0.5, 0.075, 0.96]);
  m.aneis(grupo, 0x4b9fe8, [{ y: 0.78, pontos: anelRedondo(10, 0.18, 0.18) }, { y: 0.95, pontos: anelRedondo(10, 0.4, 0.36), luz: 1.1 }]);
  for (const [x, z, cor] of [[-0.2, 0.08, VERMELHO], [0.02, 0.18, 0xff9a2e], [0.2, 0.02, VERMELHO], [0, -0.12, 0x9ad04a]]) m.ovo(grupo, cor, [x, 1.02, z], [0.13, 0.13, 0.13], { lados: 9 });
  for (const giro of [-0.35, 0, 0.35]) m.tubo(grupo, AMARELO, [[-0.2 + giro * 0.3, 1.12, 0.05, 0.03], [giro * 0.5, 1.28, 0.08 + giro * 0.1, 0.065], [0.24 + giro * 0.3, 1.18, 0.05, 0.025]], { lados: 6, lado: [0, 0, 1] });
}
function montarAquario(m, grupo) {
  for (const x of [-0.45, 0.45]) bloco(m, grupo, MADEIRA_ESCURA, [x, 0, 0], [0.12, 0.55, 0.6]);
  bloco(m, grupo, MADEIRA, [0, 0.52, 0], [1.2, 0.1, 0.75]);
  // De fora para dentro: a água é o fundo azul; os peixes nadam na frente dela
  bloco(m, grupo, 0x4bc0ec, [0, 0.62, -0.1], [1.05, 0.68, 0.36]);
  bloco(m, grupo, 0xf0cf8a, [0, 0.62, 0.02], [1.06, 0.12, 0.4]);
  for (const y of [0.62, 1.3]) for (const z of [-0.3, 0.26]) m.tubo(grupo, MADEIRA_ESCURA, [[-0.56, y, z, 0.035], [0.56, y, z, 0.035]], { lados: 4 });
  for (const x of [-0.55, 0.55]) m.tubo(grupo, MADEIRA_ESCURA, [[x, 0.6, 0.26, 0.035], [x, 1.32, 0.26, 0.035]], { lados: 4 });
  for (const [x, alto] of [[-0.4, 0.34], [-0.3, 0.24], [0.42, 0.3]]) m.tubo(grupo, VERDE, [[x, 0.72, 0.13, 0.03], [x + 0.05, 0.72 + alto * 0.5, 0.13, 0.028], [x, 0.72 + alto, 0.13, 0.01]], { lados: 4 });
  const peixes = [[-0.05, 1.05, 0xff8a2e, 0], [0.12, 0.88, ROXO, 2.4]].map(([x, y, cor, atraso]) => {
    const peixe = criarJunta(x, y, 0.17);
    m.ovo(peixe, cor, [0, 0, 0], [0.12, 0.08, 0.04], { lados: 9 });
    m.folha(peixe, cor, [[-0.1, 0, 0], [-0.2, 0.08, 0], [-0.2, -0.08, 0]], 1.2);
    m.ovo(peixe, 0x1a1218, [0.06, 0.02, 0.04], [0.016, 0.02, 0.01], { lados: 6, contorno: 0 });
    grupo.add(peixe);
    return { peixe, x, atraso };
  });
  return {
    manter: peixes.map(({ peixe }) => peixe),
    animar(tempo) {
      for (const { peixe, atraso } of peixes) {
        const fase = tempo * 0.9 + atraso;
        peixe.position.x = Math.sin(fase) * 0.26;
        peixe.scale.x = Math.cos(fase) >= 0 ? 1 : -1; // vira na ponta
        peixe.rotation.z = Math.sin(tempo * 5 + atraso) * 0.08;
      }
    },
  };
}

// ---------- Luz (pendurada: y para baixo) ----------
const balancar = (pendurada, forca = 0.06) => ({ manter: [pendurada], animar: (tempo) => { pendurada.rotation.z = Math.sin(tempo * 1.3) * forca; } });
function pendurar(m, grupo, comprimento) {
  const pendurada = criarJunta(0, 0, 0);
  m.tubo(pendurada, 0xe8d8a8, [[0, 0, 0, 0.02], [0, -comprimento, 0, 0.02]], { lados: 4 });
  grupo.add(pendurada);
  return pendurada;
}
function montarCocoComVela(m, grupo) {
  const pendurada = pendurar(m, grupo, 0.45);
  m.aneis(pendurada, MADEIRA_ESCURA, [{ y: -0.7, pontos: anelRedondo(8, 0.1, 0.1) }, { y: -0.6, pontos: anelRedondo(8, 0.17, 0.17) }, { y: -0.5, pontos: anelRedondo(8, 0.18, 0.18), luz: 1.1 }]);
  m.ovo(pendurada, 0xffb42e, [0, -0.42, 0], [0.05, 0.1, 0.05], { lados: 7, fino: 0.7 });
  return balancar(pendurada);
}
function montarLampiao(m, grupo) {
  const pendurada = pendurar(m, grupo, 0.4);
  m.aneis(pendurada, VERMELHO, [{ y: -0.52, pontos: anelRedondo(8, 0.2, 0.2) }, { y: -0.38, pontos: anelRedondo(8, 0.06, 0.06), luz: 1.1 }]);
  m.ovo(pendurada, 0xfff0a0, [0, -0.68, 0], [0.15, 0.18, 0.15], { lados: 8 });
  disco(m, pendurada, VERMELHO, [0, -0.92, 0], 0.19, 0.1, 8);
  for (const angulo of [0.4, 1.97, 3.54, 5.11]) m.tubo(pendurada, 0x8a2408, [[Math.sin(angulo) * 0.18, -0.85, Math.cos(angulo) * 0.18, 0.018], [Math.sin(angulo) * 0.18, -0.5, Math.cos(angulo) * 0.18, 0.018]], { lados: 4 });
  return balancar(pendurada, 0.09);
}
function montarLuzinhas(m, grupo) {
  // Um fio de parede a parede, com lâmpadas coloridas
  const altura = (x) => -0.12 - 0.42 * (1 - (x / 2.6) ** 2);
  m.tubo(grupo, 0x3a2a20, Array.from({ length: 13 }, (_, i) => { const x = -2.6 + (i * 5.2) / 12; return [x, altura(x), 0, 0.018]; }), { lados: 4, lado: [0, 1, 0] });
  const luzes = Array.from({ length: 9 }, (_, i) => {
    const x = -2.2 + i * 0.55;
    const luz = criarJunta(x, altura(x) - 0.13, 0);
    m.ovo(luz, [VERMELHO, AMARELO, 0x58d07a, AZUL, ROSA][i % 5], [0, 0, 0], [0.085, 0.12, 0.085], { lados: 8 });
    grupo.add(luz);
    return luz;
  });
  return { manter: luzes, animar: (tempo) => luzes.forEach((luz, i) => luz.scale.setScalar(1 + 0.16 * Math.sin(tempo * 4 + i * 2.1))) };
}
function montarAguaVivaDeLuz(m, grupo) {
  const pendurada = pendurar(m, grupo, 0.3);
  m.aneis(pendurada, 0xc9a0ff, [{ y: -0.62, pontos: anelRedondo(12, 0.36, 0.36) }, { y: -0.52, pontos: anelRedondo(12, 0.4, 0.4), luz: 1.05 }, { y: -0.36, pontos: anelRedondo(12, 0.27, 0.27), luz: 1.12 }, { y: -0.28, pontos: anelRedondo(12, 0.08, 0.08), luz: 1.2 }]);
  for (const lado of [-1, 1]) m.olho(pendurada, lado * 0.14, -0.5, 0.36, 0.055, lado * 0.35);
  for (const lado of [-1, 1]) m.bochecha(pendurada, lado * 0.23, -0.57, 0.31, 0.05);
  for (let i = 0; i < 7; i++) {
    const [x, z] = [Math.sin((i / 7) * VOLTA) * 0.26, Math.cos((i / 7) * VOLTA) * 0.26];
    m.tubo(pendurada, i % 2 ? ROSA : 0xe6d0ff, [[x, -0.6, z, 0.035], [x * 1.2, -0.78, z, 0.03], [x * 0.95, -0.98 - (i % 3) * 0.06, z, 0.012]], { lados: 5 });
  }
  return balancar(pendurada, 0.12);
}

// ---------- Brinquedo ----------
function montarBola(m, grupo) {
  const bola = criarJunta(0, 0.36, 0);
  m.ovo(bola, BRANCO, [0, 0, 0], [0.36, 0.36, 0.36], { lados: 14 });
  [VERMELHO, AZUL, AMARELO].forEach((cor, i) => {
    const angulo = (i / 3) * VOLTA + 0.3;
    const gomo = (largura) => [-0.85, -0.45, 0, 0.45, 0.85].map((t) => [t * Math.PI * 0.5, largura * Math.cos(t * 1.4)]);
    const ponto = ([subida, lado]) => [Math.sin(angulo + lado) * Math.cos(subida) * 0.392, Math.sin(subida) * 0.392, Math.cos(angulo + lado) * Math.cos(subida) * 0.392];
    const direita = gomo(0.5).map(ponto);
    const meio = gomo(0).map(ponto);
    const esquerda = gomo(-0.5).map(ponto);
    for (let k = 0; k < 4; k++) for (const [a, b] of [[esquerda, meio], [meio, direita]]) m.folha(bola, cor, [a[k], b[k], b[k + 1], a[k + 1]], 1, [0, 0, 0]);
  });
  bola.rotation.z = 0.35;
  grupo.add(bola);
}
function montarBarquinhoDeBrinquedo(m, grupo) {
  const barco = criarJunta(0, 0, 0);
  barco.rotation.y = 0.5;
  m.aneis(barco, VERMELHO, [{ y: 0.05, pontos: anelRedondo(8, 0.36, 0.14) }, { y: 0.32, pontos: anelRedondo(8, 0.56, 0.24), luz: 1.1 }]);
  m.aneis(barco, BRANCO, [{ y: 0.32, pontos: anelRedondo(8, 0.58, 0.25) }, { y: 0.39, pontos: anelRedondo(8, 0.58, 0.25) }]);
  m.tubo(barco, MADEIRA_ESCURA, [[0, 0.35, 0, 0.03], [0, 1.2, 0, 0.025]], { lados: 5 });
  m.folha(barco, BRANCO, [[0.05, 0.5, 0], [0.5, 0.5, 0.03], [0.05, 1.12, 0]], 1.08);
  m.folha(barco, AZUL, [[-0.05, 0.5, 0], [-0.36, 0.5, 0.03], [-0.05, 0.98, 0]], 1.08);
  m.folha(barco, AMARELO, [[0, 1.2, 0], [0.2, 1.13, 0], [0, 1.06, 0]], 1.15);
  grupo.add(barco);
}
function montarPolvoDePelucia(m, grupo) {
  const polvo = criarJunta(0, 0, 0);
  polvo.rotation.y = 0.45;
  m.ovo(polvo, ROXO, [0, 0.52, 0], [0.34, 0.36, 0.32], { lados: 12 });
  for (let i = 0; i < 8; i++) {
    const [x, z] = [Math.sin((i / 8) * VOLTA + 0.2), Math.cos((i / 8) * VOLTA + 0.2)];
    m.tubo(polvo, ROXO, [[x * 0.18, 0.28, z * 0.18, 0.1], [x * 0.38, 0.09, z * 0.38, 0.09], [x * 0.56, 0.12, z * 0.56, 0.05]], { contorno: CONTORNO_DO_CORPO });
  }
  for (const lado of [-1, 1]) {
    m.olho(polvo, lado * 0.13, 0.55, 0.3, 0.065, lado * 0.3);
    m.bochecha(polvo, lado * 0.21, 0.45, 0.27, 0.055);
  }
  // O lacinho
  for (const lado of [-1, 1]) m.folha(polvo, VERMELHO, [[0, 0.86, 0.12], [lado * 0.18, 0.96, 0.12], [lado * 0.18, 0.78, 0.12]], 1.15);
  m.ovo(polvo, AMARELO, [0, 0.86, 0.14], [0.05, 0.05, 0.04], { lados: 7 });
  grupo.add(polvo);
}

const MONTAGENS = {
  camaDeGraca: montarEsteira, camaDeMadeira: montarCamaDeMadeira, rede: montarRede, camaDeConcha: montarCamaDeConcha,
  tapeteDeFolha: montarTapeteDeFolha, tapeteDeEstrela: montarTapeteDeEstrela, tapeteDeOndas: montarTapeteDeOndas,
  quadro: montarQuadro, mapaDoTesouro: montarMapaDoTesouro, leme: montarLeme,
  mesaDeGraca: montarCaixote, mesaDeToco: montarMesaDeToco, mesaDeFrutas: montarMesaDeFrutas, aquario: montarAquario,
  luzDeGraca: montarCocoComVela, lampiao: montarLampiao, luzinhas: montarLuzinhas, aguaVivaDeLuz: montarAguaVivaDeLuz,
  bola: montarBola, barquinhoDeBrinquedo: montarBarquinhoDeBrinquedo, polvoDePelucia: montarPolvoDePelucia,
};
// { grupo, animar(tempo) ou null }, ou null se o lugar fica vazio
export function criarEnfeiteDoQuarto(id, opcoes) {
  if (!MONTAGENS[id]) return null;
  const grupo = new THREE.Group();
  grupo.name = 'quarto-' + id;
  const extras = MONTAGENS[id](criarMontador('quarto-' + id, opcoes), grupo) ?? {};
  const manter = extras.manter ?? [];
  achatarLugares(grupo, manter);
  for (const junta of manter) achatarLugares(junta, []);
  juntarPecasParadas(grupo, manter);
  return { grupo, animar: extras.animar ?? null };
}
