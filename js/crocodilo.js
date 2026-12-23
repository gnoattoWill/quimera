// Crocodilo-marinho, chefe do Mangue (versão 1.0.48, etapa R12, parte 2; ROGUELITE.md 4.8).
// Bicho enorme e velho, cor de lodo. Grotesco (seção 4): três rasgos de hélice de barco nas costas,
// o focinho sem pele de um lado (os dentes aparecem até a raiz), cracas, verrugas e papo mole.
// Modelo segundo o MODELAGEM.md: corpo por anéis deitados, patas, dentes e rabo em tubos e anéis,
// contorno preto e toon de 2 tons. Olha para +z.
//
// A luta (os tiros são os de projeteis.js e somem quando ele leva um bicho):
// - EMBOSCADA: corre para uma poça e some na lama; numa poça (outra, às vezes) sobem bolhas e dois
//   olhos, e é dali que ele salta com a boca aberta. Na fase 2,
//   três seguidas.
// - RABADA: dá as costas, ergue o rabo e joga lama em leque, um para cada lado.
// - GIRO DA MORTE: rola em linha reta como um parafuso. Bateu num nó de raiz ou numa árvore: cai de
//   barriga para cima, tonto (dano em dobro). É a HORA DE BATER.
// - CHUVA DE LAMA (fase 2): urra para o alto e a lama cai onde há sombra.
// - REDEMOINHO DE LAMA (fase 3): gira no lugar (golpesDaFaseFinal.js).
import * as THREE from 'three';
import { criarCrocodiloNoJogo, vestirCrocodilo } from './chefesIlustrados/crocodiloNoJogo.js';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho, montarComMaisLados } from './geometriaFacetada.js';
import {
  adicionarBaba, adicionarCracas, adicionarPelancas, adicionarPresas, adicionarRemendo, adicionarTubo, adicionarVerrugas, colocarNaPele,
  colocarPelaPele, criarMedidorDeitado, mudarTamanhoEmVolta, seguirPele, COR_DA_CARNE, COR_DA_GENGIVA,
} from './detalhesGrotescos.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { criarChuva, sortearPontoPertoDoJogador } from './chuvaDoChefe.js';
import { criarGeiseresDeLama, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarRedemoinhoDeLama } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, andarComChefe, TEMPO_TONTO_DA_BATIDA } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.2;
const RAIO_DO_CORPO = 1.1; // metros
const VELOCIDADE_ANDANDO = 2.2; // m/s
const VELOCIDADE_DE_VIRAR = 3; // rad/s
const DISTANCIA_QUE_ELE_QUER_FICAR = 4.4; // metros
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.6; // segundos
const ESPERA_ENTRE_ATAQUES_MAXIMA = 1.1;
const DESCANSO_DEPOIS_DO_ATAQUE = 0.6;
// Emboscada
const VELOCIDADE_ATE_A_POCA = 5.5;
const VELOCIDADE_ATE_A_PROXIMA_POCA = 7.5; // fase 2, entre um salto e outro
const TEMPO_MAXIMO_ATE_A_POCA = 2.2; // segundos: se algo prende o caminho, desiste
const TEMPO_AFUNDANDO = 0.55;
const TEMPO_SUMIDO = 0.6;
const AVISO_DO_SALTO = 1.0; // bolhas e olhos
const AVISO_DO_PROXIMO_SALTO = 0.75; // fase 2
const TEMPO_COM_A_MIRA_PRESA = 0.25; // no fim do aviso ele já não corrige a direção
const EMBOSCADAS_NA_FASE_2 = 3;
const DISTANCIA_MINIMA_DA_POCA = 2.4; // metros do jogador: nunca salta debaixo dele
const DURACAO_DO_SALTO = 0.62;
const ALTURA_DO_SALTO = 1.5; // metros
const SALTO_MAIS_CURTO = 2.5; // metros
const SALTO_MAIS_LONGO = 6.5;
const PASSA_DO_JOGADOR = 0.7;
const FORCA_DO_SALTO = 0.9;
// Rabada
const AVISO_DA_RABADA = 0.85;
const RABADAS = 2;
const RABADAS_DA_FASE_2 = 3;
const TEMPO_DE_CADA_RABADA = 0.55;
const LAMAS_NO_LEQUE = [5, 4, 5]; // o leque par sai pelos vãos do ímpar
const VAO_DO_LEQUE = 0.38; // radianos
const VELOCIDADE_DA_LAMA = 4.2;
const DISTANCIA_DO_RABO = 2.5; // metros atrás do meio dele
const RAIO_DA_RABADA = 1.25;
const FORCA_DA_RABADA = 0.8;
// Giro da morte
const AVISO_DO_GIRO = 0.95;
const VELOCIDADE_DO_GIRO = 8.5;
const VOLTAS_POR_SEGUNDO = 2.2;
const DURACAO_MAXIMA_DO_GIRO = 1.5;
const FORCA_DO_GIRO = 0.9;
// Chuva de lama (fase 2)
const CHANCE_DA_CHUVA = 0.35;
const AVISO_DA_CHUVA = 0.9;
const GOTAS_DE_LAMA = 14;
const TEMPO_ENTRE_GOTAS = 0.13;
const TEMPO_DA_LAMA_CAINDO = 1.25;
const RAIO_DA_GOTA = 0.75; // metros
const ESPALHA_PERTO = 1.4; // metade das gotas mira o jogador
const ESPALHA_LONGE = 6.5;
// Levou um bicho
// Afundado na lama: 1 = sumiu; assim, só os olhos ficam de fora
const SO_OS_OLHOS_DE_FORA = 0.53;
const PROFUNDIDADE = 2.7; // metros
// ========================================

const COR_DO_CORPO = 0x66703a;
const COR_DA_BARRIGA = 0xc2b684;
const COR_DAS_ESCAMAS = 0x3f4826;
const COR_DA_BOCA = 0xa23444;
const COR_DOS_DENTES = 0xeee2b4;
const COR_DOS_OLHOS = 0xffcf2e;
const BRILHO_DOS_OLHOS = 0x5a3c00;
const COR_DA_PUPILA = 0x140c06;
const COR_DOS_CALOMBOS = 0x7e8a4c;
const COR_DAS_GARRAS = 0x2c2a20;
const COR_DA_LAMA = 0x5a4030;
const COR_DA_ONDA = 0xffe2a0;
const TAMANHO = 1.16;

// ---------- Modelo ----------

