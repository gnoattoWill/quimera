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
