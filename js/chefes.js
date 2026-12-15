// Chefes (GDD 12.1): cada chefe é uma máquina de estados, um estado por função.
// IA inspirada nos monstros grandes de caçada: o chefe escolhe o golpe pela POSIÇÃO do jogador,
// tem HUMORES (fúria e cansaço), PARTES do corpo que quebram, e com pouca vida manca.
// A fuga e o sono com pouca vida saíram na versão 0.20.6 (decisão do dono): luta até o fim.
// Derrotado, o corpo fica no chão e as partes só saem batendo nele (corpos.js, versão 0.20.6).
//
// Fichas (versão 0.20.1): a IA é uma só para todos os chefes. O que muda de um para o outro
// (números, modelo, ataques, pesos da escolha, poses do aviso, partes que caem) fica na FICHA
// do chefe. Aqui está a ficha do Capelobo (o primeiro chefe, etapa 11); a da Mula-sem-cabeça
// fica em chefeMula.js e usa as peças exportadas daqui.
// O tropeço (o chefe cambaleava a cada tanto de dano numa parte) saiu na versão 0.20.1
// (decisão do dono).
//
//   patrulhando ──vê o jogador──▶ perseguindo ──escolhe pela posição──▶ telegrafando ──▶ atacando
//                                   │  ▲  ▲                                                │
//                                   │  │  ├──── recuperando ◀──────────────────────────────┤
//                                   │  │  └──── preso (garras cravadas no chão) ◀───────────┘ (garrada)
//                                   │  ├── virando / aproximando (ações sem golpe)
//                                   │  └── rugindo (entra em fúria)
//   vida zerada ▶ derrotado (cai; o corpo fica com as partes, que saem batendo nele)
//
// Sem barra de vida: o jogador lê o corpo do chefe (machucados, olhos vermelhos na fúria,
// baba no cansaço, manca com pouca vida, partes quebradas).
//
// TODOS os números de ajuste do Capelobo ficam aqui no topo.
import * as THREE from 'three';
import {
  criarModeloDoCapelobo, posarCapelobo, ALCANCE_DA_LINGUA, posarAgarraoDoCapelobo, acharPontoDoAgarraoDoCapelobo,
} from './capelobo.js';
import { manterDentroDoMapa, afastarJogadorDoInimigo } from './jogador.js';
import { obterAlturaDoChao, acharDirecaoDoCaminho, ALTURA_A_MAIS_PARA_ACERTAR_CHEFES } from './terreno.js';
import { criarCorpo } from './corpos.js';
import { mostrarMachucados, criarBafo, soltarNuvem, atualizarBafo, esconderBafo } from './efeitosDoChefe.js';
import {
  criarHumores, reiniciarHumores, estaFurioso, estaCansado, verificarGatilhoDaFuria, comecarFuria,
  atualizarHumores, medirRitmoDoHumor, medirMultiplicadorDeDano, medirPausaEntreAtaques,
} from './humoresDoChefe.js';
import {
  criarPartesDoCorpo, reiniciarPartesDoCorpo, contarPartesQuebradas, acharParteAtingida, registrarDanoNaParte,
} from './partesDoChefe.js';

// ======================================================================
// Todos os chefes (versão 0.20.50, decisão do dono)
// ======================================================================

// Com o dobro da vida. Na versão 0.20.50 também ficaram 1,5 vez maiores; na 0.20.51 (decisão do
// dono) voltaram ao tamanho de antes (ESCALA_DOS_CHEFES = 1), mas o tamanho continua ajustável: para tudo: a IA de cada chefe mede as
// distâncias no tamanho antigo (o jogador é "visto" 1,5 vez mais perto, ver
// obterContextoDoChefe), então os alcances, as zonas e as distâncias de ataque crescem junto.
export const ESCALA_DOS_CHEFES = 1; // versão 0.20.51: de volta ao tamanho de antes (na 0.20.50 era 1,5)
const MULTIPLICADOR_DA_VIDA_DOS_CHEFES = 2;

// Contra-ataque: levou GOLPES_PARA_O_CONTRA_ATAQUE seguidos (menos de JANELA_DOS_GOLPES_SEGUIDOS
// entre um e outro) enquanto andava, virava ou se recuperava: ataca na hora, sem esperar a
// pausa nem a recarga, com o aviso mais curto.
const GOLPES_PARA_O_CONTRA_ATAQUE = 4;
const JANELA_DOS_GOLPES_SEGUIDOS = 2; // segundos
const PROPORCAO_DO_AVISO_NO_CONTRA_ATAQUE = 0.55;

// Agarrão: com o jogador no ar e perto, empina (aviso curto), agarra, aperta duas vezes e
// arremessa longe. Se o jogador já tiver caído ou saído do alcance, erra e fica parado um pouco.
// (Distâncias no tamanho antigo, como as outras; dano antes da metade dos chefes.)
const AGARRAO = {
  alcance: 3.0,
  alturaMinimaDoJogador: 0.5, // metros acima do chão para contar como "no ar"
  tempoDeAviso: 0.35,
  recarga: 5,
  tempoSegurando: 1.1,
  momentosDosApertos: [0.35, 0.7],
  danoDoAperto: 8,
  danoDoArremesso: 22,
  tempoParadoQuandoErra: 0.9,
  // Animação (versão 0.20.51)
  tempoDeFechar: 0.15, // braços / boca fecham em volta do jogador
  duracaoDoAperto: 0.12, // meia duração do tranco de cada aperto
  tempoDoArremesso: 0.25, // balanço antes de soltar
};
const ALTURA_DO_PEITO_DO_JOGADOR = 0.9; // do pé ao peito: o chefe segura por aqui
const pontoDoAgarrao = new THREE.Vector3();

// ======================================================================
// Números de ajuste do Capelobo [PROPOSTA]
// ======================================================================

const REGRAS_DO_CAPELOBO = {
  nome: 'Capelobo',
  vidaMaxima: 3000, // versão 0.20.15: o dobro (antes 1500)
  raio: 0.9,
  alturaDoNumero: 3.1, // onde aparecem o dano e o "!"
  velocidadeAndando: 1.2,
  velocidadeCorrendo: 2.8, // bem mais lento que o jogador (5,5)
  velocidadeDeVirar: 3, // vira devagar: dá para rodear
  raioDaPatrulha: 3,
  distanciaDeVisao: 9,
  distanciaMinimaDoJogador: 1.5,
  // Couro grosso: fora da janela de vulnerabilidade leva só metade do dano
  proporcaoDoDanoProtegido: 0.5,
  pausaEntreAtaques: 0.5, // segundos andando antes de poder atacar de novo
  vidaPerdidaComTodosOsMachucados: 0.85, // perdeu 85%: todos os machucados à mostra
};

// ---------- Escolha do ataque pela posição do jogador ----------
// Zona: frente (até 50° da frente dele), trás (mais de 130°) ou lado (o resto).
const COSSENO_DA_FRENTE = Math.cos(THREE.MathUtils.degToRad(50));
const COSSENO_DE_TRAS = Math.cos(THREE.MathUtils.degToRad(130));
// Distância: perto, médio ou longe
const DISTANCIA_PERTO = 3;
const DISTANCIA_MEDIA = 5.5;
// Pesos de cada ação em cada situação (sorteio: peso maior = mais chance). Ataques em recarga
// ficam de fora. "virar" e "aproximar" são ações sem golpe.
const ESCOLHAS_DE_LONGE = { investida: 5, lingua: 2, aproximar: 3 };
const ESCOLHAS_POR_SITUACAO = {
  'frente-perto': { garraRapida: 5, garrada: 3 },
  'frente-medio': { lingua: 5, garrada: 2 }, // garrada de longe: dá um passo no aviso
  'frente-longe': ESCOLHAS_DE_LONGE,
  'lado-perto': { patadaDeLado: 5, garraRapida: 2 },
  'lado-medio': { virar: 3, aproximar: 2 },
  'lado-longe': ESCOLHAS_DE_LONGE,
  'atras-perto': { rabada: 6, virar: 2 },
  'atras-medio': { virar: 3, aproximar: 2 },
  'atras-longe': ESCOLHAS_DE_LONGE,
};

// Cada ataque: quanto tempo avisa, recarga (segundos até poder usar de novo) e dano.
// giraNoAviso: vira para o jogador durante o aviso. distanciaIdeal: no aviso, anda para a
// frente até ficar a essa distância do jogador (no máximo AVANCO_MAXIMO_NO_AVISO metros).
const ATAQUES_DO_CAPELOBO = {
  // Garra rápida: dano de CADA uma das duas patadas (decisão do dono, versão 0.19.7)
  garraRapida: { tempoDeAviso: 0.45, recarga: 3, dano: 12, giraNoAviso: true },
  garrada: { tempoDeAviso: 0.85, recarga: 2.5, dano: 25, giraNoAviso: true, distanciaIdeal: 2.4 },
  lingua: { tempoDeAviso: 0.6, recarga: 4, dano: 15, giraNoAviso: true, distanciaIdeal: 4.0 },
  investida: { tempoDeAviso: 0.9, recarga: 7, dano: 20, giraNoAviso: true },
  rabada: { tempoDeAviso: 0.6, recarga: 5, dano: 18, giraNoAviso: false },
  patadaDeLado: { tempoDeAviso: 0.45, recarga: 3.5, dano: 16, giraNoAviso: false },
};
const AVANCO_MAXIMO_NO_AVISO = 3;

