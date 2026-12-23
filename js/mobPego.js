// Bicho capturado (versão 0.20.70, decisão do dono; GDD 9.0.4). Na 0.20.69 o mob era pego no
// mergulho e tinha usos contados; agora não há espada, pulo nem mergulho:
// - Capturar (versão 1.0.4): de mãos vazias, o toque dá um TAPA de mão aberta (tapa.js); o
//   bicho que o tapa acerta é pego (capturarMob). Não pega mais sozinho ao encostar.
// - Atacar: com o bicho na mão, cada toque usa o ataque dele, SEM LIMITE:
//   - Sapo saltador: monta nele e salta em cima dos inimigos; o pouso pega todo mundo em volta.
//   - Peixe (no lugar do peixe desde a versão 1.0.61): segura pelo rabo e bate com
//     ele como uma espada (o combo do Espadão, que ficou escondido).
//   Mobs da praia (versão 1.0.8, pedido do dono):
//   - Caranguejo: MONTARIA desde a versão 1.0.17 (pedido do dono): cada toque é um dash de lado
//     (ele corre de lado, como caranguejo) até o inimigo mais perto, atropelando quem estiver no
//     caminho (antes: na frente do corpo, com botezinho e beliscão).
//   - Polvo: MONTARIA desde a versão 1.0.17 (pedido do dono): montado em cima da cabeça dele,
//     o personagem gira com ele e acerta todo mundo em volta (antes: seguro na frente do corpo).
//   Mobs do mar (versão 1.0.9, pedido do dono):
//   - Estrela-do-mar: em cima da cabeça; lançada como estrela ninja, gira, quica em até 2
//     inimigos (eram 3 até a versão 1.0.15) e volta para a mão (mobs.js, estadoArremessado).
//   O tatu e o baiacu saíram na versão 1.0.16 (pedido do dono).
//   - Água-viva: em cima da cabeça, como guarda-chuva elétrico; cada toque dá um choque em volta
//     (desde a versão 1.0.17, mais longe, mas ela aguenta só 3 golpes).
//   - Arraia: o personagem fica em pé em cima dela, surfando (pose de surfista desde a versão
//     1.0.17: de lado na prancha, braços abertos, inclinando nas curvas e balançando nas ondas);
//     cada toque é um deslize rápido para a frente que atropela os inimigos do caminho.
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
import { medirDurabilidadeAMais } from './melhorias.js';
import { GIRO_COMO_ARMA } from './peixe.js';
import { medirRitmoDoAtaque, contarGolpeParaORaio } from './poderesDasRoupas.js';
import {
  estaNoAr, lancarNoAr, obterAlturaDoChao, GRAVIDADE, DIFERENCA_DE_ALTURA_PARA_ACERTAR,
} from './terreno.js';

