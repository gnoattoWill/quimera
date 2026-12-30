// Os chefes de yoink! no estilo 4 "Ilustrado": forma simples, pele pintada por conta, sem contorno.
//   const chefe = CHEFES.moreia.criar();  cena.add(chefe.grupo);  chefe.animar(tempo, 'guarda');
// Todos olham para +z, com o chão em y = 0. Poses: 'guarda', 'ataque' e 'tonta'.
import * as THREE from 'three';
import { V, limitar, suave, misturar, mudarCor, sortear, criarTubo, contarTriangulos } from './estilo.js';
import { juntarPecasParadas } from '../juntarPecas.js';
import { Corpo, juntarOlhos, costasEBarriga, celulas, criarPontas, abrirOficina } from './kit.js';
import { criarTamarutaca } from './tamarutaca.js';

const PI = Math.PI;
export const pisca = (tempo, ritmo = 3.6) => suave(0.07, 0, Math.abs((tempo % ritmo) - ritmo / 2)) * 1.1;
// Golpe em ciclo: arma (0 a 1) enquanto prepara, bate (0 a 1) enquanto ataca
const medirGolpe = (tempo, dura = 2.2) => { const c = (tempo % dura) / dura; return { arma: suave(0.05, 0.3, c) * suave(0.5, 0.44, c), bate: suave(0.44, 0.52, c) * suave(0.86, 0.68, c), c }; };
// partes: o que a pose do jogo mexe
const entregar = (grupo, animar, nome, partes = null) => { animar(0); return { grupo, animar, nome, partes, triangulos: contarTriangulos(grupo) }; };
// Mandíbula de baixo: corpo próprio, preso na dobradiça. comp: comprimento; a língua fica em cima
function criarMandibula(o, pai, { comp, larguras, cor, fora, dentes, chave }) {
  const eixo = new THREE.Group(); pai.add(eixo);
  const c = new Corpo(o.material('mandibula' + chave, 256, 128, (u, v) => { const q = costasEBarriga(v), k = [...fora]; mudarCor(k, cor, suave(0.3, 0.45, q)); mudarCor(k, [150, 26, 54], suave(0.62, 0.68, q)); mudarCor(k, [240, 104, 118], suave(0.8, 0.86, q) * suave(0.95, 0.85, u)); return k; }), { larguras, aneis: [[0], [0.2], [0.45], [0.7], [0.9], [1], [1, 0.02]], lados: 10 }); eixo.add(c.grupo);
  c.curvar([V(0, 0, 0), V(0, -0.02 * comp, comp * 0.33), V(0, -0.01 * comp, comp * 0.67), V(0, 0.03 * comp, comp)]);
  const lista = []; for (const lado of [1, -1]) for (let i = 0; i < dentes.n; i++) { const u = misturar(0.25, 0.97, i / (dentes.n - 1)), p = c.ponto(u, PI + lado * misturar(1.15, i === dentes.n - 1 ? 0.7 : 1.05, u)), h = dentes.h * (0.55 + 0.8 * sortear(i + 3, lado + 5)) * (i > dentes.n - 3 ? 1.3 : 1); p.x += lado * 0.02; lista.push([p, V(lado * misturar(0.75, 0.45, u) + 0.2 * (sortear(i, 2) - 0.5), 1, 0.15), h, dentes.r]); /* abertos para fora: não furam o focinho */ } o.por(eixo, criarPontas(lista), o.dente()); return eixo;
}
const dentesDeCima = (o, corpo, { de, ate = 0.99, n, h, r, ang = 0.95 }) => { // presos no beiço de cima; seguem o corpo pela presa mais perto
  const presa = corpo.prender((de + 1) / 2), q = corpo.quadro((de + 1) / 2), volta = (p) => { const d = p.clone().sub(q.p); return V(d.dot(q.x), d.dot(q.n), d.dot(q.t)); }, lista = [];
  for (const lado of [1, -1]) for (let i = 0; i < n; i++) { const u = misturar(de, ate, i / (n - 1)), p = volta(corpo.ponto(u, lado * ang, 0.96)); lista.push([p, V(lado * 0.2 + 0.25 * (sortear(i + 8, 2) - 0.5), -1, 0.12), h * (0.55 + 0.85 * sortear(i, lado + 7)) * (i > n - 3 ? 1.35 : 1), r]); } o.por(presa, criarPontas(lista), o.dente()); return presa; };

