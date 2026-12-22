// Pérolas e melhorias permanentes (versão 1.0.35, pedido do dono; ROGUELITE.md 6 e GDD 9.0.33).
// As pérolas (perolas.js) são distribuídas na ostra de casa, entre as MELHORIAS; dá para tirar e pôr
// de novo quando quiser, e elas voltam inteiras. Aqui só as contas; a tela é telaDeMelhorias.js.
// No save (save.js): personagem.perolas.niveis = { id: nível }
import { salvarAgora } from './save.js';
import { contarPerolasLivres, lerPerolas, registrarGasto } from './perolas.js';
import { GOLPES_PARA_DERROTAR_JOGADOR } from './estrelinhas.js';

// ===== Valores para ajustar testando =====
const VIDA_POR_NIVEL = 2; // pontos da barra (começa com 10)
const DANO_POR_NIVEL = 1; // golpes a mais, no golpe e no arremesso
// Versão 1.0.37 (pedido do dono: "introduza outras melhorias a se fazer com pérolas")
const CURA_POR_CAPTURAS = [0, 4, 3]; // por nível: a cada quantas capturas volta 1 de vida
const GOLPES_POR_NIVEL_DA_PEGADA = 2;
const VELOCIDADE_POR_NIVEL = 0.06; // fração
const PROTECAO_POR_NIVEL = 0.4; // segundos
const ESPERA_A_MENOS_POR_NIVEL = 1; // segundos (sem melhoria, os bichos demoram 4)
// custos: quantas pérolas cada nível pede (versão 1.0.51: sobe a cada nível)
export const MELHORIAS = [
  { id: 'forca', nome: 'Força dos bichos', efeito: '+1 de dano com os bichos', custos: [1, 2, 3] },
  { id: 'vida', nome: 'Mais vida', efeito: '+2 na barra de vida', custos: [1, 2, 3] },
  { id: 'vidaExtra', nome: 'Vida extra', efeito: 'Perdeu? Levanta uma vez por partida', custos: [4] },
  { id: 'cura', nome: 'Abraço que cura', efeito: 'Captura cura 1: a cada 4, depois a cada 3', custos: [1, 2] },
  { id: 'pegada', nome: 'Pegada firme', efeito: 'O bicho da mão aguenta +2 golpes', custos: [1, 2] },
  { id: 'isca', nome: 'Isca cheirosa', efeito: 'No chefe, os bichos vêm 1 s mais cedo', custos: [1, 2] },
  { id: 'pes', nome: 'Pés ligeiros', efeito: 'Anda 6% mais rápido', custos: [1, 2] },
  { id: 'casca', nome: 'Casca grossa', efeito: '+0,4 s protegido depois de apanhar', custos: [1, 2] },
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

export const medirForcaAMais = () => lerNivel('forca') * DANO_POR_NIVEL;
export const medirDurabilidadeAMais = () => lerNivel('pegada') * GOLPES_POR_NIVEL_DA_PEGADA;
export const medirVelocidadeDosPes = () => 1 + lerNivel('pes') * VELOCIDADE_POR_NIVEL;
export const medirEsperaAMenosDosBichos = () => lerNivel('isca') * ESPERA_A_MENOS_POR_NIVEL;

// Capturou um bicho: de tantas em tantas capturas, volta 1 de vida. Devolve se curou
export function curarNaCaptura(combate) {
  const capturasParaCurar = CURA_POR_CAPTURAS[lerNivel('cura')];
  if (!capturasParaCurar) return false;
  combate.capturasParaACura = (combate.capturasParaACura || 0) + 1;
  if (combate.capturasParaACura < capturasParaCurar || combate.vida >= combate.vidaMaxima) return false; // vida cheia: guarda
  combate.capturasParaACura = 0;
  combate.vida += 1;
  return true;
}

// Partida nova, ou melhorias mudadas em casa: vida máxima (cheia) e a vida extra
export function aplicarMelhorias(combate) {
  combate.vidaMaxima = GOLPES_PARA_DERROTAR_JOGADOR + lerNivel('vida') * VIDA_POR_NIVEL;
  combate.vida = combate.vidaMaxima;
  combate.temVidaExtra = lerNivel('vidaExtra') > 0;
  combate.protecaoAMais = lerNivel('casca') * PROTECAO_POR_NIVEL;
  combate.capturasParaACura = 0;
}

// Quanto a barra fica mais comprida na tela (1 = a de sempre)
export const medirTamanhoDaBarra = (combate) => combate.vidaMaxima / GOLPES_PARA_DERROTAR_JOGADOR;
