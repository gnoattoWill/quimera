// Tamboril, chefe do Abismo (versão 1.0.47, etapa R12; ROGUELITE.md 4.7).
// Peixe do fundo do mar que é quase só boca: queixo enorme para a frente, dentes de agulha, olhos
// leitosos e uma luz pendurada na testa. Grotesco (seção 4): gengiva solta, pelancas no papo, um peixe
// meio engolido e, como nos tamboris de verdade, peixinhos parasitas grudados na barriga.
// Olhos e dentes têm brilho próprio: são só eles que se veem no escuro (escuridao.js).
// Modelo segundo o MODELAGEM.md: corpo por anéis deitados, dentes e haste em tubos, nadadeiras em
// folhas, contorno preto e toon de 2 tons. Olha para +z.
//
// A luta (os tiros são os de projeteis.js e somem quando ele leva um bicho):
// - ISCA: apaga a luz, foge para o escuro e acende de novo, baixinha, da cor dos cogumelos. Chegou
//   perto, ele morde; ninguém foi, ele se irrita e solta um leque de luzes.
// - BOTE: a luz pisca e ele avança reto. Bateu numa planta, a planta acende.
// - RODA DE LUZES: bolinhas brilhantes para todos os lados.
// - APAGÃO (fase 2): a luz do macaquinho encolhe e aparecem 5 luzes em volta. Só uma tem olhos e
//   dentes atrás: é de lá que vem o bote; as falsas estouram em bolinhas.
// - CARROSSEL DE LUZES (fase 3): rodas que giram para um lado e para o outro (golpesDaFaseFinal.js).
// - HORA DE BATER: só quando ele cansa (chefes.js); a luz da testa apaga.
import * as THREE from 'three';
import { criarTamborilNoJogo, criarLuzFalsa, vestirTamboril } from './chefesIlustrados/tamborilNoJogo.js';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho, montarComMaisLados } from './geometriaFacetada.js';
import {
  adicionarBaba, adicionarCracas, adicionarPelancas, adicionarPresas, adicionarTubo, adicionarVerrugas, colocarPelaPele,
  criarMedidorDeitado, mudarTamanhoEmVolta, seguirPele, COR_DA_CARNE, COR_DA_GENGIVA,
} from './detalhesGrotescos.js';
import { pedirLuz, pedirApagao } from './escuridao.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { criarEspiraisCruzadas, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarCarrosselDeLuzes } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, andarComChefe, TEMPO_TONTO_DA_BATIDA } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.2;
const RAIO_DO_CORPO = 1.05; // metros
const VELOCIDADE_ANDANDO = 2.4; // m/s
const VELOCIDADE_DE_VIRAR = 3.4; // rad/s
const DISTANCIA_QUE_ELE_QUER_FICAR = 4.2; // metros
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.6; // segundos
const ESPERA_ENTRE_ATAQUES_MAXIMA = 1.1;
const DESCANSO_DEPOIS_DO_ATAQUE = 0.6;
const RAIO_DA_LUZ_DELE = 2.7; // metros
const RAIO_DA_LUZ_FALSA = 1.1; // no Apagão, a dele e as falsas iluminam igual
// Isca
const TEMPO_FUGINDO = 1.3; // no escuro, longe do jogador
const VELOCIDADE_FUGINDO = 5.5;
const DISTANCIA_PARA_ARMAR_A_ISCA = 6.5; // metros: longe assim, já para
const TEMPO_DE_ISCA = 3.2; // esperando alguém chegar perto
const DISTANCIA_DA_ISCA = 3.1; // metros: chegou aqui, ele morde
const AVISO_DA_MORDIDA = 0.45; // os olhos abrem
const VELOCIDADE_DA_MORDIDA = 9;
const DURACAO_DA_MORDIDA = 0.26;
const FORCA_DA_MORDIDA = 0.8;
const LUZES_DO_LEQUE = 5; // ninguém caiu na isca
const VAO_DO_LEQUE = 0.42; // radianos
const VELOCIDADE_DO_LEQUE = 4;
// Bote
const AVISO_DO_BOTE = 0.85;
const AVISO_DO_SEGUNDO_BOTE = 0.5; // fase 2: dois seguidos
const VELOCIDADE_DO_BOTE = 10.5;
const DURACAO_MAXIMA_DO_BOTE = 1.15;
const FORCA_DO_BOTE = 0.85;
// Roda de luzes
const AVISO_DA_RODA = 0.8;
const LUZES_NA_RODA = 9;
const RODAS = 2;
const RODAS_DA_FASE_2 = 3;
const TEMPO_ENTRE_RODAS = 0.88;
const VELOCIDADE_DA_RODA = 3.2;
const CURVA_DA_RODA = 0.35; // fase 2: rad/s, uma roda para cada lado
// Apagão (fase 2)
const CHANCE_DO_APAGAO = 0.45;
const AVISO_DO_APAGAO = 0.9;
const LUZES_DO_APAGAO = 5; // contando com a verdadeira
const TEMPO_MUDANDO_DE_LUGAR = 1.3; // tudo apagado
const TEMPO_COM_AS_LUZES = 2.6; // chegando perto devagar
const TEMPO_PISCANDO = 0.8; // o aviso
const RAIO_DO_APAGAO = 5.4; // metros do jogador
const VELOCIDADE_DAS_LUZES = 0.8;
const VELOCIDADE_NO_ESCURO = 8;
const FORCA_DO_APAGAO = 0.58; // quanto a luz do jogador encolhe
const TIROS_DE_CADA_LUZ_FALSA = 4;
const VELOCIDADE_DAS_LUZES_FALSAS = 2.6;
// Levou um bicho
// ========================================

const COR_DO_CORPO = 0x4a4468;
const COR_DA_BARRIGA = 0x6e6484;
const COR_DA_MEMBRANA = 0x2c2546;
const COR_DOS_RAIOS = 0x7a7096;
const COR_DA_BOCA = 0x8e1638;
const COR_DOS_DENTES = 0xeaf2d4;
const BRILHO_DOS_DENTES = 0x2a3020;
const COR_DOS_OLHOS = 0xe4fff0;
const BRILHO_DOS_OLHOS = 0x3a7a64;
const COR_DA_PUPILA = 0x0a1210;
const COR_DAS_VEIAS = 0x7c3a72;
const COR_DOS_CALOMBOS = 0x837aa6;
const COR_DO_PEIXINHO = 0x9aa6b8;
// A luz: da cor dos cogumelos verdes (plantasDoAbismo.js), para enganar
const COR_DA_LUZ = 0xa6ff6a;
const BRILHO_DA_LUZ = 0x4f9a24;
const COR_DA_LUZ_APAGADA = 0x3c4a34;

const TAMANHO = 1.22;

// ---------- Modelo ----------

