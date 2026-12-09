// Materiais de coleta (GDD 10.1, etapa 14). Materiais do Cerrado:
// - Sucata de latão (metal): restos das fornalhas mortas;
// - Erva medicinal: planta cicatrizante (pé de folhas compridas);
// - Fungo de árvore: fungo em forma de prateleira que cresce nos troncos.
// Pontos de coleta no mapa (monte de sucata, pé de erva medicinal, tronco com fungos):
// o jogador bate neles (como nos bonecos). Depois de alguns golpes o ponto solta o material
// no chão (igual à carne) e some até a próxima vez que o jogador entrar no mapa.
// Modelos segundo o MODELAGEM.md: vértices à mão, contorno grosso e toon de 2 tons.
import * as THREE from 'three';
import { obterAlturaDoChao } from './terreno.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';

const COR_DO_LATAO = 0xd8a23a;
const COR_DO_LATAO_VELHO = 0x8a6a3a;
const COR_DA_CASCA = 0x8a3a22;
const COR_DA_FOLHA = 0x6aa03a;
const COR_DA_MADEIRA = 0x6a4a2e;
const COR_DA_ORELHA_DE_PAU = 0xe8783a;
const ALTURA_DE_FLUTUAR = 0.35; // altura do material solto acima do chão

// Quanto tempo o ponto treme ao levar golpe e quanto demora para sumir
const DURACAO_DA_TREMIDA = 0.25;
const DURACAO_DO_SUMICO = 0.3;

// ---------- Geometrias (vértices à mão) ----------

// Engrenagem: anel de dentes (raio alternando), achatada, em pé (de frente para +z)
const criarEngrenagem = () => {
  const dentes = anelRedondo(14, 1, 1).map(([x, z], i) => (i % 2 ? [x * 0.13, z * 0.13] : [x * 0.17, z * 0.17]));
  const geometria = criarPecaPorAneis([{ y: -0.03, pontos: dentes }, { y: 0.03, pontos: dentes }]);
  geometria.rotateX(Math.PI / 2);
  return geometria;
};
// Parafuso do meio da engrenagem
const criarParafuso = () => {
  const geometria = criarPecaPorAneis([{ y: -0.06, pontos: anelRedondo(6, 0.05, 0.05) }, { y: 0.06, pontos: anelRedondo(6, 0.05, 0.05) }]);
  geometria.rotateX(Math.PI / 2);
  return geometria;
};
// Pedaço de casca: placa curva e grossa, mais larga embaixo
const criarCasca = () => criarPecaPorAneis([
  { y: -0.14, pontos: [[-0.1, 0.02], [0, 0.05], [0.1, 0.02], [0.08, -0.02], [0, 0.01], [-0.08, -0.02]] },
  { y: 0.14, pontos: [[-0.07, 0.03], [0, 0.06], [0.07, 0.03], [0.05, -0.01], [0, 0.02], [-0.05, -0.01]] },
]);
// Fungo de árvore: meia "prateleira" achatada que sai do tronco (o lado reto fica no tronco)
const criarFungoDeArvore = () => criarPecaPorAneis([
  { y: -0.02, pontos: [[-0.16, 0], [-0.13, 0.08], [-0.05, 0.14], [0.05, 0.14], [0.13, 0.08], [0.16, 0], [0, -0.02]] },
  { y: 0.04, pontos: [[-0.13, 0], [-0.1, 0.06], [-0.04, 0.11], [0.04, 0.11], [0.1, 0.06], [0.13, 0], [0, -0.01]] },
]);
// Monte de sucata: morrinho irregular e baixo
const criarGeometriaDoMonte = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 0.55, 0.45).map(([x, z], i) => [x * (i % 2 ? 1.1 : 0.9), z]) },
  { y: 0.25, pontos: anelRedondo(7, 0.4, 0.33).map(([x, z], i) => [x + (i % 3 ? 0.03 : -0.05), z]) },
  { y: 0.45, pontos: anelRedondo(7, 0.16, 0.14).map(([x, z]) => [x + 0.05, z]) },
], { fecharEmbaixo: false });
// Cano torto saindo do monte
const criarCano = () => criarPecaPorAneis([
  { y: 0.1, pontos: anelRedondo(5, 0.06, 0.06) },
  { y: 0.75, pontos: anelRedondo(5, 0.06, 0.06).map(([x, z]) => [x + 0.12, z]) },
  { y: 0.8, pontos: anelRedondo(5, 0.09, 0.09).map(([x, z]) => [x + 0.13, z]) },
], { fecharEmbaixo: false });
// Tronco do pé de erva medicinal: torto, afinando para cima
const criarTroncoTorto = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(5, 0.13, 0.12) },
  { y: 0.45, pontos: anelRedondo(5, 0.09, 0.08).map(([x, z]) => [x + 0.08, z]) },
  { y: 0.9, pontos: anelRedondo(5, 0.06, 0.06).map(([x, z]) => [x - 0.02, z + 0.03]) },
], { fecharEmbaixo: false });
// Toco de árvore (onde crescem os fungos)
const criarToco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(7, 0.38, 0.36) },
  { y: 0.12, pontos: anelRedondo(7, 0.3, 0.29) },
  { y: 0.62, pontos: anelRedondo(7, 0.27, 0.26) },
  { y: 0.7, pontos: anelRedondo(7, 0.22, 0.2) },
], { fecharEmbaixo: false });

