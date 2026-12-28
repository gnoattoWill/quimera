// Mar tropical brilhante em volta das ilhas (versão 1.0.7, pedido do dono; GDD 8.2). Só cenário:
// ninguém entra na água (a beira das ilhas e das pontes segura todo mundo, terreno.js).
// Um plano grande que acompanha o jogador, com um shader pequeno em faixas de desenho (toon):
// - versão 1.1.12 (pedido do dono): o mar é feito dos mesmos blocos de 2 m das ilhas, num xadrez suave, e o raso e o fundo mudam de
//   bloco em bloco;
// - perto da areia: espuma branca que vai e volta, e água rasa verde-água bem clara;
// - mais longe: turquesa e depois o azul do fundo;
// - por cima de tudo: linhas de luz que dançam (como o sol refletido no fundo) e brilhinhos
//   que piscam.
// A costa vem de fora (o arquipélago diz onde cada ilha e cada ponte cortam a água), então a
// espuma acompanha a ilha que sobe e a que afunda.
import * as THREE from 'three';
import { curvarShader } from './curvatura.js';
import { NIVEL_DO_MAR, RAIO_DA_ILHA } from './ilhas.js';
import { METROS_DO_MAPA_DA_COSTA } from './mapaDaCosta.js';
import { obterRuido, DEGRAU } from './texturaDeRuido.js';
import { ILHAS_DA_FILA } from './progressoDasIlhas.js';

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
  const SEM_MAPA = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  SEM_MAPA.needsUpdate = true;
  const uniformes = {
    // Ilhas de blocos (versão 1.1.8): a forma da costa vem num mapa de distâncias (mapaDaCosta.js). x, y, z: a ilha
    // A, B ou C usa o dela (1) ou é redonda (0)
    mapaA: { value: SEM_MAPA },
    mapaB: { value: SEM_MAPA },
    mapaC: { value: SEM_MAPA },
    mapaDaAbertura: { value: SEM_MAPA }, // o mesmo para as 3 primeiras ilhas dela...
    mapaDaFinalDaAbertura: { value: SEM_MAPA }, // ...e o da macaquinha
    mapaDaPonteDaAbertura: { value: SEM_MAPA }, // e para as 4 pontes
    usamMapa: { value: new THREE.Vector3(0, 0, 0) },
    tempoDaAgua: { value: 0 },
    ruido: { value: obterRuido() },
    // Ilhas: (x, z, raio da costa, raio do raso). Costa 0 = embaixo d'água (só o raso aparece).
    ilhaA: { value: new THREE.Vector4(0, 0, 0, 0) },
    ilhaB: { value: new THREE.Vector4(0, 0, 0, 0) },
    ilhaC: { value: new THREE.Vector4(0, 0, 0, 0) }, // são 3 lugares desde a versão 1.0.49
    // Pontes: como as ilhas, sempre com mapa
    mapaDaPonteA: { value: SEM_MAPA },
    mapaDaPonteB: { value: SEM_MAPA },
    ponteA: { value: new THREE.Vector4(0, 0, 0, 0) },
    ponteB: { value: new THREE.Vector4(0, 0, 0, 0) },
    // Cutscene de abertura (versão 1.0.27): as ilhas 2 a 4, a final e as pontes entre elas
    // (todas na mesma altura: a mesma costa e o mesmo raso)
    ilhasDaAbertura: { value: [0, 1, 2, 3].map(() => new THREE.Vector2(0, 0)) },
    pontesDaAbertura: { value: [0, 1, 2, 3].map(() => new THREE.Vector2(0, 0)) },
    costaDaAbertura: { value: new THREE.Vector2(0, 0) }, // costa e raso
    // A fila do hub (versão 1.1.29): ilhas iguais, à mesma distância. x do meio da 1ª, metros entre elas, costa e raso
    fila: { value: new THREE.Vector4(0, 1, 0, 0) },
    ponteDaFila: { value: new THREE.Vector3(0, 0, 0) }, // x e z a partir da ilha dela, e quantas há
    mapaDaFila: { value: SEM_MAPA },
    mapaDaPonteDaFila: { value: SEM_MAPA },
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
        ${DEGRAU}
        varying vec2 pontoDaAgua;
        uniform float tempoDaAgua;
        uniform sampler2D ruido;
        uniform sampler2D mapaA;
        uniform sampler2D mapaB;
        uniform sampler2D mapaC;
        uniform sampler2D mapaDaAbertura;
        uniform sampler2D mapaDaFinalDaAbertura;
        uniform vec3 usamMapa;
        uniform vec4 ilhaA;
        uniform vec4 ilhaB;
        uniform vec4 ilhaC;
        uniform sampler2D mapaDaPonteDaAbertura;
        uniform sampler2D mapaDaPonteA;
        uniform sampler2D mapaDaPonteB;
        uniform vec4 ponteA;
        uniform vec4 ponteB;
        uniform vec2 ilhasDaAbertura[ 4 ];
        uniform vec2 pontesDaAbertura[ 4 ];
        uniform vec2 costaDaAbertura;
        uniform vec4 fila;
        uniform vec3 ponteDaFila;
        uniform sampler2D mapaDaFila;
        uniform sampler2D mapaDaPonteDaFila;
        uniform vec3 corDaEspuma;
        uniform vec3 corDoRaso;
        uniform vec3 corDoMeio;
        uniform vec3 corDoFundo;
        uniform vec3 corDaLuz;
        // Distância até a costa de uma ilha (negativa = em cima da areia). x: costa, y: raso
        vec2 medirIlha( vec2 ponto, vec4 ilha, sampler2D mapa, float usaMapa ) {
          if ( ilha.z <= 0.0 && ilha.w <= 0.0 ) return vec2( 1000.0 ); // está no fundo
          vec2 doMeio = ponto - ilha.xy;
          vec2 lugar = doMeio / ${METROS_DO_MAPA_DA_COSTA.toFixed(1)} + 0.5;
          vec2 noMapa = clamp( lugar, 0.01, 0.99 );
          float pelaForma = texture2D( mapa, noMapa ).r + length( lugar - noMapa ) * ${METROS_DO_MAPA_DA_COSTA.toFixed(1)} + ${RAIO_DA_ILHA.toFixed(1)};
          float distancia = mix( length( doMeio ), pelaForma, usaMapa );
          return vec2( ilha.z > 0.0 ? distancia - ilha.z : 1000.0, ilha.w > 0.0 ? distancia - ilha.w : 1000.0 );
        }
        // Metros até a costa (x) e até o raso (y) mais perto
        vec2 medirMar( vec2 ponto ) {
          vec2 medidaA = medirIlha( ponto, ilhaA, mapaA, usamMapa.x );
          vec2 medidaB = medirIlha( ponto, ilhaB, mapaB, usamMapa.y );
          vec2 medidaC = medirIlha( ponto, ilhaC, mapaC, usamMapa.z );
          vec2 medidaDaPonteA = medirIlha( ponto, ponteA, mapaDaPonteA, 1.0 );
          vec2 medidaDaPonteB = medirIlha( ponto, ponteB, mapaDaPonteB, 1.0 );
          float costa = min( min( min( medidaA.x, medidaB.x ), medidaC.x ), min( medidaDaPonteA.x, medidaDaPonteB.x ) );
          float raso = min( min( min( medidaA.y, medidaB.y ), medidaC.y ), min( medidaDaPonteA.y, medidaDaPonteB.y ) );
          // Abertura: só calcula quando as ilhas dela estão em cima (raso > 0)
          if ( costaDaAbertura.y > 0.0 ) {
            for ( int i = 0; i < 4; i++ ) {
              vec4 ilhaDaFila = vec4( ilhasDaAbertura[ i ], costaDaAbertura );
              vec2 medidaDaIlha = i < 3 ? medirIlha( ponto, ilhaDaFila, mapaDaAbertura, 1.0 ) : medirIlha( ponto, ilhaDaFila, mapaDaFinalDaAbertura, 1.0 );
              vec2 medidaDaPonte = medirIlha( ponto, vec4( pontesDaAbertura[ i ], costaDaAbertura ), mapaDaPonteDaAbertura, 1.0 );
              costa = min( costa, min( medidaDaIlha.x, medidaDaPonte.x ) );
              raso = min( raso, min( medidaDaIlha.y, medidaDaPonte.y ) );
            }
          }
          // Fila do hub: só mede a ilha e a ponte mais perto
          if ( fila.w > 0.0 ) {
            float qual = clamp( floor( ( ponto.x - fila.x ) / fila.y + 0.5 ), 0.0, ${(ILHAS_DA_FILA.length - 1).toFixed(1)} );
            float qualPonte = clamp( floor( ( ponto.x - fila.x - ponteDaFila.x ) / fila.y + 0.5 ), 0.0, ponteDaFila.z - 1.0 );
            vec2 daIlha = medirIlha( ponto, vec4( fila.x + qual * fila.y, 0.0, fila.zw ), mapaDaFila, 1.0 );
            vec2 daPonte = medirIlha( ponto, vec4( fila.x + ponteDaFila.x + qualPonte * fila.y, ponteDaFila.y, fila.zw ), mapaDaPonteDaFila, 1.0 );
            costa = min( costa, min( daIlha.x, daPonte.x ) );
            raso = min( raso, min( daIlha.y, daPonte.y ) );
          }
          return vec2( costa, raso );
        }
`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float t = tempoDaAgua;
        vec2 medida = medirMar( pontoDaAgua );
        float costa = medida.x;
        // Ondas: três camadas da mesma textura, andando para lados diferentes. gb: para onde a água se inclina
        vec3 grande = texture2D( ruido, pontoDaAgua * 0.021 + vec2( t * 0.006, t * 0.009 ) ).rgb;
        vec3 media = texture2D( ruido, pontoDaAgua * 0.067 + vec2( -t * 0.017, t * 0.012 ) ).rgb;
        vec3 pequena = texture2D( ruido, pontoDaAgua * 0.19 + vec2( t * 0.031, -t * 0.024 ) ).rgb;
        vec2 inclina = ( grande.gb - 0.5 ) * 0.5 + ( media.gb - 0.5 ) * 0.75 + ( pequena.gb - 0.5 ) * 0.55 * REALISMO;
        vec3 normalDaAgua = normalize( vec3( inclina.x, 1.0, inclina.y ) );
        vec3 olho = normalize( cameraPosition - vec3( pontoDaAgua.x, 0.0, pontoDaAgua.y ) );
        // Faixas de fundura, com a beira torta: nítidas no desenho, um degradê no realista
        float perto = min( costa, medida.y + 1.5 ) + ( grande.r - 0.5 ) * 5.0;
        vec3 cor = mix( corDoRaso, corDoMeio, degrau( 0.6, 5.0, perto ) );
        cor = mix( cor, corDoFundo, degrau( 4.5, 13.0, perto ) );
        // A onda de frente para a luz clareia, a de costas escurece
        float luz = dot( normalDaAgua.xz, vec2( -0.75, 0.55 ) ) * 1.1 + ( media.r - 0.5 ) * 0.3;
        float luzEmFaixas = ( degrau( 0.02, 0.2, luz ) + degrau( -0.2, -0.02, luz ) - 1.0 ) * 0.09;
        cor *= mix( 1.0, 0.94, REALISMO ) + mix( luzEmFaixas, luz, REALISMO * REALISMO );
        // A luz do sol dança em linhas na areia do fundo
        float raso = 1.0 - smoothstep( 0.5, 6.0, perto );
        float danca = abs( texture2D( ruido, pontoDaAgua * 0.1 + inclina * 0.12 + vec2( t * 0.013, 0.0 ) ).r - texture2D( ruido, pontoDaAgua * 0.1 + 0.37 - vec2( 0.0, t * 0.015 ) ).r );
        float linha = 1.0 - degrau( 0.0, 0.05, danca );
        cor = mix( cor, corDaLuz, linha * ( 1.0 - REALISMO ) * ( 0.22 + 0.33 * raso ) );
        cor += corDaLuz * linha * REALISMO * ( 0.05 + 0.3 * raso );
        // O céu refletido, mais forte olhando de lado, e o sol faiscando
        float espelho = pow( 1.0 - max( 0.0, dot( normalDaAgua, olho ) ), 4.0 );
        cor = mix( cor, corDaLuz, min( 0.42, espelho * 0.5 ) * REALISMO );
        vec3 reflexo = reflect( -olho, normalDaAgua );
        float faisca = degrau( 0.965, 1.0, dot( reflexo, normalize( vec3( -0.5, 0.62, -0.6 ) ) ) );
        cor = mix( cor, corDaLuz, faisca * mix( 0.6, 0.0, REALISMO ) );
        cor += corDaLuz * faisca * 0.6 * REALISMO;
        // Espuma na areia: ondas que chegam à praia; no realista elas se desmancham em renda
        if ( costa < 4.0 ) {
          float renda = pequena.r * 0.5 + texture2D( ruido, pontoDaAgua * 0.43 - vec2( t * 0.02 ) ).r * 0.5;
          renda = mix( media.r, renda, 0.25 + 0.75 * REALISMO );
          float vai = t * 0.22 + ( grande.r - 0.5 ) * 1.6;
          float espuma = 1.0 - degrau( 0.1, 0.5, costa + ( renda - 0.5 ) * 1.4 - 0.18 * sin( t * 1.4 ) );
          for ( float i = 0.0; i < 2.0; i++ ) {
            float chegada = fract( vai + i * 0.5 );
            float daOnda = costa - 2.9 * ( 1.0 - chegada ); // de longe para a areia; atrás dela fica o rastro
            float largura = mix( 0.12 + 0.3 * chegada, 0.25 + 0.9 * chegada, REALISMO );
            float crista = degrau( -0.12, 0.0, daOnda ) * ( 1.0 - degrau( 0.0, largura * mix( 2.0, 1.0, REALISMO ), daOnda ) );
            float furos = degrau( 0.62 - 0.3 * crista, 0.78 - 0.3 * crista, renda + mix( 0.06, 0.1, REALISMO ) );
            espuma = max( espuma, crista * furos * smoothstep( 0.0, 0.35, chegada ) );
          }
          cor = mix( cor, corDaEspuma, clamp( espuma, 0.0, 1.0 ) * 0.94 );
        }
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
    // Costa de cada ilha (índice 0 a 2) e de cada ponte (0 ou 1). Raios em metros; 0 = sem costa
    // mapaDaCosta: o da ilha de blocos; sem ele, a costa é redonda
    definirCostaDaIlha(indice, x, z, raioDaCosta, raioDoRaso, mapaDaCosta = null) {
      [uniformes.mapaA, uniformes.mapaB, uniformes.mapaC][indice].value = mapaDaCosta || SEM_MAPA;
      uniformes.usamMapa.value.setComponent(indice, mapaDaCosta ? 1 : 0);
      const ilha = [uniformes.ilhaA, uniformes.ilhaB, uniformes.ilhaC][indice];
      ilha.value.set(x, z, raioDaCosta, raioDoRaso);
    },
    // Abertura (versão 1.0.27): onde ficam as 4 ilhas ({ x, z }) e as 4 pontes ({ x, z })
    // e a costa e o raso de todas (0 no raso = escondidas: o mar nem calcula)
    definirLugaresDaAbertura(ilhas, pontes, mapaDaCosta, mapaDaFinal, mapaDaPonte) {
      uniformes.mapaDaFinalDaAbertura.value = mapaDaFinal;
      uniformes.mapaDaPonteDaAbertura.value = mapaDaPonte;
      uniformes.mapaDaAbertura.value = mapaDaCosta;
      ilhas.forEach((ilha, i) => uniformes.ilhasDaAbertura.value[i].set(ilha.x, ilha.z));
      pontes.forEach((ponte, i) => uniformes.pontesDaAbertura.value[i].set(ponte.x, ponte.z));
    },
    definirCostaDaAbertura(raioDaCosta, raioDoRaso) {
      uniformes.costaDaAbertura.value.set(raioDaCosta, raioDoRaso);
    },
    // A fila do hub (filaDeIlhas.js)
    definirFila(x, metrosEntreElas, meioDaPonte, mapaDaIlha, mapaDaPonte) {
      uniformes.fila.value.set(x, metrosEntreElas, 0, 0);
      uniformes.ponteDaFila.value.set(meioDaPonte.x, meioDaPonte.z, 1);
      uniformes.mapaDaFila.value = mapaDaIlha;
      uniformes.mapaDaPonteDaFila.value = mapaDaPonte;
    },
    definirCostaDaFila(raioDaCosta, raioDoRaso, pontes) {
      uniformes.fila.value.z = raioDaCosta;
      uniformes.fila.value.w = raioDoRaso;
      uniformes.ponteDaFila.value.z = pontes;
    },
    definirCostaDaPonte(indice, x, z, raioDaCosta, raioDoRaso, mapaDaCosta) {
      uniformes[indice === 1 ? 'mapaDaPonteB' : 'mapaDaPonteA'].value = mapaDaCosta || SEM_MAPA;
      uniformes[indice === 1 ? 'ponteB' : 'ponteA'].value.set(x, z, raioDaCosta, raioDoRaso);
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
