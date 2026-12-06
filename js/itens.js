// Comidas (GDD 10.2): o Cozinheiro cozinha com materiais de coleta e o jogador COME na hora,
// no HUB. Cada comida dá um efeito que vale a PRÓXIMA missão inteira (o treino não conta).
// Até LIMITE_DE_EFEITOS comidas por missão; repetir a mesma soma.
// - vida: aumenta a vida máxima (a missão começa com a barra cheia);
// - dano / velocidade: aumentam o dano dos golpes ou a velocidade de andar.
// Efeitos de status (fogo, veneno, paralisia) entram na etapa 17.

export const LIMITE_DE_EFEITOS = 3; // comidas por missão, no total (decisão do dono)

// receita: materiais gastos para cozinhar UMA comida (mesmos nomes do inventário)
// efeito.tipo: 'vida' (soma em vida máxima) ou 'dano' / 'velocidade' (bônus: 0.25 = +25%)
export const COMIDAS = {
  carneAssada: {
    nome: 'Carne assada',
    icone: '🍖',
    receita: { carne: 2 },
    efeito: { tipo: 'vida', valor: 30 },
    descricao: '+30 de vida máxima',
  },
  ensopadoDeErvas: {
    nome: 'Ensopado de ervas',
    icone: '🍲',
    receita: { ervaMedicinal: 2, carne: 1 },
    efeito: { tipo: 'vida', valor: 60 },
    descricao: '+60 de vida máxima',
  },
  espetinhoDeCogumelo: {
    nome: 'Espetinho de cogumelo',
    icone: '🍢',
    receita: { fungoDeArvore: 2 },
    efeito: { tipo: 'dano', valor: 0.25 },
    descricao: '+25% de dano',
  },
  sucoDeErvas: {
    nome: 'Suco de ervas',
    icone: '🥤',
    receita: { ervaMedicinal: 1, fungoDeArvore: 1 },
    efeito: { tipo: 'velocidade', valor: 0.2 },
    descricao: '+20% de velocidade',
  },
};

// Ícone de cada tipo de efeito (barra de efeitos no HUB e HUD da missão)
export const ICONES_DOS_EFEITOS = { vida: '❤️', dano: '⚔️', velocidade: '👟' };

// Soma os efeitos de uma lista de ids de comidas já comidas.
// Devolve { vida: vida máxima extra, dano: bônus de dano, velocidade: bônus de velocidade }.
export function somarEfeitos(idsDasComidas) {
  const efeitos = { vida: 0, dano: 0, velocidade: 0 };
  for (const idDaComida of idsDasComidas || []) {
    const comida = COMIDAS[idDaComida];
    if (comida) efeitos[comida.efeito.tipo] += comida.efeito.valor;
  }
  return efeitos;
}

// Texto curto de cada efeito ligado, para a barra do HUB: ['❤️ +60', '⚔️ +25%']
export function descreverEfeitos(idsDasComidas) {
  const efeitos = somarEfeitos(idsDasComidas);
  const textos = [];
  if (efeitos.vida > 0) textos.push(ICONES_DOS_EFEITOS.vida + ' +' + efeitos.vida);
  if (efeitos.dano > 0) textos.push(ICONES_DOS_EFEITOS.dano + ' +' + Math.round(efeitos.dano * 100) + '%');
  if (efeitos.velocidade > 0) textos.push(ICONES_DOS_EFEITOS.velocidade + ' +' + Math.round(efeitos.velocidade * 100) + '%');
  return textos;
}
