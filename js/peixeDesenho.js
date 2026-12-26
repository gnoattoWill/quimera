// O peixe 5, "Desenho", pronto para o jogo: pele pintada por conta, 256 triângulos mais 180 do contorno preto (o mesmo do macaquinho).
//   const { modelo, partes } = criarModeloDoPeixeDesenho(opcoes);   posarPeixe(partes, {...}) // a pose é a de peixe.js
// Juntas: corpo, cabeca, mandibula, cauda e pegada (onde a mão segura); olha para +z.
// Desde a versão 1.1.7 são duas espécies com a mesma forma de fazer: o peixe e o bochechudo (mais redondo, com uma junta
// que enche as bochechas; a pose é a de bochechudo.js). Desde a 1.1.19 são cinco: mais o baiacu (baiacu.js), o
// peixe-palhaço e o peixe-borboleta; e, desde a 1.1.20, a piranha.
// A pele é uma só e dobra nas juntas (SkinnedMesh). Forma, textura e material são criados uma vez e divididos
// entre todos os peixes: quem precisar mudar a cor de UM peixe tem que copiar o material dele antes.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { obterMaterialDoContorno, COR_DO_CONTORNO, CONTORNO_DO_CORPO } from './personagem.js';
import { ALTURA_DEITADO } from './peixe.js';

// ===== Valores para ajustar testando =====
const ESCALA_DO_PEIXE = 1.3;
const COMPRIMENTO = 1.0;
const ESPESSURA_DO_CONTORNO = CONTORNO_DO_CORPO / ESCALA_DO_PEIXE; // no jogo, a mesma grossura do contorno do macaquinho
const FOCINHO = 0.52; // onde fica a ponta do focinho (z)
const NIVEL = { realismo: 0.2, fileiras: 15, saturacao: 1.3, relevo: 0 };
const NIVEL_DO_OLHO = { realismo: 0 }; // o olho continua o de sempre (versão 1.0.78)
// ========================================

const DUAS_VOLTAS = Math.PI * 2, LARGURA = 512, ALTURA = 256;
const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const p = limitar((x - a) / (b - a)); return p * p * (3 - 2 * p); };
const misturar = (a, b, p) => a + (b - a) * p;
const mudarCor = (c, alvo, p) => { for (let i = 0; i < 3; i++) c[i] = misturar(c[i], alvo[i], p); };
const sortear = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function ruido(x, y) { const i = Math.floor(x), j = Math.floor(y), u = suave(0, 1, x - i), v = suave(0, 1, y - j); return misturar(misturar(sortear(i, j), sortear(i + 1, j), u), misturar(sortear(i, j + 1), sortear(i + 1, j + 1), u), v); }
const nuvem = (x, y) => ruido(x, y) * 0.55 + ruido(x * 2.1, y * 2.1) * 0.28 + ruido(x * 4.3, y * 4.3) * 0.17;

