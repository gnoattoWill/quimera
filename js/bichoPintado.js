// Kit dos mobs ilustrados: bichos de poucos triângulos com UMA pele pintada, que dobra nas juntas (SkinnedMesh).
// Sem fotos: a textura é pintada por conta, uma vez, no carregamento (prepararBichosPintados).
//
// Como um bicho é feito (ex.: polvo.js):
//   1) as JUNTAS, com os mesmos nomes e lugares que a pose e o combate já usam;
//   2) as PEÇAS: cada uma é uma superfície f(u, v), que devolve um ponto. u dá a volta (0 a 1) e v vai de uma ponta à
//      outra (0 a 1). "tubo" segue um caminho; "ovo" é uma bola achatada;
//   3) a PINTURA de cada peça: uma função que recebe "t" (o pedacinho a pintar) e muda t.c, a cor [r, g, b].
//      t.u e t.v: onde está na superfície; t.p: onde está no espaço [x, y, z]; t.alfa: 0 é furo.
// Forma, textura e materiais são criados uma vez por tipo e divididos entre todos os bichos iguais.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { obterMaterialDoContorno } from './personagem.js';

// ===== Valores para ajustar testando (valem para todos) =====
export const REALISMO = 0.2; // 0: desenho chapado; 1: pele realista, cheia de detalhes (era o nível 4, "Ilustrado")
const TEM_CONTORNO = true; // o contorno preto do macaquinho
const ESPESSURA_DO_CONTORNO = 0.016; // metros
const SATURACAO = 1.25;
const TAMANHO_DA_TEXTURA = 256; // pixels de cada lado; 512 fica mais nítido e pesa 4 vezes mais
const LUZ_PROPRIA = 0.2; // a cor continua viva na sombra
// =============================================================
const LADO_DO_PAPEL = 512; // as células são medidas neste papel, qualquer que seja o tamanho da textura
const MARGEM = 2 * LADO_DO_PAPEL / TAMANHO_DA_TEXTURA; // a tinta de uma célula não vaza na outra

// ---------- Contas curtas usadas nas pinturas ----------
export const VOLTA = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const limitar = (valor, minimo = 0, maximo = 1) => Math.min(maximo, Math.max(minimo, valor));
export const misturar = (a, b, fracao) => a + (b - a) * fracao;
export const suave = (de, ate, valor) => { const p = limitar((valor - de) / (ate - de)); return p * p * (3 - 2 * p); };
export const morro = (valor, meio, largura) => Math.exp(-(((valor - meio) / largura) ** 2)); // 1 no meio, some para os lados
export const mudar = (cor, alvo, quanto) => { for (let i = 0; i < 3; i++) cor[i] += (alvo[i] - cor[i]) * quanto; };
export const vezes = (cor, quanto) => { cor[0] *= quanto; cor[1] *= quanto; cor[2] *= quanto; };
export const tom = (doDesenho, doRealista, realismo) => [0, 1, 2].map((i) => misturar(doDesenho[i], doRealista[i], realismo));
// Mancha irregular: passa do limiar (0 a 1), pinta. No desenho, a beira é seca
export const mancha = (valor, limiar, realismo) => { const macio = misturar(0.015, 0.16, realismo); return suave(limiar - macio, limiar + macio, valor); };

