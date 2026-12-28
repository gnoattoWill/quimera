// Os 15 bichos comuns, 3 por ilha; o terceiro de cada ilha voa.
import { DEITADO, DE_PE, LADOS, PELA_CABECA, V, VOLTA, asaDeMorcego, balancar, barbatana, barriga, cor, criarPapel, espeto, frente, misturar, mudar, ovo, plano, porBeico, porOlhos, seco, suave, tentaculo, tubo } from './molde.js';

const noChaoDe = ({ caido = 0, tempoAtordoado = 0, estaPego = false }) => Math.max(caido, tempoAtordoado > 0 ? 1 : 0, estaPego ? 1 : 0);
const cambalear = (t, tonto, normal = 0) => (tonto > 0 ? balancar(t, 3, 0.2) : normal);
const emRoda = (b, pai, quantos, raio, y, comeco = 0) => Array.from({ length: quantos }, (_, i) => { const a = (i + comeco) / quantos * VOLTA; return b.junta(pai, Math.sin(a) * raio, y, Math.cos(a) * raio, a); });

// ---------- Tropical: verde-mar ----------
const MAR = cor(0x3a9484), MAR_ESCURO = cor(0x1d4a56), CREME = cor(0xd6dca4), AMARELO = cor(0xf6d648), BOCA = cor(0x2a1428);
export const peixe = {
  nome: 'Peixe de pé',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('peixe'), corpo = b.junta(null, 0, 0.23, 0), cabeca = b.junta(corpo, 0, 0.26, 0.05);
    const bracos = LADOS.map((l) => b.junta(corpo, l * 0.13, 0.2, 0.03)), pernas = LADOS.map((l) => b.junta(corpo, l * 0.08, 0.02, 0)), pegada = b.junta(corpo, 0, 0.02, 0);
    b.peca('corpo', cel(256, 192), { f: tubo([[0, -0.06, -0.03, 0.002], [0, -0.05, -0.03, 0.08], [0, 0.06, -0.01, 0.1], [0, 0.2, -0.06, 0.23, 1.1], [0, 0.32, 0.0, 0.11]], [0, 0, 1]), colunas: 11, linhas: 8, onde: [{ junta: corpo }], pintar: plano(MAR, [CREME, frente(0.17)]) });
    b.peca('cabeca', cel(256, 192), { f: tubo([[0, 0.1, -0.24, 0.002], [0, 0.1, -0.2, 0.08], [0, 0.1, -0.03, 0.155, 1.05], [0, 0.05, 0.14, 0.14, 0.85], [0, -0.01, 0.285, 0.1, 0.8], [0, -0.02, 0.285, 0.002]]), colunas: 12, linhas: 9, onde: [{ junta: cabeca }], pintar: plano(MAR, [CREME, barriga(0.22)], [MAR_ESCURO, ({ u }) => 0.1 - Math.min(u, 1 - u)]) });
    b.peca('crista', cel(128, 96), { f: barbatana([0, 0.12, 0.06], [0, 0.32, -0.22], 0.12, [1, 0, 0], { grossura: 0.23, larguraNoMeio: 0.13 }), colunas: 7, linhas: 4, onde: [{ junta: cabeca }], pintar: plano(MAR_ESCURO) });
    b.peca('braco', cel(96, 128), { f: tubo([[0, 0, 0, 0.045], [0.07, -0.1, 0.02, 0.035], [0.08, -0.2, 0.07, 0.035], [0.08, -0.25, 0.1, 0.07, 0.4], [0.08, -0.29, 0.15, 0.002]], [0, 0, 1]), colunas: 7, linhas: 6, onde: bracos.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(MAR, [MAR_ESCURO, ({ v }) => v - 0.68]) });
    b.peca('perna', cel(96, 128), { f: tubo([[0, 0.04, 0, 0.065], [0.03, -0.07, 0.06, 0.04], [0.02, -0.16, -0.01, 0.03], [0.02, -0.205, 0.06, 0.07, 0.3], [0.02, -0.21, 0.19, 0.002]], [0, 0, 1]), colunas: 7, linhas: 5, onde: pernas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(MAR, [MAR_ESCURO, ({ v }) => v - 0.55]) });
    porBeico(b, cel, cabeca, [0, -0.01, 0.305], 0.09, 0.055, 0.032, cor(0xb0605e));
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [cabeca, [l * 0.118, 0.135, 0.09], 0.082, [-0.1, l * 0.7], {}]), { olho: AMARELO, palpebra: MAR_ESCURO });
    return { corpo, cabeca, bracos, pernas, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0 }) {
    const passo = t * (4 + 5 * corrida);
    p.corpo.position.y = 0.23 + 0.03 * Math.abs(Math.sin(passo)) * corrida; p.corpo.rotation.set(0.12 - 0.3 * aviso + 0.12 * soprando, 0, cambalear(t, tempoAtordoado, balancar(passo, 1, 0.05 + 0.08 * corrida)));
    p.cabeca.scale.setScalar(1 + 0.22 * aviso + 0.06 * bafo); p.cabeca.rotation.set(balancar(t, 1.7, 0.06) - 0.2 * soprando, balancar(t, 1.1, 0.2) * (1 - soprando), 0);
    p.bracos.forEach((j, i) => { j.rotation.set(balancar(passo, 1, 0.15 + 0.5 * corrida, i * Math.PI) - 0.5 * aviso, 0, LADOS[i] * (estaPego ? 0.8 : 0.1 + 0.3 * aviso)); });
    p.pernas.forEach((j, i) => { j.rotation.x = balancar(passo, 1, estaPego ? 0.4 : 0.6 * corrida, i ? 0 : Math.PI); });
  },
};
export const pepino = {
  nome: 'Pepino-mil-dedos',
  escala: 1.15,
  montar(b) {
    const cel = criarPapel('pepino'), corpo = b.junta(null, 0, 0.16, 0), cabeca = b.junta(corpo, 0, 0.03, 0.18), rabo = b.junta(corpo, 0, 0, -0.18), pegada = b.junta(rabo, 0, 0, -0.1);
    const dedos = Array.from({ length: 6 }, (_, i) => { const a = (i + 0.5) / 6 * VOLTA, j = b.junta(cabeca, Math.sin(a) * 0.1, 0.02 + Math.cos(a) * 0.1, 0.17); j.rotation.z = -a; return j; });
    b.peca('corpo', cel(512, 192), { f: tubo([[0, 0.02, -0.58, 0.002], [0, 0.02, -0.5, 0.035], [0, 0.02, -0.3, 0.085], [0, 0, -0.08, 0.12], [0, 0.05, 0.16, 0.135], [0, 0.07, 0.33, 0.125], [0, 0.05, 0.37, 0.11], [0, 0.05, 0.3, 0.002]]), colunas: 12, linhas: 11, onde: [{ junta: corpo }], puxa({ z }) { const c = suave(0.02, 0.24, z), r = suave(-0.08, -0.28, z); return [[corpo, 1 - c - r], [cabeca, c], [rabo, r]].filter(([, w]) => w > 0); }, pintar: plano(MAR_ESCURO, [CREME, barriga(0.17)], [MAR, ({ v, u }) => (Math.abs(u - 0.5) > 0.19 ? 0.18 - Math.abs(((v * 7) % 1) - 0.5) : -1)], [BOCA, ({ v }) => v - 0.87]) });
    b.peca('dedo', cel(128, 96), { f: tubo([[0, -0.01, -0.02, 0.034], [0, 0.06, 0.09, 0.028], [0, 0.12, 0.17, 0.02], [0, 0.2, 0.16, 0.002]], [1, 0, 0]), colunas: 6, linhas: 5, onde: dedos.map((junta) => ({ junta })), pintar: plano(MAR, [CREME, ({ v }) => v - 0.72]) });
    const trocarOlhos = porOlhos(b, cel, [[cabeca, [0, 0.165, 0.05], 0.11, [-0.3, 0], { fecha: 0.3 }]], { olho: AMARELO, palpebra: MAR, bravo: 0 });
    return { corpo, cabeca, rabo, dedos, pegada, trocarOlhos, giroNaMao: DEITADO };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0 }) {
    const onda = Math.sin(t * (3 + 6 * corrida)), incha = 0.25 * aviso - 0.12 * bafo;
    p.corpo.position.y = 0.16 + 0.03 * Math.abs(onda) * corrida; p.corpo.scale.set(1 + incha, 1 + incha, 1 + 0.07 * onda * (0.3 + corrida));
    p.cabeca.rotation.set(-0.2 - 0.35 * aviso + 0.25 * soprando + (estaPego ? 0.2 : 0), balancar(t, 1.7, 0.18), cambalear(t, tempoAtordoado)); p.rabo.rotation.y = balancar(t, 2.1, estaPego ? 0.05 : 0.25);
    p.dedos.forEach((j, i) => { j.rotation.x = balancar(t, 2.6, 0.22, i * 1.1) - 0.5 * aviso + 0.35 * soprando; });
  },
};
export const semCara = {
  nome: 'Sem-cara',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('semCara'), NOITE = cor(0x2c3a5a), CLARO = cor(0x4e6a8c), corpo = b.junta(null, 0, 1.0, 0), cabeca = b.junta(corpo, 0, 0.2, 0.06), rabo = b.junta(corpo, 0, -0.14, -0.06);
    const asas = LADOS.map((l) => b.junta(corpo, l * 0.06, 0.13, -0.05)), pernas = LADOS.map((l) => b.junta(corpo, l * 0.06, -0.14, 0)), bracos = LADOS.map((l) => b.junta(corpo, l * 0.1, 0.1, 0.04)), pegada = b.junta(corpo, 0, -0.18, 0);
    b.peca('corpo', cel(192, 176), { f: tubo([[0, -0.2, 0, 0.002], [0, -0.17, 0, 0.07], [0, -0.03, 0.02, 0.095], [0, 0.1, 0, 0.12], [0, 0.18, 0.02, 0.06], [0, 0.22, 0.04, 0.045]], [0, 0, 1]), colunas: 9, linhas: 8, onde: [{ junta: corpo }], pintar: plano(NOITE, [CLARO, frente(0.15)]) });
    // A cara lisa: nada nela
    b.peca('cabeca', cel(192, 176), { f: tubo([[0, -0.08, 0.1, 0.002], [0, -0.07, 0.09, 0.045], [0, 0.03, 0.05, 0.085], [0, 0.12, 0.0, 0.11, 1.1], [0, 0.2, -0.05, 0.06], [0, 0.22, -0.06, 0.002]], [0, 0, 1]), colunas: 10, linhas: 7, onde: [{ junta: cabeca }], pintar: plano(NOITE, [CLARO, ({ p }) => (p[2] > 0 ? 1 - Math.hypot(p[0] / 0.072, (p[1] - 0.05) / 0.1) : -1)]) });
    b.peca('chifre', cel(96, 96), { f: tubo([[0.04, 0.13, 0, 0.04], [0.15, 0.2, -0.02, 0.032], [0.2, 0.36, 0.04, 0.02], [0.14, 0.46, 0.1, 0.002]], [0, 0, 1]), colunas: 6, linhas: 5, onde: LADOS.map((l) => ({ junta: cabeca, espelho: l < 0 })), pintar: plano(CREME) });
    b.peca('asa', cel(256, 128), { f: asaDeMorcego(0.62, 0.36), colunas: 8, linhas: 13, onde: asas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(MAR_ESCURO, [CLARO, ({ u }) => 0.1 - Math.min(u, 1 - u)]) });
    const membro = tubo([[0, 0.02, 0, 0.03], [0.02, -0.1, -0.02, 0.022], [0.02, -0.2, 0.03, 0.02], [0.02, -0.23, 0.09, 0.002]], [0, 0, 1]);
    b.peca('membro', cel(96, 96), { f: membro, colunas: 5, linhas: 5, onde: [...pernas, ...bracos].map((junta, i) => ({ junta, espelho: i % 2 === 0 })), pintar: plano(NOITE) });
    b.peca('rabo', cel(96, 96), { f: tubo([[0, 0.02, 0, 0.028], [0, -0.05, -0.16, 0.02], [0, 0.03, -0.3, 0.016], [0, 0.1, -0.34, 0.045, 0.3], [0, 0.19, -0.35, 0.002]], [1, 0, 0]), colunas: 6, linhas: 7, onde: [{ junta: rabo }], pintar: plano(NOITE, [CREME, ({ v }) => v - 0.68]) });
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [cabeca, [l * 0.042, 0.075, 0.105], 0.04, [0, l * 0.3], { semVivo: true }]), { olho: AMARELO, palpebra: CLARO });
    return { corpo, cabeca, rabo, asas, pernas, bracos, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, v) {
    const { tempoVivo: t = 0, aviso = 0, soprando = 0, estaPego = false } = v, chao = noChaoDe(v), bate = t * 6;
    p.corpo.position.y = misturar(1.0 + balancar(bate, 1, 0.05, 1), 0.24, chao); p.corpo.rotation.set((0.25 - 0.3 * aviso + 0.7 * soprando) * (1 - chao) + (v.caido ? 1.1 * v.caido : 0), 0, estaPego ? 0 : balancar(t, 1.4, 0.08));
    p.cabeca.rotation.set(-0.15 - 0.4 * soprando * (1 - chao), balancar(t, 0.9, 0.35) * (1 - chao), balancar(t, 1.3, 0.12));
    p.asas.forEach((a, i) => { a.rotation.z = LADOS[i] * misturar(misturar(balancar(bate, 1, 0.6), 0.15, soprando) + 0.4 * aviso, estaPego ? -1.15 : -0.35, chao); });
    p.pernas.forEach((j, i) => { j.rotation.x = 0.35 + balancar(t, 2.6, 0.15, i); }); p.bracos.forEach((j, i) => { j.rotation.set(-0.5 - 0.7 * aviso - 0.5 * soprando, 0, LADOS[i] * 0.25); });
    p.rabo.rotation.set(0.2 + balancar(t, 2, 0.15), balancar(t, 1.6, 0.35), 0);
  },
};

