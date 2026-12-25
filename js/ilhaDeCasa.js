// A ilha de casa (versão 1.0.53, pedido do dono: "parecida com o hub do Greedy Cave, onde você desliza
// pra um lado e pro outro para passar por diferentes partes do mapa"): comprida, com 3 partes lado a
// lado (versão 1.0.77, pedido do dono; eram 4): a Casa à esquerda, a Praia com a ostra no meio do mapa
// (0, 0), de onde sai a passagem para a ilha 1, e a Praça à direita.
// O chão, a trilha, as pedras e os coqueiros estão desenhados em mapasDoMundo.js (versão 1.1.12); aqui só se montam. O que
// há em cada parte é hub.js, moradores.js e correio.js, e quem anda por elas, passeioEmCasa.js.
import * as THREE from 'three';
import { criarCoqueiro, criarPedraSolta } from './ilhas.js';
import { criarPisoDoMapa } from './ilhaDeBlocos.js';
import { MAPAS } from './mapasDoMundo.js';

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
const SO_AREIA = 8.3; // metros do meio: daqui para fora nascem conchas e pedrinhas. A grama é das decorações

// No formato dos modelos de ilha (ilhas.js). Nada aqui quebra: em casa não se luta
export function criarModeloDeCasa(paleta, opcoes) {
  const grupo = new THREE.Group();
  const { pedras, coqueiros } = MAPAS.casa;
  const estaNaAreia = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - FIM_DE_CASA), z) > SO_AREIA;
  const { malha, ...piso } = criarPisoDoMapa(paleta, opcoes, 'casa', estaNaAreia);
  grupo.add(malha);
  for (const [x, z, giro] of coqueiros) {
    const coqueiro = criarCoqueiro(paleta, opcoes);
    coqueiro.position.set(x, 0, z);
    coqueiro.rotation.y = giro;
    grupo.add(coqueiro);
  }
  for (const [x, z, tamanho, altura, giro] of pedras) {
    const pedra = criarPedraSolta(paleta, opcoes);
    pedra.position.set(x, 0, z);
    pedra.scale.set(tamanho, altura, tamanho);
    pedra.rotation.y = giro;
    grupo.add(pedra);
  }
  return { grupo, solidosLocais: [], malhasQueEscondem: [], buracosLocais: [], ...piso };
}
