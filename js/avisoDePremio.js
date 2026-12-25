// A plaquinha que desce do alto quando ele ganha o prêmio da ilha (premios.js) ou cumpre uma conquista
// (marcos.js). Some sozinha e não pega toques.
import { trocarIcone } from './iconesDosPremios.js';

const TEMPO_DO_AVISO = 3.4; // segundos

// { mostrar({ icone, titulo, motivo }), passarTempo(segundos), mostrarProximo(), esconder() }: um aviso por vez
export function criarAvisoDePremio(aoAparecer) {
  const aviso = document.getElementById('avisoDePremio');
  const desenho = aviso.querySelector('i');
  const titulo = aviso.querySelector('strong');
  const motivo = aviso.querySelector('small');
  const fila = [];
  let tempo = 0;

  return {
    mostrar(novo) {
      fila.push(novo);
    },
    // Todo quadro, até nas cenas e com telas abertas: o aviso some na hora certa
    passarTempo(segundos) {
      if (tempo <= 0) return;
      tempo -= segundos;
      if (tempo <= 0) aviso.hidden = true;
    },
    // Só quando nada importante está na tela
    mostrarProximo() {
      if (tempo > 0 || fila.length === 0) return;
      const proximo = fila.shift();
      trocarIcone(desenho, proximo.icone);
      titulo.textContent = proximo.titulo;
      motivo.textContent = proximo.motivo;
      aviso.hidden = false;
      tempo = TEMPO_DO_AVISO;
      aoAparecer();
    },
    // Fim da partida: o que ainda está na fila aparece na próxima
    esconder() {
      aviso.hidden = true;
      tempo = 0;
    },
  };
}
