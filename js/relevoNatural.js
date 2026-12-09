// Relevo natural (versões 0.19.11 e 0.19.12, GDD 13.1.3), em todos os mapas de grade: o 3D de um mapa de grade com cara de terreno de
// verdade, no lugar dos blocos retos de malhaDaGrade.js. A grade continua sendo a base (editor,
// colisão, andares); muda só o desenho gerado a partir dela.
// - Encostas: vizinhos com diferença de até 1 m viram morro (as alturas suavizadas vêm de
//   prepararRelevoNatural, em gradeDoMapa.js, e valem também para os pés: terreno.js).
// - Paredões: diferença maior vira parede de rocha irregular: pontos tortos, faixas quebradas e
//   uma beirada saliente no topo. A colisão continua na linha reta da grade (o desenho sai no
//   máximo uns 20 cm dela).
// - Chão: sem quadriculado; manchas de grama, capim seco, terra e areia com transição suave (cor
//   nos vértices, tingindo a textura clara de texturasDoRelevo.js).
// - Água (0.19.12): lâmina lisa um pouco abaixo do chão; o fundo desce e a margem fica
//   arredondada. A cor vai da rasa à funda aos poucos.
// - Detalhes (rocha torta, beirada, pontas, manchas): porcentagens do editor (detalhesDoRelevo.js).
// - Andares de cima: blocos viram rocha flutuante com o fundo em pontas; pontes viram pontes de
//   ferro (chapas rebitadas; vigas e cano ficam na decoração).
// - Decoração automática (decoracaoDoRelevo.js) usa as listas que saem daqui.
// Desempenho: tudo vira poucas malhas (chão, rocha, ferro, água), cada uma um pedido de desenho.
import * as THREE from 'three';
import {
  TIPOS_DE_BLOCO, TRIANGULOS_DO_QUADRADINHO, POSICAO_DOS_PONTOS, DIFERENCA_MAXIMA_DA_ENCOSTA,
  obterAlturaDoPonto, medirCantosDaGrade, NIVEL_DA_AGUA_NO_RELEVO, FUNDO_DA_AGUA_FUNDA_NO_RELEVO,
} from './gradeDoMapa.js';
import { ALTURA_DO_TETO_DAS_CAVERNAS, ALTURA_DE_BAIXO_DO_TETO } from './malhaDaGrade.js';

// Detalhes configuráveis no editor (detalhesDoRelevo.js): 1 = 100%. Valem para o mapa sendo montado.
let detalhes = { rochaTorta: 1, beirada: 1, pontas: 1, terra: 1, areia: 1 };

// Paredão de rocha: faixas de pedra a cada tantos metros de altura e quanto os pontos entortam
// (versão 0.19.12: menos faixas, mais cartunesco)
const ALTURA_DA_FAIXA_DE_ROCHA = 1.1;
const TORTO_DA_ROCHA = 0.12; // metros para os lados
const TORTO_DA_ROCHA_PARA_CIMA = 0.1; // metros para cima/baixo (só no meio da parede)
const BEIRADA_PARA_FORA = 0.1; // o topo do paredão sai para fora...
const ALTURA_DA_BEIRADA = 0.3; // ...e logo abaixo dele a rocha entra, como uma aba
const BEIRADA_PARA_DENTRO = 0.07;
// Fundo das plataformas no ar: pontas de rocha para baixo
const PONTA_MINIMA = 0.3;
const PONTA_POR_VIZINHO = 0.1; // quanto mais no meio da plataforma, mais funda a ponta
const PONTA_MAXIMA = 1.2;
const FOLGA_EMBAIXO_DA_PONTA = 0.3; // a ponta não chega perto do que estiver embaixo
const REPETICAO_DA_TEXTURA = 0.5; // a textura repete a cada 2 m

// Cores (em sRGB, como no resto do jogo; o Three converte)
const COR_DA_GRAMA = new THREE.Color(0x6f9a3a);
const COR_DO_CAPIM_SECO = new THREE.Color(0xc2ad55);
const COR_DA_TERRA = new THREE.Color(0x8a5a3a);
const COR_DA_AREIA = new THREE.Color(0xe2c58e);
const COR_DA_TRILHA = new THREE.Color(0xa0744a); // rampas: terra batida
const COR_DA_ROCHA = new THREE.Color(0x8c786a);
const COR_DA_ROCHA_ESCURA = new THREE.Color(0x5e4e48);
const COR_DO_FERRO = new THREE.Color(0x6a5a50);
const COR_DO_FERRO_ENFERRUJADO = new THREE.Color(0x8a5a3a);
const COR_DA_AGUA_RASA = new THREE.Color(0x5cbcaa);
const COR_DA_AGUA_FUNDA = new THREE.Color(0x24606a);
const COR_DO_CHAO_DA_CAVERNA = new THREE.Color(0x4a3638);
const COR_DO_TETO = new THREE.Color(0x6e5a52);
const COR_DA_MARGEM = new THREE.Color(0xb89a6a); // areia molhada onde o chão entra na água
const COR_DO_FUNDO_DA_AGUA = new THREE.Color(0x6a5a3a);

