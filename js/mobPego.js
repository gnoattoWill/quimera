// Bicho capturado (versão 0.20.70, decisão do dono; GDD 9.0.4):
// - Capturar (versão 1.0.4): de mãos vazias, o toque dá um TAPA de mão aberta (tapa.js); o
//   bicho que o tapa acerta é pego (capturarMob). Não pega mais sozinho ao encostar.
// - Atacar: com o bicho na mão, cada toque bate com ele, como uma espada (combos.js); o 5º é um giro que espalha o golpe dele
//   (golpeEspalhado.js).
// - Trocar (versão 1.1.37, pedido do dono: sem as touquinhas, ele leva um bicho só): tocar perto de um tonto, fora do meio de
//   um combo, pega o novo; o da mão some numa fumaça.
// - Jogar: deslizar para baixo joga o bicho no inimigo (versão 1.0.29) ou, sem ninguém, no mar
//   (jogarMobPegoNoMar).
// - Não gasta nem cai quando o jogador apanha (versão 1.0.81, pedidos do dono): só sai da mão jogado, ou quando
//   ele perde a partida.
// - O bicho continua na mão de uma onda para a outra (a tela não o guarda).
// Enquanto está na mão, o mob não é alvo nem ataca: quem o coloca no lugar é este arquivo.
import * as THREE from 'three';
import { JANELA_DO_COMBO } from './combate.js';
import { DIFERENCA_DE_ALTURA_PARA_ACERTAR } from './terreno.js';

const ALCANCE_DA_TROCA = 2; // metros até a borda do bicho tonto, com outro na mão

// Reaproveitados (nada é criado a cada quadro)
const posicaoDaMao = new THREE.Vector3();
const giroDoEixo = new THREE.Quaternion();
const posicaoDaPegada = new THREE.Vector3();

// O mob pode ser pego por um tapa? (tapa.js mede a distância e a frente)
export function podeSerCapturadoPeloTapa(mob) {
  return Boolean(mob.podeSerPego?.());
}

// O personagem pega o mob (acertado pelo tapa, ou derrotado pelo bicho que ele já tinha)
export function capturarMob(combate, jogador, mob) {
  if (combate.mobPego) return;
  mob.serPego();
  porNaMao(combate, jogador, mob);
}

// mob: já capturado
function porNaMao(combate, jogador, mob) {
  combate.mobPego = { mob };
  // O peixe faz o papel da lâmina: o eixo do golpe passa a mandar nas mãos
  jogador.juntas.eixoNasMaos = jogador.juntas.eixoDoGolpe;
  jogador.juntas.carregaComoSaco = Boolean(mob.partes.ehSaco); // o polvo: pelos tentáculos, com a cabeça nas costas
}

