// Marcos (versão 1.0.46, etapa R10): a lista de conquistas. Desde a versão 1.1.5 (pedido do dono) não pagam mais
// nada: só avisam quando ele cumpre uma. São contas em cima do que o save já guarda (catalogo.js, historia.js,
// moradores.js), então valem para quem já jogava; só a partida rápida precisa de anotação própria.
// No save: personagem.cocos (o nome antigo ficou, para não perder nada) = { marcos: [ids], chegouRapido }
import { obterSaveAtual, salvarAgora } from './save.js';
import { CHEFES_DO_CATALOGO, TOTAL_DO_CATALOGO, contarTodasAsCapturas, contarDescobertos, lerFeitosContraOChefe } from './catalogo.js';
import { viuOFinal } from './historia.js';
import { contarIlhasVencidas, ILHAS_DA_FILA } from './progressoDasIlhas.js';
import { MORADORES, foiSolto } from './moradores.js';

// ===== Valores para ajustar =====
export const SEGUNDOS_DA_PARTIDA_RAPIDA = 300; // 5 minutos (eram 3 até a 1.2.18, com um chefe a mais no hub)
const VITORIAS_DE_CADA_CHEFE = 3;
// ================================

function lerMarcos() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.cocos ??= { marcos: [], chegouRapido: false };
  return save.cocos;
}

const contarVitoriasQueValem = () => CHEFES_DO_CATALOGO.reduce((soma, { chave }) => soma + Math.min(VITORIAS_DE_CADA_CHEFE, lerFeitosContraOChefe(chave).vezes), 0);

// medir(): quanto já foi feito; meta: quando ele cumpre
export const MARCOS = [
  ...MORADORES.filter(({ chefe }) => chefe).map((morador) => ({
    id: 'solto-' + morador.id, meta: 1, medir: () => (foiSolto(morador) ? 1 : 0), nome: 'Solte ' + (morador.artigo === 'A' ? 'a ' : 'o ') + morador.nome,
  })),
  ...ILHAS_DA_FILA.map(({ id, nome }, i) => ({ id: 'ilha-' + id, meta: 1, medir: () => (contarIlhasVencidas() > i ? 1 : 0), nome: 'Complete a ilha ' + nome })),
  { id: 'final', meta: 1, medir: () => (viuOFinal() ? 1 : 0), nome: 'Veja o final verdadeiro' },
  { id: 'capturas-50', meta: 50, medir: contarTodasAsCapturas, nome: 'Capture 50 bichos' },
  { id: 'capturas-150', meta: 150, medir: contarTodasAsCapturas, nome: 'Capture 150 bichos' },
  { id: 'capturas-300', meta: 300, medir: contarTodasAsCapturas, nome: 'Capture 300 bichos' },
  { id: 'catalogo', meta: TOTAL_DO_CATALOGO, medir: contarDescobertos, nome: 'Complete o catálogo' },
  { id: 'chefes', meta: CHEFES_DO_CATALOGO.length * VITORIAS_DE_CADA_CHEFE, medir: contarVitoriasQueValem, nome: 'Vença cada chefe ' + VITORIAS_DE_CADA_CHEFE + ' vezes' },
  { id: 'rapido', meta: 1, medir: () => (lerMarcos()?.chegouRapido ? 1 : 0), nome: 'Vença a Moreia e chegue até a macaquinha em menos de ' + SEGUNDOS_DA_PARTIDA_RAPIDA / 60 + ' minutos' },
];
export const marcoFoiCumprido = (id) => Boolean(lerMarcos()?.marcos.includes(id));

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
