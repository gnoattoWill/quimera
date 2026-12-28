// Põe as peças do cenário (cenariosAbissais.js) em cada ilha de luta (versão 1.2.9, etapa 4 dos bichos abissais, pedido do
// dono): torres, casas, cristais, ruínas, gelo com um bicho dentro... Regras dele: perto da beira de trás e no mar, nunca no
// caminho nem na frente da câmera; as que ficam na ilha têm colisão (e não quebram); um olho pequeno escondido por ilha.
// - Os LUGARES saem do sorteio da ilha, na hora (arrumar). As que ficam na ilha vão para blocos da beira, do norte para o
//   sul; se uma delas fechar o caminho, sai.
// - As PEÇAS são pintadas uma por quadro, enquanto a ilha sobe (pedirPecas e montarUmaPeca), e uma vez só no jogo todo.
// - Poucos desenhos por quadro: as da mesma pintura viram uma malha só, e todos os contornos pretos, outra (assar).
// - Quando a partida vai para outro bioma, a pintura do anterior sai da placa de vídeo (soltarOutrosCenarios).
import * as THREE from 'three';
import { criarPeca } from './cenariosAbissais.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { TAMANHO_DO_BLOCO, VIZINHOS } from './gradeDeBlocos.js';
import { temCaminhoLivre } from './sorteioDaIlha.js';

// ===== Valores para ajustar testando =====
// O tamanho e o raio (metros) para quem anda, de cada peça que fica na ilha. altura: até onde um tiro bate
const MEDIDAS = {
  idolo: { tamanho: 1, raio: 0.72, altura: 2.7 }, menirMusgo: { tamanho: 0.8, raio: 0.5, altura: 2 }, menirBreu: { tamanho: 0.85, raio: 0.52, altura: 2.2 },
  tumulo: { tamanho: 1, raio: 0.48, altura: 1.4 }, velas: { tamanho: 0.9, raio: 0.45, altura: 0.8 }, poste: { tamanho: 0.95, raio: 0.28, altura: 3.6 },
  arvore: { tamanho: 1.1, raio: 0.45, altura: 3.6 }, cristal: { tamanho: 1, raio: 0.7, altura: 1.8 }, coluna: { tamanho: 0.85, raio: 0.85, altura: 1.8 },
  pontas: { tamanho: 0.85, raio: 0.7, altura: 1.7 }, ruina: { tamanho: 0.95, raio: 0.68, altura: 3.1 }, costela: { tamanho: 1, raio: 0.4, altura: 3 },
  geloPeixe: { tamanho: 1.05, raio: 1.05, altura: 2.1 }, geloPelicano: { tamanho: 1, raio: 1.05, altura: 2.5 },
  geloCaranguejo: { tamanho: 1, raio: 1.15, altura: 1.5 }, geloBaiacu: { tamanho: 0.85, raio: 1.25, altura: 2.3 },
};
// naIlha: na ordem de quem ganha lugar primeiro (uma lista dentro dela: uma só, sorteada).
// noMar: [peça, x, z, giro, tamanho, y, tombo], a partir do meio da ilha. As pontes passam por x de -3 a 3 e, longe, por
// z de -13 a -17. olho: [qual, na peça, x, y, z, raio], a partir do pé dela
const CENARIOS = {
  tropical: {
    naIlha: ['idolo', 'poste', 'tumulo', 'menirMusgo', 'velas', 'tumulo', 'velas'],
    noMar: [['torre', -7.2, -11.4, 0.4, 0.62, -1.4, 0.07], ['casa', 8.4, -10.4, -0.4, 0.85, -1.5, 0.13], ['casa', -13, -7, 0.6, 0.9, -1.5, -0.16], ['torre', 13.5, -9.5, 0.6, 0.7, -1.6, -0.09], ['torre', -10, -20.5, 0.3, 0.9, -1.6, 0.05], ['casa', 9.5, -21, 0.2, 1.1, -1.6, -0.1]],
    olho: ['olhoAmarelo', 'idolo', -0.24, 1.3, 0.38, 0.1],
  },
  vulcanica: {
    naIlha: ['cristal', 'coluna', 'arvore', 'velas', 'cristal', 'velas'],
    noMar: [['torre', -7.6, -11.4, 0.4, 0.66, -1.4, 0.1], ['cristal', 8, -10.8, 0.5, 1.7, -1, 0], ['coluna', -13, -7.5, 0.4, 1.6, -1, 0], ['coluna', 13, -9, 0.9, 1.8, -1, 0], ['cristal', -9.5, -20.5, 1.4, 2.4, -1, 0], ['torre', 10, -21, 0.2, 0.95, -1.6, -0.07]],
    olho: ['olhoRosa', 'coluna', 0.05, 0.72, 0.42, 0.13],
  },
  gelo: {
    naIlha: [['geloPeixe', 'geloPelicano', 'geloCaranguejo', 'geloBaiacu'], 'menirBreu', 'pontas', 'pontas'],
    noMar: [['geloGigante', 9.4, -10.2, -0.45, 0.55, -1, 0], ['pontas', -8, -10.8, 0, 1.9, -1, 0], ['pontas', -13, -6.5, 1, 1.7, -1, 0], ['pontas', -9.5, -20.5, 1, 2.6, -1, 0]],
    olho: ['olhoRubro', 'pontas', 0.03, 0.42, 0.42, 0.1],
  },
  abismo: {
    naIlha: ['ruina', 'costela', 'velas', 'ruina', 'velas', 'costela'],
    noMar: [['porta', 7.8, -11.2, -0.25, 0.85, -0.7, 0], ['torre', -7.6, -11.6, 0.4, 0.66, -1.4, 0.12], ['ruina', 13, -7.5, 1, 1.5, -1, 0], ['costela', -13, -6, 0, 1.6, -1, 0], ['torre', 10, -20.5, 0.2, 0.85, -1.6, -0.08], ['ruina', -9.5, -20.5, 0.6, 2, -1.2, 0]],
    olho: ['olhoAmbar', 'porta', 0.5, 2.1, 0.02, 0.17],
  },
};
CENARIOS.lama = CENARIOS.tropical;
const PECAS_DO_NAVIO = ['espinha', 'trapo', 'costela', 'lanterna', 'gaiola', 'caixao', 'sino', 'velas', 'caveira', 'olhoAgua']; // os lugares estão em navio.js
const MEIA_LARGURA_DAS_PONTES = 3; // metros: por onde se chega e por onde se sai
const LINHA_MAIS_AO_SUL = 0; // dali para baixo a peça ficaria entre a câmera e o jogador
const PARA_FORA = 0.35; // metros: quanto a peça passa do meio do bloco, para a beira
const FOLGA = 0.5; // metros livres até uma pedra
const LONGE_DA_ILHA = 2.2; // metros: as do mar não encostam na praia
const PISCA_A_CADA = 3.1; // segundos
// ========================================

