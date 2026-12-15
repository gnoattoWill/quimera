// Mapa feito de grade (etapas 18 e 19, GDD 13.1.1 e 13.1.2): uma ilha num quadriculado de
// quadradinhos de 1 m. Cada quadradinho do andar 0 é um bloco de construção (chão, plataforma de
// 1 a 9 m, rampa, caverna, água rasa ou água funda), lido do desenho em texto (o original do
// mapa ou a cópia feita no editor de mapa); os andares de cima têm blocos que flutuam (pontes,
// plataformas no ar). Em volta, água escura: todo mapa de missão é uma ilha.
// Relevo natural em todos os mapas de grade (versão 0.19.12): encostas, paredões de rocha, margens
// arredondadas e texturas SVG (relevoNatural.js). Tudo sólido: quando o jogador fica atrás de
// alguma coisa, aparece a silhueta dele (jogador.js), sem nada ficar transparente.
// Os pontos de jogo (início, seriemas, Capelobo e coleta) também vêm do desenho, cada um no seu
// andar; no andar 0, se um cair numa rampa ou na água funda, ele vai para o quadradinho livre
// mais perto. Usado pelo Cerrado (mapaDoCerrado.js)
// e pela Caatinga (mapaDaCaatinga.js).
// Biomas (versão 0.20.0): o que muda de um mapa para o outro (céu, cores do chão, mob, árvores,
// decoração) vem da ficha do bioma (biomas.js), escolhida por original.bioma.
// Modelos segundo o MODELAGEM.md: toon de 2 tons, contorno preto e geometria reta e simples.
import * as THREE from 'three';
import { criarGeometriaDoContorno } from './geometriaFacetada.js';
import { OPCOES_DOS_MAPAS, criarCenaDoMapa, adicionarAguaEmVolta, COR_DA_AGUA_FUNDA } from './cenario.js';
import { obterMaterial, obterMaterialDoContorno } from './personagem.js';
import { criarMobsDoMapa } from './mobs.js';
import { criarCapelobo } from './chefes.js';
import { criarMula } from './chefeMula.js';
import { criarSeriemaGigante } from './chefeSeriemaGigante.js';
import { criarCachorroGigante } from './chefeCachorroGigante.js';
import { criarPontosDeColeta } from './materiais.js';
import { criarArvores } from './arvores.js';
import { criarDecoracaoDaCaatinga } from './decoracaoDaCaatinga.js';
import { obterBioma } from './biomas.js';
import { definirTerreno, estaNaCaverna, obterAlturaNoAndar } from './terreno.js';
import { montarMapaComAndares, acharQuadradinho, TIPOS_DE_BLOCO, PONTOS_DE_JOGO, prepararRelevoNatural, medirNivelDaAgua } from './gradeDoMapa.js';
import { lerDetalhesDoRelevo } from './detalhesDoRelevo.js';
import { criarMalhasDaGrade } from './malhaDaGrade.js';
import { criarGeometriasDoRelevo } from './relevoNatural.js';
import { criarDecoracaoDoRelevo } from './decoracaoDoRelevo.js';
import { obterTexturasDoRelevo, obterTexturaDoChao } from './texturasDoRelevo.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { MAPA_DE_SOMBRA_DE_2_TONS } from './personagem.js';
import { lerMapa } from './mapasEditados.js';
import { adicionarCeuDeCores } from './ceu.js';
import { criarNuvens } from './nuvens.js';
import { criarAguaDoMapa } from './agua.js';
import { criarCicloDoDia } from './cicloDoDia.js';

