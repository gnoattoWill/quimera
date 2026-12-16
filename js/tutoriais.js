// Tutoriais (GDD 5.4). Só os saves novos têm; os antigos já começam com "pular".
// Desde a versão 0.20.36 (decisão do dono) TODOS são a pílula de ação, que não para o jogo:
// uma frase curta com o que fazer e as bolinhas da contagem. Cada tutorial tem passos; cada passo
// some depois de feito "vezes" vezes ("Feito!") e o próximo aparece. Só conta como visto quando
// o último passo termina. Aparecem numa ORDEM FIXA, um logo depois do outro, sem esperar a
// situação acontecer: no HUB, navegar e partir; na missão, andar, escalar, combate, coleta e
// corpos; depois de voltar, como usar cada NPC (quando o NPC já apareceu).
// Versão 0.20.51 (decisão do dono): mais quatro, também só para saves novos: começar uma missão,
// terminar uma missão (quando o objetivo é cumprido), missões mais difíceis liberadas e Explorar.
// O botão Pular da pílula pula só o tutorial aberto (versão 0.20.40, decisão do dono; antes desligava
// todos): ele fica como visto e o próximo da ordem aparece. As explicações completas (linhas) abrem com OK em
// Configurações → Tutoriais (barra do menu); enquanto essa janela está aberta o jogo fica parado
// (principal.js).
import { obterSaveAtual, salvarAgora } from './save.js';
import { cancelarTodosOsGestos } from './entrada.js';

