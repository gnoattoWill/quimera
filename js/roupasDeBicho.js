// Bicho de roupa (versão 1.0.72, pedido do dono; ROGUELITE 5): o bicho vestido, no desenho do macaquinho
// (kit das formas fofas, contorno preto, cores chapadas). O rosto dele fica sempre à vista.
// Preso na junta da cabeça e montado junto com o corpo (personagem.js); cada cor vira um desenho só.
// É só enfeite (o poder saiu na versão 1.0.83). Segue o MODELAGEM.md.
import { CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarMontador, BRANCO } from './montadorFofo.js';
import { LARGURA, ALTURA, FUNDO, FINO } from './medidasDaCabeca.js';

// ===== Valores para ajustar testando =====
const CORES_DO_PEIXE = { corpo: 0x2f9be0, nadadeira: 0xffb52a };
// Versão 1.1.36: nas cores dos modelos do dono
const CORES_DO_CAVALO_MARINHO = { corpo: 0xffa63d, creme: 0xffe38a, coral: 0xff6f61 };
const BOCA = 0x5c1a1e;
const CORES_DO_POLVO = { corpo: 0xf2609e, claro: 0xffb0d0 };
// ========================================

// O capuz: um ovo maior que a cabeça e mais para trás; o rosto sai pela frente. Devolve a beira por onde ele
// sai (os pontos em que os dois ovos se cruzam), para a boca do peixe
function porCapuz(m, pai, cor, [cx, cy, cz], [largura, altura, fundo]) {
  m.ovo(pai, cor, [cx, cy, cz], [largura, altura, fundo], { lados: 16 });
  const beira = [];
  const VOLTAS = 22;
  for (let i = 0; i <= VOLTAS; i++) {
    const volta = (i / VOLTAS) * Math.PI * 2;
    let ponto = null;
    for (let abertura = 0.4; abertura < 2.2; abertura += 0.01) {
      const alturaNaCabeca = Math.sin(abertura) * Math.cos(volta);
      const estreita = 1 - FINO * (alturaNaCabeca + 1) * 0.5;
      ponto = [LARGURA * estreita * Math.sin(abertura) * Math.sin(volta), ALTURA * alturaNaCabeca, FUNDO * estreita * Math.cos(abertura)];
      if (((ponto[0] - cx) / largura) ** 2 + ((ponto[1] - cy) / altura) ** 2 + ((ponto[2] - cz) / fundo) ** 2 < 1) break;
    }
    beira.push(ponto);
  }
  return beira;
}
const comRaio = (caminho, raio) => caminho.map(([x, y, z]) => [x, y, z, raio]);

// Uma faixa em volta do capuz, a "atras" metros do meio dele
const CAPUZ = { meio: [0, 0.075, -0.1], tamanho: [0.435, 0.435, 0.405] };
function porFaixa(m, cabeca, cor, atras, grossura) {
  const { meio: [x, y, z], tamanho: [largura, altura, fundo] } = CAPUZ;
  const volta = Math.sqrt(1 - (atras / fundo) ** 2);
  m.ovo(cabeca, cor, [x, y, z - atras], [largura * volta + 0.014, altura * volta + 0.014, grossura], { lados: 16, contorno: 0.008 });
}

