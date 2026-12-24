// A pele do macaquinho e da macaquinha: uma peça só, de ~1160 triângulos (860 gravados e 300 do arredondarForma.js), que dobra nas juntas (SkinnedMesh).
// - a forma vem pronta do corpoDoMacaquinho.js; as mãos, do maosDoMacaquinho.js;
// - o rosto, a máscara de coração, o nariz, o miolo das orelhas e a barriga são PINTADOS na pele pelo shader (o
//   programa que roda na placa de vídeo): não gastam triângulos. Os desenhos do rosto são do rostoDoMacaco.js;
// - sombra toon de 2 tons, contorno preto em casco invertido, curvatura e escuridão: os mesmos dos outros modelos.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { porMetalNoShader } from './dourado.js';
import { MAPA_DE_SOMBRA_DE_2_TONS, COR_DO_CONTORNO } from './personagem.js';
import { arredondarForma } from './arredondarForma.js';
import { criarMao } from './maosDoMacaquinho.js';
import { obterFolhaDoRosto, criarRosto, atualizarRosto } from './rostoDoMacaco.js';
import {
  POSE_DE_MODELAGEM, POSICOES, NORMAIS, PARTES_DA_PELE, PESOS_DAS_JUNTAS, TRIANGULOS, TRIANGULOS_DO_TOPETE, PONTOS_DA_MORDIDA,
} from './corpoDoMacaquinho.js';

// ===== Valores para ajustar testando =====
const ESPESSURA_DO_CONTORNO = 0.015; // metros
const TRIANGULOS_A_MAIS = 300; // versão 1.0.85, pedido do dono
// A máscara de coração: a altura do bico de cima, o topo, a meia largura e a ponta do queixo (metros; o meio da cabeça é 0)
const CORACAO = { bico: 0.075, topo: 0.225, meiaLargura: 0.33, queixo: -0.345 };
const VOLTAS_POR_SEGUNDO_DO_REDEMOINHO = 1.3; // os olhos de quem está atordoado
// =========================================
const NOMES_DAS_JUNTAS = Object.keys(POSE_DE_MODELAGEM);
const ALTURA_DO_MEIO_DA_CABECA = POSE_DE_MODELAGEM.cabeca[1];
const LADO_DO_QUADRO_DO_CORACAO = 0.9; // metros que a textura da máscara cobre
const PIXELS_DO_CORACAO = 512;

// ---------- Forma ----------
const matrizDaPose = (nome) => {
  const [x, y, z, ...giro] = POSE_DE_MODELAGEM[nome];
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(...giro), new THREE.Vector3(1, 1, 1));
};
const inversasDasJuntas = NOMES_DAS_JUNTAS.map((nome) => matrizDaPose(nome).invert());

const formasProntas = new Map(); // criadas uma vez e divididas entre todos
function obterForma(temOrelhaMordida, semTopete) {
  const chave = temOrelhaMordida + '|' + semTopete;
  if (!formasProntas.has(chave)) formasProntas.set(chave, criarForma(temOrelhaMordida, semTopete));
  return formasProntas.get(chave);
}

