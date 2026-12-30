// Mobs pequenos (GDD 12): IA mais simples que a dos chefes, como máquina de estados
// (um estado por função). Os das ondas são três por ilha (bichosDasIlhas.js) e usam os golpes dos três de antes, que ficam
// fora das ondas: o PEIXE, que solta um jato de água; o CAVALO-MARINHO, que sopra bolhas de um lado ao outro; e o POLVO, que
// gira soltando gotas de tinta. Um tipo novo entra em TIPOS_DE_MOB, com os números, o modelo e a pose dele.
//
//   guardado ──chamado pela onda──▶ perseguindo ──chegou perto──▶ avisando ──▶ soprando ──▶ recuperando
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
// com uns 5 ou 6 golpes.
//
// Ataques:
// - peixe: enche as bochechas e solta o jato (jatoDeAgua.js);
// - cavalo-marinho e polvo: para longe do jogador, avisam e sopram os tiros um por um, no desenho de cada um (tirosDosMobs.js);
// - os das ilhas: cada um o seu, desde a versão 1.2.15 (tirosDosMobs.js e golpesDosMobs.js).
// O corpo deles não machuca.
// Com um chefe lutando com o jogador, os mobs demoram mais entre um ataque e outro.
import { VELOCIDADE_NA_LAMA } from './pocasDeLama.js';
import { escolherLugarNaIlha, chefeOcupaLugar, FOLGA_ATE_O_CHEFE } from './lugaresDosMobs.js';
import * as THREE from 'three';
import { posarPeixe } from './peixe.js';
import { criarModeloDoPeixeDesenho } from './peixeDesenho.js';
import { criarModeloDoCavaloMarinho, posarCavaloMarinho } from './cavaloMarinho.js';
import { criarModeloDoPolvo, posarPolvo } from './polvo.js';
import { manterDentroDoMapa, afastarJogadorDoInimigo } from './jogador.js';
import { estaNoAr, prenderNaPosicao, soltarNoAr } from './terreno.js';
import { obterAlturaDoChao } from './terreno.js';
import { acharCaminhoPelosBlocos } from './caminhoPelosBlocos.js';
import { criarEstrelinhas, levarUmGolpe, DANO_DE_UM_GOLPE, ESTRELAS_DO_NOCAUTE, GOLPES_PARA_DERROTAR_MOB } from './estrelinhas.js';
import { criarBarrinhaDeVida } from './barrinhaDeVida.js';
import { obterMaterial, obterMaterialDoContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarGeometriaDoContorno, juntarGeometrias } from './geometriaFacetada.js';
import { criarSopro } from './tirosDosMobs.js';
import { criarBrilhoDoAviso } from './brilhoDoAviso.js';
import { ordens, pegarOrdem } from './ordensDaSala.js';
import { tocarEstrelaAparecendo } from './sons.js';
import { LISTA_DE_BICHOS } from './bichosDasIlhas.js';
import { mobAbissal } from './bichosAbissais/todos.js';
import { soltarDaPlacaDeVideo } from './bichoPintado.js';
import { criarMaterialDeMancha } from './curvatura.js';

// Versão 0.20.62 (decisão do dono: golpe mais telegrafado): todo aviso de ataque dura 50% a
// mais que nas regras (o contorno vermelho que vinha junto saiu na 0.20.63, decisão do dono)
const MULTIPLICADOR_DO_TEMPO_DE_AVISO = 1.5;
// De quem sopra tiros
const REGRAS_DE_QUEM_SOPRA = {
  alturaDoNumero: 0.6, // onde aparece o dano (metros acima dos pés, antes do aumento)
  velocidadeCorrendo: 3.6,
  distanciaParaAtacar: 5.5, // metros: daqui ele já sopra
  tempoDeAviso: 0.55, // dá tempo de sair do caminho
  tempoDeRecuperar: 1.1, // depois de soprar: a hora boa para pegar ou bater
  raio: 0.35,
};
// Peixe: enche a boca devagar e solta o jato, que era do Bochechudo (jatoDeAgua.js)
const REGRAS_DO_PEIXE = { ...REGRAS_DE_QUEM_SOPRA, golpe: 'jato', soltaJato: true, boca: 'mandibula', velocidadeCorrendo: 3.2, distanciaParaAtacar: 4.2, tempoDeAviso: 0.8, tempoDeRecuperar: 1.4 };
const REGRAS_DO_CAVALO_MARINHO = { ...REGRAS_DE_QUEM_SOPRA, golpe: 'bolhas', alturaDoNumero: 1.05 };
const REGRAS_DO_POLVO = { ...REGRAS_DE_QUEM_SOPRA, golpe: 'tinta', cega: true, alturaDoNumero: 0.7, velocidadeCorrendo: 3, distanciaParaAtacar: 5, tempoDeAviso: 0.7, tempoDeRecuperar: 1.4, raio: 0.42 };
// Com um chefe lutando com o jogador (versão 0.20.6, decisão do dono)
const MULTIPLICADOR_DO_DESCANSO_COM_CHEFE = 2.5; // tempo parado depois de cada ataque

