// Testes: o tópico da barra do menu (barraDoMenu.js; versão 1.1.11, pedido do dono: "faça as configurações da sala de
// testes aparecerem na barra embaixo" e "algumas disponíveis no jogo sem estar na sala").
// - No jogo normal: invencível, câmera lenta, encher a vida, vencer a onda e pular para o chefe. A partida conta como
//   sempre.
// - Na sala de testes (versão 1.0.63, "faça uma debug room"): uma ilha vazia, sem ondas, com botões para chamar bichos ou
//   qualquer chefe. Nada do que acontece nela vai para o save (save.js, comecarTestesNoSave).
// Aqui fica o que aparece e o que está ligado; quem faz as coisas acontecerem é a tela (telaDeMissao.js, acoes).

// ilha: um tipo de mapaDaArena.js; modelo: o nome no visualizador (?visualizar=)
const CHEFES_DA_SALA = [
  { ilha: 'tropical', nome: 'Tamarutaca', modelo: 'tamarutaca' },
  { ilha: 'lama', nome: 'Crocodilo', modelo: 'crocodilo' }, // a Tropical com poças
  { ilha: 'vulcanica', nome: 'Moreia', modelo: 'moreia' },
  { ilha: 'gelo', nome: 'Foca-leopardo', modelo: 'focaLeopardo' },
  { ilha: 'abismo', nome: 'Tamboril', modelo: 'tamboril' },
  { ilha: 'navio', nome: 'Kraken', modelo: 'kraken' },
];
const ILHAS_DE_ONDA = [{ ilha: 'tropical', nome: 'Tropical' }, { ilha: 'vulcanica', nome: 'Vulcânica' }, { ilha: 'gelo', nome: 'Gelo' }, { ilha: 'abismo', nome: 'Abismo' }];
const RITMO_LENTO = 0.25;

