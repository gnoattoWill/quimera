// 5 minichefes e 5 chefes. Medidas em metros, já no tamanho do jogo (escala 1). A frente é +z e o chão é y = 0.
// posar: aviso (prepara), soprando (atira), perto (o golpe que joga longe) e furia (a 2ª fase dos chefes), tudo de 0 a 1.
import { DEITADO, DE_PE, LADOS, V, VOLTA, balancar, barbatana, barriga, cor, criarPapel, espeto, frente, misturar, mudar, moldar, ovo, plano, porBeico, porDentes, porOlhos, seco, suave, tentaculo, tubo } from './molde.js';

const TRACO = 2.1; // o contorno cresce com o bicho
const kit = (nome, b) => { const grosso = Object.create(b); grosso.peca = (peca, celula, opcoes) => b.peca(peca, celula, { ...opcoes, traco: (opcoes.traco ?? 1) * TRACO }); return [grosso, criarPapel(nome)]; };
const emArco = (b, pai, quantos, lugar, abre) => Array.from({ length: quantos }, (_, i) => { const k = quantos === 1 ? 0 : i / (quantos - 1) * 2 - 1, [x, y, z] = lugar(k), j = b.junta(pai, x, y, z); j.rotation.order = 'ZXY'; j.rotation.z = k * abre; return j; });
const emRoda = (b, pai, quantos, raio, y, comeco = 0) => Array.from({ length: quantos }, (_, i) => { const a = (i + comeco) / quantos * VOLTA; return b.junta(pai, Math.sin(a) * raio, y, Math.cos(a) * raio, a); });
const tremer = (t, quanto) => Math.sin(t * 47) * quanto;
const tontura = (t, tonto) => (tonto > 0 ? balancar(t, 3, 0.14) : 0);
const aparecer = (junta, quanto) => junta.scale.setScalar(Math.max(0.0001, quanto));
// Parede de pedra: fiadas com juntas desencontradas
const tijolos = (pedra, junta, fiada, porVolta) => ({ u, v, p, c }) => { c.splice(0, 3, ...pedra); const fila = Math.floor(p[1] / fiada + 50), emPe = 0.5 - Math.abs(((u * porVolta + (fila % 2) * 0.5) % 1) - 0.5), deitada = 0.5 - Math.abs((((p[1] / fiada) % 1) + 1) % 1 - 0.5); mudar(c, junta, Math.max(seco(0.05 - emPe, 0.015), seco(0.08 - deitada, 0.02))); };

