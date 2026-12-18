// Sistema de save: 3 espaços (um por tanque), guardados no localStorage
// (memória do navegador que continua lá depois de fechar o jogo).
//
// Formato guardado:
// { versao: 17, tanques: [ dadosDoPersonagem | null, ... 3 itens ] }
import { completarAparencia } from './aparencia.js';
import { TIPOS_DE_ARMA, temMateriais } from './armas.js';
import { INGREDIENTES, LIMITE_DE_INGREDIENTES } from './itens.js';
import { IDS_DOS_NPCS_LIBERAVEIS, NPCS_LIBERADOS_NO_COMECO, procurarNpcsParaLiberar } from './liberacaoDosNpcs.js';

const CHAVE_DO_SAVE = 'quimera.saves';
const CHAVE_DO_SAVE_DANIFICADO = 'quimera.saves.danificado';
const VERSAO_ATUAL_DO_SAVE = 18;
export const QUANTIDADE_DE_TANQUES = 3;
const SEGUNDOS_ENTRE_SALVAMENTOS = 10;
// SÓ PARA TESTE (pedido do dono): todo personagem ganha uma arma de cada tipo ao começar a jogar.
// Mudar para false antes de publicar na Google Play.
const MODO_DE_TESTE_COM_TODAS_AS_ARMAS = true;

let dadosDoArquivo = criarArquivoVazio();
let indiceDoSaveAtual = null; // tanque em uso na partida atual
let segundosDesdeUltimoSalvamento = 0;

function criarArquivoVazio() {
  return { versao: VERSAO_ATUAL_DO_SAVE, tanques: [null, null, null] };
}

// Personagem novo, com os dados mínimos do GDD 15.
// Campos das próximas etapas entram junto com elas.
function criarPersonagemNovo(nome, aparencia) {
  return {
    nome,
    aparencia: completarAparencia(aparencia), // id escolhido em cada categoria (ver aparencia.js)
    segundosJogados: 0,
    inventario: criarInventarioVazio(),
    missoesCompletas: [], // ids das missões já completadas (GDD 8, ver missoes.js)
    ...criarArmasIniciais(),
    ...criarItensIniciais(),
    npcsLiberados: [...NPCS_LIBERADOS_NO_COMECO], // NPCs que já apareceram no HUB (GDD 3.2)
    // Tutoriais (GDD 5.4): ids dos já vistos e se o jogador pediu para pular os próximos
    tutoriais: { vistos: [], pular: false },
  };
}

// Prato (GDD 10.2): os ids dos ingredientes do prato já comido com o Cozinheiro, que valem
// na próxima missão (até LIMITE_DE_INGREDIENTES). Lista vazia = ainda não comeu.
function criarItensIniciais() {
  return { efeitosDaProximaMissao: [] };
}

// Versão 8 -> 9: os tônicos viraram comidas, cozidas e comidas na hora (sem estoque).
// Tônicos que estavam guardados voltam a ser os materiais da receita deles.
const COMIDAS_NO_LUGAR_DOS_TONICOS = {
  tonicoDeVida: 'carneAssada', tonicoDeVidaForte: 'ensopadoDeErvas',
  tonicoDeForca: 'espetinhoDeCogumelo', tonicoDeAgilidade: 'sucoDeErvas',
};
const RECEITAS_DAS_COMIDAS_ANTIGAS = {
  carneAssada: { carne: 2 }, ensopadoDeErvas: { ervaMedicinal: 2, carne: 1 },
  espetinhoDeCogumelo: { fungoDeArvore: 2 }, sucoDeErvas: { ervaMedicinal: 1, fungoDeArvore: 1 },
};
function devolverMateriaisDosTonicos(personagem) {
  for (const [idDoTonico, quantidade] of Object.entries(personagem.itens || {})) {
    const receita = RECEITAS_DAS_COMIDAS_ANTIGAS[COMIDAS_NO_LUGAR_DOS_TONICOS[idDoTonico]];
    if (!receita || !(quantidade > 0)) continue;
    for (const [material, porReceita] of Object.entries(receita)) {
      personagem.inventario[material] = (personagem.inventario[material] || 0) + porReceita * quantidade;
    }
  }
  delete personagem.itens;
  personagem.efeitosDaProximaMissao = (personagem.efeitosDaProximaMissao || [])
    .map((id) => COMIDAS_NO_LUGAR_DOS_TONICOS[id] || id)
    .filter((id) => RECEITAS_DAS_COMIDAS_ANTIGAS[id]);
}

