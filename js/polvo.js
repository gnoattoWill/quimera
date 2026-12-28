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
  criarModeloPintado, registrarBichoPintado, REALISMO, V, VOLTA, misturar, suave, mudar, vezes, tom, morro, mancha, nuvem, bolinhas, tubo,
} from './bichoPintado.js';

const ALTURA_DA_BASE = 0.2; // onde os tentáculos saem
const GIRO_NA_MAO = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI); // a cabeça vai para a ponta do golpe (-y)
// Na mão (versão 1.2.2, pedido do dono): os 8 tentáculos se juntam num feixe, e a cabeça pende nas costas como um saco grande
const ALTURA_DA_PEGADA = -0.4; // no feixe, perto das pontas
const FECHAR_O_FEIXE = 1.26; // radianos que cada tentáculo desce
const ESTICAR_O_FEIXE = 1.15;
const TAMANHO_DO_SACO = 1.2; // da cabeça
const PENDER = 1.25; // radianos que a cabeça cai atrás do ombro
const VOLTAS_AO_GIRAR = 5; // radianos por segundo que os tentáculos giram a mais que o corpo

// A cara (caraGrotesca.js): sorriso torto, olhos desiguais e três olhinhos na testa, caroços, cracas e uma corda velha
const CARA = {
  cores: { pele: [168, 60, 112], escuro: [66, 18, 70], claro: [206, 120, 140], olhos: [[255, 232, 90], [255, 130, 30], [54, 12, 50]] },
  montar(oficina) {
    const { detalhes } = oficina;
    oficina.boca('cabeca', { rx: 0.176, rz: 0.16, cy: 0.074, cz: 0.006, abertura: 1, abre: 0.05, sorriso: 0.055, torto: 0.45, labio: 0.016 });
    oficina.olho('cabeca', { lugar: [0.086, 0.196, 0.106], giro: [-0.05, 0.38, 0], raio: 0.072, lado: 1, fecha: 0.3 });
    oficina.olho('cabeca', { lugar: [-0.08, 0.186, 0.108], giro: [0, -0.38, 0], raio: 0.05, lado: -1, peso: 1.3, fecha: 0.5 });
    for (const [x, y, z, raio, giroX, giroY] of [[-0.075, 0.258, 0.076, 0.022, -0.3, -0.4], [-0.015, 0.285, 0.06, 0.018, -0.45, -0.1], [-0.13, 0.22, 0.04, 0.016, -0.2, -1]]) oficina.olho('cabeca', { lugar: [x, y, z], giro: [giroX, giroY, 0], raio, lado: -1, fecha: 0.2, ehPequeno: true });
    for (const [x, y, z, tamanho] of [[0.13, 0.3, -0.02, 0.05], [0.03, 0.375, -0.09, 0.044], [0.185, 0.25, -0.07, 0.034]]) oficina.contornar(detalhes.bolsa('cabeca', V(x, y, z), V(x - 0.03, y - 0.22, z + 0.1).normalize(), tamanho), 0.008);
    for (const [x, y, z, tamanho] of [[0.165, 0.08, 0.05, 0.02], [-0.168, 0.09, 0.045, 0.017]]) oficina.contornar(detalhes.verruga('cabeca', V(x, y, z), V(x, y - 0.1, z).normalize(), tamanho), 0.006);
    for (const [x, y, z, tamanho] of [[-0.145, 0.27, -0.06, 0.03], [-0.16, 0.235, -0.09, 0.022]]) oficina.contornar(detalhes.craca('cabeca', V(x, y, z), V(x, 0.05, 0).normalize(), tamanho), 0.006);
    detalhes.baba('cabeca', V(0.05, 0.03, 0.18), 0.09, 0.011);
    detalhes.baba('cabeca', V(-0.08, 0.035, 0.165), 0.06, 0.009);
    for (const [y, z, raio] of [[-0.09, 0.128, 0.058], [-0.112, 0.146, 0.055]]) {
      const volta = Array.from({ length: 9 }, (_, i) => { const angulo = (i / 8) * Math.PI * 2; return V(Math.cos(angulo) * raio, y + Math.sin(angulo) * raio * 0.62, z + Math.sin(angulo) * raio * 0.75); });
      detalhes.tubo('tentaculoDaCorda', 'corda', volta, volta.map(() => 0.009), 4);
    }
    for (const [y, z, tamanho] of [[-0.06, 0.16, 0.024], [-0.105, 0.2, 0.018]]) oficina.contornar(detalhes.craca('tentaculoDasCracas', V(0, y, z), V(0, 0.8, 0.5).normalize(), tamanho), 0.006);
  },
};

