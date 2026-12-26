// O caminho dos bichos nas ilhas de blocos (versão 1.1.8): com pedras sorteadas e a beira que entra e sai, ir sempre em
// linha reta fazia um bicho em cada dez travar. Com o caminho livre ele segue reto; com algo na frente, vai de bloco em
// bloco: a conta sai do alvo e numera os blocos por quantos passos faltam, e o bicho sempre desce para o número menor.
import { acharDirecaoDoCaminho, ehLivre, FOLGA_DO_CORPO, obterIlhaDeBlocosEm, obterSolidos } from './terreno.js';
import { acharBloco, TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';

const LADO = 13; // blocos, com a volta vazia da grade
const MEIO = (LADO - 1) / 2;
const LONGE = 255;
const VIZINHOS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // os retos primeiro
const lerIndice = (coluna, linha) => (linha + MEIO) * LADO + coluna + MEIO;
const estaNaGrade = (coluna, linha) => Math.abs(coluna) <= MEIO && Math.abs(linha) <= MEIO;

// Guardados entre um quadro e outro: os blocos livres (até uma pedra quebrar) e os passos (até o alvo mudar de bloco)
const livres = new Uint8Array(LADO * LADO);
const passos = new Uint8Array(LADO * LADO);
const fila = new Uint8Array(LADO * LADO);
let ilhaDaConta = null;
let solidosDaConta = null;
let blocosDaConta = null;
let alvoDaConta = -1;

function acharBlocosLivres(ilha) {
  for (let linha = -MEIO; linha <= MEIO; linha++) {
    for (let coluna = -MEIO; coluna <= MEIO; coluna++) {
      livres[lerIndice(coluna, linha)] = ilha.grade.tem(coluna, linha) && ehLivre(ilha.x + coluna * TAMANHO_DO_BLOCO, ilha.z + linha * TAMANHO_DO_BLOCO) ? 1 : 0;
    }
  }
}
// Na diagonal, só com os dois lados livres
const daParaPassar = (coluna, linha, deX, deZ) => estaNaGrade(coluna + deX, linha + deZ) && livres[lerIndice(coluna + deX, linha + deZ)] === 1
  && (deX === 0 || deZ === 0 || (livres[lerIndice(coluna + deX, linha)] === 1 && livres[lerIndice(coluna, linha + deZ)] === 1));

function contarPassos(colunaDoAlvo, linhaDoAlvo) {
  passos.fill(LONGE);
  passos[lerIndice(colunaDoAlvo, linhaDoAlvo)] = 0;
  fila[0] = lerIndice(colunaDoAlvo, linhaDoAlvo);
  let total = 1;
  for (let i = 0; i < total; i++) {
    const coluna = (fila[i] % LADO) - MEIO;
    const linha = Math.floor(fila[i] / LADO) - MEIO;
    for (const [deX, deZ] of VIZINHOS) {
      if (!daParaPassar(coluna, linha, deX, deZ)) continue;
      const indice = lerIndice(coluna + deX, linha + deZ);
      if (passos[indice] !== LONGE) continue;
      passos[indice] = passos[fila[i]] + 1;
      fila[total++] = indice;
    }
  }
}

// A linha reta passa por uma pedra ou pelo mar?
function temAlgoNoCaminho(ilha, deX, deZ, ateX, ateZ) {
  const comprimento = Math.hypot(ateX - deX, ateZ - deZ);
  const direcaoX = (ateX - deX) / comprimento;
  const direcaoZ = (ateZ - deZ) / comprimento;
  for (const solido of solidosDaConta) {
    const avanco = (solido.x - deX) * direcaoX + (solido.z - deZ) * direcaoZ;
    if (avanco <= 0 || avanco > comprimento) continue;
    if (Math.abs((solido.x - deX) * direcaoZ - (solido.z - deZ) * direcaoX) < solido.raio + FOLGA_DO_CORPO) return true;
  }
  for (let metros = 0.5; metros < comprimento; metros += 0.5) {
    if (!ilha.grade.temEm(deX + direcaoX * metros - ilha.x, deZ + direcaoZ * metros - ilha.z)) return true;
  }
  return false;
}

// Para onde andar, de um ponto a outro da mesma ilha. Escreve a direção (sem tamanho fixo) em saida.x e saida.z
export function acharCaminhoPelosBlocos(deX, deZ, ateX, ateZ, saida) {
  saida.x = ateX - deX;
  saida.z = ateZ - deZ;
  const ilha = obterIlhaDeBlocosEm(deX, deZ);
  if (!ilha || Math.hypot(saida.x, saida.z) < 0.5) return saida;
  const colunaDoAlvo = acharBloco(ateX - ilha.x);
  const linhaDoAlvo = acharBloco(ateZ - ilha.z);
  if (!estaNaGrade(colunaDoAlvo, linhaDoAlvo)) return saida;
  if (ilha !== ilhaDaConta || solidosDaConta !== obterSolidos() || blocosDaConta !== ilha.grade.blocos) {
    ilhaDaConta = ilha;
    solidosDaConta = obterSolidos(); // a lista é outra quando uma pedra quebra
    blocosDaConta = ilha.grade.blocos; // idem, quando um bloco do navio cai
    acharBlocosLivres(ilha);
    alvoDaConta = -1;
  }
  if (!temAlgoNoCaminho(ilha, deX, deZ, ateX, ateZ)) return saida;
  const alvo = lerIndice(colunaDoAlvo, linhaDoAlvo);
  if (alvo !== alvoDaConta) {
    alvoDaConta = alvo;
    contarPassos(colunaDoAlvo, linhaDoAlvo);
  }
  // Dos blocos em volta, o que está mais perto do alvo. (O bloco dele pode estar tomado: ele foi empurrado para lá)
  const coluna = acharBloco(deX - ilha.x);
  const linha = acharBloco(deZ - ilha.z);
  let menor = Math.min(LONGE, passos[lerIndice(coluna, linha)]);
  let menorDistancia = Infinity;
  if (menor === 0) return acharDirecaoDoCaminho(deX, deZ, ateX, ateZ, saida); // no mesmo bloco: passa ao lado da pedra
  for (const [ladoX, ladoZ] of VIZINHOS) {
    if (!estaNaGrade(coluna + ladoX, linha + ladoZ)) continue;
    const indice = lerIndice(coluna + ladoX, linha + ladoZ);
    if (passos[indice] === LONGE || passos[indice] > menor || (indice !== alvo && !daParaPassar(coluna, linha, ladoX, ladoZ))) continue;
    const paraX = ilha.x + (coluna + ladoX) * TAMANHO_DO_BLOCO - deX;
    const paraZ = ilha.z + (linha + ladoZ) * TAMANHO_DO_BLOCO - deZ;
    const distancia = Math.hypot(paraX, paraZ);
    if (passos[indice] === menor && distancia >= menorDistancia) continue;
    menor = passos[indice];
    menorDistancia = distancia;
    saida.x = paraX;
    saida.z = paraZ;
  }
  // Ainda pode haver um canto de pedra até lá
  return acharDirecaoDoCaminho(deX, deZ, deX + saida.x, deZ + saida.z, saida);
}
