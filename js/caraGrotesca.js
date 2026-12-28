// A cara grotesca dos mobs (versão 1.2.2, pedido do dono: "tão grotescos quanto os chefes", mas sem dentes).
// Desde a versão 1.2.3 (pedido do dono: "cores planas e poucos detalhes em certos lugares") só a cara tem detalhe: saíram
// cracas, verrugas, bolsas, baba e corda; cada peça tem uma cor só e recebe a luz como o cenário.
// Usa as mesmas peças duras dos chefes (chefesIlustrados/grotesco.js): sobrancelha pesada, olho de fenda e
// beiço. Aqui, porém, tudo de um bicho vira UMA malha só, presa às juntas dele, com UMA pintura: 2 desenhos (as peças e o contorno preto). A forma e a pintura são feitas uma vez por tipo de bicho.
//
// Cada olho tem dois ossos: o vivo e o morto (um X). Na mão do macaquinho, trocarOlhos(true) encolhe um e mostra o outro.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { abrirDetalhes } from './chefesIlustrados/grotesco.js';
import { V, pintar, criarCalota, mudarCor, suave } from './chefesIlustrados/estilo.js';
import { obterMaterialDoContorno, MAPA_DE_SOMBRA_DE_2_TONS } from './personagem.js';

// ===== Valores para ajustar testando =====
const PESO_DA_SOBRANCELHA = 0.6; // 1 = a dos chefes
const TAMANHO_DO_X = 1.25; // vezes o raio do olho
// ========================================
const ESCONDIDO = 0.0001; // escala do osso que não aparece
const PRETO = [18, 10, 20], GARGANTA = [58, 10, 24];
const DUAS_VOLTAS = Math.PI * 2;

// O olho em três cores planas: o fundo, a beira e a fenda, com um pontinho de luz
const criarCorDoOlho = (fundo, beira) => (u, v) => {
  const a = (u - 0.5) / 0.46, b = (v - 0.5) / 0.46, c = [...fundo];
  mudarCor(c, beira, suave(0.82, 0.88, Math.hypot(a, b)));
  mudarCor(c, PRETO, suave(1, 0.85, Math.hypot(a / 0.24, b / 0.62)));
  mudarCor(c, [255, 255, 255], suave(0.19, 0.14, Math.hypot(a + 0.3, b - 0.3)));
  return c;
};

const prontas = new Map(); // nome → a forma, o contorno, os ossos dos olhos, a pintura e os materiais (com e sem curvatura)

// O que a receita de cada bicho usa. "junta": o nome da junta dele (as chaves de "juntas" em porCaraGrotesca)
class Oficina {
  constructor({ escuro, claro, labio, olho }) {
    this.pecas = []; // { osso, forma, contorno: grossura ou 0 }
    this.olhos = []; // { junta, lugar, giro }
    const lisa = (cor) => () => [...cor];
    this.detalhes = abrirDetalhes({
      material: (nome, largura, altura, cor) => { this.pintura = pintar(largura, altura, cor, { R: 0, repeteV: true }); },
      dente: () => null,
      por: (pai, forma) => this.guardar(typeof pai === 'string' ? pai : pai.parent.userData.osso, forma),
    }, {
      sobrancelha: lisa(escuro), gengiva: lisa(labio), olho: criarCorDoOlho(olho, escuro), globo: lisa(escuro), palpebra: lisa(escuro),
      morto: lisa(claro), preto: lisa(PRETO), garganta: lisa(GARGANTA),
    });
  }

  guardar(osso, forma) { const peca = { osso, forma, contorno: 0 }; this.pecas.push(peca); return peca; }

  // Dá o contorno preto a uma peça
  contornar(peca, grossura) { peca.contorno = grossura; return peca; }

