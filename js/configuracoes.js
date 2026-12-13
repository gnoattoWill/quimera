// Configurações do jogo (versão 0.20.32, decisão do dono): por enquanto só a qualidade gráfica.
// Valem para o aparelho, não para o tanque: ficam numa chave própria do localStorage, fora do save.
// Qualidade gráfica = quantos pixels o jogo desenha por pixel de tela (menos pixels = mais leve).
const CHAVE_DAS_CONFIGURACOES = 'quimera.configuracoes';
export const QUALIDADES_GRAFICAS = [
  { id: 'baixa', nome: 'Baixa', densidadeDePixels: 1 },
  { id: 'media', nome: 'Média', densidadeDePixels: 1.5 },
  { id: 'alta', nome: 'Alta', densidadeDePixels: 2 },
];
const CONFIGURACOES_PADRAO = { qualidadeGrafica: 'alta' };

let renderizadorDoJogo = null;
let configuracoes = lerConfiguracoes();

function lerConfiguracoes() {
  try {
    return { ...CONFIGURACOES_PADRAO, ...JSON.parse(localStorage.getItem(CHAVE_DAS_CONFIGURACOES) || '{}') };
  } catch {
    return { ...CONFIGURACOES_PADRAO };
  }
}

export function obterQualidadeGrafica() {
  return configuracoes.qualidadeGrafica;
}

// Começo do jogo (principal.js): guarda o renderizador e aplica a qualidade gravada
export function ligarConfiguracoes(renderizador) {
  renderizadorDoJogo = renderizador;
  aplicarQualidadeGrafica();
}

export function definirQualidadeGrafica(idDaQualidade) {
  if (!QUALIDADES_GRAFICAS.some((qualidade) => qualidade.id === idDaQualidade)) return;
  configuracoes.qualidadeGrafica = idDaQualidade;
  localStorage.setItem(CHAVE_DAS_CONFIGURACOES, JSON.stringify(configuracoes));
  aplicarQualidadeGrafica();
}

function aplicarQualidadeGrafica() {
  if (!renderizadorDoJogo) return;
  const qualidade = QUALIDADES_GRAFICAS.find((cada) => cada.id === configuracoes.qualidadeGrafica) || QUALIDADES_GRAFICAS[2];
  renderizadorDoJogo.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualidade.densidadeDePixels));
  renderizadorDoJogo.setSize(window.innerWidth, window.innerHeight, false); // refaz o desenho no tamanho novo
}
