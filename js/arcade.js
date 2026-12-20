// Modo Arcade (versão 0.20.58, decisão do dono; GDD 8.1): ajudantes das ondas.
// A tela de missão (telaDeMissao.js) cuida do estado da fase (qual ilha, qual onda, quantos
// faltam); aqui ficam as contas: o tamanho das ondas e o ritmo de cada ilha, quais mobs vêm em
// cada onda e onde cada um aparece. As ilhas são o mapaDaArena.js (versão 1.0.7).

import { medirChaoNoCaminhoReto } from './terreno.js';

// Ritmo (versão 0.20.59, decisão do dono: nasciam e atacavam rápido demais)
export const RAIO_DE_ONDE_OS_MOBS_NASCEM = 6; // metros em volta do jogador (era 9; 7,5 na 0.20.64; 6 com a ilha menor da 1.0.13)
export const TEMPO_ANTES_DA_PRIMEIRA_ONDA = 3; // segundos depois do toque na tela de início (versão 1.0.3; antes contava da chegada da harpia)
// Intervalo com contador (versão 0.20.60, decisão do dono): 5 s
export const TEMPO_ENTRE_AS_ONDAS = 5; // segundos entre uma onda e a próxima (o botão pula)
export const TEMPO_PARADO_AO_APARECER = 1.5; // segundos olhando para o jogador antes de ir atrás dele
export const ATRASO_DO_ATAQUE_NO_ARCADE = 0.3; // segundos perto do jogador antes de cada ataque (1 até a versão 0.20.66: atacavam pouco)
// Dificuldade (versão 1.0.7, pedido do dono: "assim repete ficando mais difícil"). A ilha 1 é a
// fase de antes (ondas de 3, 4 e 5); cada ilha nova soma 1 mob em cada onda e deixa os mobs mais
// apressados (menos tempo parados ao aparecer e menos espera entre os ataques).
export const ONDAS_POR_ILHA = 3;
const ONDAS_DA_PRIMEIRA_ILHA = [3, 4, 5];
const MAXIMO_DE_MOBS_NA_ONDA = 15; // todos os mobs do mapa (mapaDaArena.js)
const TEMPO_PARADO_MINIMO = 0.5;
const TEMPO_PARADO_A_MENOS_POR_ILHA = 0.15;
const ATRASO_DO_ATAQUE_MINIMO = 0.05;
const ATRASO_DO_ATAQUE_A_MENOS_POR_ILHA = 0.04;
const RAIOS_PARA_TENTAR = [RAIO_DE_ONDE_OS_MOBS_NASCEM, 4.5, 3];

// Quantos mobs vêm na onda (0, 1 ou 2) da ilha número "ilha" (1, 2, 3...)
export function medirTamanhoDaOnda(ilha, indiceDaOnda) {
  return Math.min(MAXIMO_DE_MOBS_NA_ONDA, ONDAS_DA_PRIMEIRA_ILHA[indiceDaOnda] + ilha - 1);
}
// Segundos que os mobs da ilha ficam parados ao aparecer
export function medirTempoParadoDaIlha(ilha) {
  return Math.max(TEMPO_PARADO_MINIMO, TEMPO_PARADO_AO_APARECER - TEMPO_PARADO_A_MENOS_POR_ILHA * (ilha - 1));
}
// Segundos de espera antes de cada ataque, na ilha
export function medirAtrasoDoAtaqueDaIlha(ilha) {
  return Math.max(ATRASO_DO_ATAQUE_MINIMO, ATRASO_DO_ATAQUE_NO_ARCADE - ATRASO_DO_ATAQUE_A_MENOS_POR_ILHA * (ilha - 1));
}
const ANGULOS_PARA_TENTAR = 8; // tentativas em volta, por raio, para cada mob

// Os mobs guardados que vêm na onda: os do mapa, alternando os
// tipos (peixe-espada, sapo e os da praia e do mar) para a onda ficar variada. Faltando, usa os guardados extras.
export function escolherMobsDaOnda(mobsDoMapa, quantidade) {
  const livres = mobsDoMapa.mobs.filter((mob) => mobsDoMapa.estaGuardado(mob));
  const porTipo = new Map();
  for (const mob of livres) {
    if (!mob.reaparece) continue;
    if (!porTipo.has(mob.idDoTipo)) porTipo.set(mob.idDoTipo, []);
    porTipo.get(mob.idDoTipo).push(mob);
  }
  // Começa por um tipo sorteado, para as fases não ficarem sempre iguais
  const filas = [...porTipo.values()];
  const deslocamento = Math.floor(Math.random() * Math.max(1, filas.length));
  const escolhidos = [];
  for (let rodada = 0; escolhidos.length < quantidade && filas.some((fila) => fila.length > 0); rodada++) {
    const fila = filas[(rodada + deslocamento) % filas.length];
    if (fila.length > 0) escolhidos.push(fila.shift());
  }
  for (const mob of livres) {
    if (escolhidos.length >= quantidade) break;
    if (!escolhidos.includes(mob)) escolhidos.push(mob);
  }
  return escolhidos;
}

// Lugar do mob número "indice" (de "total") em volta do jogador: espalhados num círculo, num
// lugar que dá para chegar andando reto até o jogador. Escreve x, z e y em "saida".
// Desde a versão 1.0.7 o chão das ilhas é todo plano (altura 0); o jogador pode estar em cima de
// uma pedra ou num coqueiro, mas os mobs nascem sempre no chão.
export function acharLugarEmVolta(posicaoDoJogador, indice, total, saida) {
  const anguloBase = (indice / total) * Math.PI * 2 + Math.random() * 0.6;
  for (const raio of RAIOS_PARA_TENTAR) {
    for (let tentativa = 0; tentativa < ANGULOS_PARA_TENTAR; tentativa++) {
      // Tenta o ângulo do mob e depois vai abrindo para os lados (+1, -1, +2, -2...)
      const lado = tentativa % 2 === 0 ? 1 : -1;
      const angulo = anguloBase + lado * Math.ceil(tentativa / 2) * 0.4;
      const x = posicaoDoJogador.x + Math.sin(angulo) * raio;
      const z = posicaoDoJogador.z + Math.cos(angulo) * raio;
      const altura = medirChaoNoCaminhoReto(posicaoDoJogador.x, posicaoDoJogador.z, 0, x, z);
      if (altura === null) continue;
      saida.x = x;
      saida.z = z;
      saida.y = altura;
      return saida;
    }
  }
  // Nenhum lugar bom (jogador num canto apertado): nasce perto dele
  saida.x = posicaoDoJogador.x + Math.sin(anguloBase) * 1.5;
  saida.z = posicaoDoJogador.z + Math.cos(anguloBase) * 1.5;
  saida.y = 0;
  return saida;
}
