// Música de praia em estilo pagode, em loop (versão 1.0.8, pedido do dono: "musiquinha de praia
// estilo pagode em loop que não enjoa"). Como os efeitos (sons.js), nada de arquivo de som: cada
// nota é tocada na hora pela Web Audio API.
//
// Instrumentos (todos sintetizados):
// - cavaquinho: acordes "raspados" no ritmo do teleco-teco (vários desenhos de batida);
// - violão de 7 (baixo): a nota do acorde no 1º tempo, a quinta no 2º e uma nota de passagem
//   antes da troca de acorde;
// - pandeiro: as 4 semicolcheias de cada tempo (platinelas) e o "tum" do couro;
// - surdo: abafado no 1º tempo e aberto no 2º (a marcação do samba);
// - tantã: batidas quebradas e uma virada no fim de cada parte;
// - tamborim (só na parte B) e um assobio com a melodia (em algumas voltas da parte A).
//
// Para não enjoar: a música tem partes (A, A', B) com acordes diferentes; a cada volta a ordem,
// o desenho da batida do cavaquinho e se o assobio entra são sorteados; no fim de cada parte há
// uma virada, e às vezes um "breque" (a banda para meio tempo). Fica mais baixa que os efeitos.
//
// Como agenda as notas: um relógio (setInterval) acorda a cada 50 ms e marca no Web Audio as notas
// dos próximos 0,25 s, com o horário exato de cada uma (o som não atrasa se o quadro atrasar).
// Desde a versão 1.0.47 cada chefe tem a música dele (musicaDosChefes.js): trocarMusica passa de uma
// para a outra. Cada faixa ganha um volume próprio, então as notas já marcadas da antiga somem com ela.
import { obterAudio } from './sons.js';
import { obterMusicaDoChefe, tocarPassoDoChefe } from './musicaDosChefes.js';

// ===== Valores para ajustar testando =====
const VOLUME_DA_MUSICA = 0.26; // abaixo dos efeitos (o tapa e o dano aparecem por cima)
const BATIDAS_POR_MINUTO = 100;
const INTERVALO_DO_RELOGIO = 50; // milissegundos
const ANTECEDENCIA = 0.25; // segundos de notas marcadas à frente
const TEMPO_PARA_SUMIR = 0.6; // segundos de fade ao parar
const TEMPO_DA_TROCA = 0.5; // segundos para a faixa antiga sumir quando muda
// Balanço do samba: atraso (segundos) de cada semicolcheia dentro do tempo
const BALANCO = [0, 0.012, 0.004, -0.006];
// ========================================

const PASSOS_POR_COMPASSO = 8; // compasso 2/4 em semicolcheias
const DURACAO_DO_PASSO = 60 / BATIDAS_POR_MINUTO / 4;

// Acordes (notas MIDI: 60 = dó central) na região do cavaquinho, e o baixo de cada um
const ACORDES = {
  G: { notas: [67, 71, 74, 79], baixo: 43 },
  G7: { notas: [65, 71, 74, 79], baixo: 43 },
  E7: { notas: [68, 71, 74, 76], baixo: 40 },
  Am: { notas: [64, 69, 72, 76], baixo: 45 },
  D7: { notas: [66, 69, 72, 74], baixo: 38 },
  C: { notas: [64, 67, 72, 76], baixo: 48 },
  Cm: { notas: [63, 67, 72, 75], baixo: 48 },
  Bm: { notas: [66, 71, 74, 78], baixo: 47 },
  A7: { notas: [64, 67, 69, 73], baixo: 45 },
};
// Partes da música: um acorde por compasso
const PARTES = {
  A: ['G', 'G', 'E7', 'E7', 'Am', 'D7', 'G', 'D7'],
  A2: ['G', 'G7', 'C', 'Cm', 'G', 'E7', 'Am', 'D7'],
  B: ['Bm', 'E7', 'Am', 'D7', 'Bm', 'E7', 'A7', 'D7'],
};
// Ordens possíveis de uma volta inteira (sorteada a cada volta)
const ORDENS = [['A', 'A2', 'B', 'A'], ['A', 'B', 'A2', 'A'], ['A2', 'A', 'B', 'A2']];
// Batidas do cavaquinho em 2 compassos (16 semicolcheias): 1 = raspa o acorde
const BATIDAS_DO_CAVAQUINHO = [
  [1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1],
  [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1],
  [1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1],
];
const VOLUMES_DO_PANDEIRO = [0.5, 0.22, 0.32, 0.6];
const BATIDA_DO_TANTA = [0, 0, 0, 1, 0, 0, 1, 1]; // em cada compasso (no fim da parte vira virada)
const BATIDA_DO_TAMBORIM = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1];
// Melodia do assobio na parte A: [passo no compasso, nota MIDI, duração em passos], por compasso
const MELODIA_DA_PARTE_A = [
  [[0, 79, 2], [2, 83, 2], [4, 86, 3], [7, 83, 1]],
  [[0, 79, 4], [6, 81, 1], [7, 83, 1]],
  [[0, 80, 2], [2, 83, 2], [4, 86, 2], [6, 88, 2]],
  [[0, 86, 3], [3, 83, 1], [4, 80, 4]],
  [[0, 81, 2], [2, 84, 2], [4, 88, 3], [7, 86, 1]],
  [[0, 84, 2], [2, 81, 1], [3, 78, 1], [4, 81, 2], [6, 84, 2]],
  [[0, 83, 3], [3, 79, 1], [4, 74, 4]],
  [[4, 78, 1], [5, 81, 1], [6, 84, 1], [7, 86, 1]],
];

