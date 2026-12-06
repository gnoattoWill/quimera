// Liberação dos NPCs (GDD 3.2): num save novo, o jogo apresenta as coisas aos poucos.
// No começo só o Quadro de missões aparece. Cada outro NPC aparece quando o jogador tem
// o que precisa para usar ele, e depois de aparecer fica para sempre (save.npcsLiberados).
// Lugar sem nenhum NPC liberado fica escondido (lugaresDoHub.js).
import { COMIDAS } from './itens.js';
import { TIPOS_DE_MAO, calcularCustoDaMelhoria, temMateriais, temAlgumMaterial } from './maos.js';

// Quando cada NPC aparece. Cada condição recebe o save do personagem.
const CONDICOES_DOS_NPCS = {
  // Desde o começo
  quadroDeMissoes: () => true,
  // Depois da primeira missão completada (já tem histórias para ouvir)
  contadorDeHistorias: (save) => save.missoesCompletas.length > 0,
  // Tem os ingredientes de alguma comida
  cozinheiro: (save) => Object.values(COMIDAS).some((comida) => temMateriais(save.inventario, comida.receita)),
  // Tem algum material para melhorar alguma mão (ex.: sucata de latão)
  ferreiro: (save) => save.maos.some((mao) => {
    const custo = calcularCustoDaMelhoria(mao);
    return Boolean(custo) && temAlgumMaterial(save.inventario, custo);
  }),
  // Tem alguma parte de chefe que serve para criar uma mão
  costureira: (save) => Object.values(TIPOS_DE_MAO)
    .some((tipo) => tipo.custoParaCriar && temAlgumMaterial(save.inventario, tipo.custoParaCriar)),
  // Já tem uma mão além das duas iniciais (há o que trocar)
  armarioDeBracos: (save) => save.maos.length > 2,
};

export const IDS_DOS_NPCS_LIBERAVEIS = Object.keys(CONDICOES_DOS_NPCS);
export const NPCS_LIBERADOS_NO_COMECO = ['quadroDeMissoes'];

// Ids dos NPCs que o save já pode liberar e ainda não liberou
export function procurarNpcsParaLiberar(save) {
  return IDS_DOS_NPCS_LIBERAVEIS.filter((idDoNpc) => !save.npcsLiberados.includes(idDoNpc)
    && CONDICOES_DOS_NPCS[idDoNpc](save));
}
