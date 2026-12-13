// Missões (GDD 8): 5 dificuldades (estrelas), cada uma com uma lista de missões.
// Completar MAIS DA METADE das missões de uma dificuldade libera a próxima.
// Tipos: 'cacada' (matar mobs), 'coleta' (pegar itens), 'chefe' (derrotar um chefe) e
// 'exploracao' (sem objetivo, pasta própria: EXPLORACOES).
//
// Versão 0.20.2 (decisão do dono): ★ = caçar e colher no Cerrado (sem chefe); ★★ = Capelobo no
// Cerrado e caçar/colher na Caatinga (versão 0.20.6: + Seriema gigante e Cachorro-do-mato
// gigante); ★★★ = Mula-sem-cabeça. O chefe só aparece no mapa na
// missão de chefe (telaDeMissao.js). No Quadro, cada dificuldade é uma pasta.
// ★4 e ★5 ainda não têm missões.
// idDaMiniatura: o modelo 3D do ícone no Quadro (miniaturasDosItens.js); sem ele, usa o do chefe.
// armaDaMiniatura (tutoriais): o tipo de arma desenhado no ícone.
// bioma (opcional): o lugar da missão, quando a dificuldade mistura biomas.

export const DIFICULDADES = [
  {
    estrelas: 1,
    bioma: 'Cerrado',
    // Missões leves, sem chefe no mapa (versão 0.20.2, decisão do dono)
    missoes: [
      { id: 'cacadaSeriemas1', tipo: 'cacada', nome: 'Caçar seriemas', idDoMapa: 'cerrado', quantidade: 3, nomeDoAlvo: 'Seriemas', idDaMiniatura: 'seriema' },
      { id: 'coletaErvas1', tipo: 'coleta', nome: 'Colher ervas de agilidade', idDoMapa: 'cerrado', quantidade: 3, nomeDoAlvo: 'Ervas', item: 'ervaMedicinal', idDaMiniatura: 'ervaMedicinal' },
      // Sucata em cada mapa (versão 0.20.37, decisão do dono)
      { id: 'coletaSucata1', tipo: 'coleta', nome: 'Coletar sucata no Cerrado', idDoMapa: 'cerrado', quantidade: 3, nomeDoAlvo: 'Sucatas', item: 'sucataDeLatao', idDaMiniatura: 'sucataDeLatao' },
    ],
  },
  {
    estrelas: 2,
    bioma: 'Cerrado e Caatinga',
    missoes: [
      { id: 'chefeCapelobo1', tipo: 'chefe', nome: 'Derrotar o Capelobo', idDoMapa: 'cerrado', quantidade: 1, nomeDoAlvo: 'Capelobo', idDoChefe: 'capelobo', bioma: 'Cerrado' },
      { id: 'cacadaCachorros2', tipo: 'cacada', nome: 'Caçar cachorros-do-mato', idDoMapa: 'caatinga', quantidade: 3, nomeDoAlvo: 'Cachorros', idDaMiniatura: 'cachorroDoMato', bioma: 'Caatinga' },
      { id: 'coletaPimentas2', tipo: 'coleta', nome: 'Colher pimentas-de-cheiro', idDoMapa: 'caatinga', quantidade: 3, nomeDoAlvo: 'Pimentas', item: 'pimentaDeCheiro', idDaMiniatura: 'pimentaDeCheiro', bioma: 'Caatinga' },
      { id: 'coletaSucata2', tipo: 'coleta', nome: 'Coletar sucata na Caatinga', idDoMapa: 'caatinga', quantidade: 3, nomeDoAlvo: 'Sucatas', item: 'sucataDeLatao', idDaMiniatura: 'sucataDeLatao', bioma: 'Caatinga' },
      // Chefes gigantes (versão 0.20.6, decisão do dono): versões grandes dos mobs, mais fáceis
      { id: 'chefeSeriemaGigante2', tipo: 'chefe', nome: 'Derrotar a Seriema gigante', idDoMapa: 'cerrado', quantidade: 1, nomeDoAlvo: 'Seriema gigante', idDoChefe: 'seriemaGigante', idDaMiniatura: 'seriema', bioma: 'Cerrado' },
      { id: 'chefeCachorroGigante2', tipo: 'chefe', nome: 'Derrotar o Cachorro-do-mato gigante', idDoMapa: 'caatinga', quantidade: 1, nomeDoAlvo: 'Cachorro gigante', idDoChefe: 'cachorroGigante', idDaMiniatura: 'cachorroDoMato', bioma: 'Caatinga' },
    ],
  },
  {
    estrelas: 3,
    bioma: 'Caatinga',
    missoes: [
      { id: 'chefeMula2', tipo: 'chefe', nome: 'Derrotar a Mula-sem-cabeça', idDoMapa: 'caatinga', quantidade: 1, nomeDoAlvo: 'Mula-sem-cabeça', idDoChefe: 'mula' },
    ],
  },
  // Que bioma fica em cada estrela daqui para cima ainda vai ser decidido (GDD 8)
  { estrelas: 4, bioma: 'A definir', missoes: [] },
  { estrelas: 5, bioma: 'A definir', missoes: [] },
];

