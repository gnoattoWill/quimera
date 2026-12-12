// Árvore de combos (versão 0.20.17; 8 animações base na 0.20.19, decisão do dono): grafo de
// nós, só dados + uma máquina pequena. Ainda não ligada ao combate.js (GDD 9.4.1).
//
// Inputs: TAP, HOLD, UP, DOWN. Uma transição pode pedir uma variante:
//   _RAPIDO: o input chegou antes de no.rapidoAte (ex.: TAP cedo no 2º golpe = rota veloz)
//   _AR / _CHAO: o personagem está no ar / no chão quando a troca acontece
// Nó: id, anim_id (1 a 8, ANIMACOES_BASE; null = parado e pulo, que usam o movimento normal),
// mirror (espelha a animação no eixo X: corte da direita para a esquerda), speed (velocidade
// da animação: os tempos da animação base são divididos por ela), scale (tamanho do rastro/arma
// na tela), arc_angle (graus do leque da hitbox; 0 = não acerta), alcance (m), dano (x o da
// arma), impulso {frente, cima} (m/s), janela (s depois do fim para continuar) e transicoes
// {input: idDoProximo}. Calculados: duracao, impactos, cancela (da animação base / speed).
// Extras opcionais: impactos próprios (em segundos da animação base), rapidoAte, ateOChao
// (o 1º impacto espera pousar), empurrao, lancaAlvo, quebraGuarda, manterAltura.
// Os nomes anim_id/mirror/speed/scale/arc_angle seguem os das animações (Blender).

export const BUFFER_DE_INPUT = 0.25; // segundos que um input espera a hora de valer

// As 8 animações base: nome do clipe e tempos em velocidade 1 (duração, impactos e a partir de
// quando aceita o próximo golpe)
export const ANIMACOES_BASE = {
  1: { nome: 'slash_basic', duracao: 0.32, impactos: [0.12], cancela: 0.18 }, // corte horizontal base
  2: { nome: 'slash_wide', duracao: 0.4, impactos: [0.15], cancela: 0.22 }, // corte amplo
  3: { nome: 'thrust', duracao: 0.42, impactos: [0.16], cancela: 0.24 }, // estocada
  4: { nome: 'spin', duracao: 0.42, impactos: [0.16], cancela: 0.22 }, // giro 360
  5: { nome: 'heavy_slam', duracao: 0.65, impactos: [0.3], cancela: 0.4 }, // golpe pesado
  6: { nome: 'uppercut', duracao: 0.5, impactos: [0.18], cancela: 0.28 }, // corte ascendente
  7: { nome: 'air_slash', duracao: 0.32, impactos: [0.12], cancela: 0.18 }, // corte no ar
  8: { nome: 'dive_slide', duracao: 0.4, impactos: [0.05], cancela: 0.12 }, // mergulho/deslize
};

// Monta um nó: valores comuns + o que o nó muda; os tempos vêm da animação base / speed
function criarNo(id, anim_id, extras = {}) {
  const no = {
    id, anim_id, mirror: false, speed: 1, scale: 1, arc_angle: 120, alcance: 1.4, dano: 1,
    impulso: { frente: 0.3, cima: 0 }, janela: 0.35, transicoes: {},
    ...extras,
  };
  const base = ANIMACOES_BASE[anim_id];
  if (base) {
    no.anim = base.nome;
    no.duracao = base.duracao / no.speed;
    no.impactos = (extras.impactos || base.impactos).map((tempo) => tempo / no.speed);
    // Nunca troca de golpe antes do último impacto (golpes de 2 acertos)
    no.cancela = Math.max((extras.cancela ?? base.cancela) / no.speed, no.impactos[no.impactos.length - 1] ?? 0);
  }
  return no;
}

const SEM_HITBOX = { arc_angle: 0, alcance: 0, dano: 0 };
const FINAL = { janela: 0 }; // último golpe da rota: volta ao parado logo depois

