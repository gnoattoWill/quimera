// Catálogo da criação de personagem (GDD 4): categorias e as opções de cada uma.
// A aparência do personagem guarda o "id" escolhido em cada categoria.

export const CATEGORIAS_DE_APARENCIA = [
  {
    id: 'corDaPele',
    nome: 'Pele',
    opcoes: [
      { id: 'clara', nome: 'Clara', cor: 0xf6d7c3 },
      { id: 'pessego', nome: 'Pêssego', cor: 0xeab894 },
      { id: 'morena', nome: 'Morena', cor: 0xc98f63 },
      { id: 'canela', nome: 'Canela', cor: 0x9c6644 },
      { id: 'escura', nome: 'Escura', cor: 0x6b4128 },
      { id: 'retinta', nome: 'Retinta', cor: 0x3f2618 },
      { id: 'verdePalido', nome: 'Verde-pálido', cor: 0xa8d8b0 },
      { id: 'lilas', nome: 'Lilás', cor: 0xb8a8e0 },
    ],
  },
  {
    id: 'formatoDaCabeca',
    nome: 'Cabeça',
    opcoes: [
      { id: 'redonda', nome: 'Redonda' },
      { id: 'oval', nome: 'Oval' },
      { id: 'larga', nome: 'Larga' },
      { id: 'quadrada', nome: 'Quadrada' },
      { id: 'hexagonal', nome: 'Hexagonal' },
      { id: 'pontuda', nome: 'Queixo fino' },
      { id: 'pera', nome: 'Pera' },
      { id: 'cabecao', nome: 'Cabeção' },
    ],
  },
  {
    id: 'cabelo',
    nome: 'Cabelo',
    opcoes: [
      { id: 'careca', nome: 'Careca' },
      { id: 'curto', nome: 'Curto' },
      { id: 'tigela', nome: 'Tigela' },
      { id: 'franja', nome: 'Franja' },
      { id: 'topete', nome: 'Topete' },
      { id: 'espetado', nome: 'Espetado' },
      { id: 'moicano', nome: 'Moicano' },
      { id: 'rabo', nome: 'Rabo' },
      { id: 'coque', nome: 'Coque' },
      { id: 'chiquinhas', nome: 'Chiquinhas' },
      { id: 'longo', nome: 'Longo' },
    ],
  },
  {
    id: 'sobrancelha',
    nome: 'Sobrancelha',
    opcoes: [
      { id: 'finas', nome: 'Finas' },
      { id: 'grossas', nome: 'Grossas' },
      { id: 'bravas', nome: 'Bravas' },
      { id: 'tristes', nome: 'Tristes' },
      { id: 'arqueadas', nome: 'Arqueadas' },
      { id: 'curtas', nome: 'Curtas' },
      { id: 'cortada', nome: 'Cortada' },
      { id: 'monocelha', nome: 'Monocelha' },
    ],
  },
  {
    id: 'olhos',
    nome: 'Olhos',
    opcoes: [
      { id: 'pontinhos', nome: 'Pontinhos' },
      { id: 'losango', nome: 'Losango' },
      { id: 'grandes', nome: 'Grandes' },
      { id: 'amendoa', nome: 'Amêndoa' },
      { id: 'sonolentos', nome: 'Sonolentos' },
      { id: 'bravos', nome: 'Bravos' },
      { id: 'brilhantes', nome: 'Brilhantes' },
      { id: 'vazios', nome: 'Vazios' },
      { id: 'fechados', nome: 'Fechados' },
    ],
  },
  {
    id: 'nariz',
    nome: 'Nariz',
    opcoes: [
      { id: 'botao', nome: 'Botão' },
      { id: 'pontudo', nome: 'Pontudo' },
      { id: 'arrebitado', nome: 'Arrebitado' },
      { id: 'triangulo', nome: 'Triângulo' },
      { id: 'largo', nome: 'Largo' },
      { id: 'batata', nome: 'Batata' },
      { id: 'reto', nome: 'Reto' },
      { id: 'focinho', nome: 'Focinho' },
    ],
  },
  {
    id: 'boca',
    nome: 'Boca',
    opcoes: [
      { id: 'sorriso', nome: 'Sorriso' },
      { id: 'reta', nome: 'Reta' },
      { id: 'torto', nome: 'Torto' },
      { id: 'triste', nome: 'Triste' },
      { id: 'aberta', nome: 'Aberta' },
      { id: 'dentes', nome: 'Dentes' },
      { id: 'presas', nome: 'Presas' },
      { id: 'surpresa', nome: 'Surpresa' },
    ],
  },
];

// Aparência inicial: a primeira opção de cada categoria
export const APARENCIA_PADRAO = Object.fromEntries(
  CATEGORIAS_DE_APARENCIA.map((categoria) => [categoria.id, categoria.opcoes[0].id])
);

// Devolve uma aparência completa: o que faltar ou não existir mais vira o padrão.
// Protege contra saves antigos ou opções removidas no futuro.
export function completarAparencia(aparencia) {
  const aparenciaCompleta = { ...APARENCIA_PADRAO };
  if (!aparencia) return aparenciaCompleta;
  for (const categoria of CATEGORIAS_DE_APARENCIA) {
    const idEscolhido = aparencia[categoria.id];
    if (categoria.opcoes.some((opcao) => opcao.id === idEscolhido)) {
      aparenciaCompleta[categoria.id] = idEscolhido;
    }
  }
  return aparenciaCompleta;
}

export function obterCorDaPele(idDaCor) {
  const categoriaDaPele = CATEGORIAS_DE_APARENCIA[0];
  const opcao = categoriaDaPele.opcoes.find((opcaoDaPele) => opcaoDaPele.id === idDaCor);
  return (opcao || categoriaDaPele.opcoes[0]).cor;
}
