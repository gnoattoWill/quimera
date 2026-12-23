// O visual da Moreia no jogo (estilo Ilustrado, chefes.js) e as poses dela. A luta fica em ../moreia.js.
// 1. posarMoreia calcula o CAMINHO do corpo (26 pontos, da nuca para trás) e o lugar da cabeça: é por
//    ele que o golpe se guia;
// 2. a careta (reacoesDosChefes.js) vira a cabeça quando ela apanha;
// 3. vestirMoreia curva o modelo em cima do caminho. Assim o visual e o golpe não têm como se separar.
import * as THREE from 'three';
import { criarMoreia, desenharPeleRepetida, pisca } from './chefes.js';
import { Corpo, tirarDaPlacaDeVideo } from './kit.js';
import { V, misturar, limitar } from './estilo.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 1.24; // a cabeça e a grossura ficam do tamanho das antigas
const GOMOS_A_MAIS = 6; // corpo comprido: estica até 6 m no bote e o resto fica no buraco
const BOCA_PARADA = 0.14; // radianos
const BOCA_ABERTA = 0.72;
const PALPEBRA_TONTA = 0.4; // caída
const PALPEBRA_ARREGALADA = -0.4; // na fúria e nos avisos
const CABECA_CAIDA = 0.12; // metros que o focinho desce quando está tonta
const PESCOCO_ERGUIDO = 0.38; // metros que a cabeça sobe quando está esticada, para o queixo não entrar no chão (a colisão só olha o lugar no chão)
const FOCINHO_ERGUIDO = 0.6; // e o focinho, no bote de boca aberta
const BOCA_NO_CHAO = 0.7; // esticada, a boca abre só esta parte
const BOCA_TONTA = 0.4; // e tonta, com o queixo apoiado, só esta
// ========================================

const PONTOS_DO_CAMINHO = 26; // da nuca para trás
const COMPRIMENTO_DO_CORPO = 8; // metros
const PONTOS_DO_CORPO = 5 + GOMOS_A_MAIS; // atrás da nuca
const FUNDO_DO_BURACO = 3.3; // metros que ela desce para sumir
const ANEIS_DO_RABO = 14;
const COMPRIMENTO_DO_RABO = 4.6;
// A cabeça em relação à nuca: o meio e a ponta do focinho
const MEIO_DA_CABECA = V(0, 0.04, 0.54).multiplyScalar(TAMANHO);
const PONTA_DO_FOCINHO = V(0, -0.05, 1.08).multiplyScalar(TAMANHO);

export function criarMoreiaIlustrada(opcoes = {}) {
  const { grupo, partes: ilustrada } = criarMoreia(4, { gomosAMais: GOMOS_A_MAIS, comCenario: false, usarCurvatura: Boolean(opcoes.usarCurvatura) });
  grupo.scale.setScalar(TAMANHO);
  const modelo = new THREE.Group();
  const cabeca = new THREE.Group(); // só marca o lugar e o giro da cabeça
  modelo.add(grupo, cabeca);
  const partes = {
    pontos: new Float32Array(PONTOS_DO_CAMINHO * 3), cabeca, ilustrada, espinha: Array.from({ length: PONTOS_DO_CORPO + 3 }, () => V(0, 0, 0)),
  };
  const emPe = { ...POSE_ZERADA_DA_MOREIA, subida: 1 };
  posarMoreia(partes, emPe);
  vestirMoreia(partes, emPe);
  return { modelo, partes, tirarDaPlaca: () => tirarDaPlacaDeVideo(modelo) };
}

// ---------- Pose ----------
// subida: 0 (dentro do buraco) a 1 (para fora); alcance: metros da cabeça até o buraco (bote);
// recuo: puxa a cabeça para trás (aviso do bote); boca: 0 a 1 aberta; tremor; as outras são as da
// base (chefes.js): provocacao, riso, furia, tonta (voando para o mar: o corpo inteiro chicoteia); atordoada: queixo no chão e pálpebra caída.
export const POSE_ZERADA_DA_MOREIA = {
  subida: 0, alcance: 0, recuo: 0, boca: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0,
  atordoada: 0,
};

const AMOSTRAS_DA_CURVA = 20;
const amostras = new Float32Array((AMOSTRAS_DA_CURVA + 1) * 4); // z, y, distância até a cabeça, livre

// Ponto da curva de Bézier (4 pontos de controle) no plano da frente (z) e da altura (y)
const misturarCurva = (a, b, c, d, t) => {
  const s = 1 - t;
  return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d;
};