// Garrada: as garras caem neste círculo na frente dele
const DISTANCIA_DA_GARRADA = 2.0;
const RAIO_DA_GARRADA = 1.4;
const MOMENTO_DO_IMPACTO_DA_GARRADA = 0.12;
const TEMPO_PRESO = 2.8;
const TEMPO_PARA_SOLTAR_AS_GARRAS = 0.45;
// Investida
const VELOCIDADE_DA_INVESTIDA = 10;
const TEMPO_MAXIMO_DA_INVESTIDA = 1.3;
const TEMPO_TONTO_DEPOIS_DA_INVESTIDA = 1.4;
// Língua
const TEMPO_DA_LINGUA_ESTICANDO = 0.18;
const TEMPO_DA_LINGUA_ESTICADA = 0.12;
const TEMPO_DA_LINGUA_VOLTANDO = 0.3;
const LARGURA_DA_LINGUA = 0.7;
const TEMPO_RECUPERANDO = 0.6;
// Garra rápida: patada com a direita, depois com a esquerda
const MOMENTOS_DAS_PATADAS = [0.1, 0.4]; // segundos depois do aviso (0,3 s entre uma e outra)
const DURACAO_DA_PATADA = 0.12; // tempo do braço indo de trás para a frente
const ALCANCE_DA_PATADA = 2.8;
const AVANCO_ENTRE_AS_PATADAS = 1.6; // metros que ele anda para a frente até a segunda patada
const TEMPO_RECUPERANDO_DA_GARRA_RAPIDA = 0.5;
// Rabada: gira uma volta inteira varrendo com o rabo
const DURACAO_DA_RABADA = 0.5;
const ALCANCE_MINIMO_DA_RABADA = 1.0;
const ALCANCE_MAXIMO_DA_RABADA = 3.4;
const LARGURA_DO_RABO_EM_ANGULO = 0.3; // folga (radianos) para o rabo pegar o jogador
const TEMPO_RECUPERANDO_DA_RABADA = 0.7;
// Patada de lado: costas da mão varrendo para fora, do lado do jogador
const DURACAO_DO_TAPA = 0.15;
const ALCANCE_DA_PATADA_DE_LADO = 2.8;
const TEMPO_RECUPERANDO_DA_PATADA_DE_LADO = 0.5;
// Ações sem golpe
const MULTIPLICADOR_DO_GIRO_RAPIDO = 3; // "virar": gira no lugar 3x mais rápido que andando
const TEMPO_MAXIMO_VIRANDO = 0.7;
const ANGULO_PARA_PARAR_DE_VIRAR = 0.25;
const TEMPO_APROXIMANDO = 1.2;
const MULTIPLICADOR_DA_VELOCIDADE_APROXIMANDO = 1.5;

// ---------- Humores (humoresDoChefe.js) ----------
const REGRAS_DOS_HUMORES = {
  vidaPerdidaParaFuria: [0.35, 0.7], // ruge e entra em fúria ao perder 35% e 70% da vida
  duracaoDaFuria: 40,
  ritmoNaFuria: 1.25, // 25% mais rápido
  multiplicadorDeDanoNaFuria: 1.2, // 20% mais dano
  proporcaoDaPausaNaFuria: 0.4, // pausa entre ataques bem menor
  tempoLutandoAteCansar: 90, // depois de 90 s lutando (sem fúria), cansa
  duracaoDoCansaco: 20,
  ritmoCansado: 0.7, // 30% mais lento
};
const CHANCE_DA_GARRADA_FALHAR_CANSADO = 0.4; // cansado: a garrada pode errar o chão (sem dano)
const TEMPO_TONTO_DA_GARRADA_QUE_FALHOU = 1.2; // errou: fica parado, sem prender as garras
const DURACAO_DO_RUGIDO = 1.6;
const MOMENTO_DO_RUGIDO = 0.35; // quando o rugido sai (a câmera treme)
const TREMOR_DO_RUGIDO = 0.35;
// Ofego/baba: respirações por segundo e uma nuvem de bafo a cada uma
const RESPIRACOES_POR_SEGUNDO_CANSADO = 2.2;
const SUAVIDADE_DO_CANSACO = 3; // quão rápido entra na pose de cansado
// Vida baixa (versão 0.20.16, decisão do dono): abaixo de 15% o chefe solta uma fumacinha
// pela boca a cada respiração. Só visual: não muda pose, ritmo nem ataques.
const PROPORCAO_DE_VIDA_OFEGANTE = 0.15;
const INTERVALO_DO_BAFO_DA_VIDA_BAIXA = 0.5; // segundos entre uma fumacinha e outra

// ---------- Partes do corpo (partesDoChefe.js) ----------
// Cada parte quebra uma vez só. O rabo não quebra mais (versão 0.20.21, decisão do dono).
const REGRAS_DAS_PARTES = {
  cabeca: { danoParaQuebrar: 260 }, // o anel de latão do focinho cai
  pataDireita: { danoParaQuebrar: 220 }, // a garra do meio quebra
  pataEsquerda: { danoParaQuebrar: 220 },
};
const TREMOR_DA_PARTE_QUEBRANDO = 0.3;
const GARRAS_POR_PARTE_QUEBRADA = 1; // cada parte quebrada rende +1 garra no fim da luta

// ---------- Vida baixa ----------
const PROPORCAO_DE_VIDA_MANCANDO = 0.25; // abaixo disso manca
const MULTIPLICADOR_DA_VELOCIDADE_MANCANDO = 0.65;

// ---------- Derrota ----------
const DURACAO_DA_QUEDA = 0.8;
const MOMENTO_DE_SOLTAR_AS_PARTES = 1.0; // o corpo fica com as partes a partir daqui
const PASSOS_POR_METRO = 2.2; // passada (a ficha pode trocar)

// ======================================================================

export function criarCapelobo(cena, x, z, opcoes) {
  return criarChefe(cena, x, z, opcoes, FICHA_DO_CAPELOBO);
}

