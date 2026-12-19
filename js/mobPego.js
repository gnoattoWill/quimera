// Bicho capturado (versão 0.20.70, decisão do dono; GDD 9.0.4). Na 0.20.69 o mob era pego no
// mergulho e tinha usos contados; agora não há espada, pulo nem mergulho:
// - Capturar (versão 1.0.4): de mãos vazias, o toque dá um TAPA de mão aberta (tapa.js); o
//   bicho que o tapa acerta é pego (capturarMob). Não pega mais sozinho ao encostar.
// - Atacar: com o bicho na mão, cada toque usa o ataque dele, SEM LIMITE:
//   - Tatu: segura a bola em cima da cabeça e joga; ela rola rápido até o inimigo mais perto,
//     ricocheteia nele e vai para o próximo (no máximo 2) e VOLTA ROLANDO para a mão
//     sempre em linha reta (mobs.js, estadoArremessado; versões 1.0.2 e 1.0.4).
//   - Sapo saltador: monta nele e salta em cima dos inimigos; o pouso pega todo mundo em volta.
//   - Seriema: segura pelo pescoço e bate com ela (o combo do Espadão, que ficou escondido).
//   Mobs da praia (versão 1.0.8, pedido do dono):
//   - Caranguejo: na frente do corpo; cada toque dá um botezinho e um beliscão rápido de perto.
//   - Baiacu: em cima da cabeça; jogado em arco, explode em espinhos onde cair (acerta todo mundo
//     em volta) e volta pulando para a mão (mobs.js, estadoBaiacuVoando).
//   - Polvo: na frente do corpo; o personagem gira com ele e acerta todo mundo em volta.
//   Mobs do mar (versão 1.0.9, pedido do dono):
//   - Estrela-do-mar: em cima da cabeça; lançada como estrela ninja, gira, quica em até 3
//     inimigos e volta para a mão (o mesmo caminho do tatu jogado).
//   - Água-viva: em cima da cabeça, como guarda-chuva elétrico; cada toque dá um choque em volta.
//   - Arraia: o personagem fica em pé em cima dela (surfando); cada toque é um deslize rápido
//     para a frente que atropela os inimigos do caminho.
// - Jogar no mar (versão 1.0.12): segurar o toque arremessa o bicho da mão para fora da ilha
//   (jogarMobPegoNoMar). Derrotar um inimigo não troca mais o bicho: o derrotado fica tonto.
// - Perder: levando um golpe (combate.js), o bicho cai atordoado e volta a lutar.
// - O bicho continua na mão de uma onda para a outra (a tela não o guarda).
// Enquanto está na mão, o mob não é alvo nem ataca: quem o coloca no lugar é este arquivo.
import * as THREE from 'three';
import { manterDentroDoMapa } from './jogador.js';
import { calcularDanoAtual } from './armas.js';
import { tocarChoque } from './sons.js';
import { mostrarDesgaste, limparDesgaste } from './desgasteDoBicho.js';
import { imobilizarJogador } from './combate.js';
import {
  estaNoAr, lancarNoAr, obterAlturaDoChao, GRAVIDADE, DIFERENCA_DE_ALTURA_PARA_ACERTAR,
} from './terreno.js';

