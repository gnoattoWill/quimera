// O grande desenho de tiros da fase final do Crocodilo-marinho (versão 1.0.50, pedido do dono: "faça mais elementos de bullet
// hell no jogo") e o molde dele (criarEstadoDoDesenho). Os dos outros chefes saíram com os golpes novos (1.2.12 e 1.2.13).
// GÊISERES DE LAMA: cada poça estoura uma roda, uma depois da outra. Escapa-se ficando longe das poças.
// O primeiro ataque depois da fúria é sempre o desenho; depois ele volta de vez em quando. Todos
// têm aviso, vãos e tiros lentos (ROGUELITE.md, 4.0), e um bicho jogado estoura os que estão na tela.
import { mudarDeEstadoDoChefe, medirAteOJogador, virarChefePara } from './chefes.js';

// ===== Valores para ajustar testando =====
const CHANCE_DO_DESENHO = 0.35; // a cada ataque da fase final (nunca duas vezes seguidas)
const VELOCIDADE_DE_VIRAR = 3; // radianos por segundo, no aviso
const GEISER = { tiros: 5, velocidade: 2.3, longeDoJogador: 2 };
// ========================================

const medirDistancia = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Hora do desenho? (perguntar uma vez a cada escolha de ataque da fase final)
export function ehHoraDoDesenho(chefe) {
  const vaiDesenhar = !chefe.jaDesenhou || (!chefe.acabouDeDesenhar && Math.random() < CHANCE_DO_DESENHO);
  chefe.jaDesenhou = true;
  chefe.acabouDeDesenhar = vaiDesenhar;
  return vaiDesenhar;
}

// Um estado só: o aviso e, depois, "vezes" batidas a cada "intervalo" segundos.
// opcoes: { nome, aviso, vezes, intervalo, descanso, preparar?(chefe), soltar(chefe, vez),
//   avisar?(chefe, fracao), aCadaQuadro?(chefe, segundos) (depois do aviso), posarAviso,
//   posar (a pose, ou uma função que a escreve em chefe.poseAlvo), lerProximo() }
export function criarEstadoDoDesenho({ nome, aviso, vezes, intervalo, descanso = 0.6, preparar, avisar, aCadaQuadro, soltar }, { posarAviso, posar, lerProximo }) {
  return {
    nome,
    entrar(chefe) {
      chefe.dados.batidas = 0;
      chefe.contexto.efeitos.ronco();
      preparar?.(chefe);
    },
    atualizar(chefe, segundos) {
      const { dados } = chefe;
      const tempo = chefe.tempoNoEstado - aviso;
      if (tempo < 0) {
        virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
        Object.assign(chefe.poseAlvo, posarAviso);
        chefe.poseAlvo.tremor = chefe.tempoNoEstado > aviso * 0.5 ? 1 : 0;
        avisar?.(chefe, chefe.tempoNoEstado / aviso);
        return;
      }
      if (typeof posar === 'function') posar(chefe);
      else Object.assign(chefe.poseAlvo, posar);
      aCadaQuadro?.(chefe, segundos);
      if (dados.batidas < vezes && tempo >= dados.batidas * intervalo) {
        soltar(chefe, dados.batidas);
        dados.batidas += 1;
      }
      if (tempo >= (vezes - 1) * intervalo + descanso) mudarDeEstadoDoChefe(chefe, lerProximo());
    },
  };
}
// ----- Crocodilo-marinho: as poças estouram -----
export const criarGeiseresDeLama = (poses) => criarEstadoDoDesenho({
  nome: 'geiseresDeLama', aviso: 1.1, vezes: 5, intervalo: 0.8, descanso: 0.8,
  preparar(chefe) {
    chefe.dados.primeira = Math.floor(Math.random() * chefe.contexto.pocas.length);
    chefe.dados.avisadas = 0;
  },
  // As poças fumegam, uma por uma
  avisar(chefe, fracao) {
    const { pocas, efeitos } = chefe.contexto;
    if (chefe.dados.avisadas >= pocas.length || fracao < chefe.dados.avisadas / pocas.length) return;
    const poca = pocas[(chefe.dados.primeira + chefe.dados.avisadas) % pocas.length];
    chefe.dados.avisadas += 1;
    efeitos.poeira(poca.x, 0.2, poca.z, 0.9);
    efeitos.respingo();
  },
  soltar(chefe, vez) {
    const { pocas, efeitos, projeteis, posicaoDoJogador } = chefe.contexto;
    // Com o jogador em cima, esta poça não estoura: vai a seguinte
    let poca = chefe;
    for (let i = 0; i < pocas.length; i++) {
      const candidata = pocas[(chefe.dados.primeira + vez + i) % pocas.length];
      if (medirDistancia(candidata, posicaoDoJogador) < GEISER.longeDoJogador) continue;
      poca = candidata;
      break;
    }
    projeteis.soltarRoda('lama', poca.x, poca.z, GEISER.tiros, GEISER.velocidade, vez * 0.45, 0.4);
    efeitos.poeira(poca.x, 0.4, poca.z, 1.3);
    efeitos.respingo(true);
    efeitos.tremer(0.1);
  },
}, poses);
