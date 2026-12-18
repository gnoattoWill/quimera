// Arena do Arcade (versão 0.20.60, decisão do dono; GDD 8.2): um mapa próprio, plano e redondo,
// com 14 m de raio (versão 0.20.64, decisão do dono; antes 20 m). Desde a 0.20.61 (pedido do dono) não tem mais paredão: o chão acaba direto na
// beira da ilha (sem nada tapando a vista). Na 1.0.2 a água saiu e a ilha flutuava no céu; desde a 1.0.4
// (decisão do dono) é uma ilha no mar de novo (aguaDaIlha.js, só cenário): o penhasco desce para
// dentro da água e a beira continua segurando todo mundo. Desde a 0.20.65 (sem Cerrado e
// Caatinga) é uma arena só, de pedra e terra, com os dois chefes (a tela de missão mostra só o da
// fase) e mobs de todos os tipos. O desenho é gerado aqui (não vem do editor de mapa) e montado por mapaDeGrade.js.
import { criarMapaDeGrade } from './mapaDeGrade.js';
import { criarAguaDaIlha } from './aguaDaIlha.js';

const TAMANHO_DA_ARENA = 40; // quadradinhos de 1 m (a ilha inteira)
const RAIO_DA_ARENA = 14; // metros: o chão onde se luta (era 20)
const RAIO_DOS_MOBS = 9;
const QUANTIDADE_DE_MOBS_NA_ARENA = 10; // guardados; a maior onda chama 5 // metros: onde os mobs ficam guardados (as ondas os chamam)

// Obstáculos (versão 0.20.68, decisão do dono: para o tatu ricochetear): 4 blocos de rocha de
// 2x2 m e ALTURA_DOS_OBSTACULOS de altura, nas diagonais, a uns 6 m do meio. Mais altos que 1 m
// viram paredão (gradeDoMapa.js): ninguém passa andando, o tatu quica, as bolhas estouram. Ficam fora do caminho do início (sul) até os chefes (norte).
const ALTURA_DOS_OBSTACULOS = 2; // metros ('2' na grade)
const DISTANCIA_DOS_OBSTACULOS = 5; // quadradinhos do meio até o canto de dentro de cada bloco (nos dois eixos)
const LADO_DOS_OBSTACULOS = 2;

// O quadradinho (coluna, linha) é de um dos blocos de rocha?
function ehObstaculo(coluna, linha, meio) {
  const deslocamentoX = Math.abs(coluna + 0.5 - meio);
  const deslocamentoZ = Math.abs(linha + 0.5 - meio);
  const dentro = (deslocamento) => deslocamento > DISTANCIA_DOS_OBSTACULOS - LADO_DOS_OBSTACULOS && deslocamento < DISTANCIA_DOS_OBSTACULOS;
  return dentro(deslocamentoX) && dentro(deslocamentoZ);
}

// Um símbolo por quadradinho (gradeDoMapa.js): '0' chão, '2' rocha de 2 m, '~' vazio (o penhasco desce até o mar)
function desenharArena() {
  const meio = TAMANHO_DA_ARENA / 2;
  const linhas = [];
  for (let linha = 0; linha < TAMANHO_DA_ARENA; linha++) {
    let texto = '';
    for (let coluna = 0; coluna < TAMANHO_DA_ARENA; coluna++) {
      const distancia = Math.hypot(coluna + 0.5 - meio, linha + 0.5 - meio);
      if (distancia > RAIO_DA_ARENA) texto += '~';
      else texto += ehObstaculo(coluna, linha, meio) ? String(ALTURA_DOS_OBSTACULOS) : '0';
    }
    linhas.push(texto);
  }
  return linhas;
}

// Tipos de mob da arena, alternados na roda
const TIPOS_DOS_MOBS_DA_ARENA = ['seriema', 'sapoSaltador', 'tatu', 'sapoDeBolhas']; // o gavião saiu na versão 0.20.72 (decisão do dono)

// Pontos: o jogador no meio (um pouco ao sul, olhando para o norte), o chefe ao norte e os mobs numa roda em volta (todos ficam guardados até as ondas)
function marcarPontos(tiposDosMobs) {
  const meio = TAMANHO_DA_ARENA / 2;
  const pontos = [['inicio', meio, meio + 3], ['capelobo', meio, meio - 8]];
  const quantidade = QUANTIDADE_DE_MOBS_NA_ARENA;
  for (let i = 0; i < quantidade; i++) {
    const angulo = (i / quantidade) * Math.PI * 2;
    pontos.push([tiposDosMobs[i % tiposDosMobs.length], Math.round(meio + Math.sin(angulo) * RAIO_DOS_MOBS), Math.round(meio + Math.cos(angulo) * RAIO_DOS_MOBS)]);
  }
  return pontos;
}

const LINHAS_DA_ARENA = desenharArena();

export function criarArena() {
  const mapa = criarMapaDeGrade({
    id: 'arena',
    original: {
      andares: [{ base: 0, linhas: LINHAS_DA_ARENA }],
      pontos: marcarPontos(TIPOS_DOS_MOBS_DA_ARENA),
      temChefe: true,
    },
    relevoNatural: true,
  });
  // Ilha no mar de novo (versão 1.0.4, decisão do dono): a água é só cenário em volta
  const agua = criarAguaDaIlha();
  mapa.cena.add(agua.malha);
  const atualizarCenarioDoMapa = mapa.atualizarCenario;
  mapa.atualizarCenario = (posicaoDoJogador, segundosDoQuadro, camera) => {
    atualizarCenarioDoMapa(posicaoDoJogador, segundosDoQuadro, camera);
    agua.atualizar(segundosDoQuadro, mapa.cicloDoDia.lerNoite());
  };
  return mapa;
}