// ===== Valores para ajustar testando =====
// Durabilidade (versão 1.0.14, pedido do dono): o bicho aguenta 9 ataques que acertam; no 9º,
// explode na mão e o macaquinho fica imobilizado (decisão do dono: "só ataques que acertam";
// era tonto 2 s, imobilizado 3 s desde a versão 1.0.15, combate.js)
export const GOLPES_DE_DURABILIDADE = 9;
// Cada tipo: dano de cada ataque (vezes o dano do Espadão escondido, 7) e jeito de segurar.
// Versão 1.0.13 (pedido do dono: "golpes sem cooldown, toda vez que eu tocar ele golpeia"): a
// recarga entre os ataques saiu.
const JEITOS_DE_USAR = {
  tatu: { multiplicadorDoDano: 3, segura: 'emCima' },
  sapoSaltador: { multiplicadorDoDano: 2, segura: 'montado' },
  seriema: { multiplicadorDoDano: 1.5, segura: 'comoArma' },
  // Mobs da praia (versão 1.0.8)
  caranguejo: { multiplicadorDoDano: 1.5, segura: 'naFrente' },
  baiacu: { multiplicadorDoDano: 3, segura: 'emCima' },
  polvo: { multiplicadorDoDano: 2, segura: 'naFrente' },
  // Mobs do mar (versão 1.0.9)
  estrelaDoMar: { multiplicadorDoDano: 2.5, segura: 'emCima' },
  aguaViva: { multiplicadorDoDano: 2, segura: 'emCima' },
  arraia: { multiplicadorDoDano: 2, segura: 'surfando' },
};
const ALCANCE_PARA_MIRAR = 10; // metros: o ataque sai na direção do inimigo mais perto até aqui
// Segurando
const ALTURA_EM_CIMA_DA_CABECA = 1.75; // metros acima dos pés do jogador (pés do mob)
const ALTURA_NA_FRENTE = 0.45; // metros: seriema sem arma escondida para seguir
const ALTURA_MONTADO = 0.6; // metros que o corpo do jogador sobe, sentado no sapo
// Tatu jogado: sai daqui
const DISTANCIA_DO_ARREMESSO = 0.9;
const ALTURA_DO_ARREMESSO = 0.6;
// Salto montado no sapo
const VELOCIDADE_DO_SALTO_MONTADO = 9; // m/s para cima: sobe ~1,6 m e fica ~0,7 s no ar
const ALCANCE_DO_SALTO_MONTADO = 8; // metros: inimigo mais longe que isso, salta SALTO_SEM_ALVO
const SALTO_SEM_ALVO = 4;
const RAIO_DO_POUSO_MONTADO = 2.2; // metros em volta de onde pousou
const TREMOR_DO_POUSO_MONTADO = 0.25;
const PAUSA_DO_ACERTO = 0.08;
// Mobs da praia (versão 1.0.8)
const DISTANCIA_NA_FRENTE = 0.75; // metros: caranguejo e polvo seguros na frente do corpo
const DURACAO_DO_BOTE_DO_CARANGUEJO = 0.14; // segundos do botezinho até o beliscão
const BOTE_MAXIMO_DO_CARANGUEJO = 2.2; // metros
const BOTE_SEM_ALVO = 0.5;
const ALCANCE_DO_BELISCAO = 1.7; // metros na frente
const DURACAO_DO_GIRO_DO_POLVO = 0.5; // segundos
const VOLTAS_DO_GIRO_DO_POLVO = 2;
const RAIO_DO_GIRO_DO_POLVO = 2.4; // metros em volta
const DISTANCIA_DO_BAIACU_SEM_ALVO = 5;
// Mobs do mar (versão 1.0.9)
const RAIO_DO_CHOQUE_DA_AGUA_VIVA = 2.6; // metros em volta do personagem
const DISTANCIA_DO_SURFE = 6; // metros do deslize em cima da arraia
const DURACAO_DO_SURFE = 0.5; // segundos
const RAIO_DO_SURFE = 1.1; // metros: quem estiver tão perto do caminho é atropelado
const ALTURA_SURFANDO = 0.14; // metros que o corpo sobe, em pé em cima da arraia
// ========================================

// Reaproveitados (nada é criado a cada quadro)
const posicaoDaMao = new THREE.Vector3();
const giroDaArma = new THREE.Quaternion();
const posicaoDaCabeca = new THREE.Vector3();
const direcaoDoUso = { x: 0, z: 1, distancia: 0 };

// O mob pode ser pego por um tapa? (tapa.js mede a distância e a frente)
export function podeSerCapturadoPeloTapa(mob) {
  return Boolean(mob.podeSerPego?.() && JEITOS_DE_USAR[mob.idDoTipo]);
}

// O personagem pega o mob (acertado pelo tapa, ou derrotado pelo bicho que ele já tinha)
export function capturarMob(combate, jogador, mob) {
  if (combate.mobPego) return;
  const jeito = JEITOS_DE_USAR[mob.idDoTipo];
  if (!jeito) return;
  mob.serPego();
  if (mob.idDoTipo === 'tatu' || mob.idDoTipo === 'estrelaDoMar') mob.enrolado = 1; // vira bola (ou disco) na mão
  combate.mobPego = {
    mob,
    jeito,
    temToqueGuardado: false, // tocou com o bicho longe (tatu rolando) ou no ar: ataca quando der
    golpesUsados: 0, // ataques que acertaram alguém (versão 1.0.14): no GOLPES_DE_DURABILIDADE explode
    usoJaContou: true, // o ataque atual já gastou o golpe dele (um ataque que acerta 2 gasta 1)
    tempoDoDesgaste: 0, // relógio da tremida e da piscada vermelha
    acao: null, // 'salto' (sapo), 'arremesso' (tatu, estrela, baiacu), 'beliscao', 'giro', 'choque' ou 'surfe'
    anguloDoGiro: 0, // polvo: para onde o corpo está virado no giro
    jaAcertou: false,
    tempoDaAcao: 0,
    direcaoX: 0,
    direcaoZ: 1,
    velocidade: 0,
    atingidos: new Set(), // surfe: quem já foi atropelado neste deslize
  };
  // A seriema faz o papel da lâmina: as peças do Espadão (escondido) voltam a mandar nas mãos
  jogador.juntas.armaDeDuasMaos = jeito.segura === 'comoArma' ? acharPecasDaArma(jogador.juntas) : null;
}

