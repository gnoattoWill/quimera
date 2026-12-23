// Tamarutaca (camarão boxeador) em 5 níveis de realismo, sempre com a mesma forma e sem contorno.
//   const chefe = criarTamarutaca(4);  cena.add(chefe.grupo);  chefe.animar(tempo, 'guarda');
// Olha para +z, com os pés em y = 0 e ~2,3 de altura.
import * as THREE from 'three';
import { abrirOficina, celulas } from './kit.js';
import { abrirDetalhes, criarFaixaDaPele, criarTraco, pintarRachadura, pintarCicatriz } from './grotesco.js';
import { NIVEIS, DUAS_VOLTAS, V, limitar, suave, misturar, mudarCor, sortear, pintar, criarMaterial as montarMaterial, TINTA as tinta, criarTubo, criarPlaca, criarCalota, contarTriangulos } from './estilo.js';

// As cores do modelo de antes: carapaça de musgo escuro, barriga de osso velho, luvas de couro ressecado
const CARAPACA = [84, 116, 102], ESCURO = [46, 66, 66], CLARO = [138, 162, 134], OSSO_VELHO = [160, 146, 112], COURO = [160, 62, 48], PUNHO = [156, 112, 66], VERDE_VELHO = [116, 148, 66], LARANJA_VELHO = [176, 104, 48], CREME = [230, 220, 180], NOITE = [22, 28, 34];

