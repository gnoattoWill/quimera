// Árvores do Cerrado em "billboard" (decisão do dono, teste visual): cada árvore é um quadro
// pintado (uma imagem com fundo transparente) que sempre vira de frente para a câmera.
//
// Como fica com o "rolling log" (curvatura.js):
// - o pé da árvore desce junto com o chão curvado (a árvore não fica flutuando no horizonte);
// - a árvore se inclina para fora, seguindo a curva do "tronco" que rola, como num planetinha;
// - ela gira só em volta do eixo de pé (não deita quando a câmera olha de cima).
// Tudo isso é feito no shader (programa da placa de vídeo), então não custa nada por quadro no JS.
//
// Escalar e destruir (decisão do dono, versão 0.19.10):
// - o tronco é uma coluna invisível de 1 x 1 m (o quadradinho da grade, terreno.js): agarra
//   igual a uma parede, sobe e fica em pé em cima da copa;
// - 3 acertos do jogador (golpe, pesado, mergulho ou tiro) ou 1 de qualquer ataque do chefe
//   derrubam a árvore: ela tomba para o lado contrário de quem bateu e fica um toco baixo
//   (dá para passar por cima). Quem estava nela cai. Todas voltam ao entrar de novo no mapa.
//
// Desempenho: todas as árvores são UMA peça só (InstancedMesh: a mesma peça desenhada várias
// vezes num pedido só, cada cópia com posição e tamanho próprios). As sombras redondas no chão
// são outra. Total: 2 pedidos de desenho, quantas árvores houver.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { criarTexturaDoSvg, montarSvgDaArvore, montarSvgDoToco } from './texturasDoRelevo.js';
import { colocarSolidoExtra, tirarSolidoExtra, acharCentroDoQuadradinho } from './terreno.js';

const LARGURA_DA_ARVORE = 3.2; // metros
const ALTURA_DA_ARVORE = 4.4;
const ENTERRADO = 0.08; // o pé entra um pouco no chão (não aparece a beirada da imagem)
const ALTURA_PARA_FICAR_EM_PE = 3.6; // topo da coluna: os pés afundam um pouco na copa
const GOLPES_PARA_DERRUBAR = 3; // do jogador (do chefe: 1)
const DURACAO_DA_TREMIDA = 0.35; // segundos balançando depois de um golpe
const DURACAO_DA_QUEDA = 0.7; // segundos tombando
const LARGURA_DO_TOCO = 0.9;
const ALTURA_DO_TOCO = 0.6;
const RAIO_DA_SOMBRA = 1.3;
const VARIACAO_DO_TAMANHO = 0.3; // 0,85x a 1,15x

// Imagens da árvore e do toco: desenhos em SVG no mesmo estilo das texturas do relevo
// (texturasDoRelevo.js, versão 0.19.13): formas grandes, 3 tons, contorno escuro grosso e brilho
const LARGURA_DA_IMAGEM_DA_ARVORE = 256; // pixels
function desenharTexturaDaArvore() {
  const alturaDoDesenho = (100 * ALTURA_DA_ARVORE) / LARGURA_DA_ARVORE;
  return criarTexturaDoSvg(montarSvgDaArvore(alturaDoDesenho), false, LARGURA_DA_IMAGEM_DA_ARVORE, Math.round(LARGURA_DA_IMAGEM_DA_ARVORE * alturaDoDesenho / 100));
}
function desenharTexturaDoToco() {
  const alturaDoDesenho = (100 * ALTURA_DO_TOCO) / LARGURA_DO_TOCO;
  return criarTexturaDoSvg(montarSvgDoToco(alturaDoDesenho), false, 128, Math.round(128 * alturaDoDesenho / 100));
}

