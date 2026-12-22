// A casa por dentro (versão 1.0.53, pedido do dono: "faça poder entrar na casa / faça sistema de
// decoração da casa"): uma cena própria, com chão de tábuas, parede de bambu dos três lados (o da
// frente fica aberto para a câmera). Os enfeites ficam na grade (versão 1.0.56, arrumadorDeEnfeites.js).
// Os enfeites são modelosDoQuarto.js e só são feitos na primeira vez que aparecem.
import { LUGAR_DO_BAU } from './roupas.js';
import { montarBauDeRoupas } from './modelosDasRoupas.js';
import * as THREE from 'three';
import { criarCenaDoMapa } from './cenario.js';
import { obterMaterial } from './personagem.js';
import { criarMontador, achatarLugares } from './montadorFofo.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { criarEnfeiteDoQuarto } from './modelosDoQuarto.js';
import { criarArrumadorDeEnfeites } from './arrumadorDeEnfeites.js';
import { LUGARES_DO_QUARTO } from './decoracao.js';

// Bem maior desde a versão 1.0.62 (pedido do dono): 9,4 x 8 m (era 5,4 x 5,2). Mudando, veja também
// gradeDosEnfeites.js (a grade), arrumadorDeEnfeites.js (parede e teto) e camera.js
const MEIA_LARGURA = 4.7; // metros
const MEIO_FUNDO = 4;
const ALTURA = 3.5;
const LIMITES = { x: 4.3, tras: -3.6, frente: 3.7 }; // onde o macaquinho pode andar
const RAIO_DO_MACAQUINHO = 0.28; // ao passar pelos móveis
const RAIO_DO_BAU = 0.75;
const SAIDA = { meiaLargura: 0.65, z: 3.4 }; // pisou no capacho: sai de casa
export const CHEGADA_NO_QUARTO = { x: 0, z: 2.4 };
export const VISTA_DO_QUARTO = 1.6; // metros: quanto a câmera anda para os lados ao arrumar
function montarSala(opcoes) {
  const sala = new THREE.Group();
  const m = criarMontador('quarto', opcoes);
  const caixa = (cor, [x, y, z], [largura, altura, fundo]) => {
    const peca = new THREE.Mesh(new THREE.BoxGeometry(largura, altura, fundo, 1, 1, Math.ceil(fundo / 0.5)), obterMaterial(cor, opcoes));
    peca.position.set(x, y, z);
    sala.add(peca);
  };
  const TABUAS = 15;
  for (let i = 0; i < TABUAS; i++) {
    const largura = (MEIA_LARGURA * 2) / TABUAS;
    caixa([0xb98350, 0xa97444, 0xc18c58][i % 3], [-MEIA_LARGURA + largura * (i + 0.5), -0.1, 0], [largura - 0.02, 0.2, MEIO_FUNDO * 2]);
  }
  caixa(0x5a3418, [0, -0.16, 0], [MEIA_LARGURA * 2, 0.2, MEIO_FUNDO * 2 - 0.02]); // o escuro entre as tábuas
  // Parede de trás com duas janelas: os pedaços em volta dos buracos
  const JANELA = { x: 3.2, y: 1.9, meiaLargura: 0.62, meiaAltura: 0.5 };
  const [perto, longe] = [JANELA.x - JANELA.meiaLargura, JANELA.x + JANELA.meiaLargura]; // do meio da parede
  const [baixo, alto] = [JANELA.y - JANELA.meiaAltura, JANELA.y + JANELA.meiaAltura];
  const COR = 0xe2bd80;
  const fundo = -MEIO_FUNDO - 0.06;
  const frente = -MEIO_FUNDO + 0.03;
  // Repartidos, para acompanhar a curva do mundo
  const bambu = (caminho, raio = 0.07) => m.tubo(sala, 0xa8743e, caminho.map((ponto) => [...ponto, raio]), { lados: 6 });
  const aoLongo = (x, y) => Array.from({ length: 9 }, (_, i) => [x, y, frente + ((MEIO_FUNDO - frente) * i) / 8]);
  caixa(COR, [0, ALTURA / 2, fundo], [perto * 2, ALTURA, 0.12]);
  for (const lado of [-1, 1]) {
    const x = lado * JANELA.x;
    caixa(COR, [(lado * (MEIA_LARGURA + longe)) / 2, ALTURA / 2, fundo], [MEIA_LARGURA - longe, ALTURA, 0.12]);
    caixa(COR, [x, baixo / 2, fundo], [JANELA.meiaLargura * 2, baixo, 0.12]);
    caixa(COR, [x, (alto + ALTURA) / 2, fundo], [JANELA.meiaLargura * 2, ALTURA - alto, 0.12]);
    caixa(0xd3aa6c, [lado * (MEIA_LARGURA + 0.06), ALTURA / 2, 0], [0.12, ALTURA, MEIO_FUNDO * 2 + 0.24]);
    // Lá fora: o céu, o mar e a areia
    caixa(0x9be4f7, [x, JANELA.y, fundo - 0.5], [3, 2.4, 0.05]);
    caixa(0x2fc8ea, [x, JANELA.y - 0.75, fundo - 0.45], [3, 1.3, 0.05]);
    caixa(0xffe2a6, [x, JANELA.y - 1.05, fundo - 0.4], [3, 1, 0.05]);
    // Moldura, bambus e rodapé
    const [esquerda, direita] = [x - JANELA.meiaLargura, x + JANELA.meiaLargura];
    bambu([[esquerda - 0.1, alto, frente], [direita + 0.1, alto, frente]]);
    bambu([[esquerda - 0.1, baixo, frente], [direita + 0.1, baixo, frente]]);
    bambu([[esquerda, baixo - 0.08, frente], [esquerda, alto + 0.08, frente]]);
    bambu([[direita, baixo - 0.08, frente], [direita, alto + 0.08, frente]]);
    bambu([[x, baixo, frente], [x, alto, frente]], 0.035);
    bambu([[lado * MEIA_LARGURA, 0, frente], [lado * MEIA_LARGURA, ALTURA, frente]], 0.12);
    bambu([[lado * MEIA_LARGURA, 0, MEIO_FUNDO], [lado * MEIA_LARGURA, ALTURA, MEIO_FUNDO]], 0.12);
    bambu(aoLongo(lado * MEIA_LARGURA, ALTURA), 0.1);
    bambu(aoLongo(lado * (MEIA_LARGURA - 0.02), 0.07), 0.06);
  }
  bambu([[-MEIA_LARGURA, ALTURA, frente], [MEIA_LARGURA, ALTURA, frente]], 0.1);
  bambu([[-MEIA_LARGURA, 0.07, frente], [MEIA_LARGURA, 0.07, frente]], 0.06);
  // O capacho, na saída
  m.folha(sala, 0x8fbf5a, [[-0.7, 0.02, 3.95], [0.7, 0.02, 3.95], [0.7, 0.02, 3.4], [-0.7, 0.02, 3.4]], 1.08, [0, -0.008, 0]);
  achatarLugares(sala, []);
  juntarPecasParadas(sala);
  const bau = montarBauDeRoupas(sala, opcoes); // versão 1.0.54
  bau.position.set(LUGAR_DO_BAU.x, 0, LUGAR_DO_BAU.z);
  bau.rotation.y = -0.75;
  achatarLugares(bau, []);
  juntarPecasParadas(bau);
  return sala;
}