const sortear = (x, y, z = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function ruido(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [a, b, c] = [x - i, y - j, z - k];
  const [u, v, w] = [a * a * (3 - 2 * a), b * b * (3 - 2 * b), c * c * (3 - 2 * c)];
  const linha = (q, r) => misturar(sortear(i, j + q, k + r), sortear(i + 1, j + q, k + r), u);
  return misturar(misturar(linha(0, 0), linha(1, 0), v), misturar(linha(0, 1), linha(1, 1), v), w);
}
// Nuvem de 0 a 1 no ponto p; escala maior: manchas menores
export const nuvem = (p, escala, semente = 0) => ruido(p[0] * escala + semente, p[1] * escala + 7, p[2] * escala + 3) * 0.6
  + ruido(p[0] * escala * 2.1 + semente, p[1] * escala * 2.1, p[2] * escala * 2.1) * 0.27 + ruido(p[0] * escala * 4.4, p[1] * escala * 4.4 + semente, p[2] * escala * 4.4) * 0.13;
// Bolinhas espalhadas: { d: distância até a mais perto, sorte: 0 a 1, de cada bolinha }. O mesmo objeto sempre
const bolinhaMaisPerto = { d: 9, sorte: 0 };
// num papel (x, y); volta: de quantas em quantas colunas ele se repete (para não ter emenda)
export function bolinhas(x, y, volta = 0, bagunca = 0.7) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  bolinhaMaisPerto.d = 9;
  for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) {
    const coluna = volta ? ((a % volta) + volta) % volta : a;
    const distancia = Math.hypot(a + 0.5 + (sortear(coluna, b, 5) - 0.5) * bagunca - x, b + 0.5 + (sortear(coluna, b, 9) - 0.5) * bagunca - y);
    if (distancia < bolinhaMaisPerto.d) { bolinhaMaisPerto.d = distancia; bolinhaMaisPerto.sorte = sortear(coluna, b, 13); }
  }
  return bolinhaMaisPerto;
}
// no espaço: não esticam em nenhum lado do corpo
export function bolinhas3(p, escala) {
  const [x, y, z] = [p[0] * escala + 50, p[1] * escala + 50, p[2] * escala + 50];
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  bolinhaMaisPerto.d = 9;
  for (let c = k - 1; c <= k + 1; c++) for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) {
    const distancia = Math.hypot(a + 0.15 + 0.7 * sortear(a, b, c) - x, b + 0.15 + 0.7 * sortear(a + 91, b, c) - y, c + 0.15 + 0.7 * sortear(a, b + 57, c) - z);
    if (distancia < bolinhaMaisPerto.d) { bolinhaMaisPerto.d = distancia; bolinhaMaisPerto.sorte = sortear(a, b, c + 33); }
  }
  return bolinhaMaisPerto;
}

// ---------- Superfícies ----------
// Curva macia que passa por todos os pontos da lista
function lerCaminho(lista, v) {
  const ultimo = lista.length - 1, k = limitar(v) * ultimo, i = Math.min(ultimo - 1, Math.floor(k)), p = k - i;
  const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((j) => lista[limitar(j, 0, ultimo)]);
  return b.map((_, e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * p + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * p * p + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * p * p * p));
}
// Tubo por um caminho de [x, y, z, raio, achatamento]. u = 0 fica virado para "cima"
export function tubo(pontos, cima = [0, 1, 0]) {
  const lista = pontos.map(([x, y, z, raio, achatamento = 1]) => [x, y, z, raio, achatamento]);
  const paraCima = V(...cima);
  return (u, v) => {
    const [x, y, z, raio, achatamento] = lerCaminho(lista, v);
    const antes = lerCaminho(lista, Math.max(0, v - 0.01)), depois = lerCaminho(lista, Math.min(1, v + 0.01));
    const direcao = V(depois[0] - antes[0], depois[1] - antes[1], depois[2] - antes[2]).normalize();
    const alto = paraCima.clone().addScaledVector(direcao, -paraCima.dot(direcao)).normalize();
    const lado = V().crossVectors(direcao, alto);
    const angulo = u * VOLTA, r = Math.max(0, raio);
    return V(x, y, z).addScaledVector(alto, Math.cos(angulo) * r * achatamento).addScaledVector(lado, Math.sin(angulo) * r);
  };
}
// Ovo com o polo virado para "frente" (v = 0). ate: até onde vai (1: inteiro; 0.5: meia bola)
export function ovo(centro, raios, frente = [0, 0, 1], fora = [1, 0, 0], ate = 1) {
  const paraFrente = V(...frente).normalize(), paraFora = V(...fora);
  paraFora.addScaledVector(paraFrente, -paraFora.dot(paraFrente)).normalize();
  const paraCima = V().crossVectors(paraFrente, paraFora);
  if (paraCima.y < -0.01 || (Math.abs(paraCima.y) <= 0.01 && paraCima.z < 0)) paraCima.negate();
  return (u, v) => {
    const angulo = u * VOLTA, abertura = v * ate * Math.PI, seno = Math.sin(abertura);
    const d = V().addScaledVector(paraFrente, Math.cos(abertura)).addScaledVector(paraFora, Math.cos(angulo) * seno).addScaledVector(paraCima, Math.sin(angulo) * seno);
    return V(d.x * raios[0] + centro[0], d.y * raios[1] + centro[1], d.z * raios[2] + centro[2]);
  };
}