// Folha comprida (da erva medicinal), deitada para fora a partir da base
function criarPontosDaFolha(comprimento, largura) {
  return [[0, 0, 0], [largura, 0.03, comprimento * 0.45], [0, 0.05, comprimento], [-largura, 0.03, comprimento * 0.45]];
}

// ---------- Materiais soltos (no chão para pegar) ----------
// Cada um devolve { modelo, peca } ("peca" é a parte que gira e flutua, ver coleta.js)

export function criarModeloDaSucataDeLatao(opcoes = {}) {
  const modelo = new THREE.Group();
  const peca = new THREE.Group();
  peca.rotation.z = 0.35;
  adicionarPecaComContorno(peca, 'material-engrenagem', criarEngrenagem, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(peca, 'material-parafuso', criarParafuso, obterMaterial(COR_DO_LATAO_VELHO, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  peca.position.y = ALTURA_DE_FLUTUAR;
  modelo.add(peca);
  return { modelo, peca };
}

export function criarModeloDaErvaMedicinal(opcoes = {}) {
  const modelo = new THREE.Group();
  const peca = new THREE.Group();
  peca.rotation.z = 0.3;
  adicionarPecaComContorno(peca, 'material-casca', criarCasca, obterMaterial(COR_DA_CASCA, opcoes), opcoes, CONTORNO_DO_CORPO);
  const folha = new THREE.Group();
  folha.position.set(0, 0.1, 0.04);
  folha.rotation.set(-1.0, 0.5, 0);
  adicionarFolhaComContorno(folha, 'material-folha', criarPontosDaFolha(0.2, 0.05), obterMaterial(COR_DA_FOLHA, opcoes), opcoes, 1.2, [0, -0.006, 0]);
  peca.add(folha);
  peca.position.y = ALTURA_DE_FLUTUAR;
  modelo.add(peca);
  return { modelo, peca };
}

export function criarModeloDoFungoDeArvore(opcoes = {}) {
  const modelo = new THREE.Group();
  const peca = new THREE.Group();
  peca.rotation.x = 0.5;
  const material = obterMaterial(COR_DA_ORELHA_DE_PAU, opcoes);
  adicionarPecaComContorno(peca, 'material-orelha', criarFungoDeArvore, material, opcoes, CONTORNO_DO_CORPO);
  const segunda = new THREE.Group();
  segunda.position.set(0.04, 0.09, -0.02);
  segunda.scale.setScalar(0.7);
  adicionarPecaComContorno(segunda, 'material-orelha', criarFungoDeArvore, material, opcoes, CONTORNO_DO_CORPO);
  peca.add(segunda);
  peca.position.y = ALTURA_DE_FLUTUAR;
  modelo.add(peca);
  return { modelo, peca };
}

// ---------- Pontos de coleta (no mapa, para bater) ----------
// Cada um devolve { modelo, corpo } ("corpo" é a parte que treme ao levar golpe)

function criarMonteDeSucata(opcoes) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  adicionarPecaComContorno(corpo, 'ponto-monte', criarGeometriaDoMonte, obterMaterial(COR_DO_LATAO_VELHO, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(corpo, 'ponto-cano', criarCano, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES, -0.2, 0, 0.05);
  // Engrenagens enfiadas no monte
  for (const [x, y, z, giro, tamanho] of [[0.15, 0.38, 0.2, 0.3, 1.4], [-0.05, 0.3, -0.22, 2.2, 1.1], [0.3, 0.18, -0.05, 1.4, 1]]) {
    const engrenagem = new THREE.Group();
    engrenagem.position.set(x, y, z);
    engrenagem.rotation.y = giro;
    engrenagem.scale.setScalar(tamanho);
    adicionarPecaComContorno(engrenagem, 'material-engrenagem', criarEngrenagem, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DO_CORPO);
    corpo.add(engrenagem);
  }
  modelo.add(corpo);
  return { modelo, corpo };
}

function criarPeDeErvaMedicinal(opcoes) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  adicionarPecaComContorno(corpo, 'ponto-tronco-torto', criarTroncoTorto, obterMaterial(COR_DA_CASCA, opcoes), opcoes, CONTORNO_DO_CORPO);
  // Tufo de folhas compridas no alto, abrindo para todos os lados
  const materialDaFolha = obterMaterial(COR_DA_FOLHA, opcoes);
  for (let i = 0; i < 7; i++) {
    const folha = new THREE.Group();
    folha.position.set(0.0, 0.86 + (i % 2) * 0.06, 0.03);
    folha.rotation.set(0.15 + (i % 3) * 0.2, (i / 7) * Math.PI * 2, 0); // caindo para fora, como um tufo
    adicionarFolhaComContorno(folha, 'ponto-folha', criarPontosDaFolha(0.55, 0.12), materialDaFolha, opcoes, 1.15, [0, -0.008, 0]);
    corpo.add(folha);
  }
  modelo.add(corpo);
  return { modelo, corpo };
}

function criarTocoComFungos(opcoes) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  adicionarPecaComContorno(corpo, 'ponto-toco', criarToco, obterMaterial(COR_DA_MADEIRA, opcoes), opcoes, CONTORNO_DO_CORPO);
  // Fungos em volta do toco, em alturas diferentes
  const material = obterMaterial(COR_DA_ORELHA_DE_PAU, opcoes);
  for (const [angulo, altura, tamanho] of [[0.3, 0.45, 1.3], [0.9, 0.3, 1], [2.6, 0.5, 1.1], [4.2, 0.25, 1.2]]) {
    const orelha = new THREE.Group();
    orelha.rotation.y = angulo;
    const deslocada = new THREE.Group();
    deslocada.position.set(0, altura, 0.25);
    deslocada.scale.setScalar(tamanho);
    adicionarPecaComContorno(deslocada, 'material-orelha', criarFungoDeArvore, material, opcoes, CONTORNO_DO_CORPO);
    orelha.add(deslocada);
    corpo.add(orelha);
  }
  modelo.add(corpo);
  return { modelo, corpo };
}

// Tipos de ponto de coleta. golpes: quantos golpes até soltar; quantidade: [mínimo, máximo] que solta.
export const TIPOS_DE_PONTO_DE_COLETA = {
  sucata: { criar: criarMonteDeSucata, material: 'sucataDeLatao', golpes: 1, quantidade: [1, 2], raio: 0.5, alturaDoNumero: 0.7 },
  ervaMedicinal: { criar: criarPeDeErvaMedicinal, material: 'ervaMedicinal', golpes: 1, quantidade: [1, 2], raio: 0.3, alturaDoNumero: 1.1 },
  fungoDeArvore: { criar: criarTocoComFungos, material: 'fungoDeArvore', golpes: 1, quantidade: [1, 1], raio: 0.4, alturaDoNumero: 1.1 },
};

// lista: [[tipo, x, z, y], ...] (y: altura do chão do ponto; sem y, o chão do andar 0). Devolve { pontos, atualizar(segundos), reiniciar() }.
// Cada ponto tem a mesma forma dos bonecos para o combate: x, z, raio, podeSerAcertado, receberGolpe.
// A tela coloca em ponto.aoSoltarMaterial(tipos, x, z) o que fazer quando ele solta o material.
export function criarPontosDeColeta(cena, obstaculos, lista, opcoes) {
  const pontos = lista.map(([tipo, x, z, y]) => {
    const regras = TIPOS_DE_PONTO_DE_COLETA[tipo];
    const { modelo, corpo } = regras.criar(opcoes);
    modelo.position.set(x, y ?? obterAlturaDoChao(x, z), z);
    modelo.rotation.y = x * 1.3 + z;
    cena.add(modelo);
    const obstaculo = { x, z, y: modelo.position.y, raio: regras.raio };
    obstaculos.push(obstaculo);
    const ponto = {
      tipo, x, z, regras, modelo, corpo, obstaculo,
      raio: regras.raio,
      alturaDoNumero: regras.alturaDoNumero, // onde fica a seta da mira e o "ERROU!"
      podeSerAcertado: true,
      golpesQueFaltam: regras.golpes,
      tempoDaTremida: 0,
      tempoDoSumico: -1, // >= 0: sumindo
      aoSoltarMaterial: null,
      receberGolpe() {
        if (!ponto.podeSerAcertado) return;
        ponto.tempoDaTremida = DURACAO_DA_TREMIDA;
        ponto.golpesQueFaltam -= 1;
        if (ponto.golpesQueFaltam > 0) return;
        // Último golpe: solta o material e começa a sumir
        ponto.podeSerAcertado = false;
        ponto.tempoDoSumico = 0;
        const [minimo, maximo] = regras.quantidade;
        const quantidade = minimo + Math.floor(Math.random() * (maximo - minimo + 1));
        ponto.aoSoltarMaterial?.(Array(quantidade).fill(regras.material), x, z, modelo.position.y);
      },
    };
    return ponto;
  });

  function atualizar(segundos) {
    for (const ponto of pontos) {
      // Tremida: balança de um lado para o outro e encolhe um pouquinho
      if (ponto.tempoDaTremida > 0) {
        ponto.tempoDaTremida = Math.max(0, ponto.tempoDaTremida - segundos);
        const forca = ponto.tempoDaTremida / DURACAO_DA_TREMIDA;
        ponto.corpo.rotation.z = Math.sin(ponto.tempoDaTremida * 60) * 0.12 * forca;
        ponto.corpo.scale.set(1 + 0.08 * forca, 1 - 0.1 * forca, 1 + 0.08 * forca);
      }
      // Sumiço: encolhe até desaparecer e deixa de ser obstáculo
      if (ponto.tempoDoSumico >= 0 && ponto.modelo.visible) {
        ponto.tempoDoSumico += segundos;
        const proporcao = Math.min(ponto.tempoDoSumico / DURACAO_DO_SUMICO, 1);
        ponto.modelo.scale.setScalar(1 - proporcao);
        if (proporcao >= 1) {
          ponto.modelo.visible = false;
          ponto.obstaculo.raio = 0;
        }
      }
    }
  }

  // Ao entrar no mapa: todos os pontos de volta
  function reiniciar() {
    for (const ponto of pontos) {
      ponto.podeSerAcertado = true;
      ponto.golpesQueFaltam = ponto.regras.golpes;
      ponto.tempoDaTremida = 0;
      ponto.tempoDoSumico = -1;
      ponto.modelo.visible = true;
      ponto.modelo.scale.setScalar(1);
      ponto.corpo.rotation.z = 0;
      ponto.corpo.scale.setScalar(1);
      ponto.obstaculo.raio = ponto.regras.raio;
    }
  }

  return { pontos, atualizar, reiniciar };
}

// Para o visualizador (?visualizar=materiais): os três pontos atrás e os três materiais na frente
export function criarModeloDosMateriaisParaVisualizar(opcoes = {}) {
  const modelo = new THREE.Group();
  const tipos = Object.values(TIPOS_DE_PONTO_DE_COLETA);
  tipos.forEach((regras, indice) => {
    const { modelo: ponto } = regras.criar(opcoes);
    ponto.position.set((indice - 1) * 1.1, 0, -0.5);
    modelo.add(ponto);
  });
  [criarModeloDaSucataDeLatao, criarModeloDaErvaMedicinal, criarModeloDoFungoDeArvore].forEach((criar, indice) => {
    const { modelo: material } = criar(opcoes);
    material.position.set((indice - 1) * 0.6, 0, 0.6);
    modelo.add(material);
  });
  return { modelo, partes: {} };
}