// Céu: degradê de cores do bioma (ceu.js) com nuvens em SVG (nuvens.js); a neblina tem a cor do horizonte dele
const INICIO_DA_NEBLINA = 16;
const FIM_DA_NEBLINA = 40;
const ESPESSURA_DO_CONTORNO_DO_CENARIO = 0.04;
const QUANTIDADE_DE_MOBS_PARA_INVOCAR = 2;
// Cada ponto de chefe (gradeDoMapa.js, ehChefe) e quem cria aquele chefe
const CRIADORES_DOS_CHEFES = { capelobo: criarCapelobo, mula: criarMula };
// Chefe gigante de cada mob (versão 0.20.6): aparece no mesmo ponto do chefe, só na missão dele
const GIGANTES_DOS_MOBS = {
  seriema: { id: 'seriemaGigante', criar: criarSeriemaGigante },
  cachorroDoMato: { id: 'cachorroGigante', criar: criarCachorroGigante },
};
const DISTANCIA_MAXIMA_PARA_ACHAR_LUGAR = 12; // quadradinhos
// Dentro da caverna: o teto some e a luz diminui
const CLARIDADE_DENTRO_DA_CAVERNA = 0.12;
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
  paredeDaPlataforma: 0x7a6a5e, // pedra
  paredeDaRampa: 0x6e4630, // terra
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

// Material do relevo natural: toon de 2 tons, cor nos vértices tingindo a textura SVG
const materiaisDoRelevo = new Map();
function obterMaterialDoRelevo(textura) {
  const chave = textura ? textura.uuid : 'semTextura';
  if (!materiaisDoRelevo.has(chave)) {
    const material = new THREE.MeshToonMaterial({
      map: textura, vertexColors: true, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, side: THREE.DoubleSide,
    });
    material.flatShading = true; // faces bem marcadas (low poly)
    materiaisDoRelevo.set(chave, aplicarCurvaturaDoMundo(material));
  }
  return materiaisDoRelevo.get(chave);
}

// Pedaços do relevo (versão 0.20.9, mapas de 128 x 128): o chão, a rocha e o ferro são cortados
// em quadrados de LADO_DO_PEDACO metros. Assim o Three.js deixa de desenhar o que está fora da
// vista da câmera (atrás dela ou além do fim da câmera), em vez de desenhar o mapa inteiro.
const LADO_DO_PEDACO = 32;
const FOLGA_DA_CURVATURA = 6; // metros a mais na "bolha" de cada pedaço (a curvatura desce o mundo)
// geometria (e o contorno dela, ponto a ponto igual, ou null): triângulos soltos, sem índice.
// Cada triângulo vai para o pedaço onde fica o meio dele. Devolve [{ pedaco, pedacoDoContorno }]
function dividirEmPedacos(geometria, contorno) {
  const posicoes = geometria.attributes.position.array;
  const pedacoDoTriangulo = new Map(); // chave do pedaço → lista de triângulos
  for (let triangulo = 0; triangulo < posicoes.length / 9; triangulo++) {
    const base = triangulo * 9;
    const meioX = (posicoes[base] + posicoes[base + 3] + posicoes[base + 6]) / 3;
    const meioZ = (posicoes[base + 2] + posicoes[base + 5] + posicoes[base + 8]) / 3;
    const chave = Math.floor(meioX / LADO_DO_PEDACO) + '|' + Math.floor(meioZ / LADO_DO_PEDACO);
    if (!pedacoDoTriangulo.has(chave)) pedacoDoTriangulo.set(chave, []);
    pedacoDoTriangulo.get(chave).push(triangulo);
  }
  const copiarTriangulos = (origem, triangulos) => {
    const copia = new THREE.BufferGeometry();
    for (const [nome, atributo] of Object.entries(origem.attributes)) {
      const tamanho = atributo.itemSize;
      const valores = new Float32Array(triangulos.length * 3 * tamanho);
      triangulos.forEach((triangulo, ordem) => {
        valores.set(atributo.array.subarray(triangulo * 3 * tamanho, (triangulo + 1) * 3 * tamanho), ordem * 3 * tamanho);
      });
      copia.setAttribute(nome, new THREE.BufferAttribute(valores, tamanho));
    }
    copia.computeBoundingSphere();
    copia.boundingSphere.radius += FOLGA_DA_CURVATURA;
    return copia;
  };
  const pedacos = [];
  for (const triangulos of pedacoDoTriangulo.values()) {
    pedacos.push({ pedaco: copiarTriangulos(geometria, triangulos), pedacoDoContorno: contorno && copiarTriangulos(contorno, triangulos) });
  }
  geometria.dispose();
  contorno?.dispose();
  return pedacos;
}