// Paleta do bioma (biomas.js): as cores acima são as do Cerrado; cada mapa pode trocar algumas.
// As cores são objetos reaproveitados: aplicarPaleta muda o valor deles antes de montar o relevo.
const CORES_DA_PALETA = {
  grama: COR_DA_GRAMA, capimSeco: COR_DO_CAPIM_SECO, terra: COR_DA_TERRA, areia: COR_DA_AREIA, trilha: COR_DA_TRILHA,
  rocha: COR_DA_ROCHA, rochaEscura: COR_DA_ROCHA_ESCURA, ferro: COR_DO_FERRO, ferroEnferrujado: COR_DO_FERRO_ENFERRUJADO,
  aguaRasa: COR_DA_AGUA_RASA, aguaFunda: COR_DA_AGUA_FUNDA, chaoDaCaverna: COR_DO_CHAO_DA_CAVERNA, teto: COR_DO_TETO,
  margem: COR_DA_MARGEM, fundoDaAgua: COR_DO_FUNDO_DA_AGUA,
};
const CORES_DO_CERRADO = Object.fromEntries(Object.entries(CORES_DA_PALETA).map(([nome, cor]) => [nome, cor.getHex()]));
function aplicarPaleta(paleta = {}) {
  for (const [nome, cor] of Object.entries(CORES_DA_PALETA)) cor.setHex(paleta[nome] ?? CORES_DO_CERRADO[nome]);
}

// ---------- Ruído (manchas suaves e naturais, sempre iguais para a mesma posição) ----------
function sortearNoPonto(inteiroX, inteiroZ, semente) {
  let valor = Math.imul(inteiroX, 374761393) + Math.imul(inteiroZ, 668265263) + Math.imul(semente, 1442695041);
  valor = Math.imul(valor ^ (valor >>> 13), 1274126177);
  return ((valor ^ (valor >>> 16)) >>> 0) / 4294967296;
}
// Ruído de valor: sorteia um número em cada ponto inteiro e mistura suave entre eles (0 a 1)
export function medirRuido(x, z, semente = 0) {
  const inteiroX = Math.floor(x);
  const inteiroZ = Math.floor(z);
  const fracaoX = x - inteiroX;
  const fracaoZ = z - inteiroZ;
  const suaveX = fracaoX * fracaoX * (3 - 2 * fracaoX);
  const suaveZ = fracaoZ * fracaoZ * (3 - 2 * fracaoZ);
  const a = sortearNoPonto(inteiroX, inteiroZ, semente);
  const b = sortearNoPonto(inteiroX + 1, inteiroZ, semente);
  const c = sortearNoPonto(inteiroX, inteiroZ + 1, semente);
  const d = sortearNoPonto(inteiroX + 1, inteiroZ + 1, semente);
  return a + (b - a) * suaveX + (c - a) * suaveZ + (a - b - c + d) * suaveX * suaveZ;
}
// Número sorteado fixo para um ponto qualquer (decoração)
export function sortearNaPosicao(x, z, semente) {
  return sortearNoPonto(Math.round(x * 97), Math.round(z * 89), semente);
}

const transicao = (inicio, fim, valor) => {
  const t = Math.min(1, Math.max(0, (valor - inicio) / (fim - inicio)));
  return t * t * (3 - 2 * t);
};

// Cor do chão num ponto: grama (mais seca no alto), manchas grandes de terra e de areia, e areia
// molhada na margem da água. As manchas grandes e poucas deixam o chão mais cartunesco.
function calcularCorDoChao(x, y, z, saida) {
  const manchaDeTerra = medirRuido(x * 0.09, z * 0.09, 1) * 0.8 + medirRuido(x * 0.3, z * 0.3, 2) * 0.2;
  const manchaDeAreia = medirRuido(x * 0.12 + 40, z * 0.12, 3);
  saida.copy(COR_DA_GRAMA).lerp(COR_DO_CAPIM_SECO, Math.min(1, transicao(0.4, 0.7, medirRuido(x * 0.15, z * 0.15, 4)) * 0.6 + Math.max(0, y) * 0.08));
  // Quanto maior o detalhe, maior a parte do chão coberta pela mancha (0% = nenhuma)
  const limiteDaTerra = 0.3 * detalhes.terra;
  if (limiteDaTerra > 0) saida.lerp(COR_DA_TERRA, transicao(limiteDaTerra + 0.06, limiteDaTerra - 0.06, manchaDeTerra));
  const limiteDaAreia = 1 - 0.27 * detalhes.areia;
  if (detalhes.areia > 0) saida.lerp(COR_DA_AREIA, transicao(limiteDaAreia - 0.05, limiteDaAreia + 0.05, manchaDeAreia));
  if (y < 0) saida.lerp(COR_DA_MARGEM, transicao(0, NIVEL_DA_AGUA_NO_RELEVO - 0.05, y));
  if (y < NIVEL_DA_AGUA_NO_RELEVO - 0.1) saida.lerp(COR_DO_FUNDO_DA_AGUA, transicao(NIVEL_DA_AGUA_NO_RELEVO - 0.1, NIVEL_DA_AGUA_NO_RELEVO - 0.4, y));
  return saida;
}

// Cor da rocha: faixas (camadas) mais claras e mais escuras, mais escura embaixo
function calcularCorDaRocha(x, y, z, saida) {
  const faixa = 0.5 + 0.5 * Math.sin(y * 3.1 + medirRuido(x * 0.7, z * 0.7, 5) * 2.5);
  saida.copy(COR_DA_ROCHA_ESCURA).lerp(COR_DA_ROCHA, 0.45 + faixa * 0.4 + medirRuido(x * 1.3 + y, z * 1.3 - y, 6) * 0.15);
  return saida;
}