// Versão 9 -> 10: as mãos viraram facões (mesmos ids e níveis; garras viram Facão do
// Capelobo), saem a Costureira e o Armário, e as comidas viram o prato de ingredientes
// (cada comida já comida vira o ingrediente principal dela).
const TIPOS_DE_ARMA_NO_LUGAR_DAS_MAOS = { inicial: 'facao', garrasDoCapelobo: 'facaoDoCapelobo' };
const INGREDIENTE_NO_LUGAR_DA_COMIDA = {
  carneAssada: 'carne', ensopadoDeErvas: 'carne', espetinhoDeCogumelo: 'fungoDeArvore', sucoDeErvas: 'ervaMedicinal',
};
function trocarMaosPorFacoes(personagem) {
  personagem.armas = (personagem.maos || []).map((mao) => ({ ...mao, tipo: TIPOS_DE_ARMA_NO_LUGAR_DAS_MAOS[mao.tipo] || 'facao' }));
  personagem.armaDireita = personagem.maoDireita;
  personagem.armaEsquerda = personagem.maoEsquerda;
  personagem.proximoIdDeArma = personagem.proximoIdDeMao;
  for (const campo of ['maos', 'maoDireita', 'maoEsquerda', 'proximoIdDeMao']) delete personagem[campo];
  personagem.npcsLiberados = (personagem.npcsLiberados || []).filter((id) => id !== 'costureira' && id !== 'armarioDeBracos');
  personagem.efeitosDaProximaMissao = (personagem.efeitosDaProximaMissao || [])
    .map((id) => INGREDIENTE_NO_LUGAR_DA_COMIDA[id])
    .filter(Boolean)
    .slice(0, LIMITE_DE_INGREDIENTES);
}

// Versão 6 -> 7: materiais e itens com nomes novos; a mochila virou efeitos da próxima missão
const NOMES_NOVOS_DOS_MATERIAIS = { barbatimao: 'ervaMedicinal', orelhaDePau: 'fungoDeArvore' };
const NOMES_NOVOS_DOS_ITENS = {
  carneAssada: 'tonicoDeVida', pomadaDeBarbatimao: 'tonicoDeVidaForte',
  chaDeOrelhaDePau: 'tonicoDeForca', tonicoDoCerrado: 'tonicoDeAgilidade',
};
function trocarNomes(objeto, nomesNovos) {
  const resultado = {};
  for (const [nome, quantidade] of Object.entries(objeto || {})) {
    const nomeNovo = nomesNovos[nome] || nome;
    resultado[nomeNovo] = (resultado[nomeNovo] || 0) + quantidade;
  }
  return resultado;
}

// Armas (GDD 11): lista de armas e a arma escolhida. Cada arma: { id, tipo, raridade, nivel }
// (ver armas.js). Desde a versão 0.20.63 (decisão do dono) só existe o Espadão.
function criarArmasIniciais() {
  return {
    armas: [{ id: 1, tipo: 'espadao', raridade: 'comum', nivel: 0 }],
    armaEquipada: 1,
    proximoIdDeArma: 2,
  };
}

// Formato antigo (versões 5 a 9), só para migrar saves bem velhos
function criarMaosIniciaisAntigas() {
  return {
    maos: [
      { id: 1, tipo: 'inicial', raridade: 'comum', nivel: 0 },
      { id: 2, tipo: 'inicial', raridade: 'comum', nivel: 0 },
    ],
    maoDireita: 1,
    maoEsquerda: 2,
    proximoIdDeMao: 3,
  };
}

// Materiais guardados (GDD 15). Os outros materiais entram nas próximas etapas.
function criarInventarioVazio() {
  return { carne: 0 };
}

// Lê o save do navegador. Chamar uma vez ao abrir o jogo.
export function carregarSaves() {
  let textoGuardado = null;
  try {
    textoGuardado = localStorage.getItem(CHAVE_DO_SAVE);
  } catch (erro) {
    console.warn('Não foi possível ler o save:', erro);
  }
  if (!textoGuardado) {
    dadosDoArquivo = criarArquivoVazio();
    return;
  }

  try {
    dadosDoArquivo = migrarSave(JSON.parse(textoGuardado));
  } catch (erro) {
    // Save danificado: guarda uma cópia à parte (para tentar recuperar depois) e começa do zero
    console.warn('Save danificado, começando do zero:', erro);
    try {
      localStorage.setItem(CHAVE_DO_SAVE_DANIFICADO, textoGuardado);
    } catch (erroAoGuardarCopia) {
      // sem espaço ou sem permissão: não há o que fazer
    }
    dadosDoArquivo = criarArquivoVazio();
  }
}

