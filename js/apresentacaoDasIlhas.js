// Apresentação das ilhas novas (versão 1.1.6, pedido do dono; 1 segundo a mais na 1.1.7). Usa a cena de cinema dos
// inimigos (apresentacaoDoMob.js): a câmera voa até a ilha da esquerda, que rompe o mar, e desliza até a da direita.
// Sem texto desde a versão 1.1.9 (pedido do dono): o nome e o prêmio ficam só na placa. Um toque pula.
// Quem mexe na câmera e nos espirros é telaDeMissao.js; aqui ficam os tempos.

// ===== Valores para ajustar testando (segundos) =====
export const RAPIDEZ_DA_CENA = 1.5; // versão 1.1.43 (pedido do dono: 50% mais rápida): os tempos abaixo passam 1,5 vez mais depressa
const IMPACTO = 0.6; // a ilha rompe a água
const ATE_A_SEGUNDA = 1.15; // depois do impacto, a câmera vai para a outra, que rompe a água...
const ATE_O_SEGUNDO_IMPACTO = 0.2; // ...logo em seguida
const PARA_OLHAR = [1.85, 1.45]; // depois do último impacto: com uma ilha, com duas
const VOLTA_DA_CAMERA = 0.35;
const TEMPO_SEM_PULAR = 0.5; // quem ainda está batendo não pula a cena sem querer
// ====================================================

export const COMECO_DA_SEGUNDA_ILHA = IMPACTO + ATE_A_SEGUNDA;
const IMPACTO_DA_SEGUNDA_ILHA = COMECO_DA_SEGUNDA_ILHA + ATE_O_SEGUNDO_IMPACTO;
export const lerImpactoDaIlha = (i) => (i === 0 ? IMPACTO : IMPACTO_DA_SEGUNDA_ILHA);

// Os tempos da cena para uma ou duas ilhas (comecarApresentacao)
export function medirTemposDaCena(quantasIlhas) {
  const comecoDaSaida = lerImpactoDaIlha(quantasIlhas - 1) + PARA_OLHAR[quantasIlhas - 1];
  return { momentoDoImpacto: IMPACTO, comecoDaSaida, duracao: comecoDaSaida + VOLTA_DA_CAMERA };
}

// Um toque: a câmera já começa a voltar
export function pularParaASaida(apresentacao) {
  if (apresentacao.tempo > TEMPO_SEM_PULAR) apresentacao.tempo = Math.max(apresentacao.tempo, apresentacao.comecoDaSaida);
}
