// Os golpes da Foca-leopardo (versão 1.2.13, desenhados pelo dono). Como um golpe funciona: moldeDosGolpes.js.
// - ESPIRAL QUE FECHA: desliza em volta do jogador, cada vez mais perto; o rastro vira espinho de gelo. Fique no meio;
// - BUMERANGUE DE GELO: duas lâminas vão abertas, se cruzam no lugar dele e voltam;
// - RABADA (de perto): gira e varre em volta com o rabo;
// - MERGULHO (da 2ª fase em diante): some no gelo, uma rachadura o persegue, e ela salta por baixo;
// - NEVASCA DE OLHOS (da 2ª fase em diante): neve em fileiras, com um corredor que serpenteia.
import {
  acharLugar, medirAteEle, temChao, ferir, chegouAHora, desenharAlvo, desenharMoita, desenharOnda, criarGolpe, criarGolpeDePerto, estaEmVolta,
  ALCANCE_DE_PERTO, VERMELHO, BRANCO, VOLTA, limitar, misturar,
} from './moldeDosGolpes.js';
import { medirAteOJogador, virarChefePara, andarComChefe, tentarAcertarJogador } from './chefes.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { ALTURA_DO_VOO } from './projeteis.js';

// ===== Valores para ajustar testando =====
const ESPIRAL = {
  desliza: 2.6, dura: 3.9, voltas: 1.25, comeca: 4, termina: 2.6, seguro: 1.4, longeDoMeio: RAIO_DA_ILHA - 4.2, // seguro: o anel branco, no aviso
  passoDoRastro: 0.055, congela: 0.75, altura: 1.2, raioDoAcerto: 0.45, forca: 0.5,
};
const BUMERANGUE = { dura: 2.8, comeca: 1.1, abre: 1.9, minimo: 3.5, maximo: 8.5, passa: 0.2, tamanho: 0.62, raioDoAcerto: 0.7, pedacos: 16 };
const RABADA = { gira: 0.5, neves: 14 };
const MERGULHO = {
  some: 0.25, fundo: -4, persegue: 1.75, salta: 2.25, dura: 3.2, velocidade: 4.6, balanco: 0.5, raio: 1.5, forca: 0.7, passoDaRachadura: 0.07,
  arranco: 11, queda: 11, pontas: 12,
};
const NEVASCA = { fileiras: 9, intervalo: 0.34, colunas: 4, vao: 1.2, meioCorredor: 1.05, balanco: 1.3, ritmo: 1.5, velocidade: 3.6, olhoACada: 6 };
// ========================================

const GELO = [0x8ad0f8, 0xf4fbff], AZUL_ESCURO = 0x3a4a78;
const { min, sin, cos, abs, PI, atan2, hypot } = Math;

// ---------- Espiral que fecha ----------

// O meio da espiral é onde o jogador está, um pouco mais para dentro se ele estiver na beira
function acharMeioDaEspiral({ dados, contexto: { posicaoDoJogador: { x, z }, centroDaIlha } }) {
  const encolhe = min(1, ESPIRAL.longeDoMeio / (hypot(x - centroDaIlha.x, z - centroDaIlha.z) || 1));
  dados.meioX = misturar(centroDaIlha.x, x, encolhe);
  dados.meioZ = misturar(centroDaIlha.z, z, encolhe);
}

