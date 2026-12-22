// Foca-leopardo, chefe da ilha de gelo (versão 1.0.37, etapa R5; ROGUELITE.md 4.6).
// Comprida e pesada, cinza-escura, manchada, com uma bocarra de cobra. Maligna (seção 4): olhos
// pequenos e semicerrados, sobrancelha pesada, dentes demais, cicatrizes, um arpão velho no lombo e
// um trapo de rede no rabo. Cor forte só nos olhos e na boca.
// Modelo segundo o MODELAGEM.md: corpo por anéis deitados, nadadeiras em folhas, contorno preto e
// toon de 2 tons. Olha para +z.
//
// A luta (os tiros são os de projeteis.js e somem quando ela leva um bicho):
// - DESLIZE: deita e recua; desliza de barriga e RICOCHETEIA nos blocos e na beira, 2 vezes.
// - MORDIDA: de perto, ergue o pescoço e dá um bote curto.
// - SOPRO DE GELO: enche o peito e sopra rajadas de cacos em leque, uma pelos vãos da outra.
// - RABADA NA NEVE: levanta o rabo e bate: rodas de bolas de neve, que saem fazendo curva.
// - ESTALACTITES (fase 2): urra para o alto; caem onde há sombra e soltam cacos para os lados.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho, montarComMaisLados } from './geometriaFacetada.js';
import {
  adicionarBaba, adicionarCracas, adicionarPelancas, adicionarPresas, adicionarRemendo, adicionarTubo, adicionarVerrugas, colocarPelaPele,
  criarMedidorDeitado, mudarTamanhoEmVolta, seguirPele, COR_DA_CARNE, COR_DA_GENGIVA,
} from './detalhesGrotescos.js';
import { criarChuva, sortearPontoPertoDoJogador } from './chuvaDoChefe.js';
import { criarFlocoDeNeve, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarNevasca } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, andarComChefe } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.25;
const RAIO_DO_CORPO = 0.95; // metros (para golpes e empurrão)
const VELOCIDADE_ANDANDO = 2.7; // metros por segundo
const VELOCIDADE_DE_VIRAR = 3.6; // radianos por segundo
const DISTANCIA_QUE_ELA_QUER_FICAR = 3.4; // metros do jogador
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.45; // segundos
const ESPERA_ENTRE_ATAQUES_MAXIMA = 0.95;
const DESCANSO_DEPOIS_DO_ATAQUE = 0.55;
// Deslize
const AVISO_DO_DESLIZE = 0.8;
const VELOCIDADE_DO_DESLIZE = 9.5; // metros por segundo
const RICOCHETES = 2;
const DURACAO_MAXIMA_DE_CADA_TRECHO = 1.7; // segundos
const FORCA_DO_DESLIZE = 0.8; // de 0 a 1: o quanto o jogador voa
const CACOS_NO_RICOCHETE_DA_FASE_2 = 6;
// Mordida
const DISTANCIA_PARA_MORDER = 4; // metros
const AVISO_DA_MORDIDA = 0.55;
const TEMPO_DO_BOTE = 0.22;
const AVANCO_DO_BOTE = 2.3; // metros
const FRENTE_DA_CABECA = 1.5; // metros do meio do corpo até a boca
const RAIO_DA_MORDIDA = 1.05;
const FORCA_DA_MORDIDA = 0.6;
// Sopro de gelo
const AVISO_DO_SOPRO = 0.75;
const RAJADAS_DO_SOPRO = 3;
const RAJADAS_DO_SOPRO_NA_FASE_2 = 4;
const TEMPO_ENTRE_RAJADAS = 0.42;
const CACOS_POR_RAJADA = 6; // as rajadas pares têm um a menos: saem pelos vãos
const VAO_ENTRE_CACOS = 0.3; // radianos
const VELOCIDADE_DOS_CACOS = 3.7;
// Rabada na neve
const AVISO_DA_RABADA = 0.75;
const RODAS_DE_NEVE = 2;
const RODAS_DE_NEVE_NA_FASE_2 = 3;
const TEMPO_ENTRE_RODAS = 0.65;
const BOLAS_NA_RODA = 11;
const VELOCIDADE_DA_NEVE = 3;
const CURVA_DA_NEVE = 0.28; // radianos por segundo
// Estalactites (fase 2)
const AVISO_DAS_ESTALACTITES = 0.9;
const ESTALACTITES = 9;
const TEMPO_ENTRE_ESTALACTITES = 0.28;
const TEMPO_CAINDO = 1.1; // segundos entre a sombra aparecer e a estalactite bater
const RAIO_DA_ESTALACTITE = 0.8;
const ESPALHAR_DAS_ESTALACTITES = 4;
const CACOS_POR_ESTALACTITE = 3;
const VELOCIDADE_DOS_CACOS_DA_ESTALACTITE = 2.4;
const CHANCE_DO_ATAQUE_DA_FASE_2 = 0.4;
// ========================================

// Cores: escuras e sujas; fortes só nos olhos e na boca
const COR_DO_CORPO = 0x47525f;
const COR_DA_BARRIGA = 0x9aa3a4;
const COR_DAS_MANCHAS = 0x222a36;
const COR_DAS_NADADEIRAS = 0x343e4b;
const COR_DOS_OLHOS = 0xc8f03a;
const COR_DA_PUPILA = 0x10140a;
const COR_DA_BOCA = 0xc21a2c;
const COR_DOS_DENTES = 0xe8e0c0;
const COR_DAS_CICATRIZES = 0xb99a98;
const COR_DA_MADEIRA = 0x6a4a30;
const COR_DO_FERRO = 0x7c8086;
const COR_DA_REDE = 0x8a8468;
const TAMANHO = 1.2;

// ---------- Modelo ----------

