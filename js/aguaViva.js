// Água-viva (GDD 12, versão 1.0.9, pedido do dono): mob da praia que flutua devagar e, perto,
// pisca (aviso) e solta um CHOQUE em volta dela (mobs.js, ataque 'choque'). Capturada, vira um
// guarda-chuva elétrico em cima da cabeça: cada toque dá um choque em área (mobPego.js).
// Modelo segundo o MODELAGEM.md: vértices à mão (sino em anéis facetados), olhos grandes,
// tentáculos em tubos, raios em tubos em zigue-zague (só aparecem no choque), contorno e toon de
// 2 tons. Olha para +z.
//
// Juntas: corpo (flutua), sino (pulsa), tentaculos (6), raios (grupo que gira e pisca).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

const COR_DO_SINO = 0xc9a4ff; // lilás
const COR_DAS_MANCHAS = 0xf2e0ff;
const COR_DOS_TENTACULOS = 0xff9ad0;
const COR_DOS_RAIOS = 0xfff27a;
const COR_DO_OLHO = 0xffffff;
const COR_DA_PUPILA = 0x14101a;

const ESCALA_DA_AGUA_VIVA = 1.1;
const ALTURA_DO_SINO = 0.34; // onde fica a borda do sino (os tentáculos descem dela)
const QUANTIDADE_DE_TENTACULOS = 6;
const QUANTIDADE_DE_RAIOS = 6;

const criarSino = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.2, 0.2), luz: 0.85 },
  { y: 0.06, pontos: anelRedondo(8, 0.2, 0.2) },
  { y: 0.14, pontos: anelRedondo(8, 0.17, 0.17), luz: 1.05 },
  { y: 0.2, pontos: anelRedondo(8, 0.11, 0.11), luz: 1.1 },
  { y: 0.235, pontos: anelRedondo(8, 0.04, 0.04), luz: 1.15 },
]);
// Tentáculo: desce da borda ondulando
const criarTentaculo = () => criarTuboPorCaminho([
  [0, 0, 0, 0.024], [0, -0.1, 0.02, 0.019], [0, -0.2, -0.01, 0.014], [0, -0.29, 0.01, 0.007],
], { lados: 4, pontaRedonda: true });
// Raio: zigue-zague saindo da borda para fora (+z)
const criarRaio = () => criarTuboPorCaminho([
  [0, 0, 0.2, 0.02], [0.04, 0.05, 0.3, 0.017], [-0.03, -0.04, 0.39, 0.014], [0.03, 0.02, 0.48, 0.01], [0, -0.02, 0.56, 0.005],
], { lados: 3 });

