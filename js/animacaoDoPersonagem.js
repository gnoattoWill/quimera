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

  // ----- Arma de 2 mãos: carrega na frente da barriga, com as duas mãos no cabo -----
  if (partes.armaDeDuasMaos) {
    partes.ombroDireito.rotation.x = -0.3 - 0.35 * corrida + balanco * 0.12 * corrida; // correndo, levanta (não arrasta no chão)
    partes.ombroDireito.rotation.z = 0.3;
    partes.cotoveloDireito.rotation.x = -0.95;
    segurarComAsDuasMaos(partes);
  }
}

// ---------- Duas mãos na arma (cinemática inversa) ----------
// A arma de 2 mãos fica presa na mão direita. A esquerda precisa ir até o cabo: a partir do
// ponto do cabo, calcula quanto dobrar o cotovelo (lei dos cossenos) e para onde virar o ombro.
// O cotovelo fica apontando para fora e para baixo, como numa pegada natural.
const pontoNoCabo = new THREE.Vector3();
const direcaoAteOCabo = new THREE.Vector3();
const maoComOBracoParado = new THREE.Vector3();
const cotoveloGirado = new THREE.Vector3();
const DIRECAO_DO_COTOVELO_ESQUERDO = new THREE.Vector3(1, -1, -0.3).normalize();
const direcaoDoCotoveloNoPlano = new THREE.Vector3();
const cotoveloNoPlano = new THREE.Vector3();
const giroAteOCabo = new THREE.Quaternion();
const giroEmVoltaDoBraco = new THREE.Quaternion();
const PARA_BAIXO = new THREE.Vector3(0, -1, 0);

// Chamar DEPOIS de qualquer pose que mexa no braço direito (correr, guarda, golpe, tiro)
export function segurarComAsDuasMaos(partes) {
  const arma = partes?.armaDeDuasMaos;
  if (!arma) return;
  // Ponto do cabo, levado da arma até o tronco (o pai dos ombros), junta por junta
  pontoNoCabo.copy(arma.userData.pontoDaSegundaMao);
  for (const objeto of [arma, arma.parent, partes.encaixeDaMaoDireita, partes.cotoveloDireito, partes.ombroDireito]) {
    objeto.updateMatrix();
    pontoNoCabo.applyMatrix4(objeto.matrix);
  }
  const ombro = partes.ombroEsquerdo;
  const comprimentoDoBraco = partes.cotoveloEsquerdo.position.length();
  const comprimentoDoAntebraco = partes.encaixeDaMaoEsquerda.position.length() + METADE_DO_ANTEBRACO + 0.1;
  direcaoAteOCabo.subVectors(pontoNoCabo, ombro.position);
  const distancia = Math.min(Math.max(direcaoAteOCabo.length(), 0.12), comprimentoDoBraco + comprimentoDoAntebraco - 0.001);
  direcaoAteOCabo.normalize();
  // Dobra do cotovelo para a mão ficar a essa distância do ombro
  const cossenoDaDobra = (distancia * distancia - comprimentoDoBraco ** 2 - comprimentoDoAntebraco ** 2) / (2 * comprimentoDoBraco * comprimentoDoAntebraco);
  const dobra = -Math.min(Math.acos(Math.min(1, Math.max(-1, cossenoDaDobra))), DOBRA_MAXIMA_DO_COTOVELO + 0.3);
  partes.cotoveloEsquerdo.rotation.set(dobra, 0, 0);
  // Onde a mão estaria com o ombro sem girar; gira o ombro para ela apontar para o cabo
  maoComOBracoParado.set(0, -comprimentoDoBraco - comprimentoDoAntebraco * Math.cos(dobra), -comprimentoDoAntebraco * Math.sin(dobra)).normalize();
  giroAteOCabo.setFromUnitVectors(maoComOBracoParado, direcaoAteOCabo);
  // Gira em volta da linha ombro→mão até o cotovelo ficar o mais perto possível de "fora e baixo"
  cotoveloGirado.copy(PARA_BAIXO).applyQuaternion(giroAteOCabo);
  cotoveloNoPlano.copy(cotoveloGirado).addScaledVector(direcaoAteOCabo, -cotoveloGirado.dot(direcaoAteOCabo));
  direcaoDoCotoveloNoPlano.copy(DIRECAO_DO_COTOVELO_ESQUERDO).addScaledVector(direcaoAteOCabo, -DIRECAO_DO_COTOVELO_ESQUERDO.dot(direcaoAteOCabo));
  const anguloEmVolta = Math.atan2(
    direcaoAteOCabo.dot(cotoveloGirado.crossVectors(cotoveloNoPlano, direcaoDoCotoveloNoPlano)),
    cotoveloNoPlano.dot(direcaoDoCotoveloNoPlano)
  );
  giroEmVoltaDoBraco.setFromAxisAngle(direcaoAteOCabo, anguloEmVolta);
  ombro.quaternion.multiplyQuaternions(giroEmVoltaDoBraco, giroAteOCabo);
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
  // Arma de 2 mãos: o braço direito só levanta um pouco (a ponta não sobe demais)
  const pesoDoBracoDireito = partes.armaDeDuasMaos ? 0.3 * peso : peso;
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

// Corte de facão, com o corpo inteiro (substitui a pose dos braços, tronco e pernas).
// Todos os golpes são cortes de facão: a mão desce na diagonal, de cima e de
// fora para baixo e para o outro lado, cortando na frente do corpo.
// - recuo (0 a 1): braço levantado alto e aberto, cotovelo dobrado, tronco torcido para trás;
// - extensao (0 a 1): o braço desceu cruzando o corpo, tronco girando junto, passo à frente;
// - forca (0 a 1): exagera tudo (para mãos mais pesadas no futuro).
// lado: 'esquerda' ou 'direita' (qual mão arranha).
// duasMaos: espadão; o braço abre menos para a mão esquerda alcançar o cabo.
export function aplicarPoseDeGolpe(partes, lado, recuo, extensao, forca = 0, duasMaos = false) {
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

// Golpe de clava gigante (canhão sem mira): as duas mãos levam o canhão por cima da cabeça e
// ele desce de uma vez na frente, com o tronco dobrando e o quadril baixando.
// recuo e extensao (0 a 1) como no corte.
export function aplicarPoseDeClava(partes, recuo, extensao) {
  if (!partes || (recuo <= 0 && extensao <= 0)) return;
  if (recuo > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -2.75, recuo); // canhão lá em cima, atrás da cabeça
    misturar(partes.ombroDireito.rotation, 'z', 0.25, recuo);
    misturar(partes.cotoveloDireito.rotation, 'x', -1.25, recuo);
    misturar(partes.tronco.rotation, 'x', -0.2, recuo); // arqueia para trás
    misturar(partes.tronco.rotation, 'y', 0, recuo);
    misturar(partes.cabeca.rotation, 'x', -0.1, recuo);
    misturar(partes.pernaEsquerda.rotation, 'x', -0.35, recuo);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0.4, recuo);
  }
  if (extensao > 0) {
    misturar(partes.ombroDireito.rotation, 'x', -1.1, extensao); // desceu na frente
    misturar(partes.ombroDireito.rotation, 'z', 0.35, extensao);
    misturar(partes.cotoveloDireito.rotation, 'x', -0.3, extensao);
    misturar(partes.tronco.rotation, 'x', 0.5, extensao); // dobra para a frente com o peso
    misturar(partes.tronco.rotation, 'y', 0, extensao);
    misturar(partes.cabeca.rotation, 'x', -0.25, extensao);
    partes.quadril.position.y -= 0.12 * extensao;
    misturar(partes.pernaEsquerda.rotation, 'x', -0.8, extensao);
    misturar(partes.joelhoEsquerdo.rotation, 'x', 0.75, extensao);
    misturar(partes.pernaDireita.rotation, 'x', 0.45, extensao);
  }
  segurarComAsDuasMaos(partes);
}

