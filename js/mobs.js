// Mobs pequenos (GDD 12): IA mais simples que a dos chefes, como máquina de estados
// (um estado por função). Desde a versão 1.0.80 (pedido do dono) o único bicho é o PEIXE; um tipo novo entra em
// TIPOS_DE_MOB, com os números, o modelo e a pose dele.
//
//   patrulhando ──vê o jogador──▶ perseguindo ──chegou perto──▶ avisando ──▶ ataque ──▶ recuperando
//        ▲                            │                                                      │
//        └────jogador fugiu longe─────┘◀─────────────────────────────────────────────────────┘
//   levou golpe: não para mais (o atordoamento saiu na versão 0.20.52, decisão do dono); só dá
//   um tranco no corpo. No 3º golpe seguido contra-ataca (no chão ou no ar).
//   golpeado no ar ▶ noAr ▶ caiu ▶ perseguindo (a fuga com vida
//   baixa saiu na versão 0.20.65, decisão do dono)
//   vida zerada ▶ some na hora numa fumaça (versão 0.20.63, decisão do dono; a tela solta a
//   fumaça; sem carne desde a versão 1.0.1). Não renasce (versão 0.20.6, decisão do
//   dono): volta só quando o jogador entra de novo no mapa.
// Vida (versão 0.20.64, decisão do dono: de volta em números, mais equilibrada): um mob morre
// com uns 5 ou 6 golpes do Espadão.
//
// Ataques:
// - peixe: se dobra e se DEBATE, varrendo a frente em pêndulo.
// Com um chefe lutando com o jogador, os mobs ficam mais calmos: veem de mais perto,
// desistem antes e demoram mais entre um ataque e outro.
import { VELOCIDADE_NA_LAMA } from './lamaDoMangue.js';
import { escolherLugarNaIlha, chefeOcupaLugar, FOLGA_ATE_O_CHEFE } from './lugaresDosMobs.js';
import * as THREE from 'three';
import { posarPeixe } from './peixe.js';
import { criarModeloDoPeixeDesenho } from './peixeDesenho.js';
import { manterDentroDoMapa, afastarJogadorDoInimigo } from './jogador.js';
import { lancarNoAr, estaNoAr, prenderNaPosicao } from './terreno.js';
import { obterAlturaDoChao } from './terreno.js';
import { criarEstrelinhas, levarUmGolpe, GOLPES_PARA_DERROTAR_MOB } from './estrelinhas.js';
import { criarBarrinhaDeVida } from './barrinhaDeVida.js';
import { tocarEstrelaAparecendo } from './sons.js';

// Versão 0.20.20 (decisão do dono): todo dano de mob valia 40% do que está nas regras.
// Versão 0.20.62 (decisão do dono: os oponentes dão mais dano): o dobro, 80%.
// Versão 0.20.65 (decisão do dono: mobs mais fracos): metade do número das regras
const MULTIPLICADOR_DO_DANO_DOS_MOBS = 0.5;
// Versão 0.20.62 (decisão do dono: golpe mais telegrafado): todo aviso de ataque dura 50% a
// mais que nas regras (o contorno vermelho que vinha junto saiu na 0.20.63, decisão do dono)
const MULTIPLICADOR_DO_TEMPO_DE_AVISO = 1.5;
// Versão 0.20.67 (decisão do dono): os golpes dos mobs também jogam o personagem longe (sem
// atordoar). As bolhas só dão o empurrãozinho. Desde a versão 0.20.68 (decisão do dono) tão longe
// quanto o golpe de chefe (força 1, ~5,5 m; era 0,5).
const FORCA_DO_LANCAMENTO_PELOS_MOBS = 1;

