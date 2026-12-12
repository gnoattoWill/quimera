// Árvore de combos (versão 0.20.17, decisão do dono): grafo de nós, só dados + uma máquina
// pequena. Ainda não ligada ao combate.js (GDD 9.5).
//
// Inputs: TAP, HOLD, UP, DOWN. Uma transição pode pedir uma variante:
//   _RAPIDO: o input chegou antes de no.rapidoAte (ex.: TAP cedo no 2º golpe = rota veloz)
//   _AR / _CHAO: o personagem está no ar / no chão quando a troca acontece
// Nó: id, anim, hitbox {angulo (graus, leque total), alcance (m)} ou null, dano (x o dano da
// arma), impulso {frente, cima} (m/s), duracao, impactos (s), cancela (a partir de quando aceita
// o próximo), janela (s depois do fim para continuar), transicoes {input: idDoProximo}.
// Extras opcionais: rapidoAte, ateOChao (o 1º impacto espera pousar), empurrao (m/s no alvo),
// lancaAlvo (m/s para cima no alvo), quebraGuarda, manterAltura.

export const BUFFER_DE_INPUT = 0.25; // segundos que um input espera a hora de valer

// Atalho para montar um nó com os valores comuns
function criarNo(id, anim, hitbox, dano, extras = {}) {
  return {
    id, anim, hitbox, dano,
    impulso: { frente: 0.3, cima: 0 },
    duracao: 0.32, impactos: [0.12], cancela: 0.18, janela: 0.35,
    transicoes: {},
    ...extras,
  };
}

const LEQUE = { angulo: 120, alcance: 1.4 };
const AMPLO = { angulo: 170, alcance: 1.6 };
const GIRO = { angulo: 360, alcance: 1.6 };
const ESTOCADA = { angulo: 40, alcance: 2.4 };

