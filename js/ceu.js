// Céus dos mapas.
// - Mapas de missão (versão 0.20.13, decisão do dono: sem a skybox pintada): o céu é só um
//   DEGRADÊ de cores (do horizonte até o alto) num cilindro enorme que acompanha a câmera. As
//   cores são as do fundo da cena (alto) e da neblina (horizonte), então o ciclo de dia e noite
//   (cicloDoDia.js), que já muda essas duas cores, muda o céu junto. Por cima voam as nuvens em
//   SVG (nuvens.js).
// (O céu pintado do amanhecer, do HUB, saiu com ele na versão 1.0.3.)
// Por que um cilindro e não uma esfera: com a câmera olhando para baixo e o mundo curvado,
// o céu visível fica numa faixa estreita (mais ou menos de 30° a 5° abaixo da linha reta); o
// cilindro põe a imagem inteira nessa faixa, com mais detalhe.
// A cor da neblina dos mapas é a do horizonte: o chão longe some na mesma cor do céu atrás dele.
import * as THREE from 'three';

const RAIO_DO_CEU = 50; // metros (a câmera enxerga até 60)
// Ângulos (graus, para cima da linha reta) que a imagem cobre, de baixo para cima
const ANGULO_DE_BAIXO = -36;
const ANGULO_DE_CIMA = 16;
const ALTURA_DE_BAIXO = RAIO_DO_CEU * Math.tan(THREE.MathUtils.degToRad(ANGULO_DE_BAIXO));
const ALTURA_DE_CIMA = RAIO_DO_CEU * Math.tan(THREE.MathUtils.degToRad(ANGULO_DE_CIMA));

// Cores do Cerrado (degradê de dia: fumaça escura em cima, fumaça parda no horizonte). Desde a
// versão 0.20.37 (decisão do dono) o meio-dia é menos laranja (antes 0x8a4024 e 0x1c0c16).
export const COR_DO_HORIZONTE_DO_CERRADO = 0x7c6454; // também é a cor da neblina (biomas.js)
const COR_DO_ALTO_DO_CERRADO = 0x1e1a22; // lá em cima: cinza-fumaça quase preto

// ---------- Entardecer e noite (ciclo do dia nos mapas) ----------
// O cicloDoDia.js leva o fundo e a neblina para estas cores (servem para todos os biomas).

export const COR_DO_HORIZONTE_DO_POR_DO_SOL = 0xf08a5a; // a neblina vai para esta cor no meio da troca
export const COR_DO_ALTO_DO_POR_DO_SOL = 0x3a2458;

export const COR_DO_HORIZONTE_DA_NOITE = 0x1a2650; // também é a neblina da noite
export const COR_DO_ALTO_DA_NOITE = 0x050818;

// ---------- Peças do céu ----------

let geometriaDoCeu = null; // a mesma para todos os mapas
function prepararGeometriaDoCeu() {
  if (geometriaDoCeu) return;
  geometriaDoCeu = new THREE.CylinderGeometry(RAIO_DO_CEU, RAIO_DO_CEU, ALTURA_DE_CIMA - ALTURA_DE_BAIXO, 48, 1, true);
  geometriaDoCeu.translate(0, (ALTURA_DE_CIMA + ALTURA_DE_BAIXO) / 2, 0);
}

// ---------- Céu de cores (mapas de missão, versão 0.20.13) ----------

// Ângulos (graus) do degradê: até o horizonte é a cor do horizonte; perto do topo da tela, a do alto
const ANGULO_DO_COMECO_DO_DEGRADE = -28;
const ANGULO_DO_FIM_DO_DEGRADE = -4;
const CORES_DO_DIA_DOS_CEUS = {
  // Visual neutro (versão 0.20.65): o mesmo céu de fumaça que era o do Cerrado
  neutro: { alto: COR_DO_ALTO_DO_CERRADO, horizonte: COR_DO_HORIZONTE_DO_CERRADO },
};

const CODIGO_DOS_VERTICES_DO_DEGRADE = `
  varying float alturaNoCeu;
  void main() {
    alturaNoCeu = position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }`;