function criarForma(temOrelhaMordida, semTopete) {
  const posicoes = [...POSICOES];
  const normais = [...NORMAIS];
  const partes = [...PARTES_DA_PELE];
  const juntas = [];
  const pesos = [];
  const triangulos = semTopete ? [...TRIANGULOS] : [...TRIANGULOS, ...TRIANGULOS_DO_TOPETE];
  for (let i = 0; i < PESOS_DAS_JUNTAS.length; i += 8) {
    const puxoes = PESOS_DAS_JUNTAS.slice(i + 4, i + 8);
    const total = puxoes.reduce((soma, puxao) => soma + puxao, 0);
    juntas.push(...PESOS_DAS_JUNTAS.slice(i, i + 4));
    pesos.push(...puxoes.map((puxao) => puxao / total));
  }
  if (temOrelhaMordida) for (const [ponto, ...lugar] of PONTOS_DA_MORDIDA) lugar.forEach((valor, eixo) => { posicoes[ponto * 3 + eixo] = valor; });

  for (const [nome, lado] of [['encaixeDaMaoDireita', -1], ['encaixeDaMaoEsquerda', 1]]) {
    const numeroDaJunta = NOMES_DAS_JUNTAS.indexOf(nome);
    criarMao({
      adicionarPonto(lugar, normal, parte) {
        posicoes.push(lugar.x, lugar.y, lugar.z);
        normais.push(normal.x, normal.y, normal.z);
        partes.push(0, parte);
        juntas.push(numeroDaJunta, 0, 0, 0);
        pesos.push(1, 0, 0, 0);
        return posicoes.length / 3 - 1;
      },
      adicionarTriangulo: (a, b, c) => triangulos.push(a, b, c),
    }, matrizDaPose(nome), lado);
  }

  arredondarForma({ posicoes, normais, partes, juntas, pesos, triangulos }, TRIANGULOS_A_MAIS);

  const forma = new THREE.BufferGeometry();
  forma.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  forma.setAttribute('normal', new THREE.Float32BufferAttribute(normais, 3));
  forma.setAttribute('parteDaPele', new THREE.Float32BufferAttribute(partes, 2));
  forma.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(juntas, 4));
  forma.setAttribute('skinWeight', new THREE.Float32BufferAttribute(pesos, 4));
  forma.setIndex(triangulos);
  return forma;
}

// ---------- Pintura ----------
let texturaDoCoracao = null;
function obterTexturaDoCoracao() {
  if (texturaDoCoracao) return texturaDoCoracao;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PIXELS_DO_CORACAO;
  const tela = canvas.getContext('2d');
  tela.fillRect(0, 0, PIXELS_DO_CORACAO, PIXELS_DO_CORACAO); // preto: pelo
  // Daqui em diante, em metros, com o meio da cabeça no meio da textura e o y para cima
  tela.translate(PIXELS_DO_CORACAO / 2, PIXELS_DO_CORACAO / 2);
  tela.scale(PIXELS_DO_CORACAO / LADO_DO_QUADRO_DO_CORACAO, -PIXELS_DO_CORACAO / LADO_DO_QUADRO_DO_CORACAO);
  tela.fillStyle = '#fff'; // branco: pele clara
  const { bico, topo, meiaLargura, queixo } = CORACAO;
  tela.beginPath();
  tela.moveTo(0, bico);
  tela.bezierCurveTo(0.012, bico + 0.06, 0.07, topo, 0.155, topo);
  tela.bezierCurveTo(0.255, topo, meiaLargura, 0.09, meiaLargura, -0.03);
  tela.bezierCurveTo(meiaLargura, -0.17, 0.17, queixo, 0, queixo);
  tela.bezierCurveTo(-0.17, queixo, -meiaLargura, -0.17, -meiaLargura, -0.03);
  tela.bezierCurveTo(-meiaLargura, 0.09, -0.255, topo, -0.155, topo);
  tela.bezierCurveTo(-0.07, topo, -0.012, bico + 0.06, 0, bico);
  tela.fill();
  texturaDoCoracao = new THREE.CanvasTexture(canvas);
  texturaDoCoracao.anisotropy = 4;
  return texturaDoCoracao;
}

const escreverCor = (hexadecimal) => { const { r, g, b } = new THREE.Color(hexadecimal); return `vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})`; };

