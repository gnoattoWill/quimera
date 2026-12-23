// Moreia, chefe da ilha Vulcânica (versão 1.0.33, etapa R3; ROGUELITE.md 4.3).
// Enguia comprida e suja que vive nos 5 BURACOS da rocha (ilhas.js). Maligna (seção 4): olhos
// pequenos e semicerrados, sobrancelha pesada, bocarra torta com dentes demais; cicatrizes e um
// anzol velho com a linha arrebentada preso no lábio. Cor forte só nos olhos e na boca.
// Modelo segundo o MODELAGEM.md: cabeça por anéis e folhas, corpo mole (corpoDeEnguia.js), contorno
// preto e toon de 2 tons. Olha para +z.
//
// Onde ela está: chefe.x e chefe.z acompanham a CABEÇA (é nela que o tapa bate). No bote a cabeça
// vai longe e o corpo fica esticado até o buraco, "alcance" metros atrás dela.
//
// A luta: ela se esconde, um buraco AVISA (pedrinhas tremendo, fumaça e um clarão), ela sai e:
// - BOTE: recua a cabeça e se lança em linha reta; fica ESTICADA e tonta (é a hora de bater).
//   Uma pedra no caminho segura o bote.
// - RABADA: a cabeça sai longe, rindo, e o RABO sai do buraco perto do jogador, balança e varre em
//   círculo; é preciso PULAR.
// - CAÇADA (só na fase 2): 3 buracos avisam em sequência e ela dá 3 botes, nessa ordem.
// - VULCÕES DO COVIL (fase 3): os buracos cospem brasas (golpesDaFaseFinal.js).
// Dentro do buraco nada a acerta.
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho, montarComMaisLados } from './geometriaFacetada.js';
import { criarCorpoDeEnguia } from './corpoDeEnguia.js';
import {
  adicionarBaba, adicionarCracas, adicionarPelancas, adicionarPresas, adicionarTubo, adicionarVerrugas, colocarPelaPele,
  criarMedidorDeitado, mudarTamanhoEmVolta, seguirPele, COR_DA_CARNE, COR_DA_GENGIVA,
} from './detalhesGrotescos.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { obterSolidos } from './terreno.js';
import { criarFlorDeBrasas, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarVulcoesDoCovil } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, DURACAO_DA_FURIA, TEMPO_TONTO_DA_BATIDA } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.35;
const RAIO_DO_CORPO = 0.75; // metros (para golpes e empurrão)
const VELOCIDADE_DE_VIRAR = 5; // radianos por segundo
// Buracos
const TEMPO_ESCONDIDA_MINIMO = 0.2; // segundos entre um ataque e o aviso do próximo
const TEMPO_ESCONDIDA_MAXIMO = 0.45;
const AVISO_DO_BURACO = 0.75; // (0,9 na 1.0.33)
const BURACOS_PERTO_PARA_SORTEAR = 2; // sai de um dos 2 mais perto do jogador
const DISTANCIA_MINIMA_DO_BURACO = 1.3; // metros: não nasce embaixo do jogador
const TEMPO_SAINDO = 0.3;
const TEMPO_ENTRANDO = 0.35;
// Bote
const AVISO_DO_BOTE = 0.6; // (era 0,8)
const FRACAO_DO_AVISO_MIRANDO = 0.75; // depois disso a direção trava: dá para sair da linha
const TEMPO_DO_BOTE = 0.2;
const ALCANCE_MAXIMO_DO_BOTE = 6; // metros do buraco
const PASSA_DO_JOGADOR = 0.7; // metros: o bote vai um pouco além dele
const RAIO_DA_MORDIDA = 0.95; // metros em volta da cabeça
const FORCA_DO_BOTE = 0.8; // de 0 a 1: o quanto o jogador voa
const CAMBALEIO = 0.07; // radianos para cada lado, tonta depois do bote
// Rabada
const CHANCE_DA_RABADA = 0.35;
const AVISO_DO_RABO = 0.9;
const TEMPO_DA_VARRIDA = 0.8; // segundos para a volta inteira
const ALCANCE_DO_RABO = 3.5; // metros do buraco
const MEIO_ANGULO_DO_RABO = 0.24; // radianos: a grossura do golpe
const FORCA_DO_RABO = 0.6;
const DESCANSO_DEPOIS_DA_RABADA = 0.9; // a cabeça ainda fica para fora
// Caçada (fase 2)
const CHANCE_DA_CACADA = 0.6;
const BOTES_DA_CACADA = 3;
const TEMPO_ENTRE_OS_AVISOS_DA_CACADA = 0.45;
const AVISO_DE_CADA_BOTE_DA_CACADA = 0.45;
const TEMPO_ESTICADA_NA_CACADA = 0.3;
const INTERVALO_DA_FUMACA = 0.28;
// Brasas (versão 1.0.36, pedido do dono: tiros em roda e em espiral, projeteis.js)
const BRASAS_AO_SAIR = 6; // em roda, quando ela rompe o buraco do bote
const BRASAS_AO_SAIR_NA_FASE_2 = 8;
const BRASAS_NA_CACADA = 4;
const VELOCIDADE_DAS_BRASAS = 3.1; // m/s
const TEMPO_ENTRE_BRASAS_DA_RABADA = 0.36; // fase 2: a cabeça cospe um caracol enquanto o rabo varre
const VELOCIDADE_DAS_BRASAS_DA_RABADA = 2.7;
// ========================================

// Cores (escuras e sujas; forte só nos olhos e na boca)
const COR_DAS_COSTAS = 0x6a4f26;
const COR_DA_MANCHA = 0x33240f;
const COR_DA_BARRIGA = 0xa08a56;
const COR_DA_BARBATANA = 0x3c4a2a;
const COR_DA_CABECA_ESCURA = 0x33240f;
const COR_DOS_OLHOS = 0xd8ff2a;
const COR_DO_OLHO_CEGO = 0xc4cdb8;
const COR_DA_PUPILA = 0x1a0a04;
const COR_DA_BOCA = 0xc8141c;
const COR_DOS_DENTES = 0xe6dcb4;
const COR_DAS_CICATRIZES = 0xc0a878;
const COR_DO_FERRO = 0x8c9096;
const COR_DO_CLARAO = 0xff8a20;

const COMPRIMENTO_DO_CORPO = 8; // metros (o que sobra fica dentro do buraco)
const ANEIS_DO_CORPO = 26;
const COMPRIMENTO_DO_RABO = 4.6;
const ANEIS_DO_RABO = 14;
const TAMANHO_DA_CABECA = 1.25;
const FUNDO_DO_BURACO = 3.3; // metros que ela desce para sumir
const CORES_DO_CORPO = { costas: COR_DAS_COSTAS, barriga: COR_DA_BARRIGA, mancha: COR_DA_MANCHA, barbatana: COR_DA_BARBATANA };

// ---------- Modelo ----------