const NOS = [
  // Parado e pulo: sem animação de golpe (usam a guarda e o pulo de sempre)
  criarNo('parado', null, {
    ...SEM_HITBOX, duracao: 0, impactos: [], cancela: 0, janela: Infinity,
    transicoes: { TAP: 'base1', HOLD: 'quebraGuarda1', UP: 'pulo', DOWN_CHAO: 'deslize', DOWN_AR: 'mergulho' },
  }),
  // 1. Base: esq->dir > dir->esq (espelhado) > amplo > amplo final
  criarNo('base1', 1, { transicoes: { TAP: 'base2', HOLD: 'avanco1' } }),
  criarNo('base2', 1, { mirror: true, rapidoAte: 0.16, transicoes: { TAP_RAPIDO: 'veloz1', TAP: 'base3', HOLD: 'finalizador', UP: 'lancador' } }),
  criarNo('base3', 2, { speed: 1.05, scale: 1.1, arc_angle: 170, alcance: 1.6, dano: 1.2, transicoes: { TAP: 'base4' } }),
  criarNo('base4', 2, { ...FINAL, mirror: true, speed: 0.8, scale: 1.3, arc_angle: 180, alcance: 1.8, dano: 1.6 }),
  // 2. Veloz (TAP cedo no 2º golpe): X rápido > giro > estocada longa
  criarNo('veloz1', 1, { speed: 1.35, impactos: [0.11, 0.19], arc_angle: 120, dano: 0.8, transicoes: { TAP: 'veloz2' } }),
  criarNo('veloz2', 4, { speed: 1.4, arc_angle: 360, alcance: 1.6, transicoes: { TAP: 'veloz3' } }),
  criarNo('veloz3', 3, { ...FINAL, speed: 0.93, scale: 1.4, arc_angle: 40, alcance: 2.8, dano: 1.5, impulso: { frente: 4, cima: 0 } }),
  // 3. Finalizador: TAP > TAP > HOLD (pesado horizontal + empurrão)
  criarNo('finalizador', 5, { ...FINAL, scale: 1.3, arc_angle: 200, alcance: 1.8, dano: 2, empurrao: 6 }),
  // 4. Avanço: TAP > HOLD (estocada) > TAP (giro com impulso)
  criarNo('avanco1', 3, { scale: 1.2, arc_angle: 40, alcance: 2.4, dano: 1.3, impulso: { frente: 6, cima: 0 }, transicoes: { TAP: 'avanco2' } }),
  criarNo('avanco2', 4, { ...FINAL, speed: 0.93, arc_angle: 360, alcance: 1.6, dano: 1.4, impulso: { frente: 3, cima: 0 } }),
  // 5. Quebra-guarda: HOLD lento > TAP > TAP (2 rápidos)
  criarNo('quebraGuarda1', 5, { speed: 0.8, arc_angle: 90, alcance: 1.6, dano: 1.5, quebraGuarda: true, transicoes: { TAP: 'quebraGuarda2' } }),
  criarNo('quebraGuarda2', 1, { speed: 1.25, dano: 0.9, transicoes: { TAP: 'quebraGuarda3' } }),
  criarNo('quebraGuarda3', 1, { ...FINAL, mirror: true, speed: 0.9, impactos: [0.07, 0.18], dano: 0.8 }),
  // 6. Aéreo: TAP > TAP > UP (pulo raso lança o alvo) > DOWN (mergulho em área)
  criarNo('lancador', 6, { speed: 1.25, dano: 1.1, impulso: { frente: 0.5, cima: 5 }, impactos: [0.12], lancaAlvo: 6, transicoes: { DOWN: 'mergulhoEmArea' } }),
  criarNo('mergulhoEmArea', 8, { ...FINAL, scale: 1.4, arc_angle: 360, alcance: 2.2, dano: 1.8, impulso: { frente: 0, cima: -14 }, ateOChao: true }),
  // 7. Flutuante: UP > TAP > TAP (aéreos mantêm altura) > DOWN (descida diagonal)
  criarNo('pulo', null, {
    ...SEM_HITBOX, impulso: { frente: 0, cima: 7.8 }, duracao: 0.25, impactos: [], cancela: 0.08, janela: 0.6,
    transicoes: { TAP: 'aereo1', HOLD: 'roda' },
  }),
  criarNo('aereo1', 7, { manterAltura: true, transicoes: { TAP: 'aereo2' } }),
  criarNo('aereo2', 7, { mirror: true, manterAltura: true, transicoes: { DOWN: 'descidaDiagonal' } }),
  criarNo('descidaDiagonal', 8, { ...FINAL, speed: 1.15, arc_angle: 120, alcance: 1.8, dano: 1.5, impulso: { frente: 5, cima: -10 }, ateOChao: true }),
  // 8. Aterrissagem: DOWN no ar (mergulho) > HOLD ao pousar (corte ascendente amplo)
  criarNo('mergulho', 8, { scale: 1.3, arc_angle: 360, alcance: 2.2, dano: 1.6, impulso: { frente: 0, cima: -14 }, ateOChao: true, janela: 0.4, transicoes: { HOLD_CHAO: 'corteAscendente' } }),
  criarNo('corteAscendente', 6, { ...FINAL, speed: 0.9, scale: 1.3, arc_angle: 200, alcance: 1.8, dano: 1.8, impulso: { frente: 0, cima: 2 } }),
  // 9. Esquiva: DOWN no chão (deslize) > TAP (rasteiro) > TAP (recuperação)
  criarNo('deslize', 8, { ...SEM_HITBOX, speed: 1.15, impactos: [], cancela: 0.23, impulso: { frente: 7, cima: 0 }, transicoes: { TAP: 'corteRasteiro' } }),
  criarNo('corteRasteiro', 2, { speed: 1.25, scale: 0.9, arc_angle: 140, alcance: 1.6, transicoes: { TAP: 'recuperacao' } }),
  criarNo('recuperacao', 6, { ...FINAL, speed: 1.25, scale: 0.9, dano: 1.1 }),
  // 10. Roda: UP > HOLD (giro 360 vertical descendo)
  criarNo('roda', 4, { ...FINAL, speed: 0.85, impactos: [0.04, 0.17], arc_angle: 360, alcance: 1.6, dano: 1.7, impulso: { frente: 2, cima: -6 }, ateOChao: true }),
];