const criarPecaDeitada = (aneis, opcoes) => criarPecaPorAneis(aneis, opcoes).rotateX(Math.PI / 2);
const anelDe = ([z, largura, altura, meio], folga = 1) => ({ y: z, luz: 1, pontos: anelRedondo(8, largura * folga, altura * folga).map(([x, y]) => [x, y - meio]) });
// Tronco, de trás para a frente: [z, meia largura, meia altura, altura do meio]
const TRONCO = [[-1.4, 0.42, 0.36, 0.56], [-0.95, 0.64, 0.46, 0.58], [-0.3, 0.8, 0.54, 0.61], [0.35, 0.79, 0.54, 0.63], [0.85, 0.62, 0.47, 0.67], [1.2, 0.5, 0.4, 0.71]];
const medirTronco = criarMedidorDeitado(TRONCO);
// Cabeça (em volta da junta do pescoço): larga atrás, focinho comprido com a ponta inchada
const LUGAR_DA_CABECA = [0, 0.72, 1.05];
const CRANIO = [[-0.12, 0.5, 0.36, 0.02], [0.2, 0.6, 0.38, 0.03], [0.5, 0.52, 0.3, 0.0], [0.82, 0.35, 0.21, -0.03], [1.25, 0.31, 0.18, -0.04], [1.58, 0.37, 0.21, -0.03], [1.8, 0.22, 0.12, -0.05]];
const medirCranio = criarMedidorDeitado(CRANIO);
const ALTURA_DA_BOCA = -0.07;
const criarCranio = () => criarPecaDeitada(CRANIO.map((anel, i) => {
  const pronto = anelDe(anel);
  if (i > 0) pronto.pontos = pronto.pontos.map(([x, y]) => [x, Math.min(y, -ALTURA_DA_BOCA)]);
  return pronto;
}));
const MANDIBULA = [[0, 0.5, 0.27], [0.3, 0.56, 0.27], [0.65, 0.42, 0.2], [0.95, 0.3, 0.15], [1.35, 0.27, 0.13], [1.62, 0.31, 0.14], [1.78, 0.17, 0.07]]; // [z, meia largura, fundura]
const criarMandibula = () => criarPecaDeitada(MANDIBULA.map(([z, largura, altura]) => ({ y: z, luz: 0.95, pontos: anelRedondo(8, largura, altura).map(([x, y]) => [x, Math.max(y, -0.02)]) })));
const lerLargura = (aneis, z) => {
  const i = Math.max(1, aneis.findIndex((anel) => anel[0] >= z));
  return THREE.MathUtils.lerp(aneis[i - 1][1], aneis[i][1], (z - aneis[i - 1][0]) / (aneis[i][0] - aneis[i - 1][0]));
};
const larguraDeCima = (z) => lerLargura(CRANIO, z) * 0.97;
const larguraDeBaixo = (z) => lerLargura(MANDIBULA, z) * 0.96;
const contornarBoca = (medir, zs, y) => [...zs.map((z) => [-(medir(z) - 0.03), y, z]), ...zs.slice().reverse().map((z) => [medir(z) - 0.03, y, z])];
// Dentes de crocodilo: cada um de um tamanho, para fora, e os de baixo aparecem por cima
const DENTES_DE_CIMA = [[-1, 0.5, 0.16], [-1, 0.72, 0.24], [-1, 0.94, 0.15], [-1, 1.14, 0.28], [-1, 1.36, 0.17], [-1, 1.56, 0.33], [-1, 1.7, 0.2], [1, 0.58, 0.22], [1, 0.8, 0.14], [1, 1.02, 0.26], [1, 1.24, 0.17], [1, 1.46, 0.3], [1, 1.64, 0.22], [1, 1.74, 0.3]];
const DENTES_DE_BAIXO = [[-1, 0.6, 0.2], [-1, 0.84, 0.28], [-1, 1.04, 0.18], [-1, 1.26, 0.24], [-1, 1.48, 0.38], [-1, 1.66, 0.22], [1, 0.48, 0.16], [1, 0.7, 0.26], [1, 0.92, 0.18], [1, 1.14, 0.3], [1, 1.36, 0.2], [1, 1.56, 0.36], [1, 1.7, 0.18]];

// Olhos: no alto da cabeça, em cima de calombos (é o que sobra para fora da lama)
const LUGAR_DO_OLHO = [0.3, 0.47, 0.3];
const RAIO_DO_OLHO = 0.13;
const criarOlho = () => criarPecaPorAneis([-1, -0.45, 0.45, 1].map((y) => ({ y: y * RAIO_DO_OLHO, pontos: anelRedondo(7, RAIO_DO_OLHO * (Math.abs(y) < 0.9 ? 1 : 0.45), RAIO_DO_OLHO * (Math.abs(y) < 0.9 ? 1 : 0.45)) })));
const criarPupila = () => criarPecaPorAneis([{ y: 0, pontos: anelRedondo(4, 0.026, 0.1, false, false) }, { y: 0.03, pontos: anelRedondo(4, 0.014, 0.07, false, false) }]).rotateX(Math.PI / 2 - 0.2);
const criarCalomboDoOlho = () => criarPecaPorAneis([
  { y: -0.16, pontos: anelRedondo(7, 0.22, 0.28) }, { y: 0, pontos: anelRedondo(7, 0.19, 0.22).map(([x, z]) => [x, z - 0.03]) }, { y: 0.1, pontos: anelRedondo(7, 0.11, 0.12).map(([x, z]) => [x, z - 0.08]) },
]);
const criarSobrancelha = (lado) => () => criarTuboPorCaminho([[lado * 0.47, 0.5, 0.16, 0.05], [lado * 0.4, 0.63, 0.32, 0.085], [lado * 0.14, 0.54, 0.5, 0.05]], { lados: 5, lado: [0, 1, 0] });

// Escama das costas: uma pirâmide baixa virada para trás
const criarEscama = () => criarPecaPorAneis([{ y: -0.25, pontos: anelRedondo(5, 0.55, 0.95, true, false) }, { y: 0.25, pontos: anelRedondo(5, 0.42, 0.75, true, false) }, { y: 1, pontos: [[0, -0.6]] }]);

// Rabo: 3 pedaços, cada um com a junta dele, com a crista em pé
const RABO = [[[0, 0.44, 0.38], [-0.45, 0.36, 0.34], [-0.9, 0.27, 0.29]], [[0.04, 0.275, 0.295], [-0.45, 0.2, 0.25], [-0.9, 0.14, 0.21]], [[0.04, 0.145, 0.215], [-0.5, 0.09, 0.17], [-1.0, 0.025, 0.06]]];
const TAMANHO_DO_PEDACO_DO_RABO = 0.88;
const criarPedacoDoRabo = (aneis) => () => criarPecaDeitada(aneis.slice().reverse().map(([z, largura, altura]) => anelDe([z, largura, altura, 0])));
const criarPontosDaCrista = (aneis, i) => {
  const pontos = [];
  const topo = (z) => { const [a, , c] = aneis; return THREE.MathUtils.lerp(a[2], c[2], (z - a[0]) / (c[0] - a[0])) - 0.03; };
  for (let k = 0; k < 4; k++) {
    const z = -0.02 - k * 0.23;
    pontos.push([0, topo(z), z], [0.02, topo(z) + 0.24 - k * 0.012 - i * 0.03, z - 0.2]);
  }
  pontos.push([0, topo(-0.94), -0.94], [0, topo(-0.5) - 0.12, -0.5]);
  return pontos;
};

// Pata: sai de lado e desce até o chão, com dedos e garras
const criarPerna = (lado, ehDaFrente) => () => criarTuboPorCaminho([[0, 0, 0, 0.22], [lado * 0.36, 0.0, ehDaFrente ? 0.04 : -0.1, 0.18], [lado * 0.5, -0.38, ehDaFrente ? 0.12 : 0.02, 0.13]], { lados: 6, lado: [0, 0, 1] });
const DEDOS = [-0.75, -0.25, 0.25, 0.75];
const pontoDoDedo = (lado, angulo, longe, frente) => [lado * (0.5 + Math.sin(angulo) * longe), 0, frente + Math.cos(angulo) * longe];
const criarDedo = (lado, angulo, frente) => () => {
  const [x, , z] = pontoDoDedo(lado, angulo, 0.3, frente);
  return criarTuboPorCaminho([[lado * 0.5, -0.38, frente, 0.09], [(x + lado * 0.5) / 2, -0.42, (z + frente) / 2, 0.075], [x, -0.46, z, 0.055]], { lados: 5, lado: [0, 1, 0] });
};
const criarGarra = (lado, angulo, frente) => () => {
  const [x, , z] = pontoDoDedo(lado, angulo, 0.28, frente);
  const [pontaX, , pontaZ] = pontoDoDedo(lado, angulo, 0.48, frente);
  return criarTuboPorCaminho([[x, -0.44, z, 0.045], [pontaX, -0.49, pontaZ, 0.008]], { lados: 4, lado: [0, 1, 0] });
};

