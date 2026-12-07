// Mapas editados no celular (editor de mapa, telaDoEditorDeMapa.js): guardados no localStorage,
// separados do save dos tanques. Cada mapa tem as linhas de texto da grade (gradeDoMapa.js), os
// pontos de jogo ([tipo, coluna, linha]) e as texturas dos topos (texturasDoMapa.js).
// Se não houver cópia editada (ou ela estiver estragada), vale o desenho original do jogo.
import { validarLinhas, validarPontos } from './gradeDoMapa.js';
import { validarTexturas, criarTexturasVazias, limparTexturasAntigas } from './texturasDoMapa.js';

const CHAVE_DOS_MAPAS = 'quimera.mapas';
// Versões: 1 = só as linhas (tinha o bloco Parede '#'); 2 = linhas + pontos de jogo, sem parede;
// 3 = + texturas (mapas da versão 2 ficam sem textura)
const VERSAO_DOS_MAPAS = 3;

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

// O mapa: a cópia editada, se existir e for válida, senão o original.
// original: { linhas, pontos, texturas (opcional) }. Devolve { linhas, pontos, texturas }.
export function lerMapa(idDoMapa, original) {
  const mapa = lerTudo({ [idDoMapa]: original.pontos }).mapas[idDoMapa];
  const colunas = original.linhas[0].length;
  const quantidadeDeLinhas = original.linhas.length;
  // Texturas que saíram do jogo (tijolo, madeira, lama, folhas) viram "sem textura"
  const texturasOuVazias = (texturas) => {
    const limpas = Array.isArray(texturas) ? limparTexturasAntigas(texturas) : texturas;
    return validarTexturas(limpas, colunas, quantidadeDeLinhas) ? limpas : criarTexturasVazias(colunas, quantidadeDeLinhas);
  };
  if (mapa && validarLinhas(mapa.linhas, colunas, quantidadeDeLinhas) && validarPontos(mapa.pontos, colunas, quantidadeDeLinhas)) {
    return { linhas: mapa.linhas.slice(), pontos: mapa.pontos.map((ponto) => ponto.slice()), texturas: texturasOuVazias(mapa.texturas) };
  }
  return { linhas: original.linhas.slice(), pontos: original.pontos.map((ponto) => ponto.slice()), texturas: texturasOuVazias(original.texturas) };
}

export function guardarMapa(idDoMapa, linhas, pontos, texturas) {
  const tudo = lerTudo();
  tudo.mapas[idDoMapa] = { linhas: linhas.slice(), pontos: pontos.map((ponto) => ponto.slice()), texturas: texturas.slice() };
  localStorage.setItem(CHAVE_DOS_MAPAS, JSON.stringify(tudo));
}

// Volta ao desenho original do jogo
export function apagarMapaEditado(idDoMapa) {
  const tudo = lerTudo();
  delete tudo.mapas[idDoMapa];
  localStorage.setItem(CHAVE_DOS_MAPAS, JSON.stringify(tudo));
}
