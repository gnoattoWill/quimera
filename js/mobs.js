// Mobs pequenos (GDD 12): IA mais simples que a dos chefes, como máquina de estados
// (um estado por função). Primeiro mob: a seriema (Cerrado). Depois: o cachorro-do-mato
// (Caatinga, versão 0.20.0), com a mesma IA e números próprios (TIPOS_DE_MOB).
//
//   patrulhando ──vê o jogador──▶ perseguindo ──chegou perto──▶ avisando ──▶ bicando ──▶ recuperando
//        ▲                            │  │                                                   │
//        └────jogador fugiu longe─────┘  └─(cachorro, de longe)─▶ avisandoACorrida ▶ correndoParaMorder
//                                     ◀──────────────────────────────────────────────────────┘
//   levou golpe: não para mais (o atordoamento saiu na versão 0.20.52, decisão do dono); só dá
//   um tranco no corpo. No 3º golpe seguido contra-ataca (no chão ou no ar).
//   jogado no ar (lançador ou mergulho do jogador) ▶ noAr ▶ caiu ▶ (vida baixa? fugindo : perseguindo)
//   fugindo ──depois de tempoDaFuga──▶ perseguindo (foge uma vez só; depois luta até o fim)
//   vida zerada ▶ morrendo (cai) ▶ morto: o corpo fica no chão com a carne crua, que só sai
//   batendo nele (corpos.js). Não renasce (versão 0.20.6, decisão do dono): volta só quando o
//   jogador entra de novo no mapa.
//
// Ataques (versão 0.20.6: um a mais cada, decisão do dono):
// - seriema: bicada e CHUTE (agacha, pula e chuta com as duas patas: mais dano, mais curto);
// - cachorro-do-mato: bote e CORRIDA (de longe, corre em linha reta e morde de passagem).
// Versão 0.20.49 (decisão do dono): mais dois mobs por mapa.
// - ema (Cerrado): bicada e CORRIDA (atropela), como o cachorro;
// - teiú (Caatinga): mordida e RABADA (enrola a cauda e gira o corpo: acerta em volta toda);
// - gavião (Cerrado) e urubu (Caatinga; carcará até a 0.20.49) VOAM, alto demais para um golpe do chão: é preciso
//   pular para acertar. No ar:
//     voandoPatrulhando (círculos em volta de casa) ──vê──▶ voandoPerseguindo ──▶ avisandoORasante
//     ──▶ dandoRasante (mergulha com as garras e sobe de novo) ──▶ voandoRecuperando ──▶ voandoPerseguindo
//   O primeiro golpe que pega derruba a ave: ela cai e daí em diante luta no chão (os estados de
//   sempre, só com a bicada) até morrer.
// Com um chefe lutando com o jogador, os mobs ficam mais calmos: veem de mais perto,
// desistem antes e demoram mais entre um ataque e outro.
import { criarModeloDaSeriema, posarSeriema } from './seriema.js';
import { criarModeloDoCachorroDoMato, posarCachorroDoMato } from './cachorroDoMato.js';
import { criarModeloDaEma } from './ema.js';
import { criarModeloDoTeiu, posarTeiu } from './teiu.js';
import { criarModeloDaAveDeRapina, posarAveDeRapina } from './aveDeRapina.js';
import { manterDentroDoMapa, afastarJogadorDoInimigo } from './jogador.js';
import { lancarNoAr, estaNoAr, prenderNaPosicao, acelerarAQueda } from './terreno.js';
import { obterAlturaDoChao } from './terreno.js';
import { criarCorpo } from './corpos.js';
import { criarEstrelinhas } from './estrelinhas.js';
import { criarBrilhoDoAviso } from './brilhoDoAviso.js';

// Versão 0.20.20 (decisão do dono): todo dano de mob valia 40% do que está nas regras.
// Versão 0.20.62 (decisão do dono: os oponentes dão mais dano): o dobro, 80%
// (bicada da seriema 10 → 8, chute 16 → 13; mordida do cachorro 12 → 10)
const MULTIPLICADOR_DO_DANO_DOS_MOBS = 0.8;
// Versão 0.20.62 (decisão do dono: golpe mais telegrafado): todo aviso de ataque dura 50% a
// mais que nas regras, e o contorno fica vermelho pulsando enquanto isso (brilhoDoAviso.js)
const MULTIPLICADOR_DO_TEMPO_DE_AVISO = 1.5;

