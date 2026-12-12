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

  // ----- Arma de 2 mãos: apoiada no ombro (decisão do dono, etapa 16.11). Só sai dele no
  // golpe, no tiro e na recarga: o combate baixa partes.pesoNoOmbro (0 = na frente da barriga,
  // com as duas mãos no cabo, de onde os golpes partem). Sem combate (HUB), fica no ombro.
  devolverPecasParaAMao(partes);
  if (partes.armaDeDuasMaos) {
    const pesoNoOmbro = partes.pesoNoOmbro ?? 1;
    if (pesoNoOmbro < 1) {
      partes.ombroDireito.rotation.x = -0.3 - 0.35 * corrida + balanco * 0.12 * corrida; // correndo, levanta (não arrasta no chão)
      partes.ombroDireito.rotation.z = 0.3;
      partes.cotoveloDireito.rotation.x = -0.95;
      segurarComAsDuasMaos(partes);
    }
    aplicarPoseDaArmaNoOmbro(partes, pesoNoOmbro);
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
function alcancarPonto(partes, lado, ponto, peso = 1) {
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
export function segurarComAsDuasMaos(partes, pontoNasPecas = null) {
  const pecas = partes?.armaDeDuasMaos;
  if (!pecas) return;
  const peso = 1 - (partes.pesoNoOmbro ?? 0);
  if (peso <= 0) return;
  pontoNoTronco.copy(pontoNasPecas || pecas.userData.pontoDaSegundaMao);
  alcancarPonto(partes, 'esquerda', levarAteOTronco(partes, pecas, pontoNoTronco), peso);
}

// Arma de 2 mãos apoiada no ombro direito: a mão direita fica na frente do ombro e a arma
// (lâmina do espadão) vai para trás e para cima, por cima do ombro.
// peso: 0 = não mexe; 1 = no ombro.
const PONTO_DA_MAO_NO_OMBRO = new THREE.Vector3(-0.27, 0.2, 0.24);
const DIRECAO_DA_ARMA_NO_OMBRO = new THREE.Vector3(-0.4, 0.55, -0.74).normalize();
const PARA_BAIXO_NAS_PECAS = new THREE.Vector3(0, -1, 0); // a lâmina e a culatra ficam em -y
const GIRO_DA_ARMA_NO_OMBRO = new THREE.Quaternion().setFromUnitVectors(PARA_BAIXO_NAS_PECAS, DIRECAO_DA_ARMA_NO_OMBRO);
const pontoDaMaoNoOmbro = new THREE.Vector3();
export function aplicarPoseDaArmaNoOmbro(partes, peso) {
  const pecas = partes?.armaDeDuasMaos;
  if (!pecas || peso <= 0) return;
  alcancarPonto(partes, 'direita', pontoDaMaoNoOmbro.copy(PONTO_DA_MAO_NO_OMBRO), peso);
  colocarPecasNoTronco(partes, pecas, GIRO_DA_ARMA_NO_OMBRO, null, peso);
}

// Volta as peças das armas para o lugar normal (na mão). Chamado no começo de cada
// quadro (animarPersonagem), antes das poses que mexem nelas (arma de 2 mãos no ombro).
function devolverPecasParaAMao(partes) {
  for (const encaixe of [partes.encaixeDaMaoDireita, partes.encaixeDaMaoEsquerda]) {
    if (!encaixe) continue;
    for (let i = 0; i < encaixe.children.length; i++) {
      const pecas = encaixe.children[i].userData.pecas;
      if (!pecas) continue;
      pecas.position.set(0, 0, 0);
      pecas.quaternion.identity();
    }
  }
}

// Põe as peças da arma num lugar fixo do tronco (ex.: o espadão apoiado no ombro),
// mesmo estando presas na mão direita: calcula o giro e a posição delas dentro da mão.
// peso: 0 = na mão; 1 = no lugar pedido. posicaoNoTronco null: só gira (fica na mão).
const matrizDoPai = new THREE.Matrix4();
const matrizDesejada = new THREE.Matrix4();
const posicaoCalculada = new THREE.Vector3();
const giroCalculado = new THREE.Quaternion();
const escalaCalculada = new THREE.Vector3();
function colocarPecasNoTronco(partes, pecas, giroNoTronco, posicaoNoTronco, peso) {
  matrizDoPai.identity();
  for (let atual = pecas.parent; atual && atual !== partes.tronco; atual = atual.parent) {
    atual.updateMatrix();
    matrizDoPai.premultiply(atual.matrix);
  }
  matrizDesejada.compose(posicaoNoTronco || posicaoCalculada.set(0, 0, 0), giroNoTronco, pecas.scale);
  matrizDesejada.premultiply(matrizDoPai.invert());
  matrizDesejada.decompose(posicaoCalculada, giroCalculado, escalaCalculada);
  if (posicaoNoTronco) pecas.position.lerp(posicaoCalculada, peso);
  pecas.quaternion.slerp(giroCalculado, peso);
}

// ---------- Poses especiais (usadas no despertar do tanque) ----------

// Volta todas as juntas para a posição neutra (em pé, braços retos)
function zerarPose(partes) {
  for (const junta of [
    partes.tronco, partes.cabeca, partes.pernaDireita, partes.pernaEsquerda,
    partes.joelhoDireito, partes.joelhoEsquerdo, partes.tornozeloDireito, partes.tornozeloEsquerdo,
    partes.ombroDireito, partes.ombroEsquerdo, partes.cotoveloDireito, partes.cotoveloEsquerdo,
  ]) {
    junta.rotation.set(0, 0, 0);
  }
  partes.quadril.rotation.set(0, 0, 0);
  partes.quadril.position.set(0, ALTURA_DO_QUADRIL, 0);
  partes.quadril.scale.set(1, 1, 1);
  partes.peito.scale.set(1, 1, 1);
}

// Dormindo no líquido: cabeça baixa, braços boiando um pouco abertos, pernas soltas.
// Os braços ficam perto do corpo para as mãos (e as garras) não atravessarem o vidro do tanque.
export function aplicarPoseFlutuando(partes, tempo) {
  if (!partes) return;
  zerarPose(partes);
  const ondulacao = Math.sin(tempo * 1.2);
  partes.cabeca.rotation.x = 0.35;
  partes.tronco.rotation.x = 0.08;
  partes.ombroDireito.rotation.z = -0.22 - 0.05 * ondulacao;
  partes.ombroEsquerdo.rotation.z = 0.22 + 0.05 * ondulacao;
  partes.ombroDireito.rotation.x = -0.15;
  partes.ombroEsquerdo.rotation.x = -0.15;
  partes.cotoveloDireito.rotation.x = -0.5;
  partes.cotoveloEsquerdo.rotation.x = -0.5;
  partes.pernaDireita.rotation.x = -0.15 + 0.06 * ondulacao;
  partes.pernaEsquerda.rotation.x = 0.05 - 0.06 * ondulacao;
  partes.joelhoDireito.rotation.x = 0.3;
  partes.joelhoEsquerdo.rotation.x = 0.45;
  partes.tornozeloDireito.rotation.x = 0.4; // pés apontando para baixo
  partes.tornozeloEsquerdo.rotation.x = 0.4;
}

// Mostrando um item (mostrarItem.js): braço direito esticado para cima segurando o item,
// peito estufado e o outro braço na cintura. SOMA por cima da pose atual: peso 0 = sem efeito,
// 1 = pose inteira (mistura aos poucos para entrar e sair sem pulo).
const POSE_MOSTRANDO_ITEM = [
  ['ombroDireito', 'z', -2.6], ['ombroDireito', 'x', -0.25], ['cotoveloDireito', 'x', -0.35],
  ['ombroEsquerdo', 'z', 0.45], ['cotoveloEsquerdo', 'x', -1.3],
  ['tronco', 'x', -0.12], ['cabeca', 'x', -0.15],
];
// Mostrando uma arma: o braço direito sobe pelo lado e vem um pouco para a frente, com a lâmina em pé, como quem
// apresenta a arma para a câmera (segurada do jeito de sempre, na mão direita).
const POSE_MOSTRANDO_ARMA = [
  ['ombroDireito', 'x', 0], ['ombroDireito', 'z', -1.6], ['ombroDireito', 'y', 1.0], ['cotoveloDireito', 'x', 0],
  ['ombroEsquerdo', 'z', 0.45], ['cotoveloEsquerdo', 'x', -1.3],
  ['tronco', 'x', -0.08], ['cabeca', 'x', -0.1],
];
export function aplicarPoseMostrandoItem(partes, peso, ehArma = false) {
  if (!partes || peso <= 0) return;
  for (const [nomeDaJunta, eixo, angulo] of (ehArma ? POSE_MOSTRANDO_ARMA : POSE_MOSTRANDO_ITEM)) {
    const rotacao = partes[nomeDaJunta].rotation;
    rotacao[eixo] += (angulo - rotacao[eixo]) * peso;
  }
}

// Caindo: acorda assustado, braços para cima, pernas encolhidas
export function aplicarPoseCaindo(partes, tempo) {
  if (!partes) return;
  zerarPose(partes);
  // Braços quase retos para cima (bem abertos, as mãos e garras atravessariam o vidro do tanque)
  const sacudida = Math.sin(tempo * 25) * 0.1; // braços se debatendo
  partes.cabeca.rotation.x = -0.25;
  partes.ombroDireito.rotation.z = -2.75 - sacudida;
  partes.ombroEsquerdo.rotation.z = 2.75 - sacudida;
  partes.cotoveloDireito.rotation.x = -0.4;
  partes.cotoveloEsquerdo.rotation.x = -0.4;
  partes.pernaDireita.rotation.x = -0.5;
  partes.pernaEsquerda.rotation.x = -0.2;
  partes.joelhoDireito.rotation.x = 0.9;
  partes.joelhoEsquerdo.rotation.x = 0.6;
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
  const pesoDoBracoDireito = partes.armaDeDuasMaos ? 0 : peso;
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
function limitarDobraDosCotovelos(partes) {
  partes.cotoveloDireito.rotation.x = Math.max(partes.cotoveloDireito.rotation.x, -DOBRA_MAXIMA_DO_COTOVELO);
  partes.cotoveloEsquerdo.rotation.x = Math.max(partes.cotoveloEsquerdo.rotation.x, -DOBRA_MAXIMA_DO_COTOVELO);
}

// Leva o valor de uma junta em direção a um alvo (peso 0 = não muda, 1 = vai até o alvo)
function misturar(objeto, propriedade, alvo, peso) {
  objeto[propriedade] += (alvo - objeto[propriedade]) * peso;
}

// Corte diagonal, com o corpo inteiro (substitui a pose dos braços, tronco e pernas).
// A mão desce na diagonal, de cima e de
// fora para baixo e para o outro lado, cortando na frente do corpo.
// - recuo (0 a 1): braço levantado alto e aberto, cotovelo dobrado, tronco torcido para trás;
// - extensao (0 a 1): o braço desceu cruzando o corpo, tronco girando junto, passo à frente;
// - forca (0 a 1): exagera tudo (para mãos mais pesadas no futuro).
// lado: 'esquerda' ou 'direita' (qual mão arranha).
// duasMaos: espadão; o braço abre menos para a mão esquerda alcançar o cabo.
function aplicarPoseDeGolpe(partes, lado, recuo, extensao, forca = 0, duasMaos = false) {
  if (!partes || (recuo <= 0 && extensao <= 0)) return;
  const aberturaDoRecuo = duasMaos ? 0.2 : 0.7;
  const cruzadaDaExtensao = duasMaos ? 0.45 : 0.75;
  const ehDireita = lado === 'direita';
  // O personagem olha para +z, então o lado direito dele fica em -x.
  // sinal = de que lado (x) está o ombro que arranha: -1 direita, +1 esquerda.
  // No ombro, rotation.z = sinal * valor positivo abre o braço para fora.
  const sinal = ehDireita ? -1 : 1;
  const ombroQueBate = ehDireita ? partes.ombroDireito : partes.ombroEsquerdo;
  const cotoveloQueBate = ehDireita ? partes.cotoveloDireito : partes.cotoveloEsquerdo;
  const ombroDoOutroLado = ehDireita ? partes.ombroEsquerdo : partes.ombroDireito;
  const cotoveloDoOutroLado = ehDireita ? partes.cotoveloEsquerdo : partes.cotoveloDireito;
  // A perna do lado oposto ao braço vai à frente
  const pernaDaFrente = ehDireita ? partes.pernaEsquerda : partes.pernaDireita;
  const joelhoDaFrente = ehDireita ? partes.joelhoEsquerdo : partes.joelhoDireito;
  const pernaDeTras = ehDireita ? partes.pernaDireita : partes.pernaEsquerda;
  const exagero = 1 + 0.35 * forca;

  // ----- Recuo: garra lá em cima, do lado de fora -----
  if (recuo > 0) {
    misturar(ombroQueBate.rotation, 'x', -2.0 * exagero, recuo); // braço para cima
    misturar(ombroQueBate.rotation, 'z', sinal * aberturaDoRecuo, recuo); // e aberto para fora
    misturar(cotoveloQueBate.rotation, 'x', -1.1, recuo); // garra acima da cabeça
    misturar(ombroDoOutroLado.rotation, 'x', -0.4, recuo);
    misturar(cotoveloDoOutroLado.rotation, 'x', -1.0, recuo);
    misturar(partes.tronco.rotation, 'y', sinal * 0.45 * exagero, recuo);
    misturar(partes.tronco.rotation, 'x', -0.08, recuo); // estica para trás um pouquinho
    misturar(partes.tronco.rotation, 'z', -sinal * 0.12, recuo); // inclina para o lado da garra
    misturar(partes.quadril.rotation, 'y', sinal * 0.2, recuo);
    misturar(pernaDaFrente.rotation, 'x', -0.3, recuo);
    misturar(joelhoDaFrente.rotation, 'x', 0.45, recuo);
    misturar(pernaDeTras.rotation, 'x', 0.25, recuo);
    misturar(partes.cabeca.rotation, 'y', -sinal * 0.35, recuo); // os olhos continuam no alvo
  }

  // ----- Extensão: a garra desceu cruzando a frente do corpo -----
  if (extensao > 0) {
    misturar(ombroQueBate.rotation, 'x', -0.85, extensao); // na frente, mais baixo
    misturar(ombroQueBate.rotation, 'z', -sinal * cruzadaDaExtensao, extensao); // passou para o outro lado
    misturar(cotoveloQueBate.rotation, 'x', -0.35, extensao); // quase esticado
    misturar(ombroDoOutroLado.rotation, 'x', 0.35, extensao); // o outro braço vai para trás
    misturar(cotoveloDoOutroLado.rotation, 'x', -1.2, extensao);
    misturar(partes.tronco.rotation, 'y', -sinal * 0.6 * exagero, extensao);
    misturar(partes.tronco.rotation, 'x', 0.32 * exagero, extensao); // curva para a frente no corte
    misturar(partes.tronco.rotation, 'z', sinal * 0.1, extensao);
    misturar(partes.quadril.rotation, 'y', -sinal * 0.3, extensao);
    partes.quadril.position.y -= (0.06 + 0.05 * forca) * extensao;
    // Passo: perna da frente avança e dobra, a de trás estica para empurrar
    misturar(pernaDaFrente.rotation, 'x', -0.7 * exagero, extensao);
    misturar(joelhoDaFrente.rotation, 'x', 0.6, extensao);
    misturar(pernaDeTras.rotation, 'x', 0.5 * exagero, extensao);
    misturar(partes.cabeca.rotation, 'y', sinal * 0.35, extensao);
  }
  segurarComAsDuasMaos(partes);
}

// ---------- Escalada, pulo da parede e ataque aéreo (substituem a pose normal) ----------
// peso (0 a 1): quanto a pose manda (entra e sai suave). Usam misturar, então funcionam por cima
// de qualquer pose que já esteja no corpo.

// Pernas, quadril e cabeça no lugar de partida das poses de corpo inteiro
function misturarQuadril(partes, alturaExtra, peso) {
  misturar(partes.quadril.position, 'y', ALTURA_DO_QUADRIL + alturaExtra, peso);
  misturar(partes.quadril.position, 'x', 0, peso);
  misturar(partes.quadril.rotation, 'x', 0, peso);
  misturar(partes.quadril.rotation, 'y', 0, peso);
  misturar(partes.quadril.rotation, 'z', 0, peso);
  partes.quadril.scale.set(1, 1, 1);
  partes.peito.scale.set(1, 1, 1);
}

// Escalando: de frente para a parede, os braços sobem um de cada vez (o de cima agarra, o de
// baixo puxa) e a perna do outro lado sobe junto, empurrando. Cabeça olhando para cima.
// faseDaSubida: anda enquanto sobe (parado na parede, fica pendurado com as duas mãos no alto).
export function aplicarPoseEscalando(partes, faseDaSubida, peso = 1) {
  if (!partes || peso <= 0) return;
  const troca = Math.sin(faseDaSubida); // 1: braço direito no alto e perna esquerda em cima
  const direitaEmCima = Math.max(0, troca);
  const esquerdaEmCima = Math.max(0, -troca);
  misturar(partes.ombroDireito.rotation, 'x', -2.5 - 0.45 * troca, peso);
  misturar(partes.ombroEsquerdo.rotation, 'x', -2.5 + 0.45 * troca, peso);
  misturar(partes.ombroDireito.rotation, 'z', -0.35, peso);
  misturar(partes.ombroEsquerdo.rotation, 'z', 0.35, peso);
  misturar(partes.ombroDireito.rotation, 'y', 0, peso);
  misturar(partes.ombroEsquerdo.rotation, 'y', 0, peso);
  // O braço de baixo dobra mais (está puxando o corpo)
  misturar(partes.cotoveloDireito.rotation, 'x', -(0.35 + 0.9 * esquerdaEmCima), peso);
  misturar(partes.cotoveloEsquerdo.rotation, 'x', -(0.35 + 0.9 * direitaEmCima), peso);
  // Perna do lado contrário ao braço de cima sobe, joelho dobrado contra a parede
  misturar(partes.pernaEsquerda.rotation, 'x', -0.15 - 0.95 * direitaEmCima, peso);
  misturar(partes.pernaDireita.rotation, 'x', -0.15 - 0.95 * esquerdaEmCima, peso);
  misturar(partes.joelhoEsquerdo.rotation, 'x', 0.35 + 1.3 * direitaEmCima, peso);
  misturar(partes.joelhoDireito.rotation, 'x', 0.35 + 1.3 * esquerdaEmCima, peso);
  misturar(partes.pernaDireita.rotation, 'z', -0.18, peso);
  misturar(partes.pernaEsquerda.rotation, 'z', 0.18, peso);
  misturar(partes.tornozeloDireito.rotation, 'x', 0.2, peso); // pontas dos pés na parede
  misturar(partes.tornozeloEsquerdo.rotation, 'x', 0.2, peso);
  // Tronco colado na parede, torcendo um pouco para o braço que sobe
  misturar(partes.tronco.rotation, 'x', 0.12, peso);
  misturar(partes.tronco.rotation, 'y', 0.15 * troca, peso);
  misturar(partes.tronco.rotation, 'z', 0, peso);
  misturar(partes.cabeca.rotation, 'x', -0.4, peso);
  misturar(partes.cabeca.rotation, 'y', 0, peso);
  misturar(partes.cabeca.rotation, 'z', 0, peso);
  misturarQuadril(partes, 0.03 * Math.cos(faseDaSubida * 2), peso);
}

// Subindo na beirada (proporcao 0 a 1): primeiro os braços empurram a beirada para baixo e o
// joelho direito sobe até o topo; depois o corpo fica em pé lá em cima.
export function aplicarPoseSubindoNaBeirada(partes, proporcao) {
  if (!partes) return;
  const puxada = Math.min(1, proporcao / 0.5); // 0 → 1 na primeira metade
  const levantada = Math.max(0, (proporcao - 0.5) / 0.5); // 0 → 1 na segunda metade
  const misturarEntre = (inicio, meio, fim) => (levantada > 0 ? meio + (fim - meio) * levantada : inicio + (meio - inicio) * puxada);
  for (const ombro of [partes.ombroDireito, partes.ombroEsquerdo]) misturar(ombro.rotation, 'x', misturarEntre(-2.6, -0.5, -0.15), 1);
  misturar(partes.ombroDireito.rotation, 'z', misturarEntre(-0.35, -0.45, -0.2), 1);
  misturar(partes.ombroEsquerdo.rotation, 'z', misturarEntre(0.35, 0.45, 0.2), 1);
  partes.ombroDireito.rotation.y = 0;
  partes.ombroEsquerdo.rotation.y = 0;
  for (const cotovelo of [partes.cotoveloDireito, partes.cotoveloEsquerdo]) misturar(cotovelo.rotation, 'x', misturarEntre(-0.5, -1.3, -0.4), 1);
  misturar(partes.tronco.rotation, 'x', misturarEntre(0.1, 0.75, 0.08), 1);
  misturar(partes.tronco.rotation, 'y', 0, 1);
  misturar(partes.tronco.rotation, 'z', 0, 1);
  misturar(partes.pernaDireita.rotation, 'x', misturarEntre(-0.3, -1.35, 0), 1);
  misturar(partes.joelhoDireito.rotation, 'x', misturarEntre(0.5, 1.9, 0.1), 1);
  misturar(partes.pernaEsquerda.rotation, 'x', misturarEntre(-0.1, 0.25, 0), 1);
  misturar(partes.joelhoEsquerdo.rotation, 'x', misturarEntre(0.3, 0.35, 0.1), 1);
  misturar(partes.pernaDireita.rotation, 'z', 0, 1);
  misturar(partes.pernaEsquerda.rotation, 'z', 0, 1);
  misturar(partes.tornozeloDireito.rotation, 'x', 0, 1);
  misturar(partes.tornozeloEsquerdo.rotation, 'x', 0, 1);
  misturar(partes.cabeca.rotation, 'x', misturarEntre(-0.35, 0.15, 0), 1);
  misturar(partes.cabeca.rotation, 'y', 0, 1);
  misturarQuadril(partes, -0.05 * puxada * (1 - levantada), 1);
}

// Pulo da parede (tempo desde o pulo): agacha com os pés na parede e se empurra (0 a 0,1 s),
// depois voa de costas arqueado, braços abertos para cima e pernas esticadas.
export function aplicarPosePuloDaParede(partes, tempo, peso = 1) {
  if (!partes || peso <= 0) return;
  const esticada = Math.min(1, Math.max(0, (tempo - 0.04) / 0.14)); // 0 = encolhido, 1 = esticado
  const balanco = Math.sin(tempo * 9) * 0.12 * esticada;
  const entre = (encolhido, esticado) => encolhido + (esticado - encolhido) * esticada;
  misturar(partes.ombroDireito.rotation, 'x', entre(-2.2, -0.9 + balanco), peso);
  misturar(partes.ombroEsquerdo.rotation, 'x', entre(-2.2, -0.9 - balanco), peso);
  misturar(partes.ombroDireito.rotation, 'z', entre(-0.4, -2.2), peso);
  misturar(partes.ombroEsquerdo.rotation, 'z', entre(0.4, 2.2), peso);
  misturar(partes.ombroDireito.rotation, 'y', 0, peso);
  misturar(partes.ombroEsquerdo.rotation, 'y', 0, peso);
  misturar(partes.cotoveloDireito.rotation, 'x', entre(-1.1, -0.35), peso);
  misturar(partes.cotoveloEsquerdo.rotation, 'x', entre(-1.1, -0.35), peso);
  misturar(partes.pernaDireita.rotation, 'x', entre(-1.0, 0.3), peso);
  misturar(partes.pernaEsquerda.rotation, 'x', entre(-0.8, 0.15), peso);
  misturar(partes.joelhoDireito.rotation, 'x', entre(1.6, 0.5), peso);
  misturar(partes.joelhoEsquerdo.rotation, 'x', entre(1.4, 0.3), peso);
  misturar(partes.pernaDireita.rotation, 'z', -0.1, peso);
  misturar(partes.pernaEsquerda.rotation, 'z', 0.1, peso);
  misturar(partes.tornozeloDireito.rotation, 'x', entre(0, 0.45), peso); // pontas dos pés esticadas
  misturar(partes.tornozeloEsquerdo.rotation, 'x', entre(0, 0.45), peso);
  misturar(partes.tronco.rotation, 'x', entre(0.35, -0.4), peso); // arqueia para trás
  misturar(partes.tronco.rotation, 'y', 0, peso);
  misturar(partes.tronco.rotation, 'z', 0, peso);
  misturar(partes.cabeca.rotation, 'x', entre(0.1, -0.3), peso);
  misturar(partes.cabeca.rotation, 'y', 0, peso);
  misturarQuadril(partes, entre(-0.12, 0), peso);
}

// No ar (caindo de uma beirada): braços abertos para cima se equilibrando, pernas pedalando
export function aplicarPoseNoAr(partes, tempo, peso = 1) {
  if (!partes || peso <= 0) return;
  const pedalada = Math.sin(tempo * 11);
  const sacudida = Math.sin(tempo * 17) * 0.15;
  misturar(partes.ombroDireito.rotation, 'x', -0.5 + sacudida, peso);
  misturar(partes.ombroEsquerdo.rotation, 'x', -0.5 - sacudida, peso);
  misturar(partes.ombroDireito.rotation, 'z', -1.9 - sacudida, peso);
  misturar(partes.ombroEsquerdo.rotation, 'z', 1.9 - sacudida, peso);
  misturar(partes.cotoveloDireito.rotation, 'x', -0.5, peso);
  misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.5, peso);
  misturar(partes.pernaDireita.rotation, 'x', -0.35 - 0.35 * pedalada, peso);
  misturar(partes.pernaEsquerda.rotation, 'x', -0.35 + 0.35 * pedalada, peso);
  misturar(partes.joelhoDireito.rotation, 'x', 0.7 + 0.4 * Math.max(0, pedalada), peso);
  misturar(partes.joelhoEsquerdo.rotation, 'x', 0.7 + 0.4 * Math.max(0, -pedalada), peso);
  misturar(partes.tronco.rotation, 'x', 0.05, peso);
  misturar(partes.cabeca.rotation, 'x', 0.2, peso); // olha para o chão
}

// Carregado pela harpia (GDD 3.1): braços para cima segurando as pernas dela, pernas soltas
// balançando. Por cima da pose parada.
export function aplicarPoseCarregado(partes, tempo) {
  if (!partes) return;
  const balanco = Math.sin(tempo * 3.2);
  // Preso pelos ombros nas garras da harpia: os braços ficam soltos, balançando
  partes.ombroDireito.rotation.set(0.2 * balanco, 0, -0.25);
  partes.ombroEsquerdo.rotation.set(-0.2 * balanco, 0, 0.25);
  partes.cotoveloDireito.rotation.x = -0.35;
  partes.cotoveloEsquerdo.rotation.x = -0.35;
  partes.pernaDireita.rotation.x = 0.15 + 0.25 * balanco;
  partes.pernaEsquerda.rotation.x = 0.15 - 0.25 * balanco;
  partes.joelhoDireito.rotation.x = 0.35 + 0.15 * Math.max(0, balanco);
  partes.joelhoEsquerdo.rotation.x = 0.35 + 0.15 * Math.max(0, -balanco);
  partes.tornozeloDireito.rotation.x = 0.4; // pés apontando para baixo
  partes.tornozeloEsquerdo.rotation.x = 0.4;
  partes.tronco.rotation.x = 0.05;
  partes.cabeca.rotation.x = 0.25; // olha para baixo
}

// Ataque aéreo: levanta a arma com as duas mãos bem acima da cabeça, encolhe as pernas e
// mergulha; ao bater no chão, os braços descem de uma vez na frente e o tronco dobra.
// - levantada (0 a 1): arma lá em cima (durante a descida);
// - batida (0 a 1): arma batendo no chão (o agachamento é somado depois, com somarPoseAgachado).
export function aplicarPoseDeMergulho(partes, levantada, batida) {
  if (!partes || (levantada <= 0 && batida <= 0)) return;
  if (levantada > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -2.9, levantada);
    misturar(partes.ombroEsquerdo.rotation, 'x', -2.9, levantada);
    misturar(partes.ombroDireito.rotation, 'z', -0.2, levantada);
    misturar(partes.ombroEsquerdo.rotation, 'z', 0.2, levantada);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.75, levantada);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.75, levantada);
    misturar(partes.tronco.rotation, 'x', -0.25, levantada); // arqueado, pronto para a pancada
    misturar(partes.tronco.rotation, 'y', 0, levantada);
    misturar(partes.cabeca.rotation, 'x', 0.25, levantada); // de olho no chão
    misturar(partes.pernaDireita.rotation, 'x', -1.0, levantada); // pernas encolhidas
    misturar(partes.pernaEsquerda.rotation, 'x', -0.6, levantada);
    misturar(partes.joelhoDireito.rotation, 'x', 1.7, levantada);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 1.3, levantada);
  }
  if (batida > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -0.6, batida); // armas na frente, lá embaixo
    misturar(partes.ombroEsquerdo.rotation, 'x', -0.6, batida);
    misturar(partes.ombroDireito.rotation, 'z', 0.15, batida); // as mãos se encontram no meio
    misturar(partes.ombroEsquerdo.rotation, 'z', -0.15, batida);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.2, batida);
    misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.2, batida);
    misturar(partes.tronco.rotation, 'x', 0.45, batida);
    misturar(partes.tronco.rotation, 'y', 0, batida);
    misturar(partes.cabeca.rotation, 'x', -0.35, batida);
    misturar(partes.pernaDireita.rotation, 'x', 0, batida);
    misturar(partes.pernaEsquerda.rotation, 'x', 0, batida);
    misturar(partes.joelhoDireito.rotation, 'x', 0, batida);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0, batida);
  }
  limitarDobraDosCotovelos(partes);
  segurarComAsDuasMaos(partes);
}

