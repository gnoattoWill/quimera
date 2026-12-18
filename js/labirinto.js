// Labirinto (versão 0.20.64, pedido do dono; GDD 8.3): um modo de jogo à parte, aberto pelo
// cartão "Labirinto" do Quadro de missões. Cada andar é um labirinto pequeno, gerado na hora
// (nunca sai igual), com corredores largos, alguns mobs e uma escada no canto mais longe do
// início. Descendo a escada, nasce o andar de baixo, com mais mobs. Não tem fim: acaba quando o
// jogador desmaia (perde a coleta) ou volta ao HUB pelo menu (guarda a coleta).
// O desenho sai no mesmo formato dos mapas do editor (símbolos por quadradinho, gradeDoMapa.js)
// e é montado por mapaDeGrade.js, como a arena do Arcade (mapaDaArena.js).
import * as THREE from 'three';
import { criarMapaDeGrade } from './mapaDeGrade.js';
import { obterMaterial } from './personagem.js';
import { OPCOES_DOS_MAPAS } from './cenario.js';
import { obterAlturaDoChao } from './terreno.js';

// Medidas (em quadradinhos de 1 m). Cada célula do labirinto é um pedaço de corredor de
// LARGURA_DO_CORREDOR; entre duas células há uma parede de ESPESSURA_DA_PAREDE (ou uma abertura)
const LARGURA_DO_CORREDOR = 4;
const ESPESSURA_DA_PAREDE = 2;
const PASSO_DA_CELULA = LARGURA_DO_CORREDOR + ESPESSURA_DA_PAREDE;
const SIMBOLO_DA_PAREDE = '3'; // plataforma de 3 m: o pulo (~2,2 m) não passa por cima
const SIMBOLO_DO_CHAO = '0';
// Tamanho: 5 x 5 células no começo; uma a mais a cada 3 andares, até 7 x 7
const CELULAS_NO_PRIMEIRO_ANDAR = 5;
const CELULAS_NO_MAXIMO = 7;
const ANDARES_PARA_CRESCER = 3;
// Caminhos a mais (em fração das células): o labirinto ganha voltas, não é só um caminho
const FRACAO_DE_ABERTURAS_EXTRAS = 0.15;
// Mobs: 2 + o número do andar, até 10. Nenhum nas células perto do início.
const MOBS_NO_COMECO = 2;
const MOBS_NO_MAXIMO = 10;
const DISTANCIA_MINIMA_DOS_MOBS = 2; // células (contadas pelo caminho) longe do início
const QUANTIDADE_DE_PONTOS_DE_COLETA = 2; // nos becos sem saída
// Andares ímpares no Cerrado, pares na Caatinga
const BIOMAS_DOS_ANDARES = [
  { bioma: 'cerrado', mob: 'seriema', coleta: ['sucata', 'ervaMedicinal'] },
  { bioma: 'caatinga', mob: 'cachorroDoMato', coleta: ['engrenagem', 'pimentaDeCheiro', 'espinhoDeMandacaru'] },
];

// Escada (o buraco com degraus que desce): em metros
const LADO_DO_BURACO = 2.6;
const QUANTIDADE_DE_DEGRAUS = 4;
const LARGURA_DA_MOLDURA = 0.35;
const ALTURA_DA_MOLDURA = 0.25;
export const DISTANCIA_PARA_DESCER = 1.1; // o jogador no chão, perto assim do meio, desce
const COR_DA_MOLDURA = 0x8a7a6a;
const COR_DO_DEGRAU_DE_CIMA = new THREE.Color(0x7a6656);
const COR_DO_FUNDO = new THREE.Color(0x0c0808);

export const ID_DO_LABIRINTO = 'labirinto';

const sortearInteiro = (quantidade) => Math.floor(Math.random() * quantidade);

// Embaralha a lista no lugar (Fisher-Yates) e devolve ela
function embaralhar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = sortearInteiro(i + 1);
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

