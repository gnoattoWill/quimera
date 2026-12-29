// Os golpes da Moreia (versão 1.2.12, desenhados pelo dono) e o que ela faz com os buracos. Como um golpe funciona:
// moldeDosGolpes.js. Os tiros são a brasa dela (projeteis.js).
// - AGULHA E LINHA: some e salta de buraco em buraco; a linha no chão mostra o próximo salto;
// - FLOR: cospe brasas em forma de flor, que abre girando: passe entre as pétalas;
// - CHICOTADA (de perto): o rabo varre em volta do buraco e joga longe;
// - TRÊS BOCAS (da 2ª fase em diante): ela e as duas menores atiram em leque, uma de cada vez;
// - A COR QUE SOBE (da 2ª fase em diante): a cor cobre a ilha; só três pedras ficam secas.
import {
  acharLugar, medirAteEle, ferir, chegouAHora, desenharAlvo, desenharOnda, estaEmVolta, criarGolpe, criarGolpeDePerto,
  ALCANCE_DE_PERTO, VERMELHO, BRANCO, VOLTA, limitar,
} from './moldeDosGolpes.js';
import { medirAteOJogador, virarChefePara, tentarAcertarJogador } from './chefes.js';
import { obterIlhaDeBlocosEm, obterSolidos } from './terreno.js';
import { TAMANHO_DO_BLOCO, acharBloco } from './gradeDeBlocos.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { curvarRabo, prepararSalto, porCabecaNoSalto } from './chefesIlustrados/moreiaAbissal.js';

// ===== Valores para ajustar testando =====
const AGULHA = { saltos: 4, some: 0.55, velocidade: 12, altura: 1.35, raioDoAcerto: 0.85, forca: 0.5, tracos: 9, focinho: 1.35 }; // focinho: metros da nuca à boca
const FLOR = { flores: 3, intervalo: 0.8, petalas: 5, brasas: 7, meiaPetala: 0.4, velocidade: 2.8, ponta: 0.32, curva: 0.3, dura: 3.2 };
const CHICOTADA = { volta: 0.42, alcance: 2.5 }; // segundos; metros
const BOCAS = { tiros: 6, intervalo: 0.5, brasas: 5, vao: 0.3, velocidade: 4.4, deLado: 1.26, adiante: 0.9 };
const COR = { velocidade: 6, seca: 2.6, some: 0.7, dura: 3.4, daPedra: [1.3, 3.6], daOutra: 3.5, pedras: 3, bolhas: 14 };
const DISTANCIA_MINIMA_DO_BURACO = 1.3; // metros: não sai embaixo do jogador
// ========================================

const ROSA = 0xffb4dc, CORES_DA_COR = [0xd84878, 0xc03c6c];
const { sin, cos, min, max, PI, hypot, atan2, abs } = Math;

// ---------- Buracos ----------

export const medirDistancia = (a, b) => hypot(a.x - b.x, a.z - b.z);
// Do mais perto para o mais longe do jogador, sem o que está embaixo dele
export const listarBuracosPerto = ({ contexto: { buracos, posicaoDoJogador } }) => buracos
  .filter((buraco) => medirDistancia(buraco, posicaoDoJogador) >= DISTANCIA_MINIMA_DO_BURACO)
  .sort((a, b) => medirDistancia(a, posicaoDoJogador) - medirDistancia(b, posicaoDoJogador));
export function irParaOBuraco(chefe, buraco) {
  chefe.buraco = buraco;
  chefe.x = buraco.x;
  chefe.z = buraco.z;
}
export function definirEscondida(chefe, estaEscondida) {
  chefe.estaEscondido = estaEscondida;
  chefe.podeSerAcertado = !estaEscondida;
}
export function sairDoBuraco(chefe) {
  definirEscondida(chefe, false);
  const { efeitos } = chefe.contexto;
  efeitos.poeira(chefe.x, 0.3, chefe.z, 1.2);
  efeitos.ondaNoChao(chefe.x, 0, chefe.z);
}

// ---------- Agulha e linha ----------

