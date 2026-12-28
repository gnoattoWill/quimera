// Animação do personagem feita por código (sem arquivos de animação), dobrando as juntas
// montadas em personagem.js. Estilo atlético e bem exagerado, de plataforma 3D dos anos 90:
// - correndo: passadas enormes, joelhos lá no alto, braços bombeando com os cotovelos
//   dobrados, tronco bem inclinado e torcendo, corpo quicando a cada passo;
// - "achatar e esticar": o corpo achata quando o pé bate no chão e estica no ar;
// - arrancada e freada: inclina mais para a frente ao arrancar e joga o corpo para trás ao frear;
// - nas curvas: o corpo deita para dentro da curva;
// - parado: respiração forte, peso passando de um pé para o outro, cabeça olhando em volta.
import * as THREE from 'three';
import { ALTURA_DO_QUADRIL, COMPRIMENTO_DA_COXA, COMPRIMENTO_DA_CANELA, METADE_DO_ANTEBRACO } from './personagem.js';

const PASSADAS_POR_SEGUNDO_ANDANDO = 1.6;
const PASSADAS_POR_SEGUNDO_CORRENDO = 3.4;
const SUAVIDADE_DA_INTENSIDADE = 10; // quão rápido passa de parado para correndo
const SUAVIDADE_DA_INCLINACAO = 8;
const INCLINACAO_MAXIMA_NA_CURVA = 0.5; // radianos
const RITMO_DA_RESPIRACAO = 2.4;
const FORCA_DA_ARRANCADA = 0.09; // quanto a mudança de velocidade inclina o corpo
const SUAVIDADE_DA_ARRANCADA = 5;
// Quanto o cotovelo pode dobrar (radianos). Mais que isso, a mão e o antebraço largo
// (e as garras) entram no braço de cima.
const DOBRA_MAXIMA_DO_COTOVELO = 1.45;
const PASSO_PARA_A_FRENTE = { frente: 1, lado: 0 };
const SUAVIDADE_DA_DIRECAO_DO_PASSO = 10;

// Estado guardado entre um quadro e outro, um por personagem
export function criarEstadoDaAnimacao() {
  return {
    faseDaPassada: 0,
    tempoParado: 0,
    intensidadeSuavizada: 0,
    inclinacaoNaCurva: 0,
    inclinacaoDaArrancada: 0, // positiva ao arrancar (para a frente), negativa ao frear (para trás)
    frenteDoPasso: 1, // direção do passo suavizada (para não trocar de uma vez ao virar o joystick)
    ladoDoPasso: 0,
  };
}

