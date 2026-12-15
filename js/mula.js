// Mula-sem-cabeça (GDD 12.3, Caatinga ★2): segundo chefe. Mula escura com uma carapaça de
// tatu-bola nas costas (faixas de placas), uma labareda saindo do pescoço no lugar da cabeça
// (com uma coleira de latão no toco) e ferraduras em brasa nos cascos. A ponta do rabo também
// pega fogo. Para rolar como tatu, ela se enrola numa bola de placas.
//
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis facetados), contorno grosso, toon de
// 2 tons, fogo e ferraduras que brilham. Olha para +z. Cerca de 1,9 m nas costas e 3 m até a
// ponta da labareda.
//
// Juntas: corpo (tudo fica preso nele: virar de costas vira tudo junto), pescoco, labareda,
// cauda, as 4 pernas e as 4 canelas, e a bola (fora do corpo: aparece no lugar dele ao rolar).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta,
  CONTORNO_DO_CORPO, CONTORNO_DAS_MAOS_E_BOTAS, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { criarMachucados } from './efeitosDoChefe.js';

const COR_DO_PELO = 0x4a3226; // marrom quase preto
const COR_DA_CARAPACA = 0x9a8a72; // placas do tatu-bola
const COR_DA_CARAPACA_ESCURA = 0x6e604e;
const COR_DO_CASCO = 0x2a2220;
const COR_DO_LATAO = 0xc8963a;
const COR_DA_BRASA = 0xff6a1a; // ferraduras em brasa
const COR_DO_FOGO_DE_FORA = 0xff6a1a;
const COR_DO_FOGO_DO_MEIO = 0xffb02a;
const COR_DO_FOGO_DE_DENTRO = 0xfff0b0;
// Fúria: o fogo fica mais quente (quase branco por dentro, vermelho por fora) e maior
const COR_DO_FOGO_DE_FORA_NA_FURIA = 0xff2a0a;
const COR_DO_FOGO_DO_MEIO_NA_FURIA = 0xffe070;
const ESCALA_DO_FOGO_NA_FURIA = 1.35;
const ESCALA_DO_FOGO_QUEBRADO = 0.65; // a coleira caiu: a labareda fica menor

export const ALTURA_DO_CORPO = 1.35; // centro do corpo (de pé)
export const RAIO_DA_BOLA = 1.0;
const COMPRIMENTO_DA_COXA = 0.62;
const COMPRIMENTO_DA_CANELA = 0.62;
const FRENTE_DAS_PERNAS = 0.58;
const TRAS_DAS_PERNAS = -0.6;

// Gira uma geometria feita "de pé" (anéis em y) para ficar deitada ao longo de +z.
// Depois de deitar: o "z" do anel vira para baixo.
function deitarParaAFrente(geometria) {
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

// Corpo de mula: barril comprido, peito alto e anca redonda
const criarCorpo = () => deitarParaAFrente(criarPecaPorAneis([
  { y: -0.95, pontos: anelRedondo(7, 0.12, 0.12).map(([x, z]) => [x, z - 0.05]) },
  { y: -0.82, pontos: anelRedondo(7, 0.34, 0.36).map(([x, z]) => [x, z - 0.02]) },
  { y: -0.35, pontos: anelRedondo(7, 0.4, 0.42) },
  { y: 0.35, pontos: anelRedondo(7, 0.38, 0.44).map(([x, z]) => [x, z + 0.03]) },
  { y: 0.8, pontos: anelRedondo(7, 0.3, 0.36).map(([x, z]) => [x, z - 0.02]) },
  { y: 0.92, pontos: anelRedondo(7, 0.12, 0.14).map(([x, z]) => [x, z - 0.06]) },
]));

// Faixa da carapaça: um arco de placas por cima do corpo (de um lado ao outro), com espessura
function criarFaixa(raio, largura) {
  const arco = (r) => Array.from({ length: 9 }, (_, i) => {
    const angulo = -1.85 + (i / 8) * 3.7; // de um lado (embaixo) ao outro, passando por cima
    return [Math.sin(angulo) * r, -Math.cos(angulo) * r * 1.05];
  });
  // Anel fechado: arco de fora e, voltando, arco de dentro
  const contorno = (r) => [...arco(r), ...arco(r - 0.08).reverse()];
  return deitarParaAFrente(criarPecaPorAneis([
    { y: -largura / 2, pontos: contorno(raio * 0.95) },
    { y: 0, pontos: contorno(raio) },
    { y: largura / 2, pontos: contorno(raio * 0.95) },
  ]));
}

// Pescoço grosso subindo para a frente; termina num toco (sem cabeça)
const criarPescoco = () => criarTuboPorCaminho([
  [0, -0.15, -0.15, 0.27], [0, 0.18, 0.12, 0.24], [0, 0.48, 0.4, 0.2],
], { lados: 7, lado: [1, 0, 0], luzDeBaixo: 0.8 });
const criarColeira = () => criarPecaPorAneis([
  { y: -0.05, pontos: anelRedondo(8, 0.23, 0.23) },
  { y: 0.06, pontos: anelRedondo(8, 0.22, 0.22) },
]);

// Labareda: cone torto facetado (as camadas de fogo são o mesmo cone em tamanhos diferentes)
const criarChama = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.2, 0.2) },
  { y: 0.25, pontos: anelRedondo(6, 0.24, 0.22).map(([x, z]) => [x, z - 0.03]) },
  { y: 0.55, pontos: anelRedondo(6, 0.14, 0.13).map(([x, z]) => [x + 0.03, z - 0.08]) },
  { y: 0.85, pontos: [[-0.02, -0.16]] },
]);
// Linguinhas de fogo em volta
const PONTOS_DA_LINGUINHA = [[0, 0.1, 0], [0.12, 0.2, 0], [0.05, 0.55, -0.06]];

