// A cara nova da Moreia (versão 1.2.7) e as poses dela. A luta fica em ../moreia.js.
// 1. posarMoreia calcula o CAMINHO do corpo (26 pontos, da nuca para trás) e o lugar da cabeça: é por ele que o golpe se guia;
// 2. a careta (reacoesDosChefes.js) vira a cabeça quando ela apanha;
// 3. vestirMoreia põe as juntas base, meio, pescoco e cabeca em cima do caminho. No bote, os pedaços entre elas se esticam.
// O chão quebrado do modelo é o desenho dos buracos da ilha (criarChaoPartido, ilhaDeBlocos.js): não vai com ela.
import * as THREE from 'three';
import { criarModeloPintado, soltarDaPlacaDeVideo } from '../bichoPintado.js';
import { PECAS_DO_CHAO, registrarPedaco } from '../bichosAbissais/todos.js';
import { cor, frente, plano, tubo } from '../bichosAbissais/molde.js';
import { criarChefeAbissal, maior } from './chefeAbissal.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 1.05;
const PESCOCO_ERGUIDO = 0.3; // metros que a cabeça sobe quando está esticada, para o queixo não entrar no chão (a colisão só olha o lugar no chão)
const FOCINHO_ERGUIDO = 0.3; // radianos, no bote de boca aberta
const BOCA_NO_CHAO = 0.7; // esticada, a boca abre só esta parte
const GROSSURA_ESTICADA = 0.86; // no bote o corpo afina
// ========================================

const PONTOS_DO_CAMINHO = 26; // da nuca para trás
const COMPRIMENTO_DO_CORPO = 8; // metros
const FUNDO_DO_BURACO = 3.3; // metros que ela desce para sumir
const ANEIS_DO_RABO = 14;
const COMPRIMENTO_DO_RABO = 4.6;
const JUNTAS_DO_RABO = 9;
const ALTURA_DA_NUCA = 2.4; // no modelo parado, a altura da junta da cabeça
const DO_PESCOCO_A_PONTA = 0.48, INCLINACAO_DO_PESCOCO = 0.34; // no modelo: metros da junta até o fim do corpo, e radianos para a frente
const COMPRIMENTO_NO_SALTO = 4.2; // metros da cabeça ao começo do rabo, esticada como no bote antigo
const CORPO_MAIS_CURTO = 2.2; // metros: menos que isto ele amassaria

registrarPedaco('corpo-da-moreia', 'moreia', { ficam: (nome) => !PECAS_DO_CHAO.has(nome) });
// O rabo, com a mesma pele. Sai do buraco na rabada e aparece atrás do corpo quando ela voa para o mar
registrarPedaco('rabo-da-moreia', 'moreia', {
  papel: 256,
  montar(b) {
    const corpo = b.junta(null, 0, 0, 0);
    const passo = COMPRIMENTO_DO_RABO / (JUNTAS_DO_RABO - 1);
    const elos = Array.from({ length: JUNTAS_DO_RABO }, (_, i) => b.junta(corpo, 0, i * passo, 0));
    b.peca('corpo', [0, 0, 300, 500], {
      f: tubo([[0, 0, 0, 0.44], [0, 1.4, 0, 0.36], [0, 2.8, 0, 0.27], [0, 4, 0, 0.15], [0, COMPRIMENTO_DO_RABO, 0, 0.002]], [0, 0, 1]), colunas: 12, linhas: 20, onde: [{ junta: corpo }],
      puxa({ y }) {
        const lugar = Math.min(JUNTAS_DO_RABO - 1.001, Math.max(0, y / passo)), antes = Math.floor(lugar), fracao = lugar - antes;
        return [[elos[antes], 1 - fracao], [elos[antes + 1], fracao]];
      },
      traco: 2.1, pintar: plano(cor(0xc88a34), [cor(0xe0cc94), frente(0.17)]),
    });
    return { corpo, elos, trocarOlhos() {} };
  },
});

