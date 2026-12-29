// Os golpes do Tamboril (versão 1.2.13, desenhados pelo dono). Como um golpe funciona: moldeDosGolpes.js.
// - FAROL: a banana varre a ilha com luz, duas vezes; meio segundo depois, dentes saem do chão por onde ela passou: pule;
// - BANANAS FALSAS: cinco bananas; quatro abrem um olho e explodem. A que não balança é de verdade e cura;
// - BOCADA (de perto): abocanha o jogador, mastiga e cospe longe;
// - REDEMOINHO (da 2ª fase em diante): puxa tudo para a boca, com quatro braços de tiros que vêm de fora;
// - MANDÍBULA (da 2ª fase em diante): dentes gigantes fecham a ilha pelos dois lados, duas vezes. Ache o que falta.
import {
  acharLugar, medirJogador, medirAteEle, temChao, ferir, chegouAHora, desenharAlvo, desenharCone, desenharOnda, criarGolpe, estaNoCone,
  VERMELHO, BRANCO, VOLTA, limitar, misturar,
} from './moldeDosGolpes.js';
import { medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre } from './chefes.js';
import { prenderNaIlha } from './chuvaDoChefe.js';
import { obterSolidos } from './terreno.js';
import { ALTURA_DO_VOO } from './projeteis.js';
import { pedirEscuridao, pedirApagao, pedirLuz, FORCA_DO_APAGAO } from './escuridao.js';

// ===== Valores para ajustar testando =====
const FAROL = { varre: 1.6, descansa: 0.1, abertura: 0.6, raios: 17, demora: 0.5, dentes: 0.34, comeca: 1.9, alcance: 11, vao: 0.62, altura: 1.25, meiaGrossura: 0.4 };
export const BANANAS = {
  quantas: 5, voo: 0.6, abreOOlho: 1, estoura: 2.2, dura: 2.9, raio: 1.35, cura: 6, raioDaCura: 0.8, altura: 1.15, balanca: 0.4,
  onde: [[-1.6, 1.4], [1.5, 1.3], [-1.4, -1.7], [1.7, -1.2], [0.1, 0]], // [adiante, de lado], do jogador. A última, embaixo dele, nunca é a verdadeira
};
const BOCADA = { abertura: 0.6, alcance: 2.9, mastiga: 0.55, dura: 1.2, naBoca: 0.9, cospe: 1.7, forca: 0.9 };
const REDEMOINHO = {
  dura: 4.3, bracos: 4, tiros: 11, intervalo: 0.2, deLonge: 8, velocidade: 3.2, some: 1.4, comeca: 0.35, balanco: 0.5, ritmo: 1.6, raioDoAcerto: 0.42,
  puxa: 1.7, boca: 0.75, forca: 0.4, riscos: 24, // boca: metros além do corpo
};
const MANDIBULA = { quando: [0, 1.45], dura: 3, dentes: 11, vao: 1, fecha: 0.85, abre: 1.2, some: 1.4, base: 5.2, aberta: 2.1, fechada: 0.12, grossura: 1, altura: 0.5, livre: 0.5, maisPerto: 1.4 };
// ========================================

const LUZ = [0xfff2a0, 0xfffbe0], LODO = [0x8cb84c, 0xd8f0a8], LARANJA = [0xffa030, 0xfff2b0], OSSO = 0xd8f0a8;
const { min, max, sin, cos, abs, PI, atan2, hypot, floor, round } = Math;

// ---------- Farol ----------

// Para onde a luz aponta (radianos, da frente) e a que horas ela passa por um lugar
function lerGiroDaLuz(tempo) {
  const ida = tempo < FAROL.varre + FAROL.descansa / 2;
  const fracao = limitar((ida ? tempo : tempo - FAROL.varre - FAROL.descansa) / FAROL.varre);
  return FAROL.abertura * (ida ? 1 - 2 * fracao : 2 * fracao - 1);
}
const lerHorasDaLuz = (giro) => [
  ((FAROL.abertura - giro) / FAROL.abertura / 2) * FAROL.varre, FAROL.varre + FAROL.descansa + ((giro + FAROL.abertura) / FAROL.abertura / 2) * FAROL.varre,
];
const escurecer = () => {
  pedirEscuridao(1);
  pedirApagao(FORCA_DO_APAGAO);
};