// ---------- Lista de triângulos de um material (posição, textura e cor por vértice) ----------
// abaixoDe: triângulo com os 3 pontos abaixo desta altura não é desenhado (fica escondido
// embaixo da água, que não é transparente)
function criarListaDeTriangulos(calcularCor, abaixoDe = -Infinity) {
  const posicoes = [];
  const coordenadasDaTextura = [];
  const cores = [];
  const vetorA = new THREE.Vector3();
  const vetorB = new THREE.Vector3();
  const cor = new THREE.Color();
  return {
    posicoes,
    // Triângulo com a frente virada para a normal pedida. tipoDeTextura: 'chao' (de cima) ou
    // 'parede' (de lado, ao longo da parede)
    adicionarTriangulo(p0, p1, p2, normalX, normalY, normalZ, tipoDeTextura = 'chao') {
      if (p0[1] < abaixoDe && p1[1] < abaixoDe && p2[1] < abaixoDe) return;
      vetorA.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      vetorB.set(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]);
      vetorA.cross(vetorB);
      const pontos = vetorA.x * normalX + vetorA.y * normalY + vetorA.z * normalZ < 0 ? [p0, p2, p1] : [p0, p1, p2];
      for (const ponto of pontos) {
        posicoes.push(ponto[0], ponto[1], ponto[2]);
        if (tipoDeTextura === 'parede') {
          // Ao longo da parede (x ou z, conforme o lado) e para cima
          const aoLongo = Math.abs(normalX) > Math.abs(normalZ) ? ponto[2] : ponto[0];
          coordenadasDaTextura.push(aoLongo * REPETICAO_DA_TEXTURA, ponto[1] * REPETICAO_DA_TEXTURA);
        } else {
          coordenadasDaTextura.push(ponto[0] * REPETICAO_DA_TEXTURA, ponto[2] * REPETICAO_DA_TEXTURA);
        }
        calcularCor(ponto[0], ponto[1], ponto[2], cor, ponto[3]);
        cores.push(cor.r, cor.g, cor.b);
      }
    },
    adicionarQuadrilatero(p0, p1, p2, p3, normalX, normalY, normalZ, tipoDeTextura) {
      this.adicionarTriangulo(p0, p1, p2, normalX, normalY, normalZ, tipoDeTextura);
      this.adicionarTriangulo(p0, p2, p3, normalX, normalY, normalZ, tipoDeTextura);
    },
    criarGeometria() {
      if (posicoes.length === 0) return null;
      const geometria = new THREE.BufferGeometry();
      geometria.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
      geometria.setAttribute('uv', new THREE.Float32BufferAttribute(coordenadasDaTextura, 2));
      geometria.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
      geometria.computeVertexNormals();
      return geometria;
    },
  };
}

// Os pontos podem levar uma cor fixa no 4º valor (ex.: [x, y, z, cor]); senão a cor é calculada
const comCorFixa = (calcular) => (x, y, z, saida, corFixa) => (corFixa ? saida.copy(corFixa) : calcular(x, y, z, saida));

// ---------- Paredes de rocha ----------
// Alturas de uma coluna da parede, de baixo para cima: base, faixas de rocha (em alturas fixas
// do mundo, para duas paredes vizinhas casarem), aba da beirada e topo
function listarAlturasDaColuna(base, topo) {
  const alturas = [base];
  const primeiraFaixa = Math.ceil((base + 0.2) / ALTURA_DA_FAIXA_DE_ROCHA) * ALTURA_DA_FAIXA_DE_ROCHA;
  for (let altura = primeiraFaixa; altura < topo - ALTURA_DA_BEIRADA - 0.2; altura += ALTURA_DA_FAIXA_DE_ROCHA) alturas.push(altura);
  if (topo - ALTURA_DA_BEIRADA > base + 0.15) alturas.push(topo - ALTURA_DA_BEIRADA);
  alturas.push(topo);
  return alturas;
}

const chaveDoPonto = (x, y, z) => Math.round(x * 1000) + '|' + Math.round(y * 1000) + '|' + Math.round(z * 1000);

