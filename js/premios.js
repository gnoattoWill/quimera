// Os prêmios das ilhas (versão 1.1.5, pedido do dono: "o jogador tem que escolher entre ganhar mais vida, moedas,
// conchas ou outras opções que aparecem logo quando vai escolher a ilha").
// Cada passagem que sobe leva um prêmio, escrito na placa (placaDaEscolha.js); ele ganha ao VENCER a ilha que
// escolheu (telaDeMissao.js). Na ilha do chefe o prêmio é maior. Moedas e conchas ficam no save (carteira.js);
// o resto vale só até o fim da partida (combate).
import { escreverQuantia, lerSaldo, mudarSaldo } from './carteira.js';

// ===== Valores para ajustar testando =====
// [na ilha de onda, na ilha de chefe]
const DINHEIRO = [5, 10];
const VIDA_A_MAIS = [12, 24]; // pontos da barra (começa com 60)
const FORCA_A_MAIS = [15, 30]; // por cento
// ========================================

export const PREMIO_DA_PRIMEIRA_ILHA = 'moedas'; // de casa sai um caminho só: não há escolha
export const PREMIO_DO_CHEFE = 'tesouro'; // idem: moedas e conchas (de todos desde a versão 1.1.29; era só do Kraken)

const escolherValor = (valores, ehDoChefe) => valores[ehDoChefe ? 1 : 0];
const ganharDinheiro = (qual) => (combate, ehDoChefe) => {
  mudarSaldo(qual, escolherValor(DINHEIRO, ehDoChefe));
  return 'Agora você tem ' + lerSaldo(qual);
};

// escrever: o que vai na placa e no aviso. dar: faz valer e devolve a explicação do aviso.
// podeSair: sem ela, sempre
const PREMIOS = {
  moedas: { escrever: (ehDoChefe) => '+' + escreverQuantia('moedas', escolherValor(DINHEIRO, ehDoChefe)), dar: ganharDinheiro('moedas') },
  conchas: { escrever: (ehDoChefe) => '+' + escreverQuantia('conchas', escolherValor(DINHEIRO, ehDoChefe)), dar: ganharDinheiro('conchas') },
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
  tesouro: {
    escrever: () => 'Tesouro do chefe',
    dar() {
      for (const qual of ['moedas', 'conchas']) mudarSaldo(qual, DINHEIRO[1]);
      return '+' + escreverQuantia('moedas', DINHEIRO[1]) + ' e +' + escreverQuantia('conchas', DINHEIRO[1]);
    },
    podeSair: () => false, // só nos chefes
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