// ---------- Vulcânica: rosa que brilha e pedra roxa ----------
const COR = cor(0xd0407e), COR_CLARA = cor(0xe09aae), PEDRA = cor(0x5a4a6c), PEDRA_ESCURA = cor(0x33284a), LUA = cor(0xfff2b0);
export const esponja = {
  nome: 'Poço aceso',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('esponja'), corpo = b.junta(null, 0, 0, 0), brilho = b.junta(corpo, 0, 0.3, 0), linguas = emRoda(b, brilho, 3, 0.09, 0.1, 0.5), pegada = b.junta(corpo, 0, 0.06, 0);
    b.peca('poco', cel(512, 144), { f: tubo([[0, 0.0, 0, 0.002], [0, 0.0, 0, 0.22], [0, 0.14, 0, 0.205], [0, 0.29, 0, 0.215], [0, 0.31, 0, 0.255], [0, 0.38, 0, 0.255], [0, 0.38, 0, 0.17], [0, 0.32, 0, 0.002]], [0, 0, 1]), colunas: 14, linhas: 14, onde: [{ junta: corpo }], pintar(t) { const { u, v, p, c } = t; c.splice(0, 3, ...PEDRA); if (p[1] < 0.3) { const fila = Math.floor(p[1] / 0.1), junta = Math.min(Math.abs(((u * 8 + (fila % 2) * 0.5) % 1) - 0.5) * -1 + 0.5, 1), deitada = Math.abs(((p[1] / 0.1) % 1) - 0.5); mudar(c, PEDRA_ESCURA, Math.max(seco(0.05 - junta, 0.015), seco(deitada - 0.42, 0.02))); } mudar(c, COR, seco(v - 0.8)); } });
    // A cor sobe do poço, e olha
    b.peca('brilho', cel(256, 144), { traco: 0.8, f: tubo([[0, 0.0, 0, 0.13], [0, 0.12, 0.02, 0.15, 0.9], [0.03, 0.26, 0, 0.12, 0.9], [-0.04, 0.42, 0, 0.07], [0.06, 0.6, 0, 0.002]], [0, 0, 1]), colunas: 11, linhas: 8, onde: [{ junta: brilho }], pintar: plano(COR, [COR_CLARA, ({ v, u }) => 0.24 - v + 0.05 * Math.sin(u * VOLTA * 4)]) });
    b.peca('lingua', cel(96, 96), { traco: 0.7, f: tubo([[0, 0, 0.02, 0.05], [0, 0.1, 0.1, 0.042], [0, 0.22, 0.1, 0.025], [0, 0.3, 0.16, 0.002]], [1, 0, 0]), colunas: 6, linhas: 5, onde: linguas.map((junta) => ({ junta })), pintar: plano(COR) });
    porBeico(b, cel, brilho, [0, 0.085, 0.155], 0.065, 0.028, 0.02, cor(0x8c3458), { desce: 0.35 });
    const trocarOlhos = porOlhos(b, cel, [[brilho, [0.062, 0.2, 0.115], 0.07, [0, 0.3], {}], [brilho, [-0.062, 0.18, 0.118], 0.055, [0, -0.35], {}]], { olho: LUA, palpebra: COR, bravo: 0.3 });
    return { corpo, brilho, linguas, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, tempoAtordoado = 0 }) {
    const pulo = Math.abs(Math.sin(t * 5)) * corrida; p.corpo.position.y = 0.08 * pulo; p.corpo.rotation.z = cambalear(t, tempoAtordoado, balancar(t, 5, 0.1 * corrida));
    p.brilho.scale.set(1 + balancar(t, 3, 0.04), misturar(1 + balancar(t, 2.3, 0.08), 0.55, aviso) + 0.45 * soprando + 0.15 * bafo, 1 + balancar(t, 3, 0.04)); p.brilho.rotation.set(balancar(t, 1.6, 0.06), balancar(t, 1.1, 0.3) + soprando * balancar(t, 5, 0.5), balancar(t, 1.9, 0.09));
    p.linguas.forEach((j, i) => { j.rotation.x = balancar(t, 3.1, 0.35, i * 2); });
  },
};
export const lagosta = {
  nome: 'Pinça-de-antena',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('lagosta'), CASCA = cor(0xe0667e), VENTRE = cor(0xffc2b0), GARRA = cor(0x5c2850), corpo = b.junta(null, 0, 0.24, 0), cabeca = b.junta(corpo, 0, 0.08, 0.24), rabo = b.junta(corpo, 0, 0, -0.2);
    const garras = LADOS.map((l) => b.junta(corpo, l * 0.13, 0, 0.12)), dedos = garras.map((g, i) => b.junta(g, LADOS[i] * 0.13, 0.04, 0.24)), patas = LADOS.flatMap((l) => [0.03, -0.12].map((z) => b.junta(corpo, l * 0.11, -0.04, z))), pontas = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * VOLTA, j = b.junta(cabeca, 0, 0.03, 0); j.rotation.set(0, 0, -a); return j; }), pegada = b.junta(rabo, 0, 0, -0.1);
    b.peca('corpo', cel(320, 160), { f: tubo([[0, 0.02, 0.24, 0.002], [0, 0.02, 0.21, 0.09], [0, 0.03, 0.06, 0.16], [0, 0.02, -0.12, 0.14], [0, 0, -0.26, 0.09], [0, 0.03, -0.4, 0.05], [0, 0.08, -0.48, 0.002]]), colunas: 11, linhas: 11, onde: [{ junta: corpo }], puxa: ({ z }) => { const w = suave(-0.12, -0.3, z); return w > 0 ? [[rabo, w], [corpo, 1 - w]] : [[corpo, 1]]; }, pintar: plano(CASCA, [VENTRE, barriga(0.18)], [GARRA, ({ v }) => (v > 0.4 ? 0.014 - Math.abs(((v * 9) % 1) - 0.5) * 0.11 : -1)]) });
    // Sem cabeça de bicho: um miolo de antenas, com um olho no meio
    b.peca('miolo', cel(160, 128), { f: ovo([0, 0.03, 0], [0.11, 0.11, 0.1]), colunas: 10, linhas: 6, onde: [{ junta: cabeca }], pintar: plano(VENTRE) });
    b.peca('antena', cel(96, 96), { traco: 0.8, f: tubo([[0, 0.07, 0, 0.03], [0, 0.15, 0.01, 0.022], [0, 0.22, 0.03, 0.028], [0, 0.25, 0.035, 0.002]], [0, 0, 1]), colunas: 6, linhas: 4, onde: pontas.map((junta) => ({ junta })), pintar: plano(VENTRE, [CASCA, ({ v }) => v - 0.5]) });
    b.peca('garra', cel(192, 128), { f: tubo([[-0.02, 0, -0.03, 0.045], [0.09, 0.03, 0.06, 0.042], [0.13, 0.01, 0.17, 0.085, 0.75], [0.13, 0, 0.3, 0.075, 0.7], [0.07, 0, 0.44, 0.002]], [0, 1, 0]), colunas: 8, linhas: 7, onde: garras.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(CASCA, [GARRA, ({ v }) => v - 0.55]) });
    b.peca('dedo', cel(96, 96), { f: tubo([[0, -0.01, -0.02, 0.05], [0, 0.07, 0.07, 0.04], [-0.04, 0.03, 0.19, 0.002]], [0, 1, 0]), colunas: 6, linhas: 4, onde: dedos.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(GARRA) });
    b.peca('pata', cel(96, 96), { f: tubo([[0, 0, 0, 0.032], [0.13, 0.05, 0, 0.026], [0.2, -0.1, 0, 0.02], [0.2, -0.2, 0, 0.002]], [0, 0, 1]), colunas: 5, linhas: 5, onde: patas.map((junta, i) => ({ junta, espelho: i < 2 })), pintar: plano(CASCA, [GARRA, ({ v }) => v - 0.7]) });
    const trocarOlhos = porOlhos(b, cel, [[cabeca, [0, 0.03, 0.075], 0.1, [0, 0], { fecha: 0.35 }]], { olho: LUA, palpebra: CASCA, bravo: 0 });
    return { corpo, cabeca, rabo, garras, dedos, patas, pontas, pegada, trocarOlhos, giroNaMao: DEITADO };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0 }) {
    const passo = t * (5 + 8 * corrida); p.corpo.position.y = 0.24 + 0.02 * Math.sin(passo) * corrida - 0.05 * aviso; p.corpo.rotation.set(-0.1 * aviso, 0, cambalear(t, tempoAtordoado));
    p.cabeca.rotation.set(balancar(t, 2, 0.1), balancar(t, 1.3, 0.2), 0); p.rabo.rotation.x = estaPego ? 0 : balancar(t, 2, 0.15) + 0.3 * aviso; p.pontas.forEach((j, i) => { j.rotation.x = balancar(t, 4, 0.2 + 0.2 * aviso, i * 1.4); });
    p.garras.forEach((g, i) => { g.rotation.set(-0.1 + balancar(t, 1.8, 0.08, i * 2) - 0.8 * aviso + 0.25 * soprando, LADOS[i] * (estaPego ? -0.2 : 0.1 + 0.3 * aviso - 0.35 * soprando), 0); p.dedos[i].rotation.x = -0.2 - 0.35 * Math.max(0, Math.sin(t * 2.4 + i * 2)) - 0.5 * aviso + 0.4 * bafo; });
    p.patas.forEach((j, i) => { j.rotation.z = balancar(passo, 1, estaPego ? 0.3 : 0.05 + 0.3 * corrida, i * 2.1); });
  },
};
export const balao = {
  nome: 'Lua-que-vê',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('balao'), corpo = b.junta(null, 0, 1.02, 0), globo = b.junta(corpo, 0, 0.05, 0), bracos = emRoda(b, corpo, 6, 0.12, -0.14, 0.5), pegada = b.junta(corpo, 0, -0.3, 0);
    b.peca('globo', cel(320, 224), { f: tubo([[0, -0.24, 0.05, 0.002], [0, -0.22, 0.05, 0.12], [0, -0.08, 0.05, 0.18], [0, 0.08, 0.0, 0.25, 0.95], [0, 0.22, -0.07, 0.21], [0, 0.31, -0.12, 0.08], [0, 0.32, -0.12, 0.002]], [0, 0, 1]), colunas: 15, linhas: 10, onde: [{ junta: globo }], pintar: plano(COR_CLARA, [COR, ({ p }) => p[1] - 0.14 + 0.03 * Math.sin(p[0] * 30)]) });
    b.peca('braco', cel(128, 160), { traco: 0.8, f: tentaculo(0.32, 0.045), colunas: 6, linhas: 8, onde: bracos.map((junta) => ({ junta })), pintar: plano(COR, [COR_CLARA, ({ v }) => v - 0.66]) });
    porBeico(b, cel, globo, [0, -0.13, 0.2], 0.06, 0.03, 0.022, cor(0x8c3458), { desce: 0.5 });
    const trocarOlhos = porOlhos(b, cel, [[globo, [0.0, 0.03, 0.215], 0.17, [-0.05, 0], { fecha: 0.32 }]], { olho: LUA, palpebra: COR, bravo: 0 });
    return { corpo, globo, bracos, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, v) {
    const { tempoVivo: t = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false } = v, chao = noChaoDe(v);
    p.corpo.position.y = misturar(1.02 + balancar(t, 1.8, 0.07), 0.4, chao); p.corpo.rotation.z = balancar(t, 1.2, estaPego ? 0.03 : 0.08);
    p.globo.scale.setScalar(1 + balancar(t, 2.4, 0.02) + 0.14 * aviso - 0.06 * bafo); p.globo.rotation.set(0.12 + 0.35 * soprando, balancar(t, 0.9, 0.3) * (1 - chao), 0);
    p.bracos.forEach((j, i) => { j.rotation.x = estaPego ? 0.1 : balancar(t, 2.2, 0.16, i * 1.2) - 0.3 * soprando; });
  },
};

