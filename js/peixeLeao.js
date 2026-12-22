// Peixe-leão, chefe do Recife de coral (versão 1.0.36, etapa R4; ROGUELITE.md 4.5).
// Peixe grande, listrado, escuro e sujo, com um leque de espinhos venenosos nas costas. Maligno
// (seção 4): olhos pequenos e semicerrados, sobrancelha pesada, queixo para fora com dentes demais,
// cicatrizes, um arpão velho quebrado no lombo e um trapo de rede. Cor forte só nos olhos e na boca.
// Fora d'água ele se arrasta: o corpo rente à areia, apoiado nas duas nadadeiras abertas.
// Modelo segundo o MODELAGEM.md: corpo por anéis, nadadeiras em folhas com espinhos em tubo,
// contorno preto e toon de 2 tons. Olha para +z.
//
// A luta (o chefe de "chuva de tiros"; os tiros são os de projeteis.js e somem quando ele leva um bicho):
// - LEQUE: abre os espinhos e solta 5 em leque; a rajada seguinte vem pelos vãos da primeira.
//   Passa-se entre eles, ou se esconde atrás de um coral, que quebra.
// - RODA: encolhe e solta espinhos para todos os lados, duas vezes.
// - INVESTIDA: nada em linha reta e quebra os corais do caminho.
// - VENENO: cospe 3 bolotas; onde caem fica uma mancha roxa que machuca por alguns segundos.
// - CHUVA DE ESPINHOS (fase 2): atira para o alto; as sombras no chão mostram onde caem.
// - ESPIRAL (fase 2): gira no lugar soltando 3 braços de espinhos; anda-se junto com o vão.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho, montarComMaisLados } from './geometriaFacetada.js';
import {
  adicionarBaba, adicionarCracas, adicionarPelancas, adicionarPresas, adicionarTubo, adicionarVerrugas, colocarPelaPele,
  criarMedidorDeitado, mudarTamanhoEmVolta, seguirPele, COR_DA_CARNE, COR_DA_GENGIVA,
} from './detalhesGrotescos.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { criarChuva, sortearPontoPertoDoJogador } from './chuvaDoChefe.js';
import { criarAnelQueFecha, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarJaulaDeEspinhos } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, andarComChefe, TEMPO_TONTO_DA_BATIDA } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.2;
const RAIO_DO_CORPO = 0.95;
// Rondando
const VELOCIDADE_ANDANDO = 2.6; // m/s
const VELOCIDADE_DE_VIRAR = 3.6; // rad/s
const DISTANCIA_QUE_ELE_QUER_FICAR = 4.6; // metros: é um chefe de longe
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.55;
const ESPERA_ENTRE_ATAQUES_MAXIMA = 1.0;
const DESCANSO_DEPOIS_DO_ATAQUE = 0.55;
// Leque
const AVISO_DO_LEQUE = 0.8;
const ESPINHOS_NO_LEQUE = 5;
const ESPINHOS_NO_LEQUE_DA_FASE_2 = 7;
const VAO_DO_LEQUE = 0.32; // radianos entre um espinho e o outro
const RAJADAS_DO_LEQUE = 2;
const RAJADAS_DO_LEQUE_DA_FASE_2 = 3;
const TEMPO_ENTRE_RAJADAS = 0.5;
const VELOCIDADE_DO_LEQUE = 4.2; // m/s
// Roda
const AVISO_DA_RODA = 0.75;
const ESPINHOS_NA_RODA = 12;
const RODAS = 2;
const RODAS_DA_FASE_2 = 3;
const TEMPO_ENTRE_RODAS = 0.6;
const VELOCIDADE_DA_RODA = 3.3;
// Investida
const AVISO_DA_INVESTIDA = 0.7;
const VELOCIDADE_DA_INVESTIDA = 10; // m/s
const DURACAO_MAXIMA_DA_INVESTIDA = 1.3;
const FORCA_DA_INVESTIDA = 0.8;
const TEMPO_ENTRE_ESPINHOS_NA_INVESTIDA = 0.16; // fase 2: solta espinhos para os lados
const VELOCIDADE_DOS_ESPINHOS_DA_INVESTIDA = 2.4;
// Veneno
const AVISO_DO_VENENO = 0.6;
const BOLOTAS_DE_VENENO = 3;
const TEMPO_DO_VOO_DO_VENENO = 0.7; // segundos no ar (a mancha clara no chão mostra onde cai)
const DURACAO_DO_VENENO = 5; // segundos machucando
const RAIO_DO_VENENO = 1.05; // metros
const ESPALHAR_DO_VENENO = 2.4; // metros do jogador (as outras bolotas)
const QUANTIDADE_DE_MANCHAS = 6;
// Chuva de espinhos (fase 2)
const AVISO_DA_CHUVA = 0.8;
const ESPINHOS_DA_CHUVA = 14;
const TEMPO_ENTRE_GOTAS = 0.16;
const TEMPO_CAINDO = 1.0; // segundos entre a sombra aparecer e o espinho bater
const RAIO_DA_GOTA = 0.7;
const ESPALHAR_DA_CHUVA = 3.6;
const TEMPO_FINCADO = 0.5;
// Espiral (fase 2)
const AVISO_DA_ESPIRAL = 0.9;
const DURACAO_DA_ESPIRAL = 3.2;
const BRACOS_DA_ESPIRAL = 3;
const TEMPO_ENTRE_TIROS_DA_ESPIRAL = 0.17;
const GIRO_POR_TIRO_DA_ESPIRAL = 0.25; // radianos
const VELOCIDADE_DA_ESPIRAL = 3.2;
const CHANCE_DO_ATAQUE_DA_FASE_2 = 0.5;
// ========================================

// Cores: escuras e sujas; fortes só nos olhos e na boca
const COR_DO_CORPO = 0x54262a;
const COR_DAS_LISTRAS = 0xb39c7a;
const COR_DA_MEMBRANA = 0x34181f;
const COR_DOS_ESPINHOS = 0xa98f6e;
const COR_DA_PONTA = 0x5e3a78; // o veneno seco na ponta
const COR_DOS_OLHOS = 0xffa012;
const COR_DA_PUPILA = 0x1a0a04;
const COR_DA_BOCA = 0xc8141c;
const COR_DOS_DENTES = 0xe6dcb4;
const COR_DAS_CICATRIZES = 0xc49a84;
const COR_DA_MADEIRA = 0x6a4a30;
const COR_DO_FERRO = 0x7c8086;
const COR_DA_REDE = 0x8a8468;
const COR_DAS_BOLSAS = 0x6b4488; // cheias de veneno (versão 1.0.46)
const COR_DO_VENENO = 0x8a2fd0;
const COR_DA_BORDA_DO_VENENO = 0x4a1478;

const TAMANHO = 1.2;
const QUANTIDADE_DE_ESPINHOS = 9;

// ---------- Modelo ----------

