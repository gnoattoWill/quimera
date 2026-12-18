// Modo Arcade (versão 0.20.58, decisão do dono; GDD 8.1): ajudantes das ondas.
// A tela de missão (telaDeMissao.js) cuida do estado da fase (qual onda, quantos faltam, quando
// o chefe entra); aqui ficam as contas: quais mobs vêm em cada onda e onde cada um aparece.
// A arena redonda é o mapaDaArena.js (versão 0.20.60).

import { obterAlturaDoChao, medirChaoNoCaminhoReto } from './terreno.js';

// Ritmo (versão 0.20.59, decisão do dono: nasciam e atacavam rápido demais)
export const RAIO_DE_ONDE_OS_MOBS_NASCEM = 7.5; // metros em volta do jogador (era 9; arena menor na 0.20.64)
export const TEMPO_ANTES_DA_PRIMEIRA_ONDA = 3; // segundos depois que a harpia solta o jogador (era 1,2)
// Intervalo com contador (versão 0.20.60, decisão do dono). Era 10 s para pegar a carne dos
// corpos; na versão 0.20.63 a carne vai direto para a coleta e o intervalo voltou a 5 s
export const TEMPO_ENTRE_AS_ONDAS = 5; // segundos entre uma onda e a próxima (o botão pula)
export const TEMPO_PARADO_AO_APARECER = 1.5; // segundos olhando para o jogador antes de ir atrás dele
export const ATRASO_DO_ATAQUE_NO_ARCADE = 0.3; // segundos perto do jogador antes de cada ataque (1 até a versão 0.20.66: atacavam pouco)
const RAIOS_PARA_TENTAR = [RAIO_DE_ONDE_OS_MOBS_NASCEM, 6, 4.5, 3];
const ANGULOS_PARA_TENTAR = 8; // tentativas em volta, por raio, para cada mob

// Os mobs guardados que vêm na onda: os do mapa (os que deixam carne), alternando os
// tipos (seriema, sapos, tatu) para a onda ficar variada. Faltando, usa os guardados extras.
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
export function acharLugarEmVolta(posicaoDoJogador, indice, total, limiteDoMapa, saida) {
  const anguloBase = (indice / total) * Math.PI * 2 + Math.random() * 0.6;
  // Do chão embaixo do jogador (ele pode estar no meio de um pulo)
  const chaoDoJogador = obterAlturaDoChao(posicaoDoJogador.x, posicaoDoJogador.z, posicaoDoJogador.y);
  for (const raio of RAIOS_PARA_TENTAR) {
    for (let tentativa = 0; tentativa < ANGULOS_PARA_TENTAR; tentativa++) {
      // Tenta o ângulo do mob e depois vai abrindo para os lados (+1, -1, +2, -2...)
      const lado = tentativa % 2 === 0 ? 1 : -1;
      const angulo = anguloBase + lado * Math.ceil(tentativa / 2) * 0.4;
      const x = posicaoDoJogador.x + Math.sin(angulo) * raio;
      const z = posicaoDoJogador.z + Math.cos(angulo) * raio;
      if (Math.abs(x) > limiteDoMapa || Math.abs(z) > limiteDoMapa) continue;
      const altura = medirChaoNoCaminhoReto(posicaoDoJogador.x, posicaoDoJogador.z, chaoDoJogador, x, z);
      if (altura === null || Math.abs(altura - chaoDoJogador) > 1.2) continue;
      saida.x = x;
      saida.z = z;
      saida.y = altura;
      return saida;
    }
  }
  // Nenhum lugar bom (jogador num canto apertado): nasce perto dele
  saida.x = posicaoDoJogador.x + Math.sin(anguloBase) * 1.5;
  saida.z = posicaoDoJogador.z + Math.cos(anguloBase) * 1.5;
  saida.y = chaoDoJogador;
  return saida;
}