// Peça por anéis deitada: os anéis andam para +z (a frente) e não para cima
const criarPecaDeitada = (aneis) => criarPecaPorAneis(aneis).rotateX(Math.PI / 2);
// Anel cortado na linha da boca. parteDeCima: guarda o que está acima dela (o z do anel aponta para
// baixo depois de deitar a peça)
const anelDaBoca = (raioX, raioY, parteDeCima) => anelRedondo(8, raioX, raioY).map(([x, z]) => [x, parteDeCima ? Math.min(z, 0.02) : Math.max(z, -0.02)]);
// Crânio: comprido, com a testa alta (a corcunda de moreia) e o focinho fino
const criarCranio = () => criarPecaDeitada([
  { y: -0.34, pontos: anelRedondo(8, 0.24, 0.28), luz: 0.9 },
  { y: -0.12, pontos: anelRedondo(8, 0.34, 0.4), luz: 0.95 },
  { y: 0.12, pontos: anelRedondo(8, 0.37, 0.44).map(([x, z]) => [x, Math.min(z, 0.2)]), luz: 1.0 },
  { y: 0.36, pontos: anelDaBoca(0.37, 0.4, true), luz: 1.05 },
  { y: 0.65, pontos: anelDaBoca(0.29, 0.28, true), luz: 1.0 },
  { y: 0.92, pontos: anelDaBoca(0.2, 0.2, true), luz: 1.05 },
  { y: 1.08, pontos: anelDaBoca(0.1, 0.12, true), luz: 1.1 },
]);
// Mandíbula: em relação à junta dela, no fundo da boca
const criarMandibula = () => criarPecaDeitada([
  { y: -0.14, pontos: anelDaBoca(0.27, 0.26, false), luz: 0.85 },
  { y: 0.2, pontos: anelDaBoca(0.31, 0.24, false), luz: 0.9 },
  { y: 0.52, pontos: anelDaBoca(0.24, 0.18, false), luz: 0.95 },
  { y: 0.78, pontos: anelDaBoca(0.13, 0.13, false), luz: 1.0 },
  { y: 0.86, pontos: anelDaBoca(0.05, 0.06, false), luz: 1.0 },
]);
// O vermelho da boca: uma folha no céu da boca e outra na mandíbula
const PONTOS_DO_CEU_DA_BOCA = [[-0.33, -0.035, 0.2], [0.33, -0.035, 0.2], [0.25, -0.035, 0.66], [0.07, -0.035, 1.03], [-0.07, -0.035, 1.03], [-0.25, -0.035, 0.66]];
const PONTOS_DO_CHAO_DA_BOCA = [[-0.27, 0.035, -0.08], [0.27, 0.035, -0.08], [0.2, 0.035, 0.52], [0.04, 0.035, 0.8], [-0.04, 0.035, 0.8], [-0.2, 0.035, 0.52]];
// Dentes demais, tortos: [lado, z, tamanho, inclinação para a frente]
const DENTES_DE_CIMA = [
  [-1, 0.42, 0.11, 0.0], [-1, 0.56, 0.17, 0.03], [-1, 0.7, 0.12, -0.02], [-1, 0.84, 0.2, 0.04], [-1, 0.97, 0.13, 0.03],
  [1, 0.38, 0.14, 0.02], [1, 0.52, 0.1, 0.0], [1, 0.64, 0.19, -0.03], [1, 0.8, 0.12, 0.02], [1, 0.95, 0.18, 0.05],
];
const DENTES_DE_BAIXO = [
  [-1, 0.2, 0.12, 0.02], [-1, 0.38, 0.17, 0.0], [-1, 0.54, 0.11, 0.03], [-1, 0.7, 0.2, 0.04],
  [1, 0.26, 0.16, 0.0], [1, 0.44, 0.11, 0.03], [1, 0.6, 0.18, -0.02], [1, 0.74, 0.13, 0.03],
];
const larguraDeCima = (z) => THREE.MathUtils.lerp(0.36, 0.1, THREE.MathUtils.clamp((z - 0.36) / 0.7, 0, 1));
const larguraDeBaixo = (z) => THREE.MathUtils.lerp(0.3, 0.07, THREE.MathUtils.clamp((z - 0.15) / 0.68, 0, 1));
const criarPontosDoDente = ([lado, z, tamanho, inclinacao], ehDeCima) => {
  const x = lado * (ehDeCima ? larguraDeCima(z) : larguraDeBaixo(z)) * 0.97;
  const sentido = ehDeCima ? -1 : 1;
  // Meio de lado, meio de frente: aparece dos dois jeitos
  return [[x, -sentido * 0.01, z - 0.045], [x - lado * 0.075, -sentido * 0.01, z + 0.045], [x * 0.92, sentido * tamanho, z + inclinacao]];
};
// Olho pequeno e redondo no alto dos lados, com a pálpebra caída e a sobrancelha pesada
const LUGAR_DO_OLHO = [0.27, 0.24, 0.5];
const RAIO_DO_OLHO = 0.085;
const criarOlho = () => criarPecaPorAneis([
  { y: -RAIO_DO_OLHO, pontos: anelRedondo(5, RAIO_DO_OLHO * 0.4, RAIO_DO_OLHO * 0.4) },
  { y: -RAIO_DO_OLHO * 0.45, pontos: anelRedondo(5, RAIO_DO_OLHO, RAIO_DO_OLHO) },
  { y: RAIO_DO_OLHO * 0.45, pontos: anelRedondo(5, RAIO_DO_OLHO, RAIO_DO_OLHO) },
  { y: RAIO_DO_OLHO, pontos: anelRedondo(5, RAIO_DO_OLHO * 0.4, RAIO_DO_OLHO * 0.4) },
]);
// Pupila em risco, virada para a frente e para fora
const criarPontosDaPupila = (lado) => {
  const [x, y, z] = LUGAR_DO_OLHO;
  return [[-0.016, -0.06], [0.016, -0.06], [0.014, 0.03], [-0.014, 0.03]].map(([aoLado, acima]) => [
    lado * (x + RAIO_DO_OLHO * 0.72 - aoLado * 0.7), y + acima, z + RAIO_DO_OLHO * 0.75 + aoLado * 0.7,
  ]);
};
const criarSobrancelha = (lado) => () => criarTuboPorCaminho([
  [lado * 0.3, 0.36, 0.34, 0.035], [lado * 0.33, 0.33, 0.52, 0.06], [lado * 0.22, 0.235, 0.7, 0.035],
], { lados: 5, lado: [0, 1, 0] });
// Narinas de tubo na ponta do focinho (toda moreia tem)
const criarNarina = (lado) => () => criarTuboPorCaminho([[lado * 0.08, 0.1, 0.98, 0.03], [lado * 0.12, 0.17, 1.08, 0.022]], { lados: 4 });
const CICATRIZES = [
  [[0.12, 0.4, 0.2], [0.17, 0.4, 0.18], [0.02, 0.375, 0.52], [-0.02, 0.375, 0.5]],
  [[-0.375, 0.1, 0.16], [-0.375, 0.05, 0.18], [-0.385, 0.16, 0.42], [-0.38, 0.2, 0.4]],
  [[-0.378, 0.24, 0.2], [-0.378, 0.2, 0.22], [-0.385, 0.06, 0.36], [-0.385, 0.08, 0.38]],
];
// Anzol velho no lábio de baixo, com a linha arrebentada
const criarAnzol = () => criarTuboPorCaminho([
  [0.24, 0.1, 0.5, 0.012], [0.33, 0.03, 0.52, 0.02], [0.37, -0.14, 0.52, 0.02], [0.32, -0.25, 0.52, 0.02], [0.24, -0.2, 0.52, 0.006],
], { lados: 4, lado: [0, 0, 1] });
const criarLinhaDoAnzol = () => criarTuboPorCaminho([[0.25, 0.1, 0.5, 0.01], [0.42, 0.02, 0.36, 0.01], [0.46, -0.3, 0.2, 0.008]], { lados: 3, lado: [0, 0, 1] });

// Grossura do corpo, da cabeça para trás: engrossa no pescoço e afina até o fim
function medirRaiosDoCorpo() {
  const raios = [];
  const barbatana = [];
  for (let i = 0; i < ANEIS_DO_CORPO; i++) {
    const fracao = i / (ANEIS_DO_CORPO - 1);
    const pescoco = 0.36 + 0.1 * Math.sin(Math.min(1, fracao * 4) * Math.PI * 0.6);
    raios.push(Math.max(0.03, pescoco * (1 - Math.pow(fracao, 2.4))));
    barbatana.push(i === 0 ? 0 : 0.22 * (1 - fracao * 0.6));
  }
  return { raios, barbatana };
}

