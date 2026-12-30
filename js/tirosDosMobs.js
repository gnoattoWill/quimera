// Os tiros dos bichos (versão 1.1.1, pedido do dono: "uma por uma em outros padrões de bullet hell"). O bicho não bate com o
// corpo: para longe, aponta para o jogador e sopra, UM DE CADA VEZ, virando o corpo; juntos, os tiros formam um desenho com
// vãos para passar. mobs.js diz a hora (contexto.comecarSopro e contexto.soprar); aqui se decide para onde vai cada um.
//
// Um desenho para cada bicho (versão 1.1.36, pedido do dono):
// - cavalo-marinho, vaivém: varre a frente de um lado ao outro com bolhas, como uma mangueira (metade delas desde a 1.1.43,
//   pedido do dono: o mesmo tempo soprando, com vãos maiores)
// - polvo, espiral: dá uma volta inteira em si mesmo soltando gotas de tinta, que cegam (cegueira.js)
// Desde os bichos abissais, o desenho é o do golpe (regras.golpe), e desde a 1.2.15 (pedido do dono) cada bicho ganha o seu:
// - Pepino-mil-dedos, leque: cinco bolhas de uma vez; o leque seguinte passa nos vãos do anterior
// - Sem-cara, lâminas: duas de vento, que se abrem, se cruzam onde o jogador estava e voltam para ele
// - Três-pontas, cata-vento: três braços de lascas de gelo, que giram com ele (versão 1.2.16, com os dois seguintes)
// - Sete-olhos, olhos: aparecem parados em volta dele e partem um a um para onde o jogador estiver (projeteis.js, "parado")
// - Pelicano, bola de gelo: vai até onde o jogador estava e estoura em 6 lascas (projeteis.js, "lascas")
// - Escafandro vazio, bolha grande: lenta, segue o jogador e estoura em cruz (versão 1.2.17; projeteis.js, "persegue")
// - Barril trancado, bala de canhão: rola pelo chão e quica nas bordas e nas pedras (versão 1.2.17; projeteis.js, "quica")
// Quem não sopra: o Peixe de pé, com o jato (jatoDeAgua.js), e os de golpesDosMobs.js.

import { LISTA_DE_BICHOS } from './bichosDasIlhas.js';
import { RITMO_DOS_TIROS_DOS_BICHOS } from './projeteis.js';

