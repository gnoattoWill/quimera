// Mobs pequenos (GDD 12): IA mais simples que a dos chefes, como máquina de estados
// (um estado por função). Mobs: peixe (no lugar do peixe-espada desde a versão 1.0.61), sapo
// saltador e os da praia e do mar (o tatu e o baiacu saíram na 1.0.16, pedido do dono), com a
// mesma IA e números próprios (TIPOS_DE_MOB).
//
//   patrulhando ──vê o jogador──▶ perseguindo ──chegou perto──▶ avisando ──▶ ataque ──▶ recuperando
//        ▲                            │                                                      │
//        └────jogador fugiu longe─────┘◀─────────────────────────────────────────────────────┘
//   levou golpe: não para mais (o atordoamento saiu na versão 0.20.52, decisão do dono); só dá
//   um tranco no corpo. No 3º golpe seguido contra-ataca (no chão ou no ar).
//   jogado no ar (lançador ou mergulho do jogador) ▶ noAr ▶ caiu ▶ perseguindo (a fuga com vida
//   baixa saiu na versão 0.20.65, decisão do dono)
//   vida zerada ▶ some na hora numa fumaça (versão 0.20.63, decisão do dono; a tela solta a
//   fumaça; sem carne desde a versão 1.0.1). Não renasce (versão 0.20.6, decisão do
//   dono): volta só quando o jogador entra de novo no mapa.
// Vida (versão 0.20.64, decisão do dono: de volta em números, mais equilibrada): um mob morre
// com uns 5 ou 6 golpes do Espadão (o mergulho não tira vida: só atordoa e faz quicar).
//
// Ataques:
// - peixe (era o peixe-espada): se dobra e se DEBATE, varrendo a frente em pêndulo (o chute da
//   seriema ficou no código, sem ninguém usando);
// - sapo saltador (0.20.65): agacha e SALTA em cima do jogador (avisandoOSalto ▶ saltando); o
//   pouso fere em volta;
// - estrela-do-mar (1.0.9, o ataque era do tatu): vira disco e sai RICOCHETEANDO (enrolando ▶
//   rolando): bate nas paredes e beiradas e volta, às vezes mirando no jogador;
// Com um chefe lutando com o jogador, os mobs ficam mais calmos: veem de mais perto,
// desistem antes e demoram mais entre um ataque e outro.
import { VELOCIDADE_NA_LAMA } from './lamaDoMangue.js';
import * as THREE from 'three';
import { posarPeixe } from './peixe.js';
import { criarModeloDoPeixeDesenho } from './peixeDesenho.js';
import { pintarDeDourado } from './dourado.js';
import { esquecerDesgaste } from './desgasteDoBicho.js';
import { criarModeloDoSapo, posarSapo } from './sapo.js';
import { criarModeloDoCaranguejo, posarCaranguejo } from './caranguejo.js';
import { criarModeloDoPolvo, posarPolvo } from './polvo.js';
import { criarModeloDaEstrelaDoMar, posarEstrelaDoMar } from './estrelaDoMar.js';
import { criarModeloDaAguaViva, posarAguaViva } from './aguaViva.js';
import { criarModeloDoCavaloMarinho, posarCavaloMarinho } from './cavaloMarinho.js';
import { criarModeloDaArraia, posarArraia } from './arraia.js';
import { manterDentroDoMapa, afastarJogadorDoInimigo } from './jogador.js';
import { lancarNoAr, estaNoAr, prenderNaPosicao, acelerarAQueda, GRAVIDADE } from './terreno.js';
import { obterAlturaDoChao } from './terreno.js';
import { criarEstrelinhas, levarUmGolpe, GOLPES_PARA_DERROTAR_MOB } from './estrelinhas.js';
import { criarBarrinhaDeVida } from './barrinhaDeVida.js';
import { tocarEstrelaAparecendo, tocarChoque } from './sons.js';
import { montarComMaisLados } from './geometriaFacetada.js';
import { VOLTAS_DE_TINTA_POR_GIRO } from './tirosDosMobs.js';
import { RITMO_DO_BICHO_LENTO } from './arremessosDosBichos.js';

// Versão 0.20.20 (decisão do dono): todo dano de mob valia 40% do que está nas regras.
// Versão 0.20.62 (decisão do dono: os oponentes dão mais dano): o dobro, 80%.
// Versão 0.20.64 (vida equilibrada): o número das regras (bicada da seriema 10, chute 16;
// mordida do cachorro-do-mato, que saiu na 0.20.65, 12): com 100 de vida, uns 10 acertos para desmaiar
// Versão 0.20.65 (decisão do dono: mobs mais fracos): metade do número das regras
const MULTIPLICADOR_DO_DANO_DOS_MOBS = 0.5;
// Versão 0.20.62 (decisão do dono: golpe mais telegrafado): todo aviso de ataque dura 50% a
// mais que nas regras (o contorno vermelho que vinha junto saiu na 0.20.63, decisão do dono)
const MULTIPLICADOR_DO_TEMPO_DE_AVISO = 1.5;
// Versão 0.20.67 (decisão do dono): os golpes dos mobs também jogam o personagem longe (sem
// atordoar). As bolhas só dão o empurrãozinho. Desde a versão 0.20.68 (decisão do dono) tão longe
// quanto o golpe de chefe (força 1, ~5,5 m; era 0,5).
const FORCA_DO_LANCAMENTO_PELOS_MOBS = 1;

// Valores da seriema [PROPOSTA]
const REGRAS_DA_SERIEMA = {
  alturaDoNumero: 0.8, // onde aparece o dano (metros acima dos pés, antes do aumento)
  dano: 10,
  velocidadeAndando: 1.1,
  velocidadeCorrendo: 3.6,
  raioDaPatrulha: 2.5,
  distanciaDeVisao: 5.5,
  distanciaParaDesistir: 9,
  distanciaParaAtacar: 1.7, // para longe o bastante para ser vista na frente do jogador
  alcanceDaBicada: 1.5,
  avancoDaBicada: 0.6, // bote para a frente
  tempoDeAviso: 0.55, // dá tempo de sair do caminho
  // Ataque em pêndulo (versão 0.20.67, decisão do dono: "vai e volta"): no lugar da bicada reta,
  // a cabeça varre a frente de um lado ao outro e volta, acertando uma vez em cada passada
  tempoDoPendulo: 0.75, // segundos das duas passadas
  anguloDoPendulo: 1.0, // radianos para cada lado da frente que a cabeça varre
  tempoDeRecuperar: 0.6, // a hora boa para bater (0,8 até a versão 0.20.66)
  raio: 0.35,
  // Ataque a mais (versão 0.20.6): 'chute' (seriema)
  ataqueExtra: 'chute',
  chanceDoAtaqueExtra: 0.35,
  recargaDoAtaqueExtra: 4,
  multiplicadorDoDanoDoExtra: 1.6,
  tempoDeAvisoDoExtra: 0.6,
  tempoDoChute: 0.3,
  alcanceDoChute: 1.4,
  avancoDoChute: 0.5,
};
// Peixe (versão 1.0.61): as regras que eram do peixe-espada
const REGRAS_DO_PEIXE = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 0.7, // inimigo 30% menor (versão 1.0.72, pedido do dono); na mão, o tamanho de sempre
  alturaDoNumero: 0.7,
  distanciaParaAtacar: 1.25, // 1,7 e 1,6 até a versão 1.0.71: o golpe encolheu com ele
  alcanceDaBicada: 1.12,
  ataqueExtra: null,
  // Em sequência (versão 1.0.17, pedido do dono: "como o sapo"): 2 varridas seguidas, a 2ª com
  // um aviso curto (mira de novo)
  ataquesPorSequencia: 2,
  tempoEntreAtaques: 0.2,
};
// Ema e teiú (versão 0.20.49) saíram na 0.20.64 (decisão do dono)
// Urubu (versão 0.20.50) saiu na 0.20.64 (decisão do dono); o cachorro-do-mato, na 0.20.65.

// ---------- Mobs novos (versão 0.20.65, decisão do dono) [PROPOSTA nos números] ----------
// Sapo saltador: anda aos pulinhos. Perto (distanciaParaAtacar), agacha (o aviso) e dá um SALTO
// alto em cima de onde o jogador estava; no pouso, acerta quem estiver em volta.
const REGRAS_DO_SAPO_SALTADOR = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 1.5, // 1,5 vez maior que os outros mobs (versão 0.20.66, decisão do dono)
  ataque: 'salto',
  alturaDoNumero: 0.55,
  dano: 18,
  velocidadeAndando: 0.9,
  velocidadeCorrendo: 2.6,
  distanciaDeVisao: 6.5,
  distanciaParaAtacar: 4, // começa o salto daqui (cresce com o tamanho: ~5,3 m)
  tempoDeAviso: 0.6,
  tempoDoSalto: 0.75, // segundos no ar
  saltosPorAtaque: 3, // saltos seguidos (versão 0.20.66, decisão do dono)
  tempoEntreSaltos: 0.2, // agachado entre um salto e o próximo (aviso curto, mira de novo)
  alcanceDoSalto: 7, // metros no máximo
  alcanceDoPouso: 1.2, // raio do baque no pouso (cresce com o tamanho)
  recargaDoAtaque: 0.8, // 1,2 até a versão 0.20.66 (mobs atacando mais)
  tempoDeRecuperar: 1.0,
  raio: 0.38,
  ataqueExtra: null,
};
// ---------- Mobs da praia (versão 1.0.8, pedido do dono) [PROPOSTA nos números] ----------
// Caranguejo: corre de lado, rápido; perto, levanta as pinças (aviso) e dá 3 beliscões seguidos.
const REGRAS_DO_CARANGUEJO = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 1.2,
  ataque: 'pinca',
  alturaDoNumero: 0.45,
  dano: 10,
  velocidadeAndando: 1.6,
  velocidadeCorrendo: 4.4,
  distanciaParaAtacar: 1.3,
  tempoDeAviso: 0.45,
  tempoDasPincadas: 0.75, // segundos dos 3 beliscões
  pincadasPorAtaque: 3,
  alcanceDaPinca: 1.3,
  avancoDaPinca: 0.5,
  tempoDeRecuperar: 0.7,
  raio: 0.38,
  ataqueExtra: null,
};
// Polvo: chega perto, levanta os tentáculos (aviso) e gira chicoteando tudo em volta dele.
const REGRAS_DO_POLVO = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 1.3,
  ataque: 'chicote',
  alturaDoNumero: 0.6,
  dano: 14,
  velocidadeAndando: 1.0,
  velocidadeCorrendo: 2.9,
  distanciaParaAtacar: 1.6,
  tempoDeAviso: 0.6,
  tempoDoChicote: 1.0,
  voltasDoChicote: 2,
  alcanceDoChicote: 0.75, // além do raio
  tempoDeRecuperar: 0.8,
  raio: 0.4,
  ataqueExtra: null,
};
// ---------- Mobs do mar (versão 1.0.9, pedido do dono) [PROPOSTA nos números] ----------
// Estrela-do-mar: levanta do chão e se joga girando como um disco, quicando nas paredes (o mesmo
// ricochete que era do tatu, mais rápido e com menos quiques; o tatu saiu na versão 1.0.16).
const REGRAS_DA_ESTRELA_DO_MAR = {
  ...REGRAS_DA_SERIEMA,
  ataque: 'ricochete',
  distanciaDeVisao: 7,
  ataqueExtra: null,
  tamanho: 1.2,
  alturaDoNumero: 0.45,
  dano: 12,
  velocidadeAndando: 1.2,
  velocidadeCorrendo: 3.2,
  distanciaParaAtacar: 4,
  tempoDeAviso: 0.6,
  velocidadeRolando: 9.5,
  tempoMaximoRolando: 2,
  ricochetesMaximos: 2,
  mirarNoJogadorNoRicochete: 0.6,
  alcanceDaBola: 0.35,
  recargaDoAtaque: 1.0,
  tempoDeRecuperar: 0.9,
  raio: 0.36,
  ataquesPorSequencia: 2, // versão 1.0.17: se joga 2 vezes seguidas, mirando de novo
  tempoEntreAtaques: 0.25,
  inimigosDoArremesso: 2, // capturada: quica em até 2 inimigos (eram 3 até a versão 1.0.15, pedido do dono)
};
// Água-viva: flutua devagar; perto, pisca (aviso) e solta um choque em volta dela.
const REGRAS_DA_AGUA_VIVA = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 1.2,
  ataque: 'choque',
  alturaDoNumero: 0.75,
  dano: 12,
  velocidadeAndando: 0.7,
  velocidadeCorrendo: 1.9,
  distanciaParaAtacar: 1.5,
  tempoDeAviso: 0.7,
  tempoDoChoque: 0.5,
  alcanceDoChoque: 0.8, // além do raio
  ataquesPorSequencia: 3, // versão 1.0.17: 3 choques seguidos
  tempoEntreAtaques: 0.2,
  tempoDeRecuperar: 0.9,
  raio: 0.34,
  ataqueExtra: null,
};
// Arraia: desliza rápido rente à areia; perto, levanta o rabo (aviso) e dá uma rabada com o
// ferrão por cima do corpo: longe e estreita, na frente dela.
const REGRAS_DA_ARRAIA = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 1.3,
  ataque: 'ferrao',
  alturaDoNumero: 0.4,
  dano: 14,
  velocidadeAndando: 1.6,
  velocidadeCorrendo: 4.8,
  velocidadeDeVirar: 5,
  distanciaParaAtacar: 1.9,
  tempoDeAviso: 0.55,
  tempoDoFerrao: 0.45,
  alcanceDoFerrao: 1.8,
  avancoDoFerrao: 0.6,
  ataquesPorSequencia: 3, // versão 1.0.17: 3 rabadas com bote seguidas
  tempoEntreAtaques: 0.2,
  tempoDeRecuperar: 0.8,
  raio: 0.42,
  ataqueExtra: null,
};
// Cavalo-marinho (versão 1.0.20, pedido do dono): quica no rabo; de longe, enche o peito (aviso)
// e sopra bolhas no jogador (bolhas.js). A bolha que encosta prende o jogador; qualquer ataque estoura.
const REGRAS_DO_CAVALO_MARINHO = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 1.2,
  ataque: 'bolhas',
  alturaDoNumero: 0.8,
  dano: 0, // a bolha não dá dano: prende
  velocidadeAndando: 0.9,
  velocidadeCorrendo: 2.6,
  distanciaParaAtacar: 4, // de longe (com a escala, ~5,3 m: alcança da roda em volta do jogador)
  tempoDeAviso: 0.6,
  tempoDoSopro: 0.45,
  ataquesPorSequencia: 2, // 2 bolhas seguidas
  tempoEntreAtaques: 0.3,
  tempoDeRecuperar: 1.1,
  raio: 0.3,
  ataqueExtra: null,
};
// Com um chefe lutando com o jogador (versão 0.20.6, decisão do dono)
const MULTIPLICADOR_DA_VISAO_COM_CHEFE = 0.5;
const MULTIPLICADOR_PARA_DESISTIR_COM_CHEFE = 0.6;
const MULTIPLICADOR_DO_DESCANSO_COM_CHEFE = 2.5; // tempo parado depois de cada ataque
const CHANCE_DO_EXTRA_COM_CHEFE = 0.3; // o ataque a mais sai bem menos

