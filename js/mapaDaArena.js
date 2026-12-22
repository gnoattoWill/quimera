// Arquipélago (GDD 8.2 e 13): a única fase do jogo.
// Versão 1.0.7 (pedido do dono): o chefe saiu e a arena virou uma sequência de ILHAS tropicais.
// - O jogador luta 3 ondas numa ilha (telaDeMissao.js). Quando vence, a PRÓXIMA ilha e uma
//   PASSAGEM de areia sobem do mar ("fazerProximaIlhaSubir").
// - Quando ele entra na ilha nova, a antiga e a passagem afundam. Aí tudo se repete, mais longe
//   (sempre para o norte, com um desvio sorteado) e mais difícil.
// Só existem 2 modelos de ilha, que trocam de papel: a "atual" (onde se luta) e a "próxima".
// Quem decide onde se pode andar é terreno.js: o objeto "arena" muda de formas conforme a fase.
// Sempre de dia (o ciclo de dia e noite saiu na 1.0.7: o visual ficou só claro e alegre).
// Versão 1.0.23 (pedido do dono): a partida começa no HUB (a casa do macaquinho, "ilha 0"), já
// ligado à ilha 1 pela passagem; as ondas só começam quando ele chega lá (telaDeMissao.js).
// Versão 1.0.25 (pedido do dono): junto com a próxima ilha sobe uma ILHOTA de bananeiras ao lado,
// com uma passagem curta (ilhota.js). Ela não conta para seguir: afunda com a ilha vencida.
// Versão 1.0.26 (pedido do dono): depois da ilha 4 vem a ILHA FINAL (tropical, sem ondas nem
// ilhota) com a MACAQUINHA (macaquinha.js); quando ela sobe, o céu clareia num pôr do sol rosa (1.0.34).
// Versão 1.0.21 (pedido do dono): da ilha 3 em diante (4 até a 1.0.32) as ilhas são VULCÂNICAS, com
// chão que esquenta e os buracos da Moreia desde a versão 1.0.33. Cada um
// dos 2 lugares de ilha tem os dois modelos (tropical e vulcânico) e "veste" um deles quando sobe.
// Na passagem para a primeira vulcânica, o céu, a neblina, as luzes, as nuvens e o mar mudam aos
// poucos (conforme o jogador anda nela) e um vulcão sobe no fundo; depois tudo fica assim.
import { criarCenaDoMapa, OPCOES_DOS_MAPAS } from './cenario.js';
import { criarMobsDoMapa } from './mobs.js';
import { criarObjetosDestrutiveis } from './objetosDestrutiveis.js';
import { criarBolhas } from './bolhas.js';
import * as THREE from 'three';
import { obterBioma, BIOMA_RECIFE, BIOMA_VULCANICO, CEU_DO_POR_DO_SOL } from './biomas.js';
import { adicionarCeuDeCores } from './ceu.js';
import { criarNuvens } from './nuvens.js';
import { criarAguaDaIlha, MAR_TROPICAL } from './aguaDaIlha.js';
import { criarVulcaoDoFundo } from './vulcao.js';
import { criarEnfeitesDoHub } from './hub.js';
import { restaurarCacho } from './bananeira.js';
import { criarIlhota } from './ilhota.js';
import { criarMacaquinha } from './macaquinha.js';
import { criarSolSePondo } from './porDoSol.js';
import { criarIlhasDaAbertura } from './ilhasDaAbertura.js';
import {
  criarModeloDaIlha, criarModeloDaPassagem, medirCostaDaIlha, medirCostaDaPassagem, medirCostaDaIlhota,
  RAIO_DA_ILHA, RAIO_DA_ILHOTA, MEIA_LARGURA_DA_PASSAGEM, NIVEL_DO_MAR,
} from './ilhas.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_ENTRE_ILHAS = 30; // metros, de meio a meio (38 até a versão 1.0.12, com ilhas maiores)
const DESVIO_MAXIMO_DO_NORTE = 0.5; // radianos (para cada lado): o caminho serpenteia
const ENTRADA_DA_PASSAGEM = RAIO_DA_ILHA - 1.5; // a passagem começa e termina dentro das ilhas
const ALTURA_DO_FUNDO = -8; // metros: onde a ilha fica escondida
const SEGUNDOS_PARA_SUBIR = 4;
const SEGUNDOS_PARA_AFUNDAR = 3;
const ENTROU_NA_ILHA_NOVA = RAIO_DA_ILHA - 3; // metros do meio: o jogador chegou
const RAIO_DO_RASO = RAIO_DA_ILHA + 3.5; // a água clareia em cima de uma ilha que está quase saindo do mar
const LARGURA_DO_RASO_DA_PASSAGEM = 4.2;
const ALTURA_EM_QUE_O_RASO_APARECE = -6;
// Ilhota de bananeiras (versão 1.0.25). Desligada na versão 1.0.32 (pedido do dono)
const TEM_ILHOTA = false;
const DISTANCIA_ATE_A_ILHOTA = RAIO_DA_ILHA + 5 + RAIO_DA_ILHOTA; // metros, de meio a meio
const ANGULO_DA_ILHOTA = 1.25; // radianos para o lado do caminho da próxima ilha
const RAIO_DO_RASO_DA_ILHOTA = RAIO_DA_ILHOTA + 3;
// Pontos de jogo
const INICIO = { x: 0.5, z: 3.5 };
const RAIO_DOS_MOBS = 6.5; // metros: onde os mobs ficam guardados (as ondas os chamam)
const QUANTIDADE_DE_MOBS_NA_ARENA = 40; // 5 de cada tipo (versão 1.0.19: com só 3 tipos por onda, 15 dão a onda maior; eram 28 na 1.0.18; 40 com o cavalo-marinho na 1.0.20); as ondas crescem a cada ilha (telaDeMissao.js)
// Tipos de mob, alternados na roda (o gavião saiu na 0.20.72 e o peixe de bolhas na 1.0.5)
// Mobs da praia desde a versão 1.0.8 (pedido do dono): caranguejo, baiacu e polvo (a tartaruga saiu
// na 1.0.9); do mar desde a 1.0.9: estrela-do-mar, água-viva e arraia (o ouriço saiu na 1.0.10).
// Versão 1.0.16 (pedido do dono): o tatu e o baiacu saíram; o peixe-espada entrou no lugar da seriema.
// Versão 1.0.20 (pedido do dono): o cavalo-marinho, que sopra bolhas.
const TIPOS_DOS_MOBS_DA_ARENA = ['peixeEspada', 'sapoSaltador', 'caranguejo', 'polvo', 'estrelaDoMar', 'aguaViva', 'arraia', 'cavaloMarinho'];
// Céu e neblina (mais longe que antes: o mar aberto e a próxima ilha aparecem)
const INICIO_DA_NEBLINA = 22;
const FIM_DA_NEBLINA = 62;
export const PRIMEIRA_ILHA_VULCANICA = 3; // versão 1.0.33 (etapa R3): 3 e 4 vulcânicas (era 4)
const ILHA_DO_RECIFE = 2; // versão 1.0.36 (etapa R4): 1 tropical, 2 recife (o sorteio vem na R5)
export const ILHA_FINAL = 5; // versão 1.0.26 (decisão do dono: "depois da 4")
const LUGAR_DA_MACAQUINHA = { x: 0, z: -1.2 }; // em volta do meio da ilha final, olhando para a entrada (+z)
// ========================================

