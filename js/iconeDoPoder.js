// O ícone do poder do bicho vestido (versão 1.0.72): um círculo desenhado, em cima da barra de vida, à esquerda.
// Não é de tocar.
import { lerPoder } from './poderesDasRoupas.js';

const TRACO = 'stroke="#140a04" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const olhinhos = (x, y, afastados = 8) => [-1, 1].map((lado) => `<circle cx="${x + lado * afastados}" cy="${y}" r="3.6" fill="#140a04"/><circle cx="${x + lado * afastados + 1.2}" cy="${y - 1.3}" r="1.3" fill="#fff"/>`).join('')
  + `<path d="M${x - 4} ${y + 4} q4 4 8 0" fill="none" stroke="#140a04" stroke-width="2" stroke-linecap="round"/>`;
// Desenhos em 64 x 64: o bicho e, embaixo, o sinal do poder
const DESENHOS = {
  peixe: { cor: '#bfe6ff', desenho: `<path d="M46 26 L60 14 L60 40 Z" fill="#ffb52a" ${TRACO}/><ellipse cx="30" cy="27" rx="21" ry="16" fill="#2f9be0" ${TRACO}/>${olhinhos(24, 25)}<path d="M20 48 l7 6 -7 6 M32 48 l7 6 -7 6" fill="none" stroke="#e8641e" stroke-width="5" stroke-linejoin="round"/>` },
};

export function criarIconeDoPoder() {
  const icone = document.getElementById('iconeDoPoder');
  const desenho = document.getElementById('desenhoDoPoder');
  let poderNaTela = null;
  return {
    atualizar(combate, podeAparecer) {
      const poder = podeAparecer ? lerPoder(combate) : null;
      if (poder === poderNaTela) return;
      poderNaTela = poder;
      icone.hidden = !poder;
      if (!poder) return;
      desenho.innerHTML = `<svg viewBox="0 0 64 64">${DESENHOS[poder].desenho}</svg>`;
      icone.style.setProperty('--corDoPoder', DESENHOS[poder].cor);
    },
  };
}