// Perfil do corpo, do rabo para a frente: [z, meia largura, meia altura, altura do meio]
const PERFIL = [
  [-1.3, 0.08, 0.15, 0.6], [-1.0, 0.14, 0.24, 0.62], [-0.7, 0.25, 0.38, 0.65], [-0.4, 0.38, 0.52, 0.69],
  [0, 0.48, 0.6, 0.72], [0.35, 0.51, 0.6, 0.73], [0.65, 0.48, 0.54, 0.74], [0.85, 0.44, 0.48, 0.75],
];
function medirPerfil(z) {
  for (let i = 0; i < PERFIL.length - 1; i++) {
    const [z0, ...a] = PERFIL[i];
    const [z1, ...b] = PERFIL[i + 1];
    if (z <= z1) return a.map((valor, k) => THREE.MathUtils.lerp(valor, b[k], THREE.MathUtils.clamp((z - z0) / (z1 - z0), 0, 1)));
  }
  return PERFIL[PERFIL.length - 1].slice(1);
}
// Peça por anéis deitada (os anéis andam para +z). No anel, z = -altura.
const criarPecaDeitada = (aneis, opcoes) => criarPecaPorAneis(aneis, opcoes).rotateX(Math.PI / 2);
const anelDoCorpo = (z, folga = 1, centroZ = 0) => {
  const [largura, altura, meio] = medirPerfil(z);
  return { y: z - centroZ, pontos: anelRedondo(8, largura * folga, altura * folga).map(([x, y]) => [x, y - meio]), luz: 1 };
};
const Z_DO_RABO = -0.45; // onde o corpo dobra
const criarTronco = () => criarPecaDeitada([-0.55, -0.4, 0, 0.35, 0.65, 0.85].map((z) => anelDoCorpo(z)));
const criarRabo = () => criarPecaDeitada([-1.3, -1.0, -0.7, -0.4].map((z) => anelDoCorpo(z, 0.985, Z_DO_RABO)));
// Listra: uma cinta um pouco mais larga que o corpo, torta
const criarListra = (z, largura, centroZ) => () => criarPecaDeitada([
  anelDoCorpo(z - largura / 2, 1.03, centroZ), anelDoCorpo(z + largura / 2, 1.03, centroZ),
], { fecharEmbaixo: false, fecharEmCima: false });
const LISTRAS_DO_TRONCO = [[0.6, 0.07], [0.42, 0.12], [0.16, 0.08], [-0.06, 0.14], [-0.3, 0.08]];
const LISTRAS_DO_RABO = [[-0.6, 0.11], [-0.82, 0.07], [-1.02, 0.1], [-1.2, 0.06]];

// Cabeça: a linha da boca fica em ALTURA_DA_BOCA
const ALTURA_DA_BOCA = 0.56;
const Z_DA_MANDIBULA = 0.72;
const anelDaCabeca = (z, largura, altura, meio, corta = true) => ({
  y: z, luz: 1, pontos: anelRedondo(8, largura, altura).map(([x, y]) => [x, corta ? Math.min(y - meio, -ALTURA_DA_BOCA) : y - meio]),
});
const criarCranio = () => criarPecaDeitada([
  anelDaCabeca(0.62, 0.46, 0.52, 0.74, false), anelDaCabeca(0.84, 0.47, 0.52, 0.76), anelDaCabeca(1.06, 0.41, 0.43, 0.76),
  anelDaCabeca(1.26, 0.3, 0.29, 0.72), anelDaCabeca(1.4, 0.15, 0.14, 0.68),
]);
const anelDaMandibula = (z, largura, altura) => ({ y: z, luz: 0.92, pontos: anelRedondo(8, largura, altura).map(([x, y]) => [x, Math.max(y, -0.02)]) });
// Queixo para fora: passa do focinho
const criarMandibula = () => criarPecaDeitada([
  anelDaMandibula(-0.12, 0.42, 0.36), anelDaMandibula(0.2, 0.43, 0.32), anelDaMandibula(0.5, 0.34, 0.25), anelDaMandibula(0.76, 0.2, 0.17), anelDaMandibula(0.86, 0.08, 0.07),
]);
const PONTOS_DO_CEU_DA_BOCA = [[-0.4, ALTURA_DA_BOCA - 0.02, 0.78], [0.4, ALTURA_DA_BOCA - 0.02, 0.78], [0.35, ALTURA_DA_BOCA - 0.02, 1.08], [0.12, ALTURA_DA_BOCA - 0.02, 1.38], [-0.12, ALTURA_DA_BOCA - 0.02, 1.38], [-0.35, ALTURA_DA_BOCA - 0.02, 1.08]];
const PONTOS_DO_CHAO_DA_BOCA = [[-0.38, 0.035, 0], [0.38, 0.035, 0], [0.31, 0.035, 0.5], [0.08, 0.035, 0.8], [-0.08, 0.035, 0.8], [-0.31, 0.035, 0.5]];
// Dentes demais e tortos: [lado, z, tamanho, inclinação]. Os de baixo sobem por fora do lábio
const DENTES_DE_CIMA = [
  [-1, 0.92, 0.12, 0], [-1, 1.04, 0.18, 0.03], [-1, 1.16, 0.11, -0.02], [-1, 1.28, 0.17, 0.03],
  [1, 0.88, 0.15, 0], [1, 1.0, 0.1, 0.02], [1, 1.12, 0.19, -0.03], [1, 1.25, 0.13, 0.02],
];
const DENTES_DE_BAIXO = [
  [-1, 0.24, 0.13, 0], [-1, 0.38, 0.22, 0.03], [-1, 0.53, 0.14, -0.02], [-1, 0.68, 0.27, 0.02],
  [1, 0.3, 0.2, 0.02], [1, 0.46, 0.13, 0], [1, 0.6, 0.25, -0.03], [1, 0.74, 0.16, 0.02],
];
const larguraDeCima = (z) => THREE.MathUtils.lerp(0.45, 0.17, THREE.MathUtils.clamp((z - 0.84) / 0.52, 0, 1));
const larguraDeBaixo = (z) => THREE.MathUtils.lerp(0.43, 0.15, THREE.MathUtils.clamp((z - 0.2) / 0.6, 0, 1));
const criarPontosDoDente = ([lado, z, tamanho, inclinacao], ehDeCima) => {
  const x = lado * (ehDeCima ? larguraDeCima(z) : larguraDeBaixo(z));
  const base = ehDeCima ? ALTURA_DA_BOCA + 0.02 : 0;
  const sentido = ehDeCima ? -1 : 1;
  return [[x * 1.01, base, z - 0.055], [x * 0.88, base, z + 0.055], [x * 1.02, base + sentido * tamanho, z + inclinacao]];
};
// Olho pequeno, meio fechado pela sobrancelha
const LUGAR_DO_OLHO = [0.36, 0.95, 1.05];
const RAIO_DO_OLHO = 0.1;
const criarOlho = () => criarPecaPorAneis([
  { y: -RAIO_DO_OLHO, pontos: anelRedondo(5, RAIO_DO_OLHO * 0.45, RAIO_DO_OLHO * 0.45) },
  { y: -RAIO_DO_OLHO * 0.4, pontos: anelRedondo(5, RAIO_DO_OLHO, RAIO_DO_OLHO) },
  { y: RAIO_DO_OLHO * 0.4, pontos: anelRedondo(5, RAIO_DO_OLHO, RAIO_DO_OLHO) },
  { y: RAIO_DO_OLHO, pontos: anelRedondo(5, RAIO_DO_OLHO * 0.45, RAIO_DO_OLHO * 0.45) },
]);
const criarPontosDaPupila = (lado) => {
  const [x, y, z] = LUGAR_DO_OLHO;
  return [[-0.024, -0.075], [0.024, -0.075], [0.02, 0.04], [-0.02, 0.04]].map(([aoLado, acima]) => [
    lado * (x + RAIO_DO_OLHO * 0.6 - aoLado * 0.75), y + acima, z + RAIO_DO_OLHO * 0.86 + aoLado * 0.55,
  ]);
};
const criarSobrancelha = (lado) => () => criarTuboPorCaminho([
  [lado * 0.47, 1.12, 0.88, 0.05], [lado * 0.42, 1.07, 1.08, 0.085], [lado * 0.17, 0.95, 1.24, 0.05],
], { lados: 5, lado: [0, 1, 0] });
// Trapos de pele em cima dos olhos (parecem chifres) e barbas no queixo
const criarPontosDoChifre = (lado) => [
  [lado * 0.32, 1.1, 0.92], [lado * 0.46, 1.08, 0.88], [lado * 0.62, 1.34, 0.84], [lado * 0.6, 1.46, 0.8], [lado * 0.74, 1.66, 0.72], [lado * 0.5, 1.5, 0.8], [lado * 0.44, 1.34, 0.86],
];
const BARBAS = [[-0.26, 0.42, 0.24], [0.24, 0.46, 0.3], [-0.08, 0.66, 0.2], [0.1, 0.7, 0.26]];
const CICATRIZES = [
  [[-0.5, 0.86, 0.6], [-0.485, 0.8, 0.62], [-0.455, 0.98, 0.9], [-0.46, 1.03, 0.88]],
  [[0.43, 0.62, 0.94], [0.45, 0.68, 0.92], [0.39, 0.84, 1.1], [0.38, 0.8, 1.12]],
  [[0.52, 0.92, 0.1], [0.525, 0.85, 0.12], [0.535, 0.7, 0.46], [0.53, 0.76, 0.46]],
];

