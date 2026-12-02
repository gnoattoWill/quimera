// Mapa de teste (etapa 8): arena pequena para testar o combate.
// - bonecos de treino: balançam e mostram o dano quando levam soco (não morrem);
// - armadilha de espinhos: sobe de tempos em tempos e tira vida (testa a barra de vida e a esquiva);
// - pedras nas bordas;
// - seriemas (etapa 10): mobs pequenos que patrulham, perseguem, bicam, fogem e deixam carne.
// Modelos segundo o MODELAGEM.md: vértices à mão, contorno grosso e toon de 2 tons.
import * as THREE from 'three';
import { criarMaterialCurvado } from './curvatura.js';
import { anelRedondo, criarPecaPorAneis, criarFolha } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, criarPeca, obterGeometria, CONTORNO_DO_CORPO } from './personagem.js';
import { criarMobsDoMapa } from './mobs.js';

const COR_DO_CEU = 0x3a1c14; // céu alaranjado-escuro de fuligem (clima de Cerrado, GDD 13.1)
export const INICIO_DA_NEBLINA_DO_MAPA = 10;
export const FIM_DA_NEBLINA_DO_MAPA = 28;
const TAMANHO_DO_CHAO = 26;
const LADO_DO_LADRILHO = 2;
export const LIMITE_DO_MAPA_DE_TESTE = TAMANHO_DO_CHAO / 2 - 1;
export const POSICAO_INICIAL_NO_MAPA = { x: 0, z: 5 };

const OPCOES_DO_MAPA = { usarCurvatura: true };

// Armadilha de espinhos (segundos de cada fase)
const TEMPO_ESCONDIDA = 1.6;
const TEMPO_DE_AVISO = 0.5; // os espinhos aparecem um pouco e tremem: dá tempo de esquivar
const TEMPO_EM_CIMA = 1.0;
const TEMPO_DESCENDO = 0.3;
const DANO_DA_ARMADILHA = 15;
const RAIO_DA_ARMADILHA = 0.85;

export function criarMapaDeTeste() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(COR_DO_CEU);
  cena.fog = new THREE.Fog(COR_DO_CEU, INICIO_DA_NEBLINA_DO_MAPA, FIM_DA_NEBLINA_DO_MAPA);
  cena.add(new THREE.AmbientLight(0x9a6a5a, 1.4));
  const luz = new THREE.DirectionalLight(0xffc890, 2.1);
  luz.position.set(4, 8, 3);
  cena.add(luz);

  cena.add(criarChao());
  const obstaculos = [];

  // Pedras em volta da arena
  for (const [x, z, tamanho] of [[-8, -6, 1.2], [8, -5, 1], [-7, 6, 0.9], [7, 7, 1.3], [0, -9, 1.4], [-10, 0, 1], [10, 1, 1.1]]) {
    const pedra = new THREE.Group();
    adicionarPecaComContorno(pedra, 'pedra', criarPedra, obterMaterial(0x8a7a6a, OPCOES_DO_MAPA), OPCOES_DO_MAPA, CONTORNO_DO_CORPO);
    pedra.position.set(x, 0, z);
    pedra.scale.setScalar(tamanho);
    pedra.rotation.y = x * 0.7 + z;
    cena.add(pedra);
    obstaculos.push({ x, z, raio: 0.8 * tamanho });
  }

  // Bonecos de treino
  const bonecos = [];
  for (const [x, z] of [[0, -2.5], [-2.8, -3.6], [2.8, -3.6]]) {
    const boneco = criarBonecoDeTreino(x, z);
    cena.add(boneco.grupo);
    bonecos.push(boneco);
    obstaculos.push({ x, z, raio: 0.45 });
  }

  const armadilha = criarArmadilha(4, 1.5); // ao lado do caminho até os bonecos
  cena.add(armadilha.grupo);

  // Seriemas: moram nos cantos da arena, longe do ponto de partida
  const mobsDoMapa = criarMobsDoMapa(cena, [[-6.5, -1], [6.5, -2.5], [-1.5, -8]], OPCOES_DO_MAPA);

  return { cena, obstaculos, bonecos, armadilha, mobsDoMapa };
}