// SEGURAR o toque com o bicho na mão (versão 1.0.12, pedido do dono: "segurar o toque joga o mob
// capturado para fora da ilha"): o personagem joga o bicho no MAR, num arco, na direção em que está
// virado; ao cair na água ele some (conta como derrotado; mobs.js, jogarNoMar).
// acharLugarNoMar(x, z, saida): o ponto no mar (a tela sabe onde fica a ilha).
// Devolve true se jogou. O tatu ou a estrela rolando longe ainda não voltou: não dá.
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

// ---------- Preparo do arremesso (versão 1.0.13, pedido do dono: "quando segura o botão faz uma
// animação de se preparar para jogar o mob") ----------
// Segurando o dedo: o macaquinho leva o bicho para cima e para trás da cabeça, inclina o corpo
// para trás e fica tremendo de força. Soltando: joga no mar (jogarMobPegoNoMar).
const DURACAO_DO_PREPARO = 0.35; // segundos até a pose de força
const RECUO_DO_BICHO_NO_PREPARO = 0.4; // metros para trás da cabeça
const TREMIDA_DO_PREPARO = 0.05; // radianos da tremida de força
const VELOCIDADE_DA_TREMIDA = 55; // radianos por segundo
const posicaoDoPreparo = { x: 0, y: 0, z: 0 };

// Começa o preparo (o dedo ficou parado segurando). Devolve true se começou.
export function comecarPreparoDoArremesso(combate) {
  const pego = combate.mobPego;
  if (!pego || !pego.mob.estaPego || pego.acao) return false;
  if (combate.tempoAtordoado > 0 || combate.empurrao || combate.esquiva) return false;
  combate.preparoDoArremesso = { tempo: 0 };
  return true;
}

// O dedo saiu: joga o bicho no mar (se o preparo não foi cortado por um golpe)
export function soltarPreparoDoArremesso(combate, jogador, acharLugarNoMar) {
  if (!combate.preparoDoArremesso) return false;
  combate.preparoDoArremesso = null;
  return jogarMobPegoNoMar(combate, jogador, acharLugarNoMar);
}

// O sistema cortou o toque (outro dedo, notificação): desiste sem jogar
export function cancelarPreparoDoArremesso(combate) {
  combate.preparoDoArremesso = null;
}

// A cada quadro, depois de atualizarMobPego: a pose por cima da de segurar
export function atualizarPreparoDoArremesso(combate, jogador, segundos) {
  const preparo = combate.preparoDoArremesso;
  if (!preparo) return;
  const pego = combate.mobPego;
  // Apanhou, perdeu o bicho ou desmaiou: o preparo acaba sem jogar
  if (!pego || !pego.mob.estaPego || combate.tempoAtordoado > 0 || combate.empurrao || !combate.estaEmModoDeAtaque || !jogador.juntas) {
    combate.preparoDoArremesso = null;
    return;
  }
  preparo.tempo += segundos;
  const linear = Math.min(1, preparo.tempo / DURACAO_DO_PREPARO);
  const fracao = linear * linear * (3 - 2 * linear);
  // Pronto: treme de força
  const tremida = linear >= 1 ? Math.sin(preparo.tempo * VELOCIDADE_DA_TREMIDA) * TREMIDA_DO_PREPARO : 0;
  const partes = jogador.juntas;
  const misturar = (atual, alvo) => atual + (alvo - atual) * fracao;
  partes.ombroDireito.rotation.x = misturar(partes.ombroDireito.rotation.x, -3.35 + tremida);
  partes.ombroEsquerdo.rotation.x = misturar(partes.ombroEsquerdo.rotation.x, -3.35 - tremida);
  partes.ombroDireito.rotation.z = misturar(partes.ombroDireito.rotation.z, -0.25);
  partes.ombroEsquerdo.rotation.z = misturar(partes.ombroEsquerdo.rotation.z, 0.25);
  partes.cotoveloDireito.rotation.x = misturar(partes.cotoveloDireito.rotation.x, -0.9);
  partes.cotoveloEsquerdo.rotation.x = misturar(partes.cotoveloEsquerdo.rotation.x, -0.9);
  partes.tronco.rotation.x = misturar(partes.tronco.rotation.x, -0.3 + tremida * 0.5);
  // O bicho vai para cima e para trás da cabeça (de onde estiver: na frente, embaixo, na mão)
  const posicao = jogador.modelo.position;
  const angulo = jogador.anguloDoCorpo;
  posicaoDoPreparo.x = posicao.x - Math.sin(angulo) * RECUO_DO_BICHO_NO_PREPARO;
  posicaoDoPreparo.y = posicao.y + ALTURA_EM_CIMA_DA_CABECA + tremida;
  posicaoDoPreparo.z = posicao.z - Math.cos(angulo) * RECUO_DO_BICHO_NO_PREPARO;
  const modeloDoBicho = pego.mob.modelo;
  modeloDoBicho.position.set(
    misturar(modeloDoBicho.position.x, posicaoDoPreparo.x),
    misturar(modeloDoBicho.position.y, posicaoDoPreparo.y),
    misturar(modeloDoBicho.position.z, posicaoDoPreparo.z),
  );
  pego.mob.x = modeloDoBicho.position.x;
  pego.mob.z = modeloDoBicho.position.z;
}