// intensidadeDoMovimento: 0 (parado) a 1 (correndo no máximo).
// velocidadeDeGiro: quanto o corpo está virando, em radianos por segundo (positivo = para a esquerda).
// direcaoDoPasso (mira travada): { frente, lado } para onde anda em relação a onde olha.
//   frente -1 = de costas (as passadas vão ao contrário); lado ±1 = passos de lado.
export function animarPersonagem(partes, estado, segundosDesdeUltimoQuadro, intensidadeDoMovimento, velocidadeDeGiro = 0, direcaoDoPasso = PASSO_PARA_A_FRENTE) {
  if (!partes) return;
  const intervalo = Math.max(segundosDesdeUltimoQuadro, 0.0001);

  const fracao = 1 - Math.exp(-SUAVIDADE_DA_INTENSIDADE * segundosDesdeUltimoQuadro);
  const intensidadeAnterior = estado.intensidadeSuavizada;
  estado.intensidadeSuavizada += (intensidadeDoMovimento - estado.intensidadeSuavizada) * fracao;
  const corrida = estado.intensidadeSuavizada; // 0 = parado, 1 = correndo
  const parado = 1 - corrida;

  // Arrancada e freada: quanto a velocidade mudou neste quadro
  const mudancaDeVelocidade = (estado.intensidadeSuavizada - intensidadeAnterior) / intervalo;
  const inclinacaoDesejadaDaArrancada = Math.max(-0.5, Math.min(0.4, mudancaDeVelocidade * FORCA_DA_ARRANCADA));
  const fracaoDaArrancada = 1 - Math.exp(-SUAVIDADE_DA_ARRANCADA * segundosDesdeUltimoQuadro);
  estado.inclinacaoDaArrancada += (inclinacaoDesejadaDaArrancada - estado.inclinacaoDaArrancada) * fracaoDaArrancada;

  // Passadas mais rápidas quanto mais rápido anda
  const passadasPorSegundo =
    PASSADAS_POR_SEGUNDO_ANDANDO + (PASSADAS_POR_SEGUNDO_CORRENDO - PASSADAS_POR_SEGUNDO_ANDANDO) * corrida;
  if (corrida > 0.02) estado.faseDaPassada += segundosDesdeUltimoQuadro * passadasPorSegundo * Math.PI * 2;
  estado.tempoParado += segundosDesdeUltimoQuadro;

  const balanco = Math.sin(estado.faseDaPassada); // -1 a 1: qual perna está na frente
  const subida = Math.cos(estado.faseDaPassada); // usado para dobrar o joelho que volta
  const respiracao = Math.sin(estado.tempoParado * RITMO_DA_RESPIRACAO);
  const trocaDePeso = Math.sin(estado.tempoParado * 0.9); // parado, passa o peso de um pé para o outro

  // Direção do passo (mira travada): suaviza para a troca não ser brusca
  const fracaoDaDirecao = 1 - Math.exp(-SUAVIDADE_DA_DIRECAO_DO_PASSO * segundosDesdeUltimoQuadro);
  estado.frenteDoPasso += (direcaoDoPasso.frente - estado.frenteDoPasso) * fracaoDaDirecao;
  estado.ladoDoPasso += (direcaoDoPasso.lado - estado.ladoDoPasso) * fracaoDaDirecao;
  const frenteDoPasso = estado.frenteDoPasso; // 1 frente, -1 de costas, 0 de lado
  const ladoDoPasso = estado.ladoDoPasso;
  const paraAFrente = Math.max(0, frenteDoPasso); // 0 de lado ou de costas

  // ----- Pernas: passadas enormes, joelho sobe alto quando a perna vem para a frente -----
  // (rotação negativa leva a perna para a frente; positiva dobra o joelho para trás)
  // De costas, a passada vai ao contrário; de lado, as pernas abrem e fecham para o lado.
  const aberturaDaPassada = 1.05 * corrida * frenteDoPasso;
  const subidaDoJoelho = 0.5 * corrida * (0.4 + 0.6 * paraAFrente);
  partes.pernaDireita.rotation.x = -balanco * aberturaDaPassada - Math.max(0, subida) * subidaDoJoelho;
  partes.pernaEsquerda.rotation.x = balanco * aberturaDaPassada - Math.max(0, -subida) * subidaDoJoelho;
  partes.joelhoDireito.rotation.x = corrida * (0.25 + 1.6 * Math.max(0, subida));
  partes.joelhoEsquerdo.rotation.x = corrida * (0.25 + 1.6 * Math.max(0, -subida));
  partes.tornozeloDireito.rotation.x = 0;
  partes.tornozeloEsquerdo.rotation.x = 0;
  // Parado: pernas um pouco abertas, base firme. De lado: as pernas abrem e cruzam no ritmo do passo.
  const passoDeLado = balanco * 0.45 * corrida * ladoDoPasso;
  partes.pernaDireita.rotation.z = -0.06 * parado + passoDeLado;
  partes.pernaEsquerda.rotation.z = 0.06 * parado + passoDeLado;

  // ----- Braços: bombeiam forte, cada um junto com a perna do outro lado -----
  // (de costas os braços balançam ao contrário e menos; de lado quase não balançam)
  const balancoDosBracos = 1.35 * corrida * frenteDoPasso * (0.4 + 0.6 * paraAFrente);
  partes.ombroDireito.rotation.x = balanco * balancoDosBracos - 0.15 * corrida;
  partes.ombroEsquerdo.rotation.x = -balanco * balancoDosBracos - 0.15 * corrida;
  // Correndo: cotovelos dobrados, e dobram mais quando o braço vem para a frente
  // (sem passar de DOBRA_MAXIMA_DO_COTOVELO, senão a mão entra no braço)
  partes.cotoveloDireito.rotation.x = -(0.2 + corrida * (1.0 + 0.3 * Math.max(0, -balanco)));
  partes.cotoveloEsquerdo.rotation.x = -(0.2 + corrida * (1.0 + 0.3 * Math.max(0, balanco)));
  limitarDobraDosCotovelos(partes);
  const aberturaDosBracos = 0.2 + 0.12 * corrida + 0.04 * respiracao * parado;
  partes.ombroDireito.rotation.z = -aberturaDosBracos;
  partes.ombroEsquerdo.rotation.z = aberturaDosBracos;
  partes.ombroDireito.rotation.y = 0; // (a pegada de 2 mãos gira o ombro em y)
  partes.ombroEsquerdo.rotation.y = 0;

  // ----- Tronco: bem inclinado para a frente, torcendo no ritmo das passadas -----
  // (andando de lado ou de costas, o tronco fica mais em pé, de olho no alvo)
  const inclinacaoDaCorrida = 0.1 + 0.22 * paraAFrente;
  partes.tronco.rotation.x = inclinacaoDaCorrida * corrida + estado.inclinacaoDaArrancada * paraAFrente;
  partes.tronco.rotation.y = balanco * 0.32 * corrida * paraAFrente;
  partes.tronco.rotation.z = trocaDePeso * 0.05 * parado;
  // Respiração forte quando parado: peito enche e esvazia
  partes.peito.scale.y = 1 + 0.05 * respiracao * parado;
  partes.peito.scale.x = 1 + 0.025 * respiracao * parado;

  // ----- Quadril: quica alto duas vezes por passada -----
  const pernasAbertas = balanco * balanco; // 1 quando o pé bate no chão, 0 no meio do passo
  partes.quadril.position.y = ALTURA_DO_QUADRIL + corrida * (0.09 * (1 - pernasAbertas) - 0.06)
    + 0.008 * respiracao * parado;
  partes.quadril.position.x = trocaDePeso * 0.025 * parado;
  partes.quadril.rotation.y = -balanco * 0.2 * corrida * paraAFrente; // quadril torce ao contrário do tronco
  partes.quadril.rotation.x = 0;

  // ----- Achatar e esticar: achata quando o pé bate no chão, estica no ar -----
  const achatamento = corrida * (0.07 * pernasAbertas - 0.04);
  partes.quadril.scale.set(1 + achatamento * 0.5, 1 - achatamento, 1 + achatamento * 0.5);

  // ----- Inclinação na curva: o corpo deita para dentro da curva -----
  const inclinacaoDesejada = Math.max(
    -INCLINACAO_MAXIMA_NA_CURVA,
    Math.min(INCLINACAO_MAXIMA_NA_CURVA, -velocidadeDeGiro * 0.07 * corrida * paraAFrente)
  );
  const fracaoDaInclinacao = 1 - Math.exp(-SUAVIDADE_DA_INCLINACAO * segundosDesdeUltimoQuadro);
  estado.inclinacaoNaCurva += (inclinacaoDesejada - estado.inclinacaoNaCurva) * fracaoDaInclinacao;
  partes.quadril.rotation.z = estado.inclinacaoNaCurva;

  // ----- Cabeça: correndo, balança com o passo e olha à frente; parado, olha em volta -----
  partes.cabeca.rotation.y = Math.sin(estado.tempoParado * 0.5) * 0.35 * parado - balanco * 0.15 * corrida * paraAFrente;
  partes.cabeca.rotation.x = -(0.08 + 0.18 * paraAFrente) * corrida - estado.inclinacaoDaArrancada * 0.6 * paraAFrente + 0.03 * respiracao * parado;
  partes.cabeca.rotation.z = 0;

  balancarRabo(partes, estado, corrida);

  // ----- Arma de 2 mãos: apoiada no ombro (decisão do dono, etapa 16.11). Só sai dele no
  // golpe, no tiro e na recarga: o combate baixa partes.pesoNoOmbro (0 = na frente da barriga,
  // com as duas mãos no cabo, de onde os golpes partem). Sem combate, fica no ombro.
  devolverEixoParaAMao(partes);
  if (partes.eixoNasMaos) {
    const pesoNoOmbro = partes.pesoNoOmbro ?? 1;
    if (pesoNoOmbro < 1) {
      partes.ombroDireito.rotation.x = -0.3 - 0.35 * corrida + balanco * 0.12 * corrida; // correndo, levanta (não arrasta no chão)
      partes.ombroDireito.rotation.z = 0.3;
      partes.cotoveloDireito.rotation.x = -0.95;
      segurarComAsDuasMaos(partes);
    }
    aplicarPoseDoPeixeNoOmbro(partes, pesoNoOmbro);
  }
}

