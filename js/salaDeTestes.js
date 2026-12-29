// Testes: o tópico da barra do menu (barraDoMenu.js; versão 1.1.11, pedido do dono: "faça as configurações da sala de
// testes aparecerem na barra embaixo" e "algumas disponíveis no jogo sem estar na sala").
// - No jogo normal: invencível, câmera lenta, encher a vida, vencer a onda e pular para o chefe. A partida conta como
//   sempre.
// - Na sala de testes (versão 1.0.63, "faça uma debug room"): sem ondas, com botões para chamar bichos ou qualquer chefe e,
//   desde a versão 1.1.18, para escolher o golpe deles (ordensDaSala.js). É uma sala quadriculada (salaDeDebug.js), ou a
//   ilha do chefe. Nada do que acontece nela vai para o save (save.js, comecarTestesNoSave).
// Aqui fica o que aparece e o que está ligado; quem faz as coisas acontecerem é a tela (telaDeMissao.js, acoes).

import { ordens, esquecerOrdens } from './ordensDaSala.js';
import { BICHOS_DAS_ILHAS } from './bichosDasIlhas.js';

// ilha: um tipo de mapaDaArena.js, ou um dos encontros raros; modelo: o nome no visualizador (?visualizar=)
const CHEFES_DA_SALA = [
  { ilha: 'tropical', nome: 'Tamarutaca', modelo: 'tamarutaca' },
  { ilha: 'lama', nome: 'Crocodilo', modelo: 'crocodilo' }, // a Tropical com poças
  { ilha: 'vulcanica', nome: 'Moreia', modelo: 'moreia' },
  { ilha: 'gelo', nome: 'Foca-leopardo', modelo: 'focaLeopardo' },
  { ilha: 'abismo', nome: 'Tamboril', modelo: 'tamboril' },
  { ilha: 'navio', nome: 'Kraken', modelo: 'kraken' },
  // Os minichefes (minichefes.js): cada um na ilha do bioma dele
  { ilha: 'baiacu', nome: 'Baiacu', modelo: 'baiacu' },
  { ilha: 'fornalha', nome: 'Caranguejo-chaminé', modelo: 'fornalha' },
  { ilha: 'morsa', nome: 'Morsa-cega', modelo: 'morsa' },
  { ilha: 'sombrinha', nome: 'Lula-sombrinha', modelo: 'sombrinha' },
  { ilha: 'martelo', nome: 'Martelo-âncora', modelo: 'martelo' },
];
const ILHAS_DE_ONDA = [{ ilha: 'tropical', nome: 'Tropical' }, { ilha: 'vulcanica', nome: 'Vulcânica' }, { ilha: 'gelo', nome: 'Gelo' }, { ilha: 'abismo', nome: 'Abismo' }];
const NOMES_DAS_ILHAS_DOS_BICHOS = { tropical: 'Tropical', vulcanica: 'Vulcânica', gelo: 'Gelo', abismo: 'Abismo', navio: 'Navio' };
const SO_NA_SALA = 'martelo'; // ainda não tem lugar no jogo
const SO_NO_NAVIO = 'navio'; // a luta do Kraken depende do convés: ele não vai para a sala quadriculada
const RITMO_LENTO = 0.25;

