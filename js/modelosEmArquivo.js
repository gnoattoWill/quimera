// Modelos em arquivo .glb (versão 0.20.4, decisão do dono): ida e volta com o Blender.
//
// .glb é o formato de modelo 3D num arquivo só (glTF binário) que o Blender abre e salva.
// - exportarModeloParaGlb: pega um modelo feito pelo código e baixa como .glb, sem os contornos
//   pretos (o jogo cria de novo) e com as juntas da animação nomeadas "junta_<nome>".
// - lerArquivoGlb + montarModeloDoArquivo: lê um .glb (editado no Blender) e deixa ele igual a um
//   modelo do código: material toon de 2 tons pela cor, contorno preto em cada peça e cada peça
//   presa direto na sua junta. Quem usa (ex.: capelobo.js) acha as juntas pelo nome.
//
// - carregarModelosEmArquivo / obterCenaDoModelo (versão 0.20.5): no começo do jogo, lê os .glb
//   da pasta modelos/ (os que existirem); sem o arquivo, o modelo do código é usado.
//
// Regras para editar no Blender: MODELAGEM.md, seção 10.
import * as THREE from 'three';
import { GLTFExporter } from '../lib/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { obterMaterial, obterMaterialDoContorno, obterMaterialDoContornoDaFolha, CONTORNO_DO_CORPO } from './personagem.js';
import { criarGeometriaDoContorno } from './geometriaFacetada.js';

export const PREFIXO_DA_JUNTA = 'junta_';
const PREFIXO_DA_FOLHA = 'folha_'; // peças finas, sem volume (crina, orelha): contorno atrás
const AUMENTO_PADRAO_DA_FOLHA = 1.22;
const AFASTAMENTO_PADRAO_DA_FOLHA = 0.006;

// O Blender põe ".001", ".002" no fim de nomes repetidos: tira isso
function limparNome(nome) {
  return (nome || '').replace(/\.\d{3}$/, '');
}

// Modelos que o jogo procura na pasta modelos/ (o que não existir fica com o do código)
// Vazio desde a versão 1.0.7 (o Capelobo saiu): o próximo modelo do Blender entra aqui, ex.: { tatu: './modelos/tatu.glb' }
const ARQUIVOS_DOS_MODELOS = {};
const TEMPO_MAXIMO_DE_CARREGAMENTO = 8000; // ms: rede lenta não trava a abertura do jogo
const cenasCarregadas = {}; // id → cena do arquivo (molde; cada uso pega uma cópia)

// Chamado uma vez no começo (principal.js). Nunca falha: arquivo que não existe ou com
// defeito só deixa o modelo do código no lugar.
export function carregarModelosEmArquivo() {
  const carregamentos = Object.entries(ARQUIVOS_DOS_MODELOS).map(([id, endereco]) =>
    fetch(endereco)
      .then((resposta) => (resposta.ok ? resposta.arrayBuffer() : null))
      .then((dados) => dados && lerArquivoGlb(dados))
      .then((cena) => { if (cena) cenasCarregadas[id] = cena; })
      .catch((erro) => console.warn('Modelo ' + endereco + ' não carregou:', erro.message)));
  const limite = new Promise((resolver) => setTimeout(resolver, TEMPO_MAXIMO_DE_CARREGAMENTO));
  return Promise.race([Promise.all(carregamentos), limite]);
}

// Cópia da cena do arquivo para montar um modelo (ou null se não há arquivo)
export function obterCenaDoModelo(id) {
  return cenasCarregadas[id] ? cenasCarregadas[id].clone(true) : null;
}

export function obterEnderecoDoModelo(id) {
  return ARQUIVOS_DOS_MODELOS[id];
}

// ---------- Ida: do código para o .glb ----------