export const GOLPE_FAROL = criarGolpe({
  nome: 'farol', dura: 2 * FAROL.varre + FAROL.descansa + FAROL.demora + FAROL.dentes, posarAviso: { empinado: 1, pisca: 1, tremor: 1 }, posar: { isca: 0.5, boca: 0.4 },
  avisar: escurecer,
  quadro(chefe, tempo) {
    const { dados, extras: { desenho, lugarDaLuz }, contexto: { efeitos } } = chefe;
    escurecer();
    const fimDaLuz = 2 * FAROL.varre + FAROL.descansa;
    if (tempo < fimDaLuz) {
      const giro = lerGiroDaLuz(tempo) * dados.lado;
      const { x, z } = acharLugar(chefe, cos(giro) * FAROL.alcance, sin(giro) * FAROL.alcance);
      desenho.luz(lugarDaLuz.x, lugarDaLuz.y, lugarDaLuz.z, x, 0.1, z, 0.17, ...LUZ);
      chefe.angulo = atan2(dados.frenteX, dados.frenteZ) + giro * 0.6;
      for (let longe = 2.4; longe < FAROL.alcance; longe += 0.8) {
        const chao = acharLugar(chefe, cos(giro) * longe, sin(giro) * longe);
        if (!temChao(chao.x, chao.z)) continue;
        desenho.disco(chao.x, chao.z, 0.5, LUZ[0]);
        if (round(longe * 10) % 16 === 0) pedirLuz(chao.x, chao.z, 1.3, 0.9);
      }
    }
    const { adiante, deLado } = medirJogador(chefe);
    const [longeDele, giroDele] = [hypot(adiante, deLado), atan2(deLado, adiante)];
    for (let i = 0; i < FAROL.raios; i++) {
      const giro = FAROL.abertura * ((2 * i) / (FAROL.raios - 1) - 1);
      lerHorasDaLuz(giro).forEach((hora, vez) => {
        const idade = tempo - hora - FAROL.demora;
        if (idade < 0 || idade > FAROL.dentes) return;
        if (i % 4 === 0 && chegouAHora(dados, 'dentes' + i + '-' + vez, idade)) {
          efeitos.espinhos();
          efeitos.tremer(0.06);
        }
        const altura = FAROL.altura * min(1, idade * 14, (FAROL.dentes - idade) * 14);
        const doRaio = giro * dados.lado;
        for (let longe = FAROL.comeca; longe < FAROL.alcance; longe += FAROL.vao) {
          const { x, z } = acharLugar(chefe, cos(doRaio) * longe, sin(doRaio) * longe);
          if (altura > 0.02 && temChao(x, z)) desenho.cristal(x, z, altura, 0.85, i + longe, OSSO);
        }
        if (altura > 0.4 && longeDele > FAROL.comeca - 0.3 && longeDele < FAROL.alcance && abs(giroDele - doRaio) * longeDele < FAROL.meiaGrossura) ferir(chefe, dados.deX, dados.deZ, 0.7);
      });
    }
  },
});

// ---------- Bananas falsas ----------

