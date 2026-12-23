// O que cada bicho faz quando é jogado (versão 1.0.72, pedido do dono; ROGUELITE 5), além do golpe forte e
// de estourar os tiros (telaDeMissao.js):
//   Peixe: quica em mais 1 alvo | Caranguejo: gruda e belisca | Polvo: tinta que deixa lento
//   Água-viva: choque em área | Arraia: vai e volta como bumerangue
// Os voos são estados do bicho (mobs.js); aqui se decide quem apanha e quando.

// ===== Valores para ajustar testando =====
const ALCANCE_DO_QUIQUE = 5; // metros: o peixe procura o segundo alvo até aqui
const TEMPO_GRUDADO = 4; // segundos do caranguejo
const TEMPO_ENTRE_BELISCOES = 1; // segundos
const DANO_DO_BELISCAO = 1;
const TEMPO_LENTO = 3; // segundos da tinta do polvo
export const RITMO_DO_BICHO_LENTO = 0.5; // mobs.js
export const RITMO_DO_CHEFE_LENTO = 0.75;
const RAIO_DA_TINTA = 2.5; // metros em volta do alvo
const COR_DA_TINTA = 0x2a1440;
const TEMPO_ENTRE_PINGOS = 0.18; // segundos: quem está lento pinga tinta
const RAIO_DO_CHOQUE = 3; // metros em volta do alvo da água-viva
const RAIO_DA_VOLTA = 1.1; // metros: quem a arraia pega no caminho de volta
const DANO_DA_VOLTA = 2;
// ========================================

// mundo: {
//   baterForte(alvo): o golpe do bicho jogado; baterFraco(alvo, dano) e beliscar(alvo, dano): sem gastar o bicho da mão
//   listarAlvos(): todos os inimigos; podeApanhar(alvo): de pé, à vista
//   posicaoDoJogador, respingar(x, y, z, cor, quantos), soltarRaio(de x, y, z, até x, y, z), mostrarOnda(x, z), tocarChoque() }
export function criarArremessos(mundo) {
  const lentos = new Set(); // mobs e o chefe pingando tinta
  let tempoAteOPingo = 0;

  const estaPerto = (alvo, x, z, raio) => Math.hypot(alvo.x - x, alvo.z - z) - (alvo.raio || 0) <= raio;

  function deixarLento(alvo) {
    const quem = alvo.ehTentaculo ? alvo.chefe : alvo; // o tentáculo é do Kraken: ele inteiro fica lento
    quem.tempoLento = TEMPO_LENTO;
    lentos.add(quem);
  }

  const CHEGADAS = {
    peixe(mob, alvo) {
      const { x, y, z } = mob.modelo.position;
      let segundo = null;
      let menorDistancia = Infinity;
      for (const outro of mundo.listarAlvos()) {
        if (outro === alvo || !mundo.podeApanhar(outro) || !estaPerto(outro, x, z, ALCANCE_DO_QUIQUE)) continue;
        const distancia = Math.hypot(outro.x - x, outro.z - z);
        if (distancia >= menorDistancia) continue;
        menorDistancia = distancia;
        segundo = outro;
      }
      if (!segundo) return;
      mob.jogarNoAlvo(x, y, z, segundo, () => mundo.baterForte(segundo));
    },
    caranguejo(mob, alvo) {
      mob.grudarNoAlvo(alvo, TEMPO_GRUDADO, TEMPO_ENTRE_BELISCOES, () => mundo.beliscar(alvo, DANO_DO_BELISCAO));
    },
    polvo(mob, alvo) {
      const { x, y, z } = mob.modelo.position;
      mundo.respingar(x, y, z, COR_DA_TINTA, 14);
      deixarLento(alvo);
      for (const outro of mundo.listarAlvos()) if (outro !== alvo && mundo.podeApanhar(outro) && estaPerto(outro, x, z, RAIO_DA_TINTA)) deixarLento(outro);
    },
    aguaViva(mob, alvo) {
      const { x, y, z } = mob.modelo.position;
      mundo.mostrarOnda(x, z);
      mundo.tocarChoque();
      for (let i = 0; i < 5; i++) {
        const volta = (i / 5) * Math.PI * 2 + Math.random();
        mundo.soltarRaio(x, y, z, x + Math.sin(volta) * RAIO_DO_CHOQUE, 0.2, z + Math.cos(volta) * RAIO_DO_CHOQUE);
      }
      for (const outro of mundo.listarAlvos()) if (outro !== alvo && mundo.podeApanhar(outro) && estaPerto(outro, x, z, RAIO_DO_CHOQUE)) mundo.baterForte(outro);
    },
    arraia(mob, alvo) {
      const atingidos = new Set();
      mob.voltarVoando(mundo.posicaoDoJogador, () => {
        for (const outro of mundo.listarAlvos()) {
          if (atingidos.has(outro) || !mundo.podeApanhar(outro) || !estaPerto(outro, mob.x, mob.z, RAIO_DA_VOLTA)) continue;
          atingidos.add(outro);
          mundo.baterFraco(outro, DANO_DA_VOLTA);
        }
      });
    },
  };

  return {
    // O bicho jogado chegou em "alvo"
    chegar(mob, alvo) {
      mundo.baterForte(alvo);
      CHEGADAS[mob.idDoTipo]?.(mob, alvo);
    },
    // Quem está lento pinga (o tempo dos bichos é contado em mobs.js; o do chefe, aqui)
    atualizar(segundos) {
      if (lentos.size === 0) return;
      tempoAteOPingo -= segundos;
      const vaiPingar = tempoAteOPingo <= 0;
      if (vaiPingar) tempoAteOPingo = TEMPO_ENTRE_PINGOS;
      for (const quem of lentos) {
        if (quem.ehChefe) quem.tempoLento -= segundos;
        if (!(quem.tempoLento > 0) || !quem.modelo.visible) {
          lentos.delete(quem);
          continue;
        }
        if (vaiPingar) mundo.respingar(quem.x + (Math.random() - 0.5) * quem.raio, quem.modelo.position.y + 0.5 + Math.random() * (quem.ehChefe ? 1.6 : 0.5), quem.z + quem.raio * 0.6, COR_DA_TINTA, 1);
      }
    },
    limpar() {
      for (const quem of lentos) quem.tempoLento = 0;
      lentos.clear();
    },
  };
}
