// Combate do jogador (GDD 5.2 e 9):
// - Nas missões o jogador está sempre no modo de ataque (não há modo normal nem troca de modo).
// - Toque rápido = 1 golpe com a mão da vez (1x o dano base da mão).
//   As mãos se revezam (direita, esquerda...). Uma mão só passa a vez quando termina o golpe;
//   um toque durante o golpe fica guardado e sai logo depois.
// - Stamina (GDD 9.3): cada golpe gasta; recupera quando o jogador para de atacar.
//   Com pouca stamina, o golpe pode ERRAR (chance de acerto menor).
// - Mira travada (GDD 9.4): deslizar para cima trava no inimigo mais perto; travado, os golpes
//   vão na direção dele. Deslizar para os lados troca de alvo; para baixo destrava.
// - Os golpes são arranhões de garra (até com a mão inicial): a mão sobe e desce na diagonal.
// - Itens (etapa 16): cura devolve vida; buffs aumentam o dano ou a velocidade por um tempo.
//   Usar tem animação: a mão leva o item à boca e o efeito acontece no gole.
// - Impacto: passo para a frente, pausa de impacto (o jogo congela um instante), tremor e
//   marca de arranhão (3 riscos).
import { aplicarPoseDeGolpe, somarPoseDeGuarda, aplicarPoseDeUsarItem } from './animacaoDoPersonagem.js';
import { manterDentroDoMapa } from './jogador.js';

// ===== Valores para ajustar testando =====
export const VIDA_MAXIMA_DO_JOGADOR = 100;
export const STAMINA_MAXIMA = 100;
const CUSTO_DE_STAMINA_POR_GOLPE = 12; // ~8 golpes seguidos esvaziam a barra
const RECUPERACAO_DE_STAMINA_POR_SEGUNDO = 30; // de vazia a cheia em ~3,3 s
const TEMPO_PARADO_PARA_RECUPERAR = 0.6; // segundos sem atacar até a stamina começar a voltar
// Chance de acertar: 100% com a stamina acima de STAMINA_PARA_ACERTO_GARANTIDO (fração da barra);
// abaixo disso cai em linha reta até CHANCE_MINIMA_DE_ACERTO com a barra vazia.
const STAMINA_PARA_ACERTO_GARANTIDO = 0.6;
const CHANCE_MINIMA_DE_ACERTO = 0.25;
// Mira travada
const DISTANCIA_MAXIMA_PARA_TRAVAR = 15; // metros: só trava em quem está até essa distância
const DISTANCIA_PARA_SOLTAR_A_MIRA = 20; // longe assim, a mira solta sozinha
// ========================================

const DANO_BASE_DAS_MAOS_INICIAIS = 40; // GDD 9.1: cada mão tem o seu dano base (as iniciais: 40)

// Como o golpe acontece. Tempos em segundos, distâncias em metros.
const GOLPE = {
  // duracao = tempo até a outra mão poder golpear (o "cooldown" do ataque)
  preparo: 0.05, impacto: 0.1, duracao: 0.22, // preparo: a garra sobe rapidinho antes de descer
  passo: 0.3, alcance: 1.35, pausaDeImpacto: 0.06, tremor: 0.05,
};
const ANGULO_DO_GOLPE = 0.9; // radianos para cada lado da frente do personagem
const VELOCIDADE_DURANTE_O_GOLPE = 0.5;

// Usar item: a mão sobe até a boca, o personagem "engole" e a mão desce. Segundos.
const USO_DE_ITEM = { subida: 0.22, gole: 0.42, inicioDaDescida: 0.62, duracao: 0.85 };
const VELOCIDADE_USANDO_ITEM = 0.6;

// Ao levar dano: empurrão e um tempinho sem levar dano de novo
const DISTANCIA_DO_EMPURRAO = 1.6;
const DURACAO_DO_EMPURRAO = 0.25;
const TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO = 1.0;
const SUAVIDADE_DA_GUARDA = 10;

