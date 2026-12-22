// Marcos (versão 1.0.46, etapa R10; desde a 1.0.51 dão pérolas, no lugar dos cocos dourados): cada um
// paga uma vez só. São contas em cima do que o save já guarda (catalogo.js, historia.js,
// moradores.js), então quem já jogava recebe na hora; só a partida rápida precisa de anotação própria.
// No save: personagem.cocos (o nome antigo ficou, para não perder nada) = { marcos: [ids], chegouRapido }
import { obterSaveAtual, salvarAgora } from './save.js';
import { BICHOS_DO_CATALOGO, CHEFES_DO_CATALOGO, TOTAL_DO_CATALOGO, contarCapturas, contarDescobertos, lerFeitosContraOChefe } from './catalogo.js';
import { CHEGADAS_ATE_O_FINAL, contarChegadas, viuOFinal } from './historia.js';
import { MORADORES, moraEmCasa } from './moradores.js';
import { registrarGanho } from './perolas.js';

// ===== Valores para ajustar =====
export const SEGUNDOS_DA_PARTIDA_RAPIDA = 600; // 10 minutos
const VITORIAS_DE_CADA_CHEFE = 3;
// ================================

function lerMarcos() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.cocos ??= { marcos: [], chegouRapido: false };
  return save.cocos;
}

const contarTiposCapturados = () => BICHOS_DO_CATALOGO.filter(({ id }) => contarCapturas(id) > 0).length;
const contarTodasAsCapturas = () => BICHOS_DO_CATALOGO.reduce((soma, { id }) => soma + contarCapturas(id), 0);
const contarVitoriasQueValem = () => CHEFES_DO_CATALOGO.reduce((soma, { chave }) => soma + Math.min(VITORIAS_DE_CADA_CHEFE, lerFeitosContraOChefe(chave).vezes), 0);

// medir(): quanto já foi feito; meta: quando ele cumpre
export const MARCOS = [
  ...MORADORES.filter(({ chefe }) => chefe).map((morador) => ({
    id: 'solto-' + morador.id, perolas: 1, meta: 1, medir: () => (moraEmCasa(morador) ? 1 : 0), nome: 'Solte ' + (morador.artigo === 'A' ? 'a ' : 'o ') + morador.nome,
  })),
  ...Array.from({ length: CHEGADAS_ATE_O_FINAL - 1 }, (_, i) => ({
    id: 'chegada-' + (i + 1), perolas: 1, meta: i + 1, medir: contarChegadas, nome: 'Chegue até a macaquinha' + (i ? ' ' + (i + 1) + ' vezes' : ''),
  })),
  { id: 'final', perolas: 2, meta: CHEGADAS_ATE_O_FINAL, medir: () => (viuOFinal() ? CHEGADAS_ATE_O_FINAL : contarChegadas()), nome: 'Veja o final verdadeiro' },
  { id: 'tipos-4', perolas: 1, meta: 4, medir: contarTiposCapturados, nome: 'Capture 4 tipos de bicho' },
  { id: 'tipos-todos', perolas: 1, meta: BICHOS_DO_CATALOGO.length, medir: contarTiposCapturados, nome: 'Capture todos os tipos de bicho' },
  { id: 'capturas-50', perolas: 1, meta: 50, medir: contarTodasAsCapturas, nome: 'Capture 50 bichos' },
  { id: 'capturas-150', perolas: 1, meta: 150, medir: contarTodasAsCapturas, nome: 'Capture 150 bichos' },
  { id: 'capturas-300', perolas: 2, meta: 300, medir: contarTodasAsCapturas, nome: 'Capture 300 bichos' },
  { id: 'catalogo', perolas: 2, meta: TOTAL_DO_CATALOGO, medir: contarDescobertos, nome: 'Complete o catálogo' },
  { id: 'chefes', perolas: 2, meta: CHEFES_DO_CATALOGO.length * VITORIAS_DE_CADA_CHEFE, medir: contarVitoriasQueValem, nome: 'Vença cada chefe ' + VITORIAS_DE_CADA_CHEFE + ' vezes' },
  { id: 'rapido', perolas: 2, meta: 1, medir: () => (lerMarcos()?.chegouRapido ? 1 : 0), nome: 'Chegue até a macaquinha em menos de ' + SEGUNDOS_DA_PARTIDA_RAPIDA / 60 + ' minutos' },
];

export const marcoFoiCumprido = (id) => Boolean(lerMarcos()?.marcos.includes(id));
registrarGanho(() => MARCOS.reduce((soma, { id, perolas }) => soma + (marcoFoiCumprido(id) ? perolas : 0), 0));

// Chegou até a macaquinha: a partida foi rápida?
export function registrarTempoDaChegada(segundos) {
  const guardados = lerMarcos();
  if (!guardados || guardados.chegouRapido || segundos >= SEGUNDOS_DA_PARTIDA_RAPIDA) return;
  guardados.chegouRapido = true;
  salvarAgora();
}

// Guarda (e salva) os marcos novos e devolve a lista deles (vazia quase sempre)
const NENHUM = [];
export function conferirMarcos() {
  const guardados = lerMarcos();
  if (!guardados) return NENHUM;
  let novos = NENHUM;
  for (const marco of MARCOS) {
    if (guardados.marcos.includes(marco.id) || marco.medir() < marco.meta) continue;
    if (novos === NENHUM) novos = [];
    novos.push(marco);
  }
  if (novos.length > 0) {
    guardados.marcos.push(...novos.map(({ id }) => id));
    salvarAgora();
  }
  return novos;
}