// Rabo: tubo fino que cai, com a ponta em fogo
const criarRabo = () => criarTuboPorCaminho([
  [0, 0, 0, 0.07], [0, -0.25, -0.18, 0.06], [0, -0.6, -0.25, 0.05],
], { lados: 5, lado: [1, 0, 0] });

// Perna: coxa grossa, canela fina, casco escuro e ferradura em brasa (U embaixo do casco)
const criarCoxa = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_COXA, pontos: anelRedondo(6, 0.08, 0.08) },
  { y: -0.2, pontos: anelRedondo(6, 0.14, 0.16) },
  { y: 0.12, pontos: anelRedondo(6, 0.16, 0.18) },
]);
const criarCanela = () => criarPecaPorAneis([
  { y: -COMPRIMENTO_DA_CANELA + 0.12, pontos: anelRedondo(6, 0.07, 0.07) },
  { y: 0, pontos: anelRedondo(6, 0.085, 0.085) },
]);
const criarCasco = () => criarPecaPorAneis([
  { y: 0.02, pontos: anelRedondo(6, 0.12, 0.13).map(([x, z]) => [x, z + 0.02]) },
  { y: 0.14, pontos: anelRedondo(6, 0.08, 0.08) },
]);
const criarFerradura = () => {
  const caminho = Array.from({ length: 7 }, (_, i) => {
    const angulo = -2.3 + (i / 6) * 4.6;
    return [Math.sin(angulo) * 0.11, 0.015, Math.cos(angulo) * 0.12 + 0.02, 0.025];
  });
  return criarTuboPorCaminho(caminho, { lados: 4, lado: [0, 1, 0] });
};

// Bola de tatu (ao rolar): esfera de placas, mais larga no meio, com faixas alternadas
const criarBola = (luz) => criarPecaPorAneis([
  { y: -RAIO_DA_BOLA, pontos: [[0, 0]], luz: 0.7 * luz },
  { y: -0.7, pontos: anelRedondo(9, 0.72, 0.72), luz: 0.8 * luz },
  { y: -0.25, pontos: anelRedondo(9, 0.98, 0.98), luz: 0.95 * luz },
  { y: 0.25, pontos: anelRedondo(9, 0.98, 0.98), luz: 1.0 * luz },
  { y: 0.7, pontos: anelRedondo(9, 0.72, 0.72), luz: 1.05 * luz },
  { y: RAIO_DA_BOLA, pontos: [[0, 0]], luz: 1.1 * luz },
]);
const criarFaixaDaBola = (raio) => criarPecaPorAneis([
  { y: -0.06, pontos: anelRedondo(10, raio, raio) },
  { y: 0.06, pontos: anelRedondo(10, raio, raio) },
]);