// O peixe engoliu a cabeça dele: a boca é a beira do gorro, em volta do rosto
function montarGorroDePeixe(m, cabeca, { corpo, nadadeira }) {
  const beira = porCapuz(m, cabeca, corpo, CAPUZ.meio, CAPUZ.tamanho);
  m.tubo(cabeca, nadadeira, comRaio(beira, 0.036), { lados: 7, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.3 });
  // Dentinhos redondos no lábio de cima
  for (const i of [-3, -1, 1, 3]) {
    const [x, y, z] = beira[(i + 22) % 22];
    m.ovo(cabeca, BRANCO, [x, y - 0.035, z + 0.018], [0.026, 0.03, 0.016], { lados: 7, contorno: 0.006 });
  }
  for (const lado of [-1, 1]) {
    // Olhões em cima, dos lados
    m.ovo(cabeca, BRANCO, [lado * 0.235, 0.365, 0.115], [0.105, 0.115, 0.075], { lados: 12, contorno: CONTORNO_DOS_DETALHES * 1.3, giro: [-0.35, lado * 0.55, 0] });
    m.olho(cabeca, lado * 0.258, 0.375, 0.175, 0.066, lado * 0.45);
    m.ovo(cabeca, 0xff8fa5, [lado * 0.32, 0.235, 0.135], [0.045, 0.028, 0.02], { lados: 7, contorno: 0, giro: [0, lado * 0.9, 0] });
    // Nadadeiras no lugar das orelhas
    m.ovo(cabeca, nadadeira, [lado * 0.5, 0.06, -0.13], [0.15, 0.09, 0.03], { lados: 10, contorno: CONTORNO_DOS_DETALHES * 1.3, giro: [0, lado * 0.5, lado * -0.45] });
  }
  // A nadadeira das costas e o rabo
  for (const [y, z, tamanho] of [[0.51, 0.0, 0.085], [0.5, -0.14, 0.11], [0.42, -0.3, 0.09]]) m.ovo(cabeca, nadadeira, [0, y, z], [0.03, tamanho, tamanho * 0.95], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.3 });
  for (const sinal of [-1, 1]) m.ovo(cabeca, nadadeira, [0, 0.06 + sinal * 0.085, -0.575], [0.035, 0.12, 0.07], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.3, giro: [sinal * -0.65, 0, 0] });
  m.ovo(cabeca, corpo, [0, 0.06, -0.48], [0.07, 0.085, 0.09], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.3 });
}

// O focinho comprido e a coroa em cima da testa, anéis em volta e a barbatana atrás
function montarGorroDeCavaloMarinho(m, cabeca) {
  const { corpo, creme, coral } = CORES_DO_CAVALO_MARINHO;
  const beira = porCapuz(m, cabeca, corpo, CAPUZ.meio, CAPUZ.tamanho);
  m.tubo(cabeca, creme, comRaio(beira, 0.034), { lados: 7, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.3 });
  for (const atras of [0.05, 0.22]) porFaixa(m, cabeca, creme, atras, 0.025);
  // O focinho: um tubo comprido, com listras e a boca aberta na ponta
  m.tubo(cabeca, corpo, [[0, 0.4, 0.08, 0.13], [0, 0.39, 0.24, 0.095], [0, 0.345, 0.38, 0.066], [0, 0.29, 0.52, 0.058], [0, 0.26, 0.6, 0.082]], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.3 });
  for (const [y, z, raio] of [[0.366, 0.32, 0.086], [0.318, 0.45, 0.07]]) m.ovo(cabeca, creme, [0, y, z], [raio, raio, 0.022], { lados: 9, contorno: 0, giro: [0.38, 0, 0] });
  m.ovo(cabeca, BOCA, [0, 0.257, 0.612], [0.05, 0.05, 0.02], { lados: 9, contorno: 0, giro: [0.38, 0, 0] });
  for (const lado of [-1, 1]) {
    m.ovo(cabeca, BRANCO, [lado * 0.2, 0.4, 0.13], [0.08, 0.09, 0.06], { lados: 10, contorno: CONTORNO_DOS_DETALHES * 1.3, giro: [-0.2, lado * 0.8, 0] });
    m.olho(cabeca, lado * 0.232, 0.405, 0.172, 0.054, lado * 0.65);
    m.ovo(cabeca, coral, [lado * 0.48, 0.05, -0.14], [0.12, 0.085, 0.028], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.3, giro: [0, lado * 0.5, lado * -0.45] });
  }
  // A coroa: cinco pontas abertas em volta
  for (const [paraOLado, z, altura] of [[0, 0, 0.17], [-0.13, -0.05, 0.16], [0.13, -0.05, 0.16], [-0.08, -0.18, 0.14], [0.08, -0.18, 0.14]]) {
    m.tubo(cabeca, coral, [[paraOLado, 0.46, z, 0.05], [paraOLado * 1.25, 0.5 + altura * 0.45, z, 0.034], [paraOLado * 1.7, 0.5 + altura, z, 0.006]], { lados: 6, contorno: CONTORNO_DOS_DETALHES * 1.2 });
  }
  for (const [y, tamanho] of [[0.24, 0.1], [0.08, 0.12], [-0.08, 0.09]]) m.ovo(cabeca, coral, [0, y, -0.52], [0.028, tamanho * 0.75, tamanho], { lados: 9, contorno: CONTORNO_DOS_DETALHES * 1.3 });
}

