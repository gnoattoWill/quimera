// Os prêmios das ilhas (versão 1.1.5, pedido do dono: "o jogador tem que escolher entre ganhar mais vida, moedas
// (...) ou outras opções que aparecem logo quando vai escolher a ilha").
// Cada passagem que sobe leva um prêmio, escrito na placa (placaDaEscolha.js); ele ganha ao VENCER a ilha que
// escolheu (telaDeMissao.js). Na ilha do chefe o prêmio é maior. As moedas ficam no save (carteira.js); o
// resto vale só até o fim da partida (combate).
import { lerMoedas, mudarMoedas } from './carteira.js';

// ===== Valores para ajustar testando =====
// [na ilha de onda, na ilha de chefe]
const MOEDAS = [5, 10];
const VIDA_A_MAIS = [12, 24]; // pontos da barra (começa com 60)
const FORCA_A_MAIS = [15, 30]; // por cento
// ========================================

export const PREMIO_SEM_ESCOLHA = 'moedas'; // do hub e para o chefe vai um caminho só

const escolherValor = (valores, ehDoChefe) => valores[ehDoChefe ? 1 : 0];

// escrever: o que vai na placa e no aviso. dar: faz valer e devolve a explicação do aviso.
// podeSair: sem ela, sempre
const PREMIOS = {
  moedas: {
    escrever: (ehDoChefe) => '+' + escolherValor(MOEDAS, ehDoChefe) + ' moedas',
    dar(combate, ehDoChefe) {
      mudarMoedas(escolherValor(MOEDAS, ehDoChefe));
      return 'Agora você tem ' + lerMoedas();
    },
  },
  vida: {
    escrever: (ehDoChefe) => '+' + escolherValor(VIDA_A_MAIS, ehDoChefe) + ' de vida',
    dar(combate, ehDoChefe) {
      combate.vidaMaxima += escolherValor(VIDA_A_MAIS, ehDoChefe);
      combate.vida += escolherValor(VIDA_A_MAIS, ehDoChefe);
      return 'Vale até o fim da partida';
    },
  },
  forca: {
    escrever: (ehDoChefe) => 'Golpe +' + escolherValor(FORCA_A_MAIS, ehDoChefe) + '%',
    dar(combate, ehDoChefe) {
      combate.forcaDoGolpe += escolherValor(FORCA_A_MAIS, ehDoChefe) / 100;
      return 'Vale até o fim da partida';
    },
  },
  cura: {
    escrever: () => 'Cura',
    dar(combate) {
      combate.vida = combate.vidaMaxima;
      return 'Vida cheia de novo';
    },
  },
  bolha: {
    escrever: () => 'Bolha',
    dar(combate) {
      combate.temBolha = true;
      return 'Segura o próximo golpe';
    },
    podeSair: (combate) => !combate.temBolha,
  },
};

export const escreverPremio = (id, ehDoChefe) => PREMIOS[id].escrever(ehDoChefe);

// Dois prêmios diferentes, um para cada passagem
export function sortearPremios(combate) {
  const podem = Object.keys(PREMIOS).filter((id) => PREMIOS[id].podeSair?.(combate) ?? true);
  const [primeiro] = podem.splice(Math.floor(Math.random() * podem.length), 1);
  return [primeiro, podem[Math.floor(Math.random() * podem.length)]];
}

// Venceu a ilha: devolve o que o aviso mostra (avisoDePremio.js)
export function ganharPremio(id, ehDoChefe, combate) {
  return { icone: id, titulo: escreverPremio(id, ehDoChefe) + '!', motivo: PREMIOS[id].dar(combate, ehDoChefe) };
}

// Partida nova: nada do que valia na outra
export function perderPremios(combate) {
  combate.temBolha = false;
  combate.forcaDoGolpe = 1;
}
