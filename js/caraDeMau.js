// Cara de mau dos mobs (versão 1.0.11, pedido do dono: "faça os mobs terem cara de mau").
// Uma sobrancelha preta e inclinada em cima de cada olho, descendo para o meio da cara: o olho
// fica "fechado de raiva" por cima. É só uma folha (sem espessura e sem contorno), colada um
// pouco na frente do olho, então custa 2 triângulos por olho.
import { obterMaterial, criarPeca, obterGeometria } from './personagem.js';
import { criarFolha } from './geometriaFacetada.js';

const COR_DA_SOBRANCELHA = 0x14101a;

// Forma da sobrancelha no "papel" do olho: u vai do meio da cara (negativo) para fora (positivo),
// v para cima. Medidas em raios do olho. O lado de dentro fica mais baixo (cara brava) e entra
// por cima do olho, cobrindo a parte de cima dele.
const FORMA_DA_SOBRANCELHA = [[-1.2, 0.15], [1.1, 0.75], [1.05, 1.3], [-1.25, 0.7]];

// Como cada "papel" vira 3D. centro = [x, y, z] do olho; lado = -1 ou 1.
// - 'frente': olho de frente (+z); o meio da cara é x = 0.
// - 'lado': olho na lateral da cabeça (±x); o meio da cara é a frente (+z).
// - 'cima': olho virado para cima (+y); "para cima" do rosto é a frente (+z).
const PAPEIS_DOS_OLHOS = {
  frente: ([x, y, z], lado, u, v, folga) => [x + lado * u, y + v, z + folga],
  lado: ([x, y, z], lado, u, v, folga) => [x + lado * folga, y + v, z - u],
  cima: ([x, y, z], lado, u, v, folga) => [x + lado * u, y + folga, z + v],
};

// Cola as duas sobrancelhas bravas no "pai" (a peça que tem os olhos).
// olhos: { nome, papel, raio, folga, centro(lado) => [x, y, z] }
export function adicionarCaraDeMau(pai, opcoes, { nome, papel, raio, folga = 0.008, centro }) {
  if (opcoes.materialUnico) return;
  const material = obterMaterial(COR_DA_SOBRANCELHA, opcoes);
  const colocarNoPapel = PAPEIS_DOS_OLHOS[papel];
  for (const lado of [-1, 1]) {
    const pontos = FORMA_DA_SOBRANCELHA.map(([u, v]) => colocarNoPapel(centro(lado), lado, u * raio, v * raio, folga));
    pai.add(criarPeca(obterGeometria(nome + '-sobrancelhaBrava-' + lado, () => criarFolha(pontos)), material));
  }
}
