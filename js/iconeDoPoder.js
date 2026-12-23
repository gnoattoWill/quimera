// O ícone do poder do bicho vestido (versão 1.0.72): um botão redondo desenhado, em cima da barra de vida, à
// esquerda. O anel em volta mostra a carga: no caranguejo enche em 20 s; na água-viva, a cada golpe. Não é de tocar.
// Versão 1.0.73: "x2" e borda dourada no bicho raro; com uma dupla, o bicho da mão aparece num círculo menor.
import { lerPoder, temPoderDobrado, estaRecarregando, medirCargaDoPoder, GOLPES_PARA_O_RAIO } from './poderesDasRoupas.js';

const PASSOS_DO_ANEL = 40; // o anel só mexe na página quando muda de passo
const TRACO = 'stroke="#140a04" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const olhinhos = (x, y, afastados = 8) => [-1, 1].map((lado) => `<circle cx="${x + lado * afastados}" cy="${y}" r="3.6" fill="#140a04"/><circle cx="${x + lado * afastados + 1.2}" cy="${y - 1.3}" r="1.3" fill="#fff"/>`).join('')
  + `<path d="M${x - 4} ${y + 4} q4 4 8 0" fill="none" stroke="#140a04" stroke-width="2" stroke-linecap="round"/>`;
// Desenhos em 64 x 64: o bicho e, embaixo, o sinal do poder
export const DESENHOS_DOS_PODERES = {
  peixe: { cor: '#bfe6ff', desenho: `<path d="M46 26 L60 14 L60 40 Z" fill="#ffb52a" ${TRACO}/><ellipse cx="30" cy="27" rx="21" ry="16" fill="#2f9be0" ${TRACO}/>${olhinhos(24, 25)}<path d="M20 48 l7 6 -7 6 M32 48 l7 6 -7 6" fill="none" stroke="#e8641e" stroke-width="5" stroke-linejoin="round"/>` },
  caranguejo: { cor: '#ffe0c4', desenho: `<path d="M14 26 q-10 -4 -7 -17 q4 6 8 3 q4 6 3 14 Z M50 26 q10 -4 7 -17 q-4 6 -8 3 q-4 6 -3 14 Z" fill="#ff4a2e" ${TRACO}/><ellipse cx="32" cy="29" rx="19" ry="13" fill="#ff6a3c" ${TRACO}/>${olhinhos(32, 27)}<path d="M32 44 l10 4 q0 10 -10 14 q-10 -4 -10 -14 Z" fill="#5bb8ff" ${TRACO}/>` },
  polvo: { cor: '#ffd9ea', desenho: `<path d="M14 26 q0 -20 18 -20 q18 0 18 20 l4 14 q-7 4 -9 -4 q-3 8 -8 3 q-5 6 -10 0 q-5 5 -8 -3 q-2 8 -9 4 Z" fill="#f2609e" ${TRACO}/>${olhinhos(32, 22)}<path d="M14 54 h34 m-8 -7 l9 7 -9 7" fill="none" stroke="#8a2a6a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>` },
  aguaViva: { cor: '#e9dcff', desenho: `<path d="M18 32 v14 M27 34 v12 M46 32 v14" fill="none" stroke="#ff9ad0" stroke-width="5" stroke-linecap="round"/><path d="M10 32 q0 -25 22 -25 q22 0 22 25 q-6 5 -11 0 q-6 5 -11 0 q-6 5 -11 0 q-6 5 -11 0 Z" fill="#c9a4ff" ${TRACO}/>${olhinhos(32, 22)}<path d="M40 38 l-9 12 h7 l-4 12 13 -15 h-8 l5 -9 Z" fill="#ffe14a" ${TRACO}/>` },
  arraia: { cor: '#d3f3f8', desenho: `<path d="M32 36 q2 12 14 14" fill="none" stroke="#140a04" stroke-width="7" stroke-linecap="round"/><path d="M32 36 q2 12 14 14" fill="none" stroke="#4fb3c8" stroke-width="3" stroke-linecap="round"/><path d="M32 6 Q42 12 60 27 Q42 33 32 40 Q22 33 4 27 Q22 12 32 6 Z" fill="#4fb3c8" ${TRACO}/>${olhinhos(32, 22)}<path d="M6 48 h16 M10 56 h18 M34 60 h16" fill="none" stroke="#2a7f96" stroke-width="4" stroke-linecap="round"/>` },
};

const DESENHOS = DESENHOS_DOS_PODERES;

export function criarIconeDoPoder() {
  const icone = document.getElementById('iconeDoPoder');
  const desenho = document.getElementById('desenhoDoPoder');
  const dobro = document.getElementById('dobroDoPoder');
  const parceiro = document.getElementById('parceiroDaDupla');
  let poderNaTela = null; // o tipo, ou o tipo + '2'
  let parceiroNaTela = null;
  let passoNaTela = -1;
  let estavaRecarregando = false;
  return {
    // dupla: a que está formada, ou null (duplas.js)
    atualizar(combate, podeAparecer, dupla = null) {
      const poder = podeAparecer ? lerPoder(combate) : null;
      const ehDobrado = temPoderDobrado(combate);
      const idNaTela = poder && ehDobrado ? poder + '2' : poder;
      const doisBichos = poder && dupla ? combate.mobPego?.mob.idDoTipo ?? null : null;
      if (doisBichos !== parceiroNaTela) {
        parceiroNaTela = doisBichos;
        parceiro.hidden = !doisBichos;
        // Só o bicho, sem o sinal do poder embaixo
        if (doisBichos) parceiro.innerHTML = `<svg viewBox="2 2 60 42">${DESENHOS[doisBichos].desenho}</svg>`;
      }
      if (idNaTela !== poderNaTela) {
        poderNaTela = idNaTela;
        dobro.hidden = !ehDobrado;
        icone.classList.toggle('dourado', ehDobrado);
        passoNaTela = -1;
        icone.hidden = !poder || !DESENHOS[poder];
        if (icone.hidden) return;
        desenho.innerHTML = `<svg viewBox="0 0 64 64">${DESENHOS[poder].desenho}</svg>`;
        icone.style.setProperty('--corDoPoder', DESENHOS[poder].cor);
        // O anel da água-viva tem um risco por golpe
        icone.style.setProperty('--riscos', poder === 'aguaViva' ? 360 / GOLPES_PARA_O_RAIO + 'deg' : poder === 'caranguejo' && ehDobrado ? '180deg' : '360deg');
      }
      if (icone.hidden) return;
      const recarregando = estaRecarregando(combate);
      if (recarregando !== estavaRecarregando) {
        estavaRecarregando = recarregando;
        icone.classList.toggle('esperando', recarregando);
      }
      const passo = Math.floor(medirCargaDoPoder(combate) * PASSOS_DO_ANEL);
      if (passo === passoNaTela) return;
      passoNaTela = passo;
      icone.style.setProperty('--carga', (passo / PASSOS_DO_ANEL) * 360 + 'deg');
    },
  };
}
