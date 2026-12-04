// Modelo do personagem do jogador, feito pelo dono no arquivo modelos/personagem.fbx.
//
// O arquivo é lido uma vez, quando o jogo abre, e preparado para funcionar com o resto do jogo:
// 1. Tamanho: o modelo é encolhido para ALTURA_DO_PERSONAGEM, com os pés em y = 0 e olhando para +z.
// 2. Cores: a textura não veio junto, então cada malha ganha uma cor chapada (pele, cabelo,
//    roupa, saia, sapato), com a sombra toon de 2 tons do jogo. O contorno preto ("Borde")
//    já vem pronto no arquivo, como um casco virado do avesso.
// 3. Juntas: no arquivo, só o vestido estava preso aos ossos. Aqui cada ponto do modelo é
//    ligado à junta mais próxima (os "pesos" do esqueleto), usando as posições dos ossos do FBX.
//    As juntas são as MESMAS do resto do jogo (quadril, tronco, cabeça, ombros, cotovelos,
//    pernas, joelhos, tornozelos), então as animações de animacaoDoPersonagem.js funcionam sem mudar.
// 4. Pose de descanso: o arquivo vem com os braços abertos (pose em "A"). Os braços são
//    baixados para ficarem caídos ao lado do corpo, que é a pose de descanso das animações.
// 5. Rosto: o rosto do modelo é liso (olhos e boca estavam na textura). Aqui são calculados os
//    lugares dos desenhos do rosto do jogo (olhos, sobrancelhas, boca) e das costuras.
import * as THREE from 'three';
import { FBXLoader } from '../lib/addons/loaders/FBXLoader.js';

const CAMINHO_DO_MODELO = './modelos/personagem.fbx';
const ALTURA_DO_PERSONAGEM = 1.7;
const ABERTURA_DOS_BRACOS = 0.1; // radianos: os braços caem um pouco afastados do quadril

// Cada malha do arquivo vira uma parte com cor própria (nomes que vieram do Blender)
const PARTES_DAS_MALHAS = {
  export001: 'cabelo',
  Cabeza001: 'cabeca',
  Cuerpo: 'corpo',
  Cuerpo001: 'saia',
  Traje001: 'roupa',
  Cube: 'detalhe',
};
const NOME_DO_MATERIAL_DO_CONTORNO = 'Borde';

// Ordem dos grupos de material da malha final (personagem.js dá uma cor para cada um)
export const MATERIAIS_DO_PERSONAGEM = ['pele', 'cabelo', 'roupa', 'saia', 'sapato', 'detalhe', 'contorno'];

// Juntas do esqueleto, na ordem dos ossos. O personagem olha para +z: o lado DIREITO dele
// fica em x negativo. osso: nome do osso no FBX que dá a posição da junta.
const JUNTAS = [
  { nome: 'quadril', pai: null, osso: 'hip' },
  { nome: 'tronco', pai: 'quadril', osso: 'spine' },
  { nome: 'cabeca', pai: 'tronco', osso: 'neck' },
  { nome: 'ombroDireito', pai: 'tronco', osso: 'shoulder', lado: -1 },
  { nome: 'cotoveloDireito', pai: 'ombroDireito', osso: 'elbow', lado: -1 },
  { nome: 'antebracoDeBaixoDireito', pai: 'cotoveloDireito', osso: 'costura', lado: -1 },
  { nome: 'ombroEsquerdo', pai: 'tronco', osso: 'shoulder', lado: 1 },
  { nome: 'cotoveloEsquerdo', pai: 'ombroEsquerdo', osso: 'elbow', lado: 1 },
  { nome: 'antebracoDeBaixoEsquerdo', pai: 'cotoveloEsquerdo', osso: 'costura', lado: 1 },
  { nome: 'pernaDireita', pai: 'quadril', osso: 'thigh', lado: -1 },
  { nome: 'joelhoDireito', pai: 'pernaDireita', osso: 'knee', lado: -1 },
  { nome: 'tornozeloDireito', pai: 'joelhoDireito', osso: 'ankle', lado: -1 },
  { nome: 'pernaEsquerda', pai: 'quadril', osso: 'thigh', lado: 1 },
  { nome: 'joelhoEsquerdo', pai: 'pernaEsquerda', osso: 'knee', lado: 1 },
  { nome: 'tornozeloEsquerdo', pai: 'joelhoEsquerdo', osso: 'ankle', lado: 1 },
];
const INDICE_DA_JUNTA = Object.fromEntries(JUNTAS.map((junta, indice) => [junta.nome, indice]));
const JUNTAS_DOS_BRACOS = new Set(['ombro', 'cotovelo', 'antebracoDeBaixo'].flatMap((nome) => [nome + 'Direito', nome + 'Esquerdo']));
const JUNTAS_DAS_PERNAS = new Set(['perna', 'joelho', 'tornozelo'].flatMap((nome) => [nome + 'Direita', nome + 'Direito', nome + 'Esquerda', nome + 'Esquerdo']));

