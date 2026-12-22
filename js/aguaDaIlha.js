// Mar tropical brilhante em volta das ilhas (versão 1.0.7, pedido do dono; GDD 8.2). Só cenário:
// ninguém entra na água (a beira das ilhas e da passagem segura todo mundo, terreno.js).
// Um plano grande que acompanha o jogador, com um shader pequeno em faixas de desenho (toon):
// - perto da areia: espuma branca que vai e volta, e água rasa verde-água bem clara;
// - mais longe: turquesa e depois o azul do fundo;
// - por cima de tudo: linhas de luz que dançam (como o sol refletido no fundo) e brilhinhos
//   que piscam.
// A costa vem de fora (o arquipélago diz onde cada ilha e a passagem cortam a água), então a
// espuma acompanha a ilha que sobe e a que afunda.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { NIVEL_DO_MAR } from './ilhas.js';

// ===== Valores para ajustar testando =====
const TAMANHO_DO_PLANO = 170; // metros de lado
const DIVISOES_DO_PLANO = 64; // para a curvatura do mundo dobrar a água
const COR_DA_ESPUMA = new THREE.Color(0xffffff);
const COR_DO_RASO = new THREE.Color(0x8ff0e4);
const COR_DO_MEIO = new THREE.Color(0x2fc8ea);
const COR_DO_FUNDO = new THREE.Color(0x1f93e3);
const COR_DA_LUZ = new THREE.Color(0xd8fbff); // linhas de luz e brilhinhos
export const MAR_TROPICAL = { espuma: COR_DA_ESPUMA, raso: COR_DO_RASO, meio: COR_DO_MEIO, fundo: COR_DO_FUNDO, luz: COR_DA_LUZ };
// ========================================

const TAMANHO_DE_UMA_DIVISAO = TAMANHO_DO_PLANO / DIVISOES_DO_PLANO;