// ---------- Gelo: pálido e vermelho ----------
const PALIDO = cor(0xe6ecec), CINZA = cor(0x8fa6bc), BREU = cor(0x2e2848), RUBRO = cor(0xb8362e);
export const ostra = {
  nome: 'Três-pontas',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('ostra'), VERDE = cor(0x6f9a98), ESCURO = cor(0x3a5a6c), corpo = b.junta(null, 0, 0.14, 0), cabeca = b.junta(corpo, 0, 0.42, 0), pes = emRoda(b, corpo, 4, 0.1, 0.02, 0.5), pontas = emRoda(b, cabeca, 3, 0.03, 0.07), pegada = b.junta(corpo, 0, 0.04, 0);
    // Um caule de três gomos
    b.peca('barril', cel(320, 192), { f: (u, v) => { const perfil = [0.02, 0.15, 0.185, 0.18, 0.12, 0.07], k = v * 5, i = Math.min(4, Math.floor(k)), r = misturar(perfil[i], perfil[i + 1], k - i) * (1 + 0.11 * Math.cos(u * VOLTA * 3)); return V(Math.sin(u * VOLTA) * r, v * 0.44 - 0.02, Math.cos(u * VOLTA) * r); }, colunas: 20, linhas: 8, onde: [{ junta: corpo }], pintar: plano(VERDE, [ESCURO, ({ u }) => 0.16 - Math.abs(((u * 3 + 0.5) % 1) - 0.5) - 0.06]) });
    b.peca('ponta', cel(160, 128), { f: tubo([[0, 0, -0.03, 0.07, 0.6], [0, 0.03, 0.09, 0.065, 0.55], [0, 0.07, 0.2, 0.045, 0.6], [0, 0.1, 0.27, 0.002]], [0, 1, 0]), colunas: 7, linhas: 6, onde: pontas.map((junta) => ({ junta })), pintar: plano(PALIDO, [ESCURO, barriga(0.2)]) });
    b.peca('pe', cel(128, 128), { f: tubo([[0, 0.02, 0, 0.055], [0, -0.05, 0.08, 0.045], [0, -0.115, 0.17, 0.03], [0, -0.1, 0.26, 0.002]], [1, 0, 0]), colunas: 6, linhas: 5, onde: pes.map((junta) => ({ junta })), pintar: plano(ESCURO) });
    const trocarOlhos = porOlhos(b, cel, [...pontas.map((junta) => [junta, [0, 0.1, 0.23], 0.06, [-0.2, 0], { fecha: 0.25, peso: 0.8 }])], { olho: RUBRO, palpebra: PALIDO, bravo: 0 });
    return { corpo, cabeca, pes, pontas, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0 }) {
    const passo = t * (4 + 6 * corrida); p.corpo.position.y = 0.14 + 0.03 * Math.abs(Math.sin(passo)) * corrida; p.corpo.rotation.set(0, balancar(t, 0.7, 0.25), cambalear(t, tempoAtordoado, balancar(passo, 1, 0.03 + 0.05 * corrida)));
    p.corpo.scale.set(1 + 0.1 * aviso, 1 - 0.14 * aviso + 0.1 * bafo, 1 + 0.1 * aviso); p.cabeca.rotation.set(0.5 + balancar(t, 1.3, 0.08), 0, balancar(t, 1.7, 0.1));
    p.pontas.forEach((j, i) => { j.rotation.x = -0.1 + balancar(t, 2.2, 0.14, i * 1.3) - 0.8 * aviso + 0.25 * soprando; }); p.pes.forEach((j, i) => { j.rotation.x = estaPego ? 0.4 : balancar(passo, 1, 0.05 + 0.2 * corrida, i * 2); });
  },
};
export const lesma = {
  nome: 'Sete-olhos',
  escala: 1.15,
  montar(b) {
    const cel = criarPapel('lesma'), LISO = cor(0x4a3f78), corpo = b.junta(null, 0, 0, 0), topo = b.junta(corpo, 0, 0.18, 0.04), bracos = [b.junta(corpo, 0.2, 0.12, 0.12, 0.6), b.junta(corpo, -0.2, 0.1, 0.08, -0.7), b.junta(corpo, 0.02, 0.1, -0.2, Math.PI)], pegada = b.junta(corpo, 0, 0.08, -0.22);
    b.peca('massa', cel(384, 192), { f: (u, v) => { const a = u * VOLTA, k = v * Math.PI, r = Math.sin(Math.min(k, 2.2)) * 0.3 * (v > 0.7 ? 1 + (v - 0.7) * 0.7 : 1) * (1 + 0.07 * Math.sin(a * 5) * v), fecha = v > 0.94 ? 0.001 : r; return V(Math.sin(a) * fecha, v > 0.7 ? misturar(0.09, 0.005, (v - 0.7) / 0.3) : 0.42 - 0.33 * (v / 0.7) ** 1.7, Math.cos(a) * fecha * 1.1); }, colunas: 16, linhas: [0, 0.12, 0.26, 0.4, 0.55, 0.7, 0.82, 0.93, 1], onde: [{ junta: corpo }], puxa: ({ y }) => { const w = suave(0.1, 0.32, y); return w > 0 ? [[topo, w], [corpo, 1 - w]] : [[corpo, 1]]; }, pintar: plano(LISO, [BREU, ({ v, u }) => v - 0.68 + 0.05 * Math.sin(u * VOLTA * 5)]) });
    b.peca('braco', cel(128, 128), { f: tubo([[0, 0, -0.04, 0.08], [0, 0.05, 0.1, 0.055], [0, 0.17, 0.16, 0.04], [0, 0.26, 0.11, 0.05], [0, 0.29, 0.09, 0.002]], [1, 0, 0]), colunas: 7, linhas: 7, onde: bracos.map((junta) => ({ junta })), pintar: plano(LISO) });
    const trocarOlhos = porOlhos(b, cel, [[0.3, 0.36, 0.095], [-0.35, 0.3, 0.062], [-0.12, 0.5, 0.048], [1.05, 0.42, 0.05], [0.05, 0.15, 0.042], [-1.1, 0.44, 0.045], [2.4, 0.34, 0.055]].map(([a, v, raio]) => { const r = Math.sin(Math.min(v * Math.PI, 2.2)) * 0.285; return [topo, [Math.sin(a) * r, 0.42 - 0.33 * (v / 0.7) ** 1.7 - 0.18, Math.cos(a) * r * 1.1 - 0.04], raio, [-1.25 * (1 - v / 0.62), a], {}]; }), { olho: RUBRO, palpebra: BREU, bravo: 0.3 });
    return { corpo, topo, bracos, pegada, trocarOlhos, giroNaMao: DEITADO };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0 }) {
    const onda = Math.sin(t * (2.6 + 5 * corrida)); p.corpo.scale.set(1 - 0.05 * onda + 0.1 * aviso, 1 + 0.07 * onda - 0.2 * aviso + 0.2 * soprando, 1 - 0.03 * onda);
    p.topo.rotation.set(balancar(t, 1.8, 0.1) + 0.15 * corrida, balancar(t, 1.1, 0.2), cambalear(t, tempoAtordoado, balancar(t, 1.5, 0.1))); p.topo.scale.setScalar(1 + 0.08 * bafo);
    p.bracos.forEach((j, i) => { j.rotation.x = (estaPego ? 0.5 : 0) + balancar(t, 2.3, 0.3, i * 2) - 0.5 * aviso; j.scale.setScalar(1 + 0.25 * soprando); });
  },
};
export const pelicano = {
  nome: 'Pelicano',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('pelicano'), BICO = cor(0xe89a34), PAPO = cor(0xd8703c), corpo = b.junta(null, 0, 1.0, 0), cabeca = b.junta(corpo, 0, 0.36, 0.13), queixo = b.junta(cabeca, 0, 0.02, 0.1), asas = LADOS.map((l) => b.junta(corpo, l * 0.14, 0.07, 0)), pes = LADOS.map((l) => b.junta(corpo, l * 0.07, -0.18, -0.02)), pegada = b.junta(corpo, 0, -0.2, 0);
    b.peca('corpo', cel(256, 192), { f: tubo([[0, -0.21, -0.07, 0.002], [0, -0.2, -0.07, 0.065], [0, -0.07, -0.02, 0.15], [0, 0.07, -0.02, 0.145], [0, 0.17, 0.05, 0.075], [0, 0.28, 0.06, 0.056], [0, 0.4, 0.1, 0.06]], [0, 0, 1]), colunas: 11, linhas: 10, onde: [{ junta: corpo }], pintar: plano(CINZA, [PALIDO, frente(0.26)]) });
    b.peca('cabeca', cel(160, 128), { f: tubo([[0, 0.05, -0.14, 0.002], [0, 0.05, -0.1, 0.06], [0, 0.06, 0.0, 0.098], [0, 0.04, 0.1, 0.07, 0.9], [0, 0.035, 0.14, 0.002]]), colunas: 11, linhas: 7, onde: [{ junta: cabeca }], pintar: plano(PALIDO) });
    b.peca('bico', cel(160, 96), { f: tubo([[0, 0.045, 0.06, 0.05, 0.6], [0, 0.045, 0.16, 0.058, 0.5], [0, 0.03, 0.36, 0.045, 0.42], [0, 0.02, 0.48, 0.036, 0.5], [0, 0.0, 0.52, 0.022], [0, -0.03, 0.53, 0.002]]), colunas: 9, linhas: 8, onde: [{ junta: cabeca }], pintar: plano(BICO, [BREU, ({ v }) => v - 0.9]) });
    b.peca('papo', cel(128, 96), { f: tubo([[0, 0.0, -0.04, 0.03], [0, -0.055, 0.05, 0.07, 1.15], [0, -0.06, 0.16, 0.072, 1.15], [0, -0.025, 0.28, 0.045, 0.9], [0, 0.0, 0.38, 0.002]]), colunas: 9, linhas: 7, onde: [{ junta: queixo }], pintar: plano(PAPO) });
    b.peca('asa', cel(160, 96), { f: barbatana([-0.04, 0, 0.02], [0.42, 0.03, -0.12], 0.1, [0, 1, 0], { larguraNoMeio: 0.13, grossura: 0.22 }), colunas: 8, linhas: 5, onde: asas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(CINZA, [BREU, ({ v }) => v - 0.62]) });
    b.peca('pe', cel(96, 96), { f: tubo([[0, 0.03, 0, 0.025], [0, -0.03, 0.01, 0.025], [0, -0.05, 0.05, 0.05, 0.35], [0, -0.05, 0.12, 0.002]], [0, 0.4, 1]), colunas: 6, linhas: 5, onde: pes.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(BICO) });
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [cabeca, [l * 0.07, 0.085, 0.045], 0.056, [-0.1, l * 0.75], { fecha: 0.5 }]), { olho: cor(0xf0c848), palpebra: BREU });
    return { corpo, cabeca, queixo, asas, pes, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, v) {
    const { tempoVivo: t = 0, aviso = 0, soprando = 0, estaPego = false } = v, chao = noChaoDe(v), bate = t * 11;
    p.corpo.position.y = misturar(1.0 + balancar(bate, 1, 0.03), 0.26, chao); p.corpo.rotation.set((0.2 - 0.6 * aviso + 1.9 * soprando) * (1 - chao), soprando ? t * 14 * (1 - chao) : 0, estaPego ? 0 : balancar(t, 1.6, 0.1));
    p.cabeca.rotation.set(balancar(t, 2.1, 0.08) - 0.5 * soprando * (1 - chao), balancar(t, 1.2, 0.3) * (1 - soprando) * (1 - chao), 0);
    p.queixo.rotation.x = 0.06 + balancar(t, 3.2, 0.05) + 0.5 * aviso; p.queixo.scale.setScalar(1 + 0.25 * aviso);
    p.asas.forEach((a, i) => { a.rotation.set(0, LADOS[i] * 0.8 * soprando, LADOS[i] * misturar(misturar(balancar(bate, 1, 0.75), -0.7, soprando), estaPego ? -1.1 : -0.5, chao)); }); p.pes.forEach((j, i) => { j.rotation.x = 0.4 + balancar(t, 4, 0.2, i); });
  },
};

