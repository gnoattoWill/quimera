// Tela da fase (desde a versão 1.0.3 é a única tela do jogo: sem HUB, tanques nem Quadro de
// missões). Abre na tela de início: câmera perto do macaquinho, "QUIMERA" e "Toque para
// começar". O toque afasta a câmera e já começa a contagem para a primeira onda.
// Mapa: 'arena' (mapaDaArena.js), o ARQUIPÉLAGO (versão 1.0.7, pedido do dono; o chefe saiu):
// - desde a versão 1.0.28 (etapa R1 do ROGUELITE.md) cada ilha é: UMA ONDA curta → o CHEFE (a
//   Tamarutaca, no recife o Peixe-leão, na vulcânica a Moreia, no gelo a Foca-leopardo; chefes.js, tamarutaca.js, peixeLeao.js,
//   moreia.js), com tiros em leque, roda e espiral (projeteis.js) → a banana (frutas.js) →
//   a próxima ilha e uma passagem de areia sobem do mar (eram 3 ondas até a 1.0.27);
// - o jogador atravessa; chegando, a ilha antiga e a passagem afundam e começa a ilha seguinte,
//   com ondas maiores e mobs mais apressados (arcade.js). Desde a versão 1.0.26 termina na ilha
//   final (depois da 4), com a macaquinha.
// Pérolas (versão 1.0.35, no lugar da pontuação): na primeira vitória de cada ilha e chefe uma
// ostra as solta (ostra.js); em casa viram melhorias (melhorias.js, telaDeMelhorias.js).
// Fim da partida: a barra de vida zerada (5 golpes, versão 1.0.22; eram 3 estrelinhas) = voo para
// o mar e "VOCÊ PERDEU", ou Voltar ao início (menu).
// Volta à tela de início, em casa.
// Fim (versão 1.0.26, pedido do dono): depois da ilha 4 vem a ilha final com a macaquinha. Ao
// chegar, ele anda até ela, os dois se beijam (corações) e aparece o tempo da partida com o botão
// "Voltar para casa" (volta ao hub, na tela de início).
// Escalada (versão 1.0.7, escalada.js): andando contra uma pedra ou um coqueiro, o macaquinho sobe.
// Sem itens nem coleta desde a versão 1.0.1 (decisão do dono): mob derrotado some na fumaça.
//
// Cada mapa é um objeto com: cena, arena (chão para terreno.js), obstaculos, limite,
// posicaoInicial, anguloInicial, inicioDaNeblina, fimDaNeblina, bonecos, armadilhas, mobsDoMapa,
// avisos ({ aoLigar, aoChegarNaNova }), fazerProximaIlhaSubir(), lerFase(), reiniciar() e
// atualizarCenario(posicao, segundos).
// Gestos (GDD 5.2): na missão o jogador está sempre no modo de ataque.
// - toque rápido = F (golpe fraco); segurar = S (golpe forte); a ordem faz os combos (armas.js);
// - deslizar para cima = pular (no chão); para baixo = mergulho (no ar); no chão não faz nada
//   (versão 0.20.21: a pistola e o canhão saíram e não há mais o que recarregar);
// - arrastar = andar; pinça = zoom.
// Sem mira travada e sem números de dano (versão 0.20.14, decisão do dono).
import { esquecerRuidos } from './chefesIlustrados/estilo.js';
import { criarOstraDaIlha, medirDuracaoDaOstra } from './ostra.js';
import { criarTelaDeMelhorias } from './telaDeMelhorias.js';
import { contarPerolasLivres, registrarOndaVencida, registrarVitoria, venceuAlgumaIlha } from './perolas.js';
import { daParaMelhorar, aplicarMelhorias, medirForcaAMais, medirTamanhoDaBarra,
  medirVelocidadeDosPes, medirEsperaAMenosDosBichos, curarNaCaptura } from './melhorias.js';
import { LUGAR_DA_CABANA, LUGAR_DA_OSTRA, LUGAR_DO_LIVRO } from './hub.js';
import { PARTES_DE_CASA, Z_DA_TRILHA } from './ilhaDeCasa.js';
import { criarPasseioEmCasa } from './passeioEmCasa.js';
import { CHEGADA_NO_QUARTO, VISTA_DO_QUARTO, criarQuartoDeCasa } from './quartoDeCasa.js';
import { LUGARES_DA_DECORACAO, LUGARES_DO_QUARTO, lerMontado } from './decoracao.js';
import { criarTelaDoCatalogo } from './telaDoCatalogo.js';
import { criarTelaDeConversa } from './telaDeConversa.js';
import { criarTelaDeBilhetes } from './telaDeBilhetes.js';
import { criarAvisoDePerola, criarTelaDeDecoracao } from './telaDeDecoracao.js';
import { conferirMarcos, registrarTempoDaChegada } from './marcos.js';
import { criarCenasDeChegada, lerDistanciaDaCena, temPiquenique, CENA_DO_FINAL } from './cenasDeChegada.js';
import { CHEGADAS_ATE_O_FINAL, contarChegadas, lerCenaDaVez, receberBilhete, registrarChegada } from './historia.js';
import { criarGaiola } from './gaiola.js';
import { acharMorador, acharPrisioneiro, dizerDicaDoChefe, foiSolto, montarConversa, prepararMoradores, registrarConversa, registrarSolto } from './moradores.js';
import { comerCachoGuardado, comprarDoVendedor, perderAjudas } from './vendedor.js';
import { criarConchaEscudo, DISTANCIA_PARA_COMPRAR, LUGAR_DA_BARRACA, ONDE_SE_COMPRA } from './ilhaDoVendedor.js';
import { criarTelaDoVendedor } from './telaDoVendedor.js';
import { criarPapagaioDasIlhas, vaiAparecerPapagaio, DURACAO_DA_VISITA } from './papagaioNasIlhas.js';
import { prepararCatalogo, registrarCaptura, registrarChefeVencido, registrarDerrotaParaOChefe } from './catalogo.js';
import { Vector3 } from 'three';
import { criarDetectorDeJogadorEscondido, mostrarContornoEscondido, corpoTapaOJogador } from './contornoEscondido.js';
import { criarArena, ILHA_FINAL, ILHA_DO_KRAKEN, NOMES_DAS_ILHAS } from './mapaDaArena.js';
import { NIVEL_DO_MAR, RAIO_DA_ILHA } from './ilhas.js';
import { definirExpressao } from './personagem.js';
import { animarPersonagem } from './animacaoDoPersonagem.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import { LUGARES_DAS_ROUPAS, LUGAR_DO_BAU, ONDE_SE_VESTE } from './roupas.js';
import { animarNoAr, pararPoseNoAr } from './poseNoAr.js';
import {
  criarCamera, enquadrarNaLoja, enquadrarParteDeCasa, enquadrarQuarto, enquadrarQuartoAoArrumar, enquadrarIlhaAoArrumar, enquadrarJogador, enquadrarJogadorEAlvo, multiplicarZoom, ajustarNeblinaACamera, pularCameraParaOEnquadramento, tremerCamera,
  enquadrarRostoDoJogador, comecarTransicaoDeCamera, enquadrarComemoracao, enquadrarApresentacao,
  enquadrarCasal, DISTANCIA_DA_CAMERA_NO_BEIJO,
} from './camera.js';
import {
  criarApresentacao, comecarApresentacao, estaApresentando, atualizarApresentacao, pararApresentacao, medirFocoNoAlvo,
  medirGiroDaCamera, medirAproximacaoDaCamera, estaSaindoDaApresentacao, APRESENTACAO_IMPACTO, APRESENTACAO_ACABOU,
  APRESENTACAO_SAIU_DO_MAR,
} from './apresentacaoDoMob.js';
import {
  criarComemoracao, comecarComemoracao, estaComemorando, atualizarComemoracao, pararComemoracao, medirAproximacao,
} from './comemoracaoDaCaptura.js';
import { joystick, definirJoystickHabilitado } from './entrada.js';
import { escurecerTela, clarearTela } from './telaPreta.js';
import {
  contarTempoJogado, obterArmasEquipadas,
  jaFoiApresentado, marcarComoApresentado, comecarTestesNoSave, terminarTestesNoSave,
} from './save.js';
import { definirTerreno, obterSolidos, obterAlturaDoChao, estaNoAr, prenderNaPosicao, amaciarAQueda, DIFERENCA_DE_ALTURA_PARA_ACERTAR } from './terreno.js';
import { ALTURA_DO_JOGADOR_PRESO } from './bolhas.js';
import { criarSalaDeTestes } from './salaDeTestes.js';
import { trazerParaOMarNaTela } from './marNaTela.js';
import { criarOndasDeImpacto, criarNuvensDeFumaca, criarEspirrosDeAgua, criarBolasDeFogo } from './efeitosDeParticulas.js';
import { criarEstrelinhas } from './estrelinhas.js';
import {
  tocarTapa, tocarQuiqueNaConcha, atualizarMacaco, tocarDano, tocarDesmaio, tocarSplash, tocarExplosao, atualizarPassarinhos,
  tocarBolhaSoprada, tocarBolhaEstourando, tocarMordida, tocarBeijo, tocarMacaco, tocarNotaDoGolpe,
  tocarBaqueDeMadeira, tocarSuspenseDaApresentacao, tocarImpactoDaApresentacao,
  tocarRisadaDoChefe, tocarSocoDoChefe, tocarTerremoto, tocarFrutaEscolhida, tocarEstrelaAparecendo,
  tocarRoncoDoBuraco, tocarChaoQueimando, tocarEspinhos, tocarProjeteis, tocarCuspe, tocarChoque,
} from './sons.js';
import {
  criarChefe, comecarLutaDoChefe, liberarChefe, esconderChefe, atualizarChefe, animarChefeNaCena,
  acertarChefeComBicho, causarDanoNoChefe, podeLevarBichoJogado, criarBarraDoChefe, lerPedacosDaBarra, adiantarFase, deixarTonto, andarComChefe, DANO_DO_GOLPE_COM_BICHO,
} from './chefes.js';
import { FICHA_DA_TAMARUTACA } from './tamarutaca.js';
import { FICHA_DA_MOREIA, acharBuracoMaisLonge } from './moreia.js';
import { criarChaoQuente } from './chaoQuente.js';
import { FICHA_DO_PEIXE_LEAO } from './peixeLeao.js';
import { FICHA_DA_FOCA_LEOPARDO } from './focaLeopardo.js';
import { pedirLuz } from './escuridao.js';
import { FICHA_DO_TAMBORIL } from './tamboril.js';
import { FICHA_DO_CROCODILO } from './crocodilo.js';
import { VELOCIDADE_NA_LAMA } from './lamaDoMangue.js';
import { FICHA_DO_KRAKEN } from './kraken.js';
import { criarProjeteis } from './projeteis.js';
import { criarEstouroDosTiros } from './estouroDosTiros.js';
import { criarAtaqueDoMar } from './ataqueDoMar.js';
import { soltarTirosDoMob } from './tirosDosMobs.js';
import { criarFrutas, aplicarFruta, zerarFrutasDaPartida } from './frutas.js';
import { criarCoracoes } from './coracoes.js';
import { criarAbertura, estaNaAbertura, comecarAbertura, atualizarAbertura, terminarAbertura } from './aberturaDoJogo.js';
import { criarBananaSolta, tirarBananaDoCacho, VIDA_POR_BANANA } from './bananeira.js';
import { OPCOES_DOS_MAPAS } from './cenario.js';
import { comecarMusica, pararMusica, trocarMusica } from './musica.js';
import { ARCADES } from './missoes.js';
import {
  escolherMobsDaOnda, acharLugarEmVolta, TEMPO_ANTES_DA_PRIMEIRA_ONDA, TEMPO_ENTRE_AS_ONDAS,
  ONDAS_POR_ILHA, medirTamanhoDaOnda, medirTempoParadoDaIlha, medirAtrasoDoAtaqueDaIlha, medirRitmoDaIlha, medirDanoDosMobs,
  sortearTiposDaOnda, sortearTiposDaPartida, NOMES_DOS_MOBS,
  ORDEM_DOS_TIPOS_NAS_ONDAS, embaralhar,
} from './arcade.js';
import {
  criarEstadoDaEscalada, estaEscalando, tentarComecarEscalada, atualizarEscalada, soltarEscalada, posarEscalando, pularDaParede,
} from './escalada.js';
import { criarBarraDoMenu } from './barraDoMenu.js';
import {
  criarEstadoDeCombate, tentarAtacar, causarDanoNoJogador,
  atualizarCombate, medirMultiplicadorDeVelocidade, cortarRecuperacaoParaAndar,
  tentarPular,
  equiparArmasNoCombate,
} from './combate.js';
import {
  atualizarMobPego, capturarMob, religarMobPego, atualizarArremessoNoMar, registrarAcertoDoBicho, jogarMobPegoNoMar, jogarMobPegoNoAlvo, medirDesvioDaFrente,
  cancelarPreparoDoArremesso, atualizarPreparoDoArremesso, esconderArmaDoJogador, soltarMobPego,
} from './mobPego.js';
import {
  acharBichoParaTrocar, trocarBicho, vestirBicho, vestirRaro, despirBicho, terminarDeVestir, atualizarBichoDeRoupa,
} from './bichoDeRoupa.js';
import { LUGARES_QUE_OCUPA } from './roupasDeBicho.js';
import { segurarComAsPincas, medirVelocidadeDoPoder, estaPlanando, medirQuedaPlanando, medirGolpesDoRaio, temPoderDobrado } from './poderesDasRoupas.js';
import { criarDuplas } from './duplas.js';
import { criarGaiolasDosRaros, MEIA_DISTANCIA_DAS_GAIOLAS } from './gaiolasDosRaros.js';
import { criarBrilhosDourados } from './brilhosDourados.js';
import { criarArremessos, RITMO_DO_CHEFE_LENTO } from './arremessosDosBichos.js';
import { criarRaios } from './raios.js';
import { criarIconeDoPoder } from './iconeDoPoder.js';
import { criarNumerosDeDano } from './numerosDeDano.js';
import { comecarTapa, atualizarTapa, cancelarTapa, ALCANCE_DA_MIRA } from './tapa.js';
import { comecarProximaDanca, dancar, pararDeDancar, lerDancaAtual } from './dancas.js';
import { criarRastrosDaArma, atualizarRastrosDaArma, limparRastrosDaArma, lerCorteDaArma } from './rastroDaArma.js';
import { criarSangue } from './sangue.js';

// Cena da ilha nova subindo do mar (versão 1.0.20, pedido do dono)
const TAMANHO_DA_ILHA_NA_APRESENTACAO = 5; // câmera bem longe: a ilha inteira cabe
const ESPERA_DA_CENA_DA_ILHA = 1; // segundos subindo antes da cena (ela leva 4 s para subir)
const TEMPO_NA_PRIMEIRA_ILHA = 1.5; // segundos depois do nome, com duas ilhas: a câmera desliza até a outra
const TEMPO_A_MAIS_COM_DUAS_ILHAS = 2.1; // segundos
const IMPACTO_DA_CENA_DA_ILHA = 2.2; // segundos da cena: a ilha rompe a água e "ILHA N" bate na tela
const INTERVALO_DOS_ESPIRROS_DA_ILHA = 0.09; // segundos entre um espirro d'água e outro na costa
const ESPIRROS_NO_IMPACTO_DA_ILHA = 10; // a roda de espirros quando o nome bate na tela
const pontoDoPuloDaApresentacao = new Vector3(); // reaproveitado
const JOYSTICK_PARADO = { estaAtivo: false, direcaoX: 0, direcaoY: 0 };
const TEMPO_PARA_A_ESCADINHA_VOLTAR = 1.5; // segundos sem golpear: o som do golpe volta à nota de baixo (versão 1.0.27)
// Encontro com a macaquinha (versão 1.0.26)
const DISTANCIA_DO_BEIJO = 0.8; // metros entre os dois, de frente
const TEMPO_MAXIMO_ANDANDO_ATE_ELA = 5; // segundos (se algo travar o caminho, o beijo vem assim mesmo)
const VELOCIDADE_ANDANDO_ATE_ELA = 0.6; // da velocidade normal
const INCLINACAO_DO_BEIJO = 0.36; // radianos para a frente, os dois
const MOMENTO_DO_BEIJO = 0.6; // segundos inclinando até os focinhos se encostarem
const DURACAO_DO_BEIJO = 2.4; // segundos até aparecer o tempo
const DURACAO_DOS_CREDITOS = 16; // segundos (a mesma do subirCreditos, estilo.css)
const TEMPO_PARA_PODER_PULAR = 0.4; // segundos: um toque de antes da cena não a pula
const TEMPO_ESCURECENDO_AO_VOLTAR = 0.7;
const rastrosDaArma = criarRastrosDaArma(); // rastro da lâmina no golpe (rastroDaArma.js)
// Sem barra de vida, números de dano, barras dos inimigos, minimapa nem mapa desde a versão
// 1.0.6 (decisão do dono): quem apanha mostra estrelinhas na cabeça (estrelinhas.js).
const TAMANHO_DA_FUMACA_DO_MOB = 1.2; // mob morto some numa fumaça (versão 0.20.63)
const TAMANHO_DA_EXPLOSAO = 2.1; // bicho gasto explodindo na mão (versão 1.0.14)
const TREMOR_DA_EXPLOSAO = 0.4;
// Mobs das ondas pulam do mar (versão 1.0.11, pedido do dono; antes apareciam numa fumaça)
// Tamanho dos espirros d'água (versão 1.0.63: maiores)
const ESPIRRO_AO_SAIR = 1.4;
const ESPIRRO_AO_CAIR = 1.8;
const ESPIRRO_DO_MACAQUINHO = 2.2;
const ESPIRRO_DO_CHEFE = 3;
const DISTANCIA_DO_PULO_DO_MAR = 3; // metros para fora da beira da ilha
const PROFUNDIDADE_DE_ONDE_O_MOB_PULA = 0.5; // metros abaixo da água
const ATRASO_ENTRE_OS_PULOS_DO_MAR = 0.12; // segundos entre um mob e o próximo
const DISTANCIA_DO_BICHO_JOGADO_NO_MAR = 4; // metros para fora da beira (bicho trocado)
const pontoNoMar = { x: 0, y: 0, z: 0 }; // reaproveitado
const FRACAO_DO_SANGUE_PARA_FORA = 0.35; // do meio do alvo até o jogador
const ALTURA_DO_NUMERO_NO_MOB = 1.6;
// Bicho jogado (versão 1.0.29: deslizar para baixo, vai no inimigo)
// Bicho de roupa (versão 1.0.72)
const COR_DAS_PINCAS = 0xff4a2e;
const ALTURA_DO_PUF = 1.1; // metros: a fumacinha de vestir, na cabeça
const TAMANHO_DO_PUF = 0.38;
const ESPERA_DAS_GAIOLAS = 0.4; // segundos depois da ostra e do prisioneiro (bichos raros, versão 1.0.73)
const TEMPO_ENTRE_BRILHOS_DO_RARO = 0.22; // segundos: em volta de quem veste um dourado
const DURACAO_DO_NOME_DA_DUPLA = 1.5; // segundos
const TONTO_DEPOIS_DO_BELISCAO = 1.5; // segundos, no mínimo
const ALCANCE_DO_RAIO = 5; // metros: com o alvo já tonto, o raio procura outro até aqui
const ALTURA_DE_ONDE_SAI_O_RAIO = 1.6; // metros acima dos pés do macaquinho
const ALTURA_DO_CHEFE_NA_FRENTE = 2.2; // metros: chefes e tentáculos para o contorno do macaquinho tapado
const GOLPES_DO_BICHO_JOGADO_NO_MOB = 3; // um mob inteiro (GOLPES_PARA_DERROTAR_MOB)
const INTERVALO_ENTRE_OS_POPS = 0.06; // segundos: os tiros estourando
const TREMOR_DO_ESTOURO = 0.35;
const ALCANCE_DO_BICHO_JOGADO = 14; // metros até o inimigo
const ALCANCE_PARA_SOLTAR_A_MIRA = 3; // metros até a borda: já mirando, solta passando disso (era 5; ALCANCE_DA_MIRA fica em tapa.js)
const ABERTURA_DO_ARREMESSO = 0.6; // radianos (~35°) para cada lado da frente do corpo
const NUMERO_ACIMA_DO_GOLPE_NO_CHEFE = 1; // metros acima de onde sai o sangue
const ALTURA_DO_NUMERO_NO_JOGADOR = 1.5;
// Dano nos acertos no jogador (versão 1.0.30, pedido do dono: "aumente dano de mobs e chefes"):
// golpes da barra (10) que cada acerto tira. Era 1 para todos.
// Pulo da parede ao soltar o dedo agarrado (versão 1.0.32)
const DISTANCIA_DO_PULO_DA_PAREDE = 3.4; // metros para trás
const DURACAO_DO_PULO_DA_PAREDE = 0.55; // segundos
const direcaoDoPuloDaParede = { x: 0, z: 0 }; // reaproveitado
const GOLPES_DO_ACERTO_DO_CHEFE = 2; // (3 até a versão 1.0.36)
// Chão quente da ilha vulcânica (versão 1.0.33, chaoQuente.js)
const GOLPES_DO_CHAO_QUENTE = 1;
// Projéteis (versão 1.0.36, projeteis.js): tiram pouco, porque são muitos
const GOLPES_DO_PROJETIL = 1;
const PULINHO_DO_PROJETIL = 0.12;
const ALTURA_MAXIMA_NO_GELO = 0.2; // metros: em cima de um bloco não escorrega (versão 1.0.37)
// Ilhas secretas (versão 1.0.47, etapa R12): o chefe de cada uma
const LUZ_DA_APRESENTACAO = 3; // metros
const FICHAS_SECRETAS = { abismo: FICHA_DO_TAMBORIL, mangue: FICHA_DO_CROCODILO };
// Corais do recife (versão 1.0.36): às vezes escondem um bicho
const CHANCE_DE_BICHO_NO_CORAL = 0.35;
const MAXIMO_DE_BICHOS_PARA_O_CORAL_SOLTAR = 3; // com mais que isso na ilha, o coral vem vazio
const PULINHO_NO_CHAO_QUENTE = 0.12; // de 0 a 1: a força do pulo de dor
const ALTURA_DAS_ESTRELINHAS_NO_JOGADOR = 2.15; // metros acima dos pés (em cima do cabelo)
const TEMPO_DA_BANANA_VOANDO = 0.35; // segundos do cacho até a boca (versão 1.0.24)
const TEMPO_DA_MORDIDA = 0.15; // segundos encolhendo na boca
const ALTURA_DA_BOCA = 1.05; // metros acima dos pés
const ESTRELAS_DO_JOGADOR_TONTO = 3; // estrelinhas girando na cabeça quando está tonto (a vida fica na barra)
// Pontuação (versão 1.0.7, GDD 8.4)
// Pérolas (versão 1.0.35)
const DISTANCIA_DA_OSTRA = 2.8; // metros na frente do jogador
const DISTANCIA_DA_GAIOLA = 3.2; // metros na frente do macaquinho (versão 1.0.41)
const MAXIMO_DA_GAIOLA_ATE_O_MEIO = 7.5; // metros
const MAXIMO_DA_GAIOLA_NO_NAVIO = 3.4; // o convés pode ter quebrado em volta
const ALCANCE_DO_TOQUE_NA_GAIOLA = 2.6; // metros até a borda dela
const ESPERA_ENTRE_CONFERIR_MARCOS = 0.6; // segundos
// Em casa (versão 1.0.53)
const TEMPO_ATE_TROCAR_DE_CENA = 0.45; // segundos: a tela preta cobre a troca (css, telaPreta)
const TEMPO_DA_VOLTINHA = 1.1; // segundos: provando uma roupa nova (versão 1.0.54)
const VELOCIDADE_AO_PARTIR = 1.7; // correndo pela passagem até a ilha 1
const ENTRADA_DA_PASSAGEM_DE_CASA = -8.5; // z: primeiro alinha com ela
const TEMPO_SEM_DANO_DA_VIDA_EXTRA = 3; // segundos
const ESPERA_PARA_A_ILHA_SUBIR = 1.5; // segundos depois da fruta escolhida
// Ilha do vendedor (versão 1.0.59): quando as próximas ilhas começam a subir
const ESPERA_NO_VENDEDOR = 7; // segundos depois de chegar, se ele não abrir a loja...
const ESPERA_DEPOIS_DA_LOJA = 1; // ...ou depois de fechar
const ENQUADRE_DO_VENDEDOR = { x: 0.5, y: 0.6, distancia: 5.9 };
const DE_COSTAS_NA_LOJA = 2.5; // radianos
const TEMPO_SEM_DANO_DA_CONCHA = 1.2; // segundos depois de ela quebrar
const RAIO_DO_PAPAGAIO = 8.5; // metros do meio da ilha, no máximo
const LUGARES_DO_PAPAGAIO = [[1.7, -1.1], [-1.7, -1.1], [1.8, 0.9], [-1.8, 0.9], [0, 2]]; // metros em volta do jogador
// Chefe e frutas (versão 1.0.28, etapa R1)
const ESPERA_PARA_O_CHEFE = 1.6; // segundos depois da onda vencida
const ESPERA_PARA_AS_FRUTAS = 1.2; // segundos depois do chefe cair no mar
const ESPERA_PARA_O_KRAKEN = 2.6; // segundos depois de chegar no navio (versão 1.0.40): lá não tem onda
const TAMANHO_DO_CHEFE_NA_APRESENTACAO = 2.3; // a câmera fica mais longe (ela tem ~2,3 m)
const ALTURA_DO_MEIO_DO_CHEFE = 1.2; // metros: para onde a câmera olha na apresentação
const DISTANCIA_DO_CHEFE_ATE_O_MEIO = 2.5; // metros do meio da ilha, do lado oposto ao jogador
const DISTANCIA_DO_PULO_DO_CHEFE = 4; // metros para fora da beira (de onde ela pula)
const DURACAO_DA_CAMERA_LENTA = 0.75; // segundos de verdade
const RITMO_DA_CAMERA_LENTA = 0.22;
const ALTURA_DO_SANGUE_NO_CHEFE = 1.7;
const DISTANCIA_DAS_FRUTAS_ATE_O_JOGADOR = 3.2; // metros na frente dele (para onde a câmera olha)
const MAXIMO_DAS_FRUTAS_ATE_O_MEIO = 6.5; // metros: a fileira não sai da ilha
const pontoDoChefe = { x: 0, z: 0 }; // reaproveitado

