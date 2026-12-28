// Cavalo-marinho (modelo do dono; de volta na versão 1.1.36, pedido dele: "faça um cavalo marinho para ficar com o
// golpe de bolhas"). Fica em pé, quicando no rabo enrolado. Enche o peito (o aviso) e sopra bolhas pelo focinho, de um
// lado ao outro (tirosDosMobs.js). Na mão, é seguro pelo rabo, de cabeça para a ponta do golpe (mobPego.js).
// Modelo ilustrado: uma pele só, pintada (bichoPintado.js explica as peças e as pinturas). Corpo de anéis, cauda em
// caracol, coroa e nadadeiras em leque. Olha para +z.
//
// Juntas: corpo (quica), cabeca (sopra), barbatana (bate rápido), rabo (enrola mais no pulo), pegada (onde a mão segura).
import * as THREE from 'three';
import {
  criarModeloPintado, registrarBichoPintado, REALISMO, V, misturar, suave, mudar, vezes, tom, mancha, nuvem, bolinhas, tubo, ovo, pintorDoOlho,
} from './bichoPintado.js';

const ALTURA_DO_CORPO = 0.3; // o rabo enrolado encosta no chão
const LADOS = [-1, 1]; // o índice 0 é o lado de x negativo
const GIRO_NA_MAO = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI); // a cabeça vai para a ponta do golpe (-y)