export const ARVORE_DE_COMBOS = Object.fromEntries(NOS.map((no) => [no.id, no]));

// Lista os problemas da árvore: transição para nó que não existe, anim_id fora de 1 a 8
// (vazia = árvore ok)
export function validarArvore(arvore = ARVORE_DE_COMBOS) {
  const erros = [];
  for (const no of Object.values(arvore)) {
    if (no.anim_id !== null && !ANIMACOES_BASE[no.anim_id]) erros.push(no.id + ' anim_id ' + no.anim_id);
    for (const [input, destino] of Object.entries(no.transicoes)) if (!arvore[destino]) erros.push(no.id + ' ' + input + ' → ' + destino);
  }
  return erros;
}

// Máquina: receber(input) guarda o input no buffer; atualizar(segundos, { noAr }) avança o
// tempo, dispara os impactos e troca de nó. eventos: aoEntrar(no), aoImpacto(no, indice).
export function criarMaquinaDeCombos(arvore = ARVORE_DE_COMBOS, eventos = {}) {
  const maquina = { no: arvore.parado, tempo: 0, proximoImpacto: 0, buffer: null };

  function entrar(no) {
    maquina.no = no;
    maquina.tempo = 0;
    maquina.proximoImpacto = 0;
    eventos.aoEntrar?.(no);
  }

  // Ordem das chaves: _RAPIDO, depois _AR/_CHAO, depois o input puro
  function acharDestino(no, entrada, estaNoAr) {
    const chaves = [entrada.input + (estaNoAr ? '_AR' : '_CHAO'), entrada.input];
    if (entrada.ehRapido) chaves.unshift(entrada.input + '_RAPIDO');
    const chave = chaves.find((nome) => no.transicoes[nome]);
    return chave ? arvore[no.transicoes[chave]] : null;
  }

  // O nó tem esse input só em outra situação (ex.: HOLD_CHAO ainda no ar): vale esperar
  function temVarianteEsperando(no, input) {
    return Object.keys(no.transicoes).some((nome) => nome === input + '_AR' || nome === input + '_CHAO');
  }

  maquina.receber = (input) => {
    const no = maquina.no;
    maquina.buffer = { input, idade: 0, ehRapido: no.rapidoAte !== undefined && maquina.tempo < no.rapidoAte };
  };

  maquina.atualizar = (segundos, contexto = {}) => {
    const no = maquina.no;
    maquina.tempo += segundos;
    // ateOChao: o primeiro impacto (a pancada) espera pousar
    if (no.ateOChao && contexto.noAr && no.impactos.length) maquina.tempo = Math.min(maquina.tempo, no.impactos[0] - 0.001);
    while (maquina.proximoImpacto < no.impactos.length && maquina.tempo >= no.impactos[maquina.proximoImpacto]) {
      eventos.aoImpacto?.(no, maquina.proximoImpacto);
      maquina.proximoImpacto += 1;
    }

    const entrada = maquina.buffer;
    if (entrada) {
      entrada.idade += segundos;
      if (entrada.idade > BUFFER_DE_INPUT) maquina.buffer = null;
      else if (maquina.tempo >= no.cancela) {
        const destino = acharDestino(no, entrada, contexto.noAr);
        if (destino) {
          maquina.buffer = null;
          entrar(destino);
          return;
        }
        if (!temVarianteEsperando(no, entrada.input)) {
          // Sem transição: volta para parado e o input tenta começar uma rota nova
          maquina.buffer = null;
          const destinoDoParado = acharDestino(arvore.parado, { input: entrada.input }, contexto.noAr);
          entrar(destinoDoParado || arvore.parado);
          return;
        }
      }
    }
    // Janela expirou: volta para parado
    if (no !== arvore.parado && maquina.tempo >= no.duracao + no.janela) entrar(arvore.parado);
  };

  return maquina;
}

