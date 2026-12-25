// A carteira (versão 1.1.5, pedido do dono: "faça outra moeda para as decorações"). Duas moedas, no lugar das
// pérolas: as MOEDAS compram melhorias (melhorias.js) e as coisas do vendedor (vendedor.js); as CONCHAS, a
// decoração (decoracao.js). As duas são prêmios de ilha (premios.js).
// No save: personagem.carteira = { moedas: n, conchas: n, niveis: { id: nível das melhorias } }
import { obterSaveAtual, salvarAgora } from './save.js';

const NOMES = { moedas: ['moeda', 'moedas'], conchas: ['concha', 'conchas'] };

export const lerCarteira = () => obterSaveAtual()?.carteira ?? null;
// qual: 'moedas' ou 'conchas'
export const lerSaldo = (qual) => lerCarteira()?.[qual] ?? 0;
export const escreverQuantia = (qual, quantas) => quantas + ' ' + NOMES[qual][quantas === 1 ? 0 : 1];

// Ganhou (quanto > 0) ou gastou (quanto < 0): guarda na hora, perder a partida depois não tira.
// Devolve se deu: sem saldo nada muda
export function mudarSaldo(qual, quanto) {
  const carteira = lerCarteira();
  if (!carteira || carteira[qual] + quanto < 0) return false;
  carteira[qual] += quanto;
  salvarAgora();
  return true;
}