// Quão perto do jogador passa a linha de um buraco ao outro
function medirDaLinha({ contexto: { posicaoDoJogador: { x, z } } }, de, ate) {
  const [paraX, paraZ] = [ate.x - de.x, ate.z - de.z];
  const fracao = limitar(((x - de.x) * paraX + (z - de.z) * paraZ) / (paraX ** 2 + paraZ ** 2));
  return hypot(x - de.x - paraX * fracao, z - de.z - paraZ * fracao);
}
// O próximo salto: o que passa mais perto do jogador, sem voltar por onde veio
function escolherSalto(chefe, de, anterior) {
  let melhor = null, menor = Infinity;
  for (const buraco of chefe.contexto.buracos) {
    if (buraco === de || buraco === anterior) continue;
    const longe = medirDaLinha(chefe, de, buraco);
    if (longe >= menor) continue;
    menor = longe;
    melhor = buraco;
  }
  return melhor;
}
function desenharLinhaDoSalto({ desenho }, de, ate, cor) {
  const [paraX, paraZ] = [ate.x - de.x, ate.z - de.z];
  for (let i = 0; i < AGULHA.tracos; i++) {
    const [comeco, fim] = [i / AGULHA.tracos, (i + 0.6) / AGULHA.tracos];
    desenho.linha(de.x + paraX * comeco, de.z + paraZ * comeco, de.x + paraX * fim, de.z + paraZ * fim, 0.18, cor);
  }
  desenharAlvo(desenho, ate.x, ate.z, 1.05, 1, cor);
}
function comecarSalto(chefe) {
  const { dados, partes: { salto }, contexto: { efeitos } } = chefe;
  dados.salto += 1;
  dados.jaAcertou = false;
  dados.chegou = false;
  dados.proximo = dados.salto < AGULHA.saltos ? escolherSalto(chefe, dados.ate, dados.de) : null;
  prepararSalto(salto, medirDistancia(dados.de, dados.ate), AGULHA.altura);
  chefe.angulo = atan2(dados.ate.x - dados.de.x, dados.ate.z - dados.de.z);
  irParaOBuraco(chefe, dados.de);
  sairDoBuraco(chefe);
  efeitos.mordida();
  efeitos.tremer(0.15);
}

export const GOLPE_AGULHA = criarGolpe({
  nome: 'agulhaELinha', ehFisico: true, dura: 12, posarAviso: { subida: 1, recuo: 1, boca: 0.5, tremor: 1 }, posar: {},
  comecar(chefe) {
    const { dados } = chefe;
    Object.assign(dados, { salto: 0, de: chefe.buraco, ate: escolherSalto(chefe, chefe.buraco, null) });
  },
  quadro(chefe, tempo, segundos) {
    const { dados, extras, partes: { salto }, contexto: { efeitos } } = chefe;
    desenharLinhaDoSalto(extras, dados.de, dados.ate, VERMELHO);
    if (dados.salto === 0) { // some no buraco; a linha já aparece
      if (chegouAHora(dados, 'sumiu', tempo, 0.35)) definirEscondida(chefe, true);
      if (tempo >= AGULHA.some) comecarSalto(chefe);
      return;
    }
    chefe.poseAlvo.boca = 0.7;
    if (dados.proximo) desenharLinhaDoSalto(extras, dados.ate, dados.proximo, ROSA);
    salto.andou += AGULHA.velocidade * segundos;
    porCabecaNoSalto(salto);
    chefe.x = dados.de.x + sin(chefe.angulo) * salto.cabecaZ;
    chefe.z = dados.de.z + cos(chefe.angulo) * salto.cabecaZ;
    if (!dados.chegou && salto.andou >= salto.caminho) {
      dados.chegou = true;
      efeitos.poeira(dados.ate.x, 0.3, dados.ate.z, 1.1);
      efeitos.soco();
    }
    // O corpo inteiro machuca enquanto está fora do buraco
    const [relativoX, relativoZ] = [chefe.contexto.posicaoDoJogador.x - dados.de.x, chefe.contexto.posicaoDoJogador.z - dados.de.z];
    const naLinha = relativoX * sin(chefe.angulo) + relativoZ * cos(chefe.angulo);
    const deLado = abs(relativoX * cos(chefe.angulo) - relativoZ * sin(chefe.angulo));
    if (!dados.jaAcertou && deLado < AGULHA.raioDoAcerto && naLinha > salto.raboZ - 0.4 && naLinha < min(salto.cabecaZ + AGULHA.focinho, salto.longe + 0.6)) {
      dados.jaAcertou = tentarAcertarJogador(chefe, chefe.x, chefe.z, AGULHA.forca);
    }
    if (salto.andou < salto.caminho + salto.corpo) return;
    if (dados.proximo) {
      Object.assign(dados, { de: dados.ate, ate: dados.proximo });
      comecarSalto(chefe);
      return;
    }
    // Acabou: a cabeça sai do último buraco, e é a hora de bater
    salto.ativo = false;
    irParaOBuraco(chefe, dados.ate);
    chefe.angulo = medirAteOJogador(chefe).angulo;
    chefe.pose.subida = 0;
    dados.acabou = true;
  },
});

// ---------- Flor ----------