// ----- Rabo do macaquinho (versão 1.0.2): uma onda passa da base até a ponta, de um lado para
// o outro; andando, balança mais e mais rápido. Cada pedaço gira em volta da curva dele.
const RITMO_DO_RABO_PARADO = 1.6; // radianos por segundo
const BALANCO_DO_RABO_PARADO = 0.12; // radianos por pedaço
const BALANCO_DO_RABO_CORRENDO = 0.22;
function balancarRabo(partes, estado, corrida) {
  if (!partes.rabo) return;
  const tempo = estado.tempoParado * RITMO_DO_RABO_PARADO + estado.faseDaPassada * 0.5;
  const balanco = BALANCO_DO_RABO_PARADO + BALANCO_DO_RABO_CORRENDO * corrida;
  for (let indice = 0; indice < partes.rabo.length; indice++) {
    const pedaco = partes.rabo[indice];
    pedaco.rotation.z = Math.sin(tempo - indice * 0.55) * balanco;
    pedaco.rotation.x = pedaco.userData.curva + Math.sin(tempo * 0.7 - indice * 0.4) * 0.06;
  }
}

// ---------- Mãos que alcançam um ponto (cinemática inversa) ----------
// Dado um ponto (no espaço do tronco, o pai dos ombros), calcula quanto dobrar o cotovelo
// (lei dos cossenos) e para onde virar o ombro para a mão chegar lá. O cotovelo fica apontando
// para fora e para baixo, como numa pegada natural. Se o ponto estiver longe demais, o braço
// estica na direção dele. Usado para as duas mãos nas armas de 2 mãos e nas recargas.
const direcaoAteOPonto = new THREE.Vector3();
const maoComOBracoParado = new THREE.Vector3();
const cotoveloGirado = new THREE.Vector3();
const COTOVELO_PARA_FORA = {
  direita: new THREE.Vector3(-1, -1, -0.3).normalize(),
  esquerda: new THREE.Vector3(1, -1, -0.3).normalize(),
};
const direcaoDoCotoveloNoPlano = new THREE.Vector3();
const cotoveloNoPlano = new THREE.Vector3();
const giroAteOPonto = new THREE.Quaternion();
const giroEmVoltaDoBraco = new THREE.Quaternion();
const PARA_BAIXO = new THREE.Vector3(0, -1, 0);
const pontoNoTronco = new THREE.Vector3();
const PONTO_DA_SEGUNDA_MAO = new THREE.Vector3(0, -0.13, 0); // no eixo do golpe, logo abaixo da mão direita

// Leva um ponto do espaço de "objeto" (uma peça presa no corpo) até o espaço do tronco
function levarAteOTronco(partes, objeto, ponto) {
  for (let atual = objeto; atual && atual !== partes.tronco; atual = atual.parent) {
    atual.updateMatrix();
    ponto.applyMatrix4(atual.matrix);
  }
  return ponto;
}

