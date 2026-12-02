// O Pai (GDD 7): cientista maluco, baixinho e barrigudo, amável e caridoso.
// Modelo seguindo o MODELAGEM.md, com as mesmas ferramentas do personagem (personagem.js):
// vértices à mão, contorno grosso, toon de 2 tons, rosto desenhado.
// Corpo de barril com jaleco remendado, pernas curtas, braços compridos com luvas de borracha,
// óculos de lentes enormes, bigodão e cabelo branco espetado dos lados (careca no topo).
import * as THREE from 'three';
import {
  obterGeometria, obterMaterial, obterMaterialDeDesenho, obterMaterialDoContornoDaFolha,
  adicionarPecaComContorno, criarJunta, criarPeca, criarGeometriaDaCabeca, calcularPontoNaCabeca,
  colocarNoRosto, criarDesenho,
  CONTORNO_DA_CABECA, CONTORNO_DO_CORPO, CONTORNO_DAS_MAOS_E_BOTAS, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import {
  anelRedondo, anelChanfrado, criarPecaPorAneis, criarPecaPorAneis3D, criarFolha,
  criarMecha, criarConstrutorDeMechas, criarGeometriaDoContornoDaFolha,
} from './geometriaFacetada.js';
import { obterTexturaDoOlho, obterTexturaDaBoca, obterTexturaDaBocaFalando, obterTexturaDoRemendo } from './texturasDoRosto.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

const COR_DA_PELE = 0xf0c8a0;
const COR_DO_JALECO = 0xeae4d4;
const COR_DA_CAMISA = 0x7fa8d0;
const COR_DA_GRAVATA = 0xc2304a;
const COR_DA_CALCA = 0x3a3048;
const COR_DOS_SAPATOS = 0x2a1a14;
const COR_DAS_LUVAS = 0xe8c040; // luvas de borracha amarelas
const COR_DO_CABELO = 0xf2f0ea; // branco
const COR_DAS_LENTES = 0xbfeaff;
const COR_DA_ARMACAO = 0x14101a;

const ALTURA_DO_QUADRIL = 0.3; // pernas bem curtas
const ESCALA_DA_CABECA = 0.85;
const VELOCIDADE_DE_VIRAR = 4;

// Cabeça larga, de 6 lados, com a face reta na frente
const FORMATO_DA_CABECA = {
  id: 'pai', lados: 6, escalaX: 1.1,
  perfil: [[0, -0.36], [0.33, -0.28], [0.42, -0.02], [0.4, 0.2], [0.24, 0.36], [0, 0.39]],
};

// ---------- Peças ----------

// Barriga de barril (jaleco): estreita na cintura, estufada na frente, ombros caindo
const criarBarriga = () => criarPecaPorAneis([
  { y: -0.05, pontos: anelRedondo(6, 0.27, 0.23) },
  { y: 0.2, pontos: anelRedondo(6, 0.37, 0.33).map(([x, z]) => [x, z + 0.04]) },
  { y: 0.4, pontos: anelRedondo(6, 0.33, 0.27).map(([x, z]) => [x, z + 0.02]) },
  { y: 0.52, pontos: anelRedondo(6, 0.2, 0.17) },
], { fecharEmbaixo: false });

// Aba do jaleco abrindo embaixo da barriga
const criarAbaDoJaleco = () => criarPecaPorAneis([
  { y: -0.24, pontos: anelRedondo(6, 0.32, 0.28) },
  { y: -0.02, pontos: anelRedondo(6, 0.27, 0.23) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Faixa da camisa na frente da barriga, seguindo a face da frente (a 30° de cada canto do hexágono)
const criarFaixaDaCamisa = () => {
  const frente = (raioZ, deslocamentoZ) => raioZ * Math.cos(Math.PI / 6) + deslocamentoZ + 0.006;
  const faixa = (largura, y, z) => [[largura, y, z], [-largura, y, z]];
  return criarPecaPorAneis3D([
    { pontos: faixa(0.07, 0.0, frente(0.25, 0.01)) },
    { pontos: faixa(0.09, 0.2, frente(0.33, 0.04)) },
    { pontos: faixa(0.08, 0.4, frente(0.27, 0.02)) },
    { pontos: faixa(0.06, 0.5, frente(0.19, 0.0)) },
  ], { fecharEmbaixo: false, fecharEmCima: false });
};

// Gravata: folha comprida em losango
const PONTOS_DA_GRAVATA = [[0, 0.5, 0.2], [0.05, 0.42, 0.25], [0.035, 0.16, 0.335], [0, 0.1, 0.33], [-0.035, 0.16, 0.335], [-0.05, 0.42, 0.25]];

const criarMembroQuadrado = (comprimento, raioDeCima, raioDeBaixo) => criarPecaPorAneis([
  { y: -comprimento, pontos: anelRedondo(4, raioDeBaixo, raioDeBaixo) },
  { y: 0.01, pontos: anelRedondo(4, raioDeCima, raioDeCima) },
], { fecharEmbaixo: false, fecharEmCima: false });

// Sapato redondo e grande
const criarSapato = () => criarPecaPorAneis([
  { y: -0.08, pontos: anelRedondo(6, 0.11, 0.17).map(([x, z]) => [x, z + 0.05]) },
  { y: 0.02, pontos: anelRedondo(6, 0.08, 0.09) },
]);

// Luva de borracha grande (mão quadrada com punho largo)
const criarLuva = () => criarPecaPorAneis([
  { y: -0.2, pontos: anelChanfrado(0.07, 0.05, 0.02) },
  { y: -0.09, pontos: anelChanfrado(0.1, 0.07, 0.025) },
  { y: 0.02, pontos: anelChanfrado(0.11, 0.1, 0.03) },
], { fecharEmCima: false });

// Moldura dos óculos: anel plano (hexágono de fora menos hexágono de dentro)
const criarArmacao = (raio) => {
  const anel = (raioDoAnel) => anelRedondo(6, raioDoAnel, raioDoAnel, false).map(([x, y]) => [x, y, 0]);
  return criarPecaPorAneis3D([{ pontos: anel(raio) }, { pontos: anel(raio + 0.028) }], { fecharEmbaixo: false, fecharEmCima: false });
};
const criarLente = (raio) => criarFolha(anelRedondo(6, raio, raio, false).map(([x, y]) => [x, y, 0]));

// Metade direita do bigodão (a esquerda é espelhada): duas pontas caindo para fora
const PONTOS_DO_BIGODE = [[0, 0.02, 0], [0.09, 0.03, 0], [0.18, -0.02, 0], [0.24, -0.1, 0], [0.15, -0.07, 0], [0.07, -0.06, 0], [0, -0.04, 0]];
// Sobrancelha branca e cheia
const PONTOS_DA_SOBRANCELHA = [[-0.09, -0.01, 0], [0.0, 0.04, 0], [0.1, 0.03, 0], [0.13, -0.02, 0], [0.02, -0.0, 0]];

function adicionarFolhaComContorno(pai, nome, pontos, material, opcoes, aumentoDoContorno = 1.22) {
  pai.add(criarPeca(obterGeometria(nome, () => criarFolha(pontos)), material));
  const contorno = criarPeca(
    obterGeometria('contorno-' + nome, () => criarGeometriaDoContornoDaFolha(pontos, aumentoDoContorno, [0, 0, -0.006])),
    obterMaterialDoContornoDaFolha(opcoes)
  );
  contorno.userData.ehContorno = true;
  pai.add(contorno);
}

// Cabelo branco espetado só dos lados e atrás (careca no topo, como cientista maluco)
function criarGeometriasDoCabelo() {
  const construtor = criarConstrutorDeMechas();
  const construtorDoContorno = criarConstrutorDeMechas();
  const base = new THREE.Vector3();
  const paraFora = new THREE.Vector3();
  const direcao = new THREE.Vector3();
  const centro = new THREE.Vector3(0, 0, 0);
  for (const [altura, angulos, comprimento] of [
    [0.22, [62, 95, 130, 165, 195, 230, 265, 298], 0.24],
    [0.06, [80, 115, 150, 180, 210, 245, 280], 0.2],
  ]) {
    for (const anguloEmGraus of angulos) {
      const angulo = (anguloEmGraus * Math.PI) / 180;
      calcularPontoNaCabeca(FORMATO_DA_CABECA, altura, angulo, 1.05, base);
      paraFora.copy(base).sub(centro).normalize();
      direcao.copy(paraFora).add(new THREE.Vector3(0, 0.25, 0)).normalize(); // espetado para fora e um pouco para cima
      criarMecha(construtor, base, direcao, paraFora, comprimento, 0.13, -0.15, construtorDoContorno);
    }
  }
  return [construtor.criarGeometria(), construtorDoContorno.criarGeometria()];
}

// Lente de vidro: azulada e transparente, para os olhos aparecerem atrás
const materiaisDasLentes = new Map();
function obterMaterialDaLente(opcoes) {
  const chave = Boolean(opcoes.usarCurvatura);
  if (!materiaisDasLentes.has(chave)) {
    const material = new THREE.MeshBasicMaterial({
      color: COR_DAS_LENTES, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide,
    });
    materiaisDasLentes.set(chave, opcoes.usarCurvatura ? aplicarCurvaturaDoMundo(material) : material);
  }
  return materiaisDasLentes.get(chave);
}

// ---------- Montagem ----------

export function criarPai(opcoes = {}) {
  const modelo = new THREE.Group();
  const pele = obterMaterial(COR_DA_PELE, opcoes);
  const jaleco = obterMaterial(COR_DO_JALECO, opcoes);

  const quadril = criarJunta(0, ALTURA_DO_QUADRIL, 0);
  modelo.add(quadril);

  // Pernas curtinhas
  for (const lado of [-1, 1]) {
    const perna = criarJunta(lado * 0.13, 0.02, 0);
    adicionarPecaComContorno(perna, 'pai-perna', () => criarMembroQuadrado(0.22, 0.095, 0.085), obterMaterial(COR_DA_CALCA, opcoes), opcoes, CONTORNO_DO_CORPO);
    const pe = criarJunta(0, -0.22, 0);
    adicionarPecaComContorno(pe, 'pai-sapato', criarSapato, obterMaterial(COR_DOS_SAPATOS, opcoes), opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
    perna.add(pe);
    quadril.add(perna);
  }

  // Tronco: barriga de jaleco, aba, camisa, gravata e remendos
  const tronco = criarJunta(0, 0, 0);
  quadril.add(tronco);
  adicionarPecaComContorno(tronco, 'pai-barriga', criarBarriga, jaleco, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(tronco, 'pai-aba', criarAbaDoJaleco, jaleco, opcoes, CONTORNO_DO_CORPO);
  tronco.add(criarPeca(obterGeometria('pai-camisa', criarFaixaDaCamisa), obterMaterial(COR_DA_CAMISA, opcoes)));
  adicionarFolhaComContorno(tronco, 'pai-gravata', PONTOS_DA_GRAVATA, obterMaterial(COR_DA_GRAVATA, opcoes), opcoes, 1.12);
  if (!opcoes.materialUnico) {
    const remendo = criarDesenho(obterTexturaDoRemendo('#d8b070'), opcoes, 0.13, 0.13);
    remendo.position.set(0.22, 0.12, 0.29);
    remendo.rotation.y = 0.55;
    tronco.add(remendo);
  }

  // Cabeça grande, sem pescoço (encaixada direto nos ombros)
  const cabeca = criarJunta(0, 0.78, 0);
  cabeca.scale.setScalar(ESCALA_DA_CABECA);
  tronco.add(cabeca);
  const rosto = montarCabecaDoPai(cabeca, pele, opcoes);

  // Braços compridos (mangas do jaleco) com luvas amarelas
  const ombros = [];
  const cotovelos = [];
  for (const lado of [-1, 1]) {
    const ombro = criarJunta(lado * 0.33, 0.44, 0);
    ombro.rotation.z = lado * 0.4; // braços abertos pela barriga
    adicionarPecaComContorno(ombro, 'pai-braco', () => criarMembroQuadrado(0.26, 0.09, 0.08), jaleco, opcoes, CONTORNO_DO_CORPO);
    const cotovelo = criarJunta(0, -0.26, 0);
    adicionarPecaComContorno(cotovelo, 'pai-antebraco', () => criarMembroQuadrado(0.24, 0.08, 0.095), jaleco, opcoes, CONTORNO_DO_CORPO);
    const mao = criarJunta(0, -0.24, 0);
    adicionarPecaComContorno(mao, 'pai-luva', criarLuva, obterMaterial(COR_DAS_LUVAS, opcoes), opcoes, CONTORNO_DAS_MAOS_E_BOTAS);
    cotovelo.add(mao);
    ombro.add(cotovelo);
    tronco.add(ombro);
    ombros.push(ombro);
    cotovelos.push(cotovelo);
  }

  const partes = { quadril, tronco, cabeca, ombroEsquerdo: ombros[0], ombroDireito: ombros[1], cotoveloEsquerdo: cotovelos[0], cotoveloDireito: cotovelos[1] };

  // ---------- Animação ----------
  let tempo = 0;
  let anguloDesejado = 0;
  let tempoAteTrocarABoca = 0;
  let bocaEstaAberta = false;

  return {
    modelo,
    partes,

    // Vira devagar até esse ângulo (0 = olhando para +z)
    virarPara(angulo) {
      anguloDesejado = angulo;
    },

    // estaFalando: mexe a boca, a cabeça e gesticula com o braço direito
    atualizar(segundosDesdeUltimoQuadro, estaFalando) {
      tempo += segundosDesdeUltimoQuadro;
      const respiracao = Math.sin(tempo * 2);

      // Gira pelo caminho mais curto
      const diferenca = Math.atan2(Math.sin(anguloDesejado - modelo.rotation.y), Math.cos(anguloDesejado - modelo.rotation.y));
      modelo.rotation.y += diferenca * Math.min(1, VELOCIDADE_DE_VIRAR * segundosDesdeUltimoQuadro);

      // Barriga enchendo e esvaziando
      tronco.scale.set(1 + 0.02 * respiracao, 1 + 0.015 * respiracao, 1 + 0.025 * respiracao);
      cabeca.rotation.z = Math.sin(tempo * 0.7) * 0.06;
      cabeca.rotation.x = estaFalando ? Math.sin(tempo * 9) * 0.07 : 0;

      if (estaFalando) {
        // Gesticula com a mão direita e põe a esquerda na barriga
        partes.ombroDireito.rotation.x = -0.7 - 0.35 * Math.sin(tempo * 5);
        partes.cotoveloDireito.rotation.x = -0.9 - 0.2 * Math.sin(tempo * 5 + 1);
        partes.ombroEsquerdo.rotation.x = -0.35;
        partes.cotoveloEsquerdo.rotation.x = -1.3;
        // Boca abrindo e fechando
        tempoAteTrocarABoca -= segundosDesdeUltimoQuadro;
        if (tempoAteTrocarABoca <= 0) {
          bocaEstaAberta = !bocaEstaAberta;
          tempoAteTrocarABoca = bocaEstaAberta ? 0.11 : 0.09;
          mostrarBocaDoPai(rosto, bocaEstaAberta, opcoes);
        }
      } else {
        partes.ombroDireito.rotation.x = 0.05 * respiracao;
        partes.ombroEsquerdo.rotation.x = 0.05 * respiracao;
        partes.cotoveloDireito.rotation.x = -0.25;
        partes.cotoveloEsquerdo.rotation.x = -0.25;
        if (bocaEstaAberta) {
          bocaEstaAberta = false;
          mostrarBocaDoPai(rosto, false, opcoes);
        }
      }
    },
  };
}

// Boca do Pai: sorriso fechado, ou a boca de falar (oval e mais baixa, para aparecer
// inteira embaixo do bigode)
function mostrarBocaDoPai(rosto, estaAberta, opcoes) {
  const boca = rosto.boca;
  if (estaAberta) {
    boca.material = obterMaterialDeDesenho(obterTexturaDaBocaFalando(), opcoes);
    boca.scale.set(0.17, 0.17, 1);
    boca.position.y = boca.userData.alturaNormal - 0.035;
  } else {
    boca.material = obterMaterialDeDesenho(obterTexturaDaBoca('sorriso'), opcoes);
    boca.scale.set(boca.userData.largura, boca.userData.largura * 0.5, 1);
    boca.position.y = boca.userData.alturaNormal;
  }
}

function montarCabecaDoPai(cabeca, pele, opcoes) {
  const formato = FORMATO_DA_CABECA;
  const forma = new THREE.Group();
  forma.scale.x = formato.escalaX;
  cabeca.add(forma);
  adicionarPecaComContorno(forma, 'pai-cabeca', () => criarGeometriaDaCabeca(formato), pele, opcoes, CONTORNO_DA_CABECA);

  // Nariz de batata, grande
  const nariz = new THREE.Group();
  adicionarPecaComContorno(nariz, 'pai-nariz', () => {
    const geometria = criarPecaPorAneis([
      { y: 0, pontos: anelRedondo(6, 0.06, 0.05) },
      { y: 0.06, pontos: anelRedondo(6, 0.085, 0.07) },
      { y: 0.11, pontos: anelRedondo(6, 0.05, 0.04) },
    ]);
    geometria.rotateX(Math.PI / 2);
    return geometria;
  }, pele, opcoes, CONTORNO_DOS_DETALHES);
  forma.add(colocarNoRosto(nariz, formato, 0, -0.07, 0));

  // Olhos arregalados atrás de óculos de lentes enormes
  const olhos = [];
  const rosto = { opcoes, olhos, tipoDosOlhos: 'esbugalhados', tipoDaBoca: 'sorriso' };
  for (const lado of [-1, 1]) {
    const olho = criarDesenho(obterTexturaDoOlho('esbugalhados'), opcoes, 0.17, 0.17, lado < 0);
    forma.add(colocarNoRosto(olho, formato, lado * 0.14, 0.06));
    olhos.push(olho);

    const oculos = new THREE.Group();
    oculos.add(criarPeca(obterGeometria('pai-armacao', () => criarArmacao(0.13)), obterMaterial(COR_DA_ARMACAO, opcoes)));
    oculos.add(criarPeca(obterGeometria('pai-lente', () => criarLente(0.13)), obterMaterialDaLente(opcoes)));
    forma.add(colocarNoRosto(oculos, formato, lado * 0.14, 0.06, 0.05));

    // Sobrancelha branca e cheia, por cima da armação
    const sobrancelha = new THREE.Group();
    sobrancelha.scale.x = lado;
    adicionarFolhaComContorno(sobrancelha, 'pai-sobrancelha', PONTOS_DA_SOBRANCELHA, obterMaterial(COR_DO_CABELO, opcoes), opcoes);
    forma.add(colocarNoRosto(sobrancelha, formato, lado * 0.14, 0.23, 0.06));

    // Bigodão
    const bigode = new THREE.Group();
    bigode.scale.x = lado;
    adicionarFolhaComContorno(bigode, 'pai-bigode', PONTOS_DO_BIGODE, obterMaterial(COR_DO_CABELO, opcoes), opcoes);
    forma.add(colocarNoRosto(bigode, formato, 0, -0.13, 0.05));
  }
  // Ponte dos óculos
  const ponte = criarPeca(obterGeometria('pai-ponte', () => criarFolha([[-0.03, -0.012, 0], [0.03, -0.012, 0], [0.03, 0.012, 0], [-0.03, 0.012, 0]])), obterMaterial(COR_DA_ARMACAO, opcoes));
  forma.add(colocarNoRosto(ponte, formato, 0, 0.07, 0.05));

  // Boca embaixo do bigode (abre e fecha quando ele fala)
  const boca = criarDesenho(obterTexturaDaBoca('sorriso'), opcoes, 0.2, 0.1);
  forma.add(colocarNoRosto(boca, formato, 0, -0.22));
  boca.userData.largura = 0.2;
  boca.userData.alturaNormal = boca.position.y;
  rosto.boca = boca;

  // Cabelo branco espetado dos lados e atrás
  const [geometriaDoCabelo, geometriaDoContorno] = obterGeometria('pai-cabelo', criarGeometriasDoCabelo);
  forma.add(new THREE.Mesh(geometriaDoCabelo, obterMaterial(COR_DO_CABELO, opcoes, { degrade: true })));
  const contorno = new THREE.Mesh(geometriaDoContorno, obterMaterialDoContornoDaFolha(opcoes));
  contorno.userData.ehContorno = true;
  forma.add(contorno);

  return rosto;
}