// Peixe (versão 1.0.61): as regras que eram do peixe-espada
const REGRAS_DO_PEIXE = {
  alturaDoNumero: 0.6, // onde aparece o dano (metros acima dos pés, antes do aumento)
  dano: 10,
  velocidadeAndando: 1.1,
  velocidadeCorrendo: 3.6,
  raioDaPatrulha: 2.5,
  distanciaDeVisao: 5.5,
  distanciaParaDesistir: 9,
  distanciaParaAtacar: 1.7, // de volta na versão 1.0.81, com o tamanho cheio (1,25 e 1,12 desde a 1.0.72)
  alcanceDaBicada: 1.6,
  avancoDaBicada: 0.6, // bote para a frente
  tempoDeAviso: 0.55, // dá tempo de sair do caminho
  // Ataque em pêndulo (versão 0.20.67, decisão do dono: "vai e volta"): no lugar da bicada reta,
  // a cabeça varre a frente de um lado ao outro e volta, acertando uma vez em cada passada
  tempoDoPendulo: 0.75, // segundos das duas passadas
  anguloDoPendulo: 1.0, // radianos para cada lado da frente que a cabeça varre
  tempoDeRecuperar: 0.6, // a hora boa para bater (0,8 até a versão 0.20.66)
  raio: 0.35,
  // Em sequência (versão 1.0.17, pedido do dono): 2 varridas seguidas, a 2ª com
  // um aviso curto (mira de novo)
  ataquesPorSequencia: 2,
  tempoEntreAtaques: 0.2,
};
// Com um chefe lutando com o jogador (versão 0.20.6, decisão do dono)
const MULTIPLICADOR_DA_VISAO_COM_CHEFE = 0.5;
const MULTIPLICADOR_PARA_DESISTIR_COM_CHEFE = 0.6;
const MULTIPLICADOR_DO_DESCANSO_COM_CHEFE = 2.5; // tempo parado depois de cada ataque

// Versão 0.20.50 (decisão do dono): todos os mobs com o DOBRO do tamanho e o TRIPLO da vida.
// O corpo (raio) e o alcance dos ataques crescem junto com o tamanho.
export const ESCALA_DOS_MOBS = 2 / 1.5; // versão 0.20.51: 1,5 vez menor que na 0.20.50 (era 2)
// Sem vida desde a versão 1.0.6 (decisão do dono): todo mob cai com GOLPES_PARA_DERROTAR_MOB
// golpes (estrelinhas.js); a "vidaMaxima" das regras passa a ser esse número de golpes.
const MEDIDAS_QUE_CRESCEM = ['raio', 'distanciaParaAtacar', 'alcanceDaBicada', 'avancoDaBicada', 'alturaDoNumero'];
function aumentarRegras(regras) {
  const aumentadas = { ...regras, vidaMaxima: GOLPES_PARA_DERROTAR_MOB, escala: ESCALA_DOS_MOBS };
  for (const nome of MEDIDAS_QUE_CRESCEM) if (nome in regras) aumentadas[nome] = regras[nome] * ESCALA_DOS_MOBS;
  return aumentadas;
}

// Trava por golpe (versão 0.20.66, decisão do dono): todo golpe que acerta corta o ataque do mob
// (até o aviso) e o trava DURACAO_DA_TRAVA. O atordoamento por 3 golpes seguidos saiu na 1.0.6:
// agora o 3º golpe derrota.
const DURACAO_DA_TRAVA = 0.4; // segundos
const DURACAO_DO_TRANCO = 0.3; // segundos: o corpo encolhe e estica quando apanha


// Cada tipo de mob: os números, o modelo e a pose (a IA é a mesma para todos)
export const TIPOS_DE_MOB = {
  // Peixe (versão 1.0.61, pedido do dono): no lugar do peixe-espada; vive se debatendo
  // Versão 1.0.69: o visual é o de peixeDesenho.js; a pose continua a de peixe.js
  peixe: { regras: aumentarRegras(REGRAS_DO_PEIXE), criarModelo: criarModeloDoPeixeDesenho, posar: posarPeixe },
};

