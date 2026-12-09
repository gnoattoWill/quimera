// Mapa feito de grade (etapas 18 e 19, GDD 13.1.1 e 13.1.2): uma ilha num quadriculado de
// quadradinhos de 1 m. Cada quadradinho do andar 0 é um bloco de construção (chão, plataforma de
// 1 a 9 m, rampa, caverna, água rasa ou água funda), lido do desenho em texto (o original do
// mapa ou a cópia feita no editor de mapa); os andares de cima têm blocos que flutuam (pontes,
// plataformas no ar). Em volta, água escura: todo mapa de missão é uma ilha.
// Cada topo pode ter uma textura (capim, pedra... texturasDoMapa.js), pintada no editor.
// Os pontos de jogo (início, seriemas, Capelobo e coleta) também vêm do desenho, cada um no seu
// andar; no andar 0, se um cair numa rampa ou na água funda, ele vai para o quadradinho livre
// mais perto. Usado pelo Cerrado (mapaDoCerrado.js) e pelo Treino vertical (mapaTreinoVertical.js).
// Modelos segundo o MODELAGEM.md: toon de 2 tons, contorno preto e geometria reta e simples.
import * as THREE from 'three';
import { criarGeometriaDoContorno } from './geometriaFacetada.js';
import { OPCOES_DOS_MAPAS, criarCenaDoMapa, adicionarAguaEmVolta, COR_DA_AGUA_FUNDA } from './cenario.js';
import { obterMaterial, obterMaterialDoContorno } from './personagem.js';
import { criarMobsDoMapa } from './mobs.js';
import { criarCapelobo } from './chefes.js';
import { criarPontosDeColeta } from './materiais.js';
import { definirTerreno, estaNaCaverna, obterAlturaNoAndar } from './terreno.js';
import { montarMapaComAndares, acharQuadradinho, TIPOS_DE_BLOCO, PONTOS_DE_JOGO } from './gradeDoMapa.js';
import { criarMalhasDaGrade } from './malhaDaGrade.js';
import { lerMapa } from './mapasEditados.js';
import { aplicarFuroNaFrenteDoJogador, atualizarFuroNaFrenteDoJogador } from './furoNaFrenteDoJogador.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { obterTexturaDoMapa } from './texturasDoMapa.js';
import { adicionarCeuDoCerrado, COR_DO_HORIZONTE_DO_CERRADO } from './ceu.js';

// Céu: skybox de fuligem (ceu.js); a neblina tem a cor do horizonte dele
const INICIO_DA_NEBLINA = 16;
const FIM_DA_NEBLINA = 40;
const ESPESSURA_DO_CONTORNO_DO_CENARIO = 0.04;
const QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR = 2;
const DISTANCIA_MAXIMA_PARA_ACHAR_LUGAR = 12; // quadradinhos
// Dentro da caverna: o teto fica quase invisível e a luz diminui
const OPACIDADE_DO_TETO_POR_DENTRO = 0.12;
const LUZ_DENTRO_DA_CAVERNA = 0.55;
const RAPIDEZ_DO_TETO = 6;

// Capim seco das plataformas: mais claro quanto mais alta (nível 1 a 9)
const CAPIM_BAIXO = new THREE.Color(0x8a7a3a);
const CAPIM_ALTO = new THREE.Color(0xc8bc84);
const CORES = {
  chao: [0x86583a, 0x7c5034], // quadriculado de 1 m, bem suave
  chaoDaCaverna: 0x4a3638,
  aguaRasa: 0x5aa89a, aguaFunda: COR_DA_AGUA_FUNDA,
  topoDaPlataforma: Array.from({ length: 9 }, (_, i) => CAPIM_BAIXO.clone().lerp(CAPIM_ALTO, i / 8).getHex()),
  topoDaRampa: 0xb08a58,
  ponte: 0x8a6038, // madeira das pontes dos andares de cima
  teto: 0x6e5a52,
};
// Cores grandes e planas não ganham contorno (economiza e não muda o visual)
const CORES_SEM_CONTORNO = [...CORES.chao, CORES.chaoDaCaverna, CORES.aguaRasa, CORES.aguaFunda];

