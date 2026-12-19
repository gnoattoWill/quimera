// Baiacu (GDD 12, versão 1.0.8, pedido do dono): peixe que pula no chão aos pulinhos e INCHA
// com espinhos (mobs.js, ataque 'espinhos'): inchado, machuca quem chegar perto. Capturado, o
// personagem o joga e ele explode em espinhos, acertando todo mundo em volta (mobPego.js).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), olhos grandes, barbatanas e
// rabo em polígonos-folha, espinhos em cones (só aparecem inchado), contorno e toon de 2 tons.
// Olha para +z.
//
// Juntas: corpo (o peixe todo, que incha), espinhos (grupo que cresce), rabo, barbatanas (2).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

const COR_DO_CORPO = 0xffc93a; // amarelo forte
const COR_DA_BARRIGA = 0xfff4d6;
const COR_DAS_MANCHAS = 0xb8682a;
const COR_DAS_BARBATANAS = 0xff9a3a;
const COR_DOS_ESPINHOS = 0xfff0c0;
const COR_DO_OLHO = 0xffffff;
const COR_DA_PUPILA = 0x14101a;
const COR_DA_BOCA = 0xd8405a;

const ESCALA_DO_BAIACU = 1.1;
const RAIO_DO_CORPO = 0.17;
const ALTURA_DO_CORPO = RAIO_DO_CORPO + 0.01;
export const TAMANHO_INCHADO = 1.6; // vezes o tamanho normal

// Corpo redondo, um pouco mais comprido que alto
const criarCorpo = () => criarPecaPorAneis([
  { y: -RAIO_DO_CORPO, pontos: anelRedondo(7, 0.05, 0.06), luz: 0.85 },
  { y: -RAIO_DO_CORPO * 0.55, pontos: anelRedondo(7, 0.14, 0.17), luz: 0.9 },
  { y: 0, pontos: anelRedondo(7, 0.17, 0.2) },
  { y: RAIO_DO_CORPO * 0.55, pontos: anelRedondo(7, 0.14, 0.17), luz: 1.1 },
  { y: RAIO_DO_CORPO, pontos: anelRedondo(7, 0.05, 0.06), luz: 1.15 },
]);
// Barriga clara (folha embaixo, na frente)
const PONTOS_DA_BARRIGA = anelRedondo(7, 0.12, 0.14, false).map(([x, z]) => [x, -RAIO_DO_CORPO * 0.78, z + 0.02]);
// Manchas nas costas
const MANCHAS = [[0.06, 0.04], [-0.07, -0.02], [0.0, -0.1], [-0.02, 0.1]].map(([x, z]) => anelRedondo(5, 0.022, 0.022).map(([px, pz]) => [x + px, RAIO_DO_CORPO * 0.98 - Math.hypot(x, z) * 0.5, z + pz]));
// Olhos grandes nos lados da frente
const criarPontosDoOlho = (lado, raio, frente) => anelRedondo(6, raio, raio, false).map(([z, y]) => [lado * (0.115 + frente), 0.06 + y, 0.11 + z]);
const PONTOS_DA_BOCA = anelRedondo(5, 0.025, 0.02, false).map(([x, y]) => [x, y - 0.01, 0.2]);
// Barbatanas dos lados e o rabo
const criarPontosDaBarbatana = (lado) => [[lado * 0.16, 0.0, 0.03], [lado * 0.26, 0.05, -0.04], [lado * 0.24, -0.04, -0.07]];
const PONTOS_DO_RABO = [[0, 0.0, 0.0], [0, 0.11, -0.12], [0, 0.03, -0.09], [0, -0.03, -0.09], [0, -0.11, -0.12]];

// Espinhos: cones saindo do corpo em todas as direções (geometria já virada e no lugar)
const DIRECOES_DOS_ESPINHOS = (() => {
  const direcoes = [];
  for (const [altura, quantidade] of [[0.75, 4], [0.3, 6], [-0.15, 6], [-0.6, 4]]) {
    for (let i = 0; i < quantidade; i++) {
      const angulo = (i / quantidade) * Math.PI * 2 + altura;
      const raioDoAnel = Math.sqrt(1 - altura * altura);
      direcoes.push(new THREE.Vector3(Math.sin(angulo) * raioDoAnel, altura, Math.cos(angulo) * raioDoAnel));
    }
  }
  direcoes.push(new THREE.Vector3(0, 1, 0));
  return direcoes;
})();
const criarEspinho = (direcao) => () => {
  const geometria = criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(4, 0.022, 0.022) },
    { y: 0.08, pontos: [[0, 0]] },
  ], { fecharEmCima: false });
  geometria.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direcao));
  geometria.translate(direcao.x * RAIO_DO_CORPO * 0.92, direcao.y * RAIO_DO_CORPO * 0.92, direcao.z * RAIO_DO_CORPO * 1.08);
  return geometria;
};

