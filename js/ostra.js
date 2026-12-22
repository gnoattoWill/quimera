// Ostra das pérolas (versão 1.0.35, pedido do dono; GDD 9.0.33). Duas:
// - a que SOBE na ilha quando o chefe cai pela primeira vez: abre, e cada pérola voa em arco até o
//   macaquinho; depois ela fecha e afunda (criarOstraDaIlha);
// - a de CASA, sempre entreaberta com uma pérola: é onde se distribuem (criarModeloDaOstra, hub.js).
// Modelo segundo o MODELAGEM.md: conchas em leque por anéis facetados, contorno preto, toon.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterAlturaDoChao } from './terreno.js';

// ===== Valores para ajustar testando =====
const TAMANHO_DA_OSTRA = 1.05; // metros do meio até a beira
const MAXIMO_DE_PEROLAS = 4;
const TEMPO_SUBINDO = 0.5; // segundos
const TEMPO_ABRINDO = 0.45;
const TEMPO_DO_VOO = 0.8;
const TEMPO_ENTRE_PEROLAS = 0.4;
const TEMPO_AFUNDANDO = 0.6;
const ALTURA_DO_ARCO = 2.2; // metros
const ALTURA_DO_PEITO = 0.9;
const ABERTURA = 1.15; // radianos da concha de cima
const TREMOR_ANTES_DE_ABRIR = 0.06;
// Cores
const COR_DA_CONCHA = 0x8f7f9e;
const COR_DA_CONCHA_DE_CIMA = 0xa593b4;
const COR_DO_NACAR = 0xffc9d8;
const COR_DA_PEROLA = 0xfffaf0;
// ========================================

const MOMENTO_DE_ABRIR = TEMPO_SUBINDO;
const MOMENTO_DA_PRIMEIRA = TEMPO_SUBINDO + TEMPO_ABRINDO;
export const medirDuracaoDaOstra = (perolas) => MOMENTO_DA_PRIMEIRA + (perolas - 1) * TEMPO_ENTRE_PEROLAS + TEMPO_DO_VOO;

const PONTAS = 14;
const DOBRADICA = -0.72; // o z de trás, onde as duas conchas se prendem
// Leque: beira ondulada na frente, estreita atrás
function anelDeConcha(raio, onda) {
  const pontos = [];
  for (let i = 0; i < PONTAS; i++) {
    const angulo = (i / PONTAS) * Math.PI * 2;
    const frente = Math.cos(angulo);
    const alcance = raio * (1 + (i % 2 ? -onda : onda)) * (frente < -0.3 ? 0.82 : 1);
    pontos.push([Math.sin(angulo) * alcance, frente * alcance]);
  }
  return pontos;
}
const criarConchaDeBaixo = () => criarPecaPorAneis([
  { y: 0, pontos: anelDeConcha(0.5, 0.03), luz: 0.75 },
  { y: 0.14, pontos: anelDeConcha(0.84, 0.05), luz: 0.9 },
  { y: 0.27, pontos: anelDeConcha(1, 0.07), luz: 1.05 },
]);
const criarConchaDeCima = () => criarPecaPorAneis([
  { y: 0, pontos: anelDeConcha(1, 0.07), luz: 0.9 },
  { y: 0.16, pontos: anelDeConcha(0.84, 0.06), luz: 1 },
  { y: 0.3, pontos: anelDeConcha(0.5, 0.04), luz: 1.1 },
  { y: 0.36, pontos: anelDeConcha(0.16, 0), luz: 1.15 },
]);
const criarNacar = () => criarPecaPorAneis([
  { y: 0, pontos: anelDeConcha(0.86, 0.05), luz: 1 },
  { y: 0.03, pontos: anelDeConcha(0.8, 0.05), luz: 1.1 },
]);
const criarPerola = () => criarPecaPorAneis([
  { y: -0.16, pontos: anelRedondo(8, 0.06, 0.06), luz: 0.85 },
  { y: -0.1, pontos: anelRedondo(8, 0.14, 0.14), luz: 0.92 },
  { y: 0, pontos: anelRedondo(8, 0.18, 0.18), luz: 1 },
  { y: 0.1, pontos: anelRedondo(8, 0.14, 0.14), luz: 1.08 },
  { y: 0.16, pontos: anelRedondo(8, 0.06, 0.06), luz: 1.15 },
]);

export function criarModeloDaPerola(opcoes) {
  const perola = new THREE.Group();
  adicionarPecaComContorno(perola, 'perola', criarPerola, obterMaterial(COR_DA_PEROLA, opcoes, { brilho: 0x4a3840 }), opcoes, CONTORNO_DOS_DETALHES);
  return perola;
}

