// A pose do Peixe (versão 1.0.61, pedido do dono): um peixe fora d'água, que se dobra e pula sem parar, virando de um
// lado para o outro. Para atacar, se dobra todo (o aviso), fica em pé e sopra bolhas (versão 1.1.1). Capturado, vira
// arma: o macaquinho bate com ele, seguro pelo rabo (mobPego.js, jeito 'comoArma').
// O modelo fica em peixeDesenho.js (o antigo, grotesco, saiu na versão 1.0.70). Olha para +z.
import * as THREE from 'three';

export const ALTURA_DEITADO = 0.17; // metros do chão até o meio do corpo
// ----- Se debatendo -----
const RITMO = 8; // radianos por segundo (cada pulinho é meia volta)
const ALTURA_DO_PULINHO = 0.16;
const DEITADO = 1.3; // radianos: quase todo de lado
const TROCA_DE_LADO = 0.8; // radianos por segundo
const DOBRA = 0.5; // radianos em cada junta
// Quando vira arma, o "para a frente" (+z) tem que apontar para a ponta do eixo do golpe (combos.js; -y nas
// peças dele): um quarto de volta em x (mobPego.js, colocarComoArma)
export const GIRO_COMO_ARMA = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

// Pose a cada quadro (a mesma IA que era do peixe-espada, mobs.js):
// - tempoVivo e fasePasso: o ritmo de se debater; corrida: 0 parado, 1 correndo (pula mais alto);
// - aviso: 0 a 1, se dobra todo, tremendo, de boca escancarada;
// - soprando: 0 a 1, em pé e quase parado, de bico para a frente; bafo: 1 quando sai uma bolha, e vai a 0;
// - estaPego: na mão, só se contorce; tempoAtordoado: tonto, quase não se mexe.
export function posarPeixe(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, soprando = 0, bafo = 0, estaPego = false, tempoAtordoado = 0 }) {
  const { corpo, cabeca, mandibula, cauda } = partes;
  const tempo = tempoVivo * RITMO + fasePasso * 0.5 + partes.comecoDoRitmo;
  const onda = Math.sin(tempo);
  if (estaPego) {
    corpo.position.set(0, ALTURA_DEITADO, 0);
    corpo.rotation.set(0, 0, 0);
    cabeca.rotation.y = onda * 0.3;
    cauda.rotation.y = -onda * 0.15;
    // O macaquinho o aperta para soltar uma bolha (versão 1.1.28): incha de boca fechada e murcha ao cuspir
    const gordura = 1 + 0.32 * aviso - 0.26 * bafo;
    corpo.scale.set(gordura, gordura, 1 - 0.12 * aviso + 0.16 * bafo);
    mandibula.rotation.x = (0.3 + onda * 0.2) * (1 - aviso) + 0.75 * bafo;
    return;
  }
  corpo.scale.setScalar(1);
  const forca = (tempoAtordoado > 0 ? 0.25 : 1 - aviso) * (1 - soprando * 0.85);
  // Troca de lado num tranco: passa em pé só um instante
  const lado = Math.tanh(7 * Math.sin((tempo / RITMO) * TROCA_DE_LADO)) * (1 - soprando);
  const pulo = Math.abs(onda) * forca * ALTURA_DO_PULINHO * (1 + corrida * 0.5);
  corpo.position.y = ALTURA_DEITADO + pulo + (1 - Math.abs(lado)) * (0.13 + partes.folgaEmPe);
  corpo.position.z = -0.08 * aviso - 0.07 * bafo * soprando;
  corpo.rotation.z = lado * DEITADO + Math.sin(tempo * 0.5) * 0.2 * forca;
  corpo.rotation.y = Math.sin(tempo * 0.53) * 0.35 * forca;
  corpo.rotation.x = Math.cos(tempo) * 0.2 * forca - 0.22 * soprando; // bico para cima
  // A cabeça e o rabo sobem juntos (o corpo vira um U) e batem no chão
  const dobra = lado * (forca * onda * DOBRA + aviso * (0.85 + Math.sin(tempo * 5) * 0.06));
  cabeca.rotation.y = dobra * 0.8;
  cauda.rotation.y = -dobra * 1.3 + Math.sin(tempo * 1.6) * 0.45 * soprando; // abana o rabo
  mandibula.rotation.x = 0.12 + Math.max(aviso * 0.55, bafo * soprando * 0.6, Math.max(0, Math.sin(tempo * 0.7)) * 0.35 * (1 - soprando));
}
