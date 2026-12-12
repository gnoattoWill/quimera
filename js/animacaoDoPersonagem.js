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
// que mexa no braço direito (correr, guarda, golpe, tiro).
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
// (lâmina do espadão ou culatra do canhão) vai para trás e para cima, por cima do ombro.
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
// quadro (animarPersonagem), antes das poses que mexem nelas (canhão abraçado, recargas).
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

// Põe as peças da arma num lugar fixo do tronco (ex.: o canhão abraçado na frente do peito),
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

// Ponto das peças (ex.: um lugar do canhão) → espaço do tronco, com o canhão já no lugar pedido
function pontoDoCanhaoNoTronco(destino, x, y, z, giroNoTronco, posicaoNoTronco) {
  return destino.set(x, y, z).applyQuaternion(giroNoTronco).add(posicaoNoTronco);
}

// ---------- Canhão: abraçado para atirar e em pé para recarregar ----------
// O canhão é montado com a boca em cima (+y) e a culatra embaixo; como clava, a mão direita
// segura o pescoço, perto da boca. Para atirar ele vira: deitado na frente do peito, com a boca
// para a frente, o braço direito abraçando o lado dele e a mão esquerda sustentando por baixo
// (decisão do dono). Os braços são curtos para um canhão tão grande, então as duas mãos pegam
// a parte de trás (a culatra), perto do corpo.
const GIRO_DO_CANHAO_ABRACADO = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const POSICAO_DO_CANHAO_ABRACADO = new THREE.Vector3(-0.06, 0.16, 1.31); // a culatra fica logo na frente do peito
const posicaoComCoice = new THREE.Vector3();
const pontoDaMaoDireita = new THREE.Vector3();
const PONTO_DO_ABRACO = new THREE.Vector3(-0.12, -0.9, 0); // lado direito da culatra (braço direito)
const PONTO_DO_APOIO = new THREE.Vector3(0.06, -0.98, 0.12); // embaixo da culatra, lado esquerdo (mão esquerda)
const pontoDoApoioMisturado = new THREE.Vector3();

// peso: 0 a 1 (vira o canhão aos poucos); coice: 0 a 1 (tranco do tiro, empurra tudo para trás)
export function aplicarPoseDoCanhaoAbracado(partes, peso, coice = 0) {
  const pecas = partes?.armaDeDuasMaos;
  if (!pecas || peso <= 0) return;
  misturar(partes.tronco.rotation, 'x', -0.04 - 0.18 * coice, peso);
  misturar(partes.tronco.rotation, 'y', 0, peso);
  misturar(partes.cabeca.rotation, 'y', 0, peso);
  posicaoComCoice.copy(POSICAO_DO_CANHAO_ABRACADO);
  posicaoComCoice.z -= 0.12 * coice;
  // Braço direito: abraça o lado da culatra
  pontoDoCanhaoNoTronco(pontoDaMaoDireita, PONTO_DO_ABRACO.x, PONTO_DO_ABRACO.y, PONTO_DO_ABRACO.z, GIRO_DO_CANHAO_ABRACADO, posicaoComCoice);
  alcancarPonto(partes, 'direita', pontoDaMaoDireita, peso);
  // O canhão vai para a frente do peito (girando na mão no caminho)
  colocarPecasNoTronco(partes, pecas, GIRO_DO_CANHAO_ABRACADO, posicaoComCoice, peso);
  // Mão esquerda: do cabo (clava) para baixo da culatra (apoio)
  pontoDoApoioMisturado.copy(pecas.userData.pontoDaSegundaMao).lerp(PONTO_DO_APOIO, peso);
  segurarComAsDuasMaos(partes, pontoDoApoioMisturado);
}

