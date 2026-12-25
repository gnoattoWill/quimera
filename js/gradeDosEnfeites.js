// A grade da decoração (versão 1.0.56, pedido do dono: "decorações ajustáveis no hub e casa com um
// sistema em grade"; GDD 9.0.56). Só as contas: onde ficam os quadradinhos, quais estão livres e se um
// enfeite cabe. Quem mostra e arrasta é arrumadorDeEnfeites.js; o que há para pôr, decoracao.js.
//
// Superfícies: a ilha, e no quarto o chão, a parede de trás e o teto. Cada uma tem colunas (x) e
// linhas (z; na parede, y, de baixo para cima). Um enfeite ocupa [largura, fundo] quadradinhos, e o
// lugar dele é o canto: { coluna, linha, giro }, com giro de 0 a 3 (quartos de volta).
import { LUGARES_DA_DECORACAO, LUGARES_DO_QUARTO, lerArrumados } from './decoracao.js';
import { COMECO_DE_CASA, FIM_DE_CASA, Z_DA_TRILHA } from './ilhaDeCasa.js';
import { acharBloco, lerMapa } from './gradeDeBlocos.js';
import { obterMapa } from './mapasDoDono.js';
import { LUGAR_DA_CABANA, LUGAR_DA_OSTRA, LUGAR_DA_PLACA } from './hub.js';
import { MORADORES } from './moradores.js';
import { LUGAR_DA_GARRAFA, LUGAR_DELA_EM_CASA } from './correio.js';
import { PES_DO_VARAL } from './modelosDaDecoracao.js';

const DO_MEIO_ATE_A_BEIRA = 6.6; // metros de grama onde se pode pôr enfeite
const CASA = LUGAR_DA_CABANA;

// Onde não se põe nada. Círculos [x, z, raio] e retângulos [xMenor, xMaior, zMenor, zMaior].
// Quem ainda não foi solto já tem o lugar guardado. As pedras e os coqueiros vêm do mapa da casa (lerCasa)
export const CIRCULOS_DA_ILHA = [
  [CASA.x, CASA.z, 2.5],
  [LUGAR_DA_PLACA.x, LUGAR_DA_PLACA.z, 0.6],
  [LUGAR_DA_OSTRA.x, LUGAR_DA_OSTRA.z, 1],
  [LUGAR_DA_GARRAFA.x, LUGAR_DA_GARRAFA.z, 0.5], [LUGAR_DELA_EM_CASA.x, LUGAR_DELA_EM_CASA.z, 0.6],
  ...MORADORES.filter(({ lugar }) => lugar).map(({ lugar }) => [lugar.x, lugar.z, 0.7]),
  ...PES_DO_VARAL.map(([x, z]) => [x, z, 0.3]),
];
const RETANGULOS_DA_ILHA = [
  [COMECO_DE_CASA - 1, FIM_DE_CASA + 1, Z_DA_TRILHA - 0.7, Z_DA_TRILHA + 0.7], // a trilha...
  [CASA.x - 0.9, CASA.x + 0.9, CASA.z, Z_DA_TRILHA], [-0.9, 0.9, -10, Z_DA_TRILHA], // ...até a porta e a passagem
  // Na frente de quem se toca, para nada tapar
  [LUGAR_DA_OSTRA.x - 0.5, LUGAR_DA_OSTRA.x + 0.5, LUGAR_DA_OSTRA.z, Z_DA_TRILHA],
];
// O mapa da casa: { circulos, temChao(x, z) }. Refeito só quando o dono muda o desenho (editorDeMapas.js)
let casaLida = null;
function lerCasa() {
  const mapa = obterMapa('casa');
  if (casaLida?.mapa !== mapa) {
    const { grade } = lerMapa(mapa);
    casaLida = {
      mapa,
      circulos: [...CIRCULOS_DA_ILHA, ...mapa.coqueiros.map(([x, z]) => [x, z, 0.45]), ...mapa.pedras.map(([x, z, tamanho]) => [x, z, tamanho])],
      temChao: (x, z) => grade.tem(acharBloco(x), acharBloco(z)),
    };
  }
  return casaLida;
}
// No quarto: a entrada (os tapetes podem)
const RETANGULOS_DO_QUARTO = [[-1, 1, 1.5, 3]];
const JANELAS = [[-3.95, -2.5, 1.25, 2.55], [2.5, 3.95, 1.25, 2.55]]; // com a moldura