// ===== Valores para ajustar testando =====
// Durabilidade (versão 1.0.14, pedido do dono): o bicho aguenta 9 ataques que acertam; no 9º,
// explode na mão (decisão do dono: "só ataques que acertam"). Imobilizava o macaquinho 3 s até a
// versão 1.0.26; desde a 1.0.27 não atordoa mais.
export const GOLPES_DE_DURABILIDADE = 9;
// Cada tipo: dano de cada ataque (vezes o dano do Espadão escondido, 7) e jeito de segurar.
// Versão 1.0.13 (pedido do dono: "golpes sem cooldown, toda vez que eu tocar ele golpeia"): a
// recarga entre os ataques saiu.
// alturaMontado: quanto o corpo sobe, montado (cada bicho tem uma altura de costas).
// alturaNoAlto: pés do bicho, levado em cima da cabeça (versão 1.0.44: encosta no topete).
// golpesDeDurabilidade: só se for diferente de GOLPES_DE_DURABILIDADE.
const JEITOS_DE_USAR = {
  sapoSaltador: { multiplicadorDoDano: 2, segura: 'montado', alturaMontado: 0.6 },
  peixe: { multiplicadorDoDano: 1.5, segura: 'comoArma' }, // versão 1.0.61
  // Mobs da praia (versão 1.0.8)
  caranguejo: { multiplicadorDoDano: 1.5, segura: 'montado', alturaMontado: 0.42 }, // montaria (versão 1.0.17)
  polvo: { multiplicadorDoDano: 2, segura: 'montado', alturaMontado: 0.95 }, // montaria (versão 1.0.17)
  // Mobs do mar (versão 1.0.9)
  estrelaDoMar: { multiplicadorDoDano: 2.5, segura: 'emCima', alturaNoAlto: 1.08 },
  aguaViva: { multiplicadorDoDano: 2, segura: 'emCima', alturaNoAlto: 1.24, golpesDeDurabilidade: 3 }, // 3 golpes (versão 1.0.17)
  arraia: { multiplicadorDoDano: 2, segura: 'surfando' },
  // Versão 1.0.20: abraçado na frente, sopra uma bolha no inimigo mais perto a cada toque
  cavaloMarinho: { multiplicadorDoDano: 1.5, segura: 'naFrente' },
};
const ALCANCE_DA_FRENTE = 10; // metros: até onde procura um inimigo na frente (só para medir o salto e o deslize)
const ABERTURA_DA_FRENTE = 0.7; // radianos (~40°) para cada lado
// Segurando
const ALTURA_EM_CIMA_DA_CABECA = 1.75; // metros acima dos pés do jogador (pés do mob)
const ALTURA_NA_FRENTE = 0.45; // metros: bicho na frente do corpo escondida para seguir
// Estrela jogada: sai daqui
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
// Dash de lado montado no caranguejo (versão 1.0.17): passa um pouco do inimigo
const DURACAO_DO_DASH = 0.28; // segundos
const DASH_MAXIMO = 5.5; // metros
const DASH_SEM_ALVO = 3;
const PASSAR_DO_ALVO_NO_DASH = 1; // metros além do inimigo
const RAIO_DO_DASH = 1.2; // metros: quem estiver tão perto do caminho é atropelado
// Andando montado: as patas do bicho acompanham o passo do jogador
const PASSO_DO_BICHO_POR_METRO = 4; // radianos da fase do passo por metro andado
const VELOCIDADE_DE_CORRIDA_DO_BICHO = 4; // m/s em que o bicho já está correndo de todo
const DURACAO_DO_GIRO_DO_POLVO = 0.5; // segundos
const VOLTAS_DO_GIRO_DO_POLVO = 2;
const RAIO_DO_GIRO_DO_POLVO = 2.4; // metros em volta
// Mobs do mar (versão 1.0.9)
const RAIO_DO_CHOQUE_DA_AGUA_VIVA = 4; // metros em volta do personagem (2,6 até a versão 1.0.16)
const DISTANCIA_DO_SURFE = 6; // metros do deslize em cima da arraia
const DURACAO_DO_SURFE = 0.5; // segundos
const RAIO_DO_SURFE = 1.1; // metros: quem estiver tão perto do caminho é atropelado
const ALTURA_SURFANDO = 0.14; // metros que o corpo sobe, em pé em cima da arraia
// Pose de surfista (versão 1.0.17, pedido do dono: "faça parecer que está surfando")
const GIRO_DE_LADO_NA_PRANCHA = 1.1; // radianos: o quadril de lado na prancha (o peito volta para a frente)
const INCLINACAO_MAXIMA_NA_CURVA = 0.45; // radianos que o corpo e a arraia deitam numa curva
const ONDAS_POR_SEGUNDO = 1.6;
// ========================================

// Reaproveitados (nada é criado a cada quadro)
const posicaoDaMao = new THREE.Vector3();
const giroDaArma = new THREE.Quaternion();
const posicaoDaCabeca = new THREE.Vector3();
const direcaoDoUso = { x: 0, z: 1, distancia: 0 };

// Quantos golpes o bicho aguenta na mão, com a melhoria Pegada firme (o catálogo mostra também)
export const contarGolpesQueAguenta = (idDoTipo) => (JEITOS_DE_USAR[idDoTipo].golpesDeDurabilidade || GOLPES_DE_DURABILIDADE) + medirDurabilidadeAMais();

// O mob pode ser pego por um tapa? (tapa.js mede a distância e a frente)
export function podeSerCapturadoPeloTapa(mob) {
  return Boolean(mob.podeSerPego?.() && JEITOS_DE_USAR[mob.idDoTipo]);
}

// O personagem pega o mob (acertado pelo tapa, ou derrotado pelo bicho que ele já tinha)
export function capturarMob(combate, jogador, mob) {
  if (combate.mobPego) return;
  if (!JEITOS_DE_USAR[mob.idDoTipo]) return;
  mob.serPego();
  porNaMao(combate, jogador, mob);
}

