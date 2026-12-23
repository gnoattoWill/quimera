// O que o macaquinho e os bichos dividem: ruído, pintura das texturas e os 5 níveis de realismo.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from '../curvatura.js';

export const NIVEIS = [{ nome: 'Realista', R: 1 }, { nome: 'Realista suave', R: 0.72 }, { nome: 'Pintado', R: 0.46 }, { nome: 'Ilustrado', R: 0.2 }, { nome: 'Desenho', R: 0 }];
export const DUAS_VOLTAS = Math.PI * 2;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const p = limitar((x - a) / (b - a)); return p * p * (3 - 2 * p); };
export const misturar = (a, b, p) => a + (b - a) * p;
export const mudarCor = (c, alvo, p) => { for (let i = 0; i < 3; i++) c[i] = misturar(c[i], alvo[i], p); };
export const sortear = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function ruido(x, y) { const i = Math.floor(x), j = Math.floor(y), u = suave(0, 1, x - i), v = suave(0, 1, y - j); return misturar(misturar(sortear(i, j), sortear(i + 1, j), u), misturar(sortear(i, j + 1), sortear(i + 1, j + 1), u), v); }

function criarTextura(dados, W, H, ehCor, repeteV) {
  const t = new THREE.DataTexture(dados, W, H, THREE.RGBAFormat); t.colorSpace = ehCor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = repeteV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// O ruído de cada ponto (o "torto" do traço e o grão do casco) é o mesmo em todas as pinturas: a conta é feita uma vez e
// guardada, linha por linha. Sem isto, pintar os chefes na tela de carregamento demorava o dobro.
const LARGURA_DO_RUIDO = 1024, ALTURA_DO_RUIDO = 512, VALORES_POR_PONTO = 7;
let ruidosProntos = new Map(); // por nível de realismo: { dados, linhas }
function obterRuidos(R, linhas, torto, grosso) {
  if (!ruidosProntos.has(R)) ruidosProntos.set(R, { dados: new Float64Array(LARGURA_DO_RUIDO * ALTURA_DO_RUIDO * VALORES_POR_PONTO), linhas: 0 });
  const prontos = ruidosProntos.get(R), { dados } = prontos;
  for (; prontos.linhas < linhas; prontos.linhas++) for (let x = 0, y = prontos.linhas, k = y * LARGURA_DO_RUIDO * VALORES_POR_PONTO; x < LARGURA_DO_RUIDO; x++, k += VALORES_POR_PONTO) {
    dados[k] = (ruido(x / 9, y / 9) - 0.5) * torto + (ruido(x / 2.5, y / 2.5 + 50) - 0.5) * torto * 0.7; dados[k + 1] = (ruido(x / 9 + 80, y / 9) - 0.5) * torto + (ruido(x / 2.5 + 90, y / 2.5) - 0.5) * torto * 0.7;
    dados[k + 2] = ruido(x / 46, y / 46) - 0.5; dados[k + 3] = ruido(x / (6 * grosso), y / (6 * grosso) + 20) - 0.5; dados[k + 4] = ruido(x / 1.7, y / 1.7) - 0.5;
    dados[k + 5] = suave(0.74, 0.86, ruido(x / 3.1 + 33, y / 3.1)); dados[k + 6] = suave(0.68, 0.8, ruido(x / 7 + 11, y / 7 + 5));
  }
  return dados;
}
export const esquecerRuidos = () => { ruidosProntos = new Map(); }; // depois de pintar tudo: devolve a memória
// corDoPonto(u, v) devolve [r, g, b, a, liso]: o desenho, igual em todos os níveis. O realismo entra aqui:
// tipo 'casco' (pigmento, furinhos), 'pelo' (fios), 'pele' (poros e rugas) ou 'liso'. liso (0 a 1) apaga o tipo naquele ponto.
export function pintar(W, H, corDoPonto, { R = 0, tipo = 'casco', repeteV = false, relevo = 1, fioDeitado = false } = {}) { // fioDeitado: o pelo corre ao longo de u (braços, pernas e rabo)
  const cor = new Uint8Array(W * H * 4), brilho = new Uint8Array(W * H * 4), alto = new Float32Array(W * H), grosso = 1 + 2.6 * (1 - R), torto = 3.2 * R; // menos realismo, pinceladas mais grossas
  const ruidos = R > 0 && tipo !== 'liso' && W <= LARGURA_DO_RUIDO && H <= ALTURA_DO_RUIDO ? obterRuidos(R, H, torto, grosso) : null;
  if (R > 0 && tipo !== 'liso' && !ruidos) throw new Error('Pintura maior que o ruído pronto: aumente LARGURA_DO_RUIDO');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const doRuido = (y * LARGURA_DO_RUIDO + x) * VALORES_POR_PONTO, du = ruidos ? ruidos[doRuido] : 0, dv = ruidos ? ruidos[doRuido + 1] : 0;
    const p = corDoPonto((x + 0.5 + du) / W, (y + 0.5 + dv) / H), c = [p[0], p[1], p[2]], k = (y * W + x) * 4, liso = p[4] ?? 0; let h = 0, aspero = 0.5;
    if (R > 0 && tipo !== 'liso') {
      const n1 = ruidos[doRuido + 2], n2 = ruidos[doRuido + 3], n3 = ruidos[doRuido + 4]; let m = 1, mp = 1, hp = 0;
      if (tipo === 'pelo') { const a = fioDeitado ? y : x, b = fioDeitado ? x : y, onda = (ruido(a / 26, b / 34) - 0.5) * 9, f1 = ruido((a + onda) / (1.5 * grosso), b / (11 * grosso)) - 0.5, f2 = ruido((a + onda * 1.4) / (3.4 * grosso) + 70, b / (20 * grosso)) - 0.5; m = 1 + R * (f1 * 0.95 + f2 * 0.34 + n1 * 0.5); h = f1 * 3.6 + f2 * 1.8; aspero = 0.72 - f1 * 0.25; }
      if (tipo === 'casco') { const furo = ruidos[doRuido + 5], pinta = ruidos[doRuido + 6]; m = 1 + R * (n1 * 0.62 + n2 * 0.5 + n3 * 0.2 - furo * 0.24 - pinta * 0.2); h = n2 * 3.6 + n3 * 0.9 - furo * 2.2 + (c[0] + c[1] + c[2]) * 0.004; aspero = 0.3 + n2 * 0.4 + furo * 0.25; }
      if (tipo === 'pele' || liso) { const ruga = ruido(x / 11, y / 2.2) - 0.5, poro = suave(0.72, 0.85, ruido(x / 2.4 + 9, y / 2.4)); mp = 1 + R * (n1 * 0.34 + n2 * 0.2 + ruga * 0.12 - poro * 0.1); hp = ruga * 1.3 + n2 * 1.4 - poro * 1.1; if (tipo === 'pele') { m = mp; h = hp; aspero = 0.5 + n2 * 0.2; } else { m = misturar(m, mp, liso); h = misturar(h, hp, liso); aspero = misturar(aspero, 0.5, liso); } }
      const cinza = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11), cai = 1 - 0.3 * R * suave(0, 0.5, R), escuro = 1 - 0.13 * R; for (let i = 0; i < 3; i++) c[i] = (cinza + (c[i] - cinza) * cai) * m * escuro; // cores da natureza
    }
    for (let i = 0; i < 3; i++) cor[k + i] = limitar(c[i], 0, 255); cor[k + 3] = p[3] ?? 255; brilho[k + 1] = limitar(aspero, 0.05, 1) * 255; brilho[k + 3] = 255; alto[y * W + x] = h;
  }
  let normal = null;
  if (R > 0.1 && tipo !== 'liso') { const d = new Uint8Array(W * H * 4), f = 0.34 * R * relevo; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (alto[y * W + (x + W - 1) % W] - alto[y * W + (x + 1) % W]) * f, b = (alto[((y + H - 1) % H) * W + x] - alto[((y + 1) % H) * W + x]) * f, m = 1 / Math.hypot(a, b, 1), k = (y * W + x) * 4; d[k] = (a * m + 1) * 127.5; d[k + 1] = (b * m + 1) * 127.5; d[k + 2] = (m + 1) * 127.5; d[k + 3] = 255; } normal = criarTextura(d, W, H, false, repeteV); }
  return { cor: criarTextura(cor, W, H, true, repeteV), normal, brilho: tipo === 'liso' ? null : criarTextura(brilho, W, H, false, repeteV) };
}
const TONS = new THREE.DataTexture(new Uint8Array([150, 255]), 2, 1, THREE.RedFormat); TONS.needsUpdate = true;
export function criarMaterial(pintura, R, { molhado = 0.5, luz = 0.16, usarCurvatura = false, brilhaNoEscuro = luz > 0.3, ...extra } = {}) { // usarCurvatura: nas ilhas o mundo curva; no visualizador e no catálogo, não
  const curvar = (material) => { if (!brilhaNoEscuro) material.defines = { ...material.defines, SEM_LUZ_PROPRIA: '' }; return usarCurvatura ? aplicarCurvaturaDoMundo(material) : material; }; // SEM_LUZ_PROPRIA: escuridao.js
  const aceso = { map: pintura.cor, emissive: 0xffffff, emissiveMap: pintura.cor, emissiveIntensity: misturar(luz * 1.25, luz * 0.35, R) };
  if (R === 0) return curvar(new THREE.MeshToonMaterial({ ...aceso, gradientMap: TONS, ...extra }));
  return curvar(new THREE.MeshStandardMaterial({ ...aceso, normalMap: pintura.normal, roughnessMap: pintura.brilho, roughness: pintura.brilho ? misturar(1.1, 0.62, molhado) : misturar(0.6, 0.12, molhado), metalness: 0.04, envMapIntensity: misturar(0.8, 0.8 + molhado, R), ...extra }));
}
export const TINTA = (c, R, tipo = 'casco') => pintar(32, 32, () => c, { R, tipo, repeteV: true });