// Leva a mão do lado ('direita' ou 'esquerda') até o ponto (espaço do tronco).
// peso: 1 = vai até lá; menos que 1 = mistura com a pose que já estava.
export function alcancarPonto(partes, lado, ponto, peso = 1) {
  if (peso <= 0) return;
  const ehDireita = lado === 'direita';
  const ombro = ehDireita ? partes.ombroDireito : partes.ombroEsquerdo;
  const cotovelo = ehDireita ? partes.cotoveloDireito : partes.cotoveloEsquerdo;
  const encaixe = ehDireita ? partes.encaixeDaMaoDireita : partes.encaixeDaMaoEsquerda;
  const comprimentoDoBraco = cotovelo.position.length();
  const comprimentoDoAntebraco = encaixe.position.length() + METADE_DO_ANTEBRACO + 0.1;
  direcaoAteOPonto.subVectors(ponto, ombro.position);
  const distancia = Math.min(Math.max(direcaoAteOPonto.length(), 0.12), comprimentoDoBraco + comprimentoDoAntebraco - 0.001);
  direcaoAteOPonto.normalize();
  // Dobra do cotovelo para a mão ficar a essa distância do ombro
  const cossenoDaDobra = (distancia * distancia - comprimentoDoBraco ** 2 - comprimentoDoAntebraco ** 2) / (2 * comprimentoDoBraco * comprimentoDoAntebraco);
  const dobra = -Math.min(Math.acos(Math.min(1, Math.max(-1, cossenoDaDobra))), DOBRA_MAXIMA_DO_COTOVELO + 0.3);
  // Onde a mão estaria com o ombro sem girar; gira o ombro para ela apontar para o ponto
  maoComOBracoParado.set(0, -comprimentoDoBraco - comprimentoDoAntebraco * Math.cos(dobra), -comprimentoDoAntebraco * Math.sin(dobra)).normalize();
  giroAteOPonto.setFromUnitVectors(maoComOBracoParado, direcaoAteOPonto);
  // Gira em volta da linha ombro→mão até o cotovelo ficar o mais perto possível de "fora e baixo"
  const paraFora = COTOVELO_PARA_FORA[lado];
  cotoveloGirado.copy(PARA_BAIXO).applyQuaternion(giroAteOPonto);
  cotoveloNoPlano.copy(cotoveloGirado).addScaledVector(direcaoAteOPonto, -cotoveloGirado.dot(direcaoAteOPonto));
  direcaoDoCotoveloNoPlano.copy(paraFora).addScaledVector(direcaoAteOPonto, -paraFora.dot(direcaoAteOPonto));
  const anguloEmVolta = Math.atan2(
    direcaoAteOPonto.dot(cotoveloGirado.crossVectors(cotoveloNoPlano, direcaoDoCotoveloNoPlano)),
    cotoveloNoPlano.dot(direcaoDoCotoveloNoPlano)
  );
  giroEmVoltaDoBraco.setFromAxisAngle(direcaoAteOPonto, anguloEmVolta);
  giroEmVoltaDoBraco.multiply(giroAteOPonto);
  ombro.quaternion.slerp(giroEmVoltaDoBraco, peso);
  cotovelo.rotation.set(cotovelo.rotation.x + (dobra - cotovelo.rotation.x) * peso, 0, 0);
}

// A arma de 2 mãos fica presa na mão direita; a esquerda vai até o cabo (ou até
// pontoNasPecas, um ponto no espaço das peças da arma). Chamar DEPOIS de qualquer pose
// que mexa no braço direito (correr, guarda, golpe).
// Com a arma no ombro (partes.pesoNoOmbro = 1), a mão esquerda fica livre.
function segurarComAsDuasMaos(partes) {
  const pecas = partes?.eixoNasMaos;
  if (!pecas) return;
  const peso = 1 - (partes.pesoNoOmbro ?? 0);
  if (peso <= 0) return;
  pontoNoTronco.copy(PONTO_DA_SEGUNDA_MAO);
  alcancarPonto(partes, 'esquerda', levarAteOTronco(partes, pecas, pontoNoTronco), peso);
}

// Arma de 2 mãos apoiada no ombro direito: a mão direita fica na frente do ombro e a arma
// (lâmina do espadão) vai para trás e para cima, por cima do ombro.
// peso: 0 = não mexe; 1 = no ombro.
const PONTO_DA_MAO_NO_OMBRO = new THREE.Vector3(-0.27, 0.2, 0.24);
const DIRECAO_NO_OMBRO = new THREE.Vector3(-0.4, 0.55, -0.74).normalize();
const PARA_BAIXO_NAS_PECAS = new THREE.Vector3(0, -1, 0); // a lâmina e a culatra ficam em -y
const GIRO_NO_OMBRO = new THREE.Quaternion().setFromUnitVectors(PARA_BAIXO_NAS_PECAS, DIRECAO_NO_OMBRO);
const pontoDaMaoNoOmbro = new THREE.Vector3();
// O polvo vai como um saco grande nas costas (versão 1.2.2, pedido do dono): o punho na frente do ombro segura os tentáculos,
// que passam por cima dele; a cabeça pende atrás (polvo.js). O corpo se inclina um pouco com o peso
const PONTO_DA_MAO_COM_O_SACO = new THREE.Vector3(-0.2, 0.3, 0.27);
const INCLINACAO_COM_O_SACO = 0.14; // radianos
const GIRO_DO_SACO = (() => {
  const paraTras = new THREE.Vector3(-0.12, 0.2, -0.97).normalize(); // para onde os tentáculos vão, a partir da mão (-y nas peças)
  const lado = new THREE.Vector3(0, 1, 0).cross(paraTras).normalize();
  const paraCima = paraTras.clone().cross(lado); // +z nas peças: a cara dele, virada para cima, olha para trás quando a cabeça pende
  const doisY = paraTras.clone().negate();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(doisY.clone().cross(paraCima), doisY, paraCima));
})();
function aplicarPoseDoPeixeNoOmbro(partes, peso) {
  const pecas = partes?.eixoNasMaos;
  if (!pecas || peso <= 0) return;
  if (partes.carregaComoSaco) partes.tronco.rotation.x += INCLINACAO_COM_O_SACO * peso;
  alcancarPonto(partes, 'direita', pontoDaMaoNoOmbro.copy(partes.carregaComoSaco ? PONTO_DA_MAO_COM_O_SACO : PONTO_DA_MAO_NO_OMBRO), peso);
  colocarPecasNoTronco(partes, pecas, partes.carregaComoSaco ? GIRO_DO_SACO : GIRO_NO_OMBRO, peso);
}