// Labirinto perfeito (um caminho só entre duas células) pelo "backtracker": anda de célula em
// célula abrindo paredes para vizinhas ainda não visitadas; sem saída, volta pelo caminho.
// Devolve as aberturas: abertaParaLeste[celula] e abertaParaSul[celula] (true = sem parede)
function gerarCaminhos(celulas) {
  const total = celulas * celulas;
  const abertaParaLeste = new Array(total).fill(false);
  const abertaParaSul = new Array(total).fill(false);
  const visitada = new Array(total).fill(false);
  const pilha = [sortearInteiro(total)];
  visitada[pilha[0]] = true;
  while (pilha.length > 0) {
    const atual = pilha[pilha.length - 1];
    const coluna = atual % celulas;
    const linha = Math.floor(atual / celulas);
    const vizinhas = [];
    if (coluna > 0 && !visitada[atual - 1]) vizinhas.push(atual - 1);
    if (coluna < celulas - 1 && !visitada[atual + 1]) vizinhas.push(atual + 1);
    if (linha > 0 && !visitada[atual - celulas]) vizinhas.push(atual - celulas);
    if (linha < celulas - 1 && !visitada[atual + celulas]) vizinhas.push(atual + celulas);
    if (vizinhas.length === 0) {
      pilha.pop();
      continue;
    }
    const proxima = vizinhas[sortearInteiro(vizinhas.length)];
    abrirEntre(atual, proxima, celulas, abertaParaLeste, abertaParaSul);
    visitada[proxima] = true;
    pilha.push(proxima);
  }
  // Algumas paredes a mais caem, para ter voltas (dá para fugir dos mobs por outro lado)
  const extras = Math.round(total * FRACAO_DE_ABERTURAS_EXTRAS);
  for (let i = 0; i < extras; i++) {
    const celula = sortearInteiro(total);
    const coluna = celula % celulas;
    const linha = Math.floor(celula / celulas);
    if (Math.random() < 0.5 && coluna < celulas - 1) abertaParaLeste[celula] = true;
    else if (linha < celulas - 1) abertaParaSul[celula] = true;
  }
  return { abertaParaLeste, abertaParaSul };
}

function abrirEntre(celulaA, celulaB, celulas, abertaParaLeste, abertaParaSul) {
  const menor = Math.min(celulaA, celulaB);
  if (Math.abs(celulaA - celulaB) === 1) abertaParaLeste[menor] = true;
  else abertaParaSul[menor] = true;
}

// Vizinhas alcançáveis (sem parede no meio)
function listarVizinhasAbertas(celula, celulas, { abertaParaLeste, abertaParaSul }) {
  const coluna = celula % celulas;
  const linha = Math.floor(celula / celulas);
  const vizinhas = [];
  if (coluna < celulas - 1 && abertaParaLeste[celula]) vizinhas.push(celula + 1);
  if (coluna > 0 && abertaParaLeste[celula - 1]) vizinhas.push(celula - 1);
  if (linha < celulas - 1 && abertaParaSul[celula]) vizinhas.push(celula + celulas);
  if (linha > 0 && abertaParaSul[celula - celulas]) vizinhas.push(celula - celulas);
  return vizinhas;
}

// Distância (em células, pelo caminho) de cada célula até a de início (busca em largura)
function medirDistancias(inicio, celulas, caminhos) {
  const distancias = new Array(celulas * celulas).fill(-1);
  distancias[inicio] = 0;
  const fila = [inicio];
  for (let i = 0; i < fila.length; i++) {
    for (const vizinha of listarVizinhasAbertas(fila[i], celulas, caminhos)) {
      if (distancias[vizinha] >= 0) continue;
      distancias[vizinha] = distancias[fila[i]] + 1;
      fila.push(vizinha);
    }
  }
  return distancias;
}

