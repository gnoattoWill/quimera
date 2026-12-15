// NPCs do HUB (GDD 7): um em cada barraca do acampamento.
// - Pessoas (Ferreiro, Cozinheiro): feitas com o MESMO corpo do personagem do jogador
//   (personagem.js: corpo, cabeça, rosto, cabelo e roupa), cada uma com aparência e roupa
//   fixas e acessórios do ofício. Paradas, usam a mesma respiração do jogador
//   (animacaoDoPersonagem.js); falando, mexem a boca, balançam a cabeça e gesticulam.
// - Objetos (Quadro de missões no Poleiro da harpia, Baú de armas): não falam.
//
// Cada NPC devolve: { id, modelo, alturaDoNome, atualizar(segundos, estaFalando) }.
import * as THREE from 'three';
import { anelRedondo, anelChanfrado, criarPecaPorAneis } from './geometriaFacetada.js';
import {
  obterMaterial, adicionarPecaComContorno, montarPersonagem, definirExpressao,
  CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';
import { criarHarpia, animarHarpiaPousada, devolverAoPoleiro } from './harpia.js';

const OPCOES = { usarCurvatura: true };

// ---------- Pessoas ----------

// Pessoa com o corpo do personagem. aparencia: como a do save (aparencia.js); roupa: cores
// { camisa, short, botas, cinto, cabelo }; largura: engorda o corpo para os lados.
// postura: juntas que ficam sempre numa pose (ex.: braço segurando a frigideira),
// como [nomeDaJunta, eixo, ângulo].
function criarPessoa(id, { aparencia, roupa, largura = 1, postura = [] }) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  corpo.scale.set(largura, 1, 1 + (largura - 1) * 0.6);
  modelo.add(corpo);
  const partes = montarPersonagem(corpo, aparencia, { ...OPCOES, roupa });
  return { id, modelo, partes, postura, estadoDaAnimacao: criarEstadoDaAnimacao(), bocaAberta: false };
}

// Parado: a mesma respiração do jogador. Falando: a boca abre e fecha, a cabeça balança
// e o braço direito gesticula.
function animarPessoa(pessoa, segundosDesdeUltimoQuadro, tempo, estaFalando) {
  const partes = pessoa.partes;
  animarPersonagem(partes, pessoa.estadoDaAnimacao, segundosDesdeUltimoQuadro, 0);
  for (const [nomeDaJunta, eixo, angulo] of pessoa.postura) partes[nomeDaJunta].rotation[eixo] = angulo;
  const deveAbrirABoca = estaFalando && Math.sin(tempo * 14) > 0;
  if (deveAbrirABoca !== pessoa.bocaAberta) {
    pessoa.bocaAberta = deveAbrirABoca;
    definirExpressao(partes.rosto, deveAbrirABoca ? 'bocaAberta' : 'normal');
  }
  if (!estaFalando) return;
  partes.cabeca.rotation.x = 0.08 * Math.sin(tempo * 9);
  partes.cabeca.rotation.z = 0.05 * Math.sin(tempo * 4.5);
  partes.ombroDireito.rotation.x = -0.6 - 0.35 * Math.sin(tempo * 5);
  partes.ombroDireito.rotation.z = -0.25;
  partes.cotoveloDireito.rotation.x = -0.8 - 0.25 * Math.sin(tempo * 5 + 1);
}

function adicionarPeca(pai, nome, criarGeometria, cor, posicaoX = 0, posicaoY = 0, posicaoZ = 0, contorno = CONTORNO_DOS_DETALHES, brilho = 0x000000) {
  adicionarPecaComContorno(pai, nome, criarGeometria, obterMaterial(cor, OPCOES, { brilho }), OPCOES, contorno, posicaoX, posicaoY, posicaoZ);
}

