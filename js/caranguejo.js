// Caranguejo (GDD 12, versão 1.0.8, pedido do dono): mob da praia que corre DE LADO, rápido, e
// belisca com as pinças (mobs.js, ataque 'pinca'). Capturado, o personagem belisca os inimigos
// com ele: golpes curtos e rápidos de perto (mobPego.js).
// Modelo ilustrado: uma pele só, pintada (bichoPintado.js explica as peças e as pinturas). 4 pares de patas presos na
// casca, pinças com o dedo de baixo que abre, olhos em talos. Olha para +z. Correndo, o corpo todo gira de lado.
//
// Juntas: giro (o corpo todo), corpo, garras (2) com dedos (2), patas (8).
import {
  criarModeloPintado, registrarBichoPintado, REALISMO, VOLTA, V, limitar, misturar, suave, mudar, vezes, tom, morro, mancha, nuvem, bolinhas, tubo, ovo, pintorDoOlho,
} from './bichoPintado.js';

const ALTURA_DO_CORPO = 0.16;
const LADOS = [-1, 1]; // o índice 0 é o lado de x negativo

function montar(bicho) {
  const R = REALISMO;
  const corpo0 = bicho.junta(null, 0, 0, 0), corpo = bicho.junta(corpo0, 0, 0.16, 0), garras = [], dedos = [], palmas = [], patas = [];
  for (const l of LADOS) { const g = bicho.junta(corpo, l * 0.16, 0.02, 0.08), p = bicho.junta(g, l * 0.07, 0.05, 0.2); garras.push(g); palmas.push(p); dedos.push(bicho.junta(p, 0, -0.025, 0.06)); }
  const PATAS = [[0.05, 0.42, 0.97], [0.008, 0.1, 1.06], [-0.038, -0.24, 1.04], [-0.08, -0.66, 0.92]]; // z da raiz, para onde abre (radianos; positivo é para a frente) e tamanho
  for (const l of LADOS) for (const [z] of PATAS) { const p = bicho.junta(corpo, 0, 0, z, 0); p.userData.lado = l; patas.push(p); }
  const CASCA = tom([255, 106, 60], [186, 50, 26], R), ESCURO = tom([214, 62, 34], [74, 16, 20], R), CREME = tom([255, 214, 160], [246, 206, 150], R), PINCA = tom([255, 74, 46], [204, 46, 24], R), BARRIGA = tom([255, 200, 154], [240, 214, 178], R);
  const salpicar = (t, x, y, volta, forca) => { const m = bolinhas(x, y, volta), raio = 0.1 + 0.18 * m.sorte; mudar(t.c, CREME, suave(raio + 0.07, raio - 0.03, m.d) * forca * R); };
  const casca = (u, v) => { const g = u * VOLTA, s = Math.sin(g), c = Math.cos(g), k = Math.sin(limitar(v / 0.62) * Math.PI / 2), r = v < 0.62 ? k : 1 - ((v - 0.62) / 0.38) ** 1.6, y = v < 0.62 ? 0.02 + 0.1 * Math.pow(Math.max(0, Math.cos(limitar(v / 0.62) * Math.PI / 2)), 0.75) : 0.02 - 0.075 * suave(0.62, 0.88, v), q = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.8); return V(q(s) * 0.238 * r * (1 + 0.1 * c), y, q(c) * 0.158 * r - 0.004); };
  bicho.peca('carapaca', [0, 0, 512, 208], { f: casca, colunas: 14, linhas: [0, 0.2, 0.42, 0.62, 0.8, 1], onde: [{ junta: corpo }], pintar(t) {
    const { u, v, p, c } = t, ax = Math.abs(p[0]); c.splice(0, 3, ...CASCA);
    if (v < 0.7) { mudar(c, ESCURO, mancha(nuvem(p, 13), 0.55, R) * 0.75 * R); mudar(c, ESCURO, suave(0.55, 0.3, v) * 0.35 * R); const sulco = morro(p[2] + 0.02 - ax * 0.35, 0, 0.009) * suave(0.16, 0.1, ax) + morro(ax - 0.055, 0, 0.007) * suave(0.07, 0.02, Math.abs(p[2] + 0.03)); mudar(c, ESCURO, limitar(sulco) * misturar(0.75, 0.8, R)); salpicar(t, u * 46, v * 15, 46, 0.75);
      for (const [x, z, r] of [[0.105, -0.055, 0.021], [0.15, 0.0, 0.016], [0.1, 0.06, 0.014]]) mudar(c, CREME, suave(r + 0.003, r - 0.003, Math.hypot(ax - x, p[2] - z)) * (1 - suave(0.15, 0.5, R)) * 0.9);
      mudar(c, CREME, morro(v, 0.6, 0.035) * suave(0.35, 0.15, Math.abs((u * 34) % 1 - 0.5)) * 0.8 * misturar(0, 1, suave(0.1, 0.6, R))); }
    else { c.splice(0, 3, ...BARRIGA); vezes(c, 1 - 0.3 * morro((p[2] * 26) % 1, 0.5, 0.16) * suave(0.7, 0.8, v)); } const boca = suave(0.0075, 0.004, Math.abs(p[1] + 0.004 - 9 * ax * ax)) * suave(0.05, 0.044, ax) * suave(0.1, 0.12, p[2]); mudar(c, [92, 22, 24], boca * 0.9); /* sorrisinho */ } });
  bicho.peca('talo', [0, 208, 64, 48], { traco: 0.45, f: tubo([[0, 0, 0, 0.017], [0.006, 0.06, 0.012, 0.014], [0.01, 0.115, 0.02, 0.017]], [0, 0, 1]), colunas: 4, linhas: 1, onde: LADOS.map((l) => ({ junta: corpo, espelho: l < 0, lugar: [l * 0.06, 0.085, 0.1] })), pintar(t) { t.c.splice(0, 3, ...CASCA); vezes(t.c, 0.85 + 0.2 * t.v); } });
  bicho.peca('olho', [64, 208, 160, 100], { f: ovo([0, 0, 0], [0.037, 0.042, 0.037], [0.12, 0.12, 1], [1, 0, 0]), colunas: 9, linhas: [0, 0.22, 0.45, 0.7, 1], tipo: 'olho', onde: LADOS.map((l) => ({ junta: corpo, espelho: l < 0, lugar: [l * 0.071, 0.222, 0.122] })), pintar: pintorDoOlho({ iris: [92, 52, 40], irisDeFora: [40, 20, 24], pele: () => ESCURO, ate: 1, tamanho: 1.12 }) });
  const pintarBraco = (t) => { const { u, v, p, c } = t; c.splice(0, 3, ...CASCA); mudar(c, ESCURO, mancha(nuvem(p, 22), 0.52, R) * 0.7 * R); mudar(c, CREME, morro(v, 0.5, 0.05) * 0.5); vezes(c, 0.82 + 0.25 * suave(0.5, 0.1, Math.abs(u - 0) < 0.5 ? u : 1 - u)); salpicar(t, u * 9, v * 8, 9, 0.5); };
  bicho.peca('braco', [224, 208, 112, 100], { traco: 0.7, f: tubo([[-0.03, -0.01, -0.02, 0.026], [0.05, 0.02, 0.035, 0.034], [0.085, 0.035, 0.085, 0.03], [0.075, 0.045, 0.15, 0.028]]), colunas: 5, linhas: 3, onde: garras.map((g, i) => ({ junta: g, espelho: i === 0 })), pintar: pintarBraco });
  bicho.peca('palma', [336, 208, 176, 144], { f: tubo([[0, 0, -0.075, 0.012], [0, 0.0, -0.05, 0.05, 1.05], [0.006, 0.002, 0.0, 0.074, 1.12], [0.004, 0.0, 0.055, 0.062, 1.12], [0, 0, 0.09, 0.026, 1.4]]), colunas: 8, linhas: [0, 0.2, 0.45, 0.72, 1], onde: palmas.map((g, i) => ({ junta: g, espelho: i === 0 })), pintar(t) { const { u, v, p, c } = t, cima = suave(-0.05, 0.05, p[1]); c.splice(0, 3, ...PINCA); mudar(c, CREME, (1 - cima) * misturar(0.35, 0.75, R)); mudar(c, ESCURO, mancha(nuvem(p, 18, 9), 0.58, R) * 0.7 * R * cima); salpicar(t, u * 18, v * 11, 18, 0.7 * cima); for (const [y, z] of [[0.035, 0.0], [0.0, 0.03]]) mudar(c, CREME, suave(0.017, 0.012, Math.hypot(p[1] - y, p[2] - z)) * (1 - suave(0.15, 0.5, R)) * 0.85); } });
  const pintarDedo = (t) => { const { v, p, c } = t; c.splice(0, 3, ...PINCA); mudar(c, tom([255, 236, 208], [250, 238, 214], R), suave(0.42, 0.62, v + (nuvem(p, 40) - 0.5) * 0.3 * R)); mudar(c, [40, 22, 26], suave(0.84, 0.95, v) * R); };
  const dedo = (s) => tubo([[0, 0, -0.012, 0.034], [0, s * 0.024, 0.045, 0.028], [0, s * 0.024, 0.09, 0.018], [0, -s * 0.002, 0.13, 0.002]]);
  bicho.peca('dedoDeCima', [0, 256, 64, 96], { traco: 0.6, f: dedo(1), colunas: 5, linhas: 3, onde: palmas.map((j) => ({ junta: j, lugar: [0, 0.026, 0.06] })), pintar: pintarDedo }); bicho.peca('dedoDeBaixo', [64, 308, 80, 96], { traco: 0.6, f: dedo(-0.8), colunas: 5, linhas: 3, onde: dedos.map((j) => ({ junta: j })), pintar: pintarDedo });
  // Pata: coxa grossa que sobe, joelho, canela que desce e a unha no chão
  const pintarPata = (t) => { const { u, v, p, c } = t; c.splice(0, 3, ...CASCA); mudar(c, ESCURO, suave(0.4, 0.5, Math.abs(u - 0.5)) * -0 + suave(0.18, 0.02, Math.abs(u - 0.5)) * 0.35); for (const n of [0.46, 0.72]) { mudar(c, CREME, morro(v, n, 0.035) * 0.8); mudar(c, ESCURO, morro(v, n + 0.055, 0.018) * 0.6); } mudar(c, CREME, suave(0.1, 0.04, Math.abs(u < 0.5 ? u : 1 - u)) * suave(0.08, 0.14, v) * suave(0.4, 0.34, v) * 0.35); mudar(c, tom([150, 34, 26], [48, 20, 24], R), suave(0.86, 0.96, v)); };
  PATAS.forEach(([z, abre, k], i) => { const d = (x, y, raio, achata) => [0.115 + Math.cos(abre) * x * k, y, Math.sin(abre) * x * k, raio, achata];
    bicho.peca('pata' + i, [144, 352, 368, 160], { traco: 0.55, f: tubo([d(0, -0.012, 0.03), d(0.055, 0.012, 0.038, 1.15), d(0.13, 0.052, 0.037, 1.2), d(0.175, 0.048, 0.03, 1.1), d(0.215, -0.025, 0.026, 1.1), d(0.238, -0.09, 0.018), d(0.252, -0.158, 0.003)], [0, 1, 0.01]), colunas: 5, linhas: [0, 0.2, 0.4, 0.53, 0.7, 0.86, 1], onde: LADOS.map((l, q) => ({ junta: patas[q * 4 + i], espelho: l < 0 })), pintar: i ? null : pintarPata }); });
  return { escala: 1.15, partes: { giro: corpo0, corpo, garras, dedos, patas }, ajeitarPose: () => { for (const p of patas) { p.rotation.z *= 0.45; p.rotation.y *= 0.7; } } }; // a pata nova é mais comprida: balança menos para não sair do chão
}
registrarBichoPintado('caranguejo', montar);