// ---------- As peças prontas ----------
const moldes = new Map(); // nome → o grupo que criarPeca devolveu (não vai para a cena)
const OPCOES = { usarCurvatura: true };

// O gelo e o que ele tem dentro ainda não conhecem a curvatura do mundo
function curvarMateriais(raiz) {
  const curvados = new Map();
  raiz.traverse((peca) => {
    if (!peca.isMesh || peca.material.customProgramCacheKey() === 'curvaturaDoMundo') return;
    if (!curvados.has(peca.material)) curvados.set(peca.material, aplicarCurvaturaDoMundo(peca.material));
  });
}
function obterMolde(nome) {
  if (!moldes.has(nome)) {
    const peca = criarPeca(nome, OPCOES);
    if (nome.startsWith('gelo')) curvarMateriais(peca);
    moldes.set(nome, peca);
  }
  return moldes.get(nome);
}

// Junta tudo o que há em "raiz" numa malha por material, já no lugar (e, nos bichos, já na pose): nada disso se mexe
// Materiais com a mesma cara contam como um só (cada bloco de gelo cria os dele)
const descreverMaterial = ({ type, color, side, transparent, opacity, vertexColors, depthWrite, map, uuid, isShaderMaterial }) => (isShaderMaterial ? uuid
  : [type, color?.getHex(), side, transparent, opacity, vertexColors, depthWrite, map?.uuid].join());