// Espinho das costas: em relação à junta dele, em pé (+y), com a membrana para trás
const criarHaste = (tamanho) => () => criarTuboPorCaminho([[0, -0.06, 0, 0.06], [0, tamanho * 0.5, 0.02, 0.045], [0, tamanho * 0.82, 0, 0.03]], { lados: 5 });
const criarPonta = (tamanho) => () => criarPecaPorAneis([
  { y: tamanho * 0.78, pontos: anelRedondo(5, 0.04, 0.04) }, { y: tamanho * 0.86, pontos: anelRedondo(5, 0.05, 0.05) }, { y: tamanho * 1.08, pontos: [[0, 0]] },
]);
const criarAnelDaHaste = (tamanho, fracao) => () => criarPecaPorAneis([
  { y: tamanho * fracao, pontos: anelRedondo(5, 0.066, 0.066) }, { y: tamanho * (fracao + 0.12), pontos: anelRedondo(5, 0.056, 0.056) },
]);
const criarPontosDaMembrana = (tamanho) => [[0, 0, -0.02], [0.13, 0, -0.05], [0.1, tamanho * 0.34, -0.03], [0.03, tamanho * 0.7, -0.01], [-0.03, tamanho * 0.7, -0.01], [-0.1, tamanho * 0.34, -0.03], [-0.13, 0, -0.05]];
const medirTamanhoDoEspinho = (i) => 1.0 + 0.3 * Math.sin((i / (QUANTIDADE_DE_ESPINHOS - 1)) * Math.PI);

// Nadadeira do lado: raios para fora, do chão até o alto, com a membrana recortada entre eles
const RAIOS_DA_NADADEIRA = [[-0.62, 0.98], [-0.22, 1.12], [0.18, 1.16], [0.58, 1.1], [0.98, 0.95]]; // [ângulo, tamanho]
const pontoDoRaio = (lado, angulo, distancia) => [lado * Math.cos(angulo) * distancia, Math.sin(angulo) * distancia, -0.28 * distancia * distancia];
const criarRaio = (lado, [angulo, tamanho]) => () => criarTuboPorCaminho([
  [0, 0, 0, 0.05], [...pontoDoRaio(lado, angulo, tamanho * 0.55), 0.04], [...pontoDoRaio(lado, angulo, tamanho), 0.015],
], { lados: 4, lado: [0, 0, 1] });
const criarPontosDaNadadeira = (lado) => {
  const pontos = [[0, -0.05, 0.01]];
  RAIOS_DA_NADADEIRA.forEach(([angulo, tamanho], i) => {
    pontos.push(pontoDoRaio(lado, angulo, tamanho * 0.86));
    const proximo = RAIOS_DA_NADADEIRA[i + 1];
    if (proximo) pontos.push(pontoDoRaio(lado, (angulo + proximo[0]) / 2, tamanho * 0.62));
  });
  pontos.push([0, 0.08, 0.01]);
  return pontos;
};
// Rabo em leque, na vertical (em relação à junta do rabo)
const PONTOS_DO_LEQUE_DO_RABO = [[0, 0.7, -0.8], [0, 0.98, -1.2], [0.02, 1.08, -1.36], [0, 0.86, -1.34], [0.02, 0.76, -1.5], [0, 0.6, -1.36], [0.02, 0.44, -1.5], [0, 0.34, -1.32], [0.02, 0.12, -1.34], [0, 0.24, -1.16], [0, 0.5, -0.8]];
const criarRaioDoRabo = (y, z) => () => criarTuboPorCaminho([[0, 0.6, -0.8, 0.045], [0, y, z, 0.02]], { lados: 4 });

// ----- Grotesco (versão 1.0.46) -----
const medirCorpo = criarMedidorDeitado(PERFIL);
const medirCabeca = criarMedidorDeitado([[0.62, 0.46, 0.52, 0.74], [0.84, 0.47, 0.52, 0.76], [1.06, 0.41, 0.43, 0.76], [1.26, 0.3, 0.29, 0.72], [1.4, 0.15, 0.14, 0.68]]);
const ESPINHOS_QUEBRADOS = [2, 5, 6]; // de 0 (na cabeça) a 8: sobra um toco
// A boca rasgou até as bochechas: [ângulo a partir do alto, z, grossura], do canto da boca para trás e para cima
const RASGO_DA_BOCHECHA = [[1.98, 0.88, 0.05], [1.9, 0.76, 0.075], [1.74, 0.62, 0.075], [1.55, 0.5, 0.055], [1.4, 0.4, 0.015]];
const DENTES_DO_RASGO = [[1.94, 0.82, 0.17], [1.86, 0.71, 0.2], [1.74, 0.62, 0.15], [1.62, 0.54, 0.17], [1.5, 0.46, 0.1]]; // [ângulo, z, tamanho do dente em ângulo]

