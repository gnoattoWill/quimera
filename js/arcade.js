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
export const TEMPO_PARADO_AO_APARECER = 1.2; // segundos olhando para o jogador antes de ir atrás dele
// Segundos perto do jogador antes de cada ataque: 0,15 desde a versão 1.0.30 (era 0,3; mobs mais
// ativos). 1 até a versão 0.20.66 (atacavam pouco)
export const ATRASO_DO_ATAQUE_NO_ARCADE = 0.15;
// (antes: segundos perto do jogador antes de cada ataque (1 até a versão 0.20.66: atacavam pouco)
// Dificuldade (versão 1.0.7, pedido do dono: "assim repete ficando mais difícil"): cada ilha nova
// soma 1 mob na onda e deixa os mobs mais apressados (menos tempo parados ao aparecer e menos
// espera entre os ataques).
// Versão 1.0.28 (etapa R1 do ROGUELITE.md: "uma onda curta → chefe"): 1 onda por ilha (eram 3).
// Versão 1.0.34 (pedido do dono: "chefes e mobs mais difíceis"): 6 mobs na ilha 1 e +2 por ilha
// (eram 5 e +1), mais rápidos em tudo (medirRitmoDaIlha).
export const ONDAS_POR_ILHA = 1;
// Versão 1.0.37 (pedido do dono: "um pouquinho mais fácil"): 5, 7, 8 e 10 (eram 6, 8, 10 e 12)
const MOBS_NA_ONDA_POR_ILHA = [5, 7, 8, 10];
const TEMPO_PARADO_MINIMO = 0.5;
const TEMPO_PARADO_A_MENOS_POR_ILHA = 0.15;
const ATRASO_DO_ATAQUE_MINIMO = 0.05;
const ATRASO_DO_ATAQUE_A_MENOS_POR_ILHA = 0.04;
const RITMO_NA_ILHA_1 = 1.12; // andar, avisar e atacar: 1 = a velocidade das regras de cada mob (mobs.js)
const RITMO_A_MAIS_POR_ILHA = 0.08;
const DANO_DOS_MOBS = 2; // da barra de 10 do jogador (3 nas ilhas 3 e 4 até a versão 1.0.36)
const ULTIMA_ILHA_MAIS_DIFICIL = 4; // versão 1.0.40: na luta com o Kraken (ilha 5) os bichos são como os da 4
const RAIOS_PARA_TENTAR = [RAIO_DE_ONDE_OS_MOBS_NASCEM, 4.5, 3];

// Quantos mobs vêm na onda da ilha número "ilha" (1, 2, 3...)
export function medirTamanhoDaOnda(ilha) {
  return MOBS_NA_ONDA_POR_ILHA[Math.min(MOBS_NA_ONDA_POR_ILHA.length, Math.max(1, ilha)) - 1];
}
// Segundos que os mobs da ilha ficam parados ao aparecer
export function medirTempoParadoDaIlha(ilha) {
  return Math.max(TEMPO_PARADO_MINIMO, TEMPO_PARADO_AO_APARECER - TEMPO_PARADO_A_MENOS_POR_ILHA * (Math.min(ULTIMA_ILHA_MAIS_DIFICIL, ilha) - 1));
}
// Segundos de espera antes de cada ataque, na ilha
export function medirAtrasoDoAtaqueDaIlha(ilha) {
  return Math.max(ATRASO_DO_ATAQUE_MINIMO, ATRASO_DO_ATAQUE_NO_ARCADE - ATRASO_DO_ATAQUE_A_MENOS_POR_ILHA * (Math.min(ULTIMA_ILHA_MAIS_DIFICIL, ilha) - 1));
}
// Quantas vezes mais rápidos os mobs da ilha fazem tudo
export function medirRitmoDaIlha(ilha) {
  return RITMO_NA_ILHA_1 + RITMO_A_MAIS_POR_ILHA * (Math.min(ULTIMA_ILHA_MAIS_DIFICIL, ilha) - 1);
}
// Quanto cada acerto de mob tira da barra do jogador
export function medirDanoDosMobs() {
  return DANO_DOS_MOBS;
}
const ANGULOS_PARA_TENTAR = 8; // tentativas em volta, por raio, para cada mob