// Pintura do olho: uma bola escura, sem branco, com dois brilhos e a pálpebra brava, que desce para o meio da cara.
// iris: o tom de baixo; irisDeFora: o da beira; pele: () => a cor da pálpebra; ate: o mesmo do ovo; tamanho: quanto dele é olho
export const pintorDoOlho = ({ iris, irisDeFora = iris, pele, ate = 0.5, tamanho = 1 }) => (t) => {
  const { c } = t, raio = t.v * ate * 2 / tamanho, angulo = t.u * VOLTA;
  const paraFora = Math.cos(angulo) * raio, paraCima = Math.sin(angulo) * raio, BRANCO = [255, 255, 255], PRETO = [16, 10, 18];
  c.splice(0, 3, 22, 14, 30);
  mudar(c, iris, suave(0.05, -0.75, paraCima) * suave(1.02, 0.6, raio) * 0.42);
  mudar(c, irisDeFora, suave(0.72, 0.95, raio) * 0.35);
  mudar(c, BRANCO, suave(0.25, 0.2, Math.hypot(paraFora + 0.22, paraCima - 0.18)));
  mudar(c, BRANCO, suave(0.115, 0.075, Math.hypot(paraFora - 0.26, paraCima + 0.3)) * 0.92);
  const palpebra = 0.4 + 0.38 * paraFora, fechado = Math.max(suave(-0.02, 0.03, paraCima - palpebra), suave(0.94, 1, raio));
  if (fechado > 0) { mudar(c, pele(t), fechado); vezes(c, 1 - 0.35 * REALISMO * morro(paraCima, palpebra, 0.12) * fechado); }
  const traco = misturar(0.17, 0.05, suave(0, 0.5, REALISMO));
  mudar(c, PRETO, suave(traco, traco - 0.05, Math.abs(paraCima - palpebra - traco * 0.6)) * suave(1.15, 1.0, raio) * misturar(1, 0.75, REALISMO));
  mudar(c, PRETO, suave(0.08, 0.03, Math.abs(raio - 0.98)) * 0.8);
};

// ---------- Montagem ----------
class BichoPintado {
  constructor() { this.modelo = new THREE.Group(); this.juntas = []; this.pecas = []; this.celulas = {}; }
  // pai: outra junta, ou null para o modelo
  junta(pai, x, y, z, giroY = 0) {
    const junta = new THREE.Bone();
    junta.position.set(x, y, z);
    junta.rotation.y = giroY;
    (pai ?? this.modelo).add(junta);
    this.juntas.push(junta);
    return junta;
  }
  // celula: [x, y, largura, altura] no papel de 512. colunas e linhas: os triângulos (linhas pode ser a lista dos v).
  // onde: [{ junta, espelho, lugar }], a mesma peça em vários lugares. tipo: 'pele', 'olho' ou 'folha' (fina, com furos)
  // puxa(ponto): [[junta, peso], ...], para a peça que dobra em mais de uma. traco: a grossura do contorno (1: normal)
  // pintar: sem ela, usa a pintura de outra peça na mesma célula
  peca(nome, celula, { f, colunas, linhas, tipo = 'pele', onde, puxa = null, traco = tipo === 'olho' ? 0.25 : 1, pintar = null }) {
    this.celulas[nome] = { celula, f, pintar };
    for (const lugarDela of onde) this.pecas.push({ nome, f, colunas, linhas, tipo, puxa, traco, ...lugarDela });
  }
}

