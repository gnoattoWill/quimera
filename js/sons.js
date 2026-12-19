// Efeitos sonoros (versão 1.0.6, decisão do dono). Nenhum arquivo de som: tudo é feito na hora
// com a Web Audio API (o "sintetizador" que já vem no navegador). Fica leve e funciona offline.
// - tocarTapa: o estalo do tapa e dos golpes do jogador.
// - tocarEstrelaAparecendo(n): "plim" da n-ésima estrela; cada estrela nova toca uma nota mais alta.
// - tocarEstrelaSumindo(n): "piu" descendo, quando uma estrela apaga.
// - atualizarMacaco: o macaquinho faz "uh uh ah ah" de vez em quando (10 a 20 s; dançando, mais).
// O navegador só deixa tocar som depois de um toque na tela: o primeiro toque liga o áudio.
const VOLUME_GERAL = 0.55;
const NOTA_DA_PRIMEIRA_ESTRELA = 880; // Hz (lá)
// Semitons acima da primeira nota para cada estrela seguida (arpejo maior subindo)
const SEMITONS_DAS_ESTRELAS = [0, 4, 7, 12, 16, 19, 24, 28, 31];
const ESPERA_MINIMA_DO_MACACO = 10; // segundos
const ESPERA_MAXIMA_DO_MACACO = 20;
const ESPERA_MINIMA_DO_MACACO_DANCANDO = 4;
const ESPERA_MAXIMA_DO_MACACO_DANCANDO = 8;

let contextoDeAudio = null;
let saidaGeral = null;
let ruidoBranco = null; // 1 segundo de chiado, criado uma vez (base do tapa)
let esperaDoMacaco = sortearEntre(3, 6); // o primeiro grito vem logo

function sortearEntre(minimo, maximo) {
  return minimo + Math.random() * (maximo - minimo);
}

// Liga o áudio no primeiro toque (e o retoma se o celular o pausou)
function ligarAudio() {
  if (!contextoDeAudio) {
    const ClasseDoContexto = window.AudioContext || window.webkitAudioContext;
    if (!ClasseDoContexto) return;
    contextoDeAudio = new ClasseDoContexto();
    saidaGeral = contextoDeAudio.createGain();
    saidaGeral.gain.value = VOLUME_GERAL;
    saidaGeral.connect(contextoDeAudio.destination);
    ruidoBranco = contextoDeAudio.createBuffer(1, contextoDeAudio.sampleRate, contextoDeAudio.sampleRate);
    const amostras = ruidoBranco.getChannelData(0);
    for (let i = 0; i < amostras.length; i++) amostras[i] = Math.random() * 2 - 1;
  }
  if (contextoDeAudio.state === 'suspended') contextoDeAudio.resume();
}
window.addEventListener('pointerdown', ligarAudio);
// App em segundo plano: silencia (e volta quando o jogo aparece de novo)
document.addEventListener('visibilitychange', () => {
  if (!contextoDeAudio) return;
  if (document.hidden) contextoDeAudio.suspend();
  else contextoDeAudio.resume();
});

function podeTocar() {
  return contextoDeAudio !== null && contextoDeAudio.state === 'running';
}

// Envelope: sobe rápido até "volume" e cai até quase zero em "duracao" segundos
function criarEnvelope(inicio, volume, duracao, ataque = 0.005) {
  const ganho = contextoDeAudio.createGain();
  ganho.gain.setValueAtTime(0.0001, inicio);
  ganho.gain.exponentialRampToValueAtTime(volume, inicio + ataque);
  ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  ganho.connect(saidaGeral);
  return ganho;
}

// Tapa: estalo de chiado agudo (a mão batendo) mais um "tum" grave curtinho (o corpo)
export function tocarTapa() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const estalo = contextoDeAudio.createBufferSource();
  estalo.buffer = ruidoBranco;
  estalo.playbackRate.value = sortearEntre(0.9, 1.15);
  const filtroDoEstalo = contextoDeAudio.createBiquadFilter();
  filtroDoEstalo.type = 'bandpass';
  filtroDoEstalo.frequency.value = sortearEntre(1600, 2300);
  filtroDoEstalo.Q.value = 0.9;
  estalo.connect(filtroDoEstalo);
  filtroDoEstalo.connect(criarEnvelope(agora, 1, 0.12, 0.002));
  estalo.start(agora);
  estalo.stop(agora + 0.14);

  const tum = contextoDeAudio.createOscillator();
  tum.type = 'sine';
  tum.frequency.setValueAtTime(190, agora);
  tum.frequency.exponentialRampToValueAtTime(70, agora + 0.08);
  tum.connect(criarEnvelope(agora, 0.6, 0.1, 0.003));
  tum.start(agora);
  tum.stop(agora + 0.12);
}