// Lê e prepara o modelo. Devolve tudo o que personagem.js precisa para montar cópias dele.
export async function prepararModeloDoPersonagem() {
  const arquivo = await new FBXLoader().loadAsync(CAMINHO_DO_MODELO);
  arquivo.updateMatrixWorld(true);

  const triangulos = lerTriangulos(arquivo);
  const normalizar = calcularNormalizacao(triangulos, arquivo);
  for (const triangulo of triangulos) {
    for (const ponto of triangulo.pontos) normalizar(ponto);
    for (const normal of triangulo.normais) normal.normalize();
  }
  const posicoes = lerPosicoesDosOssos(arquivo, normalizar);
  marcarCoresDoCorpo(triangulos, posicoes);

  // Pesos: cada ponto ligado a 1 ou 2 juntas
  const segmentos = criarSegmentos(posicoes);
  const limites = calcularLimitesDasParteDoCorpo(triangulos, posicoes);
  const converterOsso = criarConversorDosOssos(arquivo, normalizar);
  for (const triangulo of triangulos) {
    triangulo.pesos = triangulo.pontos.map((ponto, k) => {
      const geometricos = () => pesarPonto(ponto, triangulo.parte, segmentos, posicoes, limites);
      if (!triangulo.pesosOriginais) return geometricos();
      return limparPesosDoTronco(converterPesos(triangulo.pesosOriginais[k], converterOsso), ponto, segmentos) || geometricos();
    });
  }
  copiarPesosDoVestidoParaOCorpo(triangulos);

  // Braços caídos: gira ombros e cotovelos e "assa" a nova pose nos pontos
  baixarOsBracos(triangulos, posicoes);

  const geometria = montarGeometria(triangulos);
  const juntas = JUNTAS.map((junta) => {
    const posicao = posicoes[junta.nome];
    const posicaoDoPai = junta.pai ? posicoes[junta.pai] : new THREE.Vector3();
    return { nome: junta.nome, pai: junta.pai, posicaoNoPai: posicao.clone().sub(posicaoDoPai) };
  });
  const inversasDosOssos = JUNTAS.map((junta) => new THREE.Matrix4().makeTranslation(posicoes[junta.nome].clone().negate()));

  const medidas = {
    alturaDoQuadril: posicoes.quadril.y,
    comprimentoDaCoxa: posicoes.joelhoDireito.distanceTo(posicoes.pernaDireita),
    comprimentoDaCanela: posicoes.tornozeloDireito.distanceTo(posicoes.joelhoDireito),
    metadeDoAntebraco: posicoes.pulsoDireito.distanceTo(posicoes.antebracoDeBaixoDireito),
  };

  return {
    geometria,
    juntas,
    inversasDosOssos,
    medidas,
    rosto: calcularLugaresDoRosto(triangulos, posicoes),
    costuras: calcularLugaresDasCosturas(triangulos, posicoes),
    direcaoDosAntebracos: {
      Direito: posicoes.pulsoDireito.clone().sub(posicoes.antebracoDeBaixoDireito).normalize(),
      Esquerdo: posicoes.pulsoEsquerdo.clone().sub(posicoes.antebracoDeBaixoEsquerdo).normalize(),
    },
    quantidadeDeTriangulos: triangulos.filter((triangulo) => triangulo.material !== 'contorno').length,
  };
}

// ---------- Leitura do arquivo ----------