// Peça por anéis deitada (os anéis andam para +z). Anel: [z, meia largura, meia altura, altura do meio]
const criarPecaDeitada = (aneis, opcoes) => criarPecaPorAneis(aneis, opcoes).rotateX(Math.PI / 2);
const criarAnel = ([z, largura, altura, meio], luz = 1) => ({ y: z, luz, pontos: anelRedondo(8, largura, altura).map(([x, y]) => [x, y - meio]) });
const ANEIS_DO_TRONCO = [[-0.62, 0.4, 0.36, 0.4], [-0.2, 0.55, 0.48, 0.5], [0.3, 0.58, 0.54, 0.56], [0.72, 0.46, 0.46, 0.62], [0.9, 0.34, 0.36, 0.66]];
const criarTronco = () => criarPecaDeitada(ANEIS_DO_TRONCO.map((anel) => criarAnel(anel)));
// Barriga clara: a mesma forma, mais estreita e um pouco mais baixa
const clarear = (aneis) => aneis.map(([z, largura, altura, meio]) => criarAnel([z, largura * 0.9, altura * 0.86, meio - altura * 0.2]));
const criarBarriga = () => criarPecaDeitada(clarear(ANEIS_DO_TRONCO.slice(0, 4)));
// Rabo: em relação à junta dele
const LUGAR_DO_RABO = [0, 0.4, -0.5];
const ANEIS_DO_RABO = [[-1.5, 0.12, 0.09, -0.18], [-1.1, 0.2, 0.17, -0.14], [-0.6, 0.31, 0.28, -0.06], [-0.1, 0.4, 0.36, 0], [0.06, 0.38, 0.34, 0]];
const criarRabo = () => criarPecaDeitada(ANEIS_DO_RABO.map((anel) => criarAnel(anel)));
const criarPontosDaCauda = (lado) => [[lado * 0.02, -0.18, -1.38], [lado * 0.14, -0.16, -1.42], [lado * 0.5, -0.14, -1.85], [lado * 0.42, -0.15, -1.98], [lado * 0.34, -0.14, -1.94], [lado * 0.24, -0.15, -2.06], [lado * 0.16, -0.14, -1.94], [lado * 0.06, -0.15, -1.96]];

// Pescoço e cabeça: em relação à junta do pescoço. A linha da boca fica em ALTURA_DA_BOCA
const LUGAR_DO_PESCOCO = [0, 0.66, 0.72];
const ALTURA_DA_BOCA = 0.12;
const LUGAR_DA_MANDIBULA = [0, ALTURA_DA_BOCA, 0.6];
const criarPescoco = () => criarPecaDeitada([[-0.1, 0.4, 0.4, 0], [0.2, 0.35, 0.36, 0.06], [0.5, 0.33, 0.32, 0.14]].map((anel) => criarAnel(anel)));
const criarAnelDaCabeca = (z, largura, altura, meio, corta = true) => ({
  y: z, luz: 1, pontos: anelRedondo(8, largura, altura).map(([x, y]) => [x, corta ? Math.min(y - meio, -ALTURA_DA_BOCA) : y - meio]),
});
const criarCranio = () => criarPecaDeitada([
  criarAnelDaCabeca(0.42, 0.33, 0.32, 0.16, false), criarAnelDaCabeca(0.66, 0.38, 0.35, 0.2), criarAnelDaCabeca(0.92, 0.34, 0.29, 0.19),
  criarAnelDaCabeca(1.18, 0.27, 0.2, 0.17), criarAnelDaCabeca(1.44, 0.23, 0.17, 0.16), criarAnelDaCabeca(1.58, 0.13, 0.1, 0.17),
]);
const criarFocinho = () => criarPecaDeitada([criarAnel([1.5, 0.11, 0.06, 0.27]), criarAnel([1.6, 0.1, 0.06, 0.25]), criarAnel([1.65, 0.05, 0.03, 0.24])]);
const criarAnelDaMandibula = (z, largura, altura) => ({ y: z, luz: 0.92, pontos: anelRedondo(8, largura, altura).map(([x, y]) => [x, Math.max(y, -0.02)]) });
const criarMandibula = () => criarPecaDeitada([
  criarAnelDaMandibula(-0.12, 0.34, 0.26), criarAnelDaMandibula(0.2, 0.33, 0.24), criarAnelDaMandibula(0.55, 0.26, 0.18), criarAnelDaMandibula(0.85, 0.2, 0.14), criarAnelDaMandibula(0.98, 0.09, 0.07),
]);
const PONTOS_DO_CEU_DA_BOCA = [[-0.32, 0.1, 0.62], [0.32, 0.1, 0.62], [0.25, 0.1, 1.15], [0.12, 0.1, 1.54], [-0.12, 0.1, 1.54], [-0.25, 0.1, 1.15]];
const PONTOS_DO_CHAO_DA_BOCA = [[-0.29, 0.035, 0], [0.29, 0.035, 0], [0.23, 0.035, 0.55], [0.08, 0.035, 0.92], [-0.08, 0.035, 0.92], [-0.23, 0.035, 0.55]];
// Dentes demais e tortos: [lado, z, tamanho, inclinação]; as presas da frente são maiores
const DENTES_DE_CIMA = [
  [-1, 0.76, 0.09, 0], [-1, 0.9, 0.14, 0.02], [-1, 1.04, 0.1, -0.02], [-1, 1.18, 0.15, 0.02], [-1, 1.42, 0.24, 0.03],
  [1, 0.8, 0.12, 0], [1, 0.95, 0.09, 0.02], [1, 1.1, 0.16, -0.02], [1, 1.26, 0.1, 0], [1, 1.44, 0.21, 0.04],
];
const DENTES_DE_BAIXO = [
  [-1, 0.22, 0.11, 0], [-1, 0.36, 0.15, 0.02], [-1, 0.52, 0.09, -0.02], [-1, 0.78, 0.22, 0.02],
  [1, 0.28, 0.14, 0.02], [1, 0.43, 0.1, 0], [1, 0.58, 0.16, -0.02], [1, 0.8, 0.19, 0.02],
];
const medirLarguraDeCima = (z) => THREE.MathUtils.lerp(0.35, 0.18, THREE.MathUtils.clamp((z - 0.7) / 0.8, 0, 1));
const medirLarguraDeBaixo = (z) => THREE.MathUtils.lerp(0.33, 0.17, THREE.MathUtils.clamp((z - 0.2) / 0.7, 0, 1));
const criarPontosDoDente = ([lado, z, tamanho, inclinacao], ehDeCima) => {
  const x = lado * (ehDeCima ? medirLarguraDeCima(z) : medirLarguraDeBaixo(z));
  const base = ehDeCima ? ALTURA_DA_BOCA + 0.02 : 0;
  const sentido = ehDeCima ? -1 : 1;
  return [[x * 1.01, base, z - 0.05], [x * 0.88, base, z + 0.05], [x * 1.02, base + sentido * tamanho, z + inclinacao]];
};
const LUGAR_DO_OLHO = [0.27, 0.36, 0.9];
const RAIO_DO_OLHO = 0.085;
const criarOlho = () => criarPecaPorAneis([
  { y: -RAIO_DO_OLHO, pontos: anelRedondo(5, RAIO_DO_OLHO * 0.45, RAIO_DO_OLHO * 0.45) },
  { y: -RAIO_DO_OLHO * 0.4, pontos: anelRedondo(5, RAIO_DO_OLHO, RAIO_DO_OLHO) },
  { y: RAIO_DO_OLHO * 0.4, pontos: anelRedondo(5, RAIO_DO_OLHO, RAIO_DO_OLHO) },
  { y: RAIO_DO_OLHO, pontos: anelRedondo(5, RAIO_DO_OLHO * 0.45, RAIO_DO_OLHO * 0.45) },
]);
const criarPontosDaPupila = (lado) => {
  const [x, y, z] = LUGAR_DO_OLHO;
  return [[-0.02, -0.065], [0.02, -0.065], [0.016, 0.035], [-0.016, 0.035]].map(([aoLado, acima]) => [
    lado * (x + RAIO_DO_OLHO * 0.62 - aoLado * 0.75), y + acima, z + RAIO_DO_OLHO * 0.86 + aoLado * 0.55,
  ]);
};
const criarSobrancelha = (lado) => () => criarTuboPorCaminho([
  [lado * 0.36, 0.46, 0.74, 0.04], [lado * 0.32, 0.45, 0.92, 0.07], [lado * 0.12, 0.36, 1.08, 0.04],
], { lados: 5, lado: [0, 1, 0] });