// Na ordem em que aparecem no jogo (é também a ordem da lista em Configurações).
// passos: o que a pílula pede, um de cada vez; cada passo some depois de feito "vezes" vezes.
// linhas: a explicação completa, vista em Configurações → Tutoriais.
export const TUTORIAIS = [
  {
    id: 'hub', titulo: 'O acampamento',
    linhas: [
      'Arraste o dedo para os lados para girar entre os lugares do acampamento.',
      'Deslize rápido para ir direto ao lugar vizinho.',
      'Toque num personagem para falar com ele.',
      'No Poleiro da harpia fica o Quadro de missões: é por ele que você parte.',
    ],
    passos: [
      { acao: 'trocarDeLugar', texto: 'Arraste para trocar de lugar', vezes: 3 },
      { acao: 'abrirQuadro', texto: 'No Poleiro, toque no Quadro de missões', vezes: 1 },
      { acao: 'partir', texto: 'Escolha uma missão para partir', vezes: 1 },
    ],
  },
  {
    // Versão 0.20.51 (decisão do dono): o começo da missão. Passos com "segundos" somem sozinhos
    id: 'comecoDaMissao', titulo: 'Começar uma missão',
    linhas: [
      'Escolher uma missão no Quadro de missões já começa a missão: a harpia leva você até o mapa.',
      'O objetivo fica à esquerda, embaixo da barra de vida (ex.: "Seriemas 1/3").',
      'Nas missões, o minimapa mostra só o que a missão pede.',
      'Para desistir no meio: barrinha do menu embaixo, Voltar ao HUB. Você leva o que coletou.',
    ],
    passos: [
      { acao: 'lerObjetivo', texto: 'Seu objetivo fica à esquerda, embaixo da vida', segundos: 4 },
      { acao: 'lerComoTerminar', texto: 'Cumpra o objetivo para terminar a missão', segundos: 4 },
    ],
  },
  {
    id: 'movimento', titulo: 'Andar',
    linhas: [
      'Arraste o dedo em qualquer parte da tela para andar.',
      'Com dois dedos (pinça) você aproxima ou afasta a câmera.',
      'Não existe esquiva: saia do caminho dos ataques andando.',
    ],
    passos: [{ acao: 'andar', texto: 'Arraste o dedo para andar', vezes: 3 }],
  },
  {
    id: 'escalada', titulo: 'Escalar',
    linhas: [
      'Corra contra uma parede alta para agarrar nela.',
      'Aponte para a parede para subir. O fôlego acaba se você ficar muito tempo pendurado.',
      'Solte o dedo para pular da parede para trás.',
    ],
    passos: [{ acao: 'agarrar', texto: 'Ache uma parede alta e ande contra ela', vezes: 3 }],
  },
  {
    id: 'ataques', titulo: 'Atacar',
    linhas: [
      'Toque na tela para golpear. Segurar o dedo parado não ataca.',
      'Perto de um inimigo, você fica de frente para ele e anda de lado ou de costas.',
      'Combos: toques seguidos mudam o golpe. Com facões, o 4º toque corta em X; com o espadão, o 3º gira.',
      'Emende o próximo durante o golpe ou logo depois. Esperou demais, o combo recomeça.',
      'O inimigo prepara o corpo antes de atacar: leia a postura dele.',
      'O lançador e a pancada do mergulho atordoam: o inimigo fica parado com estrelinhas na cabeça.',
    ],
    passos: [{ acao: 'golpe', texto: 'Toque para golpear', vezes: 3 }],
  },
  {
    id: 'gestos', titulo: 'Pular e mergulhar',
    linhas: [
      'No chão, deslize para cima para pular.',
      'No ar, deslize para baixo para mergulhar com uma pancada em volta.',
      'Cada golpe mostra o dano em cima do inimigo, e a barrinha em cima dele mostra a vida que sobra.',
      'Contorno vermelho piscando: o inimigo vai atacar. Saia do caminho!',
      'Para voltar ao HUB: barrinha do menu embaixo, Voltar ao HUB.',
    ],
    passos: [{ acao: 'pulo', texto: 'Deslize para cima para pular', vezes: 3 }],
  },
  {
    id: 'noAr', titulo: 'Ataques no ar',
    linhas: [
      'No ar, os toques cortam e você cai bem devagar. Com facões, o 3º toque é um giro.',
      'Deslizar para baixo no ar faz o mergulho com pancada em volta. O inimigo no ar na sua frente desce junto e quica no chão.',
      'Lançador: no chão, toque e logo deslize para cima. O inimigo sobe e você sobe junto.',
      'Chefes e gigantes levam o dano do lançador, mas não sobem.',
    ],
    passos: [
      { acao: 'ataqueNoAr', texto: 'Pule e, no ar, toque ou deslize para baixo', vezes: 3 },
      { acao: 'lancador', texto: 'No chão: toque e logo deslize para cima', vezes: 2 },
    ],
  },
  {
    id: 'coleta', titulo: 'Coletar',
    linhas: [
      'Pontos de coleta são coisas no chão que soltam material quando você bate nelas.',
      'No Cerrado: tufo de erva (folhas compridas no chão), toco com cogumelos e monte de sucata (com um cano).',
      'Na Caatinga: cactinho de 3 gomos (espinho), moita com pimentas vermelhas, engrenagem meio enterrada e monte de sucata.',
      'Um golpe num ponto de coleta solta o material; o minimapa mostra os pontos em azul-claro.',
      'O que você pega vai para o inventário quando volta ao acampamento. Se desmaiar, perde.',
    ],
    passos: [{ acao: 'coletar', texto: 'Bata numa planta, cogumelo ou monte de sucata', vezes: 1 }],
  },
  {
    id: 'corpo', titulo: 'Corpos',
    linhas: [
      'Inimigo derrotado fica caído no chão.',
      'Bata no corpo para pegar os itens: cada golpe solta um.',
    ],
    passos: [{ acao: 'baterNoCorpo', texto: 'Derrote um inimigo e bata no corpo', vezes: 1 }],
  },
  {
    // Versão 0.20.51 (decisão do dono): aparece quando o objetivo é cumprido
    id: 'fimDaMissao', titulo: 'Terminar uma missão',
    linhas: [
      'Cumpriu o objetivo: a missão acabou e começa a contagem de 15 segundos.',
      'Aproveite para pegar o que ficou no chão e bater nos corpos.',
      'Toque em Voltar ao HUB para voltar na hora, ou espere a contagem: a harpia leva você de volta com tudo o que coletou.',
    ],
    passos: [{ acao: 'voltarAoHub', texto: 'Missão cumprida! Pegue o que quiser e toque em Voltar ao HUB', vezes: 1 }],
  },
  {
    // Versão 0.20.51 (decisão do dono): aparece no acampamento quando a ★★ é liberada
    id: 'missoesLiberadas', titulo: 'Missões mais difíceis',
    linhas: [
      'Completar mais da metade das missões de uma dificuldade libera a próxima (★ → ★★ → ★★★).',
      'A pasta nova aparece no Quadro de missões, dentro de Missões.',
      'Missões mais difíceis levam a mapas novos, com monstros e chefes mais fortes e materiais novos.',
      'Prepare-se antes: coma no Cozinheiro e melhore a arma no Ferreiro.',
    ],
    passos: [
      { acao: 'abrirQuadro', texto: 'Missões novas! No Poleiro, toque no Quadro de missões', vezes: 1 },
      { acao: 'abrirPastaDasMissoes', texto: 'Toque em Missões', vezes: 1 },
      { acao: 'abrirPastaDificil', texto: 'Toque na pasta nova, com mais estrelas', vezes: 1 },
    ],
  },
  {
    // Versão 0.20.51 (decisão do dono): aparece no acampamento depois da primeira missão cumprida
    id: 'explorar', titulo: 'Explorar',
    linhas: [
      'No Quadro de missões, a pasta Exploração tem um mapa livre de cada lugar.',
      'Explorando não há objetivo nem contagem: ande, colete e lute o quanto quiser.',
      'Os mobs e os chefes do mapa estão lá. Volte pela barrinha do menu, em Voltar ao HUB, levando o que coletou.',
      'Bom para juntar materiais para o Ferreiro e ingredientes para o Cozinheiro.',
    ],
    passos: [
      { acao: 'abrirQuadro', texto: 'Novo: Exploração! No Poleiro, toque no Quadro de missões', vezes: 1 },
      { acao: 'abrirExploracao', texto: 'Toque em Exploração: mapa livre, sem objetivo', vezes: 1 },
    ],
  },
  {
    id: 'bau', titulo: 'Trocar de arma',
    linhas: [
      'No Baú de armas você escolhe a arma: Facões duplos (um em cada mão) ou Espadão (2 mãos).',
      'Toque em Escolher arma e depois na arma: ela vai para a mão na hora.',
      'O número é o dano. Em Inventário você vê seus itens e pode excluir os que não quer.',
    ],
    passos: [
      { acao: 'abrirBau', texto: 'Na Tenda, toque no Baú de armas', vezes: 1 },
      { acao: 'abrirEscolherArma', texto: 'Toque em Escolher arma', vezes: 1 },
      { acao: 'trocarArma', texto: 'Toque numa arma para usar', vezes: 1 },
    ],
  },
  {
    id: 'cozinheiro', titulo: 'Cozinheiro',
    linhas: [
      'Monte um espeto com até 3 ingredientes do seu inventário e coma antes de partir.',
      'Os efeitos valem a próxima missão inteira.',
      'Carne crua aumenta a vida máxima: essa parte a mais aparece em laranja na barra e começa cheia.',
    ],
    passos: [
      { acao: 'abrirCozinheiro', texto: 'Toque no Cozinheiro', vezes: 1 },
      { acao: 'montarPrato', texto: 'Toque em Montar espeto', vezes: 1 },
      { acao: 'porIngrediente', texto: 'Toque num ingrediente para pôr no espeto', vezes: 1 },
      { acao: 'comerPrato', texto: 'Toque em Comer', vezes: 1 },
    ],
  },
  {
    id: 'ferreiro', titulo: 'Ferreiro',
    linhas: [
      'Armas novas: forje com partes de chefes e materiais.',
      'Melhorias: suba o nível da arma para ela dar mais dano.',
    ],
    passos: [
      { acao: 'abrirFerreiro', texto: 'Toque no Ferreiro', vezes: 1 },
      { acao: 'abrirForja', texto: 'Toque em Armas novas ou Melhorias', vezes: 1 },
      { acao: 'forjarOuMelhorar', texto: 'Escolha a arma e toque em Forjar ou Melhorar', vezes: 1 },
    ],
  },
];