export const GOLPE_FLOR = criarGolpe({
  nome: 'flor', dura: FLOR.dura, posarAviso: { subida: 1, recuo: 1, boca: 0.6, tremor: 1 }, posar: { subida: 1, boca: 1 },
  quadro(chefe, tempo) {
    const { dados, contexto: { projeteis, efeitos } } = chefe;
    for (let flor = 0; flor < FLOR.flores; flor++) {
      if (!chegouAHora(dados, 'flor' + flor, tempo, flor * FLOR.intervalo)) continue;
      const giraPara = dados.lado * (flor % 2 ? -1 : 1);
      // Uma com o vão na frente do jogador, a outra com a pétala
      const primeira = medirAteOJogador(chefe).angulo + (flor % 2 ? 0 : PI / FLOR.petalas);
      for (let i = 0; i < FLOR.petalas * FLOR.brasas; i++) {
        const daPetala = ((i % FLOR.brasas) / (FLOR.brasas - 1)) * 2 - 1;
        const angulo = primeira + Math.floor(i / FLOR.brasas) * (VOLTA / FLOR.petalas) + daPetala * FLOR.meiaPetala;
        const redonda = 1 - FLOR.ponta * daPetala ** 2; // o meio da pétala vai na frente
        projeteis.soltar('brasa', chefe.x + sin(angulo) * 0.7 * redonda, chefe.z + cos(angulo) * 0.7 * redonda, angulo, FLOR.velocidade * redonda, giraPara * FLOR.curva);
      }
      efeitos.projeteis();
      efeitos.tremer(0.12);
    }
  },
});

// ---------- Chicotada ----------

// O rabo sai do mesmo buraco. deitado: 0 em pé, 1 varrendo; subida: 0 dentro do buraco
function porRabo({ x, z, extras: { rabo, golpeDoRabo } }, tempo, angulo, deitado, subida, varrendo) {
  Object.assign(golpeDoRabo, { tempo, varrendo });
  rabo.grupo.visible = true;
  rabo.grupo.position.set(x, 0, z);
  rabo.grupo.rotation.y = angulo;
  curvarRabo(rabo, golpeDoRabo, deitado, subida, CHICOTADA.alcance);
}
export const GOLPE_CHICOTADA = criarGolpeDePerto({
  nome: 'chicotada', posarAviso: { subida: 1, recuo: 1, tremor: 1 }, posar: { subida: 1, provocacao: 1 },
  acertou: (chefe) => estaEmVolta(chefe) && chefe.contexto.lerAlturaParaApanhar() < 0.6,
  avisar(chefe, fracao) {
    desenharAlvo(chefe.extras.desenho, chefe.x, chefe.z, ALCANCE_DE_PERTO, fracao);
    porRabo(chefe, fracao, chefe.angulo + 1.9, limitar((fracao - 0.85) * 7), min(1, fracao * 2.5), false);
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho } } = chefe;
    const giro = atan2(dados.frenteX, dados.frenteZ) + 1.9 + VOLTA * min(1, tempo / CHICOTADA.volta);
    const saindo = limitar((tempo - CHICOTADA.volta) / 0.25);
    porRabo(chefe, tempo, giro, 1 - saindo, 1 - saindo, tempo < CHICOTADA.volta);
    desenharOnda(desenho, chefe.x, chefe.z, tempo, ROSA);
  },
});

// ---------- Três bocas ----------

export const GOLPE_TRES_BOCAS = criarGolpe({
  nome: 'tresBocas', dura: BOCAS.tiros * BOCAS.intervalo + 0.7, posarAviso: { subida: 1, recuo: 1, boca: 0.6, tremor: 1 }, posar: { subida: 1 },
  quadro(chefe, tempo, segundos) {
    const { dados, contexto: { projeteis, efeitos, posicaoDoJogador } } = chefe;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, 1.5, segundos);
    if (tempo % (BOCAS.intervalo * 3) > BOCAS.intervalo * 1.6) chefe.poseAlvo.boca = 1;
    for (let tiro = 0; tiro < BOCAS.tiros; tiro++) {
      if (!chegouAHora(dados, 'tiro' + tiro, tempo, 0.1 + tiro * BOCAS.intervalo)) continue;
      // Esquerda, direita, meio. As dos lados miram nele; a do meio deixa o vão bem na frente
      const boca = tiro % 3, lado = boca === 2 ? 0 : (boca ? 1 : -1) * dados.lado;
      Object.assign(dados, { frenteX: sin(chefe.angulo), frenteZ: cos(chefe.angulo) });
      const { x, z } = acharLugar(chefe, BOCAS.adiante, lado * BOCAS.deLado);
      const quantas = BOCAS.brasas + (lado ? 0 : 1);
      projeteis.soltarLeque('brasa', x, z, atan2(posicaoDoJogador.x - x, posicaoDoJogador.z - z), quantas, (quantas - 1) * BOCAS.vao, BOCAS.velocidade);
      efeitos.cuspe();
      efeitos.poeira(x, 1, z, 0.4);
    }
  },
});