// Recarga do canhão: em pé no chão, na frente do corpo, com a boca para cima (um pouco
// inclinado para o peito). A mão direita segura o pescoço e a esquerda soca a pólvora e a bala
// pela boca, para cima e para baixo. tempo: segundos desde o começo da recarga.
const GIRO_DO_CANHAO_EM_PE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.22);
const POSICAO_DO_CANHAO_EM_PE = new THREE.Vector3();
const PE_DO_CANHAO_NO_TRONCO = new THREE.Vector3(-0.12, -0.66, 0.62); // o cascavel encosta no chão
const pontoDaSocada = new THREE.Vector3();
const SOCADAS_POR_SEGUNDO = 2.5;
export function aplicarPoseDeRecargaDoCanhao(partes, peso, tempo) {
  const pecas = partes?.armaDeDuasMaos;
  if (!pecas || peso <= 0) return;
  // Posição: o pé do canhão (cascavel, y = -1.17 nas peças) fica no chão na frente do corpo
  POSICAO_DO_CANHAO_EM_PE.set(0, -1.17, 0).applyQuaternion(GIRO_DO_CANHAO_EM_PE).negate().add(PE_DO_CANHAO_NO_TRONCO);
  misturar(partes.tronco.rotation, 'x', 0.12, peso);
  misturar(partes.tronco.rotation, 'y', 0, peso);
  pontoDoCanhaoNoTronco(pontoDaMaoDireita, -0.1, -0.12, 0, GIRO_DO_CANHAO_EM_PE, POSICAO_DO_CANHAO_EM_PE);
  alcancarPonto(partes, 'direita', pontoDaMaoDireita, peso);
  colocarPecasNoTronco(partes, pecas, GIRO_DO_CANHAO_EM_PE, POSICAO_DO_CANHAO_EM_PE, peso);
  const socada = Math.abs(Math.sin(tempo * Math.PI * SOCADAS_POR_SEGUNDO));
  const boca = pecas.userData.pontoDaBoca;
  pontoDaSocada.set(boca.x, boca.y + 0.04 + 0.14 * socada, boca.z);
  pontoDoApoioMisturado.copy(pecas.userData.pontoDaSegundaMao).lerp(pontoDaSocada, peso);
  segurarComAsDuasMaos(partes, pontoDoApoioMisturado);
}