// Perfil do corpo, do rabo para a frente: [z, meia largura, meia altura, altura do meio]
const PERFIL = [
  [-1.45, 0.09, 0.14, 0.5], [-1.1, 0.2, 0.27, 0.52], [-0.7, 0.42, 0.46, 0.57], [-0.3, 0.66, 0.62, 0.66],
  [0.1, 0.79, 0.71, 0.74], [0.45, 0.82, 0.72, 0.78], [0.7, 0.78, 0.66, 0.8],
];
const CRANIO = [[0.55, 0.81, 0.7, 0.79], [0.85, 0.77, 0.62, 0.82], [1.08, 0.66, 0.47, 0.8], [1.24, 0.47, 0.3, 0.75], [1.34, 0.24, 0.14, 0.7]];
const medirCorpo = criarMedidorDeitado(PERFIL);
const medirCabeca = criarMedidorDeitado(CRANIO);
const criarPecaDeitada = (aneis, opcoes) => criarPecaPorAneis(aneis, opcoes).rotateX(Math.PI / 2);
const anelDe = ([z, largura, altura, meio], centroZ = 0, folga = 1) => ({ y: z - centroZ, luz: 1, pontos: anelRedondo(8, largura * folga, altura * folga).map(([x, y]) => [x, y - meio]) });
const Z_DO_RABO = -0.7; // onde o corpo dobra
const criarTronco = () => criarPecaDeitada([[-0.85, 0.35, 0.41, 0.55], ...PERFIL.slice(3)].map((anel) => anelDe(anel)));
const criarRabo = () => criarPecaDeitada(PERFIL.slice(0, 3).map((anel) => anelDe(anel, Z_DO_RABO, 0.99)));

// Cabeça: a de cima acaba na linha da boca; o queixo passa da frente dele
const ALTURA_DA_BOCA = 0.66;
const Z_DA_MANDIBULA = 0.5;
const criarCranio = () => criarPecaDeitada(CRANIO.map((anel, i) => {
  const pronto = anelDe(anel);
  if (i > 0) pronto.pontos = pronto.pontos.map(([x, y]) => [x, Math.min(y, -ALTURA_DA_BOCA)]);
  return pronto;
}));
const MANDIBULA = [[-0.14, 0.78, 0.52], [0.2, 0.86, 0.56], [0.56, 0.8, 0.5], [0.88, 0.6, 0.38], [1.08, 0.34, 0.24], [1.16, 0.14, 0.12]]; // [z, meia largura, fundura]
const criarMandibula = () => criarPecaDeitada(MANDIBULA.map(([z, largura, altura]) => ({ y: z, luz: 0.92, pontos: anelRedondo(8, largura, altura).map(([x, y]) => [x, Math.max(y, -0.02)]) })));
const PONTOS_DO_CEU_DA_BOCA = [[-0.72, ALTURA_DA_BOCA - 0.02, 0.7], [0.72, ALTURA_DA_BOCA - 0.02, 0.7], [0.6, ALTURA_DA_BOCA - 0.02, 1.08], [0.2, ALTURA_DA_BOCA - 0.02, 1.32], [-0.2, ALTURA_DA_BOCA - 0.02, 1.32], [-0.6, ALTURA_DA_BOCA - 0.02, 1.08]];
const PONTOS_DO_CHAO_DA_BOCA = [[-0.74, 0.035, 0], [0.74, 0.035, 0], [0.7, 0.035, 0.56], [0.24, 0.035, 1.06], [-0.24, 0.035, 1.06], [-0.7, 0.035, 0.56]];
const larguraDeCima = (z) => THREE.MathUtils.lerp(0.75, 0.2, THREE.MathUtils.clamp((z - 0.8) / 0.52, 0, 1));
const larguraDeBaixo = (z) => (z < 0.56 ? THREE.MathUtils.lerp(0.82, 0.76, z / 0.56) : THREE.MathUtils.lerp(0.76, 0.24, (z - 0.56) / 0.54));
// Agulhas: [lado, z, tamanho, para fora, grossura]. As de baixo passam da boca de cima
const DENTES_DE_CIMA = [
  [-1, 0.86, 0.3, 0.06, 0.036], [-1, 1.0, 0.44, 0.03, 0.04], [-1, 1.14, 0.26, 0, 0.032], [-1, 1.27, 0.38, -0.03, 0.036],
  [1, 0.8, 0.36, 0.05, 0.038], [1, 0.94, 0.24, 0.04, 0.03], [1, 1.08, 0.46, 0.02, 0.042], [1, 1.22, 0.28, -0.02, 0.032],
];
const DENTES_DE_BAIXO = [
  [-1, 0.2, 0.34, 0.06, 0.04], [-1, 0.42, 0.52, 0.09, 0.046], [-1, 0.62, 0.36, 0.05, 0.036], [-1, 0.8, 0.66, 0.07, 0.05], [-1, 1.0, 0.44, 0.02, 0.04],
  [1, 0.3, 0.44, 0.08, 0.042], [1, 0.52, 0.3, 0.05, 0.034], [1, 0.72, 0.6, 0.09, 0.05], [1, 0.9, 0.38, 0.03, 0.036], [1, 1.06, 0.56, 0, 0.044],
];

const LUGAR_DO_OLHO = [0.46, 1.26, 0.92];
const RAIO_DO_OLHO = 0.13;
const criarOlho = () => criarPecaPorAneis([-1, -0.45, 0.45, 1].map((y) => ({ y: y * RAIO_DO_OLHO, pontos: anelRedondo(6, RAIO_DO_OLHO * (Math.abs(y) < 0.9 ? 1 : 0.45), RAIO_DO_OLHO * (Math.abs(y) < 0.9 ? 1 : 0.45)) })));
// Pálpebra: a mesma bola, um pouco maior, que tapa o olho (a Isca é de olhos fechados)
const criarPalpebra = () => criarPecaPorAneis([-1.1, -0.5, 0.5, 1.1].map((y) => ({ y: y * RAIO_DO_OLHO, pontos: anelRedondo(6, RAIO_DO_OLHO * (Math.abs(y) < 0.9 ? 1.16 : 0.5), RAIO_DO_OLHO * (Math.abs(y) < 0.9 ? 1.16 : 0.5)) })));
const criarPupila = () => criarPecaPorAneis([{ y: 0, pontos: anelRedondo(6, 0.045, 0.045) }, { y: 0.03, pontos: anelRedondo(6, 0.03, 0.03) }]).rotateX(Math.PI / 2 - 0.25);
const criarSobrancelha = (lado) => () => criarTuboPorCaminho([
  [lado * 0.7, 1.32, 0.74, 0.06], [lado * 0.5, 1.42, 0.98, 0.1], [lado * 0.2, 1.24, 1.12, 0.06],
], { lados: 5, lado: [0, 1, 0] });

// Haste da luz: 3 pedaços, cada um com a junta dele
const TAMANHO_DO_PEDACO_DA_HASTE = 0.5;
const criarPedacoDaHaste = (grossura) => () => criarTuboPorCaminho([[0, -0.03, 0, grossura], [0.02, 0.26, 0, grossura * 0.82], [0, 0.53, 0, grossura * 0.78]], { lados: 5 });
const criarBulbo = () => criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(7, 0.07, 0.07), luz: 0.8 }, { y: 0.04, pontos: anelRedondo(7, 0.17, 0.17), luz: 1 }, { y: 0.17, pontos: anelRedondo(7, 0.2, 0.2), luz: 1.1 },
  { y: 0.3, pontos: anelRedondo(7, 0.13, 0.13), luz: 1.2 }, { y: 0.37, pontos: [[0, 0]], luz: 1.3 },
]);
const FIOS_DO_BULBO = [[0.13, 0.05, 0.34, 0.16], [-0.14, 0.02, -0.36, 0.1], [0.02, 0.15, 0.06, 0.34], [-0.05, 0.3, -0.16, 0.46]]; // [x, y, até x, até y]

