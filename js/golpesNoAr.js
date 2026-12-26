// Golpes em várias alturas (versão 1.1.16, pedido do dono: "golpes bullet hell no eixo y, que nem Nier Automata").
// Os tiros usam o alto também: uns correm baixos (pula-se), outros passam por cima da cabeça (não se pula), outros
// sobem e descem. A mancha no chão encolhe quando o tiro está alto e cresce quando ele desce (projeteis.js).
//
// Golpe             | Desenho                                                       | Como se escapa
// CÚPULA            | meias-bolas de tiros que crescem em volta dele                | pelos vãos de baixo, sem pular
// MURO EM CAMADAS   | fileiras sem buraco, umas baixas e outras altas               | pula a baixa, passa andando sob a alta
// ONDULAÇÃO         | rodas em que cada tiro sobe e desce                           | por baixo do que está no alto
// CHUVA EM ESPIRAL  | sobem dele e caem girando, cada vez mais longe                | longe das manchas que crescem
//
// Cada chefe tem dois, com o tiro dele: o primeiro desde o começo da luta e, da fase 2 em diante, um de cada vez.
// Os do peixe estão em tirosDosMobs.js.
import { medirAteOJogador, virarChefePara } from './chefes.js';
import { criarEstadoDoDesenho } from './desenhosDosChefes.js';

// ===== Valores para ajustar testando =====
const CHANCE_DO_GOLPE_NO_AR = 0.35; // a cada ataque (nunca duas vezes seguidas)
const ABERTURA_DO_KRAKEN = 2; // radianos: ele fica no mar e só atira para o convés
const CUPULA = {
  vezes: 3, intervalo: 1.6, velocidade: 2.9,
  camadas: [{ subida: 0, tiros: 12 }, { subida: 0.4, tiros: 10 }, { subida: 0.8, tiros: 7 }, { subida: 1.2, tiros: 4 }], // subida: radianos acima do chão
};
const MURO = { fileiras: 6, intervalo: 1.35, velocidade: 3.2, colunas: 11, entreTiros: 0.95, alturaDaAlta: 2.1 };
const ONDULACAO = { vezes: 4, intervalo: 1.2, velocidade: 2.6, tiros: 14, sobe: 2.4, ritmo: 2.8 };
const CHUVA = { vezes: 30, intervalo: 0.11, giro: 0.45, curva: 0.3, impulso: 6.4, gravidade: 5, maisPerto: 0.8, maisLonge: 3.7, maisPertoDoKraken: 1.4, maisLongeDoKraken: 5.6 };
// ========================================

export function pedirGolpeNoAr(chefe) { // sala de testes: o próximo ataque
  chefe.pediuGolpeNoAr = true;
}
// Hora de um deles? (perguntar uma vez a cada escolha de ataque). golpes: os dois estados do chefe. null: não
export function sortearGolpeNoAr(chefe, golpes) {
  const vaiDar = chefe.pediuGolpeNoAr || (!chefe.acabouDeDarGolpeNoAr && Math.random() < CHANCE_DO_GOLPE_NO_AR);
  chefe.acabouDeDarGolpeNoAr = vaiDar;
  if (!vaiDar) return null;
  const qual = chefe.fase >= 2 || chefe.pediuGolpeNoAr ? chefe.golpesNoArDados % golpes.length : 0;
  chefe.golpesNoArDados += 1;
  chefe.pediuGolpeNoAr = false;
  return golpes[qual];
}

const voo = { y: 0, velocidadeY: 0, gravidade: 0, sobe: 0, ritmo: 0, comeco: 0 }; // reaproveitado
const SEM_VOO = { ...voo };
const prepararVoo = (valores) => Object.assign(voo, SEM_VOO, valores);

const ehDoMar = (chefe) => Boolean(chefe.ficha.distanciaDoMeio); // o Kraken
const saida = { x: 0, z: 0 };
function medirSaida(chefe, angulo, longe) {
  const daBoca = ehDoMar(chefe) ? 2.5 : 0; // no Kraken, tudo sai da boca
  saida.x = chefe.x + Math.sin(chefe.angulo) * daBoca + Math.sin(angulo) * longe;
  saida.z = chefe.z + Math.cos(chefe.angulo) * daBoca + Math.cos(angulo) * longe;
  return saida;
}
// Uma roda (ou, no Kraken, um leque com a parte dela que vai para o convés). meioVao: a seguinte sai pelos vãos
function soltarVolta(chefe, tipo, quantidade, velocidade, meioVao, prepararTiro) {
  const abertura = ehDoMar(chefe) ? ABERTURA_DO_KRAKEN : Math.PI * 2;
  const total = ehDoMar(chefe) ? Math.ceil(quantidade * 0.55) : quantidade;
  for (let i = 0; i < total; i++) {
    const angulo = chefe.angulo + ((i + (meioVao ? 0.5 : 0)) / total - 0.5) * abertura;
    const { x, z } = medirSaida(chefe, angulo, 0.8);
    prepararTiro(i);
    chefe.contexto.projeteis.soltar(tipo, x, z, angulo, velocidade, 0, voo);
  }
}
function fazerBarulho(chefe, tremor) {
  chefe.contexto.efeitos.projeteis();
  chefe.contexto.efeitos.tremer(tremor);
}
const virarDevagar = (chefe, segundos) => virarChefePara(chefe, medirAteOJogador(chefe).angulo, 2, segundos);

