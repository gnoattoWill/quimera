// O segundo bicho, vestido (versão 1.0.72, pedido do dono; ROGUELITE 5).
// - Duas vagas, a mão e a cabeça (versão 1.0.75, pedido do dono). Pegar um tonto com a mão cheia: o novo vai
//   para a mão, e o que estava nela pula na cabeça e, "puf", vira roupa. Com as duas cheias não pega ninguém: o
//   toque só ataca. O raro da gaiola segue a mesma regra.
// - Sem nada na mão depois de jogar o bicho ou de ele se gastar, a roupa volta a ser bicho e vai para a mão.
// O jogo não para. O bicho vestido continua "capturado" (mobs.js), só que escondido, e lembra dos golpes que
// já gastou. O corpo com a roupa é montado pela tela (avisos.trocarCorpo); os modelos são roupasDeBicho.js.
import { capturarMob, podeSerCapturadoPeloTapa, porNaMao, soltarDaMao } from './mobPego.js';
import { animarRoupaDeBicho } from './roupasDeBicho.js';
import { DIFERENCA_DE_ALTURA_PARA_ACERTAR } from './terreno.js';

// ===== Valores para ajustar testando =====
const ALCANCE_DA_TROCA = 2; // metros até a borda do bicho tonto, com outro na mão
const DURACAO_DO_PULO = 0.26; // segundos: da mão até a cabeça
const ALTURA_DO_PULO = 0.7; // metros acima da linha reta
const ALTURA_DA_CABECA = 1.35; // metros acima dos pés: onde ele cai
const TAMANHO_AO_CAIR = 0.55; // encolhe no caminho
const DURACAO_DO_PUF = 0.34; // segundos: a roupa cresce, passa do tamanho e volta
const SOBRA_DO_PUF = 0.3; // quanto passa do tamanho
// ========================================

// O bicho tonto que o toque pega com a mão cheia (de qualquer lado), ou null
export function acharBichoParaTrocar(combate, jogador, mobs) {
  const pego = combate.mobPego;
  if (!pego || combate.bichoVestido || !pego.mob.estaPego || pego.acao || combate.preparoDoArremesso || combate.tempoAtordoado > 0 || combate.empurrao) return null;
  const posicao = jogador.modelo.position;
  let maisPerto = null;
  let menorFolga = ALCANCE_DA_TROCA;
  for (const mob of mobs) {
    if (!podeSerCapturadoPeloTapa(mob) || Math.abs(mob.modelo.position.y - posicao.y) > DIFERENCA_DE_ALTURA_PARA_ACERTAR) continue;
    const folga = Math.hypot(mob.x - posicao.x, mob.z - posicao.z) - (mob.raio || 0);
    if (folga > menorFolga) continue;
    menorFolga = folga;
    maisPerto = mob;
  }
  return maisPerto;
}

export const temVagaParaBicho = (combate) => !combate.mobPego || !combate.bichoVestido;

// O da mão vai para a cabeça (que está vazia)
function passarParaACabeca(combate, jogador) {
  const { mob, golpesUsados } = combate.mobPego;
  soltarDaMao(combate, jogador);
  combate.golpe = null;
  combate.temToqueGuardado = false;
  combate.preparoDoArremesso = null;
  vestirBicho(combate, mob, golpesUsados);
}
export function trocarBicho(combate, jogador, novo) {
  passarParaACabeca(combate, jogador);
  capturarMob(combate, jogador, novo);
}
// O raro solto da gaiola, já capturado: vai para a mão. Devolve false se ainda não dá (o bicho da mão está no
// meio de um ataque, ou não há vaga)
export function receberRaro(combate, jogador, raro) {
  if (!combate.estaEmModoDeAtaque || !temVagaParaBicho(combate)) return false;
  const pego = combate.mobPego;
  if (pego && (pego.acao || !pego.mob.estaPego)) return false;
  if (pego) passarParaACabeca(combate, jogador);
  raro.modelo.scale.setScalar(raro.escalaNaMao);
  porNaMao(combate, jogador, raro);
  return true;
}

