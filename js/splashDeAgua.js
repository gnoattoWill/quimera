// Splash de quem cai na água ou pula dela (versão 1.1.40, pedido do dono; GDD 9.1.40), no meio-termo entre
// o realista e o desenho: a água se levanta numa coroa que se rasga em pontas, gotas voam em arco,
// uma névoa branca sobe do meio e, na superfície, ficam a espuma e os anéis se abrindo.
// Cada splash são 3 desenhos, e quem mexe tudo é o shader (programa que roda na placa de vídeo), a partir da idade dele: nada é
// criado durante o jogo.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { obterRuido, DEGRAU } from './texturaDeRuido.js';

// ===== Valores para ajustar testando =====
const QUANTIDADE = 10; // ao mesmo tempo
const VIDA_DA_COROA = 0.85; // segundos
const VIDA_DOS_ANEIS = 1.7;
const GOTAS = 28;
const NEVOAS = 6;
const GRAVIDADE = 14; // m/s²
// ========================================

const COMUM = `
  uniform float idade;
  uniform float tamanho;
  uniform float sorte;
  uniform vec3 luzDaIlha;`;
// Azul claro na luz, turquesa escuro na sombra e quase branca onde ferve
const CORES = `
  ${DEGRAU}
  const vec3 CONTORNO = vec3( 0.02, 0.28, 0.55 );
  const vec3 AGUA_ESCURA = vec3( 0.02, 0.22, 0.42 );
  const vec3 AGUA_CLARA = vec3( 0.3, 0.74, 0.9 );
  const vec3 ESPUMA = vec3( 0.93, 0.98, 1.0 );
  const vec3 DO_SOL = vec3( -0.46, 0.8, 0.39 );`;

const VERTICE_DA_COROA = `
  #include <common>
  ${COMUM}
  uniform sampler2D ruido;
  varying vec2 lugar;
  varying vec3 paraFora;
  varying vec3 pontoDaCoroa;
  void main() {
    lugar = uv;
    float quanto = clamp( idade / ${VIDA_DA_COROA.toFixed(2)}, 0.0, 1.0 );
    float abertura = 1.0 - ( 1.0 - quanto ) * ( 1.0 - quanto );
    float volta = uv.x * 6.2832;
    float altura = 1.75 * sin( 3.1416 * min( 1.0, pow( quanto, 0.62 ) ) );
    float raio = 0.28 + 0.62 * abertura + uv.y * uv.y * ( 0.12 + 0.62 * abertura );
    vec3 ponto = vec3( sin( volta ) * raio, uv.y * altura, cos( volta ) * raio ) * tamanho;
    paraFora = normalize( vec3( sin( volta ), 0.35 - uv.y * 0.9, cos( volta ) ) );
    vec4 noMundo = modelMatrix * vec4( ponto, 1.0 );
    pontoDaCoroa = noMundo.xyz;
    noMundo.y -= medirQuedaDaCurvatura( noMundo.xz );
    gl_Position = projectionMatrix * viewMatrix * noMundo;
  }`;