// Chão de ladrilhos em tons de terra e capim dourado
function criarChao() {
  const ladrilhosPorLado = TAMANHO_DO_CHAO / LADO_DO_LADRILHO;
  const geometria = new THREE.PlaneGeometry(TAMANHO_DO_CHAO, TAMANHO_DO_CHAO, ladrilhosPorLado, ladrilhosPorLado).toNonIndexed();
  const corClara = new THREE.Color(0x8a6a3a);
  const corEscura = new THREE.Color(0x6a4a2a);
  const cores = new Float32Array(geometria.attributes.position.count * 3);
  for (let i = 0; i < geometria.attributes.position.count; i++) {
    const indiceDoLadrilho = Math.floor(i / 6);
    const coluna = indiceDoLadrilho % ladrilhosPorLado;
    const linha = Math.floor(indiceDoLadrilho / ladrilhosPorLado);
    const cor = (coluna + linha) % 2 === 0 ? corClara : corEscura;
    cores.set([cor.r, cor.g, cor.b], i * 3);
  }
  geometria.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  const chao = new THREE.Mesh(geometria, criarMaterialCurvado({ vertexColors: true }));
  chao.rotation.x = -Math.PI / 2;
  return chao;
}

// Pedra irregular de 6 lados
const criarPedra = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.8, 0.7).map(([x, z], i) => [x * (i % 2 ? 1.1 : 0.9), z]) },
  { y: 0.5, pontos: anelRedondo(6, 0.7, 0.65).map(([x, z], i) => [x * (i % 3 ? 1 : 1.2), z * (i % 2 ? 0.9 : 1.1)]) },
  { y: 0.95, pontos: [[0.1, -0.05]] },
], { fecharEmbaixo: false });

// ---------- Boneco de treino ----------
// Poste de madeira com um saco de pano no lugar do corpo e da cabeça e uma trave de braços.
// Ao levar soco, balança (como uma mola) e dá um "pulinho" de tamanho.
const criarPoste = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(4, 0.07, 0.07) },
  { y: 1.5, pontos: anelRedondo(4, 0.06, 0.06) },
], { fecharEmbaixo: false });
const criarSaco = () => criarPecaPorAneis([
  { y: 0.55, pontos: anelRedondo(6, 0.2, 0.18) },
  { y: 0.85, pontos: anelRedondo(6, 0.3, 0.26) },
  { y: 1.15, pontos: anelRedondo(6, 0.24, 0.2) },
]);
const criarCabecaDoBoneco = () => criarPecaPorAneis([
  { y: 1.25, pontos: anelRedondo(6, 0.13, 0.12) },
  { y: 1.42, pontos: anelRedondo(6, 0.18, 0.17) },
  { y: 1.6, pontos: [[0, 0]] },
]);
const criarTrave = () => {
  const geometria = criarPecaPorAneis([
    { y: -0.42, pontos: anelRedondo(4, 0.05, 0.05) },
    { y: 0.42, pontos: anelRedondo(4, 0.05, 0.05) },
  ]);
  geometria.rotateZ(Math.PI / 2);
  geometria.translate(0, 1.05, 0);
  return geometria;
};

const RIGIDEZ_DO_BALANCO = 40;
const AMORTECIMENTO_DO_BALANCO = 5;

