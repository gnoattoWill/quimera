// O golpe com o peixe na mão (GDD 9.0.4): a tabela dos golpes e o eixo que ele segue. Era o armas.js: o Espadão, que
// já ficava escondido, saiu na versão 1.1.0 (pedido do dono: apagar o que não está em uso).
// - A ordem de toques (F) escolhe o golpe; quem usa a tabela é o combate.js.
// - No chão (versão 1.1.25, pedido do dono): 4 golpes; o 4º é uma estocada (versão 1.1.27). Cada um solta uma bolha.
import * as THREE from 'three';
import { METADE_DO_ANTEBRACO } from './personagem.js';

// Cada linha é um passo, achado pela sequência inteira até ele (ex.: 'FF'). Uma entrada que não continua nenhuma
// linha começa um combo novo com ela. Números para ajustar testando (segundos e metros):
// - pose: 'ida', 'volta' (corta da esquerda para a direita), 'cima' (de cima para baixo) ou 'apontar';
// - peso: vezes o dano do golpe 1; preparo: fim da preparação; golpe: o instante do dano; duracao: fim da recuperação;
// - alcance: até onde acerta (160° na frente); avanco: o passinho para a frente entre o preparo e o golpe;
// - pausa / tremor: pausa de impacto e tremor da câmera no acerto;
// - ehFinal: o último, com câmera lenta no acerto; o toque guardado espera a duração inteira.
export const COMBOS = {
  chao: [
    { sequencia: 'F', pose: 'ida', peso: 1, preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.8, avanco: 0.3, pausa: 0.07, tremor: 0.08 },
    { sequencia: 'FF', pose: 'volta', peso: 1, preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: 0.3, pausa: 0.07, tremor: 0.09 },
    { sequencia: 'FFF', pose: 'cima', peso: 1.25, preparo: 0.17, golpe: 0.26, duracao: 0.5, alcance: 2, avanco: 0.4, pausa: 0.09, tremor: 0.16 },
    { sequencia: 'FFFF', pose: 'apontar', ehFinal: true, peso: 1.5, preparo: 0.13, golpe: 0.2, duracao: 0.5, alcance: 2.1, avanco: 0.4, pausa: 0.09, tremor: 0.2 },
  ],
  // No combo no ar (versão 1.1.26, comboNoAr.js): os mesmos, com menos passinho
  comboNoAr: [
    { sequencia: 'F', pose: 'ida', peso: 1, preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.9, avanco: 0.1, pausa: 0.07, tremor: 0.08 },
    { sequencia: 'FF', pose: 'volta', peso: 1, preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: 0.1, pausa: 0.07, tremor: 0.09 },
    { sequencia: 'FFF', pose: 'cima', peso: 1.25, preparo: 0.17, golpe: 0.26, duracao: 0.5, alcance: 2, avanco: 0.1, pausa: 0.09, tremor: 0.16 },
    { sequencia: 'FFFF', pose: 'apontar', ehFinal: true, peso: 1.5, preparo: 0.13, golpe: 0.2, duracao: 0.5, alcance: 2.1, avanco: 0, pausa: 0.09, tremor: 0.2 },
  ],
  // Num pulo comum
  ar: [
    { sequencia: 'F', pose: 'ida', peso: 1, preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.8, avanco: 0.2, pausa: 0.07, tremor: 0.08 },
    { sequencia: 'FF', pose: 'volta', peso: 1, preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: 0.2, pausa: 0.07, tremor: 0.09 },
  ],
};

// Deslizar para cima depois de um golpe: varre de baixo para cima (só a pose: quem sobe já foi acertado)
export const PASSO_DO_LANCAMENTO = { sequencia: '', pose: 'subir', naoAcerta: true, preparo: 0.03, golpe: 0.17, duracao: 0.34, avanco: 0 };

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
