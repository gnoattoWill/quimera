// Efeitos visuais dos chefes ligados à vida deles (GDD 12.1):
// - Machucados: marcas desenhadas (cortes e hematomas) coladas no corpo. Começam escondidas
//   e vão aparecendo, uma a uma, conforme o chefe perde vida: quanto mais fraco, mais machucado.
// - Bafo: quando o chefe está cansado (pouca vida), solta nuvenzinhas pela boca, ofegando.
import * as THREE from 'three';
import { criarDesenho } from './personagem.js';
import { obterTexturaDoMachucado } from './texturasDoRosto.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';

// ---------- Machucados ----------

const AFASTAMENTO_DA_PELE = 0.015; // a marca fica um pouco fora da pele, para não sumir dentro dela
const raioDeColagem = new THREE.Raycaster();
const materialDaColagem = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const FRENTE_DO_DESENHO = new THREE.Vector3(0, 0, 1);

// Acha a primeira peça (mesh) de uma junta que não é contorno: é nela que a marca é colada
function acharPecaDaJunta(junta) {
  return junta.children.find((filho) => filho.isMesh && !filho.userData.ehContorno);
}

// locais: lista, na ordem em que os machucados aparecem, de
//   { junta, direcao: [x, y, z] (de que lado da peça), centro: [x, y, z] (ponto de dentro da peça
//     por onde o "raio" passa), tamanho, tipo: 'arranhao' | 'corte', giro (radianos) }
// Para cada local, um "raio" vem de fora na direção dada até bater na pele da peça; a marca é
// colada ali, virada para fora. Feito uma vez só, na criação do modelo.
export function criarMachucados(locais, opcoes) {
  const marcas = [];
  for (const local of locais) {
    const peca = acharPecaDaJunta(local.junta);
    if (!peca) continue;
    const pecaDeTeste = new THREE.Mesh(peca.geometry, materialDaColagem);
    const direcao = new THREE.Vector3(...local.direcao).normalize();
    const centro = new THREE.Vector3(...local.centro);
    raioDeColagem.set(centro.clone().addScaledVector(direcao, 5), direcao.clone().negate());
    const acerto = raioDeColagem.intersectObject(pecaDeTeste)[0];
    if (!acerto) continue;
    const normal = acerto.face.normal.clone();
    if (normal.dot(direcao) < 0) normal.negate();
    const marca = criarDesenho(obterTexturaDoMachucado(local.tipo), opcoes, local.tamanho, local.tamanho);
    marca.position.copy(acerto.point).add(peca.position).addScaledVector(normal, AFASTAMENTO_DA_PELE);
    marca.quaternion.setFromUnitVectors(FRENTE_DO_DESENHO, normal);
    marca.rotateZ(local.giro || 0);
    marca.visible = false;
    local.junta.add(marca);
    marcas.push(marca);
  }
  return marcas;
}

// proporcaoDeMachucado: 0 (vida cheia, nenhuma marca) a 1 (todas as marcas)
export function mostrarMachucados(marcas, proporcaoDeMachucado) {
  const quantidade = Math.floor(THREE.MathUtils.clamp(proporcaoDeMachucado, 0, 1) * marcas.length + 0.001);
  marcas.forEach((marca, indice) => { marca.visible = indice < quantidade; });
}

// ---------- Bafo (ofegando) ----------

const QUANTIDADE_DE_NUVENS = 6;
const DURACAO_DA_NUVEM = 0.8; // segundos até sumir
const TAMANHO_INICIAL_DA_NUVEM = 0.12;
const TAMANHO_FINAL_DA_NUVEM = 0.45;
const OPACIDADE_DA_NUVEM = 0.85;
const VELOCIDADE_DA_NUVEM = 0.9; // metros por segundo, saindo da boca
const SUBIDA_DA_NUVEM = 0.5;

// Nuvenzinha facetada (vértices à mão, poucos lados): uma bolota achatada
const criarGeometriaDaNuvem = () => criarPecaPorAneis([
  { y: -0.4, pontos: anelRedondo(5, 0.35, 0.35) },
  { y: 0, pontos: anelRedondo(5, 0.5, 0.5, false) },
  { y: 0.35, pontos: anelRedondo(5, 0.3, 0.3) },
]);

// Cria as nuvens uma vez só (reaproveitadas, sem criar objetos durante o jogo)
export function criarBafo(cena) {
  const geometria = criarGeometriaDaNuvem();
  const nuvens = [];
  for (let i = 0; i < QUANTIDADE_DE_NUVENS; i++) {
    // Sem luz (branco chapado): o bafo aparece claro mesmo na arena escura
    const material = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: 0xf6f8ff, transparent: true, opacity: 0, depthWrite: false }));
    const malha = new THREE.Mesh(geometria, material);
    malha.visible = false;
    cena.add(malha);
    nuvens.push({ malha, idade: DURACAO_DA_NUVEM, velocidade: new THREE.Vector3() });
  }
  return { nuvens, proxima: 0 };
}

// Solta uma nuvem na posição da boca, indo na direção dada (vetores do mundo)
export function soltarNuvem(bafo, posicao, direcao) {
  const nuvem = bafo.nuvens[bafo.proxima];
  bafo.proxima = (bafo.proxima + 1) % bafo.nuvens.length;
  nuvem.idade = 0;
  nuvem.malha.position.copy(posicao);
  nuvem.malha.rotation.set(Math.random() * 3, Math.random() * 3, 0);
  nuvem.velocidade.copy(direcao).multiplyScalar(VELOCIDADE_DA_NUVEM);
  nuvem.velocidade.y += SUBIDA_DA_NUVEM;
  nuvem.malha.visible = true;
}

export function atualizarBafo(bafo, segundos) {
  for (const nuvem of bafo.nuvens) {
    if (nuvem.idade >= DURACAO_DA_NUVEM) continue;
    nuvem.idade += segundos;
    const proporcao = Math.min(nuvem.idade / DURACAO_DA_NUVEM, 1);
    nuvem.malha.position.addScaledVector(nuvem.velocidade, segundos);
    nuvem.velocidade.multiplyScalar(Math.max(0, 1 - 2.5 * segundos)); // vai perdendo força
    nuvem.malha.scale.setScalar(TAMANHO_INICIAL_DA_NUVEM + (TAMANHO_FINAL_DA_NUVEM - TAMANHO_INICIAL_DA_NUVEM) * proporcao);
    nuvem.malha.material.opacity = OPACIDADE_DA_NUVEM * (1 - proporcao);
    if (proporcao >= 1) nuvem.malha.visible = false;
  }
}

export function esconderBafo(bafo) {
  for (const nuvem of bafo.nuvens) {
    nuvem.idade = DURACAO_DA_NUVEM;
    nuvem.malha.visible = false;
  }
}