export function criarMoreiaAbissal(opcoes = {}) {
  const chefe = criarChefeAbissal('moreia', TAMANHO, { ...opcoes, receita: 'corpo-da-moreia' });
  const { modelo, partes } = chefe;
  const { corpo, base, meio, pescoco, cabeca: ossoDaCabeca, bicho } = partes;
  // Cada junta segue o caminho sozinha: todas direto no corpo, e não uma dentro da outra
  modelo.updateMatrixWorld(true);
  for (const junta of [meio, pescoco, ossoDaCabeca]) corpo.attach(junta);
  partes.espinha = [base, meio, pescoco].map((junta) => ({ junta, altura: junta.position.y }));
  partes.ossoDaCabeca = ossoDaCabeca;
  partes.cabeca = new THREE.Group(); // só marca o lugar e o giro da cabeça: a luta e a careta mexem nela
  modelo.add(partes.cabeca);
  partes.pontos = new Float32Array(PONTOS_DO_CAMINHO * 3);
  partes.salto = { ativo: false, longe: 0, caminho: 0, corpo: COMPRIMENTO_DO_CORPO, andou: 0, cabecaZ: 0, raboZ: 0, tabela: new Float32Array((AMOSTRAS_DO_SALTO + 1) * 3) };
  partes.cauda = criarRaboDaMoreia(opcoes); // só no voo para o mar e no salto
  bicho.add(partes.cauda.grupo);
  chefe.tirarDaPlaca = () => {
    soltarDaPlacaDeVideo(modelo);
    if (partes.rabo) soltarDaPlacaDeVideo(partes.rabo.grupo); // o da rabada (moreia.js)
  };
  const emPe = { ...POSE_ZERADA_DA_MOREIA, subida: 1 };
  posarMoreia(partes, emPe);
  vestirMoreia(partes, emPe);
  return chefe;
}

// ---------- Pose ----------
// subida: 0 (dentro do buraco) a 1 (para fora); alcance: metros da cabeça até o buraco (bote);
// recuo: puxa a cabeça para trás (aviso do bote); boca: 0 a 1 aberta; tremor; as outras são as da
// base (chefes.js), com transformacao, a cara da 2ª fase: provocacao, riso, furia, tonta (voando para o mar: o corpo inteiro chicoteia); atordoada: queixo no chão e pálpebra caída.
export const POSE_ZERADA_DA_MOREIA = {
  subida: 0, alcance: 0, recuo: 0, boca: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
  atordoada: 0, transformacao: 0,
};

// ---------- O salto de um buraco ao outro (Agulha e linha, versão 1.2.12) ----------
// O corpo passa inteiro por um arco, como a linha atrás da agulha: sai reto de um buraco, faz a curva e entra reto no outro
const AMOSTRAS_DO_SALTO = 24;
const SAIDA_DO_SALTO = -0.3; // metros: a altura da boca do buraco

// longe: metros entre os dois buracos; altura: do alto do arco
export function prepararSalto(salto, longe, altura) {
  let caminho = 0;
  for (let i = 0; i <= AMOSTRAS_DO_SALTO; i++) {
    const fracao = i / AMOSTRAS_DO_SALTO;
    const [z, y] = [longe * fracao, SAIDA_DO_SALTO + 4 * (altura - SAIDA_DO_SALTO) * fracao * (1 - fracao)];
    if (i > 0) caminho += Math.hypot(z - salto.tabela[i * 3 - 3], y - salto.tabela[i * 3 - 2]);
    salto.tabela.set([z, y, caminho], i * 3);
  }
  Object.assign(salto, { ativo: true, longe, caminho, andou: 0 });
  porCabecaNoSalto(salto);
}
const pontoDoSalto = { z: 0, y: 0 };
function acharNoSalto({ tabela, longe, caminho }, onde) {
  if (onde <= 0 || onde >= caminho) {
    pontoDoSalto.z = onde <= 0 ? 0 : longe;
    pontoDoSalto.y = SAIDA_DO_SALTO + (onde <= 0 ? onde : caminho - onde);
    return pontoDoSalto;
  }
  let i = 1;
  while (tabela[i * 3 + 2] < onde) i += 1;
  const antes = tabela[i * 3 - 1];
  const fracao = (onde - antes) / (tabela[i * 3 + 2] - antes);
  pontoDoSalto.z = THREE.MathUtils.lerp(tabela[i * 3 - 3], tabela[i * 3], fracao);
  pontoDoSalto.y = THREE.MathUtils.lerp(tabela[i * 3 - 2], tabela[i * 3 + 1], fracao);
  return pontoDoSalto;
}
// Depois de mudar salto.andou: onde estão a cabeça e a ponta do rabo, em metros a partir do primeiro buraco
export function porCabecaNoSalto(salto) {
  salto.cabecaZ = acharNoSalto(salto, salto.andou).z;
  salto.raboZ = acharNoSalto(salto, salto.andou - salto.corpo).z;
}
// O modelo fica no lugar da cabeça
function posarNoSalto(partes, pose, tempo) {
  const { pontos, cabeca, salto } = partes;
  for (let i = 0; i < PONTOS_DO_CAMINHO; i++) {
    const { z, y } = acharNoSalto(salto, salto.andou - (i / (PONTOS_DO_CAMINHO - 1)) * COMPRIMENTO_DO_CORPO);
    pontos[i * 3] = 0;
    pontos[i * 3 + 1] = y;
    pontos[i * 3 + 2] = z - salto.cabecaZ;
  }
  partes.daNucaAoBuraco = COMPRIMENTO_NO_SALTO;
  cabeca.position.set(pontos[0], pontos[1], pontos[2]);
  cabeca.rotation.set(-Math.atan2(pontos[1] - pontos[4], pontos[2] - pontos[5]), 0, 0);
  partes.posarBicho({ tempoVivo: tempo, furia: pose.transformacao, soprando: pose.boca });
}

