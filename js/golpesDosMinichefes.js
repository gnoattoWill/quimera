// Os 15 golpes dos minichefes (versão 1.2.10, desenhados pelo dono): 2 de longe e 1 de perto para cada um. Quem os escolhe é
// minichefes.js; quem desenha é efeitosDosMinichefes.js.
// Cada golpe é uma conta do tempo, como os do Kraken: 1 s de aviso, o desenho, e 2 s parado. O chefe para e olha para o
// jogador no aviso; quando o golpe sai, a FRENTE fica travada, e os lugares são contados dela (adiante e deLado, em metros).
// O golpe de perto joga longe (dano de golpe de chefe). Os outros são tiros (projeteis.js) ou marcas que machucam como um tiro.
import { mudarDeEstadoDoChefe, criarEstadoRecuperando, medirAteOJogador, virarChefePara, andarComChefe, tentarAcertarJogador, sortearEntre } from './chefes.js';
import { obterIlhaDeBlocosEm } from './terreno.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { TAMANHO_DO_BLOCO, acharBloco } from './gradeDeBlocos.js';
import { ALTURA_DO_VOO } from './projeteis.js';
import { pedirEscuridao, pedirApagao, pedirLuz, FORCA_DO_APAGAO } from './escuridao.js';

// ===== Valores para ajustar testando =====
const AVISO = 1; // segundos
const VELOCIDADE_DE_VIRAR = 5; // radianos por segundo, no aviso
const TRAVA_A_MIRA = 0.2; // segundos antes de o golpe sair
const DESCANSO_DO_DANO = 0.8; // segundos: a mesma marca fere no máximo uma vez nesse tempo
const DURACAO_DO_DE_PERTO = 0.7;
const FORCA_DO_DE_PERTO = 0.75; // de 0 a 1: o quanto o jogador voa
export const ALCANCE_DE_PERTO = 2.7; // metros, do meio do chefe
// Baiacu-ancião
const QUIQUE = { vezes: 3, dura: 0.8, altura: 1.5, passo: 2.3, raioDaQueda: 1.5, forca: 0.3, espinhos: 24, velocidade: 3.3, vao: 0.42, meioVao: 0.24 };
const BOLHAS = { voo: 0.9, estoura: 1.1, raio: 0.42, velocidade: 3.3, longeDoMeio: RAIO_DA_ILHA - 1.5 };
const ONDE_AS_BOLHAS_CAEM = [[0, 0.9, 0], [-0.4, -1.4, 0.28], [0.9, 0, 0.56], [0.6, 1.5, 0.84], [-0.6, -1.2, 1.12]]; // [adiante, de lado, segundo], do jogador
// Caranguejo-chaminé
const XADREZ = { aviso: 0.95, fogo: 0.7, trocaEm: 1.35, colunas: 3, linhas: 4, altura: 1.6 }; // colunas e linhas de blocos, para cada lado do jogador
const COLUNAS = { quantas: 10, intervalo: 0.28, aviso: 0.55, some: 1.05, raio: 0.7, altura: 9, adianta: 0.32 };
const PORTINHOLA = { abertura: 0.46, alcance: 3.7 }; // radianos para cada lado; metros
// Morsa-cega
const MUROS = { quantos: 3, intervalo: 0.95, velocidade: 2.9, meiaLargura: 5, meioVao: 0.75, meiaGrossura: 0.45, distancia: 13, altura: 1.35 };
const LADO_DO_VAO = [0.9, -0.9, 0.8];
const CERCA = { pontas: 12, raio: 1.75, intervalo: 0.12, aviso: 0.5, raioDaPonta: 0.42, meioAvisa: 2.1, meioSai: 2.55, raioDoMeio: 1.45, fim: 3.2 };
const PRESAS = { abertura: 0.5, fileiras: 5, primeira: 1.2, passo: 0.42 };
// Lula-sombrinha
const VAI_E_VOLTA = { bracos: 5, tiros: 13, abre: 7, dura: 3.8, balanco: 0.62, ritmo: 1.5, raioDoAcerto: 0.4 };
const OLHOS = { nascem: [0, 0.4, 0.8, 1.2], mira: 0.75, fim: 1.15, alcance: 11, raioDoAcerto: 0.42 };
const ONDE_OS_OLHOS_ABREM = [[1.6, -2], [-3.2, 2.1], [-3, -2], [1.4, 2.1]]; // [adiante, de lado], do jogador: cabem na tela em pé
// Martelo-âncora
const CORRENTE = { dura: 1.15, aviso: 0.35, giro: 0.6, meiaAbertura: 0.85, raioDoAcerto: 0.75, maisPerto: 1.5, minimo: 3.4, maximo: 6.4 };
const BARRIS = { quantos: 7, intervalo: 0.4, velocidade: 3.6, deLado: 3.9, meiaLargura: 2.8, desencontro: 1.3, raioDoAcerto: 0.8, distancia: 15 };
const CABECADA = { adiante: 1.6, meiaLargura: 1.7, raio: 1.3 };
// ========================================

// As cores de cada um: a mais forte e a clara
export const CORES = {
  baiacu: [0x4cae94, 0xe8c850], fornalha: [0xd84878, 0xffb4dc], morsa: [0x9ad8f8, 0xf4fbff], sombrinha: [0xffa030, 0xfff2b0], martelo: [0x7cc0a4, 0xb8a0e8],
};
const VERMELHO = 0xf0503c, BRANCO = 0xffffff, LODO = 0x8cb84c;
const { min, max, sin, cos, abs, PI, floor, hypot } = Math;
const VOLTA = PI * 2;
const limitar = (valor) => min(1, max(0, valor));
const misturar = (de, ate, quanto) => de + (ate - de) * quanto;