const limitar = (valor, menor, maior) => Math.min(maior, Math.max(menor, valor));
function estaBloqueado(circulos, retangulos, x, z, celula) {
  const FOLGA = 0.02;
  return retangulos.some(([x0, x1, z0, z1]) => x + celula > x0 + FOLGA && x < x1 - FOLGA && z + celula > z0 + FOLGA && z < z1 - FOLGA)
    || circulos.some(([meioX, meioZ, raio]) => Math.hypot(limitar(meioX, x, x + celula) - meioX, limitar(meioZ, z, z + celula) - meioZ) < raio);
}
const naBeiraDaIlha = (x, z) => Math.hypot(x - limitar(x, COMECO_DE_CASA, FIM_DE_CASA), z) > DO_MEIO_ATE_A_BEIRA;

// podeUsar(x, y do canto, camada): se o quadradinho existe para esta camada
export const SUPERFICIES = {
  ilha: {
    celula: 1, x: -16, y: -7, colunas: 32, linhas: 13, podeGirar: true,
    podeUsar: (x, z) => !naBeiraDaIlha(x + 0.5, z + 0.5) && lerCasa().temChao(x + 0.5, z + 0.5) && !estaBloqueado(lerCasa().circulos, RETANGULOS_DA_ILHA, x, z, 1),
  },
  // Quarto maior desde a versão 1.0.62; os lugares guardados antes andam junto (decoracao.js)
  quarto: {
    celula: 0.5, x: -4.5, y: -4, colunas: 18, linhas: 14, podeGirar: true,
    podeUsar: (x, z, camada) => camada === 'tapete' || !estaBloqueado([], RETANGULOS_DO_QUARTO, x, z, 0.5),
  },
  parede: { celula: 0.25, x: -4.5, y: 0.85, colunas: 36, linhas: 8, podeGirar: false, podeUsar: (x, y) => !estaBloqueado([], JANELAS, x, y, 0.25) },
  teto: { celula: 0.5, x: -4.5, y: -3.8, colunas: 18, linhas: 14, podeGirar: false, podeUsar: () => true },
};

// ---------- Quem é quem ----------

// Tudo o que é solto: id -> a opção de decoracao.js com o lugar da loja dela
const SOLTOS = new Map();
for (const lugar of [...LUGARES_DA_DECORACAO, ...LUGARES_DO_QUARTO]) {
  if (!lugar.superficie) continue;
  for (const opcao of lugar.opcoes) SOLTOS.set(opcao.id, { ...opcao, superficie: lugar.superficie, camada: lugar.camada ?? 'movel', inicio: lugar.inicio, lugarDaLoja: lugar.id });
}
export const acharSolto = (id) => SOLTOS.get(id);
export const listarCopias = (id) => Array.from({ length: SOLTOS.get(id).quantidade ?? 1 }, (_, i) => id + '#' + (i + 1));
export const lerIdDaCopia = (copia) => copia.split('#')[0];

// ---------- Contas ----------

const medirLados = ({ tamanho: [largura, fundo] }, giro) => (giro % 2 ? [fundo, largura] : [largura, fundo]);
// O meio do enfeite, em metros
export function medirCentro(id, { coluna, linha, giro }) {
  const solto = SOLTOS.get(id);
  const { celula, x, y } = SUPERFICIES[solto.superficie];
  const [largura, fundo] = medirLados(solto, giro);
  return { x: x + (coluna + largura / 2) * celula, y: y + (linha + fundo / 2) * celula, largura: largura * celula, fundo: fundo * celula };
}
// O lugar com o meio mais perto de (x, y), sem sair da grade
export function encaixar(id, x, y, giro) {
  const solto = SOLTOS.get(id);
  const superficie = SUPERFICIES[solto.superficie];
  const [largura, fundo] = medirLados(solto, giro);
  return {
    coluna: limitar(Math.round((x - superficie.x) / superficie.celula - largura / 2), 0, superficie.colunas - largura),
    linha: limitar(Math.round((y - superficie.y) / superficie.celula - fundo / 2), 0, superficie.linhas - fundo),
    giro,
  };
}
// Os quadradinhos livres para um enfeite: [linha * colunas + coluna] -> 1. arrumados: { copia: lugar }
export function marcarLivres(idDaSuperficie, camada, arrumados, menosEsta) {
  const { celula, x, y, colunas, linhas, podeUsar } = SUPERFICIES[idDaSuperficie];
  const livres = new Uint8Array(colunas * linhas);
  for (let linha = 0; linha < linhas; linha++) for (let coluna = 0; coluna < colunas; coluna++) livres[linha * colunas + coluna] = podeUsar(x + coluna * celula, y + linha * celula, camada) ? 1 : 0;
  for (const [copia, lugar] of Object.entries(arrumados)) {
    const solto = SOLTOS.get(lerIdDaCopia(copia));
    if (copia === menosEsta || !solto || solto.superficie !== idDaSuperficie || solto.camada !== camada) continue;
    const [largura, fundo] = medirLados(solto, lugar.giro);
    for (let j = 0; j < fundo; j++) for (let i = 0; i < largura; i++) livres[(lugar.linha + j) * colunas + lugar.coluna + i] = 0;
  }
  return livres;
}
export function cabeAqui(id, { coluna, linha, giro }, livres) {
  const solto = SOLTOS.get(id);
  const { colunas, linhas } = SUPERFICIES[solto.superficie];
  const [largura, fundo] = medirLados(solto, giro);
  if (coluna < 0 || linha < 0 || coluna + largura > colunas || linha + fundo > linhas) return false;
  for (let j = 0; j < fundo; j++) for (let i = 0; i < largura; i++) if (!livres[(linha + j) * colunas + coluna + i]) return false;
  return true;
}
// O lugar livre mais perto de (x, y), ou null
export function acharLugarLivre(id, x, y, giro, livres, distanciaMaxima = Infinity) {
  const { colunas, linhas } = SUPERFICIES[SOLTOS.get(id).superficie];
  let melhor = null;
  let menorDistancia = distanciaMaxima;
  for (let linha = 0; linha < linhas; linha++) {
    for (let coluna = 0; coluna < colunas; coluna++) {
      const lugar = { coluna, linha, giro };
      const centro = medirCentro(id, lugar);
      const distancia = Math.hypot(centro.x - x, centro.y - y);
      if (distancia < menorDistancia && cabeAqui(id, lugar, livres)) {
        menorDistancia = distancia;
        melhor = lugar;
      }
    }
  }
  return melhor;
}