// Versão 0.20.50 (decisão do dono): todos os mobs com o DOBRO do tamanho e o TRIPLO da vida.
// O corpo (raio) e o alcance dos ataques crescem junto com o tamanho.
export const ESCALA_DOS_MOBS = 2 / 1.5; // versão 0.20.51: 1,5 vez menor que na 0.20.50 (era 2)
// Sem vida desde a versão 1.0.6 (decisão do dono): todo mob cai com GOLPES_PARA_DERROTAR_MOB
// golpes (estrelinhas.js); a "vidaMaxima" das regras passa a ser esse número de golpes.
const MEDIDAS_QUE_CRESCEM = [
  'raio', 'distanciaParaAtacar', 'alcanceDaBicada', 'avancoDaBicada', 'alcanceDoChute', 'avancoDoChute',
  'alcanceDaRabada', 'alturaDoNumero', 'alcanceDoSalto', 'alcanceDoPouso', 'distanciaMinima',
  'alcanceDaBola', 'alcanceDaPinca', 'avancoDaPinca', 'raioDosEspinhos', 'alcanceDoChicote',
  'alcanceDoChoque', 'alcanceDoFerrao', 'avancoDoFerrao',
];
// Tamanho a mais de alguns tipos (regras.tamanho, versão 0.20.66: sapos e tatu 1,5 vez maiores).
// Ele cresce o modelo e as medidas do corpo; as distâncias de ataque ficam como estavam.
const MEDIDAS_DO_CORPO = ['raio', 'alturaDoNumero', 'alcanceDoPouso', 'alcanceDaBola', 'raioDosEspinhos', 'alcanceDoChicote'];
function aumentarRegras(regras) {
  const tamanho = regras.tamanho || 1;
  const aumentadas = { ...regras, vidaMaxima: GOLPES_PARA_DERROTAR_MOB, escala: ESCALA_DOS_MOBS * tamanho };
  for (const nome of MEDIDAS_QUE_CRESCEM) if (nome in regras) aumentadas[nome] = regras[nome] * ESCALA_DOS_MOBS;
  for (const nome of MEDIDAS_DO_CORPO) if (nome in regras) aumentadas[nome] *= tamanho;
  return aumentadas;
}

// Trava por golpe (versão 0.20.66, decisão do dono): todo golpe que acerta corta o ataque do mob
// (até o aviso) e o trava DURACAO_DA_TRAVA. O atordoamento por 3 golpes seguidos saiu na 1.0.6:
// agora o 3º golpe derrota.
const DURACAO_DA_TRAVA = 0.4; // segundos
const DURACAO_DO_TRANCO = 0.3; // segundos: o corpo encolhe e estica quando apanha

// Mergulho do jogador (versão 0.20.52, decisão do dono): o mob da frente desce rápido e, ao bater
// no chão, leva o dano da batida e quica um pouco (dá para emendar outro golpe ou o lançador)
const VELOCIDADE_DO_QUIQUE_NO_CHAO = 5.5;
const TREMOR_DO_QUIQUE_NO_CHAO = 0.15;

// Cada tipo de mob: os números, o modelo e a pose (a IA é a mesma para todos)
export const TIPOS_DE_MOB = {
  // Peixe (versão 1.0.61, pedido do dono): no lugar do peixe-espada; vive se debatendo
  // Versão 1.0.69: o visual é o de peixeDesenho.js; a pose continua a de peixe.js
  peixe: { regras: aumentarRegras(REGRAS_DO_PEIXE), criarModelo: criarModeloDoPeixeDesenho, posar: posarPeixe },
  sapoSaltador: { regras: aumentarRegras(REGRAS_DO_SAPO_SALTADOR), criarModelo: (opcoes) => criarModeloDoSapo('sapoSaltador', opcoes), posar: posarSapo },
  // Mobs da praia (versão 1.0.8)
  caranguejo: { regras: aumentarRegras(REGRAS_DO_CARANGUEJO), criarModelo: criarModeloDoCaranguejo, posar: posarCaranguejo },
  polvo: { regras: aumentarRegras(REGRAS_DO_POLVO), criarModelo: criarModeloDoPolvo, posar: posarPolvo },
  // Mobs do mar (versão 1.0.9)
  estrelaDoMar: { regras: aumentarRegras(REGRAS_DA_ESTRELA_DO_MAR), criarModelo: criarModeloDaEstrelaDoMar, posar: posarEstrelaDoMar },
  aguaViva: { regras: aumentarRegras(REGRAS_DA_AGUA_VIVA), criarModelo: criarModeloDaAguaViva, posar: posarAguaViva },
  arraia: { regras: aumentarRegras(REGRAS_DA_ARRAIA), criarModelo: criarModeloDaArraia, posar: posarArraia },
  cavaloMarinho: { regras: aumentarRegras(REGRAS_DO_CAVALO_MARINHO), criarModelo: criarModeloDoCavaloMarinho, posar: posarCavaloMarinho }, // versão 1.0.20
};

// Estados em que o mob já está atacando: o contra-ataque não recomeça o ataque (preenchido abaixo)
const ESTADOS_DE_ATAQUE = new Set();
// Estados que ocupam uma vaga da fila de ataque: os de ataque (preenchido abaixo)
const ESTADOS_QUE_OCUPAM_A_VEZ = new Set();
// Estados dos mobs novos que cuidam do próprio aviso (posar não o apaga; preenchido abaixo)
const AVISOS_DOS_MOBS_NOVOS = new Set();
// Mobs novos (versão 0.20.65)
const ALTURA_DA_BEIRADA_DO_TATU = 0.6; // chão descendo mais que isso na frente: ricocheteia
const RAIO_DA_BOLA_DO_TATU = 0.29; // metros (o raio da bola do antigo tatu; vale para a estrela-do-mar)
// Mob pego pelo jogador (versão 0.20.69): solto antes de usar, fica atordoado; tatu jogado
const DURACAO_DO_ATORDOAMENTO_AO_SER_SOLTO = 1.5; // segundos
const VELOCIDADE_DO_TATU_ARREMESSADO = 11; // m/s (o tatu rolando sozinho anda mais devagar)
const INIMIGOS_DO_TATU_ARREMESSADO = 2; // acerta no máximo 2 inimigos e volta (versão 1.0.2)
const DURACAO_DO_TATU_ARREMESSADO = 5; // segundos, no máximo: depois disso aparece na mão
const MIRA_DO_TATU_ARREMESSADO = 0.6; // de 0 a 1: quanto o ricochete na parede vira para o alvo
const TEMPO_RETO_DEPOIS_DA_PAREDE = 0.25; // segundos: o tatu jogado segue o quique antes de mirar de novo
const DISTANCIA_PARA_PEGAR_O_TATU_DE_VOLTA = 0.9; // metros do jogador: ele pega a bola
const ANGULO_DA_BICADA = 0.8; // radianos para cada lado da frente
const VELOCIDADE_DE_VIRAR = 8;
const PASSOS_POR_METRO = 4.5; // quanto a fase do passo anda por metro percorrido
// Atordoamento pelo lançador (versão 0.20.59; o mergulho deixou de atordoar na 0.20.66).
// Parado, sem atacar, com as estrelinhas girando. O tempo só conta com os pés no chão.
const DURACAO_DO_ATORDOAMENTO_DO_MOB = 2;
// Versão 1.0.12 (pedido do dono): com 3 estrelas o mob não some; fica NOCAUTEADO (atordoado,
// parado) por este tempo e pode ser pego pelo tapa. Ninguém pegou: acorda sem estrelas e volta a lutar.
const DURACAO_DO_NOCAUTE = 4.5; // segundos (6 até a versão 1.0.33; mais difícil)
// Maracujá (versão 1.0.28, frutas.js): segundos a mais no nocaute, até o fim da partida
let segundosAMaisNoNocaute = 0;
export function definirNocauteAMais(segundos) {
  segundosAMaisNoNocaute = segundos;
}
export function lerNocauteAMais() {
  return segundosAMaisNoNocaute;
}
const ESPERA_DO_ATAQUE_DE_LONGE_AO_APARECER = 1.5; // arcade: salto e bola não saem logo
// Fila de ataque (versão 0.20.67, decisão do dono: "os mobs atacam todos de uma vez"): no máximo
// MAXIMO_DE_MOBS_ATACANDO atacam ao mesmo tempo (do aviso ao fim do golpe), e um começa pelo menos
// INTERVALO_ENTRE_ATAQUES depois do outro. Quem está esperando a vez rodeia o jogador de longe.
// Versão 1.0.30 (pedido do dono: "mobs mais ativos"): 2 atacando de cada vez, um logo depois do
// outro, e os que esperam ficam mais perto
// Versão 1.0.34 (pedido do dono: "mobs mais difíceis"): 3 de cada vez (2 na luta com o chefe)
const MAXIMO_DE_MOBS_ATACANDO = 3; // (2 na 1.0.30)
const MAXIMO_DE_MOBS_ATACANDO_COM_CHEFE = 2;
const INTERVALO_ENTRE_ATAQUES = 0.2; // segundos (era 0,25)
const DISTANCIA_DE_ESPERA = 2.7; // metros do jogador, rodeando (era 3,2)
const VELOCIDADE_RODEANDO = 1.3; // m/s
const DISTANCIA_MINIMA_DO_JOGADOR = 0.4; // além do raio do mob: ele não entra dentro do jogador
const ALTURA_PARA_SE_EMPURRAR = 1.2; // metros: mais que isso de diferença, um passa por baixo do outro
// Mobs da praia capturados (versão 1.0.8, mobPego.js)

