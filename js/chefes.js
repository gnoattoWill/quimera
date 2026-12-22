// Base dos chefes (versão 1.0.28, etapa R1 do ROGUELITE.md, seção 4). O antigo js/chefes.js (o
// Capelobo) saiu na versão 1.0.3; esta é uma base nova, simples, que serve para todos os chefes:
// cada chefe (ex.: tamarutaca.js) só entrega uma FICHA com o modelo, a pose, os números e os
// ESTADOS de luta (máquina de estados: um objeto { entrar, atualizar } por estado).
// A base cuida do que é igual para todos:
// - vida e dano: tapa 1, golpe com o bicho 2, bicho arremessado 4; TONTO (criarEstadoTonto, depois
//   de certos golpes) tudo vale o dobro;
// - FASE 2 com metade da vida: uma cena curta de fúria e daí em diante mais rápido;
// - BICHOS: sem nenhum solto nem na mão, 2 pulam do mar depois de 6 s (a tela sabe chamar);
// - FIM: o golpe que zera a vida joga o chefe no mar (arco girando até a água). Versão 1.0.30
//   (pedido do dono): saiu o yoink (antes ele ficava tonto esperando mais um golpe);
// - a barra de vida no alto da tela, com o nome.
// O chefe tem a mesma forma dos alvos dos golpes (x, z, raio, modelo, podeSerAcertado,
// receberGolpe), então o tapa, os golpes do bicho e a mira automática já o acertam.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { obterAlturaDoChao, obterSolidos } from './terreno.js';
import { RAIO_DA_ILHA, NIVEL_DO_MAR } from './ilhas.js';
import { criarEstrelinhas } from './estrelinhas.js';

// ===== Valores para ajustar testando =====
export const DANO_DO_GOLPE_COM_BICHO = 2;
export const DANO_DO_BICHO_ARREMESSADO = 4;
const MULTIPLICADOR_NA_ABERTURA = 2;
const TEMPO_TONTO = 2.2; // segundos, depois dos golpes que cansam
export const TEMPO_TONTO_DA_BATIDA = 3; // bateu a cabeça numa pedra, árvore ou planta
// Vida e velocidade pela POSIÇÃO da ilha na partida (1 a 4), iguais para todos os chefes: com as
// ilhas sorteadas, qualquer um pode vir primeiro (versão 1.0.37; "um pouquinho mais fácil": eram 30,
// 34, 34 e 40)
const VIDA_POR_ILHA = [69, 77, 85, 93]; // versão 1.0.55 (pedido do dono): um terço a menos (104 a 140 desde a 1.0.42)
const VELOCIDADE_POR_ILHA = [1, 1, 1, 1.1];
const TEMPO_SEM_BICHOS_PARA_SOLTAR = 4; // (era 6; desde a 1.0.34 só o bicho machuca o chefe) // segundos sem nenhum bicho solto nem na mão
const BICHOS_SOLTOS_DE_CADA_VEZ = 3; // (era 2)
export const DURACAO_DA_FURIA = 1.4; // segundos da cena da fase 2 (o chefe ruge e não ataca)
const COR_DO_ESCUDO = 0xffc93a; // versão 1.0.39: a bolha de quem está invencível na passagem para a fase 2
const FOLGA_DA_BEIRA = 0.4; // metros entre o corpo do chefe e a beira da ilha
const DISTANCIA_DO_EMPURRAO = 0.45; // metros além do raio: o jogador não entra no chefe
const DURACAO_DO_YOINK = 1.5; // segundos voando até o mar
const ALTURA_DO_YOINK = 7; // metros acima da linha reta, no meio do arco
const VOLTAS_NO_YOINK = 2.5;
const DISTANCIA_DO_YOINK_PARA_FORA = 6; // metros para fora da beira
const DISTANCIA_PARA_MIRAR_O_YOINK = 30;
const SUAVIDADE_DA_POSE = 14; // quanto a pose anda por segundo até a pose pedida
const DURACAO_DO_TRANCO = 0.25; // segundos: o corpo amassa e estica quando apanha
const DURACAO_DO_RISO = 1.2; // segundos rindo depois de acertar o jogador
const ESTRELAS_NA_ABERTURA = 3;
// ========================================