const PINTURA_DA_COROA = `
  ${COMUM}
  ${CORES}
  uniform sampler2D ruido;
  varying vec2 lugar;
  varying vec3 paraFora;
  varying vec3 pontoDaCoroa;
  void main() {
    float quanto = clamp( idade / ${VIDA_DA_COROA.toFixed(2)}, 0.0, 1.0 );
    vec3 mancha = texture2D( ruido, vec2( lugar.x * 5.0, lugar.y * 0.4 - idade * 0.5 ) + sorte ).rgb;
    float fina = mix( mancha.r, mancha.g, 0.5 );
    // A coroa tem línguas de água de ponta redonda, umas mais altas que as outras
    float quantas = 9.0;
    float torto = lugar.x * quantas + ( mancha.g - 0.5 ) * 0.25;
    float qualLingua = mod( floor( torto ), quantas );
    float doMeio = fract( torto ) * 2.0 - 1.0;
    float comprida = 0.45 + 0.55 * fract( sin( qualLingua * 17.3 + sorte * 41.0 ) * 437.58 );
    float beirada = 0.3 + ( comprida - 0.3 ) * sqrt( max( 0.0, 1.0 - doMeio * doMeio ) );
    // Rasga de cima para baixo
    float inteira = 0.26 + ( beirada - lugar.y ) * 1.6 - quanto * quanto * 0.22 + ( mancha.r * 0.45 + fina * 0.55 - 0.5 ) * 0.8 * lugar.y;
    float tampa = degrau( 0.18, 0.34, inteira );
    if ( tampa < 0.02 ) discard;
    vec3 olho = normalize( cameraPosition - pontoDaCoroa );
    vec3 normal = normalize( paraFora + vec3( mancha.g - 0.5, fina - 0.5, mancha.b - 0.5 ) * 1.0 );
    normal *= sign( dot( normal, olho ) );
    float beira = 1.0 - max( 0.0, dot( normal, olho ) );
    float claridade = clamp( 0.45 + normal.y * 0.35 + ( mancha.r - 0.5 ) * 1.2 + beira * 0.3, 0.0, 1.0 );
    float emFaixas = 0.5 + 0.28 * degrau( 0.35, 0.6, claridade ) + 0.22 * degrau( 0.6, 0.85, claridade );
    vec3 cor = mix( AGUA_ESCURA, AGUA_CLARA, mix( emFaixas, claridade, 0.5 ) );
    // Ferve nas beiradas do rasgo e no pé
    float ferve = max( 1.0 - degrau( 0.3, 0.57, inteira ), degrau( 0.52, 0.66, fina * 0.7 + mancha.r * 0.3 + quanto * 0.12 ) );
    ferve = max( ferve, 1.0 - degrau( 0.02, 0.2, lugar.y ) );
    cor = mix( cor, ESPUMA, ferve * 0.92 );
    // O traço azul do desenho
    cor = mix( cor, CONTORNO, ( 1.0 - degrau( 0.27, 0.36, inteira ) ) * 0.55 );
    float sol = degrau( 0.88, 0.97, dot( reflect( -olho, normal ), DO_SOL ) );
    cor = mix( cor, vec3( 1.0 ), sol );
    gl_FragColor = vec4( cor * luzDaIlha, tampa * max( mix( 0.78, 0.95, max( ferve, beira ) ), sol ) * ( 1.0 - smoothstep( 0.8, 1.0, quanto ) ) );
    #include <colorspace_fragment>
  }`;

// ordem: de 0 a 1; ehNevoa: uma bolota de espuma no ar em vez de uma gota
const VERTICE_DAS_GOTAS = `
  #include <common>
  ${COMUM}
  attribute float ordem;
  attribute float ehNevoa;
  varying vec2 lugar;
  varying float nevoa;
  varying float some;
  varying float qual;
  float sortear( float n ) { return fract( sin( n * 91.7 + sorte * 53.1 ) * 43758.5453 ); }
  void main() {
    lugar = position.xy;
    nevoa = ehNevoa;
    qual = ordem + sorte;
    vec3 sorteio = vec3( sortear( ordem + 1.0 ), sortear( ordem + 2.3 ), sortear( ordem + 3.9 ) );
    float forca = sqrt( tamanho );
    // As gotas saem da beirada da coroa, em levas
    float tempo = idade - sorteio.z * 0.16 * ( 1.0 - ehNevoa );
    float volta = ( ordem + sorteio.x * 0.06 ) * 6.2832;
    vec3 paraOnde = vec3( sin( volta ), 0.0, cos( volta ) );
    vec3 sai = paraOnde * mix( 0.7, 2.3, sorteio.y ) + vec3( 0.0, mix( 3.4, 7.6, sorteio.z * ( 1.0 - sorteio.y * 0.4 ) ), 0.0 );
    vec3 ponto = paraOnde * 0.35 * tamanho + ( sai * tempo - vec3( 0.0, ${(GRAVIDADE / 2).toFixed(1)} * tempo * tempo, 0.0 ) ) * forca;
    vec3 rapidez = sai - vec3( 0.0, ${GRAVIDADE.toFixed(1)} * tempo, 0.0 );
    float raio = mix( 0.025, 0.085, sorteio.x * sorteio.x ) * 1.55 * forca * step( 0.0, tempo ) * step( 0.0, ponto.y );
    some = 1.0;
    if ( ehNevoa > 0.5 ) {
      float quanto = clamp( idade / 0.95, 0.0, 1.0 );
      float freia = 1.0 - ( 1.0 - quanto ) * ( 1.0 - quanto );
      ponto = ( paraOnde * ( 0.15 + 0.75 * freia * sorteio.y ) + vec3( 0.0, 0.2 + ( 0.5 + 0.7 * sorteio.z ) * freia - 0.5 * quanto * quanto, 0.0 ) ) * tamanho;
      raio = ( 0.2 + 0.33 * freia ) * tamanho * step( quanto, 0.99 );
      some = smoothstep( 0.0, 0.12, quanto ) * ( 1.0 - quanto );
    }
    vec4 noMundo = modelMatrix * vec4( ponto, 1.0 );
    noMundo.y -= medirQuedaDaCurvatura( noMundo.xz );
    vec4 naTela = viewMatrix * noMundo;
    // Esticada para onde vai
    vec2 rumo = ( viewMatrix * vec4( rapidez, 0.0 ) ).xy;
    float ligeira = length( rumo );
    rumo = ligeira > 0.01 ? rumo / ligeira : vec2( 0.0, 1.0 );
    float estica = 1.0 + ( 1.0 - ehNevoa ) * min( 1.6, ligeira * 0.22 );
    if ( ehNevoa > 0.5 ) rumo = vec2( 0.0, 1.0 );
    naTela.xy += ( rumo * position.y * estica + vec2( rumo.y, -rumo.x ) * position.x ) * raio;
    gl_Position = projectionMatrix * naTela;
  }`;
