// O que os golpes do Kraken desenham no convés (versão 1.2.8): marcas, faixas, barris, tábuas voando, os raios dos olhos, o
// risco que explode e as ondas. É um "lápis": a cada quadro começa em branco, e o golpe chama barril(...), onda(...) etc. para
// cada coisa que existe naquele instante. Assim cada golpe é só uma conta do tempo, sem objetos para criar, mover e guardar.
// Desempenho: cada desenho é uma InstancedMesh (a placa desenha todos os iguais de uma vez), criada uma vez só.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { aplicarCurvaturaDoMundo, criarMaterialDeMancha } from './curvatura.js';
import { BIOMA_DO_CEMITERIO } from './biomas.js';

export const COMPRIMENTO_DA_ONDA = 8; // metros: cada parede d'água, de um lado do vão
export const ALTURA_DA_ONDA = 3.1;
const RAIO_DO_OLHO = 1.1; // metros: a luz sai da frente dele

const { madeira, madeiraEscura, ferro } = BIOMA_DO_CEMITERIO.paleta;
const matriz = new THREE.Matrix4();
const lugar = new THREE.Vector3();
const tamanho = new THREE.Vector3();
const angulos = new THREE.Euler(0, 0, 0, 'YXZ');
const giro = new THREE.Quaternion();
const cor = new THREE.Color();
const deBaixo = new THREE.Vector3(), deCima = new THREE.Vector3(), PARA_CIMA = new THREE.Vector3(0, 1, 0);

