// Liberação dos NPCs (GDD 3.2): num save novo, o jogo apresenta as coisas aos poucos.
// No começo só o Quadro de missões aparece. Cada outro NPC aparece quando o jogador tem
// os itens para fazer algo de verdade com ele, e depois de aparecer fica para sempre (save.npcsLiberados).
// Lugar sem nenhum NPC liberado fica escondido (lugaresDoHub.js).
import { INGREDIENTES } from './itens.js';

// Quando cada NPC aparece. Cada condição recebe o save do personagem.
const CONDICOES_DOS_NPCS = {
  // Desde o começo
  quadroDeMissoes: () => true,
  // Desde o começo: o inventário fica no Baú
  bauDeArmas: () => true,
  // Desde o começo (versão 0.20.63: sem forja nem melhorias, ele só conversa)
  ferreiro: () => true,
  // Tem algum ingrediente para o espeto
  cozinheiro: (save) => Object.keys(INGREDIENTES).some((id) => (save.inventario[id] || 0) > 0),
};

export const IDS_DOS_NPCS_LIBERAVEIS = Object.keys(CONDICOES_DOS_NPCS);
export const NPCS_LIBERADOS_NO_COMECO = ['quadroDeMissoes', 'bauDeArmas', 'ferreiro'];

// Ids dos NPCs que o save já pode liberar e ainda não liberou
export function procurarNpcsParaLiberar(save) {
  return IDS_DOS_NPCS_LIBERAVEIS.filter((idDoNpc) => !save.npcsLiberados.includes(idDoNpc)
    && CONDICOES_DOS_NPCS[idDoNpc](save));
}
