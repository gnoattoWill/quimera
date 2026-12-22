// Conversa com os moradores (versão 1.0.41, etapa R8). Perto de um deles aparece o botão "Conversar";
// a caixa mostra uma fala por vez e o jogo espera enquanto ela está aberta.
// Desde a versão 1.0.43 (etapa R9) serve também para os bilhetes: a garrafa da praia só tem bilhete;
// o Pelicano e a macaquinha entregam os novos, e o Pelicano guarda os já lidos.
import { montarConversa, registrarConversa, jaConversou } from './moradores.js';
import { contarBilhetesNovos, lerEntregador, listarBilhetesLidos, listarBilhetesNovos } from './historia.js';

// abrirBilhetes(ids, comeco): mostra o papel (telaDeBilhetes.js)
// aoFalar(id): começou uma fala (som e a cabeça balançando); aoFechar()
export function criarTelaDeConversa({ aoFalar, aoFechar, abrirBilhetes, abrirDecoracao }) {
  const tela = document.getElementById('telaDeConversa');
  const botaoDeAbrir = document.getElementById('botaoConversar');
  const nome = document.getElementById('nomeDoMorador');
  const texto = document.getElementById('falaDoMorador');
  const botaoDeSeguir = document.getElementById('botaoSeguirConversa');
  const botaoDeReler = document.getElementById('botaoRelerBilhetes');
  const botaoDeDecorar = document.getElementById('botaoDecorar');
  let morador = null; // o que está perto
  let falas = [];
  let indice = 0;

  const temBilheteAqui = () => Boolean(morador) && lerEntregador() === morador.id && contarBilhetesNovos() > 0;

  function mostrarFala() {
    texto.textContent = falas[indice];
    botaoDeSeguir.textContent = indice === falas.length - 1 ? (temBilheteAqui() ? 'Ler bilhete' : 'Tchau!') : 'Continuar';
    botaoDeReler.hidden = !(indice === falas.length - 1 && morador.id === 'pelicano' && !temBilheteAqui() && listarBilhetesLidos().length > 0);
    botaoDeDecorar.hidden = morador.id !== 'lontra'; // a loja dos cocos dourados (versão 1.0.46)
    aoFalar(morador.id);
  }
  function fechar() {
    tela.hidden = true;
    botaoDeAbrir.hidden = true;
  }

  function comecar(quem, novasFalas) {
    morador = quem;
    falas = novasFalas;
    registrarConversa(morador.id);
    indice = 0;
    nome.textContent = morador.nome;
    botaoDeAbrir.hidden = true;
    tela.hidden = false;
    mostrarFala();
  }

  botaoDeAbrir.addEventListener('click', () => {
    if (!morador) return;
    // Quem já se conhece entrega direto
    if (temBilheteAqui() && (morador.id === 'garrafa' || jaConversou(morador.id))) {
      botaoDeAbrir.hidden = true;
      abrirBilhetes(listarBilhetesNovos());
      return;
    }
    comecar(morador, montarConversa(morador.id));
  });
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
  // Os já lidos, começando pelo mais novo
  botaoDeReler.addEventListener('click', () => {
    fechar();
    aoFechar();
    const lidos = listarBilhetesLidos();
    abrirBilhetes(lidos, lidos.length - 1);
  });

  botaoDeDecorar.addEventListener('click', () => {
    fechar();
    aoFechar();
    abrirDecoracao();
  });

  return {
    estaAberta: () => !tela.hidden,
    abrirCom: comecar, // sem botão: o Vovô Macaco vem falar (versão 1.0.45)
    // moradorPerto: null esconde o botão
    mostrarBotao(moradorPerto) {
      if (!tela.hidden) return; // conversando: quem fala não muda
      morador = moradorPerto;
      const texto = temBilheteAqui() ? 'Ler bilhete' : 'Conversar';
      if (botaoDeAbrir.textContent !== texto) botaoDeAbrir.textContent = texto;
      if (botaoDeAbrir.hidden === Boolean(morador)) botaoDeAbrir.hidden = !morador;
    },
    fechar,
  };
}