// Ordem fixa (versão 0.20.36, decisão do dono): cada tela mostra o primeiro da sua lista que o
// save ainda não terminou, logo depois que o anterior some (não espera a situação acontecer).
export const TUTORIAIS_DO_HUB = ['hub'];
// 'comecoDaMissao' só nas missões com objetivo (telaDeMissao.js)
export const TUTORIAIS_DA_MISSAO = ['comecoDaMissao', 'movimento', 'escalada', 'ataques', 'gestos', 'noAr', 'coleta', 'corpo'];
// Objetivo cumprido (versão 0.20.51): o tutorial aberto some e este aparece no lugar
export const TUTORIAIS_DO_FIM_DA_MISSAO = ['fimDaMissao'];
// Depois de voltar da primeira missão: missões novas (quando a ★★ é liberada), os NPCs (cada um
// só quando o NPC dele já apareceu) e a Exploração (depois da primeira missão cumprida). telaDoHub.js
// Versão 0.20.58: 'missoesLiberadas' e 'explorar' saíram da lista (o Quadro mostra só o Arcade;
// os botões que eles pediam para tocar estão escondidos)
export const TUTORIAIS_DEPOIS_DE_VOLTAR = ['bau', 'cozinheiro', 'ferreiro'];

export const VEZES_PARA_O_TUTORIAL = 3;
const TEMPO_DO_FEITO = 700; // ms mostrando "Feito!" antes de sumir