// Tiro (pistola ou canhão, com a mira travada): o braço sobe esticado para a frente, apontando
// o cano para o alvo; no disparo, o coice joga o braço para cima e o tronco para trás.
// - mira (0 a 1): quanto o braço já subiu;
// - coice (0 a 1): o tranco do disparo;
// - duasMaos: canhão, a outra mão ajuda a segurar.
// lado: 'esquerda' ou 'direita' (qual mão atira; o canhão fica na direita).
export function aplicarPoseDeTiro(partes, lado, mira, coice, duasMaos = false) {
  if (!partes || mira <= 0) return;
  const ehDireita = lado === 'direita';
  const sinal = ehDireita ? -1 : 1;
  const ombroQueAtira = ehDireita ? partes.ombroDireito : partes.ombroEsquerdo;
  const cotoveloQueAtira = ehDireita ? partes.cotoveloDireito : partes.cotoveloEsquerdo;
  const ombroDoOutroLado = ehDireita ? partes.ombroEsquerdo : partes.ombroDireito;
  const cotoveloDoOutroLado = ehDireita ? partes.cotoveloEsquerdo : partes.cotoveloDireito;
  // Braço esticado na frente, um pouco para o meio (o cano fica na frente do peito)
  misturar(ombroQueAtira.rotation, 'x', -1.5 - 0.45 * coice, mira);
  misturar(ombroQueAtira.rotation, 'z', -sinal * 0.15, mira);
  misturar(cotoveloQueAtira.rotation, 'x', -0.05 - 0.35 * coice, mira);
  if (duasMaos) {
    // Canhão: o braço fica mais dobrado (canhão na altura do peito) e a outra mão segura o cabo
    misturar(ombroQueAtira.rotation, 'x', -1.15 - 0.35 * coice, mira);
    misturar(cotoveloQueAtira.rotation, 'x', -0.35 - 0.2 * coice, mira);
    misturar(ombroQueAtira.rotation, 'z', -sinal * 0.3, mira);
  } else {
    misturar(ombroDoOutroLado.rotation, 'x', 0.15, mira);
    misturar(cotoveloDoOutroLado.rotation, 'x', -0.9, mira);
  }
  // De lado para o alvo, firme; o coice empurra o tronco para trás
  misturar(partes.tronco.rotation, 'y', sinal * 0.35, mira);
  misturar(partes.tronco.rotation, 'x', -0.12 * coice, mira);
  misturar(partes.cabeca.rotation, 'y', -sinal * 0.3, mira);
  segurarComAsDuasMaos(partes);
}