const NOS = [
  criarNo('parado', 'guarda', null, 0, {
    duracao: 0, impactos: [], cancela: 0, janela: Infinity,
    transicoes: { TAP: 'base1', HOLD: 'quebraGuarda1', UP: 'pulo', DOWN_CHAO: 'deslize', DOWN_AR: 'mergulho' },
  }),
  // 1. Base: esq->dir > dir->esq > amplo > amplo final (reseta)
  criarNo('base1', 'corteEsquerdaDireita', LEQUE, 1, { transicoes: { TAP: 'base2', HOLD: 'avanco1' } }),
  criarNo('base2', 'corteDireitaEsquerda', LEQUE, 1, {
    rapidoAte: 0.16,
    transicoes: { TAP_RAPIDO: 'veloz1', TAP: 'base3', HOLD: 'finalizador', UP: 'lancador' },
  }),
  criarNo('base3', 'corteAmplo', AMPLO, 1.2, { duracao: 0.38, transicoes: { TAP: 'base4' } }),
  criarNo('base4', 'corteAmploFinal', { angulo: 180, alcance: 1.8 }, 1.6, { duracao: 0.5, impactos: [0.2], janela: 0 }),
  // 2. Veloz (TAP cedo no 2º golpe): X rápido > giro > estocada longa
  criarNo('veloz1', 'corteEmX', LEQUE, 0.8, { duracao: 0.24, impactos: [0.08, 0.14], cancela: 0.14, transicoes: { TAP: 'veloz2' } }),
  criarNo('veloz2', 'giro', GIRO, 1, { duracao: 0.3, cancela: 0.16, transicoes: { TAP: 'veloz3' } }),
  criarNo('veloz3', 'estocadaLonga', { angulo: 40, alcance: 2.8 }, 1.5, { impulso: { frente: 4, cima: 0 }, duracao: 0.45, impactos: [0.16], janela: 0 }),
  // 3. Finalizador: TAP > TAP > HOLD
  criarNo('finalizador', 'horizontalPesado', { angulo: 200, alcance: 1.8 }, 2, { duracao: 0.65, impactos: [0.3], empurrao: 6, janela: 0 }),
  // 4. Avanço: TAP > HOLD > TAP
  criarNo('avanco1', 'estocadaFrente', ESTOCADA, 1.3, { impulso: { frente: 6, cima: 0 }, duracao: 0.42, impactos: [0.16], cancela: 0.26, transicoes: { TAP: 'avanco2' } }),
  criarNo('avanco2', 'giroComImpulso', GIRO, 1.4, { impulso: { frente: 3, cima: 0 }, duracao: 0.45, impactos: [0.18], janela: 0 }),
  // 5. Quebra-guarda: HOLD lento > TAP > TAP (2 rápidos)
  criarNo('quebraGuarda1', 'golpeLento', { angulo: 90, alcance: 1.6 }, 1.5, { duracao: 0.8, impactos: [0.45], cancela: 0.55, quebraGuarda: true, transicoes: { TAP: 'quebraGuarda2' } }),
  criarNo('quebraGuarda2', 'corteRapido', LEQUE, 0.9, { duracao: 0.26, cancela: 0.14, transicoes: { TAP: 'quebraGuarda3' } }),
  criarNo('quebraGuarda3', 'doisCortesRapidos', LEQUE, 0.8, { duracao: 0.36, impactos: [0.08, 0.2], janela: 0 }),
  // 6. Aéreo: TAP > TAP > UP (pulo raso lança o alvo) > DOWN (mergulho em área)
  criarNo('lancador', 'puloRasoAscendente', LEQUE, 1.1, { impulso: { frente: 0.5, cima: 5 }, duracao: 0.4, impactos: [0.1], lancaAlvo: 6, transicoes: { DOWN: 'mergulhoEmArea' } }),
  criarNo('mergulhoEmArea', 'mergulho', { angulo: 360, alcance: 2.2 }, 1.8, { impulso: { frente: 0, cima: -14 }, duracao: 0.4, impactos: [0.05], ateOChao: true, janela: 0 }),
  // 7. Flutuante: UP > TAP > TAP (mantêm altura) > DOWN (descida diagonal)
  criarNo('pulo', 'pulo', null, 0, { impulso: { frente: 0, cima: 7.8 }, duracao: 0.25, impactos: [], cancela: 0.08, janela: 0.6, transicoes: { TAP: 'aereo1', HOLD: 'roda' } }),
  criarNo('aereo1', 'corteAereo', LEQUE, 1, { manterAltura: true, transicoes: { TAP: 'aereo2' } }),
  criarNo('aereo2', 'corteAereoVolta', LEQUE, 1, { manterAltura: true, transicoes: { DOWN: 'descidaDiagonal' } }),
  criarNo('descidaDiagonal', 'descidaDiagonal', { angulo: 120, alcance: 1.8 }, 1.5, { impulso: { frente: 5, cima: -10 }, duracao: 0.35, impactos: [0.05], ateOChao: true, janela: 0 }),
  // 8. Aterrissagem: DOWN no ar (mergulho) > HOLD ao pousar (corte ascendente amplo)
  criarNo('mergulho', 'mergulho', { angulo: 360, alcance: 2.2 }, 1.6, { impulso: { frente: 0, cima: -14 }, duracao: 0.4, impactos: [0.05], ateOChao: true, cancela: 0.05, janela: 0.4, transicoes: { HOLD_CHAO: 'corteAscendente' } }),
  criarNo('corteAscendente', 'corteAscendenteAmplo', { angulo: 200, alcance: 1.8 }, 1.8, { impulso: { frente: 0, cima: 2 }, duracao: 0.55, impactos: [0.22], janela: 0 }),
  // 9. Esquiva: DOWN no chão (deslize) > TAP (rasteiro) > TAP (recuperação)
  criarNo('deslize', 'deslize', null, 0, { impulso: { frente: 7, cima: 0 }, duracao: 0.35, impactos: [], cancela: 0.2, transicoes: { TAP: 'corteRasteiro' } }),
  criarNo('corteRasteiro', 'corteRasteiro', { angulo: 140, alcance: 1.6 }, 1, { transicoes: { TAP: 'recuperacao' } }),
  criarNo('recuperacao', 'cortandoAoLevantar', LEQUE, 1.1, { duracao: 0.4, impactos: [0.15], janela: 0 }),
  // 10. Roda: UP > HOLD (giro 360 vertical descendo)
  criarNo('roda', 'giroVerticalDescendo', GIRO, 1.7, { impulso: { frente: 2, cima: -6 }, duracao: 0.5, impactos: [0.05, 0.2], ateOChao: true, janela: 0 }),
];

export const ARVORE_DE_COMBOS = Object.fromEntries(NOS.map((no) => [no.id, no]));

// Lista as transições que apontam para um nó que não existe (vazia = árvore ok)
export function validarArvore(arvore = ARVORE_DE_COMBOS) {
  const erros = [];
  for (const no of Object.values(arvore)) {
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