// ---------- Tropical ----------
const MAR = cor(0x3a9484), MAR_ESCURO = cor(0x1d4a56), CREME = cor(0xd6dca4), AMARELO = cor(0xf6d648), BOCA = cor(0x2a1428);
export const baiacu = {
  nome: 'Baiacu-ancião', escala: 1,
  montar(original) {
    const [b, cel] = kit('baiacu', original), corpo = b.junta(null, 0, 1.15, 0), bracos = LADOS.map((l) => b.junta(corpo, l * 0.82, -0.12, 0.25)), pernas = LADOS.map((l) => b.junta(corpo, l * 0.42, -0.72, 0.05)), cauda = b.junta(corpo, 0, 0.05, -0.88), pegada = b.junta(corpo, 0, -0.5, 0);
    b.peca('corpo', cel(384, 288), { f: moldar(ovo([0, 0, 0], [0.98, 0.9, 0.95]), (p) => { const alto = Math.max(0, p.y), baixo = Math.max(0, -p.y); p.x *= 1 - 0.3 * alto + 0.12 * baixo; if (p.z > 0) p.z *= 1 + 0.32 * baixo - 0.1 * alto; else { p.z *= 1.12; p.y += 0.14 * Math.min(1, -p.z) * (p.y > 0 ? 1 : 0); } }), colunas: 18, linhas: 12, onde: [{ junta: corpo }], pintar: plano(MAR, [CREME, ({ p }) => -0.2 - p[1] + 0.12 * p[2]], [MAR_ESCURO, ({ p }) => p[1] - 0.52 + 0.3 * p[2]]) });
    const espinhos = [[0, 1, -0.1], [0.5, 0.85, 0], [-0.5, 0.85, 0], [0.25, 0.75, -0.6], [-0.3, 0.75, -0.6], [0.95, 0.3, -0.15], [-0.95, 0.3, -0.15], [0.7, 0.2, -0.7], [-0.7, 0.2, -0.7], [0.9, -0.4, -0.3], [-0.9, -0.4, -0.3], [0, 0.35, -0.95]].map((q) => { const d = V(...q).normalize(), j = b.junta(corpo, d.x * 0.9, d.y * 0.83, d.z * 0.87); j.quaternion.setFromUnitVectors(V(0, 1, 0), d); return j; });
    b.peca('espinho', cel(64, 64), { traco: 0.7, f: espeto([0, -0.05, 0], [0, 0.46, 0], 0.1, [0, 0, 1]), colunas: 5, linhas: 2, onde: espinhos.map((junta) => ({ junta })), pintar: plano(CREME) });
    b.peca('braco', cel(112, 128), { f: tubo([[-0.08, 0, 0, 0.13], [0.22, -0.16, -0.04, 0.085], [0.26, -0.5, 0.16, 0.07], [0.24, -0.68, 0.32, 0.2, 0.35], [0.24, -0.8, 0.54, 0.002]], [0, 0, 1]), colunas: 8, linhas: 7, onde: bracos.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(MAR, [MAR_ESCURO, ({ v }) => v - 0.64]) });
    b.peca('perna', cel(112, 128), { f: tubo([[0, 0.12, 0, 0.24], [0.08, -0.14, 0.04, 0.16], [0.08, -0.36, 0.06, 0.15]], [0, 0, 1]), colunas: 8, linhas: 4, onde: pernas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(MAR) });
    b.peca('pe', cel(96, 96), { f: tubo([[0.08, -0.33, -0.16, 0.002], [0.08, -0.33, -0.1, 0.17, 0.5], [0.09, -0.34, 0.25, 0.25, 0.32], [0.1, -0.36, 0.5, 0.28, 0.2], [0.1, -0.37, 0.58, 0.002]]), colunas: 9, linhas: 5, onde: pernas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(MAR_ESCURO) });
    b.peca('crista', cel(96, 96), { f: barbatana([0, 0.72, 0.35], [0, 1.45, -0.75], 0.42, [1, 0, 0], { grossura: 0.12, larguraNoMeio: 0.42 }), colunas: 8, linhas: 5, onde: [{ junta: corpo }], pintar: plano(MAR_ESCURO) });
    b.peca('cauda', cel(96, 96), { f: barbatana([0, 0, 0.1], [0, 0.35, -0.75], 0.14, [1, 0, 0], { grossura: 0.16, larguraNoMeio: 0.36 }), colunas: 7, linhas: 4, onde: [{ junta: cauda }], pintar: plano(MAR_ESCURO) });
    porBeico(b, cel, corpo, [0, -0.12, 1.0], 0.52, 0.1, 0.095, cor(0xa85450), { desce: 0.12 });
    porDentes(b, cel, corpo, [[-0.4, -0.2, 0.98, [-0.03, 0.34, 0.08], 0.05], [-0.22, -0.22, 1.05, [0, 0.22, 0.06], 0.045], [0.05, -0.22, 1.07, [0.02, 0.28, 0.06], 0.05], [0.27, -0.21, 1.04, [0, 0.18, 0.05], 0.042], [0.43, -0.2, 0.97, [0.05, 0.42, 0.08], 0.055]]);
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [corpo, [l * 0.38, 0.4, 0.68], 0.32, [-0.12, l * 0.42], { fecha: 0.32 }]), { olho: AMARELO, palpebra: MAR_ESCURO });
    return { corpo, bracos, pernas, cauda, espinhos, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, perto = 0, tempoAtordoado = 0 }) {
    const passo = t * (3 + 4 * corrida), incha = 1 + balancar(t, 1.8, 0.02) - 0.1 * aviso + 0.05 * bafo + 0.38 * perto;
    p.corpo.scale.setScalar(incha); p.corpo.position.y = 1.15 * (0.35 + 0.65 * incha) - 0.12 * aviso; p.corpo.rotation.set(-0.12 * aviso + 0.1 * soprando, 0, balancar(passo, 1, 0.04 + 0.08 * corrida) + tontura(t, tempoAtordoado) + tremer(t, 0.02 * aviso));
    p.bracos.forEach((j, i) => { j.rotation.set(balancar(passo, 1, 0.12, i * Math.PI) - 0.7 * aviso, 0, LADOS[i] * (0.05 + 0.9 * perto + 0.3 * soprando)); }); p.pernas.forEach((j, i) => { j.rotation.x = balancar(passo, 1, 0.05 + 0.4 * corrida, i * Math.PI); });
    p.espinhos.forEach((j) => { j.scale.set(1, 0.7 + 0.5 * aviso + 1.1 * perto, 1); }); p.cauda.rotation.y = balancar(t, 2.4, 0.35);
  },
};
export const tamarutaca = { // o leque atrás dela é uma auréola de olhos: só abre na fúria
  nome: 'Tamarutaca', escala: 1,
  montar(original) {
    const [b, cel] = kit('tamarutaca', original), corpo = b.junta(null, 0, 1.05, 0), peito = b.junta(corpo, 0, 0.25, 0.3), cabeca = b.junta(peito, 0, 1.12, 0.16), leque = b.junta(peito, 0, 0.55, -0.32);
    const ombros = LADOS.map((l) => b.junta(peito, l * 0.4, 0.72, 0.12)), clavas = ombros.map((o, i) => b.junta(o, LADOS[i] * 0.42, -0.18, 0.5)), penas = Array.from({ length: 7 }, (_, i) => { const j = b.junta(leque, 0, 0, -0.02 * Math.abs(i - 3)); j.rotation.z = (3 - i) * 0.44; return j; });
    const pernas = LADOS.flatMap((l) => [0.15, -0.3, -0.75].map((z) => b.junta(corpo, l * 0.36, -0.1, z))), barba = LADOS.map((l) => b.junta(cabeca, l * 0.17, -0.02, 0.2)), antenas = LADOS.map((l) => b.junta(cabeca, l * 0.12, 0.2, 0.12)), pegada = b.junta(corpo, 0, 0, -0.6);
    b.peca('abdome', cel(288, 144), { f: tubo([[0, 0.2, 0.45, 0.3], [0, 0.05, 0.05, 0.47], [0, 0, -0.5, 0.45], [0, 0.0, -1.0, 0.34], [0, 0.12, -1.4, 0.002]]), colunas: 12, linhas: 9, onde: [{ junta: corpo }], pintar: plano(MAR, [CREME, barriga(0.2)], [MAR_ESCURO, ({ u, v }) => (Math.abs(u - 0.5) > 0.2 ? 0.1 - Math.abs(((v * 6) % 1) - 0.5) : -1)]) });
    b.peca('peito', cel(256, 176), { f: tubo([[0, -0.25, -0.05, 0.38], [0, 0.15, -0.1, 0.52, 1.05], [0, 0.65, -0.16, 0.52, 1.05], [0, 1.0, -0.02, 0.28], [0, 1.14, 0.08, 0.17]], [0, 0, 1]), colunas: 12, linhas: 8, onde: [{ junta: peito }], pintar: plano(MAR, [CREME, frente(0.2)], [MAR_ESCURO, ({ u, v }) => (Math.min(u, 1 - u) > 0.2 ? 0.1 - Math.abs(((v * 5) % 1) - 0.5) : -1)]) });
    b.peca('cabeca', cel(160, 128), { f: tubo([[0, 0.12, -0.24, 0.002], [0, 0.12, -0.18, 0.18], [0, 0.12, 0.06, 0.28, 0.85], [0, 0.04, 0.28, 0.2, 0.8], [0, -0.02, 0.4, 0.09], [0, -0.02, 0.42, 0.002]]), colunas: 11, linhas: 7, onde: [{ junta: cabeca }], pintar: plano(MAR) });
    b.peca('haste', cel(64, 64), { f: tubo([[0.12, 0.16, 0.08, 0.07], [0.24, 0.38, 0.1, 0.06], [0.32, 0.52, 0.1, 0.09]], [0, 0, 1]), colunas: 6, linhas: 3, onde: LADOS.map((l) => ({ junta: cabeca, espelho: l < 0 })), pintar: plano(MAR_ESCURO) });
    b.peca('boca', cel(96, 64), { traco: 0.6, f: ovo([0, -0.03, 0.27], [0.15, 0.1, 0.1]), colunas: 9, linhas: 5, onde: [{ junta: cabeca }], pintar: plano(BOCA) });
    b.peca('mandibula', cel(80, 80), { f: tubo([[0.02, 0.02, -0.04, 0.09], [0.1, -0.09, 0.1, 0.085], [0.04, -0.2, 0.2, 0.05], [-0.07, -0.24, 0.24, 0.002]], [0, 0, 1]), colunas: 7, linhas: 5, onde: barba.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(MAR, [AMARELO, ({ v }) => v - 0.6]) });
    b.peca('antena', cel(64, 64), { traco: 0.7, f: tubo([[0, 0, 0, 0.035], [0.12, 0.35, 0.3, 0.028], [0.35, 0.3, 0.75, 0.02], [0.5, 0.05, 1.0, 0.002]], [0, 1, 0]), colunas: 5, linhas: 7, onde: antenas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(cor(0xc8642c)) });
    b.peca('braco', cel(80, 80), { f: tubo([[-0.05, 0, 0, 0.17], [0.3, -0.22, 0.12, 0.14], [0.42, -0.18, 0.5, 0.12]], [0, 1, 0]), colunas: 8, linhas: 5, onde: ombros.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(MAR) });
    b.peca('clava', cel(160, 128), { f: tubo([[0, 0, -0.16, 0.12], [0, 0, -0.04, 0.17], [0, 0.03, 0.02, 0.26, 1.1], [0, 0.04, 0.3, 0.31, 1.05], [0, 0, 0.54, 0.22], [0, -0.03, 0.62, 0.002]]), colunas: 12, linhas: 8, onde: clavas.map((junta) => ({ junta })), pintar: plano(cor(0xb8342a), [CREME, ({ v }) => 0.3 - v], [MAR_ESCURO, ({ v }) => 0.03 - Math.abs(v - 0.31)], [cor(0x74201e), ({ u, v }) => (v > 0.4 ? 0.02 - Math.abs(((u * 6) % 1) - 0.5) * 0.14 : -1)]) });
    b.peca('perna', cel(64, 96), { f: tubo([[0, 0, 0, 0.1], [0.42, 0.18, 0.02, 0.085], [0.66, -0.4, 0, 0.065], [0.72, -0.95, 0, 0.002]], [0, 0, 1]), colunas: 6, linhas: 6, onde: pernas.map((junta, i) => ({ junta, espelho: i < 3 })), pintar: plano(cor(0xc8642c), [CREME, ({ v }) => 0.035 - Math.abs(((v * 4) % 1) - 0.5) * 0.25], [cor(0x9c3024), ({ v }) => v - 0.8]) });
    b.peca('pena', cel(96, 144), { f: tubo([[0, 0.05, 0, 0.09, 0.3], [0, 0.6, 0, 0.2, 0.14], [0, 1.15, 0, 0.3, 0.12], [0, 1.5, 0, 0.18, 0.14], [0, 1.62, 0, 0.002]], [0, 0, 1]), colunas: 8, linhas: 7, onde: penas.map((junta) => ({ junta })), pintar: plano(MAR_ESCURO, [MAR, ({ v }) => 0.17 - Math.abs(v - 0.66)]) });
    const trocarOlhos = porOlhos(b, cel, [...LADOS.map((l) => [cabeca, [l * 0.34, 0.6, 0.14], 0.24, [-0.05, l * 0.25], { fecha: 0.35 }]), ...penas.map((junta) => [junta, [0, 1.2, 0.05], 0.2, [0, 0], { fecha: 0.2, daFuria: true }])], { olho: AMARELO, palpebra: MAR_ESCURO });
    return { corpo, peito, cabeca, leque, ombros, clavas, penas, pernas, barba, antenas, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, perto = 0, furia = 0, tempoAtordoado = 0 }) {
    const passo = t * (4 + 7 * corrida); p.corpo.position.y = 1.05 + 0.03 * Math.sin(t * 2); p.corpo.rotation.set(0, 0, tontura(t, tempoAtordoado)); p.peito.rotation.set(0.06 + balancar(t, 1.7, 0.04) - 0.22 * aviso + 0.25 * soprando * bafo + 0.35 * perto, 0, tremer(t, 0.015 * aviso));
    p.cabeca.rotation.set(balancar(t, 1.4, 0.06), balancar(t, 0.9, 0.2) * (1 - aviso), balancar(t, 1.2, 0.08));
    p.ombros.forEach((j, i) => { const vez = i ? bafo : 1 - bafo; j.rotation.set(-0.15 + balancar(t, 2.1, 0.07, i * 2) - 0.45 * aviso - 0.2 * soprando - 0.55 * perto, LADOS[i] * (0.1 + 0.5 * aviso - 0.35 * soprando - 0.6 * perto), 0); j.position.z = 0.12 - 0.12 * aviso + 0.35 * soprando * vez + 0.5 * perto; });
    p.penas.forEach((j, i) => { const k = 3 - i; j.rotation.z = k * misturar(0.2, 0.46, furia) + balancar(t, 1.6, 0.03, i); j.rotation.x = misturar(-0.75, -0.08, furia); j.scale.setScalar(misturar(0.62, 1, furia)); });
    p.barba.forEach((j, i) => { j.rotation.set(balancar(t, 2.5, 0.08, i), LADOS[i] * (0.12 + 0.12 * Math.abs(Math.sin(t * 3)) + 0.55 * aviso), 0); }); p.antenas.forEach((j, i) => { j.rotation.x = balancar(t, 2.2, 0.16, i); }); p.pernas.forEach((j, i) => { j.rotation.z = balancar(passo, 1, 0.03 + 0.22 * corrida, i * 2.1); });
  },
};

