// NPCs do HUB (GDD 7): dois em cada lugar. Modelos PROVISÓRIOS (a arte final vem depois):
// sólidos facetados simples feitos com anéis (geometriaFacetada.js), cores chapadas em 2 tons
// e contorno preto, como pede o MODELAGEM.md.
// - Pessoas (Ferreiro, Cozinheiro, Contador de histórias): corpo de túnica, cabeça,
//   braços pendurados e um acessório que mostra o ofício. Respiram e gesticulam quando falam.
// - Objetos (Quadro de missões, Baú de armas): não falam.
//
// Cada NPC devolve: { id, modelo, alturaDoNome, atualizar(segundos, estaFalando) }.
import * as THREE from 'three';
import { anelRedondo, anelChanfrado, criarPecaPorAneis } from './geometriaFacetada.js';
import {
  obterMaterial, adicionarPecaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';

const OPCOES = { usarCurvatura: true };
const COR_DA_PELE = 0xe0a87c;
const COR_DOS_OLHOS = 0x1a0b10;
const LADOS_DO_CORPO = 8;

// ---------- Peças comuns ----------

// Túnica do chão até o pescoço. largura multiplica os raios.
function criarCorpo(largura) {
  const anel = (raio) => anelRedondo(LADOS_DO_CORPO, raio * largura, raio * largura * 0.8);
  return criarPecaPorAneis([
    { y: 0, pontos: anel(0.34), luz: 0.85 },
    { y: 0.55, pontos: anel(0.27) },
    { y: 0.95, pontos: anel(0.25) },
    { y: 1.18, pontos: anel(0.28) },
    { y: 1.3, pontos: anel(0.12) },
  ]);
}

// Cabeça facetada com a base em y = 0
function criarCabeca() {
  const anel = (raio) => anelRedondo(7, raio, raio * 0.95);
  return criarPecaPorAneis([
    { y: 0, pontos: anel(0.07) },
    { y: 0.07, pontos: anel(0.15) },
    { y: 0.19, pontos: anel(0.17) },
    { y: 0.29, pontos: anel(0.14) },
    { y: 0.35, pontos: [[0, 0]] },
  ]);
}

// Braço (manga + mão), pendurado para baixo a partir do ombro (y = 0)
function criarManga() {
  const anel = (raio) => anelRedondo(6, raio, raio);
  return criarPecaPorAneis([
    { y: -0.5, pontos: anel(0.075) },
    { y: -0.25, pontos: anel(0.07) },
    { y: 0, pontos: anel(0.08) },
  ]);
}

function criarMao() {
  const anel = (raio) => anelRedondo(5, raio, raio * 0.8);
  return criarPecaPorAneis([
    { y: -0.13, pontos: [[0, 0]] },
    { y: -0.08, pontos: anel(0.06) },
    { y: 0, pontos: anel(0.05) },
  ]);
}

function criarOlho() {
  return criarPecaPorAneis([
    { y: -0.025, pontos: [[0, 0]] },
    { y: 0, pontos: anelRedondo(5, 0.025, 0.012) },
    { y: 0.025, pontos: [[0, 0]] },
  ]);
}

// Pessoa provisória: corpo, cabeça (numa junta, para balançar), dois braços (em juntas).
// Devolve as juntas para os acessórios e a animação.
function criarPessoa(id, { corDaRoupa, largura = 1, altura = 1 }) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  corpo.scale.set(1, altura, 1);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'npc-corpo-' + largura, () => criarCorpo(largura), obterMaterial(corDaRoupa, OPCOES), OPCOES, CONTORNO_DO_CORPO);

  const cabeca = criarJunta(0, 1.28 * altura, 0);
  adicionarPecaComContorno(cabeca, 'npc-cabeca', criarCabeca, obterMaterial(COR_DA_PELE, OPCOES), OPCOES, CONTORNO_DO_CORPO);
  for (const lado of [-1, 1]) {
    const olho = new THREE.Mesh(criarOlhoGuardado(), obterMaterial(COR_DOS_OLHOS, OPCOES));
    olho.position.set(lado * 0.06, 0.18, 0.15);
    cabeca.add(olho);
  }
  modelo.add(cabeca);

  const bracos = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJunta(lado * 0.27 * largura, 1.18 * altura, 0);
    ombro.rotation.z = lado * 0.12; // um pouco aberto
    adicionarPecaComContorno(ombro, 'npc-manga', criarManga, obterMaterial(corDaRoupa, OPCOES), OPCOES, CONTORNO_DO_CORPO);
    const mao = criarJunta(0, -0.5, 0);
    adicionarPecaComContorno(mao, 'npc-mao', criarMao, obterMaterial(COR_DA_PELE, OPCOES), OPCOES, CONTORNO_DOS_DETALHES);
    ombro.add(mao);
    modelo.add(ombro);
    bracos.push({ ombro, mao });
  }
  // índice 0 = x negativo = lado DIREITO do NPC (ele olha para +z)
  return { id, modelo, corpo, cabeca, bracoDireito: bracos[0], bracoEsquerdo: bracos[1], altura };
}