function adicionarGrotescoDoCrocodilo(corpo, cabeca, mandibula, opcoes) {
  // Três rasgos de hélice, do meio das costas até a barriga
  [[-0.72, 0], [-0.42, 0.05], [-0.12, -0.03]].forEach(([z, torto], i) => {
    const fazerFaixa = (metade) => [[z - metade, 0.55 + torto, 1.5 + torto], [z + metade, 0.62 + torto, 1.42 + torto]];
    adicionarRemendo(corpo, 'crocodilo-bordaDoRasgo-' + i, COR_DA_GENGIVA, opcoes, medirTronco, fazerFaixa(0.095), 1.012);
    adicionarRemendo(corpo, 'crocodilo-rasgo-' + i, COR_DA_CARNE, opcoes, medirTronco, fazerFaixa(0.05), 1.022);
  });
  // O focinho sem pele do lado direito dele: carne, e as raízes dos dentes à mostra
  adicionarRemendo(cabeca, 'crocodilo-focinhoRasgado', COR_DA_CARNE, opcoes, medirCranio, [[0.62, 1.35, 1.75], [0.85, 1.05, 1.85], [1.2, 1.0, 1.9], [1.46, 1.25, 1.75]], 1.03, 0.02);
  for (const [z, tamanho] of [[0.8, 0.2], [1.02, 0.24], [1.24, 0.2]]) {
    const x = larguraDeCima(z) + 0.015;
    adicionarTubo(cabeca, 'crocodilo-raizDoDente-' + z, COR_DOS_DENTES, opcoes, [[x, ALTURA_DA_BOCA, z, 0.036], [x * 0.98, ALTURA_DA_BOCA + tamanho * 0.7, z - 0.02, 0.022]], { contorno: 0 });
  }
  for (const lado of [-1, 1]) {
    adicionarTubo(cabeca, 'crocodilo-gengivaDeCima-' + lado, COR_DA_GENGIVA, opcoes, [0.42, 0.75, 1.05, 1.35, 1.6, 1.75].map((z, i) => [lado * larguraDeCima(z), ALTURA_DA_BOCA + 0.01, z, [0.03, 0.05, 0.04, 0.052, 0.045, 0.03][i]]));
    adicionarTubo(mandibula, 'crocodilo-gengivaDeBaixo-' + lado, COR_DA_GENGIVA, opcoes, [0.35, 0.65, 1.0, 1.35, 1.6, 1.74].map((z, i) => [lado * larguraDeBaixo(z), 0.01, z, [0.03, 0.05, 0.042, 0.05, 0.045, 0.03][i]]));
    adicionarTubo(cabeca, 'crocodilo-narina-' + lado, COR_DO_CORPO, opcoes, [[lado * 0.17, 0.12, 1.5, 0.05], [lado * 0.14, 0.2, 1.62, 0.07], [lado * 0.06, 0.13, 1.72, 0.045]]);
  }
  // Cicatrizes claras: uma por cima do olho, outra no ombro
  adicionarTubo(cabeca, 'crocodilo-cicatrizDoOlho', COR_DA_BARRIGA, opcoes, [[-0.12, 0.42, 0.3, 0.012], [-0.24, 0.36, 0.5, 0.028], [-0.36, 0.2, 0.68, 0.012]], { contorno: 0 });
  adicionarTubo(corpo, 'crocodilo-cicatrizDoOmbro', COR_DA_BARRIGA, opcoes, seguirPele(medirTronco, [[-0.8, 0.95, 0.012], [-1.1, 0.7, 0.032], [-1.3, 0.35, 0.012]], 1.01), { contorno: 0 });
  adicionarPelancas(mandibula, 'crocodilo-papo', COR_DA_BARRIGA, opcoes, [
    [[0.14, -0.2, 0.2], [0.2, -1, 0.1], [0.24, 0.16, 0.28]], [[-0.2, -0.2, 0.34], [-0.2, -1, 0.1], [0.2, 0.13, 0.24]], [[0.02, -0.14, 0.74], [0, -1, 0.3], [0.16, 0.09, 0.16]],
  ]);
  adicionarBaba(cabeca, 'crocodilo', opcoes, [[0.3, ALTURA_DA_BOCA, 1.4, 0.4, 0.026], [-0.31, ALTURA_DA_BOCA, 1.0, 0.32, 0.024]]);
  adicionarVerrugas(corpo, COR_DOS_CALOMBOS, opcoes, colocarPelaPele(medirTronco, [[-0.75, 0.2, 0.085], [-1.05, -0.2, 0.07], [-0.9, -0.7, 0.08], [0.95, 0.6, 0.08], [1.2, 0.25, 0.06], [-1.35, 0.55, 0.06], [0.75, 0.95, 0.06]]));
  adicionarVerrugas(cabeca, COR_DOS_CALOMBOS, opcoes, colocarPelaPele(medirCranio, [[0.35, 0.85, 0.05], [-0.5, 0.95, 0.055], [0.15, 1.2, 0.045], [-0.25, 1.4, 0.04], [-0.9, 0.35, 0.06], [1.0, 0.3, 0.06]]));
  adicionarCracas(corpo, opcoes, colocarPelaPele(medirTronco, [[-0.62, 0.55, 0.1], [-0.8, 0.42, 0.07], [-0.7, -0.45, 0.09], [-0.88, -0.58, 0.06], [0.85, 0.25, 0.08], [1.0, 0.4, 0.055]]));
  adicionarCracas(cabeca, opcoes, colocarPelaPele(medirCranio, [[-0.8, 0.6, 0.06], [-1.0, 0.72, 0.045], [0.4, 0.62, 0.05]]));
}

export function criarModeloDoCrocodilo(opcoes = {}) {
  const modelo = new THREE.Group();
  const partes = montarCrocodilo(opcoes);
  modelo.add(partes.corpo);
  posarCrocodilo(partes, POSE_ZERADA_DO_CROCODILO, 0);
  return { modelo, partes };
}