// Igual a adicionarPeca, mas girada (a peça e o contorno giram juntos dentro de um grupo)
function adicionarPecaGirada(pai, nome, criarGeometria, cor, posicaoX, posicaoY, posicaoZ, giroX, giroY, giroZ, contorno = CONTORNO_DOS_DETALHES) {
  const grupo = new THREE.Group();
  grupo.position.set(posicaoX, posicaoY, posicaoZ);
  grupo.rotation.set(giroX, giroY, giroZ);
  adicionarPeca(grupo, nome, criarGeometria, cor, 0, 0, 0, contorno);
  pai.add(grupo);
}

// Bastão facetado vertical (cabos, agulhas, postes): de y = 0 até comprimento
function criarBastao(raioDeBaixo, raioDeCima, comprimento, lados = 5) {
  return criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(lados, raioDeBaixo, raioDeBaixo) },
    { y: comprimento, pontos: raioDeCima > 0 ? anelRedondo(lados, raioDeCima, raioDeCima) : [[0, 0]] },
  ]);
}

// Caixa facetada (quinas chanfradas), com a base em y = 0
function criarCaixa(largura, altura, profundidade, chanfro = 0.02) {
  const anel = anelChanfrado(largura / 2, profundidade / 2, chanfro);
  return criarPecaPorAneis([
    { y: 0, pontos: anel },
    { y: altura, pontos: anel },
  ]);
}

// ---------- Cada NPC ----------

// Ferreiro: forte, careca, barba ruiva cheia, óculos de proteção na testa, avental de couro
// e o martelo na mão direita
function criarFerreiro() {
  const pessoa = criarPessoa('ferreiro', {
    aparencia: {
      corDaPele: 'canela', formatoDaCabeca: 'redonda', cabelo: 'careca', orelhas: 'redondas',
      sobrancelha: 'grossas', olhos: 'cartoonBravo', nariz: 'batata', boca: 'reta',
    },
    roupa: { camisa: 0x6a7480, short: 0x3a3030, botas: 0x3a2418, cinto: 0x2a1a10 },
    largura: 1.15,
  });
  const { partes } = pessoa;
  // Avental de couro na frente do peito, descendo até as coxas
  adicionarPeca(partes.tronco, 'npc-avental', () => criarCaixa(0.32, 0.6, 0.03, 0.01), 0x5a3a24, 0, -0.28, 0.165);
  // Barba cheia embaixo da boca (a cabeça é desenhada grande e encolhida, por isso as medidas maiores)
  adicionarPeca(partes.cabeca, 'npc-barba', () => criarPecaPorAneis([
    { y: -0.58, pontos: [[0, 0.1]] },
    { y: -0.4, pontos: anelRedondo(7, 0.24, 0.16) },
    { y: -0.27, pontos: anelRedondo(7, 0.3, 0.17) },
  ]), 0x8a3a1a, 0, 0, 0.2, CONTORNO_DO_CORPO);
  // Óculos de proteção na testa: faixa em volta da cabeça e duas lentes de latão
  adicionarPeca(partes.cabeca, 'npc-faixaDosOculos', () => criarPecaPorAneis([
    { y: 0.17, pontos: anelRedondo(7, 0.42, 0.42) },
    { y: 0.25, pontos: anelRedondo(7, 0.4, 0.4) },
  ]), 0x3a2418, 0, 0, 0);
  for (const lado of [-1, 1]) {
    adicionarPecaGirada(partes.cabeca, 'npc-lente', () => criarPecaPorAneis([
      { y: 0, pontos: anelRedondo(7, 0.085, 0.085) },
      { y: 0.07, pontos: anelRedondo(7, 0.075, 0.075) },
    ]), 0xc8963a, lado * 0.13, 0.24, 0.33, Math.PI / 2 - 0.3, 0, 0);
  }
  // Martelo: cabo e cabeça, pendurado para baixo na mão direita
  const martelo = new THREE.Group();
  adicionarPeca(martelo, 'npc-cabo', () => criarBastao(0.025, 0.025, 0.45, 5), 0x6a4428);
  adicionarPeca(martelo, 'npc-cabecaDoMartelo', () => criarCaixa(0.2, 0.1, 0.1, 0.015), 0x4a4a52, 0, 0.4, 0);
  martelo.position.set(0, -0.15, 0.02);
  martelo.rotation.x = Math.PI;
  partes.encaixeDaMaoDireita.add(martelo);
  return pessoa;
}