const lerDaIlha = (lista, numeroDaIlha) => lista[Math.min(lista.length, Math.max(1, numeroDaIlha)) - 1];
// Reaproveitados (nada é criado a cada quadro)
const medidaAteOJogador = { distancia: 0, direcaoX: 0, direcaoZ: 1, angulo: 0 };
const resultadoDoPasso = { bateuEmSolido: false, bateuNaBeira: false, solido: null };
const pontoNoMar = { x: 0, y: 0, z: 0 };

// ficha: {
//   nome (o da barra), criarModelo(opcoes) => { modelo, partes }, posar(partes, pose, tempo),
//   criarExtras?(cena, opcoes) => objeto (ondas de areia etc.), atualizarExtras?(chefe, segundos),
//   esconderExtras?(chefe), raio, alturaDasEstrelas, alturaAMaisDoAlvo,
//   aceleracaoNaFase2,
//   estadoInicialDaLuta, poseZerada (todos os valores da pose em 0)
//   Opcionais (versão 1.0.33, a Moreia): viveEmBuracos (luta nos buracos da ilha, contexto.buracos),
//   estadoDaApresentacao e estadoDaFuria (no lugar dos genéricos), medirAlturaDoGolpe(chefe) (metros
//   acima do chão onde saem o sangue e o número), aoLevarBicho(chefe) (o bicho jogado chegou e ela
//   continua viva)
//   Só o Kraken (versão 1.0.40), que luta em partes e fora da ilha: vidaMaxima e velocidade (no lugar
//   das da ilha), lutaPorPartes (sem a fase 2 da metade da vida: quem decide é depoisDoDano(chefe)),
//   limitarDano(chefe, dano, ehArremesso), estadoDaDerrota (no lugar do voo para o mar),
//   distanciaDoMeio (metros ao norte do meio da ilha), escolherBichos(chefe) → { tipos, origem }
// }
// contexto (a tela preenche): posicaoDoJogador, jogadorEstaNoAr(), ferirJogador(x, z, forca),
//   acharPontoNoMar(x, z, distancia, saida), contarBichos(), soltarBichos(quantidade),
//   efeitos: { poeira(x, y, z, tamanho), ondaNoChao(x, y, z), tremer(forca), espirro(x, z, tamanho),
//   soco(), terremoto(), risada() }
// eventos (a tela preenche): aoLevarGolpe(valor, naAbertura), aoEntrarNaFase2(), aoFicarSemVida(),
//   aoSerAgarrado(), aoCairNoMar(x, z)
export function criarChefe(ficha, cena, opcoes, contexto) {
  const { modelo, partes } = ficha.criarModelo(opcoes);
  modelo.visible = false;
  cena.add(modelo);
  const chefe = {
    ficha,
    modelo,
    partes,
    contexto,
    eventos: {},
    extras: ficha.criarExtras ? ficha.criarExtras(cena, opcoes) : null,
    x: 0,
    z: 0,
    y: 0,
    angulo: 0,
    raio: ficha.raio,
    alturaAMaisDoAlvo: ficha.alturaAMaisDoAlvo || 0, // o corpo é alto: o golpe pega até em cima
    ehChefe: true,
    vida: 1,
    vidaMaxima: 1,
    fase: 1,
    multiplicadorDeVelocidade: 1,
    estado: ESTADO_ESCONDIDO,
    tempoNoEstado: 0,
    dados: {}, // rascunho do estado atual (cada estado guarda o que precisar aqui)
    tempoDeAbertura: 0, // > 0: vulnerável, tudo vale o dobro (estrelinhas na cabeça)
    estaLutando: false,
    foiDerrotado: false, // desde a versão 1.0.30 não fica mais tonto no fim (sem yoink)
    estaVulneravelAGolpes: false,
    // Versão 1.0.39 (pedido do dono): enquanto passa para a fase 2, nada o acerta nem o mira
    get estaInvencivel() {
      return chefe.estado.nome === 'furia';
    },
    get podeSerAcertado() {
      return chefe.estaVulneravelAGolpes && !chefe.estaInvencivel;
    },
    set podeSerAcertado(pode) {
      chefe.estaVulneravelAGolpes = pode;
    },
    tempoSemBichos: 0,
    tranco: 0,
    tempoVivo: 0,
    pose: { ...ficha.poseZerada }, // a pose mostrada (anda devagar até a pedida)
    poseAlvo: { ...ficha.poseZerada }, // a pose pedida pelo estado neste quadro
    risoRestante: 0,
    estaEscondido: false, // dentro de um buraco (Moreia): o tapa não acerta e não empurra o jogador
    controladoPorFora: false, // a apresentação mexe no modelo: a base não o coloca no lugar
    // A tela diz quanto vale cada golpe (tapa ou bicho): golpes = 1, ou mais com a Pimenta
    medirValorDoGolpe: null,
    // Os golpes do jogador chegam aqui (tapa.js, combate.js, mobPego.js, bolhas.js). forca: só a
    // reação visual (combate.js); golpes: quantos golpes vale (o tapa com a Pimenta vale mais)
    receberGolpe(dano, frenteX = 0, frenteZ = 0, forca = 0, golpes = 1) {
      if (dano <= 0) return;
      const valor = chefe.medirValorDoGolpe ? chefe.medirValorDoGolpe(golpes) : golpes;
      causarDanoNoChefe(chefe, valor, frenteX, frenteZ);
    },
    // Tapa (versão 1.0.34): não tira vida; ele só balança
    receberTapa() {
      if (!chefe.podeSerAcertado || !chefe.estaLutando) return;
      chefe.tranco = 0.5;
      chefe.eventos.aoLevarTapa?.();
    },
  };
  chefe.escudo = criarEscudo(cena, ficha);
  chefe.estrelinhas = criarEstrelinhas(modelo, ficha.alturaDasEstrelas, 1, 1.4, ESTRELAS_NA_ABERTURA);
  return chefe;
}

