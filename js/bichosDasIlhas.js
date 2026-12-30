// Os bichos de cada ilha (etapa 1 dos bichos abissais, pedido do dono): três por ilha, dois do chão e um que voa.
// Os modelos vêm de bichosAbissais/ (todos.js); os números e a IA, de mobs.js; os golpes, de tirosDosMobs.js, jatoDeAgua.js e
// golpesDosMobs.js. Desde a versão 1.2.15 (pedido do dono) cada um ganha o seu; os das ilhas de Gelo, Abismo e Navio ainda usam os
// três de antes: o primeiro do chão, o jato; o segundo, as bolhas; o que voa, a tinta.
// Peixe, Cavalo-marinho e Polvo, os de antes, ficam em mobs.js, fora das ondas.
//
// id: o nome no jogo e no save (nunca mude); modelo: o nome em bichosAbissais/; topo: metros do chão ao alto da cabeça
// (voando, os que voam), antes do aumento de mobs.js; boca: a junta de onde sai o jato na mão; aviso: o que ele faz antes de atacar.
export const BICHOS_DAS_ILHAS = {
  tropical: [
    { id: 'peixeDePe', modelo: 'peixe', nome: 'Peixe de pé', golpe: 'jato', boca: 'cabeca', topo: 0.92, aviso: 'Para, joga o corpo para trás e a cabeça incha' },
    { id: 'pepinoMilDedos', modelo: 'pepino', nome: 'Pepino-mil-dedos', golpe: 'leque', topo: 0.65, aviso: 'Para, incha e abre os dedos da boca' },
    { id: 'semCara', modelo: 'semCara', nome: 'Sem-cara', golpe: 'laminas', voa: true, topo: 1.46, aviso: 'Para no ar, empina e ergue as asas' },
  ],
  vulcanica: [
    { id: 'pocoAceso', modelo: 'esponja', nome: 'Poço aceso', golpe: 'morteiro', topo: 0.97, aviso: 'Para, e o fogo se encolhe dentro do poço' },
    { id: 'pincaDeAntena', modelo: 'lagosta', nome: 'Pinça-de-antena', golpe: 'rachadura', topo: 0.68, aviso: 'Para, abaixa o corpo e ergue as duas pinças' },
    { id: 'luaQueVe', modelo: 'balao', nome: 'Lua-que-vê', golpe: 'raio', voa: true, topo: 1.34, aviso: 'Para no ar e incha' },
  ],
  gelo: [
    { id: 'tresPontas', modelo: 'ostra', nome: 'Três-pontas', golpe: 'jato', boca: 'cabeca', topo: 0.92, aviso: 'Para, se encolhe e abre as três pontas' },
    { id: 'seteOlhos', modelo: 'lesma', nome: 'Sete-olhos', golpe: 'bolhas', topo: 0.54, aviso: 'Para, se achata e ergue os braços' },
    { id: 'pelicanoDoGelo', modelo: 'pelicano', nome: 'Pelicano', golpe: 'tinta', voa: true, topo: 1.37, aviso: 'Para no ar, empina e enche o papo' },
  ],
  abismo: [
    { id: 'enguiaBarbuda', modelo: 'enguia', nome: 'Enguia barbuda', golpe: 'jato', boca: 'cabeca', topo: 0.62, aviso: 'Para, treme e joga a cabeça para trás' },
    { id: 'pedraQueAnda', modelo: 'tripe', nome: 'Pedra que anda', golpe: 'bolhas', topo: 0.96, aviso: 'Para e abaixa, dobrando as pernas' },
    { id: 'polvinhoOrelhudo', modelo: 'orelhudo', nome: 'Polvinho orelhudo', golpe: 'tinta', voa: true, topo: 1.41, aviso: 'Para no ar, ergue os braços e a cabeça incha' },
  ],
  navio: [
    { id: 'escafandroVazio', modelo: 'bota', nome: 'Escafandro vazio', golpe: 'jato', boca: 'elmo', topo: 0.83, aviso: 'Para e se abaixa, de capacete inclinado' },
    { id: 'barrilTrancado', modelo: 'siri', nome: 'Barril trancado', golpe: 'bolhas', topo: 0.95, aviso: 'Para, treme e abre a tampa' },
    { id: 'capaAmarela', modelo: 'lula', nome: 'Capa amarela', golpe: 'tinta', voa: true, topo: 1.32, aviso: 'Para no ar, empina e ergue as mangas' },
  ],
};
export const LISTA_DE_BICHOS = Object.values(BICHOS_DAS_ILHAS).flat();
// Os três da ilha. A do Crocodilo-marinho ('lama') é a Tropical
export const listarBichosDaIlha = (ilha) => (BICHOS_DAS_ILHAS[ilha] ?? BICHOS_DAS_ILHAS.tropical).map(({ id }) => id);