// Volta as peças das armas para o lugar normal (na mão). Chamado no começo de cada
// quadro (animarPersonagem), antes das poses que mexem nelas (arma de 2 mãos no ombro).
function devolverEixoParaAMao({ eixoDoGolpe }) {
  if (!eixoDoGolpe) return;
  eixoDoGolpe.position.set(0, 0, 0);
  eixoDoGolpe.quaternion.identity();
}

// Põe as peças da arma num lugar fixo do tronco (ex.: o espadão apoiado no ombro),
// mesmo estando presas na mão direita: calcula o giro e a posição delas dentro da mão.
// peso: 0 = na mão; 1 = no lugar pedido. Só gira: ele fica na mão.
const matrizDoPai = new THREE.Matrix4();
const matrizDesejada = new THREE.Matrix4();
const posicaoCalculada = new THREE.Vector3();
const giroCalculado = new THREE.Quaternion();
const escalaCalculada = new THREE.Vector3();
function colocarPecasNoTronco(partes, pecas, giroNoTronco, peso) {
  matrizDoPai.identity();
  for (let atual = pecas.parent; atual && atual !== partes.tronco; atual = atual.parent) {
    atual.updateMatrix();
    matrizDoPai.premultiply(atual.matrix);
  }
  matrizDesejada.compose(posicaoCalculada.set(0, 0, 0), giroNoTronco, pecas.scale);
  matrizDesejada.premultiply(matrizDoPai.invert());
  matrizDesejada.decompose(posicaoCalculada, giroCalculado, escalaCalculada);
  pecas.quaternion.slerp(giroCalculado, peso);
}

// Agachado depois da queda: joelhos bem dobrados, tronco para a frente, mãos perto do chão.
// SOMA a pose por cima da pose atual: quantoAgachado 1 = agachado, 0 = sem efeito.
// Assim, para levantar, é só diminuir quantoAgachado aos poucos depois de animarPersonagem.
export function somarPoseAgachado(partes, quantoAgachado) {
  if (!partes || quantoAgachado <= 0) return;
  const dobraDaCoxa = 1.05 * quantoAgachado;
  const dobraDoJoelho = 1.95 * quantoAgachado;
  partes.pernaDireita.rotation.x -= dobraDaCoxa;
  partes.pernaEsquerda.rotation.x -= dobraDaCoxa;
  partes.joelhoDireito.rotation.x += dobraDoJoelho;
  partes.joelhoEsquerdo.rotation.x += dobraDoJoelho;
  // Pés retos no chão: o tornozelo desfaz o giro de coxa + joelho
  partes.tornozeloDireito.rotation.x -= dobraDoJoelho - dobraDaCoxa;
  partes.tornozeloEsquerdo.rotation.x -= dobraDoJoelho - dobraDaCoxa;
  // Quadril desce o quanto as pernas dobradas encurtam (conta com o tamanho da coxa e da canela)
  const alturaDasPernasDobradas = COMPRIMENTO_DA_COXA * Math.cos(dobraDaCoxa) +
    COMPRIMENTO_DA_CANELA * Math.cos(dobraDoJoelho - dobraDaCoxa);
  partes.quadril.position.y -= COMPRIMENTO_DA_COXA + COMPRIMENTO_DA_CANELA - alturaDasPernasDobradas;
  partes.tronco.rotation.x += 0.55 * quantoAgachado;
  partes.cabeca.rotation.x += 0.15 * quantoAgachado;
  // Braços para a frente e para baixo, apoiando no chão
  partes.ombroDireito.rotation.x -= 0.75 * quantoAgachado;
  partes.ombroEsquerdo.rotation.x -= 0.75 * quantoAgachado;
  partes.ombroDireito.rotation.z -= 0.2 * quantoAgachado;
  partes.ombroEsquerdo.rotation.z += 0.2 * quantoAgachado;
}


// ---------- Poses de combate (somadas por cima da animação normal) ----------

// Guarda do modo de ataque: relaxada, braços meio dobrados e um pouco abertos,
// facões abaixo da barriga, prontos para cortar (antes eram punhos na frente do rosto). peso: 0 a 1.
export function somarPoseDeGuarda(partes, peso) {
  if (!partes || peso <= 0) return;
  // Arma de 2 mãos: o braço direito fica com ela no ombro (a guarda não mexe nele)
  const pesoDoBracoDireito = partes.eixoNasMaos ? 0 : peso;
  partes.ombroDireito.rotation.x -= 0.2 * pesoDoBracoDireito;
  partes.ombroEsquerdo.rotation.x -= 0.2 * peso;
  partes.ombroDireito.rotation.z -= 0.08 * pesoDoBracoDireito; // abre um pouco para os lados
  partes.ombroEsquerdo.rotation.z += 0.08 * peso;
  partes.cotoveloDireito.rotation.x -= 0.7 * pesoDoBracoDireito;
  partes.cotoveloEsquerdo.rotation.x -= 0.7 * peso;
  partes.tronco.rotation.x += 0.06 * peso; // curvado de leve para a frente, sem tensão
  // Correndo de guarda, a dobra da corrida + a da guarda passaria do limite
  limitarDobraDosCotovelos(partes);
  segurarComAsDuasMaos(partes);
}

// Não deixa os cotovelos dobrarem além do limite (a mão entraria no braço)
export function limitarDobraDosCotovelos(partes) {
  partes.cotoveloDireito.rotation.x = Math.max(partes.cotoveloDireito.rotation.x, -DOBRA_MAXIMA_DO_COTOVELO);
  partes.cotoveloEsquerdo.rotation.x = Math.max(partes.cotoveloEsquerdo.rotation.x, -DOBRA_MAXIMA_DO_COTOVELO);
}

