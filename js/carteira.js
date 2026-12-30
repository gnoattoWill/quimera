// A carteira (versão 1.1.5): as moedas, que compram as coisas do vendedor (vendedor.js) e são prêmio de ilha (premios.js).
// As conchas saíram na versão 1.3.1 (pedido do dono), junto com a decoração.
// No save: personagem.carteira = { moedas: n }
import { obterSaveAtual, salvarAgora } from './save.js';

const lerCarteira = () => obterSaveAtual()?.carteira ?? null;
export const lerMoedas = () => lerCarteira()?.moedas ?? 0;

// Ganhou (quanto > 0) ou gastou (quanto < 0): guarda na hora, perder a partida depois não tira.
// Devolve se deu: sem saldo nada muda
export function mudarMoedas(quanto) {
  const carteira = lerCarteira();
  if (!carteira || carteira.moedas + quanto < 0) return false;
  carteira.moedas += quanto;
  salvarAgora();
  return true;
}