// Cria um chefe a partir da ficha dele (ver FICHA_DO_CAPELOBO, no fim deste arquivo)
export function criarChefe(cena, x, z, opcoes, ficha) {
  const { modelo, partes, machucados, mostrarFuria, mostrarParteQuebrada } = ficha.criarModelo(opcoes);
  modelo.rotation.order = 'YXZ'; // a inclinação do agarrão (x) é no corpo dele, depois de virar (y)
  cena.add(modelo);
  const bafo = criarBafo(cena);
  // Maior e com mais vida (versão 0.20.50): corpo, altura do número e vida
  const regras = {
    ...ficha.regras,
    vidaMaxima: ficha.regras.vidaMaxima * MULTIPLICADOR_DA_VIDA_DOS_CHEFES,
    raio: ficha.regras.raio * ESCALA_DOS_CHEFES,
    alturaDoNumero: ficha.regras.alturaDoNumero * ESCALA_DOS_CHEFES,
  };
  // Corpo no chão depois da derrota: as partes saem batendo nele
  const corpo = criarCorpo(modelo, regras.raio, regras.alturaDoNumero * 0.4);
  const nomesDosAtaques = Object.keys(ficha.ataques);
  const regrasDosHumores = ficha.regrasDosHumores || REGRAS_DOS_HUMORES;

  const chefe = {
    nome: regras.nome,
    ehFeminino: Boolean(regras.ehFeminino), // "A Mula ... DERROTADA!"
    regras,
    ficha,
    regrasDosHumores,
    modelo,
    partes,
    corpo,
    casa: { x, z },
    x,
    z,
    raio: regras.raio,
    escala: ESCALA_DOS_CHEFES,
    alturaAMaisDoAlvo: ALTURA_A_MAIS_PARA_ACERTAR_CHEFES * ESCALA_DOS_CHEFES, // dá para acertar pulando (versão 0.20.49)
    // Contra-ataque e agarrão (versão 0.20.50)
    golpesSeguidos: 0,
    tempoDesdeOUltimoGolpe: 99,
    estaContraAtacando: false,
    recargaDoAgarrao: 0,
    apertosDados: 0,
    contextoReal: null, // ver obterContextoDoChefe
    contextoDoChefe: null,
    alturaDoNumero: regras.alturaDoNumero,
    vidaMaxima: regras.vidaMaxima,
    vida: regras.vidaMaxima,
    angulo: Math.PI,
    estado: estadoPatrulhando,
    tempoNoEstado: 0,
    viuOJogador: false,
    foiDerrotado: false,
    podeSerAcertado: true,
    patadasDadas: 0,
    ataqueAtual: null,
    jaAcertou: false,
    direcaoX: 0, // direção travada do ataque
    direcaoZ: 1,
    recargas: Object.fromEntries(nomesDosAtaques.map((nome) => [nome, 0])),
    pausaAteAtacar: 0,
    destino: null,
    tempoDeEspera: 0,
    tranco: 0, // 0 a 1: encolhe um pouco ao levar golpe
    // Humores e partes do corpo
    humores: criarHumores(),
    furiaAMostra: false,
    partesDoCorpo: criarPartesDoCorpo(Object.keys(ficha.regrasDasPartes)),
    tremorPendente: 0, // tremor de câmera pedido fora do atualizar (parte quebrando)
    // Detalhes de cada ataque
    avancoNoAviso: 0, // metros a andar no aviso (garrada e língua de longe)
    ladoDaPatada: 'Direita', // patada de lado: 'Direita' ou 'Esquerda' (lado dele)
    sentidoDaRabada: 1,
    anguloNoComecoDaRabada: 0,
    garradaVaiFalhar: false,
    // Vida baixa
    estaMancando: false,
    // Ofego e baba
    cansaco: 0, // 0 a 1, suavizado (para a pose de cansado entrar aos poucos)
    tempoDoOfego: 0,
    respiracoesDadas: 0,
    pose: { ...ficha.poseInicial, fasePasso: 0, corrida: 0, tremida: 0, cansaco: 0, faseDoOfego: 0, ruge: 0, manca: 0, dorme: 0, inclinacao: 0 },
    aoLevarGolpe: null, // a tela coloca aqui: mostrar o número do dano
    aoSerDerrotado: null, // a tela coloca aqui: mostrar o aviso de vitória

    // Chamado pelo combate (mesma forma dos bonecos e mobs)
    // forca: 0 (golpe fraco) a 1 (golpe forte): só o tranco visual muda.
    // Sem tipos de dano nem fraquezas (versão 0.20.21, decisão do dono): todo golpe vale o dano normal.
    receberGolpe(dano, frenteX, frenteZ, forca = 0) {
      if (!chefe.podeSerAcertado) return;
      const protecao = chefe.estado.ehVulneravel ? 1 : regras.proporcaoDoDanoProtegido;
      const danoReal = Math.round(dano * protecao);
      chefe.vida -= danoReal;
      chefe.tranco = 0.6 + 0.4 * forca;
      atualizarMachucados(chefe, machucados);
      chefe.aoLevarGolpe?.(danoReal, chefe);

      // A parte do corpo que levou o golpe
      const nomeDaParte = acharParteAtingida(chefe.angulo, frenteX, frenteZ, COSSENO_DA_FRENTE, COSSENO_DE_TRAS);
      // Chefe sem aquela parte (ex.: os gigantes não têm partes que quebram): nada quebra
      const parte = chefe.partesDoCorpo[nomeDaParte];
      const quebrou = parte && registrarDanoNaParte(parte, danoReal, ficha.regrasDasPartes[nomeDaParte]);
      if (quebrou) {
        mostrarParteQuebrada(nomeDaParte, true);
        chefe.tremorPendente = TREMOR_DA_PARTE_QUEBRANDO;
      }

      if (chefe.vida <= 0) {
        if (chefe.estado === estadoAgarrando) chefe.contextoReal?.soltarJogador?.();
        mudarDeEstado(chefe, estadoDerrotado);
        return;
      }
      // Golpes seguidos: no 4º ele contra-ataca (ver atualizar)
      chefe.golpesSeguidos = chefe.tempoDesdeOUltimoGolpe <= JANELA_DOS_GOLPES_SEGUIDOS ? chefe.golpesSeguidos + 1 : 1;
      chefe.tempoDesdeOUltimoGolpe = 0;
      // Fúria (acontece quando ele voltar a perseguir)
      const proporcaoDeVida = chefe.vida / chefe.vidaMaxima;
      verificarGatilhoDaFuria(chefe.humores, 1 - proporcaoDeVida, regrasDosHumores);

      if (!chefe.viuOJogador) {
        chefe.viuOJogador = true;
        mudarDeEstado(chefe, estadoPerseguindo);
      }
    },

    atualizar(segundosDesdeUltimoQuadro, contexto) {
      const humores = chefe.humores;
      const estaLutando = chefe.estaLutando();
      atualizarHumores(humores, segundosDesdeUltimoQuadro, estaLutando, regrasDosHumores);
      chefe.estaMancando = !chefe.foiDerrotado && chefe.vida <= chefe.vidaMaxima * PROPORCAO_DE_VIDA_MANCANDO;
      // Fúria acelera e cansaço atrasa o tempo do chefe: anda, vira e ataca nesse ritmo.
      // Os efeitos (tranco, bafo) continuam no tempo normal.
      const ritmo = chefe.foiDerrotado ? 1 : medirRitmoDoHumor(humores, regrasDosHumores);
      const segundos = segundosDesdeUltimoQuadro * ritmo;
      chefe.tempoNoEstado += segundos;
      for (const nome of nomesDosAtaques) chefe.recargas[nome] = Math.max(0, chefe.recargas[nome] - segundos);
      chefe.pausaAteAtacar = Math.max(0, chefe.pausaAteAtacar - segundos);
      zerarPose(chefe.pose);
      chefe.tempoDesdeOUltimoGolpe += segundosDesdeUltimoQuadro;
      chefe.recargaDoAgarrao = Math.max(0, chefe.recargaDoAgarrao - segundos);
      // A IA vê o jogador no tamanho antigo (versão 0.20.50: o chefe cresceu 1,5 vez)
      const contextoDoChefe = obterContextoDoChefe(chefe, contexto);
      if (chefe.estado.podeReagir && !chefe.foiDerrotado) {
        if (deveAgarrar(chefe, contextoDoChefe)) mudarDeEstado(chefe, estadoAvisandoOAgarrao);
        else if (chefe.golpesSeguidos >= GOLPES_PARA_O_CONTRA_ATAQUE) contraAtacar(chefe, contextoDoChefe);
      }
      chefe.estado(chefe, contextoDoChefe, segundos);
      modelo.rotation.x = chefe.pose.inclinacao;
      if (chefe.podeSerAcertado && !chefe.naoAfastaDoJogador) afastarDoJogador(chefe, contexto);
      ficha.atualizarSempre?.(chefe, segundosDesdeUltimoQuadro, contexto); // efeitos da ficha (fogo no chão...)
      if (chefe.tremorPendente > 0) {
        contexto.tremerCamera(chefe.tremorPendente);
        chefe.tremorPendente = 0;
      }
      // Olhos e crina vermelhos enquanto está furioso
      const furiaAgora = estaFurioso(humores) && !chefe.foiDerrotado;
      if (furiaAgora !== chefe.furiaAMostra) {
        chefe.furiaAMostra = furiaAgora;
        mostrarFuria(furiaAgora);
      }
      // Tranco de quem levou golpe: achata e volta
      chefe.tranco = Math.max(0, chefe.tranco - segundosDesdeUltimoQuadro * 5);
      modelo.scale.set(ESCALA_DOS_CHEFES * (1 + 0.06 * chefe.tranco), ESCALA_DOS_CHEFES * (1 - 0.08 * chefe.tranco), ESCALA_DOS_CHEFES * (1 + 0.06 * chefe.tranco));
      ofegar(chefe, bafo, segundosDesdeUltimoQuadro);
      if (chefe.estaMancando) chefe.pose.manca = 1;
      ficha.posar(partes, chefe.pose, chefe);
      ficha.posarAgarrao?.(partes, chefe.pose); // braços / boca do agarrão por cima (versão 0.20.51)
      corpo.atualizar(segundosDesdeUltimoQuadro);
    },

    // Está brigando com o jogador agora? (os mobs ficam mais calmos enquanto isso)
    estaLutando() {
      return chefe.viuOJogador && !chefe.foiDerrotado;
    },

    // Volta ao começo (toda vez que o jogador entra na arena)
    reiniciar() {
      chefe.x = chefe.casa.x;
      chefe.z = chefe.casa.z;
      chefe.angulo = Math.PI;
      modelo.position.set(chefe.x, obterAlturaDoChao(chefe.x, chefe.z), chefe.z);
      modelo.rotation.set(0, chefe.angulo, 0);
      chefe.vida = regras.vidaMaxima;
      chefe.cansaco = 0;
      reiniciarHumores(chefe.humores);
      chefe.furiaAMostra = false;
      mostrarFuria(false);
      reiniciarPartesDoCorpo(chefe.partesDoCorpo);
      for (const nomeDaParte of Object.keys(ficha.regrasDasPartes)) mostrarParteQuebrada(nomeDaParte, false);
      atualizarMachucados(chefe, machucados);
      esconderBafo(bafo);
      chefe.viuOJogador = false;
      chefe.foiDerrotado = false;
      chefe.podeSerAcertado = true;
      chefe.destino = null;
      chefe.pausaAteAtacar = 0;
      chefe.tremorPendente = 0;
      chefe.estaMancando = false;
      chefe.golpesSeguidos = 0;
      chefe.estaContraAtacando = false;
      chefe.recargaDoAgarrao = 0;
      corpo.esvaziar();
      for (const nome of nomesDosAtaques) chefe.recargas[nome] = 0;
      ficha.reiniciar?.(chefe);
      mudarDeEstado(chefe, estadoPatrulhando);
    },
  };
  chefe.reiniciar();
  return chefe;
}

// Quanto mais vida perdeu, mais machucados aparecem
function atualizarMachucados(chefe, machucados) {
  const vidaPerdida = 1 - Math.max(0, chefe.vida) / chefe.vidaMaxima;
  mostrarMachucados(machucados, vidaPerdida / chefe.regras.vidaPerdidaComTodosOsMachucados);
}

// Janelas de vulnerabilidade: leva o dano inteiro (sem a proteção do couro). Cada estado que
// é janela tem ehVulneravel = true (marcado logo depois das funções dos estados; as fichas
// marcam os estados delas do mesmo jeito).