export function posarMoreia(partes, pose, tempo = 0) {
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
}

// Depois da pose e da careta: curva o modelo no caminho e mexe na boca e nas pálpebras
export function vestirMoreia(partes, pose, tempo = 0) {
  const { cabeca, espinha, pontos, ilustrada: { corpo, queixo, olhos } } = partes;
  const esticada = Math.min(1, pose.alcance / 1.5);
  const subidaDoPescoco = PESCOCO_ERGUIDO * esticada * (1 - pose.atordoada * 0.55);
  // Do fundo do buraco até a nuca, a espinha segue o caminho calculado
  for (let i = 0; i <= PONTOS_DO_CORPO; i++) {
    const daNuca = ((PONTOS_DO_CORPO - i) / PONTOS_DO_CORPO) * COMPRIMENTO_DO_CORPO;
    const lugar = (daNuca / COMPRIMENTO_DO_CORPO) * (PONTOS_DO_CAMINHO - 1);
    const antes = Math.min(PONTOS_DO_CAMINHO - 2, Math.floor(lugar));
    const fracao = lugar - antes;
    espinha[i].set(
      misturar(pontos[antes * 3], pontos[antes * 3 + 3], fracao),
      misturar(pontos[antes * 3 + 1], pontos[antes * 3 + 4], fracao) + subidaDoPescoco * Math.max(0, 1 - daNuca / 2.2),
      misturar(pontos[antes * 3 + 2], pontos[antes * 3 + 5], fracao),
    ).divideScalar(TAMANHO);
  }
  // Da nuca para a frente é a cabeça, dura, virada para onde a pose manda
  const caida = CABECA_CAIDA * pose.atordoada - FOCINHO_ERGUIDO * esticada * pose.boca * (1 - pose.atordoada * 0.6);
  const meioDaCabeca = espinha[PONTOS_DO_CORPO + 1].copy(MEIO_DA_CABECA);
  const focinho = espinha[PONTOS_DO_CORPO + 2].copy(PONTA_DO_FOCINHO);
  meioDaCabeca.y -= caida * 0.35;
  focinho.y -= caida;
  for (let i = PONTOS_DO_CORPO + 1; i < espinha.length; i++) {
    espinha[i].applyQuaternion(cabeca.quaternion).add(cabeca.position);
    espinha[i].y += subidaDoPescoco;
    espinha[i].divideScalar(TAMANHO);
  }
  corpo.curvar(espinha);

  const abertura = misturar(misturar(1, BOCA_NO_CHAO, esticada), BOCA_TONTA, pose.atordoada) * Math.max(pose.boca, pose.furia, pose.riso * (0.45 + 0.25 * Math.sin(tempo * 28)), pose.tonta * 0.7);
  queixo.rotation.x = BOCA_PARADA + 0.05 * Math.sin(tempo * 3) + abertura * BOCA_ABERTA;
  const arregalada = Math.max(pose.furia, pose.recuo, pose.tonta);
  const palpebra = pose.atordoada * PALPEBRA_TONTA + arregalada * PALPEBRA_ARREGALADA + pisca(tempo) * (1 - limitar(arregalada));
  for (const olho of olhos) olho.piscar(palpebra);
}

// O rabo da rabada, com a mesma pele. Mesmos nomes do antigo: { grupo, pontos, atualizar }
export function criarRaboIlustrado({ ilustrada: { oficina } }) {
  const lerRaio = (u) => 0.04 + 0.27 * Math.pow(u, 0.7); // da ponta à raiz, como o antigo
  const larguras = [0, 0.15, 0.35, 0.6, 1].map((u) => [u, lerRaio(u), lerRaio(u) * 1.15]);
  const aneis = [[0, 0.02], ...Array.from({ length: ANEIS_DO_RABO }, (_, i) => [i / (ANEIS_DO_RABO - 1)])];
  // A pele é a mesma pintura do corpo (a chave "pele" já está pronta na oficina)
  const corpo = new Corpo(oficina.material('pele'), { lados: 10, lado: V(-1, 0, 0), larguras, aneis, lerTextura: (u) => desenharPeleRepetida(-0.9 * (1 - u)) });
  corpo.fita(oficina.material('crista' + GOMOS_A_MAIS, 0, 0, null, {}, { side: THREE.DoubleSide }), { de: 0.01, ate: 1, n: 24, alto: (s, i) => (0.24 - 0.07 * (i % 2)) * Math.pow(Math.min(1, s * 8), 0.5), deita: -0.35 });
  const pontos = new Float32Array(ANEIS_DO_RABO * 3);
  const espinha = Array.from({ length: ANEIS_DO_RABO }, () => V(0, 0, 0));
  return {
    grupo: corpo.grupo, pontos,
    atualizar() {
      espinha.forEach((ponto, i) => ponto.fromArray(pontos, i * 3));
      corpo.curvar(espinha);
    },
  };
}