export const GOLPE_BANANAS = criarGolpe({
  nome: 'bananasFalsas', dura: BANANAS.dura, posarAviso: { recuo: 1, pisca: 1, tremor: 1 }, posar: {},
  comecar(chefe) {
    const { dados, extras: { bananas }, contexto: { posicaoDoJogador, centroDaIlha, efeitos } } = chefe;
    dados.certa = floor(Math.random() * (BANANAS.quantas - 1));
    BANANAS.onde.forEach(([adiante, deLado], i) => {
      const lugar = prenderNaIlha(centroDaIlha, posicaoDoJogador.x + dados.frenteX * adiante + dados.frenteZ * deLado, posicaoDoJogador.z + dados.frenteZ * adiante - dados.frenteX * deLado);
      Object.assign(bananas[i], { x: lugar.x, z: lugar.z });
    });
    efeitos.cuspe();
  },
  quadro(chefe, tempo) {
    const { dados, extras: { bananas, desenho }, contexto: { curarJogador, efeitos } } = chefe;
    chefe.poseAlvo.boca = tempo < 0.6 ? 1 : 0.2;
    bananas.forEach((banana, i) => {
      const { grupo, x, z } = banana;
      const ehCerta = i === dados.certa;
      const voo = limitar((tempo - i * 0.05) / BANANAS.voo);
      if (tempo > BANANAS.estoura && !ehCerta) {
        const idade = tempo - BANANAS.estoura;
        if (dados.estourouTudo || idade > 0.45) return;
        if (chegouAHora(dados, 'estourou' + i, idade)) {
          efeitos.poeira(x, 0.4, z, 0.55);
          if (medirAteEle(chefe, x, z) < BANANAS.raio) ferir(chefe, x, z, 1.2);
          if (i === 4) { // a de baixo dele nunca é a certa
            efeitos.terremoto();
            efeitos.tremer(0.25);
          }
        }
        desenharOnda(desenho, x, z, idade, LODO[0], 3);
        for (let j = 0; j < 7; j++) {
          const giro = (j / 7) * VOLTA;
          desenho.bola(x + sin(giro) * (0.3 + idade * 2.6), 0.5 + 0.3 * sin(j * 2), z + cos(giro) * (0.3 + idade * 2.6), 0.32 * (1 - idade * 2.1), j % 2 ? LODO[0] : LARANJA[0]);
        }
        return;
      }
      if (dados.curou && ehCerta) return;
      if (dados.estourouTudo && !ehCerta) return;
      grupo.visible = true;
      grupo.position.set(misturar(dados.deX, x, voo), BANANAS.altura + 2 * sin(voo * PI), misturar(dados.deZ, z, voo));
      grupo.rotation.set(0, chefe.angulo, ehCerta ? 0 : BANANAS.balanca * sin(tempo * 14 + i) * (voo < 1 ? 0 : 1));
      banana.abrirOlho(ehCerta ? 0 : limitar((tempo - BANANAS.abreOOlho) * 6));
      pedirLuz(grupo.position.x, grupo.position.z, 1.2, 0.8);
      if (!ehCerta && tempo > BANANAS.abreOOlho) desenharAlvo(desenho, x, z, BANANAS.raio, (tempo - BANANAS.abreOOlho) / (BANANAS.estoura - BANANAS.abreOOlho));
      if (ehCerta && voo === 1 && medirAteEle(chefe, x, z) < BANANAS.raioDaCura) {
        dados.curou = true;
        curarJogador(BANANAS.cura);
      }
    });
  },
});

// ---------- Bocada ----------

// O jogador engolido some (telaDeMissao.js olha dados.engoliu) e fica preso na boca até ser cuspido
export const GOLPE_BOCADA = criarGolpe({
  nome: 'bocada', ehFisico: true, dura: BOCADA.dura, posarAviso: { recuo: 1, empinado: 0.5, tremor: 1 }, posar: {},
  avisar: (chefe, fracao) => desenharCone(chefe, BOCADA.abertura, BOCADA.alcance, fracao, VERMELHO),
  comecar(chefe) {
    const { dados, contexto } = chefe;
    dados.engoliu = contexto.lerAlturaParaApanhar() < 1.3 && estaNoCone(chefe, BOCADA.abertura, BOCADA.alcance);
    chefe.estaEscondido = dados.engoliu; // com ele na boca, o corpo não o empurra para fora
    contexto.efeitos.mordida();
    contexto.efeitos.tremer(0.2);
  },
  quadro(chefe, tempo) {
    const { dados, contexto, extras: { desenho } } = chefe;
    const { posicaoDoJogador, efeitos } = contexto;
    if (dados.engoliu) {
      const lugar = acharLugar(chefe, tempo < BOCADA.mastiga ? BOCADA.naBoca : BOCADA.cospe, 0);
      posicaoDoJogador.x = lugar.x;
      posicaoDoJogador.z = lugar.z;
      if (tempo < BOCADA.mastiga) {
        if (chegouAHora(dados, 'mastigou', tempo, 0.28)) efeitos.mordida();
        Object.assign(chefe.poseAlvo, { boca: 0.35 + 0.35 * sin(tempo * 22), tremor: 1 });
        return;
      }
      dados.engoliu = false;
      dados.cuspiu = true;
      chefe.estaEscondido = false;
      const alturaDele = chefe.y;
      chefe.y = contexto.lerAlturaParaApanhar(); // pular dentro da boca não livra
      tentarAcertarJogador(chefe, chefe.x, chefe.z, BOCADA.forca);
      chefe.y = alturaDele;
      efeitos.cuspe();
      efeitos.tremer(0.3);
    }
    chefe.poseAlvo.boca = dados.cuspiu ? 1 : tempo < 0.2 ? 1 : 0;
    chefe.poseAlvo.achatado = !dados.cuspiu && tempo < 0.35 ? 1 : 0;
    if (!dados.cuspiu) {
      if (tempo > 0.6) dados.acabou = true;
      return;
    }
    const idade = tempo - BOCADA.mastiga;
    if (idade > 0.5) return;
    for (let i = 0; i < 10; i++) { // a baba que sai junto
      const { x, z } = acharLugar(chefe, 1.5 + idade * 8 - i * 0.13, 0.35 * sin(i * 2.4));
      desenho.tiro(x, 0.9 + 0.2 * cos(i * 2.4), z, 0.17 * limitar((0.5 - idade) * 5), ...LODO);
    }
  },
});