const FUNCOES_DA_PINTURA = `
  varying vec2 parteAqui;
  varying vec3 lugarNaPele; // na pose de modelagem: a pintura não escorrega quando o corpo dobra
  uniform sampler2D texturaDoCoracao;
  uniform sampler2D folhaDoRosto;
  uniform vec3 corDoPelo;
  uniform vec3 corDaCara;
  uniform vec4 quadrosDoRosto[3]; // olho de x negativo, olho de x positivo e boca: o canto e o tamanho na folha
  uniform float estaAtordoado;
  uniform float giroDoRedemoinho;

  // 1 dentro da forma e 0 fora, com a beira macia de um pixel. distancia: até a beira, positiva dentro
  float pintarDentro(float distancia) {
    float umPixel = max(fwidth(distancia), 0.0005);
    return smoothstep(-umPixel, umPixel, distancia);
  }
  float medirOval(vec2 ponto, vec2 raios) { return (1.0 - length(ponto / raios)) * min(raios.x, raios.y); }
  // Uma tinta por cima da outra (a cor de baixo não vaza na beira)
  vec4 porTintaEmCima(vec4 debaixo, vec4 decima) {
    float cobertura = decima.a + debaixo.a * (1.0 - decima.a);
    return vec4(mix(debaixo.rgb, decima.rgb, decima.a / max(cobertura, 0.0001)), cobertura);
  }
  vec4 lerQuadro(vec4 quadro, vec2 lugar, vec2 passoX, vec2 passoY) {
    if (lugar.x < 0.0 || lugar.x > 1.0 || lugar.y < 0.0 || lugar.y > 1.0) return vec4(0.0);
    return textureGrad(folhaDoRosto, quadro.xy + lugar * quadro.zw, passoX * quadro.zw, passoY * quadro.zw);
  }

  // Tudo o que é desenhado no rosto. lugar: em metros, visto de frente, com o meio da cabeça em (0, 0)
  vec4 pintarRosto(vec2 lugar, bool ehFocinho) {
    vec2 metade = vec2(abs(lugar.x), lugar.y); // os dois lados são iguais
    vec4 tinta = vec4(${escreverCor(0xff9aa8)}, pintarDentro(medirOval(metade - vec2(0.216, -0.157), vec2(0.04, 0.031)))); // bochecha

    // Olhos. O focinho fica na frente deles e não é pintado: senão o olho escorreria para o lado dele
    if (!ehFocinho) {
      vec2 noOlho = metade - vec2(0.16, -0.043);
      vec2 noQuadro = vec2((noOlho.x + 0.114) / 0.215, (noOlho.y + 0.101) / 0.324);
      if (lugar.x < 0.0) noQuadro.x = 1.0 - noQuadro.x;
      vec2 tamanhoDoQuadro = vec2(0.215, 0.324);
      vec4 olho = lerQuadro(lugar.x < 0.0 ? quadrosDoRosto[0] : quadrosDoRosto[1], noQuadro, dFdx(lugar) / tamanhoDoQuadro, dFdy(lugar) / tamanhoDoQuadro);
      if (estaAtordoado > 0.5) { // só o redemoinho, girando, sem contorno de olho
        vec2 doMeio = vec2(sign(lugar.x) * noOlho.x, noOlho.y * 0.94);
        float raio = length(doMeio);
        float volta = fract(raio / 0.032 - atan(doMeio.y, doMeio.x) / 6.28318 + giroDoRedemoinho);
        float grossura = mix(0.0088, -0.004, smoothstep(0.056, 0.08, raio)); // afina até sumir na ponta
        float distancia = grossura - abs(volta - 0.5) * 0.032;
        float umPixel = max(fwidth(raio), 0.0005);
        float risco = smoothstep(-umPixel, umPixel, distancia) * (1.0 - smoothstep(0.076, 0.08, raio));
        olho = vec4(${escreverCor(0x1a1218)}, max(olho.a, risco));
      }
      tinta = porTintaEmCima(tinta, olho);
    }

    // A boca acompanha a curva do focinho: a grande desce para o queixo sem amassar
    vec2 naBoca = vec2(0.5 + asin(clamp(lugar.x / 0.135, -1.0, 1.0)) * 0.72, 0.8 + asin(clamp((lugar.y + 0.165) / 0.092, -1.0, 1.0)) * 0.6133);
    tinta = porTintaEmCima(tinta, lerQuadro(quadrosDoRosto[2], naBoca, dFdx(lugar) / 0.16, dFdy(lugar) / 0.16));

    float brilhoDoNariz = pintarDentro(medirOval(lugar - vec2(-0.01, -0.109), vec2(0.009, 0.005)));
    float nariz = pintarDentro(medirOval(lugar - vec2(0.0, -0.116), vec2(0.034, 0.022)));
    return porTintaEmCima(tinta, vec4(mix(${escreverCor(0x6a3a2a)}, vec3(0.75), brilhoDoNariz), nariz));
  }

  vec3 pintarPele() {
    float ehClara = 0.0; // 0: pelo; 1: a cor da cara
    vec4 tinta = vec4(0.0);
    bool olhaParaAFrente = lugarNaPele.z > 0.0;
    if (parteAqui.x > 0.5) { // cabeça
      vec2 lugar = lugarNaPele.xy - vec2(0.0, ${ALTURA_DO_MEIO_DA_CABECA.toFixed(3)});
      if (abs(parteAqui.y) > 0.001) { // orelha: o miolo claro na frente; atrás, pelo
        if (parteAqui.y > 0.0) ehClara = pintarDentro(medirOval(vec2(abs(lugar.x), lugar.y) - vec2(0.457, 0.02), vec2(0.1225, 0.1368)));
      } else if (olhaParaAFrente) {
        ehClara = smoothstep(0.3, 0.7, texture2D(texturaDoCoracao, clamp(0.5 + lugar / ${LADO_DO_QUADRO_DO_CORACAO.toFixed(2)}, 0.001, 0.999)).r);
        tinta = pintarRosto(lugar, parteAqui.x > 1.15);
      }
    } else if (parteAqui.y < -0.5) { // mão
      ehClara = 1.0;
    } else if (parteAqui.y < 0.001) { // corpo (o rabo é todo de pelo)
      if (olhaParaAFrente && abs(lugarNaPele.x) < 0.137) ehClara = pintarDentro(medirOval(lugarNaPele.xy - vec2(0.0, 0.455), vec2(0.137, 0.142))); // barriga
      if (lugarNaPele.y < 0.24 && lugarNaPele.z > -0.12) ehClara = max(ehClara, pintarDentro(0.088 + 0.12 * max(0.0, lugarNaPele.z) - lugarNaPele.y)); // pés
    }
    #ifdef EH_DE_OURO
      quantoEhOuro = 1.0 - tinta.a; // o rosto desenhado não é de metal
    #endif
    return mix(mix(corDoPelo, corDaCara, ehClara), tinta.rgb, tinta.a);
  }`;