const AMOSTRAS_DA_CURVA = 20;
const amostras = new Float32Array((AMOSTRAS_DA_CURVA + 1) * 4); // z, y, distância até a cabeça, livre

// Ponto da curva de Bézier (4 pontos de controle) no plano da frente (z) e da altura (y)
const misturarCurva = (a, b, c, d, t) => {
  const s = 1 - t;
  return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d;
};

export function posarMoreia(partes, pose, tempo = 0) {
  if (partes.salto.ativo) {
    posarNoSalto(partes, pose, tempo);
    return;
  }
  const { pontos, cabeca } = partes;
  const { lerp } = THREE.MathUtils;
  const buracoZ = -pose.alcance;
  const esticada = Math.min(1, pose.alcance / 1.5);
  const recuo = pose.recuo * (1 - esticada);
  const emPe = 1 - esticada;
  const descida = -(1 - Math.min(1, pose.subida)) * FUNDO_DO_BURACO;
  const tremida = Math.sin(tempo * 55) * 0.035 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 28) * 0.06 * pose.riso;

  // A curva sai do buraco e vai até a nuca: em pé é um "S" ameaçador; no bote, quase reta
  const inicioY = -0.3;
  const controle1Z = buracoZ + lerp(lerp(-0.1, 0.5, recuo), 0, esticada);
  const controle1Y = lerp(lerp(1.2, 0.95, recuo), 1.0, esticada);
  const controle2Z = lerp(buracoZ + lerp(-1.0, -1.9, recuo), buracoZ * 0.55, esticada);
  const controle2Y = lerp(lerp(2.1, 1.95, recuo) + pose.furia * 0.5, 0.75, esticada);
  const nucaZ = lerp(buracoZ + lerp(0.15, -0.35, recuo) - pose.furia * 0.2, -0.6, esticada);
  const nucaY = lerp(lerp(1.65, 1.4, recuo) + pose.furia * 0.45 + pose.provocacao * 0.15, 0.42, esticada) + risada + tremida;
  // Amostras da nuca para trás, medindo o comprimento
  let distancia = 0;
  for (let i = 0; i <= AMOSTRAS_DA_CURVA; i++) {
    const t = 1 - i / AMOSTRAS_DA_CURVA;
    const z = misturarCurva(buracoZ, controle1Z, controle2Z, nucaZ, t);
    const y = misturarCurva(inicioY, controle1Y, controle2Y, nucaY, t);
    if (i > 0) distancia += Math.hypot(z - amostras[i * 4 - 4], y - amostras[i * 4 - 3]);
    amostras[i * 4] = z;
    amostras[i * 4 + 1] = y;
    amostras[i * 4 + 2] = distancia;
  }

  partes.daNucaAoBuraco = distancia;
  const voando = Math.min(1, pose.tonta);
  let amostra = 1;
  for (let i = 0; i < PONTOS_DO_CAMINHO; i++) {
    const daNuca = (i / (PONTOS_DO_CAMINHO - 1)) * COMPRIMENTO_DO_CORPO;
    let x = 0;
    let y;
    let z;
    if (daNuca >= distancia) {
      // O que sobra do corpo desce reto pelo buraco
      z = buracoZ;
      y = inicioY - (daNuca - distancia);
    } else {
      while (amostra < AMOSTRAS_DA_CURVA && amostras[amostra * 4 + 2] < daNuca) amostra += 1;
      const comeco = amostras[amostra * 4 - 2];
      const fracao = (daNuca - comeco) / (amostras[amostra * 4 + 2] - comeco || 1);
      z = lerp(amostras[amostra * 4 - 4], amostras[amostra * 4], fracao);
      y = lerp(amostras[amostra * 4 - 3], amostras[amostra * 4 + 1], fracao);
      // Balança como uma cobra: mais perto da cabeça, nada na boca do buraco
      const soltura = 1 - daNuca / distancia;
      x = Math.sin(tempo * 2.2 - daNuca * 1.1) * 0.16 * soltura * lerp(0.35, 1, emPe) + Math.sin(tempo * 40) * 0.03 * pose.tremor;
    }
    y += descida;
    if (voando > 0) {
      // Arrancada do buraco: o corpo inteiro atrás da cabeça, chicoteando
      x = lerp(x, Math.sin(daNuca * 1.1 - tempo * 9) * 0.5, voando);
      y = lerp(y, 0.9 + Math.sin(daNuca * 1.3 - tempo * 7) * 0.4, voando);
      z = lerp(z, 1.2 - daNuca * 0.75, voando);
    }
    pontos[i * 3] = x;
    pontos[i * 3 + 1] = y;
    pontos[i * 3 + 2] = z;
  }

  // A cabeça fica na nuca; inclinação positiva olha para baixo
  cabeca.position.set(pontos[0], pontos[1], pontos[2]);
  const inclinacao = lerp(lerp(0.3, 0.05, recuo), 0.1, esticada) - pose.furia * 0.75 - pose.riso * 0.35 * emPe + risada;
  cabeca.rotation.set(inclinacao * (1 - voando), Math.sin(tempo * 1.4) * 0.1 * emPe * (1 - recuo), 0.09 + Math.sin(tempo * 1.7) * 0.07 * emPe + tremida);
  // A boca, os olhos e as duas filhas (o corpo quem curva é vestirMoreia)
  partes.posarBicho({
    tempoVivo: tempo, furia: pose.transformacao, aviso: pose.recuo,
    soprando: maior(pose.boca, pose.furia, pose.riso * (0.45 + 0.25 * Math.sin(tempo * 28)), pose.tonta * 0.7) * lerp(1, BOCA_NO_CHAO, esticada),
  });
}