function adicionarGrotescoDoPeixeLeao(corpo, mandibula, opcoes) {
  for (const lado of [-1, 1]) {
    const espelhar = (lista) => lista.map(([angulo, ...resto]) => [lado * angulo, ...resto]);
    adicionarTubo(corpo, 'peixeLeao-rasgo-' + lado, COR_DA_CARNE, opcoes, seguirPele(medirCorpo, espelhar(RASGO_DA_BOCHECHA), 1.0), { contorno: 0.022 });
    // Dentes atravessados no rasgo: um de cima, um de baixo
    adicionarPresas(corpo, 'peixeLeao-rasgo-' + lado, COR_DOS_DENTES, opcoes, DENTES_DO_RASGO.map(([angulo, z, tamanho], i) => {
      const sentido = i % 2 ? 1 : -1;
      return [medirCorpo(lado * (angulo + sentido * tamanho * 0.7), z, 1.08).lugar, medirCorpo(lado * (angulo - sentido * tamanho * 0.6), z + 0.03, 1.17).lugar, 0.03];
    }));
    adicionarTubo(corpo, 'peixeLeao-gengivaDeCima-' + lado, COR_DA_GENGIVA, opcoes, [0.84, 0.98, 1.12, 1.26, 1.38].map((z, i) => [lado * larguraDeCima(z), ALTURA_DA_BOCA + 0.012, z, [0.03, 0.05, 0.036, 0.05, 0.03][i]]));
    adicionarTubo(mandibula, 'peixeLeao-gengivaDeBaixo-' + lado, COR_DA_GENGIVA, opcoes, [0.12, 0.28, 0.44, 0.6, 0.76].map((z, i) => [lado * larguraDeBaixo(z), 0.005, z, [0.03, 0.036, 0.052, 0.036, 0.04][i]]));
    // Costelas: a pele murchou por cima delas
    [-0.42, -0.24, -0.04, 0.14].forEach((z, i) => adicionarTubo(corpo, 'peixeLeao-costela-' + lado + '-' + i, COR_DO_CORPO, opcoes,
      seguirPele(medirCorpo, espelhar([[1.0, z + 0.06, 0.012], [1.35, z, 0.042], [1.8, z - 0.02, 0.046], [2.2, z + 0.03, 0.012]]), 1.02)));
  }
  adicionarPresas(mandibula, 'peixeLeao-deBaixo', COR_DOS_DENTES, opcoes, [
    [[-0.2, 0, 0.72], [-0.3, 0.42, 0.8], 0.046, -0.05], [[0.27, 0, 0.6], [0.4, 0.36, 0.62], 0.042, 0.05], [[0.06, 0, 0.84], [0.1, 0.24, 0.96], 0.034, 0.02], [[-0.4, 0, 0.3], [-0.5, 0.24, 0.3], 0.034, -0.03],
  ]);
  // Bolsas de veneno inchadas: no pé dos espinhos, na bochecha e no papo
  adicionarPelancas(corpo, 'peixeLeao', COR_DAS_BOLSAS, opcoes, [
    ...[[0.5, 0.42, 0.13], [-0.45, 0.24, 0.17], [0.55, 0.06, 0.15], [-0.6, -0.1, 0.12], [-0.35, -0.3, 0.13], [0.45, -0.28, 0.12], [-0.72, 0.42, 0.09]].map(([angulo, z, tamanho]) => {
      const { lugar, direcao } = medirCorpo(angulo, z);
      return [lugar, direcao, tamanho];
    }),
  ], 0.1, 0x1c0830);
  adicionarPelancas(mandibula, 'peixeLeao-papo', COR_DAS_BOLSAS, opcoes, [[[0.16, -0.24, 0.12], [0.4, -1, 0.1], [0.19, 0.17, 0.2]], [[-0.17, -0.24, 0.2], [-0.5, -1, 0.1], [0.15, 0.13, 0.16]], [[0.02, -0.22, 0.42], [0, -1, 0.3], [0.12, 0.1, 0.12]]], 0.1, 0x1c0830);
  adicionarBaba(corpo, 'peixeLeao', opcoes, [[0.36, 0.55, 1.14, 0.42, 0.024], [-0.24, 0.55, 1.36, 0.3, 0.02], [-0.46, 0.55, 0.9, 0.24, 0.018]]);
  adicionarVerrugas(corpo, COR_DAS_CICATRIZES, opcoes, colocarPelaPele(medirCabeca, [[0.2, 1.12, 0.05], [-0.3, 1.0, 0.065], [-0.1, 1.28, 0.04], [0.45, 0.94, 0.04], [-0.75, 1.24, 0.04], [0.9, 1.28, 0.045], [0.05, 0.86, 0.045]]));
  adicionarCracas(corpo, opcoes, [...colocarPelaPele(medirCorpo, [[-1.05, 0.1, 0.075], [-1.2, -0.02, 0.055], [-0.9, -0.06, 0.05], [1.0, -0.4, 0.06]]), ...colocarPelaPele(medirCabeca, [[-0.55, 0.8, 0.07], [-0.75, 0.7, 0.05]])]);
}
// Espinho quebrado: um toco com a ponta lascada
const criarToco = (tamanho) => () => criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(5, 0.06, 0.06) }, { y: tamanho * 0.34, pontos: anelRedondo(5, 0.052, 0.052) }, { y: tamanho * 0.4, pontos: anelRedondo(5, 0.03, 0.05).map(([x, z]) => [x + 0.02, z]) }, { y: tamanho * 0.5, pontos: [[0.05, 0.01]] },
]);

export function criarModeloDoPeixeLeao(opcoes = {}) {
  const modelo = new THREE.Group();
  const partes = montarPeixe(opcoes);
  modelo.add(partes.corpo);
  posarPeixeLeao(partes, POSE_ZERADA_DO_PEIXE_LEAO, 0);
  return { modelo, partes };
}