let geometriaDoOlho = null;
function criarOlhoGuardado() {
  if (!geometriaDoOlho) geometriaDoOlho = criarOlho();
  return geometriaDoOlho;
}

// Respira parado; falando, balança a cabeça e gesticula com o braço direito
function animarPessoa(pessoa, tempo, estaFalando) {
  const respiracao = Math.sin(tempo * 2.2);
  pessoa.corpo.scale.y = pessoa.altura * (1 + 0.012 * respiracao);
  pessoa.cabeca.position.y = 1.28 * pessoa.altura * (1 + 0.012 * respiracao);
  pessoa.bracoDireito.ombro.rotation.z = -0.12; // volta ao normal depois de uma cutscene
  if (estaFalando) {
    pessoa.cabeca.rotation.x = 0.08 * Math.sin(tempo * 9);
    pessoa.cabeca.rotation.z = 0.05 * Math.sin(tempo * 4.5);
    pessoa.bracoDireito.ombro.rotation.x = -0.5 - 0.35 * Math.sin(tempo * 5);
  } else {
    pessoa.cabeca.rotation.x *= 0.9;
    pessoa.cabeca.rotation.z = 0.04 * Math.sin(tempo * 0.7);
    pessoa.bracoDireito.ombro.rotation.x = pessoa.posturaDoBraco ?? 0;
  }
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

function criarFerreiro() {
  const pessoa = criarPessoa('ferreiro', { corDaRoupa: 0x6a7480, largura: 1.25, altura: 1.02 });
  // Avental de couro na frente
  adicionarPeca(pessoa.corpo, 'npc-avental', () => criarCaixa(0.42, 0.9, 0.04, 0.01), 0x5a3a24, 0, 0.25, 0.24, CONTORNO_DOS_DETALHES);
  // Barba cheia
  adicionarPeca(pessoa.cabeca, 'npc-barba', () => criarPecaPorAneis([
    { y: -0.12, pontos: [[0, 0.1]] },
    { y: 0.02, pontos: anelRedondo(6, 0.14, 0.1) },
    { y: 0.12, pontos: anelRedondo(6, 0.16, 0.12) },
  ]), 0x8a3a1a, 0, 0, 0.06);
  // Martelo: cabo e cabeça
  const martelo = new THREE.Group();
  adicionarPeca(martelo, 'npc-cabo', () => criarBastao(0.025, 0.025, 0.45, 5), 0x6a4428);
  adicionarPeca(martelo, 'npc-cabecaDoMartelo', () => criarCaixa(0.2, 0.1, 0.1, 0.015), 0x4a4a52, 0, 0.4, 0);
  martelo.position.set(0, -0.08, 0.04);
  martelo.rotation.x = Math.PI; // pendurado para baixo
  pessoa.bracoDireito.mao.add(martelo);
  return pessoa;
}

function criarCozinheiro() {
  const pessoa = criarPessoa('cozinheiro', { corDaRoupa: 0xece6d6, largura: 1.15, altura: 0.98 });
  // Chapéu de cozinheiro: cano reto e o topo estufado
  adicionarPeca(pessoa.cabeca, 'npc-chapeuDeCozinheiro', () => criarPecaPorAneis([
    { y: 0.25, pontos: anelRedondo(8, 0.16, 0.16) },
    { y: 0.42, pontos: anelRedondo(8, 0.17, 0.17) },
    { y: 0.48, pontos: anelRedondo(8, 0.24, 0.24) },
    { y: 0.6, pontos: anelRedondo(8, 0.25, 0.25) },
    { y: 0.67, pontos: anelRedondo(8, 0.16, 0.16) },
    { y: 0.69, pontos: [[0, 0]] },
  ]), 0xfaf8f0, 0, 0, 0, CONTORNO_DO_CORPO);
  // Bigode grosso
  adicionarPeca(pessoa.cabeca, 'npc-bigode', () => criarCaixa(0.2, 0.05, 0.05, 0.015), 0x3a2418, 0, 0.11, 0.15);
  // Lenço vermelho no pescoço
  adicionarPeca(pessoa.corpo, 'npc-lenco', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.2, 0.17) },
    { y: 0.08, pontos: anelRedondo(8, 0.19, 0.16) },
  ]), 0xc8282a, 0, 0.98, 0);
  // Concha de pau na mão direita e frigideira na esquerda
  adicionarPeca(pessoa.bracoDireito.mao, 'npc-cabo', () => criarBastao(0.025, 0.025, 0.45, 5), 0x8a5a30, 0, -0.5, 0.04);
  adicionarPeca(pessoa.bracoDireito.mao, 'npc-colher', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(6, 0.02, 0.02) },
    { y: 0.05, pontos: anelRedondo(6, 0.07, 0.05) },
    { y: 0.12, pontos: [[0, 0]] },
  ]), 0x8a5a30, 0, -0.6, 0.04);
  const frigideira = new THREE.Group();
  adicionarPeca(frigideira, 'npc-panela', () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(8, 0.15, 0.15) },
    { y: 0.06, pontos: anelRedondo(8, 0.18, 0.18) },
  ]), 0x2a2a30);
  adicionarPeca(frigideira, 'npc-caboDaFrigideira', () => criarCaixa(0.05, 0.03, 0.26, 0.01), 0x2a2a30, 0, 0.02, -0.28);
  frigideira.position.set(0, -0.12, 0.3);
  pessoa.bracoEsquerdo.mao.add(frigideira);
  pessoa.bracoEsquerdo.ombro.rotation.x = -0.7; // mostra a frigideira
  return pessoa;
}