// Bolha dourada em volta do chefe invencível (versão 1.0.39)
function criarEscudo(cena, ficha) {
  const material = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: COR_DO_ESCUDO, transparent: true, opacity: 0.3, depthWrite: false }));
  const escudo = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), material);
  escudo.tamanho = Math.max(ficha.raio * 1.5, ficha.alturaDasEstrelas * 0.62);
  escudo.altura = ficha.alturaDasEstrelas * 0.45;
  escudo.visible = false;
  cena.add(escudo);
  return escudo;
}
function atualizarEscudo(chefe) {
  const escudo = chefe.escudo;
  escudo.visible = chefe.estaInvencivel && chefe.modelo.visible;
  if (!escudo.visible) return;
  const crescendo = Math.min(1, chefe.tempoNoEstado / 0.2);
  escudo.position.set(chefe.x, chefe.y + escudo.altura, chefe.z);
  escudo.scale.setScalar(escudo.tamanho * crescendo * (1 + Math.sin(chefe.tempoVivo * 14) * 0.04));
  escudo.material.opacity = 0.26 + Math.sin(chefe.tempoVivo * 14) * 0.08;
}

// ---------- Estados genéricos ----------
// tempoReal: o estado conta o tempo de verdade (sem a velocidade do chefe)

const ESTADO_ESCONDIDO = { nome: 'escondido', tempoReal: true, atualizar() {} };

// Apresentação (a tela faz a cena): provoca batendo as luvas e rindo
export const ESTADO_APRESENTANDO = {
  nome: 'apresentando',
  tempoReal: true,
  atualizar(chefe) {
    chefe.poseAlvo.provocacao = 1;
    chefe.poseAlvo.riso = Math.sin(chefe.tempoNoEstado * 2.2) > 0.3 ? 1 : 0;
  },
};