// { cena, arrumador, atualizar(segundos), estaLivre(x, z), segurar(posicao, antesX, antesZ), estaNaSaida(posicao) }
export function criarQuartoDeCasa(opcoes) {
  const cena = criarCenaDoMapa({ corDoCeu: 0x4a2c18, inicioDaNeblina: 40, fimDaNeblina: 80, corDaLuzAmbiente: 0xe8cfb4, corDoSol: 0xfff0d0 });
  cena.children.find((objeto) => objeto.isDirectionalLight).position.set(3, 7, 6); // vem da frente aberta
  cena.add(montarSala(opcoes));
  const arrumador = criarArrumadorDeEnfeites(LUGARES_DO_QUARTO, (id) => criarEnfeiteDoQuarto(id, opcoes));
  cena.add(arrumador.grupo);
  // Nem parede, nem baú, nem móvel neste ponto?
  let moveis = [];
  function estaLivre(x, z) {
    if (Math.abs(x) > LIMITES.x || z < LIMITES.tras || z > LIMITES.frente) return false;
    if (Math.hypot(x - LUGAR_DO_BAU.x, z - LUGAR_DO_BAU.z) < RAIO_DO_BAU) return false;
    for (const movel of moveis) {
      if (Math.abs(x - movel.x) < movel.largura / 2 + RAIO_DO_MACAQUINHO && Math.abs(z - movel.y) < movel.fundo / 2 + RAIO_DO_MACAQUINHO) return false;
    }
    return true;
  }
  return {
    cena,
    arrumador,
    // Chame quando os móveis mudarem de lugar
    lerMoveis() {
      moveis = arrumador.lerMoveisDoQuarto();
    },
    estaLivre,
    // Bateu em alguma coisa: escorrega por ela; sem saída, fica onde estava
    segurar(posicao, antesX, antesZ) {
      if (estaLivre(posicao.x, posicao.z)) return;
      if (estaLivre(posicao.x, antesZ)) posicao.z = antesZ;
      else {
        posicao.x = antesX;
        if (!estaLivre(antesX, posicao.z)) posicao.z = antesZ;
      }
    },
    estaNaSaida: ({ x, z }) => z > SAIDA.z && Math.abs(x) < SAIDA.meiaLargura,
    atualizar: arrumador.atualizar,
  };
}