// ---------- Abismo: verde e âmbar ----------
const LODO = cor(0x3f9a68), LODO_ESCURO = cor(0x1f5250), LODO_CLARO = cor(0xb4dc8c), AMBAR = cor(0xffa030);
export const enguia = {
  nome: 'Enguia barbuda',
  escala: 1.15,
  montar(b) {
    const cel = criarPapel('enguia'), corpo = b.junta(null, 0, 0.1, -0.02), peito = b.junta(corpo, 0, 0.02, 0.16), cabeca = b.junta(peito, 0, 0.2, 0.1), meio = b.junta(corpo, 0, 0, -0.18), rabo = b.junta(meio, 0, 0, -0.2), pegada = b.junta(rabo, 0, 0, -0.08);
    const barba = Array.from({ length: 2 }, (_, i) => { const j = b.junta(cabeca, (i - 0.5) * 0.17, 0.0, 0.24); j.rotation.order = 'ZXY'; j.rotation.z = (i - 0.5) * 1.5; return j; });
    b.peca('corpo', cel(512, 192), { f: tubo([[0, 0, -0.66, 0.002], [0, 0, -0.6, 0.025], [0, 0, -0.4, 0.06], [0, 0, -0.18, 0.085], [0, 0, 0.02, 0.095], [0, 0.05, 0.16, 0.095], [0, 0.18, 0.21, 0.1], [0, 0.3, 0.27, 0.12], [0, 0.32, 0.42, 0.095], [0, 0.3, 0.5, 0.075], [0, 0.3, 0.5, 0.002]], [0, 1, -0.5]), colunas: 11, linhas: 17, onde: [{ junta: corpo }], puxa({ y, z }) { const c = suave(0.1, 0.24, y), p = suave(0.0, 0.14, z), m = suave(-0.06, -0.2, z), r = suave(-0.26, -0.42, z); return [[corpo, Math.max(0, 1 - p - m)], [peito, p - Math.min(p, c)], [cabeca, Math.min(p, c)], [meio, m - r], [rabo, r]].filter(([, w]) => w > 0.001).slice(0, 4); }, pintar: plano(LODO, [LODO_CLARO, barriga(0.15)]) });
    b.peca('barba', cel(128, 128), { f: tentaculo(0.17, 0.02, 0.5), colunas: 6, linhas: 7, onde: barba.map((junta) => ({ junta })), pintar: plano(LODO_ESCURO) });
    b.peca('crista', cel(160, 96), { f: barbatana([0, 0.05, 0.08], [0, 0.1, -0.52], 0.05, [1, 0, 0], { grossura: 0.25, larguraNoMeio: 0.09 }), colunas: 6, linhas: 5, onde: [{ junta: corpo }], puxa: ({ z }) => { const m = suave(-0.04, -0.2, z), r = suave(-0.26, -0.42, z); return [[corpo, 1 - m], [meio, m - r], [rabo, r]].filter(([, w]) => w > 0); }, pintar: plano(LODO_ESCURO) });
    porBeico(b, cel, cabeca, [0, 0.04, 0.262], 0.066, 0.036, 0.024, cor(0xb0605e), { desce: 0.2 });
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [cabeca, [l * 0.085, 0.115, 0.1], 0.07, [-0.1, l * 0.7], {}]), { olho: AMBAR, palpebra: LODO_ESCURO });
    return { corpo, peito, cabeca, meio, rabo, barba, pegada, trocarOlhos, giroNaMao: DEITADO };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, estaPego = false, tempoAtordoado = 0 }) {
    const nada = t * (2.6 + 6 * corrida), forca = estaPego ? 0.12 : 0.22 + 0.2 * corrida; p.corpo.position.x = balancar(t, 50, 0.012 * Math.max(aviso, soprando)); p.corpo.rotation.y = balancar(nada, 1, forca * 0.5); p.meio.rotation.y = balancar(nada, 1, forca, -1.1); p.rabo.rotation.y = balancar(nada, 1, forca * 1.4, -2.2);
    p.peito.rotation.x = (estaPego ? 0.8 : balancar(t, 1.7, 0.06)) - 0.3 * aviso + 0.3 * soprando; p.cabeca.rotation.set((estaPego ? -0.3 : balancar(t, 1.7, 0.08, 1)) + 0.2 * aviso - 0.25 * soprando, balancar(t, 1.4, 0.25), cambalear(t, tempoAtordoado)); p.cabeca.scale.setScalar(1 + 0.12 * aviso);
    p.barba.forEach((j, i) => { j.rotation.x = balancar(t, 2.8, 0.18, i) - 0.9 * aviso - 0.35 * soprando; });
  },
};
export const tripe = {
  nome: 'Pedra que anda',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('tripe'), ROCHA = cor(0x5f8a7c), SOMBRA = cor(0x2c4c50), corpo = b.junta(null, 0, 0.44, 0), pernas = [[0.11, 0.07, 0.9], [-0.11, 0.07, -0.9], [0, -0.1, Math.PI]].map(([x, z, giro]) => b.junta(corpo, x, -0.02, z, giro)), pegada = b.junta(corpo, 0, 0.36, 0);
    // Pedra lascada: poucos lados, de propósito
    b.peca('pedra', cel(320, 224), { f: tubo([[0, -0.04, 0, 0.002], [0, -0.04, 0, 0.19, 0.85], [0, 0.0, 0, 0.215, 0.85], [0.01, 0.24, -0.02, 0.18, 0.85], [0.03, 0.38, -0.03, 0.12, 0.8], [0.035, 0.385, -0.03, 0.002]], [0, 0, 1]), colunas: 8, linhas: 9, onde: [{ junta: corpo }], pintar: plano(ROCHA, [SOMBRA, ({ p }) => (p[2] > 0 && p[1] < 0.13 && p[1] > -0.02 ? 0.012 - Math.abs(((p[0] * 13 + 10.5) % 1) - 0.5) * 0.075 : -1)], [SOMBRA, ({ p }) => (p[2] < 0 ? 0.014 - Math.abs(Math.hypot(p[0], p[1] - 0.17) - 0.08) : -1)]) });
    b.peca('perna', cel(192, 160), { f: tubo([[0, 0.03, -0.02, 0.07], [0, -0.06, 0.1, 0.062], [0, -0.22, 0.14, 0.048], [0, -0.36, 0.1, 0.036], [0, -0.42, 0.18, 0.026], [0, -0.4, 0.26, 0.002]], [1, 0, 0]), colunas: 7, linhas: 9, onde: pernas.map((junta) => ({ junta })), pintar: plano(LODO, [LODO_CLARO, ({ u }) => 0.13 - Math.abs(u - 0.75)]) });
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [corpo, [l * 0.075, 0.19, 0.155], 0.068, [-0.12, l * 0.3], { fecha: 0.4 }]), { olho: AMBAR, palpebra: SOMBRA, bravo: 0.6 });
    return { corpo, pernas, pegada, trocarOlhos, giroNaMao: PELA_CABECA };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, estaPego = false, tempoAtordoado = 0 }) {
    const passo = t * (3 + 5 * corrida); p.corpo.position.y = 0.44 + Math.abs(Math.sin(passo)) * 0.05 * corrida - 0.12 * aviso + 0.03 * soprando; p.corpo.rotation.set(balancar(t, 1.4, 0.03), 0, cambalear(t, tempoAtordoado, balancar(passo, 0.5, 0.03 + 0.08 * corrida)));
    p.pernas.forEach((j, i) => { j.rotation.x = estaPego ? 0.5 + balancar(t, 5, 0.05, i) : balancar(passo, 1, 0.05 + 0.28 * corrida, i * 2.1) - 0.35 * aviso; });
  },
};
const TIJOLO = cor(0xd8743c), ORELHA = cor(0x7c3444), CREME_QUENTE = cor(0xf0cc90);
export const orelhudo = {
  nome: 'Polvinho orelhudo',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('orelhudo'), corpo = b.junta(null, 0, 0.92, 0), cabeca = b.junta(corpo, 0, 0.17, 0.02), asas = LADOS.map((l) => b.junta(corpo, l * 0.08, 0.1, -0.1)), bracos = LADOS.map((l) => b.junta(corpo, l * 0.13, 0.06, 0.05)), pernas = LADOS.map((l) => b.junta(corpo, l * 0.08, -0.12, 0.02)), pegada = b.junta(corpo, 0, -0.14, 0);
    const barba = [];
    b.peca('cabeca', cel(320, 192), { f: tubo([[0, -0.05, 0.05, 0.1], [0, 0.04, 0.06, 0.155], [0, 0.15, 0.01, 0.2, 1.08], [0, 0.29, -0.1, 0.16], [0, 0.38, -0.2, 0.06], [0, 0.39, -0.21, 0.002]], [0, 0, 1]), colunas: 13, linhas: 9, onde: [{ junta: cabeca }], pintar: plano(TIJOLO) });
    b.peca('corpo', cel(192, 192), { f: tubo([[0, -0.17, 0.02, 0.002], [0, -0.16, 0.02, 0.08], [0, -0.02, 0, 0.125], [0, 0.12, 0.02, 0.09]], [0, 0, 1]), colunas: 10, linhas: 6, onde: [{ junta: corpo }], pintar: plano(TIJOLO, [CREME_QUENTE, ({ p }) => (p[2] > 0 ? 0.09 - Math.abs(p[0]) : -1)]) });
    b.peca('asa', cel(224, 112), { f: barbatana([-0.05, 0, 0.02], [0.4, 0.14, -0.04], 0.1, [0, 1, 0.3], { larguraNoMeio: 0.2, grossura: 0.16 }), colunas: 8, linhas: 12, onde: asas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(ORELHA) });
    b.peca('membro', cel(96, 96), { f: tubo([[0, 0.02, 0, 0.055], [0.04, -0.06, 0.03, 0.048], [0.04, -0.12, 0.07, 0.05], [0.04, -0.14, 0.12, 0.002]], [0, 0, 1]), colunas: 6, linhas: 5, onde: [...bracos, ...pernas].map((junta, i) => ({ junta, espelho: i % 2 === 0 })), pintar: plano(TIJOLO, [ORELHA, ({ v }) => v - 0.74]) });
    porBeico(b, cel, cabeca, [0, 0.03, 0.215], 0.085, 0.035, 0.026, cor(0xb0605e), { desce: 0.3 });
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [cabeca, [l * 0.1, 0.15, 0.175], 0.074, [-0.05, l * 0.45], { fecha: 0.4 }]), { olho: cor(0x8ce0c8), palpebra: ORELHA, bravo: 0.35 });
    return { corpo, cabeca, asas, bracos, pernas, barba, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, v) {
    const { tempoVivo: t = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false } = v, chao = noChaoDe(v), bate = t * 7;
    p.corpo.position.y = misturar(0.92 + balancar(bate, 1, 0.045, 1), 0.27, chao); p.corpo.rotation.set((0.12 - 0.2 * aviso) * (1 - chao), 0, estaPego ? 0 : balancar(t, 1.4, 0.07));
    p.cabeca.rotation.set(balancar(t, 1.6, 0.06) - 0.2 * aviso, balancar(t, 1.0, 0.22) * (1 - chao), balancar(t, 1.3, 0.07)); p.cabeca.scale.setScalar(1 + 0.08 * aviso - 0.04 * bafo);
    p.barba.forEach((j, i) => { j.rotation.x = balancar(t, 2.5, 0.16, i * 0.9) - 0.9 * Math.max(aviso, soprando); });
    p.asas.forEach((a, i) => { a.rotation.set(0.5, 0, LADOS[i] * misturar(balancar(bate, 1, 0.55) + 0.25, estaPego ? -0.9 : -0.3, chao)); });
    p.bracos.forEach((j, i) => { j.rotation.set(-0.3 - 0.6 * aviso + balancar(t, 2, 0.12, i), 0, LADOS[i] * 0.2); }); p.pernas.forEach((j, i) => { j.rotation.x = 0.25 + balancar(t, 2.4, 0.18, i * 2); });
  },
};

