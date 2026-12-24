// O poder do bicho vestido (versão 1.0.72, pedido do dono; ROGUELITE 5). Quem veste e tira é o bichoDeRoupa.js.
//   Peixe: ataca mais rápido
const RITMO_DO_PEIXE = 1.25; // ataques e tapas (combate.js, tapa.js)

// O tipo do bicho vestido, ou null (no meio da animação de vestir ainda não vale)
export const lerPoder = (combate) => (combate.bichoVestido?.jaVirouRoupa ? combate.bichoVestido.mob.idDoTipo : null);
export const medirRitmoDoAtaque = (combate) => (lerPoder(combate) === 'peixe' ? RITMO_DO_PEIXE : 1);
