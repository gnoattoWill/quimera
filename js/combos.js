// O golpe com o peixe na mão (GDD 9.0.4): a tabela dos golpes e o eixo que ele segue. Era o armas.js: o Espadão, que
// já ficava escondido, saiu na versão 1.1.0 (pedido do dono: apagar o que não está em uso).
// - A ordem de toques (F) escolhe o golpe; quem usa a tabela é o combate.js.
// - O dano é DANO_DO_GOLPE vezes o multiplicador do passo.
import * as THREE from 'three';
import { METADE_DO_ANTEBRACO } from './personagem.js';

export const DANO_DO_GOLPE = 7;

// Cada linha é um passo, achado pela sequência inteira até ele (ex.: 'FF'). Uma entrada que não continua nenhuma
// linha começa um combo novo com ela. Números para ajustar testando (segundos e metros):
// - ehDeVolta: corta da esquerda para a direita;
// - preparo: fim da preparação; golpe: o instante do dano; duracao: fim da recuperação;
// - alcance: até onde acerta (160° na frente); avanco: o passinho para a frente entre o preparo e o golpe;
// - pausa / tremor: pausa de impacto e tremor da câmera no acerto.
export const COMBOS = {
  chao: [
    { sequencia: 'F', ehDeVolta: false, multiplicador: 1, preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.8, avanco: 0.3, pausa: 0.07, tremor: 0.08 },
    { sequencia: 'FF', ehDeVolta: true, multiplicador: 1.1, preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: 0.3, pausa: 0.07, tremor: 0.09 },
  ],
  ar: [
    { sequencia: 'F', ehDeVolta: false, multiplicador: 1, preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.8, avanco: 0.2, pausa: 0.07, tremor: 0.08 },
    { sequencia: 'FF', ehDeVolta: true, multiplicador: 1.1, preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: 0.2, pausa: 0.07, tremor: 0.09 },
  ],
};

// O próximo passo: continua a sequência, ou começa um combo novo com a entrada ('F')
export function acharPassoDoCombo(lista, sequenciaAtual, entrada) {
  return lista.find((passo) => passo.sequencia === sequenciaAtual + entrada)
    || lista.find((passo) => passo.sequencia === entrada);
}

const INCLINACAO = -0.3; // radianos: a ponta vai para a frente
const ABERTURA = 0.15; // e um pouco para fora do corpo

// Põe na mão direita o eixo do golpe: um ponto invisível que gira em cada golpe, com a ponta para -y. O peixe vai no
// lugar dele (mobPego.js) e o rastro o segue (rastroDoGolpe.js). Chamar com o corpo recém-montado
export function porEixoDoGolpeNaMao(partes) {
  const eixo = new THREE.Group();
  const girado = new THREE.Group();
  girado.rotation.set(INCLINACAO, Math.PI / 2, 0);
  girado.add(eixo);
  const naMao = new THREE.Group();
  naMao.position.set(0, -METADE_DO_ANTEBRACO - 0.1, 0); // no meio da mão
  naMao.rotation.z = -ABERTURA;
  naMao.add(girado);
  partes.encaixeDaMaoDireita.add(naMao);
  partes.eixoDoGolpe = eixo;
  partes.eixoNasMaos = null; // com o peixe na mão, é o eixoDoGolpe: as duas mãos o seguram
}