const CODIGO_DOS_PIXELS_DO_DEGRADE = `
  uniform vec3 corDoAlto;
  uniform vec3 corDoHorizonte;
  uniform float alturaDoComeco;
  uniform float alturaDoFim;
  varying float alturaNoCeu;
  void main() {
    float subida = smoothstep( alturaDoComeco, alturaDoFim, alturaNoCeu );
    gl_FragColor = vec4( mix( corDoHorizonte, corDoAlto, subida ), 1.0 );
    #include <colorspace_fragment>
  }`;

// Põe o céu de cores na cena. O fundo vira a cor do alto do bioma; a cada quadro o degradê lê o
// fundo e a neblina da cena (que o ciclo do dia muda), sem criar nada novo.
export function adicionarCeuDeCores(cena, nomeDoCeu) {
  const cores = CORES_DO_DIA_DOS_CEUS[nomeDoCeu] || CORES_DO_DIA_DOS_CEUS.neutro;
  cena.background = new THREE.Color(cores.alto);
  const corDoHorizontePadrao = new THREE.Color(cores.horizonte);
  const uniformes = {
    corDoAlto: { value: cena.background },
    corDoHorizonte: { value: corDoHorizontePadrao },
    alturaDoComeco: { value: RAIO_DO_CEU * Math.tan(THREE.MathUtils.degToRad(ANGULO_DO_COMECO_DO_DEGRADE)) },
    alturaDoFim: { value: RAIO_DO_CEU * Math.tan(THREE.MathUtils.degToRad(ANGULO_DO_FIM_DO_DEGRADE)) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms: uniformes, vertexShader: CODIGO_DOS_VERTICES_DO_DEGRADE, fragmentShader: CODIGO_DOS_PIXELS_DO_DEGRADE,
    side: THREE.BackSide, depthWrite: false, depthTest: false,
  });
  prepararGeometriaDoCeu();
  const ceu = new THREE.Mesh(geometriaDoCeu, material);
  // Metade do tamanho (versão 1.0.2): como o céu segue a câmera e é desenhado antes de tudo, o
  // tamanho não muda o desenho. Inteiro, a parte de baixo passava do alcance da câmera (60 m) e
  // sumia; antes o mar tapava esse buraco, agora a ilha flutua no céu.
  ceu.scale.setScalar(0.5);
  ceu.renderOrder = -10;
  ceu.frustumCulled = false;
  ceu.onBeforeRender = (renderizador, cenaDesenhada, camera) => {
    uniformes.corDoAlto.value = cenaDesenhada.background;
    uniformes.corDoHorizonte.value = cenaDesenhada.fog ? cenaDesenhada.fog.color : corDoHorizontePadrao;
    ceu.position.copy(camera.position);
    ceu.updateMatrixWorld();
  };
  cena.add(ceu);
  // Fundo do céu (versão 1.0.2: a ilha flutua no céu, sem mar embaixo): um disco fechando o
  // cilindro por baixo, na cor do horizonte. Sem ele, olhando da beira para baixo aparecia a cor
  // escura do alto. Também com a metade do tamanho, como o cilindro.
  const materialDoFundo = material.clone();
  materialDoFundo.uniforms = uniformes; // os mesmos valores (o ciclo do dia muda os dois)
  materialDoFundo.side = THREE.DoubleSide;
  const geometriaDoFundo = new THREE.CircleGeometry(RAIO_DO_CEU, 24);
  geometriaDoFundo.rotateX(-Math.PI / 2);
  geometriaDoFundo.translate(0, ALTURA_DE_BAIXO, 0);
  const fundo = new THREE.Mesh(geometriaDoFundo, materialDoFundo);
  fundo.scale.setScalar(0.5);
  fundo.renderOrder = -10;
  fundo.frustumCulled = false;
  fundo.onBeforeRender = (renderizador, cenaDesenhada, camera) => {
    fundo.position.copy(camera.position);
    fundo.updateMatrixWorld();
  };
  cena.add(fundo);
  return ceu;
}