// Centro do quadradinho (coluna, linha) no mundo; se ele for rampa ou água funda, o centro do
// quadradinho livre mais perto
function acharLugarLivre(grade, coluna, linha) {
  const x = grade.origemX + coluna + 0.5;
  const z = grade.origemZ + linha + 0.5;
  const tipo = (indice) => grade.tipos[indice];
  const ehLivre = (indice) => indice >= 0 && tipo(indice) !== TIPOS_DE_BLOCO.rampa && tipo(indice) !== TIPOS_DE_BLOCO.aguaFunda;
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

// definicao: { id, original: { andares, pontos, temChefe } } (ver mapaDoCerrado.js).
// Devolve o mapa no formato que a tela de missão usa (ver telaDeMissao.js)
export function criarMapaDeGrade({ id, original }) {
  const { andares, pontos } = lerMapa(id, original);
  const grade = montarMapaComAndares(andares);
  const tamanhoDoMapa = Math.max(grade.colunas, grade.linhas);
  const limiteDoMapa = tamanhoDoMapa / 2 - 0.4; // a beira da ilha
  // Lugar de cada ponto no mundo: [x, z] (no andar 0, fora da rampa e da água funda)
  const acharLugarDoPonto = ([, coluna, linha, andar = 0]) => (andar === 0
    ? acharLugarLivre(grade, coluna, linha)
    : [grade.origemX + coluna + 0.5, grade.origemZ + linha + 0.5]);
  const cena = criarCenaDoMapa({
    corDoCeu: COR_DO_HORIZONTE_DO_CERRADO, inicioDaNeblina: INICIO_DA_NEBLINA, fimDaNeblina: FIM_DA_NEBLINA,
    corDaLuzAmbiente: 0x8a5a4a, corDoSol: 0xffa870,
  });
  const luzes = cena.children.filter((filho) => filho.isLight);
  const intensidadesNormais = luzes.map((luz) => luz.intensity);
  adicionarAguaEmVolta(cena, tamanhoDoMapa);
  adicionarCeuDoCerrado(cena); // skybox de fuligem (ceu.js) // é uma ilha: sem paredes em volta

  // ----- Blocos da grade: uma malha (e um contorno) por cor -----
  const { geometriasPorCor, geometriasPorTextura, geometriaDoTeto } = criarMalhasDaGrade(grade, CORES, andares.map((andar) => andar.texturas));
  // Os blocos altos (e o contorno deles) ficam transparentes na frente do jogador
  // (furoNaFrenteDoJogador.js); o chão e a água não precisam
  const materialDoContorno = aplicarFuroNaFrenteDoJogador(obterMaterialDoContorno(OPCOES_DOS_MAPAS).clone());
  for (const [cor, geometria] of geometriasPorCor) {
    if (CORES_SEM_CONTORNO.includes(cor)) {
      cena.add(new THREE.Mesh(geometria, obterMaterial(cor, OPCOES_DOS_MAPAS)));
      continue;
    }
    cena.add(new THREE.Mesh(geometria, aplicarFuroNaFrenteDoJogador(obterMaterial(cor, OPCOES_DOS_MAPAS).clone())));
    cena.add(new THREE.Mesh(criarGeometriaDoContorno(geometria, ESPESSURA_DO_CONTORNO_DO_CENARIO), materialDoContorno));
  }

  // ----- Topos com textura: uma malha por textura; os altos ficam transparentes na frente do jogador -----
  for (const { simbolo, ehAlto, geometria } of geometriasPorTextura.values()) {
    const material = obterMaterial(0xffffff, OPCOES_DOS_MAPAS).clone();
    material.map = obterTexturaDoMapa(simbolo);
    cena.add(new THREE.Mesh(geometria, ehAlto ? aplicarFuroNaFrenteDoJogador(material) : aplicarCurvaturaDoMundo(material)));
    if (ehAlto) cena.add(new THREE.Mesh(criarGeometriaDoContorno(geometria, ESPESSURA_DO_CONTORNO_DO_CENARIO), materialDoContorno));
  }

  // ----- Teto das cavernas: material próprio, fica quase transparente com o jogador embaixo -----
  const materialDoTeto = aplicarFuroNaFrenteDoJogador(obterMaterial(CORES.teto, OPCOES_DOS_MAPAS).clone());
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

  // Cada ponto com a altura do chão do andar dele: [x, z, y]
  const colocarPonto = (ponto) => {
    const [x, z] = acharLugarDoPonto(ponto);
    return [x, z, obterAlturaNoAndar(x, z, ponto[3] || 0)];
  };
  const pontosDoTipo = (tipo) => pontos.filter((ponto) => ponto[0] === tipo).map(colocarPonto);
  const obstaculos = [];
  const [[inicioX, inicioZ, inicioY]] = pontosDoTipo('inicio');
  const mobsDoMapa = criarMobsDoMapa(cena, pontosDoTipo('seriema'), OPCOES_DOS_MAPAS, original.temChefe === false ? 0 : QUANTIDADE_DE_SERIEMAS_PARA_INVOCAR);
  const pontosDeColeta = criarPontosDeColeta(cena, obstaculos, pontos
    .filter(([tipo]) => PONTOS_DE_JOGO[tipo].coleta)
    .map((ponto) => [ponto[0], ...colocarPonto(ponto)]), OPCOES_DOS_MAPAS);
  // O Capelobo fica no andar 0 (a IA dele ainda não sobe andares)
  const lugarDoCapelobo = pontosDoTipo('capelobo')[0];
  const chefe = lugarDoCapelobo ? criarCapelobo(cena, lugarDoCapelobo[0], lugarDoCapelobo[1], OPCOES_DOS_MAPAS) : null;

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
    limite: limiteDoMapa,
    posicaoInicial: { x: inicioX, z: inicioZ, y: inicioY },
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
      chefe?.reiniciar();
      aplicarTeto(1);
    },
    // A cada quadro: furo na frente do jogador; debaixo da terra, o teto fica quase invisível e a luz diminui
    atualizarCenario(posicaoDoJogador, segundosDoQuadro, camera) {
      if (camera) atualizarFuroNaFrenteDoJogador(camera, posicaoDoJogador);
      const opacidadeDesejada = estaNaCaverna(posicaoDoJogador.x, posicaoDoJogador.z, posicaoDoJogador.y) ? OPACIDADE_DO_TETO_POR_DENTRO : 1;
      if (Math.abs(opacidadeDoTeto - opacidadeDesejada) < 0.002) {
        if (opacidadeDoTeto !== opacidadeDesejada) aplicarTeto(opacidadeDesejada);
        return;
      }
      aplicarTeto(opacidadeDoTeto + (opacidadeDesejada - opacidadeDoTeto) * (1 - Math.exp(-RAPIDEZ_DO_TETO * segundosDoQuadro)));
    },
  };
}