// posicoes: onde cada mob mora (y: altura do chão; sem y, o chão do andar 0). opcoes: as mesmas do mapa (curvatura).
// grupos: [{ tipoDoMob, posicoes: [[x, z, y], ...] }], um por tipo de mob do mapa (versão 0.20.65).
// quantidadeGuardada: mobs extras escondidos (do tipoDosGuardados) que um chefe pode invocar.
export function criarMobsDoMapa(cena, grupos, opcoes, quantidadeGuardada = 0, tipoDosGuardados = 'peixe') {
  const mobs = [];
  for (const grupo of grupos) {
    if (!TIPOS_DE_MOB[grupo.tipoDoMob]) continue;
    for (const [x, z, y] of grupo.posicoes) mobs.push(criarMob(grupo.tipoDoMob, x, z, y, opcoes));
  }
  const idDoTipo = TIPOS_DE_MOB[tipoDosGuardados] ? tipoDosGuardados : 'peixe';
  for (let i = 0; i < quantidadeGuardada; i++) {
    const mob = criarMob(idDoTipo, 0, 0, undefined, opcoes);
    mob.reaparece = false;
    guardarMob(mob);
    mobs.push(mob);
  }
  for (const mob of mobs) cena.add(mob.modelo);

  // contexto: { posicaoDoJogador, limiteDoMapa, obstaculos, ferirJogador(dano, x, z, tremor, y),
  //   chefeEstaLutando (um chefe está brigando com o jogador: mobs mais calmos) }
  const filaDeAtaque = { atacando: 0, espera: 0 };
  function atualizar(segundosDesdeUltimoQuadro, contexto) {
    // Fila de ataque: conta quem já está atacando (os estados mudam no meio do quadro; quem
    // começa um ataque soma 1 em pegarVezDeAtacar)
    filaDeAtaque.espera = Math.max(0, filaDeAtaque.espera - segundosDesdeUltimoQuadro);
    filaDeAtaque.atacando = 0;
    for (const mob of mobs) if (mob.podeSerAcertado && ESTADOS_QUE_OCUPAM_A_VEZ.has(mob.estado)) filaDeAtaque.atacando += 1;
    contexto.filaDeAtaque = filaDeAtaque;
    contexto.proximoAtacante = distribuirVagasNaRoda(mobs, contexto, segundosDesdeUltimoQuadro); // versão 1.0.20
    for (const mob of mobs) {
      // Ritmo da ilha (versão 1.0.34): o mob anda, avisa e ataca mais rápido; tonto ou na mão do
      // jogador, o tempo é o normal
      const estaLento = mob.tempoLento > 0; // tinta do polvo (versão 1.0.72, arremessosDosBichos.js)
      if (estaLento) mob.tempoLento -= segundosDesdeUltimoQuadro;
      const segundosDoMob = segundosDesdeUltimoQuadro * (mob.tempoAtordoado > 0 || mob.capturado || mob.vooAteOAlvo || mob.saltoGuiado ? 1 : (contexto.ritmoDosMobs || 1) * (estaLento ? RITMO_DO_BICHO_LENTO : 1));
      mob.tempoNoEstado += segundosDoMob;
      mob.tempoVivo += segundosDesdeUltimoQuadro; // água-viva e arraia ondulam mesmo paradas
      mob.recargaDoExtra = Math.max(0, mob.recargaDoExtra - segundosDoMob);
      if (mob.tempoAtordoado > 0 && !estaNoAr(mob.modelo.position)) mob.tempoAtordoado -= segundosDesdeUltimoQuadro;
      mob.estado(mob, contexto, segundosDoMob);
      // Quem está no ar sobe e cai mesmo se o estado não andar (versão 0.20.53). Chamar de
      // novo no mesmo quadro não dobra a gravidade: o tempo vem do último registro.
      // Na pausa de impacto (segundos = 0) fica parado, igual ao jogador.
      // O mob na mão do jogador (versão 0.20.69) não cai: quem o coloca no lugar é o combate.
      if (segundosDesdeUltimoQuadro > 0 && !mob.estaPego && !mob.saltoGuiado && !mob.vooAteOAlvo && estaNoAr(mob.modelo.position)) moverMob(mob, 0, 0, 0, contexto);
      verificarBatidaNoChao(mob, contexto);
      mostrarTranco(mob, segundosDesdeUltimoQuadro);
      // Vida (versão 1.0.22, pedido do dono): uma barrinha em cima da cabeça; as estrelinhas ficam
      // só no nocaute (3 golpes). Desde a versão 1.0.27 (pedido do dono) a vida não volta sozinha.
      const estaNaTela = mob.podeSerAcertado && mob.modelo.visible;
      mob.estrelinhas.atualizar(segundosDesdeUltimoQuadro, estaNaTela && mob.estaNocauteado ? mob.regras.vidaMaxima : 0, estaNaTela);
      mob.barrinhaDeVida.atualizar(segundosDesdeUltimoQuadro, mob.vida / mob.regras.vidaMaxima, estaNaTela && !mob.estaNocauteado);
    }
    separarMobs(mobs, contexto);
  }

  // Um chefe chama um mob guardado para o lugar (x, z). Devolve false se não houver nenhum livre.
  // Só os extras (reaparece = false): no arcade os mobs do mapa também ficam guardados, esperando as ondas
  function invocarMob(x, z, y = 0) {
    const mob = mobs.find((mobDaLista) => mobDaLista.estado === estadoGuardado && !mobDaLista.reaparece);
    if (!mob) return false;
    colocarMobEmCasa(mob, x, z, y);
    mob.vemSempre = true; // chamado pelo chefe: vem direto
    mudarDeEstado(mob, estadoPerseguindo);
    return true;
  }

  // Volta tudo ao começo (ao entrar de novo no mapa): os mortos levantam
  function reiniciar() {
    for (const mob of mobs) {
      mob.atrasoDoAtaque = 0;
      if (mob.reaparece) {
        colocarMobEmCasa(mob, mob.casaDoMapa.x, mob.casaDoMapa.z, mob.casaDoMapa.y);
        mudarDeEstado(mob, estadoPatrulhando);
      } else {
        guardarMob(mob);
      }
    }
  }

  // Arcade (versão 0.20.58): todos os mobs do mapa somem; as ondas chamam um por um.
  // manterCapturado (versão 0.20.70): o bicho do jogador passa para a próxima onda com ele
  function guardarTodos(manterCapturado = false) {
    for (const mob of mobs) {
      if (manterCapturado && mob.capturado) continue;
      guardarMob(mob);
    }
  }

  // Arcade: traz um mob guardado para (x, z). Ele fica "tempoParado" segundos olhando para o
  // jogador antes de ir atrás dele; perto, espera "atrasoDoAtaque" segundos antes de cada ataque.
  // Versão 1.0.11 (pedido do dono): com "doMar" ({ x, y, z }), ele PULA DO MAR dali e cai em
  // (x, z) num arco (parábola), depois de esperar "atrasoDoPulo" segundos debaixo d'água.
  function chamarMob(mob, x, z, y = 0, tempoParado = 0, atrasoDoAtaque = 0, doMar = null, atrasoDoPulo = 0) {
    colocarMobEmCasa(mob, x, z, y);
    mob.atrasoDoAtaque = atrasoDoAtaque;
    mob.tempoParaAparecer = tempoParado;
    mob.vemSempre = true; // onda do arcade: nunca perde o jogador de vista
    mob.recargaDoExtra = ESPERA_DO_ATAQUE_DE_LONGE_AO_APARECER;
    mudarDeEstado(mob, estadoAparecendo);
    if (doMar) comecarSaltoGuiado(mob, doMar, mob.casa, atrasoDoPulo, estadoPulandoDoMar);
  }

  const estaGuardado = (mob) => mob.estado === estadoGuardado;
  // Sala de testes (versão 1.0.63): mais bichos deste tipo, guardados. Devolve os novos
  function criarMais(idDoTipo, quantidade) {
    const novos = [];
    for (let i = 0; i < quantidade; i++) {
      const mob = criarMob(idDoTipo, 0, 0, undefined, opcoes);
      guardarMob(mob);
      cena.add(mob.modelo);
      mobs.push(mob);
      novos.push(mob);
    }
    return novos;
  }
  // Os derrotados voltam ao estoque (versão 1.0.34): na luta com o chefe os bichos nunca acabam
  function guardarMortos() {
    for (const mob of mobs) if (mob.estado === estadoMorto) guardarMob(mob);
  }

  // Apresentação do tipo novo (versão 1.0.20): o pulo do mar vira cena de cinema
  // (apresentacaoDoMob.js). O mob já fica no pouso, de pé; a cena só mexe no modelo.
  // Guarda em "saida" (Vector3) de onde ele pula. Devolve false se ele não está pulando do mar.
  function terminarPuloDoMar(mob, saida) {
    const salto = mob.saltoGuiado;
    if (!salto || mob.estado !== estadoPulandoDoMar) return false;
    saida.set(salto.deX, salto.deY, salto.deZ);
    mob.x = salto.paraX;
    mob.z = salto.paraZ;
    mob.modelo.position.set(salto.paraX, salto.paraY, salto.paraZ);
    mob.modelo.rotation.set(0, mob.angulo, 0);
    mob.modelo.visible = true;
    prenderNaPosicao(mob.modelo.position);
    mob.podeSerAcertado = true;
    mob.saltoGuiado = null;
    mudarDeEstado(mob, estadoAparecendo);
    return true;
  }

  return { mobs, atualizar, invocarMob, reiniciar, guardarTodos, guardarMortos, chamarMob, criarMais, guardarMob, estaGuardado, terminarPuloDoMar };
}

// ---------- Roda em volta do jogador (versão 1.0.20) ----------
// Pedido do dono: "os mobs estão ficando todos em um canto, faça eles circularem o personagem".
// Quem está esperando a vez de atacar ganha uma VAGA numa roda em volta do jogador: as vagas são
// divididas por igual (360° / quantos estão esperando), na ordem em que eles já estão (ninguém
// cruza com ninguém), e a roda toda gira devagar. Cada mob anda pela roda até a vaga dele.
const mobsNaRoda = []; // reaproveitada a cada quadro
const VELOCIDADE_DO_GIRO_DA_RODA = 0.35; // radianos por segundo
const compararAngulos = (mobA, mobB) => mobA.anguloNaRoda - mobB.anguloNaRoda;
// Devolve o próximo a atacar: o que espera a vez há mais tempo e está pronto (null: ninguém).
function distribuirVagasNaRoda(mobs, contexto, segundos) {
  const jogador = contexto.posicaoDoJogador;
  mobsNaRoda.length = 0;
  let proximoAtacante = null;
  for (const mob of mobs) {
    if (mob.estado !== estadoPerseguindo || !mob.podeSerAcertado || !mob.modelo.visible) continue;
    mob.anguloNaRoda = Math.atan2(mob.x - jogador.x, mob.z - jogador.z);
    mob.tempoEsperandoAVez += segundos;
    mobsNaRoda.push(mob);
    const temAtaqueDeLonge = mob.regras.ataque === 'salto' || mob.regras.ataque === 'ricochete';
    const estaPronto = !temAtaqueDeLonge || mob.recargaDoExtra <= 0;
    if (estaPronto && (!proximoAtacante || mob.tempoEsperandoAVez > proximoAtacante.tempoEsperandoAVez)) proximoAtacante = mob;
  }
  const quantidade = mobsNaRoda.length;
  if (quantidade === 0) return null;
  mobsNaRoda.sort(compararAngulos);
  // Onde começa a roda: a média (em círculo) de "ângulo atual - vaga", para mexer o mínimo
  const passo = (Math.PI * 2) / quantidade;
  let somaSeno = 0;
  let somaCosseno = 0;
  for (let i = 0; i < quantidade; i++) {
    const diferenca = mobsNaRoda[i].anguloNaRoda - i * passo;
    somaSeno += Math.sin(diferenca);
    somaCosseno += Math.cos(diferenca);
  }
  const comeco = Math.atan2(somaSeno, somaCosseno) + VELOCIDADE_DO_GIRO_DA_RODA * segundos;
  for (let i = 0; i < quantidade; i++) mobsNaRoda[i].anguloDaVaga = comeco + i * passo;
  return proximoAtacante;
}

