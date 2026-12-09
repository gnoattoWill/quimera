// Detalhes do relevo natural (versão 0.19.12, decisão do dono: dá para configurar o que é feito
// automaticamente). Cada detalhe é uma porcentagem (0% = nada, 100% = o normal, 200% = o dobro)
// e vale por mapa. Mexe no editor de mapa: ⋯ → "🌿 Detalhes do relevo". Vale na próxima vez que
// o mapa for montado (▶ Testar ou entrar na missão).
// Usado por relevoNatural.js (rocha, pontas, manchas do chão) e decoracaoDoRelevo.js (capim,
// pedras, cipós). Gravado no celular (localStorage), com número de versão.

const CHAVE_DO_ARMAZENAMENTO = 'quimera.detalhesDoRelevo';
const VERSAO_DOS_DETALHES = 1;

// Lista mostrada no editor, na ordem
export const DETALHES_DO_RELEVO = [
  { id: 'capim', nome: '🌾 Capim no chão' },
  { id: 'pedras', nome: '🪨 Pedras no pé dos paredões' },
  { id: 'cipos', nome: '🌿 Cipós nas paredes' },
  { id: 'rochaTorta', nome: '⛰ Rocha torta' },
  { id: 'beirada', nome: '🧗 Beirada saliente' },
  { id: 'pontas', nome: '🔻 Pontas embaixo das plataformas' },
  { id: 'terra', nome: '🟫 Manchas de terra' },
  { id: 'areia', nome: '🟨 Manchas de areia' },
];
export const PORCENTAGEM_MAXIMA = 200;

function lerTudo() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_DO_ARMAZENAMENTO));
    if (salvo && salvo.versao === VERSAO_DOS_DETALHES && salvo.mapas && typeof salvo.mapas === 'object') return salvo;
  } catch {
    // salvo estragado: começa de novo
  }
  return { versao: VERSAO_DOS_DETALHES, mapas: {} };
}

// Detalhes de um mapa: { capim: 1, pedras: 1, ... } (1 = 100%)
export function lerDetalhesDoRelevo(idDoMapa) {
  const salvos = lerTudo().mapas[idDoMapa] || {};
  const detalhes = {};
  for (const { id } of DETALHES_DO_RELEVO) {
    const valor = salvos[id];
    detalhes[id] = typeof valor === 'number' && Number.isFinite(valor) ? Math.min(PORCENTAGEM_MAXIMA / 100, Math.max(0, valor)) : 1;
  }
  return detalhes;
}

export function guardarDetalhesDoRelevo(idDoMapa, detalhes) {
  const tudo = lerTudo();
  tudo.mapas[idDoMapa] = { ...detalhes };
  localStorage.setItem(CHAVE_DO_ARMAZENAMENTO, JSON.stringify(tudo));
}

// Todos de volta a 100%
export function apagarDetalhesDoRelevo(idDoMapa) {
  const tudo = lerTudo();
  delete tudo.mapas[idDoMapa];
  localStorage.setItem(CHAVE_DO_ARMAZENAMENTO, JSON.stringify(tudo));
}
