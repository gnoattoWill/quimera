// O peixe 5, "Desenho", pronto para o jogo: pele pintada por conta e contorno preto (o mesmo do macaquinho).
//   const { modelo, partes } = criarModeloDoPeixeDesenho(opcoes);   posarPeixe(partes, {...}) // a pose é a de peixe.js
// Juntas: corpo, cabeca, mandibula, cauda, bochechas e pegada (onde a mão segura); olha para +z.
// Desde a versão 1.1.36 há só ele (pedido do dono), com a junta "bochechas", que enche antes do jato.
// A pele é uma só e dobra nas juntas (SkinnedMesh). Forma, textura e material são criados uma vez e divididos
// entre todos os peixes: quem precisar mudar a cor de UM peixe tem que copiar o material dele antes.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { obterMaterialDoContorno, MAPA_DE_SOMBRA_DE_2_TONS, COR_DO_CONTORNO, CONTORNO_DO_CORPO } from './personagem.js';
import { porCaraGrotesca } from './caraGrotesca.js';
import { ALTURA_DEITADO, GIRO_COMO_ARMA } from './peixe.js';

// ===== Valores para ajustar testando =====
const ESCALA_DO_PEIXE = 1.3;
const COMPRIMENTO = 1.0;
const ESPESSURA_DO_CONTORNO = CONTORNO_DO_CORPO / ESCALA_DO_PEIXE; // no jogo, a mesma grossura do contorno do macaquinho
const FOCINHO = 0.52; // onde fica a ponta do focinho (z)
// ========================================

const DUAS_VOLTAS = Math.PI * 2, LARGURA = 512, ALTURA = 256;
const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const p = limitar((x - a) / (b - a)); return p * p * (3 - 2 * p); };
const misturar = (a, b, p) => a + (b - a) * p;
const mudarCor = (c, alvo, p) => { for (let i = 0; i < 3; i++) c[i] = misturar(c[i], alvo[i], p); };

// ---------- Forma (comprimento 1, focinho em x = 0, costas em +y) ----------
const PERFIL = {
  s:     [0,     0.03,  0.07,  0.12,  0.18,  0.26,  0.35,  0.46,  0.6,   0.74,  0.86,  0.94,  1],
  cima:  [0.035, 0.078, 0.118, 0.15, 0.2, 0.262, 0.272, 0.222, 0.146, 0.085, 0.05, 0.042, 0.045],
  baixo: [-0.095,-0.135,-0.152,-0.16,-0.163,-0.168,-0.17,-0.145,-0.095,-0.06,-0.042,-0.038,-0.044],
  lado:  [0.082, 0.1, 0.108, 0.112, 0.114, 0.114, 0.106, 0.088, 0.056, 0.032, 0.018, 0.012, 0.002],
};
const LADOS_DO_CORPO = 14, ANEIS = [-0.05, 0.004, 0.035, 0.075, 0.12, 0.17, 0.225, 0.29, 0.37, 0.5, 0.68, 0.86, 1]; // a bola das bochechas tem de ficar redonda
const FLANCO = [104, 178, 186], COSTAS = [64, 126, 154], BARRIGA = [238, 228, 186], LABIO = [204, 104, 108], ROSA = [222, 148, 140];
const NADADEIRA = [236, 162, 88], PONTA_DA_NADADEIRA = [196, 100, 74], RAIOS_DA_NADADEIRA = [9, 9, 5]; // costas, rabo e peito
// As bochechas (versão 1.1.36): a frente toda, menos a testa e os lábios. De onde elas crescem, na cabeça, e quanto cada ponto
// da pele as segue (x: do focinho ao rabo)
const DAS_BOCHECHAS = { y: -0.05, z: 0.13 };
const medirBochechas = (x, y) => suave(0.02, 0.11, x) * suave(0.37, 0.23, x) * suave(0.1, -0.03, y);
function lerPerfil(lista, s) {
  const S = PERFIL.s; let i = 0; while (i < S.length - 2 && s > S[i + 1]) i++;
  const p = (s - S[i]) / (S[i + 1] - S[i]), a = lista[Math.max(0, i - 1)], b = lista[i], c = lista[i + 1], d = lista[Math.min(S.length - 1, i + 2)];
  return 0.5 * (2 * b + (c - a) * p + (2 * a - 5 * b + 4 * c - d) * p * p + (3 * b - a - 3 * c + d) * p * p * p);
}
function pontoDoCorpo(s, t, alvo = new THREE.Vector3()) {
  const S = Math.max(0, s), cima = lerPerfil(PERFIL.cima, S), baixo = lerPerfil(PERFIL.baixo, S), c = Math.cos(t), n = Math.sin(t), dentro = s < 0 ? 0.55 : 1;
  const x = (s < 0 ? 0.035 : S) - 0.012 * c * (1 - suave(0, 0.09, S)) + 0.018 * n * n * (1 - suave(0, 0.06, S)) + 0.03 * n * n * suave(0.9, 1, S);
  return alvo.set(x, (cima + baixo) / 2 + (cima - baixo) / 2 * dentro * c, lerPerfil(PERFIL.lado, S) * dentro * (1 - 0.17 * c) * Math.sign(n) * Math.pow(Math.abs(n), 0.88));
}
const medirGuelra = (q) => 0.165 + 0.12 * Math.pow(Math.sin(Math.PI * limitar(q * 0.97 + 0.02)), 0.6); // borda da tampa da guelra; q: 0 nas costas, 1 na barriga
const RECUO = 0.05, paraU = (s) => (s + RECUO) / (1 + RECUO);

