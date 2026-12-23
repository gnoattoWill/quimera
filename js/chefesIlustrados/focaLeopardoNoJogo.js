// O visual da Foca-leopardo no jogo. A luta e a conta da pose (posarFocaLeopardo) ficam em ../focaLeopardo.js: ela gira
// juntas vazias, e vestirFocaLeopardo curva o corpo Ilustrado (chefes.js) seguindo esses giros.
import * as THREE from 'three';
import { criarFocaLeopardo, pisca } from './chefes.js';
import { criarJuntaVazia, juntarPecasQueMexem, tirarDaPlacaDeVideo } from './kit.js';
import { V, limitar } from './estilo.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 0.85; // dentro da junta do corpo, que já aumenta 1,2 vez
const PARA_A_FRENTE = 0.3; // metros
const PESCOCO_DEITADO = 0.55; // radianos que ele baixa quando ela desliza de barriga
const BOCA_PARADA = 0.1; // radianos
// ========================================
const PONTO_DO_PESCOCO = 4; // da espinha: daqui para a frente é pescoço e cabeça
const PONTO_DO_RABO = 3; // e daqui para trás, rabo

export function criarFocaLeopardoNoJogo(opcoes = {}) {
  const { grupo, partes: ilustrada } = criarFocaLeopardo(4, { usarCurvatura: Boolean(opcoes.usarCurvatura) });
  juntarPecasQueMexem(grupo);
  const modelo = new THREE.Group();
  const corpo = criarJuntaVazia(modelo);
  grupo.scale.setScalar(TAMANHO);
  grupo.position.z = PARA_A_FRENTE;
  corpo.add(grupo);
  const partes = {
    corpo, ilustrada, pescoco: criarJuntaVazia(grupo, ...ilustrada.BASE[PONTO_DO_PESCOCO].toArray()),
    mandibula: criarJuntaVazia(), rabo: criarJuntaVazia(), nadadeiras: [criarJuntaVazia(), criarJuntaVazia()],
    espinha: ilustrada.BASE.map(() => V(0, 0, 0)),
  };
  return { modelo, partes, tirarDaPlaca: () => tirarDaPlacaDeVideo(modelo) };
}

export function vestirFocaLeopardo(partes, pose, tempo = 0) {
  const { pescoco, mandibula, rabo, nadadeiras, espinha, ilustrada } = partes;
  const { BASE } = ilustrada;
  pescoco.rotation.x += pose.achatado * PESCOCO_DEITADO;
  BASE.forEach((base, i) => {
    espinha[i].copy(base);
    if (i > PONTO_DO_PESCOCO) espinha[i].sub(BASE[PONTO_DO_PESCOCO]).applyQuaternion(pescoco.quaternion).add(BASE[PONTO_DO_PESCOCO]);
    if (i < PONTO_DO_RABO) {
      espinha[i].sub(BASE[PONTO_DO_RABO]).applyQuaternion(rabo.quaternion).add(BASE[PONTO_DO_RABO]);
      espinha[i].x += (1 - i / PONTO_DO_RABO) * 0.12 * Math.sin(tempo * 2.2);
      espinha[i].y = Math.max(espinha[i].y, base.y * 0.8); // não entra no chão
    }
  });
  ilustrada.corpo.curvar(espinha);
  ilustrada.queixo.rotation.x = BOCA_PARADA + limitar(mandibula.rotation.x - 0.05, 0, 1.2) * 0.8;
  for (const { p, lado } of ilustrada.patas) p.rotation.copy(nadadeiras[lado < 0 ? 0 : 1].rotation);
  const arregalada = limitar(Math.max(pose.furia, pose.urro, pose.tremor));
  const palpebra = pose.tonta * 0.5 - arregalada * 0.3 + pisca(tempo) * (1 - arregalada);
  for (const olho of ilustrada.olhos) olho.piscar(palpebra);
}
