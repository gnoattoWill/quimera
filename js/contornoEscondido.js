// Contorno preto do jogador escondido (decisão do dono): quando uma parede, ponte ou plataforma
// fica entre a câmera e o jogador, aparece a borda dele em preto, para não perder o personagem.
// Usa o "stencil" (uma máscara da placa de vídeo, um número guardado em cada pixel):
//   1) máscara: o corpo é desenhado sem cor, marcando 1 nos pixels que ele cobre;
//   2) borda: o corpo "inflado" (cada ponto empurrado para fora) é desenhado só onde está ATRÁS
//      de algo (teste de profundidade invertido) e só fora da máscara: sobra a faixa em volta;
//   3) o jogador de verdade por cima, normal.
// A ordem vem do renderOrder (o cenário é desenhado antes, com 0).
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { calcularNormaisDoContorno } from './geometriaFacetada.js';

const COR_DO_CONTORNO = 0x0c0610;
const ESPESSURA_DO_CONTORNO = 0.06; // metros
const ORDEM_DA_MASCARA = 1;
const ORDEM_DO_CONTORNO = 2;
const ORDEM_DO_JOGADOR = 3;

// Materiais únicos, reaproveitados por todas as partes
let materialDaMascara = null;
let materialDoContorno = null;

function obterMaterialDaMascara() {
  if (!materialDaMascara) {
    materialDaMascara = new THREE.MeshBasicMaterial({
      colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
    });
    materialDaMascara.onBeforeCompile = curvarShader;
    materialDaMascara.customProgramCacheKey = () => 'mascaraDoJogador';
  }
  return materialDaMascara;
}

function obterMaterialDoContorno() {
  if (!materialDoContorno) {
    materialDoContorno = new THREE.MeshBasicMaterial({
      color: COR_DO_CONTORNO,
      side: THREE.DoubleSide,
      depthFunc: THREE.GreaterDepth, // só onde há algo mais perto da câmera
      depthWrite: false,
      // Um pouquinho de folga: os pés encostados no chão (rampa) não acendem o contorno
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, // fora da máscara
    });
    // Infla cada ponto na direção da média das normais (sem abrir frestas nas quinas)
    materialDoContorno.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 normalDoContorno;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalDoContorno * ' + ESPESSURA_DO_CONTORNO.toFixed(3) + ';');
      curvarShader(shader);
    };
    materialDoContorno.customProgramCacheKey = () => 'contornoEscondido';
  }
  return materialDoContorno;
}

// Cria a máscara e o contorno de cada parte do corpo (e das armas). As cópias ficam presas na
// própria parte, então seguem a animação; ao vestir de novo, somem junto com as partes.
export function criarContornoDoJogadorEscondido(partesDoCorpo) {
  // As cópias começam escondidas: só aparecem quando algo tapa o jogador (detector abaixo).
  // Assim a placa de vídeo não desenha essas cópias o tempo todo (FPS).
  partesDoCorpo.userData.copiasDoContorno = [];
  partesDoCorpo.userData.contornoAparecendo = false;
  const malhas = [];
  partesDoCorpo.traverse((objeto) => {
    if (objeto.isMesh && !objeto.userData.ehCopiaDoContorno) malhas.push(objeto);
  });
  for (const malha of malhas) {
    malha.renderOrder = ORDEM_DO_JOGADOR;
    const material = Array.isArray(malha.material) ? malha.material[0] : malha.material;
    if (malha.parent.userData.ehDoRosto) continue; // olhos, sobrancelhas e boca
    if (material.transparent) continue; // desenhos
    if (malha.userData.ehContorno) continue; // casco preto das peças (já é a borda de sempre)
    // Cabelo e orelhas (folhas, sem volume): ficam de fora; se entrassem só na máscara,
    // cortariam o contorno da cabeça em pedacinhos
    if (malha.geometry.userData.ehFolha) continue;
    adicionarCopia(partesDoCorpo, malha, obterMaterialDaMascara(), ORDEM_DA_MASCARA);
    if (!malha.geometry.attributes.normalDoContorno) {
      malha.geometry.setAttribute('normalDoContorno', new THREE.BufferAttribute(calcularNormaisDoContorno(malha.geometry), 3));
    }
    adicionarCopia(partesDoCorpo, malha, obterMaterialDoContorno(), ORDEM_DO_CONTORNO);
  }
}

function adicionarCopia(partesDoCorpo, malha, material, ordem) {
  let copia;
  if (malha.isSkinnedMesh) { // a pele do macaquinho: a cópia dobra nas mesmas juntas
    copia = new THREE.SkinnedMesh(malha.geometry, material);
    copia.bind(malha.skeleton, malha.bindMatrix);
  } else copia = new THREE.Mesh(malha.geometry, material);
  copia.userData.ehCopiaDoContorno = true;
  copia.visible = false;
  partesDoCorpo.userData.copiasDoContorno.push(copia);
  copia.renderOrder = ordem;
  copia.frustumCulled = malha.frustumCulled;
  malha.add(copia);
}

