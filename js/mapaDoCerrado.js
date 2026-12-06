// Mapa do Cerrado (etapa 18, GDD 13.1.1): uma ilha de 64 x 64 m num quadriculado de
// quadradinhos de 1 m. Cada quadradinho é um bloco de construção (chão, plataforma, parede,
// rampa ou caverna), lido do desenho em texto (gradePadraoDoCerrado.js, ou a cópia feita no
// editor de mapa). Em volta, água escura: todo mapa de missão é uma ilha.
// Por enquanto os pontos de jogo (início, seriemas, coleta, Capelobo) ficam em lugares fixos
// (PONTOS_DO_CERRADO); se o desenho puser uma parede em cima de um deles, ele vai para o
// quadradinho livre mais perto.
// Modelos segundo o MODELAGEM.md: toon de 2 tons, contorno preto e geometria reta e simples.
import * as THREE from 'three';
import { criarGeometriaDoContorno } from './geometriaFacetada.js';
import { OPCOES_DOS_MAPAS, criarCenaDoMapa, criarChao, adicionarAguaEmVolta } from './cenario.js';
import { obterMaterial, obterMaterialDoContorno } from './personagem.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { criarMobsDoMapa } from './mobs.js';
import { criarCapelobo } from './chefes.js';
import { criarPontosDeColeta } from './materiais.js';
import { definirTerreno, estaNaCaverna } from './terreno.js';
import { montarGrade, acharQuadradinho, TIPOS_DE_BLOCO } from './gradeDoMapa.js';
import { criarMalhasDaGrade } from './malhaDaGrade.js';
import { GRADE_PADRAO_DO_CERRADO } from './gradePadraoDoCerrado.js';
import { lerLinhasDoMapa } from './mapasEditados.js';

export const ID_DO_MAPA_DO_CERRADO = 'cerrado';
const TAMANHO_DO_MAPA = GRADE_PADRAO_DO_CERRADO.length; // 64 quadradinhos de 1 m
const LIMITE_DO_MAPA = TAMANHO_DO_MAPA / 2 - 0.4; // a beira da ilha
const COR_DO_CEU = 0x4a2416; // fuligem alaranjada
const INICIO_DA_NEBLINA = 16;
const FIM_DA_NEBLINA = 40;
const ESPESSURA_DO_CONTORNO_DO_CENARIO = 0.04;
const QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR = 2;
const DISTANCIA_MAXIMA_PARA_ACHAR_LUGAR = 12; // quadradinhos
// Dentro da caverna: o teto fica quase invisível e a luz diminui
const OPACIDADE_DO_TETO_POR_DENTRO = 0.12;
const LUZ_DENTRO_DA_CAVERNA = 0.55;
const RAPIDEZ_DO_TETO = 6;

const CORES = {
  chaoClaro: 0x86583a, chaoEscuro: 0x7c5034, // quadriculado de 1 m, bem suave
  ladoDaParede: 0x6e5a52, topoDaParede: 0xa08e7e, // pedra de ferro oxidado, topo mais claro
  ladoDaPlataforma: 0x7a5444,
  topoDaPlataforma: [0x8a7a3a, 0x9a8a46, 0xaa9a52], // capim seco, mais claro quanto mais alto
  topoDaRampa: 0xb08a58, ladoDaRampa: 0x8a6440,
  teto: 0x6e5a52,
};

// Pontos de jogo (coordenadas do mundo, em metros). O editor mostra onde ficam.
export const PONTOS_DO_CERRADO = {
  inicio: { x: -24, z: 27 },
  capelobo: { x: 14, z: -25 },
  seriemas: [[8, 27], [27, 22], [-12, 4], [28.5, 10], [-27, -4], [-10, -10], [-5, -12], [10, -8]],
  coleta: [
    ['sucata', -28, 28], ['sucata', -20, 12], ['sucata', 13, 10], ['sucata', 30, 12], ['sucata', 28, 28],
    ['ervaMedicinal', -30, -4], ['ervaMedicinal', -12, -28], ['ervaMedicinal', -12, -5],
    ['fungoDeArvore', -30, -30], ['fungoDeArvore', -4, -13], ['fungoDeArvore', 4, -5], ['fungoDeArvore', -11, 29],
  ],
};

// Linhas do desenho que valem agora (a cópia do editor, se houver)
export function lerLinhasDoCerrado() {
  return lerLinhasDoMapa(ID_DO_MAPA_DO_CERRADO, GRADE_PADRAO_DO_CERRADO);
}

// Se (x, z) cair numa parede ou rampa, devolve o centro do quadradinho livre mais perto
function acharLugarLivre(grade, x, z) {
  const ehLivre = (indice) => indice >= 0 && (grade.tipos[indice] === TIPOS_DE_BLOCO.chao || grade.tipos[indice] === TIPOS_DE_BLOCO.caverna);
  if (ehLivre(acharQuadradinho(grade, x, z))) return [x, z];
  for (let raio = 1; raio <= DISTANCIA_MAXIMA_PARA_ACHAR_LUGAR; raio++) {
    for (let passoZ = -raio; passoZ <= raio; passoZ++) {
      for (let passoX = -raio; passoX <= raio; passoX++) {
        if (Math.max(Math.abs(passoX), Math.abs(passoZ)) !== raio) continue; // só a borda do anel
        if (ehLivre(acharQuadradinho(grade, x + passoX, z + passoZ))) return [Math.floor(x + passoX) + 0.5, Math.floor(z + passoZ) + 0.5];
      }
    }
  }
  return [x, z];
}

