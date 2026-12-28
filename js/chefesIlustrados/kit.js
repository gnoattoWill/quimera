// Peças que todos os chefes usam: corpo que se curva, dentes, olho bravo, mandíbula, nadadeira.
import * as THREE from 'three';
import { NIVEIS, DUAS_VOLTAS, V, limitar, suave, misturar, mudarCor, sortear, pintar, criarMaterial, criarPlaca, criarCalota } from './estilo.js';
import { juntarPecasParadas } from '../juntarPecas.js';

// Reaproveitados a cada quadro
const PASSO_DA_TANGENTE = 0.0001;
const quadroAgora = { p: V(0, 0, 0), t: V(0, 0, 0), n: V(0, 0, 0), x: V(0, 0, 0) };
const pontoDeAntes = V(0, 0, 0), pontoDaPele = V(0, 0, 0), giroDaPresa = new THREE.Matrix4();

// Um tubo grosso ao longo de uma espinha (de trás para a frente) que pode se curvar a cada quadro.
// larguras: [u, meia largura, altura para cima, altura para baixo]; u: 0 = cauda, 1 = focinho.
// lerTextura: que pedaço (u) da pintura cada anel usa; um corpo mais comprido repete a pintura.
// aneis: [u, folga, recuo]: recuo negativo volta para dentro (serve para abrir uma boca).
// Na textura, u anda ao longo do corpo e v em volta: 0 barriga, 0.5 costas.
export class Corpo {
  constructor(material, { larguras, aneis, lados = 12, lado = V(1, 0, 0), empurra = null, lerTextura = (u) => u }) {
    Object.assign(this, { larguras, aneis, lados, lado, empurra, abre: 1, fitas: [], presas: [] });
    const n = aneis.length * (lados + 1), uv = [], indices = [];
    for (const [u] of aneis) for (let j = 0; j <= lados; j++) uv.push(lerTextura(u), j / lados);
    for (let i = 0; i < aneis.length - 1; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; indices.push(a, b, a + 1, b, b + 1, a + 1); }
    this.forma = new THREE.BufferGeometry(); this.forma.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.forma.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); this.forma.setIndex(indices);
    this.peca = new THREE.Mesh(this.forma, material); this.peca.castShadow = true; this.peca.frustumCulled = false; this.grupo = new THREE.Group(); this.grupo.add(this.peca);
  }
  medir(u, k) { const L = this.larguras; let i = 0; while (i < L.length - 2 && u > L[i + 1][0]) i++; const p = suave(L[i][0], L[i + 1][0], u); return misturar(L[i][k] ?? L[i][2], L[i + 1][k] ?? L[i + 1][2], p); }
  quadro(u) { const p = this.curva.getPoint(limitar(u)), t = this.curva.getTangent(limitar(u)), n = V(0, 0, 0).crossVectors(t, this.lado).normalize(), x = V(0, 0, 0).crossVectors(n, t); return { p, t, n, x }; }
  ponto(u, ang, folga = 1, q = this.quadro(u)) { // ang: 0 barriga, PI costas, PI/2 lado -x
    const c = Math.cos(ang), rx = this.medir(u, 1) * folga, ry = this.medir(u, c > 0 ? 3 : 2) * folga; return q.p.clone().addScaledVector(q.x, -Math.sin(ang) * rx).addScaledVector(q.n, -c * ry); }
  // Preenche quadroAgora (ponto do meio, frente, costas e lado) sem criar nada: roda a cada quadro do jogo
  medirQuadro(u) {
    const { p, t, n, x } = quadroAgora, daqui = limitar(u - PASSO_DA_TANGENTE), ateAli = limitar(u + PASSO_DA_TANGENTE);
    this.curva.getPoint(limitar(u), p); this.curva.getPoint(daqui, pontoDeAntes); this.curva.getPoint(ateAli, t); t.sub(pontoDeAntes).normalize();
    n.crossVectors(t, this.lado).normalize(); x.crossVectors(n, t); return quadroAgora;
  }
  // Escreve em "destino" o ponto da pele no ângulo pedido, a partir do quadro já medido
  medirPonto(u, angulo, folga, q, destino) {
    const cosseno = Math.cos(angulo), raioX = this.medir(u, 1) * folga, raioY = this.medir(u, cosseno > 0 ? 3 : 2) * folga;
    return destino.copy(q.p).addScaledVector(q.x, -Math.sin(angulo) * raioX).addScaledVector(q.n, -cosseno * raioY);
  }
  curvar(pontos) {
    if (this.curva) this.curva.points = pontos; else this.curva = new THREE.CatmullRomCurve3(pontos);
    const posicoes = this.forma.attributes.position, lados = this.lados; let indice = 0;
    for (const [u, folga = 1, recuo = 0] of this.aneis) {
      const q = this.medirQuadro(u);
      for (let j = 0; j <= lados; j++) {
        const angulo = (j / lados) * DUAS_VOLTAS, empurrao = recuo + (this.empurra ? this.empurra(u, angulo, this.abre) : 0);
        this.medirPonto(u, angulo, folga, q, pontoDaPele); if (empurrao) pontoDaPele.addScaledVector(q.t, empurrao);
        posicoes.setXYZ(indice++, pontoDaPele.x, pontoDaPele.y, pontoDaPele.z);
      }
    }
    posicoes.needsUpdate = true; this.forma.computeVertexNormals();
    // Costura da barriga: o primeiro e o último ponto de cada anel usam a mesma normal
    const normais = this.forma.attributes.normal;
    for (let i = 0; i < this.aneis.length; i++) { const a = i * (lados + 1), b = a + lados, x = normais.getX(a) + normais.getX(b), y = normais.getY(a) + normais.getY(b), z = normais.getZ(a) + normais.getZ(b), m = 1 / (Math.hypot(x, y, z) || 1); normais.setXYZ(a, x * m, y * m, z * m); normais.setXYZ(b, x * m, y * m, z * m); }
    for (const fita of this.fitas) {
      const p = fita.peca.geometry.attributes.position;
      for (let i = 0; i <= fita.n; i++) {
        const s = i / fita.n, u = misturar(fita.de, fita.ate, s), q = this.medirQuadro(u), altura = fita.alto(s, i);
        this.medirPonto(u, fita.ang, 0.97, q, pontoDaPele); p.setXYZ(i * 2, pontoDaPele.x, pontoDaPele.y, pontoDaPele.z);
        pontoDaPele.addScaledVector(q.n, -Math.cos(fita.ang) * altura).addScaledVector(q.x, -Math.sin(fita.ang) * altura).addScaledVector(q.t, -altura * fita.deita); p.setXYZ(i * 2 + 1, pontoDaPele.x, pontoDaPele.y, pontoDaPele.z);
      }
      p.needsUpdate = true; fita.peca.geometry.computeVertexNormals();
    }
    for (const { grupo, u } of this.presas) { const q = this.medirQuadro(u); grupo.position.copy(q.p); grupo.quaternion.setFromRotationMatrix(giroDaPresa.makeBasis(q.x, q.n, q.t)); }
  }
  prender(u) { const grupo = new THREE.Group(); this.grupo.add(grupo); this.presas.push({ grupo, u }); return grupo; } // grupo que acompanha o corpo: x lado, y costas, z frente
  fita(material, { de, ate, n, alto, ang = Math.PI, deita = 0.4 }) { // crista ou barbatana que acompanha o corpo
    const uv = [], indices = []; for (let i = 0; i <= n; i++) { uv.push(i / n, 0, i / n, 1); if (i < n) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); const peca = new THREE.Mesh(g, material); peca.castShadow = true; peca.frustumCulled = false; this.grupo.add(peca); this.fitas.push({ peca, de, ate, n, alto, ang, deita });
  }
}
export const costasEBarriga = (v) => 1 - Math.abs(v - 0.5) * 2; // 0 na barriga, 1 nas costas
// Os centros das 9 células vizinhas ficam guardados: o ponto seguinte da pintura quase sempre usa os mesmos (versão 1.0.68)
const centrosPerto = new Float64Array(27); // x, y e sorteio de cada um
let celulaGuardadaX = NaN, celulaGuardadaY = NaN, sementeGuardada = NaN;
function guardarCentrosPerto(i, j, semente) {
  let k = 0;
  for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) {
    const r = sortear(i + m + semente, j + n);
    centrosPerto[k++] = i + m + 0.15 + 0.7 * r; centrosPerto[k++] = j + n + 0.15 + 0.7 * sortear(j + n, i + m + semente + 9); centrosPerto[k++] = r;
  }
  celulaGuardadaX = i; celulaGuardadaY = j; sementeGuardada = semente;
}
export function celulas(a, b, semente = 0) { // manchas em mosaico: distância até o centro mais perto e até o segundo
  const i = Math.floor(a), j = Math.floor(b);
  if (i !== celulaGuardadaX || j !== celulaGuardadaY || semente !== sementeGuardada) guardarCentrosPerto(i, j, semente);
  let perto1 = 81, perto2 = 81, s = 0; // distâncias ao quadrado: a raiz só no fim
  for (let k = 0; k < 27; k += 3) {
    const dx = a - centrosPerto[k], dy = b - centrosPerto[k + 1], d = dx * dx + dy * dy;
    if (d < perto1) { perto2 = perto1; perto1 = d; s = centrosPerto[k + 2]; } else if (d < perto2) perto2 = d;
  }
  return [Math.sqrt(perto1), Math.sqrt(perto2), s];
}

