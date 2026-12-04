// Aparência do personagem guardada no save (GDD 4).
// O personagem agora vem pronto do arquivo modelos/personagem.fbx: a criação de personagem é só
// o nome, e não há categorias para escolher. A aparência continua no save (vazia por enquanto)
// para os saves antigos carregarem e para o caso de voltar a ter escolhas no futuro.

export const CATEGORIAS_DE_APARENCIA = [];

export const APARENCIA_PADRAO = {};

// Cópia independente (mexer na cópia não muda a original)
export function clonarAparencia(aparencia) {
  return JSON.parse(JSON.stringify(aparencia));
}

// Devolve uma aparência completa: só as categorias que existem, com opções que existem.
// Escolhas de saves antigos (cabelo, olhos...) são descartadas.
export function completarAparencia(aparencia) {
  const aparenciaCompleta = clonarAparencia(APARENCIA_PADRAO);
  if (!aparencia) return aparenciaCompleta;
  for (const categoria of CATEGORIAS_DE_APARENCIA) {
    const idEscolhido = aparencia[categoria.id];
    if (categoria.opcoes.some((opcao) => opcao.id === idEscolhido)) aparenciaCompleta[categoria.id] = idEscolhido;
  }
  return aparenciaCompleta;
}