// Leva o valor de uma junta em direção a um alvo (peso 0 = não muda, 1 = vai até o alvo)
function misturar(objeto, propriedade, alvo, peso) {
  objeto[propriedade] += (alvo - objeto[propriedade]) * peso;
}

// ---------- No ar e ataque aéreo (substituem a pose normal) ----------
// peso (0 a 1): quanto a pose manda (entra e sai suave). Usam misturar, então funcionam por cima
// de qualquer pose que já esteja no corpo.

// No ar (pulo ou queda de beirada). Versão 0.20.48 (decisão do dono): poses bem exageradas,
// para serem notadas, e nada balançando (nem a cabeça, nem o quadril da corrida):
// - subindo (subida = 1): estica o corpo todo, braços bem para cima, uma perna encolhida no peito
//   e a outra esticada para baixo, olhando para cima;
// - caindo (subida = 0): braços bem abertos para os lados e para cima, as duas pernas encolhidas
//   à frente, prontas para o pouso, olhando para o chão.
// (tempo fica para quem chama; não é mais usado aqui.)
export function aplicarPoseNoAr(partes, tempo, peso = 1, subida = 0) {
  if (!partes || peso <= 0) return;
  const entre = (caindo, subindo) => caindo + (subindo - caindo) * subida;
  // Tira o que sobra da corrida (o quique e a torção do quadril, a cabeça balançando)
  misturar(partes.quadril.position, 'y', ALTURA_DO_QUADRIL, peso);
  misturar(partes.quadril.position, 'x', 0, peso);
  misturar(partes.quadril.rotation, 'x', 0, peso);
  misturar(partes.quadril.rotation, 'y', 0, peso);
  misturar(partes.quadril.rotation, 'z', 0, peso);
  for (const eixo of ['x', 'y', 'z']) misturar(partes.quadril.scale, eixo, 1, peso);
  misturar(partes.tronco.rotation, 'x', entre(0.15, -0.25), peso); // subindo arqueia para trás
  misturar(partes.tronco.rotation, 'y', 0, peso);
  misturar(partes.tronco.rotation, 'z', 0, peso);
  misturar(partes.cabeca.rotation, 'x', entre(0.35, -0.4), peso);
  misturar(partes.cabeca.rotation, 'y', 0, peso);
  misturar(partes.cabeca.rotation, 'z', 0, peso);
  misturar(partes.ombroDireito.rotation, 'x', entre(-0.7, -2.9), peso);
  misturar(partes.ombroEsquerdo.rotation, 'x', entre(-0.7, -2.7), peso);
  misturar(partes.ombroDireito.rotation, 'z', entre(-2.3, -0.35), peso);
  misturar(partes.ombroEsquerdo.rotation, 'z', entre(2.3, 0.35), peso);
  misturar(partes.cotoveloDireito.rotation, 'x', entre(-0.45, -0.2), peso);
  misturar(partes.cotoveloEsquerdo.rotation, 'x', entre(-0.45, -0.2), peso);
  misturar(partes.pernaDireita.rotation, 'x', entre(-1.0, -1.45), peso);
  misturar(partes.pernaEsquerda.rotation, 'x', entre(-0.8, 0.25), peso);
  misturar(partes.joelhoDireito.rotation, 'x', entre(1.6, 2.0), peso);
  misturar(partes.joelhoEsquerdo.rotation, 'x', entre(1.4, 0.25), peso);
  misturar(partes.tornozeloDireito.rotation, 'x', 0, peso);
  misturar(partes.tornozeloEsquerdo.rotation, 'x', entre(0, 0.5), peso); // ponta do pé para baixo
}

// Se jogando no ar (versão 0.20.45, decisão do dono): andando no ar, o corpo inteiro tomba para
// a frente, na direção em que vai, com os braços esticados à frente e as pernas para trás
export function aplicarPoseSeJogando(partes, tempo, peso = 1) {
  if (!partes || peso <= 0) return;
  misturar(partes.quadril.rotation, 'x', 0.8, peso); // o corpo todo tomba para a frente
  misturar(partes.tronco.rotation, 'x', 0.15, peso);
  misturar(partes.tronco.rotation, 'y', 0, peso);
  misturar(partes.cabeca.rotation, 'x', -0.75, peso); // olha para a frente, não para o chão
  misturar(partes.ombroDireito.rotation, 'x', -2.5, peso);
  misturar(partes.ombroEsquerdo.rotation, 'x', -2.3, peso);
  misturar(partes.ombroDireito.rotation, 'z', -0.35, peso);
  misturar(partes.ombroEsquerdo.rotation, 'z', 0.35, peso);
  misturar(partes.cotoveloDireito.rotation, 'x', -0.25, peso);
  misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.35, peso);
  misturar(partes.pernaDireita.rotation, 'x', 0.35, peso); // pernas paradas (sem tremedeira)
  misturar(partes.pernaEsquerda.rotation, 'x', -0.1, peso);
  misturar(partes.joelhoDireito.rotation, 'x', 0.9, peso);
  misturar(partes.joelhoEsquerdo.rotation, 'x', 0.35, peso);
}

