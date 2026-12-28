// Os 7 golpes do Kraken gigante (versão 1.2.8, desenhados pelo dono). A luta que os escolhe: kraken.js.
// Cada um é uma conta do tempo (quadro): o aviso pela cabeça, a marca no convés e a pancada. Os lugares são contados do meio
// do navio, e "lado" (1 ou -1, sorteado) espelha o golpe. Quem desenha é o efeitosDoKraken.js; quem bate é o tentaculosDoKraken.js.
// Fase 1: FAIXAS, PETELECO (só em quem está perto dele) e ENTULHO.
// Fase 2: mais OLHAR e ABRAÇO. Fase 3: mais VAGALHÃO e QUEBRAR O NAVIO.
import * as THREE from 'three';
import { mandarPara, bater } from './tentaculosDoKraken.js';
import { mudarDeEstadoDoChefe, criarEstadoRecuperando, tentarAcertarJogador, TEMPO_PARADO_DEPOIS_DO_GOLPE } from './chefes.js';
import { COMPRIMENTO_DA_ONDA, ALTURA_DA_ONDA } from './efeitosDoKraken.js';
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { ARENA, ehDaArena } from './navio.js';

// ===== Valores para ajustar testando =====
const AVISO_DA_CABECA = 0.9; // segundos: ela se joga para trás antes de todo golpe
const FORCA_DE_LEVE = 0.25; // o quanto o jogador voa (1 = 5,5 metros)
const PRESO_NO_FIM = TEMPO_PARADO_DEPOIS_DO_GOLPE; // os da última batida ficam presos: é a hora de bater
// Faixas
const COLUNAS = [-4, -2, 0, 2, 4]; // metros: uma por fila de blocos
const ONDAS_DAS_FAIXAS = [[0, [-4, 0, 4]], [1.6, [-2, 2]], [3.2, [-4, 0, 2, 4]]]; // [segundo, colunas]
const NORTE_DO_CONVES = -6.6; // de onde eles nascem
// Peteleco
const PERTO_DO_KRAKEN = -0.6; // z: ao norte disto o tentáculo alcança
const TEMPO_DO_PETELECO = 0.22;
const FORCA_DO_PETELECO = 0.95;
// Entulho: [x, z, segundo] onde cada barril cai
const BARRIS = [[0, 1.6, 0], [-2.2, 0.4, 0.22], [1.6, 0.2, 0.44], [0.4, 3, 0.66], [-1.4, 2.6, 0.88], [2.6, 2.4, 1.1], [-0.4, -0.8, 1.32], [3.2, 0.2, 1.54], [-3.2, 1.8, 1.76]];
const UM_NO_JOGADOR_A_CADA = 4;
const VOO_DO_BARRIL = 1; // segundos
const RAIO_DO_BARRIL = 0.85;
const TABUAS_POR_BARRIL = 6;
const TEMPO_DAS_TABUAS = 0.6;
// Olhar
const DURACAO_DO_OLHAR = 2.1;
const PONTOS_DO_RISCO = 24;
const RISCO_ACENDE = 0.7; // segundos depois que o raio passou...
const RISCO_EXPLODE = 1.1; // ...e aí nascem os cristais
const DURACAO_DOS_CRISTAIS = 0.55;
const RAIO_DOS_CRISTAIS = 0.75;
const DESCANSO_DO_DANO = 0.9; // segundos: o risco fere no máximo uma vez nesse tempo
// Abraço: [segundo, lado, z, tentáculo]
const BRACOS = [[0, -1, -1.2, 2], [0, -1, 2.5, 4], [1.45, 1, -2.4, 3], [1.45, 1, 0.6, 5], [2.9, -1, 2.5, 4], [2.9, 1, -1, 1]];
const LADO_DO_CONVES = 8.9; // metros
// Vagalhão
const ONDAS = 3;
const TEMPO_ENTRE_ONDAS = 1.1;
const VAOS = [1.9, -1.9, 0.4]; // x do meio do vão de cada uma
const MEIO_VAO = 1.1; // metros
const VELOCIDADE_DA_ONDA = 3.6;
const DE_ONDE_VEM = -5.2;
const ONDE_ACABA = 6.2;
const ALTURA_QUE_PULA_A_ONDA = 2.4; // metros: só com o pulo do combo
// Quebrar o navio: blocos [coluna, linha] que ficam
const PEDACOS = [[[-2, 1], [-1, 1]], [[1, 0], [2, 0]], [[-1, -1], [0, -1]]];
const HORA_DA_PANCADA = 0.1; // segundos; o convés racha quando o tentáculo bate
const CONVES_CAI = 1.1;
const RODAS_DE_AGUA = [2, 3.1];
const CONVES_VOLTA = 4.8;
const TIROS_DA_RODA = 24;
const VELOCIDADE_DA_RODA = 6;
// ========================================