function criarMob(idDoTipo, x, z, y, opcoes) {
  const tipo = TIPOS_DE_MOB[idDoTipo];
  const { modelo, partes } = montarComMaisLados(() => tipo.criarModelo(opcoes)); // dobro de lados (versão 1.0.9)
  const regras = tipo.regras;
  modelo.position.set(x, y ?? obterAlturaDoChao(x, z), z);
  modelo.scale.setScalar(regras.escala);
  const mob = {
    idDoTipo, // 'peixe', 'sapoSaltador', 'caranguejo'... (a caçada conta só os do tipo pedido)
    modelo,
    escala: regras.escala,
    escalaNaMao: regras.tamanho < 1 ? ESCALA_DOS_MOBS : regras.escala, // o peixe volta ao tamanho cheio na mão
    tempoLento: 0, // segundos com tinta do polvo
    ehDourado: false, // raro: vestido, o poder vale o dobro (versão 1.0.73)
    tranco: 0, // 1 logo depois de apanhar; volta a 0 em DURACAO_DO_TRANCO
    vaiQuicarNoChao: false, // foi jogado para baixo pelo mergulho e ainda não bateu no chão
    partes,
    regras,
    posarModelo: tipo.posar,
    casa: { x, z, y: modelo.position.y },
    casaDoMapa: { x, z, y: modelo.position.y }, // o lugar dele no mapa (o arcade muda a casa)
    x,
    z,
    raio: regras.raio,
    vida: regras.vidaMaxima, // golpes que ainda faltam para derrotar (versão 1.0.6)
    tempoSemApanhar: 0, // segundos desde o último golpe (as estrelinhas somem aos poucos)
    angulo: Math.random() * Math.PI * 2,
    estado: estadoPatrulhando,
    tempoNoEstado: 0,
    destino: null,
    tempoDeEspera: 0,
    fasePasso: 0,
    corrida: 0,
    aviso: 0,
    bicada: 0,
    jaBicou: false,
    pendulo: 0, // peixe: -1 a 1, o corpo varrendo a frente no ataque em pêndulo
    ladoDoPendulo: 1, // 1 ou -1: o lado de onde a cabeça começa
    passadasQueAcertaram: 0,
    empurraoX: 0,
    empurraoZ: 0,
    podeSerAcertado: true,
    ataqueAtual: 'bicada', // 'bicada' ou o ataque extra ('chute')
    chute: 0, // pose do chute (0 a 1)
    preparoDoChute: 0,
    recargaDoExtra: 0,
    // Mobs novos (versão 0.20.65)
    pernasEsticadas: 0, // sapo: pernas de trás esticadas no salto (0 a 1)
    saltosFeitos: 0, // sapo: saltos já dados na sequência de 3
    ataquesFeitos: 0, // versão 1.0.17: ataques já dados na sequência (peixe, estrela, água-viva, arraia)
    saltoDeX: 0, saltoDeZ: 0, saltoParaX: 0, saltoParaZ: 0, // salto do sapo: de onde e para onde
    tempoSemMirar: 0, // tatu jogado: segundos seguindo o quique da parede sem mirar
    enrolado: 0, // tatu: 0 aberto, 1 bola
    giroDaBola: 0,
    direcaoDaBolaX: 0,
    direcaoDaBolaZ: 1,
    ricochetes: 0,
    // Mobs da praia (versão 1.0.8)
    pinca: 0, // caranguejo: 0 a 1, beliscando
    pincadasFeitas: 0,
    chicote: 0, // polvo: 0 a 1, tentáculos esticados girando
    giroDosTentaculos: 0,
    // Mobs do mar (versão 1.0.9)
    choque: 0, // água-viva: 0 a 1, os raios estalando
    ferrao: 0, // arraia: 0 a 1, o rabo batendo
    sopro: 0, // cavalo-marinho: 0 a 1, soprando a bolha (versão 1.0.20)
    estaNaBolha: false, // preso numa bolha do cavalo-marinho do jogador (bolhas.js)
    tempoVivo: 0, // segundos desde que foi criado (para ondular parado)
    reaparece: true, // false: mob invocado, que fica guardado depois de morrer
    aoLevarGolpe: null, // a tela coloca aqui o que fazer (número do dano)
    aoMorrer: null, // a tela coloca aqui o que fazer quando ele morre: (mob) → fumaça, conta na onda
    tempoParaAparecer: 0, // arcade: segundos parado depois de aparecer
    atrasoDoAtaque: 0, // arcade: segundos perto do jogador antes de cada ataque
    tempoPerto: 0,
    anguloNaRoda: 0, // versão 1.0.20: onde ele está em volta do jogador (radianos)
    anguloDaVaga: null, // e onde fica a vaga dele na roda
    tempoEsperandoAVez: 0, // segundos esperando na roda (quem espera mais ataca primeiro)
    vemSempre: false, // chamado por uma onda do arcade (versão 0.20.68): persegue de qualquer distância (o golpe agora joga o jogador 5,5 m)
    tempoAtordoado: 0, // > 0: atordoado (estrelinhas); conta só no chão
    estrelinhas: null,
    estaPego: false, // na mão do jogador (versão 0.20.69, mobPego.js)
    capturado: false, // é do jogador (na mão ou rolando, o tatu jogado; versão 0.20.70)
    estaNocauteado: false, // 3 estrelas: atordoado, esperando ser pego (versão 1.0.12)
    aoSerCapturado: null, // a tela coloca: (mob) => conta para a onda
    aoSerSoltoPeloJogador: null, // a tela coloca: (mob) => volta a contar na onda
    danoDoArremesso: 0, // tatu jogado pelo jogador: o dano em cada inimigo
    atingidosPeloArremesso: new Set(), // tatu jogado: quem já levou (no máximo 2)
    estaVoltando: false, // tatu jogado: já acertou os inimigos e volta para o jogador

    // Bolha do cavalo-marinho do jogador (versão 1.0.20): preso, atordoado (bolhas.js desenha a bolha)
    // Devolve true se ficou preso (o nocauteado não fica: a bolha só estoura)
    prenderNaBolha(duracao) {
      if (!mob.podeSerAcertado || mob.vida <= 0 || mob.estaNocauteado) return false;
      ficarAtordoado(mob, duracao);
      return true;
    },
    // Lançador do jogador: fica atordoado. No ar, quando cair.
    atordoar() {
      if (!mob.podeSerAcertado || mob.vida <= 0) return;
      ficarAtordoado(mob, DURACAO_DO_ATORDOAMENTO_DO_MOB);
    },


    // Golpe num mob que está no ar: quica e continua lá em cima (o pesado não lança mais
    // ninguém desde a versão 0.20.15).
    lancarParaCima(velocidade) {
      if (!mob.podeSerAcertado) return;
      lancarNoAr(mob.modelo.position, velocidade);
      // Lançado, sobe junto com o jogador (versão 0.20.53): o ataque é cortado
      if (mob.vida > 0) mudarDeEstado(mob, estadoNoAr);
    },
    // Mergulho do jogador (versão 0.20.52): desce rápido e quica ao bater no chão (sem tirar
    // ponto desde a versão 0.20.63)
    jogarParaBaixo(velocidade) {
      if (!mob.podeSerAcertado || mob.vida <= 0) return;
      mob.vaiQuicarNoChao = true;
      acelerarAQueda(mob.modelo.position, velocidade);
      if (!ESTADOS_DE_ATAQUE.has(mob.estado)) mudarDeEstado(mob, estadoNoAr);
    },
    foiJogadoParaBaixo() {
      return mob.vaiQuicarNoChao;
    },
    estaNoAr() {
      return estaNoAr(mob.modelo.position);
    },

    // Chamado pelo combate (mesma forma dos bonecos). Versão 1.0.6 (decisão do dono): sem vida;
    // todo golpe que acerta acende uma estrelinha e o 3º derrota (o tamanho do dano não importa).
    // dano 0 (mergulho, versão 0.20.63): só o tranco, sem estrela nem trava.
    // golpes (versão 1.0.28): quanto o golpe vale (o tapa com a Pimenta vale 1,5)
    receberGolpe(dano, frenteX = 0, frenteZ = 0, forca = 0, golpes = 1) {
      if (!mob.podeSerAcertado) return;
      mob.tranco = 1;
      if (dano <= 0) return;
      // Versão 1.0.13 (pedido do dono): nocauteado que apanha do bicho da mão voa para fora da
      // ilha (a tela acha o ponto no mar: aoApanharNocauteado). Sem a tela, só o tranco.
      if (mob.estaNocauteado) {
        mob.aoApanharNocauteado?.(mob, frenteX, frenteZ);
        return;
      }
      const foiDerrotado = levarUmGolpe(mob, golpes);
      // Sem recuo (versão 0.20.15, decisão do dono): o golpe não empurra o mob
      mob.aoLevarGolpe?.(golpes, mob); // versão 1.0.29: quantos golpes (o número na tela)
      if (foiDerrotado) {
        // A última estrela toca na hora. Versão 1.0.12 (pedido do dono): o mob não some nem vai
        // sozinho para a mão; fica nocauteado com as 3 estrelas girando, esperando o tapa
        nocautear(mob);
        return;
      }
      // Os outros golpes: trava um instante, cortando o ataque
      if (mob.tempoAtordoado > 0) return; // já atordoado: continua (o golpe não encurta)
      if (estaNoAr(mob.modelo.position)) mudarDeEstado(mob, estadoNoAr); // no ar: cai sem atacar
      else mudarDeEstado(mob, estadoTravado);
    },

    // Tapa (versão 1.0.34, pedido do dono: "faça o tapa não dar dano"): não tira vida, só deixa
    // tonto, pronto para ser pego. O dano vem do bicho capturado
    receberTapa() {
      if (!mob.podeSerAcertado || mob.estaNocauteado) return;
      mob.tranco = 1;
      mob.aoLevarTapa?.(mob);
      nocautear(mob);
    },

    // ----- Pego pelo jogador no mergulho (versão 0.20.69, decisão do dono; mobPego.js) -----
    podeSerPego() {
      // Versão 1.0.12 (pedido do dono): só o nocauteado (3 estrelas) é pego
      return mob.podeSerAcertado && mob.estaNocauteado && !mob.capturado && mob.modelo.visible;
    },
    virarRaro() {
      dourarMob(mob, true);
    },
    // Vai para a mão do jogador: não é mais alvo, não anda nem ataca (o combate o coloca no lugar)
    serPego() {
      mob.estaPego = true;
      mob.capturado = true;
      mob.estaNocauteado = false;
      mob.vida = mob.regras.vidaMaxima; // derrotado e capturado: volta sem estrelas
      mob.estrelinhas.zerar();
      mob.barrinhaDeVida.zerar();
      mob.modelo.visible = true;
      mob.podeSerAcertado = false;
      mob.vaiQuicarNoChao = false;
      mob.tempoAtordoado = 0;
      mob.aviso = 0;
      mob.bicada = 0;
      mob.chute = 0;
      mob.preparoDoChute = 0;
      mob.tranco = 0;
      mob.tempoLento = 0;
      mob.modelo.scale.setScalar(mob.escalaNaMao);
      mudarDeEstado(mob, estadoPego);
      mob.aoSerCapturado?.(mob);
    },
    // Coloca o mob na mão (x, y, z: onde ficam os pés dele) virado para "angulo"
    posicionarPego(x, y, z, angulo) {
      mob.modelo.position.set(x, y, z);
      mob.x = x;
      mob.z = z;
      mob.angulo = angulo;
      mob.modelo.rotation.set(0, angulo, 0);
    },
    // Solto antes de usar (o jogador apanhou ou demorou): cai de onde está, atordoado
    soltarPego() {
      if (!mob.capturado) return;
      mob.estaPego = false;
      mob.capturado = false;
      mob.modelo.rotation.set(0, mob.angulo, 0);
      mob.modelo.scale.setScalar(mob.escala);
      mob.podeSerAcertado = true;
      prenderNaPosicao(mob.modelo.position);
      ficarAtordoado(mob, DURACAO_DO_ATORDOAMENTO_AO_SER_SOLTO);
      mob.aoSerSoltoPeloJogador?.(mob);
    },
    // Trocado por outro bicho (versão 1.0.11, pedido do dono): o jogador o joga no MAR, num arco
    // da mão até "noMar" ({ x, y, z }); ao cair na água ele some, como se tivesse sido derrotado
    // (a tela ouve aoMorrer e vê "caiuNoMar" para fazer o espirro d'água em vez da fumaça)
    // Bicho gasto na mão (versão 1.0.14, mobPego.js): some numa explosão (a tela faz o efeito
    // pelo aoMorrer, vendo "explodiu")
    explodir() {
      mob.explodiu = true;
      mob.vooAteOAlvo = null;
      mob.vida = 0;
      morrerNaHora(mob);
    },
    jogarNoMar(deX, deY, deZ, noMar) {
      mob.modelo.scale.setScalar(mob.capturado ? mob.escalaNaMao : mob.escala);
      mob.estaPego = false;
      mob.capturado = false;
      mob.estaNocauteado = false; // nocauteado jogado pelo golpe (versão 1.0.13)
      mob.tempoAtordoado = 0;
      mob.podeSerAcertado = false;
      posicaoDeSaidaDoSalto.set(deX, deY, deZ);
      comecarSaltoGuiado(mob, posicaoDeSaidaDoSalto, noMar, 0, estadoCaindoNoMar);
    },
    // Versão 1.0.28 (ROGUELITE 4: "o bicho capturado é a melhor arma contra o chefe"): o jogador
    // joga o bicho no chefe. Ele voa em arco de (deX, deY, deZ) até o alvo, seguindo-o se ele se
    // mexer; ao chegar, chama aoChegar(mob) e explode (a tela faz o fogo pelo aoMorrer).
    jogarNoAlvo(deX, deY, deZ, alvo, aoChegar) {
      mob.estaPego = false;
      mob.capturado = false;
      mob.estaNocauteado = false;
      mob.tempoAtordoado = 0;
      mob.podeSerAcertado = false;
      mob.modelo.scale.setScalar(mob.escalaNaMao);
      mob.vooAteOAlvo = { deX, deY, deZ, alvo, aoChegar };
      mudarDeEstado(mob, estadoVoandoAteOAlvo);
    },
    // Os outros arremessos (versão 1.0.72, arremessosDosBichos.js), chamados quando ele chega no alvo.
    // Caranguejo: gruda e belisca a cada "intervalo" segundos
    grudarNoAlvo(alvo, duracao, intervalo, aoBeliscar) {
      mob.vooAteOAlvo = { alvo, duracao, intervalo, aoBeliscar, beliscoes: 0 };
      mudarDeEstado(mob, estadoGrudado);
    },
    // Arraia: volta voando até o jogador (a posição dele, viva); aoPassar a cada quadro
    voltarVoando(posicaoDoJogador, aoPassar) {
      const { x, y, z } = mob.modelo.position;
      const distancia = Math.hypot(posicaoDoJogador.x - x, posicaoDoJogador.z - z);
      mob.vooAteOAlvo = { deX: x, deY: y, deZ: z, posicaoDoJogador, aoPassar, duracao: THREE.MathUtils.clamp(distancia / VELOCIDADE_DA_VOLTA, 0.35, 0.9) };
      mudarDeEstado(mob, estadoVoltandoVoando);
    },
    // Tatu: o jogador joga a bola de (x, y, z) na direção dada; cada inimigo que ela pegar (até 2)
    // leva "dano", e depois ela volta rolando para o jogador
    arremessar(x, y, z, direcaoX, direcaoZ, dano) {
      mob.estaPego = false;
      mob.modelo.rotation.set(0, mob.angulo, 0);
      mob.modelo.position.set(x, y, z);
      mob.x = x;
      mob.z = z;
      prenderNaPosicao(mob.modelo.position);
      const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
      mob.direcaoDaBolaX = direcaoX / tamanho;
      mob.direcaoDaBolaZ = direcaoZ / tamanho;
      mob.ricochetes = 0;
      mob.danoDoArremesso = dano;
      mob.atingidosPeloArremesso.clear();
      mob.estaVoltando = false;
      mudarDeEstado(mob, estadoArremessado);
    },

  };
  mob.modelo.rotation.y = mob.angulo;
  // Estrelinhas dos golpes, logo acima da cabeça
  mob.estrelinhas = criarEstrelinhas(modelo, (regras.alturaDoNumero + 0.15) / regras.escala, regras.escala, 1, regras.vidaMaxima);
  mob.barrinhaDeVida = criarBarrinhaDeVida(modelo, (regras.alturaDoNumero + 0.3) / regras.escala, regras.escala);
  return mob;
}

// Com um chefe brigando com o jogador, os mobs ficam mais calmos
function medirVisao(mob, contexto) {
  if (mob.vemSempre) return Infinity;
  return mob.regras.distanciaDeVisao * (contexto.chefeEstaLutando ? MULTIPLICADOR_DA_VISAO_COM_CHEFE : 1);
}

function mudarDeEstado(mob, novoEstado) {
  mob.estado = novoEstado;
  mob.tempoNoEstado = 0;
  mob.jaBicou = false;
}

// ---------- Estados ----------

// Anda devagar entre pontos perto de casa, parando um pouco em cada um
function estadoPatrulhando(mob, contexto, segundos) {
  const regras = mob.regras;
  if (medirDistanciaAteOJogador(mob, contexto) < medirVisao(mob, contexto)) {
    mudarDeEstado(mob, estadoPerseguindo);
    return;
  }
  if (mob.tempoDeEspera > 0) {
    mob.tempoDeEspera -= segundos;
    andar(mob, 0, 0, 0, segundos, contexto);
  } else {
    if (!mob.destino) {
      const angulo = Math.random() * Math.PI * 2;
      const distancia = Math.random() * regras.raioDaPatrulha;
      mob.destino = { x: mob.casa.x + Math.sin(angulo) * distancia, z: mob.casa.z + Math.cos(angulo) * distancia };
    }
    const distanciaX = mob.destino.x - mob.x;
    const distanciaZ = mob.destino.z - mob.z;
    if (Math.hypot(distanciaX, distanciaZ) < 0.2) {
      mob.destino = null;
      mob.tempoDeEspera = 0.6 + Math.random() * 1.4;
    } else {
      andar(mob, distanciaX, distanciaZ, regras.velocidadeAndando, segundos, contexto);
    }
  }
  posar(mob, segundos, 0.3);
}

// Corre atrás do jogador
function estadoPerseguindo(mob, contexto, segundos) {
  const regras = mob.regras;
  const distancia = medirDistanciaAteOJogador(mob, contexto);
  const calmo = contexto.chefeEstaLutando;
  if (!mob.vemSempre && distancia > regras.distanciaParaDesistir * (calmo ? MULTIPLICADOR_PARA_DESISTIR_COM_CHEFE : 1)) {
    mudarDeEstado(mob, estadoPatrulhando);
    return;
  }
  const chanceDoExtra = regras.chanceDoAtaqueExtra * (calmo ? CHANCE_DO_EXTRA_COM_CHEFE : 1);
  // Fila cheia (já tem gente atacando) ou não é a vez dele: vai para a vaga dele na roda em volta
  // do jogador (versão 1.0.20: antes todos corriam direto para ele e se amontoavam num canto)
  if (!haVagaDeAtaque(contexto) || contexto.proximoAtacante !== mob) {
    rodearOJogador(mob, contexto, segundos, distancia, DISTANCIA_DE_ESPERA);
    return;
  }
  // Sapo saltador e tatu: atacam de longe quando o ataque está pronto (senão chegam mais perto)
  const temAtaqueDeLonge = regras.ataque === 'salto' || regras.ataque === 'ricochete';
  if (distancia < regras.distanciaParaAtacar && (!temAtaqueDeLonge || mob.recargaDoExtra <= 0)) {
    // Arcade: perto, ainda espera um pouco antes de cada ataque (olhando para o jogador)
    mob.tempoPerto += segundos;
    if (mob.tempoPerto < mob.atrasoDoAtaque) {
      virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos);
      posar(mob, segundos, 0);
      return;
    }
    if (!pegarVezDeAtacar(contexto)) return; // outro começou neste quadro: espera o próximo
    mob.tempoPerto = 0;
    mob.tempoEsperandoAVez = 0; // vai para o fim da fila
    if (temAtaqueDeLonge) {
      mudarDeEstado(mob, regras.ataque === 'salto' ? estadoAvisandoOSalto : estadoEnrolando);
      return;
    }
    // Mobs da praia (versão 1.0.8): o aviso e depois o ataque de cada um
    if (ATAQUES_DOS_MOBS_DA_PRAIA[regras.ataque]) {
      mudarDeEstado(mob, estadoAvisandoOAtaque);
      return;
    }
    // Seriema: às vezes o chute no lugar da bicada
    const temExtraDePerto = regras.ataqueExtra === 'chute';
    const vaiChutar = temExtraDePerto && mob.recargaDoExtra <= 0 && Math.random() < chanceDoExtra;
    mob.ataqueAtual = vaiChutar ? regras.ataqueExtra : 'bicada';
    if (vaiChutar) mob.recargaDoExtra = regras.recargaDoAtaqueExtra;
    mudarDeEstado(mob, estadoAvisando);
    return;
  }
  mob.tempoPerto = 0;
  // Ataque de longe ainda recarregando e já perto: espera olhando, sem grudar no jogador
  if (temAtaqueDeLonge && distancia < regras.distanciaParaAtacar * 0.6) {
    virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos);
    andar(mob, 0, 0, 0, segundos, contexto);
    posar(mob, segundos, 0);
    return;
  }
  andar(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, regras.velocidadeCorrendo, segundos, contexto);
  posar(mob, segundos, 1);
}