// ===== Valores para ajustar testando =====
const MAXIMO_DE_TIROS_NA_TELA = 60; // contando os do chefe: acima disto a bolha não sai
const ILHA_DO_AUMENTO_MAXIMO = 3;
const REDUCAO_COM_CHEFE = 0.65; // na luta do chefe, os bichos sopram menos
const VELOCIDADE = 2.8; // m/s (vezes o ritmo dos bichos, projeteis.js)
const ALTURA_DE_QUEM_VOA = 1.15; // metros: a gota sai do corpo e desce até a altura dos outros tiros
const RAPIDEZ_DE_VIRAR = 14; // o corpo vira para onde vai a próxima bolha
// bolha: o tipo em projeteis.js; quantidade: na ilha 1; aMais: por ilha; intervalo: segundos entre uma bolha e outra
// mirar(tiro, i, quantidade): preenche o tiro da bolha i; "lado" (1 ou -1) muda a cada sopro
// deUmaVez(i): quantas saem juntas na vez i (senão, uma), e mirar(tiro, i, quantidade, qual, distância até o jogador). curva: radianos por segundo
const GIRO_DO_CATAVENTO = 0.17; // radianos entre uma vez e outra
const OLHO_PARADO = 0.95; // segundos
const ENTRE_AS_DO_LEQUE = 0.34; // radianos
const LAMINAS = { abertura: 1, velocidade: 5.4, perto: 2.4, longe: 6 }; // radianos; m/s; metros: de onde a onde elas se cruzam
const DESENHOS = {
  bolhas: {
    bolha: 'bolhaDoMob', quantidade: 6, aMais: 1.5, intervalo: 0.24,
    mirar(tiro, i, quantidade) {
      tiro.desvio = 0.8 * Math.sin((i / (quantidade - 1)) * Math.PI * 2);
    },
  },
  leque: {
    bolha: 'bolhaDoMob', quantidade: 2, aMais: 0.5, intervalo: 0.62,
    deUmaVez: (i) => 5 - (i % 2),
    mirar(tiro, i, quantidade, qual) {
      tiro.desvio = (qual - (4 - (i % 2)) / 2) * ENTRE_AS_DO_LEQUE;
    },
  },
  laminas: {
    bolha: 'lamina', quantidade: 1, aMais: 0.5, intervalo: 0.7, velocidade: LAMINAS.velocidade,
    deUmaVez: () => 2,
    // Cada uma anda num círculo que passa por ele e pelo jogador
    mirar(tiro, i, quantidade, qual, distancia) {
      const lado = qual ? 1 : -1;
      const { abertura, velocidade, perto, longe } = LAMINAS;
      const curva = (2 * velocidade * Math.sin(abertura)) / Math.max(perto, Math.min(longe, distancia));
      tiro.desvio = lado * abertura;
      tiro.curva = -lado * curva;
      tiro.duracao = (Math.PI * 2) / curva; // o círculo inteiro
    },
  },
  catavento: {
    bolha: 'lascaDeGelo', quantidade: 12, aMais: 2, intervalo: 0.13, gira: true,
    deUmaVez: () => 3,
    mirar(tiro, i, quantidade, qual) {
      tiro.desvio = ((qual + 0.5) / 3) * Math.PI * 2 + i * GIRO_DO_CATAVENTO; // começa com o jogador entre dois braços
    },
  },
  olhos: {
    bolha: 'olhoDoMob', quantidade: 7, aMais: 1, intervalo: 0.14, velocidade: 4.6, daBoca: 1.25, umAcertoSo: true,
    deUmaVez: () => 1,
    mirar(tiro, i, quantidade) {
      tiro.desvio = (i / quantidade) * Math.PI * 2;
      tiro.parado = OLHO_PARADO + i * 0.12; // saem mais espaçados do que chegam
    },
  },
  bolaDeGelo: {
    bolha: 'bolaDeGelo', quantidade: 1, aMais: 0.5, intervalo: 0.8, velocidade: 4.4,
    deUmaVez: () => 1,
    mirar(tiro, i, quantidade, qual, distancia) {
      tiro.desvio = 0;
      tiro.duracao = Math.max(1.5, distancia) / 4.4;
    },
  },
  bolhaGrande: {
    bolha: 'bolhaGrande', quantidade: 1, aMais: 0.5, intervalo: 0.9, velocidade: 2.3, daBoca: 0.7,
    deUmaVez: () => 1,
    mirar(tiro) {
      tiro.desvio = 0;
    },
  },
  balaDeCanhao: {
    bolha: 'balaDeCanhao', quantidade: 1, aMais: 0.5, intervalo: 0.7, velocidade: 4.8, daBoca: 0.7,
    deUmaVez: () => 1,
    mirar(tiro) {
      tiro.desvio = 0;
    },
  },
  tinta: {
    bolha: 'gotaDeTinta', quantidade: 14, aMais: 4.5, intervalo: 0.11,
    mirar(tiro, i, quantidade) {
      tiro.desvio = (i / quantidade) * Math.PI * 2;
    },
  },
};
// ========================================

const tiro = { desvio: 0, curva: 0, duracao: 0, parado: 0 }; // reaproveitado

// Os botões da sala de testes (versão 1.1.18). tipo: quem dá o golpe (mobs.js)
const NOMES_DOS_GOLPES = { jato: 'Jato', bolhas: 'Bolhas', tinta: 'Tinta', leque: 'Leque de bolhas', laminas: 'Lâminas de vento', morteiro: 'Bolas de fogo', rachadura: 'Rachadura de fogo', raio: 'Raio do olho', catavento: 'Cata-vento', olhos: 'Olhos', bolaDeGelo: 'Bola de gelo', choque: 'Choque', muro: 'Muro de pedras', bolhaGrande: 'Bolha que segue', balaDeCanhao: 'Bala de canhão', chuva: 'Chuva' };
export const GOLPES_DOS_BICHOS = LISTA_DE_BICHOS.map(({ id, nome, golpe }) => ({ nome: NOMES_DOS_GOLPES[golpe] + ' (' + nome + ')', tipo: id }));

// O que cada mob guarda do sopro dele (mob.sopro)
export function criarSopro() {
  return { desenho: null, lote: null, quantidade: 0, feitas: 0, espera: 0, frente: 0, lado: Math.random() < 0.5 ? 1 : -1, tempo: 0, jaAcertou: false };
}

// Quantos nesta ilha: mais nas de depois, menos com o chefe
export function medirQuantidade({ quantidade, aMais }, numeroDaIlha, chefeEstaLutando) {
  const ilhasAMais = Math.max(0, Math.min(numeroDaIlha, ILHA_DO_AUMENTO_MAXIMO) - 1);
  return Math.max(1, Math.round((quantidade + aMais * ilhasAMais) * (chefeEstaLutando ? REDUCAO_COM_CHEFE : 1)));
}