// ---------- O que todos usam ----------

const lugar = { x: 0, z: 0 }; // reaproveitado: use na hora
function acharLugar({ dados: { deX, deZ, frenteX, frenteZ } }, adiante, deLado) {
  lugar.x = deX + frenteX * adiante + frenteZ * deLado;
  lugar.z = deZ + frenteZ * adiante - frenteX * deLado;
  return lugar;
}
// Onde o jogador está, contado da frente do golpe
const doJogador = { adiante: 0, deLado: 0 };
function medirJogador({ dados: { deX, deZ, frenteX, frenteZ }, contexto: { posicaoDoJogador: { x, z } } }) {
  doJogador.adiante = (x - deX) * frenteX + (z - deZ) * frenteZ;
  doJogador.deLado = (x - deX) * frenteZ - (z - deZ) * frenteX;
  return doJogador;
}
const medirAteEle = ({ contexto: { posicaoDoJogador } }, x, z) => hypot(posicaoDoJogador.x - x, posicaoDoJogador.z - z);
const temChao = (x, z) => Boolean(obterIlhaDeBlocosEm(x, z));
// Marca que machuca como um tiro. altura: com os pés acima disto, ele passa por cima
function ferir(chefe, x, z, altura) {
  const { dados, contexto, tempoNoEstado } = chefe;
  if (tempoNoEstado < dados.podeFerirEm || contexto.lerAlturaParaApanhar() > altura) return;
  if (contexto.ferirDeLeve(x, z)) dados.podeFerirEm = tempoNoEstado + DESCANSO_DO_DANO;
}
// Uma vez só, quando a hora chega
function chegouAHora(dados, chave, tempo, quando = 0) {
  if (tempo < quando || dados[chave]) return false;
  dados[chave] = true;
  return true;
}
// Três pontas juntas (cristal ou chama), que saltam do chão e voltam. tempo: desde que saíram
function desenharMoita(desenho, forma, x, z, tempo, dura, altura, [cor, clara], espalha = 0.2) {
  const quanto = altura * min(1, tempo * 9, max(0, dura - tempo) * 8);
  if (quanto < 0.02) return;
  const grossura = 0.7 + espalha * 0.4;
  desenho[forma](x - espalha, z + espalha * 0.3, quanto, grossura, 0.4, cor);
  desenho[forma](x + espalha, z - espalha * 0.6, quanto * 0.8, grossura, 1.9, clara);
  desenho[forma](x + espalha * 0.2, z + espalha, quanto * 0.62, grossura, 3.2, cor);
}
// O alvo no chão: o disco cresce até a beira
function desenharAlvo(desenho, x, z, raio, fracao, cor = VERMELHO) {
  desenho.disco(x, z, raio * min(1, fracao * 0.8 + 0.2), cor);
  desenho.anel(x, z, raio, cor);
}
// Um pedaço de roda na frente dele, marcado no chão. fracao: do aviso
function desenharCone({ x, z, angulo, extras: { desenho } }, abertura, alcance, fracao, cor) {
  const pontas = [-1, 1].map((lado) => [x + sin(angulo + lado * abertura) * alcance, z + cos(angulo + lado * abertura) * alcance]);
  for (const [ateX, ateZ] of pontas) desenho.linha(x, z, ateX, ateZ, 0.1, cor);
  for (const raio of [alcance, alcance * fracao]) {
    for (let i = 0; i < 6; i++) {
      const [de, ate] = [angulo + abertura * (i / 3 - 1), angulo + abertura * ((i + 1) / 3 - 1)];
      desenho.linha(x + sin(de) * raio, z + cos(de) * raio, x + sin(ate) * raio, z + cos(ate) * raio, 0.1, cor);
    }
  }
}
// O anel que corre pelo chão
function desenharOnda(desenho, x, z, tempo, cor, velocidade = 6) {
  if (tempo > 0.6) return;
  desenho.anel(x, z, 0.6 + tempo * velocidade, cor);
  desenho.anel(x, z, 0.5 + tempo * velocidade * 0.85, BRANCO);
}

let depoisDoGolpe = null; // o estado de minichefes.js que escolhe o próximo
export const ligarGolpesDosMinichefes = (estado) => { depoisDoGolpe = estado; };
const ESTADO_RECUPERANDO = criarEstadoRecuperando(() => depoisDoGolpe);