const VERTICE_DA_PINTURA = `#include <common>
  attribute vec2 parteDaPele;
  varying vec2 parteAqui;
  varying vec3 lugarNaPele;`;

// Um material por personagem (o rosto de cada um está num momento diferente), mas todos usam o mesmo programa
function criarMaterialDaPele({ pelo, cara, ehFemea, ehDeOuro }, rosto, usarCurvatura) {
  const material = new THREE.MeshToonMaterial({ gradientMap: MAPA_DE_SOMBRA_DE_2_TONS });
  const valores = {
    texturaDoCoracao: { value: obterTexturaDoCoracao() }, folhaDoRosto: { value: obterFolhaDoRosto(ehFemea) },
    corDoPelo: { value: new THREE.Color(pelo) }, corDaCara: { value: new THREE.Color(cara) },
    quadrosDoRosto: { value: rosto.quadros }, estaAtordoado: rosto.estaAtordoado, giroDoRedemoinho: rosto.giroDoRedemoinho,
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, valores);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', VERTICE_DA_PINTURA)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nparteAqui = parteDaPele;\nlugarNaPele = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FUNCOES_DA_PINTURA)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = pintarPele();');
    if (ehDeOuro) porMetalNoShader(shader); // a estátua (versão 1.0.75)
    if (usarCurvatura) curvarShader(shader);
  };
  if (ehDeOuro) material.defines.EH_DE_OURO = '';
  material.customProgramCacheKey = () => 'peleDoMacaquinho' + Boolean(usarCurvatura) + Boolean(ehDeOuro);
  return material;
}