// Versão 0.20.50 (decisão do dono): todos os mobs com o DOBRO do tamanho e o TRIPLO da vida.
// O corpo (raio) cresce junto com o tamanho.
export const ESCALA_DOS_MOBS = 2 / 1.5; // versão 0.20.51: 1,5 vez menor que na 0.20.50 (era 2)
// Sem vida desde a versão 1.0.6 (decisão do dono): todo mob cai com GOLPES_PARA_DERROTAR_MOB
// golpes (estrelinhas.js); a "vidaMaxima" das regras passa a ser esse número de golpes.
const MEDIDAS_QUE_CRESCEM = ['raio', 'alturaDoNumero'];
function aumentarRegras(regras) {
  const aumentadas = { ...regras, vidaMaxima: GOLPES_PARA_DERROTAR_MOB, escala: ESCALA_DOS_MOBS };
  for (const nome of MEDIDAS_QUE_CRESCEM) if (nome in regras) aumentadas[nome] = regras[nome] * ESCALA_DOS_MOBS;
  return aumentadas;
}

// Trava por golpe (versão 0.20.66, decisão do dono): o golpe que acerta o trava DURACAO_DA_TRAVA.
// Desde a versão 1.2.1 (pedido do dono) não corta mais o ataque: do aviso ao último tiro, só derrotado ele para. O atordoamento por 3 golpes seguidos saiu na 1.0.6:
// agora o 3º golpe derrota.
const DURACAO_DA_TRAVA = 0.4; // segundos
const DURACAO_DA_CEGUEIRA = 3; // segundos sem atacar (versão 1.1.37); outra gota recomeça a conta
const DURACAO_DO_TRANCO = 0.3; // segundos: o corpo encolhe e estica quando apanha


// Cada tipo de mob: os números, o modelo e a pose (a IA é a mesma para todos)
export const TIPOS_DE_MOB = {
  peixe: { regras: aumentarRegras(REGRAS_DO_PEIXE), criarModelo: criarModeloDoPeixeDesenho, posar: posarPeixe },
  cavaloMarinho: { regras: aumentarRegras(REGRAS_DO_CAVALO_MARINHO), criarModelo: criarModeloDoCavaloMarinho, posar: posarCavaloMarinho },
  polvo: { regras: aumentarRegras(REGRAS_DO_POLVO), criarModelo: criarModeloDoPolvo, posar: posarPolvo },
};

// Os três de cada ilha (bichosDasIlhas.js): as regras de quem dá o mesmo golpe, com as medidas do corpo dele
const REGRAS_DO_GOLPE = {
  jato: REGRAS_DO_PEIXE, bolhas: REGRAS_DO_CAVALO_MARINHO, tinta: REGRAS_DO_POLVO,
  // Versão 1.2.15 (pedido do dono)
  leque: { ...REGRAS_DO_CAVALO_MARINHO, golpe: 'leque', distanciaParaAtacar: 5 },
  laminas: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'laminas', velocidadeCorrendo: 3, distanciaParaAtacar: 5, tempoDeAviso: 0.7, tempoDeRecuperar: 1.4 },
  morteiro: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'morteiro', velocidadeCorrendo: 3.2, distanciaParaAtacar: 6, tempoDeAviso: 0.7, tempoDeRecuperar: 1.4 },
  rachadura: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'rachadura', distanciaParaAtacar: 5 },
  raio: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'raio', velocidadeCorrendo: 3, distanciaParaAtacar: 6, tempoDeAviso: 0.7, tempoDeRecuperar: 1.4 },
  // Versão 1.2.16
  catavento: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'catavento', velocidadeCorrendo: 3.2, distanciaParaAtacar: 5, tempoDeAviso: 0.7, tempoDeRecuperar: 1.4 },
  olhos: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'olhos', velocidadeCorrendo: 3.2, tempoDeRecuperar: 1.5 },
  bolaDeGelo: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'bolaDeGelo', velocidadeCorrendo: 3, distanciaParaAtacar: 6, tempoDeAviso: 0.7, tempoDeRecuperar: 1.4 },
  // Versão 1.2.17
  bolhaGrande: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'bolhaGrande', velocidadeCorrendo: 3, distanciaParaAtacar: 6, tempoDeAviso: 0.7, tempoDeRecuperar: 1.5 },
  balaDeCanhao: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'balaDeCanhao', velocidadeCorrendo: 3.2, distanciaParaAtacar: 6, tempoDeAviso: 0.7, tempoDeRecuperar: 1.4 },
  chuva: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'chuva', velocidadeCorrendo: 3, distanciaParaAtacar: 6, tempoDeAviso: 0.7, tempoDeRecuperar: 1.4 },
  choque: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'choque', distanciaParaAtacar: 4.5, tempoDeAviso: 0.7 },
  muro: { ...REGRAS_DE_QUEM_SOPRA, golpe: 'muro', velocidadeCorrendo: 3, distanciaParaAtacar: 6, tempoDeAviso: 0.7, tempoDeRecuperar: 1.5 },
};
for (const { id, modelo, golpe, topo, voa, boca } of LISTA_DE_BICHOS) {
  TIPOS_DE_MOB[id] = { regras: aumentarRegras({ ...REGRAS_DO_GOLPE[golpe], alturaDoNumero: topo, voa, boca }), ...mobAbissal(modelo) };
}

