// O desenho dos tiros (versão 1.1.39, pedido do dono: "faça todos os golpes bullet hell realistas como o do cavalo-marinho e
// tamarutaca"). A bolha do Cavalo-marinho está em bolha.js, e o cone de vapor da Tamarutaca, em ondaDeChoque.js; aqui, os outros:
// tinta, lama e água (líquidos moles que refletem o céu), brasa em chamas, caco de gelo, bola de neve, luz viva e espuma.
// Desde a versão 1.1.40 (pedido do dono) eles são o meio-termo entre o realista e o visual do jogo: a mesma matéria (reflexo,
// brasa, espuma), mas com a luz em faixas de cor, poucas manchas grandes e o contorno escuro do macaquinho.
// Cada um é uma forma simples, e o resto é conta de shader (programa que roda na placa de vídeo): nenhuma textura, nenhuma luz.
// Todos têm a beirada de outra cor que o meio, para o tiro aparecer em qualquer chão.
// Quem os move é projeteis.js; o jato do Peixe (jatoDeAgua.js) usa a água e a espuma.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { DEGRAU } from './texturaDeRuido.js';

const TEMPO_ATE_REPETIR = 600; // segundos: as contas perdem a precisão com números enormes

// ---------- As formas: a frente é +z ----------
// Gota: redonda na frente, de rabinho para trás
export function criarGota(raio, rabo, frente) {
  const perfil = Array.from({ length: 13 }, (_, i) => {
    const lugar = i / 12;
    const meio = rabo / (rabo + frente);
    const largura = lugar < meio ? (0.5 - 0.5 * Math.cos((Math.PI * lugar) / meio)) ** 0.85 : Math.sqrt(Math.max(0, 1 - ((lugar - meio) / (1 - meio)) ** 2));
    return new THREE.Vector2(Math.max(0.0001, raio * largura), -rabo + (rabo + frente) * lugar);
  });
  return new THREE.LatheGeometry(perfil, 12).rotateX(Math.PI / 2);
}
// Bola torta. caroco: metros dos altos e baixos
export function criarBolaTorta(raio, caroco) {
  const bola = new THREE.SphereGeometry(raio, 14, 10);
  const { position } = bola.attributes;
  const ponto = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    ponto.fromBufferAttribute(position, i);
    const { x, y, z } = ponto.clone().divideScalar(raio);
    ponto.multiplyScalar(1 + ((Math.sin(x * 4.1 + y * 2.3) + Math.sin(y * 5.2 - z * 3.1) + Math.sin(z * 4.7 + x * 2.9)) * caroco) / (3 * raio));
    position.setXYZ(i, ponto.x, ponto.y, ponto.z);
  }
  bola.computeVertexNormals();
  return bola;
}
// Uma bola torta e os pingos dela, numa peça só: [[x, y, z, raio, caroço], ...]
export function criarBolasJuntas(lista) {
  const pontos = [];
  const normais = [];
  for (const [x, y, z, raio, caroco] of lista) {
    const { position, normal } = criarBolaTorta(raio, caroco).toNonIndexed().translate(x, y, z).attributes;
    pontos.push(...position.array);
    normais.push(...normal.array);
  }
  const juntas = new THREE.BufferGeometry();
  juntas.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
  juntas.setAttribute('normal', new THREE.Float32BufferAttribute(normais, 3));
  return juntas;
}
// Cristal de 6 lados e duas pontas, com uma lasca de cada lado
export function criarCristal() {
  const pontos = [];
  const adicionar = (raio, tras, frente, deX, deY, deZ, torto) => {
    const anel = (z, quanto) => Array.from({ length: 6 }, (_, i) => {
      const angulo = (i / 6) * Math.PI * 2 + 0.3;
      const longe = raio * quanto * (i % 2 ? 0.86 : 1.08);
      return [Math.cos(angulo) * longe + deX + z * torto, Math.sin(angulo) * longe + deY, z + deZ];
    });
    const aneis = [anel(-tras, 0.01), anel(-tras * 0.35, 0.95), anel(frente * 0.35, 1), anel(frente, 0.01)];
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 6; i++) {
        const [a, b, c, d] = [aneis[k][i], aneis[k][(i + 1) % 6], aneis[k + 1][i], aneis[k + 1][(i + 1) % 6]];
        pontos.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
    }
  };
  adicionar(0.17, 0.3, 0.5, 0, 0, 0, 0);
  adicionar(0.09, 0.14, 0.26, 0.13, 0.05, -0.06, 0.35);
  adicionar(0.08, 0.14, 0.22, -0.11, -0.06, -0.1, -0.4);
  const cristal = new THREE.BufferGeometry();
  cristal.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
  cristal.computeVertexNormals();
  return cristal;
}

