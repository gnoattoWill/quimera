// Bicho capturado (versão 0.20.70, decisão do dono; GDD 9.0.4):
// - Capturar (versão 1.0.4): de mãos vazias, o toque dá um TAPA de mão aberta (tapa.js); o
//   bicho que o tapa acerta é pego (capturarMob). Não pega mais sozinho ao encostar.
// - Atacar: com o bicho na mão, cada toque usa o ataque dele: o peixe (o único bicho desde a versão 1.0.80)
//   é segurado pelo rabo e bate como uma espada (o combo de combos.js).
// - Jogar: deslizar para baixo joga o bicho no inimigo (versão 1.0.29) ou, sem ninguém, no mar
//   (jogarMobPegoNoMar).
// - Não gasta nem cai quando o jogador apanha (versão 1.0.81, pedidos do dono): só sai da mão jogado, ou quando
//   ele perde a partida.
// - O bicho continua na mão de uma onda para a outra (a tela não o guarda).
// Enquanto está na mão, o mob não é alvo nem ataca: quem o coloca no lugar é este arquivo.
import * as THREE from 'three';
import { GIRO_COMO_ARMA } from './peixe.js';

// ===== Valores para ajustar testando =====
// O dano de cada golpe, vezes o DANO_DO_GOLPE (combos.js)
const MULTIPLICADOR_DO_DANO = 1.5;
// ========================================

// Reaproveitados (nada é criado a cada quadro)
const posicaoDaMao = new THREE.Vector3();
const giroDoEixo = new THREE.Quaternion();
const posicaoDaCabeca = new THREE.Vector3();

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
export function porNaMao(combate, jogador, mob) {
  combate.mobPego = { mob };
  // O peixe faz o papel da lâmina: o eixo do golpe passa a mandar nas mãos
  jogador.juntas.eixoNasMaos = jogador.juntas.eixoDoGolpe;
}

// O corpo foi montado de novo com o bicho na mão (roupa nova na ilha do vendedor, versão 1.0.59)
export function religarMobPego(combate, jogador) {
  if (combate.mobPego) jogador.juntas.eixoNasMaos = jogador.juntas.eixoDoGolpe;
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
  chamarARoupa(combate);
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
  chamarARoupa(combate);
  combate.arremessoNoMar = 0; // a mesma pose do arremesso
  return true;
}
// Mão vazia por ter jogado o bicho: daqui a pouco o vestido vem para ela (bichoDeRoupa.js)
const ESPERA_PARA_A_ROUPA_VIR = 0.4; // segundos: o arremesso termina antes
function chamarARoupa(combate) {
  if (combate.bichoVestido) combate.esperaDaRoupa = ESPERA_PARA_A_ROUPA_VIR;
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

// Dano de cada golpe do peixe (o multiplicador vale para cada golpe do combo)
export function medirMultiplicadorDoMobPego(combate) {
  return combate.mobPego ? MULTIPLICADOR_DO_DANO : 1;
}

// ---------- Ajudantes ----------

// Quanto falta girar da frente do corpo até o ponto (0 = bem na frente), descontando a largura do alvo
export function medirDesvioDaFrente(anguloDoCorpo, posicao, alvo) {
  const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z);
  const diferenca = Math.atan2(alvo.x - posicao.x, alvo.z - posicao.z) - anguloDoCorpo;
  return Math.max(0, Math.abs(Math.atan2(Math.sin(diferenca), Math.cos(diferenca))) - Math.atan2(alvo.raio || 0, distancia));
}

// O bicho sai da mão (não muda o mob)
export function soltarDaMao(combate, jogador) {
  combate.mobPego = null;
  if (jogador.juntas) jogador.juntas.eixoNasMaos = null;
}

// Bicho no lugar da lâmina, girando junto com o eixo em cada golpe. Peixe:
// seguro pelo talo do rabo (partes.pegada), com a cabeça apontando para a ponta da lâmina.
// Sem "pegada" (um bicho que não tenha essa peça): a cabeça na mão e o corpo pendurado ao longo da lâmina.
function colocarComoArma(jogador, mob) {
  const eixo = jogador.juntas.eixoDoGolpe;
  // A pose deste quadro já foi feita: atualiza as matrizes para o bicho não ficar um quadro atrás
  jogador.modelo.updateMatrixWorld(true);
  eixo.getWorldPosition(posicaoDaMao);
  eixo.getWorldQuaternion(giroDoEixo);
  // A lâmina aponta para -y no eixo: sem pegada, o "para baixo" do bicho vai para a ponta; com
  // pegada, o "para a frente" (+z, a cabeça do peixe) vai
  mob.posicionarPego(posicaoDaMao.x, posicaoDaMao.y, posicaoDaMao.z, jogador.anguloDoCorpo);
  mob.modelo.quaternion.copy(giroDoEixo);
  if (mob.partes.pegada) mob.modelo.quaternion.multiply(GIRO_COMO_ARMA);
  // Agora arrasta o corpo todo para o ponto de segurar ficar bem na mão
  const pontoDeSegurar = mob.partes.pegada || mob.partes.cabeca;
  if (!pontoDeSegurar) return;
  mob.modelo.updateMatrixWorld(true);
  pontoDeSegurar.getWorldPosition(posicaoDaCabeca);
  mob.modelo.position.x += posicaoDaMao.x - posicaoDaCabeca.x;
  mob.modelo.position.y += posicaoDaMao.y - posicaoDaCabeca.y;
  mob.modelo.position.z += posicaoDaMao.z - posicaoDaCabeca.z;
  mob.x = mob.modelo.position.x;
  mob.z = mob.modelo.position.z;
}
