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
// Versão 1.1.29 (pedido do dono): cada bioma é uma partida, com 3 ilhas de 2 ondas e a do chefe
export const ILHAS_ANTES_DO_CHEFE = 3;
export const ONDAS_POR_ILHA = 2;
export const TEMPO_ENTRE_AS_ONDAS = 1.4; // segundos
// Metade dos bichos por onda (eram 5, 7, 8 e 10): eles têm o dobro da vida
const MOBS_NA_ONDA_POR_ILHA = [3, 4, 5];
const TEMPO_PARADO_MINIMO = 0.5;
const TEMPO_PARADO_A_MENOS_POR_ILHA = 0.225;
const ATRASO_DO_ATAQUE_MINIMO = 0.9;
const ATRASO_DO_ATAQUE_A_MENOS_POR_ILHA = 0.06;
const RITMO_NA_ILHA_1 = 1.12; // andar, avisar e atacar: 1 = a velocidade das regras de cada mob (mobs.js)
const RITMO_A_MAIS_POR_ILHA = 0.12;
const ULTIMA_ILHA_MAIS_DIFICIL = 4; // o Abismo. Na luta com o Kraken os bichos são como os dele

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
// Os bichos das ilhas (e quantos ficam guardados no mapa): os peixes que sopram bolhas e o bochechudo, do jato
export const TIPOS_DE_BICHO = { peixe: 6, baiacu: 5, peixePalhaco: 5, piranha: 5, peixeBorboleta: 5, bochechudo: 6 };
// A ilha em que cada peixe estreia (versão 1.1.19). Do mais antigo para o mais novo na partida
const ILHA_DA_ESTREIA = { peixe: 1, baiacu: 1, peixePalhaco: 2, piranha: 2, peixeBorboleta: 3 };
// O nome que aparece grande na apresentação do tipo novo (apresentacaoDoMob.js)
export const NOMES_DOS_MOBS = { peixe: 'PEIXE', baiacu: 'BAIACU', peixePalhaco: 'PEIXE-PALHAÇO', piranha: 'PIRANHA', peixeBorboleta: 'PEIXE-BORBOLETA', bochechudo: 'BOCHECHUDO' };

// O bochechudo aparece a partir da 2ª onda da partida: 1 em cada 3 bichos, e pelo menos um
const BICHOS_POR_BOCHECHUDO = 3;
export const contarBochechudos = (ilha, onda, quantidade) => (ilha > 1 || onda > 1 ? Math.max(1, Math.round(quantidade / BICHOS_POR_BOCHECHUDO)) : 0);
// Os guardados de um tipo
export const pegarGuardados = (mobsDoMapa, tipo, quantos) => mobsDoMapa.mobs.filter((mob) => mob.idDoTipo === tipo && mobsDoMapa.estaGuardado(mob)).slice(0, quantos);
// Os mobs guardados que vêm na onda. Faltando mobs, a onda vem menor.
// Um peixe de cada tipo já liberado na ilha, começando pelo mais novo; sobrando lugar, sorteia
export function escolherMobsDaOnda(mobsDoMapa, quantidade, ilha, bochechudos = 0) {
  const tipos = Object.keys(ILHA_DA_ESTREIA).filter((tipo) => ILHA_DA_ESTREIA[tipo] <= ilha);
  const fila = [tipos.pop(), ...embaralhar(tipos)];
  const guardados = Object.fromEntries(fila.map((tipo) => [tipo, pegarGuardados(mobsDoMapa, tipo, quantidade)]));
  const peixes = [];
  for (let i = 0; i < quantidade - bochechudos; i++) {
    const comGuardados = fila.filter((tipo) => guardados[tipo].length > 0);
    if (comGuardados.length === 0) break;
    const daVez = guardados[fila[i]]?.length > 0 ? fila[i] : comGuardados[Math.floor(Math.random() * comGuardados.length)];
    peixes.push(guardados[daVez].pop());
  }
  return [...peixes, ...pegarGuardados(mobsDoMapa, 'bochechudo', bochechudos)];
}
function embaralhar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const outro = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[outro]] = [lista[outro], lista[i]];
  }
  return lista;
}
