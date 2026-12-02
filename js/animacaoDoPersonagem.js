// Animação do personagem feita por código (sem arquivos de animação), dobrando as juntas
// montadas em personagem.js. Estilo atlético e exagerado, de plataforma 3D dos anos 90:
// - correndo: passadas largas, joelhos altos, braços balançando com os cotovelos dobrados,
//   tronco inclinado para a frente e torcendo, corpo quicando a cada passo;
// - nas curvas: o corpo inclina para dentro, como quem corre de verdade;
// - parado: respiração (peito sobe e desce), braços soltos e a cabeça olhando em volta.
import { ALTURA_DO_QUADRIL } from './personagem.js';

const PASSADAS_POR_SEGUNDO_ANDANDO = 1.4;
const PASSADAS_POR_SEGUNDO_CORRENDO = 2.8;
const SUAVIDADE_DA_INTENSIDADE = 10; // quão rápido passa de parado para correndo
const SUAVIDADE_DA_INCLINACAO = 8;
const INCLINACAO_MAXIMA_NA_CURVA = 0.35; // radianos
const RITMO_DA_RESPIRACAO = 2.2;

// Estado guardado entre um quadro e outro, um por personagem
export function criarEstadoDaAnimacao() {
  return {
    faseDaPassada: 0,
    tempoParado: 0,
    intensidadeSuavizada: 0,
    inclinacaoNaCurva: 0,
  };
}

// intensidadeDoMovimento: 0 (parado) a 1 (correndo no máximo).
// velocidadeDeGiro: quanto o corpo está virando, em radianos por segundo (positivo = para a esquerda).
export function animarPersonagem(partes, estado, segundosDesdeUltimoQuadro, intensidadeDoMovimento, velocidadeDeGiro = 0) {
  if (!partes) return;

  const fracao = 1 - Math.exp(-SUAVIDADE_DA_INTENSIDADE * segundosDesdeUltimoQuadro);
  estado.intensidadeSuavizada += (intensidadeDoMovimento - estado.intensidadeSuavizada) * fracao;
  const corrida = estado.intensidadeSuavizada; // 0 = parado, 1 = correndo
  const parado = 1 - corrida;

  // Passadas mais rápidas quanto mais rápido anda
  const passadasPorSegundo =
    PASSADAS_POR_SEGUNDO_ANDANDO + (PASSADAS_POR_SEGUNDO_CORRENDO - PASSADAS_POR_SEGUNDO_ANDANDO) * corrida;
  if (corrida > 0.02) estado.faseDaPassada += segundosDesdeUltimoQuadro * passadasPorSegundo * Math.PI * 2;
  estado.tempoParado += segundosDesdeUltimoQuadro;

  const balanco = Math.sin(estado.faseDaPassada); // -1 a 1: qual perna está na frente
  const subida = Math.cos(estado.faseDaPassada); // usado para dobrar o joelho que volta

  // ----- Pernas: coxa vai e volta, joelho dobra quando a perna vem para a frente -----
  // (rotação negativa leva a perna para a frente; positiva dobra o joelho para trás)
  const aberturaDaPassada = 0.8 * corrida;
  partes.pernaEsquerda.rotation.x = -balanco * aberturaDaPassada;
  partes.pernaDireita.rotation.x = balanco * aberturaDaPassada;
  partes.joelhoEsquerdo.rotation.x = corrida * (0.2 + 1.1 * Math.max(0, subida));
  partes.joelhoDireito.rotation.x = corrida * (0.2 + 1.1 * Math.max(0, -subida));
  partes.tornozeloEsquerdo.rotation.x = 0;
  partes.tornozeloDireito.rotation.x = 0;

  // ----- Braços: cada um balança junto com a perna do outro lado -----
  const balancoDosBracos = 0.95 * corrida;
  partes.ombroEsquerdo.rotation.x = balanco * balancoDosBracos;
  partes.ombroDireito.rotation.x = -balanco * balancoDosBracos;
  // Parado: braços quase retos e um pouco abertos. Correndo: cotovelos bem dobrados.
  const respiracao = Math.sin(estado.tempoParado * RITMO_DA_RESPIRACAO);
  partes.cotoveloEsquerdo.rotation.x = -(0.15 + 1.2 * corrida);
  partes.cotoveloDireito.rotation.x = -(0.15 + 1.2 * corrida);
  const aberturaDosBracos = 0.14 + 0.1 * corrida + 0.02 * respiracao * parado;
  partes.ombroEsquerdo.rotation.z = -aberturaDosBracos;
  partes.ombroDireito.rotation.z = aberturaDosBracos;

  // ----- Tronco: inclina para a frente e torce no ritmo das passadas -----
  partes.tronco.rotation.x = 0.28 * corrida;
  partes.tronco.rotation.y = balanco * 0.2 * corrida;
  // Respiração: o peito sobe e desce só quando parado
  partes.peito.scale.y = 1 + 0.025 * respiracao * parado;

  // ----- Quadril: quica duas vezes por passada (mais baixo quando as pernas estão abertas) -----
  partes.quadril.position.y = ALTURA_DO_QUADRIL + corrida * (0.05 * subida * subida - 0.035);
  partes.quadril.rotation.y = -balanco * 0.12 * corrida; // quadril torce ao contrário do tronco

  // ----- Inclinação na curva: o corpo deita para dentro da curva -----
  const inclinacaoDesejada = Math.max(
    -INCLINACAO_MAXIMA_NA_CURVA,
    Math.min(INCLINACAO_MAXIMA_NA_CURVA, -velocidadeDeGiro * 0.05 * corrida)
  );
  const fracaoDaInclinacao = 1 - Math.exp(-SUAVIDADE_DA_INCLINACAO * segundosDesdeUltimoQuadro);
  estado.inclinacaoNaCurva += (inclinacaoDesejada - estado.inclinacaoNaCurva) * fracaoDaInclinacao;
  partes.quadril.rotation.z = estado.inclinacaoNaCurva;

  // ----- Cabeça: parado, olha devagar para os lados -----
  partes.cabeca.rotation.y = Math.sin(estado.tempoParado * 0.5) * 0.25 * parado;
  partes.cabeca.rotation.x = -0.1 * corrida; // correndo, levanta o queixo para olhar à frente
}