// ----- Grotesco (versão 1.0.46) -----
const medirCranio = criarMedidorDeitado([[-0.34, 0.24, 0.28, 0], [-0.12, 0.34, 0.4, 0], [0.12, 0.37, 0.44, 0], [0.36, 0.37, 0.4, 0], [0.65, 0.29, 0.28, 0], [0.92, 0.2, 0.2, 0], [1.08, 0.1, 0.12, 0]]);
// A segunda mandíbula (toda moreia tem uma, na garganta!): dois bicos com dentes na ponta de um
// tubo de carne. Fica escondida lá dentro e avança quando a boca abre (posarMoreia)
function criarSegundaMandibula(opcoes) {
  const junta = criarJunta(0, -0.1, 0);
  adicionarTubo(junta, 'moreia-tuboDaGarganta', COR_DA_CARNE, opcoes, [[0, 0, -0.4, 0.09], [0, 0.01, -0.1, 0.1], [0, 0, 0.1, 0.13], [0, 0, 0.18, 0.1]], { lados: 7, lado: [1, 0, 0] });
  for (const sentido of [-1, 1]) {
    adicionarTubo(junta, 'moreia-bicoDaGarganta-' + sentido, COR_DA_GENGIVA, opcoes, [[0, sentido * 0.05, 0.08, 0.085], [0, sentido * 0.12, 0.24, 0.07], [0, sentido * 0.1, 0.38, 0.045], [0, sentido * 0.06, 0.45, 0.015]], { lados: 6, lado: [1, 0, 0] });
    adicionarPresas(junta, 'moreia-garganta-' + sentido, COR_DOS_DENTES, opcoes, [
      [[-0.045, sentido * 0.08, 0.3], [-0.05, -sentido * 0.03, 0.36], 0.017], [[0.045, sentido * 0.08, 0.34], [0.05, -sentido * 0.02, 0.41], 0.017], [[0, sentido * 0.07, 0.42], [0, -sentido * 0.05, 0.5], 0.018], [[0.05, sentido * 0.08, 0.24], [0.05, -sentido * 0.01, 0.28], 0.014],
    ]);
  }
  return junta;
}
function adicionarGrotescoDaMoreia(cabeca, mandibula, opcoes) {
  for (const lado of [-1, 1]) {
    // Gengiva inchada por cima da raiz dos dentes
    adicionarTubo(cabeca, 'moreia-gengivaDeCima-' + lado, COR_DA_GENGIVA, opcoes, [0.3, 0.45, 0.6, 0.76, 0.9, 1.02].map((z, i) => [lado * larguraDeCima(z) * 0.98, -0.012, z, [0.02, 0.042, 0.03, 0.044, 0.032, 0.03][i]]));
    adicionarTubo(mandibula, 'moreia-gengivaDeBaixo-' + lado, COR_DA_GENGIVA, opcoes, [0.12, 0.28, 0.45, 0.62, 0.78].map((z, i) => [lado * larguraDeBaixo(z) * 0.98, 0.012, z, [0.02, 0.04, 0.03, 0.042, 0.026][i]]));
    // Pele solta: dobras que caem da nuca até o papo
    [-0.22, -0.06, 0.08].forEach((z, i) => adicionarTubo(cabeca, 'moreia-dobra-' + lado + '-' + i, COR_DAS_COSTAS, opcoes,
      seguirPele(medirCranio, [[lado * 0.75, z + 0.06, 0.012], [lado * 1.25, z, 0.045], [lado * 1.8, z - 0.04, 0.06], [lado * 2.5, z - 0.05, 0.075], [lado * 3.1, z - 0.04, 0.06]], 1.02)));
  }
  // Papo de pele pendurado embaixo da mandíbula
  adicionarPelancas(mandibula, 'moreia', COR_DA_BARRIGA, opcoes, [
    [[0.05, -0.2, 0.02], [0.1, -1, -0.1], [0.15, 0.24, 0.13]], [[-0.07, -0.19, 0.24], [-0.15, -1, 0], [0.12, 0.17, 0.12]], [[0.06, -0.15, 0.44], [0.1, -1, 0], [0.09, 0.13, 0.1]],
  ]);
  // Presas por fora do lábio, cada uma para um lado
  adicionarPresas(cabeca, 'moreia-deCima', COR_DOS_DENTES, opcoes, [
    [[-0.17, -0.01, 0.88], [-0.24, -0.3, 0.98], 0.034, -0.03], [[0.13, -0.01, 0.96], [0.14, -0.34, 1.08], 0.036, 0.03], [[0.3, -0.01, 0.58], [0.38, -0.22, 0.6], 0.028, 0.03], [[-0.33, -0.01, 0.46], [-0.4, -0.18, 0.44], 0.026, -0.03],
  ]);
  adicionarPresas(mandibula, 'moreia-deBaixo', COR_DOS_DENTES, opcoes, [
    [[-0.12, 0.01, 0.76], [-0.2, 0.3, 0.86], 0.034, -0.03], [[0.19, 0.01, 0.6], [0.29, 0.25, 0.62], 0.03, 0.04], [[-0.25, 0.01, 0.3], [-0.35, 0.2, 0.28], 0.028, -0.03], [[0.04, 0.01, 0.84], [0.05, 0.2, 0.97], 0.028, 0.02],
  ]);
  // (presa no lábio de cima: na mandíbula ela deitaria junto quando a boca abre)
  adicionarBaba(cabeca, 'moreia', opcoes, [[0.21, -0.03, 0.86, 0.34, 0.02], [-0.36, -0.03, 0.46, 0.26, 0.018], [-0.13, -0.03, 1.02, 0.2, 0.015]]);
  adicionarVerrugas(cabeca, COR_DAS_CICATRIZES, opcoes, colocarPelaPele(medirCranio, [[0.3, 0.42, 0.045], [-0.35, 0.3, 0.06], [-0.15, 0.62, 0.034], [0.6, 0.12, 0.05], [1.35, 0.3, 0.04], [-1.3, 0.62, 0.03], [0.4, 0.8, 0.026], [-0.5, 0.86, 0.034], [-1.2, 0.0, 0.05]]));
  adicionarCracas(cabeca, opcoes, colocarPelaPele(medirCranio, [[0.2, -0.05, 0.08], [0.5, -0.15, 0.055], [-0.1, 0.08, 0.05], [-0.75, -0.1, 0.065], [1.1, -0.12, 0.05]]));
}

export function criarModeloDaMoreia(opcoes = {}) {
  const { raios, barbatana } = medirRaiosDoCorpo();
  const corpo = criarCorpoDeEnguia({ raios, alturasDaBarbatana: barbatana, cores: CORES_DO_CORPO }, opcoes);
  const modelo = new THREE.Group();
  modelo.add(corpo.grupo);
  const { cabeca, mandibula, segundaMandibula } = montarComMaisLados(() => montarCabeca(opcoes));
  modelo.add(cabeca);
  const partes = { corpo, cabeca, mandibula, segundaMandibula };
  posarMoreia(partes, { ...POSE_ZERADA_DA_MOREIA, subida: 1 }, 0);
  return { modelo, partes };
}