// Cozinheiro: rechonchudo, bigodudo, chapéu de cozinheiro, lenço vermelho, concha de pau na
// mão direita e a frigideira levantada na esquerda
function criarCozinheiro() {
  const pessoa = criarPessoa('cozinheiro', {
    aparencia: {
      corDaPele: 'pessego', formatoDaCabeca: 'larga', cabelo: 'curto', orelhas: 'abano',
      sobrancelha: 'arqueadas', olhos: 'cartoon', nariz: 'botao', boca: 'sorriso',
    },
    roupa: { camisa: 0xece6d6, short: 0x5a4a3a, botas: 0x4a3020, cinto: 0xc8282a, cabelo: 0x5a3018 },
    largura: 1.2,
    postura: [['ombroEsquerdo', 'x', -0.6], ['cotoveloEsquerdo', 'x', -1.0]],
  });
  const { partes } = pessoa;
  // Chapéu de cozinheiro: cano reto e o topo estufado
  adicionarPeca(partes.cabeca, 'npc-chapeuDeCozinheiro', () => criarPecaPorAneis([
    { y: 0.2, pontos: anelRedondo(8, 0.33, 0.33) },
    { y: 0.62, pontos: anelRedondo(8, 0.34, 0.34) },
    { y: 0.74, pontos: anelRedondo(8, 0.44, 0.44) },
    { y: 1.02, pontos: anelRedondo(8, 0.46, 0.46) },
    { y: 1.14, pontos: anelRedondo(8, 0.3, 0.3) },
    { y: 1.17, pontos: [[0, 0]] },
  ]), 0xfaf8f0, 0, 0, 0, CONTORNO_DO_CORPO);
  // Bigode grosso em cima da boca
  adicionarPeca(partes.cabeca, 'npc-bigode', () => criarPecaPorAneis([
    { y: 0, pontos: anelChanfrado(0.2, 0.05, 0.02) },
    { y: 0.08, pontos: anelChanfrado(0.15, 0.05, 0.02) },
  ]), 0x3a2418, 0, -0.14, 0.38);
  // Lenço vermelho no pescoço
  adicionarPeca(partes.tronco, 'npc-lenco', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.15, 0.12) },
    { y: 0.08, pontos: anelRedondo(8, 0.12, 0.1) },
  ]), 0xc8282a, 0, 0.34, 0.01);
  // Concha de pau pendurada na mão direita
  adicionarPeca(partes.encaixeDaMaoDireita, 'npc-cabo', () => criarBastao(0.025, 0.025, 0.45, 5), 0x8a5a30, 0, -0.62, 0.03);
  adicionarPeca(partes.encaixeDaMaoDireita, 'npc-colher', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(6, 0.02, 0.02) },
    { y: 0.05, pontos: anelRedondo(6, 0.07, 0.05) },
    { y: 0.12, pontos: [[0, 0]] },
  ]), 0x8a5a30, 0, -0.74, 0.03);
  // Frigideira na mão esquerda: o antebraço aponta para a frente, então a panela fica deitada
  const frigideira = new THREE.Group();
  adicionarPeca(frigideira, 'npc-panela', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.15, 0.15) },
    { y: 0.06, pontos: anelRedondo(8, 0.18, 0.18) },
  ]), 0x2a2a30);
  adicionarPeca(frigideira, 'npc-caboDaFrigideira', () => criarCaixa(0.05, 0.03, 0.26, 0.01), 0x2a2a30, 0, 0.02, -0.28);
  frigideira.position.set(0, -0.45, 0);
  frigideira.rotation.x = Math.PI / 2;
  partes.encaixeDaMaoEsquerda.add(frigideira);
  return pessoa;
}

