// Missões (GDD 8): 5 dificuldades (estrelas), cada uma com uma lista de missões.
// Completar MAIS DA METADE das missões de uma dificuldade libera a próxima.
// Tipos: 'cacada' (matar mobs), 'coleta' (pegar itens) e 'chefe' (derrotar um chefe).
//
// As missões do Cerrado acontecem no mapa grande do Cerrado (etapa 18, mapaDoCerrado.js);
// o Treino continua no mapa de teste. ★2 a ★5 ainda não têm missões.

export const DIFICULDADES = [
  {
    estrelas: 1,
    bioma: 'Cerrado',
    // Por enquanto uma missão só (decisão do dono): derrotar o Capelobo
    missoes: [
      { id: 'chefeCapelobo1', tipo: 'chefe', nome: 'Derrotar o Capelobo', idDoMapa: 'cerrado', quantidade: 1, nomeDoAlvo: 'Capelobo', idDoChefe: 'capelobo' },
    ],
  },
  { estrelas: 2, bioma: 'Caatinga', missoes: [] },
  { estrelas: 3, bioma: 'Pantanal e Pampa', missoes: [] },
  { estrelas: 4, bioma: 'Mata Atlântica', missoes: [] },
  { estrelas: 5, bioma: 'Mata Amazônica', missoes: [] },
];

// Treino livre (mapa de teste sem objetivo). Não conta para o desbloqueio.
export const TREINO = { id: 'treino', tipo: 'treino', nome: 'Treino', idDoMapa: 'mapaDeTeste', quantidade: 0 };
// Testar o mapa feito no editor de mapa: treino livre no mapa que está no editor (não conta
// para nada; principal.js troca o idDoMapa pelo mapa que está sendo editado)
export const TESTE_DO_MAPA = { id: 'testeDoMapa', tipo: 'treino', nome: 'Teste do mapa', idDoMapa: 'cerrado', quantidade: 0 };
// Treino vertical (etapa 19): mapa pequeno com torre, ponte e degraus no ar, para treinar os
// andares. Fica no Quadro de missões; não conta para o desbloqueio.
export const TREINO_VERTICAL = { id: 'treinoVertical', tipo: 'treino', nome: 'Treino vertical', idDoMapa: 'treinoVertical', quantidade: 0, icone: '🗼' };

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