// Relevo natural (relevoNatural.js): chão, rocha, ferro e água, com contorno só na rocha e no
// ferro. A água (agua.js) é desenhada à parte. Devolve { malhasQueEscondem, geometriaDoTeto,
// decoracao, quadradinhosDaAgua }
function adicionarRelevoNatural(cena, grade, detalhes, bioma) {
  const { geometrias, geometriaDoTeto, decoracao, quadradinhosDaAgua } = criarGeometriasDoRelevo(grade, detalhes, bioma.paletaDoRelevo);
  const texturas = { ...obterTexturasDoRelevo(), chao: obterTexturaDoChao(bioma.texturaDoChao) };
  const materialDoContorno = obterMaterialDoContorno(OPCOES_DOS_MAPAS);
  const malhasQueEscondem = [];
  const partes = [
    [geometrias.chao, texturas.chao, false],
    [geometrias.rocha, texturas.rocha, true],
    [geometrias.ferro, texturas.ferro, true],
  ];
  for (const [geometria, textura, temContorno] of partes) {
    if (!geometria) continue;
    // O contorno é feito com a peça inteira (sem frestas nas emendas) e depois cortado junto
    const contorno = temContorno ? criarGeometriaDoContorno(geometria, ESPESSURA_DO_CONTORNO_DO_CENARIO) : null;
    const pedacos = dividirEmPedacos(geometria, contorno);
    for (const { pedaco, pedacoDoContorno } of pedacos) {
      const malha = new THREE.Mesh(pedaco, obterMaterialDoRelevo(textura));
      cena.add(malha);
      malhasQueEscondem.push(malha);
      if (pedacoDoContorno) cena.add(new THREE.Mesh(pedacoDoContorno, materialDoContorno));
    }
  }
  return { malhasQueEscondem, geometriaDoTeto, decoracao, quadradinhosDaAgua };
}

