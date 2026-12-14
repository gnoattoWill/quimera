// Miniaturas dos itens para os menus (decisão do dono: modelos 3D em vez de emojis).
// Cada item (ingrediente, material, parte de chefe, arma) é desenhado UMA vez com o seu
// modelo 3D numa imagem pequena fora da tela, com fundo transparente. A imagem vira um
// endereço de dados (data URL) guardado num mapa e é reaproveitada em todas as grades.
// Como em previasDeAparencia.js: desenha numa imagem fora da tela e lê os pixels de volta.
import * as THREE from 'three';
import { criarModeloDoItem, TIPOS_DE_ITEM_COM_MODELO } from './modelosDosItens.js';
import { criarModeloDoCapelobo } from './capelobo.js';
import { criarModeloDaMula } from './mula.js';
import { criarModeloDoCachorroDoMato } from './cachorroDoMato.js';
import { criarModeloDaSeriema } from './seriema.js';
import { criarModeloDaArma, TIPOS_DE_ARMA } from './armas.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

const TAMANHO_DA_MINIATURA = 96; // pixels (aparece com ~44 px na tela: fica nítida em telas 2x)
const SOBRA_EM_VOLTA = 1.15; // espaço vazio em volta do modelo (1 = encostado na borda)
const GIRO_PARA_MOSTRAR_VOLUME = 0.5; // radianos: o modelo fica um pouco de lado
const OPCOES = {}; // sem a curvatura do mundo

// Como montar o modelo de cada miniatura. A chave é o id do item no inventário,
// 'arma:' + tipo da arma, ou 'pratoVazio'.
const CRIADORES_DAS_MINIATURAS = {
  // Itens do inventário (modelosDosItens.js)
  ...Object.fromEntries(TIPOS_DE_ITEM_COM_MODELO.map((tipo) => [tipo, () => criarModeloDoItem(tipo, OPCOES)])),
  pratoVazio: criarModeloDoPrato,
  // Chefes (ícone da missão no Quadro): o corpo inteiro, de pé
  capelobo: () => criarModeloDoCapelobo(OPCOES).modelo,
  mula: () => criarModeloDaMula(OPCOES).modelo,
  // Mobs (ícone das missões de caçada)
  cachorroDoMato: () => criarModeloDoCachorroDoMato(OPCOES).modelo,
  seriema: () => criarModeloDaSeriema(OPCOES).modelo,
};

// Prato vazio (espaço livre no prato do Cozinheiro): prato raso de barro
function criarModeloDoPrato() {
  const modelo = new THREE.Group();
  const criarPrato = () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(10, 0.22, 0.22) },
    { y: 0.03, pontos: anelRedondo(10, 0.36, 0.36) },
    { y: 0.07, pontos: anelRedondo(10, 0.42, 0.42) },
  ], { fecharEmCima: true });
  adicionarPecaComContorno(modelo, 'miniatura-prato', criarPrato, obterMaterial(0xe0b080, OPCOES), OPCOES, CONTORNO_DO_CORPO);
  modelo.rotation.x = 0.55; // inclinado para a câmera ver o fundo
  return modelo;
}

// Arma: deitada na diagonal, como na vitrine da forja. Par (um em cada mão, ex.: Facões
// duplos): as duas armas cruzadas em X, cabos em cima (versão 0.20.44, decisão do dono)
const INCLINACAO_DA_ARMA_DEITADA = 0.9;
const INCLINACAO_DO_PAR_EM_X = 0.7; // radianos de cada lâmina em relação à vertical
const EIXO_Y = new THREE.Vector3(0, 1, 0);
function criarModeloDaArmaDeitada(tipo) {
  const modelo = new THREE.Group();
  if (!TIPOS_DE_ARMA[tipo]?.tipoEmCadaMao) {
    const deitada = new THREE.Group();
    deitada.rotation.z = INCLINACAO_DA_ARMA_DEITADA;
    deitada.add(criarModeloDaArma(tipo, OPCOES));
    modelo.add(deitada);
    return modelo;
  }
  for (const lado of ['direita', 'esquerda']) {
    const arma = criarModeloDaArma(tipo, OPCOES, lado); // a da esquerda já vem espelhada
    const deitada = new THREE.Group();
    deitada.add(arma);
    // A arma vem inclinada como na mão: mede a direção do cabo até a ponta e gira a arma para
    // essa direção ficar de frente para a câmera da miniatura, com a ponta para baixo
    arma.updateMatrixWorld(true);
    const pecas = arma.userData.pecas;
    const ponta = pecas.userData.pontosDoRastro?.ponta;
    if (ponta) {
      const direcaoDaLamina = pecas.localToWorld(ponta.clone()).sub(pecas.localToWorld(new THREE.Vector3())).normalize();
      const sinal = lado === 'direita' ? 1 : -1;
      const direcaoNaTela = new THREE.Vector3(sinal * Math.sin(INCLINACAO_DO_PAR_EM_X), -Math.cos(INCLINACAO_DO_PAR_EM_X), 0)
        .applyAxisAngle(EIXO_Y, -GIRO_PARA_MOSTRAR_VOLUME); // desfaz o giro de lado da miniatura
      deitada.quaternion.setFromUnitVectors(direcaoDaLamina, direcaoNaTela);
    }
    // Cada uma com o meio no centro: assim as duas se cruzam no meio, em X
    deitada.updateMatrixWorld(true);
    caixa.setFromObject(deitada);
    caixa.getCenter(centro);
    deitada.position.sub(centro);
    modelo.add(deitada);
  }
  return modelo;
}

