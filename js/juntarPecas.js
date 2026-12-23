// Junta as peças paradas de um modelo para a placa de vídeo desenhar menos vezes (FPS).
//
// Cada peça separada (garra, dedo, contorno preto) custa um "pedido de desenho" por quadro,
// por menor que seja. Aqui, as peças presas na MESMA junta e com o MESMO material viram uma
// peça só: a mão com as 3 garras, por exemplo, ou todos os contornos pretos de um antebraço.
// A aparência não muda (os pontos são copiados já no lugar), e a animação continua igual,
// porque quem se mexe são as juntas, não as peças.
//
// Não junta: peças que a animação mexe sozinhas (as que estão em `manter`, ex.: a língua do
// Capelobo e o peito que respira), desenhos transparentes (rosto, machucados) e peças marcadas
// com userData.naoJuntar (ou dentro de um grupo com userData.naoJuntarAsPecas).
import * as THREE from 'three';

// A mesma junta com as mesmas peças (ex.: as 5 seriemas) reaproveita a geometria juntada
const geometriasJuntadas = new Map();
const matrizDaNormal = new THREE.Matrix3();
const ponto = new THREE.Vector3();

// guardar: false = a forma juntada é só deste modelo e some com ele (chefes ilustrados)
export function juntarPecasParadas(raiz, manter = [], { guardar = true } = {}) {
  const pecasParaManter = new Set(manter);
  const juntas = [];
  raiz.traverse((objeto) => { if (objeto.children.length > 1 && !objeto.userData.naoJuntarAsPecas) juntas.push(objeto); });
  for (const junta of juntas) juntarPecasDaJunta(junta, pecasParaManter, guardar);
  return raiz;
}

function podeJuntar(peca, pecasParaManter) {
  return peca.isMesh && !peca.isInstancedMesh && !peca.isSkinnedMesh
    && peca.children.length === 0 && peca.visible && !pecasParaManter.has(peca) && !peca.userData.naoJuntar
    && !Array.isArray(peca.material) && !peca.material.transparent
    && !peca.geometry.morphAttributes.position;
}

// Peças que dá para juntar numa só: mesmo material, mesmos dados por ponto e mesmo tipo
function montarChaveDoGrupo(peca) {
  const atributos = Object.entries(peca.geometry.attributes)
    .map(([nome, atributo]) => nome + atributo.itemSize).sort().join(',');
  return peca.material.uuid + '|' + atributos + '|' + Boolean(peca.userData.ehContorno)
    + '|' + Boolean(peca.geometry.userData.ehFolha) + '|' + peca.renderOrder + '|' + peca.frustumCulled;
}

function juntarPecasDaJunta(junta, pecasParaManter, guardar) {
  const grupos = new Map();
  for (const peca of junta.children) {
    if (!podeJuntar(peca, pecasParaManter)) continue;
    const chave = montarChaveDoGrupo(peca);
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(peca);
  }
  for (const pecas of grupos.values()) {
    if (pecas.length < 2) continue;
    const geometria = obterGeometriaJuntada(pecas, guardar);
    const pecaJuntada = new THREE.Mesh(geometria, pecas[0].material);
    pecaJuntada.userData.ehContorno = Boolean(pecas[0].userData.ehContorno);
    pecaJuntada.renderOrder = pecas[0].renderOrder;
    pecaJuntada.frustumCulled = pecas[0].frustumCulled;
    // Fica no lugar da primeira (a ordem dos filhos às vezes importa, ex.: children[0])
    const indice = junta.children.indexOf(pecas[0]);
    for (const peca of pecas) junta.remove(peca);
    junta.children.splice(Math.min(indice, junta.children.length), 0, pecaJuntada);
    pecaJuntada.parent = junta;
  }
}

