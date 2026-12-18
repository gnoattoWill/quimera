// Missões (GDD 8). Desde a versão 0.20.65 (decisão do dono: sem Cerrado e Caatinga) só
// existe o Arcade, no Quadro de missões:
// - Arcade: uma fase por chefe (Capelobo e Mula), na arena (mapaDaArena.js);
// (O Labirinto saiu na versão 0.20.67, decisão do dono.)
// As missões de caçada, coleta e chefe (pastas de estrelas) e a Exploração saíram junto com os
// mapas grandes.

// Arcade (versão 0.20.58, decisão do dono). Uma fase por chefe, da mais fácil para a mais difícil.
// Cada fase: 3 ondas de mobs (3, 4 e 5 mobs) em volta do jogador e depois o chefe, na arena
// redonda (versão 0.20.60, mapaDaArena.js). Desde a 0.20.65 só Capelobo e Mula (os gigantes
// saíram) e as ondas misturam todos os tipos de mob.
// A primeira fase está sempre liberada; cada fase vencida libera a próxima (sem itens de recompensa
// desde a versão 1.0.1).
export const ARCADES = [
  { id: 'arcadeCapelobo', tipo: 'arcade', nome: 'Capelobo', idDoMapa: 'arena', idDoChefe: 'capelobo', ondas: [3, 4, 5], quantidade: 1, nomeDoAlvo: 'Capelobo' },
  { id: 'arcadeMula', tipo: 'arcade', nome: 'Mula-sem-cabeça', idDoMapa: 'arena', idDoChefe: 'mula', ondas: [3, 4, 5], quantidade: 1, nomeDoAlvo: 'Mula-sem-cabeça' },
];

// A fase do arcade está liberada? A primeira sempre; as outras, depois de vencer a anterior.
export function estaLiberadoNoArcade(indiceDaFase, missoesCompletas) {
  return indiceDaFase === 0 || missoesCompletas.includes(ARCADES[indiceDaFase - 1].id);
}

