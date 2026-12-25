// Sala de testes (versão 1.0.63, pedido do dono: "faça uma debug room"). Uma ilha vazia, sem ondas, com
// um painel para chamar bichos ou qualquer chefe e mudar as regras. Abre em Configurações. Nada do que
// acontece nela vai para o save (save.js, comecarTestesNoSave).
// Aqui fica o painel e o que está ligado; quem faz as coisas acontecerem é a tela (telaDeMissao.js, acoes).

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
//   tirarBichos(), chamarChefe(), deixarBravo(), adiantarFase(), encherVida(), cairNoMar(), sair()
export function criarSalaDeTestes(acoes) {
  const botaoTestes = document.getElementById('botaoTestes');
  const botaoDoMenu = document.getElementById('botaoSalaDeTestes'); // já está nela: some do menu
  const painel = document.getElementById('painelDeTestes');
  const conteudo = document.getElementById('conteudoDosTestes');
  const sala = {
    estaLigada: false,
    ilha: 'tropical',
    estaInvencivel: false,
    ritmo: 1, // do tempo: 1 = normal
    estaComPainelAberto: () => !painel.hidden,
    abrir() {
      sala.estaLigada = botaoDoMenu.hidden = true;
      botaoTestes.hidden = false;
      painel.hidden = true;
    },
    fechar() {
      sala.estaLigada = botaoDoMenu.hidden = false;
      botaoTestes.hidden = painel.hidden = true;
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
  // A ação fecha o painel, para ver o que acontece
  const criarAcao = (texto, fazer) => criarBotao(texto, () => {
    painel.hidden = true;
    fazer();
  });
  // A escolha só muda o painel
  const criarEscolha = (texto, escolher, estaEscolhido) => criarBotao(texto, () => {
    escolher();
    montarPainel();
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

  function montarPainel() {
    const chefe = CHEFES_DA_SALA.find((item) => item.ilha === sala.ilha);
    conteudo.replaceChildren(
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
        criarAcao('Próxima fase', acoes.adiantarFase),
        criarAcao('Tirar o chefe', () => acoes.trocarIlha(sala.ilha)),
        criarBotao('Ver o modelo', () => verModelo(chefe.modelo)),
      ]) : []),
      // Uma cena para cada chegada; a 5ª é o final verdadeiro, e a 6ª, o piquenique em paz
      ...montarGrupo('Ilha da macaquinha', [1, 2, 3, 4, 5, 6].map((cena) => criarAcao('Cena ' + cena, () => {
        sala.ilha = 'final'; // sem chefe
        acoes.verFinal(cena);
      }))),
      ...montarGrupo('Macaquinho e tempo', [
        criarEscolha('Invencível', () => { sala.estaInvencivel = !sala.estaInvencivel; }, sala.estaInvencivel),
        criarEscolha('Câmera lenta', () => { sala.ritmo = sala.ritmo === 1 ? RITMO_LENTO : 1; }, sala.ritmo !== 1),
        criarAcao('Encher a vida', acoes.encherVida),
        criarAcao('Cair no mar', acoes.cairNoMar),
      ]),
    );
  }

  botaoTestes.addEventListener('click', () => {
    if (painel.hidden) montarPainel();
    painel.hidden = !painel.hidden;
  });
  document.getElementById('botaoFecharTestes').addEventListener('click', () => { painel.hidden = true; });
  document.getElementById('botaoSairDosTestes').addEventListener('click', () => acoes.sair());
  return sala;
}
