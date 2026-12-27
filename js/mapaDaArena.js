// Arquipélago (GDD 8.2 e 13): a única fase do jogo.
// Versão 1.0.7 (pedido do dono): o chefe saiu e a arena virou uma sequência de ILHAS tropicais.
// - O jogador luta 3 ondas numa ilha (telaDeMissao.js). Quando vence, a PRÓXIMA ilha e uma
//   PASSAGEM de areia sobem do mar ("fazerProximaIlhaSubir").
// - Quando ele entra na ilha nova, a antiga e a passagem afundam. Aí tudo se repete, mais longe
//   (sempre para o norte) e mais difícil.
// São 3 LUGARES de ilha, que trocam de papel: a "atual" (onde se luta) e as que sobem do mar.
// Versão 1.0.49 (pedido do dono): depois do chefe das ilhas 1 a 3 sobem DUAS ilhas, cada uma com a sua
// passagem, e entre elas um poste com os nomes (placaDaEscolha.js). O jogador escolhe; a outra afunda e pode
// voltar mais adiante. A ilha 1, o Kraken e a final vêm sozinhas.
// Versão 1.1.5 (pedido do dono): cada tema são TRÊS ilhas iguais seguidas, uma coisa em cada: onda, onda e chefe
// (passoDoTema). Sobem sempre duas passagens; entre as ondas as duas ilhas são do mesmo tema e muda só o PRÊMIO
// (premios.js), que vai escrito na placa. Depois do chefe muda também o tema.
// Versão 1.1.12 (pedido do dono): o mundo todo é uma grade só de blocos de 2 m. As ilhas e as pontes (ponteDeBlocos.js)
// se encaixam sem emenda, e onde cada uma fica está em mapasDoMundo.js. "Passagem" aqui é o caminho: a ponte, a ilha
// aonde ela leva e o prêmio.
// Quem decide onde se pode andar é terreno.js: o objeto "arena" muda de formas conforme a fase.
// Sempre de dia (o ciclo de dia e noite saiu na 1.0.7: o visual ficou só claro e alegre).
// Versão 1.0.23 (pedido do dono): a partida começa no HUB (a casa do macaquinho, "ilha 0"), já
// ligado à ilha 1 pela passagem; as ondas só começam quando ele chega lá (telaDeMissao.js).
// Versão 1.0.26 (pedido do dono): depois do Kraken vem a ILHA FINAL (tropical, sem ondas) com a MACAQUINHA (macaquinha.js); quando ela sobe, o céu clareia num pôr do sol rosa (1.0.34).
// A ordem dos temas é fixa (versão 1.0.83). Cada ilha de luta é sorteada ao subir: a forma, os obstáculos e as armadilhas
// (versão 1.1.8, pedido do dono; ilhaDeBlocos.js). Os modelos ficam prontos, e um lugar "veste" um deles.
// Versão 1.0.40 (etapa R6): depois delas vem o CEMITÉRIO DE NAVIOS (navio.js), onde se luta
// com o Kraken; a ilha da macaquinha passou a ser a 6.
// Na passagem, o céu, a neblina, as luzes, as nuvens e o mar mudam aos poucos do tipo da ilha de
// trás para o da nova (conforme o jogador anda); na vulcânica sobe um vulcão no fundo, no gelo neva.
import { ONDAS_ANTES_DO_CHEFE, TIPOS_DE_BICHO } from './arcade.js';
import { criarCenaDoMapa, OPCOES_DOS_MAPAS } from './cenario.js';
import { criarMobsDoMapa } from './mobs.js';
import { prepararPeixeDesenho } from './peixeDesenho.js';
import { criarObjetosDestrutiveis } from './objetosDestrutiveis.js';
import * as THREE from 'three';
import { estaNaLama } from './pocasDeLama.js';
import { obterBioma, BIOMA_VULCANICO, BIOMA_DE_GELO, BIOMA_DO_ABISMO, BIOMA_DO_CEMITERIO, CEU_DO_POR_DO_SOL } from './biomas.js';
import { adicionarCeuDeCores } from './ceu.js';
import { criarNuvens } from './nuvens.js';
import { criarAguaDaIlha, MAR_TROPICAL } from './aguaDaIlha.js';
import { criarVulcaoDoFundo } from './vulcao.js';
import { criarEnfeitesDoHub } from './hub.js';
import { Z_DA_TRILHA } from './ilhaDeCasa.js';
import { criarPlacaDaEscolha } from './placaDaEscolha.js';
import { PREMIO_DA_PRIMEIRA_ILHA, PREMIO_DO_KRAKEN } from './premios.js';
import { criarMacaquinha } from './macaquinha.js';
import { criarSolSePondo } from './porDoSol.js';
import { criarBarracaDoVendedor, SOLIDOS_DA_BARRACA } from './ilhaDoVendedor.js';
import { criarMoradoresDoHub } from './moradores.js';
import { criarDecoracaoDoHub, criarModeloDaDecoracao } from './modelosDaDecoracao.js';
import { criarArrumadorDeEnfeites } from './arrumadorDeEnfeites.js';
import { LUGARES_DA_DECORACAO, lerMontado } from './decoracao.js';
import { criarCorreio, LUGAR_DELA_EM_CASA } from './correio.js';
import { criarCantinhoDaMacaquinha, LUGAR_DA_MACAQUINHA, LUGAR_DO_PIQUENIQUE } from './ilhaDaMacaquinha.js';
import { viuOFinal, contarChegadas } from './historia.js';
import { atualizarEscuridao, atualizarEscuridaoDoChefe, pedirLuz, lerForcaDasPlantas } from './escuridao.js';
import { criarModeloDoNavio } from './navio.js';
import { criarNeve } from './neve.js';
import { criarModeloDeBlocos } from './ilhaDeBlocos.js';
import { criarIlhasDaAbertura } from './ilhasDaAbertura.js';
import { medirCostaDaIlha, RAIO_DA_ILHA, NIVEL_DO_MAR } from './ilhas.js';
import { juntarGrades, TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { listarMapasDeOnda, obterMapa } from './mapasDoDono.js';
import { criarPonte } from './ponteDeBlocos.js';
import { criarModeloDaSalaDeDebug, CEU_DA_SALA } from './salaDeDebug.js';

// ===== Valores para ajustar testando =====
const LUGAR_DA_PLACA_DA_ESCOLHA = 16.1; // metros ao norte do meio da ilha: na borda de lá do caminho, onde ele se divide (8 até a 1.1.19)
const COMECO_DA_PONTE = 9; // metros do meio da ilha: ali o céu começa a mudar, e a 9 m da outra já mudou...
const FIM_DO_TRONCO = { paraOLado: 3, paraONorte: 15 }; // ...mas com duas pontes, só depois da curva: antes não se sabe a escolha
const COSTA_DO_NAVIO = 2.6; // metros
const ALTURA_DO_FUNDO = -8; // metros: onde a ilha fica escondida
const SEGUNDOS_PARA_SUBIR = 1; // versão 1.1.4, pedido do dono: bem mais rápido (eram 4)
const ATRASO_DA_SEGUNDA_ILHA = 1.3; // segundos: sobe quando a câmera da apresentação chega nela (versão 1.1.6)
const SEGUNDOS_PARA_AFUNDAR = 3;
const ENTROU_NA_ILHA_NOVA = RAIO_DA_ILHA - 3; // metros do meio: o jogador chegou
const RAIO_DO_RASO = RAIO_DA_ILHA + 3.5; // a água clareia em cima de uma ilha que está quase saindo do mar
const ALTURA_EM_QUE_O_RASO_APARECE = -6;
// Pontos de jogo
const INICIO = { x: 0, z: Z_DA_TRILHA }; // na parte Praia da casa (versão 1.0.53)
const RAIO_DOS_MOBS = 6.5; // metros: onde os mobs ficam guardados (as ondas os chamam)
// Céu e neblina (mais longe que antes: o mar aberto e a próxima ilha aparecem)
const INICIO_DA_NEBLINA = 22;
const FIM_DA_NEBLINA = 62;
// Os temas de sempre, na ordem em que aparecem (o Recife e o Mangue saíram na versão 1.1.7, pedido do dono). A
// primeira luta é sempre na Tropical; depois ele escolhe entre as duas primeiras da lista que ainda não visitou, a
// primeira à esquerda
const TIPOS_DE_ILHA = ['tropical', 'vulcanica', 'gelo'];
const TEMAS_POR_PARTIDA = 3; // e o Kraken: 4 chefes
// Ilha secreta (versão 1.0.47, etapa R12): entra na escolha depois da 1ª chegada até a macaquinha
const TIPOS_SECRETOS = ['abismo'];
// O chefe da Tropical é sempre a Tamarutaca. O Crocodilo-marinho é um encontro raro (versão 1.1.28, pedido do dono): em
// poucas partidas ele fica no lugar de uma das ondas dela, numa ilha com poças de lama ('lama' em ilhaDeBlocos.js)
const CHANCE_DO_CROCODILO = 0.15;
const ONDAS_ONDE_ELE_APARECE = [2, 3]; // na 1ª, não: ainda não há bicho na mão
// Ilha do vendedor (versão 1.0.59, pedido do dono; ilhaDoVendedor.js): sempre à direita, uma vez por partida. Desde a
// versão 1.1.6, ao lado do navio do Kraken: não tira o lugar de nenhum tema
const LUZ_DA_PLANTA = { raio: 1.5, forca: 0.7 }; // metros em volta dela, sempre
const RAIO_DA_PLANTA_ACESA = 6.5; // metros
const TEMPO_APAGANDO = 1.2; // segundos: a luz encolhe no fim
const LUZ_DA_ARMADILHA = { parada: 1.1, acesa: 2.6 }; // metros: as anêmonas do Abismo
const LUZ_DA_PLACA = { raio: 4, forca: 1 }; // para ler o prêmio no escuro (versão 1.1.5)
const LUZ_DE_QUEM_VAI_ATACAR = { raio: 1.6, forca: 0.8 }; // o aviso do bicho aparece no escuro
const NEVE_MARINHA = 0.4; // os farelos que caem no Abismo, em relação à neve
export const NOMES_DAS_ILHAS = { abismo: 'ABISMO', tropical: 'TROPICAL', vulcanica: 'VULCÂNICA', gelo: 'GELO', navio: 'CEMITÉRIO DE NAVIOS', vendedor: 'VENDEDOR' };
export const ILHA_DO_KRAKEN = TEMAS_POR_PARTIDA + 1;
const ILHA_FINAL = ILHA_DO_KRAKEN + 1; // a da macaquinha
const MAPA_DO_LUGAR = { casa: 'casa', navio: 'navio', vendedor: 'vendedor', final: 'macaquinha' }; // as ilhas que não são sorteadas (mapasDoMundo.js)
const SEMENTE_DOS_MAPAS = 6; // dos enfeites do chão das ilhas desenhadas
const PASSO_DO_CHEFE = ONDAS_ANTES_DO_CHEFE + 1; // a última ilha de cada tema
// ========================================

const PALETAS = { tropical: obterBioma().paleta, vulcanica: BIOMA_VULCANICO.paleta, gelo: BIOMA_DE_GELO.paleta };
const PALETAS_SECRETAS = { abismo: BIOMA_DO_ABISMO.paleta };

// Pontos dos mobs: numa roda em volta do meio (só o lugar de guardar)
function criarGruposDeMobs() {
  return Object.entries(TIPOS_DE_BICHO).map(([tipoDoMob, quantidade]) => ({
    tipoDoMob,
    posicoes: Array.from({ length: quantidade }, (_, i) => {
      const angulo = (i / quantidade) * Math.PI * 2;
      return [Math.sin(angulo) * RAIO_DOS_MOBS, Math.cos(angulo) * RAIO_DOS_MOBS, 0];
    }),
  }));
}

// Suaviza o começo e o fim de um movimento de 0 a 1
const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);