// Ataque pesado (segurar o toque): agacha com a arma lá embaixo e para trás, e sobe varrendo de
// baixo para cima com o corpo inteiro, terminando esticado com a arma lá no alto (desde a
// versão 0.20.15 não lança mais o personagem para o ar).
// - recuo (0 a 1): agachado, braço da arma baixo e para trás, tronco dobrado e torcido;
// - extensao (0 a 1): esticado para cima, braço da arma lá no alto, pernas estendidas.
// lado: mão que bate; duasMaos: espadão (a outra mão segura o cabo).
function aplicarPoseDeGolpePesado(partes, lado, recuo, extensao, duasMaos = false) {
  if (!partes || (recuo <= 0 && extensao <= 0)) return;
  const ehDireita = lado === 'direita';
  const sinal = ehDireita ? -1 : 1;
  const ombroQueBate = ehDireita ? partes.ombroDireito : partes.ombroEsquerdo;
  const cotoveloQueBate = ehDireita ? partes.cotoveloDireito : partes.cotoveloEsquerdo;
  const ombroDoOutroLado = ehDireita ? partes.ombroEsquerdo : partes.ombroDireito;
  const cotoveloDoOutroLado = ehDireita ? partes.cotoveloEsquerdo : partes.cotoveloDireito;
  if (recuo > 0) {
    misturar(ombroQueBate.rotation, 'x', 0.7, recuo); // arma lá embaixo, para trás
    misturar(ombroQueBate.rotation, 'z', sinal * 0.35, recuo);
    misturar(cotoveloQueBate.rotation, 'x', -0.25, recuo);
    misturar(ombroDoOutroLado.rotation, 'x', duasMaos ? 0.5 : -0.9, recuo);
    misturar(cotoveloDoOutroLado.rotation, 'x', -0.9, recuo);
    misturar(partes.tronco.rotation, 'x', 0.55, recuo); // dobrado para a frente
    misturar(partes.tronco.rotation, 'y', sinal * 0.5, recuo); // torcido para o lado da arma
    misturar(partes.cabeca.rotation, 'x', -0.35, recuo);
    misturar(partes.cabeca.rotation, 'y', -sinal * 0.4, recuo);
    somarPoseAgachado(partes, 0.6 * recuo);
  }
  if (extensao > 0) {
    misturar(ombroQueBate.rotation, 'x', -2.85, extensao); // arma lá no alto
    misturar(ombroQueBate.rotation, 'z', -sinal * 0.15, extensao);
    misturar(cotoveloQueBate.rotation, 'x', -0.2, extensao);
    misturar(ombroDoOutroLado.rotation, 'x', duasMaos ? -2.7 : -0.3, extensao);
    misturar(ombroDoOutroLado.rotation, 'z', -sinal * (duasMaos ? 0.2 : -0.9), extensao); // abre para equilibrar
    misturar(cotoveloDoOutroLado.rotation, 'x', -0.5, extensao);
    misturar(partes.tronco.rotation, 'x', -0.3, extensao); // arqueado para trás
    misturar(partes.tronco.rotation, 'y', -sinal * 0.35, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.4, extensao); // olhando para cima
    misturar(partes.cabeca.rotation, 'y', 0, extensao);
    misturar(partes.pernaDireita.rotation, 'x', 0.15, extensao); // pernas esticadas, pés apontando
    misturar(partes.pernaEsquerda.rotation, 'x', -0.35, extensao);
    misturar(partes.joelhoDireito.rotation, 'x', 0.15, extensao);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0.6, extensao);
    misturar(partes.tornozeloDireito.rotation, 'x', 0.4, extensao);
    misturar(partes.tornozeloEsquerdo.rotation, 'x', 0.4, extensao);
  }
  limitarDobraDosCotovelos(partes);
  segurarComAsDuasMaos(partes);
}

