// Modo Arcade (versão 0.20.58, decisão do dono; GDD 8.1): ajudantes das ondas.
// A tela de missão (telaDeMissao.js) cuida do estado da fase (qual ilha, qual onda, quantos
// faltam); aqui ficam as contas: o tamanho das ondas e o ritmo de cada ilha, quais mobs vêm em
// cada onda (onde cada um aparece: lugaresDosMobs.js). As ilhas são o mapaDaArena.js (versão 1.0.7).

// Ritmo (versão 0.20.59, decisão do dono: nasciam e atacavam rápido demais)
export const TEMPO_ANTES_DA_PRIMEIRA_ONDA = 1.8; // segundos depois de pisar na ilha (versão 1.1.0, pedido do dono; eram 3, com um botão para pular)
export const TEMPO_PARADO_AO_APARECER = 1.2; // segundos olhando para o jogador antes de ir atrás dele
// Segundos perto do jogador antes de cada ataque: 0,15 desde a versão 1.0.30 (era 0,3; mobs mais
// ativos); 0,95 desde a 1.1.9 (pedido do dono: atacar com um pouco menos frequência)
export const ATRASO_DO_ATAQUE_NO_ARCADE = 0.95;
// (antes: segundos perto do jogador antes de cada ataque (1 até a versão 0.20.66: atacavam pouco)
// Dificuldade (versão 1.0.7, pedido do dono: "assim repete ficando mais difícil"): cada ilha nova
// soma 1 mob na onda e deixa os mobs mais apressados (menos tempo parados ao aparecer e menos
// espera entre os ataques).
// Versão 1.0.28 (etapa R1 do ROGUELITE.md: "uma onda curta → chefe"): 1 onda por ilha (eram 3).
// Versão 1.0.34 (pedido do dono: "chefes e mobs mais difíceis"): 6 mobs na ilha 1 e +2 por ilha
// (eram 5 e +1), mais rápidos em tudo (medirRitmoDaIlha).
// Versão 1.1.6 (pedidos do dono): uma coisa por ilha, em quatro ilhas do mesmo tipo: três ondas e o chefe. São 3
// temas até o Kraken, e o 3º é tão difícil quanto era o 4º
// Versão 1.1.29 (pedido do dono): cada bioma é uma partida, com 3 ilhas de bichos e a do chefe
// Versão 1.1.43 (pedido do dono): uma onda só em cada uma, de 1 a 5 bichos, sorteados; a cada ilha da partida, mais
export const ILHAS_ANTES_DO_CHEFE = 3;
const MOBS_POR_ILHA = [[1, 3], [2, 4], [3, 5]]; // [mínimo, máximo]
const TEMPO_PARADO_MINIMO = 0.5;
const TEMPO_PARADO_A_MENOS_POR_ILHA = 0.225;
const ATRASO_DO_ATAQUE_MINIMO = 0.9;
const ATRASO_DO_ATAQUE_A_MENOS_POR_ILHA = 0.06;
const RITMO_NA_ILHA_1 = 1.12; // andar, avisar e atacar: 1 = a velocidade das regras de cada mob (mobs.js)
const RITMO_A_MAIS_POR_ILHA = 0.12;
const ULTIMA_ILHA_MAIS_DIFICIL = 4; // o Abismo. Na luta com o Kraken os bichos são como os dele

// Quantos mobs vêm na ilha de número "passo" da partida (1, 2 ou 3)
export function sortearTamanhoDaOnda(passo) {
  const [minimo, maximo] = MOBS_POR_ILHA[Math.min(MOBS_POR_ILHA.length, Math.max(1, passo)) - 1];
  return minimo + Math.floor(Math.random() * (maximo - minimo + 1));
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
// Os bichos das ilhas, e quantos ficam guardados no mapa (versão 1.1.36, pedido do dono: três, um para cada golpe)
export const TIPOS_DE_BICHO = { peixe: 6, cavaloMarinho: 6, polvo: 6 };
// A ilha da fila em que cada um estreia (1 = a Tropical)
const ILHA_DA_ESTREIA = { peixe: 1, cavaloMarinho: 1, polvo: 2 };
// O nome que aparece grande na apresentação do tipo novo (apresentacaoDoMob.js)
export const NOMES_DOS_MOBS = { peixe: 'PEIXE', cavaloMarinho: 'CAVALO-MARINHO', polvo: 'POLVO' };

// Os guardados de um tipo
export const pegarGuardados = (mobsDoMapa, tipo, quantos) => mobsDoMapa.mobs.filter((mob) => mob.idDoTipo === tipo && mobsDoMapa.estaGuardado(mob)).slice(0, quantos);
// Os mobs guardados que vêm na onda. Faltando mobs, a onda vem menor.
// Um de cada tipo já liberado, em ordem sorteada, e de novo até encher
export function escolherMobsDaOnda(mobsDoMapa, quantidade, ilha) {
  const tipos = embaralhar(Object.keys(ILHA_DA_ESTREIA).filter((tipo) => ILHA_DA_ESTREIA[tipo] <= ilha));
  const guardados = tipos.map((tipo) => pegarGuardados(mobsDoMapa, tipo, quantidade));
  const escolhidos = [];
  for (let volta = 0; volta < quantidade; volta++) {
    for (const doTipo of guardados) if (doTipo.length > 0 && escolhidos.length < quantidade) escolhidos.push(doTipo.pop());
  }
  return escolhidos;
}
function embaralhar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const outro = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[outro]] = [lista[outro], lista[i]];
  }
  return lista;
}
