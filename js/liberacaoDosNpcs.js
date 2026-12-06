// Liberação dos NPCs (GDD 3.2): num save novo, o jogo apresenta as coisas aos poucos.
// No começo só o Quadro de missões aparece. Cada outro NPC aparece quando o jogador tem
// o que precisa para usar ele, e depois de aparecer fica para sempre (save.npcsLiberados).
// Lugar sem nenhum NPC liberado fica escondido (lugaresDoHub.js).
import { INGREDIENTES } from './itens.js';
import { TIPOS_DE_ARMA, calcularCustoDaMelhoria, temAlgumMaterial } from './armas.js';

// Quando cada NPC aparece. Cada condição recebe o save do personagem.
const CONDICOES_DOS_NPCS = {
  // Desde o começo
  quadroDeMissoes: () => true,
  // Depois da primeira missão completada (já tem histórias para ouvir)
  contadorDeHistorias: (save) => save.missoesCompletas.length > 0,
  // Tem algum ingrediente para o prato
  cozinheiro: (save) => Object.keys(INGREDIENTES).some((id) => (save.inventario[id] || 0) > 0),
  // Tem algum material para melhorar um facão (ex.: sucata de latão) ou forjar um novo (parte de chefe)
  ferreiro: (save) => save.armas.some((arma) => {
    const custo = calcularCustoDaMelhoria(arma);
    return Boolean(custo) && temAlgumMaterial(save.inventario, custo);
  }) || Object.values(TIPOS_DE_ARMA).some((tipo) => tipo.custoParaCriar && temAlgumMaterial(save.inventario, tipo.custoParaCriar)),
};

export const IDS_DOS_NPCS_LIBERAVEIS = Object.keys(CONDICOES_DOS_NPCS);
export const NPCS_LIBERADOS_NO_COMECO = ['quadroDeMissoes'];

// Ids dos NPCs que o save já pode liberar e ainda não liberou
export function procurarNpcsParaLiberar(save) {
  return IDS_DOS_NPCS_LIBERAVEIS.filter((idDoNpc) => !save.npcsLiberados.includes(idDoNpc)
    && CONDICOES_DOS_NPCS[idDoNpc](save));
}
