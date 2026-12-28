// Polvo (modelo do dono; de volta na versão 1.1.36, pedido dele: "um polvo para ficar com o golpe bullet hell giratório,
// mas faça as bolhas virarem gotas de tinta e o jogador fica cego"). Ergue os tentáculos (o aviso) e gira soltando gotas de
// tinta em espiral (tirosDosMobs.js); quem leva uma fica no escuro (cegueira.js). Na mão, é seguro pelos tentáculos, de
// cabeça para a ponta do golpe (mobPego.js).
// Modelo ilustrado: uma pele só, pintada (bichoPintado.js explica as peças e as pinturas). 8 tentáculos com ventosas,
// que descem da cabeça, se apoiam no chão e enrolam a ponta. Olha para +z.
//
// Juntas: corpo, cabeca, roda (grupo dos tentáculos, que gira), tentaculos (8), pegada (onde a mão segura).
import * as THREE from 'three';
import {
  criarModeloPintado, registrarBichoPintado, REALISMO, VOLTA, misturar, suave, mudar, vezes, tom, morro, mancha, nuvem, bolinhas, tubo, ovo, pintorDoOlho,
} from './bichoPintado.js';

const ALTURA_DA_BASE = 0.2; // onde os tentáculos saem
const LADOS = [-1, 1]; // o índice 0 é o lado de x negativo
const GIRO_NA_MAO = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI); // a cabeça vai para a ponta do golpe (-y)
const VOLTAS_AO_GIRAR = 5; // radianos por segundo que os tentáculos giram a mais que o corpo

function montar(bicho) {
  const R = REALISMO;
  const corpo = bicho.junta(null, 0, 0.2, 0), cabeca = bicho.junta(corpo, 0, -0.02, 0), roda = bicho.junta(corpo, 0, 0, 0), tentaculos = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * VOLTA; return bicho.junta(roda, Math.sin(a) * 0.07, 0.02, Math.cos(a) * 0.07, a); });
  const pegada = bicho.junta(corpo, 0, -0.27, 0);
  const PELE = tom([242, 96, 158], [186, 74, 82], R), ESCURO = tom([206, 58, 128], [86, 22, 40], R), CLARO = tom([255, 176, 208], [246, 196, 176], R);
  const pele = (t, x, y, volta) => { const { p, c } = t; c.splice(0, 3, ...PELE); const n = nuvem(p, 9), m = nuvem(p, 24, 5); mudar(c, ESCURO, mancha(n, 0.56, R) * 0.8 * R); mudar(c, CLARO, mancha(m, 0.62, R) * 0.65 * R); const q = bolinhas(x, y, volta); mudar(c, CLARO, suave(0.25, 0.05, q.d) * (q.sorte > 0.55 ? 0.6 : 0.15) * R); vezes(c, 1 - suave(0.3, 0.6, q.d) * 0.16 * R); };
  const aneis = [[-0.03, 0.1, 0.1, 0], [0.03, 0.142, 0.138, 0], [0.09, 0.158, 0.152, -0.004], [0.145, 0.152, 0.146, -0.02], [0.215, 0.172, 0.17, -0.045], [0.29, 0.162, 0.162, -0.075], [0.355, 0.108, 0.108, -0.1], [0.385, 0.0, 0.0, -0.112]].map(([y, x, z, d]) => [0, y, d, x, z / x || 1]);
  bicho.peca('cabeca', [0, 0, 512, 232], { f: tubo(aneis, [0, 0, 1]), colunas: 12, linhas: [0, 0.14, 0.3, 0.43, 0.58, 0.72, 0.87, 1], onde: [{ junta: cabeca }], pintar(t) { const { u, v, p, c } = t; pele(t, u * 44, v * 19, 44); const ax = Math.abs(p[0]); mudar(c, CLARO, suave(0.18, 0.04, v) * 0.5);
    const bochecha = suave(0.03, 0.02, Math.hypot(ax - 0.115, p[1] - 0.055)) * suave(0, 0.05, p[2]); mudar(c, [255, 120, 150], bochecha * 0.7 * (1 - suave(0.2, 0.7, R)));
    for (const [x, y, r] of [[0.07, 0.29, 0.026], [0.11, 0.22, 0.02], [0.0, 0.335, 0.022]]) mudar(c, CLARO, suave(r + 0.003, r - 0.003, Math.hypot(ax - x, p[1] - y)) * (1 - suave(0.15, 0.55, R)));
    vezes(c, 1 - morro(v, 0.45, 0.05) * 0.2); mudar(c, ESCURO, suave(0.62, 0.95, v) * 0.35 * R); const boca = morro(p[1], 0.032 + 14 * (ax - 0.0) ** 2 * -0.6, 0.006) * suave(0.04, 0.034, ax) * suave(0.05, 0.1, p[2]); mudar(c, [70, 16, 40], boca * 0.85 * (1 - suave(0.4, 0.9, R))); } });
  bicho.peca('olho', [0, 232, 192, 120], { f: ovo([0, 0, 0], [0.05, 0.053, 0.045], [0.36, 0.1, 1], [1, 0, 0], 0.62), colunas: 10, linhas: [0, 0.3, 0.6, 1], tipo: 'olho', onde: LADOS.map((l) => ({ junta: cabeca, espelho: l < 0, lugar: [l * 0.076, 0.118, 0.118] })), pintar: pintorDoOlho({ iris: [236, 184, 92], irisDeFora: [150, 80, 40], pele: (t) => ESCURO, ate: 0.62, tamanho: 0.98 }) });
  bicho.peca('tentaculo', [192, 232, 320, 280], { traco: 0.7, f: tubo([[0, 0.03, -0.05, 0.066], [0, 0.012, 0.03, 0.068, 0.95], [0.002, -0.06, 0.105, 0.058, 0.95], [0.01, -0.14, 0.17, 0.048, 0.9], [0.022, -0.176, 0.24, 0.039, 0.88], [0.034, -0.186, 0.31, 0.031, 0.9], [0.028, -0.188, 0.372, 0.024], [-0.004, -0.182, 0.412, 0.019], [-0.043, -0.168, 0.4, 0.014], [-0.046, -0.15, 0.366, 0.009], [-0.022, -0.146, 0.36, 0.002]], [0, 1, 0.12]), colunas: 5, linhas: [0, 0.12, 0.24, 0.36, 0.49, 0.61, 0.71, 0.8, 0.89, 1], onde: tentaculos.map((j, i) => ({ junta: j, espelho: i % 2 === 1 })), pintar(t) {
    const { u, v, c } = t; pele(t, u * 16, v * 30, 16); const baixo = Math.abs(u - 0.5); mudar(c, CLARO, suave(0.25, 0.16, baixo) * 0.9); mudar(c, ESCURO, suave(0.4, 0.5, baixo) * 0.35 * R + suave(0.75, 1, v) * 0.3 * R);
    const passo = misturar(9, 15, R), coluna = v * passo * (1 + v * 0.7), par = Math.floor(coluna), centro = 0.5 + (R > 0.3 ? (par % 2 ? 0.075 : -0.075) : 0), d = Math.hypot((u - centro) / misturar(0.1, 0.075, R), (coluna - par - 0.5) / 0.42); if (d < 1.15) { mudar(c, tom([255, 226, 238], [250, 226, 208], R), suave(1.05, 0.9, d)); mudar(c, ESCURO, suave(0.5, 0.35, d) * 0.6 + morro(d, 1, 0.1) * 0.35); } } });
  return { escala: 1.15, partes: { corpo, cabeca, roda, tentaculos, pegada, giroNaMao: GIRO_NA_MAO } };
}
registrarBichoPintado('polvo', montar);

