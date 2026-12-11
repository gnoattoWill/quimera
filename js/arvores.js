// Árvores do Cerrado em 3D (versão 0.19.16; antes eram desenhos em "billboard"). Modelo low poly
// no estilo do MODELAGEM.md: tronco torto com 2 galhos e copa de 5 bolas facetadas, toon de
// 2 tons e contorno preto. Mesmo tamanho do desenho antigo: 3,2 m de largura e 4,4 m de altura.
//
// Escalar e destruir (decisão do dono, versão 0.19.10):
// - o tronco é uma coluna invisível de 1 x 1 m (o quadradinho da grade, terreno.js): agarra
//   igual a uma parede, sobe e fica em pé em cima da copa;
// - 3 acertos do jogador (golpe, pesado, mergulho ou tiro) ou 1 de qualquer ataque do chefe
//   derrubam a árvore: ela tomba NA DIREÇÃO DO GOLPE (para longe de quem bateu), fica um pouco
//   deitada no chão e some, deixando um toco baixo (dá para passar por cima). Quem estava nela
//   cai. Todas voltam ao entrar de novo no mapa.
//
// Desempenho: todas as árvores são UMA peça só (InstancedMesh: a mesma peça desenhada várias
// vezes num pedido só, cada cópia com posição, giro e tamanho próprios). O contorno, os tocos
// (e o contorno deles) e as sombras redondas são outras 4. Total: 6 pedidos de desenho,
// quantas árvores houver. O "rolling log" (curvatura.js) é feito no shader de cada ponto.
//
// Tipos (versão 0.20.0): 'arvore' (Cerrado) e 'mandacaru' (Caatinga: cacto colunar com braços
// que sobem e uma flor no topo). Escalam e caem do mesmo jeito; cada tipo é uma peça
// instanciada a mais (com o contorno dela).
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { criarPecaPorAneis, criarPecaPorAneis3D, criarTuboPorCaminho, anelRedondo, juntarGeometrias, criarGeometriaDoContorno } from './geometriaFacetada.js';
import { obterMaterial, obterMaterialDoContorno } from './personagem.js';
import { colocarSolidoExtra, tirarSolidoExtra, acharCentroDoQuadradinho } from './terreno.js';

const GOLPES_PARA_DERRUBAR = 3; // do jogador (do chefe: 1)
const DURACAO_DA_TREMIDA = 0.35; // segundos balançando depois de um golpe
const DURACAO_DA_QUEDA = 0.8; // segundos tombando
const ANGULO_DEITADA = 1.42; // radianos: quase deitada (a copa apoia no chão)
const TEMPO_DEITADA = 1.2; // segundos no chão antes de sumir
const DURACAO_DO_SUMICO = 0.4; // segundos encolhendo até sumir
const RAIO_DA_SOMBRA_DO_TOCO = 0.45;
const VARIACAO_DO_TAMANHO = 0.3; // 0,85x a 1,15x
const ESPESSURA_DO_CONTORNO = 0.05;

const OPCOES_DO_MATERIAL = { usarCurvatura: true };
const COR_DO_TRONCO = new THREE.Color(0x7a5034);
const COR_DO_CORTE = new THREE.Color(0xe0b880);
const COR_DA_COPA = new THREE.Color(0x6f8a36);
const COR_DO_MANDACARU = new THREE.Color(0x4f8a5a);
const COR_DA_FLOR = new THREE.Color(0xf07aa8);

// As peças guardam uma "luz" cinza por ponto (geometriaFacetada.js); aqui a luz vira cor
// (luz x cor da parte). Assim tronco e copa saem numa geometria só, com um material só.
export function pintarGeometria(geometria, cor, luzExtra = 1) {
  const cores = geometria.attributes.color.array;
  for (let i = 0; i < cores.length; i += 3) {
    cores[i] *= cor.r * luzExtra;
    cores[i + 1] *= cor.g * luzExtra;
    cores[i + 2] *= cor.b * luzExtra;
  }
  return geometria;
}

// Galho torto: anéis que seguem uma linha de pontos [x, y, z, raio], afinando
function criarGalho(caminho, luzDeBaixo, luzDeCima) {
  const aneis = caminho.map(([x, y, z, raio], indice) => ({
    luz: luzDeBaixo + ((luzDeCima - luzDeBaixo) * indice) / (caminho.length - 1),
    pontos: anelRedondo(5, raio, raio).map(([px, pz]) => [x + px, y, z + pz]),
  }));
  return criarPecaPorAneis3D(aneis);
}

