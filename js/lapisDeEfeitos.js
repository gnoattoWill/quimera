// O "lápis" dos golpes desenhados no tempo (versão 1.2.10; nasceu com o Kraken, na 1.2.8): marcas no chão, faixas, barris, luzes.
// A cada quadro ele começa em branco (limpar), e o golpe chama disco(...), anel(...), barril(...) para cada coisa que existe
// naquele instante. Assim cada golpe é só uma conta do tempo, sem objetos para criar, mover e guardar.
// Quem usa: efeitosDoKraken.js e efeitosDosMinichefes.js, que somam as peças só deles.
// Desempenho: cada desenho é uma InstancedMesh (a placa desenha todos os iguais de uma vez), criada uma vez só.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { aplicarCurvaturaDoMundo, criarMaterialDeMancha } from './curvatura.js';
import { BIOMA_DO_CEMITERIO } from './biomas.js';

const { madeira, ferro } = BIOMA_DO_CEMITERIO.paleta;
const matriz = new THREE.Matrix4();
const lugar = new THREE.Vector3();
const tamanho = new THREE.Vector3();
const angulos = new THREE.Euler(0, 0, 0, 'YXZ');
const giro = new THREE.Quaternion();
const cor = new THREE.Color();
const paraOnde = new THREE.Vector3(), PARA_CIMA = new THREE.Vector3(0, 1, 0);

// quantos: { discos, aneis, fundos, linhas, barris } (0: não monta)
export function criarLapis(cena, opcoes, quantos) {
  const grupo = new THREE.Group();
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
  // Várias peças num bando só: montar(grupo) põe cada uma, com o contorno. temCores: cada um tem a sua (menos o contorno)
  const criarBando = (montar, quantidade, temCores = false) => {
    const modelo = new THREE.Group();
    montar(modelo);
    return modelo.children.map((peca) => {
      const geometria = peca.position.lengthSq() > 0 ? peca.geometry.clone().translate(...peca.position.toArray()) : peca.geometry;
      const malha = criarMalha(geometria, peca.material, quantidade);
      return temCores && !peca.userData.ehContorno ? comCores(malha) : malha;
    });
  };
  // Luz: sem sombra nem escuridão
  const obterLuz = (corDaLuz, opacidade = 0.88) => aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
    color: corDaLuz, transparent: opacidade < 1, opacity: opacidade, depthWrite: opacidade >= 1, toneMapped: false,
  }));

  const plano = new THREE.PlaneGeometry(1, 1, 1, 6).rotateX(-Math.PI / 2);
  const criarMarca = (geometria, opacidade, quantidade, ordem) => (quantidade ? comCores(criarMalha(geometria, criarMaterialDeMancha(0xffffff, opacidade), quantidade, ordem)) : null);
  const discos = criarMarca(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), 0.42, quantos.discos, 1);
  const aneis = criarMarca(new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), 0.95, quantos.aneis, 2);
  const fundos = criarMarca(plano, 0.3, quantos.fundos, 1);
  const linhas = criarMarca(plano, 0.92, quantos.linhas, 2);
  const barris = !quantos.barris ? null : criarBando((modelo) => {
    adicionarPecaComContorno(modelo, 'kraken-barril', () => criarPecaPorAneis([
      { y: -0.65, pontos: anelRedondo(9, 0.42, 0.42), luz: 0.85 }, { y: 0, pontos: anelRedondo(9, 0.58, 0.58) }, { y: 0.65, pontos: anelRedondo(9, 0.42, 0.42), luz: 1.15 },
    ]), obterMaterial(madeira, opcoes), opcoes, CONTORNO_DO_CORPO);
    for (const altura of [-0.34, 0.34]) {
      adicionarPecaComContorno(modelo, 'kraken-arco', () => criarPecaPorAneis([{ y: -0.07, pontos: anelRedondo(9, 0.55, 0.55) }, { y: 0.07, pontos: anelRedondo(9, 0.55, 0.55) }]), obterMaterial(ferro, opcoes), opcoes, 0, 0, altura, 0);
    }
  }, quantos.barris);

  // A malha leva mais um, no lugar e no tamanho do último compor(...)
  function por(malha, corDele) {
    const indice = malha.count;
    if (indice >= malha.instanceMatrix.count) return;
    malha.setMatrixAt(indice, matriz);
    malha.count = indice + 1;
    malha.visible = true;
    malha.instanceMatrix.needsUpdate = true;
    if (corDele === undefined || !malha.instanceColor) return;
    malha.setColorAt(indice, cor.set(corDele));
    malha.instanceColor.needsUpdate = true;
  }
  const compor = (x, y, z, tamanhoX, tamanhoY = tamanhoX, tamanhoZ = tamanhoX, giroX = 0, giroY = 0, giroZ = 0) => {
    matriz.compose(lugar.set(x, y, z), giro.setFromEuler(angulos.set(giroX, giroY, giroZ)), tamanho.set(tamanhoX, tamanhoY, tamanhoZ));
  };
  // Uma peça de 1 metro em pé, deitada e esticada de um ponto (THREE.Vector3) até o outro
  const comporEntre = (comeco, fim, grossura) => {
    lugar.copy(comeco);
    paraOnde.copy(fim).sub(comeco);
    const longe = paraOnde.length() || 0.001;
    matriz.compose(lugar, giro.setFromUnitVectors(PARA_CIMA, paraOnde.divideScalar(longe)), tamanho.set(grossura, longe, grossura));
  };
  const porBando = (bando, corDele) => { for (const malha of bando) por(malha, corDele); };
  const porTira = (malha, x, z, ateX, ateZ, largura, altura, corDela) => {
    compor((x + ateX) / 2, altura, (z + ateZ) / 2, largura, 1, Math.hypot(ateX - x, ateZ - z), 0, Math.atan2(ateX - x, ateZ - z));
    por(malha, corDela);
  };

  return {
    grupo, criarMalha, comCores, criarBando, obterLuz, por, porBando, compor, comporEntre,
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
    quadrado(x, z, lado, corDele) { compor(x, 0.07, z, lado, 1, lado); por(fundos, corDele); },
    linha(x, z, ateX, ateZ, largura, corDela) { porTira(linhas, x, z, ateX, ateZ, largura, 0.085, corDela); },
    faixa(x, z, ateX, ateZ, meiaLargura, corDela) {
      porTira(fundos, x, z, ateX, ateZ, meiaLargura * 2, 0.07, corDela);
      const longe = Math.hypot(ateX - x, ateZ - z) || 1;
      const [paraX, paraZ] = [(-(ateZ - z) / longe) * meiaLargura, ((ateX - x) / longe) * meiaLargura];
      for (const lado of [-1, 1]) porTira(linhas, x + paraX * lado, z + paraZ * lado, ateX + paraX * lado, ateZ + paraZ * lado, 0.11, 0.085, corDela);
    },
    // giroY: para onde o lado dele aponta (o Kraken os joga do alto; o Martelo-âncora os rola deitados)
    barril(x, y, z, giroX, giroZ, quanto = 1, giroY = 0) { compor(x, y, z, quanto, quanto, quanto, giroX, giroY, giroZ); porBando(barris); },
  };
}