// Metade da vida: ruge com os braços abertos e volta a lutar mais rápido
const ESTADO_FURIA = {
  nome: 'furia',
  tempoReal: true,
  atualizar(chefe) {
    chefe.poseAlvo.furia = 1;
    if (chefe.tempoNoEstado >= DURACAO_DA_FURIA) mudarDeEstadoDoChefe(chefe, chefe.ficha.estadoInicialDaLuta);
  },
};

// Derrotado: voa em arco girando até o mar; ao cair na água, a tela recebe aoCairNoMar
const ESTADO_JOGADO_NO_MAR = {
  nome: 'jogadoNoMar',
  tempoReal: true,
  atualizar(chefe) {
    const voo = chefe.dados;
    const fracao = Math.min(1, chefe.tempoNoEstado / DURACAO_DO_YOINK);
    chefe.x = voo.deX + (voo.paraX - voo.deX) * fracao;
    chefe.z = voo.deZ + (voo.paraZ - voo.deZ) * fracao;
    chefe.y = voo.deY + (voo.paraY - voo.deY) * fracao + 4 * ALTURA_DO_YOINK * fracao * (1 - fracao);
    chefe.poseAlvo.tonta = 1;
    chefe.giroDoVoo = -fracao * VOLTAS_NO_YOINK * Math.PI * 2;
    if (fracao >= 1) terminarDerrotaDoChefe(chefe);
  },
};
// Sumiu no mar: a tela recebe aoCairNoMar
export function terminarDerrotaDoChefe(chefe) {
  chefe.estaLutando = false;
  chefe.giroDoVoo = 0;
  chefe.modelo.visible = false;
  chefe.ficha.esconderExtras?.(chefe);
  mudarDeEstadoDoChefe(chefe, ESTADO_ESCONDIDO);
  chefe.eventos.aoCairNoMar?.(chefe.x, chefe.z);
}

export function mudarDeEstadoDoChefe(chefe, estado) {
  chefe.estado = estado;
  chefe.tempoNoEstado = 0;
  chefe.dados = {};
  estado.entrar?.(chefe);
}

// ---------- Começo, fim e a cada quadro ----------

// O chefe aparece em (x, z), virado para "angulo", com a vida e a velocidade da ilha.
// Fica na pose da apresentação até a tela chamar liberarChefe.
export function comecarLutaDoChefe(chefe, x, z, angulo, numeroDaIlha) {
  const ficha = chefe.ficha;
  chefe.vidaMaxima = ficha.vidaMaxima ?? lerDaIlha(VIDA_POR_ILHA, numeroDaIlha);
  chefe.vida = chefe.vidaMaxima;
  chefe.multiplicadorDeVelocidade = ficha.velocidade ?? lerDaIlha(VELOCIDADE_POR_ILHA, numeroDaIlha);
  chefe.fase = 1;
  chefe.jaAvisouATontura = false;
  chefe.jaDesenhou = false; // desenhosDosChefes.js
  chefe.acabouDeDesenhar = false;
  chefe.x = x;
  chefe.z = z;
  chefe.y = obterAlturaDoChao(x, z, 0);
  chefe.angulo = angulo;
  chefe.giroDoVoo = 0;
  chefe.tempoDeAbertura = 0;
  chefe.foiDerrotado = false;
  chefe.estaLutando = false;
  chefe.podeSerAcertado = false;
  chefe.tempoSemBichos = 0;
  chefe.tranco = 0;
  chefe.risoRestante = 0;
  chefe.estaEscondido = false;
  Object.assign(chefe.pose, ficha.poseZerada);
  chefe.estrelinhas.zerar();
  chefe.modelo.visible = true;
  colocarModeloNoLugar(chefe);
  mudarDeEstadoDoChefe(chefe, ficha.estadoDaApresentacao || ESTADO_APRESENTANDO);
}

// Fim da apresentação: começa a briga
export function liberarChefe(chefe) {
  chefe.estaLutando = true;
  chefe.podeSerAcertado = true;
  mudarDeEstadoDoChefe(chefe, chefe.ficha.estadoInicialDaLuta);
}

