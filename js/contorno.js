// Contorno preto grosso (casco invertido) e borda colorida do jogador escondido.
//
// Contorno: a peça "inflada" para fora, desenhada só pelo lado de dentro (BackSide) em preto,
// sobrando uma borda em volta da peça. Duas técnicas (painel do desenvolvedor):
// - NO SHADER (padrão): a própria geometria da peça, inflada pela placa de vídeo na hora de
//   desenhar. Cada ponto anda na direção guardada no atributo "normalDoContorno" (média das
//   faces que se encontram nele, para não abrir frestas nas quinas). Nada de cópia na memória.
// - CÓPIA (antiga): uma geometria a mais por peça, já inflada (criarGeometriaDoContorno).
// Trocar de técnica no painel troca todas as malhas de contorno na hora.
//
// Borda colorida do jogador escondido (no lugar da silhueta azul; decisão do dono):
// quando algo fica entre a câmera e o jogador, aparece só a borda dele, na cor de cada parte.
// Usa o "stencil" (uma máscara da placa de vídeo, um número por pixel):
//   1) máscara: o corpo é desenhado sem cor, marcando 1 nos pixels que ele cobre;
//   2) borda: o corpo inflado é desenhado só onde está ATRÁS de algo (profundidade invertida)
//      e só fora da máscara, ou seja, só a faixa em volta do corpo;
//   3) o jogador de verdade por cima.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo, curvarShader } from './curvatura.js';
import { calcularNormaisDoContorno, criarGeometriaDoContorno } from './geometriaFacetada.js';
import { configuracoesVisuais, aoMudarConfiguracaoVisual } from './configuracoesVisuais.js';

const COR_DO_CONTORNO = 0x0c0610;
const ESPESSURA_DA_BORDA_ESCONDIDA = 0.07; // metros
const ESCURECIMENTO_DA_BORDA = 0.85; // a borda usa a cor da parte, um pouco mais escura
export const ORDEM_DA_MASCARA = 1;
export const ORDEM_DA_BORDA_ESCONDIDA = 2;
export const ORDEM_DO_JOGADOR = 3;

const materiaisGuardados = new Map();
const copiasInfladas = new WeakMap(); // geometria -> Map(espessura -> cópia inflada)
const malhasDeContorno = new Set(); // WeakRef de cada malha de contorno (para trocar de técnica)

// Prepara a geometria para ser inflada no shader (uma vez por geometria)
function prepararNormalDoContorno(geometria) {
  if (!geometria.attributes.normalDoContorno) {
    geometria.setAttribute('normalDoContorno', new THREE.BufferAttribute(calcularNormaisDoContorno(geometria), 3));
  }
}

// Infla cada ponto na direção de normalDoContorno (dentro de um onBeforeCompile)
function inflarShader(shader, uniformeDaEspessura) {
  shader.uniforms.espessuraDoContorno = uniformeDaEspessura;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 normalDoContorno;\nuniform float espessuraDoContorno;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalDoContorno * espessuraDoContorno;');
}

// Material que infla a peça no shader. configuracao: opções do MeshBasicMaterial.
function criarMaterialInflado(configuracao, espessura, usarCurvatura) {
  const material = new THREE.MeshBasicMaterial(configuracao);
  const uniformeDaEspessura = { value: espessura };
  material.onBeforeCompile = (shader) => {
    inflarShader(shader, uniformeDaEspessura);
    if (usarCurvatura) curvarShader(shader);
  };
  material.customProgramCacheKey = () => 'inflado|' + usarCurvatura;
  return material;
}

function guardarMaterial(chave, criar) {
  if (!materiaisGuardados.has(chave)) materiaisGuardados.set(chave, criar());
  return materiaisGuardados.get(chave);
}

// ---------- Contorno preto ----------

function obterMaterialDoContornoNoShader(espessura, usarCurvatura) {
  return guardarMaterial('contornoNoShader|' + espessura + '|' + usarCurvatura, () =>
    criarMaterialInflado({ color: COR_DO_CONTORNO, side: THREE.BackSide }, espessura, usarCurvatura));
}

function obterMaterialDoContornoCopiado(usarCurvatura) {
  return guardarMaterial('contornoCopiado|' + usarCurvatura, () => {
    const material = new THREE.MeshBasicMaterial({ color: COR_DO_CONTORNO, side: THREE.BackSide });
    return usarCurvatura ? aplicarCurvaturaDoMundo(material) : material;
  });
}

function obterCopiaInflada(geometria, espessura) {
  if (!copiasInfladas.has(geometria)) copiasInfladas.set(geometria, new Map());
  const copiasDaGeometria = copiasInfladas.get(geometria);
  if (!copiasDaGeometria.has(espessura)) copiasDaGeometria.set(espessura, criarGeometriaDoContorno(geometria, espessura));
  return copiasDaGeometria.get(espessura);
}