// opcoes: { usarCurvatura } (no mapa a curvatura do mundo vale também para o chefe)
export function criarModeloDaMula(opcoes = {}) {
  const modelo = new THREE.Group();
  const pelo = obterMaterial(COR_DO_PELO, opcoes);
  const carapaca = obterMaterial(COR_DA_CARAPACA, opcoes);
  const carapacaEscura = obterMaterial(COR_DA_CARAPACA_ESCURA, opcoes);
  const latao = obterMaterial(COR_DO_LATAO, opcoes);
  const casco = obterMaterial(COR_DO_CASCO, opcoes);
  const brasa = obterMaterial(COR_DA_BRASA, opcoes, { brilho: COR_DA_BRASA });
  const fogoDeFora = obterMaterial(COR_DO_FOGO_DE_FORA, opcoes, { brilho: COR_DO_FOGO_DE_FORA });
  const fogoDoMeio = obterMaterial(COR_DO_FOGO_DO_MEIO, opcoes, { brilho: COR_DO_FOGO_DO_MEIO });
  const fogoDeDentro = obterMaterial(COR_DO_FOGO_DE_DENTRO, opcoes, { brilho: COR_DO_FOGO_DE_DENTRO });

  // Corpo (o primeiro pedaço da junta é o barril: os machucados colam nele)
  const corpo = criarJunta(0, ALTURA_DO_CORPO, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'mula-corpo', criarCorpo, pelo, opcoes, CONTORNO_DO_CORPO);
  // Carapaça: 6 faixas de placas, alternando o tom, do peito à anca
  [-0.7, -0.42, -0.14, 0.14, 0.42, 0.66].forEach((posicaoZ, indice) => {
    const faixa = criarJunta(0, 0.02, posicaoZ);
    const raio = 0.5 - Math.abs(posicaoZ) * 0.08;
    adicionarPecaComContorno(faixa, 'mula-faixa-' + indice, () => criarFaixa(raio, 0.26), indice % 2 ? carapacaEscura : carapaca, opcoes, CONTORNO_DOS_DETALHES);
    corpo.add(faixa);
  });

  // Pescoço sem cabeça: no toco, a coleira de latão e a labareda
  const pescoco = criarJunta(0, 0.25, 0.72);
  corpo.add(pescoco);
  adicionarPecaComContorno(pescoco, 'mula-pescoco', criarPescoco, pelo, opcoes, CONTORNO_DO_CORPO);
  const coleira = criarJunta(0, 0.48, 0.4);
  coleira.rotation.x = 0.75;
  adicionarPecaComContorno(coleira, 'mula-coleira', criarColeira, latao, opcoes, CONTORNO_DOS_DETALHES);
  pescoco.add(coleira);
  const labareda = criarJunta(0, 0.52, 0.45);
  labareda.rotation.x = 0.35;
  adicionarPecaComContorno(labareda, 'mula-chama-fora', criarChama, fogoDeFora, opcoes, CONTORNO_DOS_DETALHES);
  const chamaDoMeio = criarJunta(0, 0.02, 0.02);
  chamaDoMeio.scale.set(0.7, 1.15, 0.7); // mais fina e mais alta: a ponta aparece
  adicionarPecaComContorno(chamaDoMeio, 'mula-chama-meio', criarChama, fogoDoMeio, opcoes, 0);
  labareda.add(chamaDoMeio);
  const chamaDeDentro = criarJunta(0, 0.03, 0.03);
  chamaDeDentro.scale.set(0.42, 1.3, 0.42);
  adicionarPecaComContorno(chamaDeDentro, 'mula-chama-dentro', criarChama, fogoDeDentro, opcoes, 0);
  labareda.add(chamaDeDentro);
  for (let i = 0; i < 4; i++) {
    const linguinha = new THREE.Group();
    linguinha.rotation.y = (i / 4) * Math.PI * 2 + 0.4;
    adicionarFolhaComContorno(linguinha, 'mula-linguinha', PONTOS_DA_LINGUINHA, fogoDoMeio, opcoes, 1.2);
    labareda.add(linguinha);
  }
  pescoco.add(labareda);

  // Rabo com a ponta em fogo
  const cauda = criarJunta(0, 0.18, -0.92);
  adicionarPecaComContorno(cauda, 'mula-rabo', criarRabo, pelo, opcoes, CONTORNO_DOS_DETALHES);
  const fogoDoRabo = criarJunta(0, -0.62, -0.25);
  fogoDoRabo.rotation.x = Math.PI; // a chama aponta para baixo e para trás
  fogoDoRabo.scale.setScalar(0.45);
  adicionarPecaComContorno(fogoDoRabo, 'mula-chama-rabo', criarChama, fogoDoMeio, opcoes, CONTORNO_DOS_DETALHES);
  cauda.add(fogoDoRabo);
  corpo.add(cauda);

  // 4 pernas presas no corpo (virar de costas leva as pernas junto)
  const pernas = {};
  const canelas = {};
  const ferraduras = {};
  for (const [nome, lado, frente] of [
    ['DianteiraDireita', -1, FRENTE_DAS_PERNAS], ['DianteiraEsquerda', 1, FRENTE_DAS_PERNAS],
    ['TraseiraDireita', -1, TRAS_DAS_PERNAS], ['TraseiraEsquerda', 1, TRAS_DAS_PERNAS],
  ]) {
    const perna = criarJunta(lado * 0.24, -0.1, frente);
    adicionarPecaComContorno(perna, 'mula-coxa', criarCoxa, pelo, opcoes, CONTORNO_DO_CORPO);
    const canela = criarJunta(0, -COMPRIMENTO_DA_COXA, 0);
    adicionarPecaComContorno(canela, 'mula-canela', criarCanela, pelo, opcoes, CONTORNO_DO_CORPO);
    const pe = criarJunta(0, -COMPRIMENTO_DA_CANELA, 0);
    adicionarPecaComContorno(pe, 'mula-casco', criarCasco, casco, opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
    const ferradura = new THREE.Group();
    adicionarPecaComContorno(ferradura, 'mula-ferradura', criarFerradura, brasa, opcoes, CONTORNO_DOS_DETALHES);
    ferradura.userData.naoJuntar = true; // some quando a pata quebra
    pe.add(ferradura);
    canela.add(pe);
    perna.add(canela);
    corpo.add(perna);
    pernas[nome] = perna;
    canelas[nome] = canela;
    ferraduras[nome] = ferradura;
  }

  // Bola de tatu: fica escondida; ao rolar, aparece no lugar do corpo
  const bola = criarJunta(0, RAIO_DA_BOLA, 0);
  adicionarPecaComContorno(bola, 'mula-bola', () => criarBola(1), carapaca, opcoes, CONTORNO_DO_CORPO);
  for (const [posicaoY, raio] of [[-0.5, 0.88], [0, 1.0], [0.5, 0.88]]) {
    adicionarPecaComContorno(bola, 'mula-faixa-da-bola-' + posicaoY, () => criarFaixaDaBola(raio), carapacaEscura, opcoes, CONTORNO_DOS_DETALHES, 0, posicaoY, 0);
  }
  // Uma ferradura em brasa aparecendo na bola (lembra que é a mula)
  const ferraduraDaBola = criarJunta(0, 0, RAIO_DA_BOLA * 0.98);
  ferraduraDaBola.rotation.x = Math.PI / 2;
  ferraduraDaBola.scale.setScalar(1.6);
  adicionarPecaComContorno(ferraduraDaBola, 'mula-ferradura', criarFerradura, brasa, opcoes, CONTORNO_DOS_DETALHES);
  bola.add(ferraduraDaBola);
  bola.visible = false;
  modelo.add(bola);

  // Ela olha para +z: x negativo é o lado DIREITO dela
  const partes = {
    corpo, pescoco, labareda, cauda, bola,
    pernaDianteiraDireita: pernas.DianteiraDireita, pernaDianteiraEsquerda: pernas.DianteiraEsquerda,
    pernaTraseiraDireita: pernas.TraseiraDireita, pernaTraseiraEsquerda: pernas.TraseiraEsquerda,
    canelaDianteiraDireita: canelas.DianteiraDireita, canelaDianteiraEsquerda: canelas.DianteiraEsquerda,
    canelaTraseiraDireita: canelas.TraseiraDireita, canelaTraseiraEsquerda: canelas.TraseiraEsquerda,
  };
  const machucados = criarMachucados(listarLocaisDosMachucados(partes), opcoes);
  juntarPecasParadas(modelo, [...Object.values(partes), chamaDoMeio, chamaDeDentro, fogoDoRabo]);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);

  // Fúria: o fogo troca de cor e cresce
  const fogoDeForaNaFuria = obterMaterial(COR_DO_FOGO_DE_FORA_NA_FURIA, opcoes, { brilho: COR_DO_FOGO_DE_FORA_NA_FURIA });
  const fogoDoMeioNaFuria = obterMaterial(COR_DO_FOGO_DO_MEIO_NA_FURIA, opcoes, { brilho: COR_DO_FOGO_DO_MEIO_NA_FURIA });
  const pecasDeFora = [];
  const pecasDoMeio = [];
  modelo.traverse((peca) => {
    if (peca.material === fogoDeFora) pecasDeFora.push(peca);
    if (peca.material === fogoDoMeio) pecasDoMeio.push(peca);
  });
  labareda.userData.escala = 1;
  let estaFuriosa = false;
  let cabecaQuebrada = false;
  const atualizarEscalaDoFogo = () => {
    labareda.userData.escala = (estaFuriosa ? ESCALA_DO_FOGO_NA_FURIA : 1) * (cabecaQuebrada ? ESCALA_DO_FOGO_QUEBRADO : 1);
  };
  function mostrarFuria(furiosa) {
    estaFuriosa = furiosa;
    for (const peca of pecasDeFora) peca.material = furiosa ? fogoDeForaNaFuria : fogoDeFora;
    for (const peca of pecasDoMeio) peca.material = furiosa ? fogoDoMeioNaFuria : fogoDoMeio;
    atualizarEscalaDoFogo();
  }
  // Partes que quebram: cabeça (a coleira cai e o fogo diminui), patas (a ferradura da frente
  // daquele lado cai)
  function mostrarParteQuebrada(nomeDaParte, estaQuebrada) {
    if (nomeDaParte === 'cabeca') {
      coleira.visible = !estaQuebrada;
      cabecaQuebrada = estaQuebrada;
      atualizarEscalaDoFogo();
    }
    if (nomeDaParte === 'pataDireita') ferraduras.DianteiraDireita.visible = !estaQuebrada;
    if (nomeDaParte === 'pataEsquerda') ferraduras.DianteiraEsquerda.visible = !estaQuebrada;
  }

  posarMula(partes, {});
  return { modelo: grupoDeFora, partes, machucados, mostrarFuria, mostrarParteQuebrada };
}