// Estados que ocupam uma vaga da fila de ataque: os de ataque (preenchido abaixo)
const ESTADOS_QUE_OCUPAM_A_VEZ = new Set();
// Mob pego pelo jogador (versão 0.20.69): solto antes de usar, fica atordoado
const DURACAO_DO_ATORDOAMENTO_AO_SER_SOLTO = 1.5; // segundos
const VELOCIDADE_DE_VIRAR = 8;
const PASSOS_POR_METRO = 4.5; // quanto a fase do passo anda por metro percorrido
// Versão 1.0.12 (pedido do dono): com 3 estrelas o mob não some; fica NOCAUTEADO (atordoado,
// parado) por este tempo e pode ser pego pelo tapa. Ninguém pegou: acorda sem estrelas e volta a lutar.
const DURACAO_DO_NOCAUTE = 4.5; // segundos (6 até a versão 1.0.33; mais difícil)
// Fila de ataque (versão 0.20.67, decisão do dono: "os mobs atacam todos de uma vez"): no máximo
// MAXIMO_DE_MOBS_ATACANDO atacam ao mesmo tempo (do aviso ao fim do golpe), e um começa pelo menos
// INTERVALO_ENTRE_ATAQUES depois do outro. Quem está esperando a vez fica espalhado pela ilha (lugaresDosMobs.js).
// Versão 1.0.30 (pedido do dono: "mobs mais ativos"): 2 atacando de cada vez, um logo depois do outro
// Versão 1.0.84: 2 de cada vez, com ou sem chefe
const MAXIMO_DE_MOBS_ATACANDO = 2; // (3 da 1.0.34 à 1.0.83; menos bichos juntos em volta do jogador)
const INTERVALO_ENTRE_ATAQUES = 0.2; // segundos (era 0,25)
const VELOCIDADE_TROCANDO_DE_LUGAR = 2.2; // m/s
const TEMPO_NO_LUGAR_MINIMO = 4; // segundos num lugar da ilha antes de escolher outro
const TEMPO_NO_LUGAR_A_MAIS = 4;
const JOGADOR_ESTA_PERTO = 3; // metros: quem está a esta distância do jogador...
const VANTAGEM_DE_QUEM_ESTA_PERTO = 3; // ...ataca antes, como se já esperasse estes segundos
const TEMPO_MAXIMO_INDO_ATACAR = 4; // segundos: não chegou (o chefe ou outro bicho no caminho), passa a vez
// Versão 1.0.84 (pedido do dono): os bichos não chegam perto uns dos outros nem do chefe
const FOLGA_ENTRE_OS_MOBS = 2.2; // metros entre um corpo e outro (1 na versão 1.0.84)
const FOLGA_PARA_ATACAR = 1.1; // metros: colado em outro, não começa o ataque
const VELOCIDADE_AO_SE_AFASTAR = 4; // m/s
const DISTANCIA_MINIMA_DO_JOGADOR = 0.4; // além do raio do mob: ele não entra dentro do jogador
const ALTURA_PARA_SE_EMPURRAR = 1.2; // metros: mais que isso de diferença, um passa por baixo do outro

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
    escolherQuemVaiAtacar(mobs, contexto, segundosDesdeUltimoQuadro);
    for (const mob of mobs) {
      // Ritmo da ilha (versão 1.0.34): o mob anda, avisa e ataca mais rápido; tonto ou na mão do
      // jogador, o tempo é o normal
      const segundosDoMob = segundosDesdeUltimoQuadro * (mob.tempoAtordoado > 0 || mob.capturado || mob.vooAteOAlvo || mob.saltoGuiado ? 1 : (contexto.ritmoDosMobs || 1));
      mob.tempoNoEstado += segundosDoMob;
      mob.tempoVivo += segundosDesdeUltimoQuadro;
      if (mob.tempoAtordoado > 0 && !estaNoAr(mob.modelo.position)) mob.tempoAtordoado -= segundosDesdeUltimoQuadro;
      mob.estado(mob, contexto, segundosDoMob);
      // Quem está no ar sobe e cai mesmo se o estado não andar (versão 0.20.53). Chamar de
      // novo no mesmo quadro não dobra a gravidade: o tempo vem do último registro.
      // Na pausa de impacto (segundos = 0) fica parado, igual ao jogador.
      // O mob na mão do jogador (versão 0.20.69) não cai: quem o coloca no lugar é o combate.
      if (segundosDesdeUltimoQuadro > 0 && !mob.estaPego && !mob.saltoGuiado && !mob.vooAteOAlvo && estaNoAr(mob.modelo.position)) moverMob(mob, 0, 0, 0, contexto);
      mostrarTranco(mob, segundosDesdeUltimoQuadro);
      // Vida (versão 1.0.22, pedido do dono): uma barrinha em cima da cabeça; as estrelinhas ficam
      // só no nocaute (3 golpes). Desde a versão 1.0.27 (pedido do dono) a vida não volta sozinha.
      const estaNaTela = mob.podeSerAcertado && mob.modelo.visible;
      mob.estrelinhas.atualizar(segundosDesdeUltimoQuadro, estaNaTela && mob.estaNocauteado ? mob.regras.vidaMaxima : 0, estaNaTela);
      mob.barrinhaDeVida.atualizar(segundosDesdeUltimoQuadro, mob.vida / mob.regras.vidaMaxima, estaNaTela && !mob.estaNocauteado);
    }
    separarMobs(mobs, contexto, segundosDesdeUltimoQuadro);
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