// ---------- As contas ----------
const tempoDosTiros = { value: 0 };
export function passarTempoDosTiros(segundos) {
  tempoDosTiros.value = (tempoDosTiros.value + segundos) % TEMPO_ATE_REPETIR;
}

// sorteDoTiro: um número de 0 a 1 por tiro (projeteis.js), para não serem todos iguais
const VARIAVEIS = `
  uniform float tempoDosTiros;
  varying vec3 paraForaDoTiro;
  varying vec3 pontoDoTiro;
  varying vec3 lugarNoTiro;
  varying float sorte;`;
const NO_VERTICE = (mole, ehJorro) => `
  mat4 matrizDoTiro = modelMatrix;
  #ifdef USE_INSTANCING
    matrizDoTiro = modelMatrix * instanceMatrix;
  #endif
  sorte = sorteDoTiro * 37.0;
  lugarNoTiro = position;
  ${mole ? `transformed += normal * ${mole.toFixed(3)} * (sin(position.z * 14.0 + tempoDosTiros * 13.0 + sorte) + sin(position.x * 17.0 + position.y * 12.0 - tempoDosTiros * 9.0 + sorte));` : ''}
  paraForaDoTiro = mat3(matrizDoTiro) * ${ehJorro ? 'vec3(normalize(position.xy + 0.0001), 0.0)' : 'normal'}; // o jorro é um cilindro liso
  pontoDoTiro = (matrizDoTiro * vec4(transformed, 1.0)).xyz;`;
const RUIDO = `
  float sortearCanto(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.5); }
  float medirRuido(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(sortearCanto(i), sortearCanto(i + vec3(1, 0, 0)), f.x), mix(sortearCanto(i + vec3(0, 1, 0)), sortearCanto(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(sortearCanto(i + vec3(0, 0, 1)), sortearCanto(i + vec3(1, 0, 1)), f.x), mix(sortearCanto(i + vec3(0, 1, 1)), sortearCanto(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }`;
const EM_FAIXAS = `
  // Três faixas, com um resto de degradê: o volume ainda aparece
  float porEmFaixas(float valor) {
    return mix(degrau(0.22, 0.42, valor) * 0.5 + degrau(0.52, 0.72, valor) * 0.5, clamp(valor, 0.0, 1.0), 0.3);
  }`;
const COMECO = `
  vec3 liso = normalize(paraForaDoTiro);
  vec3 ateOOlho = normalize(cameraPosition - pontoDoTiro);
  vec3 doSol = normalize(vec3(-0.45, 0.8, 0.4));
  float beiraLisa = 1.0 - abs(dot(liso, ateOOlho));
  vec3 onde = lugarNoTiro + sorte;`;
const escreverCor = (cor) => 'vec3(' + new THREE.Color(cor).toArray().map((parte) => parte.toFixed(4)).join(', ') + ')';

// O contorno, igual nos tiros opacos: escuro e nítido
const contornar = (cor) => `
  outgoingLight = mix(outgoingLight, ${escreverCor(cor)}, degrau(0.62, 0.78, beiraLisa));`;

// Líquido: fundo escuro, luz que atravessa a beirada, o céu refletido em cima e o sol num ponto.
// relevo: quanto a superfície é irregular; ondas: o tamanho das irregularidades; tampa: 1 = não se vê através; molhado: a força do reflexo
const pintarLiquido = ({ funda, clara, contorno, relevo = 0.4, ondas = 4.5, tampa = 1, molhado = 1, antes = '', depois = '' }) => `
  vec3 corrente = onde * ${ondas.toFixed(1)} - vec3(0.0, 0.0, tempoDosTiros * 1.6);
  ${antes}
  float altos = medirRuido(corrente);
  vec3 paraFora = normalize(liso + (vec3(altos, medirRuido(corrente + 17.3), altos) - 0.5) * ${relevo.toFixed(2)});
  float beira = 1.0 - max(0.0, dot(paraFora, ateOOlho));
  vec3 reflexo = reflect(-ateOOlho, paraFora);
  float luz = dot(paraFora, doSol) * 0.5 + 0.5;
  outgoingLight = mix(${escreverCor(funda)}, ${escreverCor(clara)}, porEmFaixas(luz * luz * 0.85 + beira * beira * 0.3 + (altos - 0.5) * 0.2));
  outgoingLight = mix(outgoingLight, vec3(0.7, 0.85, 1.0), ${molhado.toFixed(2)} * degrau(0.35, 0.8, reflexo.y) * (0.06 + 0.3 * beira));
  float sol = degrau(0.84, 0.92, dot(reflexo, doSol));
  outgoingLight = mix(outgoingLight, vec3(1.0), ${molhado.toFixed(2)} * sol);
  diffuseColor.a = max(${tampa.toFixed(2)}, max(sol, beira));
  ${depois}
  ${contornar(contorno)}`;

