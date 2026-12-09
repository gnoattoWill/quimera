// Decoração da Caatinga (versão 0.20.0, GDD 13.1.4): moinhos de vento enferrujados e ruínas
// de pedra. Os dois vêm de pontos do mapa ('moinho' e 'ruina', editáveis no editor de mapa).
// - Moinho: torre de 4 pés de ferro com uma roda de 12 pás de lata no alto, que gira devagar
//   com o vento (cada moinho no seu ritmo) e um leme atrás. Dá para escalar: o quadradinho
//   dele é uma coluna sólida até o alto da torre (como as árvores, terreno.js).
// - Ruína: pedaço de parede de pedra quebrado em cima. Também é uma coluna sólida de 1 x 1 m
//   (várias ruínas lado a lado formam paredes e casinhas caídas, de onde dá para pular).
// Não quebram (são pesadas demais). Estilo do MODELAGEM.md: toon de 2 tons e contorno preto.
// Desempenho: cada peça é uma InstancedMesh (a mesma peça desenhada várias vezes num pedido só):
// torres, rodas, ruínas e os contornos delas. A roda é a única coisa que mexe a cada quadro.
import * as THREE from 'three';
import { criarPecaPorAneis, criarPecaPorAneis3D, criarTuboPorCaminho, anelRedondo, juntarGeometrias, criarGeometriaDoContorno } from './geometriaFacetada.js';
import { obterMaterial, obterMaterialDoContorno } from './personagem.js';
import { colocarSolidoExtra, tirarSolidoExtra, acharCentroDoQuadradinho } from './terreno.js';
import { pintarGeometria, criarPecaInstanciada } from './arvores.js';

const ALTURA_DA_TORRE = 5.2; // topo da plataforma (onde se fica em pé)
const ALTURA_DO_EIXO = 5.9; // centro da roda
const RAIO_DA_RODA = 1.5;
const QUANTIDADE_DE_PAS = 12;
const VELOCIDADE_DA_RODA = [0.6, 1.4]; // radianos por segundo (mínima e máxima)
const ALTURA_DA_RUINA = 1.7; // topo da coluna sólida (a parede é quebrada em volta disso)
const ESPESSURA_DO_CONTORNO = 0.04;
const OPCOES_DO_MATERIAL = { usarCurvatura: true };

const COR_DO_FERRO = new THREE.Color(0x6a4a3a); // ferro enferrujado
const COR_DA_FERRUGEM = new THREE.Color(0xb0643a);
const COR_DA_LATA = new THREE.Color(0xc8b090);
const COR_DA_MADEIRA = new THREE.Color(0x8a6a48);
const COR_DA_PEDRA = new THREE.Color(0xc8b098);
const COR_DA_PEDRA_ESCURA = new THREE.Color(0x8a7058);

// Sorteio pela posição: o mesmo lugar sai sempre igual
const sortearPeloLugar = (x, z, semente = 0) => Math.abs(Math.sin(x * 12.9898 + z * 78.233 + semente * 31.7) * 43758.5453) % 1;

// ---------- Moinho ----------

