// Decoração de casa (versão 1.0.46, etapa R10; GDD 9.0.45 e 9.0.56): o que se compra e o que já é dele.
// Comprado é para sempre; mudar de lugar e guardar é de graça. Só visual, sem poder nenhum.
// Desde a versão 1.0.56 quase tudo é solto: fica onde o jogador quiser, numa grade (gradeDosEnfeites.js),
// e cabem vários ao mesmo tempo. Fixos, um por lugar: o telhado e o varal.
// Os modelos são modelosDaDecoracao.js e modelosDoQuarto.js; a tela, telaDeDecoracao.js; as pérolas, perolas.js.
// No save: personagem.decoracao = { comprados: [ids], montados: { lugar: id } (os fixos),
//   arrumados: { 'fonte#1': { coluna, linha, giro } } (os soltos que estão à vista) }
import { obterSaveAtual, salvarAgora } from './save.js';
import { contarPerolasLivres, registrarGasto } from './perolas.js';

// Fixos: semNada é o nome da opção de graça; enquadre, para onde a câmera olha (x, altura, z em volta do
// meio da ilha), de que distância e de que lado (giro: 0 = do sul, positivo = do leste).
// Soltos: superficie é a grade onde ficam; inicio, perto de onde aparecem ([x, z], ou [x, y] na parede).
// Cada opção: tamanho em quadradinhos [largura, fundo]; centro, onde fica o meio do modelo; solidos,
// círculos que bloqueiam o macaquinho [x, z, raio]; quantidade, quantos vêm numa compra (sem nada: 1)
const CANTEIRO = { tamanho: [2, 1], centro: [0, 0], quantidade: 3, solidos: [[-0.45, 0, 0.45], [0.45, 0, 0.45]] };
export const LUGARES_DA_DECORACAO = [
  {
    id: 'jardim', nome: 'Jardim', superficie: 'ilha', inicio: [-9, 0],
    opcoes: [{ id: 'flores', nome: 'Flores', preco: 2, ...CANTEIRO }, { id: 'abacaxis', nome: 'Abacaxis', preco: 2, ...CANTEIRO }, { id: 'girassois', nome: 'Girassóis', preco: 4, ...CANTEIRO }],
  },
  {
    id: 'praia', nome: 'Praia', superficie: 'ilha', inicio: [-2.6, -3.2],
    opcoes: [
      { id: 'guardaSol', nome: 'Guarda-sol', preco: 2, tamanho: [3, 3], centro: [-0.27, 0], solidos: [[0, 0, 0.25], [-0.9, 0.45, 0.5]] },
      { id: 'casteloDeAreia', nome: 'Castelo de areia', preco: 4, tamanho: [3, 2], centro: [-0.1, 0.03], solidos: [[0, 0, 0.9]] },
      { id: 'barquinho', nome: 'Barquinho', preco: 4, tamanho: [2, 2], centro: [0.4, 0.27], solidos: [[0.8, 0.1, 0.85]] },
    ],
  },
  {
    id: 'praca', nome: 'Praça', superficie: 'ilha', inicio: [9, -2.6],
    opcoes: [
      { id: 'fogueira', nome: 'Fogueira', preco: 2, tamanho: [2, 2], centro: [0.02, 0.14], solidos: [[0, 0, 0.6]] },
      { id: 'fonte', nome: 'Fonte', preco: 6, tamanho: [2, 2], centro: [0, 0], solidos: [[0, 0, 1]] },
      { id: 'estatua', nome: 'Estátua dourada', preco: 6, tamanho: [2, 2], centro: [0, 0], solidos: [[0, 0, 0.65]] },
    ],
  },
  {
    id: 'telhado', nome: 'Telhado', semNada: 'Palha', enquadre: { x: -9, y: 2.7, z: -2.6, distancia: 8.4, giro: 0.35 },
    opcoes: [{ id: 'telhadoDeConchas', nome: 'Conchas', preco: 2 }, { id: 'telhadoAzul', nome: 'Telhas azuis', preco: 4 }],
  },
  {
    id: 'varal', nome: 'Varal', semNada: 'Nada', enquadre: { x: 0, y: 2.1, z: -8.5, distancia: 9, giro: 0 },
    opcoes: [{ id: 'bandeirinhas', nome: 'Bandeirinhas', preco: 2 }, { id: 'lanternas', nome: 'Lanternas', preco: 4 }],
  },
];