// Trava a mira em quem está na frente
export function comecarSopro(mob, numeroDaIlha, chefeEstaLutando) {
  const { sopro } = mob;
  sopro.desenho = DESENHOS[mob.regras.golpe];
  sopro.quantidade = medirQuantidade(sopro.desenho, numeroDaIlha, chefeEstaLutando);
  sopro.feitas = 0;
  sopro.lote = sopro.desenho.umAcertoSo ? { jaAcertou: false } : null;
  sopro.espera = 0;
  sopro.frente = mob.angulo;
  sopro.lado = -sopro.lado;
}

// A cada quadro do sopro. Devolve quantas bolhas saíram; acabou quando sopro.feitas chega em sopro.quantidade
export function soprarBolhas(projeteis, mob, segundos, jogador) {
  const { sopro } = mob;
  if (sopro.desenho.deUmaVez) return soprarJuntas(projeteis, mob, segundos, jogador);
  let sairam = 0;
  sopro.espera -= segundos;
  mirarBolha(sopro, sopro.feitas);
  while (sopro.espera <= 0 && sopro.feitas < sopro.quantidade) {
    mirarBolha(sopro, sopro.feitas);
    sopro.espera += sopro.desenho.intervalo;
    sopro.feitas += 1;
    if (projeteis.contar() >= MAXIMO_DE_TIROS_NA_TELA) continue;
    const angulo = sopro.frente + tiro.desvio;
    const distancia = mob.raio + 0.25; // sai da boca
    const bolha = projeteis.soltar(sopro.desenho.bolha, mob.x + Math.sin(angulo) * distancia, mob.z + Math.cos(angulo) * distancia, angulo, VELOCIDADE);
    if (!bolha) continue;
    if (mob.regras.voa) Object.assign(bolha, { altura: mob.modelo.position.y + ALTURA_DE_QUEM_VOA, desce: true });
    bolha.tamanho = 0.8 + Math.random() * 0.4; // umas maiores, outras menores
    sairam += 1;
  }
  const falta = sopro.frente + tiro.desvio - mob.angulo;
  mob.angulo += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-RAPIDEZ_DE_VIRAR * segundos));
  return sairam;
}

// Várias de uma vez. Ele se vira para o jogador entre uma vez e outra; o leque segura a frente, para o seguinte cair nos vãos
function soprarJuntas(projeteis, mob, segundos, jogador) {
  const { sopro } = mob;
  const { desenho } = sopro;
  sopro.espera -= segundos;
  if (sopro.espera > 0) return 0;
  if (desenho.velocidade) sopro.frente = mob.angulo = Math.atan2(jogador.x - mob.x, jogador.z - mob.z);
  const quantas = desenho.deUmaVez(sopro.feitas);
  const distancia = Math.hypot(jogador.x - mob.x, jogador.z - mob.z);
  let sairam = 0;
  for (let qual = 0; qual < quantas && projeteis.contar() < MAXIMO_DE_TIROS_NA_TELA; qual++) {
    tiro.curva = tiro.duracao = tiro.parado = 0;
    desenho.mirar(tiro, sopro.feitas, sopro.quantidade, qual, distancia);
    const angulo = sopro.frente + tiro.desvio * (desenho.gira ? sopro.lado : 1);
    const daBoca = desenho.daBoca ?? (desenho.velocidade ? 0.1 : mob.raio + 0.25); // as lâminas saem dele, para o círculo passar no jogador
    const novo = projeteis.soltar(desenho.bolha, mob.x + Math.sin(angulo) * daBoca, mob.z + Math.cos(angulo) * daBoca, angulo, desenho.velocidade ?? VELOCIDADE, tiro.curva);
    if (!novo) continue;
    novo.duracao = tiro.duracao / RITMO_DOS_TIROS_DOS_BICHOS;
    novo.parado = tiro.parado;
    novo.lote = sopro.lote;
    if (mob.regras.voa) Object.assign(novo, { altura: mob.modelo.position.y + ALTURA_DE_QUEM_VOA, desce: true });
    sairam += 1;
  }
  if (desenho.gira) mob.angulo += sopro.lado * GIRO_DO_CATAVENTO;
  sopro.feitas += 1;
  sopro.espera += desenho.intervalo;
  return sairam;
}

function mirarBolha(sopro, i) {
  sopro.desenho.mirar(tiro, i, sopro.quantidade);
  tiro.desvio *= sopro.lado;
}
