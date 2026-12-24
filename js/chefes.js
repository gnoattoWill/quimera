// Base dos chefes (versão 1.0.28, etapa R1 do ROGUELITE.md, seção 4). O antigo js/chefes.js (o
// Capelobo) saiu na versão 1.0.3; esta é uma base nova, simples, que serve para todos os chefes:
// cada chefe (ex.: tamarutaca.js) só entrega uma FICHA com o modelo, a pose, os números e os
// ESTADOS de luta (máquina de estados: um objeto { entrar, atualizar } por estado).
// A base cuida do que é igual para todos:
// - VIDA: ele perde vida a luta toda (versão 1.0.64, pedido do dono: da 1.0.57 à 1.0.63 era invencível
//   fora da tontura): golpe com o bicho 2, bicho arremessado 4;
// - CICLO: depois de 2 ou 3 golpes, o último sempre FÍSICO (com o corpo; versão 1.0.60), ele fica
//   TONTO (criarEstadoTonto), e aí tudo vale o dobro. No fim leva um susto;
// - 3 FASES, cada uma um terço da vida: o golpe que acaba uma fase não passa para a seguinte. Entre
//   elas, uma cena curta de fúria; daí em diante mais rápido e com golpes novos;
// - CARETAS quando apanha (reacoesDosChefes.js);
// - o Kraken tem 5 fases (ficha.vidaPorFase, versão 1.0.58); na 1ª, quem apanha são os tentáculos;
// - BICHOS: sem nenhum solto nem na mão, 2 pulam do mar depois de 6 s (a tela sabe chamar);
// - FIM: o golpe que zera a vida joga o chefe no mar (arco girando até a água). Versão 1.0.30
//   (pedido do dono): saiu o yoink (antes ele ficava tonto esperando mais um golpe);
// - a barra de vida no alto da tela, com o nome.
// O chefe tem a mesma forma dos alvos dos golpes (x, z, raio, modelo, podeSerAcertado,
// receberGolpe), então o tapa, os golpes do bicho e a mira automática já o acertam.
import * as THREE from 'three';
import { obterAlturaDoChao, obterSolidos } from './terreno.js';
import { RAIO_DA_ILHA, NIVEL_DO_MAR } from './ilhas.js';
import { criarEstrelinhas } from './estrelinhas.js';
import { criarCaraDoChefe, zerarCara, incharCara, fazerCareta, levarSusto, estaDeBocaAberta, desfazerCareta, mostrarCareta } from './reacoesDosChefes.js';
import { criarRosto, zerarRosto, moverRosto } from './rostoDoChefe.js';
import { criarRaiva, zerarRaiva, corar, medirTremidaDaRaiva, soltarOndaDeRaiva, moverOndaDeRaiva } from './raivaDoChefe.js';

