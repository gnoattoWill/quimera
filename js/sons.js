// Efeitos sonoros (versão 1.0.6, decisão do dono). Nenhum arquivo de som: tudo é feito na hora
// com a Web Audio API (o "sintetizador" que já vem no navegador). Fica leve e funciona offline.
// - tocarTapa: o estalo do tapa e dos golpes do jogador.
// - tocarEstrelaAparecendo(n): "plim" da n-ésima estrela; cada estrela nova toca uma nota mais alta.
// - tocarEstrelaSumindo(n): "piu" descendo, quando uma estrela apaga.
// - atualizarMacaco: o macaquinho faz "uh uh ah ah" de vez em quando (10 a 20 s; dançando, mais).
// Versão 1.0.8 (pedido do dono):
// - tocarDano: o macaquinho apanhou ("tum" + gritinho "iii!");
// - tocarDesmaio: a última estrela (apito caindo, "plof" e o "uá uá uááá" triste);
// - tocarChoque: zumbido elétrico do choque da água-viva (versão 1.0.9);
// - comecarMusica / pararMusica: pagodinho de praia em loop (musica.js).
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
// Versão 1.0.13 (pedido do dono: "a música não está tocando na tela inicial quando entra"): no
// toque, o Chrome só libera o som quando o dedo SOBE (pointerup/touchend), não quando encosta.
// Antes só escutávamos o pointerdown, então o som só ligava no 2º toque, já dentro da partida.
// Agora qualquer um desses eventos liga; e o áudio já é criado ao abrir, para tocar na hora onde o
// celular deixa (app instalado).
for (const nomeDoEvento of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
  window.addEventListener(nomeDoEvento, ligarAudio, { capture: true, passive: true });
}
ligarAudio();
// App em segundo plano: silencia (e volta quando o jogo aparece de novo)
document.addEventListener('visibilitychange', () => {
  if (!contextoDeAudio) return;
  if (document.hidden) contextoDeAudio.suspend();
  else contextoDeAudio.resume();
});

function podeTocar() {
  return contextoDeAudio !== null && contextoDeAudio.state === 'running';
}

// Envelope: sobe rápido até "volume" e cai até quase zero em "duracao" segundos.
// destino: para onde o som vai (padrão: a saída geral; a música tem a dela).
function criarEnvelope(inicio, volume, duracao, ataque = 0.005, destino = saidaGeral) {
  const ganho = contextoDeAudio.createGain();
  ganho.gain.setValueAtTime(0.0001, inicio);
  ganho.gain.exponentialRampToValueAtTime(volume, inicio + ataque);
  ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  ganho.connect(destino);
  return ganho;
}

// Para a música (musica.js) usar as mesmas peças: o contexto, o chiado e o envelope
export function obterAudio() {
  return podeTocar() ? { contexto: contextoDeAudio, saidaGeral, ruidoBranco, criarEnvelope } : null;
}

// Tapa: estalo de chiado agudo (a mão batendo) mais um "tum" grave curtinho (o corpo)
// agudeza: 1 = o de sempre; maior = mais agudo (golpes seguidos no chefe tonto, versão 1.0.57)
export function tocarTapa(agudeza = 1) {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const estalo = contextoDeAudio.createBufferSource();
  estalo.buffer = ruidoBranco;
  estalo.playbackRate.value = sortearEntre(0.9, 1.15);
  const filtroDoEstalo = contextoDeAudio.createBiquadFilter();
  filtroDoEstalo.type = 'bandpass';
  filtroDoEstalo.frequency.value = sortearEntre(1600, 2300) * agudeza;
  filtroDoEstalo.Q.value = 0.9;
  estalo.connect(filtroDoEstalo);
  filtroDoEstalo.connect(criarEnvelope(agora, 1, 0.12, 0.002));
  estalo.start(agora);
  estalo.stop(agora + 0.14);

  const tum = contextoDeAudio.createOscillator();
  tum.type = 'sine';
  tum.frequency.setValueAtTime(190 * agudeza, agora);
  tum.frequency.exponentialRampToValueAtTime(70 * agudeza, agora + 0.08);
  tum.connect(criarEnvelope(agora, 0.6, 0.1, 0.003));
  tum.start(agora);
  tum.stop(agora + 0.12);
}

