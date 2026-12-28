// Os tiros dos bichos (versão 1.1.1, pedido do dono: "uma por uma em outros padrões de bullet hell"). O bicho não bate com o
// corpo: para longe, aponta para o jogador e sopra, UM DE CADA VEZ, virando o corpo; juntos, os tiros formam um desenho com
// vãos para passar. mobs.js diz a hora (contexto.comecarSopro e contexto.soprar); aqui se decide para onde vai cada um.
//
// Um desenho para cada bicho (versão 1.1.36, pedido do dono):
// - cavalo-marinho, vaivém: varre a frente de um lado ao outro com bolhas, como uma mangueira (metade delas desde a 1.1.43,
//   pedido do dono: o mesmo tempo soprando, com vãos maiores)
// - polvo, espiral: dá uma volta inteira em si mesmo soltando gotas de tinta, que cegam (cegueira.js)
// Desde os bichos abissais, o desenho é o do golpe (regras.golpe): o segundo do chão de cada ilha dá o do cavalo-marinho, e o que
// voa, o do polvo (bichosDasIlhas.js). O primeiro do chão, como o peixe, não sopra: solta um jato (jatoDeAgua.js).

import { LISTA_DE_BICHOS } from './bichosDasIlhas.js';

// ===== Valores para ajustar testando =====
const MAXIMO_DE_TIROS_NA_TELA = 60; // contando os do chefe: acima disto a bolha não sai
const ILHA_DO_AUMENTO_MAXIMO = 3;
const REDUCAO_COM_CHEFE = 0.65; // na luta do chefe, os bichos sopram menos
const VELOCIDADE = 2.8; // m/s (vezes o ritmo dos bichos, projeteis.js)
const ALTURA_DE_QUEM_VOA = 1.15; // metros: a gota sai do corpo e desce até a altura dos outros tiros
const RAPIDEZ_DE_VIRAR = 14; // o corpo vira para onde vai a próxima bolha
// bolha: o tipo em projeteis.js; quantidade: na ilha 1; aMais: por ilha; intervalo: segundos entre uma bolha e outra
// mirar(tiro, i, quantidade): preenche o tiro da bolha i; "lado" (1 ou -1) muda a cada sopro
const DESENHOS = {
  bolhas: {
    bolha: 'bolhaDoMob', quantidade: 6, aMais: 1.5, intervalo: 0.24,
    mirar(tiro, i, quantidade) {
      tiro.desvio = 0.8 * Math.sin((i / (quantidade - 1)) * Math.PI * 2);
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

const tiro = { desvio: 0 }; // reaproveitado

// Os botões da sala de testes (versão 1.1.18). tipo: quem dá o golpe (mobs.js)
const NOMES_DOS_GOLPES = { jato: 'Jato', bolhas: 'Bolhas', tinta: 'Tinta' };
export const GOLPES_DOS_BICHOS = LISTA_DE_BICHOS.map(({ id, nome, golpe }) => ({ nome: NOMES_DOS_GOLPES[golpe] + ' (' + nome + ')', tipo: id }));

// O que cada mob guarda do sopro dele (mob.sopro)
export function criarSopro() {
  return { desenho: null, quantidade: 0, feitas: 0, espera: 0, frente: 0, lado: Math.random() < 0.5 ? 1 : -1, tempo: 0, jaAcertou: false };
}

// Trava a mira em quem está na frente
export function comecarSopro(mob, numeroDaIlha, chefeEstaLutando) {
  const { sopro } = mob;
  sopro.desenho = DESENHOS[mob.regras.golpe];
  const ilhasAMais = Math.max(0, Math.min(numeroDaIlha, ILHA_DO_AUMENTO_MAXIMO) - 1);
  sopro.quantidade = Math.round((sopro.desenho.quantidade + sopro.desenho.aMais * ilhasAMais) * (chefeEstaLutando ? REDUCAO_COM_CHEFE : 1));
  sopro.feitas = 0;
  sopro.espera = 0;
  sopro.frente = mob.angulo;
  sopro.lado = -sopro.lado;
}

// A cada quadro do sopro. Devolve quantas bolhas saíram; acabou quando sopro.feitas chega em sopro.quantidade
export function soprarBolhas(projeteis, mob, segundos) {
  const { sopro } = mob;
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

function mirarBolha(sopro, i) {
  sopro.desenho.mirar(tiro, i, sopro.quantidade);
  tiro.desvio *= sopro.lado;
}