// ---------- O corpo em cima do caminho ----------
const proximoPonto = new THREE.Vector3(), lugarNoCaminho = new THREE.Vector3(), acima = new THREE.Vector3(), abaixo = new THREE.Vector3();
const paraALado = new THREE.Vector3(), paraCima = new THREE.Vector3(), paraFrente = new THREE.Vector3(), giro = new THREE.Matrix4();

// O ponto do caminho a "distancia" metros da nuca
function lerCaminho({ pontos }, distancia, saida) {
  const lugar = Math.min(PONTOS_DO_CAMINHO - 1.001, Math.max(0, (distancia / COMPRIMENTO_DO_CORPO) * (PONTOS_DO_CAMINHO - 1)));
  const antes = Math.floor(lugar), fracao = lugar - antes;
  return saida.fromArray(pontos, antes * 3).lerp(proximoPonto.fromArray(pontos, antes * 3 + 3), fracao);
}
// Vira a junta para o corpo ir de "abaixo" até "acima", com a barriga para a frente (ou para o chão, deitado)
function virarParaOCaminho(junta) {
  paraCima.copy(acima).sub(abaixo).normalize();
  paraFrente.set(1, 0, 0).cross(paraCima).normalize();
  paraALado.crossVectors(paraCima, paraFrente);
  junta.quaternion.setFromRotationMatrix(giro.makeBasis(paraALado, paraCima, paraFrente));
}