// Tambor do peito de gorila (versão 1.0.31, pedido do dono): "tum" grave de tambor, com o couro
// batido (chiado abafado). Uma batida por toque (versão 1.0.33): a mão direita soa mais alto e a
// esquerda mais baixo, como duas mãos num tambor.
export function tocarTamborDoPeito(ehMaoDireita = true) {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const altura = (ehMaoDireita ? 1.08 : 0.94) * sortearEntre(0.97, 1.03);
  const volume = 0.85;
  const tum = contextoDeAudio.createOscillator();
  tum.type = 'sine';
  tum.frequency.setValueAtTime(150 * altura, agora);
  tum.frequency.exponentialRampToValueAtTime(62 * altura, agora + 0.18);
  tum.connect(criarEnvelope(agora, volume, 0.3, 0.002));
  tum.start(agora);
  tum.stop(agora + 0.32);
  // O couro: chiado curto e abafado
  const couro = contextoDeAudio.createBufferSource();
  couro.buffer = ruidoBranco;
  const filtroDoCouro = contextoDeAudio.createBiquadFilter();
  filtroDoCouro.type = 'lowpass';
  filtroDoCouro.frequency.value = 900 * altura;
  couro.connect(filtroDoCouro);
  filtroDoCouro.connect(criarEnvelope(agora, volume * 0.5, 0.07, 0.001));
  couro.start(agora);
  couro.stop(agora + 0.09);
}

// Escadinha dos golpes (versão 1.0.27, pedido do dono: "toda vez que o macaquinho golpeia faz um
// sonzinho em um tom maior"): cada golpe seguido toca a nota seguinte da escala de dó maior
// (degrau 0 = dó, 1 = ré, 2 = mi...), até 2 oitavas acima; a tela volta ao degrau 0.
const NOTA_DO_PRIMEIRO_GOLPE = 523.25; // Hz (dó)
const SEMITONS_DA_ESCALA_MAIOR = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];
export const DEGRAUS_DA_ESCADINHA = SEMITONS_DA_ESCALA_MAIOR.length;
export function tocarNotaDoGolpe(degrau) {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const indice = Math.max(0, Math.min(SEMITONS_DA_ESCALA_MAIOR.length - 1, degrau));
  const nota = NOTA_DO_PRIMEIRO_GOLPE * Math.pow(2, SEMITONS_DA_ESCALA_MAIOR[indice] / 12);
  // "Pim" curtinho de marimba: a nota e um brilho fraquinho 2 oitavas acima
  for (const [multiplicador, volume, duracao] of [[1, 0.22, 0.16], [4, 0.05, 0.06]]) {
    const oscilador = contextoDeAudio.createOscillator();
    oscilador.type = multiplicador === 1 ? 'triangle' : 'sine';
    oscilador.frequency.value = nota * multiplicador;
    oscilador.connect(criarEnvelope(agora, volume, duracao, 0.003));
    oscilador.start(agora);
    oscilador.stop(agora + duracao + 0.02);
  }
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

// ---------- Versão 1.0.8 (pedido do dono: som diferente quando toma dano e quando morre) ----------

// Tomou dano: um "tum" abafado (a pancada) e um gritinho agudo de macaco que escorrega para baixo
// ("iii!"), passando por um filtro que vai do "i" para o "a"
export function tocarDano() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const pancada = contextoDeAudio.createBufferSource();
  pancada.buffer = ruidoBranco;
  const filtroDaPancada = contextoDeAudio.createBiquadFilter();
  filtroDaPancada.type = 'lowpass';
  filtroDaPancada.frequency.value = 700;
  pancada.connect(filtroDaPancada);
  filtroDaPancada.connect(criarEnvelope(agora, 0.9, 0.12, 0.002));
  pancada.start(agora);
  pancada.stop(agora + 0.14);
  const tum = contextoDeAudio.createOscillator();
  tum.type = 'sine';
  tum.frequency.setValueAtTime(150, agora);
  tum.frequency.exponentialRampToValueAtTime(55, agora + 0.14);
  tum.connect(criarEnvelope(agora, 0.8, 0.16, 0.003));
  tum.start(agora);
  tum.stop(agora + 0.18);

  const inicio = agora + 0.03;
  const tom = sortearEntre(820, 950);
  const voz = contextoDeAudio.createOscillator();
  voz.type = 'sawtooth';
  voz.frequency.setValueAtTime(tom, inicio);
  voz.frequency.linearRampToValueAtTime(tom * 1.12, inicio + 0.05);
  voz.frequency.exponentialRampToValueAtTime(tom * 0.62, inicio + 0.24);
  const boca = contextoDeAudio.createBiquadFilter();
  boca.type = 'bandpass';
  boca.frequency.setValueAtTime(2800, inicio);
  boca.frequency.linearRampToValueAtTime(1500, inicio + 0.24);
  boca.Q.value = 2.5;
  voz.connect(boca);
  boca.connect(criarEnvelope(inicio, 0.5, 0.26, 0.012));
  voz.start(inicio);
  voz.stop(inicio + 0.28);
}