// Pinta no couro: um losango torto deitado na superfície do anel "elipse", em (ângulo a partir do alto, z)
function criarPontosDaPinta(aneis, angulo, z, tamanho) {
  const proximo = Math.max(1, aneis.findIndex((anel) => anel[0] >= z));
  const [z0, ...a] = aneis[proximo - 1];
  const [z1, ...b] = aneis[proximo];
  const medir = (ondeZ) => a.map((valor, k) => THREE.MathUtils.lerp(valor, b[k], THREE.MathUtils.clamp((ondeZ - z0) / (z1 - z0), 0, 1)));
  return [[0, -1], [0.8, -0.3], [0.7, 0.6], [-0.1, 1], [-0.8, 0.4], [-0.7, -0.5]].map(([volta, frente]) => {
    const pontoZ = z + frente * tamanho;
    const [largura, altura, meio] = medir(pontoZ);
    const onde = angulo + (volta * tamanho) / largura;
    return [Math.sin(onde) * largura * 1.03, meio + Math.cos(onde) * altura * 1.03, pontoZ];
  });
}
const PINTAS_DO_TRONCO = [[0.2, 0.5, 0.11], [-0.55, 0.3, 0.13], [0.75, 0.12, 0.12], [-0.1, 0.02, 0.1], [1.1, 0.46, 0.1], [-1.1, 0.02, 0.12], [0.45, -0.3, 0.12], [-0.6, -0.32, 0.1]];
const PINTAS_DO_RABO = [[0.3, -0.3, 0.1], [-0.5, -0.46, 0.09], [0.6, -0.74, 0.08], [-0.2, -0.9, 0.07]];
const CICATRIZES_DO_TRONCO = [
  [[-0.5, 0.86, 0.42], [-0.47, 0.92, 0.4], [-0.55, 0.72, 0.04], [-0.57, 0.66, 0.07]],
  [[0.56, 0.74, 0.28], [0.53, 0.82, 0.26], [0.5, 0.84, -0.06], [0.54, 0.76, -0.06]],
];
const CICATRIZ_DA_CARA = [[0.36, 0.3, 0.72], [0.34, 0.38, 0.72], [0.28, 0.24, 1.12], [0.3, 0.18, 1.1]];

// Nadadeira da frente: um remo comprido, com garras na ponta
const criarPontosDaNadadeira = (lado) => [[0, 0.02, 0.14], [lado * 0.4, -0.12, 0.12], [lado * 0.82, -0.28, -0.08], [lado * 1.02, -0.36, -0.34], [lado * 0.88, -0.34, -0.4], [lado * 0.78, -0.3, -0.34], [lado * 0.64, -0.26, -0.4], [lado * 0.52, -0.2, -0.3], [lado * 0.32, -0.12, -0.3], [0, 0, -0.2]];
const criarOssoDaNadadeira = (lado) => () => criarTuboPorCaminho([[0, 0.02, 0.06, 0.11], [lado * 0.4, -0.11, 0.05, 0.08], [lado * 0.8, -0.26, -0.08, 0.05], [lado * 1.0, -0.35, -0.3, 0.02]], { lados: 5, lado: [0, 0, 1] });

// ----- Grotesco (versão 1.0.46) -----
const medirTronco = criarMedidorDeitado(ANEIS_DO_TRONCO);
const medirCabeca = criarMedidorDeitado([[0.42, 0.33, 0.32, 0.16], [0.66, 0.38, 0.35, 0.2], [0.92, 0.34, 0.29, 0.19], [1.18, 0.27, 0.2, 0.17], [1.44, 0.23, 0.17, 0.16], [1.58, 0.13, 0.1, 0.17]]);
// O focinho rasgado (lado -1): [z, ângulo da beirada de cima, ângulo da boca], a partir do alto
const RASGO_DO_FOCINHO = [[0.98, -1.5, -1.76], [1.08, -1.15, -1.76], [1.2, -0.95, -1.76], [1.32, -1.1, -1.76], [1.44, -0.9, -1.72], [1.54, -1.25, -1.72]];
const DENTES_DO_RASGO = [[1.05, 0.2], [1.13, 0.27], [1.21, 0.22], [1.3, 0.3], [1.39, 0.24], [1.48, 0.32]]; // [z, tamanho]
const FERIDA_DAS_COSTELAS = [[-0.24, 1.3, 1.36], [-0.12, 1.0, 1.6], [0.02, 0.92, 1.75], [0.16, 1.05, 1.68], [0.26, 1.25, 1.4]];