const VERMELHO = 0xff4030, VERMELHO_CLARO = 0xffc090, OURO = 0xffd24a, BRANCO = 0xfff4d8, RISCO_ESCURO = 0x5a2430, RISCO_ACESO = 0xe0b040;
const limitar = (valor, minimo = 0, maximo = 1) => Math.min(maximo, Math.max(minimo, valor));
const piscar = (tempo) => (tempo % 0.2 < 0.1 ? VERMELHO : VERMELHO_CLARO);
const lerCentro = (chefe) => chefe.contexto.centroDaIlha;
const jogadorEmX = (chefe) => chefe.contexto.posicaoDoJogador.x - lerCentro(chefe).x;
const jogadorEmZ = (chefe) => chefe.contexto.posicaoDoJogador.z - lerCentro(chefe).z;
// Uma vez só, quando o tempo passa de "quando"
function chegouAHora(dados, chave, tempo, quando) {
  if (dados[chave] || tempo < quando) return false;
  dados[chave] = true;
  return true;
}

let depoisDoGolpe = null; // o estado de kraken.js que escolhe o próximo
export const ligarGolpesDoKraken = (estado) => { depoisDoGolpe = estado; };
const ESTADO_RECUPERANDO = criarEstadoRecuperando(() => depoisDoGolpe);