// Junta pedaços numa geometria só. bate: quanto o vértice balança (nadadeiras do peito)
class Montador {
  constructor() { this.pos = []; this.uv = []; this.normal = []; this.bate = []; this.indices = []; }
  ponto(p, u, v, n = null, bate = 0) { this.pos.push(p.x, p.y, p.z); this.uv.push(u, v); this.normal.push(...(n ? [n.x, n.y, n.z] : [0, 0, 1])); this.bate.push(bate); return this.pos.length / 3 - 1; }
  terminar(calcular = false) { const g = new THREE.BufferGeometry(); for (const [nome, lista, n] of [['position', this.pos, 3], ['uv', this.uv, 2], ['normal', this.normal, 3], ['bate', this.bate, 1]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(lista, n)); g.setIndex(this.indices); if (calcular) g.computeVertexNormals(); return g; }
}
function criarCorpo() { // 350 triângulos
  const m = new Montador(), L = LADOS_DO_CORPO, aneis = ANEIS;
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
  const g = m.terminar(); g.userData = { comecoDoFundo, fimDoFundo }; return g;
}
function criarNadadeiras() { // 30 triângulos; a textura tem 3 faixas: costas, rabo e peito
  const m = new Montador(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const nada = (base, ponta, faixa, colunas, bate = 0) => { let antes = null; for (let i = 0; i <= colunas; i++) { const u = i / colunas, x = (faixa + 0.02 + u * 0.96) / 3; base(u, a); ponta(u, b); const p = m.ponto(a, x, 0), q = m.ponto(b.add(a), x, 1, null, bate); if (antes) m.indices.push(antes[0], p, antes[1], p, q, antes[1]); antes = [p, q]; } };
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

// ---------- Pintura ----------
function criarTextura(dados, W, H) { const t = new THREE.DataTexture(new Uint8Array(dados.buffer), W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// Cores planas (versão 1.2.3, pedido do dono): costas, lado e barriga, o risco da guelra e a bochecha corada
function pintarPele() {
  const W = LARGURA, H = ALTURA, cor = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = (x / W) * (1 + RECUO) - RECUO, q = (1 - Math.cos((y / H) * DUAS_VOLTAS)) / 2, onda = 0.02 * Math.sin(s * 22), c = [...FLANCO];
    mudarCor(c, BARRIGA, suave(0.655, 0.675, q + onda));
    mudarCor(c, COSTAS, suave(0.255, 0.235, q + onda));
    mudarCor(c, ROSA, suave(1.05, 0.95, Math.hypot((s - 0.175) / 0.034, (q - 0.56) / 0.11)));
    mudarCor(c, COSTAS, suave(0.009, 0.006, Math.abs(s - medirGuelra(q))) * suave(0.24, 0.26, q) * suave(0.86, 0.84, q));
    mudarCor(c, s < -0.012 ? [104, 26, 36] : LABIO, suave(0.014, 0.009, s));
    const k = (y * W + x) * 4;
    for (let i = 0; i < 3; i++) cor[k + i] = c[i];
    cor[k + 3] = 255;
  }
  return criarTextura(cor, W, H);
}
// Tamanho de cada nadadeira (costas, rabo e peito), em metros, para o contorno ter a mesma grossura em todas
const TAMANHOS = [{ alto: 0.1, naBase: 0.63, naPonta: 0.63 }, { alto: 0.2, naBase: 0.09, naPonta: 0.42 }, { alto: 0.2, naBase: 0.06, naPonta: 0.14 }];
const PRETO = [16, 8, 0].map((casas) => (COR_DO_CONTORNO >> casas) & 255);
function pintarNadadeiras() { // é aqui, como nas folhas do coqueiro, que fica o detalhe: os raios e a ponta escura
  const W = 384, H = 128, cor = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const faixa = Math.min(2, Math.floor(x / (W / 3))), u = (x - faixa * W / 3) / (W / 3), v = y / H, k = (y * W + x) * 4, p = u * RAIOS_DA_NADADEIRA[faixa], f = Math.abs(p - Math.floor(p) - 0.5) * 2; // f: 1 no raio, 0 entre dois
    const corte = (faixa === 0 && u < 0.5 ? 1 - 0.5 * Math.pow(1 - f, 0.8) : 0.98 - 0.22 * (1 - f)), c = [...NADADEIRA];
    mudarCor(c, PONTA_DA_NADADEIRA, suave(0.6, 0.64, v - (1 - f) * 0.1));
    mudarCor(c, PONTA_DA_NADADEIRA, suave(0.8, 0.88, f) * 0.6);
    for (let i = 0; i < 3; i++) cor[k + i] = c[i]; // Contorno das nadadeiras: pintado na beira, porque folha fina não tem casco para inflar
    const ateABeira = Math.min((corte - v) * TAMANHOS[faixa].alto, Math.min(u, 1 - u) * misturar(TAMANHOS[faixa].naBase, TAMANHOS[faixa].naPonta, v)); if (ateABeira < ESPESSURA_DO_CONTORNO) { cor[k] = PRETO[0]; cor[k + 1] = PRETO[1]; cor[k + 2] = PRETO[2]; }
    cor[k + 3] = v > corte ? 0 : 255;
  }
  const t = criarTextura(cor, W, H); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// ---------- Juntas: diz quanto cada ponto da pele segue cada uma ----------
const CORPO = 0, CABECA = 1, MANDIBULA = 2, CAUDA = 3, BOCHECHAS = 4;
function prenderNasJuntas(geometria) {
  const posicao = geometria.attributes.position, normal = geometria.attributes.normal, juntas = [], pesos = [];
  for (let i = 0; i < posicao.count; i++) {
    const x = posicao.getX(i), y = posicao.getY(i), z = posicao.getZ(i); // aqui o peixe ainda olha para -x
    const queixo = y < 0.012 ? suave(0.1, 0.01, x) : 0, cabeca = suave(0.42, 0.27, x) * (1 - queixo), cauda = suave(0.72, 0.9, x);
    // Usa a 4ª vaga, que ali na frente a cauda não usa
    const incha = medirBochechas(x, y), resto = 1 - incha;
    juntas.push(CORPO, CABECA, MANDIBULA, incha > 0 ? BOCHECHAS : CAUDA);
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
  casco.setIndex([...indices.slice(LADOS_DO_CORPO * 6, comecoDoFundo), ...indices.slice(fimDoFundo)]);
  return casco;
}

// ---------- A cara (caraGrotesca.js): sobrancelhas, olhos desiguais, beiços ----------
const CARA = {
  cores: { escuro: [48, 92, 122], claro: [236, 226, 184], labio: [204, 104, 108], olho: [250, 230, 140] },
  montar(oficina) {
    const { detalhes } = oficina;
    // Um ponto da pele (s: do focinho ao rabo; t: em volta), no lugar de cada junta
    const daCabeca = (s, t) => { const p = pontoDoCorpo(s, t); return new THREE.Vector3(p.z * 1.06, p.y * 1.03 - 0.02, FOCINHO - 0.22 - p.x); };
    const doQueixo = (s, t) => daCabeca(s, t).add(new THREE.Vector3(0, 0.13, -0.03));
    const porBeico = (junta, onde, meio, quantaVolta) => {
      const pontos = Array.from({ length: 8 }, (_, i) => onde(0, meio + (i / 7 - 0.5) * quantaVolta));
      oficina.contornar(detalhes.tubo(junta, 'gengiva', pontos, pontos.map((_, i) => 0.0175 * (0.7 + 0.5 * Math.sin((i / 7) * Math.PI))), 5), 0.007);
    };
    porBeico('cabeca', daCabeca, 0, 3.2);
    porBeico('mandibula', doQueixo, Math.PI, 3);
    oficina.olho('cabeca', { lugar: [0.11, 0.1, 0.165], giro: [-0.12, 0.72, 0], raio: 0.073, lado: 1, peso: 1.05 });
    oficina.olho('cabeca', { lugar: [-0.11, 0.088, 0.175], giro: [-0.05, -0.72, 0], raio: 0.052, lado: -1, peso: 1.25, fecha: 0.5 });
  },
};

const semMudar = (material) => material;
// No mapa (usarCurvatura) os materiais curvam com o mundo. É sempre a própria função, nunca uma nova: ela é a chave
// de materiaisProntos
const escolherPreparo = (opcoes) => opcoes.prepararMaterial ?? (opcoes.usarCurvatura ? aplicarCurvaturaDoMundo : semMudar);
// As formas ([geometria, textura, extras] do corpo e das nadadeiras), o casco do contorno e os
// materiais, um jogo para cada prepararMaterial (com e sem a curvatura do mundo)
let formas = null, casco = null;
const materiaisProntos = new Map();
function obterPecas(prepararMaterial) {
  if (!formas) {
    formas = [
      [prenderNasJuntas(criarCorpo()), pintarPele(), {}],
      [prenderNasJuntas(criarNadadeiras()), pintarNadadeiras(), { alphaTest: 0.45, side: THREE.DoubleSide }],
    ];
    casco = criarCascoDoContorno(formas[0][0]);
  }
  if (!materiaisProntos.has(prepararMaterial)) {
    // A mesma luz e sombra do cenário e do macaquinho, sem luz própria (versão 1.2.3)
    materiaisProntos.set(prepararMaterial, formas.map(([, textura, extras]) => {
      const material = new THREE.MeshToonMaterial({ map: textura, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, ...extras });
      return prepararMaterial(material);
    }));
  }
  return formas.map(([geometria], i) => [geometria, materiaisProntos.get(prepararMaterial)[i]]);
}
// Chame na tela de carregamento, com as mesmas opções: pinta tudo antes de o jogo começar
export function prepararPeixeDesenho(opcoes = {}) { criarModeloDoPeixeDesenho(opcoes); }

// opcoes.usarCurvatura: verdadeiro no mapa (usa aplicarCurvaturaDoMundo).
// opcoes.prepararMaterial: outra função que recebe e devolve o material, no lugar dela.
// Passe sempre a mesma função, não uma nova a cada chamada: é por ela que os materiais são reaproveitados.
// opcoes.materialUnico: a silhueta, como nos outros modelos.
export function criarModeloDoPeixeDesenho(opcoes = {}) {
  const pecas = obterPecas(escolherPreparo(opcoes));
  const modelo = new THREE.Group(), criarJunta = (pai, y, z) => { const junta = new THREE.Bone(); junta.position.set(0, y, z); pai.add(junta); return junta; };
  const corpo = criarJunta(modelo, ALTURA_DEITADO, 0);
  corpo.rotation.order = 'YXZ'; // primeiro vira para o lado, depois deita (como em peixe.js)
  const cabeca = criarJunta(corpo, 0, 0.22), mandibula = criarJunta(cabeca, -0.13, 0.03), cauda = criarJunta(corpo, 0.01, -0.32), pegada = criarJunta(corpo, 0.01, -0.38);
  const bochechas = criarJunta(cabeca, DAS_BOCHECHAS.y, DAS_BOCHECHAS.z);
  modelo.updateMatrixWorld(true);
  const esqueleto = new THREE.Skeleton([corpo, cabeca, mandibula, cauda, bochechas]);
  if (!opcoes.materialUnico) pecas.push([casco, obterMaterialDoContorno(opcoes)]); // a silhueta não tem contorno
  for (const [geometria, material] of pecas) {
    const peca = new THREE.SkinnedMesh(geometria, opcoes.materialUnico ?? material);
    peca.userData.ehContorno = geometria === casco;
    peca.frustumCulled = false; // o mundo curvo tira a peça do lugar que a câmera espera
    modelo.add(peca);
    peca.updateMatrixWorld(true);
    peca.bind(esqueleto);
  }
  const trocarOlhos = porCaraGrotesca('peixe', modelo, { corpo, cabeca, mandibula }, CARA, opcoes);
  // O tamanho fica num grupo de dentro: o de fora pode ser esticado pelos efeitos (tranco)
  modelo.scale.setScalar(ESCALA_DO_PEIXE);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes: { trocarOlhos, corpo, cabeca, mandibula, cauda, pegada, bochechas, giroNaMao: GIRO_COMO_ARMA, comecoDoRitmo: Math.random() * 20 } };
}