function adicionarGrotescoDaFoca({ corpo, pescoco, mandibula }, opcoes) {
  // Focinho rasgado: sem lábio, com a gengiva e a raiz dos dentes à mostra
  adicionarRemendo(pescoco, 'foca-rasgoDoFocinho', COR_DA_GENGIVA, opcoes, medirCabeca, RASGO_DO_FOCINHO, 1.03);
  adicionarTubo(pescoco, 'foca-beiradaDoRasgo', COR_DO_CORPO, opcoes, seguirPele(medirCabeca, RASGO_DO_FOCINHO.map(([z, deCima], i) => [deCima, z, i === 0 || i === 5 ? 0.012 : 0.026]), 1.03));
  adicionarPresas(pescoco, 'foca-rasgo', COR_DOS_DENTES, opcoes, DENTES_DO_RASGO.map(([z, tamanho], i) => {
    const { lugar } = medirCabeca(-1.4 + (i % 2) * 0.12, z, 1.07);
    return [lugar, [lugar[0] - 0.03, lugar[1] - tamanho, z + (i % 3 - 1) * 0.03], 0.032];
  }));
  for (const lado of [-1, 1]) {
    if (lado > 0) adicionarTubo(pescoco, 'foca-gengivaDeCima', COR_DA_GENGIVA, opcoes, [0.72, 0.9, 1.06, 1.24, 1.42, 1.54].map((z, i) => [medirLarguraDeCima(z), ALTURA_DA_BOCA + 0.01, z, [0.018, 0.04, 0.028, 0.042, 0.032, 0.018][i]]));
    adicionarTubo(mandibula, 'foca-gengivaDeBaixo-' + lado, COR_DA_GENGIVA, opcoes, [0.14, 0.3, 0.48, 0.66, 0.84, 0.94].map((z, i) => [lado * medirLarguraDeBaixo(z), 0.005, z, [0.018, 0.034, 0.044, 0.028, 0.04, 0.018][i]]));
    // Costelas aparecendo por baixo do couro
    [0.5, 0.28, 0.06, -0.16, -0.38].forEach((z, i) => adicionarTubo(corpo, 'foca-costela-' + lado + '-' + i, COR_DO_CORPO, opcoes,
      seguirPele(medirTronco, [[lado * 0.62, z + 0.08, 0.012], [lado * 0.95, z + 0.02, 0.05], [lado * 1.4, z - 0.04, 0.056], [lado * 1.8, z - 0.03, 0.012]], 1.0), { contorno: 0.016 }));
  }
  // Uma ferida velha no lado 1 deixa três costelas à mostra
  adicionarRemendo(corpo, 'foca-ferida', COR_DA_CARNE, opcoes, medirTronco, FERIDA_DAS_COSTELAS, 1.04);
  [-0.12, 0.03, 0.17].forEach((z, i) => adicionarTubo(corpo, 'foca-ossoDaCostela-' + i, COR_DOS_DENTES, opcoes, seguirPele(medirTronco, [[1.0 + (i % 2) * 0.05, z + 0.02, 0.022], [1.3, z, 0.036], [1.62, z - 0.03, 0.024]], 1.06)));
  adicionarPresas(mandibula, 'foca-deBaixo', COR_DOS_DENTES, opcoes, [
    [[-0.19, 0, 0.82], [-0.3, 0.3, 0.88], 0.04, -0.04], [[0.21, 0, 0.7], [0.32, 0.26, 0.72], 0.036, 0.04], [[0.08, 0, 0.94], [0.12, 0.2, 1.06], 0.03, 0.02], [[0.3, 0, 0.34], [0.38, 0.2, 0.34], 0.03, 0.03],
  ]);
  adicionarPelancas(mandibula, 'foca', COR_DA_BARRIGA, opcoes, [[[0.05, -0.2, 0.02], [0.1, -1, -0.1], [0.19, 0.16, 0.16]], [[-0.06, -0.18, 0.26], [-0.1, -1, 0], [0.14, 0.12, 0.13]]]);
  adicionarBaba(pescoco, 'foca', opcoes, [[-0.24, 0.12, 1.5, 0.4, 0.022], [0.32, 0.11, 0.98, 0.28, 0.018], [0.1, 0.11, 1.57, 0.2, 0.016]]);
  adicionarVerrugas(pescoco, COR_DAS_CICATRIZES, opcoes, colocarPelaPele(medirCabeca, [[0.35, 0.86, 0.045], [-0.25, 0.76, 0.055], [0.15, 1.12, 0.036], [0.75, 1.2, 0.034], [1.0, 1.34, 0.03], [-0.3, 1.08, 0.03], [1.3, 1.1, 0.038]]));
  adicionarCracas(pescoco, opcoes, colocarPelaPele(medirCabeca, [[0.5, 0.6, 0.07], [0.8, 0.52, 0.05], [0.3, 0.5, 0.045]]));
  adicionarCracas(corpo, opcoes, colocarPelaPele(medirTronco, [[-0.3, 0.55, 0.08], [-0.5, 0.66, 0.055], [-0.05, 0.6, 0.05], [0.5, -0.05, 0.075], [0.65, 0.05, 0.05]]));
}

export function criarModeloDaFocaLeopardo(opcoes = {}) {
  const modelo = new THREE.Group();
  const partes = montarFoca(opcoes);
  modelo.add(partes.corpo);
  posarFocaLeopardo(partes, POSE_ZERADA_DA_FOCA, 0);
  return { modelo, partes };
}