export function criarModeloDoBaiacu(opcoes = {}) {
  const modelo = new THREE.Group();
  const corDasBarbatanas = obterMaterial(COR_DAS_BARBATANAS, opcoes);

  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'baiacu-corpo', criarCorpo, obterMaterial(COR_DO_CORPO, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(corpo, 'baiacu-barriga', PONTOS_DA_BARRIGA, obterMaterial(COR_DA_BARRIGA, opcoes), opcoes, 1.04, [0, 0.004, 0]);
  MANCHAS.forEach((pontos, i) => adicionarFolhaComContorno(corpo, 'baiacu-mancha-' + i, pontos, obterMaterial(COR_DAS_MANCHAS, opcoes), opcoes, 1.0, [0, -0.004, 0]));
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(corpo, 'baiacu-olho-' + lado, criarPontosDoOlho(lado, 0.045, 0), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.15, [-lado * 0.006, 0, 0]);
    adicionarFolhaComContorno(corpo, 'baiacu-pupila-' + lado, criarPontosDoOlho(lado, 0.022, 0.004).map(([x, y, z]) => [x, y, z + 0.01]), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0, [-lado * 0.003, 0, 0]);
  }
  adicionarCaraDeMau(corpo, opcoes, { nome: 'baiacu', papel: 'lado', raio: 0.045, centro: (lado) => [lado * 0.119, 0.06, 0.11] });
  adicionarFolhaComContorno(corpo, 'baiacu-boca', PONTOS_DA_BOCA, obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.2);

  const barbatanas = [];
  for (const lado of [-1, 1]) {
    const barbatana = criarJunta(0, 0, 0);
    adicionarFolhaComContorno(barbatana, 'baiacu-barbatana-' + lado, criarPontosDaBarbatana(lado), corDasBarbatanas, opcoes, 1.15, [-lado * 0.006, 0, 0]);
    corpo.add(barbatana);
    barbatanas.push(barbatana);
  }
  const rabo = criarJunta(0, 0.0, -0.19);
  adicionarFolhaComContorno(rabo, 'baiacu-rabo', PONTOS_DO_RABO, corDasBarbatanas, opcoes, 1.2, [0.004, 0, 0]);
  corpo.add(rabo);

  // Espinhos: escondidos (encolhidos) até inchar
  const espinhos = new THREE.Group();
  const corDosEspinhos = obterMaterial(COR_DOS_ESPINHOS, opcoes);
  DIRECOES_DOS_ESPINHOS.forEach((direcao, i) => adicionarPecaComContorno(espinhos, 'baiacu-espinho-' + i, criarEspinho(direcao), corDosEspinhos, opcoes, CONTORNO_DOS_DETALHES));
  espinhos.visible = false;
  corpo.add(espinhos);

  const partes = { corpo, espinhos, rabo, barbatanas };
  juntarPecasParadas(modelo, [corpo, espinhos, rabo, ...barbatanas]);
  modelo.scale.setScalar(ESCALA_DO_BAIACU);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose do baiacu a cada quadro (valores do mob, mobs.js):
// - fasePasso / corrida: pulinhos no chão (o rabo bate);
// - aviso: 0 a 1, treme e começa a inchar;
// - inflado: 0 a 1, inchado com os espinhos para fora.
export function posarBaiacu(partes, { fasePasso = 0, corrida = 0, aviso = 0, inflado = 0 }) {
  const inchado = Math.max(inflado, aviso * 0.25);
  const tamanho = 1 + (TAMANHO_INCHADO - 1) * inchado;
  partes.corpo.scale.set(tamanho, tamanho, tamanho);
  // Pulinhos (só desinchado); inchado, flutua um pouco e gira devagar
  const pulo = Math.abs(Math.sin(fasePasso * 0.8)) * 0.1 * (0.4 + corrida) * (1 - inflado);
  partes.corpo.position.y = ALTURA_DO_CORPO * tamanho + pulo;
  partes.corpo.rotation.x = -Math.cos(fasePasso * 0.8) * 0.2 * (0.4 + corrida) * (1 - inflado);
  partes.corpo.rotation.z = aviso > 0 && inflado < 0.5 ? Math.sin(fasePasso * 7 + aviso * 40) * 0.08 * aviso : 0;
  partes.rabo.rotation.y = Math.sin(fasePasso * 1.6) * 0.5;
  partes.barbatanas[0].rotation.z = Math.sin(fasePasso * 2) * 0.3;
  partes.barbatanas[1].rotation.z = -Math.sin(fasePasso * 2) * 0.3;
  partes.espinhos.visible = inchado > 0.2;
  const espinho = Math.max(0.01, (inchado - 0.2) / 0.8);
  partes.espinhos.scale.set(espinho, espinho, espinho);
}
