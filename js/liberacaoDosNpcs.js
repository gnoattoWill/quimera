// Liberação dos NPCs (GDD 3.2): num save novo, o jogo apresenta as coisas aos poucos.
// No começo só o Quadro de missões aparece. Cada outro NPC aparece quando o jogador tem
// os itens para fazer algo de verdade com ele, e depois de aparecer fica para sempre (save.npcsLiberados).
// Lugar sem nenhum NPC liberado fica escondido (lugaresDoHub.js).
import { INGREDIENTES } from './itens.js';
import { TIPOS_DE_ARMA, calcularCustoDaMelhoria, calcularCustoDoConserto, temMateriais } from './armas.js';

// Quando cada NPC aparece. Cada condição recebe o save do personagem.
const CONDICOES_DOS_NPCS = {
  // Desde o começo
  quadroDeMissoes: () => true,
  // Desde o começo: o jogador sempre tem os 2 facões iniciais para trocar de mão
  bauDeArmas: () => true,
  // Depois da primeira missão completada (já tem histórias para ouvir)
  contadorDeHistorias: (save) => save.missoesCompletas.length > 0,
  // Tem algum ingrediente para o prato
  cozinheiro: (save) => Object.keys(INGREDIENTES).some((id) => (save.inventario[id] || 0) > 0),
  // Tem TODOS os materiais para melhorar uma arma (ex.: 1 sucata de latão para o +1) ou forjar um novo
  ferreiro: (save) => save.armas.some((arma) => {
    const custo = calcularCustoDaMelhoria(arma);
    return Boolean(custo) && temMateriais(save.inventario, custo);
  }) || Object.values(TIPOS_DE_ARMA).some((tipo) => tipo.custoParaCriar && temMateriais(save.inventario, tipo.custoParaCriar))
    // ...ou sucata para consertar uma arma gasta (GDD 9.7)
    || save.armas.some((arma) => calcularCustoDoConserto(arma) > 0 && (save.inventario.sucataDeLatao || 0) >= calcularCustoDoConserto(arma)),
};

export const IDS_DOS_NPCS_LIBERAVEIS = Object.keys(CONDICOES_DOS_NPCS);
export const NPCS_LIBERADOS_NO_COMECO = ['quadroDeMissoes', 'bauDeArmas'];

// Ids dos NPCs que o save já pode liberar e ainda não liberou
export function procurarNpcsParaLiberar(save) {
  return IDS_DOS_NPCS_LIBERAVEIS.filter((idDoNpc) => !save.npcsLiberados.includes(idDoNpc)
    && CONDICOES_DOS_NPCS[idDoNpc](save));
}