const ponto = new THREE.Vector3();
const matriz = new THREE.Matrix4();
const daPeca = new THREE.Matrix4();
const matrizDaNormal = new THREE.Matrix3();
function assar(raiz) {
  raiz.updateMatrixWorld(true);
  const porMaterial = new Map(); // a cara dele → o que juntar
  raiz.traverse((peca) => {
    if (!peca.isMesh) return;
    peca.skeleton?.update();
    const { geometry: geometria, material } = peca, { position: posicoes, normal: normais, uv: lugares, color: tintas } = geometria.attributes;
    const cara = descreverMaterial(material) + peca.renderOrder + Boolean(peca.userData.ehContorno);
    if (!porMaterial.has(cara)) porMaterial.set(cara, { material, posicoes: [], normais: [], lugares: [], tintas: [], ordem: peca.renderOrder, ehContorno: peca.userData.ehContorno });
    const juntada = porMaterial.get(cara);
    for (let vez = 0; vez < (peca.isInstancedMesh ? peca.count : 1); vez++) {
      matriz.copy(peca.matrixWorld);
      if (peca.isInstancedMesh) {
        peca.getMatrixAt(vez, daPeca);
        matriz.multiply(daPeca);
      }
      matrizDaNormal.getNormalMatrix(matriz);
      const quantos = geometria.index?.count ?? posicoes.count;
      for (let i = 0; i < quantos; i++) {
        const qual = geometria.index?.getX(i) ?? i;
        if (peca.isSkinnedMesh) peca.getVertexPosition(qual, ponto);
        else ponto.fromBufferAttribute(posicoes, qual);
        juntada.posicoes.push(...ponto.applyMatrix4(matriz));
        juntada.normais.push(...(normais ? ponto.fromBufferAttribute(normais, qual).applyMatrix3(matrizDaNormal).normalize() : [0, 1, 0]));
        juntada.lugares.push(lugares?.getX(qual) ?? 0, lugares?.getY(qual) ?? 0);
        if (tintas) juntada.tintas.push(tintas.getX(qual), tintas.getY(qual), tintas.getZ(qual), tintas.getW(qual));
      }
    }
  });
  return [...porMaterial.values()].filter(({ posicoes }) => posicoes.length > 0).map(({ material, posicoes, normais, lugares, tintas, ordem, ehContorno }) => {
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
    geometria.setAttribute('normal', new THREE.Float32BufferAttribute(normais, 3));
    geometria.setAttribute('uv', new THREE.Float32BufferAttribute(lugares, 2));
    if (tintas.length > 0) geometria.setAttribute('color', new THREE.Float32BufferAttribute(tintas, 4));
    const malha = new THREE.Mesh(geometria, material);
    malha.renderOrder = ordem;
    malha.frustumCulled = false; // a curvatura mexe nos pontos
    if (ehContorno) malha.userData.ehContorno = true;
    return malha;
  });
}

// Põe uma lista de peças dentro de um grupo, com poucas malhas. lugares: [{ nome, x, y, z, giro, tamanho, tomba }]
export function porPecas(grupo, lugares) {
  const montagem = new THREE.Group();
  for (const { nome, x, y = 0, z, giro = 0, tamanho = 1, tomba = 0 } of lugares) {
    const lugar = new THREE.Group();
    lugar.position.set(x, y, z);
    lugar.rotation.set(0, giro, tomba);
    lugar.scale.setScalar(tamanho);
    const molde = obterMolde(nome);
    lugar.add(nome.startsWith('gelo') ? molde : molde.clone()); // o clone de um bicho perderia os ossos: assa o próprio molde
    montagem.add(lugar);
  }
  const malhas = assar(montagem);
  for (const lugar of montagem.children) lugar.clear();
  grupo.add(...malhas);
  return malhas;
}

// ---------- Onde cada uma fica ----------
function escolherLugares(tipo, ilha, sorteio, ocupados) {
  const { naIlha } = CENARIOS[tipo], { grade } = ilha;
  const daBeira = [];
  for (const [coluna, linha] of grade.blocos) {
    if (linha > LINHA_MAIS_AO_SUL) continue;
    const fora = VIZINHOS.filter(([deX, deZ]) => !grade.tem(coluna + deX, linha + deZ));
    if (fora.length === 0) continue;
    const [foraX, foraZ] = fora.reduce(([x, z], [deX, deZ]) => [x + deX, z + deZ], [0, 0]);
    daBeira.push({ x: coluna * TAMANHO_DO_BLOCO + foraX * PARA_FORA, z: linha * TAMANHO_DO_BLOCO + foraZ * PARA_FORA, ordem: linha + sorteio() * 1.5 });
  }
  daBeira.sort((a, b) => a.ordem - b.ordem);
  const lugares = [];
  for (const pedida of naIlha) {
    const nome = Array.isArray(pedida) ? pedida[Math.floor(sorteio() * pedida.length)] : pedida;
    const medidas = MEDIDAS[nome], { raio } = medidas;
    const cabe = ({ x, z }) => Math.abs(x) - raio > MEIA_LARGURA_DAS_PONTES
      && [...ocupados, ...lugares].every((outro) => Math.hypot(x - outro.x, z - outro.z) > outro.raio + raio + FOLGA);
    const livre = daBeira.find(cabe);
    if (!livre) continue;
    // De frente para o sul, onde fica a câmera, com uma viradinha
    const nova = { nome, x: livre.x, z: livre.z, giro: (sorteio() - 0.5) * 0.7, tomba: raio < 0.6 ? (sorteio() - 0.5) * 0.2 : 0, ...medidas };
    if (temCaminhoLivre(grade, [...ilha.solidos, ...lugares, nova], ilha.armadilhas, tipo)) lugares.push(nova);
  }
  return lugares;
}
function escolherLugaresNoMar(tipo, grade) {
  const estaNoMar = (x, z) => grade.blocos.every(([coluna, linha]) => Math.hypot(x - coluna * TAMANHO_DO_BLOCO, z - linha * TAMANHO_DO_BLOCO) > LONGE_DA_ILHA);
  return CENARIOS[tipo].noMar.map(([nome, x, z, giro, tamanho, y, tomba]) => ({ nome, x, z, giro, tamanho, y, tomba })).filter(({ x, z }) => estaNoMar(x, z));
}