// Corte horizontal (facão no 3º F; espadão nas próximas etapas): o braço abre para o lado, na altura do ombro, e varre na frente
// do corpo até o outro lado, com o tronco girando junto. Parâmetros como no corte diagonal.
function aplicarPoseDeCorteHorizontal(partes, lado, recuo, extensao, forca = 0, duasMaos = false) {
  if (!partes || (recuo <= 0 && extensao <= 0)) return;
  const ehDireita = lado === 'direita';
  const sinal = ehDireita ? -1 : 1;
  const ombroQueBate = ehDireita ? partes.ombroDireito : partes.ombroEsquerdo;
  const cotoveloQueBate = ehDireita ? partes.cotoveloDireito : partes.cotoveloEsquerdo;
  const ombroDoOutroLado = ehDireita ? partes.ombroEsquerdo : partes.ombroDireito;
  const cotoveloDoOutroLado = ehDireita ? partes.cotoveloEsquerdo : partes.cotoveloDireito;
  const pernaDaFrente = ehDireita ? partes.pernaEsquerda : partes.pernaDireita;
  const joelhoDaFrente = ehDireita ? partes.joelhoEsquerdo : partes.joelhoDireito;
  const pernaDeTras = ehDireita ? partes.pernaDireita : partes.pernaEsquerda;
  const exagero = 1 + 0.35 * forca;
  if (recuo > 0) {
    misturar(ombroQueBate.rotation, 'x', -1.2, recuo); // braço na altura do ombro
    misturar(ombroQueBate.rotation, 'z', sinal * (duasMaos ? 0.5 : 1.0), recuo); // aberto para fora
    misturar(cotoveloQueBate.rotation, 'x', -1.0, recuo);
    misturar(ombroDoOutroLado.rotation, 'x', -0.4, recuo);
    misturar(cotoveloDoOutroLado.rotation, 'x', -1.0, recuo);
    misturar(partes.tronco.rotation, 'y', sinal * 0.7 * exagero, recuo); // torcido para trás
    misturar(partes.tronco.rotation, 'x', 0, recuo);
    misturar(partes.tronco.rotation, 'z', 0, recuo);
    misturar(partes.quadril.rotation, 'y', sinal * 0.25, recuo);
    misturar(pernaDaFrente.rotation, 'x', -0.25, recuo);
    misturar(joelhoDaFrente.rotation, 'x', 0.4, recuo);
    misturar(pernaDeTras.rotation, 'x', 0.2, recuo);
    misturar(partes.cabeca.rotation, 'y', -sinal * 0.5, recuo);
  }
  if (extensao > 0) {
    misturar(ombroQueBate.rotation, 'x', -1.35, extensao); // varreu a frente, na mesma altura
    misturar(ombroQueBate.rotation, 'z', -sinal * (duasMaos ? 0.45 : 0.8), extensao); // passou para o outro lado
    misturar(cotoveloQueBate.rotation, 'x', -0.2, extensao); // esticado
    misturar(ombroDoOutroLado.rotation, 'x', 0.3, extensao);
    misturar(cotoveloDoOutroLado.rotation, 'x', -1.1, extensao);
    misturar(partes.tronco.rotation, 'y', -sinal * 0.75 * exagero, extensao);
    misturar(partes.tronco.rotation, 'x', 0.12, extensao);
    misturar(partes.tronco.rotation, 'z', 0, extensao);
    misturar(partes.quadril.rotation, 'y', -sinal * 0.35, extensao);
    partes.quadril.position.y -= (0.05 + 0.04 * forca) * extensao;
    misturar(pernaDaFrente.rotation, 'x', -0.6 * exagero, extensao);
    misturar(joelhoDaFrente.rotation, 'x', 0.55, extensao);
    misturar(pernaDeTras.rotation, 'x', 0.45 * exagero, extensao);
    misturar(partes.cabeca.rotation, 'y', sinal * 0.5, extensao);
  }
  segurarComAsDuasMaos(partes);
}