// ---------- Vulcânica ----------
const COR = cor(0xd0407e), COR_CLARA = cor(0xe09aae), PEDRA = cor(0x5a4a6c), PEDRA_ESCURA = cor(0x33284a), LUA = cor(0xfff2b0), CASCA = cor(0xe0667e), VENTRE = cor(0xffc2b0), GARRA = cor(0x5c2850);
export const fornalha = { // um caranguejo que mora numa chaminé, e a cor que mora dentro dela
  nome: 'Caranguejo-chaminé', escala: 1,
  montar(original) {
    const [b, cel] = kit('fornalha', original), corpo = b.junta(null, 0, 0.62, 0), torre = b.junta(corpo, 0, 0.25, -0.08), chama = b.junta(torre, 0, 1.5, 0), linguas = emRoda(b, chama, 3, 0.2, 0, 0.5), garras = LADOS.map((l) => b.junta(corpo, l * 0.72, 0.02, 0.45)), dedos = garras.map((g, i) => b.junta(g, LADOS[i] * 0.38, 0.16, 0.62)), pernas = LADOS.flatMap((l) => [0.15, -0.2, -0.55].map((z) => b.junta(corpo, l * 0.75, -0.05, z))), pegada = b.junta(corpo, 0, 0, -0.4);
    b.peca('casco', cel(256, 160), { f: moldar(ovo([0, 0, 0], [1.0, 0.42, 0.8]), (p) => { p.x *= 1 + 0.18 * Math.max(0, p.z); p.y *= p.y > 0 ? 1 : 0.8; }), colunas: 16, linhas: 9, onde: [{ junta: corpo }], pintar: plano(CASCA, [VENTRE, ({ p }) => -0.12 - p[1]]) });
    b.peca('torre', cel(384, 224), { f: tubo([[0, -0.05, 0, 0.002], [0, -0.05, 0, 0.66], [0, 0.4, 0, 0.6], [0, 0.95, 0, 0.5], [0, 1.28, 0, 0.45], [0, 1.32, 0, 0.58], [0, 1.52, 0, 0.58], [0, 1.52, 0, 0.36], [0, 1.4, 0, 0.002]], [0, 0, 1]), colunas: 15, linhas: 16, onde: [{ junta: torre }], pintar(q) { const { p, c, v } = q; tijolos(PEDRA, PEDRA_ESCURA, 0.24, 9)(q); if (p[1] > 1.31) c.splice(0, 3, ...PEDRA_ESCURA); mudar(c, COR, seco(v - 0.86)); if (p[2] > 0.2) { const x = p[0], y = p[1], porta = Math.min(0.34 - Math.abs(x), y - 0.14, y < 0.5 ? 1 : 0.34 - Math.hypot(x, y - 0.5)); mudar(c, PEDRA_ESCURA, seco(porta + 0.07, 0.01)); mudar(c, COR, seco(porta, 0.01)); mudar(c, PEDRA_ESCURA, seco(porta, 0.01) * seco(0.035 - Math.abs(((x + 0.085) / 0.17 - Math.round((x + 0.085) / 0.17)) * 0.17), 0.008)); } } });
    b.peca('chama', cel(160, 128), { f: tubo([[0, -0.1, 0, 0.34], [0, 0.15, 0, 0.42], [0.02, 0.5, 0, 0.36], [-0.05, 0.8, 0, 0.18], [0.08, 1.1, 0, 0.002]], [0, 0, 1]), colunas: 11, linhas: 8, onde: [{ junta: chama }], pintar: plano(COR, [COR_CLARA, ({ u, v }) => 0.16 - v + 0.05 * Math.sin(u * VOLTA * 4)]) });
    b.peca('lingua', cel(80, 80), { traco: 0.8, f: tubo([[0, 0, 0.05, 0.13], [0, 0.25, 0.26, 0.11], [0, 0.52, 0.26, 0.06], [0, 0.72, 0.4, 0.002]], [1, 0, 0]), colunas: 6, linhas: 5, onde: linguas.map((junta) => ({ junta })), pintar: plano(COR) });
    b.peca('garra', cel(144, 112), { f: tubo([[-0.1, 0, -0.1, 0.16], [0.28, 0.12, 0.12, 0.15], [0.38, 0.05, 0.45, 0.31, 0.8], [0.36, -0.02, 0.85, 0.24, 0.7], [0.14, -0.05, 1.2, 0.002]], [0, 1, 0]), colunas: 9, linhas: 7, onde: garras.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(CASCA, [GARRA, ({ v }) => v - 0.55]) });
    b.peca('dedo', cel(80, 80), { f: tubo([[0, -0.05, -0.05, 0.17], [0, 0.2, 0.22, 0.14], [-0.12, 0.08, 0.56, 0.002]], [0, 1, 0]), colunas: 7, linhas: 4, onde: dedos.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(GARRA) });
    b.peca('perna', cel(64, 96), { f: tubo([[0, 0, 0, 0.13], [0.42, 0.22, 0, 0.11], [0.75, -0.15, 0, 0.08], [0.78, -0.57, 0, 0.002]], [0, 0, 1]), colunas: 6, linhas: 6, onde: pernas.map((junta, i) => ({ junta, espelho: i < 3 })), pintar: plano(CASCA, [GARRA, ({ v }) => v - 0.66]) });
    porBeico(b, cel, corpo, [0, -0.08, 0.83], 0.34, 0.075, 0.06, cor(0x6c2a44), { desce: 0.1 });
    porDentes(b, cel, corpo, [[-0.24, -0.13, 0.82, [0, 0.17, 0.05], 0.035], [-0.06, -0.14, 0.86, [0, 0.13, 0.04], 0.032], [0.14, -0.14, 0.85, [0, 0.2, 0.05], 0.038]]);
    const trocarOlhos = porOlhos(b, cel, [[chama, [0.02, 0.3, 0.32], 0.34, [-0.05, 0], { fecha: 0.35 }], ...LADOS.map((l) => [corpo, [l * 0.4, 0.24, 0.62], 0.2, [-0.1, l * 0.3], { fecha: 0.35 }])], { olho: LUA, palpebra: GARRA });
    return { corpo, torre, chama, linguas, garras, dedos, pernas, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, perto = 0, tempoAtordoado = 0 }) {
    const passo = t * (4 + 8 * corrida); p.corpo.position.y = 0.62 + 0.03 * Math.sin(passo) - 0.14 * aviso; p.corpo.rotation.set(-0.05 * aviso + 0.12 * perto, 0, balancar(passo, 1, 0.05 * corrida) + tontura(t, tempoAtordoado));
    p.torre.scale.set(1 + 0.06 * aviso + 0.1 * perto, 1 - 0.1 * aviso + 0.08 * bafo, 1 + 0.06 * aviso + 0.1 * perto); p.chama.scale.set(1 + balancar(t, 3, 0.04), misturar(1 + balancar(t, 2.4, 0.07), 0.5, aviso) + 0.4 * soprando, 1); p.chama.rotation.set(0, balancar(t, 1.1, 0.35) * (1 - aviso), balancar(t, 1.9, 0.07)); p.linguas.forEach((j, i) => { j.rotation.x = balancar(t, 3.1, 0.3, i * 2); });
    p.garras.forEach((g, i) => { g.rotation.set(-0.05 + balancar(t, 1.8, 0.06, i * 2) - 0.6 * aviso + 0.25 * soprando, LADOS[i] * (0.05 + 0.4 * aviso + 0.5 * perto), 0); p.dedos[i].rotation.x = -0.15 - 0.3 * Math.max(0, Math.sin(t * 2.4 + i * 2)) - 0.45 * aviso; }); p.pernas.forEach((j, i) => { j.rotation.z = balancar(passo, 1, 0.03 + 0.25 * corrida, i * 2.1); });
  },
};
const TERRA = cor(0x5a4752), TERRA_ESCURA = cor(0x3a2c38), OCRE = cor(0xc88a34), CLARA = cor(0xe0cc94);
export const moreia = { // sai do chão; a boca parte em quatro e tem um olho dentro
  nome: 'Moreia', escala: 1,
  montar(original) {
    const [b, cel] = kit('moreia', original), corpo = b.junta(null, 0, 0, 0), base = b.junta(corpo, 0, 0.05, 0), meio = b.junta(base, 0, 0.95, -0.12), pescoco = b.junta(meio, 0, 0.85, 0.06), cabeca = b.junta(pescoco, 0, 0.55, 0.16), petalas = Array.from({ length: 4 }, (_, i) => { const j = b.junta(cabeca, 0, 0.08, 0.5); j.rotation.order = 'ZXY'; j.rotation.z = i / 4 * VOLTA; return j; }), filhas = LADOS.map((l) => b.junta(corpo, l * 0.92, 0.0, 0.42)), pontas = filhas.map((f, i) => b.junta(f, LADOS[i] * 0.28, 1.0, 0.18)), pegada = b.junta(corpo, 0, 0.3, 0);
    // O chão que ela arrombou: um buraco escuro e lascas de terra em volta
    b.peca('terra', cel(200, 96), { f: tubo([[0, -0.1, 0, 1.16], [0, 0.02, 0, 1.06], [0, 0.07, 0, 0.88], [0, 0.0, 0, 0.8], [0, -0.1, 0, 0.78]], [0, 0, 1]), colunas: 13, linhas: 5, onde: [{ junta: corpo }], pintar: plano(TERRA, [BOCA, ({ v }) => v - 0.6]) });
    b.peca('fundo', cel(48, 48), { traco: 0.01, f: ovo([0, 0.03, 0], [0.86, 0.012, 0.86], [0, 1, 0]), colunas: 14, linhas: 3, onde: [{ junta: corpo }], pintar: plano(BOCA) });
    const lascas = Array.from({ length: 9 }, (_, i) => { const a = (i + 0.3 * Math.sin(i * 7)) / 9 * VOLTA, j = b.junta(corpo, Math.sin(a) * 0.95, -0.03, Math.cos(a) * 0.95, a); j.rotation.order = 'YXZ'; j.rotation.x = 0.65 + 0.25 * Math.sin(i * 5); j.scale.setScalar(0.75 + 0.35 * Math.sin(i * 3.7)); return j; });
    b.peca('lasca', cel(96, 80), { f: tubo([[0, -0.12, 0, 0.3, 0.5], [0.03, 0.22, 0, 0.26, 0.45], [0.06, 0.34, 0, 0.16, 0.45], [0.06, 0.34, 0, 0.002]], [0, 0, 1]), colunas: 4, linhas: [0, 0.33, 0.66, 1], onde: lascas.map((junta) => ({ junta })), pintar: plano(TERRA, [TERRA_ESCURA, ({ v }) => 0.3 - v]) });
    b.peca('corpo', cel(224, 224), { f: tubo([[0, -0.2, 0, 0.56], [0, 0.45, -0.05, 0.54], [0, 0.95, -0.12, 0.48], [0, 1.4, -0.1, 0.44], [0, 1.85, -0.02, 0.42], [0, 2.3, 0.1, 0.4]], [0, 0, 1]), colunas: 13, linhas: 12, onde: [{ junta: base }], puxa({ y }) { const a = suave(0.5, 1.2, y), c = suave(1.4, 2.1, y); return [[base, 1 - a], [meio, a * (1 - c)], [pescoco, a * c]].filter(([, w]) => w > 0.001); }, pintar: plano(OCRE, [CLARA, frente(0.17)]) });
    b.peca('cabeca', cel(160, 128), { f: tubo([[0, 0.12, -0.6, 0.002], [0, 0.12, -0.52, 0.26], [0, 0.16, -0.12, 0.45, 0.95], [0, 0.1, 0.3, 0.42, 0.85], [0, 0.08, 0.5, 0.34, 0.9], [0, 0.08, 0.4, 0.002]]), colunas: 12, linhas: 9, onde: [{ junta: cabeca }], pintar: plano(OCRE, [BOCA, ({ v }) => v - 0.8]) });
    // Duas mandíbulas, a de cima maior, e duas bochechas que só aparecem quando a boca parte em quatro
    b.peca('petala', cel(128, 128), { f: tubo([[0, 0.24, -0.1, 0.4, 0.5], [0, 0.26, 0.25, 0.38, 0.46], [0, 0.17, 0.66, 0.27, 0.5], [0, 0.1, 0.98, 0.17, 0.6], [0, 0.07, 1.08, 0.002]], [0, 1, 0]), colunas: 9, linhas: 6, onde: [{ junta: petalas[0] }], pintar: plano(OCRE, [CLARA, barriga(0.18)], [cor(0x4a2c1c), ({ v }) => v - 0.86]) });
    b.peca('petalab', cel(112, 100), { f: tubo([[0, 0.2, -0.1, 0.36, 0.45], [0, 0.2, 0.25, 0.34, 0.4], [0, 0.12, 0.6, 0.23, 0.42], [0, 0.06, 0.84, 0.13, 0.5], [0, 0.05, 0.9, 0.002]], [0, 1, 0]), colunas: 9, linhas: 6, onde: [{ junta: petalas[2] }], pintar: plano(CLARA, [OCRE, ({ u }) => Math.min(u, 1 - u) - 0.2]) });
    b.peca('bochecha', cel(96, 80), { f: tubo([[0, 0.2, -0.1, 0.24, 0.4], [0, 0.2, 0.2, 0.2, 0.36], [0, 0.1, 0.48, 0.002]], [0, 1, 0]), colunas: 8, linhas: 4, onde: [1, 3].map((i) => ({ junta: petalas[i] })), pintar: plano(OCRE) });
    b.peca('filha', cel(112, 128), { f: tubo([[0, -0.3, 0, 0.2], [0.06, 0.2, 0.0, 0.18], [0.24, 0.6, 0.04, 0.16], [0.28, 1.0, 0.18, 0.15], [0.28, 1.18, 0.34, 0.2], [0.28, 1.2, 0.48, 0.12], [0.28, 1.2, 0.5, 0.002]], [0, 0, 1]), colunas: 8, linhas: 10, onde: filhas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(OCRE, [CLARA, frente(0.17)]) });
    b.peca('barbatana', cel(96, 96), { f: barbatana([0, 0.4, 0.15], [0, 0.95, -0.7], 0.3, [1, 0, 0], { grossura: 0.12, larguraNoMeio: 0.3 }), colunas: 7, linhas: 4, onde: [{ junta: cabeca }], pintar: plano(GARRA) });
    porDentes(b, cel, petalas[0], [[-0.27, 0.12, 0.45, [-0.04, -0.24, 0.03], 0.045], [0.27, 0.12, 0.5, [0.04, -0.3, 0.03], 0.05], [-0.2, 0.08, 0.74, [-0.03, -0.32, 0.06], 0.05], [0.18, 0.08, 0.78, [0.03, -0.2, 0.06], 0.042], [-0.07, 0.06, 1.0, [-0.02, -0.26, 0.08], 0.045], [0.08, 0.06, 0.99, [0.02, -0.34, 0.08], 0.05]]);
    const trocarOlhos = porOlhos(b, cel, [[cabeca, [0, 0.08, 0.5], 0.3, [0, 0], { fecha: 0.1, daFuria: true }], ...LADOS.map((l) => [cabeca, [l * 0.36, 0.34, 0.22], 0.24, [-0.1, l * 0.75], { fecha: 0.35 }]), ...filhas.map((junta, i) => [junta, [LADOS[i] * 0.28, 1.22, 0.45], 0.2, [0, 0], { fecha: 0.25 }])], { olho: cor(0xe8c040), palpebra: cor(0x3c2418), bravo: 0.4 });
    return { corpo, base, meio, pescoco, cabeca, petalas, filhas, pontas, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, aviso = 0, soprando = 0, bafo = 0, perto = 0, furia = 0, tempoAtordoado = 0 }) {
    const recua = aviso, bote = Math.max(0.55 * soprando * bafo, perto); p.base.rotation.set(-0.06 - 0.2 * recua + 0.35 * bote, balancar(t, 0.7, 0.15), balancar(t, 1.1, 0.06) + tontura(t, tempoAtordoado)); p.meio.rotation.set(0.1 + balancar(t, 1.3, 0.05) - 0.18 * recua + 0.5 * bote, 0, balancar(t, 1.1, 0.08, -0.8) + 0.8 * perto * Math.sin(t * 9)); p.pescoco.rotation.set(0.1 + 0.25 * recua + 0.1 * bote, 0, balancar(t, 1.1, 0.1, -1.6)); p.cabeca.rotation.set(-0.12 + balancar(t, 1.5, 0.06) - 0.5 * bote, balancar(t, 0.8, 0.25) * (1 - aviso), 0);
    const abre = 0.05 + balancar(t, 1.7, 0.03) + 0.3 * aviso + 0.7 * soprando + 0.6 * perto + 0.12 * furia; p.petalas.forEach((j, i) => { j.rotation.x = -(i === 0 ? 0.6 * abre : i === 2 ? abre + 0.08 : 1.2 * abre) + balancar(t, 2.3, 0.02, i * 1.3); });
    p.filhas.forEach((j, i) => { aparecer(j, furia); j.rotation.set(balancar(t, 1.6, 0.14, i * 2) - 0.3 * aviso + 0.25 * soprando, 0, balancar(t, 1.2, 0.12, i * 3)); });
  },
};

