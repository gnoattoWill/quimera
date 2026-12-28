// O Kraken gigante: a CABEÇA (kraken) e o TENTÁCULO (tentaculo) são modelos separados. Medidas em metros, no tamanho do jogo.
// A cabeça sai do mar atrás do navio; cada tentáculo nasce sozinho, em qualquer beirada do convés.
import { DE_PE, LADOS, balancar, cor, criarPapel, misturar, moldar, mudar, plano, porOlhos, seco, suave, tubo } from './molde.js';
const TRACO = 7;
const grosso = (b) => { const g = Object.create(b); g.peca = (nome, celula, o) => b.peca(nome, celula, { ...o, traco: (o.traco ?? 1) * TRACO }); return g; };

export const TAMANHO_DO_KRAKEN = 1.75; // a cabeça tem 17 m, fora o pescoço
const CARMIM = cor(0x9a2850), VINHO = cor(0x4c1a44), SALMAO = cor(0xd08878), BREU_ROXO = cor(0x32163c);
// A cara: um crânio enorme e careca, sem boca. O osso da testa, a cova do olho e a maçã do rosto são empurrados na própria malha
const esculpir = (p) => {
  if (p.z < -0.6) return;
  const lado = Math.sign(p.x) || 1, x = Math.abs(p.x), monte = (x0, y0, a, b) => Math.exp(-(((x - x0) / a) ** 2) - ((p.y - y0) / b) ** 2), frente = suave(-0.6, 1.2, p.z);
  p.z += frente * (0.85 * monte(1.25, 6.05, 1.25, 0.5) + 0.35 * monte(0, 5.4, 0.45, 1.0) - 0.7 * monte(1.36, 4.78, 0.66, 0.5) + 1.15 * monte(1.95, 3.25, 0.72, 0.62) - 0.55 * monte(1.8, 1.7, 0.9, 0.75) + 0.3 * monte(0, 0.35, 0.9, 0.6));
  p.x += lado * frente * (0.85 * monte(2.5, 3.25, 0.9, 0.6) - 0.35 * monte(2.7, 1.7, 0.9, 0.8) - 0.3 * monte(3.0, 5.0, 0.8, 0.6));
};
export const kraken = {
  nome: 'Kraken', escala: TAMANHO_DO_KRAKEN,
  montar(original) {
    const b = grosso(original), cel = criarPapel('kraken'), corpo = b.junta(null, 0, 0, 0), cabeca = b.junta(corpo, 0, 0, 0), pegada = b.junta(corpo, 0, 1, 0), testas = LADOS.map((l) => b.junta(cabeca, l * 0.55, 5.7, 3.2));
    b.peca('cranio', cel(620, 330), { f: moldar(tubo([[0, -3.2, 0, 3.0], [0, -1.6, 0, 2.5], [0, -0.3, 0.25, 2.15], [0, 0.5, 0.3, 2.3], [0, 1.7, 0.15, 2.65], [0, 3.2, 0.0, 2.95], [0, 4.8, -0.15, 3.1], [0, 6.3, -0.45, 3.4], [0, 7.8, -0.7, 3.2], [0, 8.9, -0.9, 2.4], [0, 9.5, -1.0, 1.3], [0, 9.65, -1.0, 0.002]], [0, 0, 1]), esculpir), colunas: 34, linhas: 34, onde: [{ junta: cabeca }],
      pintar({ p: [x, y, z], c }) { const a = Math.abs(x), k = (x0, y0, r, s) => Math.exp(-(((a - x0) / r) ** 2) - ((y - y0) / s) ** 2) * (z > 0.8 ? 1 : 0); c.splice(0, 3, ...CARMIM); mudar(c, VINHO, 0.75 * suave(5.8, 9.0, y - 0.35 * z)); mudar(c, VINHO, 0.7 * suave(0.4, -1.8, z)); mudar(c, SALMAO, 0.55 * suave(2.2, -0.6, y) * suave(0.2, 2.0, z)); mudar(c, BREU_ROXO, 0.85 * Math.min(1, 1.2 * k(1.36, 4.78, 0.66, 0.5))); mudar(c, VINHO, 0.6 * k(1.75, 2.05, 0.75, 0.42)); mudar(c, SALMAO, 0.6 * k(2.15, 3.45, 0.75, 0.42)); if (z > 0.8) for (const [y0, ate] of [[4.02, 2.1], [3.76, 1.85]]) mudar(c, BREU_ROXO, 0.8 * suave(0.075, 0.04, Math.abs(y - y0 - 0.12 * (a - 1.3) ** 2)) * suave(0.7, 0.9, a) * suave(ate, ate - 0.25, a)); } });
    // Sobrancelhas de osso e pele, pesadas como as dos bichos do jogo
    b.peca('sobrancelha', cel(180, 90), { f: tubo([[-0.45, -0.12, 0.5, 0.12], [0.1, 0.0, 0.62, 0.5], [0.9, 0.34, 0.45, 0.62], [1.75, 0.8, -0.15, 0.52], [2.5, 1.3, -1.0, 0.08]], [0, 1, 0]), colunas: 9, linhas: 9, onde: testas.map((junta, i) => ({ junta, espelho: i === 0 })), pintar: plano(BREU_ROXO, [VINHO, ({ u }) => 0.2 - Math.abs(u - 0.02)]) });
    const trocarOlhos = porOlhos(b, cel, LADOS.map((l) => [cabeca, [l * 1.36, 4.78, 2.5], 0.64, [0.02, l * 0.26], { fecha: 0.34 }]), { olho: cor(0xf0a828), palpebra: BREU_ROXO, bravo: 0.4, papel: 170, lados: 20, sobrancelha: 0, tamanho: 1 });
    return { corpo, cabeca, testas, pegada, trocarOlhos, olhos: trocarOlhos.pares.map(([vivo]) => vivo), giroNaMao: DE_PE };
  },
  // furia: 1 na 2ª fase (os olhos arregalam). racha: 1 na 3ª (sai inteiro do mar e se debruça)
  posar(p, { tempoVivo: t = 0, aviso = 0, soprando = 0, bafo = 0, furia = 0, racha = 0 }) {
    p.corpo.position.y = balancar(t, 0.9, 0.12) + 0.15 * aviso; p.corpo.rotation.set(0.1 * soprando - 0.08 * aviso + 0.05 * bafo + 0.13 * racha, balancar(t, 0.5, 0.07) * (1 - aviso), balancar(t, 0.7, 0.025) + Math.sin(t * 40) * 0.005 * aviso); p.corpo.scale.set(1 + balancar(t, 0.9, 0.008), 1 - balancar(t, 0.9, 0.008), 1);
    p.testas.forEach((j, i) => { j.position.y = 5.7 + 0.12 * furia - 0.2 * aviso + balancar(t, 1.1, 0.04, i); j.rotation.z = LADOS[i] * (0.1 * furia + 0.12 * racha + 0.12 * aviso); });
    const pisca = Math.max(0.08, Math.min(1, Math.abs(((t + 1) % 5.3) - 0.12) * 14)), abre = 1 + 0.1 * furia + 0.1 * racha + 0.1 * soprando; p.olhos.forEach((o) => { if (o.scale.x > 0.01) o.scale.set(abre, abre * (aviso || soprando ? 1 : pisca), abre); });
  },
};