export function criarEstadoDeCombate() {
  return {
    estaEmModoDeAtaque: true, // nas missões é sempre modo de ataque (só o desmaio desliga)
    pesoDaGuarda: 0,
    vida: VIDA_MAXIMA_DO_JOGADOR,
    stamina: STAMINA_MAXIMA,
    tempoSemAtacar: TEMPO_PARADO_PARA_RECUPERAR, // conta o tempo desde o último golpe
    // Cada mão tem o seu dano base (GDD 9.1). Por enquanto as duas são as mãos iniciais.
    maos: { direita: { danoBase: DANO_BASE_DAS_MAOS_INICIAIS }, esquerda: { danoBase: DANO_BASE_DAS_MAOS_INICIAIS } },
    maoDaVez: 'direita',
    golpe: null, // { lado, tempo, jaAcertou }
    temToqueGuardado: false,
    alvoTravado: null, // inimigo da mira travada (ou null)
    empurrao: null,
    tempoSemDano: 0,
    pausaDeImpacto: 0, // > 0: o jogo fica congelado (quem chama controla)
    aoImpactar: null, // ({ x, z, tremor, lado }) => efeitos do acerto (quem chama coloca)
    aoErrar: null, // (alvo) => mostrar "errou" (quem chama coloca)
    // Buffs dos itens: { multiplicador, segundosRestantes } ou null quando não há buff
    buffs: { dano: null, velocidade: null },
    usoDeItem: null, // { tempo, jaConsumiu, aoConsumir(), aoTerminar() } enquanto usa um item
  };
}

// Chance de o golpe acertar com a stamina atual (0 a 1)
export function medirChanceDeAcerto(combate) {
  const proporcao = combate.stamina / STAMINA_MAXIMA;
  if (proporcao >= STAMINA_PARA_ACERTO_GARANTIDO) return 1;
  return CHANCE_MINIMA_DE_ACERTO + (1 - CHANCE_MINIMA_DE_ACERTO) * (proporcao / STAMINA_PARA_ACERTO_GARANTIDO);
}

// Velocidade de andar agora (mais lento golpeando, mais rápido com o buff de velocidade)
export function medirMultiplicadorDeVelocidade(combate) {
  const multiplicadorDoBuff = combate.buffs.velocidade?.multiplicador ?? 1;
  let multiplicador = 1;
  if (combate.golpe) multiplicador = VELOCIDADE_DURANTE_O_GOLPE;
  else if (combate.usoDeItem) multiplicador = VELOCIDADE_USANDO_ITEM;
  return multiplicador * multiplicadorDoBuff;
}

// ---------- Itens ----------

// Começa a animação de usar item. aoConsumir() roda no gole (é quando o efeito acontece);
// aoTerminar() roda quando a mão desce (ou se o uso for cancelado).
// Devolve false se já está usando um item.
export function comecarUsoDeItem(combate, aoConsumir, aoTerminar) {
  if (combate.usoDeItem || !combate.estaEmModoDeAtaque) return false;
  combate.golpe = null; // um golpe no meio é interrompido
  combate.usoDeItem = { tempo: 0, jaConsumiu: false, aoConsumir, aoTerminar };
  return true;
}

export function estaUsandoItem(combate) {
  return Boolean(combate.usoDeItem);
}

// Ex.: desmaio. O item já gasto não volta; o efeito só acontece se o gole já tinha passado.
export function cancelarUsoDeItem(combate) {
  const uso = combate.usoDeItem;
  if (!uso) return;
  combate.usoDeItem = null;
  uso.aoTerminar();
}

// Pose e tempo do uso, a cada quadro
function atualizarUsoDeItem(combate, jogador, segundosDesdeUltimoQuadro) {
  const uso = combate.usoDeItem;
  uso.tempo += segundosDesdeUltimoQuadro;
  let levantar;
  if (uso.tempo < USO_DE_ITEM.subida) {
    const proporcao = uso.tempo / USO_DE_ITEM.subida;
    levantar = 1 - (1 - proporcao) * (1 - proporcao); // sobe rápido e chega devagar
  } else if (uso.tempo < USO_DE_ITEM.inicioDaDescida) {
    levantar = 1;
  } else {
    const proporcao = Math.min(1, (uso.tempo - USO_DE_ITEM.inicioDaDescida) / (USO_DE_ITEM.duracao - USO_DE_ITEM.inicioDaDescida));
    levantar = 1 - proporcao * proporcao;
  }
  // Gole: a cabeça vai para trás e volta, com o ponto mais alto no momento do efeito
  const meioDoGole = USO_DE_ITEM.gole;
  const larguraDoGole = USO_DE_ITEM.inicioDaDescida - USO_DE_ITEM.subida;
  const distanciaDoGole = Math.abs(uso.tempo - meioDoGole) / (larguraDoGole / 2);
  const gole = distanciaDoGole < 1 ? Math.cos(distanciaDoGole * Math.PI / 2) : 0;
  aplicarPoseDeUsarItem(jogador.juntas, levantar, gole);

  if (!uso.jaConsumiu && uso.tempo >= USO_DE_ITEM.gole) {
    uso.jaConsumiu = true;
    uso.aoConsumir();
  }
  if (uso.tempo >= USO_DE_ITEM.duracao) {
    combate.usoDeItem = null;
    uso.aoTerminar();
    if (combate.temToqueGuardado) comecarGolpe(combate, jogador); // toque durante o uso sai agora
  }
}