// O corpo e a cabeça têm o dobro de lados (redondos); espinhos e raios, muitos e finos, não precisam
function montarPeixe(opcoes) {
  const pele = obterMaterial(COR_DO_CORPO, opcoes);
  const listra = obterMaterial(COR_DAS_LISTRAS, opcoes);
  const membrana = obterMaterial(COR_DA_MEMBRANA, opcoes);
  const osso = obterMaterial(COR_DOS_ESPINHOS, opcoes);
  const ponta = obterMaterial(COR_DA_PONTA, opcoes);
  const vermelho = obterMaterial(COR_DA_BOCA, opcoes);
  const dentes = obterMaterial(COR_DOS_DENTES, opcoes);
  const cicatriz = obterMaterial(COR_DAS_CICATRIZES, opcoes);
  const corpo = criarJunta(0, 0, 0);
  corpo.scale.setScalar(TAMANHO);

  // Tronco e cabeça (uma peça só: peixe não tem pescoço)
  montarComMaisLados(() => adicionarPecaComContorno(corpo, 'peixeLeao-tronco', criarTronco, pele, opcoes, CONTORNO_DO_CORPO));
  montarComMaisLados(() => LISTRAS_DO_TRONCO.forEach(([z, largura], i) => adicionarPecaComContorno(corpo, 'peixeLeao-listra-' + i, criarListra(z, largura, 0), listra, opcoes, 0)));
  montarComMaisLados(() => adicionarPecaComContorno(corpo, 'peixeLeao-cranio', criarCranio, pele, opcoes, CONTORNO_DO_CORPO));
  adicionarFolhaComContorno(corpo, 'peixeLeao-ceuDaBoca', PONTOS_DO_CEU_DA_BOCA, vermelho, opcoes, 1.0, [0, 0.004, 0]);
  DENTES_DE_CIMA.forEach((dente, i) => adicionarFolhaComContorno(corpo, 'peixeLeao-denteDeCima-' + i, criarPontosDoDente(dente, true), dentes, opcoes, 1.3, [-dente[0] * 0.008, 0, 0]));
  const [olhoX, olhoY, olhoZ] = LUGAR_DO_OLHO;
  for (const lado of [-1, 1]) {
    const primeiraDoOlho = corpo.children.length;
    adicionarPecaComContorno(corpo, 'peixeLeao-olho', criarOlho, obterMaterial(COR_DOS_OLHOS, opcoes, { brilho: 0x6a3000 }), opcoes, CONTORNO_DOS_DETALHES, lado * olhoX, olhoY, olhoZ);
    adicionarFolhaComContorno(corpo, 'peixeLeao-pupila-' + lado, criarPontosDaPupila(lado), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
    adicionarPecaComContorno(corpo, 'peixeLeao-sobrancelha-' + lado, criarSobrancelha(lado), membrana, opcoes, CONTORNO_DOS_DETALHES);
    mudarTamanhoEmVolta(corpo, primeiraDoOlho, [lado * olhoX, olhoY, olhoZ], lado < 0 ? 1.5 : 0.85); // um olho maior (1.0.46)
    adicionarFolhaComContorno(corpo, 'peixeLeao-chifre-' + lado, criarPontosDoChifre(lado), membrana, opcoes, 1.0);
    // Listras da cara: riscos descendo do olho
    [[0.0, 0.05], [0.16, 0.04]].forEach(([recuo, grossura], i) => adicionarPecaComContorno(corpo, 'peixeLeao-risco-' + lado + '-' + i, () => criarTuboPorCaminho([
      [lado * (0.4 + recuo * 0.3), 0.86, 1.0 - recuo, 0.02], [lado * (0.445 + recuo * 0.12), 0.72, 0.96 - recuo, grossura], [lado * (0.43 + recuo * 0.2), 0.6, 0.92 - recuo, 0.02],
    ], { lados: 4, lado: [0, 0, 1] }), listra, opcoes, 0));
  }
  CICATRIZES.forEach((pontos, i) => adicionarFolhaComContorno(corpo, 'peixeLeao-cicatriz-' + i, pontos, cicatriz, opcoes, 1.0, [0, 0, 0]));
  // Arpão velho quebrado, fincado no lombo, com um resto de corda
  adicionarPecaComContorno(corpo, 'peixeLeao-arpao', () => criarTuboPorCaminho([[0.3, 1.1, -0.05, 0.035], [0.62, 1.62, -0.3, 0.035]], { lados: 5 }), obterMaterial(COR_DA_MADEIRA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarPecaComContorno(corpo, 'peixeLeao-ferro', () => criarTuboPorCaminho([[0.24, 1.0, 0, 0.06], [0.34, 1.17, -0.08, 0.055]], { lados: 5 }), obterMaterial(COR_DO_FERRO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarPecaComContorno(corpo, 'peixeLeao-corda', () => criarTuboPorCaminho([[0.5, 1.42, -0.2, 0.025], [0.68, 1.16, -0.22, 0.02], [0.66, 0.8, -0.3, 0.018]], { lados: 4 }), obterMaterial(COR_DA_REDE, opcoes), opcoes, 0);

  // Mandíbula
  const mandibula = criarJunta(0, ALTURA_DA_BOCA, Z_DA_MANDIBULA);
  montarComMaisLados(() => adicionarPecaComContorno(mandibula, 'peixeLeao-mandibula', criarMandibula, pele, opcoes, CONTORNO_DO_CORPO));
  adicionarFolhaComContorno(mandibula, 'peixeLeao-chaoDaBoca', PONTOS_DO_CHAO_DA_BOCA, vermelho, opcoes, 1.0, [0, -0.004, 0]);
  DENTES_DE_BAIXO.forEach((dente, i) => adicionarFolhaComContorno(mandibula, 'peixeLeao-denteDeBaixo-' + i, criarPontosDoDente(dente, false), dentes, opcoes, 1.3, [-dente[0] * 0.008, 0, 0]));
  BARBAS.forEach(([x, z, tamanho], i) => adicionarFolhaComContorno(mandibula, 'peixeLeao-barba-' + i, [[x - 0.05, -0.14, z], [x + 0.05, -0.14, z], [x + 0.02, -0.16 - tamanho, z + 0.05]], membrana, opcoes, 1.0));
  adicionarGrotescoDoPeixeLeao(corpo, mandibula, opcoes);
  juntarPecasParadas(mandibula);
  corpo.add(mandibula);

  // Rabo
  const rabo = criarJunta(0, 0, Z_DO_RABO);
  montarComMaisLados(() => adicionarPecaComContorno(rabo, 'peixeLeao-rabo', criarRabo, pele, opcoes, CONTORNO_DO_CORPO));
  montarComMaisLados(() => LISTRAS_DO_RABO.forEach(([z, largura], i) => adicionarPecaComContorno(rabo, 'peixeLeao-listraDoRabo-' + i, criarListra(z, largura, Z_DO_RABO), listra, opcoes, 0)));
  adicionarFolhaComContorno(rabo, 'peixeLeao-lequeDoRabo', PONTOS_DO_LEQUE_DO_RABO, membrana, opcoes, 1.0);
  [[1.06, -1.36], [0.76, -1.48], [0.44, -1.48], [0.14, -1.33]].forEach(([y, z], i) => adicionarPecaComContorno(rabo, 'peixeLeao-raioDoRabo-' + i, criarRaioDoRabo(y, z), osso, opcoes, CONTORNO_DOS_DETALHES));
  // Trapo de rede enrolado no rabo
  [[-0.12, 0.05], [-0.26, -0.06], [-0.4, 0.04]].forEach(([z, torto], i) => adicionarPecaComContorno(rabo, 'peixeLeao-rede-' + i, () => {
    const [largura, altura, meio] = medirPerfil(z + Z_DO_RABO);
    return criarTuboPorCaminho([0.2, 0.9, 1.6, 2.4, 3.1].map((angulo, k) => [Math.sin(angulo) * largura * 1.08, meio + Math.cos(angulo) * altura * 1.08, z + (k % 2 ? torto : -torto), 0.022]), { lados: 3, lado: [0, 0, 1] });
  }, obterMaterial(COR_DA_REDE, opcoes), opcoes, 0));
  juntarPecasParadas(rabo);
  corpo.add(rabo);

  // Espinhos das costas: cada um tem a junta dele (o leque abre e fecha)
  const espinhos = [];
  for (let i = 0; i < QUANTIDADE_DE_ESPINHOS; i++) {
    const z = THREE.MathUtils.lerp(0.62, -0.5, i / (QUANTIDADE_DE_ESPINHOS - 1));
    const [, altura, meio] = medirPerfil(z);
    const tamanho = medirTamanhoDoEspinho(i);
    const espinho = criarJunta(0, meio + altura - 0.04, z);
    if (ESPINHOS_QUEBRADOS.includes(i)) {
      adicionarPecaComContorno(espinho, 'peixeLeao-toco-' + i, criarToco(tamanho), osso, opcoes, CONTORNO_DOS_DETALHES);
      adicionarFolhaComContorno(espinho, 'peixeLeao-membranaRasgada-' + i, criarPontosDaMembrana(tamanho * 0.42), membrana, opcoes, 1.0);
      juntarPecasParadas(espinho);
      corpo.add(espinho);
      espinhos.push(espinho);
      continue;
    }
    adicionarPecaComContorno(espinho, 'peixeLeao-haste-' + i, criarHaste(tamanho), osso, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(espinho, 'peixeLeao-ponta-' + i, criarPonta(tamanho), ponta, opcoes, CONTORNO_DOS_DETALHES);
    adicionarPecaComContorno(espinho, 'peixeLeao-anel-' + i, criarAnelDaHaste(tamanho, 0.42), ponta, opcoes, 0); // a cor da ponta: as duas viram uma peça só
    adicionarFolhaComContorno(espinho, 'peixeLeao-membrana-' + i, criarPontosDaMembrana(tamanho), membrana, opcoes, 1.0);
    juntarPecasParadas(espinho);
    corpo.add(espinho);
    espinhos.push(espinho);
  }

  // Nadadeiras dos lados (as "patas")
  const nadadeiras = [-1, 1].map((lado) => {
    const nadadeira = criarJunta(lado * 0.42, 0.62, 0.36);
    RAIOS_DA_NADADEIRA.forEach((raio, i) => adicionarPecaComContorno(nadadeira, 'peixeLeao-raio-' + lado + '-' + i, criarRaio(lado, raio), i % 2 ? listra : osso, opcoes, CONTORNO_DOS_DETALHES));
    adicionarFolhaComContorno(nadadeira, 'peixeLeao-nadadeira-' + lado, criarPontosDaNadadeira(lado), membrana, opcoes, 1.0);
    juntarPecasParadas(nadadeira);
    corpo.add(nadadeira);
    return nadadeira;
  });
  juntarPecasParadas(corpo, [mandibula, rabo, ...espinhos, ...nadadeiras]);
  return { corpo, mandibula, rabo, espinhos, nadadeiras };
}

// ---------- Pose ----------
// passo/corrida: arrastando-se; leque: 0 (espinhos deitados) a 1 (abertos como cauda de pavão);
// recuo: puxa o corpo para trás; achatado: rente ao chão, tudo dobrado; empinado: ergue a frente;
// emPe: os espinhos apontam para o alto; bochechas/boca: cuspindo; mais as da base (chefes.js).
export const POSE_ZERADA_DO_PEIXE_LEAO = {
  passo: 0, corrida: 0, leque: 0, recuo: 0, achatado: 0, empinado: 0, emPe: 0, boca: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
};

export function posarPeixeLeao(partes, pose, tempo = 0) {
  const { corpo, mandibula, rabo, espinhos, nadadeiras } = partes;
  const { lerp } = THREE.MathUtils;
  const respiro = Math.sin(tempo * 2.4);
  const tremida = Math.sin(tempo * 58) * 0.03 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 28) * 0.05 * pose.riso;
  const remada = Math.sin(pose.passo) * pose.corrida;
  const leque = Math.min(1, Math.max(pose.leque, pose.furia, pose.provocacao * (0.7 + 0.3 * Math.sin(tempo * 3))));

  corpo.position.y = 0.02 + respiro * 0.015 - pose.achatado * 0.1 + pose.empinado * 0.12 + Math.abs(remada) * 0.05 + risada;
  corpo.position.z = -pose.recuo * 0.45;
  corpo.rotation.set(
    -pose.empinado * 0.42 - pose.furia * 0.3 - pose.provocacao * 0.12 - pose.recuo * 0.12 + pose.achatado * 0.06 + tremida,
    remada * 0.14 + Math.sin(tempo * 13) * 0.35 * pose.tonta,
    remada * 0.07 + tremida,
  );
  rabo.rotation.set(pose.empinado * 0.3 + pose.furia * 0.2, -remada * 0.55 + Math.sin(tempo * 2.1) * 0.12 + Math.sin(tempo * 20) * 0.3 * pose.achatado + Math.sin(tempo * 15) * 0.5 * pose.tonta, 0);

  const abertura = Math.max(pose.boca, pose.furia, pose.riso * (0.45 + 0.25 * Math.sin(tempo * 28)), pose.tonta * 0.7);
  mandibula.rotation.x = 0.06 + 0.03 * respiro + abertura * 0.62;

  espinhos.forEach((espinho, i) => {
    const lado = (i / (QUANTIDADE_DE_ESPINHOS - 1)) * 2 - 1; // -1 a 1
    const deitado = -0.62 - i * 0.06 + Math.sin(tempo * 2.4 - i * 0.6) * 0.04;
    const balanco = Math.sin(tempo * 30 + i) * 0.03 * Math.max(pose.tremor, leque * 0.4);
    let paraTras = lerp(deitado, -0.18, leque);
    paraTras = lerp(paraTras, 0.05 - i * 0.02, pose.emPe);
    paraTras = lerp(paraTras, -1.35, pose.achatado);
    espinho.rotation.set(paraTras + balanco, 0, lado * 1.3 * leque * (1 - pose.emPe * 0.75) + balanco);
  });

  nadadeiras.forEach((nadadeira, i) => {
    const lado = i === 0 ? -1 : 1;
    const passada = Math.sin(pose.passo + (i ? Math.PI : 0)) * pose.corrida;
    const dobrada = Math.max(pose.achatado, pose.tonta * 0.4);
    const erguida = leque * 0.32 + pose.empinado * 0.25;
    nadadeira.rotation.set(0, lado * (0.15 + dobrada * 1.0 - pose.recuo * 0.3) + passada * 0.45 * -lado, lado * (erguida + Math.max(0, passada) * 0.3 + 0.04 * respiro) + Math.sin(tempo * 18) * 0.3 * pose.tonta);
  });
}

// ---------- Manchas de veneno e chuva de espinhos ----------

function criarExtrasDoPeixeLeao(cena, opcoes) {
  const circulo = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  // A borda da mancha é ondulada
  const pontos = circulo.attributes.position;
  for (let i = 1; i < pontos.count; i++) {
    const angulo = Math.atan2(pontos.getZ(i), pontos.getX(i));
    const borda = 1 + 0.09 * Math.sin(angulo * 5);
    pontos.setX(i, pontos.getX(i) * borda);
    pontos.setZ(i, pontos.getZ(i) * borda);
  }
  const criarBolota = () => criarPecaPorAneis([
    { y: -0.24, pontos: [[0, 0]] }, { y: -0.1, pontos: anelRedondo(6, 0.22, 0.22) }, { y: 0.1, pontos: anelRedondo(6, 0.22, 0.22) }, { y: 0.24, pontos: [[0, 0]] },
  ]);
  const manchas = [];
  for (let i = 0; i < QUANTIDADE_DE_MANCHAS; i++) {
    const grupo = new THREE.Group();
    const borda = new THREE.Mesh(circulo, criarMaterialDeMancha(COR_DA_BORDA_DO_VENENO, 0.8));
    const meio = new THREE.Mesh(circulo, criarMaterialDeMancha(COR_DO_VENENO, 0.85));
    borda.position.y = 0.075;
    meio.position.y = 0.085;
    meio.scale.setScalar(0.82);
    borda.renderOrder = 1;
    meio.renderOrder = 2;
    grupo.add(borda, meio);
    grupo.visible = false;
    cena.add(grupo);
    const bolota = new THREE.Group();
    adicionarPecaComContorno(bolota, 'peixeLeao-bolota', criarBolota, obterMaterial(COR_DO_VENENO, opcoes, { brilho: 0x3a0a60 }), opcoes, CONTORNO_DO_CORPO);
    bolota.visible = false;
    cena.add(bolota);
    manchas.push({ grupo, borda, meio, bolota, ativa: false, tempo: 0, x: 0, z: 0, deX: 0, deZ: 0 });
  }
  const criarEspinhoCaindo = () => criarPecaPorAneis([
    { y: 0, pontos: [[0, 0]], luz: 1.4 }, { y: 0.5, pontos: anelRedondo(5, 0.13, 0.13), luz: 1.1 }, { y: 0.95, pontos: anelRedondo(5, 0.17, 0.17), luz: 0.9 }, { y: 1.15, pontos: anelRedondo(5, 0.06, 0.06), luz: 0.7 },
  ]);
  const chuva = criarChuva(cena, opcoes, {
    quantidade: ESPINHOS_DA_CHUVA, nomeDaPeca: 'peixeLeao-espinhoCaindo', criarPeca: criarEspinhoCaindo, corDaPeca: 0xb04cff, brilho: 0x5a1a96,
    corDaSombra: COR_DA_BORDA_DO_VENENO, raio: RAIO_DA_GOTA, tempoCaindo: TEMPO_CAINDO, tempoFincada: TEMPO_FINCADO,
  });
  return { manchas, chuva, proximaMancha: 0 };
}

function esconderExtrasDoPeixeLeao(chefe) {
  for (const mancha of chefe.extras.manchas) {
    mancha.ativa = false;
    mancha.grupo.visible = false;
    mancha.bolota.visible = false;
  }
  chefe.extras.chuva.esconder();
}

function atualizarExtrasDoPeixeLeao(chefe, segundos) {
  const { extras, contexto } = chefe;
  const jogador = contexto.posicaoDoJogador;
  for (const mancha of extras.manchas) {
    if (!mancha.ativa) continue;
    mancha.tempo += segundos;
    const noChao = mancha.tempo - TEMPO_DO_VOO_DO_VENENO;
    if (noChao < 0) {
      // A bolota voando em arco; no chão, só a marca de onde ela cai
      const fracao = mancha.tempo / TEMPO_DO_VOO_DO_VENENO;
      mancha.bolota.position.set(
        mancha.deX + (mancha.x - mancha.deX) * fracao, 0.9 * (1 - fracao) + 0.2 + 7 * fracao * (1 - fracao), mancha.deZ + (mancha.z - mancha.deZ) * fracao,
      );
      mancha.grupo.scale.setScalar(RAIO_DO_VENENO);
      mancha.meio.visible = false;
      mancha.borda.material.opacity = 0.2 + 0.25 * fracao;
      continue;
    }
    if (mancha.bolota.visible) {
      mancha.bolota.visible = false;
      mancha.meio.visible = true;
      mancha.borda.material.opacity = 0.8;
      contexto.efeitos.poeira(mancha.x, 0.2, mancha.z, 0.6);
    }
    const fim = (DURACAO_DO_VENENO - noChao) / 0.5;
    if (fim <= 0) {
      mancha.ativa = false;
      mancha.grupo.visible = false;
      continue;
    }
    mancha.grupo.scale.setScalar(RAIO_DO_VENENO * Math.min(1, fim) * (1 + 0.04 * Math.sin(noChao * 6)));
    if (fim > 1 && !contexto.jogadorEstaNoAr() && Math.hypot(jogador.x - mancha.x, jogador.z - mancha.z) < RAIO_DO_VENENO * 0.9) contexto.ferirDeLeve(mancha.x, mancha.z);
  }
  extras.chuva.atualizar(contexto, segundos);
}

function cuspirVeneno(chefe, x, z) {
  const { extras } = chefe;
  const mancha = extras.manchas[extras.proximaMancha];
  extras.proximaMancha = (extras.proximaMancha + 1) % extras.manchas.length;
  Object.assign(mancha, { ativa: true, tempo: 0, x, z, deX: chefe.x + Math.sin(chefe.angulo) * 1.5, deZ: chefe.z + Math.cos(chefe.angulo) * 1.5 });
  mancha.grupo.position.set(x, 0, z);
  mancha.grupo.visible = true;
  mancha.bolota.visible = true;
}

// ---------- Estados de luta (máquina de estados) ----------

const criarEstadoRecuperando = (duracao) => ({
  nome: 'recuperando',
  atualizar(chefe) {
    if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
});
const ESTADO_RECUPERANDO = criarEstadoRecuperando(DESCANSO_DEPOIS_DO_ATAQUE);
// Tonto depois da investida, da espiral e do anel (versão 1.0.55)
const ESTADO_TONTO = criarEstadoTonto({ lerProximo: () => ESTADO_RONDANDO });
const ESTADO_TONTO_DA_BATIDA = criarEstadoTonto({ duracao: TEMPO_TONTO_DA_BATIDA, lerProximo: () => ESTADO_RONDANDO });

function arrastar(chefe, segundos, ritmo) {
  chefe.poseAlvo.corrida = 1;
  chefe.pose.passo += segundos * ritmo;
  chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
}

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
    arrastar(chefe, segundos, 9);
    chefe.poseAlvo.passo = chefe.pose.passo;
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe, distancia));
  },
};

// Escolhe o próximo ataque, sem repetir o anterior
function escolherAtaque(chefe, distancia) {
  // O golpe que o deixa tonto é com o corpo (versão 1.0.60)
  if (chefe.precisaDeGolpeFisico) {
    chefe.ultimoAtaque = ESTADO_AVISO_DA_INVESTIDA;
    return chefe.ultimoAtaque;
  }
  if (ehHoraDoGolpeFinal(chefe)) {
    chefe.ultimoAtaque = ESTADO_JAULA;
    return ESTADO_JAULA;
  }
  if (chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
    chefe.ultimoAtaque = ESTADO_ANEL;
    return ESTADO_ANEL;
  }
  let opcoes = [ESTADO_AVISO_DO_LEQUE, ESTADO_AVISO_DO_LEQUE, ESTADO_AVISO_DA_RODA, ESTADO_AVISO_DO_VENENO];
  if (distancia > 2.5) opcoes.push(ESTADO_AVISO_DA_INVESTIDA);
  if (chefe.fase >= 2 && Math.random() < CHANCE_DO_ATAQUE_DA_FASE_2) opcoes = [ESTADO_AVISO_DA_CHUVA, ESTADO_AVISO_DA_ESPIRAL];
  opcoes = opcoes.filter((estado) => estado !== chefe.ultimoAtaque);
  chefe.ultimoAtaque = opcoes[Math.floor(Math.random() * opcoes.length)];
  return chefe.ultimoAtaque;
}

// Aviso genérico: mira o jogador e faz a pose até a hora
const criarEstadoDeAviso = (nome, duracao, lerProximo, posar, mira = true) => ({
  nome,
  atualizar(chefe, segundos) {
    if (mira) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    posar(chefe.poseAlvo);
    if (chefe.tempoNoEstado > duracao * 0.5) chefe.poseAlvo.tremor = 1;
    if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, lerProximo());
  },
});

// Leque: abre os espinhos como um pavão...
const ESTADO_AVISO_DO_LEQUE = criarEstadoDeAviso('avisoDoLeque', AVISO_DO_LEQUE, () => ESTADO_LEQUE, (pose) => {
  pose.leque = 1;
  pose.recuo = 1;
});
// ...e solta as rajadas: a segunda vem pelos vãos da primeira
const ESTADO_LEQUE = {
  nome: 'leque',
  entrar(chefe) {
    chefe.dados.rajadas = 0;
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const ehFase2 = chefe.fase >= 2;
    const total = ehFase2 ? RAJADAS_DO_LEQUE_DA_FASE_2 : RAJADAS_DO_LEQUE;
    const desdeATirada = chefe.tempoNoEstado - (dados.rajadas - 1) * TEMPO_ENTRE_RAJADAS;
    chefe.poseAlvo.leque = 1;
    chefe.poseAlvo.recuo = desdeATirada > 0.2 && dados.rajadas < total ? 1 : 0;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 0.4, segundos);
    if (dados.rajadas < total && chefe.tempoNoEstado >= dados.rajadas * TEMPO_ENTRE_RAJADAS) {
      const quantidade = (ehFase2 ? ESPINHOS_NO_LEQUE_DA_FASE_2 : ESPINHOS_NO_LEQUE) - (dados.rajadas % 2);
      dados.rajadas += 1;
      contexto.projeteis.soltarLeque('espinho', chefe.x + Math.sin(chefe.angulo) * 0.8, chefe.z + Math.cos(chefe.angulo) * 0.8, chefe.angulo, quantidade, (quantidade - 1) * VAO_DO_LEQUE, VELOCIDADE_DO_LEQUE);
      contexto.efeitos.espinhos();
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RAJADAS) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Roda: se encolhe rente ao chão...
const ESTADO_AVISO_DA_RODA = criarEstadoDeAviso('avisoDaRoda', AVISO_DA_RODA, () => ESTADO_RODA, (pose) => {
  pose.achatado = 0.8;
});
// ...e estoura para todos os lados; cada roda sai girada, pelos vãos da anterior
const ESTADO_RODA = {
  nome: 'roda',
  entrar(chefe) {
    chefe.dados.rodas = 0;
  },
  atualizar(chefe) {
    const { dados, contexto } = chefe;
    const total = chefe.fase >= 2 ? RODAS_DA_FASE_2 : RODAS;
    chefe.poseAlvo.emPe = 1;
    chefe.poseAlvo.leque = 1;
    if (dados.rodas < total && chefe.tempoNoEstado >= dados.rodas * TEMPO_ENTRE_RODAS) {
      const giro = chefe.angulo + (dados.rodas % 2) * (Math.PI / ESPINHOS_NA_RODA);
      dados.rodas += 1;
      contexto.projeteis.soltarRoda('espinho', chefe.x, chefe.z, ESPINHOS_NA_RODA, VELOCIDADE_DA_RODA, giro, 0.7);
      contexto.efeitos.espinhos();
      contexto.efeitos.tremer(0.08);
    }
    if (chefe.tempoNoEstado >= total * TEMPO_ENTRE_RODAS) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Veneno: ergue a frente com a boca cheia...
const ESTADO_AVISO_DO_VENENO = criarEstadoDeAviso('avisoDoVeneno', AVISO_DO_VENENO, () => ESTADO_VENENO, (pose) => {
  pose.empinado = 1;
});
// ...e cospe: uma bolota no jogador, as outras em volta
const ESTADO_VENENO = {
  nome: 'veneno',
  atualizar(chefe) {
    chefe.poseAlvo.boca = 1;
    chefe.poseAlvo.recuo = -0.4;
    if (!chefe.dados.cuspiu) {
      chefe.dados.cuspiu = true;
      const { posicaoDoJogador, efeitos } = chefe.contexto;
      cuspirVeneno(chefe, posicaoDoJogador.x, posicaoDoJogador.z);
      for (let i = 1; i < BOLOTAS_DE_VENENO; i++) {
        const { x, z } = sortearPontoPertoDoJogador(chefe, ESPALHAR_DO_VENENO);
        cuspirVeneno(chefe, x, z);
      }
      efeitos.cuspe();
    }
    if (chefe.tempoNoEstado >= 0.5) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// Investida: achata, dobra as nadadeiras e balança o rabo (a direção trava no fim do aviso)...
const ESTADO_AVISO_DA_INVESTIDA = criarEstadoDeAviso('avisoDaInvestida', AVISO_DA_INVESTIDA, () => ESTADO_INVESTIDA, (pose) => {
  pose.achatado = 1;
  pose.recuo = 1;
  pose.boca = 0.5;
});
// ...e desliza em linha reta. Coral quebra e ele continua; coqueiro, beira ou fim do tempo: freia
const ESTADO_INVESTIDA = {
  nome: 'investida',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, { direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false, tempoAteAPoeira: 0, tempoAteOEspinho: 0 });
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const { efeitos, projeteis } = contexto;
    chefe.poseAlvo.achatado = 1;
    chefe.poseAlvo.boca = 0.8;
    arrastar(chefe, segundos, 24);
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DA_INVESTIDA * segundos);
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.08;
      efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    dados.tempoAteOEspinho -= segundos;
    if (chefe.fase >= 2 && dados.tempoAteOEspinho <= 0) {
      dados.tempoAteOEspinho = TEMPO_ENTRE_ESPINHOS_NA_INVESTIDA;
      for (const lado of [-1, 1]) projeteis.soltar('espinho', chefe.x, chefe.z, chefe.angulo + lado * (Math.PI / 2), VELOCIDADE_DOS_ESPINHOS_DA_INVESTIDA);
    }
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.55) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DA_INVESTIDA);
    }
    if (passo.bateuEmSolido) {
      efeitos.soco();
      const quebrou = contexto.baterEmSolido(passo.solido, dados.direcaoX, dados.direcaoZ);
      efeitos.tremer(quebrou ? 0.15 : 0.3);
      if (!quebrou) {
        mudarDeEstadoDoChefe(chefe, ESTADO_TONTO_DA_BATIDA);
        return;
      }
    }
    if (passo.bateuNaBeira || chefe.tempoNoEstado >= DURACAO_MAXIMA_DA_INVESTIDA) mudarDeEstadoDoChefe(chefe, ESTADO_TONTO);
  },
};