// Bola da copa: um "pão" facetado de 7 lados, mais largo no meio e com a barriga achatada
function criarBolaDaCopa(tamanho, luz) {
  const raio = (fator) => anelRedondo(7, fator, fator * 0.92);
  return criarPecaPorAneis([
    { y: -0.5, pontos: raio(0.55), luz: 0.7 * luz },
    { y: -0.1, pontos: raio(1.0), luz: 0.85 * luz },
    { y: 0.4, pontos: raio(0.9), luz: 1.0 * luz },
    { y: 0.8, pontos: raio(0.5), luz: 1.1 * luz },
    { y: 0.98, pontos: [[0, 0]], luz: 1.15 * luz },
  ]);
}

function montarGeometriaDaArvore() {
  const pecas = [];
  const colocar = (geometria, x = 0, y = 0, z = 0, escala = 1) => pecas.push({
    geometria, matriz: new THREE.Matrix4().makeScale(escala, escala, escala).setPosition(x, y, z),
  });
  // Tronco torto (entra um pouco no chão) e 2 galhos que somem dentro da copa
  colocar(pintarGeometria(criarGalho([
    [0, -0.1, 0, 0.24], [0.05, 0.7, 0, 0.19], [-0.08, 1.5, 0.04, 0.16], [0.02, 2.4, 0, 0.12],
  ], 0.7, 1), COR_DO_TRONCO));
  colocar(pintarGeometria(criarGalho([[-0.05, 1.3, 0.03, 0.1], [-0.5, 1.9, 0.1, 0.08], [-0.75, 2.4, 0.15, 0.06]], 0.8, 1), COR_DO_TRONCO));
  colocar(pintarGeometria(criarGalho([[0.02, 1.7, 0, 0.09], [0.5, 2.2, -0.08, 0.07], [0.8, 2.6, -0.1, 0.05]], 0.8, 1), COR_DO_TRONCO));
  // Copa: 5 bolas juntas (3,2 m de largura, topo a 4,4 m)
  for (const [x, y, z, tamanho, luz] of [
    [0, 3.25, 0, 1.1, 1.05], [-0.85, 2.85, 0.15, 0.75, 0.95], [0.85, 2.9, -0.1, 0.75, 1],
    [0.1, 2.95, 0.8, 0.7, 0.95], [-0.05, 2.95, -0.8, 0.7, 0.9],
  ]) colocar(pintarGeometria(criarBolaDaCopa(tamanho, 1), COR_DA_COPA, luz), x, y, z, tamanho);
  return juntarGeometrias(pecas);
}

// Mandacaru: coluna grossa de 8 lados (parece ter gomos) com 3 braços que saem de lado e sobem.
// 2,4 m de largura e 4,2 m de altura, uma flor rosa em cima.
// Gomo do cacto: tubo de 8 lados (parece ter gomos) com a ponta arredondada.
// lado: eixo deitado [x, z] que fica de lado ao caminho (o braço sai para a frente e sobe).
function criarColunaDoCacto(caminho, luzDeBaixo, luzDeCima, lado = [1, 0]) {
  return criarTuboPorCaminho(caminho, { lados: 8, luzDeBaixo, luzDeCima, lado: [lado[0], 0, lado[1]], pontaRedonda: true });
}