// O billboard no shader: a peça é um quadro de 1 x 1 com o pé em y = 0. Cada vértice vai para:
// pé da árvore (já curvado) + direita da câmera * x + "para cima" (inclinado pela curva) * y.
function prepararShaderDoBillboard(shader) {
  curvarShader(shader); // traz os valores da curvatura (centro, direção, força)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float inclinacaoDaArvore;')
    .replace(
    /vec4 posicaoNoMundoCurva = vec4\( transformed, 1\.0 \);[\s\S]*gl_Position = projectionMatrix \* mvPosition;/,
    `
      // Pé da árvore e tamanho dela (cada cópia tem o seu, na instanceMatrix)
      vec4 peDaArvore = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
      mat3 giroETamanho = mat3( instanceMatrix );
      float larguraDaCopia = length( giroETamanho[ 0 ] ) * sign( determinant( giroETamanho ) ); // negativo = espelhada
      float alturaDaCopia = length( giroETamanho[ 1 ] );
      // Rolling log: o pé desce como o chão em volta
      float distanciaNaFrente = dot( peDaArvore.xz - centroDaCurvatura, direcaoDaCurvatura );
      peDaArvore.y -= distanciaNaFrente * distanciaNaFrente * forcaDaCurvatura;
      // A árvore fica de pé na curva: inclina para fora, na mesma inclinação do chão ali
      float inclinacao = 2.0 * forcaDaCurvatura * distanciaNaFrente;
      vec3 paraCima = normalize( vec3( direcaoDaCurvatura.x * inclinacao, 1.0, direcaoDaCurvatura.y * inclinacao ) );
      // Direita da câmera, deitada (a árvore só gira em volta do eixo de pé)
      vec3 direitaDaCamera = normalize( vec3( viewMatrix[ 0 ][ 0 ], 0.0, viewMatrix[ 2 ][ 0 ] ) );
      // Balanço e queda: gira o quadro em volta do pé, no plano da tela
      float cossenoDaInclinacao = cos( inclinacaoDaArvore );
      float senoDaInclinacao = sin( inclinacaoDaArvore );
      float ladoDoPonto = transformed.x * larguraDaCopia;
      float alturaDoPonto = transformed.y * alturaDaCopia;
      vec4 posicaoNoMundoCurva = vec4( peDaArvore.xyz
        + direitaDaCamera * ( ladoDoPonto * cossenoDaInclinacao + alturaDoPonto * senoDaInclinacao )
        + paraCima * ( alturaDoPonto * cossenoDaInclinacao - ladoDoPonto * senoDaInclinacao ), 1.0 );
      vec4 mvPosition = viewMatrix * posicaoNoMundoCurva;
      gl_Position = projectionMatrix * mvPosition;
    `
  );
}

let materialDaArvore = null;
let materialDoToco = null;
let materialDaSombra = null;
let geometriaDaArvore = null;
let geometriaDaSombra = null;

function criarMaterialDeBillboard(textura, chave) {
  const material = new THREE.MeshBasicMaterial({
    map: textura,
    alphaTest: 0.5, // borda seca, sem transparência (não precisa ordenar)
    side: THREE.DoubleSide,
    color: 0xfff0e6, // um pouco quente, como a luz do pôr do sol do Cerrado
  });
  material.onBeforeCompile = prepararShaderDoBillboard;
  material.customProgramCacheKey = () => chave;
  return material;
}

function prepararPecas() {
  if (materialDaArvore) return;
  materialDaArvore = criarMaterialDeBillboard(desenharTexturaDaArvore(), 'arvoreBillboard');
  materialDoToco = criarMaterialDeBillboard(desenharTexturaDoToco(), 'tocoBillboard');
  geometriaDaArvore = new THREE.PlaneGeometry(1, 1).translate(0, 0.5 - ENTERRADO, 0);

  // Sombra redonda no chão (segue a curvatura como o chão)
  materialDaSombra = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  materialDaSombra.onBeforeCompile = curvarShader;
  materialDaSombra.customProgramCacheKey = () => 'sombraDaArvore';
  geometriaDaSombra = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
}

