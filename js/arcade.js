// Modo Arcade (versão 0.20.58, decisão do dono; GDD 8.1): ajudantes das ondas.
// A tela de missão (telaDeMissao.js) cuida do estado da fase (qual ilha, qual onda, quantos
// faltam); aqui ficam as contas: o tamanho das ondas e o ritmo de cada ilha, quais mobs vêm em
// cada onda (onde cada um aparece: lugaresDosMobs.js). As ilhas são o mapaDaArena.js (versão 1.0.7).

// Ritmo (versão 0.20.59, decisão do dono: nasciam e atacavam rápido demais)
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

// Os bichos das ilhas: desde a versão 1.0.80 (pedido do dono), só o peixe
export const TIPOS_DE_BICHO = ['peixe'];
// O nome que aparece grande na apresentação do tipo novo (apresentacaoDoMob.js)
export const NOMES_DOS_MOBS = { peixe: 'PEIXE' };

// Os mobs guardados que vêm na onda. Faltando mobs, a onda vem menor.
export function escolherMobsDaOnda(mobsDoMapa, quantidade) {
  return mobsDoMapa.mobs.filter((mob) => mob.reaparece && mobsDoMapa.estaGuardado(mob)).slice(0, quantidade);
}