function montarGeometriaDoMandacaru() {
  const pecas = [];
  const colocar = (geometria) => pecas.push({ geometria });
  colocar(pintarGeometria(criarColunaDoCacto([[0, -0.1, 0, 0.36], [0, 1.5, 0, 0.34], [0, 3.8, 0, 0.3]], 0.7, 1), COR_DO_MANDACARU));
  // Braços: saem de lado, dobram e sobem
  for (const [lado, alturaDaSaida, comprimento, alturaDoBraco, giro] of [[1, 1.4, 0.75, 1.5, 0.2], [-1, 1.9, 0.65, 1.3, -0.3], [1, 2.4, 0.5, 0.9, 2.4]]) {
    const direcaoX = Math.cos(giro) * lado;
    const direcaoZ = Math.sin(giro);
    colocar(pintarGeometria(criarColunaDoCacto([
      [direcaoX * 0.15, alturaDaSaida, direcaoZ * 0.15, 0.2],
      [direcaoX * comprimento * 0.75, alturaDaSaida + 0.08, direcaoZ * comprimento * 0.75, 0.19],
      [direcaoX * comprimento, alturaDaSaida + 0.4, direcaoZ * comprimento, 0.19],
      [direcaoX * comprimento, alturaDaSaida + alturaDoBraco, direcaoZ * comprimento, 0.17],
    ], 0.8, 1, [-direcaoZ, direcaoX]), COR_DO_MANDACARU));
  }
  // Flor rosa no topo
  colocar(pintarGeometria(criarPecaPorAneis([
    { y: 4.0, pontos: anelRedondo(5, 0.12, 0.12), luz: 1 },
    { y: 4.18, pontos: anelRedondo(5, 0.22, 0.22), luz: 1.1 },
    { y: 4.22, pontos: [[0, 0]], luz: 1.2 },
  ]), COR_DA_FLOR));
  return juntarGeometrias(pecas);
}

// Cada tipo: como montar o modelo e as medidas que mudam de um para o outro
// - alturaParaFicarEmPe: topo da coluna que dá para escalar (os pés afundam um pouco na copa)
const TIPOS_DE_ARVORE = {
  arvore: { montarGeometria: montarGeometriaDaArvore, alturaParaFicarEmPe: 3.6, raioDaSombra: 1.3, alturaDoNumero: 3.5 },
  mandacaru: { montarGeometria: montarGeometriaDoMandacaru, alturaParaFicarEmPe: 4.0, raioDaSombra: 0.9, alturaDoNumero: 4.2 },
};

function montarGeometriaDoToco() {
  const casca = pintarGeometria(criarPecaPorAneis([
    { y: -0.1, pontos: anelRedondo(6, 0.3, 0.3), luz: 0.7 },
    { y: 0.45, pontos: anelRedondo(6, 0.25, 0.25), luz: 1 },
  ], { fecharEmCima: false }), COR_DO_TRONCO);
  // Corte da madeira clara, com farpas para cima
  const corte = pintarGeometria(criarPecaPorAneis([
    { y: 0.45, pontos: anelRedondo(6, 0.25, 0.25), luz: 1 },
    { y: 0.5, pontos: anelRedondo(6, 0.2, 0.2), luz: 1.1 },
  ]), COR_DO_CORTE);
  const farpa = pintarGeometria(criarPecaPorAneis([
    { y: 0.45, pontos: anelRedondo(3, 0.09, 0.09), luz: 1 },
    { y: 0.75, pontos: [[0, 0]], luz: 1.1 },
  ]), COR_DO_TRONCO);
  const matrizDaFarpa = new THREE.Matrix4().makeTranslation(0.13, 0, -0.05);
  return juntarGeometrias([{ geometria: casca }, { geometria: corte }, { geometria: farpa, matriz: matrizDaFarpa }]);
}

// Modelo de cada tipo: montado uma vez só e reaproveitado por todos os mapas
const geometriasDosTipos = {};
function prepararTipo(tipo) {
  if (!geometriasDosTipos[tipo]) {
    const geometria = TIPOS_DE_ARVORE[tipo].montarGeometria();
    geometriasDosTipos[tipo] = { geometria, contorno: criarGeometriaDoContorno(geometria, ESPESSURA_DO_CONTORNO) };
  }
  return geometriasDosTipos[tipo];
}

let pecasProntas = null;
function prepararPecas() {
  if (pecasProntas) return pecasProntas;
  const geometriaDoToco = montarGeometriaDoToco();
  // Sombra redonda no chão (segue a curvatura como o chão)
  const materialDaSombra = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  materialDaSombra.onBeforeCompile = curvarShader;
  materialDaSombra.customProgramCacheKey = () => 'sombraDaArvore';
  pecasProntas = {
    geometriaDoToco,
    contornoDoToco: criarGeometriaDoContorno(geometriaDoToco, ESPESSURA_DO_CONTORNO * 0.8),
    material: obterMaterial(0xffffff, OPCOES_DO_MATERIAL, { degrade: true }),
    materialDoContorno: obterMaterialDoContorno(OPCOES_DO_MATERIAL),
    materialDaSombra,
    geometriaDaSombra: new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2),
  };
  return pecasProntas;
}