let renderizadorDasMiniaturas = null;
let cena = null;
let camera = null;
let alvo = null; // imagem fora da tela
let pixelsLidos = null;
let tabelaParaSrgb = null;
const miniaturasProntas = new Map(); // chave → data URL
const caixa = new THREE.Box3();
const centro = new THREE.Vector3();
const tamanho = new THREE.Vector3();
const corDeAntes = new THREE.Color();

// Chamado uma vez, no começo do jogo, com o renderizador da tela
export function prepararMiniaturas(renderizador) {
  renderizadorDasMiniaturas = renderizador;
}

function montarCena() {
  cena = new THREE.Scene();
  cena.add(new THREE.AmbientLight(0xc0b0e0, 1.7));
  const luz = new THREE.DirectionalLight(0xfff0d8, 2.4);
  luz.position.set(1.5, 2.5, 4);
  cena.add(luz);
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.set(0, 0, 10);
  alvo = new THREE.WebGLRenderTarget(TAMANHO_DA_MINIATURA, TAMANHO_DA_MINIATURA, { samples: 4 });
  pixelsLidos = new Uint8Array(TAMANHO_DA_MINIATURA * TAMANHO_DA_MINIATURA * 4);
  // A imagem fora da tela sai em cores "lineares" (mais escuras): converte para sRGB
  tabelaParaSrgb = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const valorLinear = i / 255;
    const valorSrgb = valorLinear <= 0.0031308 ? valorLinear * 12.92 : 1.055 * Math.pow(valorLinear, 1 / 2.4) - 0.055;
    tabelaParaSrgb[i] = Math.round(valorSrgb * 255);
  }
}

// Desenha o modelo e devolve a imagem como data URL (fundo transparente)
function desenharMiniatura(modelo) {
  if (!cena) montarCena();
  const suporte = new THREE.Group(); // gira o modelo e o põe no centro
  suporte.rotation.y = GIRO_PARA_MOSTRAR_VOLUME;
  suporte.add(modelo);
  cena.add(suporte);
  suporte.updateMatrixWorld(true);
  caixa.setFromObject(suporte);
  caixa.getCenter(centro);
  caixa.getSize(tamanho);
  suporte.position.sub(centro);
  const metade = (Math.max(tamanho.x, tamanho.y) / 2) * SOBRA_EM_VOLTA;
  camera.left = -metade;
  camera.right = metade;
  camera.top = metade;
  camera.bottom = -metade;
  camera.updateProjectionMatrix();

  const renderizador = renderizadorDasMiniaturas;
  renderizador.getClearColor(corDeAntes);
  const transparenciaDeAntes = renderizador.getClearAlpha();
  renderizador.setClearColor(0x000000, 0);
  renderizador.setRenderTarget(alvo);
  renderizador.clear();
  renderizador.render(cena, camera);
  renderizador.readRenderTargetPixels(alvo, 0, 0, TAMANHO_DA_MINIATURA, TAMANHO_DA_MINIATURA, pixelsLidos);
  renderizador.setRenderTarget(null);
  renderizador.setClearColor(corDeAntes, transparenciaDeAntes);
  cena.remove(suporte);

  const canvas = document.createElement('canvas');
  canvas.width = TAMANHO_DA_MINIATURA;
  canvas.height = TAMANHO_DA_MINIATURA;
  const contexto = canvas.getContext('2d');
  const imagem = contexto.createImageData(TAMANHO_DA_MINIATURA, TAMANHO_DA_MINIATURA);
  const bytesPorLinha = TAMANHO_DA_MINIATURA * 4;
  // A placa de vídeo entrega as linhas de baixo para cima; aqui elas são desviradas
  for (let linha = 0; linha < TAMANHO_DA_MINIATURA; linha++) {
    const inicioLido = (TAMANHO_DA_MINIATURA - 1 - linha) * bytesPorLinha;
    const inicioNaImagem = linha * bytesPorLinha;
    for (let byte = 0; byte < bytesPorLinha; byte += 4) {
      const transparencia = pixelsLidos[inicioLido + byte + 3];
      // As bordas suavizadas vêm misturadas com o fundo preto: desfaz a mistura
      const fator = transparencia > 0 ? 255 / transparencia : 0;
      for (let canal = 0; canal < 3; canal++) {
        imagem.data[inicioNaImagem + byte + canal] = tabelaParaSrgb[Math.min(255, Math.round(pixelsLidos[inicioLido + byte + canal] * fator))];
      }
      imagem.data[inicioNaImagem + byte + 3] = transparencia;
    }
  }
  contexto.putImageData(imagem, 0, 0);
  return canvas.toDataURL();
}

function obterMiniatura(chave, criarModelo) {
  if (!renderizadorDasMiniaturas || !criarModelo) return null;
  if (!miniaturasProntas.has(chave)) miniaturasProntas.set(chave, desenharMiniatura(criarModelo()));
  return miniaturasProntas.get(chave);
}

// Imagem (data URL) do item do inventário (ou do chefe, ex.: 'capelobo') com esse id, ou null se ele não tem modelo
export function obterMiniaturaDoItem(idDoItem) {
  return obterMiniatura(idDoItem, CRIADORES_DAS_MINIATURAS[idDoItem]);
}

// Imagem (data URL) da arma desse tipo (ex.: 'facao')
export function obterMiniaturaDaArma(tipoDaArma) {
  return obterMiniatura('arma:' + tipoDaArma, () => criarModeloDaArmaDeitada(tipoDaArma));
}