// ---------- A cor que sobe ----------

// Os blocos da ilha e, entre eles, três onde fica uma pedra: um perto do jogador e os outros longe dali
function prepararACor(chefe) {
  const { dados, contexto: { centroDaIlha, buracos, posicaoDoJogador } } = chefe;
  dados.blocos = [];
  dados.pedras = [];
  const ilha = obterIlhaDeBlocosEm(chefe.x, chefe.z);
  if (!ilha) return;
  const ate = acharBloco(RAIO_DA_ILHA) + 1;
  for (let coluna = -ate; coluna <= ate; coluna++) {
    for (let linha = -ate; linha <= ate; linha++) {
      const [x, z] = [ilha.x + coluna * TAMANHO_DO_BLOCO, ilha.z + linha * TAMANHO_DO_BLOCO];
      if (ilha.grade.temEm(x - ilha.x, z - ilha.z)) dados.blocos.push({ x, z, daCor: hypot(x - chefe.x, z - chefe.z), temPedra: false });
    }
  }
  const [minimo, maximo] = COR.daPedra;
  const livres = dados.blocos.filter((bloco) => medirDistancia(bloco, centroDaIlha) < RAIO_DA_ILHA - 1
    && buracos.every((buraco) => medirDistancia(bloco, buraco) > 2)
    && obterSolidos().every((solido) => medirDistancia(bloco, solido) > (solido.raio || 0) + 1));
  const daDistancia = (bloco) => { // 0: na distância boa do jogador
    const longe = medirDistancia(bloco, posicaoDoJogador);
    return max(0, minimo - longe, longe - maximo);
  };
  livres.sort((a, b) => daDistancia(a) - daDistancia(b) || Math.random() - 0.5);
  for (const bloco of livres) {
    if (dados.pedras.length >= COR.pedras) break;
    if (dados.pedras.some((pedra) => medirDistancia(pedra, bloco) < COR.daOutra)) continue;
    bloco.temPedra = true;
    dados.pedras.push(bloco);
  }
}
function desenharPedras({ dados, extras: { desenho }, tempoNoEstado }) {
  dados.pedras.forEach(({ x, z }, i) => {
    desenho.pedra(x, z, 0.92 * min(1, tempoNoEstado * 4), i * 1.7);
    if (tempoNoEstado < 2) desenho.anel(x, z, 1.15 + 0.08 * sin(tempoNoEstado * 16), BRANCO);
  });
}

export const GOLPE_COR = criarGolpe({
  nome: 'corQueSobe', dura: COR.dura, posarAviso: { subida: 1, recuo: 0.6, tremor: 1 }, posar: { subida: 1, furia: 0.6, boca: 1 },
  avisar(chefe, fracao) {
    if (!chefe.dados.blocos) prepararACor(chefe);
    desenharPedras(chefe);
    chefe.extras.desenho.disco(chefe.x, chefe.z, 1.3 * fracao, CORES_DA_COR[0]);
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { posicaoDoJogador, efeitos } } = chefe;
    if (chegouAHora(dados, 'transbordou', tempo)) {
      efeitos.terremoto();
      efeitos.tremer(0.3);
    }
    desenharPedras(chefe);
    const raio = 0.8 + min(tempo, COR.seca) * COR.velocidade;
    const some = limitar((tempo - COR.seca) / COR.some);
    let estaNaCor = false, bolhas = 0;
    dados.blocos.forEach((bloco, i) => {
      if (bloco.temPedra) return;
      const quanto = limitar((raio - bloco.daCor) * 0.7) * (1 - some);
      if (quanto <= 0) return;
      desenho.bloco(bloco.x, bloco.z, TAMANHO_DO_BLOCO * quanto, CORES_DA_COR[(acharBloco(bloco.x) + acharBloco(bloco.z)) & 1]);
      if (quanto > 0.9 && abs(posicaoDoJogador.x - bloco.x) <= 1 && abs(posicaoDoJogador.z - bloco.z) <= 1) estaNaCor = true;
      // Ela ferve
      if (bolhas >= COR.bolhas || quanto < 1 || (i * 7) % 5 > 1) return;
      bolhas += 1;
      const ferve = (tempo * 1.4 + i * 0.31) % 1;
      desenho.bola(bloco.x + sin(i * 2.3) * 0.7, ferve * 0.5, bloco.z + cos(i * 3.1) * 0.7, 0.18 * (1 - ferve), ROSA);
    });
    // Perdoa quem está com meio corpo na pedra
    if (estaNaCor && dados.pedras.every(({ x, z }) => medirAteEle(chefe, x, z) > 1.25)) ferir(chefe, chefe.x, chefe.z, 0.4);
  },
});
