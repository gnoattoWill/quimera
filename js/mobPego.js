// Bicho capturado (versão 0.20.70, decisão do dono; GDD 9.0.4):
// - Capturar (versão 1.0.4): de mãos vazias, o toque dá um TAPA de mão aberta (tapa.js); o
//   bicho que o tapa acerta é pego (capturarMob). Não pega mais sozinho ao encostar.
// - Atacar: com o bicho na mão, cada toque usa o ataque dele: o peixe (o único bicho desde a versão 1.0.80)
//   é segurado pelo rabo e bate como uma espada (o combo do Espadão, que ficou escondido).
// - Jogar: deslizar para baixo joga o bicho no inimigo (versão 1.0.29) ou, sem ninguém, no mar
//   (jogarMobPegoNoMar).
// - Perder: levando um golpe (combate.js), o bicho cai atordoado e volta a lutar.
// - O bicho continua na mão de uma onda para a outra (a tela não o guarda).
// Enquanto está na mão, o mob não é alvo nem ataca: quem o coloca no lugar é este arquivo.
import * as THREE from 'three';
import { mostrarDesgaste, limparDesgaste } from './desgasteDoBicho.js';
import { medirDurabilidadeAMais } from './melhorias.js';
import { GIRO_COMO_ARMA } from './peixe.js';

// ===== Valores para ajustar testando =====
// Durabilidade (versão 1.0.14, pedido do dono): o bicho aguenta 9 ataques que acertam; no 9º,
// explode na mão (decisão do dono: "só ataques que acertam"). Imobilizava o macaquinho 3 s até a
// versão 1.0.26; desde a 1.0.27 não atordoa mais.
const GOLPES_DE_DURABILIDADE = 9;
// O dano de cada golpe, vezes o do Espadão escondido (7)
const MULTIPLICADOR_DO_DANO = 1.5;
const ALTURA_NA_FRENTE = 0.45; // metros: bicho na frente do corpo escondida para seguir
// ========================================

// Reaproveitados (nada é criado a cada quadro)
const posicaoDaMao = new THREE.Vector3();
const giroDaArma = new THREE.Quaternion();
const posicaoDaCabeca = new THREE.Vector3();

// Quantos golpes o bicho aguenta na mão, com a melhoria Pegada firme (o catálogo mostra também)
export const contarGolpesQueAguenta = () => GOLPES_DE_DURABILIDADE + medirDurabilidadeAMais();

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

// mob: já capturado. golpesUsados: o que ele já gastou (a roupa que volta para a mão, versão 1.0.72)
export function porNaMao(combate, jogador, mob, golpesUsados = 0) {
  combate.mobPego = {
    mob,
    golpesUsados, // ataques que acertaram alguém (versão 1.0.14): no GOLPES_DE_DURABILIDADE explode
    usoJaContou: true, // o ataque atual já gastou o golpe dele (um ataque que acerta 2 gasta 1)
    tempoDoDesgaste: 0, // relógio da tremida e da piscada vermelha
  };
  // O peixe faz o papel da lâmina: as peças do Espadão (escondido) voltam a mandar nas mãos
  jogador.juntas.armaDeDuasMaos = acharPecasDaArma(jogador.juntas);
}

