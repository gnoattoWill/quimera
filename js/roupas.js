// As roupinhas do macaquinho (versão 1.0.54, pedido do dono; GDD 9.0.54): 3 lugares do corpo, uma peça em
// cada um. Compram-se no baú do quarto, com pérolas, na mesma loja da decoração (telaDeDecoracao.js).
// Só visual, sem poder nenhum. O que é dele e o que está vestindo ficam com a decoração, no save
// (decoracao.js). soNoVendedor (versão 1.0.59): só se compra na ilha do vendedor (vendedor.js). Os modelos são modelosDasRoupas.js.

export const LUGAR_DO_BAU = { x: 1.95, z: 0.55 }; // no quarto
export const ONDE_SE_VESTE = { x: 0.75, z: 0.95 }; // em frente ao baú, virado para a tela
const enquadrar = (y, distancia) => ({ x: ONDE_SE_VESTE.x, y, z: ONDE_SE_VESTE.z, distancia, giro: 0 });

export const LUGARES_DAS_ROUPAS = [
  {
    id: 'cabeca', nome: 'Cabeça', semNada: 'Nada', enquadre: enquadrar(1.05, 3.4),
    opcoes: [
      { id: 'chapeuDePalha', nome: 'Palha', preco: 2 }, { id: 'coroaDeFlores', nome: 'Flores', preco: 2 }, { id: 'bone', nome: 'Boné', preco: 3 },
      { id: 'chapeuDePirata', nome: 'Pirata', preco: 4 }, { id: 'coroaDeRei', nome: 'Coroa', preco: 8 },
      { id: 'chapeuDeConcha', nome: 'Chapéu', preco: 5, soNoVendedor: true },
    ],
  },
  {
    id: 'rosto', nome: 'Rosto', semNada: 'Nada', enquadre: enquadrar(1, 3),
    opcoes: [{ id: 'tapaOlho', nome: 'Tapa-olho', preco: 2 }, { id: 'oculosEscuros', nome: 'Óculos', preco: 3 }, { id: 'mascaraDeMergulho', nome: 'Mergulho', preco: 4 }],
  },
  {
    id: 'corpo', nome: 'Corpo', semNada: 'Nada', enquadre: enquadrar(0.8, 3.4),
    opcoes: [
      { id: 'colarDeFlores', nome: 'Colar', preco: 2 }, { id: 'camisaFlorida', nome: 'Camisa', preco: 3 },
      { id: 'capa', nome: 'Capa', preco: 5 }, { id: 'boiaDePatinho', nome: 'Patinho', preco: 5 },
      { id: 'cascoDeCaracol', nome: 'Casco', preco: 6, soNoVendedor: true },
    ],
  },
];
