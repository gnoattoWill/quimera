// As ilhas dos biomas, lado a lado no hub (versão 1.1.29, pedido do dono). À direita da casa, uma ilha de cada bioma (no estilo da de casa desde a versão 1.1.30),
// ligadas por pontes. A que ainda não foi liberada é só um vulto escuro, sem ponte e com um cadeado.
// Aqui ficam os modelos; os desenhos são MAPAS_DA_FILA (mapasDoMundo.js) e a ordem, progressoDasIlhas.js. Quem as põe no chão
// do hub, e faz a primeira ilha da partida subir ao norte da escolhida, é mapaDaArena.js.
import * as THREE from 'three';
import { BIOMA_DO_CEMITERIO } from './biomas.js';
import { anelChanfrado, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { criarModeloDeBlocos } from './ilhaDeBlocos.js';
import { COLUNA_DA_PRIMEIRA_ILHA, COLUNAS_ENTRE_ILHAS } from './ilhaDeCasa.js';
import { medirCostaDaIlha } from './ilhas.js';
import { MAPAS_DA_FILA } from './mapasDoMundo.js';
import { criarNavioAfundado } from './navio.js';
import { adicionarPecaComContorno, CONTORNO_DO_CORPO, obterMaterial } from './personagem.js';
import { criarPonte } from './ponteDeBlocos.js';
import { ILHAS_DA_FILA } from './progressoDasIlhas.js';
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';

// ===== Valores para ajustar testando =====
const COR_DO_VULTO = 0x34506a;
const ESCURO_DO_CHAO = 0x71859c; // multiplica as cores do chão das bloqueadas
const ALTURA_DO_CADEADO = 1.3;
const METROS_QUE_APARECEM = 26; // da câmera, para os lados: as outras não são desenhadas
const SEGUNDOS_BALANCANDO = 0.5;
const PALETA_DO_NAVIO = { areia: 0xb7ab84, grama: 0x7d7a5a, gramaClara: 0x8a8765, rocha: 0x6d6a5c };
// ========================================

const criarCorpoDoCadeado = () => criarPecaPorAneis([
  { y: -0.6, pontos: anelChanfrado(0.5, 0.2, 0.08), luz: 0.85 }, { y: 0.3, pontos: anelChanfrado(0.5, 0.2, 0.08), luz: 1.1 },
]);
const criarArcoDoCadeado = () => criarTuboPorCaminho([[-0.27, 0.25, 0, 0.09], [-0.27, 0.62, 0, 0.09], [-0.14, 0.85, 0, 0.09], [0.14, 0.85, 0, 0.09], [0.27, 0.62, 0, 0.09], [0.27, 0.25, 0, 0.09]], { lados: 5, lado: [0, 0, 1] });
const criarFuroDoCadeado = () => criarPecaPorAneis([{ y: -0.38, pontos: anelChanfrado(0.06, 0.03, 0.01) }, { y: -0.14, pontos: anelChanfrado(0.06, 0.03, 0.01) }, { y: -0.12, pontos: anelChanfrado(0.13, 0.03, 0.01) }, { y: 0.1, pontos: anelChanfrado(0.13, 0.03, 0.01) }]);
function criarCadeado(opcoes) {
  const cadeado = new THREE.Group();
  adicionarPecaComContorno(cadeado, 'cadeado-arco', criarArcoDoCadeado, obterMaterial(0xc9d2da, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(cadeado, 'cadeado-corpo', criarCorpoDoCadeado, obterMaterial(0xf2b632, opcoes), opcoes, CONTORNO_DO_CORPO);
  const furo = new THREE.Mesh(criarFuroDoCadeado(), obterMaterial(0x4a2a14, opcoes));
  furo.position.z = 0.2;
  cadeado.add(furo);
  cadeado.scale.setScalar(1.25);
  return cadeado;
}

// config: { cena, agua, paletas, opcoes, raioDoRaso, alturaDoFundo, alturaEmQueORasoAparece }
export function criarFilaDeIlhas({ cena, agua, paletas, opcoes, raioDoRaso, alturaDoFundo, alturaEmQueORasoAparece }) {
  const materialDoVulto = obterMaterial(COR_DO_VULTO, opcoes);
  const materialDoChaoEscuro = obterMaterial(ESCURO_DO_CHAO, opcoes, { degrade: true });
  const ilhas = ILHAS_DA_FILA.map(({ id }, i) => {
    const coluna = COLUNA_DA_PRIMEIRA_ILHA + i * COLUNAS_ENTRE_ILHAS;
    const paleta = id === 'navio' ? PALETA_DO_NAVIO : paletas[id];
    const tipo = id === 'navio' ? 'abismo' : id; // o chão dela é de lodo
    const modelo = criarModeloDeBlocos(paleta, opcoes, tipo, { temArmadilhas: false, temSorteio: false });
    modelo.sortear(i + 1, false, MAPAS_DA_FILA[id]);
    if (id === 'navio') {
      const navio = criarNavioAfundado(1, BIOMA_DO_CEMITERIO.paleta, opcoes);
      navio.scale.setScalar(0.62);
      navio.position.set(3.3, 0.35, -4.6);
      modelo.grupo.add(navio);
    }
    const ponte = criarPonte(opcoes);
    ponte.escolher(MAPAS_DA_FILA.ponte, () => false);
    const cadeado = criarCadeado(opcoes);
    const x = coluna * TAMANHO_DO_BLOCO;
    for (const grupo of [modelo.grupo, ponte.grupo, cadeado]) {
      grupo.position.x = x;
      cena.add(grupo);
    }
    return { id, coluna, x, paleta, tipo, modelo, ponte, cadeado, estaLiberada: true, tempoBalancando: 0 };
  });
  const [primeira] = ilhas;
  agua.definirFila(primeira.x, COLUNAS_ENTRE_ILHAS * TAMANHO_DO_BLOCO, primeira.ponte.meio, primeira.modelo.mapaDaCosta, primeira.ponte.mapaDaCosta);
  let altura = 0;
  let liberadas = 0;
  let desenhada = null; // a grade do último desenho
  let tempo = 0;

  // O vulto: a mesma ilha, com o chão escuro e as peças de uma cor só
  function pintar(ilha, estaLiberada) {
    if (ilha.estaLiberada === estaLiberada) return;
    ilha.estaLiberada = estaLiberada;
    ilha.modelo.grupo.traverse((objeto) => {
      if (!objeto.isMesh) return;
      objeto.userData.materialDela ??= objeto.material;
      objeto.material = estaLiberada ? objeto.userData.materialDela : objeto === ilha.modelo.grupo.children[0] ? materialDoChaoEscuro : materialDoVulto;
    });
  }
  function mudarAltura(nova) {
    altura = nova;
    for (const { modelo, ponte } of ilhas) modelo.grupo.position.y = ponte.grupo.position.y = altura;
    const estaEmCima = altura > alturaDoFundo + 0.5;
    if (!estaEmCima) for (const ilha of ilhas) mostrar(ilha, false);
    agua.definirCostaDaFila(medirCostaDaIlha(altura), estaEmCima && altura > alturaEmQueORasoAparece ? raioDoRaso : 0, liberadas);
  }
  function mostrar(ilha, aparece) {
    ilha.modelo.grupo.visible = aparece;
    ilha.ponte.grupo.visible = aparece && ilha.estaLiberada;
    ilha.cadeado.visible = aparece && !ilha.estaLiberada;
  }

  return {
    mudarAltura,
    lerColuna: (id) => ilhas.find((ilha) => ilha.id === id).coluna,
    // Os blocos dela, para a grade do hub (gradeDeBlocos.js): as ilhas e as pontes das liberadas
    arrumar(quantasLiberadas) {
      liberadas = quantasLiberadas;
      ilhas.forEach((ilha, i) => pintar(ilha, i < liberadas));
      mudarAltura(0);
      desenhada = null;
      return ilhas.flatMap(({ coluna, modelo, ponte, estaLiberada }) => [
        { grade: modelo.grade, coluna, linha: 0 }, ...(estaLiberada ? [{ grade: ponte.grade, coluna, linha: 0 }] : []),
      ]);
    },
    // grade: a do hub inteiro. A beira de cada peça se abre onde há vizinha
    desenhar(grade) {
      if (desenhada === grade) return;
      desenhada = grade;
      for (const { coluna, x, paleta, tipo, modelo, ponte } of ilhas) {
        const temVizinho = (daColuna, daLinha) => grade.tem(daColuna + coluna, daLinha);
        modelo.desenharPiso(x, 0, temVizinho);
        ponte.desenhar(paleta, tipo, x, 0, temVizinho);
      }
    },
    lerSolidos: () => ilhas.flatMap(({ x, modelo }) => modelo.solidosLocais.filter((solido) => !solido.estaFora).map((solido) => ({ ...solido, x: solido.x + x, soBloqueia: true }))),
    // Tocou numa bloqueada
    balancarCadeado(id) {
      ilhas.find((ilha) => ilha.id === id).tempoBalancando = SEGUNDOS_BALANCANDO;
    },
    atualizar(segundos, camera) {
      if (altura <= alturaDoFundo + 0.5) return;
      tempo += segundos;
      for (const ilha of ilhas) {
        mostrar(ilha, Math.abs(ilha.x - camera.position.x) < METROS_QUE_APARECEM);
        if (!ilha.cadeado.visible) continue;
        ilha.tempoBalancando = Math.max(0, ilha.tempoBalancando - segundos);
        ilha.cadeado.position.y = altura + ALTURA_DO_CADEADO + Math.sin(tempo * 2) * 0.08;
        ilha.cadeado.rotation.z = Math.sin(ilha.tempoBalancando * 40) * 0.35 * (ilha.tempoBalancando / SEGUNDOS_BALANCANDO);
      }
    },
  };
}
