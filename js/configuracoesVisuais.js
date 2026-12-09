// Configurações de desenvolvedor dos efeitos visuais (botão 🛠, painelDoDesenvolvedor.js).
// Cada efeito pode ser ligado e desligado com o jogo rodando, para comparar visual e FPS.
// As escolhas ficam guardadas no celular (localStorage), separadas dos saves.

// LEMBRETE: deixar false antes de publicar na loja (some o botão 🛠 e valem os padrões).
export const MODO_DE_DESENVOLVEDOR = true;

const CHAVE_DAS_CONFIGURACOES = 'quimera.desenvolvedor';

// Padrões (decisão do dono): tudo ligado, menos o MatCap
const CONFIGURACOES_PADRAO = {
  contornoNoShader: true, // contorno "inflado" pela placa de vídeo (sem cópia da peça na memória)
  contornoColorido: true, // jogador escondido: só a borda dele, na cor de cada parte
  tresTons: true, // sombreado com 3 tons (senão, 2)
  sombraColorida: true, // lado escuro puxa para roxo-azulado
  luzDeBorda: true, // faixa clara nas beiradas dos modelos
  matcap: false, // a cor vem de uma "bolinha pintada" (sem a luz da cena)
};

// Nome e explicação curta de cada uma, na ordem do painel
export const DESCRICOES_DAS_CONFIGURACOES = [
  ['contornoNoShader', 'Contorno no shader', 'Desligado: contorno antigo (cópia de cada peça)'],
  ['contornoColorido', 'Contorno colorido', 'Borda do jogador quando algo fica na frente'],
  ['tresTons', 'Sombreado de 3 tons', 'Desligado: 2 tons'],
  ['sombraColorida', 'Sombra colorida', 'Lado escuro roxo-azulado'],
  ['luzDeBorda', 'Luz de borda', 'Faixa clara nas beiradas'],
  ['matcap', 'MatCap', 'Cor vem da bolinha pintada, sem a luz da cena'],
];

export const configuracoesVisuais = { ...CONFIGURACOES_PADRAO, ...lerConfiguracoesGuardadas() };
const funcoesAvisadas = [];

function lerConfiguracoesGuardadas() {
  if (!MODO_DE_DESENVOLVEDOR) return {};
  try {
    const guardadas = JSON.parse(localStorage.getItem(CHAVE_DAS_CONFIGURACOES) || '{}');
    const validas = {};
    for (const nome of Object.keys(CONFIGURACOES_PADRAO)) {
      if (typeof guardadas[nome] === 'boolean') validas[nome] = guardadas[nome];
    }
    return validas;
  } catch {
    return {};
  }
}

// Avisa a função sempre que uma configuração mudar: funcao(nome, valor)
export function aoMudarConfiguracaoVisual(funcao) {
  funcoesAvisadas.push(funcao);
}

export function mudarConfiguracaoVisual(nome, valor) {
  if (!(nome in CONFIGURACOES_PADRAO) || configuracoesVisuais[nome] === valor) return;
  configuracoesVisuais[nome] = valor;
  try {
    localStorage.setItem(CHAVE_DAS_CONFIGURACOES, JSON.stringify(configuracoesVisuais));
  } catch {
    // sem espaço no celular: vale só até fechar o jogo
  }
  for (const funcao of funcoesAvisadas) funcao(nome, valor);
}
