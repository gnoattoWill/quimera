// Tela preta que cobre o jogo (usada no desmaio): escurece aos poucos com um texto no meio
// e depois clareia. Fica fora das telas porque atravessa a troca da missão para o HUB.

const telaPreta = document.getElementById('telaPreta');
const textoDaTelaPreta = document.getElementById('textoDaTelaPreta');

export function escurecerTela(texto) {
  textoDaTelaPreta.textContent = texto;
  telaPreta.classList.add('escura');
}

export function clarearTela() {
  telaPreta.classList.remove('escura');
}