// Liga ou desliga as cópias (só mexe quando muda)
export function mostrarContornoEscondido(partesDoCorpo, mostrar) {
  const copias = partesDoCorpo.userData.copiasDoContorno;
  if (!copias || partesDoCorpo.userData.contornoAparecendo === mostrar) return;
  partesDoCorpo.userData.contornoAparecendo = mostrar;
  for (const copia of copias) copia.visible = mostrar;
}

// ---------- Detector: tem algo entre a câmera e o jogador? ----------
// Algumas vezes por segundo, "raios" saem da câmera até 3 pontos do corpo (pés, meio, cabeça).
// Se um raio bate no cenário antes de chegar, o jogador está (pelo menos em parte) escondido.
// Depois de escondido, o contorno fica mais um tempinho (não pisca na beirada de uma parede).
const INTERVALO_DO_DETECTOR = 0.1; // segundos
const TEMPO_QUE_O_CONTORNO_FICA = 0.3; // segundos depois de deixar de estar escondido
const ALTURAS_DOS_PONTOS_DO_CORPO = [0.3, 1.0, 1.65];
const FOLGA_ANTES_DO_JOGADOR = 0.4; // metros: o que bate colado nele (o chão onde pisa) não conta

// Um corpo (cilindro em pé: x, z, base y, raio e altura) fica na frente do jogador? Conta barata, no lugar
// dos raios: chefes e bichos se mexem e têm muitos triângulos (versão 1.0.72)
const ALTURA_DO_MEIO_DO_CORPO = 0.8; // metros
const MEIA_LARGURA_DO_CORPO = 0.35;
const MEIA_ALTURA_DO_CORPO = 0.75;
export function corpoTapaOJogador(camera, posicaoDoJogador, x, z, y, raio, altura) {
  const { x: cameraX, y: cameraY, z: cameraZ } = camera.position;
  const direcaoX = posicaoDoJogador.x - cameraX;
  const direcaoZ = posicaoDoJogador.z - cameraZ;
  const tamanho = direcaoX * direcaoX + direcaoZ * direcaoZ || 1;
  const fracao = ((x - cameraX) * direcaoX + (z - cameraZ) * direcaoZ) / tamanho; // 0 = câmera, 1 = jogador
  if (fracao <= 0.05 || fracao >= 1) return false;
  if (Math.hypot(cameraX + direcaoX * fracao - x, cameraZ + direcaoZ * fracao - z) > raio + MEIA_LARGURA_DO_CORPO * fracao) return false;
  const alturaDaLinha = cameraY + (posicaoDoJogador.y + ALTURA_DO_MEIO_DO_CORPO - cameraY) * fracao;
  return alturaDaLinha - MEIA_ALTURA_DO_CORPO * fracao < y + altura && alturaDaLinha + MEIA_ALTURA_DO_CORPO * fracao > y;
}

export function criarDetectorDeJogadorEscondido() {
  const raio = new THREE.Raycaster();
  const pontoDoCorpo = new THREE.Vector3();
  const direcao = new THREE.Vector3();
  const malhasVisiveis = [];
  const acertos = [];
  let tempoAteChecar = 0;
  let tempoDesdeEscondido = Infinity;

  function estaEscondido(camera, posicaoDoJogador, malhasQueEscondem) {
    malhasVisiveis.length = 0;
    for (const malha of malhasQueEscondem) if (malha.visible) malhasVisiveis.push(malha);
    for (const altura of ALTURAS_DOS_PONTOS_DO_CORPO) {
      pontoDoCorpo.set(posicaoDoJogador.x, posicaoDoJogador.y + altura, posicaoDoJogador.z);
      direcao.subVectors(pontoDoCorpo, camera.position);
      const distancia = direcao.length();
      raio.set(camera.position, direcao.divideScalar(distancia));
      raio.far = distancia - FOLGA_ANTES_DO_JOGADOR;
      acertos.length = 0;
      raio.intersectObjects(malhasVisiveis, false, acertos);
      if (acertos.length > 0) return true;
    }
    return false;
  }

  // Devolve se o contorno deve aparecer
  // temCorpoNaFrente (versão 1.0.72): um chefe, bicho ou tentáculo entre a câmera e ele (a conta é da tela)
  return function atualizarDetector(segundos, camera, posicaoDoJogador, malhasQueEscondem, temCorpoNaFrente = null) {
    tempoDesdeEscondido += segundos;
    tempoAteChecar -= segundos;
    if (tempoAteChecar <= 0) {
      tempoAteChecar = INTERVALO_DO_DETECTOR;
      if (temCorpoNaFrente?.() || (malhasQueEscondem && estaEscondido(camera, posicaoDoJogador, malhasQueEscondem))) tempoDesdeEscondido = 0;
    }
    return tempoDesdeEscondido <= TEMPO_QUE_O_CONTORNO_FICA;
  };
}