function montarCabeca(opcoes) {
  const pele = obterMaterial(COR_DAS_COSTAS, opcoes);
  const escura = obterMaterial(COR_DA_CABECA_ESCURA, opcoes);
  const vermelho = obterMaterial(COR_DA_BOCA, opcoes);
  const dentes = obterMaterial(COR_DOS_DENTES, opcoes);
  const cabeca = criarJunta(0, 0, 0);
  adicionarPecaComContorno(cabeca, 'moreia-cranio', criarCranio, pele, opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(cabeca, 'moreia-ceuDaBoca', PONTOS_DO_CEU_DA_BOCA, vermelho, opcoes, 1.0, [0, 0.004, 0]);
  DENTES_DE_CIMA.forEach((dente, i) => adicionarFolhaComContorno(cabeca, 'moreia-denteDeCima-' + i, criarPontosDoDente(dente, true), dentes, opcoes, 1.3, [-dente[0] * 0.006, 0, 0]));
  const [olhoX, olhoY, olhoZ] = LUGAR_DO_OLHO;
  for (const lado of [-1, 1]) {
    // O olho do lado 1 é cego: inchado, leitoso e sem pupila (versão 1.0.46)
    const ehCego = lado > 0;
    const primeiraDoOlho = cabeca.children.length;
    adicionarPecaComContorno(cabeca, 'moreia-olho', criarOlho, ehCego ? obterMaterial(COR_DO_OLHO_CEGO, opcoes, { brilho: 0x4a5048 }) : obterMaterial(COR_DOS_OLHOS, opcoes, { brilho: 0x5a6a00 }), opcoes, CONTORNO_DOS_DETALHES, lado * olhoX, olhoY, olhoZ);
    if (!ehCego) adicionarFolhaComContorno(cabeca, 'moreia-pupila-' + lado, criarPontosDaPupila(lado), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
    adicionarPecaComContorno(cabeca, 'moreia-sobrancelha-' + lado, criarSobrancelha(lado), escura, opcoes, CONTORNO_DOS_DETALHES);
    mudarTamanhoEmVolta(cabeca, primeiraDoOlho, [lado * olhoX, olhoY, olhoZ], ehCego ? 1.45 : 0.95);
    adicionarPecaComContorno(cabeca, 'moreia-narina-' + lado, criarNarina(lado), escura, opcoes, CONTORNO_DOS_DETALHES);
  }
  const cicatriz = obterMaterial(COR_DAS_CICATRIZES, opcoes);
  CICATRIZES.forEach((pontos, i) => adicionarFolhaComContorno(cabeca, 'moreia-cicatriz-' + i, pontos, cicatriz, opcoes, 1.0, [0, 0, 0]));

  const mandibula = criarJunta(0, -0.05, 0.16);
  adicionarPecaComContorno(mandibula, 'moreia-mandibula', criarMandibula, obterMaterial(COR_DA_BARRIGA, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarFolhaComContorno(mandibula, 'moreia-chaoDaBoca', PONTOS_DO_CHAO_DA_BOCA, vermelho, opcoes, 1.0, [0, -0.004, 0]);
  DENTES_DE_BAIXO.forEach((dente, i) => adicionarFolhaComContorno(mandibula, 'moreia-denteDeBaixo-' + i, criarPontosDoDente(dente, false), dentes, opcoes, 1.3, [-dente[0] * 0.006, 0, 0]));
  adicionarPecaComContorno(mandibula, 'moreia-anzol', criarAnzol, obterMaterial(COR_DO_FERRO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  adicionarPecaComContorno(mandibula, 'moreia-linha', criarLinhaDoAnzol, obterMaterial(COR_DOS_DENTES, opcoes), opcoes, 0);
  cabeca.add(mandibula);
  adicionarGrotescoDaMoreia(cabeca, mandibula, opcoes);
  const segundaMandibula = criarSegundaMandibula(opcoes);
  cabeca.add(segundaMandibula);
  juntarPecasParadas(cabeca);
  cabeca.scale.setScalar(TAMANHO_DA_CABECA);
  return { cabeca, mandibula, segundaMandibula };
}

// ---------- Pose ----------
// subida: 0 (dentro do buraco) a 1 (para fora); alcance: metros da cabeça até o buraco (bote);
// recuo: puxa a cabeça para trás (aviso do bote); boca: 0 a 1 aberta; tremor; as outras são as da
// base (chefes.js): provocacao, riso, furia, tonta (voando para o mar: o corpo inteiro chicoteia).
export const POSE_ZERADA_DA_MOREIA = {
  subida: 0, alcance: 0, recuo: 0, boca: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
};

const AMOSTRAS_DA_CURVA = 20;
const amostras = new Float32Array((AMOSTRAS_DA_CURVA + 1) * 4); // z, y, distância até a cabeça, livre

// Ponto da curva de Bézier (4 pontos de controle) no plano da frente (z) e da altura (y)
const misturarCurva = (a, b, c, d, t) => {
  const s = 1 - t;
  return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d;
};

export function posarMoreia(partes, pose, tempo = 0) {
  const { corpo, cabeca, mandibula } = partes;
  const { lerp } = THREE.MathUtils;
  const buracoZ = -pose.alcance;
  const esticada = Math.min(1, pose.alcance / 1.5);
  const recuo = pose.recuo * (1 - esticada);
  const emPe = 1 - esticada;
  const descida = -(1 - Math.min(1, pose.subida)) * FUNDO_DO_BURACO;
  const tremida = Math.sin(tempo * 55) * 0.035 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 28) * 0.06 * pose.riso;

  // A curva sai do buraco e vai até a nuca: em pé é um "S" ameaçador; no bote, quase reta
  const inicioY = -0.3;
  const controle1Z = buracoZ + lerp(lerp(-0.1, 0.5, recuo), 0, esticada);
  const controle1Y = lerp(lerp(1.2, 0.95, recuo), 1.0, esticada);
  const controle2Z = lerp(buracoZ + lerp(-1.0, -1.9, recuo), buracoZ * 0.55, esticada);
  const controle2Y = lerp(lerp(2.1, 1.95, recuo) + pose.furia * 0.5, 0.75, esticada);
  const nucaZ = lerp(buracoZ + lerp(0.15, -0.35, recuo) - pose.furia * 0.2, -0.6, esticada);
  const nucaY = lerp(lerp(1.65, 1.4, recuo) + pose.furia * 0.45 + pose.provocacao * 0.15, 0.42, esticada) + risada + tremida;
  // Amostras da nuca para trás, medindo o comprimento
  let distancia = 0;
  for (let i = 0; i <= AMOSTRAS_DA_CURVA; i++) {
    const t = 1 - i / AMOSTRAS_DA_CURVA;
    const z = misturarCurva(buracoZ, controle1Z, controle2Z, nucaZ, t);
    const y = misturarCurva(inicioY, controle1Y, controle2Y, nucaY, t);
    if (i > 0) distancia += Math.hypot(z - amostras[i * 4 - 4], y - amostras[i * 4 - 3]);
    amostras[i * 4] = z;
    amostras[i * 4 + 1] = y;
    amostras[i * 4 + 2] = distancia;
  }

  const pontos = corpo.pontos;
  const voando = Math.min(1, pose.tonta);
  let amostra = 1;
  for (let i = 0; i < ANEIS_DO_CORPO; i++) {
    const daNuca = (i / (ANEIS_DO_CORPO - 1)) * COMPRIMENTO_DO_CORPO;
    let x = 0;
    let y;
    let z;
    if (daNuca >= distancia) {
      // O que sobra do corpo desce reto pelo buraco
      z = buracoZ;
      y = inicioY - (daNuca - distancia);
    } else {
      while (amostra < AMOSTRAS_DA_CURVA && amostras[amostra * 4 + 2] < daNuca) amostra += 1;
      const comeco = amostras[amostra * 4 - 2];
      const fracao = (daNuca - comeco) / (amostras[amostra * 4 + 2] - comeco || 1);
      z = lerp(amostras[amostra * 4 - 4], amostras[amostra * 4], fracao);
      y = lerp(amostras[amostra * 4 - 3], amostras[amostra * 4 + 1], fracao);
      // Balança como uma cobra: mais perto da cabeça, nada na boca do buraco
      const soltura = 1 - daNuca / distancia;
      x = Math.sin(tempo * 2.2 - daNuca * 1.1) * 0.16 * soltura * lerp(0.35, 1, emPe) + Math.sin(tempo * 40) * 0.03 * pose.tremor;
    }
    y += descida;
    if (voando > 0) {
      // Arrancada do buraco: o corpo inteiro atrás da cabeça, chicoteando
      x = lerp(x, Math.sin(daNuca * 1.1 - tempo * 9) * 0.5, voando);
      y = lerp(y, 0.9 + Math.sin(daNuca * 1.3 - tempo * 7) * 0.4, voando);
      z = lerp(z, 1.2 - daNuca * 0.75, voando);
    }
    pontos[i * 3] = x;
    pontos[i * 3 + 1] = y;
    pontos[i * 3 + 2] = z;
  }
  corpo.atualizar();

  // A cabeça fica na nuca; inclinação positiva olha para baixo
  cabeca.position.set(pontos[0], pontos[1], pontos[2]);
  const inclinacao = lerp(lerp(0.3, 0.05, recuo), 0.1, esticada) - pose.furia * 0.75 - pose.riso * 0.35 * emPe + risada;
  cabeca.rotation.set(inclinacao * (1 - voando), Math.sin(tempo * 1.4) * 0.1 * emPe * (1 - recuo), 0.09 + Math.sin(tempo * 1.7) * 0.07 * emPe + tremida);
  const abertura = Math.max(pose.boca, pose.furia, pose.riso * (0.45 + 0.25 * Math.sin(tempo * 28)), pose.tonta * 0.7);
  mandibula.rotation.x = 0.1 + 0.05 * Math.sin(tempo * 3) + abertura * 0.75;
  // Só sai da garganta com a boca bem aberta, e morde o ar
  const saida = Math.max(0, abertura - 0.3) / 0.7;
  partes.segundaMandibula.position.z = -0.2 + saida * (0.62 + 0.06 * Math.sin(tempo * 14));
  partes.segundaMandibula.rotation.x = abertura * 0.34;
}

// ---------- Rabo, avisos dos buracos e a marca da rabada ----------

function criarExtrasDaMoreia(cena, opcoes) {
  // Rabo: do fim (a ponta) para a raiz, dentro do buraco
  const raios = [];
  const barbatana = [];
  for (let i = 0; i < ANEIS_DO_RABO; i++) {
    const fracao = i / (ANEIS_DO_RABO - 1);
    raios.push(0.04 + 0.27 * Math.pow(fracao, 0.7));
    barbatana.push(0.26 - 0.08 * fracao);
  }
  const rabo = criarCorpoDeEnguia({ raios, alturasDaBarbatana: barbatana, lados: 8, cores: CORES_DO_CORPO }, opcoes);
  rabo.grupo.visible = false;
  cena.add(rabo.grupo);
  // Marca no chão: até onde o rabo alcança
  const materialDaMarca = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: COR_DO_CLARAO, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const marca = new THREE.Mesh(new THREE.RingGeometry(ALCANCE_DO_RABO - 0.14, ALCANCE_DO_RABO, 48).rotateX(-Math.PI / 2), materialDaMarca);
  marca.visible = false;
  cena.add(marca);
  // Avisos: um clarão no fundo do buraco e pedrinhas pulando em volta. Um por bote da caçada.
  const avisos = [];
  const materialDoClarao = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: COR_DO_CLARAO, side: THREE.DoubleSide }));
  const criarPedrinha = () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(5, 0.1, 0.09) }, { y: 0.09, pontos: anelRedondo(5, 0.11, 0.1) }, { y: 0.15, pontos: anelRedondo(5, 0.05, 0.05) },
  ]);
  for (let i = 0; i < BOTES_DA_CACADA; i++) {
    const grupo = new THREE.Group();
    const clarao = new THREE.Mesh(new THREE.CircleGeometry(0.62, 12).rotateX(-Math.PI / 2), materialDoClarao);
    clarao.position.y = 0.12;
    grupo.add(clarao);
    const pedrinhas = [];
    for (let k = 0; k < 7; k++) {
      const pedrinha = new THREE.Group();
      adicionarPecaComContorno(pedrinha, 'moreia-pedrinha', criarPedrinha, obterMaterial(0x7a6a68, opcoes), opcoes, CONTORNO_DOS_DETALHES);
      const angulo = (k / 7) * Math.PI * 2;
      pedrinha.position.set(Math.sin(angulo) * 0.92, 0.12, Math.cos(angulo) * 0.92);
      grupo.add(pedrinha);
      pedrinhas.push(pedrinha);
    }
    grupo.visible = false;
    cena.add(grupo);
    avisos.push({ grupo, clarao, pedrinhas, tempo: 0, tempoAteAFumaca: 0 });
  }
  return { rabo, marca, avisos, golpeDoRabo: { ativo: false, x: 0, z: 0, tempo: 0, angulo: 0, sentido: 1, jaAcertou: false, varrendo: false } };
}

