// Painel do desenvolvedor: botão 🛠 (embaixo do FPS) que abre a lista de efeitos visuais
// para ligar e desligar com o jogo rodando (configuracoesVisuais.js). Só aparece com
// MODO_DE_DESENVOLVEDOR = true.
import {
  MODO_DE_DESENVOLVEDOR, DESCRICOES_DAS_CONFIGURACOES, configuracoesVisuais, mudarConfiguracaoVisual,
} from './configuracoesVisuais.js';

export function iniciarPainelDoDesenvolvedor() {
  if (!MODO_DE_DESENVOLVEDOR) return;

  const botaoDoPainel = document.createElement('button');
  botaoDoPainel.type = 'button';
  botaoDoPainel.id = 'botaoDoDesenvolvedor';
  botaoDoPainel.textContent = '🛠';
  botaoDoPainel.setAttribute('aria-label', 'Configurações de desenvolvedor');

  const painel = document.createElement('div');
  painel.id = 'painelDoDesenvolvedor';
  painel.hidden = true;
  const titulo = document.createElement('div');
  titulo.className = 'tituloDoPainelDoDesenvolvedor';
  titulo.textContent = '🛠 Efeitos visuais (desenvolvedor)';
  painel.append(titulo);

  // Um botão por efeito: tocar liga ou desliga
  const botoesDosEfeitos = DESCRICOES_DAS_CONFIGURACOES.map(([nome, rotulo, explicacao]) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'interruptorDoDesenvolvedor';
    botao.innerHTML = '<span class="marcaDoInterruptor"></span><span class="textoDoInterruptor"><b></b><small></small></span>';
    botao.querySelector('b').textContent = rotulo;
    botao.querySelector('small').textContent = explicacao;
    botao.addEventListener('click', () => {
      mudarConfiguracaoVisual(nome, !configuracoesVisuais[nome]);
      mostrarEstado();
    });
    painel.append(botao);
    return [nome, botao];
  });

  const botaoFechar = document.createElement('button');
  botaoFechar.type = 'button';
  botaoFechar.className = 'fecharPainelDoDesenvolvedor';
  botaoFechar.textContent = 'Fechar';
  botaoFechar.addEventListener('click', () => { painel.hidden = true; });
  painel.append(botaoFechar);

  function mostrarEstado() {
    for (const [nome, botao] of botoesDosEfeitos) {
      const estaLigado = configuracoesVisuais[nome];
      botao.classList.toggle('ligado', estaLigado);
      botao.querySelector('.marcaDoInterruptor').textContent = estaLigado ? 'LIGADO' : 'desligado';
    }
  }

  botaoDoPainel.addEventListener('click', () => {
    mostrarEstado();
    painel.hidden = !painel.hidden;
  });
  document.body.append(botaoDoPainel, painel);
}