// Dentro da casa (versão 1.0.53, pedido do dono; quartoDeCasa.js). Preço 0: dele desde o começo.
// camada: os tapetes não disputam lugar com os móveis
export const LUGARES_DO_QUARTO = [
  {
    id: 'cama', nome: 'Cama', superficie: 'quarto', inicio: [-3.7, -2.7],
    opcoes: [
      { id: 'camaDeGraca', nome: 'Esteira', preco: 0, tamanho: [3, 5], centro: [0, 0] }, { id: 'camaDeMadeira', nome: 'Madeira', preco: 2, tamanho: [3, 5], centro: [0, 0] },
      { id: 'rede', nome: 'Rede', preco: 3, tamanho: [3, 5], centro: [0, 0] }, { id: 'camaDeConcha', nome: 'Concha', preco: 6, tamanho: [4, 5], centro: [0, 0] },
    ],
  },
  {
    id: 'mesa', nome: 'Mesa', superficie: 'quarto', inicio: [3.5, -3.2],
    opcoes: [
      { id: 'mesaDeGraca', nome: 'Caixote', preco: 0, tamanho: [2, 2], centro: [0, 0] }, { id: 'mesaDeToco', nome: 'Toco', preco: 2, tamanho: [3, 3], centro: [0, 0] },
      { id: 'mesaDeFrutas', nome: 'Frutas', preco: 4, tamanho: [3, 2], centro: [0, 0] }, { id: 'aquario', nome: 'Aquário', preco: 6, tamanho: [3, 2], centro: [0, 0] },
    ],
  },
  {
    id: 'brinquedo', nome: 'Brinquedo', superficie: 'quarto', inicio: [-3.8, 0.9],
    opcoes: [
      { id: 'bola', nome: 'Bola', preco: 1, tamanho: [2, 2], centro: [0, 0] }, { id: 'barquinhoDeBrinquedo', nome: 'Barquinho', preco: 2, tamanho: [2, 2], centro: [0, 0] },
      { id: 'polvoDePelucia', nome: 'Pelúcia', preco: 4, tamanho: [2, 2], centro: [0, 0] },
    ],
  },
  {
    id: 'tapete', nome: 'Tapete', superficie: 'quarto', camada: 'tapete', inicio: [0, -0.7],
    opcoes: [
      { id: 'tapeteDeFolha', nome: 'Folha', preco: 1, tamanho: [4, 4], centro: [0, 0] }, { id: 'tapeteDeEstrela', nome: 'Estrela', preco: 2, tamanho: [5, 5], centro: [0, 0.1] },
      { id: 'tapeteDeOndas', nome: 'Ondas', preco: 3, tamanho: [5, 5], centro: [0, 0] },
    ],
  },
  {
    id: 'parede', nome: 'Parede', superficie: 'parede', inicio: [0, 2.35],
    opcoes: [
      { id: 'quadro', nome: 'Quadro', preco: 2, tamanho: [5, 4], centro: [0, 0] }, { id: 'mapaDoTesouro', nome: 'Mapa', preco: 3, tamanho: [5, 4], centro: [0, 0] },
      { id: 'leme', nome: 'Leme', preco: 4, tamanho: [5, 5], centro: [0, 0] },
    ],
  },
  {
    id: 'luz', nome: 'Luz', superficie: 'teto', inicio: [0, -1.6],
    opcoes: [
      { id: 'luzDeGraca', nome: 'Coco', preco: 0, tamanho: [1, 1], centro: [0, 0] }, { id: 'lampiao', nome: 'Lampião', preco: 2, tamanho: [1, 1], centro: [0, 0] },
      { id: 'luzinhas', nome: 'Luzinhas', preco: 4, tamanho: [10, 1], centro: [0, 0] }, { id: 'aguaVivaDeLuz', nome: 'Água-viva', preco: 6, tamanho: [2, 2], centro: [0, 0] },
    ],
  },
];
const TODOS_OS_LUGARES = [...LUGARES_DA_DECORACAO, ...LUGARES_DO_QUARTO];

