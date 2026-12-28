// Tela da fase (desde a versão 1.0.3 é a única tela do jogo: sem HUB, tanques nem Quadro de
// missões). Abre na tela de início: câmera perto do macaquinho, "QUIMERA" e "Toque para
// começar". O toque afasta a câmera e já começa a contagem para a primeira onda.
// Mapa: 'arena' (mapaDaArena.js), o ARQUIPÉLAGO (versão 1.0.7, pedido do dono; o chefe saiu):
// - desde a versão 1.1.5 (pedido do dono) cada tema são 3 ilhas: ONDA, ONDA e CHEFE (chefes.js; a Tamarutaca, no
//   vulcânica a Moreia, no gelo a Foca-leopardo...). Vencida a ilha, ele ganha o prêmio
//   dela (premios.js) e sobem do mar duas passagens, cada uma com um prêmio;
// - o jogador atravessa; chegando, a ilha antiga e a passagem afundam e começa a ilha seguinte,
//   com ondas maiores e mobs mais apressados (arcade.js). Desde a versão 1.0.26 termina na ilha
//   final (depois da 4), com a macaquinha.
// Moedas e conchas (carteira.js): compram melhorias (melhorias.js, telaDeMelhorias.js) e decoração (decoracao.js).
// Fim da partida: a barra de vida zerada (5 golpes, versão 1.0.22; eram 3 estrelinhas) = voo para
// o mar e "VOCÊ PERDEU", ou Voltar ao início (menu).
// Volta à tela de início, em casa.
// Fim (versão 1.0.26, pedido do dono): depois do Kraken vem a ilha final com a macaquinha. Ao
// chegar, ele anda até ela, os dois se beijam (corações) e aparece o tempo da partida com o botão
// "Voltar para casa" (volta ao hub, na tela de início).
// Sem itens nem coleta desde a versão 1.0.1 (decisão do dono): mob derrotado some na fumaça.
//
// Cada mapa é um objeto com: cena, arena (chão para terreno.js), obstaculos, limite,
// posicaoInicial, anguloInicial, inicioDaNeblina, fimDaNeblina, mobsDoMapa,
// avisos ({ aoLigar, aoChegarNaNova }), fazerProximaIlhaSubir(), lerFase(), reiniciar() e
// atualizarCenario(posicao, segundos).
// Gestos (GDD 5.2): na missão o jogador está sempre no modo de ataque.
// - toque = tapa ou ataque do bicho da mão; deslizar para cima = pular; para baixo = jogar o bicho;
// - arrastar = andar; pinça = zoom.
// Sem mira travada e sem números de dano (versão 0.20.14, decisão do dono).
import { esquecerRuidos } from './chefesIlustrados/estilo.js';
import { criarTelaDeMelhorias } from './telaDeMelhorias.js';
import { lerSaldo } from './carteira.js';
import { ganharPremio, perderPremios, sortearPremios } from './premios.js';
import { criarIcone, publicarIcones } from './iconesDosPremios.js';
import { criarAvisoDePremio } from './avisoDePremio.js';
import { COMECO_DA_SEGUNDA_ILHA, lerImpactoDaIlha, medirTemposDaCena, pularParaASaida } from './apresentacaoDasIlhas.js';
import { daParaMelhorar, aplicarMelhorias, medirTamanhoDaBarra } from './melhorias.js';
import { LUGAR_DA_CABANA, LUGAR_DA_OSTRA } from './hub.js';
import { PARTES_DO_HUB, Z_DA_TRILHA } from './ilhaDeCasa.js';
import { criarPasseioEmCasa } from './passeioEmCasa.js';
import { criarCenaDaIlhaNova } from './cenaDaIlhaNova.js';
import { acharNaFila, contarIlhasVencidas, ILHAS_DA_FILA, registrarIlhaVencida } from './progressoDasIlhas.js';
import { CHEGADA_NO_QUARTO, VISTA_DO_QUARTO, criarQuartoDeCasa } from './quartoDeCasa.js';
import { LUGARES_DA_DECORACAO, LUGARES_DO_QUARTO } from './decoracao.js';
import { criarTelaDoCatalogo } from './telaDoCatalogo.js';
import { criarTelaDeConversa } from './telaDeConversa.js';
import { criarTelaDeBilhetes } from './telaDeBilhetes.js';
import { criarTelaDeDecoracao } from './telaDeDecoracao.js';
import { conferirMarcos, registrarTempoDaChegada } from './marcos.js';
import { criarCenasDeChegada } from './cenasDeChegada.js';
import { DISTANCIA_PARA_A_CENA } from './ilhaDaMacaquinha.js';
import { CENA_DO_FINAL, contarChegadas, lerCenaDaIlha, receberBilhete, registrarChegada } from './historia.js';
import { criarGaiola } from './gaiola.js';
import { acharMorador, acharPrisioneiro, foiSolto, montarConversa, prepararMoradores, registrarConversa, registrarSolto } from './moradores.js';
import { comprarDoVendedor } from './vendedor.js';
import { criarBolha } from './bolha.js';
import { DISTANCIA_PARA_COMPRAR, LUGAR_DA_BARRACA, ONDE_SE_COMPRA } from './ilhaDoVendedor.js';
import { criarTelaDoVendedor } from './telaDoVendedor.js';
import { prepararCatalogo, registrarCaptura, registrarChefeVencido } from './catalogo.js';
import { Vector3 } from 'three';
import { criarArena, ILHA_DO_KRAKEN, NOMES_DAS_ILHAS } from './mapaDaArena.js';
import { NIVEL_DO_MAR, RAIO_DA_ILHA } from './ilhas.js';
import { definirExpressao } from './personagem.js';
import { animarPersonagem } from './animacaoDoPersonagem.js';
import { criarJogador, moverJogador, vestirJogador } from './jogador.js';
import { animarNoAr, pararPoseNoAr } from './poseNoAr.js';
import {
  criarCamera, enquadrarNaLoja, enquadrarParteDeCasa, enquadrarQuarto, enquadrarQuartoAoArrumar, enquadrarIlhaAoArrumar, enquadrarJogador, enquadrarJogadorEAlvo, multiplicarZoom, suavizarZoomDoPulo, ajustarNeblinaACamera, pularCameraParaOEnquadramento, tremerCamera,
  enquadrarRostoDoJogador, comecarTransicaoDeCamera, enquadrarComemoracao, enquadrarApresentacao,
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
  contarTempoJogado,
  jaFoiApresentado, marcarComoApresentado, comecarTestesNoSave, terminarTestesNoSave,
} from './save.js';
import { escolherLugarNaIlha } from './lugaresDosMobs.js';
import { definirTerreno, obterSolidos, obterAlturaDoChao, estaNoAr, DIFERENCA_DE_ALTURA_PARA_ACERTAR } from './terreno.js';
import { criarSalaDeTestes } from './salaDeTestes.js';
import { criarEditorDeMapas } from './editorDeMapas.js';
import { lerFichaDoMapa } from './mapasDoDono.js';
import { trazerParaOMarNaTela } from './marNaTela.js';
import { criarOndasDeImpacto, criarNuvensDeFumaca, criarEspirrosDeAgua, criarBolasDeFogo } from './efeitosDeParticulas.js';
import { criarEstrelinhas } from './estrelinhas.js';
import {
  tocarTapa, tocarQuiqueNaConcha, atualizarMacaco, tocarDano, tocarDesmaio, tocarSplash, tocarExplosao,
  tocarBolhaEstourando, tocarMordida, tocarMacaco, tocarNotaDoGolpe,
  tocarBaqueDeMadeira, tocarSuspenseDaApresentacao, tocarImpactoDaApresentacao,
  tocarRisadaDoChefe, tocarSocoDoChefe, tocarTerremoto, tocarFrutaEscolhida, tocarEstrelaAparecendo,
  tocarRoncoDoBuraco, tocarChaoQueimando, tocarEspinhos, tocarProjeteis, tocarCuspe, tocarBolhaSoprada, tocarJatoDeAgua, tocarChoque,
} from './sons.js';
import {
  criarChefe, comecarLutaDoChefe, liberarChefe, esconderChefe, atualizarChefe, animarChefeNaCena,
  acertarChefeComBicho, podeLevarBichoJogado, criarBarraDoChefe, lerPedacosDaBarra, adiantarFase, mandarGolpe, andarComChefe, DANO_DO_BICHO_ARREMESSADO,
} from './chefes.js';
import { FICHA_DA_TAMARUTACA } from './tamarutaca.js';
import { FICHA_DA_MOREIA, acharBuracoMaisLonge } from './moreia.js';
import { criarChaoQuente } from './chaoQuente.js';
import { FICHA_DA_FOCA_LEOPARDO } from './focaLeopardo.js';
import { pedirLuz } from './escuridao.js';
import { FICHA_DO_TAMBORIL } from './tamboril.js';
import { FICHA_DO_CROCODILO } from './crocodilo.js';
import { VELOCIDADE_NA_LAMA } from './pocasDeLama.js';
import { FICHA_DO_KRAKEN } from './kraken.js';
import { criarProjeteis } from './projeteis.js';
import { avisarTiroAoRosto } from './rostoDoChefe.js';
import { criarEstouroDosTiros } from './estouroDosTiros.js';
import { criarAtaqueDoMar } from './ataqueDoMar.js';
import { comecarSopro, soprarBolhas, GOLPES_DOS_BICHOS } from './tirosDosMobs.js';
import { esquecerGolpesPedidos, ordens } from './ordensDaSala.js';
import { criarJatosDeAgua } from './jatoDeAgua.js';
import { criarCoracoes } from './coracoes.js';
import { criarAbertura, estaNaAbertura, comecarAbertura, atualizarAbertura, terminarAbertura } from './aberturaDoJogo.js';
import { OPCOES_DOS_MAPAS } from './cenario.js';
import { comecarMusica, pararMusica } from './musica.js';
import {
  contarBochechudos, escolherMobsDaOnda, pegarGuardados, TEMPO_ANTES_DA_PRIMEIRA_ONDA,
  ILHAS_ANTES_DO_CHEFE, ONDAS_POR_ILHA, TEMPO_ENTRE_AS_ONDAS, medirTamanhoDaOnda, medirTempoParadoDaIlha, medirAtrasoDoAtaqueDaIlha, medirRitmoDaIlha,
  NOMES_DOS_MOBS,
} from './arcade.js';
import { criarBarraDoMenu } from './barraDoMenu.js';
import {
  criarEstadoDeCombate, tentarAtacar, causarDanoNoJogador,
  atualizarCombate, medirMultiplicadorDeVelocidade, cortarRecuperacaoParaAndar,
  tentarPular, tentarMergulhar, estaNaAlturaDoGolpe,
} from './combate.js';
import {
  atualizarMobPego, capturarMob, religarMobPego, atualizarArremessoNoMar, jogarMobPegoNoMar, jogarMobPegoNoAlvo, medirDesvioDaFrente,
  soltarMobPego,
} from './mobPego.js';
import {
  acharBichoParaTrocar, trocarBicho, vestirBicho, despirBicho, terminarDeVestir, atualizarBichoDeRoupa,
} from './bichoDeRoupa.js';
import { criarArremessos } from './arremessosDosBichos.js';
import { criarBolhasDoJogador } from './bolhasDoJogador.js';
import { criarJatoDoJogador } from './jatoDoJogador.js';
import { criarComboNoAr } from './comboNoAr.js';
import { criarNumerosDeDano } from './numerosDeDano.js';
import { comecarTapa, atualizarTapa, cancelarTapa, ALCANCE_DA_MIRA } from './tapa.js';
import { comecarProximaDanca, dancar, pararDeDancar } from './dancas.js';
import { criarRastroDoGolpe, atualizarRastroDoGolpe, limparRastroDoGolpe } from './rastroDoGolpe.js';