// Valores da seriema [PROPOSTA]
const REGRAS_DA_SERIEMA = {
  alturaDoNumero: 0.8, // onde aparecem o dano e o sangue (metros acima dos pés, antes do aumento)
  vidaMaxima: 400, // uns 10 golpes de facão (versão 0.20.15; antes 200)
  dano: 10,
  velocidadeAndando: 1.1,
  velocidadeCorrendo: 3.6,
  velocidadeFugindo: 4.6, // um pouco mais lenta que o jogador (5,5): dá para alcançar
  raioDaPatrulha: 2.5,
  distanciaDeVisao: 5.5,
  distanciaParaDesistir: 9,
  distanciaParaAtacar: 1.7, // para longe o bastante para ser vista na frente do jogador
  alcanceDaBicada: 1.5,
  avancoDaBicada: 0.6, // bote para a frente
  tempoDeAviso: 0.55, // dá tempo de sair do caminho
  tempoDaBicada: 0.2,
  tempoDeRecuperar: 0.8, // a hora boa para bater
  proporcaoDeVidaParaFugir: 0.35, // depois de 2 golpes ela foge
  distanciaSegura: 7,
  tempoDaFuga: 3.5, // segundos fugindo/vigiando antes de voltar a lutar
  raio: 0.35,
  // Ataque a mais (versão 0.20.6): 'chute' (seriema) ou 'corrida' (cachorro-do-mato)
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
// Cachorro-do-mato [PROPOSTA]: mais rápido e com um bote mais comprido que a bicada da seriema,
// mas avisa do mesmo jeito (abaixa a frente e mostra os dentes). Pelo grosso: resiste um pouco
// à pancada; a pele fina corta fácil.
const REGRAS_DO_CACHORRO_DO_MATO = {
  ...REGRAS_DA_SERIEMA,
  vidaMaxima: 480, // uns 12 golpes de facão (versão 0.20.15; antes 240)
  alturaDoNumero: 0.6,
  dano: 12,
  velocidadeAndando: 1.3,
  velocidadeCorrendo: 4.2,
  velocidadeFugindo: 5.0,
  distanciaDeVisao: 6.5,
  distanciaParaAtacar: 2.0,
  alcanceDaBicada: 1.6,
  avancoDaBicada: 1.1, // o bote: pula para a frente
  tempoDeAviso: 0.5,
  tempoDaBicada: 0.24,
  tempoDeRecuperar: 0.7,
  raio: 0.4,
  ataqueExtra: 'corrida',
  chanceDoAtaqueExtra: 0.4, // por segundo, na distância certa
  recargaDoAtaqueExtra: 5,
  multiplicadorDoDanoDoExtra: 1.3,
  tempoDeAvisoDoExtra: 0.65,
  distanciaMinimaDaCorrida: 3.5,
  distanciaMaximaDaCorrida: 7,
  velocidadeDaCorrida: 8,
  tempoMaximoDaCorrida: 1.1,
  alcanceDaMordidaNaCorrida: 1.0,
  carnesNoCorpo: [1, 2], // mínimo e máximo de carne crua no corpo
};
// Ema [PROPOSTA] (versão 0.20.49): grande, com bicada comprida e a corrida que atropela
const REGRAS_DA_EMA = {
  ...REGRAS_DO_CACHORRO_DO_MATO,
  vidaMaxima: 560, // uns 14 golpes de facão
  alturaDoNumero: 1.1,
  dano: 12,
  velocidadeAndando: 1.2,
  velocidadeCorrendo: 4.0,
  velocidadeFugindo: 5.0,
  distanciaDeVisao: 6,
  distanciaParaAtacar: 2.1,
  alcanceDaBicada: 1.9,
  avancoDaBicada: 0.7,
  tempoDeAviso: 0.6,
  tempoDaBicada: 0.22,
  tempoDeRecuperar: 0.8,
  raio: 0.45,
  multiplicadorDoDanoDoExtra: 1.4,
  tempoDeAvisoDoExtra: 0.7,
  distanciaMaximaDaCorrida: 8,
  velocidadeDaCorrida: 9,
  tempoMaximoDaCorrida: 1.2,
  alcanceDaMordidaNaCorrida: 1.1,
  carnesNoCorpo: [2, 3],
};
// Teiú [PROPOSTA] (versão 0.20.49): lagarto lento, mordida curta e a rabada que pega em volta
const REGRAS_DO_TEIU = {
  ...REGRAS_DA_SERIEMA,
  vidaMaxima: 520, // uns 13 golpes
  alturaDoNumero: 0.35,
  dano: 12,
  velocidadeAndando: 0.9,
  velocidadeCorrendo: 3.4,
  velocidadeFugindo: 4.4,
  distanciaParaAtacar: 1.6,
  alcanceDaBicada: 1.5,
  avancoDaBicada: 0.5,
  tempoDeAviso: 0.5,
  tempoDeRecuperar: 0.9,
  raio: 0.45,
  ataqueExtra: 'rabada',
  chanceDoAtaqueExtra: 0.4,
  recargaDoAtaqueExtra: 4,
  multiplicadorDoDanoDoExtra: 1.5,
  tempoDeAvisoDoExtra: 0.55,
  tempoDaRabada: 0.45,
  alcanceDaRabada: 2.0,
};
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
  velocidadeFugindo: 3.6,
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
  recargaDoRasante: 1.5,
  carnesNoCorpo: [1, 2],
};
// Urubu-de-cabeça-vermelha [PROPOSTA] (versão 0.20.50, no lugar do carcará): plana mais, voa
// um pouco mais devagar, mais vida e o rasante pesado
const REGRAS_DO_URUBU = {
  ...REGRAS_DO_GAVIAO,
  vidaMaxima: 360,
  dano: 11,
  velocidadeCorrendo: 2.6,
  velocidadeVoando: 3.4,
  velocidadeDoRasante: 8,
  tempoDeAvisoDoRasante: 0.7,
  recargaDoRasante: 1.4,
};
// Com um chefe lutando com o jogador (versão 0.20.6, decisão do dono)
const MULTIPLICADOR_DA_VISAO_COM_CHEFE = 0.5;
const MULTIPLICADOR_PARA_DESISTIR_COM_CHEFE = 0.6;
const MULTIPLICADOR_DO_DESCANSO_COM_CHEFE = 2.5; // tempo parado depois de cada ataque
const CHANCE_DO_EXTRA_COM_CHEFE = 0.3; // o ataque a mais sai bem menos

// Versão 0.20.50 (decisão do dono): todos os mobs com o DOBRO do tamanho e o TRIPLO da vida.
// O corpo (raio) e o alcance dos ataques crescem junto com o tamanho.
export const ESCALA_DOS_MOBS = 2 / 1.5; // versão 0.20.51: 1,5 vez menor que na 0.20.50 (era 2)
const MULTIPLICADOR_DA_VIDA_DOS_MOBS = 3;
const MEDIDAS_QUE_CRESCEM = [
  'raio', 'distanciaParaAtacar', 'alcanceDaBicada', 'avancoDaBicada', 'alcanceDoChute', 'avancoDoChute',
  'alcanceDaMordidaNaCorrida', 'alcanceDaRabada', 'alcanceDoRasante', 'alturaDoNumero',
];
function aumentarRegras(regras) {
  const aumentadas = { ...regras, vidaMaxima: regras.vidaMaxima * MULTIPLICADOR_DA_VIDA_DOS_MOBS };
  for (const nome of MEDIDAS_QUE_CRESCEM) if (nome in regras) aumentadas[nome] = regras[nome] * ESCALA_DOS_MOBS;
  return aumentadas;
}