// A forma do rabo. deitado: 0 (em pé, balançando) a 1 (varrendo); subida: 0 (dentro do buraco) a 1;
// alcance: metros que ele cobre deitado
export function curvarRabo(rabo, golpe, deitado, subida, alcance) {
  const parteDeFora = misturar(2.4, alcance + 0.3, deitado);
  for (let i = 0; i < ANEIS_DO_RABO; i++) {
    const daRaiz = parteDeFora - (i / (ANEIS_DO_RABO - 1)) * COMPRIMENTO_DO_RABO;
    const fora = Math.max(0, daRaiz);
    const fracao = fora / parteDeFora;
    // Em pé balança para os lados; varrendo, a ponta fica para trás do giro
    const balanco = Math.sin(golpe.tempo * 9 - fora) * 0.35 * fracao * (1 - deitado);
    const atraso = golpe.varrendo ? -golpe.sentido * 0.8 * fracao * fracao * deitado : 0;
    const alturaDeitado = Math.min(0.3, 0.3 * fora * 3);
    rabo.pontos[i * 3] = balanco + atraso;
    rabo.pontos[i * 3 + 1] = (daRaiz < 0 ? daRaiz : misturar(fora, alturaDeitado, deitado)) - (1 - subida) * 2.8;
    rabo.pontos[i * 3 + 2] = fora * misturar(0.12 * fracao, 1, deitado);
  }
  rabo.atualizar();
}

// ---------- Visualizador (index.html?visualizar=moreia) ----------
const DURACAO_DA_VARRIDA = 0.8; // segundos por volta, como na luta
const ALCANCE_NO_VISUALIZADOR = 3.5;
const poseDoVisualizador = { ...POSE_ZERADA_DA_MOREIA };
const golpeDoVisualizador = { tempo: 0, varrendo: false, sentido: 1 };
export function criarMoreiaNoVisualizador(opcoes) {
  const moreia = criarMoreiaIlustrada(opcoes);
  const rabo = criarRaboIlustrado(moreia.partes);
  rabo.grupo.position.set(1.5, 0, -1.9); // ao lado, para aparecer de frente e de lado
  moreia.modelo.add(rabo.grupo);
  moreia.partes.rabo = rabo;
  return moreia;
}
export function posarMoreiaIlustradaNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DA_MOREIA, { subida: 1 });
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  const tempo = valores.tempoVivo || 0;
  posarMoreia(partes, poseDoVisualizador, tempo);
  vestirMoreia(partes, poseDoVisualizador, tempo);
  const { rabo } = partes;
  rabo.grupo.visible = Boolean(valores.rabo);
  if (!valores.rabo) return;
  golpeDoVisualizador.tempo = tempo;
  golpeDoVisualizador.varrendo = valores.rabo === 'varrendo';
  rabo.grupo.rotation.y = golpeDoVisualizador.varrendo ? (tempo / DURACAO_DA_VARRIDA) * Math.PI * 2 : 0;
  curvarRabo(rabo, golpeDoVisualizador, golpeDoVisualizador.varrendo ? 1 : 0, 1, ALCANCE_NO_VISUALIZADOR);
}
// Uma pose para cada estado da luta (moreia.js)
export const POSES_DA_MOREIA_ILUSTRADA = [
  { nome: 'Para fora do buraco', valores: {} },
  { nome: 'Provocação', valores: { provocacao: 1, riso: 1 } },
  { nome: 'Aviso: bote', valores: { recuo: 1, boca: 0.6, tremor: 1 } },
  { nome: 'Bote', valores: { alcance: 3.5, boca: 1 } },
  { nome: 'Tonta (hora de bater)', valores: { alcance: 3.5, boca: 0.45, atordoada: 1 } },
  { nome: 'Aviso: rabada', valores: { provocacao: 1, rabo: 'aviso' } },
  { nome: 'Rabada', valores: { provocacao: 1, riso: 1, rabo: 'varrendo' } },
  { nome: 'Cuspindo brasas', valores: { boca: 1 } },
  { nome: 'Vulcões do covil', valores: { furia: 0.6, boca: 1 } },
  { nome: 'Fúria', valores: { furia: 1 } },
  { nome: 'Derrotada (voando)', valores: { tonta: 1 } },
];