const LADO_DO_PEDACO_DAS_ARVORES = 32; // metros (como o chão, mapaDeGrade.js)
const FOLGA_DA_BOLHA_DAS_ARVORES = 14; // metros: árvore em pé ou tombada + curvatura do mundo

// Peça instanciada + contorno instanciado que usa as MESMAS matrizes (mexe numa, mexe na outra)
export function criarPecaInstanciada(geometria, geometriaDoContorno, material, materialDoContorno, quantidade) {
  const malha = new THREE.InstancedMesh(geometria, material, quantidade);
  const contorno = new THREE.InstancedMesh(geometriaDoContorno, materialDoContorno, quantidade);
  contorno.instanceMatrix = malha.instanceMatrix;
  contorno.userData.ehContorno = true;
  // A curvatura mexe nos pontos no shader: a conta de "está na tela?" não vale
  malha.frustumCulled = false;
  contorno.frustumCulled = false;
  malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { malha, contorno };
}

// Vetores e matrizes reaproveitados (nada é criado a cada quadro)
const matriz = new THREE.Matrix4();
const posicaoDaCopia = new THREE.Vector3();
const giroDaCopia = new THREE.Quaternion();
const giroDaQueda = new THREE.Quaternion();
const eixoDaQueda = new THREE.Vector3();
const tamanhoDaCopia = new THREE.Vector3();
const PARA_CIMA = new THREE.Vector3(0, 1, 0);