// ---------- Golpes dos combos (versão 0.20.22, GDD 9.2) ----------
// Todos recebem recuo e extensao (0 a 1), como o corte diagonal: recuo = preparo (a arma vai
// para trás), extensao = golpe (a lâmina passou). O corpo inteiro participa: passada, quadril
// baixando, tronco torcendo e dobrando, cabeça acompanhando o alvo.

// Ombro e cotovelo de um lado. sinal: -1 direita, +1 esquerda (z com sinal positivo abre o braço)
function moverBraco(partes, lado, rotacaoX, aberturaZ, dobraDoCotovelo, peso) {
  const ehDireita = lado === 'direita';
  const sinal = ehDireita ? -1 : 1;
  const ombro = ehDireita ? partes.ombroDireito : partes.ombroEsquerdo;
  const cotovelo = ehDireita ? partes.cotoveloDireito : partes.cotoveloEsquerdo;
  misturar(ombro.rotation, 'x', rotacaoX, peso);
  misturar(ombro.rotation, 'z', sinal * aberturaZ, peso);
  misturar(cotovelo.rotation, 'x', dobraDoCotovelo, peso);
}

// Passada: a perna esquerda vai à frente e dobra, a direita estica atrás; o quadril baixa
function darPassada(partes, tamanho, baixada, peso) {
  misturar(partes.pernaEsquerda.rotation, 'x', -0.85 * tamanho, peso);
  misturar(partes.joelhoEsquerdo.rotation, 'x', 0.8 * tamanho, peso);
  misturar(partes.pernaDireita.rotation, 'x', 0.55 * tamanho, peso);
  misturar(partes.joelhoDireito.rotation, 'x', 0.1, peso);
  partes.quadril.position.y -= baixada * peso;
}