function esconderExtrasDaMoreia(chefe) {
  const extras = chefe.extras;
  for (const aviso of extras.avisos) aviso.grupo.visible = false;
  esconderRabo(extras);
}
function esconderRabo(extras) {
  extras.golpeDoRabo.ativo = false;
  extras.rabo.grupo.visible = false;
  extras.marca.visible = false;
}

// O buraco começa a avisar (numero: qual dos 3 avisos usar)
function avisarNoBuraco(chefe, buraco, numero = 0) {
  const aviso = chefe.extras.avisos[numero];
  aviso.grupo.position.set(buraco.x, 0, buraco.z);
  aviso.grupo.visible = true;
  aviso.tempo = 0;
  aviso.tempoAteAFumaca = 0;
  chefe.contexto.efeitos.ronco();
}
function pararAviso(chefe, numero = 0) {
  chefe.extras.avisos[numero].grupo.visible = false;
}

function atualizarExtrasDaMoreia(chefe, segundos) {
  const extras = chefe.extras;
  if (chefe.foiDerrotado) {
    esconderExtrasDaMoreia(chefe); // o rabo não continua varrendo
    return;
  }
  for (const aviso of extras.avisos) {
    if (!aviso.grupo.visible) continue;
    aviso.tempo += segundos;
    aviso.clarao.scale.setScalar(0.75 + 0.25 * Math.sin(aviso.tempo * 18));
    aviso.pedrinhas.forEach((pedrinha, k) => {
      pedrinha.position.y = 0.12 + Math.abs(Math.sin(aviso.tempo * 19 + k * 1.7)) * 0.2;
      pedrinha.rotation.y = aviso.tempo * 6 + k;
    });
    aviso.tempoAteAFumaca -= segundos;
    if (aviso.tempoAteAFumaca <= 0) {
      aviso.tempoAteAFumaca = INTERVALO_DA_FUMACA;
      chefe.contexto.efeitos.poeira(aviso.grupo.position.x, 0.3, aviso.grupo.position.z, 0.7);
    }
  }
  if (extras.golpeDoRabo.ativo) atualizarRabo(chefe, segundos);
}