// opcoes: { usarCurvatura, materialUnico (silhueta) }. Devolve { modelo, partes }
export const criarModeloDoPolvo = (opcoes = {}) => criarModeloPintado('polvo', opcoes);

// Pose do polvo a cada quadro (valores do mob, mobs.js):
// - tempoVivo / fasePasso / corrida: tentáculos ondulando (anda arrastando);
// - aviso: 0 a 1, levanta os tentáculos e a cabeça incha;
// - soprando: 0 a 1, tentáculos esticados e girando; bafo: 1 quando sai uma gota, e vai a 0: a cabeça murcha num tranco;
// - estaPego: na mão, os tentáculos se fecham em volta dela; tempoAtordoado: tonto, cabeça mole.
export function posarPolvo(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0 }) {
  const tempo = tempoVivo * 3 + fasePasso * 1.2;
  partes.roda.rotation.y = estaPego ? 0 : tempoVivo * VOLTAS_AO_GIRAR * soprando;
  partes.tentaculos.forEach((tentaculo, i) => {
    const onda = Math.sin(tempo + i * 1.1) * (0.12 + 0.25 * corrida) * (1 - soprando);
    // Solto, o tentáculo descansa no chão: não desce mais que ele
    tentaculo.rotation.x = estaPego ? 1.2 + onda * 0.6 : Math.min((onda - 0.5 * aviso - 0.35 * soprando) * 0.8, 0.02);
    tentaculo.scale.set(1, 1, 1 + 0.35 * soprando * (estaPego ? 0 : 1));
  });
  const inchado = 1 + (estaPego ? 0.25 : 0.16) * aviso - 0.12 * bafo;
  partes.cabeca.scale.set(inchado, inchado * (1 + Math.sin(tempo) * 0.04), inchado);
  partes.cabeca.rotation.x = -0.15 * corrida + 0.2 * aviso;
  partes.cabeca.rotation.z = tempoAtordoado > 0 ? Math.sin(tempo) * 0.2 : 0;
  partes.corpo.position.y = ALTURA_DA_BASE + (estaPego ? 0 : 0.06 * soprando + Math.abs(Math.sin(tempo)) * 0.02 * corrida);
}