// Junta os triângulos de todas as malhas, já na posição do mundo do arquivo.
// Cada triângulo guarda a parte (cabelo, corpo...) e se é do contorno.
function lerTriangulos(arquivo) {
  const triangulos = [];
  const matrizDaNormal = new THREE.Matrix3();
  arquivo.traverse((malha) => {
    if (!malha.isMesh) return;
    const parte = PARTES_DAS_MALHAS[malha.name];
    const geometria = malha.geometry;
    if (!parte || !geometria.attributes.position || geometria.attributes.position.count === 0) return;
    matrizDaNormal.getNormalMatrix(malha.matrixWorld);
    const materiais = Array.isArray(malha.material) ? malha.material : [malha.material];
    const grupos = geometria.groups.length > 0 ? geometria.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
    const indice = geometria.index;
    const quantidade = indice ? indice.count : geometria.attributes.position.count;
    for (const grupo of grupos) {
      const ehContorno = materiais[grupo.materialIndex]?.name === NOME_DO_MATERIAL_DO_CONTORNO;
      const fim = Math.min(grupo.start + grupo.count, quantidade);
      for (let i = grupo.start; i + 2 < fim + 0; i += 3) {
        const pontos = [];
        const normais = [];
        const pesosOriginais = [];
        for (let k = 0; k < 3; k++) {
          const vertice = indice ? indice.getX(i + k) : i + k;
          const ponto = new THREE.Vector3().fromBufferAttribute(geometria.attributes.position, vertice);
          const normal = new THREE.Vector3().fromBufferAttribute(geometria.attributes.normal, vertice);
          if (malha.isSkinnedMesh) {
            // Malha com ossos (o vestido): guardada numa pose, mostrada em outra. Passa pelos ossos.
            // Os pesos que vieram do Blender também são guardados (os nomes dos ossos e quanto cada um manda).
            pesosOriginais.push(lerPesosOriginais(malha, vertice));
            const pontaDaNormal = ponto.clone().addScaledVector(normal, 0.01);
            malha.applyBoneTransform(vertice, ponto);
            malha.applyBoneTransform(vertice, pontaDaNormal);
            normal.copy(pontaDaNormal.sub(ponto));
          }
          pontos.push(ponto.applyMatrix4(malha.matrixWorld));
          normais.push(normal.applyMatrix3(matrizDaNormal));
        }
        triangulos.push({ parte, material: ehContorno ? 'contorno' : parte, pontos, normais, pesosOriginais: pesosOriginais.length ? pesosOriginais : null });
      }
    }
  });
  for (const triangulo of triangulos) {
    if (triangulo.material === 'cabeca' || triangulo.material === 'corpo') triangulo.material = 'pele';
  }
  return triangulos;
}

// [[nome do osso, peso], ...] de um ponto de uma malha com ossos
function lerPesosOriginais(malha, vertice) {
  const indices = malha.geometry.attributes.skinIndex;
  const pesos = malha.geometry.attributes.skinWeight;
  const lista = [];
  for (let k = 0; k < 4; k++) {
    const peso = pesos.getComponent(vertice, k);
    if (peso > 0.001) lista.push([malha.skeleton.bones[indices.getComponent(vertice, k)].name, peso]);
  }
  return lista;
}

// Encolhe para a altura do jogo, pés no chão e centro do quadril em x = z = 0
function calcularNormalizacao(triangulos, arquivo) {
  const caixa = new THREE.Box3();
  for (const triangulo of triangulos) for (const ponto of triangulo.pontos) caixa.expandByPoint(ponto);
  const escala = ALTURA_DO_PERSONAGEM / (caixa.max.y - caixa.min.y);
  const quadril = arquivo.getObjectByName('hip').getWorldPosition(new THREE.Vector3());
  const deslocamento = new THREE.Vector3(quadril.x, caixa.min.y, quadril.z);
  return (ponto) => ponto.sub(deslocamento).multiplyScalar(escala);
}

// Posições das juntas (já normalizadas). Os ossos do lado "l_" ficam em x positivo.
function lerPosicoesDosOssos(arquivo, normalizar) {
  const ler = (nome) => normalizar(arquivo.getObjectByName(nome).getWorldPosition(new THREE.Vector3()));
  const posicoes = {};
  for (const junta of JUNTAS) {
    if (junta.osso === 'costura') continue;
    if (!junta.lado) { posicoes[junta.nome] = ler(junta.osso); continue; }
    const ladoA = ler('l_' + junta.osso);
    const ladoB = ler('r_' + junta.osso);
    // Confere pela posição: o lado com x negativo é o direito do personagem
    const [direito, esquerdo] = ladoA.x < ladoB.x ? [ladoA, ladoB] : [ladoB, ladoA];
    posicoes[junta.nome] = junta.lado < 0 ? direito : esquerdo;
  }
  for (const [lado, sinal] of [['Direito', -1], ['Esquerdo', 1]]) {
    const pulsoA = ler('l_wrist');
    const pulsoB = ler('r_wrist');
    posicoes['pulso' + lado] = (pulsoA.x < pulsoB.x) === (sinal < 0) ? pulsoA : pulsoB;
    // A costura (GDD 2) fica no meio do antebraço: dali para baixo é a parte trocável
    posicoes['antebracoDeBaixo' + lado] = posicoes['cotovelo' + lado].clone().lerp(posicoes['pulso' + lado], 0.5);
  }
  return posicoes;
}