// Cria um InstancedMesh de billboard com a inclinação por cópia
function criarBillboards(material, quantidade) {
  const geometria = geometriaDaArvore.clone(); // cada grupo tem a própria inclinação por cópia
  const inclinacoes = new THREE.InstancedBufferAttribute(new Float32Array(quantidade), 1);
  inclinacoes.setUsage(THREE.DynamicDrawUsage);
  geometria.setAttribute('inclinacaoDaArvore', inclinacoes);
  const malha = new THREE.InstancedMesh(geometria, material, quantidade);
  // O shader mexe nos pontos (curva e vira para a câmera): a conta de "está na tela?" não vale
  malha.frustumCulled = false;
  return { malha, inclinacoes };
}

// Vetores e matriz reaproveitados (nada é criado a cada quadro)
const matriz = new THREE.Matrix4();
const posicaoDaCopia = new THREE.Vector3();
const giroDaCopia = new THREE.Quaternion();
const tamanhoDaCopia = new THREE.Vector3();
const direitaDaCamera = new THREE.Vector3();

// lugares: [[x, z, y], ...] (pé de cada árvore). grade: a do mapa (terreno.js), para a coluna
// que dá para escalar. Devolve { arvores (alvos do combate), atualizar, reiniciar,
// derrubarNaArea } ou null se não houver árvores.
export function criarArvores(cena, grade, lugares) {
  if (lugares.length === 0) return null;
  prepararPecas();
  const quantidade = lugares.length;
  const copas = criarBillboards(materialDaArvore, quantidade);
  const tocos = criarBillboards(materialDoToco, quantidade);
  const sombras = new THREE.InstancedMesh(geometriaDaSombra, materialDaSombra, quantidade);
  sombras.frustumCulled = false;
  cena.add(copas.malha, tocos.malha, sombras);

  const arvores = lugares.map(([xDoPonto, zDoPonto, y], indice) => {
    // A árvore fica no meio do quadradinho (a coluna para escalar ocupa ele inteiro)
    const [x, z] = acharCentroDoQuadradinho(grade, xDoPonto, zDoPonto);
    // Tamanho e espelho "sorteados" pela posição: a mesma árvore fica sempre igual
    const sorteio = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    const arvore = {
      indice, x, z, y,
      variacao: 1 + (sorteio - 0.5) * VARIACAO_DO_TAMANHO,
      espelho: sorteio > 0.5 ? -1 : 1,
      raio: 0.5, // meio quadradinho: o golpe alcança a beira da coluna
      alturaDoNumero: 3.5,
      naoTravaAMira: true, // a mira travada não pega árvore (só inimigos)
      podeSerAcertado: true,
      golpesQueFaltam: GOLPES_PARA_DERRUBAR,
      tempoDaTremida: 0,
      tempoDaQueda: -1, // >= 0: tombando
      ladoDaQueda: 1,
      direcaoDaQuedaX: 0,
      direcaoDaQuedaZ: 0,
      indiceDoSolido: -1,
      // Chamado pelo combate (mesma forma dos inimigos): conta 1 golpe
      receberGolpe(dano, frenteX = 0, frenteZ = 1) {
        if (!arvore.podeSerAcertado) return;
        arvore.golpesQueFaltam -= 1;
        arvore.tempoDaTremida = DURACAO_DA_TREMIDA;
        if (arvore.golpesQueFaltam <= 0) derrubar(arvore, frenteX, frenteZ);
      },
    };
    return arvore;
  });

  const resultado = { arvores, aoDerrubar: null };

  function colocarCopia(malha, indice, x, y, z, largura, altura) {
    matriz.compose(posicaoDaCopia.set(x, y, z), giroDaCopia, tamanhoDaCopia.set(largura, altura, 1));
    malha.setMatrixAt(indice, matriz);
    malha.instanceMatrix.needsUpdate = true;
  }

  function colocarSombra(arvore, raio) {
    matriz.compose(posicaoDaCopia.set(arvore.x, arvore.y + 0.02, arvore.z), giroDaCopia, tamanhoDaCopia.setScalar(raio));
    sombras.setMatrixAt(arvore.indice, matriz);
    sombras.instanceMatrix.needsUpdate = true;
  }

  function levantar(arvore) {
    arvore.podeSerAcertado = true;
    arvore.golpesQueFaltam = GOLPES_PARA_DERRUBAR;
    arvore.tempoDaTremida = 0;
    arvore.tempoDaQueda = -1;
    const { variacao, espelho } = arvore;
    colocarCopia(copas.malha, arvore.indice, arvore.x, arvore.y, arvore.z, LARGURA_DA_ARVORE * variacao * espelho, ALTURA_DA_ARVORE * variacao);
    colocarCopia(tocos.malha, arvore.indice, arvore.x, arvore.y, arvore.z, 0, 0); // toco escondido
    copas.inclinacoes.setX(arvore.indice, 0);
    copas.inclinacoes.needsUpdate = true;
    colocarSombra(arvore, RAIO_DA_SOMBRA * variacao);
    arvore.indiceDoSolido = colocarSolidoExtra(grade, arvore.x, arvore.z, arvore.y, arvore.y + ALTURA_PARA_FICAR_EM_PE * variacao);
  }

  // Derrubada: some a coluna (quem estava nela cai), a árvore tomba e aparece o toco
  function derrubar(arvore, direcaoX, direcaoZ) {
    arvore.podeSerAcertado = false;
    arvore.tempoDaQueda = 0;
    arvore.tempoDaTremida = 0;
    arvore.direcaoDaQuedaX = direcaoX;
    arvore.direcaoDaQuedaZ = direcaoZ;
    tirarSolidoExtra(grade, arvore.indiceDoSolido);
    arvore.indiceDoSolido = -1;
    colocarCopia(tocos.malha, arvore.indice, arvore.x, arvore.y, arvore.z, LARGURA_DO_TOCO * arvore.variacao * arvore.espelho, ALTURA_DO_TOCO * arvore.variacao);
    resultado.aoDerrubar?.(arvore);
  }

  // A cada quadro: balanço dos golpes e a queda (para o lado da tela para onde o golpe ia)
  resultado.atualizar = function atualizar(segundos, camera) {
    direitaDaCamera.setFromMatrixColumn(camera.matrixWorld, 0);
    let mudou = false;
    for (const arvore of arvores) {
      if (arvore.tempoDaTremida > 0) {
        arvore.tempoDaTremida = Math.max(0, arvore.tempoDaTremida - segundos);
        const forca = arvore.tempoDaTremida / DURACAO_DA_TREMIDA;
        copas.inclinacoes.setX(arvore.indice, 0.09 * forca * Math.sin(arvore.tempoDaTremida * 45));
        mudou = true;
      }
      if (arvore.tempoDaQueda >= 0) {
        if (arvore.tempoDaQueda === 0) {
          // Lado da tela: o golpe ia para a direita da câmera? Tomba para a direita
          const paraADireita = arvore.direcaoDaQuedaX * direitaDaCamera.x + arvore.direcaoDaQuedaZ * direitaDaCamera.z;
          arvore.ladoDaQueda = paraADireita >= 0 ? 1 : -1;
        }
        arvore.tempoDaQueda += segundos;
        const proporcao = Math.min(arvore.tempoDaQueda / DURACAO_DA_QUEDA, 1);
        copas.inclinacoes.setX(arvore.indice, arvore.ladoDaQueda * (Math.PI / 2) * proporcao * proporcao); // acelera caindo
        mudou = true;
        if (proporcao >= 1) {
          arvore.tempoDaQueda = -1;
          colocarCopia(copas.malha, arvore.indice, arvore.x, arvore.y, arvore.z, 0, 0); // a copa some
          colocarSombra(arvore, LARGURA_DO_TOCO * 0.5 * arvore.variacao);
        }
      }
    }
    if (mudou) copas.inclinacoes.needsUpdate = true;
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