// Rabo: sobe e balança (aviso), deita e varre uma volta inteira (começa do lado oposto ao jogador),
// e volta para o buraco. Anda no tempo do chefe (mais rápido na fase 2)
function atualizarRabo(chefe, segundos) {
  const extras = chefe.extras;
  const golpe = extras.golpeDoRabo;
  golpe.tempo += segundos * chefe.multiplicadorDeVelocidade;
  const depoisDoAviso = golpe.tempo - AVISO_DO_RABO;
  const jogador = chefe.contexto.posicaoDoJogador;
  const anguloDoJogador = Math.atan2(jogador.x - golpe.x, jogador.z - golpe.z);
  let deitado = 0;
  let subida = Math.min(1, golpe.tempo / 0.3);
  if (depoisDoAviso < 0) {
    golpe.angulo = anguloDoJogador + Math.PI;
    deitado = Math.max(0, 1 + depoisDoAviso / 0.2);
    extras.marca.material.opacity = 0.35 + 0.35 * Math.sin(golpe.tempo * 14);
  } else if (depoisDoAviso < TEMPO_DA_VARRIDA) {
    if (!golpe.varrendo) {
      golpe.varrendo = true;
      chefe.contexto.efeitos.soco();
    }
    deitado = 1;
    golpe.angulo += (golpe.sentido * Math.PI * 2 * segundos * chefe.multiplicadorDeVelocidade) / TEMPO_DA_VARRIDA;
    golpe.tempoAteAPoeira = (golpe.tempoAteAPoeira ?? 0) - segundos;
    if (golpe.tempoAteAPoeira <= 0) {
      golpe.tempoAteAPoeira = 0.16;
      chefe.contexto.efeitos.poeira(golpe.x + Math.sin(golpe.angulo) * 2.8, 0.1, golpe.z + Math.cos(golpe.angulo) * 2.8, 0.6);
    }
    const diferenca = Math.atan2(Math.sin(anguloDoJogador - golpe.angulo), Math.cos(anguloDoJogador - golpe.angulo));
    const distancia = Math.hypot(jogador.x - golpe.x, jogador.z - golpe.z);
    if (!golpe.jaAcertou && distancia < ALCANCE_DO_RABO && Math.abs(diferenca) < MEIO_ANGULO_DO_RABO && !chefe.contexto.jogadorEstaNoAr()) {
      golpe.jaAcertou = tentarAcertarJogador(chefe, golpe.x, golpe.z, FORCA_DO_RABO);
    }
  } else {
    const saida = (depoisDoAviso - TEMPO_DA_VARRIDA) / 0.35;
    if (saida >= 1) {
      esconderRabo(extras);
      return;
    }
    deitado = 1 - Math.min(1, saida * 1.6);
    subida = 1 - saida;
    extras.marca.visible = false;
  }
  const { rabo } = extras;
  rabo.grupo.position.set(golpe.x, 0, golpe.z);
  rabo.grupo.rotation.y = golpe.angulo;
  curvarRabo(rabo, golpe, deitado, subida);
}
// A forma do rabo. deitado: 0 (em pé, balançando) a 1 (varrendo); subida: 0 (dentro do buraco) a 1
export function curvarRabo(rabo, golpe, deitado, subida) {
  const parteDeFora = lerpNumero(2.4, ALCANCE_DO_RABO + 0.3, deitado);
  for (let i = 0; i < ANEIS_DO_RABO; i++) {
    const daRaiz = parteDeFora - (i / (ANEIS_DO_RABO - 1)) * COMPRIMENTO_DO_RABO;
    const fora = Math.max(0, daRaiz);
    const fracao = fora / parteDeFora;
    // Em pé balança para os lados; varrendo, a ponta fica para trás do giro
    const balanco = Math.sin(golpe.tempo * 9 - fora) * 0.35 * fracao * (1 - deitado);
    const atraso = golpe.varrendo ? -golpe.sentido * 0.8 * fracao * fracao * deitado : 0;
    const alturaDeitado = Math.min(0.3, 0.3 * fora * 3);
    rabo.pontos[i * 3] = balanco + atraso;
    rabo.pontos[i * 3 + 1] = (daRaiz < 0 ? daRaiz : lerpNumero(fora, alturaDeitado, deitado)) - (1 - subida) * 2.8;
    rabo.pontos[i * 3 + 2] = fora * lerpNumero(0.12 * fracao, 1, deitado);
  }
  rabo.atualizar();
}
const lerpNumero = THREE.MathUtils.lerp;

// ---------- Buracos ----------

const medirDistancia = (buraco, ponto) => Math.hypot(buraco.x - ponto.x, buraco.z - ponto.z);

// Um dos buracos mais perto do jogador (nem embaixo dele, nem o de agora)
function sortearBuracoPerto(chefe) {
  const jogador = chefe.contexto.posicaoDoJogador;
  const candidatos = chefe.contexto.buracos
    .filter((buraco) => buraco !== chefe.buraco && medirDistancia(buraco, jogador) >= DISTANCIA_MINIMA_DO_BURACO)
    .sort((a, b) => medirDistancia(a, jogador) - medirDistancia(b, jogador));
  return candidatos[Math.floor(Math.random() * Math.min(BURACOS_PERTO_PARA_SORTEAR, candidatos.length))];
}
export function acharBuracoMaisLonge(buracos, ponto) {
  return buracos.reduce((melhor, buraco) => (medirDistancia(buraco, ponto) > medirDistancia(melhor, ponto) ? buraco : melhor));
}

function irParaOBuraco(chefe, buraco) {
  chefe.buraco = buraco;
  colocarCabeca(chefe, 0);
}
// A cabeça a "alcance" metros do buraco, na direção para onde ela olha (a pose anda junto, na hora)
function colocarCabeca(chefe, alcance) {
  chefe.x = chefe.buraco.x + Math.sin(chefe.angulo) * alcance;
  chefe.z = chefe.buraco.z + Math.cos(chefe.angulo) * alcance;
  chefe.pose.alcance = alcance;
  chefe.poseAlvo.alcance = alcance;
}
function definirEscondida(chefe, estaEscondida) {
  chefe.estaEscondido = estaEscondida;
  chefe.podeSerAcertado = !estaEscondida;
}

// Até onde o bote vai: um pouco além do jogador, sem sair da ilha nem atravessar pedra
function medirAlcanceDoBote(chefe) {
  const { buraco, contexto } = chefe;
  const direcaoX = Math.sin(chefe.angulo);
  const direcaoZ = Math.cos(chefe.angulo);
  let alcance = THREE.MathUtils.clamp(medirDistancia(buraco, contexto.posicaoDoJogador) + PASSA_DO_JOGADOR, 2, ALCANCE_MAXIMO_DO_BOTE);
  const centro = contexto.centroDaIlha;
  while (alcance > 1 && Math.hypot(buraco.x + direcaoX * alcance - centro.x, buraco.z + direcaoZ * alcance - centro.z) > RAIO_DA_ILHA - 0.6) alcance -= 0.2;
  let bateEmPedra = false;
  for (const solido of obterSolidos()) {
    const relativoX = solido.x - buraco.x;
    const relativoZ = solido.z - buraco.z;
    const aoLongo = relativoX * direcaoX + relativoZ * direcaoZ;
    const deLado = Math.abs(relativoX * direcaoZ - relativoZ * direcaoX);
    const raio = (solido.raio || 0) + 0.35;
    if (aoLongo <= 0 || deLado >= raio) continue;
    const entrada = aoLongo - Math.sqrt(raio * raio - deLado * deLado);
    if (entrada >= alcance) continue;
    alcance = Math.max(0.6, entrada);
    bateEmPedra = true;
  }
  return { alcance, bateEmPedra };
}

// ---------- Estados de luta (máquina de estados) ----------
// chefe.botesDaCacada: os buracos que faltam na caçada (vazio = ataque comum)