function calcularNotaDaEstrela(numeroDaEstrela) {
  const indice = Math.max(0, Math.min(SEMITONS_DAS_ESTRELAS.length - 1, numeroDaEstrela - 1));
  return NOTA_DA_PRIMEIRA_ESTRELA * Math.pow(2, SEMITONS_DAS_ESTRELAS[indice] / 12);
}

// "Plim" de sininho: a nota da estrela e a oitava de cima bem fraquinha (brilho)
export function tocarEstrelaAparecendo(numeroDaEstrela) {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const nota = calcularNotaDaEstrela(numeroDaEstrela);
  for (const [multiplicador, volume, tipo] of [[1, 0.35, 'triangle'], [2, 0.12, 'sine']]) {
    const oscilador = contextoDeAudio.createOscillator();
    oscilador.type = tipo;
    oscilador.frequency.value = nota * multiplicador;
    oscilador.connect(criarEnvelope(agora, volume, 0.35));
    oscilador.start(agora);
    oscilador.stop(agora + 0.4);
  }
}

// "Piu" descendo: sai da nota da estrela que apagou e escorrega para baixo, mais baixinho
export function tocarEstrelaSumindo(estrelasQueSobraram) {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const nota = calcularNotaDaEstrela(estrelasQueSobraram + 1);
  const oscilador = contextoDeAudio.createOscillator();
  oscilador.type = 'sine';
  oscilador.frequency.setValueAtTime(nota, agora);
  oscilador.frequency.exponentialRampToValueAtTime(nota * 0.5, agora + 0.22);
  oscilador.connect(criarEnvelope(agora, 0.18, 0.24, 0.01));
  oscilador.start(agora);
  oscilador.stop(agora + 0.26);
}

// Uma sílaba do macaco: voz "dente de serra" passando por um filtro que imita a boca
// (fechada no "uh", aberta no "ah"), com a voz subindo no fim
function tocarSilabaDoMacaco(inicio, tom, aberturaDaBoca, duracao) {
  const voz = contextoDeAudio.createOscillator();
  voz.type = 'sawtooth';
  voz.frequency.setValueAtTime(tom, inicio);
  voz.frequency.exponentialRampToValueAtTime(tom * 1.35, inicio + duracao);
  const boca = contextoDeAudio.createBiquadFilter();
  boca.type = 'lowpass';
  boca.frequency.setValueAtTime(aberturaDaBoca * 0.7, inicio);
  boca.frequency.linearRampToValueAtTime(aberturaDaBoca, inicio + duracao * 0.5);
  boca.Q.value = 6;
  voz.connect(boca);
  boca.connect(criarEnvelope(inicio, 0.3, duracao, 0.02));
  voz.start(inicio);
  voz.stop(inicio + duracao + 0.02);
}

// "Uh uh ah ah!" (às vezes mais curto), com o tom sorteado para não ficar sempre igual
export function tocarMacaco() {
  if (!podeTocar()) return;
  let inicio = contextoDeAudio.currentTime + 0.01;
  const tomBase = sortearEntre(330, 420);
  const silabas = Math.random() < 0.3 ? ['uh', 'ah', 'ah'] : ['uh', 'uh', 'ah', 'ah'];
  silabas.forEach((silaba, indice) => {
    const ehAh = silaba === 'ah';
    const duracao = ehAh ? 0.16 : 0.12;
    tocarSilabaDoMacaco(inicio, tomBase * (ehAh ? 1.5 : 1) * (1 + indice * 0.04), ehAh ? 2200 : 900, duracao);
    inicio += duracao + 0.06;
  });
}

// A cada quadro (tela de início e fase): conta a espera e solta o grito do macaco
export function atualizarMacaco(segundos, estaDancando) {
  esperaDoMacaco -= segundos;
  if (estaDancando) esperaDoMacaco = Math.min(esperaDoMacaco, ESPERA_MAXIMA_DO_MACACO_DANCANDO);
  if (esperaDoMacaco > 0) return;
  tocarMacaco();
  esperaDoMacaco = estaDancando
    ? sortearEntre(ESPERA_MINIMA_DO_MACACO_DANCANDO, ESPERA_MAXIMA_DO_MACACO_DANCANDO)
    : sortearEntre(ESPERA_MINIMA_DO_MACACO, ESPERA_MAXIMA_DO_MACACO);
}