// Toque com o bicho na mão. Devolve true se o toque já foi usado aqui; false se ele deve seguir
// para o combo (seriema: o golpe do Espadão, com ela no lugar da lâmina).
export function usarMobPego(combate, jogador) {
  const pego = combate.mobPego;
  if (!pego) return false;
  if (combate.tempoAtordoado > 0 || combate.empurrao || combate.esquiva || combate.preparoDoArremesso) return true;
  // Sem recarga (versão 1.0.13): o toque no meio de um ataque começa o próximo na hora. Só o
  // arremesso (o bicho está longe) e o salto do sapo (no ar) guardam o toque para o fim.
  if (pego.acao === 'arremesso' || pego.acao === 'salto') {
    pego.temToqueGuardado = true;
    return true;
  }
  const mob = pego.mob;
  if (pego.jeito.segura === 'comoArma') return false; // o combo cuida (combate.js)
  pego.usoJaContou = false; // ataque novo: o primeiro acerto dele gasta 1 golpe
  const posicao = jogador.modelo.position;
  medirDirecaoDoUso(combate, jogador, mob);
  // O corpo vira para onde o ataque vai
  jogador.anguloDoCorpo = Math.atan2(direcaoDoUso.x, direcaoDoUso.z);
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  const dano = medirDanoDoUso(combate, pego);
  switch (mob.idDoTipo) {
    case 'tatu':
    case 'estrelaDoMar': // lançada como estrela ninja (versão 1.0.9)
      // Joga a bola: ela rola sozinha (mobs.js) e volta para a mão no fim
      mob.arremessar(
        posicao.x + direcaoDoUso.x * DISTANCIA_DO_ARREMESSO, posicao.y + ALTURA_DO_ARREMESSO,
        posicao.z + direcaoDoUso.z * DISTANCIA_DO_ARREMESSO, direcaoDoUso.x, direcaoDoUso.z, dano,
      );
      pego.acao = 'arremesso';
      combate.aoImpactar?.({ tremor: 0.08 });
      break;
    case 'sapoSaltador': {
      // Salta (com o sapo embaixo) até o inimigo; o dano sai no pouso
      const distancia = direcaoDoUso.distancia > 0 ? Math.min(direcaoDoUso.distancia, ALCANCE_DO_SALTO_MONTADO) : SALTO_SEM_ALVO;
      const tempoNoAr = (2 * VELOCIDADE_DO_SALTO_MONTADO) / GRAVIDADE;
      lancarNoAr(posicao, VELOCIDADE_DO_SALTO_MONTADO);
      comecarAcao(pego, 'salto', distancia / tempoNoAr);
      break;
    }
    // Mobs da praia (versão 1.0.8)
    case 'baiacu': {
      const distancia = direcaoDoUso.distancia > 0 ? direcaoDoUso.distancia : DISTANCIA_DO_BAIACU_SEM_ALVO;
      mob.jogarEmArco(
        posicao.x + direcaoDoUso.x * DISTANCIA_DO_ARREMESSO, posicao.y + ALTURA_DO_ARREMESSO,
        posicao.z + direcaoDoUso.z * DISTANCIA_DO_ARREMESSO,
        posicao.x + direcaoDoUso.x * distancia, posicao.z + direcaoDoUso.z * distancia, dano,
      );
      pego.acao = 'arremesso';
      break;
    }
    case 'caranguejo': {
      const bote = direcaoDoUso.distancia > 0
        ? Math.max(0, Math.min(direcaoDoUso.distancia - ALCANCE_DO_BELISCAO * 0.6, BOTE_MAXIMO_DO_CARANGUEJO))
        : BOTE_SEM_ALVO;
      comecarAcao(pego, 'beliscao', bote / DURACAO_DO_BOTE_DO_CARANGUEJO);
      break;
    }
    case 'polvo':
      comecarAcao(pego, 'giro', 0);
      pego.anguloDoGiro = jogador.anguloDoCorpo;
      break;
    // Mobs do mar (versão 1.0.9)
    case 'aguaViva':
      comecarAcao(pego, 'choque', 0);
      break;
    case 'arraia':
      comecarAcao(pego, 'surfe', DISTANCIA_DO_SURFE / DURACAO_DO_SURFE);
      break;
    default:
      break;
  }
  return true;
}