// Contorno de casco invertido: a mesma pele inflada, preta, desenhada só pelo lado de dentro
const materiaisDoContorno = new Map();
function obterMaterialDoContornoDaPele(usarCurvatura) {
  const chave = Boolean(usarCurvatura);
  if (materiaisDoContorno.has(chave)) return materiaisDoContorno.get(chave);
  const material = new THREE.MeshBasicMaterial({ color: COR_DO_CONTORNO, side: THREE.BackSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 parteDaPele;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        bool ehBeira = parteDaPele.x > 1.5 || parteDaPele.y < -1.5; // do focinho e do pulso: não incha
        if (!ehBeira) transformed += normal * ${ESPESSURA_DO_CONTORNO.toFixed(4)};`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        if (parteDaPele.x > 1.1) { // o do focinho vai para trás do rosto: só aparece de perfil
          vec4 maisLonge = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - 0.16, 1.0);
          gl_Position.z = maisLonge.z / maisLonge.w * gl_Position.w;
        }`);
    if (usarCurvatura) curvarShader(shader);
  };
  material.customProgramCacheKey = () => 'contornoDoMacaquinho' + chave;
  materiaisDoContorno.set(chave, material);
  return material;
}

// ---------- Montagem ----------
// grupo: o corpo, com os pés em y = 0. juntas: { nome: junta }, com os nomes de POSE_DE_MODELAGEM.
// aparencia: { pelo, cara, ehFemea, semTopete, temOrelhaMordida, ehDeOuro }. opcoes: as de montarPersonagem.
// Devolve o rosto (para definirExpressao), ou null na silhueta.
export function montarPeleDoMacaquinho(grupo, juntas, aparencia, opcoes) {
  const forma = obterForma(Boolean(aparencia.temOrelhaMordida), Boolean(aparencia.semTopete));
  const esqueleto = new THREE.Skeleton(NOMES_DAS_JUNTAS.map((nome) => juntas[nome]), inversasDasJuntas);
  const porPele = (material) => {
    const pele = new THREE.SkinnedMesh(forma, material);
    pele.frustumCulled = false; // o mundo curvo tira a peça do lugar que a câmera espera
    pele.userData.ehPeleDoMacaquinho = true;
    pele.bind(esqueleto, new THREE.Matrix4()); // a forma já está medida a partir do grupo
    grupo.add(pele);
    return pele;
  };
  if (opcoes.materialUnico) { porPele(opcoes.materialUnico); return null; } // silhueta: sem rosto e sem contorno

  const rosto = criarRosto(aparencia.ehFemea, opcoes.expressao);
  const pele = porPele(criarMaterialDaPele(aparencia, rosto, opcoes.usarCurvatura));
  pele.onBeforeRender = () => {
    atualizarRosto(rosto);
    rosto.giroDoRedemoinho.value = (performance.now() / 1000 * VOLTAS_POR_SEGUNDO_DO_REDEMOINHO) % 1;
  };
  porPele(obterMaterialDoContornoDaPele(opcoes.usarCurvatura)).userData.ehContorno = true;
  return rosto;
}

// Limpa da placa de vídeo o que é só deste personagem (ao vestir de novo). A forma e as texturas ficam guardadas
export function soltarPeleDoMacaquinho(grupo) {
  for (const pele of grupo.children) {
    if (!pele.userData.ehPeleDoMacaquinho) continue;
    pele.skeleton.dispose();
    if (pele.material.isMeshToonMaterial && !pele.userData.ehContorno) pele.material.dispose();
  }
}