// Contra-ataque (versão 0.20.50, decisão do dono): levou GOLPES_PARA_O_CONTRA_ATAQUE seguidos
// (com menos de JANELA_DOS_GOLPES_SEGUIDOS entre um e outro): ataca na hora, com um aviso bem
// curto. Desde a versão 0.20.52 (decisão do dono) também no ar, jogado pelo lançador. Golpe
// nenhum para o mob (o atordoamento saiu): só o tranco no corpo (DURACAO_DO_TRANCO).
const GOLPES_PARA_O_CONTRA_ATAQUE = 3;
const JANELA_DOS_GOLPES_SEGUIDOS = 1.5; // segundos
const PROPORCAO_DO_AVISO_NO_CONTRA_ATAQUE = 0.4;
const DURACAO_DO_TRANCO = 0.3; // segundos: o corpo encolhe e estica quando apanha

// Mergulho do jogador (versão 0.20.52, decisão do dono): o mob da frente desce rápido e, ao bater
// no chão, leva o dano da batida e quica um pouco (dá para emendar outro golpe ou o lançador)
const VELOCIDADE_DO_QUIQUE_NO_CHAO = 5.5;
const TREMOR_DO_QUIQUE_NO_CHAO = 0.15;

// Cada tipo de mob: os números, o modelo e a pose (a IA é a mesma para todos)
export const TIPOS_DE_MOB = {
  seriema: { regras: aumentarRegras(REGRAS_DA_SERIEMA), criarModelo: criarModeloDaSeriema, posar: posarSeriema },
  cachorroDoMato: { regras: aumentarRegras(REGRAS_DO_CACHORRO_DO_MATO), criarModelo: criarModeloDoCachorroDoMato, posar: posarCachorroDoMato },
  ema: { regras: aumentarRegras(REGRAS_DA_EMA), criarModelo: criarModeloDaEma, posar: posarSeriema },
  teiu: { regras: aumentarRegras(REGRAS_DO_TEIU), criarModelo: criarModeloDoTeiu, posar: posarTeiu },
  gaviao: { regras: aumentarRegras(REGRAS_DO_GAVIAO), criarModelo: (opcoes) => criarModeloDaAveDeRapina('gaviao', opcoes), posar: posarAveDeRapina },
  urubu: { regras: aumentarRegras(REGRAS_DO_URUBU), criarModelo: (opcoes) => criarModeloDaAveDeRapina('urubu', opcoes), posar: posarAveDeRapina },
};

// Estados das aves no ar (preenchido junto com as funções deles, mais abaixo)
const ESTADOS_DO_VOO = new Set();
// Estados em que o mob já está atacando: o contra-ataque não recomeça o ataque (preenchido abaixo)
const ESTADOS_DE_ATAQUE = new Set();
const ANGULO_DA_BICADA = 0.8; // radianos para cada lado da frente
const VELOCIDADE_DE_VIRAR = 8;
const PASSOS_POR_METRO = 4.5; // quanto a fase do passo anda por metro percorrido
const DURACAO_DO_TOMBO = 0.35;
const TEMPO_CAIDA_NO_CHAO = 1.0;
// Atordoamento (versão 0.20.59, decisão do dono): lançador e pancada do mergulho atordoam.
// Parado, sem atacar, com as estrelinhas girando. O tempo só conta com os pés no chão.
const DURACAO_DO_ATORDOAMENTO_DO_MOB = 2;
const ESPERA_DO_RASANTE_AO_APARECER = 2.5; // arcade: a ave nasce sem mergulhar logo
const ESPERA_DA_CORRIDA_AO_APARECER = 3; // arcade: o cachorro nasce sem a corrida de longe logo
const DISTANCIA_MINIMA_DO_JOGADOR = 0.4; // além do raio do mob: ele não entra dentro do jogador
const ALTURA_PARA_SE_EMPURRAR = 1.2; // metros: mais que isso de diferença, um passa por baixo do outro

