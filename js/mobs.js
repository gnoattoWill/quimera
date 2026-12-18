// Mobs pequenos (GDD 12): IA mais simples que a dos chefes, como máquina de estados
// (um estado por função). Mobs desde a versão 0.20.65: seriema, gavião, sapo saltador, sapo de
// bolhas e tatu, com a mesma IA e números próprios (TIPOS_DE_MOB).
//
//   patrulhando ──vê o jogador──▶ perseguindo ──chegou perto──▶ avisando ──▶ ataque ──▶ recuperando
//        ▲                            │                                                      │
//        └────jogador fugiu longe─────┘◀─────────────────────────────────────────────────────┘
//   levou golpe: não para mais (o atordoamento saiu na versão 0.20.52, decisão do dono); só dá
//   um tranco no corpo. No 3º golpe seguido contra-ataca (no chão ou no ar).
//   jogado no ar (lançador ou mergulho do jogador) ▶ noAr ▶ caiu ▶ perseguindo (a fuga com vida
//   baixa saiu na versão 0.20.65, decisão do dono)
//   vida zerada ▶ some na hora numa fumaça (versão 0.20.63, decisão do dono; a tela solta a
//   fumaça) e a carne crua vai direto para a coleta. Não renasce (versão 0.20.6, decisão do
//   dono): volta só quando o jogador entra de novo no mapa.
// Vida (versão 0.20.64, decisão do dono: de volta em números, mais equilibrada): um mob morre
// com uns 5 ou 6 golpes do Espadão (o mergulho não tira vida: só atordoa e faz quicar).
//
// Ataques:
// - seriema: bicada e CHUTE (agacha, pula e chuta com as duas patas: mais dano, mais curto);
// - sapo saltador (0.20.65): agacha e SALTA em cima do jogador (avisandoOSalto ▶ saltando); o
//   pouso fere em volta;
// - sapo de bolhas (0.20.65): fica longe, incha o papo e SOLTA 3 BOLHAS em leque que flutuam
//   atrás do jogador (inchandoOPapo ▶ soltandoBolhas; bolhas.js); pulando, elas passam por baixo;
// - tatu (0.20.65): vira bola e sai RICOCHETEANDO (enrolando ▶ rolando): bate nas paredes e
//   beiradas e volta, às vezes mirando no jogador; rolando, o casco leva pouco dano;
// - gavião (0.20.49) VOA, alto demais para um golpe do chão: é preciso pular para acertar. No ar:
//     voandoPatrulhando (círculos em volta de casa) ──vê──▶ voandoPerseguindo ──▶ avisandoORasante
//     ──▶ dandoRasante (mergulha com as garras e sobe de novo) ──▶ voandoRecuperando ──▶ voandoPerseguindo
//   O primeiro golpe que pega derruba a ave. No chão ela não ataca (versão 0.20.65, decisão do
//   dono): bate as asas aos pulinhos e, pouco depois, volta lá para o alto (estadoTentandoVoar).
// Com um chefe lutando com o jogador, os mobs ficam mais calmos: veem de mais perto,
// desistem antes e demoram mais entre um ataque e outro.
import { criarModeloDaSeriema, posarSeriema } from './seriema.js';
import { criarModeloDoSapo, posarSapo } from './sapo.js';
import { criarModeloDoTatu, posarTatu } from './tatu.js';
import { criarBolhasDoSapo } from './bolhas.js';
import { criarModeloDaAveDeRapina, posarAveDeRapina } from './aveDeRapina.js';
import { manterDentroDoMapa, afastarJogadorDoInimigo } from './jogador.js';
import { lancarNoAr, estaNoAr, prenderNaPosicao, acelerarAQueda, GRAVIDADE } from './terreno.js';
import { obterAlturaDoChao } from './terreno.js';
import { criarEstrelinhas } from './estrelinhas.js';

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
  alturaDoNumero: 0.8, // onde aparecem o dano e o sangue (metros acima dos pés, antes do aumento)
  vidaMaxima: 400, // uns 10 golpes de facão (versão 0.20.15; antes 200)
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
  carnesNoCorpo: [1, 2], // mínimo e máximo de carne crua no corpo
};
// Ema e teiú (versão 0.20.49) saíram na 0.20.64 (decisão do dono)
// Gavião [PROPOSTA] (versão 0.20.49): voa a 2,6 m do chão (o pulo sobe ~2,2 m: o golpe alcança
// 1,3 m acima dos pés). Menos vida: é mais difícil de acertar. Derrubado, luta no chão com a bicada.
const REGRAS_DO_GAVIAO = {
  ...REGRAS_DA_SERIEMA,
  voa: true,
  vidaMaxima: 320,
  alturaDoNumero: 0.5,
  dano: 10,
  velocidadeAndando: 1.0,
  velocidadeCorrendo: 2.8, // no chão, aos pulinhos
  distanciaDeVisao: 8,
  distanciaParaDesistir: 12,
  distanciaParaAtacar: 1.5,
  alcanceDaBicada: 1.3,
  avancoDaBicada: 0.4,
  raio: 0.35,
  ataqueExtra: null, // no chão, só a bicada
  alturaDoVoo: 2.6,
  raioDoCirculo: 2.5, // patrulha: voa em círculos em volta de casa
  velocidadeVoando: 3.8,
  distanciaDoRasante: 4.5, // fica rodeando o jogador a esta distância antes de mergulhar
  tempoDeAvisoDoRasante: 0.65, // empina, abre as asas e grita
  velocidadeDoRasante: 8.5,
  alturaMinimaDoRasante: 1.45, // as garras passam na altura da cabeça do jogador
  passaDoAlvo: 3, // metros que segue depois de passar pelo jogador, subindo
  alcanceDoRasante: 0.9,
  tempoDeRecuperarNoAr: 1.2,
  recargaDoRasante: 1.0, // 1,5 até a versão 0.20.66
  carnesNoCorpo: [1, 2],
};
// Urubu (versão 0.20.50) saiu na 0.20.64 (decisão do dono); o cachorro-do-mato, na 0.20.65.

