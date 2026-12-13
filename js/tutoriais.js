// Tutoriais (versão 0.20.6, decisão do dono; GDD 5.4): pop-ups que param o jogo até o jogador
// tocar em OK. Cada um aparece UMA vez por save, na primeira vez que a situação acontece
// (abrir o HUB, falar com o Cozinheiro, ver o primeiro inimigo...). Só os saves novos têm
// tutorial; os antigos já começam com "pular".
// No pop-up há uma caixinha "Pular os próximos tutoriais" e o aviso de que todos podem ser
// revistos no menu principal (botão "Ver tutoriais" da escolha do tanque).
// Enquanto um pop-up está aberto, principal.js não atualiza a tela (o jogo fica parado).
// Tutoriais de ação (versão 0.20.31, decisão do dono): os das missões (os que têm "acao") não
// param o jogo nem têm OK: o pop-up fica em cima da tela e some depois que o jogador faz a
// ação ensinada VEZES_PARA_O_TUTORIAL vezes. Só conta como visto quando termina.
// O mesmo pop-up mostra os passos da missão "Combos dos facões" (telaDeMissao.js).
import { obterSaveAtual, salvarAgora } from './save.js';
import { cancelarTodosOsGestos } from './entrada.js';

// Na ordem da lista do menu principal
export const TUTORIAIS = [
  {
    id: 'hub', titulo: 'O acampamento',
    linhas: [
      'Arraste o dedo para os lados para girar entre os lugares do acampamento.',
      'Deslize rápido para ir direto ao lugar vizinho.',
      'Toque num personagem para falar com ele.',
      'No Poleiro da harpia fica o Quadro de missões: é por ele que você parte.',
    ],
  },
  {
    id: 'cozinheiro', titulo: 'Cozinheiro',
    linhas: [
      'Monte um prato com até 3 ingredientes do seu inventário e coma antes de partir.',
      'Os efeitos valem a próxima missão inteira.',
      'Carne crua aumenta a vida máxima: essa parte a mais aparece em laranja na barra e começa cheia.',
      'Sem comida, a missão começa com 70% da vida.',
    ],
  },
  {
    id: 'ferreiro', titulo: 'Ferreiro',
    linhas: [
      'Armas novas: forje com partes de chefes e materiais.',
      'Melhorias: suba o nível da arma para ela dar mais dano.',
    ],
  },
  {
    id: 'bau', titulo: 'Trocar de arma',
    linhas: [
      'No Baú de armas você escolhe a arma de cada mão.',
      'Escolha a mão e depois toque na arma: ela vai para a mão na hora.',
      'O número é o dano. Armas de 2 mãos ocupam as duas.',
    ],
  },
  {
    id: 'movimento', titulo: 'Andar',
    acao: 'andar', textoDaAcao: 'Arraste o dedo para andar',
    linhas: [
      'Arraste o dedo em qualquer parte da tela para andar.',
      'Com dois dedos (pinça) você aproxima ou afasta a câmera.',
      'Não existe esquiva: saia do caminho dos ataques andando.',
    ],
  },
  {
    id: 'ataques', titulo: 'Atacar',
    acao: 'golpe', textoDaAcao: 'Dê golpes (toque ou segure)',
    linhas: [
      'Toque rápido: golpe fraco e rápido. Segure o dedo parado: golpe forte, mais lento.',
      'Perto de um inimigo, você fica de frente para ele e anda de lado ou de costas.',
      'Combos: a ordem dos toques e dos seguros muda o golpe. Com facões: 4 toques, toque e segurar, 2 toques e segurar, 2 seguros.',
      'Emende o próximo durante o golpe ou logo depois. Esperou demais, o combo recomeça.',
      'Para treinar: no Quadro de missões, pasta Tutoriais.',
      'O inimigo prepara o corpo antes de atacar: leia a postura dele.',
      'Cada ataque que acerta mob ou chefe devolve 1 ponto de vida.',
    ],
  },
  {
    id: 'gestos', titulo: 'Pular e mergulhar',
    acao: 'pulo', textoDaAcao: 'Pule (deslize para cima)',
    linhas: [
      'No chão, deslize para cima para pular.',
      'No ar, deslize para baixo para mergulhar com uma pancada em volta.',
      'Acertos seguidos enchem o combo: o número sobe em cima do inimigo. A cada 10, o dano sobe um pouco.',
      'Para voltar ao HUB, deslize para baixo 5 vezes seguidas.',
    ],
  },
  {
    id: 'noAr', titulo: 'Ataques no ar',
    acao: 'ataqueNoAr', textoDaAcao: 'Ataque no ar (toque, segure ou mergulhe)',
    linhas: [
      'No ar, os toques cortam e você cai bem devagar. Com facões, o 3º toque é um giro.',
      'Toque e depois segure no ar (facões): as lâminas descem em X e você cai rápido.',
      'Segurar no ar faz o golpe forte. Com o espadão, ele vira um mergulho com a lâmina.',
      'Deslizar para baixo no ar faz o mergulho com pancada em volta.',
    ],
  },
  {
    id: 'escalada', titulo: 'Escalar',
    acao: 'agarrar', textoDaAcao: 'Agarre numa parede',
    linhas: [
      'Corra contra uma parede alta para agarrar nela.',
      'Aponte para a parede para subir. O fôlego acaba se você ficar muito tempo pendurado.',
      'Solte o dedo para pular da parede para trás.',
    ],
  },
  {
    id: 'corpo', titulo: 'Corpos',
    acao: 'baterNoCorpo', textoDaAcao: 'Bata num corpo',
    linhas: [
      'Inimigo derrotado fica caído no chão.',
      'Bata no corpo para pegar os itens: cada golpe solta um.',
    ],
  },
];