// Onde os machucados aparecem, na ordem (os primeiros aparecem com pouco dano)
function listarLocaisDosMachucados(partes) {
  return [
    { junta: partes.corpo, centro: [0, -0.1, 0.3], direcao: [1, -0.3, 0], tamanho: 0.5, tipo: 'arranhao', giro: 0.3 },
    { junta: partes.corpo, centro: [0, -0.1, -0.3], direcao: [-1, -0.3, 0], tamanho: 0.5, tipo: 'corte', giro: 0.9 },
    { junta: partes.pescoco, centro: [0, 0.3, 0.12], direcao: [0, 0.2, 1], tamanho: 0.35, tipo: 'corte', giro: 0.2 },
    { junta: partes.pernaDianteiraDireita, centro: [0, -0.2, 0], direcao: [-1, 0, 0.5], tamanho: 0.3, tipo: 'arranhao', giro: -0.4 },
    { junta: partes.corpo, centro: [0, -0.2, 0.7], direcao: [0, -0.2, 1], tamanho: 0.45, tipo: 'arranhao', giro: 1.1 },
    { junta: partes.pernaTraseiraEsquerda, centro: [0, -0.2, 0], direcao: [1, 0, -0.3], tamanho: 0.3, tipo: 'corte', giro: 0.6 },
    { junta: partes.corpo, centro: [0, -0.15, -0.6], direcao: [0.4, -0.3, -1], tamanho: 0.45, tipo: 'corte', giro: -0.7 },
    { junta: partes.pescoco, centro: [0, 0.1, 0], direcao: [1, 0, 0.3], tamanho: 0.32, tipo: 'arranhao', giro: 1.3 },
  ];
}