// O corpo leva 3 cores: pele, sapato (nos pés) e roupa (onde fica por baixo do vestido:
// na textura que não veio, essas partes eram de roupa e aparecem pelos buracos do vestido)
const DISTANCIA_PARA_SER_ROUPA = 0.025; // metros até o vestido mais próximo
function marcarCoresDoCorpo(triangulos, posicoes) {
  const alturaDoSapato = Math.max(posicoes.tornozeloDireito.y, posicoes.tornozeloEsquerdo.y) + 0.02;
  const alturaDoDecote = posicoes.ombroDireito.y - 0.05;
  const larguraDoTronco = Math.abs(posicoes.ombroDireito.x) * 0.9;
  const centro = (triangulo) => triangulo.pontos[0].clone().add(triangulo.pontos[1]).add(triangulo.pontos[2]).divideScalar(3);
  const centrosDoVestido = triangulos.filter((triangulo) => triangulo.parte === 'roupa' && triangulo.material !== 'contorno').map(centro);
  const pintar = (triangulo, parte) => {
    triangulo.parte = parte;
    if (triangulo.material !== 'contorno') triangulo.material = parte;
  };
  for (const triangulo of triangulos) {
    if (triangulo.parte !== 'corpo') continue;
    const meio = centro(triangulo);
    if (meio.y < alturaDoSapato) { pintar(triangulo, 'sapato'); continue; }
    const ehTronco = meio.y > posicoes.quadril.y && meio.y < alturaDoDecote && Math.abs(meio.x) < larguraDoTronco;
    const estaEmbaixoDoVestido = centrosDoVestido.some((centroDoVestido) => centroDoVestido.distanceTo(meio) < DISTANCIA_PARA_SER_ROUPA);
    // Continua sendo "corpo" para os pesos; só a cor muda
    if (ehTronco || estaEmbaixoDoVestido) {
      if (triangulo.material !== 'contorno') triangulo.material = 'roupa';
    }
  }
}

// ---------- Pesos (que junta move cada ponto) ----------

// Cada junta "manda" num pedaço de reta (osso): do ponto da junta até a próxima
function criarSegmentos(posicoes) {
  const meioDasCoxas = posicoes.pernaDireita.clone().lerp(posicoes.pernaEsquerda, 0.5);
  const segmentos = {
    quadril: [meioDasCoxas, posicoes.tronco],
    tronco: [posicoes.tronco, posicoes.cabeca],
    cabeca: [posicoes.cabeca, posicoes.cabeca.clone().add(new THREE.Vector3(0, 0.25, 0))],
  };
  for (const lado of ['Direito', 'Esquerdo']) {
    const feminino = lado === 'Direito' ? 'Direita' : 'Esquerda';
    const pulso = posicoes['pulso' + lado];
    const fimDaMao = pulso.clone().add(pulso.clone().sub(posicoes['cotovelo' + lado]).normalize().multiplyScalar(0.12));
    segmentos['ombro' + lado] = [posicoes['ombro' + lado], posicoes['cotovelo' + lado]];
    segmentos['cotovelo' + lado] = [posicoes['cotovelo' + lado], posicoes['antebracoDeBaixo' + lado]];
    segmentos['antebracoDeBaixo' + lado] = [posicoes['antebracoDeBaixo' + lado], fimDaMao];
    segmentos['perna' + feminino] = [posicoes['perna' + feminino], posicoes['joelho' + lado]];
    segmentos['joelho' + lado] = [posicoes['joelho' + lado], posicoes['tornozelo' + lado]];
    const tornozelo = posicoes['tornozelo' + lado];
    segmentos['tornozelo' + lado] = [tornozelo, tornozelo.clone().add(new THREE.Vector3(0, -0.06, 0.12))];
  }
  return segmentos;
}

// Altura da cintura e da barra da saia (para a saia acompanhar um pouco as coxas)
function calcularLimitesDasParteDoCorpo(triangulos) {
  const caixaDaSaia = new THREE.Box3();
  for (const triangulo of triangulos) {
    if (triangulo.parte === 'saia') for (const ponto of triangulo.pontos) caixaDaSaia.expandByPoint(ponto);
  }
  return { cinturaDaSaia: caixaDaSaia.max.y, barraDaSaia: caixaDaSaia.min.y };
}

const pontoNoSegmento = new THREE.Vector3();
const direcaoDoSegmento = new THREE.Vector3();
function medirDistanciaAoSegmento(ponto, [inicio, fim]) {
  direcaoDoSegmento.copy(fim).sub(inicio);
  const proporcao = THREE.MathUtils.clamp(ponto.clone().sub(inicio).dot(direcaoDoSegmento) / direcaoDoSegmento.lengthSq(), 0, 1);
  pontoNoSegmento.copy(inicio).addScaledVector(direcaoDoSegmento, proporcao);
  return ponto.distanceTo(pontoNoSegmento);
}