// As cores do fogo, do vermelho escuro ao quase branco (as de fogo.js)
const CORES_DO_FOGO = `
  vec3 pintarFogo(float calor) {
    vec3 cor = mix(vec3(0.12, 0.004, 0.0), vec3(0.62, 0.05, 0.002), smoothstep(0.0, 0.3, calor));
    cor = mix(cor, vec3(1.0, 0.24, 0.012), smoothstep(0.28, 0.6, calor));
    return mix(cor, vec3(1.0, 0.7, 0.2), smoothstep(0.62, 1.05, calor));
  }`;

const JEITOS = {
  tinta: { mole: 0.012, transparente: false, pintar: pintarLiquido },
  lama: { mole: 0.006, transparente: false, pintar: (cores) => pintarLiquido({ relevo: 0.9, ondas: 6, molhado: 0.6, ...cores }) },
  // Água: vê-se um pouco através dela, com fiapos de espuma
  agua: {
    mole: 0.014, transparente: true,
    pintar: (cores) => pintarLiquido({
      relevo: 0.5, ondas: 4, tampa: 0.8, ...cores,
      depois: `float fiapos = degrau(0.56, 0.72, altos);
        outgoingLight = mix(outgoingLight, vec3(0.92, 0.99, 1.0), fiapos * 0.85);
        diffuseColor.a = max(diffuseColor.a, fiapos);`,
    }),
  },
  // A mesma água, num jato de 1 metro que é esticado: a espuma corre em riscos compridos
  jorro: {
    mole: 0, transparente: true,
    pintar: (cores) => pintarLiquido({
      relevo: 0.6, ondas: 6, tampa: 0.84, ...cores,
      antes: 'corrente = vec3(lugarNoTiro.xy * 14.0, lugarNoTiro.z * 24.0 - tempoDosTiros * 34.0) + sorte;',
      depois: `float fiapos = degrau(0.52, 0.7, altos);
        outgoingLight = mix(outgoingLight, vec3(0.92, 0.99, 1.0), fiapos * 0.9);
        diffuseColor.a = max(diffuseColor.a, fiapos);`,
    }),
  },
  // Espuma: branca, fofa, com a beirada desmanchando
  espuma: {
    mole: 0, transparente: true,
    pintar: () => `
      float grumos = medirRuido(lugarNoTiro * 11.0 + vec3(0.0, 0.0, tempoDosTiros * 5.0));
      float luz = dot(liso, doSol) * 0.5 + 0.5;
      outgoingLight = mix(vec3(0.16, 0.5, 0.78), vec3(1.0), porEmFaixas(luz * 0.75 + grumos * 0.5 - 0.1));
      diffuseColor.a = 1.0 - degrau(0.62, 0.86, beiraLisa + (grumos - 0.5) * 0.4);`,
  },
  // Pedra em brasa: crosta preta, rachada, com o fogo por dentro. Ela e as chamas são as realistas, da versão 1.1.39 (escolha do dono)
  brasa: {
    mole: 0, transparente: false,
    pintar: () => `
      float crosta = medirRuido(onde * 9.0) * 0.65 + medirRuido(onde * 21.0) * 0.35;
      float rachado = 1.0 - smoothstep(0.02, 0.16, abs(crosta - 0.5));
      float pulso = 0.85 + 0.15 * sin(tempoDosTiros * 9.0 + sorte);
      outgoingLight = mix(vec3(0.035, 0.018, 0.015) + max(0.0, dot(liso, doSol)) * 0.06, pintarFogo((0.45 + rachado * 0.7) * pulso), max(rachado, smoothstep(0.35, 0.8, beiraLisa) * 0.8));`,
  },
  // As chamas em volta dela, lambendo para trás
  chama: {
    mole: 0.02, transparente: true,
    pintar: () => `
      float atras = clamp((0.34 - lugarNoTiro.z) / 1.0, 0.0, 1.0);
      vec3 sobe = vec3(onde.xy * 7.0, onde.z * 4.5 + tempoDosTiros * 9.0);
      float labareda = medirRuido(sobe) * 0.6 + medirRuido(sobe * 2.2) * 0.4;
      float corpo = (1.0 - beiraLisa) * 1.15 + (labareda - 0.5) * 1.7 - atras * 0.55 - (1.0 - smoothstep(0.0, 0.5, atras)) * 0.55; // na frente, só uns fiapos: a pedra aparece
      diffuseColor.a = smoothstep(0.12, 0.45, corpo) * 0.92;
      outgoingLight = pintarFogo(corpo * 0.85 + 0.12);`,
  },
  // Gelo: facetas que espelham, trincas por dentro e a beirada quase branca
  gelo: {
    mole: 0, transparente: true,
    pintar: () => `
      vec3 faceta = normalize(cross(dFdx(pontoDoTiro), dFdy(pontoDoTiro)));
      faceta *= sign(dot(faceta, ateOOlho));
      vec3 reflexo = reflect(-ateOOlho, faceta);
      float beira = 1.0 - dot(faceta, ateOOlho);
      // Cada faceta tem o seu tom; lá dentro, uma trinca ou outra (deslocada para o fundo, como através de um vidro)
      float trinca = 1.0 - degrau(0.0, 0.04, abs(medirRuido(onde * 7.0 - ateOOlho * 0.8) - 0.5));
      outgoingLight = mix(vec3(0.0, 0.07, 0.42), vec3(0.08, 0.5, 0.95), porEmFaixas(dot(faceta, doSol) * 0.55 + 0.45));
      outgoingLight = mix(outgoingLight, vec3(0.75, 0.94, 1.0), max(trinca * 0.4, degrau(0.62, 0.86, beira) * 0.75));
      outgoingLight = mix(outgoingLight, vec3(1.0), degrau(0.6, 0.85, dot(reflexo, doSol)) * 0.9);
      diffuseColor.a = 0.95;`,
  },
  // Neve socada: fofa, com a sombra azul
  neve: {
    mole: 0, transparente: false,
    pintar: () => `
      float grumos = medirRuido(onde * 9.0);
      float luz = dot(liso, doSol) * 0.5 + 0.5 + (grumos - 0.5) * 0.35;
      outgoingLight = mix(vec3(0.2, 0.42, 0.85), vec3(0.96, 0.98, 1.0), porEmFaixas(luz * 1.25 - 0.4));
${contornar(0x1c3a8c)}`,
  },
  // Osso liso, em três faixas de cor
  osso: {
    mole: 0, transparente: false,
    pintar: ({ funda, clara, contorno }) => `
      outgoingLight = mix(${escreverCor(funda)}, ${escreverCor(clara)}, porEmFaixas(dot(liso, doSol) * 0.5 + 0.55));
${contornar(contorno)}`,
  },
  // Luz viva, como a dos bichos do fundo do mar: miolo quase branco, fios que se mexem e um halo macio
  luz: {
    mole: 0, transparente: true,
    pintar: ({ clara, funda }) => `
      float meio = 1.0 - beiraLisa;
      vec3 roda = onde * 6.5 + vec3(sin(tempoDosTiros * 2.0 + sorte), tempoDosTiros * 1.3, 0.0);
      float fios = 1.0 - degrau(0.03, 0.13, abs(medirRuido(roda) - 0.5));
      float miolo = degrau(0.82, 0.95, meio + sin(tempoDosTiros * 8.0 + sorte) * 0.03);
      outgoingLight = mix(${escreverCor(funda)}, ${escreverCor(clara)}, porEmFaixas(meio * 0.8 + fios * 0.5));
      outgoingLight = mix(outgoingLight, vec3(1.0, 1.0, 0.88), miolo);
      diffuseColor.a = clamp(degrau(0.05, 0.3, meio) * 0.62 + meio * 0.2 + fios * 0.45 * smoothstep(0.05, 0.4, meio) + miolo, 0.0, 1.0);`,
  },
};

// As cores da lama: as mesmas nos tiros e na chuva
export const CORES_DA_LAMA = { funda: 0x3a1c08, clara: 0xc07a3c, contorno: 0x1c0c04 };

// jeito: um de JEITOS; cores: { funda, clara, contorno }, só nos líquidos, no osso e na luz
export function criarMaterialDoTiro(jeito, cores = {}) {
  const { mole, transparente, pintar } = JEITOS[jeito];
  const material = new THREE.MeshBasicMaterial({ transparent: transparente, depthWrite: !transparente, toneMapped: false });
  const conta = pintar(cores);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tempoDosTiros = tempoDosTiros;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float sorteDoTiro;' + VARIAVEIS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + NO_VERTICE(mole, jeito === 'jorro'));
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>' + VARIAVEIS + RUIDO + DEGRAU + EM_FAIXAS + CORES_DO_FOGO)
      .replace('#include <opaque_fragment>', COMECO + conta + '\n#include <opaque_fragment>');
    curvarShader(shader);
  };
  material.customProgramCacheKey = () => ['tiro', jeito, cores.funda, cores.clara, cores.contorno].join();
  return material;
}