// Arcade: acabou de aparecer na fumaça; fica parado olhando para o jogador
function estadoAparecendo(mob, contexto, segundos) {
  const jogador = contexto.posicaoDoJogador;
  virarPara(mob, jogador.x - mob.x, jogador.z - mob.z, segundos);
  posar(mob, segundos, 0);
  if (mob.tempoNoEstado >= mob.tempoParaAparecer) mudarDeEstado(mob, estadoPerseguindo);
}

// Atordoado (versão 0.20.59): parado no chão, sem atacar, com as estrelinhas girando
function estadoAtordoado(mob, contexto, segundos) {
  const amortecimento = Math.exp(-10 * segundos);
  mob.empurraoX *= amortecimento;
  mob.empurraoZ *= amortecimento;
  moverMob(mob, mob.empurraoX, mob.empurraoZ, segundos, contexto);
  mob.aviso = 0;
  mob.bicada = 0;
  mob.chute = 0;
  mob.preparoDoChute = 0;
  posar(mob, segundos, 0);
  if (mob.tempoAtordoado <= 0) {
    mob.tempoAtordoado = 0;
    if (mob.estaNocauteado) acordarDoNocaute(mob);
    voltarALutar(mob);
  }
}

// Golpe que acertou (versão 0.20.66): fica parado um instante, sem atacar, e volta a lutar
function estadoTravado(mob, contexto, segundos) {
  mob.aviso = 0;
  mob.bicada = 0;
  mob.chute = 0;
  mob.preparoDoChute = 0;
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (mob.tempoNoEstado >= DURACAO_DA_TRAVA) voltarALutar(mob);
}

// Para, mira no jogador, puxa o pescoço para trás e eriça o topete (o aviso do ataque)
// No chute, agacha com as patas dobradas (o aviso é mais longo)
function estadoAvisando(mob, contexto, segundos) {
  virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos);
  andar(mob, 0, 0, 0, segundos, contexto);
  const ehChute = mob.ataqueAtual === 'chute';
  const tempoDeAviso = (ehChute ? mob.regras.tempoDeAvisoDoExtra : medirAvisoDaSequencia(mob))
    * MULTIPLICADOR_DO_TEMPO_DE_AVISO;
  const proporcao = Math.min(mob.tempoNoEstado / tempoDeAviso, 1);
  if (ehChute) mob.preparoDoChute = proporcao;
  else {
    // Pêndulo: no aviso puxa a cabeça para um lado (sorteado; na sequência, o lado onde a
    // varrida anterior terminou), pronta para varrer
    if (mob.tempoNoEstado <= segundos && mob.ataquesFeitos === 0) mob.ladoDoPendulo = Math.random() < 0.5 ? -1 : 1;
    mob.aviso = proporcao;
    mob.pendulo = -mob.ladoDoPendulo * (mob.ataquesFeitos > 0 ? 1 : proporcao); // na sequência, já está no lado
  }
  // Treme um pouco no fim do aviso
  mob.modelo.position.x = mob.x + (proporcao > 0.7 ? Math.sin(mob.tempoNoEstado * 90) * 0.02 : 0);
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, ehChute ? estadoChutando : estadoBicando);
}

for (const estado of [estadoAvisandoOSalto, estadoEnrolando, estadoAvisandoOAtaque]) AVISOS_DOS_MOBS_NOVOS.add(estado);
for (const estado of [estadoAvisando, estadoBicando, estadoChutando, estadoAvisandoOSalto, estadoSaltando, estadoEnrolando, estadoRolando,
  estadoAvisandoOAtaque, estadoPincando, estadoChicoteando, estadoDandoChoque, estadoFerroando, estadoSoprandoBolhas]) ESTADOS_DE_ATAQUE.add(estado);
for (const estado of ESTADOS_DE_ATAQUE) ESTADOS_QUE_OCUPAM_A_VEZ.add(estado);

// Chute da seriema: pula um pouco para a frente e chuta com as duas patas
function estadoChutando(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDoChute, 1);
  mob.preparoDoChute = 1 - proporcao;
  mob.chute = Math.sin(proporcao * Math.PI * 0.5);
  const frenteX = Math.sin(mob.angulo);
  const frenteZ = Math.cos(mob.angulo);
  moverMob(mob, frenteX, frenteZ, (regras.avancoDoChute / regras.tempoDoChute) * segundos, contexto);
  // Pulinho: sobe e desce no meio do chute
  mob.modelo.position.y = obterAlturaDoChao(mob.x, mob.z, mob.modelo.position.y) + Math.sin(proporcao * Math.PI) * 0.25;
  if (!mob.jaBicou && proporcao >= 0.6) {
    mob.jaBicou = true;
    if (estaNaFrenteDoMob(mob, contexto, regras.alcanceDoChute)) {
      contexto.ferirJogador(Math.round(regras.dano * regras.multiplicadorDoDanoDoExtra * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.1, mob.modelo.position.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
    }
  }
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, estadoRecuperando);
}

// ---------- Sapo saltador (versão 0.20.65, decisão do dono) ----------

// Tempo do aviso (mais longo para ser telegrafado)
function medirTempoDeAviso(mob, tempoDasRegras) {
  return tempoDasRegras * MULTIPLICADOR_DO_TEMPO_DE_AVISO;
}

// Ataques em sequência (versão 1.0.17, pedido do dono: "faça alguns mobs atacarem em sequência
// como o sapo"): o 2º e o 3º ataque têm um aviso curto (regras.tempoEntreAtaques)
function medirAvisoDaSequencia(mob) {
  return mob.ataquesFeitos > 0 ? mob.regras.tempoEntreAtaques : mob.regras.tempoDeAviso;
}

// Fim de um ataque: se ainda faltam ataques na sequência, volta ao aviso (curto); senão recupera
function terminarAtaqueDaSequencia(mob, estadoDoAviso) {
  mob.ataquesFeitos += 1;
  if (mob.ataquesFeitos < (mob.regras.ataquesPorSequencia || 1)) {
    mudarDeEstado(mob, estadoDoAviso);
    return;
  }
  mob.ataquesFeitos = 0;
  mudarDeEstado(mob, estadoRecuperando);
}

// Agacha mirando no jogador e levanta o focinho (o aviso); no fim, pula
function estadoAvisandoOSalto(mob, contexto, segundos) {
  const regras = mob.regras;
  const jogador = contexto.posicaoDoJogador;
  virarPara(mob, jogador.x - mob.x, jogador.z - mob.z, segundos * 2);
  andar(mob, 0, 0, 0, segundos, contexto);
  // O 2º e o 3º salto da sequência têm um aviso bem curto
  const tempoDeAviso = mob.saltosFeitos > 0 ? regras.tempoEntreSaltos : regras.tempoDeAviso;
  mob.aviso = Math.min(mob.tempoNoEstado / medirTempoDeAviso(mob, tempoDeAviso), 1);
  posar(mob, segundos, 0);
  if (mob.aviso < 1) return;
  // Mira onde o jogador está agora (dá para sair do lugar durante o salto), até o alcance
  const paraX = jogador.x - mob.x;
  const paraZ = jogador.z - mob.z;
  const distancia = Math.hypot(paraX, paraZ);
  const fracao = distancia > regras.alcanceDoSalto ? regras.alcanceDoSalto / distancia : 1;
  mob.saltoDeX = mob.x;
  mob.saltoDeZ = mob.z;
  mob.saltoParaX = mob.x + paraX * fracao;
  mob.saltoParaZ = mob.z + paraZ * fracao;
  // Sobe com a gravidade do terreno: fica no ar uns tempoDoSalto segundos
  lancarNoAr(mob.modelo.position, GRAVIDADE * regras.tempoDoSalto / 2);
  mudarDeEstado(mob, estadoSaltando);
}

// No ar: vai até o alvo no tempo do salto, pernas esticadas; no pouso, o baque acerta em volta
function estadoSaltando(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDoSalto, 1);
  const alvoX = mob.saltoDeX + (mob.saltoParaX - mob.saltoDeX) * proporcao;
  const alvoZ = mob.saltoDeZ + (mob.saltoParaZ - mob.saltoDeZ) * proporcao;
  moverMob(mob, alvoX - mob.x, alvoZ - mob.z, 1, contexto);
  mob.aviso = 0;
  mob.pernasEsticadas = Math.min(1, mob.pernasEsticadas + segundos * 8);
  mob.bicada = proporcao > 0.55 ? 1 : 0; // a boca abre na descida
  posar(mob, segundos, 0);
  const pousou = mob.tempoNoEstado > 0.15 && !estaNoAr(mob.modelo.position);
  if (!pousou && mob.tempoNoEstado < regras.tempoDoSalto * 2) return;
  const posicao = mob.modelo.position;
  contexto.mostrarImpactoNoChao?.(posicao.x, posicao.y, posicao.z);
  contexto.tremerCamera?.(0.06);
  if (medirDistanciaAteOJogador(mob, contexto) < regras.alcanceDoPouso + regras.raio) {
    contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.12, posicao.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
  }
  // Salta 3 vezes seguidas (versão 0.20.66, decisão do dono), mirando de novo antes de cada um
  mob.saltosFeitos += 1;
  if (mob.saltosFeitos < (regras.saltosPorAtaque || 1)) {
    mudarDeEstado(mob, estadoAvisandoOSalto);
    return;
  }
  contexto.soltarProjeteisDoMob?.(mob, 0); // só no último pouso (tirosDosMobs.js)
  mob.saltosFeitos = 0;
  mob.recargaDoExtra = regras.recargaDoAtaque;
  mudarDeEstado(mob, estadoRecuperando);
}

// ---------- Tatu (versão 0.20.65, decisão do dono) ----------

// Encolhe e se fecha numa bola (o aviso), já girando no lugar; no fim sai rolando no jogador
function estadoEnrolando(mob, contexto, segundos) {
  const jogador = contexto.posicaoDoJogador;
  virarPara(mob, jogador.x - mob.x, jogador.z - mob.z, segundos * 2);
  andar(mob, 0, 0, 0, segundos, contexto);
  mob.aviso = Math.min(mob.tempoNoEstado / medirTempoDeAviso(mob, medirAvisoDaSequencia(mob)), 1);
  mob.enrolado = mob.aviso > 0.6 ? 1 : 0;
  mob.giroDaBola += segundos * 14 * mob.enrolado;
  posar(mob, segundos, 0);
  if (mob.aviso < 1) return;
  const paraX = jogador.x - mob.x;
  const paraZ = jogador.z - mob.z;
  const distancia = Math.hypot(paraX, paraZ) || 1;
  mob.direcaoDaBolaX = paraX / distancia;
  mob.direcaoDaBolaZ = paraZ / distancia;
  mob.ricochetes = 0;
  mudarDeEstado(mob, estadoRolando);
}

// Rola em linha reta. Bateu numa parede ou chegou numa beirada (água, buraco): ricocheteia
// (reflete e mira um pouco no jogador). Acerta quem encostar (de novo depois de cada ricochete).
function estadoRolando(mob, contexto, segundos) {
  const regras = mob.regras;
  const jogador = contexto.posicaoDoJogador;
  if (rolarABola(mob, contexto, regras.velocidadeRolando * segundos, jogador.x, jogador.z, regras.mirarNoJogadorNoRicochete)) {
    mob.jaBicou = false;
    contexto.soltarProjeteisDoMob?.(mob, mob.ricochetes); // tirosDosMobs.js
  }
  if (!mob.jaBicou && medirDistanciaAteOJogador(mob, contexto) < regras.raio + regras.alcanceDaBola) {
    mob.jaBicou = true;
    contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.12, mob.modelo.position.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
  }
  posar(mob, segundos, 0);
  if (mob.ricochetes > regras.ricochetesMaximos || mob.tempoNoEstado >= regras.tempoMaximoRolando) {
    mob.recargaDoExtra = regras.recargaDoAtaque;
    terminarAtaqueDaSequencia(mob, estadoEnrolando);
  }
}

