// A fila de ilhas do hub (versão 1.1.29, pedido do dono: "sempre que completa uma a próxima é desbloqueada"): a ordem delas
// e quantas ele já completou. Cada ilha é uma partida: 3 ilhas de bichos e a do chefe (mapaDaArena.js); a última, o navio.
// No save: personagem.ilhasVencidas = quantas, a partir da primeira
import { obterSaveAtual, salvarAgora } from './save.js';
import { chefeEstaAberto } from './catalogo.js';
import { contarChegadas } from './historia.js';

// id: o tipo da ilha (mapaDaArena.js); chefe: o nome da ficha dele (chefes.js)
export const ILHAS_DA_FILA = [
  { id: 'tropical', nome: 'Tropical', chefe: 'TAMARUTACA' },
  { id: 'vulcanica', nome: 'Vulcânica', chefe: 'MOREIA' },
  { id: 'gelo', nome: 'Gelo', chefe: 'FOCA-LEOPARDO' },
  { id: 'abismo', nome: 'Abismo', chefe: 'TAMBORIL' },
  { id: 'navio', nome: 'Navio', chefe: 'KRAKEN' },
];
export const acharNaFila = (id) => ILHAS_DA_FILA.findIndex((ilha) => ilha.id === id);

export function contarIlhasVencidas() {
  const save = obterSaveAtual();
  if (!save) return 0;
  // Save de antes: valem os chefes que ele já venceu; quem já chegou até a macaquinha tem todas
  save.ilhasVencidas ??= contarChegadas() > 0 ? ILHAS_DA_FILA.length : ILHAS_DA_FILA.findLastIndex(({ chefe }) => chefeEstaAberto(chefe)) + 1;
  return save.ilhasVencidas;
}
export const contarIlhasLiberadas = () => Math.min(ILHAS_DA_FILA.length, contarIlhasVencidas() + 1);

// Venceu o chefe dela. Devolve se foi a primeira vez
export function registrarIlhaVencida(id) {
  const save = obterSaveAtual();
  const quantas = acharNaFila(id) + 1;
  if (!save || quantas <= contarIlhasVencidas()) return false;
  save.ilhasVencidas = quantas;
  salvarAgora();
  return true;
}