// Ossos do FBX → juntas do jogo. O lado "l_" ou "r_" é conferido pela posição (x negativo = direito).
const JUNTAS_DOS_OSSOS = {
  root: 'quadril', hip: 'quadril', spine: 'tronco', neck: 'cabeca', neck_end: 'cabeca',
  shoulder: 'ombro', elbow: 'cotovelo', wrist: 'antebracoDeBaixo', wrist_end: 'antebracoDeBaixo',
  thigh: 'perna', knee: 'joelho', ankle: 'tornozelo', ankle_end: 'tornozelo',
};
function criarConversorDosOssos(arquivo, normalizar) {
  const ladoDoL = normalizar(arquivo.getObjectByName('l_shoulder').getWorldPosition(new THREE.Vector3())).x < 0 ? 'Direito' : 'Esquerdo';
  const ladoDoR = ladoDoL === 'Direito' ? 'Esquerdo' : 'Direito';
  return (nomeDoOsso) => {
    const temLado = /^[lr]_/.test(nomeDoOsso);
    const junta = JUNTAS_DOS_OSSOS[temLado ? nomeDoOsso.slice(2) : nomeDoOsso];
    if (!junta) return INDICE_DA_JUNTA.tronco;
    if (!temLado) return INDICE_DA_JUNTA[junta];
    const lado = nomeDoOsso[0] === 'l' ? ladoDoL : ladoDoR;
    const nome = junta === 'perna' ? 'perna' + (lado === 'Direito' ? 'Direita' : 'Esquerda') : junta + lado;
    return INDICE_DA_JUNTA[nome];
  };
}

// Soma os pesos que caem na mesma junta e fica com as 4 maiores (o máximo por ponto)
function converterPesos(pesosOriginais, converterOsso) {
  const somas = new Map();
  for (const [nomeDoOsso, peso] of pesosOriginais) {
    const indice = converterOsso(nomeDoOsso);
    somas.set(indice, (somas.get(indice) || 0) + peso);
  }
  const lista = [...somas].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const total = lista.reduce((soma, [, peso]) => soma + peso, 0) || 1;
  return lista.map(([indice, peso]) => [indice, peso / total]);
}

// No arquivo, as mãos ficavam quase encostadas no quadril, e a barra do vestido ganhou peso do
// antebraço e da mão: levantar o braço puxaria o vestido junto. Os pesos de braço de pontos
// longe do osso do braço são tirados. Devolve null se não sobrar nada.
function limparPesosDoTronco(pesos, ponto, segmentos) {
  const restantes = pesos.filter(([indice]) => {
    const nome = JUNTAS[indice].nome;
    return !JUNTAS_DOS_BRACOS.has(nome) || estaPertoDoBraco(ponto, nome, segmentos);
  });
  if (restantes.length === pesos.length) return pesos;
  const total = restantes.reduce((soma, [, peso]) => soma + peso, 0);
  if (total < 0.2) return null;
  return restantes.map(([indice, peso]) => [indice, peso / total]);
}

// O corpo por baixo do vestido segue o vestido: cada ponto do tronco, ombro ou coxa copia os
// pesos do ponto do vestido mais próximo. Assim o corpo não fura o vestido quando dobra.
const DISTANCIA_PARA_COPIAR_PESOS = 0.04;
const JUNTAS_QUE_COPIAM_DO_VESTIDO = new Set(['quadril', 'tronco', 'cabeca', 'ombroDireito', 'ombroEsquerdo', 'pernaDireita', 'pernaEsquerda']
  .map((nome) => INDICE_DA_JUNTA[nome]));
function copiarPesosDoVestidoParaOCorpo(triangulos) {
  // Grade de cubos: só compara com os pontos do vestido nos cubos vizinhos (bem mais rápido)
  const tamanhoDoCubo = DISTANCIA_PARA_COPIAR_PESOS;
  const chave = (x, y, z) => x + '|' + y + '|' + z;
  const grade = new Map();
  for (const triangulo of triangulos) {
    if (triangulo.parte !== 'roupa') continue;
    triangulo.pontos.forEach((ponto, k) => {
      const cubo = chave(Math.floor(ponto.x / tamanhoDoCubo), Math.floor(ponto.y / tamanhoDoCubo), Math.floor(ponto.z / tamanhoDoCubo));
      if (!grade.has(cubo)) grade.set(cubo, []);
      grade.get(cubo).push({ ponto, pesos: triangulo.pesos[k] });
    });
  }
  for (const triangulo of triangulos) {
    if (triangulo.parte !== 'corpo') continue;
    triangulo.pontos.forEach((ponto, k) => {
      if (!JUNTAS_QUE_COPIAM_DO_VESTIDO.has(triangulo.pesos[k][0][0])) return;
      const cuboX = Math.floor(ponto.x / tamanhoDoCubo);
      const cuboY = Math.floor(ponto.y / tamanhoDoCubo);
      const cuboZ = Math.floor(ponto.z / tamanhoDoCubo);
      let maisPerto = null;
      let menorDistancia = DISTANCIA_PARA_COPIAR_PESOS;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        for (const doVestido of grade.get(chave(cuboX + dx, cuboY + dy, cuboZ + dz)) || []) {
          const distancia = doVestido.ponto.distanceTo(ponto);
          if (distancia < menorDistancia) { menorDistancia = distancia; maisPerto = doVestido; }
        }
      }
      if (maisPerto) triangulo.pesos[k] = maisPerto.pesos;
    });
  }
}

