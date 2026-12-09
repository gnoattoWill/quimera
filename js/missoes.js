// Missões (GDD 8): 5 dificuldades (estrelas), cada uma com uma lista de missões.
// Completar MAIS DA METADE das missões de uma dificuldade libera a próxima.
// Tipos: 'cacada' (matar mobs), 'coleta' (pegar itens) e 'chefe' (derrotar um chefe).
//
// As missões do Cerrado acontecem no mapa grande do Cerrado (etapa 18, mapaDoCerrado.js);
// o Treino e o tutorial continuam no mapa de teste. ★2 a ★5 ainda não têm missões.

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

// Missões tutoriais (GDD 8.1): fora do Quadro por enquanto (decisão do dono: uma missão só). Cada uma é uma lista de passos; o passo só avança quando o jogador faz o gesto.
// Não contam para liberar dificuldades e não gastam as comidas. Lógica em tutoriaisDeMissao.js.
// verificacao: o que o jogo confere para dar o passo como feito; quantidade: quanto precisa.
//  - andar: metros andados;               - chegarPerto: chegar a 2,5 m de um boneco;
//  - pinca: usar a pinça (zoom);          - golpear: golpes dados;
//  - cansar: stamina baixa (passa a errar); - descansar: stamina cheia de novo;
//  - travar: travar a mira;               - destravar: soltar a mira;
//  - golpearTravado: golpes com a mira travada; - trocarAlvo: trocas de alvo;
//  - derrotarMob: mobs derrotados.
function criarTutorial(id, nome, passos) {
  return { id, tipo: 'tutorial', nome, idDoMapa: 'mapaDeTeste', quantidade: passos.length, nomeDoAlvo: 'Passos', passos };
}
export const TUTORIAIS = [
  criarTutorial('tutorialAndar', 'Como andar', [
    { verificacao: 'andar', quantidade: 6, texto: 'Arraste o dedo em qualquer lugar da tela para andar.', dica: 'O personagem vai para o lado que o dedo puxar.' },
    { verificacao: 'chegarPerto', quantidade: 1, texto: 'Ande até perto de um boneco de treino.', dica: 'Desvie das pedras e dos espinhos no chão!' },
    { verificacao: 'pinca', quantidade: 1, texto: 'Afaste ou junte dois dedos para mudar o zoom da câmera.', dica: 'Aproximar ajuda a ver os detalhes.' },
  ]),
  criarTutorial('tutorialStamina', 'Stamina', [
    { verificacao: 'golpear', quantidade: 3, texto: 'Dê um toque rápido na tela para golpear.', dica: 'As mãos se revezam a cada golpe.' },
    { verificacao: 'cansar', quantidade: 1, texto: 'Cada golpe gasta stamina (a barra amarela). Continue golpeando até ela ficar laranja e piscar.', dica: 'Com a barra piscando você erra golpes.' },
    { verificacao: 'descansar', quantidade: 1, texto: 'Agora pare de golpear e espere a barra encher de novo.', dica: 'Parado ou andando, o fôlego volta sozinho.' },
  ]),
  criarTutorial('tutorialMira', 'Travar a mira', [
    { verificacao: 'travar', quantidade: 1, texto: 'Deslize o dedo rápido para CIMA para travar a mira no alvo mais perto.', dica: 'Aparece uma marca em cima do alvo.' },
    { verificacao: 'golpearTravado', quantidade: 3, texto: 'Com a mira travada, ande e golpeie: você fica sempre de frente para o alvo.', dica: 'Dê 3 golpes no boneco.' },
    { verificacao: 'destravar', quantidade: 1, texto: 'Deslize o dedo rápido para BAIXO para soltar a mira.', dica: 'Longe demais, a mira solta sozinha.' },
  ]),
  criarTutorial('tutorialTrocarAlvo', 'Trocar de alvo', [
    { verificacao: 'travar', quantidade: 1, texto: 'Trave a mira de novo: deslize para CIMA.', dica: 'Há três bonecos na frente.' },
    { verificacao: 'trocarAlvo', quantidade: 2, texto: 'Deslize para a ESQUERDA ou DIREITA para trocar de alvo.', dica: 'A mira pula para o próximo daquele lado.' },
    { verificacao: 'derrotarMob', quantidade: 1, texto: 'Agora ache uma seriema, trave a mira nela e derrote-a!', dica: 'Elas andam nos cantos do mapa.' },
  ]),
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
