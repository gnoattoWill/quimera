// Decoração de casa (versão 1.0.46, etapa R10; GDD 9.0.45): a loja. 5 lugares, um enfeite montado em
// cada um. Comprado é para sempre; trocar e tirar é de graça. Só visual, sem poder nenhum.
// Os modelos são modelosDaDecoracao.js; a tela, telaDeDecoracao.js; as pérolas, perolas.js.
// No save: personagem.decoracao = { comprados: [ids], montados: { lugar: id } }
import { obterSaveAtual, salvarAgora } from './save.js';
import { LUGARES_DAS_ROUPAS } from './roupas.js';
import { contarPerolasLivres, registrarGasto } from './perolas.js';

// semNada: o nome da opção de graça. enquadre: para onde a câmera olha (x, altura, z em volta do meio
// da ilha) de que distância
// e de que lado (giro: 0 = do sul, positivo = do leste), quando o lugar está escolhido na loja
export const LUGARES_DA_DECORACAO = [
  {
    id: 'telhado', nome: 'Telhado', semNada: 'Palha', enquadre: { x: -27, y: 2.7, z: -2.6, distancia: 8.4, giro: 0.35 },
    opcoes: [{ id: 'telhadoDeConchas', nome: 'Conchas', preco: 2 }, { id: 'telhadoAzul', nome: 'Telhas azuis', preco: 4 }],
  },
  {
    id: 'jardim', nome: 'Jardim', semNada: 'Nada', enquadre: { x: -27, y: 1.1, z: -2, distancia: 8, giro: 0.35 },
    opcoes: [{ id: 'flores', nome: 'Flores', preco: 2 }, { id: 'abacaxis', nome: 'Abacaxis', preco: 2 }, { id: 'girassois', nome: 'Girassóis', preco: 4 }],
  },
  {
    id: 'varal', nome: 'Varal', semNada: 'Nada', enquadre: { x: 0, y: 2.1, z: -8.5, distancia: 9, giro: 0 },
    opcoes: [{ id: 'bandeirinhas', nome: 'Bandeirinhas', preco: 2 }, { id: 'lanternas', nome: 'Lanternas', preco: 4 }],
  },
  {
    id: 'praia', nome: 'Praia', semNada: 'Nada', enquadre: { x: -2.4, y: 1, z: -3, distancia: 6, giro: 0.2 },
    opcoes: [{ id: 'guardaSol', nome: 'Guarda-sol', preco: 2 }, { id: 'casteloDeAreia', nome: 'Castelo de areia', preco: 4 }, { id: 'barquinho', nome: 'Barquinho', preco: 4 }],
  },
  {
    id: 'praca', nome: 'Praça', semNada: 'Nada', enquadre: { x: -18, y: 0.9, z: -2.6, distancia: 6, giro: 0.2 },
    opcoes: [{ id: 'fogueira', nome: 'Fogueira', preco: 2 }, { id: 'fonte', nome: 'Fonte', preco: 6 }, { id: 'estatua', nome: 'Estátua dourada', preco: 6 }],
  },
];