// Corte em X (final do 4º F): as duas lâminas sobem abertas e descem juntas cruzando na frente
function aplicarPoseDeCorteEmX(partes, recuo, extensao) {
  if (recuo > 0) {
    for (const lado of ['direita', 'esquerda']) moverBraco(partes, lado, -2.3, 0.6, -1.2, recuo);
    misturar(partes.tronco.rotation, 'x', -0.18, recuo); // arqueia para trás
    misturar(partes.tronco.rotation, 'y', 0, recuo);
    misturar(partes.tronco.rotation, 'z', 0, recuo);
    misturar(partes.cabeca.rotation, 'x', -0.1, recuo);
    darPassada(partes, 0.35, 0, recuo);
  }
  if (extensao > 0) {
    for (const lado of ['direita', 'esquerda']) moverBraco(partes, lado, -0.95, -0.55, -0.3, extensao); // cruzaram
    misturar(partes.tronco.rotation, 'x', 0.42, extensao); // dobra com o peso do corte
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.2, extensao); // os olhos continuam no alvo
    darPassada(partes, 1, 0.13, extensao);
  }
}

// Estocada dupla (F S): as duas mãos recuam até a cintura e avançam retas com um passo largo
function aplicarPoseDeEstocadaDupla(partes, recuo, extensao) {
  if (recuo > 0) {
    for (const lado of ['direita', 'esquerda']) moverBraco(partes, lado, 0.4, 0.2, -1.5, recuo); // mãos na cintura
    misturar(partes.tronco.rotation, 'x', -0.05, recuo);
    misturar(partes.tronco.rotation, 'y', 0, recuo);
    misturar(partes.tronco.rotation, 'z', 0, recuo);
    misturar(partes.cabeca.rotation, 'y', 0, recuo);
    somarPoseAgachado(partes, 0.35 * recuo); // junta força nas pernas
  }
  if (extensao > 0) {
    for (const lado of ['direita', 'esquerda']) moverBraco(partes, lado, -1.5, -0.1, -0.05, extensao); // braços retos à frente
    misturar(partes.tronco.rotation, 'x', 0.3, extensao); // o corpo empurra as pontas
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.15, extensao);
    darPassada(partes, 1.2, 0.15, extensao);
  }
}

