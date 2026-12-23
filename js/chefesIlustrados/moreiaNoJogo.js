// A Moreia ilustrada (chefes.js) no lugar da antiga. Por enquanto só no visualizador.
// As contas da pose continuam em moreia.js (posarMoreia): elas dizem onde ficam a cabeça e o caminho do
// corpo, e é por elas que a colisão do bote se guia. Aqui o modelo novo só VESTE esse caminho; assim o
// visual e o golpe não têm como se separar, e a pose segue o tempo de cada estado da luta.
// "partes" tem os mesmos nomes do modelo antigo (corpo.pontos, cabeca, mandibula...).
import * as THREE from 'three';
import { criarMoreia, desenharPeleRepetida, pisca } from './chefes.js';
import { Corpo, descartarModelo, descartarPinturas } from './kit.js';
import { V, misturar, limitar } from './estilo.js';
import { posarMoreia, curvarRabo, POSE_ZERADA_DA_MOREIA } from '../moreia.js';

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

const PONTOS_ANTIGOS = 26; // os do caminho calculado por posarMoreia, da nuca para trás
const COMPRIMENTO_DO_CORPO = 8; // metros
const PONTOS_DO_CORPO = 5 + GOMOS_A_MAIS; // atrás da nuca
const ANEIS_DO_RABO = 14;
// A cabeça em relação à nuca: o meio e a ponta do focinho
const MEIO_DA_CABECA = V(0, 0.04, 0.54).multiplyScalar(TAMANHO);
const PONTA_DO_FOCINHO = V(0, -0.05, 1.08).multiplyScalar(TAMANHO);

export const POSE_ZERADA_DA_MOREIA_ILUSTRADA = { ...POSE_ZERADA_DA_MOREIA, atordoada: 0 };

export function criarMoreiaIlustrada(opcoes = {}) {
  const { grupo, partes: ilustrada } = criarMoreia(4, { gomosAMais: GOMOS_A_MAIS, comCenario: false, usarCurvatura: Boolean(opcoes.usarCurvatura) });
  grupo.scale.setScalar(TAMANHO);
  const modelo = new THREE.Group();
  const cabeca = new THREE.Group(); // só marca o lugar e o giro da cabeça
  modelo.add(grupo, cabeca);
  const partes = {
    corpo: { pontos: new Float32Array(PONTOS_ANTIGOS * 3), atualizar() {} }, cabeca,
    mandibula: new THREE.Group(), segundaMandibula: new THREE.Group(), // a nova não tem a 2ª mandíbula
    ilustrada, espinha: Array.from({ length: PONTOS_DO_CORPO + 3 }, () => V(0, 0, 0)),
  };
  posarMoreiaIlustrada(partes, { ...POSE_ZERADA_DA_MOREIA_ILUSTRADA, subida: 1 }, 0);
  return { modelo, partes, descartar() { descartarModelo(modelo); descartarPinturas('moreia'); } };
}

export function posarMoreiaIlustrada(partes, pose, tempo = 0) {
  posarMoreia(partes, pose, tempo);
  const { cabeca, espinha, corpo: { pontos }, ilustrada: { corpo, queixo, olhos } } = partes;
  const esticada = Math.min(1, pose.alcance / 1.5);
  const subidaDoPescoco = PESCOCO_ERGUIDO * esticada * (1 - pose.atordoada * 0.55);
  // Do fundo do buraco até a nuca, a espinha segue o caminho calculado
  for (let i = 0; i <= PONTOS_DO_CORPO; i++) {
    const daNuca = ((PONTOS_DO_CORPO - i) / PONTOS_DO_CORPO) * COMPRIMENTO_DO_CORPO;
    const lugar = (daNuca / COMPRIMENTO_DO_CORPO) * (PONTOS_ANTIGOS - 1);
    const antes = Math.min(PONTOS_ANTIGOS - 2, Math.floor(lugar));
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

// ---------- Visualizador (index.html?visualizar=moreia) ----------
const DURACAO_DA_VARRIDA = 0.8; // segundos por volta, como na luta
const poseDoVisualizador = { ...POSE_ZERADA_DA_MOREIA_ILUSTRADA };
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
  Object.assign(poseDoVisualizador, POSE_ZERADA_DA_MOREIA_ILUSTRADA, { subida: 1 });
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  const tempo = valores.tempoVivo || 0;
  posarMoreiaIlustrada(partes, poseDoVisualizador, tempo);
  const { rabo } = partes;
  rabo.grupo.visible = Boolean(valores.rabo);
  if (!valores.rabo) return;
  golpeDoVisualizador.tempo = tempo;
  golpeDoVisualizador.varrendo = valores.rabo === 'varrendo';
  rabo.grupo.rotation.y = golpeDoVisualizador.varrendo ? (tempo / DURACAO_DA_VARRIDA) * Math.PI * 2 : 0;
  curvarRabo(rabo, golpeDoVisualizador, golpeDoVisualizador.varrendo ? 1 : 0, 1);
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