// ---------- O cenário de uma ilha ----------
const pedidos = []; // { nomes: por pintar, aoTerminar }
// Pinta as que faltam, uma por quadro, e avisa quando todas estão prontas. Devolve o pedido, para cancelarPecas
export function pedirPecas(nomes, aoTerminar) {
  const pedido = { nomes: [...new Set(nomes)], aoTerminar };
  pedidos.push(pedido);
  return pedido;
}
function cancelarPecas(pedido) {
  if (pedidos.includes(pedido)) pedidos.splice(pedidos.indexOf(pedido), 1);
}
// A cada quadro. Devolve se ainda havia alguma coisa
export function montarUmaPeca() {
  const pedido = pedidos[0];
  if (!pedido) return false;
  while (pedido.nomes.length > 0) {
    const nome = pedido.nomes.shift(), jaEstava = moldes.has(nome);
    obterMolde(nome);
    if (!jaEstava) return true;
  }
  pedidos.shift();
  pedido.aoTerminar();
  return true;
}
// Fica na placa de vídeo só a pintura do bioma da partida. Nada se perde: o three.js manda de novo se ela voltar
export function soltarOutrosCenarios(tipo) {
  const ficam = new Set(tipo === 'navio' ? PECAS_DO_NAVIO : CENARIOS[tipo] ? [...CENARIOS[tipo].naIlha.flat(), ...CENARIOS[tipo].noMar.map(([nome]) => nome), CENARIOS[tipo].olho[0]] : []);
  for (const [nome, molde] of moldes) if (!ficam.has(nome)) molde.traverse((peca) => peca.material?.map?.dispose());
}

export function criarCenarioDaIlha(tipo) {
  const grupo = new THREE.Group();
  let naIlha = [], todos = [], pedido = null, malhas = [], olho = null, tempo = 0;
  const cenario = {
    grupo,
    // ilha: a do sorteio { grade, solidos, armadilhas }. ocupados: onde não pode ficar nada [{ x, z, raio }]
    arrumar(ilha, sorteio, ocupados) {
      cenario.soltar();
      naIlha = escolherLugares(tipo, ilha, sorteio, ocupados);
      todos = [...naIlha, ...escolherLugaresNoMar(tipo, ilha.grade)];
      pedido = pedirPecas([...todos.map(({ nome }) => nome), CENARIOS[tipo].olho[0]], cenario.mostrar);
    },
    // Todas aparecem juntas
    mostrar() {
      malhas = porPecas(grupo, todos);
      const [qual, naPeca, x, y, z, raio] = CENARIOS[tipo].olho, dona = todos.find(({ nome }) => nome === naPeca);
      if (dona) {
        olho = new THREE.Group();
        const globo = obterMolde(qual).clone();
        globo.position.set(x, y, z);
        globo.scale.setScalar(raio / dona.tamanho);
        olho.add(globo);
        olho.position.set(dona.x, dona.y ?? 0, dona.z);
        olho.rotation.set(0, dona.giro, dona.tomba);
        olho.scale.setScalar(dona.tamanho);
        grupo.add(olho);
      }
    },
    lerSolidos: () => naIlha.map(({ x, z, raio, altura }) => ({ x, z, raio, altura, raioDoTopo: 0 })),
    // O olho pisca
    atualizar(segundos) {
      if (!olho) return;
      tempo = (tempo + segundos) % PISCA_A_CADA;
      const globo = olho.children[0];
      globo.scale.y = globo.scale.x * (tempo < 0.16 ? Math.max(0.06, Math.abs(tempo - 0.08) / 0.08) : 1);
    },
    // A ilha saiu do mapa
    soltar() {
      cancelarPecas(pedido);
      for (const { geometry } of malhas) geometry.dispose();
      malhas = [];
      olho = null;
      grupo.clear();
    },
  };
  return cenario;
}
export const temCenario = (tipo) => tipo in CENARIOS;
