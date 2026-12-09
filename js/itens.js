// Comida (GDD 10.2): um PRATO só, que o jogador monta com o Cozinheiro escolhendo até
// LIMITE_DE_INGREDIENTES ingredientes do inventário (pode repetir). Cozinhar gasta os
// ingredientes e o jogador come na hora; os efeitos de todos os ingredientes se somam e
// valem a PRÓXIMA missão inteira (o treino e os tutoriais não contam). Um prato por missão.
// - vida: aumenta a vida máxima (a missão começa com a barra cheia);
// - dano / velocidade: aumentam o dano dos golpes ou a velocidade de andar.
// - protecao: diminui o dano de um status na missão (etapa 17, decisão do dono: comida que
//   protege). A Erva de agilidade corta o veneno pela metade; duas, de novo pela metade.
//   Valor para ajustar testando [PROPOSTA].

export const LIMITE_DE_INGREDIENTES = 3; // espaços no prato (decisão do dono)

// Nomes de todos os itens do inventário (decisão do dono: nomes genéricos pelo efeito).
// Os ids continuam os antigos, para os saves não mudarem.
export const NOMES_DOS_ITENS = {
  carne: 'Carne de vida',
  fungoDeArvore: 'Cogumelo de força',
  ervaMedicinal: 'Erva de agilidade',
  sucataDeLatao: 'Sucata',
  garraDoCapelobo: 'Garra do Capelobo',
};

// Ingredientes: o id é o mesmo do material no inventário.
// efeito.tipo: 'vida' (soma em vida máxima) ou 'dano' / 'velocidade' (bônus: 0.25 = +25%)
export const INGREDIENTES = {
  carne: { nome: NOMES_DOS_ITENS.carne, icone: '🍖', efeito: { tipo: 'vida', valor: 30 }, descricao: '+30 de vida máxima' },
  fungoDeArvore: { nome: NOMES_DOS_ITENS.fungoDeArvore, icone: '🍄', efeito: { tipo: 'dano', valor: 0.25 }, descricao: '+25% de dano' },
  ervaMedicinal: {
    nome: NOMES_DOS_ITENS.ervaMedicinal, icone: '🌿', efeito: { tipo: 'velocidade', valor: 0.2 }, protecao: { status: 'veneno', fracaoQueSobra: 0.5 },
    descricao: '+20% de velocidade e metade do dano do veneno',
  },
};

// Ícone de cada tipo de efeito (barra de efeitos no HUB e HUD da missão)
export const ICONES_DOS_EFEITOS = { vida: '❤️', dano: '⚔️', velocidade: '👟', protecaoContraVeneno: '🛡️' };

// Soma os efeitos de uma lista de ids de ingredientes (o prato comido).
// Devolve { vida: vida máxima extra, dano: bônus de dano, velocidade: bônus de velocidade,
// venenoRecebido: fração do dano do veneno que o jogador leva (1 = todo) }.
export function somarEfeitos(idsDosIngredientes) {
  const efeitos = { vida: 0, dano: 0, velocidade: 0, venenoRecebido: 1 };
  for (const idDoIngrediente of idsDosIngredientes || []) {
    const ingrediente = INGREDIENTES[idDoIngrediente];
    if (!ingrediente) continue;
    efeitos[ingrediente.efeito.tipo] += ingrediente.efeito.valor;
    if (ingrediente.protecao?.status === 'veneno') efeitos.venenoRecebido *= ingrediente.protecao.fracaoQueSobra;
  }
  return efeitos;
}

// Texto curto de cada efeito ligado, para a barra do HUB: ['❤️ +60', '⚔️ +25%']
export function descreverEfeitos(idsDosIngredientes) {
  const efeitos = somarEfeitos(idsDosIngredientes);
  const textos = [];
  if (efeitos.vida > 0) textos.push(ICONES_DOS_EFEITOS.vida + ' +' + efeitos.vida);
  if (efeitos.dano > 0) textos.push(ICONES_DOS_EFEITOS.dano + ' +' + Math.round(efeitos.dano * 100) + '%');
  if (efeitos.velocidade > 0) textos.push(ICONES_DOS_EFEITOS.velocidade + ' +' + Math.round(efeitos.velocidade * 100) + '%');
  if (efeitos.venenoRecebido < 1) textos.push(ICONES_DOS_EFEITOS.protecaoContraVeneno + '☠️ -' + Math.round((1 - efeitos.venenoRecebido) * 100) + '%');
  return textos;
}