// Dentro da rocha, indo para outro buraco: escolhe o próximo ataque
const ESTADO_ESCONDIDA = {
  nome: 'escondida',
  entrar(chefe) {
    definirEscondida(chefe, true);
    chefe.botesDaCacada = [];
    chefe.dados.espera = sortearEntre(TEMPO_ESCONDIDA_MINIMO, TEMPO_ESCONDIDA_MAXIMO);
  },
  atualizar(chefe) {
    if (chefe.tempoNoEstado < chefe.dados.espera) return;
    const jogador = chefe.contexto.posicaoDoJogador;
    // O golpe que a deixa tonta é com o corpo (versão 1.0.60): o bote
    const { precisaDeGolpeFisico } = chefe;
    if (!precisaDeGolpeFisico && ehHoraDoGolpeFinal(chefe)) {
      chefe.ultimoAtaque = 'vulcoes';
      irParaOBuraco(chefe, sortearBuracoPerto(chefe));
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BURACO);
      return;
    }
    if (!precisaDeGolpeFisico && chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
      chefe.ultimoAtaque = 'flor';
      irParaOBuraco(chefe, sortearBuracoPerto(chefe));
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BURACO);
      return;
    }
    if (!precisaDeGolpeFisico && chefe.fase >= 2 && chefe.ultimoAtaque !== 'cacada' && Math.random() < CHANCE_DA_CACADA) {
      chefe.ultimoAtaque = 'cacada';
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DA_CACADA);
      return;
    }
    const buracoDoRabo = sortearBuracoPerto(chefe);
    const podeRabada = !precisaDeGolpeFisico && chefe.ultimoAtaque !== 'rabada' && medirDistancia(buracoDoRabo, jogador) < ALCANCE_DO_RABO;
    if (podeRabada && Math.random() < CHANCE_DA_RABADA) {
      chefe.ultimoAtaque = 'rabada';
      chefe.buracoDoRabo = buracoDoRabo;
      irParaOBuraco(chefe, acharBuracoMaisLonge(chefe.contexto.buracos, buracoDoRabo));
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BURACO);
      return;
    }
    chefe.ultimoAtaque = 'bote';
    irParaOBuraco(chefe, buracoDoRabo);
    mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BURACO);
  },
};

// O buraco avisa: pedrinhas, fumaça e clarão
const ESTADO_AVISO_DO_BURACO = {
  nome: 'avisoDoBuraco',
  entrar(chefe) {
    avisarNoBuraco(chefe, chefe.buraco);
  },
  atualizar(chefe) {
    chefe.angulo = medirAteOJogador(chefe).angulo;
    if (chefe.tempoNoEstado < AVISO_DO_BURACO) return;
    pararAviso(chefe);
    if (chefe.ultimoAtaque === 'flor' || chefe.ultimoAtaque === 'vulcoes') sairDoBuraco(chefe);
    mudarDeEstadoDoChefe(chefe, { rabada: ESTADO_RABADA, flor: ESTADO_FLOR, vulcoes: ESTADO_VULCOES }[chefe.ultimoAtaque] || ESTADO_AVISO_DO_BOTE);
  },
};

function sairDoBuraco(chefe) {
  definirEscondida(chefe, false);
  const efeitos = chefe.contexto.efeitos;
  efeitos.poeira(chefe.x, 0.3, chefe.z, 1.2);
  efeitos.ondaNoChao(chefe.x, 0, chefe.z);
}

// Bote: sai, recua a cabeça de boca aberta e treme...
const ESTADO_AVISO_DO_BOTE = {
  nome: 'avisoDoBote',
  entrar(chefe) {
    sairDoBuraco(chefe);
    const quantidade = chefe.estaNaCacada ? BRASAS_NA_CACADA : chefe.fase >= 2 ? BRASAS_AO_SAIR_NA_FASE_2 : BRASAS_AO_SAIR;
    // Um vão fica bem na direção do jogador: quem não anda de lado passa entre duas brasas
    chefe.contexto.projeteis.soltarRoda('brasa', chefe.x, chefe.z, quantidade, VELOCIDADE_DAS_BRASAS, chefe.angulo + Math.PI / quantidade, 0.6);
    chefe.contexto.efeitos.projeteis();
  },
  atualizar(chefe, segundos) {
    const duracao = chefe.botesDaCacada.length > 0 || chefe.estaNaCacada ? AVISO_DE_CADA_BOTE_DA_CACADA : AVISO_DO_BOTE;
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.recuo = 1;
    chefe.poseAlvo.boca = 0.6;
    if (chefe.tempoNoEstado < duracao * FRACAO_DO_AVISO_MIRANDO) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    else chefe.poseAlvo.tremor = 1;
    if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, ESTADO_BOTE);
  },
};
// ...e se lança em linha reta
const ESTADO_BOTE = {
  nome: 'bote',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, medirAlcanceDoBote(chefe));
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe) {
    const { dados, contexto } = chefe;
    const fracao = Math.min(1, chefe.tempoNoEstado / TEMPO_DO_BOTE);
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.boca = fracao < 1 ? 1 : 0;
    colocarCabeca(chefe, dados.alcance * fracao);
    const jogador = contexto.posicaoDoJogador;
    if (!dados.jaAcertou && Math.hypot(jogador.x - chefe.x, jogador.z - chefe.z) < RAIO_DA_MORDIDA) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.buraco.x, chefe.buraco.z, FORCA_DO_BOTE);
    }
    if (fracao < 1) return;
    contexto.efeitos.poeira(chefe.x, 0.2, chefe.z, 0.9);
    contexto.efeitos.tremer(dados.bateEmPedra ? 0.3 : 0.12);
    if (dados.bateEmPedra) contexto.efeitos.soco();
    if (chefe.botesDaCacada.length > 0) mudarDeEstadoDoChefe(chefe, ESTADO_ESTICADA);
    else mudarDeEstadoDoChefe(chefe, dados.bateEmPedra ? ESTADO_TONTA_DA_BATIDA : ESTADO_TONTA);
  },
};
// Depois do bote (na caçada, só do último) ela fica tonta, esticada para fora e cambaleando (versão 1.0.55)
const criarEsticadaTonta = (duracao) => criarEstadoTonto({
  duracao,
  posar(chefe) {
    chefe.dados.anguloDoCorpo ??= chefe.angulo;
    chefe.angulo = chefe.dados.anguloDoCorpo + Math.sin(chefe.tempoNoEstado * 5) * CAMBALEIO;
    Object.assign(chefe.poseAlvo, { subida: 1, boca: 0.45 });
    colocarCabeca(chefe, chefe.pose.alcance);
  },
  lerProximo: () => ESTADO_ENTRANDO,
});
const ESTADO_TONTA = criarEsticadaTonta();
const ESTADO_TONTA_DA_BATIDA = criarEsticadaTonta(TEMPO_TONTO_DA_BATIDA);
// No meio da caçada: esticada só um instante
const ESTADO_ESTICADA = {
  nome: 'esticada',
  tempoReal: true,
  atualizar(chefe) {
    chefe.poseAlvo.subida = 1;
    colocarCabeca(chefe, chefe.pose.alcance);
    if (chefe.tempoNoEstado >= TEMPO_ESTICADA_NA_CACADA) mudarDeEstadoDoChefe(chefe, ESTADO_ENTRANDO);
  },
};
// Puxa o corpo de volta e some no buraco
const ESTADO_ENTRANDO = {
  nome: 'entrando',
  entrar(chefe) {
    chefe.dados.alcance = chefe.pose.alcance;
  },
  atualizar(chefe) {
    const fracao = Math.min(1, chefe.tempoNoEstado / TEMPO_ENTRANDO);
    colocarCabeca(chefe, chefe.dados.alcance * (1 - fracao));
    chefe.poseAlvo.subida = fracao < 0.6 ? 1 : 0;
    if (chefe.tempoNoEstado < TEMPO_ENTRANDO + 0.2) return;
    if (chefe.botesDaCacada.length > 0) {
      proximoBoteDaCacada(chefe);
      return;
    }
    chefe.estaNaCacada = false;
    mudarDeEstadoDoChefe(chefe, ESTADO_ESCONDIDA);
  },
};