function montar(bicho) {
  const R = REALISMO;
  const corpo = bicho.junta(null, 0, 0.3, 0), cabeca = bicho.junta(corpo, 0, 0.19, 0), barbatana = bicho.junta(corpo, 0, 0, -0.085), rabo = bicho.junta(corpo, 0, -0.12, -0.005), pegada = bicho.junta(rabo, 0, -0.04, -0.02);
  const PELE = tom([255, 166, 61], [214, 134, 40], R), ESCURO = tom([232, 120, 40], [122, 58, 22], R), CREME = tom([255, 227, 138], [252, 224, 158], R), CORAL = tom([255, 111, 97], [226, 120, 70], R);
  // Couraça: anéis duros em volta e quinas de cima a baixo, com um nó em cada encontro
  const couraca = (t, aneis, forca = 1) => { const { u, v, p, c } = t, a = Math.abs(((v * aneis) % 1) - 0.5) * 2, q = Math.abs(((u * 8) % 1) - 0.5) * 2, crista = suave(0.72, 1, a), quina = suave(0.75, 1, q); c.splice(0, 3, ...PELE); mudar(c, ESCURO, mancha(nuvem(p, 20), 0.56, R) * 0.65 * R); mudar(c, ESCURO, suave(0.5, 0.0, a) * misturar(0, 0.45, R)); mudar(c, CREME, crista * misturar(0.0, 0.5, R)); mudar(c, ESCURO, suave(0.13, 0.05, 1 - a) * (1 - R) * 0.7); mudar(c, CREME, suave(1.45, 1.8, crista + quina) * 0.9 * suave(0.1, 0.5, R)); const m = bolinhas(u * 26, v * aneis * 3, 26); mudar(c, CREME, suave(0.16, 0.06, m.d) * (m.sorte > 0.6 ? 0.8 : 0) * R); };
  bicho.peca('corpo', [0, 0, 256, 256], { f: tubo([[0, -0.15, -0.012, 0.05], [0, -0.1, 0.008, 0.068, 1.1], [0, -0.04, 0.03, 0.084, 1.18], [0, 0.03, 0.036, 0.088, 1.18], [0, 0.09, 0.016, 0.068, 1.12], [0, 0.14, -0.008, 0.052], [0, 0.19, -0.006, 0.046]], [0, 0, 1]), colunas: 8, linhas: 7, onde: [{ junta: corpo }], puxa: (p) => { const w = suave(0.12, 0.19, p.y); return w > 0 ? [[cabeca, w], [corpo, 1 - w]] : [[corpo, 1]]; }, pintar(t) { const { u, v, c } = t; couraca(t, 9); const frente = Math.min(u, 1 - u), b2 = suave(0.15, 0.115, frente) * suave(0.03, 0.1, v) * suave(0.96, 0.85, v); if (b2 > 0) { const g = Math.abs(((v * 9) % 1) - 0.5) * 2; mudar(c, CREME, b2 * misturar(0.95, 0.7, R)); mudar(c, ESCURO, b2 * suave(0.75, 0.98, g) * misturar(0.7, 0.5, R)); } } });
  bicho.peca('cabeca', [256, 0, 256, 192], { f: tubo([[0, 0.012, -0.066, 0.004], [0, 0.012, -0.05, 0.05], [0, 0.014, 0.0, 0.072, 1.08], [0, 0.01, 0.045, 0.058, 1.05], [0, -0.004, 0.085, 0.032], [0, -0.014, 0.125, 0.024], [0, -0.02, 0.165, 0.025], [0, -0.022, 0.196, 0.034], [0, -0.022, 0.192, 0.022], [0, -0.021, 0.17, 0.0]], [0, 1, 0]), colunas: 8, linhas: [0, 0.1, 0.22, 0.34, 0.45, 0.6, 0.77, 0.88, 1], onde: [{ junta: cabeca }], pintar(t) { const { u, v, p, c } = t; couraca(t, 0.001, 0.4); c.splice(0, 3, ...PELE); mudar(c, ESCURO, mancha(nuvem(p, 24, 3), 0.56, R) * 0.6 * R); const m = bolinhas(u * 22, v * 16, 22); mudar(c, CREME, suave(0.18, 0.07, m.d) * (m.sorte > 0.5 ? 0.8 : 0.1) * R); mudar(c, CREME, suave(0.14, 0.24, Math.abs(u - 0) < 0.5 ? Math.abs(u - 0.5) < 0.2 ? 0.24 : 0 : 0) * 0.35); const faixa = suave(0.28, 0.12, Math.abs(((p[2] * 34) % 1 + 1) % 1 - 0.5)) * suave(0.07, 0.09, p[2]) * (v < 0.74 ? 1 : 0); mudar(c, misturar(0, 1, R) > 0.4 ? CREME : ESCURO, faixa * misturar(0.45, 0.6, R)); mudar(c, CORAL, suave(0.7, 0.76, v) * 0.7); mudar(c, [92, 26, 30], suave(0.83, 0.87, v)); const b2 = suave(0.028, 0.02, Math.hypot(p[1] + 0.028, p[2] - 0.055)); mudar(c, [255, 120, 110], b2 * 0.6 * (1 - suave(0.2, 0.7, R))); } });
  bicho.peca('olho', [256, 192, 160, 112], { f: ovo([0, 0, 0], [0.026, 0.033, 0.033], [1, 0.12, 0.42], [0, 0, -1], 0.52), colunas: 9, linhas: [0, 0.35, 0.7, 1], tipo: 'olho', onde: LADOS.map((l) => ({ junta: cabeca, espelho: l < 0, lugar: [l * 0.05, 0.024, 0.032] })), pintar: pintorDoOlho({ iris: [240, 200, 90], irisDeFora: [170, 90, 30], pele: () => ESCURO, ate: 0.52, tamanho: 1 }) });
  // Coroa: cinco pontas
  bicho.peca('coroa', [416, 192, 96, 64], { traco: 0.4, f: tubo([[0, -0.01, 0, 0.026], [0, 0.03, -0.004, 0.017], [0, 0.066, -0.014, 0.001]], [0, 0, 1]), colunas: 4, linhas: 2, onde: [[0, 0.08, -0.012], [0.026, 0.074, -0.004], [-0.026, 0.074, -0.004], [0, 0.07, -0.044]].map((l) => ({ junta: cabeca, lugar: l })), pintar(t) { t.c.splice(0, 3, ...CORAL); mudar(t.c, CREME, suave(0.55, 1, t.v) * 0.8); mudar(t.c, ESCURO, mancha(nuvem(t.p, 40), 0.55, R) * 0.5 * R); } });
  const raiada = (raios, base) => (t) => { const { u, v, c } = t, f = Math.abs(((u * raios) % 1) - 0.5) * 2, corte = 0.97 - misturar(0.13, 0.07, R) * (1 - f); c.splice(0, 3, ...base); vezes(c, 0.86 + 0.2 * suave(0.5, 0.95, f)); mudar(c, CREME, suave(0.6, 0.95, f) * 0.5); mudar(c, ESCURO, suave(0.62, 0.8, v) * suave(0.96, 0.85, v) * 0.5 * R); if (R < 0.3) mudar(c, [16, 10, 18], Math.max(suave(corte - 0.12, corte - 0.08, v), suave(0.05, 0.03, Math.min(u, 1 - u))) * (1 - R * 3)); t.alfa = v > corte ? 0 : 1; };
  bicho.peca('barbatana', [256, 304, 128, 128], { f: (u, v) => { const a = (u - 0.5) * 1.9, r = v * 0.105; return V(0, 0.0 + 0.062 * (0.5 - u) * 2 * (1 - v) + Math.sin(-a) * r, 0.036 - Math.cos(a) * r * 1.12); }, colunas: 5, linhas: 1, tipo: 'folha', onde: [{ junta: barbatana }], pintar: raiada(misturar(6, 11, R), CORAL) });
  bicho.peca('nadadeirinha', [384, 304, 96, 96], { f: (u, v) => { const a = (u - 0.5) * 1.5, r = v * 0.055; return V(0.05 + 0.03 * v, -0.022 + Math.sin(-a) * r, -0.016 - Math.cos(a) * r); }, colunas: 3, linhas: 1, tipo: 'folha', onde: LADOS.map((l) => ({ junta: cabeca, espelho: l < 0 })), pintar: raiada(misturar(4, 7, R), CORAL) });
  // Cauda: desce afinando, encosta no chão e enrola para a frente num caracol de uma volta e meia
  const caracol = Array.from({ length: 13 }, (_, k) => { const a = k / 12 * Math.PI * 2.9 + 0.15, f = k / 12, raio = misturar(0.064, 0.0105, Math.pow(f, 0.8)); return [0, -0.094 - Math.sin(a) * raio, 0.036 - Math.cos(a) * raio, misturar(0.0285, 0.0035, Math.pow(f, 0.85))]; });
  bicho.peca('rabo', [0, 256, 256, 256], { traco: 0.6, f: tubo([[0, 0.035, 0.004, 0.06, 1.05], [0, 0.0, -0.008, 0.054], [0, -0.04, -0.02, 0.043], [0, -0.072, -0.027, 0.0345], ...caracol], [1, 0, 0]), colunas: 6, linhas: 20, onde: [{ junta: rabo }], puxa: (p) => { const w = suave(0.03, -0.03, p.y); return w < 1 ? [[rabo, w], [corpo, 1 - w]] : [[rabo, 1]]; }, pintar(t) { const { u, v, p, c } = t, a = Math.abs(((v * 26) % 1) - 0.5) * 2; c.splice(0, 3, ...PELE); mudar(c, ESCURO, mancha(nuvem(p, 20), 0.56, R) * 0.65 * R); mudar(c, ESCURO, suave(0.74, 0.96, a) * 0.5 * suave(1, 0.8, v)); mudar(c, CREME, suave(0.35, 0.05, a) * 0.22); const frente = v < 0.32 ? suave(0.14, 0.09, Math.abs(u - 0.25)) * suave(0.32, 0.2, v) : 0; mudar(c, CREME, frente * 0.75); mudar(c, CORAL, suave(0.86, 0.98, v) * 0.7); } });
  return { escala: 1.75, partes: { corpo, cabeca, barbatana, rabo, pegada, giroNaMao: GIRO_NA_MAO } };
}
registrarBichoPintado('cavaloMarinho', montar);

