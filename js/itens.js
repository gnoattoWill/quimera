// Comida (GDD 10.2): um ESPETO só (o antigo prato), que o jogador monta com o Cozinheiro escolhendo até
// LIMITE_DE_INGREDIENTES ingredientes do inventário (pode repetir). Cozinhar gasta os
// ingredientes e o jogador come na hora; os efeitos de todos os ingredientes se somam e
// valem a PRÓXIMA missão inteira (o treino não conta). Comer de novo troca os efeitos (0.20.56).
// - vida: vida máxima a mais (laranja na barra; começa cheia);
// - velocidade: aumenta a velocidade de andar.
// Desde a versão 0.20.63 não há mais efeito de dano (decisão do dono).

export const LIMITE_DE_INGREDIENTES = 3; // pedaços no espeto (decisão do dono)

// Nomes de todos os itens do inventário. Desde a versão 0.20.65 (decisão do dono) só existe a
// carne crua: os materiais de coleta, os ingredientes do Cerrado e da Caatinga e as partes dos
// chefes saíram (os chefes também soltam carne; save.js tira os itens antigos do inventário).
export const NOMES_DOS_ITENS = {
  carne: 'Carne crua', // era "Carne de vida" (versão 0.20.2, decisão do dono)
};

// Ingredientes: o id é o mesmo do item no inventário.
// efeito.tipo: 'vida' (vida máxima a mais) ou 'velocidade' (bônus: 0.25 = +25%; nenhum
// ingrediente dá velocidade desde a versão 0.20.65)
export const INGREDIENTES = {
  carne: { nome: NOMES_DOS_ITENS.carne, icone: '🍖', efeito: { tipo: 'vida', valor: 2 }, descricao: '+2 de vida máxima' } // +20 até a versão 0.20.68,
};

// Ícone de cada tipo de efeito (barra de efeitos no HUB e HUD da missão)
export const ICONES_DOS_EFEITOS = { vida: '❤️', velocidade: '👟' };

// Soma os efeitos de uma lista de ids de ingredientes (o espeto comido).
// Devolve { vida: vida máxima a mais, velocidade: bônus de velocidade }.
export function somarEfeitos(idsDosIngredientes) {
  const efeitos = { vida: 0, velocidade: 0 };
  for (const idDoIngrediente of idsDosIngredientes || []) {
    const ingrediente = INGREDIENTES[idDoIngrediente];
    if (!ingrediente || !(ingrediente.efeito.tipo in efeitos)) continue;
    efeitos[ingrediente.efeito.tipo] += ingrediente.efeito.valor;
  }
  return efeitos;
}

// Texto curto de cada efeito ligado, para a barra do HUB: ['❤️ +40', '👟 +20%']
export function descreverEfeitos(idsDosIngredientes) {
  const efeitos = somarEfeitos(idsDosIngredientes);
  const textos = [];
  if (efeitos.vida > 0) textos.push(ICONES_DOS_EFEITOS.vida + ' +' + efeitos.vida);
  if (efeitos.velocidade > 0) textos.push(ICONES_DOS_EFEITOS.velocidade + ' +' + Math.round(efeitos.velocidade * 100) + '%');
  return textos;
}

// Igual, mas em palavras, sem emojis (cutscene do Cozinheiro; versão 0.20.3, decisão do dono)
export function descreverEfeitosEmPalavras(idsDosIngredientes) {
  const efeitos = somarEfeitos(idsDosIngredientes);
  const textos = [];
  if (efeitos.vida > 0) textos.push('Vida +' + efeitos.vida);
  if (efeitos.velocidade > 0) textos.push('Velocidade +' + Math.round(efeitos.velocidade * 100) + '%');
  return textos;
}