// avisar(chefe, fracao): o que aparece no aviso; quadro(chefe, tempo, segundos): tempo começa quando o golpe sai
const criarGolpe = ({ nome, dura, ehFisico = false, posar = { soprando: 1 }, comecar, avisar, quadro }) => ({
  nome, ehFisico,
  tempoReal: true, // os golpes são desenhados no tempo
  entrar(chefe) {
    chefe.dados.podeFerirEm = 0;
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe, segundos) {
    const { dados, poseAlvo } = chefe;
    const tempo = chefe.tempoNoEstado - AVISO;
    if (tempo < -TRAVA_A_MIRA) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    if (tempo < 0) {
      poseAlvo.aviso = poseAlvo.tremor = 1;
      avisar?.(chefe, 1 + tempo / AVISO);
      return;
    }
    if (chegouAHora(dados, 'saiu', tempo)) {
      Object.assign(dados, { deX: chefe.x, deZ: chefe.z, frenteX: sin(chefe.angulo), frenteZ: cos(chefe.angulo), lado: Math.random() < 0.5 ? -1 : 1 });
      comecar?.(chefe);
    }
    Object.assign(poseAlvo, posar);
    quadro(chefe, tempo, segundos);
    if (tempo >= dura) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
});
// O de perto: a pancada é na hora em que ele sai. acertou(chefe): o jogador está na marca?
const criarGolpeDePerto = ({ nome, avisar, acertou, quadro }) => criarGolpe({
  nome, avisar, quadro, ehFisico: true, dura: DURACAO_DO_DE_PERTO, posar: { perto: 1 },
  comecar(chefe) {
    const { efeitos } = chefe.contexto;
    if (acertou(chefe)) tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DO_DE_PERTO);
    efeitos.soco();
    efeitos.tremer(0.25);
  },
});
const estaEmVolta = (chefe) => medirAteOJogador(chefe).distancia < ALCANCE_DE_PERTO;
const estaNoCone = (chefe, abertura, alcance) => {
  const { adiante, deLado } = medirJogador(chefe);
  return hypot(adiante, deLado) < alcance && abs(Math.atan2(deLado, adiante)) < abertura + 0.12;
};

// ---------- Baiacu-ancião (Tropical) ----------

// Quica três vezes; cada queda solta um anel de espinhos, com o vão em outro lugar
const cairDoQuique = (chefe, vez) => {
  const { dados, contexto: { projeteis, efeitos } } = chefe;
  efeitos.ondaNoChao(chefe.x, 0.05, chefe.z);
  efeitos.poeira(chefe.x, 0.2, chefe.z, 1.4);
  efeitos.terremoto();
  efeitos.tremer(0.25);
  const { distancia, angulo } = medirAteOJogador(chefe);
  if (distancia < QUIQUE.raioDaQueda) tentarAcertarJogador(chefe, chefe.x, chefe.z, QUIQUE.forca);
  const vao = angulo + dados.lado * (vez % 2 ? -1 : 1) * QUIQUE.vao;
  for (let i = 0; i < QUIQUE.espinhos; i++) {
    const daqui = QUIQUE.meioVao + (i / (QUIQUE.espinhos - 1)) * (VOLTA - QUIQUE.meioVao * 2);
    projeteis.soltar('espinho', chefe.x + sin(vao + daqui), chefe.z + cos(vao + daqui), vao + daqui, QUIQUE.velocidade);
  }
};
export const QUIQUE_DO_BAIACU = criarGolpe({
  nome: 'quique', dura: QUIQUE.vezes * QUIQUE.dura + 0.5, posar: { perto: 0.15 },
  quadro(chefe, tempo, segundos) {
    const { dados } = chefe;
    const vez = floor(tempo / QUIQUE.dura);
    if (vez > 0 && vez <= QUIQUE.vezes && chegouAHora(dados, 'caiu' + vez, tempo)) cairDoQuique(chefe, vez);
    if (vez >= QUIQUE.vezes) {
      chefe.poseAlvo.aviso = 0.5; // amassado da queda
      return;
    }
    if (chegouAHora(dados, 'pulou' + vez, tempo)) {
      const { distancia, direcaoX, direcaoZ } = medirAteOJogador(chefe);
      Object.assign(dados, { direcaoX, direcaoZ, passo: min(QUIQUE.passo, max(0.3, distancia - 1.2)) / QUIQUE.dura });
    }
    const fracao = (tempo % QUIQUE.dura) / QUIQUE.dura;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    andarComChefe(chefe, dados.direcaoX, dados.direcaoZ, dados.passo * segundos);
    chefe.y += 4 * fracao * (1 - fracao) * QUIQUE.altura;
    chefe.extras.desenho.disco(chefe.x, chefe.z, 0.9 + 0.5 * fracao, VERMELHO); // onde ele vai cair
  },
});

