// Itens fabricados (GDD 10.2, etapa 16): o Alquimista fabrica com materiais de coleta,
// o jogador leva até LIMITE_DA_MOCHILA itens para a missão e usa segurando o toque.
// - cura: devolve vida na hora;
// - buff: aumenta o dano ou a velocidade por um tempo (usar de novo renova o tempo).
// Itens de status (fogo, veneno, paralisia) entram na etapa 17, junto com os efeitos.

export const LIMITE_DA_MOCHILA = 5; // itens no total (decisão do dono)

// receita: materiais gastos para fabricar UM item (mesmos nomes do inventário)
export const ITENS_FABRICADOS = {
  carneAssada: {
    nome: 'Carne assada',
    icone: '🍖',
    receita: { carne: 2 },
    efeito: { tipo: 'cura', vida: 30 },
    descricao: 'cura 30 de vida',
  },
  pomadaDeBarbatimao: {
    nome: 'Pomada de barbatimão',
    icone: '🩹',
    receita: { barbatimao: 2, carne: 1 },
    efeito: { tipo: 'cura', vida: 60 },
    descricao: 'cura 60 de vida',
  },
  chaDeOrelhaDePau: {
    nome: 'Chá de orelha-de-pau',
    icone: '🍵',
    receita: { orelhaDePau: 2 },
    efeito: { tipo: 'buff', atributo: 'dano', multiplicador: 1.25, segundos: 30 },
    descricao: '+25% de dano por 30 s',
  },
  tonicoDoCerrado: {
    nome: 'Tônico do Cerrado',
    icone: '🧪',
    receita: { barbatimao: 1, orelhaDePau: 1 },
    efeito: { tipo: 'buff', atributo: 'velocidade', multiplicador: 1.2, segundos: 30 },
    descricao: '+20% de velocidade por 30 s',
  },
};

// Ícones dos buffs no HUD
export const ICONES_DOS_BUFFS = { dano: '⚔️', velocidade: '👟' };

// Quantos itens há na mochila, somando todos os tipos
export function contarItensNaMochila(mochila) {
  return Object.values(mochila).reduce((soma, quantidade) => soma + quantidade, 0);
}

// Mochila que dá para levar de verdade: só itens que existem e que o jogador ainda tem,
// sem passar do limite (o save pode ter mudado desde a última escolha).
export function ajustarMochila(mochila, itensGuardados) {
  const mochilaAjustada = {};
  let total = 0;
  for (const [idDoItem, quantidade] of Object.entries(mochila || {})) {
    if (!ITENS_FABRICADOS[idDoItem]) continue;
    const quantidadePossivel = Math.min(quantidade, itensGuardados[idDoItem] || 0, LIMITE_DA_MOCHILA - total);
    if (quantidadePossivel <= 0) continue;
    mochilaAjustada[idDoItem] = quantidadePossivel;
    total += quantidadePossivel;
  }
  return mochilaAjustada;
}
