// O que o Caranguejo-eremita vende na ilha dele (versão 1.0.59, pedido do dono: "o caracol vira um vendedor
// de ilha"; GDD 9.0.59). Aqui ficam as regras: preços, o que dá para comprar e o que cada ajuda faz.
// A ilha é ilhaDoVendedor.js; a loja, telaDoVendedor.js; quando ela aparece, mapaDaArena.js.
// Desde a versão 1.0.85 (pedido do dono) são duas: a cura e a bolha. As pérolas gastas não voltam.
// No save: personagem.perolas.gastasNoVendedor = n
import { salvarAgora } from './save.js';
import { contarPerolasLivres, lerPerolas, registrarGasto } from './perolas.js';

// ===== Valores para ajustar testando =====
export const COISAS_DO_VENDEDOR = [
  { id: 'cura', nome: 'Cura', preco: 2, efeito: 'Enche a sua vida na hora.', agradece: 'Prontinho! Novo em folha.' },
  { id: 'escudo', nome: 'Bolha', preco: 2, efeito: 'Uma bolha em volta de você. Segura o próximo golpe e estoura.', agradece: 'Ótima escolha! Ela dura até o próximo golpe.' },
];
// ========================================

registrarGasto(() => lerPerolas()?.gastasNoVendedor ?? 0);

// Por que não dá para comprar (null: dá)
export function lerImpedimento(coisa, combate) {
  if (coisa.id === 'cura' && combate.vida >= combate.vidaMaxima) return 'Vida cheia';
  if (coisa.id === 'escudo' && combate.temBolha) return 'Já é sua';
  return coisa.preco > contarPerolasLivres() ? 'Faltam pérolas' : null;
}
// Devolve se comprou
export function comprarDoVendedor(coisa, combate) {
  if (lerImpedimento(coisa, combate)) return false;
  if (coisa.id === 'cura') combate.vida = combate.vidaMaxima;
  else combate.temBolha = true;
  const perolas = lerPerolas();
  perolas.gastasNoVendedor = (perolas.gastasNoVendedor ?? 0) + coisa.preco;
  salvarAgora();
  return true;
}

// Partida nova: nada do que valia na outra
export function perderAjudas(combate) {
  combate.temBolha = false;
}
