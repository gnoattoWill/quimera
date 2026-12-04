// Catálogo da criação de personagem (GDD 4): categorias e as opções de cada uma.
// A aparência do personagem guarda o "id" escolhido em cada categoria.

// Cada categoria tem só 2 opções (pedido do dono). Opções antigas que sumiram viram a
// primeira da categoria quando um save antigo é carregado (completarAparencia).
export const CATEGORIAS_DE_APARENCIA = [
  {
    id: 'corDaPele',
    nome: 'Pele',
    opcoes: [
      { id: 'clara', nome: 'Clara', cor: 0xf6d7c3 },
      { id: 'escura', nome: 'Escura', cor: 0x6b4128 },
    ],
  },
  {
    id: 'cabelo',
    nome: 'Cabelo',
    opcoes: [
      { id: 'curto', nome: 'Curto' },
      { id: 'longo', nome: 'Longo' },
    ],
  },
  {
    id: 'orelhas',
    nome: 'Orelhas',
    ajustes: ['tamanho', 'altura'],
    opcoes: [
      { id: 'redondas', nome: 'Redondas' },
      { id: 'pontudas', nome: 'Pontudas' },
    ],
  },
  {
    id: 'sobrancelha',
    nome: 'Sobrancelha',
    ajustes: ['tamanho', 'altura', 'distancia'],
    opcoes: [
      { id: 'grossas', nome: 'Grossas' },
      { id: 'finas', nome: 'Finas' },
    ],
  },
  {
    id: 'olhos',
    nome: 'Olhos',
    ajustes: ['tamanho', 'altura', 'distancia'],
    opcoes: [
      { id: 'pontinhos', nome: 'Pontinhos' },
      { id: 'cartoon', nome: 'Cartoon' },
    ],
  },
  {
    id: 'nariz',
    nome: 'Nariz',
    ajustes: ['tamanho', 'altura'],
    opcoes: [
      { id: 'linha', nome: 'Traço' },
      { id: 'botao', nome: 'Botão' },
    ],
  },
  {
    id: 'boca',
    nome: 'Boca',
    ajustes: ['tamanho', 'altura'],
    opcoes: [
      { id: 'sorriso', nome: 'Sorriso' },
      { id: 'reta', nome: 'Reta' },
    ],
  },
];

// Ajustes finos de cada parte do rosto. O valor guardado vai de -1 a 1 (0 = normal);
// personagem.js converte em medidas de verdade.
export const NOMES_DOS_AJUSTES = {
  tamanho: 'Tamanho',
  altura: 'Altura',
  distancia: 'Distância',
};

// Aparência inicial: a primeira opção de cada categoria e todos os ajustes em 0
export const APARENCIA_PADRAO = Object.fromEntries(
  CATEGORIAS_DE_APARENCIA.map((categoria) => [categoria.id, categoria.opcoes[0].id])
);
APARENCIA_PADRAO.ajustes = criarAjustesPadrao();

function criarAjustesPadrao() {
  const ajustes = {};
  for (const categoria of CATEGORIAS_DE_APARENCIA) {
    if (!categoria.ajustes) continue;
    ajustes[categoria.id] = {};
    for (const nomeDoAjuste of categoria.ajustes) ajustes[categoria.id][nomeDoAjuste] = 0;
  }
  return ajustes;
}

// Cópia independente (mexer na cópia não muda a original)
export function clonarAparencia(aparencia) {
  return JSON.parse(JSON.stringify(aparencia));
}

// Devolve uma aparência completa: o que faltar ou não existir mais vira o padrão.
// Protege contra saves antigos ou opções removidas no futuro.
export function completarAparencia(aparencia) {
  const aparenciaCompleta = clonarAparencia(APARENCIA_PADRAO);
  if (!aparencia) return aparenciaCompleta;
  for (const categoria of CATEGORIAS_DE_APARENCIA) {
    const idEscolhido = aparencia[categoria.id];
    if (categoria.opcoes.some((opcao) => opcao.id === idEscolhido)) {
      aparenciaCompleta[categoria.id] = idEscolhido;
    }
    // Ajustes: só números entre -1 e 1
    if (categoria.ajustes && aparencia.ajustes && aparencia.ajustes[categoria.id]) {
      for (const nomeDoAjuste of categoria.ajustes) {
        const valor = Number(aparencia.ajustes[categoria.id][nomeDoAjuste]);
        if (Number.isFinite(valor)) {
          aparenciaCompleta.ajustes[categoria.id][nomeDoAjuste] = Math.max(-1, Math.min(1, valor));
        }
      }
    }
  }
  return aparenciaCompleta;
}

export function obterCorDaPele(idDaCor) {
  const categoriaDaPele = CATEGORIAS_DE_APARENCIA[0];
  const opcao = categoriaDaPele.opcoes.find((opcaoDaPele) => opcaoDaPele.id === idDaCor);
  return (opcao || categoriaDaPele.opcoes[0]).cor;
}