// Pião (final do F F S): agacha torcido com os braços cruzados e gira 360° com os braços abertos.
// progresso (0 a 1) é quanto do giro já foi; o quadril leva o corpo todo junto.
function aplicarPoseDePiao(partes, recuo, extensao, progresso) {
  if (recuo > 0) {
    for (const lado of ['direita', 'esquerda']) moverBraco(partes, lado, -1.3, -0.5, -1.4, recuo); // braços cruzados
    misturar(partes.tronco.rotation, 'y', 0.9, recuo); // torcido, como uma mola
    misturar(partes.tronco.rotation, 'x', 0.15, recuo);
    misturar(partes.quadril.rotation, 'y', -0.4, recuo);
    misturar(partes.cabeca.rotation, 'y', -0.6, recuo);
    somarPoseAgachado(partes, 0.45 * recuo);
  }
  if (extensao > 0) {
    for (const lado of ['direita', 'esquerda']) moverBraco(partes, lado, -1.45, 1.25, -0.1, extensao); // braços abertos
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.tronco.rotation, 'x', 0.1, extensao);
    misturar(partes.cabeca.rotation, 'y', 0, extensao);
    somarPoseAgachado(partes, 0.25 * extensao);
  }
  // O giro: sai devagar, acelera e freia no fim (2π = de volta de frente)
  const giro = progresso * progresso * (3 - 2 * progresso);
  partes.quadril.rotation.y += Math.PI * 2 * giro;
}

