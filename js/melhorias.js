// Pérolas e melhorias permanentes (versão 1.0.35, pedido do dono; ROGUELITE.md 6 e GDD 9.0.33).
// As pérolas (perolas.js) são distribuídas na ostra de casa, entre as MELHORIAS; dá para tirar e pôr
// de novo quando quiser, e elas voltam inteiras. Aqui só as contas; a tela é telaDeMelhorias.js.
// No save (save.js): personagem.perolas.niveis = { id: nível }
import { salvarAgora } from './save.js';
import { contarPerolasLivres, lerPerolas, registrarGasto } from './perolas.js';
import { GOLPES_PARA_DERROTAR_JOGADOR } from './estrelinhas.js';

// ===== Valores para ajustar testando =====
const VIDA_POR_NIVEL = 6; // pontos da barra (começa com 30; versão 1.1.4: o triplo)
// custos: quantas pérolas cada nível pede (versão 1.0.51: sobe a cada nível).
// Versão 1.0.80 (pedido do dono): mais níveis de vida e de vida extra; saíram Abraço que cura, Isca cheirosa, Pés
// ligeiros e Casca grossa. Na 1.0.81, a Pegada firme (o bicho não gasta mais). As pérolas gastas nelas voltam sozinhas: a conta do gasto só olha esta lista
export const MELHORIAS = [
  { id: 'vida', nome: 'Mais vida', efeito: '+6 na barra de vida', custos: [1, 2, 3, 4, 5, 6] },
  { id: 'vidaExtra', nome: 'Vida extra', efeito: 'Perdeu? Levanta com metade da vida, 1 vez por partida em cada nível', custos: [4, 6] },
];
// ========================================

export const lerNivel = (id) => lerPerolas()?.niveis[id] ?? 0;
// Quanto custa o próximo nível (null: já está no máximo)
export const medirCustoDoProximo = (melhoria) => melhoria.custos[lerNivel(melhoria.id)] ?? null;
const somarCustos = ({ id, custos }) => custos.slice(0, lerNivel(id)).reduce((soma, custo) => soma + custo, 0);
// Antes da 1.0.51 cada nível custava 1 (a vida extra, 2)
registrarGasto(
  () => MELHORIAS.reduce((soma, melhoria) => soma + somarCustos(melhoria), 0),
  () => MELHORIAS.reduce((soma, { id }) => soma + lerNivel(id) * (id === 'vidaExtra' ? 2 : 1), 0),
);

export const podeSubir = (melhoria) => medirCustoDoProximo(melhoria) !== null && contarPerolasLivres() >= medirCustoDoProximo(melhoria);
export const podeDescer = (melhoria) => lerNivel(melhoria.id) > 0;
export const daParaMelhorar = () => MELHORIAS.some(podeSubir);

// quanto: +1 ou -1
export function mudarNivel(melhoria, quanto) {
  if (!(quanto > 0 ? podeSubir(melhoria) : podeDescer(melhoria))) return false;
  lerPerolas().niveis[melhoria.id] = lerNivel(melhoria.id) + quanto;
  salvarAgora();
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
