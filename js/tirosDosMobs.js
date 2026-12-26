// As bolhas do peixe (versão 1.1.1, pedido do dono: "o ataque do peixe ser apenas as bullets", "uma por uma em outros
// padrões de bullet hell"). O peixe não bate mais com o corpo: para longe, aponta para o jogador e sopra bolhas, UMA
// DE CADA VEZ, virando o corpo; juntas, elas formam um desenho com vãos para passar.
// mobs.js diz a hora (contexto.comecarSopro e contexto.soprar); aqui se decide para onde vai cada bolha.
//
// Desenhos (cada peixe usa um depois do outro). Desde a versão 1.1.16 (pedido do dono: "os tiros dos mobs no estilo
// Nier também"), em várias alturas, como os golpes dos chefes (golpesNoAr.js):
// - vaivém:  varre a frente de um lado ao outro, e as bolhas sobem e descem (desde a ilha 1)
// - chafariz: gira soprando para cima, e elas caem em volta, cada vez mais longe (desde a ilha 1)
// - pinça:   duas baixas em curva, que se fecham na frente, e uma alta no meio: ali se passa sem pular (desde a ilha 2)
// - cúpula:  duas voltas subindo: as de baixo para os lados, as outras cada vez mais para o alto (desde a ilha 3)

// ===== Valores para ajustar testando =====
const MAXIMO_DE_TIROS_NA_TELA = 60; // contando os do chefe: acima disto a bolha não sai
const ILHA_DO_AUMENTO_MAXIMO = 3;
const REDUCAO_COM_CHEFE = 0.65; // na luta do chefe, os bichos sopram menos
const VELOCIDADE = 2.8; // m/s (vezes o ritmo dos bichos, projeteis.js)
const RAPIDEZ_DE_VIRAR = 14; // o corpo vira para onde vai a próxima bolha
// quantidade: na ilha 1; aMais: por ilha; intervalo: segundos entre uma bolha e outra
// mirar(tiro, i, quantidade): preenche o tiro da bolha i; "lado" (1 ou -1) muda a cada sopro
const DESENHOS = [
  {
    desdeAIlha: 1, quantidade: 11, aMais: 3, intervalo: 0.13,
    mirar(tiro, i, quantidade) {
      tiro.desvio = 0.8 * Math.sin((i / (quantidade - 1)) * Math.PI * 2);
      Object.assign(tiro.voo, { sobe: 2, ritmo: 2.6, comeco: i * 0.9 });
    },
  },
  {
    desdeAIlha: 1, quantidade: 14, aMais: 4.5, intervalo: 0.11,
    mirar(tiro, i, quantidade) {
      const fracao = i / quantidade;
      tiro.desvio = fracao * Math.PI * 4;
      tiro.velocidade = 0.7 + 1.9 * fracao;
      Object.assign(tiro.voo, { velocidadeY: 5, gravidade: 4.4 }); // uns 2,4 s no ar
    },
  },
  {
    desdeAIlha: 2, quantidade: 9, aMais: 4.5, intervalo: 0.14,
    mirar(tiro, i) {
      const ladoDaBolha = (i % 3) - 1; // um lado, o meio, o outro
      tiro.desvio = ladoDaBolha * 0.6;
      tiro.curva = -ladoDaBolha * 0.5;
      if (ladoDaBolha === 0) tiro.voo.y = 2;
    },
  },
  {
    desdeAIlha: 3, quantidade: 16, aMais: 6, intervalo: 0.09,
    mirar(tiro, i, quantidade) {
      const subida = [0, 0.75, 0, 0.35][i % 4]; // radianos acima do chão
      tiro.desvio = (i / quantidade) * Math.PI * 4;
      tiro.velocidade = VELOCIDADE * Math.cos(subida);
      tiro.voo.velocidadeY = VELOCIDADE * Math.sin(subida);
    },
  },
];
// ========================================

const SEM_VOO = { y: 0, velocidadeY: 0, gravidade: 0, sobe: 0, ritmo: 0, comeco: 0 }; // projeteis.js, soltar
const tiro = { desvio: 0, curva: 0, velocidade: 0, voo: { ...SEM_VOO } }; // reaproveitado

// O que cada mob guarda do sopro dele (mob.sopro)
export function criarSopro() {
  return { vez: Math.floor(Math.random() * DESENHOS.length), desenho: null, quantidade: 0, feitas: 0, espera: 0, frente: 0, lado: Math.random() < 0.5 ? 1 : -1, tempo: 0, jaAcertou: false };
}

// Escolhe o desenho e trava a mira em quem está na frente
export function comecarSopro(mob, numeroDaIlha, chefeEstaLutando) {
  const { sopro } = mob;
  let liberados = 0;
  for (const desenho of DESENHOS) if (numeroDaIlha >= desenho.desdeAIlha) liberados += 1;
  sopro.vez += 1;
  sopro.desenho = DESENHOS[sopro.vez % Math.max(1, liberados)];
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
    const bolha = projeteis.soltar('bolhaDoPeixe', mob.x + Math.sin(angulo) * distancia, mob.z + Math.cos(angulo) * distancia, angulo, tiro.velocidade, tiro.curva, tiro.voo);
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
  Object.assign(tiro.voo, SEM_VOO);
  sopro.desenho.mirar(tiro, i, sopro.quantidade);
  tiro.desvio *= sopro.lado;
  tiro.curva *= sopro.lado;
}