// Descida dupla (final do S S): depois do forte, as duas lâminas vão para trás da cabeça e
// descem juntas de cima para baixo, com o tronco dobrando e o quadril baixando
function aplicarPoseDeDescidaDupla(partes, recuo, extensao) {
  if (recuo > 0) {
    for (const lado of ['direita', 'esquerda']) moverBraco(partes, lado, -2.9, 0.15, -1.3, recuo); // atrás da cabeça
    misturar(partes.tronco.rotation, 'x', -0.25, recuo);
    misturar(partes.tronco.rotation, 'y', 0, recuo);
    misturar(partes.tronco.rotation, 'z', 0, recuo);
    misturar(partes.cabeca.rotation, 'x', -0.15, recuo);
    darPassada(partes, 0.3, 0, recuo);
  }
  if (extensao > 0) {
    for (const lado of ['direita', 'esquerda']) moverBraco(partes, lado, -0.75, -0.12, -0.25, extensao); // desceram na frente
    misturar(partes.tronco.rotation, 'x', 0.55, extensao);
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.3, extensao);
    darPassada(partes, 1, 0.16, extensao);
  }
}

// Giro de 360° do espadão (final do F F F): o espadão vai para trás do lado esquerdo, o corpo
// torce como uma mola e solta numa volta inteira com a lâmina reta para fora. Só o braço
// direito é posto aqui; a mão esquerda vai ao cabo depois (segurarComAsDuasMaos).
function aplicarPoseDeGiroDoEspadao(partes, recuo, extensao, progresso) {
  if (recuo > 0) {
    moverBraco(partes, 'direita', -1.1, -0.7, -1.2, recuo); // espadão do lado esquerdo
    misturar(partes.tronco.rotation, 'y', 1.0, recuo);
    misturar(partes.tronco.rotation, 'x', 0.2, recuo);
    misturar(partes.quadril.rotation, 'y', -0.45, recuo);
    misturar(partes.cabeca.rotation, 'y', -0.7, recuo); // os olhos continuam na frente
    somarPoseAgachado(partes, 0.5 * recuo);
  }
  if (extensao > 0) {
    moverBraco(partes, 'direita', -1.4, 0.55, -0.15, extensao); // lâmina reta para fora
    misturar(partes.tronco.rotation, 'y', -0.3, extensao);
    misturar(partes.tronco.rotation, 'x', 0.15, extensao);
    misturar(partes.cabeca.rotation, 'y', 0, extensao);
    somarPoseAgachado(partes, 0.3 * extensao);
  }
  const giro = progresso * progresso * (3 - 2 * progresso);
  partes.quadril.rotation.y += Math.PI * 2 * giro;
}

// Corte vertical (espadão, final do S S; e a Queda de lâmina no ar): ergue o espadão bem alto
// atrás da cabeça, arqueando, e desce reto até cravar no chão, dobrando o tronco e agachando
function aplicarPoseDeCorteVertical(partes, recuo, extensao) {
  if (recuo > 0) {
    moverBraco(partes, 'direita', -3.0, 0.1, -1.2, recuo); // atrás da cabeça
    misturar(partes.tronco.rotation, 'x', -0.3, recuo);
    misturar(partes.tronco.rotation, 'y', 0.15, recuo);
    misturar(partes.tronco.rotation, 'z', 0, recuo);
    misturar(partes.cabeca.rotation, 'x', -0.2, recuo);
    darPassada(partes, 0.4, 0, recuo);
  }
  if (extensao > 0) {
    moverBraco(partes, 'direita', -0.55, 0.05, -0.1, extensao); // lâmina lá embaixo, no chão
    misturar(partes.tronco.rotation, 'x', 0.75, extensao);
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.45, extensao); // a cabeça levanta para ver o alvo
    darPassada(partes, 1.1, 0.12, extensao);
    somarPoseAgachado(partes, 0.4 * extensao);
  }
}

// Batida no chão (martelo, final do S S "Tremor"): ergue o martelo bem alto com o corpo
// esticado e bate no chão ao lado do pé, agachando fundo, o braço esquerdo abrindo para equilibrar
function aplicarPoseDeBatidaNoChao(partes, recuo, extensao) {
  if (recuo > 0) {
    moverBraco(partes, 'direita', -3.0, 0.25, -1.3, recuo);
    moverBraco(partes, 'esquerda', -0.6, 0.5, -0.4, recuo);
    misturar(partes.tronco.rotation, 'x', -0.3, recuo);
    misturar(partes.tronco.rotation, 'y', 0.2, recuo);
    misturar(partes.cabeca.rotation, 'x', -0.2, recuo);
  }
  if (extensao > 0) {
    moverBraco(partes, 'direita', -0.35, 0.15, -0.1, extensao); // martelo no chão
    moverBraco(partes, 'esquerda', -0.3, 1.0, -0.2, extensao); // braço aberto
    misturar(partes.tronco.rotation, 'x', 0.85, extensao);
    misturar(partes.tronco.rotation, 'y', -0.1, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.55, extensao);
    somarPoseAgachado(partes, 0.8 * extensao);
  }
}

