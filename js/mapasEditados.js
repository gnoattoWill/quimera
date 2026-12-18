// Mapas editados no celular (editor de mapa, telaDoEditorDeMapa.js): guardados no localStorage,
// separados do save dos tanques. Cada mapa tem os andares (gradeDoMapa.js; o andar 0 é o chão
// e os de cima têm uma base em metros), cada um com as linhas de texto, e os pontos de jogo
// ([tipo, coluna, linha, andar]). As texturas saíram (decisão do dono): se um mapa guardado
// ainda tiver, elas são ignoradas.
// Mapa guardado com mais andares que o máximo (3): fica só com os de baixo, e os pontos dos
// andares que saíram descem para o andar 0.
// Se não houver cópia editada (ou ela estiver estragada), vale o desenho original do jogo.
// Cópias da metade do tamanho (antes da versão 0.20.9) são ampliadas ao ler (ampliarMapa.js).
import {
  PONTOS_DE_JOGO, validarLinhas, validarPontos, validarLinhasDoAndar, validarBase, MAXIMO_DE_ANDARES,
} from './gradeDoMapa.js';
import { ampliarMapa, FATOR_DE_AMPLIACAO } from './ampliarMapa.js';

// Mobs que saíram do jogo (versão 0.20.64, decisão do dono; o carcará já tinha saído na 0.20.50)
const MOBS_QUE_SAIRAM = ['carcara', 'ema', 'teiu', 'urubu'];

const CHAVE_DOS_MAPAS = 'quimera.mapas';
// Versões: 1 = só as linhas (tinha o bloco Parede '#'); 2 = linhas + pontos de jogo, sem parede;
// 3 = + texturas (mapas da versão 2 ficam sem textura); 4 = andares (etapa 19): o desenho
// antigo vira o andar 0
const VERSAO_DOS_MAPAS = 4;

// Leva um mapa guardado numa versão antiga para a atual
function migrarMapasAntigos(guardado, pontosOriginaisPorMapa) {
  if (guardado.versao === 1) {
    for (const [idDoMapa, linhas] of Object.entries(guardado.mapas)) {
      // A parede saiu; vira plataforma 3 (continua bloqueando, a não ser que ganhe uma rampa)
      guardado.mapas[idDoMapa] = {
        linhas: Array.isArray(linhas) ? linhas.map((linha) => String(linha).replaceAll('#', '3')) : linhas,
        pontos: pontosOriginaisPorMapa[idDoMapa] || [],
      };
    }
    guardado.versao = 2;
  }
  if (guardado.versao === 2) {
    // Texturas chegaram: os mapas antigos ficam sem textura (lerMapa completa o que faltar)
    guardado.versao = 3;
  }
  if (guardado.versao === 3) {
    // Andares chegaram: o desenho de antes vira o andar 0 (os pontos ficam no andar 0)
    for (const [idDoMapa, mapa] of Object.entries(guardado.mapas)) {
      if (!mapa) continue;
      guardado.mapas[idDoMapa] = { andares: [{ base: 0, linhas: mapa.linhas }], pontos: mapa.pontos };
    }
    guardado.versao = 4;
  }
  return guardado;
}

function lerTudo(pontosOriginaisPorMapa = {}) {
  try {
    const guardado = JSON.parse(localStorage.getItem(CHAVE_DOS_MAPAS));
    if (guardado && guardado.mapas && guardado.versao <= VERSAO_DOS_MAPAS) return migrarMapasAntigos(guardado, pontosOriginaisPorMapa);
  } catch {
    // texto estragado: começa do zero
  }
  return { versao: VERSAO_DOS_MAPAS, mapas: {} };
}

// Copia os andares (até o máximo), conferindo cada um; devolve null se algum estiver estragado.
export function conferirAndares(andares, colunas, quantidadeDeLinhas) {
  if (!Array.isArray(andares) || andares.length < 1) return null;
  const copia = [];
  for (let numero = 0; numero < Math.min(andares.length, MAXIMO_DE_ANDARES); numero++) {
    const andar = andares[numero];
    if (!andar) return null;
    const linhasValidas = numero === 0 ? validarLinhas(andar.linhas, colunas, quantidadeDeLinhas) : validarLinhasDoAndar(andar.linhas, colunas, quantidadeDeLinhas);
    if (!linhasValidas || (numero > 0 && !validarBase(andar.base))) return null;
    copia.push({ base: numero === 0 ? 0 : andar.base, linhas: andar.linhas.slice() });
  }
  return copia;
}