// Chuva (fase 2): todos os espinhos apontam para o alto...
const ESTADO_AVISO_DA_CHUVA = criarEstadoDeAviso('avisoDaChuva', AVISO_DA_CHUVA, () => ESTADO_CHUVA, (pose) => {
  pose.emPe = 1;
  pose.achatado = 0.25;
});
// ...e somem no céu: cada sombra no chão é um que vai cair. Metade mira onde o jogador está
const ESTADO_CHUVA = {
  nome: 'chuva',
  entrar(chefe) {
    chefe.dados.soltas = 0;
  },
  atualizar(chefe) {
    const { dados, extras, contexto } = chefe;
    chefe.poseAlvo.emPe = 1;
    chefe.poseAlvo.empinado = 0.4;
    chefe.poseAlvo.riso = 1;
    while (dados.soltas < ESPINHOS_DA_CHUVA && chefe.tempoNoEstado >= dados.soltas * TEMPO_ENTRE_GOTAS) {
      const { x, z } = sortearPontoPertoDoJogador(chefe, dados.soltas % 2 ? ESPALHAR_DA_CHUVA : 0.2);
      extras.chuva.soltar(dados.soltas, x, z);
      if (dados.soltas % 3 === 0) contexto.efeitos.espinhos();
      dados.soltas += 1;
    }
    if (chefe.tempoNoEstado >= ESPINHOS_DA_CHUVA * TEMPO_ENTRE_GOTAS + 0.5) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};

// Espiral (fase 2): empina e treme com o leque aberto...
const ESTADO_AVISO_DA_ESPIRAL = criarEstadoDeAviso('avisoDaEspiral', AVISO_DA_ESPIRAL, () => ESTADO_ESPIRAL, (pose) => {
  pose.empinado = 0.8;
  pose.leque = 1;
  pose.boca = 0.7;
});
// ...e gira no lugar: 3 braços de espinhos em caracol
const ESTADO_ESPIRAL = {
  nome: 'espiral',
  entrar(chefe) {
    Object.assign(chefe.dados, { tiros: 0, lado: Math.random() < 0.5 ? -1 : 1, giro: chefe.angulo + Math.PI / BRACOS_DA_ESPIRAL });
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    chefe.poseAlvo.leque = 1;
    chefe.poseAlvo.boca = 0.4;
    chefe.angulo += dados.lado * segundos * (GIRO_POR_TIRO_DA_ESPIRAL / TEMPO_ENTRE_TIROS_DA_ESPIRAL);
    arrastar(chefe, segundos, 14);
    if (chefe.tempoNoEstado >= dados.tiros * TEMPO_ENTRE_TIROS_DA_ESPIRAL) {
      contexto.projeteis.soltarRoda('espinho', chefe.x, chefe.z, BRACOS_DA_ESPIRAL, VELOCIDADE_DA_ESPIRAL, dados.giro + dados.lado * dados.tiros * GIRO_POR_TIRO_DA_ESPIRAL, 0.7);
      if (dados.tiros % 3 === 0) contexto.efeitos.espinhos();
      dados.tiros += 1;
    }
    if (chefe.tempoNoEstado >= DURACAO_DA_ESPIRAL) mudarDeEstadoDoChefe(chefe, ESTADO_TONTO);
  },
};

// Anel que fecha (fase 2, versão 1.0.50): sai pelo buraco do círculo
const ESTADO_ANEL = criarAnelQueFecha({
  posarAviso: { leque: 1, achatado: 0.8 }, posar: { leque: 1, emPe: 1, boca: 0.4 }, lerProximo: () => ESTADO_TONTO,
});

// Jaula de espinhos (fase 3, versão 1.0.57): fileiras que cruzam a ilha
const ESTADO_JAULA = criarJaulaDeEspinhos({
  posarAviso: { emPe: 1, achatado: 0.7 }, posar: { emPe: 1, leque: 1, riso: 1 }, lerProximo: () => ESTADO_TONTO,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DO_PEIXE_LEAO = {
  nome: 'PEIXE-LEÃO',
  ehMasculino: true, // "ELE FICOU FURIOSO!", "DERROTADO!"
  criarModelo: criarModeloDoPeixeLeao,
  posar: posarPeixeLeao,
  criarExtras: criarExtrasDoPeixeLeao,
  atualizarExtras: atualizarExtrasDoPeixeLeao,
  esconderExtras: esconderExtrasDoPeixeLeao,
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.7,
  alturaAMaisDoAlvo: 1.0,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  estadoTonto: ESTADO_TONTO,
  cara: {
    junta: (partes) => partes.corpo, giro: 0.7, boca: [0, 0.6, 1.3], galo: { lugar: [-0.12, 1.24, 0.86], raio: 0.17 },
    olhos: [{ lugar: [-0.36, 0.95, 1.05], raio: 0.17 }, { lugar: [0.36, 0.95, 1.05], raio: 0.13 }],
  },
  poseZerada: POSE_ZERADA_DO_PEIXE_LEAO,
};

// Visualizador (index.html?visualizar=peixeLeao)
const poseDoVisualizador = { ...POSE_ZERADA_DO_PEIXE_LEAO };
export function posarPeixeLeaoNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DO_PEIXE_LEAO);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarPeixeLeao(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DO_PEIXE_LEAO_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Aviso: leque de espinhos', valores: { leque: 1, recuo: 1, tremor: 1 } },
  { nome: 'Aviso: roda', valores: { achatado: 0.8, tremor: 1 } },
  { nome: 'Roda', valores: { emPe: 1, leque: 1 } },
  { nome: 'Aviso: veneno', valores: { empinado: 1, tremor: 1 } },
  { nome: 'Cuspindo veneno', valores: { boca: 1, recuo: -0.4 } },
  { nome: 'Aviso: investida', valores: { achatado: 1, recuo: 1, boca: 0.5, tremor: 1 } },
  { nome: 'Investida', valores: { achatado: 1, boca: 0.8, corrida: 1 } },
  { nome: 'Aviso: chuva de espinhos', valores: { emPe: 1, achatado: 0.25, tremor: 1 } },
  { nome: 'Aviso: espiral', valores: { empinado: 0.8, leque: 1, boca: 0.7, tremor: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1 } },
  { nome: 'Sem vida', valores: { tonta: 1 } },
];
