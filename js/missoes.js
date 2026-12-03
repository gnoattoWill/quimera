// Missões (GDD 8): 5 dificuldades (estrelas), cada uma com uma lista de missões.
// Completar MAIS DA METADE das missões de uma dificuldade libera a próxima.
// Tipos: 'cacada' (matar mobs), 'coleta' (pegar itens) e 'chefe' (derrotar um chefe).
//
// Provisório até o mapa grande do Cerrado (etapa 18): caçada e coleta acontecem no mapa de
// teste e a missão do chefe na arena do Capelobo. ★2 a ★5 ainda não têm missões.

export const DIFICULDADES = [
  {
    estrelas: 1,
    bioma: 'Cerrado',
    missoes: [
      { id: 'cacadaSeriemas1', tipo: 'cacada', nome: 'Caçada: 3 seriemas', idDoMapa: 'mapaDeTeste', quantidade: 3, nomeDoAlvo: 'Seriemas' },
      { id: 'coletaCarne1', tipo: 'coleta', nome: 'Coleta: 3 carnes', idDoMapa: 'mapaDeTeste', item: 'carne', quantidade: 3, nomeDoAlvo: 'Carnes' },
      { id: 'chefeCapelobo1', tipo: 'chefe', nome: 'Chefe: Capelobo', idDoMapa: 'arenaDoCapelobo', quantidade: 1, nomeDoAlvo: 'Capelobo' },
    ],
  },
  { estrelas: 2, bioma: 'Caatinga', missoes: [] },
  { estrelas: 3, bioma: 'Pantanal e Pampa', missoes: [] },
  { estrelas: 4, bioma: 'Mata Atlântica', missoes: [] },
  { estrelas: 5, bioma: 'Mata Amazônica', missoes: [] },
];

// Treino livre (mapa de teste sem objetivo). Não conta para o desbloqueio.
export const TREINO = { id: 'treino', tipo: 'treino', nome: 'Treino', idDoMapa: 'mapaDeTeste', quantidade: 0 };

export function escreverEstrelas(quantidade) {
  return '★'.repeat(quantidade);
}

// Quantas missões da dificuldade o jogador já completou
export function contarMissoesCompletas(dificuldade, missoesCompletas) {
  return dificuldade.missoes.filter((missao) => missoesCompletas.includes(missao.id)).length;
}

// Quantas missões faltam completar na dificuldade para liberar a próxima ("mais da metade")
export function contarQuantasFaltamParaLiberar(dificuldade, missoesCompletas) {
  const necessarias = Math.floor(dificuldade.missoes.length / 2) + 1;
  return Math.max(0, necessarias - contarMissoesCompletas(dificuldade, missoesCompletas));
}

// A ★1 está sempre liberada; as outras precisam de mais da metade da anterior.
// Uma dificuldade anterior sem missões nunca libera a seguinte.
export function estaLiberada(indiceDaDificuldade, missoesCompletas) {
  if (indiceDaDificuldade === 0) return true;
  const anterior = DIFICULDADES[indiceDaDificuldade - 1];
  return estaLiberada(indiceDaDificuldade - 1, missoesCompletas)
    && anterior.missoes.length > 0
    && contarQuantasFaltamParaLiberar(anterior, missoesCompletas) === 0;
}
