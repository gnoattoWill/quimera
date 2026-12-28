// O fogo dos blocos da ilha vulcânica (versão 1.1.38, pedido do dono: "faça fogo da armadilha do vulcão mais realista").
// São muitas labaredas macias que saem da boca, crescem, sobem e esfriam: quase brancas, amarelas, laranja, vermelhas e, no
// fim, fumaça. Umas faíscas voam junto, e o chão embaixo fica claro. Quem as move e as pinta é um shader (programa que roda
// na placa de vídeo): cada fogo é um desenho só, e nada é criado durante o jogo.
// O recorte das chamas vem de uma textura de ruído (manchas sorteadas, sem emenda), feita uma vez.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

// ===== Valores para ajustar testando =====
const LABAREDAS = 46;
const FAISCAS = 12;
const VIDA = 0.62; // segundos de uma labareda, da boca à ponta
const TEMPO_ATE_A_PONTA = 0.3; // segundos: quanto o fogo leva para chegar lá (o dano espera por ele)
const LADO_DO_RUIDO = 64; // pontos
const COR_DO_CLARAO = 0xff7a1e;
const CLARAO_NO_CHAO = 0.5; // de 0 a 1
// ========================================

// Ruído em 3 tamanhos, que se repete sem emenda. Sempre o mesmo
function criarRuido() {
  const pontos = new Uint8Array(LADO_DO_RUIDO * LADO_DO_RUIDO * 4);
  const soma = new Float32Array(LADO_DO_RUIDO * LADO_DO_RUIDO);
  let semente = 7;
  const sortear = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);
  for (const [celulas, peso] of [[4, 0.52], [8, 0.3], [16, 0.18]]) {
    const grade = Array.from({ length: celulas * celulas }, sortear);
    for (let y = 0; y < LADO_DO_RUIDO; y++) {
      for (let x = 0; x < LADO_DO_RUIDO; x++) {
        const [naColuna, naLinha] = [(x / LADO_DO_RUIDO) * celulas, (y / LADO_DO_RUIDO) * celulas];
        const [coluna, linha] = [Math.floor(naColuna), Math.floor(naLinha)];
        const [deX, deY] = [suavizar(naColuna - coluna), suavizar(naLinha - linha)];
        const ler = (maisX, maisY) => grade[((linha + maisY) % celulas) * celulas + ((coluna + maisX) % celulas)];
        soma[y * LADO_DO_RUIDO + x] += peso * ((ler(0, 0) * (1 - deX) + ler(1, 0) * deX) * (1 - deY) + (ler(0, 1) * (1 - deX) + ler(1, 1) * deX) * deY);
      }
    }
  }
  soma.forEach((valor, i) => pontos.fill(Math.round(valor * 255), i * 4, i * 4 + 4));
  const textura = new THREE.DataTexture(pontos, LADO_DO_RUIDO, LADO_DO_RUIDO);
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  textura.magFilter = textura.minFilter = THREE.LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

// Um quadradinho por labareda; "sorte" é o que a faz diferente das outras
function criarGeometriaDasLabaredas() {
  const quadrado = new THREE.PlaneGeometry(2, 2);
  const geometria = new THREE.InstancedBufferGeometry();
  geometria.index = quadrado.index;
  geometria.setAttribute('position', quadrado.attributes.position);
  const total = LABAREDAS + FAISCAS;
  geometria.setAttribute('ordem', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: total }, (_, i) => (i < LABAREDAS ? i / LABAREDAS : (i - LABAREDAS) / FAISCAS))), 1));
  geometria.setAttribute('ehFaisca', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: total }, (_, i) => (i < LABAREDAS ? 0 : 1))), 1));
  geometria.instanceCount = total;
  return geometria;
}

