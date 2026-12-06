// Arena do Capelobo (etapa 11): área aberta para a luta com o primeiro chefe.
// Provisória até o mapa grande do Cerrado (etapa 18). Clima da "Chapada das Caldeiras" (GDD 13.1):
// céu de fuligem, chão de terra queimada, pedras em volta e cupinzeiros gigantes que viraram
// chaminés de fornalhas mortas (com canos de latão).
// Modelos segundo o MODELAGEM.md: vértices à mão, contorno grosso e toon de 2 tons.
import * as THREE from 'three';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { OPCOES_DOS_MAPAS, criarCenaDoMapa, criarChao, adicionarPedras } from './cenario.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarMobsDoMapa } from './mobs.js';
import { criarCapelobo } from './chefes.js';
import { criarPontosDeColeta } from './materiais.js';

const COR_DO_CEU = 0x2a1410;
const INICIO_DA_NEBLINA = 11;
const FIM_DA_NEBLINA = 30;
const TAMANHO_DO_CHAO = 30;
const LIMITE_DA_ARENA = TAMANHO_DO_CHAO / 2 - 1.5;
const POSICAO_DO_CAPELOBO = { x: 0, z: -4 };
const QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR = 2;

// Cupinzeiro-chaminé: monte de terra irregular afinando para cima, com um cano de latão no topo
const criarCupinzeiro = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 1.0, 0.9).map(([x, z], i) => [x * (i % 2 ? 1.1 : 0.9), z]) },
  { y: 0.9, pontos: anelRedondo(7, 0.75, 0.7).map(([x, z], i) => [x + (i % 3 ? 0 : 0.08), z]) },
  { y: 1.9, pontos: anelRedondo(7, 0.5, 0.48).map(([x, z]) => [x + 0.06, z]) },
  { y: 2.8, pontos: anelRedondo(7, 0.28, 0.26).map(([x, z]) => [x + 0.1, z - 0.05]) },
], { fecharEmbaixo: false });
const criarCanoDeLatao = () => criarPecaPorAneis([
  { y: 2.6, pontos: anelRedondo(6, 0.16, 0.16).map(([x, z]) => [x + 0.1, z - 0.05]) },
  { y: 3.3, pontos: anelRedondo(6, 0.16, 0.16).map(([x, z]) => [x + 0.1, z - 0.05]) },
  { y: 3.4, pontos: anelRedondo(6, 0.24, 0.24).map(([x, z]) => [x + 0.1, z - 0.05]) },
  { y: 3.5, pontos: anelRedondo(6, 0.24, 0.24).map(([x, z]) => [x + 0.1, z - 0.05]) },
], { fecharEmbaixo: false, fecharEmCima: false });

function adicionarCupinzeiros(cena, obstaculos, lista) {
  for (const [x, z, tamanho] of lista) {
    const cupinzeiro = new THREE.Group();
    adicionarPecaComContorno(cupinzeiro, 'cupinzeiro', criarCupinzeiro, obterMaterial(0x9a5a3a, OPCOES_DOS_MAPAS), OPCOES_DOS_MAPAS, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(cupinzeiro, 'cano-do-cupinzeiro', criarCanoDeLatao, obterMaterial(0xb8863a, OPCOES_DOS_MAPAS), OPCOES_DOS_MAPAS, CONTORNO_DOS_DETALHES);
    cupinzeiro.position.set(x, 0, z);
    cupinzeiro.scale.setScalar(tamanho);
    cupinzeiro.rotation.y = x + z;
    cena.add(cupinzeiro);
    obstaculos.push({ x, z, raio: 0.9 * tamanho });
  }
}

// Devolve o mapa no formato que a tela de missão usa (ver telaDeMissao.js)
export function criarArenaDoCapelobo() {
  const cena = criarCenaDoMapa({
    corDoCeu: COR_DO_CEU, inicioDaNeblina: INICIO_DA_NEBLINA, fimDaNeblina: FIM_DA_NEBLINA,
    corDaLuzAmbiente: 0x8a5a4a, corDoSol: 0xffa870,
  });
  cena.add(criarChao(TAMANHO_DO_CHAO, 2, 0x7a5232, 0x5e3c24));
  const obstaculos = [];
  // Pedras fazendo a borda da arena e cupinzeiros-chaminés espalhados (servem de cobertura)
  adicionarPedras(cena, obstaculos, [
    [-12, -10, 1.6], [-4, -13, 1.4], [5, -13, 1.7], [12, -9, 1.5], [13, 0, 1.3],
    [12, 9, 1.6], [4, 13, 1.2], [-5, 13, 1.5], [-12, 10, 1.4], [-13, 1, 1.6],
  ], 0x7a6a5e);
  adicionarCupinzeiros(cena, obstaculos, [[-7, -3, 1], [7.5, 2, 0.9], [-4, 7, 0.8]]);

  // Nenhuma seriema de começo: ficam guardadas para o Capelobo invocar
  const mobsDoMapa = criarMobsDoMapa(cena, [], OPCOES_DOS_MAPAS, QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR);
  const pontosDeColeta = criarPontosDeColeta(cena, obstaculos, [
    ['sucata', -9, 6], ['ervaMedicinal', 9, -4], ['fungoDeArvore', 5, 8], ['sucata', -8, -8],
  ], OPCOES_DOS_MAPAS);
  const chefe = criarCapelobo(cena, POSICAO_DO_CAPELOBO.x, POSICAO_DO_CAPELOBO.z, OPCOES_DOS_MAPAS);

  return {
    cena,
    obstaculos,
    limite: LIMITE_DA_ARENA,
    posicaoInicial: { x: 0, z: 9 },
    anguloInicial: Math.PI, // olhando para o Capelobo
    inicioDaNeblina: INICIO_DA_NEBLINA,
    fimDaNeblina: FIM_DA_NEBLINA,
    bonecos: [],
    armadilhas: [],
    mobsDoMapa,
    pontosDeColeta,
    chefe,
    // Toda vez que o jogador entra, o Capelobo está de pé de novo e as seriemas guardadas
    reiniciar() {
      mobsDoMapa.reiniciar();
      chefe.reiniciar();
    },
  };
}