function montarGeometriaDaTorre() {
  const pecas = [];
  const colocar = (geometria, cor, luz = 1) => pecas.push({ geometria: pintarGeometria(geometria, cor, luz) });
  const BASE = 0.42; // os pés abrem até a beira do quadradinho
  const TOPO = 0.16;
  // 4 pés inclinados
  for (const [ladoX, ladoZ] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    colocar(criarTuboPorCaminho([[ladoX * BASE, -0.1, ladoZ * BASE, 0.05], [ladoX * TOPO, ALTURA_DA_TORRE, ladoZ * TOPO, 0.035]], { lados: 4, luzDeBaixo: 0.7 }), COR_DO_FERRO);
  }
  // 3 cintas horizontais (quadrados de barras finas)
  for (const altura of [1.4, 2.9, 4.3]) {
    const meio = BASE + (TOPO - BASE) * (altura / ALTURA_DA_TORRE);
    const cantos = [[-meio, -meio], [meio, -meio], [meio, meio], [-meio, meio]];
    for (let i = 0; i < 4; i++) {
      const [x1, z1] = cantos[i];
      const [x2, z2] = cantos[(i + 1) % 4];
      colocar(criarTuboPorCaminho([[x1, altura, z1, 0.025], [x2, altura, z2, 0.025]], { lados: 4, lado: [0, 1, 0] }), COR_DA_FERRUGEM);
    }
  }
  // Plataforma de madeira no alto e a caixa do eixo
  colocar(criarPecaPorAneis([
    { y: ALTURA_DA_TORRE - 0.12, pontos: anelRedondo(4, 0.45, 0.45) },
    { y: ALTURA_DA_TORRE, pontos: anelRedondo(4, 0.45, 0.45) },
  ]), COR_DA_MADEIRA);
  colocar(criarTuboPorCaminho([[0, ALTURA_DO_EIXO, -0.45, 0.14], [0, ALTURA_DO_EIXO, 0.3, 0.12]], { lados: 6, lado: [1, 0, 0] }), COR_DO_FERRO, 1.1);
  colocar(criarTuboPorCaminho([[0, ALTURA_DA_TORRE, -0.1, 0.06], [0, ALTURA_DO_EIXO - 0.1, -0.1, 0.06]], { lados: 4 }), COR_DO_FERRO);
  // Leme atrás: uma haste e uma placa de lata
  colocar(criarTuboPorCaminho([[0, ALTURA_DO_EIXO, -0.4, 0.03], [0, ALTURA_DO_EIXO + 0.1, -1.3, 0.025]], { lados: 4, lado: [1, 0, 0] }), COR_DO_FERRO);
  colocar(criarPecaPorAneis3D([
    { pontos: [[-0.02, ALTURA_DO_EIXO - 0.1, -1.0], [-0.02, ALTURA_DO_EIXO + 0.45, -1.15], [-0.02, ALTURA_DO_EIXO + 0.3, -1.6], [-0.02, ALTURA_DO_EIXO - 0.15, -1.5]], luz: 0.9 },
    { pontos: [[0.02, ALTURA_DO_EIXO - 0.1, -1.0], [0.02, ALTURA_DO_EIXO + 0.45, -1.15], [0.02, ALTURA_DO_EIXO + 0.3, -1.6], [0.02, ALTURA_DO_EIXO - 0.15, -1.5]], luz: 1 },
  ]), COR_DA_LATA);
  return juntarGeometrias(pecas);
}

// Roda: 12 pás de lata em volta de um cubo, no plano x-y (gira em volta de z)
function montarGeometriaDaRoda() {
  const pecas = [];
  pecas.push({ geometria: pintarGeometria(criarTuboPorCaminho([[0, 0, -0.08, 0.16], [0, 0, 0.12, 0.12]], { lados: 6, lado: [1, 0, 0], pontaRedonda: true }), COR_DA_FERRUGEM) });
  for (let i = 0; i < QUANTIDADE_DE_PAS; i++) {
    const angulo = (i / QUANTIDADE_DE_PAS) * Math.PI * 2;
    const direcaoX = Math.sin(angulo);
    const direcaoY = Math.cos(angulo);
    // Raio de ferro
    pecas.push({ geometria: pintarGeometria(criarTuboPorCaminho([[0, 0, 0.05, 0.02], [direcaoX * RAIO_DA_RODA, direcaoY * RAIO_DA_RODA, 0.05, 0.02]], { lados: 4, lado: [0, 0, 1] }), COR_DO_FERRO) });
    // Pá: placa estreita perto da ponta, um pouco torcida (pega o vento)
    const ladoX = Math.cos(angulo);
    const ladoY = -Math.sin(angulo);
    const ponto = (distancia, largura, frente) => [
      direcaoX * distancia + ladoX * largura, direcaoY * distancia + ladoY * largura, 0.05 + frente,
    ];
    const anelDaPa = (frente) => ({
      luz: frente > 0 ? 1 : 0.85,
      pontos: [ponto(0.55, -0.1, frente - 0.05), ponto(RAIO_DA_RODA, -0.16, frente - 0.07), ponto(RAIO_DA_RODA, 0.16, frente + 0.07), ponto(0.55, 0.1, frente + 0.05)],
    });
    pecas.push({ geometria: pintarGeometria(criarPecaPorAneis3D([anelDaPa(-0.012), anelDaPa(0.012)]), i % 3 === 0 ? COR_DA_FERRUGEM : COR_DA_LATA) });
  }
  return juntarGeometrias(pecas);
}