// acoes: trocarIlha(tipo, é de onda), soltarBichos(quantidade, tipo), porBichoNaMao(),
//   verFinal(cena), jogarBichosNoMar(),
//   tirarBichos(), chamarChefe(), lerGolpesDoChefe(), mandarChefe(golpe),
//   golpesDosBichos, mandarBicho(golpe), adiantarFase(), encherVida(), cairNoMar(), abrirSala(), sair(),
//   lerOndeEsta() ('casa', 'onda', 'chefe' ou 'outra'), podePularParaOChefe(), vencerAOnda(), pularParaOChefe(),
//   abrirEditor() (o dos mapas; editorDeMapas.js), fecharBarra()
export function criarSalaDeTestes(acoes) {
  const conteudo = document.getElementById('conteudoDosTestes');
  const sala = {
    estaLigada: false,
    ilha: 'debug', // onde ele está: 'debug' (a sala quadriculada) ou uma ilha
    chefe: 'tropical', // de quem são os botões: a ilha dele, em CHEFES_DA_SALA
    querIlhaDele: false,
    bicho: 'peixeDePe', // o que os botões de bicho soltam, põem na mão e mostram (mobs.js)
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
      esquecerOrdens();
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
    return [
      ...montarGrupo('Macaquinho e tempo', criarBotoesDeSempre()),
      ...(daIlha.length ? montarGrupo('Nesta ilha', daIlha) : []),
      ...montarEditor(),
      ...montarGrupo('Sala de testes', [criarAcao('Ir para a sala de testes', acoes.abrirSala)]),
      criarDica('Na sala, a partida de agora acaba, e o que acontece lá não conta no jogo.'),
    ];
  }

  // Vai para o lugar onde o chefe escolhido luta
  function irAoChefe(ilha) {
    sala.chefe = ilha;
    sala.ilha = (sala.querIlhaDele && ilha !== SO_NA_SALA) || ilha === SO_NO_NAVIO ? ilha : 'debug';
    acoes.trocarIlha(sala.ilha);
  }
  // Os golpes viram botões, e mais dois dizem como atacar (valem para o chefe e para os bichos)
  function montarGolpes(chefe) {
    return [
      ...montarGrupo('Como atacam', [
        criarEscolha('Repetir', () => {
          ordens.repete = !ordens.repete;
          if (!ordens.repete) ordens.golpeDoChefe = ordens.golpeDoBicho = null;
        }, ordens.repete),
        criarEscolha('Parado', () => { ordens.estaParado = !ordens.estaParado; }, ordens.estaParado),
      ]),
      criarDica('Repetir: o golpe que você tocar não para mais. Parado: só atacam quando você manda.'),
      ...(chefe ? montarGrupo('Golpes: ' + chefe.nome, acoes.lerGolpesDoChefe().map((golpe) => criarGolpe(golpe, 'golpeDoChefe', acoes.mandarChefe))) : []),
      ...montarGrupo('Golpe do bicho escolhido', acoes.golpesDosBichos.filter(({ tipo }) => tipo === sala.bicho).map((golpe) => criarGolpe(golpe, 'golpeDoBicho', acoes.mandarBicho))),
    ];
  }
  // Aceso: é o que está se repetindo
  function criarGolpe(golpe, deQuem, mandar) {
    return criarBotao(golpe.nome, () => {
      acoes.fecharBarra();
      mandar.call(acoes, golpe);
    }, ordens[deQuem] === golpe);
  }
  function criarDica(texto) {
    const dica = document.createElement('div');
    dica.className = 'dicaDoPainel';
    dica.textContent = texto;
    return dica;
  }

  function montarNaSala() {
    const chefe = CHEFES_DA_SALA.find((item) => item.ilha === (sala.ilha === 'debug' ? sala.chefe : sala.ilha));
    const estaNaIlhaDele = Boolean(chefe) && sala.ilha === chefe.ilha;
    return [
      ...montarGrupo('Chefe', CHEFES_DA_SALA.map(({ ilha, nome }) => criarEscolha(nome, () => {
        if (chefe?.ilha !== ilha) irAoChefe(ilha);
      }, chefe?.ilha === ilha))),
      ...montarGolpes(chefe),
      ...(chefe ? montarGrupo('O que fazer com ele', [
        criarAcao('Começar a luta', acoes.chamarChefe),
        criarAcao('Próxima fase', acoes.adiantarFase),
        criarAcao('Tirar o chefe', () => acoes.trocarIlha(sala.ilha)),
        criarBotao('Ver o modelo', () => verModelo(chefe.modelo)),
      ]) : []),
      ...montarGrupo('Lugar', [
        criarEscolha('Sala quadriculada', () => {
          sala.querIlhaDele = false;
          if (sala.ilha !== 'debug') irAoChefe(chefe?.ilha ?? sala.chefe);
        }, sala.ilha === 'debug'),
        criarEscolha('Ilha do chefe', () => {
          sala.querIlhaDele = true;
          if (!estaNaIlhaDele) irAoChefe(sala.chefe);
        }, estaNaIlhaDele),
      ]),
      // As ilhas das ondas (versão 1.1.8): cada toque sorteia outra
      ...montarGrupo('Ilha de onda, com armadilhas', ILHAS_DE_ONDA.map(({ ilha, nome }) => criarAcao(nome, () => {
        sala.ilha = ilha;
        acoes.trocarIlha(ilha, true);
      }))),
      ...Object.entries(BICHOS_DAS_ILHAS).flatMap(([ilha, bichos]) => montarGrupo('Bichos: ' + NOMES_DAS_ILHAS_DOS_BICHOS[ilha], bichos.map(({ id, nome }) => criarEscolha(nome, () => { sala.bicho = id; }, sala.bicho === id)))),
      ...montarGrupo('O que fazer com o bicho', [
        criarAcao('Soltar 1', () => acoes.soltarBichos(1, sala.bicho)),
        criarAcao('Soltar 5', () => acoes.soltarBichos(5, sala.bicho)),
        criarAcao('Pôr na mão', acoes.porBichoNaMao),
        criarAcao('Jogar todos no mar', acoes.jogarBichosNoMar),
        criarAcao('Tirar todos', acoes.tirarBichos),
        criarBotao('Ver o bicho', () => verModelo(sala.bicho)),
      ]),
      ...montarGrupo('Macaquinho e tempo', [...criarBotoesDeSempre(), criarAcao('Cair no mar', acoes.cairNoMar)]),
      ...montarEditor(),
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
