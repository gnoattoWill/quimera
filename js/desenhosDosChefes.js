// Os grandes desenhos de tiros da fase final de cada chefe (versão 1.0.50, pedido do dono: "faça
// mais elementos de bullet hell no jogo"). Um por chefe, com o tiro dele (projeteis.js), menos a Tamarutaca, que tem
// só 4 ataques. Desde a versão 1.3.0 só há o da Moreia:
//
// Chefe      | Desenho                                                             | Como se escapa
// Moreia     | FLOR DE BRASAS: pétalas que se abrem para os dois lados             | entre as pétalas
//
// O primeiro ataque depois da fúria é sempre o desenho; depois ele volta de vez em quando. Todos
// têm aviso, vãos e tiros lentos (ROGUELITE.md, 4.0), e um bicho jogado estoura os que estão na tela.
import { mudarDeEstadoDoChefe, medirAteOJogador, virarChefePara } from './chefes.js';

// ===== Valores para ajustar testando =====
const CHANCE_DO_DESENHO = 0.35; // a cada ataque da fase final (nunca duas vezes seguidas)
const VELOCIDADE_DE_VIRAR = 3; // radianos por segundo, no aviso
const FLOR = { petalas: 5, velocidade: 2.5, curva: 0.42 };
// ========================================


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
// O barulho e o tranco de cada batida
function baterNoChao(chefe, tremor = 0.12) {
  const { efeitos } = chefe.contexto;
  efeitos.projeteis();
  efeitos.tremer(tremor);
}

// ----- Moreia: pétalas que se abrem para os dois lados -----
export const criarFlorDeBrasas = (poses) => criarEstadoDoDesenho({
  nome: 'florDeBrasas', aviso: 0.7, vezes: 4, intervalo: 0.9, descanso: 0.9,
  soltar(chefe, vez) {
    const giro = chefe.angulo + (vez % 2 ? 0 : Math.PI / FLOR.petalas);
    for (const lado of [-1, 1]) chefe.contexto.projeteis.soltarRoda('brasa', chefe.x, chefe.z, FLOR.petalas, FLOR.velocidade, giro, 0.6, lado * FLOR.curva);
    baterNoChao(chefe, 0.08);
  },
}, poses);
