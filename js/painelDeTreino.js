// Painel do treino de combos (versão 0.20.18, decisão do dono). Só aparece na arena de treino.
// - Histórico: os últimos gestos (TAP, HOLD, UP, DOWN) embaixo, no meio, como fichinhas.
// - Rotas: lista recolhível à esquerda. Recolhida, mostra só as rotas que batem com o que foi
//   feito até agora; aberta, mostra as 10. O passo atual acende; os feitos ficam marcados.
// - Reiniciar boneco: botão à direita.
// A árvore (arvoreDeCombos.js) roda aqui em paralelo ao combate de verdade: ela só lê os gestos
// para mostrar a rota; os golpes na tela ainda são os do combate.js (GDD 9.4.1).
import { criarMaquinaDeCombos, ARVORE_DE_COMBOS, ROTAS_DE_COMBOS, listarInputsDaRota } from './arvoreDeCombos.js';

const GESTOS_NO_HISTORICO = 6;
const TEMPO_DA_ROTA_COMPLETA = 1.2; // segundos que a rota terminada fica acesa
// Desenho de cada input (sem emoji: símbolos de texto, GDD 2)
const SIMBOLOS = { TAP: '•', HOLD: '◉', UP: '↑', DOWN: '↓' };
const NOMES_DAS_VARIANTES = { RAPIDO: 'cedo', AR: 'no ar', CHAO: 'no chão' };

function criarFicha(chave) {
  const [input, variante] = chave.split('_');
  const ficha = document.createElement('span');
  ficha.className = 'fichaDeGesto gesto' + input;
  ficha.textContent = SIMBOLOS[input];
  if (variante) ficha.title = NOMES_DAS_VARIANTES[variante];
  if (variante === 'RAPIDO') ficha.classList.add('cedo');
  return ficha;
}

// aoReiniciarBoneco(): a tela de missão para o boneco e zera o combo
export function criarPainelDeTreino({ aoReiniciarBoneco }) {
  const painel = document.getElementById('painelDeTreino');
  const historico = document.getElementById('historicoDeGestos');
  const lista = document.getElementById('listaDeRotas');
  const botaoDasRotas = document.getElementById('botaoDasRotas');
  const textoDoDano = document.getElementById('danoNoBoneco');

  // Uma linha por rota: nome e as fichas dos passos
  const linhas = ROTAS_DE_COMBOS.map((rota) => {
    const linha = document.createElement('div');
    linha.className = 'linhaDaRota';
    const nome = document.createElement('span');
    nome.className = 'nomeDaRota';
    nome.textContent = rota.nome;
    const passos = listarInputsDaRota(rota).map(criarFicha);
    linha.append(nome, ...passos);
    lista.append(linha);
    return { rota, linha, passos };
  });

  let estaAberto = false;
  let caminho = []; // nós feitos desde o último parado
  let rotaCompleta = null;
  let tempoDaRotaCompleta = 0;
  let danoTotal = 0;
  let precisaRedesenhar = true;

  const maquina = criarMaquinaDeCombos(ARVORE_DE_COMBOS, {
    aoEntrar(no) {
      // Continua a rota se o nó anterior leva até este; senão (veio do parado, ou o reset
      // por falta de transição começou rota nova) recomeça o caminho
      const anterior = ARVORE_DE_COMBOS[caminho[caminho.length - 1]];
      if (no.id === 'parado') caminho = [];
      else if (anterior && Object.values(anterior.transicoes).includes(no.id)) caminho.push(no.id);
      else caminho = [no.id];
      // Fim de uma rota: fica acesa um instante mesmo depois de voltar ao parado
      const terminada = linhas.find(({ rota }) => rota.nos.length === caminho.length && rota.nos.every((id, i) => id === caminho[i]));
      if (terminada) {
        rotaCompleta = terminada;
        tempoDaRotaCompleta = TEMPO_DA_ROTA_COMPLETA;
      }
      precisaRedesenhar = true;
    },
  });

  botaoDasRotas.addEventListener('click', () => {
    estaAberto = !estaAberto;
    botaoDasRotas.textContent = estaAberto ? 'Rotas −' : 'Rotas +';
    precisaRedesenhar = true;
  });
  document.getElementById('botaoReiniciarBoneco').addEventListener('click', () => {
    danoTotal = 0;
    textoDoDano.textContent = '0';
    maquina.no = ARVORE_DE_COMBOS.parado;
    maquina.buffer = null;
    caminho = [];
    rotaCompleta = null;
    precisaRedesenhar = true;
    aoReiniciarBoneco();
  });

  // Acende cada linha: passos feitos, passo atual; recolhida, esconde as que não batem
  function redesenhar() {
    precisaRedesenhar = false;
    for (const item of linhas) {
      const { rota, linha, passos } = item;
      const bate = caminho.length > 0 && caminho.length <= rota.nos.length && caminho.every((id, i) => id === rota.nos[i]);
      const estaCompleta = item === rotaCompleta;
      linha.classList.toggle('ativa', bate || estaCompleta);
      linha.classList.toggle('completa', estaCompleta);
      linha.hidden = !estaAberto && !bate && !estaCompleta;
      const feitos = estaCompleta ? rota.nos.length : bate ? caminho.length : 0;
      passos.forEach((ficha, i) => {
        ficha.classList.toggle('feito', i < feitos - 1 || (estaCompleta && i < feitos));
        ficha.classList.toggle('atual', !estaCompleta && i === feitos - 1);
      });
    }
  }

  return {
    mostrar(deveMostrar) {
      painel.hidden = !deveMostrar;
      historico.replaceChildren();
      danoTotal = 0;
      textoDoDano.textContent = '0';
      caminho = [];
      rotaCompleta = null;
      maquina.no = ARVORE_DE_COMBOS.parado;
      maquina.buffer = null;
      precisaRedesenhar = true;
    },
    estaVisivel: () => !painel.hidden,
    // Um gesto feito na missão: entra no histórico e na árvore
    registrarGesto(input) {
      if (painel.hidden) return;
      historico.append(criarFicha(input));
      while (historico.children.length > GESTOS_NO_HISTORICO) historico.firstChild.remove();
      maquina.receber(input);
    },
    somarDano(dano) {
      if (painel.hidden) return;
      danoTotal += dano;
      textoDoDano.textContent = String(Math.round(danoTotal));
    },
    atualizar(segundos, estaNoAr) {
      if (painel.hidden) return;
      maquina.atualizar(segundos, { noAr: estaNoAr });
      if (rotaCompleta) {
        tempoDaRotaCompleta -= segundos;
        if (tempoDaRotaCompleta <= 0) {
          rotaCompleta = null;
          precisaRedesenhar = true;
        }
      }
      if (precisaRedesenhar) redesenhar();
    },
  };
}
