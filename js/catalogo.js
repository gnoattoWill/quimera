// Catálogo de bichos e chefes (versão 1.0.40, pedido do dono: "faça catálogos de mobs e chefes"; GDD
// 9.0.39): os textos das fichas e o que já foi descoberto. A tela é telaDoCatalogo.js; os modelos
// girando, retratosDoCatalogo.js; o livro em casa, hub.js.
// - Bicho: SILHUETA até ser apresentado; depois aparece; capturado, abre a ficha.
// - Chefe: SILHUETA até ser vencido; aí abre a ficha.
// No save: personagem.catalogo = { conhecidos: [ids], capturas: { id: n }, chefes: { NOME: { vezes, melhorTempo, derrotas } } }
// conhecidos: os bichos apresentados antes de o catálogo existir (a ficha já vem aberta).
import { obterSaveAtual, salvarAgora, jaFoiApresentado } from './save.js';

// id: o do mob (mobs.js), que é também o do modelo no visualizador (telaDoVisualizador.js)
// jogado e deRoupa: só os 5 das ilhas (versão 1.0.72)
export const BICHOS_DO_CATALOGO = [
  { id: 'peixe', nome: 'Peixe', contra: 'Vive se debatendo. Quando se dobra todo, vai se jogar de um lado para o outro, 2 vezes, espirrando escamas.', naMao: 'Você bate com ele, segurando pelo rabo.', jogado: 'Acerta um inimigo e quica em mais um.', deRoupa: 'Gorro: ataca 25% mais rápido.' },
  { id: 'sapoSaltador', nome: 'Sapo saltador', contra: 'Agacha e dá 3 saltos em cima de você. O último espirra uma roda de lodo.', naMao: 'Montaria: salta no inimigo e bate em quem estiver em volta.' },
  { id: 'caranguejo', nome: 'Caranguejo', contra: 'Corre de lado, abre as pinças e belisca 3 vezes, soltando conchas para os lados.', naMao: 'Montaria: dispara de lado e atropela.', jogado: 'Gruda no inimigo e belisca por 4 segundos.', deRoupa: 'Tiara de pinças: segura 1 golpe e volta em 20 segundos.' },
  { id: 'polvo', nome: 'Polvo', contra: 'Levanta os tentáculos e gira, soltando tinta em espiral.', naMao: 'Montaria: gira e acerta todos em volta.', jogado: 'Espirra tinta: quem estiver perto fica lento por 3 segundos.', deRoupa: 'Touca: captura de mais longe.' },
  { id: 'estrelaDoMar', nome: 'Estrela-do-mar', contra: 'Fica de pé e se joga girando, quicando pela ilha. Cada quique solta estrelinhas.', naMao: 'Você joga, ela quica em até 2 inimigos e volta.' },
  { id: 'aguaViva', nome: 'Água-viva', contra: 'Pisca e dá um choque em volta 3 vezes, com rodas de faíscas.', naMao: 'Choque forte que alcança longe, mas ela dura pouco.', jogado: 'Dá um choque em todos em volta.', deRoupa: 'Touquinha: cada 5º golpe solta um raio.' },
  { id: 'arraia', nome: 'Arraia', contra: 'Levanta o rabo e ataca 3 vezes, disparando ferrões rápidos.', naMao: 'Prancha de surfe: cada toque desliza e atropela.', jogado: 'Vai e volta como bumerangue, batendo na ida e na volta.', deRoupa: 'Capinha: corre 15% mais rápido e plana no pulo.' },
  { id: 'cavaloMarinho', nome: 'Cavalo-marinho', contra: 'Enche o peito e sopra bolhas que prendem você, com gotas em curva dos lados.', naMao: 'Sopra bolhas que prendem o inimigo por 2 segundos.' },
];

