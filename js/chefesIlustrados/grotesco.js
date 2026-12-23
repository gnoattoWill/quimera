// Os detalhes grotescos dos chefes Ilustrados (versão 1.0.68, pedido do dono: "mais parecidos com os antigos"):
// sobrancelha de bravo, cracas, verrugas, corda, baba, gengiva, bolsas inchadas e presas tortas.
// Todos usam UMA pintura dividida em faixas (uma faixa por tipo de peça): por mais detalhes que o chefe tenha,
// eles custam um desenho só. Os dentes e presas usam a pintura "dente" da oficina (kit.js).
import * as THREE from 'three';
import { V, suave, misturar, mudarCor, ruido, criarTubo } from './estilo.js';
import { juntarPecasParadas } from '../juntarPecas.js';

const LARGURA_DA_FAIXA = 64; // pontos da pintura
const BEIRA_DA_FAIXA = 0.08; // de cada lado, para uma cor não vazar na outra
const ESCURO = [30, 22, 26];
const riscar = (v, quantos) => Math.abs(((v * quantos) % 1) - 0.5) * 2; // 0 no meio de cada risco, 1 na beira

// Cada faixa: (u ao longo da peça, v em volta) → cor
const FAIXAS_DE_TODOS = {
  craca: (u, v) => { const c = [206, 194, 164]; mudarCor(c, [128, 112, 92], suave(0.55, 0.95, riscar(v, 6)) * 0.7 + suave(0.2, 0, u) * 0.4); mudarCor(c, ESCURO, suave(0.66, 0.74, u)); return c; },
  corda: (u, v) => { const c = [184, 166, 118]; mudarCor(c, [112, 94, 62], suave(0.5, 0.95, riscar(u * 9 + v, 1))); return c; },
  baba: (u, v) => { const c = [178, 214, 132]; mudarCor(c, [236, 250, 206], suave(0.12, 0.04, Math.abs(v - 0.3))); mudarCor(c, [132, 176, 96], suave(0.6, 1, u) * 0.4); return c; },
  gengiva: (u, v) => { const c = [176, 66, 88]; mudarCor(c, [112, 32, 56], suave(0.5, 0.95, riscar(u, 7)) * 0.7); mudarCor(c, [236, 140, 146], suave(0.1, 0.03, Math.abs(v - 0.3)) * 0.7); return c; },
};
// Faixa de uma cor do próprio chefe: mais escura no pé e mais clara na ponta, com rugas
export const criarFaixaDaPele = (cor, { claro = 0.28, rugas = 0.35 } = {}) => (u, v) => {
  const c = [...cor]; mudarCor(c, ESCURO, suave(0.35, 0, u) * 0.35 + suave(0.5, 0.95, riscar(u + 0.05 * Math.sin(v * 12), 5)) * rugas); mudarCor(c, [255, 240, 220], suave(0.6, 1, u) * claro); return c;
};

// Distância (na pintura) até uma linha quebrada: para pintar veias e cicatrizes.
// pontos: [u, v]; esticar: quantas vezes o corpo é mais comprido (u) do que a volta dele (v)
export function criarTraco(pontos, esticar = 1, alcance = 0.06) {
  const us = pontos.map((p) => p[0]), vs = pontos.map((p) => p[1]), folga = alcance / esticar;
  const menorU = Math.min(...us) - folga, maiorU = Math.max(...us) + folga, menorV = Math.min(...vs) - alcance, maiorV = Math.max(...vs) + alcance;
  return (u, v) => {
    if (u < menorU || u > maiorU || v < menorV || v > maiorV) return 9;
    let perto = 9;
    for (let i = 0; i < pontos.length - 1; i++) {
      const [ua, va] = pontos[i], du = (pontos[i + 1][0] - ua) * esticar, dv = pontos[i + 1][1] - va, a = (u - ua) * esticar, b = v - va;
      const onde = Math.min(1, Math.max(0, (a * du + b * dv) / (du * du + dv * dv)));
      perto = Math.min(perto, Math.hypot(a - du * onde, b - dv * onde));
    }
    return perto;
  };
}
// Cicatriz clara, já fechada (feridas abertas e arpões saíram na versão 1.0.69, pedido do dono)
export function pintarCicatriz(c, distancia, cor, grossura = 0.007) { if (distancia > grossura * 2) return; mudarCor(c, ESCURO, suave(grossura * 2, grossura * 1.1, distancia) * 0.4); mudarCor(c, cor, suave(grossura * 1.2, grossura * 0.6, distancia)); }