// Quadro de missões no Poleiro da harpia: um poste grosso com o quadro pregado na frente e,
// no alto, a travessa onde a águia-harpia fica pousada
function criarQuadroDeMissoes() {
  const modelo = new THREE.Group();
  const madeira = 0x7a5432;
  adicionarPeca(modelo, 'npc-postePoleiro', () => criarBastao(0.1, 0.075, 2.75, 6), madeira, 0, 0, -0.12, CONTORNO_DO_CORPO);
  adicionarPeca(modelo, 'npc-travessaDoPoleiro', () => criarCaixa(1.0, 0.09, 0.12, 0.02), 0x6a4428, 0, 2.66, -0.12, CONTORNO_DO_CORPO);
  // Escoras da travessa
  for (const lado of [-1, 1]) {
    adicionarPecaGirada(modelo, 'npc-escora', () => criarBastao(0.03, 0.03, 0.42, 4), 0x6a4428, lado * 0.04, 2.33, -0.12, 0, 0, -lado * 0.8);
  }
  adicionarPeca(modelo, 'npc-quadroTabua', () => criarCaixa(1.5, 1.0, 0.08, 0.02), 0x9a7040, 0, 0.85, 0, CONTORNO_DO_CORPO);
  // Papéis pregados (cartazes de missão), um pouco tortos
  const papeis = [[-0.42, 1.3, 0.08, 0xf4ead0], [0.05, 1.42, -0.06, 0xfff4d6], [0.45, 1.25, 0.12, 0xe8d8a8], [-0.15, 1.08, -0.1, 0xf8e8c0]];
  for (const [posicaoX, posicaoY, giro, cor] of papeis) {
    adicionarPecaGirada(modelo, 'npc-papel', () => criarCaixa(0.32, 0.38, 0.01, 0.005), cor, posicaoX, posicaoY - 0.19, 0.05, 0, 0, giro);
  }
  // A águia-harpia pousada na travessa
  const harpia = criarHarpia(OPCOES);
  harpia.poleiro = { pai: modelo, posicao: new THREE.Vector3(0, 2.75, -0.12), escala: 0.95 };
  devolverAoPoleiro(harpia);
  return {
    id: 'quadroDeMissoes', modelo, ehObjeto: true, alturaDoNome: 2.2, harpia,
    animarObjeto: (tempo) => animarHarpiaPousada(harpia, tempo),
  };
}

// Baú de armas (objeto, ao lado dos tanques): baú de madeira com faixas de latão e a tampa
// meio aberta, com cabos de facão aparecendo. Por enquanto só guarda facões; depois, outras armas.
function criarBauDeArmas() {
  const modelo = new THREE.Group();
  const madeira = 0x6a4428;
  const latao = 0xc8963a;
  adicionarPeca(modelo, 'npc-bauCaixa', () => criarCaixa(1.1, 0.55, 0.62, 0.04), madeira, 0, 0, 0, CONTORNO_DO_CORPO);
  // Faixas de latão em volta da caixa e a fechadura na frente
  for (const posicaoX of [-0.38, 0.38]) {
    adicionarPeca(modelo, 'npc-bauFaixa', () => criarCaixa(0.08, 0.57, 0.64, 0.01), latao, posicaoX, -0.01, 0);
  }
  adicionarPeca(modelo, 'npc-bauFechadura', () => criarCaixa(0.14, 0.16, 0.04, 0.01), latao, 0, 0.34, 0.31);
  // Cabos de facão saindo de dentro, tortos (entre a caixa e a tampa)
  const cabos = [[-0.22, 0.25, 0.3], [0.05, -0.2, 0.42], [0.25, 0.35, 0.36]];
  for (const [posicaoX, giroZ, comprimento] of cabos) {
    adicionarPecaGirada(modelo, 'npc-bauCabo' + comprimento, () => criarBastao(0.03, 0.026, comprimento, 5), 0x4a2c18, posicaoX, 0.45, 0.05, 0.25, 0, giroZ);
  }
  // Tampa aberta para trás, girando na quina de trás
  const tampa = new THREE.Group();
  tampa.position.set(0, 0.55, -0.31);
  tampa.rotation.x = -1.1;
  adicionarPeca(tampa, 'npc-bauTampa', () => criarCaixa(1.1, 0.12, 0.62, 0.04), madeira, 0, 0, 0.31, CONTORNO_DO_CORPO);
  for (const posicaoX of [-0.38, 0.38]) {
    adicionarPeca(tampa, 'npc-bauFaixaDaTampa', () => criarCaixa(0.08, 0.14, 0.64, 0.01), latao, posicaoX, -0.01, 0.31);
  }
  modelo.add(tampa);
  return { id: 'bauDeArmas', modelo, ehObjeto: true, alturaDoNome: 1.35 };
}

