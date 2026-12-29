// Os golpes novos da Tamarutaca (versão 1.2.12, desenhados pelo dono). Como um golpe funciona: moldeDosGolpes.js.
// - SOCO DE AR: dois socos de ar que miram no jogador, um de cada vez; depois, um muro de ondas com um buraco;
// - BOLHAS PARADAS: enche o ar de bolhas, que tremem e disparam todas para onde ele está;
// - AURÉOLA (da 2ª fase em diante): os olhos do leque soltam raios que giram: ande junto com o vão;
// - ONDAS QUE SE CRUZAM (da 2ª fase em diante): duas ondas no chão, uma de cada luva, e outra do meio: pule.
// A investida e o um-dois são os de sempre (tamarutaca.js). As ondas voando são o cone de vapor dela (ondaDeChoque.js).
import { acharLugar, medirJogador, medirAteEle, temChao, ferir, chegouAHora, criarGolpe, VERMELHO, BRANCO, limitar } from './moldeDosGolpes.js';
import { medirAteOJogador, virarChefePara } from './chefes.js';
import { obterSolidos } from './terreno.js';
import { ALTURA_DO_VOO } from './projeteis.js';
import { virarRostoNoGolpe } from './rostoDoChefe.js';

// ===== Valores para ajustar testando =====
const SOCO_DE_AR = { nascem: [0.1, 0.8], mira: 0.35, velocidade: 9.5, dura: 1.2, tamanho: 1.7, altura: 0.95, raioDoAcerto: 0.8 };
const MURO = { nasce: 1.75, ondas: 11, vao: 0.8, buraco: 1, velocidade: 3.4, adiante: 1.3 }; // buraco: a onda que falta, contada do meio
const BOLHAS = { colunas: 4, fileiras: 3, intervalo: 0.08, adiante: 1.7, entreColunas: 0.65, entreFileiras: 1.5, treme: 1.1, dispara: 1.55, velocidade: 6.6, raio: 0.27 };
const AUREOLA = { raios: 8, entreRaios: 0.42, liga: 0.35, dura: 3.8, balanco: 0.3, ritmo: 1.7, comeca: 1.1, alcance: 11, altura: 0.7, raioDoAcerto: 0.3 };
const ONDAS = { nascem: [[0.1, 1.2], [0.1, -1.2], [1.05, 0]], adiante: 1.2, velocidade: 4.3, maior: 9.5, meiaVolta: 1.5, pontas: 28, altura: 0.5, meiaGrossura: 0.32 }; // nascem: [segundo, de lado]
// ========================================

const OURO = 0xe0b83c, ESPUMA = [0xd6dca4, 0x3a9484];
const { min, max, sin, cos, abs, atan2, floor } = Math;

// ---------- Soco de ar ----------

function voarSocoDeAr(chefe, i, tempo, segundos) {
  const { dados, extras: { desenho }, contexto: { efeitos } } = chefe;
  const idade = tempo - SOCO_DE_AR.nascem[i];
  if (idade < -SOCO_DE_AR.mira || idade > SOCO_DE_AR.dura || dados['parou' + i]) return;
  // Mira no jogador (o 2º, para onde ele fugiu) e mostra a linha antes de sair
  if (chegouAHora(dados, 'mirou' + i, idade, -SOCO_DE_AR.mira)) dados['mira' + i] = i === 0 ? atan2(dados.frenteX, dados.frenteZ) : medirAteOJogador(chefe).angulo;
  const angulo = dados['mira' + i];
  const [frenteX, frenteZ] = [sin(angulo), cos(angulo)];
  if (idade < 0) {
    virarChefePara(chefe, angulo, 8, segundos);
    desenho.linha(dados.deX, dados.deZ, dados.deX + frenteX * 9, dados.deZ + frenteZ * 9, 0.14, VERMELHO);
    return;
  }
  if (chegouAHora(dados, 'socou' + i, idade)) {
    chefe.angulo = angulo;
    virarRostoNoGolpe(chefe, i === 0 ? 1 : -1);
    efeitos.soco();
    efeitos.tremer(0.15);
  }
  if (idade < 0.3) chefe.poseAlvo[i === 0 ? 'socoA' : 'socoB'] = 1;
  const longe = 1.4 + idade * SOCO_DE_AR.velocidade;
  const [x, z] = [dados.deX + frenteX * longe, dados.deZ + frenteZ * longe];
  // Uma pedra ou um coqueiro segura o soco
  for (const solido of obterSolidos()) if (Math.hypot(x - solido.x, z - solido.z) < (solido.raio || 0) + 0.2) dados['parou' + i] = true;
  if (dados['parou' + i]) efeitos.poeira(x, 0.8, z, 1);
  // Três cones, um atrás do outro
  for (let eco = 0; eco < 3; eco++) desenho.vapor(x - frenteX * eco * 0.55, SOCO_DE_AR.altura, z - frenteZ * eco * 0.55, SOCO_DE_AR.tamanho * min(1, 0.4 + idade * 4) * (1 - eco * 0.24), angulo);
  if (medirAteEle(chefe, x, z) < SOCO_DE_AR.raioDoAcerto) ferir(chefe, x - frenteX, z - frenteZ, 1.3);
}