// Atualiza saves de versões antigas para a versão atual, um passo de cada vez.
function migrarSave(dados) {
  if (!dados || !Array.isArray(dados.tanques)) throw new Error('formato desconhecido');
  if (dados.versao > VERSAO_ATUAL_DO_SAVE) throw new Error('save de uma versão mais nova do jogo');

  while (dados.tanques.length < QUANTIDADE_DE_TANQUES) dados.tanques.push(null);

  // Versão 1 -> 2: a aparência era vazia; agora tem uma opção por categoria
  if (dados.versao < 2) {
    for (const personagem of dados.tanques) {
      if (personagem) personagem.aparencia = completarAparencia(personagem.aparencia);
    }
    dados.versao = 2;
  }
  // Versão 2 -> 3: ganhou o inventário (carne dos mobs, etapa 10)
  if (dados.versao < 3) {
    for (const personagem of dados.tanques) {
      if (personagem) personagem.inventario = criarInventarioVazio();
    }
    dados.versao = 3;
  }
  // Versão 3 -> 4: ganhou a lista de missões completadas (etapa 13)
  if (dados.versao < 4) {
    for (const personagem of dados.tanques) {
      if (personagem) personagem.missoesCompletas = [];
    }
    dados.versao = 4;
  }
  // Versão 4 -> 5: ganhou as mãos (etapa 15)
  if (dados.versao < 5) {
    for (const personagem of dados.tanques) {
      if (personagem) Object.assign(personagem, criarMaosIniciaisAntigas());
    }
    dados.versao = 5;
  }
  // Versão 5 -> 6: ganhou os itens fabricados e a mochila (etapa 16)
  if (dados.versao < 6) {
    for (const personagem of dados.tanques) {
      if (personagem) Object.assign(personagem, criarItensIniciais());
    }
    dados.versao = 6;
  }
  // Versão 6 -> 7: nomes novos de materiais e itens; sai a mochila, entram os efeitos
  if (dados.versao < 7) {
    for (const personagem of dados.tanques) {
      if (!personagem) continue;
      personagem.inventario = trocarNomes(personagem.inventario, NOMES_NOVOS_DOS_MATERIAIS);
      personagem.itens = trocarNomes(personagem.itens, NOMES_NOVOS_DOS_ITENS);
      delete personagem.mochila;
      personagem.efeitosDaProximaMissao = [];
    }
    dados.versao = 7;
  }
  // Versão 7 -> 8: NPCs liberados aos poucos. Quem já jogava fica com todos liberados.
  if (dados.versao < 8) {
    for (const personagem of dados.tanques) {
      if (personagem) personagem.npcsLiberados = [...IDS_DOS_NPCS_LIBERAVEIS];
    }
    dados.versao = 8;
  }
  // Versão 8 -> 9: tônicos viram comidas (os guardados voltam a ser materiais)
  if (dados.versao < 9) {
    for (const personagem of dados.tanques) {
      if (personagem) devolverMateriaisDosTonicos(personagem);
    }
    dados.versao = 9;
  }
  // Versão 9 -> 10: facões no lugar das mãos; prato de ingredientes no lugar das comidas
  if (dados.versao < 10) {
    for (const personagem of dados.tanques) {
      if (personagem) trocarMaosPorFacoes(personagem);
    }
    dados.versao = 10;
  }
  // Versão 10 -> 11: armas ganhavam durabilidade (saiu na versão 14; nada a fazer)
  if (dados.versao < 11) dados.versao = 11;
  // Versão 11 -> 12: o Pelo do Capelobo saiu do jogo (decisão do dono); cada 2 pelos viram 1 garra
  if (dados.versao < 12) {
    for (const personagem of dados.tanques) {
      if (!personagem?.inventario?.peloDoCapelobo) continue;
      const garrasDosPelos = Math.floor(personagem.inventario.peloDoCapelobo / 2);
      delete personagem.inventario.peloDoCapelobo;
      if (garrasDosPelos > 0) personagem.inventario.garraDoCapelobo = (personagem.inventario.garraDoCapelobo || 0) + garrasDosPelos;
    }
    dados.versao = 12;
  }
  // Versão 12 -> 13: tutoriais (versão 0.20.6). Só os saves novos têm (decisão do dono): os
  // antigos já começam pulando (dá para ver todos no menu principal)
  if (dados.versao < 13) {
    for (const personagem of dados.tanques) {
      if (personagem) personagem.tutoriais = { vistos: [], pular: true };
    }
    dados.versao = 13;
  }
  // Versão 13 -> 14: a durabilidade das armas saiu do jogo (versão 0.20.13, decisão do dono)
  if (dados.versao < 14) {
    for (const personagem of dados.tanques) {
      for (const arma of personagem?.armas || []) delete arma.durabilidade;
    }
    dados.versao = 14;
  }
  // Versão 14 -> 15: a pistola e o canhão saíram por enquanto (versão 0.20.21, decisão do dono).
  // Quem tinha fica com um facão comum no lugar (mesmo id, então o equipamento continua valendo),
  // com o nível limitado ao máximo do facão. O canhão ocupava as duas mãos: a esquerda pega
  // outra arma de 1 mão.
  if (dados.versao < 15) {
    for (const personagem of dados.tanques) {
      if (!personagem) continue;
      for (const arma of personagem.armas || []) {
        if (arma.tipo !== 'pistola' && arma.tipo !== 'canhao') continue;
        arma.tipo = 'facao';
        arma.raridade = 'comum';
        arma.nivel = Math.min(arma.nivel || 0, 7);
      }
      const armaDasDuasMaos = personagem.armas?.find((arma) => arma.id === personagem.armaDireita);
      if (personagem.armaDireita === personagem.armaEsquerda && armaDasDuasMaos && TIPOS_DE_ARMA[armaDasDuasMaos.tipo]?.maos !== 2) {
        const livre = personagem.armas.find((arma) => arma.id !== personagem.armaDireita && TIPOS_DE_ARMA[arma.tipo]?.maos !== 2);
        if (livre) personagem.armaEsquerda = livre.id;
      }
    }
    dados.versao = 15;
  }
  // Versão 15 -> 16 (versão 0.20.43, decisão do dono): sem mão direita e esquerda. Os facões
  // soltos viram UM par de Facões duplos (com o maior nível entre eles); os Facões do Capelobo
  // soltos viram UM par de Facões do Capelobo; o martelo some. O resto é apagado, sem devolver
  // materiais (decisão do dono). A arma escolhida é a que estava na mão direita.
  if (dados.versao < 16) {
    for (const personagem of dados.tanques) {
      if (personagem) migrarArmasParaPares(personagem);
    }
    dados.versao = 16;
  }
  // Versão 16 -> 17 (versão 0.20.63, decisão do dono): só existe o Espadão. Todo personagem
  // fica com um Espadão só (o que já tinha, se tinha; senão um novo), e ele é a arma escolhida.
  if (dados.versao < 17) {
    for (const personagem of dados.tanques) {
      if (personagem) deixarSoOEspadao(personagem);
    }
    dados.versao = 17;
  }
  // Versão 17 -> 18 (versão 0.20.65, decisão do dono): só existe a carne crua. Os outros itens
  // somem do inventário e do espeto já comido.
  if (dados.versao < 18) {
    for (const personagem of dados.tanques) {
      if (!personagem) continue;
      personagem.inventario = { carne: personagem.inventario?.carne || 0 };
      personagem.efeitosDaProximaMissao = (personagem.efeitosDaProximaMissao || []).filter((id) => id === 'carne');
    }
    dados.versao = 18;
  }
  dados.versao = VERSAO_ATUAL_DO_SAVE;
  return dados;
}