// opcoes: { usarCurvatura, materialUnico (silhueta) }. Devolve { modelo, partes }
export const criarModeloDoCavaloMarinho = (opcoes = {}) => criarModeloPintado('cavaloMarinho', opcoes);

// Pose do cavalo-marinho a cada quadro (valores do mob, mobs.js):
// - tempoVivo / fasePasso / corrida: quica no rabo (mais alto andando) e a barbatana bate;
// - aviso: 0 a 1, enche o peito (incha) e joga a cabeça para trás;
// - soprando: 0 a 1, focinho reto; bafo: 1 quando sai uma bolha, e vai a 0: o corpo murcha num tranco;
// - estaPego: na mão, só se contorce; tempoAtordoado: tonto, de cabeça mole.
export function posarCavaloMarinho(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0 }) {
  const tempo = tempoVivo + fasePasso * 0.25;
  const estaTonto = tempoAtordoado > 0;
  const quique = estaPego || estaTonto ? 0 : Math.abs(Math.sin(tempo * (3 + 5 * corrida))) * (0.015 + 0.05 * corrida) * (1 - soprando);
  const sopro = estaPego ? bafo : Math.max(soprando * 0.5, soprando * bafo);
  partes.corpo.position.y = ALTURA_DO_CORPO + quique;
  partes.corpo.rotation.x = 0.1 * corrida - 0.08 * aviso + 0.12 * sopro;
  partes.corpo.rotation.z = estaTonto ? Math.sin(tempo * 3) * 0.16 : estaPego ? Math.sin(tempo * 9) * 0.08 : 0;
  const inchado = 1 + (estaPego ? 0.3 : 0.24) * aviso - 0.14 * sopro + Math.sin(tempo * 2) * 0.02;
  partes.corpo.scale.set(inchado, 1 + 0.05 * aviso, inchado);
  partes.cabeca.rotation.x = 0.25 - 0.45 * aviso - 0.25 * soprando + 0.15 * bafo + (estaTonto ? 0.45 : 0) + Math.sin(tempo * 1.5) * 0.04;
  partes.barbatana.rotation.y = Math.sin(tempo * (14 + 10 * corrida)) * 0.5;
  partes.rabo.rotation.x = -quique * 3 + 0.15 * aviso;
}