// ---------- Redemoinho ----------

const lerGiroDoBraco = (dados, braco, nasceu) => (braco * VOLTA) / REDEMOINHO.bracos + dados.lado * (REDEMOINHO.comeca - REDEMOINHO.balanco * sin(nasceu * REDEMOINHO.ritmo));
// Puxa devagar na direção da boca; uma pedra no caminho segura
function puxarJogador(chefe, segundos) {
  const { posicaoDoJogador } = chefe.contexto;
  const { distancia, direcaoX, direcaoZ } = medirAteOJogador(chefe);
  const passo = min(REDEMOINHO.puxa * segundos, max(0, distancia - chefe.raio - 0.5));
  const [x, z] = [posicaoDoJogador.x - direcaoX * passo, posicaoDoJogador.z - direcaoZ * passo];
  for (const solido of obterSolidos()) if (hypot(x - solido.x, z - solido.z) < (solido.raio || 0) + 0.35) return;
  posicaoDoJogador.x = x;
  posicaoDoJogador.z = z;
}

export const GOLPE_REDEMOINHO = criarGolpe({
  nome: 'redemoinho', dura: REDEMOINHO.dura, posarAviso: { empinado: 1, boca: 0.5, tremor: 1 }, posar: { empinado: 1, boca: 1 },
  avisar({ x, z, angulo, extras: { desenho } }, fracao) {
    for (const longe of [7, 4.5]) desenho.anel(x, z, longe * (1 - fracao * 0.35), LODO[1]);
    desenho.linha(x, z, x + sin(angulo) * 2, z + cos(angulo) * 2, 0.12, VERMELHO);
  },
  quadro(chefe, tempo, segundos) {
    const { x, z, dados, extras: { desenho }, contexto: { posicaoDoJogador, efeitos } } = chefe;
    const frente = atan2(dados.frenteX, dados.frenteZ);
    if (tempo < REDEMOINHO.dura - 0.4) {
      puxarJogador(chefe, segundos);
      virarChefePara(chefe, medirAteOJogador(chefe).angulo, 1.5, segundos);
    }
    for (let i = 0; i < REDEMOINHO.riscos; i++) { // o vento, girando para dentro
      const fracao = (tempo * 0.9 + i / REDEMOINHO.riscos) % 1;
      const [giro, longe] = [i * 2.4 + fracao * 3, 7.5 * (1 - fracao)];
      desenho.linha(x + sin(giro) * longe, z + cos(giro) * longe, x + sin(giro + 0.14) * longe * 0.88, z + cos(giro + 0.14) * longe * 0.88, 0.06, LODO[1]);
    }
    if (!dados.jaAcertou && medirAteOJogador(chefe).distancia < chefe.raio + REDEMOINHO.boca) {
      dados.jaAcertou = true;
      efeitos.mordida();
      tentarAcertarJogador(chefe, x, z, REDEMOINHO.forca);
    }
    if (dados.estourouTudo) return;
    for (let vez = 0; vez < REDEMOINHO.tiros; vez++) {
      const nasceu = vez * REDEMOINHO.intervalo;
      const longe = REDEMOINHO.deLonge - (tempo - nasceu) * REDEMOINHO.velocidade;
      if (tempo < nasceu || longe < REDEMOINHO.some) continue;
      if (vez % 3 === 0 && chegouAHora(dados, 'som' + vez, tempo)) efeitos.projeteis();
      const raio = 0.23 * min(1, (tempo - nasceu) * 6);
      for (let braco = 0; braco < REDEMOINHO.bracos; braco++) {
        const giro = frente + lerGiroDoBraco(dados, braco, nasceu);
        const [tiroX, tiroZ] = [x + sin(giro) * longe, z + cos(giro) * longe];
        desenho.tiro(tiroX, ALTURA_DO_VOO, tiroZ, raio, ...(vez % 2 ? LODO : LARANJA));
        if (hypot(posicaoDoJogador.x - tiroX, posicaoDoJogador.z - tiroZ) < REDEMOINHO.raioDoAcerto) ferir(chefe, tiroX, tiroZ, 0.75);
      }
    }
  },
});

// ---------- Mandíbula ----------

