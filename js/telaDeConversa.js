// Conversa com os moradores (versão 1.0.41, etapa R8). Perto de um deles aparece o botão "Conversar";
// a caixa mostra uma fala por vez e o jogo espera enquanto ela está aberta.
// Desde a versão 1.0.43 (etapa R9) serve também para os bilhetes: a garrafa da praia só tem bilhete;
// a macaquinha entrega os novos depois do final. As duas deixam reler os já lidos (versão 1.1.30).
import { montarConversa, registrarConversa, jaConversou } from './moradores.js';
import { contarBilhetesNovos, lerEntregador, listarBilhetesLidos, listarBilhetesNovos } from './historia.js';

// abrirBilhetes(ids, comeco): mostra o papel (telaDeBilhetes.js)
// aoFalar(id): começou uma fala (som e a cabeça balançando); aoFechar()
export function criarTelaDeConversa({ aoFalar, aoFechar, abrirBilhetes }) {
  const tela = document.getElementById('telaDeConversa');
  const nome = document.getElementById('nomeDoMorador');
  const texto = document.getElementById('falaDoMorador');
  const botaoDeSeguir = document.getElementById('botaoSeguirConversa');
  const botaoDeReler = document.getElementById('botaoRelerBilhetes');
  let morador = null; // com quem se fala
  let falas = [];
  let indice = 0;

  const temBilheteAqui = () => Boolean(morador) && lerEntregador() === morador.id && contarBilhetesNovos() > 0;

  // Os já lidos, começando pelo mais novo
  function relerBilhetes() {
    const lidos = listarBilhetesLidos();
    abrirBilhetes(lidos, lidos.length - 1);
  }
  function mostrarFala() {
    texto.textContent = falas[indice];
    botaoDeSeguir.textContent = indice === falas.length - 1 ? (temBilheteAqui() ? 'Ler bilhete' : 'Tchau!') : 'Continuar';
    botaoDeReler.hidden = !(indice === falas.length - 1 && morador.id === 'macaquinha' && !temBilheteAqui() && listarBilhetesLidos().length > 0);
    aoFalar(morador.id);
  }
  function fechar() {
    tela.hidden = true;
  }

  function comecar(quem, novasFalas) {
    morador = quem;
    falas = novasFalas;
    registrarConversa(morador.id);
    indice = 0;
    nome.textContent = morador.nome;
    tela.hidden = false;
    mostrarFala();
  }

  botaoDeSeguir.addEventListener('click', () => {
    indice += 1;
    if (indice < falas.length) {
      mostrarFala();
      return;
    }
    const entregaAgora = temBilheteAqui();
    fechar();
    aoFechar();
    if (entregaAgora) abrirBilhetes(listarBilhetesNovos());
  });
  botaoDeReler.addEventListener('click', () => {
    fechar();
    aoFechar();
    relerBilhetes();
  });

  return {
    estaAberta: () => !tela.hidden,
    abrir(quem) {
      morador = quem;
      // Quem já se conhece entrega o bilhete direto
      if (temBilheteAqui() && (quem.id === 'garrafa' || jaConversou(quem.id))) abrirBilhetes(listarBilhetesNovos());
      else if (quem.id === 'garrafa') relerBilhetes();
      else comecar(quem, montarConversa(quem.id));
    },
    fechar,
  };
}
