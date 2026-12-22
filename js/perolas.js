// A carteira de pérolas, a única moeda do jogo (versão 1.0.51, pedido do dono: "faça pérola única
// moeda, dá pra ganhar uma toda vez que termina uma onda"). Os cocos dourados viraram pérolas, 1 por 1.
//
// Ganha: 1 por onda vencida (sempre); 1 por ilha e por chefe na primeira vitória (ostra.js); e os
// marcos (marcos.js). Gasta: melhorias (melhorias.js) e decoração (decoracao.js).
// Cada arquivo registra aqui a conta dele: a carteira não precisa conhecer ninguém.
// No save: personagem.perolas = { conquistas: [ids], niveis: {...}, ondas: n, ajuste: n }
import { obterSaveAtual, salvarAgora } from './save.js';

const PEROLAS_POR_ONDA = 1;
const PEROLAS_POR_CONQUISTA = 1;

const contasDeGanho = []; // funções que devolvem quantas pérolas já deram
const contasDeGasto = []; // { contar, contarAntigo }: com os preços de hoje e com os de antes da 1.0.51
export const registrarGanho = (contar) => contasDeGanho.push(contar);
export const registrarGasto = (contar, contarAntigo = contar) => contasDeGasto.push({ contar, contarAntigo });

export function lerPerolas() {
  const perolas = obterSaveAtual()?.perolas ?? null;
  if (perolas && perolas.ondas === undefined) {
    // Save de antes da 1.0.51: os preços subiram. O ajuste paga a diferença do que já era dele
    perolas.ondas = 0;
    perolas.ajuste = contasDeGasto.reduce((soma, { contar, contarAntigo }) => soma + contar() - contarAntigo(), 0);
    salvarAgora();
  }
  return perolas;
}

export function contarPerolasGanhas() {
  const perolas = lerPerolas();
  if (!perolas) return 0;
  return perolas.conquistas.length * PEROLAS_POR_CONQUISTA + perolas.ondas * PEROLAS_POR_ONDA + (perolas.ajuste ?? 0)
    + contasDeGanho.reduce((soma, contar) => soma + contar(), 0);
}
export const contarPerolasLivres = () => contarPerolasGanhas() - contasDeGasto.reduce((soma, { contar }) => soma + contar(), 0);
export const escreverPerolas = (quantas) => quantas + (quantas === 1 ? ' pérola' : ' pérolas');

// Onda vencida: guarda na hora (perder a partida depois não tira). Devolve quantas ganhou
export function registrarOndaVencida() {
  const perolas = lerPerolas();
  if (!perolas) return 0;
  perolas.ondas += 1;
  salvarAgora();
  return PEROLAS_POR_ONDA;
}

// Ilha (null: não conta, a do Kraken só tem a do chefe) e chefe vencidos: guarda (e salva) os que
// são novos. Devolve quantas pérolas saem da ostra
export function registrarVitoria(numeroDaIlha, nomeDoChefe) {
  const perolas = lerPerolas();
  if (!perolas) return 0;
  const novas = [...(numeroDaIlha === null ? [] : ['ilha-' + numeroDaIlha]), 'chefe-' + nomeDoChefe].filter((id) => !perolas.conquistas.includes(id));
  if (novas.length === 0) return 0;
  perolas.conquistas.push(...novas);
  salvarAgora();
  return novas.length * PEROLAS_POR_CONQUISTA;
}

// Já venceu a primeira ilha alguma vez? (até lá a partida começa na tropical, que ensina o básico)
export const venceuAlgumaIlha = () => (lerPerolas()?.conquistas.length ?? 0) > 0;