// o: a oficina do chefe (kit.js). faixas: as cores só dele, como { sobrancelha, verruga, bolsa }
export function abrirDetalhes(o, faixas) {
  const todas = { ...FAIXAS_DE_TODOS, ...faixas }, nomes = Object.keys(todas), quantas = nomes.length;
  const material = o.material('detalhes', LARGURA_DA_FAIXA * quantas, 64, (u, v) => { const onde = Math.min(quantas - 0.001, Math.max(0, u * quantas)), qual = Math.floor(onde); return todas[nomes[qual]](Math.min(1, Math.max(0, (onde - qual - BEIRA_DA_FAIXA) / (1 - 2 * BEIRA_DA_FAIXA))), v); });
  const grupos = new Set(), postas = new Set(), anotar = (pai, peca) => { grupos.add(pai); postas.add(peca); return peca; }, presasDoCorpo = new Map();
  const d = {
    // Põe a peça usando a faixa pedida
    por(pai, forma, faixa) {
      const uv = forma.attributes.uv, qual = nomes.indexOf(faixa);
      for (let i = 0; i < uv.count; i++) uv.setX(i, (qual + misturar(BEIRA_DA_FAIXA, 1 - BEIRA_DA_FAIXA, uv.getX(i))) / quantas);
      return anotar(pai, o.por(pai, forma, material));
    },
    tubo: (pai, faixa, pontos, raios, lados = 6, achatado = 1) => d.por(pai, criarTubo(pontos, raios, lados, achatado), faixa),
    // Um lugar na pele de um Corpo. angulo: a partir das costas, positivo para o lado +x.
    // Devolve o grupo que acompanha o corpo ali, o ponto e para onde a pele aponta
    naPele(corpo, u, angulo, folga = 0.97) {
      const chaveDoLugar = Math.round(u * 12) / 12; // detalhes vizinhos dividem o grupo
      if (!presasDoCorpo.has(corpo)) presasDoCorpo.set(corpo, new Map());
      const minhas = presasDoCorpo.get(corpo); if (!minhas.has(chaveDoLugar)) minhas.set(chaveDoLugar, corpo.prender(chaveDoLugar));
      const pai = minhas.get(chaveDoLugar), q = corpo.quadro(chaveDoLugar), noMundo = corpo.ponto(u, Math.PI + angulo, folga).sub(q.p), raioX = corpo.medir(u, 1), raioY = corpo.medir(u, Math.cos(angulo) < 0 ? 3 : 2);
      return { pai, lugar: V(noMundo.dot(q.x), noMundo.dot(q.n), noMundo.dot(q.t)), direcao: V(Math.sin(angulo) / raioX, Math.cos(angulo) / raioY, 0).normalize() };
    },
    // Um vulcãozinho de casca com o furo escuro
    craca: (pai, lugar, direcao, tamanho) => d.tubo(pai, 'craca', [-0.3, 0.5, 1, 0.98, 0.5].map((altura) => lugar.clone().addScaledVector(direcao, altura * tamanho)), [1.05, 0.78, 0.52, 0.34, 0.02].map((raio) => raio * tamanho), 6),
    verruga: (pai, lugar, direcao, tamanho, faixa = 'verruga') => d.tubo(pai, faixa, [-0.35, 0.3, 0.62, 0.74].map((altura) => lugar.clone().addScaledVector(direcao, altura * tamanho)), [1.05, 0.86, 0.45, 0.02].map((raio) => raio * tamanho), 6),
    // Saco de pele inchado (veneno, papo, caroço)
    bolsa: (pai, lugar, direcao, tamanho, faixa = 'bolsa') => d.tubo(pai, faixa, [-0.5, 0.05, 0.55, 0.88, 1].map((altura) => lugar.clone().addScaledVector(direcao, altura * tamanho)), [0.8, 1, 0.8, 0.42, 0.02].map((raio) => raio * tamanho), 8),
    // lista: [u, angulo, tamanho]
    cracas: (corpo, lista) => { for (const [u, angulo, tamanho] of lista) { const { pai, lugar, direcao } = d.naPele(corpo, u, angulo); d.craca(pai, lugar, direcao, tamanho); } },
    verrugas: (corpo, lista) => { for (const [u, angulo, tamanho] of lista) { const { pai, lugar, direcao } = d.naPele(corpo, u, angulo); d.verruga(pai, lugar, direcao, tamanho); } },
    bolsas: (corpo, lista) => { for (const [u, angulo, tamanho] of lista) { const { pai, lugar, direcao } = d.naPele(corpo, u, angulo); d.bolsa(pai, lugar, direcao, tamanho); } },
    // Fio grosso que escorre reto para baixo e termina numa gota. abaixo: para onde é "para baixo" naquele grupo
    baba: (pai, lugar, comprimento, grossura, abaixo = V(0, -1, 0)) => d.tubo(pai, 'baba', [0, 0.25, 0.7, 0.88, 1].map((quanto) => lugar.clone().addScaledVector(abaixo, comprimento * quanto)), [1.5, 0.55, 0.42, 1.05, 0.05].map((k) => k * grossura), 5),
    // Dente torto com volume: sai da base, entorta e afina até a ponta
    presa: (pai, base, ponta, grossura, torto = 0) => anotar(pai, o.por(pai, criarTubo([base, base.clone().lerp(ponta, 0.5).add(V(torto, 0, 0.02)), ponta], [grossura, grossura * 0.74, grossura * 0.06], 5), o.dente())),
    // Rede velha enrolada: voltas tortas em torno do corpo, perto de u
    rede(corpo, u, voltas, grossura) { for (const [desvio, torto] of voltas) { let pai; const pontos = Array.from({ length: 11 }, (_, i) => { const lugar = d.naPele(corpo, u, (i / 10) * Math.PI * 2, 1.05); pai = lugar.pai; return lugar.lugar.add(V(0, 0, desvio + (i % 2 ? torto : -torto) * (i % 10 ? 1 : 0))); }); d.tubo(pai, 'corda', pontos, pontos.map(() => grossura), 3); } },
    // Sobrancelha grossa que desce para o meio da cara: é ela que deixa o olho com raiva. olho: o grupo do olho (olha para +z).
    // Fica num grupo só dela: na careta (reacoesDosChefes.js) o olho salta e a empurra para cima e para a frente
    sobrancelha(olho, lado, raio, { peso = 1, faixa = 'sobrancelha' } = {}) {
      const sobrancelha = new THREE.Group(); olho.add(sobrancelha); Object.assign(olho.userData, { raio, sobrancelha });
      return d.tubo(sobrancelha, faixa, [V(-lado * 1.3 * raio, 0.02 * raio, 0.95 * raio), V(-lado * 0.75 * raio, 0.34 * raio, 1.12 * raio), V(lado * 0.25 * raio, 0.86 * raio, 0.86 * raio), V(lado * 1.15 * raio, 1.34 * raio, 0.3 * raio), V(lado * 1.55 * raio, 1.5 * raio, -0.15 * raio)], [0.12, 0.42, 0.52, 0.42, 0.06].map((k) => k * raio * peso), 6);
    },
    // Junta os detalhes parados de cada grupo numa peça só (menos ossos para o jogo mexer)
    juntar() { // só os detalhes: o resto (braços, pálpebras) continua solto para a pose mexer
      for (const grupo of grupos) { const doChefe = []; grupo.traverse((peca) => { if (peca.isMesh && !postas.has(peca)) doChefe.push(peca); }); juntarPecasParadas(grupo, doChefe, { guardar: false }); }
    },
  };
  return d;
}
