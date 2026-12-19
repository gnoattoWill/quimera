// Tatu (GDD 12, versão 0.20.65, decisão do dono): mob que se enrola numa bola e sai rolando
// em cima do jogador, ricocheteando nas paredes (mobs.js, ataque 'ricochete').
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), casco em cintas com rebites
// de latão, orelhas, garras e rabo em polígonos-folha e tubos, contorno grosso e toon de 2 tons.
// Olha para +z. Tem duas formas, trocadas pela pose (enrolado):
// - aberto: casco, cabeça, 4 patas e rabo (anda);
// - bola: o casco fechado numa bola facetada com as cintas, que gira rolando.
//
// Juntas: aberto (grupo), corpo, cabeca, patas (4), rabo; bola (grupo que gira).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

// Versão 1.0.8 (cores da ilha): casco caramelo claro
const COR_DO_CASCO = 0xd49a62;
const COR_DAS_CINTAS = 0x9a5e3a;
const COR_DA_PELE = 0xf4b4a0; // rosada, como a do tatu de verdade
const COR_DO_LATAO = 0xc8963a;
const COR_DO_OLHO = 0x14101a;
const COR_DAS_GARRAS = 0x2a2420;

const ESCALA_DO_TATU = 1.2;
const ALTURA_DO_CORPO = 0.22;
const RAIO_DA_BOLA = 0.24;

function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Casco: meio ovo comprido e alto, corcunda, com a borda descendo dos lados
// (antes de deitar, z negativo sobe)
const criarCasco = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.27, pontos: anelRedondo(7, 0.09, 0.08).map(([x, z]) => [x, z - 0.02]) },
  { y: -0.16, pontos: anelRedondo(7, 0.17, 0.16).map(([x, z]) => [x, z - 0.04]) },
  { y: 0.0, pontos: anelRedondo(7, 0.2, 0.19).map(([x, z]) => [x, z - 0.06]) },
  { y: 0.15, pontos: anelRedondo(7, 0.17, 0.15).map(([x, z]) => [x, z - 0.04]) },
  { y: 0.24, pontos: anelRedondo(7, 0.1, 0.09).map(([x, z]) => [x, z - 0.01]) },
]));

// Cintas escuras atravessando o casco (anéis abertos, um pouco maiores que o casco)
const criarCinta = (raioX, raioZ, subida) => () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.018, pontos: anelRedondo(7, raioX, raioZ).map(([x, z]) => [x, z - subida]) },
  { y: 0.018, pontos: anelRedondo(7, raioX, raioZ).map(([x, z]) => [x, z - subida]) },
], { fecharEmbaixo: false, fecharEmCima: false }));
const CINTAS = [
  { z: -0.1, raioX: 0.188, raioZ: 0.178, subida: 0.05 },
  { z: 0.0, raioX: 0.208, raioZ: 0.198, subida: 0.06 },
  { z: 0.1, raioX: 0.19, raioZ: 0.172, subida: 0.05 },
];

// Cabeça comprida e pontuda (focinho de tatu)
const criarCabeca = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.03, pontos: anelRedondo(5, 0.065, 0.06) },
  { y: 0.06, pontos: anelRedondo(5, 0.05, 0.045).map(([x, z]) => [x, z + 0.01]) },
  { y: 0.17, pontos: anelRedondo(5, 0.02, 0.02).map(([x, z]) => [x, z + 0.03]) },
]));
// Escudinho de casco em cima da cabeça
const PONTOS_DO_ESCUDO = [[-0.045, 0.058, -0.02], [0.045, 0.058, -0.02], [0.03, 0.05, 0.08], [-0.03, 0.05, 0.08]];
const criarPontosDaOrelha = (lado) => [[lado * 0.03, 0.04, -0.02], [lado * 0.07, 0.13, -0.05], [lado * 0.05, 0.04, -0.05]];
const criarPontosDoOlho = (lado) => anelRedondo(5, 0.012, 0.012, false).map(([y, z]) => [lado * 0.05, y + 0.02, z + 0.04]);