export function criarModeloDaAguaViva(opcoes = {}) {
  const modelo = new THREE.Group();
  const corpo = criarJunta(0, ALTURA_DO_SINO, 0);
  modelo.add(corpo);
  const sino = criarJunta(0, 0, 0);
  adicionarPecaComContorno(sino, 'aguaViva-sino', criarSino, obterMaterial(COR_DO_SINO, opcoes), opcoes, CONTORNO_DO_CORPO);
  const corDasManchas = obterMaterial(COR_DAS_MANCHAS, opcoes);
  [[0.05, 0.215, -0.04], [-0.07, 0.19, -0.06], [0.0, 0.2, -0.1]].forEach(([x, y, z], i) => {
    const pontos = anelRedondo(5, 0.022, 0.022).map(([px, pz]) => [x + px, y + 0.012, z + pz]);
    adicionarFolhaComContorno(sino, 'aguaViva-mancha-' + i, pontos, corDasManchas, opcoes, 1.0, [0, -0.004, 0]);
  });
  for (const lado of [-1, 1]) {
    const criarPontosDoOlho = (raio, frente) => anelRedondo(6, raio, raio * 1.15, false).map(([x, y]) => [lado * 0.055 + x, 0.09 + y, 0.18 + frente]);
    adicionarFolhaComContorno(sino, 'aguaViva-olho-' + lado, criarPontosDoOlho(0.032, 0), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.15);
    adicionarFolhaComContorno(sino, 'aguaViva-pupila-' + lado, criarPontosDoOlho(0.016, 0.006).map(([x, y, z]) => [x, y - 0.006, z]), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0, [0, 0, -0.003]);
  }
  adicionarCaraDeMau(sino, opcoes, { nome: 'aguaViva', papel: 'frente', raio: 0.034, centro: (lado) => [lado * 0.055, 0.09, 0.186] });
  corpo.add(sino);

  const corDosTentaculos = obterMaterial(COR_DOS_TENTACULOS, opcoes);
  const tentaculos = [];
  for (let i = 0; i < QUANTIDADE_DE_TENTACULOS; i++) {
    const angulo = ((i + 0.5) / QUANTIDADE_DE_TENTACULOS) * Math.PI * 2;
    const tentaculo = criarJunta(Math.sin(angulo) * 0.13, 0.01, Math.cos(angulo) * 0.13);
    tentaculo.rotation.order = 'YXZ'; // vira para fora primeiro, depois balança
    tentaculo.rotation.y = angulo;
    adicionarPecaComContorno(tentaculo, 'aguaViva-tentaculo', criarTentaculo, corDosTentaculos, opcoes, CONTORNO_DOS_DETALHES);
    corpo.add(tentaculo);
    tentaculos.push(tentaculo);
  }

  // Raios do choque: escondidos até o choque
  const raios = new THREE.Group();
  raios.userData.naoJuntarAsPecas = true;
  const corDosRaios = obterMaterial(COR_DOS_RAIOS, opcoes);
  for (let i = 0; i < QUANTIDADE_DE_RAIOS; i++) {
    const raio = criarJunta(0, 0.03, 0);
    raio.rotation.y = (i / QUANTIDADE_DE_RAIOS) * Math.PI * 2;
    adicionarPecaComContorno(raio, 'aguaViva-raio', criarRaio, corDosRaios, opcoes, CONTORNO_DOS_DETALHES);
    raios.add(raio);
  }
  raios.visible = false;
  corpo.add(raios);

  const partes = { corpo, sino, tentaculos, raios };
  juntarPecasParadas(modelo, [corpo, sino, raios, ...tentaculos]);
  modelo.scale.setScalar(ESCALA_DA_AGUA_VIVA);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose da água-viva a cada quadro (valores do mob, mobs.js):
// - tempoVivo: segundos de vida (ela flutua e pulsa mesmo parada); fasePasso / corrida: nadando;
// - aviso: 0 a 1, o sino aperta e treme, faíscas pequenas;
// - choque: 0 a 1, os raios estalam em volta e os tentáculos abrem.
export function posarAguaViva(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, choque = 0 }) {
  const tempo = tempoVivo + fasePasso * 0.3;
  const pulso = Math.sin(tempo * (4 + 4 * corrida)) * 0.07 + Math.sin(tempo * 40) * 0.05 * aviso;
  partes.sino.scale.set(1 + pulso - 0.08 * aviso, 1 - pulso + 0.05 * aviso, 1 + pulso - 0.08 * aviso);
  partes.corpo.position.y = ALTURA_DO_SINO + Math.sin(tempo * 2) * 0.04 - 0.05 * aviso + 0.04 * choque;
  partes.corpo.rotation.x = 0.15 * corrida;
  partes.tentaculos.forEach((tentaculo, i) => {
    tentaculo.rotation.x = Math.sin(tempo * 3 + i * 1.3) * 0.25 - 0.2 * corrida - 0.6 * choque;
  });
  const faisca = Math.max(choque, aviso > 0.6 ? 0.6 * aviso : 0);
  partes.raios.visible = faisca > 0.05;
  const tamanho = Math.max(0.01, faisca * (0.75 + 0.25 * Math.sin(tempo * 55)));
  partes.raios.scale.set(tamanho, tamanho, tamanho);
  partes.raios.rotation.y = Math.floor(tempo * 18) * 0.7; // pula de lugar: parece estalar
}