// Dentro da casa (versão 1.0.53, pedido do dono; quartoDeCasa.js e modelosDoQuarto.js). A loja abre pelo
// botão "Decorar" do quarto, desde o começo do jogo. enquadre: em volta do meio do quarto
export const LUGARES_DO_QUARTO = [
  {
    id: 'cama', nome: 'Cama', semNada: 'Esteira', enquadre: { x: -1.3, y: 0.6, z: -1.1, distancia: 4.8, giro: 0.3 },
    opcoes: [{ id: 'camaDeMadeira', nome: 'Madeira', preco: 2 }, { id: 'rede', nome: 'Rede', preco: 3 }, { id: 'camaDeConcha', nome: 'Concha', preco: 6 }],
  },
  {
    id: 'tapete', nome: 'Tapete', semNada: 'Nada', enquadre: { x: 0, y: 0.1, z: 0.6, distancia: 4.4, giro: 0 },
    opcoes: [{ id: 'tapeteDeFolha', nome: 'Folha', preco: 1 }, { id: 'tapeteDeEstrela', nome: 'Estrela', preco: 2 }, { id: 'tapeteDeOndas', nome: 'Ondas', preco: 3 }],
  },
  {
    id: 'parede', nome: 'Parede', semNada: 'Nada', enquadre: { x: 0.85, y: 1.9, z: -2.4, distancia: 4, giro: 0 },
    opcoes: [{ id: 'quadro', nome: 'Quadro', preco: 2 }, { id: 'mapaDoTesouro', nome: 'Mapa', preco: 3 }, { id: 'leme', nome: 'Leme', preco: 4 }],
  },
  {
    id: 'mesa', nome: 'Mesa', semNada: 'Caixote', enquadre: { x: 1.35, y: 0.8, z: -1.4, distancia: 4.2, giro: -0.25 },
    opcoes: [{ id: 'mesaDeToco', nome: 'Toco', preco: 2 }, { id: 'mesaDeFrutas', nome: 'Frutas', preco: 4 }, { id: 'aquario', nome: 'Aquário', preco: 6 }],
  },
  {
    id: 'luz', nome: 'Luz', semNada: 'Coco', enquadre: { x: 0, y: 2.4, z: -0.9, distancia: 4.6, giro: 0 },
    opcoes: [{ id: 'lampiao', nome: 'Lampião', preco: 2 }, { id: 'luzinhas', nome: 'Luzinhas', preco: 4 }, { id: 'aguaVivaDeLuz', nome: 'Água-viva', preco: 6 }],
  },
  {
    id: 'brinquedo', nome: 'Brinquedo', semNada: 'Nada', enquadre: { x: -1.7, y: 0.5, z: 0.8, distancia: 3.8, giro: 0.3 },
    opcoes: [{ id: 'bola', nome: 'Bola', preco: 1 }, { id: 'barquinhoDeBrinquedo', nome: 'Barquinho', preco: 2 }, { id: 'polvoDePelucia', nome: 'Pelúcia', preco: 4 }],
  },
];
const TODOS_OS_LUGARES = [...LUGARES_DA_DECORACAO, ...LUGARES_DO_QUARTO, ...LUGARES_DAS_ROUPAS];

function lerDecoracao() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.decoracao ??= { comprados: [], montados: {} };
  return save.decoracao;
}
export const foiComprado = (id) => id === null || Boolean(lerDecoracao()?.comprados.includes(id));
export const lerMontado = (idDoLugar) => lerDecoracao()?.montados[idDoLugar] ?? null; // null: sem nada
export const lerRoupasVestidas = () => LUGARES_DAS_ROUPAS.map(({ id }) => lerMontado(id)).filter(Boolean);
function somarPrecos() {
  let gastos = 0;
  for (const { opcoes } of TODOS_OS_LUGARES) for (const { id, preco } of opcoes) if (foiComprado(id)) gastos += preco;
  return gastos;
}
registrarGasto(somarPrecos, () => somarPrecos() / 2); // na versão 1.0.51 os preços dobraram
// Compra (se ainda não for dele e der) e monta. id: null tira. Devolve se conseguiu
export function montarDecoracao(idDoLugar, id) {
  const decoracao = lerDecoracao();
  const lugar = TODOS_OS_LUGARES.find((este) => este.id === idDoLugar);
  if (!decoracao || !lugar) return false;
  if (!foiComprado(id)) {
    const opcao = lugar.opcoes.find((esta) => esta.id === id);
    if (!opcao || opcao.preco > contarPerolasLivres()) return false;
    decoracao.comprados.push(id);
  }
  if (id === null) delete decoracao.montados[idDoLugar];
  else decoracao.montados[idDoLugar] = id;
  salvarAgora();
  return true;
}