export const GOLPE_SOCO_DE_AR = criarGolpe({
  nome: 'socoDeAr', dura: 3.6, posarAviso: { avisoRajada: 1, tremor: 1 }, posar: {},
  avisar({ x, z, angulo, extras: { desenho } }, fracao) {
    desenho.linha(x, z, x + sin(angulo) * 9 * fracao, z + cos(angulo) * 9 * fracao, 0.14, VERMELHO);
  },
  quadro(chefe, tempo, segundos) {
    const { dados, contexto: { projeteis, efeitos } } = chefe;
    SOCO_DE_AR.nascem.forEach((_, i) => voarSocoDeAr(chefe, i, tempo, segundos));
    if (tempo > MURO.nasce - 0.4 && tempo < MURO.nasce) chefe.poseAlvo.avisoRajada = 1;
    if (tempo > MURO.nasce && tempo < MURO.nasce + 0.35) chefe.poseAlvo.socoA = chefe.poseAlvo.socoB = 1;
    if (!chegouAHora(dados, 'muro', tempo, MURO.nasce)) return;
    // O muro vem de frente para onde o jogador está agora; o buraco fica um pouco para o lado
    const { angulo } = medirAteOJogador(chefe);
    chefe.angulo = angulo;
    Object.assign(dados, { frenteX: sin(angulo), frenteZ: cos(angulo) });
    for (let i = 0; i < MURO.ondas; i++) {
      const doMeio = i - (MURO.ondas - 1) / 2;
      if (doMeio === MURO.buraco * dados.lado) continue;
      const { x, z } = acharLugar(chefe, MURO.adiante, doMeio * MURO.vao);
      projeteis.soltar('ondaDeChoque', x, z, angulo, MURO.velocidade);
    }
    efeitos.soco();
    efeitos.tremer(0.25);
  },
});

// ---------- Bolhas paradas ----------

export const GOLPE_BOLHAS_PARADAS = criarGolpe({
  nome: 'bolhasParadas', dura: 3.2, posarAviso: { avisoChuva: 1, tremor: 1 }, posar: {},
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { posicaoDoJogador, projeteis, efeitos } } = chefe;
    if (tempo < BOLHAS.treme) chefe.poseAlvo[floor(tempo / 0.16) % 2 ? 'socoA' : 'socoB'] = 0.6;
    else if (tempo < BOLHAS.dispara) chefe.poseAlvo.avisoRajada = 1;
    else if (tempo < BOLHAS.dispara + 0.4) chefe.poseAlvo.socoA = chefe.poseAlvo.socoB = 1;
    if (dados.estourouTudo) return;
    if (chegouAHora(dados, 'mirou', tempo, BOLHAS.treme)) Object.assign(dados, { alvoX: posicaoDoJogador.x, alvoZ: posicaoDoJogador.z });
    for (let i = 0; i < BOLHAS.colunas * BOLHAS.fileiras; i++) {
      const [coluna, fileira] = [i % BOLHAS.colunas, floor(i / BOLHAS.colunas)];
      const idade = tempo - i * BOLHAS.intervalo;
      if (idade < 0 || dados['disparou' + i]) continue;
      const { x, z } = acharLugar(chefe, BOLHAS.adiante + coluna * BOLHAS.entreColunas, (fileira - 1) * BOLHAS.entreFileiras);
      if (chegouAHora(dados, 'nasceu' + i, idade) && i % 3 === 0) efeitos.cuspe();
      if (chegouAHora(dados, 'disparou' + i, tempo, BOLHAS.dispara + coluna * 0.08)) {
        projeteis.soltar('bolhaDoBaiacu', x, z, atan2(dados.alvoX - x, dados.alvoZ - z), BOLHAS.velocidade);
        if (fileira === 0) efeitos.projeteis();
        continue;
      }
      const treme = dados.mirou ? 0.06 * sin(tempo * 60 + i) : 0;
      desenho.bolha(x + treme, ALTURA_DO_VOO, z, BOLHAS.raio * min(1, idade * 6), 0.07 * sin(tempo * 7 + i));
      if (dados.mirou) desenho.linha(x, z, dados.alvoX, dados.alvoZ, 0.05, VERMELHO);
      if (idade > 0.4 && medirAteEle(chefe, x, z) < 0.45) ferir(chefe, x, z, 0.75); // nasceu em cima dele: dá tempo de sair
    }
  },
});

// Um bicho jogado estoura os tiros da tela (estouroDosTiros.js): as bolhas paradas também
export function estourarBolhasParadas({ estado, dados }, estouro) {
  if (estado !== GOLPE_BOLHAS_PARADAS || !dados.saiu || dados.estourouTudo) return;
  dados.estourouTudo = true;
  for (let i = 1; i < 12; i += 3) estouro.estourar(dados.deX + dados.frenteX * (1.7 + i * 0.15), ALTURA_DO_VOO, dados.deZ + dados.frenteZ * (1.7 + i * 0.15), 0x8ff0c8);
}