// Desmaiou: apito de desenho caindo (com tremidinho), "plof" no chão e o "uá uá uááá" triste
export function tocarDesmaio() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const apito = contextoDeAudio.createOscillator();
  apito.type = 'sine';
  apito.frequency.setValueAtTime(1300, agora);
  apito.frequency.exponentialRampToValueAtTime(180, agora + 0.85);
  const tremido = contextoDeAudio.createOscillator();
  tremido.frequency.value = 9;
  const forcaDoTremido = contextoDeAudio.createGain();
  forcaDoTremido.gain.value = 25;
  tremido.connect(forcaDoTremido);
  forcaDoTremido.connect(apito.frequency);
  apito.connect(criarEnvelope(agora, 0.3, 0.9, 0.02));
  apito.start(agora);
  apito.stop(agora + 0.92);
  tremido.start(agora);
  tremido.stop(agora + 0.92);

  const plof = contextoDeAudio.createOscillator();
  plof.type = 'sine';
  plof.frequency.setValueAtTime(120, agora + 0.85);
  plof.frequency.exponentialRampToValueAtTime(40, agora + 1.05);
  plof.connect(criarEnvelope(agora + 0.85, 0.9, 0.22, 0.004));
  plof.start(agora + 0.85);
  plof.stop(agora + 1.1);

  // Trombone triste: 4 notas descendo meio tom, a última longa e tremida
  const notas = [196, 185, 174.6, 164.8];
  notas.forEach((nota, indice) => {
    const inicio = agora + 1.15 + indice * 0.32;
    const ehUltima = indice === notas.length - 1;
    const duracao = ehUltima ? 1.0 : 0.28;
    const trombone = contextoDeAudio.createOscillator();
    trombone.type = 'sawtooth';
    trombone.frequency.setValueAtTime(nota * 1.02, inicio);
    trombone.frequency.linearRampToValueAtTime(nota, inicio + 0.06);
    const surdina = contextoDeAudio.createBiquadFilter();
    surdina.type = 'lowpass';
    surdina.frequency.setValueAtTime(400, inicio);
    surdina.frequency.linearRampToValueAtTime(1300, inicio + 0.1);
    surdina.frequency.linearRampToValueAtTime(500, inicio + duracao);
    surdina.Q.value = 3;
    trombone.connect(surdina);
    surdina.connect(criarEnvelope(inicio, 0.28, duracao, 0.03));
    if (ehUltima) {
      const vibrato = contextoDeAudio.createOscillator();
      vibrato.frequency.value = 5.5;
      const forcaDoVibrato = contextoDeAudio.createGain();
      forcaDoVibrato.gain.value = 5;
      vibrato.connect(forcaDoVibrato);
      forcaDoVibrato.connect(trombone.frequency);
      vibrato.start(inicio);
      vibrato.stop(inicio + duracao + 0.05);
    }
    trombone.start(inicio);
    trombone.stop(inicio + duracao + 0.05);
  });
}