// tempo: desde que o fogo saiu; ateQuando: quando para de sair. Em volta da boca, com +z para a frente
const VERTICE = `
  #include <common>
  attribute float ordem;
  attribute float ehFaisca;
  uniform float tempo;
  uniform float ateQuando;
  uniform float alcance;
  uniform float forca;
  varying vec2 lugar;
  varying float idade;
  varying float faisca;
  varying vec3 sorte;
  float sortear( float n ) { return fract( sin( n ) * 43758.5453 ); }
  void main() {
    float vida = ${VIDA.toFixed(2)};
    float voltas = tempo / vida + ordem;
    idade = fract( voltas );
    float qual = ordem * 91.7 + floor( voltas ) * 13.1 + ehFaisca * 57.0;
    sorte = vec3( sortear( qual ), sortear( qual + 3.7 ), sortear( qual + 8.3 ) );
    faisca = ehFaisca;
    lugar = position.xy;
    // Só existe quem saiu da boca enquanto ela cuspia
    float nasceu = tempo - idade * vida;
    float existe = step( 0.0, nasceu ) * step( nasceu, ateQuando );
    // Sai com força e vai freando
    float caminho = 1.0 - pow( 1.0 - idade, 2.1 );
    float giro = sorte.x * 6.2832;
    float abertura = sqrt( sorte.y ) * mix( 0.05, 0.3 + ehFaisca * 0.35, caminho ) * forca;
    vec3 ponto = vec3( cos( giro ) * abertura, sin( giro ) * abertura * 0.7, caminho * alcance * ( 0.8 + 0.2 * sorte.z ) );
    ponto.x += sin( tempo * 9.0 + ponto.z * 1.7 ) * 0.08 * caminho;
    ponto.y += idade * idade * ( 0.45 + 0.4 * sorte.z ) + ehFaisca * idade * sorte.y * 0.7;
    float tamanho = mix( 0.17, 0.62 + 0.2 * sorte.z, caminho ) * forca;
    tamanho = mix( tamanho, 0.035 * ( 1.0 - idade * 0.6 ), ehFaisca ) * existe;
    vec4 noMundo = modelMatrix * vec4( ponto, 1.0 );
    noMundo.y -= medirQuedaDaCurvatura( noMundo.xz );
    vec4 naTela = viewMatrix * noMundo;
    // Sempre de frente para a câmera, esticada para onde o fogo vai
    vec2 rumo = ( viewMatrix * modelMatrix * vec4( 0.0, 0.0, 1.0, 0.0 ) ).xy;
    float quantoRumo = length( rumo );
    rumo = quantoRumo > 0.05 ? rumo / quantoRumo : vec2( 0.0, 1.0 );
    float estica = 1.0 + quantoRumo * mix( 0.55, 4.0, ehFaisca );
    naTela.xy += ( rumo * position.y * estica + vec2( rumo.y, -rumo.x ) * position.x ) * tamanho;
    gl_Position = projectionMatrix * naTela;
  }`;
const PINTURA = `
  uniform sampler2D ruido;
  uniform float tempo;
  varying vec2 lugar;
  varying float idade;
  varying float faisca;
  varying vec3 sorte;
  void main() {
    float longe = length( lugar );
    if ( longe > 1.0 ) discard;
    if ( faisca > 0.5 ) {
      float luz = ( 1.0 - longe ) * ( 1.0 - idade );
      gl_FragColor = vec4( vec3( 1.0, 0.62, 0.2 ) * luz * 2.0, 0.0 );
      #include <colorspace_fragment>
      return;
    }
    // O ruído corre para trás: as chamas parecem lamber para a frente
    vec2 onde = lugar * 0.24 + sorte.xy * 7.0;
    float manchas = texture2D( ruido, onde - vec2( 0.0, tempo * 0.55 ) ).r * 0.6 + texture2D( ruido, onde * 2.3 + vec2( tempo * 0.2, -tempo * 0.9 ) ).r * 0.4;
    float corpo = 1.0 - longe * longe + ( manchas - 0.5 ) * 2.6;
    // Envelhecendo, vai se rasgando
    float chama = smoothstep( 0.1 + idade * 0.75, 0.62 + idade * 0.75, corpo ) * smoothstep( 1.0, 0.72, longe );
    float calor = chama * ( 0.95 - idade * 0.95 ) + ( manchas - 0.5 ) * 0.9;
    vec3 cor = mix( vec3( 0.12, 0.004, 0.0 ), vec3( 0.62, 0.05, 0.002 ), smoothstep( 0.0, 0.3, calor ) );
    cor = mix( cor, vec3( 1.0, 0.24, 0.012 ), smoothstep( 0.28, 0.6, calor ) );
    cor = mix( cor, vec3( 1.0, 0.66, 0.16 ), smoothstep( 0.62, 1.05, calor ) );
    // Quem esfria vira fumaça escura
    float fumaca = smoothstep( 0.62, 0.95, idade );
    float claridade = chama * ( 1.0 - fumaca ) * smoothstep( 0.0, 0.06, idade );
    float sombra = chama * fumaca * ( 1.0 - idade ) * 1.6;
    // No fogo, as chamas se somam um pouco; a fumaça só tampa
    gl_FragColor = vec4( cor * claridade * 0.8 + vec3( 0.035, 0.03, 0.03 ) * sombra, claridade * 0.72 + sombra );
    #include <colorspace_fragment>
  }`;