// Depois da pose e da careta
export function vestirMoreia(partes, pose) {
  const { cabeca, ossoDaCabeca, espinha, pescoco, cauda, filhas, salto } = partes;
  const esticada = Math.min(1, pose.alcance / 1.5);
  const subidaDoPescoco = PESCOCO_ERGUIDO * esticada;
  const comprimento = Math.max(CORPO_MAIS_CURTO, partes.daNucaAoBuraco);
  const esticao = comprimento / (ALTURA_DA_NUCA * TAMANHO);
  const deitada = maior(esticada, pose.tonta, salto.ativo ? 1 : 0);
  const grossura = 1 + (GROSSURA_ESTICADA - 1) * deitada;
  const meioPasso = comprimento * 0.1;
  for (const { junta, altura } of espinha) {
    const daNuca = (1 - altura / ALTURA_DA_NUCA) * comprimento;
    lerCaminho(partes, daNuca, lugarNoCaminho);
    lerCaminho(partes, daNuca - meioPasso, acima);
    lerCaminho(partes, daNuca + meioPasso, abaixo);
    virarParaOCaminho(junta);
    lugarNoCaminho.y += subidaDoPescoco * Math.max(0, 1 - daNuca / 2.2);
    junta.position.copy(lugarNoCaminho).divideScalar(TAMANHO);
    junta.scale.set(grossura, esticao, grossura);
  }
  ossoDaCabeca.position.copy(cabeca.position);
  ossoDaCabeca.position.y += subidaDoPescoco;
  ossoDaCabeca.position.divideScalar(TAMANHO);
  ossoDaCabeca.quaternion.copy(cabeca.quaternion);
  ossoDaCabeca.rotateX(-FOCINHO_ERGUIDO * esticada * pose.boca);
  ossoDaCabeca.scale.copy(cabeca.scale);
  // O pescoço aponta para a cabeça, com a ponta sempre dentro dela; deitado, afina
  acima.set(0, THREE.MathUtils.lerp(-0.12, 0.13, deitada), -0.08).applyQuaternion(ossoDaCabeca.quaternion).add(ossoDaCabeca.position);
  abaixo.copy(pescoco.position);
  const ateACabeca = acima.distanceTo(abaixo);
  virarParaOCaminho(pescoco);
  pescoco.rotateX(-INCLINACAO_DO_PESCOCO);
  const grossuraDoPescoco = 1 - 0.22 * deitada;
  pescoco.scale.set(grossuraDoPescoco, ateACabeca / DO_PESCOCO_A_PONTA, grossuraDoPescoco);

  // As filhas da 2ª fase saem do mesmo buraco: sobem e descem com ela, e ficam nele durante o bote
  for (const filha of filhas) filha.position.set(filha.position.x, -(salto.ativo ? 1 : 1 - Math.min(1, pose.subida)) * FUNDO_DO_BURACO / TAMANHO, 0.42 - pose.alcance / TAMANHO);

  cauda.grupo.visible = pose.tonta > 0.01 || salto.ativo;
  if (!cauda.grupo.visible) return;
  for (let i = 0; i < ANEIS_DO_RABO; i++) {
    lerCaminho(partes, comprimento * 0.95 + (1 - i / (ANEIS_DO_RABO - 1)) * (COMPRIMENTO_DO_CORPO - comprimento), lugarNoCaminho);
    lugarNoCaminho.divideScalar(TAMANHO).toArray(cauda.pontos, i * 3);
  }
  cauda.atualizar(true);
}

// pontos: ANEIS_DO_RABO lugares, da ponta (o primeiro) à raiz. atualizar(): curva o rabo por eles
export function criarRaboDaMoreia(opcoes) {
  const { modelo: grupo, partes: { elos } } = criarModeloPintado('rabo-da-moreia', opcoes);
  const pontos = new Float32Array(ANEIS_DO_RABO * 3);
  const lerPonto = (fracao, saida) => { // 0: raiz; 1: ponta
    const lugar = Math.min(ANEIS_DO_RABO - 1.001, Math.max(0, (1 - fracao) * (ANEIS_DO_RABO - 1)));
    const antes = Math.floor(lugar), resto = lugar - antes;
    return saida.fromArray(pontos, antes * 3).lerp(proximoPonto.fromArray(pontos, antes * 3 + 3), resto);
  };
  return {
    grupo, pontos,
    atualizar(estaDeCostas = false) { // atrás do corpo, a ponta aponta para trás: a barriga vira para o outro lado
      elos.forEach((elo, i) => {
        const fracao = i / (elos.length - 1);
        lerPonto(fracao, elo.position);
        lerPonto(fracao + 0.05, acima);
        lerPonto(fracao - 0.05, abaixo);
        virarParaOCaminho(elo);
        if (estaDeCostas) elo.rotateY(Math.PI);
      });
    },
  };
}

