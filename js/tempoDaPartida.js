// Tempo escrito como "m:ss" (o melhor tempo da luta no catálogo). A partida conta só o tempo TOTAL
// desde a versão 1.0.45 (pedido do dono; antes havia uma lista com o tempo de cada trecho).
export function escreverTempoCurto(segundos) {
  const total = Math.round(segundos);
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}