let geometriaDasLabaredas = null; // a mesma em todos os fogos
let ruido = null;
let geometriaDoClarao = null;
let texturaDoClarao = null;

function criarTexturaDoClarao() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const contexto = canvas.getContext('2d');
  const degrade = contexto.createRadialGradient(32, 32, 0, 32, 32, 32);
  degrade.addColorStop(0, '#fff');
  degrade.addColorStop(0.5, '#666');
  degrade.addColorStop(1, '#000');
  contexto.fillStyle = degrade;
  contexto.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

// alturaDaBoca: o clarão fica no chão, tantos metros abaixo.
// Devolve { grupo, cuspir(tempo, duracao, alcance), bufar(tempo, quanto), apagar(), medirAlcance(tempo, duracao, alcance) }
export function criarFogo(alturaDaBoca) {
  geometriaDasLabaredas ??= criarGeometriaDasLabaredas();
  ruido ??= criarRuido();
  geometriaDoClarao ??= new THREE.PlaneGeometry(1, 1, 1, 8).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  texturaDoClarao ??= criarTexturaDoClarao();
  const valores = { ruido: { value: ruido }, tempo: { value: 0 }, ateQuando: { value: 0 }, alcance: { value: 1 }, forca: { value: 1 } };
  const material = aplicarCurvaturaDoMundo(new THREE.ShaderMaterial({
    uniforms: valores, vertexShader: VERTICE, fragmentShader: PINTURA, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide,
  }));
  material.customProgramCacheKey = () => 'fogo';
  const chamas = new THREE.Mesh(geometriaDasLabaredas, material);
  const clarao = new THREE.Mesh(geometriaDoClarao, aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
    color: COR_DO_CLARAO, map: texturaDoClarao, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  })));
  chamas.frustumCulled = clarao.frustumCulled = false; // o shader tira as labaredas do lugar que a câmera espera
  chamas.renderOrder = 2;
  clarao.position.set(0, 0.1 - alturaDaBoca, -0.4);
  const grupo = new THREE.Group();
  grupo.add(clarao, chamas);
  grupo.visible = false;

  function mostrar(tempo, ateQuando, alcance, forca, luz) {
    grupo.visible = true;
    valores.tempo.value = tempo;
    valores.ateQuando.value = ateQuando;
    valores.alcance.value = alcance;
    valores.forca.value = forca;
    clarao.material.opacity = CLARAO_NO_CHAO * luz * (0.85 + 0.1 * Math.sin(tempo * 31) + 0.08 * Math.sin(tempo * 53));
    clarao.scale.set(2.6 * forca, 1, (alcance + 1.4) * Math.min(1, 0.3 + tempo / TEMPO_ATE_A_PONTA));
  }
  // A boca para de cuspir antes do fim, para as últimas labaredas terem tempo de sumir
  const lerFim = (duracao) => duracao - VIDA * 0.75;
  return {
    grupo,
    cuspir(tempo, duracao, alcance) {
      mostrar(tempo, lerFim(duracao), alcance, 1, Math.min(1, tempo / 0.1, Math.max(0, (duracao - tempo) / 0.45)));
    },
    // No aviso: só umas línguas de fogo na boca
    bufar: (tempo, quanto) => mostrar(tempo, Infinity, 0.25 + 0.35 * quanto, 0.3 + 0.25 * quanto, 0.35 * quanto),
    apagar() {
      grupo.visible = false;
    },
    // Até onde ele queima agora: 0 quando a boca já parou
    medirAlcance: (tempo, duracao, alcance) => (tempo > lerFim(duracao) + 0.15 ? 0 : alcance * Math.min(1, tempo / TEMPO_ATE_A_PONTA)),
  };
}