// mob: já capturado. golpesUsados: o que ele já gastou (a roupa que volta para a mão, versão 1.0.72)
export function porNaMao(combate, jogador, mob, golpesUsados = 0) {
  const jeito = JEITOS_DE_USAR[mob.idDoTipo];
  if (mob.idDoTipo === 'estrelaDoMar') mob.enrolado = 1; // vira disco na mão
  combate.mobPego = {
    mob,
    jeito,
    temToqueGuardado: false, // tocou com o bicho longe (estrela girando longe) ou no ar: ataca quando der
    golpesUsados, // ataques que acertaram alguém (versão 1.0.14): no GOLPES_DE_DURABILIDADE explode
    usoJaContou: true, // o ataque atual já gastou o golpe dele (um ataque que acerta 2 gasta 1)
    tempoDoDesgaste: 0, // relógio da tremida e da piscada vermelha
    acao: null, // 'salto' (sapo), 'arremesso' (estrela), 'dash' (caranguejo), 'giro', 'choque' ou 'surfe'
    ultimoX: jogador.modelo.position.x, // montado: para medir o passo do bicho
    ultimoZ: jogador.modelo.position.z,
    inclinacao: 0, // surfando: o quanto deita na curva
    anguloAnterior: jogador.anguloDoCorpo,
    tempoSurfando: 0,
    anguloDoGiro: 0, // polvo: para onde o corpo está virado no giro
    jaAcertou: false,
    tempoDaAcao: 0,
    direcaoX: 0,
    direcaoZ: 1,
    velocidade: 0,
    atingidos: new Set(), // surfe: quem já foi atropelado neste deslize
  };
  // O peixe faz o papel da lâmina: as peças do Espadão (escondido) voltam a mandar nas mãos
  jogador.juntas.armaDeDuasMaos = jeito.segura === 'comoArma' ? acharPecasDaArma(jogador.juntas) : null;
}

// O corpo foi montado de novo com o bicho na mão (roupa nova na ilha do vendedor, versão 1.0.59)
export function religarMobPego(combate, jogador) {
  if (combate.mobPego?.jeito.segura === 'comoArma') jogador.juntas.armaDeDuasMaos = acharPecasDaArma(jogador.juntas);
}

// SEGURAR o toque com o bicho na mão (versão 1.0.12, pedido do dono: "segurar o toque joga o mob
// capturado para fora da ilha"): o personagem joga o bicho no MAR, num arco, na direção em que está
// virado; ao cair na água ele some (conta como derrotado; mobs.js, jogarNoMar).
// acharLugarNoMar(x, z, saida): o ponto no mar (a tela sabe onde fica a ilha).
// Devolve true se jogou. A estrela girando longe ainda não voltou: não dá.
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
  if (combate.tempoAtordoado > 0 || combate.empurrao) return false;
  combate.preparoDoArremesso = { tempo: 0 };
  return true;
}