// Choque da água-viva (versão 1.0.9): zumbido elétrico que treme (serra com a altura pulando) e
// estalos de chiado por cima
export function tocarChoque() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const duracao = 0.4;
  const zumbido = contextoDeAudio.createOscillator();
  zumbido.type = 'sawtooth';
  zumbido.frequency.setValueAtTime(110, agora);
  const tremido = contextoDeAudio.createOscillator();
  tremido.type = 'square';
  tremido.frequency.value = 38;
  const forcaDoTremido = contextoDeAudio.createGain();
  forcaDoTremido.gain.value = 70;
  tremido.connect(forcaDoTremido);
  forcaDoTremido.connect(zumbido.frequency);
  const filtro = contextoDeAudio.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = 900;
  filtro.Q.value = 0.8;
  zumbido.connect(filtro);
  filtro.connect(criarEnvelope(agora, 0.35, duracao, 0.005));
  const estalos = contextoDeAudio.createBufferSource();
  estalos.buffer = ruidoBranco;
  const agudo = contextoDeAudio.createBiquadFilter();
  agudo.type = 'highpass';
  agudo.frequency.value = 3000;
  estalos.connect(agudo);
  agudo.connect(criarEnvelope(agora, 0.3, duracao * 0.8, 0.002));
  for (const fonte of [zumbido, tremido, estalos]) {
    fonte.start(agora);
    fonte.stop(agora + duracao + 0.05);
  }
}

// Splash (versão 1.0.14, pedido do dono: "mobs e personagem fazem um splash com som de splash
// quando caem na água"): o "tchibum" de chiado que desce do agudo para o médio, um "plof" grave
// e umas gotinhas (bolhas) subindo de altura logo depois. grande: true = o macaquinho (mais forte).
export function tocarSplash(grande = false) {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const volume = grande ? 1 : 0.75;
  const agua = contextoDeAudio.createBufferSource();
  agua.buffer = ruidoBranco;
  agua.playbackRate.value = sortearEntre(0.8, 1);
  const filtroDaAgua = contextoDeAudio.createBiquadFilter();
  filtroDaAgua.type = 'bandpass';
  filtroDaAgua.Q.value = 0.7;
  filtroDaAgua.frequency.setValueAtTime(3200, agora);
  filtroDaAgua.frequency.exponentialRampToValueAtTime(600, agora + 0.4);
  agua.connect(filtroDaAgua);
  filtroDaAgua.connect(criarEnvelope(agora, volume, 0.5, 0.004));
  agua.start(agora);
  agua.stop(agora + 0.55);

  const plof = contextoDeAudio.createOscillator();
  plof.type = 'sine';
  plof.frequency.setValueAtTime(grande ? 160 : 220, agora);
  plof.frequency.exponentialRampToValueAtTime(55, agora + 0.15);
  plof.connect(criarEnvelope(agora, volume * 0.7, 0.18, 0.003));
  plof.start(agora);
  plof.stop(agora + 0.2);

  // Gotinhas: notas curtas que sobem (o "blup" das bolhas)
  for (let i = 0; i < 3; i++) {
    const inicio = agora + 0.12 + i * sortearEntre(0.06, 0.1);
    const gota = contextoDeAudio.createOscillator();
    gota.type = 'sine';
    const nota = sortearEntre(500, 900);
    gota.frequency.setValueAtTime(nota, inicio);
    gota.frequency.exponentialRampToValueAtTime(nota * 2, inicio + 0.05);
    gota.connect(criarEnvelope(inicio, volume * 0.25, 0.06, 0.002));
    gota.start(inicio);
    gota.stop(inicio + 0.08);
  }
}