function montarCrocodilo(opcoes) {
  const pele = obterMaterial(COR_DO_CORPO, opcoes);
  const escamas = obterMaterial(COR_DAS_ESCAMAS, opcoes);
  const vermelho = obterMaterial(COR_DA_BOCA, opcoes);
  const corpo = criarJunta(0, 0, 0);
  corpo.scale.setScalar(TAMANHO);

  montarComMaisLados(() => adicionarPecaComContorno(corpo, 'crocodilo-tronco', () => criarPecaDeitada(TRONCO.map((anel) => anelDe(anel))), pele, opcoes, CONTORNO_DO_CORPO));
  adicionarRemendo(corpo, 'crocodilo-barriga', COR_DA_BARRIGA, opcoes, medirTronco, TRONCO.map(([z]) => [z, 2.05, Math.PI * 2 - 2.05]), 1.05);
  // Escamas: 4 fileiras tortas nas costas (falham onde a hélice passou)
  for (let fila = 0; fila < 7; fila++) {
    const z = -1.15 + fila * 0.32;
    [-0.52, -0.18, 0.18, 0.52].forEach((angulo, i) => {
      if (i === 3 && fila > 0 && fila < 4) return;
      const { lugar, direcao } = medirTronco(angulo, z + (i % 2) * 0.05);
      const tamanho = 0.12 + ((fila * 3 + i * 2) % 4) * 0.012;
      colocarNaPele(corpo, 'crocodilo-escama', criarEscama, escamas, opcoes, 0.16, lugar, direcao, [tamanho, tamanho * 1.25, tamanho]);
    });
  }

  const cabeca = criarJunta(...LUGAR_DA_CABECA);
  montarComMaisLados(() => adicionarPecaComContorno(cabeca, 'crocodilo-cranio', criarCranio, pele, opcoes, CONTORNO_DO_CORPO));
  const Z_DA_BOCA = [0.3, 0.6, 0.85, 1.25, 1.58, 1.76];
  adicionarFolhaComContorno(cabeca, 'crocodilo-ceuDaBoca', contornarBoca(larguraDeCima, Z_DA_BOCA, ALTURA_DA_BOCA - 0.012), vermelho, opcoes, 1.0, [0, 0.004, 0]);
  adicionarPresas(cabeca, 'crocodilo-deCima', COR_DOS_DENTES, opcoes, DENTES_DE_CIMA.map(([lado, z, tamanho]) => {
    const x = lado * (larguraDeCima(z) + 0.005);
    return [[x, ALTURA_DA_BOCA + 0.04, z], [x + lado * 0.05, ALTURA_DA_BOCA - tamanho, z + 0.02], 0.026 + tamanho * 0.09, lado * 0.02];
  }));
  const [olhoX, olhoY, olhoZ] = LUGAR_DO_OLHO;
  for (const lado of [-1, 1]) {
    const primeiraDoOlho = cabeca.children.length;
    adicionarPecaComContorno(cabeca, 'crocodilo-calombo', criarCalomboDoOlho, pele, opcoes, CONTORNO_DO_CORPO, lado * olhoX, olhoY - 0.02, olhoZ - 0.06);
    adicionarPecaComContorno(cabeca, 'crocodilo-olho', criarOlho, obterMaterial(COR_DOS_OLHOS, opcoes, { brilho: BRILHO_DOS_OLHOS }), opcoes, CONTORNO_DOS_DETALHES, lado * olhoX, olhoY, olhoZ + 0.03);
    adicionarPecaComContorno(cabeca, 'crocodilo-pupila', criarPupila, obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 0, lado * olhoX, olhoY + 0.02, olhoZ + 0.03 + RAIO_DO_OLHO * 0.93);
    adicionarPecaComContorno(cabeca, 'crocodilo-sobrancelha-' + lado, criarSobrancelha(lado), pele, opcoes, CONTORNO_DOS_DETALHES);
    if (lado > 0) mudarTamanhoEmVolta(cabeca, primeiraDoOlho, [olhoX, olhoY - 0.1, olhoZ], 1.25); // um olho maior
  }

  const mandibula = criarJunta(0, ALTURA_DA_BOCA, 0.02);
  montarComMaisLados(() => adicionarPecaComContorno(mandibula, 'crocodilo-mandibula', criarMandibula, obterMaterial(COR_DA_BARRIGA, opcoes), opcoes, CONTORNO_DO_CORPO));
  adicionarFolhaComContorno(mandibula, 'crocodilo-chaoDaBoca', contornarBoca(larguraDeBaixo, Z_DA_BOCA, 0.03), vermelho, opcoes, 1.0, [0, -0.004, 0]);
  adicionarPresas(mandibula, 'crocodilo-deBaixo', COR_DOS_DENTES, opcoes, DENTES_DE_BAIXO.map(([lado, z, tamanho]) => {
    const x = lado * (larguraDeBaixo(z) + 0.02);
    return [[x, -0.03, z], [x + lado * 0.07, tamanho, z + 0.02], 0.026 + tamanho * 0.085, lado * 0.02];
  }));
  adicionarGrotescoDoCrocodilo(corpo, cabeca, mandibula, opcoes);
  juntarPecasParadas(mandibula);
  cabeca.add(mandibula);
  juntarPecasParadas(cabeca, [mandibula]);
  corpo.add(cabeca);

  const rabo = [];
  let pai = corpo;
  RABO.forEach((aneis, i) => {
    const pedaco = i === 0 ? criarJunta(0, 0.55, -1.3) : criarJunta(0, 0, -TAMANHO_DO_PEDACO_DO_RABO);
    montarComMaisLados(() => adicionarPecaComContorno(pedaco, 'crocodilo-rabo-' + i, criarPedacoDoRabo(aneis), pele, opcoes, CONTORNO_DO_CORPO));
    adicionarFolhaComContorno(pedaco, 'crocodilo-crista-' + i, criarPontosDaCrista(aneis, i), escamas, opcoes, 1.0);
    juntarPecasParadas(pedaco);
    pai.add(pedaco);
    rabo.push(pedaco);
    pai = pedaco;
  });

  const patas = [[-1, true], [1, true], [-1, false], [1, false]].map(([lado, ehDaFrente]) => {
    const pata = criarJunta(lado * 0.6, 0.5, ehDaFrente ? 0.78 : -0.86);
    const nome = 'crocodilo-' + lado + ehDaFrente;
    const frente = ehDaFrente ? 0.12 : 0.02;
    adicionarPecaComContorno(pata, nome + '-perna', criarPerna(lado, ehDaFrente), pele, opcoes, CONTORNO_DO_CORPO);
    DEDOS.forEach((angulo, i) => {
      adicionarPecaComContorno(pata, nome + '-dedo-' + i, criarDedo(lado, angulo, frente), pele, opcoes, CONTORNO_DOS_DETALHES);
      adicionarPecaComContorno(pata, nome + '-garra-' + i, criarGarra(lado, angulo, frente), obterMaterial(COR_DAS_GARRAS, opcoes), opcoes, 0);
    });
    juntarPecasParadas(pata);
    corpo.add(pata);
    return pata;
  });
  juntarPecasParadas(corpo, [cabeca, rabo[0], ...patas]);
  return { corpo, cabeca, mandibula, rabo, patas };
}

// ---------- Pose ----------
// passo/corrida: andando; recuo; achatado: rente ao chão; empinado: ergue a frente; boca; afundado:
// 0 a 1, dentro da lama; espia: levanta só os olhos; salto: corpo esticado no ar; rabo: de -1 a 1,
// para que lado está; raboErguido; giro: radianos em volta do próprio corpo (não é suavizado durante
// o giro da morte); mais as da base (chefes.js).
export const POSE_ZERADA_DO_CROCODILO = {
  passo: 0, corrida: 0, recuo: 0, achatado: 0, empinado: 0, boca: 0, afundado: 0, espia: 0, salto: 0, rabo: 0, raboErguido: 0, giro: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
};
const DOS_OLHOS_ATE_O_MEIO = 1.4; // metros
const MEIO_DO_CORPO = 0.62 * TAMANHO; // metros: o eixo em que ele rola