// ---------- Poses especiais (usadas no despertar do tanque) ----------

// Volta todas as juntas para a posição neutra (em pé, braços retos)
function zerarPose(partes) {
  for (const junta of [
    partes.tronco, partes.cabeca, partes.pernaEsquerda, partes.pernaDireita,
    partes.joelhoEsquerdo, partes.joelhoDireito, partes.tornozeloEsquerdo, partes.tornozeloDireito,
    partes.ombroEsquerdo, partes.ombroDireito, partes.cotoveloEsquerdo, partes.cotoveloDireito,
  ]) {
    junta.rotation.set(0, 0, 0);
  }
  partes.quadril.rotation.set(0, 0, 0);
  partes.quadril.position.y = ALTURA_DO_QUADRIL;
  partes.peito.scale.y = 1;
}

// Dormindo no líquido: cabeça baixa, braços boiando para os lados, pernas soltas
export function aplicarPoseFlutuando(partes, tempo) {
  if (!partes) return;
  zerarPose(partes);
  const ondulacao = Math.sin(tempo * 1.2);
  partes.cabeca.rotation.x = 0.35;
  partes.tronco.rotation.x = 0.08;
  partes.ombroEsquerdo.rotation.z = -0.55 - 0.08 * ondulacao;
  partes.ombroDireito.rotation.z = 0.55 + 0.08 * ondulacao;
  partes.cotoveloEsquerdo.rotation.x = -0.35;
  partes.cotoveloDireito.rotation.x = -0.35;
  partes.pernaEsquerda.rotation.x = -0.15 + 0.06 * ondulacao;
  partes.pernaDireita.rotation.x = 0.05 - 0.06 * ondulacao;
  partes.joelhoEsquerdo.rotation.x = 0.3;
  partes.joelhoDireito.rotation.x = 0.45;
  partes.tornozeloEsquerdo.rotation.x = 0.4; // pés apontando para baixo
  partes.tornozeloDireito.rotation.x = 0.4;
}

// Caindo: acorda assustado, braços para cima, pernas encolhidas
export function aplicarPoseCaindo(partes, tempo) {
  if (!partes) return;
  zerarPose(partes);
  const sacudida = Math.sin(tempo * 25) * 0.15; // braços se debatendo
  partes.cabeca.rotation.x = -0.25;
  partes.ombroEsquerdo.rotation.z = -2.3 - sacudida;
  partes.ombroDireito.rotation.z = 2.3 - sacudida;
  partes.cotoveloEsquerdo.rotation.x = -0.4;
  partes.cotoveloDireito.rotation.x = -0.4;
  partes.pernaEsquerda.rotation.x = -0.5;
  partes.pernaDireita.rotation.x = -0.2;
  partes.joelhoEsquerdo.rotation.x = 0.9;
  partes.joelhoDireito.rotation.x = 0.6;
}

// Agachado depois da queda: joelhos bem dobrados, tronco para a frente, mãos perto do chão.
// SOMA a pose por cima da pose atual: quantoAgachado 1 = agachado, 0 = sem efeito.
// Assim, para levantar, é só diminuir quantoAgachado aos poucos depois de animarPersonagem.
export function somarPoseAgachado(partes, quantoAgachado) {
  if (!partes || quantoAgachado <= 0) return;
  const dobraDaCoxa = 1.05 * quantoAgachado;
  const dobraDoJoelho = 1.95 * quantoAgachado;
  partes.pernaEsquerda.rotation.x -= dobraDaCoxa;
  partes.pernaDireita.rotation.x -= dobraDaCoxa;
  partes.joelhoEsquerdo.rotation.x += dobraDoJoelho;
  partes.joelhoDireito.rotation.x += dobraDoJoelho;
  // Pés retos no chão: o tornozelo desfaz o giro de coxa + joelho
  partes.tornozeloEsquerdo.rotation.x -= dobraDoJoelho - dobraDaCoxa;
  partes.tornozeloDireito.rotation.x -= dobraDoJoelho - dobraDaCoxa;
  // Quadril desce o quanto as pernas dobradas encurtam
  partes.quadril.position.y -= 0.25 * quantoAgachado;
  partes.tronco.rotation.x += 0.55 * quantoAgachado;
  partes.cabeca.rotation.x += 0.15 * quantoAgachado;
  // Braços para a frente e para baixo, apoiando no chão
  partes.ombroEsquerdo.rotation.x -= 0.75 * quantoAgachado;
  partes.ombroDireito.rotation.x -= 0.75 * quantoAgachado;
  partes.ombroEsquerdo.rotation.z -= 0.2 * quantoAgachado;
  partes.ombroDireito.rotation.z += 0.2 * quantoAgachado;
}
