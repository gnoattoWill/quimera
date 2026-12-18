// Missões (GDD 8). Desde a versão 0.20.65 (decisão do dono: sem Cerrado e Caatinga) só
// existe o Arcade. Desde a versão 1.0.3 (decisão do dono: sem HUB nem Quadro de missões) é uma
// fase só, a do Capelobo, que começa na tela de início:
// - Arcade: a fase do Capelobo, na arena (mapaDaArena.js);
// (O Labirinto saiu na versão 0.20.67, decisão do dono.)
// As missões de caçada, coleta e chefe (pastas de estrelas) e a Exploração saíram junto com os
// mapas grandes.

// Arcade (versão 0.20.58, decisão do dono). Uma fase por chefe, da mais fácil para a mais difícil.
// Cada fase: 3 ondas de mobs (3, 4 e 5 mobs) em volta do jogador e depois o chefe, na arena
// redonda (versão 0.20.60, mapaDaArena.js). As ondas misturam todos os tipos de mob.
// A fase da Mula-sem-cabeça saiu na versão 1.0.3 (decisão do dono).
export const ARCADES = [
  { id: 'arcadeCapelobo', tipo: 'arcade', nome: 'Capelobo', idDoMapa: 'arena', idDoChefe: 'capelobo', ondas: [3, 4, 5], quantidade: 1, nomeDoAlvo: 'Capelobo' },
];

