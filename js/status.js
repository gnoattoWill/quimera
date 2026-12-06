// Efeitos de status (GDD 9.5, etapa 17): fogo, veneno e paralisia.
// - Fogo: dano rápido por poucos segundos.
// - Veneno: dano lento por mais tempo.
// - Paralisia: não anda nem ataca por um instante.
// Valem para o jogador (este arquivo guarda o estado dele) e para os inimigos (o combate
// cuida do dano em pulsos deles, como o sangramento do corte; a paralisia chama alvo.paralisar).
// Pegar o mesmo status de novo não soma: só volta o tempo para o começo.

// ===== Valores para ajustar testando [PROPOSTA] =====
// duracao e intervalo em segundos. danoNoJogador: dano de cada pulso no jogador.
// proporcaoDoGolpe: nos inimigos (status vindo da arma), o total dos pulsos é essa fração
// do dano do golpe que causou o status.
export const TIPOS_DE_STATUS = {
  fogo: { nome: 'Fogo', icone: '🔥', duracao: 3, intervalo: 0.5, danoNoJogador: 4, proporcaoDoGolpe: 0.3 },
  veneno: { nome: 'Veneno', icone: '☠️', duracao: 8, intervalo: 1, danoNoJogador: 2, proporcaoDoGolpe: 0.4 },
  paralisia: { nome: 'Paralisia', icone: '⚡', duracao: 1, intervalo: 0, danoNoJogador: 0, proporcaoDoGolpe: 0 },
};
// ====================================================

export const ORDEM_DOS_STATUS = ['fogo', 'veneno', 'paralisia'];

// Estado dos status do jogador: quanto tempo falta de cada um e quanto falta para o próximo pulso
export function criarStatusDoJogador() {
  const status = {};
  for (const tipo of ORDEM_DOS_STATUS) status[tipo] = { tempoQueFalta: 0, tempoAteOPulso: 0 };
  return status;
}

export function aplicarStatus(status, tipo) {
  const regras = TIPOS_DE_STATUS[tipo];
  if (!regras) return;
  const estado = status[tipo];
  if (estado.tempoQueFalta <= 0) estado.tempoAteOPulso = regras.intervalo; // primeiro pulso depois de um intervalo
  estado.tempoQueFalta = regras.duracao;
}

export function limparStatus(status) {
  for (const tipo of ORDEM_DOS_STATUS) status[tipo].tempoQueFalta = 0;
}

export function estaComStatus(status, tipo) {
  return status[tipo].tempoQueFalta > 0;
}

// Passa o tempo. A cada pulso de dano chama aoPulsar(dono, tipo, dano)
// (dono: quem está com os status, passado de volta para não criar função no loop).
export function atualizarStatus(status, segundosDesdeUltimoQuadro, aoPulsar, dono) {
  for (const tipo of ORDEM_DOS_STATUS) {
    const estado = status[tipo];
    if (estado.tempoQueFalta <= 0) continue;
    estado.tempoQueFalta -= segundosDesdeUltimoQuadro;
    const regras = TIPOS_DE_STATUS[tipo];
    if (regras.danoNoJogador <= 0) continue;
    estado.tempoAteOPulso -= segundosDesdeUltimoQuadro;
    if (estado.tempoAteOPulso <= 0) {
      estado.tempoAteOPulso += regras.intervalo;
      aoPulsar(dono, tipo, regras.danoNoJogador);
    }
  }
}