export const VEZES_PARA_O_TUTORIAL = 3;
const MAXIMO_DE_LINHAS_NO_POPUP_DE_ACAO = 3; // as primeiras; a lista inteira fica em "Ver tutoriais"
const TEMPO_DO_FEITO = 700; // ms mostrando "Feito!" antes de sumir

const AVISO_DE_REVER = 'Você pode rever todos os tutoriais no menu principal, em "Ver tutoriais".';

let tutorialAberto = false;
let aoFecharOTutorial = null;

// O jogo fica parado enquanto isto for true (principal.js)
export function haTutorialAberto() {
  return tutorialAberto;
}

// Mostra o tutorial se este save ainda não viu e não pediu para pular. Devolve true se mostrou.
export function tentarMostrarTutorial(idDoTutorial) {
  const save = obterSaveAtual();
  if (!save?.tutoriais || save.tutoriais.pular || tutorialAberto) return false;
  if (save.tutoriais.vistos.includes(idDoTutorial)) return false;
  save.tutoriais.vistos.push(idDoTutorial);
  salvarAgora();
  mostrarTutorial(idDoTutorial, { comCaixaDePular: true });
  return true;
}

// Este save ainda vai ver este tutorial? (para não procurar a situação à toa a cada quadro)
export function aindaVaiVerTutorial(idDoTutorial) {
  const save = obterSaveAtual();
  return Boolean(save?.tutoriais && !save.tutoriais.pular && !save.tutoriais.vistos.includes(idDoTutorial));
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
  botaoPular.addEventListener('click', pularTutoriaisDeAcao);
}

// ---------- Pop-up de ação (não para o jogo) ----------

let tutorialDeAcaoAberto = null; // { id, acao, feitas }
let temporizadorDoFeito = 0;

// Mostra o pop-up de ação. comBotaoDePular: o botão "Pular tutoriais" (não aparece no tutorial dos combos)
export function mostrarPopupDeAcao({ titulo, linhas, textoDaAcao, feitas, total, comBotaoDePular = false }) {
  clearTimeout(temporizadorDoFeito);
  const popup = document.getElementById('popupDeAcao');
  document.getElementById('tituloDoPopupDeAcao').textContent = titulo;
  document.getElementById('linhasDoPopupDeAcao').replaceChildren(...linhas.map((texto) => {
    const item = document.createElement('li');
    item.textContent = texto;
    return item;
  }));
  document.getElementById('acaoDoPopupDeAcao').textContent = textoDaAcao;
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
  contagem.textContent = '●'.repeat(feitas) + '○'.repeat(Math.max(0, total - feitas)) + '  ' + feitas + '/' + total;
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
  document.getElementById('popupDeAcao').hidden = true;
  tutorialDeAcaoAberto = null;
}

// Missões: mostra o tutorial de ação se este save ainda não terminou ele. Devolve true se mostrou.
export function tentarMostrarTutorialDeAcao(idDoTutorial) {
  const save = obterSaveAtual();
  if (!save?.tutoriais || save.tutoriais.pular || tutorialDeAcaoAberto || tutorialAberto) return false;
  if (save.tutoriais.vistos.includes(idDoTutorial)) return false;
  const tutorial = TUTORIAIS.find((cada) => cada.id === idDoTutorial);
  if (!tutorial?.acao) return false;
  tutorialDeAcaoAberto = { id: tutorial.id, acao: tutorial.acao, feitas: 0 };
  mostrarPopupDeAcao({
    titulo: tutorial.titulo, linhas: tutorial.linhas.slice(0, MAXIMO_DE_LINHAS_NO_POPUP_DE_ACAO), textoDaAcao: tutorial.textoDaAcao + ' ' + VEZES_PARA_O_TUTORIAL + ' vezes',
    feitas: 0, total: VEZES_PARA_O_TUTORIAL, comBotaoDePular: true,
  });
  return true;
}

// A tela da missão avisa cada ação feita ('andar', 'golpe', 'pulo'...). Conta se for a do pop-up aberto.
export function registrarAcaoDoTutorial(acao) {
  const aberto = tutorialDeAcaoAberto;
  if (!aberto || aberto.acao !== acao || aberto.feitas >= VEZES_PARA_O_TUTORIAL) return;
  aberto.feitas += 1;
  atualizarContagemDoPopupDeAcao(aberto.feitas, VEZES_PARA_O_TUTORIAL);
  if (aberto.feitas < VEZES_PARA_O_TUTORIAL) return;
  const save = obterSaveAtual();
  if (save?.tutoriais && !save.tutoriais.vistos.includes(aberto.id)) {
    save.tutoriais.vistos.push(aberto.id);
    salvarAgora();
  }
  concluirPopupDeAcao(() => { tutorialDeAcaoAberto = null; });
}

// Botão "Pular tutoriais" do pop-up de ação: não mostra mais nenhum
function pularTutoriaisDeAcao() {
  const save = obterSaveAtual();
  if (save?.tutoriais) {
    save.tutoriais.pular = true;
    salvarAgora();
  }
  esconderPopupDeAcao();
}