const estado = {
  ligada: false,
  relogio: null,
  saida: null, // volume da música (um GainNode ligado na saída geral)
  proximoHorario: 0,
  passo: 0, // semicolcheias desde o começo da parte
  ordem: ORDENS[0],
  indiceDaParte: 0,
  batidaDoCavaquinho: BATIDAS_DO_CAVAQUINHO[0],
  temAssobio: false,
  assobioNaUltimaParteA: false,
  temBreque: false,
  chaveDoChefe: null, // null: o pagodinho
  musicaDoChefe: null,
  faseDoChefe: 1,
};

function converterNotaEmFrequencia(nota) {
  return 440 * Math.pow(2, (nota - 69) / 12);
}

function sortear(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

// Troca de faixa: chave do chefe (a do nome na ficha) ou null para o pagodinho. fase: 1 a 3, mais
// rápida e cheia. Pode ser chamada todo quadro: só age quando muda.
export function trocarMusica(chaveDoChefe, fase = 1) {
  estado.faseDoChefe = fase;
  if (chaveDoChefe === estado.chaveDoChefe || !estado.ligada) return;
  estado.chaveDoChefe = chaveDoChefe;
  estado.musicaDoChefe = obterMusicaDoChefe(chaveDoChefe);
  const audio = obterAudio();
  if (!estado.saida) return; // o som ainda não foi liberado: agendarNotas começa a certa
  const antiga = estado.saida;
  estado.saida = null; // agendarNotas cria outra e recomeça do começo da faixa
  if (!audio) {
    antiga.disconnect();
    return;
  }
  const agora = audio.contexto.currentTime;
  antiga.gain.cancelScheduledValues(agora);
  antiga.gain.setValueAtTime(antiga.gain.value, agora);
  antiga.gain.linearRampToValueAtTime(0.0001, agora + TEMPO_DA_TROCA);
  setTimeout(() => antiga.disconnect(), (TEMPO_DA_TROCA + 0.5) * 1000);
  estado.proximoHorario = agora + TEMPO_DA_TROCA * 0.6;
}

// Liga a música (no começo do jogo e depois de cada desmaio). Se o áudio ainda não foi liberado
// pelo primeiro toque, ela começa sozinha quando for.
export function comecarMusica() {
  estado.ligada = true;
  trocarMusica(null); // sempre recomeça no pagodinho
  if (estado.saida) {
    const audio = obterAudio();
    if (audio) {
      const agora = audio.contexto.currentTime;
      estado.saida.gain.cancelScheduledValues(agora);
      estado.saida.gain.setValueAtTime(Math.max(0.0001, estado.saida.gain.value), agora);
      estado.saida.gain.linearRampToValueAtTime(medirVolumeDaFaixa(), agora + 0.3);
    }
  }
  if (!estado.relogio) estado.relogio = setInterval(agendarNotas, INTERVALO_DO_RELOGIO);
}

// Some devagar (no desmaio, para o som triste aparecer) e para o relógio
export function pararMusica() {
  estado.ligada = false;
  const audio = obterAudio();
  if (audio && estado.saida) {
    const agora = audio.contexto.currentTime;
    estado.saida.gain.cancelScheduledValues(agora);
    estado.saida.gain.setValueAtTime(estado.saida.gain.value, agora);
    estado.saida.gain.linearRampToValueAtTime(0.0001, agora + TEMPO_PARA_SUMIR);
  }
  clearInterval(estado.relogio);
  estado.relogio = null;
}

export function musicaEstaTocando() {
  return estado.ligada && estado.saida !== null;
}

const medirVolumeDaFaixa = () => VOLUME_DA_MUSICA * (estado.musicaDoChefe?.volume ?? 1);

// O relógio: marca as notas que vão tocar nos próximos ANTECEDENCIA segundos
function agendarNotas() {
  if (!estado.ligada) return;
  const audio = obterAudio();
  if (!audio) return;
  const agora = audio.contexto.currentTime;
  if (!estado.saida) {
    estado.saida = audio.contexto.createGain();
    estado.saida.gain.value = medirVolumeDaFaixa();
    estado.saida.connect(audio.saidaGeral);
    comecarVolta();
  }
  // Ficou parada (app em segundo plano, música desligada): recomeça daqui, sem tocar as atrasadas
  if (estado.proximoHorario < agora - 0.1) estado.proximoHorario = agora + 0.05;
  while (estado.proximoHorario < agora + ANTECEDENCIA) {
    if (estado.musicaDoChefe) {
      tocarEAvancarNaDoChefe(audio);
      continue;
    }
    tocarPasso(audio, estado.proximoHorario);
    estado.proximoHorario += DURACAO_DO_PASSO;
    avancarPasso();
  }
}

function tocarEAvancarNaDoChefe(audio) {
  const { ordem, medirPasso } = estado.musicaDoChefe;
  const parte = ordem[estado.indiceDaParte];
  const duracao = medirPasso(estado.faseDoChefe);
  tocarPassoDoChefe(audio, estado.saida, parte[estado.passo], estado.proximoHorario, duracao, estado.faseDoChefe);
  estado.proximoHorario += duracao;
  estado.passo += 1;
  if (estado.passo < parte.length) return;
  estado.passo = 0;
  estado.indiceDaParte = (estado.indiceDaParte + 1) % ordem.length;
}

// Uma volta nova: sorteia a ordem das partes
function comecarVolta() {
  estado.ordem = sortear(ORDENS);
  estado.indiceDaParte = 0;
  comecarParte();
}

// Uma parte nova: sorteia a batida do cavaquinho, o assobio (nunca duas partes A seguidas) e o breque
function comecarParte() {
  estado.passo = 0;
  estado.batidaDoCavaquinho = sortear(BATIDAS_DO_CAVAQUINHO);
  const ehParteA = estado.ordem[estado.indiceDaParte] === 'A';
  estado.temAssobio = ehParteA && !estado.assobioNaUltimaParteA && Math.random() < 0.6;
  if (ehParteA) estado.assobioNaUltimaParteA = estado.temAssobio;
  estado.temBreque = Math.random() < 0.35;
}

function avancarPasso() {
  estado.passo += 1;
  const acordes = PARTES[estado.ordem[estado.indiceDaParte]];
  if (estado.passo < acordes.length * PASSOS_POR_COMPASSO) return;
  estado.indiceDaParte += 1;
  if (estado.indiceDaParte >= estado.ordem.length) comecarVolta();
  else comecarParte();
}

// Toca tudo o que cai nesta semicolcheia, no horário "horario"
function tocarPasso(audio, horario) {
  const nomeDaParte = estado.ordem[estado.indiceDaParte];
  const acordes = PARTES[nomeDaParte];
  const compasso = Math.floor(estado.passo / PASSOS_POR_COMPASSO);
  const passoNoCompasso = estado.passo % PASSOS_POR_COMPASSO;
  const passoNoTempo = passoNoCompasso % 4;
  const ehUltimoCompasso = compasso === acordes.length - 1;
  const acorde = ACORDES[acordes[compasso]];
  const proximoAcorde = ACORDES[acordes[(compasso + 1) % acordes.length]];
  const quando = horario + BALANCO[passoNoTempo];
  // Breque: no fim da parte, a banda para no último meio tempo (só o surdo marca)
  const estaNoBreque = estado.temBreque && ehUltimoCompasso && passoNoCompasso >= 5;

  // Surdo: abafado no 1º tempo, aberto no 2º
  if (passoNoCompasso === 0) tocarSurdo(audio, quando, 0.35, 0.14);
  if (passoNoCompasso === 4) tocarSurdo(audio, quando, 0.75, 0.5);
  if (estaNoBreque) return;

  // Pandeiro: as 4 semicolcheias, mais o "tum" do couro na última de cada tempo
  tocarPlatinela(audio, quando, VOLUMES_DO_PANDEIRO[passoNoTempo] * (0.85 + Math.random() * 0.3));
  if (passoNoTempo === 3) tocarCouroDoPandeiro(audio, quando);

  // Tantã: batida quebrada; no último compasso da parte, virada em todas as semicolcheias do 2º tempo
  const viradaDoTanta = ehUltimoCompasso && passoNoCompasso >= 4;
  if (viradaDoTanta || BATIDA_DO_TANTA[passoNoCompasso]) tocarTanta(audio, quando, viradaDoTanta ? 0.25 + passoNoCompasso * 0.04 : 0.32, passoNoCompasso);

  // Tamborim: só na parte B (muda a cor da música)
  if (nomeDaParte === 'B' && BATIDA_DO_TAMBORIM[estado.passo % 16]) tocarTamborim(audio, quando, estado.passo % 4 === 0 ? 0.22 : 0.13);

  // Baixo: nota do acorde no 1º tempo, quinta no 2º, e uma nota de passagem antes de trocar
  if (passoNoCompasso === 0) tocarBaixo(audio, quando, acorde.baixo, 3.5);
  if (passoNoCompasso === 4) tocarBaixo(audio, quando, acorde.baixo + 7, 2);
  if (passoNoCompasso === 6 && proximoAcorde !== acorde) tocarBaixo(audio, quando, proximoAcorde.baixo - 1, 1.6);

  // Cavaquinho: raspa o acorde quando a batida manda (para baixo nos passos pares, para cima nos ímpares)
  if (estado.batidaDoCavaquinho[estado.passo % 16]) {
    const ehForte = passoNoTempo === 0 || passoNoTempo === 3;
    tocarCavaquinho(audio, quando, acorde.notas, ehForte ? 0.12 : 0.08, estado.passo % 2 === 1);
  }

  // Assobio: a melodia da parte A
  if (estado.temAssobio) {
    for (const [passoDaNota, nota, duracao] of MELODIA_DA_PARTE_A[compasso]) {
      if (passoDaNota === passoNoCompasso) tocarAssobio(audio, quando, nota, duracao * DURACAO_DO_PASSO);
    }
  }
}

// ---------- Instrumentos ----------

function tocarSurdo(audio, horario, volume, duracao) {
  const pele = audio.contexto.createOscillator();
  pele.type = 'sine';
  pele.frequency.setValueAtTime(95, horario);
  pele.frequency.exponentialRampToValueAtTime(52, horario + 0.12);
  pele.connect(audio.criarEnvelope(horario, volume, duracao, 0.004, estado.saida));
  pele.start(horario);
  pele.stop(horario + duracao + 0.02);
}

function tocarPlatinela(audio, horario, volume) {
  const chiado = audio.contexto.createBufferSource();
  chiado.buffer = audio.ruidoBranco;
  chiado.playbackRate.value = 1 + Math.random() * 0.2;
  const filtro = audio.contexto.createBiquadFilter();
  filtro.type = 'highpass';
  filtro.frequency.value = 6500;
  chiado.connect(filtro);
  filtro.connect(audio.criarEnvelope(horario, volume, 0.06, 0.002, estado.saida));
  chiado.start(horario, Math.random() * 0.5);
  chiado.stop(horario + 0.07);
}

function tocarCouroDoPandeiro(audio, horario) {
  const couro = audio.contexto.createOscillator();
  couro.type = 'sine';
  couro.frequency.setValueAtTime(230, horario);
  couro.frequency.exponentialRampToValueAtTime(150, horario + 0.08);
  couro.connect(audio.criarEnvelope(horario, 0.3, 0.12, 0.003, estado.saida));
  couro.start(horario);
  couro.stop(horario + 0.14);
}

function tocarTanta(audio, horario, volume, passoNoCompasso) {
  const tambor = audio.contexto.createOscillator();
  tambor.type = 'triangle';
  const frequencia = 125 + (passoNoCompasso % 3) * 12;
  tambor.frequency.setValueAtTime(frequencia * 1.4, horario);
  tambor.frequency.exponentialRampToValueAtTime(frequencia, horario + 0.05);
  tambor.connect(audio.criarEnvelope(horario, volume, 0.18, 0.003, estado.saida));
  tambor.start(horario);
  tambor.stop(horario + 0.2);
}

function tocarTamborim(audio, horario, volume) {
  const tamborim = audio.contexto.createOscillator();
  tamborim.type = 'square';
  tamborim.frequency.setValueAtTime(1150, horario);
  tamborim.frequency.exponentialRampToValueAtTime(900, horario + 0.03);
  const filtro = audio.contexto.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = 1400;
  filtro.Q.value = 4;
  tamborim.connect(filtro);
  filtro.connect(audio.criarEnvelope(horario, volume, 0.05, 0.001, estado.saida));
  tamborim.start(horario);
  tamborim.stop(horario + 0.06);
}

function tocarBaixo(audio, horario, nota, passos) {
  const duracao = passos * DURACAO_DO_PASSO;
  const corda = audio.contexto.createOscillator();
  corda.type = 'triangle';
  corda.frequency.value = converterNotaEmFrequencia(nota);
  corda.connect(audio.criarEnvelope(horario, 0.42, duracao, 0.008, estado.saida));
  corda.start(horario);
  corda.stop(horario + duracao + 0.02);
}

// Raspada do cavaquinho: as 4 cordas uma logo depois da outra (de cima para baixo ou ao contrário),
// cada uma um "plim" metálico que perde o brilho rápido
function tocarCavaquinho(audio, horario, notas, volume, paraCima) {
  const filtro = audio.contexto.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.setValueAtTime(4200, horario);
  filtro.frequency.exponentialRampToValueAtTime(1100, horario + 0.12);
  filtro.Q.value = 1.5;
  filtro.connect(estado.saida);
  for (let i = 0; i < notas.length; i++) {
    const nota = notas[paraCima ? notas.length - 1 - i : i];
    const inicio = horario + i * 0.011;
    const corda = audio.contexto.createOscillator();
    corda.type = 'sawtooth';
    corda.frequency.value = converterNotaEmFrequencia(nota);
    corda.connect(audio.criarEnvelope(inicio, paraCima ? volume * 0.75 : volume, 0.17, 0.003, filtro));
    corda.start(inicio);
    corda.stop(inicio + 0.19);
  }
}

// Assobio: nota pura com um tremidinho, entrando suave
function tocarAssobio(audio, horario, nota, duracao) {
  const assobio = audio.contexto.createOscillator();
  assobio.type = 'sine';
  const frequencia = converterNotaEmFrequencia(nota);
  assobio.frequency.setValueAtTime(frequencia * 0.97, horario);
  assobio.frequency.linearRampToValueAtTime(frequencia, horario + 0.04);
  const tremido = audio.contexto.createOscillator();
  tremido.frequency.value = 6;
  const forcaDoTremido = audio.contexto.createGain();
  forcaDoTremido.gain.value = frequencia * 0.008;
  tremido.connect(forcaDoTremido);
  forcaDoTremido.connect(assobio.frequency);
  assobio.connect(audio.criarEnvelope(horario, 0.2, Math.max(0.12, duracao * 0.95), 0.03, estado.saida));
  assobio.start(horario);
  assobio.stop(horario + duracao + 0.02);
  tremido.start(horario);
  tremido.stop(horario + duracao + 0.02);
}