// A cada quadro, DEPOIS de atualizarCombate (a pose do golpe já está pronta): põe o bicho na mão,
// faz a pose de segurar e cuida do salto.
// alvos: os mesmos dos golpes (combate.js).
export function atualizarMobPego(combate, jogador, segundos, alvos, limiteDoMapa, obstaculos) {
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
  // Tatu rolando longe: as mãos ficam vazias até ele voltar
  if (pego.acao === 'arremesso') {
    if (!mob.estaPego) return;
    pego.acao = null;
  }
  const partes = jogador.juntas;
  const posicao = jogador.modelo.position;
  if (pego.acao === 'beliscao') atualizarBeliscao(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos);
  else if (pego.acao === 'giro') atualizarGiroDoPolvo(combate, jogador, pego, segundos, alvos);
  else if (pego.acao === 'choque') darChoqueDaAguaViva(combate, jogador, pego, alvos);
  else if (pego.acao === 'surfe') atualizarSurfe(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos);
  if (combate.mobPego !== pego) return; // derrotou alguém e trocou de bicho
  const angulo = pego.acao === 'giro' ? pego.anguloDoGiro : jogador.anguloDoCorpo;
  switch (pego.jeito.segura) {
    case 'emCima':
      posarBracosParaCima(partes);
      mob.posicionarPego(posicao.x, posicao.y + ALTURA_EM_CIMA_DA_CABECA, posicao.z, angulo);
      break;
    case 'montado':
      posarMontado(partes);
      mob.posicionarPego(posicao.x, posicao.y, posicao.z, angulo);
      break;
    case 'comoArma':
      colocarComoArma(jogador, mob);
      break;
    case 'surfando':
      posarSurfando(partes);
      mob.posicionarPego(posicao.x, posicao.y, posicao.z, angulo);
      break;
    case 'naFrente':
      posarBracosNaFrente(partes);
      mob.posicionarPego(
        posicao.x + Math.sin(angulo) * DISTANCIA_NA_FRENTE, posicao.y + ALTURA_NA_FRENTE,
        posicao.z + Math.cos(angulo) * DISTANCIA_NA_FRENTE, angulo,
      );
      break;
    default:
      break;
  }
  if (pego.acao === 'salto') atualizarSaltoMontado(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos);
  if (combate.mobPego !== pego) return;
  // Durabilidade (versão 1.0.14): vermelho e tremendo perto do fim; gasto, explode assim que o
  // ataque terminar (e o bicho estiver na mão: o tatu jogado volta antes)
  pego.tempoDoDesgaste += segundos;
  mostrarDesgaste(mob, pego.golpesUsados / GOLPES_DE_DURABILIDADE, pego.tempoDoDesgaste);
  if (pego.golpesUsados >= GOLPES_DE_DURABILIDADE && !pego.acao && !combate.golpe) {
    explodirMobPego(combate, jogador);
    return;
  }
  // Toque guardado (versão 1.0.13): o bicho voltou para a mão ou o sapo pousou, ataca já
  if (pego.temToqueGuardado && !pego.acao && combate.mobPego === pego) {
    pego.temToqueGuardado = false;
    usarMobPego(combate, jogador);
  }
}

// Um ataque do bicho acertou alguém (a tela avisa a cada acerto, versão 1.0.14): o primeiro
// acerto de cada ataque gasta 1 golpe da durabilidade
export function registrarAcertoDoBicho(combate) {
  const pego = combate.mobPego;
  if (!pego || pego.usoJaContou) return;
  pego.usoJaContou = true;
  pego.golpesUsados += 1;
}

// Gasto: o bicho explode na mão (some numa explosão; a tela faz o fogo e o som pelo aoMorrer
// dele) e o macaquinho fica tonto
function explodirMobPego(combate, jogador) {
  const mob = combate.mobPego.mob;
  soltarDaMao(combate, jogador);
  combate.preparoDoArremesso = null;
  combate.golpe = null;
  combate.temToqueGuardado = false;
  imobilizarJogador(combate); // versão 1.0.15: imobilizado 3 s (era tonto 2 s); um golpe agora perde
  mob.explodir();
}

