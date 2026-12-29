// O molde dos golpes desenhados no tempo (versão 1.2.12; nasceu com os minichefes, na 1.2.10). Quem usa: golpesDosMinichefes.js,
// golpesDaTamarutaca.js, golpesDaMoreia.js, golpesDaFoca.js e golpesDoTamboril.js. Quem desenha é efeitosDosMinichefes.js (chefe.extras.desenho).
// Cada golpe é uma conta do tempo: 1 s de aviso, o desenho, e 2 s parado. O chefe para e olha para o jogador no aviso;
// quando o golpe sai, a FRENTE fica travada, e os lugares são contados dela (adiante e deLado, em metros).
// O golpe de perto joga longe (dano de golpe de chefe). Os outros são tiros (projeteis.js) ou marcas que machucam como um tiro.
import { mudarDeEstadoDoChefe, criarEstadoRecuperando, medirAteOJogador, virarChefePara, tentarAcertarJogador } from './chefes.js';
import { obterIlhaDeBlocosEm } from './terreno.js';

// ===== Valores para ajustar testando =====
const AVISO = 1; // segundos
export const VELOCIDADE_DE_VIRAR = 5; // radianos por segundo, no aviso
const TRAVA_A_MIRA = 0.2; // segundos antes de o golpe sair
const DESCANSO_DO_DANO = 0.8; // segundos: a mesma marca fere no máximo uma vez nesse tempo
export const DURACAO_DO_DE_PERTO = 0.7;
const FORCA_DO_DE_PERTO = 0.75; // de 0 a 1: o quanto o jogador voa
export const ALCANCE_DE_PERTO = 2.7; // metros, do meio do chefe
// ========================================

export const VERMELHO = 0xf0503c, BRANCO = 0xffffff;
const { min, max, sin, cos, abs, PI, floor, hypot } = Math;
export const VOLTA = PI * 2;
export const limitar = (valor) => min(1, max(0, valor));
export const misturar = (de, ate, quanto) => de + (ate - de) * quanto;