// ---------- Forma (comprimento 1, focinho em x = 0, costas em +y) ----------
// incha: a junta que cresce. naCabeca: presa nela (ou no corpo); y, z: de onde ela cresce; medir(x, y): 0 a 1, quanto
// cada ponto da pele segue (x: do focinho ao rabo). nadadeiras: costas, rabo e peito; tamanhos: 1 = as do peixe
// faixas: em volta do corpo todo, com beira escura; pintas: só nas costas; espinhos: voltas deles, do focinho ao rabo
// folgaEmPe: metros a mais do chão quando fica em pé (os mais altos)
const ESPECIES = {
  peixe: {
    perfil: {
      s:     [0,     0.03,  0.07,  0.12,  0.18,  0.26,  0.35,  0.46,  0.6,   0.74,  0.86,  0.94,  1],
      cima:  [0.022, 0.06,  0.108, 0.152, 0.186, 0.21,  0.217, 0.206, 0.163, 0.107, 0.063, 0.049, 0.045],
      baixo: [-0.03, -0.058,-0.083,-0.106,-0.128,-0.15, -0.16, -0.154,-0.123,-0.081,-0.049,-0.042,-0.044],
      lado:  [0.022, 0.042, 0.056, 0.07,  0.083, 0.093, 0.094, 0.086, 0.064, 0.04,  0.021, 0.012, 0.002],
    },
    lados: 10, aneis: [-0.05, 0.004, 0.05, 0.12, 0.2, 0.3, 0.42, 0.57, 0.73, 0.88, 1],
    olho: 0.053, flanco: [125, 196, 222], costas: [34, 104, 160], barriga: [255, 248, 230], listra: [255, 200, 62], labio: [240, 132, 122],
    nadadeiras: [[247, 178, 66], [246, 169, 57], [251, 195, 98]], pontaDaNadadeira: [202, 94, 44],
  },
  // Bochechudo (versão 1.1.7, pedido do dono: "um peixe que enche bem a boca")
  bochechudo: {
    perfil: {
      s:     [0,     0.03,  0.07,  0.12,  0.18,  0.26,  0.35,  0.46,  0.6,   0.74,  0.86,  0.94,  1],
      cima:  [0.034, 0.082, 0.134, 0.178, 0.208, 0.226, 0.224, 0.202, 0.152, 0.1,   0.064, 0.05,  0.045],
      baixo: [-0.044,-0.084,-0.126,-0.16, -0.186,-0.202,-0.2,  -0.18, -0.134,-0.084,-0.05, -0.042,-0.044],
      lado:  [0.036, 0.07,  0.098, 0.122, 0.14,  0.148, 0.142, 0.122, 0.086, 0.05,  0.025, 0.013, 0.002],
    },
    lados: 16, aneis: [-0.05, 0.004, 0.035, 0.075, 0.12, 0.17, 0.225, 0.29, 0.37, 0.5, 0.68, 0.86, 1], // a bola tem de ficar redonda
    olho: 0.064, flanco: [255, 178, 74], costas: [226, 84, 58], barriga: [255, 246, 222], listra: [255, 240, 190], labio: [222, 62, 84],
    nadadeiras: [[58, 200, 192], [52, 188, 190], [92, 214, 200]], pontaDaNadadeira: [26, 112, 150],
    // As bochechas pegam a frente toda, menos a testa e os lábios
    incha: { naCabeca: true, y: -0.05, z: 0.13, medir: (x, y) => suave(0.02, 0.11, x) * suave(0.37, 0.23, x) * suave(0.115, -0.03, y) },
  },
  // Os três da versão 1.1.19 (pedido do dono: "cada golpe de peixe virar um peixe diferente")
  baiacu: {
    perfil: {
      s:     [0,     0.03,  0.07,  0.12,  0.18,  0.26,  0.35,  0.46,  0.6,   0.74,  0.86,  0.94,  1],
      cima:  [0.03,  0.075, 0.13,  0.18,  0.22,  0.25,  0.262, 0.25,  0.195, 0.12,  0.068, 0.05,  0.045],
      baixo: [-0.04, -0.08, -0.128,-0.17, -0.208,-0.24, -0.25, -0.236,-0.18, -0.105,-0.055,-0.042,-0.044],
      lado:  [0.034, 0.068, 0.1,   0.13,  0.158, 0.182, 0.19,  0.176, 0.13,  0.07,  0.03,  0.014, 0.002],
    },
    lados: 12, aneis: [-0.05, 0.004, 0.05, 0.11, 0.18, 0.27, 0.37, 0.48, 0.6, 0.73, 0.87, 1],
    olho: 0.066, flanco: [255, 214, 66], costas: [238, 146, 34], barriga: [255, 250, 232], listra: null, labio: [236, 112, 104],
    nadadeiras: [[250, 160, 50], [250, 160, 50], [255, 186, 84]], tamanhos: [0.65, 0.8, 0.85], pontaDaNadadeira: [196, 84, 30], folgaEmPe: 0.08,
    pintas: [168, 82, 26], espinhos: [0.25, 0.38, 0.52],
    incha: { naCabeca: false, y: 0, z: 0.17, medir: (x) => suave(0.1, 0.24, x) * suave(0.72, 0.52, x) },
  },
  peixePalhaco: {
    perfil: {
      s:     [0,     0.03,  0.07,  0.12,  0.18,  0.26,  0.35,  0.46,  0.6,   0.74,  0.86,  0.94,  1],
      cima:  [0.028, 0.07,  0.122, 0.166, 0.198, 0.22,  0.226, 0.214, 0.172, 0.118, 0.076, 0.056, 0.05],
      baixo: [-0.036,-0.068,-0.1,  -0.13, -0.155,-0.176,-0.184,-0.174,-0.138,-0.092,-0.056,-0.046,-0.046],
      lado:  [0.028, 0.052, 0.072, 0.09,  0.105, 0.116, 0.116, 0.106, 0.08,  0.05,  0.027, 0.014, 0.002],
    },
    lados: 10, aneis: [-0.05, 0.004, 0.05, 0.12, 0.2, 0.3, 0.42, 0.57, 0.73, 0.88, 1],
    olho: 0.056, flanco: [255, 120, 26], costas: [236, 80, 18], barriga: [255, 172, 92], listra: null, labio: [214, 64, 40],
    nadadeiras: [[255, 128, 30], [255, 128, 30], [255, 140, 44]], tamanhos: [0.8, 0.85, 1.05], pontaDaNadadeira: [26, 18, 30],
    faixas: [{ em: 0.235, meia: 0.04 }, { em: 0.53, meia: 0.05 }, { em: 0.84, meia: 0.03 }], corDaFaixa: [255, 255, 255], beiraDaFaixa: [26, 18, 30],
  },
  // Versão 1.1.20 (pedido do dono): a que solta bolhas que perseguem. Queixo para a frente, com dentes
  piranha: {
    perfil: {
      s:     [0,     0.03,  0.07,  0.12,  0.18,  0.26,  0.35,  0.46,  0.6,   0.74,  0.86,  0.94,  1],
      cima:  [0.024, 0.07,  0.128, 0.182, 0.226, 0.258, 0.264, 0.242, 0.184, 0.115, 0.068, 0.05,  0.045],
      baixo: [-0.07, -0.118,-0.158,-0.19, -0.214,-0.23, -0.226,-0.204,-0.152,-0.095,-0.054,-0.043,-0.044],
      lado:  [0.036, 0.06,  0.076, 0.09,  0.1,   0.108, 0.106, 0.095, 0.07,  0.043, 0.023, 0.013, 0.002],
    },
    lados: 10, aneis: [-0.05, 0.004, 0.05, 0.12, 0.2, 0.3, 0.42, 0.57, 0.73, 0.88, 1],
    olho: 0.056, flanco: [92, 168, 168], costas: [26, 84, 96], barriga: [236, 44, 40], listra: null, labio: [150, 22, 34],
    nadadeiras: [[42, 104, 112], [42, 104, 112], [230, 52, 44]], tamanhos: [0.95, 1, 0.9], pontaDaNadadeira: [214, 40, 40], folgaEmPe: 0.06, temDentes: true,
  },
  peixeBorboleta: {
    perfil: {
      s:     [0,     0.03,  0.07,  0.12,  0.18,  0.26,  0.35,  0.46,  0.6,   0.74,  0.86,  0.94,  1],
      cima:  [0.018, 0.04,  0.075, 0.125, 0.19,  0.26,  0.305, 0.32,  0.28,  0.18,  0.085, 0.05,  0.045],
      baixo: [-0.028,-0.045,-0.07, -0.11, -0.165,-0.225,-0.265,-0.275,-0.24, -0.155,-0.075,-0.044,-0.044],
      lado:  [0.018, 0.03,  0.042, 0.054, 0.064, 0.072, 0.074, 0.07,  0.054, 0.034, 0.02,  0.012, 0.002],
    },
    lados: 10, aneis: [-0.05, 0.004, 0.05, 0.12, 0.2, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, 1],
    olho: 0.05, flanco: [146, 84, 222], costas: [104, 50, 186], barriga: [190, 136, 244], listra: null, labio: [255, 176, 60],
    nadadeiras: [[255, 206, 52], [255, 206, 52], [255, 214, 80]], tamanhos: [1.5, 0.85, 1.1], pontaDaNadadeira: [150, 74, 214], folgaEmPe: 0.12,
    faixas: [{ em: 0.29, meia: 0.05 }, { em: 0.6, meia: 0.075 }], corDaFaixa: [255, 214, 56], beiraDaFaixa: [62, 24, 110],
  },
};
let especie = ESPECIES.peixe; // a que está sendo feita agora (obterPecas)
function lerPerfil(lista, s) {
  const S = especie.perfil.s; let i = 0; while (i < S.length - 2 && s > S[i + 1]) i++;
  const p = (s - S[i]) / (S[i + 1] - S[i]), a = lista[Math.max(0, i - 1)], b = lista[i], c = lista[i + 1], d = lista[Math.min(S.length - 1, i + 2)];
  return 0.5 * (2 * b + (c - a) * p + (2 * a - 5 * b + 4 * c - d) * p * p + (3 * b - a - 3 * c + d) * p * p * p);
}
function pontoDoCorpo(s, t, alvo = new THREE.Vector3()) {
  const S = Math.max(0, s), cima = lerPerfil(especie.perfil.cima, S), baixo = lerPerfil(especie.perfil.baixo, S), c = Math.cos(t), n = Math.sin(t), dentro = s < 0 ? 0.55 : 1;
  const x = (s < 0 ? 0.035 : S) - 0.012 * c * (1 - suave(0, 0.09, S)) + 0.018 * n * n * (1 - suave(0, 0.06, S)) + 0.03 * n * n * suave(0.9, 1, S);
  return alvo.set(x, (cima + baixo) / 2 + (cima - baixo) / 2 * dentro * c, lerPerfil(especie.perfil.lado, S) * dentro * (1 - 0.17 * c) * Math.sign(n) * Math.pow(Math.abs(n), 0.88));
}
const medirGuelra = (q) => 0.165 + 0.12 * Math.pow(Math.sin(Math.PI * limitar(q * 0.97 + 0.02)), 0.6); // borda da tampa da guelra; q: 0 nas costas, 1 na barriga
const RECUO = 0.05, paraU = (s) => (s + RECUO) / (1 + RECUO);