// Perde o bicho (golpe no jogador, desmaio): ele cai atordoado e volta a lutar
export function soltarMobPego(combate, jogador) {
  const pego = combate.mobPego;
  if (!pego) return;
  soltarDaMao(combate, jogador);
  pego.mob.soltarPego();
}

// Dano de cada golpe da seriema (o multiplicador vale para cada golpe do combo)
export function medirMultiplicadorDoMobPego(combate) {
  return combate.mobPego ? combate.mobPego.jeito.multiplicadorDoDano : 1;
}

// Sem espada (versão 0.20.70, decisão do dono): a arma fica escondida e longe do ombro. O
// Espadão continua equipado por dentro (dá o dano de base e o combo da seriema).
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

function medirDanoDoUso(combate, pego) {
  const arma = combate.maos.direita.arma;
  const danoDaArma = arma ? calcularDanoAtual(arma) : 1;
  return Math.max(1, Math.round(danoDaArma * pego.jeito.multiplicadorDoDano));
}

function comecarAcao(pego, acao, velocidade) {
  pego.acao = acao;
  pego.tempoDaAcao = 0;
  pego.jaAcertou = false;
  pego.direcaoX = direcaoDoUso.x;
  pego.direcaoZ = direcaoDoUso.z;
  pego.velocidade = velocidade;
  pego.atingidos.clear();
}

// Direção do ataque: o inimigo mais perto (até ALCANCE_PARA_MIRAR) ou a frente do corpo.
// Preenche direcaoDoUso (distancia 0 = sem inimigo).
function medirDirecaoDoUso(combate, jogador, mobPego) {
  const posicao = jogador.modelo.position;
  let maisPerto = null;
  let menorDistancia = ALCANCE_PARA_MIRAR;
  for (const inimigo of combate.inimigos || []) {
    if (inimigo === mobPego || inimigo.podeSerAcertado === false) continue;
    if (inimigo.modelo && !inimigo.modelo.visible) continue;
    const distancia = Math.hypot(inimigo.x - posicao.x, inimigo.z - posicao.z);
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      maisPerto = inimigo;
    }
  }
  if (maisPerto && menorDistancia > 0.01) {
    direcaoDoUso.x = (maisPerto.x - posicao.x) / menorDistancia;
    direcaoDoUso.z = (maisPerto.z - posicao.z) / menorDistancia;
    direcaoDoUso.distancia = menorDistancia;
    return;
  }
  direcaoDoUso.x = Math.sin(jogador.anguloDoCorpo);
  direcaoDoUso.z = Math.cos(jogador.anguloDoCorpo);
  direcaoDoUso.distancia = 0;
}

