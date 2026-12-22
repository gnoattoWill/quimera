// A casa por dentro (versão 1.0.53, pedido do dono: "faça poder entrar na casa / faça sistema de
// decoração da casa"): uma cena própria, com chão de tábuas, parede de bambu dos três lados (o da
// frente fica aberto para a câmera) e os 6 lugares de decoracao.js (LUGARES_DO_QUARTO).
// Os enfeites são modelosDoQuarto.js e só são feitos na primeira vez que aparecem.
import { LUGAR_DO_BAU } from './roupas.js';
import { montarBauDeRoupas } from './modelosDasRoupas.js';
import * as THREE from 'three';
import { criarCenaDoMapa } from './cenario.js';
import { obterMaterial, criarJunta } from './personagem.js';
import { criarMontador, achatarLugares } from './montadorFofo.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { criarEnfeiteDoQuarto } from './modelosDoQuarto.js';

const MEIA_LARGURA = 2.7; // metros
const MEIO_FUNDO = 2.6;
const ALTURA = 3.1;
// Onde o macaquinho pode andar (os móveis encostam nas paredes)
export const LIMITES_DO_QUARTO = { x: 1.9, tras: -0.5, frente: 2.1 };
export const CHEGADA_NO_QUARTO = { x: 0, z: 1.5 };
const LUGARES = {
  cama: [-1.55, 0, -1.35], tapete: [0, 0.03, 0.75], parede: [0.95, 1.95, -MEIO_FUNDO + 0.08],
  mesa: [1.6, 0, -1.5], luz: [0, ALTURA - 0.05, -0.9], brinquedo: [-1.95, 0, 0.9],
};

function montarSala(opcoes) {
  const sala = new THREE.Group();
  const m = criarMontador('quarto', opcoes);
  const caixa = (cor, [x, y, z], [largura, altura, fundo]) => {
    const peca = new THREE.Mesh(new THREE.BoxGeometry(largura, altura, fundo), obterMaterial(cor, opcoes));
    peca.position.set(x, y, z);
    sala.add(peca);
  };
  const TABUAS = 9;
  for (let i = 0; i < TABUAS; i++) {
    const largura = (MEIA_LARGURA * 2) / TABUAS;
    caixa([0xb98350, 0xa97444, 0xc18c58][i % 3], [-MEIA_LARGURA + largura * (i + 0.5), -0.1, 0], [largura - 0.02, 0.2, MEIO_FUNDO * 2]);
  }
  caixa(0x5a3418, [0, -0.16, 0], [MEIA_LARGURA * 2, 0.2, MEIO_FUNDO * 2 - 0.02]); // o escuro entre as tábuas
  // Parede de trás com a janela: quatro pedaços em volta do buraco
  const JANELA = { x: -1.1, y: 1.9, meiaLargura: 0.62, meiaAltura: 0.5 };
  const [esquerda, direita] = [JANELA.x - JANELA.meiaLargura, JANELA.x + JANELA.meiaLargura];
  const [baixo, alto] = [JANELA.y - JANELA.meiaAltura, JANELA.y + JANELA.meiaAltura];
  const COR = 0xe2bd80;
  const fundo = -MEIO_FUNDO - 0.06;
  caixa(COR, [(-MEIA_LARGURA + esquerda) / 2, ALTURA / 2, fundo], [esquerda + MEIA_LARGURA, ALTURA, 0.12]);
  caixa(COR, [(MEIA_LARGURA + direita) / 2, ALTURA / 2, fundo], [MEIA_LARGURA - direita, ALTURA, 0.12]);
  caixa(COR, [JANELA.x, baixo / 2, fundo], [JANELA.meiaLargura * 2, baixo, 0.12]);
  caixa(COR, [JANELA.x, (alto + ALTURA) / 2, fundo], [JANELA.meiaLargura * 2, ALTURA - alto, 0.12]);
  for (const lado of [-1, 1]) caixa(0xd3aa6c, [lado * (MEIA_LARGURA + 0.06), ALTURA / 2, 0], [0.12, ALTURA, MEIO_FUNDO * 2 + 0.24]);
  // Lá fora: o céu, o mar e a areia
  caixa(0x9be4f7, [JANELA.x, JANELA.y, fundo - 0.5], [3, 2.4, 0.05]);
  caixa(0x2fc8ea, [JANELA.x, JANELA.y - 0.75, fundo - 0.45], [3, 1.3, 0.05]);
  caixa(0xffe2a6, [JANELA.x, JANELA.y - 1.05, fundo - 0.4], [3, 1, 0.05]);
  // Moldura, bambus e rodapé
  const bambu = (caminho, raio = 0.07) => m.tubo(sala, 0xa8743e, caminho.map((ponto) => [...ponto, raio]), { lados: 6 });
  const frente = -MEIO_FUNDO + 0.03;
  bambu([[esquerda - 0.1, alto, frente], [direita + 0.1, alto, frente]]);
  bambu([[esquerda - 0.1, baixo, frente], [direita + 0.1, baixo, frente]]);
  bambu([[esquerda, baixo - 0.08, frente], [esquerda, alto + 0.08, frente]]);
  bambu([[direita, baixo - 0.08, frente], [direita, alto + 0.08, frente]]);
  bambu([[JANELA.x, baixo, frente], [JANELA.x, alto, frente]], 0.035);
  for (const lado of [-1, 1]) {
    bambu([[lado * MEIA_LARGURA, 0, frente], [lado * MEIA_LARGURA, ALTURA, frente]], 0.12);
    bambu([[lado * MEIA_LARGURA, 0, MEIO_FUNDO], [lado * MEIA_LARGURA, ALTURA, MEIO_FUNDO]], 0.12);
    bambu([[lado * MEIA_LARGURA, ALTURA, frente], [lado * MEIA_LARGURA, ALTURA, MEIO_FUNDO]], 0.1);
    bambu([[lado * (MEIA_LARGURA - 0.02), 0.07, frente], [lado * (MEIA_LARGURA - 0.02), 0.07, MEIO_FUNDO]], 0.06);
  }
  bambu([[-MEIA_LARGURA, ALTURA, frente], [MEIA_LARGURA, ALTURA, frente]], 0.1);
  bambu([[-MEIA_LARGURA, 0.07, frente], [MEIA_LARGURA, 0.07, frente]], 0.06);
  // O capacho, na saída
  m.folha(sala, 0x8fbf5a, [[-0.6, 0.02, 2.55], [0.6, 0.02, 2.55], [0.6, 0.02, 2.05], [-0.6, 0.02, 2.05]], 1.08, [0, -0.008, 0]);
  achatarLugares(sala, []);
  juntarPecasParadas(sala);
  const bau = montarBauDeRoupas(sala, opcoes); // versão 1.0.54
  bau.position.set(LUGAR_DO_BAU.x, 0, LUGAR_DO_BAU.z);
  bau.rotation.y = -0.75;
  achatarLugares(bau, []);
  juntarPecasParadas(bau);
  return sala;
}