// O desenho em texto: tudo parede, depois os corredores e as aberturas viram chão
function desenharLinhas(celulas, { abertaParaLeste, abertaParaSul }) {
  const tamanho = celulas * PASSO_DA_CELULA + ESPESSURA_DA_PAREDE;
  const quadradinhos = Array.from({ length: tamanho }, () => new Array(tamanho).fill(SIMBOLO_DA_PAREDE));
  const abrirRetangulo = (colunaInicial, linhaInicial, largura, altura) => {
    for (let linha = linhaInicial; linha < linhaInicial + altura; linha++) {
      for (let coluna = colunaInicial; coluna < colunaInicial + largura; coluna++) quadradinhos[linha][coluna] = SIMBOLO_DO_CHAO;
    }
  };
  for (let celula = 0; celula < celulas * celulas; celula++) {
    const coluna = ESPESSURA_DA_PAREDE + (celula % celulas) * PASSO_DA_CELULA;
    const linha = ESPESSURA_DA_PAREDE + Math.floor(celula / celulas) * PASSO_DA_CELULA;
    abrirRetangulo(coluna, linha, LARGURA_DO_CORREDOR, LARGURA_DO_CORREDOR);
    if (abertaParaLeste[celula]) abrirRetangulo(coluna + LARGURA_DO_CORREDOR, linha, ESPESSURA_DA_PAREDE, LARGURA_DO_CORREDOR);
    if (abertaParaSul[celula]) abrirRetangulo(coluna, linha + LARGURA_DO_CORREDOR, LARGURA_DO_CORREDOR, ESPESSURA_DA_PAREDE);
  }
  return quadradinhos.map((linha) => linha.join(''));
}

// Quadradinho do meio da célula (coluna, linha do desenho), com um pequeno desvio para os mobs
// não ficarem todos no centro exato
function acharMeioDaCelula(celula, celulas, desvio = 0) {
  const coluna = ESPESSURA_DA_PAREDE + (celula % celulas) * PASSO_DA_CELULA + LARGURA_DO_CORREDOR / 2;
  const linha = ESPESSURA_DA_PAREDE + Math.floor(celula / celulas) * PASSO_DA_CELULA + LARGURA_DO_CORREDOR / 2;
  const sortearDesvio = () => (desvio ? sortearInteiro(desvio * 2 + 1) - desvio : 0);
  return [coluna - 1 + sortearDesvio(), linha - 1 + sortearDesvio()];
}

// Escada: moldura de pedra em volta de um buraco escuro, com degraus que escurecem até o fundo
// (desenhados em cima do chão: o chão continua sólido, a descida é uma troca de mapa)
function criarEscada(cena, x, z) {
  const grupo = new THREE.Group();
  const y = obterAlturaDoChao(x, z);
  grupo.position.set(x, y, z);
  const profundidadeDoDegrau = LADO_DO_BURACO / (QUANTIDADE_DE_DEGRAUS + 1);
  // O fundo escuro (o buraco)
  const fundo = new THREE.Mesh(new THREE.BoxGeometry(LADO_DO_BURACO, 0.02, LADO_DO_BURACO), obterMaterial(COR_DO_FUNDO.getHex(), OPCOES_DOS_MAPAS));
  fundo.position.y = 0.02;
  grupo.add(fundo);
  // Degraus: do lado norte para o sul, cada um mais escuro (parece que descem)
  for (let i = 0; i < QUANTIDADE_DE_DEGRAUS; i++) {
    const cor = COR_DO_DEGRAU_DE_CIMA.clone().lerp(COR_DO_FUNDO, i / QUANTIDADE_DE_DEGRAUS);
    const degrau = new THREE.Mesh(new THREE.BoxGeometry(LADO_DO_BURACO, 0.02, profundidadeDoDegrau * 0.9), obterMaterial(cor.getHex(), OPCOES_DOS_MAPAS));
    degrau.position.set(0, 0.04, -LADO_DO_BURACO / 2 + profundidadeDoDegrau * (i + 0.5));
    grupo.add(degrau);
  }
  // Moldura: 4 barras de pedra baixas
  const materialDaMoldura = obterMaterial(COR_DA_MOLDURA, OPCOES_DOS_MAPAS);
  const ladoDeFora = LADO_DO_BURACO + LARGURA_DA_MOLDURA * 2;
  for (const [larguraX, larguraZ, posicaoX, posicaoZ] of [
    [ladoDeFora, LARGURA_DA_MOLDURA, 0, -(LADO_DO_BURACO + LARGURA_DA_MOLDURA) / 2],
    [ladoDeFora, LARGURA_DA_MOLDURA, 0, (LADO_DO_BURACO + LARGURA_DA_MOLDURA) / 2],
    [LARGURA_DA_MOLDURA, LADO_DO_BURACO, -(LADO_DO_BURACO + LARGURA_DA_MOLDURA) / 2, 0],
    [LARGURA_DA_MOLDURA, LADO_DO_BURACO, (LADO_DO_BURACO + LARGURA_DA_MOLDURA) / 2, 0],
  ]) {
    const barra = new THREE.Mesh(new THREE.BoxGeometry(larguraX, ALTURA_DA_MOLDURA, larguraZ), materialDaMoldura);
    barra.position.set(posicaoX, ALTURA_DA_MOLDURA / 2 - 0.05, posicaoZ);
    grupo.add(barra);
  }
  cena.add(grupo);
  return { x, z, y };
}