// acoes: trocarIlha(tipo, é de onda), soltarBichos(quantidade, quantos são bochechudos), porBichoNaMao(), vestirBicho(), tirarRoupa(),
//   verFinal(cena), jogarBichosNoMar(),
//   tirarBichos(), chamarChefe(), deixarBravo(), darGolpeNoAr(), adiantarFase(), encherVida(), cairNoMar(), abrirSala(), sair(),
//   lerOndeEsta() ('casa', 'onda', 'chefe' ou 'outra'), podePularParaOChefe(), vencerAOnda(), pularParaOChefe(),
//   abrirEditor() (o dos mapas; editorDeMapas.js), fecharBarra()
export function criarSalaDeTestes(acoes) {
  const conteudo = document.getElementById('conteudoDosTestes');
  const sala = {
    estaLigada: false,
    ilha: 'tropical',
    estaInvencivel: false,
    ritmo: 1, // do tempo: 1 = normal
    montar,
    abrir() {
      sala.estaLigada = true;
    },
    // Ao sair da sala tudo volta ao normal; o que ele ligou no jogo continua ligado de uma partida para a outra
    fechar() {
      if (!sala.estaLigada) return;
      sala.estaLigada = sala.estaInvencivel = false;
      sala.ritmo = 1;
    },
  };

  const criarBotao = (texto, aoTocar, estaEscolhido = false) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = texto;
    botao.classList.toggle('escolhida', estaEscolhido);
    botao.addEventListener('click', aoTocar);
    return botao;
  };
  // A ação fecha a barra, para ver o que acontece
  const criarAcao = (texto, fazer) => criarBotao(texto, () => {
    acoes.fecharBarra();
    fazer();
  });
  // A escolha só muda os botões
  const criarEscolha = (texto, escolher, estaEscolhido) => criarBotao(texto, () => {
    escolher();
    montar();
  }, estaEscolhido);
  const verModelo = (modelo) => { window.location.href = './index.html?visualizar=' + modelo; };

  function montarGrupo(titulo, botoes) {
    const nome = document.createElement('div');
    nome.className = 'subtituloDoPainel';
    nome.textContent = titulo;
    const grupo = document.createElement('div');
    grupo.className = 'botoesDeTeste';
    grupo.append(...botoes);
    return [nome, grupo];
  }

  const criarBotoesDeSempre = () => [
    criarEscolha('Invencível', () => { sala.estaInvencivel = !sala.estaInvencivel; }, sala.estaInvencivel),
    criarEscolha('Câmera lenta', () => { sala.ritmo = sala.ritmo === 1 ? RITMO_LENTO : 1; }, sala.ritmo !== 1),
    criarAcao('Encher a vida', acoes.encherVida),
  ];

  const montarEditor = () => montarGrupo('Mapas', [criarAcao('Editor de mapas', acoes.abrirEditor)]);

  function montar() {
    conteudo.replaceChildren(...(sala.estaLigada ? montarNaSala() : montarNoJogo()));
  }

  function montarNoJogo() {
    const lugar = acoes.lerOndeEsta();
    const daIlha = [
      ...(lugar === 'onda' ? [criarAcao('Vencer a onda', acoes.vencerAOnda)] : []),
      ...(acoes.podePularParaOChefe() ? [criarAcao('Pular para o chefe', acoes.pularParaOChefe)] : []),
      ...(lugar === 'chefe' ? [criarAcao('Próxima fase do chefe', acoes.adiantarFase)] : []),
    ];
    const dica = document.createElement('div');
    dica.className = 'dicaDoPainel';
    dica.textContent = 'Na sala, a partida de agora acaba, e o que acontece lá não conta no jogo.';
    return [
      ...montarGrupo('Macaquinho e tempo', criarBotoesDeSempre()),
      ...(daIlha.length ? montarGrupo('Nesta ilha', daIlha) : []),
      ...montarEditor(),
      ...montarGrupo('Sala de testes', [criarAcao('Ir para a sala de testes', acoes.abrirSala)]),
      dica,
    ];
  }

  function montarNaSala() {
    const chefe = CHEFES_DA_SALA.find((item) => item.ilha === sala.ilha);
    return [
      ...montarGrupo('Macaquinho e tempo', [...criarBotoesDeSempre(), criarAcao('Cair no mar', acoes.cairNoMar)]),
      ...montarEditor(),
      ...montarGrupo('Bicho', [
        criarAcao('Soltar 1', () => acoes.soltarBichos(1)),
        criarAcao('Soltar 5', () => acoes.soltarBichos(5)),
        criarAcao('Soltar bochechudo', () => acoes.soltarBichos(1, 1)),
        criarAcao('Pôr na mão', acoes.porBichoNaMao),
        criarAcao('Vestir', acoes.vestirBicho),
        criarAcao('Tirar a roupa', acoes.tirarRoupa),
        criarAcao('Jogar todos no mar', acoes.jogarBichosNoMar),
        criarAcao('Tirar todos', acoes.tirarBichos),
        criarBotao('Ver o peixe', () => verModelo('peixe')),
        criarBotao('Ver o bochechudo', () => verModelo('bochechudo')),
      ]),
      ...montarGrupo('Chefe (cada um na ilha dele)', CHEFES_DA_SALA.map(({ ilha, nome }) => criarEscolha(nome, () => {
        if (sala.ilha === ilha) return;
        sala.ilha = ilha;
        acoes.trocarIlha(ilha);
      }, sala.ilha === ilha))),
      // As ilhas das ondas (versão 1.1.8): cada toque sorteia outra
      ...montarGrupo('Ilha de onda, com armadilhas', ILHAS_DE_ONDA.map(({ ilha, nome }) => criarAcao(nome, () => {
        sala.ilha = ilha;
        acoes.trocarIlha(ilha, true);
      }))),
      ...(chefe ? montarGrupo('O que fazer com ele', [
        criarAcao('Começar a luta', acoes.chamarChefe),
        criarAcao('Deixar bravo', acoes.deixarBravo),
        criarAcao('Golpe em várias alturas', acoes.darGolpeNoAr),
        criarAcao('Próxima fase', acoes.adiantarFase),
        criarAcao('Tirar o chefe', () => acoes.trocarIlha(sala.ilha)),
        criarBotao('Ver o modelo', () => verModelo(chefe.modelo)),
      ]) : []),
      // Uma cena para cada chegada; a 5ª é o final verdadeiro, e a 6ª, o piquenique em paz
      ...montarGrupo('Ilha da macaquinha', [1, 2, 3, 4, 5, 6].map((cena) => criarAcao('Cena ' + cena, () => {
        sala.ilha = 'final'; // sem chefe
        acoes.verFinal(cena);
      }))),
      ...montarGrupo('Sala de testes', [criarAcao('Sair dos testes', acoes.sair)]),
    ];
  }

  return sala;
}