function deixarSoOEspadao(personagem) {
  const espadao = (personagem.armas || []).find((arma) => arma.tipo === 'espadao')
    || { id: personagem.proximoIdDeArma || 1, tipo: 'espadao', raridade: 'comum', nivel: 0 };
  personagem.armas = [espadao];
  personagem.armaEquipada = espadao.id;
  personagem.proximoIdDeArma = espadao.id + 1;
}

function migrarArmasParaPares(personagem) {
  const armasAntigas = personagem.armas || [];
  const armaDaDireita = armasAntigas.find((arma) => arma.id === personagem.armaDireita);
  // Ids novos para os pares (maiores que todos os antigos: o espadão guarda o id dele)
  let proximoId = Math.max(personagem.proximoIdDeArma || 1, ...armasAntigas.map((arma) => arma.id + 1));
  const armas = [];
  let armaEquipada = null;
  // Um par por tipo antigo de facão; nível = o maior entre os facões desse tipo
  for (const [tipoAntigo, tipoDoPar] of [['facao', 'facoesDuplos'], ['facaoDoCapelobo', 'facoesDoCapelobo']]) {
    const soltos = armasAntigas.filter((arma) => arma.tipo === tipoAntigo);
    if (soltos.length === 0 && tipoDoPar !== 'facoesDuplos') continue;
    const par = { id: proximoId, tipo: tipoDoPar, raridade: 'comum', nivel: Math.max(0, ...soltos.map((arma) => arma.nivel || 0)) };
    proximoId += 1;
    armas.push(par);
    if (armaDaDireita?.tipo === tipoAntigo) armaEquipada = par.id;
  }
  for (const arma of armasAntigas) {
    if (arma.tipo !== 'espadao') continue;
    armas.push(arma);
    if (armaDaDireita === arma) armaEquipada = arma.id;
  }
  personagem.armas = armas;
  personagem.armaEquipada = armaEquipada ?? armas[0].id;
  personagem.proximoIdDeArma = Math.max(proximoId, ...armas.map((arma) => arma.id + 1));
  delete personagem.armaDireita;
  delete personagem.armaEsquerda;
}

