// Catálogo de bichos e chefes (versão 1.0.40, pedido do dono: "faça catálogos de mobs e chefes"; GDD
// 9.0.39): os textos das fichas e o que já foi descoberto. A tela é telaDoCatalogo.js; os modelos
// girando, retratosDoCatalogo.js; abre pela barra do menu, barraDoMenu.js.
// - Bicho: SILHUETA até ser apresentado; depois aparece; capturado, abre a ficha.
// - Chefe: SILHUETA até ser vencido; aí abre a ficha.
// No save: personagem.catalogo = { conhecidos: [ids], capturas: { id: n }, chefes: { NOME: { vezes, melhorTempo } } }
// conhecidos: os bichos apresentados antes de o catálogo existir (a ficha já vem aberta).
import { obterSaveAtual, salvarAgora, jaFoiApresentado } from './save.js';

// id: o do mob (mobs.js), que é também o do modelo no visualizador (telaDoVisualizador.js)
export const BICHOS_DO_CATALOGO = [
  { id: 'peixe', nome: 'Peixe', contra: 'Se dobra todo e varre a frente dele com bolhas, uma de cada vez, de um lado ao outro. Passe entre elas e pegue-o quando parar.', naMao: 'Você bate com ele, segurando pelo rabo.', especial: 'Leque de bolhas para a frente.', jogado: 'Acerta um inimigo e quica em mais um.', deRoupa: 'Gorro de peixe. Só enfeite.' },
  { id: 'baiacu', nome: 'Baiacu', contra: 'Incha até virar uma bola de espinhos e solta bolhas dando uma volta inteira. Fique longe: quanto mais longe, maiores os vãos.', naMao: 'Você bate com ele, segurando pelo rabo.', especial: 'Incha e solta bolhas em toda a volta.', jogado: 'Acerta um inimigo e quica em mais um.', deRoupa: 'Gorro de baiacu, com espinhos. Só enfeite.' },
  { id: 'peixePalhaco', nome: 'Peixe-palhaço', contra: 'Sopra bolhas em curva pelos dois lados, que se fecham na sua frente. Ande para um dos lados antes de elas se encontrarem.', naMao: 'Você bate com ele, segurando pelo rabo.', especial: 'Duas fileiras de bolhas que se fecham na frente.', jogado: 'Acerta um inimigo e quica em mais um.', deRoupa: 'Gorro de peixe-palhaço. Só enfeite.' },
  { id: 'piranha', nome: 'Piranha', contra: 'Solta poucas bolhas vermelhas, que viram atrás de você até estourar. Corra em curva, passe por trás de uma pedra ou espere o tempo delas acabar.', naMao: 'Você bate com ele, segurando pelo rabo.', especial: 'Bolhas que perseguem o inimigo mais perto.', jogado: 'Acerta um inimigo e quica em mais um.', deRoupa: 'Gorro de piranha. Só enfeite.' },
  { id: 'peixeBorboleta', nome: 'Peixe-borboleta', contra: 'Solta bolhas rápidas e lentas em volta dele, que viram uma flor. Espere as rápidas passarem e entre pelo vão das lentas.', naMao: 'Você bate com ele, segurando pelo rabo.', especial: 'Uma flor de bolhas em volta de você.', jogado: 'Acerta um inimigo e quica em mais um.', deRoupa: 'Gorro de peixe-borboleta. Só enfeite.' },
  { id: 'bochechudo', nome: 'Bochechudo', contra: 'Para, enche a boca até virar uma bola e solta um jato de água que varre a frente dele, de um lado ao outro. Pule o jato, fique atrás dele ou se esconda atrás de uma pedra.', naMao: 'Você bate com ele, segurando pelo rabo.', especial: 'Um jato de água para a frente.', jogado: 'Acerta um inimigo e quica em mais um.', deRoupa: 'Gorro de bochechudo. Só enfeite.' },
];