const lugar = { x: 0, z: 0 }; // reaproveitado: use na hora
export function acharLugar({ dados: { deX, deZ, frenteX, frenteZ } }, adiante, deLado) {
  lugar.x = deX + frenteX * adiante + frenteZ * deLado;
  lugar.z = deZ + frenteZ * adiante - frenteX * deLado;
  return lugar;
}
// Onde o jogador está, contado da frente do golpe
const doJogador = { adiante: 0, deLado: 0 };
export function medirJogador({ dados: { deX, deZ, frenteX, frenteZ }, contexto: { posicaoDoJogador: { x, z } } }) {
  doJogador.adiante = (x - deX) * frenteX + (z - deZ) * frenteZ;
  doJogador.deLado = (x - deX) * frenteZ - (z - deZ) * frenteX;
  return doJogador;
}
export const medirAteEle = ({ contexto: { posicaoDoJogador } }, x, z) => hypot(posicaoDoJogador.x - x, posicaoDoJogador.z - z);
export const temChao = (x, z) => Boolean(obterIlhaDeBlocosEm(x, z));
// Marca que machuca como um tiro. altura: com os pés acima disto, ele passa por cima
export function ferir(chefe, x, z, altura) {
  const { dados, contexto, tempoNoEstado } = chefe;
  if (tempoNoEstado < dados.podeFerirEm || contexto.lerAlturaParaApanhar() > altura) return;
  if (contexto.ferirDeLeve(x, z)) dados.podeFerirEm = tempoNoEstado + DESCANSO_DO_DANO;
}
// Uma vez só, quando a hora chega
export function chegouAHora(dados, chave, tempo, quando = 0) {
  if (tempo < quando || dados[chave]) return false;
  dados[chave] = true;
  return true;
}
// Três pontas juntas (cristal ou chama), que saltam do chão e voltam. tempo: desde que saíram
export function desenharMoita(desenho, forma, x, z, tempo, dura, altura, [cor, clara], espalha = 0.2) {
  const quanto = altura * min(1, tempo * 9, max(0, dura - tempo) * 8);
  if (quanto < 0.02) return;
  const grossura = 0.7 + espalha * 0.4;
  desenho[forma](x - espalha, z + espalha * 0.3, quanto, grossura, 0.4, cor);
  desenho[forma](x + espalha, z - espalha * 0.6, quanto * 0.8, grossura, 1.9, clara);
  desenho[forma](x + espalha * 0.2, z + espalha, quanto * 0.62, grossura, 3.2, cor);
}
// O alvo no chão: o disco cresce até a beira
export function desenharAlvo(desenho, x, z, raio, fracao, cor = VERMELHO) {
  desenho.disco(x, z, raio * min(1, fracao * 0.8 + 0.2), cor);
  desenho.anel(x, z, raio, cor);
}
// Um pedaço de roda na frente dele, marcado no chão. fracao: do aviso
export function desenharCone({ x, z, angulo, extras: { desenho } }, abertura, alcance, fracao, cor) {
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
export function desenharOnda(desenho, x, z, tempo, cor, velocidade = 6) {
  if (tempo > 0.6) return;
  desenho.anel(x, z, 0.6 + tempo * velocidade, cor);
  desenho.anel(x, z, 0.5 + tempo * velocidade * 0.85, BRANCO);
}

// 2 s parado; depois, de volta ao começo da luta (ficha.estadoInicialDaLuta), onde ele escolhe o próximo
const ESTADO_RECUPERANDO = criarEstadoRecuperando((chefe) => chefe.ficha.estadoInicialDaLuta, (chefe) => chefe.ficha.posarParado?.(chefe.poseAlvo));

// avisar(chefe, fracao): o que aparece no aviso; quadro(chefe, tempo, segundos): tempo começa quando o golpe sai
// posarAviso e posar: a pose do corpo no aviso e no golpe. dados.acabou = true: termina antes de "dura"
export const criarGolpe = ({ nome, dura, ehFisico = false, posarAviso = { aviso: 1, tremor: 1 }, posar = { soprando: 1 }, comecar, avisar, quadro }) => ({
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
      Object.assign(poseAlvo, posarAviso);
      avisar?.(chefe, 1 + tempo / AVISO);
      return;
    }
    if (chegouAHora(dados, 'saiu', tempo)) {
      Object.assign(dados, { deX: chefe.x, deZ: chefe.z, frenteX: sin(chefe.angulo), frenteZ: cos(chefe.angulo), lado: Math.random() < 0.5 ? -1 : 1 });
      comecar?.(chefe);
    }
    Object.assign(poseAlvo, posar);
    quadro(chefe, tempo, segundos);
    if (tempo >= dura || dados.acabou) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
});
// O de perto: a pancada é na hora em que ele sai. acertou(chefe): o jogador está na marca?
export const criarGolpeDePerto = ({ nome, avisar, acertou, quadro, posarAviso, posar = { perto: 1 } }) => criarGolpe({
  nome, avisar, quadro, posarAviso, posar, ehFisico: true, dura: DURACAO_DO_DE_PERTO,
  comecar(chefe) {
    const { efeitos } = chefe.contexto;
    if (acertou(chefe)) tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DO_DE_PERTO);
    efeitos.soco();
    efeitos.tremer(0.25);
  },
});
export const estaEmVolta = (chefe) => medirAteOJogador(chefe).distancia < ALCANCE_DE_PERTO;
export const estaNoCone = (chefe, abertura, alcance) => {
  const { adiante, deLado } = medirJogador(chefe);
  return hypot(adiante, deLado) < alcance && abs(Math.atan2(deLado, adiante)) < abertura + 0.12;
};

// ---------- Os chefes de 3 fases ----------

// O próximo golpe, sem repetir o anterior. Da 2ª fase em diante entram os novos: um deles é o primeiro ataque de cada fase, e
// na 3ª eles saem duas vezes mais
export function sortearGolpe(chefe, deSempre, daFuria) {
  const estreia = chefe.fase > 1 && chefe.faseDoUltimoSorteio !== chefe.fase;
  chefe.faseDoUltimoSorteio = chefe.fase;
  if (estreia) return daFuria[(chefe.fase - 2) % daFuria.length];
  const todos = chefe.fase === 1 ? deSempre : chefe.fase === 2 ? [...deSempre, ...daFuria] : [...deSempre, ...daFuria, ...daFuria];
  const semRepetir = todos.filter((golpe) => golpe !== chefe.ultimoAtaque);
  return semRepetir[floor(Math.random() * semRepetir.length)];
}