// O bicho sai da mão (não muda o mob). A arma continua escondida.
function soltarDaMao(combate, jogador) {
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

// Seriema no lugar da lâmina: a cabeça na mão, o corpo pendurado ao longo da lâmina, girando junto
// com a arma em cada golpe
function colocarComoArma(jogador, mob) {
  const pecas = acharPecasDaArma(jogador.juntas);
  if (!pecas) {
    posarBracosNaFrente(jogador.juntas);
    const posicao = jogador.modelo.position;
    mob.posicionarPego(posicao.x, posicao.y + ALTURA_NA_FRENTE, posicao.z, jogador.anguloDoCorpo);
    return;
  }
  // A pose deste quadro já foi feita: atualiza as matrizes para a seriema não ficar um quadro atrás
  jogador.modelo.updateMatrixWorld(true);
  pecas.getWorldPosition(posicaoDaMao);
  pecas.getWorldQuaternion(giroDaArma);
  // O "para baixo" da seriema é a lâmina (que aponta para -y nas peças): os pés vão para a ponta
  mob.posicionarPego(posicaoDaMao.x, posicaoDaMao.y, posicaoDaMao.z, jogador.anguloDoCorpo);
  mob.modelo.quaternion.copy(giroDaArma);
  // Agora arrasta o corpo todo para a cabeça ficar bem na mão (pego pelo pescoço)
  const cabeca = mob.partes.cabeca;
  if (!cabeca) return;
  mob.modelo.updateMatrixWorld(true);
  cabeca.getWorldPosition(posicaoDaCabeca);
  mob.modelo.position.x += posicaoDaMao.x - posicaoDaCabeca.x;
  mob.modelo.position.y += posicaoDaMao.y - posicaoDaCabeca.y;
  mob.modelo.position.z += posicaoDaMao.z - posicaoDaCabeca.z;
  mob.x = mob.modelo.position.x;
  mob.z = mob.modelo.position.z;
}

// Montado no sapo: pula com ele; ao pousar, pancada em volta (com dano)
function atualizarSaltoMontado(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos) {
  const posicao = jogador.modelo.position;
  pego.tempoDaAcao += segundos;
  moverJogadorReto(posicao, pego.direcaoX, pego.direcaoZ, pego.velocidade * segundos, limiteDoMapa, obstaculos);
  pego.mob.pernasEsticadas = 1;
  pego.mob.posicionarPego(posicao.x, posicao.y, posicao.z, jogador.anguloDoCorpo);
  if (pego.tempoDaAcao < 0.1 || estaNoAr(posicao)) return;
  pego.acao = null;
  combate.aoPousarDoMergulho?.({ x: posicao.x, y: posicao.y, z: posicao.z });
  combate.pausaDeImpacto = PAUSA_DO_ACERTO;
  combate.aoImpactar?.({ tremor: TREMOR_DO_POUSO_MONTADO });
  acertarEmVolta(alvos, posicao, RAIO_DO_POUSO_MONTADO, medirDanoDoUso(combate, pego));
}

// Caranguejo (versão 1.0.8): botezinho para a frente e, no fim, o beliscão na frente
function atualizarBeliscao(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos) {
  const posicao = jogador.modelo.position;
  pego.tempoDaAcao += segundos;
  const proporcao = Math.min(pego.tempoDaAcao / DURACAO_DO_BOTE_DO_CARANGUEJO, 1);
  moverJogadorReto(posicao, pego.direcaoX, pego.direcaoZ, pego.velocidade * segundos, limiteDoMapa, obstaculos);
  pego.mob.pinca = Math.sin(proporcao * Math.PI * 0.5);
  if (proporcao < 1) return;
  pego.acao = null;
  combate.aoImpactar?.({ tremor: 0.06 });
  acertarEmVolta(alvos, posicao, ALCANCE_DO_BELISCAO, medirDanoDoUso(combate, pego), pego.direcaoX, pego.direcaoZ);
}

// Polvo (versão 1.0.8): o personagem gira com ele; no meio do giro acerta todo mundo em volta
function atualizarGiroDoPolvo(combate, jogador, pego, segundos, alvos) {
  pego.tempoDaAcao += segundos;
  const proporcao = Math.min(pego.tempoDaAcao / DURACAO_DO_GIRO_DO_POLVO, 1);
  const voltas = VOLTAS_DO_GIRO_DO_POLVO * Math.PI * 2;
  pego.anguloDoGiro = jogador.anguloDoCorpo + proporcao * voltas;
  jogador.modelo.rotation.y = pego.anguloDoGiro;
  pego.mob.chicote = 1;
  pego.mob.giroDosTentaculos += segundos * 20;
  if (!pego.jaAcertou && proporcao >= 0.3) {
    pego.jaAcertou = true;
    combate.aoImpactar?.({ tremor: 0.12 });
    acertarEmVolta(alvos, jogador.modelo.position, RAIO_DO_GIRO_DO_POLVO, medirDanoDoUso(combate, pego));
    if (combate.mobPego !== pego) return; // derrotou alguém e trocou de bicho
  }
  if (proporcao < 1) return;
  pego.acao = null;
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
}

// Água-viva (versão 1.0.9): choque em volta do personagem, com os raios estalando nela
function darChoqueDaAguaViva(combate, jogador, pego, alvos) {
  pego.acao = null;
  pego.mob.choque = 1;
  tocarChoque();
  combate.aoImpactar?.({ tremor: 0.1 });
  acertarEmVolta(alvos, jogador.modelo.position, RAIO_DO_CHOQUE_DA_AGUA_VIVA, medirDanoDoUso(combate, pego));
}

// Arraia (versão 1.0.9): desliza reto em cima dela; atropela (uma vez cada) quem estiver no caminho
function atualizarSurfe(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos) {
  const posicao = jogador.modelo.position;
  pego.tempoDaAcao += segundos;
  moverJogadorReto(posicao, pego.direcaoX, pego.direcaoZ, pego.velocidade * segundos, limiteDoMapa, obstaculos);
  pego.mob.corrida = 1; // as asas batem forte
  const dano = medirDanoDoUso(combate, pego);
  for (const alvo of alvos || []) {
    if (alvo.podeSerAcertado === false || pego.atingidos.has(alvo)) continue;
    const alturaDoAlvo = alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z);
    if (Math.abs(posicao.y - alturaDoAlvo) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) continue;
    if (Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) > RAIO_DO_SURFE + (alvo.raio || 0)) continue;
    pego.atingidos.add(alvo);
    combate.aoImpactar?.({ tremor: 0.08 });
    alvo.receberGolpe(dano, pego.direcaoX, pego.direcaoZ, 1);
    if (combate.mobPego !== pego) return; // derrotou alguém e trocou de bicho
  }
  if (pego.tempoDaAcao >= DURACAO_DO_SURFE) pego.acao = null;
}