export function posarCrocodilo(partes, pose, tempo = 0) {
  const { corpo, cabeca, mandibula, rabo, patas } = partes;
  const respiro = Math.sin(tempo * 1.8);
  const tremida = Math.sin(tempo * 58) * 0.025 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 26) * 0.04 * pose.riso;
  const ginga = Math.sin(pose.passo) * pose.corrida;
  const esperneio = Math.sin(tempo * 14) * pose.tonta;

  const giro = pose.giro + ginga * 0.05 + tremida + esperneio * 0.08;
  // Rola em volta do meio do corpo, e não do chão
  corpo.position.set(
    Math.sin(giro) * MEIO_DO_CORPO,
    MEIO_DO_CORPO * (1 - Math.cos(giro)) + respiro * 0.012 + Math.abs(ginga) * 0.05 + risada + pose.empinado * 0.12 - pose.achatado * 0.08 - pose.afundado * PROFUNDIDADE,
    -pose.recuo * 0.4 - pose.espia * DOS_OLHOS_ATE_O_MEIO, // espreitando, são os olhos que ficam no meio da poça
  );
  corpo.rotation.set(-pose.empinado * 0.3 - pose.furia * 0.24 - pose.recuo * 0.05 - pose.espia * 0.12 - pose.salto * 0.22 + tremida, ginga * 0.12, giro);
  cabeca.position.y = LUGAR_DA_CABECA[1] + pose.espia * 0.25;
  cabeca.rotation.set(-0.04 - pose.boca * 0.22 - pose.provocacao * 0.12 - pose.furia * 0.2 + pose.espia * 0.12 + pose.recuo * 0.06, -ginga * 0.2 + Math.sin(tempo * 0.9) * 0.06 * (1 - pose.espia) + pose.rabo * 0.18, 0);
  const abertura = Math.max(pose.boca, pose.furia, pose.riso * (0.4 + 0.25 * Math.sin(tempo * 26)), pose.tonta * 0.5, pose.provocacao * 0.45);
  mandibula.rotation.x = 0.05 + 0.02 * respiro + abertura * 0.62;

  // O rabo dobra atrasado, um pedaço depois do outro
  rabo.forEach((pedaco, i) => {
    const onda = Math.sin(tempo * 1.7 - i * 0.8) * 0.1 - Math.sin(pose.passo - i * 0.7) * 0.22 * pose.corrida + Math.sin(tempo * 12 - i) * 0.2 * pose.tonta;
    const queda = [-0.13, 0.05, 0.07][i];
    pedaco.rotation.set(queda + pose.raboErguido * [0.42, 0.24, 0.16][i] - pose.salto * 0.12 + pose.empinado * [-0.1, 0.12, 0.12][i], onda - pose.rabo * [0.42, 0.5, 0.5][i], 0);
  });

  patas.forEach((pata, i) => {
    const lado = i % 2 === 0 ? -1 : 1;
    const ehDaFrente = i < 2;
    // Passo cruzado: a da frente de um lado com a de trás do outro
    const fase = pose.passo + ((i === 0 || i === 3) ? 0 : Math.PI);
    const passada = Math.sin(fase) * pose.corrida;
    const aberta = Math.max(pose.achatado, pose.salto) * 0.5;
    pata.rotation.set(-passada * 0.45 + pose.salto * (ehDaFrente ? -0.7 : 0.7) + esperneio * 0.3 * lado, lado * passada * -0.35, lado * (Math.max(0, Math.cos(fase)) * 0.28 * pose.corrida + aberta + (ehDaFrente ? pose.empinado * 0.4 + pose.furia * 0.4 : 0) + pose.tonta * 0.35));
  });
}

// ---------- Bolhas, respingos e chuva de lama ----------

const BOLHAS = 7;
const RESPINGOS = 14;
const TEMPO_DO_RESPINGO = 0.7;
const GRAVIDADE_DO_RESPINGO = 12;
const criarBolha = () => criarPecaPorAneis([{ y: -0.5, pontos: anelRedondo(7, 0.8, 0.8) }, { y: 0, pontos: anelRedondo(7, 1, 1) }, { y: 0.6, pontos: anelRedondo(7, 0.72, 0.72) }, { y: 0.9, pontos: anelRedondo(7, 0.3, 0.3) }]);
const criarGotaDeLama = () => criarPecaPorAneis([{ y: 0, pontos: anelRedondo(7, 0.12, 0.12), luz: 0.8 }, { y: 0.22, pontos: anelRedondo(7, 0.34, 0.34), luz: 1 }, { y: 0.5, pontos: anelRedondo(7, 0.3, 0.3), luz: 1.1 }, { y: 1.15, pontos: [[0, 0]], luz: 1.3 }]);

// Um anel claro que cresce e some na lama, de novo e de novo, em volta dos olhos
function criarOndaNaLama(cena) {
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2), criarMaterialDeMancha(COR_DA_ONDA));
  onda.renderOrder = 1;
  onda.visible = false;
  cena.add(onda);
  return onda;
}

function criarExtrasDoCrocodilo(cena, opcoes) {
  const criarLista = (quantidade, cor, contorno) => Array.from({ length: quantidade }, () => {
    const grupo = new THREE.Group();
    adicionarPecaComContorno(grupo, 'crocodilo-bolha', criarBolha, obterMaterial(cor, opcoes), opcoes, contorno);
    grupo.visible = false;
    cena.add(grupo);
    return { grupo, tempo: 0, x: 0, z: 0, velocidadeX: 0, velocidadeY: 0, velocidadeZ: 0, tamanho: 0 };
  });
  return {
    bolhas: criarLista(BOLHAS, 0x9a7a58, 0.12),
    estaBorbulhando: false,
    onda: criarOndaNaLama(cena),
    respingos: criarLista(RESPINGOS, COR_DA_LAMA, 0.2),
    proximoRespingo: 0,
    chuva: criarChuva(cena, opcoes, {
      quantidade: GOTAS_DE_LAMA, nomeDaPeca: 'crocodilo-gotaDeLama', criarPeca: criarGotaDeLama, corDaPeca: 0xa85f28, brilho: 0x3c1a04,
      corDaSombra: 0x3a2412, raio: RAIO_DA_GOTA, tempoCaindo: TEMPO_DA_LAMA_CAINDO, tempoFincada: 0.35,
      aoBater(contexto) {
        contexto.efeitos.respingo();
      },
    }),
  };
}
function esconderExtrasDoCrocodilo(chefe) {
  const { extras } = chefe;
  extras.estaBorbulhando = false;
  extras.onda.visible = false;
  for (const { grupo } of [...extras.bolhas, ...extras.respingos]) grupo.visible = false;
  extras.chuva.esconder();
}
// Lama voando para os lados: ele entrou ou saiu da poça
function respingarLama(chefe, forca) {
  const { extras } = chefe;
  for (let i = 0; i < RESPINGOS / 2; i++) {
    const respingo = extras.respingos[extras.proximoRespingo];
    extras.proximoRespingo = (extras.proximoRespingo + 1) % RESPINGOS;
    const angulo = (i / (RESPINGOS / 2)) * Math.PI * 2 + Math.random();
    Object.assign(respingo, {
      tempo: TEMPO_DO_RESPINGO, x: chefe.x + Math.sin(angulo) * 0.8, z: chefe.z + Math.cos(angulo) * 0.8,
      velocidadeX: Math.sin(angulo) * 2.6 * forca, velocidadeZ: Math.cos(angulo) * 2.6 * forca, velocidadeY: (3 + Math.random() * 2) * forca, tamanho: 0.12 + Math.random() * 0.12,
    });
    respingo.grupo.position.set(respingo.x, 0.1, respingo.z);
    respingo.grupo.visible = true;
  }
  chefe.contexto.efeitos.respingo(true);
}