// Explosão do bicho gasto (versão 1.0.14): "bum" grave que cai de altura, mais um estouro de
// chiado abafado que vai sumindo (o estrondo)
export function tocarExplosao() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const bum = contextoDeAudio.createOscillator();
  bum.type = 'sine';
  bum.frequency.setValueAtTime(140, agora);
  bum.frequency.exponentialRampToValueAtTime(35, agora + 0.5);
  bum.connect(criarEnvelope(agora, 1, 0.6, 0.004));
  bum.start(agora);
  bum.stop(agora + 0.65);

  const estrondo = contextoDeAudio.createBufferSource();
  estrondo.buffer = ruidoBranco;
  estrondo.loop = true;
  estrondo.playbackRate.value = 0.6;
  const abafador = contextoDeAudio.createBiquadFilter();
  abafador.type = 'lowpass';
  abafador.frequency.setValueAtTime(2400, agora);
  abafador.frequency.exponentialRampToValueAtTime(250, agora + 0.8);
  estrondo.connect(abafador);
  abafador.connect(criarEnvelope(agora, 0.9, 0.9, 0.003));
  estrondo.start(agora);
  estrondo.stop(agora + 0.95);
}

// Passarinhos (versão 1.0.15, pedido do dono: "quando o personagem sofre 3 golpes ele fica
// imobilizado por 3 segundos e faz um som de passarinho"): o "piu-piu" de desenho animado de quem
// ficou zonzo. Cada piado é um apito agudo que sobe rápido, com um tremidinho; vêm em dupla.
const ESPERA_ENTRE_PIADOS = [0.45, 0.75]; // segundos (sorteado)
let esperaDoPiado = 0;

function tocarPiado(inicio, notaInicial) {
  const piado = contextoDeAudio.createOscillator();
  piado.type = 'sine';
  piado.frequency.setValueAtTime(notaInicial, inicio);
  piado.frequency.exponentialRampToValueAtTime(notaInicial * 1.45, inicio + 0.07);
  piado.frequency.exponentialRampToValueAtTime(notaInicial * 1.2, inicio + 0.11);
  const tremido = contextoDeAudio.createOscillator();
  tremido.frequency.value = 32;
  const forcaDoTremido = contextoDeAudio.createGain();
  forcaDoTremido.gain.value = notaInicial * 0.04;
  tremido.connect(forcaDoTremido);
  forcaDoTremido.connect(piado.frequency);
  piado.connect(criarEnvelope(inicio, 0.22, 0.12, 0.008));
  for (const fonte of [piado, tremido]) {
    fonte.start(inicio);
    fonte.stop(inicio + 0.14);
  }
}

export function tocarPassarinho() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const nota = sortearEntre(2300, 3000);
  tocarPiado(agora, nota);
  tocarPiado(agora + sortearEntre(0.13, 0.17), nota * sortearEntre(1.05, 1.15));
}

// A cada quadro: imobilizado, os passarinhos piam de tempos em tempos (o primeiro na hora)
export function atualizarPassarinhos(segundos, estaImobilizado) {
  if (!estaImobilizado) {
    esperaDoPiado = 0;
    return;
  }
  esperaDoPiado -= segundos;
  if (esperaDoPiado > 0) return;
  tocarPassarinho();
  esperaDoPiado = sortearEntre(ESPERA_ENTRE_PIADOS[0], ESPERA_ENTRE_PIADOS[1]);
}

// "Toc" grave de madeira (versão 1.0.16): pedra, coqueiro ou gaiola batendo
export function tocarBaqueDeMadeira() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const toc = contextoDeAudio.createOscillator();
  toc.type = 'triangle';
  toc.frequency.setValueAtTime(sortearEntre(150, 180), agora);
  toc.frequency.exponentialRampToValueAtTime(60, agora + 0.18);
  toc.connect(criarEnvelope(agora, 0.9, 0.22, 0.003));
  toc.start(agora);
  toc.stop(agora + 0.25);
  const batida = contextoDeAudio.createBufferSource();
  batida.buffer = ruidoBranco;
  const filtro = contextoDeAudio.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = 900;
  batida.connect(filtro);
  filtro.connect(criarEnvelope(agora, 0.6, 0.12, 0.002));
  batida.start(agora);
  batida.stop(agora + 0.15);
}

