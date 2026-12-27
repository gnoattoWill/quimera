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
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { ILHAS_DA_FILA } from './progressoDasIlhas.js';

// ===== Valores para ajustar testando =====
const TAMANHO_DO_PLANO = 170; // metros de lado
const DIVISOES_DO_PLANO = 64; // para a curvatura do mundo dobrar a água
const COR_DA_ESPUMA = new THREE.Color(0xffffff);
const COR_DO_RASO = new THREE.Color(0x8ff0e4);
const COR_DO_MEIO = new THREE.Color(0x2fc8ea);
const COR_DO_FUNDO = new THREE.Color(0x1f93e3);
const COR_DA_LUZ = new THREE.Color(0xd8fbff); // linhas de luz e brilhinhos
const TOM_DO_XADREZ = 0.93; // um bloco sim e outro não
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
        varying vec2 pontoDaAgua;
        uniform float tempoDaAgua;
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
        float sortear( vec2 celula ) { return fract( sin( dot( celula, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float t = tempoDaAgua;
        // O bloco d'água deste ponto: a cor sai do meio dele. Uma linha torta parada deixa as faixas irregulares
        vec2 bloco = floor( pontoDaAgua / ${TAMANHO_DO_BLOCO.toFixed(1)} + 0.5 );
        vec2 meioDoBloco = bloco * ${TAMANHO_DO_BLOCO.toFixed(1)};
        vec2 doBloco = medirMar( meioDoBloco );
        float perto = min( doBloco.x, doBloco.y + 1.5 ) + 0.9 * sin( meioDoBloco.x * 0.45 ) * sin( meioDoBloco.y * 0.5 );
        // A espuma segue a costa de verdade; longe dela, nem calcula
        float costa = doBloco.x < 6.0 ? medirMar( pontoDaAgua ).x : doBloco.x;
        // Faixas: fundo, meio e raso
        vec3 cor = corDoFundo;
        if ( perto < 9.0 ) cor = corDoMeio;
        if ( perto < 3.2 ) cor = corDoRaso;
        // Xadrez: some ao longe, onde os blocos ficam menores que um ponto da tela
        vec2 pontoDaTela = fwidth( pontoDaAgua );
        float nitidez = 1.0 - smoothstep( 0.25, 0.9, max( pontoDaTela.x, pontoDaTela.y ) );
        if ( mod( bloco.x + bloco.y, 2.0 ) > 0.5 ) cor *= mix( 1.0, ${TOM_DO_XADREZ.toFixed(2)}, nitidez );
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
