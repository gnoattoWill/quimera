// Mapa de teste (etapa 8): arena pequena para testar o combate.
// - bonecos de treino: balançam e mostram o dano quando levam golpe (não morrem);
// - armadilha de espinhos: sobe de tempos em tempos e tira vida (testa a barra de vida e a esquiva);
// - é uma ilha (água em volta), com pedras espalhadas;
// - seriemas (etapa 10): mobs pequenos que patrulham, perseguem, bicam, fogem e deixam carne;
// - pontos de coleta (etapa 14): sucata de latão, erva medicinal e fungo de árvore.
// Modelos segundo o MODELAGEM.md: vértices à mão, contorno grosso e toon de 2 tons.
import * as THREE from 'three';
import { anelRedondo, criarPecaPorAneis, criarFolha } from './geometriaFacetada.js';
import { adicionarCeuDeCores, COR_DO_HORIZONTE_DO_CERRADO } from './ceu.js';
import { OPCOES_DOS_MAPAS, criarCenaDoMapa, criarChao, adicionarPedras, adicionarAguaEmVolta } from './cenario.js';
import { obterMaterial, adicionarPecaComContorno, criarPeca, obterGeometria, CONTORNO_DO_CORPO } from './personagem.js';
import { criarMobsDoMapa } from './mobs.js';
import { criarPontosDeColeta } from './materiais.js';

const INICIO_DA_NEBLINA_DO_MAPA = 10;
const FIM_DA_NEBLINA_DO_MAPA = 28;
const TAMANHO_DO_CHAO = 26;
const LIMITE_DO_MAPA_DE_TESTE = TAMANHO_DO_CHAO / 2 - 1;
const OPCOES_DO_MAPA = OPCOES_DOS_MAPAS;

// Armadilha de espinhos (segundos de cada fase)
const TEMPO_ESCONDIDA = 1.6;
const TEMPO_DE_AVISO = 0.5; // os espinhos aparecem um pouco e tremem: dá tempo de esquivar
const TEMPO_EM_CIMA = 1.0;
const TEMPO_DESCENDO = 0.3;
const DANO_DA_ARMADILHA = 15;
const RAIO_DA_ARMADILHA = 0.85;

// Devolve o mapa no formato que a tela de missão usa (ver telaDeMissao.js)
export function criarMapaDeTeste() {
  const cena = criarCenaDoMapa({ corDoCeu: COR_DO_HORIZONTE_DO_CERRADO, inicioDaNeblina: INICIO_DA_NEBLINA_DO_MAPA, fimDaNeblina: FIM_DA_NEBLINA_DO_MAPA });
  cena.add(criarChao(TAMANHO_DO_CHAO, 2, 0x8a6a3a, 0x6a4a2a));
  adicionarAguaEmVolta(cena, TAMANHO_DO_CHAO);
  adicionarCeuDeCores(cena, 'cerrado'); // é uma ilha, como todo mapa de missão
  const obstaculos = [];
  adicionarPedras(cena, obstaculos, [[-8, -6, 1.2], [8, -5, 1], [-7, 6, 0.9], [7, 7, 1.3], [0, -9, 1.4], [-10, 0, 1], [10, 1, 1.1]]);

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

  // Seriemas: moram nos cantos, longe dos bonecos e do ponto de partida (não atrapalham o treino)
  const mobsDoMapa = criarMobsDoMapa(cena, [[-9, 3], [9, -6], [-8, -9]], OPCOES_DO_MAPA);

  // Pontos de coleta espalhados (2 de cada)
  const pontosDeColeta = criarPontosDeColeta(cena, obstaculos, [
    ['sucata', -4, 2], ['sucata', 5, -9], ['ervaMedicinal', -6, -2], ['ervaMedicinal', 6, 4], ['fungoDeArvore', -3, 8], ['fungoDeArvore', 3, 9],
  ], OPCOES_DO_MAPA);

  return {
    cena,
    obstaculos,
    limite: LIMITE_DO_MAPA_DE_TESTE,
    posicaoInicial: { x: 0, z: 5 },
    anguloInicial: Math.PI, // de costas para a câmera, olhando para os bonecos
    inicioDaNeblina: INICIO_DA_NEBLINA_DO_MAPA,
    fimDaNeblina: FIM_DA_NEBLINA_DO_MAPA,
    bonecos,
    armadilhas: [armadilha],
    mobsDoMapa,
    pontosDeColeta,
    chefe: null,
  };
}

// ---------- Arena de treino de combos (versão 0.20.18, decisão do dono) ----------
// Arena redonda e lisa, só com um boneco no meio: sem mobs, armadilha nem coleta (GDD 13).
const TAMANHO_DA_ARENA = 18;

export function criarArenaDeTreino() {
  const cena = criarCenaDoMapa({ corDoCeu: COR_DO_HORIZONTE_DO_CERRADO, inicioDaNeblina: INICIO_DA_NEBLINA_DO_MAPA, fimDaNeblina: FIM_DA_NEBLINA_DO_MAPA });
  cena.add(criarChao(TAMANHO_DA_ARENA, 2, 0x8a6a3a, 0x6a4a2a));
  adicionarAguaEmVolta(cena, TAMANHO_DA_ARENA);
  adicionarCeuDeCores(cena, 'cerrado');
  const obstaculos = [];
  // Pedras só na beirada, para marcar a arena
  adicionarPedras(cena, obstaculos, [[-7, -7, 1], [7, -7, 1.1], [-7.5, 6.5, 0.9], [7.5, 6.5, 1]]);
  const boneco = criarBonecoDeTreino(0, -1.5);
  cena.add(boneco.grupo);
  obstaculos.push({ x: 0, z: -1.5, raio: 0.45 });
  return {
    cena,
    obstaculos,
    limite: TAMANHO_DA_ARENA / 2 - 1,
    posicaoInicial: { x: 0, z: 2.5 },
    anguloInicial: Math.PI, // olhando para o boneco
    inicioDaNeblina: INICIO_DA_NEBLINA_DO_MAPA,
    fimDaNeblina: FIM_DA_NEBLINA_DO_MAPA,
    bonecos: [boneco],
    armadilhas: [],
    mobsDoMapa: criarMobsDoMapa(cena, [], OPCOES_DO_MAPA),
    pontosDeColeta: criarPontosDeColeta(cena, obstaculos, [], OPCOES_DO_MAPA),
    chefe: null,
  };
}

// ---------- Boneco de treino ----------
// Poste de madeira com um saco de pano no lugar do corpo e da cabeça e uma trave de braços.
// Ao levar golpe, balança (como uma mola) e dá um "pulinho" de tamanho.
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
    receberGolpe(dano, frenteX, frenteZ, forca = 0) { // boneco: todos os tipos de dano valem igual
      const empurrao = 6 + 8 * forca;
      balanco.velocidadeX += frenteZ * empurrao;
      balanco.velocidadeZ -= frenteX * empurrao;
      balanco.pulinho = 1 + forca;
      this.aoLevarGolpe?.(dano, this);
    },
    aoLevarGolpe: null, // a tela coloca aqui o que fazer (mostrar o número do dano)
    // Treino de combos: botão de reiniciar o boneco (para de balançar na hora)
    reiniciar() {
      Object.assign(balanco, { anguloX: 0, anguloZ: 0, velocidadeX: 0, velocidadeZ: 0, pulinho: 0 });
      corpo.rotation.set(0, 0, 0);
      corpo.scale.setScalar(1);
    },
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