// opcoes: { usarCurvatura, materialUnico (silhueta) }. Devolve { modelo, partes }
export const criarModeloDoCaranguejo = (opcoes = {}) => criarModeloPintado('caranguejo', opcoes);

// Pose do caranguejo a cada quadro (valores do mob, mobs.js):
// - fasePasso / corrida: patas correndo; correndo, o corpo gira de lado;
// - aviso: 0 a 1, levanta as pinças abertas;
// - pinca: 0 a 1, as pinças vão para a frente e fecham (o beliscão).
export function posarCaranguejo(partes, { fasePasso = 0, corrida = 0, aviso = 0, pinca = 0 }) {
  partes.giro.rotation.y = (Math.PI / 2) * corrida;
  const passo = fasePasso * 1.6;
  partes.corpo.position.y = ALTURA_DO_CORPO + Math.abs(Math.sin(passo)) * 0.02 * (0.3 + corrida);
  partes.corpo.rotation.z = Math.sin(passo) * 0.06 * corrida;
  partes.patas.forEach((pata, i) => {
    const balanco = Math.sin(passo + i * 1.3) * (0.15 + 0.35 * corrida);
    pata.rotation.z = balanco * pata.userData.lado;
    pata.rotation.y = Math.cos(passo + i * 1.3) * 0.25 * corrida;
  });
  partes.garras.forEach((garra, i) => {
    const lado = i === 0 ? -1 : 1;
    garra.rotation.x = -0.7 * aviso + 0.3 * pinca;
    garra.rotation.y = lado * 0.25 * aviso - lado * 0.2 * pinca;
    garra.position.z = 0.08 + 0.08 * pinca;
  });
  const abertura = Math.max(0, 0.7 * aviso - 0.9 * pinca);
  for (const dedo of partes.dedos) dedo.rotation.x = abertura;
  partes.ajeitarPose();
}