// Lista das paredes de rocha: guarda os triângulos e, para cada ponto, o papel dele (topo,
// aba, meio, base) e para onde a parede olha, para entortar tudo no fim
function criarConstrutorDeRocha(listaDaRocha) {
  const pontosDaRocha = new Map(); // chave → { papel, normalX, normalZ }
  const PRIORIDADE = { topo: 3, aba: 2, base: 1, meio: 0 };
  const marcarPonto = (x, y, z, papel, normalX, normalZ) => {
    const chave = chaveDoPonto(x, y, z);
    const registro = pontosDaRocha.get(chave);
    if (!registro) {
      pontosDaRocha.set(chave, { papel, normalX, normalZ });
      return;
    }
    registro.normalX += normalX;
    registro.normalZ += normalZ;
    if (PRIORIDADE[papel] > PRIORIDADE[registro.papel]) registro.papel = papel;
  };
  return {
    pontosDaRocha,
    // Parede entre a coluna A (xA, zA, de baseA a topoA) e a coluna B, olhando para (normalX, normalZ)
    adicionarParede(xA, zA, baseA, topoA, xB, zB, baseB, topoB, normalX, normalZ) {
      const colunaA = listarAlturasDaColuna(baseA, topoA);
      const colunaB = listarAlturasDaColuna(baseB, topoB);
      const papelDaAltura = (coluna, posicao) => {
        if (posicao === 0) return 'base';
        if (posicao === coluna.length - 1) return 'topo';
        if (posicao === coluna.length - 2 && coluna.length > 2) return 'aba';
        return 'meio';
      };
      colunaA.forEach((y, i) => marcarPonto(xA, y, zA, papelDaAltura(colunaA, i), normalX, normalZ));
      colunaB.forEach((y, i) => marcarPonto(xB, y, zB, papelDaAltura(colunaB, i), normalX, normalZ));
      // Costura as duas colunas com triângulos (sobe sempre pelo lado com o próximo ponto mais baixo)
      let i = 0;
      let j = 0;
      while (i < colunaA.length - 1 || j < colunaB.length - 1) {
        const sobeA = j === colunaB.length - 1 || (i < colunaA.length - 1 && colunaA[i + 1] <= colunaB[j + 1]);
        if (sobeA) {
          listaDaRocha.adicionarTriangulo([xA, colunaA[i], zA], [xB, colunaB[j], zB], [xA, colunaA[i + 1], zA], normalX, 0, normalZ, 'parede');
          i++;
        } else {
          listaDaRocha.adicionarTriangulo([xA, colunaA[i], zA], [xB, colunaB[j], zB], [xB, colunaB[j + 1], zB], normalX, 0, normalZ, 'parede');
          j++;
        }
      }
    },
    // Entorta os pontos da rocha (e os do chão que encostam neles) em todas as listas
    entortar(listas) {
      for (const lista of listas) {
        const posicoes = lista.posicoes;
        for (let i = 0; i < posicoes.length; i += 3) {
          const x = posicoes[i];
          const y = posicoes[i + 1];
          const z = posicoes[i + 2];
          const registro = pontosDaRocha.get(chaveDoPonto(x, y, z));
          if (!registro) continue;
          const tamanho = Math.hypot(registro.normalX, registro.normalZ) || 1;
          const paraForaX = registro.normalX / tamanho;
          const paraForaZ = registro.normalZ / tamanho;
          let empurrao = 0;
          if (registro.papel === 'topo') empurrao = BEIRADA_PARA_FORA * detalhes.beirada;
          else if (registro.papel === 'aba') empurrao = -BEIRADA_PARA_DENTRO * detalhes.beirada;
          const torto = TORTO_DA_ROCHA * detalhes.rochaTorta;
          posicoes[i] = x + (medirRuido(x * 1.9 + y * 1.3, z * 1.9 - y * 0.7, 7) - 0.5) * 2 * torto + paraForaX * empurrao;
          posicoes[i + 2] = z + (medirRuido(x * 1.9 - y * 0.9, z * 1.9 + y * 1.1, 8) - 0.5) * 2 * torto + paraForaZ * empurrao;
          if (registro.papel === 'meio') posicoes[i + 1] = y + (medirRuido(x * 2.3, z * 2.3 + y, 9) - 0.5) * 2 * TORTO_DA_ROCHA_PARA_CIMA * detalhes.rochaTorta;
        }
      }
    },
  };
}

// Lados de cada quadradinho: passo até o vizinho, normal, cantos e meio (pontos 0-8 de
// gradeDoMapa.js) e os pontos do vizinho que encostam neles
const LADOS = [
  { coluna: 0, linha: -1, normalX: 0, normalZ: -1, pontos: [0, 4, 1], pontosDoVizinho: [3, 6, 2] }, // norte
  { coluna: 1, linha: 0, normalX: 1, normalZ: 0, pontos: [1, 5, 2], pontosDoVizinho: [0, 7, 3] }, // leste
  { coluna: 0, linha: 1, normalX: 0, normalZ: 1, pontos: [2, 6, 3], pontosDoVizinho: [1, 4, 0] }, // sul
  { coluna: -1, linha: 0, normalX: -1, normalZ: 0, pontos: [3, 7, 0], pontosDoVizinho: [2, 5, 1] }, // oeste
];

