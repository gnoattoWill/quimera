// Sala de testes (versão 1.0.63, pedido do dono: "faça uma debug room"). Uma ilha vazia, sem ondas, com
// um painel para chamar qualquer bicho ou chefe e mudar as regras. Abre em Configurações. Nada do que
// acontece nela vai para o save (save.js, comecarTestesNoSave).
// Aqui fica o painel e o que está ligado; quem faz as coisas acontecerem é a tela (telaDeMissao.js, acoes).
import { NOMES_DOS_MOBS } from './arcade.js';
import { DUPLAS } from './duplas.js';

// ilha: um tipo de mapaDaArena.js; modelo: o nome no visualizador (?visualizar=)
const CHEFES_DA_SALA = [
  { ilha: 'tropical', nome: 'Tamarutaca', modelo: 'tamarutaca' },
  { ilha: 'recife', nome: 'Peixe-leão', modelo: 'peixeLeao' },
  { ilha: 'vulcanica', nome: 'Moreia', modelo: 'moreia' },
  { ilha: 'gelo', nome: 'Foca-leopardo', modelo: 'focaLeopardo' },
  { ilha: 'abismo', nome: 'Tamboril', modelo: 'tamboril' },
  { ilha: 'mangue', nome: 'Crocodilo', modelo: 'crocodilo' },
  { ilha: 'navio', nome: 'Kraken', modelo: 'kraken' },
];
const RITMO_LENTO = 0.25;
const NOMES_DOS_BICHOS = Object.entries(NOMES_DOS_MOBS).map(([id, nome]) => ({ id, nome: nome.charAt(0) + nome.slice(1).toLowerCase() }));

// acoes: trocarIlha(tipo), soltarBichos(tipo, quantidade), porBichoNaMao(tipo), vestirBicho(tipo, ehRaro), tirarRoupa(),
//   formarDupla([na mão, de roupa]), chamarRaros(), verFinal(cena), jogarBichosNoMar(),
//   tirarBichos(), chamarChefe(), deixarTonto(), adiantarFase(), encherVida(), cairNoMar(), sair()
export function criarSalaDeTestes(acoes) {
  const botaoTestes = document.getElementById('botaoTestes');
  const botaoDoMenu = document.getElementById('botaoSalaDeTestes'); // já está nela: some do menu
  const painel = document.getElementById('painelDeTestes');
  const conteudo = document.getElementById('conteudoDosTestes');
  const sala = {
    estaLigada: false,
    ilha: 'tropical',
    bicho: 'peixe',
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
      ...montarGrupo('Bicho', NOMES_DOS_BICHOS.map(({ id, nome }) => criarEscolha(nome, () => { sala.bicho = id; }, sala.bicho === id))),
      ...montarGrupo('O que fazer com ele', [
        criarAcao('Soltar 1', () => acoes.soltarBichos(sala.bicho, 1)),
        criarAcao('Soltar 5', () => acoes.soltarBichos(sala.bicho, 5)),
        criarAcao('Pôr na mão', () => acoes.porBichoNaMao(sala.bicho)),
        criarAcao('Vestir', () => acoes.vestirBicho(sala.bicho)),
        criarAcao('Vestir dourado', () => acoes.vestirBicho(sala.bicho, true)),
        criarAcao('Tirar a roupa', acoes.tirarRoupa),
        criarAcao('Jogar todos no mar', acoes.jogarBichosNoMar),
        criarAcao('Tirar todos', acoes.tirarBichos),
        criarBotao('Ver o modelo', () => verModelo(sala.bicho)),
      ]),
      ...montarGrupo('Duplas e raros', [
        ...DUPLAS.map(({ nome, bichos }) => criarAcao(nome.charAt(0) + nome.slice(1).toLowerCase(), () => acoes.formarDupla(bichos))),
        criarAcao('2 gaiolas', acoes.chamarRaros),
      ]),
      ...montarGrupo('Chefe (cada um na ilha dele)', CHEFES_DA_SALA.map(({ ilha, nome }) => criarEscolha(nome, () => {
        if (sala.ilha === ilha) return;
        sala.ilha = ilha;
        acoes.trocarIlha(ilha);
      }, sala.ilha === ilha))),
      ...(chefe ? montarGrupo('O que fazer com ele', [
        criarAcao('Começar a luta', acoes.chamarChefe),
        criarAcao('Deixar tonto', acoes.deixarTonto),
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