export const GOLPE_ESPIRAL = criarGolpe({
  nome: 'espiralQueFecha', ehFisico: true, dura: ESPIRAL.dura, posarAviso: { achatado: 1, recuo: 1, boca: 0.4, tremor: 1 }, posar: {},
  avisar(chefe, fracao) {
    if (fracao < 0.8) acharMeioDaEspiral(chefe);
    const { dados: { meioX, meioZ }, extras: { desenho } } = chefe;
    desenho.anel(meioX, meioZ, ESPIRAL.seguro, BRANCO);
    desenho.anel(meioX, meioZ, misturar(ESPIRAL.comeca, ESPIRAL.termina, fracao), VERMELHO);
  },
  comecar(chefe) {
    const { dados, contexto: { efeitos } } = chefe;
    Object.assign(dados, { rastro: [], giro: atan2(chefe.x - dados.meioX, chefe.z - dados.meioZ), longe: hypot(chefe.x - dados.meioX, chefe.z - dados.meioZ) });
    efeitos.mordida();
  },
  quadro(chefe, tempo, segundos) {
    const { dados, extras: { desenho }, contexto: { efeitos } } = chefe;
    const fracao = min(1, tempo / ESPIRAL.desliza);
    if (fracao < 1) {
      chefe.poseAlvo.achatado = 1;
      chefe.poseAlvo.boca = 0.7;
      const giro = dados.giro + dados.lado * fracao * VOLTA * ESPIRAL.voltas;
      const raio = misturar(dados.longe, misturar(ESPIRAL.comeca, ESPIRAL.termina, fracao), min(1, fracao * 7));
      const [faltaX, faltaZ] = [dados.meioX + sin(giro) * raio - chefe.x, dados.meioZ + cos(giro) * raio - chefe.z];
      const falta = hypot(faltaX, faltaZ);
      if (falta > 0.001) {
        virarChefePara(chefe, atan2(faltaX, faltaZ), 14, segundos);
        andarComChefe(chefe, faltaX / falta, faltaZ / falta, falta);
      }
      if (tempo >= dados.rastro.length * ESPIRAL.passoDoRastro) {
        dados.rastro.push({ x: chefe.x, z: chefe.z, quando: tempo });
        if (dados.rastro.length % 3 === 0) efeitos.poeira(chefe.x, 0.1, chefe.z, 0.5);
      }
      if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + 0.55) {
        dados.jaAcertou = true;
        tentarAcertarJogador(chefe, chefe.x, chefe.z, ESPIRAL.forca);
      }
    } else {
      virarChefePara(chefe, medirAteOJogador(chefe).angulo, 6, segundos);
      if (chegouAHora(dados, 'parou', fracao)) efeitos.tremer(0.2);
    }
    dados.rastro.forEach(({ x, z, quando }, i) => {
      const idade = tempo - quando - ESPIRAL.congela;
      if (idade < 0) {
        desenho.disco(x, z, 0.42, GELO[1]);
        return;
      }
      if (i % 8 === 0 && chegouAHora(dados, 'espinho' + i, idade)) efeitos.espinhos();
      const altura = ESPIRAL.altura * (0.75 + 0.25 * sin(i * 2.3)) * min(1, idade * 7) * limitar((ESPIRAL.dura - tempo) * 4);
      if (altura < 0.02) return;
      desenho.cristal(x, z, altura, 0.95, i * 1.7, GELO[i % 2]);
      if (altura > 0.4 && medirAteEle(chefe, x, z) < ESPIRAL.raioDoAcerto) ferir(chefe, x, z, 0.7);
    });
  },
});

// ---------- Bumerangue de gelo ----------

// Onde a lâmina de um lado está. fracao: 0 sai, 0,5 no lugar do jogador, 1 de volta
const lamina = { x: 0, z: 0 };
function acharLamina({ x, z, angulo }, longe, lado, fracao) {
  const giro = fracao * VOLTA;
  const adiante = BUMERANGUE.comeca + ((longe - BUMERANGUE.comeca) / 2) * (1 - cos(giro));
  const deLado = lado * BUMERANGUE.abre * sin(giro);
  lamina.x = x + sin(angulo) * adiante + cos(angulo) * deLado;
  lamina.z = z + cos(angulo) * adiante - sin(angulo) * deLado;
  return lamina;
}
const medirAlcance = (chefe) => min(BUMERANGUE.maximo, Math.max(BUMERANGUE.minimo, medirAteOJogador(chefe).distancia + BUMERANGUE.passa));
function desenharCaminho(chefe, longe, ate) {
  for (const lado of [-1, 1]) {
    for (let i = 0; i < BUMERANGUE.pedacos * ate; i++) {
      const { x, z } = acharLamina(chefe, longe, lado, i / BUMERANGUE.pedacos);
      const [deX, deZ] = [x, z];
      const fim = acharLamina(chefe, longe, lado, (i + 0.55) / BUMERANGUE.pedacos);
      chefe.extras.desenho.linha(deX, deZ, fim.x, fim.z, 0.11, VERMELHO);
    }
  }
}

