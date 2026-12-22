// Pérolas e melhorias permanentes (versão 1.0.35, pedido do dono; ROGUELITE.md 6 e GDD 9.0.33).
// Na PRIMEIRA vez que o jogador vence cada ilha e cada chefe, uma ostra solta 1 pérola por conquista.
// As pérolas ficam no save para sempre e são distribuídas na ostra de casa, entre as MELHORIAS;
// dá para tirar e pôr de novo quando quiser. Aqui só as contas; a ostra é de ostra.js e a tela,
// de telaDeMelhorias.js.
// No save (save.js): personagem.perolas = { conquistas: ['ilha-1', 'chefe-MOREIA'], niveis: { id: nível } }
import { obterSaveAtual, salvarAgora } from './save.js';
import { GOLPES_PARA_DERROTAR_JOGADOR } from './estrelinhas.js';

// ===== Valores para ajustar testando =====
const PEROLAS_POR_CONQUISTA = 1;
const VIDA_POR_NIVEL = 2; // pontos da barra (começa com 10)
const DANO_POR_NIVEL = 1; // golpes a mais, no golpe e no arremesso
export const MELHORIAS = [
  { id: 'forca', nome: 'Força dos bichos', efeito: '+1 de dano com os bichos', custo: 1, maximo: 3 },
  { id: 'vida', nome: 'Mais vida', efeito: '+2 na barra de vida', custo: 1, maximo: 3 },
  { id: 'vidaExtra', nome: 'Vida extra', efeito: 'Perdeu? Levanta uma vez por partida', custo: 2, maximo: 1 },
];
// ========================================

const lerPerolas = () => obterSaveAtual()?.perolas ?? null;

export const lerNivel = (id) => lerPerolas()?.niveis[id] ?? 0;
export const contarPerolasGanhas = () => (lerPerolas()?.conquistas.length ?? 0) * PEROLAS_POR_CONQUISTA;
export function contarPerolasLivres() {
  let usadas = 0;
  for (const melhoria of MELHORIAS) usadas += lerNivel(melhoria.id) * melhoria.custo;
  return contarPerolasGanhas() - usadas;
}

// Ilha e chefe vencidos: guarda (e salva) os que são novos. Devolve quantas pérolas saem da ostra
export function registrarVitoria(numeroDaIlha, nomeDoChefe) {
  const perolas = lerPerolas();
  if (!perolas) return 0;
  const novas = ['ilha-' + numeroDaIlha, 'chefe-' + nomeDoChefe].filter((id) => !perolas.conquistas.includes(id));
  if (novas.length === 0) return 0;
  perolas.conquistas.push(...novas);
  salvarAgora();
  return novas.length * PEROLAS_POR_CONQUISTA;
}

export const podeSubir = (melhoria) => lerNivel(melhoria.id) < melhoria.maximo && contarPerolasLivres() >= melhoria.custo;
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

export const medirForcaAMais = () => lerNivel('forca') * DANO_POR_NIVEL;

// Partida nova, ou melhorias mudadas em casa: vida máxima (cheia) e a vida extra
export function aplicarMelhorias(combate) {
  combate.vidaMaxima = GOLPES_PARA_DERROTAR_JOGADOR + lerNivel('vida') * VIDA_POR_NIVEL;
  combate.vida = combate.vidaMaxima;
  combate.temVidaExtra = lerNivel('vidaExtra') > 0;
}

// Quanto a barra fica mais comprida na tela (1 = a de sempre)
export const medirTamanhoDaBarra = (combate) => combate.vidaMaxima / GOLPES_PARA_DERROTAR_JOGADOR;
