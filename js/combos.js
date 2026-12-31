// O golpe com o peixe na mão (GDD 9.0.4): a tabela dos golpes e o eixo que ele segue. Era o armas.js: o Espadão, que
// já ficava escondido, saiu na versão 1.1.0 (pedido do dono: apagar o que não está em uso).
// - A ordem de toques (F) escolhe o golpe; quem usa a tabela é o combate.js.
// - 4 golpes e um GIRO que espalha o golpe do bicho da mão (versão 1.1.37, pedido do dono; golpeEspalhado.js), e volta ao golpe 1.
// - Deslizar para baixo no ar é o mergulho (versão 1.1.31), que também espalha o golpe dele.
import * as THREE from 'three';
import { METADE_DO_ANTEBRACO } from './personagem.js';

// Cada linha é um passo, achado pela sequência inteira até ele (ex.: 'FF'). Uma entrada que não continua nenhuma
// linha começa um combo novo com ela. Números para ajustar testando (segundos e metros):
// - pose: 'ida', 'volta' (corta da esquerda para a direita), 'cima' (de cima para baixo) ou 'giro' (roda com o bicho esticado);
// - peso: vezes o dano do golpe 1; preparo: fim da preparação; golpe: o instante do dano; duracao: fim da recuperação;
// - alcance: até onde acerta (160° na frente; no giro, em volta toda); avanco: o passinho para a frente entre o preparo e o golpe;
// - pausa / tremor: pausa de impacto e tremor da câmera no acerto;
// - soltaEm: antes disto, o próximo toque espera (sem ele, o do golpe);
// - espalha: solta para todos os lados o golpe do bicho da mão, e cada inimigo leva o dano uma vez só;
// - ehFinal: no combo no ar (comboNoAr.js), joga os bichos no chão.
const criarCombo = (avanco) => [
  { sequencia: 'F', pose: 'ida', peso: 1, preparo: 0.1, golpe: 0.18, duracao: 0.36, alcance: 1.9, avanco: avanco * 0.75, pausa: 0.07, tremor: 0.08 },
  { sequencia: 'FF', pose: 'volta', peso: 1, preparo: 0.1, golpe: 0.19, duracao: 0.38, alcance: 1.9, avanco: avanco * 0.75, pausa: 0.07, tremor: 0.09 },
  { sequencia: 'FFF', pose: 'ida', peso: 1, preparo: 0.1, golpe: 0.18, duracao: 0.38, alcance: 1.9, avanco: avanco * 0.75, pausa: 0.07, tremor: 0.1 },
  { sequencia: 'FFFF', pose: 'cima', peso: 1.25, preparo: 0.16, golpe: 0.24, soltaEm: 0.34, duracao: 0.48, alcance: 2, avanco, pausa: 0.09, tremor: 0.18 },
  // voltas: quantas ele dá, do preparo até o soltaEm
  { sequencia: 'FFFFF', pose: 'giro', ehGiro: true, espalha: true, ehFinal: true, voltas: 2, peso: 2, preparo: 0.12, golpe: 0.17, soltaEm: 0.68, duracao: 0.84, alcance: 2.3, avanco: 0, pausa: 0.05, tremor: 0.24 },
];
// No combo no ar e no pulo comum: os mesmos, com menos passinho
export const COMBOS = { chao: criarCombo(0.4), ar: criarCombo(0.1) };

// Tocar no ar (versão 1.3.4; até a 1.3.3, deslizar para baixo): encolhe, desce de cabeça e bate no chão, em volta toda. O golpe é quando ele
// chega: "golpe" e "duracao" contam a partir daí
export const PASSO_DO_MERGULHO = {
  sequencia: '', pose: 'mergulho', ehMergulho: true, espalha: true, ehFinal: true, peso: 2.5, preparo: 0.1, golpe: 0.14, duracao: 0.5, alcance: 2.3, pausa: 0.09, tremor: 0.28,
  subida: 2, queda: 27, velocidade: 7, // m/s: o impulso para cima antes, a descida e quanto ele vai para a frente, sem alvo
  velocidadeMaxima: 30, aoLadoDoAlvo: 0.8, // com alvo na mira, cai do lado dele: m/s e metros da borda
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
