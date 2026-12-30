// Os golpes dos bichos que não são tiros em linha reta (versão 1.2.15, pedido do dono: "os ataques diferentes de todos os mobs"):
// - Poço aceso (morteiro): bolas de fogo para o alto, que caem em círculos marcados no chão
// - Pinça-de-antena (rachadura): uma rachadura de fogo que corre reta pelo chão, e que dá para pular
// - Lua-que-vê (raio): um raio do olho, com a linha mostrada antes
// - Enguia barbuda (choque, versão 1.2.16): um anel elétrico que se abre pelo chão, e que dá para pular
// - Pedra que anda (muro, versão 1.2.16): uma fileira de pedras que avança, com um buraco
// - Capa amarela (chuva, versão 1.2.17): uma nuvenzinha que anda na direção do jogador, chovendo
// Cada um é uma conta do tempo, sem objetos novos, como os golpes dos chefes (moldeDosGolpes.js). O mesmo golpe serve ao bicho e
// ao jogador com ele na mão (o giro e o mergulho, golpeEspalhado.js): só muda quem ele acerta.
// mobs.js diz a hora (contexto.comecarSopro e contexto.soprar), como em tirosDosMobs.js e jatoDeAgua.js, que têm os outros golpes.
import * as THREE from 'three';
import { criarEfeitosDosMinichefes } from './efeitosDosMinichefes.js';
import { desenharAlvo, desenharMoita, temChao, VERMELHO, VOLTA } from './moldeDosGolpes.js';
import { criarBolaTorta, criarGota, criarMaterialDoTiro } from './pinturaDosTiros.js';
import { medirAteOSolido } from './jatoDeAgua.js';
import { medirQuantidade } from './tirosDosMobs.js';

// ===== Valores para ajustar testando =====
const PECAS = { discos: 14, aneis: 14, linhas: 200, chamas: 130, colunas: 34, cristais: 150, bolas: 16 }; // quantas aparecem juntas, no máximo
const BOLAS_DE_FOGO = 14;
const FOGO = [0xf07818, 0xffcf4a], BREU = 0x24141c, ROSA = 0xff4f94, BRANCO_ROSADO = 0xffe8f2;
const RAIO_DA_BOLA = 0.85; // metros: o círculo no chão
const BOLA_DO_BICHO = { voo: 1.15, alto: 3 }; // segundos no ar; metros
const BOLA_DA_MAO = { voo: 0.34, alto: 1.1 };
const TEMPO_FERINDO = 0.16; // segundos depois de a bola cair
const TEMPO_DAS_CHAMAS = 0.5;
const ESPALHADAS = { minimo: 1.5, aMais: 0.9 }; // metros do jogador: onde caem as que não miram nele
const RACHADURA = { marca: 0.35, velocidade: 8, alcance: 7.5, passo: 0.42, chama: 0.5, largura: 0.42 };
const RACHADURA_DA_MAO = { ...RACHADURA, marca: 0, velocidade: 13 };
const RAIO = { marca: 0.55, aceso: 0.34, alcance: 9, largura: 0.34 }; // segundos e metros
const CHOQUE = { marca: 0.3, velocidade: 5, alcance: 6.5, largura: 0.34 };
const CHOQUE_DA_MAO = { marca: 0, velocidade: 14, largura: 0.6 };
const PONTAS_DO_CHOQUE = 30;
const ELETRICO = [0xfff27a, 0x5ff0e0];
const MURO = { marca: 0.5, velocidade: 4.6, alcance: 8, largura: 0.4, entre: 0.72, pedras: 11, buraco: 1.05, desvio: 1.25 }; // buraco: meia largura; desvio: do meio até ele
const MURO_DA_MAO = { marca: 0, velocidade: 13, largura: 0.5 };
const PEDRAS = [0xa4c4ac, 0x66897c];
const RASTRO_DAS_PEDRAS = [[0, 1.05], [0.3, 0.7], [0.6, 0.35]]; // metros atrás da frente; altura
const GOTAS = 90; // de chuva, no máximo
const CHUVA = { marca: 0.6, velocidade: 3.3, alcance: 9, raio: 0.95, gotas: 24, altura: 2.7, nuvem: true };
const CHUVA_DA_MAO = { marca: 0, velocidade: 8, raio: 0.85, gotas: 9, altura: 1.6 };
const QUEDA = 9; // m/s
const CORES_DA_NUVEM = [0x5a6480, 0x7d88a4];
const PEDACOS_DA_NUVEM = [[0, 0, 0, 0.5], [0.5, -0.06, 0.1, 0.36], [-0.5, -0.04, -0.05, 0.38], [0.1, 0.02, -0.42, 0.34], [-0.12, 0, 0.42, 0.33]];
const FIM_DO_RAIO = 0.35; // metros do chão
const ALTURA_QUE_PASSA_POR_CIMA = 0.75; // metros: com os pés acima disto, passa embaixo (projeteis.js)
const CORPO_DO_JOGADOR = 0.12; // metros somados à largura: menos que o desenho, para perdoar
const NA_MAO = {
  morteiro: { noGiro: 6, noMergulho: 8, longeNoGiro: 2.7, longeNoMergulho: 3.1 },
  rachadura: { noGiro: 10, noMergulho: 10, longeNoGiro: 3.6, longeNoMergulho: 4.2 },
  raio: { noGiro: 4, noMergulho: 8, longeNoGiro: 4.2, longeNoMergulho: 4.4 },
  choque: { noGiro: 1, noMergulho: 1, longeNoGiro: 3.8, longeNoMergulho: 4.4 },
  chuva: { noGiro: 9, noMergulho: 10, longeNoGiro: 3.4, longeNoMergulho: 4 },
  muro: { noGiro: 12, noMergulho: 12, longeNoGiro: 3.6, longeNoMergulho: 4.2 },
};
// ========================================