function montarFoca(opcoes) {
  const pele = obterMaterial(COR_DO_CORPO, opcoes);
  const barriga = obterMaterial(COR_DA_BARRIGA, opcoes);
  const mancha = obterMaterial(COR_DAS_MANCHAS, opcoes);
  const couro = obterMaterial(COR_DAS_NADADEIRAS, opcoes);
  const vermelho = obterMaterial(COR_DA_BOCA, opcoes);
  const dentes = obterMaterial(COR_DOS_DENTES, opcoes);
  const cicatriz = obterMaterial(COR_DAS_CICATRIZES, opcoes);
  const semRecuo = [0, 0, 0];
  const corpo = criarJunta(0, 0, 0);
  corpo.scale.setScalar(TAMANHO);

  montarComMaisLados(() => adicionarPecaComContorno(corpo, 'foca-tronco', criarTronco, pele, opcoes, CONTORNO_DO_CORPO));
  montarComMaisLados(() => adicionarPecaComContorno(corpo, 'foca-barriga', criarBarriga, barriga, opcoes, 0));
  PINTAS_DO_TRONCO.forEach(([angulo, z, tamanho], i) => adicionarFolhaComContorno(corpo, 'foca-pinta-' + i, criarPontosDaPinta(ANEIS_DO_TRONCO, angulo, z, tamanho), mancha, opcoes, 1.0, semRecuo));
  CICATRIZES_DO_TRONCO.forEach((pontos, i) => adicionarFolhaComContorno(corpo, 'foca-cicatriz-' + i, pontos, cicatriz, opcoes, 1.0, semRecuo));
  // Arpão velho quebrado no lombo, com um resto de corda
  adicionarPecaComContorno(corpo, 'foca-arpao', () => criarTuboPorCaminho([[-0.22, 1.0, 0.02, 0.035], [-0.5, 1.55, -0.3, 0.035]], { lados: 5 }), obterMaterial(COR_DA_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarPecaComContorno(corpo, 'foca-ferro', () => criarTuboPorCaminho([[-0.18, 0.9, 0.06, 0.06], [-0.26, 1.07, -0.02, 0.055]], { lados: 5 }), obterMaterial(COR_DO_FERRO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarPecaComContorno(corpo, 'foca-corda', () => criarTuboPorCaminho([[-0.4, 1.36, -0.18, 0.025], [-0.6, 1.1, -0.22, 0.02], [-0.6, 0.72, -0.26, 0.018]], { lados: 4 }), obterMaterial(COR_DA_REDE, opcoes), opcoes, 0);

  const pescoco = criarJunta(...LUGAR_DO_PESCOCO);
  montarComMaisLados(() => adicionarPecaComContorno(pescoco, 'foca-pescoco', criarPescoco, pele, opcoes, CONTORNO_DO_CORPO));
  montarComMaisLados(() => adicionarPecaComContorno(pescoco, 'foca-cranio', criarCranio, pele, opcoes, CONTORNO_DO_CORPO));
  adicionarPecaComContorno(pescoco, 'foca-focinho', criarFocinho, mancha, opcoes, 0);
  adicionarFolhaComContorno(pescoco, 'foca-ceuDaBoca', PONTOS_DO_CEU_DA_BOCA, vermelho, opcoes, 1.0, [0, 0.004, 0]);
  DENTES_DE_CIMA.forEach((dente, i) => adicionarFolhaComContorno(pescoco, 'foca-denteDeCima-' + i, criarPontosDoDente(dente, true), dentes, opcoes, 1.3, [-dente[0] * 0.008, 0, 0]));
  for (const lado of [-1, 1]) {
    const primeiraDoOlho = pescoco.children.length;
    adicionarPecaComContorno(pescoco, 'foca-olho', criarOlho, obterMaterial(COR_DOS_OLHOS, opcoes, { brilho: 0x4a5a00 }), opcoes, CONTORNO_DOS_DETALHES, lado * LUGAR_DO_OLHO[0], LUGAR_DO_OLHO[1], LUGAR_DO_OLHO[2]);
    adicionarFolhaComContorno(pescoco, 'foca-pupila-' + lado, criarPontosDaPupila(lado), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
    adicionarPecaComContorno(pescoco, 'foca-sobrancelha-' + lado, criarSobrancelha(lado), mancha, opcoes, CONTORNO_DOS_DETALHES);
    mudarTamanhoEmVolta(pescoco, primeiraDoOlho, [lado * LUGAR_DO_OLHO[0], LUGAR_DO_OLHO[1], LUGAR_DO_OLHO[2]], lado > 0 ? 1.45 : 0.85); // um olho maior (1.0.46)
  }
  adicionarFolhaComContorno(pescoco, 'foca-cicatrizDaCara', CICATRIZ_DA_CARA, cicatriz, opcoes, 1.0, semRecuo);
  corpo.add(pescoco);

  const mandibula = criarJunta(...LUGAR_DA_MANDIBULA);
  montarComMaisLados(() => adicionarPecaComContorno(mandibula, 'foca-mandibula', criarMandibula, barriga, opcoes, CONTORNO_DO_CORPO));
  adicionarFolhaComContorno(mandibula, 'foca-chaoDaBoca', PONTOS_DO_CHAO_DA_BOCA, vermelho, opcoes, 1.0, [0, -0.004, 0]);
  DENTES_DE_BAIXO.forEach((dente, i) => adicionarFolhaComContorno(mandibula, 'foca-denteDeBaixo-' + i, criarPontosDoDente(dente, false), dentes, opcoes, 1.3, [-dente[0] * 0.008, 0, 0]));
  adicionarGrotescoDaFoca({ corpo, pescoco, mandibula }, opcoes);
  juntarPecasParadas(mandibula);
  pescoco.add(mandibula);
  juntarPecasParadas(pescoco, [mandibula]);

  const rabo = criarJunta(...LUGAR_DO_RABO);
  montarComMaisLados(() => adicionarPecaComContorno(rabo, 'foca-rabo', criarRabo, pele, opcoes, CONTORNO_DO_CORPO));
  PINTAS_DO_RABO.forEach(([angulo, z, tamanho], i) => adicionarFolhaComContorno(rabo, 'foca-pintaDoRabo-' + i, criarPontosDaPinta(ANEIS_DO_RABO, angulo, z, tamanho), mancha, opcoes, 1.0, semRecuo));
  for (const lado of [-1, 1]) adicionarFolhaComContorno(rabo, 'foca-cauda-' + lado, criarPontosDaCauda(lado), couro, opcoes, 1.12, [0, -0.006, 0]);
  // Trapo de rede enrolado
  [[-0.7, 0.05], [-0.84, -0.05]].forEach(([z, torto], i) => adicionarPecaComContorno(rabo, 'foca-rede-' + i, () => criarTuboPorCaminho(
    [0, 1.1, 2.2, 3.3, 4.4, 5.5, 6.28].map((angulo, k) => [Math.sin(angulo) * 0.31, -0.08 + Math.cos(angulo) * 0.28, z + (k % 2 ? torto : -torto), 0.024]), { lados: 3, lado: [0, 0, 1] },
  ), obterMaterial(COR_DA_REDE, opcoes), opcoes, 0));
  juntarPecasParadas(rabo);
  corpo.add(rabo);

  const nadadeiras = [-1, 1].map((lado) => {
    const nadadeira = criarJunta(lado * 0.44, 0.42, 0.42);
    adicionarFolhaComContorno(nadadeira, 'foca-nadadeira-' + lado, criarPontosDaNadadeira(lado), couro, opcoes, 1.1, [0, -0.006, 0]);
    adicionarPecaComContorno(nadadeira, 'foca-osso-' + lado, criarOssoDaNadadeira(lado), couro, opcoes, CONTORNO_DOS_DETALHES);
    juntarPecasParadas(nadadeira);
    corpo.add(nadadeira);
    return nadadeira;
  });
  juntarPecasParadas(corpo, [pescoco, rabo, ...nadadeiras]);
  return { corpo, pescoco, mandibula, rabo, nadadeiras };
}

// ---------- Pose ----------
// passo/corrida: arrasta-se ondulando; erguido: pescoço para o alto; achatado: de barriga, esticada;
// recuo: puxa o corpo para trás (negativo: joga para a frente); peito: estufado; raboAlto: rabo no ar;
// boca: aberta; urro: cabeça para o céu; mais as da base (chefes.js).
export const POSE_ZERADA_DA_FOCA = {
  passo: 0, corrida: 0, erguido: 0, achatado: 0, recuo: 0, peito: 0, raboAlto: 0, boca: 0, urro: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
};

export function posarFocaLeopardo(partes, pose, tempo = 0) {
  const { corpo, pescoco, mandibula, rabo, nadadeiras } = partes;
  const respiro = Math.sin(tempo * 2.1);
  const tremida = Math.sin(tempo * 58) * 0.03 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 28) * 0.05 * pose.riso;
  const onda = Math.sin(pose.passo) * pose.corrida * (1 - pose.achatado);
  const urro = Math.max(pose.urro, pose.furia);
  const emPe = pose.erguido * 0.5 + urro * 0.6 + pose.provocacao * 0.45 + pose.peito * 0.35;

  const estufado = 1 + pose.peito * 0.14 + respiro * 0.012;
  corpo.scale.set(TAMANHO * estufado, TAMANHO * (1 + pose.peito * 0.08 - pose.achatado * 0.12), TAMANHO * (1 + pose.achatado * 0.06));
  corpo.position.set(0, 0.01 + Math.max(0, onda) * 0.14 + emPe * 0.12 + risada, -pose.recuo * 0.5);
  corpo.rotation.set(-emPe * 0.42 - onda * 0.1 + pose.raboAlto * 0.12 + tremida, Math.sin(tempo * 13) * 0.35 * pose.tonta, tremida + Math.sin(tempo * 7) * 0.05 * pose.provocacao);

  // O pescoço compensa o corpo erguido, para a cara continuar olhando o jogador
  pescoco.rotation.set(
    -pose.erguido * 0.55 + emPe * 0.3 - urro * 0.75 + pose.achatado * 0.12 + onda * 0.16 + respiro * 0.02 - pose.recuo * 0.12,
    Math.sin(tempo * 1.7) * 0.1 * (1 - pose.achatado) + Math.sin(tempo * 15) * 0.4 * pose.tonta,
    Math.sin(tempo * 3.2) * 0.12 * pose.provocacao,
  );
  const abertura = Math.max(pose.boca, urro, pose.riso * (0.45 + 0.25 * Math.sin(tempo * 28)), pose.tonta * 0.7, pose.provocacao * 0.3);
  mandibula.rotation.x = 0.05 + 0.03 * respiro + abertura * 1.02; // abre demais (0,75 até a versão 1.0.44)

  rabo.rotation.set(
    emPe * 0.4 + onda * 0.3 + pose.raboAlto * 0.85 - pose.achatado * 0.04,
    Math.sin(tempo * 1.9) * 0.14 * (1 - pose.achatado) + Math.sin(tempo * 24) * 0.12 * pose.raboAlto + Math.sin(tempo * 17) * 0.45 * pose.tonta,
    0,
  );
  nadadeiras.forEach((nadadeira, i) => {
    const lado = i === 0 ? -1 : 1;
    const remada = Math.sin(pose.passo + 0.8) * pose.corrida * (1 - pose.achatado);
    // Achatada: as nadadeiras coladas no corpo, para trás; estufando: abertas
    nadadeira.rotation.set(remada * 0.25, lado * (0.1 + pose.achatado * 0.95 - remada * 0.35), lado * (Math.max(0, remada) * 0.25 + pose.peito * 0.3 + urro * 0.3 - emPe * 0.12) + Math.sin(tempo * 18) * 0.3 * pose.tonta);
  });
}

// ---------- Estalactites ----------

const criarEstalactite = () => criarPecaPorAneis([
  { y: 0, pontos: [[0, 0]], luz: 1.4 }, { y: 0.7, pontos: anelRedondo(5, 0.17, 0.17), luz: 1.15 }, { y: 1.5, pontos: anelRedondo(5, 0.32, 0.3), luz: 1 }, { y: 1.75, pontos: anelRedondo(5, 0.2, 0.2), luz: 1.3 },
]);
const criarExtrasDaFoca = (cena, opcoes) => ({
  estalactites: criarChuva(cena, opcoes, {
    quantidade: ESTALACTITES, nomeDaPeca: 'foca-estalactite', criarPeca: criarEstalactite, corDaPeca: 0x5cc4f4, brilho: 0x0c4470,
    corDaSombra: 0x1c4a78, raio: RAIO_DA_ESTALACTITE, tempoCaindo: TEMPO_CAINDO, tempoFincada: 0.6,
    aoBater(contexto, x, z) {
      contexto.projeteis.soltarRoda('caco', x, z, CACOS_POR_ESTALACTITE, VELOCIDADE_DOS_CACOS_DA_ESTALACTITE, Math.random() * Math.PI * 2, 0.4);
      contexto.efeitos.espinhos();
    },
  }),
});

// ---------- Estados de luta (máquina de estados) ----------

const ESTADO_RECUPERANDO = {
  nome: 'recuperando',
  atualizar(chefe) {
    if (chefe.tempoNoEstado >= DESCANSO_DEPOIS_DO_ATAQUE) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// Tonta depois do deslize, do sopro (ficou sem ar) e do floco (versão 1.0.55)
const ESTADO_TONTA = criarEstadoTonto({ lerProximo: () => ESTADO_RONDANDO });

// Rondando: ondula em volta do jogador e depois escolhe um ataque
const ESTADO_RONDANDO = {
  nome: 'rondando',
  entrar(chefe) {
    chefe.dados.espera = sortearEntre(ESPERA_ENTRE_ATAQUES_MINIMA, ESPERA_ENTRE_ATAQUES_MAXIMA);
    chefe.dados.lado = Math.random() < 0.5 ? -1 : 1;
  },
  atualizar(chefe, segundos) {
    const { distancia, direcaoX, direcaoZ, angulo } = medirAteOJogador(chefe);
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    const paraPerto = THREE.MathUtils.clamp((distancia - DISTANCIA_QUE_ELA_QUER_FICAR) / 1.5, -1, 1);
    const { lado } = chefe.dados;
    const andarX = direcaoX * paraPerto + direcaoZ * lado * 0.6;
    const andarZ = direcaoZ * paraPerto - direcaoX * lado * 0.6;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    const passo = andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_ANDANDO * segundos);
    if (passo.bateuNaBeira || passo.bateuEmSolido) chefe.dados.lado = -lado;
    chefe.poseAlvo.corrida = 1;
    chefe.pose.passo += segundos * 8;
    chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe, distancia));
  },
};

// Escolhe o próximo ataque, sem repetir o anterior
function escolherAtaque(chefe, distancia) {
  // O golpe que o deixa tonto é com o corpo (versão 1.0.60)
  if (chefe.precisaDeGolpeFisico) {
    chefe.ultimoAtaque = distancia > DISTANCIA_PARA_MORDER ? ESTADO_AVISO_DO_DESLIZE : ESTADO_AVISO_DA_MORDIDA;
    return chefe.ultimoAtaque;
  }
  if (ehHoraDoGolpeFinal(chefe)) {
    chefe.ultimoAtaque = ESTADO_NEVASCA;
    return ESTADO_NEVASCA;
  }
  if (chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
    chefe.ultimoAtaque = ESTADO_FLOCO;
    return ESTADO_FLOCO;
  }
  let opcoes = [ESTADO_AVISO_DO_DESLIZE, ESTADO_AVISO_DO_SOPRO, ESTADO_AVISO_DA_RABADA];
  if (distancia > DISTANCIA_PARA_MORDER) opcoes.push(ESTADO_AVISO_DO_DESLIZE);
  else opcoes.push(ESTADO_AVISO_DA_MORDIDA, ESTADO_AVISO_DA_MORDIDA);
  if (chefe.fase >= 2 && Math.random() < CHANCE_DO_ATAQUE_DA_FASE_2) opcoes = [ESTADO_AVISO_DAS_ESTALACTITES, ESTADO_AVISO_DO_DESLIZE];
  opcoes = opcoes.filter((estado) => estado !== chefe.ultimoAtaque);
  chefe.ultimoAtaque = opcoes[Math.floor(Math.random() * opcoes.length)];
  return chefe.ultimoAtaque;
}

// Aviso genérico: mira o jogador e faz a pose até a hora
const criarEstadoDeAviso = (nome, duracao, lerProximo, posar) => ({
  nome,
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    posar(chefe.poseAlvo);
    if (chefe.tempoNoEstado > duracao * 0.5) chefe.poseAlvo.tremor = 1;
    if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, lerProximo());
  },
});

// Deslize: deita de barriga e puxa o corpo para trás (a direção trava no fim do aviso)...
const ESTADO_AVISO_DO_DESLIZE = criarEstadoDeAviso('avisoDoDeslize', AVISO_DO_DESLIZE, () => ESTADO_DESLIZE, (pose) => {
  pose.achatado = 1;
  pose.recuo = 1;
  pose.boca = 0.4;
});
// ...e dispara. Bateu num bloco ou na beira: volta como bola de bilhar
const ESTADO_DESLIZE = {
  nome: 'deslize',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, { direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false, tempoAteAPoeira: 0, ricochetes: 0, desdeABatida: 0 });
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const { efeitos, projeteis, centroDaIlha } = contexto;
    chefe.poseAlvo.achatado = 1;
    chefe.poseAlvo.boca = 0.8;
    virarChefePara(chefe, Math.atan2(dados.direcaoX, dados.direcaoZ), 16, segundos);
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DO_DESLIZE * segundos);
    dados.desdeABatida += segundos;
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.09;
      efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.55) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DO_DESLIZE);
    }
    if (dados.desdeABatida >= DURACAO_MAXIMA_DE_CADA_TRECHO) {
      mudarDeEstadoDoChefe(chefe, ESTADO_TONTA);
      return;
    }
    if (!passo.bateuEmSolido && !passo.bateuNaBeira) return;
    // Para onde a parede empurra: para fora do bloco, ou para o meio da ilha
    let normalX = passo.bateuEmSolido ? chefe.x - passo.solido.x : centroDaIlha.x - chefe.x;
    let normalZ = passo.bateuEmSolido ? chefe.z - passo.solido.z : centroDaIlha.z - chefe.z;
    const tamanho = Math.hypot(normalX, normalZ) || 1;
    normalX /= tamanho;
    normalZ /= tamanho;
    const contraAParede = dados.direcaoX * normalX + dados.direcaoZ * normalZ;
    if (contraAParede >= -0.05) return; // raspou de lado (ou já está saindo): segue
    efeitos.soco();
    efeitos.tremer(0.25);
    if (chefe.fase >= 2) projeteis.soltarRoda('caco', chefe.x, chefe.z, CACOS_NO_RICOCHETE_DA_FASE_2, VELOCIDADE_DOS_CACOS_DA_ESTALACTITE, Math.random() * Math.PI, 0.8);
    if (dados.ricochetes >= RICOCHETES) {
      mudarDeEstadoDoChefe(chefe, ESTADO_TONTA);
      return;
    }
    dados.ricochetes += 1;
    dados.desdeABatida = 0;
    dados.jaAcertou = false;
    dados.direcaoX -= 2 * contraAParede * normalX;
    dados.direcaoZ -= 2 * contraAParede * normalZ;
  },
};