// ---------- Gelo ----------
const PALIDO = cor(0xe6ecec), CINZA = cor(0x8fa6bc), BREU = cor(0x2e2848), RUBRO = cor(0xb8362e);
export const morsa = { // cega: dois olhos costurados e um na testa, que só abre para atacar
  nome: 'Morsa-cega', escala: 1,
  montar(original) {
    const [b, cel] = kit('morsa', original), corpo = b.junta(null, 0, 0.68, 0), cabeca = b.junta(corpo, 0, 0.95, 0.38), bigodes = LADOS.flatMap((l) => [0.1, 0.02, -0.06].map((y, i) => { const j = b.junta(cabeca, l * 0.34, y, 0.58); j.rotation.z = l * (0.25 - i * 0.28); return j; })), bracos = LADOS.map((l) => b.junta(corpo, l * 0.7, 0.0, 0.35)), cauda = b.junta(corpo, 0, -0.45, -0.85), pegada = b.junta(corpo, 0, 0, -0.4);
    b.peca('corpo', cel(288, 208), { f: tubo([[0, -0.66, 0.02, 0.002], [0, -0.65, 0.02, 0.45], [0, -0.58, 0.0, 0.85], [0, -0.28, -0.08, 1.0, 0.95], [0, 0.25, -0.08, 0.86, 1.05], [0, 0.72, 0.1, 0.62, 1.1], [0, 1.05, 0.3, 0.4]], [0, 0, 1]), colunas: 15, linhas: 10, onde: [{ junta: corpo }], pintar: plano(CINZA, [PALIDO, frente(0.22)]) });
    b.peca('cabeca', cel(192, 160), { f: moldar(ovo([0, 0.18, 0.08], [0.56, 0.5, 0.52]), (p) => { const alto = Math.max(0, p.y - 0.2); p.x *= 1 - 0.55 * alto; p.z -= 0.45 * alto; if (p.y > 0.24 && p.y < 0.5 && p.z > 0.2) p.z += 0.07; }), colunas: 13, linhas: 8, onde: [{ junta: cabeca }], pintar: plano(PALIDO) });
    b.peca('focinho', cel(128, 112), { f: ovo([0.17, 0.02, 0.5], [0.24, 0.2, 0.2]), colunas: 11, linhas: 7, onde: LADOS.map((l) => ({ junta: cabeca, espelho: l < 0 })), pintar: plano(CINZA, [BREU, ({ p: [x, y, z] }) => (z > 0.55 ? 0.02 - Math.min(Math.hypot(x - 0.14, y - 0.06), Math.hypot(x - 0.25, y - 0.05), Math.hypot(x - 0.2, y + 0.05)) : -1)]) });
    b.peca('nariz', cel(80, 64), { f: ovo([0, 0.16, 0.62], [0.13, 0.09, 0.1]), colunas: 8, linhas: 5, onde: [{ junta: cabeca }], pintar: plano(BREU) });
    b.peca('bigode', cel(48, 64), { traco: 0.6, f: tubo([[0, 0, 0, 0.022], [0.2, -0.03, 0.05, 0.018], [0.42, -0.14, 0.02, 0.002]], [0, 0, 1]), colunas: 4, linhas: 3, onde: bigodes.map((junta, i) => ({ junta, espelho: i < 3 })), pintar: plano(BREU) });
    b.peca('queixo', cel(96, 64), { f: ovo([0, -0.16, 0.4], [0.24, 0.14, 0.2]), colunas: 9, linhas: 5, onde: [{ junta: cabeca }], pintar: plano(RUBRO) });
    b.peca('presa', cel(80, 96), { f: tubo([[0.2, -0.02, 0.54, 0.125], [0.27, -0.5, 0.68, 0.115], [0.2, -1.25, 0.5, 0.002]], [0, 0, 1]), colunas: 7, linhas: 5, onde: LADOS.map((l) => ({ junta: cabeca, espelho: l < 0 })), pintar: plano(BREU) });
    b.peca('braco', cel(96, 96), { f: tubo([[-0.1, 0.1, 0, 0.26, 0.6], [0.3, -0.3, 0.2, 0.26, 0.4], [0.55, -0.68, 0.45, 0.22, 0.25], [0.65, -0.72, 0.7, 0.002]], [0, 0, 1]), colunas: 8, linhas: 6, onde: bracos.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(CINZA, [BREU, ({ v }) => v - 0.72]) });
    b.peca('cauda', cel(96, 96), { f: barbatana([0.05, 0, 0.2], [0.55, -0.15, -0.75], 0.16, [0, 1, 0], { grossura: 0.3, larguraNoMeio: 0.26 }), colunas: 7, linhas: 5, onde: LADOS.map((l) => ({ junta: cauda, espelho: l < 0 })), pintar: plano(CINZA, [BREU, ({ v }) => v - 0.6]) });
    const trocarOlhos = porOlhos(b, cel, [...LADOS.map((l) => [cabeca, [l * 0.27, 0.32, 0.5], 0.17, [-0.1, l * 0.4], { fechado: true }]), [cabeca, [0, 0.52, 0.42], 0.24, [-0.45, 0], { fecha: 0.1, daFuria: true }]], { olho: RUBRO, palpebra: PALIDO, bravo: 0 });
    return { corpo, cabeca, bigodes, bracos, cauda, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, perto = 0, tempoAtordoado = 0, estaPego = false }) {
    p.trocarOlhosPlanos(Boolean(estaPego), Math.max(aviso, soprando, perto)); const pulo = Math.abs(Math.sin(t * 5)) * corrida; p.corpo.position.y = 0.68 + 0.15 * pulo; p.corpo.scale.set(1 + balancar(t, 1.5, 0.015), 1 - balancar(t, 1.5, 0.015) + 0.1 * aviso, 1); p.corpo.rotation.set(-0.22 * aviso + 0.2 * soprando * bafo + 0.35 * perto, 0, tontura(t, tempoAtordoado));
    p.cabeca.rotation.set(balancar(t, 1.3, 0.05) - 0.3 * aviso + 0.35 * perto, balancar(t, 0.8, 0.25) * (1 - aviso), balancar(t, 1.0, 0.06)); p.bigodes.forEach((j, i) => { j.rotation.y = balancar(t, 2.3, 0.12, i * 0.9) + (i < 3 ? 1 : -1) * 0.5 * aviso; });
    p.bracos.forEach((j, i) => { j.rotation.set(-0.2 * aviso - 0.9 * aviso * perto, 0, LADOS[i] * (balancar(t, 1.5, 0.05) + 0.6 * aviso)); }); p.cauda.rotation.x = balancar(t, 1.8, 0.15);
  },
};
const AZUL = cor(0x86a0b4), AZUL_ESCURO = cor(0x2e4668), GENGIVA = cor(0xa84c4c);
export const foca = { // a boca vai até a barriga; na fúria ela abre em olhos e as costas viram gelo
  nome: 'Foca-leopardo', escala: 1,
  montar(original) {
    const [b, cel] = kit('foca', original), corpo = b.junta(null, 0, 0.62, 0), peito = b.junta(corpo, 0, 0.2, 0.45), pescoco = b.junta(peito, 0, 0.75, 0.16), cabeca = b.junta(pescoco, 0, 0.72, 0.1), queixo = b.junta(cabeca, 0, -0.06, 0.12), bracos = LADOS.map((l) => b.junta(peito, l * 0.52, -0.1, 0.0)), rabo = b.junta(corpo, 0, -0.05, -0.75), ponta = b.junta(rabo, 0, 0.0, -0.7), pegada = b.junta(rabo, 0, 0, 0);
    b.peca('corpo', cel(320, 176), { f: tubo([[0, 0.25, 0.62, 0.45], [0, 0.08, 0.3, 0.62], [0, 0.0, -0.2, 0.6], [0, -0.1, -0.75, 0.42], [0, -0.14, -1.2, 0.24], [0, -0.1, -1.5, 0.14]]), colunas: 13, linhas: 10, onde: [{ junta: corpo }], puxa({ z }) { const w = suave(-0.45, -0.95, z); return w > 0 ? [[rabo, w], [corpo, 1 - w]] : [[corpo, 1]]; }, pintar: plano(AZUL, [AZUL_ESCURO, ({ u, p }) => 0.17 + 0.05 * Math.sin(p[2] * 7) - Math.min(u, 1 - u)]) });
    b.peca('pescoco', cel(256, 208), { f: tubo([[0, -0.35, 0.05, 0.5], [0, 0.0, 0.12, 0.54], [0, 0.45, 0.14, 0.42], [0, 0.95, 0.18, 0.34], [0, 1.4, 0.24, 0.32], [0, 1.58, 0.26, 0.28]], [0, 0, 1]), colunas: 13, linhas: 10, onde: [{ junta: peito }], puxa({ y }) { const w = suave(0.45, 1.05, y); return w > 0 ? [[pescoco, w], [peito, 1 - w]] : [[peito, 1]]; }, pintar: plano(AZUL, [AZUL_ESCURO, ({ u, v }) => Math.min(u, 1 - u) - 0.34 + 0.03 * Math.sin(v * 20)], [cor(0xd8d4c0), ({ u, v }) => 0.15 + 0.02 * Math.sin(v * 17) - Math.min(u, 1 - u)]) });
    b.peca('cabeca', cel(192, 144), { f: tubo([[0, 0.14, -0.42, 0.002], [0, 0.14, -0.34, 0.2], [0, 0.18, 0.0, 0.31, 0.95], [0, 0.1, 0.42, 0.24, 0.7], [0, 0.05, 0.9, 0.18, 0.6], [0, 0.05, 1.12, 0.13, 0.6], [0, 0.05, 1.16, 0.002]]), colunas: 12, linhas: 9, onde: [{ junta: cabeca }], pintar: plano(AZUL, [AZUL_ESCURO, ({ u, v }) => 0.14 - Math.min(u, 1 - u) - 0.2 * v], [GENGIVA, barriga(0.19)]) });
    b.peca('queixo', cel(160, 112), { f: tubo([[0, -0.04, -0.2, 0.19, 0.6], [0, -0.1, 0.15, 0.24, 0.4], [0, -0.07, 0.6, 0.16, 0.42], [0, -0.03, 0.92, 0.1, 0.5], [0, -0.02, 0.97, 0.002]]), colunas: 10, linhas: 6, onde: [{ junta: queixo }], pintar: plano(AZUL, [GENGIVA, ({ u }) => 0.2 - Math.min(u, 1 - u)]) });
    b.peca('braco', cel(112, 112), { f: tubo([[-0.08, 0.05, 0, 0.24, 0.5], [0.35, -0.3, -0.05, 0.27, 0.32], [0.75, -0.66, 0.05, 0.2, 0.25], [0.95, -0.7, 0.2, 0.002]], [0, 0, 1]), colunas: 8, linhas: 6, onde: bracos.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(AZUL, [AZUL_ESCURO, ({ v }) => v - 0.55]) });
    b.peca('ponta', cel(96, 96), { f: barbatana([0.03, 0, 0.15], [0.5, 0.05, -0.65], 0.12, [0, 1, 0], { grossura: 0.3, larguraNoMeio: 0.22 }), colunas: 7, linhas: 5, onde: LADOS.map((l) => ({ junta: ponta, espelho: l < 0 })), pintar: plano(AZUL_ESCURO) });
    const gelos = [[0.45, 0.5, 0.36], [0.05, 0.56, 0.5], [-0.35, 0.5, 0.42], [-0.7, 0.32, 0.32]].map(([z, y, alto], i) => { const j = b.junta(corpo, (i % 2 ? 0.1 : -0.1), y, z); j.rotation.x = -0.35; j.userData.alto = alto; return j; });
    b.peca('gelo', cel(80, 80), { f: espeto([0, -0.1, 0], [0, 1.3, 0], 0.26, [0, 0, 1]), colunas: 5, linhas: 2, onde: gelos.map((junta) => ({ junta })), pintar: plano(cor(0xa8e0f4)) });
    b.peca('nariz', cel(48, 48), { f: ovo([0, 0.12, 1.12], [0.12, 0.08, 0.09]), colunas: 7, linhas: 5, onde: [{ junta: cabeca }], pintar: plano(cor(0x14141c)) });
    porDentes(b, cel, queixo, [[-0.2, -0.02, 0.3, [-0.04, 0.2, 0.0], 0.032], [0.2, -0.02, 0.34, [0.04, 0.17, 0], 0.03], [-0.16, -0.02, 0.6, [-0.05, 0.24, 0.02], 0.034], [0.16, -0.02, 0.62, [0.05, 0.22, 0.02], 0.034], [-0.09, 0, 0.88, [-0.02, 0.3, 0.05], 0.036], [0.09, 0, 0.87, [0.03, 0.24, 0.05], 0.034]]);
    porDentes(b, cel, cabeca, [[-0.22, 0.04, 0.5, [-0.03, -0.2, 0], 0.03], [0.22, 0.04, 0.52, [0.03, -0.17, 0], 0.03], [-0.15, 0.02, 0.95, [-0.02, -0.26, 0.03], 0.034], [0.15, 0.02, 0.94, [0.03, -0.22, 0.03], 0.034]], 'presa');
    const trocarOlhos = porOlhos(b, cel, [...LADOS.map((l) => [cabeca, [l * 0.24, 0.33, 0.12], 0.17, [-0.2, l * 0.7], { fecha: 0.4 }]), ...[[1.2, 0.5, 0.15], [0.78, 0.5, 0.19], [0.3, 0.62, 0.23]].map(([y, z, raio]) => [peito, [0, y, z], raio, [-0.05, 0], { fecha: 0.15, daFuria: true }])], { olho: cor(0xe8c040), palpebra: cor(0x1c2c48), bravo: 0.4 });
    return { corpo, peito, pescoco, cabeca, queixo, bracos, rabo, ponta, gelos, pegada, trocarOlhos, giroNaMao: DEITADO };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, perto = 0, furia = 0, tempoAtordoado = 0 }) {
    p.corpo.position.y = 0.62; p.corpo.rotation.set(0.1 * corrida, 1.2 * perto * Math.sin(t * 8) * 0.4, tontura(t, tempoAtordoado)); p.peito.rotation.set(balancar(t, 1.4, 0.03) - 0.15 * aviso + 0.55 * corrida + 0.2 * soprando, 0, 0); p.pescoco.rotation.set(balancar(t, 1.2, 0.06) - 0.35 * aviso + 0.45 * corrida + 0.3 * soprando * bafo + 0.4 * perto, balancar(t, 0.8, 0.2) * (1 - aviso), balancar(t, 1.0, 0.07));
    p.cabeca.rotation.set(0.12 + balancar(t, 1.6, 0.05) + 0.2 * aviso - 0.9 * corrida, 0, balancar(t, 1.1, 0.08)); p.queixo.rotation.x = 0.1 + 0.05 * Math.sin(t * 1.6) + 0.55 * soprando + 0.25 * aviso + 0.6 * perto + 0.12 * furia;
    p.bracos.forEach((j, i) => { j.rotation.set(0, LADOS[i] * -0.5 * corrida, LADOS[i] * (balancar(t, 1.4, 0.05, i) + 0.25 * aviso)); }); p.rabo.rotation.set(0, balancar(t, 1.9, 0.2) + 1.1 * perto, 0); p.ponta.rotation.set(balancar(t, 2.3, 0.25), balancar(t, 1.9, 0.2, -0.8), 0); p.gelos.forEach((j) => aparecer(j, furia * j.userData.alto / 0.5));
  },
};

