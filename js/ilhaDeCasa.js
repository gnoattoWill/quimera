// A ilha de casa (versão 1.0.53, pedido do dono: "parecida com o hub do Greedy Cave, onde você desliza
// pra um lado e pro outro para passar por diferentes partes do mapa"): comprida, com 3 partes lado a
// lado (versão 1.0.77, pedido do dono; eram 4): a Casa à esquerda, a Praia com a ostra no meio do mapa
// (0, 0), de onde sai a passagem para a ilha 1, e a Praça à direita.
// Só o desenho do chão e das plantas; o que há em cada parte é hub.js, moradores.js e correio.js, e
// quem anda por elas, passeioEmCasa.js.
import * as THREE from 'three';
import { criarCoqueiro, criarPedraSolta } from './ilhas.js';
import { criarPisoFixo } from './ilhaDeBlocos.js';
import { criarGradeFixa, medirAteOMeio, TAMANHO_DO_BLOCO } from './sorteioDaIlha.js';

const METROS_ENTRE_PARTES = 9;
export const PARTES_DE_CASA = [
  { id: 'casa', nome: 'Casa', x: -METROS_ENTRE_PARTES },
  { id: 'praia', nome: 'Praia', x: 0 },
  { id: 'praca', nome: 'Praça', x: METROS_ENTRE_PARTES },
];
// De onde até onde vai a parte reta da ilha (x); depois vêm as pontas redondas
export const COMECO_DE_CASA = -METROS_ENTRE_PARTES;
export const FIM_DE_CASA = METROS_ENTRE_PARTES;
export const Z_DA_TRILHA = 1.9; // onde o macaquinho anda de uma parte para a outra
// O chão de blocos (versão 1.1.10)
const ATE_ONDE_VAI_A_GRAMA = 7.3; // metros do meio até o centro do bloco
const ALTURA_DO_PISO = -0.055; // a trilha fica quase no 0, embaixo da sombra do macaquinho e dos tapetes
const ENTRE_PLACAS = 1.5; // metros: a trilha
// [x, z, giro] e [x, z, tamanho, altura]
export const COQUEIROS = [[-13.6, -4.6, 0.6], [-12.4, -7, 2.4], [-5.4, -6.8, 1.4], [-3.9, -7.9, 3.6], [3.9, -7.7, 5.2], [5.2, -7, 0.4], [13.4, -7.2, 0.2], [15, -4.6, 2.2]];
export const PEDRAS = [[-14.4, -1.8, 0.8, 1.1], [-6.3, -5, 0.7, 0.9], [4.5, -4.6, 0.8, 1.1], [12.4, -5.6, 0.9, 1.3]];

// A trilha de placas de areia: passa pelas 3 partes, sobe até a porta da casa e até a passagem
function listarPlacasDaTrilha() {
  const placas = [];
  for (let x = COMECO_DE_CASA; x <= FIM_DE_CASA; x += ENTRE_PLACAS) placas.push([x, Z_DA_TRILHA]);
  for (const [x, quantas] of [[COMECO_DE_CASA, 1], [0, 5]]) {
    for (let i = 1; i <= quantas; i++) placas.push([x, Z_DA_TRILHA - i * ENTRE_PLACAS]);
  }
  return placas;
}

// No formato dos modelos de ilha (ilhas.js). Nada aqui quebra: em casa não se luta
export function criarModeloDeCasa(paleta, opcoes) {
  const grupo = new THREE.Group();
  const grade = criarGradeFixa(FIM_DE_CASA);
  const trilha = listarPlacasDaTrilha();
  const temTapete = (coluna, linha) => medirAteOMeio(coluna * TAMANHO_DO_BLOCO, linha * TAMANHO_DO_BLOCO, FIM_DE_CASA) <= ATE_ONDE_VAI_A_GRAMA;
  // Enfeites do chão só na areia: a grama é das decorações
  const { malha, mapaDaCosta } = criarPisoFixo(paleta, opcoes, { grade, trilha, temTapete }, (x, z) => medirAteOMeio(x, z, FIM_DE_CASA) > ATE_ONDE_VAI_A_GRAMA + 1);
  malha.position.y = ALTURA_DO_PISO;
  grupo.add(malha);
  for (const [x, z, giro] of COQUEIROS) {
    const coqueiro = criarCoqueiro(paleta, opcoes);
    coqueiro.position.set(x, 0, z);
    coqueiro.rotation.y = giro;
    grupo.add(coqueiro);
  }
  for (const [x, z, tamanho, altura] of PEDRAS) {
    const pedra = criarPedraSolta(paleta, opcoes);
    pedra.position.set(x, 0, z);
    pedra.scale.set(tamanho, altura, tamanho);
    pedra.rotation.y = x;
    grupo.add(pedra);
  }
  return { grupo, solidosLocais: [], malhasQueEscondem: [], buracosLocais: [], grade, mapaDaCosta };
}