// A cabeça redonda e alta do polvo, com os tentáculos caindo em volta do rosto e enrolando a ponta
function montarGorroDePolvo(m, cabeca) {
  const { corpo, claro } = CORES_DO_POLVO;
  const beira = porCapuz(m, cabeca, corpo, CAPUZ.meio, CAPUZ.tamanho);
  m.tubo(cabeca, claro, comRaio(beira, 0.03), { lados: 7, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.3 });
  m.ovo(cabeca, corpo, [0, 0.46, -0.14], [0.34, 0.25, 0.32], { lados: 14, contorno: CONTORNO_DOS_DETALHES * 1.6 });
  for (const lado of [-1, 1]) {
    m.ovo(cabeca, BRANCO, [lado * 0.16, 0.44, 0.13], [0.085, 0.095, 0.06], { lados: 11, contorno: CONTORNO_DOS_DETALHES * 1.3, giro: [-0.25, lado * 0.4, 0] });
    m.olho(cabeca, lado * 0.17, 0.445, 0.182, 0.056, lado * 0.35);
    m.ovo(cabeca, claro, [lado * 0.17, 0.62, 0.02], [0.05, 0.035, 0.04], { lados: 7, contorno: 0 });
    // Do rosto para a nuca
    for (const angulo of [0.95, 1.6, 2.25, 2.85]) {
      const [paraOLado, paraFrente] = [lado * Math.sin(angulo), Math.cos(angulo)];
      const ponto = (longe, y, raio) => [paraOLado * longe, y, -0.1 + paraFrente * longe, raio];
      m.tubo(cabeca, corpo, [ponto(0.36, -0.16, 0.075), ponto(0.44, -0.3, 0.066), ponto(0.5, -0.4, 0.052), ponto(0.59, -0.42, 0.038), ponto(0.61, -0.34, 0.024)], { lados: 7, contorno: CONTORNO_DOS_DETALHES * 1.2 });
    }
  }
}

// m: o montador; cabeca: um grupo preso na junta do corpo
const MONTAGENS = {
  peixe: (m, cabeca) => montarGorroDePeixe(m, cabeca, CORES_DO_PEIXE),
  cavaloMarinho: montarGorroDeCavaloMarinho,
  polvo: montarGorroDePolvo,
};
// Todas cobrem o topete
export const roupaDeBichoCobreOTopete = (id) => Boolean(MONTAGENS[id]);

// criarJunta(pai, x, y, z): uma junta do corpo que não é achatada (personagem.js). Devolve o grupo da roupa, ou null
export function montarRoupaDeBicho(id, cabeca, criarJunta, opcoes) {
  if (!MONTAGENS[id]) return null;
  const grupo = criarJunta(cabeca, 0, 0, 0);
  MONTAGENS[id](criarMontador('bicho-' + id, opcoes, true), grupo);
  return grupo;
}

// tamanho: 0 a 1 (aparecendo no "puf"; passa um pouco de 1 e volta)
export function mudarTamanhoDaRoupa(grupo, tamanho) {
  if (!grupo) return;
  grupo.visible = tamanho > 0.01;
  grupo.scale.setScalar(Math.max(0.01, tamanho));
}