// Devolve quanto de vida foi recuperado (0 se a vida já estava cheia)
export function curarJogador(combate, vida) {
  const vidaAntes = combate.vida;
  combate.vida = Math.min(VIDA_MAXIMA_DO_JOGADOR, combate.vida + vida);
  return Math.round(combate.vida - vidaAntes);
}

// Liga um buff ('dano' ou 'velocidade'). Usar de novo o mesmo buff renova o tempo.
export function aplicarBuff(combate, atributo, multiplicador, segundos) {
  combate.buffs[atributo] = { multiplicador, segundosRestantes: segundos };
}

function atualizarBuffs(combate, segundosDesdeUltimoQuadro) {
  for (const atributo in combate.buffs) {
    const buff = combate.buffs[atributo];
    if (!buff) continue;
    buff.segundosRestantes -= segundosDesdeUltimoQuadro;
    if (buff.segundosRestantes <= 0) combate.buffs[atributo] = null;
  }
}

// Toque rápido no modo de ataque
export function tentarAtacar(combate, jogador) {
  if (!combate.estaEmModoDeAtaque) return;
  if (combate.golpe || combate.usoDeItem) {
    combate.temToqueGuardado = true; // sai assim que a mão atual terminar
    return;
  }
  comecarGolpe(combate, jogador);
}

function comecarGolpe(combate, jogador) {
  combate.temToqueGuardado = false;
  combate.golpe = { lado: combate.maoDaVez, tempo: 0, jaAcertou: false };
  combate.stamina = Math.max(0, combate.stamina - CUSTO_DE_STAMINA_POR_GOLPE);
  combate.tempoSemAtacar = 0;
  virarParaOAlvo(combate, jogador);
}

// ---------- Mira travada ----------

// Quem pode ser travado: inimigos de pé e visíveis, até a distância máxima
function podeSerTravado(alvo, posicao, distanciaMaxima) {
  if (alvo.podeSerAcertado === false) return false;
  return Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) <= distanciaMaxima;
}

// Deslizar para cima: trava no inimigo mais perto (se já estava travado, passa para o mais perto).
// Devolve true se travou em alguém.
export function travarMiraNoMaisPerto(combate, jogador, alvos) {
  const posicao = jogador.modelo.position;
  let maisPerto = null;
  let menorDistancia = Infinity;
  for (const alvo of alvos) {
    if (!podeSerTravado(alvo, posicao, DISTANCIA_MAXIMA_PARA_TRAVAR)) continue;
    const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z);
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      maisPerto = alvo;
    }
  }
  if (maisPerto) combate.alvoTravado = maisPerto;
  return Boolean(maisPerto);
}

// Deslizar para baixo: solta a mira. Devolve true se estava travada.
export function destravarMira(combate) {
  const estavaTravada = Boolean(combate.alvoTravado);
  combate.alvoTravado = null;
  return estavaTravada;
}