function criarBonecoDeTreino(x, z) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  const madeira = obterMaterial(0x7a5030, OPCOES_DO_MAPA);
  const pano = obterMaterial(0xc8a868, OPCOES_DO_MAPA);
  const corpo = new THREE.Group(); // a parte que balança (presa no pé do poste)
  adicionarPecaComContorno(corpo, 'bonecoPoste', criarPoste, madeira, OPCOES_DO_MAPA, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(corpo, 'bonecoSaco', criarSaco, pano, OPCOES_DO_MAPA, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(corpo, 'bonecoCabeca', criarCabecaDoBoneco, pano, OPCOES_DO_MAPA, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(corpo, 'bonecoTrave', criarTrave, madeira, OPCOES_DO_MAPA, CONTORNO_DO_CORPO);
  grupo.add(corpo);

  const balanco = { anguloX: 0, anguloZ: 0, velocidadeX: 0, velocidadeZ: 0, pulinho: 0 };

  return {
    grupo,
    x,
    z,
    raio: 0.35,
    // dano: quanto o golpe tirou; frenteX/frenteZ: direção do golpe; forca: 0 (leve) a 1 (pesada)
    receberGolpe(dano, frenteX, frenteZ, forca = 0) {
      const empurrao = 6 + 8 * forca;
      balanco.velocidadeX += frenteZ * empurrao;
      balanco.velocidadeZ -= frenteX * empurrao;
      balanco.pulinho = 1 + forca;
      this.aoLevarGolpe?.(dano, this);
    },
    aoLevarGolpe: null, // a tela coloca aqui o que fazer (mostrar o número do dano)
    atualizar(segundosDesdeUltimoQuadro) {
      // Mola amortecida: volta para o lugar balançando
      balanco.velocidadeX += (-RIGIDEZ_DO_BALANCO * balanco.anguloX - AMORTECIMENTO_DO_BALANCO * balanco.velocidadeX) * segundosDesdeUltimoQuadro;
      balanco.velocidadeZ += (-RIGIDEZ_DO_BALANCO * balanco.anguloZ - AMORTECIMENTO_DO_BALANCO * balanco.velocidadeZ) * segundosDesdeUltimoQuadro;
      balanco.anguloX += balanco.velocidadeX * segundosDesdeUltimoQuadro;
      balanco.anguloZ += balanco.velocidadeZ * segundosDesdeUltimoQuadro;
      corpo.rotation.set(balanco.anguloX * 0.3, 0, balanco.anguloZ * 0.3);
      balanco.pulinho = Math.max(0, balanco.pulinho - segundosDesdeUltimoQuadro * 6);
      corpo.scale.setScalar(1 + 0.08 * balanco.pulinho);
    },
  };
}

// ---------- Armadilha de espinhos ----------
// Chapa de metal no chão com espinhos-folha que sobem: escondida → aviso (tremendo) → em cima (fere) → desce.
const criarChapa = () => criarPecaPorAneis([
  { y: 0.0, pontos: anelRedondo(6, 1.0, 1.0) },
  { y: 0.06, pontos: anelRedondo(6, 0.95, 0.95) },
], { fecharEmbaixo: false });

function criarGeometriaDosEspinhos() {
  // Cada espinho: dois triângulos-folha cruzados (aparecem de qualquer lado)
  const geometrias = [];
  const posicoes = [[0, 0], [0.45, 0.25], [-0.45, 0.25], [0.45, -0.3], [-0.45, -0.3], [0, 0.55], [0, -0.55]];
  for (const [x, z] of posicoes) {
    geometrias.push(criarFolha([[x - 0.1, 0, z], [x + 0.1, 0, z], [x, 0.55, z]]));
    geometrias.push(criarFolha([[x, 0, z - 0.1], [x, 0, z + 0.1], [x, 0.55, z]]));
  }
  return geometrias;
}

function criarArmadilha(x, z) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  adicionarPecaComContorno(grupo, 'armadilhaChapa', criarChapa, obterMaterial(0x4a4a52, OPCOES_DO_MAPA), OPCOES_DO_MAPA, CONTORNO_DO_CORPO);
  const espinhos = new THREE.Group();
  const materialDoEspinho = obterMaterial(0xd8d0c8, OPCOES_DO_MAPA);
  for (const geometria of obterGeometria('espinhosDaArmadilha', criarGeometriaDosEspinhos)) {
    espinhos.add(criarPeca(geometria, materialDoEspinho));
  }
  grupo.add(espinhos);

  let tempo = 0;
  const cicloCompleto = TEMPO_ESCONDIDA + TEMPO_DE_AVISO + TEMPO_EM_CIMA + TEMPO_DESCENDO;
  let estaFerindo = false;

  return {
    grupo,
    x,
    z,
    raio: RAIO_DA_ARMADILHA,
    dano: DANO_DA_ARMADILHA,
    estaFerindo: () => estaFerindo,
    atualizar(segundosDesdeUltimoQuadro) {
      tempo = (tempo + segundosDesdeUltimoQuadro) % cicloCompleto;
      let alturaDosEspinhos = -0.6; // escondidos dentro da chapa
      let tremida = 0;
      estaFerindo = false;
      if (tempo < TEMPO_ESCONDIDA) {
        alturaDosEspinhos = -0.6;
      } else if (tempo < TEMPO_ESCONDIDA + TEMPO_DE_AVISO) {
        alturaDosEspinhos = -0.42; // só as pontinhas aparecem
        tremida = Math.sin(tempo * 60) * 0.02;
      } else if (tempo < TEMPO_ESCONDIDA + TEMPO_DE_AVISO + TEMPO_EM_CIMA) {
        alturaDosEspinhos = 0;
        estaFerindo = true;
      } else {
        const proporcao = (tempo - TEMPO_ESCONDIDA - TEMPO_DE_AVISO - TEMPO_EM_CIMA) / TEMPO_DESCENDO;
        alturaDosEspinhos = -0.6 * proporcao;
      }
      espinhos.position.set(tremida, alturaDosEspinhos, 0);
      espinhos.visible = alturaDosEspinhos > -0.55;
    },
  };
}