// A bola de tatu anda "passo" metros em linha reta. Bateu numa parede ou chegou numa beirada:
// ricocheteia (reflete e mira um pouco, "mira" de 0 a 1, no ponto alvoX, alvoZ). Devolve true se
// ricocheteou. Usada pelo tatu rolando e pelo tatu jogado pelo jogador (versão 0.20.69).
function rolarABola(mob, contexto, passo, alvoX, alvoZ, mira) {
  const posicao = mob.modelo.position;
  const xAntes = mob.x;
  const zAntes = mob.z;
  const chaoAntes = obterAlturaDoChao(mob.x, mob.z, posicao.y);
  const querX = mob.direcaoDaBolaX * passo;
  const querZ = mob.direcaoDaBolaZ * passo;
  moverMob(mob, querX, querZ, 1, contexto);
  let bateuNoX = Math.abs(querX) > passo * 0.2 && Math.abs(mob.x - xAntes) < Math.abs(querX) * 0.5;
  let bateuNoZ = Math.abs(querZ) > passo * 0.2 && Math.abs(mob.z - zAntes) < Math.abs(querZ) * 0.5;
  // Beirada: o chão some na frente (água funda, buraco). Volta para onde estava.
  if (passo > 0 && obterAlturaDoChao(mob.x, mob.z, posicao.y) < chaoAntes - ALTURA_DA_BEIRADA_DO_TATU) {
    mob.x = xAntes;
    mob.z = zAntes;
    posicao.set(xAntes, chaoAntes, zAntes);
    prenderNaPosicao(posicao);
    bateuNoX = Math.abs(querX) > passo * 0.2;
    bateuNoZ = Math.abs(querZ) > passo * 0.2;
  }
  const ricocheteou = bateuNoX || bateuNoZ;
  if (ricocheteou) {
    if (bateuNoX) mob.direcaoDaBolaX = -mob.direcaoDaBolaX;
    if (bateuNoZ) mob.direcaoDaBolaZ = -mob.direcaoDaBolaZ;
    // Mira um pouco no alvo (senão ficava quicando longe dele)
    const paraX = alvoX - mob.x;
    const paraZ = alvoZ - mob.z;
    const distancia = Math.hypot(paraX, paraZ) || 1;
    const novaX = mob.direcaoDaBolaX * (1 - mira) + (paraX / distancia) * mira;
    const novaZ = mob.direcaoDaBolaZ * (1 - mira) + (paraZ / distancia) * mira;
    const tamanho = Math.hypot(novaX, novaZ) || 1;
    mob.direcaoDaBolaX = novaX / tamanho;
    mob.direcaoDaBolaZ = novaZ / tamanho;
    mob.ricochetes += 1;
    contexto.mostrarImpactoNoChao?.(posicao.x, posicao.y, posicao.z);
    contexto.tremerCamera?.(0.04);
  }
  mob.angulo = Math.atan2(mob.direcaoDaBolaX, mob.direcaoDaBolaZ);
  mob.modelo.rotation.y = mob.angulo;
  mob.giroDaBola += passo / (RAIO_DA_BOLA_DO_TATU * mob.escala);
  mob.enrolado = 1;
  mob.aviso = 0;
  return ricocheteou;
}

// ---------- Mobs da praia (versão 1.0.8, pedido do dono) ----------

// Ataque de cada um, depois do aviso
const ATAQUES_DOS_MOBS_DA_PRAIA = {
  pinca: estadoPincando,
  chicote: estadoChicoteando,
  // Mobs do mar (versão 1.0.9)
  choque: estadoDandoChoque,
  ferrao: estadoFerroando,
  bolhas: estadoSoprandoBolhas, // versão 1.0.20
};

// Aviso dos mobs da praia: para, mira no jogador e faz a pose do aviso (posar mostra a de cada um:
// pinças para cima, cabeça para trás, tremendo para inchar, tentáculos para cima)
function estadoAvisandoOAtaque(mob, contexto, segundos) {
  const jogador = contexto.posicaoDoJogador;
  virarPara(mob, jogador.x - mob.x, jogador.z - mob.z, segundos);
  andar(mob, 0, 0, 0, segundos, contexto);
  mob.aviso = Math.min(mob.tempoNoEstado / medirTempoDeAviso(mob, medirAvisoDaSequencia(mob)), 1);
  posar(mob, segundos, 0);
  if (mob.aviso < 1) return;
  mob.pincadasFeitas = 0;
  mudarDeEstado(mob, ATAQUES_DOS_MOBS_DA_PRAIA[mob.regras.ataque]);
}

// Caranguejo: 3 beliscões rápidos na frente, avançando um pouco; cada um acerta uma vez
function estadoPincando(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDasPincadas, 1);
  const pincadas = regras.pincadasPorAtaque;
  mob.aviso = Math.max(0, mob.aviso - segundos * 6);
  mob.pinca = Math.abs(Math.sin(proporcao * pincadas * Math.PI));
  const frenteX = Math.sin(mob.angulo);
  const frenteZ = Math.cos(mob.angulo);
  moverMob(mob, frenteX, frenteZ, (regras.avancoDaPinca / regras.tempoDasPincadas) * segundos, contexto);
  // Cada beliscão fecha a pinça no meio da sua parte do tempo
  const fechadas = Math.min(pincadas, Math.floor(proporcao * pincadas + 0.5));
  while (mob.pincadasFeitas < fechadas) {
    contexto.soltarProjeteisDoMob?.(mob, mob.pincadasFeitas); // tirosDosMobs.js
    mob.pincadasFeitas += 1;
    if (estaNaFrenteDoMob(mob, contexto, regras.alcanceDaPinca)) {
      contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.08, mob.modelo.position.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
    }
  }
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, estadoRecuperando);
}

// Polvo: gira chicoteando em volta; acerta uma vez quem estiver no alcance
function estadoChicoteando(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDoChicote, 1);
  mob.aviso = Math.max(0, mob.aviso - segundos * 6);
  mob.chicote = Math.min(1, mob.chicote + segundos * 10);
  mob.giroDosTentaculos += segundos * (regras.voltasDoChicote * Math.PI * 2) / regras.tempoDoChicote;
  // A tinta sai aos poucos, em espiral (versão 1.0.42, tirosDosMobs.js)
  const tintasAntes = Math.floor((Math.max(0, mob.tempoNoEstado - segundos) / regras.tempoDoChicote) * VOLTAS_DE_TINTA_POR_GIRO);
  const tintasAgora = Math.floor(proporcao * VOLTAS_DE_TINTA_POR_GIRO);
  for (let i = tintasAntes; i < tintasAgora; i++) contexto.soltarProjeteisDoMob?.(mob, i);
  if (!mob.jaBicou && proporcao > 0.1 && medirDistanciaAteOJogador(mob, contexto) < regras.raio + regras.alcanceDoChicote + DISTANCIA_MINIMA_DO_JOGADOR) {
    mob.jaBicou = true;
    contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.12, mob.modelo.position.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
  }
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, estadoRecuperando);
}

// ---------- Mobs do mar (versão 1.0.9, pedido do dono) ----------

// Água-viva: choque em volta dela; acerta uma vez quem estiver no alcance
function estadoDandoChoque(mob, contexto, segundos) {
  const regras = mob.regras;
  if (mob.tempoNoEstado <= segundos) {
    tocarChoque();
    contexto.soltarProjeteisDoMob?.(mob, mob.ataquesFeitos); // versão 1.0.36
  }
  mob.aviso = Math.max(0, mob.aviso - segundos * 6);
  mob.choque = 1;
  if (!mob.jaBicou && medirDistanciaAteOJogador(mob, contexto) < regras.raio + regras.alcanceDoChoque + DISTANCIA_MINIMA_DO_JOGADOR) {
    mob.jaBicou = true;
    contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.12, mob.modelo.position.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
  }
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (mob.tempoNoEstado >= regras.tempoDoChoque) terminarAtaqueDaSequencia(mob, estadoAvisandoOAtaque);
}

// Arraia: o rabo passa por cima do corpo e o ferrão bate na frente, com um bote para a frente
function estadoFerroando(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDoFerrao, 1);
  mob.aviso = Math.max(0, mob.aviso - segundos * 6);
  mob.ferrao = Math.sin(Math.min(proporcao / 0.6, 1) * Math.PI * 0.5) * (proporcao > 0.8 ? (1 - proporcao) / 0.2 : 1);
  if (proporcao < 0.5) moverMob(mob, Math.sin(mob.angulo), Math.cos(mob.angulo), (regras.avancoDoFerrao / (regras.tempoDoFerrao * 0.5)) * segundos, contexto);
  if (!mob.jaBicou && proporcao >= 0.5) {
    mob.jaBicou = true;
    contexto.soltarProjeteisDoMob?.(mob, mob.ataquesFeitos); // tirosDosMobs.js
    if (estaNaFrenteDoMob(mob, contexto, regras.alcanceDoFerrao)) {
      contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.1, mob.modelo.position.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
    }
  }
  posar(mob, segundos, 0);
  if (proporcao >= 1) terminarAtaqueDaSequencia(mob, estadoAvisandoOAtaque);
}

// Cavalo-marinho (versão 1.0.20): a cabeça vai para a frente e a bolha sai do focinho, na direção
// do jogador (a tela cria a bolha: contexto.soprarBolha). Uma bolha por ataque da sequência.
function estadoSoprandoBolhas(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDoSopro, 1);
  mob.aviso = Math.max(0, mob.aviso - segundos * 6);
  mob.sopro = Math.sin(proporcao * Math.PI);
  const jogador = contexto.posicaoDoJogador;
  virarPara(mob, jogador.x - mob.x, jogador.z - mob.z, segundos);
  if (!mob.jaBicou && proporcao >= 0.35) {
    mob.jaBicou = true;
    const frenteX = Math.sin(mob.angulo);
    const frenteZ = Math.cos(mob.angulo);
    const distanciaDoFocinho = regras.raio + 0.15;
    contexto.soprarBolha?.(mob.x + frenteX * distanciaDoFocinho, mob.z + frenteZ * distanciaDoFocinho, frenteX, frenteZ);
    contexto.soltarProjeteisDoMob?.(mob, mob.ataquesFeitos); // tirosDosMobs.js
  }
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (proporcao >= 1) terminarAtaqueDaSequencia(mob, estadoAvisandoOAtaque);
}

// ---------- Pego pelo jogador (versão 0.20.69, decisão do dono) ----------
// O mergulho do jogador que cai em cima de um mob pega o mob (mobPego.js). Enquanto está na mão
// (ou embaixo do jogador, no sapo saltador), quem move o mob é o combate: aqui ele só faz a pose.
function estadoPego(mob, contexto, segundos) {
  posar(mob, segundos, 0);
}

// Tatu jogado pelo jogador (versão 1.0.2, pedido do dono: "faça o tatu ricochetear em outros
// inimigos, no máximo 2 e voltar para o jogador"): rola rápido virando na direção do inimigo mais
// perto que ainda não levou; acertou, quica para o próximo. Depois de INIMIGOS_DO_TATU_ARREMESSADO
// acertos (ou sem ninguém para acertar) volta rolando até o jogador e ele pega de novo
// (mobPego.js o põe na mão). Nas paredes ele ricocheteia como o tatu rolando.
function estadoArremessado(mob, contexto, segundos) {
  const posicao = mob.modelo.position;
  const jogador = contexto.posicaoDoJogador;
  const alvo = mob.estaVoltando ? null : acharInimigoMaisPerto(mob, contexto.inimigos, mob.atingidosPeloArremesso);
  if (!alvo) mob.estaVoltando = true;
  const alvoX = alvo ? alvo.x : jogador.x;
  const alvoZ = alvo ? alvo.z : jogador.z;
  // Linha reta (versão 1.0.4, decisão do dono): a bola aponta direto para o alvo, sem fazer curva.
  // Bateu numa parede: segue reto na direção do quique um instante antes de mirar de novo
  // (senão ficava empurrando a parede).
  mob.tempoSemMirar = Math.max(0, mob.tempoSemMirar - segundos);
  if (mob.tempoSemMirar <= 0) virarABolaPara(mob, alvoX, alvoZ, Math.PI);
  const ricochetesAntes = mob.ricochetes;
  rolarABola(mob, contexto, VELOCIDADE_DO_TATU_ARREMESSADO * segundos, alvoX, alvoZ, MIRA_DO_TATU_ARREMESSADO);
  if (mob.ricochetes > ricochetesAntes) {
    mob.tempoSemMirar = TEMPO_RETO_DEPOIS_DA_PAREDE;
    // Voltando e bateu (parede ou beira da ilha): não fica preso, aparece na mão logo (versão 1.0.5)
    if (mob.estaVoltando) mob.tempoNoEstado = Math.max(mob.tempoNoEstado, DURACAO_DO_TATU_ARREMESSADO - TEMPO_RETO_DEPOIS_DA_PAREDE);
  }
  if (!mob.estaVoltando) {
    for (const inimigo of contexto.inimigos || []) {
      if (inimigo === mob || inimigo.podeSerAcertado === false || mob.atingidosPeloArremesso.has(inimigo)) continue;
      if (Math.hypot(inimigo.x - mob.x, inimigo.z - mob.z) > mob.raio + (inimigo.raio || 0) + 0.2) continue;
      if (inimigo.modelo && Math.abs(inimigo.modelo.position.y - posicao.y) > ALTURA_PARA_SE_EMPURRAR) continue;
      mob.atingidosPeloArremesso.add(inimigo);
      inimigo.receberGolpe(mob.danoDoArremesso, mob.direcaoDaBolaX, mob.direcaoDaBolaZ, 1);
      contexto.mostrarImpactoNoChao?.(inimigo.x, posicao.y, inimigo.z);
      contexto.tremerCamera?.(0.1);
      // Ricochete no inimigo: no próximo quadro a bola já sai reta para o próximo alvo (ou o jogador)
      if (mob.atingidosPeloArremesso.size >= (mob.regras.inimigosDoArremesso || INIMIGOS_DO_TATU_ARREMESSADO)) mob.estaVoltando = true;
      break;
    }
  }
  posar(mob, segundos, 0);
  const chegouNoJogador = mob.estaVoltando && Math.hypot(jogador.x - mob.x, jogador.z - mob.z) < DISTANCIA_PARA_PEGAR_O_TATU_DE_VOLTA;
  if (chegouNoJogador || mob.tempoNoEstado >= DURACAO_DO_TATU_ARREMESSADO) {
    // O tatu do jogador volta para a mão dele (se demorou demais, aparece direto na mão)
    if (mob.capturado) {
      mob.estaPego = true;
      mudarDeEstado(mob, estadoPego);
      return;
    }
    mob.vida = 0;
    morrerNaHora(mob);
  }
}

// Vira a direção da bola de tatu na direção de (alvoX, alvoZ), no máximo "giro" radianos
function virarABolaPara(mob, alvoX, alvoZ, giro) {
  const anguloAtual = Math.atan2(mob.direcaoDaBolaX, mob.direcaoDaBolaZ);
  const anguloDoAlvo = Math.atan2(alvoX - mob.x, alvoZ - mob.z);
  let diferenca = anguloDoAlvo - anguloAtual;
  diferenca = Math.atan2(Math.sin(diferenca), Math.cos(diferenca)); // entre -π e π
  const novoAngulo = anguloAtual + Math.max(-giro, Math.min(giro, diferenca));
  mob.direcaoDaBolaX = Math.sin(novoAngulo);
  mob.direcaoDaBolaZ = Math.cos(novoAngulo);
}