// Primeira vez com a grade: o que estava em cada lugar (ou o de graça) fica onde estava
function prepararArrumacao(montados) {
  const arrumados = {};
  for (const lugar of [...LUGARES_DA_DECORACAO, ...LUGARES_DO_QUARTO]) {
    const id = lugar.superficie && (montados[lugar.id] ?? lugar.opcoes.find(({ preco }) => preco === 0)?.id);
    if (!id || !SOLTOS.has(id)) continue;
    for (const copia of listarCopias(id)) {
      const achado = acharLugarLivre(id, ...lugar.inicio, 0, marcarLivres(lugar.superficie, lugar.camada ?? 'movel', arrumados));
      if (achado) arrumados[copia] = achado;
    }
  }
  return arrumados;
}
// Versão 1.0.77: a ilha passou de 4 partes para 3, e cada enfeite foi junto com a parte dele. O que caiu
// num lugar ocupado vai para o mais perto que estiver livre; sem nenhum perto, volta para guardado
const COLUNAS_ANTES_DO_ZERO = 34; // a grade antiga começava em x = -34
const DISTANCIA_PARA_ACOMODAR = 5; // metros
function levarParaATresPartes(arrumados) {
  const daIlha = Object.entries(arrumados).filter(([copia]) => SOLTOS.get(lerIdDaCopia(copia))?.superficie === 'ilha');
  for (const [copia] of daIlha) delete arrumados[copia];
  for (const [copia, lugar] of daIlha) {
    const { id, tamanho } = SOLTOS.get(lerIdDaCopia(copia));
    const xDeAntes = lugar.coluna + medirLados({ tamanho }, lugar.giro)[0] / 2 - COLUNAS_ANTES_DO_ZERO;
    // Casa, Praça, Ostra (agora na Praia) e Praia: quantos metros cada uma andou
    const andou = xDeAntes < -22.5 ? 18 : xDeAntes < -13.5 ? 27 : xDeAntes < -4.5 ? 9 : 0;
    const novo = { ...lugar, coluna: lugar.coluna - COLUNAS_ANTES_DO_ZERO + andou - SUPERFICIES.ilha.x };
    const centro = medirCentro(id, novo);
    const achado = acharLugarLivre(id, centro.x, centro.y, lugar.giro, marcarLivres('ilha', SOLTOS.get(id).camada, arrumados), DISTANCIA_PARA_ACOMODAR);
    if (achado) arrumados[copia] = achado;
  }
}
// O que está à vista agora, do save. Um lugar que não vale mais (a grade mudou) volta para guardado
export function lerArrumacao() {
  const validos = {};
  for (const [copia, lugar] of Object.entries(lerArrumados(prepararArrumacao, levarParaATresPartes))) {
    const solto = SOLTOS.get(lerIdDaCopia(copia));
    if (solto && cabeAqui(solto.id, lugar, marcarLivres(solto.superficie, solto.camada, validos))) validos[copia] = lugar;
  }
  return validos;
}