// ---------- Navio: latão, amarelo e roxo ----------
const LATAO = cor(0xd09a48), LATAO_ESCURO = cor(0x7a4e38), ROXO = cor(0x7458b4), ROXO_CLARO = cor(0xb8a0e8), AGUA = cor(0x8af0cc), FERRO = cor(0x4a4460);
export const bota = {
  nome: 'Escafandro vazio',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('bota'), corpo = b.junta(null, 0, 0.2, 0), elmo = b.junta(corpo, 0, 0.18, 0), pes = emRoda(b, corpo, 5, 0.1, 0.02), pegada = b.junta(corpo, 0, 0.0, 0);
    b.peca('elmo', cel(320, 192), { f: tubo([[0, -0.06, 0, 0.17], [0, 0.05, 0.02, 0.215], [0, 0.18, 0.01, 0.215], [0, 0.29, -0.01, 0.14], [0, 0.35, -0.02, 0.05], [0, 0.36, -0.02, 0.002]], [0, 0, 1]), colunas: 14, linhas: 9, onde: [{ junta: elmo }], pintar: plano(LATAO, [LATAO_ESCURO, ({ p }) => (p[2] > 0 ? 0.165 - Math.hypot(p[0], p[1] - 0.1) : -1)]) });
    b.peca('gola', cel(192, 96), { f: tubo([[0, -0.06, 0, 0.12], [0, -0.05, 0, 0.21], [0, 0.0, 0, 0.215], [0, 0.03, 0, 0.17], [0, 0.03, 0, 0.1]], [0, 0, 1]), colunas: 14, linhas: 6, onde: [{ junta: corpo, lugar: [0, 0.12, 0] }], pintar: plano(LATAO_ESCURO) });
    b.peca('vigia', cel(96, 96), { f: ovo([0.21, 0.12, 0], [0.04, 0.075, 0.075], [1, 0, 0], [0, 0, 1]), colunas: 8, linhas: 4, onde: LADOS.map((l) => ({ junta: elmo, espelho: l < 0 })), pintar: plano(LATAO_ESCURO, [BOCA, ({ v }) => 0.3 - v]) });
    b.peca('pe', cel(192, 160), { f: tubo([[0, 0.05, 0, 0.06], [0, -0.07, 0.05, 0.055], [0, -0.17, 0.12, 0.042], [0, -0.18, 0.23, 0.028], [0, -0.12, 0.27, 0.018], [0, -0.1, 0.23, 0.002]], [1, 0, 0]), colunas: 7, linhas: 9, onde: pes.map((junta) => ({ junta })), pintar: plano(ROXO, [ROXO_CLARO, ({ u }) => 0.14 - Math.abs(u - 0.75)]) });
    const trocarOlhos = porOlhos(b, cel, [[elmo, [0, 0.1, 0.16], 0.15, [0, 0], { fecha: 0.3 }]], { olho: AGUA, palpebra: ROXO, bravo: 0 });
    return { corpo, elmo, pes, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, estaPego = false, tempoAtordoado = 0 }) {
    const pulo = Math.abs(Math.sin(t * 5)) * corrida; p.corpo.position.y = 0.2 + 0.2 * pulo - 0.07 * aviso; p.corpo.rotation.z = cambalear(t, tempoAtordoado, balancar(t, 1.7, 0.04));
    p.elmo.rotation.set(balancar(t, 1.8, 0.06) + 0.15 * aviso, balancar(t, 1.1, estaPego ? 0.05 : 0.3), 0); p.elmo.position.y = 0.18 + balancar(t, 2.3, 0.012) + 0.05 * soprando;
    p.pes.forEach((j, i) => { j.rotation.x = estaPego ? 0.7 + balancar(t, 5, 0.1, i) : balancar(t, 3, 0.08, i * 1.3) + 0.55 * pulo - 0.25 * aviso; });
  },
};
export const siri = {
  nome: 'Barril trancado',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('siri'), MADEIRA = cor(0xb0703c), corpo = b.junta(null, 0, 0.1, 0), tampa = b.junta(corpo, 0, 0.42, -0.17), bracos = LADOS.map((l) => b.junta(corpo, l * 0.15, 0.4, 0.06)), pes = emRoda(b, corpo, 5, 0.12, 0.0, 0.5), pegada = b.junta(corpo, 0, 0.02, 0);
    b.peca('barril', cel(384, 192), { f: tubo([[0, -0.03, 0, 0.002], [0, -0.03, 0, 0.16], [0, 0.08, 0, 0.205], [0, 0.2, 0, 0.215], [0, 0.32, 0, 0.2], [0, 0.4, 0, 0.175], [0, 0.4, 0, 0.14], [0, 0.36, 0, 0.002]], [0, 0, 1]), colunas: 13, linhas: 11, onde: [{ junta: corpo }], pintar: plano(MADEIRA, [LATAO_ESCURO, ({ u }) => 0.03 - Math.abs(((u * 9) % 1) - 0.5) * 0.3], [FERRO, ({ p, v }) => (v < 0.72 ? 0.026 - Math.min(Math.abs(p[1] - 0.07), Math.abs(p[1] - 0.32)) : -1)], [BOCA, ({ v }) => v - 0.75]) });
    b.peca('escuro', cel(128, 96), { traco: 0, f: ovo([0, 0.42, 0.0], [0.15, 0.11, 0.14]), colunas: 10, linhas: 6, onde: [{ junta: corpo }], pintar: plano(BOCA) });
    b.peca('tampa', cel(192, 96), { f: tubo([[0, 0.0, 0.17, 0.002], [0, 0.0, 0.17, 0.19], [0, 0.05, 0.17, 0.185], [0, 0.055, 0.17, 0.002]], [0, 0, 1]), colunas: 13, linhas: 5, onde: [{ junta: tampa }], pintar: plano(MADEIRA, [FERRO, ({ v }) => 0.1 - Math.abs(v - 0.5)]) });
    b.peca('braco', cel(160, 128), { f: tubo([[0, 0, -0.02, 0.05], [0.12, 0.02, 0.04, 0.05], [0.2, -0.12, 0.1, 0.042], [0.2, -0.25, 0.16, 0.032], [0.13, -0.29, 0.24, 0.022], [0.08, -0.22, 0.24, 0.002]], [0, 0, 1]), colunas: 7, linhas: 9, onde: bracos.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(ROXO, [ROXO_CLARO, ({ v }) => v - 0.72]) });
    b.peca('pe', cel(96, 96), { f: tubo([[0, 0.02, 0, 0.045], [0, -0.06, 0.08, 0.038], [0, -0.085, 0.16, 0.026], [0, -0.05, 0.21, 0.002]], [1, 0, 0]), colunas: 6, linhas: 5, onde: pes.map((junta) => ({ junta })), pintar: plano(ROXO) });
    const trocarOlhos = porOlhos(b, cel, [[corpo, [0.06, 0.47, 0.105], 0.06, [-0.1, 0.2], {}], [corpo, [-0.05, 0.46, 0.115], 0.055, [-0.05, -0.2], {}]], { olho: AGUA, palpebra: BOCA, bravo: 0.3 });
    return { corpo, tampa, bracos, pes, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, { tempoVivo: t = 0, corrida = 0, aviso = 0, soprando = 0, estaPego = false, tempoAtordoado = 0 }) {
    const passo = t * (4 + 7 * corrida); p.corpo.position.y = 0.1 + 0.02 * Math.abs(Math.sin(passo)) * corrida; p.corpo.rotation.z = cambalear(t, tempoAtordoado, balancar(passo, 1, 0.03 + 0.07 * corrida)); p.corpo.scale.setScalar(1 + balancar(t, 24, 0.03 * aviso));
    p.tampa.rotation.x = -0.85 - balancar(t, 1.8, 0.12) - 0.4 * aviso + 0.35 * soprando; p.bracos.forEach((j, i) => { j.rotation.set(balancar(t, 1.9, 0.12, i * 2) - 0.6 * aviso, 0, LADOS[i] * (balancar(t, 1.5, 0.12, i) + (estaPego ? 0.6 : 0.5 * aviso))); }); p.pes.forEach((j, i) => { j.rotation.x = estaPego ? 0.4 : balancar(passo, 1, 0.06 + 0.3 * corrida, i * 2); });
  },
};
export const lula = {
  nome: 'Capa amarela',
  escala: 1.1,
  montar(b) {
    const cel = criarPapel('lula'), PANO = cor(0xf2be3a), DOBRA = cor(0xc07a2c), corpo = b.junta(null, 0, 1.0, 0), capuz = b.junta(corpo, 0, 0.14, 0), saia = b.junta(corpo, 0, 0.06, 0), dedos = Array.from({ length: 4 }, (_, i) => { const j = b.junta(capuz, (i - 1.5) * 0.045, 0.02, 0.1); j.rotation.order = 'ZXY'; j.rotation.z = (i - 1.5) * 0.18; return j; }), mangas = LADOS.map((l) => b.junta(corpo, l * 0.12, 0.09, 0.03)), pegada = b.junta(corpo, 0, -0.24, 0);
    b.peca('capuz', cel(256, 192), { f: tubo([[0, -0.06, 0.0, 0.13], [0, 0.06, 0.01, 0.165], [0, 0.17, 0.0, 0.155], [0, 0.28, -0.05, 0.085], [0, 0.35, -0.13, 0.002]], [0, 0, 1]), colunas: 12, linhas: 9, onde: [{ junta: capuz }], pintar: plano(PANO, [BOCA, ({ p }) => (p[2] > 0 ? 1 - Math.hypot(p[0] / 0.108, (p[1] - 0.075) / 0.13) : -1)]) });
    const pano = (u, v) => { const gomo = 0.5 + 0.5 * Math.cos(u * VOLTA * 6), r = misturar(0.11, 0.26, v) * (1 + 0.14 * gomo * v); return V(Math.sin(u * VOLTA) * r, -v * (0.27 + 0.17 * gomo), Math.cos(u * VOLTA) * r); };
    b.peca('saia', cel(256, 192), { f: (u, v) => (v <= 0.7 ? pano(u, v / 0.7) : pano(u, 1).multiply(V(1 - (v - 0.7) * 3.2, 1 - (v - 0.7) * 1.8, 1 - (v - 0.7) * 3.2))), colunas: 24, linhas: [0, 0.25, 0.48, 0.7, 0.85, 1], onde: [{ junta: saia }], pintar: plano(PANO, [DOBRA, ({ u, v }) => (v < 0.72 ? 0.2 - (0.5 + 0.5 * Math.cos(u * VOLTA * 6)) : -1)], [BOCA, ({ v }) => v - 0.72]) });
    b.peca('manga', cel(128, 112), { f: tubo([[0, 0.02, 0, 0.055], [0.12, -0.05, 0.05, 0.06], [0.2, -0.13, 0.12, 0.085], [0.2, -0.13, 0.13, 0.05], [0.17, -0.1, 0.1, 0.002]], [0, 0, 1]), colunas: 8, linhas: 7, onde: mangas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(PANO, [BOCA, ({ v }) => v - 0.66]) });
    b.peca('dedo', cel(96, 112), { f: tentaculo(0.24, 0.028, 0.5), colunas: 6, linhas: 6, onde: dedos.map((junta) => ({ junta })), pintar: plano(ROXO) });
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [capuz, [l * 0.05, 0.115, 0.15], 0.05, [-0.05, l * 0.2], { fecha: 0.3 }]), { olho: AGUA, palpebra: BOCA, bravo: 0.5, sobrancelha: 0 });
    return { corpo, capuz, saia, dedos, mangas, pegada, trocarOlhos, giroNaMao: DE_PE };
  },
  posar(p, v) {
    const { tempoVivo: t = 0, aviso = 0, soprando = 0, estaPego = false } = v, chao = noChaoDe(v);
    p.corpo.position.y = misturar(1.0 + balancar(t, 2.0, 0.07), 0.4, chao); p.corpo.rotation.set((0.1 - 0.3 * aviso + 1.35 * soprando) * (1 - chao), 0, estaPego ? 0 : balancar(t, 1.3, 0.09)); p.corpo.scale.set(1 + 0.1 * aviso, 1 - 0.1 * aviso + 0.1 * soprando, 1 + 0.1 * aviso);
    p.capuz.rotation.set(balancar(t, 1.7, 0.06) - 0.8 * soprando * (1 - chao), balancar(t, 1.0, 0.25) * (1 - soprando) * (1 - chao), 0); p.saia.rotation.set(0.15 * soprando, balancar(t, 1.4, 0.15), balancar(t, 2.1, 0.06)); p.saia.scale.set(estaPego ? 0.7 : 1 + balancar(t, 2.6, 0.05), 1, estaPego ? 0.7 : 1 - balancar(t, 2.6, 0.05));
    p.dedos.forEach((j, i) => { j.rotation.x = balancar(t, 2.7, 0.15, i) - 0.7 * aviso - 0.5 * soprando; }); p.mangas.forEach((j, i) => { j.rotation.set(balancar(t, 1.8, 0.12, i * 2) - 0.7 * aviso - 0.6 * soprando, 0, LADOS[i] * 0.1); });
  },
};