// id: o do modelo no visualizador; chave: o nome da ficha de chefes.js; ataques: [nome, aviso]
export const CHEFES_DO_CATALOGO = [
  {
    id: 'tamarutaca', chave: 'TAMARUTACA', nome: 'Tamarutaca', ilha: 'Ilha Tropical',
    ataques: [['Investida', 'abaixa a cabeça e raspa a areia'], ['Um-dois', 'ergue as luvas e balança'], ['Rajada de socos', 'leva as duas luvas para trás e treme'], ['Chuva de socos', 'agacha e olha para o céu']],
    dica: 'Na rajada, passe entre as ondas de choque ou pule. Na chuva, saia de cima das sombras. Saia da frente da investida: depois dela, a Tamarutaca fica atordoada, e é a melhor hora de bater.',
  },
  {
    id: 'moreia', chave: 'MOREIA', nome: 'Moreia', ilha: 'Ilha Vulcânica',
    ataques: [['Bote', 'recua a cabeça e treme'], ['Rabada', 'ri de longe e balança o rabo'], ['Caçada (fúria)', '3 buracos avisam em sequência'], ['Vulcões do covil (fase final)', 'todos os buracos soltam fumaça']],
    dica: 'O buraco solta fumaça antes de ela sair. Depois do bote ela fica esticada um instante: tenha um bicho na mão.',
  },
  {
    id: 'focaLeopardo', chave: 'FOCA-LEOPARDO', nome: 'Foca-leopardo', ilha: 'Ilha de Gelo',
    ataques: [['Deslize', 'deita de barriga e recua'], ['Mordida', 'ergue o pescoço'], ['Sopro de gelo', 'enche o peito'], ['Rabada na neve', 'levanta o rabo'], ['Estalactites (fúria)', 'urra para o alto'], ['Nevasca (fase final)', 'enche o peito com o pescoço erguido']],
    dica: 'Na neve da beira você não escorrega. No deslize, saia da linha dela e bata quando ela parar.',
  },
  {
    id: 'tamboril', chave: 'TAMBORIL', nome: 'Tamboril', ilha: 'Abismo',
    soDepoisDaChegada: true, // a ilha dele só aparece depois da 1ª chegada à macaquinha
    ataques: [['Isca', 'apaga a luz e some; ela volta parecendo um cogumelo'], ['Mordida', 'os olhos abrem'], ['Bote', 'a luz da testa pisca'], ['Roda de luzes', 'ergue a frente'], ['Apagão (fúria)', '5 luzes em volta: a dele tem olhos e dentes'], ['Carrossel de luzes (fase final)', 'ergue a frente e pisca']],
    dica: 'Um golpe nos cogumelos e corais acende a ilha. No bote, faça ele bater numa planta ou pedra: ele para ali.',
  },
  {
    id: 'crocodilo', chave: 'CROCODILO-MARINHO', nome: 'Crocodilo-marinho', ilha: 'Ilha Tropical',
    ataques: [['Emboscada', 'some na lama; bolhas e dois olhos aparecem na poça de onde ele salta'], ['Rabada', 'dá as costas e ergue o rabo'], ['Giro da morte', 'encolhe de boca aberta e balança'], ['Chuva de lama (fúria)', 'urra para o alto; sombras no chão'], ['Redemoinho de lama (fase final)', 'encolhe com o rabo erguido e gira']],
    dica: 'Fique na frente de uma pedra: se ele bater nela rolando, o giro acaba na hora.',
  },
  {
    id: 'kraken', chave: 'KRAKEN', nome: 'Kraken', ilha: 'Cemitério de navios',
    ataques: [['Tentáculo', 'sombra vermelha no convés'], ['Cabeçada (fase 2)', 'ergue a cabeça sobre uma sombra vermelha'], ['Espiral, leques e chuva de nanquim', 'incha e joga a cabeça para trás'], ['Quebra do convés (fase 3)', 'as tábuas piscam em vermelho'], ['Cortinas de nanquim (fase 3)', 'o mar espirra dos dois lados'], ['Bombas de tinta (fase 4)', 'uma luz acende no escuro'], ['Cotos furiosos (fase final)', 'o mar espirra onde havia um tentáculo']],
    dica: 'Tentáculo tonto: toque para arrancar. Saia da sombra da cabeçada, corra e bata.',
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