// lugares: [[x, z, y, tipo], ...] (pé de cada árvore; tipo 'arvore' se faltar). grade: a do mapa (terreno.js), para a coluna
// que dá para escalar. Devolve { arvores (alvos do combate), atualizar, reiniciar,
// derrubarNaArea } ou null se não houver árvores.
export function criarArvores(cena, grade, lugares) {
  if (lugares.length === 0) return null;
  const pecas = prepararPecas();
  const quantidade = lugares.length;
  // Uma peça instanciada por tipo de árvore e por pedaço do mapa (versão 0.20.12, mapas de
  // 192 x 192): cada pedaço tem a sua "bolha" (boundingSphere), e o Three.js deixa de desenhar
  // os pedaços fora da vista. Antes eram desenhadas todas as árvores do mapa a cada quadro.
  const tipoDoLugar = (lugar) => (TIPOS_DE_ARVORE[lugar[3]] ? lugar[3] : 'arvore');
  const chaveDoGrupo = (lugar) => tipoDoLugar(lugar) + '|' + Math.floor(lugar[0] / LADO_DO_PEDACO_DAS_ARVORES) + '|' + Math.floor(lugar[1] / LADO_DO_PEDACO_DAS_ARVORES);
  const copasPorTipo = {};
  for (const lugar of lugares) {
    const chave = chaveDoGrupo(lugar);
    copasPorTipo[chave] = copasPorTipo[chave] || { quantidade: 0, tipo: tipoDoLugar(lugar), lugares: [] };
    copasPorTipo[chave].quantidade += 1;
    copasPorTipo[chave].lugares.push(lugar);
  }
  for (const grupo of Object.values(copasPorTipo)) {
    const { geometria, contorno } = prepararTipo(grupo.tipo);
    Object.assign(grupo, criarPecaInstanciada(geometria, contorno, pecas.material, pecas.materialDoContorno, grupo.quantidade));
    grupo.usados = 0;
    // Bolha do pedaço: em volta de todas as árvores dele, com folga para a altura, a queda e a
    // curvatura do mundo (que desce o que está longe)
    const centro = new THREE.Vector3();
    for (const [x, z, y] of grupo.lugares) centro.add(new THREE.Vector3(x, y || 0, z));
    centro.divideScalar(grupo.lugares.length);
    let raio = 0;
    for (const [x, z, y] of grupo.lugares) raio = Math.max(raio, centro.distanceTo(new THREE.Vector3(x, y || 0, z)));
    const bolha = new THREE.Sphere(centro, raio + FOLGA_DA_BOLHA_DAS_ARVORES);
    for (const malha of [grupo.malha, grupo.contorno]) {
      malha.boundingSphere = bolha;
      malha.frustumCulled = true;
    }
    cena.add(grupo.malha, grupo.contorno);
  }
  const tocos = criarPecaInstanciada(pecas.geometriaDoToco, pecas.contornoDoToco, pecas.material, pecas.materialDoContorno, quantidade);
  const sombras = new THREE.InstancedMesh(pecas.geometriaDaSombra, pecas.materialDaSombra, quantidade);
  sombras.frustumCulled = false;
  cena.add(tocos.malha, tocos.contorno, sombras);

  const arvores = lugares.map((lugar, indice) => {
    const [xDoPonto, zDoPonto, y] = lugar;
    const tipo = tipoDoLugar(lugar);
    const medidas = TIPOS_DE_ARVORE[tipo];
    const copas = copasPorTipo[chaveDoGrupo(lugar)];
    // A árvore fica no meio do quadradinho (a coluna para escalar ocupa ele inteiro)
    const [x, z] = acharCentroDoQuadradinho(grade, xDoPonto, zDoPonto);
    // Tamanho e giro "sorteados" pela posição: a mesma árvore fica sempre igual
    const sorteio = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    const arvore = {
      indice, x, z, y, tipo,
      copas, // a peça instanciada do tipo dela
      indiceNaCopa: copas.usados++,
      alturaParaFicarEmPe: medidas.alturaParaFicarEmPe,
      raioDaSombra: medidas.raioDaSombra,
      variacao: 1 + (sorteio - 0.5) * VARIACAO_DO_TAMANHO,
      giro: new THREE.Quaternion().setFromAxisAngle(PARA_CIMA, sorteio * 37.7),
      raio: 0.5, // meio quadradinho: o golpe alcança a beira da coluna
      alturaDoNumero: medidas.alturaDoNumero,
      naoTravaAMira: true, // a mira travada não pega árvore (só inimigos)
      podeSerAcertado: true,
      golpesQueFaltam: GOLPES_PARA_DERRUBAR,
      tempoDaTremida: 0,
      tempoDaQueda: -1, // >= 0: tombando, deitada ou sumindo
      direcaoDoGolpeX: 0, // para onde o último golpe empurrou (balanço e queda)
      direcaoDoGolpeZ: 1,
      indiceDoSolido: -1,
      // Chamado pelo combate (mesma forma dos inimigos): conta 1 golpe
      receberGolpe(dano, frenteX = 0, frenteZ = 1) {
        if (!arvore.podeSerAcertado) return;
        guardarDirecao(arvore, frenteX, frenteZ);
        arvore.golpesQueFaltam -= 1;
        arvore.tempoDaTremida = DURACAO_DA_TREMIDA;
        if (arvore.golpesQueFaltam <= 0) derrubar(arvore, frenteX, frenteZ);
      },
    };
    return arvore;
  });

  const resultado = { arvores, aoDerrubar: null };

  function guardarDirecao(arvore, direcaoX, direcaoZ) {
    const comprimento = Math.hypot(direcaoX, direcaoZ);
    if (comprimento < 0.0001) return;
    arvore.direcaoDoGolpeX = direcaoX / comprimento;
    arvore.direcaoDoGolpeZ = direcaoZ / comprimento;
  }

  // Põe a árvore inclinada "angulo" na direção do último golpe. O eixo da queda é deitado e
  // de lado: (para cima) x (direção) = (dz, 0, -dx); girar nele leva o topo para a direção.
  function colocarArvore(arvore, angulo, encolher = 1) {
    eixoDaQueda.set(arvore.direcaoDoGolpeZ, 0, -arvore.direcaoDoGolpeX);
    giroDaQueda.setFromAxisAngle(eixoDaQueda, angulo);
    giroDaCopia.multiplyQuaternions(giroDaQueda, arvore.giro);
    matriz.compose(posicaoDaCopia.set(arvore.x, arvore.y, arvore.z), giroDaCopia, tamanhoDaCopia.setScalar(arvore.variacao * encolher));
    arvore.copas.malha.setMatrixAt(arvore.indiceNaCopa, matriz);
    arvore.copas.malha.instanceMatrix.needsUpdate = true;
  }

  function colocarToco(arvore, tamanho) {
    matriz.compose(posicaoDaCopia.set(arvore.x, arvore.y, arvore.z), arvore.giro, tamanhoDaCopia.setScalar(tamanho));
    tocos.malha.setMatrixAt(arvore.indice, matriz);
    tocos.malha.instanceMatrix.needsUpdate = true;
  }

  function colocarSombra(arvore, raio) {
    giroDaCopia.identity();
    matriz.compose(posicaoDaCopia.set(arvore.x, arvore.y + 0.02, arvore.z), giroDaCopia, tamanhoDaCopia.setScalar(raio));
    sombras.setMatrixAt(arvore.indice, matriz);
    sombras.instanceMatrix.needsUpdate = true;
  }

  function levantar(arvore) {
    arvore.podeSerAcertado = true;
    arvore.golpesQueFaltam = GOLPES_PARA_DERRUBAR;
    arvore.tempoDaTremida = 0;
    arvore.tempoDaQueda = -1;
    colocarArvore(arvore, 0);
    colocarToco(arvore, 0); // toco escondido
    colocarSombra(arvore, arvore.raioDaSombra * arvore.variacao);
    arvore.indiceDoSolido = colocarSolidoExtra(grade, arvore.x, arvore.z, arvore.y, arvore.y + arvore.alturaParaFicarEmPe * arvore.variacao);
  }

  // Derrubada: some a coluna (quem estava nela cai), a árvore tomba e aparece o toco
  function derrubar(arvore, direcaoX, direcaoZ) {
    guardarDirecao(arvore, direcaoX, direcaoZ);
    arvore.podeSerAcertado = false;
    arvore.tempoDaQueda = 0;
    arvore.tempoDaTremida = 0;
    tirarSolidoExtra(grade, arvore.indiceDoSolido);
    arvore.indiceDoSolido = -1;
    colocarToco(arvore, arvore.variacao);
    colocarSombra(arvore, RAIO_DA_SOMBRA_DO_TOCO * arvore.variacao);
    resultado.aoDerrubar?.(arvore);
  }

  // A cada quadro: balanço dos golpes e a queda (na direção do golpe)
  resultado.atualizar = function atualizar(segundos) {
    for (const arvore of arvores) {
      if (arvore.tempoDaTremida > 0) {
        arvore.tempoDaTremida = Math.max(0, arvore.tempoDaTremida - segundos);
        const forca = arvore.tempoDaTremida / DURACAO_DA_TREMIDA;
        colocarArvore(arvore, 0.07 * forca * Math.sin(arvore.tempoDaTremida * 45));
      }
      if (arvore.tempoDaQueda < 0) continue;
      arvore.tempoDaQueda += segundos;
      const tempo = arvore.tempoDaQueda;
      if (tempo < DURACAO_DA_QUEDA) {
        const proporcao = tempo / DURACAO_DA_QUEDA;
        colocarArvore(arvore, ANGULO_DEITADA * proporcao * proporcao); // acelera caindo
      } else if (tempo < DURACAO_DA_QUEDA + TEMPO_DEITADA) {
        // Quiquezinho ao bater no chão
        const depoisDaBatida = tempo - DURACAO_DA_QUEDA;
        colocarArvore(arvore, ANGULO_DEITADA - 0.08 * Math.max(0, Math.sin(depoisDaBatida * 12)) * Math.max(0, 1 - depoisDaBatida * 3));
      } else {
        const proporcao = Math.min((tempo - DURACAO_DA_QUEDA - TEMPO_DEITADA) / DURACAO_DO_SUMICO, 1);
        colocarArvore(arvore, ANGULO_DEITADA, 1 - proporcao);
        if (proporcao >= 1) arvore.tempoDaQueda = -1; // a árvore sumiu: fica só o toco
      }
    }
  };

  // Ataque do chefe: derruba de uma vez as árvores que estão no círculo (x, z, raio).
  // origemX/origemZ: de onde vem o ataque (a árvore tomba para longe dele).
  resultado.derrubarNaArea = function derrubarNaArea(x, z, raio, origemX, origemZ) {
    for (const arvore of arvores) {
      if (!arvore.podeSerAcertado) continue;
      if (Math.hypot(arvore.x - x, arvore.z - z) > raio + arvore.raio) continue;
      derrubar(arvore, arvore.x - origemX, arvore.z - origemZ);
    }
  };

  // Ao entrar de novo no mapa: todas de pé
  resultado.reiniciar = function reiniciar() {
    for (const arvore of arvores) {
      if (arvore.indiceDoSolido >= 0) tirarSolidoExtra(grade, arvore.indiceDoSolido);
      levantar(arvore);
    }
  };
  resultado.reiniciar();
  return resultado;
}