export function criarEfeitosDoKraken(cena, opcoes) {
  const grupo = new THREE.Group(); // o zero é o meio da arena
  cena.add(grupo);
  const todas = [];
  const criarMalha = (geometria, material, quantidade, ordem = 0) => {
    const malha = new THREE.InstancedMesh(geometria, material, quantidade);
    malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malha.frustumCulled = false; // a curvatura mexe nos pontos
    malha.renderOrder = ordem;
    malha.count = 0;
    malha.visible = false;
    grupo.add(malha);
    todas.push(malha);
    return malha;
  };
  const comCores = (malha) => {
    malha.setColorAt(0, cor.set(0xffffff)); // cria a lista de cores antes do primeiro desenho
    return malha;
  };
  // Várias peças num bando só: montar(grupo) põe cada uma, com o contorno
  const criarBando = (montar, quantidade) => {
    const modelo = new THREE.Group();
    montar(modelo);
    return modelo.children.map((peca) => criarMalha(peca.position.lengthSq() > 0 ? peca.geometry.clone().translate(...peca.position.toArray()) : peca.geometry, peca.material, quantidade));
  };
  const obterLuz = (corDaLuz) => aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: corDaLuz, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false }));

  const plano = new THREE.PlaneGeometry(1, 1, 1, 6).rotateX(-Math.PI / 2);
  const discos = comCores(criarMalha(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), criarMaterialDeMancha(0xffffff, 0.42), 12, 1));
  const aneis = comCores(criarMalha(new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), criarMaterialDeMancha(0xffffff, 0.95), 24, 2));
  const fundos = comCores(criarMalha(plano, criarMaterialDeMancha(0xffffff, 0.3), 12, 1));
  const linhas = comCores(criarMalha(plano, criarMaterialDeMancha(0xffffff, 0.92), 120, 2));
  const raios = [0xf0a828, 0xffffff].map((qual, i) => criarMalha(new THREE.CylinderGeometry(1, 1, 1, 7, 8, true).translate(0, 0.5, 0), obterLuz(qual), 2, 3 + i));
  const clarao = criarMalha(new THREE.SphereGeometry(1, 12, 8), obterLuz(0xffe8a0), 4, 5);
  const cristais = criarBando((modelo) => adicionarPecaComContorno(modelo, 'kraken-cristal', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(5, 0.16, 0.16), luz: 0.8 }, { y: 0.45, pontos: anelRedondo(5, 0.2, 0.2) }, { y: 1, pontos: anelRedondo(5, 0.02, 0.02), luz: 1.3 },
  ]), obterMaterial(0xffc838, opcoes, { brilho: 0x8a5a08 }), opcoes, CONTORNO_DOS_DETALHES), 90);
  const barris = criarBando((modelo) => {
    adicionarPecaComContorno(modelo, 'kraken-barril', () => criarPecaPorAneis([
      { y: -0.65, pontos: anelRedondo(9, 0.42, 0.42), luz: 0.85 }, { y: 0, pontos: anelRedondo(9, 0.58, 0.58) }, { y: 0.65, pontos: anelRedondo(9, 0.42, 0.42), luz: 1.15 },
    ]), obterMaterial(madeira, opcoes), opcoes, CONTORNO_DO_CORPO);
    for (const altura of [-0.34, 0.34]) {
      adicionarPecaComContorno(modelo, 'kraken-arco', () => criarPecaPorAneis([{ y: -0.07, pontos: anelRedondo(9, 0.55, 0.55) }, { y: 0.07, pontos: anelRedondo(9, 0.55, 0.55) }]), obterMaterial(ferro, opcoes), opcoes, 0, 0, altura, 0);
    }
  }, 9);
  const tabuas = criarBando((modelo) => adicionarPecaComContorno(modelo, 'kraken-tabua', () => criarTuboPorCaminho([[-0.75, 0, 0, 0.13], [0, 0.03, 0, 0.15], [0.75, 0, 0, 0.1]], { lados: 4, lado: [0, 0, 1] }), obterMaterial(madeiraEscura, opcoes), opcoes, CONTORNO_DOS_DETALHES), 54);
  // A parede d'água anda para +z, com a crista enrolada na frente
  const ondas = criarBando((modelo) => {
    const criarParede = () => {
      const perfil = [[-1.7, -1.2], [-1.2, 0.9], [-0.7, 2.1], [-0.1, 2.9], [0.5, 3.1], [1, 2.8], [1.15, 2.3], [0.75, 2.35], [0.4, 1.8], [0.3, 0.9], [0.6, -0.2], [0.9, -1.2]];
      return new THREE.ExtrudeGeometry(new THREE.Shape(perfil.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: COMPRIMENTO_DA_ONDA, bevelEnabled: false }).translate(0, 0, -COMPRIMENTO_DA_ONDA / 2).rotateY(Math.PI / 2);
    };
    const criarEspuma = (z, y, raio) => () => criarTuboPorCaminho(Array.from({ length: 17 }, (_, i) => {
      const nasPontas = i === 0 || i === 16 ? 0.5 : 1;
      return [(i / 16 - 0.5) * COMPRIMENTO_DA_ONDA, y + (i % 3) * 0.08, z + (i % 2) * 0.12, raio * nasPontas * (0.85 + (i % 2) * 0.35)];
    }), { lados: 6, lado: [0, 0, 1] });
    adicionarPecaComContorno(modelo, 'kraken-onda', criarParede, obterMaterial(0x3f9aa6, opcoes, { brilho: 0x0c2e38 }), opcoes, 0.07);
    const espuma = obterMaterial(0xf4fbf4, opcoes, { brilho: 0x445a58 });
    adicionarPecaComContorno(modelo, 'kraken-crista', criarEspuma(1, 2.72, 0.3), espuma, opcoes, 0.05);
    adicionarPecaComContorno(modelo, 'kraken-pe', criarEspuma(0.75, 0.05, 0.3), espuma, opcoes, 0.05);
  }, 6);

  function por(malha, corDele) {
    const indice = malha.count;
    if (indice >= malha.instanceMatrix.count) return;
    malha.setMatrixAt(indice, matriz);
    if (corDele !== undefined) malha.setColorAt(indice, cor.set(corDele));
    malha.count = indice + 1;
    malha.visible = true;
    malha.instanceMatrix.needsUpdate = true;
    if (corDele !== undefined) malha.instanceColor.needsUpdate = true;
  }
  const compor = (x, y, z, tamanhoX, tamanhoY = tamanhoX, tamanhoZ = tamanhoX, giroX = 0, giroY = 0, giroZ = 0) => {
    matriz.compose(lugar.set(x, y, z), giro.setFromEuler(angulos.set(giroX, giroY, giroZ)), tamanho.set(tamanhoX, tamanhoY, tamanhoZ));
  };
  const porBando = (bando) => { for (const malha of bando) por(malha); };
  const porTira = (malha, x, z, ateX, ateZ, largura, altura, corDela) => {
    compor((x + ateX) / 2, altura, (z + ateZ) / 2, largura, 1, Math.hypot(ateX - x, ateZ - z), 0, Math.atan2(ateX - x, ateZ - z));
    por(malha, corDela);
  };

  const desenho = {
    grupo,
    // No começo de cada quadro: some tudo o que ninguém desenhar de novo
    limpar() {
      for (const malha of todas) {
        malha.count = 0;
        malha.visible = false;
      }
    },
    tirarDaPlaca() {
      for (const malha of todas) malha.geometry.dispose();
    },
    disco(x, z, raio, corDele) { compor(x, 0.07, z, raio); por(discos, corDele); },
    anel(x, z, raio, corDele) { compor(x, 0.09, z, raio); por(aneis, corDele); },
    linha(x, z, ateX, ateZ, largura, corDela) { porTira(linhas, x, z, ateX, ateZ, largura, 0.085, corDela); },
    faixa(x, z, ateX, ateZ, meiaLargura, corDela) {
      porTira(fundos, x, z, ateX, ateZ, meiaLargura * 2, 0.07, corDela);
      const longe = Math.hypot(ateX - x, ateZ - z) || 1;
      const [paraX, paraZ] = [(-(ateZ - z) / longe) * meiaLargura, ((ateX - x) / longe) * meiaLargura];
      for (const lado of [-1, 1]) porTira(linhas, x + paraX * lado, z + paraZ * lado, ateX + paraX * lado, ateZ + paraZ * lado, 0.11, 0.085, corDela);
    },
    barril(x, y, z, giroX, giroZ, quanto = 1) { compor(x, y, z, quanto, quanto, quanto, giroX, 0, giroZ); porBando(barris); },
    tabua(x, y, z, giroDela, quanto) { compor(x, y, z, quanto, quanto, quanto, giroDela, giroDela * 1.7, giroDela * 0.6); porBando(tabuas); },
    cristal(x, z, altura, grossura, giroDele) { compor(x, 0, z, grossura, altura, grossura, 0, giroDele, 0); porBando(cristais); },
    onda(x, z, quanto) { compor(x, 0, z, 1, quanto, 1); porBando(ondas); },
    // Do olho (THREE.Vector3, no mundo) até o convés
    raio(olho, x, z, grossura) {
      deBaixo.set(x, 0.1, z);
      deCima.copy(olho).sub(grupo.position);
      lugar.copy(deCima);
      const longe = deBaixo.sub(deCima).length();
      giro.setFromUnitVectors(PARA_CIMA, deBaixo.divideScalar(longe));
      raios.forEach((malha, i) => {
        const largura = grossura * (i ? 0.42 : 1);
        por(malha, void matriz.compose(lugar, giro, tamanho.set(largura, longe, largura)));
      });
    },
    luz(x, y, z, raio) { compor(x, y, z, raio); por(clarao); },
    luzNoOlho({ x, y, z }, raio) { desenho.luz(x - grupo.position.x, y - grupo.position.y, z - grupo.position.z + RAIO_DO_OLHO, raio); },
  };
  return desenho;
}