// Pose da Mula a cada quadro. Tudo de 0 a 1, somado a partir da pose de pé:
// - fasePasso / corrida: trote (corrida 0 = parada, 1 = galope);
// - bola: enrolada como tatu (o corpo some e a bola aparece); giroDaBola: quanto a bola rolou;
// - deCostas: virada de barriga para cima, pernas balançando no ar (tonta depois de rolar);
// - empina: em pé nas patas de trás (aviso do pisotão e rugido); pisao: patas da frente batendo no chão;
// - preparoCoice / coice: cabeça baixa e patas de trás encolhidas / esticadas para trás;
// - mira / jato: pescoço baixo apontando para a frente / labareda grande (jato de fogo);
// - tremida, cansaco (faseDoOfego), ruge, manca, dorme: os mesmos do Capelobo;
// - tempoDoFogo: relógio que faz o fogo tremer.
export function posarMula(partes, {
  fasePasso = 0, corrida = 0, bola = 0, giroDaBola = 0, deCostas = 0, empina = 0, pisao = 0,
  preparoCoice = 0, coice = 0, mira = 0, jato = 0, tremida = 0, cansaco = 0, faseDoOfego = 0,
  ruge = 0, manca = 0, dorme = 0, tempoDoFogo = 0,
}) {
  const balanco = Math.sin(fasePasso);
  const ofego = Math.sin(faseDoOfego) * cansaco;
  const sacudida = Math.sin(tremida * 40) * 0.06 * tremida;
  const empinada = Math.max(empina, 0.7 * ruge);
  const abertura = (0.25 + 0.45 * corrida) * (1 - dorme);

  // Enrolar como tatu: o corpo encolhe e some; a bola cresce no lugar
  const tamanhoDoCorpo = Math.max(0.001, 1 - bola);
  partes.corpo.scale.setScalar(tamanhoDoCorpo);
  partes.corpo.visible = bola < 0.98;
  partes.bola.visible = bola > 0.02;
  partes.bola.scale.setScalar(Math.max(0.001, bola));
  partes.bola.position.y = RAIO_DA_BOLA * bola;
  partes.bola.rotation.x = giroDaBola;

  // Corpo: sobe e desce no trote, empina, bate no chão, levanta a anca no coice, vira de costas
  partes.corpo.position.x = sacudida;
  partes.corpo.position.y = (ALTURA_DO_CORPO + Math.abs(Math.cos(fasePasso)) * 0.05 * corrida + 0.35 * empinada
    - 0.08 * pisao - 0.62 * dorme - 0.8 * deCostas + 0.015 * ofego) * tamanhoDoCorpo;
  partes.corpo.position.z = -0.25 * empinada;
  partes.corpo.rotation.x = -0.75 * empinada + 0.12 * pisao + 0.3 * preparoCoice + 0.4 * coice + 0.05 * cansaco;
  partes.corpo.rotation.z = Math.PI * deCostas + 0.06 * Math.sin(fasePasso) * manca;

  // Pernas: trote em diagonal; dobradas dormindo; balançando no ar de costas
  const pernas = [
    [partes.pernaDianteiraDireita, partes.canelaDianteiraDireita, balanco, true, 0],
    [partes.pernaTraseiraEsquerda, partes.canelaTraseiraEsquerda, balanco, false, 1],
    [partes.pernaDianteiraEsquerda, partes.canelaDianteiraEsquerda, -balanco, true, 2],
    [partes.pernaTraseiraDireita, partes.canelaTraseiraDireita, -balanco, false, 3],
  ];
  for (const [perna, canela, lado, ehDaFrente, indice] of pernas) {
    const noAr = Math.sin(tempoDoFogo * 11 + indice * 1.7) * 0.5 * deCostas;
    if (ehDaFrente) {
      // Empinando, as patas da frente dobram no ar; no pisão, batem retas no chão
      perna.rotation.x = -lado * abertura - 0.2 * empinada - 0.4 * dorme + noAr;
      canela.rotation.x = Math.max(0, lado) * 0.8 * (0.3 + corrida) + 1.3 * empinada + 2.0 * dorme;
    } else {
      // Patas de trás: seguram o corpo empinado; encolhem e chutam no coice
      perna.rotation.x = -lado * abertura + 0.75 * empinada - 0.5 * preparoCoice + 1.4 * coice + 0.9 * dorme + noAr;
      canela.rotation.x = Math.max(0, lado) * 0.8 * (0.3 + corrida) + 0.8 * preparoCoice - 0.3 * coice - 1.8 * dorme;
    }
  }
  // Mancando: a pata da frente direita quase não apoia
  partes.pernaDianteiraDireita.rotation.x -= 0.2 * manca;
  partes.canelaDianteiraDireita.rotation.x += 0.5 * manca;

  // Pescoço: balança no trote, abaixa mirando, sobe rugindo, cai cansado ou dormindo
  partes.pescoco.rotation.x = Math.cos(fasePasso * 2) * 0.05 * corrida + 0.55 * mira + 0.6 * preparoCoice
    - 0.45 * ruge + 0.35 * cansaco + 0.9 * dorme + 0.1 * empinada + 1.2 * deCostas;

  // Labareda: treme sempre; cresce no jato e na fúria (escala guardada pelo modelo)
  const escalaDoFogo = (partes.labareda.userData.escala ?? 1) * (1 + 0.6 * jato) * (1 - 0.5 * dorme);
  const tremor = 1 + 0.12 * Math.sin(tempoDoFogo * 13) + 0.07 * Math.sin(tempoDoFogo * 31);
  partes.labareda.scale.set(escalaDoFogo * (1 + 0.05 * Math.sin(tempoDoFogo * 17)), escalaDoFogo * tremor, escalaDoFogo);
  partes.labareda.rotation.z = 0.08 * Math.sin(tempoDoFogo * 7);
  partes.labareda.rotation.x = 0.35 + 0.5 * jato;

  // Rabo: balança andando; sobe no coice
  partes.cauda.rotation.x = 0.15 * corrida - 0.5 * coice + 0.1 * Math.sin(tempoDoFogo * 3);
  partes.cauda.rotation.z = Math.sin(fasePasso * 0.5) * 0.25;
}