// ---------- Ruína ----------

// Bloco de parede de pedra (quase o quadradinho inteiro), com o topo quebrado em degraus
function montarGeometriaDaRuina() {
  const pecas = [];
  const LADO = 0.48;
  // Topo quebrado: cada canto e meio de lado numa altura
  const alturasDoTopo = [1.95, 1.5, 1.75, 1.35, 1.6, 1.9, 1.45, 2.05];
  const pontosDoAnel = (altura, encolher = 0) => {
    const canto = LADO - encolher;
    const contorno = [[-canto, -canto], [0, -canto], [canto, -canto], [canto, 0], [canto, canto], [0, canto], [-canto, canto], [-canto, 0]];
    return contorno.map(([x, z], indice) => [x, typeof altura === 'number' ? altura : altura[indice], z]);
  };
  pecas.push({ geometria: pintarGeometria(criarPecaPorAneis3D([
    { pontos: pontosDoAnel(-0.15), luz: 0.7 },
    { pontos: pontosDoAnel(0.7), luz: 0.85 },
    { pontos: pontosDoAnel(0.72, 0.02), luz: 0.7 }, // junta escura entre as fiadas de pedra
    { pontos: pontosDoAnel(alturasDoTopo.map((altura) => altura - 0.05), 0.02), luz: 1 },
    { pontos: pontosDoAnel(alturasDoTopo, 0.08), luz: 1.1 },
  ], { fecharEmbaixo: false }), COR_DA_PEDRA) });
  // Pedra caída no pé da parede
  pecas.push({
    geometria: pintarGeometria(criarPecaPorAneis([
      { y: 0, pontos: anelRedondo(5, 0.2, 0.16) },
      { y: 0.22, pontos: anelRedondo(5, 0.15, 0.12) },
    ], { fecharEmbaixo: false }), COR_DA_PEDRA_ESCURA),
    matriz: new THREE.Matrix4().makeRotationY(0.6).setPosition(LADO + 0.12, -0.02, 0.2),
  });
  return juntarGeometrias(pecas);
}

// Geometrias montadas uma vez só (reaproveitadas por todos os mapas)
let pecasProntas = null;
function prepararPecas() {
  if (pecasProntas) return pecasProntas;
  const comContorno = (geometria) => ({ geometria, contorno: criarGeometriaDoContorno(geometria, ESPESSURA_DO_CONTORNO) });
  pecasProntas = {
    torre: comContorno(montarGeometriaDaTorre()),
    roda: comContorno(montarGeometriaDaRoda()),
    ruina: comContorno(montarGeometriaDaRuina()),
    material: obterMaterial(0xffffff, OPCOES_DO_MATERIAL, { degrade: true }),
    materialDoContorno: obterMaterialDoContorno(OPCOES_DO_MATERIAL),
  };
  return pecasProntas;
}

// Vetores e matrizes reaproveitados (nada é criado a cada quadro)
const matriz = new THREE.Matrix4();
const posicao = new THREE.Vector3();
const giro = new THREE.Quaternion();
const giroDaRoda = new THREE.Quaternion();
const tamanho = new THREE.Vector3(1, 1, 1);
const PARA_CIMA = new THREE.Vector3(0, 1, 0);
const PARA_A_FRENTE = new THREE.Vector3(0, 0, 1);

