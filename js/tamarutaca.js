// Tamarutaca, chefe da ilha Tropical (versão 1.0.28, etapa R1; ROGUELITE.md 4.1).
// Camarão boxeador do tamanho de 3 macaquinhos, com luvas naturais enormes e carapaça escura com
// restos de cor. Maligna (seção 4): olhos pequenos e semicerrados em talos, sobrancelha pesada,
// sorriso torto com dentes demais; corpo curvado e assimétrico (uma luva maior, uma antena
// quebrada), cicatrizes, um arpão nas costas e um pedaço de rede velha com uma boia no ombro.
// Tons escuros e sujos; cor forte só nos olhos e na boca.
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados e tubos), folhas sem espessura
// para dentes, pálpebras, cicatrizes e rede; contorno preto e toon de 2 tons. Olha para +z.
// Juntas: corpo (quadril) > tronco > cabeca; tronco > ombros[2] > cotovelos[2] > luvas[2];
// corpo > patas[6] e cauda. Índice 0 = lado -x (a luva grande), 1 = lado +x.
//
// Ataques (cada um com aviso pela postura e uma abertura):
// - UM-DOIS: ergue as luvas e balança; 2 socos rápidos para a frente, cada um com uma onda de areia pequena.
// - SOCO-CANHÃO: 2 ou 3 socos rápidos (uma onda pequena cada); recua o braço grande e treme; soco no chão
//   com uma onda de areia grande e rápida em linha reta; a luva fica PRESA na areia um instante.
// - INVESTIDA: abaixa a cabeça e raspa a areia; corre em linha reta; batendo em pedra ou coqueiro
//   fica TONTA; se frear sem bater em nada, vira e dá mais um soco.
// - TERREMOTO (só na fase 2): levanta as duas luvas, bate no chão; um anel de areia se espalha e
//   é preciso PULAR por cima dele; depois ela gira socando em volta, 8 socos e 8 ondas.
// - PAREDÃO (fase 2) e TEMPORAL DE SOCOS (fase 3): socosDaTamarutaca.js.
import * as THREE from 'three';
import { criarTamarutacaNoJogo, vestirTamarutaca } from './chefesIlustrados/tamarutacaNoJogo.js';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES, CONTORNO_DAS_MAOS_E_BOTAS,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho, montarComMaisLados } from './geometriaFacetada.js';
import {
  adicionarBaba, adicionarCracas, adicionarPelancas, adicionarPresas, adicionarTubo, adicionarVerrugas, colocarPelaPele,
  criarMedidorEmPe, mudarTamanhoEmVolta, seguirPele, COR_DA_CARNE, COR_DA_GENGIVA,
} from './detalhesGrotescos.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal } from './golpesDaFaseFinal.js';
import { criarParedao, criarSerieDeSocos, criarTemporalDeSocos, soltarOndaDoSoco } from './socosDaTamarutaca.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import {
  mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, medirAnguloForaDaFrente, andarComChefe,
  tentarAcertarJogador, sortearEntre, TEMPO_TONTO_DA_BATIDA,
} from './chefes.js';

// ===== Valores para ajustar testando =====
// (a vida e a velocidade de cada ilha são iguais para todos os chefes: chefes.js)
const ACELERACAO_NA_FASE_2 = 1.4; // (era 1,25)
const RAIO_DO_CORPO = 0.95; // metros (para golpes e empurrão)
const ESCALA_DA_TAMARUTACA = 1.15; // ~2,3 m de altura
// Andar e escolher o ataque
// Versão 1.0.30 (pedido do dono: "mais ativos"): anda mais rápido e espera menos entre ataques
const VELOCIDADE_ANDANDO = 3.2; // metros por segundo (era 2,7)
const VELOCIDADE_DE_VIRAR = 3.5; // radianos por segundo
const DISTANCIA_QUE_ELA_QUER_FICAR = 2.1; // metros do jogador (de centro a centro)
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.25; // segundos rondando antes do próximo ataque (era 0,45)
const ESPERA_ENTRE_ATAQUES_MAXIMA = 0.6; // (era 0,9)
const DISTANCIA_DE_PERTO = 3; // metros: até aqui vale o um-dois
const DISTANCIA_DE_LONGE = 6.5; // metros: daqui em diante, só a investida (ou o terremoto)
// Um-dois
const AVISO_DO_UM_DOIS = 0.55; // segundos
const TEMPO_DE_CADA_SOCO = 0.3;
const ALCANCE_DO_SOCO = 2.6; // metros do centro dela
const ANGULO_DO_SOCO = 0.75; // radianos para cada lado da frente
const AVANCO_EM_CADA_SOCO = 0.5; // metros para a frente
const FORCA_DO_SOCO = 0.55; // de 0 a 1: o quanto o jogador voa
const DESCANSO_DEPOIS_DO_UM_DOIS = 0.8; // segundos de descanso
// Soco-canhão
const AVISO_DO_CANHAO = 0.65; // (0,8 até a 1.0.65: agora os socos pequenos já avisam)
const MOMENTO_DO_CANHAO = 0.18; // segundos do soco até a luva bater no chão
const VELOCIDADE_DA_ONDA_DE_AREIA = 9; // metros por segundo
const ALCANCE_DA_ONDA_DE_AREIA = 9; // metros
const MEIA_LARGURA_DA_ONDA_DE_AREIA = 0.75; // metros para cada lado da linha
const FORCA_DA_ONDA_DE_AREIA = 0.8;
const DESCANSO_DEPOIS_DA_INVESTIDA = 0.6; // não bateu em nada: freia e volta
const TEMPO_COM_A_LUVA_PRESA = 0.7; // segundos (era 2 com a abertura; versão 1.0.32 sem atordoado)
const TEMPO_PUXANDO_A_LUVA = 0.4;
// Investida
const AVISO_DA_INVESTIDA = 0.8;
const VELOCIDADE_DA_INVESTIDA = 10.5; // metros por segundo
const DURACAO_MAXIMA_DA_INVESTIDA = 1.3; // segundos
const FORCA_DA_INVESTIDA = 1;
// Terremoto (fase 2)
const AVISO_DO_TERREMOTO = 0.75;
const MOMENTO_DO_TERREMOTO = 0.18;
const VELOCIDADE_DO_ANEL_DE_AREIA = 5.5; // metros por segundo
const RAIO_MAXIMO_DO_ANEL = 10; // metros
const MEIA_LARGURA_DO_ANEL = 0.45; // metros
const FORCA_DO_TERREMOTO = 0.7;
const CHANCE_DO_TERREMOTO = 0.45; // na fase 2, a cada ataque
// Um soco, uma onda (versão 1.0.66, pedido do dono): os tiros são ondas de areia pequenas, iguais à do
// soco-canhão, e cada uma sai de um soco (socosDaTamarutaca.js)
const SOCOS_ANTES_DO_CANHAO = [2, 3]; // por fase: na 1ª, e da 2ª em diante
const AVISO_DOS_SOCOS_DO_CANHAO = 0.5;
const INTERVALO_DOS_SOCOS_DO_CANHAO = 0.34;
const PARADA_ANTES_DO_SOCO_DA_INVESTIDA = 0.45; // freou sem bater em nada: vira e dá 1 soco
const SOCOS_DO_TERREMOTO = 8; // em volta dela, atrás do anel
const INTERVALO_DOS_SOCOS_DO_TERREMOTO = 0.24;
const VELOCIDADE_DAS_ONDAS_DO_TERREMOTO = 3;
// ========================================

// Cores (MODELAGEM.md e ROGUELITE 4: escuras e sujas; forte só nos olhos e na boca)
const COR_DA_CARAPACA = 0x2e3b38;
const COR_DA_CARAPACA_ESCURA = 0x1d2524;
const COR_DA_BARRIGA = 0x5c5646;
const COR_DAS_LUVAS = 0x5a2d28;
const COR_DO_PUNHO = 0x7a5a3a;
const COR_DOS_RESTOS_VERDES = 0x5f7a36;
const COR_DOS_RESTOS_LARANJA = 0x8a5226;
const COR_DOS_OLHOS = 0xffc21a;
const COR_DA_PUPILA = 0xd8140c;
const COR_DA_BOCA = 0xc8141c;
const COR_DOS_DENTES = 0xe6dcb4;
const COR_DAS_CICATRIZES = 0x9c9886;
const COR_DO_CABO_DO_ARPAO = 0x6a4828;
const COR_DO_FERRO = 0x8c9096;
const COR_DA_REDE = 0x8a7f58;
const COR_DA_BOIA = 0xd8582a;
const COR_DA_AREIA = 0xe8d39a;

const ALTURA_DO_QUADRIL = 0.4;

// Anel redondo empurrado para a frente (dz): o corpo fica curvado
const anelDeslocado = (lados, raioX, raioZ, deslocamentoZ) => anelRedondo(lados, raioX, raioZ).map(([x, z]) => [x, z + deslocamentoZ]);