// Cria o andar (1, 2, 3...) do labirinto. Devolve o mapa (formato de mapaDeGrade.js) com
// escada: { x, z, y } e andar.
export function criarAndarDoLabirinto(andar) {
  const celulas = Math.min(CELULAS_NO_MAXIMO, CELULAS_NO_PRIMEIRO_ANDAR + Math.floor((andar - 1) / ANDARES_PARA_CRESCER));
  const caminhos = gerarCaminhos(celulas);
  const linhas = desenharLinhas(celulas, caminhos);
  // Início num canto de baixo (o jogador olha para o norte); escada na célula mais longe
  const celulaDoInicio = (celulas - 1) * celulas + (Math.random() < 0.5 ? 0 : celulas - 1);
  const distancias = medirDistancias(celulaDoInicio, celulas, caminhos);
  let celulaDaEscada = 0;
  for (let celula = 0; celula < distancias.length; celula++) if (distancias[celula] > distancias[celulaDaEscada]) celulaDaEscada = celula;

  const { bioma, mob, coleta } = BIOMAS_DOS_ANDARES[(andar - 1) % BIOMAS_DOS_ANDARES.length];
  const pontos = [['inicio', ...acharMeioDaCelula(celulaDoInicio, celulas)]];
  // Coleta nos becos sem saída (uma abertura só), fora do início e da escada
  const becos = embaralhar([...distancias.keys()].filter((celula) => celula !== celulaDoInicio && celula !== celulaDaEscada
    && listarVizinhasAbertas(celula, celulas, caminhos).length === 1));
  becos.slice(0, QUANTIDADE_DE_PONTOS_DE_COLETA).forEach((celula, i) => pontos.push([coleta[(andar + i) % coleta.length], ...acharMeioDaCelula(celula, celulas)]));
  // Mobs nas células longe do início (repete células se faltar lugar)
  const lugaresDosMobs = embaralhar([...distancias.keys()].filter((celula) => distancias[celula] >= DISTANCIA_MINIMA_DOS_MOBS));
  const quantidadeDeMobs = Math.min(MOBS_NO_MAXIMO, MOBS_NO_COMECO + andar);
  for (let i = 0; i < quantidadeDeMobs; i++) pontos.push([mob, ...acharMeioDaCelula(lugaresDosMobs[i % lugaresDosMobs.length], celulas, 1)]);

  const mapa = criarMapaDeGrade({
    id: ID_DO_LABIRINTO + andar, // id novo por andar: nenhuma cópia do editor vale para ele
    original: { andares: [{ base: 0, linhas }], pontos, temChefe: false, bioma, versaoDoDesenho: 1 },
    relevoNatural: true,
  });
  mapa.terreno.semEscalada = true; // as paredes não dão para escalar (terreno.js)
  const [colunaDaEscada, linhaDaEscada] = acharMeioDaCelula(celulaDaEscada, celulas);
  mapa.escada = criarEscada(mapa.cena, mapa.terreno.origemX + colunaDaEscada + 1, mapa.terreno.origemZ + linhaDaEscada + 1);
  mapa.andar = andar;
  return mapa;
}

// Andar que ficou para trás: libera a memória das geometrias dele (os materiais são
// compartilhados entre os mapas e ficam)
export function descartarAndarDoLabirinto(mapa) {
  mapa.cena.traverse((objeto) => objeto.geometry?.dispose());
}