// raiz: o modelo do código (sem juntar as peças); juntas: { nome: junta };
// nomesDosMateriais: Map(material → nome, ex.: 'pelo', 'olhos'); nomeDoArquivo: 'capelobo.glb'
export function exportarModeloParaGlb({ raiz, juntas, nomesDosMateriais, nomeDoArquivo }) {
  const nomeDaJunta = new Map(Object.entries(juntas).map(([nome, junta]) => [junta, PREFIXO_DA_JUNTA + nome]));
  const materiaisDoArquivo = new Map();

  function copiarMaterial(material) {
    if (!materiaisDoArquivo.has(material)) {
      const copia = new THREE.MeshStandardMaterial({
        name: nomesDosMateriais.get(material) || 'cor_' + material.color.getHexString(),
        color: material.color, emissive: material.emissive || 0x000000, roughness: 1, metalness: 0,
        flatShading: true, side: THREE.DoubleSide,
      });
      materiaisDoArquivo.set(material, copia);
    }
    return materiaisDoArquivo.get(material);
  }

  function copiar(objeto, contador) {
    if (objeto.isMesh) {
      // Só a forma (posição e normal): cor vem do material
      const geometria = new THREE.BufferGeometry();
      geometria.setAttribute('position', objeto.geometry.attributes.position.clone());
      if (objeto.geometry.index) geometria.setIndex(objeto.geometry.index.clone());
      geometria.computeVertexNormals();
      const peca = new THREE.Mesh(geometria, copiarMaterial(objeto.material));
      const ehFolha = Boolean(objeto.geometry.userData.ehFolha);
      peca.name = (ehFolha ? PREFIXO_DA_FOLHA : 'peca_') + (objeto.name || 'sem-nome');
      peca.position.copy(objeto.position);
      peca.quaternion.copy(objeto.quaternion);
      peca.scale.copy(objeto.scale);
      // Espessura do contorno vai junto (o Blender guarda se "Custom Properties" estiver ligado)
      for (const chave of ['espessuraDoContorno', 'aumentoDoContorno', 'deslocamentoParaTras']) {
        if (objeto.userData[chave] !== undefined) peca.userData[chave] = objeto.userData[chave];
      }
      return peca;
    }
    const grupo = new THREE.Group();
    const ehJunta = nomeDaJunta.has(objeto);
    grupo.name = ehJunta ? nomeDaJunta.get(objeto) : 'grupo_' + (contador.valor++);
    grupo.position.copy(objeto.position);
    // Juntas vão na pose reta (sem giro e sem esticar): o código põe a pose na hora de animar
    if (!ehJunta) {
      grupo.quaternion.copy(objeto.quaternion);
      grupo.scale.copy(objeto.scale);
    }
    for (const filho of objeto.children) {
      if (filho.userData.ehContorno) continue;
      grupo.add(copiar(filho, contador));
    }
    return grupo;
  }

  const copia = copiar(raiz, { valor: 0 });
  copia.name = nomeDoArquivo.replace(/\.glb$/, '');
  copia.position.set(0, 0, 0);
  copia.quaternion.identity();
  copia.scale.set(1, 1, 1);

  return new GLTFExporter().parseAsync(copia, { binary: true, onlyVisible: false }).then((dados) => {
    const endereco = URL.createObjectURL(new Blob([dados], { type: 'model/gltf-binary' }));
    const link = document.createElement('a');
    link.href = endereco;
    link.download = nomeDoArquivo;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(endereco), 10000);
    return dados.byteLength;
  });
}

// ---------- Volta: do .glb para o jogo ----------

// dados: ArrayBuffer do arquivo. Devolve (Promise) a cena do arquivo, ainda crua.
export function lerArquivoGlb(dados) {
  return new GLTFLoader().parseAsync(dados, './').then((resultado) => resultado.scene);
}

// Contorno de folha: cópia um pouco maior, empurrada para trás (o lado contrário da normal média)
function criarContornoDaFolha(geometria, aumento, deslocamentoParaTras) {
  const posicoes = geometria.attributes.position;
  geometria.computeBoundingBox();
  const centro = geometria.boundingBox.getCenter(new THREE.Vector3());
  let atras = deslocamentoParaTras;
  if (!atras) {
    const normalMedia = new THREE.Vector3();
    const normais = geometria.attributes.normal;
    for (let i = 0; i < normais.count; i++) normalMedia.x += normais.getX(i), normalMedia.y += normais.getY(i), normalMedia.z += normais.getZ(i);
    normalMedia.normalize().multiplyScalar(-AFASTAMENTO_PADRAO_DA_FOLHA);
    atras = normalMedia.toArray();
  }
  const novasPosicoes = new Float32Array(posicoes.count * 3);
  for (let i = 0; i < posicoes.count; i++) {
    novasPosicoes[i * 3] = centro.x + (posicoes.getX(i) - centro.x) * aumento + atras[0];
    novasPosicoes[i * 3 + 1] = centro.y + (posicoes.getY(i) - centro.y) * aumento + atras[1];
    novasPosicoes[i * 3 + 2] = centro.z + (posicoes.getZ(i) - centro.z) * aumento + atras[2];
  }
  const contorno = new THREE.BufferGeometry();
  contorno.setAttribute('position', new THREE.BufferAttribute(novasPosicoes, 3));
  contorno.computeVertexNormals();
  return contorno;
}

