// Os poderes dos bichos vestidos (versão 1.0.72, pedido do dono; ROGUELITE 5). Só as contas: quem veste e
// tira é o bichoDeRoupa.js, e quem usa cada poder está ao lado do número.
//   Peixe: ataca mais rápido | Caranguejo: segura 1 golpe | Polvo: captura de mais longe
//   Água-viva: cada 5º golpe solta um raio | Arraia: corre mais e plana
// Cada valor é [normal, raro]: o bicho dourado vale o dobro (versão 1.0.73).

// ===== Valores para ajustar testando =====
const RITMO_DO_PEIXE = [1.25, 1.5]; // ataques e tapas (mobPego.js, combate.js, tapa.js)
export const ESPERA_DAS_PINCAS = 20; // segundos até cada pinça segurar outro golpe (o raro tem 2)
const METROS_A_MAIS_DO_POLVO = [1.6, 3.2]; // no tapa (tapa.js): 3,4 vira 5 ou 6,6
const ALCANCE_DA_TROCA = 2; // metros até a borda do bicho tonto, com outro na mão
const ALCANCE_DA_TROCA_COM_POLVO = [3.5, 5];
export const GOLPES_PARA_O_RAIO = 5; // ataques que acertam (água-viva)
const GOLPES_DO_RAIO = [1, 2]; // quanto ele vale
const VELOCIDADE_DA_ARRAIA = [1.15, 1.3]; // correndo (telaDeMissao.js)
const QUEDA_PLANANDO = [3, 1.5]; // metros por segundo, no máximo, descendo do pulo
// ========================================

// O tipo do bicho vestido, ou null (no meio da animação de vestir ainda não vale)
export const lerPoder = (combate) => (combate.bichoVestido?.jaVirouRoupa ? combate.bichoVestido.mob.idDoTipo : null);
export const temPoderDobrado = (combate) => Boolean(lerPoder(combate) && combate.bichoVestido.mob.ehDourado);
const escolher = (combate, [normal, raro]) => (combate.bichoVestido.mob.ehDourado ? raro : normal);

export const medirRitmoDoAtaque = (combate) => (lerPoder(combate) === 'peixe' ? escolher(combate, RITMO_DO_PEIXE) : 1);
export const medirAlcanceDoPoder = (combate) => (lerPoder(combate) === 'polvo' ? escolher(combate, METROS_A_MAIS_DO_POLVO) : 0);
export const medirAlcanceDaTroca = (combate) => (lerPoder(combate) === 'polvo' ? escolher(combate, ALCANCE_DA_TROCA_COM_POLVO) : ALCANCE_DA_TROCA);
export const medirVelocidadeDoPoder = (combate) => (lerPoder(combate) === 'arraia' ? escolher(combate, VELOCIDADE_DA_ARRAIA) : 1);
export const medirGolpesDoRaio = (combate) => (lerPoder(combate) === 'aguaViva' ? escolher(combate, GOLPES_DO_RAIO) : 1);
export const estaPlanando = (combate) => lerPoder(combate) === 'arraia' && !combate.empurrao && combate.tempoAtordoado <= 0;
export const medirQuedaPlanando = (combate) => escolher(combate, QUEDA_PLANANDO);

// Caranguejo: uma pinça segura o golpe? Devolve true se segurou (e começa a espera dela)
export function segurarComAsPincas(combate) {
  if (lerPoder(combate) !== 'caranguejo') return false;
  if (combate.esperaDasPincas <= 0) combate.esperaDasPincas = ESPERA_DAS_PINCAS;
  else if (temPoderDobrado(combate) && combate.esperaDaSegundaPinca <= 0) combate.esperaDaSegundaPinca = ESPERA_DAS_PINCAS;
  else return false;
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
  if (poder === 'caranguejo') {
    const primeira = 1 - Math.max(0, combate.esperaDasPincas) / ESPERA_DAS_PINCAS;
    return temPoderDobrado(combate) ? (primeira + 1 - Math.max(0, combate.esperaDaSegundaPinca) / ESPERA_DAS_PINCAS) / 2 : primeira;
  }
  if (poder === 'aguaViva') return combate.golpesParaORaio / GOLPES_PARA_O_RAIO;
  return 1;
}
// Falta a carga para ele valer agora? (o ícone fica cinza)
export const estaRecarregando = (combate) => lerPoder(combate) === 'caranguejo' && combate.esperaDasPincas > 0
  && !(temPoderDobrado(combate) && combate.esperaDaSegundaPinca <= 0);
