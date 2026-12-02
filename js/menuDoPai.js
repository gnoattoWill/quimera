// Menu do Pai (GDD 7): lista de opções à direita e balão de fala no topo.
// - Abrir: o Pai cumprimenta no balão.
// - Opções que ainda não existem (etapas 13, 15 e 16): o Pai avisa que está construindo.
// - Conversar: a lista some e o Pai dá uma dica do jogo (uma diferente a cada vez).
// - Sair: fecha o menu.
// O texto do balão aparece letra por letra; enquanto aparece, o Pai "fala" (boca e gestos).

const LETRAS_POR_SEGUNDO = 38;
const TEMPO_DO_AVISO_NA_TELA = 2.5; // segundos depois de terminar de escrever o "em breve"

const SAUDACOES = [
  'Oi, filho! O que vamos fazer hoje?',
  'Meu garoto! Precisa de alguma coisa do seu velho pai?',
  'Ah, você! Chegou na hora certa. O que manda?',
];

// Dicas da conversa (GDD 14: por enquanto o Pai dá dicas, com carinho)
const DICAS = [
  'Arraste o dedo em qualquer lugar da tela para andar. Seu velho pai pensou em tudo!',
  'Junte ou afaste dois dedos na tela para ver o laboratório de perto ou de longe.',
  'Nas missões, toque com dois dedos para entrar no modo de ataque. Toque de novo para sair.',
  'No modo de ataque, deslize o dedo para esquivar. Mas cuidado: a esquiva não te deixa invulnerável!',
  'Me traga partes dos chefes que eu transformo em mãos novas para você. Ciência!',
  'Mãos leves batem rápido. Mãos pesadas demoram para carregar, mas... BUM!',
  'Se você desmaiar, eu te trago de volta para o tanque. Mas o que você coletou se perde, viu?',
  'Ervas, fungos e metais servem para fabricar coisas. Traga tudo o que achar pelo caminho!',
];

const AVISO_EM_BREVE = 'Ainda estou construindo isso! Volte mais tarde, filho.';

// Opções do menu, na ordem do GDD 7. emBreve: ainda não existe (vira aviso do Pai).
const OPCOES_DO_MENU = [
  { id: 'missoes', nome: 'Missões' }, // por enquanto leva ao mapa de teste (etapa 8)
  { id: 'bracosNovos', nome: 'Braços novos', emBreve: true },
  { id: 'melhorias', nome: 'Melhorias', emBreve: true },
  { id: 'bracoDireito', nome: 'Alterar braço direito', emBreve: true },
  { id: 'bracoEsquerdo', nome: 'Alterar braço esquerdo', emBreve: true },
  { id: 'fabricar', nome: 'Fabricar itens', emBreve: true },
  { id: 'conversar', nome: 'Conversar' },
  { id: 'sair', nome: 'Sair' },
];

export function criarMenuDoPai({ aoSair, aoEscolherMissoes }) {
  const interfaceDoPai = document.getElementById('interfaceDoPai');
  const listaDoPai = document.getElementById('listaDoPai');
  const balao = document.getElementById('balaoDoPai');
  const textoDoBalao = document.getElementById('textoDoBalaoDoPai');
  const botoesDaConversa = document.getElementById('botoesDaConversa');

  let estaAberto = false;
  let estaConversando = false;
  let textoCompleto = '';
  let letrasVisiveis = 0;
  let tempoAteEsconderOBalao = 0; // > 0: o balão some sozinho quando chegar a 0
  let indiceDaDica = 0;
  let indiceDaSaudacao = 0;

  function falar(texto, someSozinho = false) {
    textoCompleto = texto;
    letrasVisiveis = 0;
    textoDoBalao.textContent = '';
    balao.hidden = false;
    tempoAteEsconderOBalao = someSozinho ? -1 : 0; // -1: começa a contar quando terminar de escrever
  }

  function mostrarLista() {
    estaConversando = false;
    listaDoPai.hidden = false;
    botoesDaConversa.hidden = true;
    balao.classList.remove('balaoNoCentro');
  }

  function conversar() {
    estaConversando = true;
    listaDoPai.hidden = true;
    botoesDaConversa.hidden = false;
    balao.classList.add('balaoNoCentro');
    falar(DICAS[indiceDaDica]);
    indiceDaDica = (indiceDaDica + 1) % DICAS.length;
  }

  // Um botão para cada opção
  for (const opcao of OPCOES_DO_MENU) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'opcaoDoPai' + (opcao.emBreve ? ' emBreve' : '');
    botao.textContent = opcao.nome;
    botao.addEventListener('click', () => {
      if (opcao.id === 'sair') fechar();
      else if (opcao.id === 'missoes') { fechar(); aoEscolherMissoes(); }
      else if (opcao.id === 'conversar') conversar();
      else if (opcao.emBreve) falar(AVISO_EM_BREVE, true);
    });
    listaDoPai.appendChild(botao);
  }

  // Tocar no balão termina de escrever o texto na hora
  // (os botões dentro do balão não contam: "Mais uma" tem que começar uma fala nova)
  balao.addEventListener('click', (evento) => {
    if (evento.target.closest('button')) return;
    letrasVisiveis = textoCompleto.length;
  });
  document.getElementById('botaoOutraDica').addEventListener('click', conversar);
  document.getElementById('botaoVoltarDaConversa').addEventListener('click', () => {
    mostrarLista();
    balao.hidden = true;
  });

  function fechar() {
    estaAberto = false;
    interfaceDoPai.hidden = true;
    balao.hidden = true;
    aoSair();
  }

  return {
    estaAberto: () => estaAberto,
    estaConversando: () => estaConversando,
    // O Pai fala enquanto o texto ainda está aparecendo no balão
    paiEstaFalando: () => estaAberto && !balao.hidden && letrasVisiveis < textoCompleto.length,

    abrir() {
      estaAberto = true;
      interfaceDoPai.hidden = false;
      mostrarLista();
      falar(SAUDACOES[indiceDaSaudacao]);
      indiceDaSaudacao = (indiceDaSaudacao + 1) % SAUDACOES.length;
    },

    // Fecha sem avisar (ex.: saiu da tela)
    esconder() {
      estaAberto = false;
      interfaceDoPai.hidden = true;
      balao.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      if (!estaAberto || balao.hidden) return;
      if (letrasVisiveis < textoCompleto.length) {
        letrasVisiveis = Math.min(textoCompleto.length, letrasVisiveis + LETRAS_POR_SEGUNDO * segundosDesdeUltimoQuadro);
        textoDoBalao.textContent = textoCompleto.slice(0, Math.floor(letrasVisiveis));
        return;
      }
      textoDoBalao.textContent = textoCompleto;
      // Aviso "em breve": some sozinho um tempo depois de terminar de escrever
      if (tempoAteEsconderOBalao === -1) tempoAteEsconderOBalao = TEMPO_DO_AVISO_NA_TELA;
      if (tempoAteEsconderOBalao > 0) {
        tempoAteEsconderOBalao -= segundosDesdeUltimoQuadro;
        if (tempoAteEsconderOBalao <= 0) balao.hidden = true;
      }
    },
  };
}