// Como criar cada mapa (cada um é criado só na primeira vez que o jogador entra nele)
const CRIADORES_DOS_MAPAS = {
  arena: criarArena, // o arquipélago (versão 1.0.7, mapaDaArena.js)
};
// Lançador: segundos entre o toque e o deslize para cima (versão 0.20.53)
// Captura pelo toque (versão 0.20.70): o dedo precisa cair a até tantos pixels do meio do mob
// Dano no jogador (versão 0.20.70, decisão do dono): ele pisca enquanto não pode levar outro golpe
const PISCADAS_POR_SEGUNDO = 8;
// Desmaio (versão 1.0.12, decisão do dono): o personagem voa em arco girando e cai no mar,
// depois a tela escurece e volta à tela de início
const DURACAO_DO_VOO_PARA_O_MAR = 1.1; // segundos no ar
const ALTURA_DO_VOO_PARA_O_MAR = 6; // metros acima do ponto mais alto do arco
const DISTANCIA_DO_VOO_PARA_O_MAR = 5; // metros para fora da beira
const DISTANCIA_PARA_MIRAR_O_VOO = 30; // mira longe na direção do golpe (acha a beira certa)
const VOLTAS_NO_VOO = 2.5; // cambalhotas para trás durante o voo
const MOMENTO_DE_ESCURECER = 1.6;
const MOMENTO_DE_RECOMECAR = 3.4;