// Cambalhota ao pousar (versão 0.20.45, decisão do dono): encolhido, o corpo dá uma volta
// inteira para a frente rente ao chão. progresso: 0 a 1 durante a cambalhota.
// sentido: 1 = para a frente, -1 = para trás (jogado longe, versão 0.20.48); rebaixar: metros
// que o quadril desce (rente ao chão; no ar, 0).
export function aplicarPoseDeCambalhota(partes, progresso, sentido = 1, rebaixar = 0.3) {
  if (!partes) return;
  const giro = progresso * progresso * (3 - 2 * progresso);
  const encolhido = Math.min(1, Math.sin(Math.PI * progresso) * 1.8); // encolhe logo e solta no fim
  partes.quadril.rotation.x += Math.PI * 2 * giro * sentido;
  partes.quadril.position.y -= rebaixar * encolhido;
  misturar(partes.tronco.rotation, 'x', 0.8, encolhido);
  misturar(partes.tronco.rotation, 'y', 0, encolhido);
  misturar(partes.cabeca.rotation, 'x', 0.6, encolhido); // queixo no peito
  misturar(partes.pernaDireita.rotation, 'x', -1.7, encolhido); // joelhos no peito
  misturar(partes.pernaEsquerda.rotation, 'x', -1.6, encolhido);
  misturar(partes.joelhoDireito.rotation, 'x', 2.1, encolhido);
  misturar(partes.joelhoEsquerdo.rotation, 'x', 2.0, encolhido);
  misturar(partes.ombroDireito.rotation, 'x', -0.9, encolhido); // abraça as pernas
  misturar(partes.ombroEsquerdo.rotation, 'x', -0.9, encolhido);
  misturar(partes.ombroDireito.rotation, 'z', -0.3, encolhido);
  misturar(partes.ombroEsquerdo.rotation, 'z', 0.3, encolhido);
  misturar(partes.cotoveloDireito.rotation, 'x', -1.3, encolhido);
  misturar(partes.cotoveloEsquerdo.rotation, 'x', -1.3, encolhido);
}

// Corte horizontal, com as duas mãos: a direita abre para o lado, na altura do ombro, e varre na frente do corpo até
// o outro lado, com o tronco girando junto. 'volta' (o F F): ao contrário, de dentro para fora.
// pose: a do passo (combos.js); recuo e extensao: 0 a 1 (preparo e golpe)
const EXAGERO_DO_CORTE = 1.21;
export function aplicarPoseDoCombo(partes, pose, recuo, extensao) {
  if (!partes) return;
  if (pose === 'cima') aplicarPoseDeCimaParaBaixo(partes, recuo, extensao);
  else if (pose === 'subir') aplicarPoseDeBaixoParaCima(partes, recuo, extensao);
  else if (pose === 'mergulho') aplicarPoseDeMergulho(partes, recuo, extensao);
  else if (pose === 'giro') aplicarPoseDeGiro(partes, recuo, extensao);
  else aplicarPoseDoCorte(partes, pose === 'volta' ? 1 : -1, recuo, extensao);
  limitarDobraDosCotovelos(partes);
  segurarComAsDuasMaos(partes);
}
function aplicarPoseDoCorte(partes, sinal, recuo, extensao) {
  if (recuo > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -1.2, recuo); // braço na altura do ombro
    misturar(partes.ombroDireito.rotation, 'z', sinal * 0.5, recuo); // aberto para fora
    misturar(partes.cotoveloDireito.rotation, 'x', -1.0, recuo);
    misturar(partes.ombroEsquerdo.rotation, 'x', -0.4, recuo);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -1.0, recuo);
    misturar(partes.tronco.rotation, 'y', sinal * 0.7 * EXAGERO_DO_CORTE, recuo); // torcido para trás
    misturar(partes.tronco.rotation, 'x', 0, recuo);
    misturar(partes.tronco.rotation, 'z', 0, recuo);
    misturar(partes.quadril.rotation, 'y', sinal * 0.25, recuo);
    misturar(partes.pernaEsquerda.rotation, 'x', -0.25, recuo);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0.4, recuo);
    misturar(partes.pernaDireita.rotation, 'x', 0.2, recuo);
    misturar(partes.cabeca.rotation, 'y', -sinal * 0.5, recuo);
  }
  if (extensao > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -1.35, extensao); // varreu a frente, na mesma altura
    misturar(partes.ombroDireito.rotation, 'z', -sinal * 0.45, extensao); // passou para o outro lado
    misturar(partes.cotoveloDireito.rotation, 'x', -0.2, extensao); // esticado
    misturar(partes.ombroEsquerdo.rotation, 'x', 0.3, extensao);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -1.1, extensao);
    misturar(partes.tronco.rotation, 'y', -sinal * 0.75 * EXAGERO_DO_CORTE, extensao);
    misturar(partes.tronco.rotation, 'x', 0.12, extensao);
    misturar(partes.tronco.rotation, 'z', 0, extensao);
    misturar(partes.quadril.rotation, 'y', -sinal * 0.35, extensao);
    partes.quadril.position.y -= 0.074 * extensao;
    misturar(partes.pernaEsquerda.rotation, 'x', -0.6 * EXAGERO_DO_CORTE, extensao);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0.55, extensao);
    misturar(partes.pernaDireita.rotation, 'x', 0.45 * EXAGERO_DO_CORTE, extensao);
    misturar(partes.cabeca.rotation, 'y', sinal * 0.5, extensao);
  }
}