// Apresentação do inimigo novo (versão 1.0.19, pedido do dono: "introdução mais dramática").
// Suspense: um zumbido grave que sobe junto com um chiado "vuuum" (a câmera voando até o bicho).
export function tocarSuspenseDaApresentacao() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const zumbido = contextoDeAudio.createOscillator();
  zumbido.type = 'sawtooth';
  zumbido.frequency.setValueAtTime(55, agora);
  zumbido.frequency.exponentialRampToValueAtTime(110, agora + 1.1);
  const abafaZumbido = contextoDeAudio.createBiquadFilter();
  abafaZumbido.type = 'lowpass';
  abafaZumbido.frequency.value = 400;
  zumbido.connect(abafaZumbido);
  abafaZumbido.connect(criarEnvelope(agora, 0.25, 1.15, 0.5));
  zumbido.start(agora);
  zumbido.stop(agora + 1.2);

  const vento = contextoDeAudio.createBufferSource();
  vento.buffer = ruidoBranco;
  vento.loop = true;
  const faixa = contextoDeAudio.createBiquadFilter();
  faixa.type = 'bandpass';
  faixa.Q.value = 3;
  faixa.frequency.setValueAtTime(300, agora);
  faixa.frequency.exponentialRampToValueAtTime(2500, agora + 1.1);
  vento.connect(faixa);
  faixa.connect(criarEnvelope(agora, 0.3, 1.15, 0.9));
  vento.start(agora);
  vento.stop(agora + 1.2);
}

// Impacto: tambor grave duplo ("BUM-bum") com um estalo de prato por cima (o nome bate na tela)
export function tocarImpactoDaApresentacao() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  for (const [atraso, volume] of [[0, 1], [0.16, 0.6]]) {
    const tambor = contextoDeAudio.createOscillator();
    tambor.type = 'sine';
    tambor.frequency.setValueAtTime(120, agora + atraso);
    tambor.frequency.exponentialRampToValueAtTime(38, agora + atraso + 0.45);
    tambor.connect(criarEnvelope(agora + atraso, volume, 0.55, 0.004));
    tambor.start(agora + atraso);
    tambor.stop(agora + atraso + 0.6);
  }
  const prato = contextoDeAudio.createBufferSource();
  prato.buffer = ruidoBranco;
  prato.loop = true;
  const agudo = contextoDeAudio.createBiquadFilter();
  agudo.type = 'highpass';
  agudo.frequency.value = 4000;
  prato.connect(agudo);
  agudo.connect(criarEnvelope(agora, 0.35, 0.9, 0.002));
  prato.start(agora);
  prato.stop(agora + 0.95);
}

// Bolhas do cavalo-marinho (versão 1.0.20): "blup" de bolha saindo (uma nota que sobe rápido)
export function tocarBolhaSoprada() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const bolha = contextoDeAudio.createOscillator();
  bolha.type = 'sine';
  const nota = sortearEntre(300, 420);
  bolha.frequency.setValueAtTime(nota, agora);
  bolha.frequency.exponentialRampToValueAtTime(nota * 2.6, agora + 0.12);
  bolha.connect(criarEnvelope(agora, 0.35, 0.14, 0.004));
  bolha.start(agora);
  bolha.stop(agora + 0.16);
}