// Nadadeira da frente: um braço curto com dedos, com que ele se arrasta (até o chão)
const DEDOS_DA_NADADEIRA = [[-0.7, 0.44], [-0.25, 0.54], [0.2, 0.56], [0.65, 0.46]]; // [ângulo no chão, tamanho]
const criarBraco = (lado) => () => criarTuboPorCaminho([[0, 0, 0, 0.17], [lado * 0.28, -0.12, 0.06, 0.14], [lado * 0.5, -0.36, 0.14, 0.12]], { lados: 6, lado: [0, 0, 1] });
const pontoDoDedo = (lado, [angulo, tamanho], fracao) => [lado * (0.48 + Math.cos(angulo) * tamanho * fracao * 0.8), -0.36 - 0.1 * fracao, 0.14 + Math.sin(angulo) * tamanho * fracao + 0.16 * fracao];
const criarDedo = (lado, dedo) => () => criarTuboPorCaminho([[lado * 0.46, -0.34, 0.14, 0.07], [...pontoDoDedo(lado, dedo, 0.55), 0.05], [...pontoDoDedo(lado, dedo, 1), 0.02]], { lados: 4, lado: [0, 1, 0] });
const criarPontosDaNadadeira = (lado) => {
  const pontos = [[lado * 0.42, -0.34, 0.06]];
  DEDOS_DA_NADADEIRA.forEach((dedo, i) => {
    pontos.push(pontoDoDedo(lado, dedo, 0.86));
    const proximo = DEDOS_DA_NADADEIRA[i + 1];
    if (proximo) pontos.push(pontoDoDedo(lado, [(dedo[0] + proximo[0]) / 2, (dedo[1] + proximo[1]) / 2], 0.56));
  });
  pontos.push([lado * 0.42, -0.34, 0.2]);
  return pontos;
};
// Rabo e costas: em pé, rasgados
const PONTOS_DO_LEQUE_DO_RABO = [[0, 0.6, -0.55], [0, 0.94, -0.98], [0.02, 0.74, -0.96], [0, 0.82, -1.24], [0.02, 0.56, -1.08], [0, 0.46, -1.32], [0.02, 0.36, -1.06], [0, 0.12, -1.14], [0, 0.4, -0.55]];
const PONTOS_DAS_COSTAS = [[0, 1.3, 0.1], [0.02, 1.62, -0.16], [0, 1.36, -0.2], [0.02, 1.5, -0.44], [0, 1.18, -0.42], [0.02, 1.22, -0.68], [0, 0.94, -0.6], [0, 1.1, -0.2]];

// Parasitas: peixinhos murchos grudados na barriga. [ângulo, z, tamanho, giro]
const PARASITAS = [[1.75, -0.1, 0.34, 0.5], [-1.6, 0.22, 0.3, -0.4], [-2.0, -0.35, 0.26, 0.3]];
const criarParasita = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(6, 0.2, 0.2) }, { y: 0.3, pontos: anelRedondo(6, 0.3, 0.24) }, { y: 0.7, pontos: anelRedondo(6, 0.2, 0.15) }, { y: 0.95, pontos: anelRedondo(6, 0.07, 0.05) },
]);
const PONTOS_DO_RABO_DO_PARASITA = [[0.02, 0.86, 0], [0.26, 1.24, 0], [0.04, 1.12, 0], [-0.18, 1.3, 0], [-0.02, 0.86, 0]];