// Pata curta e grossa (desce do quadril) com garras-folha
const criarPata = () => criarPecaPorAneis([
  { y: -0.15, pontos: anelRedondo(4, 0.032, 0.032) },
  { y: -0.04, pontos: anelRedondo(4, 0.045, 0.05) },
  { y: 0.02, pontos: anelRedondo(4, 0.05, 0.055) },
]);
const PONTOS_DAS_GARRAS = [
  [[-0.03, -0.15, 0.0], [-0.01, -0.15, 0.0], [-0.025, -0.16, 0.07]],
  [[0.01, -0.15, 0.0], [0.03, -0.15, 0.0], [0.025, -0.16, 0.07]],
];
// Rabo: cone comprido em anéis
const criarRabo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.22, pontos: [[0, 0]] },
  { y: -0.1, pontos: anelRedondo(5, 0.02, 0.02) },
  { y: 0, pontos: anelRedondo(5, 0.04, 0.04) },
], { fecharEmbaixo: false }));

// Bola: o casco fechado (anéis facetados de cima a baixo), com as cintas em volta
const criarBola = () => criarPecaPorAneis([
  { y: -RAIO_DA_BOLA, pontos: anelRedondo(7, 0.06, 0.06) },
  { y: -RAIO_DA_BOLA * 0.6, pontos: anelRedondo(7, RAIO_DA_BOLA * 0.8, RAIO_DA_BOLA * 0.8) },
  { y: 0, pontos: anelRedondo(7, RAIO_DA_BOLA, RAIO_DA_BOLA) },
  { y: RAIO_DA_BOLA * 0.6, pontos: anelRedondo(7, RAIO_DA_BOLA * 0.8, RAIO_DA_BOLA * 0.8) },
  { y: RAIO_DA_BOLA, pontos: anelRedondo(7, 0.06, 0.06) },
]);
// Cintas da bola: anéis abertos em volta, no sentido em que ela rola (em volta do eixo x)
const criarCintaDaBola = (altura) => () => {
  const raio = Math.sqrt(RAIO_DA_BOLA * RAIO_DA_BOLA - altura * altura) * 1.06;
  return criarPecaPorAneis([
    { y: altura - 0.018, pontos: anelRedondo(7, raio, raio) },
    { y: altura + 0.018, pontos: anelRedondo(7, raio, raio) },
  ], { fecharEmbaixo: false, fecharEmCima: false }).rotateZ(Math.PI / 2);
};

