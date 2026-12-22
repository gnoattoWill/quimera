// Tempo de cada trecho da partida (versão 1.0.28, etapa R1; ROGUELITE.md seção 2: "o jogo guarda
// o tempo de cada trecho para ajustar com números reais"). A tela de missão diz quando cada
// trecho começa (onda, chefe, travessia...) e soma os segundos de cada quadro; no fim da partida
// (ganhando ou perdendo) a lista aparece na tela.
// Uma lista fixa de trechos é reaproveitada (nada é criado a cada quadro).

const MAXIMO_DE_TRECHOS = 40;

export function criarRegistroDeTempo() {
  const trechos = [];
  for (let i = 0; i < MAXIMO_DE_TRECHOS; i++) trechos.push({ nome: '', segundos: 0 });
  return { trechos, quantidade: 0, atual: null };
}

// Partida nova: lista vazia
export function zerarRegistro(registro) {
  registro.quantidade = 0;
  registro.atual = null;
}

// Começa um trecho novo (o anterior termina aqui). Com a lista cheia, o último continua contando.
export function comecarTrecho(registro, nome) {
  if (registro.atual?.nome === nome) return;
  if (registro.quantidade >= MAXIMO_DE_TRECHOS) return;
  const trecho = registro.trechos[registro.quantidade];
  trecho.nome = nome;
  trecho.segundos = 0;
  registro.quantidade += 1;
  registro.atual = trecho;
}

// Para de contar (fim da partida)
export function pararRegistro(registro) {
  registro.atual = null;
}

// A cada quadro de jogo
export function contarTempoDoTrecho(registro, segundos) {
  if (registro.atual) registro.atual.segundos += segundos;
}

// "m:ss"
export function escreverTempoCurto(segundos) {
  const total = Math.round(segundos);
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}

// Escreve a lista (um item por trecho) dentro do elemento dado
export function mostrarRegistro(registro, elemento) {
  elemento.replaceChildren();
  for (let i = 0; i < registro.quantidade; i++) {
    const trecho = registro.trechos[i];
    const linha = document.createElement('li');
    const nome = document.createElement('span');
    nome.textContent = trecho.nome;
    const tempo = document.createElement('span');
    tempo.textContent = escreverTempoCurto(trecho.segundos);
    linha.append(nome, tempo);
    elemento.appendChild(linha);
  }
  elemento.hidden = registro.quantidade === 0;
}