// O original de um mapa no formato com andares (aceita também o formato antigo { linhas })
function normalizarOriginal(original) {
  return original.andares ? original.andares : [{ base: 0, linhas: original.linhas }];
}

// Pontos de andares que não existem mais descem para o andar 0
function descerPontosSemAndar(pontos, quantidadeDeAndares) {
  return Array.isArray(pontos) ? pontos.map((ponto) => (Array.isArray(ponto) && (ponto[3] || 0) >= quantidadeDeAndares ? [ponto[0], ponto[1], ponto[2], 0] : ponto)) : pontos;
}

// O mapa: a cópia editada, se existir e for válida, senão o original.
// original: { andares: [{ base, linhas }], pontos, temChefe, pontosPermitidos } (ou { linhas, pontos }).
// Devolve { andares: [{ base, linhas }], pontos }.
export function lerMapa(idDoMapa, original) {
  const mapa = lerTudo({ [idDoMapa]: original.pontos }).mapas[idDoMapa];
  const andaresOriginais = normalizarOriginal(original);
  const colunas = andaresOriginais[0].linhas[0].length;
  const quantidadeDeLinhas = andaresOriginais[0].linhas.length;
  const temChefe = original.temChefe !== false;
  // Desenho original refeito (versaoDoDesenho mudou, ex.: Cerrado na versão 0.20.2): a cópia
  // feita em cima do desenho antigo deixa de valer (fica guardada, mas o jogo usa o novo)
  const copiaEhDoDesenhoAtual = (mapa?.versaoDoDesenho || 1) === (original.versaoDoDesenho || 1);
  if (mapa && copiaEhDoDesenhoAtual) {
    // Cópia feita antes dos mapas dobrarem de tamanho (versão 0.20.9): ampliada do mesmo jeito
    const ehDoTamanhoAntigo = mapa.andares?.[0]?.linhas?.length * FATOR_DE_AMPLIACAO === quantidadeDeLinhas
      && mapa.andares[0].linhas[0]?.length * FATOR_DE_AMPLIACAO === colunas && Array.isArray(mapa.pontos);
    if (ehDoTamanhoAntigo) Object.assign(mapa, ampliarMapa(mapa.andares, mapa.pontos.filter(Array.isArray)));
    const andares = conferirAndares(mapa.andares, colunas, quantidadeDeLinhas);
    let pontos = andares && descerPontosSemAndar(mapa.pontos, andares.length);
    // Cópia feita antes do chefe chegar (ex.: Caatinga antes da Mula): ganha o chefe do original
    const ehChefe = (ponto) => Array.isArray(ponto) && PONTOS_DE_JOGO[ponto[0]]?.ehChefe;
    if (temChefe && Array.isArray(pontos) && !pontos.some(ehChefe)) pontos = [...pontos, ...original.pontos.filter(ehChefe)];
    // Carcará (virou urubu na 0.20.50), ema, teiú e urubu saíram na versão 0.20.64: os pontos
    // deles na cópia somem (o resto da cópia continua valendo)
    if (Array.isArray(pontos)) pontos = pontos.filter((ponto) => !(Array.isArray(ponto) && MOBS_QUE_SAIRAM.includes(ponto[0])));
    if (andares && validarPontos(pontos, colunas, quantidadeDeLinhas, andares.length, temChefe, original.pontosPermitidos)) {
      return { andares, pontos: pontos.map((ponto) => ponto.slice()) };
    }
  }
  return { andares: conferirAndares(andaresOriginais, colunas, quantidadeDeLinhas), pontos: original.pontos.map((ponto) => ponto.slice()) };
}

// andares: [{ base, linhas }]
// versaoDoDesenho: a do desenho original sobre o qual a cópia foi feita (ver lerMapa)
export function guardarMapa(idDoMapa, andares, pontos, versaoDoDesenho = 1) {
  const tudo = lerTudo();
  tudo.mapas[idDoMapa] = {
    versaoDoDesenho,
    andares: andares.map((andar) => ({ base: andar.base, linhas: andar.linhas.slice() })),
    pontos: pontos.map((ponto) => ponto.slice()),
  };
  tudo.versao = VERSAO_DOS_MAPAS;
  localStorage.setItem(CHAVE_DOS_MAPAS, JSON.stringify(tudo));
}

// Volta ao desenho original do jogo
export function apagarMapaEditado(idDoMapa) {
  const tudo = lerTudo();
  delete tudo.mapas[idDoMapa];
  localStorage.setItem(CHAVE_DOS_MAPAS, JSON.stringify(tudo));
}