// Barriga (abdômen) em gomos: a luz alterna para marcar as placas
const criarAbdomen = () => criarPecaPorAneis([
  { y: -0.28, pontos: anelDeslocado(8, 0.26, 0.22, -0.02), luz: 0.75 },
  { y: -0.12, pontos: anelDeslocado(8, 0.4, 0.34, -0.04), luz: 0.9 },
  { y: 0.02, pontos: anelDeslocado(8, 0.44, 0.37, -0.05), luz: 1.05 },
  { y: 0.16, pontos: anelDeslocado(8, 0.43, 0.36, -0.04), luz: 0.9 },
  { y: 0.3, pontos: anelDeslocado(8, 0.46, 0.37, -0.02), luz: 1.05 },
  { y: 0.46, pontos: anelDeslocado(8, 0.4, 0.33, 0.0), luz: 0.95 },
]);
// Tronco corcunda: sobe inclinando para a frente, ombros largos
const criarTronco = () => criarPecaPorAneis([
  { y: 0.0, pontos: anelDeslocado(8, 0.4, 0.33, 0.0), luz: 0.9 },
  { y: 0.22, pontos: anelDeslocado(8, 0.5, 0.38, 0.05), luz: 1.05 },
  { y: 0.45, pontos: anelDeslocado(8, 0.56, 0.42, 0.1), luz: 0.95 },
  { y: 0.66, pontos: anelDeslocado(8, 0.44, 0.34, 0.15), luz: 1.1 },
  { y: 0.8, pontos: anelDeslocado(8, 0.22, 0.2, 0.18), luz: 1.15 },
]);
// Placa da barriga na frente do tronco (mais clara, suja)
const PONTOS_DA_PLACA_DO_PEITO = [[-0.28, 0.04, 0.36], [0.26, 0.06, 0.36], [0.34, 0.4, 0.53], [0.02, 0.58, 0.56], [-0.34, 0.42, 0.53]];
// Cabeça em cunha, um pouco achatada, com a frente larga (onde fica a boca)
const criarCabeca = () => criarPecaPorAneis([
  { y: -0.14, pontos: anelDeslocado(8, 0.2, 0.22, 0.02), luz: 0.8 },
  { y: -0.02, pontos: anelDeslocado(8, 0.3, 0.3, 0.05), luz: 1.0 },
  { y: 0.12, pontos: anelDeslocado(8, 0.31, 0.31, 0.05), luz: 1.05 },
  { y: 0.24, pontos: anelDeslocado(8, 0.24, 0.25, 0.03), luz: 1.1 },
  { y: 0.31, pontos: anelDeslocado(8, 0.12, 0.13, 0.01), luz: 1.15 },
]);
// Boca torta (um canto mais alto que o outro) na frente da cabeça
const PONTOS_DA_BOCA = [[-0.2, -0.0, 0.335], [0.06, 0.02, 0.35], [0.21, 0.07, 0.33], [0.17, -0.07, 0.335], [0.0, -0.1, 0.345], [-0.15, -0.09, 0.335]];
// Dentes demais: triângulos-folha tortos na beira de cima (para baixo) e de baixo (para cima)
const DENTES_DE_CIMA = [[-0.17, 0.035, 0.06], [-0.12, 0.04, 0.1], [-0.07, 0.03, 0.045], [-0.02, 0.045, 0.12], [0.03, 0.03, 0.055], [0.08, 0.045, 0.1], [0.13, 0.03, 0.05], [0.17, 0.04, 0.085]];
const DENTES_DE_BAIXO = [[-0.11, 0.03, 0.045], [-0.06, 0.035, 0.05], [-0.01, 0.03, 0.035], [0.04, 0.035, 0.055], [0.09, 0.03, 0.04], [0.14, 0.03, 0.05]];
// Altura da beira da boca em x (a de cima e a de baixo), seguindo PONTOS_DA_BOCA
const beiraDeCima = (x) => (x < 0.06 ? THREE.MathUtils.lerp(0, 0.02, (x + 0.2) / 0.26) : THREE.MathUtils.lerp(0.02, 0.07, (x - 0.06) / 0.15));
const beiraDeBaixo = (x) => (x < 0 ? THREE.MathUtils.lerp(-0.09, -0.1, (x + 0.15) / 0.15) : THREE.MathUtils.lerp(-0.1, -0.07, x / 0.17));
const criarPontosDoDente = ([x, largura, altura], deCima) => {
  const y = deCima ? beiraDeCima(x) : beiraDeBaixo(x);
  const ponta = deCima ? y - altura : y + altura;
  return [[x - largura / 2, y, 0.352], [x + largura / 2, y, 0.352], [x + largura * 0.1, ponta, 0.356]];
};
// Talo e olho (pequeno, semicerrado). tamanho: o olho do lado 1 é maior (assimetria)
const criarTaloDoOlho = (lado, comprimento) => () => criarTuboPorCaminho([
  [lado * 0.08, 0.2, 0.1, 0.04], [lado * 0.12, 0.2 + comprimento * 0.6, 0.13, 0.034], [lado * 0.14, 0.2 + comprimento, 0.15, 0.03],
], { lados: 5 });
const criarOlho = (raio) => () => criarPecaPorAneis([
  { y: -raio, pontos: anelRedondo(5, raio * 0.4, raio * 0.4) },
  { y: -raio * 0.45, pontos: anelRedondo(5, raio, raio) },
  { y: raio * 0.45, pontos: anelRedondo(5, raio, raio) },
  { y: raio, pontos: anelRedondo(5, raio * 0.4, raio * 0.4) },
]);
// Pálpebra de cima: cobre a metade de cima do olho, caída para o meio da cara (cara de mau)
const criarPontosDaPalpebra = (lado, [x, y, z], raio) => [
  [x - lado * raio * 1.2, y + raio * 0.05 - raio * 0.3, z + raio * 0.95],
  [x + lado * raio * 1.2, y + raio * 0.3, z + raio * 0.95],
  [x + lado * raio * 1.1, y + raio * 1.2, z + raio * 0.7],
  [x - lado * raio * 1.1, y + raio * 1.1, z + raio * 0.7],
];
// Pupila em risco vertical vermelho
const criarPontosDaPupila = ([x, y, z], raio) => [
  [x - raio * 0.18, y - raio * 0.55, z + raio * 1.0], [x + raio * 0.18, y - raio * 0.55, z + raio * 1.0],
  [x + raio * 0.14, y + raio * 0.05, z + raio * 1.0], [x - raio * 0.14, y + raio * 0.05, z + raio * 1.0],
];
// Sobrancelha pesada: tubo grosso que desce para o meio da cara
const criarSobrancelha = (lado, [x, y, z], raio) => () => criarTuboPorCaminho([
  [x + lado * raio * 1.8, y + raio * 1.9, z, 0.028], [x + lado * raio * 0.4, y + raio * 1.35, z + raio * 0.9, 0.04], [x - lado * raio * 1.2, y + raio * 0.6, z + raio * 0.6, 0.03],
], { lados: 4 });
// Antenas (a do lado -1 é quebrada no meio)
const criarAntena = (lado, quebrada) => () => criarTuboPorCaminho(quebrada
  ? [[lado * 0.06, 0.2, 0.26, 0.018], [lado * 0.12, 0.45, 0.24, 0.014], [lado * 0.16, 0.58, 0.16, 0.012]]
  : [[lado * 0.06, 0.2, 0.26, 0.018], [lado * 0.14, 0.55, 0.22, 0.013], [lado * 0.3, 0.85, -0.02, 0.009], [lado * 0.5, 0.95, -0.32, 0.005]],
{ lados: 4 });
// Braço: a parte de cima desce do ombro; o antebraço desce do cotovelo até a luva
const criarBracoDeCima = () => criarTuboPorCaminho([[0, 0.04, 0, 0.11], [0, -0.22, 0.02, 0.1], [0, -0.42, 0, 0.088]], { lados: 6 });
const criarAntebraco = () => criarTuboPorCaminho([[0, 0, 0, 0.09], [0, -0.22, 0.01, 0.1], [0, -0.38, 0, 0.115]], { lados: 6 });
// Esporão nas costas do antebraço
const criarEsporao = () => criarTuboPorCaminho([[0, -0.1, -0.07, 0.04], [0, -0.22, -0.16, 0.025], [0, -0.3, -0.24, 0.006]], { lados: 4 });
// Luva: a bola de bater, achatada na frente; desce do encaixe (-y)
const criarLuva = () => criarPecaPorAneis([
  { y: 0.12, pontos: anelRedondo(8, 0.12, 0.12), luz: 0.85 },
  { y: 0.04, pontos: anelRedondo(8, 0.22, 0.2), luz: 0.95 },
  { y: -0.1, pontos: anelRedondo(8, 0.27, 0.25), luz: 1.05 },
  { y: -0.24, pontos: anelRedondo(8, 0.23, 0.21), luz: 1.1 },
  { y: -0.33, pontos: anelRedondo(8, 0.1, 0.1), luz: 1.15 },
]);
// Punho da luva: um anel claro, gasto
const criarPunho = () => criarPecaPorAneis([
  { y: 0.2, pontos: anelRedondo(8, 0.13, 0.13), luz: 0.9 },
  { y: 0.11, pontos: anelRedondo(8, 0.15, 0.15), luz: 1.05 },
]);
// Nós dos dedos: 3 calombos escuros na frente da luva
const criarNo = () => criarPecaPorAneis([
  { y: -0.035, pontos: anelRedondo(4, 0.03, 0.03) },
  { y: 0, pontos: anelRedondo(4, 0.06, 0.045) },
  { y: 0.035, pontos: anelRedondo(4, 0.03, 0.03) },
]).rotateZ(Math.PI / 2);
// Patas: 3 de cada lado, saem da barriga e descem até o chão
const criarPata = (lado) => () => criarTuboPorCaminho([
  [lado * 0.26, -0.1, 0, 0.05], [lado * 0.44, -0.18, 0.05, 0.04], [lado * 0.5, -0.4, 0.1, 0.02],
], { lados: 4, lado: [0, 0, 1] });
const POSICOES_DAS_PATAS = [0.1, -0.04, -0.18];
// Cauda: desce para trás até o leque no chão
const criarCauda = () => criarTuboPorCaminho([[0, 0, 0, 0.17], [0, -0.1, -0.3, 0.14], [0, -0.2, -0.56, 0.09]], { lados: 6 });
const LEQUE_DA_CAUDA = [
  [[0, -0.2, -0.56], [-0.32, -0.36, -0.82], [-0.1, -0.36, -0.9]],
  [[0, -0.2, -0.56], [-0.1, -0.36, -0.92], [0.1, -0.36, -0.92]],
  [[0, -0.2, -0.56], [0.1, -0.36, -0.9], [0.3, -0.36, -0.8]],
];
// Cicatrizes (folhas claras, finas) e restos de cor na carapaça
const CICATRIZES = [
  [[-0.32, 0.16, 0.5], [-0.28, 0.13, 0.5], [0.06, 0.42, 0.57], [0.02, 0.45, 0.57]],
  [[-0.04, 0.14, 0.52], [0.0, 0.12, 0.52], [-0.2, 0.46, 0.56], [-0.24, 0.47, 0.56]],
  [[0.18, 0.55, -0.32], [0.21, 0.52, -0.31], [0.42, 0.3, -0.27], [0.39, 0.33, -0.28]],
];
const RESTOS_DE_COR = [
  { cor: COR_DOS_RESTOS_LARANJA, pontos: [[0.38, 0.5, -0.2], [0.48, 0.48, 0.02], [0.42, 0.66, 0.08], [0.3, 0.68, -0.14]] },
  { cor: COR_DOS_RESTOS_VERDES, pontos: [[-0.1, 0.3, -0.37], [0.1, 0.26, -0.38], [0.14, 0.46, -0.36], [-0.06, 0.5, -0.34]] },
  { cor: COR_DOS_RESTOS_VERDES, pontos: [[-0.44, 0.06, 0.12], [-0.46, 0.18, -0.12], [-0.43, 0.32, -0.08], [-0.42, 0.26, 0.16]] },
];
// Arpão enfiado nas costas (o cabo sai para trás e para cima; as farpas aparecem na carne)
const criarCaboDoArpao = () => criarTuboPorCaminho([[0.1, 0.42, -0.3, 0.028], [0.36, 0.86, -0.78, 0.026], [0.5, 1.1, -1.04, 0.024]], { lados: 5 });
const FARPAS_DO_ARPAO = [
  [[0.12, 0.45, -0.34], [0.2, 0.5, -0.34], [0.08, 0.53, -0.4]],
  [[0.12, 0.45, -0.34], [0.12, 0.38, -0.42], [0.04, 0.42, -0.36]],
];
// Rede velha caída no ombro do lado 1, com uma boia laranja
const PONTOS_DA_REDE = [[0.32, 0.72, -0.26], [0.6, 0.6, -0.08], [0.66, 0.2, -0.02], [0.5, 0.06, -0.3], [0.36, 0.34, -0.42]];
const CORDAS_DA_REDE = [
  [[0.36, 0.68, -0.3, 0.012], [0.6, 0.38, -0.08, 0.012], [0.6, 0.12, -0.12, 0.01]],
  [[0.5, 0.66, -0.16, 0.012], [0.44, 0.3, -0.36, 0.012], [0.48, 0.08, -0.32, 0.01]],
  [[0.34, 0.48, -0.38, 0.012], [0.64, 0.44, -0.06, 0.01]],
];
const criarBoia = () => criarPecaPorAneis([
  { y: -0.07, pontos: anelRedondo(5, 0.03, 0.03) },
  { y: -0.03, pontos: anelRedondo(5, 0.07, 0.07) },
  { y: 0.03, pontos: anelRedondo(5, 0.07, 0.07) },
  { y: 0.07, pontos: anelRedondo(5, 0.03, 0.03) },
]);

