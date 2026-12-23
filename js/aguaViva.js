// Água-viva (GDD 12, versão 1.0.9, pedido do dono): mob da praia que flutua devagar e, perto,
// pisca (aviso) e solta um CHOQUE em volta dela (mobs.js, ataque 'choque'). Capturada, vira um
// guarda-chuva elétrico em cima da cabeça: cada toque dá um choque em área (mobPego.js).
// Modelo ilustrado: uma pele só, pintada (bichoPintado.js explica as peças e as pinturas). Sino listrado, tentáculos,
// babados e os raios do choque. Sem rosto (pedido do dono).
//
// Juntas: corpo (flutua), sino (pulsa), tentaculos (6), raios (grupo que gira e pisca).
import {
  criarModeloPintado, registrarBichoPintado, REALISMO, VOLTA, V, limitar, misturar, suave, mudar, vezes, tom, morro, nuvem, bolinhas, tubo,
} from './bichoPintado.js';

const ALTURA_DO_SINO = 0.34; // onde fica a borda do sino (os tentáculos descem dela)

function montar(bicho) {
  const R = REALISMO;
  const corpo = bicho.junta(null, 0, 0.34, 0), sino = bicho.junta(corpo, 0, 0, 0), raios = bicho.junta(corpo, 0, 0, 0), tentaculos = Array.from({ length: 6 }, (_, i) => { const a = (i + 0.5) / 6 * VOLTA, t = bicho.junta(corpo, Math.sin(a) * 0.13, 0.01, Math.cos(a) * 0.13, a); t.rotation.order = 'YXZ'; return t; });
  const SINO = tom([201, 164, 255], [190, 158, 226], R), LISTRA = tom([172, 124, 240], [120, 40, 108], R), CLARO = tom([242, 224, 255], [250, 232, 250], R), ROSA = tom([255, 154, 208], [232, 120, 156], R);
  // Primeiro o que fica dentro (opaco), depois o sino transparente
  bicho.peca('tentaculo', [0, 256, 96, 256], { traco: 0.5, f: tubo([[0, 0.012, 0.045, 0.017], [0, -0.07, 0.066, 0.014], [0, -0.15, 0.05, 0.012], [0, -0.23, 0.07, 0.009], [0, -0.31, 0.06, 0.002]], [0, 0, 1]), colunas: 4, linhas: 4, onde: tentaculos.map((j) => ({ junta: j })), pintar(t) { const { u, v, c } = t; c.splice(0, 3, ...ROSA); mudar(c, LISTRA, suave(0.3, 1, v) * 0.5 * R); const n = Math.abs((v * 26) % 1 - 0.5); mudar(c, CLARO, suave(0.25, 0.1, n) * 0.6 * R + suave(0.4, 0.5, Math.abs(u - 0.5)) * 0.4); } });
  bicho.peca('babado', [96, 256, 160, 256], { f: (u, v) => { const l = (u - 0.5) * misturar(0.115, 0.045, v), o = Math.sin(v * 17 + u * 2.5) * 0.02 * (0.3 + v); return V(l, 0.075 - v * 0.36, 0.0 + o * Math.cos(u * 6) + 0.02 * Math.sin(v * 6)); }, colunas: 2, linhas: 7, tipo: 'folha', onde: tentaculos.map((j) => ({ junta: j, lugar: [0, 0, -0.085] })), pintar(t) { const { u, v, c } = t, q = Math.abs(u - 0.5) * 2, onda = 0.86 + 0.13 * Math.sin(v * 58 + (u > 0.5 ? 2 : 0)) * misturar(0.7, 1, R); c.splice(0, 3, ...CLARO); mudar(c, ROSA, misturar(0.55, 0.75, R) * suave(1, 0.2, q)); mudar(c, LISTRA, suave(0.6, 0.86, q) * 0.55 * R); vezes(c, 0.9 + 0.2 * nuvem([u * 6, v * 26, 0], 2)); t.alfa = q < onda && v < 0.985 - 0.05 * q ? 1 : 0; } });
  const perfil = [[0.0, 0.245], [0.075, 0.236], [0.135, 0.2], [0.182, 0.14], [0.206, 0.07], [0.212, 0.012], [0.196, -0.012], [0.13, 0.035], [0.0, 0.07]];
  const f = (u, v) => { const n = perfil.length - 1, k = limitar(v) * n, i = Math.min(n - 1, Math.floor(k)), q = k - i, L = (j, e) => perfil[limitar(j, 0, n)][e], cr = (e) => 0.5 * (2 * L(i, e) + (L(i + 1, e) - L(i - 1, e)) * q + (2 * L(i - 1, e) - 5 * L(i, e) + 4 * L(i + 1, e) - L(i + 2, e)) * q * q + (3 * L(i, e) - L(i - 1, e) - 3 * L(i + 1, e) + L(i + 2, e)) * q * q * q), g = u * VOLTA, borda = morro(v, 0.66, 0.12), r = Math.max(0, cr(0)) * (1 + 0.035 * borda * Math.cos(g * 8)); return V(Math.sin(g) * r, cr(1) - 0.012 * borda * Math.cos(g * 8), Math.cos(g) * r); };
  bicho.peca('sino', [0, 0, 512, 256], { f, colunas: 16, linhas: [0, 0.14, 0.27, 0.4, 0.53, 0.65, 0.78, 1], onde: [{ junta: sino }], pintar(t) {
    const { u, v, p, c } = t, g = u * VOLTA; c.splice(0, 3, ...SINO);
    const raio16 = Math.abs(((u * 16) % 1) - 0.5) * 2, larga = misturar(0.12, 0.42, suave(0.1, 0.6, v)); const listra = suave(larga + 0.12, larga - 0.05, raio16) * suave(0.16, 0.3, v) * suave(0.72, 0.6, v); mudar(c, LISTRA, listra * misturar(0.42, 0.8, suave(0.1, 0.6, R)) * (0.7 + 0.6 * (nuvem(p, 30) - 0.3)));
    const m = bolinhas(u * 40, v * 18, 40); mudar(c, CLARO, suave(0.2, 0.08, m.d) * (m.sorte > 0.4 ? 0.7 : 0) * R * suave(0.62, 0.5, v)); mudar(c, CLARO, suave(0.2, 0.02, v) * 0.5); mudar(c, LISTRA, morro(v, 0.64, 0.035) * 0.55); mudar(c, CLARO, morro(v, 0.585, 0.02) * 0.6);
    const s = 1 - suave(0.15, 0.55, R); if (s > 0) for (const [x, z, r] of [[0.06, -0.03, 0.022], [-0.075, -0.055, 0.02], [0.02, -0.11, 0.018], [-0.03, 0.055, 0.016], [0.13, 0.02, 0.018], [-0.14, 0.01, 0.016]]) mudar(c, CLARO, v < 0.5 ? suave(r + 0.003, r - 0.003, Math.hypot(p[0] - x, p[2] - z)) * s : 0);
    if (v > 0.72) { mudar(c, ROSA, 0.6); vezes(c, 0.85); } } });
  // Os raios do choque: a pose do jogo aumenta e encolhe o grupo
  const pontas = Array.from({ length: 6 }, (_, i) => bicho.junta(raios, 0, 0.03, 0, i / 6 * VOLTA));
  bicho.peca('raio', [456, 256, 56, 100], { traco: 0.5, f: tubo([[0, 0, 0.2, 0.02], [0.045, 0.05, 0.29, 0.017], [-0.035, -0.04, 0.38, 0.014], [0.03, 0.02, 0.47, 0.01], [0, -0.02, 0.56, 0.001]]), colunas: 3, linhas: 4, onde: pontas.map((j) => ({ junta: j })), pintar(t) { t.c.splice(0, 3, ...tom([255, 242, 122], [214, 240, 255], R)); mudar(t.c, [255, 255, 255], 0.4 * R); } });
  return { escala: 1.1, partes: { corpo, sino, tentaculos, raios } };
}
registrarBichoPintado('aguaViva', montar);