// ---------- Abismo ----------
const LODO = cor(0x3f9a68), LODO_ESCURO = cor(0x1f5250), LODO_CLARO = cor(0xb4dc8c), AMBAR = cor(0xffa030);
export const sombrinha = { // um olho só, e uma capa que fecha como guarda-chuva
  nome: 'Lula-sombrinha', escala: 1,
  montar(original) {
    const [b, cel] = kit('sombrinha', original), corpo = b.junta(null, 0, 1.45, 0), cabeca = b.junta(corpo, 0, 0.15, 0), saia = b.junta(corpo, 0, 0.12, 0), abas = LADOS.map((l) => b.junta(cabeca, l * 0.38, 1.0, -0.12)), bracos = emRoda(b, corpo, 5, 0.3, -0.15, 0.5), pontas = emRoda(b, saia, 8, 1.13, -0.98), pegada = b.junta(corpo, 0, -0.3, 0);
    b.peca('cabeca', cel(256, 208), { f: tubo([[0, -0.15, 0, 0.36], [0, 0.18, 0.05, 0.5], [0, 0.6, 0.02, 0.58, 1.05], [0, 1.1, -0.2, 0.42], [0, 1.6, -0.5, 0.2], [0, 1.9, -0.8, 0.002]], [0, 0, 1]), colunas: 14, linhas: 10, onde: [{ junta: cabeca }], pintar: plano(LODO, [LODO_ESCURO, ({ v }) => v - 0.76]) });
    const saiaDe = (u, v) => { const a = u * VOLTA, onda = Math.cos(a * 8), r = misturar(0.42, 1.12 + 0.12 * onda, v ** 0.8), y = -0.05 - 0.95 * v ** 1.5 + 0.12 * (1 - onda) * v ** 3 * 0.5; return V(Math.sin(a) * r, y, Math.cos(a) * r); };
    b.peca('saia', cel(384, 176), { f: (u, v) => (v < 0.6 ? saiaDe(u, v / 0.6) : saiaDe(u, (1 - v) / 0.4).add(V(0, -0.06, 0))), colunas: 32, linhas: [0, 0.2, 0.4, 0.54, 0.6, 0.68, 0.84, 1], onde: [{ junta: saia }], pintar: plano(LODO_ESCURO, [LODO, ({ u, v }) => (v < 0.6 ? 0.06 - Math.abs(((u * 8) % 1) - 0.5) : -1)], [AMBAR, ({ v }) => v - 0.6]) });
    b.peca('ponta', cel(64, 64), { traco: 0.8, f: espeto([0, 0.08, -0.08], [0, -0.14, 0.24], 0.08, [1, 0, 0]), colunas: 5, linhas: 2, onde: pontas.map((junta) => ({ junta })), pintar: plano(LODO_CLARO) });
    b.peca('braco', cel(96, 128), { f: tentaculo(1.1, 0.13, 2.4), colunas: 7, linhas: 8, onde: bracos.map((junta) => ({ junta })), pintar: plano(LODO, [LODO_CLARO, ({ v }) => v - 0.66]) });
    b.peca('aba', cel(96, 96), { f: barbatana([-0.05, -0.1, 0], [0.75, 0.28, -0.05], 0.18, [0, 0, 1], { grossura: 0.2, larguraNoMeio: 0.3 }), colunas: 7, linhas: 5, onde: abas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(LODO_ESCURO) });
    const trocarOlhos = porOlhos(b, cel, [[cabeca, [0, 0.42, 0.44], 0.44, [-0.05, 0], { fecha: 0.35 }]], { olho: AMBAR, palpebra: LODO_ESCURO, bravo: 0 });
    return { corpo, cabeca, saia, abas, bracos, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, perto = 0, tempoAtordoado = 0 }) {
    const nada = balancar(t, 1.7, 0.5) + 0.5; p.corpo.position.y = 1.45 + balancar(t, 1.7, 0.08, 1) - 0.1 * aviso; p.corpo.rotation.set(0.12 * corrida + 0.15 * soprando, 0, balancar(t, 1.1, 0.05) + tontura(t, tempoAtordoado));
    const abre = 1 + 0.07 * nada - 0.42 * aviso + 0.12 * soprando + 0.35 * perto; p.saia.scale.set(abre, 1 + 0.32 * aviso - 0.3 * perto, abre); p.saia.rotation.y = 6 * perto * t % VOLTA * (perto > 0 ? 1 : 0); p.cabeca.scale.set(1 + 0.04 * bafo, 1 + 0.03 * nada, 1 + 0.04 * bafo); p.cabeca.rotation.set(balancar(t, 1.2, 0.05) - 0.12 * aviso, balancar(t, 0.8, 0.25) * (1 - aviso), 0);
    p.abas.forEach((j, i) => { j.rotation.z = LADOS[i] * balancar(t, 3.2, 0.25); }); p.bracos.forEach((j, i) => { j.rotation.x = balancar(t, 2.0, 0.15, i * 1.3) - 0.35 * soprando - 0.7 * perto; });
  },
};
const QUEIXADA = (p) => { const alto = Math.max(0, p.y), baixo = Math.max(0, -p.y); if (p.z < 0) { p.x *= 1 + 0.36 * p.z; p.y *= 1 + 0.26 * p.z; p.z *= 1.6; } else p.z *= 1 + 0.24 * baixo - 0.2 * alto; p.x *= 1 - 0.32 * alto + 0.1 * baixo; };
const ROXO_VIVO = cor(0x58408c), ROXO_BREU = cor(0x2a1e4c), LILAS_SUJO = cor(0xa890b8), LABIO = cor(0xb04c64);
export const tamboril = { // a isca é uma banana. Na fúria, a banana abre o olho e ele se levanta em tentáculos
  nome: 'Tamboril', escala: 1,
  montar(original) {
    const [b, cel] = kit('tamboril', original), corpo = b.junta(null, 0, 1.05, 0), boca = b.junta(corpo, 0, -0.16, 0), vara = b.junta(corpo, 0, 0.95, 0.1), varaAlta = b.junta(vara, 0, 0.72, 0.4), isca = b.junta(varaAlta, 0, -0.05, 0.62), nadadeiras = LADOS.map((l) => b.junta(corpo, l * 1.05, -0.15, -0.15)), cauda = b.junta(corpo, 0, 0.05, -1.45), pernas = emRoda(b, corpo, 6, 0.62, -0.7, 0.5), pegada = b.junta(corpo, 0, -0.4, 0);
    b.peca('corpo', cel(320, 224), { f: moldar(ovo([0, 0, 0], [1.18, 1.02, 1.08]), QUEIXADA), colunas: 18, linhas: 12, onde: [{ junta: corpo }], pintar: plano(ROXO_VIVO, [LILAS_SUJO, ({ p }) => -0.55 - p[1] + 0.1 * p[2]]) });
    // A boca é um retalho por cima do corpo, para os dentes ficarem nítidos
    const L = 0.98, A = 0.5, dentada = (x, passo) => 1 - 2 * Math.abs(((x / passo) % 1 + 1) % 1 - 0.5);
    b.peca('boca', cel(320, 320), { traco: 0.01, f: moldar(ovo([0, 0.0, 0.02], [1.2, 1.03, 1.1], [0, -0.05, 1], [1, 0, 0], 0.4), QUEIXADA), colunas: 18, linhas: 8, onde: [{ junta: boca }], pintar({ p: [x, y], c }) { c.splice(0, 3, ...(y < -0.42 ? LILAS_SUJO : ROXO_VIVO)); const alto = A * Math.sqrt(Math.max(0, 1 - (x / L) ** 2)), sorriso = 0.14 * x * x, dentro = alto - Math.abs(y - sorriso) - 0.0; mudar(c, LABIO, seco(Math.min(dentro + 0.17, L + 0.14 - Math.abs(x)), 0.02)); mudar(c, BOCA, seco(Math.min(dentro, L - Math.abs(x)), 0.012)); const deCima = sorriso + alto - y, deBaixo = y - sorriso + alto; if (dentro > 0) { mudar(c, cor(0xd8c890), seco(0.24 * dentada(x + 0.115, 0.23) * Math.min(1, alto / 0.35) - deCima, 0.012)); mudar(c, cor(0xd8c890), seco(0.18 * dentada(x, 0.23) * Math.min(1, alto / 0.35) - deBaixo, 0.012)); } } });
    b.peca('vara', cel(64, 128), { f: tubo([[0, -0.1, 0, 0.11], [0, 0.4, 0.05, 0.085], [0, 0.72, 0.4, 0.07], [0, 0.72, 0.85, 0.055], [0, 0.6, 1.02, 0.05]], [1, 0, 0]), colunas: 6, linhas: 9, onde: [{ junta: vara }], puxa({ z }) { const w = suave(0.2, 0.5, z); return w > 0 ? [[varaAlta, w], [vara, 1 - w]] : [[vara, 1]]; }, pintar: plano(ROXO_BREU) });
    b.peca('isca', cel(128, 128), { f: tubo([[0.0, 0.12, 0.0, 0.04], [0.0, 0.02, 0.0, 0.055], [-0.1, -0.14, 0, 0.14], [-0.13, -0.38, 0, 0.165], [-0.03, -0.62, 0, 0.13], [0.13, -0.78, 0, 0.05], [0.17, -0.81, 0, 0.002]], [0, 0, 1]), colunas: 9, linhas: 10, onde: [{ junta: isca }], pintar: plano(cor(0xffdc3c), [ROXO_BREU, ({ v }) => Math.max(0.16 - v, v - 0.88)]) });
    b.peca('nadadeira', cel(96, 96), { f: barbatana([-0.1, 0, 0.1], [0.75, -0.1, -0.35], 0.2, [0, 0.3, 1], { grossura: 0.2, larguraNoMeio: 0.38 }), colunas: 7, linhas: 5, onde: nadadeiras.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(ROXO_BREU) });
    b.peca('cauda', cel(96, 96), { f: barbatana([0, 0, 0.15], [0, 0.2, -0.85], 0.22, [1, 0, 0], { grossura: 0.16, larguraNoMeio: 0.42 }), colunas: 7, linhas: 5, onde: [{ junta: cauda }], pintar: plano(ROXO_BREU) });
    b.peca('perna', cel(96, 128), { f: tubo([[0, 0.1, 0, 0.2], [0, -0.25, 0.22, 0.17], [0, -0.68, 0.36, 0.13], [0, -0.98, 0.52, 0.1], [0, -1.0, 0.78, 0.07], [0, -0.86, 0.86, 0.002]], [1, 0, 0]), colunas: 7, linhas: 9, onde: pernas.map((junta) => ({ junta })), pintar: plano(ROXO_VIVO, [LILAS_SUJO, ({ v }) => v - 0.6]) });
    porDentes(b, cel, boca, [[-0.84, -0.02, 0.86, [-0.1, 0.56, 0.2], 0.08], [-0.56, -0.3, 1.14, [-0.06, 0.4, 0.2], 0.075], [-0.24, -0.42, 1.28, [-0.02, 0.32, 0.16], 0.065], [0.08, -0.44, 1.31, [0.02, 0.5, 0.2], 0.08], [0.4, -0.38, 1.24, [0.03, 0.3, 0.16], 0.065], [0.68, -0.2, 1.05, [0.08, 0.62, 0.2], 0.085], [0.93, 0.06, 0.72, [0.12, 0.42, 0.16], 0.07], [-0.4, 0.36, 0.98, [-0.03, -0.34, 0.18], 0.06], [0.02, 0.42, 1.0, [0, -0.26, 0.16], 0.055], [0.42, 0.36, 0.98, [0.04, -0.42, 0.18], 0.065]]);
    const cDorso = cel(64, 80); [[0.35, 0.95, 0.4], [0.0, 1.0, 0.5], [-0.35, 0.92, 0.46], [-0.7, 0.74, 0.36]].forEach(([z, y, alto], i) => b.peca('dorso' + i, cDorso, { f: barbatana([0, y - 0.15, z - 0.1], [0, y + alto, z - 0.42], 0.13, [1, 0, 0], { grossura: 0.2, larguraNoMeio: 0.1 }), colunas: 5, linhas: 4, onde: [{ junta: corpo }], pintar: i ? null : plano(ROXO_BREU, [LABIO, ({ v }) => v - 0.6]) }));
    const trocarOlhos = porOlhos(b, cel, [...LADOS.map((l) => [corpo, [l * 0.5, 0.6, 0.62], 0.3, [-0.3, l * 0.55], { fecha: 0.35 }]), [isca, [-0.13, -0.36, 0.12], 0.17, [0, -0.1], { fecha: 0.1, daFuria: true }]], { olho: cor(0x7ad8c8), palpebra: ROXO_BREU });
    return { corpo, boca, vara, varaAlta, isca, nadadeiras, cauda, pernas, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, perto = 0, furia = 0, tempoAtordoado = 0 }) {
    const passo = t * (2.5 + 4 * corrida); p.corpo.position.y = 1.05 + 0.72 * furia + balancar(t, 1.5, 0.05); p.corpo.rotation.set(-0.16 * aviso + 0.12 * soprando + 0.3 * perto, 0, balancar(t, 1.1, 0.04) + tontura(t, tempoAtordoado) + tremer(t, 0.012 * aviso)); p.corpo.scale.set(1 + 0.05 * aviso, 1 - 0.05 * aviso + 0.06 * perto, 1 + 0.1 * perto);
    p.boca.scale.set(1, 1 + 0.12 * soprando + 0.2 * perto - 0.2 * aviso * (1 - perto) + 0.04 * bafo, 1); p.vara.rotation.set(balancar(t, 1.3, 0.06) - 0.2 * aviso, 0, balancar(t, 1.0, 0.1)); p.varaAlta.rotation.set(balancar(t, 1.5, 0.1, -1), 0, balancar(t, 1.2, 0.15, -1)); p.isca.rotation.z = balancar(t, 2.2, 0.25, -1.5);
    p.nadadeiras.forEach((j, i) => { j.rotation.set(0, LADOS[i] * balancar(t, 2.4, 0.25, i), LADOS[i] * 0.2 * aviso); }); p.cauda.rotation.y = balancar(t, 2.1, 0.35); p.pernas.forEach((j, i) => { aparecer(j, furia); j.rotation.x = balancar(passo, 1, 0.1 + 0.2 * corrida, i * 2.1); });
  },
};