function adicionarGrotescoDoTamboril(corpo, mandibula, opcoes) {
  for (const lado of [-1, 1]) {
    adicionarTubo(corpo, 'tamboril-gengivaDeCima-' + lado, COR_DA_GENGIVA, opcoes, [0.72, 0.88, 1.04, 1.18, 1.3].map((z, i) => [lado * larguraDeCima(z), ALTURA_DA_BOCA + 0.01, z, [0.04, 0.06, 0.045, 0.06, 0.035][i]]));
    adicionarTubo(mandibula, 'tamboril-gengivaDeBaixo-' + lado, COR_DA_GENGIVA, opcoes, [0.06, 0.3, 0.54, 0.8, 1.06].map((z, i) => [lado * larguraDeBaixo(z), 0.01, z, [0.04, 0.06, 0.05, 0.065, 0.045][i]]));
    // Veias saltadas da bochecha até as costas
    adicionarTubo(corpo, 'tamboril-veia-' + lado, COR_DAS_VEIAS, opcoes, seguirPele(medirCorpo, [[lado * 1.5, 0.66, 0.035], [lado * 1.25, 0.4, 0.045], [lado * 1.32, 0.12, 0.034], [lado * 1.0, -0.2, 0.036], [lado * 0.8, -0.44, 0.012]], 1.01), { contorno: 0 });
    adicionarTubo(corpo, 'tamboril-veiaCurta-' + lado, COR_DAS_VEIAS, opcoes, seguirPele(medirCorpo, [[lado * 1.28, 0.4, 0.03], [lado * 0.98, 0.3, 0.03], [lado * 0.76, 0.08, 0.012]], 1.01), { contorno: 0 });
  }
  adicionarPelancas(mandibula, 'tamboril-papo', COR_DA_BARRIGA, opcoes, [
    [[0.3, -0.42, 0.3], [0.3, -1, 0.1], [0.24, 0.16, 0.26]], [[-0.26, -0.44, 0.46], [-0.3, -1, 0.1], [0.28, 0.13, 0.24]], [[0.04, -0.36, 0.78], [0, -1, 0.4], [0.2, 0.12, 0.16]],
  ]);
  // O jantar de ontem: um peixe atravessado no canto da boca
  adicionarPecaComContorno(corpo, 'tamboril-jantar', () => criarTuboPorCaminho([[0.5, 0.62, 0.94, 0.09], [0.78, 0.6, 1.04, 0.13], [1.0, 0.52, 1.1, 0.08], [1.1, 0.46, 1.12, 0.035]], { lados: 6, lado: [0, 1, 0] }), obterMaterial(COR_DO_PEIXINHO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarFolhaComContorno(corpo, 'tamboril-raboDoJantar', [[1.06, 0.48, 1.11], [1.3, 0.56, 1.16], [1.22, 0.42, 1.14], [1.24, 0.22, 1.14], [1.08, 0.42, 1.12]], obterMaterial(COR_DO_PEIXINHO, opcoes), opcoes, 1.1);
  adicionarBaba(corpo, 'tamboril', opcoes, [[0.62, 0.64, 1.02, 0.4, 0.028], [-0.36, 0.64, 1.24, 0.46, 0.026], [-0.7, 0.64, 0.84, 0.3, 0.024]]);
  adicionarVerrugas(corpo, COR_DOS_CALOMBOS, opcoes, [
    ...colocarPelaPele(medirCabeca, [[0.15, 0.95, 0.06], [-0.25, 1.1, 0.075], [0.34, 1.2, 0.05], [-0.1, 1.28, 0.045], [-0.95, 0.9, 0.06], [1.05, 0.98, 0.07], [0.8, 1.14, 0.045]]),
    ...colocarPelaPele(medirCorpo, [[0.7, 0.5, 0.075], [-0.62, 0.36, 0.09], [0.45, -0.05, 0.07], [-0.4, -0.3, 0.08], [1.1, -0.35, 0.06], [-1.15, 0.0, 0.07]]),
  ]);
  adicionarCracas(corpo, opcoes, colocarPelaPele(medirCorpo, [[-0.85, 0.58, 0.075], [-1.02, 0.5, 0.055], [0.95, 0.14, 0.07], [0.3, -0.48, 0.06]]));
  for (const [angulo, z, tamanho, giro] of PARASITAS) {
    const { lugar, direcao } = medirCorpo(angulo, z);
    const parasita = new THREE.Group();
    parasita.position.set(...lugar);
    parasita.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(direcao[0], direcao[1] - 0.8, giro).normalize());
    parasita.scale.setScalar(tamanho * 1.15);
    adicionarPecaComContorno(parasita, 'tamboril-parasita', criarParasita, obterMaterial(COR_DA_BARRIGA, opcoes), opcoes, 0.04);
    adicionarFolhaComContorno(parasita, 'tamboril-raboDoParasita', PONTOS_DO_RABO_DO_PARASITA, obterMaterial(COR_DA_MEMBRANA, opcoes), opcoes, 1.15);
    adicionarPecaComContorno(parasita, 'tamboril-feridaDoParasita', () => criarPecaPorAneis([{ y: -0.12, pontos: anelRedondo(6, 0.32, 0.32) }, { y: 0.02, pontos: anelRedondo(6, 0.28, 0.28) }]), obterMaterial(COR_DA_CARNE, opcoes), opcoes, 0.03);
    adicionarPecaComContorno(parasita, 'tamboril-olhoDoParasita', criarOlho, obterMaterial(COR_DOS_OLHOS, opcoes, { brilho: BRILHO_DOS_OLHOS }), opcoes, 0.02, 0.2, 0.44, 0.12);
    corpo.add(juntarPecasParadas(parasita));
  }
}

// A luz da testa (também as falsas do Apagão): acesa e apagada são dois modelos, um escondido
function criarLampada(opcoes) {
  const lampada = new THREE.Group();
  const criarUma = (cor, brilho) => {
    const uma = new THREE.Group();
    const material = obterMaterial(cor, opcoes, { brilho });
    adicionarPecaComContorno(uma, 'tamboril-bulbo', criarBulbo, material, opcoes, CONTORNO_DO_CORPO);
    FIOS_DO_BULBO.forEach(([x, y, ateX, ateY], i) => adicionarPecaComContorno(uma, 'tamboril-fio-' + i, () => criarTuboPorCaminho([
      [x, y, 0, 0.028], [(x + ateX) / 2, (y + ateY) / 2 + 0.05, 0.05, 0.02], [ateX, ateY, 0.02, 0.012],
    ], { lados: 4, lado: [0, 0, 1] }), material, opcoes, CONTORNO_DOS_DETALHES));
    juntarPecasParadas(uma);
    lampada.add(uma);
    return uma;
  };
  const acesa = criarUma(COR_DA_LUZ, BRILHO_DA_LUZ);
  const apagada = criarUma(COR_DA_LUZ_APAGADA, 0);
  apagada.visible = false;
  return { lampada, acesa, apagada };
}

export function criarModeloDoTamboril(opcoes = {}) {
  const modelo = new THREE.Group();
  const partes = montarPeixe(opcoes);
  modelo.add(partes.corpo);
  posarTamboril(partes, POSE_ZERADA_DO_TAMBORIL, 0);
  return { modelo, partes };
}

function montarPeixe(opcoes) {
  const pele = obterMaterial(COR_DO_CORPO, opcoes);
  const membrana = obterMaterial(COR_DA_MEMBRANA, opcoes);
  const raios = obterMaterial(COR_DOS_RAIOS, opcoes);
  const vermelho = obterMaterial(COR_DA_BOCA, opcoes);
  const corpo = criarJunta(0, 0, 0);
  corpo.scale.setScalar(TAMANHO);

  montarComMaisLados(() => adicionarPecaComContorno(corpo, 'tamboril-tronco', criarTronco, pele, opcoes, CONTORNO_DO_CORPO));
  montarComMaisLados(() => adicionarPecaComContorno(corpo, 'tamboril-cranio', criarCranio, pele, opcoes, CONTORNO_DO_CORPO));
  adicionarFolhaComContorno(corpo, 'tamboril-ceuDaBoca', PONTOS_DO_CEU_DA_BOCA, vermelho, opcoes, 1.0, [0, 0.004, 0]);
  adicionarPresas(corpo, 'tamboril-deCima', COR_DOS_DENTES, opcoes, DENTES_DE_CIMA.map(([lado, z, tamanho, paraFora, grossura]) => {
    const x = lado * (larguraDeCima(z) - 0.03);
    return [[x, ALTURA_DA_BOCA + 0.02, z], [x + lado * paraFora, ALTURA_DA_BOCA - tamanho, z + 0.06], grossura, lado * 0.02];
  }), BRILHO_DOS_DENTES);
  const [olhoX, olhoY, olhoZ] = LUGAR_DO_OLHO;
  const palpebras = [-1, 1].map((lado) => {
    const primeiraDoOlho = corpo.children.length;
    adicionarPecaComContorno(corpo, 'tamboril-olho', criarOlho, obterMaterial(COR_DOS_OLHOS, opcoes, { brilho: BRILHO_DOS_OLHOS }), opcoes, CONTORNO_DOS_DETALHES, lado * olhoX, olhoY, olhoZ);
    adicionarPecaComContorno(corpo, 'tamboril-pupila', criarPupila, obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 0, lado * (olhoX - 0.01), olhoY + 0.03, olhoZ + RAIO_DO_OLHO * 0.92);
    const palpebra = new THREE.Group();
    adicionarPecaComContorno(palpebra, 'tamboril-palpebra', criarPalpebra, pele, opcoes, CONTORNO_DOS_DETALHES);
    palpebra.position.set(lado * olhoX, olhoY, olhoZ);
    palpebra.visible = false;
    corpo.add(palpebra);
    mudarTamanhoEmVolta(corpo, primeiraDoOlho, [lado * olhoX, olhoY, olhoZ], lado < 0 ? 1.4 : 0.85); // um olho maior
    adicionarPecaComContorno(corpo, 'tamboril-sobrancelha-' + lado, criarSobrancelha(lado), pele, opcoes, CONTORNO_DOS_DETALHES);
    return palpebra;
  });
  adicionarFolhaComContorno(corpo, 'tamboril-costas', PONTOS_DAS_COSTAS, membrana, opcoes, 1.0);

  // Mandíbula: o queixo e as agulhas compridas
  const mandibula = criarJunta(0, ALTURA_DA_BOCA, Z_DA_MANDIBULA);
  montarComMaisLados(() => adicionarPecaComContorno(mandibula, 'tamboril-mandibula', criarMandibula, pele, opcoes, CONTORNO_DO_CORPO));
  adicionarFolhaComContorno(mandibula, 'tamboril-chaoDaBoca', PONTOS_DO_CHAO_DA_BOCA, vermelho, opcoes, 1.0, [0, -0.004, 0]);
  adicionarPresas(mandibula, 'tamboril-deBaixo', COR_DOS_DENTES, opcoes, DENTES_DE_BAIXO.map(([lado, z, tamanho, paraFora, grossura]) => {
    const x = lado * (larguraDeBaixo(z) - 0.03);
    return [[x, 0, z], [x + lado * paraFora, tamanho, z + 0.05], grossura, lado * 0.03];
  }), BRILHO_DOS_DENTES);
  adicionarGrotescoDoTamboril(corpo, mandibula, opcoes);
  juntarPecasParadas(mandibula);
  corpo.add(mandibula);

  const rabo = criarJunta(0, 0, Z_DO_RABO);
  montarComMaisLados(() => adicionarPecaComContorno(rabo, 'tamboril-rabo', criarRabo, pele, opcoes, CONTORNO_DO_CORPO));
  adicionarFolhaComContorno(rabo, 'tamboril-lequeDoRabo', PONTOS_DO_LEQUE_DO_RABO, membrana, opcoes, 1.0);
  [[0.92, -0.97], [0.8, -1.2], [0.46, -1.28], [0.14, -1.12]].forEach(([y, z], i) => adicionarPecaComContorno(rabo, 'tamboril-raioDoRabo-' + i, () => criarTuboPorCaminho([[0, 0.5, -0.5, 0.05], [0, y, z, 0.018]], { lados: 4 }), raios, opcoes, CONTORNO_DOS_DETALHES));
  juntarPecasParadas(rabo);
  corpo.add(rabo);

  // Haste com a luz na ponta
  const haste = [];
  let pai = corpo;
  for (let i = 0; i < 3; i++) {
    const pedaco = i === 0 ? criarJunta(0, 1.4, 0.72) : criarJunta(0, TAMANHO_DO_PEDACO_DA_HASTE, 0);
    adicionarPecaComContorno(pedaco, 'tamboril-haste-' + i, criarPedacoDaHaste([0.075, 0.06, 0.048][i]), raios, opcoes, CONTORNO_DOS_DETALHES);
    pai.add(pedaco);
    haste.push(pedaco);
    pai = pedaco;
  }
  const { lampada, acesa, apagada } = criarLampada(opcoes);
  lampada.position.y = TAMANHO_DO_PEDACO_DA_HASTE;
  pai.add(lampada);

  const nadadeiras = [-1, 1].map((lado) => {
    const nadadeira = criarJunta(lado * 0.66, 0.48, 0.12);
    adicionarPecaComContorno(nadadeira, 'tamboril-braco-' + lado, criarBraco(lado), pele, opcoes, CONTORNO_DO_CORPO);
    DEDOS_DA_NADADEIRA.forEach((dedo, i) => adicionarPecaComContorno(nadadeira, 'tamboril-dedo-' + lado + '-' + i, criarDedo(lado, dedo), raios, opcoes, CONTORNO_DOS_DETALHES));
    adicionarFolhaComContorno(nadadeira, 'tamboril-nadadeira-' + lado, criarPontosDaNadadeira(lado), membrana, opcoes, 1.0);
    juntarPecasParadas(nadadeira);
    corpo.add(nadadeira);
    return nadadeira;
  });
  juntarPecasParadas(corpo, [mandibula, rabo, haste[0], ...nadadeiras, ...palpebras]);
  return { corpo, mandibula, rabo, haste, lampada, acesa, apagada, nadadeiras, palpebras };
}

// ---------- Pose ----------
// passo/corrida: arrastando-se; recuo: puxa o corpo para trás; achatado: rente ao chão; empinado: ergue
// a frente; boca: aberta; apagada: a luz da testa; pisca: a luz pisca; isca: a haste desce à frente;
// olhosFechados; mais as da base (chefes.js).
export const POSE_ZERADA_DO_TAMBORIL = {
  passo: 0, corrida: 0, recuo: 0, achatado: 0, empinado: 0, boca: 0, apagada: 0, pisca: 0, isca: 0, olhosFechados: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
};
const PISCADAS_POR_SEGUNDO = 7;

export function posarTamboril(partes, pose, tempo = 0) {
  const { corpo, mandibula, rabo, haste, acesa, apagada, nadadeiras, palpebras } = partes;
  const respiro = Math.sin(tempo * 2.1);
  const tremida = Math.sin(tempo * 58) * 0.03 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 26) * 0.05 * pose.riso;
  const remada = Math.sin(pose.passo) * pose.corrida;

  corpo.position.y = respiro * 0.015 - pose.achatado * 0.12 + pose.empinado * 0.16 + Math.abs(remada) * 0.07 + risada;
  corpo.position.z = -pose.recuo * 0.4;
  corpo.rotation.set(
    -pose.empinado * 0.34 - pose.furia * 0.28 - pose.provocacao * 0.1 - pose.recuo * 0.1 + pose.achatado * 0.07 + tremida,
    remada * 0.1 + Math.sin(tempo * 11) * 0.3 * pose.tonta,
    remada * 0.08 + tremida + Math.sin(tempo * 7) * 0.1 * pose.tonta,
  );
  rabo.rotation.set(pose.empinado * 0.25 + pose.furia * 0.2, -remada * 0.5 + Math.sin(tempo * 1.9) * 0.14 + Math.sin(tempo * 13) * 0.4 * pose.tonta, 0);
  // A boca nunca fecha de todo: os dentes não deixam
  const abertura = Math.max(pose.boca, pose.furia, pose.riso * (0.4 + 0.25 * Math.sin(tempo * 26)), pose.tonta * 0.6);
  mandibula.rotation.x = 0.14 + 0.03 * respiro + abertura * 0.55;

  // A haste balança atrasada, um pedaço depois do outro; na isca, desce até perto do chão
  haste.forEach((pedaco, i) => {
    const balanco = Math.sin(tempo * 2.3 - i * 0.9) * 0.07 + Math.sin(tempo * 15 - i) * 0.12 * pose.tonta;
    const paraFrente = [0.3, 0.55, 0.6][i] + pose.isca * [0.75, 0.25, 0.3][i] - pose.achatado * 0.25 - pose.recuo * 0.25 + pose.furia * -0.2;
    pedaco.rotation.set(paraFrente + balanco * 0.6 - Math.abs(remada) * 0.05, 0, balanco);
  });
  const estaAcesa = pose.apagada < 0.5 && !(pose.pisca > 0.5 && Math.sin(tempo * PISCADAS_POR_SEGUNDO * Math.PI * 2) < 0);
  acesa.visible = estaAcesa;
  apagada.visible = !estaAcesa;
  for (const palpebra of palpebras) palpebra.visible = pose.olhosFechados > 0.5;

  nadadeiras.forEach((nadadeira, i) => {
    const lado = i === 0 ? -1 : 1;
    const passada = Math.sin(pose.passo + (i ? Math.PI : 0)) * pose.corrida;
    nadadeira.rotation.set(-passada * 0.5 + pose.empinado * 0.3 + pose.furia * 0.3, lado * (pose.achatado * 0.7 - pose.recuo * 0.3) * 0.8, lado * (Math.max(0, passada) * 0.35 + pose.furia * 0.3 + pose.empinado * 0.25 + pose.provocacao * 0.2 * (1 + respiro)));
  });
}