function montar(bicho) {
  const R = REALISMO;
  const corpo = bicho.junta(null, 0, 0.2, 0), cabeca = bicho.junta(corpo, 0, -0.02, 0), roda = bicho.junta(corpo, 0, 0, 0), tentaculos = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * VOLTA; return bicho.junta(roda, Math.sin(a) * 0.07, 0.02, Math.cos(a) * 0.07, a); });
  const pegada = bicho.junta(corpo, 0, ALTURA_DA_PEGADA, 0);
  const PELE = [176, 48, 112], ESCURO = [74, 20, 78], CLARO = [214, 150, 140];
  const pele = (t, x, y, volta) => { const { p, c } = t; c.splice(0, 3, ...PELE); mudar(c, ESCURO, mancha(nuvem(p, 11, 2), 0.56, 0.1) * 0.85); const n = nuvem(p, 9), m = nuvem(p, 24, 5); mudar(c, ESCURO, mancha(n, 0.56, R) * 0.8 * R); mudar(c, CLARO, mancha(m, 0.62, R) * 0.65 * R); const q = bolinhas(x, y, volta); mudar(c, CLARO, suave(0.25, 0.05, q.d) * (q.sorte > 0.55 ? 0.6 : 0.15) * R); vezes(c, 1 - suave(0.3, 0.6, q.d) * 0.16 * R); };
  const aneis = [[-0.03, 0.12, 0.12, 0], [0.03, 0.172, 0.16, 0.004], [0.09, 0.178, 0.165, 0.004], [0.145, 0.15, 0.146, -0.02], [0.215, 0.168, 0.18, -0.07], [0.3, 0.178, 0.19, -0.125], [0.37, 0.12, 0.13, -0.18], [0.395, 0.0, 0.0, -0.205]].map(([y, x, z, d], i) => [[0, 0, 0, 0, 0.012, 0.034, 0.055, 0.06][i], y, d, x, z / x || 1]);
  bicho.peca('cabeca', [0, 0, 512, 232], { f: tubo(aneis, [0, 0, 1]), colunas: 12, linhas: [0, 0.14, 0.3, 0.43, 0.58, 0.72, 0.87, 1], onde: [{ junta: cabeca }], pintar(t) { const { u, v, p, c } = t; pele(t, u * 44, v * 19, 44); const ax = Math.abs(p[0]); mudar(c, CLARO, suave(0.18, 0.04, v) * 0.5);
    for (const [x, y, r] of [[0.07, 0.29, 0.026], [0.11, 0.22, 0.02], [0.0, 0.335, 0.022]]) mudar(c, CLARO, suave(r + 0.003, r - 0.003, Math.hypot(ax - x, p[1] - y)) * (1 - suave(0.15, 0.55, R)));
    vezes(c, 1 - morro(v, 0.45, 0.05) * 0.2); mudar(c, ESCURO, suave(0.62, 0.95, v) * 0.35 * R); } });
  bicho.peca('tentaculo', [192, 232, 320, 280], { traco: 0.7, f: tubo([[0, 0.03, -0.05, 0.066], [0, 0.012, 0.03, 0.068, 0.95], [0.002, -0.06, 0.105, 0.058, 0.95], [0.01, -0.14, 0.17, 0.048, 0.9], [0.022, -0.176, 0.24, 0.039, 0.88], [0.034, -0.186, 0.31, 0.031, 0.9], [0.028, -0.188, 0.372, 0.024], [-0.004, -0.182, 0.412, 0.019], [-0.043, -0.168, 0.4, 0.014], [-0.046, -0.15, 0.366, 0.009], [-0.022, -0.146, 0.36, 0.002]], [0, 1, 0.12]), colunas: 5, linhas: [0, 0.12, 0.24, 0.36, 0.49, 0.61, 0.71, 0.8, 0.89, 1], onde: tentaculos.map((j, i) => ({ junta: j, espelho: i % 2 === 1 })), pintar(t) {
    const { u, v, c } = t; pele(t, u * 16, v * 30, 16); const baixo = Math.abs(u - 0.5); mudar(c, CLARO, suave(0.25, 0.16, baixo) * 0.9); mudar(c, ESCURO, suave(0.4, 0.5, baixo) * 0.35 * R + suave(0.75, 1, v) * 0.3 * R);
    const passo = misturar(9, 15, R), coluna = v * passo * (1 + v * 0.7), par = Math.floor(coluna), centro = 0.5 + (R > 0.3 ? (par % 2 ? 0.075 : -0.075) : 0), d = Math.hypot((u - centro) / misturar(0.1, 0.075, R), (coluna - par - 0.5) / 0.42); if (d < 1.15) { mudar(c, tom([255, 226, 238], [250, 226, 208], R), suave(1.05, 0.9, d)); mudar(c, ESCURO, suave(0.5, 0.35, d) * 0.6 + morro(d, 1, 0.1) * 0.35); } } });
  return { escala: 1.15, partes: { ehSaco: true, pesoNoOmbro: 1, corpo, cabeca, roda, tentaculos, pegada, giroNaMao: GIRO_NA_MAO }, cara: { receita: CARA, juntas: { cabeca, tentaculoDaCorda: tentaculos[0], tentaculoDasCracas: tentaculos[7] } } };
}
registrarBichoPintado('polvo', montar);