// Monta todas as geometrias do relevo natural. A grade precisa ter passado por
// prepararRelevoNatural. detalhesDoMapa: porcentagens do editor (detalhesDoRelevo.js).
// Devolve { geometrias: { chao, rocha, ferro, agua }, geometriaDoTeto, decoracao: listas para
// decoracaoDoRelevo.js }
// paleta: cores do bioma (biomas.js, paletaDoRelevo); sem ela, as do Cerrado.
export function criarGeometriasDoRelevo(grade, detalhesDoMapa = {}, paleta = {}) {
  aplicarPaleta(paleta);
  detalhes = { ...detalhes, rochaTorta: 1, beirada: 1, pontas: 1, terra: 1, areia: 1, ...detalhesDoMapa };
  const relevo = grade.relevo;
  const escondidoNaAgua = NIVEL_DA_AGUA_NO_RELEVO - 0.01;
  const listaDoChao = criarListaDeTriangulos(comCorFixa(calcularCorDoChao), escondidoNaAgua);
  const listaDaRocha = criarListaDeTriangulos(comCorFixa(calcularCorDaRocha), escondidoNaAgua);
  const listaDoFerro = criarListaDeTriangulos((x, y, z, saida) => saida.copy(COR_DO_FERRO).lerp(COR_DO_FERRO_ENFERRUJADO, medirRuido(x * 0.8, z * 0.8 + y, 10) * 0.6));
  const listaDaAgua = criarListaDeTriangulos(comCorFixa((x, y, z, saida) => saida.copy(COR_DA_AGUA_RASA)));
  const listaDoTeto = criarListaDeTriangulos((x, y, z, saida) => saida.copy(COR_DO_TETO));
  const rocha = criarConstrutorDeRocha(listaDaRocha);
  const decoracao = { pesDosParedoes: [], paredesAltas: [], chaoPlano: [], pontes: [] };
  const alturas = new Float32Array(9);
  const alturasDoVizinho = new Float32Array(9);
  const { colunas, linhas } = grade;

  const medirNovePontos = (indice, saida) => {
    for (let ponto = 0; ponto < 9; ponto++) saida[ponto] = obterAlturaDoPonto(relevo, indice, ponto);
    return saida;
  };
  const estaDentro = (coluna, linha) => coluna >= 0 && coluna < colunas && linha >= 0 && linha < linhas;

  // ----- Andar 0, 1ª passada: lados (paredes) de cada quadradinho -----
  // Guardados antes do topo para saber quais quadradinhos encostam numa parede de rocha: esses
  // desenham o topo com os 9 pontos (a rocha entorta os pontos da beirada); os outros, se forem
  // planos, desenham só 2 triângulos (bem mais leve no celular).
  const paredesDoQuadradinho = Array.from({ length: colunas * linhas }, () => []);
  const encostaNaRocha = new Uint8Array(colunas * linhas);
  for (let linha = 0; linha < linhas; linha++) {
    for (let coluna = 0; coluna < colunas; coluna++) {
      const indice = linha * colunas + coluna;
      const x0 = grade.origemX + coluna;
      const z0 = grade.origemZ + linha;
      medirNovePontos(indice, alturas);
      for (const lado of LADOS) {
        const colunaDoVizinho = coluna + lado.coluna;
        const linhaDoVizinho = linha + lado.linha;
        const vizinhoEstaDentro = estaDentro(colunaDoVizinho, linhaDoVizinho);
        const indiceDoVizinho = linhaDoVizinho * colunas + colunaDoVizinho;
        if (vizinhoEstaDentro) medirNovePontos(indiceDoVizinho, alturasDoVizinho);
        else alturasDoVizinho.fill(FUNDO_DA_AGUA_FUNDA_NO_RELEVO); // fora da ilha: o fundo do mar
        // Dois pedaços: canto-meio e meio-canto
        for (let pedaco = 0; pedaco < 2; pedaco++) {
          const pontoA = lado.pontos[pedaco];
          const pontoB = lado.pontos[pedaco + 1];
          const topoA = alturas[pontoA];
          const topoB = alturas[pontoB];
          const baseA = Math.min(topoA, alturasDoVizinho[lado.pontosDoVizinho[pedaco]]);
          const baseB = Math.min(topoB, alturasDoVizinho[lado.pontosDoVizinho[pedaco + 1]]);
          const diferenca = Math.max(topoA - baseA, topoB - baseB);
          if (diferenca < 0.001) continue;
          const ehRocha = diferenca > DIFERENCA_MAXIMA_DA_ENCOSTA * 0.6;
          paredesDoQuadradinho[indice].push({
            xA: x0 + POSICAO_DOS_PONTOS[pontoA][0], zA: z0 + POSICAO_DOS_PONTOS[pontoA][1], baseA, topoA,
            xB: x0 + POSICAO_DOS_PONTOS[pontoB][0], zB: z0 + POSICAO_DOS_PONTOS[pontoB][1], baseB, topoB,
            lado, ehRocha, vizinhoEstaDentro,
          });
          if (ehRocha) {
            encostaNaRocha[indice] = 1;
            if (vizinhoEstaDentro) encostaNaRocha[indiceDoVizinho] = 1;
          }
        }
      }
    }
  }

  // ----- Andar 0, 2ª passada: topo, paredes e água -----
  for (let linha = 0; linha < linhas; linha++) {
    for (let coluna = 0; coluna < colunas; coluna++) {
      const indice = linha * colunas + coluna;
      const tipo = grade.tipos[indice];
      const x0 = grade.origemX + coluna;
      const z0 = grade.origemZ + linha;
      medirNovePontos(indice, alturas);
      const ponto = (numero, corFixa) => [x0 + POSICAO_DOS_PONTOS[numero][0], alturas[numero], z0 + POSICAO_DOS_PONTOS[numero][1], corFixa];
      let menor = Infinity;
      let maior = -Infinity;
      for (const altura of alturas) { menor = Math.min(menor, altura); maior = Math.max(maior, altura); }

      // Topo: 8 triângulos em leque (os mesmos que terreno.js usa para os pés); plano e longe
      // da rocha, só 2 (dá a mesma superfície)
      let corFixa;
      if (tipo === TIPOS_DE_BLOCO.caverna) corFixa = COR_DO_CHAO_DA_CAVERNA;
      else if (tipo === TIPOS_DE_BLOCO.rampa) corFixa = COR_DA_TRILHA;
      if (maior - menor < 0.001 && !encostaNaRocha[indice]) {
        listaDoChao.adicionarQuadrilatero(ponto(0, corFixa), ponto(1, corFixa), ponto(2, corFixa), ponto(3, corFixa), 0, 1, 0);
      } else {
        for (const [a, b, c] of TRIANGULOS_DO_QUADRADINHO) listaDoChao.adicionarTriangulo(ponto(a, corFixa), ponto(b, corFixa), ponto(c, corFixa), 0, 1, 0);
      }

      // Água: uma lâmina lisa no nível da água em todo quadradinho que tenha algum ponto abaixo
      // dele. Onde o chão fica acima da lâmina, ele a esconde: a margem sai arredondada.
      // A cor passa aos poucos da rasa para a funda (cada ponto mistura as águas em volta).
      if (menor < NIVEL_DA_AGUA_NO_RELEVO) adicionarLaminaDeAgua(listaDaAgua, grade, coluna, linha, x0, z0);

      // Chão plano (para o capim): todas as 9 alturas quase iguais, fora da água
      if (tipo === TIPOS_DE_BLOCO.chao && maior - menor < 0.05 && menor > -0.01) decoracao.chaoPlano.push([x0 + 0.5, alturas[8], z0 + 0.5]);

      // Lados: do topo do vizinho (mais baixo) até o meu
      for (const parede of paredesDoQuadradinho[indice]) {
        const { xA, zA, baseA, topoA, xB, zB, baseB, topoB, lado } = parede;
        if (!parede.ehRocha) {
          // Degrauzinho (lado de rampa, sobra da encosta): terra lisa
          listaDoChao.adicionarQuadrilatero([xA, baseA, zA, COR_DA_TERRA], [xB, baseB, zB, COR_DA_TERRA], [xB, topoB, zB, COR_DA_TERRA], [xA, topoA, zA, COR_DA_TERRA], lado.normalX, 0, lado.normalZ, 'parede');
          continue;
        }
        rocha.adicionarParede(xA, zA, baseA, topoA, xB, zB, baseB, topoB, lado.normalX, lado.normalZ);
        const meioX = (xA + xB) / 2;
        const meioZ = (zA + zB) / 2;
        const base = Math.min(baseA, baseB);
        const topo = Math.min(topoA, topoB);
        if (parede.vizinhoEstaDentro && topo - base >= 1.5 && base > NIVEL_DA_AGUA_NO_RELEVO) {
          decoracao.pesDosParedoes.push({ x: meioX, z: meioZ, y: base, normalX: lado.normalX, normalZ: lado.normalZ });
        }
        if (topo - Math.max(base, NIVEL_DA_AGUA_NO_RELEVO) >= 2) {
          decoracao.paredesAltas.push({ x: meioX, z: meioZ, base: Math.max(base, NIVEL_DA_AGUA_NO_RELEVO), topo, normalX: lado.normalX, normalZ: lado.normalZ });
        }
      }

      // Teto das cavernas (liso, como antes)
      if (tipo === TIPOS_DE_BLOCO.caverna) {
        const cantosDoTeto = [[x0, z0], [x0 + 1, z0], [x0 + 1, z0 + 1], [x0, z0 + 1]].map(([x, z]) => [x, ALTURA_DO_TETO_DAS_CAVERNAS, z]);
        listaDoTeto.adicionarQuadrilatero(cantosDoTeto[0], cantosDoTeto[1], cantosDoTeto[2], cantosDoTeto[3], 0, 1, 0);
        for (const lado of LADOS) {
          const colunaDoVizinho = coluna + lado.coluna;
          const linhaDoVizinho = linha + lado.linha;
          const indiceDoVizinho = linhaDoVizinho * colunas + colunaDoVizinho;
          const vizinhoEstaDentro = colunaDoVizinho >= 0 && colunaDoVizinho < colunas && linhaDoVizinho >= 0 && linhaDoVizinho < linhas;
          if (vizinhoEstaDentro && (grade.tipos[indiceDoVizinho] === TIPOS_DE_BLOCO.caverna || grade.alturaAlta[indiceDoVizinho] >= ALTURA_DO_TETO_DAS_CAVERNAS)) continue;
          const [xA, zA] = [x0 + POSICAO_DOS_PONTOS[lado.pontos[0]][0], z0 + POSICAO_DOS_PONTOS[lado.pontos[0]][1]];
          const [xB, zB] = [x0 + POSICAO_DOS_PONTOS[lado.pontos[2]][0], z0 + POSICAO_DOS_PONTOS[lado.pontos[2]][1]];
          listaDoTeto.adicionarQuadrilatero([xA, ALTURA_DE_BAIXO_DO_TETO, zA], [xB, ALTURA_DE_BAIXO_DO_TETO, zB], [xB, ALTURA_DO_TETO_DAS_CAVERNAS, zB], [xA, ALTURA_DO_TETO_DAS_CAVERNAS, zA], lado.normalX, 0, lado.normalZ);
        }
      }
    }
  }

  // ----- Andares de cima: rocha flutuante e pontes de ferro -----
  const andares = grade.andaresDeCima || [];
  const cantos = [0, 0, 0, 0];
  const cantosDoVizinho = [0, 0, 0, 0];
  const LADOS_DOS_ANDARES = [
    { coluna: 0, linha: -1, normalX: 0, normalZ: -1, cantos: [0, 1], cantosDoVizinho: [3, 2] },
    { coluna: 1, linha: 0, normalX: 1, normalZ: 0, cantos: [1, 2], cantosDoVizinho: [0, 3] },
    { coluna: 0, linha: 1, normalX: 0, normalZ: 1, cantos: [2, 3], cantosDoVizinho: [1, 0] },
    { coluna: -1, linha: 0, normalX: -1, normalZ: 0, cantos: [3, 0], cantosDoVizinho: [2, 1] },
  ];
  const OITO_VIZINHOS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  andares.forEach((andar, numeroDoAndar) => {
    const existeNoAndar = (coluna, linha) => coluna >= 0 && coluna < colunas && linha >= 0 && linha < linhas && andar.existe[linha * colunas + coluna];
    // Altura do que está embaixo de um quadradinho (andar 0 e andares de baixo)
    const medirOQueTemEmbaixo = (indice) => {
      let maior = -Infinity;
      for (let ponto = 0; ponto < 9; ponto++) maior = Math.max(maior, obterAlturaDoPonto(relevo, indice, ponto));
      for (let i = 0; i < numeroDoAndar; i++) if (andares[i].existe[indice]) maior = Math.max(maior, andares[i].alturaAlta[indice]);
      return maior;
    };
    // 1) Fundura da ponta de rocha de cada quadradinho (0 = fundo reto ou nenhum)
    const funduras = new Float32Array(colunas * linhas);
    for (let indice = 0; indice < funduras.length; indice++) {
      if (!andar.existe[indice] || andar.ehPonte[indice]) continue;
      const coluna = indice % colunas;
      const linha = Math.floor(indice / colunas);
      const espaco = andar.fundo - medirOQueTemEmbaixo(indice) - FOLGA_EMBAIXO_DA_PONTA;
      const vizinhos = OITO_VIZINHOS.filter(([passoX, passoZ]) => existeNoAndar(coluna + passoX, linha + passoZ)).length;
      const desejada = (PONTA_MINIMA + vizinhos * PONTA_POR_VIZINHO + medirRuido(coluna * 0.9, linha * 0.9, 11) * 0.35) * detalhes.pontas;
      funduras[indice] = Math.max(0, Math.min(PONTA_MAXIMA, desejada, espaco));
    }
    for (let linha = 0; linha < linhas; linha++) {
      for (let coluna = 0; coluna < colunas; coluna++) {
        const indice = linha * colunas + coluna;
        if (!andar.existe[indice]) continue;
        const x0 = grade.origemX + coluna;
        const z0 = grade.origemZ + linha;
        const posicaoDosCantos = [[x0, z0], [x0 + 1, z0], [x0 + 1, z0 + 1], [x0, z0 + 1]];
        medirCantosDaGrade(andar, indice, cantos);
        const ehPonte = andar.ehPonte[indice];
        const corDoTopo = andar.tipos[indice] === TIPOS_DE_BLOCO.rampa ? COR_DA_TRILHA : undefined;
        const pontosDoTopo = posicaoDosCantos.map(([x, z], i) => [x, cantos[i], z, corDoTopo]);
        const listaDoTopo = ehPonte ? listaDoFerro : listaDoChao;
        listaDoTopo.adicionarQuadrilatero(pontosDoTopo[0], pontosDoTopo[1], pontosDoTopo[2], pontosDoTopo[3], 0, 1, 0);
        if (ehPonte) decoracao.pontes.push({ x: x0 + 0.5, z: z0 + 0.5, y: andar.base, fundo: andar.fundo, coluna, linha, andar });
        else if (andar.tipos[indice] !== TIPOS_DE_BLOCO.rampa) decoracao.chaoPlano.push([x0 + 0.5, cantos[0], z0 + 0.5]);

        // Lados
        for (const lado of LADOS_DOS_ANDARES) {
          const vizinhoExiste = existeNoAndar(coluna + lado.coluna, linha + lado.linha);
          if (vizinhoExiste) medirCantosDaGrade(andar, (linha + lado.linha) * colunas + coluna + lado.coluna, cantosDoVizinho);
          else cantosDoVizinho.fill(andar.fundo);
          const [cantoA, cantoB] = lado.cantos;
          const topoA = cantos[cantoA];
          const topoB = cantos[cantoB];
          const baseA = Math.min(topoA, cantosDoVizinho[lado.cantosDoVizinho[0]]);
          const baseB = Math.min(topoB, cantosDoVizinho[lado.cantosDoVizinho[1]]);
          if (topoA - baseA < 0.001 && topoB - baseB < 0.001) continue;
          const [xA, zA] = posicaoDosCantos[cantoA];
          const [xB, zB] = posicaoDosCantos[cantoB];
          if (ehPonte || (vizinhoExiste && andar.ehPonte[(linha + lado.linha) * colunas + coluna + lado.coluna])) {
            listaDoFerro.adicionarQuadrilatero([xA, baseA, zA], [xB, baseB, zB], [xB, topoB, zB], [xA, topoA, zA], lado.normalX, 0, lado.normalZ, 'parede');
          } else {
            rocha.adicionarParede(xA, zA, baseA, topoA, xB, zB, baseB, topoB, lado.normalX, lado.normalZ);
            if (Math.min(topoA, topoB) - andar.fundo >= 2) {
              decoracao.paredesAltas.push({ x: (xA + xB) / 2, z: (zA + zB) / 2, base: andar.fundo, topo: Math.min(topoA, topoB), normalX: lado.normalX, normalZ: lado.normalZ });
            }
          }
        }

        // Fundo: ponte e bloco apoiado têm fundo reto; bloco no ar ganha uma ponta de rocha
        const fundo = andar.fundo;
        const fundura = funduras[indice];
        const pontosDoFundo = posicaoDosCantos.map(([x, z]) => [x, fundo, z]);
        if (ehPonte || fundura < 0.15) {
          if (andar.fundo - medirOQueTemEmbaixo(indice) > 0.02) {
            (ehPonte ? listaDoFerro : listaDaRocha).adicionarQuadrilatero(pontosDoFundo[0], pontosDoFundo[1], pontosDoFundo[2], pontosDoFundo[3], 0, -1, 0);
          }
          continue;
        }
        // Leque para baixo: centro fundo, meio dos lados um pouco abaixo (se o vizinho também tem ponta)
        const centro = [x0 + 0.5 + (medirRuido(x0 * 3.1, z0 * 3.1, 12) - 0.5) * 0.3, fundo - fundura, z0 + 0.5 + (medirRuido(x0 * 2.7, z0 * 2.9, 13) - 0.5) * 0.3];
        const meios = LADOS_DOS_ANDARES.map((lado, numeroDoLado) => {
          const colunaDoVizinho = coluna + lado.coluna;
          const linhaDoVizinho = linha + lado.linha;
          const funduraDoVizinho = existeNoAndar(colunaDoVizinho, linhaDoVizinho) ? funduras[linhaDoVizinho * colunas + colunaDoVizinho] : 0;
          const [cantoA, cantoB] = [posicaoDosCantos[lado.cantos[0]], posicaoDosCantos[lado.cantos[1]]];
          const descida = funduraDoVizinho >= 0.15 ? 0.4 * Math.min(fundura, funduraDoVizinho) : 0;
          return [(cantoA[0] + cantoB[0]) / 2, fundo - descida, (cantoA[1] + cantoB[1]) / 2, numeroDoLado];
        });
        for (let numeroDoLado = 0; numeroDoLado < 4; numeroDoLado++) {
          const [cantoA, cantoB] = LADOS_DOS_ANDARES[numeroDoLado].cantos;
          const meio = meios[numeroDoLado].slice(0, 3);
          listaDaRocha.adicionarTriangulo(centro, pontosDoFundo[cantoA], meio, 0, -1, 0);
          listaDaRocha.adicionarTriangulo(centro, meio, pontosDoFundo[cantoB], 0, -1, 0);
        }
      }
    }
  });

  // Entorta a rocha (e as beiradas do chão que encostam nela)
  rocha.entortar([listaDoChao, listaDaRocha]);

  return {
    geometrias: {
      chao: listaDoChao.criarGeometria(),
      rocha: listaDaRocha.criarGeometria(),
      ferro: listaDoFerro.criarGeometria(),
      agua: listaDaAgua.criarGeometria(),
    },
    geometriaDoTeto: listaDoTeto.criarGeometria(),
    decoracao,
  };
}