const ESPIRROS_DA_ILHA_SUBINDO = 10; // uma roda de espirros d'água na costa
const TAMANHO_DA_ILHA_NA_APRESENTACAO = 8; // a câmera fica longe: a ilha inteira cabe
const LUZ_NAS_ILHAS = RAIO_DA_ILHA + 3; // metros
const RAPIDEZ_ATE_A_SEGUNDA_ILHA = 9; // a câmera deslizando
const pontoDoPuloDaApresentacao = new Vector3(); // reaproveitado
const JOYSTICK_PARADO = { estaAtivo: false, direcaoX: 0, direcaoY: 0 };
const TEMPO_PARA_A_ESCADINHA_VOLTAR = 1.5; // segundos sem golpear: o som do golpe volta à nota de baixo (versão 1.0.27)
const ALTURA_DO_SOL_NO_PASSEIO = 1.25; // raios acima do mar (porDoSol.js): desce devagar até aqui
const TAMANHO_DO_SOL_NA_CENA = 1.9; // vezes: bem grande atrás do beijo
const DURACAO_DOS_CREDITOS = 16; // segundos (a mesma do subirCreditos, estilo.css)
const TEMPO_PARA_PODER_PULAR = 0.4; // segundos: um toque de antes da cena não a pula
const TEMPO_ESCURECENDO_AO_VOLTAR = 0.7;
const rastroDoGolpe = criarRastroDoGolpe(); // a fita que segue o peixe no golpe
// Sem barra de vida, números de dano, barras dos inimigos, minimapa nem mapa desde a versão
// 1.0.6 (decisão do dono): quem apanha mostra estrelinhas na cabeça (estrelinhas.js).
const TAMANHO_DA_FUMACA_DO_MOB = 1.2; // mob morto some numa fumaça (versão 0.20.63)
const TAMANHO_DA_EXPLOSAO = 2.1; // o bicho jogado explode ao chegar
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
const ALTURA_DO_NUMERO_NO_MOB = 1.6;
// Bicho jogado (versão 1.0.29: deslizar para baixo, vai no inimigo)
// Bicho de roupa (versão 1.0.72)
const ALTURA_DO_PUF = 1.1; // metros: a fumacinha de vestir, na cabeça
const TAMANHO_DO_PUF = 0.38;
// Dano (versão 1.1.4, pedido do dono: tudo 6 vezes maior), em pontos de vida
const GOLPES_DO_BICHO_JOGADO_NO_MOB = 18; // meio mob (GOLPES_PARA_DERROTAR_MOB): eles têm o dobro da vida desde a versão 1.1.5
const INTERVALO_ENTRE_OS_POPS = 0.06; // segundos: os tiros estourando
const TREMOR_DO_ESTOURO = 0.35;
const ALCANCE_DO_BICHO_JOGADO = 14; // metros até o inimigo
const ALCANCE_PARA_SOLTAR_A_MIRA = 3; // metros até a borda: já mirando, solta passando disso (era 5; ALCANCE_DA_MIRA fica em tapa.js)
const ABERTURA_DO_ARREMESSO = 0.6; // radianos (~35°) para cada lado da frente do corpo
const NUMERO_ACIMA_DO_GOLPE_NO_CHEFE = 1; // metros acima de onde o golpe pega
const ALTURA_DO_NUMERO_NO_JOGADOR = 1.5;
// Dano nos acertos no jogador (versão 1.0.30, pedido do dono: "aumente dano de mobs e chefes"):
// pontos da barra (30) que cada acerto tira; 6 vezes maior na versão 1.1.4.
const GOLPES_DO_ACERTO_DO_CHEFE = 12; // versão 1.1.23, pedido do dono: a metade (24)
// Chão quente da ilha vulcânica (versão 1.0.33, chaoQuente.js)
const GOLPES_DO_CHAO_QUENTE = 6; // (era 1)
const GOLPES_DA_ARMADILHA = 6; // versão 1.1.8 (armadilhas.js)
const SONS_DAS_ARMADILHAS = { espinhos: tocarEspinhos, fogo: tocarChaoQueimando, geloFino: tocarSplash, anemona: tocarChoque };
// Projéteis (versão 1.0.36, projeteis.js): tiram menos, porque são muitos
const GOLPES_DO_PROJETIL = 6; // dos bichos e do mar (era 1)
// Tiros que acertam juntos contam como um só, o mais forte (versão 1.1.2, pedido do dono)
const JANELA_DOS_TIROS_JUNTOS = 0.2; // segundos
const GOLPES_DO_TIRO_DO_CHEFE = 6; // tiros, veneno e chuva; a metade desde a versão 1.1.23 (12)
const PULINHO_DO_PROJETIL = 0.12;
const PASSOS_DO_DESVIO = 6; // de 15 em 15 graus (desviarDoMar)
const ALTURA_MAXIMA_NO_GELO = 0.2; // metros: em cima de um bloco não escorrega (versão 1.0.37)
const LUZ_DA_APRESENTACAO = 3; // metros
// Chefes que não saem em toda partida: o da ilha secreta e o que divide a Tropical com a Tamarutaca (versão 1.1.7)
const FICHAS_DE_ALGUMAS_PARTIDAS = { abismo: FICHA_DO_TAMBORIL, lama: FICHA_DO_CROCODILO };
const PULINHO_NO_CHAO_QUENTE = 0.12; // de 0 a 1: a força do pulo de dor
const ALTURA_DAS_ESTRELINHAS_NO_JOGADOR = 2.15; // metros acima dos pés (em cima do cabelo)
const ESTRELAS_DO_JOGADOR_TONTO = 3; // estrelinhas girando na cabeça quando está tonto (a vida fica na barra)
// Pontuação (versão 1.0.7, GDD 8.4)
const ESPERA_PARA_A_GAIOLA = 0.3; // segundos depois de o chefe cair no mar
const DISTANCIA_DA_GAIOLA = 3.2; // metros na frente do macaquinho (versão 1.0.41)
const MAXIMO_DA_GAIOLA_ATE_O_MEIO = 7.5; // metros
const MAXIMO_DA_GAIOLA_NO_NAVIO = 3.4; // o convés pode ter quebrado em volta
const ALCANCE_DO_TOQUE_NA_GAIOLA = 2.6; // metros até a borda dela
const ESPERA_ENTRE_CONFERIR_MARCOS = 0.6; // segundos
// Em casa (versão 1.0.53)
const ONDE_O_TENTACULO_PASSA = -8.5; // metros atrás da trilha do hub, com a macaquinha (cenaDaIlhaNova.js)
const TEMPO_ATE_TROCAR_DE_CENA = 0.45; // segundos: a tela preta cobre a troca (css, telaPreta)
const VELOCIDADE_AO_PARTIR = 1.7; // correndo pela passagem até a 1ª ilha
const ENTRADA_DA_PASSAGEM = -8.5; // z: o norte da ilha da fila (filaDeIlhas.js)
const VISTA_DE_CASA_AO_ARRUMAR = 4; // metros para cada lado
const CORRIDA_MAXIMA_ATE_A_ILHA = 9; // metros: começando de mais longe, ele já aparece a esta distância dela
const TEMPO_SEM_DANO_DA_VIDA_EXTRA = 3; // segundos
const ESPERA_PARA_A_ILHA_SUBIR = 0.6; // segundos depois de vencer a ilha
const ESPERA_PARA_VOLTAR_AO_HUB = 3.2; // idem, o chefe: dá tempo de ler o prêmio (versão 1.1.29)
// Ilha do vendedor (versão 1.0.59): quando as próximas ilhas começam a subir
const ESPERA_NO_VENDEDOR = 7; // segundos depois de chegar, se ele não abrir a loja...
const ESPERA_DEPOIS_DA_LOJA = 1; // ...ou depois de fechar
const ENQUADRE_DO_VENDEDOR = { x: 0.5, y: 0.6, distancia: 5.9 };
const TEMPO_SEM_DANO_DA_BOLHA = 1.2; // segundos depois de ela estourar
// Chefe (versão 1.0.28, etapa R1)
const ESPERA_PARA_O_CHEFE = 1.6; // segundos depois de chegar na ilha dele (versão 1.1.5)
const ESPERA_PARA_O_KRAKEN = 2.6; // segundos depois de chegar no navio (versão 1.0.40): lá não tem onda
const TAMANHO_DO_CHEFE_NA_APRESENTACAO = 2.3; // a câmera fica mais longe (ela tem ~2,3 m)
const ALTURA_DO_MEIO_DO_CHEFE = 1.2; // metros: para onde a câmera olha na apresentação
const DISTANCIA_DO_CHEFE_ATE_O_MEIO = 2.5; // metros do meio da ilha, do lado oposto ao jogador
const VIDA_NO_ENCONTRO_RARO = 0.5; // da de um chefe daquela ilha: ainda falta o chefe de verdade
const DISTANCIA_DO_PULO_DO_CHEFE = 4; // metros para fora da beira (de onde ela pula)
const DURACAO_DA_CAMERA_LENTA = 0.75; // segundos de verdade
const RITMO_DA_CAMERA_LENTA = 0.22;
const ESPIRROS_DO_MERGULHO = { quantidade: 7, raio: 1.6, tamanho: 0.6 }; // metros
const TREMOR_DO_MERGULHO = 0.18; // sem acertar ninguém
const DURACAO_DA_CAMERA_LENTA_DO_GOLPE_FINAL = 0.35; // segundos de verdade: o 3º golpe do combo
const ALTURA_DO_GOLPE_NO_CHEFE = 1.7;
const pontoDoChefe = { x: 0, z: 0 }; // reaproveitado