const CRIADORES = {
  bauDeArmas: criarBauDeArmas,
  ferreiro: criarFerreiro,
  cozinheiro: criarCozinheiro,
  quadroDeMissoes: criarQuadroDeMissoes,
};

// Ids de todos os NPCs (o visualizador usa: index.html?visualizar=ferreiro)
export const IDS_DOS_NPCS = Object.keys(CRIADORES);

// Cria o modelo do NPC com o id dado e a animação dele
export function criarNpc(id) {
  const npc = CRIADORES[id]();
  let tempo = Math.random() * 10; // cada um respira num ritmo diferente
  return {
    id,
    modelo: npc.modelo,
    ehObjeto: Boolean(npc.ehObjeto),
    alturaDoNome: npc.alturaDoNome ?? (npc.ehObjeto ? 2.45 : 2.05), // onde o nome aparece, acima da cabeça
    harpia: npc.harpia ?? null, // a águia-harpia do Poleiro (só no Quadro de missões)
    partes: npc.partes ?? null, // juntas das pessoas (cutscenes fazem poses, ex.: o toca aqui)
    atualizar(segundosDesdeUltimoQuadro, estaFalando) {
      tempo += segundosDesdeUltimoQuadro;
      if (npc.ehObjeto) npc.animarObjeto?.(tempo);
      else animarPessoa(npc, segundosDesdeUltimoQuadro, tempo, estaFalando);
    },
    // Pose das cutscenes, por cima da animação normal (chamada depois de atualizar).
    // nomeDaAcao: 'martelar' (Ferreiro) ou 'mexer' (Cozinheiro); tempoDaAcao: segundos desde o começo.
    aplicarAcao(nomeDaAcao, tempoDaAcao) {
      if (npc.ehObjeto) return;
      aplicarAcaoNaPessoa(npc, nomeDaAcao, tempoDaAcao);
    },
  };
}

// Martelar: levanta o braço devagar e desce rápido, uma batida a cada DURACAO_DA_MARTELADA.
// Mexer: o braço da concha gira em círculos na frente do corpo e a cabeça olha para baixo.
export const DURACAO_DA_MARTELADA = 0.4;
function aplicarAcaoNaPessoa(pessoa, nomeDaAcao, tempoDaAcao) {
  const partes = pessoa.partes;
  if (nomeDaAcao === 'martelar') {
    const fase = (tempoDaAcao % DURACAO_DA_MARTELADA) / DURACAO_DA_MARTELADA;
    const subida = fase < 0.65 ? fase / 0.65 : 1 - (fase - 0.65) / 0.35;
    partes.ombroDireito.rotation.x = -0.4 - 2.0 * subida;
    partes.ombroDireito.rotation.z = -0.1;
    partes.cotoveloDireito.rotation.x = -0.5 * subida - 0.2;
    partes.cabeca.rotation.x = 0.25;
    partes.tronco.rotation.x = 0.12 * (1 - subida);
  } else if (nomeDaAcao === 'mexer') {
    partes.ombroDireito.rotation.x = -0.7 + 0.2 * Math.sin(tempoDaAcao * 12);
    partes.ombroDireito.rotation.z = -0.05 + 0.2 * Math.cos(tempoDaAcao * 12);
    partes.cotoveloDireito.rotation.x = -0.9;
    partes.cabeca.rotation.x = 0.25;
  }
}