// Usa a técnica escolhida no painel (no shader ou cópia) numa malha de contorno
function aplicarTecnicaDoContorno(malha) {
  const { geometriaDaPeca, espessura, usarCurvatura } = malha.userData.contornoDaPeca;
  if (configuracoesVisuais.contornoNoShader) {
    prepararNormalDoContorno(geometriaDaPeca);
    malha.geometry = geometriaDaPeca;
    malha.material = obterMaterialDoContornoNoShader(espessura, usarCurvatura);
  } else {
    malha.geometry = obterCopiaInflada(geometriaDaPeca, espessura);
    malha.material = obterMaterialDoContornoCopiado(usarCurvatura);
  }
}

// Cria a malha do contorno preto de uma peça (colocar no mesmo lugar da peça)
export function criarMalhaDoContorno(geometriaDaPeca, espessura, usarCurvatura) {
  const malha = new THREE.Mesh();
  malha.userData.ehContorno = true;
  malha.userData.contornoDaPeca = { geometriaDaPeca, espessura, usarCurvatura: Boolean(usarCurvatura) };
  aplicarTecnicaDoContorno(malha);
  malhasDeContorno.add(new WeakRef(malha));
  return malha;
}

aoMudarConfiguracaoVisual((nome) => {
  if (nome !== 'contornoNoShader') return;
  for (const referencia of malhasDeContorno) {
    const malha = referencia.deref();
    if (malha) aplicarTecnicaDoContorno(malha);
    else malhasDeContorno.delete(referencia); // a malha já foi jogada fora
  }
});

// ---------- Borda colorida do jogador escondido ----------

function obterMaterialDaMascara() {
  return guardarMaterial('mascaraDoJogador', () => {
    const material = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
      colorWrite: false, depthWrite: false, depthTest: false,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
    }));
    material.visible = configuracoesVisuais.contornoColorido;
    return material;
  });
}

// inflar: false para as folhas (cabelo, orelhas), que já usam a cópia maior delas como borda
function obterMaterialDaBordaEscondida(materialDaParte, inflar) {
  const cor = materialDaParte.color ? materialDaParte.color.getHex() : 0xffffff;
  const usaCorDosPontos = Boolean(materialDaParte.vertexColors);
  return guardarMaterial('bordaEscondida|' + cor + '|' + usaCorDosPontos + '|' + inflar, () => {
    const material = criarMaterialInflado({
      color: new THREE.Color(cor).multiplyScalar(ESCURECIMENTO_DA_BORDA),
      vertexColors: usaCorDosPontos,
      side: THREE.DoubleSide,
      depthFunc: THREE.GreaterDepth, // só onde há algo mais perto da câmera
      depthWrite: false,
      // Um pouquinho de folga: os pés encostados no chão (rampa) não acendem a borda
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, // fora da máscara
    }, inflar ? ESPESSURA_DA_BORDA_ESCONDIDA : 0, true);
    material.visible = configuracoesVisuais.contornoColorido;
    return material;
  });
}

aoMudarConfiguracaoVisual((nome, valor) => {
  if (nome !== 'contornoColorido') return;
  for (const [chave, material] of materiaisGuardados) {
    if (chave === 'mascaraDoJogador' || chave.startsWith('bordaEscondida|')) material.visible = valor;
  }
});

// Cria a máscara e a borda colorida de cada parte do corpo (e das armas). As cópias ficam
// presas na própria parte, então seguem a animação; ao vestir de novo, somem com as partes.
export function criarBordaDoJogadorEscondido(partesDoCorpo) {
  const malhas = [];
  partesDoCorpo.traverse((objeto) => {
    if (objeto.isMesh && !objeto.userData.ehCopiaDaBorda) malhas.push(objeto);
  });
  for (const malha of malhas) {
    malha.renderOrder = ORDEM_DO_JOGADOR;
    const material = Array.isArray(malha.material) ? malha.material[0] : malha.material;
    if (material.transparent) continue; // desenhos do rosto
    const materialDaFolha = malha.userData.materialDaFolha;
    if (malha.userData.ehContorno && !materialDaFolha) continue; // casco preto das peças
    if (materialDaFolha) {
      // Contorno de uma folha (já é a folha aumentada): vira a borda da folha, na cor dela
      adicionarCopia(malha, obterMaterialDaBordaEscondida(materialDaFolha, false), ORDEM_DA_BORDA_ESCONDIDA);
      continue;
    }
    adicionarCopia(malha, obterMaterialDaMascara(), ORDEM_DA_MASCARA);
    if (malha.userData.ehFolha) continue; // folha não tem volume para inflar
    prepararNormalDoContorno(malha.geometry);
    adicionarCopia(malha, obterMaterialDaBordaEscondida(material, true), ORDEM_DA_BORDA_ESCONDIDA);
  }
}

function adicionarCopia(malha, material, ordem) {
  const copia = new THREE.Mesh(malha.geometry, material);
  copia.userData.ehCopiaDaBorda = true;
  copia.renderOrder = ordem;
  copia.frustumCulled = malha.frustumCulled;
  malha.add(copia);
}