// Devolve o mapa no formato que a tela de missão usa (telaDeMissao.js)
export function criarArena() {
  const bioma = obterBioma();
  const cena = criarCenaDoMapa({
    corDoCeu: bioma.corDaNeblina, inicioDaNeblina: INICIO_DA_NEBLINA, fimDaNeblina: FIM_DA_NEBLINA,
    corDaLuzAmbiente: bioma.corDaLuzAmbiente, corDoSol: bioma.corDoSol,
  });
  adicionarCeuDeCores(cena, bioma.ceu);
  const nuvens = criarNuvens(bioma.ceu);
  cena.add(...nuvens.malhas);
  const agua = criarAguaDaIlha();
  cena.add(agua.malha);

  // Vulcão do fundo e as cores de antes e depois da mudança do céu (versão 1.0.21)
  const vulcao = criarVulcaoDoFundo();
  cena.add(vulcao.grupo);
  const luzAmbiente = cena.children.find((objeto) => objeto.isAmbientLight);
  const sol = cena.children.find((objeto) => objeto.isDirectionalLight);
  const coresTropicais = {
    alto: cena.background.clone(), neblina: cena.fog.color.clone(),
    luzAmbiente: luzAmbiente.color.clone(), sol: sol.color.clone(),
  };
  const lerCoresDoCeu = (ceu) => ({
    alto: new THREE.Color(ceu.ceuAlto), neblina: new THREE.Color(ceu.corDaNeblina),
    luzAmbiente: new THREE.Color(ceu.corDaLuzAmbiente), sol: new THREE.Color(ceu.corDoSol),
    nuvens: new THREE.Color(ceu.corDasNuvens),
    mar: Object.fromEntries(Object.entries(ceu.coresDoMar).map(([nome, cor]) => [nome, new THREE.Color(cor)])),
  });
  coresTropicais.mar = MAR_TROPICAL;
  coresTropicais.nuvens = new THREE.Color(0xffffff);
  // Um céu por tipo de ilha, e o pôr do sol da ilha final (versão 1.0.34)
  const ceus = {
    tropical: coresTropicais, vulcanica: lerCoresDoCeu(BIOMA_VULCANICO),
    gelo: lerCoresDoCeu(BIOMA_DE_GELO), vendedor: coresTropicais, abismo: lerCoresDoCeu(BIOMA_DO_ABISMO), navio: lerCoresDoCeu(BIOMA_DO_CEMITERIO), porDoSol: lerCoresDoCeu(CEU_DO_POR_DO_SOL), debug: lerCoresDoCeu(CEU_DA_SALA),
  };
  let ceuDeTras = 'tropical'; // o céu de onde se vem...
  let ceuDaFrente = 'tropical'; // ...o céu para onde se vai...
  let misturaDoCeu = 1; // ...e quanto dele já chegou (0 a 1)
  const corDasNuvensAgora = new THREE.Color(); // reaproveitada
  const solSePondo = criarSolSePondo();
  cena.add(solSePondo.grupo);
  const neve = criarNeve();
  cena.add(neve.malha);

  // Pedras e coqueiros quebram com 3 golpes (versão 1.0.18) e só voltam na próxima ilha
  const objetosDestrutiveis = criarObjetosDestrutiveis(cena, bioma.paleta, OPCOES_DOS_MAPAS);
  // Os modelos prontos, uma lista por tipo. Do mesmo tema aparecem 3 de uma vez (a ilha de agora e as duas que
  // sobem); os que faltam são montados na hora, com as mesmas geometrias (versão 1.1.5)
  const modelosPorTipo = {};
  function criarModelo(tipo) {
    const modelo = tipo === 'navio' ? criarModeloDoNavio(BIOMA_DO_CEMITERIO.paleta, OPCOES_DOS_MAPAS)
      : tipo === 'debug' ? criarModeloDaSalaDeDebug(OPCOES_DOS_MAPAS)
        : MAPA_DO_LUGAR[tipo] ? criarModeloDeBlocos(PALETAS.tropical, OPCOES_DOS_MAPAS, 'tropical', { temArmadilhas: false, temSorteio: false })
          : criarModeloDeBlocos(PALETAS[tipo] || PALETAS_SECRETAS[tipo] || PALETAS.tropical, OPCOES_DOS_MAPAS, tipo);
    modelo.grupo.visible = false;
    cena.add(modelo.grupo);
    modelo.objetos = [];
    completarObjetos(modelo, tipo);
    return modelo;
  }
  // Um objeto que quebra para cada pedra e coqueiro (o mapa desenhado pode ter pedido mais). Em casa não se luta
  function completarObjetos(modelo, tipo) {
    if (tipo === 'casa') return;
    modelo.objetos.push(...modelo.solidosLocais.slice(modelo.objetos.length).map((solido) => objetosDestrutiveis.criarObjeto(solido)));
  }
  const estaEmUso = (modelo) => ilhas.some((ilha) => ilha.modelo === modelo);
  function pegarModeloLivre(tipo) {
    const modelos = modelosPorTipo[tipo];
    const livre = modelos.find((modelo) => !estaEmUso(modelo));
    if (livre) return livre;
    modelos.push(criarModelo(tipo));
    return modelos[modelos.length - 1];
  }
  for (const tipo of TIPOS_DE_ILHA) modelosPorTipo[tipo] = [criarModelo(tipo)];
  const modeloDoNavio = criarModelo('navio');
  modelosPorTipo.navio = [modeloDoNavio];
  // Os 3 lugares de ilha. modelo, grupo e objetos: os do modelo vestido (vestirIlha)
  const GRUPO_VAZIO = new THREE.Group();
  const ilhas = [0, 1, 2].map(() => ({ modelo: null, grupo: GRUPO_VAZIO, objetos: [], tipo: 'nenhum', temLama: false, dono: null, ehVulcanica: false, ehHub: false, ehFinal: false, x: 0, z: 0, altura: ALTURA_DO_FUNDO }));
  // A casa tem um modelo só dela, comprido (versão 1.0.53); até a 1.0.52 era a 1ª ilha tropical
  const modeloDeCasa = criarModelo('casa');
  modelosPorTipo.casa = [modeloDeCasa];
  const enfeitesDoHub = criarEnfeitesDoHub(OPCOES_DOS_MAPAS);
  modeloDeCasa.grupo.add(enfeitesDoHub.grupo);
  const moradores = criarMoradoresDoHub(OPCOES_DOS_MAPAS); // versão 1.0.41 (etapa R8)
  enfeitesDoHub.grupo.add(moradores.grupo);
  const correio = criarCorreio(OPCOES_DOS_MAPAS); // a garrafa com bilhete (versão 1.0.43, etapa R9)
  enfeitesDoHub.grupo.add(correio.grupo);
  // A decoração comprada (versão 1.0.46, etapa R10)
  const decoracao = criarDecoracaoDoHub(OPCOES_DOS_MAPAS, enfeitesDoHub.cabana);
  const arrumador = criarArrumadorDeEnfeites(LUGARES_DA_DECORACAO, (id) => criarModeloDaDecoracao(id, OPCOES_DOS_MAPAS)); // os soltos (versão 1.0.56)
  enfeitesDoHub.grupo.add(decoracao.grupo, arrumador.grupo);
  // O que está no save aparece em casa
  function mostrarDecoracaoDoSave() {
    for (const { id, superficie } of LUGARES_DA_DECORACAO) if (!superficie) decoracao.mostrar(id, lerMontado(id));
    arrumador.arrumar();
  }

  // Os 2 caminhos: a ponte (ponteDeBlocos.js), a ilha aonde ela leva e o prêmio. x e z: o meio da
  // ilha de onde se sai; coluna e linha: onde fica o meio da outra, em blocos, a partir dali
  const passagens = [0, 1].map((indice) => {
    const passagem = { indice, ponte: criarPonte(OPCOES_DOS_MAPAS), ilha: null, premio: null, x: 0, z: 0, coluna: 0, linha: 0 };
    passagem.ponte.grupo.visible = false;
    cena.add(passagem.ponte.grupo);
    return passagem;
  });
  const placaDaEscolha = criarPlacaDaEscolha(OPCOES_DOS_MAPAS);
  cena.add(placaDaEscolha.grupo);
  // A macaquinha (versão 1.0.26): vai junto com o modelo da ilha final
  const macaquinha = criarMacaquinha(OPCOES_DOS_MAPAS);
  // A fila de ilhas da cutscene de abertura (versão 1.0.27)
  const ilhasDaAbertura = criarIlhasDaAbertura({
    cena, agua, paletas: PALETAS, opcoes: OPCOES_DOS_MAPAS,
    alturaDoFundo: ALTURA_DO_FUNDO, raioDoRaso: RAIO_DO_RASO,
    alturaEmQueORasoAparece: ALTURA_EM_QUE_O_RASO_APARECE,
  });
  // O chão de agora para terreno.js (o mesmo objeto o jogo todo; as listas mudam)
  const arena = { ilhas: [], solidos: [] };
  prepararPeixeDesenho(OPCOES_DOS_MAPAS); // pinta o peixe já no carregamento, com as opções do mapa
  const mobsDoMapa = criarMobsDoMapa(cena, criarGruposDeMobs(), OPCOES_DOS_MAPAS);

  // Estado do arquipélago
  let indiceDaAtual = 0; // qual dos lugares é a ilha onde se luta
  let numeroDaIlhaAtual = 0; // 0 = hub; 1 a 3, os temas; o navio; a final
  let passoDoTema = PASSO_DO_CHEFE; // 1 e 2 = ilhas de onda; o último = a do chefe (e casa, navio e final): dali muda o tema
  let premioDaIlhaAtual = null;
  let ordemDaPartida = TIPOS_DE_ILHA.slice(); // a 1ª ilha, e a fila da abertura
  let temCrocodilo = false; // nesta partida (ou na sala de testes) ele aparece...
  let ondaDoCrocodilo = 0; // ...no lugar desta onda
  let pedidas = []; // só para testes: os tipos das primeiras ilhas
  let podeTerVendedor = false; // solto, e ainda não apareceu nesta partida
  let vendedorVemJa = false; // só para testes: na primeira escolha
  let mapaPedido = null; // idem: o id do desenho da próxima ilha de onda
  const sementesPedidas = []; // só para testes: as próximas ilhas saem destes sorteios
  let vendedor = null; // a barraca, montada quando ele pode aparecer
  const visitadas = []; // os tipos das ilhas onde ele já lutou nesta partida
  let proximas = []; // as passagens em uso agora: uma, ou duas quando há escolha
  let mundo = null; // a grade da ilha atual, das pontes e das próximas, tudo junto (gradeDeBlocos.js)
  let fase = 'parada'; // 'parada' | 'subindo' | 'ligadas' (esperando o jogador) | 'afundando'
  let tempoDaFase = 0;
  const avisos = { aoLigar: null, aoChegarNaNova: null }; // a tela de missão escuta

  const { conves } = modeloDoNavio;
  const ilhaAtual = () => ilhas[indiceDaAtual];
  const outrasIlhas = () => ilhas.filter((ilha) => ilha !== ilhaAtual());

  // Põe a ilha no lugar e na altura dados (e conta para a água onde fica a praia dela)
  function posicionarIlha(ilha, x, z, altura) {
    ilha.x = x;
    ilha.z = z;
    for (const objeto of ilha.objetos) {
      objeto.x = objeto.solidoLocal.x + x;
      objeto.z = objeto.solidoLocal.z + z;
    }
    mudarAlturaDaIlha(ilha, altura);
  }
  // Mostra o modelo do tipo pedido no lugar da ilha (só com ela escondida no fundo)
  // ehDoChefe: a ilha do chefe é inteira e sem armadilhas (sorteioDaIlha.js)
  function vestirIlha(ilha, tipo, ehDoChefe = false) {
    despirIlha(ilha);
    const modelo = pegarModeloLivre(tipo);
    const idDoMapa = escolherMapa(tipo, ehDoChefe);
    const mapa = idDoMapa && obterMapa(idDoMapa);
    modelo.sortear?.(mapa ? SEMENTE_DOS_MAPAS : sementesPedidas.shift() ?? Math.floor(Math.random() * 2 ** 32), ehDoChefe, mapa);
    completarObjetos(modelo, tipo);
    const temLama = tipo === 'lama';
    Object.assign(ilha, { modelo, idDoMapa, grupo: modelo.grupo, objetos: modelo.objetos, tipo: temLama ? 'tropical' : tipo, temLama, ehVulcanica: tipo === 'vulcanica', vizinhas: undefined });
  }
  // O id do desenho desta ilha, ou null: sorteada (versão 1.1.13; mapasDoDono.js). Nas ondas, um dos desenhos do tema,
  // de preferência um que não esteja à vista
  function escolherMapa(tipo, ehDoChefe) {
    if (MAPA_DO_LUGAR[tipo]) return MAPA_DO_LUGAR[tipo];
    if (tipo === 'debug') return null; // sempre igual (salaDeDebug.js)
    if (ehDoChefe) return 'chefe-' + tipo;
    const pedido = mapaPedido;
    mapaPedido = null;
    if (pedido) return pedido;
    const podem = listarMapasDeOnda(tipo).filter(obterMapa);
    const novos = podem.filter((id) => !ilhas.some((ilha) => ilha.idDoMapa === id));
    const lista = novos.length > 0 ? novos : podem;
    return lista[Math.floor(Math.random() * lista.length)] ?? null;
  }
  // O lugar fica vazio, e o modelo, livre para outro
  function despirIlha(ilha) {
    if (!ilha.modelo) return;
    ilha.grupo.visible = false;
    if (macaquinha.modelo.parent === ilha.grupo) ilha.grupo.remove(macaquinha.modelo);
    for (const objeto of ilha.objetos) objeto.podeSerAcertado = false;
    Object.assign(ilha, { modelo: null, idDoMapa: null, grupo: GRUPO_VAZIO, objetos: [], tipo: 'nenhum', temLama: false, dono: null, ehVulcanica: false, ehHub: false, ehFinal: false });
  }
  function levarMacaquinhaParaCasa() {
    if (!viuOFinal()) return;
    enfeitesDoHub.grupo.add(macaquinha.modelo);
    macaquinha.modelo.position.set(LUGAR_DELA_EM_CASA.x, 0, LUGAR_DELA_EM_CASA.z);
    macaquinha.modelo.rotation.set(0, 0.4, 0);
  }

  // O céu, a neblina, as luzes, as nuvens e o mar: do céu de trás até "nome", "mistura" de 0 a 1.
  // As cores são copiadas em cima dos mesmos objetos (nada novo a cada quadro).
  function pintarCeu(nome, mistura) {
    ceuDaFrente = nome;
    misturaDoCeu = mistura;
    const de = ceus[ceuDeTras];
    const para = ceus[nome];
    cena.background.copy(de.alto).lerp(para.alto, mistura);
    cena.fog.color.copy(de.neblina).lerp(para.neblina, mistura);
    luzAmbiente.color.copy(de.luzAmbiente).lerp(para.luzAmbiente, mistura);
    sol.color.copy(de.sol).lerp(para.sol, mistura);
    nuvens.misturarCor(corDasNuvensAgora.copy(de.nuvens).lerp(para.nuvens, mistura), 1);
    agua.misturarCores(para.mar, mistura, de.mar);
  }
  // Na sala quadriculada não há (versão 1.1.18)
  function mostrarMarENuvens(aparecem) {
    for (const malha of [agua.malha, ...nuvens.malhas]) malha.visible = aparecem;
  }
  // A tinta do Kraken (versão 1.0.58): o céu, a neblina e o mar viram os da noite do Abismo, e voltam
  let noiteNaTela = 0;
  function escurecerCeu(quanto) {
    if (quanto === noiteNaTela) return;
    noiteNaTela = quanto;
    const { abismo } = ceus;
    pintarCeu(ceuDaFrente, misturaDoCeu);
    cena.background.lerp(abismo.alto, quanto);
    cena.fog.color.lerp(abismo.neblina, quanto);
    nuvens.misturarCor(corDasNuvensAgora.lerp(abismo.nuvens, quanto), 1);
    if (quanto > 0) agua.misturarCores(abismo.mar, quanto, ceus[ceuDaFrente].mar);
  }
  // Quanto do céu "nome" está na tela (0 a 1): o vulcão, a neve e o sol do fundo seguem isto
  const medirPesoDoCeu = (nome) => (ceuDaFrente === nome ? misturaDoCeu : 0) + (ceuDeTras === nome ? 1 - misturaDoCeu : 0);

  // Os tipos que podem sair nesta partida
  const lerTiposDaPartida = () => [...new Set([...TIPOS_DE_ILHA, ...(contarChegadas() >= 1 ? TIPOS_SECRETOS : []), ...pedidas])];
  // De quem são as ilhas de chefe (a tela cria os chefes que faltam): um por tipo, e 'lama', a do Crocodilo-marinho
  const lerDonosDaPartida = () => [...lerTiposDaPartida(), ...(temCrocodilo ? ['lama'] : [])];
  // As que não saem sempre só são montadas quando podem sair (o jogo abre mais rápido e gasta menos memória)
  function montarIlhasQueFaltam() {
    for (const tipo of lerDonosDaPartida()) modelosPorTipo[tipo] ||= [criarModelo(tipo)];
  }

  // O escuro do Abismo (e o da tinta do Kraken): luzes das plantas e de quem está para atacar; a do jogador é escuridao.js
  function iluminarOEscuro(posicaoDoJogador, segundos) {
    const doChefe = atualizarEscuridaoDoChefe(segundos);
    escurecerCeu(doChefe);
    const quanto = Math.max(medirPesoDoCeu('abismo'), doChefe);
    if (quanto > 0) {
      if (placaDaEscolha.grupo.visible) pedirLuz(placaDaEscolha.grupo.position.x, placaDaEscolha.grupo.position.z, LUZ_DA_PLACA.raio, LUZ_DA_PLACA.forca);
      const daqui = ilhaAtual();
      daqui.modelo?.armadilhas?.iluminar((x, z, estaPerigosa) => pedirLuz(daqui.x + x, daqui.z + z, estaPerigosa ? LUZ_DA_ARMADILHA.acesa : LUZ_DA_ARMADILHA.parada, estaPerigosa ? 1 : LUZ_DA_PLANTA.forca * lerForcaDasPlantas()));
      for (const ilha of ilhas) {
        if (ilha.tipo !== 'abismo' || !ilha.grupo.visible) continue;
        for (const objeto of ilha.objetos) {
          if (!objeto.acende) continue;
          const acesa = Math.min(1, objeto.tempoAcesa / TEMPO_APAGANDO);
          pedirLuz(objeto.x, objeto.z, LUZ_DA_PLANTA.raio + (RAIO_DA_PLANTA_ACESA - LUZ_DA_PLANTA.raio) * acesa, acesa > 0 ? 1 : LUZ_DA_PLANTA.forca * lerForcaDasPlantas());
        }
      }
      for (const mob of mobsDoMapa.mobs) {
        if (mob.aviso > 0.05 && mob.modelo.visible) pedirLuz(mob.x, mob.z, LUZ_DE_QUEM_VAI_ATACAR.raio, LUZ_DE_QUEM_VAI_ATACAR.forca);
      }
    }
    atualizarEscuridao(quanto, posicaoDoJogador, segundos);
  }

  // Os tipos das próximas ilhas: dois que ele ainda não visitou, sempre nos mesmos lados. No meio do tema, ou se só
  // sobrou um, as duas são iguais e ele escolhe só o prêmio (versão 1.1.5)
  const mudaDeTema = () => passoDoTema >= PASSO_DO_CHEFE;
  const vaiParaOChefe = () => passoDoTema + 1 === PASSO_DO_CHEFE; // a próxima ilha é a do chefe do tema
  const ehEncontroRaro = () => ilhaAtual().temLama && !mudaDeTema();
  function lerProximosTipos() {
    if (!mudaDeTema()) {
      const { tipo } = ilhaAtual();
      const proximo = tipo === 'tropical' && temCrocodilo && passoDoTema + 1 === ondaDoCrocodilo ? 'lama' : tipo;
      return [proximo, proximo];
    }
    const numero = numeroDaIlhaAtual + 1;
    if (numero === ILHA_FINAL) return ['final'];
    if (numero === ILHA_DO_KRAKEN) return juntarVendedor(['navio', 'navio'], true);
    if (numero === 1) return [ordemDaPartida[0]];
    const podem = lerTiposDaPartida();
    const pedida = pedidas[numero - 1];
    const daVez = [...new Set([...(pedida ? [pedida] : []), ...podem])];
    const tipos = daVez.filter((tipo) => !visitadas.includes(tipo)).slice(0, 2);
    return juntarVendedor(tipos.length > 1 ? tipos : [tipos[0], tipos[0]], vendedorVemJa);
  }
  // O vendedor fica no lugar da ilha da direita. O navio é um só: sem ele, há um caminho só
  function juntarVendedor(tipos, ehAVez) {
    if (podeTerVendedor && ehAVez) {
      podeTerVendedor = false;
      return [tipos[0], 'vendedor'];
    }
    return tipos[0] === 'navio' ? ['navio'] : tipos;
  }
  // Uma ilha tropical com a barraca no meio
  function montarIlhaDoVendedor() {
    if (vendedor) return;
    const modelo = criarModelo('vendedor');
    vendedor = criarBarracaDoVendedor(OPCOES_DOS_MAPAS);
    modelo.grupo.add(vendedor.grupo);
    modelosPorTipo.vendedor = [modelo];
  }
  // A da macaquinha (versão 1.0.77): tropical, com a casinha e o piquenique
  let cantinhoDela = null;
  function montarIlhaFinal() {
    if (cantinhoDela) return;
    const modelo = criarModelo('final');
    cantinhoDela = criarCantinhoDaMacaquinha(OPCOES_DOS_MAPAS);
    modelo.grupo.add(cantinhoDela.grupo);
    modelosPorTipo.final = [modelo];
  }
  function receberMacaquinha(ilha) {
    ilha.ehFinal = true;
    ilha.grupo.add(macaquinha.modelo);
    macaquinha.modelo.position.set(LUGAR_DA_MACAQUINHA.x, 0, LUGAR_DA_MACAQUINHA.z);
    macaquinha.modelo.rotation.set(0, 0, 0);
  }
  const ehDoVendedor = (ilha) => ilha.tipo === 'vendedor';
  // O jogador está nesta passagem?
  function estaNaPassagem({ ponte, ilha, x, z }, posicao) {
    return ponte.grade.temEm(posicao.x - x, posicao.z - z) || Math.hypot(posicao.x - ilha.x, posicao.z - ilha.z) < RAIO_DA_ILHA + 2;
  }

  // Quanto o jogador já andou da passagem (0 no começo, 1 no fim). Ela faz curva: soma o que andou para o norte e para o lado
  function medirAvancoNaPassagem({ ilha, x, z }, posicao) {
    const faltaParaOLado = Math.abs(ilha.x - x);
    const temEscolha = faltaParaOLado > 0;
    const comecoNoNorte = temEscolha ? FIM_DO_TRONCO.paraONorte : COMECO_DA_PONTE;
    const paraOLado = temEscolha ? faltaParaOLado - FIM_DO_TRONCO.paraOLado : 0;
    const paraONorte = Math.abs(ilha.z - z) - comecoNoNorte - COMECO_DA_PONTE;
    const andouParaOLado = Math.min(paraOLado, Math.max(0, (posicao.x - x) * Math.sign(ilha.x - x) - FIM_DO_TRONCO.paraOLado));
    const andouParaONorte = Math.min(paraONorte, Math.max(0, z - comecoNoNorte - posicao.z));
    return (andouParaOLado + andouParaONorte) / (paraOLado + paraONorte);
  }

  // Põe as próximas ilhas e as passagens no fundo do mar, já vestidas e com tudo inteiro
  // premios: um para cada passagem, da esquerda para a direita
  function prepararProximasIlhas(premios) {
    const tipos = lerProximosTipos();
    const temNome = mudaDeTema();
    const livres = outrasIlhas();
    livres.forEach(despirIlha);
    proximas = tipos.map((tipo, i) => {
      const idDaPonte = tipos.length === 1 ? 'ponteReta' : ['ponteDaEsquerda', 'ponteDaDireita'][i];
      return prepararCaminho(passagens[i], livres[i], tipo, idDaPonte);
    });
    montarMundo();
    if (tipos.length > 1) {
      proximas.forEach((passagem, i) => { passagem.premio = tipos[i] === 'vendedor' ? null : tipos[i] === 'navio' ? PREMIO_DO_KRAKEN : premios[i]; });
      placaDaEscolha.escrever(proximas.map(({ ilha, premio }) => ({ nome: temNome ? NOMES_DAS_ILHAS[ilha.tipo] : null, premio, ehDoChefe: vaiParaOChefe() })));
      placaDaEscolha.grupo.position.set(ilhaAtual().x, 0, ilhaAtual().z - LUGAR_DA_PLACA_DA_ESCOLHA);
    } else proximas[0].premio = { navio: PREMIO_DO_KRAKEN, final: null }[tipos[0]] ?? null;
  }
  function prepararCaminho(passagem, ilha, tipo, idDaPonte) {
    const atual = ilhaAtual();
    const mapaDaPonte = obterMapa(idDaPonte);
    const [coluna, linha] = mapaDaPonte.leva;
    vestirIlha(ilha, tipo, vaiParaOChefe() || tipo === 'lama');
    if (tipo === 'final') receberMacaquinha(ilha);
    Object.assign(passagem, { ilha, x: atual.x, z: atual.z, coluna, linha });
    posicionarIlha(ilha, atual.x + coluna * TAMANHO_DO_BLOCO, atual.z + linha * TAMANHO_DO_BLOCO, ALTURA_DO_FUNDO);
    restaurarObjetosDaIlha(ilha);
    const { grade } = atual.modelo; // no navio, o que já caiu não volta
    // A 2ª ponte não repete os blocos da 1ª
    const daPrimeira = passagem.indice === 1 ? passagens[0].ponte.grade : null;
    passagem.ponte.escolher(mapaDaPonte, (daColuna, daLinha) => Boolean(grade.tem(daColuna, daLinha) || daPrimeira?.tem(daColuna, daLinha) || ilha.modelo.grade.tem(daColuna - coluna, daLinha - linha)));
    mudarAlturaDaPassagem(passagem, ALTURA_DO_FUNDO);
    return passagem;
  }
  // Versão 1.1.12: a ilha atual, as pontes e as próximas são blocos da mesma grade. As que vão subir já são desenhadas
  // com a emenda aberta; a atual, só quando as pontes chegam (desenharIlha)
  function montarMundo() {
    const atual = ilhaAtual();
    const partes = [{ grade: atual.modelo.grade, coluna: 0, linha: 0 }];
    for (const { ponte, ilha, coluna, linha } of proximas) partes.push({ grade: ponte.grade, coluna: 0, linha: 0 }, { grade: ilha.modelo.grade, coluna, linha });
    mundo = juntarGrades(partes);
    const paleta = PALETAS[atual.tipo] || PALETAS_SECRETAS[atual.tipo];
    for (const { ponte, ilha, coluna, linha } of proximas) {
      ponte.desenhar(paleta || PALETAS.tropical, paleta ? atual.tipo : 'tropical', atual.x, atual.z, mundo.tem);
      desenharIlha(ilha, coluna, linha, mundo);
    }
  }
  // vizinhas: a grade do mundo, com as pontes ligadas, ou null (sozinha no mar). Só redesenha se mudou
  function desenharIlha(ilha, coluna, linha, vizinhas) {
    if (ilha.vizinhas === vizinhas) return;
    ilha.vizinhas = vizinhas;
    ilha.modelo.desenharPiso(ilha.x, ilha.z, vizinhas ? (daColuna, daLinha) => vizinhas.tem(daColuna + coluna, daLinha + linha) : undefined);
  }

  // A ilha vai ser usada de novo: pedras e coqueiros voltam inteiros
  function restaurarObjetosDaIlha(ilha) {
    for (const objeto of ilha.objetos) objetosDestrutiveis.restaurar(objeto);
  }
  function mudarAlturaDaIlha(ilha, altura) {
    ilha.altura = altura;
    ilha.grupo.position.set(ilha.x, altura, ilha.z);
    ilha.grupo.visible = altura > ALTURA_DO_FUNDO + 0.5;
    // Em volta do navio o mar é fundo, e a espuma da praia fica escondida embaixo do convés
    const ehNavio = ilha.tipo === 'navio';
    const raso = altura > ALTURA_EM_QUE_O_RASO_APARECE && !ehNavio ? RAIO_DO_RASO : 0;
    agua.definirCostaDaIlha(ilhas.indexOf(ilha), ilha.x, ilha.z, ehNavio ? Math.min(COSTA_DO_NAVIO, medirCostaDaIlha(altura)) : medirCostaDaIlha(altura), raso, ilha.modelo?.mapaDaCosta);
  }
  function mudarAlturaDaPassagem(passagem, altura) {
    const { ponte: { grupo, meio, mapaDaCosta }, indice, x, z } = passagem;
    grupo.position.set(x, altura, z);
    grupo.visible = altura > ALTURA_DO_FUNDO + 0.5;
    const raso = altura > ALTURA_EM_QUE_O_RASO_APARECE ? RAIO_DO_RASO : 0;
    agua.definirCostaDaPonte(indice, x + (meio?.x ?? 0), z + (meio?.z ?? 0), medirCostaDaIlha(altura), raso, mapaDaCosta);
  }

  function mudarAlturaDasProximas(altura) {
    for (const passagem of proximas) {
      mudarAlturaDaIlha(passagem.ilha, altura);
      mudarAlturaDaPassagem(passagem, altura);
    }
    mudarAlturaDaPlaca(altura);
  }
  // Brota do chão no fim da subida e some com as passagens
  function mudarAlturaDaPlaca(altura) {
    placaDaEscolha.grupo.visible = proximas.length > 1 && altura > -3;
    placaDaEscolha.grupo.position.y = Math.min(0, altura * 1.2);
  }

  // Sólidos de uma ilha no mundo (pedras e coqueiros em volta do meio dela; os quebrados não contam).
  // "origem" é o sólido local (para achar qual sumiu quando um objeto quebra).
  const solidosDaIlha = (ilha) => [
    ...ilha.objetos
      .filter((objeto) => !objeto.estaQuebrado)
      .map((objeto) => ({ ...objeto.solidoLocal, x: objeto.x, z: objeto.z, origem: objeto.solidoLocal })),
    ...(ilha.modelo.armadilhas?.lerSolidos() || []).map((solido) => ({ ...solido, x: solido.x + ilha.x, z: solido.z + ilha.z })),
    ...(ehDoVendedor(ilha) ? SOLIDOS_DA_BARRACA.map((solido) => ({ ...solido, x: solido.x + ilha.x, z: solido.z + ilha.z })) : []),
    ...(ilha.ehFinal ? cantinhoDela.solidosLocais.map((solido) => ({ ...solido, x: solido.x + ilha.x, z: solido.z + ilha.z })) : []),
    // A cabana e os moradores do hub (não quebram)
    ...(ilha.ehHub ? [...enfeitesDoHub.solidosLocais, ...moradores.lerSolidos(), ...correio.lerSolidos(), ...decoracao.lerSolidos(), ...arrumador.lerSolidos()].map((solido) => ({ ...solido, x: solido.x + ilha.x, z: solido.z + ilha.z })) : []),
  ];
  const formaDaIlha = (ilha) => ({ x: ilha.x, z: ilha.z, grade: ilha.modelo.grade, cortes: ilha.modelo.cortes });

  // Metros do meio até a beira numa direção: até o último bloco
  function medirAteABeira({ modelo }, direcaoX, direcaoZ) {
    let metros = RAIO_DA_ILHA + 2;
    while (metros > 1 && !modelo.grade.temEm(direcaoX * metros, direcaoZ * metros)) metros -= 0.25;
    return metros;
  }

  // Muda as formas onde se anda: só a ilha atual, ou ela e as próximas, ligadas pelas pontes
  function definirChao(temPassagens) {
    const ilhasDoChao = [ilhaAtual(), ...(temPassagens ? proximas.map((passagem) => passagem.ilha) : [])];
    const atual = ilhaAtual();
    // Com as pontes, um chão só
    arena.ilhas = temPassagens ? [{ x: atual.x, z: atual.z, grade: mundo }] : [formaDaIlha(atual)];
    desenharIlha(atual, 0, 0, temPassagens ? mundo : null);
    arena.solidos = ilhasDoChao.flatMap(solidosDaIlha);
    // Só dá para bater nos objetos das ilhas onde se anda (do modelo vestido)
    for (const ilha of ilhas) {
      const estaNoChao = ilhasDoChao.includes(ilha);
      for (const objeto of ilha.objetos) objeto.podeSerAcertado = estaNoChao && !objeto.estaQuebrado;
    }
  }

  // Quebrou: o sólido sai do chão (quem estava em cima cai)
  objetosDestrutiveis.aoQuebrarNoMapa = (objeto) => {
    const indice = arena.solidos.findIndex((solido) => solido.origem === objeto.solidoLocal);
    if (indice >= 0) arena.solidos.splice(indice, 1);
  };

  return {
    cena,
    arena, // o chão para terreno.js (definirTerreno)
    obstaculos: [], // os sólidos ficam em terreno.js
    limite: 100000, // as ilhas vão para o norte sem fim: quem segura é terreno.js
    posicaoInicial: { x: INICIO.x, z: INICIO.z, y: 0 },
    anguloInicial: Math.PI, // olhando para o norte (para cima na tela)
    inicioDaNeblina: INICIO_DA_NEBLINA,
    fimDaNeblina: FIM_DA_NEBLINA,
    mobsDoMapa,
    objetosDestrutiveis, // pedras e coqueiros que quebram (versão 1.0.18)
    avisos,
    lerFase: () => fase,
    moradores, // em casa (versão 1.0.41)
    correio, // idem (versão 1.0.43)
    decoracao, // idem (versão 1.0.46)
    arrumador, // idem (versão 1.0.56)
    // O que está montado no save aparece em casa, e o chão conta os enfeites que bloqueiam
    arrumarDecoracao() {
      mostrarDecoracaoDoSave();
      if (ilhaAtual().ehHub) definirChao(true);
    },
    // Em casa ela olha para o macaquinho (x e z em volta do meio da ilha)
    virarMacaquinhaEmCasa(x, z, segundos) {
      if (macaquinha.modelo.parent !== enfeitesDoHub.grupo) return;
      const { position, rotation } = macaquinha.modelo;
      const falta = Math.atan2(x - position.x, z - position.z) - rotation.y;
      rotation.y += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-4 * segundos));
    },
    conves, // os pedaços do navio que quebram (versão 1.0.40)
    lerCentroDaIlha: () => ilhaAtual(), // { x, z } da ilha onde se luta
    estaNaIlhaDoVendedor: () => ehDoVendedor(ilhaAtual()), // versão 1.0.59
    lerVendedor: () => vendedor, // a barraca (null: ainda não montada)
    lerNumeroDaIlha: () => numeroDaIlhaAtual,
    // Em que ilha do tema ele está: 1 a 3 são de onda; ehDoChefe, a última (versão 1.1.5)
    lerPassoDoTema: () => passoDoTema,
    ehIlhaDoChefe: () => mudaDeTema(),
    ehEncontroRaro, // o Crocodilo-marinho no lugar de uma onda
    lerPremioDaIlha: () => premioDaIlhaAtual, // o que ele ganha se vencer (null: nada)
    lerTipoDaIlha: () => ilhaAtual().tipo, // um dos TIPOS_DE_ILHA, dos TIPOS_SECRETOS ou 'navio'
    lerDonoDaIlha: () => ilhaAtual().dono ?? (ilhaAtual().temLama ? 'lama' : ilhaAtual().tipo), // que chefe mora nela
    // Venceu o chefe do Abismo: todas as plantas acendem de uma vez, até a ilha afundar
    acenderIlha() {
      for (const objeto of ilhaAtual().objetos) if (objeto.acende) objeto.tempoAcesa = 600;
    },
    // As que sobem do mar, da esquerda para a direita: [{ x, z, tipo, ehFinal }] (uma ou duas)
    lerProximasIlhas: () => proximas.map((passagem) => passagem.ilha),
    // Só para testes: o que há em cada uma, na mesma ordem
    lerConviteDasProximas: () => proximas.map(({ ilha, premio }) => ({ tipo: ilha.tipo, premio, onda: mudaDeTema() ? 1 : passoDoTema + 1, ehDoChefe: vaiParaOChefe() })),
    lerDonosDaPartida,
    // O gelo que escorrega (versão 1.0.37): os blocos de gelo liso da ilha de gelo
    ehGeloNoChao: (x, z) => ilhas.some((ilha) => ilha.tipo === 'gelo' && ilha.altura > -0.5 && ilha.modelo.temGelo(x - ilha.x, z - ilha.z)),
    // A lama (versão 1.0.48): deixa lento quem pisa nela (nas raízes, não)
    ehLamaNoChao(x, z) {
      for (const ilha of ilhas) {
        if (ilha.temLama && ilha.altura > -0.5 && estaNaLama( x - ilha.x, z - ilha.z)) return true;
      }
      return false;
    },
    // As poças da ilha onde se luta, no mundo (o Crocodilo-marinho salta delas)
    lerPocasDaIlha() {
      const ilha = ilhaAtual();
      return ilha.temLama ? ilha.modelo.pocasLocais.map(([x, z, raio]) => ({ x: ilha.x + x, z: ilha.z + z, raio })) : [];
    },
    lerCaminhosDaLava: () => ilhaAtual().modelo.caminhosDaLava || [], // as rachaduras, em volta do meio (chaoQuente.js)
    // Armadilhas (versão 1.1.8, armadilhas.js) da ilha onde se luta. eventos: { ferir(x, z), atacar(tipo) }
    atualizarArmadilhas(segundos, posicaoDoJogador, estaLigada, eventos) {
      const { x, z, modelo } = ilhaAtual();
      modelo?.armadilhas?.atualizar(segundos, posicaoDoJogador.x - x, posicaoDoJogador.y, posicaoDoJogador.z - z, estaLigada, eventos, x, z);
    },
    pedirSementes: (...sementes) => sementesPedidas.push(...sementes), // só para testes
    estaNaIlhaVulcanica: () => ilhaAtual().ehVulcanica, // escolhe o chefe e liga o chão quente (versão 1.0.33)
    // Buracos da Moreia na ilha onde se luta, no mundo: [{ x, z }, ...] (vazio nas dos outros)
    lerBuracosDaIlha() {
      const ilha = ilhaAtual();
      return ilha.modelo.buracosLocais.map(([x, z]) => ({ x: ilha.x + x, z: ilha.z + z }));
    },
    // Ponto no mar (versão 1.0.11): "distanciaDaPraia" metros para fora da ilha onde se luta, na
    // direção de (x, z) a partir do meio dela; y = altura da água. Os mobs pulam dali para a ilha
    // e o bicho trocado é jogado ali.
    acharPontoNoMar(x, z, distanciaDaPraia, saida) {
      const ilha = ilhaAtual();
      let direcaoX = x - ilha.x;
      let direcaoZ = z - ilha.z;
      const distancia = Math.hypot(direcaoX, direcaoZ);
      if (distancia < 0.01) {
        direcaoX = 0;
        direcaoZ = 1;
      } else {
        direcaoX /= distancia;
        direcaoZ /= distancia;
      }
      const ateABeira = medirAteABeira(ilha, direcaoX, direcaoZ);
      saida.x = ilha.x + direcaoX * (ateABeira + distanciaDaPraia);
      saida.z = ilha.z + direcaoZ * (ateABeira + distanciaDaPraia);
      saida.y = NIVEL_DO_MAR;
      return saida;
    },
    // Toda vez que o jogador entra: volta para a primeira ilha.
    // primeiras: só para testes, os tipos das primeiras ilhas ('lama': a Tropical com o Crocodilo-marinho)
    reiniciar({ primeiras = [], temVendedor = false, vendedorJa = false } = {}) {
      temCrocodilo = primeiras.includes('lama') || (!primeiras.includes('tropical') && Math.random() < CHANCE_DO_CROCODILO);
      ondaDoCrocodilo = ONDAS_ONDE_ELE_APARECE[Math.floor(Math.random() * ONDAS_ONDE_ELE_APARECE.length)];
      pedidas = [...new Set(primeiras.map((tipo) => (tipo === 'lama' ? 'tropical' : tipo)))];
      podeTerVendedor = temVendedor || vendedorJa;
      vendedorVemJa = vendedorJa;
      if (podeTerVendedor) montarIlhaDoVendedor();
      montarIlhaFinal();
      solSePondo.reiniciar();
      visitadas.length = 0;
      ordemDaPartida = [...new Set([...pedidas, ...TIPOS_DE_ILHA])].slice(0, TEMAS_POR_PARTIDA);
      montarIlhasQueFaltam();
      ilhasDaAbertura.arrumar(ordemDaPartida);
      mobsDoMapa.reiniciar();
      nuvens.reiniciar();
      indiceDaAtual = 0;
      numeroDaIlhaAtual = 0;
      passoDoTema = PASSO_DO_CHEFE;
      premioDaIlhaAtual = null;
      for (const ilha of ilhas) {
        despirIlha(ilha);
        mudarAlturaDaIlha(ilha, ALTURA_DO_FUNDO);
      }
      passagens.forEach((passagem) => mudarAlturaDaPassagem(passagem, ALTURA_DO_FUNDO));
      vestirIlha(ilhas[0], 'casa');
      ceuDeTras = 'tropical'; // o céu volta a ser tropical
      mostrarMarENuvens(true);
      pintarCeu('tropical', 1);
      // O hub (versão 1.0.23): o 1º lugar com a cabana e a placa; a ilha 1 e a passagem já estão
      // em cima, reto para o norte, esperando o jogador
      ilhas[0].ehHub = true;
      moradores.arrumar();
      correio.arrumar();
      mostrarDecoracaoDoSave();
      levarMacaquinhaParaCasa();
      posicionarIlha(ilhas[0], 0, 0, 0);
      restaurarObjetosDaIlha(ilhas[0]);
      prepararProximasIlhas();
      proximas[0].premio = PREMIO_DA_PRIMEIRA_ILHA;
      mudarAlturaDasProximas(0);
      fase = 'ligadas';
      tempoDaFase = 0;
      definirChao(true);
    },
    // Sala de testes (versão 1.0.63): só uma ilha do tipo pedido, no meio do mar, sem passagens
    // ehDeOnda: com armadilhas, como as das ondas (versão 1.1.8)
    // dono: com o tipo 'debug' (a sala quadriculada, versão 1.1.18), a ilha do chefe que vai lutar nela
    irParaIlhaDeTeste(tipo, ehDeOnda = false, dono = null) {
      const deQuem = tipo === 'debug' ? dono : tipo;
      temCrocodilo = deQuem === 'lama';
      if (tipo === 'vendedor') montarIlhaDoVendedor();
      else if (tipo !== 'final' && !temCrocodilo) pedidas = [deQuem]; // as secretas também são montadas
      montarIlhasQueFaltam();
      if (tipo === 'debug') modelosPorTipo.debug ||= [criarModelo('debug')];
      proximas = [];
      for (const ilha of ilhas) {
        despirIlha(ilha);
        mudarAlturaDaIlha(ilha, ALTURA_DO_FUNDO);
      }
      passagens.forEach((passagem) => mudarAlturaDaPassagem(passagem, ALTURA_DO_FUNDO));
      mudarAlturaDaPlaca(ALTURA_DO_FUNDO);
      indiceDaAtual = 0;
      numeroDaIlhaAtual = 1;
      passoDoTema = PASSO_DO_CHEFE;
      premioDaIlhaAtual = null;
      vestirIlha(ilhas[0], tipo, !ehDeOnda);
      if (tipo === 'debug') {
        ilhas[0].dono = dono;
        ilhas[0].temLama = temCrocodilo;
        ilhas[0].modelo.vestirPara(dono);
      }
      mostrarMarENuvens(tipo !== 'debug');
      if (tipo === 'final') receberMacaquinha(ilhas[0]);
      ceuDeTras = tipo === 'final' ? 'porDoSol' : ilhas[0].tipo;
      pintarCeu(ceuDeTras, 1);
      posicionarIlha(ilhas[0], 0, 0, 0);
      restaurarObjetosDaIlha(ilhas[0]);
      fase = 'parada';
      definirChao(false);
    },
    // Editor de mapas (versão 1.1.13): a próxima ilha de onda sai deste desenho
    pedirMapa(id) {
      mapaPedido = id;
    },
    // Idem, na sala de testes: as duas pontes, já em cima e ligadas à ilha de agora
    ligarPontesDeTeste(premios) {
      passoDoTema = 1;
      prepararProximasIlhas(premios);
      mudarAlturaDasProximas(0);
      fase = 'ligadas';
      tempoDaFase = 0;
      definirChao(true);
    },
    // Testes no jogo (versão 1.1.11): a ilha de onda onde ele está vira, no mesmo lugar, a do chefe do tema
    virarIlhaDoChefe(jaGanhouOPremio) {
      const atual = ilhaAtual();
      const { tipo } = atual;
      if (jaGanhouOPremio) premioDaIlhaAtual = proximas[0]?.premio ?? null;
      for (const ilha of outrasIlhas()) {
        despirIlha(ilha);
        mudarAlturaDaIlha(ilha, ALTURA_DO_FUNDO);
      }
      passagens.forEach((passagem) => mudarAlturaDaPassagem(passagem, ALTURA_DO_FUNDO));
      mudarAlturaDaPlaca(ALTURA_DO_FUNDO);
      proximas = [];
      passoDoTema = PASSO_DO_CHEFE;
      vestirIlha(atual, tipo, true);
      ceuDeTras = atual.tipo;
      pintarCeu(ceuDeTras, 1);
      posicionarIlha(atual, atual.x, atual.z, 0);
      restaurarObjetosDaIlha(atual);
      fase = 'parada';
      definirChao(false);
    },
    estaNoHub: () => ilhaAtual().ehHub,
    // Cutscene de abertura (versão 1.0.27): a fila de ilhas sobe com a macaquinha na final
    mostrarIlhasDaAbertura() {
      // A ponte da fila sai da ilha 1: ela também abre a beira do norte
      const { ilha, coluna, linha } = proximas[0];
      ilhasDaAbertura.mostrar(ilha.modelo.grade);
      desenharIlha(ilha, coluna, linha, juntarGrades([{ grade: mundo, coluna: 0, linha: 0 }, { grade: ilhasDaAbertura.primeiraPonte.grade, coluna, linha }]));
      ilhasDaAbertura.grupoDaFinal.add(macaquinha.modelo);
      macaquinha.modelo.position.set(LUGAR_DA_MACAQUINHA.x, 0, LUGAR_DA_MACAQUINHA.z);
      macaquinha.modelo.rotation.set(0, 0, 0);
    },
    // Acabou (afundam devagar) ou foi pulada (somem na hora)
    terminarIlhasDaAbertura(foiPulada) {
      if (macaquinha.modelo.parent === ilhasDaAbertura.grupoDaFinal) ilhasDaAbertura.grupoDaFinal.remove(macaquinha.modelo);
      levarMacaquinhaParaCasa();
      desenharIlha(proximas[0].ilha, proximas[0].coluna, proximas[0].linha, mundo); // a beira do norte da ilha 1 volta
      if (foiPulada) ilhasDaAbertura.esconder();
      else ilhasDaAbertura.afundar();
    },
    // Onde ficam os pés da macaquinha na abertura
    lerLugarDaMacaquinhaNaAbertura(saida) {
      const final = ilhasDaAbertura.centroDaFinal;
      return saida.set(final.x + LUGAR_DA_MACAQUINHA.x, 0, final.z + LUGAR_DA_MACAQUINHA.z);
    },
    // A ilha final (versão 1.0.26): a macaquinha e onde ela está no mundo (os pés)
    estaNaIlhaFinal: () => ilhaAtual().ehFinal,
    macaquinha,
    moverSol: solSePondo.moverPara,
    lerLugarDaToalha: (saida) => saida.set(ilhaAtual().x + LUGAR_DO_PIQUENIQUE.x, 0, ilhaAtual().z + LUGAR_DO_PIQUENIQUE.z),
    lerLugarDaMacaquinha(saida) {
      const ilha = ilhaAtual();
      saida.x = ilha.x + macaquinha.modelo.position.x;
      saida.y = ilha.altura;
      saida.z = ilha.z + macaquinha.modelo.position.z;
      return saida;
    },
    // Venceu a ilha: a próxima (ou as duas, para ele escolher) e as passagens começam a subir do mar.
    // premios: os dois da vez (premios.js)
    fazerProximaIlhaSubir(premios) {
      if (fase !== 'parada') return;
      prepararProximasIlhas(premios);
      fase = 'subindo';
      tempoDaFase = 0;
    },
    // A cada quadro: nuvens, mar, o vulcão do fundo e as ilhas subindo ou afundando
    // centroDoMar: em volta de quem o mar é desenhado (na abertura, a câmera, que está longe do jogador)
    atualizarCenario(posicaoDoJogador, segundosDoQuadro, camera, centroDoMar = posicaoDoJogador) {
      nuvens.atualizar(segundosDoQuadro);
      vulcao.atualizar(segundosDoQuadro, camera, medirPesoDoCeu('vulcanica')); // sai junto com o céu dele
      solSePondo.atualizar(camera, medirPesoDoCeu('porDoSol'));
      neve.atualizar(segundosDoQuadro, posicaoDoJogador, Math.max(medirPesoDoCeu('gelo'), medirPesoDoCeu('abismo') * NEVE_MARINHA));
      iluminarOEscuro(posicaoDoJogador, segundosDoQuadro);
      conves.atualizar(segundosDoQuadro);
      objetosDestrutiveis.atualizar(segundosDoQuadro);
      agua.atualizar(segundosDoQuadro, centroDoMar);
      if (macaquinha.modelo.parent) macaquinha.atualizar(segundosDoQuadro);
      const daBarraca = vendedor && ilhas.find(ehDoVendedor);
      if (daBarraca?.grupo.visible) vendedor.atualizar(segundosDoQuadro, posicaoDoJogador.x - daBarraca.x, posicaoDoJogador.z - daBarraca.z);
      ilhasDaAbertura.atualizar(segundosDoQuadro);
      tempoDaFase += segundosDoQuadro;
      if (fase === 'subindo') {
        let fracao = 0; // a da última
        let altura = 0;
        proximas.forEach((passagem, i) => {
          fracao = Math.min(1, Math.max(0, tempoDaFase - i * ATRASO_DA_SEGUNDA_ILHA) / SEGUNDOS_PARA_SUBIR);
          altura = ALTURA_DO_FUNDO * (1 - suavizar(fracao));
          mudarAlturaDaIlha(passagem.ilha, altura);
          mudarAlturaDaPassagem(passagem, altura);
        });
        mudarAlturaDaPlaca(altura);
        // A ilha final aparecendo (versão 1.0.34): o céu clareia no pôr do sol enquanto ela sobe
        if (proximas[0].ilha.ehFinal) pintarCeu('porDoSol', suavizar(fracao));
        if (fracao >= 1) {
          fase = 'ligadas';
          definirChao(true);
          avisos.aoLigar?.();
        }
      } else if (fase === 'ligadas') {
        // Na passagem, o céu muda aos poucos para o da ilha dela (e volta, se ele voltar atrás)
        const pisada = proximas.find((passagem) => estaNaPassagem(passagem, posicaoDoJogador));
        if (pisada && !pisada.ilha.ehFinal) pintarCeu(pisada.ilha.tipo, Math.min(1, medirAvancoNaPassagem(pisada, posicaoDoJogador) * 1.15));
        const escolhida = proximas.find(({ ilha }) => Math.hypot(posicaoDoJogador.x - ilha.x, posicaoDoJogador.z - ilha.z) < ENTROU_NA_ILHA_NOVA);
        if (escolhida) {
          const nova = escolhida.ilha;
          // Chegou: a ilha escolhida vira a atual; a antiga, a outra e as passagens afundam
          indiceDaAtual = ilhas.indexOf(nova);
          // A do vendedor não conta (versão 1.0.59): depois dela a escolha é a mesma, entre duas de luta
          premioDaIlhaAtual = escolhida.premio;
          if (!mudaDeTema()) passoDoTema += 1;
          else if (!ehDoVendedor(nova)) {
            numeroDaIlhaAtual += 1;
            if (numeroDaIlhaAtual < ILHA_DO_KRAKEN) passoDoTema = 1; // o navio e a final são uma ilha só
            visitadas.push(nova.tipo);
          }
          const ceuDaIlha = nova.ehFinal ? 'porDoSol' : nova.tipo;
          pintarCeu(ceuDaIlha, 1); // chegou: o céu termina de mudar
          ceuDeTras = ceuDaIlha;
          definirChao(false);
          fase = 'afundando';
          tempoDaFase = 0;
          avisos.aoChegarNaNova?.();
        }
      } else if (fase === 'afundando') {
        const fracao = Math.min(1, tempoDaFase / SEGUNDOS_PARA_AFUNDAR);
        const altura = ALTURA_DO_FUNDO * suavizar(fracao);
        for (const ilha of outrasIlhas()) if (ilha.modelo) mudarAlturaDaIlha(ilha, altura); // a antiga e a não escolhida
        for (const passagem of proximas) mudarAlturaDaPassagem(passagem, altura);
        mudarAlturaDaPlaca(altura);
        if (fracao >= 1) {
          fase = 'parada';
          outrasIlhas().forEach(despirIlha);
        }
      }
    },
  };
}
