// O kit das formas fofas (versão 1.0.44, etapa R11; nasceu com os moradores, na 1.0.41): ovos, tubos,
// olhos com brilho e bochechas. Usado pelos moradores (modelosDosMoradores.js) e pelos macaquinhos
// (personagem.js e rostoDoMacaco.js), para todos parecerem do mesmo desenho.
// Segundo o MODELAGEM.md: anéis facetados, tubos e folhas, contorno preto e toon.
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { OURO } from './dourado.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';

export const PRETO = 0x1a1218;
export const BRANCO = 0xffffff;
export const ROSADO = 0xff9aa8;

// Ovo facetado: meia largura, meia altura e meia profundidade. fino: estreita em cima (0 a 1)
const FATIAS_DO_OVO = [-0.96, -0.62, -0.1, 0.42, 0.78, 0.97];
const FATIAS_DO_OVO_GRANDE = [-0.98, -0.84, -0.58, -0.25, 0.1, 0.42, 0.7, 0.89, 0.985]; // a cabeça do macaquinho
const FATIAS_DO_OVO_PEQUENO = [-0.9, 0, 0.9]; // detalhes de poucos lados
const escolherFatias = (lados) => (lados < 9 ? FATIAS_DO_OVO_PEQUENO : lados < 14 ? FATIAS_DO_OVO : FATIAS_DO_OVO_GRANDE);
const criarOvo = (largura, altura, fundo, fino, lados) => () => criarPecaPorAneis(escolherFatias(lados).map((fatia, i) => {
  const raio = Math.sqrt(1 - fatia * fatia) * (1 - fino * (fatia + 1) * 0.5);
  return { y: fatia * altura, luz: Math.min(1.12, 0.86 + i * 0.05), pontos: anelRedondo(lados, largura * raio, fundo * raio) };
}));

// Sombra lisa: a normal de cada ponto passa a ser a do ovo de verdade
function alisarOvo(geometria, largura, altura, fundo) {
  const { position: posicoes, normal: normais } = geometria.attributes;
  for (let i = 0; i < posicoes.count; i++) {
    const [x, y, z] = [posicoes.getX(i) / largura ** 2, posicoes.getY(i) / altura ** 2, posicoes.getZ(i) / fundo ** 2];
    const tamanho = Math.hypot(x, y, z) || 1;
    normais.setXYZ(i, x / tamanho, y / tamanho, z / tamanho);
  }
  return geometria;
}

// Quem monta as peças: guarda as opções e dá um nome próprio a cada geometria. ovosLisos: a sombra
// dos ovos não mostra as faces (os macaquinhos); sem isso, facetados (os moradores)
export function criarMontador(id, opcoes, ovosLisos = false) {
  let contagem = 0;
  const darNome = () => id + '-' + contagem++;
  // opcoes.tingir(cor): devolve { cor, ehOuro } (os raros, dourado.js)
  const pintar = (corPedida, liso = false) => {
    const { cor, ehOuro } = opcoes.tingir?.(corPedida) ?? { cor: corPedida, ehOuro: corPedida === OURO };
    return obterMaterial(cor, opcoes, { liso, ehOuro });
  };
  const montador = {
    ovo(pai, cor, [x, y, z], [largura, altura, fundo], { fino = 0, contorno = CONTORNO_DO_CORPO, lados = 10, giro = [0, 0, 0] } = {}) {
      const lugar = criarJunta(x, y, z);
      lugar.rotation.set(...giro);
      const criar = criarOvo(largura, altura, fundo, fino, lados);
      adicionarPecaComContorno(
        lugar, darNome(), ovosLisos ? () => alisarOvo(criar(), largura, altura, fundo) : criar,
        pintar(cor, ovosLisos), opcoes, contorno,
      );
      pai.add(lugar);
      return lugar;
    },
    tubo(pai, cor, caminho, { lados = 6, lado = [1, 0, 0], contorno = CONTORNO_DOS_DETALHES } = {}) {
      adicionarPecaComContorno(pai, darNome(), () => criarTuboPorCaminho(caminho, { lados, lado, pontaRedonda: true }), pintar(cor), opcoes, contorno);
    },
    aneis(pai, cor, lista, [x, y, z] = [0, 0, 0], contorno = CONTORNO_DO_CORPO) {
      adicionarPecaComContorno(pai, darNome(), () => criarPecaPorAneis(lista), pintar(cor), opcoes, contorno, x, y, z);
    },
    // atras: para onde o contorno recua ([0, 0, 0] com aumento 1: sem contorno, igual dos dois lados)
    folha(pai, cor, pontos, aumento = 1.15, atras = [0, 0, -0.006]) {
      adicionarFolhaComContorno(pai, darNome(), pontos, pintar(cor), opcoes, aumento, atras);
    },
    // Olho fofo: oval preto com dois brilhos
    olho(pai, x, y, z, tamanho = 0.06, giro = 0) {
      const olho = criarJunta(x, y, z);
      olho.rotation.y = giro;
      montador.ovo(olho, PRETO, [0, 0, 0], [tamanho * 0.8, tamanho * 1.1, tamanho * 0.45], { contorno: 0, lados: 8 });
      montador.ovo(olho, BRANCO, [-tamanho * 0.22, tamanho * 0.42, tamanho * 0.36], [tamanho * 0.3, tamanho * 0.34, tamanho * 0.18], { contorno: 0, lados: 6 });
      montador.ovo(olho, BRANCO, [tamanho * 0.25, -tamanho * 0.35, tamanho * 0.36], [tamanho * 0.14, tamanho * 0.16, tamanho * 0.12], { contorno: 0, lados: 5 });
      pai.add(olho);
    },
    bochecha(pai, x, y, z, tamanho = 0.045) {
      montador.ovo(pai, ROSADO, [x, y, z], [tamanho, tamanho * 0.65, tamanho * 0.35], { contorno: 0, lados: 7, giro: [0, Math.sign(x) * 0.5, 0] });
    },
  };
  return montador;
}

// Os grupos que só põem um ovo no lugar somem: as peças sobem para a junta, já posicionadas
export function achatarLugares(junta, manter) {
  junta.updateMatrixWorld(true);
  const paraDentro = junta.matrixWorld.clone().invert();
  const pecas = [];
  const procurar = (objeto) => {
    for (const filho of objeto.children) {
      if (manter.includes(filho)) continue;
      if (filho.isMesh) pecas.push(filho);
      else procurar(filho);
    }
  };
  procurar(junta);
  const matrizes = pecas.map((peca) => peca.matrixWorld.clone().premultiply(paraDentro));
  for (const filho of [...junta.children]) if (!manter.includes(filho)) junta.remove(filho);
  pecas.forEach((peca, i) => {
    matrizes[i].decompose(peca.position, peca.quaternion, peca.scale);
    junta.add(peca);
  });
}