// Como criar cada mapa (cada um é criado só na primeira vez que o jogador entra nele)
const CRIADORES_DOS_MAPAS = {
  arena: criarArena, // o arquipélago (versão 1.0.7, mapaDaArena.js)
};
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
  const jogador = criarJogador();
  // Estrelinhas dos golpes levados (versão 1.0.6): com 3 o jogador desmaia
  const estrelinhasDoJogador = criarEstrelinhas(jogador.modelo, ALTURA_DAS_ESTRELINHAS_NO_JOGADOR);
  const mapasCriados = {};
  let mapa = null;
  let combate = criarEstadoDeCombate();
  let estaAtiva = false;
  // Tela de início (versão 1.0.3): câmera perto do macaquinho, esperando o toque
  let estaNaTelaDeInicio = false;
  const telaDeBloqueio = document.getElementById('telaDeBloqueio');
  const saldoDoBloqueio = document.getElementById('saldoDoBloqueio');

  // ---------- HUD ----------
  const hud = document.getElementById('hudDoCombate');
  const barraDeVida = document.getElementById('barraDeVida');
  const numerosDaVida = document.getElementById('numerosDaVida');
  const preenchimentoDaVida = document.getElementById('preenchimentoDaVida');
  const rastroDaVida = document.getElementById('rastroDaVida');
  let fracaoDaVidaMostrada = 1;
  let vidaMostrada = -1;
  let vidaMaximaMostrada = -1;
  let tamanhoDaBarraMostrado = 1;
  // Encontro com a macaquinha (versão 1.0.26). fase: null | 'passeando' | 'cena' | 'creditos' | 'fim' |
  // 'voltando'. Desde a 1.0.77 ele anda livre na ilha dela, e a cena começa quando ele chega perto dela (1.1.0)
  const encontro = { fase: null, tempo: 0, cena: 1 };
  const lugarDaMacaquinha = new Vector3();
  const lugarDaToalha = new Vector3();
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
  const saldoDoFim = document.getElementById('saldoDoFim');
  // Voltar ao início (desistir): a pergunta abre pela barra do menu (versão 0.20.35; antes eram 5 deslizes para baixo)
  const confirmacaoDeVoltar = document.getElementById('confirmacaoDeVoltar');
  const botaoConfirmarVoltar = document.getElementById('botaoConfirmarVoltar');
  // Quem apanha dos golpes
  let alvosDosGolpes = [];
  let tempoDeCameraLenta = 0;
  let foiOFimDaFase = false; // a câmera lenta de agora é a do fim de uma fase (a que dá zoom)?
  function comecarCameraLenta(duracao, ehFimDaFase = false) {
    foiOFimDaFase = ehFimDaFase || (foiOFimDaFase && tempoDeCameraLenta > 0);
    tempoDeCameraLenta = Math.max(tempoDeCameraLenta, duracao);
  }
  let inimigosDaIlha = []; // os mobs, o chefe e os tentáculos
  let alvosDoTapa = []; // mobs e chefes
  let estavaPiscando = false;
  let tempoDesmaiado = -1; // >= 0: desmaiou (conta o tempo desde o desmaio)
  const comemoracao = criarComemoracao(); // capturou um bicho: pose e zoom (versão 1.0.10)
  // Tipo novo na onda (versão 1.0.18): o primeiro bicho dele é apresentado ao cair na ilha
  const apresentacao = criarApresentacao();
  // Desde a versão 1.0.28 vêm 2 tipos novos por ilha: uma fila, um apresentado de cada vez
  const mobsParaApresentar = [];
  let cenaDaApresentacao = 'mob'; // 'mob', 'chefe' (1.0.28) ou 'ilhas' (1.1.6): muda os efeitos
  let ilhasMostradas = 0; // na cena das ilhas: quantas já romperam a água
  const textoDaApresentacao = document.getElementById('apresentacaoDoMob');
  const tituloNaApresentacao = document.getElementById('tituloNaApresentacao');
  const nomeNaApresentacao = document.getElementById('nomeNaApresentacao');
  const objetivoDaMissao = document.getElementById('objetivoDaMissao');
  const barraDoMenu = criarBarraDoMenu({
    aoPedirVoltar: () => {
      if (estaAtiva && tempoDesmaiado < 0) confirmacaoDeVoltar.hidden = false;
    },
    aoArrumar: () => {
      if (estaAtiva && tempoDaTrocaDeCena < 0 && !estaPartindo && !cenaDaIlhaNova.estaAcontecendo()) abrirLoja();
    },
    aoAbrirCatalogo: () => {
      if (estaAtiva && tempoDaTrocaDeCena < 0 && !estaPartindo && !cenaDaIlhaNova.estaAcontecendo()) telaDoCatalogo.abrir();
    },
    montarTestes: () => salaDeTestes.montar(),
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
  const bolasDeFogo = criarBolasDeFogo(); // o bicho jogado explode ao chegar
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
  const numerosDeDano = criarNumerosDeDano(); // o número de cada golpe na tela (versão 1.0.29)

  // Arquipélago (versão 1.0.7): o número da ilha é o do tema (cada um são 3 ilhas desde a versão 1.1.5: mapaDaArena.js)
  let numeroDaIlha = 0; // 0 = o hub (versão 1.0.23); 1, 2, 3... as ilhas de luta
  let ondaJaComecou = false;
  let tempoAteAOnda = -1; // > 0: chegou, contando para a onda
  let tempoParaAIlhaSubir = -1; // > 0: chefe vencido, contando para a próxima ilha subir do mar
  // Etapa da ilha (versão 1.0.28; a do chefe não tem mais onda): null (hub) | 'onda' | 'chefe' | 'travessia'
  let etapaDaIlha = null;
  let tempoParaOChefe = -1; // > 0: chegou na ilha dele, contando para o chefe pular do mar

  const ataqueDoMar = criarAtaqueDoMar({
    espirrar: (x, z, tamanho) => espirrosDeAgua.emitir(x, NIVEL_DO_MAR, z, tamanho),
    aoAvisar: () => tocarSplash(true),
    aoSoltar: () => tocarSplash(false),
  });
  const barraDoChefe = criarBarraDoChefe();
  // Tempo total da última partida, na tela de início até a próxima começar (versão 1.0.45)
  const tempoDaUltimaPartida = document.getElementById('tempoDaUltimaPartida');
  let ondaDaIlha = 1; // 1 ou 2 (versão 1.1.29)
  let liberouOutra = false; // o último chefe vencido liberou a próxima ilha da fila
  let tempoVoltandoAoHub = -1; // >= 0: venceu o chefe, e a tela está escurecendo
  let totalDaOnda = 0;
  let mortosNaOnda = 0;
  let hudEscondidoNoHub = null; // null: ainda não decidiu (versão 1.0.32)
  const sinalDaVidaExtra = document.getElementById('sinalDaVidaExtra');
  let guardadosNaTela = 0;
  // Distribuir as moedas na ostra de casa (versão 1.0.35)
  const telaDeMelhorias = criarTelaDeMelhorias({
    aoMudar: () => tocarEstrelaAparecendo(3),
    aoFechar: () => {
      aplicarMelhorias(combate);
      mostrarObjetivo();
      passeio.arrumar();
    },
  });
  // Catálogo de bichos e chefes (versão 1.0.40), na barra do menu desde a 1.0.77
  const telaDoCatalogo = criarTelaDoCatalogo({ renderizador, aoTocar: () => tocarEstrelaAparecendo(1) });
  // As conversas e os bilhetes (versão 1.0.41, etapa R8)
  const telaDeConversa = criarTelaDeConversa({
    aoFalar: () => {
      tocarEstrelaAparecendo(2);
    },
    aoFechar: () => {
      mapa.correio.arrumar();
      passeio.mostrar(true);
    },
    abrirBilhetes: (ids, comeco) => telaDeBilhetes.abrir(ids, comeco),
  });
  // Em casa se desliza de uma parte para a outra (versão 1.0.53)
  const passeio = criarPasseioEmCasa({ jogador, camera, listarCoisas: listarCoisasDeCasa, contarLiberadas: () => mapa?.contarLiberadas() ?? 1,
    aoTrocarDeParte() {
      tocarEstrelaAparecendo(1);
      mostrarObjetivo();
    },
    aoMostrar: (estaVisivel) => barraDoMenu.mostrarOpcoesDeCasa(estaVisivel), aoSair: () => trocarDeCena(false) });
  let quarto = null; // a casa por dentro, criada na primeira vez que ele entra
  let estaNoQuarto = false;
  let estaPartindo = false; // correndo para a ilha 1
  let tempoDaTrocaDeCena = -1; // -1: não está trocando
  let vaiEntrarNoQuarto = false;
  // Bilhetes da macaquinha (versão 1.0.43, etapa R9)
  const telaDeBilhetes = criarTelaDeBilhetes({
    aoAbrir: () => tocarEstrelaAparecendo(3),
    aoFechar: () => {
      mapa.correio.arrumar(); // o sinal amarelo some depois de lido
      passeio.arrumar();
    },
  });
  // A loja da decoração e o aviso do prêmio ganho (versão 1.0.46, etapa R10)
  const telaDeDecoracao = criarTelaDeDecoracao({
    aoMostrar: (lugar, id) => mapa.decoracao.mostrar(lugar, id), // no quarto tudo é solto (versão 1.0.56)
    aoTocar: () => tocarEstrelaAparecendo(1),
    aoComprar: () => tocarFrutaEscolhida(),
    aoFechar: () => {
      // O que só estava à mostra some
      quarto?.lerMoveis();
      if (!estaNoQuarto) {
        mapa.arrumarDecoracao();
        porJogadorEm(passeio.lerParte().x, Z_DA_TRILHA, 0); // na trilha não há enfeite em cima dele
      } else if (!quarto.estaLivre(jogador.modelo.position.x, jogador.modelo.position.z)) porJogadorEm(CHEGADA_NO_QUARTO.x, CHEGADA_NO_QUARTO.z, 0);
      definirJoystickHabilitado(estaNoQuarto);
      jogador.modelo.visible = true;
      passeio.mostrar(true, !estaNoQuarto);
    },
  });
  publicarIcones();
  const avisoDePremio = criarAvisoDePremio(() => tocarEstrelaAparecendo(3));
  let tempoParaConferirMarcos = 0;
  // Os marcos saem do save: basta olhar de vez em quando. O aviso espera as cenas e as telas abertas
  function atualizarGanhos(segundos) {
    if (salaDeTestes.estaLigada) return;
    tempoParaConferirMarcos -= segundos;
    if (tempoParaConferirMarcos <= 0) {
      tempoParaConferirMarcos = ESPERA_ENTRE_CONFERIR_MARCOS;
      const novos = conferirMarcos();
      if (novos.length > 2) avisoDePremio.mostrar({ icone: 'conquista', titulo: novos.length + ' conquistas!', motivo: 'Pelo que você já fez' });
      else for (const { nome } of novos) avisoDePremio.mostrar({ icone: 'conquista', titulo: 'Conquista!', motivo: nome });
    }
    // Com as ilhas para subir, espera a apresentação delas acabar (versão 1.1.7, pedido do dono: sem bônus nela)
    const vaiSubirIlha = tempoParaAIlhaSubir > 0 && !vaiVoltarAoHub();
    if (!vaiSubirIlha && !estaApresentando(apresentacao) && !cenaDaIlhaNova.estaAcontecendo()) avisoDePremio.mostrarProximo();
  }
  // ---------- Editor de mapas (versão 1.1.13; editorDeMapas.js) ----------
  // Testar é na sala de testes, para nada contar no jogo. A casa e a ponte reta se veem em casa mesmo
  const editorDeMapas = criarEditorDeMapas({
    aoTestar(id) {
      if (id === 'casa' || id === 'ponteReta') aoRecomecar({ pularCamera: true });
      else if (salaDeTestes.estaLigada) testarMapa(id);
      else aoRecomecar({ pularCamera: true, vaiParaOsTestes: true, mapaParaTestar: id });
    },
  });
  function testarMapa(id) {
    const { parte, tipo } = lerFichaDoMapa(id);
    if (parte === 'onda') mapa.pedirMapa(id);
    const ehDeOnda = parte === 'onda' || parte === 'ponte';
    salaDeTestes.ilha = parte === 'macaquinha' ? 'final' : parte === 'vendedor' ? 'vendedor' : tipo;
    irParaIlhaDeTeste(salaDeTestes.ilha, ehDeOnda);
    if (parte === 'vendedor' || parte === 'macaquinha') porJogadorEm(0, 7, Math.PI);
    if (parte !== 'ponte') return;
    mapa.ligarPontesDeTeste(sortearPremios(combate));
    montarAlvos();
  }

  // ---------- Testes, na sala (versão 1.0.63) e no jogo (versão 1.1.11): salaDeTestes.js ----------
  const salaDeTestes = criarSalaDeTestes({
    trocarIlha: irParaIlhaDeTeste,
    soltarBichos(quantidade, tipo) {
      garantirBichos(quantidade, tipo);
      soltarBichosDoChefe(quantidade, null, tipo);
    },
    porBichoNaMao: porBichoDeTesteNaMao,
    vestirBicho: vestirBichoDeTeste,
    // A ilha da macaquinha com a cena pedida (versão 1.0.77); o save está guardado de lado
    verFinal(qualCena) {
      irParaIlhaDeTeste('final');
      porJogadorEm(0, 7, Math.PI);
      comecarEncontro(qualCena);
    },
    tirarRoupa,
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
    // Os golpes escolhidos na sala (versão 1.1.18; ordensDaSala.js)
    lerGolpesDoChefe: () => mapa.chefe?.ficha.golpes ?? [],
    golpesDosBichos: GOLPES_DOS_BICHOS,
    // Sem luta, ela começa na hora, sem a apresentação
    mandarChefe(golpe) {
      if (tempoDesmaiado >= 0) return;
      if (estaApresentando(apresentacao)) {
        cortarApresentacao();
        soltarChefeDaApresentacao();
      } else if (!mapa.chefe.estaLutando || mapa.chefe.estado.ehDerrota) {
        this.chamarChefe();
        cortarApresentacao();
        soltarChefeDaApresentacao();
      }
      mandarGolpe(mapa.chefe, golpe);
    },
    // Quem já está na ilha dá o golpe; sem ninguém daquele tipo, pula um do mar
    mandarBicho(golpe) {
      const { mobs, estaGuardado } = mapa.mobsDoMapa;
      const temAlguem = mobs.some((mob) => mob.idDoTipo === golpe.tipo && mob.modelo.visible && mob.vida > 0 && !mob.capturado && !mob.estaNocauteado && !estaGuardado(mob));
      if (!temAlguem) this.soltarBichos(1, golpe.tipo);
      ordens.golpeDoBicho = golpe;
    },
    adiantarFase: () => adiantarFase(mapa.chefe),
    encherVida() {
      combate.vida = combate.vidaMaxima;
    },
    cairNoMar() {
      if (tempoDesmaiado < 0) comecarDesmaio();
    },
    sair: () => aoRecomecar({ pularCamera: true }),
    abrirSala() {
      if (estaAtiva && tempoDesmaiado < 0) aoRecomecar({ pularCamera: true, vaiParaOsTestes: true });
    },
    abrirEditor: () => editorDeMapas.abrir(),
    fecharBarra: () => barraDoMenu.fechar(),
    lerOndeEsta() {
      if (tempoDesmaiado >= 0 || encontro.fase) return 'outra';
      if (etapaDaIlha === 'onda') return 'onda';
      return mapa.chefe?.estaLutando ? 'chefe' : 'outra';
    },
    podePularParaOChefe,
    vencerAOnda() {
      if (etapaDaIlha !== 'onda' || tempoDesmaiado >= 0) return;
      pararAOnda();
      vencerAOnda();
    },
    // A ilha onde ele está vira a do chefe do tema, na hora
    pularParaOChefe() {
      if (!podePularParaOChefe()) return;
      const jaGanhouOPremio = etapaDaIlha === 'travessia';
      pararAOnda();
      guardarQuemSobrou();
      mapa.projeteis.limpar(true);
      tempoParaAIlhaSubir = -1;
      gaiola.esconder();
      mapa.virarIlhaDoChefe(jaGanhouOPremio);
      mapa.chefe = mapa.chefesPorIlha[mapa.lerDonoDaIlha()];
      const { x, z } = mapa.lerCentroDaIlha();
      porJogadorEm(x, z + 3, Math.PI);
      chegarNaIlhaDoChefe();
    },
  });
  // Só nas ilhas das ondas
  function podePularParaOChefe() {
    return tempoDesmaiado < 0 && !encontro.fase && (etapaDaIlha === 'onda' || etapaDaIlha === 'travessia') && !mapa.ehIlhaDoChefe();
  }
  // A onda acaba sem ninguém morrer: não sobra bicho para chegar nem para contar
  function pararAOnda() {
    cortarApresentacao();
    mobsParaApresentar.length = 0;
    mobsDaOnda.clear();
    tempoAteAOnda = -1;
    ondaJaComecou = true;
  }
  function vestirBichoDeTeste() {
    tirarRoupa();
    garantirBichos(1, salaDeTestes.bicho);
    const [bicho] = pegarGuardados(mapa.mobsDoMapa, salaDeTestes.bicho, 1);
    bicho.serPego();
    const { x, y, z } = jogador.modelo.position;
    bicho.posicionarPego(x + 0.8, y + 0.4, z, jogador.anguloDoCorpo);
    vestirBicho(combate, bicho);
  }
  function porBichoDeTesteNaMao() {
    const { mobPego } = combate;
    if (mobPego) {
      soltarMobPego(combate, jogador);
      mapa.mobsDoMapa.guardarMob(mobPego.mob);
    }
    garantirBichos(1, salaDeTestes.bicho);
    pegarBichoGuardado(salaDeTestes.bicho);
  }
  function tirarRoupa() {
    const vestido = despirBicho(combate, avisosDaRoupa);
    if (vestido) mapa.mobsDoMapa.guardarMob(vestido.mob);
  }
  // Faltou bicho guardado: cria mais na hora
  function garantirBichos(quantidade, tipo) {
    const { mobs, estaGuardado, criarMais, guardarMortos } = mapa.mobsDoMapa;
    guardarMortos();
    const faltam = quantidade - mobs.filter((mob) => mob.idDoTipo === tipo && estaGuardado(mob)).length;
    if (faltam <= 0) return;
    criarMais(tipo, faltam).forEach(ligarMob);
    montarAlvos();
  }
  function irParaIlhaDeTeste(tipo, ehDeOnda = false) {
    encontro.fase = null; // estava na ilha da macaquinha
    esconderCena();
    cortarApresentacao();
    prepararArcade(); // esconde o chefe, os tiros e o resto da luta de antes
    mapa.mobsDoMapa.guardarTodos(true);
    esquecerGolpesPedidos();
    mapa.irParaIlhaDeTeste(tipo, ehDeOnda, salaDeTestes.chefe);
    criarChefesQueFaltam(mapa);
    montarAlvos();
    mapa.chefe = mapa.chefesPorIlha[mapa.lerDonoDaIlha()] ?? mapa.chefe; // a da macaquinha não tem
    numeroDaIlha = tipo === 'navio' ? ILHA_DO_KRAKEN : 1;
    etapaDaIlha = 'testes';
    contextoDosInimigos.ritmoDosMobs = medirRitmoDaIlha(numeroDaIlha);
    porJogadorEm(0, 3, Math.PI);
    mostrarObjetivo();
  }

  // Ilha do vendedor (versão 1.0.59; GDD 9.0.59)
  const botaoDoVendedor = document.getElementById('botaoDoVendedor');
  let bolha = null;
  const telaDoVendedor = criarTelaDoVendedor({
    aoEscolher() {
      tocarEstrelaAparecendo(1);
      jogador.anguloDoCorpo = jogador.modelo.rotation.y = 0;
    },
    aoComprar(coisa) {
      if (!comprarDoVendedor(coisa, combate)) return false;
      tocarFrutaEscolhida();
      return true;
    },
    aoFechar: fecharLojaDoVendedor,
  });
  botaoDoVendedor.addEventListener('click', abrirLojaDoVendedor);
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
  // No combo no ar (versão 1.1.26) golpe e tiro o acertam como se ele estivesse no chão: só o pulo comum passa por cima
  const lerAlturaParaApanhar = () => (combate.comboNoAr ? combate.comboNoAr.deOnde : jogador.modelo.position.y);
  const contextoDosInimigos = {
    posicaoDoJogador: jogador.modelo.position,
    limiteDoMapa: 0,
    obstaculos: [],
    estaNaLama: (x, z) => Boolean(mapa.ehLamaNoChao?.(x, z)), // o bicho também fica lento (versão 1.0.48)
    mobsDoMapa: null,
    lerCentroDaIlha: () => mapa.lerCentroDaIlha(),
    lerChefe: () => mapa.chefe,
    ritmoDosMobs: 1, // velocidade dos mobs na ilha (versão 1.0.34, arcade.js)
    // O ataque do peixe: bolhas, uma de cada vez (versão 1.1.1, tirosDosMobs.js)
    comecarSopro: (mob) => (mob.regras.soltaJato ? mapa.jatos.comecar(mob) : comecarSopro(mob, numeroDaIlha, contextoDosInimigos.chefeEstaLutando)),
    soprar(mob, segundos) {
      // O jato do bochechudo (versão 1.1.7, jatoDeAgua.js)
      if (mob.regras.soltaJato) {
        const espirrou = mapa.jatos.soprar(mob, segundos, jogador.modelo.position, tempoDesmaiado < 0, (x, z) => ferirDeLeve(x, z, true), lerAlturaParaApanhar());
        if (espirrou) tocarJatoDeAgua();
        return espirrou;
      }
      const sairam = tempoDesmaiado < 0 && mapa.projeteis ? soprarBolhas(mapa.projeteis, mob, segundos) : 0;
      if (sairam > 0) tocarBolhaSoprada();
      return sairam;
    },
    // Um mob saiu do mar pulando (versão 1.0.11): espirro d'água onde ele saiu
    espirrarAgua(x, z) {
      espirrosDeAgua.emitir(x, NIVEL_DO_MAR, z, ESPIRRO_AO_SAIR);
    },
    // origemY: altura dos pés de quem atacou (andares); sem ela, o chão do andar 0
    // emSequencia: segunda patada da garra rápida (acerta mesmo logo depois da primeira)
    // lancaLonge / atordoa: golpes fortes (eram dos chefes; ficam para mobs futuros, combate.js)
    ferirJogador(dano, origemX, origemZ, tremor = 0.08, origemY = undefined, emSequencia = false, lancaLonge = false, atordoa = false, golpes = GOLPES_DO_PROJETIL) {
      if (tempoDesmaiado >= 0) return false; // desmaiado não leva mais dano
      if (salaDeTestes.estaInvencivel) return false;
      // Um no alto (pedra, coqueiro) e o outro embaixo: o ataque não alcança
      if (Math.abs((origemY ?? obterAlturaDoChao(origemX, origemZ)) - lerAlturaParaApanhar()) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) return false;
      // A bolha do vendedor segura o golpe inteiro (versão 1.0.59)
      if (combate.temBolha && (combate.tempoSemDano <= 0 || emSequencia)) {
        combate.temBolha = false;
        combate.tempoSemDano = TEMPO_SEM_DANO_DA_BOLHA;
        bolha.estourar();
        tocarQuiqueNaConcha();
        tremerCamera(tremor);
        return false;
      }
      const vidaAntes = combate.vida;
      if (!causarDanoNoJogador(combate, jogador, dano, origemX, origemZ, emSequencia, lancaLonge, atordoa, golpes)) return false;
      {
        const posicao = jogador.modelo.position;
        numerosDeDano.mostrar(posicao.x, posicao.y + ALTURA_DO_NUMERO_NO_JOGADOR, posicao.z, Math.max(1, vidaAntes - combate.vida), 'jogador');
        tremerCamera(tremor);
        // Versão 1.0.8: "ai!" a cada golpe; o que perde tem o
        // som próprio em comecarDesmaio
        if (!combate.perdeu) tocarDano();
        degrauDoGolpe = 0; // apanhou: a escadinha do som volta ao começo
      }
      return true;
    },
  };

  // Chefes que não saem em toda partida (versão 1.0.47): o modelo só é criado quando ele pode sair pela primeira vez
  function criarChefesQueFaltam(mapaDeAgora) {
    if (!mapaDeAgora.chefes) return;
    const donos = mapaDeAgora.lerDonosDaPartida();
    for (const [tipo, ficha] of Object.entries(FICHAS_DE_ALGUMAS_PARTIDAS)) {
      if (!donos.includes(tipo) || mapaDeAgora.chefesPorIlha[tipo]) continue;
      const chefe = criarChefe(ficha, mapaDeAgora.cena, OPCOES_DOS_MAPAS, contextoDoChefe);
      ligarEventosDoChefe(chefe);
      mapaDeAgora.chefesPorIlha[tipo] = chefe;
      mapaDeAgora.chefes.push(chefe);
    }
    esquecerRuidos(); // as texturas dos chefes já estão pintadas
  }

  // O que cada bicho avisa (golpes, captura, morte)
  function ligarMob(mob) {
    mob.aoLevarGolpe = (golpes) => {
      // O número do dano (versão 1.0.29); o bicho jogado: número forte
      numerosDeDano.mostrar(mob.x, mob.modelo.position.y + ALTURA_DO_NUMERO_NO_MOB * (mob.escala || 1), mob.z, golpes, golpes >= GOLPES_DO_BICHO_JOGADO_NO_MOB ? 'forte' : 'mob');
      tocarTapa();
    };
    // Tapa (versão 1.0.34): deixa tonto sem dano: sem número
    mob.aoLevarTapa = () => {
      tocarTapa();
    };
    // Capturar (só o nocauteado, pelo tapa; versão 1.0.12) conta como derrotar para a onda;
    // perdido (o jogador apanhou), volta a contar. Jogado no mar, some (aoMorrer).
    // (O derrotado pelo bicho não vira mais o bicho novo desde a versão 1.0.12: fica nocauteado.)
    mob.aoSerCapturado = (mobCapturado) => {
      if (!mobsDaOnda.has(mobCapturado)) return;
      capturadosNaOnda.add(mobCapturado);
      contarMobDaOnda(mobCapturado);
    };
    mob.aoSerSoltoPeloJogador = (mobSolto) => {
      const temOndaLutando = etapaDaIlha === 'onda' && ondaJaComecou;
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
        // O bicho jogado chegou: bola de fogo, fumaça, onda no chão, tremor e "bum"
        bolasDeFogo.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_EXPLOSAO);
        nuvensDeFumaca.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_EXPLOSAO * 0.7);
        ondasDeImpacto.emitir(mob.x, jogador.modelo.position.y, mob.z);
        tremerCamera(TREMOR_DA_EXPLOSAO);
        tocarExplosao();
      } else nuvensDeFumaca.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_FUMACA_DO_MOB);
      mob.caiuNoMar = false;
      mob.explodiu = false;
      if (mobsDaOnda.has(mob)) contarMobDaOnda(mob);
    };
  }

  // Liga os avisos do mapa recém-criado (golpes, mortes, ilhas)
  function ligarMapaNovo(novoMapa) {
    // Chefe (versão 1.0.28): um de cada tipo por mapa de ilhas
    if (novoMapa.lerCentroDaIlha) {
      // Um chefe por tipo de ilha (versão 1.0.33); mapa.chefe é o da ilha onde se luta
      novoMapa.chefeTropical = criarChefe(FICHA_DA_TAMARUTACA, novoMapa.cena, OPCOES_DOS_MAPAS, contextoDoChefe);
      novoMapa.chefeVulcanico = criarChefe(FICHA_DA_MOREIA, novoMapa.cena, OPCOES_DOS_MAPAS, contextoDoChefe);
      novoMapa.chefeDoGelo = criarChefe(FICHA_DA_FOCA_LEOPARDO, novoMapa.cena, OPCOES_DOS_MAPAS, contextoDoChefe); // versão 1.0.37
      novoMapa.kraken = criarChefe(FICHA_DO_KRAKEN, novoMapa.cena, OPCOES_DOS_MAPAS, contextoDoChefe); // versão 1.0.40
      novoMapa.chefes = [novoMapa.chefeTropical, novoMapa.chefeVulcanico, novoMapa.chefeDoGelo, novoMapa.kraken];
      novoMapa.chefesPorIlha = { tropical: novoMapa.chefeTropical, vulcanica: novoMapa.chefeVulcanico, gelo: novoMapa.chefeDoGelo, navio: novoMapa.kraken };
      novoMapa.projeteis = criarProjeteis(novoMapa.cena, OPCOES_DOS_MAPAS, {
        ferir: ferirDeLeve,
        aoChefeAtirar: (angulo) => avisarTiroAoRosto(novoMapa.chefe, angulo),
        aoEstourar: (x, y, z) => nuvensDeFumaca.emitir(x, y, z, 0.5),
        aoEstourarComBicho: estouroDosTiros.estourar,
        acertarComBolha: (tiro) => bolhasDoJogador.acertarComBolha(tiro),
        acharPerseguido: (tiro) => bolhasDoJogador.acharPerseguido(tiro),
      });
      novoMapa.jatos = criarJatosDeAgua(novoMapa.cena, OPCOES_DOS_MAPAS, { espirrar: (x, y, z) => espirrosDeAgua.emitir(x, y, z, 0.35) });
      esquecerRuidos(); // as texturas dos chefes já estão pintadas (versão 1.0.67)
      novoMapa.chefes.forEach(ligarEventosDoChefe);
      novoMapa.chefe = novoMapa.chefeTropical;
      novoMapa.chaoQuente = criarChaoQuente(novoMapa.cena, {
        aoQueimar: tocarChaoQueimando,
        ferir: (x, z) => contextoDosInimigos.ferirJogador(1, x, z, 0.08, undefined, false, PULINHO_NO_CHAO_QUENTE, false, GOLPES_DO_CHAO_QUENTE),
      });
    }
    // Pedras e coqueiros destrutíveis (versão 1.0.18): cada golpe faz poeira e o baque; o 3º quebra
    const objetos = novoMapa.objetosDestrutiveis;
    if (objetos) {
      objetos.aoBater = (objeto) => {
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
        tremerCamera(0.15);
      };
    }
    bolha = criarBolha(novoMapa.cena);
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
    novoMapa.mobsDoMapa.mobs.forEach(ligarMob);
    // Ilhas (versão 1.0.7): a passagem terminou de subir; o jogador chegou na ilha nova
    novoMapa.avisos.aoLigar = () => {
      if (tempoDesmaiado >= 0) return;
      mostrarObjetivo();
    };
    novoMapa.avisos.aoChegarNaNova = () => {
      if (salaDeTestes.estaLigada) return; // atravessou uma ponte de teste (versão 1.1.13): nada começa
      if (tempoDesmaiado >= 0) return;
      if (novoMapa.estaNaIlhaFinal?.()) {
        comecarEncontro(); // a ilha da macaquinha (versão 1.0.26): sem ondas
        return;
      }
      if (novoMapa.estaNaIlhaDoVendedor?.()) {
        chegarNoVendedor();
        return;
      }
      numeroDaIlha = novoMapa.lerNumeroDaIlha();
      if (estaPartindo) {
        estaPartindo = false;
        passeio.parar();
      }
      passeio.mostrar(false); // a casa ficou para trás: daqui em diante, joystick
      definirJoystickHabilitado(true);
      contextoDosInimigos.ritmoDosMobs = medirRitmoDaIlha(numeroDaIlha);
      novoMapa.chefe = novoMapa.chefesPorIlha[novoMapa.lerDonoDaIlha()];
      if (novoMapa.ehIlhaDoChefe() || novoMapa.ehEncontroRaro()) chegarNaIlhaDoChefe();
      else chegarNaIlhaDeOnda();
    };
    return novoMapa;
  }

  // Atalho de teste: index.html?ilhas=abismo libera até essa ilha no hub (várias, separadas por vírgula); lama: a Tropical
  // com o encontro raro do Crocodilo-marinho; tropical: sem ele
  const lerIlhasDoEndereco = () => (new URLSearchParams(window.location.search).get('ilhas') || '').split(',').filter((tipo) => tipo === 'lama' || NOMES_DAS_ILHAS[tipo]);
  // Com "vendedor" na lista, a ilha dele vem já na primeira bifurcação
  const separarVendedor = (tipos) => ({ primeiras: tipos.filter((tipo) => tipo !== 'vendedor'), vendedorJa: tipos.includes('vendedor') });

  function montarAlvos() {
    // O chefe (versão 1.0.28) é alvo como um mob: o tapa, e o bicho da mão o acham
    // (os dois da lista: o que não está lutando fica escondido e não pode ser acertado)
    // Os tentáculos do Kraken (versão 1.0.40) são alvos também
    const chefes = [...(mapa.chefes || []), ...(mapa.kraken?.extras.tentaculos || [])];
    alvosDosGolpes = [...mapa.mobsDoMapa.mobs, ...chefes, ...(mapa.objetosDestrutiveis?.objetos || [])];
    alvosDoTapa = [...mapa.mobsDoMapa.mobs, ...chefes];
    inimigosDaIlha = [...mapa.mobsDoMapa.mobs, ...chefes];
  }

  // Monta (ou reaproveita) o mapa pedido e liga tudo nele
  function prepararMapa(idDoMapa) {
    if (!mapasCriados[idDoMapa]) mapasCriados[idDoMapa] = ligarMapaNovo(CRIADORES_DOS_MAPAS[idDoMapa]());
    if (mapa) mapa.cena.remove(jogador.modelo);
    mapa = mapasCriados[idDoMapa];
    definirTerreno(mapa.arena || null); // as ilhas, a passagem, as pedras e os coqueiros (versão 1.0.7)
    mapa.cena.add(jogador.modelo);
    mapa.cena.add(rastroDoGolpe.malha);
    limparRastroDoGolpe(rastroDoGolpe);
    // Ilhas sorteadas (versão 1.0.37); a primeira é sempre a tropical (versão 1.0.80)
    mapa.reiniciar?.({ temVendedor: foiSolto(acharMorador('eremita')), ...separarVendedor(lerIlhasDoEndereco()) });
    criarChefesQueFaltam(mapa);
    // Arcade: os mobs do mapa somem; eles voltam aos poucos, nas ondas
    mapa.mobsDoMapa.guardarTodos();

    contextoDosInimigos.limiteDoMapa = mapa.limite;
    contextoDosInimigos.obstaculos = mapa.obstaculos;
    contextoDosInimigos.mobsDoMapa = mapa.mobsDoMapa;
    montarAlvos();

    // Só para testes automáticos (index.html?depurar): deixa ler o estado do mapa
    if (new URLSearchParams(window.location.search).has('depurar')) {
      window.depuracaoDoMapa = {
        mapa, jogador, camera, lerCombate: () => combate, contextoDosInimigos,
        gaiola, passeio, partirDeCasa, telaDoVendedor, lerQuarto: () => quarto,
        abertura, encontro, comecarEncontro, salaDeTestes,
        lerIlha: () => ({ numeroDaIlha, passo: mapa.lerPassoDoTema(), premio: mapa.lerPremioDaIlha(), ondaJaComecou, totalDaOnda, mortosNaOnda, fase: mapa.lerFase(), etapaDaIlha }),
        chefes: mapa.chefes, chaoQuente: mapa.chaoQuente, lerTempoDaPartida: () => segundosDaPartida,
      };
    }
  }
  // Partículas na cena do mapa atual (entrada na missão)
  function colocarEfeitosNaCena() {
    ondasDeImpacto.colocarNaCena(mapa.cena);
    estouroDosTiros.colocarNaCena(mapa.cena);
    nuvensDeFumaca.colocarNaCena(mapa.cena);
    bolasDeFogo.colocarNaCena(mapa.cena);
    espirrosDeAgua.colocarNaCena(mapa.cena);
    coracoes.colocarNaCena(mapa.cena);
  }

  // Pisca enquanto a vida extra ou a concha o protegem (versão 1.0.82: depois de um golpe comum, não há proteção)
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
    telaDoFim.hidden = true;
    voltarDoEncontro();
  });
  function voltarDoEncontro() {
    encontro.fase = 'voltando';
    encontro.tempo = 0;
    avisoDePular.hidden = true;
    escurecerTela('');
  }


  // Objetivo (ex.: "Ilha 2 · Onda 1/3: 0/4") no canto esquerdo: sempre na tela, meio transparente
  // (versão 0.20.38); quando muda, acende um instante (animação do CSS).
  function mostrarObjetivo() {
    objetivoDaMissao.hidden = false;
    const ilhaVencida = etapaDaIlha === 'travessia' && !encontro.fase;
    objetivoDaMissao.textContent = (ilhaVencida ? '✓ ' : '') + escreverObjetivo();
    objetivoDaMissao.classList.toggle('cumprida', ilhaVencida);
    objetivoDaMissao.classList.remove('mostrando');
    void objetivoDaMissao.offsetWidth; // reinicia a animação
    objetivoDaMissao.classList.add('mostrando');
  }

  // Duas ilhas subiram: ele escolhe para qual vai (versão 1.0.49)
  const temEscolhaDeIlha = () => mapa.lerProximasIlhas?.().length > 1;

  // Texto do objetivo: "Ilha 1 de 3 · Onda 2 de 2: 1/3"; vencida, "Ilha 1 de 3 · Escolha o prêmio!"
  function escreverObjetivo() {
    if (encontro.fase) return 'Ilha da macaquinha · Chegue perto dela!';
    if (salaDeTestes.estaLigada) return 'Sala de testes · ' + escreverNomeDoChefe();
    if (estaNoQuarto) return 'Dentro de casa · Arraste para andar';
    if (numeroDaIlha === 0) return escreverObjetivoDoHub();
    const ehDoChefe = mapa.ehIlhaDoChefe();
    const ilha = (etapaDaIlha === 'vendedor' ? 'Vendedor' : ehDoChefe ? ILHAS_DA_FILA[numeroDaIlha - 1].nome : 'Ilha ' + mapa.lerPassoDoTema() + ' de ' + ILHAS_ANTES_DO_CHEFE) + ' · ';
    if (etapaDaIlha === 'vendedor' && mapa.lerFase() !== 'ligadas') return ilha + 'Veja a loja dele!';
    if (etapaDaIlha === 'onda' && !ondaJaComecou) return ilha + 'Prepare-se!';
    if (etapaDaIlha === 'onda') return ilha + 'Onda ' + ondaDaIlha + ' de ' + ONDAS_POR_ILHA + ': ' + mortosNaOnda + '/' + totalDaOnda;
    if (etapaDaIlha === 'chefe') return (mapa.ehEncontroRaro() ? 'Encontro raro: ' : ilha + 'Chefe: ') + escreverNomeDoChefe();
    if (gaiola?.estaPendente()) {
      const { nome, artigo } = gaiola.lerMorador();
      const amigo = artigo.toLowerCase() + ' ' + nome.toLowerCase();
      if (gaiola.estaFechada()) return ilha + 'Solte ' + amigo + '!';
      return ilha + (gaiola.jaAbriu() ? artigo + ' ' + nome.toLowerCase() + ' ' + (gaiola.lerMorador().destino ?? 'vai morar com você!') : 'Vencida!');
    }
    if (mapa?.lerFase() !== 'ligadas') return ilha + (ehDoChefe ? 'Completa!' : 'Vencida!');
    return ilha + (temEscolhaDeIlha() ? 'Escolha o prêmio!' : ehDoChefe ? 'Siga a passagem!' : 'Siga até o chefe!');
  }

  // Nas ilhas da fila (versão 1.1.29): quem mora nela, e se ele já a completou
  function escreverObjetivoDoHub() {
    const { id, nome, ehIlha } = estaPartindo ? PARTES_DO_HUB.find((parte) => parte.id === mapa.lerBioma()) : passeio.lerParte();
    if (!ehIlha) return 'Casa · ' + (daParaMelhorar() ? 'Use as moedas na ostra!' : 'Deslize para os lados');
    const indice = acharNaFila(id);
    if (cenaDaIlhaNova.estaAcontecendo()) return passeio.lerParte().nome + (liberouOutra ? ' · Completa!' : ' · Liberada!');
    if (indice >= mapa.contarLiberadas()) return nome + ' · Bloqueada';
    return (indice < contarIlhasVencidas() ? '✓ ' : '') + nome + ' · Chefe: ' + escreverNomeDoChefe(ILHAS_DA_FILA[indice].chefe);
  }

  // "MOREIA" → "Moreia"
  function escreverNomeDoChefe(nome = mapa.chefe.ficha.nome) {
    return nome.charAt(0) + nome.slice(1).toLowerCase();
  }

  // ---------- Prêmios (versão 1.1.5, pedido do dono; GDD 9.1.5) ----------

  // As duas moedas, na tela de início e na do fim
  function mostrarSaldo(lugar) {
    lugar.replaceChildren(...['moedas', 'conchas'].flatMap((qual) => [criarIcone(qual), String(lerSaldo(qual))]));
  }

  // Venceu a onda ou o chefe: ganha o prêmio que escolheu ao vir para esta ilha
  function receberPremioDaIlha() {
    const premio = mapa.lerPremioDaIlha();
    if (!premio || tempoDesmaiado >= 0) return;
    avisoDePremio.mostrar(ganharPremio(premio, mapa.ehIlhaDoChefe() || mapa.ehEncontroRaro(), combate));
  }

  // Os bichos que sobraram somem numa fumaça (o da mão fica)
  function guardarQuemSobrou() {
    for (const mob of mapa.mobsDoMapa.mobs) {
      if (mob.modelo.visible && !mob.capturado && !mapa.mobsDoMapa.estaGuardado(mob)) nuvensDeFumaca.emitir(mob.x, mob.modelo.position.y, mob.z, TAMANHO_DA_FUMACA_DO_MOB);
    }
    mapa.mobsDoMapa.guardarTodos(true);
  }

  // Primeira vitória contra um chefe que prendia alguém: a gaiola cai do céu
  function chamarGaiola(nomeDoChefe) {
    const prisioneiro = acharPrisioneiro(nomeDoChefe);
    if (prisioneiro && tempoDesmaiado < 0) gaiola.chamar(prisioneiro, ESPERA_PARA_A_GAIOLA, acharLugarDaGaiola);
  }

  // Na frente do macaquinho, perto do meio da ilha e fora das pedras
  function acharLugarDaGaiola() {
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
      const folga = obterSolidos().reduce((menor, solido) => Math.min(menor, Math.hypot(x - solido.x, z - solido.z) - solido.raio - gaiola.raio), 1);
      const pertoDele = Math.max(0, 1.8 - Math.hypot(x - posicao.x, z - posicao.z));
      // Folga das pedras primeiro; depois, na frente dele do jeito que a câmera olha (o norte)
      const nota = Math.max(0, 0.3 - folga) * 20 + pertoDele * 10 + Math.min(i, 16 - i) * 0.1;
      if (nota >= menorNota) continue;
      menorNota = nota;
      melhor = { x, z };
    }
    return { ...melhor, y: 0 };
  }

  // Vida extra: em vez de perder, levanta com metade da vida (uma vez por nível da melhoria, em cada partida)
  function usarVidaExtra() {
    combate.vidasExtras -= 1;
    combate.perdeu = false;
    combate.vida = Math.ceil(combate.vidaMaxima / 2); // metade (versão 1.0.84, pedido do dono; era cheia)
    combate.tempoSemDano = TEMPO_SEM_DANO_DA_VIDA_EXTRA;
    combate.tempoAtordoado = 0;
    const posicao = jogador.modelo.position;
    coracoes.soltar(posicao.x, posicao.y + 1.2, posicao.z, 4);
    ondasDeImpacto.emitir(posicao.x, posicao.y, posicao.z);
    tocarFrutaEscolhida();
  }

  function atualizarCoisasDeCasa(segundos) {
    const centro = mapa.lerCentroDaIlha();
    const posicaoX = jogador.modelo.position.x - centro.x;
    const posicaoZ = jogador.modelo.position.z - centro.z;
    mapa.correio.atualizar(segundos);
    mapa.arrumador.atualizar(segundos);
    mapa.virarMacaquinhaEmCasa(posicaoX, posicaoZ, segundos);
  }

  // ---------- Em casa (versão 1.0.53, passeioEmCasa.js; GDD 9.0.53) ----------

  // O que dá para tocar na parte de agora (ou no quarto)
  function listarCoisasDeCasa(parte) {
    if (estaNoQuarto) return [];
    const conversas = mapa.correio.listar().map((quem) => {
      const { x, z } = quem.lugar;
      return {
        parte: 'casa',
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
      { parte: 'casa', nome: 'Melhorias', temNovidade: daParaMelhorar(), x: LUGAR_DA_OSTRA.x, altura: 1.6, z: LUGAR_DA_OSTRA.z, usar: () => telaDeMelhorias.abrir() },
      { parte: 'casa', nome: 'Toque para começar', ehDica: true, x: 0, altura: 1.5, z: -7, usar: () => partirDeCasa(ILHAS_DA_FILA[mapa.contarLiberadas() - 1].id) }, // sem botão (versão 1.1.9): a mais nova
    ];
    const ilhas = PARTES_DO_HUB.filter(({ ehIlha }) => ehIlha).map(({ id, x }, i) => {
      const estaLiberada = i < mapa.contarLiberadas();
      return {
        parte: id, nome: estaLiberada ? 'Toque para jogar' : 'Complete a ilha anterior', ehDica: true, x, altura: 1.5, z: -7,
        usar: () => (estaLiberada ? partirDeCasa(id) : negarIlha()),
      };
    });
    return [...conversas, ...fixas, ...ilhas].filter((coisa) => coisa.parte === parte);
  }
  // Tocou numa bloqueada
  function negarIlha() {
    tocarQuiqueNaConcha();
    tremerCamera(0.05);
  }
  const daParaDeslizarEmCasa = () => mapa.estaNoHub() && !estaNaTelaDeInicio && !estaNoQuarto && !estaPartindo && !cenaDaIlhaNova.estaAcontecendo() && tempoDaTrocaDeCena < 0;
  // A loja e a grade (versão 1.0.56), da ilha ou do quarto
  function abrirLoja() {
    const arrumador = estaNoQuarto ? quarto.arrumador : mapa.arrumador;
    arrumador.abrir(camera, estaNoQuarto ? { x: 0, menor: -VISTA_DO_QUARTO, maior: VISTA_DO_QUARTO } : { x: 0, menor: -VISTA_DE_CASA_AO_ARRUMAR, maior: VISTA_DE_CASA_AO_ARRUMAR });
    telaDeDecoracao.abrir(estaNoQuarto ? LUGARES_DO_QUARTO : LUGARES_DA_DECORACAO, 'Arrumar', arrumador);
    jogador.modelo.visible = false; // ele taparia os enfeites e os quadradinhos
    definirJoystickHabilitado(false);
    passeio.mostrar(false);
  }
  // Corre até a ilha escolhida na fila e, pela ponte, até a primeira da partida; lá o joystick volta (aoChegarNaNova)
  function partirDeCasa(id) {
    const { x } = PARTES_DO_HUB.find((parte) => parte.id === id);
    const falta = x - jogador.modelo.position.x;
    if (Math.abs(falta) > CORRIDA_MAXIMA_ATE_A_ILHA) porJogadorEm(x - Math.sign(falta) * CORRIDA_MAXIMA_ATE_A_ILHA, Z_DA_TRILHA, jogador.anguloDoCorpo);
    mapa.comecarPartidaNoBioma(id);
    montarAlvos(); // as pedras da ilha nova
    estaPartindo = true;
    mostrarObjetivo();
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
  // A ilha que ele acabou de liberar (versão 1.1.32)
  const cenaDaIlhaNova = criarCenaDaIlhaNova({
    lerFila: () => mapa.fila,
    levarMacaquinha: (segundos, x, y) => cenas.passarPeloMar(segundos, x, y),
    aoSairDoMar(x) {
      espirrosDeAgua.emitir(x, NIVEL_DO_MAR, Z_DA_TRILHA + ONDE_O_TENTACULO_PASSA, 2);
      tocarSplash(true);
    },
    aoSumirNoMar() {
      cenas.terminar();
      definirExpressao(jogador.juntas.rosto, 'bravo');
    },
    aoSubirPonte() {
      tocarTerremoto();
      tremerCamera(0.12);
    },
    aoEspirrar(x) {
      espirrosDeAgua.emitir(x, NIVEL_DO_MAR, Z_DA_TRILHA + (Math.random() < 0.5 ? -2.6 : 2.6), 0.6);
    },
    aoLigarPonte(id) {
      tocarBaqueDeMadeira();
      tremerCamera(0.1);
      liberouOutra = false; // a placa passa a falar da nova
      passeio.irPara(id);
    },
    aoColorir: () => tocarFrutaEscolhida(),
    aoAcabar() {
      cenas.terminar();
      definirExpressao(jogador.juntas.rosto, 'normal');
      passeio.mostrar(true);
      mostrarObjetivo();
    },
  });
  function comecarCenaDaIlhaNova(id) {
    passeio.mostrar(false);
    definirExpressao(jogador.juntas.rosto, 'bocaAberta'); // é ela lá no mar!
    mapa.cena.add(cenas.palco);
    cenas.preparar(1); // o tentáculo
    cenas.comecarPassagem(mapa.macaquinha, Z_DA_TRILHA + ONDE_O_TENTACULO_PASSA);
    cenaDaIlhaNova.comecar(id, PARTES_DO_HUB.find((parte) => parte.id === id).x);
    mostrarObjetivo();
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
      const { x, z } = mapa.lerProximasIlhas()[0];
      const estaNaTrilha = posicao.z > Z_DA_TRILHA - 1;
      if (estaNaTrilha && Math.abs(posicao.x - x) > 0.6) passeio.andarAte(x, Z_DA_TRILHA, VELOCIDADE_AO_PARTIR);
      else passeio.andarAte(x, mapa.lerFase() === 'ligadas' ? z : ENTRADA_DA_PASSAGEM, VELOCIDADE_AO_PARTIR); // na beira, espera a ponte
      segundosDaPartida += segundos;
    }
    if (cenaDaIlhaNova.estaAcontecendo()) cenaDaIlhaNova.atualizar(segundos);
    passeio.atualizar(segundos, mapa.limite);
    atualizarCoisasDeCasa(segundos);
    mapa.atualizarCenario(posicao, segundos, camera); // chegando na ilha 1, avisa aoChegarNaNova
    if (estaPartindo || !mapa.estaNoHub()) enquadrarJogador(camera, posicao, segundos);
    else enquadrarParteDeCasa(camera, cenaDaIlhaNova.estaAcontecendo() ? cenaDaIlhaNova.lerCentroDaCamera() : passeio.lerCentroDaCamera(), segundos);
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
    contextoDosInimigos.chefeEstaLutando = false;
    mapa.chefes?.forEach(esconderChefe);
    mapa.chaoQuente?.apagar();
    mapa.projeteis?.limpar();
    ataqueDoMar.parar();
    barraDoChefe.esconder();
    numeroDaIlha = 0;
    ondaJaComecou = false;
    tempoParaAIlhaSubir = -1;
    totalDaOnda = 0;
    mortosNaOnda = 0;
    mobsDaOnda.clear();
    tempoAteAOnda = -1;
    perderPremios(combate); // só valem na partida
    botaoDoVendedor.hidden = true;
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
  }
  // O jogo espera; ele, o bicho da mão e o vendedor se mexem
  function atualizarLojaDoVendedor(segundos) {
    const centro = mapa.lerCentroDaIlha();
    animarPersonagem(jogador.juntas, jogador.estadoDaAnimacao, segundos, 0, 0);
    atualizarMobPego(combate, jogador);
    mapa.lerVendedor().atualizar(segundos, ONDE_SE_COMPRA.x, ONDE_SE_COMPRA.z);
    const { x, y, distancia } = ENQUADRE_DO_VENDEDOR;
    enquadrarNaLoja(camera, centro.x + x, y, centro.z + LUGAR_DA_BARRACA.z, distancia, 0, segundos);
  }
  // Monta o corpo de novo, com o bicho vestido (ou sem ele)
  function vestirNaIlha() {
    vestirJogador(jogador);
    religarMobPego(combate, jogador);
  }
  // Um bicho aparece já na mão (o do vendedor e o da sala de testes)
  function pegarBichoGuardado(tipo = 'peixe') {
    mapa.mobsDoMapa.guardarMortos();
    const [bicho] = pegarGuardados(mapa.mobsDoMapa, tipo, 1);
    if (!bicho) return false;
    const { x, y, z } = jogador.modelo.position;
    mapa.mobsDoMapa.chamarMob(bicho, x, z, y);
    capturarMob(combate, jogador, bicho);
    return Boolean(combate.mobPego);
  }

  // A onda da ilha: os mobs aparecem em volta do jogador, já correndo (ou voando) atrás dele.
  // A cada ilha as ondas são maiores e os mobs mais apressados (arcade.js).
  function comecarOnda() {
    mapa.mobsDoMapa.guardarTodos(true); // o bicho capturado continua na mão (versão 0.20.70)
    ondaJaComecou = true;
    const quantidade = medirTamanhoDaOnda(numeroDaIlha);
    const escolhidos = escolherMobsDaOnda(mapa.mobsDoMapa, quantidade, numeroDaIlha, contarBochechudos(numeroDaIlha, (mapa.lerPassoDoTema() - 1) * ONDAS_POR_ILHA + ondaDaIlha, quantidade));
    mobsParaApresentar.length = 0;
    // Versão 1.0.29: cada bicho é apresentado uma vez só
    for (const mob of escolhidos) {
      if (!jaFoiApresentado(mob.idDoTipo) && !mobsParaApresentar.some((outro) => outro.idDoTipo === mob.idDoTipo)) mobsParaApresentar.push(mob);
    }
    mobsDaOnda.clear();
    capturadosNaOnda.clear();
    const tempoParado = medirTempoParadoDaIlha(numeroDaIlha);
    const atrasoDoAtaque = medirAtrasoDoAtaqueDaIlha(numeroDaIlha);
    const ocupados = []; // de onde os outros desta leva pularam
    const lugaresOcupados = mapa.mobsDoMapa.mobs.filter((mob) => mob.podeSerAcertado && mob.modelo.visible).map(({ x, z }) => ({ x, z }));
    escolhidos.forEach((mob, indice) => {
      escolherLugarNaIlha(mapa.lerCentroDaIlha(), jogador.modelo.position, mapa.chefe, lugaresOcupados, lugarDoMobDaOnda);
      lugaresOcupados.push({ x: lugarDoMobDaOnda.x, z: lugarDoMobDaOnda.z });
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
    // Sem mobs livres no mapa (não deveria acontecer): já venceu
    if (totalDaOnda === 0) vencerAOnda();
  }

  // Um mob da onda morreu: conta; o último acaba a onda
  function contarMobDaOnda(mob) {
    if (tempoDesmaiado >= 0) return;
    mobsDaOnda.delete(mob);
    mortosNaOnda += 1;
    if (mobsDaOnda.size > 0) mostrarObjetivo();
    else vencerAOnda();
  }

  // Versão 1.1.29 (pedido do dono): são 2 ondas por ilha. Depois da última, as próximas ilhas já sobem
  function vencerAOnda() {
    mapa.projeteis?.limpar(true); // os tiros que sobraram estouram (versão 1.0.42)
    guardarQuemSobrou();
    if (ondaDaIlha < ONDAS_POR_ILHA) {
      ondaDaIlha += 1;
      ondaJaComecou = false;
      tempoAteAOnda = TEMPO_ENTRE_AS_ONDAS;
      mostrarObjetivo();
      return;
    }
    receberPremioDaIlha();
    etapaDaIlha = 'travessia';
    tempoParaAIlhaSubir = ESPERA_PARA_A_ILHA_SUBIR;
    mostrarObjetivo();
  }

  // Chegou numa ilha de onda: ela vem daqui a pouco
  function chegarNaIlhaDeOnda() {
    ondaDaIlha = 1;
    ondaJaComecou = false;
    mortosNaOnda = totalDaOnda = 0;
    etapaDaIlha = 'onda';
    tempoAteAOnda = TEMPO_ANTES_DA_PRIMEIRA_ONDA;
    mostrarObjetivo();
  }

  // Também o encontro raro (versão 1.1.28): o Crocodilo-marinho no lugar de uma onda.
  // A última ilha do tema, ou o cemitério de navios (versão 1.0.40): sem onda, o chefe vem logo
  function chegarNaIlhaDoChefe() {
    tempoAteAOnda = -1;
    mobsDaOnda.clear();
    etapaDaIlha = 'chefe';
    tempoParaOChefe = numeroDaIlha === ILHA_DO_KRAKEN ? ESPERA_PARA_O_KRAKEN : ESPERA_PARA_O_CHEFE;
    mostrarObjetivo();
  }

  // ---------- Chefe da ilha (versão 1.0.28, etapa R1; ROGUELITE.md seções 4 e 4.1) ----------
  // Na ilha dela, a Tamarutaca pula do mar (apresentação com o nome grande), briga com a barra
  // de vida no alto da tela e, sem vida, voa para o mar. Depois a próxima ilha sobe.

  // Gelo que escorrega (versão 1.0.37): só com os pés no lago, sem estar voando de um golpe
  function estaPisandoNoGelo() {
    const posicao = jogador.modelo.position;
    return Boolean(mapa.ehGeloNoChao?.(posicao.x, posicao.z)) && posicao.y < ALTURA_MAXIMA_NO_GELO
      && !estaNoAr(posicao) && !combate.empurrao;
  }

  // Lama (versão 1.0.48): só com os pés nela; pulando ou em cima de uma pedra, não
  function estaPisandoNaLama() {
    const posicao = jogador.modelo.position;
    return posicao.y < ALTURA_MAXIMA_NO_GELO && !estaNoAr(posicao) && Boolean(mapa.ehLamaNoChao?.(posicao.x, posicao.z));
  }

  // Um arranhão (projétil, veneno, espinho da chuva): 1 da barra (2 se for do chefe) e um pulinho.
  // Chegando logo depois de outro, só tira o que faltar para o mais forte dos dois.
  // Devolve se acertou (o tiro some)
  let tempoDosTirosJuntos = 0; // segundos que faltam para o próximo tiro contar inteiro
  let golpesDosTirosJuntos = 0;
  function ferirDeLeve(origemX, origemZ, ehDeMob = false) {
    const golpesDoTiro = ehDeMob ? GOLPES_DO_PROJETIL : GOLPES_DO_TIRO_DO_CHEFE;
    const jaTirados = tempoDosTirosJuntos > 0 ? golpesDosTirosJuntos : 0;
    if (golpesDoTiro <= jaTirados) return true;
    if (!contextoDosInimigos.ferirJogador(1, origemX, origemZ, 0.06, undefined, false, PULINHO_DO_PROJETIL, false, golpesDoTiro - jaTirados)) return false;
    if (jaTirados === 0) tempoDosTirosJuntos = JANELA_DOS_TIROS_JUNTOS;
    golpesDosTirosJuntos = golpesDoTiro;
    return true;
  }

  // Jogado pelo chefe na direção do mar (versão 1.0.79), voa ao longo da praia: na beira a água o segurava
  // e ele subia e caía no mesmo lugar. Gira a direção só o que falta para cair na ilha (até 90 graus)
  function desviarDoMar(empurrao) {
    const { x, z } = jogador.modelo.position;
    const { direcaoX, direcaoZ, distancia } = empurrao;
    const centro = contextoDoChefe.centroDaIlha;
    let maisPerto = Infinity;
    for (let passo = 0; passo <= PASSOS_DO_DESVIO; passo++) {
      for (const lado of [-1, 1]) {
        const giro = (lado * passo * Math.PI) / 2 / PASSOS_DO_DESVIO;
        const novaX = direcaoX * Math.cos(giro) + direcaoZ * Math.sin(giro);
        const novaZ = direcaoZ * Math.cos(giro) - direcaoX * Math.sin(giro);
        const doMeio = Math.hypot(x + novaX * distancia - centro.x, z + novaZ * distancia - centro.z);
        if (doMeio >= maisPerto) continue;
        maisPerto = doMeio;
        empurrao.direcaoX = novaX;
        empurrao.direcaoZ = novaZ;
      }
      if (maisPerto <= RAIO_DA_ILHA) return;
    }
  }

  // O que o chefe precisa saber do mundo (chefes.js). Um objeto só, reaproveitado.
  const contextoDoChefe = {
    posicaoDoJogador: jogador.modelo.position,
    centroDaIlha: { x: 0, z: 0 },
    buracos: [], // os da ilha vulcânica, no mundo (a Moreia sai deles)
    pocas: [], // as de lama, no mundo (o Crocodilo-marinho salta delas)
    // Pulando passa por cima da rabada da Moreia
    jogadorEstaNoAr: () => !combate.comboNoAr && estaNoAr(jogador.modelo.position),
    lerAlturaParaApanhar,
    // forca: o quanto o jogador voa (1 = 5,5 metros)
    ferirJogador(origemX, origemZ, forca) {
      const chefe = mapa.chefe;
      const acertou = contextoDosInimigos.ferirJogador(1, origemX, origemZ, 0.12 + Math.min(1, forca) * 0.2, chefe ? chefe.y : undefined, false, forca, false, GOLPES_DO_ACERTO_DO_CHEFE);
      if (acertou) desviarDoMar(combate.empurrao);
      return acertou;
    },
    ferirDeLeve, // versão 1.0.36
    get conves() {
      return mapa.conves; // os pedaços do navio (versão 1.0.40)
    },
    get projeteis() {
      return mapa.projeteis;
    },
    // O chefe bateu num sólido correndo. A planta do Abismo (versão 1.0.47) não quebra, acende
    baterEmSolido: (solido) => mapa.objetosDestrutiveis.acenderSolido(solido),
    acharPontoNoMar: (x, z, distancia, saida) => acharMarNaTela(x, z, distancia, saida),
    contarBichos: contarBichosNaLuta,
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
    // onde: o que levou o golpe (o chefe, ou um tentáculo do Kraken)
    chefe.eventos.aoLevarGolpe = (dano, onde) => {
      const alturaDoGolpe = (onde === chefe ? chefe.ficha.medirAlturaDoGolpe?.(chefe) : null) ?? ALTURA_DO_GOLPE_NO_CHEFE;
      numerosDeDano.mostrar(onde.x, onde.y + alturaDoGolpe + NUMERO_ACIMA_DO_GOLPE_NO_CHEFE, onde.z, dano, dano >= DANO_DO_BICHO_ARREMESSADO ? 'forte' : 'chefe');
      tocarTapa(1 + Math.min(8, Math.max(0, chefe.golpesSeguidos - 1)) * 0.09); // golpes seguidos: cada vez mais agudo
      barraDoChefe.atualizar(chefe.vida / chefe.vidaMaxima);
    };
    // Tapa (versão 1.0.34): só o estalo
    chefe.eventos.aoLevarTapa = () => tocarTapa();
    // O golpe que acaba uma fase: câmera lenta
    chefe.eventos.aoAcabarFase = () => {
      comecarCameraLenta(DURACAO_DA_CAMERA_LENTA, true);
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
      receberPremioDaIlha();
      if (mapa.ehIlhaDoChefe()) liberouOutra = registrarIlhaVencida(mapa.lerBioma());
      chamarGaiola(chefe.ficha.nome);
      guardarQuemSobrou();
      etapaDaIlha = 'travessia';
      tempoParaAIlhaSubir = vaiVoltarAoHub() ? ESPERA_PARA_VOLTAR_AO_HUB : ESPERA_PARA_A_ILHA_SUBIR;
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
    const fracaoDaVida = mapa.ehEncontroRaro() ? VIDA_NO_ENCONTRO_RARO : 1;
    pontoDoChefe.x = centro.x + direcaoX * DISTANCIA_DO_CHEFE_ATE_O_MEIO;
    pontoDoChefe.z = centro.z + direcaoZ * DISTANCIA_DO_CHEFE_ATE_O_MEIO;
    // Sem cair dentro de uma pedra ou coqueiro: o primeiro passo a empurra para fora deles
    comecarLutaDoChefe(chefe, pontoDoChefe.x, pontoDoChefe.z, 0, numeroDaIlha, fracaoDaVida);
    andarComChefe(chefe, 0, 0, 0);
    comecarLutaDoChefe(chefe, chefe.x, chefe.z, Math.atan2(posicao.x - chefe.x, posicao.z - chefe.z), numeroDaIlha, fracaoDaVida);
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
    mostrarTextoDaApresentacao(mapa.ehEncontroRaro() ? 'RARO!' : 'CHEFE!', chefe.ficha.nome);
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
    atualizarChefe(mapa.chefe, segundos);
    if (salaDeTestes.estaLigada && mapa.chefe.estaLutando) barraDoChefe.atualizar(mapa.chefe.vida / mapa.chefe.vidaMaxima); // um golpe pedido pode mudar a fase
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

  // Os bichos pulam do mar em volta do jogador, como numa onda
  // origem: { x, y, z } de onde pulam, no lugar do mar (a boca do Kraken)
  // tipo: só deste (sala de testes); sem ele, os peixes da ilha
  function soltarBichosDoChefe(quantidade, origem = null, tipo = null) {
    if (tempoDesmaiado >= 0) return;
    mapa.mobsDoMapa.guardarMortos();
    const escolhidos = tipo ? pegarGuardados(mapa.mobsDoMapa, tipo, quantidade) : escolherMobsDaOnda(mapa.mobsDoMapa, quantidade, numeroDaIlha);
    const tempoParado = medirTempoParadoDaIlha(numeroDaIlha);
    const atrasoDoAtaque = medirAtrasoDoAtaqueDaIlha(numeroDaIlha);
    const ocupados = []; // de onde os outros desta leva pularam
    const lugaresOcupados = mapa.mobsDoMapa.mobs.filter((mob) => mob.podeSerAcertado && mob.modelo.visible).map(({ x, z }) => ({ x, z }));
    escolhidos.forEach((mob, indice) => {
      escolherLugarNaIlha(mapa.lerCentroDaIlha(), jogador.modelo.position, mapa.chefe, lugaresOcupados, lugarDoMobDaOnda);
      lugaresOcupados.push({ x: lugarDoMobDaOnda.x, z: lugarDoMobDaOnda.z });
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
  // O combo no ar (versão 1.1.26)
  const comboNoAr = criarComboNoAr(jogador, {
    lerCombate: () => combate,
    aoSubir() {
      const { x, y, z } = jogador.modelo.position;
      nuvensDeFumaca.emitir(x, y + 0.1, z, 0.7);
    },
    aoBaterNoChao({ x, z, modelo }) {
      nuvensDeFumaca.emitir(x, modelo.position.y + 0.1, z, 0.9);
      ondasDeImpacto.emitir(x, modelo.position.y, z);
      tremerCamera(0.2);
    },
  });

  // As 3 bolhas do combo (versão 1.1.28)
  const bolhasDoJogador = criarBolhasDoJogador(jogador, {
    lerCombate: () => combate,
    lerMapa: () => mapa,
    listarAlvos: () => inimigosDaIlha,
    tocarBolha: () => tocarBolhaSoprada(),
  });

  // O jato do Bochechudo na mão (versão 1.1.31)
  const jatoDoJogador = criarJatoDoJogador(jogador, {
    lerCombate: () => combate,
    lerMapa: () => mapa,
    listarAlvos: () => inimigosDaIlha,
    tocarJato: () => tocarJatoDeAgua(),
  });

  // O mergulho chegou ao chão (versão 1.1.31): a água abre em volta
  function espalharAguaDoMergulho() {
    const { x, y, z } = jogador.modelo.position;
    ondasDeImpacto.emitir(x, y, z);
    for (let i = 0; i < ESPIRROS_DO_MERGULHO.quantidade; i++) {
      const angulo = (i / ESPIRROS_DO_MERGULHO.quantidade) * Math.PI * 2;
      espirrosDeAgua.emitir(x + Math.sin(angulo) * ESPIRROS_DO_MERGULHO.raio, y + 0.05, z + Math.cos(angulo) * ESPIRROS_DO_MERGULHO.raio, ESPIRROS_DO_MERGULHO.tamanho);
    }
    tocarSplash(true);
    tremerCamera(TREMOR_DO_MERGULHO);
  }

  const arremessos = criarArremessos({
    baterForte: darGolpeDoBichoJogado,
    listarAlvos: () => inimigosDaIlha,
    podeApanhar: (alvo) => podeLevarOBichoJogado(alvo) && alvo.podeSerAcertado,
  });

  // O corpo com o bicho vestido (ou sem ele) e o "puf"
  const avisosDaRoupa = {
    trocarCorpo(tipo) {
      jogador.roupaDeBicho = tipo;
      vestirNaIlha();
      const { x, y, z } = jogador.modelo.position;
      nuvensDeFumaca.emitir(x, y + ALTURA_DO_PUF, z, TAMANHO_DO_PUF);
      tocarBolhaEstourando();
    },
  };
  // Trocar não para o jogo: sem comemoração (versão 1.0.72)
  function trocarDeBicho(novo) {
    trocarBicho(combate, jogador, novo);
    tocarTapa();
    contarCaptura();
  }
  function contarCaptura() {
    if (combate.mobPego) registrarCaptura(combate.mobPego.mob.idDoTipo);
  }

  function darGolpeDoBichoJogado(alvo) {
    if (tempoDesmaiado >= 0) return;
    tremerCamera(0.2);
    if (alvo.ehChefe) {
      estourarTodosOsTiros(alvo);
      acertarChefeComBicho(alvo, combate.forcaDoGolpe);
      return;
    }
    if (alvo.ehTentaculo) {
      estourarTodosOsTiros(alvo);
      alvo.receberBichoJogado(combate.forcaDoGolpe);
      return;
    }
    if (alvo.podeSerAcertado === false || mapa.mobsDoMapa.estaGuardado(alvo)) return;
    const posicao = jogador.modelo.position;
    const distancia = Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) || 1;
    alvo.receberGolpe(1, (alvo.x - posicao.x) / distancia, (alvo.z - posicao.z) / distancia, 1, Math.round(GOLPES_DO_BICHO_JOGADO_NO_MOB * combate.forcaDoGolpe));
  }

  const eventosDasArmadilhas = {
    atacar: (tipo) => SONS_DAS_ARMADILHAS[tipo](),
    ferir: (x, z) => contextoDosInimigos.ferirJogador(1, x, z, 0.08, undefined, false, PULINHO_NO_CHAO_QUENTE, false, GOLPES_DA_ARMADILHA),
  };

  function atualizarOndas(segundos) {
    // Chão quente (versão 1.0.33): só na ilha vulcânica, durante a onda e o chefe
    const chaoEstaLigado = numeroDaIlha > 0 && mapa.estaNaIlhaVulcanica() && ((etapaDaIlha === 'onda' && ondaJaComecou) || (etapaDaIlha === 'chefe' && !mapa.chefe.foiDerrotado));
    const jogadorEstaNoAr = estaNoAr(jogador.modelo.position);
    mapa.chaoQuente?.atualizar(segundos, jogador.modelo.position, jogadorEstaNoAr, chaoEstaLigado, etapaDaIlha === 'chefe', mapa.lerCentroDaIlha(), mapa.lerCaminhosDaLava?.());
    // Armadilhas (versão 1.1.8): só com a onda valendo
    mapa.atualizarArmadilhas?.(segundos, jogador.modelo.position, tempoDesmaiado < 0 && ((etapaDaIlha === 'onda' && ondaJaComecou) || etapaDaIlha === 'testes'), eventosDasArmadilhas);
    // O mar ataca durante a onda (versão 1.0.50); na vulcânica, só com o chão frio
    if (mapa.projeteis) {
      const estaNaOnda = etapaDaIlha === 'onda' && ondaJaComecou && tempoDesmaiado < 0;
      ataqueDoMar.atualizar(segundos, mapa.projeteis, jogador.modelo.position, mapa.lerCentroDaIlha(), numeroDaIlha, estaNaOnda, !chaoEstaLigado || mapa.chaoQuente.lerFase() === 'frio');
    }
    if (tempoParaOChefe > 0) {
      tempoParaOChefe -= segundos;
      if (tempoParaOChefe <= 0) {
        tempoParaOChefe = -1;
        chamarChefe();
      }
    }
    const temPrisioneiro = gaiola.estaPendente(); // a partida espera ele sair
    if (etapaDaIlha === 'chefe' && mapa.chefe) atualizarLutaDoChefe(segundos);
    // Só com a ilha anterior já no fundo: na do vendedor a espera é curta (versão 1.0.59)
    if (tempoParaAIlhaSubir > 0 && !temPrisioneiro && mapa.lerFase() === 'parada') {
      tempoParaAIlhaSubir -= segundos;
      if (tempoParaAIlhaSubir <= 0) {
        tempoParaAIlhaSubir = -1;
        if (vaiVoltarAoHub()) {
          tempoVoltandoAoHub = 0;
          escurecerTela('');
        } else fazerIlhasSubirem();
      }
    }
    if (tempoAteAOnda < 0) return;
    tempoAteAOnda -= segundos;
    if (tempoAteAOnda > 0) return;
    tempoAteAOnda = -1;
    comecarOnda();
  }

  // Venceu o chefe do bioma: na primeira vez, a ilha da macaquinha sobe (versão 1.1.34; antes, só no navio); nas outras, a
  // partida acabou
  const lerCenaDaVez = () => lerCenaDaIlha(acharNaFila(mapa.lerBioma()) + 1);
  const vaiVoltarAoHub = () => mapa.ehIlhaDoChefe() && !lerCenaDaVez();
  // Devolve se trocou: a tela entrou de novo, na ilha que ele venceu; se ela liberou outra, com a cena
  function atualizarVoltaAoHub(segundos) {
    tempoVoltandoAoHub += segundos;
    if (tempoVoltandoAoHub < TEMPO_ESCURECENDO_AO_VOLTAR) return false;
    voltarParaAIlhaVencida();
    return true;
  }
  function voltarParaAIlhaVencida() {
    const indice = acharNaFila(mapa.lerBioma());
    aoRecomecar({ pularCamera: true, parte: ILHAS_DA_FILA[indice].id, ilhaNova: liberouOutra ? ILHAS_DA_FILA[indice + 1].id : null });
  }

  // ---------- Mira automática (GDD 9.4; de volta na versão 1.0.65, mais de perto) ----------

  // O alvo ainda conta: vivo, visível, no mesmo andar e a até "alcance" metros da borda dele
  function podeMirarEm(alvo, alcance) {
    if (alvo.podeSerAcertado === false || alvo.capturado || (alvo.modelo && !alvo.modelo.visible)) return false;
    if (alvo.ehChefe && !combate.mobPego) return false; // de mãos vazias só os bichos importam: o tapa não tira vida dele
    const posicao = jogador.modelo.position;
    if (!estaNaAlturaDoGolpe(alvo, posicao.y)) return false;
    return Math.hypot(alvo.x - posicao.x, alvo.z - posicao.z) - (alvo.raio || 0) <= alcance;
  }

  // A cada quadro: mantém o alvo enquanto ele estiver perto; senão procura o mais perto
  function atualizarMiraAutomatica() {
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
    const ehDasIlhas = cenaDaApresentacao === 'ilhas';
    pedirLuz(centro.x, centro.z, ehDasIlhas ? LUZ_NAS_ILHAS : LUZ_DA_APRESENTACAO); // no Abismo, quem se apresenta aparece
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
    if (ehDasIlhas && !acabou) atualizarCenaDasIlhas(segundosDoQuadro);
    if (resultado === APRESENTACAO_IMPACTO && !ehDasIlhas) {
      textoDaApresentacao.classList.add('impacto');
      tocarImpactoDaApresentacao();
      // O bicho caiu: tremor, poeira, onda no chão, "BUM" e o nome
      const pousoX = apresentacao.modelo ? apresentacao.xOriginal : centro.x;
      const pousoZ = apresentacao.modelo ? apresentacao.zOriginal : centro.z;
      const chao = obterAlturaDoChao(pousoX, pousoZ);
      tremerCamera(cenaDaApresentacao === 'chefe' ? 0.5 : 0.35);
      ondasDeImpacto.emitir(pousoX, chao, pousoZ);
      nuvensDeFumaca.emitir(pousoX, chao, pousoZ, apresentacao.tamanho > 1 ? 1.6 : 1);
      if (cenaDaApresentacao === 'chefe') tocarRisadaDoChefe(); // ela provoca rindo
    }
    if (estaSaindoDaApresentacao(apresentacao)) textoDaApresentacao.classList.add('saindo');
    mapa.atualizarCenario?.(jogador.modelo.position, segundosDoQuadro, camera);
    enquadrarApresentacao(
      camera, jogador.modelo.position, centro.x, centro.y, centro.z, acabou ? 0 : medirFocoNoAlvo(apresentacao),
      medirGiroDaCamera(apresentacao), medirAproximacaoDaCamera(apresentacao), apresentacao.tamanho, segundosDoQuadro, ehDasIlhas,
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


  // Um espirro d'água na costa da ilha que sobe, no ângulo dado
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

  // As ilhas novas sobem do mar, com a apresentação delas (versão 1.1.6, pedido do dono): o jogo congela, e o mapa
  // continua fazendo as ilhas subirem (atualizarCenario)
  function fazerIlhasSubirem() {
    mapa.fazerProximaIlhaSubir(sortearPremios(combate));
    montarAlvos(); // as pedras das ilhas novas (mapaDaArena.js monta as que faltam)
    const ilhasQueSobem = mapa.lerProximasIlhas();
    const [primeira] = ilhasQueSobem;
    cenaDaApresentacao = 'ilhas';
    ilhasMostradas = 0;
    comecarApresentacao(apresentacao, null, 1, primeira.x, 0, primeira.z, TAMANHO_DA_ILHA_NA_APRESENTACAO, null, medirTemposDaCena(ilhasQueSobem.length));
    mostrarTextoDaApresentacao('', ''); // sem letreiro
  }

  // Cada ilha rompe a água, e a câmera desliza da esquerda para a direita
  function atualizarCenaDasIlhas(segundos) {
    const ilhas = mapa.lerProximasIlhas();
    const { centro, tempo } = apresentacao;
    if (ilhas.length > 1 && tempo > COMECO_DA_SEGUNDA_ILHA) {
      const chegar = 1 - Math.exp(-RAPIDEZ_ATE_A_SEGUNDA_ILHA * segundos);
      centro.x += (ilhas[1].x - centro.x) * chegar;
      centro.z += (ilhas[1].z - centro.z) * chegar;
    }
    while (ilhasMostradas < ilhas.length && tempo >= lerImpactoDaIlha(ilhasMostradas)) {
      const ilha = ilhas[ilhasMostradas];
      for (let i = 0; i < ESPIRROS_DA_ILHA_SUBINDO; i++) espirrarNaCostaDaIlha(ilha, (i / ESPIRROS_DA_ILHA_SUBINDO) * Math.PI * 2, 1.5);
      tocarSplash(true);
      tocarImpactoDaApresentacao();
      tremerCamera(0.25);
      ilhasMostradas += 1;
    }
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
    else if (combate.empurrao) expressao = 'dor';
    else if (combate.tempoAtordoado > 0) expressao = 'tonto';
    else if (combate.tapa || combate.golpe) expressao = 'bravo';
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
    receberBilhete({ quando: 'derrota', chefe: chefeDaDerrota }); // versão 1.0.43
    gaiola.esconder(); // volta na próxima vitória
    tempoDesmaiado = 0;
    tempoParaOChefe = -1;
    combate.golpe = null;
    combate.temToqueGuardado = false;
    soltarMobPego(combate, jogador); // só aqui o bicho cai da mão (versão 1.0.81)
    comecarVooParaOMar();
    combate.empurrao = null;
    combate.estaEmModoDeAtaque = false;
    pararPoseNoAr(jogador);
    jogador.modelo.visible = true;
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
      aoRecomecar({ desmaiou: true, vaiParaOsTestes: salaDeTestes.estaLigada, parte: salaDeTestes.estaLigada ? null : mapa.lerBioma() }); // na ilha em que perdeu
      return true; // a fase recomeçou
    }
    return false;
  }


  // Barra de vida na tela (versão 1.0.22, pedido do dono: "a barra vai diminuindo de comprimento
  // até sumir quando zero"): o vermelho encolhe dos dois lados para o meio (CSS faz o suave). Só
  // mexe no estilo quando o valor muda.
  function mostrarBarraDeVida(vida, vidaMaxima) {
    // "48/60" (versão 1.1.6, pedido do dono)
    if (vida !== vidaMostrada || vidaMaxima !== vidaMaximaMostrada) {
      vidaMostrada = vida;
      vidaMaximaMostrada = vidaMaxima;
      numerosDaVida.textContent = Math.ceil(vida) + '/' + vidaMaxima;
    }
    const fracao = vida / vidaMaxima;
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
    // Vida do jogador na barra. Desde a versão 1.0.24 ela não volta sozinha: nem ao vencer o chefe (versão 1.0.83).
    mostrarBarraDeVida(tempoDesmaiado < 0 ? Math.max(0, combate.vida) : 0, combate.vidaMaxima);
    const tamanhoDaBarra = medirTamanhoDaBarra(combate); // a melhoria Mais vida alonga a barra
    if (tamanhoDaBarra !== tamanhoDaBarraMostrado) {
      tamanhoDaBarraMostrado = tamanhoDaBarra;
      barraDeVida.style.setProperty('--tamanhoDaBarra', tamanhoDaBarra);
    }
    // O que ele tem guardado: vida extra e concha (versão 1.0.59). Só mexe na página quando muda
    const guardados = (combate.temBolha ? 1 : 0) + combate.vidasExtras * 2;
    if (guardados !== guardadosNaTela) {
      guardadosNaTela = guardados;
      sinalDaVidaExtra.hidden = guardados === 0;
      sinalDaVidaExtra.textContent = [combate.vidasExtras > 0 && '♥ +' + combate.vidasExtras, combate.temBolha && 'Bolha'].filter(Boolean).join('  ');
    }
    esconderHudForaDaLuta();
    // Atordoado (versão 1.0.16, pedido do dono): as 3 estrelinhas ficam na cabeça.
    // Desde a versão 1.0.22 os golpes levados ficam só na barra de vida.
    estrelinhasDoJogador.atualizar(segundos, tempoDesmaiado < 0 && combate.tempoAtordoado > 0 ? ESTRELAS_DO_JOGADOR_TONTO : 0, tempoDesmaiado < 0);
  }

  function prepararEfeitosDeImpacto() {
    // Acerto: só o tremor da câmera (as marcas de corte, furo, "POW!" e "BUM!" saíram na
    // versão 0.20.21, decisão do dono; a pausa de impacto o combate já liga sozinho)
    combate.aoImpactar = ({ tremor, ehGolpeFinal }) => {
      tremerCamera(tremor);
      if (ehGolpeFinal) comecarCameraLenta(DURACAO_DA_CAMERA_LENTA_DO_GOLPE_FINAL);
    };
    combate.aoSoltarBolha = bolhasDoJogador.soltar;
    combate.aoSoltarJato = jatoDoJogador.soltar;
    combate.mirarJato = jatoDoJogador.mirar;
    combate.aoMergulhar = comboNoAr.mergulhar;
    combate.aoBaterNoChao = espalharAguaDoMergulho;
    combate.aoGolpeFinal = comboNoAr.jogarNoChao;
    combate.aoLancar = comboNoAr.comecar;
    // Ataque aéreo bateu no chão: onda de poeira
  }

  // ---------- Encontro com a macaquinha (versão 1.0.26, pedido do dono; GDD 9.0.24) ----------

  // Chegou na ilha dela: a partida acabou (os mobs somem), e ele passeia até falar com ela
  function comecarEncontro(qualCena = lerCenaDaVez()) {
    // Qual das cenas (versão 1.0.43, etapa R9). Conta já aqui: fechar o jogo no meio não perde a chegada
    encontro.cena = qualCena;
    registrarChegada(qualCena);
    receberBilhete({ quando: 'chegada', numero: qualCena });
    if (qualCena >= CENA_DO_FINAL) registrarTempoDaChegada(segundosDaPartida); // o marco da partida rápida: a do navio
    mapa.cena.add(cenas.palco);
    cenas.preparar(encontro.cena);
    encontro.fase = 'passeando';
    encontro.tempo = 0;
    cancelarTapa(combate, jogador);
    terminarDeVestir(combate, jogador, avisosDaRoupa);
    tirarRoupa(); // sem o bicho na cabeça, que taparia o rosto na cena
    cortarApresentacao();
    tempoAteAOnda = -1;
    mapa.mobsDoMapa.guardarTodos(true); // o bicho da mão vai junto
    mapa.chefes?.forEach(esconderChefe);
    mapa.chaoQuente?.apagar();
    mapa.projeteis?.limpar();
    barraDoChefe.esconder();
    pararPoseNoAr(jogador);
    jogador.modelo.visible = true;
    jogador.modelo.position.y = obterAlturaDoChao(jogador.modelo.position.x, jogador.modelo.position.z, 0);
    definirJoystickHabilitado(true);
    mostrarObjetivo();
    esconderHudForaDaLuta();
  }

  // Versão 1.0.32 (pedido do dono): no hub, na tela inicial e na ilha da macaquinha não aparece a barra
  // de vida. Só mexe na página quando muda
  function esconderHudForaDaLuta() {
    const estaForaDaLuta = Boolean(mapa?.estaNoHub?.() || encontro.fase);
    if (estaForaDaLuta === hudEscondidoNoHub) return;
    hudEscondidoNoHub = estaForaDaLuta;
    document.body.classList.toggle('noHub', estaForaDaLuta);
  }

  function esconderCena() {
    cenas.terminar();
    avisoDaCena.hidden = true;
    creditos.hidden = true;
  }

  // Tempo da partida em "m:ss" (ou "h:mm:ss")
  function escreverTempo(segundos) {
    const total = Math.floor(segundos);
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const resto = String(total % 60).padStart(2, '0');
    return horas > 0 ? horas + ':' + String(minutos).padStart(2, '0') + ':' + resto : minutos + ':' + resto;
  }

  // Anda com o joystick, sem luta. Ela olha para ele; perto dela, a cena começa sozinha (versão 1.1.0)
  function passearNaIlhaDela(segundos) {
    const posicao = jogador.modelo.position;
    moverJogador(jogador, joystick, segundos, mapa.limite, mapa.obstaculos);
    enquadrarJogador(camera, posicao, segundos);
    mapa.lerLugarDaMacaquinha(lugarDaMacaquinha);
    const { rotation } = mapa.macaquinha.modelo;
    const falta = Math.atan2(posicao.x - lugarDaMacaquinha.x, posicao.z - lugarDaMacaquinha.z) - rotation.y;
    rotation.y += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-6 * segundos));
    if (Math.hypot(posicao.x - lugarDaMacaquinha.x, posicao.z - lugarDaMacaquinha.z) < DISTANCIA_PARA_A_CENA) {
      comecarCena(); // com um painel do menu aberto ela espera
      if (encontro.fase === 'cena') return;
    }
    mapa.moverSol(ALTURA_DO_SOL_NO_PASSEIO, 2, 1, segundos * 0.15);
  }

  function atualizarEncontro(segundosDoQuadro) {
    encontro.tempo += segundosDoQuadro;
    mapa.atualizarCenario(jogador.modelo.position, segundosDoQuadro, camera); // a ilha antiga afundando
    if (encontro.fase === 'passeando') passearNaIlhaDela(segundosDoQuadro);
    else {
      // A cena segue viva atrás dos créditos e da tela do fim
      const acabou = cenas.atualizar(segundosDoQuadro);
      mapa.moverSol(cenas.lerAlturaDoSol(), 0, TAMANHO_DO_SOL_NA_CENA, segundosDoQuadro);
      if (encontro.fase === 'cena' && acabou) acabarCena();
      if (encontro.fase === 'creditos' && encontro.tempo >= DURACAO_DOS_CREDITOS) mostrarFim();
      tempoDoAvisoDaCena -= segundosDoQuadro;
      if (tempoDoAvisoDaCena <= 0) avisoDaCena.hidden = true;
    }
    coracoes.atualizar(segundosDoQuadro, camera);
    espirrosDeAgua.atualizar(segundosDoQuadro);
    nuvensDeFumaca.atualizar(segundosDoQuadro);
    ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
    if (encontro.fase === 'voltando' && encontro.tempo >= TEMPO_ESCURECENDO_AO_VOLTAR) {
      encontro.fase = null;
      cenas.terminar();
      if (encontro.cena >= CENA_DO_FINAL) aoRecomecar({ pularCamera: true }); // volta ao hub, na tela de início
      else if (salaDeTestes.estaLigada) aoRecomecar({ pularCamera: true, vaiParaOsTestes: true });
      else voltarParaAIlhaVencida(); // o Kraken a levou para a próxima
    }
  }

  // As cenas de chegada (versão 1.0.43, etapa R9; cenasDeChegada.js). Depois do final vêm os créditos;
  // no fim de todas, a tela que comemora e leva para casa
  function comecarCena() {
    if (!estaAtiva || encontro.fase !== 'passeando' || !confirmacaoDeVoltar.hidden || barraDoMenu.estaComPainelAberto()) return;
    encontro.fase = 'cena';
    encontro.tempo = 0;
    avisoDePular.hidden = false;
    hud.hidden = true;
    barraDoMenu.esconder();
    definirJoystickHabilitado(false);
    tocarMacaco();
    cenas.comecar(encontro.cena, { jogador, macaquinha: mapa.macaquinha, camera, toalha: mapa.lerLugarDaToalha(lugarDaToalha) });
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
    if (encontro.cena < CENA_DO_FINAL) {
      voltarDoEncontro();
      return;
    }
    if (encontro.cena > CENA_DO_FINAL) {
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
    tituloDoFim.textContent = ehOFinal ? 'Final verdadeiro!' : 'Que piquenique bom!';
    contagemDeChegadas.textContent = ehOFinal ? 'Agora ela vai morar com você.' : 'Chegadas: ' + contarChegadas();
    tempoDoFim.textContent = escreverTempo(segundosDaPartida);
    mostrarSaldo(saldoDoFim);
    telaDoFim.hidden = false;
  }
  // Um toque pula a cena ou os créditos
  function pularCenaDoEncontro() {
    if (encontro.tempo < TEMPO_PARA_PODER_PULAR) return;
    if (encontro.fase === 'creditos') {
      mostrarFim();
      return;
    }
    if (encontro.fase !== 'cena') return;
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
    mostrarSaldo(saldoDoBloqueio);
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
    atualizarCoisasDeCasa(segundosDoQuadro);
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
      }
      estaNoQuarto = estaPartindo = false;
      tempoDaTrocaDeCena = -1;
      tempoVoltandoAoHub = -1;
      cenaDaIlhaNova.esquecer();
      passeio.reiniciar(parametros.parte);
      passeio.mostrar(false);
      prepararMapa('arena');
      prepararArcade();
      this.cena = mapa.cena;
      jogador.roupaDeBicho = null; // o bicho vestido some no fim da partida (versão 1.0.72)
      vestirJogador(jogador);
      // A primeira ilha (mapaDaArena.js) põe o início perto do meio, olhando para o norte
      colocarJogadorNoInicio();
      combate = criarEstadoDeCombate();
      aplicarMelhorias(combate); // vida e vida extra das melhorias
      telaDeMelhorias.fechar();
      telaDoCatalogo.fechar();
      telaDeConversa.fechar();
      telaDeBilhetes.fechar();
      telaDeDecoracao.fechar();
      telaDoVendedor.fechar();
      gaiola.esconder();
      prepararCatalogo();
      prepararMoradores();
      estrelinhasDoJogador.zerar();
      colocarEfeitosNaCena();
      pararPoseNoAr(jogador);
      prepararEfeitosDeImpacto();
      tempoDesmaiado = -1;
      encontro.fase = null;
      esconderCena();
      segundosDaPartida = 0;
      telaDoFim.hidden = true;
      coracoes.esconderTudo();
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
        if (parametros.mapaParaTestar) testarMapa(parametros.mapaParaTestar);
        else irParaIlhaDeTeste(salaDeTestes.ilha);
        salaDeTestes.abrir();
        mostrarObjetivo();
        pularCameraParaOEnquadramento();
      }
      // Voltou de uma ilha (versão 1.1.29): direto na fila, sem a tela de início
      if (parametros.parte) {
        porJogadorEm(passeio.lerParte().x, Z_DA_TRILHA, 0);
        comecarFase();
        if (parametros.ilhaNova) comecarCenaDaIlhaNova(parametros.ilhaNova);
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
      barraDoChefe.esconder();
      telaDeMelhorias.fechar();
      telaDoCatalogo.fechar();
      telaDeConversa.fechar();
      telaDeBilhetes.fechar();
      telaDeDecoracao.fechar();
      telaDoVendedor.fechar();
      gaiola?.esconder();
      avisoDePremio.esconder();
      estaAtiva = false;
      telaDeBloqueio.hidden = true;
      editorDeMapas.fechar();
      barraDoMenu.esconder();
      ondasDeImpacto.esconderTudo();
      estouroDosTiros.esconderTudo();
      nuvensDeFumaca.esconderTudo();
      bolasDeFogo.esconderTudo();
      espirrosDeAgua.esconderTudo();
      estrelinhasDoJogador.zerar();
      numerosDeDano.esconderTudo();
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
      avisoDePremio.passarTempo(segundosDoQuadro);
      if (estaNaTelaDeInicio) {
        atualizarTelaDeInicio(segundosDoQuadro);
        return;
      }
      if (barraDoMenu.estaComPainelAberto() || editorDeMapas.estaAberto()) return; // o jogo espera
      segundosDoQuadro *= salaDeTestes.ritmo;
      if (telaDeConversa.estaAberta()) {
        atualizarCoisasDeCasa(segundosDoQuadro); // o jogo espera; só eles se mexem
        return;
      }
      if (telaDeBilhetes.estaAberta()) {
        atualizarCoisasDeCasa(segundosDoQuadro);
        return;
      }
      if (telaDeDecoracao.estaAberta()) {
        if (estaNoQuarto) quarto.atualizar(segundosDoQuadro);
        else atualizarCoisasDeCasa(segundosDoQuadro);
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
      // Perguntando se volta ao início: o jogo espera parado
      if (!confirmacaoDeVoltar.hidden || telaDeMelhorias.estaAberta()) return;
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
      if (tempoVoltandoAoHub >= 0 && atualizarVoltaAoHub(segundosDoQuadro)) return;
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
        // O golpe que acaba uma fase do chefe (versão 1.0.57), ou o final do combo
        tempoDeCameraLenta -= segundosDoQuadro;
        segundosDesdeUltimoQuadro *= RITMO_DA_CAMERA_LENTA;
      }

      if (tempoDesmaiado >= 0) {
        if (atualizarDesmaio(segundosDoQuadro)) return;
      } else {
        atualizarOndas(segundosDesdeUltimoQuadro);
        // Durante o empurrão o joystick espera; golpeando, anda mais devagar (versão 1.1.3).
        // Responsivo (versão 0.20.29): mexer o joystick corta o fim do golpe e já anda
        // Atordoado (versão 0.20.59): o joystick não move o personagem
        const controle = combate.empurrao || combate.tempoAtordoado > 0 ? JOYSTICK_PARADO : joystick;
        cortarRecuperacaoParaAndar(combate, controle.estaAtivo);
        combate.anguloDoJoystick = controle.direcaoX || controle.direcaoY ? Math.atan2(controle.direcaoX, controle.direcaoY) : null;
        const multiplicadorDeVelocidade = medirMultiplicadorDeVelocidade(combate) * (estaPisandoNaLama() ? VELOCIDADE_NA_LAMA : 1);
        atualizarMiraAutomatica();
        moverJogador(
          jogador, controle, segundosDesdeUltimoQuadro,
          mapa.limite, mapa.obstaculos, multiplicadorDeVelocidade, combate.alvoDaMira, estaPisandoNoGelo()
        );
        animarNoAr(jogador, segundosDesdeUltimoQuadro, Math.min(1, Math.hypot(controle.direcaoX, controle.direcaoY)), combate);
        combate.objetosDestrutiveis = mapa.objetosDestrutiveis?.objetos || []; // o tapa também quebra (tapa.js)
        if (gaiola.estaFechada()) combate.objetosDestrutiveis = [gaiola]; // a do prisioneiro na frente de tudo
        atualizarCombate(combate, jogador, segundosDesdeUltimoQuadro, alvosDosGolpes, mapa.limite, mapa.obstaculos);
        // Bicho capturado (versão 0.20.70): depois do golpe, para o peixe-espada seguir a mão
        atualizarMobPego(combate, jogador);
        // Tapa de mão aberta (versão 1.0.4): a pose vem por cima das outras; o tapa captura
        atualizarTapa(combate, jogador, alvosDoTapa, segundosDesdeUltimoQuadro);
        atualizarArremessoNoMar(combate, jogador, segundosDesdeUltimoQuadro);
        // O tapa acabou de capturar: começa a comemoração no próximo quadro (versão 1.0.10)
        if (combate.acabouDeCapturar) {
          combate.acabouDeCapturar = false;
          contarCaptura();
          comecarComemoracao(comemoracao);
        }
        atualizarBichoDeRoupa(combate, jogador, segundosDesdeUltimoQuadro, avisosDaRoupa); // versão 1.0.72
        atualizarRastroDoGolpe(rastroDoGolpe, jogador.juntas, combate, segundosDesdeUltimoQuadro);
        tocarEscadinhaDosGolpes(segundosDoQuadro);
      }
      atualizarExpressaoDoJogador();

      mapa.atualizarCenario?.(jogador.modelo.position, segundosDoQuadro, camera); // mar e ilhas subindo/afundando
      comboNoAr.atualizar(segundosDesdeUltimoQuadro);
      bolhasDoJogador.atualizar();
      jatoDoJogador.atualizar(segundosDesdeUltimoQuadro);
      mapa.mobsDoMapa.atualizar(segundosDesdeUltimoQuadro, contextoDosInimigos);
      mapa.jatos?.atualizar();
      // Projéteis (versão 1.0.36): chefes e bichos
      tempoDosTirosJuntos -= segundosDesdeUltimoQuadro;
      mapa.projeteis?.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position, tempoDesmaiado < 0, mapa.lerCentroDaIlha(), lerAlturaParaApanhar());
      tentarComecarApresentacao();

      // Barra de vida zerada (versão 1.0.22): o voo para o mar e "VOCÊ PERDEU"
      if (combate.perdeu && tempoDesmaiado < 0) {
        if (combate.vidasExtras > 0) usarVidaExtra();
        else comecarDesmaio();
      }

      // Pisca depois de um acerto (de volta na versão 0.20.70, decisão do dono; de 0.20.48 a
      // 0.20.69 não piscava)
      piscarAoLevarDano();

      // Versão 1.0.28: na luta com o chefe, a câmera enquadra o jogador e ele; fora dela, o alvo da mira
      // (voando para o mar ela tem prioridade: o jogador a vê cair)
      const chefeNaLuta = mapa.chefe?.estaLutando && tempoDesmaiado < 0 ? mapa.chefe : null;
      // Versão 1.0.57: ela fica sempre no chefe (os tiros)
      const temFocoProprio = Boolean(chefeNaLuta?.ficha.lerFoco); // o Kraken: o tentáculo preso, ou só o jogador
      const chefeEmDestaque = chefeNaLuta && !(temFocoProprio && chefeNaLuta.ficha.lerFoco(chefeNaLuta) !== chefeNaLuta) && (!chefeNaLuta.estaEscondido || chefeNaLuta.ficha.mostrarEscondido?.(chefeNaLuta)) ? chefeNaLuta : null;
      const alvo = (gaiola.estaFechada() ? gaiola : null) || chefeEmDestaque || combate.alvoDaMira || (temFocoProprio ? chefeNaLuta.ficha.lerFoco(chefeNaLuta) : chefeNaLuta);
      // Versão 1.0.58 (pedido do dono): no golpe que acaba a fase (a câmera lenta), quanto mais perto o jogador, mais zoom
      const estaApanhando = alvo?.ehChefe && foiOFimDaFase && tempoDeCameraLenta > 0;
      const { position: ondeEleEsta } = jogador.modelo;
      suavizarZoomDoPulo(tempoDesmaiado < 0 ? ondeEleEsta.y - obterAlturaDoChao(ondeEleEsta.x, ondeEleEsta.z, ondeEleEsta.y) : 0, segundosDoQuadro);
      if (alvo) enquadrarJogadorEAlvo(camera, jogador.modelo.position, alvo.x, alvo.z, alvo.raio || 0, estaApanhando, segundosDoQuadro);
      else enquadrarJogador(camera, jogador.modelo.position, segundosDoQuadro);
      ajustarNeblinaACamera(mapa.cena.fog, mapa.inicioDaNeblina, mapa.fimDaNeblina);
      atualizarParticulas(segundosDoQuadro);
      gaiola.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position);
      bolha.atualizar(segundosDesdeUltimoQuadro, jogador.modelo.position, Boolean(combate.temBolha) && tempoDesmaiado < 0);
      atualizarBotaoDoVendedor();
      coracoes.atualizar(segundosDoQuadro, camera); // os da vida extra
      contarTempoJogado(segundosDoQuadro);
    },

    // Tocar: com um bicho na mão, ataca com ele; sem bicho, dá o tapa (ou bate no peito)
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
        if (cenaDaIlhaNova.estaAcontecendo()) cenaDaIlhaNova.pular();
        else if (tempoDaTrocaDeCena < 0 && !estaPartindo && !cenaDaIlhaNova.estaAcontecendo()) passeio.tocar(x, y);
        return;
      }
      if (tempoDesmaiado >= 0) return;
      if (estaApresentando(apresentacao) && cenaDaApresentacao === 'ilhas') pularParaASaida(apresentacao);
      if (estaComemorando(comemoracao) || estaApresentando(apresentacao)) return; // numa cena curta: espera
      // Gaiola na frente e ao alcance: com um bicho na mão, o toque bate nela
      if (combate.mobPego && gaiola.estaFechada()) {
        const posicao = jogador.modelo.position;
        if (Math.hypot(gaiola.x - posicao.x, gaiola.z - posicao.z) - gaiola.raio < ALCANCE_DO_TOQUE_NA_GAIOLA
          && medirDesvioDaFrente(jogador.anguloDoCorpo, posicao, gaiola) <= ABERTURA_DO_ARREMESSO) {
          gaiola.receberGolpe();
          return;
        }
      }
      if (combate.mobPego) {
        // Um tonto bem perto (versão 1.0.72), com a cabeça vazia: pega ele, e o da mão vira roupa
        const novo = !combate.comboNoAr && acharBichoParaTrocar(combate, jogador, mapa.mobsDoMapa.mobs);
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
      if (encontro.fase || estaNaTelaDeInicio || tempoDesmaiado >= 0 || estaApresentando(apresentacao)) return;
      // Para baixo com o bicho na mão: no ar, mergulha (versão 1.1.31); no chão, joga o bicho no inimigo (versão 1.0.29)
      if (nomeDaDirecao === 'baixo') {
        if (estaComemorando(comemoracao)) return;
        if (estaNoAr(jogador.modelo.position)) tentarMergulhar(combate, jogador);
        else jogarBichoNoInimigo();
        return;
      }
      if (nomeDaDirecao !== 'cima') return;
      tentarPular(combate, jogador);
    },

    aoFazerPinca(fator) {
      if (estaNaTelaDeInicio || (encontro.fase && encontro.fase !== 'passeando') || mapa.estaNoHub()) return;
      multiplicarZoom(fator);
    },
  };
  return tela;
}