// O dedo saiu: joga o bicho no mar (se o preparo não foi cortado por um golpe). Versão 1.0.28:
// com um alvo na frente (acharAlvo() devolve o chefe, ou null), joga nele (aoChegarNoAlvo).
export function soltarPreparoDoArremesso(combate, jogador, acharLugarNoMar, acharAlvo = null, aoChegarNoAlvo = null) {
  if (!combate.preparoDoArremesso) return false;
  combate.preparoDoArremesso = null;
  const alvo = acharAlvo?.();
  if (alvo) return jogarMobPegoNoAlvo(combate, jogador, alvo, aoChegarNoAlvo);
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
// para o combo (peixe: o golpe do Espadão, com ela no lugar da lâmina).
export function usarMobPego(combate, jogador) {
  const pego = combate.mobPego;
  if (!pego) return false;
  if (combate.tempoAtordoado > 0 || combate.empurrao || combate.preparoDoArremesso) return true;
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
    case 'estrelaDoMar': // lançada como estrela ninja (versão 1.0.9)
      // Joga o disco: ela rola sozinha (mobs.js) e volta para a mão no fim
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
    case 'caranguejo': {
      // Dash de lado até o inimigo (passa um pouco dele), atropelando o caminho
      const dash = direcaoDoUso.distancia > 0 ? Math.min(direcaoDoUso.distancia + PASSAR_DO_ALVO_NO_DASH, DASH_MAXIMO) : DASH_SEM_ALVO;
      comecarAcao(pego, 'dash', dash / DURACAO_DO_DASH);
      combate.aoImpactar?.({ tremor: 0.05 });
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
    // Versão 1.0.20: a bolha sai do focinho e voa no inimigo mais perto (bolhas.js, pela tela);
    // ao encostar, acerta e prende ele
    case 'cavaloMarinho':
      mob.sopro = 1; // o corpo murcha soprando (a pose volta sozinha)
      combate.soprarBolhaDoJogador?.(
        posicao.x + direcaoDoUso.x * (DISTANCIA_NA_FRENTE + 0.3), posicao.z + direcaoDoUso.z * (DISTANCIA_NA_FRENTE + 0.3),
        direcaoDoUso.x, direcaoDoUso.z, dano,
      );
      combate.aoImpactar?.({ tremor: 0.03 });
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
  // Estrela girando longe: as mãos ficam vazias até ele voltar
  if (pego.acao === 'arremesso') {
    if (!mob.estaPego) return;
    pego.acao = null;
  }
  const partes = jogador.juntas;
  const posicao = jogador.modelo.position;
  const segundosDoAtaque = segundos * medirRitmoDoAtaque(combate); // o peixe vestido (versão 1.0.72)
  if (pego.acao === 'dash') atualizarDeslize(combate, jogador, pego, segundosDoAtaque, alvos, limiteDoMapa, obstaculos, DURACAO_DO_DASH, RAIO_DO_DASH);
  else if (pego.acao === 'giro') atualizarGiroDoPolvo(combate, jogador, pego, segundosDoAtaque, alvos);
  else if (pego.acao === 'choque') darChoqueDaAguaViva(combate, jogador, pego, alvos);
  else if (pego.acao === 'surfe') atualizarDeslize(combate, jogador, pego, segundosDoAtaque, alvos, limiteDoMapa, obstaculos, DURACAO_DO_SURFE, RAIO_DO_SURFE);
  if (combate.mobPego !== pego) return; // derrotou alguém e trocou de bicho
  const angulo = pego.acao === 'giro' ? pego.anguloDoGiro : jogador.anguloDoCorpo;
  switch (pego.jeito.segura) {
    case 'emCima':
      posarBracosParaCima(partes);
      mob.posicionarPego(posicao.x, posicao.y + pego.jeito.alturaNoAlto, posicao.z, angulo);
      break;
    case 'montado':
      posarMontado(partes, pego.jeito.alturaMontado);
      mob.posicionarPego(posicao.x, posicao.y, posicao.z, angulo);
      animarPassoDoBicho(pego, posicao, segundos);
      if (pego.acao === 'dash') {
        mob.corrida = 1; // o caranguejo vira de lado e corre (caranguejo.js)
        mob.pinca = 1; // pinças abertas no atropelo
      }
      break;
    case 'comoArma':
      colocarComoArma(jogador, mob);
      break;
    case 'surfando':
      mob.posicionarPego(posicao.x, posicao.y, posicao.z, angulo);
      animarPassoDoBicho(pego, posicao, segundos);
      surfarNaArraia(jogador, pego, segundos);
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
  // ataque terminar (e o bicho estiver na mão: a estrela jogada volta antes)
  pego.tempoDoDesgaste += segundos;
  const golpesQueAguenta = contarGolpesQueAguenta(pego.mob.idDoTipo);
  mostrarDesgaste(mob, pego.golpesUsados / golpesQueAguenta, pego.tempoDoDesgaste);
  if (pego.golpesUsados >= golpesQueAguenta && !pego.acao && !combate.golpe) {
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
// acerto de cada ataque gasta 1 golpe da durabilidade. alvo: o inimigo (pedra e coqueiro, nada)
export function registrarAcertoDoBicho(combate, alvo = null) {
  const pego = combate.mobPego;
  // golpeDeFora (versão 1.0.72): bicho jogado, beliscão e raio não gastam o que está na mão
  if (!pego || pego.usoJaContou || combate.golpeDeFora) return;
  pego.usoJaContou = true;
  pego.golpesUsados += 1;
  contarGolpeParaORaio(combate, alvo);
}

// Gasto: o bicho explode na mão (some numa explosão; a tela faz o fogo e o som pelo aoMorrer
// dele). Desde a versão 1.0.27 (pedido do dono: "remova efeito de atordoado com explosão") o
// macaquinho não fica mais imobilizado: segue lutando na hora.
function explodirMobPego(combate, jogador) {
  const mob = combate.mobPego.mob;
  soltarDaMao(combate, jogador);
  combate.preparoDoArremesso = null;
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
  return combate.mobPego ? combate.mobPego.jeito.multiplicadorDoDano : 1;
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

// Quanto falta girar da frente do corpo até o ponto (0 = bem na frente), descontando a largura do alvo
export function medirDesvioDaFrente(anguloDoCorpo, posicao, alvo) {
  const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z);
  const diferenca = Math.atan2(alvo.x - posicao.x, alvo.z - posicao.z) - anguloDoCorpo;
  return Math.max(0, Math.abs(Math.atan2(Math.sin(diferenca), Math.cos(diferenca))) - Math.atan2(alvo.raio || 0, distancia));
}

// Direção do ataque: o alvo da mira (bem perto; versão 1.0.65) ou, sem ele, a frente do corpo. Preenche
// direcaoDoUso; distancia: até o alvo, ou até o inimigo mais perto que está na frente (0 = ninguém).
function medirDirecaoDoUso(combate, jogador, mobPego) {
  const posicao = jogador.modelo.position;
  const daMira = combate.alvoDaMira;
  const distanciaDaMira = daMira && daMira !== mobPego ? Math.hypot(daMira.x - posicao.x, daMira.z - posicao.z) : 0;
  if (distanciaDaMira > 0.01) {
    direcaoDoUso.x = (daMira.x - posicao.x) / distanciaDaMira;
    direcaoDoUso.z = (daMira.z - posicao.z) / distanciaDaMira;
    direcaoDoUso.distancia = distanciaDaMira;
    return;
  }
  let achouAlguem = false;
  let menorDistancia = ALCANCE_DA_FRENTE;
  for (const inimigo of combate.inimigos || []) {
    if (inimigo === mobPego || inimigo.podeSerAcertado === false) continue;
    if (inimigo.modelo && !inimigo.modelo.visible) continue;
    const distancia = Math.hypot(inimigo.x - posicao.x, inimigo.z - posicao.z);
    if (distancia >= menorDistancia || medirDesvioDaFrente(jogador.anguloDoCorpo, posicao, inimigo) > ABERTURA_DA_FRENTE) continue;
    menorDistancia = distancia;
    achouAlguem = true;
  }
  direcaoDoUso.x = Math.sin(jogador.anguloDoCorpo);
  direcaoDoUso.z = Math.cos(jogador.anguloDoCorpo);
  direcaoDoUso.distancia = achouAlguem ? menorDistancia : 0;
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
// Sem "pegada" (a antiga seriema): a cabeça na mão e o corpo pendurado ao longo da lâmina.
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

// Desliza reto em cima do bicho; atropela (uma vez cada) quem estiver a até "raio" do caminho.
// Arraia (versão 1.0.9, o surfe) e caranguejo (versão 1.0.17, o dash de lado).
function atualizarDeslize(combate, jogador, pego, segundos, alvos, limiteDoMapa, obstaculos, duracao, raio) {
  const posicao = jogador.modelo.position;
  pego.tempoDaAcao += segundos;
  moverJogadorReto(posicao, pego.direcaoX, pego.direcaoZ, pego.velocidade * segundos, limiteDoMapa, obstaculos);
  pego.mob.corrida = 1; // as asas batem forte
  const dano = medirDanoDoUso(combate, pego);
  for (const alvo of alvos || []) {
    if (alvo.podeSerAcertado === false || pego.atingidos.has(alvo)) continue;
    const alturaDoAlvo = alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z);
    if (Math.abs(posicao.y - alturaDoAlvo) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) continue;
    if (Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) > raio + (alvo.raio || 0)) continue;
    pego.atingidos.add(alvo);
    combate.aoImpactar?.({ tremor: 0.08 });
    alvo.receberGolpe(dano, pego.direcaoX, pego.direcaoZ, 1);
    if (combate.mobPego !== pego) return; // derrotou alguém e trocou de bicho
  }
  if (pego.tempoDaAcao >= duracao) pego.acao = null;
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

// Braços em V, dos lados da cabeça (versão 1.0.44: com os braços curtos, retos para cima eles
// sumiam atrás da cabeça grande)
function posarBracosParaCima(partes) {
  partes.ombroDireito.rotation.set(0, 0, -2.2);
  partes.ombroEsquerdo.rotation.set(0, 0, 2.2);
  partes.cotoveloDireito.rotation.x = -0.2;
  partes.cotoveloEsquerdo.rotation.x = -0.2;
}

function posarBracosNaFrente(partes) {
  partes.ombroDireito.rotation.x = -1.3;
  partes.ombroEsquerdo.rotation.x = -1.3;
  partes.ombroDireito.rotation.z = 0.25;
  partes.ombroEsquerdo.rotation.z = -0.25;
  partes.cotoveloDireito.rotation.x = -0.5;
  partes.cotoveloEsquerdo.rotation.x = -0.5;
}

// Montado ou surfando: as patas (asas) do bicho acompanham o passo do jogador
function animarPassoDoBicho(pego, posicao, segundos) {
  const andado = Math.hypot(posicao.x - pego.ultimoX, posicao.z - pego.ultimoZ);
  pego.ultimoX = posicao.x;
  pego.ultimoZ = posicao.z;
  if (andado > 1) return; // pulou de lugar (recomeço): não conta
  pego.mob.fasePasso += andado * PASSO_DO_BICHO_POR_METRO;
  const velocidade = segundos > 0 ? andado / segundos : 0;
  pego.mob.corrida = Math.max(pego.mob.corrida, Math.min(1, velocidade / VELOCIDADE_DE_CORRIDA_DO_BICHO));
}

// Surfando na arraia (versão 1.0.17, pedido do dono): de lado na prancha, joelhos dobrados, braços
// abertos para equilibrar; nas curvas o corpo e a arraia deitam para dentro; parado, sobe e desce
// com as "ondas"; no deslize (o ataque), agacha e se joga para a frente.
function surfarNaArraia(jogador, pego, segundos) {
  const partes = jogador.juntas;
  pego.tempoSurfando += segundos;
  // Curva: o quanto o corpo virou neste quadro
  const virada = Math.atan2(Math.sin(jogador.anguloDoCorpo - pego.anguloAnterior), Math.cos(jogador.anguloDoCorpo - pego.anguloAnterior));
  pego.anguloAnterior = jogador.anguloDoCorpo;
  const inclinacaoDesejada = segundos > 0 ? Math.max(-1, Math.min(1, (virada / segundos) / 4)) * INCLINACAO_MAXIMA_NA_CURVA : 0;
  pego.inclinacao += (inclinacaoDesejada - pego.inclinacao) * (1 - Math.exp(-6 * segundos));
  const onda = Math.sin(pego.tempoSurfando * ONDAS_POR_SEGUNDO * Math.PI * 2);
  const agachado = pego.acao === 'surfe' ? 1 : 0.35 + 0.15 * onda;
  // Quadril de lado (pé esquerdo na frente) e mais baixo quanto mais agachado
  partes.quadril.position.y += ALTURA_SURFANDO - 0.12 * agachado + 0.03 * onda;
  partes.quadril.rotation.y = GIRO_DE_LADO_NA_PRANCHA;
  partes.quadril.rotation.z = pego.inclinacao;
  partes.quadril.rotation.x = 0.25 * agachado;
  // Pernas abertas ao longo da prancha, joelhos dobrados
  partes.pernaEsquerda.rotation.x = -0.45 - 0.5 * agachado;
  partes.pernaDireita.rotation.x = 0.35 - 0.3 * agachado;
  partes.pernaEsquerda.rotation.z = -0.1;
  partes.pernaDireita.rotation.z = 0.1;
  partes.joelhoEsquerdo.rotation.x = 0.4 + 0.9 * agachado;
  partes.joelhoDireito.rotation.x = 0.5 + 0.8 * agachado;
  // Peito volta para a frente (olha para onde vai); braços abertos que balançam para equilibrar
  if (partes.tronco) {
    partes.tronco.rotation.y = -GIRO_DE_LADO_NA_PRANCHA * 0.75;
    partes.tronco.rotation.x = 0.2 * agachado;
  }
  const equilibrio = Math.sin(pego.tempoSurfando * 2.3) * 0.25;
  partes.ombroDireito.rotation.x = -0.3 + equilibrio;
  partes.ombroEsquerdo.rotation.x = 0.3 - equilibrio;
  partes.ombroDireito.rotation.z = -1.15 - 0.3 * pego.inclinacao;
  partes.ombroEsquerdo.rotation.z = 1.15 - 0.3 * pego.inclinacao;
  partes.cotoveloDireito.rotation.x = -0.35;
  partes.cotoveloEsquerdo.rotation.x = -0.35;
  // A arraia é a prancha: deita na curva, balança na onda e levanta o bico no deslize
  const modelo = pego.mob.modelo;
  modelo.rotation.order = 'YXZ';
  modelo.rotation.z = -pego.inclinacao;
  modelo.rotation.x = -0.06 * onda - (pego.acao === 'surfe' ? 0.15 : 0);
  modelo.position.y += 0.03 * onda;
}

// Sentado no bicho (sapo, caranguejo e polvo): o corpo sobe, as pernas abrem para os lados e as
// mãos seguram a cabeça dele
function posarMontado(partes, alturaMontado) {
  partes.quadril.position.y += alturaMontado;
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
