// A cara nova da Foca-leopardo (versão 1.2.7). A luta fica em ../focaLeopardo.js; aqui a pose dela vira os valores do modelo
// abissal, e as juntas levam o que ele não tem: o bote da mordida, o rabo que bate no chão e o urro para o céu.
import { LADOS, criarChefeAbissal, maior, tremer } from './chefeAbissal.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 1.05;
const RABO_NO_AR = 0.8; // radianos
const ANDANDO_DEITA = 0.22; // de 0 a 1: andando ela se abaixa só um pouco; no deslize, toda
const DESLIZA_CENTRADA = 0.85; // metros para trás no deslize: deitada ela fica comprida, e quem machuca é o meio
// ========================================

export const criarFocaAbissal = (opcoes = {}) => criarChefeAbissal('foca', TAMANHO, opcoes);

export function posarFocaLeopardo(partes, pose, tempo = 0) {
  const { corpo, peito, pescoco, cabeca, queixo, bracos, rabo, ponta } = partes;
  const urro = Math.max(pose.urro, pose.furia);
  const bote = maior((-pose.recuo - 0.5) * 2); // na mordida o recuo é negativo: o corpo se joga
  const onda = Math.sin(pose.passo) * pose.corrida * (1 - pose.achatado);
  partes.posarBicho({
    tempoVivo: tempo, furia: pose.transformacao, tempoAtordoado: pose.tonta,
    aviso: maior(pose.recuo * (1 - pose.achatado), pose.peito, pose.erguido, pose.provocacao * 0.6),
    soprando: maior(pose.boca, urro, pose.riso * (0.45 + 0.25 * Math.sin(tempo * 28))),
    corrida: maior(pose.achatado, pose.corrida * ANDANDO_DEITA),
  });
  const tremida = tremer(tempo, pose);
  corpo.position.set(0, corpo.position.y + Math.max(0, onda) * 0.14 + Math.sin(tempo * 28) * 0.03 * pose.riso, (pose.recuo > 0 ? -0.5 : -0.2) * pose.recuo - DESLIZA_CENTRADA * pose.achatado);
  corpo.rotation.x += pose.raboAlto * 0.12 - onda * 0.08 + tremida;
  corpo.rotation.y = Math.sin(tempo * 13) * 0.3 * pose.tonta;
  peito.rotation.x += 0.35 * bote - 0.12 * pose.erguido;
  peito.scale.setScalar(1 + pose.peito * 0.13);
  pescoco.rotation.x += 0.35 * bote - 0.45 * urro + onda * 0.12;
  cabeca.rotation.x += -0.7 * bote - 0.5 * urro - 0.35 * pose.achatado + tremida;
  queixo.rotation.x += 0.25 * maior(bote * pose.boca, urro);
  rabo.rotation.x = RABO_NO_AR * pose.raboAlto - onda * 0.2;
  rabo.rotation.y += Math.sin(tempo * 24) * 0.12 * maior(pose.raboAlto);
  ponta.rotation.x += 0.5 * pose.raboAlto;
  bracos.forEach((braco, i) => {
    braco.rotation.x = Math.sin(pose.passo + 0.8) * 0.35 * pose.corrida * (1 - pose.achatado);
    braco.rotation.z += LADOS[i] * (0.3 * urro + 0.2 * pose.peito);
  });
}
