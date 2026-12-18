// NPCs do HUB (GDD 7). Desde a versão 1.0.1 (decisão do dono) só existe o Quadro de missões, no
// Poleiro da harpia: um objeto (não fala), com a águia-harpia pousada em cima. O Ferreiro, o
// Cozinheiro e o Baú de armas saíram (estão no histórico do git, versão 0.20.72).
//
// Cada NPC devolve: { id, modelo, alturaDoNome, harpia, atualizar(segundos) }.
import * as THREE from 'three';
import { anelRedondo, anelChanfrado, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarHarpia, animarHarpiaPousada, devolverAoPoleiro } from './harpia.js';

const OPCOES = { usarCurvatura: true };

function adicionarPeca(pai, nome, criarGeometria, cor, posicaoX = 0, posicaoY = 0, posicaoZ = 0, contorno = CONTORNO_DOS_DETALHES, brilho = 0x000000) {
  adicionarPecaComContorno(pai, nome, criarGeometria, obterMaterial(cor, OPCOES, { brilho }), OPCOES, contorno, posicaoX, posicaoY, posicaoZ);
}

// Igual a adicionarPeca, mas girada (a peça e o contorno giram juntos dentro de um grupo)
function adicionarPecaGirada(pai, nome, criarGeometria, cor, posicaoX, posicaoY, posicaoZ, giroX, giroY, giroZ, contorno = CONTORNO_DOS_DETALHES) {
  const grupo = new THREE.Group();
  grupo.position.set(posicaoX, posicaoY, posicaoZ);
  grupo.rotation.set(giroX, giroY, giroZ);
  adicionarPeca(grupo, nome, criarGeometria, cor, 0, 0, 0, contorno);
  pai.add(grupo);
}

// Bastão facetado vertical (cabos, agulhas, postes): de y = 0 até comprimento
function criarBastao(raioDeBaixo, raioDeCima, comprimento, lados = 5) {
  return criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(lados, raioDeBaixo, raioDeBaixo) },
    { y: comprimento, pontos: raioDeCima > 0 ? anelRedondo(lados, raioDeCima, raioDeCima) : [[0, 0]] },
  ]);
}

// Caixa facetada (quinas chanfradas), com a base em y = 0
function criarCaixa(largura, altura, profundidade, chanfro = 0.02) {
  const anel = anelChanfrado(largura / 2, profundidade / 2, chanfro);
  return criarPecaPorAneis([
    { y: 0, pontos: anel },
    { y: altura, pontos: anel },
  ]);
}

// ---------- Cada NPC ----------

// Quadro de missões no Poleiro da harpia: um poste grosso com o quadro pregado na frente e,
// no alto, a travessa onde a águia-harpia fica pousada
function criarQuadroDeMissoes() {
  const modelo = new THREE.Group();
  const madeira = 0x7a5432;
  adicionarPeca(modelo, 'npc-postePoleiro', () => criarBastao(0.1, 0.075, 2.75, 6), madeira, 0, 0, -0.12, CONTORNO_DO_CORPO);
  adicionarPeca(modelo, 'npc-travessaDoPoleiro', () => criarCaixa(1.0, 0.09, 0.12, 0.02), 0x6a4428, 0, 2.66, -0.12, CONTORNO_DO_CORPO);
  // Escoras da travessa
  for (const lado of [-1, 1]) {
    adicionarPecaGirada(modelo, 'npc-escora', () => criarBastao(0.03, 0.03, 0.42, 4), 0x6a4428, lado * 0.04, 2.33, -0.12, 0, 0, -lado * 0.8);
  }
  adicionarPeca(modelo, 'npc-quadroTabua', () => criarCaixa(1.5, 1.0, 0.08, 0.02), 0x9a7040, 0, 0.85, 0, CONTORNO_DO_CORPO);
  // Papéis pregados (cartazes de missão), um pouco tortos
  const papeis = [[-0.42, 1.3, 0.08, 0xf4ead0], [0.05, 1.42, -0.06, 0xfff4d6], [0.45, 1.25, 0.12, 0xe8d8a8], [-0.15, 1.08, -0.1, 0xf8e8c0]];
  for (const [posicaoX, posicaoY, giro, cor] of papeis) {
    adicionarPecaGirada(modelo, 'npc-papel', () => criarCaixa(0.32, 0.38, 0.01, 0.005), cor, posicaoX, posicaoY - 0.19, 0.05, 0, 0, giro);
  }
  // A águia-harpia pousada na travessa
  const harpia = criarHarpia(OPCOES);
  harpia.poleiro = { pai: modelo, posicao: new THREE.Vector3(0, 2.75, -0.12), escala: 0.95 };
  devolverAoPoleiro(harpia);
  return {
    id: 'quadroDeMissoes', modelo, alturaDoNome: 2.2, harpia,
    animarObjeto: (tempo) => animarHarpiaPousada(harpia, tempo),
  };
}

const CRIADORES = {
  quadroDeMissoes: criarQuadroDeMissoes,
};

// Ids de todos os NPCs (o visualizador usa: index.html?visualizar=quadroDeMissoes)
export const IDS_DOS_NPCS = Object.keys(CRIADORES);

// Cria o modelo do NPC com o id dado e a animação dele
export function criarNpc(id) {
  const npc = CRIADORES[id]();
  let tempo = Math.random() * 10;
  return {
    id,
    modelo: npc.modelo,
    alturaDoNome: npc.alturaDoNome, // onde o nome aparece, acima do objeto
    harpia: npc.harpia ?? null, // a águia-harpia do Poleiro (só no Quadro de missões)
    atualizar(segundosDesdeUltimoQuadro) {
      tempo += segundosDesdeUltimoQuadro;
      npc.animarObjeto?.(tempo);
    },
  };
}