// Inimigo de pé mais perto do mob (para onde o tatu jogado mira), fora os de "jaAcertados", ou null
function acharInimigoMaisPerto(mob, inimigos, jaAcertados) {
  let maisPerto = null;
  let menorDistancia = Infinity;
  for (const inimigo of inimigos || []) {
    if (inimigo === mob || inimigo.podeSerAcertado === false || jaAcertados.has(inimigo)) continue;
    const distancia = Math.hypot(inimigo.x - mob.x, inimigo.z - mob.z);
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      maisPerto = inimigo;
    }
  }
  return maisPerto;
}

function estaNaFrenteDoMob(mob, contexto, alcance) {
  const distanciaX = contexto.posicaoDoJogador.x - mob.x;
  const distanciaZ = contexto.posicaoDoJogador.z - mob.z;
  const distancia = Math.hypot(distanciaX, distanciaZ);
  const cossenoDoAngulo = (distanciaX * Math.sin(mob.angulo) + distanciaZ * Math.cos(mob.angulo)) / (distancia || 1);
  return distancia < alcance && cossenoDoAngulo > Math.cos(ANGULO_DA_BICADA);
}

// Pêndulo (versão 0.20.67, no lugar da bicada reta): o pescoço esticado varre a frente de um
// lado ao outro e volta (pendulo = -cos), com o corpo andando um pouco para a frente. Cada uma das
// duas passadas acerta uma vez, se o jogador estiver na frente e perto quando a cabeça passa pelo meio.
function estadoBicando(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDoPendulo, 1);
  if (mob.tempoNoEstado <= segundos) mob.passadasQueAcertaram = 0;
  mob.aviso = Math.max(0, mob.aviso - segundos * 6);
  mob.bicada = Math.min(0.6, mob.bicada + segundos * 6); // pescoço esticado para a frente
  mob.pendulo = -mob.ladoDoPendulo * Math.cos(proporcao * Math.PI * 2);
  const frenteX = Math.sin(mob.angulo);
  const frenteZ = Math.cos(mob.angulo);
  moverMob(mob, frenteX, frenteZ, (regras.avancoDaBicada / regras.tempoDoPendulo) * segundos, contexto);
  // A cabeça passa pelo meio em 1/4 e 3/4 do tempo: a passada acerta quem estiver no leque dela
  const passadasPeloMeio = proporcao >= 0.75 ? 2 : proporcao >= 0.25 ? 1 : 0;
  while (mob.passadasQueAcertaram < passadasPeloMeio) {
    mob.passadasQueAcertaram += 1;
    if (mob.passadasQueAcertaram === 1) contexto.soltarProjeteisDoMob?.(mob, mob.ataquesFeitos); // tirosDosMobs.js
    const distanciaX = contexto.posicaoDoJogador.x - mob.x;
    const distanciaZ = contexto.posicaoDoJogador.z - mob.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (distancia < regras.alcanceDaBicada && cossenoDoAngulo > Math.cos(regras.anguloDoPendulo)) {
      contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.1, mob.modelo.position.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
    }
  }
  posar(mob, segundos, 0);
  if (proporcao >= 1) terminarAtaqueDaSequencia(mob, estadoAvisando);
}

// Depois de bicar, fica parada um tempo, de bico baixo: a hora boa para bater
function estadoRecuperando(mob, contexto, segundos) {
  const tempoDeRecuperar = mob.regras.tempoDeRecuperar * (contexto.chefeEstaLutando ? MULTIPLICADOR_DO_DESCANSO_COM_CHEFE : 1);
  const proporcao = Math.min(mob.tempoNoEstado / tempoDeRecuperar, 1);
  mob.chute = Math.max(0, mob.chute - segundos * 4);
  mob.bicada = 1 - proporcao;
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (proporcao >= 1) voltarALutar(mob);
}

// Jogado no ar (lançador ou mergulho do jogador; versão 0.20.52) ou golpeado no ar: voa sem andar
// nem atacar até cair. Se foi atordoado (lançador ou 3º golpe seguido), cai atordoado.
function estadoNoAr(mob, contexto, segundos) {
  const amortecimento = Math.exp(-10 * segundos);
  mob.empurraoX *= amortecimento;
  mob.empurraoZ *= amortecimento;
  moverMob(mob, mob.empurraoX, mob.empurraoZ, segundos, contexto);
  mob.aviso = 0;
  mob.bicada = 0;
  mob.chute = 0;
  mob.preparoDoChute = 0;
  posar(mob, segundos, 0);
  if (!estaNoAr(mob.modelo.position) && mob.tempoNoEstado > 0.05) {
    if (mob.tempoAtordoado > 0) mudarDeEstado(mob, estadoAtordoado); // lançado: cai atordoado
    else voltarALutar(mob);
  }
}

// Tranco de quem apanhou: encolhe e estica rápido (só no corpo; não para o mob)
function mostrarTranco(mob, segundos) {
  if (mob.tranco <= 0) return;
  mob.tranco = Math.max(0, mob.tranco - segundos / DURACAO_DO_TRANCO);
  if (!mob.podeSerAcertado || mob.vida <= 0) {
    mob.tranco = 0;
    if (mob.podeSerAcertado) mob.modelo.scale.setScalar(mob.escala); // nocauteado no meio do tranco
    return;
  }
  const tranco = mob.tranco;
  mob.modelo.scale.set(mob.escala * (1 + 0.15 * tranco), mob.escala * (1 - 0.2 * tranco), mob.escala * (1 + 0.15 * tranco));
}

// Jogado para baixo pelo mergulho: ao bater no chão, poeira, tremor e um quique (sem tirar
// ponto desde a versão 0.20.63)
function verificarBatidaNoChao(mob, contexto) {
  if (!mob.vaiQuicarNoChao || estaNoAr(mob.modelo.position)) return;
  mob.vaiQuicarNoChao = false;
  if (!mob.podeSerAcertado || mob.vida <= 0) return;
  const posicao = mob.modelo.position;
  contexto.mostrarImpactoNoChao?.(posicao.x, posicao.y, posicao.z);
  contexto.tremerCamera?.(TREMOR_DO_QUIQUE_NO_CHAO);
  mob.tranco = 1;
  lancarNoAr(posicao, VELOCIDADE_DO_QUIQUE_NO_CHAO);
  if (!ESTADOS_DE_ATAQUE.has(mob.estado)) mudarDeEstado(mob, estadoNoAr);
}

// Vida zerada (versão 0.20.63, decisão do dono): some na hora (a tela solta a fumaça em
// aoMorrer).
function morrerNaHora(mob) {
  dourarMob(mob, false);
  mob.estaPego = false;
  mob.capturado = false;
  mob.podeSerAcertado = false;
  mob.estaNocauteado = false;
  mob.aviso = 0;
  mob.bicada = 0;
  mob.chute = 0;
  mob.preparoDoChute = 0;
  mob.tranco = 0;
  mob.vaiQuicarNoChao = false;
  mob.modelo.scale.setScalar(mob.escala);
  mob.modelo.visible = false;
  // Os do mapa ficam "mortos" até o jogador entrar de novo; os invocados voltam a ficar guardados
  mudarDeEstado(mob, mob.reaparece ? estadoMorto : estadoGuardado);
  mob.aoMorrer?.(mob);
}

// Sumiu na fumaça: fica escondido até o jogador sair do mapa (não renasce)
function estadoMorto() {}

// ---------- Saltos guiados (versão 1.0.11, pedido do dono) ----------
// O mob voa num arco (parábola) de um ponto a outro, sem física: pular do mar para a ilha (onda
// nova) e ser jogado no mar (trocado por outro bicho). Ninguém acerta o mob enquanto ele voa.
const VELOCIDADE_DO_SALTO_GUIADO = 9; // metros por segundo, na horizontal
const DURACAO_MINIMA_DO_SALTO = 0.7; // segundos
const DURACAO_MAXIMA_DO_SALTO = 1.5;
const ALTURA_DO_SALTO = 1.4; // metros acima da linha reta, no meio do arco...
const ALTURA_DO_SALTO_POR_METRO = 0.1; // ...mais um tanto por metro de distância
const posicaoDeSaidaDoSalto = new THREE.Vector3(); // reaproveitado

// de / para: { x, y, z }. Depois de "atraso" segundos escondido, voa e cai no estado "estadoDoSalto"
function comecarSaltoGuiado(mob, de, para, atraso, estadoDoSalto) {
  const distancia = Math.hypot(para.x - de.x, para.z - de.z);
  mob.saltoGuiado = {
    deX: de.x, deY: de.y, deZ: de.z, paraX: para.x, paraY: para.y, paraZ: para.z,
    atraso,
    duracao: THREE.MathUtils.clamp(distancia / VELOCIDADE_DO_SALTO_GUIADO, DURACAO_MINIMA_DO_SALTO, DURACAO_MAXIMA_DO_SALTO),
    altura: ALTURA_DO_SALTO + distancia * ALTURA_DO_SALTO_POR_METRO,
  };
  mob.podeSerAcertado = false;
  mob.angulo = Math.atan2(para.x - de.x, para.z - de.z); // de frente para onde vai
  mudarDeEstado(mob, estadoDoSalto);
  moverNoSaltoGuiado(mob, 0);
}

// Põe o mob no ponto do arco. Devolve true quando ele chegou.
function moverNoSaltoGuiado(mob, segundos) {
  const salto = mob.saltoGuiado;
  const tempoVoando = mob.tempoNoEstado - salto.atraso;
  mob.modelo.visible = tempoVoando >= 0; // esperando debaixo d'água: escondido
  if (tempoVoando < 0) return false;
  const proporcao = Math.min(1, tempoVoando / salto.duracao);
  mob.x = salto.deX + (salto.paraX - salto.deX) * proporcao;
  mob.z = salto.deZ + (salto.paraZ - salto.deZ) * proporcao;
  const alturaDaReta = salto.deY + (salto.paraY - salto.deY) * proporcao;
  mob.modelo.position.set(mob.x, alturaDaReta + 4 * salto.altura * proporcao * (1 - proporcao), mob.z);
  mob.modelo.rotation.set(0, mob.angulo, 0);
  posar(mob, segundos, 0);
  return proporcao >= 1;
}

// Pulando do mar para a ilha: ao cair, fica olhando para o jogador (estadoAparecendo)
function estadoPulandoDoMar(mob, contexto, segundos) {
  const salto = mob.saltoGuiado;
  if (!salto.jaSaiuDaAgua && mob.tempoNoEstado >= salto.atraso) {
    salto.jaSaiuDaAgua = true; // versão 1.0.63: antes, o primeiro de cada leva (atraso 0) não espirrava
    contexto.espirrarAgua?.(salto.deX, salto.deZ);
  }
  if (!moverNoSaltoGuiado(mob, segundos)) return;
  prenderNaPosicao(mob.modelo.position);
  mob.podeSerAcertado = true;
  mob.saltoGuiado = null;
  mudarDeEstado(mob, estadoAparecendo);
}

// Jogado no mar: ao cair na água, some (conta como derrotado)
function estadoCaindoNoMar(mob, contexto, segundos) {
  if (!moverNoSaltoGuiado(mob, segundos)) return;
  mob.saltoGuiado = null;
  mob.caiuNoMar = true;
  mob.vida = 0;
  morrerNaHora(mob);
}

// Jogado no chefe (versão 1.0.28): arco até o meio do corpo dele, girando
const DURACAO_DO_VOO_ATE_O_ALVO = 0.55; // segundos
const ALTURA_DO_VOO_ATE_O_ALVO = 1.6; // metros acima da linha reta, no meio
const ALTURA_DO_ACERTO_NO_ALVO = 1.3; // metros acima dos pés do alvo
function estadoVoandoAteOAlvo(mob, contexto, segundos) {
  const voo = mob.vooAteOAlvo;
  const fracao = Math.min(1, mob.tempoNoEstado / DURACAO_DO_VOO_ATE_O_ALVO);
  const alvoEscondido = voo.alvo.ehChefe && voo.alvo.estaEscondido;
  const paraY = (voo.alvo.modelo?.position.y ?? 0) + (alvoEscondido ? voo.alvo.ficha.alturaDoAcertoEscondido ?? ALTURA_DO_ACERTO_NO_ALVO : ALTURA_DO_ACERTO_NO_ALVO);
  mob.x = voo.deX + (voo.alvo.x - voo.deX) * fracao;
  mob.z = voo.deZ + (voo.alvo.z - voo.deZ) * fracao;
  mob.modelo.visible = true;
  mob.modelo.position.set(mob.x, voo.deY + (paraY - voo.deY) * fracao + 4 * ALTURA_DO_VOO_ATE_O_ALVO * fracao * (1 - fracao), mob.z);
  mob.modelo.rotation.set(fracao * Math.PI * 4, mob.angulo, 0);
  posar(mob, segundos, 0);
  if (fracao < 1) return;
  mob.vooAteOAlvo = null;
  mob.modelo.rotation.set(0, mob.angulo, 0);
  voo.aoChegar?.(mob);
  if (mob.vooAteOAlvo) return; // quicou, grudou ou está voltando (versão 1.0.72)
  mob.explodir();
}

// Caranguejo grudado no alvo (versão 1.0.72): segue ele e belisca; no fim, explode
const ALTURA_GRUDADO_NO_CHEFE = 1.3; // metros acima dos pés
const ALTURA_GRUDADO_NO_BICHO = 0.5;
function estadoGrudado(mob, contexto, segundos) {
  const voo = mob.vooAteOAlvo;
  const { alvo } = voo;
  const ehGrande = alvo.ehChefe || alvo.ehTentaculo;
  const foiEmbora = !ehGrande && !alvo.podeSerAcertado; // pego ou jogado no mar
  if (foiEmbora || mob.tempoNoEstado >= voo.duracao + 0.05 || (alvo.ehChefe && !alvo.estaLutando)) {
    mob.modelo.visible = true;
    mob.explodir();
    return;
  }
  mob.x = alvo.x;
  mob.z = alvo.z + (alvo.raio || 0.4) * 0.8; // do lado da câmera
  mob.modelo.visible = alvo.modelo.visible && !alvo.estaEscondido;
  mob.modelo.position.set(mob.x, alvo.modelo.position.y + (ehGrande ? ALTURA_GRUDADO_NO_CHEFE : ALTURA_GRUDADO_NO_BICHO), mob.z);
  mob.modelo.rotation.set(0.5, Math.sin(mob.tempoVivo * 22) * 0.12, 0);
  posar(mob, segundos, 0);
  mob.pinca = Math.max(0, Math.sin((mob.tempoNoEstado / voo.intervalo) * Math.PI * 4));
  if (mob.tempoNoEstado < (voo.beliscoes + 1) * voo.intervalo) return;
  voo.beliscoes += 1;
  voo.aoBeliscar();
}