// A forma do rabo. deitado: 0 (em pé, balançando) a 1 (varrendo); subida: 0 (dentro do buraco) a 1;
// alcance: metros que ele cobre deitado
export function curvarRabo(rabo, golpe, deitado, subida, alcance) {
  const parteDeFora = THREE.MathUtils.lerp(2.4, alcance + 0.3, deitado);
  for (let i = 0; i < ANEIS_DO_RABO; i++) {
    const daRaiz = parteDeFora - (i / (ANEIS_DO_RABO - 1)) * COMPRIMENTO_DO_RABO;
    const fora = Math.max(0, daRaiz);
    const fracao = fora / parteDeFora;
    // Em pé balança para os lados; varrendo, a ponta fica para trás do giro
    const balanco = Math.sin(golpe.tempo * 9 - fora) * 0.35 * fracao * (1 - deitado);
    const atraso = golpe.varrendo ? -golpe.sentido * 0.8 * fracao * fracao * deitado : 0;
    const alturaDeitado = Math.min(0.3, 0.3 * fora * 3);
    rabo.pontos[i * 3] = balanco + atraso;
    rabo.pontos[i * 3 + 1] = (daRaiz < 0 ? daRaiz : THREE.MathUtils.lerp(fora, alturaDeitado, deitado)) - (1 - subida) * 2.8;
    rabo.pontos[i * 3 + 2] = fora * THREE.MathUtils.lerp(0.12 * fracao, 1, deitado);
  }
  rabo.atualizar();
}

// ---------- Visualizador (index.html?visualizar=moreia) ----------
const DURACAO_DA_VARRIDA = 0.8; // segundos por volta, como na luta
const ALCANCE_NO_VISUALIZADOR = 3.5;
const poseDoVisualizador = { ...POSE_ZERADA_DA_MOREIA };
const golpeDoVisualizador = { tempo: 0, varrendo: false, sentido: 1 };
export function criarMoreiaNoVisualizador(opcoes) {
  const moreia = criarMoreiaAbissal(opcoes);
  const rabo = criarRaboDaMoreia(opcoes);
  rabo.grupo.position.set(1.5, 0, -1.9); // ao lado, para aparecer de frente e de lado
  moreia.modelo.add(rabo.grupo);
  moreia.partes.rabo = rabo;
  return moreia;
}
export function posarMoreiaNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DA_MOREIA, { subida: 1 });
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  const tempo = valores.tempoVivo || 0;
  posarMoreia(partes, poseDoVisualizador, tempo);
  vestirMoreia(partes, poseDoVisualizador);
  const { rabo } = partes;
  rabo.grupo.visible = Boolean(valores.rabo);
  if (!valores.rabo) return;
  golpeDoVisualizador.tempo = tempo;
  golpeDoVisualizador.varrendo = valores.rabo === 'varrendo';
  rabo.grupo.rotation.y = golpeDoVisualizador.varrendo ? (tempo / DURACAO_DA_VARRIDA) * Math.PI * 2 : 0;
  curvarRabo(rabo, golpeDoVisualizador, golpeDoVisualizador.varrendo ? 1 : 0, 1, ALCANCE_NO_VISUALIZADOR);
}
// Uma pose para cada estado da luta (moreia.js)
export const POSES_DA_MOREIA_NO_VISUALIZADOR = [
  { nome: 'Para fora do buraco', valores: {} },
  { nome: 'Provocação', valores: { provocacao: 1, riso: 1 } },
  { nome: 'Aviso: flor e três bocas', valores: { recuo: 1, boca: 0.6, tremor: 1 } },
  { nome: 'Cuspindo brasas', valores: { boca: 1 } },
  { nome: 'Aviso: chicotada', valores: { recuo: 1, tremor: 1, rabo: 'aviso' } },
  { nome: 'Chicotada', valores: { provocacao: 1, rabo: 'varrendo' } },
  { nome: 'A cor que sobe', valores: { furia: 0.6, boca: 1 } },
  { nome: 'Fúria', valores: { furia: 1, transformacao: 1 } },
  { nome: 'Da 2ª fase em diante', valores: { transformacao: 1 } },
  { nome: 'Derrotada (voando)', valores: { tonta: 1 } },
];