  // lugar e giro: na junta; o olho olha para +z. lado: 1 ou -1.
  olho(junta, { lugar, giro = [0, 0, 0], raio, lado, inclina = 0.55, fecha = 0.35, peso = 1 }) {
    const { detalhes } = this;
    const vivo = 'olho' + this.olhos.length, morto = vivo + 'morto';
    this.olhos.push({ vivo, morto, junta, lugar, giro });
    const globo = new THREE.SphereGeometry(raio, 8, 6).scale(1, 1, 0.9);
    const palpebra = new THREE.SphereGeometry(raio * 1.14, 8, 3, 0, DUAS_VOLTAS, 0, Math.PI * 0.42);
    palpebra.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(fecha, 0, lado * inclina)));
    this.contornar(detalhes.por(vivo, globo, 'globo'), raio * 0.16);
    detalhes.por(vivo, criarCalota(raio, raio, raio * 0.92 + 0.004), 'olho');
    detalhes.por(vivo, palpebra, 'palpebra');
    const doOlho = new THREE.Group();
    doOlho.userData.osso = vivo;
    this.contornar(detalhes.sobrancelha(doOlho, lado, raio, { peso: peso * PESO_DA_SOBRANCELHA }), 0.007);
    this.contornar(detalhes.por(morto, new THREE.SphereGeometry(raio * TAMANHO_DO_X, 8, 5).scale(1, 1, 0.66), 'morto'), raio * 0.16);
    const doX = raio * TAMANHO_DO_X;
    for (const torto of [0.785, -0.785]) detalhes.por(morto, new THREE.BoxGeometry(doX * 1.75, doX * 0.44, doX * 0.3).rotateZ(torto).translate(0, 0, doX * 0.66), 'preto');
  }

  // Boca rasgada de um lado ao outro da cara, com os beiços grossos. rx, rz: a grossura da cabeça ali; cy, cz: o meio
  boca(junta, { rx, rz, cy, cz, abertura, abre, sorriso, torto, labio }) {
    const COLUNAS = 10, posicoes = [], uvs = [], triangulos = [];
    const ponto = (a, beira, fora) => V(rx * fora * Math.sin(a * abertura), cy + sorriso * a * a + torto * a * abre + beira * abre * Math.max(0, Math.cos(a * Math.PI / 2)) ** 0.6, cz + rz * fora * Math.cos(a * abertura));
    for (let i = 0; i <= COLUNAS; i++) {
      for (const beira of [-1, 1]) { const p = ponto((i / COLUNAS) * 2 - 1, beira, 1.015); posicoes.push(p.x, p.y, p.z); uvs.push(0.5, 0.5); }
      if (i < COLUNAS) { const a = i * 2; triangulos.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const fundo = new THREE.BufferGeometry();
    fundo.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
    fundo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    fundo.setIndex(triangulos);
    fundo.computeVertexNormals();
    this.detalhes.por(junta, fundo, 'garganta');
    for (const beira of [-1, 1]) {
      const pontos = [], raios = [];
      for (let i = 0; i <= 7; i++) { const a = (i / 7) * 2 - 1; pontos.push(ponto(a, beira, 1.03)); raios.push(labio * (0.55 + 0.6 * Math.cos(a * 1.4))); }
      this.contornar(this.detalhes.tubo(junta, 'gengiva', pontos, raios, 5), 0.006);
    }
  }
}

// Todas as peças numa forma só, cada ponto preso ao osso dele. ehContorno: as peças que têm contorno, infladas
function juntarPecas(pecas, nomesDosOssos, ehContorno) {
  const listas = { position: [], normal: [], uv: [], skinIndex: [], skinWeight: [] }, triangulos = [];
  for (const { osso, forma, contorno } of pecas) {
    if (ehContorno && !contorno) continue;
    const { position, normal, uv } = forma.attributes, inflar = ehContorno ? contorno : 0, primeiro = listas.position.length / 3;
    for (let i = 0; i < position.count; i++) {
      listas.position.push(position.getX(i) + normal.getX(i) * inflar, position.getY(i) + normal.getY(i) * inflar, position.getZ(i) + normal.getZ(i) * inflar);
      listas.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      listas.uv.push(uv.getX(i), uv.getY(i));
      listas.skinIndex.push(nomesDosOssos.indexOf(osso), 0, 0, 0);
      listas.skinWeight.push(1, 0, 0, 0);
    }
    for (let i = 0; i < forma.index.count; i++) triangulos.push(primeiro + forma.index.getX(i));
  }
  const geometria = new THREE.BufferGeometry();
  for (const [nome, tamanho] of [['position', 3], ['normal', 3], ['uv', 2], ['skinWeight', 4]]) geometria.setAttribute(nome, new THREE.Float32BufferAttribute(listas[nome], tamanho));
  geometria.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(listas.skinIndex, 4));
  geometria.setIndex(triangulos);
  return geometria;
}

function obterPronta(nome, nomesDasJuntas, { cores, montar }) {
  if (!prontas.has(nome)) {
    const oficina = new Oficina(cores);
    montar(oficina);
    const { olhos, pecas, pintura } = oficina, ossos = [...nomesDasJuntas, ...olhos.flatMap(({ vivo, morto }) => [vivo, morto])];
    prontas.set(nome, { forma: juntarPecas(pecas, ossos, false), contorno: juntarPecas(pecas, ossos, true), olhos, pintura, materiais: {} });
  }
  return prontas.get(nome);
}

// Põe a cara num bicho. modelo: onde as malhas entram; juntas: { nome: junta }; receita: { cores, montar(oficina) };
// opcoes: as do modelo. Devolve trocarOlhos(estaMorto): true = um X no lugar de cada olho
export function porCaraGrotesca(nome, modelo, juntas, receita, opcoes = {}) {
  const pronta = obterPronta(nome, Object.keys(juntas), receita), usarCurvatura = Boolean(opcoes.usarCurvatura);
  if (!pronta.materiais[usarCurvatura]) {
    const material = new THREE.MeshToonMaterial({ map: pronta.pintura.cor, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, side: THREE.DoubleSide });
    pronta.materiais[usarCurvatura] = usarCurvatura ? aplicarCurvaturaDoMundo(material) : material;
  }
  const pares = pronta.olhos.map(({ junta, lugar, giro }) => [1, ESCONDIDO].map((tamanho) => {
    const osso = new THREE.Bone();
    osso.position.set(...lugar);
    osso.rotation.set(...giro);
    osso.scale.setScalar(tamanho);
    juntas[junta].add(osso);
    return osso;
  }));
  const ossos = [...Object.values(juntas), ...pares.flat()];
  // Cada peça foi feita no lugar da junta dela: por isso as matrizes de partida são neutras
  const esqueleto = new THREE.Skeleton(ossos, ossos.map(() => new THREE.Matrix4()));
  const porMalha = (geometria, material, ehContorno) => {
    const malha = new THREE.SkinnedMesh(geometria, material);
    malha.userData.ehContorno = ehContorno;
    malha.frustumCulled = false; // o mundo curvo tira a peça do lugar que a câmera espera
    modelo.add(malha);
    malha.bind(esqueleto, new THREE.Matrix4());
  };
  porMalha(pronta.forma, opcoes.materialUnico ?? pronta.materiais[usarCurvatura], false);
  if (!opcoes.materialUnico) porMalha(pronta.contorno, obterMaterialDoContorno(opcoes), true);
  let estavaMorto = false;
  return function trocarOlhos(estaMorto) {
    if (estaMorto === estavaMorto) return;
    estavaMorto = estaMorto;
    for (const [vivo, morto] of pares) { vivo.scale.setScalar(estaMorto ? ESCONDIDO : 1); morto.scale.setScalar(estaMorto ? 1 : ESCONDIDO); }
  };
}