// Tipos novos aos poucos (versão 1.0.18, pedido do dono: "vá introduzindo os inimigos por onda").
// Desde a versão 1.0.28 (1 onda por ilha) entram TIPOS_NOVOS_POR_ILHA tipos novos a cada ilha, na
// ordem desta lista, para os 8 aparecerem nas 4 ilhas (ilha 1: peixe e sapo; ilha 2:
// caranguejo e polvo; ilha 3: estrela-do-mar e água-viva; ilha 4: arraia e cavalo-marinho).
// Cada tipo novo é apresentado (apresentacaoDoMob.js).
export const TIPOS_NOVOS_POR_ILHA = 2;
const TODOS_OS_TIPOS = ['peixe', 'sapoSaltador', 'caranguejo', 'polvo', 'estrelaDoMar', 'aguaViva', 'arraia', 'cavaloMarinho'];
// Versão 1.0.61 (pedido do dono: "faça apenas o peixe entrar no mapa por enquanto"): só estes aparecem,
// nas ondas e nas lutas dos chefes. Para um bicho voltar, é só pôr o nome dele aqui.
const TIPOS_NO_MAPA = ['peixe'];
export const ORDEM_DOS_TIPOS_NAS_ONDAS = TODOS_OS_TIPOS.filter((tipo) => TIPOS_NO_MAPA.includes(tipo));
// O nome que aparece grande na apresentação do tipo novo (apresentacaoDoMob.js)
export const NOMES_DOS_MOBS = {
  peixe: 'PEIXE', sapoSaltador: 'SAPO SALTADOR', caranguejo: 'CARANGUEJO', polvo: 'POLVO',
  estrelaDoMar: 'ESTRELA-DO-MAR', aguaViva: 'ÁGUA-VIVA', arraia: 'ARRAIA', cavaloMarinho: 'CAVALO-MARINHO',
};
// Os tipos que podem vir na ilha (os novos dela e os das ilhas anteriores)
export function listarTiposLiberados(ilha) {
  return ORDEM_DOS_TIPOS_NAS_ONDAS.slice(0, Math.min(ORDEM_DOS_TIPOS_NAS_ONDAS.length, ilha * TIPOS_NOVOS_POR_ILHA));
}
// Os tipos que aparecem pela primeira vez na ilha (lista vazia quando todos já vieram)
export function listarTiposNovosDaIlha(ilha) {
  return ORDEM_DOS_TIPOS_NAS_ONDAS.slice((ilha - 1) * TIPOS_NOVOS_POR_ILHA, ilha * TIPOS_NOVOS_POR_ILHA);
}
// Versão 1.0.19 (pedido do dono: "colocar sempre apenas 3 tipos de inimigos em cada onda"): a onda
// usa no máximo TIPOS_POR_ONDA tipos. Os novos (se houver) vêm primeiro; os outros são sorteados
// entre os já liberados. Os chefes também usam (os bichos que pulam do mar na luta).
export const TIPOS_POR_ONDA = 3;
export function sortearTiposDaOnda(ilha) {
  const liberados = listarTiposLiberados(ilha);
  const tiposNovos = listarTiposNovosDaIlha(ilha);
  const outros = liberados.filter((tipo) => !tiposNovos.includes(tipo));
  // Embaralha os outros (Fisher-Yates) e pega os que cabem
  for (let i = outros.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [outros[i], outros[j]] = [outros[j], outros[i]];
  }
  return [...tiposNovos, ...outros].slice(0, TIPOS_POR_ONDA);
}

// Os mobs guardados que vêm na onda: só dos tipos da onda (versão 1.0.19: no máximo 3, ver
// sortearTiposDaOnda), alternando os tipos para a onda ficar variada. O primeiro tipo da lista (o
// novo) vem primeiro: garante pelo menos um. Faltando mobs desses tipos, a onda vem menor (nunca
// entra um 4º tipo).
export function escolherMobsDaOnda(mobsDoMapa, quantidade, tiposDaOnda = ORDEM_DOS_TIPOS_NAS_ONDAS) {
  const livres = mobsDoMapa.mobs.filter((mob) => mobsDoMapa.estaGuardado(mob));
  const porTipo = new Map();
  for (const tipo of tiposDaOnda) porTipo.set(tipo, []);
  for (const mob of livres) {
    if (!mob.reaparece || !porTipo.has(mob.idDoTipo)) continue;
    porTipo.get(mob.idDoTipo).push(mob);
  }
  const filas = [...porTipo.values()].filter((fila) => fila.length > 0);
  const escolhidos = [];
  for (let rodada = 0; escolhidos.length < quantidade && filas.some((fila) => fila.length > 0); rodada++) {
    const fila = filas[rodada % filas.length];
    if (fila.length > 0) escolhidos.push(fila.shift());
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