// ---------- Formas ----------
export function criarTubo(pontos, raios, lados = 6, achatado = 1) { // u ao longo, v em volta
  const pos = [], uv = [], indices = [], n = pontos.length, X = V(0, 0, 0), Y = V(0, 0, 0);
  pontos.forEach((p, i) => { const t = pontos[Math.min(n - 1, i + 1)].clone().sub(pontos[Math.max(0, i - 1)]).normalize(); X.crossVectors(Math.abs(t.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0), t).normalize(); Y.crossVectors(t, X); for (let j = 0; j <= lados; j++) { const a = (j / lados) * DUAS_VOLTAS, q = p.clone().addScaledVector(X, Math.cos(a) * raios[i]).addScaledVector(Y, Math.sin(a) * raios[i] * achatado); pos.push(q.x, q.y, q.z); uv.push(i / (n - 1), j / lados); } });
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; indices.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals(); return soldarNormais(g);
}
export function soldarNormais(g) { // pontos no mesmo lugar usam a mesma normal: sem costura na luz nem buraco no contorno
  const p = g.attributes.position, n = g.attributes.normal, soma = new Map(), chave = (i) => Math.round(p.getX(i) * 2000) + ',' + Math.round(p.getY(i) * 2000) + ',' + Math.round(p.getZ(i) * 2000);
  for (let i = 0; i < p.count; i++) { const k = chave(i), s = soma.get(k) ?? V(0, 0, 0); s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i); soma.set(k, s); }
  for (const s of soma.values()) s.normalize(); for (let i = 0; i < p.count; i++) { const s = soma.get(chave(i)); n.setXYZ(i, s.x, s.y, s.z); } return g;
}
export function criarPlaca(colunas, linhas, ponto) { const g = new THREE.PlaneGeometry(1, 1, colunas, linhas), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const q = ponto(uv.getX(i), uv.getY(i)); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; }
export function criarCalota(raioX, raioY, fundo, abre = 0.8) { // disco abaulado para o olho; uv em disco
  const disco = (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, k = Math.max(Math.abs(a), Math.abs(b)), n = Math.hypot(a, b) || 1; return [a / n * k, b / n * k]; }, g = criarPlaca(5, 5, (u, v) => { const [x, y] = disco(u, v); return V(x * abre * raioX, y * abre * raioY, fundo * Math.sqrt(1 - (x * x + y * y) * abre * abre)); });
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const [x, y] = disco(uv.getX(i), uv.getY(i)); uv.setXY(i, 0.5 + x * 0.46, 0.5 + y * 0.46); } return g;
}
export function contarTriangulos(grupo) { let n = 0; grupo.traverse((o) => { if (o.isMesh && !o.userData.ehContorno) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return Math.round(n); }