// id: o do modelo no visualizador; chave: o nome da ficha de chefes.js; ataques: [nome, aviso]
export const CHEFES_DO_CATALOGO = [
  {
    id: 'tamarutaca', chave: 'TAMARUTACA', nome: 'Tamarutaca', ilha: 'Ilha Tropical',
    ataques: [['Um-dois', 'ergue as luvas e balança'], ['Soco-canhão', 'socos rápidos; depois recua um braço e treme'], ['Investida', 'abaixa a cabeça e raspa a areia'], ['Terremoto (fúria)', 'levanta as duas luvas'], ['Paredão (fúria)', 'agacha de braços abertos'], ['Temporal de socos (fase final)', 'joga as duas luvas para trás']],
    dica: 'Cada soco solta uma onda de areia: olhe para onde a luva aponta e saia da frente, ou pule. Depois da investida ela fica tonta, e aí tudo dói o dobro.',
  },
  {
    id: 'peixeLeao', chave: 'PEIXE-LEÃO', nome: 'Peixe-leão', ilha: 'Recife de coral',
    ataques: [['Leque', 'abre os espinhos'], ['Roda', 'encolhe rente ao chão'], ['Investida', 'dobra as nadadeiras e balança o rabo'], ['Veneno', 'ergue a frente'], ['Chuva de espinhos (fúria)', 'espinhos para o alto'], ['Espiral (fúria)', 'empina com o leque aberto'], ['Jaula de espinhos (fase final)', 'todos os espinhos em pé']],
    dica: 'Ande pelos vãos dos espinhos e espere a investida: é depois dela que ele fica tonto. Se bater num coqueiro, é na hora.',
  },
  {
    id: 'moreia', chave: 'MOREIA', nome: 'Moreia', ilha: 'Ilha Vulcânica',
    ataques: [['Bote', 'recua a cabeça e treme'], ['Rabada', 'ri de longe e balança o rabo'], ['Caçada (fúria)', '3 buracos avisam em sequência'], ['Vulcões do covil (fase final)', 'todos os buracos soltam fumaça']],
    dica: 'O buraco solta fumaça antes de ela sair. É depois do bote que ela fica esticada e tonta: tenha um bicho na mão.',
  },
  {
    id: 'focaLeopardo', chave: 'FOCA-LEOPARDO', nome: 'Foca-leopardo', ilha: 'Ilha de Gelo',
    ataques: [['Deslize', 'deita de barriga e recua'], ['Mordida', 'ergue o pescoço'], ['Sopro de gelo', 'enche o peito'], ['Rabada na neve', 'levanta o rabo'], ['Estalactites (fúria)', 'urra para o alto'], ['Nevasca (fase final)', 'enche o peito com o pescoço erguido']],
    dica: 'Na neve da beira você não escorrega. Ela só fica tonta depois do deslize ou da mordida.',
  },
  {
    id: 'tamboril', chave: 'TAMBORIL', nome: 'Tamboril', ilha: 'Abismo',
    soDepoisDaChegada: true, // a ilha dele só entra no sorteio depois da 1ª chegada à macaquinha
    ataques: [['Isca', 'apaga a luz e some; ela volta parecendo um cogumelo'], ['Mordida', 'os olhos abrem'], ['Bote', 'a luz da testa pisca'], ['Roda de luzes', 'ergue a frente'], ['Apagão (fúria)', '5 luzes em volta: a dele tem olhos e dentes'], ['Carrossel de luzes (fase final)', 'ergue a frente e pisca']],
    dica: 'Um golpe nos cogumelos e corais acende a ilha. No bote, faça ele bater numa planta ou pedra: fica tonto na hora.',
  },
  {
    id: 'crocodilo', chave: 'CROCODILO-MARINHO', nome: 'Crocodilo-marinho', ilha: 'Mangue',
    soDepoisDaChegada: true,
    ataques: [['Emboscada', 'some na lama; bolhas e dois olhos aparecem na poça de onde ele salta'], ['Rabada', 'dá as costas e ergue o rabo'], ['Giro da morte', 'encolhe de boca aberta e balança'], ['Chuva de lama (fúria)', 'urra para o alto; sombras no chão'], ['Redemoinho de lama (fase final)', 'encolhe com o rabo erguido e gira']],
    dica: 'Fique na frente de um nó de raiz: se ele bater nele rolando, fica mais tempo tonto.',
  },
  {
    id: 'kraken', chave: 'KRAKEN', nome: 'Kraken', ilha: 'Cemitério de navios',
    ataques: [['Tentáculo', 'sombra vermelha no convés'], ['Cabeçada (fase 2)', 'ergue a cabeça sobre uma sombra vermelha'], ['Espiral, leques e chuva de nanquim', 'incha e joga a cabeça para trás'], ['Quebra do convés (fase 3)', 'as tábuas piscam em vermelho'], ['Cortinas de nanquim (fase 3)', 'o mar espirra dos dois lados'], ['Bombas de tinta (fase 4)', 'uma luz acende no escuro'], ['Cotos furiosos (fase final)', 'o mar espirra onde havia um tentáculo']],
    dica: 'Tentáculo tonto: toque para arrancar. Saia da sombra da cabeçada, que ele fica tonto, e aí tudo dói o dobro. Corra e bata.',
  },
];
export const TOTAL_DO_CATALOGO = BICHOS_DO_CATALOGO.length + CHEFES_DO_CATALOGO.length;