// ----- Grotesco (versão 1.0.46): medidas da pele, para grudar as coisas nela -----
const medirTronco = criarMedidorEmPe([[0, 0.4, 0.33, 0], [0.22, 0.5, 0.38, 0.05], [0.45, 0.56, 0.42, 0.1], [0.66, 0.44, 0.34, 0.15], [0.8, 0.22, 0.2, 0.18]]);
const medirAbdomen = criarMedidorEmPe([[-0.28, 0.26, 0.22, -0.02], [-0.12, 0.4, 0.34, -0.04], [0.02, 0.44, 0.37, -0.05], [0.16, 0.43, 0.36, -0.04], [0.3, 0.46, 0.37, -0.02], [0.46, 0.4, 0.33, 0]]);
const medirCabeca = criarMedidorEmPe([[-0.14, 0.2, 0.22, 0.02], [-0.02, 0.3, 0.3, 0.05], [0.12, 0.31, 0.31, 0.05], [0.24, 0.24, 0.25, 0.03], [0.31, 0.12, 0.13, 0.01]]);
// Rachaduras da casca, com a carne estufando por dentro: [ângulo a partir da frente, altura, grossura]
const RACHADURAS_DO_TRONCO = [
  [[-2.75, 0.66, 0.015], [-2.4, 0.56, 0.05], [-2.6, 0.42, 0.062], [-2.15, 0.32, 0.05], [-2.3, 0.18, 0.03], [-2.0, 0.08, 0.01]],
  [[-2.6, 0.42, 0.03], [-3.0, 0.34, 0.035], [-3.1, 0.2, 0.01]],
  [[0.95, 0.6, 0.012], [1.05, 0.48, 0.04], [0.82, 0.38, 0.045], [1.0, 0.24, 0.035], [0.85, 0.12, 0.01]],
];
const RACHADURAS_DO_ABDOMEN = [
  [[-0.95, 0.4, 0.012], [-0.6, 0.31, 0.045], [-0.75, 0.2, 0.055], [-0.3, 0.12, 0.045], [-0.42, 0.0, 0.03], [-0.1, -0.08, 0.01]],
  [[2.2, 0.36, 0.012], [1.95, 0.22, 0.045], [2.2, 0.1, 0.04], [2.0, -0.04, 0.01]],
];
const RACHADURA_DA_CABECA = [[-1.25, 0.25, 0.01], [-0.9, 0.18, 0.028], [-1.05, 0.08, 0.032], [-0.75, 0.0, 0.01]];
// Patinhas da boca (todo camarão tem): 3 grupos que remexem fora de hora. [de lado, para baixo]
const PATINHAS_DA_BOCA = [
  { lugar: [-0.12, -0.11, 0.29], patas: [[-0.05, 0.02], [0.02, 0]] },
  { lugar: [0.0, -0.12, 0.3], patas: [[-0.03, 0], [0.035, 0.03]] },
  { lugar: [0.13, -0.1, 0.29], patas: [[-0.02, 0.01], [0.055, 0]] },
];
const criarCaminhoDaPatinha = ([deLado, paraBaixo]) => [
  [deLado * 0.5, 0.02, 0, 0.022], [deLado * 1.5, -0.07 - paraBaixo, 0.08, 0.02], [deLado * 1.3, -0.16 - paraBaixo, 0.1, 0.014], [deLado * 0.2, -0.23 - paraBaixo, 0.05, 0.003],
];

// A casca doente por cima do modelo de sempre. Devolve as patinhas da boca (a pose mexe nelas)
function adicionarGrotescoDaTamarutaca({ corpo, tronco, cabeca, luvaGrande }, opcoes) {
  RACHADURAS_DO_TRONCO.forEach((lista, i) => adicionarTubo(tronco, 'tamarutaca-rachadura-' + i, COR_DA_CARNE, opcoes, seguirPele(medirTronco, lista, 0.99), { contorno: 0.016 }));
  RACHADURAS_DO_ABDOMEN.forEach((lista, i) => adicionarTubo(corpo, 'tamarutaca-rachaduraDeBaixo-' + i, COR_DA_CARNE, opcoes, seguirPele(medirAbdomen, lista, 0.99), { contorno: 0.016 }));
  adicionarTubo(cabeca, 'tamarutaca-rachaduraDaCabeca', COR_DA_CARNE, opcoes, seguirPele(medirCabeca, RACHADURA_DA_CABECA, 0.99), { contorno: 0.012 });
  // Gengiva nas duas beiras da boca, presas tortas e baba
  adicionarTubo(cabeca, 'tamarutaca-gengivaDeCima', COR_DA_GENGIVA, opcoes, [[-0.21, 0.005, 0.33, 0.012], [-0.1, 0.018, 0.348, 0.024], [0.05, 0.03, 0.352, 0.02], [0.14, 0.055, 0.345, 0.026], [0.215, 0.08, 0.325, 0.012]]);
  adicionarTubo(cabeca, 'tamarutaca-gengivaDeBaixo', COR_DA_GENGIVA, opcoes, [[-0.18, -0.08, 0.33, 0.012], [-0.07, -0.1, 0.348, 0.022], [0.04, -0.1, 0.35, 0.026], [0.13, -0.085, 0.342, 0.018], [0.19, -0.06, 0.325, 0.012]]);
  adicionarPresas(cabeca, 'tamarutaca', COR_DOS_DENTES, opcoes, [
    [[-0.155, -0.09, 0.35], [-0.19, 0.09, 0.4], 0.024, -0.02], [[0.17, -0.07, 0.345], [0.2, 0.13, 0.38], 0.028, 0.02], [[0.09, -0.1, 0.355], [0.07, 0.01, 0.41], 0.018, 0.01],
  ]);
  adicionarBaba(cabeca, 'tamarutaca', opcoes, [[0.205, -0.04, 0.34, 0.24, 0.014], [-0.17, -0.08, 0.345, 0.16, 0.012]]);
  adicionarVerrugas(cabeca, COR_DA_BARRIGA, opcoes, colocarPelaPele(medirCabeca, [[-0.35, 0.17, 0.03], [0.6, 0.12, 0.038], [0.85, 0.2, 0.024], [0.3, 0.22, 0.022], [1.2, 0.05, 0.03], [-2.4, 0.15, 0.036]]));
  adicionarCracas(cabeca, opcoes, colocarPelaPele(medirCabeca, [[2.5, 0.2, 0.05], [2.9, 0.1, 0.04], [2.2, 0.1, 0.034]]));
  adicionarVerrugas(tronco, COR_DA_BARRIGA, opcoes, colocarPelaPele(medirTronco, [[-1.3, 0.62, 0.05], [-1.7, 0.5, 0.036], [2.6, 0.2, 0.045], [2.9, 0.62, 0.04]]));
  adicionarCracas(tronco, opcoes, colocarPelaPele(medirTronco, [[-1.85, 0.62, 0.07], [-2.0, 0.48, 0.05], [-1.6, 0.36, 0.045], [2.75, 0.5, 0.06], [2.5, 0.4, 0.04]]));
  adicionarCracas(corpo, opcoes, colocarPelaPele(medirAbdomen, [[1.2, 0.28, 0.055], [1.45, 0.18, 0.04], [1.1, 0.14, 0.034], [-2.6, 0.2, 0.06], [-2.3, 0.1, 0.042]]));
  adicionarVerrugas(corpo, COR_DA_BARRIGA, opcoes, colocarPelaPele(medirAbdomen, [[0.4, 0.3, 0.04], [0.6, 0.02, 0.05], [-1.4, 0.05, 0.045]]));
  // A luva grande inchou: caroços, um deles com a ponta aberta em carne
  adicionarPelancas(luvaGrande, 'tamarutaca-luva', COR_DAS_LUVAS, opcoes, [
    [[-0.2, -0.06, 0.1], [-1, 0.1, 0.5], [0.13, 0.12, 0.13]], [[0.12, -0.24, 0.12], [0.5, -0.7, 0.6], [0.14, 0.12, 0.12]], [[0.2, -0.05, -0.08], [1, 0.2, -0.4], [0.12, 0.1, 0.14]], [[-0.08, -0.28, -0.08], [-0.4, -1, -0.4], [0.12, 0.1, 0.12]],
  ]);
  adicionarVerrugas(luvaGrande, COR_DA_CARNE, opcoes, [[[0.18, -0.33, 0.19], [0.5, -0.7, 0.6], 0.055], [[-0.31, -0.05, 0.16], [-1, 0.1, 0.5], 0.05], [[0.02, 0.02, 0.21], [0, 0.4, 1], 0.04]]);

  return PATINHAS_DA_BOCA.map(({ lugar, patas }, i) => {
    const grupo = criarJunta(...lugar);
    patas.forEach((pata, j) => adicionarTubo(grupo, 'tamarutaca-patinha-' + i + '-' + j, COR_DA_BARRIGA, opcoes, criarCaminhoDaPatinha(pata), { lados: 4, lado: [1, 0, 0] }));
    cabeca.add(grupo);
    return grupo;
  });
}