// O bicho tonto que o toque pega com a mão cheia (de qualquer lado), ou null. No meio do combo, não: o toque é um golpe
export function acharBichoParaTrocar(combate, jogador, mobs) {
  if (!combate.mobPego?.mob.estaPego || combate.golpe || combate.tempoDesdeOGolpe <= JANELA_DO_COMBO || combate.comboNoAr || combate.tempoAtordoado > 0 || combate.empurrao) return null;
  const posicao = jogador.modelo.position;
  let maisPerto = null;
  let menorFolga = ALCANCE_DA_TROCA;
  for (const mob of mobs) {
    if (!podeSerCapturadoPeloTapa(mob) || Math.abs(mob.modelo.position.y - posicao.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) continue;
    const folga = Math.hypot(mob.x - posicao.x, mob.z - posicao.z) - (mob.raio || 0);
    if (folga > menorFolga) continue;
    menorFolga = folga;
    maisPerto = mob;
  }
  return maisPerto;
}

export function trocarBicho(combate, jogador, novo) {
  const { mob } = combate.mobPego;
  soltarDaMao(combate, jogador);
  mob.sumirNaFumaca();
  capturarMob(combate, jogador, novo);
}

// Joga o bicho no MAR (versão 1.0.12), num arco, na direção em que o personagem está virado; ao cair
// na água ele some (conta como derrotado; mobs.js, jogarNoMar).
// acharLugarNoMar(x, z, saida): o ponto no mar (a tela sabe onde fica a ilha).
// Devolve true se jogou.
export function jogarMobPegoNoMar(combate, jogador, acharLugarNoMar) {
  const pego = combate.mobPego;
  if (!pego || !pego.mob.estaPego || combate.tempoAtordoado > 0 || combate.empurrao) return false;
  const mob = pego.mob;
  soltarDaMao(combate, jogador);
  const posicao = mob.modelo.position;
  const frenteX = jogador.modelo.position.x + Math.sin(jogador.anguloDoCorpo) * DISTANCIA_PARA_MIRAR_NO_MAR;
  const frenteZ = jogador.modelo.position.z + Math.cos(jogador.anguloDoCorpo) * DISTANCIA_PARA_MIRAR_NO_MAR;
  mob.jogarNoMar(posicao.x, posicao.y, posicao.z, acharLugarNoMar(frenteX, frenteZ, lugarNoMar));
  combate.arremessoNoMar = 0; // a pose do arremesso (atualizarArremessoNoMar)
  return true;
}
const lugarNoMar = { x: 0, y: 0, z: 0 }; // reaproveitado

// Versão 1.0.28 (etapa R1): segurando com o bicho na mão, virado para o chefe, o bicho é jogado
// NELE em vez de no mar (o arco segue o chefe; ao chegar, aoChegar(mob) e o bicho explode).
// alvo: { x, z, modelo }. Devolve true se jogou.
export function jogarMobPegoNoAlvo(combate, jogador, alvo, aoChegar) {
  const pego = combate.mobPego;
  if (!pego || !pego.mob.estaPego || combate.tempoAtordoado > 0 || combate.empurrao) return false;
  const mob = pego.mob;
  soltarDaMao(combate, jogador);
  const posicao = mob.modelo.position;
  mob.jogarNoAlvo(posicao.x, posicao.y, posicao.z, alvo, aoChegar);
  combate.arremessoNoMar = 0; // a mesma pose do arremesso
  return true;
}
const DISTANCIA_PARA_MIRAR_NO_MAR = 30; // metros: um ponto bem à frente, para achar a beira daquele lado
const DURACAO_DO_ARREMESSO_NO_MAR = 0.4; // segundos da pose

// Pose do arremesso, por cima da animação: os dois braços lá no alto descem para a frente
export function atualizarArremessoNoMar(combate, jogador, segundos) {
  if (combate.arremessoNoMar === null || combate.arremessoNoMar === undefined) return;
  combate.arremessoNoMar += segundos;
  const fracao = combate.arremessoNoMar / DURACAO_DO_ARREMESSO_NO_MAR;
  if (fracao >= 1 || !jogador.juntas) {
    combate.arremessoNoMar = null;
    return;
  }
  const partes = jogador.juntas;
  const giro = -2.9 + 1.7 * Math.min(1, fracao * 2); // de cima da cabeça até na frente
  const peso = fracao < 0.5 ? 1 : 1 - (fracao - 0.5) * 2; // volta ao normal na segunda metade
  for (const ombro of [partes.ombroDireito, partes.ombroEsquerdo]) ombro.rotation.x += (giro - ombro.rotation.x) * peso;
  partes.tronco.rotation.x += (0.25 * Math.min(1, fracao * 2) - partes.tronco.rotation.x) * peso;
}

// A cada quadro, DEPOIS de atualizarCombate (a pose do golpe já está pronta): põe o bicho na mão,
// no lugar da lâmina.
export function atualizarMobPego(combate, jogador) {
  const pego = combate.mobPego;
  if (!pego) return;
  const mob = pego.mob;
  // O mapa recomeçou (o mob voltou para casa): só esquece o bicho
  if (!mob.capturado) {
    soltarDaMao(combate, jogador);
    return;
  }
  // Desmaiado: solta
  if (!combate.estaEmModoDeAtaque) {
    soltarMobPego(combate, jogador);
    return;
  }
  colocarComoArma(jogador, mob);
}

// Perde o bicho (perdeu a partida): ele cai atordoado e volta a lutar
export function soltarMobPego(combate, jogador) {
  const pego = combate.mobPego;
  if (!pego) return;
  soltarDaMao(combate, jogador);
  pego.mob.soltarPego();
}

// ---------- Ajudantes ----------

// Quanto falta girar da frente do corpo até o ponto (0 = bem na frente), descontando a largura do alvo
export function medirDesvioDaFrente(anguloDoCorpo, posicao, alvo) {
  const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z);
  const diferenca = Math.atan2(alvo.x - posicao.x, alvo.z - posicao.z) - anguloDoCorpo;
  return Math.max(0, Math.abs(Math.atan2(Math.sin(diferenca), Math.cos(diferenca))) - Math.atan2(alvo.raio || 0, distancia));
}

// O bicho sai da mão (não muda o mob)
function soltarDaMao(combate, jogador) {
  combate.mobPego = null;
  if (jogador.juntas) jogador.juntas.eixoNasMaos = null;
}

// Bicho no lugar da lâmina, girando junto com o eixo em cada golpe. Do modelo dele vêm (partes):
// - pegada: a junta que fica na mão; giroNaMao: o giro que leva a cabeça dele para a ponta da lâmina (-y no eixo).
function colocarComoArma(jogador, mob) {
  const eixo = jogador.juntas.eixoDoGolpe;
  mob.partes.pesoNoOmbro = jogador.juntas.pesoNoOmbro ?? 1; // golpeando, o saco estica
  // A pose deste quadro já foi feita: atualiza as matrizes para o bicho não ficar um quadro atrás
  jogador.modelo.updateMatrixWorld(true);
  eixo.getWorldPosition(posicaoDaMao);
  eixo.getWorldQuaternion(giroDoEixo);
  mob.posicionarPego(posicaoDaMao.x, posicaoDaMao.y, posicaoDaMao.z, jogador.anguloDoCorpo);
  mob.modelo.quaternion.copy(giroDoEixo);
  mob.modelo.quaternion.multiply(mob.partes.giroNaMao);
  // Agora arrasta o corpo todo para o ponto de segurar ficar bem na mão
  mob.modelo.updateMatrixWorld(true);
  mob.partes.pegada.getWorldPosition(posicaoDaPegada);
  mob.modelo.position.x += posicaoDaMao.x - posicaoDaPegada.x;
  mob.modelo.position.y += posicaoDaMao.y - posicaoDaPegada.y;
  mob.modelo.position.z += posicaoDaMao.z - posicaoDaPegada.z;
  mob.x = mob.modelo.position.x;
  mob.z = mob.modelo.position.z;
}