// Rabada: a cabeça sai longe, rindo, enquanto o rabo varre do outro buraco
const ESTADO_RABADA = {
  nome: 'rabada',
  entrar(chefe) {
    sairDoBuraco(chefe);
    const golpe = chefe.extras.golpeDoRabo;
    Object.assign(golpe, {
      ativo: true, x: chefe.buracoDoRabo.x, z: chefe.buracoDoRabo.z, tempo: 0, tempoAteAPoeira: 0,
      sentido: Math.random() < 0.5 ? 1 : -1, jaAcertou: false, varrendo: false,
    });
    chefe.extras.rabo.grupo.visible = true;
    chefe.extras.marca.position.set(golpe.x, 0.09, golpe.z);
    chefe.extras.marca.visible = true;
    avisarNoBuraco(chefe, chefe.buracoDoRabo);
  },
  atualizar(chefe, segundos) {
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.provocacao = 1;
    chefe.poseAlvo.riso = Math.sin(chefe.tempoNoEstado * 4) > 0 ? 1 : 0;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    if (chefe.extras.golpeDoRabo.varrendo) pararAviso(chefe);
    if (chefe.fase >= 2) {
      chefe.dados.brasas = chefe.dados.brasas || 0;
      if (chefe.tempoNoEstado >= 0.4 + chefe.dados.brasas * TEMPO_ENTRE_BRASAS_DA_RABADA) {
        chefe.contexto.projeteis.soltarRoda('brasa', chefe.x, chefe.z, 2, VELOCIDADE_DAS_BRASAS_DA_RABADA, chefe.dados.brasas * 0.55, 0.6);
        chefe.dados.brasas += 1;
      }
    }
    if (chefe.tempoNoEstado >= AVISO_DO_RABO + TEMPO_DA_VARRIDA + DESCANSO_DEPOIS_DA_RABADA) mudarDeEstadoDoChefe(chefe, ESTADO_ENTRANDO);
  },
};

// Caçada: os 3 buracos avisam um depois do outro (é a ordem dos botes)
const ESTADO_AVISO_DA_CACADA = {
  nome: 'avisoDaCacada',
  entrar(chefe) {
    // 3 buracos sorteados (embaralha uma cópia da lista)
    const lista = [...chefe.contexto.buracos];
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    chefe.botesDaCacada = lista.slice(0, BOTES_DA_CACADA);
    chefe.estaNaCacada = true;
    chefe.dados.avisados = 0;
    irParaOBuraco(chefe, chefe.botesDaCacada[0]);
  },
  atualizar(chefe) {
    const { dados } = chefe;
    if (dados.avisados < BOTES_DA_CACADA) {
      if (chefe.tempoNoEstado >= dados.avisados * TEMPO_ENTRE_OS_AVISOS_DA_CACADA) {
        avisarNoBuraco(chefe, chefe.botesDaCacada[dados.avisados], dados.avisados);
        dados.avisados += 1;
      }
      return;
    }
    if (chefe.tempoNoEstado >= (BOTES_DA_CACADA + 0.6) * TEMPO_ENTRE_OS_AVISOS_DA_CACADA) proximoBoteDaCacada(chefe);
  },
};
function proximoBoteDaCacada(chefe) {
  pararAviso(chefe, BOTES_DA_CACADA - chefe.botesDaCacada.length);
  irParaOBuraco(chefe, chefe.botesDaCacada.shift());
  chefe.angulo = medirAteOJogador(chefe).angulo;
  mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BOTE);
}

// Volta a cabeça para o buraco de onde o corpo sai (de onde estiver), em "duracao" segundos
function recolherCabeca(chefe, duracao) {
  const { dados } = chefe;
  dados.alcance = dados.alcance ?? chefe.pose.alcance;
  colocarCabeca(chefe, dados.alcance * (1 - Math.min(1, chefe.tempoNoEstado / duracao)));
}
function cancelarAtaque(chefe) {
  esconderExtrasDaMoreia(chefe);
  chefe.botesDaCacada = [];
  chefe.estaNaCacada = false;
}

// Metade da vida: ergue o corpo e ruge
const ESTADO_FURIA_DA_MOREIA = {
  nome: 'furia',
  tempoReal: true,
  entrar(chefe) {
    cancelarAtaque(chefe);
    definirEscondida(chefe, false);
  },
  atualizar(chefe) {
    recolherCabeca(chefe, 0.3);
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.furia = 1;
    if (chefe.tempoNoEstado >= DURACAO_DA_FURIA) mudarDeEstadoDoChefe(chefe, ESTADO_ENTRANDO);
  },
};

// Apresentação: rompe o buraco no pulo da cena (apresentacaoDoMob.js) e fica provocando
const ESTADO_APRESENTANDO_A_MOREIA = {
  nome: 'apresentando',
  tempoReal: true,
  entrar(chefe) {
    cancelarAtaque(chefe);
    irParaOBuraco(chefe, chefe.buraco);
    chefe.ultimoAtaque = null;
  },
  atualizar(chefe) {
    if (chefe.tempoNoEstado < TEMPO_SAINDO + 0.2) return; // ainda dentro
    if (!chefe.dados.saiu) {
      chefe.dados.saiu = true;
      chefe.contexto.efeitos.poeira(chefe.buraco.x, 0.3, chefe.buraco.z, 1.5);
    }
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.provocacao = 1;
    chefe.poseAlvo.riso = Math.sin(chefe.tempoNoEstado * 2.2) > 0.3 ? 1 : 0;
  },
};

// Flor de brasas (fase 2, versão 1.0.50): sai do buraco e fica nele, cuspindo pétalas
const ESTADO_FLOR = criarFlorDeBrasas({
  posarAviso: { subida: 1, recuo: 1, boca: 0.6 }, posar: { subida: 1, boca: 1 }, lerProximo: () => ESTADO_ENTRANDO,
});

// Vulcões do covil (fase 3, versão 1.0.57): os buracos cospem brasas, um depois do outro
const ESTADO_VULCOES = criarVulcoesDoCovil({
  posarAviso: { subida: 1, provocacao: 1 }, posar: { subida: 1, furia: 0.6, boca: 1 }, lerProximo: () => ESTADO_ENTRANDO,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DA_MOREIA = {
  nome: 'MOREIA',
  viveEmBuracos: true,
  criarModelo: criarModeloDaMoreia,
  posar: posarMoreia,
  criarExtras: criarExtrasDaMoreia,
  atualizarExtras: atualizarExtrasDaMoreia,
  esconderExtras: esconderExtrasDaMoreia,
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.6,
  alturaAMaisDoAlvo: 1.0,
  // Em pé a cabeça é alta; esticada, está no chão
  medirAlturaDoGolpe: (chefe) => (chefe.pose.alcance > 1 ? 0.6 : 1.6),
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoDaApresentacao: ESTADO_APRESENTANDO_A_MOREIA,
  estadoDaFuria: ESTADO_FURIA_DA_MOREIA,
  estadoTonto: ESTADO_TONTA,
  // O golpe acaba quando ela puxa o corpo de volta (na caçada, só no último bote)
  acabouOGolpe: (chefe, estado) => estado === ESTADO_ENTRANDO && chefe.botesDaCacada.length === 0,
  cara: {
    junta: (partes) => partes.cabeca, giro: 0.85, boca: [0, 0.02, 0.75], galo: { lugar: [0.02, 0.36, 0.2], raio: 0.13 },
    olhos: [{ lugar: [-0.27, 0.24, 0.5], raio: 0.115 }, { lugar: [0.27, 0.24, 0.5], raio: 0.145 }],
  },
  // A luta começa com ela entrando de volta no buraco
  estadoInicialDaLuta: ESTADO_ENTRANDO,
  poseZerada: POSE_ZERADA_DA_MOREIA,
};

// Visualizador (index.html?visualizar=moreia)
const poseDoVisualizador = { ...POSE_ZERADA_DA_MOREIA };
export function posarMoreiaNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DA_MOREIA, { subida: 1 });
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  posarMoreia(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DA_MOREIA_NO_VISUALIZADOR = [
  { nome: 'Para fora do buraco', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1, riso: 1 } },
  { nome: 'Aviso: bote', valores: { recuo: 1, boca: 0.6, tremor: 1 } },
  { nome: 'Bote', valores: { alcance: 3.5, boca: 1 } },
  { nome: 'Esticada (hora de bater)', valores: { alcance: 3.5 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1 } },
  { nome: 'Voando para o mar', valores: { tonta: 1 } },
];
