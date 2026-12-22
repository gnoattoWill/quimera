// A barraca do Caranguejo-eremita (versão 1.0.59, GDD 9.0.59), no meio da ilha do vendedor: o balcão com ele em
// cima, o toldo listrado atrás (na frente taparia o vendedor, porque a câmera olha de cima), um barril e
// conchas. E a concha-escudo que gira em volta de quem a comprou. Segue o MODELAGEM.md.
import * as THREE from 'three';
import { anelRedondo } from './geometriaFacetada.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { achatarLugares, criarMontador, BRANCO } from './montadorFofo.js';
import { criarModeloDoMorador, posarMorador } from './modelosDosMoradores.js';

// ===== Valores para ajustar testando =====
export const LUGAR_DA_BARRACA = { x: 0, z: -1.6 }; // em volta do meio da ilha
export const ONDE_SE_COMPRA = { x: 1.6, z: -0.5 }; // o macaquinho, com a loja aberta
export const DISTANCIA_PARA_COMPRAR = 3.4; // metros até a barraca
const ALTURA_DO_BALCAO = 0.62;
const TAMANHO_DO_VENDEDOR = 1.2;
const VOLTAS_DA_CONCHA = 2.4; // radianos por segundo
const DISTANCIA_DA_CONCHA = 0.85; // metros do meio do corpo
// ========================================
// Bloqueiam, mas não se sobe neles
export const SOLIDOS_DA_BARRACA = [[-0.95, 0, 0.6], [0, 0, 0.65], [0.95, 0, 0.6], [-1.75, 0.35, 0.42]]
  .map(([x, z, raio]) => ({ x: LUGAR_DA_BARRACA.x + x, z: LUGAR_DA_BARRACA.z + z, raio, altura: 0.6, soBloqueia: true, ehCoqueiro: false }));

const MADEIRA = 0xb9783f;
const MADEIRA_ESCURA = 0x8a5630;
const VERMELHO = 0xe8433a;
const caixa = (y, largura, fundo, luz) => ({ y, luz, pontos: [[-largura, fundo], [largura, fundo], [largura, -fundo], [-largura, -fundo]] });

// Concha de leque, em pé, com a frente no +z
function montarConcha(m, pai, [x, y, z], tamanho, cor, corDosGomos) {
  const gomos = 5;
  for (let i = 0; i < gomos; i++) {
    const angulo = (i / (gomos - 1) - 0.5) * 1.7;
    m.ovo(pai, i % 2 ? corDosGomos : cor, [x + Math.sin(angulo) * tamanho * 0.5, y + Math.cos(angulo) * tamanho * 0.5, z], [tamanho * 0.2, tamanho * 0.52, tamanho * 0.14], { lados: 8, giro: [0, 0, -angulo], contorno: 0.014 });
  }
  m.ovo(pai, cor, [x, y - tamanho * 0.02, z], [tamanho * 0.3, tamanho * 0.13, tamanho * 0.13], { lados: 8, contorno: 0.014 });
}