export const GOLPE_BUMERANGUE = criarGolpe({
  nome: 'bumerangueDeGelo', dura: BUMERANGUE.dura, posarAviso: { recuo: 0.8, erguido: 0.6, boca: 0.3, tremor: 1 }, posar: {},
  avisar: (chefe, fracao) => desenharCaminho(chefe, medirAlcance(chefe), fracao * 0.5),
  comecar(chefe) {
    chefe.dados.longe = medirAlcance(chefe);
    chefe.contexto.efeitos.projeteis();
  },
  quadro(chefe, tempo) {
    const { dados: { longe }, extras: { desenho }, contexto: { efeitos } } = chefe;
    const fracao = tempo / BUMERANGUE.dura;
    chefe.poseAlvo.boca = tempo < 0.4 ? 1 : 0.3;
    chefe.poseAlvo.recuo = tempo < 0.3 ? -0.5 : 0;
    if (chegouAHora(chefe.dados, 'voltou', fracao, 0.5)) efeitos.projeteis();
    desenharCaminho(chefe, longe, 1);
    for (const lado of [-1, 1]) {
      for (let i = 1; i < 6; i++) {
        const { x, z } = acharLamina(chefe, longe, lado, Math.max(0, fracao - i * 0.018));
        desenho.disco(x, z, 0.45 - i * 0.05, GELO[1]);
      }
      const { x, z } = acharLamina(chefe, longe, lado, fracao);
      desenho.lamina(x, ALTURA_DO_VOO, z, BUMERANGUE.tamanho * min(1, tempo * 8), tempo * 16 * lado, GELO[0]);
      desenho.bola(x, ALTURA_DO_VOO + 0.06, z, 0.17, VERMELHO);
      if (medirAteEle(chefe, x, z) < BUMERANGUE.raioDoAcerto) ferir(chefe, x, z, 1);
    }
  },
});

// ---------- Rabada ----------

export const GOLPE_RABADA = criarGolpeDePerto({
  nome: 'rabada', acertou: estaEmVolta, posarAviso: { raboAlto: 1, tremor: 1 }, posar: { raboAlto: 0.25, boca: 0.8 },
  avisar: ({ x, z, extras: { desenho } }, fracao) => desenharAlvo(desenho, x, z, ALCANCE_DE_PERTO, fracao),
  quadro(chefe, tempo, segundos) {
    const { x, z, dados, extras: { desenho } } = chefe;
    desenharOnda(desenho, x, z, tempo, GELO[0]);
    if (tempo > RABADA.gira) return;
    chefe.angulo += (dados.lado * VOLTA * segundos) / RABADA.gira; // uma volta inteira
    for (let i = 0; i < RABADA.neves; i++) { // a neve que o rabo levanta
      const giro = chefe.angulo + PI - dados.lado * i * 0.12;
      desenho.bola(x + sin(giro) * 2.2, 0.45, z + cos(giro) * 2.2, 0.26 * (1 - i / 16), GELO[1]);
    }
  },
});

// ---------- Mergulho ----------

function definirMergulhada(chefe, estaNoGelo) {
  chefe.estaEscondido = estaNoGelo;
  chefe.podeSerAcertado = !estaNoGelo;
}
// O golpe foi cortado (sala de testes): ela não pode continuar embaixo do gelo
export function voltarDoMergulho(chefe) {
  if (chefe.y < 0 && chefe.estaLutando && chefe.estado !== GOLPE_MERGULHO) chefe.y = 0;
}