// ---------- As luzes falsas do Apagão ----------

function criarExtrasDoTamboril(cena, opcoes, partes) {
  const falsas = [];
  for (let i = 0; i < LUZES_DO_APAGAO - 1; i++) {
    const { grupo: lampada, acesa, apagada } = criarLuzFalsa(partes); // igualzinha à da testa dele
    lampada.visible = false;
    cena.add(lampada);
    falsas.push({ lampada, acesa, apagada, x: 0, z: 0 });
  }
  return { falsas, estaoAcesas: false, estaoPiscando: false, lugarDaLuz: new THREE.Vector3() };
}
function apagarFalsas(chefe) {
  chefe.extras.estaoAcesas = false;
  for (const { lampada } of chefe.extras.falsas) lampada.visible = false;
}
function esconderExtrasDoTamboril(chefe) {
  apagarFalsas(chefe);
}

// A cada quadro: a luz da testa ilumina o chão, e as falsas flutuam como se houvesse alguém embaixo
function atualizarExtrasDoTamboril(chefe, segundos) {
  const { extras, partes } = chefe;
  if (!chefe.modelo.visible) return;
  if (partes.acesa.visible) {
    partes.lampada.getWorldPosition(extras.lugarDaLuz);
    // Na isca o círculo é pequeno, como o de um cogumelo
    pedirLuz(extras.lugarDaLuz.x, extras.lugarDaLuz.z, extras.estaoAcesas ? RAIO_DA_LUZ_FALSA : RAIO_DA_LUZ_DELE * (1 - 0.45 * chefe.pose.isca), 1 - 0.3 * chefe.pose.isca);
  }
  if (chefe.tempoDeAbertura > 0 || chefe.estado.nome === 'furia') pedirLuz(chefe.x, chefe.z, 3); // tonto ou furioso: ele aparece
  if (!extras.estaoAcesas) return;
  const estaoAcesas = !extras.estaoPiscando || Math.sin(chefe.tempoVivo * PISCADAS_POR_SEGUNDO * Math.PI * 2) >= 0;
  extras.falsas.forEach((falsa, i) => {
    falsa.lampada.position.set(falsa.x + Math.sin(chefe.tempoVivo * 2.3 + i) * 0.08, 1.9 + Math.sin(chefe.tempoVivo * 2.1 + i * 2) * 0.1, falsa.z);
    falsa.lampada.rotation.set(1.2, 0, Math.sin(chefe.tempoVivo * 2.3 + i) * 0.15);
    falsa.acesa.visible = estaoAcesas;
    falsa.apagada.visible = !estaoAcesas;
    if (estaoAcesas) pedirLuz(falsa.x, falsa.z, RAIO_DA_LUZ_FALSA, 0.7);
  });
}