// ===================== Moreia (Vulcânica) =====================
// gomosAMais: pontos a mais na espinha, atrás do pescoço (no jogo o corpo é comprido: estica no bote e sobra dentro
// do buraco). comCenario: o buraco de pedra da demonstração. As medidas (u) são as do corpo curto; noCorpo() converte
export const desenharPeleRepetida = (u) => { const volta = -u % 1.24; return u >= 0 ? u : volta > 0.62 ? 1.24 - volta : volta; }; // atrás do u = 0 a pintura do corpo vai e volta
export function criarMoreia(nivel = 4, { gomosAMais = 0, comCenario = true, usarCurvatura = false } = {}) {
  const noCorpo = (u) => (u * 7 + gomosAMais) / (7 + gomosAMais), noDesenho = (u) => (u * (7 + gomosAMais) - gomosAMais) / 7, inicio = -gomosAMais / 7;
  const aneisAMais = []; for (let i = 0; i < gomosAMais * 2; i++) aneisAMais.push([misturar(inicio, 0, i / (gomosAMais * 2))]);
  const o = abrirOficina('moreia', nivel, 0.7, { usarCurvatura }), grupo = new THREE.Group(), AMARELO = [246, 186, 52], CAFE = [92, 46, 26], CREME = [255, 230, 160];
  const pele = o.material('pele', 1024, 256, (u, v) => { const q = costasEBarriga(v), c = [...AMARELO], [d1, d2] = celulas(u * 24, v * 9, 4), perto = suave(0.1, 0.24, d2 - d1) * suave(0.2, 0.36, q); mudarCor(c, [255, 150, 40], suave(0.6, 1, q) * 0.6); mudarCor(c, CAFE, perto * 0.94); mudarCor(c, [150, 82, 34], perto * suave(0.35, 0.1, d1) * 0.55); mudarCor(c, CREME, suave(0.3, 0.2, q)); mudarCor(c, [214, 70, 78], suave(0.2, 0.14, q) * suave(0.76, 0.8, u)); if (q < 0.3) mudarCor(c, [226, 160, 90], suave(0.75, 0.95, Math.abs(((u * 26) % 1) - 0.5) * 2) * suave(0.72, 0.68, u) * 0.6); return c; });
  const corpo = new Corpo(pele, { lados: 12, larguras: [[0, 0.36, 0.42], [0.3, 0.38, 0.46], [0.55, 0.36, 0.42], [0.72, 0.37, 0.4, 0.3], [0.82, 0.33, 0.3, 0.13], [0.93, 0.21, 0.17, 0.07], [1, 0.14, 0.12, 0.05]].map(([u, ...raios]) => [noCorpo(u), ...raios]), lerTextura: (u) => desenharPeleRepetida(noDesenho(u)),
    aneis: [...aneisAMais, [0], [0.12], [0.24], [0.36], [0.46], [0.56], [0.64], [0.7], [0.76], [0.82], [0.88], [0.94], [1], [1, 0.02, 0.02]].map(([u, ...resto]) => [noCorpo(u), ...resto]) }); grupo.add(corpo.grupo);
  const BASE = [V(0, -0.7, 0.05), V(0, -0.02, -0.02), V(0, 0.62, -0.12), V(0, 1.2, -0.2), V(0, 1.7, -0.1), V(0, 2.0, 0.28), V(0, 2.04, 0.82), V(0, 1.96, 1.36)]; for (let i = 0; i < gomosAMais; i++) BASE.unshift(V(0, BASE[0].y - 0.6, 0.05)); corpo.curvar(BASE.map((p) => p.clone()));
  const riscosDaCrista = Math.round(22 * (1 + gomosAMais / 7)); corpo.fita(o.material('crista' + gomosAMais, 256, 32, (u, v) => { const c = [40, 128, 96]; mudarCor(c, [255, 122, 36], suave(0.6, 0.75, v)); mudarCor(c, [20, 74, 66], suave(0.7, 0.9, Math.abs(((u * riscosDaCrista) % 1) - 0.5) * 2) * 0.7); return c; }, {}, { side: THREE.DoubleSide }), { de: noCorpo(inicio) + 0.02, ate: noCorpo(0.7), n: 16 + gomosAMais * 3, alto: (s, i) => (0.26 - 0.07 * (i % 2)) * Math.pow(Math.sin(PI * limitar(s * 0.94 + 0.05)), 0.4), deita: 0.35 });
  dentesDeCima(o, corpo, { de: noCorpo(0.81), ate: noCorpo(0.99), n: 7, h: 0.19, r: 0.03 });
  const dobradica = corpo.prender(noCorpo(0.73)), queixo = criarMandibula(o, dobradica, { chave: '', comp: 0.98, larguras: [[0, 0.3, 0.05, 0.24], [0.4, 0.26, 0.04, 0.17], [0.8, 0.15, 0.03, 0.1], [1, 0.1, 0.03, 0.06]], cor: AMARELO, fora: CREME, dentes: { n: 7, h: 0.15, r: 0.028 } }); queixo.position.set(0, -0.17, -0.02);
  const cara = corpo.prender(noCorpo(0.82)), olhos = [1, -1].map((lado) => { const e = o.olho(cara, { raio: lado > 0 ? 0.13 : 0.115, lado, cores: [[214, 255, 60], [255, 196, 30], [52, 30, 24]], palpebra: CAFE, inclina: 0.55, fecha: 0.2 }); e.g.position.set(lado * 0.23, 0.2, 0.06); e.g.rotation.set(-0.1, lado * 0.75, 0); e.g.userData.raio = lado > 0 ? 0.13 : 0.115; return e; }); // raio: o olho saltado da careta nasce daqui
  const focinho = corpo.prender(noCorpo(0.97)); for (const lado of [1, -1]) o.por(focinho, criarTubo([V(lado * 0.07, 0.08, 0), V(lado * 0.09, 0.17, 0.04), V(lado * 0.1, 0.24, 0.02)], [0.035, 0.028, 0.034], 5), o.lisa([255, 122, 36]));
  corpo.curvar(BASE.map((p) => p.clone())); juntarOlhos(cara, olhos); juntarPecasParadas(focinho, [], { guardar: false }); // peças que não se mexem
  // O buraco na rocha é cenário: no jogo ele já existe
  if (comCenario) { const buraco = new THREE.Group(); buraco.name = 'cenario'; const pedra = new THREE.TorusGeometry(0.78, 0.3, 5, 11).rotateX(PI / 2); { const p = pedra.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.22 * (sortear(Math.round(p.getX(i) * 9), Math.round(p.getZ(i) * 9)) - 0.5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.8 * k + 0.05, p.getZ(i) * k); } pedra.computeVertexNormals(); } o.por(buraco, pedra, o.lisa([92, 70, 84])); const fundo = new THREE.Mesh(new THREE.CircleGeometry(0.75, 18).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a1420 })); fundo.position.y = 0.02; buraco.add(fundo); grupo.add(buraco); }
  return entregar(grupo, (tempo, pose = 'guarda') => { const g = pose === 'ataque' ? medirGolpe(tempo) : { arma: 0, bate: 0 }, tonta = pose === 'tonta' ? 1 : 0;
    corpo.curvar(BASE.map((b, i) => { const w = Math.pow(limitar((i - gomosAMais) / 7), 1.6), p = b.clone(); p.x += w * (0.24 * Math.sin(tempo * 1.5 + i * 0.5) * (1 - g.bate) + tonta * 0.35 * Math.sin(tempo * 2.4)); p.z += w * (0.1 * Math.sin(tempo * 2.1 + i * 0.4) - 0.5 * g.arma + 1.5 * g.bate + tonta * 0.25 * Math.cos(tempo * 2.4)); p.y += w * (0.04 * Math.sin(tempo * 2.6) + 0.22 * g.arma - 0.95 * g.bate - tonta * 0.55) + (i === 7 + gomosAMais ? 0.18 * g.arma - 0.12 * tonta : 0); return p; }));
    queixo.rotation.x = 0.16 + 0.07 * Math.sin(tempo * 2.2) + 0.55 * g.arma + 0.25 * g.bate + 0.3 * tonta; olhos.forEach((e) => e.piscar(pisca(tempo) + 0.55 * tonta)); }, 'Moreia', { corpo, queixo, olhos, oficina: o });
}

const daTamarutaca = (nivel = 4) => { const t = criarTamarutaca(nivel); return { ...t, nome: 'Tamarutaca', animar: (tempo, pose = 'guarda') => t.animar(tempo, { ataque: 'umDois' }[pose] ?? pose) }; };
// vista: centro e tamanho para enquadrar; rosto: onde olhar de perto e que tamanho
export const CHEFES = {
  tamarutaca: { nome: 'Tamarutaca', ilha: 'Tropical', criar: daTamarutaca, vista: [0, 1.15, 0, 3.0, 3.0], rosto: [0, 1.85, 0.5, 1.7], macaco: [-1.5, 0, 1.0] },
  moreia: { nome: 'Moreia', ilha: 'Vulcânica', criar: criarMoreia, vista: [0, 1.2, 0.3, 3.0, 3.1], rosto: [0, 2.0, 0.9, 1.5], macaco: [-1.4, 0, 1.0] },
};