// ---------- Quem ataca e quem espera ----------
// Versão 1.0.84 (pedido do dono: "se espalharem melhor pelo mapa"): só quem tem a vez vai até o
// jogador, um para cada vaga livre da fila; os outros esperam espalhados pela ilha. Ganha a vez
// quem espera há mais tempo, com vantagem para quem já está perto do jogador. (Da versão 1.0.20 à
// 1.0.83 os que esperavam faziam uma roda em volta dele.)
function escolherQuemVaiAtacar(mobs, contexto, segundos) {
  for (const mob of mobs) {
    mob.temAVez = false;
    if (podeTerAVez(mob)) mob.tempoEsperandoAVez += segundos;
  }
  for (let vagas = MAXIMO_DE_MOBS_ATACANDO - contexto.filaDeAtaque.atacando; vagas > 0; vagas--) {
    let escolhido = null;
    let maiorEspera = -1;
    for (const mob of mobs) {
      if (mob.temAVez || !podeTerAVez(mob)) continue;
      const espera = mob.tempoEsperandoAVez + (medirDistanciaAteOJogador(mob, contexto) < JOGADOR_ESTA_PERTO ? VANTAGEM_DE_QUEM_ESTA_PERTO : 0);
      if (espera <= maiorEspera) continue;
      maiorEspera = espera;
      escolhido = mob;
    }
    if (!escolhido) return;
    escolhido.temAVez = true;
  }
}
const podeTerAVez = (mob) => mob.estado === estadoPerseguindo && mob.podeSerAcertado && mob.modelo.visible;