// Sopra cinco bolhas lentas; cada uma estoura em quatro tiros, em cruz
export const BOLHAS_EM_CRUZ = criarGolpe({
  nome: 'bolhasEmCruz', dura: ONDE_AS_BOLHAS_CAEM.at(-1)[2] + BOLHAS.estoura + 0.6,
  comecar(chefe) {
    chefe.dados.bolhas = ONDE_AS_BOLHAS_CAEM.map(() => ({ x: 0, z: 0, estourou: false }));
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto } = chefe;
    const { centroDaIlha, posicaoDoJogador, projeteis, efeitos } = contexto;
    const giro = Math.atan2(dados.frenteX, dados.frenteZ);
    chefe.poseAlvo.bafo = tempo % 0.28 < 0.14 && tempo < 1.3 ? 1 : 0;
    ONDE_AS_BOLHAS_CAEM.forEach(([adiante, deLado, quando], i) => {
      const bolha = dados.bolhas[i];
      const idade = tempo - quando;
      if (idade < 0 || bolha.estourou) return;
      if (chegouAHora(dados, 'bolha' + i, idade)) {
        // Perto de onde o jogador está agora, sem sair da ilha
        const x = posicaoDoJogador.x + dados.frenteX * adiante + dados.frenteZ * deLado * dados.lado - centroDaIlha.x;
        const z = posicaoDoJogador.z + dados.frenteZ * adiante - dados.frenteX * deLado * dados.lado - centroDaIlha.z;
        const cabe = min(1, BOLHAS.longeDoMeio / (hypot(x, z) || 1));
        bolha.x = centroDaIlha.x + x * cabe;
        bolha.z = centroDaIlha.z + z * cabe;
        efeitos.cuspe();
      }
      if (idade >= BOLHAS.estoura || dados.estourouTudo) {
        bolha.estourou = true;
        if (dados.estourouTudo) return;
        projeteis.soltarRoda('bolhaDoBaiacu', bolha.x, bolha.z, 4, BOLHAS.velocidade, giro, 0.2);
        efeitos.poeira(bolha.x, 0.5, bolha.z, 0.6);
        efeitos.projeteis();
        return;
      }
      desenharAlvo(desenho, bolha.x, bolha.z, 0.5, idade / BOLHAS.estoura);
      // A cruz por onde os quatro tiros vão sair
      for (let braco = 0; braco < 4; braco++) {
        const angulo = giro + (braco * PI) / 2;
        desenho.linha(bolha.x + sin(angulo) * 0.6, bolha.z + cos(angulo) * 0.6, bolha.x + sin(angulo) * 1.7, bolha.z + cos(angulo) * 1.7, 0.09, VERMELHO);
      }
      const voa = limitar(idade / BOLHAS.voo);
      const { x, z } = acharLugar(chefe, 1.1, 0);
      desenho.bolha(misturar(x, bolha.x, voa), misturar(1, 0.75, voa) + 0.7 * sin(voa * PI), misturar(z, bolha.z, voa), BOLHAS.raio * min(1, 0.4 + idade * 2), 0.09 * sin(tempo * 18 + i) * voa);
    });
  },
});

export const INFLADA = criarGolpeDePerto({
  nome: 'inflada', acertou: estaEmVolta,
  avisar: ({ x, z, extras: { desenho } }, fracao) => desenharAlvo(desenho, x, z, ALCANCE_DE_PERTO, fracao),
  quadro: ({ x, z, extras: { desenho } }, tempo) => desenharOnda(desenho, x, z, tempo, CORES.baiacu[1]),
});

// ---------- Caranguejo-chaminé (Vulcânica) ----------

// O chão vira um tabuleiro: metade dos blocos pega fogo, depois a outra metade
export const XADREZ_DE_FOGO = criarGolpe({
  nome: 'xadrez', dura: XADREZ.trocaEm + XADREZ.aviso + XADREZ.fogo + 0.1,
  comecar(chefe) {
    const { centroDaIlha, posicaoDoJogador } = chefe.contexto;
    chefe.dados.coluna = acharBloco(posicaoDoJogador.x - centroDaIlha.x);
    chefe.dados.linha = acharBloco(posicaoDoJogador.z - centroDaIlha.z);
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { centroDaIlha, posicaoDoJogador, efeitos } } = chefe;
    for (const vez of [0, 1]) if (chegouAHora(dados, 'fogo' + vez, tempo, vez * XADREZ.trocaEm + XADREZ.aviso)) efeitos.terremoto();
    for (let deLado = -XADREZ.colunas; deLado <= XADREZ.colunas; deLado++) {
      for (let adiante = -XADREZ.linhas; adiante <= XADREZ.linhas; adiante++) {
        const idade = tempo - (abs(deLado + adiante) % 2) * XADREZ.trocaEm; // o bloco do jogador é da primeira metade
        if (idade < 0 || idade > XADREZ.aviso + XADREZ.fogo) continue;
        const x = centroDaIlha.x + (dados.coluna + deLado) * TAMANHO_DO_BLOCO;
        const z = centroDaIlha.z + (dados.linha + adiante) * TAMANHO_DO_BLOCO;
        if (!temChao(x, z)) continue;
        if (idade < XADREZ.aviso) {
          desenho.quadrado(x, z, 1.84 * min(1, idade * 5), idade % 0.24 < 0.12 ? CORES.fornalha[0] : CORES.fornalha[1]);
          continue;
        }
        desenho.quadrado(x, z, 1.84, CORES.fornalha[0]);
        desenharMoita(desenho, 'chama', x, z, idade - XADREZ.aviso, XADREZ.fogo, XADREZ.altura, CORES.fornalha, 0.55);
        if (max(abs(posicaoDoJogador.x - x), abs(posicaoDoJogador.z - z)) < TAMANHO_DO_BLOCO / 2) ferir(chefe, x, z, XADREZ.altura);
      }
    }
  },
});