// ---------- Auréola ----------

const lerGiroDoRaio = (i, tempo, lado) => (i - (AUREOLA.raios - 1) / 2) * AUREOLA.entreRaios + lado * AUREOLA.balanco * sin(max(0, tempo - AUREOLA.liga) * AUREOLA.ritmo);

export const GOLPE_AUREOLA = criarGolpe({
  nome: 'aureola', dura: AUREOLA.dura, posarAviso: { provocacao: 1, avisoChuva: 0.5, tremor: 1 }, posar: { furia: 0.45 },
  avisar({ x, z, angulo, extras: { desenho } }, fracao) {
    for (let i = 0; i < AUREOLA.raios; i++) {
      const giro = angulo + lerGiroDoRaio(i, 0, 1);
      desenho.linha(x + sin(giro) * AUREOLA.comeca, z + cos(giro) * AUREOLA.comeca, x + sin(giro) * AUREOLA.alcance * fracao, z + cos(giro) * AUREOLA.alcance * fracao, 0.09, OURO);
    }
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { efeitos } } = chefe;
    const forca = limitar((tempo - AUREOLA.liga) * 6) * limitar((AUREOLA.dura - tempo) * 5);
    const { adiante, deLado } = medirJogador(chefe);
    const [longe, anguloDele] = [Math.hypot(adiante, deLado), atan2(deLado, adiante)];
    if (chegouAHora(dados, 'ligou', tempo, AUREOLA.liga)) {
      efeitos.projeteis();
      efeitos.tremer(0.2);
    }
    for (let i = 0; i < AUREOLA.raios; i++) {
      const giro = lerGiroDoRaio(i, tempo, dados.lado);
      const perto = acharLugar(chefe, cos(giro) * AUREOLA.comeca, sin(giro) * AUREOLA.comeca);
      const [x, z] = [perto.x, perto.z];
      const fim = acharLugar(chefe, cos(giro) * AUREOLA.alcance, sin(giro) * AUREOLA.alcance);
      desenho.linha(x, z, fim.x, fim.z, 0.09, OURO); // no chão, onde ele passa
      if (forca <= 0) continue;
      desenho.luz(x, AUREOLA.altura, z, fim.x, AUREOLA.altura, fim.z, 0.15 * forca, OURO, BRANCO);
      if (forca > 0.8 && longe > AUREOLA.comeca && longe < AUREOLA.alcance && abs(sin(anguloDele - giro)) * longe < AUREOLA.raioDoAcerto && cos(anguloDele - giro) > 0) ferir(chefe, dados.deX, dados.deZ, 1);
    }
  },
});

// ---------- Ondas que se cruzam ----------

export const GOLPE_ONDAS = criarGolpe({
  nome: 'ondasQueSeCruzam', dura: ONDAS.nascem[2][0] + (ONDAS.maior - 0.4) / ONDAS.velocidade,
  posarAviso: { socoAltoA: 1, socoAltoB: 1, tremor: 1 }, posar: {},
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { efeitos, posicaoDoJogador } } = chefe;
    if (tempo < 0.4 || (tempo > 1 && tempo < 1.4)) Object.assign(chefe.poseAlvo, { socoA: 1, socoB: 1, avisoChuva: 0.7 });
    else if (tempo < 1) Object.assign(chefe.poseAlvo, { socoAltoA: 1, socoAltoB: 1 });
    ONDAS.nascem.forEach(([quando, deLado], qual) => {
      const idade = tempo - quando;
      const raio = 0.4 + idade * ONDAS.velocidade;
      if (idade < 0 || raio > ONDAS.maior) return;
      const { x, z } = acharLugar(chefe, ONDAS.adiante, deLado * dados.lado);
      const [meioX, meioZ] = [x, z];
      if (chegouAHora(dados, 'bateu' + qual, idade)) {
        efeitos.terremoto();
        efeitos.tremer(0.25);
        efeitos.poeira(meioX, 0.3, meioZ, 1.2);
      }
      const frente = atan2(dados.frenteX, dados.frenteZ);
      const altura = ONDAS.altura * min(1, idade * 8, (ONDAS.maior - raio) * 2);
      for (let i = 0; i < ONDAS.pontas; i++) {
        const giro = frente + ONDAS.meiaVolta * ((i / (ONDAS.pontas - 1)) * 2 - 1);
        const [pontaX, pontaZ] = [meioX + sin(giro) * raio, meioZ + cos(giro) * raio];
        if (temChao(pontaX, pontaZ)) desenho.cristal(pontaX, pontaZ, altura, 0.5 + raio * 0.12, giro, ESPUMA[i % 2]);
      }
      const [deleX, deleZ] = [posicaoDoJogador.x - meioX, posicaoDoJogador.z - meioZ];
      const estaNaFrente = cos(atan2(deleX, deleZ) - frente) > cos(ONDAS.meiaVolta);
      if (estaNaFrente && abs(Math.hypot(deleX, deleZ) - raio) < ONDAS.meiaGrossura) ferir(chefe, meioX, meioZ, 0.55);
    });
  },
});
