// Aviso temporário de teste: mostra na tela o nome do gesto reconhecido.
// Será removido quando os gestos tiverem ações de verdade (itens, ataque, esquiva).

let elementoDoAviso;

export function iniciarAvisoDeGesto() {
  elementoDoAviso = document.getElementById('avisoDeGesto');
}

export function mostrarAvisoDeGesto(texto) {
  elementoDoAviso.textContent = texto;
  // Reinicia a animação de sumir, mesmo se o aviso anterior ainda estiver na tela
  elementoDoAviso.classList.remove('aparecendo');
  void elementoDoAviso.offsetWidth; // força o navegador a perceber a remoção
  elementoDoAviso.classList.add('aparecendo');
}
