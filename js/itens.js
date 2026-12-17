// Comida (GDD 10.2): um ESPETO só (o antigo prato), que o jogador monta com o Cozinheiro escolhendo até
// LIMITE_DE_INGREDIENTES ingredientes do inventário (pode repetir). Cozinhar gasta os
// ingredientes e o jogador come na hora; os efeitos de todos os ingredientes se somam e
// valem a PRÓXIMA missão inteira (o treino não conta). Comer de novo troca os efeitos (0.20.56).
// - vida: pontos de vida a mais (laranja no HUD; versão 0.20.63: a vida é em pontos);
// - velocidade: aumenta a velocidade de andar.
// Desde a versão 0.20.63 não há mais efeito de dano: todo golpe tira 1 ponto (decisão do dono).

export const LIMITE_DE_INGREDIENTES = 3; // pedaços no espeto (decisão do dono)

// Nomes de todos os itens do inventário (decisão do dono: nomes genéricos pelo efeito).
// Os ids continuam os antigos, para os saves não mudarem.
export const NOMES_DOS_ITENS = {
  carne: 'Carne crua', // era "Carne de vida" (versão 0.20.2, decisão do dono)
  fungoDeArvore: 'Cogumelo', // era "Cogumelo de força" (sem efeito de dano desde a 0.20.63)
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
// efeito.tipo: 'vida' (pontos de vida a mais) ou 'velocidade' (bônus: 0.25 = +25%)
export const INGREDIENTES = {
  carne: { nome: NOMES_DOS_ITENS.carne, icone: '🍖', efeito: { tipo: 'vida', valor: 1 }, descricao: '+1 ponto de vida' },
  fungoDeArvore: { nome: NOMES_DOS_ITENS.fungoDeArvore, icone: '🍄', efeito: { tipo: 'vida', valor: 1 }, descricao: '+1 ponto de vida' },
  ervaMedicinal: { nome: NOMES_DOS_ITENS.ervaMedicinal, icone: '🌿', efeito: { tipo: 'velocidade', valor: 0.2 }, descricao: '+20% de velocidade' },
  // Caatinga: um pouco mais fortes que os do Cerrado [PROPOSTA]
  espinhoDeMandacaru: { nome: NOMES_DOS_ITENS.espinhoDeMandacaru, icone: '🌵', efeito: { tipo: 'vida', valor: 1 }, descricao: '+1 ponto de vida' },
  pimentaDeCheiro: { nome: NOMES_DOS_ITENS.pimentaDeCheiro, icone: '🌶️', efeito: { tipo: 'velocidade', valor: 0.25 }, descricao: '+25% de velocidade' },
};

// Ícone de cada tipo de efeito (barra de efeitos no HUB e HUD da missão)
export const ICONES_DOS_EFEITOS = { vida: '❤️', velocidade: '👟' };

// Soma os efeitos de uma lista de ids de ingredientes (o espeto comido).
// Devolve { vida: pontos de vida a mais, velocidade: bônus de velocidade }.
export function somarEfeitos(idsDosIngredientes) {
  const efeitos = { vida: 0, velocidade: 0 };
  for (const idDoIngrediente of idsDosIngredientes || []) {
    const ingrediente = INGREDIENTES[idDoIngrediente];
    if (!ingrediente || !(ingrediente.efeito.tipo in efeitos)) continue;
    efeitos[ingrediente.efeito.tipo] += ingrediente.efeito.valor;
  }
  return efeitos;
}

// Texto curto de cada efeito ligado, para a barra do HUB: ['❤️ +2', '👟 +20%']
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
  if (efeitos.vida > 0) textos.push('Vida +' + efeitos.vida + (efeitos.vida === 1 ? ' ponto' : ' pontos'));
  if (efeitos.velocidade > 0) textos.push('Velocidade +' + Math.round(efeitos.velocidade * 100) + '%');
  return textos;
}