export const ELOS = 9, TAMANHO_DO_ELO = 2.05; // o tentáculo inteiro tem 18 m
export const tentaculo = {
  nome: 'Tentáculo do Kraken', escala: 1,
  montar(original) {
    const b = grosso(original), cel = criarPapel('tentaculo'), corpo = b.junta(null, 0, 0, 0), elos = [];
    for (let i = 0; i < ELOS; i++) elos.push(b.junta(elos[i - 1] ?? corpo, 0, i ? TAMANHO_DO_ELO : 0, 0));
    const T = ELOS * TAMANHO_DO_ELO, pontos = Array.from({ length: 13 }, (_, i) => { const k = i / 12; return [0, k * T - 0.4 * (1 - k), 0, i === 12 ? 0.002 : misturar(1.65, 0.26, k ** 0.75)]; });
    // A frente (+z) é a barriga: é ela que bate no convés
    b.peca('tentaculo', cel(400, 512), { f: tubo(pontos, [0, 0, 1]), colunas: 13, linhas: 27, onde: [{ junta: corpo }], puxa({ y }) { const q = Math.min(ELOS - 0.001, Math.max(0, y / TAMANHO_DO_ELO)), i = Math.floor(q), k = suave(0.5, 1, q - i) * 0.5, antes = suave(0.5, 0, q - i) * 0.5; if (k > 0 && elos[i + 1]) return [[elos[i], 1 - k], [elos[i + 1], k]]; if (antes > 0 && i) return [[elos[i], 1 - antes], [elos[i - 1], antes]]; return [[elos[i], 1]]; },
      pintar: plano(CARMIM, [VINHO, ({ u }) => Math.min(u, 1 - u) - 0.4], [cor(0xe08038), ({ u, v }) => 0.022 - Math.abs(((v * 15) % 1) - 0.5) * 0.22], [cor(0xdca48c), ({ u, v }) => 0.19 + 0.012 * Math.sin(v * 90) - Math.min(u, 1 - u)], [cor(0x7c2444), ({ u, v }) => { const lado = Math.min(u, 1 - u), k = ((v * 17) % 1) - 0.5; return 0.03 - Math.abs(Math.hypot((lado - 0.095) / 1.0, k * 0.11) - 0.035) - 0.018; }]) });
    return { corpo, elos, pegada: corpo, trocarOlhos() {}, giroNaMao: DE_PE };
  },
  // deita: 0 em pé, 1 esticado no chão para +z. pega: enrola a ponta. varre: curva de lado (-1 a 1). arma: joga para trás antes de bater
  posar({ elos }, { tempoVivo: t = 0, deita = 0, pega = 0, varre = 0, arma = 0, fase = 0 }) {
    const DEITADO = [0.12, 0.42, 0.62, 0.4, 0.05, -0.03, 0, 0, 0];
    elos.forEach((elo, i) => { const solto = 1 - deita, k = i / (ELOS - 1); elo.rotation.set(DEITADO[i] * deita + solto * (balancar(t, 1.3, 0.05 + 0.1 * k, fase - i * 0.55) + (i > 4 ? 0.34 * (1 - arma * 0.6) : 0.02) - arma * (i < 5 ? 0.17 : -0.12)) + pega * (i > 3 ? 0.55 : 0.05), 0, solto * balancar(t, 1.0, 0.04 + 0.08 * k, fase * 2 - i * 0.5) + varre * (0.05 + 0.13 * k)); });
  },
};