// Cansado: pose caída, peito subindo e descendo rápido e uma nuvem de bafo (baba) a cada
// respiração.
const posicaoDaBoca = new THREE.Vector3();
const direcaoDaBoca = new THREE.Vector3();
const quaternionDaCabeca = new THREE.Quaternion();
function ofegar(chefe, bafo, segundos) {
  const estaOfegando = estaCansado(chefe.humores) && !chefe.foiDerrotado;
  chefe.cansaco += ((estaOfegando ? 1 : 0) - chefe.cansaco) * (1 - Math.exp(-SUAVIDADE_DO_CANSACO * segundos));
  atualizarBafo(bafo, segundos);
  soltarBafoDaVidaBaixa(chefe, bafo, segundos);
  if (chefe.cansaco < 0.05) return;
  chefe.tempoDoOfego += segundos * RESPIRACOES_POR_SEGUNDO_CANSADO;
  const fase = chefe.tempoDoOfego * Math.PI * 2;
  chefe.pose.cansaco = chefe.cansaco;
  chefe.pose.faseDoOfego = fase;
  // Uma nuvem por respiração, quando o peito esvazia (o ar sai pela boca)
  const respiracoes = Math.floor(fase / (Math.PI * 2) + 0.25);
  if (estaOfegando && respiracoes > chefe.respiracoesDadas) {
    chefe.ficha.acharBoca(chefe.partes, posicaoDaBoca, direcaoDaBoca, quaternionDaCabeca);
    soltarNuvem(bafo, posicaoDaBoca, direcaoDaBoca);
  }
  chefe.respiracoesDadas = respiracoes;
}

// Vida abaixo de 15%: fumacinha pela boca de tempos em tempos (só o efeito, sem pose)
function soltarBafoDaVidaBaixa(chefe, bafo, segundos) {
  if (chefe.foiDerrotado || chefe.vida > chefe.vidaMaxima * PROPORCAO_DE_VIDA_OFEGANTE) {
    chefe.tempoAteOBafoDaVidaBaixa = 0;
    return;
  }
  chefe.tempoAteOBafoDaVidaBaixa = (chefe.tempoAteOBafoDaVidaBaixa || 0) - segundos;
  if (chefe.tempoAteOBafoDaVidaBaixa > 0) return;
  chefe.tempoAteOBafoDaVidaBaixa = INTERVALO_DO_BAFO_DA_VIDA_BAIXA;
  chefe.ficha.acharBoca(chefe.partes, posicaoDaBoca, direcaoDaBoca, quaternionDaCabeca);
  soltarNuvem(bafo, posicaoDaBoca, direcaoDaBoca);
}

export function mudarDeEstado(chefe, novoEstado) {
  chefe.estado = novoEstado;
  chefe.tempoNoEstado = 0;
  chefe.jaAcertou = false;
}

// Volta a perseguir, esperando a pausa entre ataques (menor na fúria)
export function voltarAPerseguir(chefe, pausa = chefe.regras.pausaEntreAtaques) {
  chefe.pausaAteAtacar = medirPausaEntreAtaques(chefe.humores, chefe.regrasDosHumores, pausa);
  mudarDeEstado(chefe, estadoPerseguindo);
}

// Versão 0.20.16 (decisão do dono): todo dano de chefe vale a metade do que está nas fichas
export const MULTIPLICADOR_DO_DANO_DOS_CHEFES = 0.5;

// Dano do ataque, com o bônus da fúria. Golpe de chefe lança o personagem longe.
export function ferirComOAtaque(chefe, contexto, nomeDoAtaque, tremor, ehASegunda = false) {
  const dano = Math.round(chefe.ficha.ataques[nomeDoAtaque].dano * MULTIPLICADOR_DO_DANO_DOS_CHEFES * medirMultiplicadorDeDano(chefe.humores, chefe.regrasDosHumores));
  contexto.ferirJogador(dano, chefe.x, chefe.z, tremor, undefined, ehASegunda, true);
}

// Direção do caminho (reaproveitada a cada quadro, sem criar objeto novo)
const direcaoDoCaminho = { x: 0, z: 0 };

// ---------- Escolha da ação pela posição ----------

// Onde o jogador está em relação a ele: zona (frente/lado/atras), faixa (perto/medio/longe),
// lado (+1 direita dele, -1 esquerda) e distância. Reaproveitado a cada quadro.
const posicaoRelativa = { zona: 'frente', faixa: 'perto', lado: 1, distancia: 0 };
function medirPosicaoDoJogador(chefe, contexto) {
  const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
  const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
  const distancia = Math.hypot(distanciaX, distanciaZ) || 0.0001;
  const cossenoDaFrente = (distanciaX * Math.sin(chefe.angulo) + distanciaZ * Math.cos(chefe.angulo)) / distancia;
  const paraADireita = -distanciaX * Math.cos(chefe.angulo) + distanciaZ * Math.sin(chefe.angulo);
  posicaoRelativa.zona = cossenoDaFrente >= COSSENO_DA_FRENTE ? 'frente' : cossenoDaFrente <= COSSENO_DE_TRAS ? 'atras' : 'lado';
  posicaoRelativa.faixa = distancia <= DISTANCIA_PERTO ? 'perto' : distancia <= DISTANCIA_MEDIA ? 'medio' : 'longe';
  posicaoRelativa.lado = paraADireita >= 0 ? 1 : -1;
  posicaoRelativa.distancia = distancia;
  return posicaoRelativa;
}

// Ação disponível agora? (ataque fora da recarga; "virar" e "aproximar" sempre)
function estaDisponivel(chefe, nome) {
  return !(nome in chefe.ficha.ataques) || chefe.recargas[nome] <= 0;
}

// Sorteia a ação pelos pesos da situação. Ataques em recarga ficam de fora.
// Devolve o nome (ataque, 'virar' ou 'aproximar') ou null se nada serve agora.
function escolherAcao(chefe, posicao) {
  const escolhas = chefe.ficha.escolhas[posicao.zona + '-' + posicao.faixa];
  let pesoTotal = 0;
  for (const nome in escolhas) if (estaDisponivel(chefe, nome)) pesoTotal += escolhas[nome];
  if (pesoTotal <= 0) return posicao.faixa === 'perto' ? null : 'aproximar';
  let sorteio = Math.random() * pesoTotal;
  for (const nome in escolhas) {
    if (!estaDisponivel(chefe, nome)) continue;
    sorteio -= escolhas[nome];
    if (sorteio <= 0) return nome;
  }
  return null;
}

function comecarAcao(chefe, nome, posicao) {
  if (nome === 'virar') {
    mudarDeEstado(chefe, estadoVirando);
    return;
  }
  if (nome === 'aproximar') {
    mudarDeEstado(chefe, estadoAproximando);
    return;
  }
  const ataque = chefe.ficha.ataques[nome];
  chefe.ataqueAtual = nome;
  chefe.avancoNoAviso = ataque.distanciaIdeal
    ? Math.min(Math.max(posicao.distancia - ataque.distanciaIdeal, 0), AVANCO_MAXIMO_NO_AVISO) : 0;
  chefe.ficha.aoComecarAtaque?.(chefe, nome, posicao);
  chefe.direcaoX = Math.sin(chefe.angulo);
  chefe.direcaoZ = Math.cos(chefe.angulo);
  mudarDeEstado(chefe, estadoTelegrafando);
}

// ---------- Estados ----------

// Anda devagar em volta de casa, parando de vez em quando
function estadoPatrulhando(chefe, contexto, segundos) {
  const regras = chefe.regras;
  if (medirDistanciaAteOJogador(chefe, contexto) < regras.distanciaDeVisao) {
    chefe.viuOJogador = true;
    mudarDeEstado(chefe, estadoPerseguindo);
    return;
  }
  if (chefe.tempoDeEspera > 0) {
    chefe.tempoDeEspera -= segundos;
    return;
  }
  if (!chefe.destino) {
    const angulo = Math.random() * Math.PI * 2;
    chefe.destino = { x: chefe.casa.x + Math.sin(angulo) * regras.raioDaPatrulha, z: chefe.casa.z + Math.cos(angulo) * regras.raioDaPatrulha };
  }
  const distanciaX = chefe.destino.x - chefe.x;
  const distanciaZ = chefe.destino.z - chefe.z;
  if (Math.hypot(distanciaX, distanciaZ) < 0.3) {
    chefe.destino = null;
    chefe.tempoDeEspera = 1 + Math.random() * 1.5;
    return;
  }
  acharDirecaoDoCaminho(chefe.x, chefe.z, chefe.destino.x, chefe.destino.z, direcaoDoCaminho);
  andar(chefe, direcaoDoCaminho.x, direcaoDoCaminho.z, regras.velocidadeAndando, segundos, contexto);
  chefe.pose.corrida = 0.3;
}

// O "centro" da luta: decide o que fazer. Primeiro o que ficou pendente (rugir);
// depois, sem pausa, escolhe a ação pela posição do jogador; senão vai atrás dele.
function estadoPerseguindo(chefe, contexto, segundos) {
  const regras = chefe.regras;
  if (chefe.humores.querRugir) {
    mudarDeEstado(chefe, estadoRugindo);
    return;
  }
  const posicao = medirPosicaoDoJogador(chefe, contexto);
  if (chefe.pausaAteAtacar <= 0) {
    const nome = escolherAcao(chefe, posicao);
    if (nome) {
      comecarAcao(chefe, nome, posicao);
      return;
    }
  }
  if (posicao.distancia > regras.distanciaMinimaDoJogador + 0.3) {
    // Pelo caminho: contorna beiradas e água funda e sobe pela rampa (terreno.js)
    acharDirecaoDoCaminho(chefe.x, chefe.z, contexto.posicaoDoJogador.x, contexto.posicaoDoJogador.z, direcaoDoCaminho);
    andar(chefe, direcaoDoCaminho.x, direcaoDoCaminho.z, regras.velocidadeCorrendo * medirMultiplicadorDaManca(chefe), segundos, contexto);
    chefe.pose.corrida = 1;
  } else {
    virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos);
  }
}