export function criarModeloDoTatu(opcoes = {}) {
  const modelo = new THREE.Group();
  const casco = obterMaterial(COR_DO_CASCO, opcoes);
  const cintas = obterMaterial(COR_DAS_CINTAS, opcoes);
  const pele = obterMaterial(COR_DA_PELE, opcoes);
  const latao = obterMaterial(COR_DO_LATAO, opcoes);

  // ----- Aberto -----
  const aberto = new THREE.Group();
  modelo.add(aberto);
  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  aberto.add(corpo);
  adicionarPecaComContorno(corpo, 'tatu-casco', criarCasco, casco, opcoes, CONTORNO_DO_CORPO);
  CINTAS.forEach((cinta, i) => {
    adicionarPecaComContorno(corpo, 'tatu-cinta-' + i, criarCinta(cinta.raioX, cinta.raioZ, cinta.subida), cintas, opcoes, CONTORNO_DOS_DETALHES, 0, 0, cinta.z);
    // Rebite de latão no alto de cada cinta (o toque steampunk)
    adicionarFolhaComContorno(corpo, 'tatu-rebite-' + i,
      [[-0.02, 0.255 - Math.abs(cinta.z) * 0.3, cinta.z - 0.02], [0.02, 0.255 - Math.abs(cinta.z) * 0.3, cinta.z - 0.02], [0, 0.26 - Math.abs(cinta.z) * 0.3, cinta.z + 0.02]],
      latao, opcoes, 1.3, [0, -0.004, 0]);
  });

  const cabeca = criarJunta(0, 0.02, 0.24);
  adicionarPecaComContorno(cabeca, 'tatu-cabeca', criarCabeca, pele, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(cabeca, 'tatu-escudo', PONTOS_DO_ESCUDO, cintas, opcoes, 1.15);
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(cabeca, 'tatu-orelha-' + lado, criarPontosDaOrelha(lado), pele, opcoes, 1.25);
    adicionarFolhaComContorno(cabeca, 'tatu-olho-' + lado, criarPontosDoOlho(lado), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.0);
  }
  adicionarCaraDeMau(cabeca, opcoes, { nome: 'tatu', papel: 'lado', raio: 0.016, folga: 0.004, centro: (lado) => [lado * 0.05, 0.02, 0.04] });
  corpo.add(cabeca);

  const rabo = criarJunta(0, -0.02, -0.26);
  adicionarPecaComContorno(rabo, 'tatu-rabo', criarRabo, cintas, opcoes, CONTORNO_DOS_DETALHES);
  corpo.add(rabo);

  const patas = [];
  const corDasGarras = obterMaterial(COR_DAS_GARRAS, opcoes);
  for (const [lado, frente] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const pata = criarJunta(lado * 0.12, ALTURA_DO_CORPO - 0.06, frente * 0.13);
    adicionarPecaComContorno(pata, 'tatu-pata', criarPata, pele, opcoes, CONTORNO_DO_CORPO);
    PONTOS_DAS_GARRAS.forEach((pontos, i) => adicionarFolhaComContorno(pata, 'tatu-garra-' + i, pontos, corDasGarras, opcoes, 1.3));
    aberto.add(pata);
    patas.push(pata);
  }

  // ----- Bola (escondida até se enrolar) -----
  const bola = criarJunta(0, RAIO_DA_BOLA, 0);
  adicionarPecaComContorno(bola, 'tatu-bola', criarBola, casco, opcoes, CONTORNO_DO_CORPO);
  [-0.12, 0, 0.12].forEach((altura, i) => adicionarPecaComContorno(bola, 'tatu-cintaDaBola-' + i, criarCintaDaBola(altura), cintas, opcoes, CONTORNO_DOS_DETALHES));
  bola.visible = false;
  modelo.add(bola);

  const partes = {
    aberto, corpo, cabeca, rabo, bola,
    pataDianteiraDireita: patas[0], pataDianteiraEsquerda: patas[1],
    pataTraseiraDireita: patas[2], pataTraseiraEsquerda: patas[3],
  };
  juntarPecasParadas(modelo, [corpo, cabeca, rabo, bola, ...patas]);
  modelo.scale.setScalar(ESCALA_DO_TATU);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose do tatu a cada quadro (valores do mob, mobs.js):
// - fasePasso / corrida: patas trotando;
// - aviso: 0 a 1, encolhe a cabeça e se fecha (no fim vira a bola);
// - enrolado: 0 aberto, 1 bola; giroDaBola: quanto a bola já rolou (radianos).
export function posarTatu(partes, { fasePasso = 0, corrida = 0, aviso = 0, enrolado = 0, giroDaBola = 0 }) {
  const fechado = Math.max(enrolado, aviso * 0.7);
  const ehBola = enrolado > 0.5;
  partes.aberto.visible = !ehBola;
  partes.bola.visible = ehBola;
  if (ehBola) {
    partes.bola.rotation.x = giroDaBola;
    return;
  }
  const balanco = Math.sin(fasePasso);
  const abertura = (0.3 + 0.4 * corrida) * (1 - fechado);
  partes.pataDianteiraDireita.rotation.x = balanco * abertura;
  partes.pataTraseiraEsquerda.rotation.x = balanco * abertura;
  partes.pataDianteiraEsquerda.rotation.x = -balanco * abertura;
  partes.pataTraseiraDireita.rotation.x = -balanco * abertura;
  // Fechando: o corpo arredonda (encolhe na frente e atrás), a cabeça e o rabo dobram para baixo
  partes.corpo.scale.set(1 + 0.1 * fechado, 1 + 0.15 * fechado, 1 - 0.3 * fechado);
  partes.corpo.position.y = ALTURA_DO_CORPO + Math.abs(Math.cos(fasePasso)) * 0.015 * (0.5 + corrida) - 0.03 * fechado;
  partes.cabeca.rotation.x = 0.9 * fechado;
  partes.rabo.rotation.x = -0.9 * fechado;
  for (const pata of [partes.pataDianteiraDireita, partes.pataDianteiraEsquerda, partes.pataTraseiraDireita, partes.pataTraseiraEsquerda]) {
    pata.scale.y = 1 - 0.5 * fechado;
  }
}
