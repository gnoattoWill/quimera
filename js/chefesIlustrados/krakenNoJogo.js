// O visual do Kraken no jogo. A luta e a conta da pose (posarKraken) ficam em ../kraken.js; aqui a cabeça Ilustrada
// (chefes.js) fica presa na junta "cabeca" dela, e os 8 braços em volta são curvados por vestirKraken.
// Os 4 tentáculos da luta (../tentaculosDoKraken.js) usam a mesma pele.
import * as THREE from 'three';
import { criarKraken, pisca } from './chefes.js';
import { Corpo, criarJuntaVazia, juntarPecasQueMexem, tirarDaPlacaDeVideo } from './kit.js';
import { V, misturar, limitar } from './estilo.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 1.4;
const BOCA_FECHADA = 0.55; // altura da boca, de 0 a 1
const BOCA_ABERTA = 1; // mais do que isto ela tapa os olhos
// ========================================
// Cada braço tem 7 pontos: a distância do meio e a altura, no braço apoiado e no erguido (os da frente)
const DISTANCIA_APOIADO = [0.55, 1.15, 1.75, 2.3, 2.75, 3.0, 2.85], ALTURA_APOIADO = [0.75, 0.42, 0.24, 0.26, 0.5, 1.0, 1.45];
const DISTANCIA_ERGUIDO = [0.6, 1.25, 1.7, 1.85, 2.0, 2.45, 2.75], ALTURA_ERGUIDO = [0.8, 0.85, 1.35, 2.1, 2.75, 2.85, 2.4];

export function criarKrakenNoJogo(opcoes = {}) {
  const { grupo, partes: ilustrada } = criarKraken(4, { usarCurvatura: Boolean(opcoes.usarCurvatura) });
  const cabecaIlustrada = ilustrada.corpo.grupo;
  juntarPecasQueMexem(cabecaIlustrada);
  const modelo = new THREE.Group();
  const corpo = criarJuntaVazia(modelo);
  const cabeca = criarJuntaVazia(corpo);
  cabecaIlustrada.scale.setScalar(TAMANHO);
  cabeca.add(cabecaIlustrada);
  grupo.scale.setScalar(TAMANHO);
  corpo.add(grupo); // sobraram nele os braços
  const partes = {
    corpo, cabeca, ilustrada, boca: criarJuntaVazia(), bicos: [criarJuntaVazia(), criarJuntaVazia()], enfeites: [],
    espinha: ilustrada.BASE.map(() => V(0, 0, 0)), espinhasDosBracos: ilustrada.bracos.map(() => DISTANCIA_APOIADO.map(() => V(0, 0, 0))),
  };
  return { modelo, partes, tirarDaPlaca: () => tirarDaPlacaDeVideo(modelo) };
}

export function vestirKraken(partes, pose, tempo = 0) {
  const { boca, espinha, espinhasDosBracos, ilustrada } = partes;
  // Só a ponta mole da cabeça balança: a cara fica firme
  ilustrada.BASE.forEach((base, i) => {
    const paraAPonta = (1 - i / (espinha.length - 1)) ** 2;
    espinha[i].copy(base);
    espinha[i].x += paraAPonta * (0.2 * Math.sin(tempo * 1.3) + pose.tonta * 0.5 * Math.sin(tempo * 2.2));
    espinha[i].z += paraAPonta * (0.1 * Math.sin(tempo * 1.7) - 0.4 * pose.recuo + 0.5 * pose.debrucada);
  });
  espinha.at(-1).y -= 0.45 * pose.recuo; // jogada para trás, a cabeça não mostra o oco de baixo
  ilustrada.corpo.curvar(espinha);
  const abertura = limitar((boca.scale.y - 0.24) / 0.76);
  ilustrada.boca.scale.set(1, misturar(BOCA_FECHADA, BOCA_ABERTA, abertura), 1);
  for (const { a, lado } of ilustrada.asas) a.rotation.z = lado * (0.22 * Math.sin(tempo * 2.4) - 0.3 * pose.furia);
  ilustrada.bracos.forEach((braco, i) => curvarBraco(braco, espinhasDosBracos[i], pose, tempo));
  const arregalado = limitar(Math.max(pose.furia, pose.recuo));
  const palpebra = pose.tonta * 0.55 - arregalado * 0.3 + pisca(tempo) * (1 - arregalado);
  for (const olho of ilustrada.olhos) olho.piscar(palpebra);
  // Os olhinhos piscam um de cada vez; o bico estala com a boca
  ilustrada.olhinhos.forEach((olho, i) => olho.piscar(pose.tonta * 0.55 + pisca(tempo + i * 0.47, 4.1) * (1 - arregalado)));
  ilustrada.bicos.forEach((bico, i) => { bico.rotation.x = partes.bicos[i].rotation.x; });
}

function curvarBraco({ c: corpo, d: direcao, frente, k: comprimento, i }, pontos, pose, tempo) {
  const fase = tempo * (1.5 + 1.5 * limitar(Math.max(pose.furia, pose.tonta))) + i * 1.9;
  const erguido = (frente ? 1 : pose.furia * 0.7) * (1 - limitar(Math.max(pose.tonta, pose.debrucada)));
  const armado = pose.recuo * (frente ? 1 : 0.3);
  pontos.forEach((ponto, j) => {
    const paraAPonta = j / (pontos.length - 1);
    const distancia = misturar(DISTANCIA_APOIADO[j] * comprimento, DISTANCIA_ERGUIDO[j], erguido) - armado * 0.5 * paraAPonta ** 2;
    const altura = misturar(ALTURA_APOIADO[j], ALTURA_ERGUIDO[j], erguido) + armado * 1.1 * paraAPonta ** 2 + Math.cos(fase - j * 0.8) * 0.16 * paraAPonta;
    const paraOLado = Math.sin(fase - j * 0.75) * 0.34 * paraAPonta;
    ponto.set(direcao.x * distancia + direcao.z * paraOLado, altura, direcao.z * distancia - direcao.x * paraOLado);
  });
  corpo.curvar(pontos);
}

// Um tentáculo da luta. Mesmos nomes do corpo antigo: escreva os pontos e chame atualizar
export function criarTentaculoDaLuta({ ilustrada }, raios) {
  const quantidade = raios.length;
  const larguras = raios.map((raio, i) => [i / (quantidade - 1), raio, raio * 0.94]);
  const aneis = raios.map((_, i) => [i / (quantidade - 1)]);
  const corpo = new Corpo(ilustrada.oficina.material('braco'), { lados: 8, larguras, aneis }); // a pintura já está pronta
  const pontos = new Float32Array(quantidade * 3);
  const espinha = raios.map(() => V(0, 0, 0));
  return {
    grupo: corpo.grupo, pontos,
    atualizar() {
      espinha.forEach((ponto, i) => ponto.fromArray(pontos, i * 3));
      corpo.curvar(espinha);
    },
  };
}