// A cor cai do alto em colunas que andam atrás dele: uma em cada duas cai aonde ele está indo
export const COLUNAS_DE_COR = criarGolpe({
  nome: 'colunasDeCor', dura: COLUNAS.quantas * COLUNAS.intervalo + COLUNAS.some,
  comecar(chefe) {
    const { x, z } = chefe.contexto.posicaoDoJogador;
    Object.assign(chefe.dados, { colunas: [], ultimoX: x, ultimoZ: z });
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { posicaoDoJogador, efeitos } } = chefe;
    const { colunas } = dados;
    while (colunas.length < COLUNAS.quantas && tempo >= colunas.length * COLUNAS.intervalo) {
      const adianta = (colunas.length % 2) * COLUNAS.adianta / COLUNAS.intervalo;
      const x = posicaoDoJogador.x + (posicaoDoJogador.x - dados.ultimoX) * adianta;
      const z = posicaoDoJogador.z + (posicaoDoJogador.z - dados.ultimoZ) * adianta;
      dados.ultimoX = posicaoDoJogador.x;
      dados.ultimoZ = posicaoDoJogador.z;
      colunas.push({ x, z, saiuEm: tempo, bateu: false });
    }
    for (const coluna of colunas) {
      const idade = tempo - coluna.saiuEm;
      const { x, z } = coluna;
      if (idade > COLUNAS.some) continue;
      if (idade < COLUNAS.aviso) {
        desenharAlvo(desenho, x, z, COLUNAS.raio, idade / COLUNAS.aviso, CORES.fornalha[0]);
        const falta = COLUNAS.altura * min(1, (COLUNAS.aviso - idade) / 0.12);
        if (idade > COLUNAS.aviso - 0.12) desenho.luz(x, falta, z, x, COLUNAS.altura, z, COLUNAS.raio * 0.6, ...CORES.fornalha);
        continue;
      }
      if (!coluna.bateu) {
        coluna.bateu = true;
        efeitos.poeira(x, 0.2, z, 0.8);
        efeitos.projeteis();
        efeitos.tremer(0.08);
      }
      desenho.luz(x, 0, z, x, COLUNAS.altura, z, COLUNAS.raio * 0.9 * min(1, 0.6 + (idade - COLUNAS.aviso) * 8, (COLUNAS.some - idade) * 7), ...CORES.fornalha);
      desenho.anel(x, z, COLUNAS.raio + (idade - COLUNAS.aviso) * 1.6, BRANCO);
      if (idade < COLUNAS.some - 0.1 && medirAteEle(chefe, x, z) < COLUNAS.raio + 0.15) ferir(chefe, x, z, Infinity);
    }
  },
});

export const PORTINHOLA_DE_FOGO = criarGolpeDePerto({
  nome: 'portinhola',
  acertou: (chefe) => estaNoCone(chefe, PORTINHOLA.abertura, PORTINHOLA.alcance),
  avisar: (chefe, fracao) => desenharCone(chefe, PORTINHOLA.abertura, PORTINHOLA.alcance, fracao, CORES.fornalha[0]),
  quadro(chefe, tempo) {
    if (tempo > 0.55) return;
    for (let i = 0; i < 20; i++) {
      const longe = 0.9 + ((i * 0.31 + tempo * 9) % (PORTINHOLA.alcance - 0.9));
      const angulo = (((i * 7) % 5) - 2) * (PORTINHOLA.abertura / 2.4);
      const { x, z } = acharLugar(chefe, cos(angulo) * longe, sin(angulo) * longe);
      chefe.extras.desenho.tiro(x, 0.95, z, 0.12 + longe * 0.08, ...CORES.fornalha);
    }
  },
});

// ---------- Morsa-cega (Gelo) ----------

// Três muros de gelo avançam, e o buraco de cada um escorrega de lado
const medirVaoDoMuro = (qual, idade, lado) => lado * (LADO_DO_VAO[qual] + 0.55 * sin(idade * 2 + qual * 2));
export const MUROS_DE_GELO = criarGolpe({
  nome: 'muros', dura: (MUROS.quantos - 1) * MUROS.intervalo + MUROS.distancia / MUROS.velocidade,
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { efeitos } } = chefe;
    chefe.poseAlvo.soprando = tempo < MUROS.quantos * MUROS.intervalo ? 1 : 0;
    const { adiante, deLado } = medirJogador(chefe);
    for (let qual = 0; qual < MUROS.quantos; qual++) {
      const idade = tempo - qual * MUROS.intervalo;
      if (idade < 0) continue;
      if (chegouAHora(dados, 'muro' + qual, idade)) {
        efeitos.espinhos();
        efeitos.tremer(0.14);
      }
      const longe = 1.6 + idade * MUROS.velocidade;
      const vao = medirVaoDoMuro(qual, idade, dados.lado);
      for (let i = -12; i <= 12; i++) {
        const lugarNoMuro = (i / 12) * MUROS.meiaLargura;
        if (abs(lugarNoMuro - vao) < MUROS.meioVao) continue;
        const { x, z } = acharLugar(chefe, longe + 0.1 * sin(i * 5), lugarNoMuro);
        if (!temChao(x, z)) continue;
        desenho.cristal(x, z, MUROS.altura * (0.85 + 0.2 * sin(i * 2.7 + qual)) * min(1, idade * 5), 1.35, i, CORES.morsa[abs(i) % 2]);
      }
      const estaNoMuro = abs(adiante - longe) < MUROS.meiaGrossura && abs(deLado) < MUROS.meiaLargura + 0.2 && abs(deLado - vao) > MUROS.meioVao - 0.1;
      if (idade > 0.15 && estaNoMuro) {
        const { x, z } = acharLugar(chefe, longe - 1, deLado);
        ferir(chefe, x, z, 1);
      }
    }
  },
});