// Uma geometria para a pele, uma para as folhas e o casco preto do contorno
function criarFormas(bicho, escala) {
  bicho.modelo.updateMatrixWorld(true);
  const formas = { pele: criarListas(), folha: criarListas() };
  const numeroDaJunta = new Map(bicho.juntas.map((junta, i) => [junta, i]));
  const giroDaJunta = new THREE.Matrix3();
  for (const peca of bicho.pecas) {
    const { nome, f, colunas, tipo, puxa, traco, junta, espelho = false, lugar = [0, 0, 0] } = peca;
    const ehFolha = tipo === 'folha', listas = ehFolha ? formas.folha : formas.pele, primeiro = listas.posicoes.length / 3;
    const [celulaX, celulaY, celulaLargura, celulaAltura] = bicho.celulas[nome].celula;
    const valoresDeV = Array.isArray(peca.linhas) ? peca.linhas : Array.from({ length: peca.linhas + 1 }, (_, i) => i / peca.linhas);
    const PASSO = 0.004;
    const medirNormal = (u, v) => { const w = limitar(v, 0.012, 0.988); return V().crossVectors(f(u + PASSO, w).sub(f(u - PASSO, w)), f(u, Math.min(1, w + PASSO)).sub(f(u, Math.max(0, w - PASSO)))).normalize(); };
    // De que lado é o "fora"? Vários pontos votam, comparando com o meio da peça
    let votos = 0;
    if (!ehFolha) for (const v of [0.2, 0.5, 0.8]) {
      const meio = V();
      for (let i = 0; i < 8; i++) meio.addScaledVector(f(i / 8, v), 1 / 8);
      for (let i = 0; i < 8; i++) votos += Math.sign(medirNormal(i / 8, v).dot(f(i / 8, v).sub(meio)));
    }
    const sinal = votos < 0 ? -1 : 1;
    giroDaJunta.setFromMatrix4(junta.matrixWorld);
    for (const v of valoresDeV) {
      // Numa ponta fechada, todos os pontos têm a mesma normal: a média
      const ehPonta = !ehFolha && f(0, v).distanceTo(f(0.5, v)) < 1e-4;
      const normalDaPonta = ehPonta ? Array.from({ length: 12 }, (_, i) => medirNormal(i / 12, v)).reduce((soma, n) => soma.add(n), V()).normalize() : null;
      for (let i = 0; i <= colunas; i++) {
        const u = i / colunas, ponto = f(u, v), normal = (normalDaPonta?.clone() ?? medirNormal(u, v)).multiplyScalar(sinal);
        if (ehFolha && normal.y < 0) normal.negate();
        if (espelho) { ponto.x *= -1; normal.x *= -1; }
        ponto.add(V(...lugar));
        const puxoes = puxa ? puxa(ponto) : [[junta, 1]];
        ponto.applyMatrix4(junta.matrixWorld);
        normal.applyMatrix3(giroDaJunta).normalize();
        listas.posicoes.push(ponto.x, ponto.y, ponto.z);
        listas.normais.push(normal.x, normal.y, normal.z);
        listas.lugares.push((celulaX + MARGEM + u * (celulaLargura - 2 * MARGEM)) / LADO_DO_PAPEL, (celulaY + MARGEM + v * (celulaAltura - 2 * MARGEM)) / LADO_DO_PAPEL);
        for (let k = 0; k < 4; k++) { listas.juntas.push(puxoes[k] ? numeroDaJunta.get(puxoes[k][0]) : 0); listas.pesos.push(puxoes[k]?.[1] ?? 0); }
        listas.tracos.push(typeof traco === 'function' ? traco(v) : traco);
      }
    }
    const { posicoes } = listas;
    const estaoJuntos = (a, b) => Math.hypot(posicoes[a * 3] - posicoes[b * 3], posicoes[a * 3 + 1] - posicoes[b * 3 + 1], posicoes[a * 3 + 2] - posicoes[b * 3 + 2]) < 1e-5;
    const estaDoAvesso = (sinal < 0) !== espelho;
    const porTriangulo = (a, b, c) => { if (!estaoJuntos(a, b) && !estaoJuntos(b, c) && !estaoJuntos(a, c)) listas.triangulos.push(...(estaDoAvesso ? [a, c, b] : [a, b, c])); };
    for (let linha = 0; linha < valoresDeV.length - 1; linha++) for (let i = 0; i < colunas; i++) {
      const a = primeiro + linha * (colunas + 1) + i, b = a + colunas + 1;
      porTriangulo(a, a + 1, b);
      porTriangulo(b, a + 1, b + 1);
    }
  }
  const { pele, folha } = formas;
  const casco = criarGeometria({ ...pele, posicoes: pele.posicoes.map((valor, i) => valor + pele.normais[i] * pele.tracos[Math.floor(i / 3)] * ESPESSURA_DO_CONTORNO / escala) });
  return { pele: criarGeometria(pele), folha: folha.triangulos.length ? criarGeometria(folha) : null, casco };
}
const criarListas = () => ({ posicoes: [], normais: [], lugares: [], juntas: [], pesos: [], tracos: [], triangulos: [] });
function criarGeometria({ posicoes, normais, lugares, juntas, pesos, triangulos }) {
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  geometria.setAttribute('normal', new THREE.Float32BufferAttribute(normais, 3));
  geometria.setAttribute('uv', new THREE.Float32BufferAttribute(lugares, 2));
  geometria.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(juntas, 4));
  geometria.setAttribute('skinWeight', new THREE.Float32BufferAttribute(pesos, 4));
  geometria.setIndex(triangulos);
  return geometria;
}

