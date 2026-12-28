// Bichos abissais: horror do fundo do mar com o traço do jogo. Cores chapadas, 2 ou 3 por bicho, contorno preto e mais nada:
// sem manchas, verrugas, cracas nem baba. O susto vem da silhueta e dos olhos. Usa só o kit js/bichoPintado.js.
import * as THREE from 'three';
import { V, VOLTA, misturar, mudar, suave, tubo } from '../bichoPintado.js';
import { pintarOlho } from './textura.js';
export { V, VOLTA, misturar, mudar, suave, tubo };
export const LADOS = [-1, 1]; // o índice 0 é o lado de x negativo
export const cor = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
const girar = (x, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z));
export const DE_PE = girar(0, Math.PI), DEITADO = girar(Math.PI / 2, 0), PELA_CABECA = girar(0, 0); // como ele fica na mão do macaquinho
export const balancar = (tempo, velocidade, quanto, atraso = 0) => Math.sin(tempo * velocidade + atraso) * quanto;
export const seco = (valor, macio = 0.005) => suave(-macio, macio, valor);
// Reparte o papel de 512 x 512 da textura em células
const ESCALA_DO_PAPEL = 0.8;
export function criarPapel(nome) {
  let x = 0, y = 0, altura = 0;
  return (larguraPedida, altoPedido) => {
    const largura = Math.round(larguraPedida * ESCALA_DO_PAPEL), alto = Math.round(altoPedido * ESCALA_DO_PAPEL);
    if (x + largura > 512) { x = 0; y += altura; altura = 0; }
    if (y + alto > 512) console.warn('Papel cheio: ' + nome);
    const celula = [x, y, largura, alto]; x += largura; altura = Math.max(altura, alto); return celula;
  };
}
export function ovo(centro, raios, para = [0, 0, 1], fora = [1, 0, 0], ate = 1) {
  const paraFrente = V(...para).normalize(), paraFora = V(...fora); paraFora.addScaledVector(paraFrente, -paraFora.dot(paraFrente)).normalize();
  const paraCima = V().crossVectors(paraFrente, paraFora);
  return (u, v) => { const angulo = u * VOLTA, abertura = v * ate * Math.PI, seno = Math.sin(abertura), d = V().addScaledVector(paraFrente, Math.cos(abertura)).addScaledVector(paraFora, Math.cos(angulo) * seno).addScaledVector(paraCima, Math.sin(angulo) * seno); return V(d.x * raios[0] + centro[0], d.y * raios[1] + centro[1], d.z * raios[2] + centro[2]); };
}
export function barbatana(base, ponta, largura, normal, { grossura = 0.22, meio = null, larguraNoMeio = largura * 0.85, larguraNaPonta = 0.004 } = {}) { const centro = meio ?? base.map((valor, i) => (valor + ponta[i]) / 2); return tubo([[...base, largura, grossura], [...centro, larguraNoMeio, grossura], [...ponta, larguraNaPonta, grossura]], normal); }
export const espeto = (base, ponta, raio, cima = [0, 0.3, 1]) => tubo([[...base, raio], [...base.map((valor, i) => misturar(valor, ponta[i], 0.5)), raio * 0.6], [...ponta, 0.001]], cima);
// Uma cor só; zonas: [[cor, (t) => positivo onde ela entra], ...]
export const plano = (base, ...zonas) => (t) => { t.c.splice(0, 3, ...base); for (const [tinta, onde] of zonas) mudar(t.c, tinta, seco(onde(t))); };
export const barriga = (largura = 0.2) => ({ u }) => largura - Math.abs(u - 0.5); // tubos deitados; em pé, use frente()
export const frente = (largura = 0.2) => ({ u }) => largura - Math.min(u, 1 - u);