// Pontas de gelo caem em volta dele, uma a uma, fechando o círculo; no fim, o meio salta
export const CERCA_DE_GELO = criarGolpe({
  nome: 'cercaDeGelo', dura: CERCA.fim,
  comecar(chefe) {
    const { x, z } = chefe.contexto.posicaoDoJogador;
    Object.assign(chefe.dados, { meioX: x, meioZ: z });
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { efeitos } } = chefe;
    const { meioX, meioZ, lado } = dados;
    // A última abertura fica do lado do chefe
    const primeiro = Math.atan2(-dados.frenteX, -dados.frenteZ) + lado * 0.45;
    for (let i = 0; i < CERCA.pontas; i++) {
      const idade = tempo - i * CERCA.intervalo;
      if (idade < 0) break;
      const angulo = primeiro + lado * (i / CERCA.pontas) * (VOLTA - 0.2);
      const x = meioX + sin(angulo) * CERCA.raio;
      const z = meioZ + cos(angulo) * CERCA.raio;
      if (!temChao(x, z)) continue;
      if (idade < CERCA.aviso) {
        desenharAlvo(desenho, x, z, CERCA.raioDaPonta, idade / CERCA.aviso);
        const altura = 6 * (1 - idade / CERCA.aviso);
        desenho.luz(x, altura, z, x, altura + 1, z, 0.14, ...CORES.morsa);
        continue;
      }
      if (chegouAHora(dados, 'ponta' + i, idade, CERCA.aviso) && i % 3 === 0) efeitos.espinhos();
      desenharMoita(desenho, 'cristal', x, z, idade - CERCA.aviso, CERCA.fim - 0.1 - i * CERCA.intervalo - CERCA.aviso, 1.3, CORES.morsa);
      if (medirAteEle(chefe, x, z) < CERCA.raioDaPonta) ferir(chefe, x, z, 1.1);
    }
    if (tempo < CERCA.meioAvisa) return;
    if (tempo < CERCA.meioSai) {
      desenharAlvo(desenho, meioX, meioZ, CERCA.raioDoMeio, (tempo - CERCA.meioAvisa) / (CERCA.meioSai - CERCA.meioAvisa));
      return;
    }
    if (chegouAHora(dados, 'meio', tempo)) {
      efeitos.terremoto();
      efeitos.tremer(0.25);
    }
    const [forte, clara] = CORES.morsa;
    desenharMoita(desenho, 'cristal', meioX, meioZ, tempo - CERCA.meioSai, CERCA.fim - CERCA.meioSai, 2.4, [clara, forte], 0.5);
    if (medirAteEle(chefe, meioX, meioZ) < CERCA.raioDoMeio - 0.15) ferir(chefe, meioX, meioZ, 1.6);
  },
});

const ALCANCE_DAS_PRESAS = PRESAS.primeira + PRESAS.fileiras * PRESAS.passo;
export const PRESAS_NO_CHAO = criarGolpeDePerto({
  nome: 'presasNoChao',
  acertou: (chefe) => estaNoCone(chefe, PRESAS.abertura, ALCANCE_DAS_PRESAS),
  avisar: (chefe, fracao) => desenharCone(chefe, PRESAS.abertura, ALCANCE_DAS_PRESAS, fracao, VERMELHO),
  quadro(chefe, tempo) {
    chefe.poseAlvo.aviso = 0.6; // os braços ajudam a cravar
    for (let fileira = 0; fileira < PRESAS.fileiras; fileira++) {
      for (const lado of [-1, 0, 1]) {
        const longe = PRESAS.primeira + fileira * PRESAS.passo;
        const { x, z } = acharLugar(chefe, cos(lado * 0.36) * longe, sin(lado * 0.36) * longe);
        if (tempo > fileira * 0.04) desenharMoita(chefe.extras.desenho, 'cristal', x, z, tempo - fileira * 0.04, DURACAO_DO_DE_PERTO - fileira * 0.04, 1.1, CORES.morsa);
      }
    }
  },
});

// ---------- Lula-sombrinha (Abismo) ----------

// Cinco braços de tiros se abrem, balançam e voltam para ela
export const VAI_E_VOLTA_DA_LULA = criarGolpe({
  nome: 'vaiEVolta', dura: VAI_E_VOLTA.dura,
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { posicaoDoJogador, efeitos } } = chefe;
    if (dados.estourouTudo) return;
    if (chegouAHora(dados, 'som', tempo)) efeitos.projeteis();
    const abre = sin((tempo / VAI_E_VOLTA.dura) * PI);
    const giro = Math.atan2(dados.frenteX, dados.frenteZ) + dados.lado * VAI_E_VOLTA.balanco * sin(tempo * VAI_E_VOLTA.ritmo);
    chefe.poseAlvo.bafo = abre;
    for (let braco = 0; braco < VAI_E_VOLTA.bracos; braco++) {
      for (let i = 1; i <= VAI_E_VOLTA.tiros; i++) {
        const longe = 1 + (VAI_E_VOLTA.abre * abre * i) / VAI_E_VOLTA.tiros;
        const angulo = giro + ((braco + 0.5) * VOLTA) / VAI_E_VOLTA.bracos + 0.05 * sin(i * 0.6 - tempo * 5);
        const x = dados.deX + sin(angulo) * longe;
        const z = dados.deZ + cos(angulo) * longe;
        if (!temChao(x, z)) continue;
        const raio = 0.13 + 0.09 * abre;
        if (i % 2) desenho.tiro(x, ALTURA_DO_VOO, z, raio, LODO, CORES.sombrinha[1]);
        else desenho.tiro(x, ALTURA_DO_VOO, z, raio, ...CORES.sombrinha);
        if (hypot(posicaoDoJogador.x - x, posicaoDoJogador.z - z) < VAI_E_VOLTA.raioDoAcerto) ferir(chefe, x, z, 0.75);
      }
    }
  },
});