function obterGeometriaJuntada(pecas, guardar) {
  const chave = pecas.map((peca) => {
    peca.updateMatrix();
    return peca.geometry.uuid + ':' + peca.matrix.elements.map((numero) => numero.toFixed(4)).join(',');
  }).join('/');
  if (!guardar) return criarGeometriaJuntada(pecas);
  if (!geometriasJuntadas.has(chave)) geometriasJuntadas.set(chave, criarGeometriaJuntada(pecas));
  return geometriasJuntadas.get(chave);
}

// Copia os pontos de todas as peças, já na posição/giro/tamanho delas, numa geometria só
function criarGeometriaJuntada(pecas) {
  const nomesDosAtributos = Object.keys(pecas[0].geometry.attributes);
  let totalDePontos = 0;
  let totalDeIndices = 0;
  for (const peca of pecas) {
    totalDePontos += peca.geometry.attributes.position.count;
    totalDeIndices += peca.geometry.index ? peca.geometry.index.count : peca.geometry.attributes.position.count;
  }
  const dados = {};
  for (const nome of nomesDosAtributos) {
    dados[nome] = new Float32Array(totalDePontos * pecas[0].geometry.attributes[nome].itemSize);
  }
  const indices = totalDePontos > 65535 ? new Uint32Array(totalDeIndices) : new Uint16Array(totalDeIndices);

  let pontoInicial = 0;
  let indiceInicial = 0;
  for (const peca of pecas) {
    const geometria = peca.geometry;
    const quantidade = geometria.attributes.position.count;
    matrizDaNormal.getNormalMatrix(peca.matrix);
    // Espelhada (tamanho negativo): os triângulos ficam do avesso; a ordem é invertida para
    // o contorno preto (que só desenha o lado de dentro) continuar certo
    const estaEspelhada = peca.matrix.determinant() < 0;
    for (const nome of nomesDosAtributos) {
      const atributo = geometria.attributes[nome];
      const destino = dados[nome];
      const tamanho = atributo.itemSize;
      for (let i = 0; i < quantidade; i++) {
        const posicaoNoDestino = (pontoInicial + i) * tamanho;
        if (nome === 'position') {
          ponto.fromBufferAttribute(atributo, i).applyMatrix4(peca.matrix);
          destino[posicaoNoDestino] = ponto.x; destino[posicaoNoDestino + 1] = ponto.y; destino[posicaoNoDestino + 2] = ponto.z;
        } else if (nome === 'normal' && tamanho === 3) {
          ponto.fromBufferAttribute(atributo, i).applyMatrix3(matrizDaNormal).normalize();
          destino[posicaoNoDestino] = ponto.x; destino[posicaoNoDestino + 1] = ponto.y; destino[posicaoNoDestino + 2] = ponto.z;
        } else {
          for (let componente = 0; componente < tamanho; componente++) {
            destino[posicaoNoDestino + componente] = atributo.array[i * tamanho + componente];
          }
        }
      }
    }
    const quantidadeDeIndices = geometria.index ? geometria.index.count : quantidade;
    for (let i = 0; i < quantidadeDeIndices; i += 3) {
      for (let canto = 0; canto < 3; canto++) {
        // Espelhada: troca o 2º e o 3º canto de cada triângulo
        const cantoLido = estaEspelhada && canto > 0 ? 3 - canto : canto;
        const original = geometria.index ? geometria.index.getX(i + cantoLido) : i + cantoLido;
        indices[indiceInicial + i + canto] = pontoInicial + original;
      }
    }
    pontoInicial += quantidade;
    indiceInicial += quantidadeDeIndices;
  }

  const juntada = new THREE.BufferGeometry();
  for (const nome of nomesDosAtributos) {
    juntada.setAttribute(nome, new THREE.BufferAttribute(dados[nome], pecas[0].geometry.attributes[nome].itemSize));
  }
  juntada.setIndex(new THREE.BufferAttribute(indices, 1));
  juntada.userData.ehFolha = Boolean(pecas[0].geometry.userData.ehFolha);
  juntada.computeBoundingSphere();
  juntada.computeBoundingBox();
  return juntada;
}
