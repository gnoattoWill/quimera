// Missões (GDD 8). Desde a versão 0.20.65 (decisão do dono: sem Cerrado e Caatinga) só
// existe o Arcade. Desde a versão 1.0.3 (decisão do dono: sem HUB nem Quadro de missões) é uma
// fase só, que começa na tela de início.
// Versão 1.0.7 (pedido do dono): o chefe saiu. A fase é o ARQUIPÉLAGO (mapaDaArena.js): 3 ondas
// de mobs por ilha, ilha depois de ilha, sem fim, cada uma mais difícil (arcade.js). Dá
// pérolas na primeira vitória (melhorias.js).
// (O Labirinto saiu na versão 0.20.67; as missões de caçada, coleta, chefe e a Exploração saíram
// junto com os mapas grandes.)
export const ARCADES = [
  { id: 'arcadeIlhas', tipo: 'arcade', nome: 'Ilhas', idDoMapa: 'arena' },
];