// Dentes e espinhos: pirâmides de 4 lados numa peça só. lista: [ponto, direção, altura, grossura]
export function criarPontas(lista) {
  const pos = [], uv = [], indices = [], X = V(0, 0, 0), Y = V(0, 0, 0); for (const [p, dir, h, r] of lista) { const d = dir.clone().normalize(); X.crossVectors(Math.abs(d.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0), d).normalize(); Y.crossVectors(d, X); const k = pos.length / 3;
    for (let j = 0; j <= 4; j++) { const a = (j / 4) * DUAS_VOLTAS, q = p.clone().addScaledVector(X, Math.cos(a) * r).addScaledVector(Y, Math.sin(a) * r); pos.push(q.x, q.y, q.z); uv.push(0, j / 4); } for (let j = 0; j < 4; j++) { const q = p.clone().addScaledVector(d, h); pos.push(q.x, q.y, q.z); uv.push(1, (j + 0.5) / 4); indices.push(k + j, k + j + 1, k + 5 + j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals(); return g;
}

// A pintura do olho bravo, de pupila em fenda. cores: [no meio, na beira, escuro]. Os mobs também a usam (caraGrotesca.js)
export const corDoOlho = (cores, { fenda, alturaDaFenda = 0.64, realismo }) => (u, v) => { const a = (u - 0.5) / 0.46, b = (v - 0.5) / 0.46, r = Math.hypot(a, b), c = [...cores[0]]; mudarCor(c, cores[1], suave(0.35, 0.8, r)); const fio = 1 + realismo * (sortear(Math.floor(Math.atan2(b, a) * 30), 3) - 0.5) * 0.6; for (let i = 0; i < 3; i++) c[i] *= fio; mudarCor(c, cores[2], suave(0.8, 0.87, r)); const f = Math.hypot(a / fenda, b / alturaDaFenda); mudarCor(c, cores[2], suave(1.5, 1.15, f) * 0.8); mudarCor(c, [12, 6, 16], suave(1, 0.85, f)); mudarCor(c, [255, 255, 255], suave(0.17, 0.12, Math.hypot(a + 0.3, b - 0.3))); return c; };

// Guarda as pinturas de cada chefe e nível, e facilita montar as peças
const guardadas = new Map();
// Peças iguais do mesmo modelo dividem o material: só assim dá para juntá-las (juntarPecas.js)
// usarCurvatura: ver estilo.js
export function abrirOficina(chefe, nivel, molhado = 0.7, { usarCurvatura = false } = {}) {
  const materiais = new Map(), obterMaterial = (chaveDaPintura, extra, criarPintura) => {
    const chaveDoMaterial = chaveDaPintura + JSON.stringify(extra);
    if (!materiais.has(chaveDoMaterial)) materiais.set(chaveDoMaterial, criarMaterial(criarPintura(), R, { molhado, usarCurvatura, ...extra }));
    return materiais.get(chaveDoMaterial);
  };
  const { R, nome } = NIVEIS[nivel - 1], chave = chefe + nivel; if (!guardadas.has(chave)) guardadas.set(chave, new Map()); const minhas = guardadas.get(chave), guardar = (k, fazer) => { if (!minhas.has(k)) minhas.set(k, fazer()); return minhas.get(k); };
  const o = { R, nome, usarCurvatura, m: misturar(0.02, 0.12, R),
    material: (k, W, H, cor, opcoes = {}, extra = {}) => obterMaterial(k, extra, () => guardar(k, () => pintar(W, H, cor, { R, repeteV: true, ...opcoes }))),
    lisa: (c, extra = {}) => obterMaterial('' + c, extra, () => guardar('' + c, () => pintar(32, 32, () => c, { R, repeteV: true }))),
    por: (pai, forma, material) => { const p = new THREE.Mesh(forma, material); p.castShadow = true; pai.add(p); return p; },
    dente: () => o.material('dente', 32, 32, (u) => { const c = [226, 184, 112]; mudarCor(c, [255, 248, 222], suave(0.05, 0.45, u)); return c; }, {}, { brilhaNoEscuro: true }),
    // Olho bravo: olha para +z do grupo devolvido. inclina: o quanto a pálpebra cai para o meio da cara
    olho: (pai, { raio, lado, cores = [[255, 214, 44], [255, 120, 20], [70, 26, 60]], palpebra, inclina = 0.5, fecha = 0.1, fenda = 0.17, alturaDaFenda = 0.64, ehPequeno = false }) => {
      const g = new THREE.Group(); pai.add(g); const pinta = o.material('olho' + cores + fenda + alturaDaFenda, 128, 128, corDoOlho(cores, { fenda, alturaDaFenda, realismo: R }), { tipo: 'liso' }, { molhado: 1, luz: 0.36 });
      const bola = o.por(g, new THREE.SphereGeometry(raio, ehPequeno ? 6 : 9, ehPequeno ? 4 : 6), o.lisa(cores[2])); bola.scale.z = 0.9; o.por(g, criarCalota(raio, raio, raio * 0.92 + 0.004), pinta);
      const p = o.por(g, new THREE.SphereGeometry(raio * 1.14, ehPequeno ? 6 : 9, ehPequeno ? 2 : 4, 0, DUAS_VOLTAS, 0, Math.PI * 0.42), o.lisa(palpebra, { side: THREE.DoubleSide })); p.rotation.set(fecha, 0, lado * inclina); return { g, palpebra: p, fecha, lado, piscar(q) { p.rotation.x = fecha + q; } }; },
  }; return o;
}
// Dentes da beira da boca, cada um no seu grupo: quando a boca abre e fecha, eles sobem e descem com o beiço sem esticar
// lista: a mesma de criarPontas. moverDentes(altura): 1 = a boca como foi desenhada
export function criarDentesDaBeira(o, pai, lista) {
  const dentes = lista.map(([lugar, ...resto]) => { const g = new THREE.Group(); g.position.copy(lugar); pai.add(g); o.por(g, criarPontas([[V(0, 0, 0), ...resto]]), o.dente()); return { g, y: lugar.y }; });
  return (altura) => { for (const { g, y } of dentes) g.position.y = y * altura; };
}
// Os globos dos olhos não se mexem (só as pálpebras): saem do grupo de cada olho para o da cara e viram uma peça só
export function juntarOlhos(cara, olhos) {
  cara.updateWorldMatrix(true, true);
  for (const { g, palpebra } of olhos) for (const peca of [...g.children]) if (peca !== palpebra) cara.attach(peca);
  juntarPecasParadas(cara, [], { guardar: false });
}
// Peças duras que se mexem separadas (dentes, espinhos, patas, pálpebras) e têm a mesma pintura viram UMA malha com
// esqueleto: cada peça antiga vira um osso, que a pose continua mexendo do mesmo jeito, e a placa de vídeo faz a conta.
// O chefe passa a custar um desenho por pintura, e não um por peça. Não entram: os corpos que se curvam
// (frustumCulled falso), peças transparentes e as que estão dentro de "ficamDeFora" (acendem e apagam)
const FORMA_VAZIA = new THREE.BufferGeometry(); FORMA_VAZIA.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
export function juntarPecasQueMexem(raiz, ficamDeFora = []) {
  const porMaterial = new Map(), separar = (objeto) => {
    if (ficamDeFora.includes(objeto)) return;
    if (objeto.isMesh && objeto.frustumCulled && !objeto.material.transparent) { if (!porMaterial.has(objeto.material)) porMaterial.set(objeto.material, []); porMaterial.get(objeto.material).push(objeto); }
    objeto.children.forEach(separar);
  };
  separar(raiz);
  for (const [material, pecas] of porMaterial) {
    if (pecas.length < 2) continue;
    const posicoes = [], normais = [], uvs = [], indices = [], ossos = [], pesos = [];
    pecas.forEach((peca, osso) => {
      const { attributes: { position, normal, uv }, index } = peca.geometry, primeiro = posicoes.length / 3;
      for (let i = 0; i < position.count; i++) { posicoes.push(position.getX(i), position.getY(i), position.getZ(i)); normais.push(normal.getX(i), normal.getY(i), normal.getZ(i)); uvs.push(uv.getX(i), uv.getY(i)); ossos.push(osso, 0, 0, 0); pesos.push(1, 0, 0, 0); }
      for (let i = 0; i < (index ? index.count : position.count); i++) indices.push(primeiro + (index ? index.getX(i) : i));
      peca.geometry = FORMA_VAZIA; peca.visible = false; // continua no lugar dela, agora como osso
    });
    const forma = new THREE.BufferGeometry(), porNumeros = (nome, lista, tamanho) => forma.setAttribute(nome, new THREE.Float32BufferAttribute(lista, tamanho));
    porNumeros('position', posicoes, 3); porNumeros('normal', normais, 3); porNumeros('uv', uvs, 2); porNumeros('skinWeight', pesos, 4); forma.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ossos, 4)); forma.setIndex(indices);
    const malha = new THREE.SkinnedMesh(forma, material); malha.frustumCulled = false; malha.castShadow = true;
    malha.bind(new THREE.Skeleton(pecas, pecas.map(() => new THREE.Matrix4())), new THREE.Matrix4()); raiz.add(malha);
  }
}
// Uma junta vazia: a conta da pose do jogo gira a junta, e o modelo ilustrado lê o giro dela
export function criarJuntaVazia(pai, x = 0, y = 0, z = 0) { const junta = new THREE.Group(); junta.position.set(x, y, z); pai?.add(junta); return junta; }
// O chefe saiu da ilha: apaga as formas e as texturas dele da memória da placa de vídeo. As pinturas prontas ficam na
// memória comum, e o three.js manda tudo de novo sozinho quando ele volta a aparecer: não pinta outra vez no meio do jogo
export function tirarDaPlacaDeVideo(modelo) {
  modelo.traverse((peca) => {
    if (!peca.isMesh) return;
    peca.geometry.dispose();
    peca.skeleton?.dispose();
    for (const nome of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) peca.material[nome]?.dispose();
  });
}
export const pintarNadadeira = (dentro, raio, ponta, raios, corte = 0.12) => (u, v) => { const p = u * raios, f = Math.abs(p - Math.floor(p) - 0.5) * 2, c = [...dentro]; mudarCor(c, raio, suave(0.55, 0.9, f)); mudarCor(c, ponta, suave(0.55, 0.95, v)); return [...c, v > 1 - corte * (1 - f) - 0.01 ? 0 : 255]; };
export { criarPlaca };