// Devolve o mapa no formato que a tela de missão usa (ver telaDeMissao.js)
export function criarMapaDoCerrado() {
  const grade = montarGrade(lerLinhasDoCerrado());
  const cena = criarCenaDoMapa({
    corDoCeu: COR_DO_CEU, inicioDaNeblina: INICIO_DA_NEBLINA, fimDaNeblina: FIM_DA_NEBLINA,
    corDaLuzAmbiente: 0x8a5a4a, corDoSol: 0xffa870,
  });
  const luzes = cena.children.filter((filho) => filho.isLight);
  const intensidadesNormais = luzes.map((luz) => luz.intensity);
  cena.add(criarChao(TAMANHO_DO_MAPA, 1, CORES.chaoClaro, CORES.chaoEscuro));
  adicionarAguaEmVolta(cena, TAMANHO_DO_MAPA, CORES.chaoEscuro); // é uma ilha: sem paredes em volta

  // ----- Blocos da grade: uma malha (e um contorno) por cor -----
  const { geometriasPorCor, geometriaDoTeto } = criarMalhasDaGrade(grade, CORES);
  const materialDoContorno = obterMaterialDoContorno(OPCOES_DOS_MAPAS);
  for (const [cor, geometria] of geometriasPorCor) {
    cena.add(new THREE.Mesh(geometria, obterMaterial(cor, OPCOES_DOS_MAPAS)));
    cena.add(new THREE.Mesh(criarGeometriaDoContorno(geometria, ESPESSURA_DO_CONTORNO_DO_CENARIO), materialDoContorno));
  }

  // ----- Teto das cavernas: material próprio, fica quase transparente com o jogador embaixo -----
  const materialDoTeto = aplicarCurvaturaDoMundo(obterMaterial(CORES.teto, OPCOES_DOS_MAPAS).clone());
  materialDoTeto.transparent = true;
  let teto = null;
  let contornoDoTeto = null;
  if (geometriaDoTeto) {
    teto = new THREE.Mesh(geometriaDoTeto, materialDoTeto);
    contornoDoTeto = new THREE.Mesh(criarGeometriaDoContorno(geometriaDoTeto, ESPESSURA_DO_CONTORNO_DO_CENARIO), materialDoContorno);
    cena.add(teto, contornoDoTeto);
  }
  let opacidadeDoTeto = 1;

  // O terreno já vale (para colocar mobs e pontos de coleta na altura certa)
  definirTerreno(grade);

  const obstaculos = [];
  const [inicioX, inicioZ] = acharLugarLivre(grade, PONTOS_DO_CERRADO.inicio.x, PONTOS_DO_CERRADO.inicio.z);
  const mobsDoMapa = criarMobsDoMapa(cena, PONTOS_DO_CERRADO.seriemas.map(([x, z]) => acharLugarLivre(grade, x, z)),
    OPCOES_DOS_MAPAS, QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR);
  const pontosDeColeta = criarPontosDeColeta(cena, obstaculos,
    PONTOS_DO_CERRADO.coleta.map(([tipo, x, z]) => [tipo, ...acharLugarLivre(grade, x, z)]), OPCOES_DOS_MAPAS);
  const [capeloboX, capeloboZ] = acharLugarLivre(grade, PONTOS_DO_CERRADO.capelobo.x, PONTOS_DO_CERRADO.capelobo.z);
  const chefe = criarCapelobo(cena, capeloboX, capeloboZ, OPCOES_DOS_MAPAS);

  // Transparência do teto e luz (opacidade 1 = fora da caverna)
  function aplicarTeto(opacidade) {
    opacidadeDoTeto = opacidade;
    materialDoTeto.opacity = opacidade;
    materialDoTeto.depthWrite = opacidade > 0.95;
    if (teto) {
      contornoDoTeto.visible = opacidade > 0.95;
      teto.renderOrder = opacidade < 1 ? 1 : 0;
    }
    const escuridao = (1 - opacidade) / (1 - OPACIDADE_DO_TETO_POR_DENTRO);
    const fatorDaLuz = 1 - (1 - LUZ_DENTRO_DA_CAVERNA) * escuridao;
    luzes.forEach((luz, i) => { luz.intensity = intensidadesNormais[i] * fatorDaLuz; });
  }

  return {
    cena,
    obstaculos,
    terreno: grade,
    limite: LIMITE_DO_MAPA,
    posicaoInicial: { x: inicioX, z: inicioZ },
    anguloInicial: Math.PI, // olhando para o norte (para cima na tela)
    inicioDaNeblina: INICIO_DA_NEBLINA,
    fimDaNeblina: FIM_DA_NEBLINA,
    bonecos: [],
    armadilhas: [],
    mobsDoMapa,
    pontosDeColeta,
    chefe,
    // Toda vez que o jogador entra: Capelobo de pé, seriemas de volta, teto das cavernas inteiro
    reiniciar() {
      mobsDoMapa.reiniciar();
      chefe.reiniciar();
      aplicarTeto(1);
    },
    // A cada quadro: debaixo da terra, o teto fica quase invisível e a luz diminui
    atualizarCenario(posicaoDoJogador, segundosDoQuadro) {
      const opacidadeDesejada = estaNaCaverna(posicaoDoJogador.x, posicaoDoJogador.z) ? OPACIDADE_DO_TETO_POR_DENTRO : 1;
      if (Math.abs(opacidadeDoTeto - opacidadeDesejada) < 0.002) {
        if (opacidadeDoTeto !== opacidadeDesejada) aplicarTeto(opacidadeDesejada);
        return;
      }
      aplicarTeto(opacidadeDoTeto + (opacidadeDesejada - opacidadeDoTeto) * (1 - Math.exp(-RAPIDEZ_DO_TETO * segundosDoQuadro)));
    },
  };
}
