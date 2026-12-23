// Arraia (GDD 12, versão 1.0.9, pedido do dono): mob da praia que desliza rente à areia,
// rápida; perto, levanta o rabo (aviso) e dá uma RABADA com o ferrão por cima do corpo, de longe
// e estreita (mobs.js, ataque 'ferrao'). Capturada, o personagem SURFA nela: cada toque é um
// deslize rápido que atropela os inimigos do caminho (mobPego.js).
// Modelo ilustrado: uma pele só, pintada (bichoPintado.js explica as peças e as pinturas). As asas ondulam com o corpo
// e o rabo é um chicote de 3 juntas, com o espinho na ponta. Olha para +z.
//
// Juntas: corpo, asas (2), rabo (a pose do jogo mexe nele; as outras duas seguem atrasadas).
import {
  criarModeloPintado, registrarBichoPintado, REALISMO, VOLTA, V, limitar, suave, mudar, vezes, tom, morro, mancha, nuvem, bolinhas, tubo, ovo, pintorDoOlho,
} from './bichoPintado.js';

const ALTURA_DO_CORPO = 0.07;
const LADOS = [-1, 1]; // o índice 0 é o lado de x negativo

function montar(bicho) {
  const R = REALISMO;
  const corpo = bicho.junta(null, 0, 0.07, 0), asas = LADOS.map((l) => bicho.junta(corpo, l * 0.07, 0, 0)), rabo = bicho.junta(corpo, 0, 0, -0.16), rabo2 = bicho.junta(rabo, 0, 0.004, -0.17), rabo3 = bicho.junta(rabo2, 0, 0, -0.17);
  const COSTAS = tom([79, 179, 200], [104, 122, 104], R), ESCURO = tom([48, 140, 172], [58, 66, 56], R), PINTA = tom([200, 240, 244], [54, 168, 240], R), ANEL = tom([110, 206, 222], [18, 52, 96], R), BAIXO = tom([236, 250, 250], [246, 238, 226], R);
  const beira = [[0, 0.19], [0.06, 0.18], [0.15, 0.13], [0.265, 0.045], [0.375, -0.045], [0.33, -0.11], [0.2, -0.14], [0.08, -0.17], [0, -0.178]], contorno = (g) => { const k = limitar(Math.abs(g) / Math.PI) * 8, i = Math.min(7, Math.floor(k)), q = k - i, L = (j) => { const e = j < 0 ? -j : j > 8 ? 16 - j : j, s = j < 0 || j > 8 ? -1 : 1; return [beira[e][0] * s, beira[e][1]]; }, [a, p, c, d] = [L(i - 1), L(i), L(i + 1), L(i + 2)]; return [0, 1].map((e) => 0.5 * (2 * p[e] + (c[e] - a[e]) * q + (2 * a[e] - 5 * p[e] + 4 * c[e] - d[e]) * q * q + (3 * p[e] - a[e] - 3 * c[e] + d[e]) * q * q * q)); };
  const f = (u, v) => { const g = (u - 0.5) * VOLTA, [x, z] = contorno(g), cima = v < 0.7, q = cima ? v / 0.7 : 1 - (v - 0.7) / 0.3, d = q, X = Math.sign(g) * x * d, Z = z * d, grosso = Math.exp(-((X / 0.1) ** 2)) * Math.exp(-(((Z - 0.02) / 0.15) ** 2)), some = Math.sqrt(Math.max(0, 1 - q ** 3)); return V(X, cima ? (0.014 + 0.062 * grosso) * some : -(0.01 + 0.022 * grosso) * some, Z); };
  const puxa = (p) => { const w = suave(0.05, 0.17, Math.abs(p.x)); return w > 0 ? [[asas[p.x < 0 ? 0 : 1], w], [corpo, 1 - w]] : [[corpo, 1]]; };
  bicho.peca('corpo', [0, 0, 512, 352], { f, colunas: 24, linhas: [0, 0.2, 0.4, 0.58, 0.7, 0.86, 1], onde: [{ junta: corpo }], puxa, pintar(t) {
    const { v, p, c } = t, ax = Math.abs(p[0]);
    if (v < 0.72) { c.splice(0, 3, ...COSTAS); mudar(c, ESCURO, mancha(nuvem(p, 9), 0.55, R) * 0.65 * R); mudar(c, tom([79, 179, 200], [176, 170, 136], R), mancha(nuvem(p, 26, 8), 0.6, R) * 0.5 * R); vezes(c, 1 + (nuvem(p, 70) - 0.5) * 0.25 * R);
      if (R > 0.3) { const m = bolinhas(ax * 26 + 0.3, p[2] * 26, 0, 0.75), raio = 0.17 + 0.17 * m.sorte, s = suave(0.3, 0.46, R) * suave(0.985, 0.9, v / 0.7); mudar(c, ANEL, suave(raio + 0.16, raio + 0.05, m.d) * 0.85 * s); mudar(c, PINTA, suave(raio + 0.04, raio - 0.03, m.d) * s); }
      const s = 1 - suave(0.2, 0.46, R); if (s > 0) for (const [x, z, r] of [[0.19, 0.02, 0.021], [0.265, -0.035, 0.018], [0.15, -0.07, 0.018], [0.225, -0.085, 0.012], [0.12, 0.06, 0.012]]) mudar(c, PINTA, suave(r + 0.002, r - 0.002, Math.hypot(ax - x, p[2] - z)) * s);
      const espinha = suave(0.6, 0.3, Math.hypot(Math.abs(((p[2] * 34) % 1 + 1) % 1 - 0.5) * 2, ax * 120)) * suave(0.08, 0.02, p[2]); mudar(c, BAIXO, espinha * 0.7 * R); const espiraculo = suave(0.014, 0.008, Math.hypot((ax - 0.058) * 0.8, p[2] - 0.028)); mudar(c, [24, 30, 36], espiraculo * 0.85 * suave(0.1, 0.4, R)); vezes(c, 1 - morro(ax, 0.1, 0.03) * 0.14 * R); mudar(c, tom([150, 222, 234], [92, 150, 180], R), suave(0.655, 0.695, v) * 0.7); }
    else { c.splice(0, 3, ...BAIXO); for (let i = 0; i < 5; i++) mudar(c, [150, 90, 96], suave(0.004, 0.002, Math.abs(p[2] - 0.05 + i * 0.022)) * suave(0.02, 0.012, Math.abs(ax - 0.06)) * 0.7); mudar(c, [120, 50, 64], suave(0.005, 0.003, Math.abs(p[2] - 0.11 - 6 * ax * ax)) * suave(0.04, 0.034, ax)); mudar(c, COSTAS, suave(0.8, 0.71, v) * 0.6); } } });
  bicho.peca('olho', [0, 352, 200, 128], { f: ovo([0, 0, 0], [0.033, 0.034, 0.035], [0.42, 0.75, 0.75], [1, 0, 0], 0.62), colunas: 10, linhas: [0, 0.3, 0.62, 1], tipo: 'olho', onde: LADOS.map((l) => ({ junta: corpo, espelho: l < 0, lugar: [l * 0.05, 0.056, 0.073] })), pintar: pintorDoOlho({ iris: [214, 190, 90], irisDeFora: [110, 96, 40], pele: () => ESCURO, ate: 0.62, tamanho: 0.98 }) });
  // Rabo de chicote: nasce largo e chato dentro do corpo e afina até a ponta. Três juntas, para dobrar em curva
  const puxaRabo = (p) => { const z = -p.z, a = suave(-0.05, 0.03, z), q = suave(0.11, 0.23, z), w = suave(0.28, 0.4, z); return z < 0.03 ? [[rabo, a], [corpo, 1 - a]] : [[rabo, 1 - q], [rabo2, q * (1 - w)], [rabo3, q * w]].filter((x) => x[1] > 0.001); };
  bicho.peca('rabo', [200, 352, 312, 96], { traco: 0.6, f: tubo([[0, 0.004, 0.09, 0.05, 0.42], [0, 0.004, 0.03, 0.044, 0.55], [0, 0.003, -0.04, 0.031, 0.75], [0, 0.004, -0.13, 0.022, 0.95], [0, 0.004, -0.23, 0.0175], [0, 0.004, -0.33, 0.0145], [0, 0.004, -0.42, 0.0125], [0, 0.004, -0.455, 0]]), colunas: 6, linhas: [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.85, 1], onde: [{ junta: rabo }], puxa: puxaRabo, pintar(t) { const { u, v, p, c } = t; c.splice(0, 3, ...COSTAS); mudar(c, ESCURO, mancha(nuvem(p, 20), 0.5, R) * 0.6 * R); mudar(c, BAIXO, suave(0.2, 0.1, Math.abs(u - 0.5)) * suave(0.95, 0.6, v) * 0.75); mudar(c, PINTA, suave(0.33, 0.23, Math.abs((v * 11) % 1 - 0.5)) * suave(0.46, 0.52, v) * 0.75); mudar(c, ESCURO, suave(0.86, 0.95, v) * 0.6); } });
  // Espinho: na ponta da cauda, com farpas dos dois lados
  bicho.peca('ferrao', [200, 448, 200, 64], { traco: 0.5, f: tubo([[0, 0.004, -0.058, 0.004], [0, 0.004, -0.075, 0.0235, 0.75], [0, 0.005, -0.1, 0.021, 0.7], [0, 0.009, -0.15, 0.0135, 0.7], [0, 0.017, -0.215, 0]]), colunas: 6, linhas: [0, 0.22, 0.48, 0.74, 1], onde: [{ junta: rabo3 }], pintar(t) { const { u, v, c } = t; c.splice(0, 3, ...tom([255, 240, 192], [238, 224, 190], R)); mudar(c, [204, 140, 84], suave(0.3, 0.16, Math.abs((v * 7) % 1 - 0.5)) * suave(0.13, 0.05, Math.abs(Math.abs(u - 0.5) - 0.25)) * suave(0.2, 0.28, v) * 0.85); mudar(c, [214, 146, 88], suave(0.24, 0.12, v) * 0.85); } });
  // O chicote: as juntas de trás seguem a da frente, atrasadas; no ataque o rabo faz um arco por cima do corpo
  return { escala: 1.15, partes: { corpo, asas, rabo }, ajeitarPose: (tempo) => { const ergue = Math.max(0, rabo.rotation.x - 0.12), lado = rabo.rotation.y; rabo.rotation.x = 0.05 + ergue * 0.78; rabo2.rotation.x = -0.03 + ergue * 0.52; rabo3.rotation.x = -0.02 + ergue * 0.44; const onda = Math.min(1, 1 / (1 + ergue * 3)); rabo2.rotation.y = lado * 0.7 + Math.sin(tempo * 2.1 - 1) * 0.22 * onda; rabo3.rotation.y = lado * 0.5 + Math.sin(tempo * 2.1 - 2) * 0.32 * onda; } };
}
registrarBichoPintado('arraia', montar);