// opcoes: { usarCurvatura, materialUnico (silhueta) }. Devolve { modelo, partes }
export const criarModeloDaAguaViva = (opcoes = {}) => criarModeloPintado('aguaViva', opcoes);

// Pose da água-viva a cada quadro (valores do mob, mobs.js):
// - tempoVivo: segundos de vida (ela flutua e pulsa mesmo parada); fasePasso / corrida: nadando;
// - aviso: 0 a 1, o sino aperta e treme, faíscas pequenas;
// - choque: 0 a 1, os raios estalam em volta e os tentáculos abrem.
export function posarAguaViva(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, choque = 0 }) {
  const tempo = tempoVivo + fasePasso * 0.3;
  const pulso = Math.sin(tempo * (4 + 4 * corrida)) * 0.07 + Math.sin(tempo * 40) * 0.05 * aviso;
  partes.sino.scale.set(1 + pulso - 0.08 * aviso, 1 - pulso + 0.05 * aviso, 1 + pulso - 0.08 * aviso);
  partes.corpo.position.y = ALTURA_DO_SINO + Math.sin(tempo * 2) * 0.04 - 0.05 * aviso + 0.04 * choque;
  partes.corpo.rotation.x = 0.15 * corrida;
  partes.tentaculos.forEach((tentaculo, i) => {
    tentaculo.rotation.x = Math.sin(tempo * 3 + i * 1.3) * 0.25 - 0.2 * corrida - 0.6 * choque;
  });
  const faisca = Math.max(choque, aviso > 0.6 ? 0.6 * aviso : 0);
  partes.raios.visible = faisca > 0.05;
  const tamanho = Math.max(0.01, faisca * (0.75 + 0.25 * Math.sin(tempo * 55)));
  partes.raios.scale.set(tamanho, tamanho, tamanho);
  partes.raios.rotation.y = Math.floor(tempo * 18) * 0.7; // pula de lugar: parece estalar
}