// quadro(chefe, tempo, dados): tempo é negativo durante o aviso; dura: segundos depois dele
const criarGolpe = ({ nome, aviso = AVISO_DA_CABECA, dura, posarAviso = { recuo: 1 }, comecar, quadro, estourar, ehFisico = false }) => ({
  nome, ehFisico, estourar,
  tempoReal: true,
  entrar(chefe) {
    chefe.dados.lado = Math.random() < 0.5 ? -1 : 1;
    chefe.dados.aviso = aviso;
    chefe.contexto.efeitos.ronco();
    comecar?.(chefe, chefe.dados.lado);
  },
  atualizar(chefe) {
    const tempo = chefe.tempoNoEstado - aviso;
    if (tempo < 0) Object.assign(chefe.poseAlvo, posarAviso);
    quadro(chefe, tempo, chefe.dados);
    if (tempo >= dura) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
});

// ---------- Fase 1 ----------

const TENTACULO_DA_COLUNA = [2, 0, 6, 1, 3];
export const GOLPE_FAIXAS = criarGolpe({
  nome: 'faixas', ehFisico: true, dura: 4.1,
  comecar({ extras: { tentaculos } }) {
    COLUNAS.forEach((x, i) => mandarPara(tentaculos[TENTACULO_DA_COLUNA[i]], x, NORTE_DO_CONVES, 0));
  },
  quadro({ extras: { tentaculos } }, tempo, dados) {
    ONDAS_DAS_FAIXAS.forEach(([quando, colunas], vez) => {
      if (!chegouAHora(dados, 'onda' + vez, tempo, quando)) return;
      const preso = vez === ONDAS_DAS_FAIXAS.length - 1 ? PRESO_NO_FIM : 0.55; // solta antes de a mesma fila bater de novo
      for (const x of colunas) bater(tentaculos[TENTACULO_DA_COLUNA[COLUNAS.indexOf(x * dados.lado)]], preso);
    });
  },
});

export const alcancaComPeteleco = (chefe) => jogadorEmZ(chefe) < PERTO_DO_KRAKEN;
export const GOLPE_PETELECO = criarGolpe({
  nome: 'peteleco', ehFisico: true, dura: 1.1,
  comecar(chefe, lado) {
    chefe.dados.x = limitar(jogadorEmX(chefe), -2.6, 2.6) + 1.9 * lado;
    mandarPara(chefe.extras.tentaculos[6], chefe.dados.x, -5.4, 0, 1.1);
  },
  quadro(chefe, tempo, dados) {
    const { extras: { tentaculos, desenho }, contexto } = chefe;
    const { gesto } = tentaculos[6];
    const { lado } = dados;
    const armando = limitar((tempo + 0.5) / 0.4);
    const varrendo = limitar(tempo / TEMPO_DO_PETELECO);
    const voltando = limitar((tempo - 0.6) / 0.5);
    const largando = 1 - voltando;
    gesto.deita = 0.55 * armando * largando;
    gesto.varre = lado * (1 - 2.5 * varrendo) * armando * largando;
    gesto.tomba = lado * (0.35 - 0.85 * varrendo) * armando * largando;
    if (tempo < 0) {
      const beira = ARENA.colunas * TAMANHO_DO_BLOCO + 1;
      desenho.faixa(-beira, (PERTO_DO_KRAKEN - 3) / 2, beira, (PERTO_DO_KRAKEN - 3) / 2, (PERTO_DO_KRAKEN + 3) / 2, piscar(-tempo));
    }
    if (!chegouAHora(dados, 'bateu', tempo, TEMPO_DO_PETELECO * 0.5)) return;
    contexto.efeitos.soco();
    contexto.efeitos.tremer(0.3);
    const { x, z } = lerCentro(chefe);
    for (const doLado of [-2.5, 0, 2.5]) contexto.efeitos.poeira(x + doLado, 0.2, z - 1.4, 0.9);
    contexto.quebrarObjetos((objetoX, objetoZ) => objetoZ - z < PERTO_DO_KRAKEN && Math.abs(objetoX - x) < 5.5);
    if (alcancaComPeteleco(chefe)) tentarAcertarJogador(chefe, contexto.posicaoDoJogador.x + lado * 1.5, contexto.posicaoDoJogador.z - 3, FORCA_DO_PETELECO);
  },
});

export const GOLPE_ENTULHO = criarGolpe({
  nome: 'entulho', dura: BARRIS[BARRIS.length - 1][2] + VOO_DO_BARRIL + 0.6,
  comecar(chefe, lado) {
    chefe.dados.barris = BARRIS.map(([x, z, quando]) => ({ x: x * lado, z, quando, saiu: false, caiu: false, estourou: false }));
  },
  quadro(chefe, tempo, dados) {
    const { extras: { tentaculos, desenho }, contexto } = chefe;
    dados.barris.forEach((barril, i) => {
      const voando = tempo - barril.quando;
      const deLado = i % 2 ? 1 : -1; // os dois de trás jogam, um de cada vez
      if (voando > -0.45 && voando < 0.3) { // o tentáculo puxa e arremessa
        const { gesto } = tentaculos[deLado < 0 ? 0 : 1];
        gesto.arma = Math.max(gesto.arma, voando < 0 ? limitar((voando + 0.45) / 0.35) : 0);
        gesto.deita = Math.max(gesto.deita, voando < 0 ? 0 : 0.3 * Math.sin((voando / 0.3) * Math.PI));
      }
      if (voando < 0 || barril.estourou) return;
      if (!barril.saiu) {
        barril.saiu = true;
        contexto.efeitos.cuspe();
        if (i % UM_NO_JOGADOR_A_CADA === 0) { // este vai em quem está jogando
          barril.x = limitar(jogadorEmX(chefe), -4.4, 4.4);
          barril.z = limitar(jogadorEmZ(chefe), -2.4, 4.4);
        }
      }
      const fracao = voando / VOO_DO_BARRIL;
      if (fracao < 1) {
        desenho.disco(barril.x, barril.z, RAIO_DO_BARRIL * (0.3 + 0.7 * fracao), VERMELHO);
        desenho.anel(barril.x, barril.z, RAIO_DO_BARRIL, piscar(voando));
        lugarDoBarril(barril, deLado, fracao);
        desenho.barril(ponto.x, ponto.y, ponto.z, voando * 9, voando * 5, limitar(voando * 5));
        return;
      }
      if (!barril.caiu) {
        barril.caiu = true;
        const x = lerCentro(chefe).x + barril.x;
        const z = lerCentro(chefe).z + barril.z;
        contexto.efeitos.poeira(x, 0.2, z, 1);
        contexto.efeitos.tremer(0.14);
        contexto.efeitos.soco();
        contexto.quebrarObjetos((objetoX, objetoZ) => Math.hypot(objetoX - x, objetoZ - z) < RAIO_DO_BARRIL + 0.3);
        const { posicaoDoJogador } = contexto;
        if (Math.hypot(posicaoDoJogador.x - x, posicaoDoJogador.z - z) < RAIO_DO_BARRIL) contexto.ferirJogador(x, z, FORCA_DE_LEVE);
      }
      const desde = voando - VOO_DO_BARRIL;
      if (desde > TEMPO_DAS_TABUAS) return;
      for (let j = 0; j < TABUAS_POR_BARRIL; j++) {
        const angulo = j * 1.05 + i;
        desenho.tabua(barril.x + Math.sin(angulo) * desde * 4, Math.max(0.1, 0.3 + desde * 5 - desde * desde * 11), barril.z + Math.cos(angulo) * desde * 4, desde * 8 + j, 1 - desde / TEMPO_DAS_TABUAS);
      }
    });
  },
  estourar(chefe, estouro) {
    const { dados } = chefe;
    dados.barris.forEach((barril, i) => {
      const fracao = (chefe.tempoNoEstado - dados.aviso - barril.quando) / VOO_DO_BARRIL;
      if (!barril.saiu || fracao >= 1 || barril.estourou) return;
      barril.estourou = true;
      lugarDoBarril(barril, i % 2 ? 1 : -1, fracao);
      estouro.estourar(lerCentro(chefe).x + ponto.x, ponto.y, lerCentro(chefe).z + ponto.z, 0xc89058);
    });
  },
});
const ponto = new THREE.Vector3();
function lugarDoBarril({ x, z }, deLado, fracao) {
  ponto.set(7.2 * deLado + (x - 7.2 * deLado) * fracao, 12 + (0.6 - 12) * fracao + 9 * fracao * (1 - fracao), -8 + (z + 8) * fracao);
}

// ---------- Fase 2 ----------

const olhosNoMundo = [new THREE.Vector3(), new THREE.Vector3()];
const lugarDoRisco = { x: 0, z: 0 };
function lerRisco(fracao, lado) { // por onde o raio passa: em S, do norte para o sul
  lugarDoRisco.x = 4.2 * Math.cos(fracao * Math.PI * 2.5 - 0.9) * lado;
  lugarDoRisco.z = -2.4 + fracao * 5.6;
  return lugarDoRisco;
}
export const GOLPE_OLHAR = criarGolpe({
  nome: 'olhar', aviso: 1.2, dura: DURACAO_DO_OLHAR + RISCO_EXPLODE + DURACAO_DOS_CRISTAIS, posarAviso: { recuo: 0.5, olhar: 1 },
  quadro(chefe, tempo, dados) {
    const { extras: { desenho }, contexto: { efeitos, posicaoDoJogador }, partes } = chefe;
    const { lado } = dados;
    if (tempo < DURACAO_DO_OLHAR) {
      partes.olhosVivos.slice(0, 2).forEach((olho, i) => olho.getWorldPosition(olhosNoMundo[i]));
      const carregando = limitar(1 + tempo / 0.8); // no aviso, a luz cresce nos olhos
      if (carregando > 0) for (const olho of olhosNoMundo) desenho.luzNoOlho(olho, carregando * (1 + 0.12 * Math.sin(tempo * 40)));
    }
    if (tempo < 0) return;
    if (chegouAHora(dados, 'comecou', tempo, 0)) efeitos.projeteis();
    dados.livreEm ??= 0; // quando o risco pode ferir de novo
    const ferirAli = (x, z, raio) => {
      if (tempo < dados.livreEm || posicaoDoJogador.y > 1.6 || Math.hypot(jogadorEmX(chefe) - x, jogadorEmZ(chefe) - z) > raio) return;
      if (chefe.contexto.ferirJogador(lerCentro(chefe).x + x, lerCentro(chefe).z + z, FORCA_DE_LEVE)) dados.livreEm = tempo + DESCANSO_DO_DANO;
    };
    if (tempo < DURACAO_DO_OLHAR) {
      chefe.poseAlvo.olhar = 1;
      const { x, z } = lerRisco(tempo / DURACAO_DO_OLHAR, lado);
      for (const olho of olhosNoMundo) desenho.raio(olho, x, z, 0.3 + 0.05 * Math.sin(tempo * 50));
      desenho.luz(x, 0.15, z, 0.5);
      efeitos.tremer(0.06);
      ferirAli(x, z, 0.6);
    }
    for (let i = 0; i < PONTOS_DO_RISCO; i++) {
      const fracao = i / (PONTOS_DO_RISCO - 1);
      const idade = tempo - fracao * DURACAO_DO_OLHAR;
      if (idade < 0) break;
      if (idade > RISCO_EXPLODE + DURACAO_DOS_CRISTAIS || dados.riscoApagado) continue;
      const { x, z } = lerRisco(fracao, lado);
      if (idade < RISCO_EXPLODE) {
        const seguinte = lerRisco(Math.min(1, fracao + 1 / (PONTOS_DO_RISCO - 1)), lado);
        desenho.linha(x, z, seguinte.x, seguinte.z, idade < RISCO_ACENDE ? 0.35 : 0.6, idade < RISCO_ACENDE ? RISCO_ESCURO : tempo % 0.16 < 0.08 ? BRANCO : RISCO_ACESO);
        continue;
      }
      if (i % 4 === 0 && chegouAHora(dados, 'cristal' + i, idade, RISCO_EXPLODE)) {
        efeitos.espinhos();
        efeitos.tremer(0.12);
      }
      const vida = (idade - RISCO_EXPLODE) / DURACAO_DOS_CRISTAIS;
      const altura = Math.sin(limitar(vida * 1.15) ** 0.5 * Math.PI) * 1.6;
      for (let j = 0; j < 3; j++) desenho.cristal(x + Math.sin(i * 2 + j * 2.1) * 0.35, z + Math.cos(i * 2 + j * 2.1) * 0.35, Math.max(0.05, altura * (j ? 0.65 : 1)), 1.3, i + j);
      if (vida < 0.7) ferirAli(x, z, RAIO_DOS_CRISTAIS);
    }
  },
  estourar({ dados }) {
    dados.riscoApagado = true;
  },
});

export const GOLPE_ABRACO = criarGolpe({
  nome: 'abraco', ehFisico: true, dura: 3.8,
  comecar({ extras: { tentaculos } }, lado) {
    for (const [, deLado, z, qual] of BRACOS) mandarPara(tentaculos[qual], LADO_DO_CONVES * deLado * lado, z, (-deLado * lado * Math.PI) / 2);
  },
  quadro({ extras: { tentaculos } }, tempo, dados) {
    BRACOS.forEach(([quando, , , qual], vez) => {
      if (chegouAHora(dados, 'braco' + vez, tempo, quando)) bater(tentaculos[qual], vez >= BRACOS.length - 2 ? PRESO_NO_FIM : 0.8);
    });
  },
});

// ---------- Fase 3 ----------

export const GOLPE_VAGALHAO = criarGolpe({
  nome: 'vagalhao', aviso: 1.1, dura: (ONDAS - 1) * TEMPO_ENTRE_ONDAS + (ONDE_ACABA - DE_ONDE_VEM) / VELOCIDADE_DA_ONDA + 0.3,
  quadro(chefe, tempo, dados) {
    const { extras: { desenho }, contexto: { efeitos, posicaoDoJogador, quebrarObjetos } } = chefe;
    if (tempo >= 0 && tempo < ONDAS * TEMPO_ENTRE_ONDAS) chefe.poseAlvo.debrucada = tempo % TEMPO_ENTRE_ONDAS < 0.5 ? 1 : 0; // cada debruçada levanta uma onda
    for (let vez = 0; vez < ONDAS; vez++) {
      const idade = tempo - vez * TEMPO_ENTRE_ONDAS;
      const z = DE_ONDE_VEM + idade * VELOCIDADE_DA_ONDA;
      if (idade < 0 || z > ONDE_ACABA + 1.2) continue;
      const { x: centroX, z: centroZ } = lerCentro(chefe);
      if (chegouAHora(dados, 'onda' + vez, idade, 0)) {
        efeitos.respingo(true);
        efeitos.tremer(0.2);
        for (const x of [-4, 0, 4]) efeitos.espirro(centroX + x, centroZ + DE_ONDE_VEM, 1.6);
      }
      const vao = VAOS[vez] * dados.lado;
      const altura = limitar(idade / 0.45) * limitar((ONDE_ACABA + 1.2 - z) / 1.6);
      for (const deLado of [-1, 1]) desenho.onda(vao + deLado * (MEIO_VAO + COMPRIMENTO_DA_ONDA / 2), z, Math.max(0.05, altura));
      const foraDoVao = (x) => Math.abs(x - vao) > MEIO_VAO;
      quebrarObjetos((objetoX, objetoZ) => Math.abs(objetoZ - centroZ - z) < 0.5 && foraDoVao(objetoX - centroX));
      if (altura * ALTURA_DA_ONDA < 0.8 || dados['molhou' + vez] || Math.abs(jogadorEmZ(chefe) - z) > 0.75 || !foraDoVao(jogadorEmX(chefe)) || posicaoDoJogador.y > ALTURA_QUE_PULA_A_ONDA) continue;
      dados['molhou' + vez] = true;
      tentarAcertarJogador(chefe, posicaoDoJogador.x, posicaoDoJogador.z - 2, 0.2);
    }
  },
});

const TODOS_OS_BLOCOS = [];
for (let coluna = -ARENA.colunas; coluna <= ARENA.colunas; coluna++) {
  for (let linha = ARENA.primeiraLinha; linha <= ARENA.ultimaLinha; linha++) TODOS_OS_BLOCOS.push([coluna, linha]);
}
const estaNoBloco = (x, z, coluna, linha) => Math.round(x / TAMANHO_DO_BLOCO) === coluna && Math.round(z / TAMANHO_DO_BLOCO) === linha;
export const GOLPE_QUEBRAR = criarGolpe({
  nome: 'quebrar', ehFisico: true, aviso: 1.1, dura: CONVES_VOLTA + 0.9, posarAviso: { recuo: 1, tremor: 1 },
  comecar(chefe, lado) {
    const { dados, contexto: { conves }, extras: { tentaculos } } = chefe;
    dados.ficam = PEDACOS.map((pedaco) => pedaco.map(([coluna, linha]) => [coluna * lado, linha]));
    const fica = ([coluna, linha]) => dados.ficam.some((pedaco) => pedaco.some((bloco) => bloco[0] === coluna && bloco[1] === linha));
    dados.caem = TODOS_OS_BLOCOS.filter((bloco) => !fica(bloco));
    conves.avisar(dados.caem);
    mandarPara(tentaculos[6], 0, NORTE_DO_CONVES, 0);
  },
  quadro(chefe, tempo, dados) {
    const { contexto, extras: { desenho, tentaculos } } = chefe;
    const { conves, efeitos, projeteis, posicaoDoJogador } = contexto;
    const { x: centroX, z: centroZ } = lerCentro(chefe);
    if (tempo < CONVES_CAI + 0.4) for (const pedaco of dados.ficam) for (const [coluna, linha] of pedaco) desenho.anel(coluna * TAMANHO_DO_BLOCO, linha * TAMANHO_DO_BLOCO, 0.8 + 0.08 * Math.sin(tempo * 9), OURO);
    if (chegouAHora(dados, 'bateu', tempo, HORA_DA_PANCADA)) bater(tentaculos[6], 0.5);
    if (chegouAHora(dados, 'caiu', tempo, CONVES_CAI)) {
      conves.pararAviso();
      efeitos.terremoto();
      efeitos.tremer(0.55);
      const estaCaindo = (x, z) => dados.caem.some(([coluna, linha]) => estaNoBloco(x, z, coluna, linha));
      contexto.quebrarObjetos((x, z) => estaCaindo(x - centroX, z - centroZ));
      dados.caem.forEach(([coluna, linha], i) => {
        conves.derrubar(coluna, linha, (Math.abs(coluna) + linha + 1) * 0.05);
        if (i % 5 === 0) efeitos.fumacaSubindo(centroX + coluna * TAMANHO_DO_BLOCO, centroZ + linha * TAMANHO_DO_BLOCO); // não há cratera: ele cai
        if (i % 3 === 0) efeitos.espirro(centroX + coluna * TAMANHO_DO_BLOCO, centroZ + linha * TAMANHO_DO_BLOCO, 1.4);
      });
      if (estaCaindo(jogadorEmX(chefe), jogadorEmZ(chefe))) jogarNoPedacoMaisPerto(chefe, dados);
    }
    RODAS_DE_AGUA.forEach((quando, vez) => {
      if (vez === 0 && chegouAHora(dados, 'armou', tempo, quando - 0.82)) bater(tentaculos[6], 0.3); // bate na água
      if (!chegouAHora(dados, 'roda' + vez, tempo, quando)) return;
      efeitos.espirro(centroX, centroZ + NORTE_DO_CONVES, 2.4);
      efeitos.respingo(true);
      projeteis.soltarLeque('aguaDoKraken', centroX, centroZ + NORTE_DO_CONVES + 1, 0, TIROS_DA_RODA - vez, Math.PI - 0.7, VELOCIDADE_DA_RODA);
    });
    if (tempo > CONVES_CAI + 0.5 && tempo < RODAS_DE_AGUA[1]) chefe.poseAlvo.tremor = 1;
    if (chegouAHora(dados, 'voltou', tempo, CONVES_VOLTA)) conves.consertar(ehDaArena);
    if (posicaoDoJogador.y < 0) posicaoDoJogador.y = 0;
  },
});
function jogarNoPedacoMaisPerto(chefe, { ficam }) {
  const [x, z] = [jogadorEmX(chefe), jogadorEmZ(chefe)];
  let [paraX, paraZ, menor] = [0, 0, Infinity];
  for (const [[coluna], [outra, linha]] of ficam) { // o meio de cada pedaço, de 2 blocos
    const meioX = ((coluna + outra) / 2) * TAMANHO_DO_BLOCO;
    const meioZ = linha * TAMANHO_DO_BLOCO;
    const longe = Math.hypot(meioX - x, meioZ - z);
    if (longe < menor) [paraX, paraZ, menor] = [meioX - x, meioZ - z, longe];
  }
  const { posicaoDoJogador, ferirJogador } = chefe.contexto;
  ferirJogador(posicaoDoJogador.x - paraX / menor, posicaoDoJogador.z - paraZ / menor, limitar(menor / 5.5, 0.3, 1));
}