// posicoes: [[x, z, y], ...] onde cada mob mora (y: altura do chão dela; sem y, o chão do andar 0). opcoes: as mesmas do mapa (curvatura).
// quantidadeGuardada: mobs a mais, escondidos, para os chefes invocarem (etapa 11).
// tipoDoMob: 'seriema' ou 'cachorroDoMato' (TIPOS_DE_MOB).
// outrosMobs (versão 0.20.49): os outros mobs do bioma, [{ tipoDoMob, posicoes }] (não são invocados).
export function criarMobsDoMapa(cena, posicoes, opcoes, quantidadeGuardada = 0, tipoDoMob = 'seriema', outrosMobs = []) {
  const idDoTipo = TIPOS_DE_MOB[tipoDoMob] ? tipoDoMob : 'seriema';
  const mobs = posicoes.map(([x, z, y]) => criarMob(idDoTipo, x, z, y, opcoes));
  for (const grupo of outrosMobs) {
    if (!TIPOS_DE_MOB[grupo.tipoDoMob]) continue;
    for (const [x, z, y] of grupo.posicoes) mobs.push(criarMob(grupo.tipoDoMob, x, z, y, opcoes));
  }
  for (let i = 0; i < quantidadeGuardada; i++) {
    const mob = criarMob(idDoTipo, 0, 0, undefined, opcoes);
    mob.reaparece = false;
    guardarMob(mob);
    mobs.push(mob);
  }
  for (const mob of mobs) cena.add(mob.modelo);

  // contexto: { posicaoDoJogador, limiteDoMapa, obstaculos, ferirJogador(dano, x, z, tremor, y),
  //   chefeEstaLutando (um chefe está brigando com o jogador: mobs mais calmos) }
  function atualizar(segundosDesdeUltimoQuadro, contexto) {
    for (const mob of mobs) {
      mob.tempoDesdeOUltimoGolpe += segundosDesdeUltimoQuadro;
      // Ave derrubada não volta a voar: os estados do ar passam para os do chão
      if (!mob.voando && ESTADOS_DO_VOO.has(mob.estado)) mudarDeEstado(mob, estadoPerseguindo);
      mob.tempoNoEstado += segundosDesdeUltimoQuadro;
      mob.recargaDoExtra = Math.max(0, mob.recargaDoExtra - segundosDesdeUltimoQuadro);
      if (mob.tempoAtordoado > 0 && !estaNoAr(mob.modelo.position)) mob.tempoAtordoado -= segundosDesdeUltimoQuadro;
      mob.estado(mob, contexto, segundosDesdeUltimoQuadro);
      // Quem está no ar sobe e cai mesmo se o estado não andar (versão 0.20.53). Chamar de
      // novo no mesmo quadro não dobra a gravidade: o tempo vem do último registro.
      // Na pausa de impacto (segundos = 0) fica parado, igual ao jogador.
      if (segundosDesdeUltimoQuadro > 0 && !mob.voando && estaNoAr(mob.modelo.position)) moverMob(mob, 0, 0, 0, contexto);
      verificarBatidaNoChao(mob, contexto);
      mostrarTranco(mob, segundosDesdeUltimoQuadro);
      mob.corpo.atualizar(segundosDesdeUltimoQuadro);
      mob.estrelinhas.atualizar(segundosDesdeUltimoQuadro, mob.tempoAtordoado > 0 && mob.podeSerAcertado && mob.modelo.visible);
      mob.brilhoDoAviso.mostrar(ESTADOS_DE_AVISO.has(mob.estado) && mob.vida > 0);
    }
    separarMobs(mobs, contexto);
  }

  // Um chefe chama um mob guardado para o lugar (x, z). Devolve false se não houver nenhum livre.
  // Só os extras (reaparece = false): no arcade os mobs do mapa também ficam guardados, esperando as ondas
  function invocarMob(x, z, y = 0) {
    const mob = mobs.find((mobDaLista) => mobDaLista.estado === estadoGuardado && !mobDaLista.reaparece);
    if (!mob) return false;
    colocarMobEmCasa(mob, x, z, y);
    mudarDeEstado(mob, estadoPerseguindo);
    return true;
  }

  // Volta tudo ao começo (ao entrar de novo no mapa): os mortos levantam
  function reiniciar() {
    for (const mob of mobs) {
      mob.corpo.esvaziar();
      mob.atrasoDoAtaque = 0;
      if (mob.reaparece) {
        colocarMobEmCasa(mob, mob.casaDoMapa.x, mob.casaDoMapa.z, mob.casaDoMapa.y);
        mudarDeEstado(mob, mob.regras.voa ? estadoVoandoPatrulhando : estadoPatrulhando);
      } else {
        guardarMob(mob);
      }
    }
  }

  // Arcade (versão 0.20.58): todos os mobs do mapa somem; as ondas chamam um por um
  function guardarTodos() {
    for (const mob of mobs) {
      mob.corpo.esvaziar();
      guardarMob(mob);
    }
  }

  // Arcade: traz um mob guardado para (x, z). Ele fica "tempoParado" segundos olhando para o
  // jogador antes de ir atrás dele; perto, espera "atrasoDoAtaque" segundos antes de cada ataque.
  // Morto, deixa o corpo com carne, trancado até a onda acabar (versão 0.20.60).
  function chamarMob(mob, x, z, y = 0, tempoParado = 0, atrasoDoAtaque = 0) {
    colocarMobEmCasa(mob, x, z, y);
    mob.corpo.esvaziar();
    mob.corpo.trancar(); // o corpo só abre quando a onda acabar (a tela destranca)
    mob.atrasoDoAtaque = atrasoDoAtaque;
    mob.tempoParaAparecer = tempoParado;
    mob.recargaDoRasante = ESPERA_DO_RASANTE_AO_APARECER;
    mob.recargaDoExtra = ESPERA_DA_CORRIDA_AO_APARECER;
    mudarDeEstado(mob, estadoAparecendo);
  }

  const estaGuardado = (mob) => mob.estado === estadoGuardado;

  return { mobs, atualizar, invocarMob, reiniciar, guardarTodos, chamarMob, estaGuardado };
}