// ---------- Estados de luta (máquina de estados) ----------

const ESTADO_RECUPERANDO = {
  nome: 'recuperando',
  atualizar(chefe) {
    if (chefe.tempoNoEstado >= DESCANSO_DEPOIS_DO_ATAQUE) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

function arrastar(chefe, segundos, ritmo) {
  chefe.poseAlvo.corrida = 1;
  chefe.pose.passo += segundos * ritmo;
  chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
}

// Apresentação: o rosto aparece na luz dele mesma
const ESTADO_APRESENTANDO_TAMBORIL = {
  nome: 'apresentando',
  tempoReal: true,
  atualizar(chefe) {
    chefe.poseAlvo.provocacao = 1;
    chefe.poseAlvo.isca = 0.35;
    chefe.poseAlvo.riso = Math.sin(chefe.tempoNoEstado * 2.2) > 0.3 ? 1 : 0;
    pedirLuz(chefe.modelo.position.x + Math.sin(chefe.angulo), chefe.modelo.position.z + Math.cos(chefe.angulo), 3.4);
  },
};

// Rondando: fica de longe, andando de lado em volta do jogador; depois escolhe um ataque
const ESTADO_RONDANDO = {
  nome: 'rondando',
  entrar(chefe) {
    chefe.dados.espera = sortearEntre(ESPERA_ENTRE_ATAQUES_MINIMA, ESPERA_ENTRE_ATAQUES_MAXIMA);
    chefe.dados.lado = Math.random() < 0.5 ? -1 : 1;
  },
  atualizar(chefe, segundos) {
    const { distancia, direcaoX, direcaoZ, angulo } = medirAteOJogador(chefe);
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    const paraPerto = THREE.MathUtils.clamp((distancia - DISTANCIA_QUE_ELE_QUER_FICAR) / 1.5, -1, 1);
    const { lado } = chefe.dados;
    const andarX = direcaoX * paraPerto + direcaoZ * lado * 0.7;
    const andarZ = direcaoZ * paraPerto - direcaoX * lado * 0.7;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    const passo = andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_ANDANDO * segundos);
    if (passo.bateuNaBeira || passo.bateuEmSolido) chefe.dados.lado = -lado;
    arrastar(chefe, segundos, 8);
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe));
  },
};

// Escolhe o próximo ataque, sem repetir o anterior
function escolherAtaque(chefe) {
  // O golpe que o deixa tonto é com o corpo (versão 1.0.60)
  if (chefe.precisaDeGolpeFisico) {
    chefe.ultimoAtaque = ESTADO_AVISO_DO_BOTE;
    return chefe.ultimoAtaque;
  }
  if (ehHoraDoGolpeFinal(chefe)) {
    chefe.ultimoAtaque = ESTADO_CARROSSEL;
    return ESTADO_CARROSSEL;
  }
  if (chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
    chefe.ultimoAtaque = ESTADO_ESPIRAIS;
    return ESTADO_ESPIRAIS;
  }
  let opcoes = [ESTADO_AVISO_DO_BOTE, ESTADO_AVISO_DO_BOTE, ESTADO_AVISO_DA_RODA, ESTADO_AVISO_DA_RODA, ESTADO_FUGINDO];
  if (chefe.fase >= 2 && Math.random() < CHANCE_DO_APAGAO) opcoes = [ESTADO_AVISO_DO_APAGAO];
  opcoes = opcoes.filter((estado) => estado !== chefe.ultimoAtaque);
  chefe.ultimoAtaque = opcoes.length ? opcoes[Math.floor(Math.random() * opcoes.length)] : ESTADO_AVISO_DA_RODA;
  return chefe.ultimoAtaque;
}

// ----- Bote -----
// A luz pisca, ele recua e abre a boca (mira até o fim do aviso)...
const criarAvisoDoBote = (nome, duracao, botesDepois) => ({
  nome,
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    Object.assign(chefe.poseAlvo, { pisca: 1, recuo: 1, boca: 0.5 });
    if (chefe.tempoNoEstado > duracao * 0.5) chefe.poseAlvo.tremor = 1;
    if (chefe.tempoNoEstado >= duracao) darBote(chefe, chefe.fase >= 2 ? botesDepois : 0);
  },
});
const ESTADO_AVISO_DO_BOTE = criarAvisoDoBote('avisoDoBote', AVISO_DO_BOTE, 1);
const ESTADO_AVISO_DO_SEGUNDO_BOTE = criarAvisoDoBote('avisoDoSegundoBote', AVISO_DO_SEGUNDO_BOTE, 0);
function darBote(chefe, botesDepois) {
  mudarDeEstadoDoChefe(chefe, ESTADO_BOTE);
  chefe.dados.botesDepois = botesDepois;
}
// ...e avança reto. Bateu numa planta, numa pedra ou na beira: para (e a planta acende)
const ESTADO_BOTE = {
  nome: 'bote',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, { direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false, tempoAteAPoeira: 0, botesDepois: 0 });
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    Object.assign(chefe.poseAlvo, { achatado: 1, boca: 1 });
    arrastar(chefe, segundos, 24);
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DO_BOTE * segundos);
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.08;
      contexto.efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.55) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DO_BOTE);
    }
    if (passo.bateuEmSolido) {
      contexto.efeitos.soco();
      contexto.efeitos.tremer(0.25);
      contexto.baterEmSolido(passo.solido, dados.direcaoX, dados.direcaoZ);
    }
    if (passo.bateuEmSolido || passo.bateuNaBeira || chefe.tempoNoEstado >= DURACAO_MAXIMA_DO_BOTE) {
      if (dados.botesDepois > 0) mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_SEGUNDO_BOTE);
      else mudarDeEstadoDoChefe(chefe, passo.bateuEmSolido ? ESTADO_TONTO_DA_BATIDA : ESTADO_TONTO);
    }
  },
};