// Rotas nomeadas (para o painel do treino): a sequência de nós a partir do parado
export const ROTAS_DE_COMBOS = [
  { nome: 'Base', nos: ['base1', 'base2', 'base3', 'base4'] },
  { nome: 'Veloz', nos: ['base1', 'base2', 'veloz1', 'veloz2', 'veloz3'] },
  { nome: 'Finalizador', nos: ['base1', 'base2', 'finalizador'] },
  { nome: 'Avanço', nos: ['base1', 'avanco1', 'avanco2'] },
  { nome: 'Quebra-guarda', nos: ['quebraGuarda1', 'quebraGuarda2', 'quebraGuarda3'] },
  { nome: 'Aéreo', nos: ['base1', 'base2', 'lancador', 'mergulhoEmArea'] },
  { nome: 'Flutuante', nos: ['pulo', 'aereo1', 'aereo2', 'descidaDiagonal'] },
  { nome: 'Aterrissagem', nos: ['mergulho', 'corteAscendente'] },
  { nome: 'Esquiva', nos: ['deslize', 'corteRasteiro', 'recuperacao'] },
  { nome: 'Roda', nos: ['pulo', 'roda'] },
];

// Input de cada passo da rota (a chave da transição: 'TAP', 'TAP_RAPIDO', 'DOWN_AR'...)
export function listarInputsDaRota(rota, arvore = ARVORE_DE_COMBOS) {
  let anterior = arvore.parado;
  return rota.nos.map((id) => {
    const chave = Object.keys(anterior.transicoes).find((nome) => anterior.transicoes[nome] === id);
    anterior = arvore[id];
    return chave;
  });
}