// Recarga da pistola: a mão da pistola segura a arma na frente da barriga, de cano para cima
// (a pistola gira na mão), e a outra mão soca a vareta pela boca do cano, perto do queixo.
// lado: a mão que segura a pistola.
const GIRO_DA_PISTOLA_EM_PE = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.15, 0, Math.PI));
const pontoDaVareta = new THREE.Vector3();
export function aplicarPoseDeRecargaDaPistola(partes, lado, peso, tempo) {
  if (!partes || peso <= 0) return;
  const ehDireita = lado === 'direita';
  const sinal = ehDireita ? -1 : 1;
  const ombroDaPistola = ehDireita ? partes.ombroDireito : partes.ombroEsquerdo;
  const cotoveloDaPistola = ehDireita ? partes.cotoveloDireito : partes.cotoveloEsquerdo;
  const encaixe = ehDireita ? partes.encaixeDaMaoDireita : partes.encaixeDaMaoEsquerda;
  const arma = encaixe.children.find((filho) => filho.userData.ehArma);
  if (!arma) return;
  misturar(ombroDaPistola.rotation, 'x', -0.35, peso);
  misturar(ombroDaPistola.rotation, 'y', 0, peso);
  misturar(ombroDaPistola.rotation, 'z', -sinal * 0.25, peso); // para o meio do corpo
  misturar(cotoveloDaPistola.rotation, 'x', -0.85, peso);
  misturar(partes.tronco.rotation, 'x', 0.08, peso);
  misturar(partes.tronco.rotation, 'y', 0, peso);
  misturar(partes.cabeca.rotation, 'x', 0.3, peso); // olha para a arma
  // A pistola fica em pé (cano para cima) e a vareta entra e sai da boca do cano
  const pecas = arma.userData.pecas;
  colocarPecasNoTronco(partes, pecas, GIRO_DA_PISTOLA_EM_PE, null, peso);
  const boca = pecas.userData.pontoDaBoca;
  const socada = Math.abs(Math.sin(tempo * Math.PI * SOCADAS_POR_SEGUNDO));
  pontoDaVareta.set(boca.x, boca.y - 0.04 - 0.12 * socada, boca.z); // o cano aponta para -y nas peças
  alcancarPonto(partes, ehDireita ? 'esquerda' : 'direita', levarAteOTronco(partes, pecas, pontoDaVareta), peso);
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

// Corte horizontal (espadão): o braço abre para o lado, na altura do ombro, e varre na frente
// do corpo até o outro lado, com o tronco girando junto. Parâmetros como no corte diagonal.
export function aplicarPoseDeCorteHorizontal(partes, lado, recuo, extensao, forca = 0, duasMaos = false) {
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

// Estocada (perfurante): a mão recua até a cintura, com a ponta para a frente, e o braço
// estica reto para a frente com um passo largo (o corpo inteiro empurra a ponta).
export function aplicarPoseDeEstocada(partes, lado, recuo, extensao, forca = 0, duasMaos = false) {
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
  const joelhoDeTras = ehDireita ? partes.joelhoDireito : partes.joelhoEsquerdo;
  const exagero = 1 + 0.35 * forca;
  if (recuo > 0) {
    misturar(ombroQueBate.rotation, 'x', 0.35, recuo); // cotovelo para trás
    misturar(ombroQueBate.rotation, 'z', sinal * 0.15, recuo);
    misturar(cotoveloQueBate.rotation, 'x', -1.4, recuo); // mão na cintura, ponta para a frente
    misturar(ombroDoOutroLado.rotation, 'x', -0.6, recuo); // a outra mão na frente, mirando
    misturar(cotoveloDoOutroLado.rotation, 'x', -0.9, recuo);
    misturar(partes.tronco.rotation, 'y', sinal * 0.45 * exagero, recuo);
    misturar(partes.tronco.rotation, 'x', -0.05, recuo);
    misturar(partes.tronco.rotation, 'z', 0, recuo);
    misturar(partes.quadril.rotation, 'y', sinal * 0.2, recuo);
    misturar(pernaDaFrente.rotation, 'x', -0.3, recuo);
    misturar(joelhoDaFrente.rotation, 'x', 0.5, recuo);
    misturar(pernaDeTras.rotation, 'x', 0.2, recuo);
    misturar(partes.cabeca.rotation, 'y', -sinal * 0.4, recuo);
  }
  if (extensao > 0) {
    misturar(ombroQueBate.rotation, 'x', duasMaos ? -1.3 : -1.5, extensao); // braço esticado para a frente
    misturar(ombroQueBate.rotation, 'z', -sinal * (duasMaos ? 0.3 : 0.12), extensao); // um pouco para o meio
    misturar(cotoveloQueBate.rotation, 'x', duasMaos ? -0.35 : -0.05, extensao);
    misturar(ombroDoOutroLado.rotation, 'x', 0.45, extensao); // o outro braço vai para trás
    misturar(cotoveloDoOutroLado.rotation, 'x', -0.8, extensao);
    misturar(partes.tronco.rotation, 'y', -sinal * 0.35 * exagero, extensao);
    misturar(partes.tronco.rotation, 'x', 0.25 * exagero, extensao); // inclina para a frente
    misturar(partes.tronco.rotation, 'z', 0, extensao);
    misturar(partes.quadril.rotation, 'y', -sinal * 0.2, extensao);
    partes.quadril.position.y -= (0.1 + 0.05 * forca) * extensao; // afunda no passo largo
    misturar(pernaDaFrente.rotation, 'x', -0.95 * exagero, extensao);
    misturar(joelhoDaFrente.rotation, 'x', 0.95, extensao);
    misturar(pernaDeTras.rotation, 'x', 0.6 * exagero, extensao);
    misturar(joelhoDeTras.rotation, 'x', 0.1, extensao);
    misturar(partes.cabeca.rotation, 'y', sinal * 0.3, extensao);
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

// Tiro (pistola ou canhão carregados): o braço sobe esticado para a frente, apontando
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
// lado: mão que bate; duasMaos: espadão ou canhão (a outra mão segura o cabo).
export function aplicarPoseDeGolpePesado(partes, lado, recuo, extensao, duasMaos = false) {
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