const AVISO_DE_REVER = 'Você pode rever todos os tutoriais na barra do menu, em Configurações.';

let tutorialAberto = false;
let aoFecharOTutorial = null;

// O jogo fica parado enquanto isto for true (principal.js)
export function haTutorialAberto() {
  return tutorialAberto;
}

// comCaixaDePular: mostra a caixinha "Pular os próximos tutoriais" (no menu principal não tem)
// aoFechar: chamado depois do OK
export function mostrarTutorial(idDoTutorial, { comCaixaDePular = false, aoFechar = null } = {}) {
  const tutorial = TUTORIAIS.find((cada) => cada.id === idDoTutorial);
  if (!tutorial) return;
  cancelarTodosOsGestos(); // o dedo que estava na tela não continua andando depois
  document.getElementById('tituloDoTutorial').textContent = tutorial.titulo;
  const lista = document.getElementById('linhasDoTutorial');
  lista.replaceChildren(...tutorial.linhas.map((texto) => {
    const item = document.createElement('li');
    item.textContent = texto;
    return item;
  }));
  document.getElementById('linhaDePularTutoriais').hidden = !comCaixaDePular;
  document.getElementById('caixaDePularTutoriais').checked = false;
  document.getElementById('avisoDeReverTutoriais').textContent = AVISO_DE_REVER;
  document.getElementById('avisoDeReverTutoriais').hidden = !comCaixaDePular;
  document.getElementById('popupDoTutorial').hidden = false;
  tutorialAberto = true;
  aoFecharOTutorial = aoFechar;
}

function fecharTutorial() {
  const caixa = document.getElementById('caixaDePularTutoriais');
  const save = obterSaveAtual();
  if (!document.getElementById('linhaDePularTutoriais').hidden && caixa.checked && save?.tutoriais) {
    save.tutoriais.pular = true;
    salvarAgora();
  }
  document.getElementById('popupDoTutorial').hidden = true;
  tutorialAberto = false;
  const aoFechar = aoFecharOTutorial;
  aoFecharOTutorial = null;
  aoFechar?.();
}

// Liga o botão OK (uma vez, no começo do jogo)
export function iniciarTutoriais() {
  document.getElementById('botaoOkDoTutorial').addEventListener('click', fecharTutorial);
  // O botão fica dentro da área do jogo: o toque nele não vira golpe
  const botaoPular = document.getElementById('botaoPularPopupDeAcao');
  botaoPular.addEventListener('pointerdown', (evento) => evento.stopPropagation());
  botaoPular.addEventListener('click', pularTutorialDeAcao);
}

// ---------- Pop-up de ação (não para o jogo) ----------

let tutorialDeAcaoAberto = null; // { id, passos, indiceDoPasso, feitas }
let temporizadorDoFeito = 0;
let temporizadorDoPassoSozinho = 0; // passo com "segundos": conta sozinho (versão 0.20.51)

// Mostra o pop-up de ação (versão 0.20.32, decisão do dono: bem pequeno e direto): uma frase
// com a ação e as bolinhas da contagem. comBotaoDePular: o botão "Pular"
export function mostrarPopupDeAcao({ texto, feitas, total, comBotaoDePular = false }) {
  clearTimeout(temporizadorDoFeito);
  const popup = document.getElementById('popupDeAcao');
  document.getElementById('acaoDoPopupDeAcao').textContent = texto;
  document.getElementById('botaoPularPopupDeAcao').hidden = !comBotaoDePular;
  popup.classList.remove('feito');
  popup.hidden = false;
  popup.classList.remove('mostrando');
  void popup.offsetWidth; // recomeça a animação de entrada
  popup.classList.add('mostrando');
  atualizarContagemDoPopupDeAcao(feitas, total);
}

// Bolinhas da contagem (ex.: ●●○) e o número "2/3"
export function atualizarContagemDoPopupDeAcao(feitas, total) {
  const contagem = document.getElementById('contagemDoPopupDeAcao');
  contagem.textContent = '●'.repeat(feitas) + '○'.repeat(Math.max(0, total - feitas));
  contagem.classList.remove('pulando');
  void contagem.offsetWidth;
  contagem.classList.add('pulando');
}