export function criarModeloDaTamarutaca(opcoes = {}) {
  return montarComMaisLados(() => montarModeloDaTamarutaca(opcoes));
}

function montarModeloDaTamarutaca(opcoes) {
  const modelo = new THREE.Group();
  const carapaca = obterMaterial(COR_DA_CARAPACA, opcoes);
  const carapacaEscura = obterMaterial(COR_DA_CARAPACA_ESCURA, opcoes);
  const luvas = obterMaterial(COR_DAS_LUVAS, opcoes);

  // Quadril, barriga, patas e cauda
  const corpo = criarJunta(0, ALTURA_DO_QUADRIL, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'tamarutaca-abdomen', criarAbdomen, carapaca, opcoes, CONTORNO_DO_CORPO);
  const patas = [];
  for (const lado of [-1, 1]) {
    for (const z of POSICOES_DAS_PATAS) {
      const pata = criarJunta(0, 0, z);
      adicionarPecaComContorno(pata, 'tamarutaca-pata-' + lado, criarPata(lado), carapacaEscura, opcoes, CONTORNO_DOS_DETALHES);
      pata.userData.lado = lado;
      corpo.add(pata);
      patas.push(pata);
    }
  }
  const cauda = criarJunta(0, -0.18, -0.28);
  adicionarPecaComContorno(cauda, 'tamarutaca-cauda', criarCauda, carapaca, opcoes, CONTORNO_DO_CORPO);
  LEQUE_DA_CAUDA.forEach((pontos, i) => adicionarFolhaComContorno(cauda, 'tamarutaca-leque-' + i, pontos, carapacaEscura, opcoes, 1.15, [0, 0.006, 0]));
  corpo.add(cauda);

  // Tronco corcunda com a placa do peito, cicatrizes, restos de cor, arpão e rede
  const tronco = criarJunta(0, 0.42, 0.02);
  corpo.add(tronco);
  adicionarPecaComContorno(tronco, 'tamarutaca-tronco', criarTronco, carapaca, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(tronco, 'tamarutaca-peito', PONTOS_DA_PLACA_DO_PEITO, obterMaterial(COR_DA_BARRIGA, opcoes), opcoes, 1.06);
  const cicatriz = obterMaterial(COR_DAS_CICATRIZES, opcoes);
  CICATRIZES.forEach((pontos, i) => adicionarFolhaComContorno(tronco, 'tamarutaca-cicatriz-' + i, pontos, cicatriz, opcoes, 1.0));
  RESTOS_DE_COR.forEach(({ cor, pontos }, i) => adicionarFolhaComContorno(tronco, 'tamarutaca-resto-' + i, pontos, obterMaterial(cor, opcoes), opcoes, 1.0, [0, 0, 0.004]));
  adicionarPecaComContorno(tronco, 'tamarutaca-caboDoArpao', criarCaboDoArpao, obterMaterial(COR_DO_CABO_DO_ARPAO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  FARPAS_DO_ARPAO.forEach((pontos, i) => adicionarFolhaComContorno(tronco, 'tamarutaca-farpa-' + i, pontos, obterMaterial(COR_DO_FERRO, opcoes), opcoes, 1.2));
  adicionarFolhaComContorno(tronco, 'tamarutaca-rede', PONTOS_DA_REDE, obterMaterial(COR_DA_REDE, opcoes), opcoes, 1.04, [0.004, 0, 0]);
  CORDAS_DA_REDE.forEach((caminho, i) => adicionarPecaComContorno(tronco, 'tamarutaca-corda-' + i, () => criarTuboPorCaminho(caminho, { lados: 3 }), obterMaterial(COR_DO_CABO_DO_ARPAO, opcoes), opcoes, 0));
  adicionarPecaComContorno(tronco, 'tamarutaca-boia', criarBoia, obterMaterial(COR_DA_BOIA, opcoes), opcoes, CONTORNO_DOS_DETALHES, 0.62, 0.1, -0.1);

  // Cabeça: boca torta cheia de dentes, olhos em talos semicerrados, sobrancelhas, antenas
  const cabeca = criarJunta(0, 0.76, 0.2);
  tronco.add(cabeca);
  adicionarPecaComContorno(cabeca, 'tamarutaca-cabeca', criarCabeca, carapaca, opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
  adicionarFolhaComContorno(cabeca, 'tamarutaca-boca', PONTOS_DA_BOCA, obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.12);
  const dentes = obterMaterial(COR_DOS_DENTES, opcoes);
  DENTES_DE_CIMA.forEach((dente, i) => adicionarFolhaComContorno(cabeca, 'tamarutaca-denteDeCima-' + i, criarPontosDoDente(dente, true), dentes, opcoes, 1.15));
  DENTES_DE_BAIXO.forEach((dente, i) => adicionarFolhaComContorno(cabeca, 'tamarutaca-denteDeBaixo-' + i, criarPontosDoDente(dente, false), dentes, opcoes, 1.15));
  for (const lado of [-1, 1]) {
    const comprimento = lado < 0 ? 0.2 : 0.16; // talos tortos
    const raio = lado < 0 ? 0.06 : 0.07;
    const centro = [lado * 0.14, 0.2 + comprimento + raio * 0.6, 0.15];
    const primeiraDoOlho = cabeca.children.length;
    adicionarPecaComContorno(cabeca, 'tamarutaca-talo-' + lado, criarTaloDoOlho(lado, comprimento), carapacaEscura, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(cabeca, 'tamarutaca-olho-' + lado, criarOlho(raio), obterMaterial(COR_DOS_OLHOS, opcoes, { brilho: 0x5a3a00 }), opcoes, CONTORNO_DOS_DETALHES, ...centro);
    adicionarFolhaComContorno(cabeca, 'tamarutaca-pupila-' + lado, criarPontosDaPupila(centro, raio), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
    adicionarFolhaComContorno(cabeca, 'tamarutaca-palpebra-' + lado, criarPontosDaPalpebra(lado, centro, raio), carapacaEscura, opcoes, 1.1);
    adicionarPecaComContorno(cabeca, 'tamarutaca-sobrancelha-' + lado, criarSobrancelha(lado, centro, raio), carapacaEscura, opcoes, CONTORNO_DOS_DETALHES);
    mudarTamanhoEmVolta(cabeca, primeiraDoOlho, [lado * 0.08, 0.2, 0.1], lado < 0 ? 0.82 : 1.4); // um olho bem maior que o outro (1.0.46)
    adicionarPecaComContorno(cabeca, 'tamarutaca-antena-' + lado, criarAntena(lado, lado < 0), carapacaEscura, opcoes, CONTORNO_DOS_DETALHES);
  }

  // Braços com as luvas (a do lado -1 é maior)
  const ombros = [];
  const cotovelos = [];
  const encaixesDasLuvas = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJunta(lado * 0.52, 0.56, 0.14);
    adicionarPecaComContorno(ombro, 'tamarutaca-bracoDeCima', criarBracoDeCima, carapaca, opcoes, CONTORNO_DOS_DETALHES);
    const cotovelo = criarJunta(0, -0.42, 0);
    adicionarPecaComContorno(cotovelo, 'tamarutaca-antebraco', criarAntebraco, carapaca, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(cotovelo, 'tamarutaca-esporao', criarEsporao, carapacaEscura, opcoes, CONTORNO_DOS_DETALHES);
    const encaixe = criarJunta(0, -0.5, 0);
    const tamanhoDaLuva = lado < 0 ? 1.15 : 1;
    encaixe.scale.setScalar(tamanhoDaLuva);
    adicionarPecaComContorno(encaixe, 'tamarutaca-luva', criarLuva, luvas, opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
    adicionarPecaComContorno(encaixe, 'tamarutaca-punho', criarPunho, obterMaterial(COR_DO_PUNHO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    for (let i = 0; i < 3; i++) {
      adicionarPecaComContorno(encaixe, 'tamarutaca-no', criarNo, carapacaEscura, opcoes, CONTORNO_DOS_DETALHES, (i - 1) * 0.11, -0.14 - Math.abs(i - 1) * 0.03, 0.23);
    }
    cotovelo.add(encaixe);
    ombro.add(cotovelo);
    tronco.add(ombro);
    ombros.push(ombro);
    cotovelos.push(cotovelo);
    encaixesDasLuvas.push(encaixe);
  }

  const patinhasDaBoca = adicionarGrotescoDaTamarutaca({ corpo, tronco, cabeca, luvaGrande: encaixesDasLuvas[0] }, opcoes);

  const partes = { corpo, tronco, cabeca, ombros, cotovelos, encaixesDasLuvas, patas, cauda, patinhasDaBoca };
  juntarPecasParadas(modelo, [corpo, tronco, cabeca, cauda, ...patinhasDaBoca, ...ombros, ...cotovelos, ...encaixesDasLuvas, ...patas]);
  modelo.scale.setScalar(ESCALA_DA_TAMARUTACA);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// ---------- Pose ----------
// Cada ação é uma pose-alvo dos braços e do tronco; a pose final mistura a guarda com as ações
// ligadas (0 a 1). Braço: [giro para a frente/trás (x), abertura para fora]; cotovelo: [dobra (x),
// para dentro]. Índice 0 = braço do lado -1 (a luva grande), 1 = lado +1.
const GUARDA = {
  ombros: [[-0.55, 0.32], [-0.55, 0.32]], cotovelos: [[-1.85, 0.35], [-1.85, 0.35]],
  troncoX: 0.12, troncoY: 0, cabecaX: 0.05, alturaDoQuadril: 0,
};
const POSES_DAS_ACOES = {
  provocacao: { ombros: [[-1.0, 0.15], [-1.0, 0.15]], cotovelos: [[-1.5, 0.75], [-1.5, 0.75]], troncoX: 0.25, troncoY: 0, cabecaX: 0.15, alturaDoQuadril: -0.03 },
  riso: { ombros: [[-0.3, 0.4], [-0.3, 0.4]], cotovelos: [[-1.6, 0.1], [-1.6, 0.1]], troncoX: -0.25, troncoY: 0, cabecaX: -0.35, alturaDoQuadril: 0 },
  avisoUmDois: { ombros: [[-1.3, 0.2], [-1.3, 0.2]], cotovelos: [[-1.7, 0.5], [-1.7, 0.5]], troncoX: 0.05, troncoY: 0, cabecaX: 0.1, alturaDoQuadril: 0.04 },
  socoA: { ombros: [[-1.45, 0.05], [-0.4, 0.35]], cotovelos: [[-0.1, 0], [-1.9, 0.35]], troncoX: 0.35, troncoY: 0.35, cabecaX: 0.1, alturaDoQuadril: -0.04 },
  socoB: { ombros: [[-0.4, 0.35], [-1.45, 0.05]], cotovelos: [[-1.9, 0.35], [-0.1, 0]], troncoX: 0.35, troncoY: -0.35, cabecaX: 0.1, alturaDoQuadril: -0.04 },
  // Socos no chão (versão 1.0.66): a onda sai da luva que bateu
  socoNoChaoA: { ombros: [[-1.12, 0.06], [-0.2, 0.4]], cotovelos: [[0, 0], [-1.9, 0.3]], troncoX: 0.55, troncoY: 0.38, cabecaX: 0, alturaDoQuadril: -0.1 },
  socoNoChaoB: { ombros: [[-0.2, 0.4], [-1.12, 0.06]], cotovelos: [[-1.9, 0.3], [0, 0]], troncoX: 0.55, troncoY: -0.38, cabecaX: 0, alturaDoQuadril: -0.1 },
  // Paredão: agachada, de braços bem abertos. Temporal: as duas luvas lá atrás, carregando
  avisoParedao: { ombros: [[-0.7, 1.35], [-0.7, 1.35]], cotovelos: [[-0.4, 0], [-0.4, 0]], troncoX: 0.4, troncoY: 0, cabecaX: -0.1, alturaDoQuadril: -0.14 },
  avisoTemporal: { ombros: [[0.85, 0.3], [0.85, 0.3]], cotovelos: [[-1.8, 0.1], [-1.8, 0.1]], troncoX: 0.35, troncoY: 0, cabecaX: -0.25, alturaDoQuadril: -0.08 },
  avisoCanhao: { ombros: [[0.7, 0.35], [-0.9, 0.3]], cotovelos: [[-1.7, 0.2], [-1.7, 0.4]], troncoX: -0.1, troncoY: -0.45, cabecaX: 0.15, alturaDoQuadril: -0.06 },
  canhao: { ombros: [[-1.05, 0.08], [-0.4, 0.4]], cotovelos: [[0, 0], [-1.6, 0.3]], troncoX: 0.65, troncoY: 0.3, cabecaX: 0.1, alturaDoQuadril: -0.14 },
  avisoInvestida: { ombros: [[-1.0, 0.15], [-1.0, 0.15]], cotovelos: [[-1.2, 0.3], [-1.2, 0.3]], troncoX: 0.6, troncoY: 0, cabecaX: 0.35, alturaDoQuadril: -0.1 },
  investida: { ombros: [[-1.35, 0.1], [-1.35, 0.1]], cotovelos: [[-0.7, 0.35], [-0.7, 0.35]], troncoX: 0.75, troncoY: 0, cabecaX: 0.4, alturaDoQuadril: -0.06 },
  avisoTerremoto: { ombros: [[-2.9, 0.2], [-2.9, 0.2]], cotovelos: [[-0.5, 0.3], [-0.5, 0.3]], troncoX: -0.25, troncoY: 0, cabecaX: -0.15, alturaDoQuadril: 0.08 },
  terremoto: { ombros: [[-0.75, 0.15], [-0.75, 0.15]], cotovelos: [[0, 0.1], [0, 0.1]], troncoX: 0.6, troncoY: 0, cabecaX: 0.2, alturaDoQuadril: -0.16 },
  furia: { ombros: [[-1.5, 1.15], [-1.5, 1.15]], cotovelos: [[-0.6, -0.2], [-0.6, -0.2]], troncoX: -0.3, troncoY: 0, cabecaX: -0.35, alturaDoQuadril: 0.05 },
  tonta: { ombros: [[0.05, 0.25], [0.05, 0.25]], cotovelos: [[-0.3, 0], [-0.3, 0]], troncoX: 0.3, troncoY: 0, cabecaX: 0.45, alturaDoQuadril: -0.08 },
};
const ORDEM_DAS_ACOES = Object.keys(POSES_DAS_ACOES);
// A pose zerada (a base dos chefes usa para começar cada quadro); os valores extras:
// passo (fase das patas), corrida (0 a 1), tremor (0 a 1), preso (a luva grande presa no chão, 0 a 1)
export const POSE_ZERADA_DA_TAMARUTACA = Object.fromEntries([...ORDEM_DAS_ACOES, 'passo', 'corrida', 'tremor', 'preso'].map((chave) => [chave, 0]));
const poseMisturada = { ombros: [[0, 0], [0, 0]], cotovelos: [[0, 0], [0, 0]], troncoX: 0, troncoY: 0, cabecaX: 0, alturaDoQuadril: 0 };

function misturarPose(alvo, peso) {
  if (peso <= 0.001) return;
  for (let i = 0; i < 2; i++) {
    for (let eixo = 0; eixo < 2; eixo++) {
      poseMisturada.ombros[i][eixo] += (alvo.ombros[i][eixo] - poseMisturada.ombros[i][eixo]) * peso;
      poseMisturada.cotovelos[i][eixo] += (alvo.cotovelos[i][eixo] - poseMisturada.cotovelos[i][eixo]) * peso;
    }
  }
  poseMisturada.troncoX += (alvo.troncoX - poseMisturada.troncoX) * peso;
  poseMisturada.troncoY += (alvo.troncoY - poseMisturada.troncoY) * peso;
  poseMisturada.cabecaX += (alvo.cabecaX - poseMisturada.cabecaX) * peso;
  poseMisturada.alturaDoQuadril += (alvo.alturaDoQuadril - poseMisturada.alturaDoQuadril) * peso;
}

// Pose a cada quadro. pose: os valores de POSE_ZERADA_DA_TAMARUTACA (0 a 1); tempo: segundos de vida
export function posarTamarutaca(partes, pose, tempo = 0) {
  for (let i = 0; i < 2; i++) {
    poseMisturada.ombros[i][0] = GUARDA.ombros[i][0];
    poseMisturada.ombros[i][1] = GUARDA.ombros[i][1];
    poseMisturada.cotovelos[i][0] = GUARDA.cotovelos[i][0];
    poseMisturada.cotovelos[i][1] = GUARDA.cotovelos[i][1];
  }
  poseMisturada.troncoX = GUARDA.troncoX;
  poseMisturada.troncoY = GUARDA.troncoY;
  poseMisturada.cabecaX = GUARDA.cabecaX;
  poseMisturada.alturaDoQuadril = GUARDA.alturaDoQuadril;
  for (const acao of ORDEM_DAS_ACOES) misturarPose(POSES_DAS_ACOES[acao], Math.min(1, pose[acao] || 0));

  // Balanço de boxeador (some nas ações fortes), tremor de força, cambaleio de tonta, riso
  const acaoForte = Math.min(1, pose.canhao + pose.investida + pose.terremoto + pose.tonta + pose.furia);
  const balanco = Math.sin(tempo * 4.2) * (1 - acaoForte);
  const tremor = Math.sin(tempo * 55) * 0.06 * Math.max(pose.tremor, pose.avisoCanhao, pose.furia * 0.7);
  const cambaleio = Math.sin(tempo * 3) * pose.tonta;
  const risada = Math.sin(tempo * 30) * 0.05 * pose.riso;
  const balancoDasLuvas = Math.sin(tempo * 9) * 0.25 * pose.avisoUmDois;
  partes.corpo.position.y = ALTURA_DO_QUADRIL + poseMisturada.alturaDoQuadril + Math.abs(balanco) * 0.03 + Math.abs(Math.sin(pose.passo * 2)) * 0.04 * pose.corrida;
  partes.corpo.rotation.z = balanco * 0.04 + cambaleio * 0.12;
  partes.tronco.rotation.set(poseMisturada.troncoX + risada + tremor * 0.5, poseMisturada.troncoY + balanco * 0.05, 0.06 + cambaleio * 0.1 + tremor);
  partes.cabeca.rotation.set(poseMisturada.cabecaX + risada * 1.5, Math.sin(tempo * 1.3) * 0.06, cambaleio * 0.35);
  partes.ombros.forEach((ombro, i) => {
    const lado = i === 0 ? -1 : 1;
    const balancoDoBraco = (i === 0 ? balancoDasLuvas : -balancoDasLuvas) + balanco * 0.06;
    ombro.rotation.set(poseMisturada.ombros[i][0] + balancoDoBraco + tremor, 0, lado * poseMisturada.ombros[i][1]);
    partes.cotovelos[i].rotation.set(poseMisturada.cotovelos[i][0], 0, -lado * poseMisturada.cotovelos[i][1]);
  });
  // Luva presa na areia: o braço grande puxa, tremendo
  if (pose.preso > 0.01) partes.ombros[0].rotation.x += Math.sin(tempo * 24) * 0.05 * pose.preso;
  // Patas: andando, correndo ou raspando a areia (aviso da investida)
  const fase = pose.passo;
  partes.patas.forEach((pata, i) => {
    const raspando = i === 0 ? Math.sin(tempo * 16) * 0.5 * pose.avisoInvestida : 0;
    pata.rotation.x = Math.sin(fase + i * 1.4) * 0.45 * pose.corrida + raspando;
    pata.rotation.z = Math.cos(fase + i * 1.4) * 0.15 * pose.corrida * pata.userData.lado;
  });
  partes.cauda.rotation.y = Math.sin(tempo * 2.1) * 0.12;
  partes.cauda.rotation.x = 0.1 * pose.investida;
  // As patinhas da boca nunca param (mais depressa quando ela vai bater)
  partes.patinhasDaBoca.forEach((grupo, i) => {
    const pressa = 1 + Math.min(1, pose.tremor + pose.furia);
    grupo.rotation.set(Math.sin(tempo * 7 * pressa + i * 2.1) * 0.28 - pose.furia * 0.5, 0, Math.sin(tempo * 5.3 * pressa + i * 1.3) * 0.2);
  });
}

// ---------- Efeitos de areia (onda do soco-canhão e anel do terremoto) ----------

function criarExtrasDaTamarutaca(cena, opcoes) {
  // Monte de areia que corre pelo chão (a frente da onda)
  const monte = new THREE.Mesh(
    criarPecaPorAneis([
      { y: 0, pontos: anelRedondo(7, 0.75, 0.45), luz: 0.85 },
      { y: 0.28, pontos: anelRedondo(7, 0.5, 0.3), luz: 1.0 },
      { y: 0.45, pontos: anelRedondo(7, 0.15, 0.1), luz: 1.1 },
    ]),
    obterMaterial(COR_DA_AREIA, opcoes),
  );
  monte.visible = false;
  cena.add(monte);
  // Anel de areia do terremoto: uma fita deitada que cresce (o raio vem da escala)
  const pontosDoAnel = [];
  const LADOS_DO_ANEL = 40;
  for (let i = 0; i <= LADOS_DO_ANEL; i++) {
    const angulo = (i / LADOS_DO_ANEL) * Math.PI * 2;
    pontosDoAnel.push(Math.sin(angulo), Math.cos(angulo));
  }
  const posicoes = [];
  for (let i = 0; i < LADOS_DO_ANEL; i++) {
    const [ax, az, bx, bz] = [pontosDoAnel[i * 2], pontosDoAnel[i * 2 + 1], pontosDoAnel[i * 2 + 2], pontosDoAnel[i * 2 + 3]];
    // Dentro (raio 1) baixo e fora (raio 1,08) alto: uma beirada de areia
    posicoes.push(ax * 0.92, 0.05, az * 0.92, bx * 0.92, 0.05, bz * 0.92, bx * 1.06, 0.35, bz * 1.06);
    posicoes.push(ax * 0.92, 0.05, az * 0.92, bx * 1.06, 0.35, bz * 1.06, ax * 1.06, 0.35, az * 1.06);
  }
  const geometriaDoAnel = new THREE.BufferGeometry();
  geometriaDoAnel.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  geometriaDoAnel.computeVertexNormals();
  const materialDoAnel = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: COR_DA_AREIA, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  const anel = new THREE.Mesh(geometriaDoAnel, materialDoAnel);
  anel.visible = false;
  cena.add(anel);
  return {
    monte,
    anel,
    onda: { ativa: false, x: 0, z: 0, direcaoX: 0, direcaoZ: 1, distancia: 0, jaAcertou: false, tempoAteAPoeira: 0 },
    terremoto: { ativo: false, x: 0, z: 0, raio: 0, jaAcertou: false },
  };
}

function esconderExtrasDaTamarutaca(chefe) {
  const extras = chefe.extras;
  extras.onda.ativa = false;
  extras.terremoto.ativo = false;
  extras.monte.visible = false;
  extras.anel.visible = false;
}

// A onda e o anel andam mesmo com o chefe em outro estado (são soltos no chão)
function atualizarExtrasDaTamarutaca(chefe, segundos) {
  const extras = chefe.extras;
  const contexto = chefe.contexto;
  const jogador = contexto.posicaoDoJogador;
  const onda = extras.onda;
  if (onda.ativa) {
    onda.distancia += VELOCIDADE_DA_ONDA_DE_AREIA * segundos;
    const frenteX = onda.x + onda.direcaoX * onda.distancia;
    const frenteZ = onda.z + onda.direcaoZ * onda.distancia;
    const centro = contexto.centroDaIlha;
    const saiuDaIlha = Math.hypot(frenteX - centro.x, frenteZ - centro.z) > RAIO_DA_ILHA;
    if (onda.distancia >= ALCANCE_DA_ONDA_DE_AREIA || saiuDaIlha) {
      onda.ativa = false;
      extras.monte.visible = false;
    } else {
      extras.monte.visible = true;
      extras.monte.position.set(frenteX, 0, frenteZ);
      extras.monte.rotation.y = Math.atan2(onda.direcaoX, onda.direcaoZ) + Math.PI / 2;
      extras.monte.scale.set(1, 0.7 + Math.sin(onda.distancia * 3) * 0.3, 1);
      onda.tempoAteAPoeira -= segundos;
      if (onda.tempoAteAPoeira <= 0) {
        onda.tempoAteAPoeira = 0.06;
        contexto.efeitos.poeira(frenteX, 0.2, frenteZ, 0.7);
      }
      // Acerta quem estiver na linha, perto da frente da onda (no chão)
      const relativoX = jogador.x - onda.x;
      const relativoZ = jogador.z - onda.z;
      const aoLongo = relativoX * onda.direcaoX + relativoZ * onda.direcaoZ;
      const deLado = Math.abs(relativoX * onda.direcaoZ - relativoZ * onda.direcaoX);
      const estaNaFrente = aoLongo > onda.distancia - 0.8 && aoLongo < onda.distancia + 0.4;
      if (!onda.jaAcertou && estaNaFrente && deLado < MEIA_LARGURA_DA_ONDA_DE_AREIA && !contexto.jogadorEstaNoAr()) {
        onda.jaAcertou = tentarAcertarJogador(chefe, frenteX - onda.direcaoX, frenteZ - onda.direcaoZ, FORCA_DA_ONDA_DE_AREIA);
      }
    }
  }
  const terremoto = extras.terremoto;
  if (terremoto.ativo) {
    terremoto.raio += VELOCIDADE_DO_ANEL_DE_AREIA * segundos;
    if (terremoto.raio >= RAIO_MAXIMO_DO_ANEL) {
      terremoto.ativo = false;
      extras.anel.visible = false;
    } else {
      extras.anel.visible = true;
      extras.anel.position.set(terremoto.x, 0, terremoto.z);
      extras.anel.scale.set(terremoto.raio, 1, terremoto.raio);
      extras.anel.material.opacity = 0.9 * (1 - terremoto.raio / RAIO_MAXIMO_DO_ANEL) + 0.1;
      // Pular por cima: no ar, o anel passa por baixo
      const distancia = Math.hypot(jogador.x - terremoto.x, jogador.z - terremoto.z);
      if (!terremoto.jaAcertou && Math.abs(distancia - terremoto.raio) < MEIA_LARGURA_DO_ANEL && !contexto.jogadorEstaNoAr()) {
        terremoto.jaAcertou = tentarAcertarJogador(chefe, terremoto.x, terremoto.z, FORCA_DO_TERREMOTO);
      }
    }
  }
}

// Posição da luva grande (o soco-canhão bate ali): na frente do corpo
function medirPontoDaLuva(chefe, distancia) {
  return [chefe.x + Math.sin(chefe.angulo) * distancia, chefe.z + Math.cos(chefe.angulo) * distancia];
}

// ---------- Estados de luta (máquina de estados) ----------

// Rondando: vai até perto do jogador, de frente para ele; depois de uma espera, escolhe um ataque
const ESTADO_RONDANDO = {
  nome: 'rondando',
  entrar(chefe) {
    chefe.dados.espera = sortearEntre(ESPERA_ENTRE_ATAQUES_MINIMA, ESPERA_ENTRE_ATAQUES_MAXIMA);
  },
  atualizar(chefe, segundos) {
    const ateOJogador = medirAteOJogador(chefe);
    virarChefePara(chefe, ateOJogador.angulo, VELOCIDADE_DE_VIRAR, segundos);
    const falta = ateOJogador.distancia - DISTANCIA_QUE_ELA_QUER_FICAR;
    if (Math.abs(falta) > 0.3) {
      const sentido = Math.sign(falta);
      andarComChefe(chefe, ateOJogador.direcaoX * sentido, ateOJogador.direcaoZ * sentido, Math.min(Math.abs(falta), VELOCIDADE_ANDANDO * segundos));
      chefe.poseAlvo.corrida = 1;
    }
    chefe.pose.passo += segundos * 9 * (chefe.poseAlvo.corrida || 0.2);
    chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
    if (chefe.tempoNoEstado < chefe.dados.espera) return;
    mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe, ateOJogador.distancia));
  },
};

// Escolhe o próximo ataque pela distância (sem repetir o anterior, se der)
function escolherAtaque(chefe, distancia) {
  // O golpe que o deixa tonto é com o corpo (versão 1.0.60)
  if (chefe.precisaDeGolpeFisico) {
    const fisicos = distancia <= DISTANCIA_DE_PERTO ? [ESTADO_AVISO_DO_UM_DOIS, ESTADO_SOCOS_DO_CANHAO] : [ESTADO_SOCOS_DO_CANHAO, ESTADO_AVISO_DA_INVESTIDA];
    if (chefe.fase >= 2) fisicos.push(ESTADO_AVISO_DO_TERREMOTO);
    chefe.ultimoAtaque = fisicos[Math.floor(Math.random() * fisicos.length)];
    return chefe.ultimoAtaque;
  }
  if (ehHoraDoGolpeFinal(chefe)) {
    chefe.ultimoAtaque = ESTADO_TEMPORAL;
    return ESTADO_TEMPORAL;
  }
  if (chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
    chefe.ultimoAtaque = ESTADO_PAREDAO;
    return ESTADO_PAREDAO;
  }
  const opcoes = [];
  if (chefe.fase >= 2 && Math.random() < CHANCE_DO_TERREMOTO) opcoes.push(ESTADO_AVISO_DO_TERREMOTO);
  else if (distancia <= DISTANCIA_DE_PERTO) opcoes.push(ESTADO_AVISO_DO_UM_DOIS, ESTADO_AVISO_DO_UM_DOIS, ESTADO_SOCOS_DO_CANHAO);
  else if (distancia <= DISTANCIA_DE_LONGE) opcoes.push(ESTADO_SOCOS_DO_CANHAO, ESTADO_AVISO_DA_INVESTIDA);
  else opcoes.push(ESTADO_AVISO_DA_INVESTIDA);
  const semRepetir = opcoes.filter((estado) => estado !== chefe.ultimoAtaque);
  const lista = semRepetir.length > 0 ? semRepetir : opcoes;
  const escolhido = lista[Math.floor(Math.random() * lista.length)];
  chefe.ultimoAtaque = escolhido;
  return escolhido;
}

// Recuperando depois de um ataque (sem ficar tonta)
function criarEstadoRecuperando(duracao) {
  return {
    nome: 'recuperando',
    atualizar(chefe) {
      if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
    },
  };
}
const ESTADO_RECUPERANDO_DO_UM_DOIS = criarEstadoRecuperando(DESCANSO_DEPOIS_DO_UM_DOIS);
// Tonta depois do canhão, do terremoto e do paredão, e se bater numa pedra ou coqueiro (versão 1.0.55)
const ESTADO_FREANDO = criarEstadoRecuperando(DESCANSO_DEPOIS_DA_INVESTIDA);
const ESTADO_TONTA = criarEstadoTonto({ lerProximo: () => ESTADO_RONDANDO });
const ESTADO_TONTA_DA_BATIDA = criarEstadoTonto({ duracao: TEMPO_TONTO_DA_BATIDA, lerProximo: () => ESTADO_RONDANDO });

// Um-dois: ergue as luvas e balança...
const ESTADO_AVISO_DO_UM_DOIS = {
  nome: 'avisoDoUmDois',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    chefe.poseAlvo.avisoUmDois = 1;
    if (chefe.tempoNoEstado >= AVISO_DO_UM_DOIS) mudarDeEstadoDoChefe(chefe, ESTADO_UM_DOIS);
  },
};
// ...e dá 2 socos rápidos, avançando um pouco em cada um
const ESTADO_UM_DOIS = {
  nome: 'umDois',
  ehFisico: true,
  entrar(chefe) {
    chefe.dados.socosDados = 0;
  },
  atualizar(chefe, segundos) {
    const tempo = chefe.tempoNoEstado;
    const indiceDoSoco = Math.min(1, Math.floor(tempo / TEMPO_DE_CADA_SOCO));
    chefe.poseAlvo[indiceDoSoco === 0 ? 'socoA' : 'socoB'] = 1;
    if (tempo < TEMPO_DE_CADA_SOCO * 2) {
      andarComChefe(chefe, Math.sin(chefe.angulo), Math.cos(chefe.angulo), (AVANCO_EM_CADA_SOCO / TEMPO_DE_CADA_SOCO) * segundos);
    }
    // Cada soco acerta no meio do movimento
    const momentoDoSoco = (chefe.dados.socosDados + 0.5) * TEMPO_DE_CADA_SOCO;
    if (chefe.dados.socosDados < 2 && tempo >= momentoDoSoco) {
      soltarOndaDoSoco(chefe, chefe.dados.socosDados === 0 ? -1 : 1);
      chefe.dados.socosDados += 1;
      chefe.contexto.efeitos.soco();
      const ateOJogador = medirAteOJogador(chefe);
      const jogador = chefe.contexto.posicaoDoJogador;
      if (ateOJogador.distancia <= ALCANCE_DO_SOCO && medirAnguloForaDaFrente(chefe, jogador.x, jogador.z) <= ANGULO_DO_SOCO) {
        tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DO_SOCO);
      }
    }
    if (tempo >= TEMPO_DE_CADA_SOCO * 2 + 0.15) {
      mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO_DO_UM_DOIS);
    }
  },
};

// Soco-canhão: primeiro uns socos rápidos, um por onda...
const ESTADO_SOCOS_DO_CANHAO = criarSerieDeSocos({
  nome: 'socosDoCanhao', aviso: AVISO_DOS_SOCOS_DO_CANHAO, posarAviso: { avisoCanhao: 0.6 },
  lerTotal: (chefe) => SOCOS_ANTES_DO_CANHAO[chefe.fase >= 2 ? 1 : 0], intervalo: INTERVALO_DOS_SOCOS_DO_CANHAO,
  lerProximo: () => ESTADO_AVISO_DO_CANHAO,
});
// ...recua o braço grande e treme...
const ESTADO_AVISO_DO_CANHAO = {
  nome: 'avisoDoCanhao',
  atualizar(chefe, segundos) {
    // Mira até perto do fim do aviso (dá para sair da linha no último instante)
    if (chefe.tempoNoEstado < AVISO_DO_CANHAO * 0.75) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    chefe.poseAlvo.avisoCanhao = 1;
    chefe.poseAlvo.tremor = 1;
    if (chefe.tempoNoEstado >= AVISO_DO_CANHAO) mudarDeEstadoDoChefe(chefe, ESTADO_CANHAO);
  },
};
// ...soca o chão: a onda de areia sai em linha reta e a luva fica presa
const ESTADO_CANHAO = {
  nome: 'canhao',
  ehFisico: true,
  atualizar(chefe) {
    chefe.poseAlvo.canhao = 1;
    if (chefe.tempoNoEstado < MOMENTO_DO_CANHAO) return;
    const [luvaX, luvaZ] = medirPontoDaLuva(chefe, 1.3);
    const efeitos = chefe.contexto.efeitos;
    efeitos.soco();
    efeitos.tremer(0.3);
    efeitos.ondaNoChao(luvaX, 0, luvaZ);
    efeitos.poeira(luvaX, 0.2, luvaZ, 1.3);
    Object.assign(chefe.extras.onda, {
      ativa: true, x: luvaX, z: luvaZ, direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo),
      distancia: 0, jaAcertou: false, tempoAteAPoeira: 0,
    });
    mudarDeEstadoDoChefe(chefe, ESTADO_LUVA_PRESA);
  },
};
const ESTADO_LUVA_PRESA = {
  nome: 'luvaPresa',
  tempoReal: true, // a abertura não encurta com a velocidade
  atualizar(chefe) {
    const puxando = chefe.tempoNoEstado >= TEMPO_COM_A_LUVA_PRESA;
    chefe.poseAlvo.canhao = puxando ? 0.4 : 1;
    chefe.poseAlvo.preso = puxando ? 0 : 1;
    chefe.poseAlvo.tremor = puxando ? 1 : 0;
    if (chefe.tempoNoEstado >= TEMPO_COM_A_LUVA_PRESA && !chefe.dados.soltou) {
      chefe.dados.soltou = true;
      const [luvaX, luvaZ] = medirPontoDaLuva(chefe, 1.3);
      chefe.contexto.efeitos.poeira(luvaX, 0.2, luvaZ, 0.9); // arranca a luva da areia
    }
    if (chefe.tempoNoEstado >= TEMPO_COM_A_LUVA_PRESA + TEMPO_PUXANDO_A_LUVA) mudarDeEstadoDoChefe(chefe, ESTADO_TONTA);
  },
};

// Investida: abaixa a cabeça e raspa a areia (a direção fica travada no fim do aviso)...
const ESTADO_AVISO_DA_INVESTIDA = {
  nome: 'avisoDaInvestida',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 1.5, segundos);
    chefe.poseAlvo.avisoInvestida = 1;
    chefe.dados.tempoAteAPoeira = (chefe.dados.tempoAteAPoeira ?? 0) - segundos;
    if (chefe.dados.tempoAteAPoeira <= 0) {
      chefe.dados.tempoAteAPoeira = 0.25;
      const [pataX, pataZ] = medirPontoDaLuva(chefe, -0.3);
      chefe.contexto.efeitos.poeira(pataX, 0.1, pataZ, 0.5);
    }
    if (chefe.tempoNoEstado >= AVISO_DA_INVESTIDA) mudarDeEstadoDoChefe(chefe, ESTADO_INVESTIDA);
  },
};
// ...e corre reto. Bateu em pedra ou coqueiro: tonta. Na beira ou no fim da corrida: freia e dá um soco.
const ESTADO_INVESTIDA = {
  nome: 'investida',
  ehFisico: true,
  entrar(chefe) {
    chefe.dados.direcaoX = Math.sin(chefe.angulo);
    chefe.dados.direcaoZ = Math.cos(chefe.angulo);
    chefe.dados.jaAcertou = false;
    chefe.dados.tempoAteAPoeira = 0;
  },
  atualizar(chefe, segundos) {
    const dados = chefe.dados;
    chefe.poseAlvo.investida = 1;
    chefe.poseAlvo.corrida = 1;
    chefe.pose.passo += segundos * 22;
    chefe.poseAlvo.passo = chefe.pose.passo;
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DA_INVESTIDA * segundos);
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.08;
      chefe.contexto.efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    const ateOJogador = medirAteOJogador(chefe);
    if (!dados.jaAcertou && ateOJogador.distancia < chefe.raio + 0.6) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DA_INVESTIDA);
    }
    if (passo.bateuEmSolido) {
      const efeitos = chefe.contexto.efeitos;
      efeitos.soco();
      efeitos.tremer(0.35);
      efeitos.ondaNoChao(chefe.x + dados.direcaoX, 0, chefe.z + dados.direcaoZ);
      efeitos.poeira(chefe.x + dados.direcaoX, 0.6, chefe.z + dados.direcaoZ, 1.4);
      chefe.contexto.baterEmSolido?.(passo.solido);
      mudarDeEstadoDoChefe(chefe, ESTADO_TONTA_DA_BATIDA);
      return;
    }
    if (passo.bateuNaBeira || chefe.tempoNoEstado >= DURACAO_MAXIMA_DA_INVESTIDA) mudarDeEstadoDoChefe(chefe, ESTADO_SOCO_DEPOIS_DE_FREAR);
  },
};
const ESTADO_SOCO_DEPOIS_DE_FREAR = criarSerieDeSocos({
  nome: 'socoDepoisDeFrear', aviso: PARADA_ANTES_DO_SOCO_DA_INVESTIDA, posarAviso: { avisoCanhao: 0.7 },
  lerTotal: () => 1, intervalo: INTERVALO_DOS_SOCOS_DO_CANHAO, lerProximo: () => ESTADO_FREANDO,
});

