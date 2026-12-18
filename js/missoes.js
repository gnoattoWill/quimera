// Missões (GDD 8). Desde a versão 0.20.65 (decisão do dono: sem Cerrado e Caatinga) só
// existem dois modos, os dois no Quadro de missões:
// - Arcade: uma fase por chefe (Capelobo e Mula), na arena (mapaDaArena.js);
// - Labirinto: andares sem fim gerados na hora (labirinto.js).
// As missões de caçada, coleta e chefe (pastas de estrelas) e a Exploração saíram junto com os
// mapas grandes.
// idDaMiniatura: o modelo 3D do ícone no Quadro (miniaturasDosItens.js); sem ele, usa o do chefe.

// Arcade (versão 0.20.58, decisão do dono). Uma fase por chefe, da mais fácil para a mais difícil.
// Cada fase: 3 ondas de mobs (3, 4 e 5 mobs) em volta do jogador e depois o chefe, na arena
// redonda (versão 0.20.60, mapaDaArena.js). Desde a 0.20.65 só Capelobo e Mula (os gigantes
// saíram) e as ondas misturam todos os tipos de mob.
// A primeira fase está sempre liberada; cada fase vencida libera a próxima. Recompensas: carne dos
// mobs (só no intervalo entre as ondas) e do chefe, batendo no corpo dele; a comida do Cozinheiro vale.
export const ARCADES = [
  { id: 'arcadeCapelobo', tipo: 'arcade', nome: 'Capelobo', idDoMapa: 'arena', idDoChefe: 'capelobo', ondas: [3, 4, 5], quantidade: 1, nomeDoAlvo: 'Capelobo' },
  { id: 'arcadeMula', tipo: 'arcade', nome: 'Mula-sem-cabeça', idDoMapa: 'arena', idDoChefe: 'mula', ondas: [3, 4, 5], quantidade: 1, nomeDoAlvo: 'Mula-sem-cabeça' },
];

// A fase do arcade está liberada? A primeira sempre; as outras, depois de vencer a anterior.
export function estaLiberadoNoArcade(indiceDaFase, missoesCompletas) {
  return indiceDaFase === 0 || missoesCompletas.includes(ARCADES[indiceDaFase - 1].id);
}

// Labirinto (versão 0.20.64, pedido do dono; GDD 8.3): modo sem fim, aberto pelo cartão embaixo
// das fases do Arcade (sempre liberado). Cada andar é gerado na hora (labirinto.js) e a escada
// desce para o próximo. Nunca fica "completo": o Quadro mostra o recorde (o andar mais fundo).
export const LABIRINTO = {
  id: 'labirinto', tipo: 'labirinto', nome: 'Labirinto', idDoMapa: 'labirinto', idDaMiniatura: 'seriema',
  quantidade: Infinity, nomeDoAlvo: 'Andar',
};
