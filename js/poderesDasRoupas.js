// Os poderes dos bichos vestidos (versão 1.0.72, pedido do dono; ROGUELITE 5). Só as contas: quem veste e
// tira é o bichoDeRoupa.js, e quem usa cada poder está ao lado do número.
//   Peixe: ataca mais rápido | Caranguejo: segura 1 golpe | Polvo: captura de mais longe
//   Água-viva: cada 5º golpe solta um raio | Arraia: corre mais e plana

// ===== Valores para ajustar testando =====
const RITMO_DO_PEIXE = 1.25; // ataques e tapas (mobPego.js, combate.js, tapa.js)
export const ESPERA_DAS_PINCAS = 20; // segundos até segurar outro golpe
const METROS_A_MAIS_DO_POLVO = 1.6; // no tapa (tapa.js): 3,4 vira 5
const ALCANCE_DA_TROCA = 2; // metros até a borda do bicho tonto, com outro na mão
const ALCANCE_DA_TROCA_COM_POLVO = 3.5;
export const GOLPES_PARA_O_RAIO = 5; // ataques que acertam (água-viva)
const VELOCIDADE_DA_ARRAIA = 1.15; // correndo (telaDeMissao.js)
export const QUEDA_PLANANDO = 3; // metros por segundo, no máximo, descendo do pulo
// ========================================

// O tipo do bicho vestido, ou null (no meio da animação de vestir ainda não vale)
export const lerPoder = (combate) => (combate.bichoVestido?.jaVirouRoupa ? combate.bichoVestido.mob.idDoTipo : null);

export const medirRitmoDoAtaque = (combate) => (lerPoder(combate) === 'peixe' ? RITMO_DO_PEIXE : 1);
export const medirAlcanceDoPoder = (combate) => (lerPoder(combate) === 'polvo' ? METROS_A_MAIS_DO_POLVO : 0);
export const medirAlcanceDaTroca = (combate) => (lerPoder(combate) === 'polvo' ? ALCANCE_DA_TROCA_COM_POLVO : ALCANCE_DA_TROCA);
export const medirVelocidadeDoPoder = (combate) => (lerPoder(combate) === 'arraia' ? VELOCIDADE_DA_ARRAIA : 1);
export const estaPlanando = (combate) => lerPoder(combate) === 'arraia' && !combate.empurrao && combate.tempoAtordoado <= 0;

// Caranguejo: as pinças seguram o golpe? Devolve true se seguraram (e começa a espera)
export function segurarComAsPincas(combate) {
  if (lerPoder(combate) !== 'caranguejo' || combate.esperaDasPincas > 0) return false;
  combate.esperaDasPincas = ESPERA_DAS_PINCAS;
  return true;
}

// Água-viva: um ataque acertou "alvo"; no 5º, guarda o raio para o próximo quadro
export function contarGolpeParaORaio(combate, alvo) {
  if (!alvo || lerPoder(combate) !== 'aguaViva') return;
  combate.golpesParaORaio += 1;
  if (combate.golpesParaORaio < GOLPES_PARA_O_RAIO) return;
  combate.golpesParaORaio = 0;
  combate.alvoDoRaio = alvo;
}

// Quanto do ícone está cheio, de 0 a 1
export function medirCargaDoPoder(combate) {
  const poder = lerPoder(combate);
  if (poder === 'caranguejo') return 1 - Math.max(0, combate.esperaDasPincas) / ESPERA_DAS_PINCAS;
  if (poder === 'aguaViva') return combate.golpesParaORaio / GOLPES_PARA_O_RAIO;
  return 1;
}
