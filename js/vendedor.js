// O que o Caranguejo-eremita vende na ilha dele (versão 1.0.59, pedido do dono: "o caracol vira um vendedor
// de ilha"; GDD 9.0.59). Aqui ficam as regras: preços, o que dá para comprar e o que cada ajuda faz.
// A ilha é ilhaDoVendedor.js; a loja, telaDoVendedor.js; quando ela aparece, mapaDaArena.js.
// As ajudas valem só até o fim da partida, e as pérolas gastas nelas não voltam. As duas roupas são para
// sempre e só existem lá (roupas.js, soNoVendedor).
// No save: personagem.perolas.gastasNoVendedor = n
import { salvarAgora } from './save.js';
import { contarPerolasLivres, lerPerolas, registrarGasto } from './perolas.js';
import { comprarDecoracao, foiComprado, montarDecoracao } from './decoracao.js';
import { LUGARES_DAS_ROUPAS } from './roupas.js';
import { definirMaoLigeira, temMaoLigeira } from './tapa.js';

// ===== Valores para ajustar testando =====
const VIDA_PARA_COMER_O_CACHO = 3; // pontos da barra: com isto ou menos, come sozinho
const AJUDAS = [
  { id: 'cacho', nome: 'Cacho', preco: 2, efeito: 'Quando a vida estiver no fim, você come o cacho e ela enche.' },
  { id: 'bicho', nome: 'Bicho', preco: 1, efeito: 'Um bicho já na sua mão, pronto para a próxima ilha.' },
  { id: 'escudo', nome: 'Escudo', preco: 2, efeito: 'Uma concha que segura o próximo golpe que você levar.' },
  { id: 'mao', nome: 'Mão ligeira', preco: 2, efeito: 'O tapa fica mais rápido e alcança mais longe.' },
];
// ========================================

const ROUPAS_DELE = LUGARES_DAS_ROUPAS.flatMap((lugar) => lugar.opcoes.filter((roupa) => roupa.soNoVendedor)
  .map(({ id, nome, preco }) => ({ id, nome, preco, lugarDoCorpo: lugar.id, efeito: 'Roupa que só ele tem. É sua para sempre!' })));
export const COISAS_DO_VENDEDOR = [...AJUDAS, ...ROUPAS_DELE];

registrarGasto(() => lerPerolas()?.gastasNoVendedor ?? 0);

// Por que não dá para comprar (null: dá)
export function lerImpedimento(coisa, combate) {
  if (coisa.lugarDoCorpo ? foiComprado(coisa.id) : jaTem(coisa.id, combate)) return coisa.id === 'bicho' ? 'Mão cheia' : 'Já é seu';
  return coisa.preco > contarPerolasLivres() ? 'Faltam pérolas' : null;
}
function jaTem(id, combate) {
  if (id === 'cacho') return combate.temCachoGuardado;
  if (id === 'bicho') return Boolean(combate.mobPego);
  if (id === 'escudo') return combate.temConchaEscudo;
  return temMaoLigeira();
}

// pegarBicho(): a tela põe um bicho na mão dele e devolve se conseguiu. Devolve se comprou
export function comprarDoVendedor(coisa, combate, pegarBicho) {
  if (lerImpedimento(coisa, combate)) return false;
  if (coisa.lugarDoCorpo) return comprarDecoracao(coisa.id) && montarDecoracao(coisa.lugarDoCorpo, coisa.id);
  if (coisa.id === 'bicho' && !pegarBicho()) return false;
  if (coisa.id === 'cacho') combate.temCachoGuardado = true;
  if (coisa.id === 'escudo') combate.temConchaEscudo = true;
  if (coisa.id === 'mao') definirMaoLigeira(true);
  const perolas = lerPerolas();
  perolas.gastasNoVendedor = (perolas.gastasNoVendedor ?? 0) + coisa.preco;
  salvarAgora();
  return true;
}

// Partida nova: nada do que valia na outra
export function perderAjudas(combate) {
  combate.temCachoGuardado = false;
  combate.temConchaEscudo = false;
  definirMaoLigeira(false);
}

// Vida no fim: come o cacho. Devolve se comeu
export function comerCachoGuardado(combate) {
  if (!combate.temCachoGuardado || combate.perdeu || combate.vida > VIDA_PARA_COMER_O_CACHO) return false;
  combate.temCachoGuardado = false;
  combate.vida = combate.vidaMaxima;
  return true;
}