// Acerta quem estiver a até "raio" metros (mesma altura). É a última coisa que o salto faz.
// Com frenteX/frenteZ, só quem está na frente (caranguejo).
function acertarEmVolta(alvos, posicao, raio, dano, frenteX = null, frenteZ = null) {
  for (const alvo of alvos || []) {
    if (alvo.podeSerAcertado === false) continue;
    const alturaDoAlvo = alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z);
    const diferenca = posicao.y - alturaDoAlvo;
    if (diferenca < -DIFERENCA_DE_ALTURA_PARA_ACERTAR || diferenca > DIFERENCA_DE_ALTURA_PARA_ACERTAR + (alvo.alturaAMaisDoAlvo || 0)) continue;
    const distanciaX = alvo.x - posicao.x;
    const distanciaZ = alvo.z - posicao.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia > raio + (alvo.raio || 0)) continue;
    if (frenteX !== null && (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1) < 0.3 && distancia > 0.6) continue;
    alvo.receberGolpe(dano, distanciaX / (distancia || 1), distanciaZ / (distancia || 1), 1);
  }
}

function moverJogadorReto(posicao, direcaoX, direcaoZ, distancia, limiteDoMapa, obstaculos) {
  posicao.x += direcaoX * distancia;
  posicao.z += direcaoZ * distancia;
  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
}

// ---------- Poses do jogador segurando (depois da animação normal) ----------

function posarBracosParaCima(partes) {
  partes.ombroDireito.rotation.x = -2.8;
  partes.ombroEsquerdo.rotation.x = -2.8;
  partes.ombroDireito.rotation.z = -0.3;
  partes.ombroEsquerdo.rotation.z = 0.3;
  partes.cotoveloDireito.rotation.x = -0.5;
  partes.cotoveloEsquerdo.rotation.x = -0.5;
}

function posarBracosNaFrente(partes) {
  partes.ombroDireito.rotation.x = -1.3;
  partes.ombroEsquerdo.rotation.x = -1.3;
  partes.ombroDireito.rotation.z = 0.25;
  partes.ombroEsquerdo.rotation.z = -0.25;
  partes.cotoveloDireito.rotation.x = -0.5;
  partes.cotoveloEsquerdo.rotation.x = -0.5;
}

// Em pé em cima da arraia (versão 1.0.9): o corpo sobe um pouco, joelhos dobrados e braços abertos
function posarSurfando(partes) {
  partes.quadril.position.y += ALTURA_SURFANDO;
  partes.pernaDireita.rotation.x = -0.35;
  partes.pernaEsquerda.rotation.x = -0.35;
  partes.pernaDireita.rotation.z = 0.15;
  partes.pernaEsquerda.rotation.z = -0.15;
  partes.joelhoDireito.rotation.x = 0.7;
  partes.joelhoEsquerdo.rotation.x = 0.7;
  partes.ombroDireito.rotation.x = 0;
  partes.ombroEsquerdo.rotation.x = 0;
  partes.ombroDireito.rotation.z = -1.2;
  partes.ombroEsquerdo.rotation.z = 1.2;
  partes.cotoveloDireito.rotation.x = -0.2;
  partes.cotoveloEsquerdo.rotation.x = -0.2;
}

// Sentado no sapo: o corpo sobe, as pernas abrem para os lados e as mãos seguram a cabeça dele
function posarMontado(partes) {
  partes.quadril.position.y += ALTURA_MONTADO;
  partes.pernaDireita.rotation.x = -1.2;
  partes.pernaEsquerda.rotation.x = -1.2;
  partes.pernaDireita.rotation.z = 0.5;
  partes.pernaEsquerda.rotation.z = -0.5;
  partes.joelhoDireito.rotation.x = 1.4;
  partes.joelhoEsquerdo.rotation.x = 1.4;
  partes.ombroDireito.rotation.x = -0.8;
  partes.ombroEsquerdo.rotation.x = -0.8;
  partes.ombroDireito.rotation.z = 0;
  partes.ombroEsquerdo.rotation.z = 0;
  partes.cotoveloDireito.rotation.x = -0.4;
  partes.cotoveloEsquerdo.rotation.x = -0.4;
}