const PALETAS = { tropical: obterBioma().paleta, recife: BIOMA_RECIFE.paleta, vulcanica: BIOMA_VULCANICO.paleta };
const COMPRIMENTO_DA_PASSAGEM = DISTANCIA_ENTRE_ILHAS - ENTRADA_DA_PASSAGEM * 2;
const COMPRIMENTO_DA_PASSAGEM_DA_ILHOTA = DISTANCIA_ATE_A_ILHOTA - ENTRADA_DA_PASSAGEM - (RAIO_DA_ILHOTA - 1.2);

// Pontos dos mobs: numa roda em volta do meio, tipos alternados (só o lugar de guardar)
function criarGruposDeMobs() {
  const grupos = TIPOS_DOS_MOBS_DA_ARENA.map((tipoDoMob) => ({ tipoDoMob, posicoes: [] }));
  for (let i = 0; i < QUANTIDADE_DE_MOBS_NA_ARENA; i++) {
    const angulo = (i / QUANTIDADE_DE_MOBS_NA_ARENA) * Math.PI * 2;
    grupos[i % grupos.length].posicoes.push([Math.sin(angulo) * RAIO_DOS_MOBS, Math.cos(angulo) * RAIO_DOS_MOBS, 0]);
  }
  return grupos;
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
  // Recife (versão 1.0.36): entra no lugar do tropical como cor de base; o vulcânico vem por cima
  coresTropicais.mar = MAR_TROPICAL;
  const coresDoRecife = lerCoresDoCeu({ ...BIOMA_RECIFE, corDasNuvens: 0xffffff });
  const coresDeBase = lerCoresDoCeu({ ...BIOMA_RECIFE, corDasNuvens: 0xffffff }); // reaproveitadas
  let misturaDoRecife = 0; // 0 = tropical; 1 = recife
  const coresVulcanicas = lerCoresDoCeu(BIOMA_VULCANICO);
  // Pôr do sol da ilha final (versão 1.0.34)
  const coresDoPorDoSol = lerCoresDoCeu(CEU_DO_POR_DO_SOL);
  const coresMisturadas = lerCoresDoCeu(BIOMA_VULCANICO); // reaproveitadas: do vulcânico ao pôr do sol
  const solSePondo = criarSolSePondo();
  cena.add(solSePondo.grupo);
  let misturaDoPorDoSol = 0; // 0 = sem; 1 = céu cor-de-rosa (até o recomeço)
  let misturaVulcanica = 0; // 0 = céu tropical; 1 = céu vulcânico (não volta, só no recomeço)

  // Pedras e coqueiros quebram com 3 golpes (versão 1.0.18) e só voltam na próxima ilha
  const objetosDestrutiveis = criarObjetosDestrutiveis(cena, bioma.paleta, OPCOES_DOS_MAPAS);
  const bolhas = criarBolhas(cena, OPCOES_DOS_MAPAS); // do cavalo-marinho (versão 1.0.20)
  // Os 2 lugares de ilha. Cada um tem os 3 modelos (tropical, recife e vulcânico);
  // "vestirIlha" mostra um e esconde os outros. grupo, objetos: os do modelo vestido.
  const ilhas = [0, 1].map((indice) => {
    const criarVisual = (tipo) => {
      const modelo = criarModeloDaIlha(PALETAS[tipo], OPCOES_DOS_MAPAS, indice, tipo);
      modelo.grupo.visible = tipo === 'tropical';
      cena.add(modelo.grupo);
      modelo.objetos = modelo.solidosLocais.map((solido) => objetosDestrutiveis.criarObjeto(solido));
      return modelo;
    };
    const visuais = { tropical: criarVisual('tropical'), recife: criarVisual('recife'), vulcanica: criarVisual('vulcanica') };
    const { tropical, vulcanica } = visuais;
    return { visuais, tropical, vulcanica, grupo: tropical.grupo, objetos: tropical.objetos, tipo: 'tropical', ehVulcanica: false, ehHub: false, x: 0, z: 0, altura: 0 };
  });
  // Enfeites do hub (versão 1.0.23): presos no modelo tropical do 1º lugar, só aparecem no hub
  const enfeitesDoHub = criarEnfeitesDoHub(OPCOES_DOS_MAPAS);
  ilhas[0].tropical.grupo.add(enfeitesDoHub.grupo);
  const passagem = {
    grupo: criarModeloDaPassagem(bioma.paleta, OPCOES_DOS_MAPAS, COMPRIMENTO_DA_PASSAGEM),
    ax: 0, az: 0, bx: 0, bz: 0, altura: ALTURA_DO_FUNDO,
  };
  cena.add(passagem.grupo);
  // A passagem entre duas vulcânicas é de cascalho escuro (troca só o material)
  const malhaDaPassagem = passagem.grupo.children[0];
  const materialDaPassagemTropical = malhaDaPassagem.material;
  const materialDaPassagemVulcanica = criarModeloDaPassagem(BIOMA_VULCANICO.paleta, OPCOES_DOS_MAPAS, COMPRIMENTO_DA_PASSAGEM).children[0].material;
  // A ilhota e a passagem curta dela (versão 1.0.25)
  const ilhota = { ...criarIlhota(bioma.paleta, OPCOES_DOS_MAPAS), x: 0, z: 0, giro: 0, altura: ALTURA_DO_FUNDO, solidos: [] };
  cena.add(ilhota.grupo);
  const passagemDaIlhota = {
    grupo: criarModeloDaPassagem(bioma.paleta, OPCOES_DOS_MAPAS, COMPRIMENTO_DA_PASSAGEM_DA_ILHOTA),
    ax: 0, az: 0, bx: 0, bz: 0,
  };
  cena.add(passagemDaIlhota.grupo);
  let temIlhota = false; // a ilhota está subindo ou em cima (desta ilha vencida)
  // A macaquinha (versão 1.0.26): vai junto com o modelo da ilha final
  const macaquinha = criarMacaquinha(OPCOES_DOS_MAPAS);
  // A fila de ilhas da cutscene de abertura (versão 1.0.27)
  const ilhasDaAbertura = criarIlhasDaAbertura({
    cena, agua, paletas: PALETAS, opcoes: OPCOES_DOS_MAPAS,
    distanciaEntreIlhas: DISTANCIA_ENTRE_ILHAS, entrada: ENTRADA_DA_PASSAGEM, comprimentoDaPassagem: COMPRIMENTO_DA_PASSAGEM,
    alturaDoFundo: ALTURA_DO_FUNDO, raioDoRaso: RAIO_DO_RASO, larguraDoRasoDaPassagem: LARGURA_DO_RASO_DA_PASSAGEM,
    alturaEmQueORasoAparece: ALTURA_EM_QUE_O_RASO_APARECE,
  });
  const malhasQueEscondem = ilhas.flatMap((ilha) => Object.values(ilha.visuais).flatMap((visual) => visual.malhasQueEscondem));

  // O chão de agora para terreno.js (o mesmo objeto o jogo todo; as listas mudam)
  const arena = { ilhas: [], faixas: [], solidos: [] };
  const mobsDoMapa = criarMobsDoMapa(cena, criarGruposDeMobs(), OPCOES_DOS_MAPAS, 0);

  // Estado do arquipélago
  let indiceDaAtual = 0; // qual dos 2 modelos é a ilha onde se luta
  let numeroDaIlhaAtual = 0; // 0 = hub; 1, 2, 3... (PRIMEIRA_ILHA_VULCANICA em diante: vulcânicas)
  let fase = 'parada'; // 'parada' | 'subindo' | 'ligadas' (esperando o jogador) | 'afundando'
  let tempoDaFase = 0;
  const avisos = { aoLigar: null, aoChegarNaNova: null }; // a tela de missão escuta

  const ilhaAtual = () => ilhas[indiceDaAtual];
  const ilhaOutra = () => ilhas[1 - indiceDaAtual];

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
  function vestirIlha(ilha, tipo) {
    const vestido = ilha.visuais[tipo];
    for (const guardado of Object.values(ilha.visuais)) {
      if (guardado === vestido) continue;
      guardado.grupo.visible = false;
      for (const objeto of guardado.objetos) objeto.podeSerAcertado = false;
    }
    ilha.tipo = tipo;
    ilha.ehVulcanica = tipo === 'vulcanica';
    ilha.ehHub = false; // quem vira hub é só o 1º lugar no recomeço
    ilha.ehFinal = false;
    if (macaquinha.modelo.parent === ilha.tropical.grupo) ilha.tropical.grupo.remove(macaquinha.modelo);
    if (ilha === ilhas[0]) enfeitesDoHub.grupo.visible = false;
    ilha.grupo = vestido.grupo;
    ilha.objetos = vestido.objetos;
  }

  // O céu, a neblina, as luzes, as nuvens, o mar e o vulcão do fundo: "mistura" de 0 (tropical)
  // a 1 (vulcânico). As cores são copiadas em cima dos mesmos objetos (nada novo a cada quadro).
  // misturaRosa: por cima disso, de 0 a 1, o pôr do sol da ilha final
  // recife: de 0 a 1, o quanto o céu e o mar de base já são os do recife (versão 1.0.36)
  function misturarCeu(mistura, misturaRosa = 0, recife = misturaDoRecife) {
    misturaDoRecife = recife;
    for (const nome of ['alto', 'neblina', 'luzAmbiente', 'sol']) coresDeBase[nome].copy(coresTropicais[nome]).lerp(coresDoRecife[nome], recife);
    for (const nome in coresDeBase.mar) coresDeBase.mar[nome].copy(coresTropicais.mar[nome]).lerp(coresDoRecife.mar[nome], recife);
    misturaVulcanica = mistura;
    misturaDoPorDoSol = misturaRosa;
    for (const nome in coresMisturadas) {
      if (nome !== 'mar') coresMisturadas[nome].copy(coresVulcanicas[nome]).lerp(coresDoPorDoSol[nome], misturaRosa);
    }
    for (const nome in coresMisturadas.mar) coresMisturadas.mar[nome].copy(coresVulcanicas.mar[nome]).lerp(coresDoPorDoSol.mar[nome], misturaRosa);
    const forca = Math.max(mistura, misturaRosa); // quanto do céu tropical já saiu
    cena.background.copy(coresDeBase.alto).lerp(coresMisturadas.alto, forca);
    cena.fog.color.copy(coresDeBase.neblina).lerp(coresMisturadas.neblina, forca);
    luzAmbiente.color.copy(coresDeBase.luzAmbiente).lerp(coresMisturadas.luzAmbiente, forca);
    sol.color.copy(coresDeBase.sol).lerp(coresMisturadas.sol, forca);
    nuvens.misturarCor(coresMisturadas.nuvens, forca);
    agua.misturarCores(coresMisturadas.mar, forca, coresDeBase.mar);
  }

  // O jogador está na passagem até a próxima ilha (e não na da ilhota)?
  function estaNaPassagemPrincipal(posicao) {
    const avanco = medirAvancoNaPassagem(posicao);
    const pertoX = passagem.ax + (passagem.bx - passagem.ax) * avanco;
    const pertoZ = passagem.az + (passagem.bz - passagem.az) * avanco;
    return Math.hypot(posicao.x - pertoX, posicao.z - pertoZ) < MEIA_LARGURA_DA_PASSAGEM + 1;
  }

  // Quanto o jogador já andou da passagem (0 no começo, 1 no fim)
  function medirAvancoNaPassagem(posicao) {
    const direcaoX = passagem.bx - passagem.ax;
    const direcaoZ = passagem.bz - passagem.az;
    const comprimento = Math.hypot(direcaoX, direcaoZ) || 1;
    const avanco = ((posicao.x - passagem.ax) * direcaoX + (posicao.z - passagem.az) * direcaoZ) / (comprimento * comprimento);
    return Math.min(1, Math.max(0, avanco));
  }

  // Põe a próxima ilha e a passagem no fundo do mar, na direção "desvio" (radianos a partir do
  // norte), já vestidas e com pedras e coqueiros inteiros
  function prepararProximaIlha(desvio) {
    const atual = ilhaAtual();
    const direcaoX = Math.sin(desvio);
    const direcaoZ = -Math.cos(desvio); // norte = -z
    // A próxima ilha: vulcânica de PRIMEIRA_ILHA_VULCANICA em diante; a passagem é escura entre duas delas
    // A final (versão 1.0.26) é tropical, com a macaquinha
    const proximaEhFinal = numeroDaIlhaAtual + 1 === ILHA_FINAL;
    const proximaEhVulcanica = !proximaEhFinal && numeroDaIlhaAtual + 1 >= PRIMEIRA_ILHA_VULCANICA;
    const proximaEhRecife = numeroDaIlhaAtual + 1 === ILHA_DO_RECIFE; // versão 1.0.36
    vestirIlha(ilhaOutra(), proximaEhVulcanica ? 'vulcanica' : proximaEhRecife ? 'recife' : 'tropical');
    if (proximaEhFinal) {
      ilhaOutra().ehFinal = true;
      ilhaOutra().grupo.add(macaquinha.modelo);
      macaquinha.modelo.position.set(LUGAR_DA_MACAQUINHA.x, 0, LUGAR_DA_MACAQUINHA.z);
      macaquinha.modelo.rotation.set(0, 0, 0);
    }
    malhaDaPassagem.material = proximaEhVulcanica && atual.ehVulcanica ? materialDaPassagemVulcanica : materialDaPassagemTropical;
    posicionarIlha(ilhaOutra(), atual.x + direcaoX * DISTANCIA_ENTRE_ILHAS, atual.z + direcaoZ * DISTANCIA_ENTRE_ILHAS, ALTURA_DO_FUNDO);
    restaurarObjetosDaIlha(ilhaOutra());
    passagem.ax = atual.x + direcaoX * ENTRADA_DA_PASSAGEM;
    passagem.az = atual.z + direcaoZ * ENTRADA_DA_PASSAGEM;
    passagem.bx = passagem.ax + direcaoX * COMPRIMENTO_DA_PASSAGEM;
    passagem.bz = passagem.az + direcaoZ * COMPRIMENTO_DA_PASSAGEM;
    passagem.grupo.position.set(passagem.ax, ALTURA_DO_FUNDO, passagem.az);
    passagem.grupo.rotation.y = Math.atan2(-direcaoX, -direcaoZ); // o modelo sai para o -z dele
    mudarAlturaDaPassagem(ALTURA_DO_FUNDO);
  }

  // Põe a ilhota e a passagem dela no fundo do mar, ao lado do caminho "desvio" da próxima ilha
  // (do lado de fora da curva, para não ficar perto dela), com as bananas de volta
  function prepararIlhota(desvio) {
    const atual = ilhaAtual();
    const lado = desvio >= 0 ? -1 : 1;
    const angulo = desvio + lado * ANGULO_DA_ILHOTA;
    const direcaoX = Math.sin(angulo);
    const direcaoZ = -Math.cos(angulo);
    ilhota.x = atual.x + direcaoX * DISTANCIA_ATE_A_ILHOTA;
    ilhota.z = atual.z + direcaoZ * DISTANCIA_ATE_A_ILHOTA;
    // A entrada da ilhota (o +z dela) olha para a ilha atual
    ilhota.giro = Math.atan2(-direcaoX, -direcaoZ);
    ilhota.grupo.rotation.y = ilhota.giro;
    const cosseno = Math.cos(ilhota.giro);
    const seno = Math.sin(ilhota.giro);
    ilhota.solidos = ilhota.solidosLocais.map((solido) => ({
      ...solido,
      x: ilhota.x + solido.x * cosseno + solido.z * seno,
      z: ilhota.z - solido.x * seno + solido.z * cosseno,
    }));
    for (const cacho of ilhota.cachos) restaurarCacho(cacho);
    passagemDaIlhota.ax = atual.x + direcaoX * ENTRADA_DA_PASSAGEM;
    passagemDaIlhota.az = atual.z + direcaoZ * ENTRADA_DA_PASSAGEM;
    passagemDaIlhota.bx = passagemDaIlhota.ax + direcaoX * COMPRIMENTO_DA_PASSAGEM_DA_ILHOTA;
    passagemDaIlhota.bz = passagemDaIlhota.az + direcaoZ * COMPRIMENTO_DA_PASSAGEM_DA_ILHOTA;
    passagemDaIlhota.grupo.position.set(passagemDaIlhota.ax, ALTURA_DO_FUNDO, passagemDaIlhota.az);
    passagemDaIlhota.grupo.rotation.y = Math.atan2(-direcaoX, -direcaoZ);
    mudarAlturaDaIlhota(ALTURA_DO_FUNDO);
  }
  // A ilhota e a passagem dela sobem e descem juntas
  function mudarAlturaDaIlhota(altura) {
    ilhota.altura = altura;
    const aparece = altura > ALTURA_DO_FUNDO + 0.5;
    ilhota.grupo.position.set(ilhota.x, altura, ilhota.z);
    ilhota.grupo.visible = aparece;
    passagemDaIlhota.grupo.position.y = altura;
    passagemDaIlhota.grupo.visible = aparece;
    const temRaso = altura > ALTURA_EM_QUE_O_RASO_APARECE;
    agua.definirCostaDaIlha(2, ilhota.x, ilhota.z, medirCostaDaIlhota(altura), temRaso ? RAIO_DO_RASO_DA_ILHOTA : 0);
    agua.definirCostaDaPassagem(
      passagemDaIlhota.ax, passagemDaIlhota.az, passagemDaIlhota.bx, passagemDaIlhota.bz,
      medirCostaDaPassagem(altura), temRaso ? LARGURA_DO_RASO_DA_PASSAGEM : 0, true
    );
  }

  // A ilha vai ser usada de novo: pedras e coqueiros voltam inteiros
  function restaurarObjetosDaIlha(ilha) {
    for (const objeto of ilha.objetos) objetosDestrutiveis.restaurar(objeto);
  }
  function mudarAlturaDaIlha(ilha, altura) {
    ilha.altura = altura;
    ilha.grupo.position.set(ilha.x, altura, ilha.z);
    ilha.grupo.visible = altura > ALTURA_DO_FUNDO + 0.5;
    const raso = altura > ALTURA_EM_QUE_O_RASO_APARECE ? RAIO_DO_RASO : 0;
    agua.definirCostaDaIlha(ilhas.indexOf(ilha), ilha.x, ilha.z, medirCostaDaIlha(altura), raso);
  }
  function mudarAlturaDaPassagem(altura) {
    passagem.altura = altura;
    passagem.grupo.position.y = altura;
    passagem.grupo.visible = altura > ALTURA_DO_FUNDO + 0.5;
    const raso = altura > ALTURA_EM_QUE_O_RASO_APARECE ? LARGURA_DO_RASO_DA_PASSAGEM : 0;
    agua.definirCostaDaPassagem(passagem.ax, passagem.az, passagem.bx, passagem.bz, medirCostaDaPassagem(altura), raso);
  }

  // Sólidos de uma ilha no mundo (pedras e coqueiros em volta do meio dela; os quebrados não contam).
  // "origem" é o sólido local (para achar qual sumiu quando um objeto quebra).
  const solidosDaIlha = (ilha) => [
    ...ilha.objetos
      .filter((objeto) => !objeto.estaQuebrado)
      .map((objeto) => ({ ...objeto.solidoLocal, x: objeto.x, z: objeto.z, origem: objeto.solidoLocal })),
    // A cabana do hub (não quebra)
    ...(ilha.ehHub ? enfeitesDoHub.solidosLocais.map((solido) => ({ ...solido, x: solido.x + ilha.x, z: solido.z + ilha.z })) : []),
  ];
  const formaDaIlha = (ilha) => ({ x: ilha.x, z: ilha.z, raio: RAIO_DA_ILHA });

  // Muda as formas onde se anda: só a ilha atual, ou as duas ligadas pela passagem (e a ilhota,
  // com a passagem dela, quando "comIlhota")
  function definirChao(ilhasDoChao, temPassagem, comIlhota = false) {
    arena.ilhas = ilhasDoChao.map(formaDaIlha);
    arena.faixas = temPassagem
      ? [{ ax: passagem.ax, az: passagem.az, bx: passagem.bx, bz: passagem.bz, meiaLargura: MEIA_LARGURA_DA_PASSAGEM }]
      : [];
    arena.solidos = ilhasDoChao.flatMap(solidosDaIlha);
    if (comIlhota) {
      arena.ilhas.push({ x: ilhota.x, z: ilhota.z, raio: RAIO_DA_ILHOTA });
      arena.faixas.push({
        ax: passagemDaIlhota.ax, az: passagemDaIlhota.az, bx: passagemDaIlhota.bx, bz: passagemDaIlhota.bz,
        meiaLargura: MEIA_LARGURA_DA_PASSAGEM,
      });
      arena.solidos.push(...ilhota.solidos);
    }
    // Só dá para bater nos objetos das ilhas onde se anda (do modelo vestido)
    for (const ilha of ilhas) {
      const estaNoChao = ilhasDoChao.includes(ilha);
      for (const objeto of ilha.objetos) objeto.podeSerAcertado = estaNoChao && !objeto.estaQuebrado;
    }
  }

  // Quebrou: o sólido sai do chão (quem estava em cima cai; quem escalava solta, na tela)
  objetosDestrutiveis.aoQuebrarNoMapa = (objeto) => {
    const indice = arena.solidos.findIndex((solido) => solido.origem === objeto.solidoLocal);
    if (indice >= 0) arena.solidos.splice(indice, 1);
  };

  return {
    cena,
    arena, // o chão para terreno.js (definirTerreno)
    obstaculos: [], // os sólidos ficam em terreno.js
    malhasQueEscondem,
    limite: 100000, // as ilhas vão para o norte sem fim: quem segura é terreno.js
    posicaoInicial: { x: INICIO.x, z: INICIO.z, y: 0 },
    anguloInicial: Math.PI, // olhando para o norte (para cima na tela)
    inicioDaNeblina: INICIO_DA_NEBLINA,
    fimDaNeblina: FIM_DA_NEBLINA,
    bonecos: [],
    armadilhas: [],
    mobsDoMapa,
    objetosDestrutiveis, // pedras e coqueiros que quebram (versão 1.0.18)
    bolhas, // bolhas do cavalo-marinho (versão 1.0.20)
    avisos,
    lerFase: () => fase,
    lerCentroDaIlha: () => ilhaAtual(), // { x, z } da ilha onde se luta (o totem se espalha nela)
    lerTipoDaIlha: () => ilhaAtual().tipo, // 'tropical' | 'recife' | 'vulcanica' (versão 1.0.36)
    estaNaIlhaVulcanica: () => ilhaAtual().ehVulcanica, // escolhe o chefe e liga o chão quente (versão 1.0.33)
    // Buracos da Moreia na ilha onde se luta, no mundo: [{ x, z }, ...] (vazio nas tropicais)
    lerBuracosDaIlha() {
      const ilha = ilhaAtual();
      return ilha.ehVulcanica ? ilha.vulcanica.buracosLocais.map(([x, z]) => ({ x: ilha.x + x, z: ilha.z + z })) : [];
    },
    lerIlhota: () => ilhota, // { x, z, cachos } (testes)
    lerCentroDaProximaIlha: () => ilhaOutra(), // { x, z } da que sobe do mar (cena da ilha, versão 1.0.20)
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
      saida.x = ilha.x + direcaoX * (RAIO_DA_ILHA + distanciaDaPraia);
      saida.z = ilha.z + direcaoZ * (RAIO_DA_ILHA + distanciaDaPraia);
      saida.y = NIVEL_DO_MAR;
      return saida;
    },
    // Toda vez que o jogador entra: volta para a primeira ilha
    reiniciar() {
      mobsDoMapa.reiniciar();
      bolhas.soltarTodas();
      nuvens.reiniciar();
      indiceDaAtual = 0;
      numeroDaIlhaAtual = 0;
      for (const ilha of ilhas) vestirIlha(ilha, 'tropical');
      misturarCeu(0, 0, 0); // o céu volta a ser tropical
      // O hub (versão 1.0.23): o 1º lugar com a cabana e a placa; a ilha 1 e a passagem já estão
      // em cima, reto para o norte, esperando o jogador
      ilhas[0].ehHub = true;
      enfeitesDoHub.grupo.visible = true;
      for (const cacho of enfeitesDoHub.cachos) restaurarCacho(cacho);
      temIlhota = false; // o hub não tem ilhota (já tem a bananeira de casa)
      mudarAlturaDaIlhota(ALTURA_DO_FUNDO);
      posicionarIlha(ilhas[0], 0, 0, 0);
      restaurarObjetosDaIlha(ilhas[0]);
      prepararProximaIlha(0);
      mudarAlturaDaIlha(ilhaOutra(), 0);
      mudarAlturaDaPassagem(0);
      fase = 'ligadas';
      tempoDaFase = 0;
      definirChao([ilhaAtual(), ilhaOutra()], true);
    },
    estaNoHub: () => ilhaAtual().ehHub,
    // Cutscene de abertura (versão 1.0.27): a fila de ilhas sobe com a macaquinha na final
    mostrarIlhasDaAbertura() {
      ilhasDaAbertura.mostrar();
      ilhasDaAbertura.grupoDaFinal.add(macaquinha.modelo);
      macaquinha.modelo.position.set(LUGAR_DA_MACAQUINHA.x, 0, LUGAR_DA_MACAQUINHA.z);
      macaquinha.modelo.rotation.set(0, 0, 0);
    },
    // Acabou (afundam devagar) ou foi pulada (somem na hora)
    terminarIlhasDaAbertura(foiPulada) {
      if (macaquinha.modelo.parent === ilhasDaAbertura.grupoDaFinal) ilhasDaAbertura.grupoDaFinal.remove(macaquinha.modelo);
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
    lerLugarDaMacaquinha(saida) {
      const ilha = ilhaAtual();
      saida.x = ilha.x + macaquinha.modelo.position.x;
      saida.y = ilha.altura;
      saida.z = ilha.z + macaquinha.modelo.position.z;
      return saida;
    },
    // As 3 ondas acabaram: a próxima ilha e a passagem começam a subir do mar
    fazerProximaIlhaSubir() {
      if (fase !== 'parada') return;
      const desvio = (Math.random() * 2 - 1) * DESVIO_MAXIMO_DO_NORTE;
      prepararProximaIlha(desvio);
      // Versão 1.0.32 (pedido do dono: "remova ilhota"): a ilhota não sobe mais; a banana depois
      // do chefe é que cura. TEM_ILHOTA liga de volta
      temIlhota = TEM_ILHOTA && !ilhaOutra().ehFinal; // a final vem sozinha (versão 1.0.26)
      if (temIlhota) prepararIlhota(desvio);
      fase = 'subindo';
      tempoDaFase = 0;
    },
    // A cada quadro: nuvens, mar, o vulcão do fundo e as ilhas subindo ou afundando
    // centroDoMar: em volta de quem o mar é desenhado (na abertura, a câmera, que está longe do jogador)
    atualizarCenario(posicaoDoJogador, segundosDoQuadro, camera, centroDoMar = posicaoDoJogador) {
      nuvens.atualizar(segundosDoQuadro);
      vulcao.atualizar(segundosDoQuadro, camera, misturaVulcanica * (1 - misturaDoPorDoSol)); // no pôr do sol o vulcão desce
      solSePondo.atualizar(camera, misturaDoPorDoSol);
      objetosDestrutiveis.atualizar(segundosDoQuadro);
      agua.atualizar(segundosDoQuadro, centroDoMar);
      if (macaquinha.modelo.parent) macaquinha.atualizar(segundosDoQuadro);
      ilhasDaAbertura.atualizar(segundosDoQuadro);
      tempoDaFase += segundosDoQuadro;
      if (fase === 'subindo') {
        const fracao = Math.min(1, tempoDaFase / SEGUNDOS_PARA_SUBIR);
        const altura = ALTURA_DO_FUNDO * (1 - suavizar(fracao));
        mudarAlturaDaIlha(ilhaOutra(), altura);
        mudarAlturaDaPassagem(altura);
        if (temIlhota) mudarAlturaDaIlhota(altura);
        // A ilha final aparecendo (versão 1.0.34): o céu clareia no pôr do sol enquanto ela sobe
        if (ilhaOutra().ehFinal) misturarCeu(misturaVulcanica, suavizar(fracao));
        if (fracao >= 1) {
          fase = 'ligadas';
          definirChao([ilhaAtual(), ilhaOutra()], true, temIlhota);
          avisos.aoLigar?.();
        }
      } else if (fase === 'ligadas') {
        const nova = ilhaOutra();
        // Indo para uma vulcânica: o céu muda aos poucos conforme anda na passagem (e não volta)
        if (nova.ehVulcanica && misturaVulcanica < 1 && estaNaPassagemPrincipal(posicaoDoJogador)) {
          const avanco = Math.min(1, medirAvancoNaPassagem(posicaoDoJogador) * 1.15);
          if (avanco > misturaVulcanica) misturarCeu(avanco);
        }
        // Indo para o recife (versão 1.0.36): o mar clareia no caminho
        if (nova.tipo === 'recife' && misturaDoRecife < 1 && estaNaPassagemPrincipal(posicaoDoJogador)) {
          const avanco = Math.min(1, medirAvancoNaPassagem(posicaoDoJogador) * 1.15);
          if (avanco > misturaDoRecife) misturarCeu(misturaVulcanica, 0, avanco);
        }
        if (Math.hypot(posicaoDoJogador.x - nova.x, posicaoDoJogador.z - nova.z) < ENTROU_NA_ILHA_NOVA) {
          // Chegou: a ilha nova vira a atual; a antiga e a passagem afundam
          indiceDaAtual = 1 - indiceDaAtual;
          numeroDaIlhaAtual += 1;
          if (ilhaAtual().ehVulcanica && misturaVulcanica < 1) misturarCeu(1); // chegou: o céu termina de mudar
          if (ilhaAtual().tipo === 'recife' && misturaDoRecife < 1) misturarCeu(misturaVulcanica, 0, 1);
          definirChao([ilhaAtual()], false);
          fase = 'afundando';
          tempoDaFase = 0;
          avisos.aoChegarNaNova?.();
        }
      } else if (fase === 'afundando') {
        const fracao = Math.min(1, tempoDaFase / SEGUNDOS_PARA_AFUNDAR);
        const altura = ALTURA_DO_FUNDO * suavizar(fracao);
        mudarAlturaDaIlha(ilhaOutra(), altura); // a antiga (agora é a "outra")
        mudarAlturaDaPassagem(altura);
        if (temIlhota) mudarAlturaDaIlhota(altura); // a ilhota afunda junto
        if (fracao >= 1) {
          fase = 'parada';
          temIlhota = false;
        }
      }
    },
  };
}