// cena: o que lerArquivoGlb devolveu; opcoes: as mesmas do modelo do código (materiais).
// Devolve { raiz, juntas: { nome: junta }, materiais: { nome: material } }.
// Cada peça fica presa direto na junta mais próxima acima dela, sem giro nem escala próprios
// (o giro e a escala vão para dentro da forma): assim o resto do jogo trata igual às do código.
export function montarModeloDoArquivo(cena, opcoes = {}) {
  cena.updateMatrixWorld(true);
  const juntas = {};
  const grupos = new Set(); // juntas e grupos do código (ex.: o anel que cai do focinho)
  const pecas = [];
  const sobras = [];
  cena.traverse((objeto) => {
    const nome = limparNome(objeto.userData.name || objeto.name);
    if (objeto.isMesh) pecas.push(objeto);
    else if (objeto.isCamera || objeto.isLight) sobras.push(objeto);
    else if (nome.startsWith(PREFIXO_DA_JUNTA)) {
      juntas[nome.slice(PREFIXO_DA_JUNTA.length)] = objeto;
      grupos.add(objeto);
    } else if (nome.startsWith('grupo_')) grupos.add(objeto);
  });
  for (const sobra of sobras) sobra.removeFromParent();

  const materiais = {};
  const matrizDaJunta = new THREE.Matrix4();
  for (const pecaDoArquivo of pecas) {
    // Junta (ou grupo) mais perto acima; sem nenhuma, a raiz do arquivo
    let dono = pecaDoArquivo.parent;
    while (dono && dono !== cena && !grupos.has(dono)) dono = dono.parent;
    if (!dono) dono = cena;
    matrizDaJunta.copy(dono.matrixWorld).invert().multiply(pecaDoArquivo.matrixWorld);
    const geometria = (pecaDoArquivo.geometry.index ? pecaDoArquivo.geometry.toNonIndexed() : pecaDoArquivo.geometry.clone());
    for (const nomeDoAtributo of Object.keys(geometria.attributes)) {
      if (nomeDoAtributo !== 'position' && nomeDoAtributo !== 'normal') geometria.deleteAttribute(nomeDoAtributo);
    }
    geometria.applyMatrix4(matrizDaJunta);
    if (!geometria.attributes.normal) geometria.computeVertexNormals();

    const nomeDaPeca = limparNome(pecaDoArquivo.userData.name || pecaDoArquivo.name || pecaDoArquivo.parent?.userData.name);
    const ehFolha = nomeDaPeca.startsWith(PREFIXO_DA_FOLHA) || limparNome(pecaDoArquivo.parent?.userData.name).startsWith(PREFIXO_DA_FOLHA);
    geometria.userData.ehFolha = ehFolha;

    // Material toon pela cor do arquivo (o nome do material diz para que serve: 'olhos', 'crina'...)
    const materialDoArquivo = pecaDoArquivo.material;
    const nomeDoMaterial = limparNome(materialDoArquivo.name);
    const brilho = materialDoArquivo.emissive ? materialDoArquivo.emissive.getHex() : 0x000000;
    const material = obterMaterial(materialDoArquivo.color.getHex(), opcoes, { brilho });
    if (nomeDoMaterial) materiais[nomeDoMaterial] = material;

    const peca = new THREE.Mesh(geometria, material);
    peca.name = nomeDaPeca;
    dono.add(peca);
    // Contorno preto (casco invertido; nas folhas, uma cópia maior atrás)
    const dadosExtras = { ...pecaDoArquivo.parent?.userData, ...pecaDoArquivo.userData };
    if (!opcoes.materialUnico) {
      const contorno = ehFolha
        ? new THREE.Mesh(criarContornoDaFolha(geometria, dadosExtras.aumentoDoContorno ?? AUMENTO_PADRAO_DA_FOLHA, dadosExtras.deslocamentoParaTras), obterMaterialDoContornoDaFolha(opcoes))
        : new THREE.Mesh(criarGeometriaDoContorno(geometria, dadosExtras.espessuraDoContorno ?? CONTORNO_DO_CORPO), obterMaterialDoContorno(opcoes));
      contorno.userData.ehContorno = true;
      dono.add(contorno);
    }
    pecaDoArquivo.removeFromParent();
  }
  // Grupos que sobraram vazios (o Blender embrulha peças de várias cores num grupo): fora
  const vazios = [];
  cena.traverse((objeto) => { if (objeto !== cena && !grupos.has(objeto) && !objeto.isMesh && objeto.children.length === 0) vazios.push(objeto); });
  for (const vazio of vazios) vazio.removeFromParent();

  return { raiz: cena, juntas, materiais };
}
