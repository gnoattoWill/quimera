// As bolhas do peixe (versão 1.1.1, pedido do dono: "o ataque do peixe ser apenas as bullets", "uma por uma em outros
// padrões de bullet hell"). O peixe não bate mais com o corpo: para longe, aponta para o jogador e sopra bolhas, UMA
// DE CADA VEZ, virando o corpo; juntas, elas formam um desenho com vãos para passar.
// mobs.js diz a hora (contexto.comecarSopro e contexto.soprar); aqui se decide para onde vai cada bolha.
//
// Um desenho para cada peixe (versão 1.1.19, pedido do dono: "cada golpe de peixe virar um peixe diferente"):
// - peixe, vaivém: varre a frente de um lado ao outro, como uma mangueira
// - baiacu, espiral: incha e dá uma volta inteira em si mesmo
// - peixe-palhaço, pinça: uma para cada lado, em curva, que se fecham na frente, e uma no meio
// - piranha, perseguição (versão 1.1.20): poucas bolhas vermelhas, para os dois lados, que viram atrás do jogador
// - peixe-borboleta, flor: uma volta com bolhas rápidas e lentas, que viram pétalas
// Desde qual ilha cada um aparece: arcade.js. O bochechudo não sopra bolhas (jatoDeAgua.js).

// ===== Valores para ajustar testando =====
const MAXIMO_DE_TIROS_NA_TELA = 60; // contando os do chefe: acima disto a bolha não sai
const ILHA_DO_AUMENTO_MAXIMO = 3;
const REDUCAO_COM_CHEFE = 0.65; // na luta do chefe, os bichos sopram menos
const VELOCIDADE = 2.8; // m/s (vezes o ritmo dos bichos, projeteis.js)
const VELOCIDADE_DA_PERSEGUICAO = 2.5; // as bolhas da piranha: bem mais lentas que o jogador
const RAPIDEZ_DE_VIRAR = 14; // o corpo vira para onde vai a próxima bolha
// bolha: o tipo em projeteis.js, se não for a de sempre; quantidade: na ilha 1; aMais: por ilha; intervalo: segundos entre uma bolha e outra
// mirar(tiro, i, quantidade): preenche o tiro da bolha i; "lado" (1 ou -1) muda a cada sopro
const DESENHOS = {
  peixe: {
    quantidade: 11, aMais: 3, intervalo: 0.13,
    mirar(tiro, i, quantidade) {
      tiro.desvio = 0.8 * Math.sin((i / (quantidade - 1)) * Math.PI * 2);
    },
  },
  baiacu: {
    quantidade: 14, aMais: 4.5, intervalo: 0.11,
    mirar(tiro, i, quantidade) {
      tiro.desvio = (i / quantidade) * Math.PI * 2;
    },
  },
  peixePalhaco: {
    quantidade: 9, aMais: 4.5, intervalo: 0.14,
    mirar(tiro, i) {
      const ladoDaBolha = (i % 3) - 1; // um lado, o meio, o outro
      tiro.desvio = ladoDaBolha * 0.6;
      tiro.curva = -ladoDaBolha * 0.5;
    },
  },
  piranha: {
    quantidade: 4, aMais: 1, intervalo: 0.4, bolha: 'bolhaQueSegue',
    mirar(tiro, i) {
      tiro.desvio = (i % 2 ? 1 : -1) * 0.8;
      tiro.velocidade = VELOCIDADE_DA_PERSEGUICAO;
    },
  },
  peixeBorboleta: {
    quantidade: 16, aMais: 6, intervalo: 0.09,
    mirar(tiro, i, quantidade) {
      const volta = (i / quantidade) * Math.PI * 2;
      tiro.desvio = volta;
      tiro.velocidade = VELOCIDADE * (0.85 + 0.35 * Math.cos(volta * 4));
    },
  },
};
// ========================================

const tiro = { desvio: 0, curva: 0, velocidade: 0 }; // reaproveitado

// Os botões da sala de testes (versão 1.1.18). tipo: quem dá o golpe (mobs.js)
export const GOLPES_DOS_BICHOS = [
  { nome: 'Vaivém (peixe)', tipo: 'peixe' }, { nome: 'Espiral (baiacu)', tipo: 'baiacu' }, { nome: 'Pinça (palhaço)', tipo: 'peixePalhaco' },
  { nome: 'Perseguição (piranha)', tipo: 'piranha' }, { nome: 'Flor (borboleta)', tipo: 'peixeBorboleta' }, { nome: 'Jato (bochechudo)', tipo: 'bochechudo' },
];

// O que cada mob guarda do sopro dele (mob.sopro)
export function criarSopro() {
  return { desenho: null, quantidade: 0, feitas: 0, espera: 0, frente: 0, lado: Math.random() < 0.5 ? 1 : -1, tempo: 0, jaAcertou: false };
}

// Trava a mira em quem está na frente
export function comecarSopro(mob, numeroDaIlha, chefeEstaLutando) {
  const { sopro } = mob;
  sopro.desenho = DESENHOS[mob.idDoTipo];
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
    const bolha = projeteis.soltar(sopro.desenho.bolha ?? 'bolhaDoPeixe', mob.x + Math.sin(angulo) * distancia, mob.z + Math.cos(angulo) * distancia, angulo, tiro.velocidade, tiro.curva);
    if (!bolha) continue;
    bolha.tamanho = 0.8 + Math.random() * 0.4; // umas maiores, outras menores
    sairam += 1;
  }
  const falta = sopro.frente + tiro.desvio - mob.angulo;
  mob.angulo += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-RAPIDEZ_DE_VIRAR * segundos));
  return sairam;
}

function mirarBolha(sopro, i) {
  tiro.curva = 0;
  tiro.velocidade = VELOCIDADE;
  sopro.desenho.mirar(tiro, i, sopro.quantidade);
  tiro.desvio *= sopro.lado;
  tiro.curva *= sopro.lado;
}
