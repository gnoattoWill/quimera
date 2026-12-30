// Catálogo de bichos e chefes (versão 1.0.40, pedido do dono: "faça catálogos de mobs e chefes"; GDD
// 9.0.39): os textos das fichas e o que já foi descoberto. A tela é telaDoCatalogo.js; os modelos
// girando, retratosDoCatalogo.js; abre pela barra do menu, barraDoMenu.js.
// - Bicho: SILHUETA até ser apresentado; depois aparece; capturado, abre a ficha.
// - Chefe: SILHUETA até ser vencido; aí abre a ficha.
// No save: personagem.catalogo = { conhecidos: [ids], capturas: { id: n }, chefes: { NOME: { vezes, melhorTempo } } }
// conhecidos: os bichos apresentados antes de o catálogo existir (a ficha já vem aberta).
import { LISTA_DE_BICHOS } from './bichosDasIlhas.js';
import { obterSaveAtual, salvarAgora, jaFoiApresentado } from './save.js';

// id: o do mob (mobs.js), que é também o do modelo no visualizador (telaDoVisualizador.js)
const COMBO_NA_MAO = 'Bata 4 vezes e, no 5º toque, gire: ';
const JOGADO = 'Acerta um inimigo e quica em mais um.';
const TEXTOS_DO_GOLPE = {
  jato: {
    contra: ', e solta um jato de água que varre a frente dele, de um lado ao outro. Pule o jato, fique atrás dele ou se esconda atrás de uma pedra.',
    naMao: 'o jato dá a volta inteira. No mergulho, a água espirra em volta.',
  },
  bolhas: {
    contra: ', e varre a frente dele com bolhas, uma de cada vez, de um lado ao outro. Passe entre elas e pegue-o quando parar.',
    naMao: 'uma roda de bolhas se abre. No mergulho, as bolhas saltam do chão.',
  },
  leque: {
    contra: ', e sopra cinco bolhas abertas em leque. O leque seguinte passa nos vãos do primeiro: fique num vão e depois troque para o do lado.',
    naMao: 'saem duas rodas de bolhas, uma nos vãos da outra. No mergulho, as bolhas saltam do chão.',
  },
  laminas: {
    contra: ', e solta duas lâminas de vento, que se abrem, se cruzam onde você estava e voltam. Saia dali e deixe-as passar. Tonto, ele cai no chão.',
    naMao: 'seis lâminas se abrem em redemoinho. No mergulho, são oito.',
  },
  morteiro: {
    contra: ', e cospe bolas de fogo para o alto. Cada círculo vermelho mostra onde uma vai cair: saia de dentro dele.',
    naMao: 'as bolas de fogo caem em volta de você. No mergulho, caem mais.',
  },
  rachadura: {
    contra: ', e bate no chão: uma rachadura de fogo corre reto até você. Pule por cima ou dê um passo para o lado.',
    naMao: 'as rachaduras se abrem para todos os lados. No mergulho, vão mais longe.',
  },
  raio: {
    contra: '. Uma linha vermelha mostra por onde o raio do olho vai passar: saia de cima dela. Ele atira mais de uma vez. Tonto, cai no chão.',
    naMao: 'quatro raios giram com você. No mergulho, são oito.',
  },
  catavento: {
    contra: ', e gira soltando três braços de lascas de gelo, como um cata-vento. Fique entre dois braços e ande junto com o giro.',
    naMao: 'os três braços de lascas giram com você. No mergulho, elas saltam do chão.',
  },
  olhos: {
    contra: '. Os olhos aparecem em volta dele e partem um a um para onde você estiver. Não pare de andar até o último sair.',
    naMao: 'uma roda de olhos se abre. No mergulho, eles saltam do chão.',
  },
  bolaDeGelo: {
    contra: ', e cospe uma bola de gelo até onde você estava. Ela estoura em 6 lascas: afaste-se e fique entre elas. Tonto, ele cai no chão.',
    naMao: 'quatro bolas de gelo estouram em lascas. No mergulho, só as lascas, em volta toda.',
  },
  choque: {
    contra: '. Um anel elétrico se abre pelo chão, para todos os lados: pule por cima dele.',
    naMao: 'o anel se abre em volta de você. No mergulho, vai mais longe.',
  },
  muro: {
    contra: ', e um muro de pedras avança com um buraco. As marcas vermelhas mostram onde há pedra: corra para o buraco, ou pule.',
    naMao: 'as pedras se abrem para todos os lados. No mergulho, vão mais longe.',
  },
  bolhaGrande: {
    contra: ', e solta uma bolha enorme, que segue você devagar e estoura em cruz. Leve-a para longe e, quando ela estourar, não fique bem na frente dela.',
    naMao: 'quatro bolhas grandes estouram em outras menores. No mergulho, as bolhas saltam do chão.',
  },
  balaDeCanhao: {
    contra: ', e solta uma bala de canhão, que rola e quica nas bordas. Saia da frente e olhe para onde ela volta, ou pule.',
    naMao: 'doze balas rolam para todos os lados e quicam. No mergulho, também.',
  },
  chuva: {
    contra: ', e manda uma nuvem que chove andando na sua direção. Saia de lado: pular não adianta. Tonto, ele cai no chão.',
    naMao: 'a chuva se abre em volta de você. No mergulho, vai mais longe.',
  },
  tinta: {
    contra: ', e solta gotas de tinta para todos os lados. Se uma acertar, tudo fica escuro por 3 segundos. Fique longe: quanto mais longe, maiores os vãos. Tonto, ele cai no chão.',
    naMao: 'a tinta sai em espiral. No mergulho, vira uma poça. O bicho atingido fica 3 segundos sem atacar.',
  },
};
// Os das ilhas (bichosDasIlhas.js). As capturas dos de antes (peixe, cavaloMarinho, polvo) continuam no save e nos marcos
export const BICHOS_DO_CATALOGO = LISTA_DE_BICHOS.map(({ id, nome, golpe, aviso }) => ({
  id, nome, contra: aviso + TEXTOS_DO_GOLPE[golpe].contra, naMao: COMBO_NA_MAO + TEXTOS_DO_GOLPE[golpe].naMao, jogado: JOGADO,
}));

