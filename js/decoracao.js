// Decoração de casa (versão 1.0.46, etapa R10; GDD 9.0.45): a loja. 5 lugares, um enfeite montado em
// cada um. Comprado é para sempre; trocar e tirar é de graça. Só visual, sem poder nenhum.
// Os modelos são modelosDaDecoracao.js; a tela, telaDeDecoracao.js; os cocos, cocosDourados.js.
// No save: personagem.decoracao = { comprados: [ids], montados: { lugar: id } }
import { obterSaveAtual, salvarAgora } from './save.js';
import { contarCocosGanhos } from './cocosDourados.js';

// semNada: o nome da opção de graça. enquadre: para onde a câmera olha (x, altura, z em volta do meio
// da ilha) de que distância
// e de que lado (giro: 0 = do sul, positivo = do leste), quando o lugar está escolhido na loja
export const LUGARES_DA_DECORACAO = [
  {
    id: 'telhado', nome: 'Telhado', semNada: 'Palha', enquadre: { x: -4.1, y: 1.9, z: -4.6, distancia: 6.6, giro: 0.75 },
    opcoes: [{ id: 'telhadoDeConchas', nome: 'Conchas', preco: 1 }, { id: 'telhadoAzul', nome: 'Telhas azuis', preco: 2 }],
  },
  {
    id: 'jardim', nome: 'Jardim', semNada: 'Nada', enquadre: { x: -3.8, y: 0.8, z: -4.3, distancia: 6, giro: 0.75 },
    opcoes: [{ id: 'flores', nome: 'Flores', preco: 1 }, { id: 'abacaxis', nome: 'Abacaxis', preco: 1 }, { id: 'girassois', nome: 'Girassóis', preco: 2 }],
  },
  {
    id: 'varal', nome: 'Varal', semNada: 'Nada', enquadre: { x: 0, y: 2.1, z: -8.5, distancia: 9, giro: 0 },
    opcoes: [{ id: 'bandeirinhas', nome: 'Bandeirinhas', preco: 1 }, { id: 'lanternas', nome: 'Lanternas', preco: 2 }],
  },
  {
    id: 'praia', nome: 'Praia', semNada: 'Nada', enquadre: { x: 7.5, y: 1, z: 2.4, distancia: 5.6, giro: -2.25 },
    opcoes: [{ id: 'guardaSol', nome: 'Guarda-sol', preco: 1 }, { id: 'casteloDeAreia', nome: 'Castelo de areia', preco: 2 }, { id: 'barquinho', nome: 'Barquinho', preco: 2 }],
  },
  {
    id: 'praca', nome: 'Praça', semNada: 'Nada', enquadre: { x: -3.3, y: 0.9, z: 3.2, distancia: 5.6, giro: 0.35 },
    opcoes: [{ id: 'fogueira', nome: 'Fogueira', preco: 1 }, { id: 'fonte', nome: 'Fonte', preco: 3 }, { id: 'estatua', nome: 'Estátua dourada', preco: 3 }],
  },
];

function lerDecoracao() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.decoracao ??= { comprados: [], montados: {} };
  return save.decoracao;
}
export const foiComprado = (id) => id === null || Boolean(lerDecoracao()?.comprados.includes(id));
export const lerMontado = (idDoLugar) => lerDecoracao()?.montados[idDoLugar] ?? null; // null: sem nada
export function contarCocosLivres() {
  let gastos = 0;
  for (const { opcoes } of LUGARES_DA_DECORACAO) for (const { id, preco } of opcoes) if (foiComprado(id)) gastos += preco;
  return contarCocosGanhos() - gastos;
}
// Compra (se ainda não for dele e der) e monta. id: null tira. Devolve se conseguiu
export function montarDecoracao(idDoLugar, id) {
  const decoracao = lerDecoracao();
  const lugar = LUGARES_DA_DECORACAO.find((este) => este.id === idDoLugar);
  if (!decoracao || !lugar) return false;
  if (!foiComprado(id)) {
    const opcao = lugar.opcoes.find((esta) => esta.id === id);
    if (!opcao || opcao.preco > contarCocosLivres()) return false;
    decoracao.comprados.push(id);
  }
  if (id === null) delete decoracao.montados[idDoLugar];
  else decoracao.montados[idDoLugar] = id;
  salvarAgora();
  return true;
}
