// O que o Caranguejo-eremita vende na ilha dele (versão 1.0.59, pedido do dono: "o caracol vira um vendedor
// de ilha"; GDD 9.0.59). Aqui ficam as regras: preços, o que dá para comprar e o que cada ajuda faz.
// A ilha é ilhaDoVendedor.js; a loja, telaDoVendedor.js; quando ela aparece, mapaDaArena.js.
// As ajudas valem só até o fim da partida, e as pérolas gastas nelas não voltam. 
// No save: personagem.perolas.gastasNoVendedor = n
import { salvarAgora } from './save.js';
import { contarPerolasLivres, lerPerolas, registrarGasto } from './perolas.js';
import { definirMaoLigeira, temMaoLigeira } from './tapa.js';

// ===== Valores para ajustar testando =====
export const COISAS_DO_VENDEDOR = [
  { id: 'bicho', nome: 'Bicho', preco: 1, efeito: 'Um bicho já na sua mão, pronto para a próxima ilha.' },
  { id: 'escudo', nome: 'Escudo', preco: 2, efeito: 'Uma concha que segura o próximo golpe que você levar.' },
  { id: 'mao', nome: 'Mão ligeira', preco: 2, efeito: 'O tapa fica mais rápido e alcança mais longe.' },
];
// ========================================

registrarGasto(() => lerPerolas()?.gastasNoVendedor ?? 0);

// Por que não dá para comprar (null: dá)
export function lerImpedimento(coisa, combate) {
  if (jaTem(coisa.id, combate)) return coisa.id === 'bicho' ? 'Mão cheia' : 'Já é seu';
  return coisa.preco > contarPerolasLivres() ? 'Faltam pérolas' : null;
}
function jaTem(id, combate) {
  if (id === 'bicho') return Boolean(combate.mobPego);
  if (id === 'escudo') return combate.temConchaEscudo;
  return temMaoLigeira();
}

// pegarBicho(): a tela põe um bicho na mão dele e devolve se conseguiu. Devolve se comprou
export function comprarDoVendedor(coisa, combate, pegarBicho) {
  if (lerImpedimento(coisa, combate)) return false;
  if (coisa.id === 'bicho' && !pegarBicho()) return false;
  if (coisa.id === 'escudo') combate.temConchaEscudo = true;
  if (coisa.id === 'mao') definirMaoLigeira(true);
  const perolas = lerPerolas();
  perolas.gastasNoVendedor = (perolas.gastasNoVendedor ?? 0) + coisa.preco;
  salvarAgora();
  return true;
}

// Partida nova: nada do que valia na outra
export function perderAjudas(combate) {
  combate.temConchaEscudo = false;
  definirMaoLigeira(false);
}