// Some na hora (fim da partida, desmaio, ilha final)
export function esconderChefe(chefe) {
  chefe.estaLutando = false;
  chefe.podeSerAcertado = false;
  chefe.foiDerrotado = false;
  chefe.estaEscondido = false;
  chefe.controladoPorFora = false;
  chefe.modelo.visible = false;
  chefe.escudo.visible = false;
  chefe.estrelinhas.zerar();
  chefe.ficha.esconderExtras?.(chefe);
  mudarDeEstadoDoChefe(chefe, ESTADO_ESCONDIDO);
}

export function estaVisivel(chefe) {
  return chefe.modelo.visible;
}

// A cada quadro (o jogo não congelado). segundos: do quadro (0 na pausa de impacto).
export function atualizarChefe(chefe, segundos) {
  chefe.ficha.atualizarExtras?.(chefe, segundos);
  if (chefe.estado === ESTADO_ESCONDIDO) return;
  chefe.tempoVivo += segundos;
  // Os estados de luta andam na velocidade do chefe (mais rápido nas ilhas seguintes e na fase 2)
  const segundosDoEstado = chefe.estado.tempoReal ? segundos : segundos * chefe.multiplicadorDeVelocidade;
  chefe.tempoNoEstado += segundosDoEstado;
  chefe.tempoDeAbertura = Math.max(0, chefe.tempoDeAbertura - segundos);
  chefe.tranco = Math.max(0, chefe.tranco - segundos / DURACAO_DO_TRANCO);
  chefe.risoRestante = Math.max(0, chefe.risoRestante - segundos);
  // A pose pedida começa zerada; o estado liga o que usa
  Object.assign(chefe.poseAlvo, chefe.ficha.poseZerada);
  chefe.estado.atualizar(chefe, segundosDoEstado);
  if (chefe.risoRestante > 0 && chefe.estaLutando) chefe.poseAlvo.riso = Math.max(chefe.poseAlvo.riso, 1);
  soltarBichosSeFaltar(chefe, segundos);
  empurrarJogador(chefe);
  // A pose mostrada anda até a pedida (sem trancos entre um estado e outro)
  const passo = 1 - Math.exp(-SUAVIDADE_DA_POSE * segundos);
  for (const chave in chefe.poseAlvo) chefe.pose[chave] += (chefe.poseAlvo[chave] - chefe.pose[chave]) * passo;
  chefe.ficha.posar(chefe.partes, chefe.pose, chefe.tempoVivo);
  if (!chefe.controladoPorFora) colocarModeloNoLugar(chefe);
  atualizarEscudo(chefe);
  const estaNaTela = chefe.modelo.visible;
  const estaVulneravel = chefe.tempoDeAbertura > 0 || chefe.foiDerrotado;
  chefe.estrelinhas.atualizar(segundos, estaNaTela && estaVulneravel ? ESTRELAS_NA_ABERTURA : 0, estaNaTela);
}

// Só a pose (o jogo congelado numa cena: a apresentação mexe no modelo)
export function animarChefeNaCena(chefe, segundos) {
  chefe.tempoVivo += segundos;
  chefe.tempoNoEstado += segundos;
  Object.assign(chefe.poseAlvo, chefe.ficha.poseZerada);
  chefe.estado.atualizar(chefe, segundos);
  const passo = 1 - Math.exp(-SUAVIDADE_DA_POSE * segundos);
  for (const chave in chefe.poseAlvo) chefe.pose[chave] += (chefe.poseAlvo[chave] - chefe.pose[chave]) * passo;
  chefe.ficha.posar(chefe.partes, chefe.pose, chefe.tempoVivo);
}

function colocarModeloNoLugar(chefe) {
  const modelo = chefe.modelo;
  modelo.position.set(chefe.x, chefe.y, chefe.z);
  modelo.rotation.set(chefe.giroDoVoo || 0, chefe.angulo, 0, 'YXZ');
  // Apanhou: amassa e estica um instante
  const amassado = Math.sin(chefe.tranco * Math.PI) * 0.08;
  modelo.scale.set(1 + amassado, 1 - amassado, 1 + amassado);
}

