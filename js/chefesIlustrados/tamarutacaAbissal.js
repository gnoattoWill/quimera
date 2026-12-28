// A cara nova da Tamarutaca (versão 1.2.7). A luta fica em ../tamarutaca.js: cada ação dela é um valor de 0 a 1 da pose, e
// aqui a pose vira os valores do modelo abissal. Depois as juntas dos braços são ajeitadas para a luva chegar onde o soco bate.
import { LADOS, criarChefeAbissal, maior, tremer } from './chefeAbissal.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 1;
const SOCO_VAI = 0.75; // metros que a luva avança no soco, com o braço esticando
const SOCO_FECHA = 0.45; // radianos: o braço do soco vem para o meio
const SOCO_ALTO = 1.45; // radianos: a luva aponta para o céu
const LUVAS_PARA_TRAS = 0.3; // metros, carregando a rajada
// ========================================
const OMBRO_PARADO = 0.12, BRACO_PARADO = 0.5; // metros para a frente, no modelo

export const criarTamarutacaAbissal = (opcoes = {}) => criarChefeAbissal('tamarutaca', TAMANHO, opcoes);

export function posarTamarutaca(partes, pose, tempo = 0) {
  const { corpo, peito, cabeca, ombros, clavas, pernas } = partes;
  const altos = pose.socoAltoA + pose.socoAltoB;
  partes.posarBicho({
    tempoVivo: tempo, furia: pose.transformacao, tempoAtordoado: pose.tonta,
    aviso: maior(pose.avisoUmDois, pose.avisoRajada, pose.avisoChuva, pose.avisoInvestida, pose.provocacao * 0.5),
    perto: maior(pose.investida),
  });
  const tremida = tremer(tempo, pose);
  const risada = Math.sin(tempo * 30) * 0.05 * pose.riso;
  corpo.position.y += -0.12 * (pose.avisoChuva + pose.avisoInvestida) + Math.abs(Math.sin(pose.passo * 2)) * 0.05 * pose.corrida + altos * 0.08;
  corpo.rotation.x += 0.12 * pose.investida;
  peito.rotation.x += 0.3 * pose.investida + 0.45 * pose.avisoInvestida + 0.28 * (pose.socoA + pose.socoB) - 0.15 * altos - 0.3 * pose.furia - 0.2 * pose.riso + 0.3 * pose.tonta + risada + tremida;
  peito.rotation.y = 0.35 * (pose.socoA + pose.socoAltoA - pose.socoB - pose.socoAltoB);
  cabeca.rotation.x += -0.5 * (pose.avisoChuva + altos) - 0.3 * pose.furia + 0.35 * pose.tonta - 0.25 * pose.investida - 0.3 * pose.avisoInvestida + risada * 1.5;
  cabeca.rotation.z += Math.sin(tempo * 3) * 0.3 * pose.tonta;
  ombros.forEach((ombro, i) => {
    const soco = i === 0 ? pose.socoA : pose.socoB;
    const alto = i === 0 ? pose.socoAltoA : pose.socoAltoB;
    const danca = Math.sin(tempo * 9 + i * Math.PI) * 0.22 * pose.avisoUmDois;
    // A luva avança esticando o braço, sem soltar do ombro
    const avanco = SOCO_VAI * soco;
    ombro.position.z = Math.min(OMBRO_PARADO, ombro.position.z) - LUVAS_PARA_TRAS * pose.avisoRajada;
    ombro.scale.z = 1 + avanco / BRACO_PARADO;
    clavas[i].scale.z = 1 / ombro.scale.z;
    ombro.position.y = 0.72 + 0.35 * alto;
    ombro.rotation.x += danca + tremida - SOCO_ALTO * alto - 0.3 * soco + 0.6 * pose.avisoChuva - 0.5 * pose.furia + 0.7 * pose.tonta - 0.25 * pose.provocacao;
    ombro.rotation.y += LADOS[i] * (0.5 * pose.furia - SOCO_FECHA * soco);
  });
  // As patas seguem a fase do passo da luta; no aviso da investida, uma raspa o chão
  pernas.forEach((perna, i) => {
    perna.rotation.z = Math.sin(tempo * 4 + i * 2.1) * 0.03 + Math.sin(pose.passo + i * 2.1) * 0.24 * pose.corrida;
    perna.rotation.x = Math.sin(pose.passo + i * 2.1 + 1.5) * 0.3 * pose.corrida + (i === 0 ? Math.sin(tempo * 16) * 0.5 * pose.avisoInvestida : 0);
  });
}