// ----- Os que voam: a altura é a do corpo, na pose; os pés do modelo continuam no chão, e é ali que os golpes o acham -----
const DESCE_DO_VOO = 0.25; // antes do aumento: a pose foi feita sem ele, e o corpo ficaria alto demais para o tapa
const ALTURA_DO_CORPO_VOANDO = 0.75; // mais ou menos, já descontado: a barrinha e as estrelas descem quando ele desce daqui
const ALTURA_DO_CORPO_CAIDO = 0.45; // daqui para baixo, na pose, ele está no chão ou na mão
const RAPIDEZ_DE_CAIR = 9;
const SOMBRA_DO_VOADOR = { raio: 0.3, opacidade: 0.4 };
const BICHOS_DE_CADA_TIPO = 5; // montados quando a ilha é escolhida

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
const INTERVALO_ENTRE_ATAQUES = 1.2; // segundos (0,2 até a versão 1.1.8; pedido do dono: "um pouco menos frequência")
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

// opcoes: as mesmas do mapa (curvatura).
// Só os bichos da ilha escolhida ficam montados e na placa de vídeo (trocarTipos).
// Nascem todos guardados (escondidos): as ondas e os chefes chamam (chamarMob)
export function criarMobsDoMapa(cena, opcoes) {
  const mobs = [];
  const deReserva = new Map(); // tipo → os já montados, das outras ilhas, fora da cena
  const eventos = { aoMudar: null }; // a tela escuta: (os novos) => liga neles o som, os números e a contagem
  let tiposDaIlha = [];
  const porMontar = [];

  // Os bichos da ilha (listarBichosDaIlha). Os das outras saem da cena e da placa de vídeo; o da mão do jogador fica
  // Os que faltam são montados um tipo por quadro (montarUmTipo), para a tela não travar
  function trocarTipos(tipos) {
    tiposDaIlha = tipos;
    const saem = mobs.filter((mob) => !tipos.includes(mob.idDoTipo) && !mob.capturado);
    for (const mob of saem) {
      guardarMob(mob);
      cena.remove(mob.modelo);
      soltarDaPlacaDeVideo(mob.modelo);
      mobs.splice(mobs.indexOf(mob), 1);
      if (!deReserva.has(mob.idDoTipo)) deReserva.set(mob.idDoTipo, []);
      deReserva.get(mob.idDoTipo).push(mob);
    }
    porMontar.length = 0;
    porMontar.push(...tipos);
    if (saem.length > 0) eventos.aoMudar?.([]);
  }
  function montarUmTipo() {
    const tipo = porMontar.shift();
    if (!tipo) return false;
    const faltam = BICHOS_DE_CADA_TIPO - mobs.filter((mob) => mob.idDoTipo === tipo).length;
    if (faltam > 0) eventos.aoMudar?.(criarMais(tipo, faltam));
    return true;
  }
  // Os da onda: se ela vier antes de tudo pronto, monta o que falta agora
  function lerTiposDaIlha() {
    while (montarUmTipo());
    return tiposDaIlha;
  }

  // contexto: { posicaoDoJogador, limiteDoMapa, obstaculos, comecarSopro(mob), soprar(mob, segundos),
  //   chefeEstaLutando (um chefe está brigando com o jogador: mobs mais calmos) }
  const filaDeAtaque = { atacando: 0, espera: 0 };
  function atualizar(segundosDesdeUltimoQuadro, contexto) {
    // Fila de ataque: conta quem já está atacando (os estados mudam no meio do quadro; quem
    // começa um ataque soma 1 em pegarVezDeAtacar)
    filaDeAtaque.espera = Math.max(0, filaDeAtaque.espera - segundosDesdeUltimoQuadro);
    filaDeAtaque.atacando = 0;
    for (const mob of mobs) if (mob.podeSerAcertado && estaAtacando(mob)) filaDeAtaque.atacando += 1;
    contexto.filaDeAtaque = filaDeAtaque;
    escolherQuemVaiAtacar(mobs, contexto, segundosDesdeUltimoQuadro);
    for (const mob of mobs) {
      // Ritmo da ilha (versão 1.0.34): o mob anda, avisa e ataca mais rápido; tonto ou na mão do
      // jogador, o tempo é o normal
      const segundosDoMob = segundosDesdeUltimoQuadro * (mob.tempoAtordoado > 0 || mob.capturado || mob.vooAteOAlvo || mob.saltoGuiado ? 1 : (contexto.ritmoDosMobs || 1));
      mob.tempoNoEstado += segundosDoMob;
      mob.tempoVivo += segundosDesdeUltimoQuadro;
      if (mob.tempoAtordoado > 0 && !estaNoAr(mob.modelo.position)) mob.tempoAtordoado -= segundosDesdeUltimoQuadro;
      mob.tempoCego = Math.max(0, mob.tempoCego - segundosDesdeUltimoQuadro);
      mob.estado(mob, contexto, segundosDoMob);
      // Quem está no ar sobe e cai mesmo se o estado não andar (versão 0.20.53). Chamar de
      // novo no mesmo quadro não dobra a gravidade: o tempo vem do último registro.
      // Na pausa de impacto (segundos = 0) fica parado, igual ao jogador.
      // O mob na mão do jogador (versão 0.20.69) não cai: quem o coloca no lugar é o combate.
      if (segundosDesdeUltimoQuadro > 0 && !mob.estaPego && !mob.saltoGuiado && !mob.vooAteOAlvo && estaNoAr(mob.modelo.position)) moverMob(mob, 0, 0, 0, contexto);
      mostrarTranco(mob, segundosDesdeUltimoQuadro);
      mob.mostrarBrilho(mob.estado === estadoAvisando ? Math.max(0.001, mob.aviso) : 0);
      // Vida (versão 1.0.22, pedido do dono): uma barrinha em cima da cabeça; as estrelinhas ficam
      // só no nocaute (3 golpes). Desde a versão 1.0.27 (pedido do dono) a vida não volta sozinha.
      const estaNaTela = mob.podeSerAcertado && mob.modelo.visible;
      mob.estrelinhas.atualizar(segundosDesdeUltimoQuadro, estaNaTela && mob.estaNocauteado ? ESTRELAS_DO_NOCAUTE : 0, estaNaTela);
      mob.pingosDeTinta.visible = mob.tempoCego > 0;
      mob.pingosDeTinta.rotation.y = -mob.tempoVivo * 5;
      mob.barrinhaDeVida.atualizar(segundosDesdeUltimoQuadro, mob.vida / mob.regras.vidaMaxima, estaNaTela && !mob.estaNocauteado);
    }
    separarMobs(mobs, contexto, segundosDesdeUltimoQuadro);
  }

  // Partida nova: todos voltam para o estoque, sem o que ficou da anterior
  function reiniciar() {
    for (const mob of mobs) mob.atrasoDoAtaque = 0;
    guardarTodos();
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
    mudarDeEstado(mob, estadoAparecendo);
    if (doMar) comecarSaltoGuiado(mob, doMar, mob.casa, atrasoDoPulo, estadoPulandoDoMar);
  }

  const estaGuardado = (mob) => mob.estado === estadoGuardado;
  // Mais bichos deste tipo, guardados. Devolve os que entraram
  function criarMais(idDoTipo, quantidade) {
    const novos = [];
    for (let i = 0; i < quantidade; i++) {
      const mob = deReserva.get(idDoTipo)?.pop() ?? criarMob(idDoTipo, 0, 0, undefined, opcoes);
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

  return { mobs, eventos, trocarTipos, montarUmTipo, lerTiposDaIlha, atualizar, reiniciar, guardarTodos, guardarMortos, chamarMob, criarMais, guardarMob, estaGuardado, terminarPuloDoMar };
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
const podeTerAVez = (mob) => mob.estado === estadoPerseguindo && mob.tempoCego <= 0 && mob.podeSerAcertado && mob.modelo.visible;

function criarMob(idDoTipo, x, z, y, opcoes) {
  const tipo = TIPOS_DE_MOB[idDoTipo];
  const { modelo, partes } = tipo.criarModelo(opcoes);
  const regras = tipo.regras;
  modelo.position.set(x, y ?? obterAlturaDoChao(x, z), z);
  modelo.scale.setScalar(regras.escala);
  const mob = {
    idDoTipo, // de TIPOS_DE_MOB
    modelo,
    escala: regras.escala,
    tranco: 0, // 1 logo depois de apanhar; volta a 0 em DURACAO_DO_TRANCO
    partes,
    regras,
    posarModelo: tipo.posar,
    mostrarBrilho: criarBrilhoDoAviso(modelo), // enquanto avisa que vai atacar
    casa: { x, z, y: modelo.position.y },
    x,
    z,
    raio: regras.raio,
    vida: regras.vidaMaxima, // golpes que ainda faltam para derrotar (versão 1.0.6)
    tempoSemApanhar: 0, // segundos desde o último golpe (as estrelinhas somem aos poucos)
    angulo: Math.random() * Math.PI * 2,
    estado: estadoGuardado,
    tempoNoEstado: 0,
    fasePasso: 0,
    corrida: 0,
    aviso: 0,
    caido: 0, // 1: jogado para cima (só os que voam mudam de pose)
    alturaDoVoo: null, // a do corpo de quem voa; null: a da pose, na hora
    soprando: 0, // 0 a 1: a pose de soprar
    bafo: 0, // 1 quando sai uma bolha, e vai a 0
    sopro: criarSopro(), // o desenho das bolhas (tirosDosMobs.js) ou para onde vai o jato (jatoDeAgua.js)
    empurraoX: 0,
    empurraoZ: 0,
    podeSerAcertado: true,
    tempoVivo: 0, // segundos desde que foi criado (para ondular parado)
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
    tempoAtordoado: 0, // > 0: atordoado (estrelinhas); conta só no chão
    tempoCego: 0, // > 0: com tinta nos olhos
    pingosDeTinta: null,
    estrelinhas: null,
    estaPego: false, // na mão do jogador (versão 0.20.69, mobPego.js)
    capturado: false, // é do jogador (versão 0.20.70)
    estaNocauteado: false, // 3 estrelas: atordoado, esperando ser pego (versão 1.0.12)
    aoSerCapturado: null, // a tela coloca: (mob) => conta para a onda
    aoSerSoltoPeloJogador: null, // a tela coloca: (mob) => volta a contar na onda
    noComboNoAr: false, // o combo no ar o leva (versão 1.1.26, comboNoAr.js)
    // Jogado para cima; o tonto continua tonto. Atacando, ele não sai do chão. Devolve se subiu
    serLancado() {
      if (estaAtacando(mob)) return false;
      mob.noComboNoAr = true;
      mob.tranco = 1;
      if (!mob.estaNocauteado) mudarDeEstado(mob, estadoNoAr);
      return true;
    },
    // Chamado pelo combate (a mesma forma dos chefes). Versão 1.0.6 (decisão do dono): sem vida;
    // todo golpe que acerta acende uma estrelinha e o último derrota (o tamanho do dano não importa).
    // dano 0: só o tranco, sem estrela nem trava.
    // golpes (versão 1.0.28): quantos pontos de vida ele tira
    receberGolpe(dano, frenteX = 0, frenteZ = 0, forca = 0, valor = DANO_DE_UM_GOLPE) {
      const golpes = Math.round(valor);
      if (!mob.podeSerAcertado) return;
      mob.tranco = 1;
      if (dano <= 0) return;
      // Versão 1.0.13 (pedido do dono): nocauteado que apanha do bicho da mão voa para fora da
      // ilha (a tela acha o ponto no mar: aoApanharNocauteado). Sem a tela, só o tranco.
      if (mob.estaNocauteado) {
        if (mob.noComboNoAr) return; // no combo no ar, só o golpe final o joga no mar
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
      if (estaAtacando(mob)) return; // o ataque continua
      // Os outros golpes: trava um instante
      if (mob.tempoAtordoado > 0) return; // já atordoado: continua (o golpe não encurta)
      if (estaNoAr(mob.modelo.position)) mudarDeEstado(mob, estadoNoAr); // no ar: cai sem atacar
      else mudarDeEstado(mob, estadoTravado);
    },
    // A tinta do polvo que o jogador segura (versão 1.1.37, golpeEspalhado.js): ele não enxerga e não ataca
    cegar() {
      if (!mob.podeSerAcertado || mob.estaNocauteado) return;
      mob.tempoCego = DURACAO_DA_CEGUEIRA;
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
      mob.tempoCego = 0;
      mob.aviso = 0;
      mob.soprando = 0;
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
    // O jogador pegou outro no lugar dele (versão 1.1.37, mobPego.js)
    sumirNaFumaca() {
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
  mob.estrelinhas = criarEstrelinhas(modelo, (regras.alturaDoNumero + 0.15) / regras.escala, regras.escala, 1, ESTRELAS_DO_NOCAUTE);
  mob.pingosDeTinta = criarPingosDeTinta(opcoes);
  mob.pingosDeTinta.position.y = (regras.alturaDoNumero + 0.15) / regras.escala; // no lugar das estrelinhas
  modelo.add(mob.pingosDeTinta);
  mob.barrinhaDeVida = criarBarrinhaDeVida(modelo, (regras.alturaDoNumero + 0.3) / regras.escala, regras.escala);
  if (regras.voa) {
    mob.sombra = criarSombraDoVoador();
    modelo.add(mob.sombra);
    mob.emCimaDaCabeca = [mob.estrelinhas.grupo, mob.pingosDeTinta, mob.barrinhaDeVida.grupo].map((grupo) => ({ grupo, altura: grupo.position.y }));
  }
  return mob;
}

// A sombra no chão, embaixo de quem voa. A mesma forma e o mesmo material para todos
let formaDaSombra = null;
function criarSombraDoVoador() {
  formaDaSombra ??= { geometria: new THREE.CircleGeometry(SOMBRA_DO_VOADOR.raio, 10).rotateX(-Math.PI / 2), material: criarMaterialDeMancha(0x000000, SOMBRA_DO_VOADOR.opacidade) };
  const sombra = new THREE.Mesh(formaDaSombra.geometria, formaDaSombra.material);
  sombra.position.y = 0.06;
  sombra.renderOrder = 1;
  sombra.frustumCulled = false;
  return sombra;
}

// Três pingos de tinta rodando em cima da cabeça de quem está cego. Um desenho só, o mesmo para todos
let formaDosPingos = null;
function criarPingosDeTinta(opcoes) {
  if (!formaDosPingos) {
    const pingo = criarPecaPorAneis([
      { y: -0.09, pontos: anelRedondo(7, 0.035, 0.035), luz: 0.8 }, { y: -0.03, pontos: anelRedondo(7, 0.075, 0.075), luz: 1 },
      { y: 0.05, pontos: anelRedondo(7, 0.045, 0.045), luz: 1.2 }, { y: 0.15, pontos: [[0, 0]], luz: 1.4 },
    ]);
    const tinta = juntarGeometrias([0, 1, 2].map((i) => {
      const angulo = (i / 3) * Math.PI * 2;
      return { geometria: pingo, matriz: new THREE.Matrix4().makeTranslation(Math.cos(angulo) * 0.24, 0, Math.sin(angulo) * 0.24) };
    }));
    formaDosPingos = { tinta, contorno: criarGeometriaDoContorno(tinta, CONTORNO_DO_CORPO) };
  }
  const grupo = new THREE.Group();
  grupo.add(new THREE.Mesh(formaDosPingos.tinta, obterMaterial(0x8a4cff, opcoes, { brilho: 0x4a1cc0 })), new THREE.Mesh(formaDosPingos.contorno, obterMaterialDoContorno(opcoes)));
  grupo.visible = false;
  return grupo;
}

const estaAtacando = (mob) => ESTADOS_QUE_OCUPAM_A_VEZ.has(mob.estado);
function mudarDeEstado(mob, novoEstado) {
  mob.estado = novoEstado;
  mob.tempoNoEstado = 0;
}

// ---------- Estados ----------

// Corre atrás do jogador
function estadoPerseguindo(mob, contexto, segundos) {
  const regras = mob.regras;
  const distancia = medirDistanciaAteOJogador(mob, contexto);
  // Cego de tinta: fica no lugar, procurando de um lado para o outro
  if (mob.tempoCego > 0) {
    mob.angulo += Math.sin(mob.tempoCego * 5) * 5 * segundos;
    mob.modelo.rotation.y = mob.angulo;
    andar(mob, 0, 0, 0, segundos, contexto);
    posar(mob, segundos, 0.4);
    return;
  }
  if (obedecerOrdens(mob, distancia, contexto, segundos)) return;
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


// Sala de testes (versão 1.1.18): dá o golpe pedido, se for do tipo dele, ou fica parado. Devolve se obedeceu
function obedecerOrdens(mob, distancia, contexto, segundos) {
  const golpe = ordens.golpeDoBicho;
  const ehComEle = golpe?.tipo === mob.idDoTipo;
  if (!ehComEle && !ordens.estaParado) return false;
  const paraX = contexto.posicaoDoJogador.x - mob.x;
  const paraZ = contexto.posicaoDoJogador.z - mob.z;
  if (ehComEle && distancia >= mob.regras.distanciaParaAtacar) {
    andar(mob, paraX, paraZ, mob.regras.velocidadeCorrendo, segundos, contexto);
    posar(mob, segundos, 1);
    return true;
  }
  virarPara(mob, paraX, paraZ, segundos);
  posar(mob, segundos, 0);
  if (!ehComEle || !pegarVezDeAtacar(contexto)) return true;
  pegarOrdem('golpeDoBicho');
  mudarDeEstado(mob, estadoAvisando);
  return true;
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
  mob.soprando = 0;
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
  mob.soprando = 0;
  andar(mob, 0, 0, 0, segundos, contexto);
  posar(mob, segundos, 0);
  if (mob.tempoNoEstado >= DURACAO_DA_TRAVA) voltarALutar(mob);
}

// Para, mira no jogador, se dobra todo e brilha (o aviso do ataque)
function estadoAvisando(mob, contexto, segundos) {
  virarPara(mob, contexto.posicaoDoJogador.x - mob.x, contexto.posicaoDoJogador.z - mob.z, segundos);
  andar(mob, 0, 0, 0, segundos, contexto);
  const tempoDeAviso = mob.regras.tempoDeAviso * MULTIPLICADOR_DO_TEMPO_DE_AVISO;
  const proporcao = Math.min(mob.tempoNoEstado / tempoDeAviso, 1);
  mob.aviso = proporcao;
  // Treme um pouco no fim do aviso
  mob.modelo.position.x = mob.x + (proporcao > 0.7 ? Math.sin(mob.tempoNoEstado * 90) * 0.02 : 0);
  posar(mob, segundos, 0);
  if (proporcao < 1) return;
  contexto.comecarSopro(mob);
  mudarDeEstado(mob, estadoSoprando);
}

for (const estado of [estadoAvisando, estadoSoprando]) ESTADOS_QUE_OCUPAM_A_VEZ.add(estado);

// ---------- Pego pelo jogador (versão 0.20.69, decisão do dono) ----------
// Enquanto está na mão (ou embaixo do jogador, montado), quem move o mob é o combate: aqui ele só faz a pose.
function estadoPego(mob, contexto, segundos) {
  posar(mob, segundos, 0);
}

// Sopra as bolhas, uma por uma, virando o corpo para onde vai cada uma
const TEMPO_FICANDO_EM_PE = 0.15; // segundos antes da primeira
function estadoSoprando(mob, contexto, segundos) {
  mob.aviso = Math.max(0, mob.aviso - segundos * 8);
  mob.soprando = Math.min(1, mob.soprando + segundos * 8);
  andar(mob, 0, 0, 0, segundos, contexto);
  if (mob.tempoNoEstado >= TEMPO_FICANDO_EM_PE) {
    if (contexto.soprar(mob, segundos) > 0) mob.bafo = 1;
    mob.modelo.rotation.y = mob.angulo;
  }
  posar(mob, segundos, 0);
  if (mob.sopro.feitas >= mob.sopro.quantidade) mudarDeEstado(mob, estadoRecuperando);
}

// Depois de soprar, fica parado um tempo: a hora boa para pegar ou bater
function estadoRecuperando(mob, contexto, segundos) {
  const tempoDeRecuperar = mob.regras.tempoDeRecuperar * (contexto.chefeEstaLutando ? MULTIPLICADOR_DO_DESCANSO_COM_CHEFE : 1);
  const proporcao = Math.min(mob.tempoNoEstado / tempoDeRecuperar, 1);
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
  mob.soprando = 0;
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
  mob.soprando = 0;
  mob.tranco = 0;
  mob.modelo.scale.setScalar(mob.escala);
  mob.modelo.visible = false;
  // Os do mapa ficam "mortos" até o jogador entrar de novo; os invocados voltam a ficar guardados
  mudarDeEstado(mob, estadoMorto);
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
  const alturaDoAcerto = voo.alvo.ficha?.alturaDoAcerto?.(voo.alvo) ?? ALTURA_DO_ACERTO_NO_ALVO;
  const paraY = (voo.alvo.modelo?.position.y ?? 0) + (alvoEscondido ? voo.alvo.ficha.alturaDoAcertoEscondido ?? alturaDoAcerto : alturaDoAcerto);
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

// Mob guardado (escondido) esperando a vez de ser chamado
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
  mob.alturaDoVoo = null;
  mob.modelo.position.set(x, altura, z);
  mob.noComboNoAr = false;
  soltarNoAr(mob.modelo.position);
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
  mob.empurraoX = 0;
  mob.empurraoZ = 0;
  mob.tranco = 0;
  mob.tempoAtordoado = 0;
  mob.tempoCego = 0;
  mob.tempoPerto = 0;
  mob.modelo.rotation.x = 0;
}

// Atordoa por "duracao" segundos: o ataque é cortado.
// No ar, fica atordoado quando bater no chão (estadoNoAr).
// Tonto com as estrelas girando, esperando ser pego
function nocautear(mob) {
  tocarEstrelaAparecendo(ESTRELAS_DO_NOCAUTE);
  mob.estaNocauteado = true;
  mob.tempoCego = 0;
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
  mob.vida = 1;
  mob.tempoSemApanhar = 0;
  mob.estrelinhas.zerar();
  mob.barrinhaDeVida.zerar();
}

// Depois de um ataque, de cair ou do atordoamento: volta a lutar. A fuga com vida baixa saiu na
// versão 0.20.65 (decisão do dono).
function voltarALutar(mob) {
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

const caminho = { x: 0, z: 0 }; // reaproveitado
// Anda até o ponto a (ateX, ateZ) metros dele com a velocidade pedida, contornando as pedras e o mar.
// Velocidade 0: fica parada (a corrida da pose vai diminuindo).
function andar(mob, ateX, ateZ, velocidade, segundos, contexto) {
  if (velocidade > 0 && Math.hypot(ateX, ateZ) > 0.0001) {
    const { x: direcaoX, z: direcaoZ } = acharCaminhoPelosBlocos(mob.x, mob.z, mob.x + ateX, mob.z + ateZ, caminho);
    const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
    virarPara(mob, direcaoX, direcaoZ, segundos);
    const distancia = velocidade * medirRitmoNoChao(mob, contexto) * segundos;
    moverMob(mob, (direcaoX / tamanho) * distancia, (direcaoZ / tamanho) * distancia, 1, contexto);
    mob.fasePasso += distancia * PASSOS_POR_METRO / mob.escala; // bicho grande: passada mais longa
  }
}

// Na lama o bicho também anda devagar (versão 1.0.48); os golpes dele não mudam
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
  if (mob.estado !== estadoAvisando && mob.estado !== estadoSoprando) mob.aviso = Math.max(0, mob.aviso - segundos * 4);
  if (mob.estado !== estadoSoprando) mob.soprando = Math.max(0, mob.soprando - segundos * 4);
  mob.bafo = Math.max(0, mob.bafo - segundos * 9);
  mob.caido = mob.noComboNoAr || mob.estado === estadoNoAr ? 1 : 0; // no ar ou voando longe: de asas caídas
  mob.posarModelo(mob.partes, mob);
  if (mob.regras.voa) acertarAlturaDoVoo(mob, segundos);
}

// Depois da pose: abaixa o corpo de quem voa até onde o tapa alcança, faz ele cair aos poucos quando fica tonto e leva
// junto o que fica em cima da cabeça
function acertarAlturaDoVoo(mob, segundos) {
  const { corpo } = mob.partes;
  const daPose = corpo.position.y;
  const noAr = THREE.MathUtils.clamp((daPose - ALTURA_DO_CORPO_CAIDO) / 0.3, 0, 1);
  const pedida = daPose - DESCE_DO_VOO * noAr;
  if (mob.alturaDoVoo === null || mob.estaPego) mob.alturaDoVoo = pedida;
  else mob.alturaDoVoo += (pedida - mob.alturaDoVoo) * (1 - Math.exp(-RAPIDEZ_DE_CAIR * segundos));
  corpo.position.y = mob.alturaDoVoo;
  const desceu = Math.min(0, mob.alturaDoVoo - ALTURA_DO_CORPO_VOANDO);
  for (const { grupo, altura } of mob.emCimaDaCabeca) grupo.position.y = altura + desceu;
  mob.sombra.visible = mob.podeSerAcertado && !estaNoAr(mob.modelo.position);
}

// Mobs não entram uns nos outros nem dentro do jogador e, desde a versão 1.0.84 (pedido do dono),
// ficam longe uns dos outros e do chefe: quem está solto se afasta andando. Quem está no meio de um
// ataque ou tonto não sai do lugar (os outros é que saem), mas também não entra em ninguém.
function separarMobs(mobs, contexto, segundos) {
  const chefe = contexto.lerChefe();
  const passoMaximo = VELOCIDADE_AO_SE_AFASTAR * segundos;
  for (const mob of mobs) {
    if (!mob.podeSerAcertado || !mob.modelo.visible || mob.noComboNoAr) continue;
    // O jogador não empurra o mob (versão 0.20.15, decisão do dono): quem sai é o jogador
    const estaNaMesmaAltura = Math.abs(mob.modelo.position.y - contexto.posicaoDoJogador.y) < ALTURA_PARA_SE_EMPURRAR;
    if (estaNaMesmaAltura) afastarJogadorDoInimigo(contexto, mob.x, mob.z, mob.raio + DISTANCIA_MINIMA_DO_JOGADOR);
    const estaSolto = mob.estado === estadoPerseguindo || mob.estado === estadoAparecendo;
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