// id: o do modelo no visualizador; chave: o nome da ficha de chefes.js; ataques: [nome, aviso]
export const CHEFES_DO_CATALOGO = [
  {
    id: 'tamarutaca', chave: 'TAMARUTACA', nome: 'Tamarutaca', ilha: 'Ilha Tropical',
    ataques: [['Investida', 'abaixa a cabeça e raspa a areia'], ['Um-dois (de perto)', 'ergue as luvas e balança'], ['Soco de ar', 'leva as duas luvas para trás; uma linha vermelha mostra a mira'], ['Bolhas paradas', 'agacha e olha para o céu'], ['Auréola (fúria)', 'linhas douradas saem dela pelo chão'], ['Ondas que se cruzam (fúria)', 'ergue as duas luvas']],
    dica: 'Do muro de ondas, passe pelo buraco. Quando as bolhas tremerem, corra para o lado. Na auréola, ande junto com o vão. Depois da investida ela fica atordoada: é a melhor hora de bater.',
  },
  {
    id: 'moreia', chave: 'MOREIA', nome: 'Moreia', ilha: 'Ilha Vulcânica',
    ataques: [['Agulha e linha', 'uma linha vermelha no chão mostra o salto; a rosa, o seguinte'], ['Flor', 'recua a cabeça de boca aberta'], ['Chicotada (de perto)', 'ergue o rabo, com um círculo vermelho em volta'], ['Três bocas (fúria)', 'as três recuam a cabeça'], ['A cor que sobe (fúria)', 'três pedras com um anel branco aparecem no chão']],
    dica: 'O buraco solta fumaça antes de ela sair. Fique longe das linhas, passe entre as pétalas e suba numa pedra antes de a cor chegar. Depois do golpe a cabeça fica de fora por 2 segundos.',
  },
  {
    id: 'focaLeopardo', chave: 'FOCA-LEOPARDO', nome: 'Foca-leopardo', ilha: 'Ilha de Gelo',
    ataques: [['Espiral que fecha', 'deita de barriga; um anel branco no chão mostra o meio'], ['Bumerangue de gelo', 'recua o pescoço; linhas vermelhas mostram o caminho'], ['Rabada (de perto)', 'levanta o rabo, com um círculo vermelho em volta'], ['Mergulho (fúria)', 'ergue o pescoço, com uma sombra embaixo'], ['Nevasca de olhos (fúria)', 'enche o peito']],
    dica: 'Na espiral, fique no meio: fora dela só há espinhos. As lâminas se cruzam onde você estava: dê uns passos para a frente. No mergulho, corra até a rachadura parar e saia de cima.',
  },
  {
    id: 'tamboril', chave: 'TAMBORIL', nome: 'Tamboril', ilha: 'Abismo',
    soDepoisDaChegada: true, // a ilha dele só aparece depois da 1ª chegada à macaquinha
    ataques: [['Farol', 'tudo escurece e a banana pisca'], ['Bananas falsas', 'recua e a banana pisca'], ['Bocada (de perto)', 'fecha a boca e recua, com um cone vermelho na frente'], ['Redemoinho (fúria)', 'fica de pé; anéis claros se fecham em volta dele'], ['Mandíbula (fúria)', 'abre a boca; linhas vermelhas cruzam o chão']],
    dica: 'A luz do farol não machuca: pule os dentes que vêm atrás dela. Das cinco bananas, a que não balança é de verdade e cura. Na mandíbula, fique na faixa sem linha vermelha.',
  },
  {
    id: 'crocodilo', chave: 'CROCODILO-MARINHO', nome: 'Crocodilo-marinho', ilha: 'Ilha Tropical (raro)',
    ataques: [['Emboscada', 'some na lama; bolhas e dois olhos aparecem na poça de onde ele salta'], ['Rabada', 'dá as costas e ergue o rabo'], ['Giro da morte', 'encolhe de boca aberta e balança'], ['Chuva de lama (fúria)', 'urra para o alto; sombras no chão'], ['Redemoinho de lama (fase final)', 'encolhe com o rabo erguido e gira']],
    dica: 'Fique na frente de uma pedra: se ele bater nela rolando, o giro acaba na hora.',
  },
  // Os minichefes (versão 1.2.10)
  {
    id: 'baiacu', chave: 'BAIACU-ANCIÃO', nome: 'Baiacu-ancião', ilha: 'Ilha Tropical (raro)',
    ataques: [['Quique', 'encolhe e treme; a mancha vermelha mostra onde ele cai'], ['Bolhas em cruz', 'encolhe e treme; cada alvo tem uma cruz'], ['Inflada (de perto)', 'prende o ar, com um círculo vermelho em volta']],
    dica: 'Cada queda solta um anel de espinhos com um vão: ande até ele, ou pule. Nas bolhas, fique na diagonal da cruz.',
  },
  {
    id: 'fornalha', chave: 'CARANGUEJO-CHAMINÉ', nome: 'Caranguejo-chaminé', ilha: 'Ilha Vulcânica (raro)',
    ataques: [['Xadrez', 'a chama encolhe; metade dos blocos pisca em rosa'], ['Colunas de cor', 'a chama encolhe; um alvo rosa embaixo de você'], ['Portinhola (de perto)', 'um cone rosa na frente dele']],
    dica: 'No xadrez, troque de bloco quando o fogo apagar. Nas colunas, corra em curva. De perto, ataque pelos lados.',
  },
  {
    id: 'morsa', chave: 'MORSA-CEGA', nome: 'Morsa-cega', ilha: 'Ilha de Gelo (raro)',
    ataques: [['Muros', 'o olho da testa abre; três muros de gelo avançam'], ['Cerca de gelo', 'o olho da testa abre; as pontas caem em volta de você'], ['Presas no chão (de perto)', 'um cone vermelho na frente dela']],
    dica: 'O buraco de cada muro escorrega: mire onde ele vai estar. Da cerca, saia antes de fechar. De perto, dê a volta nela.',
  },
  {
    id: 'sombrinha', chave: 'LULA-SOMBRINHA', nome: 'Lula-sombrinha', ilha: 'Abismo (raro)',
    soDepoisDaChegada: true,
    ataques: [['Vai e volta', 'fecha a capa; cinco braços de tiros se abrem e voltam'], ['Olhos no escuro', 'fecha a capa e tudo escurece; um risco mostra a mira de cada olho'], ['Capa fechada (de perto)', 'fecha a capa, com um círculo vermelho em volta']],
    dica: 'Ande com o vão entre os braços. Cada olho mira onde você estava: um passo para o lado basta.',
  },
  {
    id: 'martelo', chave: 'MARTELO-ÂNCORA', nome: 'Martelo-âncora', ilha: 'Cemitério de navios (raro)',
    soDepoisDaChegada: true,
    ataques: [['Corrente', 'a âncora gira na corrente; o tracejado vermelho mostra por onde ela passa'], ['Barris', 'riscos roxos dos dois lados; os barris rolam de um para o outro'], ['Cabeçada (de perto)', 'uma faixa vermelha na frente dele']],
    dica: 'A âncora varre ora perto, ora longe: fique onde não há tracejado. Vencido ele, o Kraken sobe: guarde vida.',
  },
  {
    id: 'kraken', chave: 'KRAKEN', nome: 'Kraken', ilha: 'Cemitério de navios',
    ataques: [['Faixas', 'filas do convés piscam em vermelho'], ['Peteleco', 'um tentáculo deita de lado, e a beira perto dele pisca'], ['Entulho', 'marcas redondas onde os barris vão cair'], ['Olhar (fase 2)', 'os olhos acendem; o risco no chão explode depois'], ['Abraço (fase 2)', 'faixas de um lado ao outro do convés'], ['Vagalhão (fase 3)', 'ele se debruça; cada onda tem um vão'], ['Quebrar o navio (fase 3)', 'o convés pisca; os anéis dourados mostram o que fica']],
    dica: 'O tentáculo que bate fica preso: bata nele. Na cabeça, só chega bicho arremessado.',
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
// Conta também os bichos que já saíram do jogo
export const contarTodasAsCapturas = () => Object.values(lerCatalogo()?.capturas ?? {}).reduce((soma, quantas) => soma + quantas, 0);
export const lerFeitosContraOChefe = (chave) => lerCatalogo()?.chefes[chave] ?? { vezes: 0, melhorTempo: null };
export const bichoFoiVisto = (id) => jaFoiApresentado(id) || bichoEstaAberto(id);
export const bichoEstaAberto = (id) => contarCapturas(id) > 0 || Boolean(lerCatalogo()?.conhecidos.includes(id));
export const chefeEstaAberto = (chave) => lerFeitosContraOChefe(chave).vezes > 0 || Boolean(obterSaveAtual()?.chefesDeAntes?.includes(chave));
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