// Mordida: ergue o pescoço como uma cobra...
const ESTADO_AVISO_DA_MORDIDA = criarEstadoDeAviso('avisoDaMordida', AVISO_DA_MORDIDA, () => ESTADO_MORDIDA, (pose) => {
  pose.erguido = 1;
  pose.recuo = 0.8;
  pose.boca = 0.9;
});
// ...e dá um bote curto para a frente
const ESTADO_MORDIDA = {
  nome: 'mordida',
  ehFisico: true,
  entrar(chefe) {
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const direcaoX = Math.sin(chefe.angulo);
    const direcaoZ = Math.cos(chefe.angulo);
    chefe.poseAlvo.recuo = -1;
    chefe.poseAlvo.boca = chefe.tempoNoEstado < TEMPO_DO_BOTE * 0.7 ? 1 : 0;
    andarComChefe(chefe, direcaoX, direcaoZ, (AVANCO_DO_BOTE / TEMPO_DO_BOTE) * segundos);
    const jogador = chefe.contexto.posicaoDoJogador;
    const longe = Math.hypot(jogador.x - chefe.x - direcaoX * FRENTE_DA_CABECA, jogador.z - chefe.z - direcaoZ * FRENTE_DA_CABECA);
    if (!chefe.dados.jaAcertou && longe < RAIO_DA_MORDIDA) {
      chefe.dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DA_MORDIDA);
    }
    if (chefe.tempoNoEstado >= TEMPO_DO_BOTE) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Sopro: enche o peito...
const ESTADO_AVISO_DO_SOPRO = criarEstadoDeAviso('avisoDoSopro', AVISO_DO_SOPRO, () => ESTADO_SOPRO, (pose) => {
  pose.peito = 1;
  pose.recuo = 0.6;
});
// ...e sopra rajadas de cacos: cada uma sai pelos vãos da anterior
const ESTADO_SOPRO = {
  nome: 'sopro',
  entrar(chefe) {
    chefe.dados.rajadas = 0;
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const total = chefe.fase >= 2 ? RAJADAS_DO_SOPRO_NA_FASE_2 : RAJADAS_DO_SOPRO;
    chefe.poseAlvo.boca = 1;
    chefe.poseAlvo.peito = 1 - chefe.tempoNoEstado / (total * TEMPO_ENTRE_RAJADAS);
    chefe.poseAlvo.recuo = -0.4;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 0.25, segundos);
    if (dados.rajadas < total && chefe.tempoNoEstado >= dados.rajadas * TEMPO_ENTRE_RAJADAS) {
      const quantidade = CACOS_POR_RAJADA - (dados.rajadas % 2);
      dados.rajadas += 1;
      contexto.projeteis.soltarLeque('caco', chefe.x + Math.sin(chefe.angulo) * 1.6, chefe.z + Math.cos(chefe.angulo) * 1.6, chefe.angulo, quantidade, (quantidade - 1) * VAO_ENTRE_CACOS, VELOCIDADE_DOS_CACOS);
      contexto.efeitos.espinhos();
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RAJADAS) mudarDeEstadoDoChefe(chefe, ESTADO_TONTA);
  },
};