// Tudo escurece; quatro olhos abrem em volta e atiram em linha, um depois do outro
export const OLHOS_NO_ESCURO = criarGolpe({
  nome: 'olhosNoEscuro', dura: OLHOS.nascem.at(-1) + OLHOS.fim + 0.5, posar: { aviso: 0.4 },
  avisar() {
    pedirEscuridao(1);
    pedirApagao(FORCA_DO_APAGAO);
  },
  comecar(chefe) {
    chefe.dados.olhos = OLHOS.nascem.map(() => ({ x: 0, z: 0, paraX: 0, paraZ: 0 }));
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { posicaoDoJogador, efeitos } } = chefe;
    pedirEscuridao(1);
    pedirApagao(FORCA_DO_APAGAO);
    OLHOS.nascem.forEach((quando, i) => {
      const idade = tempo - quando;
      if (idade < 0 || idade > OLHOS.fim + 0.4) return;
      const olho = dados.olhos[i];
      if (chegouAHora(dados, 'olho' + i, idade)) {
        const [adiante, deLado] = ONDE_OS_OLHOS_ABREM[i];
        olho.x = posicaoDoJogador.x + dados.frenteX * adiante + dados.frenteZ * deLado * dados.lado;
        olho.z = posicaoDoJogador.z + dados.frenteZ * adiante - dados.frenteX * deLado * dados.lado;
        const longe = hypot(adiante, deLado);
        olho.paraX = (posicaoDoJogador.x - olho.x) / longe;
        olho.paraZ = (posicaoDoJogador.z - olho.z) / longe;
        efeitos.ronco();
      }
      const { x, z, paraX, paraZ } = olho;
      const abre = min(1, idade * 5) * limitar((OLHOS.fim + 0.4 - idade) * 5);
      desenho.bola(x, 0.9, z, 0.46 * abre, CORES.sombrinha[0]);
      desenho.bola(x + paraX * 0.27, 0.95, z + paraZ * 0.27, 0.25 * abre, 0x2a1428);
      pedirLuz(x, z, 1.6 * abre, 0.8);
      const [ateX, ateZ] = [x + paraX * OLHOS.alcance, z + paraZ * OLHOS.alcance];
      if (idade < OLHOS.mira) {
        desenho.linha(x, z, ateX, ateZ, 0.08 + 0.1 * (idade / OLHOS.mira), idade % 0.2 < 0.1 ? CORES.sombrinha[0] : VERMELHO);
        return;
      }
      if (idade > OLHOS.fim) return;
      if (chegouAHora(dados, 'raio' + i, idade, OLHOS.mira)) {
        efeitos.projeteis();
        efeitos.tremer(0.12);
      }
      desenho.luz(x, 0.85, z, ateX, 0.6, ateZ, 0.26 * min(1, (OLHOS.fim - idade) * 6), CORES.sombrinha[0], BRANCO);
      const [doOlhoX, doOlhoZ] = [posicaoDoJogador.x - x, posicaoDoJogador.z - z];
      const naLinha = doOlhoX * paraX + doOlhoZ * paraZ;
      if (naLinha > 0 && naLinha < OLHOS.alcance && abs(doOlhoX * paraZ - doOlhoZ * paraX) < OLHOS.raioDoAcerto) ferir(chefe, x, z, 1.1);
    });
  },
});

export const CAPA_FECHADA = criarGolpeDePerto({
  nome: 'capaFechada', acertou: estaEmVolta,
  avisar: ({ x, z, extras: { desenho } }, fracao) => desenharAlvo(desenho, x, z, ALCANCE_DE_PERTO, fracao),
  quadro({ x, z, extras: { desenho } }, tempo) {
    desenharOnda(desenho, x, z, tempo, CORES.sombrinha[0]);
    if (tempo > 0.55) return;
    for (let i = 0; i < 24; i++) {
      const angulo = (floor(i / 3) / 8) * VOLTA + tempo * 7 - (i % 3) * 0.16;
      const longe = 1.7 + tempo * 2;
      desenho.bola(x + sin(angulo) * longe, 0.6, z + cos(angulo) * longe, 0.17 - (i % 3) * 0.04, 0xb4dc8c);
    }
  },
});

// ---------- Martelo-âncora (Navio) ----------

// Gira a âncora num arco longe, depois num arco perto, e longe de novo
export const CORRENTE_DA_ANCORA = criarGolpe({
  nome: 'corrente', dura: CORRENTE.dura * 3,
  comecar(chefe) {
    chefe.dados.longe = min(CORRENTE.maximo, max(CORRENTE.minimo, medirAteOJogador(chefe).distancia));
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, partes, contexto: { efeitos } } = chefe;
    const vez = min(2, floor(tempo / CORRENTE.dura));
    const idade = tempo - vez * CORRENTE.dura;
    const raio = dados.longe - (vez === 1 ? CORRENTE.maisPerto : 0);
    const lado = dados.lado * (vez % 2 ? -1 : 1);
    const acharNoArco = (fracao) => {
      const angulo = lado * CORRENTE.meiaAbertura * (1 - 2 * fracao);
      return acharLugar(chefe, cos(angulo) * raio, sin(angulo) * raio);
    };
    for (let i = 0; i < 14; i++) {
      const { x, z } = acharNoArco(i / 14);
      const fim = acharNoArco((i + 0.6) / 14);
      desenho.linha(x, z, fim.x, fim.z, 0.16, VERMELHO);
    }
    const girando = (idade - CORRENTE.aviso) / CORRENTE.giro;
    const { x, z } = acharNoArco(limitar(girando));
    // A âncora de verdade vai até lá (minichefes.js, posar), presa por uma corrente
    partes.ancoraNoMundo.set(x, 1.05, z);
    partes.ancoraEstaLonge = true;
    for (let i = 1; i <= 14; i++) {
      const fracao = i / 14;
      desenho.bola(misturar(dados.deX + dados.frenteX, x, fracao), 1.7 - 0.7 * fracao ** 2, misturar(dados.deZ + dados.frenteZ, z, fracao), 0.12, i % 2 ? 0x4a4460 : CORES.martelo[1]);
    }
    if (girando < 0 || girando > 1) return;
    if (chegouAHora(dados, 'girou' + vez, girando)) efeitos.soco();
    if (medirAteEle(chefe, x, z) < CORRENTE.raioDoAcerto) ferir(chefe, x, z, 1.2);
  },
});