// Deslizar para os lados, com a mira travada: passa para o próximo inimigo daquele lado.
// lado: -1 = esquerda, 1 = direita. A câmera olha sempre na mesma direção (para -z),
// então esquerda/direita na tela é o x do mundo. Devolve true se trocou.
export function trocarAlvoTravado(combate, jogador, alvos, lado) {
  const atual = combate.alvoTravado;
  if (!atual) return false;
  const posicao = jogador.modelo.position;
  let proximo = null;
  let menorDiferenca = Infinity;
  for (const alvo of alvos) {
    if (alvo === atual || !podeSerTravado(alvo, posicao, DISTANCIA_MAXIMA_PARA_TRAVAR)) continue;
    const diferenca = (alvo.x - atual.x) * lado; // > 0: está do lado pedido
    if (diferenca <= 0.05) continue;
    // O mais perto naquele lado (conta um pouco a diferença de profundidade também)
    const custo = diferenca + Math.abs(alvo.z - atual.z) * 0.3;
    if (custo < menorDiferenca) {
      menorDiferenca = custo;
      proximo = alvo;
    }
  }
  if (!proximo) return false;
  combate.alvoTravado = proximo;
  return true;
}

// Vira o corpo para o alvo travado (os golpes vão na direção dele)
function virarParaOAlvo(combate, jogador) {
  const alvo = combate.alvoTravado;
  if (!alvo) return;
  const posicao = jogador.modelo.position;
  if (Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) < 0.01) return;
  jogador.anguloDoCorpo = Math.atan2(alvo.x - posicao.x, alvo.z - posicao.z);
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
}

// ---------- Dano no jogador ----------

// Dano no jogador vindo de "origem": perde vida e é empurrado para longe.
// Devolve true se tirou vida (false se estava no tempinho sem dano).
export function causarDanoNoJogador(combate, jogador, dano, origemX, origemZ) {
  if (combate.tempoSemDano > 0) return false;
  combate.vida = Math.max(0, combate.vida - dano);
  combate.tempoSemDano = TEMPO_SEM_DANO_DEPOIS_DE_UM_ACERTO;
  const distanciaX = jogador.modelo.position.x - origemX;
  const distanciaZ = jogador.modelo.position.z - origemZ;
  const distancia = Math.hypot(distanciaX, distanciaZ) || 1;
  combate.empurrao = { direcaoX: distanciaX / distancia, direcaoZ: distanciaZ / distancia, tempo: 0 };
  combate.golpe = null;
  combate.temToqueGuardado = false;
  return true;
}

// ---------- A cada quadro ----------