function criarMob(idDoTipo, x, z, y, opcoes) {
  const tipo = TIPOS_DE_MOB[idDoTipo];
  const { modelo, partes } = tipo.criarModelo(opcoes);
  const regras = tipo.regras;
  modelo.position.set(x, y ?? obterAlturaDoChao(x, z), z);
  modelo.scale.setScalar(regras.escala);
  const mob = {
    idDoTipo, // 'peixe'
    modelo,
    escala: regras.escala,
    tranco: 0, // 1 logo depois de apanhar; volta a 0 em DURACAO_DO_TRANCO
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
    ataquesFeitos: 0, // versão 1.0.17: ataques já dados na sequência
    tempoVivo: 0, // segundos desde que foi criado (para ondular parado)
    reaparece: true, // false: mob invocado, que fica guardado depois de morrer
    aoLevarGolpe: null, // a tela coloca aqui o que fazer (número do dano)
    aoMorrer: null, // a tela coloca aqui o que fazer quando ele morre: (mob) → fumaça, conta na onda
    tempoParaAparecer: 0, // arcade: segundos parado depois de aparecer
    atrasoDoAtaque: 0, // arcade: segundos perto do jogador antes de cada ataque
    tempoPerto: 0,
    temAVez: false, // versão 1.0.84: é um dos que vão atacar agora
    tempoIndoAtacar: 0,
    lugarDeEspera: { x, z }, // onde ele espera a vez, na ilha
    tempoNoLugar: 0, // segundos até escolher outro lugar
    tempoEsperandoAVez: 0, // segundos esperando (quem espera mais ataca primeiro)
    vemSempre: false, // chamado por uma onda do arcade (versão 0.20.68): persegue de qualquer distância (o golpe agora joga o jogador 5,5 m)
    tempoAtordoado: 0, // > 0: atordoado (estrelinhas); conta só no chão
    estrelinhas: null,
    estaPego: false, // na mão do jogador (versão 0.20.69, mobPego.js)
    capturado: false, // é do jogador (versão 0.20.70)
    estaNocauteado: false, // 3 estrelas: atordoado, esperando ser pego (versão 1.0.12)
    aoSerCapturado: null, // a tela coloca: (mob) => conta para a onda
    aoSerSoltoPeloJogador: null, // a tela coloca: (mob) => volta a contar na onda

    // Golpe num mob que está no ar: quica e continua lá em cima (o pesado não lança mais
    // ninguém desde a versão 0.20.15).
    lancarParaCima(velocidade) {
      if (!mob.podeSerAcertado) return;
      lancarNoAr(mob.modelo.position, velocidade);
      // Lançado, sobe junto com o jogador (versão 0.20.53): o ataque é cortado
      if (mob.vida > 0) mudarDeEstado(mob, estadoNoAr);
    },
    estaNoAr() {
      return estaNoAr(mob.modelo.position);
    },

    // Chamado pelo combate (a mesma forma dos chefes). Versão 1.0.6 (decisão do dono): sem vida;
    // todo golpe que acerta acende uma estrelinha e o 3º derrota (o tamanho do dano não importa).
    // dano 0: só o tranco, sem estrela nem trava.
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

    // ----- Pego pelo jogador (versão 0.20.69, decisão do dono; mobPego.js) -----
    podeSerPego() {
      // Versão 1.0.12 (pedido do dono): só o nocauteado (3 estrelas) é pego
      return mob.podeSerAcertado && mob.estaNocauteado && !mob.capturado && mob.modelo.visible;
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
      mob.tempoAtordoado = 0;
      mob.aviso = 0;
      mob.bicada = 0;
      mob.tranco = 0;
      mob.modelo.scale.setScalar(mob.escala);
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
    // Solto antes de usar (o jogador perdeu): cai de onde está, atordoado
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
    // Some numa explosão (a tela faz o efeito pelo aoMorrer, vendo "explodiu"): jogado no inimigo, ao chegar
    explodir() {
      mob.explodiu = true;
      mob.vooAteOAlvo = null;
      mob.vida = 0;
      morrerNaHora(mob);
    },
    jogarNoMar(deX, deY, deZ, noMar) {
      mob.modelo.scale.setScalar(mob.escala);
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
      mob.modelo.scale.setScalar(mob.escala);
      mob.vooAteOAlvo = { deX, deY, deZ, alvo, aoChegar };
      mudarDeEstado(mob, estadoVoandoAteOAlvo);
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
  // Não é a vez dele: espera no lugar dele, longe dos outros
  if (!mob.temAVez) {
    mob.tempoIndoAtacar = 0;
    esperarAVez(mob, contexto, segundos);
    return;
  }
  // Não consegue chegar: passa a vez
  mob.tempoIndoAtacar += segundos;
  if (mob.tempoIndoAtacar > TEMPO_MAXIMO_INDO_ATACAR) {
    mob.tempoIndoAtacar = 0;
    mob.tempoEsperandoAVez = 0;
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
    if (!temFolgaParaAtacar(mob, contexto)) { // colado em outro: abre espaço primeiro (separarMobs)
      virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos);
      posar(mob, segundos, 0.3);
      return;
    }
    if (!pegarVezDeAtacar(contexto)) return; // outro começou neste quadro: espera o próximo
    mob.tempoPerto = 0;
    mob.tempoEsperandoAVez = 0; // vai para o fim da fila
    mob.tempoIndoAtacar = 0;
    mudarDeEstado(mob, estadoAvisando);
    return;
  }
  mob.tempoPerto = 0;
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
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (mob.tempoNoEstado >= DURACAO_DA_TRAVA) voltarALutar(mob);
}

// Para, mira no jogador, puxa o pescoço para trás e eriça o topete (o aviso do ataque)
function estadoAvisando(mob, contexto, segundos) {
  virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos);
  andar(mob, 0, 0, 0, segundos, contexto);
  const tempoDeAviso = medirAvisoDaSequencia(mob) * MULTIPLICADOR_DO_TEMPO_DE_AVISO;
  const proporcao = Math.min(mob.tempoNoEstado / tempoDeAviso, 1);
  // Pêndulo: no aviso puxa a cabeça para um lado (sorteado; na sequência, o lado onde a
  // varrida anterior terminou), pronta para varrer
  if (mob.tempoNoEstado <= segundos && mob.ataquesFeitos === 0) mob.ladoDoPendulo = Math.random() < 0.5 ? -1 : 1;
  mob.aviso = proporcao;
  mob.pendulo = -mob.ladoDoPendulo * (mob.ataquesFeitos > 0 ? 1 : proporcao); // na sequência, já está no lado
  // Treme um pouco no fim do aviso
  mob.modelo.position.x = mob.x + (proporcao > 0.7 ? Math.sin(mob.tempoNoEstado * 90) * 0.02 : 0);
  posar(mob, segundos, 0);
  if (proporcao >= 1) mudarDeEstado(mob, estadoBicando);
}

for (const estado of [estadoAvisando, estadoBicando]) ESTADOS_QUE_OCUPAM_A_VEZ.add(estado);

// ---------- Ataques em sequência ----------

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

// ---------- Pego pelo jogador (versão 0.20.69, decisão do dono) ----------
// Enquanto está na mão (ou embaixo do jogador, montado), quem move o mob é o combate: aqui ele só faz a pose.
function estadoPego(mob, contexto, segundos) {
  posar(mob, segundos, 0);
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
  mob.bicada = 1 - proporcao;
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (proporcao >= 1) voltarALutar(mob);
}

// Golpeado no ar: voa sem andar nem atacar até cair
function estadoNoAr(mob, contexto, segundos) {
  const amortecimento = Math.exp(-10 * segundos);
  mob.empurraoX *= amortecimento;
  mob.empurraoZ *= amortecimento;
  moverMob(mob, mob.empurraoX, mob.empurraoZ, segundos, contexto);
  mob.aviso = 0;
  mob.bicada = 0;
  posar(mob, segundos, 0);
  if (!estaNoAr(mob.modelo.position) && mob.tempoNoEstado > 0.05) {
    if (mob.tempoAtordoado > 0) mudarDeEstado(mob, estadoAtordoado); // nocauteado no ar: cai atordoado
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

// Vida zerada (versão 0.20.63, decisão do dono): some na hora (a tela solta a fumaça em
// aoMorrer).
function morrerNaHora(mob) {
  mob.estaPego = false;
  mob.capturado = false;
  mob.podeSerAcertado = false;
  mob.estaNocauteado = false;
  mob.aviso = 0;
  mob.bicada = 0;
  mob.tranco = 0;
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
  if (mob.vooAteOAlvo) return; // quicou (versão 1.0.72)
  mob.explodir();
}

// Mob guardado (escondido) esperando um chefe invocar
function estadoGuardado() {}

// ---------- Ajudantes ----------

function guardarMob(mob) {
  mob.estaPego = false;
  mob.capturado = false;
  mob.modelo.visible = false;
  mob.podeSerAcertado = false;
  mob.saltoGuiado = null;
  mob.vooAteOAlvo = null;
  mob.estaNocauteado = false;
  mudarDeEstado(mob, estadoGuardado);
}

// Põe o mob de pé, com a vida cheia, no lugar (x, z), que vira a casa dele.
// y: altura de onde ele fica (andares); pisa no chão que houver até um degrau acima dela.
function colocarMobEmCasa(mob, x, z, y = 0) {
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
  mob.tranco = 0;
  mob.tempoAtordoado = 0;
  mob.tempoPerto = 0;
  mob.modelo.rotation.x = 0;
}

// Atordoa por "duracao" segundos: o ataque é cortado.
// No ar, fica atordoado quando bater no chão (estadoNoAr).
// Tonto com as estrelas girando, esperando ser pego
function nocautear(mob) {
  tocarEstrelaAparecendo(mob.regras.vidaMaxima);
  mob.estaNocauteado = true;
  mob.vidaAntesDoNocaute = mob.vida; // 0 se foi derrotado; o tapa não tira nada
  mob.empurraoX = 0;
  mob.empurraoZ = 0;
  ficarAtordoado(mob, DURACAO_DO_NOCAUTE);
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
  mob.ataquesFeitos = 0; // idem para os ataques em sequência (versão 1.0.17)
  mudarDeEstado(mob, estadoPerseguindo);
}

// Fila de ataque: ainda cabe mais um atacando agora?
function haVagaDeAtaque(contexto) {
  const fila = contexto.filaDeAtaque;
  return !fila || (fila.atacando < MAXIMO_DE_MOBS_ATACANDO && fila.espera <= 0);
}

// Ninguém colado nele? (os que atacam não se afastam, então é aqui que se evita o amontoado)
function temFolgaParaAtacar(mob, contexto) {
  for (const outro of contexto.mobsDoMapa.mobs) {
    if (outro === mob || !outro.podeSerAcertado || !outro.modelo.visible) continue;
    if (Math.hypot(mob.x - outro.x, mob.z - outro.z) < mob.raio + outro.raio + FOLGA_PARA_ATACAR) return false;
  }
  return true;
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

// Esperando a vez (versão 1.0.84): anda até o lugar dele na ilha e fica de frente para o jogador.
// De tempos em tempos escolhe outro lugar, longe dos lugares dos outros
const lugaresOcupados = []; // reaproveitada
function esperarAVez(mob, contexto, segundos) {
  const lugar = mob.lugarDeEspera;
  mob.tempoNoLugar -= segundos;
  if (mob.tempoNoLugar <= 0) {
    mob.tempoNoLugar = TEMPO_NO_LUGAR_MINIMO + Math.random() * TEMPO_NO_LUGAR_A_MAIS;
    lugaresOcupados.length = 0;
    for (const outro of contexto.mobsDoMapa.mobs) {
      if (outro !== mob && outro.podeSerAcertado && outro.modelo.visible) lugaresOcupados.push(podeTerAVez(outro) && !outro.temAVez ? outro.lugarDeEspera : outro);
    }
    escolherLugarNaIlha(contexto.lerCentroDaIlha(), contexto.posicaoDoJogador, contexto.lerChefe(), lugaresOcupados, lugar);
  }
  const faltaX = lugar.x - mob.x;
  const faltaZ = lugar.z - mob.z;
  if (Math.hypot(faltaX, faltaZ) > 0.3) {
    andar(mob, faltaX, faltaZ, VELOCIDADE_TROCANDO_DE_LUGAR, segundos, contexto);
    posar(mob, segundos, 0.5);
    return;
  }
  virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos);
  posar(mob, segundos, 0);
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
  mob.angulo += diferenca * (1 - Math.exp(-VELOCIDADE_DE_VIRAR * segundos));
  mob.modelo.rotation.y = mob.angulo;
}

// Suaviza a corrida até o valor pedido e aplica a pose
function posar(mob, segundos, corridaDesejada) {
  mob.corrida += (corridaDesejada - mob.corrida) * (1 - Math.exp(-8 * segundos));
  if (mob.estado !== estadoAvisando && mob.estado !== estadoBicando) mob.aviso = Math.max(0, mob.aviso - segundos * 4);
  if (mob.estado !== estadoBicando && mob.estado !== estadoRecuperando ) mob.bicada = Math.max(0, mob.bicada - segundos * 4);
  if (mob.estado !== estadoAvisando && mob.estado !== estadoBicando) mob.pendulo *= Math.exp(-8 * segundos);
  mob.posarModelo(mob.partes, mob);
}

// Mobs não entram uns nos outros nem dentro do jogador e, desde a versão 1.0.84 (pedido do dono),
// ficam longe uns dos outros e do chefe: quem está solto se afasta andando. Quem está no meio de um
// ataque ou tonto não sai do lugar (os outros é que saem), mas também não entra em ninguém.
function separarMobs(mobs, contexto, segundos) {
  const chefe = contexto.lerChefe();
  const passoMaximo = VELOCIDADE_AO_SE_AFASTAR * segundos;
  for (const mob of mobs) {
    if (!mob.podeSerAcertado || !mob.modelo.visible) continue;
    // O jogador não empurra o mob (versão 0.20.15, decisão do dono): quem sai é o jogador
    const estaNaMesmaAltura = Math.abs(mob.modelo.position.y - contexto.posicaoDoJogador.y) < ALTURA_PARA_SE_EMPURRAR;
    if (estaNaMesmaAltura) afastarJogadorDoInimigo(contexto, mob.x, mob.z, mob.raio + DISTANCIA_MINIMA_DO_JOGADOR);
    const estaSolto = mob.estado === estadoPerseguindo || mob.estado === estadoPatrulhando || mob.estado === estadoAparecendo;
    for (const outro of mobs) {
      if (outro === mob || !outro.podeSerAcertado || !outro.modelo.visible || Math.abs(mob.modelo.position.y - outro.modelo.position.y) >= ALTURA_PARA_SE_EMPURRAR) continue;
      afastarMob(mob, outro.x, outro.z, mob.raio + outro.raio, estaSolto ? FOLGA_ENTRE_OS_MOBS : 0, passoMaximo, contexto);
    }
    if (chefeOcupaLugar(chefe) && !mob.estaNocauteado) afastarMob(mob, chefe.x, chefe.z, mob.raio + chefe.raio, FOLGA_ATE_O_CHEFE, passoMaximo, contexto);
  }
}
// Afasta o mob do ponto (x, z): sai de dentro do corpo na hora (metade; a outra metade é do outro) e
// anda até ter a folga
function afastarMob(mob, x, z, minimo, folga, passoMaximo, contexto) {
  const entreX = mob.x - x;
  const entreZ = mob.z - z;
  const entre = Math.hypot(entreX, entreZ);
  if (entre >= minimo + folga || entre < 0.0001) return;
  const passo = Math.max((minimo - entre) * 0.5, Math.min(minimo + folga - entre, passoMaximo));
  moverMob(mob, (entreX / entre) * passo, (entreZ / entre) * passo, 1, contexto);
}
