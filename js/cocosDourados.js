// Cocos dourados (versão 1.0.46, etapa R10; ROGUELITE.md 6, GDD 9.0.45): a moeda da decoração de casa.
// Cada MARCO dá os cocos dele uma vez só, e perder nunca tira coco. Os marcos são contas em cima do
// que o save já guarda (catalogo.js, historia.js, moradores.js), então quem já jogava recebe na hora;
// só a partida rápida precisa de anotação própria. 22 cocos ao todo = o preço da loja inteira.
// No save: personagem.cocos = { marcos: [ids], chegouRapido }
import { obterSaveAtual, salvarAgora } from './save.js';
import { BICHOS_DO_CATALOGO, CHEFES_DO_CATALOGO, TOTAL_DO_CATALOGO, contarCapturas, contarDescobertos, lerFeitosContraOChefe } from './catalogo.js';
import { CHEGADAS_ATE_O_FINAL, contarChegadas, viuOFinal } from './historia.js';
import { MORADORES, moraEmCasa } from './moradores.js';

// ===== Valores para ajustar =====
export const SEGUNDOS_DA_PARTIDA_RAPIDA = 600; // 10 minutos
const VITORIAS_DE_CADA_CHEFE = 3;
// ================================

function lerCocos() {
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
    id: 'solto-' + morador.id, cocos: 1, meta: 1, medir: () => (moraEmCasa(morador) ? 1 : 0), nome: 'Solte ' + (morador.artigo === 'A' ? 'a ' : 'o ') + morador.nome,
  })),
  ...Array.from({ length: CHEGADAS_ATE_O_FINAL - 1 }, (_, i) => ({
    id: 'chegada-' + (i + 1), cocos: 1, meta: i + 1, medir: contarChegadas, nome: 'Chegue até a macaquinha' + (i ? ' ' + (i + 1) + ' vezes' : ''),
  })),
  { id: 'final', cocos: 2, meta: CHEGADAS_ATE_O_FINAL, medir: () => (viuOFinal() ? CHEGADAS_ATE_O_FINAL : contarChegadas()), nome: 'Veja o final verdadeiro' },
  { id: 'tipos-4', cocos: 1, meta: 4, medir: contarTiposCapturados, nome: 'Capture 4 tipos de bicho' },
  { id: 'tipos-todos', cocos: 1, meta: BICHOS_DO_CATALOGO.length, medir: contarTiposCapturados, nome: 'Capture todos os tipos de bicho' },
  { id: 'capturas-50', cocos: 1, meta: 50, medir: contarTodasAsCapturas, nome: 'Capture 50 bichos' },
  { id: 'capturas-150', cocos: 1, meta: 150, medir: contarTodasAsCapturas, nome: 'Capture 150 bichos' },
  { id: 'capturas-300', cocos: 2, meta: 300, medir: contarTodasAsCapturas, nome: 'Capture 300 bichos' },
  { id: 'catalogo', cocos: 2, meta: TOTAL_DO_CATALOGO, medir: contarDescobertos, nome: 'Complete o catálogo' },
  { id: 'chefes', cocos: 2, meta: CHEFES_DO_CATALOGO.length * VITORIAS_DE_CADA_CHEFE, medir: contarVitoriasQueValem, nome: 'Vença cada chefe ' + VITORIAS_DE_CADA_CHEFE + ' vezes' },
  { id: 'rapido', cocos: 2, meta: 1, medir: () => (lerCocos()?.chegouRapido ? 1 : 0), nome: 'Chegue até a macaquinha em menos de ' + SEGUNDOS_DA_PARTIDA_RAPIDA / 60 + ' minutos' },
];

export const marcoFoiCumprido = (id) => Boolean(lerCocos()?.marcos.includes(id));
export const contarCocosGanhos = () => MARCOS.reduce((soma, { id, cocos }) => soma + (marcoFoiCumprido(id) ? cocos : 0), 0);

// Chegou até a macaquinha: a partida foi rápida?
export function registrarTempoDaChegada(segundos) {
  const cocos = lerCocos();
  if (!cocos || cocos.chegouRapido || segundos >= SEGUNDOS_DA_PARTIDA_RAPIDA) return;
  cocos.chegouRapido = true;
  salvarAgora();
}

// Guarda (e salva) os marcos novos e devolve a lista deles (vazia quase sempre)
const NENHUM = [];
export function conferirMarcos() {
  const cocos = lerCocos();
  if (!cocos) return NENHUM;
  let novos = NENHUM;
  for (const marco of MARCOS) {
    if (cocos.marcos.includes(marco.id) || marco.medir() < marco.meta) continue;
    if (novos === NENHUM) novos = [];
    novos.push(marco);
  }
  if (novos.length > 0) {
    cocos.marcos.push(...novos.map(({ id }) => id));
    salvarAgora();
  }
  return novos;
}