function lerDecoracao() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.decoracao ??= { comprados: [], montados: {} };
  return save.decoracao;
}
const ehDeGraca = (id) => LUGARES_DO_QUARTO.some(({ opcoes }) => opcoes.some((opcao) => opcao.id === id && opcao.preco === 0));
export const foiComprado = (id) => id === null || Boolean(lerDecoracao()?.comprados.includes(id)) || ehDeGraca(id);
export const lerMontado = (idDoLugar) => lerDecoracao()?.montados[idDoLugar] ?? null; // null: sem nada
function somarPrecos() {
  let gastos = 0;
  for (const { opcoes } of TODOS_OS_LUGARES) for (const { id, preco } of opcoes) if (foiComprado(id)) gastos += preco;
  return gastos;
}
registrarGasto(somarPrecos, () => somarPrecos() / 2); // na versão 1.0.51 os preços dobraram
// Compra, se ainda não for dele e as pérolas derem. Devolve se é dele
export function comprarDecoracao(id) {
  if (foiComprado(id)) return true;
  const decoracao = lerDecoracao();
  const opcao = TODOS_OS_LUGARES.flatMap(({ opcoes }) => opcoes).find((esta) => esta.id === id);
  if (!decoracao || !opcao || opcao.preco > contarPerolasLivres()) return false;
  decoracao.comprados.push(id);
  salvarAgora();
  return true;
}
// Lugares fixos: compra e monta. id: null tira. Devolve se conseguiu
export function montarDecoracao(idDoLugar, id) {
  const decoracao = lerDecoracao();
  if (!decoracao || !comprarDecoracao(id)) return false;
  if (id === null) delete decoracao.montados[idDoLugar];
  else decoracao.montados[idDoLugar] = id;
  salvarAgora();
  return true;
}

// ---------- Soltos (versão 1.0.56): onde está cada um ----------

// { 'fonte#1': { coluna, linha, giro } }. prepararArrumacao(montados) monta o primeiro, com o que o save
// de antes tinha em cada lugar; levarParaATresPartes(arrumados) muda os da ilha antiga (gradeDosEnfeites.js)
export function lerArrumados(prepararArrumacao, levarParaATresPartes) {
  const decoracao = lerDecoracao();
  if (!decoracao) return {};
  if (!decoracao.arrumados) {
    decoracao.arrumados = prepararArrumacao(decoracao.montados);
    for (const { id, superficie } of [...LUGARES_DA_DECORACAO, ...LUGARES_DO_QUARTO]) if (superficie) delete decoracao.montados[id];
    decoracao.quartoEhGrande = decoracao.ilhaTemTresPartes = true;
  }
  // Versão 1.0.62: o quarto cresceu 2 m para cada lado. O que já estava nele continua no meio, na mesma
  // distância da parede de trás
  if (!decoracao.quartoEhGrande) {
    for (const [copia, lugar] of Object.entries(decoracao.arrumados)) {
      const { superficie } = LUGARES_DO_QUARTO.find(({ opcoes }) => opcoes.some(({ id }) => id === copia.split('#')[0])) ?? {};
      if (superficie) decoracao.arrumados[copia] = { ...lugar, coluna: lugar.coluna + (superficie === 'parede' ? 8 : 4) };
    }
    decoracao.quartoEhGrande = true;
  }
  if (!decoracao.ilhaTemTresPartes) {
    levarParaATresPartes(decoracao.arrumados);
    decoracao.ilhaTemTresPartes = true;
  }
  return decoracao.arrumados;
}
// lugar null: guardado
export function salvarArrumado(copia, lugar) {
  const arrumados = lerDecoracao()?.arrumados;
  if (!arrumados) return;
  if (lugar) arrumados[copia] = lugar;
  else delete arrumados[copia];
  salvarAgora();
}