// Profundidade da água de um quadradinho: 0 = rasa, 1 = funda, null = não é água (fora da
// ilha: funda, o mar)
function medirProfundidadeDaAgua(grade, coluna, linha) {
  if (coluna < 0 || coluna >= grade.colunas || linha < 0 || linha >= grade.linhas) return 1;
  const tipo = grade.tipos[linha * grade.colunas + coluna];
  if (tipo === TIPOS_DE_BLOCO.aguaRasa) return 0;
  if (tipo === TIPOS_DE_BLOCO.aguaFunda) return 1;
  return null;
}

// Quadradinhos que encostam em cada um dos 9 pontos (passos de coluna e linha): cantos 4,
// meios 2, centro só ele
const QUADRADINHOS_EM_VOLTA_DO_PONTO = [
  [[-1, -1], [0, -1], [-1, 0], [0, 0]], [[0, -1], [1, -1], [0, 0], [1, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[-1, 0], [0, 0], [-1, 1], [0, 1]],
  [[0, -1], [0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[-1, 0], [0, 0]],
  [[0, 0]],
];
const coresDaAgua = Array.from({ length: 9 }, () => new THREE.Color());
const profundidades = new Float32Array(9);

// Lâmina de água de um quadradinho, no nível da água. Cada um dos 9 pontos tem a média da
// profundidade das águas que encostam nele (sem água em volta: a da margem mais perto).
function adicionarLaminaDeAgua(listaDaAgua, grade, coluna, linha, x0, z0) {
  const profundidadeDaMargem = escolherCorDaAgua(grade, coluna, linha) === COR_DA_AGUA_FUNDA ? 1 : 0;
  let todasIguais = true;
  for (let ponto = 0; ponto < 9; ponto++) {
    let soma = 0;
    let quantidade = 0;
    for (const [passoColuna, passoLinha] of QUADRADINHOS_EM_VOLTA_DO_PONTO[ponto]) {
      const profundidade = medirProfundidadeDaAgua(grade, coluna + passoColuna, linha + passoLinha);
      if (profundidade === null) continue;
      soma += profundidade;
      quantidade++;
    }
    profundidades[ponto] = quantidade ? soma / quantidade : profundidadeDaMargem;
    coresDaAgua[ponto].copy(COR_DA_AGUA_RASA).lerp(COR_DA_AGUA_FUNDA, profundidades[ponto]);
    if (profundidades[ponto] !== profundidades[0]) todasIguais = false;
  }
  const ponto = (numero) => [x0 + POSICAO_DOS_PONTOS[numero][0], NIVEL_DA_AGUA_NO_RELEVO, z0 + POSICAO_DOS_PONTOS[numero][1], coresDaAgua[numero]];
  if (todasIguais) {
    listaDaAgua.adicionarQuadrilatero(ponto(0), ponto(1), ponto(2), ponto(3), 0, 1, 0);
    return;
  }
  for (const [a, b, c] of TRIANGULOS_DO_QUADRADINHO) listaDaAgua.adicionarTriangulo(ponto(a), ponto(b), ponto(c), 0, 1, 0);
}

// Cor da lâmina de água de um quadradinho: a do próprio (rasa ou funda) ou, no chão da margem, a
// da água vizinha (rasa, se tiver; senão funda; fora da ilha, funda)
function escolherCorDaAgua(grade, coluna, linha) {
  const tipoEm = (outraColuna, outraLinha) => (outraColuna >= 0 && outraColuna < grade.colunas && outraLinha >= 0 && outraLinha < grade.linhas
    ? grade.tipos[outraLinha * grade.colunas + outraColuna] : TIPOS_DE_BLOCO.aguaFunda);
  const tipo = tipoEm(coluna, linha);
  if (tipo === TIPOS_DE_BLOCO.aguaRasa) return COR_DA_AGUA_RASA;
  if (tipo === TIPOS_DE_BLOCO.aguaFunda) return COR_DA_AGUA_FUNDA;
  let temFunda = false;
  for (let passoLinha = -1; passoLinha <= 1; passoLinha++) {
    for (let passoColuna = -1; passoColuna <= 1; passoColuna++) {
      const vizinho = tipoEm(coluna + passoColuna, linha + passoLinha);
      if (vizinho === TIPOS_DE_BLOCO.aguaRasa) return COR_DA_AGUA_RASA;
      if (vizinho === TIPOS_DE_BLOCO.aguaFunda) temFunda = true;
    }
  }
  return temFunda ? COR_DA_AGUA_FUNDA : COR_DA_AGUA_RASA;
}