function criarMob(idDoTipo, x, z, y, opcoes) {
  const tipo = TIPOS_DE_MOB[idDoTipo];
  const { modelo, partes } = tipo.criarModelo(opcoes);
  const regras = tipo.regras;
  modelo.position.set(x, y ?? obterAlturaDoChao(x, z), z);
  modelo.scale.setScalar(ESCALA_DOS_MOBS);
  const mob = {
    idDoTipo, // 'seriema', 'ema', 'gaviao'... (a caçada conta só os do tipo pedido)
    modelo,
    escala: ESCALA_DOS_MOBS,
    golpesSeguidos: 0, // para o contra-ataque
    tempoDesdeOUltimoGolpe: 99,
    estaContraAtacando: false,
    tranco: 0, // 1 logo depois de apanhar; volta a 0 em DURACAO_DO_TRANCO
    danoAoBaterNoChao: 0, // > 0: foi jogado para baixo pelo mergulho e ainda não bateu no chão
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
    empurraoX: 0,
    empurraoZ: 0,
    podeSerAcertado: true,
    jaFugiu: false, // foge uma vez só por vida
    ataqueAtual: 'bicada', // 'bicada' ou o ataque extra ('chute')
    chute: 0, // pose do chute (0 a 1)
    preparoDoChute: 0,
    recargaDoExtra: 0,
    direcaoDaCorridaX: 0,
    direcaoDaCorridaZ: 1,
    rabada: 0, // pose da rabada do teiú (0 a 1)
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
    corpo: null, // corpo no chão depois de morrer (corpos.js)
    reaparece: true, // false: mob invocado, que fica guardado depois de morrer
    aoLevarGolpe: null, // a tela coloca aqui o que fazer (mostrar o número do dano)
    aoMorrer: null, // a tela coloca aqui o que fazer quando ele morre (contar na caçada)
    tempoParaAparecer: 0, // arcade: segundos parado depois de aparecer
    atrasoDoAtaque: 0, // arcade: segundos perto do jogador antes de cada ataque
    tempoPerto: 0,
    tempoAtordoado: 0, // > 0: atordoado (estrelinhas); conta só no chão
    estrelinhas: null,
    brilhoDoAviso: null, // contorno vermelho enquanto prepara um golpe (versão 0.20.62)

    // Ataque forte do jogador (lançador, pancada do mergulho): fica atordoado. No ar, quando cair.
    atordoar() {
      if (!mob.podeSerAcertado || mob.vida <= 0 || mob.estaContraAtacando) return;
      mob.tempoAtordoado = DURACAO_DO_ATORDOAMENTO_DO_MOB;
      if (mob.voando) derrubarAve(mob);
      if (!estaNoAr(mob.modelo.position)) mudarDeEstado(mob, estadoAtordoado);
    },


    // Golpe num mob que está no ar: quica e continua lá em cima (o pesado não lança mais
    // ninguém desde a versão 0.20.15).
    lancarParaCima(velocidade) {
      if (!mob.podeSerAcertado) return;
      lancarNoAr(mob.modelo.position, velocidade);
      // Lançado, sobe junto com o jogador (versão 0.20.53): o ataque comum é cortado; só o
      // contra-ataque continua
      if (!mob.estaContraAtacando && mob.vida > 0) mudarDeEstado(mob, estadoNoAr);
    },
    // Mergulho do jogador (versão 0.20.52): desce rápido; ao bater no chão leva danoAoBater e quica
    jogarParaBaixo(velocidade, danoAoBater) {
      if (!mob.podeSerAcertado || mob.vida <= 0) return;
      if (mob.voando) derrubarAve(mob);
      mob.danoAoBaterNoChao = danoAoBater;
      acelerarAQueda(mob.modelo.position, velocidade);
      if (!mob.estaContraAtacando && !ESTADOS_DE_ATAQUE.has(mob.estado)) mudarDeEstado(mob, estadoNoAr);
    },
    foiJogadoParaBaixo() {
      return mob.danoAoBaterNoChao > 0;
    },
    estaNoAr() {
      return estaNoAr(mob.modelo.position);
    },

    // Chamado pelo combate (mesma forma dos bonecos). Sem tipos de dano nem fraquezas
    // (versão 0.20.21, decisão do dono): todo golpe tira o dano normal.
    receberGolpe(dano) {
      if (!mob.podeSerAcertado) return;
      const danoReal = Math.round(dano);
      mob.vida -= danoReal;
      // Ave voando: o golpe derruba (cai com a gravidade e daí em diante luta no chão)
      if (mob.voando) derrubarAve(mob);
      // Sem recuo (versão 0.20.15, decisão do dono): o golpe não empurra o mob
      mob.aoLevarGolpe?.(danoReal, mob);
      if (mob.vida <= 0) {
        mudarDeEstado(mob, estadoMorrendo);
        return;
      }
      // Sem atordoamento (versão 0.20.52): só o tranco no corpo; o mob continua o que fazia
      mob.tranco = 1;
      if (mob.estaContraAtacando) return;
      mob.golpesSeguidos = mob.tempoDesdeOUltimoGolpe <= JANELA_DOS_GOLPES_SEGUIDOS ? mob.golpesSeguidos + 1 : 1;
      mob.tempoDesdeOUltimoGolpe = 0;
      // No 3º golpe seguido contra-ataca, no chão ou no ar (versão 0.20.52), se já não estiver atacando
      if (mob.golpesSeguidos >= GOLPES_PARA_O_CONTRA_ATAQUE && !mob.voando && !ESTADOS_DE_ATAQUE.has(mob.estado) && mob.tempoAtordoado <= 0) {
        comecarContraAtaque(mob);
      }
    },

  };
  mob.modelo.rotation.y = mob.angulo;
  mob.corpo = criarCorpo(modelo, regras.raio + 0.2, 0.5);
  // Estrelinhas onde aparece o número do dano (logo acima da cabeça)
  mob.estrelinhas = criarEstrelinhas(modelo, (regras.alturaDoNumero + 0.15) / ESCALA_DOS_MOBS, ESCALA_DOS_MOBS);
  mob.brilhoDoAviso = criarBrilhoDoAviso(modelo);
  if (mob.voando) {
    mob.estado = estadoVoandoPatrulhando;
    subirParaOVoo(mob);
  }
  return mob;
}

// Com um chefe brigando com o jogador, os mobs ficam mais calmos
function medirVisao(mob, contexto) {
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
  if (distancia > regras.distanciaParaDesistir * (calmo ? MULTIPLICADOR_PARA_DESISTIR_COM_CHEFE : 1)) {
    mudarDeEstado(mob, estadoPatrulhando);
    return;
  }
  const chanceDoExtra = regras.chanceDoAtaqueExtra * (calmo ? CHANCE_DO_EXTRA_COM_CHEFE : 1);
  // Cachorro: de longe, às vezes corre para morder de passagem
  if (regras.ataqueExtra === 'corrida' && mob.recargaDoExtra <= 0
    && distancia > regras.distanciaMinimaDaCorrida && distancia < regras.distanciaMaximaDaCorrida
    && Math.random() < chanceDoExtra * segundos) {
    mob.recargaDoExtra = regras.recargaDoAtaqueExtra;
    mudarDeEstado(mob, estadoAvisandoACorrida);
    return;
  }
  if (distancia < regras.distanciaParaAtacar) {
    // Arcade: perto, ainda espera um pouco antes de cada ataque (olhando para o jogador)
    mob.tempoPerto += segundos;
    if (mob.tempoPerto < mob.atrasoDoAtaque) {
      virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos);
      posar(mob, segundos, 0);
      return;
    }
    mob.tempoPerto = 0;
    // Seriema: às vezes o chute no lugar da bicada; teiú: a rabada
    const temExtraDePerto = regras.ataqueExtra === 'chute' || regras.ataqueExtra === 'rabada';
    const vaiChutar = temExtraDePerto && mob.recargaDoExtra <= 0 && Math.random() < chanceDoExtra;
    mob.ataqueAtual = vaiChutar ? regras.ataqueExtra : 'bicada';
    if (vaiChutar) mob.recargaDoExtra = regras.recargaDoAtaqueExtra;
    mudarDeEstado(mob, estadoAvisando);
    return;
  }
  mob.tempoPerto = 0;
  andar(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, regras.velocidadeCorrendo, segundos, contexto);
  posar(mob, segundos, 1);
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
  mob.rabada = 0;
  posar(mob, segundos, 0);
  if (mob.tempoAtordoado <= 0) {
    mob.tempoAtordoado = 0;
    mudarDeEstado(mob, deveFugir(mob) ? estadoFugindo : estadoPerseguindo);
  }
}

