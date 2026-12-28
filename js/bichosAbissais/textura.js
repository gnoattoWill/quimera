// A pele: por cima da cor de cada peça entram, nesta ordem, sombra nas pontas, pigmento, o padrão (placas, pintas com anel,
// escamas, casca, rugas, pedra, madeira, osso) e o tom. É a receita dos chefes do jogo
// (chefesIlustrados/estilo.js) sem o realismo e com um tom de fotografia velha.
import { VOLTA, limitar, misturar, mudar, nuvem, suave } from '../bichoPintado.js';
export const TINTA = [22, 14, 22];
const sorte = (x, y, z) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
// Células no espaço: [distância até a mais perto, até a segunda, sorte dela]. O mesmo vetor sempre
const perto = [9, 9, 0];
function celulas(x, y, z) {
  const i0 = Math.floor(x - 0.5), j0 = Math.floor(y - 0.5), k0 = Math.floor(z - 0.5); let a = 9, b = 9, s = 0;
  for (let i = i0; i < i0 + 2; i++) for (let j = j0; j < j0 + 2; j++) for (let k = k0; k < k0 + 2; k++) { const dx = i + 0.2 + sorte(i, j, k) * 0.6 - x, dy = j + 0.2 + sorte(j, k, i + 9) * 0.6 - y, dz = k + 0.2 + sorte(k, i + 5, j) * 0.6 - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < a) { b = a; a = d; s = sorte(i, k, j + 3); } else if (d < b) b = d; }
  perto[0] = a; perto[1] = b; perto[2] = s; return perto;
}
const linha = (valor, grossura, macio = grossura * 0.6) => suave(grossura + macio, grossura, Math.abs((((valor % 1) + 1) % 1) - 0.5)); // risco no meio de cada volta
const escurecer = (c, quanto) => { c[0] *= 1 - quanto; c[1] *= 1 - quanto * 0.96; c[2] *= 1 - quanto * 0.88; };
const clarear = (c, quanto) => { c[0] += (236 - c[0]) * quanto; c[1] += (220 - c[1]) * quanto; c[2] += (186 - c[2]) * quanto; };