// { grupo, tampa }: tampa.rotation.x de 0 (fechada) a -ABERTURA
export function criarModeloDaOstra(opcoes) {
  const grupo = new THREE.Group();
  const nacar = obterMaterial(COR_DO_NACAR, opcoes);
  adicionarPecaComContorno(grupo, 'conchaDeBaixo', criarConchaDeBaixo, obterMaterial(COR_DA_CONCHA, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(grupo, 'nacarDaOstra', criarNacar, nacar, opcoes, 0, 0, 0.26, 0);
  const tampa = new THREE.Group();
  tampa.position.set(0, 0.3, DOBRADICA);
  adicionarPecaComContorno(tampa, 'conchaDeCima', criarConchaDeCima, obterMaterial(COR_DA_CONCHA_DE_CIMA, opcoes), opcoes, CONTORNO_DO_CORPO, 0, 0, -DOBRADICA);
  adicionarPecaComContorno(tampa, 'nacarDaOstra', criarNacar, nacar, opcoes, 0, 0, -0.025, -DOBRADICA);
  grupo.add(tampa);
  grupo.scale.setScalar(TAMANHO_DA_OSTRA);
  return { grupo, tampa };
}

// A de casa: entreaberta, com uma pérola dentro
export function criarOstraDeCasa(opcoes) {
  const { grupo, tampa } = criarModeloDaOstra(opcoes);
  tampa.rotation.x = -0.85;
  const perola = criarModeloDaPerola(opcoes);
  perola.position.set(0, 0.48, 0.15);
  perola.scale.setScalar(1.5);
  grupo.add(perola);
  return grupo;
}

const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);
const limitar = (valor) => Math.min(1, Math.max(0, valor));

// { mostrar(x, z, quantidade, angulo), atualizar(segundos, posicaoDoJogador), esconder(), eventos }
// eventos (a tela preenche): aoAbrir(quantidade), aoPegarPerola(x, y, z)
export function criarOstraDaIlha(cena, opcoes) {
  const { grupo, tampa } = criarModeloDaOstra(opcoes);
  grupo.visible = false;
  cena.add(grupo);
  const perolas = Array.from({ length: MAXIMO_DE_PEROLAS }, () => {
    const modelo = criarModeloDaPerola(opcoes);
    modelo.visible = false;
    cena.add(modelo);
    return modelo;
  });
  const eventos = { aoAbrir: null, aoPegarPerola: null };
  let tempo = 0;
  let quantidade = 0;
  let chao = 0;

  function mostrar(x, z, quantasPerolas, angulo) {
    quantidade = Math.min(MAXIMO_DE_PEROLAS, quantasPerolas);
    tempo = 0;
    chao = obterAlturaDoChao(x, z, 0);
    grupo.position.set(x, chao - 1, z);
    grupo.rotation.y = angulo;
    grupo.visible = true;
  }

  function esconder() {
    grupo.visible = false;
    for (const perola of perolas) perola.visible = false;
  }

  function atualizar(segundos, posicaoDoJogador) {
    if (!grupo.visible) return;
    const antes = tempo;
    tempo += segundos;
    const fim = medirDuracaoDaOstra(quantidade);
    const subida = suavizar(limitar(tempo / TEMPO_SUBINDO));
    const descida = suavizar(limitar((tempo - fim) / TEMPO_AFUNDANDO));
    grupo.position.y = chao - 1 + subida - descida * 1.2;
    // Treme um pouquinho antes de abrir; fecha enquanto afunda
    grupo.rotation.z = tempo < MOMENTO_DE_ABRIR ? Math.sin(tempo * 50) * TREMOR_ANTES_DE_ABRIR : 0;
    tampa.rotation.x = -ABERTURA * suavizar(limitar((tempo - MOMENTO_DE_ABRIR) / TEMPO_ABRINDO)) * (1 - descida);
    if (antes < MOMENTO_DE_ABRIR && tempo >= MOMENTO_DE_ABRIR) eventos.aoAbrir?.(quantidade);
    for (let i = 0; i < quantidade; i++) {
      const perola = perolas[i];
      const saida = MOMENTO_DA_PRIMEIRA + i * TEMPO_ENTRE_PEROLAS;
      const fracao = limitar((tempo - saida) / TEMPO_DO_VOO);
      if (fracao >= 1) {
        if (perola.visible) {
          perola.visible = false;
          eventos.aoPegarPerola?.(posicaoDoJogador.x, posicaoDoJogador.y + ALTURA_DO_PEITO, posicaoDoJogador.z);
        }
        continue;
      }
      // Dentro da concha (lado a lado) e depois o arco até o peito dele
      const dentroX = grupo.position.x + Math.cos(grupo.rotation.y) * (i - (quantidade - 1) / 2) * 0.42;
      const dentroZ = grupo.position.z - Math.sin(grupo.rotation.y) * (i - (quantidade - 1) / 2) * 0.42;
      const dentroY = grupo.position.y + 0.5;
      const voo = suavizar(fracao);
      perola.visible = tempo >= MOMENTO_DE_ABRIR;
      perola.position.set(
        dentroX + (posicaoDoJogador.x - dentroX) * voo,
        dentroY + (posicaoDoJogador.y + ALTURA_DO_PEITO - dentroY) * voo + 4 * ALTURA_DO_ARCO * voo * (1 - voo),
        dentroZ + (posicaoDoJogador.z - dentroZ) * voo,
      );
      perola.rotation.y = tempo * 6;
    }
    if (descida >= 1) esconder();
  }

  return { mostrar, atualizar, esconder, eventos, estaVisivel: () => grupo.visible };
}