// "Virar": gira no lugar, rápido, até ficar de frente para o jogador
function estadoVirando(chefe, contexto, segundos) {
  const paraOJogadorX = contexto.posicaoDoJogador.x - chefe.x;
  const paraOJogadorZ = contexto.posicaoDoJogador.z - chefe.z;
  virarPara(chefe, paraOJogadorX, paraOJogadorZ, segundos * MULTIPLICADOR_DO_GIRO_RAPIDO);
  chefe.pose.fasePasso += segundos * 7; // passinhos no lugar
  chefe.pose.corrida = 0.25;
  const diferenca = Math.abs(medirDiferencaDeAngulo(Math.atan2(paraOJogadorX, paraOJogadorZ), chefe.angulo));
  if (diferenca < ANGULO_PARA_PARAR_DE_VIRAR || chefe.tempoNoEstado >= TEMPO_MAXIMO_VIRANDO) voltarAPerseguir(chefe, 0);
}

// "Aproximar": anda na direção do jogador por um tempinho, sem atacar
function estadoAproximando(chefe, contexto, segundos) {
  const regras = chefe.regras;
  acharDirecaoDoCaminho(chefe.x, chefe.z, contexto.posicaoDoJogador.x, contexto.posicaoDoJogador.z, direcaoDoCaminho);
  const velocidade = regras.velocidadeAndando * MULTIPLICADOR_DA_VELOCIDADE_APROXIMANDO * medirMultiplicadorDaManca(chefe);
  andar(chefe, direcaoDoCaminho.x, direcaoDoCaminho.z, velocidade, segundos, contexto);
  chefe.pose.corrida = 0.5;
  if (chefe.tempoNoEstado >= TEMPO_APROXIMANDO || medirDistanciaAteOJogador(chefe, contexto) < DISTANCIA_PERTO - 0.5) {
    voltarAPerseguir(chefe, 0);
  }
}

// Preparo do ataque: só a postura (sem marcas nem "!"). Mira no jogador até perto do fim,
// depois trava a direção (é aí que dá para sair do caminho). Garrada e língua de longe dão
// passos para a frente no aviso.
function estadoTelegrafando(chefe, contexto, segundos) {
  const ataque = chefe.ficha.ataques[chefe.ataqueAtual];
  const tempoDeAviso = ataque.tempoDeAviso * (chefe.estaContraAtacando ? PROPORCAO_DO_AVISO_NO_CONTRA_ATAQUE : 1);
  const proporcao = Math.min(chefe.tempoNoEstado / tempoDeAviso, 1);
  const pose = chefe.pose;
  if (proporcao < 0.7) {
    if (ataque.giraNoAviso) {
      virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos * 2);
      chefe.direcaoX = Math.sin(chefe.angulo);
      chefe.direcaoZ = Math.cos(chefe.angulo);
    }
    if (chefe.avancoNoAviso > 0) {
      const passo = chefe.avancoNoAviso / (0.7 * tempoDeAviso) * segundos;
      moverChefe(chefe, chefe.direcaoX * passo, chefe.direcaoZ * passo, contexto);
      pose.fasePasso += passo * (chefe.ficha.passosPorMetro || PASSOS_POR_METRO);
      pose.corrida = 0.6;
    }
  }
  const subida = Math.min(proporcao / 0.6, 1); // a pose chega antes, depois segura
  const tremidaDoAviso = proporcao > 0.6 ? 0.25 : 0;
  chefe.ficha.posarAviso(chefe, subida, tremidaDoAviso, proporcao);
  if (proporcao >= 1) {
    chefe.estaContraAtacando = false;
    chefe.recargas[chefe.ataqueAtual] = ataque.recarga;
    chefe.patadasDadas = 0;
    chefe.anguloNoComecoDaRabada = chefe.angulo;
    mudarDeEstado(chefe, estadoAtacando);
  }
}

// Poses do aviso de cada ataque do Capelobo (subida: 0 a 1, a pose chegando)
function posarAvisoDoCapelobo(chefe, subida, tremidaDoAviso) {
  const pose = chefe.pose;
  if (chefe.ataqueAtual === 'garrada') {
    pose.ergue = subida;
    pose.tremida = tremidaDoAviso;
  } else if (chefe.ataqueAtual === 'garraRapida') {
    pose.puxaDireita = subida; // puxa o braço direito para trás
  } else if (chefe.ataqueAtual === 'lingua') {
    pose.mira = subida;
    pose.lingua = 0.04 * subida; // a pontinha aparece
  } else if (chefe.ataqueAtual === 'investida') {
    pose.investida = subida; // desce para ficar de quatro
    pose.tremida = tremidaDoAviso;
    // Raspa a pata no chão como touro
    pose.fasePasso = chefe.tempoNoEstado * 10;
    pose.corrida = 0.15;
  } else if (chefe.ataqueAtual === 'rabada') {
    pose.rabada = subida; // agacha, torce o tronco e ergue o rabo
    pose.tremida = tremidaDoAviso;
  } else if (chefe.ataqueAtual === 'patadaDeLado') {
    pose['preparoTapa' + chefe.ladoDaPatada] = subida; // cruza o braço na frente do corpo
  }
}

// O golpe em si: cada ataque tem a sua função
function estadoAtacando(chefe, contexto, segundos) {
  chefe.ficha.ataquesEmAcao[chefe.ataqueAtual](chefe, contexto, segundos);
}