// ---------- Mobs novos (versão 0.20.65, decisão do dono) [PROPOSTA nos números] ----------
// Sapo saltador: anda aos pulinhos. Perto (distanciaParaAtacar), agacha (o aviso) e dá um SALTO
// alto em cima de onde o jogador estava; no pouso, acerta quem estiver em volta.
const REGRAS_DO_SAPO_SALTADOR = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 1.5, // 1,5 vez maior que os outros mobs (versão 0.20.66, decisão do dono)
  ataque: 'salto',
  vidaMaxima: 350,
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
// Sapo de bolhas: fica longe (entre distanciaMinima e distanciaParaAtacar), incha o papo (o aviso)
// e solta QUANTIDADE_DE_BOLHAS bolhas, uma de cada vez, que flutuam devagar atrás do jogador. Bolha
// que encosta estoura e machuca; dá para fugir dela ou pular por cima.
const REGRAS_DO_SAPO_DE_BOLHAS = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 1.5, // 1,5 vez maior que os outros mobs (versão 0.20.66, decisão do dono)
  ataque: 'bolhas',
  vidaMaxima: 300,
  alturaDoNumero: 0.55,
  dano: 12,
  velocidadeAndando: 0.8,
  velocidadeCorrendo: 1.8,
  distanciaDeVisao: 8,
  distanciaParaDesistir: 12,
  distanciaParaAtacar: 5, // solta as bolhas daqui (cresce: ~6,7 m)
  distanciaMinima: 3, // mais perto que isso, se afasta (cresce: 4 m)
  tempoDeAviso: 0.8,
  intervaloDasBolhas: 0.35,
  recargaDoAtaque: 1.8, // 2,5 até a versão 0.20.66
  tempoDeRecuperar: 0.6,
  raio: 0.36,
  ataqueExtra: null,
};
// Tatu: perto, se enrola numa bola (o aviso) e sai ROLANDO na direção do jogador, ricocheteando
// nas paredes, nas beiradas e na água (até ricochetesMaximos vezes). Rolando, o casco segura boa
// parte do golpe. Depois fica tonto um tempo (a hora boa de bater).
const REGRAS_DO_TATU = {
  ...REGRAS_DA_SERIEMA,
  tamanho: 1.5, // 1,5 vez maior que os outros mobs (versão 0.20.66, decisão do dono)
  ataque: 'ricochete',
  vidaMaxima: 450,
  alturaDoNumero: 0.5,
  dano: 16,
  velocidadeAndando: 1.0,
  velocidadeCorrendo: 2.8,
  distanciaDeVisao: 7,
  distanciaParaAtacar: 4.5, // começa a rolar daqui (cresce: 6 m)
  tempoDeAviso: 0.7,
  velocidadeRolando: 8.5,
  tempoMaximoRolando: 2.6,
  ricochetesMaximos: 3,
  mirarNoJogadorNoRicochete: 0.5, // 0 = só reflete; 1 = volta reto para o jogador
  alcanceDaBola: 0.5, // além do raio
  multiplicadorDoDanoRolando: 0.3, // o casco fechado segura 70% do golpe
  recargaDoAtaque: 1.0, // 1,5 até a versão 0.20.66
  tempoDeRecuperar: 1.1, // 1,4 até a versão 0.20.66
  raio: 0.38,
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
// Vida dos mobs (versão 0.20.64, decisão do dono): 1,25 vez o número das regras (seriema 500,
// cachorro-do-mato 600, gavião 400: uns 5 ou 6 golpes do Espadão, que tira ~70 a 140).
// Era o triplo de 0.20.50 a 0.20.62 e 9 pontos na 0.20.63.
// Versão 0.20.65 (decisão do dono: mobs mais fracos): metade disso, 0,6 vez as regras (seriema
// 240, gavião 190: uns 3 golpes)
// Versão 0.20.69 (decisão do dono): números ÷ 10 e vida dos mobs × 3: 0,6 × 3 ÷ 10 = 0,18 (seriema
// 72, gavião 58, sapo saltador 63, sapo de bolhas 54, tatu 81: uns 10 golpes do Espadão, que tira 7 a 8)
const MULTIPLICADOR_DA_VIDA_DOS_MOBS = 0.18;
const MEDIDAS_QUE_CRESCEM = [
  'raio', 'distanciaParaAtacar', 'alcanceDaBicada', 'avancoDaBicada', 'alcanceDoChute', 'avancoDoChute',
  'alcanceDaRabada', 'alcanceDoRasante', 'alturaDoNumero', 'alcanceDoSalto', 'alcanceDoPouso', 'distanciaMinima',
  'alcanceDaBola',
];
// Tamanho a mais de alguns tipos (regras.tamanho, versão 0.20.66: sapos e tatu 1,5 vez maiores).
// Ele cresce o modelo e as medidas do corpo; as distâncias de ataque ficam como estavam.
const MEDIDAS_DO_CORPO = ['raio', 'alturaDoNumero', 'alcanceDoPouso', 'alcanceDaBola'];
function aumentarRegras(regras) {
  const tamanho = regras.tamanho || 1;
  const aumentadas = { ...regras, vidaMaxima: Math.round(regras.vidaMaxima * MULTIPLICADOR_DA_VIDA_DOS_MOBS), escala: ESCALA_DOS_MOBS * tamanho };
  for (const nome of MEDIDAS_QUE_CRESCEM) if (nome in regras) aumentadas[nome] = regras[nome] * ESCALA_DOS_MOBS;
  for (const nome of MEDIDAS_DO_CORPO) if (nome in regras) aumentadas[nome] *= tamanho;
  return aumentadas;
}

// Atordoamento por golpe (versão 0.20.66, decisão do dono; no lugar do contra-ataque): todo golpe
// que acerta corta o ataque do mob (até o aviso) e o trava DURACAO_DA_TRAVA. O GOLPES_PARA_ATORDOAR
// º golpe seguido (menos de JANELA_DOS_GOLPES_SEGUIDOS entre um e outro) atordoa de verdade, com
// as estrelinhas. Só nos mobs: os chefes só ficam atordoados com o lançador.
const DURACAO_DA_TRAVA = 0.4; // segundos
const GOLPES_PARA_ATORDOAR = 3;
const JANELA_DOS_GOLPES_SEGUIDOS = 1.5; // segundos
const DURACAO_DO_ATORDOAMENTO_POR_GOLPES = 1.5; // segundos
const DURACAO_DO_TRANCO = 0.3; // segundos: o corpo encolhe e estica quando apanha

// Mergulho do jogador (versão 0.20.52, decisão do dono): o mob da frente desce rápido e, ao bater
// no chão, leva o dano da batida e quica um pouco (dá para emendar outro golpe ou o lançador)
const VELOCIDADE_DO_QUIQUE_NO_CHAO = 5.5;
const TREMOR_DO_QUIQUE_NO_CHAO = 0.15;

// Cada tipo de mob: os números, o modelo e a pose (a IA é a mesma para todos)
export const TIPOS_DE_MOB = {
  seriema: { regras: aumentarRegras(REGRAS_DA_SERIEMA), criarModelo: criarModeloDaSeriema, posar: posarSeriema },
  sapoSaltador: { regras: aumentarRegras(REGRAS_DO_SAPO_SALTADOR), criarModelo: (opcoes) => criarModeloDoSapo('sapoSaltador', opcoes), posar: posarSapo },
  sapoDeBolhas: { regras: aumentarRegras(REGRAS_DO_SAPO_DE_BOLHAS), criarModelo: (opcoes) => criarModeloDoSapo('sapoDeBolhas', opcoes), posar: posarSapo },
  tatu: { regras: aumentarRegras(REGRAS_DO_TATU), criarModelo: criarModeloDoTatu, posar: posarTatu },
  gaviao: { regras: aumentarRegras(REGRAS_DO_GAVIAO), criarModelo: (opcoes) => criarModeloDaAveDeRapina('gaviao', opcoes), posar: posarAveDeRapina },
};

// Estados das aves no ar (preenchido junto com as funções deles, mais abaixo)
const ESTADOS_DO_VOO = new Set();
// Estados em que o mob já está atacando: o contra-ataque não recomeça o ataque (preenchido abaixo)
const ESTADOS_DE_ATAQUE = new Set();
// Estados que ocupam uma vaga da fila de ataque: os de ataque e o rasante das aves (preenchido abaixo)
const ESTADOS_QUE_OCUPAM_A_VEZ = new Set();
// Estados dos mobs novos que cuidam do próprio aviso (posar não o apaga; preenchido abaixo)
const AVISOS_DOS_MOBS_NOVOS = new Set();
// Mobs novos (versão 0.20.65)
const QUANTIDADE_DE_BOLHAS = 3; // por ataque do sapo de bolhas
const ABERTURA_DO_LEQUE_DAS_BOLHAS = 0.35; // radianos entre uma bolha e a outra
const ALTURA_DA_BEIRADA_DO_TATU = 0.6; // chão descendo mais que isso na frente: ricocheteia
const RAIO_DA_BOLA_DO_TATU = 0.29; // metros (o raio da bola de tatu.js vezes a escala dele)
// Mob pego pelo jogador (versão 0.20.69): solto antes de usar, fica atordoado; tatu jogado
const DURACAO_DO_ATORDOAMENTO_AO_SER_SOLTO = 1.5; // segundos
const VELOCIDADE_DO_TATU_ARREMESSADO = 11; // m/s (o tatu rolando sozinho anda mais devagar)
const RICOCHETES_DO_TATU_ARREMESSADO = 3;
const DURACAO_DO_TATU_ARREMESSADO = 2.2; // segundos rolando, no máximo
const MIRA_DO_TATU_ARREMESSADO = 0.6; // de 0 a 1: quanto o ricochete vira para o inimigo mais perto
const ANGULO_DA_BICADA = 0.8; // radianos para cada lado da frente
const VELOCIDADE_DE_VIRAR = 8;
const PASSOS_POR_METRO = 4.5; // quanto a fase do passo anda por metro percorrido
// Atordoamento pelo lançador (versão 0.20.59; o mergulho deixou de atordoar na 0.20.66).
// Parado, sem atacar, com as estrelinhas girando. O tempo só conta com os pés no chão.
const DURACAO_DO_ATORDOAMENTO_DO_MOB = 2;
const ESPERA_DO_RASANTE_AO_APARECER = 2.5;
// Ave derrubada (versão 0.20.65): segundos no chão até voltar a voar e os pulinhos de tentativa
const TEMPO_PARA_VOLTAR_A_VOAR = 2.5;
const INTERVALO_DOS_PULINHOS = 0.7;
const VELOCIDADE_DO_PULINHO = 3.2; // arcade: a ave nasce sem mergulhar logo
const ESPERA_DO_ATAQUE_DE_LONGE_AO_APARECER = 1.5; // arcade: salto, bolhas e bola não saem logo
// Fila de ataque (versão 0.20.67, decisão do dono: "os mobs atacam todos de uma vez"): no máximo
// MAXIMO_DE_MOBS_ATACANDO atacam ao mesmo tempo (do aviso ao fim do golpe), e um começa pelo menos
// INTERVALO_ENTRE_ATAQUES depois do outro. Quem está esperando a vez rodeia o jogador de longe.
const MAXIMO_DE_MOBS_ATACANDO = 1; // um de cada vez desde a versão 0.20.68 (decisão do dono; era 2)
const INTERVALO_ENTRE_ATAQUES = 0.4; // segundos
const DISTANCIA_DE_ESPERA = 3.2; // metros do jogador, rodeando
const VELOCIDADE_RODEANDO = 1.3; // m/s
const DISTANCIA_MINIMA_DO_JOGADOR = 0.4; // além do raio do mob: ele não entra dentro do jogador
const ALTURA_PARA_SE_EMPURRAR = 1.2; // metros: mais que isso de diferença, um passa por baixo do outro

// posicoes: onde cada mob mora (y: altura do chão; sem y, o chão do andar 0). opcoes: as mesmas do mapa (curvatura).
// grupos: [{ tipoDoMob, posicoes: [[x, z, y], ...] }], um por tipo de mob do mapa (versão 0.20.65).
// quantidadeGuardada: mobs extras escondidos (do tipoDosGuardados) que um chefe pode invocar.
export function criarMobsDoMapa(cena, grupos, opcoes, quantidadeGuardada = 0, tipoDosGuardados = 'seriema') {
  const mobs = [];
  for (const grupo of grupos) {
    if (!TIPOS_DE_MOB[grupo.tipoDoMob]) continue;
    for (const [x, z, y] of grupo.posicoes) mobs.push(criarMob(grupo.tipoDoMob, x, z, y, opcoes));
  }
  const idDoTipo = TIPOS_DE_MOB[tipoDosGuardados] ? tipoDosGuardados : 'seriema';
  for (let i = 0; i < quantidadeGuardada; i++) {
    const mob = criarMob(idDoTipo, 0, 0, undefined, opcoes);
    mob.reaparece = false;
    guardarMob(mob);
    mobs.push(mob);
  }
  // Bolhas soltas: alvos dos golpes também (um golpe estoura; versão 0.20.66)
  const alvosDasBolhas = [];
  for (const mob of mobs) {
    cena.add(mob.modelo);
    // Sapo de bolhas: as bolhas dele, criadas uma vez (bolhas.js)
    if (mob.regras.ataque === 'bolhas') {
      mob.bolhas = criarBolhasDoSapo(QUANTIDADE_DE_BOLHAS * 2, opcoes); // as dele e as que o jogador solta com ele na mão
      cena.add(...mob.bolhas.malhas);
      alvosDasBolhas.push(...mob.bolhas.alvos);
    }
  }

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
    for (const mob of mobs) {
      mob.tempoDesdeOUltimoGolpe += segundosDesdeUltimoQuadro;
      // Ave derrubada: cai (estadoNoAr) e, no chão, tenta voltar a voar (estadoTentandoVoar)
      if (!mob.voando && ESTADOS_DO_VOO.has(mob.estado)) mudarDeEstado(mob, estadoNoAr);
      mob.tempoNoEstado += segundosDesdeUltimoQuadro;
      mob.recargaDoExtra = Math.max(0, mob.recargaDoExtra - segundosDesdeUltimoQuadro);
      if (mob.tempoAtordoado > 0 && !estaNoAr(mob.modelo.position)) mob.tempoAtordoado -= segundosDesdeUltimoQuadro;
      mob.estado(mob, contexto, segundosDesdeUltimoQuadro);
      mob.bolhas?.atualizar(segundosDesdeUltimoQuadro, contexto, Math.round(mob.regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS));
      // Quem está no ar sobe e cai mesmo se o estado não andar (versão 0.20.53). Chamar de
      // novo no mesmo quadro não dobra a gravidade: o tempo vem do último registro.
      // Na pausa de impacto (segundos = 0) fica parado, igual ao jogador.
      // O mob na mão do jogador (versão 0.20.69) não cai: quem o coloca no lugar é o combate.
      if (segundosDesdeUltimoQuadro > 0 && !mob.voando && !mob.estaPego && estaNoAr(mob.modelo.position)) moverMob(mob, 0, 0, 0, contexto);
      verificarBatidaNoChao(mob, contexto);
      mostrarTranco(mob, segundosDesdeUltimoQuadro);
      mob.estrelinhas.atualizar(segundosDesdeUltimoQuadro, mob.tempoAtordoado > 0 && mob.podeSerAcertado && mob.modelo.visible);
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
        mudarDeEstado(mob, mob.regras.voa ? estadoVoandoPatrulhando : estadoPatrulhando);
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
  function chamarMob(mob, x, z, y = 0, tempoParado = 0, atrasoDoAtaque = 0) {
    colocarMobEmCasa(mob, x, z, y);
    mob.atrasoDoAtaque = atrasoDoAtaque;
    mob.tempoParaAparecer = tempoParado;
    mob.vemSempre = true; // onda do arcade: nunca perde o jogador de vista
    mob.recargaDoRasante = ESPERA_DO_RASANTE_AO_APARECER;
    mob.recargaDoExtra = ESPERA_DO_ATAQUE_DE_LONGE_AO_APARECER;
    mudarDeEstado(mob, estadoAparecendo);
  }

  const estaGuardado = (mob) => mob.estado === estadoGuardado;

  return { mobs, alvosDasBolhas, atualizar, invocarMob, reiniciar, guardarTodos, chamarMob, estaGuardado };
}

function criarMob(idDoTipo, x, z, y, opcoes) {
  const tipo = TIPOS_DE_MOB[idDoTipo];
  const { modelo, partes } = tipo.criarModelo(opcoes);
  const regras = tipo.regras;
  modelo.position.set(x, y ?? obterAlturaDoChao(x, z), z);
  modelo.scale.setScalar(regras.escala);
  const mob = {
    idDoTipo, // 'seriema', 'ema', 'gaviao'... (a caçada conta só os do tipo pedido)
    modelo,
    escala: regras.escala,
    golpesSeguidos: 0, // o 3º seguido atordoa
    tempoDesdeOUltimoGolpe: 99,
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
    vida: regras.vidaMaxima,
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
    pendulo: 0, // seriema: -1 a 1, o pescoço balançando no ataque em pêndulo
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
    saltoDeX: 0, saltoDeZ: 0, saltoParaX: 0, saltoParaZ: 0, // salto do sapo: de onde e para onde
    bolhas: null, // sapo de bolhas: as bolhas dele (bolhas.js)
    bolhasSoltas: 0,
    enrolado: 0, // tatu: 0 aberto, 1 bola
    giroDaBola: 0,
    direcaoDaBolaX: 0,
    direcaoDaBolaZ: 1,
    ricochetes: 0,
    // Aves (versão 0.20.49): voando (lá no alto) até o primeiro golpe que pega
    voando: Boolean(regras.voa),
    pesoDoVoo: regras.voa ? 1 : 0, // pose: 0 no chão, 1 voando
    faseDasAsas: Math.random() * 6,
    planando: 0,
    rasante: 0, // pose do mergulho (0 a 1)
    anguloDoCirculo: Math.random() * Math.PI * 2,
    sentidoDoCirculo: Math.random() < 0.5 ? -1 : 1,
    rasanteDe: { x: 0, z: 0 }, // de onde saiu o mergulho
    rasantePara: { x: 0, z: 0 }, // onde estava o jogador
    recargaDoRasante: 0,
    tempoAteOPulinho: 0, // ave derrubada: segundos até o próximo pulinho
    reaparece: true, // false: mob invocado, que fica guardado depois de morrer
    aoLevarGolpe: null, // a tela coloca aqui o que fazer (número do dano e sangue)
    aoMorrer: null, // a tela coloca aqui o que fazer quando ele morre: (mob, itens) → fumaça, coleta, caçada
    tempoParaAparecer: 0, // arcade: segundos parado depois de aparecer
    atrasoDoAtaque: 0, // arcade: segundos perto do jogador antes de cada ataque
    tempoPerto: 0,
    vemSempre: false, // chamado por uma onda do arcade (versão 0.20.68): persegue de qualquer distância (o golpe agora joga o jogador 5,5 m)
    tempoAtordoado: 0, // > 0: atordoado (estrelinhas); conta só no chão
    estrelinhas: null,
    estaPego: false, // na mão do jogador (versão 0.20.69, mobPego.js)
    capturado: false, // é do jogador (na mão ou rolando, o tatu jogado; versão 0.20.70)
    aoSerDerrotado: null, // a tela coloca: (mob) => true se o jogador capturou o mob em vez de ele morrer
    aoSerCapturado: null, // a tela coloca: (mob) => conta para a onda
    aoSerSoltoPeloJogador: null, // a tela coloca: (mob) => volta a contar na onda
    danoDoArremesso: 0, // tatu jogado pelo jogador: o dano em cada inimigo
    atingidosPeloArremesso: new Set(), // tatu jogado: quem já levou (limpa a cada ricochete)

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
      if (mob.voando) derrubarAve(mob);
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

    // Chamado pelo combate (mesma forma dos bonecos): tira o dano do golpe. dano 0 (mergulho,
    // versão 0.20.63): só o tranco, sem tirar vida nem travar.
    receberGolpe(dano) {
      if (!mob.podeSerAcertado) return;
      // Ave voando: o golpe derruba (cai com a gravidade e daí em diante luta no chão)
      if (mob.voando) derrubarAve(mob);
      mob.tranco = 1;
      if (dano <= 0) return;
      // Tatu rolando (versão 0.20.65): o casco fechado segura boa parte do golpe
      const protecao = mob.estado === estadoRolando ? mob.regras.multiplicadorDoDanoRolando : 1;
      const danoReal = Math.max(1, Math.round(dano * protecao));
      mob.vida -= danoReal;
      // Sem recuo (versão 0.20.15, decisão do dono): o golpe não empurra o mob
      mob.aoLevarGolpe?.(danoReal, mob);
      if (mob.vida <= 0) {
        // Versão 0.20.70 (decisão do dono): derrotado pelo bicho do jogador, vira o novo bicho dele
        if (mob.aoSerDerrotado?.(mob)) return;
        morrerNaHora(mob);
        return;
      }
      mob.golpesSeguidos = mob.tempoDesdeOUltimoGolpe <= JANELA_DOS_GOLPES_SEGUIDOS ? mob.golpesSeguidos + 1 : 1;
      mob.tempoDesdeOUltimoGolpe = 0;
      // 3º golpe seguido: atordoa (estrelinhas). Os outros: trava um instante, cortando o ataque
      if (mob.golpesSeguidos >= GOLPES_PARA_ATORDOAR) {
        mob.golpesSeguidos = 0;
        ficarAtordoado(mob, DURACAO_DO_ATORDOAMENTO_POR_GOLPES);
        return;
      }
      if (mob.tempoAtordoado > 0) return; // já atordoado: continua (o golpe não encurta)
      if (estaNoAr(mob.modelo.position)) mudarDeEstado(mob, estadoNoAr); // no ar: cai sem atacar
      else mudarDeEstado(mob, estadoTravado);
    },

    // ----- Pego pelo jogador no mergulho (versão 0.20.69, decisão do dono; mobPego.js) -----
    podeSerPego() {
      return mob.podeSerAcertado && mob.vida > 0 && !mob.capturado && mob.modelo.visible;
    },
    // Vai para a mão do jogador: não é mais alvo, não anda nem ataca (o combate o coloca no lugar)
    serPego() {
      mob.estaPego = true;
      mob.capturado = true;
      mob.vida = mob.regras.vidaMaxima; // derrotado e capturado: volta inteiro
      mob.modelo.visible = true;
      mob.podeSerAcertado = false;
      mob.vaiQuicarNoChao = false;
      mob.tempoAtordoado = 0;
      mob.golpesSeguidos = 0;
      mob.aviso = 0;
      mob.bicada = 0;
      mob.chute = 0;
      mob.preparoDoChute = 0;
      mob.tranco = 0;
      mob.modelo.scale.setScalar(mob.escala);
      mob.voando = Boolean(mob.regras.voa); // a ave bate as asas na mão do jogador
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
      mob.voando = false;
      mob.modelo.rotation.set(0, mob.angulo, 0);
      mob.podeSerAcertado = true;
      prenderNaPosicao(mob.modelo.position);
      ficarAtordoado(mob, DURACAO_DO_ATORDOAMENTO_AO_SER_SOLTO);
      mob.aoSerSoltoPeloJogador?.(mob);
    },
    // Usado até o fim: vira fumaça e deixa a carne, como se tivesse sido derrotado
    morrerPeloJogador() {
      mob.estaPego = false;
      mob.capturado = false;
      mob.voando = false;
      mob.modelo.rotation.set(0, mob.angulo, 0);
      mob.vida = 0;
      morrerNaHora(mob);
    },
    // Tatu: o jogador joga a bola de (x, y, z) na direção dada; cada inimigo que ela pegar leva "dano"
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
      mudarDeEstado(mob, estadoArremessado);
    },
    // Sapo de bolhas: o jogador solta uma bolha da boca dele, que vai atrás dos inimigos
    soltarBolhaDoJogador(direcaoX, direcaoZ, dano) {
      const posicao = mob.modelo.position;
      mob.bicada = 1; // o papo murcha (pose)
      mob.bolhas?.soltarDoJogador(posicao.x, posicao.y, posicao.z, direcaoX, direcaoZ, dano);
    },

  };
  mob.modelo.rotation.y = mob.angulo;
  // Estrelinhas onde aparece o número do dano (logo acima da cabeça)
  mob.estrelinhas = criarEstrelinhas(modelo, (regras.alturaDoNumero + 0.15) / regras.escala, regras.escala);
  if (mob.voando) {
    mob.estado = estadoVoandoPatrulhando;
    subirParaOVoo(mob);
  }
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
  // Fila cheia (já tem gente atacando): perto, rodeia o jogador de longe esperando a vez
  const distanciaDeEspera = Math.max(DISTANCIA_DE_ESPERA, regras.ataque === 'bolhas' ? regras.distanciaParaAtacar * 0.8 : 0);
  if (!haVagaDeAtaque(contexto) && distancia < distanciaDeEspera + 1.5) {
    rodearOJogador(mob, contexto, segundos, distancia, distanciaDeEspera);
    return;
  }
  // Sapo de bolhas: luta de longe (perseguirDeLonge)
  if (regras.ataque === 'bolhas') {
    perseguirDeLonge(mob, contexto, segundos, distancia);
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
    if (temAtaqueDeLonge) {
      mudarDeEstado(mob, regras.ataque === 'salto' ? estadoAvisandoOSalto : estadoEnrolando);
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

// Sapo de bolhas: chega até a distância de tiro, se afasta se o jogador chegar perto demais
// e, com o ataque pronto, incha o papo para soltar as bolhas
function perseguirDeLonge(mob, contexto, segundos, distancia) {
  const regras = mob.regras;
  const paraOJogadorX = contexto.posicaoDoJogador.x - mob.x;
  const paraOJogadorZ = contexto.posicaoDoJogador.z - mob.z;
  if (distancia > regras.distanciaParaAtacar) {
    andar(mob, paraOJogadorX, paraOJogadorZ, regras.velocidadeCorrendo, segundos, contexto);
    posar(mob, segundos, 1);
    mob.tempoPerto = 0;
    return;
  }
  if (distancia < regras.distanciaMinima) {
    andar(mob, -paraOJogadorX, -paraOJogadorZ, regras.velocidadeCorrendo, segundos, contexto);
    virarPara(mob, paraOJogadorX, paraOJogadorZ, segundos * 2); // anda de costas, olhando o jogador
  } else {
    andar(mob, 0, 0, 0, segundos, contexto);
    virarPara(mob, paraOJogadorX, paraOJogadorZ, segundos);
  }
  posar(mob, segundos, distancia < regras.distanciaMinima ? 0.6 : 0);
  if (mob.recargaDoExtra > 0) return;
  mob.tempoPerto += segundos; // arcade: espera um pouco antes de cada ataque
  if (mob.tempoPerto < mob.atrasoDoAtaque) return;
  if (!pegarVezDeAtacar(contexto)) return;
  mob.tempoPerto = 0;
  mudarDeEstado(mob, estadoInchandoOPapo);
}

// Arcade: acabou de aparecer na fumaça; fica parado (ou pairando no ar) olhando para o jogador
function estadoAparecendo(mob, contexto, segundos) {
  const jogador = contexto.posicaoDoJogador;
  if (mob.voando) voarAte(mob, mob.x, mob.z, 0, mob.regras.alturaDoVoo, segundos, contexto);
  virarPara(mob, jogador.x - mob.x, jogador.z - mob.z, segundos);
  posar(mob, segundos, 0);
  if (mob.tempoNoEstado >= mob.tempoParaAparecer) mudarDeEstado(mob, mob.voando ? estadoVoandoPerseguindo : estadoPerseguindo);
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
  const tempoDeAviso = (ehChute ? mob.regras.tempoDeAvisoDoExtra : mob.regras.tempoDeAviso)
    * MULTIPLICADOR_DO_TEMPO_DE_AVISO;
  const proporcao = Math.min(mob.tempoNoEstado / tempoDeAviso, 1);
  if (ehChute) mob.preparoDoChute = proporcao;
  else {
    // Pêndulo: no aviso puxa a cabeça para um lado (sorteado), pronta para varrer
    if (mob.tempoNoEstado <= segundos) mob.ladoDoPendulo = Math.random() < 0.5 ? -1 : 1;
    mob.aviso = proporcao;
    mob.pendulo = -mob.ladoDoPendulo * proporcao;
  }
  // Treme um pouco no fim do aviso
  mob.modelo.position.x = mob.x + (proporcao > 0.7 ? Math.sin(mob.tempoNoEstado * 90) * 0.02 : 0);
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, ehChute ? estadoChutando : estadoBicando);
}

// ---------- Aves no ar (versão 0.20.49) ----------

// Voa em círculos em volta de casa, planando de vez em quando
function estadoVoandoPatrulhando(mob, contexto, segundos) {
  const regras = mob.regras;
  if (medirDistanciaAteOJogador(mob, contexto) < medirVisao(mob, contexto)) {
    mudarDeEstado(mob, estadoVoandoPerseguindo);
    return;
  }
  mob.anguloDoCirculo += mob.sentidoDoCirculo * (regras.velocidadeVoando * 0.6 / regras.raioDoCirculo) * segundos;
  const alvoX = mob.casa.x + Math.sin(mob.anguloDoCirculo) * regras.raioDoCirculo;
  const alvoZ = mob.casa.z + Math.cos(mob.anguloDoCirculo) * regras.raioDoCirculo;
  voarAte(mob, alvoX, alvoZ, regras.velocidadeVoando * 0.6, regras.alturaDoVoo, segundos, contexto);
  mob.planando += ((Math.sin(mob.anguloDoCirculo * 1.5) > 0 ? 1 : 0) - mob.planando) * (1 - Math.exp(-3 * segundos));
  posar(mob, segundos, 0);
}

// Rodeia o jogador lá do alto, a uma distância boa para o mergulho
function estadoVoandoPerseguindo(mob, contexto, segundos) {
  const regras = mob.regras;
  const distancia = medirDistanciaAteOJogador(mob, contexto);
  const calmo = contexto.chefeEstaLutando;
  if (!mob.vemSempre && distancia > regras.distanciaParaDesistir * (calmo ? MULTIPLICADOR_PARA_DESISTIR_COM_CHEFE : 1)) {
    mudarDeEstado(mob, estadoVoandoPatrulhando);
    return;
  }
  mob.recargaDoRasante = Math.max(0, mob.recargaDoRasante - segundos);
  // Ponto na volta do jogador (girando devagar), na distância do mergulho
  const jogador = contexto.posicaoDoJogador;
  const anguloAtual = Math.atan2(mob.x - jogador.x, mob.z - jogador.z) + mob.sentidoDoCirculo * 0.5;
  const alvoX = jogador.x + Math.sin(anguloAtual) * regras.distanciaDoRasante;
  const alvoZ = jogador.z + Math.cos(anguloAtual) * regras.distanciaDoRasante;
  voarAte(mob, alvoX, alvoZ, regras.velocidadeVoando, regras.alturaDoVoo, segundos, contexto);
  mob.planando += (0 - mob.planando) * (1 - Math.exp(-4 * segundos));
  posar(mob, segundos, 0);
  const descanso = calmo ? MULTIPLICADOR_DO_DESCANSO_COM_CHEFE : 1;
  if (mob.recargaDoRasante <= 0 && Math.abs(distancia - regras.distanciaDoRasante) < 1.5 && pegarVezDeAtacar(contexto)) {
    mob.recargaDoRasante = regras.recargaDoRasante * descanso;
    mudarDeEstado(mob, estadoAvisandoORasante);
  }
}

// Para no ar de frente para o jogador, empina, abre as asas e mostra as garras (o aviso)
function estadoAvisandoORasante(mob, contexto, segundos) {
  const regras = mob.regras;
  virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos * 2);
  voarAte(mob, mob.x, mob.z, 0, regras.alturaDoVoo, segundos, contexto);
  mob.aviso = Math.min(mob.tempoNoEstado / (regras.tempoDeAvisoDoRasante * MULTIPLICADOR_DO_TEMPO_DE_AVISO), 1);
  posar(mob, segundos, 0);
  if (mob.aviso >= 1) {
    mob.rasanteDe.x = mob.x;
    mob.rasanteDe.z = mob.z;
    mob.rasantePara.x = contexto.posicaoDoJogador.x;
    mob.rasantePara.z = contexto.posicaoDoJogador.z;
    mudarDeEstado(mob, estadoDandoRasante);
  }
}

// Mergulha em linha reta para onde o jogador estava (dá para sair do caminho), com as garras
// passando na altura da cabeça dele, e sobe de novo do outro lado
function estadoDandoRasante(mob, contexto, segundos) {
  const regras = mob.regras;
  const ateOAlvoX = mob.rasantePara.x - mob.rasanteDe.x;
  const ateOAlvoZ = mob.rasantePara.z - mob.rasanteDe.z;
  const distanciaAteOAlvo = Math.max(0.5, Math.hypot(ateOAlvoX, ateOAlvoZ));
  const distanciaTotal = distanciaAteOAlvo + regras.passaDoAlvo;
  const percorrido = Math.min(regras.velocidadeDoRasante * mob.tempoNoEstado, distanciaTotal);
  const direcaoX = ateOAlvoX / distanciaAteOAlvo;
  const direcaoZ = ateOAlvoZ / distanciaAteOAlvo;
  // Altura em V: desce até a cabeça do jogador e sobe depois de passar
  const descida = percorrido < distanciaAteOAlvo
    ? 1 - percorrido / distanciaAteOAlvo
    : (percorrido - distanciaAteOAlvo) / regras.passaDoAlvo;
  const altura = regras.alturaMinimaDoRasante + (regras.alturaDoVoo - regras.alturaMinimaDoRasante) * descida;
  const posicao = mob.modelo.position;
  posicao.x = mob.rasanteDe.x + direcaoX * percorrido;
  posicao.z = mob.rasanteDe.z + direcaoZ * percorrido;
  colocarNoAr(mob, altura, contexto);
  virarPara(mob, direcaoX, direcaoZ, segundos * 3);
  mob.aviso = 0;
  mob.rasante = Math.min(1, mob.rasante + segundos * 6) * (percorrido < distanciaAteOAlvo + 0.5 ? 1 : 0.9);
  // Garras: pega o jogador uma vez, se ele estiver no caminho e não tiver pulado por cima
  const jogador = contexto.posicaoDoJogador;
  const alturaDoJogadorAcimaDoChao = jogador.y - obterAlturaDoChao(jogador.x, jogador.z, jogador.y);
  if (!mob.jaBicou && medirDistanciaAteOJogador(mob, contexto) < regras.alcanceDoRasante + regras.raio && alturaDoJogadorAcimaDoChao < 2) {
    mob.jaBicou = true;
    contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.1, jogador.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
  }
  mob.fasePasso += segundos * 4;
  posar(mob, segundos, 0);
  if (percorrido >= distanciaTotal) mudarDeEstado(mob, estadoVoandoRecuperando);
}

// Depois do mergulho, bate as asas no lugar subindo de volta: a hora boa de pular e bater
// Ave derrubada no chão (versão 0.20.65, decisão do dono): não ataca. Bate as asas aos pulinhos
// tentando subir e, depois de TEMPO_PARA_VOLTAR_A_VOAR, sobe de volta (é a hora boa de bater)
function estadoTentandoVoar(mob, contexto, segundos) {
  andar(mob, 0, 0, 0, segundos, contexto);
  virarPara(mob, mob.x - contexto.posicaoDoJogador.x, mob.z - contexto.posicaoDoJogador.z, segundos * 0.5); // de costas para o jogador
  const estaNoChao = !estaNoAr(mob.modelo.position);
  if (estaNoChao && mob.tempoNoEstado >= TEMPO_PARA_VOLTAR_A_VOAR) {
    mob.voando = true;
    mudarDeEstado(mob, estadoVoandoRecuperando); // sobe devagar até a altura do voo
    return;
  }
  mob.tempoAteOPulinho -= segundos;
  if (estaNoChao && mob.tempoAteOPulinho <= 0) {
    mob.tempoAteOPulinho = INTERVALO_DOS_PULINHOS;
    lancarNoAr(mob.modelo.position, VELOCIDADE_DO_PULINHO);
  }
  posar(mob, segundos, 0);
}

function estadoVoandoRecuperando(mob, contexto, segundos) {
  voarAte(mob, mob.x, mob.z, 0, mob.regras.alturaDoVoo, segundos, contexto);
  mob.rasante = Math.max(0, mob.rasante - segundos * 3);
  posar(mob, segundos, 0);
  if (mob.tempoNoEstado >= mob.regras.tempoDeRecuperarNoAr) mudarDeEstado(mob, estadoVoandoPerseguindo);
}
for (const estado of [estadoVoandoPatrulhando, estadoVoandoPerseguindo, estadoAvisandoORasante, estadoDandoRasante, estadoVoandoRecuperando]) ESTADOS_DO_VOO.add(estado);
for (const estado of [estadoAvisandoOSalto, estadoInchandoOPapo, estadoSoltandoBolhas, estadoEnrolando]) AVISOS_DOS_MOBS_NOVOS.add(estado);
for (const estado of [estadoAvisando, estadoBicando, estadoChutando, estadoAvisandoOSalto, estadoSaltando, estadoInchandoOPapo, estadoSoltandoBolhas, estadoEnrolando, estadoRolando]) ESTADOS_DE_ATAQUE.add(estado);
for (const estado of [...ESTADOS_DE_ATAQUE, estadoAvisandoORasante, estadoDandoRasante]) ESTADOS_QUE_OCUPAM_A_VEZ.add(estado);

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
  mob.saltosFeitos = 0;
  mob.recargaDoExtra = regras.recargaDoAtaque;
  mudarDeEstado(mob, estadoRecuperando);
}

// ---------- Sapo de bolhas (versão 0.20.65, decisão do dono) ----------

// Incha o papo de frente para o jogador (o aviso)
function estadoInchandoOPapo(mob, contexto, segundos) {
  const jogador = contexto.posicaoDoJogador;
  virarPara(mob, jogador.x - mob.x, jogador.z - mob.z, segundos * 2);
  andar(mob, 0, 0, 0, segundos, contexto);
  mob.aviso = Math.min(mob.tempoNoEstado / medirTempoDeAviso(mob, mob.regras.tempoDeAviso), 1);
  posar(mob, segundos, 0);
  if (mob.aviso < 1) return;
  mob.bolhasSoltas = 0;
  mudarDeEstado(mob, estadoSoltandoBolhas);
}

// Cospe as bolhas uma de cada vez, em leque (a do meio reto no jogador); o papo vai murchando
function estadoSoltandoBolhas(mob, contexto, segundos) {
  const regras = mob.regras;
  const jogador = contexto.posicaoDoJogador;
  virarPara(mob, jogador.x - mob.x, jogador.z - mob.z, segundos);
  andar(mob, 0, 0, 0, segundos, contexto);
  const quantidade = mob.bolhas?.quantidade || 0;
  const devemTerSaido = Math.min(quantidade, 1 + Math.floor(mob.tempoNoEstado / regras.intervaloDasBolhas));
  while (mob.bolhasSoltas < devemTerSaido) {
    const abertura = (mob.bolhasSoltas - (quantidade - 1) / 2) * ABERTURA_DO_LEQUE_DAS_BOLHAS;
    const angulo = mob.angulo + abertura;
    const frenteX = Math.sin(mob.angulo);
    const frenteZ = Math.cos(mob.angulo);
    const posicao = mob.modelo.position;
    mob.bolhas.soltar(posicao.x + frenteX * mob.raio * 1.3, posicao.y, posicao.z + frenteZ * mob.raio * 1.3, Math.sin(angulo), Math.cos(angulo));
    mob.bolhasSoltas += 1;
    mob.bicada = 1;
  }
  mob.bicada = Math.max(0, mob.bicada - segundos * 4);
  mob.aviso = 1 - mob.bolhasSoltas / Math.max(1, quantidade);
  posar(mob, segundos, 0);
  if (mob.bolhasSoltas >= quantidade && mob.tempoNoEstado >= quantidade * regras.intervaloDasBolhas) {
    mob.recargaDoExtra = regras.recargaDoAtaque;
    mudarDeEstado(mob, estadoRecuperando);
  }
}

// ---------- Tatu (versão 0.20.65, decisão do dono) ----------

// Encolhe e se fecha numa bola (o aviso), já girando no lugar; no fim sai rolando no jogador
function estadoEnrolando(mob, contexto, segundos) {
  const jogador = contexto.posicaoDoJogador;
  virarPara(mob, jogador.x - mob.x, jogador.z - mob.z, segundos * 2);
  andar(mob, 0, 0, 0, segundos, contexto);
  mob.aviso = Math.min(mob.tempoNoEstado / medirTempoDeAviso(mob, mob.regras.tempoDeAviso), 1);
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
  if (rolarABola(mob, contexto, regras.velocidadeRolando * segundos, jogador.x, jogador.z, regras.mirarNoJogadorNoRicochete)) mob.jaBicou = false;
  if (!mob.jaBicou && medirDistanciaAteOJogador(mob, contexto) < regras.raio + regras.alcanceDaBola) {
    mob.jaBicou = true;
    contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.12, mob.modelo.position.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
  }
  posar(mob, segundos, 0);
  if (mob.ricochetes > regras.ricochetesMaximos || mob.tempoNoEstado >= regras.tempoMaximoRolando) {
    mob.recargaDoExtra = regras.recargaDoAtaque;
    mudarDeEstado(mob, estadoRecuperando);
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

// ---------- Pego pelo jogador (versão 0.20.69, decisão do dono) ----------
// O mergulho do jogador que cai em cima de um mob pega o mob (mobPego.js). Enquanto está na mão
// (ou embaixo do jogador, no sapo saltador), quem move o mob é o combate: aqui ele só faz a pose.
function estadoPego(mob, contexto, segundos) {
  posar(mob, segundos, 0);
}

// Tatu jogado pelo jogador: rola rápido, ricocheteia mirando um pouco no inimigo mais perto e
// acerta cada inimigo que encostar (de novo depois de cada ricochete). No fim, volta para a mão
// do jogador (versão 0.20.70; na 0.20.69 virava fumaça).
function estadoArremessado(mob, contexto, segundos) {
  const alvo = acharInimigoMaisPerto(mob, contexto.inimigos);
  if (rolarABola(mob, contexto, VELOCIDADE_DO_TATU_ARREMESSADO * segundos, alvo ? alvo.x : mob.x, alvo ? alvo.z : mob.z, alvo ? MIRA_DO_TATU_ARREMESSADO : 0)) {
    mob.atingidosPeloArremesso.clear();
  }
  const posicao = mob.modelo.position;
  for (const inimigo of contexto.inimigos || []) {
    if (inimigo === mob || inimigo.podeSerAcertado === false || mob.atingidosPeloArremesso.has(inimigo)) continue;
    if (Math.hypot(inimigo.x - mob.x, inimigo.z - mob.z) > mob.raio + (inimigo.raio || 0) + 0.2) continue;
    if (inimigo.modelo && Math.abs(inimigo.modelo.position.y - posicao.y) > ALTURA_PARA_SE_EMPURRAR) continue;
    mob.atingidosPeloArremesso.add(inimigo);
    inimigo.receberGolpe(mob.danoDoArremesso, mob.direcaoDaBolaX, mob.direcaoDaBolaZ, 1);
    contexto.mostrarImpactoNoChao?.(inimigo.x, posicao.y, inimigo.z);
    contexto.tremerCamera?.(0.1);
  }
  posar(mob, segundos, 0);
  if (mob.ricochetes > RICOCHETES_DO_TATU_ARREMESSADO || mob.tempoNoEstado >= DURACAO_DO_TATU_ARREMESSADO) {
    // Versão 0.20.70: o tatu do jogador volta para a mão dele (mobPego.js o põe no lugar)
    if (mob.capturado) {
      mob.estaPego = true;
      mudarDeEstado(mob, estadoPego);
      return;
    }
    mob.vida = 0;
    morrerNaHora(mob);
  }
}

// Inimigo de pé mais perto do mob (para onde o tatu jogado mira), ou null
function acharInimigoMaisPerto(mob, inimigos) {
  let maisPerto = null;
  let menorDistancia = Infinity;
  for (const inimigo of inimigos || []) {
    if (inimigo === mob || inimigo.podeSerAcertado === false) continue;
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
    const distanciaX = contexto.posicaoDoJogador.x - mob.x;
    const distanciaZ = contexto.posicaoDoJogador.z - mob.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (distancia < regras.alcanceDaBicada && cossenoDoAngulo > Math.cos(regras.anguloDoPendulo)) {
      contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.1, mob.modelo.position.y, false, FORCA_DO_LANCAMENTO_PELOS_MOBS);
    }
  }
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, estadoRecuperando);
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
// aoMorrer) e a carne crua do corpo vai direto para a coleta. O invocado por chefe não deixa nada.
function morrerNaHora(mob) {
  mob.estaPego = false;
  mob.capturado = false;
  mob.podeSerAcertado = false;
  mob.aviso = 0;
  mob.bicada = 0;
  mob.chute = 0;
  mob.preparoDoChute = 0;
  mob.tranco = 0;
  mob.vaiQuicarNoChao = false;
  mob.modelo.scale.setScalar(mob.escala);
  mob.modelo.visible = false;
  let itens = [];
  if (mob.reaparece) {
    const [minimo, maximo] = mob.regras.carnesNoCorpo || [1, 1];
    itens = Array(minimo + Math.floor(Math.random() * (maximo - minimo + 1))).fill('carne');
  }
  // Os do mapa ficam "mortos" até o jogador entrar de novo; os invocados voltam a ficar guardados
  mudarDeEstado(mob, mob.reaparece ? estadoMorto : estadoGuardado);
  mob.aoMorrer?.(mob, itens);
}

// Sumiu na fumaça: fica escondido até o jogador sair do mapa (não renasce)
function estadoMorto() {}

// Mob guardado (escondido) esperando um chefe invocar
function estadoGuardado() {}

// ---------- Ajudantes ----------

function guardarMob(mob) {
  mob.estaPego = false;
  mob.capturado = false;
  mob.bolhas?.estourarTodas();
  mob.modelo.visible = false;
  mob.podeSerAcertado = false;
  mudarDeEstado(mob, estadoGuardado);
}

// Põe o mob de pé, com a vida cheia, no lugar (x, z), que vira a casa dele.
// y: altura de onde ele fica (andares); pisa no chão que houver até um degrau acima dela.
function colocarMobEmCasa(mob, x, z, y = 0) {
  const altura = obterAlturaDoChao(x, z, y);
  mob.casa = { x, z, y: altura };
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
  mob.podeSerAcertado = true;
  mob.destino = null;
  mob.empurraoX = 0;
  mob.empurraoZ = 0;
  mob.chute = 0;
  mob.preparoDoChute = 0;
  mob.recargaDoExtra = 0;
  mob.pernasEsticadas = 0;
  mob.enrolado = 0;
  mob.bolhas?.estourarTodas();
  mob.golpesSeguidos = 0;
  mob.tranco = 0;
  mob.vaiQuicarNoChao = false;
  mob.tempoAtordoado = 0;
  mob.tempoPerto = 0;
  // Ave: volta a voar lá no alto
  mob.voando = Boolean(mob.regras.voa);
  mob.pesoDoVoo = mob.voando ? 1 : 0;
  mob.rasante = 0;
  mob.recargaDoRasante = 0;
  mob.modelo.rotation.x = 0;
  if (mob.voando) subirParaOVoo(mob);
}

// Ave: voa até (alvoX, alvoZ) na velocidade pedida (0 = parada no ar), subindo ou descendo
// devagar até "alturaDoVoo" metros acima do chão. Passa por cima dos obstáculos.
function voarAte(mob, alvoX, alvoZ, velocidade, alturaDoVoo, segundos, contexto) {
  const distanciaX = alvoX - mob.x;
  const distanciaZ = alvoZ - mob.z;
  const distancia = Math.hypot(distanciaX, distanciaZ);
  const posicao = mob.modelo.position;
  if (velocidade > 0 && distancia > 0.05) {
    const passo = Math.min(distancia, velocidade * segundos);
    posicao.x = mob.x + (distanciaX / distancia) * passo;
    posicao.z = mob.z + (distanciaZ / distancia) * passo;
    virarPara(mob, distanciaX, distanciaZ, segundos);
  }
  const chao = obterAlturaDoChao(posicao.x, posicao.z, posicao.y + 2);
  const alturaDesejada = chao + alturaDoVoo;
  colocarNoAr(mob, posicao.y + (alturaDesejada - posicao.y) * (1 - Math.exp(-3 * segundos)), contexto, true);
}

// Põe a ave na altura pedida (absoluta se jaEhAbsoluta; senão, acima do chão) dentro do mapa e
// avisa o terreno que ela está presa ali (quando for derrubada, cai daqui)
function colocarNoAr(mob, altura, contexto, jaEhAbsoluta = false) {
  const posicao = mob.modelo.position;
  const limite = contexto.limiteDoMapa;
  posicao.x = Math.max(-limite, Math.min(limite, posicao.x));
  posicao.z = Math.max(-limite, Math.min(limite, posicao.z));
  posicao.y = jaEhAbsoluta ? altura : obterAlturaDoChao(posicao.x, posicao.z, posicao.y + 2) + altura;
  mob.x = posicao.x;
  mob.z = posicao.z;
  prenderNaPosicao(posicao);
}

// Ave no começo (ou de volta em casa): já está lá no alto
function subirParaOVoo(mob) {
  const posicao = mob.modelo.position;
  posicao.y = obterAlturaDoChao(posicao.x, posicao.z, posicao.y) + mob.regras.alturaDoVoo;
  prenderNaPosicao(posicao);
}

// O golpe derrubou a ave: para de voar e cai (a gravidade do terreno a leva até o chão)
function derrubarAve(mob) {
  mob.voando = false;
  mob.aviso = 0;
  mob.rasante = 0;
  mob.planando = 0;
  mob.destino = null;
}

// Atordoa por "duracao" segundos (lançador ou 3º golpe seguido): o ataque é cortado; a ave cai.
// No ar, fica atordoado quando bater no chão (estadoNoAr).
function ficarAtordoado(mob, duracao) {
  mob.tempoAtordoado = Math.max(mob.tempoAtordoado, duracao);
  if (mob.voando) derrubarAve(mob);
  mudarDeEstado(mob, estaNoAr(mob.modelo.position) ? estadoNoAr : estadoAtordoado);
}

// Depois de um ataque, de cair ou do atordoamento: volta a lutar. A fuga com vida baixa saiu na
// versão 0.20.65 (decisão do dono). A ave derrubada tenta voltar a voar.
function voltarALutar(mob) {
  mob.saltosFeitos = 0; // sequência de saltos interrompida: a próxima começa do zero
  if (mob.regras.voa && !mob.voando) mudarDeEstado(mob, estadoTentandoVoar);
  else mudarDeEstado(mob, mob.voando ? estadoVoandoPerseguindo : estadoPerseguindo);
}

// Fila de ataque: ainda cabe mais um atacando agora?
function haVagaDeAtaque(contexto) {
  const fila = contexto.filaDeAtaque;
  return !fila || (fila.atacando < MAXIMO_DE_MOBS_ATACANDO && fila.espera <= 0);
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

// Esperando a vez: anda de lado em volta do jogador (cada mob num sentido), chegando ou se
// afastando até "distanciaDesejada", sempre de frente para ele
function rodearOJogador(mob, contexto, segundos, distancia, distanciaDesejada) {
  const jogador = contexto.posicaoDoJogador;
  const paraForaX = (mob.x - jogador.x) / (distancia || 1);
  const paraForaZ = (mob.z - jogador.z) / (distancia || 1);
  const afastar = Math.max(-1, Math.min(1, (distanciaDesejada - distancia) * 1.5));
  const direcaoX = paraForaX * afastar - paraForaZ * mob.sentidoDoCirculo * 0.7;
  const direcaoZ = paraForaZ * afastar + paraForaX * mob.sentidoDoCirculo * 0.7;
  const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
  const passo = VELOCIDADE_RODEANDO * segundos;
  moverMob(mob, (direcaoX / tamanho) * passo, (direcaoZ / tamanho) * passo, 1, contexto);
  mob.fasePasso += passo * PASSOS_POR_METRO / mob.escala;
  virarPara(mob, -paraForaX, -paraForaZ, segundos);
  posar(mob, segundos, 0.3);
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
    const distancia = velocidade * segundos;
    moverMob(mob, (direcaoX / tamanho) * distancia, (direcaoZ / tamanho) * distancia, 1, contexto);
    mob.fasePasso += distancia * PASSOS_POR_METRO / mob.escala; // bicho grande: passada mais longa
  }
}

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
  mob.angulo += diferenca * (1 - Math.exp(-VELOCIDADE_DE_VIRAR * segundos));
  mob.modelo.rotation.y = mob.angulo;
}

// Suaviza a corrida até o valor pedido e aplica a pose
function posar(mob, segundos, corridaDesejada) {
  mob.corrida += (corridaDesejada - mob.corrida) * (1 - Math.exp(-8 * segundos));
  // Aves: as asas batem sempre (no chão, só se ela estiver caindo); a pose vai do voo ao chão
  if (mob.regras.voa) {
    // Caindo ou tentando voltar a voar (no chão): as asas batem rápido
    const estaCaindo = !mob.voando && (estaNoAr(mob.modelo.position) || mob.estado === estadoTentandoVoar);
    mob.pesoDoVoo += ((mob.voando || estaCaindo ? 1 : 0) - mob.pesoDoVoo) * (1 - Math.exp(-6 * segundos));
    mob.faseDasAsas += segundos * (estaCaindo ? 22 : 11);
    if (mob.estado !== estadoDandoRasante) mob.rasante = Math.max(0, mob.rasante - segundos * 3);
  }
  if (mob.estado !== estadoSaltando) mob.pernasEsticadas = Math.max(0, mob.pernasEsticadas - segundos * 5);
  if (mob.estado !== estadoEnrolando && mob.estado !== estadoRolando && mob.estado !== estadoArremessado && !mob.estaPego) mob.enrolado = Math.max(0, mob.enrolado - segundos * 3);
  if (mob.estado !== estadoAvisando && mob.estado !== estadoBicando && mob.estado !== estadoAvisandoORasante && !AVISOS_DOS_MOBS_NOVOS.has(mob.estado)) mob.aviso = Math.max(0, mob.aviso - segundos * 4);
  if (mob.estado !== estadoBicando && mob.estado !== estadoRecuperando && mob.estado !== estadoSoltandoBolhas) mob.bicada = Math.max(0, mob.bicada - segundos * 4);
  if (mob.estado !== estadoAvisando && mob.estado !== estadoBicando) mob.pendulo *= Math.exp(-8 * segundos);
  if (mob.estado !== estadoAvisando && mob.estado !== estadoChutando) mob.preparoDoChute = Math.max(0, mob.preparoDoChute - segundos * 4);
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