// Para, mira no jogador, puxa o pescoço para trás e eriça o topete (o aviso do ataque)
// No chute, agacha com as patas dobradas (o aviso é mais longo)
function estadoAvisando(mob, contexto, segundos) {
  // No contra-ataque vira bem mais rápido (o aviso é curto)
  virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos * (mob.estaContraAtacando ? 4 : 1));
  andar(mob, 0, 0, 0, segundos, contexto);
  const ehChute = mob.ataqueAtual === 'chute' || mob.ataqueAtual === 'rabada';
  const tempoDeAviso = (ehChute ? mob.regras.tempoDeAvisoDoExtra : mob.regras.tempoDeAviso)
    * MULTIPLICADOR_DO_TEMPO_DE_AVISO * (mob.estaContraAtacando ? PROPORCAO_DO_AVISO_NO_CONTRA_ATAQUE : 1);
  const proporcao = Math.min(mob.tempoNoEstado / tempoDeAviso, 1);
  if (ehChute) mob.preparoDoChute = proporcao;
  else mob.aviso = proporcao;
  // Treme um pouco no fim do aviso
  mob.modelo.position.x = mob.x + (proporcao > 0.7 ? Math.sin(mob.tempoNoEstado * 90) * 0.02 : 0);
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, mob.ataqueAtual === 'rabada' ? estadoDandoRabada : ehChute ? estadoChutando : estadoBicando);
}

// Rabada do teiú (versão 0.20.49): solta a cauda enrolada e gira o corpo uma volta inteira;
// acerta quem estiver em volta (qualquer lado), uma vez
function estadoDandoRabada(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDaRabada, 1);
  const giro = 1 - (1 - proporcao) * (1 - proporcao); // rápido no começo, freando no fim
  mob.modelo.rotation.y = mob.angulo + giro * Math.PI * 2;
  mob.preparoDoChute = 0;
  mob.rabada = Math.sin(proporcao * Math.PI);
  andar(mob, 0, 0, 0, segundos, contexto);
  if (!mob.jaBicou && proporcao >= 0.35) {
    mob.jaBicou = true;
    if (medirDistanciaAteOJogador(mob, contexto) < regras.alcanceDaRabada) {
      contexto.ferirJogador(Math.round(regras.dano * regras.multiplicadorDoDanoDoExtra * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.12, mob.modelo.position.y);
    }
  }
  posar(mob, segundos, 0);
  if (proporcao >= 1) {
    mob.modelo.rotation.y = mob.angulo;
    mudarDeEstado(mob, estadoRecuperando);
  }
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
  if (distancia > regras.distanciaParaDesistir * (calmo ? MULTIPLICADOR_PARA_DESISTIR_COM_CHEFE : 1)) {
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
  if (mob.recargaDoRasante <= 0 && Math.abs(distancia - regras.distanciaDoRasante) < 1.5) {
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
    contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.1, jogador.y);
  }
  mob.fasePasso += segundos * 4;
  posar(mob, segundos, 0);
  if (percorrido >= distanciaTotal) mudarDeEstado(mob, estadoVoandoRecuperando);
}

// Depois do mergulho, bate as asas no lugar subindo de volta: a hora boa de pular e bater
function estadoVoandoRecuperando(mob, contexto, segundos) {
  voarAte(mob, mob.x, mob.z, 0, mob.regras.alturaDoVoo, segundos, contexto);
  mob.rasante = Math.max(0, mob.rasante - segundos * 3);
  posar(mob, segundos, 0);
  if (mob.tempoNoEstado >= mob.regras.tempoDeRecuperarNoAr) mudarDeEstado(mob, estadoVoandoPerseguindo);
}
for (const estado of [estadoVoandoPatrulhando, estadoVoandoPerseguindo, estadoAvisandoORasante, estadoDandoRasante, estadoVoandoRecuperando]) ESTADOS_DO_VOO.add(estado);
for (const estado of [estadoAvisando, estadoBicando, estadoChutando, estadoDandoRabada, estadoAvisandoACorrida, estadoCorrendoParaMorder]) ESTADOS_DE_ATAQUE.add(estado);
// Preparando um golpe: o contorno fica vermelho (versão 0.20.62)
const ESTADOS_DE_AVISO = new Set([estadoAvisando, estadoAvisandoORasante, estadoAvisandoACorrida]);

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
      contexto.ferirJogador(Math.round(regras.dano * regras.multiplicadorDoDanoDoExtra * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.1, mob.modelo.position.y);
    }
  }
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, estadoRecuperando);
}