// aoRecomecar(): fim da partida (desmaio ou desistência): a tela entra de novo e volta à
// tela de início, com a fase do zero (ilha 1).
export function criarTelaDeMissao({ aoRecomecar, renderizador }) {
  const camera = criarCamera();
  const detectarJogadorEscondido = criarDetectorDeJogadorEscondido();
  const jogador = criarJogador();
  // Estrelinhas dos golpes levados (versão 1.0.6): com 3 o jogador desmaia
  const estrelinhasDoJogador = criarEstrelinhas(jogador.modelo, ALTURA_DAS_ESTRELINHAS_NO_JOGADOR);
  jogador.mostraContornoEscondido = true; // atrás de parede, ponte ou plataforma: contorno preto
  const mapasCriados = {};
  let mapa = null;
  let combate = criarEstadoDeCombate();
  let estaAtiva = false;
  // Tela de início (versão 1.0.3): câmera perto do macaquinho, esperando o toque
  let estaNaTelaDeInicio = false;
  const telaDeBloqueio = document.getElementById('telaDeBloqueio');
  const perolasDoBloqueio = document.getElementById('perolasDoBloqueio');
  // Escalada (versão 1.0.7, escalada.js)
  const escalada = criarEstadoDaEscalada();

  // ---------- HUD ----------
  const hud = document.getElementById('hudDoCombate');
  const barraDeVida = document.getElementById('barraDeVida');
  const preenchimentoDaVida = document.getElementById('preenchimentoDaVida');
  const rastroDaVida = document.getElementById('rastroDaVida');
  let fracaoDaVidaMostrada = 1;
  let tamanhoDaBarraMostrado = 1;
  // Banana comida (versão 1.0.24): uma só, reaproveitada
  const bananaVoando = criarBananaSolta(OPCOES_DOS_MAPAS);
  const pontoDeSaidaDaBanana = new Vector3();
  let tempoDaBananaVoando = -1; // >= 0: voando até a boca
  let cachoDaSubida = null; // o cacho de que já comeu nesta subida
  // Encontro com a macaquinha (versão 1.0.26). fase: null | 'andando' | 'beijo' | 'fim' | 'voltando'
  const encontro = { fase: null, tempo: 0, giroDaCamera: 0, cena: 1 };
  const controleDoEncontro = { estaAtivo: true, direcaoX: 0, direcaoY: 0 };
  const lugarDaMacaquinha = new Vector3();
  const meioDoCasal = new Vector3();
  const coracoes = criarCoracoes();
  let segundosDaPartida = 0; // do toque na tela de início até chegar na macaquinha
  // Cutscene de abertura (versão 1.0.27): só quando o jogo abre
  const abertura = criarAbertura();
  const avisoDaCena = document.getElementById('avisoDaCena');
  const creditos = document.getElementById('creditos');
  const tituloDoFim = document.getElementById('tituloDoFim');
  const contagemDeChegadas = document.getElementById('contagemDeChegadas');
  let tempoDoAvisoDaCena = 0;
  let jaMostrouAbertura = false;
  const avisoDePular = document.getElementById('avisoDePular');
  const telaDoFim = document.getElementById('telaDoFim');
  const tempoDoFim = document.getElementById('tempoDoFim');
  const perolasDoFim = document.getElementById('perolasDoFim');
  // Voltar ao início (desistir): a pergunta abre pela barra do menu (versão 0.20.35; antes eram 5 deslizes para baixo)
  const confirmacaoDeVoltar = document.getElementById('confirmacaoDeVoltar');
  const botaoConfirmarVoltar = document.getElementById('botaoConfirmarVoltar');
  // Quem apanha dos golpes: bonecos e mobs
  let alvosDosGolpes = [];
  let tempoDeCameraLenta = 0;
  let inimigosDaIlha = []; // os mobs, o chefe e os tentáculos
  let alvosDoTapa = []; // as bolhas e os mobs (versão 1.0.20: o tapa estoura bolhas)
  let estavaPiscando = false;
  let tempoDesmaiado = -1; // >= 0: desmaiou (conta o tempo desde o desmaio)
  const comemoracao = criarComemoracao(); // capturou um bicho: pose e zoom (versão 1.0.10)
  // Tipo novo na onda (versão 1.0.18): o primeiro bicho dele é apresentado ao cair na ilha
  const apresentacao = criarApresentacao();
  // Desde a versão 1.0.28 vêm 2 tipos novos por ilha: uma fila, um apresentado de cada vez
  const mobsParaApresentar = [];
  let jaMostrouASegundaIlha = false; // cena das duas ilhas (versão 1.0.49)
  let cenaDaApresentacao = 'mob'; // 'mob', 'ilha' (versão 1.0.20) ou 'chefe' (1.0.28): muda os efeitos
  let tempoAteOProximoEspirro = 0; // cena da ilha: espirros d'água na costa
  let tempoParaACenaDaIlha = -1; // > 0: a ilha começou a subir; a cena começa quando chegar a 0
  const textoDaApresentacao = document.getElementById('apresentacaoDoMob');
  const tituloNaApresentacao = document.getElementById('tituloNaApresentacao');
  const nomeNaApresentacao = document.getElementById('nomeNaApresentacao');
  const botaoProximaOnda = document.getElementById('botaoProximaOnda');
  const objetivoDaMissao = document.getElementById('objetivoDaMissao');
  const barraDoMenu = criarBarraDoMenu({
    aoPedirVoltar: () => {
      if (estaAtiva && tempoDesmaiado < 0) confirmacaoDeVoltar.hidden = false;
    },
    aoAbrirTestes: () => {
      if (estaAtiva && tempoDesmaiado < 0 && !salaDeTestes.estaLigada) aoRecomecar({ pularCamera: true, vaiParaOsTestes: true });
    },
  });
  // Partículas (efeitosDeParticulas.js)
  const ondasDeImpacto = criarOndasDeImpacto(); // onde o ataque aéreo bate no chão
  // O bicho jogado no chefe estoura os tiros (versão 1.0.71). O som de cada um, sem amontoar
  let tempoAteOProximoPop = 0;
  const estouroDosTiros = criarEstouroDosTiros(() => {
    if (tempoAteOProximoPop > 0) return;
    tempoAteOProximoPop = INTERVALO_ENTRE_OS_POPS;
    tocarBolhaEstourando();
  });
  const nuvensDeFumaca = criarNuvensDeFumaca(); // mobs mortos somem nela
  const bolasDeFogo = criarBolasDeFogo(); // bicho gasto explodindo na mão (versão 1.0.14)
  const espirrosDeAgua = criarEspirrosDeAgua(); // mobs pulando do mar e caindo nele (versão 1.0.11)
  const cenas = criarCenasDeChegada({ usarCurvatura: true }, {
    espirro: (x, y, z, tamanho) => espirrosDeAgua.emitir(x, y, z, tamanho),
    fumaca: (x, y, z, tamanho) => nuvensDeFumaca.emitir(x, y, z, tamanho),
    coracoes: (x, y, z, quantidade) => coracoes.soltar(x, y, z, quantidade),
    avisar: (texto) => avisarNaCena(texto),
    // Voltam inteiros na próxima partida (restaurarObjetosDaIlha)
    derrubar: (estaNaFrente) => {
      for (const objeto of mapa.objetosDestrutiveis.objetos) {
        if (!objeto.podeSerAcertado || !estaNaFrente(objeto.x, objeto.z)) continue;
        for (let golpe = 0; golpe < 10 && !objeto.estaQuebrado; golpe++) objeto.receberGolpe(1);
      }
    },
  });
  // Voo do personagem para o mar quando perde (versão 1.0.12)
  const pontoDoNocauteadoNoMar = { x: 0, y: 0, z: 0 }; // versão 1.0.13
  const vooParaOMar = { deX: 0, deY: 0, deZ: 0, ponto: { x: 0, y: 0, z: 0 }, caiu: false };
  // Bicho trocado (mobPego.js): o ponto no mar, para fora da ilha, atrás de onde o jogador está
  // Versão 1.0.63: sempre num pedaço de mar que a câmera mostra (marNaTela.js), para o espirro aparecer
  const acharMarNaTela = (x, z, distancia, saida, ocupados) => trazerParaOMarNaTela(mapa.acharPontoNoMar(x, z, distancia, saida), mapa, camera, jogador.modelo.position, distancia, ocupados);
  const acharLugarDoBichoNoMar = (x, z, saida) => acharMarNaTela(x, z, DISTANCIA_DO_BICHO_JOGADO_NO_MAR, saida);
  const sangue = criarSangue(); // jato de sangue quando o golpe acerta um mob (sangue.js)
  const iconeDoPoder = criarIconeDoPoder(); // versão 1.0.72
  const numerosDeDano = criarNumerosDeDano(); // o número de cada golpe na tela (versão 1.0.29)
  const direcaoDoCorte = new Vector3();
  const pontaDaLamina = new Vector3();

  let missao = ARCADES[0]; // missão atual (ver missoes.js)
  // Arquipélago (versão 1.0.7): número da ilha (1, 2, 3...) e a onda dela (-1 antes da primeira;
  // igual a ONDAS_POR_ILHA = ilha vencida)
  let numeroDaIlha = 0; // 0 = o hub (versão 1.0.23); 1, 2, 3... as ilhas de luta
  let indiceDaOnda = -1;
  let tempoAteAProximaOnda = -1; // > 0: contando para a próxima onda
  let tempoParaAIlhaSubir = -1; // > 0: fruta escolhida, contando para a próxima ilha subir do mar
  // Etapa da ilha (versão 1.0.28): null (hub) | 'onda' | 'chefe' | 'frutas' | 'travessia'
  let etapaDaIlha = null;
  let tempoParaOChefe = -1; // > 0: onda vencida, contando para o chefe pular do mar
  let tempoParaAsFrutas = -1; // > 0: o chefe caiu no mar, contando para as frutas aparecerem
  const ataqueDoMar = criarAtaqueDoMar({
    espirrar: (x, z, tamanho) => espirrosDeAgua.emitir(x, NIVEL_DO_MAR, z, tamanho),
    aoAvisar: () => tocarSplash(true),
    aoSoltar: () => tocarSplash(false),
  });
  const barraDoChefe = criarBarraDoChefe();
  // Tempo total da última partida, na tela de início até a próxima começar (versão 1.0.45)
  const tempoDaUltimaPartida = document.getElementById('tempoDaUltimaPartida');
  let totalDaOnda = 0;
  let mortosNaOnda = 0;
  let hudEscondidoNoHub = null; // null: ainda não decidiu (versão 1.0.32)
  const sinalDaVidaExtra = document.getElementById('sinalDaVidaExtra');
  let guardadosNaTela = 0;
  let ostraDaIlha = null; // criada com o mapa
  // Distribuir as pérolas na ostra de casa (versão 1.0.35)
  const telaDeMelhorias = criarTelaDeMelhorias({
    aoMudar: () => tocarEstrelaAparecendo(3),
    aoFechar: () => {
      aplicarMelhorias(combate);
      mostrarObjetivo();
      passeio.arrumar();
    },
  });
  // Catálogo de bichos e chefes, no livro de casa (versão 1.0.40)
  const telaDoCatalogo = criarTelaDoCatalogo({ renderizador, aoTocar: () => tocarEstrelaAparecendo(1) });
  // Moradores de casa e a gaiola do prisioneiro (versão 1.0.41, etapa R8)
  const telaDeConversa = criarTelaDeConversa({
    aoFalar: (id) => {
      mapa.moradores.conversar(id);
      tocarEstrelaAparecendo(2);
    },
    aoFechar: () => {
      mapa.moradores.conversar(null);
      mapa.moradores.arrumar();
      mapa.correio.arrumar();
      passeio.mostrar(true);
    },
    abrirBilhetes: (ids, comeco) => telaDeBilhetes.abrir(ids, comeco),
    abrirDecoracao: abrirLoja,
  });
  // Em casa se desliza de uma parte para a outra (versão 1.0.53)
  const passeio = criarPasseioEmCasa({ jogador, camera, listarCoisas: listarCoisasDeCasa, aoTrocarDeParte: () => tocarEstrelaAparecendo(1), aoArrumar: abrirLoja, aoSair: () => trocarDeCena(false) });
  let quarto = null; // a casa por dentro, criada na primeira vez que ele entra
  let estaNoQuarto = false;
  let estaSeVestindo = false; // no baú de roupas (versão 1.0.54)
  let tempoSeVestindo = 0;
  const roupasProvadas = {}; // lugar do corpo: id
  let estaPartindo = false; // correndo para a ilha 1
  let tempoDaTrocaDeCena = -1; // -1: não está trocando
  let vaiEntrarNoQuarto = false;
  // Bilhetes da macaquinha (versão 1.0.43, etapa R9)
  const telaDeBilhetes = criarTelaDeBilhetes({
    aoAbrir: () => tocarEstrelaAparecendo(3),
    aoFechar: () => {
      mapa.correio.arrumar(); // a garrafa some depois de lida
      mapa.moradores.arrumar();
      passeio.arrumar();
    },
  });
  // A loja da Lontra e o aviso de pérola ganha (versão 1.0.46, etapa R10)
  const telaDeDecoracao = criarTelaDeDecoracao({
    aoMostrar(lugar, id) {
      if (estaSeVestindo) provarRoupa(lugar, id);
      else mapa.decoracao.mostrar(lugar, id); // no quarto tudo é solto (versão 1.0.56)
    },
    aoTocar: () => tocarEstrelaAparecendo(1),
    aoComprar: () => tocarFrutaEscolhida(),
    aoFechar: () => {
      // O que só estava à mostra some
      quarto?.lerMoveis();
      if (estaSeVestindo) vestirEmCasa();
      else if (!estaNoQuarto) {
        mapa.arrumarDecoracao();
        porJogadorEm(passeio.lerParte().x, Z_DA_TRILHA, 0); // na trilha não há enfeite em cima dele
      } else if (!quarto.estaLivre(jogador.modelo.position.x, jogador.modelo.position.z)) porJogadorEm(CHEGADA_NO_QUARTO.x, CHEGADA_NO_QUARTO.z, 0);
      definirJoystickHabilitado(estaNoQuarto);
      estaSeVestindo = false;
      jogador.modelo.visible = true;
      passeio.mostrar(true, !estaNoQuarto);
    },
  });
  const avisoDePerola = criarAvisoDePerola(() => tocarEstrelaAparecendo(3));
  let tempoParaConferirMarcos = 0;
  // Os marcos saem do save: basta olhar de vez em quando. O aviso espera as cenas e as telas abertas
  function atualizarGanhos(segundos) {
    if (salaDeTestes.estaLigada) return;
    tempoParaConferirMarcos -= segundos;
    if (tempoParaConferirMarcos <= 0) {
      tempoParaConferirMarcos = ESPERA_ENTRE_CONFERIR_MARCOS;
      avisoDePerola.mostrar(conferirMarcos());
    }
    avisoDePerola.mostrarProximo();
  }
  // Cada chefe tem a música dele (versão 1.0.47), da apresentação até a derrota; a fase a deixa mais cheia
  function atualizarMusica() {
    const chefe = mapa.chefe;
    const estaEmCena = chefe && (chefe.estaLutando || (chefe.modelo.visible && chefe.vida > 0));
    if (etapaDaIlha === 'chefe' && estaEmCena) trocarMusica(chefe.ficha.nome, chefe.fase);
    else trocarMusica(null);
  }
  // ---------- Sala de testes (versão 1.0.63, salaDeTestes.js) ----------
  const salaDeTestes = criarSalaDeTestes({
    trocarIlha: irParaIlhaDeTeste,
    soltarBichos(tipo, quantidade) {
      garantirBichos(tipo, quantidade);
      soltarBichosDoChefe(quantidade, { tipos: [tipo] });
    },
    porBichoNaMao: porBichoDeTesteNaMao,
    vestirBicho: vestirBichoDeTeste,
    formarDupla([naMao, deRoupa]) {
      vestirBichoDeTeste(deRoupa);
      terminarDeVestir(combate, jogador, avisosDaRoupa);
      porBichoDeTesteNaMao(naMao);
    },
    chamarRaros: () => raros.chamar(0, prepararBichosRaros),
    tirarRoupa: tirarRoupaDeTeste,
    jogarBichosNoMar() {
      for (const mob of mapa.mobsDoMapa.mobs) {
        if (!mob.modelo.visible || mob.capturado || mob.saltoGuiado || mapa.mobsDoMapa.estaGuardado(mob)) continue;
        const { x, y, z } = mob.modelo.position;
        mob.jogarNoMar(x, y, z, acharLugarDoBichoNoMar(x, z, { x: 0, y: 0, z: 0 }));
      }
    },
    tirarBichos: () => mapa.mobsDoMapa.guardarTodos(true),
    chamarChefe() {
      if (etapaDaIlha === 'chefe') irParaIlhaDeTeste(salaDeTestes.ilha); // de novo, do começo
      etapaDaIlha = 'chefe';
      chamarChefe();
    },
    deixarTonto: () => deixarTonto(mapa.chefe),
    adiantarFase: () => adiantarFase(mapa.chefe),
    encherVida() {
      combate.vida = combate.vidaMaxima;
    },
    cairNoMar() {
      if (tempoDesmaiado < 0) comecarDesmaio();
    },
    sair: () => aoRecomecar({ pularCamera: true }),
  });
  // Os tipos que estão fora do jogo por enquanto são criados na hora
  function vestirBichoDeTeste(tipo, ehRaro = false) {
    if (!LUGARES_QUE_OCUPA[tipo]) return; // só os 5 das ilhas viram roupa
    tirarRoupaDeTeste();
    garantirBichos(tipo, 1);
    const [bicho] = escolherMobsDaOnda(mapa.mobsDoMapa, 1, [tipo]);
    bicho.serPego();
    if (ehRaro) bicho.virarRaro();
    const { x, y, z } = jogador.modelo.position;
    bicho.posicionarPego(x + 0.8, y + 0.4, z, jogador.anguloDoCorpo);
    vestirBicho(combate, bicho);
  }
  function porBichoDeTesteNaMao(tipo) {
    const { mobPego } = combate;
    if (mobPego) {
      soltarMobPego(combate, jogador);
      mapa.mobsDoMapa.guardarMob(mobPego.mob);
    }
    garantirBichos(tipo, 1);
    pegarBichoGuardado([tipo]);
  }
  function tirarRoupaDeTeste() {
    const vestido = despirBicho(combate, avisosDaRoupa);
    if (vestido) mapa.mobsDoMapa.guardarMob(vestido.mob);
  }
  function garantirBichos(tipo, quantidade) {
    const { mobs, estaGuardado, criarMais, guardarMortos } = mapa.mobsDoMapa;
    guardarMortos();
    const faltam = quantidade - mobs.filter((mob) => mob.idDoTipo === tipo && mob.reaparece && estaGuardado(mob)).length;
    if (faltam <= 0) return;
    criarMais(tipo, faltam).forEach(ligarMob);
    montarAlvos();
  }
  function irParaIlhaDeTeste(tipo) {
    cortarApresentacao();
    raros.esconder();
    soltarEscalada(escalada, jogador);
    prepararArcade(); // esconde o chefe, os tiros e o resto da luta de antes
    mapa.mobsDoMapa.guardarTodos(true);
    mapa.irParaIlhaDeTeste(tipo);
    criarChefesQueFaltam(mapa);
    montarAlvos();
    mapa.chefe = mapa.chefesPorIlha[tipo];
    numeroDaIlha = tipo === 'navio' ? ILHA_DO_KRAKEN : 1;
    indiceDaOnda = ONDAS_POR_ILHA; // sem ondas
    etapaDaIlha = 'testes';
    contextoDosInimigos.ritmoDosMobs = medirRitmoDaIlha(numeroDaIlha);
    porJogadorEm(0, 3, Math.PI);
    mostrarObjetivo();
  }

  // Ilha do vendedor e Papagaio (versão 1.0.59; GDD 9.0.59)
  const botaoDoVendedor = document.getElementById('botaoDoVendedor');
  let papagaio = null; // criados com o mapa
  let conchaEscudo = null;
  let vaiComemorarOBicho = false; // comprou um: a comemoração vem quando a loja fecha
  const telaDoVendedor = criarTelaDoVendedor({
    aoEscolher(coisa) {
      tocarEstrelaAparecendo(1);
      jogador.anguloDoCorpo = jogador.modelo.rotation.y = coisa.id === 'cascoDeCaracol' ? DE_COSTAS_NA_LOJA : 0; // o casco fica nas costas
      vestirNaIlha(coisa.lugarDoCorpo ? [...LUGARES_DAS_ROUPAS.filter(({ id }) => id !== coisa.lugarDoCorpo).map(({ id }) => lerMontado(id)).filter(Boolean), coisa.id] : undefined);
    },
    aoComprar(coisa) {
      if (!comprarDoVendedor(coisa, combate, pegarBichoDoVendedor)) return false;
      if (coisa.id === 'bicho') vaiComemorarOBicho = true;
      tocarFrutaEscolhida();
      return true;
    },
    aoFechar: fecharLojaDoVendedor,
  });
  botaoDoVendedor.addEventListener('click', abrirLojaDoVendedor);
  let raros = null; // as 2 gaiolas dos bichos raros (versão 1.0.73), criadas com o mapa
  let gaiola = null; // criada com o mapa
  let comecoDaLuta = 0; // segundosDaPartida quando o chefe foi solto
  const mobsDaOnda = new Set(); // os mobs vivos da onda atual
  const capturadosNaOnda = new Set(); // mobs da onda atual que estão (ou estavam) na mão do jogador
  const lugarDoMobDaOnda = { x: 0, z: 0, y: 0 };
  // Escadinha do som dos golpes (versão 1.0.27): o degrau da próxima nota e o último golpe/tapa visto
  let degrauDoGolpe = 0;
  let tempoSemGolpear = 0;
  let golpeDoSomAnterior = null;
  let tapaDoSomAnterior = null;

  // O que os mobs precisam saber do mundo (um objeto só, reaproveitado a cada quadro)
  const contextoDosInimigos = {
    posicaoDoJogador: jogador.modelo.position,
    limiteDoMapa: 0,
    obstaculos: [],
    estaNaLama: (x, z) => Boolean(mapa.ehLamaNoChao?.(x, z)), // o bicho também fica lento (versão 1.0.48)
    mobsDoMapa: null,
    ritmoDosMobs: 1, // velocidade dos mobs na ilha (versão 1.0.34, arcade.js)
    inimigos: [], // mobs: a estrela jogada acerta estes (versão 0.20.69)
    // Cavalo-marinho soprou (versão 1.0.20): a bolha sai de (x, z) na direção dada (bolhas.js)
    soprarBolha(x, z, direcaoX, direcaoZ) {
      if (mapa.bolhas?.soprar(x, z, direcaoX, direcaoZ, false)) tocarBolhaSoprada();
    },
    // Tiros do bicho junto do ataque dele (versão 1.0.42, tirosDosMobs.js); vez: qual golpe da sequência
    soltarProjeteisDoMob(mob, vez) {
      if (tempoDesmaiado >= 0 || !mapa.projeteis) return;
      if (soltarTirosDoMob(mapa.projeteis, mob, vez, numeroDaIlha, contextoDosInimigos.chefeEstaLutando)) tocarProjeteis();
    },
    // Um mob saiu do mar pulando (versão 1.0.11): espirro d'água onde ele saiu
    espirrarAgua(x, z) {
      espirrosDeAgua.emitir(x, NIVEL_DO_MAR, z, ESPIRRO_AO_SAIR);
    },
    // origemY: altura dos pés de quem atacou (andares); sem ela, o chão do andar 0
    // emSequencia: segunda patada da garra rápida (acerta mesmo logo depois da primeira)
    // lancaLonge / atordoa: golpes fortes (eram dos chefes; ficam para mobs futuros, combate.js)
    ferirJogador(dano, origemX, origemZ, tremor = 0.08, origemY = undefined, emSequencia = false, lancaLonge = false, atordoa = false, golpes = medirDanoDosMobs(), ehArranhao = false) {
      if (tempoDesmaiado >= 0) return false; // desmaiado não leva mais dano
      if (salaDeTestes.estaInvencivel) return false;
      // Um no alto (pedra, coqueiro) e o outro embaixo: o ataque não alcança
      if (Math.abs((origemY ?? obterAlturaDoChao(origemX, origemZ)) - jogador.modelo.position.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) return false;
      // O caranguejo vestido segura o golpe inteiro, e o bicho da mão não cai (versão 1.0.72)
      if ((combate.tempoSemDano <= 0 || emSequencia) && segurarComAsPincas(combate)) {
        combate.tempoSemDano = TEMPO_SEM_DANO_DA_CONCHA;
        const { x, y, z } = jogador.modelo.position;
        estouroDosTiros.respingar(x, y + ALTURA_DO_PUF, z, COR_DAS_PINCAS, 8);
        nuvensDeFumaca.emitir(x, y + ALTURA_DO_PUF, z, 0.6);
        tocarQuiqueNaConcha();
        tremerCamera(tremor);
        return false;
      }
      // A concha do vendedor segura o golpe inteiro (versão 1.0.59)
      if (combate.temConchaEscudo && (combate.tempoSemDano <= 0 || emSequencia)) {
        combate.temConchaEscudo = false;
        combate.tempoSemDano = TEMPO_SEM_DANO_DA_CONCHA;
        const { x, y, z } = jogador.modelo.position;
        nuvensDeFumaca.emitir(x, y + 0.8, z, 0.8);
        tocarQuiqueNaConcha();
        tremerCamera(tremor);
        return false;
      }
      const vidaAntes = combate.vida;
      if (!causarDanoNoJogador(combate, jogador, dano, origemX, origemZ, emSequencia, lancaLonge, atordoa, golpes, ehArranhao)) return false;
      {
        const posicao = jogador.modelo.position;
        numerosDeDano.mostrar(posicao.x, posicao.y + ALTURA_DO_NUMERO_NO_JOGADOR, posicao.z, Math.max(1, vidaAntes - combate.vida), 'jogador');
        tremerCamera(tremor);
        // Versão 1.0.8: "ai!" a cada golpe; o que perde (versão 1.0.15: levado imobilizado) tem o
        // som próprio em comecarDesmaio
        if (!combate.perdeu) tocarDano();
        degrauDoGolpe = 0; // apanhou: a escadinha do som volta ao começo
        soltarEscalada(escalada, jogador); // agarrado, cai
      }
      return true;
    },
    tremerCamera,
    // Mob jogado para baixo pelo mergulho batendo no chão (versão 0.20.52): a mesma poeira
    mostrarImpactoNoChao(x, y, z) {
      ondasDeImpacto.emitir(x, y, z);
    },
  };

  // Chefes das ilhas secretas (versão 1.0.47, etapa R12): o modelo só é criado quando a ilha dele
  // pode sair numa partida pela primeira vez
  function criarChefesQueFaltam(mapaDeAgora) {
    if (!mapaDeAgora.chefes) return;
    const tipos = mapaDeAgora.lerTiposDaPartida();
    for (const [tipo, ficha] of Object.entries(FICHAS_SECRETAS)) {
      if (!tipos.includes(tipo) || mapaDeAgora.chefesPorIlha[tipo]) continue;
      const chefe = criarChefe(ficha, mapaDeAgora.cena, OPCOES_DOS_MAPAS, contextoDoChefe);
      ligarEventosDoChefe(chefe);
      mapaDeAgora.chefesPorIlha[tipo] = chefe;
      mapaDeAgora.chefes.push(chefe);
    }
    esquecerRuidos(); // as texturas dos chefes já estão pintadas
  }

  // O que cada bicho avisa (golpes, captura, morte)
  function ligarMob(mob) {
    mob.medirGolpesAMais = medirForcaAMais;
    mob.aoLevarGolpe = (golpes) => {
      // O número do dano (versão 1.0.29); 3 ou mais de uma vez é o bicho jogado: número forte
      numerosDeDano.mostrar(mob.x, mob.modelo.position.y + ALTURA_DO_NUMERO_NO_MOB * (mob.escala || 1), mob.z, golpes, golpes > GOLPES_DO_BICHO_JOGADO_NO_MOB ? 'forte' : 'mob');
      anotarGolpeDaDupla(mob);
      registrarAcertoDoBicho(combate, mob); // golpe do bicho da mão gasta a durabilidade (versão 1.0.14)
      tocarTapa();
      espirrarSangue(mob, mob.regras.alturaDoNumero ?? ALTURA_DO_NUMERO_NO_MOB);
    };
    // Tapa (versão 1.0.34): deixa tonto sem dano: sem número nem sangue
    mob.aoLevarTapa = () => {
      tocarTapa();
    };
    // Capturar (só o nocauteado, pelo tapa; versão 1.0.12) conta como derrotar para a onda;
    // perdido (o jogador apanhou), volta a contar. Jogado no mar, some (aoMorrer).
    // (O derrotado pelo bicho não vira mais o bicho novo desde a versão 1.0.12: fica nocauteado.)
    mob.aoSerCapturado = (mobCapturado) => {
      if (missao.tipo !== 'arcade' || !mobsDaOnda.has(mobCapturado)) return;
      capturadosNaOnda.add(mobCapturado);
      contarMobDaOnda(mobCapturado);
    };
    mob.aoSerSoltoPeloJogador = (mobSolto) => {
      const temOndaLutando = missao.tipo === 'arcade' && tempoAteAProximaOnda < 0 && indiceDaOnda >= 0 && indiceDaOnda < ONDAS_POR_ILHA;
      if (!temOndaLutando || mobsDaOnda.has(mobSolto)) return;
      mobsDaOnda.add(mobSolto);
      // Era desta onda: volta a faltar. Veio de uma onda anterior: é um inimigo a mais nesta
      if (capturadosNaOnda.delete(mobSolto)) mortosNaOnda = Math.max(0, mortosNaOnda - 1);
      else totalDaOnda += 1;
      mostrarObjetivo();
    };
    // Versão 1.0.13 (pedido do dono): nocauteado que apanha do bicho da mão é jogado no mar,
    // em arco, na direção do golpe (sem direção: do jogador para ele)
    mob.aoApanharNocauteado = (mobNocauteado, frenteX, frenteZ) => {
      if (tempoDesmaiado >= 0) return;
      registrarAcertoDoBicho(combate, mobNocauteado);
      const posicao = mobNocauteado.modelo.position;
      let direcaoX = frenteX;
      let direcaoZ = frenteZ;
      if (Math.hypot(direcaoX, direcaoZ) < 0.01) {
        direcaoX = posicao.x - jogador.modelo.position.x;
        direcaoZ = posicao.z - jogador.modelo.position.z;
      }
      const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
      acharMarNaTela(posicao.x + (direcaoX / tamanho) * DISTANCIA_PARA_MIRAR_O_VOO, posicao.z + (direcaoZ / tamanho) * DISTANCIA_PARA_MIRAR_O_VOO,
        DISTANCIA_DO_BICHO_JOGADO_NO_MAR, pontoDoNocauteadoNoMar);
      mobNocauteado.jogarNoMar(posicao.x, posicao.y, posicao.z, pontoDoNocauteadoNoMar);
      tremerCamera(0.1);
    };
    mob.aoMorrer = () => {
      // Jogado no mar (versão 1.0.11): espirro d'água em vez da fumaça
      if (mob.caiuNoMar) {
        espirrosDeAgua.emitir(mob.x, NIVEL_DO_MAR, mob.z, ESPIRRO_AO_CAIR);
        tocarSplash(); // versão 1.0.14 (pedido do dono)
      } else if (mob.explodiu) {
        // Bicho gasto (versão 1.0.14): bola de fogo, fumaça, onda no chão, tremor e "bum"
        bolasDeFogo.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_EXPLOSAO);
        nuvensDeFumaca.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_EXPLOSAO * 0.7);
        ondasDeImpacto.emitir(mob.x, jogador.modelo.position.y, mob.z);
        tremerCamera(TREMOR_DA_EXPLOSAO);
        tocarExplosao();
      } else nuvensDeFumaca.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_FUMACA_DO_MOB);
      mob.caiuNoMar = false;
      mob.explodiu = false;
      if (missao.tipo === 'arcade' && mobsDaOnda.has(mob)) contarMobDaOnda(mob);
    };
  }

  // Liga os avisos do mapa recém-criado (golpes, mortes, ilhas)
  function ligarMapaNovo(novoMapa) {
    ligarBolhasDoMapa(novoMapa); // cavalo-marinho (versão 1.0.20)
    // Chefe e frutas (versão 1.0.28): um de cada por mapa de ilhas, reaproveitados em toda ilha
    if (novoMapa.lerCentroDaIlha) {
      // Um chefe por tipo de ilha (versão 1.0.33); mapa.chefe é o da ilha onde se luta
      novoMapa.chefeTropical = criarChefe(FICHA_DA_TAMARUTACA, novoMapa.cena, OPCOES_DOS_MAPAS, contextoDoChefe);
      novoMapa.chefeVulcanico = criarChefe(FICHA_DA_MOREIA, novoMapa.cena, OPCOES_DOS_MAPAS, contextoDoChefe);
      novoMapa.chefeDoRecife = criarChefe(FICHA_DO_PEIXE_LEAO, novoMapa.cena, OPCOES_DOS_MAPAS, contextoDoChefe); // versão 1.0.36
      novoMapa.chefeDoGelo = criarChefe(FICHA_DA_FOCA_LEOPARDO, novoMapa.cena, OPCOES_DOS_MAPAS, contextoDoChefe); // versão 1.0.37
      novoMapa.kraken = criarChefe(FICHA_DO_KRAKEN, novoMapa.cena, OPCOES_DOS_MAPAS, contextoDoChefe); // versão 1.0.40
      novoMapa.chefes = [novoMapa.chefeTropical, novoMapa.chefeDoRecife, novoMapa.chefeVulcanico, novoMapa.chefeDoGelo, novoMapa.kraken];
      novoMapa.chefesPorIlha = { tropical: novoMapa.chefeTropical, recife: novoMapa.chefeDoRecife, vulcanica: novoMapa.chefeVulcanico, gelo: novoMapa.chefeDoGelo, navio: novoMapa.kraken };
      novoMapa.projeteis = criarProjeteis(novoMapa.cena, OPCOES_DOS_MAPAS, {
        ferir: ferirDeLeve,
        aoBaterNoSolido: (solido, direcaoX, direcaoZ) => novoMapa.objetosDestrutiveis?.acertarSolidoComEspinho(solido, direcaoX, direcaoZ),
        aoEstourar: (x, y, z) => nuvensDeFumaca.emitir(x, y, z, 0.5),
        aoEstourarComBicho: estouroDosTiros.estourar,
      });
      esquecerRuidos(); // as texturas dos chefes já estão pintadas (versão 1.0.67)
      novoMapa.chefes.forEach(ligarEventosDoChefe);
      novoMapa.chefe = novoMapa.chefeTropical;
      novoMapa.chaoQuente = criarChaoQuente(novoMapa.cena, {
        aoQueimar: tocarChaoQueimando,
        ferir: (x, z) => contextoDosInimigos.ferirJogador(1, x, z, 0.08, undefined, false, PULINHO_NO_CHAO_QUENTE, false, GOLPES_DO_CHAO_QUENTE),
      });
      novoMapa.frutas = criarFrutas(novoMapa.cena, OPCOES_DOS_MAPAS);
    }
    // Pedras e coqueiros destrutíveis (versão 1.0.18): cada golpe faz poeira e o baque; o 3º quebra
    const objetos = novoMapa.objetosDestrutiveis;
    if (objetos) {
      objetos.aoBater = (objeto) => {
        registrarAcertoDoBicho(combate); // o bicho da mão gasta como num mob
        tocarBaqueDeMadeira();
        ondasDeImpacto.emitir(objeto.x, jogador.modelo.position.y, objeto.z);
        tremerCamera(0.05);
      };
      // Planta do Abismo (versão 1.0.47): um golpe a acende
      objetos.aoAcender = (objeto) => {
        tocarEstrelaAparecendo(1);
        nuvensDeFumaca.emitir(objeto.x, objeto.altura * 0.8, objeto.z, 0.5);
      };
      objetos.aoQuebrar = (objeto) => {
        nuvensDeFumaca.emitir(objeto.x, 0.5, objeto.z, objeto.ehCoqueiro ? 1.2 : 1.6);
        tremerCamera(objeto.ehCoral ? 0.08 : 0.15);
        if (objeto.ehCoral) {
          tocarBaqueDeMadeira();
          soltarBichoDoCoral(objeto);
        }
        // Estava agarrado nele: solta e cai (em cima de uma pedra, terreno.js já faz cair)
        if (escalada.solido?.origem === objeto.solidoLocal) soltarEscalada(escalada, jogador);
      };
    }
    ostraDaIlha = criarOstraDaIlha(novoMapa.cena, OPCOES_DOS_MAPAS);
    ostraDaIlha.eventos.aoAbrir = () => tocarFrutaEscolhida();
    ostraDaIlha.eventos.aoPegarPerola = () => tocarEstrelaAparecendo(3);
    papagaio = criarPapagaioDasIlhas(novoMapa.cena, OPCOES_DOS_MAPAS);
    conchaEscudo = criarConchaEscudo(novoMapa.cena, OPCOES_DOS_MAPAS);
    gaiola = criarGaiola(novoMapa.cena, OPCOES_DOS_MAPAS);
    gaiola.eventos.aoCair = (x, z) => {
      nuvensDeFumaca.emitir(x, obterAlturaDoChao(x, z) + 0.2, z, 1.6);
      ondasDeImpacto.emitir(x, obterAlturaDoChao(x, z), z);
      tocarBaqueDeMadeira();
      tremerCamera(0.25);
      mostrarObjetivo();
    };
    gaiola.eventos.aoBater = () => {
      tocarBaqueDeMadeira();
      tremerCamera(0.12);
    };
    gaiola.eventos.aoAbrir = (morador, x, z) => {
      registrarSolto(morador.id);
      nuvensDeFumaca.emitir(x, obterAlturaDoChao(x, z) + 0.6, z, 1.2);
      coracoes.soltar(x, obterAlturaDoChao(x, z) + 1.4, z, 4);
      tocarFrutaEscolhida();
      mostrarObjetivo();
    };
    gaiola.eventos.aoIrEmbora = () => {
      tocarEstrelaAparecendo(3);
      mostrarObjetivo();
    };
    ligarGaiolasDosRaros(novoMapa);
    novoMapa.mobsDoMapa.mobs.forEach(ligarMob);
    // Ilhas (versão 1.0.7): a passagem terminou de subir; o jogador chegou na ilha nova
    novoMapa.avisos.aoLigar = () => {
      if (tempoDesmaiado >= 0) return;
      mostrarObjetivo();
    };
    novoMapa.avisos.aoChegarNaNova = () => {
      if (tempoDesmaiado >= 0) return;
      if (novoMapa.estaNaIlhaFinal?.()) {
        comecarEncontro(); // a ilha da macaquinha (versão 1.0.26): sem ondas
        return;
      }
      if (novoMapa.estaNaIlhaDoVendedor?.()) {
        chegarNoVendedor();
        return;
      }
      numeroDaIlha += 1;
      if (foiSolto(acharMorador('papagaio'))) papagaio.preparar();
      if (estaPartindo) {
        estaPartindo = false;
        passeio.parar();
      }
      passeio.mostrar(false); // a casa ficou para trás: daqui em diante, joystick
      definirJoystickHabilitado(true);
      contextoDosInimigos.ritmoDosMobs = medirRitmoDaIlha(numeroDaIlha);
      novoMapa.chefe = novoMapa.chefesPorIlha[novoMapa.lerTipoDaIlha()];
      if (numeroDaIlha === ILHA_DO_KRAKEN) {
        chegarNoNavio();
        return;
      }
      indiceDaOnda = -1;
      etapaDaIlha = 'onda';
      tempoAteAProximaOnda = TEMPO_ANTES_DA_PRIMEIRA_ONDA;
      mostrarObjetivo();
    };
    return novoMapa;
  }

  // Atalho de teste: index.html?ilhas=abismo começa a partida nessas ilhas (separadas por vírgula)
  const lerIlhasDoEndereco = () => (new URLSearchParams(window.location.search).get('ilhas') || '').split(',').filter((tipo) => NOMES_DAS_ILHAS[tipo] && tipo !== 'navio');
  // Com "vendedor" na lista, a ilha dele vem já na primeira escolha
  const separarVendedor = (tipos) => ({ primeiras: tipos.filter((tipo) => tipo !== 'vendedor'), vendedorJa: tipos.includes('vendedor') });

  function montarAlvos() {
    // O chefe (versão 1.0.28) é alvo como um mob: o tapa, e o bicho da mão o acham
    // (os dois da lista: o que não está lutando fica escondido e não pode ser acertado)
    // Os tentáculos do Kraken (versão 1.0.40) são alvos também
    const chefes = [...(mapa.chefes || []), ...(mapa.kraken?.extras.tentaculos || [])];
    alvosDosGolpes = [...mapa.bonecos, ...mapa.mobsDoMapa.mobs, ...chefes, ...(mapa.objetosDestrutiveis?.objetos || []), ...(mapa.bolhas?.bolhas || [])];
    alvosDoTapa = [...(mapa.bolhas?.bolhas || []), ...mapa.mobsDoMapa.mobs, ...chefes];
    inimigosDaIlha = [...mapa.mobsDoMapa.mobs, ...chefes];
  }

  // Monta (ou reaproveita) o mapa pedido e liga tudo nele
  function prepararMapa(idDoMapa) {
    if (!mapasCriados[idDoMapa]) mapasCriados[idDoMapa] = ligarMapaNovo(CRIADORES_DOS_MAPAS[idDoMapa]());
    if (mapa) mapa.cena.remove(jogador.modelo);
    mapa = mapasCriados[idDoMapa];
    definirTerreno(mapa.arena || null); // as ilhas, a passagem, as pedras e os coqueiros (versão 1.0.7)
    mapa.cena.add(jogador.modelo);
    mapa.cena.add(rastrosDaArma.grupo);
    limparRastrosDaArma(rastrosDaArma);
    // Ilhas sorteadas (versão 1.0.37); até vencer a ilha 1 pela primeira vez, ela é a tropical
    mapa.reiniciar?.({ comecaNaTropical: !venceuAlgumaIlha(), temVendedor: foiSolto(acharMorador('eremita')), ...separarVendedor(lerIlhasDoEndereco()) });
    criarChefesQueFaltam(mapa);
    // Arcade: os mobs do mapa somem; eles voltam aos poucos, nas ondas
    if (missao.tipo === 'arcade') mapa.mobsDoMapa.guardarTodos();

    contextoDosInimigos.limiteDoMapa = mapa.limite;
    contextoDosInimigos.obstaculos = mapa.obstaculos;
    contextoDosInimigos.mobsDoMapa = mapa.mobsDoMapa;
    montarAlvos();

    // Só para testes automáticos (index.html?depurar): deixa ler o estado do mapa
    if (new URLSearchParams(window.location.search).has('depurar')) {
      window.depuracaoDoMapa = {
        mapa, jogador, camera, lerDancaAtual, lerCombate: () => combate, escalada, contextoDosInimigos,
        ostraDaIlha, gaiola, raros, passeio, papagaio, telaDoVendedor, lerQuarto: () => quarto,
        abertura, encontro, comecarEncontro, salaDeTestes,
        lerIlha: () => ({ numeroDaIlha, indiceDaOnda, totalDaOnda, mortosNaOnda, fase: mapa.lerFase(), etapaDaIlha }),
        chefes: mapa.chefes, chaoQuente: mapa.chaoQuente, frutas: mapa.frutas, lerTempoDaPartida: () => segundosDaPartida,
      };
    }
  }
  // Partículas na cena do mapa atual (entrada na missão)
  function colocarEfeitosNaCena() {
    ondasDeImpacto.colocarNaCena(mapa.cena);
    estouroDosTiros.colocarNaCena(mapa.cena);
    raios.colocarNaCena(mapa.cena);
    duplas.rastro.colocarNaCena(mapa.cena);
    brilhosDourados.colocarNaCena(mapa.cena);
    nuvensDeFumaca.colocarNaCena(mapa.cena);
    bolasDeFogo.colocarNaCena(mapa.cena);
    espirrosDeAgua.colocarNaCena(mapa.cena);
    sangue.colocarNaCena(mapa.cena);
    mapa.cena.add(bananaVoando);
    bananaVoando.visible = false;
    coracoes.colocarNaCena(mapa.cena);
  }

  // Bananeira (versão 1.0.24, pedido do dono: "quando o macaco sobe nelas come uma banana e
  // recupera vida"): no alto, com a vida não cheia, come UMA banana por subida (desce e sobe de
  // novo para a próxima). A banana sai do cacho e voa até a boca; a barra enche VIDA_POR_BANANA.
  function tentarComerBanana() {
    const solido = escalada.solido;
    if (solido?.cacho !== cachoDaSubida) cachoDaSubida = null; // soltou ou trocou de árvore
    if (!solido?.ehBananeira || cachoDaSubida) return;
    if (jogador.modelo.position.y < solido.altura - 0.05 || combate.vida >= combate.vidaMaxima) return;
    cachoDaSubida = solido.cacho;
    if (!tirarBananaDoCacho(solido.cacho, pontoDeSaidaDaBanana)) return; // acabaram as bananas
    combate.vida = Math.min(combate.vidaMaxima, combate.vida + VIDA_POR_BANANA);
    tempoDaBananaVoando = 0;
    bananaVoando.visible = true;
    bananaVoando.scale.setScalar(1);
    bananaVoando.position.copy(pontoDeSaidaDaBanana);
    tocarMordida();
  }

  // A banana comida voa até a boca e encolhe (mordida)
  function animarBananaVoando(segundos) {
    if (tempoDaBananaVoando < 0) return;
    tempoDaBananaVoando += segundos;
    const fracao = Math.min(1, tempoDaBananaVoando / TEMPO_DA_BANANA_VOANDO);
    const boca = jogador.modelo.position;
    bananaVoando.position.lerpVectors(pontoDeSaidaDaBanana, boca, fracao);
    bananaVoando.position.y = pontoDeSaidaDaBanana.y + (boca.y + ALTURA_DA_BOCA - pontoDeSaidaDaBanana.y) * fracao + Math.sin(fracao * Math.PI) * 0.4;
    bananaVoando.rotation.set(fracao * 6, fracao * 3, 0);
    const mordida = Math.max(0, (tempoDaBananaVoando - TEMPO_DA_BANANA_VOANDO) / TEMPO_DA_MORDIDA);
    bananaVoando.scale.setScalar(Math.max(0.001, 1 - mordida));
    if (mordida >= 1) {
      bananaVoando.visible = false;
      tempoDaBananaVoando = -1;
    }
  }

  // Levou dano: pisca enquanto não pode levar outro golpe
  function piscarAoLevarDano() {
    const estaPiscando = combate.tempoSemDano > 0 && tempoDesmaiado < 0;
    if (estaPiscando) jogador.modelo.visible = Math.floor(combate.tempoSemDano * PISCADAS_POR_SEGUNDO * 2) % 2 === 0;
    else if (estavaPiscando || tempoDesmaiado < 0) jogador.modelo.visible = true;
    estavaPiscando = estaPiscando;
  }

  // Põe o personagem no ponto de início do mapa, de pé, olhando para o norte
  function colocarJogadorNoInicio() {
    jogador.modelo.position.set(mapa.posicaoInicial.x, mapa.posicaoInicial.y ?? obterAlturaDoChao(mapa.posicaoInicial.x, mapa.posicaoInicial.z), mapa.posicaoInicial.z);
    jogador.anguloDoCorpo = mapa.anguloInicial;
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    jogador.modelo.rotation.z = 0;
    jogador.modelo.rotation.x = 0; // cambalhota do voo para o mar (versão 1.0.12)
  }

  botaoConfirmarVoltar.addEventListener('click', () => {
    confirmacaoDeVoltar.hidden = true;
    if (estaAtiva && tempoDesmaiado < 0) aoRecomecar();
  });
  document.getElementById('botaoContinuarNaMissao').addEventListener('click', () => {
    confirmacaoDeVoltar.hidden = true;
  });

  // "Voltar para casa" no fim (versão 1.0.26): a tela escurece e a partida recomeça no hub
  document.getElementById('botaoVoltarParaCasa').addEventListener('click', () => {
    if (!estaAtiva || encontro.fase !== 'fim') return;
    encontro.fase = 'voltando';
    encontro.tempo = 0;
    telaDoFim.hidden = true;
    escurecerTela('');
  });

  // Arcade (versão 0.20.61, pedido do dono): pula o resto do intervalo e chama já a próxima onda
  botaoProximaOnda.addEventListener('click', () => {
    if (!estaAtiva || tempoAteAProximaOnda <= 0 || tempoDesmaiado >= 0) return;
    tempoAteAProximaOnda = -1;
    comecarProximaOnda();
  });


  // Objetivo (ex.: "Ilha 2 · Onda 1/3: 0/4") no canto esquerdo: sempre na tela, meio transparente
  // (versão 0.20.38); quando muda, acende um instante (animação do CSS).
  function mostrarObjetivo() {
    objetivoDaMissao.hidden = false;
    const ilhaVencida = etapaDaIlha === 'travessia';
    objetivoDaMissao.textContent = (ilhaVencida ? '✓ ' : '') + escreverObjetivo();
    objetivoDaMissao.classList.toggle('cumprida', ilhaVencida);
    objetivoDaMissao.classList.remove('mostrando');
    void objetivoDaMissao.offsetWidth; // reinicia a animação
    objetivoDaMissao.classList.add('mostrando');
  }

  // Duas ilhas subiram: ele escolhe para qual vai (versão 1.0.49)
  const temEscolhaDeIlha = () => mapa.lerProximasIlhas?.().length > 1;

  // Texto do objetivo: "Ilha 1 · Onda 2/3: 1/4"; vencida, "Ilha 1 · Siga a passagem!"
  function escreverObjetivo() {
    if (salaDeTestes.estaLigada) return 'Sala de testes · ' + escreverNomeDoChefe();
    if (estaNoQuarto) return 'Dentro de casa · Arraste para andar';
    if (numeroDaIlha === 0 && daParaMelhorar()) return 'Casa · Use as pérolas na ostra!';
    if (numeroDaIlha === 0) return 'Casa · Deslize para os lados';
    const ilha = (etapaDaIlha === 'vendedor' ? 'Vendedor' : 'Ilha ' + numeroDaIlha) + ' · ';
    if (etapaDaIlha === 'vendedor' && mapa.lerFase() !== 'ligadas') return ilha + 'Veja a loja dele!';
    if (indiceDaOnda < 0) return ilha + 'Prepare-se!';
    if (etapaDaIlha === 'onda') return ilha + 'Onda: ' + mortosNaOnda + '/' + totalDaOnda;
    if (etapaDaIlha === 'chefe') return ilha + 'Chefe: ' + escreverNomeDoChefe();
    if (gaiola?.estaPendente()) {
      const { nome, artigo } = gaiola.lerMorador();
      const amigo = artigo.toLowerCase() + ' ' + nome.toLowerCase();
      if (gaiola.estaFechada()) return ilha + 'Solte ' + amigo + '!';
      return ilha + (gaiola.jaAbriu() ? artigo + ' ' + nome.toLowerCase() + ' ' + (gaiola.lerMorador().destino ?? 'vai morar com você!') : 'Vencida!');
    }
    if (raros?.estaPendente()) return ilha + (raros.estaoFechadas() ? 'Solte um bicho raro!' : 'Vencida!');
    if (etapaDaIlha === 'frutas') return ilha + 'Pegue a banana!';
    if (mapa?.lerFase() !== 'ligadas') return ilha + 'Vencida!';
    return ilha + (temEscolhaDeIlha() ? 'Escolha a ilha!' : 'Siga a passagem!');
  }

  // "MOREIA" → "Moreia"
  function escreverNomeDoChefe() {
    const nome = mapa.chefe.ficha.nome;
    return nome.charAt(0) + nome.slice(1).toLowerCase();
  }

  // ---------- Pérolas (versão 1.0.35, pedido do dono; GDD 9.0.33) ----------

  // Tela de início: as pérolas que já ganhou
  function mostrarPerolasNoBloqueio() {
    const livres = contarPerolasLivres();
    perolasDoBloqueio.textContent = livres > 0 ? 'Pérolas: ' + livres : '';
  }

  // Chefe vencido: se a ilha ou o chefe são novos, a ostra sobe entre o jogador e o meio da ilha.
  // Devolve quantos segundos a cena leva (0 = nada de novo): a banana e a ilha seguinte esperam
  function soltarPerolas() {
    const quantidade = registrarVitoria(numeroDaIlha === ILHA_DO_KRAKEN ? null : numeroDaIlha, mapa.chefe.ficha.nome);
    if (quantidade === 0 || tempoDesmaiado >= 0) return 0;
    const centro = mapa.lerCentroDaIlha();
    const posicao = jogador.modelo.position;
    // Na frente dele do jeito que a câmera olha; perto da beira, puxada para dentro da ilha
    let x = posicao.x;
    let z = posicao.z - DISTANCIA_DA_OSTRA;
    const longeDoCentro = Math.hypot(x - centro.x, z - centro.z);
    if (longeDoCentro > MAXIMO_DAS_FRUTAS_ATE_O_MEIO) {
      x = centro.x + ((x - centro.x) / longeDoCentro) * MAXIMO_DAS_FRUTAS_ATE_O_MEIO;
      z = centro.z + ((z - centro.z) / longeDoCentro) * MAXIMO_DAS_FRUTAS_ATE_O_MEIO;
    }
    ostraDaIlha.mostrar(x, z, quantidade, Math.atan2(posicao.x - x, posicao.z - z));
    return medirDuracaoDaOstra(quantidade);
  }

  // Primeira vitória contra um chefe que prendia alguém: a gaiola cai do céu, depois da ostra
  function chamarGaiola(nomeDoChefe, espera) {
    const prisioneiro = acharPrisioneiro(nomeDoChefe);
    if (prisioneiro && tempoDesmaiado < 0) gaiola.chamar(prisioneiro, espera, () => acharLugarDaGaiola());
  }

  // Bichos raros (versão 1.0.73, gaiolasDosRaros.js): 2 gaiolas depois de cada chefe das ilhas
  function ligarGaiolasDosRaros(novoMapa) {
    raros = criarGaiolasDosRaros(novoMapa.cena, OPCOES_DOS_MAPAS);
    raros.eventos.aoCair = gaiola.eventos.aoCair;
    raros.eventos.aoGuardar = (bicho) => novoMapa.mobsDoMapa.guardarMob(bicho);
    raros.eventos.aoBrilhar = brilhosDourados.soltarEmVolta;
    raros.eventos.aoAcabar = raros.eventos.aoFechar = mostrarObjetivo;
    raros.eventos.aoEscolher = (bicho, outro, aberta, outraAberta) => {
      for (const { x, z } of [aberta, outraAberta]) nuvensDeFumaca.emitir(x, obterAlturaDoChao(x, z) + 0.6, z, 0.9);
      const { x, y, z } = outro.modelo.position;
      outro.jogarNoMar(x, y, z, acharLugarDoBichoNoMar(x + (x - aberta.x) * 5, z, { x: 0, y: 0, z: 0 }));
      vestirRaro(combate, jogador, bicho, acharLugarDoBichoNoMar);
      registrarCaptura(bicho.idDoTipo);
      tocarBaqueDeMadeira();
      tocarFrutaEscolhida();
      tremerCamera(0.15);
      mostrarObjetivo();
    };
  }
  // Os 2 tipos são sorteados na hora de cair; os bichos são dos guardados do mapa
  function prepararBichosRaros() {
    const jaEhRaro = combate.bichoVestido?.mob.ehDourado ? combate.bichoVestido.mob.idDoTipo : null; // não repete o que ele já veste
    const [umTipo, outroTipo] = embaralhar(ORDEM_DOS_TIPOS_NAS_ONDAS.filter((tipo) => tipo !== jaEhRaro));
    const bichos = [umTipo, outroTipo].map((tipo) => {
      garantirBichos(tipo, 1);
      const [bicho] = escolherMobsDaOnda(mapa.mobsDoMapa, 1, [tipo]);
      bicho.serPego();
      bicho.virarRaro();
      return bicho;
    });
    return { bichos, ...acharLugarDaGaiola(MEIA_DISTANCIA_DAS_GAIOLAS) };
  }
  // Na frente do macaquinho, perto do meio da ilha e fora das pedras
  // meiaDistancia: de cada uma das 2 gaiolas dos raros até o meio delas (0: uma gaiola só)
  function acharLugarDaGaiola(meiaDistancia = 0) {
    const centro = mapa.lerCentroDaIlha();
    const posicao = jogador.modelo.position;
    let melhor = null;
    let menorNota = Infinity;
    const maximo = numeroDaIlha === ILHA_DO_KRAKEN ? MAXIMO_DA_GAIOLA_NO_NAVIO : MAXIMO_DA_GAIOLA_ATE_O_MEIO;
    for (let i = 0; i < 16; i++) {
      const angulo = (i / 16) * Math.PI * 2;
      let x = posicao.x + Math.sin(angulo) * DISTANCIA_DA_GAIOLA - centro.x;
      let z = posicao.z - Math.cos(angulo) * DISTANCIA_DA_GAIOLA - centro.z;
      const longe = Math.hypot(x, z);
      if (longe > maximo) {
        x *= maximo / longe;
        z *= maximo / longe;
      }
      x += centro.x;
      z += centro.z;
      const folga = obterSolidos().reduce((menor, solido) => Math.min(menor, Math.hypot(Math.max(0, Math.abs(x - solido.x) - meiaDistancia), z - solido.z) - solido.raio - gaiola.raio), 1);
      const pertoDele = Math.max(0, 1.8 - Math.hypot(x - posicao.x, z - posicao.z));
      // Folga das pedras primeiro; depois, na frente dele do jeito que a câmera olha (o norte)
      const nota = Math.max(0, 0.3 - folga) * 20 + pertoDele * 10 + Math.min(i, 16 - i) * 0.1;
      if (nota >= menorNota) continue;
      menorNota = nota;
      melhor = { x, z };
    }
    return { ...melhor, y: 0 };
  }

  // Vida extra: em vez de perder, levanta com a vida cheia (uma vez por partida)
  function usarVidaExtra() {
    combate.temVidaExtra = false;
    combate.perdeu = false;
    combate.vida = combate.vidaMaxima;
    combate.tempoSemDano = TEMPO_SEM_DANO_DA_VIDA_EXTRA;
    combate.tempoAtordoado = 0;
    combate.tempoImobilizado = 0;
    const posicao = jogador.modelo.position;
    coracoes.soltar(posicao.x, posicao.y + 1.2, posicao.z, 4);
    ondasDeImpacto.emitir(posicao.x, posicao.y, posicao.z);
    tocarFrutaEscolhida();
  }

  function atualizarMoradores(segundos) {
    const centro = mapa.lerCentroDaIlha();
    const posicaoX = jogador.modelo.position.x - centro.x;
    const posicaoZ = jogador.modelo.position.z - centro.z;
    mapa.moradores.atualizar(segundos, posicaoX, posicaoZ);
    mapa.correio.atualizar(segundos);
    mapa.arrumador.atualizar(segundos);
    mapa.virarMacaquinhaEmCasa(posicaoX, posicaoZ, segundos);
  }

  // ---------- Em casa (versão 1.0.53, passeioEmCasa.js; GDD 9.0.53) ----------

  // O que dá para tocar na parte de agora (ou no quarto)
  function listarCoisasDeCasa(parte) {
    if (estaNoQuarto) {
      return [{ nome: 'Roupas', x: LUGAR_DO_BAU.x, altura: 1.15, z: LUGAR_DO_BAU.z, usar: abrirBauDeRoupas }];
    }
    const conversas = [...mapa.moradores.listar(), ...mapa.correio.listar()].map((quem) => {
      const { x, z } = quem.lugar;
      return {
        parte: PARTES_DE_CASA.reduce((perto, esta) => (Math.abs(esta.x - x) < Math.abs(perto.x - x) ? esta : perto)).id,
        nome: quem.nome, temNovidade: quem.temNovidade,
        x, z, // Quem está na frente tem a etiqueta nos pés, para não tapar quem está atrás
        altura: z > -2 ? -1.35 : 1.9,
        usar() {
          telaDeConversa.abrir(quem);
          if (telaDeConversa.estaAberta()) passeio.mostrar(false); // a conversa ocupa a parte de baixo
        },
      };
    });
    const fixas = [
      { parte: 'casa', nome: 'Entrar', x: LUGAR_DA_CABANA.x, altura: 1.75, z: LUGAR_DA_CABANA.z + 2.1, usar: () => trocarDeCena(true) },
      { parte: 'ostra', nome: 'Melhorias', temNovidade: daParaMelhorar(), x: LUGAR_DA_OSTRA.x, altura: 1.6, z: LUGAR_DA_OSTRA.z, usar: () => telaDeMelhorias.abrir() },
      { parte: 'ostra', nome: 'Catálogo', x: LUGAR_DO_LIVRO.x, altura: 1.35, z: LUGAR_DO_LIVRO.z, usar: () => telaDoCatalogo.abrir() },
      { parte: 'praia', nome: 'Começar!', ehPrincipal: true, x: 0, altura: 1.5, z: -7, usar: partirDeCasa },
    ];
    return [...conversas, ...fixas].filter((coisa) => coisa.parte === parte);
  }
  const daParaDeslizarEmCasa = () => mapa.estaNoHub() && !estaNaTelaDeInicio && !estaNoQuarto && !estaPartindo && tempoDaTrocaDeCena < 0;
  // A loja e a grade (versão 1.0.56), da ilha ou do quarto
  function abrirLoja() {
    const arrumador = estaNoQuarto ? quarto.arrumador : mapa.arrumador;
    const [comeco, fim] = [PARTES_DE_CASA[0].x, PARTES_DE_CASA.at(-1).x];
    arrumador.abrir(camera, estaNoQuarto ? { x: 0, menor: -VISTA_DO_QUARTO, maior: VISTA_DO_QUARTO } : { x: passeio.lerParte().x, menor: comeco, maior: fim });
    telaDeDecoracao.abrir(estaNoQuarto ? LUGARES_DO_QUARTO : LUGARES_DA_DECORACAO, 'Arrumar', arrumador);
    jogador.modelo.visible = false; // ele taparia os enfeites e os quadradinhos
    definirJoystickHabilitado(false);
    passeio.mostrar(false);
  }
  // O baú de roupas: ele fica na tela, virado para a câmera, e a peça aparece nele na hora
  function abrirBauDeRoupas() {
    estaSeVestindo = true;
    tempoSeVestindo = TEMPO_DA_VOLTINHA;
    for (const { id } of LUGARES_DAS_ROUPAS) roupasProvadas[id] = lerMontado(id);
    porJogadorEm(ONDE_SE_VESTE.x, ONDE_SE_VESTE.z, 0);
    definirJoystickHabilitado(false);
    telaDeDecoracao.abrir(LUGARES_DAS_ROUPAS, 'Roupas');
    passeio.mostrar(false);
  }
  function vestirEmCasa(roupas) {
    vestirJogador(jogador, obterArmasEquipadas(), roupas);
    esconderArmaDoJogador(jogador);
  }
  function provarRoupa(lugar, id) {
    if (id && roupasProvadas[lugar] !== id) tempoSeVestindo = 0; // peça nova: dá uma voltinha para mostrar
    roupasProvadas[lugar] = id;
    vestirEmCasa(Object.values(roupasProvadas).filter(Boolean));
  }
  function atualizarProvador(segundos) {
    tempoSeVestindo += segundos;
    const volta = Math.min(1, tempoSeVestindo / TEMPO_DA_VOLTINHA);
    jogador.modelo.rotation.y = jogador.anguloDoCorpo = volta < 1 ? volta * volta * (3 - 2 * volta) * Math.PI * 2 : Math.sin((tempoSeVestindo - TEMPO_DA_VOLTINHA) * 0.9) * 0.55;
    animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundos, 0, 0);
  }
  // Corre pela passagem até a ilha 1; lá o joystick volta (aoChegarNaNova)
  function partirDeCasa() {
    estaPartindo = true;
    passeio.mostrar(false);
    comecarTransicaoDeCamera();
  }
  // Entra na casa ou sai dela: a tela escurece, troca a cena e clareia
  function trocarDeCena(vaiEntrar) {
    if (tempoDaTrocaDeCena >= 0) return;
    vaiEntrarNoQuarto = vaiEntrar;
    tempoDaTrocaDeCena = 0;
    passeio.mostrar(false);
    definirJoystickHabilitado(false);
    escurecerTela('');
  }
  function atualizarTrocaDeCena(segundos) {
    const antes = tempoDaTrocaDeCena;
    tempoDaTrocaDeCena += segundos;
    if (antes < TEMPO_ATE_TROCAR_DE_CENA && tempoDaTrocaDeCena >= TEMPO_ATE_TROCAR_DE_CENA) {
      if (vaiEntrarNoQuarto) entrarNoQuarto();
      else sairDoQuarto();
      clarearTela();
      tempoDaTrocaDeCena = -1;
      passeio.mostrar(true, !estaNoQuarto);
    }
  }
  function entrarNoQuarto() {
    quarto ??= criarQuartoDeCasa(OPCOES_DOS_MAPAS);
    quarto.arrumador.arrumar();
    quarto.lerMoveis();
    estaNoQuarto = true;
    definirTerreno(null);
    quarto.cena.add(jogador.modelo);
    porJogadorEm(CHEGADA_NO_QUARTO.x, CHEGADA_NO_QUARTO.z, Math.PI);
    tela.cena = quarto.cena;
    definirJoystickHabilitado(true); // dentro de casa ele anda normalmente (versão 1.0.62)
    mostrarObjetivo();
    pularCameraParaOEnquadramento();
  }
  function sairDoQuarto() {
    estaNoQuarto = false;
    definirTerreno(mapa.arena);
    mapa.cena.add(jogador.modelo);
    porJogadorEm(LUGAR_DA_CABANA.x, Z_DA_TRILHA, 0);
    tela.cena = mapa.cena;
    mostrarObjetivo();
    pularCameraParaOEnquadramento();
  }
  function porJogadorEm(x, z, angulo) {
    passeio.parar();
    jogador.modelo.position.set(x, 0, z);
    jogador.anguloDoCorpo = angulo;
    jogador.modelo.rotation.y = angulo;
  }
  // Um quadro em casa. Aqui não há luta: só ele, os moradores, o mar e a câmera
  function atualizarCasa(segundos) {
    const posicao = jogador.modelo.position;
    if (tempoDaTrocaDeCena >= 0) atualizarTrocaDeCena(segundos);
    if (estaNoQuarto) {
      const { x, z } = posicao;
      moverJogador(jogador, tempoDaTrocaDeCena >= 0 ? JOYSTICK_PARADO : joystick, segundos, mapa.limite, []);
      quarto.segurar(posicao, x, z);
      if (quarto.estaNaSaida(posicao)) trocarDeCena(false);
      quarto.atualizar(segundos);
      enquadrarQuarto(camera, posicao, segundos);
      passeio.posicionarEtiquetas(segundos);
      return;
    }
    if (estaPartindo) {
      const proxima = mapa.lerProximasIlhas()[0];
      passeio.andarAte(proxima.x, posicao.z > ENTRADA_DA_PASSAGEM_DE_CASA ? ENTRADA_DA_PASSAGEM_DE_CASA - 1 : proxima.z, VELOCIDADE_AO_PARTIR);
      segundosDaPartida += segundos;
    }
    passeio.atualizar(segundos, mapa.limite);
    atualizarMoradores(segundos);
    mapa.atualizarCenario(posicao, segundos, camera); // chegando na ilha 1, avisa aoChegarNaNova
    if (estaPartindo || !mapa.estaNoHub()) enquadrarJogador(camera, posicao, segundos);
    else enquadrarParteDeCasa(camera, passeio.lerCentroDaCamera(), segundos);
    ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
    atualizarParticulas(segundos);
    coracoes.atualizar(segundos, camera);
    passeio.posicionarEtiquetas(segundos);
  }

  // ---------- Ondas das ilhas (arcade desde a versão 0.20.58; ilhas desde a 1.0.7, GDD 8.1) ----------

  // Começo da fase: no hub (versão 1.0.23, pedido do dono: "pra começar o jogo só tem que passar
  // pela passagem"), sem ondas; a primeira vem quando ele chega na ilha 1 (aoChegarNaNova)
  function prepararArcade() {
    mobsParaApresentar.length = 0;
    etapaDaIlha = null;
    tempoParaOChefe = -1;
    tempoParaAsFrutas = -1;
    contextoDosInimigos.chefeEstaLutando = false;
    mapa.chefes?.forEach(esconderChefe);
    mapa.chaoQuente?.apagar();
    mapa.projeteis?.limpar();
    ataqueDoMar.parar();
    mapa.frutas?.esconder();
    barraDoChefe.esconder();
    tempoParaACenaDaIlha = -1;
    numeroDaIlha = 0;
    indiceDaOnda = -1;
    tempoParaAIlhaSubir = -1;
    totalDaOnda = 0;
    mortosNaOnda = 0;
    mobsDaOnda.clear();
    tempoAteAProximaOnda = -1;
    sortearTiposDaPartida(); // os 2 bichos de cada ilha (versão 1.0.72)
    arremessos.limpar();
    perderAjudas(combate); // as do vendedor só valem na partida
    vaiComemorarOBicho = false;
    botaoDoVendedor.hidden = true;
    papagaio?.esconder();
  }

  // ---------- Ilha do vendedor (versão 1.0.59, pedido do dono; GDD 9.0.59) ----------

  // Sem onda nem chefe, e o número da ilha não muda
  function chegarNoVendedor() {
    etapaDaIlha = 'vendedor';
    tempoParaAIlhaSubir = ESPERA_NO_VENDEDOR;
    mostrarObjetivo();
  }
  function medirAteOVendedor() {
    const centro = mapa.lerCentroDaIlha();
    const { x, z } = jogador.modelo.position;
    return Math.hypot(x - centro.x - LUGAR_DA_BARRACA.x, z - centro.z - LUGAR_DA_BARRACA.z);
  }
  function atualizarBotaoDoVendedor() {
    const estaPerto = etapaDaIlha === 'vendedor' && medirAteOVendedor() < DISTANCIA_PARA_COMPRAR && !estaApresentando(apresentacao);
    if (botaoDoVendedor.hidden === estaPerto) botaoDoVendedor.hidden = !estaPerto;
  }
  function abrirLojaDoVendedor() {
    if (!estaAtiva || etapaDaIlha !== 'vendedor' || telaDoVendedor.estaAberta() || estaComemorando(comemoracao) || estaApresentando(apresentacao)) return;
    cancelarTapa(combate, jogador);
    cancelarPreparoDoArremesso(combate);
    soltarEscalada(escalada, jogador);
    const centro = mapa.lerCentroDaIlha();
    porJogadorEm(centro.x + ONDE_SE_COMPRA.x, centro.z + ONDE_SE_COMPRA.z, 0); // ao lado da barraca, virado para a tela
    botaoDoVendedor.hidden = true;
    mapa.lerVendedor().falar(true);
    const fala = montarConversa('eremita')[0];
    registrarConversa('eremita');
    document.body.classList.add('naLoja'); // esconde o HUD
    telaDoVendedor.abrir(combate, fala);
  }
  function fecharLojaDoVendedor() {
    mapa.lerVendedor().falar(false);
    document.body.classList.remove('naLoja');
    vestirNaIlha(); // o que só estava à mostra some
    if (tempoParaAIlhaSubir > 0) tempoParaAIlhaSubir = ESPERA_DEPOIS_DA_LOJA;
    if (vaiComemorarOBicho && combate.mobPego) comecarComemoracao(comemoracao);
    vaiComemorarOBicho = false;
  }
  // O jogo espera; ele, o bicho da mão e o vendedor se mexem
  function atualizarLojaDoVendedor(segundos) {
    const centro = mapa.lerCentroDaIlha();
    animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundos, 0, 0);
    atualizarMobPego(combate, jogador, segundos, [], mapa.limite, mapa.obstaculos);
    mapa.lerVendedor().atualizar(segundos, ONDE_SE_COMPRA.x, ONDE_SE_COMPRA.z);
    const { x, y, distancia } = ENQUADRE_DO_VENDEDOR;
    enquadrarNaLoja(camera, centro.x + x, y, centro.z + LUGAR_DA_BARRACA.z, distancia, 0, segundos);
  }
  // roupas: sem nada, as que são dele
  // (com roupas, está provando: o bicho vestido some para a peça aparecer)
  function vestirNaIlha(roupas) {
    vestirJogador(jogador, obterArmasEquipadas(), roupas, Boolean(roupas));
    esconderArmaDoJogador(jogador);
    religarMobPego(combate, jogador);
  }
  // Um dos bichos das ilhas até aqui aparece já na mão
  const pegarBichoDoVendedor = () => pegarBichoGuardado(sortearTiposDaOnda(numeroDaIlha));
  function pegarBichoGuardado(tipos) {
    mapa.mobsDoMapa.guardarMortos();
    const [bicho] = escolherMobsDaOnda(mapa.mobsDoMapa, 1, tipos);
    if (!bicho) return false;
    const { x, y, z } = jogador.modelo.position;
    mapa.mobsDoMapa.chamarMob(bicho, x, z, y);
    capturarMob(combate, jogador, bicho);
    return Boolean(combate.mobPego);
  }

  // Papagaio: às vezes, antes do chefe. Devolve quantos segundos o chefe espera a mais
  function chamarPapagaio() {
    if (!foiSolto(acharMorador('papagaio')) || !mapa.chefe || !vaiAparecerPapagaio()) return 0;
    const posicao = jogador.modelo.position;
    const centro = mapa.lerCentroDaIlha();
    const cabeAqui = ([x, z]) => Math.hypot(posicao.x + x - centro.x, posicao.z + z - centro.z) < RAIO_DO_PAPAGAIO && Math.abs(obterAlturaDoChao(posicao.x + x, posicao.z + z)) < 0.3;
    const lugar = LUGARES_DO_PAPAGAIO.find(cabeAqui);
    if (!lugar) return 0;
    const [x, z] = [posicao.x + lugar[0], posicao.z + lugar[1]];
    papagaio.chamar(x, obterAlturaDoChao(x, z), z, dizerDicaDoChefe(mapa.chefe.ficha.nome));
    tocarEstrelaAparecendo(2);
    return DURACAO_DA_VISITA;
  }

  // Próxima onda: os mobs aparecem em volta do jogador, já correndo (ou voando) atrás dele.
  // A cada ilha as ondas são maiores e os mobs mais apressados (arcade.js).
  function comecarProximaOnda() {
    botaoProximaOnda.hidden = true;
    mapa.mobsDoMapa.guardarTodos(true); // o bicho capturado continua na mão (versão 0.20.70)
    indiceDaOnda += 1;
    if (indiceDaOnda >= ONDAS_POR_ILHA) return;
    // Os 2 tipos da ilha (versão 1.0.72); cada tipo novo é apresentado, um depois do outro
    const tiposDaOnda = sortearTiposDaOnda(numeroDaIlha);
    const escolhidos = escolherMobsDaOnda(mapa.mobsDoMapa, medirTamanhoDaOnda(numeroDaIlha), tiposDaOnda);
    mobsParaApresentar.length = 0;
    for (const tipoNovo of tiposDaOnda) {
      if (jaFoiApresentado(tipoNovo)) continue; // versão 1.0.29: cada mob é apresentado uma vez só
      const mobNovo = escolhidos.find((mob) => mob.idDoTipo === tipoNovo);
      if (mobNovo) mobsParaApresentar.push(mobNovo);
    }
    mobsDaOnda.clear();
    capturadosNaOnda.clear();
    const tempoParado = medirTempoParadoDaIlha(numeroDaIlha);
    const atrasoDoAtaque = medirAtrasoDoAtaqueDaIlha(numeroDaIlha);
    const ocupados = []; // de onde os outros desta leva pularam
    escolhidos.forEach((mob, indice) => {
      acharLugarEmVolta(jogador.modelo.position, indice, escolhidos.length, lugarDoMobDaOnda);
      // Versão 1.0.11 (pedido do dono): pulam do mar, da beira mais perto de onde vão cair
      acharMarNaTela(lugarDoMobDaOnda.x, lugarDoMobDaOnda.z, DISTANCIA_DO_PULO_DO_MAR, pontoNoMar, ocupados);
      pontoNoMar.y -= PROFUNDIDADE_DE_ONDE_O_MOB_PULA;
      mapa.mobsDoMapa.chamarMob(
        mob, lugarDoMobDaOnda.x, lugarDoMobDaOnda.z, lugarDoMobDaOnda.y, tempoParado, atrasoDoAtaque,
        pontoNoMar, indice * ATRASO_ENTRE_OS_PULOS_DO_MAR,
      );
      mobsDaOnda.add(mob);
    });
    totalDaOnda = escolhidos.length;
    tentarComecarApresentacao(); // versão 1.0.20: o tipo novo é apresentado já saindo do mar
    mortosNaOnda = 0;
    mostrarObjetivo();
    // Sem mobs livres no mapa (não deveria acontecer): pula para a próxima
    if (totalDaOnda === 0) tempoAteAProximaOnda = TEMPO_ENTRE_AS_ONDAS;
  }

  // Um mob da onda morreu: conta; o último faz a próxima onda vir depois de uma folga
  function contarMobDaOnda(mob) {
    if (tempoDesmaiado >= 0) return;
    mobsDaOnda.delete(mob);
    mortosNaOnda += 1;
    mostrarObjetivo();
    if (mobsDaOnda.size > 0) return;
    avisoDePerola.mostrar([{ perolas: registrarOndaVencida(), nome: 'Onda vencida' }]); // versão 1.0.51
    if (indiceDaOnda + 1 < ONDAS_POR_ILHA) {
      // Onda vencida (versão 0.20.60, decisão do dono): intervalo com contador
      tempoAteAProximaOnda = TEMPO_ENTRE_AS_ONDAS;
      return;
    }
    // Onda vencida (versão 1.0.28, etapa R1): logo depois o chefe pula do mar
    indiceDaOnda = ONDAS_POR_ILHA;
    etapaDaIlha = 'chefe';
    mapa.projeteis?.limpar(true); // os tiros que sobraram estouram (versão 1.0.42)
    tempoParaOChefe = ESPERA_PARA_O_CHEFE + chamarPapagaio();
    mostrarObjetivo();
  }

  // Cemitério de navios (versão 1.0.40): sem onda, o Kraken vem logo
  function chegarNoNavio() {
    indiceDaOnda = ONDAS_POR_ILHA;
    tempoAteAProximaOnda = -1;
    mobsDaOnda.clear();
    etapaDaIlha = 'chefe';
    tempoParaOChefe = ESPERA_PARA_O_KRAKEN + chamarPapagaio();
    mostrarObjetivo();
  }

  // ---------- Chefe da ilha (versão 1.0.28, etapa R1; ROGUELITE.md seções 4 e 4.1) ----------
  // Vencida a onda, a Tamarutaca pula do mar (apresentação com o nome grande), briga com a barra
  // de vida no alto da tela e, sem vida, fica tonta: o próximo golpe é o YOINK (o macaquinho a
  // agarra e joga no mar). Depois vêm as 3 frutas (frutas.js) e só então a próxima ilha sobe.

  // Gelo que escorrega (versão 1.0.37): só com os pés no lago, sem estar voando de um golpe nem no
  // meio do ataque do bicho
  function estaPisandoNoGelo() {
    const posicao = jogador.modelo.position;
    return Boolean(mapa.ehGeloNoChao?.(posicao.x, posicao.z)) && posicao.y < ALTURA_MAXIMA_NO_GELO
      && !estaNoAr(posicao) && !combate.empurrao && !combate.mobPego?.acao;
  }

  // Lama do Mangue (versão 1.0.48): só com os pés nela; pulando ou em cima de um nó de raiz, não
  function estaPisandoNaLama() {
    const posicao = jogador.modelo.position;
    return posicao.y < ALTURA_MAXIMA_NO_GELO && !estaNoAr(posicao) && Boolean(mapa.ehLamaNoChao?.(posicao.x, posicao.z));
  }

  // Um arranhão (projétil, veneno, espinho da chuva): 1 da barra e um pulinho, sem largar o bicho
  // da mão. Devolve se machucou
  function ferirDeLeve(origemX, origemZ) {
    return contextoDosInimigos.ferirJogador(1, origemX, origemZ, 0.06, undefined, false, PULINHO_DO_PROJETIL, false, GOLPES_DO_PROJETIL, true);
  }

  // Coral quebrado (versão 1.0.36): às vezes um bicho sai de dentro dele. Não conta para a onda (é
  // só mais um para pegar)
  function soltarBichoDoCoral(coral) {
    const temLuta = tempoDesmaiado < 0 && (etapaDaIlha === 'chefe' ? mapa.chefe.estaLutando && !mapa.chefe.foiDerrotado : etapaDaIlha === 'onda' && mobsDaOnda.size > 0);
    if (!temLuta || Math.random() > CHANCE_DE_BICHO_NO_CORAL || contarBichosNaLuta() >= MAXIMO_DE_BICHOS_PARA_O_CORAL_SOLTAR) return;
    mapa.mobsDoMapa.guardarMortos();
    const [bicho] = escolherMobsDaOnda(mapa.mobsDoMapa, 1, sortearTiposDaOnda(numeroDaIlha));
    if (!bicho) return;
    mapa.mobsDoMapa.chamarMob(bicho, coral.x, coral.z, 0, medirTempoParadoDaIlha(numeroDaIlha), medirAtrasoDoAtaqueDaIlha(numeroDaIlha));
  }

  // O que o chefe precisa saber do mundo (chefes.js). Um objeto só, reaproveitado.
  const contextoDoChefe = {
    posicaoDoJogador: jogador.modelo.position,
    centroDaIlha: { x: 0, z: 0 },
    buracos: [], // os da ilha vulcânica, no mundo (a Moreia sai deles)
    pocas: [], // as de lama do Mangue, no mundo (o Crocodilo-marinho salta delas)
    // Pulando (ou agarrado numa pedra ou coqueiro) passa por cima da onda de areia e do terremoto
    jogadorEstaNoAr: () => estaNoAr(jogador.modelo.position) || estaEscalando(escalada),
    // forca: de 0 a 1, o quanto o jogador voa (cada acerto tira um golpe da barra, como os mobs)
    ferirJogador(origemX, origemZ, forca) {
      const chefe = mapa.chefe;
      return contextoDosInimigos.ferirJogador(1, origemX, origemZ, 0.12 + forca * 0.2, chefe ? chefe.y : undefined, false, forca, false, GOLPES_DO_ACERTO_DO_CHEFE);
    },
    ferirDeLeve, // versão 1.0.36
    get conves() {
      return mapa.conves; // os pedaços do navio (versão 1.0.40)
    },
    get projeteis() {
      return mapa.projeteis;
    },
    // O chefe bateu num sólido correndo: se for coral, quebra (devolve se quebrou)
    // Planta do Abismo (versão 1.0.47): não quebra, acende
    baterEmSolido: (solido, direcaoX = 0, direcaoZ = 0) => !mapa.objetosDestrutiveis.acenderSolido(solido) && Boolean(solido.ehCoral && mapa.objetosDestrutiveis.quebrarSolido(solido, direcaoX, direcaoZ)),
    acharPontoNoMar: (x, z, distancia, saida) => acharMarNaTela(x, z, distancia, saida),
    contarBichos: contarBichosNaLuta,
    esperaAMenosDosBichos: medirEsperaAMenosDosBichos, // melhoria Isca cheirosa
    soltarBichos: soltarBichosDoChefe,
    efeitos: {
      poeira: (x, y, z, tamanho) => nuvensDeFumaca.emitir(x, obterAlturaDoChao(x, z) + y, z, tamanho),
      ondaNoChao: (x, y, z) => ondasDeImpacto.emitir(x, obterAlturaDoChao(x, z) + y, z),
      tremer: (forca) => tremerCamera(forca),
      espirro: (x, z, tamanho) => espirrosDeAgua.emitir(x, NIVEL_DO_MAR, z, tamanho),
      soco: () => tocarSocoDoChefe(),
      terremoto: () => tocarTerremoto(),
      risada: () => tocarRisadaDoChefe(),
      ronco: () => tocarRoncoDoBuraco(),
      mordida: () => tocarMordida(),
      espinhos: () => tocarEspinhos(),
      projeteis: () => tocarProjeteis(),
      cuspe: () => tocarCuspe(),
      respingo: (ehGrande = false) => tocarSplash(ehGrande), // lama
    },
  };

  // Os avisos do chefe para a tela (golpes, fase 2, fim)
  function ligarEventosDoChefe(chefe) {
    // Quanto vale cada golpe: com o bicho na mão, 2
    chefe.medirValorDoGolpe = (golpes) => (combate.mobPego ? DANO_DO_GOLPE_COM_BICHO : golpes) + medirForcaAMais();
    // onde: o que levou o golpe (o chefe, ou um tentáculo do Kraken)
    chefe.eventos.aoLevarGolpe = (dano, naAbertura, onde = chefe) => {
      const alturaDoGolpe = (onde === chefe ? chefe.ficha.medirAlturaDoGolpe?.(chefe) : null) ?? ALTURA_DO_SANGUE_NO_CHEFE;
      numerosDeDano.mostrar(onde.x, onde.y + alturaDoGolpe + NUMERO_ACIMA_DO_GOLPE_NO_CHEFE, onde.z, dano, naAbertura || dano >= 4 ? 'forte' : 'chefe');
      anotarGolpeDaDupla(onde);
      if (combate.mobPego) registrarAcertoDoBicho(combate, onde); // o bicho da mão gasta como num mob
      tocarTapa(1 + Math.min(8, Math.max(0, chefe.golpesSeguidos - 1)) * 0.09); // golpes seguidos: cada vez mais agudo
      espirrarSangue(onde, alturaDoGolpe);
      if (naAbertura) tremerCamera(0.12);
      barraDoChefe.atualizar(chefe.vida / chefe.vidaMaxima);
    };
    // Tapa (versão 1.0.34): só o estalo
    chefe.eventos.aoLevarTapa = () => tocarTapa();
    // Cansou: os tiros que ele já soltou continuam voando (versão 1.0.60, pedido do dono; antes estouravam)
    // O golpe que acaba uma fase: câmera lenta
    chefe.eventos.aoAcabarFase = () => {
      tempoDeCameraLenta = DURACAO_DA_CAMERA_LENTA;
      tremerCamera(0.3);
    };
    chefe.eventos.aoEntrarNaFase = () => {
      mapa.projeteis.limpar(true);
      tocarRisadaDoChefe();
      tremerCamera(0.3);
    };
    // Versão 1.0.30 (pedido do dono): sem yoink. O golpe final já a joga no mar
    chefe.eventos.aoFicarSemVida = () => {
      registrarChefeVencido(chefe.ficha.nome, segundosDaPartida - comecoDaLuta);
      barraDoChefe.atualizar(0);
      mapa.projeteis.limpar(true);
      tocarEstrelaAparecendo(3);
      tremerCamera(0.25);
      contextoDosInimigos.chefeEstaLutando = false;
      mapa.acenderIlha?.(); // o Abismo inteiro acende (versão 1.0.47)
    };
    chefe.eventos.aoCairNoMar = (x, z) => {
      espirrosDeAgua.emitir(x, NIVEL_DO_MAR, z, ESPIRRO_DO_CHEFE);
      tocarSplash(true);
      tremerCamera(0.3);
      barraDoChefe.esconder();
      if (salaDeTestes.estaLigada) {
        etapaDaIlha = 'testes';
        return;
      }
      const esperaDaOstra = soltarPerolas(); // só na primeira vez (versão 1.0.35)
      chamarGaiola(chefe.ficha.nome, esperaDaOstra + 0.3);
      if (numeroDaIlha < ILHA_DO_KRAKEN && tempoDesmaiado < 0) raros.chamar(esperaDaOstra + ESPERA_DAS_GAIOLAS, prepararBichosRaros);
      // Os bichos que sobraram somem numa fumaça (o da mão fica)
      for (const mob of mapa.mobsDoMapa.mobs) {
        if (mob.modelo.visible && !mob.capturado && !mapa.mobsDoMapa.estaGuardado(mob)) nuvensDeFumaca.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_FUMACA_DO_MOB);
      }
      mapa.mobsDoMapa.guardarTodos(true);
      // Versão 1.0.30 (pedido do dono): na última ilha antes da final não há frutas (a partida
      // está acabando): a ilha final sobe direto
      if (numeroDaIlha + 1 >= ILHA_FINAL) {
        etapaDaIlha = 'travessia';
        tempoParaAIlhaSubir = ESPERA_PARA_A_ILHA_SUBIR + esperaDaOstra;
      } else {
        etapaDaIlha = 'frutas';
        tempoParaAsFrutas = ESPERA_PARA_AS_FRUTAS + esperaDaOstra;
      }
      mostrarObjetivo();
    };
  }

  // A Tamarutaca pula do mar do lado da ilha oposto ao jogador; a Moreia rompe o buraco mais longe
  // dele. A apresentação começa
  function chamarChefe() {
    const chefe = mapa.chefe;
    if (!chefe || tempoDesmaiado >= 0) return;
    const centro = mapa.lerCentroDaIlha();
    contextoDoChefe.pocas = mapa.lerPocasDaIlha?.() || [];
    contextoDoChefe.centroDaIlha.x = centro.x;
    contextoDoChefe.centroDaIlha.z = centro.z;
    const posicao = jogador.modelo.position;
    let direcaoX = centro.x - posicao.x;
    let direcaoZ = centro.z - posicao.z;
    const tamanho = Math.hypot(direcaoX, direcaoZ);
    if (tamanho < 0.5) {
      direcaoX = 0;
      direcaoZ = -1;
    } else {
      direcaoX /= tamanho;
      direcaoZ /= tamanho;
    }
    if (chefe.ficha.distanciaDoMeio) {
      // O Kraken (versão 1.0.40): no mar, ao norte do navio; a cabeça sobe sozinha na cena
      comecarLutaDoChefe(chefe, centro.x, centro.z - chefe.ficha.distanciaDoMeio, 0, numeroDaIlha);
      espirrosDeAgua.emitir(chefe.x, NIVEL_DO_MAR, chefe.z + 1.5, 2.6);
      tocarRoncoDoBuraco();
      apresentarChefe(chefe, null);
      return;
    }
    if (chefe.ficha.viveEmBuracos) {
      contextoDoChefe.buracos = mapa.lerBuracosDaIlha();
      chefe.buraco = acharBuracoMaisLonge(contextoDoChefe.buracos, posicao);
      const { x, z } = chefe.buraco;
      comecarLutaDoChefe(chefe, x, z, Math.atan2(posicao.x - x, posicao.z - z), numeroDaIlha);
      tocarRoncoDoBuraco();
      apresentarChefe(chefe, null);
      return;
    }
    pontoDoChefe.x = centro.x + direcaoX * DISTANCIA_DO_CHEFE_ATE_O_MEIO;
    pontoDoChefe.z = centro.z + direcaoZ * DISTANCIA_DO_CHEFE_ATE_O_MEIO;
    // Sem cair dentro de uma pedra ou coqueiro: o primeiro passo a empurra para fora deles
    comecarLutaDoChefe(chefe, pontoDoChefe.x, pontoDoChefe.z, 0, numeroDaIlha);
    andarComChefe(chefe, 0, 0, 0);
    comecarLutaDoChefe(chefe, chefe.x, chefe.z, Math.atan2(posicao.x - chefe.x, posicao.z - chefe.z), numeroDaIlha);
    mapa.acharPontoNoMar(chefe.x, chefe.z, DISTANCIA_DO_PULO_DO_CHEFE, pontoNoMar);
    pontoDoPuloDaApresentacao.set(pontoNoMar.x, NIVEL_DO_MAR - PROFUNDIDADE_DE_ONDE_O_MOB_PULA * 2, pontoNoMar.z);
    apresentarChefe(chefe, pontoDoPuloDaApresentacao);
  }

  // A cena mexe no modelo (o pulo, do mar ou do buraco, até o pouso); o chefe só faz a pose
  function apresentarChefe(chefe, pontoDoPuloDoMar) {
    contextoDosInimigos.chefeEstaLutando = true;
    chefe.controladoPorFora = true;
    cenaDaApresentacao = 'chefe';
    const { alturaNaCena = ALTURA_DO_MEIO_DO_CHEFE, tamanhoNaCena = TAMANHO_DO_CHEFE_NA_APRESENTACAO } = chefe.ficha;
    // Quem sobe sozinho (o Kraken) não pula: a cena só mexe na câmera
    comecarApresentacao(apresentacao, chefe.ficha.distanciaDoMeio ? null : chefe.modelo, 1, chefe.x, chefe.y + alturaNaCena, chefe.z, tamanhoNaCena, pontoDoPuloDoMar);
    mostrarTextoDaApresentacao('CHEFE!', chefe.ficha.nome);
    mostrarObjetivo();
  }

  // Fim da apresentação: a briga começa
  function soltarChefeDaApresentacao() {
    const chefe = mapa.chefe;
    if (!chefe) return;
    chefe.controladoPorFora = false;
    liberarChefe(chefe);
    comecoDaLuta = segundosDaPartida;
    barraDoChefe.mostrar(chefe.ficha.nome, lerPedacosDaBarra(chefe));
    tocarRisadaDoChefe();
  }

  function atualizarLutaDoChefe(segundos) {
    atualizarChefe(mapa.chefe, segundos * (mapa.chefe.tempoLento > 0 ? RITMO_DO_CHEFE_LENTO : 1)); // tinta do polvo
  }

  // Bichos na luta: os soltos na ilha mais o da mão (sem nenhum, o chefe solta 2 do mar)
  function contarBichosNaLuta() {
    let quantidade = combate.mobPego ? 1 : 0;
    for (const mob of mapa.mobsDoMapa.mobs) {
      // Morto não conta (versão 1.0.34): sem bicho para pegar, a luta com o chefe não teria saída
      if (mob.vida <= 0 && !mob.estaNocauteado) continue;
      if (mob.modelo.visible && !mob.capturado && !mapa.mobsDoMapa.estaGuardado(mob)) quantidade += 1;
    }
    return quantidade;
  }

  // Os bichos pulam do mar em volta do jogador, como numa onda (só dos tipos já liberados)
  // tipos: só estes (os polvinhos do Kraken); origem: { x, y, z } de onde pulam, no lugar do mar
  function soltarBichosDoChefe(quantidade, { tipos = null, origem = null } = {}) {
    if (tempoDesmaiado >= 0) return;
    mapa.mobsDoMapa.guardarMortos();
    const escolhidos = escolherMobsDaOnda(mapa.mobsDoMapa, quantidade, tipos || sortearTiposDaOnda(numeroDaIlha));
    const tempoParado = medirTempoParadoDaIlha(numeroDaIlha);
    const atrasoDoAtaque = medirAtrasoDoAtaqueDaIlha(numeroDaIlha);
    const ocupados = []; // de onde os outros desta leva pularam
    escolhidos.forEach((mob, indice) => {
      acharLugarEmVolta(jogador.modelo.position, indice, escolhidos.length, lugarDoMobDaOnda);
      acharMarNaTela(lugarDoMobDaOnda.x, lugarDoMobDaOnda.z, DISTANCIA_DO_PULO_DO_MAR, pontoNoMar, ocupados);
      pontoNoMar.y -= PROFUNDIDADE_DE_ONDE_O_MOB_PULA;
      if (origem) Object.assign(pontoNoMar, origem);
      mapa.mobsDoMapa.chamarMob(
        mob, lugarDoMobDaOnda.x, lugarDoMobDaOnda.z, lugarDoMobDaOnda.y, tempoParado, atrasoDoAtaque,
        pontoNoMar, indice * ATRASO_ENTRE_OS_PULOS_DO_MAR,
      );
    });
  }

  // ---------- Bicho jogado (versão 1.0.29, pedido do dono) ----------
  // "Troque o gesto de jogar mob capturado para quando deslizar pra baixo" e "quando joga mob
  // capturado ele vai na direção do inimigo": deslizar para baixo com o bicho na mão joga o
  // bicho no inimigo que está na mira (bem perto) ou, sem mira, no mais perto que está NA FRENTE do corpo.
  // Chegando, ele explode: no chefe vale 4 golpes, num mob 3 (um mob inteiro). Sem inimigo na
  // frente, o bicho vai para o mar, como antes.
  function acharAlvoDoBichoJogado() {
    const posicao = jogador.modelo.position;
    const estaNaFrente = (alvo, alcance) => podeLevarOBichoJogado(alvo) && Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) <= alcance
      && medirDesvioDaFrente(jogador.anguloDoCorpo, posicao, alvo) <= ABERTURA_DO_ARREMESSO;
    // Na frente, o chefe ganha sempre dos bichos (versão 1.0.71, pedido do dono: "sempre machuca"; antes, só tonto)
    const chefe = mapa.chefe;
    const alcanceNoChefe = ALCANCE_DO_BICHO_JOGADO + (chefe?.ficha.alcanceAMais || 0);
    if (chefe && estaNaFrente(chefe, alcanceNoChefe)) return chefe;
    // Quem está na mira (bem perto) vem antes de quem está longe, na frente
    if (combate.alvoDaMira && podeLevarOBichoJogado(combate.alvoDaMira)) return combate.alvoDaMira;
    // Kraken (versão 1.0.40): a hora de acertar um tentáculo preso é curta, então ele também ganha
    const tentaculo = chefe?.estaLutando && chefe.extras?.tentaculos ? acharMaisPerto(chefe.extras.tentaculos, (alvo) => estaNaFrente(alvo, alcanceNoChefe)) : null;
    return tentaculo || acharMaisPerto(inimigosDaIlha, (alvo) => estaNaFrente(alvo, alvo.ehChefe ? alcanceNoChefe : ALCANCE_DO_BICHO_JOGADO));
  }
  function acharMaisPerto(alvos, serve) {
    const posicao = jogador.modelo.position;
    let maisPerto = null;
    let menorDistancia = Infinity;
    for (const alvo of alvos) {
      const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z);
      if (distancia >= menorDistancia || !serve(alvo)) continue;
      menorDistancia = distancia;
      maisPerto = alvo;
    }
    return maisPerto;
  }
  function podeLevarOBichoJogado(alvo) {
    if (alvo.ehTentaculo) return alvo.podeSerAcertado && alvo.estado !== 'tonto'; // o tonto espera o tapa
    if (alvo.ehChefe) return alvo.modelo.visible && podeLevarBichoJogado(alvo);
    if (alvo.podeSerAcertado === false || !alvo.modelo?.visible || alvo.capturado) return false;
    if (alvo.estaNocauteado) return false; // o tonto já espera o tapa: o bicho vai num acordado
    return !mapa.mobsDoMapa.estaGuardado(alvo);
  }
  function jogarBichoNoInimigo() {
    if (!combate.mobPego) return false;
    const alvo = acharAlvoDoBichoJogado();
    if (!alvo) return jogarMobPegoNoMar(combate, jogador, acharLugarDoBichoNoMar);
    if (alvo === combate.alvoDaMira) {
      const posicao = jogador.modelo.position;
      jogador.anguloDoCorpo = Math.atan2(alvo.x - posicao.x, alvo.z - posicao.z);
      jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    }
    return jogarMobPegoNoAlvo(combate, jogador, alvo, (mob) => {
      if (tempoDesmaiado < 0) arremessos.chegar(mob, alvo);
    });
  }
  // O anel sai de onde o bicho bateu; os tiros param na hora e estouram quando ele passa (versão 1.0.71)
  function estourarTodosOsTiros({ x, z }) {
    estouroDosTiros.comecar(x, z);
    mapa.projeteis.estourarComBicho(estouroDosTiros);
    mapa.chefe?.ficha.estourarExtras?.(mapa.chefe, estouroDosTiros);
    tremerCamera(TREMOR_DO_ESTOURO);
  }
  // O golpe forte, que cada bicho dá ao chegar (o resto é arremessosDosBichos.js)
  function acertarComOBichoJogado(alvo) {
    baterSemGastar(() => darGolpeDoBichoJogado(alvo));
  }
  // O que não é golpe do bicho da mão não gasta ele nem conta para o raio (versão 1.0.72)
  function baterSemGastar(bater) {
    combate.golpeDeFora = true;
    bater();
    combate.golpeDeFora = false;
  }
  // Dano certo (beliscão, volta da arraia e raio): só em quem dá para acertar agora
  function acertarDeFora(alvo, dano) {
    if (tempoDesmaiado >= 0) return;
    baterSemGastar(() => {
      if (alvo.ehTentaculo) alvo.receberDano(dano);
      else if (alvo.ehChefe) causarDanoNoChefe(alvo, dano);
      else {
        const posicao = jogador.modelo.position;
        const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) || 1;
        alvo.receberGolpe(1, (alvo.x - posicao.x) / distancia, (alvo.z - posicao.z) / distancia, 1, dano);
      }
    });
  }
  const podeApanharDeFora = (alvo) => podeLevarOBichoJogado(alvo) && alvo.podeSerAcertado;
  const raios = criarRaios();
  const arremessos = criarArremessos({
    baterForte: acertarComOBichoJogado,
    baterFraco: acertarDeFora,
    // No bicho comum, já tonto pelo impacto, o beliscão só não o deixa acordar
    beliscar(alvo, dano) {
      if (alvo.ehChefe || alvo.ehTentaculo) acertarDeFora(alvo, dano);
      else if (alvo.estaNocauteado) {
        alvo.tranco = 1;
        alvo.tempoAtordoado = Math.max(alvo.tempoAtordoado, TONTO_DEPOIS_DO_BELISCAO);
        tocarTapa();
      }
    },
    listarAlvos: () => inimigosDaIlha,
    podeApanhar: podeApanharDeFora,
    posicaoDoJogador: jogador.modelo.position,
    respingar: (...gotas) => estouroDosTiros.respingar(...gotas),
    soltarRaio: (...pontos) => raios.soltar(...pontos),
    mostrarOnda: (x, z) => ondasDeImpacto.emitir(x, jogador.modelo.position.y, z),
    tocarChoque,
  });

  // O 5º golpe com a água-viva vestida (versão 1.0.72): um raio da cabeça dele até o alvo, que vale mais
  // 1 golpe. O tonto não apanha (voaria para o mar): o raio procura outro ali perto
  function soltarRaioDaAguaViva() {
    const { alvoDoRaio } = combate;
    if (!alvoDoRaio) return;
    combate.alvoDoRaio = null;
    const perto = (outro) => podeApanharDeFora(outro) && Math.hypot(outro.x - alvoDoRaio.x, outro.z - alvoDoRaio.z) - (outro.raio || 0) <= ALCANCE_DO_RAIO;
    const alvo = podeApanharDeFora(alvoDoRaio) ? alvoDoRaio : acharMaisPerto(inimigosDaIlha, perto);
    const onde = alvo || alvoDoRaio;
    const { x, y, z } = jogador.modelo.position;
    raios.soltar(x, y + ALTURA_DE_ONDE_SAI_O_RAIO, z, onde.x, (onde.modelo?.position.y ?? 0) + (onde.ehChefe ? 1.3 : 0.5), onde.z);
    tocarChoque();
    tremerCamera(0.12);
    if (alvo) acertarDeFora(alvo, (alvo.ehChefe || alvo.ehTentaculo ? DANO_DO_GOLPE_COM_BICHO + medirForcaAMais() : 1) * medirGolpesDoRaio(combate));
  }

  // Duplas (versão 1.0.73, duplas.js)
  const duplas = criarDuplas({
    bater: acertarDeFora,
    listarAlvos: () => inimigosDaIlha,
    podeApanhar: podeApanharDeFora,
    respingar: (...gotas) => estouroDosTiros.respingar(...gotas),
    soltarRaio: (...pontos) => raios.soltar(...pontos),
    tocarChoque,
    estaNoChao: () => !estaNoAr(jogador.modelo.position) && !estaEscalando(escalada),
    aoFormar(dupla) {
      mostrarNomeDaDupla(dupla.nome);
      tocarEstrelaAparecendo(3);
    },
  });
  function anotarGolpeDaDupla(alvo) {
    if (combate.mobPego && !combate.golpeDeFora) duplas.anotarGolpe(alvo, !combate.mobPego.usoJaContou);
  }
  const nomeDaDupla = document.getElementById('nomeDaDupla');
  let fimDoNomeDaDupla = 0;
  function mostrarNomeDaDupla(nome) {
    clearTimeout(fimDoNomeDaDupla);
    nomeDaDupla.textContent = nome;
    nomeDaDupla.hidden = true;
    void nomeDaDupla.offsetWidth; // a animação recomeça
    nomeDaDupla.hidden = false;
    fimDoNomeDaDupla = setTimeout(() => { nomeDaDupla.hidden = true; }, DURACAO_DO_NOME_DA_DUPLA * 1000);
  }
  // Brilhinhos em volta da cabeça de quem veste um raro, ou do raro na mão
  const brilhosDourados = criarBrilhosDourados();
  let tempoAteOBrilho = 0;
  function brilharORaro(segundos) {
    brilhosDourados.atualizar(segundos, camera);
    tempoAteOBrilho -= segundos;
    if (tempoAteOBrilho > 0 || tempoDesmaiado >= 0) return;
    tempoAteOBrilho = TEMPO_ENTRE_BRILHOS_DO_RARO;
    const { x, y, z } = jogador.modelo.position;
    if (temPoderDobrado(combate)) brilhosDourados.soltarEmVolta(x, y + 1.3, z, 0.6);
    const naMao = combate.mobPego?.mob;
    if (naMao?.ehDourado) brilhosDourados.soltarEmVolta(naMao.modelo.position.x, naMao.modelo.position.y + 0.4, naMao.modelo.position.z, 0.5);
  }

  // O corpo com o bicho vestido (ou sem ele) e o "puf"
  const avisosDaRoupa = {
    trocarCorpo(tipo, ehDourado = false) {
      jogador.roupaDeBicho = tipo;
      jogador.roupaDourada = ehDourado;
      vestirNaIlha();
      const { x, y, z } = jogador.modelo.position;
      nuvensDeFumaca.emitir(x, y + ALTURA_DO_PUF, z, TAMANHO_DO_PUF);
      tocarBolhaEstourando();
    },
  };
  // Trocar não para o jogo: sem comemoração (versão 1.0.72)
  function trocarDeBicho(novo) {
    trocarBicho(combate, jogador, novo, acharLugarDoBichoNoMar);
    tocarTapa();
    contarCaptura();
  }
  function contarCaptura() {
    if (combate.mobPego) registrarCaptura(combate.mobPego.mob.idDoTipo);
    if (curarNaCaptura(combate)) tocarEstrelaAparecendo(2); // melhoria Abraço que cura
  }

  // Um chefe, bicho ou tentáculo tapa o macaquinho? (o contorno preto dele, versão 1.0.72)
  function temCorpoNaFrente() {
    const posicao = jogador.modelo.position;
    for (const corpo of inimigosDaIlha) {
      if (!corpo.modelo.visible || corpo.capturado || corpo.estaEscondido) continue;
      const altura = corpo.regras ? corpo.regras.alturaDoNumero : ALTURA_DO_CHEFE_NA_FRENTE;
      if (corpoTapaOJogador(camera, posicao, corpo.x, corpo.z, corpo.modelo.position.y, corpo.raio || 0.5, altura)) return true;
    }
    return false;
  }

  function darGolpeDoBichoJogado(alvo) {
    if (tempoDesmaiado >= 0) return;
    tremerCamera(0.2);
    if (alvo.ehChefe) {
      estourarTodosOsTiros(alvo);
      acertarChefeComBicho(alvo, medirForcaAMais());
      return;
    }
    if (alvo.ehTentaculo) {
      estourarTodosOsTiros(alvo);
      alvo.receberBichoJogado(medirForcaAMais());
      return;
    }
    if (alvo.podeSerAcertado === false || mapa.mobsDoMapa.estaGuardado(alvo)) return;
    const posicao = jogador.modelo.position;
    const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) || 1;
    alvo.receberGolpe(1, (alvo.x - posicao.x) / distancia, (alvo.z - posicao.z) / distancia, 1, GOLPES_DO_BICHO_JOGADO_NO_MOB);
  }

  // As 3 frutas aparecem numa fileira na frente do jogador, do jeito que a câmera olha (assim
  // ficam sempre na tela), sem sair da ilha
  function mostrarFrutas() {
    const frutas = mapa.frutas;
    if (!frutas || tempoDesmaiado >= 0) return;
    const centro = mapa.lerCentroDaIlha();
    const posicao = jogador.modelo.position;
    let direcaoX = posicao.x - camera.position.x;
    let direcaoZ = posicao.z - camera.position.z;
    const tamanho = Math.hypot(direcaoX, direcaoZ);
    if (tamanho < 0.1) {
      direcaoX = 0;
      direcaoZ = -1;
    } else {
      direcaoX /= tamanho;
      direcaoZ /= tamanho;
    }
    let meioX = posicao.x + direcaoX * DISTANCIA_DAS_FRUTAS_ATE_O_JOGADOR;
    let meioZ = posicao.z + direcaoZ * DISTANCIA_DAS_FRUTAS_ATE_O_JOGADOR;
    const longeDoCentro = Math.hypot(meioX - centro.x, meioZ - centro.z);
    if (longeDoCentro > MAXIMO_DAS_FRUTAS_ATE_O_MEIO) {
      meioX = centro.x + ((meioX - centro.x) / longeDoCentro) * MAXIMO_DAS_FRUTAS_ATE_O_MEIO;
      meioZ = centro.z + ((meioZ - centro.z) / longeDoCentro) * MAXIMO_DAS_FRUTAS_ATE_O_MEIO;
    }
    frutas.mostrar(meioX, meioZ, direcaoX, direcaoZ);
    tocarFrutaEscolhida();
  }

  // Encostou numa fruta: o efeito vale até o fim da partida e a próxima ilha começa a subir
  function atualizarEscolhaDaFruta(segundos) {
    const escolhida = mapa.frutas.atualizar(segundos, jogador.modelo.position, camera);
    if (!escolhida) return;
    aplicarFruta(escolhida, combate);
    tocarFrutaEscolhida();
    etapaDaIlha = 'travessia';
    tempoParaAIlhaSubir = ESPERA_PARA_A_ILHA_SUBIR;
    mostrarObjetivo();
  }

  function atualizarOndas(segundos) {
    // Chão quente (versão 1.0.33): só na ilha vulcânica, durante a onda e o chefe
    const chaoEstaLigado = numeroDaIlha > 0 && mapa.estaNaIlhaVulcanica() && indiceDaOnda >= 0 && (etapaDaIlha === 'onda' || (etapaDaIlha === 'chefe' && !mapa.chefe.foiDerrotado));
    const jogadorEstaNoAr = estaNoAr(jogador.modelo.position) || estaEscalando(escalada);
    mapa.chaoQuente?.atualizar(segundos, jogador.modelo.position, jogadorEstaNoAr, chaoEstaLigado, etapaDaIlha === 'chefe', mapa.lerCentroDaIlha());
    // O mar ataca durante a onda (versão 1.0.50); na vulcânica, só com o chão frio
    if (mapa.projeteis) {
      const estaNaOnda = etapaDaIlha === 'onda' && indiceDaOnda >= 0 && tempoAteAProximaOnda < 0 && tempoDesmaiado < 0;
      ataqueDoMar.atualizar(segundos, mapa.projeteis, jogador.modelo.position, mapa.lerCentroDaIlha(), numeroDaIlha, estaNaOnda, !chaoEstaLigado || mapa.chaoQuente.lerFase() === 'frio');
    }
    if (tempoParaOChefe > 0) {
      tempoParaOChefe -= segundos;
      if (tempoParaOChefe <= 0) {
        tempoParaOChefe = -1;
        chamarChefe();
      }
    }
    const temPrisioneiro = gaiola.estaPendente() || raros.estaPendente(); // a partida espera ele sair, e a escolha do raro
    if (tempoParaAsFrutas > 0 && !temPrisioneiro) {
      tempoParaAsFrutas -= segundos;
      if (tempoParaAsFrutas <= 0) {
        tempoParaAsFrutas = -1;
        mostrarFrutas();
      }
    }
    if (etapaDaIlha === 'chefe' && mapa.chefe) atualizarLutaDoChefe(segundos);
    if (etapaDaIlha === 'frutas' && mapa.frutas) atualizarEscolhaDaFruta(segundos);
    // Versão 1.0.30 (bug: os nomes ficavam na tela depois de pegar a fruta): as frutas que estão
    // sumindo continuam animando até sumir de vez
    else if (mapa.frutas) mapa.frutas.atualizar(segundos, jogador.modelo.position, camera);
    // Só com a ilha anterior já no fundo: na do vendedor a espera é curta (versão 1.0.59)
    if (tempoParaAIlhaSubir > 0 && !temPrisioneiro && mapa.lerFase() === 'parada') {
      tempoParaAIlhaSubir -= segundos;
      if (tempoParaAIlhaSubir <= 0) {
        tempoParaAIlhaSubir = -1;
        mapa.fazerProximaIlhaSubir();
        tempoParaACenaDaIlha = ESPERA_DA_CENA_DA_ILHA;
      }
    }
    if (tempoParaACenaDaIlha > 0) {
      tempoParaACenaDaIlha -= segundos;
      if (tempoParaACenaDaIlha <= 0) {
        tempoParaACenaDaIlha = -1;
        apresentarIlhaNova();
      }
    }
    if (tempoAteAProximaOnda < 0) return;
    tempoAteAProximaOnda -= segundos;
    if (tempoAteAProximaOnda > 0) {
      botaoProximaOnda.hidden = false;
      return;
    }
    tempoAteAProximaOnda = -1;
    comecarProximaOnda();
  }

  // ---------- Mira automática (GDD 9.4; de volta na versão 1.0.65, mais de perto) ----------

  // O alvo ainda conta: vivo, visível, no mesmo andar e a até "alcance" metros da borda dele
  function podeMirarEm(alvo, alcance) {
    if (alvo.podeSerAcertado === false || alvo.capturado || (alvo.modelo && !alvo.modelo.visible)) return false;
    if (alvo.ehChefe && !combate.mobPego) return false; // de mãos vazias só os bichos importam: o tapa não tira vida dele
    const posicao = jogador.modelo.position;
    const alturaDoAlvo = alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z);
    if (Math.abs(alturaDoAlvo - posicao.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) return false;
    return Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) - (alvo.raio || 0) <= alcance;
  }

  // A cada quadro: mantém o alvo enquanto ele estiver perto; senão procura o mais perto
  function atualizarMiraAutomatica() {
    // Com um bicho na mão e o chefe tonto por perto, a mira é dele: tudo vale o dobro
    if (mapa.chefe?.estaLutando && mapa.chefe.tempoDeAbertura > 0 && podeMirarEm(mapa.chefe, ALCANCE_PARA_SOLTAR_A_MIRA)) {
      combate.alvoDaMira = mapa.chefe;
      return;
    }
    if (combate.alvoDaMira && podeMirarEm(combate.alvoDaMira, ALCANCE_PARA_SOLTAR_A_MIRA)) return;
    const posicao = jogador.modelo.position;
    combate.alvoDaMira = null;
    let menorDistancia = Infinity;
    for (const alvo of inimigosDaIlha) {
      if (!podeMirarEm(alvo, ALCANCE_DA_MIRA)) continue;
      const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) - (alvo.raio || 0);
      if (distancia >= menorDistancia) continue;
      menorDistancia = distancia;
      combate.alvoDaMira = alvo;
    }
  }

  // Cada golpe novo (tapa ou ataque com o bicho) toca a próxima nota da escala maior; parado um
  // tempo sem golpear, volta à primeira (versão 1.0.27, pedido do dono)
  function tocarEscadinhaDosGolpes(segundos) {
    const golpeNovo = combate.golpe && combate.golpe !== golpeDoSomAnterior;
    const tapaNovo = combate.tapa && !combate.tapa.ehPeito && combate.tapa !== tapaDoSomAnterior; // o peito tem o tambor
    golpeDoSomAnterior = combate.golpe;
    tapaDoSomAnterior = combate.tapa;
    if (!golpeNovo && !tapaNovo) {
      tempoSemGolpear += segundos;
      if (tempoSemGolpear >= TEMPO_PARA_A_ESCADINHA_VOLTAR) degrauDoGolpe = 0;
      return;
    }
    tempoSemGolpear = 0;
    tocarNotaDoGolpe(degrauDoGolpe);
    degrauDoGolpe += 1; // no topo da escala, fica na última nota (sons.js)
  }

  // Comemoração da captura (versão 1.0.10): o resto do jogo fica congelado; o macaquinho faz a
  // pose (parado), o mar continua mexendo e a câmera dá o zoom (comemoracaoDaCaptura.js)
  function atualizarCenaDaComemoracao(segundosDoQuadro) {
    animarNoAr(jogador, segundosDoQuadro, 0, combate);
    atualizarComemoracao(comemoracao, jogador, combate.mobPego?.mob, segundosDoQuadro);
    definirExpressao(jogador.juntas.rosto, estaComemorando(comemoracao) ? 'feliz' : 'normal');
    mapa.atualizarCenario?.(jogador.modelo.position, segundosDoQuadro, camera);
    enquadrarComemoracao(camera, jogador.modelo.position, medirAproximacao(comemoracao), segundosDoQuadro);
    ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
    atualizarParticulas(segundosDoQuadro);
  }

  // Apresentação do inimigo novo (versão 1.0.18; mais dramática na 1.0.19): o
  // jogo congela; faixas de cinema, câmera baixa girando, o bicho pula e cai com tudo, o nome bate
  // na tela, e a câmera volta (apresentacaoDoMob.js)
  function atualizarCenaDaApresentacao(segundosDoQuadro) {
    const centro = apresentacao.centro;
    animarNoAr(jogador, segundosDoQuadro, 0, combate);
    if (cenaDaApresentacao !== 'ilha') pedirLuz(centro.x, centro.z, LUZ_DA_APRESENTACAO); // no Abismo, quem se apresenta aparece
    const resultado = atualizarApresentacao(apresentacao, segundosDoQuadro);
    // O chefe (versão 1.0.28): a cena mexe no modelo; ele só provoca e ri (a pose)
    if (cenaDaApresentacao === 'chefe' && mapa.chefe) animarChefeNaCena(mapa.chefe, segundosDoQuadro);
    const acabou = resultado === APRESENTACAO_ACABOU;
    if (resultado === APRESENTACAO_SAIU_DO_MAR) {
      // O bicho rompeu a água (versão 1.0.20)
      const pulo = apresentacao.puloDoMar;
      espirrosDeAgua.emitir(pulo.x, NIVEL_DO_MAR, pulo.z, cenaDaApresentacao === 'chefe' ? 2.2 : ESPIRRO_AO_SAIR);
      tocarSplash(cenaDaApresentacao === 'chefe');
    }
    if (resultado === APRESENTACAO_IMPACTO) {
      textoDaApresentacao.classList.add('impacto');
      tocarImpactoDaApresentacao();
      if (cenaDaApresentacao === 'ilha') {
        // A ilha rompe o mar: uma roda de espirros grandes em volta dela
        tremerCamera(0.25);
        for (let i = 0; i < ESPIRROS_NO_IMPACTO_DA_ILHA; i++) espirrarNaCostaDaIlha(centro, (i / ESPIRROS_NO_IMPACTO_DA_ILHA) * Math.PI * 2, 1.5);
        tocarSplash(true);
      } else {
        // O bicho caiu: tremor, poeira, onda no chão, "BUM" e o nome
        const pousoX = apresentacao.modelo ? apresentacao.xOriginal : centro.x;
        const pousoZ = apresentacao.modelo ? apresentacao.zOriginal : centro.z;
        const chao = obterAlturaDoChao(pousoX, pousoZ);
        tremerCamera(cenaDaApresentacao === 'chefe' ? 0.5 : 0.35);
        ondasDeImpacto.emitir(pousoX, chao, pousoZ);
        nuvensDeFumaca.emitir(pousoX, chao, pousoZ, apresentacao.tamanho > 1 ? 1.6 : 1);
        if (cenaDaApresentacao === 'chefe') tocarRisadaDoChefe(); // ela provoca rindo
      }
    }
    // Duas ilhas (versão 1.0.49): a câmera desliza da esquerda para a direita, e bate o outro nome
    if (cenaDaApresentacao === 'ilha' && !acabou && apresentacao.tempo > IMPACTO_DA_CENA_DA_ILHA + TEMPO_NA_PRIMEIRA_ILHA && temEscolhaDeIlha()) {
      const segunda = mapa.lerProximasIlhas()[1];
      centro.x += (segunda.x - centro.x) * (1 - Math.exp(-5 * segundosDoQuadro));
      centro.z += (segunda.z - centro.z) * (1 - Math.exp(-5 * segundosDoQuadro));
      if (!jaMostrouASegundaIlha) {
        jaMostrouASegundaIlha = true;
        mostrarTextoDaApresentacao('À DIREITA', NOMES_DAS_ILHAS[segunda.tipo]);
        textoDaApresentacao.classList.add('impacto');
      }
    }
    // Cena da ilha: a água espirra o tempo todo na costa enquanto ela sobe
    if (cenaDaApresentacao === 'ilha' && !acabou) {
      tempoAteOProximoEspirro -= segundosDoQuadro;
      if (tempoAteOProximoEspirro <= 0) {
        tempoAteOProximoEspirro = INTERVALO_DOS_ESPIRROS_DA_ILHA;
        espirrarNaCostaDaIlha(centro, Math.random() * Math.PI * 2, 0.8 + Math.random() * 0.5);
      }
    }
    if (estaSaindoDaApresentacao(apresentacao)) textoDaApresentacao.classList.add('saindo');
    mapa.atualizarCenario?.(jogador.modelo.position, segundosDoQuadro, camera);
    enquadrarApresentacao(
      camera, jogador.modelo.position, centro.x, centro.y, centro.z, acabou ? 0 : medirFocoNoAlvo(apresentacao),
      medirGiroDaCamera(apresentacao), medirAproximacaoDaCamera(apresentacao), apresentacao.tamanho, segundosDoQuadro,
    );
    ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
    atualizarParticulas(segundosDoQuadro);
    if (acabou) {
      esconderTextoDaApresentacao();
      if (cenaDaApresentacao === 'chefe') soltarChefeDaApresentacao();
    }
  }

  // Começa a cena: o texto (título pequeno e nome, que só aparece no impacto), faixas e som
  function mostrarTextoDaApresentacao(titulo, nome) {
    tituloNaApresentacao.textContent = titulo;
    nomeNaApresentacao.textContent = nome;
    textoDaApresentacao.classList.remove('impacto', 'saindo');
    textoDaApresentacao.hidden = false;
    void textoDaApresentacao.offsetWidth; // recomeça as animações do CSS
    document.body.classList.add('emApresentacao');
    tocarSuspenseDaApresentacao();
  }
  function esconderTextoDaApresentacao() {
    textoDaApresentacao.hidden = true;
    textoDaApresentacao.classList.remove('impacto', 'saindo');
    document.body.classList.remove('emApresentacao');
  }

  // Bolhas do cavalo-marinho (versão 1.0.20). A do bicho da mão sai do focinho para o inimigo.
  function soprarBolhaDoJogador(x, z, direcaoX, direcaoZ, dano) {
    if (!mapa.bolhas?.soprar(x, z, direcaoX, direcaoZ, true, dano)) return false;
    tocarBolhaSoprada();
    return true;
  }
  // Preso numa bolha: flutua um pouco acima do chão, parado (a física não o puxa para baixo);
  // quando ela estoura, cai sozinho
  function segurarJogadorNaBolha(segundos) {
    if (!mapa.bolhas?.jogadorEstaPreso()) return;
    const posicao = jogador.modelo.position;
    const alturaDesejada = obterAlturaDoChao(posicao.x, posicao.z, posicao.y) + ALTURA_DO_JOGADOR_PRESO;
    posicao.y += (alturaDesejada - posicao.y) * (1 - Math.exp(-5 * segundos));
    prenderNaPosicao(posicao);
  }
  function ligarBolhasDoMapa(novoMapa) {
    const bolhas = novoMapa.bolhas;
    if (!bolhas) return;
    bolhas.efeitos.aoEstourar = (x, y, z) => {
      tocarBolhaEstourando();
      espirrosDeAgua.emitir(x, y, z, 0.35);
    };
    // A bolha prende o jogador (decisão do dono): sem andar nem atacar até ela estourar sozinha
    bolhas.efeitos.aoPrenderOJogador = (duracao) => {
      if (estaEscalando(escalada)) soltarEscalada(escalada, jogador);
      combate.tempoAtordoado = Math.max(combate.tempoAtordoado, duracao);
      combate.golpe = null;
      tocarBolhaSoprada();
    };
    // A bolha do bicho da mão encostou num inimigo: acerta (o bicho gasta um golpe pelo aoLevarGolpe)
    bolhas.efeitos.aoAcertarInimigo = (alvo, direcaoX, direcaoZ, dano) => {
      alvo.receberGolpe(dano, direcaoX, direcaoZ, 1);
    };
  }

  // Um espirro d'água na costa da ilha que sobe, no ângulo dado (cena da ilha)
  function espirrarNaCostaDaIlha(centro, angulo, tamanho) {
    const raio = RAIO_DA_ILHA + 0.5 + Math.random() * 1.5;
    espirrosDeAgua.emitir(centro.x + Math.sin(angulo) * raio, NIVEL_DO_MAR, centro.z + Math.cos(angulo) * raio, tamanho);
  }

  // O tipo novo da onda: começa a apresentação. Versão 1.0.20 (pedido do dono: "mostre eles
  // saindo do mar também"): começa ainda debaixo d'água, e a cena mostra o pulo do mar até o
  // pouso (o mob já fica no pouso; a cena só mexe no modelo). Se ele já caiu, é a cena antiga.
  function tentarComecarApresentacao() {
    const mob = mobsParaApresentar[0];
    if (!mob || tempoDesmaiado >= 0 || estaComemorando(comemoracao) || estaApresentando(apresentacao)) return;
    if (mapa.mobsDoMapa.estaGuardado(mob) || mob.capturado || mob.vida <= 0) {
      mobsParaApresentar.shift(); // sumiu antes de cair (não deveria acontecer)
      return;
    }
    const vemDoMar = mapa.mobsDoMapa.terminarPuloDoMar(mob, pontoDoPuloDaApresentacao);
    if (!vemDoMar && (mob.saltoGuiado || !mob.podeSerAcertado || !mob.modelo.visible)) return;
    mobsParaApresentar.shift();
    marcarComoApresentado(mob.idDoTipo);
    const posicao = mob.modelo.position;
    cenaDaApresentacao = 'mob';
    comecarApresentacao(apresentacao, mob.modelo, mob.escala, posicao.x, posicao.y, posicao.z, 1, vemDoMar ? pontoDoPuloDaApresentacao : null);
    mostrarTextoDaApresentacao('NOVO INIMIGO!', NOMES_DOS_MOBS[mob.idDoTipo] || '');
  }

  // Ilha nova subindo do mar (versão 1.0.20, pedido do dono: "faça uma cutscene pequena para as
  // ilhas aparecendo também"): o jogo congela, mas a ilha continua subindo (atualizarCenario), a
  // câmera vai de longe até ela, a água espirra na costa e "ILHA N" bate na tela
  function apresentarIlhaNova() {
    if (tempoDesmaiado >= 0 || estaComemorando(comemoracao) || estaApresentando(apresentacao)) return;
    const [centro] = mapa.lerProximasIlhas?.() || [];
    if (!centro) return;
    const temDuas = temEscolhaDeIlha();
    jaMostrouASegundaIlha = false;
    cenaDaApresentacao = 'ilha';
    tempoAteOProximoEspirro = 0;
    comecarApresentacao(apresentacao, null, 1, centro.x, 0, centro.z, TAMANHO_DA_ILHA_NA_APRESENTACAO, null, IMPACTO_DA_CENA_DA_ILHA);
    if (temDuas) {
      apresentacao.comecoDaSaida += TEMPO_A_MAIS_COM_DUAS_ILHAS;
      apresentacao.duracao += TEMPO_A_MAIS_COM_DUAS_ILHAS;
    }
    const nome = centro.ehFinal ? '' : NOMES_DAS_ILHAS[centro.tipo]; // a final não tem nome
    mostrarTextoDaApresentacao(temDuas ? 'À ESQUERDA' : nome ? 'ILHA ' + (numeroDaIlha + 1) : 'TERRA À VISTA!', nome || 'ILHA ' + (numeroDaIlha + 1));
  }

  // Corta a apresentação (fim da partida, desmaio, tela de início)
  function cortarApresentacao() {
    pararApresentacao(apresentacao);
    mobsParaApresentar.length = 0;
    esconderTextoDaApresentacao();
    // O chefe estava sendo apresentado: volta a ser controlado pela luta
    if (cenaDaApresentacao === 'chefe' && mapa?.chefe) mapa.chefe.controladoPorFora = false;
  }

  // Expressão do macaquinho no jogo (versão 1.0.11, pedido do dono): tonto desmaiado ou
  // atordoado, dor quando apanha (sendo empurrado), bravo atacando; feliz na comemoração da
  // captura (atualizarCenaDaComemoracao). definirExpressao só troca o desenho quando muda.
  function atualizarExpressaoDoJogador() {
    let expressao = 'normal';
    if (tempoDesmaiado >= 0) expressao = 'tonto';
    else if (combate.empurrao && !combate.empurrao.ehPulo) expressao = 'dor';
    else if (combate.tempoAtordoado > 0) expressao = 'tonto';
    else if (combate.tapa || combate.golpe || combate.ataqueAereo || combate.mobPego?.acao || combate.preparoDoArremesso) expressao = 'bravo';
    definirExpressao(jogador.juntas.rosto, expressao);
  }

  // 3 estrelinhas: perde o controle e cai.
  function comecarDesmaio() {
    // Versão 1.0.8: a música some e toca o som do desmaio
    pararMusica();
    pararComemoracao(comemoracao, jogador, combate.mobPego?.mob);
    cortarApresentacao();
    tocarDesmaio();
    const chefeDaDerrota = mapa.chefe?.estaLutando ? mapa.chefe.ficha.nome : null;
    if (chefeDaDerrota) registrarDerrotaParaOChefe(chefeDaDerrota);
    receberBilhete({ quando: 'derrota', chefe: chefeDaDerrota }); // versão 1.0.43
    papagaio.esconder();
    gaiola.esconder(); // volta na próxima vitória
    raros.esconder();
    duplas.zerar();
    soltarEscalada(escalada, jogador);
    tempoDesmaiado = 0;
    botaoProximaOnda.hidden = true;
    tempoParaOChefe = -1;
    tempoParaAsFrutas = -1;
    combate.golpe = null;
    combate.temToqueGuardado = false;
    comecarVooParaOMar();
    combate.empurrao = null;
    combate.ataqueAereo = null;
    combate.preparoDoArremesso = null;
    combate.estaEmModoDeAtaque = false;
    pararPoseNoAr(jogador);
    jogador.modelo.visible = true;
  }

  // Agarrado, o dedo saiu da tela (versão 1.0.32, pedido do dono): pula para longe da parede.
  // O empurrão leva o corpo para trás enquanto ele sobe e cai (combate.js)
  function pularDaParedeAgora() {
    if (!pularDaParede(escalada, jogador, direcaoDoPuloDaParede)) return;
    combate.empurrao = {
      direcaoX: direcaoDoPuloDaParede.x, direcaoZ: direcaoDoPuloDaParede.z, tempo: 0,
      distancia: DISTANCIA_DO_PULO_DA_PAREDE, duracao: DURACAO_DO_PULO_DA_PAREDE, ehPulo: true,
    };
  }

  // Versão 1.0.12: guarda de onde o personagem sai e onde cai no mar. Vai na direção do
  // último golpe (o empurrão); sem ele, para fora a partir do meio da ilha.
  function comecarVooParaOMar() {
    const posicao = jogador.modelo.position;
    vooParaOMar.deX = posicao.x;
    vooParaOMar.deY = posicao.y;
    vooParaOMar.deZ = posicao.z;
    let direcaoX = combate.empurrao?.direcaoX ?? 0;
    let direcaoZ = combate.empurrao?.direcaoZ ?? 0;
    if (Math.hypot(direcaoX, direcaoZ) < 0.01) {
      mapa.acharPontoNoMar(posicao.x, posicao.z, 0, vooParaOMar.ponto);
      direcaoX = vooParaOMar.ponto.x - posicao.x;
      direcaoZ = vooParaOMar.ponto.z - posicao.z;
    }
    const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
    direcaoX /= tamanho;
    direcaoZ /= tamanho;
    mapa.acharPontoNoMar(posicao.x + direcaoX * DISTANCIA_PARA_MIRAR_O_VOO, posicao.z + direcaoZ * DISTANCIA_PARA_MIRAR_O_VOO,
      DISTANCIA_DO_VOO_PARA_O_MAR, vooParaOMar.ponto);
    // De costas para o mar: o voo é uma cambalhota para trás
    jogador.anguloDoCorpo = Math.atan2(posicao.x - vooParaOMar.ponto.x, posicao.z - vooParaOMar.ponto.z);
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    jogador.modelo.rotation.order = 'YXZ'; // o giro em x fica no eixo dos ombros do personagem
    vooParaOMar.caiu = false;
  }

  // Voo em arco (parábola) girando até o mar, espirro de água, depois a tela escurece
  function atualizarDesmaio(segundosDoQuadro) {
    const tempoAntes = tempoDesmaiado;
    tempoDesmaiado += segundosDoQuadro;
    const progresso = Math.min(tempoDesmaiado / DURACAO_DO_VOO_PARA_O_MAR, 1);
    if (!vooParaOMar.caiu) {
      const ponto = vooParaOMar.ponto;
      const alturaDoTopo = Math.max(vooParaOMar.deY, ponto.y) + ALTURA_DO_VOO_PARA_O_MAR;
      const subida = alturaDoTopo - vooParaOMar.deY;
      const descida = alturaDoTopo - ponto.y;
      // Parábola que passa pelo topo: o momento do topo sai da proporção entre subida e descida
      const momentoDoTopo = Math.sqrt(subida) / (Math.sqrt(subida) + Math.sqrt(descida));
      const distanciaDoTopo = progresso < momentoDoTopo ? (momentoDoTopo - progresso) / momentoDoTopo : (progresso - momentoDoTopo) / (1 - momentoDoTopo);
      const alturaDeChegada = progresso < momentoDoTopo ? subida : descida;
      jogador.modelo.position.set(
        vooParaOMar.deX + (ponto.x - vooParaOMar.deX) * progresso,
        alturaDoTopo - alturaDeChegada * distanciaDoTopo * distanciaDoTopo,
        vooParaOMar.deZ + (ponto.z - vooParaOMar.deZ) * progresso);
      jogador.modelo.rotation.x = -progresso * VOLTAS_NO_VOO * Math.PI * 2;
      if (progresso >= 1) {
        vooParaOMar.caiu = true;
        espirrosDeAgua.emitir(ponto.x, NIVEL_DO_MAR, ponto.z, ESPIRRO_DO_MACAQUINHO);
        tocarSplash(true); // o macaquinho caindo: splash mais forte (versão 1.0.14)
        jogador.modelo.visible = false; // afundou
      }
    }
    if (tempoAntes < MOMENTO_DE_ESCURECER && tempoDesmaiado >= MOMENTO_DE_ESCURECER) escurecerTela('VOCÊ PERDEU'); // versão 1.0.15 (pedido do dono; antes "DESMAIOU...")
    if (tempoAntes < MOMENTO_DE_RECOMECAR && tempoDesmaiado >= MOMENTO_DE_RECOMECAR) {
      aoRecomecar({ desmaiou: true, vaiParaOsTestes: salaDeTestes.estaLigada });
      return true; // a fase recomeçou
    }
    return false;
  }


  // Sangue (versão 0.20.31, decisão do dono): sai na direção em que a lâmina estava passando
  // (paralelo ao corte), na altura da lâmina, do lado do alvo virado para o jogador.
  // No mergulho (ou sem rastro), sai do jogador para fora.
  function espirrarSangue(alvo, alturaDoAlvo) {
    const posicaoDoJogador = jogador.modelo.position;
    const alturaDoChao = alvo.modelo ? alvo.modelo.position.y : obterAlturaDoChao(alvo.x, alvo.z, posicaoDoJogador.y);
    const temCorte = !combate.ataqueAereo && lerCorteDaArma(rastrosDaArma, direcaoDoCorte, pontaDaLamina);
    if (!temCorte) {
      direcaoDoCorte.set(alvo.x - posicaoDoJogador.x, 0.3, alvo.z - posicaoDoJogador.z);
      pontaDaLamina.set(alvo.x, alturaDoChao + alturaDoAlvo * 0.45, alvo.z);
    }
    const alturaDoSangue = Math.min(alturaDoChao + alturaDoAlvo * 0.8, Math.max(alturaDoChao + 0.3, pontaDaLamina.y));
    // Um pouco para fora do alvo, na direção do jogador (aparece na superfície, não dentro)
    const x = alvo.x + (posicaoDoJogador.x - alvo.x) * FRACAO_DO_SANGUE_PARA_FORA;
    const z = alvo.z + (posicaoDoJogador.z - alvo.z) * FRACAO_DO_SANGUE_PARA_FORA;
    sangue.espirrar(x, alturaDoSangue, z, direcaoDoCorte);
  }

  // Barra de vida na tela (versão 1.0.22, pedido do dono: "a barra vai diminuindo de comprimento
  // até sumir quando zero"): o vermelho encolhe dos dois lados para o meio (CSS faz o suave). Só
  // mexe no estilo quando o valor muda.
  function mostrarBarraDeVida(fracao) {
    if (fracao === fracaoDaVidaMostrada) return;
    barraDeVida.classList.toggle('curando', fracao > fracaoDaVidaMostrada);
    barraDeVida.classList.toggle('vazia', fracao <= 0);
    preenchimentoDaVida.style.transform = 'scaleX(' + fracao + ')';
    rastroDaVida.style.transform = 'scaleX(' + fracao + ')';
    fracaoDaVidaMostrada = fracao;
  }

  // Partículas de todos (a cada quadro)
  function atualizarParticulas(segundos) {
    ondasDeImpacto.atualizar(segundos);
    tempoAteOProximoPop -= segundos;
    estouroDosTiros.atualizar(segundos);
    nuvensDeFumaca.atualizar(segundos);
    bolasDeFogo.atualizar(segundos);
    espirrosDeAgua.atualizar(segundos);
    numerosDeDano.atualizar(segundos, camera);
    raios.atualizar(segundos);
    brilharORaro(segundos);
    iconeDoPoder.atualizar(combate, tempoDesmaiado < 0, duplas.lerDupla());
    // Vida do jogador na barra. Desde a versão 1.0.24 ela não volta sozinha: só com bananas.
    mostrarBarraDeVida(tempoDesmaiado < 0 ? combate.vida / combate.vidaMaxima : 0);
    const tamanhoDaBarra = medirTamanhoDaBarra(combate); // a melhoria Mais vida alonga a barra
    if (tamanhoDaBarra !== tamanhoDaBarraMostrado) {
      tamanhoDaBarraMostrado = tamanhoDaBarra;
      barraDeVida.style.setProperty('--tamanhoDaBarra', tamanhoDaBarra);
    }
    // O que ele tem guardado: vida extra, cacho e concha (versão 1.0.59). Só mexe na página quando muda
    const guardados = (combate.temVidaExtra ? 1 : 0) + (combate.temCachoGuardado ? 2 : 0) + (combate.temConchaEscudo ? 4 : 0);
    if (guardados !== guardadosNaTela) {
      guardadosNaTela = guardados;
      sinalDaVidaExtra.hidden = guardados === 0;
      sinalDaVidaExtra.textContent = [combate.temVidaExtra && '♥ +1', combate.temCachoGuardado && '🍌', combate.temConchaEscudo && '🐚'].filter(Boolean).join('  ');
    }
    // Versão 1.0.32 (pedido do dono): no hub (e na tela inicial, que é o hub) não aparece a
    // barra de vida. Só mexe na página quando muda
    const estaNoHubAgora = Boolean(mapa?.estaNoHub?.());
    if (estaNoHubAgora !== hudEscondidoNoHub) {
      hudEscondidoNoHub = estaNoHubAgora;
      document.body.classList.toggle('noHub', estaNoHubAgora);
    }
    // Atordoado ou imobilizado (versão 1.0.16, pedido do dono): as 3 estrelinhas ficam na cabeça.
    // Desde a versão 1.0.22 os golpes levados ficam só na barra de vida.
    const estaTonto = combate.tempoAtordoado > 0 || combate.tempoImobilizado > 0;
    estrelinhasDoJogador.atualizar(segundos, tempoDesmaiado < 0 && estaTonto ? ESTRELAS_DO_JOGADOR_TONTO : 0, tempoDesmaiado < 0);
    sangue.atualizar(segundos);
  }

  function prepararEfeitosDeImpacto() {
    // Acerto: só o tremor da câmera (as marcas de corte, furo, "POW!" e "BUM!" saíram na
    // versão 0.20.21, decisão do dono; a pausa de impacto o combate já liga sozinho)
    combate.aoImpactar = ({ tremor }) => tremerCamera(tremor);
    // Ataque aéreo bateu no chão: onda de poeira
    combate.aoPousarDoMergulho = ({ x, y, z }) => ondasDeImpacto.emitir(x, y, z);
  }

  // ---------- Encontro com a macaquinha (versão 1.0.26, pedido do dono; GDD 9.0.24) ----------

  // Chegou na ilha final: o jogo para (mobs e bolhas somem), some o HUD e ele anda sozinho
  // até ficar de frente para ela
  function comecarEncontro() {
    // Qual das cenas (versão 1.0.43, etapa R9). Conta já aqui: fechar o jogo no meio não perde a chegada
    encontro.cena = lerCenaDaVez();
    registrarChegada();
    receberBilhete({ quando: 'chegada', numero: contarChegadas() });
    registrarTempoDaChegada(segundosDaPartida); // o marco dos 10 minutos (versão 1.0.46)
    mapa.cena.add(cenas.palco);
    cenas.preparar(encontro.cena);
    encontro.fase = 'andando';
    encontro.tempo = 0;
    if (estaEscalando(escalada)) soltarEscalada(escalada, jogador);
    cancelarTapa(combate, jogador);
    cancelarPreparoDoArremesso(combate);
    terminarDeVestir(combate, jogador, avisosDaRoupa);
    cortarApresentacao();
    tempoParaACenaDaIlha = -1;
    tempoAteAProximaOnda = -1;
    mapa.mobsDoMapa.guardarTodos(true); // o bicho da mão vai junto
    mapa.bolhas?.soltarTodas();
    mapa.chefes?.forEach(esconderChefe);
    mapa.chaoQuente?.apagar();
    mapa.projeteis?.limpar();
    mapa.frutas?.esconder();
    barraDoChefe.esconder();
    pararPoseNoAr(jogador);
    jogador.modelo.visible = true;
    jogador.modelo.position.y = obterAlturaDoChao(jogador.modelo.position.x, jogador.modelo.position.z, 0);
    hud.hidden = true;
    barraDoMenu.esconder();
    definirJoystickHabilitado(false);
    botaoProximaOnda.hidden = true;
  }

  function esconderCena() {
    cenas.terminar();
    avisoDaCena.hidden = true;
    creditos.hidden = true;
  }

  // Dos dois lados do casal, o que deixa a câmera mais longe dos sólidos (para nada tapar o beijo)
  function escolherLadoDaCamera(anguloDoCasal, posicao, lugarDela) {
    const centroX = (posicao.x + lugarDela.x) / 2;
    const centroZ = (posicao.z + lugarDela.z) / 2;
    let melhorGiro = anguloDoCasal + Math.PI / 2;
    let maiorFolga = -Infinity;
    for (const lado of [1, -1]) {
      const giro = anguloDoCasal + (lado * Math.PI) / 2;
      const cameraX = centroX + Math.sin(giro) * DISTANCIA_DA_CAMERA_NO_BEIJO;
      const cameraZ = centroZ + Math.cos(giro) * DISTANCIA_DA_CAMERA_NO_BEIJO;
      let folga = Infinity;
      for (const solido of mapa.arena.solidos) {
        folga = Math.min(folga, Math.hypot(solido.x - cameraX, solido.z - cameraZ) - solido.raio);
      }
      if (Math.cos(giro) > 0) folga += 0.5; // empate: prefere o sul (a luz de sempre)
      if (folga > maiorFolga) {
        maiorFolga = folga;
        melhorGiro = giro;
      }
    }
    return melhorGiro;
  }

  // Tempo da partida em "m:ss" (ou "h:mm:ss")
  function escreverTempo(segundos) {
    const total = Math.floor(segundos);
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const resto = String(total % 60).padStart(2, '0');
    return horas > 0 ? horas + ':' + String(minutos).padStart(2, '0') + ':' + resto : minutos + ':' + resto;
  }

  function atualizarEncontro(segundosDoQuadro) {
    encontro.tempo += segundosDoQuadro;
    const posicao = jogador.modelo.position;
    const macaquinha = mapa.macaquinha;
    mapa.atualizarCenario(posicao, segundosDoQuadro, camera); // a ilha antiga afundando
    mapa.lerLugarDaMacaquinha(lugarDaMacaquinha);
    // Antes da cena, ela fica sempre de frente para ele
    if (encontro.fase === 'andando' || encontro.fase === 'beijo') macaquinha.modelo.rotation.y = Math.atan2(posicao.x - lugarDaMacaquinha.x, posicao.z - lugarDaMacaquinha.z);
    if (encontro.fase === 'andando') {
      // O lugar do beijo: DISTANCIA_DO_BEIJO na frente dela, do lado de onde ele vem
      // (no piquenique, sempre do outro lado da toalha: ao sul dela)
      const deLaX = temPiquenique(encontro.cena) ? 0 : posicao.x - lugarDaMacaquinha.x;
      const deLaZ = temPiquenique(encontro.cena) ? 1 : posicao.z - lugarDaMacaquinha.z;
      const distanciaDaCena = lerDistanciaDaCena(encontro.cena);
      const distanciaDela = Math.hypot(deLaX, deLaZ) || 1;
      const faltaX = lugarDaMacaquinha.x + (deLaX / distanciaDela) * distanciaDaCena - posicao.x;
      const faltaZ = lugarDaMacaquinha.z + (deLaZ / distanciaDela) * distanciaDaCena - posicao.z;
      const falta = Math.hypot(faltaX, faltaZ);
      if (falta > 0.06 && encontro.tempo < TEMPO_MAXIMO_ANDANDO_ATE_ELA) {
        controleDoEncontro.direcaoX = faltaX / falta;
        controleDoEncontro.direcaoY = faltaZ / falta;
        const velocidade = VELOCIDADE_ANDANDO_ATE_ELA * Math.min(1, Math.max(0.3, falta * 2));
        moverJogador(jogador, controleDoEncontro, segundosDoQuadro, mapa.limite, mapa.obstaculos, velocidade, lugarDaMacaquinha);
        enquadrarJogador(camera, posicao, segundosDoQuadro);
      } else {
        encontro.fase = 'beijo';
        encontro.tempo = 0;
        jogador.anguloDoCorpo = Math.atan2(lugarDaMacaquinha.x - posicao.x, lugarDaMacaquinha.z - posicao.z);
        jogador.modelo.rotation.y = jogador.anguloDoCorpo;
        // A câmera vê os dois de lado: do lado com mais espaço (longe das pedras e coqueiros)
        encontro.giroDaCamera = escolherLadoDaCamera(jogador.anguloDoCorpo, posicao, lugarDaMacaquinha);
        avisoDePular.hidden = false;
        // Só a 1ª chegada começa pelo beijo
        if (encontro.cena !== 1) comecarCena();
      }
    }
    if (encontro.fase === 'andando') {
      coracoes.atualizar(segundosDoQuadro, camera);
      return;
    }
    // A cena segue viva atrás dos créditos e da tela do fim
    if (encontro.fase !== 'beijo') {
      const acabou = cenas.atualizar(segundosDoQuadro);
      if (encontro.fase === 'cena' && acabou) acabarCena();
      if (encontro.fase === 'creditos' && encontro.tempo >= DURACAO_DOS_CREDITOS) mostrarFim();
      tempoDoAvisoDaCena -= segundosDoQuadro;
      if (tempoDoAvisoDaCena <= 0) avisoDaCena.hidden = true;
      coracoes.atualizar(segundosDoQuadro, camera);
      espirrosDeAgua.atualizar(segundosDoQuadro);
      nuvensDeFumaca.atualizar(segundosDoQuadro);
      ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
      if (encontro.fase === 'voltando' && encontro.tempo >= TEMPO_ESCURECENDO_AO_VOLTAR) {
        encontro.fase = null;
        cenas.terminar();
        aoRecomecar({ pularCamera: true }); // a partida acabou: volta ao hub, na tela de início
      }
      return;
    }
    // Beijo: parados respirando; os dois se inclinam até os focinhos se encostarem
    moverJogador(jogador, JOYSTICK_PARADO, segundosDoQuadro, mapa.limite, mapa.obstaculos, 1, null);
    jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    meioDoCasal.set((posicao.x + lugarDaMacaquinha.x) / 2, posicao.y, (posicao.z + lugarDaMacaquinha.z) / 2);
    let inclinacao = 0;
    if (encontro.fase === 'beijo') {
      const tempoAntes = encontro.tempo - segundosDoQuadro;
      const descendo = Math.min(1, encontro.tempo / MOMENTO_DO_BEIJO);
      const subindo = Math.min(1, Math.max(0, (DURACAO_DO_BEIJO - encontro.tempo) / 0.5));
      inclinacao = Math.min(descendo, subindo);
      inclinacao = inclinacao * inclinacao * (3 - 2 * inclinacao);
      const expressao = inclinacao > 0.6 ? 'olhosFechados' : 'feliz';
      definirExpressao(jogador.juntas.rosto, expressao);
      definirExpressao(macaquinha.juntas.rosto, expressao);
      if (tempoAntes < MOMENTO_DO_BEIJO && encontro.tempo >= MOMENTO_DO_BEIJO) {
        tocarBeijo();
        coracoes.soltar(meioDoCasal.x, meioDoCasal.y + 1.1, meioDoCasal.z, 4);
      }
      if (encontro.tempo >= DURACAO_DO_BEIJO) {
        comecarCena();
        return;
      }
    }
    jogador.modelo.rotation.x = INCLINACAO_DO_BEIJO * inclinacao;
    macaquinha.modelo.rotation.x = INCLINACAO_DO_BEIJO * inclinacao;
    coracoes.atualizar(segundosDoQuadro, camera);
    // A câmera chega perto, de lado
    enquadrarCasal(camera, meioDoCasal, encontro.giroDaCamera, segundosDoQuadro);
    ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
  }

  // As cenas de chegada (versão 1.0.43, etapa R9; cenasDeChegada.js). Depois do final vêm os créditos;
  // no fim de todas, a tela que comemora e leva para casa
  function comecarCena() {
    encontro.fase = 'cena';
    encontro.tempo = 0;
    const posicao = jogador.modelo.position;
    meioDoCasal.set((posicao.x + lugarDaMacaquinha.x) / 2, lugarDaMacaquinha.y, (posicao.z + lugarDaMacaquinha.z) / 2);
    cenas.comecar(encontro.cena, {
      jogador, macaquinha: mapa.macaquinha, camera, meio: meioDoCasal, giroDaCamera: encontro.giroDaCamera, anguloDoCasal: jogador.anguloDoCorpo,
    });
  }
  function avisarNaCena(texto) {
    avisoDaCena.hidden = true;
    void avisoDaCena.offsetWidth; // recomeça a animação da entrada
    avisoDaCena.textContent = texto;
    avisoDaCena.hidden = false;
    tempoDoAvisoDaCena = 0.9;
  }
  function acabarCena() {
    avisoDaCena.hidden = true;
    if (encontro.cena !== CENA_DO_FINAL) {
      mostrarFim();
      return;
    }
    encontro.fase = 'creditos';
    encontro.tempo = 0;
    creditos.hidden = false;
  }
  function mostrarFim() {
    encontro.fase = 'fim';
    encontro.tempo = 0;
    avisoDePular.hidden = true;
    creditos.hidden = true;
    const ehOFinal = encontro.cena === CENA_DO_FINAL;
    tituloDoFim.textContent = ehOFinal ? 'Final verdadeiro!' : encontro.cena > CENA_DO_FINAL ? 'Que piquenique bom!' : 'Você encontrou a macaquinha!';
    contagemDeChegadas.textContent = ehOFinal ? 'Agora ela vai morar com você.'
      : encontro.cena > CENA_DO_FINAL ? 'Chegadas: ' + contarChegadas()
      : encontro.cena + ' de ' + CHEGADAS_ATE_O_FINAL;
    tempoDoFim.textContent = escreverTempo(segundosDaPartida);
    perolasDoFim.textContent = String(contarPerolasLivres());
    telaDoFim.hidden = false;
  }
  // Um toque pula o beijo e a cena, ou os créditos
  function pularCenaDoEncontro() {
    if (encontro.tempo < TEMPO_PARA_PODER_PULAR) return;
    if (encontro.fase === 'creditos') {
      mostrarFim();
      return;
    }
    if (encontro.fase !== 'beijo' && encontro.fase !== 'cena') return;
    if (encontro.fase === 'beijo') comecarCena();
    cenas.pular();
    acabarCena();
  }

  // ---------- Tela de início (versão 1.0.3, decisão do dono) ----------

  // Câmera perto do macaquinho, de frente para ele; sem HUD, joystick nem menu. As ondas
  // esperam o toque (atualizarOndas não roda aqui).
  function mostrarTelaDeInicio() {
    estaNaTelaDeInicio = true;
    pararComemoracao(comemoracao, jogador, combate.mobPego?.mob);
    cortarApresentacao();
    definirExpressao(jogador.juntas.rosto, 'normal');
    comecarMusica(); // pagodinho de praia (versão 1.0.8, musica.js)
    hud.hidden = true;
    barraDoMenu.esconder();
    telaDeBloqueio.hidden = false;
    mostrarPerolasNoBloqueio();
    definirJoystickHabilitado(false);
    cancelarTapa(combate, jogador);
    // Vira de frente para a câmera (a câmera da fase fica do lado +z, atrás do início)
    jogador.anguloDoCorpo = 0;
    jogador.modelo.rotation.y = 0;
    // Uma dança diferente da última cada vez que a tela de início aparece (versão 1.0.4)
    comecarProximaDanca();
  }

  // Cutscene de abertura (versão 1.0.27, aberturaDoJogo.js): a fila de ilhas sobe, a macaquinha
  // vai para a ilha final e a câmera começa perto dela. Sem o título, só "Toque para pular".
  function comecarAberturaDoJogo() {
    mapa.mostrarIlhasDaAbertura();
    comecarAbertura(abertura, mapa.lerLugarDaMacaquinhaNaAbertura(lugarDaMacaquinha), jogador.modelo.position);
    telaDeBloqueio.hidden = true;
    avisoDePular.hidden = false;
  }
  // Acabou ou foi pulada (toque): as ilhas afundam (ou somem na hora) e aparece a tela de início
  function acabarAberturaDoJogo(foiPulada) {
    terminarAbertura(abertura, mapa.macaquinha, coracoes);
    mapa.terminarIlhasDaAbertura(foiPulada);
    avisoDePular.hidden = true;
    telaDeBloqueio.hidden = false;
    if (foiPulada) pularCameraParaOEnquadramento();
  }

  // O macaquinho dança (dancas.js) por cima da animação de parado; o mapa segue vivo
  function atualizarTelaDeInicio(segundosDoQuadro) {
    moverJogador(jogador, JOYSTICK_PARADO, segundosDoQuadro, mapa.limite, mapa.obstaculos, 1, null);
    dancar(jogador, segundosDoQuadro);
    atualizarMoradores(segundosDoQuadro);
    // Na abertura o mar acompanha a câmera (versão 1.0.34). Preso ao macaquinho, ele não chegava às
    // ilhas do norte: elas ficavam sem água em volta e pareciam levantadas
    mapa.atualizarCenario?.(jogador.modelo.position, segundosDoQuadro, camera, estaNaAbertura(abertura) ? abertura.posicaoDaCamera : undefined);
    coracoes.atualizar(segundosDoQuadro, camera);
    if (estaNaAbertura(abertura)) {
      if (atualizarAbertura(abertura, segundosDoQuadro, camera, mapa.macaquinha, coracoes)) acabarAberturaDoJogo(false);
    } else {
      enquadrarRostoDoJogador(camera, jogador.modelo.position, segundosDoQuadro);
    }
    ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
    atualizarParticulas(segundosDoQuadro);
  }

  // Toque na tela de início: a câmera se afasta devagar até o enquadramento da fase. Desde a
  // versão 1.0.23 ele está no hub: anda pela passagem até a ilha 1, onde começa a 1ª onda.
  function comecarFase() {
    estaNaTelaDeInicio = false;
    tempoDaUltimaPartida.hidden = true;
    zerarFrutasDaPartida(); // as frutas valem até o fim da partida
    pararDeDancar(jogador);
    telaDeBloqueio.hidden = true;
    hud.hidden = false;
    barraDoMenu.mostrar();
    passeio.mostrar(true); // em casa se desliza; o joystick volta na ilha 1 (versão 1.0.53)
    comecarTransicaoDeCamera();
  }

  const tela = {
    cena: null, // trocada a cada entrada, conforme o mapa
    camera,
    usaJoystick: true,

    // Entra sempre na tela de início, com a fase do zero (em casa).
    // parametros.desmaiou: a tela está preta, então a câmera pula direto para o rosto (sem viajar)
    entrar(parametros = {}) {
      estaAtiva = true;
      // Sala de testes: o save de verdade fica guardado de lado até ele sair dela
      if (parametros.vaiParaOsTestes) comecarTestesNoSave();
      else {
        terminarTestesNoSave();
        salaDeTestes.fechar();
        salaDeTestes.estaInvencivel = false;
        salaDeTestes.ritmo = 1;
      }
      missao = ARCADES[0];
      escalada.solido = null;
      estaNoQuarto = estaPartindo = estaSeVestindo = false;
      tempoDaTrocaDeCena = -1;
      passeio.reiniciar();
      passeio.mostrar(false);
      prepararMapa(missao.idDoMapa);
      prepararArcade();
      this.cena = mapa.cena;
      jogador.roupaDeBicho = null; // o bicho vestido some no fim da partida (versão 1.0.72)
      jogador.roupaDourada = false;
      vestirJogador(jogador, obterArmasEquipadas());
      // A primeira ilha (mapaDaArena.js) põe o início perto do meio, olhando para o norte
      colocarJogadorNoInicio();
      combate = criarEstadoDeCombate();
      aplicarMelhorias(combate); // vida e vida extra das pérolas
      ostraDaIlha.esconder();
      telaDeMelhorias.fechar();
      telaDoCatalogo.fechar();
      telaDeConversa.fechar();
      telaDeBilhetes.fechar();
      telaDeDecoracao.fechar();
      telaDoVendedor.fechar();
      gaiola.esconder();
      raros.esconder();
      duplas.zerar();
      prepararCatalogo();
      prepararMoradores();
      estrelinhasDoJogador.zerar();
      // Cada mão usa a arma equipada nela (GDD 9.1 e 11); arma de 2 mãos ocupa as duas
      equiparArmasNoCombate(combate, obterArmasEquipadas());
      esconderArmaDoJogador(jogador); // sem espada nas missões (versão 0.20.70, decisão do dono)
      colocarEfeitosNaCena();
      pararPoseNoAr(jogador);
      prepararEfeitosDeImpacto();
      tempoDesmaiado = -1;
      encontro.fase = null;
      esconderCena();
      segundosDaPartida = 0;
      telaDoFim.hidden = true;
      coracoes.esconderTudo();
      botaoProximaOnda.hidden = true;
      mostrarObjetivo();
      mostrarTelaDeInicio();
      // Desmaiou ou voltou do fim (versão 1.0.26): com a tela preta, a câmera pula direto
      if (parametros.desmaiou || parametros.pularCamera) pularCameraParaOEnquadramento();
      // Só quando o jogo abre (versão 1.0.27): a cutscene da macaquinha e das ilhas
      else if (!jaMostrouAbertura) {
        jaMostrouAbertura = true;
        comecarAberturaDoJogo();
      }
      if (parametros.vaiParaOsTestes) {
        comecarFase();
        passeio.mostrar(false);
        definirJoystickHabilitado(true);
        irParaIlhaDeTeste(salaDeTestes.ilha);
        salaDeTestes.abrir();
        mostrarObjetivo();
        pularCameraParaOEnquadramento();
      }
      clarearTela(); // o desmaio escureceu a tela
    },

    sair() {
      if (estaAtiva && !estaNaTelaDeInicio && !salaDeTestes.estaLigada) {
        tempoDaUltimaPartida.textContent = 'Última partida: ' + escreverTempo(segundosDaPartida);
        tempoDaUltimaPartida.hidden = false;
      }
      mapa?.chefes?.forEach(esconderChefe);
      mapa?.chaoQuente?.apagar();
      mapa?.frutas?.esconder();
      barraDoChefe.esconder();
      ostraDaIlha?.esconder();
      telaDeMelhorias.fechar();
      telaDoCatalogo.fechar();
      telaDeConversa.fechar();
      telaDeBilhetes.fechar();
      telaDeDecoracao.fechar();
      telaDoVendedor.fechar();
      gaiola?.esconder();
      raros?.esconder();
      papagaio?.esconder();
      avisoDePerola.esconder();
      estaAtiva = false;
      telaDeBloqueio.hidden = true;
      barraDoMenu.esconder();
      ondasDeImpacto.esconderTudo();
      estouroDosTiros.esconderTudo();
      nuvensDeFumaca.esconderTudo();
      bolasDeFogo.esconderTudo();
      espirrosDeAgua.esconderTudo();
      estrelinhasDoJogador.zerar();
      sangue.esconderTudo();
      numerosDeDano.esconderTudo();
      botaoProximaOnda.hidden = true;
      hud.hidden = true;
      jogador.modelo.visible = true;
      confirmacaoDeVoltar.hidden = true;
      telaDoFim.hidden = true;
      esconderCena();
      if (estaNaAbertura(abertura)) acabarAberturaDoJogo(true);
      avisoDePular.hidden = true;
      coracoes.esconderTudo();
    },

    atualizar(segundosDoQuadro) {
      // "Uh uh ah ah" do macaquinho de vez em quando (sons.js); dançando na tela de início, mais vezes
      atualizarMacaco(segundosDoQuadro, estaNaTelaDeInicio);
      avisoDePerola.passarTempo(segundosDoQuadro);
      if (estaNaTelaDeInicio) {
        atualizarTelaDeInicio(segundosDoQuadro);
        return;
      }
      if (salaDeTestes.estaComPainelAberto()) return; // o jogo espera
      segundosDoQuadro *= salaDeTestes.ritmo;
      atualizarMusica();
      if (telaDeConversa.estaAberta()) {
        atualizarMoradores(segundosDoQuadro); // o jogo espera; só eles se mexem
        return;
      }
      if (telaDeBilhetes.estaAberta()) {
        atualizarMoradores(segundosDoQuadro);
        return;
      }
      if (telaDeDecoracao.estaAberta()) {
        if (estaSeVestindo) atualizarProvador(segundosDoQuadro);
        if (estaNoQuarto) quarto.atualizar(segundosDoQuadro);
        else atualizarMoradores(segundosDoQuadro);
        const enquadre = telaDeDecoracao.lerEnquadre();
        if (enquadre) {
          const { x, y, z, distancia, giro } = enquadre;
          const centro = mapa.lerCentroDaIlha();
          enquadrarNaLoja(camera, centro.x + x, y, centro.z + z, distancia, giro, segundosDoQuadro);
        } else if (estaNoQuarto) enquadrarQuartoAoArrumar(camera, quarto.arrumador.lerVista(), telaDeDecoracao.medirParteCoberta(), segundosDoQuadro);
        else enquadrarIlhaAoArrumar(camera, mapa.arrumador.lerVista(), telaDeDecoracao.medirParteCoberta(), segundosDoQuadro);
        return;
      }
      if (telaDoVendedor.estaAberta()) {
        atualizarLojaDoVendedor(segundosDoQuadro);
        return;
      }
      if (telaDoCatalogo.estaAberta()) {
        telaDoCatalogo.atualizar(segundosDoQuadro);
        return;
      }
      // Perguntando se volta ao início ou com um painel do menu aberto: o jogo espera parado
      if (!confirmacaoDeVoltar.hidden || barraDoMenu.estaComPainelAberto() || telaDeMelhorias.estaAberta()) return;
      // Na ilha final (versão 1.0.26): só a cena do encontro
      if (encontro.fase) {
        if (encontro.fase === 'fim') atualizarGanhos(segundosDoQuadro);
        atualizarEncontro(segundosDoQuadro);
        return;
      }
      if (mapa.estaNoHub()) {
        atualizarGanhos(segundosDoQuadro);
        atualizarCasa(segundosDoQuadro);
        contarTempoJogado(segundosDoQuadro);
        return;
      }
      if (tempoDesmaiado < 0) {
        segundosDaPartida += segundosDoQuadro;
        atualizarGanhos(segundosDoQuadro);
      }
      // Comemoração da captura (versão 1.0.10, decisão do dono: o jogo congela): só o macaquinho,
      // o bicho capturado e a câmera se mexem
      if (estaComemorando(comemoracao) && tempoDesmaiado < 0) {
        atualizarCenaDaComemoracao(segundosDoQuadro);
        return;
      }
      // Apresentação do inimigo novo (versão 1.0.18): também congela o jogo
      if (estaApresentando(apresentacao)) {
        atualizarCenaDaApresentacao(segundosDoQuadro);
        return;
      }
      // Pausa de impacto: o jogo congela um instante no acerto (a câmera continua tremendo)
      let segundosDesdeUltimoQuadro = segundosDoQuadro;
      if (combate.pausaDeImpacto > 0) {
        combate.pausaDeImpacto -= segundosDoQuadro;
        segundosDesdeUltimoQuadro = 0;
      } else if (tempoDeCameraLenta > 0) {
        // O golpe que acaba uma fase do chefe (versão 1.0.57)
        tempoDeCameraLenta -= segundosDoQuadro;
        segundosDesdeUltimoQuadro *= RITMO_DA_CAMERA_LENTA;
      }

      if (tempoDesmaiado >= 0) {
        if (atualizarDesmaio(segundosDoQuadro)) return;
      } else {
        atualizarOndas(segundosDesdeUltimoQuadro);
        // Durante o empurrão o joystick espera; golpeando, fica parado.
        // Responsivo (versão 0.20.29): mexer o joystick corta o fim do golpe e já anda
        // Atordoado (versão 0.20.59): o joystick não move o personagem
        const controle = combate.empurrao || combate.tempoAtordoado > 0 ? JOYSTICK_PARADO : joystick;
        cortarRecuperacaoParaAndar(combate, controle.estaAtivo);
        const multiplicadorDeVelocidade = medirMultiplicadorDeVelocidade(combate) * medirVelocidadeDosPes() * medirVelocidadeDoPoder(combate) * (estaPisandoNaLama() ? VELOCIDADE_NA_LAMA : 1);
        atualizarMiraAutomatica();
        // Escalada (versão 1.0.7): agarrado, o joystick sobe, dá a volta ou solta (escalada.js);
        // andando contra uma pedra ou um coqueiro, agarra
        if (estaEscalando(escalada)) {
          if (combate.empurrao || combate.tempoAtordoado > 0) soltarEscalada(escalada, jogador);
          else if (escalada.dedoEstavaNaTela && !joystick.estaAtivo) pularDaParedeAgora();
          else atualizarEscalada(escalada, jogador, controle, segundosDesdeUltimoQuadro);
        }
        if (!estaEscalando(escalada)) {
          moverJogador(
            jogador, controle, segundosDesdeUltimoQuadro,
            mapa.limite, mapa.obstaculos, multiplicadorDeVelocidade, combate.alvoDaMira, estaPisandoNoGelo()
          );
          if (estaPlanando(combate)) amaciarAQueda(jogador.modelo.position, medirQuedaPlanando(combate)); // a arraia vestida
          if (!combate.golpe && !combate.empurrao && !combate.mobPego?.acao) {
            tentarComecarEscalada(escalada, jogador, controle);
          }
        }
        animarNoAr(jogador, segundosDesdeUltimoQuadro, Math.min(1, Math.hypot(controle.direcaoX, controle.direcaoY)), combate);
        posarEscalando(escalada, jogador.juntas);
        tentarComerBanana();
        animarBananaVoando(segundosDesdeUltimoQuadro);
        combate.inimigos = inimigosDaIlha; // para onde vai o ataque do mob pego (mobPego.js)
        combate.objetosDestrutiveis = mapa.objetosDestrutiveis?.objetos || []; // o tapa também quebra (tapa.js)
        if (gaiola.estaFechada()) combate.objetosDestrutiveis = [gaiola]; // a do prisioneiro na frente de tudo
        else if (raros.estaoFechadas()) combate.objetosDestrutiveis = raros.gaiolas;
        combate.soprarBolhaDoJogador = soprarBolhaDoJogador; // cavalo-marinho na mão (versão 1.0.20)
        segurarJogadorNaBolha(segundosDesdeUltimoQuadro);
        atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, mapa.limite, mapa.obstaculos);
        // Bicho capturado (versão 0.20.70): depois do golpe, para o peixe-espada seguir a mão
        atualizarMobPego(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, mapa.limite, mapa.obstaculos);
        // Tapa de mão aberta (versão 1.0.4): a pose vem por cima das outras; o tapa captura
        atualizarTapa(combate, jogador, alvosDoTapa, segundosDesdeUltimoQuadro);
        atualizarArremessoNoMar(combate, jogador, segundosDesdeUltimoQuadro);
        atualizarPreparoDoArremesso(combate, jogador, segundosDesdeUltimoQuadro); // versão 1.0.13
        // O tapa acabou de capturar: começa a comemoração no próximo quadro (versão 1.0.10)
        if (combate.acabouDeCapturar) {
          combate.acabouDeCapturar = false;
          contarCaptura();
          comecarComemoracao(comemoracao);
        }
        atualizarBichoDeRoupa(combate, jogador, segundosDesdeUltimoQuadro, avisosDaRoupa); // versão 1.0.72
        soltarRaioDaAguaViva();
        duplas.atualizar(combate, segundosDesdeUltimoQuadro, jogador.modelo.position); // versão 1.0.73
        arremessos.atualizar(segundosDesdeUltimoQuadro);
        atualizarRastrosDaArma(rastrosDaArma, jogador.juntas, combate, segundosDesdeUltimoQuadro);
        tocarEscadinhaDosGolpes(segundosDoQuadro);
      }
      atualizarExpressaoDoJogador();

      for (const boneco of mapa.bonecos) boneco.atualizar(segundosDesdeUltimoQuadro);
      mapa.atualizarCenario?.(jogador.modelo.position, segundosDoQuadro, camera); // mar e ilhas subindo/afundando
      contextoDosInimigos.inimigos = inimigosDaIlha; // a estrela jogada acerta estes
      mapa.mobsDoMapa.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);
      // Bolhas do cavalo-marinho (versão 1.0.20): voam, estouram e prendem
      const podePrenderOJogador = tempoDesmaiado < 0 && !mapa.bolhas?.jogadorEstaPreso();
      mapa.bolhas?.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position, inimigosDaIlha, podePrenderOJogador);
      // Projéteis (versão 1.0.36): chefes, polvo e água-viva
      mapa.projeteis?.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position, tempoDesmaiado < 0 && !estaEscalando(escalada), mapa.lerCentroDaIlha());
      tentarComecarApresentacao();
      // Armadilhas: ferem quem estiver em cima quando os espinhos sobem 
      for (const armadilha of mapa.armadilhas) {
        armadilha.atualizar(segundosDesdeUltimoQuadro);
        const distanciaAteAArmadilha = Math.hypot(jogador.modelo.position.x - armadilha.x, jogador.modelo.position.z - armadilha.z);
        if (armadilha.estaFerindo() && distanciaAteAArmadilha < armadilha.raio) {
          contextoDosInimigos.ferirJogador(armadilha.dano, armadilha.x, armadilha.z, 0);
        }
      }

      // Barra de vida zerada (versão 1.0.22; de 1.0.15 a 1.0.21: 3 estrelinhas imobilizavam e um
      // golpe imobilizado perdia): o voo para o mar e "VOCÊ PERDEU". Passarinhos: imobilizado.
      if (tempoDesmaiado < 0 && comerCachoGuardado(combate)) { // o cacho do vendedor (versão 1.0.59)
        coracoes.soltar(jogador.modelo.position.x, jogador.modelo.position.y + 1.2, jogador.modelo.position.z, 3);
        tocarFrutaEscolhida();
      }
      if (combate.perdeu && tempoDesmaiado < 0) {
        if (combate.temVidaExtra) usarVidaExtra();
        else comecarDesmaio();
      }
      atualizarPassarinhos(segundosDoQuadro, combate.tempoImobilizado > 0 && tempoDesmaiado < 0);

      // Pisca depois de um acerto (de volta na versão 0.20.70, decisão do dono; de 0.20.48 a
      // 0.20.69 não piscava)
      piscarAoLevarDano();

      // Versão 1.0.28: na luta com o chefe, a câmera enquadra o jogador e ele; fora dela, o alvo da mira
      // (voando para o mar ela tem prioridade: o jogador a vê cair)
      const chefeNaLuta = mapa.chefe?.estaLutando && tempoDesmaiado < 0 ? mapa.chefe : null;
      // Versão 1.0.57: ela fica sempre no chefe (os tiros, e a hora em que ele cansa)
      const temFocoProprio = Boolean(chefeNaLuta?.ficha.lerFoco); // o Kraken: o tentáculo preso, ou só o jogador
      const chefeEmDestaque = chefeNaLuta && !(temFocoProprio && chefeNaLuta.ficha.lerFoco(chefeNaLuta) !== chefeNaLuta) && (!chefeNaLuta.estaEscondido || chefeNaLuta.ficha.mostrarEscondido?.(chefeNaLuta)) ? chefeNaLuta : null;
      const alvo = (gaiola.estaFechada() ? gaiola : raros.estaoFechadas() ? raros.meio : null) || chefeEmDestaque || combate.alvoDaMira || (temFocoProprio ? chefeNaLuta.ficha.lerFoco(chefeNaLuta) : chefeNaLuta);
      // Versão 1.0.58 (pedido do dono): com o chefe tonto, quanto mais perto o jogador, mais zoom; o golpe
      // que acaba a fase também (a câmera lenta)
      const estaApanhando = alvo?.ehChefe && (alvo.tempoDeAbertura > 0 || tempoDeCameraLenta > 0);
      if (alvo) enquadrarJogadorEAlvo(camera, jogador.modelo.position, alvo.x, alvo.z, alvo.raio || 0, estaApanhando, segundosDoQuadro);
      else enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
      // Contorno preto só quando algo esconde o jogador (as cópias custam desenho)
      mostrarContornoEscondido(jogador.partesDoCorpo, detectarJogadorEscondido(segundosDoQuadro, camera, jogador.modelo.position, mapa.malhasQueEscondem, temCorpoNaFrente));
      ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
      atualizarParticulas(segundosDoQuadro);
      ostraDaIlha.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position);
      gaiola.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position);
      raros.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position, !gaiola.estaPendente());
      raros.porIconesNaTela(camera);
      papagaio.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position);
      conchaEscudo.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position, Boolean(combate.temConchaEscudo) && tempoDesmaiado < 0);
      atualizarBotaoDoVendedor();
      coracoes.atualizar(segundosDoQuadro, camera); // os da vida extra
      contarTempoJogado(segundosDoQuadro);
    },

    // Gestos da missão (versão 0.20.70, decisão do dono; GDD 5.2 e 9.0.4). Sem espada, pulo,
    // mergulho nem lançador. Tocar: com um bicho na mão, ataca com ele; sem bicho, captura o mob
    // tocado, se ele estiver perto.
    aoTocar(x, y) {
      if (estaNaTelaDeInicio) {
        // Na cutscene de abertura, o toque só pula a cena (o próximo começa a partida)
        if (estaNaAbertura(abertura)) acabarAberturaDoJogo(true);
        else comecarFase();
        return;
      }
      if (encontro.fase) {
        pularCenaDoEncontro();
        return;
      }
      if (mapa.estaNoHub()) {
        if (tempoDaTrocaDeCena < 0 && !estaPartindo) passeio.tocar(x, y);
        return;
      }
      if (tempoDesmaiado >= 0 || estaEscalando(escalada)) return; // agarrado: as mãos estão ocupadas
      if (estaComemorando(comemoracao) || estaApresentando(apresentacao)) return; // numa cena curta: espera
      // Gaiola na frente e ao alcance: com um bicho na mão, o toque bate nela sem gastar o bicho
      if (combate.mobPego && (gaiola.estaFechada() || raros.estaoFechadas())) {
        const posicao = jogador.modelo.position;
        const naFrente = acharMaisPerto(gaiola.estaFechada() ? [gaiola] : raros.gaiolas, (uma) => Math.hypot(uma.x - posicao.x, uma.z - posicao.z) - uma.raio < ALCANCE_DO_TOQUE_NA_GAIOLA
          && medirDesvioDaFrente(jogador.anguloDoCorpo, posicao, uma) <= ABERTURA_DO_ARREMESSO);
        if (naFrente) {
          naFrente.receberGolpe();
          return;
        }
      }
      if (combate.mobPego) {
        // Um tonto bem perto (versão 1.0.72): pega ele, e o da mão vira roupa
        const novo = acharBichoParaTrocar(combate, jogador, mapa.mobsDoMapa.mobs);
        if (novo) {
          trocarDeBicho(novo);
          return;
        }
        tentarAtacar(combate, jogador);
        return;
      }
      // Mãos vazias: tapa (versão 1.0.4); o bicho acertado é capturado
      comecarTapa(combate, jogador, inimigosDaIlha);
    },
    // Segurar o toque (versão 1.0.12, pedido do dono): com um bicho na mão, joga ele no mar.
    // Desde a versão 1.0.13 (pedido do dono): segurando, ele se prepara (bicho atrás da cabeça,
    // tremendo de força); soltando, joga. Devolve true se usou o gesto (senão, soltar vale como toque).
    // Versão 1.0.29 (pedido do dono): segurar não joga mais; jogar é deslizar para baixo
    aoSegurar() {
      return false;
    },
    aoSoltarSegurado() {
      cancelarPreparoDoArremesso(combate);
    },
    aoCancelarSegurado() {
      cancelarPreparoDoArremesso(combate);
    },
    // Deslizar para cima: pulo (versão 1.0.18, pedido do dono; no lugar da esquiva). Os outros
    // lados não fazem nada. Voltar ao início é só pela barra do menu (versão 0.20.35).
    // Em casa, para os lados: a parte vizinha da ilha (versão 1.0.53)
    aoArrastar(deslocamentoX) {
      if (daParaDeslizarEmCasa()) passeio.arrastar(deslocamentoX);
    },
    aoTerminarArrasto() {
      if (daParaDeslizarEmCasa()) passeio.terminarArrasto();
    },
    aoDeslizar(direcaoX, direcaoY, nomeDaDirecao) {
      if (mapa.estaNoHub()) {
        if (daParaDeslizarEmCasa()) passeio.deslizar(nomeDaDirecao);
        return;
      }
      if (encontro.fase || estaNaTelaDeInicio || tempoDesmaiado >= 0 || estaEscalando(escalada) || estaApresentando(apresentacao)) return;
      // Para baixo com o bicho na mão: joga o bicho no inimigo (versão 1.0.29)
      if (nomeDaDirecao === 'baixo') {
        if (!estaComemorando(comemoracao) && combate.tempoImobilizado <= 0) jogarBichoNoInimigo();
        return;
      }
      if (nomeDaDirecao !== 'cima' || combate.tempoImobilizado > 0) return;
      tentarPular(combate, jogador);
    },

    aoFazerPinca(fator) {
      if (estaNaTelaDeInicio || encontro.fase || mapa.estaNoHub()) return;
      multiplicarZoom(fator);
    },
  };
  return tela;
}