function criarContadorDeHistorias() {
  const pessoa = criarPessoa('contadorDeHistorias', { corDaRoupa: 0x5a3a8a, largura: 1.05, altura: 0.94 });
  // Barba branca comprida
  adicionarPeca(pessoa.cabeca, 'npc-barbaComprida', () => criarPecaPorAneis([
    { y: -0.35, pontos: [[0, 0.08]] },
    { y: -0.1, pontos: anelRedondo(6, 0.1, 0.07) },
    { y: 0.12, pontos: anelRedondo(6, 0.15, 0.11) },
  ]), 0xeae4d8, 0, 0, 0.07);
  // Capuz caído nas costas
  adicionarPeca(pessoa.cabeca, 'npc-capuz', () => criarPecaPorAneis([
    { y: -0.05, pontos: anelRedondo(7, 0.2, 0.2) },
    { y: 0.12, pontos: anelRedondo(7, 0.19, 0.19) },
    { y: 0.2, pontos: [[0, -0.05]] },
  ]), 0x4a2e72, 0, 0, -0.1);
  // Livro aberto nas mãos
  adicionarPeca(pessoa.bracoEsquerdo.mao, 'npc-livro', () => criarCaixa(0.3, 0.05, 0.22, 0.01), 0x8a2a2a, 0.08, -0.14, 0.12);
  pessoa.bracoEsquerdo.ombro.rotation.x = -0.9;
  pessoa.bracoEsquerdo.ombro.rotation.z = -0.4;
  return pessoa;
}

function criarQuadroDeMissoes() {
  const modelo = new THREE.Group();
  const madeira = 0x7a5432;
  adicionarPeca(modelo, 'npc-quadroPoste', () => criarBastao(0.05, 0.045, 1.9, 5), madeira, -0.65, 0, 0, CONTORNO_DO_CORPO);
  adicionarPeca(modelo, 'npc-quadroPoste', () => criarBastao(0.05, 0.045, 1.9, 5), madeira, 0.65, 0, 0, CONTORNO_DO_CORPO);
  adicionarPeca(modelo, 'npc-quadroTabua', () => criarCaixa(1.5, 1.0, 0.08, 0.02), 0x9a7040, 0, 0.75, 0, CONTORNO_DO_CORPO);
  // Papéis pregados (cartazes de missão), um pouco tortos
  const papeis = [[-0.42, 1.2, 0.08, 0xf4ead0], [0.05, 1.32, -0.06, 0xfff4d6], [0.45, 1.15, 0.12, 0xe8d8a8], [-0.15, 0.98, -0.1, 0xf8e8c0]];
  for (const [posicaoX, posicaoY, giro, cor] of papeis) {
    adicionarPecaGirada(modelo, 'npc-papel', () => criarCaixa(0.32, 0.38, 0.01, 0.005), cor, posicaoX, posicaoY - 0.19, 0.05, 0, 0, giro);
  }
  return { id: 'quadroDeMissoes', modelo, ehObjeto: true };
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
  contadorDeHistorias: criarContadorDeHistorias,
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
    atualizar(segundosDesdeUltimoQuadro, estaFalando) {
      tempo += segundosDesdeUltimoQuadro;
      if (!npc.ehObjeto) animarPessoa(npc, tempo, estaFalando);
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
// Mexer: o braço da concha gira em círculos na frente do corpo e a cabeça olha para a panela.
export const DURACAO_DA_MARTELADA = 0.4;
function aplicarAcaoNaPessoa(pessoa, nomeDaAcao, tempoDaAcao) {
  if (nomeDaAcao === 'martelar') {
    const fase = (tempoDaAcao % DURACAO_DA_MARTELADA) / DURACAO_DA_MARTELADA;
    const subida = fase < 0.65 ? fase / 0.65 : 1 - (fase - 0.65) / 0.35;
    pessoa.bracoDireito.ombro.rotation.x = -0.3 - 2.1 * subida;
    pessoa.cabeca.rotation.x = 0.2;
  } else if (nomeDaAcao === 'mexer') {
    pessoa.bracoDireito.ombro.rotation.x = -0.9 + 0.25 * Math.sin(tempoDaAcao * 12);
    pessoa.bracoDireito.ombro.rotation.z = -0.12 + 0.25 * Math.cos(tempoDaAcao * 12);
    pessoa.cabeca.rotation.x = 0.18;
  }
}