// Cria a água. Devolve { malha, atualizar(segundos, posicaoDoJogador), definirCosta(...) }.
export function criarAguaDaIlha() {
  const geometria = new THREE.PlaneGeometry(TAMANHO_DO_PLANO, TAMANHO_DO_PLANO, DIVISOES_DO_PLANO, DIVISOES_DO_PLANO);
  geometria.rotateX(-Math.PI / 2); // deitada
  const uniformes = {
    tempoDaAgua: { value: 0 },
    // Ilhas: (x, z, raio da costa, raio do raso). Costa 0 = embaixo d'água (só o raso aparece).
    ilhaA: { value: new THREE.Vector4(0, 0, 0, 0) },
    ilhaB: { value: new THREE.Vector4(0, 0, 0, 0) },
    ilhaC: { value: new THREE.Vector4(0, 0, 0, 0) }, // a ilhota de bananeiras (versão 1.0.25)
    // Passagem: o segmento do meio (ax, az, bx, bz) e (meia largura da costa, meia largura do raso)
    pontasDaPassagem: { value: new THREE.Vector4(0, 0, 0, 0) },
    larguraDaPassagem: { value: new THREE.Vector2(0, 0) },
    pontasDaPassagemDaIlhota: { value: new THREE.Vector4(0, 0, 0, 0) },
    larguraDaPassagemDaIlhota: { value: new THREE.Vector2(0, 0) },
    // Cutscene de abertura (versão 1.0.27): as ilhas 2 a 4, a final e as passagens entre elas
    // (todas na mesma altura: a mesma costa e o mesmo raso)
    ilhasDaAbertura: { value: [0, 1, 2, 3].map(() => new THREE.Vector2(0, 0)) },
    pontasDasPassagensDaAbertura: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) },
    costaDaAbertura: { value: new THREE.Vector4(0, 0, 0, 0) }, // ilha (costa, raso), passagem (costa, raso)
    // Cópias: o mar vulcânico (versão 1.0.21) mistura estas cores com as dele
    corDaEspuma: { value: COR_DA_ESPUMA.clone() },
    corDoRaso: { value: COR_DO_RASO.clone() },
    corDoMeio: { value: COR_DO_MEIO.clone() },
    corDoFundo: { value: COR_DO_FUNDO.clone() },
    corDaLuz: { value: COR_DA_LUZ.clone() },
  };
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  material.onBeforeCompile = (shader) => {
    curvarShader(shader);
    Object.assign(shader.uniforms, uniformes);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 pontoDaAgua;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\npontoDaAgua = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 pontoDaAgua;
        uniform float tempoDaAgua;
        uniform vec4 ilhaA;
        uniform vec4 ilhaB;
        uniform vec4 ilhaC;
        uniform vec4 pontasDaPassagem;
        uniform vec2 larguraDaPassagem;
        uniform vec4 pontasDaPassagemDaIlhota;
        uniform vec2 larguraDaPassagemDaIlhota;
        uniform vec2 ilhasDaAbertura[ 4 ];
        uniform vec4 pontasDasPassagensDaAbertura[ 4 ];
        uniform vec4 costaDaAbertura;
        uniform vec3 corDaEspuma;
        uniform vec3 corDoRaso;
        uniform vec3 corDoMeio;
        uniform vec3 corDoFundo;
        uniform vec3 corDaLuz;
        // Distância até a costa de uma ilha (negativa = em cima da areia). x: costa, y: raso
        vec2 medirIlha( vec4 ilha ) {
          float distancia = length( pontoDaAgua - ilha.xy );
          return vec2( ilha.z > 0.0 ? distancia - ilha.z : 1000.0, ilha.w > 0.0 ? distancia - ilha.w : 1000.0 );
        }
        vec2 medirPassagem( vec4 pontas, vec2 largura ) {
          vec2 a = pontas.xy;
          vec2 caminho = pontas.zw - a;
          float comprimento = max( dot( caminho, caminho ), 0.0001 );
          float fracao = clamp( dot( pontoDaAgua - a, caminho ) / comprimento, 0.0, 1.0 );
          float distancia = length( pontoDaAgua - a - caminho * fracao );
          return vec2( largura.x > 0.0 ? distancia - largura.x : 1000.0, largura.y > 0.0 ? distancia - largura.y : 1000.0 );
        }
        float sortear( vec2 celula ) { return fract( sin( dot( celula, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 medidaA = medirIlha( ilhaA );
        vec2 medidaB = medirIlha( ilhaB );
        vec2 medidaC = medirIlha( ilhaC );
        vec2 medidaDaPassagem = medirPassagem( pontasDaPassagem, larguraDaPassagem );
        vec2 medidaDaPassagemDaIlhota = medirPassagem( pontasDaPassagemDaIlhota, larguraDaPassagemDaIlhota );
        float costa = min( min( min( medidaA.x, medidaB.x ), medidaC.x ), min( medidaDaPassagem.x, medidaDaPassagemDaIlhota.x ) );
        float raso = min( min( min( medidaA.y, medidaB.y ), medidaC.y ), min( medidaDaPassagem.y, medidaDaPassagemDaIlhota.y ) );
        // Abertura: só calcula quando as ilhas dela estão em cima (raso > 0)
        if ( costaDaAbertura.y > 0.0 ) {
          for ( int i = 0; i < 4; i++ ) {
            vec2 medidaDaIlha = medirIlha( vec4( ilhasDaAbertura[ i ], costaDaAbertura.xy ) );
            vec2 medidaDaFaixa = medirPassagem( pontasDasPassagensDaAbertura[ i ], costaDaAbertura.zw );
            costa = min( costa, min( medidaDaIlha.x, medidaDaFaixa.x ) );
            raso = min( raso, min( medidaDaIlha.y, medidaDaFaixa.y ) );
          }
        }
        float t = tempoDaAgua;
        // Faixas: fundo, meio e raso (a borda delas ondula de leve)
        float ondulacao = 0.35 * sin( pontoDaAgua.x * 0.45 + t * 0.7 ) + 0.35 * sin( pontoDaAgua.y * 0.5 - t * 0.6 );
        float perto = min( costa, raso + 1.5 ) + ondulacao;
        vec3 cor = corDoFundo;
        if ( perto < 9.0 ) cor = corDoMeio;
        if ( perto < 3.2 ) cor = corDoRaso;
        // Linhas de luz que dançam (duas ondas cruzadas; onde as duas quase zeram, acende)
        vec2 p = pontoDaAgua * 0.42;
        float onda1 = sin( p.x * 1.7 + sin( p.y * 1.3 + t * 0.9 ) * 1.6 + t * 0.5 );
        float onda2 = sin( p.y * 1.9 + sin( p.x * 1.1 - t * 0.8 ) * 1.7 - t * 0.4 );
        float rede = min( abs( onda1 ), abs( onda2 ) );
        if ( rede < ( perto < 3.2 ? 0.1 : 0.06 ) ) cor = mix( cor, corDaLuz, perto < 3.2 ? 0.55 : 0.4 );
        // Brilhinhos que piscam (um sorteio por quadradinho de 1,6 m)
        vec2 celula = floor( pontoDaAgua / 1.6 );
        vec2 dentro = fract( pontoDaAgua / 1.6 ) - 0.5;
        float sorte = sortear( celula );
        float piscada = sin( t * ( 2.0 + sorte * 3.0 ) + sorte * 40.0 );
        if ( sorte > 0.82 && piscada > 0.85 && abs( dentro.x ) + abs( dentro.y ) < 0.09 + 0.06 * piscada ) cor = corDaLuz;
        // Espuma na areia: uma faixa grossa que vai e volta e uma fina mais afastada
        float vaiEVolta = 0.25 + 0.25 * sin( t * 1.5 );
        if ( costa < 0.35 + vaiEVolta ) cor = corDaEspuma;
        float faixaFina = costa - ( 1.1 + 0.4 * sin( t * 1.5 - 1.2 ) );
        if ( faixaFina > 0.0 && faixaFina < 0.22 && sin( atan( pontoDaAgua.y, pontoDaAgua.x ) * 23.0 + pontoDaAgua.x ) > -0.4 ) cor = mix( cor, corDaEspuma, 0.85 );
        diffuseColor.rgb = cor;`
      );
  };
  material.customProgramCacheKey = () => 'aguaTropical';
  const malha = new THREE.Mesh(geometria, material);
  malha.position.y = NIVEL_DO_MAR;
  malha.name = 'aguaDaIlha';
  malha.frustumCulled = false; // a curvatura mexe nos vértices: a caixa original não vale

  return {
    malha,
    // A água anda com o jogador, mas em passos de uma divisão (a curvatura não "treme")
    atualizar(segundos, posicaoDoJogador) {
      uniformes.tempoDaAgua.value = (uniformes.tempoDaAgua.value + segundos) % 1000;
      malha.position.x = Math.round(posicaoDoJogador.x / TAMANHO_DE_UMA_DIVISAO) * TAMANHO_DE_UMA_DIVISAO;
      malha.position.z = Math.round(posicaoDoJogador.z / TAMANHO_DE_UMA_DIVISAO) * TAMANHO_DE_UMA_DIVISAO;
    },
    // Costa de cada ilha (índice 0 ou 1; 2 = a ilhota) e da passagem (raios em metros; 0 = sem
    // costa). ehDaIlhota: a passagem curta até a ilhota (versão 1.0.25).
    definirCostaDaIlha(indice, x, z, raioDaCosta, raioDoRaso) {
      const ilha = [uniformes.ilhaA, uniformes.ilhaB, uniformes.ilhaC][indice];
      ilha.value.set(x, z, raioDaCosta, raioDoRaso);
    },
    // Abertura (versão 1.0.27): onde ficam as 4 ilhas ({ x, z }) e as 4 passagens ({ ax, az, bx, bz })
    // e a costa e o raso de todas (0 no raso = escondidas: o mar nem calcula)
    definirLugaresDaAbertura(ilhas, passagens) {
      ilhas.forEach((ilha, i) => uniformes.ilhasDaAbertura.value[i].set(ilha.x, ilha.z));
      passagens.forEach((faixa, i) => uniformes.pontasDasPassagensDaAbertura.value[i].set(faixa.ax, faixa.az, faixa.bx, faixa.bz));
    },
    definirCostaDaAbertura(costaDaIlha, rasoDaIlha, costaDaPassagem, rasoDaPassagem) {
      uniformes.costaDaAbertura.value.set(costaDaIlha, rasoDaIlha, costaDaPassagem, rasoDaPassagem);
    },
    definirCostaDaPassagem(ax, az, bx, bz, larguraDaCosta, larguraDoRaso, ehDaIlhota = false) {
      (ehDaIlhota ? uniformes.pontasDaPassagemDaIlhota : uniformes.pontasDaPassagem).value.set(ax, az, bx, bz);
      (ehDaIlhota ? uniformes.larguraDaPassagemDaIlhota : uniformes.larguraDaPassagem).value.set(larguraDaCosta, larguraDoRaso);
    },
    // Versão 1.0.21: mistura o mar tropical com outro ({ espuma, raso, meio, fundo, luz }, em
    // THREE.Color); fracao 0 = tropical, 1 = o outro
    // Versão 1.0.36: base é outro mar para começar no lugar do tropical ({ espuma, raso, ... })
    misturarCores(outroMar, fracao, base = MAR_TROPICAL) {
      uniformes.corDaEspuma.value.copy(base.espuma).lerp(outroMar.espuma, fracao);
      uniformes.corDoRaso.value.copy(base.raso).lerp(outroMar.raso, fracao);
      uniformes.corDoMeio.value.copy(base.meio).lerp(outroMar.meio, fracao);
      uniformes.corDoFundo.value.copy(base.fundo).lerp(outroMar.fundo, fracao);
      uniformes.corDaLuz.value.copy(base.luz).lerp(outroMar.luz, fracao);
    },
  };
}