// ---------- Dano ----------

// Um golpe de "valor" (em tapas) acertou o chefe
export function causarDanoNoChefe(chefe, valor, frenteX = 0, frenteZ = 0, ehArremesso = false) {
  if (!chefe.podeSerAcertado || !chefe.estaLutando) return;
  const naAbertura = chefe.tempoDeAbertura > 0;
  let dano = valor * (naAbertura ? MULTIPLICADOR_NA_ABERTURA : 1);
  if (chefe.ficha.limitarDano) dano = chefe.ficha.limitarDano(chefe, dano, ehArremesso);
  chefe.vida = Math.max(0, chefe.vida - dano);
  chefe.tranco = 1;
  chefe.eventos.aoLevarGolpe?.(dano, naAbertura);
  if (chefe.vida <= 0) {
    // O golpe final já o joga no mar (versão 1.0.30: sem yoink)
    chefe.tempoDeAbertura = 0;
    chefe.ficha.esconderExtras?.(chefe);
    jogarChefeNoMar(chefe, frenteX, frenteZ);
    chefe.eventos.aoFicarSemVida?.();
    return;
  }
  if (chefe.ficha.lutaPorPartes) {
    chefe.ficha.depoisDoDano(chefe);
    return;
  }
  // Metade da vida: fase 2 (mais rápido, e a ficha libera o ataque novo vendo chefe.fase)
  if (chefe.fase === 1 && chefe.vida <= chefe.vidaMaxima / 2) {
    chefe.fase = 2;
    chefe.multiplicadorDeVelocidade *= chefe.ficha.aceleracaoNaFase2;
    chefe.tempoDeAbertura = 0;
    mudarDeEstadoDoChefe(chefe, chefe.ficha.estadoDaFuria || ESTADO_FURIA);
    chefe.eventos.aoEntrarNaFase2?.();
  }
}

// O bicho jogado pelo jogador chegou (mobs.js, jogarNoAlvo)
// golpesAMais: a melhoria Força dos bichos (versão 1.0.35)
export function acertarChefeComBicho(chefe, golpesAMais = 0) {
  if (!chefe.estaLutando || chefe.estaInvencivel) return;
  // Dentro do buraco o tapa não acerta, mas o bicho jogado entra e explode lá (versão 1.0.33)
  if (chefe.estaEscondido) {
    chefe.estaEscondido = false;
    chefe.podeSerAcertado = true;
  }
  const faseAntes = chefe.fase;
  causarDanoNoChefe(chefe, DANO_DO_BICHO_ARREMESSADO + golpesAMais, 0, 0, true);
  if (chefe.vida > 0 && chefe.fase === faseAntes && !chefe.estado.ehTonto) chefe.ficha.aoLevarBicho?.(chefe);
}

// TONTO (versão 1.0.55, pedido do dono: "faça chefes ficarem atordoados depois de darem certos golpes"):
// parado, com as estrelinhas girando e levando o dobro. Cada ficha escolhe quais golpes acabam assim.
// Um bicho jogado não corta a tontura. posar: a pose pedida, ou uma função (chefe, segundos)
export function criarEstadoTonto({ duracao = TEMPO_TONTO, posar = { tonta: 1 }, lerProximo }) {
  return {
    nome: 'tonto',
    ehTonto: true,
    tempoReal: true, // não encurta com a velocidade do chefe
    entrar(chefe) {
      chefe.tempoDeAbertura = duracao;
      if (chefe.jaAvisouATontura) return;
      chefe.jaAvisouATontura = true; // uma vez por luta
      chefe.eventos.aoAvisar?.('HORA DE BATER!');
    },
    atualizar(chefe, segundos) {
      if (typeof posar === 'function') posar(chefe, segundos);
      else Object.assign(chefe.poseAlvo, posar);
      if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, lerProximo(chefe));
    },
  };
}

