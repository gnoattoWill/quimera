// As ilhas dos biomas, lado a lado no hub (versão 1.1.29, pedido do dono). À direita da casa, uma ilha de cada bioma (no estilo da de casa desde a versão 1.1.30),
// ligadas por pontes. A que ainda não foi liberada é só um vulto escuro, sem ponte (o
// cadeado saiu na versão 1.1.32, pedido do dono). Quando ela é liberada, a ponte sobe e ela ganha cor (cenaDaIlhaNova.js).
// Aqui ficam os modelos; os desenhos são MAPAS_DA_FILA (mapasDoMundo.js) e a ordem, progressoDasIlhas.js. Quem as põe no chão
// do hub, e faz a primeira ilha da partida subir ao norte da escolhida, é mapaDaArena.js.
import { Color } from 'three';
import { BIOMA_DO_CEMITERIO } from './biomas.js';
import { criarModeloDeBlocos } from './ilhaDeBlocos.js';
import { COLUNA_DA_PRIMEIRA_ILHA, COLUNAS_ENTRE_ILHAS } from './ilhaDeCasa.js';
import { medirCostaDaIlha } from './ilhas.js';
import { MAPAS_DA_FILA } from './mapasDoMundo.js';
import { criarNavioAfundado } from './navio.js';
import { obterMaterial } from './personagem.js';
import { criarPonte } from './ponteDeBlocos.js';
import { ILHAS_DA_FILA } from './progressoDasIlhas.js';
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';

// ===== Valores para ajustar testando =====
const COR_DO_VULTO = 0x34506a;
const ESCURO_DO_CHAO = 0x71859c; // multiplica as cores do chão das bloqueadas
const METROS_QUE_APARECEM = 26; // da câmera, para os lados: as outras não são desenhadas
const PECA_GANHANDO_COR = 0.35; // fração do tempo: cada pedra e coqueiro dá um pulinho ao ganhar a cor dele
const PULINHO = 0.28; // quanto a peça cresce no meio dele
const PALETA_DO_NAVIO = { areia: 0xa8987c, grama: 0x7c6c50, gramaClara: 0x887858, rocha: 0x6d6a5c, lado: 0x6c4834 };
// ========================================