// ===== Valores para ajustar testando =====
export const DANO_DO_GOLPE_COM_BICHO = 2;
export const DANO_DO_BICHO_ARREMESSADO = 4;
const MULTIPLICADOR_NA_ABERTURA = 2;
const TEMPO_TONTO = 4; // segundos (2,2 até a versão 1.0.56)
export const TEMPO_TONTO_DA_BATIDA = 4.8; // bateu a cabeça numa pedra, árvore ou planta
// Vida e velocidade pela POSIÇÃO da ilha na partida (1 a 4), iguais para todos os chefes: com as
// ilhas sorteadas, qualquer um pode vir primeiro (versão 1.0.37; "um pouquinho mais fácil": eram 30,
// 34, 34 e 40)
const VIDA_POR_ILHA = [104, 116, 128, 140]; // versão 1.0.71 (pedido do dono): 50% a mais (69 a 93 desde a 1.0.55)
const FASES = 3; // versão 1.0.57
const GOLPES_ATE_CANSAR = [[2, 2], [2, 3], [2, 3]]; // [mínimo, máximo] em cada fase
const ESPERA_MAXIMA_ATE_CANSAR = 6.5; // segundos sem ficar tonto: passou disto, o próximo golpe é físico e ele cansa
const ACELERACAO_NA_FASE_3 = 1.08;
const PAUSA_QUE_ZERA_OS_GOLPES = 2; // segundos sem apanhar: a careta e o som voltam ao começo
const DURACAO_DO_SUSTO = 0.55; // segundos: acordou da tontura
const ALTURA_DO_SUSTO = 0.7; // metros do pulinho
// Bravo (versão 1.0.80): apanhou GOLPES_ATE_FICAR_BRAVO vezes seguidas, tonto ou não (versão 1.0.82), e quantas vezes for
const GOLPES_ATE_FICAR_BRAVO = 6;
const PAUSA_QUE_ACALMA = 4; // segundos sem apanhar: a conta da raiva volta ao começo (dá para ser jogado longe e voltar)
const AVISO_DA_RAIVA = 0.5; // segundos vermelho, antes da onda
const DURACAO_DA_RAIVA = 1.1; // com o rugido
const TEMPO_PARA_CORAR = 0.25;
const VELOCIDADE_POR_ILHA = [1, 1, 1, 1.1];
const TEMPO_SEM_BICHOS_PARA_SOLTAR = 2.5; // segundos sem nenhum bicho solto nem na mão (4 até a 1.0.56: agora é preciso ter um na mão quando ele cansa)
const BICHOS_SOLTOS_DE_CADA_VEZ = 3; // (era 2)
export const DURACAO_DA_FURIA = 1.4; // segundos da cena entre as fases (o chefe ruge e não ataca)
const FOLGA_DA_BEIRA = 0.4; // metros entre o corpo do chefe e a beira da ilha
const DISTANCIA_DO_EMPURRAO = 0.45; // metros além do raio: o jogador não entra no chefe
const DURACAO_DO_YOINK = 1.5; // segundos voando até o mar
const ALTURA_DO_YOINK = 7; // metros acima da linha reta, no meio do arco
const VOLTAS_NO_YOINK = 2.5;
const DISTANCIA_DO_YOINK_PARA_FORA = 6; // metros para fora da beira
const DISTANCIA_PARA_MIRAR_O_YOINK = 30;
const SUAVIDADE_DA_POSE = 14; // quanto a pose anda por segundo até a pose pedida
const DURACAO_DO_TRANCO = 0.25; // segundos: o corpo amassa e estica quando apanha
// O jogador voa longe em todo golpe (versão 1.0.79, pedido do dono): 1 = 5,5 m (combate.js). Era só a força do golpe
const VOO_MINIMO = 1;
const VOO_A_MAIS = 0.8; // o golpe mais forte: 1,8 (9,9 m)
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
//   vestir?(partes, pose, tempo) (chefes ilustrados: curva o modelo depois da pose e da careta),
//   criarExtras?(cena, opcoes, partes) => objeto (ondas de areia etc.), atualizarExtras?(chefe, segundos),
//   esconderExtras?(chefe), estourarExtras?(chefe, estouro) (os tiros só dele, quando leva um bicho jogado),
//   podeLevarBichoEscondido?(chefe), alturaDoAcertoEscondido (o Crocodilo na lama), raio, alturaDasEstrelas, alturaAMaisDoAlvo,
//   aceleracaoNaFase2 (ou aceleracaoPorFase, a mesma em todas),
//   estadoInicialDaLuta, poseZerada (todos os valores da pose em 0)
//   Opcionais (versão 1.0.33, a Moreia): viveEmBuracos (luta nos buracos da ilha, contexto.buracos),
//   estadoDaApresentacao e estadoDaFuria (no lugar dos genéricos), medirAlturaDoGolpe(chefe) (metros
//   acima do chão onde sai o número)
//   cara: onde ficam os olhos e a boca (reacoesDosChefes.js), estadoTonto (para onde vai quando
//   cansa), acabouOGolpe?(chefe, estado) (o estado que vem depois de um golpe; sem ela, o
//   'rondando')
//   Golpe físico (versão 1.0.60): o estado em que o corpo bate leva ehFisico: true, e a escolha de
//   ataques da ficha começa por um deles quando chefe.precisaDeGolpeFisico
//   Só o Kraken (versão 1.0.40), que luta fora da ilha: vidaMaxima e velocidade (no lugar
//   das da ilha), golpesAteCansar (no lugar do sorteio), vidaPorFase (a vida de cada fase, no lugar de 3 iguais),
//   temAlvoAberto(chefe) (outra coisa dele pode apanhar agora),
//   adiantarFase(chefe) (sala de testes: true se ele cuidou disso),
//   estadoDaDerrota (com ehDerrota, no lugar do voo para o mar),
//   posarBravo?(chefe) (o que a pose precisa manter enquanto ele fica bravo),
//   distanciaDoMeio (metros ao norte do meio da ilha), escolherOrigemDosBichos(chefe) → de onde os bichos pulam
// }
// contexto (a tela preenche): posicaoDoJogador, jogadorEstaNoAr(), ferirJogador(x, z, forca),
//   empurrarJogador(x, z, forca) (joga longe sem tirar vida),
//   acharPontoNoMar(x, z, distancia, saida), contarBichos(), soltarBichos(quantidade),
//   efeitos: { poeira(x, y, z, tamanho), ondaNoChao(x, y, z), tremer(forca), espirro(x, z, tamanho),
//   soco(), terremoto(), risada() }
// eventos (a tela preenche): aoLevarGolpe(valor, naAbertura), aoEntrarNaFase(fase), aoFicarSemVida(),
//   aoAcabarFase() (o golpe que acaba uma fase, a última também), aoCairNoMar(x, z)
export function criarChefe(ficha, cena, opcoes, contexto) {
  const { modelo, partes, tirarDaPlaca } = ficha.criarModelo(opcoes);
  modelo.visible = false;
  cena.add(modelo);
  const chefe = {
    ficha,
    modelo,
    partes,
    tirarDaPlaca, // só os ilustrados (versão 1.0.67): limpa a placa de vídeo quando ele sai da ilha
    contexto,
    eventos: {},
    extras: ficha.criarExtras ? ficha.criarExtras(cena, opcoes, partes) : null,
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
    tempoDeAbertura: 0, // > 0: tonto, tudo vale o dobro (estrelinhas na cabeça)
    estaLutando: false,
    foiDerrotado: false, // desde a versão 1.0.30 não fica mais tonto no fim (sem yoink)
    podeSerAcertado: false, // escondido (num buraco, no fundo do mar) os golpes não chegam nele
    golpesDados: 0, // desde a última tontura (cansaço)
    golpesAteCansar: 2,
    deuGolpeFisico: false, // no golpe de agora
    precisaDeGolpeFisico: false, // o próximo golpe tem de ser físico: depois dele fica tonto
    tempoSemFicarTonto: 0,
    estaNumGolpe: false,
    golpesSeguidos: 0, // quantos levou sem descanso: a careta e o som vão crescendo
    golpesAteARaiva: 0, // o mesmo, mas volta a zero a cada raiva e a cada tontura
    tempoDaRaiva: -1, // >= 0: bravo no meio de um golpe dele (irritarChefe)
    momentoDoUltimoGolpe: 0,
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
    // Os golpes do jogador chegam aqui (tapa.js, combate.js, mobPego.js). forca: só a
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
  chefe.cara = criarCaraDoChefe(ficha, partes, cena, opcoes);
  chefe.raiva = criarRaiva(modelo, cena);
  chefe.rosto = criarRosto(); // vira junto com os golpes (rostoDoChefe.js)
  chefe.estrelinhas = criarEstrelinhas(modelo, ficha.alturaDasEstrelas, 1, 1.4, ESTRELAS_NA_ABERTURA);
  return chefe;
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

// Entre as fases: ruge com os braços abertos e volta a lutar mais rápido
const ESTADO_FURIA = {
  nome: 'furia',
  tempoReal: true,
  atualizar(chefe) {
    chefe.poseAlvo.furia = 1;
    if (chefe.tempoNoEstado >= DURACAO_DA_FURIA) mudarDeEstadoDoChefe(chefe, chefe.ficha.estadoInicialDaLuta);
  },
};

// BRAVO (versão 1.0.80, pedido do dono: "faça o chefe reagir quando ele apanha muito"): acorda da tontura,
// fica vermelho e treme (o aviso), e então ruge e solta uma onda que joga o jogador longe, sem tirar vida
const ESTADO_BRAVO = {
  nome: 'bravo',
  tempoReal: true,
  entrar(chefe) {
    chefe.tempoDeAbertura = 0;
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe) {
    const { dados, tempoNoEstado } = chefe;
    chefe.ficha.posarBravo?.(chefe);
    chefe.poseAlvo[tempoNoEstado < AVISO_DA_RAIVA ? 'tremor' : 'furia'] = 1;
    if (tempoNoEstado >= AVISO_DA_RAIVA && !dados.jaSoltouAOnda) {
      dados.jaSoltouAOnda = true;
      soltarOndaComRugido(chefe);
    }
    if (tempoNoEstado >= DURACAO_DA_RAIVA) mudarDeEstadoDoChefe(chefe, chefe.ficha.estadoTonto.lerProximo(chefe));
  },
};
function soltarOndaComRugido(chefe) {
  const { efeitos } = chefe.contexto;
  efeitos.terremoto();
  efeitos.tremer(0.35);
  soltarOndaDeRaiva(chefe);
}
// Tonto, ele acorda. No meio de um golpe (versão 1.0.82, pedido do dono: "o chefe não reage"), fica vermelho e
// solta a mesma onda sem parar o que está fazendo
export function irritarChefe(chefe) {
  if (!chefe.estaLutando || estaBravo(chefe)) return;
  chefe.golpesAteARaiva = 0;
  if (chefe.estado.ehTonto) mudarDeEstadoDoChefe(chefe, ESTADO_BRAVO);
  else {
    chefe.tempoDaRaiva = 0;
    chefe.contexto.efeitos.ronco();
  }
}
const estaBravo = (chefe) => chefe.estado === ESTADO_BRAVO || chefe.tempoDaRaiva >= 0;
function atualizarRaivaNoGolpe(chefe, segundos) {
  if (chefe.tempoDaRaiva < 0) return;
  // Escondeu, caiu tonto ou mudou de fase antes da onda: a raiva passa
  if (!chefe.estaLutando || chefe.estaEscondido || chefe.estado.ehTonto || chefe.estado.nome === 'furia') {
    chefe.tempoDaRaiva = -1;
    return;
  }
  const antes = chefe.tempoDaRaiva;
  chefe.tempoDaRaiva += segundos;
  if (antes < AVISO_DA_RAIVA && chefe.tempoDaRaiva >= AVISO_DA_RAIVA) soltarOndaComRugido(chefe);
  if (chefe.tempoDaRaiva >= DURACAO_DA_RAIVA) chefe.tempoDaRaiva = -1;
}

// Derrotado: voa em arco girando até o mar; ao cair na água, a tela recebe aoCairNoMar
const ESTADO_JOGADO_NO_MAR = {
  nome: 'jogadoNoMar',
  ehDerrota: true,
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
  chefe.tirarDaPlaca?.();
  chefe.ficha.esconderExtras?.(chefe);
  zerarRaiva(chefe.raiva);
  mudarDeEstadoDoChefe(chefe, ESTADO_ESCONDIDO);
  chefe.eventos.aoCairNoMar?.(chefe.x, chefe.z);
}

export function mudarDeEstadoDoChefe(chefe, estadoPedido) {
  const estado = verSeCansou(chefe, estadoPedido);
  chefe.estado = estado;
  chefe.tempoNoEstado = 0;
  chefe.dados = {};
  if (estado.ehFisico) chefe.deuGolpeFisico = true;
  estado.entrar?.(chefe);
}

// CANSAÇO (versão 1.0.57): conta os golpes que ele termina e fica tonto no 2º ou 3º. Desde a versão
// 1.0.60 (pedido do dono) só um golpe FÍSICO o deixa tonto: o último da conta é sempre um deles. Antes
// disso, a tontura normal de um golpe não vem (bater numa pedra sempre o deixa tonto)
function verSeCansou(chefe, estado) {
  const { ficha } = chefe;
  if (!chefe.estaLutando) return estado;
  if (estado.nome === 'furia' || estado === ESTADO_BRAVO) {
    chefe.estaNumGolpe = false;
    return estado;
  }
  const jaEsperouMuito = chefe.tempoSemFicarTonto >= ESPERA_MAXIMA_ATE_CANSAR;
  const cansou = chefe.deuGolpeFisico && (jaEsperouMuito || chefe.golpesDados + 1 >= chefe.golpesAteCansar);
  // Se cansou, nem descansa do golpe: fica tonto na hora
  const acabouOGolpe = estado.ehTonto || (cansou && estado.nome === 'recuperando') || (ficha.acabouOGolpe ? ficha.acabouOGolpe(chefe, estado) : estado.nome === 'rondando');
  if (!acabouOGolpe) {
    if (ESTADOS_ENTRE_GOLPES.has(chefe.estado.nome)) {
      chefe.estaNumGolpe = true;
      chefe.deuGolpeFisico = false;
    }
    return estado;
  }
  if (!chefe.estaNumGolpe) return estado;
  chefe.estaNumGolpe = false;
  chefe.golpesDados += 1;
  if (!estado.ehDaBatida && !cansou) {
    chefe.precisaDeGolpeFisico = jaEsperouMuito || chefe.golpesDados + 1 >= chefe.golpesAteCansar;
    return estado.ehTonto ? estado.lerProximo(chefe) : estado;
  }
  descansar(chefe);
  return estado.ehTonto ? estado : ficha.estadoTonto;
}
const ESTADOS_ENTRE_GOLPES = new Set(['rondando', 'escondida']);
function descansar(chefe) {
  const [minimo, maximo] = lerDaIlha(GOLPES_ATE_CANSAR, chefe.fase);
  chefe.golpesDados = 0;
  chefe.precisaDeGolpeFisico = false;
  chefe.tempoSemFicarTonto = 0;
  chefe.golpesAteCansar = chefe.ficha.golpesAteCansar ?? minimo + Math.floor(Math.random() * (maximo - minimo + 1));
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
  chefe.jaDesenhou = false; // desenhosDosChefes.js
  chefe.acabouDeDesenhar = false;
  chefe.jaDeuOGolpeFinal = false; // golpesDaFaseFinal.js
  chefe.estaNumGolpe = false;
  chefe.golpesSeguidos = 0;
  chefe.golpesAteARaiva = 0;
  chefe.tempoDaRaiva = -1;
  descansar(chefe);
  zerarCara(chefe.cara);
  zerarRosto(chefe.rosto);
  zerarRaiva(chefe.raiva);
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
  chefe.tirarDaPlaca?.();
  zerarCara(chefe.cara);
  zerarRosto(chefe.rosto);
  zerarRaiva(chefe.raiva);
  chefe.estrelinhas.zerar();
  chefe.ficha.esconderExtras?.(chefe);
  mudarDeEstadoDoChefe(chefe, ESTADO_ESCONDIDO);
}

// A cada quadro (o jogo não congelado). segundos: do quadro (0 na pausa de impacto).
export function atualizarChefe(chefe, segundos) {
  chefe.ficha.atualizarExtras?.(chefe, segundos);
  moverOndaDeRaiva(chefe, segundos);
  if (chefe.estado === ESTADO_ESCONDIDO) return;
  chefe.tempoVivo += segundos;
  // Os estados de luta andam na velocidade do chefe (mais rápido nas ilhas seguintes e na fase 2)
  const segundosDoEstado = chefe.estado.tempoReal ? segundos : segundos * chefe.multiplicadorDeVelocidade;
  chefe.tempoNoEstado += segundosDoEstado;
  chefe.tempoDeAbertura = Math.max(0, chefe.tempoDeAbertura - segundos);
  if (chefe.estaLutando && chefe.tempoDeAbertura <= 0) chefe.tempoSemFicarTonto += segundos;
  chefe.tranco = Math.max(0, chefe.tranco - segundos / DURACAO_DO_TRANCO);
  chefe.risoRestante = Math.max(0, chefe.risoRestante - segundos);
  // A pose pedida começa zerada; o estado liga o que usa
  Object.assign(chefe.poseAlvo, chefe.ficha.poseZerada);
  chefe.estado.atualizar(chefe, segundosDoEstado);
  atualizarRaivaNoGolpe(chefe, segundos);
  if (chefe.risoRestante > 0 && chefe.estaLutando) chefe.poseAlvo.riso = Math.max(chefe.poseAlvo.riso, 1);
  if ('boca' in chefe.poseAlvo && estaDeBocaAberta(chefe.cara)) chefe.poseAlvo.boca = 1;
  const corDaRaiva = chefe.raiva.quanto + (estaBravo(chefe) ? 1 : -1) * (segundos / TEMPO_PARA_CORAR);
  corar(chefe.raiva, THREE.MathUtils.clamp(corDaRaiva, 0, 1));
  soltarBichosSeFaltar(chefe, segundos);
  empurrarJogador(chefe);
  // A pose mostrada anda até a pedida (sem trancos entre um estado e outro)
  const passo = 1 - Math.exp(-SUAVIDADE_DA_POSE * segundos);
  for (const chave in chefe.poseAlvo) chefe.pose[chave] += (chefe.poseAlvo[chave] - chefe.pose[chave]) * passo;
  desfazerCareta(chefe.cara);
  chefe.ficha.posar(chefe.partes, chefe.pose, chefe.tempoVivo);
  moverRosto(chefe, segundos);
  mostrarCareta(chefe.cara, segundos, chefe.tempoVivo);
  chefe.ficha.vestir?.(chefe.partes, chefe.pose, chefe.tempoVivo);
  if (!chefe.controladoPorFora) colocarModeloNoLugar(chefe);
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
  desfazerCareta(chefe.cara);
  chefe.ficha.posar(chefe.partes, chefe.pose, chefe.tempoVivo);
  chefe.ficha.vestir?.(chefe.partes, chefe.pose, chefe.tempoVivo);
}

function colocarModeloNoLugar(chefe) {
  const modelo = chefe.modelo;
  modelo.position.set(chefe.x + medirTremidaDaRaiva(chefe.raiva, chefe.tempoVivo), chefe.y + (chefe.alturaDoSusto || 0), chefe.z);
  modelo.rotation.set(chefe.giroDoVoo || 0, chefe.angulo, 0, 'YXZ');
  // Apanhou: amassa e estica um instante
  const amassado = Math.sin(chefe.tranco * Math.PI) * 0.08;
  modelo.scale.set(1 + amassado, 1 - amassado, 1 + amassado);
}

// ---------- Dano ----------

// Um golpe de "valor" (em tapas) acertou o chefe
export function causarDanoNoChefe(chefe, valor, frenteX = 0, frenteZ = 0) {
  if (!chefe.podeSerAcertado || !chefe.estaLutando) return;
  const naAbertura = chefe.tempoDeAbertura > 0;
  let dano = valor * (naAbertura ? MULTIPLICADOR_NA_ABERTURA : 1);
  // Cada fase é um pedaço da barra: o golpe para no fim dele
  // (na cena entre as fases sobra 1: a fase nova não acaba antes de começar)
  const vidaNoFimDaFase = medirVidaNoFimDaFase(chefe) + (chefe.estado.nome === 'furia' ? 1 : 0);
  dano = Math.min(dano, chefe.vida - vidaNoFimDaFase);
  chefe.vida = Math.max(0, chefe.vida - dano);
  const acabouAFase = chefe.estado.nome !== 'furia' && chefe.vida <= vidaNoFimDaFase + 0.001;
  if (acabouAFase) chefe.vida = vidaNoFimDaFase;
  chefe.tranco = 1;
  if (chefe.tempoVivo - chefe.momentoDoUltimoGolpe > PAUSA_QUE_ZERA_OS_GOLPES) chefe.golpesSeguidos = 0;
  if (chefe.tempoVivo - chefe.momentoDoUltimoGolpe > PAUSA_QUE_ACALMA) chefe.golpesAteARaiva = 0;
  chefe.momentoDoUltimoGolpe = chefe.tempoVivo;
  chefe.golpesSeguidos += 1;
  if (chefe.estado.nome !== 'furia' && !estaBravo(chefe)) chefe.golpesAteARaiva += 1;
  fazerCareta(chefe, chefe.golpesSeguidos, acabouAFase);
  chefe.eventos.aoLevarGolpe?.(Math.max(1, Math.round(dano)), naAbertura);
  if (acabouAFase) chefe.eventos.aoAcabarFase?.();
  if (chefe.vida <= 0) {
    // O golpe final já o joga no mar (versão 1.0.30: sem yoink)
    chefe.tempoDeAbertura = 0;
    chefe.ficha.esconderExtras?.(chefe);
    jogarChefeNoMar(chefe, frenteX, frenteZ);
    chefe.eventos.aoFicarSemVida?.();
    return;
  }
  if (acabouAFase) passarDeFase(chefe);
  else if (chefe.golpesAteARaiva >= GOLPES_ATE_FICAR_BRAVO) irritarChefe(chefe);
}
// Quanto de vida sobra quando a fase de agora acabar
function medirVidaNoFimDaFase(chefe) {
  const { vidaPorFase } = chefe.ficha;
  if (!vidaPorFase) return (chefe.vidaMaxima * (FASES - chefe.fase)) / FASES;
  let resto = 0;
  for (let i = chefe.fase; i < vidaPorFase.length; i++) resto += vidaPorFase[i];
  return resto;
}
// Fase nova: mais rápido, e a ficha libera os golpes novos vendo chefe.fase
export function passarDeFase(chefe) {
  const { ficha } = chefe;
  chefe.fase += 1;
  chefe.multiplicadorDeVelocidade *= ficha.aceleracaoPorFase ?? (chefe.fase === 2 ? ficha.aceleracaoNaFase2 : ACELERACAO_NA_FASE_3);
  chefe.tempoDeAbertura = 0;
  chefe.golpesAteARaiva = 0;
  descansar(chefe);
  // Com 5 fases, o galo vem na 3ª e o olho roxo na 4ª
  incharCara(chefe.cara, chefe.fase - (contarFases(chefe) > FASES ? 1 : 0));
  mudarDeEstadoDoChefe(chefe, ficha.estadoDaFuria || ESTADO_FURIA);
  chefe.eventos.aoEntrarNaFase?.(chefe.fase);
}

// Sala de testes (versão 1.0.63): acaba a fase de agora na hora (na última, o chefe perde)
export function adiantarFase(chefe) {
  if (!chefe.estaLutando || chefe.estado.nome === 'furia' || chefe.estado.ehDerrota || chefe.ficha.adiantarFase?.(chefe)) return;
  chefe.podeSerAcertado = true;
  chefe.tempoDeAbertura = 1;
  causarDanoNoChefe(chefe, chefe.vidaMaxima);
}
export function deixarTonto(chefe) {
  if (!chefe.estaLutando || chefe.estado.ehDerrota || chefe.ficha.temAlvoAberto && chefe.fase === 1) return; // no Kraken, primeiro os tentáculos
  chefe.podeSerAcertado = true;
  chefe.estaNumGolpe = false;
  mudarDeEstadoDoChefe(chefe, chefe.ficha.estadoTonto);
}

// O bicho jogado pelo jogador chegou (mobs.js, jogarNoAlvo).
// Sempre machuca (versão 1.0.71, pedido do dono): também quem se escondeu com o bicho já no ar
export function acertarChefeComBicho(chefe) {
  if (!chefe.estaLutando || chefe.estado.ehDerrota || chefe.vida <= 0) return;
  const estavaProtegido = !chefe.podeSerAcertado;
  const estadoDeAntes = chefe.estado;
  chefe.podeSerAcertado = true;
  causarDanoNoChefe(chefe, DANO_DO_BICHO_ARREMESSADO);
  if (!estavaProtegido) return;
  if (chefe.estado === estadoDeAntes) chefe.podeSerAcertado = false; // continua escondido
  else chefe.estaEscondido = false; // acabou uma fase: saiu do esconderijo
}
// Dá para jogar um bicho nele? Escondido, só o Crocodilo com os olhos de fora
export const podeLevarBichoJogado = (chefe) => chefe.estaLutando && !chefe.foiDerrotado && !chefe.estado.ehDerrota
  && (chefe.podeSerAcertado || Boolean(chefe.ficha.podeLevarBichoEscondido?.(chefe)));

// Tonto, ele vira para o jogador sem dar as costas para a câmera (que fica sempre em +z): dá para ver
// as caretas (versão 1.0.58). Não vale para quem está preso num buraco ou fora do navio
const VIRADA_DO_TONTO = 1.15; // radianos a partir da câmera
const VELOCIDADE_DO_TONTO = 3; // radianos por segundo
function mostrarACara(chefe, segundos) {
  if (chefe.ficha.viveEmBuracos || chefe.ficha.distanciaDoMeio) return;
  virarChefePara(chefe, THREE.MathUtils.clamp(medirAteOJogador(chefe).angulo, -VIRADA_DO_TONTO, VIRADA_DO_TONTO), VELOCIDADE_DO_TONTO, segundos);
}

// TONTO (versão 1.0.55, pedido do dono: "faça chefes ficarem atordoados depois de darem certos golpes"):
// parado, com as estrelinhas girando. Cada golpe vale o dobro; no
// fim acorda com um susto (olhos arregalados e um pulinho).
// posar: a pose pedida, ou uma função (chefe, segundos). ehDaBatida: bateu a cabeça (não espera o cansaço)
export function criarEstadoTonto({ duracao = TEMPO_TONTO, posar = { tonta: 1 }, lerProximo }) {
  return {
    nome: 'tonto',
    ehTonto: true,
    ehDaBatida: duracao === TEMPO_TONTO_DA_BATIDA,
    lerProximo,
    tempoReal: true, // não encurta com a velocidade do chefe
    entrar(chefe) {
      chefe.tempoDeAbertura = duracao;
      chefe.golpesSeguidos = chefe.golpesAteARaiva = 0;
    },
    atualizar(chefe, segundos) {
      mostrarACara(chefe, segundos);
      if (typeof posar === 'function') posar(chefe, segundos);
      else Object.assign(chefe.poseAlvo, posar);
      if (chefe.tempoNoEstado < duracao) return;
      if (!chefe.dados.jaLevouSusto) {
        chefe.dados.jaLevouSusto = true;
        levarSusto(chefe.cara, DURACAO_DO_SUSTO);
      }
      const fracao = Math.min(1, (chefe.tempoNoEstado - duracao) / DURACAO_DO_SUSTO);
      chefe.poseAlvo.tonta = 0;
      chefe.alturaDoSusto = ALTURA_DO_SUSTO * Math.sin(fracao * Math.PI);
      if (fracao < 1) return;
      chefe.alturaDoSusto = 0;
      mudarDeEstadoDoChefe(chefe, lerProximo(chefe));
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
  if (chefe.tempoSemBichos < TEMPO_SEM_BICHOS_PARA_SOLTAR) return;
  chefe.tempoSemBichos = 0;
  chefe.contexto.soltarBichos(BICHOS_SOLTOS_DE_CADA_VEZ, chefe.ficha.escolherOrigemDosBichos?.(chefe));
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

// Tenta acertar o jogador (forca: de 0 a 1, o quanto ele voa além do voo mínimo). Acertou: o chefe ri.
export function tentarAcertarJogador(chefe, origemX, origemZ, forca) {
  if (!chefe.contexto.ferirJogador(origemX, origemZ, VOO_MINIMO + forca * VOO_A_MAIS)) return false;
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
  const divisoes = document.getElementById('divisoesDoChefe');
  let fracaoMostrada = -1;
  return {
    // pedacos: o tamanho de cada parte da barra (uma por fase, versão 1.0.57)
    mostrar(nomeDoChefe, pedacos = [1]) {
      divisoes.replaceChildren(...pedacos.map((tamanho) => {
        const pedaco = document.createElement('i');
        pedaco.style.flexGrow = tamanho;
        return pedaco;
      }));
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
export const contarFases = (chefe) => chefe.ficha.vidaPorFase?.length ?? FASES;
// O tamanho dos pedaços da barra dele, a fase 1 à direita (a barra esvazia da direita para a esquerda)
export const lerPedacosDaBarra = (chefe) => (chefe.ficha.vidaPorFase ? [...chefe.ficha.vidaPorFase].reverse() : Array(FASES).fill(1));