function atualizarExtrasDoCrocodilo(chefe, segundos) {
  const { extras } = chefe;
  extras.chuva.atualizar(chefe.contexto, segundos);
  extras.onda.visible = extras.estaBorbulhando && chefe.modelo.visible;
  if (extras.onda.visible) {
    const crescendo = (chefe.tempoVivo * 1.6) % 1;
    extras.onda.position.set(chefe.x, 0.09, chefe.z);
    extras.onda.scale.setScalar(0.6 + crescendo * 1.3);
    extras.onda.material.opacity = 0.85 * (1 - crescendo);
  }
  // As bolhas incham e estouram em volta dos olhos, uma depois da outra
  extras.bolhas.forEach((bolha, i) => {
    bolha.grupo.visible = extras.estaBorbulhando && chefe.modelo.visible;
    if (!bolha.grupo.visible) return;
    const fracao = (chefe.tempoVivo * 1.9 + i * 0.37) % 1;
    const angulo = i * 2.4;
    const longe = 0.55 + (i % 3) * 0.28;
    bolha.grupo.position.set(chefe.x + Math.sin(angulo) * longe, 0.04 + fracao * 0.14, chefe.z + Math.cos(angulo) * longe);
    bolha.grupo.scale.setScalar(0.06 + (0.2 + (i % 2) * 0.08) * fracao);
  });
  for (const respingo of extras.respingos) {
    if (!respingo.grupo.visible) continue;
    respingo.tempo -= segundos;
    respingo.velocidadeY -= GRAVIDADE_DO_RESPINGO * segundos;
    const { position } = respingo.grupo;
    position.x += respingo.velocidadeX * segundos;
    position.z += respingo.velocidadeZ * segundos;
    position.y += respingo.velocidadeY * segundos;
    respingo.grupo.scale.setScalar(respingo.tamanho * Math.min(1, Math.max(0.01, respingo.tempo * 4)));
    if (respingo.tempo <= 0 || position.y < -0.2) respingo.grupo.visible = false;
  }
}

// ---------- Estados de luta (máquina de estados) ----------

const ESTADO_RECUPERANDO = {
  nome: 'recuperando',
  atualizar(chefe) {
    if (chefe.tempoNoEstado >= DESCANSO_DEPOIS_DO_ATAQUE) mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);
  },
};
// Um valor de pose que o estado manda na hora, sem suavizar
function fixarPose(chefe, nome, valor) {
  chefe.pose[nome] = valor;
  chefe.poseAlvo[nome] = valor;
}
function andarComAsPatas(chefe, segundos, ritmo) {
  chefe.poseAlvo.corrida = 1;
  fixarPose(chefe, 'passo', chefe.pose.passo + segundos * ritmo);
}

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
    const andarX = direcaoX * paraPerto + direcaoZ * lado * 0.6;
    const andarZ = direcaoZ * paraPerto - direcaoX * lado * 0.6;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    const passo = andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_ANDANDO * segundos);
    if (passo.bateuNaBeira || passo.bateuEmSolido) chefe.dados.lado = -lado;
    andarComAsPatas(chefe, segundos, 6);
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe));
  },
};

// Escolhe o próximo ataque, sem repetir o anterior
function escolherAtaque(chefe) {
  // O golpe que o deixa tonto é com o corpo (versão 1.0.60)
  if (chefe.precisaDeGolpeFisico) {
    chefe.ultimoAtaque = Math.random() < 0.5 ? ESTADO_INDO_PARA_A_POCA : ESTADO_AVISO_DO_GIRO;
    return chefe.ultimoAtaque;
  }
  if (ehHoraDoGolpeFinal(chefe)) {
    chefe.ultimoAtaque = ESTADO_REDEMOINHO;
    return ESTADO_REDEMOINHO;
  }
  if (chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
    chefe.ultimoAtaque = ESTADO_GEISERES;
    return ESTADO_GEISERES;
  }
  let opcoes = [ESTADO_INDO_PARA_A_POCA, ESTADO_INDO_PARA_A_POCA, ESTADO_AVISO_DA_RABADA, ESTADO_AVISO_DO_GIRO];
  if (chefe.fase >= 2 && Math.random() < CHANCE_DA_CHUVA) opcoes = [ESTADO_AVISO_DA_CHUVA];
  opcoes = opcoes.filter((estado) => estado !== chefe.ultimoAtaque);
  chefe.ultimoAtaque = opcoes.length ? opcoes[Math.floor(Math.random() * opcoes.length)] : ESTADO_AVISO_DA_RABADA;
  return chefe.ultimoAtaque;
}