// definicao: { id, original: { andares, pontos, temChefe, bioma, pontosPermitidos }, relevoNatural } (ver mapaDoCerrado.js).
// relevoNatural: true = encostas, paredões de rocha e decoração (relevoNatural.js); senão, os
// blocos retos de sempre (malhaDaGrade.js).
// Devolve o mapa no formato que a tela de missão usa (ver telaDeMissao.js)
export function criarMapaDeGrade({ id, original, relevoNatural = false }) {
  const { andares, pontos } = lerMapa(id, original);
  const grade = montarMapaComAndares(andares);
  if (relevoNatural) prepararRelevoNatural(grade); // antes de tudo: muda a altura onde se pisa
  const bioma = obterBioma(original.bioma);
  // Porcentagens do editor de mapa, vezes o jeito do bioma (ex.: a Caatinga tem pouco capim)
  const detalhesDoRelevo = lerDetalhesDoRelevo(id);
  for (const [nome, fator] of Object.entries(bioma.detalhesDoBioma)) detalhesDoRelevo[nome] = (detalhesDoRelevo[nome] ?? 1) * fator;
  const tamanhoDoMapa = Math.max(grade.colunas, grade.linhas);
  const limiteDoMapa = tamanhoDoMapa / 2 - 0.4; // a beira da ilha
  // Lugar de cada ponto no mundo: [x, z] (no andar 0, fora da rampa e da água funda)
  const acharLugarDoPonto = ([, coluna, linha, andar = 0]) => (andar === 0
    ? acharLugarLivre(grade, coluna, linha)
    : [grade.origemX + coluna + 0.5, grade.origemZ + linha + 0.5]);
  const cena = criarCenaDoMapa({
    corDoCeu: bioma.corDaNeblina, inicioDaNeblina: INICIO_DA_NEBLINA, fimDaNeblina: FIM_DA_NEBLINA,
    corDaLuzAmbiente: bioma.corDaLuzAmbiente, corDoSol: bioma.corDoSol,
  });
  const luzes = cena.children.filter((filho) => filho.isLight);
  const intensidadesNormais = luzes.map((luz) => luz.intensity);
  // O mar em volta: sem relevo natural, faixas de cor lisa; com ele, vem junto com a água (agua.js)
  if (!relevoNatural) adicionarAguaEmVolta(cena, tamanhoDoMapa, bioma.paletaDoRelevo.aguaFunda, 0);
  adicionarCeuDeCores(cena, bioma.ceu); // degradê (ceu.js). É uma ilha: sem paredes em volta
  const nuvens = criarNuvens(bioma.ceu); // voam do horizonte na direção da tela
  cena.add(...nuvens.malhas);

  // ----- Blocos da grade: relevo natural ou uma malha (e um contorno) por cor -----
  const materialDoContorno = obterMaterialDoContorno(OPCOES_DOS_MAPAS);
  let malhasQueEscondem = []; // o que pode ficar entre a câmera e o jogador (contornoEscondido.js)
  let geometriaDoTeto = null;
  let decoracaoDoRelevo = null;
  let agua = null; // água com shader próprio (agua.js): lagos e o mar em volta
  if (relevoNatural) {
    let quadradinhosDaAgua;
    ({ malhasQueEscondem, geometriaDoTeto, decoracao: decoracaoDoRelevo, quadradinhosDaAgua } = adicionarRelevoNatural(cena, grade, detalhesDoRelevo, bioma));
    agua = criarAguaDoMapa(grade, quadradinhosDaAgua, bioma.paletaDoRelevo, tamanhoDoMapa);
    cena.add(...agua.malhas);
  } else {
    const malhasDaGrade = criarMalhasDaGrade(grade, CORES);
    geometriaDoTeto = malhasDaGrade.geometriaDoTeto;
    for (const [cor, geometria] of malhasDaGrade.geometriasPorCor) {
      const malha = new THREE.Mesh(geometria, obterMaterial(cor, OPCOES_DOS_MAPAS));
      cena.add(malha);
      malhasQueEscondem.push(malha);
      if (!CORES_SEM_CONTORNO.includes(cor)) cena.add(new THREE.Mesh(criarGeometriaDoContorno(geometria, ESPESSURA_DO_CONTORNO_DO_CENARIO), materialDoContorno));
    }
  }

  // ----- Teto das cavernas: some inteiro (sem transparência) com o jogador embaixo -----
  let teto = null;
  let contornoDoTeto = null;
  if (geometriaDoTeto) {
    teto = new THREE.Mesh(geometriaDoTeto, obterMaterial(bioma.paletaDoRelevo.teto ?? CORES.teto, OPCOES_DOS_MAPAS));
    contornoDoTeto = new THREE.Mesh(criarGeometriaDoContorno(geometriaDoTeto, ESPESSURA_DO_CONTORNO_DO_CENARIO), materialDoContorno);
    cena.add(teto, contornoDoTeto);
    malhasQueEscondem.push(teto);
  }
  let claridade = 1; // 1 = fora da caverna; diminui aos poucos dentro dela
  // Dia e noite de 3 minutos cada (versão 0.20.10): luzes, neblina, céu e água
  const cicloDoDia = criarCicloDoDia(cena, nuvens, agua);

  // O terreno já vale (para colocar mobs e pontos de coleta na altura certa)
  definirTerreno(grade);
  // Decoração automática do relevo natural (precisa do terreno para pôr tudo no chão)
  if (decoracaoDoRelevo) criarDecoracaoDoRelevo(cena, grade, decoracaoDoRelevo, OPCOES_DOS_MAPAS, detalhesDoRelevo);

  // Cada ponto com a altura do chão do andar dele: [x, z, y]
  const colocarPonto = (ponto) => {
    const [x, z] = acharLugarDoPonto(ponto);
    return [x, z, obterAlturaNoAndar(x, z, ponto[3] || 0)];
  };
  const pontosDoTipo = (tipo) => pontos.filter((ponto) => ponto[0] === tipo).map(colocarPonto);
  const obstaculos = [];
  const [[inicioX, inicioZ, inicioY]] = pontosDoTipo('inicio');
  // Mob do bioma: o tipo de ponto de mob que o mapa aceita (seriema, cachorro-do-mato...)
  const tipoDoMob = bioma.pontos.find((tipo) => PONTOS_DE_JOGO[tipo].ehMob) || 'seriema';
  // Os outros mobs do bioma (versão 0.20.49: ema e gavião; teiú e urubu, que trocou o carcará na 0.20.50). Cópia do editor feita
  // antes deles existirem (sem nenhum): usa os do desenho original.
  const outrosMobs = bioma.pontos.filter((tipo) => PONTOS_DE_JOGO[tipo].ehOutroMob).map((tipo) => {
    const daCopia = pontos.filter(([tipoDoPonto]) => tipoDoPonto === tipo);
    const lugares = daCopia.length > 0 ? daCopia : original.pontos.filter(([tipoDoPonto]) => tipoDoPonto === tipo);
    return { tipoDoMob: tipo, posicoes: lugares.map(colocarPonto) };
  });
  const mobsDoMapa = criarMobsDoMapa(cena, pontosDoTipo(tipoDoMob), OPCOES_DOS_MAPAS, original.temChefe === false ? 0 : QUANTIDADE_DE_MOBS_PARA_INVOCAR, tipoDoMob, outrosMobs);
  // Árvores e mandacarus (arvores.js). Mapa editado no celular antes das árvores existirem (sem
  // nenhuma): usa as do desenho original, para elas aparecerem do mesmo jeito.
  const ehArvore = ([tipo]) => tipo === 'arvore' || tipo === 'mandacaru';
  const pontosDasArvores = (pontos.some(ehArvore) ? pontos : original.pontos).filter(ehArvore);
  const arvoresDoMapa = criarArvores(cena, grade, pontosDasArvores.map((ponto) => [...colocarPonto(ponto), ponto[0]]));
  // Moinhos e ruínas (Caatinga)
  const decoracaoDoBioma = criarDecoracaoDaCaatinga(cena, grade, pontosDoTipo('moinho'), pontosDoTipo('ruina'));
  const pontosDeColeta = criarPontosDeColeta(cena, obstaculos, pontos
    .filter(([tipo]) => PONTOS_DE_JOGO[tipo].coleta)
    .map((ponto) => [ponto[0], ...colocarPonto(ponto)]), OPCOES_DOS_MAPAS);
  // O chefe do bioma (o ponto marcado com ehChefe) fica no andar 0 (a IA ainda não sobe andares)
  const tipoDoChefe = Object.keys(CRIADORES_DOS_CHEFES).find((tipo) => pontosDoTipo(tipo).length > 0);
  const lugarDoChefe = tipoDoChefe && pontosDoTipo(tipoDoChefe)[0];
  const chefe = lugarDoChefe ? CRIADORES_DOS_CHEFES[tipoDoChefe](cena, lugarDoChefe[0], lugarDoChefe[1], OPCOES_DOS_MAPAS) : null;
  // Todos os chefes do mapa pelo id da missão (idDoChefe): o do bioma e o gigante do mob.
  // A tela de missão mostra só o da missão (na exploração, todos) e esconde os outros.
  const chefes = {};
  if (chefe) chefes[tipoDoChefe] = chefe;
  // O gigante mora no lugar de mob mais longe do chefe do bioma e do início (versão 0.20.10: na
  // exploração os dois aparecem juntos no mapa e não podem ficar um em cima do outro)
  const gigante = GIGANTES_DOS_MOBS[tipoDoMob];
  if (lugarDoChefe && gigante) {
    const distanciaAte = (lugar, [x, z]) => Math.hypot(lugar[0] - x, lugar[1] - z);
    let lugarDoGigante = lugarDoChefe;
    let maiorDistancia = -1;
    for (const lugar of pontosDoTipo(tipoDoMob)) {
      const distancia = Math.min(distanciaAte(lugar, lugarDoChefe), distanciaAte(lugar, [inicioX, inicioZ]));
      if (distancia > maiorDistancia) { maiorDistancia = distancia; lugarDoGigante = lugar; }
    }
    chefes[gigante.id] = gigante.criar(cena, lugarDoGigante[0], lugarDoGigante[1], OPCOES_DOS_MAPAS);
  }

  // Luz (claridade 1 = fora da caverna) e teto: dentro da caverna o teto some
  function aplicarClaridade(valor) {
    claridade = valor;
    if (teto) {
      teto.visible = valor > 0.95;
      contornoDoTeto.visible = teto.visible;
    }
    const escuridao = (1 - valor) / (1 - CLARIDADE_DENTRO_DA_CAVERNA);
    const fatorDaLuz = 1 - (1 - LUZ_DENTRO_DA_CAVERNA) * escuridao;
    luzes.forEach((luz, i) => { luz.intensity = intensidadesNormais[i] * fatorDaLuz * cicloDoDia.fatorDaLuz(luz); });
  }

  return {
    cena,
    obstaculos,
    malhasQueEscondem,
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
    chefe, // o chefe do bioma (Capelobo, Mula)
    chefes, // { capelobo, seriemaGigante } etc.
    arvoresDoMapa, // null se o mapa não tem árvores (arvores.js)
    // Superfície da água em (x, z) (pisadas e respingos); a água no alto tem o seu nível
    medirNivelDaAgua: (x, z) => (relevoNatural ? medirNivelDaAgua(grade, x, z) : grade.alturaAlta[Math.max(0, acharQuadradinho(grade, x, z))]),
    agua, // anéis e animação da água (agua.js); null sem relevo natural
    cicloDoDia, // dia e noite (cicloDoDia.js)
    // Toda vez que o jogador entra: chefe de pé, mobs de volta, teto das cavernas inteiro
    reiniciar() {
      mobsDoMapa.reiniciar();
      for (const chefeDoMapa of Object.values(chefes)) chefeDoMapa.reiniciar();
      arvoresDoMapa?.reiniciar();
      decoracaoDoBioma?.reiniciar();
      agua?.reiniciar();
      nuvens.reiniciar();
      cicloDoDia.reiniciar(); // a missão começa de manhã
      aplicarClaridade(1);
    },
    // A cada quadro: debaixo da terra, o teto some e a luz diminui aos poucos
    atualizarCenario(posicaoDoJogador, segundosDoQuadro) {
      decoracaoDoBioma?.atualizar(segundosDoQuadro); // rodas dos moinhos
      cicloDoDia.atualizar(segundosDoQuadro);
      nuvens.atualizar(segundosDoQuadro);
      const claridadeDesejada = estaNaCaverna(posicaoDoJogador.x, posicaoDoJogador.z, posicaoDoJogador.y) ? CLARIDADE_DENTRO_DA_CAVERNA : 1;
      // A luz é refeita todo quadro (o ciclo do dia muda devagar o tempo todo)
      if (Math.abs(claridade - claridadeDesejada) < 0.002) aplicarClaridade(claridadeDesejada);
      else aplicarClaridade(claridade + (claridadeDesejada - claridade) * (1 - Math.exp(-RAPIDEZ_DO_TETO * segundosDoQuadro)));
    },
  };
}