// opcoes: { usarCurvatura, materialUnico (silhueta) }. Devolve { modelo, partes }
export const criarModeloDaArraia = (opcoes = {}) => criarModeloPintado('arraia', opcoes);

// Pose da arraia a cada quadro (valores do mob, mobs.js):
// - tempoVivo / fasePasso / corrida: as asas ondulam (mais rápido deslizando);
// - aviso: 0 a 1, levanta o rabo; ferrao: 0 a 1, o rabo passa por cima do corpo e bate na frente.
export function posarArraia(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, ferrao = 0 }) {
  const tempo = tempoVivo * 3 + fasePasso * 0.6;
  const batida = Math.sin(tempo) * (0.12 + 0.25 * corrida);
  partes.asas[0].rotation.z = -batida; // esquerda
  partes.asas[1].rotation.z = batida;
  partes.corpo.position.y = ALTURA_DO_CORPO + Math.sin(tempo + 1) * 0.015 + 0.03 * corrida;
  partes.corpo.rotation.x = -0.15 * ferrao;
  partes.rabo.rotation.x = 0.12 + 0.9 * aviso + 1.6 * ferrao;
  partes.rabo.rotation.y = Math.sin(tempo * 0.7) * 0.25 * (1 - aviso) * (1 - ferrao);
  partes.ajeitarPose(tempoVivo + fasePasso * 0.2); // o rabo vira chicote
}