// ----- Emboscada -----
const medirAteAPoca = (poca, ponto) => Math.hypot(poca.x - ponto.x, poca.z - ponto.z);
function definirEscondido(chefe, estaEscondido) {
  chefe.estaEscondido = estaEscondido;
  chefe.podeSerAcertado = !estaEscondido;
}
// Vai até a poça mais perto dele...
const ESTADO_INDO_PARA_A_POCA = {
  nome: 'indoParaAPoca',
  entrar(chefe) {
    chefe.dados.poca = chefe.contexto.pocas.reduce((melhor, poca) => (!melhor || medirAteAPoca(poca, chefe) < medirAteAPoca(melhor, chefe) ? poca : melhor), null);
    chefe.dados.emboscadasQueFaltam = chefe.fase >= 2 && !chefe.precisaDeGolpeFisico ? EMBOSCADAS_NA_FASE_2 : 1; // uma só antes de ficar tonto (três demoram)
    chefe.dados.ehAPrimeira = true;
  },
  atualizar(chefe, segundos) {
    const { dados } = chefe;
    if (!dados.poca) {
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DA_RABADA);
      return;
    }
    const distancia = medirAteAPoca(dados.poca, chefe);
    if (distancia < 0.5) {
      const { emboscadasQueFaltam } = dados;
      mudarDeEstadoDoChefe(chefe, ESTADO_AFUNDANDO);
      chefe.dados.emboscadasQueFaltam = emboscadasQueFaltam;
      return;
    }
    if (chefe.tempoNoEstado > TEMPO_MAXIMO_ATE_A_POCA) {
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_GIRO);
      return;
    }
    const direcaoX = (dados.poca.x - chefe.x) / distancia;
    const direcaoZ = (dados.poca.z - chefe.z) / distancia;
    virarChefePara(chefe, Math.atan2(direcaoX, direcaoZ), VELOCIDADE_DE_VIRAR * 2.5, segundos);
    const passo = andarComChefe(chefe, direcaoX, direcaoZ, Math.min(distancia, (dados.ehAPrimeira ? VELOCIDADE_ATE_A_POCA : VELOCIDADE_ATE_A_PROXIMA_POCA) * segundos));
    if (passo.bateuEmSolido) andarComChefe(chefe, direcaoZ, -direcaoX, 2.5 * segundos); // dá a volta no nó
    andarComAsPatas(chefe, segundos, 15);
    chefe.poseAlvo.achatado = 0.5;
  },
};
// ...some nela...
const ESTADO_AFUNDANDO = {
  nome: 'afundando',
  entrar(chefe) {
    respingarLama(chefe, 0.8);
  },
  atualizar(chefe) {
    fixarPose(chefe, 'afundado', Math.min(1, (chefe.tempoNoEstado / TEMPO_AFUNDANDO) ** 1.4));
    if (chefe.tempoNoEstado < TEMPO_AFUNDANDO) return;
    const { emboscadasQueFaltam } = chefe.dados;
    definirEscondido(chefe, true);
    mudarDeEstadoDoChefe(chefe, ESTADO_ESPREITANDO);
    chefe.dados.emboscadasQueFaltam = emboscadasQueFaltam;
  },
};
// Uma das 3 poças mais perto do jogador, mas não a que está embaixo dele
function sortearPoca(chefe) {
  const { pocas, posicaoDoJogador } = chefe.contexto;
  const candidatas = pocas.filter((poca) => medirAteAPoca(poca, posicaoDoJogador) >= DISTANCIA_MINIMA_DA_POCA)
    .sort((a, b) => medirAteAPoca(a, posicaoDoJogador) - medirAteAPoca(b, posicaoDoJogador));
  return candidatas[Math.floor(Math.random() * Math.min(3, candidatas.length))] || pocas[0];
}
// ...e espreita: primeiro nada, depois bolhas e dois olhos no lugar de onde ele vai saltar
const ESTADO_ESPREITANDO = {
  nome: 'espreitando',
  entrar(chefe) {
    chefe.dados.aviso = chefe.fase >= 2 ? AVISO_DO_PROXIMO_SALTO : AVISO_DO_SALTO;
  },
  atualizar(chefe, segundos) {
    const { dados, extras, contexto } = chefe;
    if (chefe.tempoNoEstado < TEMPO_SUMIDO) {
      fixarPose(chefe, 'afundado', 1);
      return;
    }
    if (!dados.jaEscolheu) {
      dados.jaEscolheu = true;
      const { x, z } = sortearPoca(chefe);
      chefe.x = x;
      chefe.z = z;
      chefe.angulo = medirAteOJogador(chefe).angulo;
      extras.estaBorbulhando = true;
      contexto.efeitos.ronco();
    }
    const tempoDoAviso = chefe.tempoNoEstado - TEMPO_SUMIDO;
    if (tempoDoAviso < dados.aviso - TEMPO_COM_A_MIRA_PRESA) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 1.5, segundos);
    else chefe.poseAlvo.tremor = 1;
    chefe.poseAlvo.espia = 1;
    fixarPose(chefe, 'afundado', THREE.MathUtils.lerp(1, SO_OS_OLHOS_DE_FORA, Math.min(1, tempoDoAviso / 0.3)));
    if (tempoDoAviso < dados.aviso) return;
    const { emboscadasQueFaltam } = dados;
    mudarDeEstadoDoChefe(chefe, ESTADO_SALTO);
    chefe.dados.emboscadasQueFaltam = emboscadasQueFaltam;
  },
};
const ESTADO_SALTO = {
  nome: 'salto',
  ehFisico: true,
  entrar(chefe) {
    const { distancia } = medirAteOJogador(chefe);
    Object.assign(chefe.dados, {
      direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false,
      velocidade: THREE.MathUtils.clamp(distancia + PASSA_DO_JOGADOR, SALTO_MAIS_CURTO, SALTO_MAIS_LONGO) / DURACAO_DO_SALTO,
    });
    chefe.extras.estaBorbulhando = false;
    definirEscondido(chefe, false);
    respingarLama(chefe, 1.3);
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const fracao = Math.min(1, chefe.tempoNoEstado / DURACAO_DO_SALTO);
    fixarPose(chefe, 'afundado', SO_OS_OLHOS_DE_FORA * Math.max(0, 1 - fracao * 5));
    chefe.poseAlvo.salto = fracao < 0.75 ? 1 : 0;
    chefe.poseAlvo.boca = 1;
    andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, dados.velocidade * segundos);
    chefe.y += 4 * ALTURA_DO_SALTO * fracao * (1 - fracao);
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.6) {
      dados.jaAcertou = tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DO_SALTO);
    }
    if (fracao < 1) return;
    contexto.efeitos.soco();
    contexto.efeitos.tremer(0.25);
    contexto.efeitos.poeira(chefe.x, 0.1, chefe.z, 0.9);
    const faltam = dados.emboscadasQueFaltam - 1;
    mudarDeEstadoDoChefe(chefe, faltam > 0 ? ESTADO_INDO_PARA_A_POCA : ESTADO_TONTO);
    if (faltam > 0) Object.assign(chefe.dados, { emboscadasQueFaltam: faltam, ehAPrimeira: false });
  },
};

// ----- Rabada -----
// Dá as costas para o jogador e ergue o rabo...
const ESTADO_AVISO_DA_RABADA = {
  nome: 'avisoDaRabada',
  atualizar(chefe, segundos) {
    virarChefePara(chefe, medirAteOJogador(chefe).angulo + Math.PI, VELOCIDADE_DE_VIRAR * 2.2, segundos);
    Object.assign(chefe.poseAlvo, { raboErguido: 1, rabo: -1, tremor: chefe.tempoNoEstado > AVISO_DA_RABADA * 0.5 ? 1 : 0 });
    if (chefe.tempoNoEstado >= AVISO_DA_RABADA) mudarDeEstadoDoChefe(chefe, ESTADO_RABADA);
  },
};
// ...e chicoteia de um lado para o outro, jogando lama
const ESTADO_RABADA = {
  nome: 'rabada',
  entrar(chefe) {
    chefe.dados.rabadas = 0;
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    const total = chefe.fase >= 2 ? RABADAS_DA_FASE_2 : RABADAS;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo + Math.PI, VELOCIDADE_DE_VIRAR * 0.6, segundos);
    const raboX = chefe.x - Math.sin(chefe.angulo) * DISTANCIA_DO_RABO;
    const raboZ = chefe.z - Math.cos(chefe.angulo) * DISTANCIA_DO_RABO;
    if (dados.rabadas < total && chefe.tempoNoEstado >= dados.rabadas * TEMPO_DE_CADA_RABADA) {
      const quantidade = LAMAS_NO_LEQUE[dados.rabadas % LAMAS_NO_LEQUE.length];
      dados.rabadas += 1;
      dados.jaAcertou = false;
      contexto.projeteis.soltarLeque('lama', raboX, raboZ, chefe.angulo + Math.PI, quantidade, (quantidade - 1) * VAO_DO_LEQUE, VELOCIDADE_DA_LAMA);
      contexto.efeitos.projeteis();
      contexto.efeitos.soco();
      contexto.efeitos.poeira(raboX, 0.2, raboZ, 0.7);
      contexto.efeitos.tremer(0.1);
    }
    Object.assign(chefe.poseAlvo, { raboErguido: 0.35, rabo: dados.rabadas % 2 ? 1 : -1 });
    const jogador = contexto.posicaoDoJogador;
    const estaVarrendo = chefe.tempoNoEstado - (dados.rabadas - 1) * TEMPO_DE_CADA_RABADA < 0.25;
    if (estaVarrendo && !dados.jaAcertou && Math.hypot(jogador.x - raboX, jogador.z - raboZ) < RAIO_DA_RABADA) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DA_RABADA);
    }
    if (chefe.tempoNoEstado >= total * TEMPO_DE_CADA_RABADA) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// ----- Giro da morte -----