// ---------- Corpo: um tubo ao longo da coluna, da cauda ao focinho ----------
const COLUNA = [V(0, 0.22, -1.2), V(0, 0.27, -0.86), V(0, 0.38, -0.54), V(0, 0.62, -0.26), V(0, 0.96, -0.14), V(0, 1.32, -0.08), V(0, 1.66, 0.08), V(0, 1.82, 0.38), V(0, 1.78, 0.62)]; // corcunda e barriguda
const GOMOS = [0, 0.09, 0.18, 0.27, 0.36, 0.45, 0.53, 0.6]; // onde cada placa começa (0 = cauda, 1 = focinho)
const LARGURA = [[0, 0.2, 0.13], [0.1, 0.3, 0.2], [0.3, 0.44, 0.34], [0.45, 0.49, 0.41], [0.6, 0.47, 0.39], [0.69, 0.54, 0.43], [0.78, 0.5, 0.4], [0.87, 0.37, 0.31], [0.94, 0.34, 0.27], [0.97, 0.3, 0.22], [1, 0.2, 0.15]];
function medirLargura(u, i) { let k = 0; while (k < LARGURA.length - 2 && u > LARGURA[k + 1][0]) k++; const p = suave(LARGURA[k][0], LARGURA[k + 1][0], u); return misturar(LARGURA[k][i], LARGURA[k + 1][i], p); }
function criarCorpo() {
  const curva = new THREE.CatmullRomCurve3(COLUNA), LADOS = 10, linhas = [];
  GOMOS.forEach((g, i) => { if (i < GOMOS.length - 1) linhas.push([g, 1.1], [GOMOS[i + 1] - 0.006, 0.97]); }); // cada placa cobre a de trás
  linhas.push([0.6, 1.12], [0.68, 1], [0.76, 1], [0.84, 1], [0.91, 1], [0.965, 1], [1, 1], [1, 0.02]);
  const pos = [], uv = [], indices = [];
  for (const [u, folga] of linhas) { const p = curva.getPointAt(u), t = curva.getTangentAt(u), rx = medirLargura(u, 1) * folga, ry = medirLargura(u, 2) * folga;
    for (let j = 0; j <= LADOS; j++) { const a = (j / LADOS) * DUAS_VOLTAS, x = -Math.sin(a) * rx, n = -Math.cos(a) * ry; pos.push(x, p.y + t.z * n, p.z - t.y * n); uv.push(u, j / LADOS); } } // v: 0 barriga, 0.5 costas
  for (let i = 0; i < linhas.length - 1; i++) for (let j = 0; j < LADOS; j++) { const a = i * (LADOS + 1) + j, b = a + LADOS + 1; indices.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals(); return g;
}
// Rachaduras com a carne aparecendo e cicatrizes claras: [ao longo do corpo, em volta (0.25 = lado direito dela, 0.75 = esquerdo)]
const RACHADURAS = [[[0.36, 0.69], [0.4, 0.75], [0.44, 0.7], [0.49, 0.76], [0.54, 0.72]], [[0.62, 0.34], [0.66, 0.29], [0.7, 0.35], [0.75, 0.29], [0.8, 0.33]], [[0.63, 0.66], [0.67, 0.71], [0.71, 0.66], [0.76, 0.69]], [[0.38, 0.27], [0.43, 0.32], [0.48, 0.27]], [[0.86, 0.6], [0.9, 0.65], [0.94, 0.61]]].map((p) => criarTraco(p, 1.15));
const CICATRIZES = [[[0.66, 0.08], [0.75, 0.96 - 1]], [[0.67, -0.05], [0.74, 0.07]], [[0.52, 0.1], [0.58, 0.04]]].map((p) => criarTraco(p, 1.15)), CICATRIZES_DAS_COSTAS = [[[0.7, 0.56], [0.8, 0.5]], [[0.44, 0.44], [0.5, 0.4]]].map((p) => criarTraco(p, 1.15));
const RESTOS_DE_COR = [[0.66, 0.4, 0.05, VERDE_VELHO], [0.73, 0.62, 0.045, LARANJA_VELHO], [0.5, 0.58, 0.045, VERDE_VELHO], [0.41, 0.38, 0.04, LARANJA_VELHO], [0.83, 0.42, 0.035, VERDE_VELHO]]; // o que sobrou do colorido de quando era nova
const pintarCorpo = (R) => pintar(1024, 256, (u, v) => {
  const q = 1 - Math.abs(v - 0.5) * 2, macio = misturar(0.03, 0.13, R), focinho = suave(0.93, 0.965, u), barriga = suave(0.34, 0.27, q) * (1 - focinho), c = [...CARAPACA], ehCasco = u > 0.6; // q: 0 na barriga, 1 nas costas
  const [d1, d2, s] = celulas(u * 26, v * 14, 17); mudarCor(c, CLARO, suave(0.6, 0.4, q) * 0.55 * (1 - focinho)); mudarCor(c, ESCURO, suave(0.66 - macio, 0.66 + macio, q) * 0.7); mudarCor(c, ESCURO, suave(0.14, 0.02, d2 - d1) * 0.45); if (s > 0.62) mudarCor(c, CLARO, suave(0.34, 0.12, d1) * 0.45);
  for (const [ru, rv, raio, cor] of RESTOS_DE_COR) if (Math.abs(u - ru) < raio * 1.6 && Math.abs(v - rv) < raio * 1.6) mudarCor(c, cor, suave(raio, raio * 0.6, Math.hypot((u - ru) * 1.15, v - rv) * (1 + 0.35 * Math.sin(Math.atan2(v - rv, u - ru) * 5))) * 0.75);
  mudarCor(c, OSSO_VELHO, barriga);
  let k = 0; while (k < GOMOS.length - 1 && u >= GOMOS[k + 1]) k++;
  if (!ehCasco) { const f = (u - GOMOS[k]) / (GOMOS[k + 1] - GOMOS[k]); // f: 0 na beira de trás da placa
    mudarCor(c, CLARO, suave(0.16, 0.08, f) * 0.8 * (1 - barriga)); mudarCor(c, NOITE, suave(0.82, 0.97, f) * 0.85); if (barriga > 0.1) mudarCor(c, [96, 82, 62], suave(0.2, 0.08, f) * 0.7 * barriga);
  } else { mudarCor(c, NOITE, suave(0.62, 0.6, u) * 0.7); const p = (u - 0.6) * 13; if (barriga > 0.1 && u < 0.86) mudarCor(c, [96, 82, 62], suave(0.85, 0.97, Math.abs((p % 1) - 0.5) * 2) * 0.7 * barriga); mudarCor(c, NOITE, suave(0.03, 0.015, Math.abs(q - 0.32)) * (1 - focinho) * 0.7); }
  const daBarriga = v > 0.5 ? v - 1 : v; for (const traco of CICATRIZES) pintarCicatriz(c, traco(u, daBarriga), [196, 190, 164], 0.009); for (const traco of CICATRIZES_DAS_COSTAS) pintarCicatriz(c, traco(u, v), [176, 178, 156], 0.009);
  for (const traco of RACHADURAS) pintarRachadura(c, traco(u, v), 0.014);
  return c;
}, { R, repeteV: true });

// ---------- Montagem ----------
const guardadas = new Map(); // as pinturas de cada nível são feitas uma vez só
export function criarTamarutaca(nivel = 4, { usarCurvatura = false } = {}) {
  const { R, nome } = NIVEIS[nivel - 1]; if (!guardadas.has(nivel)) guardadas.set(nivel, new Map()); const minhas = guardadas.get(nivel);
  const guardar = (chave, fazer) => { if (!minhas.has(chave)) minhas.set(chave, fazer()); return minhas.get(chave); }, TINTA = (c) => guardar('' + c, () => tinta(c, R)), criarMaterial = (pintura, extra) => montarMaterial(pintura, R, { molhado: 0.75, usarCurvatura, ...extra });
  const oficina = abrirOficina('detalhesDaTamarutaca', nivel, 0.6, { usarCurvatura }), d = abrirDetalhes(oficina, { sobrancelha: criarFaixaDaPele([60, 82, 78]), verruga: criarFaixaDaPele([140, 130, 104]), luva: criarFaixaDaPele(COURO, { claro: 0.12, rugas: 0.25 }), boia: (u, v) => { const c = [216, 96, 48]; mudarCor(c, [226, 214, 186], suave(0.7, 0.8, Math.abs(((v * 2) % 1) - 0.5) * 2)); return c; } });
  const grupo = new THREE.Group(), corpo = new THREE.Group(), cabeca = new THREE.Group(); grupo.add(corpo);
  const por = (pai, forma, material) => { const m = new THREE.Mesh(forma, material); m.castShadow = true; m.receiveShadow = false; pai.add(m); return m; };
  const pele = criarMaterial(guardar('corpo', () => pintarCorpo(R))); const tronco = por(corpo, criarCorpo(), pele);

  // Cauda: 5 remos escuros e gastos, com um resto de laranja na beira
  const texturaDoRemo = guardar('remo', () => pintar(128, 128, (u, v) => { const x = (u - 0.5) * 2, larg = 0.5 + 0.48 * Math.sin(Math.PI * Math.min(1, v * 0.62 + 0.18)), dentro = Math.abs(x) / larg, c = [...ESCURO]; mudarCor(c, CARAPACA, suave(0.5, 0.95, Math.abs(((u * 6) % 1) - 0.5) * 2) * 0.9); mudarCor(c, NOITE, suave(0.3, 0, v) * 0.6); mudarCor(c, LARANJA_VELHO, Math.max(suave(0.8, 0.9, dentro), suave(0.88, 0.95, v)) * 0.6); return [...c, dentro > 1 || v > 0.96 - 0.09 * x * x - 0.05 * Math.abs(Math.sin(u * 19)) ? 0 : 255]; }, { R }));
  const materialDoRemo = criarMaterial(texturaDoRemo, { side: THREE.DoubleSide, alphaTest: 0.5 }), cauda = new THREE.Group(); cauda.position.set(0, 0.22, -1.14); corpo.add(cauda);
  for (const [ang, comp, larg, alto] of [[0, 0.62, 0.44, 0.05], [0.62, 0.66, 0.36, 0.02], [-0.62, 0.66, 0.36, 0.02], [1.15, 0.6, 0.32, 0], [-1.15, 0.6, 0.32, 0]]) { const r = por(cauda, criarPlaca(2, 2, (u, v) => V((u - 0.5) * larg, 0.05 * Math.sin(v * 3) - 0.05 * Math.abs(u - 0.5), -v * comp)), materialDoRemo); r.rotation.y = ang; r.position.y = alto; }

  // Patas (6) e perninhas da boca
  const texturaDaPata = guardar('pata', () => pintar(128, 32, (u) => { const c = [74, 98, 90], f = (u * 5) % 1; mudarCor(c, CLARO, suave(0.3, 0.12, f) * 0.6); mudarCor(c, NOITE, suave(0.5, 1, u) * 0.8); return c; }, { R, repeteV: true })), materialDaPata = criarMaterial(texturaDaPata), patas = [];
  for (const lado of [1, -1]) for (let i = 0; i < 3; i++) { const z = -0.42 + i * 0.2, y = 0.46 + i * 0.13, p = new THREE.Group(); p.position.set(lado * 0.32, y, z); const k = 0.4 + i * 0.03; por(p, criarTubo([V(0, 0, 0), V(lado * k * 0.75, 0.1, 0.02 * i), V(lado * k, -y * 0.45, 0.05 * i), V(lado * (k + 0.03), -y, 0.08 * i)], [0.085, 0.07, 0.05, 0.012], 5), materialDaPata); corpo.add(p); patas.push(p); }

  // Cabeça: tudo que mexe junto com o olhar
  cabeca.position.set(0, 1.78, 0.4); corpo.add(cabeca);
  const texturaDaBoca = guardar('boca', () => pintar(256, 128, (u, v) => { // sorriso torto: um lado sobe mais
    const x = (u - 0.5) * 2, torto = 0.1 * x, meio = 0.38 + 0.36 * x * x + torto, abre = 0.3 * Math.sqrt(Math.max(0, 1 - x * x)) * (1 + 0.35 * x), cima = meio + abre * 0.62, baixo = meio - abre, c = [120, 12, 24];
    const folga = Math.min(cima - v, v - baixo); mudarCor(c, [200, 34, 44], suave(0.02, 0.1, meio - 0.06 - v) * suave(0.7, 0.3, Math.abs(x)));
    const dente = (n, s) => { const p = x * n + s, i = Math.floor(p), f = Math.abs(p - i - 0.5) * 2; return [(1 - f), 0.55 + 0.6 * sortear(i + 40, s * 10)]; };
    const [a, ta] = dente(5.5, 0.2), [b, tb] = dente(5, 0.6); if (cima - v < 0.26 * ta * Math.min(1, a * 1.5) || v - baixo < 0.2 * tb * Math.min(1, b * 1.5)) { c[0] = 255; c[1] = 246; c[2] = 214; mudarCor(c, [214, 168, 96], suave(0.05, 0, folga) * 0.7); }
    mudarCor(c, [128, 46, 64], suave(0.05, 0.02, folga)); c[3] = folga > 0 ? 255 : 0; return c; }, { R, tipo: 'pele', relevo: 0.5 }));
  por(cabeca, criarPlaca(8, 3, (u, v) => { const x = (u - 0.5) * 0.68; return V(x, -0.25 + v * 0.34, 0.31 - x * x * 1.75 - (0.6 - v) * (0.6 - v) * 0.2); }), criarMaterial(texturaDaBoca, { alphaTest: 0.5 }));

  const texturaDoOlho = guardar('olho', () => pintar(128, 128, (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, r = Math.hypot(a, b), c = [255, 202, 34]; mudarCor(c, [255, 134, 20], suave(0.35, 0.8, r)); const fibra = 1 + R * ((sortear(Math.floor(Math.atan2(b, a) * 26), 3) - 0.5) * 0.5 + (sortear(Math.floor(Math.atan2(b, a) * 60), 5) - 0.5) * 0.4) * suave(0.15, 0.4, r); for (let i = 0; i < 3; i++) c[i] *= fibra * (1 - 0.12 * R); mudarCor(c, [70, 34, 24], suave(0.8, 0.86, r)); const fenda = Math.hypot(a / 0.17, b / 0.62); mudarCor(c, [60, 10, 10], suave(1.5, 1.2, fenda)); mudarCor(c, [216, 24, 16], suave(1, 0.85, fenda)); mudarCor(c, [20, 6, 8], suave(0.45, 0.3, fenda)); mudarCor(c, [255, 255, 255], suave(0.16, 0.12, Math.hypot(a - 0.3, b - 0.28)) * (1 - 0.4 * R)); return c; }, { tipo: 'liso' }));
  const materialDoOlho = criarMaterial(texturaDoOlho, { molhado: 1, luz: 0.36 }), beiraDoOlho = criarMaterial(TINTA([70, 34, 24]), { molhado: 1 }), materialDaPalpebra = criarMaterial(TINTA(ESCURO), { side: THREE.DoubleSide }), olhos = [];
  for (const lado of [1, -1]) {
    const raio = (lado > 0 ? 0.16 : 0.105) * misturar(1.06, 0.8, R), talo = new THREE.Group(); talo.position.set(lado * 0.17, 0.2, 0.06); cabeca.add(talo);
    por(talo, criarTubo([V(0, -0.08, 0), V(lado * 0.05, 0.1, 0.05), V(lado * 0.07, 0.2, 0.1)], [0.085, 0.065, 0.075], 6), pele).geometry.attributes.uv.array.forEach((_, i, uv) => { if (i % 2) uv[i] = 0.42; else uv[i] = 0.8; });
    const olho = new THREE.Group(); olho.position.set(lado * 0.07, lado > 0 ? 0.24 : 0.21, 0.12); olho.rotation.set(0.12, lado * 0.16, 0); talo.add(olho);
    const bola = por(olho, new THREE.SphereGeometry(raio, 9, 6), beiraDoOlho); bola.scale.set(1, 0.95, 0.85);
    por(olho, criarCalota(raio, raio * 0.95, raio * 0.87 + 0.004), materialDoOlho);
    const palpebra = por(olho, new THREE.SphereGeometry(raio * 1.13, 9, 4, 0, DUAS_VOLTAS, 0, Math.PI * 0.42), materialDaPalpebra); palpebra.rotation.set(0.12, 0, lado * 0.45); d.sobrancelha(olho, lado, raio, { peso: 1.25 }); // é ela que dá a raiva
    olhos.push({ talo, olho, palpebra, lado });
  }
  // Antenas: uma inteira e uma quebrada
  const materialDaAntena = criarMaterial(TINTA([62, 84, 78])), antenas = [];
  for (const [lado, x, comp] of [[1, 0.12, 1], [-1, 0.12, 0.3]]) { const a = new THREE.Group(); a.position.set(lado * x, 0.1, 0.24); por(a, criarTubo([V(0, 0, 0), V(lado * 0.2, 0.12, 0.26), V(lado * 0.52, 0.3 * comp, 0.3), V(lado * (0.5 + 0.55 * comp), 0.75 * comp, 0.05)], [0.04, 0.03, 0.022, 0.006], 4), materialDaAntena); cabeca.add(a); antenas.push(a); } // a da direita dela é quebrada
  // (as "orelhas" em remo saíram: a de antes não tinha)

  // Braços: ombro → cotovelo → luva. A posição da luva manda; o cotovelo se ajeita sozinho.
  const texturaDoBraco = guardar('braco', () => pintar(128, 64, (u, v) => { const c = [...CARAPACA], [d1, d2] = celulas(u * 6, v * 5, 5); mudarCor(c, CLARO, suave(0.6, 0.3, Math.abs(v - 0.25)) * 0.4); mudarCor(c, ESCURO, suave(0.16, 0.02, d2 - d1) * 0.5); mudarCor(c, NOITE, suave(0.75, 1, u) * 0.6); return c; }, { R, repeteV: true }));
  const costuras = [[[0.3, 0.6], [0.5, 0.66], [0.7, 0.6]], [[0.45, 0.85], [0.66, 0.8]]].map((p) => criarTraco(p, 0.7)), texturaDaLuva = guardar('luva', () => pintar(256, 128, (u, v) => { const c = [...COURO], [d1, d2, s] = celulas(u * 9, v * 9, 8); mudarCor(c, [184, 92, 66], suave(0.62, 0.2, u) * 0.5); mudarCor(c, [82, 26, 26], suave(0.7, 0.95, u) * 0.7 + suave(0.14, 0.02, d2 - d1) * 0.55); if (s > 0.7) mudarCor(c, [196, 116, 84], suave(0.3, 0.1, d1) * 0.5); for (const traco of costuras) pintarCicatriz(c, traco(u, v), [206, 160, 120], 0.012); mudarCor(c, NOITE, suave(0.035, 0.015, Math.abs(u - 0.14)) * 0.8); mudarCor(c, PUNHO, suave(0.13, 0.11, u)); if (u < 0.12) mudarCor(c, [92, 62, 38], suave(0.6, 0.95, Math.abs(((v * 12) % 1) - 0.5) * 2) * 0.6); return c; }, { R, repeteV: true })); // couro ressecado, com punho de corda
  const materialDoBraco = criarMaterial(texturaDoBraco), materialDaLuva = criarMaterial(texturaDaLuva, { molhado: 0.5 }), esporao = criarMaterial(TINTA([62, 84, 78])), bracos = [], CIMA = 0.46, BAIXO = 0.4;
  for (const lado of [1, -1]) {
    const de = por(corpo, criarTubo([V(0, 0, 0), V(0, 0, 0.5 * CIMA), V(0, 0, CIMA)], [0.16, 0.14, 0.1], 7), materialDoBraco), ate = por(corpo, criarTubo([V(0, 0, 0), V(0, 0, 0.4 * BAIXO), V(0, 0, BAIXO)], [0.1, 0.125, 0.085], 7), materialDoBraco), luva = new THREE.Group(), t = lado < 0 ? 1.16 : 1; corpo.add(luva); // uma luva é maior
    por(luva, criarTubo([V(0, 0, -0.05), V(0, 0, 0.05), V(0, 0.01, 0.09), V(0, 0.05, 0.2), V(0, 0.08, 0.35), V(0, 0.05, 0.49), V(0, 0, 0.56), V(0, -0.04, 0.57)].map((p) => p.multiplyScalar(t)), [0.12, 0.135, 0.13, 0.2, 0.255, 0.235, 0.14, 0.004].map((r) => r * t), 10, 0.86), materialDaLuva);
    por(luva, criarTubo([V(-lado * 0.12, -0.02, 0.1), V(-lado * 0.24, -0.02, 0.2), V(-lado * 0.25, 0.02, 0.34), V(-lado * 0.17, 0.05, 0.42)].map((p) => p.multiplyScalar(t)), [0.05, 0.09, 0.085, 0.004].map((r) => r * t), 6), materialDaLuva); // polegar
    por(luva, criarTubo([V(0, -0.06 * t, 0.04), V(0, -0.2 * t, 0.08), V(0, -0.3 * t, 0.22)], [0.08, 0.055, 0.004], 5), esporao);
    bracos.push({ lado, de, ate, luva, ombro: V(lado * 0.43, 1.34, 0.12), mao: V(0, 0, 0) });
  }
  // ---------- Estragos (os do modelo de antes) ----------
  // doTronco: acompanha a parte de cima quando ela se inclina (no jogo, tamarutacaNoJogo.js o prende lá)
  const doTronco = new THREE.Group(), curva = new THREE.CatmullRomCurve3(COLUNA); corpo.add(doTronco);
  const naPele = (u, angulo) => { const p = curva.getPointAt(u), t = curva.getTangentAt(u), rx = medirLargura(u, 1), ry = medirLargura(u, 2), x = Math.sin(angulo), n = Math.cos(angulo); return { lugar: V(x * rx * 0.97, p.y + t.z * n * ry * 0.97, p.z - t.y * n * ry * 0.97), direcao: V(x / rx, t.z * n / ry, -t.y * n / ry).normalize() }; }; // ângulo a partir das costas, positivo para +x
  const espalhar = (fazer, lista) => { for (const [u, angulo, tamanho] of lista) { const { lugar, direcao } = naPele(u, angulo); fazer(u > 0.58 ? doTronco : corpo, lugar, direcao, tamanho); } };
  espalhar(d.craca, [[0.72, -1.25, 0.075], [0.68, -1.42, 0.055], [0.65, -1.15, 0.05], [0.74, 0.75, 0.065], [0.7, 0.95, 0.05], [0.46, 1.35, 0.065], [0.42, 1.55, 0.045], [0.4, 1.25, 0.04], [0.44, -0.7, 0.065], [0.4, -0.5, 0.045], [0.84, 0.5, 0.05], [0.82, 0.2, 0.04]]);
  espalhar(d.verruga, [[0.72, -1.7, 0.05], [0.67, -1.85, 0.04], [0.64, 0.4, 0.05], [0.76, 0.3, 0.045], [0.88, -0.35, 0.035], [0.9, 0.6, 0.042], [0.92, 0.9, 0.03], [0.5, 1.9, 0.05], [0.45, -1.5, 0.05], [0.93, -0.8, 0.032]]);
  { const { lugar } = naPele(0.68, -0.35); d.arpao(doTronco, lugar, V(-0.5, 0.75, -0.55), 0.95, 0.036); } // o arpão das costas, com corda
  { const { lugar, direcao } = naPele(0.62, 1.1); d.tubo(doTronco, 'boia', [-0.4, 0.2, 0.8, 1.2].map((k) => lugar.clone().addScaledVector(direcao, k * 0.1)), [0.05, 0.11, 0.1, 0.02], 7); d.tubo(doTronco, 'corda', [0.95, 0.4, -0.3, -0.9].map((a, i) => naPele(0.62 + i * 0.05, a)).map((p) => p.lugar.addScaledVector(p.direcao, 0.03)), [0.018, 0.02, 0.02, 0.018], 4); d.tubo(doTronco, 'corda', [1.3, 1.9, 2.6, 3.2].map((a, i) => naPele(0.62 + i * 0.02, a)).map((p) => p.lugar.addScaledVector(p.direcao, 0.03)), [0.018, 0.02, 0.02, 0.018], 4); } // boia e cordas da rede
  // Boca: gengiva, presas tortas, baba e as patinhas de camarão embaixo
  const naBoca = (x, y, fora = 0.03) => V(x, y, 0.31 - x * x * 1.75 + fora); for (const [x, y, alto, r] of [[-0.19, -0.16, 0.2, 0.03], [0.21, -0.12, 0.22, 0.034], [0.1, -0.2, 0.12, 0.022]]) d.presa(cabeca, naBoca(x, y), naBoca(x * 1.12, y + alto, 0.09), r, x * 0.1);
  d.baba(cabeca, naBoca(0.24, -0.1), 0.26, 0.017); d.baba(cabeca, naBoca(-0.17, -0.16), 0.18, 0.015); for (const lado of [1, -1]) for (const [x, fundo] of [[0.05, 0], [0.12, -0.05], [0.19, -0.1]]) d.tubo(cabeca, 'verruga', [V(lado * x, -0.2, 0.2 + fundo), V(lado * (x + 0.03), -0.3, 0.29 + fundo), V(lado * (x + 0.01), -0.42, 0.26 + fundo)], [0.03, 0.024, 0.006], 4);
  // Luvas: caroços inchados (na grande) e três nós de ferro em cada uma
  for (const { luva, lado } of bracos) { const t = lado < 0 ? 1.16 : 1; for (const x of [-0.12, 0, 0.12]) d.verruga(luva, V(x * t, 0.02, 0.55 * t - Math.abs(x) * 0.25), V(x, 0, 1), 0.05 * t, 'sobrancelha'); if (lado < 0) for (const [x, y, z, r] of [[-0.18, 0.14, 0.3, 0.12], [0.2, 0.12, 0.36, 0.11], [0.04, 0.24, 0.24, 0.12], [-0.06, -0.14, 0.4, 0.1]]) d.bolsa(luva, V(x, y, z), V(x, y - 0.05, 0.02), r, 'luva'); }
  d.juntar();
  const triangulos = contarTriangulos(grupo);

  // ---------- Animação ----------
  const CEU = V(0, 1, 0), ZERO = V(0, 0, 0), giro = new THREE.Matrix4(), apontar = (peca, para) => peca.quaternion.setFromRotationMatrix(giro.lookAt(para, ZERO, CEU)); // vira o +z da peça para lá, sem depender de onde o chefe está
  const alvo = V(0, 0, 0), dir = V(0, 0, 0), meio = V(0, 0, 0), fora = V(0, 0, 0), alvo2 = V(0, 0, 0);
  const porBraco = (b, x, y, z, apontaY = 0.8, apontaZ = 0.6, cotovelo = 1) => { // punho em (x, y, z)
    dobrarBraco(b, b.mao.set(b.lado * x, y, z), alvo2.set(-b.lado * 0.12, apontaY, apontaZ), cotovelo); };
  function dobrarBraco(b, mao, paraOnde, cotovelo = 1) { // no jogo é chamada direto (tamarutacaNoJogo.js)
    b.mao.copy(mao); dir.copy(b.mao).sub(b.ombro); const d = Math.min(CIMA + BAIXO - 0.01, dir.length()); dir.normalize(); b.mao.copy(b.ombro).addScaledVector(dir, d);
    const a = (CIMA * CIMA - BAIXO * BAIXO + d * d) / (2 * d), h = Math.sqrt(Math.max(0, CIMA * CIMA - a * a)); fora.set(b.lado * 0.9 * cotovelo, -0.7, -0.15); fora.addScaledVector(dir, -fora.dot(dir)).normalize(); meio.copy(b.ombro).addScaledVector(dir, a).addScaledVector(fora, h);
    b.de.position.copy(b.ombro); apontar(b.de, alvo.copy(meio).sub(b.ombro)); b.ate.position.copy(meio); apontar(b.ate, alvo.copy(b.mao).sub(meio)); b.luva.position.copy(b.mao); apontar(b.luva, paraOnde); }
  const G = [0.47, 1.16, 0.6]; // guarda
  function animar(tempo, pose = 'guarda') {
    const respira = Math.sin(tempo * 2.6), balanco = Math.sin(tempo * 3.4); corpo.position.set(0, 0, 0); corpo.rotation.set(0, 0, 0); cabeca.rotation.set(0, 0, 0); corpo.scale.set(1 + 0.01 * respira, 1 + 0.015 * respira, 1);
    let palpebra = 0, maos = [[G[0], G[1] + 0.03 * balanco, G[2], 0.85, 0.5, 1], [G[0], G[1] - 0.03 * balanco, G[2], 0.85, 0.5, 1]];
    if (pose === 'guarda') { corpo.rotation.y = 0.07 * balanco; corpo.position.y = 0.02 * Math.abs(balanco); cabeca.rotation.set(0.05 * respira, -0.12 * balanco, 0.06 * Math.sin(tempo * 1.7)); }
    if (pose === 'umDois') { const c = (tempo % 1.5) / 1.5, soco = (inicio) => { const p = (c - inicio) / 0.2; return p < 0 || p > 1 ? 0 : p < 0.35 ? suave(0, 0.35, p) : suave(1, 0.35, p); }, s = [soco(0.42), soco(0.66)], arma = suave(0, 0.35, c) * suave(0.44, 0.4, c);
      maos = s.map((f) => [misturar(G[0] + 0.05 * arma, 0.12, f), misturar(G[1] + 0.12 * arma, 1.34, f), misturar(G[2] - 0.18 * arma, 1.0, f), misturar(0.85, 0.02, f), misturar(0.5, 1, f), 1]); corpo.rotation.y = -0.4 * s[0] + 0.4 * s[1] + 0.1 * Math.sin(tempo * 22) * arma; corpo.rotation.x = 0.14 * Math.max(...s); corpo.position.z = 0.22 * Math.max(...s); }
    if (pose === 'canhao') { const c = (tempo % 2.6) / 2.6, arma = suave(0, 0.18, c) * suave(0.4, 0.37, c), bate = suave(0.38, 0.43, c) * suave(0.95, 0.85, c), treme = arma * Math.sin(tempo * 55) * 0.02;
      maos[1] = [misturar(misturar(G[0], 0.62, arma), 0.16, bate), misturar(misturar(G[1], 1.5, arma), 0.72, bate) + treme, misturar(misturar(G[2], -0.32, arma), 0.82, bate), misturar(0.85, -0.75, bate), misturar(0.5, 0.7, bate), 1]; corpo.rotation.y = -0.55 * arma + 0.35 * bate; corpo.rotation.x = -0.1 * arma + 0.36 * bate; cabeca.rotation.x = 0.1 * arma - 0.25 * bate; corpo.position.x = treme; palpebra = -0.25 * arma; }
    if (pose === 'tonta') { corpo.rotation.set(0.12, 0.1 * Math.sin(tempo * 2), 0.13 * Math.sin(tempo * 2.4)); cabeca.rotation.set(0.25, 0, 0.28 * Math.sin(tempo * 2.4 + 0.8)); maos = [[0.5, 0.72 + 0.05 * balanco, 0.35, -0.8, 0.35, 0.6], [0.5, 0.68 - 0.05 * balanco, 0.38, -0.8, 0.35, 0.6]]; palpebra = 0.5; }
    cabeca.rotation.set(cabeca.rotation.x * 0.3, cabeca.rotation.y * 0.3, cabeca.rotation.z * 0.3); // o focinho é do corpo: a boca só pode mexer um pouco
    bracos.forEach((b, i) => porBraco(b, ...maos[i]));
    for (const o of olhos) { o.talo.rotation.set(0.06 * Math.sin(tempo * 2.1 + o.lado), 0, 0.08 * Math.sin(tempo * 1.6 + o.lado * 2) + (pose === 'tonta' ? 0.35 * Math.sin(tempo * 4 + o.lado * 1.5) : 0)); const pisca = suave(0.06, 0, Math.abs((tempo % 3.4) - 1.7)); o.palpebra.rotation.x = 0.1 + palpebra + 1.0 * pisca; }
    antenas.forEach((a, i) => a.rotation.set(0.12 * Math.sin(tempo * 2.3 + i), 0, 0.1 * Math.sin(tempo * 1.9 + i * 2))); patas.forEach((p, i) => { p.rotation.x = pose === 'guarda' ? 0.1 * Math.sin(tempo * 6.8 + i * 2.1) : 0; }); cauda.rotation.set(0.1 + 0.08 * respira, 0.12 * balanco, 0);
  }
  animar(0); return { grupo, animar, triangulos, nome, partes: { corpo, tronco, cabeca, bracos, dobrarBraco, olhos, antenas, patas, cauda, doTronco } };
}