// Rabada: levanta o rabo, que treme no ar...
const ESTADO_AVISO_DA_RABADA = criarEstadoDeAviso('avisoDaRabada', AVISO_DA_RABADA, () => ESTADO_RABADA, (pose) => {
  pose.raboAlto = 1;
});
// ...e bate no chão: rodas de bolas de neve, cada uma curvando para um lado
const ESTADO_RABADA = {
  nome: 'rabada',
  entrar(chefe) {
    chefe.dados.rodas = 0;
  },
  atualizar(chefe) {
    const { dados, contexto } = chefe;
    const total = chefe.fase >= 2 ? RODAS_DE_NEVE_NA_FASE_2 : RODAS_DE_NEVE;
    const desdeABatida = chefe.tempoNoEstado - (dados.rodas - 1) * TEMPO_ENTRE_RODAS;
    chefe.poseAlvo.raboAlto = desdeABatida > TEMPO_ENTRE_RODAS * 0.45 && dados.rodas < total ? 1 : -0.15;
    if (dados.rodas < total && chefe.tempoNoEstado >= dados.rodas * TEMPO_ENTRE_RODAS) {
      const giro = chefe.angulo + (dados.rodas % 2) * (Math.PI / BOLAS_NA_RODA);
      const lado = dados.rodas % 2 ? -1 : 1;
      dados.rodas += 1;
      contexto.projeteis.soltarRoda('neve', chefe.x, chefe.z, BOLAS_NA_RODA, VELOCIDADE_DA_NEVE, giro, 0.8, lado * CURVA_DA_NEVE);
      contexto.efeitos.projeteis();
      contexto.efeitos.poeira(chefe.x - Math.sin(chefe.angulo) * 1.8, 0.1, chefe.z - Math.cos(chefe.angulo) * 1.8, 1);
      contexto.efeitos.tremer(0.14);
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RODAS) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Estalactites (fase 2): urra para o alto...
const ESTADO_AVISO_DAS_ESTALACTITES = criarEstadoDeAviso('avisoDasEstalactites', AVISO_DAS_ESTALACTITES, () => ESTADO_ESTALACTITES, (pose) => {
  pose.urro = 1;
});
// ...e o gelo despenca: cada sombra é uma. Uma em cada duas mira o jogador
const ESTADO_ESTALACTITES = {
  nome: 'estalactites',
  entrar(chefe) {
    chefe.dados.soltas = 0;
    chefe.contexto.efeitos.terremoto();
    chefe.contexto.efeitos.tremer(0.3);
  },
  atualizar(chefe) {
    const { dados, extras } = chefe;
    chefe.poseAlvo.urro = 0.6;
    while (dados.soltas < ESTALACTITES && chefe.tempoNoEstado >= dados.soltas * TEMPO_ENTRE_ESTALACTITES) {
      const { x, z } = sortearPontoPertoDoJogador(chefe, dados.soltas % 2 ? ESPALHAR_DAS_ESTALACTITES : 0.2);
      extras.estalactites.soltar(dados.soltas, x, z);
      dados.soltas += 1;
    }
    if (chefe.tempoNoEstado >= ESTALACTITES * TEMPO_ENTRE_ESTALACTITES + 0.5) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// Floco de neve (fase 2, versão 1.0.50)
const ESTADO_FLOCO = criarFlocoDeNeve({
  posarAviso: { peito: 1, urro: 0.6 }, posar: { urro: 1, boca: 1 }, lerProximo: () => ESTADO_TONTA,
});

// Nevasca (fase 3, versão 1.0.57): vento de bolas de neve de um lado só
const ESTADO_NEVASCA = criarNevasca({
  posarAviso: { peito: 1, erguido: 1 }, posar: { urro: 1, boca: 1 }, lerProximo: () => ESTADO_TONTA,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DA_FOCA_LEOPARDO = {
  nome: 'FOCA-LEOPARDO',
  criarModelo: criarModeloDaFocaLeopardo,
  posar: posarFocaLeopardo,
  criarExtras: criarExtrasDaFoca,
  atualizarExtras: (chefe, segundos) => chefe.extras.estalactites.atualizar(chefe.contexto, segundos),
  esconderExtras: (chefe) => chefe.extras.estalactites.esconder(),
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.4,
  alturaAMaisDoAlvo: 0.9,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  estadoTonto: ESTADO_TONTA,
  cara: {
    junta: (partes) => partes.pescoco, giro: 0.8, boca: [0, 0.05, 1.3], galo: { lugar: [0.02, 0.55, 0.62], raio: 0.15 },
    olhos: [{ lugar: [-0.27, 0.36, 0.9], raio: 0.115 }, { lugar: [0.27, 0.36, 0.9], raio: 0.15 }],
  },
  poseZerada: POSE_ZERADA_DA_FOCA,
};

// Visualizador (index.html?visualizar=focaLeopardo)
const poseDoVisualizador = { ...POSE_ZERADA_DA_FOCA };
export function posarFocaNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DA_FOCA);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarFocaLeopardo(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DA_FOCA_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Aviso: deslize', valores: { achatado: 1, recuo: 1, boca: 0.4, tremor: 1 } },
  { nome: 'Deslize', valores: { achatado: 1, boca: 0.8 } },
  { nome: 'Aviso: mordida', valores: { erguido: 1, recuo: 0.8, boca: 0.9, tremor: 1 } },
  { nome: 'Mordida', valores: { recuo: -1, boca: 1 } },
  { nome: 'Aviso: sopro de gelo', valores: { peito: 1, recuo: 0.6, tremor: 1 } },
  { nome: 'Aviso: rabada na neve', valores: { raboAlto: 1, tremor: 1 } },
  { nome: 'Aviso: estalactites', valores: { urro: 1, tremor: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1 } },
  { nome: 'Sem vida', valores: { tonta: 1 } },
];