// Golpe 4 (versão 1.1.25; era o 3): ergue o bicho por cima da cabeça, na ponta dos pés, e desce com o corpo todo
function aplicarPoseDeCimaParaBaixo(partes, recuo, extensao) {
  if (recuo > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -2.9, recuo);
    misturar(partes.ombroDireito.rotation, 'z', 0.12, recuo);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.9, recuo);
    misturar(partes.ombroEsquerdo.rotation, 'x', -2.6, recuo);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.9, recuo);
    misturar(partes.tronco.rotation, 'x', -0.32, recuo);
    misturar(partes.tronco.rotation, 'y', 0, recuo);
    misturar(partes.cabeca.rotation, 'x', -0.2, recuo);
    misturar(partes.pernaEsquerda.rotation, 'x', -0.3, recuo);
    misturar(partes.pernaDireita.rotation, 'x', 0.25, recuo);
    partes.quadril.position.y += 0.05 * recuo;
  }
  if (extensao > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -1.8, extensao); // o bicho para rente ao chão
    misturar(partes.ombroDireito.rotation, 'z', 0.1, extensao);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.1, extensao);
    misturar(partes.ombroEsquerdo.rotation, 'x', -1.6, extensao);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.5, extensao);
    misturar(partes.tronco.rotation, 'x', 0.55, extensao);
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.3, extensao);
    misturar(partes.pernaEsquerda.rotation, 'x', -0.85, extensao);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0.8, extensao);
    misturar(partes.pernaDireita.rotation, 'x', 0.5, extensao);
    partes.quadril.position.y -= 0.12 * extensao;
  }
}

// Lançamento (versão 1.1.26): do joelho até o alto, com o corpo esticado para trás
function aplicarPoseDeBaixoParaCima(partes, recuo, extensao) {
  if (recuo > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -0.5, recuo);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.2, recuo);
    misturar(partes.ombroEsquerdo.rotation, 'x', -0.4, recuo);
    misturar(partes.tronco.rotation, 'x', 0.45, recuo);
    misturar(partes.tronco.rotation, 'y', 0, recuo);
  }
  if (extensao > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -2.7, extensao);
    misturar(partes.ombroDireito.rotation, 'z', 0.1, extensao);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.15, extensao);
    misturar(partes.ombroEsquerdo.rotation, 'x', -2.3, extensao);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.6, extensao);
    misturar(partes.tronco.rotation, 'x', -0.25, extensao);
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.25, extensao);
  }
}

// Mergulho (versão 1.1.31): encolhe com o bicho por cima da cabeça e desce de cabeça, esticado, com ele na frente
function aplicarPoseDeMergulho(partes, recuo, extensao) {
  if (recuo > 0) {
    misturar(partes.quadril.rotation, 'x', -0.25, recuo);
    misturar(partes.ombroDireito.rotation, 'x', -2.9, recuo);
    misturar(partes.ombroEsquerdo.rotation, 'x', -2.7, recuo);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.9, recuo);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.9, recuo);
    misturar(partes.tronco.rotation, 'x', 0.1, recuo);
    misturar(partes.tronco.rotation, 'y', 0, recuo);
    misturar(partes.pernaEsquerda.rotation, 'x', -1.5, recuo);
    misturar(partes.pernaDireita.rotation, 'x', -1.3, recuo);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 1.9, recuo);
    misturar(partes.joelhoDireito.rotation, 'x', 1.9, recuo);
  }
  if (extensao > 0) {
    misturar(partes.quadril.rotation, 'x', 2.1, extensao);
    partes.quadril.position.y += 0.35 * extensao; // a cabeça não entra no chão
    misturar(partes.tronco.rotation, 'x', 0, extensao);
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.7, extensao);
    misturar(partes.ombroDireito.rotation, 'x', -2.8, extensao);
    misturar(partes.ombroDireito.rotation, 'z', 0.1, extensao);
    misturar(partes.ombroEsquerdo.rotation, 'x', -2.8, extensao);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.1, extensao);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.3, extensao);
    misturar(partes.pernaEsquerda.rotation, 'x', 0.15, extensao);
    misturar(partes.pernaDireita.rotation, 'x', 0.35, extensao);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0.3, extensao);
    misturar(partes.joelhoDireito.rotation, 'x', 0.7, extensao);
  }
}

// Giro (versão 1.1.37): torce o corpo com o bicho junto da barriga e roda com ele esticado, de lado para o chão, como quem
// gira um martelo. Quem roda o corpo é combate.js
function aplicarPoseDeGiro(partes, recuo, extensao) {
  if (recuo > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -0.8, recuo);
    misturar(partes.ombroDireito.rotation, 'z', -0.3, recuo);
    misturar(partes.cotoveloDireito.rotation, 'x', -1.4, recuo);
    misturar(partes.ombroEsquerdo.rotation, 'x', -0.6, recuo);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -1.4, recuo);
    misturar(partes.tronco.rotation, 'y', -0.5, recuo);
    misturar(partes.tronco.rotation, 'x', 0.2, recuo);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0.6, recuo);
    misturar(partes.joelhoDireito.rotation, 'x', 0.6, recuo);
    partes.quadril.position.y -= 0.08 * recuo;
  }
  if (extensao > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -1.5, extensao);
    misturar(partes.ombroDireito.rotation, 'z', 0.15, extensao);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.05, extensao);
    misturar(partes.ombroEsquerdo.rotation, 'x', -1.5, extensao);
    misturar(partes.ombroEsquerdo.rotation, 'z', -0.15, extensao);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.1, extensao);
    misturar(partes.tronco.rotation, 'x', -0.28, extensao); // para trás, fazendo força contra o peso
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.cabeca.rotation, 'x', 0.15, extensao);
    misturar(partes.pernaEsquerda.rotation, 'x', -0.5, extensao);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0.5, extensao);
    misturar(partes.pernaDireita.rotation, 'x', 0.35, extensao);
    misturar(partes.joelhoDireito.rotation, 'x', 0.35, extensao);
    partes.quadril.position.y -= 0.07 * extensao;
  }
}