// Arraia voltando (versão 1.0.72): gira deitada até o jogador e explode ao lado dele (não machuca)
const VELOCIDADE_DA_VOLTA = 10; // metros por segundo
const ALTURA_DA_VOLTA = 0.8; // metros acima dos pés do jogador
function estadoVoltandoVoando(mob, contexto, segundos) {
  const voo = mob.vooAteOAlvo;
  const { posicaoDoJogador } = voo;
  const fracao = Math.min(1, mob.tempoNoEstado / voo.duracao);
  mob.x = voo.deX + (posicaoDoJogador.x - voo.deX) * fracao;
  mob.z = voo.deZ + (posicaoDoJogador.z - voo.deZ) * fracao;
  mob.modelo.visible = true;
  mob.modelo.position.set(mob.x, voo.deY + (posicaoDoJogador.y + ALTURA_DA_VOLTA - voo.deY) * fracao, mob.z);
  mob.modelo.rotation.set(0, mob.angulo + mob.tempoNoEstado * 22, 0);
  posar(mob, segundos, 0);
  voo.aoPassar();
  if (fracao >= 1) mob.explodir();
}

// Bicho raro (versão 1.0.73, dourado.js): fica dourado até sumir
function dourarMob(mob, ehDourado) {
  if (mob.ehDourado === ehDourado) return;
  mob.ehDourado = ehDourado;
  esquecerDesgaste(mob); // as cópias de antes eram da outra cor
  pintarDeDourado(mob.modelo, ehDourado);
}

// Mob guardado (escondido) esperando um chefe invocar
function estadoGuardado() {}

// ---------- Ajudantes ----------

function guardarMob(mob) {
  dourarMob(mob, false);
  mob.estaPego = false;
  mob.capturado = false;
  mob.modelo.visible = false;
  mob.podeSerAcertado = false;
  mob.saltoGuiado = null;
  mob.vooAteOAlvo = null;
  mob.estaNocauteado = false;
  mob.tempoLento = 0;
  mudarDeEstado(mob, estadoGuardado);
}

// Põe o mob de pé, com a vida cheia, no lugar (x, z), que vira a casa dele.
// y: altura de onde ele fica (andares); pisa no chão que houver até um degrau acima dela.
function colocarMobEmCasa(mob, x, z, y = 0) {
  dourarMob(mob, false);
  const altura = obterAlturaDoChao(x, z, y);
  mob.casa = { x, z, y: altura };
  mob.saltoGuiado = null;
  mob.estaNocauteado = false;
  mob.x = x;
  mob.z = z;
  mob.alturaDaQueda = undefined;
  mob.modelo.position.set(x, altura, z);
  mob.estaPego = false;
  mob.capturado = false;
  mob.modelo.rotation.set(0, mob.angulo, 0);
  mob.modelo.scale.setScalar(mob.escala);
  mob.modelo.visible = true;
  mob.vida = mob.regras.vidaMaxima;
  mob.tempoSemApanhar = 0;
  mob.estrelinhas?.zerar();
  mob.barrinhaDeVida?.zerar();
  mob.podeSerAcertado = true;
  mob.destino = null;
  mob.empurraoX = 0;
  mob.empurraoZ = 0;
  mob.chute = 0;
  mob.preparoDoChute = 0;
  mob.recargaDoExtra = 0;
  mob.pernasEsticadas = 0;
  mob.enrolado = 0;
  mob.pinca = 0;
  mob.chicote = 0;
  mob.choque = 0;
  mob.ferrao = 0;
  mob.sopro = 0;
  mob.estaNaBolha = false;
  mob.tranco = 0;
  mob.vaiQuicarNoChao = false;
  mob.tempoAtordoado = 0;
  mob.tempoPerto = 0;
  mob.modelo.rotation.x = 0;
}

// Atordoa por "duracao" segundos (lançador ou 3º golpe seguido): o ataque é cortado.
// No ar, fica atordoado quando bater no chão (estadoNoAr).
// Tonto com as estrelas girando, esperando ser pego
function nocautear(mob) {
  tocarEstrelaAparecendo(mob.regras.vidaMaxima);
  mob.estaNocauteado = true;
  mob.vidaAntesDoNocaute = mob.vida; // 0 se foi derrotado; o tapa não tira nada
  mob.empurraoX = 0;
  mob.empurraoZ = 0;
  ficarAtordoado(mob, DURACAO_DO_NOCAUTE + segundosAMaisNoNocaute);
}

function ficarAtordoado(mob, duracao) {
  mob.tempoAtordoado = Math.max(mob.tempoAtordoado, duracao);
  mudarDeEstado(mob, estaNoAr(mob.modelo.position) ? estadoNoAr : estadoAtordoado);
}

// Nocauteado e ninguém pegou (versão 1.0.12): acorda sem estrelas. Desde a versão 1.0.27 (pedido
// do dono: "a vida dos inimigos não recuperar") acorda com 1 golpe só: o próximo nocauteia de novo.
function acordarDoNocaute(mob) {
  mob.estaNocauteado = false;
  mob.vida = Math.max(1, mob.vidaAntesDoNocaute); // tonto só pelo tapa: a vida que tinha (versão 1.0.34)
  mob.tempoSemApanhar = 0;
  mob.estrelinhas.zerar();
  mob.barrinhaDeVida.zerar();
}

// Depois de um ataque, de cair ou do atordoamento: volta a lutar. A fuga com vida baixa saiu na
// versão 0.20.65 (decisão do dono).
function voltarALutar(mob) {
  mob.saltosFeitos = 0; // sequência de saltos interrompida: a próxima começa do zero
  mob.ataquesFeitos = 0; // idem para os ataques em sequência (versão 1.0.17)
  mudarDeEstado(mob, estadoPerseguindo);
}

// Fila de ataque: ainda cabe mais um atacando agora?
function haVagaDeAtaque(contexto) {
  const fila = contexto.filaDeAtaque;
  const maximo = contexto.chefeEstaLutando ? MAXIMO_DE_MOBS_ATACANDO_COM_CHEFE : MAXIMO_DE_MOBS_ATACANDO;
  return !fila || (fila.atacando < maximo && fila.espera <= 0);
}

// Pega a vaga para começar um ataque (devolve false se não tem)
function pegarVezDeAtacar(contexto) {
  if (!haVagaDeAtaque(contexto)) return false;
  const fila = contexto.filaDeAtaque;
  if (fila) {
    fila.atacando += 1;
    fila.espera = INTERVALO_ENTRE_ATAQUES;
  }
  return true;
}

// Esperando a vez (versão 1.0.20): vai pela roda até a vaga dele (distribuirVagasNaRoda), a
// "distanciaDesejada" do jogador. Longe, corre (em espiral, sem cortar pelo meio); perto, anda de
// lado de frente para o jogador.
function rodearOJogador(mob, contexto, segundos, distancia, distanciaDesejada) {
  const jogador = contexto.posicaoDoJogador;
  const anguloAtual = Math.atan2(mob.x - jogador.x, mob.z - jogador.z);
  const anguloDaVaga = mob.anguloDaVaga ?? anguloAtual;
  const faltaNaRoda = Math.atan2(Math.sin(anguloDaVaga - anguloAtual), Math.cos(anguloDaVaga - anguloAtual));
  const paraForaX = Math.sin(anguloAtual);
  const paraForaZ = Math.cos(anguloAtual);
  // Metros que faltam: para fora/dentro e pela roda (a tangente aponta para o ângulo crescer)
  const faltaParaFora = distanciaDesejada - distancia;
  const faltaDeLado = faltaNaRoda * Math.min(Math.max(distancia, 1), distanciaDesejada);
  const direcaoX = paraForaX * faltaParaFora + paraForaZ * faltaDeLado;
  const direcaoZ = paraForaZ * faltaParaFora - paraForaX * faltaDeLado;
  const tamanho = Math.hypot(direcaoX, direcaoZ);
  const estaLonge = distancia > distanciaDesejada + 1.5;
  if (tamanho > 0.05) {
    const velocidade = (estaLonge || tamanho > 1.5 ? mob.regras.velocidadeCorrendo : VELOCIDADE_RODEANDO) * medirRitmoNoChao(mob, contexto);
    const passo = Math.min(velocidade * segundos, tamanho);
    moverMob(mob, (direcaoX / tamanho) * passo, (direcaoZ / tamanho) * passo, 1, contexto);
    mob.fasePasso += passo * PASSOS_POR_METRO / mob.escala;
  }
  if (estaLonge && tamanho > 0.05) virarPara(mob, direcaoX, direcaoZ, segundos);
  else virarPara(mob, -paraForaX, -paraForaZ, segundos);
  posar(mob, segundos, estaLonge ? 1 : tamanho > 0.05 ? 0.3 : 0);
}

function medirDistanciaAteOJogador(mob, contexto) {
  return Math.hypot(contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z);
}

// Anda na direção (direcaoX, direcaoZ) com a velocidade pedida, virando o corpo para lá.
// Velocidade 0: fica parada (a corrida da pose vai diminuindo).
function andar(mob, direcaoX, direcaoZ, velocidade, segundos, contexto) {
  const tamanho = Math.hypot(direcaoX, direcaoZ);
  if (velocidade > 0 && tamanho > 0.0001) {
    virarPara(mob, direcaoX, direcaoZ, segundos);
    const distancia = velocidade * medirRitmoNoChao(mob, contexto) * segundos;
    moverMob(mob, (direcaoX / tamanho) * distancia, (direcaoZ / tamanho) * distancia, 1, contexto);
    mob.fasePasso += distancia * PASSOS_POR_METRO / mob.escala; // bicho grande: passada mais longa
  }
}

// Na lama do Mangue o bicho também anda devagar (versão 1.0.48); os golpes dele não mudam
const medirRitmoNoChao = (mob, contexto) => (contexto.estaNaLama?.(mob.x, mob.z) ? VELOCIDADE_NA_LAMA : 1);

function moverMob(mob, deslocamentoX, deslocamentoZ, fator, contexto) {
  const posicao = mob.modelo.position;
  posicao.x = mob.x + deslocamentoX * fator;
  posicao.z = mob.z + deslocamentoZ * fator;
  manterDentroDoMapa(posicao, contexto.limiteDoMapa, contexto.obstaculos);
  mob.x = posicao.x;
  mob.z = posicao.z;
}

function virarPara(mob, direcaoX, direcaoZ, segundos) {
  if (Math.hypot(direcaoX, direcaoZ) < 0.0001) return;
  const anguloDesejado = Math.atan2(direcaoX, direcaoZ);
  const diferenca = Math.atan2(Math.sin(anguloDesejado - mob.angulo), Math.cos(anguloDesejado - mob.angulo));
  mob.angulo += diferenca * (1 - Math.exp(-(mob.regras.velocidadeDeVirar || VELOCIDADE_DE_VIRAR) * segundos));
  mob.modelo.rotation.y = mob.angulo;
}

// Suaviza a corrida até o valor pedido e aplica a pose
function posar(mob, segundos, corridaDesejada) {
  mob.corrida += (corridaDesejada - mob.corrida) * (1 - Math.exp(-8 * segundos));
  if (mob.estado !== estadoSaltando) mob.pernasEsticadas = Math.max(0, mob.pernasEsticadas - segundos * 5);
  if (mob.estado !== estadoEnrolando && mob.estado !== estadoRolando && mob.estado !== estadoArremessado && !mob.estaPego) mob.enrolado = Math.max(0, mob.enrolado - segundos * 3);
  if (mob.estado !== estadoAvisando && mob.estado !== estadoBicando && !AVISOS_DOS_MOBS_NOVOS.has(mob.estado)) mob.aviso = Math.max(0, mob.aviso - segundos * 4);
  if (mob.estado !== estadoBicando && mob.estado !== estadoRecuperando ) mob.bicada = Math.max(0, mob.bicada - segundos * 4);
  if (mob.estado !== estadoAvisando && mob.estado !== estadoBicando) mob.pendulo *= Math.exp(-8 * segundos);
  if (mob.estado !== estadoAvisando && mob.estado !== estadoChutando) mob.preparoDoChute = Math.max(0, mob.preparoDoChute - segundos * 4);
  // Mobs da praia (versão 1.0.8)
  if (mob.estado !== estadoPincando) mob.pinca = Math.max(0, mob.pinca - segundos * 6);
  if (mob.estado !== estadoChicoteando) mob.chicote = Math.max(0, mob.chicote - segundos * 4);
  // Mobs do mar (versão 1.0.9)
  if (mob.estado !== estadoDandoChoque) mob.choque = Math.max(0, mob.choque - segundos * 4);
  if (mob.estado !== estadoFerroando) mob.ferrao = Math.max(0, mob.ferrao - segundos * 5);
  if (mob.estado !== estadoSoprandoBolhas) mob.sopro = Math.max(0, mob.sopro - segundos * 5); // versão 1.0.20
  mob.posarModelo(mob.partes, mob);
}

// Mobs não entram uns nos outros nem dentro do jogador
function separarMobs(mobs, contexto) {
  for (const mob of mobs) {
    if (!mob.podeSerAcertado) continue;
    // Um em cima de uma ponte e o outro embaixo: não se empurram
    // O jogador não empurra o mob (versão 0.20.15, decisão do dono): quem sai é o jogador
    const estaNaMesmaAltura = Math.abs(mob.modelo.position.y - contexto.posicaoDoJogador.y) < ALTURA_PARA_SE_EMPURRAR;
    if (estaNaMesmaAltura) afastarJogadorDoInimigo(contexto, mob.x, mob.z, mob.raio + DISTANCIA_MINIMA_DO_JOGADOR);
    for (const outro of mobs) {
      if (outro === mob || !outro.podeSerAcertado || Math.abs(mob.modelo.position.y - outro.modelo.position.y) >= ALTURA_PARA_SE_EMPURRAR) continue;
      const entreX = mob.x - outro.x;
      const entreZ = mob.z - outro.z;
      const entre = Math.hypot(entreX, entreZ);
      const minimo = mob.raio + outro.raio;
      if (entre < minimo && entre > 0.0001) {
        const empurrao = ((minimo - entre) / entre) * 0.5;
        moverMob(mob, entreX * empurrao, entreZ * empurrao, 1, contexto);
      }
    }
  }
}