// moinhos / ruinas: [[x, z, y], ...] (pé de cada um). Devolve { atualizar(segundos), reiniciar() }
// ou null se não houver nenhum.
export function criarDecoracaoDaCaatinga(cena, grade, moinhos, ruinas) {
  if (moinhos.length === 0 && ruinas.length === 0) return null;
  const pecas = prepararPecas();
  const criarGrupo = (peca, quantidade) => {
    const grupo = criarPecaInstanciada(peca.geometria, peca.contorno, pecas.material, pecas.materialDoContorno, Math.max(1, quantidade));
    grupo.malha.count = quantidade;
    grupo.contorno.count = quantidade;
    cena.add(grupo.malha, grupo.contorno);
    return grupo;
  };
  const torres = criarGrupo(pecas.torre, moinhos.length);
  const rodas = criarGrupo(pecas.roda, moinhos.length);
  const blocosDeRuina = criarGrupo(pecas.ruina, ruinas.length);

  // Cada um fica no meio do quadradinho (a coluna sólida ocupa ele inteiro)
  const prepararLugar = ([xDoPonto, zDoPonto, y], indice) => {
    const [x, z] = acharCentroDoQuadradinho(grade, xDoPonto, zDoPonto);
    return { x, z, y, indice, sorteio: sortearPeloLugar(x, z), indiceDoSolido: -1 };
  };
  const listaDeMoinhos = moinhos.map(prepararLugar);
  const listaDeRuinas = ruinas.map(prepararLugar);

  for (const moinho of listaDeMoinhos) {
    // A roda olha para um lado "sorteado" (o vento muda de um moinho para o outro)
    moinho.angulo = moinho.sorteio * Math.PI * 2;
    moinho.velocidade = VELOCIDADE_DA_RODA[0] + (VELOCIDADE_DA_RODA[1] - VELOCIDADE_DA_RODA[0]) * sortearPeloLugar(moinho.x, moinho.z, 1);
    moinho.giroDaRoda = moinho.sorteio * 10;
    giro.setFromAxisAngle(PARA_CIMA, moinho.angulo);
    torres.malha.setMatrixAt(moinho.indice, matriz.compose(posicao.set(moinho.x, moinho.y, moinho.z), giro, tamanho));
  }
  for (const ruina of listaDeRuinas) {
    // Giro de 90 em 90 graus (a parede fica alinhada com a grade) e altura um pouco diferente
    giro.setFromAxisAngle(PARA_CIMA, Math.floor(ruina.sorteio * 4) * (Math.PI / 2));
    tamanho.set(1, 0.85 + 0.3 * sortearPeloLugar(ruina.x, ruina.z, 2), 1);
    ruina.altura = ALTURA_DA_RUINA * tamanho.y;
    blocosDeRuina.malha.setMatrixAt(ruina.indice, matriz.compose(posicao.set(ruina.x, ruina.y, ruina.z), giro, tamanho));
  }
  tamanho.set(1, 1, 1);
  torres.malha.instanceMatrix.needsUpdate = true;
  blocosDeRuina.malha.instanceMatrix.needsUpdate = true;

  // Roda de cada moinho: no alto, na frente da torre, girando em volta do eixo
  function colocarRoda(moinho) {
    giro.setFromAxisAngle(PARA_CIMA, moinho.angulo);
    giroDaRoda.setFromAxisAngle(PARA_A_FRENTE, moinho.giroDaRoda);
    giro.multiply(giroDaRoda);
    posicao.set(0, ALTURA_DO_EIXO, 0.38).applyAxisAngle(PARA_CIMA, moinho.angulo);
    posicao.x += moinho.x;
    posicao.y += moinho.y;
    posicao.z += moinho.z;
    rodas.malha.setMatrixAt(moinho.indice, matriz.compose(posicao, giro, tamanho));
  }

  function atualizar(segundos) {
    if (listaDeMoinhos.length === 0) return;
    for (const moinho of listaDeMoinhos) {
      moinho.giroDaRoda += moinho.velocidade * segundos;
      colocarRoda(moinho);
    }
    rodas.malha.instanceMatrix.needsUpdate = true;
  }

  // Colunas sólidas (escalar e ficar em cima). Refeitas ao entrar de novo no mapa.
  function reiniciar() {
    for (const lugar of [...listaDeMoinhos, ...listaDeRuinas]) {
      if (lugar.indiceDoSolido >= 0) tirarSolidoExtra(grade, lugar.indiceDoSolido);
      const altura = lugar.altura ?? ALTURA_DA_TORRE;
      lugar.indiceDoSolido = colocarSolidoExtra(grade, lugar.x, lugar.z, lugar.y, lugar.y + altura);
    }
    atualizar(0);
  }
  reiniciar();
  return { atualizar, reiniciar };
}