// ---------- Textura ----------
function pintarTextura(celulas) {
  const N = TAMANHO_DA_TEXTURA, pixels = new Uint8ClampedArray(N * N * 4), papelPorPixel = LADO_DO_PAPEL / N;
  const GRADE = 40; // a superfície é medida numa grade e, entre os pontos dela, misturada: bem mais rápido
  for (const { celula: [celulaX, celulaY, largura, altura], f, pintar } of Object.values(celulas)) {
    if (!pintar) continue;
    const grade = [];
    for (let j = 0; j <= GRADE; j++) for (let i = 0; i <= GRADE; i++) grade.push(f(i / GRADE, j / GRADE).toArray());
    const p = [0, 0, 0], t = { u: 0, v: 0, p, c: [0, 0, 0], alfa: 1 };
    const [x0, y0, x1, y1] = [celulaX, celulaY, celulaX + largura, celulaY + altura].map((lado) => Math.round(lado / papelPorPixel));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      t.u = limitar(((x + 0.5) * papelPorPixel - celulaX - MARGEM) / (largura - 2 * MARGEM));
      t.v = limitar(((y + 0.5) * papelPorPixel - celulaY - MARGEM) / (altura - 2 * MARGEM));
      t.alfa = 1;
      const i = Math.min(GRADE - 1, Math.floor(t.u * GRADE)), j = Math.min(GRADE - 1, Math.floor(t.v * GRADE)), a = t.u * GRADE - i, b = t.v * GRADE - j;
      const canto = j * (GRADE + 1) + i, cantos = [grade[canto], grade[canto + 1], grade[canto + GRADE + 1], grade[canto + GRADE + 2]];
      for (let e = 0; e < 3; e++) p[e] = (cantos[0][e] * (1 - a) + cantos[1][e] * a) * (1 - b) + (cantos[2][e] * (1 - a) + cantos[3][e] * a) * b;
      pintar(t);
      const cinza = t.c[0] * 0.3 + t.c[1] * 0.59 + t.c[2] * 0.11, lugar = (y * N + x) * 4;
      for (let e = 0; e < 3; e++) pixels[lugar + e] = cinza + (t.c[e] - cinza) * SATURACAO;
      pixels[lugar + 3] = t.alfa * 255;
    }
  }
  const textura = criarTextura(pixels);
  // A mesma pintura em cinza claro: o bicho gasto na mão brilha vermelho por cima dela (desgasteDoBicho.js)
  const cinzas = new Uint8ClampedArray(pixels.length);
  for (let i = 0; i < pixels.length; i += 4) { cinzas.fill(70 + (pixels[i] * 0.3 + pixels[i + 1] * 0.59 + pixels[i + 2] * 0.11) * 0.72, i, i + 3); cinzas[i + 3] = 255; }
  textura.userData.pinturaDoDesgaste = criarTextura(cinzas);
  return textura;
}
function criarTextura(pixels) {
  const textura = new THREE.DataTexture(new Uint8Array(pixels.buffer), TAMANHO_DA_TEXTURA, TAMANHO_DA_TEXTURA, THREE.RGBAFormat);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = 4;
  textura.needsUpdate = true;
  return textura;
}