// ----- Roda de luzes -----
const ESTADO_AVISO_DA_RODA = {
  nome: 'avisoDaRoda',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    Object.assign(chefe.poseAlvo, { empinado: 1, tremor: chefe.tempoNoEstado > AVISO_DA_RODA * 0.5 ? 1 : 0 });
    if (chefe.tempoNoEstado >= AVISO_DA_RODA) mudarDeEstadoDoChefe(chefe, ESTADO_RODA);
  },
};
const ESTADO_RODA = {
  nome: 'roda',
  entrar(chefe) {
    chefe.dados.rodas = 0;
  },
  atualizar(chefe) {
    const { dados, contexto } = chefe;
    const ehFase2 = chefe.fase >= 2;
    const total = ehFase2 ? RODAS_DA_FASE_2 : RODAS;
    Object.assign(chefe.poseAlvo, { achatado: 0.5, boca: 0.7 });
    if (dados.rodas < total && chefe.tempoNoEstado >= dados.rodas * TEMPO_ENTRE_RODAS) {
      const ehPar = dados.rodas % 2 === 0;
      dados.rodas += 1;
      contexto.projeteis.soltarRoda('luzinha', chefe.x, chefe.z, LUZES_NA_RODA, VELOCIDADE_DA_RODA, chefe.angulo + (ehPar ? 0 : Math.PI / LUZES_NA_RODA), 0.8, ehFase2 ? (ehPar ? CURVA_DA_RODA : -CURVA_DA_RODA) : 0);
      contexto.efeitos.projeteis();
      contexto.efeitos.tremer(0.08);
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RODAS) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// ----- Isca -----
// Apaga tudo e foge para o escuro...
const ESTADO_FUGINDO = {
  nome: 'fugindo',
  atualizar(chefe, segundos) {
    const { distancia, direcaoX, direcaoZ } = medirAteOJogador(chefe);
    Object.assign(chefe.poseAlvo, { apagada: 1, olhosFechados: 1 });
    // Para longe do jogador, puxando para o meio da ilha (na beira ele escorrega de lado)
    const { centroDaIlha } = chefe.contexto;
    const andarX = -direcaoX - (chefe.x - centroDaIlha.x) / RAIO_DA_ILHA * 0.8;
    const andarZ = -direcaoZ - (chefe.z - centroDaIlha.z) / RAIO_DA_ILHA * 0.8;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    virarChefePara(chefe, Math.atan2(andarX, andarZ), VELOCIDADE_DE_VIRAR * 2, segundos);
    andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_FUGINDO * segundos);
    arrastar(chefe, segundos, 16);
    if (chefe.tempoNoEstado >= TEMPO_FUGINDO || distancia >= DISTANCIA_PARA_ARMAR_A_ISCA) mudarDeEstadoDoChefe(chefe, ESTADO_ISCA);
  },
};
// ...e espera, de olhos fechados, com a luz baixinha
const ESTADO_ISCA = {
  nome: 'isca',
  atualizar(chefe, segundos) {
    const { distancia, angulo } = medirAteOJogador(chefe);
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR * 0.7, segundos);
    Object.assign(chefe.poseAlvo, { isca: 1, olhosFechados: 1, achatado: 0.6, apagada: chefe.tempoNoEstado < 0.35 ? 1 : 0 });
    if (chefe.tempoNoEstado < 0.5) return;
    if (distancia < DISTANCIA_DA_ISCA) mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DA_MORDIDA);
    else if (chefe.tempoNoEstado >= TEMPO_DE_ISCA) mudarDeEstadoDoChefe(chefe, ESTADO_IRRITADO);
  },
};
// Alguém chegou: os olhos abrem, a boca também...
const ESTADO_AVISO_DA_MORDIDA = {
  nome: 'avisoDaMordida',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    Object.assign(chefe.poseAlvo, { boca: 1, recuo: 1, pisca: 1, tremor: 1 });
    if (chefe.tempoNoEstado >= AVISO_DA_MORDIDA) mudarDeEstadoDoChefe(chefe, ESTADO_MORDIDA);
  },
};
const ESTADO_MORDIDA = {
  nome: 'mordida',
  ehFisico: true,
  entrar(chefe) {
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    chefe.poseAlvo.boca = chefe.tempoNoEstado < DURACAO_DA_MORDIDA * 0.7 ? 1 : 0;
    if (chefe.tempoNoEstado < DURACAO_DA_MORDIDA) {
      andarComChefe(chefe, Math.sin(chefe.angulo), Math.cos(chefe.angulo), VELOCIDADE_DA_MORDIDA * segundos);
      if (!chefe.dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.6) {
        chefe.dados.jaAcertou = true;
        tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DA_MORDIDA);
      }
    } else if (chefe.tempoNoEstado >= DURACAO_DA_MORDIDA + 0.2) mudarDeEstadoDoChefe(chefe, ESTADO_TONTO);
  },
};
// Ninguém caiu: ele se irrita e cospe um leque
const ESTADO_IRRITADO = {
  nome: 'irritado',
  atualizar(chefe, segundos) {
    const { angulo } = medirAteOJogador(chefe);
    if (!chefe.dados.jaCuspiu) virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    Object.assign(chefe.poseAlvo, chefe.tempoNoEstado < 0.55 ? { empinado: 0.7, pisca: 1, tremor: 1 } : { boca: 1 });
    if (chefe.tempoNoEstado >= 0.6 && !chefe.dados.jaCuspiu) {
      chefe.dados.jaCuspiu = true;
      chefe.contexto.projeteis.soltarLeque('luzinha', chefe.x + Math.sin(chefe.angulo) * 1.2, chefe.z + Math.cos(chefe.angulo) * 1.2, chefe.angulo, LUZES_DO_LEQUE, (LUZES_DO_LEQUE - 1) * VAO_DO_LEQUE, VELOCIDADE_DO_LEQUE);
      chefe.contexto.efeitos.cuspe();
    }
    if (chefe.tempoNoEstado >= 1) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// ----- Apagão (fase 2) -----
const ESTADO_AVISO_DO_APAGAO = {
  nome: 'avisoDoApagao',
  entrar(chefe) {
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe) {
    Object.assign(chefe.poseAlvo, { empinado: 1, boca: 1, pisca: 1, tremor: 1 });
    if (chefe.tempoNoEstado >= AVISO_DO_APAGAO) mudarDeEstadoDoChefe(chefe, ESTADO_APAGAO);
  },
};
// Ponto número "lugar" da roda de luzes em volta do jogador, dentro da ilha
const pontoDaRoda = { x: 0, z: 0 };
function acharPontoDaRoda(chefe, lugar) {
  const { posicaoDoJogador, centroDaIlha } = chefe.contexto;
  const angulo = chefe.dados.giro + (lugar / LUZES_DO_APAGAO) * Math.PI * 2;
  pontoDaRoda.x = posicaoDoJogador.x + Math.sin(angulo) * RAIO_DO_APAGAO - centroDaIlha.x;
  pontoDaRoda.z = posicaoDoJogador.z + Math.cos(angulo) * RAIO_DO_APAGAO - centroDaIlha.z;
  const encolher = Math.min(1, (RAIO_DA_ILHA - 1.6) / (Math.hypot(pontoDaRoda.x, pontoDaRoda.z) || 1));
  pontoDaRoda.x = centroDaIlha.x + pontoDaRoda.x * encolher;
  pontoDaRoda.z = centroDaIlha.z + pontoDaRoda.z * encolher;
  return pontoDaRoda;
}
const ESTADO_APAGAO = {
  nome: 'apagao',
  entrar(chefe) {
    // O lugar dele na roda é o 0: num lado sorteado
    Object.assign(chefe.dados, { giro: Math.random() * Math.PI * 2, jaAcendeu: false });
    chefe.contexto.efeitos.risada();
  },
  atualizar(chefe, segundos) {
    const { dados, extras, contexto } = chefe;
    pedirApagao(FORCA_DO_APAGAO);
    const { angulo } = medirAteOJogador(chefe);
    if (chefe.tempoNoEstado < TEMPO_MUDANDO_DE_LUGAR) {
      // Tudo apagado: ele corre até o lugar dele
      Object.assign(chefe.poseAlvo, { apagada: 1, olhosFechados: 1 });
      const { x, z } = acharPontoDaRoda(chefe, 0);
      const distancia = Math.hypot(x - chefe.x, z - chefe.z);
      if (distancia > 0.4) {
        virarChefePara(chefe, Math.atan2(x - chefe.x, z - chefe.z), VELOCIDADE_DE_VIRAR * 3, segundos);
        andarComChefe(chefe, (x - chefe.x) / distancia, (z - chefe.z) / distancia, Math.min(distancia, VELOCIDADE_NO_ESCURO * segundos));
        arrastar(chefe, segundos, 20);
      } else virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR * 3, segundos);
      return;
    }
    if (!dados.jaAcendeu) {
      dados.jaAcendeu = true;
      extras.estaoAcesas = true;
      extras.falsas.forEach((falsa, i) => {
        const { x, z } = acharPontoDaRoda(chefe, i + 1);
        falsa.x = x;
        falsa.z = z;
        falsa.lampada.visible = true;
      });
    }
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    // Todas chegam perto devagar; nele, os olhos e os dentes aparecem no escuro
    const jogador = contexto.posicaoDoJogador;
    for (const falsa of extras.falsas) {
      const distancia = Math.hypot(jogador.x - falsa.x, jogador.z - falsa.z) || 1;
      if (distancia < 2.6) continue;
      falsa.x += ((jogador.x - falsa.x) / distancia) * VELOCIDADE_DAS_LUZES * segundos;
      falsa.z += ((jogador.z - falsa.z) / distancia) * VELOCIDADE_DAS_LUZES * segundos;
    }
    if (medirAteOJogador(chefe).distancia > 3) andarComChefe(chefe, Math.sin(chefe.angulo), Math.cos(chefe.angulo), VELOCIDADE_DAS_LUZES * segundos);
    const estaPiscando = chefe.tempoNoEstado > TEMPO_MUDANDO_DE_LUGAR + TEMPO_COM_AS_LUZES;
    extras.estaoPiscando = estaPiscando;
    Object.assign(chefe.poseAlvo, { boca: estaPiscando ? 0.8 : 0.35, pisca: estaPiscando ? 1 : 0, recuo: estaPiscando ? 1 : 0, tremor: estaPiscando ? 1 : 0 });
    if (chefe.tempoNoEstado < TEMPO_MUDANDO_DE_LUGAR + TEMPO_COM_AS_LUZES + TEMPO_PISCANDO) return;
    // As falsas estouram e a verdadeira dá o bote
    for (const falsa of extras.falsas) {
      contexto.projeteis.soltarRoda('luzinha', falsa.x, falsa.z, TIROS_DE_CADA_LUZ_FALSA, VELOCIDADE_DAS_LUZES_FALSAS, Math.random() * Math.PI * 2, 0.2);
      contexto.efeitos.poeira(falsa.x, 1.2, falsa.z, 0.5);
    }
    contexto.efeitos.projeteis();
    apagarFalsas(chefe);
    darBote(chefe, 0);
  },
};

// A luz apagou: tonto. Também depois do bote (na fase 2, do segundo), da mordida e das espirais (versão 1.0.55)
const criarLuzApagada = (duracao) => criarEstadoTonto({ duracao, posar: { tonta: 1, apagada: 1 }, lerProximo: () => ESTADO_RONDANDO });
const ESTADO_TONTO = criarLuzApagada();
const ESTADO_TONTO_DA_BATIDA = criarLuzApagada(TEMPO_TONTO_DA_BATIDA);

// Espirais cruzadas (fase 2, versão 1.0.50)
const ESTADO_ESPIRAIS = criarEspiraisCruzadas({
  posarAviso: { empinado: 1, pisca: 1 }, posar: { achatado: 0.5, boca: 0.9 }, lerProximo: () => ESTADO_TONTO,
});

// Carrossel de luzes (fase 3, versão 1.0.57): rodas que giram para um lado e para o outro
const ESTADO_CARROSSEL = criarCarrosselDeLuzes({
  posarAviso: { empinado: 1, pisca: 1 }, posar: { empinado: 0.6, boca: 1 }, lerProximo: () => ESTADO_TONTO,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DO_TAMBORIL = {
  nome: 'TAMBORIL',
  ehMasculino: true,
  criarModelo: criarTamborilNoJogo,
  posar: posarTamboril,
  vestir: vestirTamboril,
  criarExtras: criarExtrasDoTamboril,
  atualizarExtras: atualizarExtrasDoTamboril,
  esconderExtras: esconderExtrasDoTamboril,
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.6,
  alturaAMaisDoAlvo: 1.0,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoDaApresentacao: ESTADO_APRESENTANDO_TAMBORIL,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  estadoTonto: ESTADO_TONTO,
  cara: {
    semContorno: true, junta: (partes) => partes.corpo, giro: 0.7, boca: [0, 1.05, 1.5], galo: { lugar: [0.18, 2.0, 0.85], raio: 0.17 },
    olhos: [{ lugar: [-0.56, 1.86, 0.96], raio: 0.19 }, { lugar: [0.56, 1.86, 0.97], raio: 0.22 }],
  },
  poseZerada: POSE_ZERADA_DO_TAMBORIL,
};

// Visualizador (index.html?visualizar=tamboril)
const poseDoVisualizador = { ...POSE_ZERADA_DO_TAMBORIL };
export function posarTamborilNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DO_TAMBORIL);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarTamboril(partes, poseDoVisualizador, valores.tempoVivo || 0);
  if (partes.ilustrada) vestirTamboril(partes, poseDoVisualizador, valores.tempoVivo || 0); // o visual novo
}
export const POSES_DO_TAMBORIL_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1, isca: 0.35 } },
  { nome: 'Aviso: bote', valores: { pisca: 1, recuo: 1, boca: 0.5, tremor: 1 } },
  { nome: 'Bote', valores: { achatado: 1, boca: 1, corrida: 1 } },
  { nome: 'Aviso: roda de luzes', valores: { empinado: 1, tremor: 1 } },
  { nome: 'Isca', valores: { isca: 1, olhosFechados: 1, achatado: 0.6 } },
  { nome: 'Aviso: mordida', valores: { boca: 1, recuo: 1, pisca: 1, tremor: 1 } },
  { nome: 'Aviso: apagão', valores: { empinado: 1, boca: 1, pisca: 1, tremor: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1 } },
  { nome: 'Tonto (luz apagada)', valores: { tonta: 1, apagada: 1 } },
];
