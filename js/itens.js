// Comida (GDD 10.2): um ESPETO só (o antigo prato), que o jogador monta com o Cozinheiro escolhendo até
// LIMITE_DE_INGREDIENTES ingredientes do inventário (pode repetir). Cozinhar gasta os
// ingredientes e o jogador come na hora; os efeitos de todos os ingredientes se somam e
// valem a PRÓXIMA missão inteira (o treino não conta). Comer de novo troca os efeitos (0.20.56).
// - vida: aumenta a vida máxima (a missão começa com a barra cheia);
// - dano / velocidade: aumentam o dano dos golpes ou a velocidade de andar.

export const LIMITE_DE_INGREDIENTES = 3; // pedaços no espeto (decisão do dono)

// Nomes de todos os itens do inventário (decisão do dono: nomes genéricos pelo efeito).
// Os ids continuam os antigos, para os saves não mudarem.
export const NOMES_DOS_ITENS = {
  carne: 'Carne crua', // era "Carne de vida" (versão 0.20.2, decisão do dono)
  fungoDeArvore: 'Cogumelo de força',
  ervaMedicinal: 'Erva de agilidade',
  sucataDeLatao: 'Sucata',
  garraDoCapelobo: 'Garra do Capelobo',
  // Caatinga (★2, versão 0.20.0)
  espinhoDeMandacaru: 'Espinho de mandacaru',
  pimentaDeCheiro: 'Pimenta-de-cheiro',
  engrenagem: 'Engrenagem de moinho',
  ferraduraEmBrasa: 'Ferradura em brasa', // parte da Mula-sem-cabeça (versão 0.20.1)
  // Chefes gigantes (versão 0.20.6): viram armas e armaduras no futuro
  penaDeSeriemaGigante: 'Pena gigante',
  presaDeCachorroGigante: 'Presa gigante',
};

// Ingredientes: o id é o mesmo do material no inventário.
// efeito.tipo: 'vida' (soma em vida máxima) ou 'dano' / 'velocidade' (bônus: 0.25 = +25%)
export const INGREDIENTES = {
  carne: { nome: NOMES_DOS_ITENS.carne, icone: '🍖', efeito: { tipo: 'vida', valor: 30 }, descricao: '+30 de vida máxima' },
  fungoDeArvore: { nome: NOMES_DOS_ITENS.fungoDeArvore, icone: '🍄', efeito: { tipo: 'dano', valor: 0.25 }, descricao: '+25% de dano' },
  ervaMedicinal: { nome: NOMES_DOS_ITENS.ervaMedicinal, icone: '🌿', efeito: { tipo: 'velocidade', valor: 0.2 }, descricao: '+20% de velocidade' },
  // Caatinga: um pouco mais fortes que os do Cerrado [PROPOSTA]
  espinhoDeMandacaru: { nome: NOMES_DOS_ITENS.espinhoDeMandacaru, icone: '🌵', efeito: { tipo: 'vida', valor: 40 }, descricao: '+40 de vida máxima' },
  pimentaDeCheiro: { nome: NOMES_DOS_ITENS.pimentaDeCheiro, icone: '🌶️', efeito: { tipo: 'velocidade', valor: 0.25 }, descricao: '+25% de velocidade' },
};

// Ícone de cada tipo de efeito (barra de efeitos no HUB e HUD da missão)
export const ICONES_DOS_EFEITOS = { vida: '❤️', dano: '⚔️', velocidade: '👟' };

// Soma os efeitos de uma lista de ids de ingredientes (o espeto comido).
// Devolve { vida: vida máxima extra, dano: bônus de dano, velocidade: bônus de velocidade }.
export function somarEfeitos(idsDosIngredientes) {
  const efeitos = { vida: 0, dano: 0, velocidade: 0 };
  for (const idDoIngrediente of idsDosIngredientes || []) {
    const ingrediente = INGREDIENTES[idDoIngrediente];
    if (!ingrediente) continue;
    efeitos[ingrediente.efeito.tipo] += ingrediente.efeito.valor;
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
  return textos;
}

// Igual, mas em palavras, sem emojis (cutscene do Cozinheiro; versão 0.20.3, decisão do dono)
export function descreverEfeitosEmPalavras(idsDosIngredientes) {
  const efeitos = somarEfeitos(idsDosIngredientes);
  const textos = [];
  if (efeitos.vida > 0) textos.push('Vida +' + efeitos.vida);
  if (efeitos.dano > 0) textos.push('Dano +' + Math.round(efeitos.dano * 100) + '%');
  if (efeitos.velocidade > 0) textos.push('Velocidade +' + Math.round(efeitos.velocidade * 100) + '%');
  return textos;
}