// Um ponto só segue um osso do braço se estiver bem perto dele, ou bem mais perto dele do que do
// tronco e das pernas. (No arquivo, a mão fica quase encostada no quadril.)
const ALCANCE_CERTO_DO_BRACO = 0.05; // metros
const JUNTAS_DO_MEIO_DO_CORPO = ['quadril', 'tronco', 'pernaDireita', 'pernaEsquerda'];
function estaPertoDoBraco(ponto, nome, segmentos) {
  const distanciaAoBraco = medirDistanciaAoSegmento(ponto, segmentos[nome]);
  if (distanciaAoBraco < ALCANCE_CERTO_DO_BRACO) return true;
  const distanciaAoMeio = Math.min(...JUNTAS_DO_MEIO_DO_CORPO.map((outro) => medirDistanciaAoSegmento(ponto, segmentos[outro])));
  return distanciaAoBraco < distanciaAoMeio * 0.5;
}

// Juntas vizinhas (pai e filhas): só entre elas o peso se mistura, para a dobra ficar suave
function listarVizinhas(nome) {
  const junta = JUNTAS[INDICE_DA_JUNTA[nome]];
  return JUNTAS.filter((outra) => outra.pai === nome || outra.nome === junta.pai).map((outra) => outra.nome);
}

// Devolve [[índice da junta, peso], ...] para um ponto
function pesarPonto(ponto, parte, segmentos, posicoes, limites) {
  if (parte === 'cabelo' || parte === 'cabeca') return [[INDICE_DA_JUNTA.cabeca, 1]];
  if (parte === 'detalhe') return [[INDICE_DA_JUNTA.tronco, 1]];
  if (parte === 'saia') {
    // Em cima segue o quadril; perto da barra, metade da coxa do mesmo lado
    const proporcao = THREE.MathUtils.clamp((limites.cinturaDaSaia - ponto.y) / (limites.cinturaDaSaia - limites.barraDaSaia), 0, 1);
    const coxa = ponto.x < 0 ? 'pernaDireita' : 'pernaEsquerda';
    const pesoDaCoxa = 0.5 * proporcao;
    return [[INDICE_DA_JUNTA.quadril, 1 - pesoDaCoxa], [INDICE_DA_JUNTA[coxa], pesoDaCoxa]];
  }

  // Corpo, roupa e sapato: a junta mais próxima, com regras para não misturar partes distantes
  const larguraDoOmbro = Math.abs(posicoes.ombroDireito.x);
  const alturaDasCoxas = posicoes.pernaDireita.y + 0.03;
  const permitida = (nome) => {
    const junta = JUNTAS[INDICE_DA_JUNTA[nome]];
    if (junta.lado && Math.sign(ponto.x) !== junta.lado && Math.abs(ponto.x) > 0.01) return false;
    if (JUNTAS_DOS_BRACOS.has(nome)) {
      return Math.abs(ponto.x) > larguraDoOmbro * 0.8 && estaPertoDoBraco(ponto, nome, segmentos);
    }
    if (JUNTAS_DAS_PERNAS.has(nome)) return ponto.y < alturaDasCoxas;
    if (nome === 'cabeca') return ponto.y > posicoes.cabeca.y - 0.02;
    return true;
  };
  let melhor = null;
  let distanciaDaMelhor = Infinity;
  for (const nome of Object.keys(segmentos)) {
    if (!permitida(nome)) continue;
    const distancia = medirDistanciaAoSegmento(ponto, segmentos[nome]);
    if (distancia < distanciaDaMelhor) { melhor = nome; distanciaDaMelhor = distancia; }
  }
  let segunda = null;
  let distanciaDaSegunda = Infinity;
  for (const nome of listarVizinhas(melhor)) {
    if (!permitida(nome)) continue;
    const distancia = medirDistanciaAoSegmento(ponto, segmentos[nome]);
    if (distancia < distanciaDaSegunda) { segunda = nome; distanciaDaSegunda = distancia; }
  }
  if (!segunda || distanciaDaSegunda > distanciaDaMelhor * 2) return [[INDICE_DA_JUNTA[melhor], 1]];
  // Quanto mais perto, mais peso (potência 4: a mistura fica só perto da dobra)
  const forcaDaMelhor = 1 / Math.max(distanciaDaMelhor, 0.001) ** 4;
  const forcaDaSegunda = 1 / Math.max(distanciaDaSegunda, 0.001) ** 4;
  const total = forcaDaMelhor + forcaDaSegunda;
  return [[INDICE_DA_JUNTA[melhor], forcaDaMelhor / total], [INDICE_DA_JUNTA[segunda], forcaDaSegunda / total]];
}

