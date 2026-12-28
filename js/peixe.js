// A pose do Peixe (versão 1.0.61, pedido do dono): um peixe fora d'água, que se dobra e pula sem parar, virando de um
// lado para o outro. Para atacar (versão 1.1.36, o golpe que era do Bochechudo), fica em pé, de boca fechada, e as bochechas
// enchem até virar uma bola (o aviso); depois elas se esvaziam enquanto o jato sai (jatoDeAgua.js). Capturado, vira arma: o
// macaquinho o segura pelo rabo (mobPego.js) e bate com ele; no giro, ele solta o jato (golpeEspalhado.js).
// O modelo fica em peixeDesenho.js (o antigo, grotesco, saiu na versão 1.0.70). Olha para +z.
import * as THREE from 'three';

export const ALTURA_DEITADO = 0.17; // metros do chão até o meio do corpo
// ----- Se debatendo -----
const RITMO = 8; // radianos por segundo (cada pulinho é meia volta)
const ALTURA_DO_PULINHO = 0.16;
const DEITADO = 1.3; // radianos: quase todo de lado
const TROCA_DE_LADO = 0.8; // radianos por segundo
const DOBRA = 0.5; // radianos em cada junta
// ----- O jato -----
const BOCHECHAS_CHEIAS = 1.15; // quanto elas crescem para os lados (1 = o dobro)
const SOBRA_NO_FIM = 0.15; // o que ainda há de água nas bochechas quando o jato acaba
const TREMOR_DE_CHEIO = 0.05; // no fim do aviso ele não aguenta mais
// Quando vira arma, o "para a frente" (+z) tem que apontar para a ponta do eixo do golpe (combos.js; -y nas
// peças dele): um quarto de volta em x (mobPego.js, colocarComoArma)
export const GIRO_COMO_ARMA = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

// Pose a cada quadro (valores do mob, mobs.js):
// - tempoVivo e fasePasso: o ritmo de se debater; corrida: 0 parado, 1 correndo (pula mais alto);
// - aviso: 0 a 1, em pé, enchendo as bochechas; soprando: 0 a 1, soltando o jato; sopro.feitas: 0 a 1, quanto do jato já saiu;
// - bafo: 1 quando a água sai, e vai a 0; estaPego: na mão, só se contorce; tempoAtordoado: tonto, quase não se mexe.
export function posarPeixe(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0, sopro = null }) {
  const { corpo, cabeca, mandibula, cauda, bochechas } = partes;
  partes.trocarOlhos(estaPego); // na mão, um X em cada olho
  const tempo = tempoVivo * RITMO + fasePasso * 0.5 + partes.comecoDoRitmo;
  const onda = Math.sin(tempo);
  const cheias = Math.max(aviso ** 0.7, soprando * (1 - (1 - SOBRA_NO_FIM) * (sopro?.feitas ?? 0)));
  const inchaco = 1 + BOCHECHAS_CHEIAS * cheias + Math.sin(tempoVivo * 70) * TREMOR_DE_CHEIO * Math.max(0, aviso - 0.6) * 2.5;
  bochechas.scale.set(inchaco, 1 + (inchaco - 1) * 0.85, 1 + (inchaco - 1) * 0.25);
  if (estaPego) {
    corpo.position.set(0, ALTURA_DEITADO, 0);
    corpo.rotation.set(0, 0, 0);
    cabeca.rotation.y = onda * 0.3;
    cauda.rotation.y = -onda * 0.15;
    // O macaquinho o aperta: incha de boca fechada e murcha ao cuspir
    const gordura = 1 + 0.32 * aviso - 0.26 * bafo;
    corpo.scale.set(gordura, gordura, 1 - 0.12 * aviso + 0.16 * bafo);
    mandibula.rotation.x = (0.3 + onda * 0.2) * (1 - aviso) + 0.75 * bafo;
    return;
  }
  corpo.scale.setScalar(1);
  const emPe = Math.min(1, Math.max(aviso * 3, soprando)); // desde o começo do aviso
  const forca = (tempoAtordoado > 0 ? 0.25 : 1) * (1 - emPe * 0.85);
  // Troca de lado num tranco: passa em pé só um instante
  const lado = Math.tanh(7 * Math.sin((tempo / RITMO) * TROCA_DE_LADO)) * (1 - emPe);
  const pulo = Math.abs(onda) * forca * ALTURA_DO_PULINHO * (1 + corrida * 0.5);
  corpo.position.y = ALTURA_DEITADO + pulo + (1 - Math.abs(lado)) * 0.13 + 0.1 * cheias; // a bola não entra no chão
  corpo.position.z = -0.1 * aviso - 0.05 * soprando;
  corpo.rotation.z = lado * DEITADO + Math.sin(tempo * 0.5) * 0.2 * forca;
  corpo.rotation.y = Math.sin(tempo * 0.53) * 0.35 * forca;
  // Enchendo, empina; soprando, o focinho fica reto (é dali que sai o jato)
  corpo.rotation.x = Math.cos(tempo) * 0.2 * forca - (0.35 * aviso * (1 - soprando) + 0.08 * soprando) * emPe;
  // A cabeça e o rabo sobem juntos (o corpo vira um U) e batem no chão
  const dobra = lado * forca * onda * DOBRA;
  cabeca.rotation.y = dobra * 0.8 * (1 - emPe);
  cauda.rotation.y = -dobra * 1.3 + Math.sin(tempo * 1.6) * 0.45 * emPe; // abana o rabo
  mandibula.rotation.x = Math.max(0.12, Math.max(0, Math.sin(tempo * 0.7)) * 0.35) * (1 - emPe) + 0.22 * soprando;
}