// Exploração (versão 0.20.9, decisão do dono): uma pasta própria no Quadro, sempre aberta, com uma
// missão por mapa. Sem objetivo: o jogador anda livre pelo mapa (com os mobs e, desde a 0.20.10,
// todos os chefes do mapa: o do bioma e o gigante) e volta
// pelo botão "Voltar ao HUB", levando o que coletou. A comida do Cozinheiro vale nela. Não conta
// para liberar as pastas de estrelas e nunca fica "completa".
export const EXPLORACOES = [
  { id: 'exploracaoCerrado', tipo: 'exploracao', nome: 'Explorar o Cerrado', idDoMapa: 'cerrado', quantidade: 0, bioma: 'Cerrado' },
  { id: 'exploracaoCaatinga', tipo: 'exploracao', nome: 'Explorar a Caatinga', idDoMapa: 'caatinga', quantidade: 0, bioma: 'Caatinga' },
];

// Tutoriais (versão 0.20.25, decisão do dono): pasta própria no Quadro, sempre aberta. No mapa do
// Treino, com os bonecos; um aviso pede um combo por vez e passa para o próximo quando ele sai
// (o golpe chega no instante do dano, acertando ou não). No fim, "CONCLUÍDO!" e volta ao HUB.
// Sem recompensa e não conta para liberar as pastas. armasDoTutorial: as armas usadas nele
// (o jogador não precisa ter equipado).
export const TUTORIAIS = [
  {
    id: 'tutorialCombosDosFacoes', tipo: 'tutorial', nome: 'Combos dos facões', idDoMapa: 'mapaDeTeste',
    nomeDoAlvo: 'Combos', armasDoTutorial: 'facoes', armaDaMiniatura: 'facao', bioma: 'Treino',
    passos: [
      { sequencia: 'FFFF', texto: 'Corte em X: toque 4 vezes seguidas' },
      { sequencia: 'FS', texto: 'Estocada dupla: toque e depois segure' },
      { sequencia: 'FFS', texto: 'Pião: toque 2 vezes e depois segure' },
      { sequencia: 'SS', texto: 'Descida dupla: segure 2 vezes seguidas' },
    ],
  },
];
for (const tutorial of TUTORIAIS) tutorial.quantidade = tutorial.passos.length;

// Missões sem objetivo (treino e exploração): sem contador, sem contagem do fim
export const naoTemObjetivo = (missao) => missao.tipo === 'treino' || missao.tipo === 'exploracao';

// Treino livre (mapa de teste sem objetivo). Não conta para o desbloqueio.
export const TREINO = { id: 'treino', tipo: 'treino', nome: 'Treino', idDoMapa: 'mapaDeTeste', quantidade: 0 };
// Testar o mapa feito no editor de mapa: treino livre no mapa que está no editor (não conta
// para nada; principal.js troca o idDoMapa pelo mapa que está sendo editado)
export const TESTE_DO_MAPA = { id: 'testeDoMapa', tipo: 'treino', nome: 'Teste do mapa', idDoMapa: 'cerrado', quantidade: 0 };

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