// Derrotado: voa para o mar, para longe do jogador (ou na direção do golpe)
function jogarChefeNoMar(chefe, frenteX, frenteZ) {
  if (chefe.ficha.estadoDaDerrota) {
    chefe.podeSerAcertado = false;
    mudarDeEstadoDoChefe(chefe, chefe.ficha.estadoDaDerrota);
    return;
  }
  const contexto = chefe.contexto;
  let direcaoX = frenteX;
  let direcaoZ = frenteZ;
  if (Math.hypot(direcaoX, direcaoZ) < 0.01) {
    direcaoX = chefe.x - contexto.posicaoDoJogador.x;
    direcaoZ = chefe.z - contexto.posicaoDoJogador.z;
  }
  const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
  contexto.acharPontoNoMar(
    chefe.x + (direcaoX / tamanho) * DISTANCIA_PARA_MIRAR_O_YOINK, chefe.z + (direcaoZ / tamanho) * DISTANCIA_PARA_MIRAR_O_YOINK,
    DISTANCIA_DO_YOINK_PARA_FORA, pontoNoMar,
  );
  chefe.podeSerAcertado = false;
  chefe.foiDerrotado = false;
  mudarDeEstadoDoChefe(chefe, ESTADO_JOGADO_NO_MAR);
  Object.assign(chefe.dados, { deX: chefe.x, deY: chefe.y, deZ: chefe.z, paraX: pontoNoMar.x, paraY: NIVEL_DO_MAR - 1, paraZ: pontoNoMar.z });
}

// ---------- Bichos (seção 4: "soltam bichos durante a luta") ----------

function soltarBichosSeFaltar(chefe, segundos) {
  if (!chefe.estaLutando || chefe.foiDerrotado) return;
  if (chefe.contexto.contarBichos() > 0) {
    chefe.tempoSemBichos = 0;
    return;
  }
  chefe.tempoSemBichos += segundos;
  if (chefe.tempoSemBichos < TEMPO_SEM_BICHOS_PARA_SOLTAR - (chefe.contexto.esperaAMenosDosBichos?.() || 0)) return;
  chefe.tempoSemBichos = 0;
  chefe.contexto.soltarBichos(BICHOS_SOLTOS_DE_CADA_VEZ, chefe.ficha.escolherBichos?.(chefe));
}

// O jogador não entra no corpo do chefe: é empurrado para fora
function empurrarJogador(chefe) {
  if (!chefe.estaLutando || chefe.estaEscondido) return;
  const jogador = chefe.contexto.posicaoDoJogador;
  const distanciaX = jogador.x - chefe.x;
  const distanciaZ = jogador.z - chefe.z;
  const distancia = Math.hypot(distanciaX, distanciaZ);
  const minima = chefe.raio + DISTANCIA_DO_EMPURRAO;
  if (distancia >= minima || distancia < 0.001) return;
  jogador.x = chefe.x + (distanciaX / distancia) * minima;
  jogador.z = chefe.z + (distanciaZ / distancia) * minima;
}

// ---------- Ajudantes para os estados das fichas ----------

// Distância e direção até o jogador (objeto reaproveitado: use na hora)
export function medirAteOJogador(chefe) {
  const jogador = chefe.contexto.posicaoDoJogador;
  const distanciaX = jogador.x - chefe.x;
  const distanciaZ = jogador.z - chefe.z;
  const distancia = Math.hypot(distanciaX, distanciaZ) || 0.001;
  medidaAteOJogador.distancia = distancia;
  medidaAteOJogador.direcaoX = distanciaX / distancia;
  medidaAteOJogador.direcaoZ = distanciaZ / distancia;
  medidaAteOJogador.angulo = Math.atan2(distanciaX, distanciaZ);
  return medidaAteOJogador;
}

// Gira o corpo até "anguloDesejado", no máximo "velocidade" radianos por segundo
export function virarChefePara(chefe, anguloDesejado, velocidade, segundos) {
  let diferenca = anguloDesejado - chefe.angulo;
  diferenca = Math.atan2(Math.sin(diferenca), Math.cos(diferenca));
  const passo = velocidade * segundos;
  chefe.angulo += Math.abs(diferenca) <= passo ? diferenca : Math.sign(diferenca) * passo;
}