export const GOLPE_MERGULHO = criarGolpe({
  nome: 'mergulho', ehFisico: true, dura: MERGULHO.dura, posarAviso: { erguido: 1, recuo: 0.6, tremor: 1 }, posar: {},
  avisar: ({ x, z, extras: { desenho } }, fracao) => desenho.disco(x, z, 1.5 * fracao, AZUL_ESCURO),
  comecar(chefe) {
    const { efeitos } = chefe.contexto;
    chefe.dados.rachadura = [];
    definirMergulhada(chefe, true);
    efeitos.terremoto();
    efeitos.tremer(0.25);
    for (let i = 0; i < 4; i++) efeitos.poeira(chefe.x + sin(i * 1.6), 0.2, chefe.z + cos(i * 1.6), 0.9);
  },
  quadro(chefe, tempo, segundos) {
    const { dados, extras: { desenho }, contexto: { efeitos } } = chefe;
    const { rachadura } = dados;
    if (tempo < MERGULHO.persegue) { // a sombra é ela mesma, andando por baixo
      const { distancia, angulo } = medirAteOJogador(chefe);
      const giro = angulo + MERGULHO.balanco * sin(tempo * 6) * min(1, distancia / 3);
      andarComChefe(chefe, sin(giro), cos(giro), min(distancia, MERGULHO.velocidade * segundos));
      virarChefePara(chefe, angulo, 8, segundos);
      if (tempo >= rachadura.length * MERGULHO.passoDaRachadura) {
        rachadura.push({ x: chefe.x, z: chefe.z });
        if (rachadura.length % 6 === 0) efeitos.ronco();
      }
    }
    for (let i = 1; i < rachadura.length; i++) {
      const [de, ate] = [rachadura[i - 1], rachadura[i]];
      const torto = i % 2 ? 0.13 : -0.13;
      desenho.linha(de.x + torto, de.z - torto, ate.x - torto, ate.z + torto, 0.13, AZUL_ESCURO);
    }
    if (tempo < MERGULHO.salta) {
      chefe.y = MERGULHO.fundo * min(1, tempo / MERGULHO.some);
      if (tempo < MERGULHO.persegue) desenho.disco(chefe.x, chefe.z, 0.9, AZUL_ESCURO);
      else desenharAlvo(desenho, chefe.x, chefe.z, MERGULHO.raio, (tempo - MERGULHO.persegue) / (MERGULHO.salta - MERGULHO.persegue));
      return;
    }
    const idade = tempo - MERGULHO.salta;
    if (chegouAHora(dados, 'saltou', idade)) {
      definirMergulhada(chefe, false);
      chefe.y = 0; // é na altura do chão que ela bate
      if (medirAteOJogador(chefe).distancia < MERGULHO.raio) tentarAcertarJogador(chefe, chefe.x, chefe.z, MERGULHO.forca);
      efeitos.espinhos();
      efeitos.terremoto();
      efeitos.tremer(0.4);
    }
    const altura = -1.8 + MERGULHO.arranco * idade - MERGULHO.queda * idade * idade;
    chefe.y = idade > 0.5 ? Math.max(0, altura) : altura;
    Object.assign(chefe.poseAlvo, idade < 0.6 ? { erguido: 1, boca: 1 } : { achatado: 0.3 });
    for (let i = 0; i < MERGULHO.pontas; i++) {
      const giro = (i / MERGULHO.pontas) * VOLTA;
      desenharMoita(desenho, 'cristal', chefe.x + sin(giro) * MERGULHO.raio, chefe.z + cos(giro) * MERGULHO.raio, idade, 0.9, 0.95, GELO, 0.16);
    }
  },
});

// ---------- Nevasca de olhos ----------

export const GOLPE_NEVASCA = criarGolpe({
  nome: 'nevascaDeOlhos', dura: NEVASCA.fileiras * NEVASCA.intervalo + 1.2, posarAviso: { peito: 1, recuo: 0.6, tremor: 1 }, posar: { boca: 1, urro: 0.4 },
  quadro(chefe, tempo) {
    const { dados, contexto: { projeteis, efeitos } } = chefe;
    for (let fileira = 0; fileira < NEVASCA.fileiras; fileira++) {
      if (!chegouAHora(dados, 'fileira' + fileira, tempo, fileira * NEVASCA.intervalo)) continue;
      const corredor = dados.lado * NEVASCA.balanco * sin(fileira * NEVASCA.intervalo * NEVASCA.ritmo);
      const frente = atan2(dados.frenteX, dados.frenteZ);
      for (let i = -NEVASCA.colunas; i <= NEVASCA.colunas; i++) {
        const deLado = (i + (fileira % 2 ? 0.5 : 0)) * NEVASCA.vao;
        if (abs(deLado - corredor) < NEVASCA.meioCorredor) continue;
        const { x, z } = acharLugar(chefe, 1.2, deLado);
        if (temChao(x, z)) projeteis.soltar((fileira + i + 20) % NEVASCA.olhoACada ? 'neve' : 'olhoDeNeve', x, z, frente, NEVASCA.velocidade);
      }
      if (fileira % 3 === 0) {
        efeitos.projeteis();
        efeitos.tremer(0.08);
      }
    }
  },
});