// tipo: o tiro do chefe (projeteis.js); poses: as de criarEstadoDoDesenho
export const criarCupula = (tipo, poses) => criarEstadoDoDesenho({
  nome: 'cupula', aviso: 0.8, vezes: CUPULA.vezes, intervalo: CUPULA.intervalo, descanso: 1,
  soltar(chefe, vez) {
    CUPULA.camadas.forEach(({ subida, tiros }, i) => {
      soltarVolta(chefe, tipo, tiros, CUPULA.velocidade * Math.cos(subida), (vez + i) % 2 === 1, () => prepararVoo({ velocidadeY: CUPULA.velocidade * Math.sin(subida) }));
    });
    fazerBarulho(chefe, 0.14);
  },
}, poses);

// tipoDeBaixo: o da fileira baixa, se for outro (a onda de areia da Tamarutaca)
export const criarMuroEmCamadas = (tipo, poses, tipoDeBaixo = tipo) => ({
  // tempoReal: o chefe mais rápido não junta as fileiras, para dar tempo de cair do pulo antes da alta
  tempoReal: true,
  ...criarEstadoDoDesenho({
    nome: 'muroEmCamadas', aviso: 0.9, vezes: MURO.fileiras, intervalo: MURO.intervalo, descanso: 1.2,
    preparar(chefe) {
      chefe.dados.iguais = 0;
      chefe.dados.ehAlta = Math.random() < 0.5;
    },
    aCadaQuadro: virarDevagar,
    soltar(chefe) {
      const { dados, contexto: { projeteis } } = chefe;
      // Sorteada, mas nunca três iguais seguidas
      const troca = dados.iguais >= 2 || Math.random() < 0.6;
      if (troca) dados.ehAlta = !dados.ehAlta;
      dados.iguais = troca ? 1 : dados.iguais + 1;
      const { angulo } = chefe;
      const { x, z } = medirSaida(chefe, angulo, 1.1);
      prepararVoo({ y: dados.ehAlta ? MURO.alturaDaAlta : 0 });
      for (let i = 0; i < MURO.colunas; i++) {
        const deLado = (i - (MURO.colunas - 1) / 2) * MURO.entreTiros;
        projeteis.soltar(dados.ehAlta ? tipo : tipoDeBaixo, x + Math.cos(angulo) * deLado, z - Math.sin(angulo) * deLado, angulo, MURO.velocidade, 0, voo);
      }
      fazerBarulho(chefe, 0.12);
    },
  }, poses),
});

export const criarOndulacao = (tipo, poses) => criarEstadoDoDesenho({
  nome: 'ondulacao', aviso: 0.8, vezes: ONDULACAO.vezes, intervalo: ONDULACAO.intervalo, descanso: 1,
  aCadaQuadro: virarDevagar,
  soltar(chefe, vez) {
    // Um sobe enquanto o vizinho desce
    soltarVolta(chefe, tipo, ONDULACAO.tiros, ONDULACAO.velocidade, vez % 2 === 1, (i) => prepararVoo({ sobe: ONDULACAO.sobe, ritmo: ONDULACAO.ritmo, comeco: i * Math.PI }));
    fazerBarulho(chefe, 0.08);
  },
}, poses);

export const criarChuvaEmEspiral = (tipo, poses) => criarEstadoDoDesenho({
  nome: 'chuvaEmEspiral', aviso: 0.9, vezes: CHUVA.vezes, intervalo: CHUVA.intervalo, descanso: 2.4,
  preparar(chefe) {
    chefe.dados.giro = Math.random() * Math.PI * 2;
    chefe.dados.lado = Math.random() < 0.5 ? -1 : 1;
  },
  soltar(chefe, vez) {
    const { giro, lado } = chefe.dados;
    const fracao = vez / (CHUVA.vezes - 1);
    const noMar = ehDoMar(chefe);
    const perto = noMar ? CHUVA.maisPertoDoKraken : CHUVA.maisPerto;
    const velocidade = perto + ((noMar ? CHUVA.maisLongeDoKraken : CHUVA.maisLonge) - perto) * Math.sqrt(fracao); // mais longe, mais espaço para encher
    prepararVoo({ y: 1, velocidadeY: CHUVA.impulso, gravidade: CHUVA.gravidade });
    for (const braco of [0, 1]) {
      const volta = giro + lado * vez * CHUVA.giro + braco * Math.PI;
      const angulo = noMar ? chefe.angulo + Math.sin(volta) * ABERTURA_DO_KRAKEN * 0.35 : volta;
      const { x, z } = medirSaida(chefe, angulo, 0.4);
      chefe.contexto.projeteis.soltar(tipo, x, z, angulo, velocidade, noMar ? 0 : lado * CHUVA.curva, voo);
    }
    if (vez % 4 === 0) fazerBarulho(chefe, 0.05);
  },
}, poses);
