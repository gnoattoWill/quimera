// Bicho de roupa (versão 1.0.72, pedido do dono; ROGUELITE 5): o bicho vestido, no desenho do macaquinho
// (kit das formas fofas, contorno preto, cores chapadas). O rosto dele fica sempre à vista.
// Preso na junta da cabeça e montado junto com o corpo (personagem.js); cada cor vira um desenho só.
// É só enfeite (o poder saiu na versão 1.0.83). Segue o MODELAGEM.md.
import { CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarMontador, BRANCO } from './montadorFofo.js';
import { LARGURA, ALTURA, FUNDO, FINO } from './medidasDaCabeca.js';

// ===== Valores para ajustar testando =====
const CORES_DO_PEIXE = { corpo: 0x2f9be0, nadadeira: 0xffb52a };
// Versão 1.1.19: um gorro para cada peixe
const CORES_DO_BAIACU = { corpo: 0xffd23c, nadadeira: 0xf29a2e, espinho: 0xd9781e };
const CORES_DO_PALHACO = { corpo: 0xff7a1e, nadadeira: 0xff8f38, faixa: 0xffffff };
const CORES_DA_PIRANHA = { corpo: 0x2f7f86, nadadeira: 0xe23a34 };
const CORES_DA_BORBOLETA = { corpo: 0x9355de, nadadeira: 0xffcf38, faixa: 0xffd640 };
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

// Uma faixa em volta do capuz, a "atras" metros do meio dele
const CAPUZ = { meio: [0, 0.075, -0.1], tamanho: [0.435, 0.435, 0.405] };
function porFaixa(m, cabeca, cor, atras, grossura) {
  const { meio: [x, y, z], tamanho: [largura, altura, fundo] } = CAPUZ;
  const volta = Math.sqrt(1 - (atras / fundo) ** 2);
  m.ovo(cabeca, cor, [x, y, z - atras], [largura * volta + 0.014, altura * volta + 0.014, grossura], { lados: 16, contorno: 0.008 });
}

// O peixe engoliu a cabeça dele: a boca é a beira do gorro, em volta do rosto
function montarGorroDePeixe(m, cabeca, { corpo, nadadeira }, tamanhoDosDentes = 1) {
  const beira = porCapuz(m, cabeca, corpo, CAPUZ.meio, CAPUZ.tamanho);
  m.tubo(cabeca, nadadeira, comRaio(beira, 0.036), { lados: 7, lado: [0, 0, 1], contorno: CONTORNO_DOS_DETALHES * 1.3 });
  // Dentinhos redondos no lábio de cima
  for (const i of [-3, -1, 1, 3]) {
    const [x, y, z] = beira[(i + 22) % 22];
    m.ovo(cabeca, BRANCO, [x, y - 0.035 * tamanhoDosDentes, z + 0.018], [0.026 * tamanhoDosDentes, 0.03 * tamanhoDosDentes, 0.016], { lados: 7, contorno: 0.006 });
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
  baiacu(m, cabeca) {
    montarGorroDePeixe(m, cabeca, CORES_DO_BAIACU);
    // Espinhos curtos, do capuz para fora
    const { meio, tamanho } = CAPUZ;
    for (const [paraOLado, paraCima] of [[0.5, 0.35], [0.95, 0.5], [0.3, 0.85], [0.8, 0.95], [1.25, 0.95], [0.6, 1.4], [1.15, 1.45]]) {
      for (const lado of [-1, 1]) {
        // paraOLado: 0 em cima, 1,5 na orelha; paraCima: 0 na testa, 3 na nuca
        const direcao = [lado * Math.sin(paraOLado), Math.cos(paraOLado) * Math.cos(paraCima - 0.9), -Math.cos(paraOLado) * Math.sin(paraCima - 0.9) - 0.25 * paraCima];
        const comprimento = Math.hypot(...direcao);
        const ponto = (sobra) => direcao.map((valor, eixo) => meio[eixo] + (valor / comprimento) * (tamanho[eixo] + sobra));
        m.tubo(cabeca, CORES_DO_BAIACU.espinho, [[...ponto(-0.03), 0.036], [...ponto(0.03), 0.022], [...ponto(0.085), 0.004]], { lados: 5, contorno: CONTORNO_DOS_DETALHES });
      }
    }
  },
  peixePalhaco(m, cabeca) {
    montarGorroDePeixe(m, cabeca, CORES_DO_PALHACO);
    porFaixa(m, cabeca, CORES_DO_PALHACO.faixa, -0.1, 0.035);
    porFaixa(m, cabeca, CORES_DO_PALHACO.faixa, 0.18, 0.05);
  },
  piranha: (m, cabeca) => montarGorroDePeixe(m, cabeca, CORES_DA_PIRANHA, 1.7), // dentões
  peixeBorboleta(m, cabeca) {
    montarGorroDePeixe(m, cabeca, CORES_DA_BORBOLETA);
    porFaixa(m, cabeca, CORES_DA_BORBOLETA.faixa, -0.1, 0.035);
    porFaixa(m, cabeca, CORES_DA_BORBOLETA.faixa, 0.18, 0.065);
  },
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