const PINTURA_DAS_GOTAS = `
  ${COMUM}
  ${CORES}
  uniform sampler2D ruido;
  varying vec2 lugar;
  varying float nevoa;
  varying float some;
  varying float qual;
  void main() {
    float longe = dot( lugar, lugar );
    if ( longe > 1.0 ) discard;
    if ( nevoa > 0.5 ) {
      float grumos = texture2D( ruido, lugar * 0.3 + qual * 7.0 + vec2( 0.0, -idade * 0.25 ) ).r;
      float corpo = ( 1.0 - longe ) + ( grumos - 0.5 ) * 1.6;
      gl_FragColor = vec4( luzDaIlha * mix( vec3( 0.55, 0.82, 0.95 ), ESPUMA, degrau( 0.0, 1.0, corpo + lugar.y * 0.3 ) ), degrau( 0.2, 1.1, corpo ) * smoothstep( 1.0, 0.6, longe ) * smoothstep( 0.0, 0.6, some ) * 0.85 );
    } else {
      // Uma bolinha de vidro: o fundo claro embaixo, a beirada escura e o sol em cima
      vec3 normal = vec3( lugar, sqrt( 1.0 - longe ) );
      vec3 cor = mix( AGUA_CLARA, vec3( 0.8, 0.97, 1.0 ), ( 1.0 - degrau( -0.7, 0.1, lugar.y ) ) );
      cor = mix( cor, CONTORNO, degrau( 0.45, 0.95, longe ) * 0.85 );
      cor = mix( cor, vec3( 1.0 ), degrau( 0.86, 0.94, dot( normal, normalize( vec3( -0.4, 0.5, 0.75 ) ) ) ) );
      gl_FragColor = vec4( cor * luzDaIlha, 0.93 );
    }
    #include <colorspace_fragment>
  }`;

const VERTICE_DOS_ANEIS = `
  #include <common>
  ${COMUM}
  varying vec2 lugar;
  void main() {
    // O disco cresce com os anéis: não se pinta o que ainda está vazio
    float falta = 1.0 - clamp( idade / ${VIDA_DOS_ANEIS.toFixed(2)}, 0.0, 1.0 );
    lugar = position.xz * ( 0.8 + 1.5 * ( 1.0 - falta * falta ) );
    vec4 noMundo = modelMatrix * vec4( vec3( lugar.x, 0.05, lugar.y ) * tamanho, 1.0 );
    noMundo.y -= medirQuedaDaCurvatura( noMundo.xz );
    gl_Position = projectionMatrix * viewMatrix * noMundo;
  }`;
const PINTURA_DOS_ANEIS = `
  ${COMUM}
  ${CORES}
  uniform sampler2D ruido;
  varying vec2 lugar;
  void main() {
    float quanto = clamp( idade / ${VIDA_DOS_ANEIS.toFixed(2)}, 0.0, 1.0 );
    float abertura = 1.0 - ( 1.0 - quanto ) * ( 1.0 - quanto );
    vec3 mancha = texture2D( ruido, lugar * 0.42 + sorte ).rgb;
    float longe = length( lugar ) + ( mancha.r - 0.5 ) * 0.35;
    // O remendo de espuma, que abre e vai furando
    float frente = 0.35 + 1.1 * abertura;
    float espuma = ( 1.0 - degrau( frente - 0.25, frente, longe ) ) * degrau( 0.1 + quanto * 0.75, 0.4 + quanto * 0.75, mancha.r * 0.55 + mancha.b * 0.45 + smoothstep( frente - 0.6, frente - 0.1, longe ) * 0.32 );
    // Dois anéis de onda, claros de um lado e escuros do outro
    float onda = 0.0;
    for ( float i = 0.0; i < 2.0; i++ ) {
      float ateOAnel = ( longe - ( 0.4 + ( 1.6 - i * 0.5 ) * abertura ) ) / 0.13;
      onda += -ateOAnel * exp( -ateOAnel * ateOAnel ) * 2.0;
    }
    vec3 cor = mix( onda > 0.0 ? vec3( 0.75, 0.96, 1.0 ) : vec3( 0.03, 0.34, 0.52 ), ESPUMA, espuma );
    gl_FragColor = vec4( cor * luzDaIlha, max( espuma * 0.95, min( 0.4, abs( onda ) * 0.3 ) ) * ( 1.0 - smoothstep( 0.55, 1.0, quanto ) ) );
    #include <colorspace_fragment>
  }`;