// Solta barris que rolam e quicam nas duas beiradas marcadas, cruzando o convés
export const BARRIS_QUE_ROLAM = criarGolpe({
  nome: 'barris', dura: (BARRIS.quantos - 1) * BARRIS.intervalo + 2.2,
  avisar({ x, z, angulo, extras: { desenho } }, fracao) {
    for (const lado of [-1, 1]) {
      const [deX, deZ] = [x + cos(angulo) * lado * BARRIS.meiaLargura, z - sin(angulo) * lado * BARRIS.meiaLargura];
      desenho.linha(deX, deZ, deX + sin(angulo) * BARRIS.distancia * fracao, deZ + cos(angulo) * BARRIS.distancia * fracao, 0.14, CORES.martelo[1]);
    }
  },
  quadro(chefe, tempo) {
    const { dados, extras: { desenho }, contexto: { efeitos } } = chefe;
    chefe.poseAlvo.soprando = tempo < BARRIS.quantos * BARRIS.intervalo ? 1 : 0;
    for (const lado of [-1, 1]) {
      const { x, z } = acharLugar(chefe, 0, lado * BARRIS.meiaLargura);
      desenho.linha(x, z, x + dados.frenteX * BARRIS.distancia, z + dados.frenteZ * BARRIS.distancia, 0.14, CORES.martelo[1]);
    }
    for (let i = 0; i < BARRIS.quantos; i++) {
      const idade = tempo - i * BARRIS.intervalo;
      if (idade < 0) break;
      if (chegouAHora(dados, 'barril' + i, idade)) efeitos.poeira(dados.deX + dados.frenteX * 1.4, 0.3, dados.deZ + dados.frenteZ * 1.4, 0.6);
      const adiante = 1.3 + idade * BARRIS.velocidade;
      // Vai e vem entre as beiradas, como uma bola numa mesa
      const [largura, ciclo] = [BARRIS.meiaLargura * 2, BARRIS.meiaLargura * 4];
      const andou = (0.4 + (i % 3) * BARRIS.desencontro + idade * BARRIS.deLado + BARRIS.meiaLargura) % ciclo; // cada um cruza o meio noutro ponto
      const paraOLado = (i % 2 ? -1 : 1) * dados.lado;
      const deLado = paraOLado * (andou < largura ? andou - BARRIS.meiaLargura : BARRIS.meiaLargura * 3 - andou);
      const vaiPara = paraOLado * (andou < largura ? 1 : -1) * BARRIS.deLado;
      const { x, z } = acharLugar(chefe, adiante, deLado);
      if (!temChao(x, z)) continue; // caiu no mar
      const direcao = Math.atan2(dados.frenteX, dados.frenteZ) + Math.atan2(vaiPara, BARRIS.velocidade);
      desenho.barril(x, 0.58, z, idade * 8, PI / 2, 1, direcao);
      if (medirAteEle(chefe, x, z) < BARRIS.raioDoAcerto) ferir(chefe, x, z, 1.1);
    }
  },
});

export const CABECADA_DO_MARTELO = criarGolpeDePerto({
  nome: 'cabecada',
  acertou(chefe) {
    const { adiante, deLado } = medirJogador(chefe);
    return abs(adiante - CABECADA.adiante) < CABECADA.raio && abs(deLado) < CABECADA.meiaLargura + 0.3;
  },
  avisar({ x, z, angulo, extras: { desenho } }, fracao) {
    const ate = (CABECADA.adiante + CABECADA.raio) * fracao;
    desenho.faixa(x, z, x + sin(angulo) * ate, z + cos(angulo) * ate, CABECADA.meiaLargura, VERMELHO);
  },
  quadro(chefe, tempo) {
    const { x, z } = acharLugar(chefe, CABECADA.adiante, 0);
    desenharOnda(chefe.extras.desenho, x, z, tempo, CORES.martelo[0], 5);
  },
});

// Um bicho jogado estoura os tiros da tela (estouroDosTiros.js): os braços da lula e as bolhas do baiacu também
export function estourarTirosDoMinichefe({ estado, dados, x, z }, estouro) {
  if ((estado !== VAI_E_VOLTA_DA_LULA && estado !== BOLHAS_EM_CRUZ) || !dados.saiu || dados.estourouTudo) return;
  dados.estourouTudo = true;
  for (let i = 0; i < 10; i++) {
    const longe = sortearEntre(1.5, 5);
    estouro.estourar(x + sin(i * 0.63) * longe, ALTURA_DO_VOO, z + cos(i * 0.63) * longe, estado === BOLHAS_EM_CRUZ ? CORES.baiacu[0] : CORES.sombrinha[0]);
  }
}