// O corpo foi montado de novo com o bicho na mão (roupa nova na ilha do vendedor, versão 1.0.59)
export function religarMobPego(combate, jogador) {
  if (combate.mobPego) jogador.juntas.armaDeDuasMaos = acharPecasDaArma(jogador.juntas);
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
// Mão vazia por ter jogado ou gastado o bicho: daqui a pouco o vestido vem para ela (bichoDeRoupa.js)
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
export function atualizarMobPego(combate, jogador, segundos) {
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
  // Durabilidade (versão 1.0.14): vermelho e tremendo perto do fim; gasto, explode assim que o
  // ataque terminar
  pego.tempoDoDesgaste += segundos;
  const golpesQueAguenta = contarGolpesQueAguenta();
  mostrarDesgaste(mob, pego.golpesUsados / golpesQueAguenta, pego.tempoDoDesgaste);
  if (pego.golpesUsados >= golpesQueAguenta && !combate.golpe) explodirMobPego(combate, jogador);
}

// Um ataque do bicho acertou alguém (a tela avisa a cada acerto, versão 1.0.14): o primeiro
// acerto de cada ataque gasta 1 golpe da durabilidade
export function registrarAcertoDoBicho(combate) {
  const pego = combate.mobPego;
  // golpeDeFora (versão 1.0.72): o bicho jogado não gasta o que está na mão
  if (!pego || pego.usoJaContou || combate.golpeDeFora) return;
  pego.usoJaContou = true;
  pego.golpesUsados += 1;
}

// Gasto: o bicho explode na mão (some numa explosão; a tela faz o fogo e o som pelo aoMorrer
// dele). Desde a versão 1.0.27 (pedido do dono: "remova efeito de atordoado com explosão") o
// macaquinho não fica mais imobilizado: segue lutando na hora.
function explodirMobPego(combate, jogador) {
  const mob = combate.mobPego.mob;
  soltarDaMao(combate, jogador);
  combate.golpe = null;
  combate.temToqueGuardado = false;
  chamarARoupa(combate);
  mob.explodir();
}

// Perde o bicho (golpe no jogador, desmaio): ele cai atordoado e volta a lutar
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

// Sem espada (versão 0.20.70, decisão do dono): a arma fica escondida e longe do ombro. O
// Espadão continua equipado por dentro (dá o dano de base e o combo do peixe).
export function esconderArmaDoJogador(jogador) {
  const partes = jogador.juntas;
  if (!partes) return;
  for (const encaixe of [partes.encaixeDaMaoDireita, partes.encaixeDaMaoEsquerda]) {
    if (!encaixe) continue;
    for (const filho of encaixe.children) if (filho.userData.ehArma) filho.visible = false;
  }
  partes.armaDeDuasMaos = null;
}

// ---------- Ajudantes ----------

// Quanto falta girar da frente do corpo até o ponto (0 = bem na frente), descontando a largura do alvo
export function medirDesvioDaFrente(anguloDoCorpo, posicao, alvo) {
  const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z);
  const diferenca = Math.atan2(alvo.x - posicao.x, alvo.z - posicao.z) - anguloDoCorpo;
  return Math.max(0, Math.abs(Math.atan2(Math.sin(diferenca), Math.cos(diferenca))) - Math.atan2(alvo.raio || 0, distancia));
}

// O bicho sai da mão (não muda o mob). A arma continua escondida.
export function soltarDaMao(combate, jogador) {
  if (combate.mobPego) limparDesgaste(combate.mobPego.mob); // volta à cor normal (versão 1.0.14)
  combate.mobPego = null;
  if (jogador.juntas) jogador.juntas.armaDeDuasMaos = null;
}

// O pivô da arma da mão direita: as peças da arma de 2 mãos (a lâmina aponta para -y nelas) ou
// a própria arma
function acharPecasDaArma(partes) {
  for (const filho of partes.encaixeDaMaoDireita.children) {
    if (filho.userData.ehArma) return filho.userData.pecas || filho;
  }
  return null;
}

// Bicho no lugar da lâmina, girando junto com a arma em cada golpe. Peixe:
// seguro pelo talo do rabo (partes.pegada), com a cabeça apontando para a ponta da lâmina.
// Sem "pegada" (um bicho que não tenha essa peça): a cabeça na mão e o corpo pendurado ao longo da lâmina.
function colocarComoArma(jogador, mob) {
  const pecas = acharPecasDaArma(jogador.juntas);
  if (!pecas) {
    posarBracosNaFrente(jogador.juntas);
    const posicao = jogador.modelo.position;
    mob.posicionarPego(posicao.x, posicao.y + ALTURA_NA_FRENTE, posicao.z, jogador.anguloDoCorpo);
    return;
  }
  // A pose deste quadro já foi feita: atualiza as matrizes para o bicho não ficar um quadro atrás
  jogador.modelo.updateMatrixWorld(true);
  pecas.getWorldPosition(posicaoDaMao);
  pecas.getWorldQuaternion(giroDaArma);
  // A lâmina aponta para -y nas peças: sem pegada, o "para baixo" do bicho vai para a ponta; com
  // pegada, o "para a frente" (+z, a cabeça do peixe) vai
  mob.posicionarPego(posicaoDaMao.x, posicaoDaMao.y, posicaoDaMao.z, jogador.anguloDoCorpo);
  mob.modelo.quaternion.copy(giroDaArma);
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

// Sem a arma escondida, ele leva o bicho nos braços
function posarBracosNaFrente(partes) {
  partes.ombroDireito.rotation.x = -1.3;
  partes.ombroEsquerdo.rotation.x = -1.3;
  partes.ombroDireito.rotation.z = 0.25;
  partes.ombroEsquerdo.rotation.z = -0.25;
  partes.cotoveloDireito.rotation.x = -0.5;
  partes.cotoveloEsquerdo.rotation.x = -0.5;
}