// Corrida do cachorro: abaixa a frente e raspa as patas (o aviso), mirando no jogador
function estadoAvisandoACorrida(mob, contexto, segundos) {
  virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos * 2);
  andar(mob, 0, 0, 0, segundos, contexto);
  mob.aviso = Math.min(mob.tempoNoEstado / (mob.regras.tempoDeAvisoDoExtra * MULTIPLICADOR_DO_TEMPO_DE_AVISO), 1);
  mob.fasePasso += segundos * 12; // raspa as patas no lugar
  posar(mob, segundos, 0.2);
  if (mob.aviso >= 1) {
    mob.direcaoDaCorridaX = Math.sin(mob.angulo);
    mob.direcaoDaCorridaZ = Math.cos(mob.angulo);
    mudarDeEstado(mob, estadoCorrendoParaMorder);
  }
}

// Corre em linha reta (dá para sair do caminho) e morde quem passar perto, uma vez
function estadoCorrendoParaMorder(mob, contexto, segundos) {
  const regras = mob.regras;
  const xAntes = mob.x;
  const zAntes = mob.z;
  const distancia = regras.velocidadeDaCorrida * segundos;
  moverMob(mob, mob.direcaoDaCorridaX * distancia, mob.direcaoDaCorridaZ * distancia, 1, contexto);
  mob.fasePasso += distancia * PASSOS_POR_METRO / mob.escala; // bicho grande: passada mais longa
  mob.aviso = 0;
  const pertoDoJogador = medirDistanciaAteOJogador(mob, contexto) < regras.alcanceDaMordidaNaCorrida + regras.raio;
  mob.bicada = pertoDoJogador || mob.jaBicou ? Math.min(1, mob.bicada + segundos * 8) : 0;
  if (!mob.jaBicou && pertoDoJogador) {
    mob.jaBicou = true;
    contexto.ferirJogador(Math.round(regras.dano * regras.multiplicadorDoDanoDoExtra * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, 0.12, mob.modelo.position.y);
  }
  posar(mob, segundos, 1);
  const bateu = segundos > 0 && Math.hypot(mob.x - xAntes, mob.z - zAntes) < distancia * 0.3;
  if (bateu || mob.tempoNoEstado >= regras.tempoMaximoDaCorrida) mudarDeEstado(mob, estadoRecuperando);
}

function estaNaFrenteDoMob(mob, contexto, alcance) {
  const distanciaX = contexto.posicaoDoJogador.x - mob.x;
  const distanciaZ = contexto.posicaoDoJogador.z - mob.z;
  const distancia = Math.hypot(distanciaX, distanciaZ);
  const cossenoDoAngulo = (distanciaX * Math.sin(mob.angulo) + distanciaZ * Math.cos(mob.angulo)) / (distancia || 1);
  return distancia < alcance && cossenoDoAngulo > Math.cos(ANGULO_DA_BICADA);
}

// Bicada: o corpo avança um pouco e o pescoço é lançado para a frente
function estadoBicando(mob, contexto, segundos) {
  const regras = mob.regras;
  const proporcao = Math.min(mob.tempoNoEstado / regras.tempoDaBicada, 1);
  mob.aviso = 1 - proporcao;
  mob.bicada = Math.sin(proporcao * Math.PI * 0.5);
  const frenteX = Math.sin(mob.angulo);
  const frenteZ = Math.cos(mob.angulo);
  moverMob(mob, frenteX, frenteZ, (regras.avancoDaBicada / regras.tempoDaBicada) * segundos, contexto);
  if (!mob.jaBicou && proporcao >= 0.6) {
    mob.jaBicou = true;
    const distanciaX = contexto.posicaoDoJogador.x - mob.x;
    const distanciaZ = contexto.posicaoDoJogador.z - mob.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    const cossenoDoAngulo = (distanciaX * frenteX + distanciaZ * frenteZ) / (distancia || 1);
    if (distancia < regras.alcanceDaBicada && cossenoDoAngulo > Math.cos(ANGULO_DA_BICADA)) {
      contexto.ferirJogador(Math.round(regras.dano * MULTIPLICADOR_DO_DANO_DOS_MOBS), mob.x, mob.z, undefined, mob.modelo.position.y);
    }
  }
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, estadoRecuperando);
}

// Depois de bicar, fica parada um tempo, de bico baixo: a hora boa para bater
function estadoRecuperando(mob, contexto, segundos) {
  mob.estaContraAtacando = false;
  mob.golpesSeguidos = 0;
  const tempoDeRecuperar = mob.regras.tempoDeRecuperar * (contexto.chefeEstaLutando ? MULTIPLICADOR_DO_DESCANSO_COM_CHEFE : 1);
  const proporcao = Math.min(mob.tempoNoEstado / tempoDeRecuperar, 1);
  mob.chute = Math.max(0, mob.chute - segundos * 4);
  mob.bicada = 1 - proporcao;
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, deveFugir(mob) ? estadoFugindo : estadoPerseguindo);
}

// Jogado no ar (lançador ou mergulho do jogador; versão 0.20.52, no lugar do atordoamento): voa
// sem andar nem atacar até cair. No 3º golpe seguido no ar, contra-ataca ali mesmo (receberGolpe).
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
    else mudarDeEstado(mob, deveFugir(mob) ? estadoFugindo : estadoPerseguindo);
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

// Jogado para baixo pelo mergulho: ao bater no chão, poeira, tremor, o dano da batida e um quique
function verificarBatidaNoChao(mob, contexto) {
  if (mob.danoAoBaterNoChao <= 0 || estaNoAr(mob.modelo.position)) return;
  const dano = mob.danoAoBaterNoChao;
  mob.danoAoBaterNoChao = 0;
  if (!mob.podeSerAcertado || mob.vida <= 0) return;
  const posicao = mob.modelo.position;
  contexto.mostrarImpactoNoChao?.(posicao.x, posicao.y, posicao.z);
  contexto.tremerCamera?.(TREMOR_DO_QUIQUE_NO_CHAO);
  mob.vida -= dano;
  mob.tranco = 1;
  mob.aoLevarGolpe?.(dano, mob);
  if (mob.vida <= 0) {
    mudarDeEstado(mob, estadoMorrendo);
    return;
  }
  lancarNoAr(posicao, VELOCIDADE_DO_QUIQUE_NO_CHAO);
  if (!mob.estaContraAtacando && !ESTADOS_DE_ATAQUE.has(mob.estado)) mudarDeEstado(mob, estadoNoAr);
}