export function salvarAgora() {
  segundosDesdeUltimoSalvamento = 0;
  try {
    localStorage.setItem(CHAVE_DO_SAVE, JSON.stringify(dadosDoArquivo));
  } catch (erro) {
    console.warn('Não foi possível salvar:', erro);
  }
}

// Devolve os dados do personagem do tanque, ou null se o tanque estiver vazio
export function obterSaveDoTanque(indiceDoTanque) {
  return dadosDoArquivo.tanques[indiceDoTanque];
}

export function criarSaveNoTanque(indiceDoTanque, nome, aparencia) {
  dadosDoArquivo.tanques[indiceDoTanque] = criarPersonagemNovo(nome, aparencia);
  salvarAgora();
  return dadosDoArquivo.tanques[indiceDoTanque];
}

export function apagarSaveDoTanque(indiceDoTanque) {
  dadosDoArquivo.tanques[indiceDoTanque] = null;
  if (indiceDoSaveAtual === indiceDoTanque) indiceDoSaveAtual = null;
  salvarAgora();
}

// Começa a jogar com o save do tanque escolhido
export function comecarPartida(indiceDoTanque) {
  indiceDoSaveAtual = indiceDoTanque;
  segundosDesdeUltimoSalvamento = 0;
  if (MODO_DE_TESTE_COM_TODAS_AS_ARMAS) darUmaArmaDeCadaTipo(dadosDoArquivo.tanques[indiceDoTanque]);
}

// Modo de teste: põe no save uma arma de cada tipo que ele ainda não tem (hoje só existe o
// Espadão, que todo save já tem; continua aqui para quando voltarem armas novas)
function darUmaArmaDeCadaTipo(personagem) {
  if (!personagem) return;
  let ganhouAlguma = false;
  for (const tipo of Object.keys(TIPOS_DE_ARMA)) {
    if (personagem.armas.some((arma) => arma.tipo === tipo)) continue;
    personagem.armas.push({ id: personagem.proximoIdDeArma, tipo, raridade: 'comum', nivel: 0 });
    personagem.proximoIdDeArma += 1;
    ganhouAlguma = true;
  }
  if (ganhouAlguma) salvarAgora();
}

// Apaga a pilha toda de um item do inventário (Baú de armas → Inventário → Excluir)
export function excluirItemDoInventario(idDoItem) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual || !(idDoItem in saveAtual.inventario)) return;
  saveAtual.inventario[idDoItem] = 0;
  salvarAgora();
}

// Guarda no inventário o que foi coletado numa missão (ex.: { carne: 2 }) e salva
export function guardarColetaNoInventario(coleta) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  for (const [material, quantidade] of Object.entries(coleta)) {
    saveAtual.inventario[material] = (saveAtual.inventario[material] || 0) + quantidade;
  }
  salvarAgora();
}

// Grava que a missão foi completada (uma vez só, mesmo repetindo a missão) e salva
export function marcarMissaoComoCompleta(idDaMissao) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  if (!saveAtual.missoesCompletas.includes(idDaMissao)) saveAtual.missoesCompletas.push(idDaMissao);
  salvarAgora();
}

// Labirinto (versão 0.20.64, GDD 8.3): o andar mais fundo já alcançado (0 = nunca entrou).
// Campo novo e opcional: saves antigos ficam sem ele e valem 0 (não precisa migrar).
export function lerRecordeDoLabirinto(save = obterSaveAtual()) {
  return save?.recordeDoLabirinto || 0;
}