function morderIlha(chefe, vez, idade) {
  const { dados, extras: { desenho }, contexto: { efeitos, posicaoDoJogador } } = chefe;
  if (chegouAHora(dados, 'mira' + vez, idade)) {
    const { adiante, deLado } = medirJogador(chefe);
    dados['boca' + vez] = { adiante, deLado, falta: (MANDIBULA.dentes - 1) / 2 + (vez ? -1 : 1) * dados.lado }; // falta um vizinho do lugar dele
    efeitos.ronco();
  }
  const { adiante, deLado, falta } = dados['boca' + vez];
  const fechou = idade < MANDIBULA.fecha ? 0 : min(1, ((idade - MANDIBULA.fecha) / 0.13) ** 2) * limitar((MANDIBULA.some - idade) * 6);
  const ponta = misturar(MANDIBULA.aberta, MANDIBULA.fechada, fechou);
  const cresce = min(1, idade * 5);
  const acharFileira = (i) => adiante + (i - (MANDIBULA.dentes - 1) / 2) * MANDIBULA.vao;
  const frente = atan2(dados.frenteX, dados.frenteZ);
  for (let i = 0; i < MANDIBULA.dentes; i++) {
    const fileira = acharFileira(i);
    if (i === falta || fileira < MANDIBULA.maisPerto) continue;
    for (const lado of [-1, 1]) {
      const { x, z } = acharLugar(chefe, fileira, deLado + lado * MANDIBULA.base);
      const [baseX, baseZ] = [x, z];
      desenho.dente(baseX, MANDIBULA.altura, baseZ, MANDIBULA.grossura * cresce, (MANDIBULA.base - ponta) * cresce, frente - lado * (PI / 2));
      if (idade >= MANDIBULA.fecha) continue;
      const longe = ponta - 0.15;
      const meio = acharLugar(chefe, fileira, deLado + lado * 0.15);
      desenho.linha(meio.x, meio.z, meio.x + dados.frenteZ * lado * longe, meio.z - dados.frenteX * lado * longe, 0.1, VERMELHO);
    }
  }
  if (chegouAHora(dados, 'fechou' + vez, idade, MANDIBULA.fecha + 0.13)) {
    efeitos.mordida();
    efeitos.terremoto();
    efeitos.tremer(0.35);
    const { x, z } = acharLugar(chefe, acharFileira(falta), deLado);
    desenho.anel(x, z, 0.6, BRANCO);
  }
  if (fechou < 0.9 || idade > MANDIBULA.abre) return;
  const dele = medirJogador(chefe);
  const [longeDaFalta, deLadoDele] = [abs(dele.adiante - acharFileira(falta)), abs(dele.deLado - deLado)];
  const estaNaBoca = dele.adiante > MANDIBULA.maisPerto - 0.4 && abs(dele.adiante - adiante) < (MANDIBULA.dentes * MANDIBULA.vao) / 2;
  if (estaNaBoca && deLadoDele < MANDIBULA.base && longeDaFalta > MANDIBULA.livre) ferir(chefe, posicaoDoJogador.x + 0.1, posicaoDoJogador.z, 1);
}

export const GOLPE_MANDIBULA = criarGolpe({
  nome: 'mandibula', dura: MANDIBULA.dura, posarAviso: { empinado: 1, boca: 1, tremor: 1 }, posar: {},
  quadro(chefe, tempo) {
    MANDIBULA.quando.forEach((quando, vez) => {
      const idade = tempo - quando;
      if (idade < 0 || idade > MANDIBULA.some) return;
      chefe.poseAlvo.boca = idade < MANDIBULA.fecha ? 1 : 0; // a boca dele fecha junto
      chefe.poseAlvo.empinado = idade < MANDIBULA.fecha ? 1 : 0;
      morderIlha(chefe, vez, idade);
    });
  },
});

// Um bicho jogado estoura os tiros da tela (estouroDosTiros.js): os do redemoinho e as bananas falsas também
export function estourarTirosDoTamboril({ estado, dados, x, z, extras: { bananas } }, estouro) {
  if ((estado !== GOLPE_REDEMOINHO && estado !== GOLPE_BANANAS) || !dados.saiu || dados.estourouTudo) return;
  dados.estourouTudo = true;
  if (estado === GOLPE_BANANAS) {
    bananas.forEach((banana, i) => { if (i !== dados.certa) estouro.estourar(banana.x, 0.6, banana.z, LARANJA[0]); });
    return;
  }
  for (let i = 0; i < 10; i++) {
    const longe = sortearEntre(1.5, 6);
    estouro.estourar(x + sin(i * 0.63) * longe, ALTURA_DO_VOO, z + cos(i * 0.63) * longe, LARANJA[0]);
  }
}
