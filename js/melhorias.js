// Melhorias permanentes (versão 1.0.35, pedido do dono; ROGUELITE.md 6 e GDD 9.0.33).
// As moedas (carteira.js) são distribuídas na ostra de casa, entre as MELHORIAS; dá para tirar e pôr
// de novo quando quiser, e elas voltam inteiras. Aqui só as contas; a tela é telaDeMelhorias.js.
// No save (save.js): personagem.carteira.niveis = { id: nível }
import { lerCarteira, lerSaldo, mudarSaldo } from './carteira.js';
import { GOLPES_PARA_DERROTAR_JOGADOR } from './estrelinhas.js';

// ===== Valores para ajustar testando =====
const VIDA_POR_NIVEL = 6; // pontos da barra (começa com 30; versão 1.1.4: o triplo)
// custos: quantas moedas cada nível pede (versão 1.1.5, pedido do dono: 10 vezes o preço em pérolas).
// Versão 1.0.80 (pedido do dono): mais níveis de vida e de vida extra; saíram Abraço que cura, Isca cheirosa, Pés
// ligeiros e Casca grossa. Na 1.0.81, a Pegada firme (o bicho não gasta mais)
export const MELHORIAS = [
  { id: 'vida', nome: 'Mais vida', efeito: '+6 na barra de vida', custos: [10, 20, 30, 40, 50, 60] },
  { id: 'vidaExtra', nome: 'Vida extra', efeito: 'Perdeu? Levanta com metade da vida, 1 vez por partida em cada nível', custos: [40, 60] },
];
// ========================================

export const lerNivel = (id) => lerCarteira()?.niveis[id] ?? 0;
// Quanto custa o próximo nível (null: já está no máximo)
export const medirCustoDoProximo = (melhoria) => melhoria.custos[lerNivel(melhoria.id)] ?? null;
export const podeSubir = (melhoria) => medirCustoDoProximo(melhoria) !== null && lerSaldo('moedas') >= medirCustoDoProximo(melhoria);
export const podeDescer = (melhoria) => lerNivel(melhoria.id) > 0;
export const daParaMelhorar = () => MELHORIAS.some(podeSubir);

// quanto: +1 ou -1
export function mudarNivel(melhoria, quanto) {
  if (!(quanto > 0 ? podeSubir(melhoria) : podeDescer(melhoria))) return false;
  const nivel = lerNivel(melhoria.id);
  lerCarteira().niveis[melhoria.id] = nivel + quanto;
  mudarSaldo('moedas', quanto > 0 ? -melhoria.custos[nivel] : melhoria.custos[nivel - 1]); // também salva
  return true;
}

// ---------- Efeitos na partida ----------

// Partida nova, ou melhorias mudadas em casa: vida máxima (cheia) e a vida extra
export function aplicarMelhorias(combate) {
  combate.vidaMaxima = GOLPES_PARA_DERROTAR_JOGADOR + lerNivel('vida') * VIDA_POR_NIVEL;
  combate.vida = combate.vidaMaxima;
  combate.vidasExtras = lerNivel('vidaExtra'); // quantas vezes ainda levanta
}

// Quanto a barra fica mais comprida na tela (1 = a de sempre)
export const medirTamanhoDaBarra = (combate) => combate.vidaMaxima / GOLPES_PARA_DERROTAR_JOGADOR;