function montarBarraca(opcoes) {
  const barraca = new THREE.Group();
  const m = criarMontador('barraca-do-vendedor', opcoes);
  // Balcão: a caixa e o tampo que sobra
  m.aneis(barraca, MADEIRA, [caixa(0, 1.25, 0.36, 0.85), caixa(0.5, 1.25, 0.36)]);
  m.aneis(barraca, 0xe8b877, [caixa(0.48, 1.4, 0.46), caixa(ALTURA_DO_BALCAO, 1.4, 0.46, 1.08)]);
  for (const x of [-0.8, 0, 0.8]) m.aneis(barraca, MADEIRA_ESCURA, [caixa(0.02, 0.035, 0.37), caixa(0.48, 0.035, 0.37)], [x, 0, 0], 0);
  // Toldo: gomos listrados, caídos para a frente, entre dois postes
  for (const x of [-1.3, 1.3]) m.tubo(barraca, MADEIRA_ESCURA, [[x, 0, -0.62, 0.07], [x, 2.3, -0.62, 0.06]], { contorno: 0.018 });
  const GOMOS = 7;
  for (let i = 0; i < GOMOS; i++) {
    const x = (i - (GOMOS - 1) / 2) * 0.42;
    m.ovo(barraca, i % 2 ? BRANCO : VERMELHO, [x, 2.2, -0.72], [0.225, 0.13, 0.62], { lados: 9, giro: [0.62, 0, 0] });
  }
  // A placa: uma concha grande no alto
  montarConcha(m, barraca, [0, 2.55, -0.95], 0.7, 0xffb3c8, 0xffe3ec);
  // No balcão: conchas à venda de um lado (as bananas ficam do outro)
  montarConcha(m, barraca, [0.75, ALTURA_DO_BALCAO + 0.06, -0.12], 0.32, 0x7fd8e8, 0xc8f3fa);
  montarConcha(m, barraca, [1.12, ALTURA_DO_BALCAO + 0.05, 0.1], 0.26, 0xffd35c, 0xfff0b8);
  // Barril com uma concha em cima
  m.aneis(barraca, MADEIRA, [
    { y: 0, pontos: anelRedondo(10, 0.3, 0.3), luz: 0.85 }, { y: 0.35, pontos: anelRedondo(10, 0.38, 0.38) }, { y: 0.72, pontos: anelRedondo(10, 0.31, 0.31), luz: 1.06 },
  ], [-1.75, 0, 0.35]);
  for (const [y, raio] of [[0.12, 0.35], [0.54, 0.37]]) m.aneis(barraca, 0x6a7080, [{ y, pontos: anelRedondo(10, raio, raio) }, { y: y + 0.07, pontos: anelRedondo(10, raio, raio) }], [-1.75, 0, 0.35], 0);
  montarConcha(m, barraca, [-1.75, 0.74, 0.35], 0.34, 0xffa27a, 0xffd9c4);
  // O cacho de bananas, do outro lado
  for (let i = 0; i < 5; i++) {
    const [x, abre] = [-0.95 + (i - 2) * 0.1, (i - 2) * 0.07];
    m.tubo(barraca, 0xffd93b, [[-0.95, ALTURA_DO_BALCAO + 0.36, -0.12, 0.03], [x + abre * 0.5, ALTURA_DO_BALCAO + 0.24, 0.1, 0.065], [x + abre, ALTURA_DO_BALCAO + 0.08, 0.2, 0.06], [x + abre, ALTURA_DO_BALCAO + 0.02, 0.32, 0.025]], { contorno: 0.014 });
  }
  achatarLugares(barraca, []);
  juntarPecasParadas(barraca);
  return barraca;
}

// { grupo, falar(estaFalando), atualizar(segundos, x, z) }: x e z do jogador em volta do meio da ilha
export function criarBarracaDoVendedor(opcoes) {
  const grupo = montarBarraca(opcoes);
  grupo.position.set(LUGAR_DA_BARRACA.x, 0, LUGAR_DA_BARRACA.z);
  const { modelo, partes } = criarModeloDoMorador('eremita', opcoes);
  modelo.position.set(-0.08, ALTURA_DO_BALCAO, 0.02);
  modelo.scale.setScalar(TAMANHO_DO_VENDEDOR);
  grupo.add(modelo);
  let tempo = 0;
  let fala = 0;
  let estaFalando = false;
  return {
    grupo,
    falar(vaiFalar) {
      estaFalando = vaiFalar;
    },
    // Longe, ele acena; perto, olha para o macaquinho
    atualizar(segundos, x, z) {
      tempo += segundos;
      fala += ((estaFalando ? 1 : 0) - fala) * (1 - Math.exp(-8 * segundos));
      const alvo = Math.max(-1, Math.min(1, Math.atan2(x - LUGAR_DA_BARRACA.x, Math.max(0.5, z - LUGAR_DA_BARRACA.z))));
      modelo.rotation.y += (alvo - modelo.rotation.y) * (1 - Math.exp(-5 * segundos));
      const estaLonge = Math.hypot(x - LUGAR_DA_BARRACA.x, z - LUGAR_DA_BARRACA.z) > DISTANCIA_PARA_COMPRAR;
      posarMorador(partes, { tempo, fala, alegria: estaLonge ? 0.45 : 0 });
    },
  };
}

// A concha que segura um golpe, girando em volta do macaquinho
export function criarConchaEscudo(cena, opcoes) {
  const grupo = new THREE.Group();
  const m = criarMontador('concha-escudo', opcoes);
  montarConcha(m, grupo, [0, -0.2, 0], 0.42, 0x7fd8e8, 0xe4fbff);
  achatarLugares(grupo, []);
  juntarPecasParadas(grupo);
  grupo.visible = false;
  cena.add(grupo);
  let angulo = 0;
  return {
    atualizar(segundos, posicao, estaVisivel) {
      grupo.visible = estaVisivel;
      if (!estaVisivel) return;
      angulo += segundos * VOLTAS_DA_CONCHA;
      grupo.position.set(posicao.x + Math.sin(angulo) * DISTANCIA_DA_CONCHA, posicao.y + 0.75 + Math.sin(angulo * 1.7) * 0.06, posicao.z + Math.cos(angulo) * DISTANCIA_DA_CONCHA);
      grupo.rotation.y = angulo;
    },
  };
}