// opcoes: { usarCurvatura, materialUnico (silhueta) }. Devolve { modelo, partes }
export const criarModeloDoPolvo = (opcoes = {}) => criarModeloPintado('polvo', opcoes);

// Pose do polvo a cada quadro (valores do mob, mobs.js):
// - tempoVivo / fasePasso / corrida: tentáculos ondulando (anda arrastando);
// - aviso: 0 a 1, levanta os tentáculos e a cabeça incha;
// - soprando: 0 a 1, tentáculos esticados e girando; bafo: 1 quando sai uma gota, e vai a 0: a cabeça murcha num tranco;
// - estaPego: na mão, os tentáculos se juntam num feixe e a cabeça pende (pesoNoOmbro: 1 nas costas, 0 golpeando); tempoAtordoado: tonto, cabeça mole.
export function posarPolvo(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0 }) {
  partes.trocarOlhos(estaPego);
  const tempo = tempoVivo * 3 + fasePasso * 1.2;
  partes.roda.rotation.y = estaPego ? 0 : tempoVivo * VOLTAS_AO_GIRAR * soprando;
  partes.tentaculos.forEach((tentaculo, i) => {
    const onda = Math.sin(tempo + i * 1.1) * (0.12 + 0.25 * corrida) * (1 - soprando);
    // Solto, o tentáculo descansa no chão: não desce mais que ele
    tentaculo.rotation.order = estaPego ? 'YXZ' : 'XYZ'; // no feixe, cada um desce para o lado dele
    tentaculo.rotation.x = estaPego ? FECHAR_O_FEIXE + onda * 0.15 : Math.min((onda - 0.5 * aviso - 0.35 * soprando) * 0.8, 0.02);
    tentaculo.scale.set(1, 1, estaPego ? ESTICAR_O_FEIXE : 1 + 0.35 * soprando);
  });
  const inchado = (1 + (estaPego ? 0.25 : 0.16) * aviso - 0.12 * bafo) * (estaPego ? TAMANHO_DO_SACO : 1);
  partes.cabeca.scale.set(inchado, inchado * (1 + Math.sin(tempo) * 0.04), inchado);
  // Pende e balança nas costas; no golpe (pesoNoOmbro 0), estica e vira a ponta do saco
  partes.cabeca.rotation.x = estaPego ? -(PENDER + Math.sin(tempo) * 0.06) * partes.pesoNoOmbro : -0.15 * corrida + 0.2 * aviso;
  partes.cabeca.rotation.z = tempoAtordoado > 0 ? Math.sin(tempo) * 0.2 : 0;
  partes.corpo.position.y = ALTURA_DA_BASE + (estaPego ? 0 : 0.06 * soprando + Math.abs(Math.sin(tempo)) * 0.02 * corrida);
}