// Quanto o ponto (x, z) está fora da frente do chefe (radianos, 0 = bem na frente)
export function medirAnguloForaDaFrente(chefe, x, z) {
  const diferenca = Math.atan2(x - chefe.x, z - chefe.z) - chefe.angulo;
  return Math.abs(Math.atan2(Math.sin(diferenca), Math.cos(diferenca)));
}

// Anda "distancia" metros na direção dada sem sair da ilha nem entrar em pedras e coqueiros.
// Devolve (objeto reaproveitado) se bateu num sólido (e qual) ou na beira.
export function andarComChefe(chefe, direcaoX, direcaoZ, distancia) {
  resultadoDoPasso.bateuEmSolido = false;
  resultadoDoPasso.bateuNaBeira = false;
  resultadoDoPasso.solido = null;
  chefe.x += direcaoX * distancia;
  chefe.z += direcaoZ * distancia;
  for (const solido of obterSolidos()) {
    const distanciaX = chefe.x - solido.x;
    const distanciaZ = chefe.z - solido.z;
    const separacao = Math.hypot(distanciaX, distanciaZ);
    const minima = chefe.raio + (solido.raio || 0);
    if (separacao >= minima || separacao < 0.001) continue;
    chefe.x = solido.x + (distanciaX / separacao) * minima;
    chefe.z = solido.z + (distanciaZ / separacao) * minima;
    resultadoDoPasso.bateuEmSolido = true;
    resultadoDoPasso.solido = solido;
  }
  const centro = chefe.contexto.centroDaIlha;
  const distanciaX = chefe.x - centro.x;
  const distanciaZ = chefe.z - centro.z;
  const longeDoCentro = Math.hypot(distanciaX, distanciaZ);
  const maximo = RAIO_DA_ILHA - chefe.raio - FOLGA_DA_BEIRA;
  if (longeDoCentro > maximo) {
    chefe.x = centro.x + (distanciaX / longeDoCentro) * maximo;
    chefe.z = centro.z + (distanciaZ / longeDoCentro) * maximo;
    resultadoDoPasso.bateuNaBeira = true;
  }
  chefe.y = obterAlturaDoChao(chefe.x, chefe.z, 0);
  return resultadoDoPasso;
}

// Tenta acertar o jogador (forca: de 0 a 1, o quanto ele voa). Acertou: o chefe ri.
export function tentarAcertarJogador(chefe, origemX, origemZ, forca) {
  if (!chefe.contexto.ferirJogador(origemX, origemZ, forca)) return false;
  chefe.risoRestante = DURACAO_DO_RISO;
  chefe.contexto.efeitos.risada();
  return true;
}

// Sorteia um número entre minimo e maximo
export function sortearEntre(minimo, maximo) {
  return minimo + Math.random() * (maximo - minimo);
}

// ---------- Barra de vida no alto da tela (index.html: #barraDoChefe) ----------

export function criarBarraDoChefe() {
  const barra = document.getElementById('barraDoChefe');
  const nome = document.getElementById('nomeDoChefe');
  const preenchimento = document.getElementById('preenchimentoDoChefe');
  const rastro = document.getElementById('rastroDoChefe');
  let fracaoMostrada = -1;
  return {
    mostrar(nomeDoChefe) {
      nome.textContent = nomeDoChefe;
      barra.hidden = false;
      fracaoMostrada = -1;
      this.atualizar(1);
    },
    // Só mexe no estilo quando o valor muda
    atualizar(fracao) {
      const limitada = THREE.MathUtils.clamp(fracao, 0, 1);
      if (limitada === fracaoMostrada) return;
      preenchimento.style.transform = 'scaleX(' + limitada + ')';
      rastro.style.transform = 'scaleX(' + limitada + ')';
      barra.classList.toggle('vazia', limitada <= 0);
      fracaoMostrada = limitada;
    },
    esconder() {
      barra.hidden = true;
    },
  };
}
