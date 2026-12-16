// Brilho do aviso (versão 0.20.62, decisão do dono: golpe mais telegrafado): enquanto o mob
// ou o chefe prepara um golpe, o contorno preto dele vira vermelho e pulsa. O vermelho é um
// material só, compartilhado: a cor pulsa uma vez por quadro para todos (pulsarBrilhoDoAviso).
// Só troca o material do contorno (casco invertido), então não briga com a fúria do chefe,
// que muda as cores do corpo.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo, curvarShader } from './curvatura.js';

const COR_FORTE_DO_AVISO = new THREE.Color(0xff1a1a);
const COR_FRACA_DO_AVISO = new THREE.Color(0x7a0000);
const PULSOS_POR_SEGUNDO = 5;

const materialReto = new THREE.MeshBasicMaterial({ color: COR_FORTE_DO_AVISO, side: THREE.BackSide });
const materialCurvado = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: COR_FORTE_DO_AVISO, side: THREE.BackSide }));
let tempoDoPulso = 0;

// Uma vez por quadro (tela de missão): a cor dos contornos vermelhos vai e volta
export function pulsarBrilhoDoAviso(segundos) {
  tempoDoPulso += segundos;
  const mistura = 0.5 + 0.5 * Math.sin(tempoDoPulso * PULSOS_POR_SEGUNDO * Math.PI * 2);
  materialReto.color.copy(COR_FRACA_DO_AVISO).lerp(COR_FORTE_DO_AVISO, mistura);
  materialCurvado.color.copy(materialReto.color);
}

// Guarda os contornos do modelo (uma vez, ao criar) e liga/desliga o vermelho neles
export function criarBrilhoDoAviso(modelo) {
  const contornos = [];
  modelo.traverse((objeto) => {
    if (objeto.isMesh && objeto.userData.ehContorno) contornos.push({ malha: objeto, materialOriginal: objeto.material });
  });
  let estaLigado = false;
  return {
    mostrar(deveMostrar) {
      if (deveMostrar === estaLigado) return;
      estaLigado = deveMostrar;
      for (const contorno of contornos) {
        const ehCurvado = contorno.materialOriginal.onBeforeCompile === curvarShader;
        contorno.malha.material = deveMostrar ? (ehCurvado ? materialCurvado : materialReto) : contorno.materialOriginal;
      }
    },
  };
}