// Junta pedaços numa geometria só. bate: quanto o vértice balança (nadadeiras do peito)
class Montador {
  constructor() { this.pos = []; this.uv = []; this.normal = []; this.bate = []; this.indices = []; }
  ponto(p, u, v, n = null, bate = 0) { this.pos.push(p.x, p.y, p.z); this.uv.push(u, v); this.normal.push(...(n ? [n.x, n.y, n.z] : [0, 0, 1])); this.bate.push(bate); return this.pos.length / 3 - 1; }
  terminar(calcular = false) { const g = new THREE.BufferGeometry(); for (const [nome, lista, n] of [['position', this.pos, 3], ['uv', this.uv, 2], ['normal', this.normal, 3], ['bate', this.bate, 1]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(lista, n)); g.setIndex(this.indices); if (calcular) g.computeVertexNormals(); return g; }
}
function criarCorpo() { // peixe e palhaço: 210 triângulos; borboleta: 230; baiacu: 348; bochechudo: 400
  const m = new Montador(), { lados: L, aneis } = especie;
  for (const s of aneis) for (let j = 0; j <= L; j++) { // normais do corpo redondo: a luz passa lisa pelas quinas
    const t = (j / L) * DUAS_VOLTAS, S = Math.max(0.012, Math.min(0.985, s)), n = pontoDoCorpo(S, t + 0.06).sub(pontoDoCorpo(S, t - 0.06)).cross(pontoDoCorpo(S + 0.012, t).sub(pontoDoCorpo(S - 0.012, t))).normalize(), p = pontoDoCorpo(s, t);
    p.y *= 1.03; p.z *= 1.06; m.ponto(p, paraU(s), j / L, n);
  }
  for (let i = 0; i < aneis.length - 1; i++) for (let j = 0; j < L; j++) { const a = i * (L + 1) + j, b = a + L + 1; m.indices.push(a, a + 1, b, b, a + 1, b + 1); }
  // Fundo da garganta: sem ele o corpo é um tubo aberto, e pela boca se via o chão
  const fundo = new THREE.Vector3(), daBorda = new THREE.Vector3(), paraFora = new THREE.Vector3(-1, 0, 0);
  for (let j = 0; j < L; j++) fundo.add(daBorda.fromArray(m.pos, j * 3)); // o meio do primeiro anel
  fundo.divideScalar(L);
  const comecoDoFundo = m.indices.length, meioDoFundo = m.ponto(fundo, 0, 0.5, paraFora);
  for (let j = 0; j < L; j++) m.indices.push(meioDoFundo, j + 1, j);
  const fimDoFundo = m.indices.length;
  porEspinhos(m);
  const g = m.terminar(); g.userData = { comecoDoFundo, fimDoFundo }; return g;
}
// Do baiacu: pirâmides de 3 lados, da cor das costas, 8 em cada volta do corpo
const ESPINHO = { porVolta: 8, comprimento: 0.062, raio: 0.026 };
function porEspinhos(m) {
  const paraALado = new THREE.Vector3(), paraOutro = new THREE.Vector3();
  (especie.espinhos ?? []).forEach((s, volta) => {
    for (let j = 0; j < ESPINHO.porVolta; j++) {
      const t = ((j + (volta % 2 ? 0.75 : 0.25)) / ESPINHO.porVolta) * DUAS_VOLTAS, pe = pontoDoCorpo(s, t); pe.y *= 1.03; pe.z *= 1.06;
      const fora = pontoDoCorpo(s, t + 0.06).sub(pontoDoCorpo(s, t - 0.06)).cross(pontoDoCorpo(s + 0.012, t).sub(pontoDoCorpo(s - 0.012, t))).normalize();
      paraALado.set(1, 0, 0).addScaledVector(fora, -fora.x).normalize(); paraOutro.crossVectors(fora, paraALado);
      const base = [0, 1, 2].map((i) => {
        const daQuina = paraALado.clone().multiplyScalar(Math.cos(i * DUAS_VOLTAS / 3)).addScaledVector(paraOutro, Math.sin(i * DUAS_VOLTAS / 3));
        return m.ponto(pe.clone().addScaledVector(fora, -0.012).addScaledVector(daQuina, ESPINHO.raio), paraU(0.4), 0.02, daQuina);
      });
      const ponta = m.ponto(pe.clone().addScaledVector(fora, ESPINHO.comprimento), paraU(0.4), 0.02, fora);
      for (let i = 0; i < 3; i++) m.indices.push(base[i], base[(i + 1) % 3], ponta);
    }
  });
}
function criarNadadeiras() { // 30 triângulos; a textura tem 3 faixas: costas, rabo e peito
  const m = new Montador(), a = new THREE.Vector3(), b = new THREE.Vector3(), tamanhos = especie.tamanhos ?? [1, 1, 1];
  const nada = (base, ponta, faixa, colunas, bate = 0) => { let antes = null; for (let i = 0; i <= colunas; i++) { const u = i / colunas, x = (faixa + 0.02 + u * 0.96) / 3; base(u, a); ponta(u, b); const p = m.ponto(a, x, 0), q = m.ponto(b.multiplyScalar(tamanhos[faixa]).add(a), x, 1, null, bate); if (antes) m.indices.push(antes[0], p, antes[1], p, q, antes[1]); antes = [p, q]; } };
  nada((u, v) => { pontoDoCorpo(misturar(0.25, 0.88, u), 0, v); v.y -= 0.012; }, (u, v) => v.set(0.05 + 0.02 * u, [0.05, 0.125, 0.1, 0.08, 0.05][Math.round(u * 4)], 0), 0, 4);
  nada((u, v) => { pontoDoCorpo(misturar(0.64, 0.86, u), Math.PI, v); v.y += 0.014; }, (u, v) => v.set(0.05, -0.085 * (1 - 0.45 * u), 0), 0, 1);
  nada((u, v) => v.set(0.95 + 0.03 * (1 - (u * 2 - 1) ** 2), misturar(0.044, -0.042, u), 0), (u, v) => { const f = u * 2 - 1, c = 0.15 + 0.13 * Math.pow(Math.abs(f), 1.3); v.set(Math.cos(f * 0.85) * c, -Math.sin(f * 0.85) * c, 0); }, 1, 4);
  for (const lado of [1, -1]) {
    const t0 = lado > 0 ? 2.0 : DUAS_VOLTAS - 2.0, t1 = lado > 0 ? 2.8 : DUAS_VOLTAS - 2.8;
    nada((u, v) => { pontoDoCorpo(0.3, t0 + lado * (u - 0.5) * 0.4, v); v.z *= 1.02; }, (u, v) => { const c = 0.25 * (1 - 0.55 * u); v.set(c * 0.9, c * (0.05 - 0.75 * u), lado * 0.075); }, 2, 2, lado);
    nada((u, v) => pontoDoCorpo(misturar(0.34, 0.41, u), t1, v), (u, v) => v.set(0.09, -0.085 * (1 - 0.5 * u), lado * 0.035), 2, 1);
  }
  const g = m.terminar(true); return g;
}
function criarDentes() { // 9 triângulos em volta da boca: 5 para cima, da mandíbula, e 4 para baixo
  const m = new Montador();
  for (const [quantos, meio, sentido] of [[5, Math.PI, 1], [4, 0, -1]]) for (let i = 0; i < quantos; i++) {
    const t = meio + (i - (quantos - 1) / 2) * 0.52, [a, b, ponta] = [-0.17, 0.17, 0].map((desvio) => pontoDoCorpo(0.004, t + desvio));
    ponta.y += sentido * 0.062;
    for (const p of [a, b, ponta]) { p.y *= 1.03; p.z *= 1.06; p.x -= 0.014; }
    m.indices.push(...[a, b, ponta].map((p) => m.ponto(p, 0.5, 0.5)));
  }
  return m.terminar(true);
}
function criarOlhos(raio) { // 16 triângulos: dois leques, com o redondo desenhado na textura
  const m = new Montador(), cima = new THREE.Vector3(0, 1, 0), frente = new THREE.Vector3();
  for (const lado of [1, -1]) {
    const t = lado > 0 ? 1.12 : DUAS_VOLTAS - 1.12, centro = pontoDoCorpo(0.12, t), fora = new THREE.Vector3(-0.32, 0.3, lado).normalize(); centro.y *= 1.03; centro.z *= 1.06;
    frente.set(-1, 0, 0).addScaledVector(fora, fora.x).normalize(); const alto = cima.clone().addScaledVector(fora, -fora.y).normalize(); centro.addScaledVector(fora, 0.001);
    const meio = m.ponto(centro.clone().addScaledVector(fora, raio * 0.42), 0.5, 0.5, fora), borda = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * DUAS_VOLTAS, dir = frente.clone().multiplyScalar(Math.cos(a)).addScaledVector(alto, Math.sin(a)); borda.push(m.ponto(centro.clone().addScaledVector(dir, raio * 1.1), 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a), fora.clone().addScaledVector(dir, 0.75).normalize())); }
    for (let i = 0; i < 8; i++) { const p = borda[i], q = borda[(i + 1) % 8]; lado > 0 ? m.indices.push(meio, q, p) : m.indices.push(meio, p, q); }
  }
  return m.terminar();
}