// Olhos chapados. lista: [junta, [x, y, z], raio, [giroX, giroY], opcoes]. Cada um tem o vivo e o X de quando é pego.
// opcoes: { fecha: quanto da pálpebra desce (0 a 1), fechado: só um risco, semVivo: só aparece o X, redondo: pupila redonda, daFuria: só abre na 2ª fase }
const PRETO = [18, 10, 20], OSSO = [238, 228, 200];
const TAMANHO_DO_OLHO = 0.66; // os olhos pequenos e a sobrancelha enorme dos bichos do jogo
export function porOlhos(b, cel, lista, { olho, palpebra, bravo = 0.45, papel = 112, lados = 9, sobrancelha = 1, tamanho = TAMANHO_DO_OLHO }) {
  const pares = [], [doVivo, doMorto] = [cel(papel, papel), cel(papel * 0.86, papel * 0.86)], outros = {}; let daSobrancelha = null;
  lista.forEach(([junta, lugar, raioPedido, [giroX = 0, giroY = 0] = [], { fecha = 0.35, fechado = false, semVivo = false, redondo = false, daFuria = false, peso = 1 } = {}]) => {
    const raio = raioPedido * tamanho, sozinho = Math.abs(lugar[0]) < raioPedido * 0.35, lado = lugar[0] < 0 ? -1 : 1, espelho = lado < 0, vivo = b.junta(junta, ...lugar), morto = b.junta(junta, ...lugar);
    for (const osso of [vivo, morto]) osso.rotation.set(giroX, giroY, 0);
    const forma = ovo([0, 0, 0], [raio, raio, raio * 0.95], [0, 0, 1], [1, 0, 0], 0.62), chave = `${fecha}${fechado}${redondo}${sozinho}`;
    if (!semVivo) {
      const nome = 'olho' + chave; outros[chave] ??= Object.keys(outros).length ? cel(papel * 0.86, papel * 0.86) : doVivo;
      b.peca(nome, outros[chave], { traco: 0.8, f: forma, colunas: lados, linhas: 4, onde: [{ junta: vivo, espelho }], pintar({ u, v, c }) { const r = v * 1.24; pintarOlho(c, Math.cos(u * VOLTA) * r, Math.sin(u * VOLTA) * r, { olho, palpebra, redondo, fecha, bravo: sozinho ? 0 : Math.max(0.3, bravo), fechado }); } });
      if (sobrancelha && !daFuria) { // grossa, facetada, caindo para o meio da cara
        const g = raio * sobrancelha * peso; daSobrancelha ??= cel(72, 72);
        const pontos = sozinho ? [[-1.7, 0.45, 0.2, 0.05], [-1.0, 0.72, 0.75, 0.42], [0, 0.62, 1.05, 0.52], [1.0, 0.9, 0.75, 0.42], [1.75, 0.95, 0.15, 0.05]] : [[-1.45, 0.02, 0.85, 0.08], [-0.85, 0.36, 1.05, 0.4], [0.1, 0.8, 0.95, 0.5], [1.0, 1.3, 0.45, 0.42], [1.75, 1.85, -0.1, 0.03]];
        b.peca(sozinho ? 'olho-sobrancelhao' : 'olho-sobrancelha', daSobrancelha, { traco: 0.9, f: tubo(pontos.map(([x, y, z, r]) => [x * raio, y * raio, z * raio, r * g]), [0, 1, 0]), colunas: 5, linhas: 6, onde: [{ junta: vivo, espelho }, ], pintar: plano(palpebra, [palpebra.map((n) => n * 0.72), ({ u }) => Math.abs(u - 0.5) < 0.22 ? 1 : -1]) });
        b.peca((sozinho ? 'olho-sobrancelhao' : 'olho-sobrancelha') + 'm', daSobrancelha, { traco: 0.9, f: tubo(pontos.map(([x, y, z, r]) => [x * raio, y * raio, z * raio, r * g]), [0, 1, 0]), colunas: 5, linhas: 6, onde: [{ junta: morto, espelho }] });
      }
    }
    b.peca('olho morto', doMorto, { traco: 0.8, f: forma, colunas: lados, linhas: 4, onde: [{ junta: morto, espelho }], pintar({ u, v, c }) { const r = v * 1.24, x = Math.cos(u * VOLTA) * r, y = Math.sin(u * VOLTA) * r; c.splice(0, 3, ...(semVivo || fechado ? palpebra : OSSO)); const perto = Math.min(Math.abs(x - y), Math.abs(x + y)); mudar(c, semVivo ? OSSO : PRETO, seco(0.24 - perto, 0.04) * seco(0.95 - r, 0.04)); } });
    pares.push([vivo, morto, daFuria]);
  });
  const trocar = (estaMorto, furia = 0) => { for (const [vivo, morto, daFuria] of pares) { const abre = daFuria ? Math.max(0.0001, furia) : 1; vivo.scale.set(abre, estaMorto ? 0.0001 : abre, abre); if (estaMorto) vivo.scale.setScalar(0.0001); morto.scale.setScalar(estaMorto ? abre : 0.0001); } };
  trocar.pares = pares; return trocar;
}
// Beiço grosso em volta da boca, e a goela no meio
export function porBeico(b, cel, junta, [x, y, z], rx, ry, g, tinta, { torto = 0.1, desce = 0, goela = PRETO } = {}) {
  const volta = Array.from({ length: 11 }, (_, i) => { const a = i / 10 * VOLTA, X = Math.cos(a), Y = Math.sin(a); return [x + X * rx, y + Y * ry + torto * X * ry - desce * X * X * rx, z - 0.3 * rx * X * X, g * (Y > 0 ? 1 : 1.15)]; });
  b.peca('beico', cel(96, 48), { f: tubo(volta, [0, 0, 1]), colunas: 5, linhas: 12, onde: [{ junta }], pintar: plano(tinta) });
  b.peca('goela', cel(32, 32), { traco: 0.01, f: (u, v) => { const a = u * VOLTA; return V(x + Math.cos(a) * rx * v, y + Math.sin(a) * ry * v + torto * Math.cos(a) * ry * v - desce * (Math.cos(a) * v) ** 2 * rx, z - 0.3 * rx * (Math.cos(a) * v) ** 2 + g * 0.55); }, colunas: 10, linhas: 1, onde: [{ junta }], pintar: plano(goela) });
}
// Dentes compridos, cada um de um tamanho. lista: [x, y, z, [para x, y, z], grossura]
export function porDentes(b, cel, junta, lista, nome = 'dente') { const c = cel(48, 64); lista.forEach(([x, y, z, [dx, dy, dz], g], i) => b.peca(nome + i, c, { traco: 0.6, f: tubo([[x - dx * 0.1, y - dy * 0.1, z - dz * 0.1, g], [x + dx * 0.55, y + dy * 0.5, z + dz * 0.6, g * 0.7], [x + dx, y + dy, z + dz, 0.002]], Math.abs(dz) > Math.abs(dy) ? [0, 1, 0] : [0, 0, 1]), colunas: 5, linhas: 3, onde: [{ junta }], pintar: i ? null : plano([226, 212, 168], [[168, 138, 92], ({ v }) => 0.2 - v]) })); }
// Entorta a forma: fn recebe o ponto e mexe nele
export const moldar = (f, fn) => (u, v) => { const p = f(u, v); fn(p); return p; };
// Tentáculo que desce e enrola a ponta para +z
export const tentaculo = (comprimento, raio, enrola = 1) => tubo([[0, 0.02, 0, raio], [0, -comprimento * 0.35, 0.02 * enrola, raio * 0.85], [0, -comprimento * 0.75, 0.05 * enrola, raio * 0.6], [0, -comprimento, 0.14 * enrola, raio * 0.42], [0, -comprimento * 0.9, 0.23 * enrola, raio * 0.3], [0, -comprimento * 0.78, 0.2 * enrola, 0.002]], [1, 0, 0]);
// Asa de morcego: três dedos e o pano, numa peça só, com cor chapada
export const asaDeMorcego = (largura, altura) => (u, v) => { const x = v * largura, ponta = 0.5 + 0.5 * Math.cos(v * VOLTA * 2.5), corda = altura * (1 - 0.55 * v) * (0.72 + 0.28 * ponta), a = u * VOLTA; return V(x, 0.12 * Math.sin(v * 2.6) * largura + Math.sin(a) * 0.014 * (1.1 - v), -corda * (0.5 - 0.5 * Math.cos(a)) + altura * 0.25 * (1 - v * 0.4)); };