// Chamado a cada quadro DEPOIS de moverJogador (que já fez a animação normal).
// alvos: lista de { x, z, raio, receberGolpe(dano, frenteX, frenteZ, forca), podeSerAcertado }.
export function atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvos, limiteDoMapa, obstaculos) {
  const partes = jogador.juntas;
  const posicao = jogador.modelo.position;
  combate.tempoSemDano = Math.max(0, combate.tempoSemDano - segundosDesdeUltimoQuadro);
  atualizarBuffs(combate, segundosDesdeUltimoQuadro);

  // Stamina volta quando o jogador fica um tempinho sem atacar
  combate.tempoSemAtacar += segundosDesdeUltimoQuadro;
  if (!combate.golpe && combate.tempoSemAtacar >= TEMPO_PARADO_PARA_RECUPERAR) {
    combate.stamina = Math.min(STAMINA_MAXIMA, combate.stamina + RECUPERACAO_DE_STAMINA_POR_SEGUNDO * segundosDesdeUltimoQuadro);
  }

  // Mira travada solta sozinha se o alvo caiu ou ficou longe demais
  if (combate.alvoTravado && !podeSerTravado(combate.alvoTravado, posicao, DISTANCIA_PARA_SOLTAR_A_MIRA)) {
    combate.alvoTravado = null;
  }

  // Guarda relaxada no modo de ataque: garras prontas
  const fracaoDaGuarda = 1 - Math.exp(-SUAVIDADE_DA_GUARDA * segundosDesdeUltimoQuadro);
  combate.pesoDaGuarda += ((combate.estaEmModoDeAtaque ? 1 : 0) - combate.pesoDaGuarda) * fracaoDaGuarda;
  somarPoseDeGuarda(partes, combate.pesoDaGuarda);

  // Empurrão depois de levar dano
  if (combate.empurrao) {
    const empurrao = combate.empurrao;
    empurrao.tempo += segundosDesdeUltimoQuadro;
    moverPara(posicao, empurrao.direcaoX, empurrao.direcaoZ, (DISTANCIA_DO_EMPURRAO / DURACAO_DO_EMPURRAO) * segundosDesdeUltimoQuadro, limiteDoMapa, obstaculos);
    if (empurrao.tempo >= DURACAO_DO_EMPURRAO) combate.empurrao = null;
  }

  if (combate.usoDeItem) {
    atualizarUsoDeItem(combate, jogador, segundosDesdeUltimoQuadro);
    return;
  }
  if (!combate.golpe) return;

  // Arranhão: preparo (garra sobe) → desce na diagonal com passo à frente → segura e volta
  const golpe = combate.golpe;
  golpe.tempo += segundosDesdeUltimoQuadro;
  virarParaOAlvo(combate, jogador); // travado: continua de frente para o alvo
  let recuo;
  let extensao;
  if (golpe.tempo < GOLPE.preparo) {
    recuo = golpe.tempo / GOLPE.preparo;
    extensao = 0;
  } else if (golpe.tempo < GOLPE.impacto) {
    const proporcao = (golpe.tempo - GOLPE.preparo) / (GOLPE.impacto - GOLPE.preparo);
    recuo = 1 - proporcao;
    extensao = proporcao * proporcao;
    const passo = (GOLPE.passo / (GOLPE.impacto - GOLPE.preparo)) * segundosDesdeUltimoQuadro;
    moverPara(posicao, Math.sin(jogador.anguloDoCorpo), Math.cos(jogador.anguloDoCorpo), passo, limiteDoMapa, obstaculos);
  } else {
    const proporcaoDaVolta = Math.max(0, (golpe.tempo - GOLPE.impacto - 0.03) / (GOLPE.duracao - GOLPE.impacto - 0.03));
    recuo = 0;
    extensao = 1 - proporcaoDaVolta * proporcaoDaVolta;
  }
  aplicarPoseDeGolpe(partes, golpe.lado, recuo, extensao, 0);

  if (!golpe.jaAcertou && golpe.tempo >= GOLPE.impacto) {
    golpe.jaAcertou = true;
    acertarOuErrar(combate, jogador, alvos, combate.maos[golpe.lado].danoBase);
  }
  if (golpe.tempo >= GOLPE.duracao) {
    // Terminou: a outra mão fica com a vez
    combate.maoDaVez = golpe.lado === 'direita' ? 'esquerda' : 'direita';
    combate.golpe = null;
    if (combate.temToqueGuardado) comecarGolpe(combate, jogador);
  }
}

function moverPara(posicao, direcaoX, direcaoZ, distancia, limiteDoMapa, obstaculos) {
  posicao.x += direcaoX * distancia;
  posicao.z += direcaoZ * distancia;
  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);
}

// No momento do impacto: acha quem está na frente; sorteia se acerta (pela stamina).
function acertarOuErrar(combate, jogador, alvos, dano) {
  const posicao = jogador.modelo.position;
  const frenteX = Math.sin(jogador.anguloDoCorpo);
  const frenteZ = Math.cos(jogador.anguloDoCorpo);
  const atingidos = [];
  for (const alvo of alvos) {
    if (alvo.podeSerAcertado === false) continue; // caído ou esperando para voltar
    const distanciaX = alvo.x - posicao.x;
    const distanciaZ = alvo.z - posicao.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    if (distancia > GOLPE.alcance + (alvo.raio || 0)) continue;
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (cossenoDoAngulo >= Math.cos(ANGULO_DO_GOLPE)) atingidos.push(alvo);
  }
  if (atingidos.length === 0) return; // golpe no ar: nada a mostrar

  // Stamina baixa: o golpe pode errar (um sorteio por golpe)
  if (Math.random() > medirChanceDeAcerto(combate)) {
    combate.aoErrar?.(atingidos[0]);
    return;
  }
  const danoComBuff = Math.round(dano * (combate.buffs.dano?.multiplicador ?? 1));
  for (const alvo of atingidos) alvo.receberGolpe(danoComBuff, frenteX, frenteZ, 0);
  combate.pausaDeImpacto = GOLPE.pausaDeImpacto;
  combate.aoImpactar?.({ x: posicao.x + frenteX * 0.9, z: posicao.z + frenteZ * 0.9, tremor: GOLPE.tremor, lado: combate.golpe?.lado });
}
