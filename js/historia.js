// A história (versão 1.0.43, etapa R9; ROGUELITE.md 8): o encontro com a macaquinha. Desde a versão 1.3.0 (pedido do dono)
// ninguém mais a leva embora: ele a encontra depois do chefe da última ilha do hub, na ilha dela, e é o final verdadeiro;
// daí em diante, ali há um piquenique. Os bilhetes dela saíram na versão 1.3.1 (pedido do dono). As cenas são
// cenasDeChegada.js.
// No save: personagem.historia = { chegadas, finalVisto }
import { obterSaveAtual, salvarAgora } from './save.js';

export const CENA_DO_FINAL = 'final';
export const CENA_DO_PIQUENIQUE = 'piquenique'; // depois do final

function lerHistoria() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.historia ??= { chegadas: 0, finalVisto: false };
  return save.historia;
}
export const contarChegadas = () => lerHistoria()?.chegadas ?? 0;
export const viuOFinal = () => Boolean(lerHistoria()?.finalVisto);

export const lerCenaDoEncontro = () => (viuOFinal() ? CENA_DO_PIQUENIQUE : CENA_DO_FINAL);

export function registrarChegada(cena) {
  const historia = lerHistoria();
  if (!historia) return;
  historia.chegadas += 1;
  if (cena === CENA_DO_FINAL) historia.finalVisto = true;
  salvarAgora();
}