function criarGeometriaDasGotas() {
  const quadrado = new THREE.PlaneGeometry(2, 2);
  const geometria = new THREE.InstancedBufferGeometry();
  geometria.index = quadrado.index;
  geometria.setAttribute('position', quadrado.attributes.position);
  const numeros = Array.from({ length: GOTAS + NEVOAS }, (_, i) => i);
  geometria.setAttribute('ordem', new THREE.InstancedBufferAttribute(new Float32Array(numeros.map((i) => (i < GOTAS ? i / GOTAS : (i - GOTAS) / NEVOAS))), 1));
  geometria.setAttribute('ehNevoa', new THREE.InstancedBufferAttribute(new Float32Array(numeros.map((i) => (i < GOTAS ? 0 : 1))), 1));
  geometria.instanceCount = numeros.length;
  return geometria;
}

const LUZ_BRANCA = new THREE.Color(0xffffff);

// { colocarNaCena(cena, corDaEspuma: a do mar dali, que diz a luz da ilha), emitir(x, y, z, tamanho: 1 = um mob), atualizar(segundos), esconderTudo() } (y: a altura da água)
export function criarEspirrosDeAgua() {
  const partes = [
    [new THREE.RingGeometry(0, 1, 24, 3).rotateX(-Math.PI / 2), VERTICE_DOS_ANEIS, PINTURA_DOS_ANEIS, 'aneis', 2],
    [new THREE.PlaneGeometry(1, 1, 64, 6), VERTICE_DA_COROA, PINTURA_DA_COROA, 'coroa', 3],
    [criarGeometriaDasGotas(), VERTICE_DAS_GOTAS, PINTURA_DAS_GOTAS, 'gotas', 4],
  ];
  const splashes = Array.from({ length: QUANTIDADE }, () => {
    const uniforms = { idade: { value: 0 }, tamanho: { value: 1 }, sorte: { value: 0 }, ruido: { value: obterRuido() }, luzDaIlha: { value: LUZ_BRANCA } };
    const grupo = new THREE.Group();
    for (const [geometria, vertexShader, fragmentShader, nome, ordem] of partes) {
      const material = aplicarCurvaturaDoMundo(new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      material.customProgramCacheKey = () => 'splash-' + nome;
      const malha = new THREE.Mesh(geometria, material);
      malha.frustumCulled = false; // quem põe os pontos no lugar é o shader
      malha.renderOrder = ordem;
      grupo.add(malha);
    }
    grupo.visible = false;
    return { grupo, uniforms, coroa: grupo.children[1] };
  });
  let proximo = 0;
  let luzDaIlha = LUZ_BRANCA;
  const esconderTudo = () => splashes.forEach(({ grupo }) => { grupo.visible = false; });
  return {
    colocarNaCena(cena, corDaEspuma = LUZ_BRANCA) {
      esconderTudo();
      luzDaIlha = corDaEspuma; // a mesma cor, não uma cópia: acompanha a troca de bioma
      for (const { grupo } of splashes) cena.add(grupo);
    },
    // ehGolpe: a água do jogador, sempre clara (na vulcânica, a do mar é escura)
    emitir(x, y, z, tamanho = 1, ehGolpe = false) {
      const { grupo, uniforms, coroa } = splashes[proximo];
      proximo = (proximo + 1) % QUANTIDADE;
      grupo.position.set(x, y, z);
      grupo.visible = coroa.visible = true;
      uniforms.idade.value = 0;
      uniforms.tamanho.value = tamanho;
      uniforms.luzDaIlha.value = ehGolpe ? LUZ_BRANCA : luzDaIlha;
      uniforms.sorte.value = Math.random();
    },
    atualizar(segundos) {
      for (const { grupo, uniforms, coroa } of splashes) {
        if (!grupo.visible) continue;
        uniforms.idade.value += segundos;
        if (uniforms.idade.value >= VIDA_DA_COROA) coroa.visible = false; // não gasta mais a placa de vídeo
        if (uniforms.idade.value >= VIDA_DOS_ANEIS) grupo.visible = false;
      }
    },
    esconderTudo,
  };
}