// Terremoto (fase 2): levanta as duas luvas...
const ESTADO_AVISO_DO_TERREMOTO = {
  nome: 'avisoDoTerremoto',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    chefe.poseAlvo.avisoTerremoto = 1;
    chefe.poseAlvo.tremor = chefe.tempoNoEstado > AVISO_DO_TERREMOTO * 0.5 ? 1 : 0;
    if (chefe.tempoNoEstado >= AVISO_DO_TERREMOTO) mudarDeEstadoDoChefe(chefe, ESTADO_TERREMOTO);
  },
};
// ...bate no chão: o anel de areia se espalha (pule por cima)
const ESTADO_TERREMOTO = {
  nome: 'terremoto',
  ehFisico: true,
  atualizar(chefe) {
    chefe.poseAlvo.terremoto = 1;
    if (chefe.tempoNoEstado < MOMENTO_DO_TERREMOTO || chefe.dados.bateu) {
      if (chefe.tempoNoEstado >= MOMENTO_DO_TERREMOTO + 0.35) {
        mudarDeEstadoDoChefe(chefe, ESTADO_SOCOS_DO_TERREMOTO);
      }
      return;
    }
    chefe.dados.bateu = true;
    const efeitos = chefe.contexto.efeitos;
    efeitos.terremoto();
    efeitos.tremer(0.5);
    efeitos.ondaNoChao(chefe.x, 0, chefe.z);
    const [luvaX, luvaZ] = medirPontoDaLuva(chefe, 1.1);
    efeitos.poeira(luvaX, 0.2, luvaZ, 1.6);
    Object.assign(chefe.extras.terremoto, { ativo: true, x: chefe.x, z: chefe.z, raio: chefe.raio, jaAcertou: false });
  },
};
// Depois do anel (que se pula), gira socando o chão em volta: uma onda por soco
const ESTADO_SOCOS_DO_TERREMOTO = criarSerieDeSocos({
  nome: 'socosDoTerremoto', lerTotal: () => SOCOS_DO_TERREMOTO, intervalo: INTERVALO_DOS_SOCOS_DO_TERREMOTO, velocidade: VELOCIDADE_DAS_ONDAS_DO_TERREMOTO,
  preparar(chefe) {
    chefe.dados.comeco = chefe.angulo;
  },
  medirAngulo: (chefe, indice) => chefe.dados.comeco + (indice / SOCOS_DO_TERREMOTO) * Math.PI * 2,
  lerProximo: () => ESTADO_TONTA,
});