// tipo: o padrão. f: repetições por metro (bicho pequeno, número maior). forca: 0 a 1. traco: quanto de nanquim
export function texturizar(t, { tipo = 'pele', f = 3, forca = 1, traco = 1, semente = 0 } = {}) {
  const { u, v, p, c } = t, x = p[0] * f + semente, y = p[1] * f, z = p[2] * f, claridade = (c[0] + c[1] + c[2]) / 765;
  if (claridade < 0.13) return; // boca e furos ficam lisos
  const ponta = 1 - suave(0, 0.2, v) * suave(0, 0.2, 1 - v), grande = nuvem([x, y, z], 0.9, 3) - 0.5, fina = nuvem([x, y, z], 5, 8) - 0.5;
  // 1. pigmento, e escuro nas juntas
  const m = 1 + grande * 0.75 * forca + fina * 0.34 * forca; c[0] *= m; c[1] *= m * (1 - grande * 0.08); c[2] *= m * (1 + grande * 0.1); escurecer(c, ponta * 0.3 * forca);
  if (tipo === 'liso') { escurecer(c, 0.2 * suave(0.12, 0.16, grande)); }
  // 2. o padrão
  if (tipo === 'placas' && claridade > 0.66) { const k = p[1] * 6.5 * f / 2; mudar(c, [150, 88, 44], 0.5 * linha(k, 0.05)); escurecer(c, 0.12 * ((k % 1 + 1) % 1)); } // barriga lisa, em gomos
  else if (tipo === 'placas') { const [a, b, s] = celulas(x * 1.5, y * 1.5, z * 1.5), beira = b - a; escurecer(c, (0.36 + 0.26 * s) * suave(0.07, 0.12, beira)); clarear(c, 0.28 * suave(0.12, 0.05, beira) * forca); mudar(c, TINTA, 0.3 * suave(0.2, 0.17, beira) * suave(0.12, 0.15, beira)); }
  else if (tipo === 'pintas') { const [a, , s] = celulas(x * 1.5, y * 1.5, z * 1.5), r = 0.1 + 0.2 * s; if (s > 0.3) escurecer(c, 0.5 * suave(r + 0.03, r - 0.02, a)); }
  else if (tipo === 'aneis') { const [a, , s] = celulas(x * 1.25, y * 1.25, z * 1.25), r = 0.1 + 0.2 * s; if (s > 0.25 && (f > 1 || p[1] > 6.6 || p[2] < 0.3)) { mudar(c, TINTA, 0.78 * suave(r + 0.05, r + 0.015, a) * forca); if (a < r) { c[0] = 224; c[1] = 128 - 40 * s; c[2] = 62; escurecer(c, 0.35 * (a / r)); mudar(c, TINTA, suave(r * 0.42, r * 0.3, a)); } } }
  else if (tipo === 'escamas') { const linhas = 26, k = v * linhas, fila = Math.floor(k), h = ((u * 22 + (fila % 2) * 0.5) % 1) - 0.5, g = k - fila, arco = Math.hypot(h * 1.15, g * 0.95) ; escurecer(c, 0.32 * suave(0.35, 0.75, arco)); mudar(c, TINTA, 0.6 * suave(0.06, 0.03, Math.abs(arco - 0.62)) * forca); clarear(c, 0.16 * suave(0.35, 0.1, arco)); }
  else if (tipo === 'casca') { const k = v * 9 + grande * 0.4, g = ((k % 1) + 1) % 1; escurecer(c, 0.4 * suave(0.45, 1, g)); clarear(c, 0.22 * suave(0.2, 0.05, g)); mudar(c, TINTA, 0.85 * suave(0.05, 0.02, Math.min(g, 1 - g))); const [a, , s] = celulas(x * 3, y * 3, z * 3); if (s > 0.6) mudar(c, TINTA, 0.55 * suave(0.16, 0.1, a)); }
  else if (tipo === 'rugas') { const k = v * 16 + 1.6 * grande + 0.5 * fina; mudar(c, TINTA, 0.3 * linha(k, 0.05 + 0.05 * grande) * suave(-0.22, 0.05, nuvem([x, y, z], 1.8, 21) - 0.5) * forca); escurecer(c, 0.16 * Math.abs((((k % 1) + 1) % 1) - 0.5) * 2); }
  else if (tipo === 'pedra') { const [a, b] = celulas(x * 0.9, y * 0.9, z * 0.9); mudar(c, TINTA, 0.8 * suave(0.045, 0.012, b - a) * suave(-0.12, 0.02, grande)); const [d, , s] = celulas(x * 4, y * 4, z * 4); if (s > 0.55) escurecer(c, 0.45 * suave(0.2, 0.08, d)); mudar(c, [74, 92, 62], 0.4 * suave(0.08, 0.2, nuvem([x, y * 0.5, z], 1.3, 40) - 0.5)); }
  else if (tipo === 'madeira') { const k = u * 30 + 3 * nuvem([x, y * 0.25, z], 1.2, 5); mudar(c, TINTA, 0.5 * linha(k, 0.09)); escurecer(c, 0.25 * linha(k * 0.31, 0.2)); }
  else if (tipo === 'osso') { mudar(c, [112, 84, 58], 0.55 * suave(0.0, 0.25, -grande + ponta * 0.25)); const [a, b] = celulas(x * 1.4, y * 0.8, z * 1.4); mudar(c, TINTA, 0.6 * suave(0.035, 0.01, b - a) * suave(0, 0.1, grande)); const [d, , s] = celulas(x * 5, y * 5, z * 5); if (s > 0.62) mudar(c, TINTA, 0.5 * suave(0.18, 0.1, d)); }
  // 3. um tom de fotografia velha
  const cinza = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; for (let i = 0; i < 3; i++) c[i] = limitar((cinza + (c[i] - cinza) * 0.88) * [1.02, 0.95, 0.84][i], 0, 255);
}

// O olho dos bichos do jogo: íris acesa que ocupa quase tudo, pupila em fenda e pálpebra pesada. x e y de -1,24 a 1,24
export function pintarOlho(c, x, y, { olho, palpebra, redondo = false, fecha = 0.35, bravo = 0.45, fechado = false }) {
  const r = Math.hypot(x, y);
  if (fechado) { c.splice(0, 3, ...palpebra); mudar(c, TINTA, suave(0.13, 0.09, Math.abs(y + 0.22 - 0.3 * x * x))); mudar(c, TINTA, 0.5 * suave(0.07, 0.04, Math.abs(y - 0.12 - 0.3 * x * x))); return; }
  c.splice(0, 3, ...olho); clarear(c, 0.35 * suave(0.5, 0.1, Math.hypot(x, y + 0.35))); c[1] *= 1 - 0.4 * suave(0.45, 0.95, r); c[2] *= 1 - 0.5 * suave(0.45, 0.95, r); escurecer(c, 0.35 * suave(0.6, 1, r));
  mudar(c, TINTA, redondo ? suave(0.36, 0.3, r) : suave(1.1, 0.92, Math.hypot(x / 0.17, y / 0.72)));
  mudar(c, [255, 255, 250], suave(0.13, 0.09, Math.hypot(x + 0.32, y - 0.2)));
  const beira = 0.7 - fecha * 1.5 + bravo * x * 0.9, baixo = -0.66 + 0.12 * x * x, d = Math.max(y - beira, baixo - y);
  if (d > -0.05) { mudar(c, TINTA, suave(-0.05, 0, d)); if (d > 0.05) { c.splice(0, 3, ...palpebra); escurecer(c, 0.25 * suave(0.35, 0.05, d)); } }
  mudar(c, TINTA, suave(1.0, 1.08, r));
}