// config: { cena, agua, paletas, opcoes, raioDoRaso, alturaDoFundo, alturaEmQueORasoAparece }
export function criarFilaDeIlhas({ cena, agua, paletas, opcoes, raioDoRaso, alturaDoFundo, alturaEmQueORasoAparece }) {
  const materialDoVulto = obterMaterial(COR_DO_VULTO, opcoes);
  const materialDoChaoEscuro = obterMaterial(ESCURO_DO_CHAO, opcoes, { degrade: true });
  // O da cena: clareia só o dela (o brilho quase preto o separa do outro no guardado de materiais)
  const materialClareando = obterMaterial(ESCURO_DO_CHAO, opcoes, { degrade: true, brilho: 0x000001 });
  const [corEscura, corClara] = [new Color(ESCURO_DO_CHAO), new Color(0xffffff)];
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
    const x = coluna * TAMANHO_DO_BLOCO;
    for (const grupo of [modelo.grupo, ponte.grupo]) {
      grupo.position.x = x;
      cena.add(grupo);
    }
    return { id, coluna, x, paleta, tipo, modelo, ponte, estaLiberada: true, temPonte: true };
  });
  const [primeira] = ilhas;
  agua.definirFila(primeira.x, COLUNAS_ENTRE_ILHAS * TAMANHO_DO_BLOCO, primeira.ponte.meio, primeira.modelo.mapaDaCosta, primeira.ponte.mapaDaCosta);
  let altura = 0;
  let liberadas = 0;
  let desenhada = null; // a grade do último desenho
  let esperandoPonte = null; // a ilha que vai ser liberada na cena

  // O vulto: a mesma ilha, com o chão escuro e as peças de uma cor só
  function pintarPeca(peca, materialEscuro) {
    peca.traverse((objeto) => {
      if (!objeto.isMesh) return;
      objeto.userData.materialDela ??= objeto.material;
      objeto.material = materialEscuro ?? objeto.userData.materialDela;
    });
  }
  function pintar(ilha, estaLiberada) {
    if (ilha.estaLiberada === estaLiberada) return;
    ilha.estaLiberada = estaLiberada;
    ilha.modelo.grupo.children.forEach((peca, i) => {
      const vulto = i === 0 ? materialDoChaoEscuro : materialDoVulto; // a primeira é o chão
      pintarPeca(peca, estaLiberada ? null : vulto);
    });
  }
  const achar = (id) => ilhas.find((ilha) => ilha.id === id);
  function mudarAltura(nova) {
    altura = nova;
    for (const { modelo, ponte } of ilhas) modelo.grupo.position.y = ponte.grupo.position.y = altura;
    const estaEmCima = altura > alturaDoFundo + 0.5;
    if (!estaEmCima) for (const ilha of ilhas) mostrar(ilha, false);
    agua.definirCostaDaFila(medirCostaDaIlha(altura), estaEmCima && altura > alturaEmQueORasoAparece ? raioDoRaso : 0, esperandoPonte ? liberadas - 1 : liberadas);
  }
  function mostrar(ilha, aparece) {
    ilha.modelo.grupo.visible = aparece;
    ilha.ponte.grupo.visible = aparece && ilha.temPonte;
  }

  function terminarCores(ilha) {
    for (const { peca, tamanho } of ilha.pecas ?? []) peca.scale.setScalar(tamanho);
    ilha.pecas = null;
    ilha.estaLiberada = null; // as cores ficaram misturadas: pintar passa por todas
  }
  // Sem a ponte que ainda não subiu, a beira das duas ilhas dela fica fechada
  function desenharIlha({ coluna, x, paleta, tipo, modelo, ponte }) {
    const nova = esperandoPonte;
    const vizinha = nova && ilhas[ilhas.indexOf(nova) - 1];
    const ehDaPonteQueFalta = (daColuna, daLinha) => nova && nova.ponte.grade.tem(daColuna - nova.coluna, daLinha)
      && !nova.modelo.grade.tem(daColuna - nova.coluna, daLinha) && !vizinha.modelo.grade.tem(daColuna - vizinha.coluna, daLinha);
    modelo.desenharPiso(x, 0, (daColuna, daLinha) => desenhada.tem(daColuna + coluna, daLinha) && !ehDaPonteQueFalta(daColuna + coluna, daLinha));
    ponte.desenhar(paleta, tipo, x, 0, (daColuna, daLinha) => desenhada.tem(daColuna + coluna, daLinha));
  }
  function redesenharAsDuas(ilha) {
    desenharIlha(ilhas[ilhas.indexOf(ilha) - 1]);
    desenharIlha(ilha);
  }

  return {
    mudarAltura,
    lerColuna: (id) => achar(id).coluna,
    // Os blocos dela, para a grade do hub (gradeDeBlocos.js): as ilhas e as pontes das liberadas
    arrumar(quantasLiberadas) {
      liberadas = quantasLiberadas;
      if (esperandoPonte) terminarCores(esperandoPonte); // saiu no meio da cena
      esperandoPonte = null;
      ilhas.forEach((ilha, i) => {
        pintar(ilha, i < liberadas);
        ilha.temPonte = i < liberadas;
      });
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
      ilhas.forEach(desenharIlha);
    },
    lerSolidos: () => ilhas.flatMap(({ x, modelo }) => modelo.solidosLocais.filter((solido) => !solido.estaFora).map((solido) => ({ ...solido, x: solido.x + x, soBloqueia: true }))),
    // ----- A cena da ilha liberada, nesta ordem (cenaDaIlhaNova.js) -----
    // Volta a ser um vulto, com a ponte no fundo
    prepararParaLiberar(id) {
      const ilha = achar(id);
      esperandoPonte = ilha;
      pintar(ilha, false);
      ilha.pecas = null;
      redesenharAsDuas(ilha);
      mudarAltura(0);
      ilha.ponte.grupo.position.y = alturaDoFundo;
    },
    subirPonte(id, fracao) {
      const ilha = achar(id);
      ilha.ponte.grupo.position.y = altura + (alturaDoFundo - altura) * (1 - fracao);
      if (fracao < 1 || !esperandoPonte) return;
      esperandoPonte = null;
      redesenharAsDuas(ilha);
      mudarAltura(altura); // o mar já faz espuma em volta dela
    },
    // O chão clareia, e as peças ganham a cor uma a uma, da ponte para o outro lado
    colorir(id, fracao) {
      const ilha = achar(id);
      const [chao, ...outras] = ilha.modelo.grupo.children;
      ilha.pecas ??= outras.map((peca) => ({ peca, tamanho: peca.scale.x, pintou: false, comeco: (1 - PECA_GANHANDO_COR) * (peca.position.x ? Math.min(1, Math.max(0, (peca.position.x + 6) / 12)) : 1) }));
      materialClareando.color.lerpColors(corEscura, corClara, fracao);
      pintarPeca(chao, materialClareando);
      for (const dela of ilha.pecas) {
        const daPeca = Math.min(1, (fracao - dela.comeco) / PECA_GANHANDO_COR);
        if (daPeca < 0) continue;
        if (!dela.pintou) pintarPeca(dela.peca, null);
        dela.pintou = true;
        // As que não têm lugar próprio (a lava, desenhada na ilha toda) ficam por último e só trocam de cor
        if (dela.peca.position.x) dela.peca.scale.setScalar(dela.tamanho * (1 + PULINHO * Math.sin(daPeca * Math.PI)));
      }
    },
    // Acabou, ou foi pulada em qualquer parte
    terminarDeLiberar(id) {
      const ilha = achar(id);
      this.subirPonte(id, 1);
      terminarCores(ilha);
      pintar(ilha, true);
    },
    atualizar(camera) {
      if (altura <= alturaDoFundo + 0.5) return;
      for (const ilha of ilhas) mostrar(ilha, Math.abs(ilha.x - camera.position.x) < METROS_QUE_APARECEM);
    },
  };
}