// mob: já capturado, fora da mão
export function vestirBicho(combate, mob, golpesUsados = 0) {
  const { x, y, z } = mob.modelo.position;
  combate.bichoVestido = { mob, golpesUsados, tempo: 0, jaVirouRoupa: false, deX: x, deY: y, deZ: z };
  combate.golpesParaORaio = 0;
}

// Tira a roupa sem jogar o bicho (devolve ele, ainda capturado e escondido, ou null)
export function despirBicho(combate, avisos) {
  const vestido = combate.bichoVestido;
  if (!vestido) return null;
  combate.bichoVestido = null;
  avisos.trocarCorpo(null);
  return vestido;
}

// A animação já vai para o fim (cenas que param o jogo)
export function terminarDeVestir(combate, jogador, avisos) {
  const vestido = combate.bichoVestido;
  if (!vestido) return;
  if (!vestido.jaVirouRoupa) virarRoupa(vestido, avisos);
  vestido.tempo = DURACAO_DO_PULO + DURACAO_DO_PUF;
  animarRoupaDeBicho(jogador.juntas.roupaDeBicho, 0);
}

function virarRoupa(vestido, avisos) {
  vestido.jaVirouRoupa = true;
  vestido.mob.modelo.visible = false;
  vestido.mob.modelo.scale.setScalar(vestido.mob.escalaNaMao);
  avisos.trocarCorpo(vestido.mob.idDoTipo, vestido.mob.ehDourado);
}

// A cada quadro, depois do tapa e dos arremessos. avisos: { trocarCorpo(tipo ou null, ehDourado) }: a tela monta o
// corpo com a roupa e solta o "puf"
export function atualizarBichoDeRoupa(combate, jogador, segundos, avisos) {
  if (combate.esperaDasPincas > 0) combate.esperaDasPincas -= segundos;
  if (combate.esperaDaSegundaPinca > 0) combate.esperaDaSegundaPinca -= segundos;
  const vestido = combate.bichoVestido;
  if (!vestido) return;
  // O mapa recomeçou: o bicho voltou para casa
  if (!vestido.mob.capturado) {
    despirBicho(combate, avisos);
    return;
  }
  vestido.tempo += segundos;
  if (!vestido.jaVirouRoupa) {
    const fracao = Math.min(1, vestido.tempo / DURACAO_DO_PULO);
    const { x, y, z } = jogador.modelo.position;
    vestido.mob.modelo.visible = true;
    vestido.mob.posicionarPego(
      vestido.deX + (x - vestido.deX) * fracao,
      vestido.deY + (y + ALTURA_DA_CABECA - vestido.deY) * fracao + 4 * ALTURA_DO_PULO * fracao * (1 - fracao),
      vestido.deZ + (z - vestido.deZ) * fracao, jogador.anguloDoCorpo,
    );
    vestido.mob.modelo.scale.setScalar(vestido.mob.escalaNaMao * (1 + (TAMANHO_AO_CAIR - 1) * fracao));
    if (fracao >= 1) virarRoupa(vestido, avisos);
  }
  const doPuf = Math.min(1, (vestido.tempo - DURACAO_DO_PULO) / DURACAO_DO_PUF);
  const tamanho = vestido.jaVirouRoupa ? Math.min(1, doPuf * 2.2) + Math.sin(doPuf * Math.PI) * SOBRA_DO_PUF * (1 - doPuf) : 0;
  animarRoupaDeBicho(jogador.juntas.roupaDeBicho, segundos, tamanho);
  voltarParaAMao(combate, jogador, segundos, avisos);
}

// Depois de jogar o bicho da mão ou de ele se gastar (mobPego.js liga a espera)
function voltarParaAMao(combate, jogador, segundos, avisos) {
  if (combate.esperaDaRoupa === null) return;
  if (combate.mobPego) {
    combate.esperaDaRoupa = null; // pegou outro antes
    return;
  }
  combate.esperaDaRoupa -= segundos;
  if (combate.esperaDaRoupa > 0 || !combate.bichoVestido.jaVirouRoupa || combate.tapa || !combate.estaEmModoDeAtaque || combate.tempoAtordoado > 0 || combate.empurrao) return;
  combate.esperaDaRoupa = null;
  const { mob, golpesUsados } = despirBicho(combate, avisos);
  mob.modelo.visible = true;
  porNaMao(combate, jogador, mob, golpesUsados);
}