// ---------- Pose de descanso ----------

// Gira ombros e cotovelos para os braços caírem ao lado do corpo e grava os pontos nessa pose
function baixarOsBracos(triangulos, posicoes) {
  const matrizes = JUNTAS.map(() => new THREE.Matrix4());
  const rotacoes = JUNTAS.map(() => new THREE.Quaternion());
  for (const [lado, sinal] of [['Direito', -1], ['Esquerdo', 1]]) {
    const ombro = posicoes['ombro' + lado];
    const cotovelo = posicoes['cotovelo' + lado];
    const pulso = posicoes['pulso' + lado];
    const direcaoDesejada = new THREE.Vector3(sinal * Math.sin(ABERTURA_DOS_BRACOS), -Math.cos(ABERTURA_DOS_BRACOS), 0);
    const giroDoOmbro = new THREE.Quaternion().setFromUnitVectors(cotovelo.clone().sub(ombro).normalize(), direcaoDesejada);
    const novoCotovelo = ombro.clone().add(cotovelo.clone().sub(ombro).applyQuaternion(giroDoOmbro));
    const antebracoGirado = pulso.clone().sub(cotovelo).applyQuaternion(giroDoOmbro).normalize();
    const giroDoAntebraco = new THREE.Quaternion().setFromUnitVectors(antebracoGirado, direcaoDesejada).multiply(giroDoOmbro);

    const matrizDoOmbro = girarEmVoltaDe(ombro, giroDoOmbro, ombro);
    const matrizDoAntebraco = girarEmVoltaDe(cotovelo, giroDoAntebraco, novoCotovelo);
    matrizes[INDICE_DA_JUNTA['ombro' + lado]] = matrizDoOmbro;
    rotacoes[INDICE_DA_JUNTA['ombro' + lado]] = giroDoOmbro;
    for (const nome of ['cotovelo' + lado, 'antebracoDeBaixo' + lado]) {
      matrizes[INDICE_DA_JUNTA[nome]] = matrizDoAntebraco;
      rotacoes[INDICE_DA_JUNTA[nome]] = giroDoAntebraco;
    }
    posicoes['antebracoDeBaixo' + lado].applyMatrix4(matrizDoAntebraco);
    posicoes['pulso' + lado].applyMatrix4(matrizDoAntebraco);
    posicoes['cotovelo' + lado] = novoCotovelo;
  }

  const somaDoPonto = new THREE.Vector3();
  const somaDaNormal = new THREE.Vector3();
  const parcela = new THREE.Vector3();
  for (const triangulo of triangulos) {
    for (let k = 0; k < 3; k++) {
      somaDoPonto.set(0, 0, 0);
      somaDaNormal.set(0, 0, 0);
      for (const [indice, peso] of triangulo.pesos[k]) {
        somaDoPonto.addScaledVector(parcela.copy(triangulo.pontos[k]).applyMatrix4(matrizes[indice]), peso);
        somaDaNormal.addScaledVector(parcela.copy(triangulo.normais[k]).applyQuaternion(rotacoes[indice]), peso);
      }
      triangulo.pontos[k].copy(somaDoPonto);
      triangulo.normais[k].copy(somaDaNormal).normalize();
    }
  }
}

// Matriz que gira em volta de "centro" e leva o centro para "destino"
function girarEmVoltaDe(centro, giro, destino) {
  return new THREE.Matrix4().makeTranslation(destino.x, destino.y, destino.z)
    .multiply(new THREE.Matrix4().makeRotationFromQuaternion(giro))
    .multiply(new THREE.Matrix4().makeTranslation(-centro.x, -centro.y, -centro.z));
}

// ---------- Malha final ----------