// ---------- Navio ----------
const LATAO = cor(0xd09a48), LATAO_ESCURO = cor(0x7a4e38), ROXO = cor(0x7458b4), ROXO_CLARO = cor(0xb8a0e8), AGUA = cor(0x8af0cc), FERRO = cor(0x4a4460);
export const martelo = { // a cauda virou tentáculos, e um deles segura a âncora
  nome: 'Martelo-âncora', escala: 1,
  montar(original) {
    const [b, cel] = kit('martelo', original), corpo = b.junta(null, 0, 1.45, 0), cabeca = b.junta(corpo, 0, 0.0, 0.72), nadadeiras = LADOS.map((l) => b.junta(corpo, l * 0.4, -0.16, 0.2)), rabos = [0, 1, 2].map((i) => b.junta(corpo, (i - 1) * 0.16, 0.02, -1.0)), ancora = b.junta(corpo, 0, -0.32, 0.55), pegada = b.junta(corpo, 0, 0, -0.6);
    b.peca('corpo', cel(320, 160), { f: tubo([[0, 0.0, 0.95, 0.28], [0, 0.02, 0.55, 0.44], [0, 0.03, 0.05, 0.54], [0, 0.02, -0.5, 0.42], [0, 0.02, -1.0, 0.25], [0, 0.02, -1.2, 0.002]]), colunas: 13, linhas: 9, onde: [{ junta: corpo }], pintar: plano(ROXO, [ROXO_CLARO, barriga(0.2)]) });
    b.peca('martelo', cel(288, 144), { f: tubo([[-1.18, 0.02, 0.1, 0.002], [-1.12, 0.02, 0.12, 0.27, 0.75], [-0.75, 0.02, 0.28, 0.25, 0.65], [0, 0.02, 0.42, 0.33, 0.7], [0.75, 0.02, 0.28, 0.25, 0.65], [1.12, 0.02, 0.12, 0.27, 0.75], [1.18, 0.02, 0.1, 0.002]]), colunas: 11, linhas: 14, onde: [{ junta: cabeca }], pintar: plano(ROXO, [ROXO_CLARO, barriga(0.17)]) });
    b.peca('boca', cel(192, 96), { traco: 0.01, f: ovo([0, -0.13, 0.53], [0.34, 0.12, 0.25], [0, -0.45, 1], [1, 0, 0], 0.5), colunas: 12, linhas: 4, onde: [{ junta: cabeca }], pintar({ p: [x, y], c }) { c.splice(0, 3, ...BOCA); mudar(c, AGUA, seco(0.09 * (1 - 2 * Math.abs(((x / 0.12) % 1 + 1) % 1 - 0.5)) - (0.0 - y - 0.4 * x * x), 0.008)); } });
    b.peca('dorsal', cel(96, 96), { f: barbatana([0, 0.42, 0.1], [0, 1.2, -0.55], 0.38, [1, 0, 0], { grossura: 0.12, larguraNoMeio: 0.3 }), colunas: 7, linhas: 4, onde: [{ junta: corpo }], pintar: plano(FERRO) });
    b.peca('nadadeira', cel(96, 96), { f: barbatana([-0.05, 0, 0.05], [0.95, -0.35, -0.4], 0.26, [0, 1, 0.2], { grossura: 0.14, larguraNoMeio: 0.26 }), colunas: 7, linhas: 5, onde: nadadeiras.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(FERRO) });
    b.peca('rabo', cel(112, 128), { f: tubo([[0, 0, 0.15, 0.2], [0, -0.05, -0.3, 0.16], [0, 0.05, -0.75, 0.12], [0, 0.3, -1.05, 0.09], [0, 0.55, -0.95, 0.07], [0, 0.55, -0.8, 0.002]], [1, 0, 0]), colunas: 7, linhas: 9, onde: rabos.map((junta) => ({ junta })), pintar: plano(ROXO, [ROXO_CLARO, ({ v }) => v - 0.68]) });
    b.peca('haste', cel(80, 96), { f: tubo([[0, 0.12, 0, 0.05], [0, -0.2, 0, 0.06], [0, -0.85, 0, 0.09], [0, -0.98, 0, 0.002]], [0, 0, 1]), colunas: 7, linhas: 4, onde: [{ junta: ancora }], pintar: plano(LATAO) });
    b.peca('travessa', cel(80, 64), { f: tubo([[-0.3, -0.22, 0, 0.002], [-0.28, -0.22, 0, 0.055], [0.28, -0.22, 0, 0.055], [0.3, -0.22, 0, 0.002]]), colunas: 6, linhas: 3, onde: [{ junta: ancora }], pintar: plano(LATAO_ESCURO) });
    b.peca('unha', cel(96, 96), { f: tubo([[-0.02, -0.9, 0, 0.09], [0.3, -0.85, 0, 0.09], [0.52, -0.6, 0, 0.12, 0.6], [0.56, -0.36, 0, 0.002]], [0, 0, 1]), colunas: 7, linhas: 6, onde: LADOS.map((l) => ({ junta: ancora, espelho: l < 0 })), pintar: plano(LATAO) });
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [cabeca, [l * 0.98, 0.1, 0.3], 0.28, [-0.05, l * 0.25], { fecha: 0.35 }]), { olho: AGUA, palpebra: FERRO });
    return { corpo, cabeca, nadadeiras, rabos, ancora, pegada, trocarOlhos, giroNaMao: DEITADO };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, perto = 0, tempoAtordoado = 0 }) {
    p.corpo.position.y = 1.45 + balancar(t, 1.6, 0.08) + 0.15 * aviso; p.corpo.rotation.set(-0.25 * aviso + 0.12 * soprando + 0.4 * perto, balancar(t, 1.3, 0.06), balancar(t, 1.1, 0.05) + tontura(t, tempoAtordoado)); p.corpo.position.z = 0.8 * perto - 0.25 * aviso;
    p.cabeca.rotation.set(balancar(t, 1.4, 0.04) - 0.25 * aviso + 0.3 * perto, balancar(t, 1.3, 0.12, -0.8) * (1 - aviso), 0.05 * bafo); p.nadadeiras.forEach((j, i) => { j.rotation.z = LADOS[i] * (balancar(t, 1.8, 0.15) + 0.3 * aviso); }); p.rabos.forEach((j, i) => { j.rotation.set(balancar(t, 2.2 + 3 * corrida, 0.2, i), balancar(t, 1.9, 0.3, i * 1.4) + (i - 1) * 0.25, 0); }); p.ancora.rotation.set(balancar(t, 1.7, 0.14) - 0.3 * aviso, 0, balancar(t, 1.4, 0.12));
  },
};
