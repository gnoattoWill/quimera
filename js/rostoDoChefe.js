// O rosto dos chefes vira junto com os golpes (versão 1.0.79, pedido do dono). Serve para todos: usa a
// junta e o quanto ela vira da ficha.cara (reacoesDosChefes.js), por cima da pose e por baixo da careta.
// - no aviso (o corpo recua) a cara se arma para um lado; na hora do golpe, chicoteia para o outro e desce;
// - cada tiro também: num leque ou tiro só ela aponta para onde ele vai; numa roda, vira para um lado e para o outro;
// - entre os golpes ela segue o jogador com o olhar.
// Só o desenho: o corpo, a mira e a área dos golpes não mudam.

// ===== Valores para ajustar testando =====
const VIRADA_DO_GOLPE = 0.85; // partes de cara.giro (a virada da careta)
const VIRADA_ARMANDO = 0.6;
const VIRADA_OLHANDO = 0.7;
const DESCIDA_DO_GOLPE = 0.2; // radianos: o queixo desce no golpe
const DURACAO_DA_VIRADA = 0.26; // segundos
const RAPIDEZ_NO_GOLPE = 24; // por segundo
const RAPIDEZ_OLHANDO = 7;
const RECUO_QUE_ARMA = 0.5; // da pose: daqui para cima o chefe está armando um golpe
const QUASE_NA_FRENTE = 0.3; // radianos: um tiro reto não diz para que lado virar
const LADO_CERTO = 2.4; // radianos: além disto o jogador está nas costas, e a cara não troca de lado
const TIROS_PARA_TODO_LADO = 0.5; // a soma das direções, dividida pelos tiros: abaixo disto é uma roda
// ========================================

export const criarRosto = () => ({
  lado: 1, giro: 0, descida: 0, giroDoGolpe: 0, tempoDoGolpe: 0, estavaArmado: false, estadoDeAntes: null,
  tiros: 0, tirosX: 0, tirosZ: 0, // os que saíram neste quadro
});
export function zerarRosto(rosto) {
  Object.assign(rosto, { giro: 0, descida: 0, tempoDoGolpe: 0, estavaArmado: false, estadoDeAntes: null, tiros: 0, tirosX: 0, tirosZ: 0 });
}

const medirDeLado = (chefe, angulo) => Math.atan2(Math.sin(angulo - chefe.angulo), Math.cos(angulo - chefe.angulo));
const limitar = (valor, maximo) => Math.max(-maximo, Math.min(maximo, valor));

// Vira agora. lado: -1 ou 1; sem ele, o contrário do último golpe
export function virarRostoNoGolpe(chefe, lado = -chefe.rosto.lado) {
  if (!chefe.cara) return;
  chefe.rosto.lado = lado;
  chefe.rosto.giroDoGolpe = lado * chefe.cara.medidas.giro * VIRADA_DO_GOLPE;
  chefe.rosto.tempoDoGolpe = DURACAO_DA_VIRADA;
}
// Vira para um lugar do mundo (o tentáculo que bateu)
export const virarRostoPara = (chefe, x, z) => virarRostoNoGolpe(chefe, medirDeLado(chefe, Math.atan2(x - chefe.x, z - chefe.z)) < 0 ? -1 : 1);

// Um tiro dele saiu (projeteis.js). Os do mesmo quadro contam como um golpe só
export function avisarTiroAoRosto({ rosto }, angulo) {
  rosto.tiros += 1;
  rosto.tirosX += Math.sin(angulo);
  rosto.tirosZ += Math.cos(angulo);
}
function virarComOsTiros(chefe) {
  const { rosto } = chefe;
  if (rosto.tiros === 0) return;
  const { tiros, tirosX, tirosZ } = rosto;
  rosto.tiros = rosto.tirosX = rosto.tirosZ = 0;
  if (rosto.tempoDoGolpe > DURACAO_DA_VIRADA / 2) return; // ainda no golpe anterior
  const deLado = medirDeLado(chefe, Math.atan2(tirosX, tirosZ));
  const ehRoda = Math.hypot(tirosX, tirosZ) / tiros < TIROS_PARA_TODO_LADO;
  if (ehRoda || Math.abs(deLado) < QUASE_NA_FRENTE) virarRostoNoGolpe(chefe);
  else virarRostoNoGolpe(chefe, Math.sign(deLado));
}

// A cada quadro, depois da pose
export function moverRosto(chefe, segundos) {
  const { rosto, cara, estado } = chefe;
  if (!cara) return;
  const estaBrigando = chefe.estaLutando && !chefe.foiDerrotado && chefe.tempoDeAbertura <= 0 && !estado.ehTonto && !estado.ehDerrota;
  let giroPedido = 0;
  let descidaPedida = 0;
  if (!estaBrigando) {
    zerarPedidos(rosto);
  } else {
    // O golpe com o corpo sai quando ele para de recuar (ou logo no começo, se não recua)
    const estaArmado = (chefe.poseAlvo.recuo || 0) >= RECUO_QUE_ARMA;
    const comecouUmGolpe = estado.ehFisico && estado !== rosto.estadoDeAntes;
    if (!estaArmado && (rosto.estavaArmado || comecouUmGolpe)) virarRostoNoGolpe(chefe);
    else virarComOsTiros(chefe);
    rosto.estavaArmado = estaArmado;
    rosto.estadoDeAntes = estado;
    rosto.tempoDoGolpe = Math.max(0, rosto.tempoDoGolpe - segundos);
    const { giro } = cara.medidas;
    if (rosto.tempoDoGolpe > 0) {
      giroPedido = rosto.giroDoGolpe;
      descidaPedida = DESCIDA_DO_GOLPE;
    } else if (estaArmado) giroPedido = rosto.lado * giro * VIRADA_ARMANDO;
    else if (!estado.ehFisico) { // avançando, olha para onde vai
      const { x, z } = chefe.contexto.posicaoDoJogador;
      const deLado = medirDeLado(chefe, Math.atan2(x - chefe.x, z - chefe.z));
      const maximo = giro * VIRADA_OLHANDO;
      giroPedido = Math.abs(deLado) > LADO_CERTO ? maximo * (Math.sign(rosto.giro) || 1) : limitar(deLado, maximo);
    }
  }
  const passo = 1 - Math.exp(-(rosto.tempoDoGolpe > 0 ? RAPIDEZ_NO_GOLPE : RAPIDEZ_OLHANDO) * segundos);
  rosto.giro += (giroPedido - rosto.giro) * passo;
  rosto.descida += (descidaPedida - rosto.descida) * passo;
  cara.junta.rotation.y += rosto.giro;
  cara.junta.rotation.x += rosto.descida;
}
function zerarPedidos(rosto) {
  rosto.tempoDoGolpe = rosto.tiros = rosto.tirosX = rosto.tirosZ = 0;
  rosto.estavaArmado = false;
  rosto.estadoDeAntes = null;
}
