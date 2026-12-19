// Ouriço-do-mar (GDD 12, versão 1.0.9, pedido do dono): bola de espinhos que, perto, eriça
// (aviso) e sai ROLANDO atrás do jogador, virando devagar (mobs.js, ataque 'rolarAtras').
// Capturado, o personagem o joga em arco: onde ele cai, GRUDA no chão e espeta todo inimigo que
// encostar por uns segundos; depois volta para a mão (mobPego.js e mobs.js, estadoOuricoGrudado).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), olhos grandes, espinhos em
// cones, contorno e toon de 2 tons. Olha para +z.
//
// Juntas: corpo (a bola com os olhos, que não gira), espinhos (grupo que gira ao rolar e eriça).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const COR_DO_CORPO = 0x5a3a92; // roxo
const COR_DOS_ESPINHOS = 0xd6b8ff;
const COR_DO_OLHO = 0xffffff;
const COR_DA_PUPILA = 0x14101a;

const ESCALA_DO_OURICO = 1.1;
const RAIO_DO_CORPO = 0.16;
const COMPRIMENTO_DO_ESPINHO = 0.13;

const criarCorpo = () => criarPecaPorAneis([
  { y: -RAIO_DO_CORPO, pontos: anelRedondo(7, 0.05, 0.05), luz: 0.85 },
  { y: -RAIO_DO_CORPO * 0.55, pontos: anelRedondo(7, 0.135, 0.135), luz: 0.9 },
  { y: 0, pontos: anelRedondo(7, 0.165, 0.165) },
  { y: RAIO_DO_CORPO * 0.55, pontos: anelRedondo(7, 0.135, 0.135), luz: 1.1 },
  { y: RAIO_DO_CORPO, pontos: anelRedondo(7, 0.05, 0.05), luz: 1.15 },
]);

// Espinhos em volta (geometria já virada e no lugar); nenhum bem na frente dos olhos
const DIRECOES_DOS_ESPINHOS = (() => {
  const direcoes = [new THREE.Vector3(0, 1, 0)];
  for (const [altura, quantidade] of [[0.8, 5], [0.4, 7], [-0.05, 8], [-0.5, 7]]) {
    for (let i = 0; i < quantidade; i++) {
      const angulo = ((i + 0.5) / quantidade) * Math.PI * 2 + altura;
      const raioDoAnel = Math.sqrt(1 - altura * altura);
      direcoes.push(new THREE.Vector3(Math.sin(angulo) * raioDoAnel, altura, Math.cos(angulo) * raioDoAnel));
    }
  }
  return direcoes;
})();
const criarEspinho = (direcao) => () => {
  const geometria = criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(4, 0.026, 0.026) },
    { y: COMPRIMENTO_DO_ESPINHO, pontos: [[0, 0]] },
  ], { fecharEmCima: false });
  geometria.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direcao));
  geometria.translate(direcao.x * RAIO_DO_CORPO * 0.9, direcao.y * RAIO_DO_CORPO * 0.9, direcao.z * RAIO_DO_CORPO * 0.9);
  return geometria;
};

export function criarModeloDoOurico(opcoes = {}) {
  const modelo = new THREE.Group();
  const corpo = criarJunta(0, RAIO_DO_CORPO + 0.02, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'ourico-corpo', criarCorpo, obterMaterial(COR_DO_CORPO, opcoes), opcoes, CONTORNO_DO_CORPO);
  for (const lado of [-1, 1]) {
    const criarPontosDoOlho = (raio, frente) => anelRedondo(6, raio, raio * 1.1, false).map(([x, y]) => [lado * 0.055 + x, 0.03 + y, 0.155 + frente]);
    adicionarFolhaComContorno(corpo, 'ourico-olho-' + lado, criarPontosDoOlho(0.04, 0), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.15);
    adicionarFolhaComContorno(corpo, 'ourico-pupila-' + lado, criarPontosDoOlho(0.02, 0.006).map(([x, y, z]) => [x, y - 0.006, z]), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0, [0, 0, -0.003]);
  }

  const espinhos = new THREE.Group();
  const corDosEspinhos = obterMaterial(COR_DOS_ESPINHOS, opcoes);
  DIRECOES_DOS_ESPINHOS.forEach((direcao, i) => adicionarPecaComContorno(espinhos, 'ourico-espinho-' + i, criarEspinho(direcao), corDosEspinhos, opcoes, CONTORNO_DOS_DETALHES));
  corpo.add(espinhos);

  const partes = { corpo, espinhos };
  juntarPecasParadas(modelo, [corpo, espinhos]);
  modelo.scale.setScalar(ESCALA_DO_OURICO);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose do ouriço a cada quadro (valores do mob, mobs.js):
// - fasePasso / corrida: os espinhos rolam para a frente e a bola dá pulinhos;
// - aviso: 0 a 1, treme e eriça os espinhos; inflado: 0 a 1, eriçado (grudado no chão, capturado);
// - giroDaBola: quanto já rolou (radianos).
export function posarOurico(partes, { fasePasso = 0, corrida = 0, aviso = 0, inflado = 0, giroDaBola = 0 }) {
  const ericado = 1 + 0.35 * Math.max(aviso, inflado);
  partes.espinhos.scale.set(ericado, ericado, ericado);
  partes.espinhos.rotation.x = giroDaBola + fasePasso * 0.9;
  partes.corpo.position.y = RAIO_DO_CORPO + 0.02 + Math.abs(Math.sin(fasePasso * 0.9)) * 0.03 * corrida;
  partes.corpo.rotation.z = aviso > 0 ? Math.sin(aviso * 60) * 0.1 * aviso : 0;
}