// Uma geometria só, com um grupo por material (uma chamada de desenho por cor)
function montarGeometria(triangulos) {
  const ordenados = [...triangulos].sort((a, b) =>
    MATERIAIS_DO_PERSONAGEM.indexOf(a.material) - MATERIAIS_DO_PERSONAGEM.indexOf(b.material));
  const quantidadeDePontos = ordenados.length * 3;
  const posicoes = new Float32Array(quantidadeDePontos * 3);
  const normais = new Float32Array(quantidadeDePontos * 3);
  const indicesDosOssos = new Uint16Array(quantidadeDePontos * 4);
  const pesos = new Float32Array(quantidadeDePontos * 4);
  const geometria = new THREE.BufferGeometry();
  let inicioDoGrupo = 0;
  let materialAtual = null;
  ordenados.forEach((triangulo, numero) => {
    if (triangulo.material !== materialAtual) {
      if (materialAtual !== null) geometria.addGroup(inicioDoGrupo, numero * 3 - inicioDoGrupo, MATERIAIS_DO_PERSONAGEM.indexOf(materialAtual));
      materialAtual = triangulo.material;
      inicioDoGrupo = numero * 3;
    }
    for (let k = 0; k < 3; k++) {
      const vertice = numero * 3 + k;
      triangulo.pontos[k].toArray(posicoes, vertice * 3);
      triangulo.normais[k].toArray(normais, vertice * 3);
      triangulo.pesos[k].forEach(([indice, peso], posicao) => {
        indicesDosOssos[vertice * 4 + posicao] = indice;
        pesos[vertice * 4 + posicao] = peso;
      });
    }
  });
  geometria.addGroup(inicioDoGrupo, ordenados.length * 3 - inicioDoGrupo, MATERIAIS_DO_PERSONAGEM.indexOf(materialAtual));
  geometria.setAttribute('position', new THREE.BufferAttribute(posicoes, 3));
  geometria.setAttribute('normal', new THREE.BufferAttribute(normais, 3));
  geometria.setAttribute('skinIndex', new THREE.BufferAttribute(indicesDosOssos, 4));
  geometria.setAttribute('skinWeight', new THREE.BufferAttribute(pesos, 4));
  geometria.computeBoundingSphere();
  return geometria;
}

// ---------- Lugares dos desenhos ----------

// Procura a superfície da frente (vindo de +z) de algumas partes, num ponto x, y
function criarProcuradorDaFrente(triangulos, partes) {
  const lista = triangulos.filter((triangulo) => partes.includes(triangulo.parte) && triangulo.material !== 'contorno');
  const posicoes = new Float32Array(lista.length * 9);
  lista.forEach((triangulo, numero) => triangulo.pontos.forEach((ponto, k) => ponto.toArray(posicoes, numero * 9 + k * 3)));
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(posicoes, 3));
  const malha = new THREE.Mesh(geometria, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  malha.updateMatrixWorld(true);
  const raio = new THREE.Raycaster();
  return (x, y) => {
    raio.set(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1));
    const acerto = raio.intersectObject(malha)[0];
    if (!acerto) return null;
    return { posicao: acerto.point.clone(), normal: acerto.face.normal.clone().setZ(Math.abs(acerto.face.normal.z)).normalize() };
  };
}

// Olhos, sobrancelhas e boca, medidos pela caixa da cabeça (em relação à junta da cabeça)
function calcularLugaresDoRosto(triangulos, posicoes) {
  const caixa = new THREE.Box3();
  for (const triangulo of triangulos) {
    if (triangulo.parte === 'cabeca' && triangulo.material !== 'contorno') for (const ponto of triangulo.pontos) caixa.expandByPoint(ponto);
  }
  const altura = caixa.max.y - caixa.min.y;
  const largura = caixa.max.x - caixa.min.x;
  const procurar = criarProcuradorDaFrente(triangulos, ['cabeca']);
  const lugar = (x, proporcaoDaAltura) => {
    const achado = procurar(x, caixa.min.y + altura * proporcaoDaAltura);
    if (!achado) return null;
    achado.posicao.sub(posicoes.cabeca);
    return achado;
  };
  return {
    largura,
    olhos: [-1, 1].map((lado) => lugar(lado * largura * 0.17, 0.36)),
    sobrancelhas: [-1, 1].map((lado) => lugar(lado * largura * 0.17, 0.47)),
    boca: lugar(0, 0.16),
  };
}

// Costuras (GDD 2): no meio dos antebraços e das canelas, viradas para a frente
function calcularLugaresDasCosturas(triangulos, posicoes) {
  const procurar = criarProcuradorDaFrente(triangulos, ['corpo']);
  const costuras = [];
  for (const lado of ['Direito', 'Esquerdo']) {
    const naCostura = posicoes['antebracoDeBaixo' + lado];
    const doBraco = procurar(naCostura.x, naCostura.y);
    if (doBraco) costuras.push({ junta: 'cotovelo' + lado, posicao: doBraco.posicao.sub(posicoes['cotovelo' + lado]), normal: doBraco.normal });
    const meioDaCanela = posicoes['joelho' + lado].clone().lerp(posicoes['tornozelo' + lado], 0.45);
    const daCanela = procurar(meioDaCanela.x, meioDaCanela.y);
    if (daCanela) costuras.push({ junta: 'joelho' + lado, posicao: daCanela.posicao.sub(posicoes['joelho' + lado]), normal: daCanela.normal });
  }
  return costuras;
}