// Fase 2 e fase 3 (socosDaTamarutaca.js)
const ESTADO_PAREDAO = criarParedao({ lerProximo: () => ESTADO_TONTA });
const ESTADO_TEMPORAL = criarTemporalDeSocos({ lerProximo: () => ESTADO_TONTA });

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DA_TAMARUTACA = {
  nome: 'TAMARUTACA',
  criarModelo: criarTamarutacaNoJogo,
  posar: posarTamarutaca,
  vestir: vestirTamarutaca,
  criarExtras: criarExtrasDaTamarutaca,
  atualizarExtras: atualizarExtrasDaTamarutaca,
  esconderExtras: esconderExtrasDaTamarutaca,
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.8,
  alturaAMaisDoAlvo: 1.2,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  estadoTonto: ESTADO_TONTA,
  cara: {
    semContorno: true, junta: (partes) => partes.cabeca, giro: 0.95, boca: [0, -0.08, 0.36], galo: { lugar: [0.02, 0.2, 0.06], raio: 0.12 },
    olhos: [{ lugar: [-0.23, 0.48, 0.2], raio: 0.15 }, { lugar: [0.23, 0.47, 0.22], raio: 0.175 }],
  },
  poseZerada: POSE_ZERADA_DA_TAMARUTACA,
};