// ---------- Pintura ----------
function criarTextura(dados, W, H, ehCor) { const t = new THREE.DataTexture(new Uint8Array(dados.buffer), W, H, THREE.RGBAFormat); t.colorSpace = ehCor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
const saturar = (c, quanto) => { const cinza = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; for (let i = 0; i < 3; i++) c[i] = cinza + (c[i] - cinza) * quanto; };
function pintarPele({ realismo: R, fileiras, saturacao, relevo }) {
  const W = LARGURA, H = ALTURA, cor = new Uint8ClampedArray(W * H * 4), brilho = new Uint8ClampedArray(W * H * 4), alto = new Float32Array(W * H), conta = new Float32Array(W + 1);
  const { flanco: FLANCO, costas: COSTAS, barriga: BARRIGA, listra: OURO, labio: LABIO, faixas = [], pintas: PINTAS } = especie, ROSA = [255, 142, 132];
  for (let x = 0; x < W; x++) { const s = Math.max(0, (x / W) * (1 + RECUO) - RECUO), raio = (lerPerfil(especie.perfil.cima, s) - lerPerfil(especie.perfil.baixo, s)) * 0.36 + lerPerfil(especie.perfil.lado, s) * 0.3; conta[x + 1] = conta[x] + (1 + RECUO) / W / (raio * DUAS_VOLTAS / fileiras * 0.62); }
  const macio = misturar(0.025, 0.2, R);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = (x / W) * (1 + RECUO) - RECUO, t = (y / H) * DUAS_VOLTAS, q = (1 - Math.cos(t)) / 2, k = y * W + x, lado = t < Math.PI ? 0 : 50;
    const n1 = nuvem(s * 9 + lado, q * 7) - 0.5, guelra = medirGuelra(q), d = s - guelra, onda = (1 - R) * 0.02 * Math.sin(s * 26);
    const costas = suave(0.25 + macio, 0.25 - macio, q + n1 * 0.2 * R + onda), barriga = suave(0.67 - macio, 0.67 + macio, q + n1 * 0.12 * R + onda);
    const c = [...FLANCO]; let h = 0, metal = 0.5 * R, aspero = misturar(0.42, 0.2, R);
    mudarCor(c, BARRIGA, barriga); mudarCor(c, COSTAS, costas); metal *= 1 - 0.7 * barriga;
    if (OURO) { const faixa = suave(0.05, 0.02, Math.abs(q - 0.42 - 0.05 * Math.sin(s * 5))) * suave(0.28, 0.36, s) * suave(0.95, 0.8, s); mudarCor(c, OURO, faixa * misturar(0.75, 0.22, R)); } // listra dourada do lado
    if (PINTAS && q < 0.5) { // uma em cada quadrado, fora do meio dele
      const coluna = s * 9, fila = (y / H) * 12, i = Math.floor(coluna), j = Math.floor(fila), distancia = Math.hypot(coluna - i - 0.35 - sortear(i, j) * 0.3, fila - j - 0.35 - sortear(j + 7, i) * 0.3);
      mudarCor(c, PINTAS, suave(0.32, 0.26, distancia + sortear(i + 3, j + 5) * 0.12) * suave(0.5, 0.42, q) * suave(0.16, 0.2, s));
    }
    const comEscama = suave(0, 0.02, d) * suave(0.99, 0.93, s) * (1 - barriga * (1 - R) * 0.85);
    if (comEscama > 0) {
      const coluna = (conta[x] + conta[x + 1]) / 2, fila = (y / H) * fileiras; let e = 1, ci = 0, cj = 0, achou = false;
      for (let i = Math.floor(coluna) - 1; i <= Math.floor(coluna) + 1 && !achou; i++) { const desvio = (i & 1) * 0.5, j = Math.round(fila - desvio), dx = (coluna - i) * 0.62, dist = Math.hypot(dx, (fila - desvio - j) * 1.05) / 0.86; if (dist < 1 && dx > -0.7) { e = dist; ci = i; cj = j; achou = true; } }
      const sorte = sortear(ci, ((cj % fileiras) + fileiras) % fileiras) - 0.5, borda = suave(misturar(0.86, 0.76, R), misturar(0.9, 1, R), e), luz = 1 + (sorte * 0.34 * R + (1 - e) * 0.14 * R + suave(0.8, 0.5, e) * 0.07 - borda * misturar(0.2, 0.34, R)) * comEscama;
      for (let i = 0; i < 3; i++) c[i] *= luz; h += (e * 2.4 - suave(0.92, 1, e) * 1.4) * comEscama; aspero += (sorte * 0.12 * R + borda * 0.15) * comEscama;
      if (sorte > 0.36 && R > 0.3) { mudarCor(c, [255, 255, 255], 0.35 * R * comEscama * suave(0.95, 0.5, e)); } // escamas que faíscam
    }
    if (d <= 0.004) { // cabeça
      const n2 = nuvem(s * 34 + lado, q * 20) - 0.5, cab = suave(0.004, -0.01, d), manchado = 1 + n2 * 0.4 * R * cab; for (let i = 0; i < 3; i++) c[i] *= manchado; h += n2 * 1.8 * cab;
      if (OURO) mudarCor(c, OURO, Math.exp(-(((s - 0.06 - 0.03 * q) / 0.02) ** 2)) * suave(0.3, 0.1, q) * 0.7);
      mudarCor(c, ROSA, Math.exp(-(((s - 0.175) / 0.035) ** 2 + ((q - 0.56) / 0.13) ** 2)) * misturar(0.8, 0.28, R)); // bochecha corada
      const maxila = Math.exp(-(((q - 0.5 - s * 1.3) / 0.026) ** 2)) * suave(0, 0.015, s) * suave(0.085, 0.07, s); mudarCor(c, [70, 44, 60], maxila * 0.7);
      const narina = Math.exp(-(((s - 0.058) / 0.006) ** 2 + ((q - 0.24) / 0.022) ** 2)); mudarCor(c, [30, 34, 44], narina * 0.85);
    }
    for (const { em, meia } of faixas) {
      const doMeio = Math.abs(s - em - 0.035 * Math.sin(q * Math.PI)); // um pouco curva, como a guelra
      mudarCor(c, especie.beiraDaFaixa, suave(meia + 0.018, meia + 0.012, doMeio)); mudarCor(c, especie.corDaFaixa, suave(meia + 0.003, meia - 0.003, doMeio));
    }
    const fresta = Math.exp(-((d / misturar(0.009, 0.006, R)) ** 2)) * suave(0.1, 0.26, q) * suave(1, 0.86, q); mudarCor(c, [misturar(30, 70, R), misturar(74, 30, R), misturar(120, 36, R)], fresta * misturar(0.85, 0.75, R)); h -= fresta * 4;
    const mancha = Math.exp(-(((s - guelra - 0.024) / 0.02) ** 2 + ((q - 0.27) / 0.07) ** 2)); mudarCor(c, [26, 34, 52], suave(misturar(0.4, 0, R), misturar(0.5, 1, R), mancha) * 0.75);
    mudarCor(c, OURO ? [250, 186, 74] : especie.nadadeiras[1], suave(0.94, 1, s) * 0.8);
    const boca = suave(0.024, 0.012, s); mudarCor(c, s < -0.012 ? [104, 26, 36] : LABIO, boca); metal *= 1 - boca;
    saturar(c, saturacao);
    for (let i = 0; i < 3; i++) cor[k * 4 + i] = c[i] * (1 + n1 * 0.16 * R); cor[k * 4 + 3] = 255; brilho[k * 4 + 1] = limitar(aspero, 0.1, 1) * 255; brilho[k * 4 + 2] = limitar(metal) * 255; brilho[k * 4 + 3] = 255; alto[k] = h;
  }
  let normal = null;
  if (relevo) { const n = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (alto[y * W + Math.max(0, x - 1)] - alto[y * W + Math.min(W - 1, x + 1)]) * relevo, b = (alto[((y + H - 1) % H) * W + x] - alto[((y + 1) % H) * W + x]) * relevo, m = 1 / Math.hypot(a, b, 1), k = (y * W + x) * 4; n[k] = (a * m + 1) * 127.5; n[k + 1] = (b * m + 1) * 127.5; n[k + 2] = (m + 1) * 127.5; n[k + 3] = 255; } normal = criarTextura(n, W, H, false); }
  return { cor: criarTextura(cor, W, H, true), brilho: criarTextura(brilho, W, H, false), normal };
}
// Tamanho de cada nadadeira (costas, rabo e peito), em metros, para o contorno ter a mesma grossura em todas
const TAMANHOS = [{ alto: 0.1, naBase: 0.63, naPonta: 0.63 }, { alto: 0.2, naBase: 0.09, naPonta: 0.42 }, { alto: 0.2, naBase: 0.06, naPonta: 0.14 }];
const PRETO = [16, 8, 0].map((casas) => (COR_DO_CONTORNO >> casas) & 255);
function pintarNadadeiras({ realismo: R, saturacao }) {
  const W = 384, H = 128, cor = new Uint8ClampedArray(W * H * 4), FAIXAS = especie.nadadeiras.map((tom, i) => ({ raios: misturar([9, 9, 5][i], [14, 14, 9][i], R), espinhos: i === 0 ? 0.5 : 0, tom }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const faixa = Math.min(2, Math.floor(x / (W / 3))), { raios, espinhos, tom } = FAIXAS[faixa], u = (x - faixa * W / 3) / (W / 3), v = y / H, k = (y * W + x) * 4, espinho = u < espinhos, p = u * Math.round(raios), f = Math.abs(p - Math.floor(p) - 0.5) * 2, n = nuvem(u * 9 + faixa * 20, v * 6) - 0.5;
    const raio = suave(0.6, 0.95, f), corte = espinho ? 1 - 0.28 * Math.pow(1 - f, 0.8) : 0.98 - misturar(0.13, 0.06, R) * (1 - f), c = [...tom], luz = 0.86 + n * 0.4 * R + raio * 0.2;
    mudarCor(c, especie.pontaDaNadadeira, suave(0.55, 1, v) * misturar(0.6, 0.45, R)); saturar(c, saturacao);
    for (let i = 0; i < 3; i++) cor[k + i] = c[i] * luz; // Contorno das nadadeiras: pintado na beira, porque folha fina não tem casco para inflar
    const ateABeira = Math.min((corte - v) * TAMANHOS[faixa].alto * (especie.tamanhos?.[faixa] ?? 1), Math.min(u, 1 - u) * misturar(TAMANHOS[faixa].naBase, TAMANHOS[faixa].naPonta, v)); if (ateABeira < ESPESSURA_DO_CONTORNO) { cor[k] = PRETO[0]; cor[k + 1] = PRETO[1]; cor[k + 2] = PRETO[2]; }
    cor[k + 3] = v > corte ? 0 : 255 * misturar(1, 0.8 + 0.2 * raio, R * v);
  }
  const t = criarTextura(cor, W, H, true); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function pintarOlho({ realismo: R }) {
  const N = 128, cor = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = (x + 0.5) / N * 2 - 1, b = (y + 0.5) / N * 2 - 1, r = Math.hypot(a, b), ang = Math.atan2(b, a), k = (y * N + x) * 4, fibra = nuvem(ang * 9 + 40, r * 5) - 0.5, c = [255, misturar(206, 196, R), misturar(74, 84, R)];
    for (let i = 0; i < 3; i++) c[i] *= 1 + fibra * 0.9 * R; mudarCor(c, [190, 110, 30], suave(0.6, 0.9, r) * 0.55 * R + suave(0.25, 0.5, b) * 0.3);
    const borda = 0.84; mudarCor(c, [misturar(20, 60, R), misturar(44, 62, R), misturar(74, 66, R)], suave(borda - 0.03, borda + 0.01, r));
    const pupila = misturar(0.6, 0.47, R); mudarCor(c, [8, 10, 20], suave(pupila + 0.03, pupila - 0.02, r)); mudarCor(c, [44, 84, 150], suave(pupila, pupila - 0.2, r) * suave(0.05, -0.4, b) * 0.6);
    mudarCor(c, [255, 255, 255], suave(0.21, 0.17, Math.hypot(a - 0.2, b - 0.27))); mudarCor(c, [255, 255, 255], suave(0.1, 0.06, Math.hypot(a + 0.2, b + 0.22)) * 0.85); // brilhos pintados: o olho fica vivo em qualquer luz
    for (let i = 0; i < 3; i++) cor[k + i] = c[i]; cor[k + 3] = 255 * suave(1, 0.95, r);
  }
  const t = criarTextura(cor, N, N, true); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// ---------- Juntas: diz quanto cada ponto da pele segue cada uma ----------
const CORPO = 0, CABECA = 1, MANDIBULA = 2, CAUDA = 3, QUE_INCHA = 4;
function prenderNasJuntas(geometria) {
  const posicao = geometria.attributes.position, normal = geometria.attributes.normal, juntas = [], pesos = [];
  for (let i = 0; i < posicao.count; i++) {
    const x = posicao.getX(i), y = posicao.getY(i), z = posicao.getZ(i); // aqui o peixe ainda olha para -x
    const queixo = y < 0.012 ? suave(0.1, 0.01, x) : 0, cabeca = suave(0.42, 0.27, x) * (1 - queixo), cauda = suave(0.72, 0.9, x);
    // Usa a 4ª vaga, que ali na frente a cauda não usa
    const incha = especie.incha?.medir(x, y) ?? 0, resto = 1 - incha;
    juntas.push(CORPO, CABECA, MANDIBULA, incha > 0 ? QUE_INCHA : CAUDA);
    pesos.push((1 - cabeca - queixo - cauda) * resto, cabeca * resto, queixo * resto, incha > 0 ? incha : cauda);
    posicao.setXYZ(i, z * COMPRIMENTO, y * COMPRIMENTO - 0.02 + ALTURA_DEITADO, FOCINHO - x * COMPRIMENTO); // vira para +z
    normal.setXYZ(i, normal.getZ(i), normal.getY(i), -normal.getX(i));
  }
  geometria.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(juntas, 4));
  geometria.setAttribute('skinWeight', new THREE.Float32BufferAttribute(pesos, 4));
  geometria.deleteAttribute('bate'); // só a página de teste usava
  geometria.computeBoundingSphere();
  return geometria;
}

// O contorno do corpo é um casco: o mesmo corpo, inflado e preto, visto só por dentro (como em personagem.js). Dobra
// nas mesmas juntas. A garganta fica de fora: são os triângulos do primeiro anel (no começo) e do fundo
function criarCascoDoContorno(corpo) {
  const casco = corpo.clone(), { position: posicao, normal } = casco.attributes, { comecoDoFundo, fimDoFundo } = corpo.userData, indices = Array.from(corpo.index.array);
  for (let i = 0; i < posicao.count; i++) {
    // Embaixo das nadadeiras do meio (costas e barriga) o casco não infla: ele passaria bem no plano delas e piscaria
    const doFocinho = FOCINHO - posicao.getZ(i), estaNoMeio = Math.abs(normal.getX(i)) < 0.01;
    const temNadadeira = estaNoMeio && (normal.getY(i) > 0 ? doFocinho > 0.25 && doFocinho < 0.89 : doFocinho > 0.64 && doFocinho < 0.86);
    const inflar = temNadadeira ? -0.005 : ESPESSURA_DO_CONTORNO;
    posicao.setXYZ(i, posicao.getX(i) + normal.getX(i) * inflar, posicao.getY(i) + normal.getY(i) * inflar, posicao.getZ(i) + normal.getZ(i) * inflar);
  }
  casco.setIndex([...indices.slice(especie.lados * 6, comecoDoFundo), ...indices.slice(fimDoFundo)]);
  return casco;
}

const semMudar = (material) => material;
// No mapa (usarCurvatura) os materiais curvam com o mundo. É sempre a própria função, nunca uma nova: ela é a chave
// de materiaisProntos
const escolherPreparo = (opcoes) => opcoes.prepararMaterial ?? (opcoes.usarCurvatura ? aplicarCurvaturaDoMundo : semMudar);
// De cada espécie: formas ([geometria, textura, brilho, extras] do corpo, das nadadeiras e dos olhos), o casco do
// contorno e os materiais, um jogo para cada prepararMaterial (com e sem a curvatura do mundo)
const prontos = {};
function obterPecas(nomeDaEspecie, prepararMaterial = semMudar) {
  especie = ESPECIES[nomeDaEspecie];
  if (!prontos[nomeDaEspecie]) {
    const formas = [
      [prenderNasJuntas(criarCorpo()), pintarPele(NIVEL).cor, 0.22, {}],
      [prenderNasJuntas(criarNadadeiras()), pintarNadadeiras(NIVEL), 0.25, { alphaTest: 0.45, side: THREE.DoubleSide }],
      [prenderNasJuntas(criarOlhos(especie.olho)), pintarOlho(NIVEL_DO_OLHO), 0.35, { alphaTest: 0.5 }],
      ...(especie.temDentes ? [[prenderNasJuntas(criarDentes()), criarTextura(new Uint8ClampedArray([255, 250, 232, 255]), 1, 1, true), 0.4, { side: THREE.DoubleSide }]] : []),
    ];
    prontos[nomeDaEspecie] = { formas, casco: criarCascoDoContorno(formas[0][0]), materiaisProntos: new Map() };
  }
  const { formas, casco, materiaisProntos } = prontos[nomeDaEspecie];
  if (!materiaisProntos.has(prepararMaterial)) {
    const tons = new THREE.DataTexture(new Uint8Array([176, 232, 255]), 3, 1, THREE.RedFormat); tons.needsUpdate = true;
    // Um pouco de luz própria (emissive): a cor continua viva na sombra
    materiaisProntos.set(prepararMaterial, formas.map(([, textura, brilho, extras]) => {
      const material = new THREE.MeshToonMaterial({
        map: textura, gradientMap: tons, emissive: 0xffffff, emissiveMap: textura, emissiveIntensity: brilho, ...extras,
      });
      material.defines = { ...material.defines, SEM_LUZ_PROPRIA: '' }; // no Abismo ele escurece como os outros bichos (escuridao.js)
      return prepararMaterial(material);
    }));
  }
  return { casco, pecas: formas.map(([geometria], i) => [geometria, materiaisProntos.get(prepararMaterial)[i]]) };
}
// Chame na tela de carregamento, com as mesmas opções: pinta tudo antes de o jogo começar
export function prepararPeixeDesenho(opcoes = {}) { for (const nome in ESPECIES) obterPecas(nome, escolherPreparo(opcoes)); }

// opcoes.usarCurvatura: verdadeiro no mapa (usa aplicarCurvaturaDoMundo).
// opcoes.prepararMaterial: outra função que recebe e devolve o material, no lugar dela.
// Passe sempre a mesma função, não uma nova a cada chamada: é por ela que os materiais são reaproveitados.
// opcoes.materialUnico: a silhueta, como nos outros modelos.
export const criarModeloDoPeixeDesenho = (opcoes) => criarModelo('peixe', opcoes);
export const criarModeloDoBochechudo = (opcoes) => criarModelo('bochechudo', opcoes);
export const criarModeloDoBaiacu = (opcoes) => criarModelo('baiacu', opcoes);
export const criarModeloDoPeixePalhaco = (opcoes) => criarModelo('peixePalhaco', opcoes);
export const criarModeloDaPiranha = (opcoes) => criarModelo('piranha', opcoes);
export const criarModeloDoPeixeBorboleta = (opcoes) => criarModelo('peixeBorboleta', opcoes);
function criarModelo(nomeDaEspecie, opcoes = {}) {
  const { pecas, casco } = obterPecas(nomeDaEspecie, escolherPreparo(opcoes));
  const modelo = new THREE.Group(), criarJunta = (pai, y, z) => { const junta = new THREE.Bone(); junta.position.set(0, y, z); pai.add(junta); return junta; };
  const corpo = criarJunta(modelo, ALTURA_DEITADO, 0);
  corpo.rotation.order = 'YXZ'; // primeiro vira para o lado, depois deita (como em peixe.js)
  const cabeca = criarJunta(corpo, 0, 0.22), mandibula = criarJunta(cabeca, -0.13, 0.03), cauda = criarJunta(corpo, 0.01, -0.32), pegada = criarJunta(corpo, 0.01, -0.38);
  const { incha, folgaEmPe = 0 } = ESPECIES[nomeDaEspecie], queIncha = incha ? criarJunta(incha.naCabeca ? cabeca : corpo, incha.y, incha.z) : null;
  modelo.updateMatrixWorld(true);
  const esqueleto = new THREE.Skeleton([corpo, cabeca, mandibula, cauda, ...(queIncha ? [queIncha] : [])]);
  if (!opcoes.materialUnico) pecas.push([casco, obterMaterialDoContorno(opcoes)]); // a silhueta não tem contorno
  for (const [geometria, material] of pecas) {
    const peca = new THREE.SkinnedMesh(geometria, opcoes.materialUnico ?? material);
    peca.userData.ehContorno = geometria === casco;
    peca.frustumCulled = false; // o mundo curvo tira a peça do lugar que a câmera espera
    modelo.add(peca);
    peca.updateMatrixWorld(true);
    peca.bind(esqueleto);
  }
  // O tamanho fica num grupo de dentro: o de fora pode ser esticado pelos efeitos (tranco)
  modelo.scale.setScalar(ESCALA_DO_PEIXE);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes: { corpo, cabeca, mandibula, cauda, pegada, queIncha, folgaEmPe, comecoDoRitmo: Math.random() * 20 } };
}
