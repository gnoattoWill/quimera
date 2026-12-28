// O correio de casa (versão 1.0.43, etapa R9): a garrafa com bilhete na praia e, depois do final
// verdadeiro, o canto onde a macaquinha mora. Desde a versão 1.1.30 (pedido do dono: sem o Pelicano) a
// garrafa fica lá depois de lida, para reler os bilhetes.
// { grupo, arrumar(), lerSolidos(), listar(), atualizar(segundos) }, em volta do meio da ilha
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { contarBilhetesNovos, lerEntregador, listarBilhetesLidos, viuOFinal } from './historia.js';
import { criarSinal, jaConversou } from './moradores.js';

// ===== Valores para ajustar testando =====
export const LUGAR_DA_GARRAFA = { x: 2.6, z: 0.5 };
export const LUGAR_DELA_EM_CASA = { x: -2.9, z: 0.4 }; // na frente, ao lado da porta
// ========================================

const GARRAFA = { id: 'garrafa', nome: 'Bilhetes', lugar: LUGAR_DA_GARRAFA };
const MACAQUINHA = { id: 'macaquinha', nome: 'Macaquinha', lugar: LUGAR_DELA_EM_CASA };

const criarVidro = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.17, 0.17), luz: 0.85 }, { y: 0.06, pontos: anelRedondo(8, 0.21, 0.21), luz: 0.9 },
  { y: 0.42, pontos: anelRedondo(8, 0.21, 0.21), luz: 1.05 }, { y: 0.56, pontos: anelRedondo(8, 0.08, 0.08), luz: 1.15 },
  { y: 0.74, pontos: anelRedondo(8, 0.075, 0.075), luz: 1.2 },
]);
const criarRolha = () => criarPecaPorAneis([{ y: 0.72, pontos: anelRedondo(7, 0.07, 0.07) }, { y: 0.84, pontos: anelRedondo(7, 0.085, 0.085), luz: 1.1 }]);

export function criarCorreio(opcoes) {
  const grupo = new THREE.Group();
  const garrafa = new THREE.Group();
  garrafa.position.set(LUGAR_DA_GARRAFA.x, 0.16, LUGAR_DA_GARRAFA.z);
  const deitada = new THREE.Group(); // meio enterrada na areia
  deitada.rotation.set(0.5, 0.4, -0.95);
  adicionarPecaComContorno(deitada, 'garrafa-vidro', criarVidro, obterMaterial(0x4fc3a0, opcoes, { brilho: 0x0c4030 }), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(deitada, 'garrafa-rolha', criarRolha, obterMaterial(0xc08a50, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  // O papel aparece como uma etiqueta clara no vidro
  adicionarFolhaComContorno(deitada, 'garrafa-papel', [[-0.11, 0.12, 0.215], [0.11, 0.12, 0.215], [0.11, 0.38, 0.215], [-0.11, 0.38, 0.215]], obterMaterial(0xfff3d0, opcoes), opcoes, 1.12);
  garrafa.add(deitada);
  const sinalDaGarrafa = criarSinal(opcoes);
  sinalDaGarrafa.position.set(LUGAR_DA_GARRAFA.x, 0.95, LUGAR_DA_GARRAFA.z);
  const sinalDela = criarSinal(opcoes);
  sinalDela.position.set(LUGAR_DELA_EM_CASA.x, 2, LUGAR_DELA_EM_CASA.z);
  grupo.add(garrafa, sinalDaGarrafa, sinalDela);
  let tempo = 0;

  const correio = {
    grupo,
    arrumar() {
      const temBilhete = contarBilhetesNovos() > 0;
      const eDela = lerEntregador() === 'macaquinha';
      garrafa.visible = !eDela && (temBilhete || listarBilhetesLidos().length > 0);
      sinalDaGarrafa.visible = !eDela && temBilhete;
      sinalDela.visible = viuOFinal() && (temBilhete || !jaConversou('macaquinha'));
    },
    lerSolidos: () => (viuOFinal() ? [{ ...LUGAR_DELA_EM_CASA, raio: 0.35, altura: 0.35, soBloqueia: true, ehCoqueiro: false }] : []),
    // Com quem dá para falar: [{ id, nome, lugar, temNovidade }]
    listar: () => [...(garrafa.visible ? [{ ...GARRAFA, temNovidade: sinalDaGarrafa.visible }] : []), ...(viuOFinal() ? [{ ...MACAQUINHA, temNovidade: sinalDela.visible }] : [])],
    atualizar(segundos) {
      tempo += segundos;
      for (const sinal of [sinalDaGarrafa, sinalDela]) {
        sinal.scale.y = 1 + Math.sin(tempo * 5) * 0.12;
        sinal.rotation.y = Math.sin(tempo * 2) * 0.5;
      }
      deitada.rotation.x = 0.5 + Math.sin(tempo * 2.4) * 0.05;
    },
  };
  correio.arrumar();
  return correio;
}