// Bolha estourando: um estalo curto de chiado agudo e um "pop" que cai
export function tocarBolhaEstourando() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const estalo = contextoDeAudio.createBufferSource();
  estalo.buffer = ruidoBranco;
  const filtro = contextoDeAudio.createBiquadFilter();
  filtro.type = 'highpass';
  filtro.frequency.value = 2500;
  estalo.connect(filtro);
  filtro.connect(criarEnvelope(agora, 0.45, 0.05, 0.001));
  estalo.start(agora);
  estalo.stop(agora + 0.06);
  const pop = contextoDeAudio.createOscillator();
  pop.type = 'triangle';
  pop.frequency.setValueAtTime(sortearEntre(900, 1200), agora);
  pop.frequency.exponentialRampToValueAtTime(250, agora + 0.07);
  pop.connect(criarEnvelope(agora, 0.4, 0.08, 0.001));
  pop.start(agora);
  pop.stop(agora + 0.1);
}

// Beijo (versão 1.0.26): um estalinho ("smack") e um "mua" doce subindo
export function tocarBeijo() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const estalo = contextoDeAudio.createBufferSource();
  estalo.buffer = ruidoBranco;
  const filtro = contextoDeAudio.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = 2600;
  filtro.Q.value = 3;
  estalo.connect(filtro);
  filtro.connect(criarEnvelope(agora, 0.6, 0.035, 0.001));
  estalo.start(agora);
  estalo.stop(agora + 0.05);
  const mua = contextoDeAudio.createOscillator();
  mua.type = 'sine';
  mua.frequency.setValueAtTime(520, agora + 0.04);
  mua.frequency.exponentialRampToValueAtTime(1040, agora + 0.34);
  mua.connect(criarEnvelope(agora + 0.04, 0.22, 0.3, 0.03));
  mua.start(agora + 0.04);
  mua.stop(agora + 0.4);
}

// Banana comida (versão 1.0.24): duas mordidas curtas ("nhac nhac"), um chiado abafado que cai
export function tocarMordida() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  for (let i = 0; i < 2; i++) {
    const inicio = agora + i * 0.11;
    const mordida = contextoDeAudio.createBufferSource();
    mordida.buffer = ruidoBranco;
    const filtro = contextoDeAudio.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(sortearEntre(1400, 1800), inicio);
    filtro.frequency.exponentialRampToValueAtTime(500, inicio + 0.08);
    filtro.Q.value = 2;
    mordida.connect(filtro);
    filtro.connect(criarEnvelope(inicio, 0.5, 0.09, 0.003));
    mordida.start(inicio);
    mordida.stop(inicio + 0.1);
  }
}

// ---------- Chefes (versão 1.0.28, etapa R1 do ROGUELITE.md) ----------

// Risada grossa do chefe quando acerta o macaquinho: "rô-rô-rô" (4 pulsos graves que descem)
export function tocarRisadaDoChefe() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  for (let i = 0; i < 4; i++) {
    const inicio = agora + i * 0.13;
    const voz = contextoDeAudio.createOscillator();
    voz.type = 'sawtooth';
    voz.frequency.setValueAtTime(150 - i * 12, inicio);
    voz.frequency.exponentialRampToValueAtTime(95 - i * 8, inicio + 0.11);
    const filtro = contextoDeAudio.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 700;
    voz.connect(filtro);
    filtro.connect(criarEnvelope(inicio, 0.45, 0.11, 0.01));
    voz.start(inicio);
    voz.stop(inicio + 0.13);
  }
}

// Soco pesado do chefe (luva batendo no chão ou no ar): baque bem grave
export function tocarSocoDoChefe() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const baque = contextoDeAudio.createOscillator();
  baque.type = 'sine';
  baque.frequency.setValueAtTime(120, agora);
  baque.frequency.exponentialRampToValueAtTime(40, agora + 0.25);
  baque.connect(criarEnvelope(agora, 1, 0.3, 0.003));
  baque.start(agora);
  baque.stop(agora + 0.32);
  const poeira = contextoDeAudio.createBufferSource();
  poeira.buffer = ruidoBranco;
  const filtro = contextoDeAudio.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = 500;
  poeira.connect(filtro);
  filtro.connect(criarEnvelope(agora, 0.7, 0.25, 0.002));
  poeira.start(agora);
  poeira.stop(agora + 0.28);
}