// Com pouca vida: corre para longe do jogador; longe o bastante, fica parada vigiando
function estadoFugindo(mob, contexto, segundos) {
  // Depois de um tempinho, perde o medo e volta a lutar (e não foge de novo)
  if (mob.tempoNoEstado >= mob.regras.tempoDaFuga) {
    mob.jaFugiu = true;
    mudarDeEstado(mob, estadoPerseguindo);
    return;
  }
  const distanciaX = mob.x - contexto.posicaoDoJogador.x;
  const distanciaZ = mob.z - contexto.posicaoDoJogador.z;
  if (Math.hypot(distanciaX, distanciaZ) < mob.regras.distanciaSegura) {
    andar(mob, distanciaX, distanciaZ, mob.regras.velocidadeFugindo, segundos, contexto);
    posar(mob, segundos, 1);
  } else {
    virarPara(mob, -distanciaX, -distanciaZ, segundos);
    andar(mob, 0, 0, 0, segundos, contexto);
    posar(mob, segundos, 0);
  }
}

// Cai de lado e fica no chão; o corpo guarda a carne crua (sai batendo nele)
function estadoMorrendo(mob, contexto, segundos) {
  if (mob.podeSerAcertado) {
    mob.podeSerAcertado = false;
    mob.aviso = 0;
    mob.bicada = 0;
    mob.chute = 0;
    mob.preparoDoChute = 0;
    mob.modelo.scale.setScalar(mob.escala);
    mob.aoMorrer?.(mob);
  }
  const amortecimento = Math.exp(-8 * segundos);
  mob.empurraoX *= amortecimento;
  mob.empurraoZ *= amortecimento;
  moverMob(mob, mob.empurraoX, mob.empurraoZ, segundos, contexto);
  const tombo = Math.min(mob.tempoNoEstado / DURACAO_DO_TOMBO, 1);
  mob.modelo.rotation.z = tombo * tombo * 1.5;
  // Morreu no ar: cai tombada até o chão (o tempo caída no chão só conta depois)
  if (estaNoAr(mob.modelo.position)) {
    mob.tempoNoEstado = Math.min(mob.tempoNoEstado, DURACAO_DO_TOMBO);
    return;
  }
  mob.modelo.position.y = obterAlturaDoChao(mob.x, mob.z, mob.alturaDaQueda ??= mob.modelo.position.y) - 0.15 * tombo;
  if (mob.tempoNoEstado >= DURACAO_DO_TOMBO + TEMPO_CAIDA_NO_CHAO) {
    if (!mob.reaparece) {
      guardarMob(mob); // invocado por chefe: some
      return;
    }
    const [minimo, maximo] = mob.regras.carnesNoCorpo || [1, 1];
    const quantidade = minimo + Math.floor(Math.random() * (maximo - minimo + 1));
    mob.corpo.encher(Array(quantidade).fill('carne'), mob.x, mob.z);
    mudarDeEstado(mob, estadoMorto);
  }
}

// Corpo caído no chão até o jogador sair do mapa (não renasce)
function estadoMorto() {}

// Mob guardado (escondido) esperando um chefe invocar
function estadoGuardado() {}

// ---------- Ajudantes ----------

function guardarMob(mob) {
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
  mob.modelo.rotation.z = 0;
  mob.modelo.scale.setScalar(mob.escala);
  mob.modelo.visible = true;
  mob.vida = mob.regras.vidaMaxima;
  mob.podeSerAcertado = true;
  mob.jaFugiu = false;
  mob.destino = null;
  mob.empurraoX = 0;
  mob.empurraoZ = 0;
  mob.chute = 0;
  mob.preparoDoChute = 0;
  mob.recargaDoExtra = 0;
  mob.rabada = 0;
  mob.golpesSeguidos = 0;
  mob.estaContraAtacando = false;
  mob.tranco = 0;
  mob.danoAoBaterNoChao = 0;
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

// Contra-ataque: vira para o jogador e ataca com o aviso curto. O teiú contra-ataca com a
// rabada (pega em volta toda); os outros, com o ataque de perto.
function comecarContraAtaque(mob) {
  mob.estaContraAtacando = true;
  mob.golpesSeguidos = 0;
  mob.modelo.scale.setScalar(mob.escala);
  mob.ataqueAtual = mob.regras.ataqueExtra === 'rabada' ? 'rabada' : 'bicada';
  mudarDeEstado(mob, estadoAvisando);
}

// Foge com pouca vida, mas uma vez só (depois da fuga, luta até o fim)
function deveFugir(mob) {
  return !mob.jaFugiu && mob.vida <= mob.regras.vidaMaxima * mob.regras.proporcaoDeVidaParaFugir;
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
    const estaCaindo = !mob.voando && estaNoAr(mob.modelo.position);
    mob.pesoDoVoo += ((mob.voando || estaCaindo ? 1 : 0) - mob.pesoDoVoo) * (1 - Math.exp(-6 * segundos));
    mob.faseDasAsas += segundos * (estaCaindo ? 22 : 11);
    if (mob.estado !== estadoDandoRasante) mob.rasante = Math.max(0, mob.rasante - segundos * 3);
  }
  if (mob.estado !== estadoDandoRabada) mob.rabada = Math.max(0, mob.rabada - segundos * 4);
  if (mob.estado !== estadoAvisando && mob.estado !== estadoBicando && mob.estado !== estadoAvisandoACorrida && mob.estado !== estadoAvisandoORasante) mob.aviso = Math.max(0, mob.aviso - segundos * 4);
  if (mob.estado !== estadoBicando && mob.estado !== estadoRecuperando && mob.estado !== estadoCorrendoParaMorder) mob.bicada = Math.max(0, mob.bicada - segundos * 4);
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
