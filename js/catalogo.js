// Catálogo de bichos e chefes (versão 1.0.40, pedido do dono: "faça catálogos de mobs e chefes"; GDD
// 9.0.39): os textos das fichas e o que já foi descoberto. A tela é telaDoCatalogo.js; os modelos
// girando, retratosDoCatalogo.js; abre pela barra do menu, barraDoMenu.js.
// - Bicho: SILHUETA até ser apresentado; depois aparece; capturado, abre a ficha.
// - Chefe: SILHUETA até ser vencido; aí abre a ficha.
// No save: personagem.catalogo = { conhecidos: [ids], capturas: { id: n }, chefes: { NOME: { vezes, melhorTempo } } }
// conhecidos: os bichos apresentados antes de o catálogo existir (a ficha já vem aberta).
import { obterSaveAtual, salvarAgora, jaFoiApresentado } from './save.js';

// id: o do mob (mobs.js), que é também o do modelo no visualizador (telaDoVisualizador.js)
const COMBO_NA_MAO = 'Bata 4 vezes e, no 5º toque, gire: ';
const JOGADO = 'Acerta um inimigo e quica em mais um.';
export const BICHOS_DO_CATALOGO = [
  { id: 'peixe', nome: 'Peixe', contra: 'Para, enche a boca até virar uma bola e solta um jato de água que varre a frente dele, de um lado ao outro. Pule o jato, fique atrás dele ou se esconda atrás de uma pedra.', naMao: COMBO_NA_MAO + 'o jato dá a volta inteira. No mergulho, saem jatos para todos os lados.', jogado: JOGADO },
  { id: 'cavaloMarinho', nome: 'Cavalo-marinho', contra: 'Enche o peito e varre a frente dele com bolhas, uma de cada vez, de um lado ao outro. Passe entre elas e pegue-o quando parar.', naMao: COMBO_NA_MAO + 'uma roda de bolhas se abre. No mergulho, as bolhas saltam do chão.', jogado: JOGADO },
  { id: 'polvo', nome: 'Polvo', contra: 'Ergue os tentáculos e gira soltando gotas de tinta para todos os lados. Se uma acertar, tudo fica escuro por 3 segundos. Fique longe: quanto mais longe, maiores os vãos.', naMao: COMBO_NA_MAO + 'a tinta sai em espiral. No mergulho, vira uma poça. O bicho atingido fica 3 segundos sem atacar.', jogado: JOGADO },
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
