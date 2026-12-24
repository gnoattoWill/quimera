// O que o bicho faz quando é jogado (versão 1.0.72, pedido do dono; ROGUELITE 5), além do golpe forte e de
// estourar os tiros (telaDeMissao.js): o peixe quica em mais 1 alvo. O voo é um estado do bicho (mobs.js).
const ALCANCE_DO_QUIQUE = 5; // metros: o peixe procura o segundo alvo até aqui

// mundo: { baterForte(alvo): o golpe do bicho jogado; listarAlvos(): todos os inimigos; podeApanhar(alvo): de pé, à vista }
export function criarArremessos(mundo) {
  function acharSegundoAlvo({ x, z }, primeiro) {
    let segundo = null;
    let menorDistancia = Infinity;
    for (const outro of mundo.listarAlvos()) {
      const distancia = Math.hypot(outro.x - x, outro.z - z);
      if (outro === primeiro || distancia - (outro.raio || 0) > ALCANCE_DO_QUIQUE || distancia >= menorDistancia || !mundo.podeApanhar(outro)) continue;
      menorDistancia = distancia;
      segundo = outro;
    }
    return segundo;
  }
  return {
    // O bicho jogado chegou em "alvo"
    chegar(mob, alvo) {
      mundo.baterForte(alvo);
      const { x, y, z } = mob.modelo.position;
      const segundo = acharSegundoAlvo(mob.modelo.position, alvo);
      if (segundo) mob.jogarNoAlvo(x, y, z, segundo, () => mundo.baterForte(segundo));
    },
  };
}