// { cena, mostrar(lugar, id), atualizar(segundos) }
export function criarQuartoDeCasa(opcoes) {
  const cena = criarCenaDoMapa({ corDoCeu: 0x4a2c18, inicioDaNeblina: 40, fimDaNeblina: 80, corDaLuzAmbiente: 0xe8cfb4, corDoSol: 0xfff0d0 });
  cena.children.find((objeto) => objeto.isDirectionalLight).position.set(3, 7, 6); // vem da frente aberta
  cena.add(montarSala(opcoes));
  const lugares = {};
  for (const [id, lugar] of Object.entries(LUGARES)) {
    const ponto = criarJunta(...lugar);
    cena.add(ponto);
    lugares[id] = { ponto, id: undefined, modelos: new Map() };
  }
  let tempo = 0;
  return {
    cena,
    // id null: o de graça (uma esteira, um caixote, uma vela) ou nada
    mostrar(idDoLugar, id) {
      const lugar = lugares[idDoLugar];
      if (lugar.id === id) return;
      const antes = lugar.modelos.get(lugar.id);
      if (antes) antes.grupo.visible = false;
      lugar.id = id;
      if (!lugar.modelos.has(id)) {
        const modelo = criarEnfeiteDoQuarto(id ?? idDoLugar + 'DeGraca', opcoes);
        if (!modelo) return;
        lugar.modelos.set(id, modelo);
        lugar.ponto.add(modelo.grupo);
      }
      lugar.modelos.get(id).grupo.visible = true;
    },
    atualizar(segundos) {
      tempo += segundos;
      for (const { id, modelos } of Object.values(lugares)) modelos.get(id)?.animar?.(tempo);
    },
  };
}