// Visualizador (index.html?visualizar=tamarutaca): recebe os valores da pose escolhida mais
// fasePasso, corrida e tempoVivo (objeto reaproveitado)
const poseDoVisualizador = { ...POSE_ZERADA_DA_TAMARUTACA };
export function posarTamarutacaNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DA_TAMARUTACA);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  poseDoVisualizador.corrida = valores.corrida || 0;
  posarTamarutaca(partes, poseDoVisualizador, valores.tempoVivo || 0);
  if (partes.ilustrada) vestirTamarutaca(partes, poseDoVisualizador, valores.tempoVivo || 0); // o visual novo
}
// Todos os avisos e ataques, na ordem da luta
export const POSES_DA_TAMARUTACA_NO_VISUALIZADOR = [
  { nome: 'Guarda', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Aviso: um-dois', valores: { avisoUmDois: 1 } },
  { nome: 'Um-dois: 1º soco', valores: { socoA: 1 } },
  { nome: 'Um-dois: 2º soco', valores: { socoB: 1 } },
  { nome: 'Soco no chão (luva grande)', valores: { socoNoChaoA: 1 } },
  { nome: 'Soco no chão (outra luva)', valores: { socoNoChaoB: 1 } },
  { nome: 'Aviso: soco-canhão', valores: { avisoCanhao: 1, tremor: 1 } },
  { nome: 'Soco-canhão (luva presa)', valores: { canhao: 1, preso: 1 } },
  { nome: 'Aviso: investida', valores: { avisoInvestida: 1 } },
  { nome: 'Investida', valores: { investida: 1, corrida: 1 } },
  { nome: 'Tonta (bateu ou sem vida)', valores: { tonta: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1, tremor: 1 } },
  { nome: 'Aviso: terremoto', valores: { avisoTerremoto: 1, tremor: 1 } },
  { nome: 'Terremoto', valores: { terremoto: 1 } },
  { nome: 'Aviso: paredão', valores: { avisoParedao: 1, tremor: 1 } },
  { nome: 'Aviso: temporal de socos', valores: { avisoTemporal: 1, tremor: 1 } },
];