// ---------- O que é dividido entre os bichos iguais ----------
let doisTons = null; // luz e sombra, sem brilho
function obterDoisTons() {
  if (!doisTons) { doisTons = new THREE.DataTexture(new Uint8Array([150, 255]), 2, 1, THREE.RedFormat); doisTons.needsUpdate = true; }
  return doisTons;
}
const receitas = new Map(); // nome → a função que monta o bicho
const prontos = new Map(); // nome → { formas, textura, materiais: { true, false } }, com e sem a curvatura do mundo
function obterPronto(nome, bicho, escala) {
  if (!prontos.has(nome)) prontos.set(nome, { formas: criarFormas(bicho, escala), textura: pintarTextura(bicho.celulas), materiais: {} });
  return prontos.get(nome);
}
function obterMateriais(pronto, usarCurvatura) {
  const criarMaterial = (extras) => {
    const material = new THREE.MeshToonMaterial({
      map: pronto.textura, gradientMap: obterDoisTons(), emissive: 0xffffff, emissiveMap: pronto.textura, emissiveIntensity: LUZ_PROPRIA, ...extras,
    });
    material.defines = { ...material.defines, SEM_LUZ_PROPRIA: '' }; // no Abismo ele escurece como os outros (escuridao.js)
    return usarCurvatura ? aplicarCurvaturaDoMundo(material) : material;
  };
  pronto.materiais[usarCurvatura] ??= { pele: criarMaterial({}), folha: criarMaterial({ alphaTest: 0.45, side: THREE.DoubleSide }) };
  return pronto.materiais[usarCurvatura];
}

// Guarda a receita de um bicho. montar(bicho): cria juntas e peças e devolve { escala, partes, ajeitarPose }
export function registrarBichoPintado(nome, montar) { receitas.set(nome, montar); }

// Pinta todos antes de o jogo começar: chame na tela de carregamento, com as mesmas opções do mapa
export function prepararBichosPintados(opcoes = {}) { for (const nome of receitas.keys()) criarModeloPintado(nome, opcoes); }

// opcoes: { usarCurvatura, materialUnico (a silhueta do catálogo) }. Devolve { modelo, partes }, como os outros mobs.
// partes.ajeitarPose: o movimento a mais de cada bicho; a pose dele chama no fim
export function criarModeloPintado(nome, opcoes = {}) {
  const bicho = new BichoPintado();
  const { escala, partes, ajeitarPose = () => {} } = receitas.get(nome)(bicho);
  const pronto = obterPronto(nome, bicho, escala);
  const materiais = obterMateriais(pronto, Boolean(opcoes.usarCurvatura));
  bicho.modelo.updateMatrixWorld(true);
  const esqueleto = new THREE.Skeleton(bicho.juntas);
  const porPeca = (geometria, material) => {
    const peca = new THREE.SkinnedMesh(geometria, opcoes.materialUnico ?? material);
    peca.frustumCulled = false; // o mundo curvo tira a peça do lugar que a câmera espera
    bicho.modelo.add(peca);
    peca.updateMatrixWorld(true);
    peca.bind(esqueleto);
    return peca;
  };
  porPeca(pronto.formas.pele, materiais.pele);
  if (pronto.formas.folha) porPeca(pronto.formas.folha, materiais.folha);
  if (TEM_CONTORNO && !opcoes.materialUnico) porPeca(pronto.formas.casco, obterMaterialDoContorno(opcoes)).userData.ehContorno = true;
  // O tamanho fica num grupo de dentro: o de fora pode ser esticado pelos efeitos (tranco)
  bicho.modelo.scale.setScalar(escala);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(bicho.modelo);
  return { modelo: grupoDeFora, partes: { ...partes, ajeitarPose } };
}