const ATAQUES_EM_ACAO = {
  // Duas patadas rápidas na frente dele: direita, depois esquerda (0,3 s entre elas).
  // Cada patada acerta quem estiver na frente, até o alcance. Cada uma pode acertar uma vez.
  garraRapida(chefe, contexto, segundos) {
    const tempo = chefe.tempoNoEstado;
    const pose = chefe.pose;
    const [momentoDaDireita, momentoDaEsquerda] = MOMENTOS_DAS_PATADAS;
    // Entre as patadas, ainda vira um pouco para o jogador (a segunda segue quem desviou devagar)
    virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos);
    chefe.direcaoX = Math.sin(chefe.angulo);
    chefe.direcaoZ = Math.cos(chefe.angulo);
    // Braço direito: de trás (puxado) para a frente e atravessado
    const idaDaDireita = Math.min(Math.max((tempo - (momentoDaDireita - DURACAO_DA_PATADA)) / DURACAO_DA_PATADA, 0), 1);
    pose.puxaDireita = 1 - idaDaDireita;
    pose.patadaDireita = idaDaDireita * (1 - Math.max(0, tempo - momentoDaEsquerda) / 0.3);
    // Braço esquerdo: puxa enquanto a direita bate, depois vem
    const idaDaEsquerda = Math.min(Math.max((tempo - (momentoDaEsquerda - DURACAO_DA_PATADA)) / DURACAO_DA_PATADA, 0), 1);
    pose.puxaEsquerda = Math.min(tempo / (momentoDaEsquerda - DURACAO_DA_PATADA), 1) * (1 - idaDaEsquerda);
    pose.patadaEsquerda = idaDaEsquerda;
    // Entre as patadas, dá um passo para a frente (acompanha o jogador empurrado pela primeira)
    if (tempo > momentoDaDireita && tempo < momentoDaEsquerda) {
      const passo = AVANCO_ENTRE_AS_PATADAS / (momentoDaEsquerda - momentoDaDireita) * segundos;
      if (medirDistanciaAteOJogador(chefe, contexto) > chefe.raio + 0.8) {
        moverChefe(chefe, chefe.direcaoX * passo, chefe.direcaoZ * passo, contexto);
        pose.fasePasso += passo * PASSOS_POR_METRO;
      }
    }
    if (chefe.patadasDadas < MOMENTOS_DAS_PATADAS.length && tempo >= MOMENTOS_DAS_PATADAS[chefe.patadasDadas]) {
      const ehASegunda = chefe.patadasDadas > 0;
      chefe.patadasDadas++;
      contexto.tremerCamera(0.12);
      contexto.derrubarArvores?.(chefe.x + chefe.direcaoX * 1.4, chefe.z + chefe.direcaoZ * 1.4, 1.4, chefe.x, chefe.z);
      if (estaNaFrenteDoChefe(chefe, contexto, ALCANCE_DA_PATADA + 0.3)) ferirComOAtaque(chefe, contexto, 'garraRapida', 0.12, ehASegunda);
    }
    if (tempo >= momentoDaEsquerda + 0.1) {
      chefe.tempoDeRecuperar = TEMPO_RECUPERANDO_DA_GARRA_RAPIDA;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },

  // Crava as garras no chão na frente dele: quem estiver na frente leva dano. As garras ficam presas.
  // Cansado, pode errar o chão: não acerta nem prende as garras, fica parado um tempinho.
  garrada(chefe, contexto) {
    const proporcao = Math.min(chefe.tempoNoEstado / MOMENTO_DO_IMPACTO_DA_GARRADA, 1);
    chefe.pose.ergue = 1 - proporcao;
    chefe.pose.crava = proporcao;
    if (!chefe.jaAcertou && proporcao >= 1) {
      chefe.jaAcertou = true;
      if (chefe.garradaVaiFalhar) {
        contexto.tremerCamera(0.12);
        chefe.tempoDeRecuperar = TEMPO_TONTO_DA_GARRADA_QUE_FALHOU;
        mudarDeEstado(chefe, estadoRecuperando);
        return;
      }
      const centroX = chefe.x + chefe.direcaoX * DISTANCIA_DA_GARRADA;
      const centroZ = chefe.z + chefe.direcaoZ * DISTANCIA_DA_GARRADA;
      contexto.tremerCamera(0.3);
      contexto.derrubarArvores?.(centroX, centroZ, RAIO_DA_GARRADA, chefe.x, chefe.z);
      const distancia = Math.hypot(contexto.posicaoDoJogador.x - centroX, contexto.posicaoDoJogador.z - centroZ);
      if (distancia < RAIO_DA_GARRADA + 0.3) ferirComOAtaque(chefe, contexto, 'garrada', 0.15);
      mudarDeEstado(chefe, estadoPreso);
    }
  },

  // De quatro, corre em linha reta na direção travada. Se bater na borda ou numa pedra, fica tonto.
  investida(chefe, contexto, segundos) {
    const xAntes = chefe.x;
    const zAntes = chefe.z;
    // Passa por cima das árvores: derruba o que estiver logo na frente
    contexto.derrubarArvores?.(chefe.x + chefe.direcaoX * 1.2, chefe.z + chefe.direcaoZ * 1.2, chefe.raio, chefe.x, chefe.z);
    moverChefe(chefe, chefe.direcaoX * VELOCIDADE_DA_INVESTIDA * segundos, chefe.direcaoZ * VELOCIDADE_DA_INVESTIDA * segundos, contexto);
    chefe.pose.investida = 1;
    chefe.pose.corrida = 1;
    chefe.pose.fasePasso += VELOCIDADE_DA_INVESTIDA * segundos * PASSOS_POR_METRO;
    if (!chefe.jaAcertou && medirDistanciaAteOJogador(chefe, contexto) < chefe.raio + 0.6) {
      chefe.jaAcertou = true;
      ferirComOAtaque(chefe, contexto, 'investida', 0.2);
    }
    const andou = Math.hypot(chefe.x - xAntes, chefe.z - zAntes);
    const bateu = segundos > 0 && andou < VELOCIDADE_DA_INVESTIDA * segundos * 0.4;
    if (bateu) contexto.tremerCamera(0.25);
    if (bateu || chefe.tempoNoEstado >= TEMPO_MAXIMO_DA_INVESTIDA) {
      chefe.tempoDeRecuperar = TEMPO_TONTO_DEPOIS_DA_INVESTIDA;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },

  // A língua estica até longe na frente dele e volta
  lingua(chefe, contexto) {
    const tempo = chefe.tempoNoEstado;
    let tamanho;
    if (tempo < TEMPO_DA_LINGUA_ESTICANDO) tamanho = tempo / TEMPO_DA_LINGUA_ESTICANDO;
    else if (tempo < TEMPO_DA_LINGUA_ESTICANDO + TEMPO_DA_LINGUA_ESTICADA) tamanho = 1;
    else tamanho = 1 - (tempo - TEMPO_DA_LINGUA_ESTICANDO - TEMPO_DA_LINGUA_ESTICADA) / TEMPO_DA_LINGUA_VOLTANDO;
    chefe.pose.mira = 1;
    chefe.pose.lingua = Math.max(0, tamanho);
    if (!chefe.jaAcertou && tempo >= TEMPO_DA_LINGUA_ESTICANDO) {
      chefe.jaAcertou = true;
      // O jogador está na faixa da língua? (na frente, até o alcance, perto da linha do meio)
      const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
      const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
      const naFrente = distanciaX * chefe.direcaoX + distanciaZ * chefe.direcaoZ;
      const deLado = Math.abs(distanciaX * chefe.direcaoZ - distanciaZ * chefe.direcaoX);
      // A língua derruba as árvores no caminho dela
      for (let distanciaNaLingua = 1; distanciaNaLingua <= ALCANCE_DA_LINGUA; distanciaNaLingua += 1) {
        contexto.derrubarArvores?.(chefe.x + chefe.direcaoX * distanciaNaLingua, chefe.z + chefe.direcaoZ * distanciaNaLingua, LARGURA_DA_LINGUA / 2, chefe.x, chefe.z);
      }
      if (naFrente > 0 && naFrente < ALCANCE_DA_LINGUA + 0.4 && deLado < LARGURA_DA_LINGUA / 2 + 0.35) {
        ferirComOAtaque(chefe, contexto, 'lingua', 0.1);
      }
    }
    if (tamanho <= 0) {
      chefe.tempoDeRecuperar = TEMPO_RECUPERANDO;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },

  // Gira uma volta inteira no lugar: o rabo varre um anel em volta dele (não pega quem está
  // colado no corpo nem quem está longe). Acerta uma vez, quando o rabo passa pelo jogador.
  rabada(chefe, contexto) {
    const proporcao = Math.min(chefe.tempoNoEstado / DURACAO_DA_RABADA, 1);
    const anguloDoRaboAntes = chefe.angulo + Math.PI;
    chefe.angulo = chefe.anguloNoComecoDaRabada + chefe.sentidoDaRabada * proporcao * Math.PI * 2;
    chefe.modelo.rotation.y = chefe.angulo;
    const anguloDoRaboDepois = chefe.angulo + Math.PI;
    chefe.pose.rabada = 1 - proporcao * 0.6;
    if (!chefe.jaAcertou) {
      const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
      const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
      const distancia = Math.hypot(distanciaX, distanciaZ);
      const anguloDoJogador = Math.atan2(distanciaX, distanciaZ);
      if (distancia >= ALCANCE_MINIMO_DA_RABADA && distancia <= ALCANCE_MAXIMO_DA_RABADA
        && oRaboPassouPeloAngulo(anguloDoRaboAntes, anguloDoRaboDepois, anguloDoJogador)) {
        chefe.jaAcertou = true;
        contexto.tremerCamera(0.15);
        contexto.derrubarArvores?.(contexto.posicaoDoJogador.x, contexto.posicaoDoJogador.z, 1, chefe.x, chefe.z);
        ferirComOAtaque(chefe, contexto, 'rabada', 0.15);
      }
    }
    if (proporcao >= 1) {
      chefe.tempoDeRecuperar = TEMPO_RECUPERANDO_DA_RABADA;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },

  // Costas da mão varrendo para fora, do lado onde o jogador estava
  patadaDeLado(chefe, contexto) {
    const tempo = chefe.tempoNoEstado;
    const ida = Math.min(tempo / DURACAO_DO_TAPA, 1);
    chefe.pose['tapa' + chefe.ladoDaPatada] = ida;
    chefe.pose['preparoTapa' + chefe.ladoDaPatada] = 1 - ida;
    if (!chefe.jaAcertou && ida >= 0.7) {
      chefe.jaAcertou = true;
      contexto.tremerCamera(0.12);
      // Lado dele no mundo: direita = (-cos, sen) do ângulo
      const sinalDoLado = chefe.ladoDaPatada === 'Direita' ? 1 : -1;
      const ladoX = -Math.cos(chefe.angulo) * sinalDoLado;
      const ladoZ = Math.sin(chefe.angulo) * sinalDoLado;
      contexto.derrubarArvores?.(chefe.x + ladoX * 1.6, chefe.z + ladoZ * 1.6, 1.2, chefe.x, chefe.z);
      const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
      const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
      const paraOLado = distanciaX * ladoX + distanciaZ * ladoZ;
      if (paraOLado > 0 && Math.hypot(distanciaX, distanciaZ) < ALCANCE_DA_PATADA_DE_LADO + 0.3) {
        ferirComOAtaque(chefe, contexto, 'patadaDeLado', 0.12);
      }
    }
    if (tempo >= DURACAO_DO_TAPA + 0.25) {
      chefe.tempoDeRecuperar = TEMPO_RECUPERANDO_DA_PATADA_DE_LADO;
      mudarDeEstado(chefe, estadoRecuperando);
    }
  },
};

// O rabo, girando de "antes" até "depois" neste quadro, passou pelo ângulo do jogador?
function oRaboPassouPeloAngulo(anguloAntes, anguloDepois, anguloDoJogador) {
  const diferencaAntes = medirDiferencaDeAngulo(anguloDoJogador, anguloAntes);
  const diferencaDepois = medirDiferencaDeAngulo(anguloDoJogador, anguloDepois);
  if (Math.abs(diferencaDepois) < LARGURA_DO_RABO_EM_ANGULO) return true;
  // Trocou de lado neste quadro (sem dar a volta pelo outro lado)
  return Math.sign(diferencaAntes) !== Math.sign(diferencaDepois) && Math.abs(diferencaAntes) < Math.PI / 2;
}

export function medirDiferencaDeAngulo(angulo, referencia) {
  return Math.atan2(Math.sin(angulo - referencia), Math.cos(angulo - referencia));
}

// Garras presas no chão: ele puxa tremendo e não ataca. A janela de vulnerabilidade.
function estadoPreso(chefe) {
  const tempoParaSoltar = TEMPO_PRESO - TEMPO_PARA_SOLTAR_AS_GARRAS;
  if (chefe.tempoNoEstado < tempoParaSoltar) {
    chefe.pose.crava = 1;
    chefe.pose.tremida = 0.5 + 0.5 * Math.abs(Math.sin(chefe.tempoNoEstado * 3)); // puxões
  } else {
    chefe.pose.crava = 1 - (chefe.tempoNoEstado - tempoParaSoltar) / TEMPO_PARA_SOLTAR_AS_GARRAS;
  }
  if (chefe.tempoNoEstado >= TEMPO_PRESO) voltarAPerseguir(chefe);
}

// Depois de um ataque: parado, meio tonto (também é janela de vulnerabilidade)
export function estadoRecuperando(chefe) {
  const proporcao = Math.min(chefe.tempoNoEstado / chefe.tempoDeRecuperar, 1);
  chefe.pose.tremida = 0.3 * (1 - proporcao);
  chefe.ficha.posarRecuperando(chefe, proporcao);
  if (proporcao >= 1) voltarAPerseguir(chefe);
}

// O Capelobo volta à pose normal depois de cada golpe
function posarRecuperandoDoCapelobo(chefe, proporcao) {
  const pose = chefe.pose;
  if (chefe.ataqueAtual === 'garrada') pose.crava = 0.3 * (1 - proporcao); // a garrada que falhou
  if (chefe.ataqueAtual === 'investida') pose.investida = 1 - proporcao;
  if (chefe.ataqueAtual === 'garraRapida') pose.patadaEsquerda = 1 - proporcao; // abaixa o braço
  if (chefe.ataqueAtual === 'patadaDeLado') pose['tapa' + chefe.ladoDaPatada] = 1 - proporcao;
  if (chefe.ataqueAtual === 'rabada') pose.rabada = 0.4 * (1 - proporcao);
}

// Rugido: fica em pé, estufa o peito e ruge (a câmera treme). Se passou de um limiar de vida,
// entra em fúria.
function estadoRugindo(chefe, contexto, segundos) {
  const tempo = chefe.tempoNoEstado;
  virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos);
  const subida = Math.min(tempo / 0.3, 1);
  const descida = Math.min(Math.max((DURACAO_DO_RUGIDO - tempo) / 0.3, 0), 1);
  chefe.pose.ruge = Math.min(subida, descida);
  if (!chefe.jaAcertou && tempo >= MOMENTO_DO_RUGIDO) {
    chefe.jaAcertou = true; // (reaproveitado: "já rugiu")
    contexto.tremerCamera(TREMOR_DO_RUGIDO);
    if (chefe.humores.querRugir) comecarFuria(chefe.humores, chefe.regrasDosHumores);
  }
  if (chefe.jaAcertou) chefe.pose.tremida = 0.15 * descida; // o corpo vibra enquanto ruge
  if (tempo >= DURACAO_DO_RUGIDO) voltarAPerseguir(chefe, 0.3);
}

// Cai de lado e fica no chão; o corpo guarda as partes (GDD 11: com chance, não garantidas),
// que saem uma por golpe no corpo (corpos.js)
function estadoDerrotado(chefe, contexto) {
  if (chefe.podeSerAcertado) {
    chefe.podeSerAcertado = false;
    chefe.foiDerrotado = true;
    contexto.tremerCamera(0.4);
    chefe.aoSerDerrotado?.(chefe);
  }
  const queda = Math.min(chefe.tempoNoEstado / DURACAO_DA_QUEDA, 1);
  chefe.modelo.rotation.z = queda * queda * 1.45;
  chefe.modelo.position.y = obterAlturaDoChao(chefe.x, chefe.z) - 0.25 * queda;
  chefe.pose.tremida = 0.3 * (1 - queda);
  if (!chefe.jaAcertou && chefe.tempoNoEstado >= MOMENTO_DE_SOLTAR_AS_PARTES) {
    chefe.jaAcertou = true; // (reaproveitado: "o corpo já tem as partes")
    const partesQuebradas = contarPartesQuebradas(chefe.partesDoCorpo);
    chefe.corpo.encher(chefe.ficha.sortearPartes(partesQuebradas), chefe.x, chefe.z);
  }
}

// Partes que ficam [PROPOSTA]: 1 garra sempre e outra com 50% (o pelo saiu do jogo, decisão do
// dono), mais 1 garra por parte quebrada na luta (ficam no corpo, para não pausar a luta)
function sortearPartesDoCapelobo(partesQuebradas) {
  const partes = ['garraDoCapelobo'];
  if (Math.random() < 0.5) partes.push('garraDoCapelobo');
  for (let i = 0; i < partesQuebradas * GARRAS_POR_PARTE_QUEBRADA; i++) partes.push('garraDoCapelobo');
  return partes;
}

// ---------- Contra-ataque e agarrão (versão 0.20.50, decisão do dono) ----------

// A IA de cada chefe mede tudo no tamanho antigo: aqui ela recebe um "contexto" igual ao da tela,
// mas com o jogador 1,5 vez mais perto do chefe (do ponto de vista dele). As árvores derrubadas
// voltam para o tamanho de verdade. Criado uma vez só (nada novo a cada quadro).
function obterContextoDoChefe(chefe, contexto) {
  if (chefe.contextoReal !== contexto) {
    chefe.contextoReal = contexto;
    chefe.contextoDoChefe = Object.create(contexto);
    chefe.contextoDoChefe.posicaoDoJogador = { x: 0, y: 0, z: 0 };
    chefe.contextoDoChefe.derrubarArvores = (x, z, raio, origemX, origemZ) => contexto.derrubarArvores?.(
      chefe.x + (x - chefe.x) * chefe.escala, chefe.z + (z - chefe.z) * chefe.escala, raio * chefe.escala, origemX, origemZ);
  }
  const jogador = contexto.posicaoDoJogador;
  const visto = chefe.contextoDoChefe.posicaoDoJogador;
  visto.x = chefe.x + (jogador.x - chefe.x) / chefe.escala;
  visto.z = chefe.z + (jogador.z - chefe.z) / chefe.escala;
  visto.y = jogador.y;
  return chefe.contextoDoChefe;
}

// O jogador está no ar (pulando, caindo, lançado)?
function jogadorEstaNoAr(contexto) {
  const jogador = contexto.contextoReal?.posicaoDoJogador || contexto.posicaoDoJogador;
  return jogador.y - obterAlturaDoChao(jogador.x, jogador.z, jogador.y) > AGARRAO.alturaMinimaDoJogador;
}

function deveAgarrar(chefe, contexto) {
  return chefe.viuOJogador && chefe.recargaDoAgarrao <= 0 && jogadorEstaNoAr(chefe.contextoReal)
    && medirDistanciaAteOJogador(chefe, contexto) < AGARRAO.alcance + chefe.regras.raio / chefe.escala;
}

// Ataca na hora, com o golpe que serve para onde o jogador está (fora da recarga ou não)
function contraAtacar(chefe, contexto) {
  chefe.golpesSeguidos = 0;
  const posicao = medirPosicaoDoJogador(chefe, contexto);
  const ataques = chefe.ficha.ataques;
  const daSituacao = chefe.ficha.escolhas[posicao.zona + '-' + posicao.faixa] || {};
  let escolhas = Object.keys(daSituacao).filter((nome) => nome in ataques);
  if (escolhas.length === 0) escolhas = Object.keys(chefe.ficha.escolhas['frente-perto'] || ataques).filter((nome) => nome in ataques);
  if (escolhas.length === 0) return;
  const nome = escolhas[Math.floor(Math.random() * escolhas.length)];
  chefe.estaContraAtacando = true;
  chefe.pausaAteAtacar = 0;
  comecarAcao(chefe, nome, posicao);
}

// Aviso do agarrão: vira rápido para o jogador e abre os braços / a boca (curto: o pulo dura
// menos de 1 s). A pose de cada chefe fica na ficha (posarAgarrao, versão 0.20.51).
function estadoAvisandoOAgarrao(chefe, contexto, segundos) {
  virarPara(chefe, contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z, segundos * 4);
  const proporcao = Math.min(chefe.tempoNoEstado / AGARRAO.tempoDeAviso, 1);
  chefe.pose.inclinacao = -0.15 * proporcao;
  chefe.pose.tremida = 0.3 * proporcao;
  chefe.pose.preparoDoAgarrao = proporcao;
  if (proporcao < 1) return;
  chefe.recargaDoAgarrao = AGARRAO.recarga;
  const alcanca = medirDistanciaAteOJogador(chefe, contexto) < AGARRAO.alcance + chefe.regras.raio / chefe.escala;
  if (alcanca && jogadorEstaNoAr(chefe.contextoReal) && chefe.contextoReal.agarrarJogador?.()) {
    chefe.apertosDados = 0;
    mudarDeEstado(chefe, estadoAgarrando);
  } else {
    mudarDeEstado(chefe, estadoErrouOAgarrao);
  }
}

// Pose do agarrão (versão 0.20.51): agarra fecha os braços / a boca em volta do jogador; aperto
// é um tranco curto em cada aperto; arremessa é o balanço do fim, que joga o jogador longe
function posarSegurando(chefe) {
  const tempo = chefe.tempoNoEstado;
  const pose = chefe.pose;
  pose.agarra = Math.min(tempo / AGARRAO.tempoDeFechar, 1);
  pose.faseDoAgarrao = tempo;
  pose.aperto = 0;
  for (const momento of AGARRAO.momentosDosApertos) {
    pose.aperto = Math.max(pose.aperto, 1 - Math.abs(tempo - momento) / AGARRAO.duracaoDoAperto);
  }
  pose.arremessa = Math.max(0, Math.min((tempo - (AGARRAO.tempoSegurando - AGARRAO.tempoDoArremesso)) / AGARRAO.tempoDoArremesso, 1));
}

// Segura o jogador na mão (ou na boca, ou entre as patas) do chefe, aperta duas vezes e arremessa
function estadoAgarrando(chefe) {
  const real = chefe.contextoReal;
  posarSegurando(chefe);
  // Onde fica o peito do jogador: a ficha diz (mãos, bico, boca); sem isso, na frente do corpo
  if (chefe.ficha.acharPontoDoAgarrao) {
    chefe.ficha.acharPontoDoAgarrao(chefe.partes, pontoDoAgarrao);
  } else {
    const distanciaDaMao = chefe.regras.raio + 0.5;
    pontoDoAgarrao.set(chefe.x + Math.sin(chefe.angulo) * distanciaDaMao,
      chefe.modelo.position.y + chefe.regras.alturaDoNumero * 0.5 + ALTURA_DO_PEITO_DO_JOGADOR,
      chefe.z + Math.cos(chefe.angulo) * distanciaDaMao);
  }
  real.segurarJogador?.(pontoDoAgarrao.x, pontoDoAgarrao.y - ALTURA_DO_PEITO_DO_JOGADOR, pontoDoAgarrao.z, chefe.angulo + Math.PI);
  chefe.pose.tremida = 0.2 + 0.5 * chefe.pose.aperto;
  const multiplicador = MULTIPLICADOR_DO_DANO_DOS_CHEFES * medirMultiplicadorDeDano(chefe.humores, chefe.regrasDosHumores);
  const alturaDoJogador = real.posicaoDoJogador.y;
  if (chefe.apertosDados < AGARRAO.momentosDosApertos.length && chefe.tempoNoEstado >= AGARRAO.momentosDosApertos[chefe.apertosDados]) {
    chefe.apertosDados++;
    real.ferirJogador(Math.round(AGARRAO.danoDoAperto * multiplicador), chefe.x, chefe.z, 0.15, alturaDoJogador, true, false);
  }
  if (chefe.tempoNoEstado >= AGARRAO.tempoSegurando) {
    real.soltarJogador?.();
    // Arremesso: joga longe para a frente dele (com a cambalhota para trás do combate.js)
    real.ferirJogador(Math.round(AGARRAO.danoDoArremesso * multiplicador), chefe.x, chefe.z, 0.3, alturaDoJogador, true, true);
    voltarAPerseguir(chefe, 0.6);
  }
}

// Errou o agarrão: fecha os braços no vazio e fica parado um pouco (a hora de bater)
function estadoErrouOAgarrao(chefe) {
  const proporcao = Math.min(chefe.tempoNoEstado / AGARRAO.tempoParadoQuandoErra, 1);
  chefe.pose.agarra = Math.min(chefe.tempoNoEstado / AGARRAO.tempoDeFechar, 1) * (1 - proporcao);
  chefe.pose.inclinacao = 0.15 * (1 - proporcao);
  if (proporcao >= 1) voltarAPerseguir(chefe);
}
estadoErrouOAgarrao.ehVulneravel = true;

// ---------- Ajudantes ----------

function zerarPose(pose) {
  const fasePasso = pose.fasePasso;
  for (const chave of Object.keys(pose)) pose[chave] = 0;
  pose.fasePasso = fasePasso; // a passada continua de onde parou
}

function medirMultiplicadorDaManca(chefe) {
  return chefe.estaMancando ? MULTIPLICADOR_DA_VELOCIDADE_MANCANDO : 1;
}

// O jogador está na frente dele (meia-volta da frente), até o alcance?
export function estaNaFrenteDoChefe(chefe, contexto, alcance) {
  const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
  const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
  const naFrente = distanciaX * chefe.direcaoX + distanciaZ * chefe.direcaoZ;
  return naFrente > -0.3 && Math.hypot(distanciaX, distanciaZ) < alcance;
}

export function medirDistanciaAteOJogador(chefe, contexto) {
  return Math.hypot(contexto.posicaoDoJogador.x - chefe.x, contexto.posicaoDoJogador.z - chefe.z);
}

export function andar(chefe, direcaoX, direcaoZ, velocidade, segundos, contexto) {
  const tamanho = Math.hypot(direcaoX, direcaoZ);
  if (tamanho < 0.0001) return;
  virarPara(chefe, direcaoX, direcaoZ, segundos);
  // Anda para onde está virado (vira devagar: faz curvas largas)
  const distancia = velocidade * segundos;
  moverChefe(chefe, Math.sin(chefe.angulo) * distancia, Math.cos(chefe.angulo) * distancia, contexto);
  chefe.pose.fasePasso += distancia * (chefe.ficha.passosPorMetro || PASSOS_POR_METRO);
}

export function moverChefe(chefe, deslocamentoX, deslocamentoZ, contexto) {
  const posicao = chefe.modelo.position;
  posicao.x = chefe.x + deslocamentoX;
  posicao.z = chefe.z + deslocamentoZ;
  manterDentroDoMapa(posicao, contexto.limiteDoMapa - 0.5, contexto.obstaculos);
  chefe.x = posicao.x;
  chefe.z = posicao.z;
}

export function virarPara(chefe, direcaoX, direcaoZ, segundos) {
  if (Math.hypot(direcaoX, direcaoZ) < 0.0001) return;
  const anguloDesejado = Math.atan2(direcaoX, direcaoZ);
  const diferenca = medirDiferencaDeAngulo(anguloDesejado, chefe.angulo);
  chefe.angulo += diferenca * (1 - Math.exp(-chefe.regras.velocidadeDeVirar * segundos));
  chefe.modelo.rotation.y = chefe.angulo;
}

// O chefe e o jogador não se atravessam. O jogador não empurra o chefe (versão 0.20.15,
// decisão do dono): quem sai do lugar é o jogador.
function afastarDoJogador(chefe, contexto) {
  afastarJogadorDoInimigo(contexto, chefe.x, chefe.z, chefe.raio + 0.4);
}

// Janelas de vulnerabilidade (leva o dano inteiro)
estadoPreso.ehVulneravel = true;
estadoRecuperando.ehVulneravel = true;
// Estados em que o chefe reage: contra-ataca (golpes seguidos) ou agarra (jogador no ar)
for (const estado of [estadoPerseguindo, estadoVirando, estadoAproximando, estadoRecuperando]) estado.podeReagir = true;

// Ficha do Capelobo: tudo o que é só dele (ver criarChefe)
const FICHA_DO_CAPELOBO = {
  regras: REGRAS_DO_CAPELOBO,
  ataques: ATAQUES_DO_CAPELOBO,
  escolhas: ESCOLHAS_POR_SITUACAO,
  ataquesEmAcao: ATAQUES_EM_ACAO,
  regrasDasPartes: REGRAS_DAS_PARTES,
  criarModelo: criarModeloDoCapelobo,
  posar: posarCapelobo,
  posarAgarrao: posarAgarraoDoCapelobo,
  acharPontoDoAgarrao: acharPontoDoAgarraoDoCapelobo,
  poseInicial: {
    ergue: 0, crava: 0, investida: 0, lingua: 0, mira: 0, puxaDireita: 0, puxaEsquerda: 0, patadaDireita: 0, patadaEsquerda: 0,
    rabada: 0, preparoTapaDireita: 0, preparoTapaEsquerda: 0, tapaDireita: 0, tapaEsquerda: 0,
  },
  posarAviso: posarAvisoDoCapelobo,
  posarRecuperando: posarRecuperandoDoCapelobo,
  // Detalhes de cada golpe, sorteados quando ele começa
  aoComecarAtaque(chefe, nome, posicao) {
    chefe.ladoDaPatada = posicao.lado > 0 ? 'Direita' : 'Esquerda';
    chefe.sentidoDaRabada = Math.random() < 0.5 ? 1 : -1;
    chefe.garradaVaiFalhar = nome === 'garrada' && estaCansado(chefe.humores) && Math.random() < CHANCE_DA_GARRADA_FALHAR_CANSADO;
  },
  // De onde sai o bafo do cansaço: a língua sai da ponta do focinho
  acharBoca(partes, posicao, direcao, giroDaCabeca) {
    partes.lingua.getWorldPosition(posicao);
    partes.cabeca.getWorldQuaternion(giroDaCabeca);
    direcao.set(0, -0.3, 1).applyQuaternion(giroDaCabeca).normalize();
  },
  sortearPartes: sortearPartesDoCapelobo,
};

// Para testes e depuração (?depurar): os estados pelo nome
export const ESTADOS_DO_CHEFE = {
  estadoPatrulhando, estadoPerseguindo, estadoVirando, estadoAproximando, estadoTelegrafando, estadoAtacando,
  estadoPreso, estadoRecuperando, estadoRugindo, estadoDerrotado,
};