// quantidade: na ilha 1; aMais: por ilha; intervalo: segundos entre um e outro; descanso: do último até ele parar
const GOLPES = {
  morteiro: { quantidade: 3, aMais: 1, intervalo: 0.24, descanso: 0.2 },
  rachadura: { quantidade: 1, aMais: 0.5, intervalo: 0.75, descanso: 0.5 },
  raio: { quantidade: 2, aMais: 0.5, intervalo: 1.05, descanso: 0 },
  choque: { quantidade: 1, aMais: 0.5, intervalo: 0.85, descanso: 0.5 },
  chuva: { quantidade: 1, aMais: 0.5, intervalo: 1, descanso: 0.5 },
  muro: { quantidade: 1, aMais: 0.5, intervalo: 1.3, descanso: 0.6 },
};
export const ehGolpeDesenhado = (golpe) => golpe in GOLPES;

const { min, max, sin, cos } = Math;

// eventos: { listarAlvos(), podeAcertar(alvo, altura), acertarAlvo(golpe, alvo, direcaoX, direcaoZ) (os do jogador, golpeEspalhado.js),
//   ferirJogador(x, z), explodir(x, z), tocar(golpe): os sons }
export function criarGolpesDosMobs(cena, opcoes, eventos) {
  const desenho = criarEfeitosDosMinichefes(cena, opcoes, PECAS);
  const emCurso = []; // os que já saíram, até acabarem

  const criarParteDaBola = (geometria, jeito) => {
    geometria.setAttribute('sorteDoTiro', new THREE.InstancedBufferAttribute(Float32Array.from({ length: BOLAS_DE_FOGO }, Math.random), 1));
    return desenho.criarMalha(geometria, criarMaterialDoTiro(jeito), BOLAS_DE_FOGO, 2);
  };
  // A bola de fogo é a da Moreia (projeteis.js): a escolha do dono
  const bolaDeFogo = [criarParteDaBola(criarBolaTorta(0.2, 0.05), 'brasa'), criarParteDaBola(criarGota(0.34, 0.68, 0.32), 'chama')];

  const criarGotaDeChuva = () => {
    const gota = criarGota(0.075, 0.42, 0.1).rotateX(Math.PI / 2); // o rabinho para cima
    gota.setAttribute('sorteDoTiro', new THREE.InstancedBufferAttribute(Float32Array.from({ length: GOTAS }, Math.random), 1));
    return desenho.criarMalha(gota, criarMaterialDoTiro('agua', { funda: 0x1f7fd0, clara: 0xc8f4ff, contorno: 0x0a2a5c }), GOTAS, 2);
  };
  const gotaDeChuva = criarGotaDeChuva();

  const lancar = (tipo, dados) => emCurso.push({ tipo, tempo: 0, jaAcertou: false, golpe: null, ...dados });

  // Quem está a "largura" metros da linha entre dois pontos (iguais: um círculo). O jogador, uma vez só por golpe
  let altura = 0; // a do jogador, que conta para apanhar
  let jogador = null;
  let podeFerir = false;
  function estaNaLinha({ x, z }, deX, deZ, ateX, ateZ, largura) {
    const [paraX, paraZ] = [ateX - deX, ateZ - deZ];
    const comprimento = paraX * paraX + paraZ * paraZ;
    const onde = comprimento ? min(1, max(0, ((x - deX) * paraX + (z - deZ) * paraZ) / comprimento)) : 0;
    return Math.hypot(x - deX - paraX * onde, z - deZ - paraZ * onde) < largura;
  }
  // dentro: mais perto do que isto, não pega (o anel do choque)
  function acertar(este, deX, deZ, ateX, ateZ, largura, dentro = 0) {
    if (este.golpe) {
      for (const alvo of eventos.listarAlvos()) {
        if (!eventos.podeAcertar(alvo, este.altura) || !estaNaLinha(alvo, deX, deZ, ateX, ateZ, largura + (alvo.raio || 0)) || Math.hypot(alvo.x - deX, alvo.z - deZ) < dentro - (alvo.raio || 0)) continue;
        eventos.acertarAlvo(este.golpe, alvo, alvo.x - este.x || 0.01, alvo.z - este.z);
      }
      return;
    }
    if (este.jaAcertou || !podeFerir || (altura > ALTURA_QUE_PASSA_POR_CIMA && este.tipo !== 'chuva') || !estaNaLinha(jogador, deX, deZ, ateX, ateZ, largura + CORPO_DO_JOGADOR) || Math.hypot(jogador.x - deX, jogador.z - deZ) < dentro - CORPO_DO_JOGADOR) return;
    const longe = Math.hypot(ateX - deX, ateZ - deZ);
    // Empurra para onde o golpe vai; no círculo, para fora
    este.jaAcertou = longe ? eventos.ferirJogador(jogador.x - (ateX - deX) / longe, jogador.z - (ateZ - deZ) / longe) : eventos.ferirJogador(deX, deZ);
  }

  // Cada um desenha o instante "tempo" e devolve se ainda não acabou
  const QUADROS = {
    morteiro(este) {
      const { tempo, x, z, deX, deY, deZ, voo, alto } = este;
      const fracao = tempo / voo;
      if (fracao < 1) {
        if (!este.golpe) desenharAlvo(desenho, x, z, RAIO_DA_BOLA, fracao, VERMELHO);
        const sobe = 0.3 - deY + 4 * alto * (1 - 2 * fracao); // m por voo inteiro
        desenho.compor(deX + (x - deX) * fracao, deY + (0.3 - deY) * fracao + 4 * alto * fracao * (1 - fracao), deZ + (z - deZ) * fracao, este.golpe ? 0.9 : 1.25, undefined, undefined, -Math.atan2(sobe, Math.hypot(x - deX, z - deZ)), Math.atan2(x - deX, z - deZ), tempo * 3);
        for (const malha of bolaDeFogo) desenho.por(malha);
        return true;
      }
      const caiuHa = tempo - voo;
      if (!este.caiu) {
        este.caiu = true;
        eventos.explodir(x, z);
      }
      if (caiuHa < TEMPO_FERINDO) acertar(este, x, z, x, z, RAIO_DA_BOLA);
      desenho.disco(x, z, RAIO_DA_BOLA * (1 - caiuHa / TEMPO_DAS_CHAMAS), BREU);
      desenharMoita(desenho, 'chama', x, z, caiuHa, TEMPO_DAS_CHAMAS, 1.15, FOGO, 0.34);
      return caiuHa < TEMPO_DAS_CHAMAS;
    },
    rachadura(este) {
      const { x, z, angulo, alcance, medidas: { marca, velocidade, passo, chama, largura } } = este;
      const [paraX, paraZ] = [sin(angulo), cos(angulo)];
      const tempo = este.tempo - marca;
      if (tempo < 0) {
        const ate = alcance * min(1, (este.tempo / marca) * 1.6);
        desenho.linha(x, z, x + paraX * ate, z + paraZ * ate, 0.12, VERMELHO);
        return true;
      }
      const frente = min(alcance, tempo * velocidade);
      const acaba = alcance / velocidade + chama;
      const some = min(1, (acaba - tempo) / 0.25); // a rachadura fecha no fim
      let [antesX, antesZ] = [x, z];
      for (let i = 1; i * passo <= frente; i++) {
        const deLado = 0.13 * (i % 2 ? 1 : -1);
        const [aquiX, aquiZ] = [x + paraX * i * passo + paraZ * deLado, z + paraZ * i * passo - paraX * deLado];
        desenho.linha(antesX, antesZ, aquiX, aquiZ, 0.16 * some, BREU);
        [antesX, antesZ] = [aquiX, aquiZ];
        const nasceuHa = tempo - (i * passo) / velocidade;
        const tamanho = min(1, nasceuHa * 12, (chama - nasceuHa) * 6);
        if (tamanho > 0.05) desenho.chama(aquiX, aquiZ, tamanho * (i % 3 ? 0.85 : 1.15), 0.95, i * 1.7, FOGO[i % 2]);
      }
      const atras = max(0, (tempo - chama * 0.6) * velocidade); // o fogo que já baixou não queima
      if (atras < frente) acertar(este, x + paraX * atras, z + paraZ * atras, x + paraX * frente, z + paraZ * frente, largura);
      return tempo < acaba;
    },
    raio(este) {
      const { mob, golpe } = este;
      if (!golpe && (!mob.podeSerAcertado || mob.capturado)) return false; // foi pego ou derrotado: apaga
      const tempo = este.tempo - (golpe ? 0 : RAIO.marca);
      if (golpe?.passo.ehGiro) { // gira com o macaquinho
        Object.assign(este, { x: jogador.x, z: jogador.z, angulo: este.rotacao.y + este.doMeio });
        if (golpe.tempo >= golpe.passo.soltaEm) return false;
      }
      const [paraX, paraZ] = [sin(este.angulo), cos(este.angulo)];
      const [ateX, ateZ] = [este.x + paraX * este.alcance, este.z + paraZ * este.alcance];
      if (tempo < 0) {
        desenho.linha(este.x, este.z, ateX, ateZ, 0.06 + 0.1 * (este.tempo / RAIO.marca), VERMELHO);
        return true;
      }
      if (!este.saiu && !golpe) eventos.tocar('raio');
      este.saiu = true;
      const grossura = 0.17 * min(1, 0.4 + tempo * 14, golpe?.passo.ehGiro ? 1 : (RAIO.aceso - tempo) * 9) * (1 + 0.12 * sin(tempo * 70));
      if (grossura <= 0) return false;
      desenho.luz(este.x + paraX * 0.3, este.y, este.z + paraZ * 0.3, ateX, este.base + FIM_DO_RAIO, ateZ, grossura, ROSA, BRANCO_ROSADO);
      desenho.disco(ateX, ateZ, 0.4, ROSA);
      acertar(este, este.x, este.z, ateX, ateZ, RAIO.largura);
      return golpe?.passo.ehGiro || tempo < RAIO.aceso;
    },
    choque(este) {
      const { x, z, alcance, medidas: { marca, velocidade, largura } } = este;
      const tempo = este.tempo - marca;
      if (tempo < 0) {
        desenho.anel(x, z, 0.5 + 0.5 * (este.tempo / marca), VERMELHO);
        return true;
      }
      const raio = 0.5 + tempo * velocidade;
      if (raio > alcance) return false;
      const faisca = Math.floor(tempo * 18); // o zigue-zague muda 18 vezes por segundo
      for (let i = 0; i < PONTAS_DO_CHOQUE; i++) {
        const [aqui, ali] = [i, i + 1].map((ponta) => {
          const angulo = (ponta / PONTAS_DO_CHOQUE) * VOLTA;
          const longe = raio + 0.22 * sin((ponta % PONTAS_DO_CHOQUE) * 12.9 + faisca * 4.1);
          return [x + sin(angulo) * longe, z + cos(angulo) * longe];
        });
        if (!temChao(...aqui) || !temChao(...ali)) continue;
        desenho.linha(...aqui, ...ali, 0.24, ELETRICO[1]);
        desenho.linha(...aqui, ...ali, 0.1, ELETRICO[0]);
        if ((i + faisca) % 2) desenho.cristal(...aqui, 0.4 + 0.25 * Math.abs(sin(i * 7 + faisca)), 0.55, i, ELETRICO[0]);
      }
      acertar(este, x, z, x, z, raio + largura, raio - largura);
      return true;
    },
    // Pular não adianta: vem de cima. Pedra também não segura
    chuva(este) {
      const { angulo, alcance, medidas: { marca, velocidade, raio, gotas, altura: alto, nuvem }, vez = 0 } = este;
      const tempo = este.tempo - marca;
      const andou = max(0, tempo) * velocidade;
      if (andou > alcance) return false;
      const x = este.x + sin(angulo) * andou, z = este.z + cos(angulo) * andou;
      const cresceu = min(1, este.tempo / (marca || 0.1), (alcance - andou) / velocidade / 0.2);
      if (nuvem) {
        PEDACOS_DA_NUVEM.forEach(([paraX, paraY, paraZ, tamanho], i) => desenho.bola(x + paraX, alto + 0.25 + paraY + 0.05 * sin(este.tempo * 4 + i), z + paraZ, tamanho * 0.85 * cresceu, CORES_DA_NUVEM[i % 2]));
        desenho.disco(x, z, raio * cresceu, BREU);
        desenho.anel(x, z, raio * cresceu, VERMELHO);
      }
      if (tempo < 0) return true;
      const volta = alto / QUEDA; // segundos de uma gota
      for (let i = 0; i < gotas; i++) {
        const conta = tempo / volta + i / gotas;
        const sorte = Math.floor(conta) * 7.3 + i * 2.4 + vez;
        const longe = raio * 0.92 * Math.sqrt(Math.abs(sin(sorte * 1.7)));
        const queda = conta % 1;
        if (tempo < volta && queda * volta > tempo) continue; // as primeiras saem de cima
        const [gotaX, gotaZ] = [x + sin(sorte) * longe, z + cos(sorte) * longe];
        desenho.compor(gotaX, alto * (1 - queda), gotaZ, 1.2);
        desenho.por(gotaDeChuva);
        if (queda > 0.88 && nuvem) desenho.anel(gotaX, gotaZ, 0.2, 0xb8ecff);
      }
      if (tempo > volta || !nuvem) acertar(este, x, z, x, z, raio - 0.1);
      return true;
    },
    // Uma pedra da fileira
    muro(este) {
      const { x, z, angulo, alcance, medidas: { marca, velocidade, largura }, vez } = este;
      const [paraX, paraZ] = [sin(angulo), cos(angulo)];
      const tempo = este.tempo - marca;
      if (tempo < 0) {
        desenho.disco(x, z, 0.36 * min(1, (este.tempo / marca) * 1.5), VERMELHO);
        return true;
      }
      const frente = tempo * velocidade;
      if (frente > alcance + 0.6) return false;
      RASTRO_DAS_PEDRAS.forEach(([atras, alto], i) => {
        const onde = frente - atras;
        if (onde < 0 || onde > alcance) return;
        const treme = 0.86 + 0.14 * sin(Math.floor(onde / 0.4) * 5 + vez * 3);
        desenho.cristal(x + paraX * onde, z + paraZ * onde, alto * treme * min(1, 0.3 + tempo * 6), 1.9 - i * 0.3, vez * 1.3 + Math.floor(onde / 0.4), PEDRAS[(vez + i) % 2]);
      });
      if (frente <= alcance) acertar(este, x + paraX * max(0, frente - 0.3), z + paraZ * max(0, frente - 0.3), x + paraX * frente, z + paraZ * frente, largura);
      return true;
    },
  };

  // Até onde dá para ir pelo chão, sem pedra nem mar no caminho
  function medirChao(x, z, angulo, alcance) {
    const [paraX, paraZ] = [sin(angulo), cos(angulo)];
    const livre = medirAteOSolido(x, z, paraX, paraZ, alcance);
    let ate = RACHADURA.passo;
    while (ate < livre && temChao(x + paraX * ate, z + paraZ * ate)) ate += RACHADURA.passo;
    return min(ate, livre);
  }

  const LANCAR = {
    // A primeira mira no jogador; as outras caem em volta dele, longe uma da outra
    morteiro(mob, i) {
      let { x, z } = jogador;
      if (i > 0) {
        const angulo = mob.sopro.frente + i * 2.4;
        const longe = ESPALHADAS.minimo + Math.random() * ESPALHADAS.aMais;
        x += sin(angulo) * longe;
        z += cos(angulo) * longe;
        if (!temChao(x, z)) [x, z] = [(jogador.x + mob.x) / 2, (jogador.z + mob.z) / 2];
      }
      lancar('morteiro', { x, z, deX: mob.x, deY: mob.modelo.position.y + 0.8, deZ: mob.z, ...BOLA_DO_BICHO });
    },
    rachadura(mob) {
      const x = mob.x + sin(mob.angulo) * mob.raio, z = mob.z + cos(mob.angulo) * mob.raio;
      lancar('rachadura', { x, z, angulo: mob.angulo, alcance: medirChao(x, z, mob.angulo, RACHADURA.alcance), medidas: RACHADURA });
    },
    raio(mob) {
      const { y } = mob.modelo.position;
      lancar('raio', { mob, x: mob.x, y: y + mob.regras.alturaDoNumero * 0.72, base: y, z: mob.z, angulo: mob.angulo, alcance: medirAteOSolido(mob.x, mob.z, sin(mob.angulo), cos(mob.angulo), RAIO.alcance) });
    },
    chuva(mob) {
      lancar('chuva', { x: mob.x + sin(mob.angulo) * 0.6, z: mob.z + cos(mob.angulo) * 0.6, angulo: mob.angulo, alcance: CHUVA.alcance, medidas: CHUVA });
    },
    choque(mob) {
      lancar('choque', { x: mob.x, z: mob.z, alcance: CHOQUE.alcance, medidas: CHOQUE });
    },
    // A fileira cruza o caminho; o buraco nunca está onde o jogador estava
    muro(mob) {
      const { angulo } = mob;
      const buraco = MURO.desvio * (Math.random() < 0.5 ? -1 : 1);
      const daFrente = mob.raio + 0.3;
      for (let i = 0; i < MURO.pedras; i++) {
        const deLado = (i - (MURO.pedras - 1) / 2) * MURO.entre;
        if (Math.abs(deLado - buraco) < MURO.buraco) continue;
        const x = mob.x + sin(angulo) * daFrente + cos(angulo) * deLado, z = mob.z + cos(angulo) * daFrente - sin(angulo) * deLado;
        if (temChao(x, z)) lancar('muro', { x, z, angulo, vez: i, alcance: medirChao(x, z, angulo, MURO.alcance), medidas: MURO });
      }
    },
  };

  return {
    comecar(mob, numeroDaIlha, chefeEstaLutando) {
      const quantidade = medirQuantidade(GOLPES[mob.regras.golpe], numeroDaIlha, chefeEstaLutando);
      Object.assign(mob.sopro, { quantidade, feitas: 0, lancados: 0, espera: 0, frente: Math.random() * VOLTA });
    },
    // A cada quadro do ataque. Entre um e outro ele se vira para o jogador. Devolve 1 quando sai um
    soprar(mob, segundos, posicaoDoJogador) {
      const { sopro, regras: { golpe } } = mob;
      jogador = posicaoDoJogador;
      sopro.espera -= segundos;
      if (sopro.espera > 0) {
        if (golpe !== 'raio' || sopro.espera < GOLPES.raio.intervalo - RAIO.marca - RAIO.aceso) { // o raio segura a mira até apagar
          const falta = Math.atan2(jogador.x - mob.x, jogador.z - mob.z) - mob.angulo;
          mob.angulo += Math.atan2(sin(falta), cos(falta)) * (1 - Math.exp(-14 * segundos));
        }
        return 0;
      }
      if (sopro.lancados >= sopro.quantidade) {
        sopro.feitas = sopro.quantidade;
        return 0;
      }
      LANCAR[golpe](mob, sopro.lancados);
      sopro.lancados += 1;
      sopro.espera += sopro.lancados < sopro.quantidade ? GOLPES[golpe].intervalo : max(GOLPES[golpe].descanso, golpe === 'raio' ? RAIO.marca + RAIO.aceso : 0);
      if (golpe !== 'raio') eventos.tocar(golpe);
      return 1;
    },
    // Do jogador, com o bicho na mão: em volta toda. modelo: o do macaquinho
    espalhar(nome, golpe, modelo) {
      const { x, y, z } = modelo.position;
      const { ehGiro } = golpe.passo;
      const { noGiro, noMergulho, longeNoGiro, longeNoMergulho } = NA_MAO[nome];
      const quantos = ehGiro ? noGiro : noMergulho;
      const longe = ehGiro ? longeNoGiro : longeNoMergulho;
      for (let i = 0; i < quantos; i++) {
        const doMeio = (i / quantos) * VOLTA;
        const angulo = golpe.angulo + doMeio;
        const daqui = { golpe, x, z, altura: y, angulo };
        if (nome === 'morteiro') lancar(nome, { ...daqui, x: x + sin(angulo) * longe, z: z + cos(angulo) * longe, deX: x, deY: y + 0.7, deZ: z, ...BOLA_DA_MAO });
        else if (nome === 'rachadura') lancar(nome, { ...daqui, alcance: medirChao(x, z, angulo, longe), medidas: RACHADURA_DA_MAO });
        else if (nome === 'chuva') lancar(nome, { ...daqui, vez: i, alcance: longe, medidas: CHUVA_DA_MAO });
        else if (nome === 'choque') lancar(nome, { ...daqui, alcance: longe, medidas: CHOQUE_DA_MAO });
        else if (nome === 'muro') lancar(nome, { ...daqui, vez: i, alcance: medirChao(x, z, angulo, longe), medidas: MURO_DA_MAO });
        else lancar(nome, { ...daqui, y: y + 0.75, base: y, doMeio, rotacao: modelo.rotation, alcance: longe });
      }
      eventos.tocar(nome);
    },
    // A cada quadro, depois dos bichos
    atualizar(segundos, posicaoDoJogador, podeFerirAgora, alturaDoJogador) {
      desenho.limpar();
      jogador = posicaoDoJogador;
      podeFerir = podeFerirAgora;
      altura = alturaDoJogador;
      for (let i = emCurso.length - 1; i >= 0; i--) {
        const este = emCurso[i];
        este.tempo += segundos;
        if (!QUADROS[este.tipo](este)) emCurso.splice(i, 1);
      }
    },
    // soDosBichos: os do jogador continuam (a "bomba" estoura só o que o machuca)
    limpar(soDosBichos = false) {
      for (let i = emCurso.length - 1; i >= 0; i--) if (!soDosBichos || !emCurso[i].golpe) emCurso.splice(i, 1);
      if (emCurso.length === 0) desenho.limpar();
    },
    lerEmCurso: () => emCurso, // só para testes
  };
}
