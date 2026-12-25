// Bicho de roupa (versão 1.0.72, pedido do dono; ROGUELITE 5): o bicho vestido, no desenho do macaquinho
// (kit das formas fofas, contorno preto, cores chapadas). O rosto dele fica sempre à vista.
// Preso na junta da cabeça e montado junto com o corpo (personagem.js); cada cor vira um desenho só.
// É só enfeite (o poder saiu na versão 1.0.83). Segue o MODELAGEM.md.
import { CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarMontador, BRANCO } from './montadorFofo.js';
import { LARGURA, ALTURA, FUNDO, FINO } from './medidasDaCabeca.js';

// ===== Valores para ajustar testando =====
const CORES_DO_PEIXE = { corpo: 0x2f9be0, nadadeira: 0xffb52a };
const CORES_DO_BOCHECHUDO = { corpo: 0xf0703a, nadadeira: 0x3ac8c0, papada: 0xfff4dc };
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

// O peixe engoliu a cabeça dele: a boca é a beira do gorro, em volta do rosto
function montarGorroDePeixe(m, cabeca, { corpo, nadadeira }) {
  const beira = porCapuz(m, cabeca, corpo, [0, 0.075, -0.1], [0.435, 0.435, 0.405]);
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

// m: o montador; cabeca: um grupo preso na junta do corpo
const MONTAGENS = {
  peixe: (m, cabeca) => montarGorroDePeixe(m, cabeca, CORES_DO_PEIXE),
  // Versão 1.1.7: o mesmo gorro, nas cores dele, com as duas bochechas cheias
  bochechudo(m, cabeca) {
    montarGorroDePeixe(m, cabeca, CORES_DO_BOCHECHUDO);
    for (const lado of [-1, 1]) m.ovo(cabeca, CORES_DO_BOCHECHUDO.papada, [lado * 0.39, -0.12, 0.02], [0.15, 0.17, 0.19], { lados: 12, contorno: CONTORNO_DOS_DETALHES * 1.3 });
  },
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