// Terremoto: ronco longo do chão tremendo
export function tocarTerremoto() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const ronco = contextoDeAudio.createBufferSource();
  ronco.buffer = ruidoBranco;
  ronco.loop = true;
  const filtro = contextoDeAudio.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = 220;
  ronco.connect(filtro);
  filtro.connect(criarEnvelope(agora, 1, 0.9, 0.02));
  ronco.start(agora);
  ronco.stop(agora + 0.95);
  tocarSocoDoChefe();
}

// Ronco do buraco (versão 1.0.33): a Moreia vem vindo por baixo da rocha
export function tocarRoncoDoBuraco() {
  if (!podeTocar()) return;
  tocarChiado(260, 'lowpass', 0.8, 0.6);
}

// Chão quente (versão 1.0.33): a lava sobe nas rachaduras com um chiado de chapa quente
export function tocarChaoQueimando() {
  if (!podeTocar()) return;
  tocarChiado(2600, 'highpass', 0.22, 0.7);
}

// Projéteis (versão 1.0.36): uma rajada de espinhos sai com um "fft" fino e curto...
export function tocarEspinhos() {
  if (!podeTocar()) return;
  tocarChiado(3400, 'bandpass', 0.3, 0.12);
}
// ...poeira, brasas e tinta, com um "puf" mais grosso...
export function tocarProjeteis() {
  if (!podeTocar()) return;
  tocarChiado(900, 'bandpass', 0.35, 0.16);
}
// ...e o veneno do Peixe-leão, com uma cuspida molhada
export function tocarCuspe() {
  if (!podeTocar()) return;
  tocarChiado(620, 'lowpass', 0.6, 0.22);
}

function tocarChiado(frequencia, tipoDoFiltro, volume, duracao) {
  const agora = contextoDeAudio.currentTime;
  const chiado = contextoDeAudio.createBufferSource();
  chiado.buffer = ruidoBranco;
  chiado.loop = true;
  const filtro = contextoDeAudio.createBiquadFilter();
  filtro.type = tipoDoFiltro;
  filtro.frequency.value = frequencia;
  chiado.connect(filtro);
  filtro.connect(criarEnvelope(agora, volume, duracao, 0.05));
  chiado.start(agora);
  chiado.stop(agora + duracao + 0.05);
}

// Bateu no chefe que brilha (versão 1.0.57): um "tim" de metal, com o eco
export function tocarQuiqueNoDourado() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  for (const [frequencia, volume, duracao] of [[1320, 0.3, 0.35], [2110, 0.2, 0.25], [3350, 0.1, 0.16]]) {
    const metal = contextoDeAudio.createOscillator();
    metal.type = 'triangle';
    metal.frequency.value = frequencia;
    metal.connect(criarEnvelope(agora, volume, duracao, 0.002));
    metal.start(agora);
    metal.stop(agora + duracao + 0.02);
  }
}

// "Yoink!": um apito que sobe rápido (o macaquinho agarra e joga o chefe longe)
export function tocarYoink() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  const apito = contextoDeAudio.createOscillator();
  apito.type = 'sine';
  apito.frequency.setValueAtTime(300, agora);
  apito.frequency.exponentialRampToValueAtTime(1500, agora + 0.28);
  apito.connect(criarEnvelope(agora, 0.6, 0.32, 0.01));
  apito.start(agora);
  apito.stop(agora + 0.34);
}

// Fruta escolhida: arpejo alegre que sobe
export function tocarFrutaEscolhida() {
  if (!podeTocar()) return;
  const agora = contextoDeAudio.currentTime;
  [659, 784, 988, 1319].forEach((nota, indice) => {
    const inicio = agora + indice * 0.07;
    const brilho = contextoDeAudio.createOscillator();
    brilho.type = 'triangle';
    brilho.frequency.setValueAtTime(nota, inicio);
    brilho.connect(criarEnvelope(inicio, 0.35, 0.25, 0.005));
    brilho.start(inicio);
    brilho.stop(inicio + 0.27);
  });
}