// Chegou ao andar: se for mais fundo que o recorde, grava. Devolve true se bateu o recorde.
export function registrarAndarDoLabirinto(andar) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual || andar <= lerRecordeDoLabirinto(saveAtual)) return false;
  saveAtual.recordeDoLabirinto = andar;
  salvarAgora();
  return true;
}

// ---------- Armas ----------

export function obterArmaPeloId(idDaArma, save = obterSaveAtual()) {
  return save?.armas.find((arma) => arma.id === idDaArma) || null;
}

// { direita, esquerda }: o que vai em cada mão. O Espadão é de 2 mãos: o MESMO objeto nas
// duas (é assim que o modelo e o combate reconhecem).
export function obterArmasEquipadas(save = obterSaveAtual()) {
  if (!save) return null;
  const arma = obterArmaPeloId(save.armaEquipada, save) || save.armas[0];
  return { direita: arma, esquerda: arma };
}

function gastarMateriais(inventario, custo) {
  for (const [material, quantidade] of Object.entries(custo)) inventario[material] -= quantidade;
}

// ---------- Prato ----------

// Quantos de cada ingrediente o prato pede: ['carne', 'carne', 'fungoDeArvore'] → { carne: 2, fungoDeArvore: 1 }
export function contarIngredientes(idsDosIngredientes) {
  const quantidades = {};
  for (const id of idsDosIngredientes) quantidades[id] = (quantidades[id] || 0) + 1;
  return quantidades;
}

// O Cozinheiro assa o espeto montado e o jogador come na hora: gasta os ingredientes e os
// efeitos ficam guardados para a próxima missão. Dá para comer de novo (versão 0.20.56,
// decisão do dono): o espeto mais novo SUBSTITUI os efeitos do anterior.
// Devolve 'comeu', 'vazio' ou 'semMateriais'.
export function cozinharPrato(idsDosIngredientes) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual || idsDosIngredientes.length === 0) return 'vazio';
  const ingredientesValidos = idsDosIngredientes.slice(0, LIMITE_DE_INGREDIENTES).filter((id) => INGREDIENTES[id]);
  const quantidades = contarIngredientes(ingredientesValidos);
  if (!temMateriais(saveAtual.inventario, quantidades)) return 'semMateriais';
  gastarMateriais(saveAtual.inventario, quantidades);
  saveAtual.efeitosDaProximaMissao = ingredientesValidos;
  salvarAgora();
  return 'comeu';
}

// A missão começou: devolve os ingredientes do prato comido (para ligar os efeitos) e limpa a lista.
// Os efeitos acabam com a missão, mesmo se o jogador desmaiar ou voltar antes.
export function usarEfeitosDaProximaMissao() {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return [];
  const idsDosItens = saveAtual.efeitosDaProximaMissao;
  saveAtual.efeitosDaProximaMissao = [];
  salvarAgora();
  return idsDosItens;
}

// Libera os NPCs que o jogador já pode usar (GDD 3.2). Devolve os ids dos que acabaram de
// aparecer (lista vazia se nenhum).
export function liberarNpcsNovos() {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return [];
  const novos = procurarNpcsParaLiberar(saveAtual);
  if (novos.length > 0) {
    saveAtual.npcsLiberados.push(...novos);
    salvarAgora();
  }
  return novos;
}

export function obterSaveAtual() {
  return indiceDoSaveAtual === null ? null : dadosDoArquivo.tanques[indiceDoSaveAtual];
}

// Soma o tempo de jogo. Chamado a cada quadro enquanto o jogador está jogando
// (HUB e missões, não nos menus). Salva sozinho a cada alguns segundos.
export function contarTempoJogado(segundos) {
  const saveAtual = obterSaveAtual();
  if (!saveAtual) return;
  saveAtual.segundosJogados += segundos;
  segundosDesdeUltimoSalvamento += segundos;
  if (segundosDesdeUltimoSalvamento >= SEGUNDOS_ENTRE_SALVAMENTOS) salvarAgora();
}

// 3725 segundos -> "01:02:05"
export function formatarTempoJogado(segundosJogados) {
  const segundosInteiros = Math.floor(segundosJogados);
  const horas = Math.floor(segundosInteiros / 3600);
  const minutos = Math.floor((segundosInteiros % 3600) / 60);
  const segundos = segundosInteiros % 60;
  return [horas, minutos, segundos].map((parte) => String(parte).padStart(2, '0')).join(':');
}