// Abre a boca, encolhe e balança de um lado para o outro (mira até quase o fim)...
const ESTADO_AVISO_DO_GIRO = {
  nome: 'avisoDoGiro',
  atualizar(chefe, segundos) {
    if (chefe.tempoNoEstado < AVISO_DO_GIRO - TEMPO_COM_A_MIRA_PRESA) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 1.4, segundos);
    Object.assign(chefe.poseAlvo, { boca: 1, recuo: 1, achatado: 1, tremor: 1, giro: Math.sin(chefe.tempoNoEstado * 13) * 0.5 });
    if (chefe.tempoNoEstado >= AVISO_DO_GIRO) mudarDeEstadoDoChefe(chefe, ESTADO_GIRO);
  },
};
// ...e vai reto, rolando
const ESTADO_GIRO = {
  nome: 'giro',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, { direcaoX: Math.sin(chefe.angulo), direcaoZ: Math.cos(chefe.angulo), jaAcertou: false, tempoAteAPoeira: 0 });
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto } = chefe;
    fixarPose(chefe, 'giro', chefe.pose.giro + VOLTAS_POR_SEGUNDO * Math.PI * 2 * segundos);
    Object.assign(chefe.poseAlvo, { salto: 0.7, boca: 0.4 });
    const passo = andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, VELOCIDADE_DO_GIRO * segundos);
    dados.tempoAteAPoeira -= segundos;
    if (dados.tempoAteAPoeira <= 0) {
      dados.tempoAteAPoeira = 0.08;
      contexto.efeitos.poeira(chefe.x, 0.1, chefe.z, 0.6);
    }
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.55) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.x - dados.direcaoX, chefe.z - dados.direcaoZ, FORCA_DO_GIRO);
    }
    const acabou = passo.bateuEmSolido || passo.bateuNaBeira || chefe.tempoNoEstado >= DURACAO_MAXIMA_DO_GIRO;
    if (!acabou) return;
    const bateuEmSolido = passo.bateuEmSolido;
    pararDeGirar(chefe);
    if (bateuEmSolido) {
      contexto.efeitos.terremoto();
      contexto.efeitos.tremer(0.35);
    }
    mudarDeEstadoDoChefe(chefe, bateuEmSolido ? ESTADO_TONTO_DA_BATIDA : ESTADO_TONTO);
  },
};
// Esquece as voltas inteiras: a pose volta ao normal pelo caminho mais curto
function pararDeGirar(chefe) {
  chefe.pose.giro = Math.atan2(Math.sin(chefe.pose.giro), Math.cos(chefe.pose.giro));
}
// Bateu a cabeça: de barriga para cima, esperneando
const ESTADO_TONTO_DA_BATIDA = criarEstadoTonto({
  duracao: TEMPO_TONTO_DA_BATIDA,
  posar(chefe) {
    const deCostas = chefe.pose.giro < 0 ? -Math.PI : Math.PI;
    Object.assign(chefe.poseAlvo, { tonta: 1, giro: chefe.tempoNoEstado < TEMPO_TONTO_DA_BATIDA - 0.25 ? deCostas : 0 });
  },
  lerProximo: () => ESTADO_RONDANDO,
});
// Depois do giro sem bater em nada, do último salto da emboscada e dos gêiseres (versão 1.0.55)
const ESTADO_TONTO = criarEstadoTonto({ lerProximo: () => ESTADO_RONDANDO });

// ----- Chuva de lama (fase 2) -----
const ESTADO_AVISO_DA_CHUVA = {
  nome: 'avisoDaChuva',
  entrar(chefe) {
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe) {
    Object.assign(chefe.poseAlvo, { empinado: 1, boca: 1, tremor: 1, raboErguido: 0.6 });
    if (chefe.tempoNoEstado >= AVISO_DA_CHUVA) mudarDeEstadoDoChefe(chefe, ESTADO_CHUVA);
  },
};
const ESTADO_CHUVA = {
  nome: 'chuva',
  entrar(chefe) {
    chefe.dados.gotas = 0;
    respingarLama(chefe, 1.5);
  },
  atualizar(chefe, segundos) {
    const { dados, extras } = chefe;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR * 0.5, segundos);
    Object.assign(chefe.poseAlvo, { empinado: 0.6, boca: 0.8, rabo: Math.sin(chefe.tempoNoEstado * 9), raboErguido: 0.8 });
    while (dados.gotas < GOTAS_DE_LAMA && chefe.tempoNoEstado >= dados.gotas * TEMPO_ENTRE_GOTAS) {
      const { x, z } = sortearPontoPertoDoJogador(chefe, dados.gotas % 2 ? ESPALHA_LONGE : ESPALHA_PERTO);
      extras.chuva.soltar(dados.gotas, x, z);
      dados.gotas += 1;
    }
    if (chefe.tempoNoEstado >= GOTAS_DE_LAMA * TEMPO_ENTRE_GOTAS + 0.4) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Gêiseres de lama (fase 2, versão 1.0.50): as poças estouram uma depois da outra
const ESTADO_GEISERES = criarGeiseresDeLama({
  posarAviso: { empinado: 1, raboErguido: 1 }, posar: { achatado: 1, raboErguido: 0.3, boca: 0.6 }, lerProximo: () => ESTADO_TONTO,
});

// Redemoinho de lama (fase 3, versão 1.0.57): gira no lugar e, no meio, volta para o outro lado
const ESTADO_REDEMOINHO = criarRedemoinhoDeLama({
  posarAviso: { achatado: 1, recuo: 1, raboErguido: 1 }, posar: { achatado: 0.6, boca: 1, raboErguido: 0.4, rabo: 1 }, lerProximo: () => ESTADO_TONTO,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DO_CROCODILO = {
  nome: 'CROCODILO-MARINHO',
  ehMasculino: true,
  criarModelo: criarCrocodiloNoJogo,
  posar: posarCrocodilo,
  vestir: vestirCrocodilo,
  criarExtras: criarExtrasDoCrocodilo,
  atualizarExtras: atualizarExtrasDoCrocodilo,
  esconderExtras: esconderExtrasDoCrocodilo,
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.2,
  alturaAMaisDoAlvo: 0.6,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoInicialDaLuta: ESTADO_RONDANDO,
  // Quando os olhos aparecem, a câmera enquadra ele e o jogador (e não o bicho da mira)
  mostrarEscondido: (chefe) => chefe.extras.estaBorbulhando,
  estadoTonto: ESTADO_TONTO,
  cara: {
    semContorno: true, junta: (partes) => partes.cabeca, presa: ({ ilustrada }) => ilustrada.olhos[0].g.parent, giro: 0.8, boca: [0, 0, 1.9], galo: { lugar: [0, 0.4, -0.12], raio: 0.14 },
    olhos: [{ lugar: [-0.31, 0.4, 0.14], raio: 0.175 }, { lugar: [0.31, 0.4, 0.14], raio: 0.215 }],
  },
  poseZerada: POSE_ZERADA_DO_CROCODILO,
};

// Visualizador (index.html?visualizar=crocodilo)
const poseDoVisualizador = { ...POSE_ZERADA_DO_CROCODILO };
export function posarCrocodiloNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DO_CROCODILO);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarCrocodilo(partes, poseDoVisualizador, valores.tempoVivo || 0);
  if (partes.ilustrada) vestirCrocodilo(partes, poseDoVisualizador, valores.tempoVivo || 0); // o visual novo
}
export const POSES_DO_CROCODILO_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Emboscada: só os olhos', valores: { afundado: SO_OS_OLHOS_DE_FORA, espia: 1 } },
  { nome: 'Salto da emboscada', valores: { salto: 1, boca: 1 } },
  { nome: 'Aviso: rabada', valores: { raboErguido: 1, rabo: -1, tremor: 1 } },
  { nome: 'Rabada', valores: { raboErguido: 0.35, rabo: 1 } },
  { nome: 'Aviso: giro da morte', valores: { boca: 1, recuo: 1, achatado: 1, tremor: 1, giro: 0.4 } },
  { nome: 'Aviso: chuva de lama', valores: { empinado: 1, boca: 1, tremor: 1, raboErguido: 0.6 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1 } },
  { nome: 'Tonto (de barriga para cima)', valores: { tonta: 1, giro: Math.PI } },
];