// Save de antes do catálogo: o que já foi apresentado entra como conhecido
function lerCatalogo() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.catalogo ??= { conhecidos: BICHOS_DO_CATALOGO.map((bicho) => bicho.id).filter(jaFoiApresentado), capturas: {}, chefes: {} };
  // Versão 1.0.61: o peixe entrou no lugar do peixe-espada e herda as capturas dele
  const { capturas, conhecidos } = save.catalogo;
  if (capturas.peixeEspada) capturas.peixe = (capturas.peixe ?? 0) + capturas.peixeEspada;
  delete capturas.peixeEspada;
  const lugarDoAntigo = conhecidos.indexOf('peixeEspada');
  if (lugarDoAntigo >= 0) conhecidos[lugarDoAntigo] = 'peixe';
  return save.catalogo;
}
// Chama antes de qualquer apresentação nova, para não contar como conhecido o que veio depois
export const prepararCatalogo = () => Boolean(lerCatalogo());

export const contarCapturas = (id) => lerCatalogo()?.capturas[id] ?? 0;
export const lerFeitosContraOChefe = (chave) => lerCatalogo()?.chefes[chave] ?? { vezes: 0, melhorTempo: null };
export const bichoFoiVisto = (id) => jaFoiApresentado(id) || bichoEstaAberto(id);
export const bichoEstaAberto = (id) => contarCapturas(id) > 0 || Boolean(lerCatalogo()?.conhecidos.includes(id));
export const chefeEstaAberto = (chave) => lerFeitosContraOChefe(chave).vezes > 0 || Boolean(obterSaveAtual()?.perolas?.conquistas.includes('chefe-' + chave));
export const contarDescobertos = () => BICHOS_DO_CATALOGO.filter((bicho) => bichoEstaAberto(bicho.id)).length
  + CHEFES_DO_CATALOGO.filter((chefe) => chefeEstaAberto(chefe.chave)).length;

export function registrarCaptura(id) {
  const catalogo = lerCatalogo();
  if (!catalogo) return;
  catalogo.capturas[id] = (catalogo.capturas[id] ?? 0) + 1;
  salvarAgora();
}
// segundos: da luta, sem a apresentação
export function registrarChefeVencido(chave, segundos) {
  const catalogo = lerCatalogo();
  if (!catalogo) return;
  const feitos = lerFeitosContraOChefe(chave);
  const { vezes, melhorTempo } = feitos;
  catalogo.chefes[chave] = { ...feitos, vezes: vezes + 1, melhorTempo: melhorTempo === null ? segundos : Math.min(melhorTempo, segundos) };
  salvarAgora();
}
// Quantas vezes o chefe derrotou o jogador (versão 1.0.41: as dicas do Papagaio usam)
export function registrarDerrotaParaOChefe(chave) {
  const catalogo = lerCatalogo();
  if (!catalogo) return;
  const feitos = lerFeitosContraOChefe(chave);
  catalogo.chefes[chave] = { ...feitos, derrotas: (feitos.derrotas ?? 0) + 1 };
  salvarAgora();
}
