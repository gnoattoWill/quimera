// Marcos (versão 1.0.46, etapa R10): a lista de conquistas. Desde a versão 1.1.5 (pedido do dono) não pagam mais
// nada: só avisam quando ele cumpre uma. São contas em cima do que o save já guarda (catalogo.js, historia.js,
// moradores.js), então valem para quem já jogava; só a partida rápida precisa de anotação própria.
// No save: personagem.cocos (o nome antigo ficou, para não perder nada) = { marcos: [ids], chegouRapido }
import { obterSaveAtual, salvarAgora } from './save.js';
import { CHEFES_DO_CATALOGO, TOTAL_DO_CATALOGO, contarTodasAsCapturas, contarDescobertos, lerFeitosContraOChefe } from './catalogo.js';
import { CENA_DO_FINAL, jaViuACena, viuOFinal } from './historia.js';
import { ILHAS_DA_FILA } from './progressoDasIlhas.js';
import { MORADORES, foiSolto } from './moradores.js';

// ===== Valores para ajustar =====
export const SEGUNDOS_DA_PARTIDA_RAPIDA = 180; // 3 minutos: a partida dela é só o navio (versão 1.1.29)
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
  // Um encontro por ilha (versão 1.1.34; eram 1, 2, 3 e 4 chegadas)
  ...ILHAS_DA_FILA.slice(0, CENA_DO_FINAL - 1).map(({ nome }, i) => ({
    id: 'chegada-' + (i + 1), meta: 1, medir: () => (jaViuACena(i + 1) ? 1 : 0), nome: 'Encontre a macaquinha depois da ilha ' + nome,
  })),
  { id: 'final', meta: 1, medir: () => (viuOFinal() ? 1 : 0), nome: 'Veja o final verdadeiro' },
  { id: 'capturas-50', meta: 50, medir: contarTodasAsCapturas, nome: 'Capture 50 bichos' },
  { id: 'capturas-150', meta: 150, medir: contarTodasAsCapturas, nome: 'Capture 150 bichos' },
  { id: 'capturas-300', meta: 300, medir: contarTodasAsCapturas, nome: 'Capture 300 bichos' },
  { id: 'catalogo', meta: TOTAL_DO_CATALOGO, medir: contarDescobertos, nome: 'Complete o catálogo' },
  { id: 'chefes', meta: CHEFES_DO_CATALOGO.length * VITORIAS_DE_CADA_CHEFE, medir: contarVitoriasQueValem, nome: 'Vença cada chefe ' + VITORIAS_DE_CADA_CHEFE + ' vezes' },
  { id: 'rapido', meta: 1, medir: () => (lerMarcos()?.chegouRapido ? 1 : 0), nome: 'Vença o Kraken e chegue até a macaquinha em menos de ' + SEGUNDOS_DA_PARTIDA_RAPIDA / 60 + ' minutos' },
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