// Terminou: mostra "Feito!" um instante e some
export function concluirPopupDeAcao(aoSumir = null) {
  const popup = document.getElementById('popupDeAcao');
  popup.classList.add('feito');
  document.getElementById('acaoDoPopupDeAcao').textContent = 'Feito!';
  clearTimeout(temporizadorDoFeito);
  temporizadorDoFeito = setTimeout(() => {
    popup.hidden = true;
    aoSumir?.();
  }, TEMPO_DO_FEITO);
}

export function esconderPopupDeAcao() {
  clearTimeout(temporizadorDoFeito);
  clearTimeout(temporizadorDoPassoSozinho);
  document.getElementById('popupDeAcao').hidden = true;
  tutorialDeAcaoAberto = null;
}

// Mostra o primeiro tutorial da lista (na ordem) que o save ainda não terminou. podeMostrar(id):
// opcional; um tutorial que ainda não pode (ex.: o NPC dele não apareceu) é pulado por enquanto.
// Chamada a cada quadro pelas telas: sai rápido quando já há um aberto. Devolve true se mostrou.
export function tentarMostrarProximoTutorial(idsNaOrdem, podeMostrar = null) {
  if (tutorialDeAcaoAberto || tutorialAberto) return false;
  const save = obterSaveAtual();
  if (!save?.tutoriais || save.tutoriais.pular) return false;
  for (let i = 0; i < idsNaOrdem.length; i++) {
    const id = idsNaOrdem[i];
    if (save.tutoriais.vistos.includes(id)) continue;
    if (podeMostrar && !podeMostrar(id)) continue;
    const tutorial = TUTORIAIS.find((cada) => cada.id === id);
    tutorialDeAcaoAberto = { id, passos: tutorial.passos, indiceDoPasso: 0, feitas: 0 };
    mostrarPassoDoTutorialDeAcao();
    return true;
  }
  return false;
}

function mostrarPassoDoTutorialDeAcao() {
  const aberto = tutorialDeAcaoAberto;
  const passo = aberto.passos[aberto.indiceDoPasso];
  // Passo só de aviso (versão 0.20.51): sem bolinhas; depois de "segundos" conta como feito
  mostrarPopupDeAcao({ texto: passo.texto, feitas: aberto.feitas, total: passo.segundos ? 0 : passo.vezes, comBotaoDePular: true });
  if (passo.segundos) {
    clearTimeout(temporizadorDoPassoSozinho);
    temporizadorDoPassoSozinho = setTimeout(() => registrarAcaoDoTutorial(passo.acao), passo.segundos * 1000);
  }
}

// As telas avisam cada ação feita ('andar', 'golpe', 'abrirQuadro'...). Conta se for a do passo
// aberto. Passo cumprido: "Feito!" e o próximo passo; no último, o tutorial fica visto no save.
export function registrarAcaoDoTutorial(acao) {
  const aberto = tutorialDeAcaoAberto;
  if (!aberto) return;
  const passo = aberto.passos[aberto.indiceDoPasso];
  const vezes = passo.vezes ?? 1;
  if (passo.acao !== acao || aberto.feitas >= vezes) return;
  aberto.feitas += 1;
  if (!passo.segundos) atualizarContagemDoPopupDeAcao(aberto.feitas, vezes);
  if (aberto.feitas < vezes) return;
  if (aberto.indiceDoPasso < aberto.passos.length - 1) {
    concluirPopupDeAcao(() => {
      aberto.indiceDoPasso += 1;
      aberto.feitas = 0;
      mostrarPassoDoTutorialDeAcao();
    });
    return;
  }
  const save = obterSaveAtual();
  if (save?.tutoriais && !save.tutoriais.vistos.includes(aberto.id)) {
    save.tutoriais.vistos.push(aberto.id);
    salvarAgora();
  }
  concluirPopupDeAcao(() => { tutorialDeAcaoAberto = null; });
}

// Pular (versão 0.20.40): só o tutorial aberto fica como visto; o próximo da ordem aparece logo
// depois (as telas chamam tentarMostrarProximoTutorial a cada quadro)
function pularTutorialDeAcao() {
  const aberto = tutorialDeAcaoAberto;
  const save = obterSaveAtual();
  if (aberto && save?.tutoriais && !save.tutoriais.vistos.includes(aberto.id)) {
    save.tutoriais.vistos.push(aberto.id);
    salvarAgora();
  }
  esconderPopupDeAcao();
}