// Agarrão (versão 0.20.51), por cima da pose normal: no preparo empina com as patas da frente
// abertas; agarrando, fica empinada e dobra as duas patas da frente em volta do jogador
// (apertando a cada tranco); no arremesso, estica as patas com força para a frente e desce
export function posarAgarraoDaMula(partes, { preparoDoAgarrao = 0, agarra = 0, aperto = 0, arremessa = 0 }) {
  partes.pernaDianteiraDireita.rotation.z = 0; // (a pose normal não mexe no giro de lado)
  partes.pernaDianteiraEsquerda.rotation.z = 0;
  if (preparoDoAgarrao === 0 && agarra === 0) return;
  const empinada = Math.max(preparoDoAgarrao, agarra) * (1 - 0.6 * arremessa);
  const segurando = agarra * (1 - arremessa);
  partes.corpo.position.y += 0.3 * empinada;
  partes.corpo.position.z -= 0.2 * empinada;
  partes.corpo.rotation.x += -0.7 * empinada - 0.08 * aperto;
  for (const [perna, canela, sinal] of [
    [partes.pernaDianteiraDireita, partes.canelaDianteiraDireita, -1],
    [partes.pernaDianteiraEsquerda, partes.canelaDianteiraEsquerda, 1],
  ]) {
    perna.rotation.x += -0.6 * preparoDoAgarrao * (1 - agarra) - 0.7 * segurando - 1.2 * arremessa;
    perna.rotation.z = sinal * (0.35 * preparoDoAgarrao * (1 - agarra) - 0.15 * segurando);
    canela.rotation.x += -0.4 * preparoDoAgarrao * (1 - agarra) + 1.1 * segurando + 0.35 * aperto - 0.8 * arremessa;
  }
  // As patas de trás seguram o corpo empinado
  partes.pernaTraseiraDireita.rotation.x += 0.5 * empinada;
  partes.pernaTraseiraEsquerda.rotation.x += 0.5 * empinada;
}