// Pernas encolhidas no ar (giro e cruz descendente): coxas para a frente e joelhos dobrados
function encolherPernas(partes, quanto, peso) {
  for (const perna of [partes.pernaEsquerda, partes.pernaDireita]) misturar(perna.rotation, 'x', -0.9 * quanto, peso);
  for (const joelho of [partes.joelhoEsquerdo, partes.joelhoDireito]) misturar(joelho.rotation, 'x', 1.4 * quanto, peso);
}

// Giro no ar (3º F no ar): o corte horizontal da mão do passo, com o corpo dando uma volta
// inteira e as pernas encolhidas
function aplicarPoseDeGiroNoAr(partes, lado, recuo, extensao, progresso) {
  aplicarPoseDeCorteHorizontal(partes, lado, recuo, extensao, 0.3, false);
  encolherPernas(partes, 1, Math.max(recuo, extensao));
  const giro = progresso * progresso * (3 - 2 * progresso);
  partes.quadril.rotation.y += Math.PI * 2 * giro;
}

// Cruz descendente (F S no ar): as duas lâminas sobem bem alto com as pernas encolhidas e
// descem cruzando em X enquanto o corpo cai; as pernas esticam para o pouso
function aplicarPoseDeCruzDescendente(partes, recuo, extensao) {
  aplicarPoseDeCorteEmX(partes, recuo, extensao);
  if (recuo > 0) {
    for (const lado of ['direita', 'esquerda']) moverBraco(partes, lado, -2.8, 0.45, -1.0, recuo); // bem no alto
    encolherPernas(partes, 1, recuo);
  }
  if (extensao > 0) encolherPernas(partes, 0.25, extensao); // quase esticadas para pousar
}

// Pose de um passo do combo pelo nome da animação (tabela COMBOS em armas.js).
// lado: a mão do passo; progresso: 0 a 1 durante o golpe; duasMaos: arma de 2 mãos.
const POSES_DO_COMBO = {
  corteDiagonal: (partes, lado, recuo, extensao, progresso, duasMaos) => aplicarPoseDeGolpe(partes, lado, recuo, extensao, duasMaos ? 0.6 : 0, duasMaos),
  corteHorizontal: (partes, lado, recuo, extensao, progresso, duasMaos) => aplicarPoseDeCorteHorizontal(partes, lado, recuo, extensao, duasMaos ? 0.6 : 0.3, duasMaos),
  golpeForte: (partes, lado, recuo, extensao, progresso, duasMaos) => aplicarPoseDeGolpePesado(partes, lado, recuo, extensao, duasMaos),
  corteEmX: (partes, lado, recuo, extensao) => aplicarPoseDeCorteEmX(partes, recuo, extensao),
  estocadaDupla: (partes, lado, recuo, extensao) => aplicarPoseDeEstocadaDupla(partes, recuo, extensao),
  piao: (partes, lado, recuo, extensao, progresso) => aplicarPoseDePiao(partes, recuo, extensao, progresso),
  descidaDupla: (partes, lado, recuo, extensao) => aplicarPoseDeDescidaDupla(partes, recuo, extensao),
  giroNoAr: (partes, lado, recuo, extensao, progresso) => aplicarPoseDeGiroNoAr(partes, lado, recuo, extensao, progresso),
  cruzDescendente: (partes, lado, recuo, extensao) => aplicarPoseDeCruzDescendente(partes, recuo, extensao),
  giroDoEspadao: (partes, lado, recuo, extensao, progresso) => aplicarPoseDeGiroDoEspadao(partes, recuo, extensao, progresso),
  corteVertical: (partes, lado, recuo, extensao) => aplicarPoseDeCorteVertical(partes, recuo, extensao),
  batidaNoChao: (partes, lado, recuo, extensao) => aplicarPoseDeBatidaNoChao(partes, recuo, extensao),
};
export function aplicarPoseDoCombo(partes, animacao, lado, recuo, extensao, progresso, duasMaos = false) {
  if (!partes) return;
  (POSES_DO_COMBO[animacao] || POSES_DO_COMBO.corteDiagonal)(partes, lado, recuo, extensao, progresso, duasMaos);
  limitarDobraDosCotovelos(partes);
  segurarComAsDuasMaos(partes);
}

// Sentado numa cadeira comendo (cutscene do prato, versão 0.19.18). O modelo fica com os pés no
// meio do assento: as coxas esticam para a frente (deitadas) e as canelas descem, e o quadril
// desce o tanto que a coxa deitada encurta a perna. A mão direita leva a colher da tigela até a
// boca, num ciclo; a esquerda fica apoiada na mesa. Devolve true quando a colher está na boca.
const DOBRA_DA_COXA_SENTADO = 1.5; // radianos (quase 90°)
const COLHERADAS_POR_SEGUNDO = 1.4;
export function aplicarPoseSentadoComendo(partes, tempo) {
  if (!partes) return false;
  partes.quadril.position.set(0, ALTURA_DO_QUADRIL - COMPRIMENTO_DA_COXA * (1 - Math.cos(DOBRA_DA_COXA_SENTADO)), 0);
  partes.quadril.rotation.set(0, 0, 0);
  partes.pernaDireita.rotation.set(-DOBRA_DA_COXA_SENTADO, 0, 0.06);
  partes.pernaEsquerda.rotation.set(-DOBRA_DA_COXA_SENTADO, 0, -0.06);
  partes.joelhoDireito.rotation.set(DOBRA_DA_COXA_SENTADO, 0, 0);
  partes.joelhoEsquerdo.rotation.set(DOBRA_DA_COXA_SENTADO, 0, 0);
  partes.tornozeloDireito.rotation.set(0, 0, 0);
  partes.tornozeloEsquerdo.rotation.set(0, 0, 0);
  // Colherada: desce na tigela, sobe até a boca, fica um instante e volta
  const fase = (tempo * COLHERADAS_POR_SEGUNDO) % 1;
  const subida = Math.sin(Math.min(fase / 0.7, 1) * Math.PI); // 0 na tigela, 1 na boca
  partes.tronco.rotation.set(0.18 - 0.08 * subida, 0, 0);
  partes.cabeca.rotation.set(0.25 - 0.2 * subida, 0, 0);
  partes.ombroDireito.rotation.set(-0.75 - 0.45 * subida, 0, 0.1 + 0.25 * subida);
  partes.cotoveloDireito.rotation.set(-0.9 - 1.2 * subida, 0, 0);
  partes.ombroEsquerdo.rotation.set(-0.8, 0, -0.15);
  partes.cotoveloEsquerdo.rotation.set(-0.9, 0, 0);
  return subida > 0.75;
}
